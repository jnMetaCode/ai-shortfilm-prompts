#!/usr/bin/env python3
"""Static page generator for the prompt-library showcase (SEO SSG).

Reads the repo's Markdown sources and emits one static, fully-crawlable HTML
page per file under ``docs/p/`` — content rendered into the HTML at build time
(so Google/Baidu index it), each with its own <title>/description/canonical/
hreflang/JSON-LD and a copy-prompt button. Also rewrites ``docs/sitemap.xml``.

stdlib only — no third-party deps. The DEPLOYED site stays 100% static; run
this locally and commit the output (keeps the repo's "zero build to serve"
convention intact). Usage:

    python3 scripts/generate_pages.py
"""
import os, re, glob, html as _html
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
OUT  = os.path.join(DOCS, "p")
SITE = "https://prompts.aiolaola.com"
REPO = "https://github.com/jnMetaCode/ai-shortfilm-prompts"
BUILD_DATE = os.environ.get("BUILD_DATE")
LASTMOD = f"<lastmod>{BUILD_DATE}</lastmod>" if BUILD_DATE else ""
PAGE_SLUGS = set()  # populated in build(); lets in-content .md links resolve to generated pages

# ── which sources become public pages ───────────────────────────────────────
PATTERNS = [
    "templates/*.md", "prompts/*.md",
    "methodology.md", "methodology.zh.md", "cases.md", "cases.zh.md",
    "faq.md", "faq.zh.md", "cheatsheet.md", "cheatsheet.zh.md",
    "skills/shortfilm-prompt/SKILL.md", "skills/shortfilm-prompt/SKILL.zh.md",
]

def sources():
    seen, out = set(), []
    for pat in PATTERNS:
        for f in sorted(glob.glob(os.path.join(ROOT, pat))):
            rel = os.path.relpath(f, ROOT)
            if rel.endswith(".ja.md") or os.path.basename(rel).lower().startswith("readme"):
                continue
            if rel not in seen:
                seen.add(rel); out.append(rel)
    return out

def slug_of(rel):
    base = os.path.basename(rel)
    if base.endswith(".md"):
        base = base[:-3]
    return base.lower()

def is_zh(slug):
    return slug.endswith(".zh")

def sibling_slug(slug):
    return slug[:-3] if is_zh(slug) else slug + ".zh"

# ── minimal, dependency-free Markdown → HTML (covers what our files use) ──────
def esc(s):
    return _html.escape(s, quote=False)

def inline(text):
    codes = []
    text = re.sub(r"`([^`]+)`", lambda m: codes.append(m.group(1)) or f"\x00{len(codes)-1}\x00", text)
    text = esc(text)
    def linkrepl(m):
        txt, url = m.group(1), m.group(2)
        if re.match(r"^(https?:|#|mailto:)", url):
            href = url
        elif url.partition("#")[0].endswith(".md"):
            path, sep, anchor = url.partition("#")
            s = os.path.basename(path)[:-3].lower()
            href = f"{s}.html{sep}{anchor}" if s in PAGE_SLUGS else REPO
        elif url in ("./prompts/", "./templates/"):
            href = REPO + "/tree/main/" + url[2:]
        else:
            href = url
        ext = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
        return f'<a href="{href}"{ext}>{txt}</a>'
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", linkrepl, text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", text)
    text = re.sub(r"\x00(\d+)\x00", lambda m: "<code>" + esc(codes[int(m.group(1))]) + "</code>", text)
    return text

def render_list(buf):
    parsed = []
    for l in buf:
        if not l.strip():
            continue
        m = re.match(r"^(\s*)([-*+]|\d+\.)\s+(.*)$", l)
        if m:
            parsed.append([len(m.group(1)), bool(re.match(r"\d+\.", m.group(2))), m.group(3)])
        elif parsed:
            parsed[-1][2] += " " + l.strip()
    if not parsed:
        return ""
    def build(i, indent):
        out = []
        ordered = None
        while i < len(parsed):
            ind, od, txt = parsed[i]
            if ind < indent:
                break
            if ind > indent:
                sub, i = build(i, ind)
                if out:
                    out[-1] = out[-1][:-5] + sub + "</li>"
                continue
            if ordered is None:
                ordered = od
            out.append("<li>" + inline(txt) + "</li>")
            i += 1
        tag = "ol" if ordered else "ul"
        return f"<{tag}>" + "".join(out) + f"</{tag}>", i
    base = min(p[0] for p in parsed)
    htmlstr, _ = build(0, base)
    return htmlstr

def convert(md, anchors=None):
    lines = md.split("\n")
    out, para, i, n = [], [], 0, len(md.split("\n"))
    def flush():
        if para:
            out.append("<p>" + inline(" ".join(para).strip()) + "</p>")
            para.clear()
    while i < n:
        line = lines[i]
        if line.startswith("```"):
            flush(); buf = []; i += 1
            while i < n and not lines[i].startswith("```"):
                buf.append(lines[i]); i += 1
            i += 1
            out.append("<pre><code>" + esc("\n".join(buf)) + "</code></pre>")
            continue
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m:
            flush(); lvl = len(m.group(1))
            heading = m.group(2).strip()
            attr = ""
            if anchors is not None:
                base = re.sub(r"[^\w -]", "", heading.lower()).replace(" ", "-")
                slug = base
                suffix = 0
                while slug in anchors:
                    suffix += 1
                    slug = f"{base}-{suffix}"
                anchors.add(slug)
                attr = f' id="{slug}"'
            out.append(f"<h{lvl}{attr}>" + inline(heading) + f"</h{lvl}>")
            i += 1
            continue
        if re.match(r"^\s*([-*_])\1\1+\s*$", line):
            flush(); out.append("<hr>"); i += 1; continue
        if line.startswith(">"):
            flush(); buf = []
            while i < n and lines[i].startswith(">"):
                buf.append(lines[i][1:].lstrip()); i += 1
            out.append("<blockquote>" + convert("\n".join(buf), anchors) + "</blockquote>"); continue
        if line.lstrip().startswith("|") and i + 1 < n and "-" in lines[i+1] \
           and re.match(r"^\s*\|?[\s:|-]+\|?\s*$", lines[i+1]):
            flush()
            def cells(r):
                r = r.strip()
                r = r[1:] if r.startswith("|") else r
                r = r[:-1] if r.endswith("|") else r
                return [c.strip() for c in r.split("|")]
            header = cells(line); i += 2; rows = []
            while i < n and lines[i].lstrip().startswith("|"):
                rows.append(cells(lines[i])); i += 1
            t = "<table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in header) + "</tr></thead><tbody>"
            for r in rows:
                t += "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
            out.append(t + "</tbody></table>"); continue
        if re.match(r"^\s*([-*+]|\d+\.)\s+", line):
            flush(); buf = []
            while i < n and (re.match(r"^\s*([-*+]|\d+\.)\s+", lines[i]) or
                             (lines[i].startswith((" ", "\t")) and lines[i].strip())):
                buf.append(lines[i]); i += 1
            out.append(render_list(buf)); continue
        if not line.strip():
            flush(); i += 1; continue
        para.append(line); i += 1
    flush()
    return "\n".join(out)

# ── metadata extraction ──────────────────────────────────────────────────────
def first_h1(md):
    m = re.search(r"^#\s+(.*)$", md, re.M)
    return re.sub(r"[`*]", "", m.group(1)).strip() if m else "AI 视频提示词"

def make_desc(md):
    for block in re.split(r"\n\s*\n", md):
        b = block.strip()
        if not b or b.startswith("#") or b.startswith("|") or b.startswith("```"):
            continue
        b = re.sub(r"^>\s?", "", b, flags=re.M)
        b = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", b)
        b = re.sub(r"[`*>#]", "", b)
        b = re.sub(r"\s+", " ", b).strip()
        if len(b) >= 24:
            return (b[:152] + "…") if len(b) > 153 else b
    return "电影感 AI 视频提示词模板,5 段式结构,适用 Seedance/可灵/Sora/Veo,点开即看一键复制。"

def license_of(rel):
    if rel.startswith("prompts/"):
        return ("© Mx-Shell · 保留所有权利(教育存档参考)", "")
    return ("MIT · 可自由使用", "https://opensource.org/licenses/MIT")

# ── builder data (docs/build.html 免装生成器的单一数据源) ────────────────────
# 每条: (slug, emoji, 中文chip标签, 英文chip标签)。顺序 = 页面展示顺序,
# 流量优先级靠前(萌宠/亲情线)。数据全部从 templates/<slug>(.zh).md 提取,
# 不在这里手写提示词内容 —— 改模板后重跑本脚本即同步生成器。
BUILDER_GENRES = [
    ("pet-lifetime-narrative", "🐕", "萌宠亲情", "Pet · A Lifetime"),
    ("family-recipe-farewell", "🍲", "妈妈的菜谱", "Family Recipe"),
    ("elderly-cat-companion", "🐈", "奶奶与猫", "Grandma & Cat"),
    ("animal-vlog", "🐶", "拟人动物VLog", "Animal Vlog"),
    ("food-asmr", "🍳", "食物ASMR", "Food ASMR"),
    ("product-commercial", "📦", "产品广告", "Product Ad"),
    ("car-commercial", "🚗", "汽车广告", "Car Commercial"),
    ("cyberpunk-city", "🌃", "赛博城市", "Cyberpunk City"),
    ("sci-fi-space", "🚀", "科幻太空", "Sci-Fi Space"),
    ("micro-drama", "🎭", "竖屏短剧", "Micro-Drama"),
    ("movie-trailer", "🎟️", "电影预告片", "Movie Trailer"),
    ("music-video", "🎵", "音乐MV", "Music Video"),
    ("dance", "💃", "舞蹈编舞", "Dance"),
    ("sports-slowmo", "🏃", "运动慢镜", "Sports Slow-mo"),
    ("fashion-film", "👗", "时尚大片", "Fashion Film"),
    ("travel-vlog", "🧳", "旅拍Vlog", "Travel Vlog"),
    ("drone-fpv", "🛸", "无人机FPV", "Drone FPV"),
    ("nature-timelapse", "🌄", "自然延时", "Nature Timelapse"),
    ("anime-to-real", "✨", "动漫转真人", "Anime → Live"),
    ("claymation", "🧱", "黏土定格", "Claymation"),
    ("found-footage-horror", "📹", "伪纪录恐怖", "Found Footage"),
]

def _cjk(ch):
    return ord(ch) >= 0x2E80  # CJK 表意文字 + 全角标点

def _join_wrapped(lines):
    """把 markdown 源里的硬换行段落拼回一段:中文接缝不加空格,英文加。"""
    s = ""
    for l in lines:
        l = l.strip()
        if not l:
            continue
        if not s:
            s = l
        elif _cjk(s[-1]) and _cjk(l[0]):
            s += l
        else:
            s += " " + l
    return s

def _strip_inline_md(s):
    s = s.replace("**", "")
    s = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"\1", s)
    s = re.sub(r"`([^`]*)`", r"\1", s)
    return s

def _extract_vars(md):
    """变量表 → [{name, example, alts}](取表格里首列为 `{{name}}` 的行)。"""
    out = []
    for m in re.finditer(r"^\|\s*`\{\{([a-z_]+)\}\}`\s*\|([^|]+)\|([^|]+)\|", md, re.M):
        out.append({"name": m.group(1),
                    "example": _strip_inline_md(m.group(2)).strip(),
                    "alts": _strip_inline_md(m.group(3)).strip()})
    return out

def _extract_prompt_and_negative(md):
    """「完整提示词」段 → (纯文本提示词, 负面提示词)。
    分镜等 ``` 围栏内容原样保留;负面小节单独拆出。"""
    lines = md.split("\n")
    start = None
    for i, l in enumerate(lines):
        if re.match(r"^##\s+.*(完整提示词|complete prompt|動画生成プロンプト)", l, re.I):
            start = i + 1
            break
    if start is None:
        return None, ""
    end = len(lines)
    neg_at = None
    for i in range(start, len(lines)):
        if re.match(r"^##\s", lines[i]):
            end = i
            break
        if neg_at is None and re.match(r"^###\s+.*(负面提示词|反向提示词|negative prompt|ネガティブプロンプト)", lines[i], re.I):
            neg_at = i
    seg_end = neg_at if neg_at is not None else end

    negative = ""
    if neg_at is not None:
        m = re.search(r"```[^\n]*\n([\s\S]*?)```", "\n".join(lines[neg_at:end]))
        if m:
            negative = m.group(1).strip()

    # 主体段 → 纯文本:块类型 p=段落 b=列表项 f=围栏 h=小节标题
    blocks, cur, fence, in_fence = [], [], [], False
    def flush():
        if cur:
            typ = "b" if cur[0].startswith("- ") else "p"
            blocks.append((typ, _join_wrapped(cur)))
            cur.clear()
    for l in lines[start:seg_end]:
        if l.strip().startswith("```"):
            if in_fence:
                blocks.append(("f", "\n".join(fence).rstrip()))
                fence = []
            else:
                flush()
            in_fence = not in_fence
            continue
        if in_fence:
            fence.append(l)
            continue
        if re.match(r"^\s*-{3,}\s*$", l) or not l.strip():
            flush()
            continue
        m = re.match(r"^(#{1,6})\s+(.*)$", l)
        if m:
            flush()
            blocks.append(("h", m.group(2).strip()))
            continue
        if re.match(r"^\s*[-*]\s+", l):
            flush()
            cur.append(re.sub(r"^\s*[-*]\s+", "- ", l))
            continue
        if cur and cur[0].startswith("- "):
            cur.append(l)  # 列表项的续行
            continue
        cur.append(l)
    flush()

    out, prev = [], None
    for typ, txt in blocks:
        txt = _strip_inline_md(txt) if typ != "f" else txt
        if prev == "b" and typ == "b":
            out.append("\n" + txt)       # 相邻列表项单行排
        elif out:
            out.append("\n\n" + txt)
        else:
            out.append(txt)
        prev = typ
    return "".join(out).strip(), negative

def write_japanese_library(genres):
    """Render the same 8-second defaults as the editor, usable without JS."""
    toc, examples = [], []
    for genre in genres:
        slug = genre["id"]
        label = esc(genre["label"])
        fields = {v["name"]: v["example"] for v in genre["vars"]}
        prompt = re.sub(r"\{\{([a-z_]+)\}\}", lambda m: fields[m[1]], genre["prompt"])
        prompt = re.sub(r"^(\d · .+)\n\n", r"\1\n", prompt, flags=re.M)
        toc.append(f'<a href="#{slug}">{esc(genre["ico"])} {label}</a>')
        examples.append(f"""<section id="{slug}">
  <div class="row"><h2>{label}</h2><a href="index.html?g={slug}">この作例を編集 →</a></div>
  <pre>{esc(prompt)}</pre>
  <p>ネガティブプロンプト（専用欄がある場合）</p>
  <pre>{esc(genre["negative"])}</pre>
  <p class="links"><a href="#top">一覧に戻る ↑</a>
    <a href="../p/{slug}.html" lang="en">English</a>
    <a href="../p/{slug}.zh.html" lang="zh-CN">中文</a></p>
</section>""")
    page = f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>日本語の動画プロンプト作例集｜AI Short Film Prompts</title>
<meta name="description" content="8秒の映像を5項目で設計する日本語の作例集。各ジャンルのカメラワーク、光、音、時間配分を比べられます。">
<link rel="canonical" href="{SITE}/ja/library.html">
<link rel="stylesheet" href="style.css">
</head>
<body id="top">
<nav><a href="templates.html" class="brand"><span aria-hidden="true">▶</span> AI Short Film Prompts</a>
<a href="index.html">編集画面へ →</a></nav>
<main class="library">
  <header>
    <p class="eyebrow">日本語版　 /　{len(genres)} ジャンル</p>
    <h1>8秒の映像で学ぶ、<wbr><em>プロンプト作例集。</em></h1>
    <p>ジャンルを選び、必要な本文を選択してコピーしてください。長さや場面を変えたいときは「この作例を編集」を選んでください。</p>
    <div class="toc">{''.join(toc)}</div>
  </header>
  {chr(10).join(examples)}
</main>
</body>
</html>
"""
    with open(os.path.join(DOCS, "ja", "library.html"), "w", encoding="utf-8") as f:
        f.write(page)


def write_japanese_guide(genres):
    """Reuse the Markdown sources and link to other chapters offline."""
    import json
    chapters = [
        ("method", "書き方", "methodology.ja.md"),
        ("planner", "撮影計画表", "templates/project-planner.ja.md"),
        ("faq", "FAQ", "faq.ja.md"),
        ("tips", "早見表", "cheatsheet.ja.md"),
        ("15s-transformation", "15秒の変身", "guides/ja/15s-transformation.ja.md"),
        ("multi-shot-narrative", "複数カットの物語", "guides/ja/multi-shot-narrative.ja.md"),
        ("genre-camera-sop", "ジャンル別の撮影", "guides/ja/genre-camera-sop.ja.md"),
        ("camera-move-library", "撮影技法50選", "guides/ja/camera-move-library.ja.md"),
        ("atmosphere-prefabs", "光と質感", "guides/ja/atmosphere-prefabs.ja.md"),
        ("negative-prompts", "避けたい描写", "guides/ja/negative-prompts.ja.md"),
        ("cases", "試写のトラブル14例", "guides/ja/cases.ja.md"),
        ("skill", "Claude Code 入門", "guides/ja/skill.ja.md"),
    ]
    links = {os.path.basename(path): "#" + anchor for anchor, _, path in chapters}
    links.update({"README.ja.md": "index.html", "CONTRIBUTING.md": REPO + "/blob/main/CONTRIBUTING.md"})
    def local_link(match):
        url = match[1]
        if url.startswith(SITE + "/ja/"):
            url = url[len(SITE + "/ja/"):]
            if url.startswith("?"):
                url = "index.html" + url
        elif url.endswith(".md") and not (urlsplit(url).scheme or urlsplit(url).netloc):
            name = os.path.basename(url)
            url = links.get(name, "../p/" + slug_of(name) + ".html")
        return "](" + url + ")"
    # Store both the unchanged Markdown and the HTML with local link targets.
    articles = {}
    def read_article(path):
        with open(os.path.join(ROOT, path), encoding="utf-8") as f:
            raw = f.read()
        html = convert(re.sub(r"\]\(([^)\s]+)\)", local_link, raw))
        articles[path] = [raw, html]
        return html

    sections = []
    for anchor, title, path in chapters:
        sections.append(f'<section id="{anchor}">{read_article(path)}<a href="#top">目次に戻る ↑</a></section>')
    for genre in genres:
        read_article("templates/ja/" + genre["id"] + ".md")
    with open(os.path.join(DOCS, "ja", "content.js"), "w", encoding="utf-8") as f:
        f.write("// Generated by scripts/generate_pages.py\nwindow.JA_CONTENT = ")
        f.write(json.dumps(articles, ensure_ascii=False, indent=2) + ";\n")
    toc = "".join(f'<a href="#{anchor}">{title}</a>' for anchor, title, _ in chapters)
    page = f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI動画の撮影ガイド・計画表・FAQ</title>
<link rel="canonical" href="{SITE}/ja/guide.html">
<link rel="stylesheet" href="style.css">
</head>
<body id="top">
<nav><a href="templates.html" class="brand">AI Short Film Prompts</a><a href="watch.html">映像で確認</a></nav>
<main class="library guide"><div class="toc">{toc}</div>{''.join(sections)}</main>
</body></html>
"""
    with open(os.path.join(DOCS, "ja", "guide.html"), "w", encoding="utf-8") as f:
        f.write(page)


def write_builder_data():
    import json
    data = {"zh": [], "en": [], "ja": []}
    for slug, ico, zh_label, en_label in BUILDER_GENRES:
        for lang, label, fname in (("zh", zh_label, f"templates/{slug}.zh.md"),
                                   ("en", en_label, f"templates/{slug}.md"),
                                   ("ja", None, f"templates/ja/{slug}.md")):
            path = os.path.join(ROOT, fname)
            if not os.path.exists(path):
                print(f"  ! builder: missing {fname}, skipped")
                continue
            with open(path, encoding="utf-8") as f:
                md = f.read()
            prompt, negative = _extract_prompt_and_negative(md)
            if not prompt:
                print(f"  ! builder: no prompt section in {fname}, skipped")
                continue
            data[lang].append({
                "id": slug, "ico": ico, "label": label or first_h1(md),
                "title": first_h1(md),
                "vars": _extract_vars(md),
                "prompt": prompt,
                "negative": negative,
            })
    # Keep the shorter Japanese exercises separate from the full EN/ZH catalogue.
    os.makedirs(os.path.join(DOCS, "ja"), exist_ok=True)
    ja_genres = data.pop("ja")
    write_japanese_library(ja_genres)
    write_japanese_guide(ja_genres)
    with open(os.path.join(DOCS, "ja", "genres.js"), "w", encoding="utf-8") as f:
        f.write("// Generated by scripts/generate_pages.py from templates/ja/\n")
        f.write("window.JA_GENRES = " + json.dumps(ja_genres, ensure_ascii=False, indent=2) + ";\n")
    out_path = os.path.join(DOCS, "assets", "builder-data.js")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("// generated by scripts/generate_pages.py — do not edit by hand\n"
                "window.BUILDER_DATA = "
                + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
                + ";\n")
    print(f"✓ builder data → docs/assets/builder-data.js "
          f"(zh={len(data['zh'])} en={len(data['en'])} ja={len(ja_genres)} genres)")

# ── page template ────────────────────────────────────────────────────────────
PAGE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title_seo}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}/p/{slug}">
<meta name="robots" content="index, follow">
{hreflang}
<meta property="og:type" content="article">
<meta property="og:site_name" content="电影感 AI 视频提示词库">
<meta property="og:title" content="{title_og}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}/p/{slug}">
<meta property="og:locale" content="{locale}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{title_og}">
<meta name="twitter:description" content="{desc}">
<link rel="stylesheet" href="./page.css">
<script type="application/ld+json">
{jsonld}
</script>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-7LBJRDWYYW"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-7LBJRDWYYW');</script>
</head>
<body>
<header class="topbar">
  <a class="back" href="{home}">← {back}</a>
  <a class="ghlink" href="{repo}/blob/main/{src}" target="_blank" rel="noopener">{source_label} ↗</a>
</header>
<main class="doc">
  <div class="doc-actions">
    <button id="copyPrompt">⧉ {copy_prompt}</button>
    <button id="copyNegative" hidden>{copy_negative}</button>
    <button id="copyAll">{copy_all}</button>
    {langswitch}
  </div>
  <article class="md">
{article}
  </article>
  <footer class="doc-foot">
    <p>许可 · <a href="{license_url}" target="_blank" rel="noopener">{license_label}</a></p>
    <p><a href="{home}">← {back}</a> · <a href="https://www.aiolaola.com/?utm_source=prompts.aiolaola.com&amp;utm_medium=referral&amp;utm_campaign=docpage" target="_blank" rel="noopener">aiOlaOla 学 AI 编程</a></p>
  </footer>
</main>
<div class="toast" id="toast"></div>
<script src="../assets/builder-data.js"></script>
<script src="../assets/library-copy.js"></script>
<script>
const RAW = {raw_json};
const data=libraryCopy('{src}',RAW);
const zh=document.documentElement.lang==='zh-CN';
function toast(t){{const e=document.getElementById('toast');e.textContent=t;e.classList.add('show');
  clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('show'),1700);}}
async function cp(text){{
  try{{await libraryWrite(text);toast(zh?'已复制':'Copied');}}
  catch{{toast(zh?'复制失败，请手动选择文字':'Copy failed. Select the text manually.');}}
}}
document.getElementById('copyPrompt').onclick=()=>cp(data.prompt);
const negative=document.getElementById('copyNegative');
negative.hidden=!data.negative;
negative.onclick=()=>cp(data.negative);
document.getElementById('copyAll').onclick=()=>cp(RAW);
</script>
</body>
</html>
"""

def jsonld_for(rel, title, desc, slug, lang, lic_url):
    import json
    obj = {
        "@context": "https://schema.org",
        "@type": "HowTo" if "methodology" in rel else "CreativeWork",
        "name": title,
        "description": desc,
        "inLanguage": lang,
        "url": f"{SITE}/p/{slug}",
        "isPartOf": {"@type": "WebSite", "name": "电影感 AI 视频提示词库", "url": SITE + "/"},
        "author": {"@type": "Person", "name": "jnMetaCode", "url": "https://github.com/jnMetaCode"},
    }
    if lic_url:
        obj["license"] = lic_url
    return json.dumps(obj, ensure_ascii=False, indent=2)

def build():
    import json
    os.makedirs(OUT, exist_ok=True)
    srcs = sources()
    slugs = {slug_of(s) for s in srcs}
    global PAGE_SLUGS
    PAGE_SLUGS = slugs
    pages = []
    meta = []
    articles = {}
    for rel in srcs:
        with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
            md = f.read()
        slug = slug_of(rel)
        zh = is_zh(slug)
        lang = "zh-CN" if zh else "en"
        locale = "zh_CN" if zh else "en_US"
        title = first_h1(md)
        desc = make_desc(md).replace('"', "'")
        title_seo = f"{title}｜电影感 AI 视频提示词库" if zh else f"{title} | Cinematic AI Video Prompt Library"
        lic_label, lic_url = license_of(rel)
        sib = sibling_slug(slug)
        hreflang = ""
        if sib in slugs:
            other = "en" if zh else "zh-CN"
            hreflang = (f'<link rel="alternate" hreflang="{lang}" href="{SITE}/p/{slug}">\n'
                        f'<link rel="alternate" hreflang="{other}" href="{SITE}/p/{sib}">')
        langswitch = (f'<a class="langsw" href="./{sib}.html">{"EN" if zh else "中文"}</a>'
                      if sib in slugs else "")
        article = convert(md, set())
        articles[rel] = [md, article]
        page = PAGE.format(
            lang=lang, locale=locale, title_seo=esc(title_seo), title_og=esc(title),
            desc=esc(desc), site=SITE, slug=slug, hreflang=hreflang,
            jsonld=jsonld_for(rel, title, desc, slug, lang, lic_url),
            repo="https://github.com/jnMetaCode/ai-shortfilm-prompts", src=rel,
            langswitch=langswitch, article=article,
            copy_prompt="复制提示词" if zh else "Copy prompt",
            copy_negative="复制负面词" if zh else "Copy negative",
            copy_all="复制全文" if zh else "Copy all",
            home="../" if zh else "../en/", back="提示词库" if zh else "Library",
            source_label="在 GitHub 查看源文件" if zh else "Source on GitHub",
            license_label=esc(lic_label), license_url=lic_url or (SITE + "/"),
            raw_json=json.dumps(md, ensure_ascii=False).replace("<", r"\u003c"),
        )
        with open(os.path.join(OUT, slug + ".html"), "w", encoding="utf-8") as f:
            f.write(page)
        pages.append(slug)
        meta.append((slug, title, rel))
    # One lazy, same-origin snapshot for the two gallery readers. The rendered
    # HTML and the copied Markdown always match the standalone pages.
    with open(os.path.join(DOCS, "assets", "library-content.js"), "w", encoding="utf-8") as f:
        f.write("// Generated by scripts/generate_pages.py. Original sources and rights in NOTICE.\n")
        f.write("window.LIBRARY_CONTENT = {\n")
        for source, document in articles.items():
            f.write(json.dumps(source) + ":" + json.dumps(document, ensure_ascii=False) + ",\n")
        f.write("};\n")
    write_index(meta)
    write_sitemap(pages)
    write_builder_data()
    if __package__:
        from .showcase import build_showcase
    else:
        from showcase import build_showcase
    build_showcase()
    print(f"✓ generated {len(pages)} pages → docs/p/  + index.html + sitemap.xml")
    return pages

def write_index(meta):
    groups = [("模板库", lambda r: r.startswith("templates/")),
              ("Mx-Shell 原始提示词(存档)", lambda r: r.startswith("prompts/")),
              ("方法论 · 案例 · FAQ · Skill", lambda r: True)]
    used = set()
    sections = []
    for gtitle, pred in groups:
        items = []
        for slug, title, rel in meta:
            if slug in used or not pred(rel):
                continue
            used.add(slug)
            items.append(f'      <li><a href="./{slug}.html">{esc(title)}</a></li>')
        if items:
            sections.append(f"    <h2>{gtitle}</h2>\n    <ul class=\"idx\">\n" + "\n".join(items) + "\n    </ul>")
    body = "\n".join(sections)
    doc = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>全部提示词索引｜电影感 AI 视频提示词库</title>
<meta name="description" content="电影感 AI 视频提示词库的全部模板、方法论与存档提示词索引,适用 Seedance/可灵/Sora/Veo,点开即看一键复制。">
<link rel="canonical" href="{SITE}/p/">
<meta name="robots" content="index, follow">
<link rel="stylesheet" href="./page.css">
</head>
<body>
<header class="topbar"><a class="back" href="../">← 提示词库首页</a>
  <a href="../ja/library.html" lang="ja">日本語の作例集</a>
  <a class="ghlink" href="{REPO}" target="_blank" rel="noopener">GitHub ↗</a></header>
<main class="doc">
  <article class="md">
    <h1>全部提示词 · 索引</h1>
    <p>电影感 AI 视频提示词库的完整清单。点任意一条看全文、一键复制。</p>
{body}
  </article>
</main>
</body>
</html>
"""
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(doc)

def write_sitemap(pages):
    urls = [f"  <url><loc>{SITE}/</loc>{LASTMOD}<changefreq>weekly</changefreq><priority>1.0</priority></url>",
            f"  <url><loc>{SITE}/build.html</loc>{LASTMOD}<changefreq>weekly</changefreq><priority>0.9</priority></url>",
            f"  <url><loc>{SITE}/en/</loc>{LASTMOD}<changefreq>weekly</changefreq><priority>0.9</priority></url>",
            f"  <url><loc>{SITE}/en/build.html</loc>{LASTMOD}<changefreq>weekly</changefreq><priority>0.9</priority></url>",
            f"  <url><loc>{SITE}/ja/</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>",
            f"  <url><loc>{SITE}/ja/templates.html</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>",
            f"  <url><loc>{SITE}/ja/library.html</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>",
            f"  <url><loc>{SITE}/p/</loc>{LASTMOD}<changefreq>weekly</changefreq><priority>0.9</priority></url>"]
    urls.append(f"  <url><loc>{SITE}/ja/guide.html</loc></url>")
    for prefix in ("", "en/", "ja/"):
        urls.append(f"  <url><loc>{SITE}/{prefix}watch.html</loc></url>")
    for slug in pages:
        urls.append(f"  <url><loc>{SITE}/p/{slug}</loc>{LASTMOD}<changefreq>monthly</changefreq><priority>0.8</priority></url>")
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + "\n".join(urls) + "\n</urlset>\n")
    with open(os.path.join(DOCS, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(xml)

if __name__ == "__main__":
    build()
