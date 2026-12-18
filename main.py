"""518 – responsive lab and isolated simulation documents."""
import hashlib
import json
import os
from pathlib import Path

from flask import Flask, abort, render_template, send_from_directory
from geomservice import create_blueprint

app = Flask(__name__, static_folder=None)
app.config["TEMPLATES_AUTO_RELOAD"] = os.getenv("WERKZEUG_RUN_MAIN") == "true"
ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "desktop"
ASSET_ALIASES = json.loads((ROOT / "asset-aliases.json").read_text(encoding="utf-8"))
NAV = {
    "home": "ACCUEIL", "services": "SERVICES", "algorithmie": "ALGORITHMIE",
    "simulations": "SIMULATIONS", "articles": "ARTICLES", "economie": "ÉCONOMIE",
}
# Cache keys follow the deployed content, including styles shared by all previews.
@app.template_global()
def versioned(name):
    path = PUBLIC / name
    digest = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    return f"/{name}?v={digest}"


SCENES = ROOT / "scenes.json"
PROJECTS = ROOT / "projects.json"
QUOTES = ROOT / "quotes.json"

app.register_blueprint(
    create_blueprint(
        name="geomservice",
        url_prefix="/geom-service",
        cache_dir=Path(os.getenv("GEOM_SERVICE_DATA", ROOT / "instance" / "geomservice")),
        index_path=PUBLIC / "experiments" / "geom-service.html",
        report_dir=PUBLIC / "experiments" / "geom-dpe",
    )
)

LIVE_APPS = {
    "polynomial-solver": {
        "title": "Polynomial Solver",
        "section": "Algorithmie",
        "back_url": "/pages/algorithmie.html#polynomial-solver",
        "source": "/experiments/polynomial-lab.html",
    },
    "geom-service": {
        "title": "Geom Service",
        "section": "Algorithmie",
        "back_url": "/pages/algorithmie.html#geomservices",
        "source": "/geom-service/",
    },
    "random-condorcet": {
        "title": "RandomCondorcet",
        "section": "Économie",
        "back_url": "/pages/economie.html#randomcondorcet",
        "source": "/experiments/random-condorcet.html",
    },
}


@app.get("/live/<project>")
def live_project(project):
    settings = LIVE_APPS.get(project)
    if settings is None:
        abort(404)
    return render_template("live_app.html", **settings)


@app.route("/", defaults={"name": "home"})
@app.route("/<name>")
@app.route("/pages/<name>")
def page(name):
    key = name.removesuffix(".html")
    if key in {"index", "index2", "page"}:
        key = "home"
    if key == "favicon.ico":
        return send_from_directory(PUBLIC / "images", "05c0a38b-74f4-48d5-b732-32e4b3505cc6-modified-VzStFQIGo2kzJrq3.png")
    if key == "content.txt":
        return send_from_directory(PUBLIC, key)
    if key == "font-file.bin":
        return send_from_directory(PUBLIC / "images", key, mimetype="font/woff2")
    if key not in NAV:
        abort(404)
    title = {"home": "Journey to the frontier of Turing Machines",
             "algorithmie": "Algorithmes"}.get(key, NAV[key].capitalize())
    projects = json.loads(PROJECTS.read_text(encoding="utf-8"))
    guide = {
        "projects": [dict(project, page=section)
                     for section, items in projects.items() for project in items],
        "quotes": json.loads(QUOTES.read_text(encoding="utf-8")),
    }
    return render_template(
        f"{key}.html", page=key, navigation=NAV, title=title,
        projects=projects.get(key, []), guide=guide,
        scenes=json.loads(SCENES.read_text(encoding="utf-8"))[key],
    )


@app.route("/<folder>/<path:filename>")
def asset(folder, filename):
    if folder not in {"images", "styles", "experiments"}:
        abort(404)
    canonical = ASSET_ALIASES.get(folder, {}).get(filename, filename)
    return send_from_directory(PUBLIC / folder, canonical)



if app.config["TEMPLATES_AUTO_RELOAD"]:
    app.config["LIVE_PREVIEW"] = True

    @app.get("/_revision")
    def revision():
        sources = [ROOT / "main.py", SCENES, PROJECTS, QUOTES,
                   *(ROOT / "templates").glob("*.html"),
                   *(PUBLIC / "styles").glob("*"),
                   *(PUBLIC / "experiments").glob("*.html"),
                   *(PUBLIC / "experiments").glob("*.js")]
        return str(max(path.stat().st_mtime_ns for path in sources))


if __name__ == "__main__":
    app.run(host=os.getenv("HOST", "127.0.0.1"), port=int(os.getenv("PORT", "80")))
