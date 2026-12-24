"""Take a text-only snapshot from three public repositories. Never modify them."""
import argparse
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET

ORIGIN = "https://prostostone.github.io/"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
OMIT = {"nav", "footer", "script", "style", "svg", "button", "audio", "video", "aside", "noscript"}
BLOCKS = {"p", "h1", "h2", "h3", "h4", "li", "blockquote", "dt", "dd"}
def clean(s):
    return " ".join(s.split())

class Read(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.hidden = []
        self.canonical = self.desc = self.lang = ""
        self.noindex = False
        self.title = []
        self.main = []
        self.article = []
    def handle_starttag(self, tag, attrib):
        attrs = dict(attrib)
        if tag == "html":
            self.lang = attrs.get("lang", "")
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href", "")
        if tag == "meta" and attrs.get("name") == "description":
            self.desc = attrs.get("content", "")
        if tag == "meta" and attrs.get("name") == "robots" and "noindex" in attrs.get("content", "").lower():
            self.noindex = True
        if tag not in VOID:
            self.stack.append(tag)
            self.hidden.append("hidden" in attrs or attrs.get("aria-hidden") == "true")
        if tag in BLOCKS:
            self.handle_data(" ")
    def handle_endtag(self, tag):
        if tag not in self.stack:
            return
        if tag in BLOCKS:
            self.handle_data(" ")
        i = len(self.stack)-1-self.stack[::-1].index(tag)
        del self.stack[i:]
        del self.hidden[i:]
    def handle_data(self, text):
        s = self.stack
        if OMIT.intersection(s) or any(self.hidden):
            return
        if "title" in s:
            self.title.append(text)
        if "main" in s:
            self.main.append(text)
        if "article" in s:
            self.article.append(text)

def article_rows(root):
    for path in sorted((root / "content").rglob("*.md")):
        title, desc, _, _, body = path.read_text().split("\n", 4)
        rel = path.relative_to(root / "content")
        lang = "en" if rel.parts[0] == "en" else "ru"
        route = "/yavlenie/" + rel.with_suffix("").as_posix() + "/"
        # Text is indexed; Markdown link destinations and illustrations are not.
        body = re.sub(r"!?\[([^\]]*)\]\([^\n]*?\)", r"\1", body)
        yield [lang, "article", title.strip(), route, desc.strip(), clean(body)]

def research_rows(root,name):
    allowed = {urlparse(x.text).path for x in ET.parse(root / "sitemap.xml").findall("./{*}url/{*}loc")}
    for path in sorted(root.rglob("*.html")):
        if ".git" in path.parts:
            continue
        rel = path.relative_to(root).as_posix()
        if not re.fullmatch(r"(?:en/)?(?:\d+|findings|about)\.html", rel):
            continue
        route = f"/{name}/{rel}"
        if route not in allowed:
            continue
        read = Read()
        read.feed(path.read_text())
        assert not read.noindex and read.canonical == ORIGIN.rstrip("/") + route, route
        lang = read.lang
        assert lang in {"ru","en"}, route
        title = clean("".join(read.title)).rsplit(" · ", 1)[0].strip()
        numbered = path.stem.isdigit()
        body = clean("".join(read.article if numbered else read.main))
        assert title and len(body) > 160, (route,title)
        yield [lang, name, title, route, clean(read.desc) if len(read.desc) <= 235 else "", clean(read.desc + " " + body)]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("sources", type=Path, help="directory containing the three public checkouts")
    args = parser.parse_args()
    rows = list(article_rows(args.sources / "yavlenie"))
    for name in ("second-reading", "Justresearch"):
        rows.extend(research_rows(args.sources / name, name))
    assert len({r[3] for r in rows}) == len(rows)
    print(json.dumps(rows,ensure_ascii=False,separators=(",",":")))

if __name__ == "__main__":
    main()
