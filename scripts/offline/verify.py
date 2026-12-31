"""Audit an extracted distribution and compare its contents with the shipped ZIP."""
import argparse
from collections import Counter
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path
import subprocess
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                if value in self.ids:
                    raise ValueError(f"Duplicate HTML ID {value}")
                self.ids.add(value)
            elif value and key in ("src", "href", "poster", "data-film"):
                self.refs.append((tag, key, value))


def zip_files(z):
    names = z.namelist()
    if len(names) != len(set(names)) or z.testzip():
        raise ValueError(f"Duplicate path or CRC failure in {z.filename}")
    return names


def verify(folder, archive, media):
    base = folder.resolve()
    pages = {}
    counts = Counter()
    with ZipFile(archive) as z:
        names = zip_files(z)
        required = {"START.html", "shortfilm-kit/docs/index.html",
                    "shortfilm-kit/docs/en/index.html", "shortfilm-kit/docs/ja/templates.html"}
        if not required.issubset(names):
            raise ValueError("Missing entry page")
        for name in names:
            f = (base / name).resolve()
            if not f.is_relative_to(base) or not f.is_file() or f.read_bytes() != z.read(name):
                raise ValueError(f"Missing or changed file {name}")
            counts["files"] += 1
            if f.suffix == ".html":
                pages[f] = Page(f.read_text(encoding="utf-8"))
            if f.suffix == ".json":
                json.loads(f.read_bytes())
                counts["json"] += 1
            if f.suffix == ".zip":
                with ZipFile(BytesIO(z.read(name))) as bundle:
                    zip_files(bundle)
                    counts["nested_zips"] += 1
            if media and f.suffix in (".mp4", ".webm", ".jpg", ".png"):
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(f),
                                "-map", "0:v:0", "-map", "0:a?", "-f", "null", "-"], check=True)
                counts["videos" if f.suffix in (".mp4", ".webm") else "images"] += 1
    counts["pages"] = len(pages)
    files = set(names)
    for f, page in pages.items():
        for tag, key, value in page.refs:
            url = urlsplit(value)
            if url.scheme or url.netloc:
                if url.scheme == "data":
                    continue
                if key != "href" or tag not in ("link", "a"):
                    raise ValueError(f"External resource in {f}: {value}")
                counts["external_refs_not_fetched"] += 1
                continue
            dest = (f.parent / unquote(url.path)).resolve() if url.path else f
            if not dest.is_relative_to(base) or dest.relative_to(base).as_posix() not in files:
                raise ValueError(f"Offline link needs an explicit file in {f}: {value}")
            if url.fragment and dest in pages and unquote(url.fragment) not in pages[dest].ids:
                raise ValueError(f"Missing fragment in {f}: {value}")
            counts["local_refs"] += 1
    return dict(counts)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--archive", type=Path)
    cli.add_argument("--media", action="store_true", help="Decode every video and image with FFmpeg")
    args = cli.parse_args()
    print(json.dumps(verify(args.folder, args.archive or args.folder / "shortfilm-studio.zip", args.media)))
