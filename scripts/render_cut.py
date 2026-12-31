#!/usr/bin/env python3
"""Offline rough cut. Use numbered local videos only. No network or project-supplied commands."""
import argparse
from decimal import Decimal, ROUND_HALF_UP
from html import escape
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile


def run(args, cwd=None):
    env = dict(os.environ)
    if sys.platform == "darwin":
        env["LC_ALL"] = "en_US.UTF-8"
    return subprocess.run(args, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                          env=env, check=True).stdout


def rounded(value):
    return int(Decimal(value).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def stamp(ms):
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"


def probe(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Missing clip {path.name}")
    info = json.loads(run(["ffprobe", "-v", "error", "-protocol_whitelist", "file",
                           "-format_whitelist", "mov,matroska,webm,avi", "-show_streams", "-show_format",
                           "-of", "json", str(path)]))
    streams = info["streams"]
    video = next((s for s in streams if s["codec_type"] == "video" and not s.get("disposition", {}).get("attached_pic")), None)
    if not video:
        raise ValueError(f"No video in {path.name}")
    duration = Decimal(video.get("duration") or info["format"]["duration"])
    if not duration.is_finite() or duration <= 0:
        raise ValueError(f"Invalid duration in {path.name}")
    w, h = video["width"], video["height"]
    angle = next((s["rotation"] for s in video.get("side_data_list", []) if "rotation" in s), 0)
    if abs(angle) % 180 == 90:
        w, h = h, w
    return dict(duration=duration, width=w, height=h, stream=video["index"],
                audio=any(s["codec_type"] == "audio" for s in streams))


def subtitles(shot, start, end):
    previous = 0
    for c in shot.get("cues", []):
        a, b = c["from"], c["to"]
        if type(a) is not int or type(b) is not int or not previous <= a < b <= 1000:
            raise ValueError("Invalid caption timing")
        previous = b
        text = "\n".join(line.strip() for line in c["text"].splitlines() if line.strip())
        if not text:
            continue
        left, right = (start + ((end-start)*v+500)//1000 for v in (a,b))
        if right <= left:
            raise ValueError("Caption too short for the selected video")
        yield left, right, text


def caption_png(path, text, w, h, lang):
    # Plain UTF-8 files avoid interpreting caption text as markup or filter expressions.
    src = path.with_suffix(".txt")
    src.write_text(text, encoding="utf-8")
    font = "Sans"
    if sys.platform == "darwin":
        font = {"zh-CN": "PingFang SC", "ja": "Hiragino Sans"}.get(lang, font)
    size = max(8, min(round(h*.065), round(w*.048)))
    while size >= 7:
        margin = max(2, size//3)
        args = ["pango-view", "-q", "--pixels", "--font", f"{font} {size}", "--language", lang,
                "--align=center", "--wrap=word-char", "--background=#000000be", "--foreground=white",
                "--margin", str(margin), "-o", str(path)]
        run(args + [str(src)])
        pw, ph = struct.unpack(">II", path.read_bytes()[16:24])
        if pw > w*.92:
            run(args + ["--width", str(int(w*.92)-margin*2), str(src)])
            pw, ph = struct.unpack(">II", path.read_bytes()[16:24])
        if ph <= h*.4 and pw <= w:
            return
        size -= max(1, size//5)
    raise ValueError("Caption is too long for this frame. Split it and export again.")


def encode(src, meta, temp, idx, w, h, fps, frames, audio, caps, start, lang):
    args = ["ffmpeg", "-v", "error", "-nostdin", "-protocol_whitelist", "file",
            "-format_whitelist", "mov,matroska,webm,avi", "-i", str(src)]
    filters = [f"[0:{meta['stream']}]setpts=PTS-STARTPTS,fps={fps}:round=near,"
               f"scale={w}:{h}:force_original_aspect_ratio=decrease:force_divisible_by=2,"
               f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1,tpad=stop_mode=clone:stop_duration=1,"
               f"trim=end_frame={frames},setpts=N/({fps}*TB),format=yuv420p[v0]"]
    for n, (left, right, text) in enumerate(caps, 1):
        png = temp / f"title{n}.png"
        caption_png(png, text, w, h, lang)
        args += ["-i", str(png)]
        lo, hi = (left-start)/1000, (right-start)/1000
        filters.append(f"[v{n-1}][{n}:v]overlay=(W-w)/2:H-h-H*0.065:"
                       f"enable='gte(t,{lo})*lt(t,{hi})'[v{n}]")
    if audio:
        samples = frames*48000//fps
        sound = "[0:a:0]asetpts=PTS-STARTPTS,aresample=48000" if meta["audio"] else "anullsrc=r=48000:cl=stereo"
        filters.append(f"{sound},aformat=sample_fmts=s16:channel_layouts=stereo,apad,atrim=end_sample={samples}[a]")
    args += ["-filter_complex", ";".join(filters), "-map", f"[v{len(caps)}]"]
    if audio:
        args += ["-map", "[a]", "-c:a", "pcm_s16le"]
    part = temp / f"part-{idx}.mov"
    run(args + ["-map_metadata", "-1", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
                "-preset", "veryfast", "-video_track_timescale", str(fps*1000), str(part)])
    return part


def gallery(folder, shots, lang, fps):
    def tr(zh, en, ja):
        return {"zh-CN": zh, "en": en, "ja": ja}[lang]
    title = tr("逐镜回看与角色连续性", "Shot and cast review", "カットと人物の確認")
    lines = [f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
             f"<title>{title}</title><style>body{{background:#10151c;color:#f3f5fc;max-width:980px;margin:auto;padding:16px;font:16px/1.6 system-ui;overflow-wrap:anywhere}}",
             "video{width:100%;max-height:45vh}a,summary{color:#ffce75}section{border-top:1px solid #445;padding:10px 0}img{width:32%;vertical-align:top}pre{white-space:pre-wrap}select{max-width:100%;padding:8px;font-size:16px}</style>",
             f'<h1>{title}</h1><video controls playsinline preload="metadata" src="cut.mp4"></video>',
             '<p>'+tr("按出镜名单筛选。每镜显示约 15%、50%、85% 处的实际画面，点击可在成片中定位。名单由项目提供，请人工确认人物、服装和道具。",
                       "Filter by declared cast. Select a frame near 15%, 50% or 85% to seek. Verify identity, costume and props visually.",
                       "登録した人物で絞り込みます。各カットの約15%、50%、85%の画像を押すと移動します。人物・衣装・小道具を目視で確認してください。")+'</p>']
    cast = sorted({person["name"] for shot in shots for person in shot["cast"] if person["name"]})
    lines.append('<select aria-label="'+title+'"><option value="">'+tr("全部镜头", "All shots", "全カット")+'</option>')
    for i, name in enumerate(cast):
        lines.append(f'<option value="{i}">{escape(name)}</option>')
    lines.append("</select>")
    for s in shots:
        ids = " ".join(str(cast.index(p["name"])) for p in s["cast"] if p["name"])
        lines += [f'<section data-cast="{ids}"><h2>{escape(s["code"])} · {escape(s["action"])}</h2>',
                  f'<p>{stamp(s["start"])} – {stamp(s["end"])} · {escape(s["place"])}</p>']
        for person in s["cast"]:
            lines.append("<p>"+escape(person["profile"])+"</p>")
        for n, at in enumerate(s["stills"]):
            sec = at/fps
            lines.append(f'<a href="cut.mp4#t={sec:.4f}" data-time="{sec:.6f}"><img src="frames/{at}.jpg" alt="{sec:.3f} s"></a>')
        for key, name in [("prompt",tr("当前分镜提示词","Current board prompt","現在の入力文")),
                          ("negative",tr("负面提示词","Negative prompt","ネガティブ指定")),
                          ("take",tr("选用记录，需人工核对是否与本片一致","Selected take record. Verify against this file.","採用記録と動画の一致を確認"))]:
            if s.get(key):
                lines.append(f'<details><summary>{name}</summary><pre>{escape(s[key])}</pre></details>')
        lines.append("</section>")
    lines.append("""<script>
const menu=document.querySelector('select'),video=document.querySelector('video');
menu.onchange=()=>{for(const row of document.querySelectorAll('section')) row.hidden=!!menu.value&&!row.dataset.cast.split(' ').includes(menu.value);};
for(const a of document.querySelectorAll('[data-time]')) a.onclick=e=>{e.preventDefault();video.pause();video.currentTime=Number(a.dataset.time);video.scrollIntoView({block:'center'});};
</script></html>""")
    (folder/"index.html").write_text("\n".join(lines), encoding="utf-8")


def render(root, burn=None):
    data = json.loads((root/"cut.json").read_text(encoding="utf-8"))
    shots, fps, lang = data["shots"], data["fps"], data["lang"]
    if (data.get("type") != "shortfilm-cut" or data.get("version") != 1 or not isinstance(shots, list)
            or not shots or type(fps) is not int or fps not in (24, 25, 30, 60) or lang not in ("zh-CN","en","ja")):
        raise ValueError("Invalid cut.json")
    if burn is None:
        burn = data.get("burn") is True
    files = [root/"clips"/f"{i:05}.media" for i in range(1,len(shots)+1)]
    info = [probe(f) for f in files]
    w,h = info[0]["width"],info[0]["height"]
    w,h = w+w%2,h+h%2
    audio = any(m["audio"] for m in info)
    with tempfile.TemporaryDirectory(dir=root) as work:
        temp=Path(work)
        folder=temp/"result"
        (folder/"frames").mkdir(parents=True)
        clock=Decimal(0)
        total=0
        parts=[]
        cues=[]
        for idx,(s,src,meta) in enumerate(zip(shots,files,info),1):
            clock+=meta["duration"]
            end=max(total+1,rounded(clock*fps))
            s["start"],s["end"]=[rounded(Decimal(n*1000)/fps) for n in (total,end)]
            caps=list(subtitles(s,s["start"],s["end"]))
            cues.extend(caps)
            part=encode(src,meta,temp,idx,w,h,fps,end-total,audio,caps if burn else [],s["start"],lang)
            parts.append(f"file '{part.name}'")
            s["stills"]=[total+int((end-total)*p/100) for p in (15,50,85)]
            total=end
        (temp/"parts.txt").write_text("\n".join(parts)+"\n",encoding="ascii")
        movie=folder/"cut.mp4"
        run(["ffmpeg","-v","error","-nostdin","-f","concat","-safe","1","-i","parts.txt",
             "-c:v","copy","-c:a","aac","-movflags","+faststart",str(movie)],temp)
        count=int(run(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=nb_frames",
                       "-of","csv=p=0",str(movie)]))
        if count!=total:
            raise ValueError(f"Frame count mismatch ({count}/{total})")
        # Extract stills from the actual final movie at the exact output frame indices.
        wanted=sorted({n for shot in shots for n in shot["stills"]})
        select="+".join(f"eq(n\\,{n})" for n in wanted)
        (temp/"select.txt").write_text("select="+select+",scale='min(iw,480)':-2",encoding="ascii")
        run(["ffmpeg","-v","error","-nostdin","-i",str(movie),"-filter_script:v",str(temp/"select.txt"),
             "-fps_mode","passthrough","-q:v","3",str(temp/"still-%d.jpg")])
        for i,at in enumerate(wanted,1):
            (temp/f"still-{i}.jpg").rename(folder/"frames"/f"{at}.jpg")
        if cues:
            srt="\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{text}\n" for i,(a,b,text) in enumerate(cues,1))
            (folder/"cut.srt").write_text(srt,encoding="utf-8")
        gallery(folder,shots,lang,fps)
        (folder/"timeline.json").write_text(json.dumps(data|{"burn":burn},ensure_ascii=False,indent=2),encoding="utf-8")
        result=root/"result"
        i=1
        while result.exists():
            i+=1
            result=root/f"result-{i}"
        folder.rename(result)
        return result


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("folder",nargs="?",type=Path,default=Path(__file__).resolve().parent)
    options=cli.add_mutually_exclusive_group()
    options.add_argument("--burn",dest="burn",action="store_true",default=None)
    options.add_argument("--plain",dest="burn",action="store_false")
    args=cli.parse_args()
    try:
        print(render(args.folder.resolve(),args.burn))
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as error:
        sys.exit(f"Cut failed. Check clips, FFmpeg and ffprobe. For captions install pango-view or use --plain.\n{error}")
