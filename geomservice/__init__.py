"""Reusable GeomService routes for the standalone app and 518.fr."""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import tempfile
import time
from pathlib import Path
from threading import RLock
from urllib.parse import urlencode
from urllib.request import urlopen

from flask import Blueprint, abort, jsonify, make_response, request, send_from_directory

from .dpe_report import render_dpe_report, render_aerial_map

ROOT = Path(__file__).resolve().parent
LIMIT = 10_000_000_000
BASE = "https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/"
GEO = (
    "https://geo.api.gouv.fr/communes?"
    "fields=nom,code,centre,population,codeDepartement,codesPostaux"
)
MAP = "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson"
PICARDIE = ("02", "60", "80")
DPE_DETAIL_FIELDS = ",".join((
    "numero_dpe",
    "date_etablissement_dpe",
    "date_fin_validite_dpe",
    "adresse_ban",
    "numero_voie_ban",
    "nom_rue_ban",
    "nom_commune_ban",
    "code_postal_ban",
    "complement_adresse_logement",
    "coordonnee_cartographique_x_ban",
    "coordonnee_cartographique_y_ban",
    "etiquette_dpe",
    "etiquette_ges",
    "surface_habitable_logement",
    "type_batiment",
    "periode_construction",
    "conso_5_usages_par_m2_ep",
    "emission_ges_5_usages_par_m2",
    "cout_total_5_usages",
))


def create_blueprint(
    *,
    name: str = "geomservice",
    url_prefix: str = "",
    cache_dir: str | Path | None = None,
    seed_dir: str | Path | None = None,
    index_path: str | Path | None = None,
    report_dir: str | Path | None = None,
) -> Blueprint:
    """Create an independent map and DPE API with bounded, local caching."""
    cache = Path(cache_dir) if cache_dir else ROOT.parent / "data"
    seed = Path(seed_dir) if seed_dir else ROOT / "seed_data"
    page = Path(index_path) if index_path else ROOT.parent / "index.html"
    report = Path(report_dir) if report_dir else None
    cache.mkdir(parents=True, exist_ok=True)
    lock = RLock()
    towns: dict | None = None
    region_label = ["France"]
    bp = Blueprint(name, __name__, url_prefix=url_prefix)

    def cached(key: str, url: str, days: int, maximum: int) -> bytes:
        with lock:
            dest = cache / f"{key}.json"
            if dest.exists() and time.time() - dest.stat().st_mtime < days * 86400:
                return dest.read_bytes()
            temporary: Path | None = None
            try:
                with urlopen(url, timeout=16) as response:
                    used = sum(p.stat().st_size for p in cache.iterdir())
                    with tempfile.NamedTemporaryFile(
                        mode="wb", prefix=f".{key}.", suffix=".part",
                        dir=cache, delete=False,
                    ) as stream:
                        temporary = Path(stream.name)
                        while chunk := response.read(65536):
                            if used + len(chunk) > LIMIT or stream.tell() + len(chunk) > maximum:
                                raise OverflowError("GeomService cache limit exceeded")
                            stream.write(chunk)
                            used += len(chunk)
                raw = temporary.read_bytes()
                json.loads(raw)
                temporary.replace(dest)
                return raw
            except (ValueError, OSError, OverflowError):
                if dest.exists():
                    return dest.read_bytes()
                raise
            finally:
                if temporary is not None:
                    temporary.unlink(missing_ok=True)

    def seed_files() -> None:
        cache.mkdir(parents=True, exist_ok=True)
        for source, target in (
            (seed / "communes.json", cache / "france.json"),
            (seed / "departements.geojson", cache / "regions.json"),
        ):
            if source.is_file() and not target.exists():
                shutil.copyfile(source, target)

    def load_towns() -> dict:
        nonlocal towns
        with lock:
            if towns is not None:
                return towns
            seed_files()
            try:
                rows = json.loads(cached("france", GEO, 30, 20_000_000))
                region = "France"
            except OverflowError:
                rows = []
                region = "Picardie"
                for dep in PICARDIE:
                    rows.extend(
                        json.loads(
                            cached(dep, GEO + "&codeDepartement=" + dep, 30, 5_000_000)
                        )
                    )
            else:
                region = "France"
            cached("regions", MAP, 365, 4_000_000)
            towns = {r["code"]: r for r in rows if r.get("centre")}
            region_label[0] = region
            return towns

    def ademe(endpoint: str, **params):
        url = BASE + endpoint + "?" + urlencode(params)
        key = "dpe-" + hashlib.sha256(url.encode()).hexdigest()
        with lock:
            files = list(cache.glob("dpe-*.json"))
            if len(files) >= 512 and not (cache / f"{key}.json").exists():
                min(files, key=lambda p: p.stat().st_mtime).unlink()
            return json.loads(cached(key, url, 1, 1_000_000))

    @bp.get("/", strict_slashes=False)
    def index():
        if not page.is_file():
            abort(404)
        response = make_response(page.read_text(encoding="utf-8"))
        prefix = (url_prefix or "").rstrip("/")
        response.set_data(
            response.get_data().replace(b"@@API_BASE@@", prefix.encode("utf-8"))
        )
        response.mimetype = "text/html"
        return response

    @bp.get("/api/map")
    def borders():
        load_towns()
        return send_from_directory(cache, "regions.json")

    @bp.get("/api/communes")
    def communes():
        entries = load_towns()
        return jsonify(
            region=region_label[0],
            towns=[
                [
                    code,
                    town["nom"],
                    *town["centre"]["coordinates"],
                    town.get("population", 0),
                    town["codesPostaux"],
                ]
                for code, town in entries.items()
            ],
        )

    @bp.get("/api/dpe/<code>")
    def dpe(code):
        entries = load_towns()
        if code not in entries:
            abort(404)
        phrase = request.args.get("q", "").strip()
        if len(phrase) > 90:
            abort(400)
        scope = "code_insee_ban:" + code
        try:
            agg = ademe(
                "values_agg", field="etiquette_dpe", size=7,
                qs=scope, select="etiquette_dpe",
            )
            if phrase:
                phrase = "".join(c if c.isalnum() else " " for c in phrase).strip()
                if not phrase:
                    abort(400)
                scope += (
                    f' AND (adresse_ban.text:"{phrase}" OR '
                    f'numero_dpe:"{phrase.upper()}")'
                )
            details = ademe(
                "lines",
                size=8,
                qs=scope,
                sort="-date_etablissement_dpe",
                select=(
                    "numero_dpe,date_etablissement_dpe,adresse_ban,"
                    "code_insee_ban,etiquette_dpe,surface_habitable_logement"
                ),
            )
            return jsonify(
                total=agg["total"],
                counts={item["value"]: item["total"] for item in agg["aggs"]},
                results=details["results"],
                found=details["total"],
            )
        except (OSError, ValueError, KeyError, OverflowError):
            return jsonify(error="Données ADEME indisponibles"), 503

    @bp.get("/api/dpe/<code>/detail/<dpe_id>")
    def dpe_detail(code, dpe_id):
        try:
            return jsonify(read_detail(code, dpe_id))
        except (OSError, ValueError, KeyError, OverflowError):
            return jsonify(error="Fiche DPE indisponible"), 503

    def read_detail(code: str, dpe_id: str) -> dict:
        entries = load_towns()
        if code not in entries:
            abort(404)
        if not re.fullmatch(r"[A-Za-z0-9-]{8,64}", dpe_id):
            abort(400)
        response = ademe(
            "lines",
            size=1,
            qs=f'code_insee_ban:{code} AND numero_dpe:"{dpe_id}"',
            select=DPE_DETAIL_FIELDS,
        )
        result = response.get("results", [])
        if not result or result[0].get("numero_dpe") != dpe_id:
            abort(404)
        return result[0]

    @bp.get("/report-assets/<path:filename>")
    def report_assets(filename):
        if report is None or not report.is_dir():
            abort(404)
        return send_from_directory(report, filename, max_age=31536000)

    @bp.get("/report/<code>/<dpe_id>")
    def dpe_report(code, dpe_id):
        if report is None or not (report / "base" / "template" / "DPE_BASE.html").is_file():
            abort(404)
        try:
            detail = read_detail(code, dpe_id)
            prefix = (url_prefix or "").rstrip("/")
            page = render_dpe_report(
                report / "base" / "template" / "DPE_BASE.html",
                detail,
                assets_url=f"{prefix}/report-assets",
                map_url=f"{prefix}/report-map/{code}/{dpe_id}",
            )
            response = make_response(page)
            response.mimetype = "text/html"
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; img-src 'self' data:; font-src data:; "
                "style-src 'unsafe-inline'; frame-src 'self'; script-src 'none'; "
                "connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
            )
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["Referrer-Policy"] = "no-referrer"
            return response
        except (OSError, ValueError, KeyError, OverflowError):
            return jsonify(error="Rapport DPE indisponible"), 503

    @bp.get("/report-map/<code>/<dpe_id>")
    def dpe_report_map(code, dpe_id):
        try:
            page = render_aerial_map(read_detail(code, dpe_id))
        except (OSError, ValueError, KeyError, OverflowError):
            return "Vue aérienne indisponible", 503
        response = make_response(page)
        response.mimetype = "text/html"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; "
            "script-src 'none'; object-src 'none'; base-uri 'none'"
        )
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    return bp
