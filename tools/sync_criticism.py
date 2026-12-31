"""Index the public catalogue and link its bilingual map cards by CR ID."""
from html.parser import HTMLParser
import json
import re
from sync_published import ROOT, ORIGIN, body
from collect_supplement import Read, clean

class Entries(HTMLParser):
    def __init__(self):
        super().__init__()
        self.entries = {}
        self.current = None
        self.capture = None
        self.text = []
        self.related = False

    def handle_starttag(self, tag, attrs):
        if tag == 'details':
            key = dict(attrs).get('id', '')
            if re.fullmatch(r'cr-\d{3,}', key):
                if key in self.entries:
                    raise ValueError(f'Duplicate entry: {key}')
                self.current = key
                self.entries[key] = [key[3:], '', '', [], []]
                self.related = False
        if self.current and tag in {'summary', 'p', 'h3', 'li'}:
            self.capture = tag
            self.text = []

    def handle_data(self, text):
        if self.capture:
            self.text.append(text)

    def handle_endtag(self, tag):
        if self.current and self.capture == tag:
            text = clean(''.join(self.text))
            row = self.entries[self.current]
            if tag == 'summary':
                row[1] = re.sub(r'^CR-\d+\s*·\s*', '', text)
            elif tag == 'p' and re.match(r'^(Keywords|Ключевые слова)\s*·', text):
                row[2] = text.split('·', 1)[1].strip()
            elif tag == 'p' and re.match(r'^(Abstract|Аннотация)\.', text):
                row[4].append(re.sub(r'^(Abstract|Аннотация)\.\s*', '', text))
            elif tag == 'h3':
                if re.match(r'^\d+\.', text):
                    row[4].append(re.sub(r'^\d+\.\s*', '', text))
                self.related = text in {'Related questions', 'Связанные вопросы'}
            elif tag in {'li', 'p'} and self.related:
                phrase = re.sub(r'^CR-\d+(?:\s*,\s*CR-\d+)*\s*\.\s*', '', text)
                if phrase:
                    row[3].append(phrase)
            self.capture = None
        if tag == 'details':
            self.current = None
            self.capture = None

class CatalogueEnvelope(HTMLParser):
    """Read only the notebook's explicit corpus contract, not arbitrary links."""

    def __init__(self):
        super().__init__()
        self.roots = []
        self.shell_markers = []
        self.source_markers = []
        self.toc_ids = []
        self.robots = []
        self.canonicals = []
        self.body_seen = False

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'html':
            self.roots.append((values.get('lang'), values.get('data-cover')))
        elif tag == 'body':
            self.body_seen = True
        for key, value in attrs:
            if key == 'data-corpus-source':
                self.shell_markers.append((tag, values.get('id'), value))
            elif key == 'data-catalogue-source':
                self.source_markers.append((tag, value))
            elif key == 'id' and re.fullmatch(r'cr-\d{3,}', value or ''):
                self.toc_ids.append((tag, value))
        if tag == 'meta' and (values.get('name') or '').lower() == 'robots':
            tokens = set(re.split(r'[,\s]+', (values.get('content') or '').lower()))
            self.robots.append((self.body_seen, tokens))
        if tag == 'link' and values.get('rel') == 'canonical':
            self.canonicals.append(values.get('href', ''))


NOTEBOOKS = {'ru': '/objections/', 'en': '/objections/en/'}


def envelope(html):
    metadata = CatalogueEnvelope()
    metadata.feed(html)
    return metadata


def entries(html):
    parser = Entries()
    parser.feed(html)
    return list(parser.entries.values())


def rows(path, lang, html, fetch=body):
    read = Read()
    read.feed(html)
    if read.noindex or read.canonical != ORIGIN + path or read.lang != lang:
        raise ValueError(f'Unexpected publication metadata: {path}')
    metadata = envelope(html)
    records = entries(html)
    if metadata.shell_markers:
        # The compact notebook declares a single fixed, same-language corpus.
        # Never pass the marker value itself to a network fetch.
        if (path != NOTEBOOKS.get(lang) or
                metadata.roots != [(lang, 'yes')] or metadata.source_markers or
                metadata.shell_markers != [('div', 'corpus', 'corpus.html')] or
                metadata.canonicals != [ORIGIN + path] or records):
            raise ValueError(f'Invalid criticism notebook corpus marker: {path}')
        toc = [key[3:] for tag, key in metadata.toc_ids if tag == 'li']
        if not toc or len(toc) != len(metadata.toc_ids) or len(set(toc)) != len(toc):
            raise ValueError(f'Invalid criticism notebook contents: {path}')
        source_path = NOTEBOOKS[lang] + 'corpus.html'
        source = fetch(source_path)
        source_metadata = envelope(source)
        source_read = Read()
        source_read.feed(source)
        if (source_metadata.roots != [(lang, 'yes')] or
                source_metadata.source_markers != [('html', '1')] or
                source_metadata.shell_markers or
                source_metadata.canonicals not in ([], [ORIGIN + path]) or
                source_read.lang != lang or not source_read.noindex or
                len(source_metadata.robots) != 1):
            raise ValueError(f'Invalid criticism corpus metadata: {source_path}')
        after_body, robots = source_metadata.robots[0]
        if after_body or not {'noindex', 'follow'} <= robots or robots & {'index', 'nofollow'}:
            raise ValueError(f'Criticism corpus must declare noindex,follow: {source_path}')
        records = entries(source)
        if {row[0] for row in records} != set(toc):
            raise ValueError(f'Criticism notebook and corpus IDs differ: {path}')
    elif metadata.source_markers:
        raise ValueError(f'Unexpected corpus passed as notebook: {path}')
    if not records or any(not title for _, title, _, _, _ in records):
        raise ValueError(f'Missing criticism titles: {path}')
    return records

def attach_map(records, lang, source):
    edition = 'en/' if lang == 'en' else ''
    _, marker, payload = source.partition('mapCatalogue.items =')
    if not marker:
        raise ValueError(f'Missing map cards: {lang}')
    cards, _ = json.JSONDecoder().raw_decode(payload.lstrip())
    expected = {row[0] for row in records}
    map_fields = {}
    for card in cards:
        number = card['id']
        if type(number) is not int or number < 1:
            raise ValueError(f'Invalid map ID: {lang}')
        key = f'{number:03d}'
        url = f'{ORIGIN}/objections/{edition}#list/cr-{key}'
        if key in map_fields or card['article'] != url:
            raise ValueError(f'Invalid map-to-catalogue link: {lang} CR-{key}')
        question, answer = (clean(card[k]) for k in ('q', 'conclusion'))
        if not question or len(question) > 160 or not answer or len(answer) > 500:
            raise ValueError(f'Invalid short question or answer: {lang} CR-{key}')
        map_fields[key] = [question, answer]
    if set(map_fields) != expected:
        raise ValueError(f'Map and catalogue IDs differ: {lang}; keep the previous index.')
    return [row + [map_fields[row[0]]] for row in records]


def merge_queries(editions, queries):
    if not isinstance(queries, dict) or set(queries) != set(editions):
        raise ValueError('Curated criticism queries must match the catalogue languages.')
    for lang, additions in queries.items():
        by_id = {row[0]: row for row in editions[lang]}
        if not isinstance(additions, dict) or set(additions) - set(by_id):
            raise ValueError(f'Unknown curated criticism ID: {lang}')
        for key, phrases in additions.items():
            if not isinstance(phrases, list) or any(
                not isinstance(phrase, str) or not phrase.strip() or phrase != clean(phrase)
                for phrase in phrases
            ):
                raise ValueError(f'Invalid curated criticism query: {lang} CR-{key}')
            related = by_id[key][3]
            related[:] = list(dict.fromkeys([*related, *phrases]))


def main():
    editions = {lang: rows(path, lang, body(path)) for lang, path in
                [('en', '/objections/en/'), ('ru', '/objections/')]}
    ids = {lang: {row[0] for row in records} for lang, records in editions.items()}
    if ids['en'] != ids['ru']:
        raise ValueError('Criticism catalogue editions differ; keep the previous index.')
    for lang, records in editions.items():
        dest = ROOT / f'data/criticism-{lang}.json'
        if dest.exists():
            previous = {row[0] for row in json.loads(dest.read_text(encoding='utf-8'))}
            if previous - ids[lang]:
                raise ValueError(f'Missing previously published entries in {lang}; review before rebuilding.')
    editions = {lang: attach_map(editions[lang], lang, body(path)) for lang, path in
                [('en', '/mapobjections/en/catalog.js'), ('ru', '/mapobjections/catalog.js')]}
    queries = json.loads((ROOT / 'data/criticism-queries.json').read_text(encoding='utf-8'))
    merge_queries(editions, queries)
    for lang, records in editions.items():
        (ROOT / f'data/criticism-{lang}.json').write_text(
            json.dumps(records, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        print(f'{lang}: {len(records)} criticism discussions')

if __name__ == '__main__':
    main()
