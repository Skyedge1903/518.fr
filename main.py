from flask import Flask, request, send_from_directory, redirect, Response, abort
from pathlib import Path
import mimetypes

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
DESKTOP_DIR = BASE_DIR / "desktop"
MOBILE_DIR = BASE_DIR / "mobile"

MOBILE_KEYWORDS = (
    "iphone",
    "android",
    "mobile",
    "ipad",
    "opera mini",
    "windows phone",
)

GOOGLE_FONTS_CSS = (
    "https://fonts.googleapis.com/css2"
    "?family=Roboto+Mono:wght@400;500;600&display=swap"
)

BURGER_MENU_SCRIPT = """
<script>
document.addEventListener('DOMContentLoaded', function () {
    const burger = document.querySelector('.block-header__hamburger-menu');
    const dropdown = document.querySelector('.block-header-layout-mobile__dropdown');

    if (!burger || !dropdown) return;

    function setMenuState(isOpen) {
        burger.classList.toggle('burger--open', isOpen);
        dropdown.classList.toggle('block-header-layout-mobile__dropdown--open', isOpen);
        burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    const initialOpen =
        burger.classList.contains('burger--open') ||
        dropdown.classList.contains('block-header-layout-mobile__dropdown--open');

    setMenuState(initialOpen);

    burger.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        setMenuState(!dropdown.classList.contains('block-header-layout-mobile__dropdown--open'));
    });

    document.addEventListener('click', function (event) {
        if (!burger.contains(event.target) && !dropdown.contains(event.target)) {
            setMenuState(false);
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            setMenuState(false);
        }
    });

    dropdown.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
            setMenuState(false);
        });
    });
});
</script>
"""


def is_mobile():
    user_agent = (request.headers.get("User-Agent") or "").lower()
    return any(keyword in user_agent for keyword in MOBILE_KEYWORDS)


def current_root():
    return MOBILE_DIR if is_mobile() else DESKTOP_DIR


def inject_burger_script(html: str) -> str:
    if BURGER_MENU_SCRIPT in html:
        return html

    if "</body>" in html:
        return html.replace("</body>", BURGER_MENU_SCRIPT + "\n</body>")

    return html + BURGER_MENU_SCRIPT


def serve_html_file(file_path: Path):
    if not file_path.exists() or not file_path.is_file():
        abort(404)

    html = file_path.read_text(encoding="utf-8", errors="ignore")
    html = inject_burger_script(html)
    return Response(html, mimetype="text/html")


@app.route("/_astro-<path:ignored_path>")
def ignore_astro_requests(ignored_path):
    return Response(status=204)


@app.route("/styles/<path:filename>")
def styles(filename):
    return send_from_directory(current_root() / "styles", filename)


@app.route("/images/<path:filename>")
def images(filename):
    file_path = current_root() / "images" / filename
    if file_path.exists():
        mime, _ = mimetypes.guess_type(str(file_path))
        return send_from_directory(file_path.parent, file_path.name, mimetype=mime)
    return "Image not found", 404


@app.route("/pages/<path:filename>")
def pages(filename):
    file_path = current_root() / "pages" / filename
    if file_path.suffix.lower() == ".html":
        return serve_html_file(file_path)
    return send_from_directory(file_path.parent, file_path.name)


@app.route("/content.txt")
def content():
    return send_from_directory(current_root(), "content.txt")


@app.route("/fonts/<path:filename>")
def fonts(filename):
    root = current_root()

    candidates = [
        root / "fonts" / filename,
        root / "images" / filename,
    ]

    for file_path in candidates:
        if file_path.exists():
            mime, _ = mimetypes.guess_type(str(file_path))
            if not mime:
                mime = "font/woff2"
            return send_from_directory(file_path.parent, file_path.name, mimetype=mime)

    return redirect(GOOGLE_FONTS_CSS, code=302)


@app.route("/u1/google-fonts/font-faces")
def google_fonts_proxy():
    return redirect(GOOGLE_FONTS_CSS, code=302)


@app.route("/font-file.bin")
def font_bin_root():
    root = current_root()
    local_font = root / "images" / "font-file.bin"

    if local_font.exists():
        return send_from_directory(local_font.parent, local_font.name, mimetype="font/woff2")

    return redirect(GOOGLE_FONTS_CSS, code=302)


@app.route("/", defaults={"req_path": ""})
@app.route("/<path:req_path>")
def catch_all(req_path):
    root = current_root()

    if req_path == "":
        filename = "index2.html" if is_mobile() else "index.html"
        return serve_html_file(root / filename)

    if req_path.startswith("_astro-"):
        return Response(status=204)

    candidate = root / req_path

    if candidate.exists() and candidate.is_file():
        if candidate.suffix.lower() == ".html":
            return serve_html_file(candidate)

        mime, _ = mimetypes.guess_type(str(candidate))
        return send_from_directory(candidate.parent, candidate.name, mimetype=mime)

    html_candidate = root / f"{req_path}.html"
    if html_candidate.exists() and html_candidate.is_file():
        return serve_html_file(html_candidate)

    pages_candidate = root / "pages" / req_path
    if pages_candidate.exists() and pages_candidate.is_file():
        if pages_candidate.suffix.lower() == ".html":
            return serve_html_file(pages_candidate)
        mime, _ = mimetypes.guess_type(str(pages_candidate))
        return send_from_directory(pages_candidate.parent, pages_candidate.name, mimetype=mime)

    pages_html_candidate = root / "pages" / f"{req_path}.html"
    if pages_html_candidate.exists() and pages_html_candidate.is_file():
        return serve_html_file(pages_html_candidate)

    return "Not Found", 404


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=80)