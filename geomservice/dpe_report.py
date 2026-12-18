"""Render the archived PDF-like ADEME report template with safe live values."""

from __future__ import annotations

import html
import math
import re
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
from functools import lru_cache
from base64 import b64encode
from http.client import HTTPException


def _text(value: object, fallback: str = "—") -> str:
    if value is None or value == "":
        return fallback
    result = str(value).strip()
    if result.lower() in {"nan", "none", "null", "nat"}:
        return fallback
    return result


def _number(value: object) -> float | None:
    try:
        result = float(value)
    except (TypeError, ValueError):
        return None
    return result if math.isfinite(result) else None


def _integer(value: object) -> str:
    number = _number(value)
    return f"{round(number):,}".replace(",", " ") if number is not None else "—"


def _compact(value: object) -> str:
    number = _number(value)
    if number is None:
        return _text(value)
    return f"{number:g}"


def _date(value: object) -> str:
    raw = _text(value, "")
    if not raw:
        return "—"
    try:
        return date.fromisoformat(raw[:10]).strftime("%d/%m/%Y")
    except ValueError:
        try:
            return datetime.fromisoformat(raw.replace("Z", "+00:00")).strftime("%d/%m/%Y")
        except ValueError:
            return raw


def _grade(reported: object) -> str:
    label = _text(reported, "").upper()
    return label if len(label) == 1 and label in "ABCDEFG" else ""


def _address_parts(detail: dict) -> tuple[str, str]:
    number = _text(detail.get("numero_voie_ban"), "")
    street = _text(detail.get("nom_rue_ban"), "")
    address = _text(detail.get("adresse_ban"), "")
    if not number and not street and address:
        match = re.match(r"^\s*(\d+[A-Za-z]?(?:\s*(?:bis|ter|quater))?)\s+(.+?)\s*$", address, re.I)
        if match:
            number, street = match.groups()
        else:
            street = address
    return number, street


def render_dpe_report(
    template_path: Path,
    detail: dict,
    *,
    assets_url: str,
    map_url: str,
) -> str:
    """Fill the preserved DPE_BASE template, escaping every ADEME text value."""
    report = template_path.read_text(encoding="utf-8")
    viewer_style = """<style>
@media screen {
  body {margin:0}
  #page-container {background:#191524;padding:12px 0;overflow:auto}
  #pf1 {margin:0 auto;overflow:hidden;box-shadow:0 6px 22px #0006;zoom:min(1.45,calc((100vw - 24px) / 595.32px),max(1,calc((100vh - 26px) / 841.92px)))}
  .etiquette,.ges_score {font-family:Arial,sans-serif}
}
</style>"""
    report = report.replace("</head>", viewer_style + "</head>", 1)
    report = report.replace(
        "base/template/backgroud.png",
        f"{assets_url.rstrip('/')}/base/template/backgroud.png",
    )

    number, street = _address_parts(detail)
    energy_value = detail.get("conso_5_usages_par_m2_ep")
    ges_value = detail.get("emission_ges_5_usages_par_m2")
    energy_grade = _grade(detail.get("etiquette_dpe"))
    ges_grade = _grade(detail.get("etiquette_ges"))
    cost = _number(detail.get("cout_total_5_usages"))
    surface = _number(detail.get("surface_habitable_logement"))
    emissions = _number(ges_value)
    values = {
        "Nom__commune_(BAN)": _text(detail.get("nom_commune_ban")),
        "N°_voie_(BAN)": number,
        "Code_postal_(BAN)": _text(detail.get("code_postal_ban")),
        "Nom__rue_(BAN)": street,
        "Complément_d'adresse_logement": _text(detail.get("complement_adresse_logement"), ""),
        "N°DPE": _text(detail.get("numero_dpe")),
        "Date_établissement_DPE": _date(detail.get("date_etablissement_dpe")),
        "Date_fin_validité_DPE": _date(detail.get("date_fin_validite_dpe")),
        "Type_bâtiment": _text(detail.get("type_batiment")).capitalize(),
        "Période_construction": _text(detail.get("periode_construction")),
        "Surface_habitable_logement": _compact(detail.get("surface_habitable_logement")),
        "Coût_total_5_usages_haut": _integer(cost * 1.161352) if cost is not None else "—",
        "Coût_total_5_usages_bas": _integer(cost * 0.8315) if cost is not None else "—",
        "Emission_GES_5_usages_par_m²": _integer(ges_value),
        "Conso_5_usages_par_m²_é_primaire": _integer(energy_value),
        "Hauteur_frise_dpe": f"{12.66 * ('ABCDEFG'.find(energy_grade)):.2f}",
        "Hauteur_frise_ges_top": f"{12.33 * ('ABCDEFG'.find(ges_grade)) + 67:.2f}",
        "Hauteur_frise_ges_left": f"{7.5 * ('ABCDEFG'.find(ges_grade)) + 80:.2f}",
        "KG_CO": _integer(emissions * surface * 1.012303718) if emissions is not None and surface is not None else "—",
        "KM_CO": _integer(emissions * surface * 5.24478281) if emissions is not None and surface is not None else "—",
    }

    map_frame = (
        '<iframe width="90%" height="109.5%" frameborder="0" '
        'title="Vue aérienne du logement" referrerpolicy="no-referrer" sandbox="" '
        f'src="{html.escape(map_url, quote=True)}"></iframe>'
    )

    def image(family, grade):
        if not grade:
            return "<span>Classe indisponible</span>"
        offset = -10 if family == "gaz" else -2
        return (
            f'<img src="{assets_url.rstrip("/")}/base/{family}/etiquette_{family}_'
            f'{grade}.png" width="100%" style="margin-top:{offset}px" alt="Classe {grade}">'
        )

    fields = {key: html.escape(value) for key, value in values.items()}
    fields.update(Bloc_Carte=map_frame, Bloc_DPE=image("energie", energy_grade),
                  Bloc_GAZ=image("gaz", ges_grade))
    return re.sub("|".join(map(re.escape, fields)), lambda m: fields[m[0]], report)


@lru_cache(maxsize=128)
def aerial_photo(x: float, y: float) -> str:
    """Fetch a 96 × 64 m orthophoto in the native BAN projection."""
    query = urlencode({
        "SERVICE": "WMS", "VERSION": "1.3.0", "REQUEST": "GetMap",
        "LAYERS": "ORTHOIMAGERY.ORTHOPHOTOS", "STYLES": "",
        "CRS": "EPSG:2154", "BBOX": f"{x-48},{y-32},{x+48},{y+32}",
        "WIDTH": 480, "HEIGHT": 320, "FORMAT": "image/jpeg",
    })
    with urlopen("https://data.geopf.fr/wms-r?" + query, timeout=6) as response:
        data = response.read(500_001)
        if (response.headers.get_content_type() != "image/jpeg"
                or len(data) > 500_000 or not data.startswith(bytes.fromhex("ffd8"))
                or not data.endswith(bytes.fromhex("ffd9"))):
            raise ValueError("Image IGN indisponible")
    return b64encode(data).decode("ascii")


def render_aerial_map(detail: dict) -> str:
    x = _number(detail.get("coordonnee_cartographique_x_ban"))
    y = _number(detail.get("coordonnee_cartographique_y_ban"))
    content = "Localisation indisponible"
    if (x is not None and y is not None and 0 < x < 1_300_000
            and 6_000_000 < y < 7_300_000 and detail.get("numero_voie_ban")):
        try:
            photo = aerial_photo(round(x, 1), round(y, 1))
            content = (
                f'<img src="data:image/jpeg;base64,{photo}" alt="Vue aérienne de l’adresse">'
                '<i aria-label="Adresse BAN"></i><small>© IGN · BD ORTHO</small>'
            )
        except (OSError, ValueError, HTTPException):
            content = "Vue aérienne indisponible"
    return """<!doctype html><html lang="fr"><meta charset="utf-8">
<title>Vue aérienne du logement</title><style>
body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden;
background:#edf5f2;color:#38554d;font:10px Arial,sans-serif}
img{position:absolute;width:100%;height:100%;object-fit:cover}
i{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
width:13px;height:13px;border:2px solid white;border-radius:50%;
box-shadow:0 0 0 1px #007b64,0 1px 5px #0009,inset 0 0 3px #0009}
small{position:absolute;right:0;bottom:0;background:#000a;color:white;padding:2px 4px}
</style><body>""" + content + "</body></html>"
