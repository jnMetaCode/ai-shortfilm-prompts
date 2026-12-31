"""Refresh stills for the existing public previews. Run only when a clip or cue changes."""
from pathlib import Path
from subprocess import run

from showcase import FILMS, STORE_POSTERS

MEDIA = Path(__file__).resolve().parents[1] / "docs" / "assets" / "demo"


def main():
    frames = [(slug, at, f"{slug}-{round(at * 1000)}") for slug, _, _, _, cues, _ in FILMS for at, *_ in cues]
    frames.extend((slug, at, slug) for slug, at in STORE_POSTERS)
    for slug, at, name in frames:
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", str(MEDIA / f"{slug}.webm"),
             "-frames:v", "1", "-q:v", "3", str(MEDIA / f"{name}.jpg")], check=True)


if __name__ == "__main__":
    main()
