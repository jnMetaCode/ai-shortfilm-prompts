"""Build static, localized shot comparisons. Media are prepared once, offline."""
import base64
import json
from html import escape
from pathlib import Path

if __package__:
    from .preview_cases import PREVIEWS, SCRIPT, SOURCE, STORE, STORE_POSTERS
else:
    from preview_cases import PREVIEWS, SCRIPT, SOURCE, STORE, STORE_POSTERS

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://prompts.aiolaola.com"
REPO = "https://github.com/jnMetaCode/ai-shortfilm-prompts/blob/main"
CASE = "https://github.com/jnMetaCode/openshorts/tree/0aac1fa8141c1df7e764d0ab57f7f97a3fc414ac/docs/cases/drama-grandma-cat"
LANGS = [("zh-CN", "", "中文"), ("en", "en/", "English"), ("ja", "ja/", "日本語")]

FILMS = [
    ("awakening", ["拾荒者苏醒", "Scavenger Awakening", "廃墟のロボット、再起動"],
     ["15 秒 · 一镜到底", "15 s · One take", "15秒 · ワンカット"],
     ["按 3 秒一段拆解原稿。Seedance 2.0 是提示词指定的目标模型，未保留这次生成的参数记录。",
      "The prompt uses five three-second beats. It targets Seedance 2.0. The run settings were not recorded.",
      "原稿を3秒ごとに区切って比較します。想定モデルは Seedance 2.0。実際の生成設定の記録はありません。"],
     [(0.5, ["腰带上的晶核微亮", "A faint glow at the belt", "腰の結晶が光る"],
       ["绿点出现在胸口，位置偏高。", "The first green point appears on the chest.", "最初の光は腰より高い胸の位置に出た。"]),
      (3.5, ["按压后出现环形尘浪", "A ring of dust after the press", "押した直後に砂ぼこりが輪状に広がる"],
       ["手已移开，绿色裂纹很清楚，尘环不明显。", "The hand moves away. Green seams are clear, the dust ring is hard to see.", "手が離れ、緑の亀裂が見える。砂の輪は判別しにくい。"]),
      (8.5, ["第 9 秒后镜片亮起", "Lens lights after 9 s", "9秒以降にレンズが点灯"],
       ["8.5 秒时镜片已经变绿，动作比原稿早。", "The lens is already green at 8.5 s.", "8.5秒の時点ですでに緑色に光っている。"]),
      (13.5, ["拉到废墟全景", "Pull back to a wide shot", "引いて廃墟の全景へ"],
       ["落日、道路和全身同框，机器人被留在画面中央。", "The setting sun, road and full figure share the frame.", "夕日と道が広がり、全身が画面中央に収まる。"])],
     ["只改位置描述试一次。开场让腰带和双手同时入画，胸甲保持暗色，直到手指按下腰带中央的晶核。",
      "Test one change. Frame both hands and the belt together. Keep the chest dark until a finger touches the crystal on the belt.",
      "位置の指示だけを変える。冒頭で両手とベルトを同時に映し、指が腰の結晶に触れるまで胸の装甲は暗いままにする。"]),
    ("companion", ["留下来的那个", "The One Who Stayed", "そばに残った猫"],
     ["13.4 秒 · 三镜剪辑", "13.4 s · Three shots", "13.4秒 · 3カット"],
     ["OpenShorts 将七镜故事改成三镜。Agnes Video 2.5 Flash 每镜请求 4 秒，共用同一张定妆图。原计划横屏，成片为 704 × 1088 竖屏。时间点按剪辑版标记。",
      "OpenShorts adapted seven shots into three. Each Agnes Video 2.5 Flash request used four seconds and the same reference image. A landscape request yielded portrait footage (704 × 1088). Times follow the edit.",
      "OpenShorts で7カットを3カットに再構成。Agnes Video 2.5 Flash に同じ参照画像を渡し、各4秒で生成。横長を指定したが、完成版は縦長の704 × 1088。時刻は編集後の映像に合わせた。"],
     [(1.3, ["放下搪瓷碗，猫靠近", "Set the bowl down", "器を置くと猫が近づく"],
       ["奶奶和猫都在画面内，碗落在两者之间。", "Both faces and the bowl fit in the frame.", "祖母と猫が一緒に映り、二人の間に器が下りる。"]),
      (3.8, ["镜头收向食盆", "Move in on the bowl", "器に寄る"],
       ["猫低头吃饭，奶奶起身后头部出了画。门边还出现了一个模糊的猫形轮廓。", "Grandma’s head leaves the frame as she stands. A second, blurry cat-like shape appears by the door.", "祖母が立ち上がると顔が画面から外れ、扉のそばにも猫のようなぼやけた影が見える。"]),
      (6.1, ["并肩望向马路", "Look out at the road together", "並んで道を見る"],
       ["窗框把两位主角留在一起，猫的视线却朝向镜头。", "The window frames the pair, but the cat faces the camera.", "窓枠の中に二人が収まるが、猫はカメラのほうを向く。"]),
      (10.1, ["猫在膝上，手机亮起一秒", "Cat on lap, phone lights for a second", "膝に猫、携帯が一秒だけ点灯"],
       ["猫和开衫延续到了第三镜。逐帧核对发现，约 8.92 秒切入时手机已经亮着，约 10.42 秒暗下。可见亮屏约 1.5 秒，超过要求的 1 秒。", "The cat and cardigan carry through. Frame review shows the phone already lit at the cut near 8.92 s and dark by 10.42 s. It stays visibly lit for about 1.5 s, longer than the requested second.", "猫とカーディガンは前のカットと一致。コマ送りで見ると、約8.92秒の切り替わりですでに点灯し、約10.42秒に消灯。約1.5秒間点灯しており、指定の1秒を超えた。"])],
     ["如果想保留奶奶的表情，试把第一镜改为固定中景，碗放下后奶奶保持蹲姿，等猫吃第一口再切。",
      "To keep her expression, try a locked medium shot. Have her stay crouched until the cat takes its first bite, then cut.",
      "表情を残すなら、最初のカットは固定のミディアムショットに。祖母はしゃがんだまま、猫が一口食べたところで切る。"])
] + PREVIEWS


def store_demo(tr, assets, builder):
    title = tr(["便利店 · 同一故事的两次生成", "Night shop · Two takes", "コンビニ · 同じ物語の2つの映像"])
    intro = tr(["店员给老人留了最后一份关东煮。拖到相同进度的 85%，看看隔窗相望的结尾。两次生成的模型、时长和画幅有差异，无法单独归因于提示词。",
                "A clerk leaves the last serving of oden for an older man. Compare the final exchange at 85% of each clip. Model, duration and framing differ, so the prompt alone cannot explain the changes.",
                "店員がお年寄りに最後のおでんを残す。進捗率を85%に合わせ、窓越しの結末を比較。モデル、尺、画角が異なるため、入力文だけの効果は判断できません。"])
    notes = [
        ["5–7 秒时人物轮廓糊在一起，窗外没有出现老人。", "At 5–7 s the figure smears and the older man is missing outside.", "5〜7秒で人物の輪郭が崩れ、窓の外に老人が現れない。"],
        ["9–13 秒时两人同框，店员举手，老人微笑。杯身还留有难辨的字样。", "At 9–13 s both appear. She raises her hand and he smiles. The cup has indistinct lettering.", "9〜13秒で二人が映り、店員が手を上げ、老人がほほ笑む。カップには読みにくい文字が残る。"]]
    retry = tr(["第三镜重试记录 · 457 秒", "Shot 3 retry · 457 seconds", "第3カットの再試行 · 457秒"])
    result = tr([
        "本地版缺少老人。按「玻璃内外两人目光相接」重做第三镜后，验收记录变成只见老人、没见女孩。该次重试没有单独的公开样片。右侧 B 是另一次云端生成。验收时分别检查两人是否同时入画、视线是否相接。",
        "The local cut missed the older man. A retry asking for eye contact through the glass showed only him, with the clerk missing. The retry is documented but has no separate public clip. B is a different cloud run. Check both faces and their sightlines separately.",
        "ローカル版は老人が映らず、ガラス越しに目を合わせるよう第3カットを再生成。今度は老人だけが映り、店員が消えました。再試行は記録のみで、B は別のクラウド生成です。同時に映るか、視線が合うかを別々に確認します。"])
    costs = tr(["当次记录 · 本地三镜约 25 分钟，接口费用 0 元，使用本机算力。云端三镜约 5 分钟，使用当期免费额度。",
                "Recorded runs · Local, about 25 min for three shots, no API fee, local compute. Cloud, about 5 min using the free allowance at the time.",
                "当時の記録 · ローカル3カットは約25分、API 料金なし、端末の計算資源を使用。クラウドは約5分、当時の無料枠を使用。"])
    goal = tr(["原故事目标 · 女店员留出最后一份关东煮，在门口放下后回头，看到玻璃外的老人对她微笑。原始逐镜请求未随案例公开。",
               "Story target · The clerk sets the last oden serving by the door, turns and sees the older man smiling through the glass. The original shot requests were not published with the case.",
               "物語の狙い · 店員が最後のおでんを入口に置き、振り返るとガラスの向こうで老人がほほ笑む。元のカット別リクエストは非公開です。"])
    rewrite = tr(["固定中景，隔着一扇透明玻璃拍两人。画面左侧的店员站在店内，右侧的老人在店外。两张脸从头到尾同时可见。店员抬眼，老人看向她，轻轻一笑。镜头保持不动。",
                 "Locked medium shot through clear glass. The clerk stands inside on the left. The older man stands outside on the right. Keep both faces visible throughout. She looks up. He meets her gaze and smiles. Hold the frame.",
                 "透明なガラス越しの固定ミディアムショット。左の店内に店員、右の店外に老人。最初から最後まで二人の顔が同時に見える。店員が目を上げ、老人は視線を合わせてほほ笑む。構図は固定する。"])
    pair = ""
    for i, (slug, _) in enumerate(STORE_POSTERS):
        title_side = ["A · MiniMax-H3 UD-Q2_K_XL · 7 s", "B · Agnes Video 2.5 Flash · 13.4 s"][i]
        pair += f"""<div class="version"><h3>{title_side}</h3>
  <video controls muted playsinline preload="metadata" aria-label="{title_side}"
    poster="{assets}demo/{slug}.jpg" src="{assets}demo/{slug}.webm"></video>
  <details><summary>{tr(["查看观察记录","View observations","観察記録を見る"])}</summary><p>{tr(notes[i])}</p></details></div>"""
    return f"""<article class="studio" id="store">
  <h2>{title}</h2><p>{intro}</p>
  <div class="version-pair">{pair}</div>
  <div id="store-controls"></div>
  <div id="store-exercise" hidden></div>
  <aside><b>{retry}</b><p>{result}</p><p>{costs}</p></aside>
  <details id="store-rewrite"><summary>{tr(["下一次怎么试 · 教学改稿，尚未生成","Next test · Suggested rewrite, not rendered","次の検証案 · 書き換え例、未生成"])}</summary>
  <p>{tr(["固定模型、时长、画幅和参考图，只改第三镜构图指令。分别核对开头、中段、结尾两张脸是否都在画中，再看视线和微笑。",
           "Hold the model, duration, framing ratio and reference still constant. Change only shot 3’s composition instructions. Check both faces at the start, middle and end, then check eye contact and the smile.",
           "モデル、尺、画面比率、参考画像をそろえ、第3カットの構図指示だけを変更します。冒頭・中盤・最後の二人の顔、次に視線と笑顔を確認します。"])}</p>
  <pre>{rewrite}</pre><button type="button" id="store-copy" hidden>{tr(["复制教学改稿","Copy suggested rewrite","書き換え例をコピー"])}</button>
  <span role="status"></span></details>
  <a href="{STORE}">OpenShorts ↗</a> · <a href="{builder}#versions">{tr(["对比自己的两个版本","Compare your own takes","自分の2案を比較"])} →</a>
</article>"""


# New single-shot exercises. No second render or invoice is implied.
REVISIONS = {
    "awakening": ["固定腰部近景。双手与腰带同框，指尖触到带扣中央后，晶核才亮起。胸甲始终保持暗色。",
                  "Hold a waist close-up with both hands in frame. The crystal lights only after a fingertip touches the belt buckle. Keep the chest plate dark.",
                  "腰の寄りで両手とベルトを映す。指がバックルの中心に触れた後だけ結晶が光る。胸の装甲は暗いまま。"],
    "companion": ["门边固定中景，奶奶蹲着放下搪瓷碗。唯一一只灰猫低头吃第一口时，奶奶仍蹲在画内看它。",
                  "Static medium shot by the door. Grandma crouches to set down the enamel bowl and stays in frame watching the single grey cat take its first bite.",
                  "戸口の固定中景。祖母がしゃがんでほうろうの器を置く。一匹の灰色の猫が一口食べるまで、祖母は画面内で見守る。"],
    "product-commercial": ["4 秒固定侧面微距。表冠居中，前一秒对焦刻纹。指尖捏住表冠转动半圈，最后一秒松手，刻纹清晰。",
                           "Four-second locked side macro. Focus on the centered crown ridges for one second. Fingertips rotate the crown half a turn and release for the last second.",
                           "4秒間、側面マクロで固定。中央の竜頭の溝に1秒ピントを合わせ、指で半回転させる。最後の1秒で指を離す。"],
    "drone-fpv": ["4 秒连续前飞。前三秒红岩占据画面左右边缘，机身低于岩脊。最后一秒飞出狭缝，谷底河道首次入画。",
                  "Four seconds of continuous forward flight. Stay below the ridge between two red walls for three seconds. Clear the gap to reveal the river only in the last second.",
                  "4秒間前進する。最初の3秒は両端に赤い岩壁があり、尾根より低く飛ぶ。最後の1秒で峡谷を抜け、初めて川が見える。"],
    "pet-lifetime-narrative": ["门槛边固定低机位，纸箱中的小狗探出头。男孩伸手靠近，焦点落在小狗红项圈上有一道划痕的铜扣，停留一秒。",
                               "Locked low shot at the door. A puppy peers over a box. As the boy reaches out, hold focus for one second on a scratched brass buckle on the red collar.",
                               "戸口で低く固定。子犬が箱から顔を出す。少年が手を伸ばしたら赤い首輪の傷のある真鍮の留め具に1秒ピントを合わせる。"],
    "micro-drama": ["竖屏 9:16，固定手部特写。男人用两根手指把照片沿桌面推过中线，女子的手指按住照片，停顿半秒再切。",
                    "Vertical 9:16. Locked insert of hands. Two fingers slide a photo past the desk midpoint. Her fingertips stop it. Hold half a second before cutting.",
                    "縦9:16、手元の固定カット。男性の指が写真を机の中央より先まで滑らせる。女性の指が写真を止めてから半秒待って切る。"],
}


# Index the evidence using the same cue as the annotated video, its still and the review exercise.
PROBLEMS = {
    "awakening": (0, "subject", ["发光位置偏移", "Glow in the wrong place", "光る位置のずれ"]),
    "companion": (1, "frame", ["人物出画", "Face cropped out", "顔がフレーム外へ"]),
    "product-commercial": (1, "action", ["无法确认上链动作", "Unclear winding motion", "巻き上げが不明瞭"]),
    "drone-fpv": (2, "frame", ["河道过早入画", "Premature river reveal", "川が早く見える"]),
    "pet-lifetime-narrative": (2, "subject", ["跨镜身份难确认", "Hard to match identity", "同一性を判別しにくい"]),
    "micro-drama": (3, "action", ["照片传递不清", "Unclear photo handoff", "写真の受け渡しが不明瞭"]),
}


def write_cut_renderer():
    # file:// cannot fetch a sibling Python file. Embed the exact standalone helper as text.
    source = (ROOT / "scripts/render_cut.py").read_text(encoding="utf-8")
    (ROOT / "docs/assets/cut-renderer.js").write_text(
        "// Generated by scripts/showcase.py from scripts/render_cut.py\nwindow.CUT_RENDERER = "
        + json.dumps(source, ensure_ascii=False) + ";\n", encoding="utf-8")


def build_showcase():
    write_cut_renderer()
    # file:// pages cannot reliably fetch sibling JPEGs. Bundle only the four
    # built-in storyboard frames for offline ZIP export, preserving their bytes.
    assets_dir = ROOT / "docs/assets"
    watch = next(film for film in FILMS if film[0] == "product-commercial")
    stills = {}
    for at, *_ in watch[4]:
        key = f"{watch[0]}-{round(at * 1000)}"
        stills[key] = base64.b64encode((assets_dir / "demo" / f"{key}.jpg").read_bytes()).decode("ascii")
    (assets_dir / "watch-stills.js").write_text(
        "// Generated by scripts/showcase.py\nwindow.SHORTFILM_STILLS = " + json.dumps(stills, indent=2) + ";\n", encoding="utf-8")

    inputs = json.loads((ROOT / "assets/h3-preview-inputs.json").read_text(encoding="utf-8"))
    studies = {}
    for i, (lang, folder, _) in enumerate(LANGS):
        def tr(items):
            return escape(items[i])
        root = "../" if folder else "./"
        assets = root + "assets/"
        title = tr(["提示词与成片对照", "From prompt to footage", "プロンプトと生成映像を見比べる"])
        intro = tr(["六个逐帧对照案例和一组双视频试片，均为无声预览。点击时间点，检查哪些指令拍到了，哪些没有。",
                    "Six shot studies and a pair of alternate takes, all silent. Choose a time to check what made it into the frame.",
                    "6つの作例と同じ物語の2つの映像を無音で紹介。時刻を選び、指示どおりに映った部分と抜けた部分を確認できます。"])
        builder = "index.html" if lang == "ja" else "build.html"
        def chapter(slug, number, title, image):
            return (f'<a href="#{slug}"><img src="{assets}demo/{image}.jpg" alt="">'
                    f'<span>{number}</span><b>{title}</b></a>')
        chapters = []
        directory = tr(["样片目录", "All clips", "映像一覧"])
        nav = " ".join(f'<a lang="{code}" href="{root}{sub}watch.html" aria-current="{str(code == lang).lower()}">{name}</a>'
                       for code, sub, name in LANGS)
        sections = []
        filters = [("all", ["全部", "All", "すべて"]), ("subject", ["主体与道具", "Subject & props", "被写体・小道具"]),
                   ("action", ["动作", "Action", "動作"]), ("frame", ["构图与运镜", "Camera", "構図・カメラ"])]
        buttons = "".join(f'<button type="button" data-topic="{key}" aria-pressed="{str(key=="all").lower()}">{tr(name)}</button>' for key, name in filters)
        cards = []
        for slug, names, meta, note, cues, retry in FILMS:
            poster = slug
            more = ""
            if slug in inputs:
                prompt = inputs[slug]
                poster = f"{slug}-{round(cues[0][0]*1000)}"
                credit = "agency-orchestrator"
                url = SOURCE + slug + ".mp4"
                summary = tr(["按归档脚本还原的中文示例，未保留请求日志", "Chinese example reconstructed from the archived script. No request log available.", "保存されたスクリプトから再現した中国語の例。リクエストログは未保存。"])
                more = f"""<p><a href="{SCRIPT}">{tr(["生成脚本","Generation script","生成スクリプト"])} ↗</a> ·
      <a href="{builder}?g={slug}#storyboard">{tr(["打开故事板，试写三镜练习","Try the three-shot storyboard exercise","絵コンテで3カットを練習"])} →</a></p>"""
                if slug == "product-commercial":
                    more += f"""<a href="{builder}?g={slug}&amp;demo=watch#storyboard">{tr(["播放并编辑腕表图像分镜","Play and edit the watch storyboard","腕時計の絵コンテを再生・編集"])} →</a>"""
                    more += f"""<p><a href="{builder}?g={slug}&amp;demo=inspection">{tr(["试做逐镜验收和返工清单","Try the shot review queue","カット別の確認一覧を試す"])} →</a></p>"""
                    more += f"""<details id="watch-cut-study"><summary>{tr(["剪辑实录 · 从 4.5 秒分镜到 107 帧成片", "Editing log · From a 4.5 s board to 107 frames", "編集記録 · 4.5秒の絵コンテから107コマへ"])}</summary>
      <p>{tr(["把现有腕表样片按 1 秒和 3 秒切成三段，再用粗剪工具合并。原片每秒 24 帧，三段各 24、48、35 帧。第三镜比计划少一帧，末条练习字幕按实长在 4.239 秒结束。", "We split the existing watch clip at 1 and 3 seconds and reassembled it. At 24 fps the shots contain 24, 48 and 35 frames. The third is one frame shorter than planned. Its practice caption ends at 4.239 s.", "既存の腕時計の映像を1秒と3秒で分け、再結合しました。毎秒24コマで各24、48、35コマ。最後のカットは予定より1コマ短く、練習字幕は実尺の4.239秒で消えます。"])}</p>
      <p>{tr(["这次只剪辑与烧录字幕，未调用模型。原始生成费用未记录。第 2 镜仍无法确认表冠转动，前面的改稿尚未实测。", "This edit adds captions without calling a model. Original generation cost is unknown. Crown rotation is still unclear. The prompt revision remains untested.", "今回は編集と字幕の焼き込みのみで、モデルは呼び出していません。元の生成費用は不明です。竜頭の回転は判別できず、改稿案は未検証です。"])}</p>
      <a href="{assets}cuts/watch-{["zh","en","ja"][i]}.webm">{tr(["播放带字幕的实际粗剪", "Play the captioned cut", "字幕付きの編集結果を再生"])} →</a> ·
      <a href="{builder}?g={slug}&amp;demo=director#storyboard">{tr(["打开三镜剪辑练习", "Open the three-shot exercise", "3カットの練習を開く"])} →</a></details>"""
                if slug == "micro-drama":
                    more += f"""<a href="{builder}?g={slug}&amp;demo=cast#storyboard">{tr(["练习两人角色档案","Try a two-person cast exercise","2人の人物設定を練習"])} →</a>"""
            else:
                robot = slug == "awakening"
                file = "assets/demo-prompt.md" if robot else "assets/companion-shots.md"
                prompt = (ROOT / file).read_text(encoding="utf-8").split("```")[1].strip()
                credit = "jnMetaCode" if robot else "OpenShorts"
                url = REPO + "/" + file if robot else CASE
                summary = tr(["中文原稿全文", "Full original prompt · Chinese", "中国語の原稿全文"] if robot else
                             ["实际投喂的分镜节选", "Submitted shot directions · Chinese excerpts", "実際に入力した中国語の抜粋"])
            genre = {"awakening": "sci-fi-space", "companion": "elderly-cat-companion"}.get(slug, slug)
            chapters.append(chapter(slug, f"{len(chapters)+1:02}", tr(names), poster))
            study = studies.setdefault(slug, {"genre": genre, "original": prompt, "versions": {}})
            study["versions"][lang] = {
                "revision": REVISIONS[slug][i],
                "origin": names[i] + " · " + summary,
                "result": "\n".join(f"{at:g} s · {result[i]}" for at, _, result in cues),
                "lesson": retry[i],
            }
            cue_index, topic, problem = PROBLEMS[slug]
            at, goal, observed = cues[cue_index]
            study["at"] = at
            review = f"{builder}?g={genre}&amp;inspect={slug}#review"
            cards.append(f"""<div data-issue="{topic}">
  <a class="evidence" href="#{slug}" data-seek="{at}"><img src="{assets}demo/{slug}-{round(at*1000)}.jpg" loading="lazy" alt="">
  <span>{tr(problem)}<small>{tr(names)} · {at:g} s</small></span></a>
  <p>{tr(observed)}</p>
  <a href="{review}">{tr(["用这段样片练习验收", "Inspect this clip", "この映像で確認練習"])} →</a>
</div>""")
            practice = f"{builder}?g={genre}&amp;study={slug}#versions"
            rows = ""
            for at, goal, result in cues:
                frame = f"{assets}demo/{slug}-{round(at * 1000)}.jpg"
                still = tr(["查看截帧", "View frame", "静止画を見る"])
                rows += f"""<li>
      <div class="cue"><button disabled data-at="{at}">{at:05.2f} s</button>
        <a href="{frame}" target="_blank" rel="noopener" aria-label="{still} · {at} s">
          <img src="{frame}" alt="{tr(result)}" loading="lazy">{still}</a>
      </div>
      <div><b>{tr(goal)}</b><p>{tr(result)}</p></div>
    </li>"""
            sections.append(f"""<section id="{slug}">
  <div class="head"><span>0{len(sections)+1} / {tr(meta)}</span><h2>{tr(names)}</h2><a href="#clips">↑ {directory}</a></div>
  <div class="compare">
    <div class="screen"><video controls muted playsinline preload="none" aria-label="{tr(names)}"
      poster="{assets}demo/{poster}.jpg" src="{assets}demo/{slug}.webm"></video>
      <div class="frame-tools" hidden>
        <div class="frame-times" role="group" aria-label="{tr(["选择时间点","Select a timestamp","時刻を選択"])}"></div>
        <p class="frame-hint">{tr(["选择时间点，对照提示词和画面。","Pick a time to compare the prompt with the frame.","時刻を選んで指示と映像を比較できます。"])}</p>
        <div class="frame-note" hidden><b></b><p></p></div>
      </div>
      <div class="practice"><a href="{builder}?g={genre}#prompt">{tr(["套用相关模板","Use related template","関連の作例を編集"])} →</a>
      <a href="{review}">{tr(["试片验收","Inspect clip","映像を確認"])} ↗</a></div>
      <p>{tr(note)}</p>
      <details class="sources"><summary>{tr(["素材来源、下载与练习","Sources, download & exercises","素材・ダウンロード・練習"])}</summary>
      <a href="{assets}demo/{slug}.webm" download>↓ WebM</a> · <a href="{url}">{credit} ↗</a>{more}</details>
    </div>
    <div><ol>{rows}</ol><aside><b>{tr(["下一次可以试试 · 未验证","Next take · untested","次に試す案 · 未検証"])}</b><p>{tr(retry)}</p></aside></div>
  </div>
  <details><summary>{summary}</summary>
    <button class="copy" hidden>{tr(["复制文字","Copy text","本文をコピー"])}</button>
    <span role="status"></span><pre lang="zh-CN">{escape(prompt)}</pre>
  </details>
  <details class="revision"><summary>{tr(["改写一镜 · 打开 A/B 练习", "Rewrite one shot · A/B exercise", "1カットを書き直す · A/B練習"])}</summary>
    <pre>{tr(REVISIONS[slug])}</pre>
    <p>{tr(["改稿尚未生成。原片实际费用未记录。可以在对比页填写自己的复拍结果和费用。",
            "This revision has not been rendered. Original costs were not recorded. Log your own results and costs in Compare.",
            "改稿版は未生成。元の映像の費用は未記録です。比較画面で再生成の結果と費用を記録できます。"])}</p>
    <a href="{practice}">{tr(["带着原稿和改稿去对比","Compare the original and revision","原稿と改稿を比較する"])} →</a>
  </details>
</section>""")
        chapters.append(chapter("store", "A/B", tr(["便利店", "Night shop", "コンビニ"]), STORE_POSTERS[1][0]))
        page = f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · AI Short Film Prompts</title>
<meta name="description" content="{intro}">
<link rel="canonical" href="{SITE}/{folder}watch.html">
<meta property="og:image" content="{SITE}/assets/demo/awakening.jpg">
<link rel="stylesheet" href="{assets}watch.css">
<link rel="stylesheet" href="{assets}studio.css">
<script defer src="{assets}storyboard.js"></script>
<script defer src="{assets}compare.js"></script>
<script defer src="{assets}watch.js"></script>
</head>
<body>
<nav><a href="{'templates.html' if lang == 'ja' else 'index.html'}#lib">← {tr(["提示词库","Prompt library","素材集"])}</a>{nav}</nav>
<header id="clips"><h1>{title}</h1><p>{intro}</p>
<div class="chapters">{''.join(chapters)}</div>
<div class="watch-actions"><a href="#problems">{tr(["按问题查找","Browse by issue","問題から探す"])} ↓</a>
<a href="{builder}#review">{tr(["给自己的视频添加试片记录", "Review your own clip", "自分の映像に試写メモを付ける"])} →</a></div></header>
<main><article id="problems">
<h2>{tr(["按问题找样片", "Find a problem in the footage", "問題から映像を探す"])}</h2>
<div id="topics" hidden>{buttons}</div>
<div id="issues">{"".join(cards)}</div>
<a href="#store">{tr(["两人同框失败 · 便利店第三镜重试记录", "Missing character · Night shop retry log", "人物が消えた例 · コンビニの再試行記録"])} →</a></article>
{''.join(sections)}{store_demo(tr, assets, builder)}</main>
<footer><a href="#clips">↑ {directory}</a><a href="{builder}?g=elderly-cat-companion">{tr(["改写奶奶与猫","Adapt the grandmother and cat story","祖母と猫の作例を編集"])} →</a>
<a href="{REPO}/CONTRIBUTING.md">{tr(["投稿指南","Contribute","投稿ガイド"])} ↗</a></footer>
</body></html>
"""
        (ROOT / "docs" / folder / "watch.html").write_text(page, encoding="utf-8")

    (assets_dir / "studies.js").write_text(
        "// Generated by scripts/showcase.py\nwindow.FILM_STUDIES = " +
        json.dumps(studies, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
