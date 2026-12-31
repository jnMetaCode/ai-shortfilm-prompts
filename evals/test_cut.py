"""Exercise the shipped local exporter with synthetic video and the bundled watch footage."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.render_cut import render, subtitles, stamp, probe


class Cut(unittest.TestCase):
    def test_shipped_source(self):
        js = (ROOT / "docs/assets/cut-renderer.js").read_text(encoding="utf-8")
        self.assertEqual(json.loads(js.split("window.CUT_RENDERER = ", 1)[1].rstrip(";\n")),
                         (ROOT / "scripts/render_cut.py").read_text(encoding="utf-8"))

    def test_timing(self):
        shot = {"cues":[{"from":150,"to":850,"text":"  line 1\n\nline 2 "}]}
        self.assertEqual(list(subtitles(shot,3000,4458)),[(3219,4239,"line 1\nline 2")])
        self.assertEqual(stamp(3600001),"01:00:00,001")
        shot["cues"].append({"from":800,"to":900,"text":"overlap"})
        with self.assertRaises(ValueError):
            list(subtitles(shot,0,1000))

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"FFmpeg required")
    def test_case_study_frames(self):
        # The 24 fps preview cuts to the lit phone at frame 214 (zero based).
        # Sample a patch inside the display up to the moment it goes dark.
        demo = ROOT / "docs/assets/demo/companion.webm"
        def decode(path, filters):
            return subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
                                            "-vf", filters, "-pix_fmt", "gray", "-f", "rawvideo", "-"])
        def frame_rate(path):
            return subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                            "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0",
                                            str(path)]).strip()
        self.assertEqual(frame_rate(demo), b"24/1")
        patch = decode(demo, "trim=start_frame=213:end_frame=253,crop=12:12:56:580")
        self.assertEqual(len(patch), 40*144)
        brightness = [sum(patch[i:i+144])/144 for i in range(0, len(patch), 144)]
        self.assertLess(brightness[0], 150)
        self.assertGreater(min(brightness[1:35]), 170)
        self.assertLess(max(brightness[37:]), 60)
        for lang in ("zh", "en", "ja"):
            film = ROOT / f"docs/assets/cuts/watch-{lang}.webm"
            self.assertEqual(frame_rate(film), b"24/1")
            self.assertEqual(len(decode(film, "scale=8:8")), 107*64)

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"FFmpeg required")
    def test_mixed_sources_audio_captions_and_recovery(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            (base / "clips").mkdir()
            frames = [("red","320x180",24),("blue","180x320",30)]
            shots = []
            for i,(color,geom,fps) in enumerate(frames,1):
                args=["ffmpeg","-nostdin","-v","error","-f","lavfi","-i",f"color=c={color}:s={geom}:r={fps}:d=0.5"]
                if i==2:
                    args+=["-f","lavfi","-i","anoisesrc=duration=0.5:amplitude=0.1:sample_rate=44100","-c:a","aac"]
                args+=["-c:v","libx264","-pix_fmt","yuv420p","-f","mp4",str(base/"clips"/f"{i:05}.media")]
                subprocess.run(args,check=True)
                shots.append(dict(code=str(i),action="<script>unsafe</script>",cast=[dict(name="Actor",profile="Blue coat")],
                                  place="Hall",prompt="<img onerror=x>",cues=[dict(text="Test",**{"from":100,"to":900})]))
            data = dict(type="shortfilm-cut",version=1,fps=24,lang="en",burn=False,shots=shots)
            (base/"cut.json").write_text(json.dumps(data),encoding="utf-8")
            first=render(base)
            meta=probe(first/"cut.mp4")
            self.assertEqual((meta["width"],meta["height"],meta["audio"]),(320,180,True))
            self.assertAlmostEqual(float(meta["duration"]),1,places=2)
            decoded=subprocess.check_output(["ffmpeg","-v","error","-i",str(first/"cut.mp4"),"-map","0:a:0",
                                             "-ac","1","-ar","48000","-f","s16le","-"])
            self.assertTrue(len(decoded)>=96000 and not any(decoded[:42000]) and any(decoded[56000:94000]))
            self.assertIn("00:00:00,550 --> 00:00:00,950",(first/"cut.srt").read_text())
            page=(first/"index.html").read_text(encoding="utf-8")
            self.assertIn("&lt;script&gt;",page)
            self.assertNotIn("<img onerror",page)
            self.assertEqual(len(list((first/"frames").glob("*.jpg"))),6)
            if shutil.which("pango-view"):
                second=render(base,True)
                self.assertEqual(second.name,"result-2")
                self.assertNotEqual((first/"frames/6.jpg").read_bytes(),(second/"frames/6.jpg").read_bytes())
                self.assertEqual((first/"cut.srt").read_bytes(),(second/"cut.srt").read_bytes())
            (base/"clips/00002.media").unlink()
            with self.assertRaises(ValueError):
                render(base)
            self.assertTrue((first/"cut.mp4").exists())


if __name__=="__main__":
    unittest.main()
