import json
import unittest
from pathlib import Path

from tools.build_index import Source, validate_faq_destinations


class FAQDestinationsTest(unittest.TestCase):
    def test_live_faq_allows_both_properties_pairs(self):
        for language in ("ru", "en"):
            with self.subTest(language=language):
                path = Path(__file__).resolve().parents[1] / "data" / f"{language}.json"
                validate_faq_destinations(json.loads(path.read_text(encoding="utf-8"))["faq"])

    def test_unapproved_reuse_still_fails(self):
        for url in ("model_en-2.html#consequence-1-1-3", "model_en-2.html#consequence-1-1-9"):
            with self.subTest(url=url), self.assertRaisesRegex(AssertionError, "Duplicate FAQ destination"):
                validate_faq_destinations([("Question A?", url), ("Question B?", url)])

class SourceNavigationTest(unittest.TestCase):
    def test_footer_tools_are_not_part_of_the_original_text(self):
        for lang, label, text in (
            ("en", "Back to top ↑", "Back to top can be a direction in the text."),
            ("ru", "Наверх ↑", "Наверх можно указать в самом тексте."),
        ):
            with self.subTest(language=lang):
                source = Source(f"model_{lang}-2.html")
                source.feed(f"""
                    <body>
                      <h2 id="section">A section</h2><p>{text}</p>
                      <div class="ecosystem-footer-tools">
                        <nav><a href="work.txt">TXT</a></nav>
                        <a class="es-footer-to-top" href="#top">{label}</a>
                      </div>
                      <h2 id="next">Next section</h2><p>Original text continues.</p>
                    </body>
                """)
                self.assertEqual(
                    [row[3] for row in source.results("model")],
                    [[text], ["Original text continues."]],
                )
