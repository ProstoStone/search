import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from sync_published import ORIGIN, classify, discover, row


class PublicationTest(unittest.TestCase):
    def test_discovers_new_maps_and_different_languages(self):
        def index(*urls):
            return "<sitemapindex>" + "".join(f"<sitemap><loc>{u}</loc></sitemap>" for u in urls) + "</sitemapindex>"

        def pages(*urls):
            return "<urlset>" + "".join(f"<url><loc>{u}</loc></url>" for u in urls) + "</urlset>"

        sources = {
            "/sitemap.xml": index(ORIGIN + "/new/sitemap.xml", "https://external.test/sitemap.xml", ORIGIN + "/search/sitemap.xml"),
            "/new/sitemap.xml": pages(ORIGIN + "/new/en/reading.html", ORIGIN + "/new/reading.html", ORIGIN + "/other/reading.html", ORIGIN + "/new/reading.html?duplicate=1", ORIGIN + "/new/book.pdf"),
            "/another/sitemap.xml": pages(ORIGIN + "/another/reading.html"),
        }
        self.assertEqual(discover(["/another/sitemap.xml"], sources.__getitem__), [
            "/another/reading.html", "/new/en/reading.html", "/new/reading.html",
        ])

    def test_canonical_text_no_templates(self):
        path = "/new/en/reading.html"
        html = f"""<html lang="en-US"><head><title>Distinctive new work</title>
        <link rel="canonical" href="{ORIGIN + path}"></head>
        <main><nav>Navigation debris</nav><article><p>Exact published words.</p>
        <aside>Sidebar debris</aside><div hidden><p>Hidden debris</p></div>
        <p>More published words.</p></article></main></html>"""
        kind = classify(path, {"works": [{"urls": {"en": ORIGIN + path}}]})
        self.assertEqual(kind, "work")
        self.assertEqual(classify(path, {}), "material")
        self.assertEqual(row(path, kind, html), [
            "en", "work", "Distinctive new work", path, "", "Exact published words. More published words.",
        ])
        self.assertIsNone(row(path, kind, html.replace("</head>", '<meta name="robots" content="noindex"></head>')))
        self.assertIsNone(row(path, kind, html.replace(ORIGIN + path, ORIGIN + "/new/reading.html")))
        self.assertEqual(classify("/Justresearch/en/50.html", {}), "Justresearch")
        self.assertIsNone(classify("/Justresearch/en/bookmarks.html", {}))
        self.assertIsNone(classify("/Monophenomenalism/model-1.html", {}))


    def test_canonical_criticism_articles_do_not_duplicate_dedicated_results(self):
        for path in ('/objections/cr-001.html', '/objections/en/cr-204.html'):
            self.assertIsNone(classify(path, {}))
        for path in ('/objections/', '/objections/en/', '/objections/catalog.html',
                     '/another/cr-001.html', '/objections/en/cr-example.html'):
            self.assertEqual(classify(path, {}), "material")

    def test_full_readers_do_not_duplicate_primary_index(self):
        complete = [
            f"/Monophenomenalism/{book}{language}.html"
            for book in ("model", "monophenomenalism", "working_map")
            for language in ("_en", "")
        ]
        # Preserve this exclusion even when the central catalog points to full readers.
        catalog = {"works": [{"urls": {"en": ORIGIN + en, "ru": ORIGIN + ru}}
                             for en, ru in zip(complete[::2], complete[1::2])]}
        for path in complete:
            with self.subTest(path=path):
                self.assertIsNone(classify(path, {}))
                self.assertIsNone(classify(path, catalog))
                for part in (1, 2, 3):
                    self.assertIsNone(classify(path.replace(".html", f"-{part}.html"), catalog))
        for path in ("/Monophenomenalism/zenodo.html",
                     "/Monophenomenalism/working_map_appendix.html",
                     "/another/model.html"):
            self.assertEqual(classify(path, {}), "material")
