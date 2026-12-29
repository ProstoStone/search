import json
import unittest
from pathlib import Path

from tools.build_index import validate_faq_destinations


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
