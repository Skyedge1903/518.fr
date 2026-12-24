"""Run with python -m unittest."""
import json
import re
import unittest

from main import ASSET_ALIASES, NAV, PUBLIC, SCENES, PROJECTS, app


class LabTests(unittest.TestCase):
    def test_asset_aliases(self):
        for folder, aliases in ASSET_ALIASES.items():
            for old, new in aliases.items():
                with self.subTest(asset=old):
                    self.assertFalse((PUBLIC / folder / old).exists())
                    with self.client.get(f"/{folder}/{old}") as response:
                        self.assertEqual(response.status_code, 200)
                        self.assertEqual(response.data, (PUBLIC / folder / new).read_bytes())

    def test_consolidated_catalogue(self):
        for key in ("algorithmie", "simulations", "economie"):
            html = self.client.get(f"/pages/{key}.html").text
            self.assertNotIn('href="#spectral-color"', html)
            sheets = re.findall(r'<article id="([^"]+)" class="sheet".*?<div class="destinations">(.*?)</div>', html, re.S)
            self.assertTrue(sheets)
            for slug, block in sheets:
                if slug in {"robotichand", "nodeviewer"}:
                    continue
                for url, label in re.findall(r'<a href="([^"]*)"[^>]*>([^<]+)</a>', block):
                    self.assertIn(label, ("SOURCE ↗", "ARTICLE ↗", "LIVE ↗"))
                    if label == "LIVE ↗":
                        if url.startswith("/live/"):
                            self.assertEqual(self.client.get(url).status_code, 200)
                            self.assertIn(
                                f'href="{url}" target="_blank" rel="noopener"',
                                html,
                            )
                        else:
                            self.assertRegex(url, r"^https://(?:[\w-]+\.)?518\.fr/")
        services = self.client.get("/pages/services.html").text
        self.assertEqual(services.count('href="https://battlemap.fr/"'), 1)

    def test_project_catalogue(self):
        projects = json.loads(PROJECTS.read_text(encoding="utf-8"))
        for section, entries in projects.items():
            html = self.client.get(f"/pages/{section}.html").text
            for entry in entries:
                with self.subTest(slug=entry["slug"]):
                    self.assertTrue(entry["scene"])
                    self.assertTrue(any(link["url"].startswith("https://github.com/")
                                        for link in entry["links"]))
                    for link in entry["links"]:
                        if link.get("private"):
                            self.assertIn(f'href="{link["url"]}"', html)
                        if link["url"].startswith(("/experiments/", "/live/")):
                            with self.client.get(link["url"]) as response:
                                self.assertEqual(response.status_code, 200)

    def setUp(self):
        self.client = app.test_client()
        self.catalog = json.loads(SCENES.read_text(encoding="utf-8"))

    def test_pages(self):
        for key in NAV:
            with self.subTest(page=key):
                path = "/" if key == "home" else f"/pages/{key}.html"
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                html = response.text
                self.assertEqual(html.count("<h1>"), 1)
                self.assertEqual(html.count("data-lab-cat"), 1)
                self.assertNotIn("<iframe", html)
                ids = {scene["id"] for scene in self.catalog[key]}
                self.assertTrue(set(re.findall(r'data-open="(.*?)"', html)) <= ids)
                for url in re.findall(r'(?:href|src)="(/[^"]*)"', html):
                    with self.client.get(url) as resource:
                        self.assertEqual(resource.status_code, 200, url)
                for anchor in re.findall('href="#(.*?)"', html):
                    self.assertIn(f'id="{anchor}"', html)

    def test_assets(self):
        for scenes in self.catalog.values():
            for scene in scenes:
                path = f"/experiments/{scene['id']}.html"
                with self.client.get(path) as response:
                    self.assertEqual(response.status_code, 200)
                    self.assertNotIn("iframeHeightUpdated", response.text)
        for scene in self.catalog["home"]:
            self.assertTrue((PUBLIC / "images" / (scene["id"] + ".png")).is_file())

    def test_aliases_and_private_files(self):
        for path in ["/index2.html", "/pages/page.html", "/algorithmie"]:
            self.assertEqual(self.client.get(path).status_code, 200)
        for path in ["/main.py", "/.audit/live.html", "/templates/home.html",
                     "/images/../../main.py", "/pages/unknown.html"]:
            self.assertEqual(self.client.get(path).status_code, 404)


    def test_project_catalog(self):
        projects = json.loads((PUBLIC.parent / "projects.json").read_text(encoding="utf-8"))
        for key, items in projects.items():
            ids = {scene["id"] for scene in self.catalog[key]}
            slugs = {item["slug"] for item in items}
            self.assertEqual(len(slugs), len(items))
            self.assertTrue(items[0]["live"])
            self.assertEqual(ids, {item["scene"] for item in items if item["scene"]})
            html = self.client.get(f"/pages/{key}.html").text
            for slug in slugs:
                self.assertIn(f'id="{slug}"', html)
                self.assertIn(f'href="#{slug}"', html)

    def test_five_doors(self):
        html = self.client.get("/").text
        self.assertEqual(html.count('class="system-tile"'), 5)
        self.assertEqual(html.count('class="fluid-model" hidden'), 1)
        simulations = self.client.get("/pages/simulations.html").text
        fluid = simulations.split('id="navierstokes"', 1)[1].split("</article>", 1)[0]
        self.assertIn("∂ₜu + (u · ∇)u = −∇p + ν Δu", fluid)
        self.assertIn("∇ · u = 0", fluid)
        self.assertEqual(simulations.count('class="fluid-model"'), 2)
        self.assertEqual(re.findall('data-scene="(.*?)"', html),
                         [scene["id"] for scene in self.catalog["home"]])
        retired = {"671fe4d1c4bf", "36887efb0c61", "c0e62785ff11"}
        for scenes in self.catalog.values():
            for scene in scenes:
                self.assertNotIn(scene["id"], retired)
                self.assertTrue((PUBLIC / "images" / (scene["id"] + ".png")).is_file())

    def test_initial_project_state(self):
        for key in ("algorithmie", "simulations", "economie"):
            html = self.client.get(f"/pages/{key}.html").text
            articles = re.findall(r'<article [^>]*class="sheet"[^>]*>', html)
            self.assertEqual(sum(' hidden' not in tag for tag in articles), 1)
            self.assertEqual(html.count('class="showcase"'), 1)

    def test_articles_and_gallery(self):
        html = self.client.get("/pages/articles.html").text
        rows = re.findall(r'<a class="article-row".*?</a>', html, re.S)
        self.assertIn(f"KNOWLEDGE ARCHIVE / {len(rows)}", html)
        self.assertEqual(sum("Polynomial Solver" in row for row in rows), 1)
        self.assertIn("aNRKB_Wju", rows[0])
        self.assertNotIn("Sm4ERpmGI", html)
        self.assertIn("bibliotheque.jpg", html)
        self.assertIn("rose.webp", html)
        gallery = html.split('<section class="art-gallery"', 1)[1].split('</section>', 1)[0]
        self.assertEqual(re.findall('data-art="(.*?)"', gallery), ["rose", "bibliotheque", "horloge"])
        self.assertNotIn('target="_blank"', gallery)
        self.assertEqual(gallery.count('data-enlarge'), 3)
        self.assertIn('<dialog class="art-viewer"', html)
        self.assertIn("horloge.webp", html)
        models = re.findall(r'data-model="([^"]+)"', gallery)
        self.assertEqual(len(models), 2)
        for model in models:
            with self.client.get(model) as response:
                self.assertEqual(response.status_code, 200)
                self.assertIn("immutable", response.headers["Cache-Control"])
                self.assertGreater(response.content_length, 0)
        for file in ("three.module.min.js", "three.core.min.js"):
            with self.client.get("/experiments/vendor/three-r185/" + file) as response:
                self.assertEqual(response.status_code, 200)
                self.assertIn("javascript", response.mimetype)

    def test_quotes_services_and_archives(self):
        html = self.client.get("/pages/economie.html").text
        self.assertEqual(html.count("<blockquote>"), 3)
        quotes = re.findall(r"<blockquote>(.*?)</blockquote>", html, re.S)
        for index, quote in enumerate(quotes, 1):
            self.assertEqual(quote.count('class="quote-cat"'), 1)
            self.assertIn(f'id="face-{index}"', quote)
            self.assertNotRegex(quote, r"[:;]\)")
        html = self.client.get("/pages/services.html").text
        groups = re.findall(r'<section class="service-group".*?</section>', html, re.S)
        self.assertEqual([g.count('class="service-row"') for g in groups], [3, 5, 4])
        self.assertEqual(self.client.get("/archive/pass2/main.py").status_code, 404)
        self.assertEqual(self.client.get("/experiments/36887efb0c61.html").status_code, 404)

    def test_featured_projects_and_identity(self):
        projects = json.loads((PUBLIC.parent / "projects.json").read_text(encoding="utf-8"))
        self.assertEqual([p["slug"] for p in projects["algorithmie"][:3]],
                         ["edgepuzzle", "robotichand", "polynomial-solver"])
        self.assertEqual(projects["algorithmie"][4]["name"], "Quantum Coloring")
        edge = projects["algorithmie"][0]
        self.assertEqual(len(edge["links"]), 3)
        self.assertEqual(sum("EdgePuzzle" in link["url"] for project in projects["algorithmie"]
                             for link in project["links"]), 1)
        for items in projects.values():
            self.assertEqual(items, sorted(items, key=lambda p: not p["live"]))
            for item in items:
                if item["live"]:
                    self.assertRegex(item["links"][0]["url"],
                                     r"^https://(eternity|finance|node|lenia)\.518\.fr/")
                else:
                    for link in item["links"]:
                        if link["label"] == "LIVE ↗":
                            self.assertTrue(link["url"].startswith("/live/"))
        with self.client.get("/favicon.ico") as response:
            self.assertEqual(response.mimetype, "image/png")
        services = self.client.get("/pages/services.html").text
        for host, label in [("py", "IDE Python"), ("jpy", "Jupyter")]:
            row = services.split(f'href="https://{host}.518.fr/"')[1].split("</a>")[0]
            self.assertIn(f"<h3>{label}</h3>", row)

    def test_internal_live_badges(self):
        for section, slug in (
            ("algorithmie", "polynomial-solver"),
            ("algorithmie", "geomservices"),
            ("economie", "randomcondorcet"),
        ):
            html = self.client.get(f"/pages/{section}.html").text
            entry = re.search(rf'<a href="#{slug}"[^>]*>.*?</a>', html, re.S)
            self.assertIsNotNone(entry)
            self.assertIn("<b>LIVE</b>", entry.group(0))

    def test_live_shell_has_brand_without_site_navigation(self):
        for path, title in (
            ("/live/polynomial-solver", "Polynomial Solver"),
            ("/live/geom-service", "Geom Service"),
            ("/live/random-condorcet", "RandomCondorcet"),
        ):
            html = self.client.get(path).text
            header = html.split("</header>", 1)[0]
            with self.subTest(path=path):
                self.assertIn('class="brand"', header)
                self.assertIn(title, header)
                self.assertIn("MODE LIVE", header)
                self.assertEqual(header.count("<a "), 1)
                self.assertIn('<a class="brand" href="/"', header)
                self.assertNotIn("class=\"main-nav\"", header)
        with self.client.get("/styles/live-shell.css") as response:
            self.assertEqual(response.status_code, 200)

    def test_geom_service_live_uses_report_viewer(self):
        live = self.client.get("/live/geom-service").text
        self.assertIn('src="/geom-service/"', live)
        page = self.client.get("/geom-service/").text
        self.assertIn('id="dpe-dialog"', page)
        self.assertIn('id="dpe-report-frame"', page)
        self.assertIn('id="dpe-report-frame" class="dpe-report-frame"', page)
        self.assertNotIn('class="dpe-report-grades"', page)
        self.assertIn('row.addEventListener("click", () => openDetail(d))', page)

    def test_archived_dpe_template_is_filled_with_local_assets(self):
        from geomservice.dpe_report import render_aerial_map, render_dpe_report

        template = PUBLIC / "experiments" / "geom-dpe" / "base" / "template" / "DPE_BASE.html"
        report = render_dpe_report(
            template,
            {
                "numero_dpe": "TEST12345678",
                "date_etablissement_dpe": "2025-01-02",
                "date_fin_validite_dpe": "2035-01-02",
                "adresse_ban": "4 Rue de Test",
                "numero_voie_ban": "4",
                "nom_rue_ban": "Rue de Test",
                "nom_commune_ban": "Amiens",
                "code_postal_ban": "80000",
                "etiquette_dpe": "C",
                "etiquette_ges": "D",
                "surface_habitable_logement": 82.5,
                "type_batiment": "appartement",
                "periode_construction": "1948-1974",
                "conso_5_usages_par_m2_ep": 174,
                "emission_ges_5_usages_par_m2": 28,
                "cout_total_5_usages": 1200,
                "coordonnee_cartographique_x_ban": 652469,
                "coordonnee_cartographique_y_ban": 6862035,
            },
            assets_url="/geom-service/report-assets",
            map_url="/geom-service/report-map/80021/TEST12345678",
        )
        self.assertIn("/geom-service/report-assets/base/energie/etiquette_energie_C.png", report)
        self.assertIn("/geom-service/report-assets/base/gaz/etiquette_gaz_D.png", report)
        self.assertIn("/geom-service/report-map/80021/TEST12345678", report)
        self.assertNotIn("umap.openstreetmap.fr", report)
        self.assertNotIn("Nom__commune_(BAN)", report)
        self.assertNotIn('title="242"', report)
        self.assertNotIn('title="36"', report)
        self.assertIn('title="174"', report)
        self.assertIn("Rue de Test", report)
        self.assertIn("Localisation indisponible", render_aerial_map({}))
