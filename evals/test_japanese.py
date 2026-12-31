"""Offline checks for the Japanese editor and its source templates."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_data(file):
    js = (ROOT / file).read_text(encoding="utf-8")
    return json.loads(js.split(" = ", 1)[1].strip().removesuffix(";"))


class JapaneseBuilderTest(unittest.TestCase):
    def test_catalogue_and_static_pages(self):
        ja = load_data("docs/ja/genres.js")
        library = (ROOT / "docs/ja/library.html").read_text(encoding="utf-8")
        catalogue = json.loads((ROOT / "templates/index.json").read_text(encoding="utf-8"))
        self.assertEqual(catalogue["count"], len(catalogue["templates"]))
        entries = [x for x in catalogue["templates"] if x["lang"] == "ja"]
        modules = [x for x in entries if x["kind"] == "module"]
        self.assertEqual([x["id"] for x in modules], ["project-planner"])
        self.assertTrue(modules[0]["source"].endswith("/ja/guide.html#planner"))
        entries = [x for x in entries if x["kind"] == "genre"]
        self.assertCountEqual([x["id"] for x in entries], [g["id"] for g in ja])
        by_id = {x["id"]: x for x in entries}
        for genre in ja:
            slug = genre["id"]
            with self.subTest(slug=slug):
                entry = by_id[slug]
                self.assertEqual(entry["title"], genre["label"])
                self.assertEqual(entry["file"], f"templates/ja/{slug}.md")
                self.assertEqual(entry["negative"], genre["negative"])
                self.assertTrue(entry["hasPrompt"])
                self.assertTrue(entry["description"])
                self.assertNotIn("ネガティブプロンプト", entry["prompt"])
                self.assertEqual(entry["variables"], [
                    {"name": v["name"], "example": v["example"]} for v in genre["vars"]
                ])
                self.assertTrue(entry["source"].endswith("/ja/library.html#" + slug))
                self.assertEqual(library.count(f'<section id="{slug}">'), 1)
                self.assertIn(f'href="index.html?g={slug}"', library)
                for suffix in (".html", ".zh.html"):
                    self.assertIn(f'href="../p/{slug}{suffix}"', library)
                    self.assertTrue((ROOT / "docs/p" / (slug + suffix)).is_file())

    def test_genres(self):
        ja = load_data("docs/ja/genres.js")
        legacy = load_data("docs/assets/builder-data.js")
        guide = (ROOT / "README.ja.md").read_text(encoding="utf-8")
        ids = [g["id"] for g in ja]
        self.assertEqual(len(ids), 21)
        self.assertEqual(len(set(ids)), len(ids))
        self.assertCountEqual(ids, [p.stem for p in (ROOT / "templates/ja").glob("*.md")])
        for language in ("zh", "en"):
            self.assertEqual(ids, [g["id"] for g in legacy[language]])
        for genre in ja:
            with self.subTest(genre=genre["id"]):
                path = f'templates/ja/{genre["id"]}.md'
                self.assertTrue((ROOT / path).is_file())
                self.assertIn(path, guide)
                prompt = genre["prompt"]
                self.assertEqual(re.findall(r"^(\d) · ", prompt, re.M), list("12345"))
                self.assertEqual(re.findall(r"^\d〜\d秒", prompt, re.M), ["0〜2秒", "2〜6秒", "6〜8秒"])
                self.assertEqual([v["name"] for v in genre["vars"]], ["subject", "place"])
                self.assertTrue(all(v["example"] and v["alts"] for v in genre["vars"]))
                self.assertIn("{{place}}。主役は{{subject}}。", prompt)
                self.assertEqual(prompt.count("{{"), 2)
                self.assertTrue(genre["negative"])
                self.assertNotIn("ネガティブプロンプト", prompt)


if __name__ == "__main__":
    unittest.main()
