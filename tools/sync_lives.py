"""Fetch the reviewed live files at release time. Docker verifies them offline."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
LOCK = ROOT / "lives.lock.json"
EXP = "desktop/experiments/"
CSS = "desktop/styles/"
FILES = {
    "PolynomialSolver": {
        "laboratoire_inference_v6.html": EXP + "polynomial-lab.html",
        "polynomial-live.css": CSS + "polynomial-live.css",
        "graph-coloring.js": EXP + "graph-coloring.js",
    },
    "RandomCondorcet": {
        "index.html": EXP + "random-condorcet.html",
        "assets/simulator.js": EXP + "random-condorcet-live.js",
        "assets/style.css": CSS + "random-condorcet-live.css",
    },
    "GeomService": {
        "index.html": EXP + "geom-service.html",
        **{"geomservice/"+p: "geomservice/"+p for p in (
            "__init__.py", "dpe_report.py", "seed_data/communes.json",
            "seed_data/departements.geojson")},
        **{"geomservice/report/base/"+p: EXP+"geom-dpe/base/"+p for p in (
            "template/DPE_BASE.html", "template/backgroud.png",
            *(f"{kind}/etiquette_{kind}_{grade}.png"
              for kind in ("energie","gaz") for grade in "ABCDEFG"))}
    },
}


def normalize(path, data):
    return data if path.endswith(".png") else data.replace(b"\r\n", b"\n")


def digest(path, data):
    return hashlib.sha256(normalize(path, data)).hexdigest()


def adapt(path, data):
    data = normalize(path, data)
    if path == EXP+"polynomial-lab.html":
        data = data.replace(b"./graph-coloring.js", b"/experiments/graph-coloring.js")
        data = data.replace(b"./polynomial-live.css", b"/styles/polynomial-live.css?v=3")
    if path == CSS+"polynomial-live.css":
        data = b'@font-face {\n  font-family: "518 Mono";\n  src: url("/font-file.bin") format("woff2");\n  font-style: normal;\n  font-weight: 400 700;\n  font-display: swap;\n}\n\n'+data
    if path == EXP+"random-condorcet.html":
        data = data.replace(b"./assets/style.css", b"/styles/random-condorcet-live.css")
        data = data.replace(b"./assets/simulator.js", b"/experiments/random-condorcet-live.js")
    return data


def refresh():
    lock, staged = {}, {}
    for name, files in FILES.items():
        repo = ROOT.parent / name
        def git(*args):
            return subprocess.check_output(["git", "-C", str(repo), *args])
        branch = "master" if name == "PolynomialSolver" else "main"
        url = f"https://github.com/Skyedge1903/{name}.git"
        git("fetch", "--no-tags", url, "refs/heads/"+branch)
        rev = git("rev-parse","FETCH_HEAD").decode().strip()
        if rev != git("rev-parse","HEAD").decode().strip():
            raise SystemExit(f"{name}: la branche distante diffère du commit local validé")
        hashes = {}
        for src, dst in files.items():
            staged[dst] = adapt(dst, git("show", rev+":"+src))
            hashes[dst] = digest(dst, staged[dst])
        lock[name] = dict(commit=rev, sha256=hashes)
    for path, data in staged.items():
        target = ROOT/path
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or normalize(path,target.read_bytes()) != data:
            target.write_bytes(data)
    LOCK.write_text(json.dumps(lock, indent=2)+"\n", encoding="utf-8")


def check():
    lock = json.loads(LOCK.read_text(encoding="utf-8"))
    for name, files in FILES.items():
        for path in files.values():
            if digest(path,(ROOT/path).read_bytes()) != lock[name]["sha256"][path]:
                raise SystemExit("Fichier live désynchronisé : "+path)
        print(name, lock[name]["commit"][:12], len(files), "OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    if parser.parse_args().refresh:
        refresh()
    check()
