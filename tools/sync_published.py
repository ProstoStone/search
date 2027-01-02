#!/usr/bin/env python3
"""Build full-text search rows from the portfolio's published, same-origin sitemaps."""
import concurrent.futures
import json
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

from collect_supplement import Read, clean

ORIGIN = "https://prostostone.github.io"
ROOT = Path(__file__).resolve().parents[1]
ROUTE = re.compile(r"/(?:[A-Za-z0-9][A-Za-z0-9_-]*/)+(?:[A-Za-z0-9][A-Za-z0-9_-]*\.html)?")
MAP = re.compile(r"/(?:[A-Za-z0-9][A-Za-z0-9_-]*/)*sitemap(?:-[A-Za-z0-9_-]+)?\.xml")
KNOWN = {"yavlenie": "article", "second-reading": "second-reading", "Justresearch": "Justresearch"}


def same_origin_path(value, pattern):
    if isinstance(value, str) and value.startswith(ORIGIN + "/"):
        path = value[len(ORIGIN):]
        if pattern.fullmatch(path):
            return path
    return None


def load(path):
    if not (ROUTE.fullmatch(path) or MAP.fullmatch(path) or path in {"/projects/catalog.json", "/mapobjections/catalog.js", "/mapobjections/en/catalog.js"}):
        raise ValueError(f"Outside the approved publication paths: {path}")
    return subprocess.check_output([
        "curl", "--silent", "--show-error", "--fail", "--connect-timeout", "6",
        "--max-time", "25", "--retry", "2", "--retry-max-time", "40", "--max-filesize", "5000000",
        "--header", "Cache-Control: no-cache", "--write-out", "\n%{http_code}", ORIGIN + path,
    ]).decode("utf-8").rsplit("\n", 1)


def body(path):
    data, status = load(path)
    if status != "200":
        raise RuntimeError(f"{path}: expected HTTP 200, got {status}")
    return data


def discover(registrations, fetch=body):
    queue = ["/sitemap.xml", *registrations]
    seen, pages = set(), set()
    while queue:
        path = queue.pop(0)
        if path in seen or path == "/sitemap-root.xml" or path.startswith("/search/"):
            continue
        if not MAP.fullmatch(path) or len(seen) >= 80:
            raise ValueError(f"Invalid sitemap or sitemap limit: {path}")
        seen.add(path)
        root = ET.fromstring(fetch(path))
        tag = root.tag.split("}")[-1]
        if tag == "sitemapindex":
            for loc in root.findall("./{*}sitemap/{*}loc"):
                child = same_origin_path((loc.text or "").strip(), MAP)
                if child:
                    queue.append(child)
        elif tag == "urlset":
            for loc in root.findall("./{*}url/{*}loc"):
                page = same_origin_path((loc.text or "").strip(), ROUTE)
                if page and not page.startswith("/search/"):
                    if path.count("/") > 1 and not page.startswith(path.rsplit("/", 1)[0] + "/"):
                        continue
                    pages.add(page)
        else:
            raise ValueError(f"Expected a sitemap index or URL set: {path}")
        if len(pages) > 2500:
            raise ValueError("Too many published URLs; check the sitemap before raising the limit.")
    return sorted(pages)


def classify(path, catalog):
    repo, rel = path.lstrip("/").split("/", 1)
    if repo == "map":
        return None  # The interactive map already has its own Project result.
    if repo == "objections" and re.fullmatch(r"(?:en/)?cr-\d{3}\.html", rel):
        return None  # Individual objections already have dedicated criticism results.
    if repo == "Monophenomenalism" and re.fullmatch(
        r"(?:index|texts|(?:model|monophenomenalism|working_map)(?:_en)?(?:-[123])?)\.html", rel
    ):
        return None  # Existing excerpts and editorial questions stay in the primary index.
    untranslated = rel.removeprefix("en/")
    if repo == "yavlenie":
        if untranslated not in {"", "index.html"} and not untranslated.startswith(("catalog/", "works/")):
            return "article"
        return None  # Reading editions are duplicates.
    if repo in ("Justresearch", "second-reading"):
        if re.fullmatch(r"[0-9]+\.html|(?:about|findings|sources)\.html", untranslated):
            return KNOWN[repo]
        if untranslated in {"", "index.html", "entries.html", "bookmarks.html"}:
            return None
        return KNOWN[repo]
    for work in catalog.get("works", []):
        if ORIGIN + path in work.get("urls", {}).values():
            return "work"
    return "material"


def row(path, kind, html):
    read = Read()
    read.feed(html)
    if read.noindex or read.canonical != ORIGIN + path:
        return None
    language = read.lang.lower().split("-", 1)[0]
    if language not in {"ru", "en"}:
        return None
    title = clean("".join(read.title)).rsplit(" · ", 1)[0].strip()
    article = clean("".join(read.article))
    main = clean("".join(read.main))
    if kind == "article" or re.search(r"/\d+\.html$", path):
        main = article or main
    elif article:
        main = article
    if path in ("/objections/", "/objections/en/") and 'data-corpus-source=' in html:
        # Keep the canonical notebook as the only result. Its body is now loaded separately.
        from sync_criticism import rows as validate, NOTEBOOKS
        if NOTEBOOKS.get(language) != path:
            raise ValueError(path)
        source = body(path + "corpus.html")
        validate(path, language, html, fetch=lambda _: source)
        corpus = Read()
        corpus.feed(source)
        text = clean("".join(corpus.article or corpus.main))
        if not text:
            raise ValueError("Empty criticism corpus: " + path)
        main += " " + text
    if not title or not main:
        return None
    desc = clean(read.desc)
    return [language, kind, title, path, desc if len(desc) <= 235 else "", clean(desc + " " + main)]


def main():
    config = json.loads((ROOT / "data/source-sitemaps.json").read_text(encoding="utf-8"))
    catalog = json.loads(body("/projects/catalog.json"))
    candidates = [(path, kind) for path in discover(config["extraSitemaps"]) if (kind := classify(path, catalog))]

    def collect(item):
        path, kind = item
        result = row(path, kind, body(path))
        if not result:
            print(f"Skipped (not an indexable canonical RU/EN text): {path}", file=sys.stderr)
        return result

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        rows = [r for r in pool.map(collect, candidates) if r]
    # Do not silently replace the main collections with an empty/broken snapshot.
    for lang in ("ru", "en"):
        for kind in KNOWN.values():
            if not any(r[:2] == [lang, kind] for r in rows):
                raise RuntimeError(f"Expected collection is missing: {lang}/{kind}")
    print(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
