#!/usr/bin/env python3
"""Read the public editions or a local copy. Never write into a source repository."""
import argparse
import concurrent.futures
import json
import re
import subprocess
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

ORIGIN = "https://prostostone.github.io/Monophenomenalism/"
BOOKS = ("model", "monophenomenalism", "working_map")
BLOCKS = {"p", "li", "tr", "blockquote", "dd", "dt", "pre", "figcaption"}
HEADINGS = {f"h{n}" for n in range(1, 7)}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
SKIP = {"head", "script", "style", "nav", "footer", "button", "svg", "noscript", "audio"}
UI_CLASSES = {"reading-toolbar", "pagination", "back", "full-text-link", "site-music", "site-music-widget", "sr-only", "ecosystem-footer-tools"}

def clean(s):
    return " ".join(s.split())

def directive(s):
    return quote(s, safe="").replace("-", "%2D")

def page_stem(book, lang, part):
    return book + ("_en" if lang == "en" else "") + f"-{part}.html"

def target(path, title, anchor):
    if anchor:
        return path + "#" + quote(anchor, safe="-_.")
    return path + "#:~:text=" + directive(title)

class Source(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path, self.stack, self.sections = path, [], []
        self.bits, self.heading = [], None
        self.current = None
        self.ids = Counter()
        self.body = False

    def flush(self):
        value = clean("".join(self.bits))
        self.bits.clear()
        if value and self.current is not None and value not in self.current[2]:
            if not re.match(r"^(?:←|→|⬅|Next:|Previous:|Часть \d\s*[/из]|Part \d\s*[/of])", value):
                self.current[2].append(value)

    def handle_starttag(self, tag, attributes):
        attr = dict(attributes)
        if tag == "body":
            self.body = True
        if attr.get("id"):
            self.ids[attr["id"]] += 1
        skip = (self.stack[-1][1] if self.stack else False) or tag in SKIP or bool(UI_CLASSES.intersection((attr.get("class") or "").split())) or "hidden" in attr
        if tag not in VOID:
            self.stack.append((tag, skip))
        if not self.body or skip:
            return
        if tag in HEADINGS:
            self.flush()
            self.heading = (tag, attr.get("id") or "")
        elif tag in BLOCKS:
            self.flush()
        elif tag in {"br", "td", "th"}:
            self.bits.append(" ")

    def handle_endtag(self, tag):
        start = next((i for i in range(len(self.stack) - 1, -1, -1) if self.stack[i][0] == tag), None)
        if start is None:
            return
        skip = self.stack[start][1]
        del self.stack[start:]
        if not self.body or skip:
            return
        if self.heading and tag == self.heading[0]:
            title = clean("".join(self.bits))
            self.bits.clear()
            anchor = self.heading[1]
            self.heading = None
            if title:
                self.current = [title, anchor, []]
                self.sections.append(self.current)
        elif tag in BLOCKS or tag == "body":
            self.flush()
        elif tag in {"td", "th"}:
            self.bits.append(" ")

    def handle_data(self, data):
        if self.body and not (self.stack and self.stack[-1][1]):
            self.bits.append(data)

    def results(self, book):
        self.flush()
        for title, anchor, blocks in self.sections:
            if blocks and len(title) > 1:
                yield [book, title, target(self.path, title, anchor if self.ids[anchor] == 1 else ""), blocks]

class Catalog(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.item = None
        self.results = {"ru": [], "en": []}
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        href = d.get("href", "")
        p = urlsplit(href)
        if tag == "a" and d.get("hreflang") in self.results and p.fragment and not p.netloc and not p.scheme and re.fullmatch(r"(?:model|monophenomenalism|working_map)(?:_en)?-[123]\.html",p.path):
            self.item = [d["hreflang"], href, []]
    def handle_data(self, data):
        if self.item:
            self.item[2].append(data)
    def handle_endtag(self, tag):
        if tag == "a" and self.item:
            lang, href, pieces = self.item
            self.results[lang].append([clean("".join(pieces)), href])
            self.item = None

# These distinct editorial answers intentionally cite the same paragraph.
SHARED_FAQ_DESTINATIONS = {
    "model-2.html#consequence-1-1-9": {
        "Если у явления нет свойств, значит, цвета не существуют?",
        "Почему свойства считаются концепциями?",
    },
    "model_en-2.html#consequence-1-1-9": {
        "If the phenomenon has no properties, does that mean colors do not exist?",
        "Why are properties concepts?",
    },
}


def validate_faq_destinations(faq):
    titles_by_url = defaultdict(list)
    for title, url, *_ in faq:
        titles_by_url[url].append(title)
    for url, titles in titles_by_url.items():
        if len(titles) > 1:
            allowed = SHARED_FAQ_DESTINATIONS.get(url)
            if allowed is None or len(titles) != len(allowed) or set(titles) != allowed:
                raise AssertionError(f"Duplicate FAQ destination: {url}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Local copy of published HTML; default fetches official site")
    args = parser.parse_args()
    base = Path(__file__).resolve().parents[1]
    out = base / "data"
    out.mkdir(exist_ok=True)
    names = [page_stem(book, lang, part) for lang in ("ru", "en") for book in BOOKS for part in (1, 2, 3)] + ["texts.html"]

    def load(name):
        if args.source:
            return (args.source / name).read_text(encoding="utf-8")
        return subprocess.check_output(["curl", "-fsSL", "--connect-timeout", "6", "--max-time", "20", ORIGIN + name]).decode("utf-8")

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        html = dict(zip(names, pool.map(load, names), strict=True))
    catalog = Catalog()
    catalog.feed(html.pop("texts.html"))
    assert all(len(items) >= 60 for items in catalog.results.values()), "Published topic index was not found"
    notes = json.loads((base / "data" / "notes.json").read_text(encoding="utf-8"))
    seen_notes = set()
    extras = json.loads((base / "data" / "extra.json").read_text(encoding="utf-8"))
    assert set(extras) == {"ru", "en"} and len(extras["ru"]) == len(extras["en"]), "Supplemental questions must be bilingual"
    for lang in ("ru", "en"):
        sections = []
        for book in BOOKS:
            for part in (1, 2, 3):
                name = page_stem(book, lang, part)
                # Several Russian Working Map subsections are printed as bold paragraph leads.
                raw = re.sub(r"<p[^>]*>\s*<strong>(\d+\.\d+\.[\s\S]*?)</strong>", r"<h4>\1</h4><p>", html[name]) if book == "working_map" and lang == "ru" else html[name]
                if book == "model" and part == 1:
                    # This part lists all later implications a second time as a contents list.
                    cut = re.search(r"<h2[^>]*>\s*(?:Список следствий|List of implications)\s*</h2>", raw, re.I)
                    if cut:
                        raw = raw[:cut.start()]
                doc = Source(name)
                doc.feed(raw)
                chunk = list(doc.results(book))
                assert len(chunk) >= (3 if book == 'model' and part == 1 else 5), f"Source looks incomplete: {name}"
                sections.extend(chunk)
        questions = catalog.results[lang]
        faq = []
        for question, href in questions:
            record = notes.get(question, {})
            if question in notes:
                seen_notes.add(question)
            faq.append([question, href, record.get("aliases", []), record.get("note", "")])
        for title, href, aliases, note in extras[lang]:
            ref = urlsplit(href)
            assert ref.path in html and ref.path in {page_stem(book, lang, n) for book in BOOKS for n in (1, 2, 3)}
            assert not ref.netloc and not ref.scheme and ref.fragment and aliases and note, title
            source = html[ref.path]
            if ref.fragment.startswith(":~:text="):
                needle = unquote(ref.fragment[8:])
                assert needle in clean(re.sub("<[^>]+>", " ", source)), (href, needle)
            else:
                assert source.count('id="' + unquote(ref.fragment) + '"') == 1, href
            faq.append([title, href, aliases, note])
        assert all(row[2] and row[3] for row in faq), "Every editorial question needs aliases and a note"
        data = {"sections": sections, "faq": faq}
        validate_faq_destinations(faq)
        (out / f"{lang}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(lang, len(sections), "sections,", len(faq), "questions,", sum(bool(row[3]) for row in faq), "notes")
    assert set(notes) == seen_notes, f"Stale question keys: {set(notes) - seen_notes}"

if __name__ == "__main__":
    main()
