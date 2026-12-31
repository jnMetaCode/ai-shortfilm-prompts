"""Check what the static server actually ships, including links emitted from Markdown."""
import json
import os
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import unquote, urlsplit

from run_evals import CHECKLIST, parse_verdict

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                self.ids.add(value)
            if key in ("href", "src", "poster") and value:
                self.links.append(value)


class Site(unittest.TestCase):
    def test_references(self):
        # Match Git's exact filenames even on a case-insensitive Mac volume.
        files = {p for p in DOCS.rglob("*") if p.is_file()}
        pages = {p: Page(p) for p in files if p.suffix == ".html"}
        bad = []
        for path, page in pages.items():
            for url in page.links:
                link = urlsplit(url)
                if link.scheme or link.netloc:
                    continue
                name = unquote(link.path)
                base = DOCS if name.startswith("/") else path.parent
                target = Path(os.path.abspath(base / name.lstrip("/"))) if name else path
                if target.is_dir():
                    target /= "index.html"
                if target not in files or not target.resolve().is_relative_to(DOCS):
                    bad.append((path.name, url))
                elif target in pages and link.fragment:
                    if unquote(link.fragment) not in pages[target].ids:
                        bad.append((path.name, url))
        self.assertFalse(bad, bad)

    def test_japanese_skill_keeps_external_source(self):
        guide = Page(DOCS / "ja" / "guide.html")
        self.assertIn("https://github.com/jnMetaCode/ai-shortfilm-prompts/blob/main/"
                      "skills/shortfilm-prompt/SKILL.md", guide.links)

    def test_judge(self):
        n = len(CHECKLIST)
        good = dict(passes=list(range(1, n)), fails=[dict(n=n, why="Missing advice")], score=n-1)
        self.assertEqual(parse_verdict(json.dumps(good))[0], n-1)
        for change in (dict(score=42), dict(score=n), dict(passes=[1]*(n-1)), dict(fails=[]),
                       dict(passes=[True]+list(range(2, n))), dict(fails=[dict(n=1, why="Duplicate")])):
            with self.assertRaises(ValueError):
                parse_verdict(json.dumps({**good, **change}))


if __name__ == "__main__":
    unittest.main()
