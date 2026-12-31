import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from sync_criticism import attach_map, merge_queries


class CuratedCriticismQueriesTest(unittest.TestCase):
    def setUp(self):
        self.editions = {'en': [['096', 'Title', '', ['From catalogue'], []]],
                         'ru': [['096', 'Заголовок', '', [], []]]}

    def test_preserves_curated_queries_without_duplicating_catalogue_phrases(self):
        queries = {'en': {'096': ['From catalogue', 'Curated']},
                   'ru': {'096': ['Ручной вопрос']}}
        merge_queries(self.editions, queries)
        merge_queries(self.editions, queries)
        self.assertEqual(self.editions['en'][0][3], ['From catalogue', 'Curated'])
        self.assertEqual(self.editions['ru'][0][3], ['Ручной вопрос'])

    def test_rejects_unknown_languages_or_ids(self):
        with self.assertRaises(ValueError):
            merge_queries(self.editions, {'en': {}, 'fr': {}})
        with self.assertRaises(ValueError):
            merge_queries(self.editions, {'en': {'999': ['Query']}, 'ru': {}})


class MapConclusionLengthTest(unittest.TestCase):
    def test_accepts_revised_conclusions_without_truncating(self):
        rows = [['193', 'Title', '', [], []]]
        for length in (386, 400, 500, 501):
            with self.subTest(length=length):
                answer = 'a' * length
                source = 'mapCatalogue.items = ' + json.dumps([{
                    'id': 193,
                    'q': 'Question?',
                    'conclusion': answer,
                    'article': 'https://prostostone.github.io/objections/en/#list/cr-193',
                }]) + ';'
                if length <= 500:
                    self.assertEqual(attach_map(rows, 'en', source)[0][-1],
                                     ['Question?', answer])
                else:
                    with self.assertRaises(ValueError):
                        attach_map(rows, 'en', source)
