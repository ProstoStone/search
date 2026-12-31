import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from sync_criticism import attach_map, merge_queries, rows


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


class NotebookCorpusTest(unittest.TestCase):
    def setUp(self):
        self.path = '/objections/en/'
        self.lang = 'en'
        self.canonical = 'https://prostostone.github.io' + self.path
        self.records = (
            '<details id="cr-001"><summary>CR-001 · First</summary>'
            '<p>Keywords · thought</p><p>Abstract. Exact summary.</p>'
            '<h3>Related questions</h3><li>CR-002. What follows?</li></details>'
            '<details id="cr-002"><summary>CR-002 · Second</summary>'
            '<p>Abstract. Another summary.</p><h3>1. Exact section</h3></details>'
        )
        self.source = (
            '<html lang="en" data-cover="yes" data-catalogue-source="1"><head>'
            '<meta name="robots" content="noindex,follow"></head><body>'
            f'<div id="corpus">{self.records}</div></body></html>'
        )
        self.shell = (
            '<html lang="en" data-cover="yes"><head>'
            f'<link rel="canonical" href="{self.canonical}"></head><body>'
            '<ol><li id="cr-001"><a href="./cr-001.html">First</a></li>'
            '<li id="cr-002"><a href="./cr-002.html">Second</a></li></ol>'
            '<div id="corpus" class="prose" data-corpus-source="corpus.html"></div>'
            '</body></html>'
        )
        self.old = self.shell.replace(
            '<ol><li id="cr-001"><a href="./cr-001.html">First</a></li>'
            '<li id="cr-002"><a href="./cr-002.html">Second</a></li></ol>', ''
        ).replace(
            ' class="prose" data-corpus-source="corpus.html"></div>',
            f'>{self.records}</div>'
        )
        self.calls = []

    def fetch(self, path):
        self.calls.append(path)
        self.assertEqual(path, self.path + 'corpus.html')
        return self.source

    def test_old_and_new_notebooks_produce_identical_rows_in_order(self):
        original = rows(self.path, self.lang, self.old, self.fetch)
        self.assertEqual(self.calls, [])
        self.assertEqual(original, [
            ['001', 'First', 'thought', ['What follows?'], ['Exact summary.']],
            ['002', 'Second', '', [], ['Another summary.', 'Exact section']],
        ])
        self.assertEqual(rows(self.path, self.lang, self.shell, self.fetch), original)
        self.assertEqual(self.calls, ['/objections/en/corpus.html'])

    def test_russian_notebook_fetches_only_russian_source(self):
        self.path = '/objections/'
        self.lang = 'ru'
        self.source = self.source.replace('lang="en"', 'lang="ru"')
        shell = self.shell.replace('lang="en"', 'lang="ru"').replace(
            self.canonical, 'https://prostostone.github.io' + self.path
        )
        self.assertEqual(len(rows(self.path, self.lang, shell, self.fetch)), 2)
        self.assertEqual(self.calls, ['/objections/corpus.html'])

    def test_rejects_untrusted_or_ambiguous_shell_marker_before_fetch(self):
        invalid = [
            self.shell.replace('data-corpus-source="corpus.html"',
                               'data-corpus-source="https://external.test/corpus.html"'),
            self.shell.replace('data-corpus-source="corpus.html"',
                               'data-corpus-source="../corpus.html"'),
            self.shell.replace('data-corpus-source="corpus.html"',
                               'data-corpus-source="/objections/en/corpus.html"'),
            self.shell.replace('id="corpus"', 'id="other"'),
            self.shell.replace('data-cover="yes"', 'data-cover="no"'),
            self.shell.replace('data-corpus-source="corpus.html"',
                               'data-corpus-source="corpus.html" data-corpus-source="corpus.html"'),
            self.shell.replace('</div></body>', self.records + '</div></body>'),
            self.shell.replace('id="cr-002"', 'id="cr-001"'),
            self.shell.replace('id="cr-002"', 'id="not-an-entry"').replace('id="cr-001"', 'id="also-not"'),
        ]
        for html in invalid:
            with self.subTest(html=html):
                with self.assertRaises(ValueError):
                    rows(self.path, self.lang, html, self.fetch)
        self.assertEqual(self.calls, [])

    def test_source_metadata_must_be_verified(self):
        source = self.source
        invalid = [
            source.replace('data-catalogue-source="1"', ''),
            source.replace('data-catalogue-source="1"', 'data-catalogue-source="0"'),
            source.replace('lang="en"', 'lang="ru"'),
            source.replace('noindex,follow', 'index,follow'),
            source.replace('noindex,follow', 'noindex,nofollow'),
            source.replace('noindex,follow', 'noindex,follow,index'),
            source.replace('<meta name="robots" content="noindex,follow"></head><body>',
                           '</head><body><meta name="robots" content="noindex,follow">'),
            source.replace('</head>', '<link rel="canonical" href="https://external.test/"></head>'),
            source.replace('</head>', '<meta name="robots" content="noindex,follow"></head>'),
            source.replace('id="corpus"', 'id="corpus" data-corpus-source="corpus.html"'),
        ]
        for html in invalid:
            with self.subTest(html=html):
                self.source = html
                with self.assertRaises(ValueError):
                    rows(self.path, self.lang, self.shell, self.fetch)
        self.assertEqual(self.calls, [self.path + 'corpus.html'] * len(invalid))

    def test_corresponding_root_canonical_is_allowed(self):
        self.source = self.source.replace(
            '</head>', f'<link rel="canonical" href="{self.canonical}"></head>')
        self.assertEqual(len(rows(self.path, self.lang, self.shell, self.fetch)), 2)

    def test_rejects_missing_extra_or_duplicate_corpus_entries(self):
        source = self.source
        for html in (source.replace('id="cr-002"', 'id="cr-003"'),
                     source.replace('id="cr-002"', 'id="cr-001"'),
                     source.replace('id="cr-002"', 'id="not-an-entry"'),
                     source.replace('</div>', '<details id="cr-003"><summary>Third</summary></details></div>'),
                     source.replace('CR-002 · Second', 'CR-002 · ')):
            with self.subTest(html=html):
                self.source = html
                with self.assertRaises(ValueError):
                    rows(self.path, self.lang, self.shell, self.fetch)

    def test_missing_marker_without_entries_never_fetches(self):
        shell = self.shell.replace(' data-corpus-source="corpus.html"', '')
        with self.assertRaises(ValueError):
            rows(self.path, self.lang, shell, self.fetch)
        self.assertEqual(self.calls, [])
