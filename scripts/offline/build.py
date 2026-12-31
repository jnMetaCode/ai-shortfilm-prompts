"""Render the local launch page and genre catalogues inside an offline distribution."""
import argparse
import json
import re
import shutil
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LANG = ('zh', 'en', 'ja')
PATHS = {
    'arrow': 'M4 12h16m-6-6 6 6-6 6',
    'out': 'M5 19 19 5M6 5h13v13',
    'left': 'm15 6-6 6 6 6',
    'right': 'm9 6 6 6-6 6',
    'search': 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    'play': 'M7 4v16l13-8Z',
    'paw': 'M4 9a1.5 2 0 1 0 .1 0M9 4a1.5 2 0 1 0 .1 0M15 4a1.5 2 0 1 0 .1 0M20 9a1.5 2 0 1 0 .1 0M7 15q5-8 10 0c5 7-3 5-5 4s-11 3-5-4Z',
    'recipe': 'M12 7Q8 4 2 5v14q5-1 10 2 5-3 10-2V5q-6-1-10 2v14M5 10l4 1m-4 3 4 1',
    'cat': 'M4 11V4l5 3q3-1 6 0l5-3v7c4 13-20 13-16 0Zm4 1v1m8-1v1m-5 2h2m-1 0v2',
    'camera': 'M2 5h14v14H2zM16 10l6-4v12l-6-4M6 9h2',
    'food': 'M2 12h20q-1 8-10 8T2 12ZM7 9Q5 7 7 4m5 5q-2-3 0-6m5 6q-2-2 0-5',
    'box': 'm3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7 5l9 5',
    'car': 'm3 11 3-6h12l3 6v7H3Zm0 0h18M6 15h2m8 0h2M5 18v2m14-2v2',
    'city': 'M2 21h20M4 21V10h5v11M9 16V5l7-3v19m0-9h5v9M12 8h1m-1 4h1m-1 4h1',
    'planet': 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM4 14C-8 28 33 4 20 9M19 3v3m-1-1h3',
    'phone': 'M5 2h14v20H5zM10 8v7l5-3.5ZM11 19h2',
    'film': 'M2 4h20v16H2Zm4 0v16M18 4v16M2 9h4m12 0h4M2 15h4m12 0h4M10 9v6l5-3Z',
    'note': 'M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    'dance': 'M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM3 4q10 11 18 0M12 9l-2 5 8 3 3-3M10 14l-6 7',
    'speed': 'M4 9h5m-8 4h5m-2 4h4M22 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 12l3-3',
    'shirt': 'm2 7 6-4q4 6 8 0l6 4-2 5-3-1v10H7V11l-3 1Z',
    'map': 'm2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
    'drone': 'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 6l14 12M5 18 19 6',
    'sun': 'M2 18h20M5 21h14M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2M21 7l-2 2',
    'star': 'm10 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM19 2v6m-3-3h6',
    'clay': 'M3 13Q3 6 12 4c9-2 13 14 3 16S2 18 3 13ZM8 11v1m7-1v1m-5 3q2 2 4 0',
    'eye': 'M2 12Q12-4 22 12 12 28 2 12Zm14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z'
}
def icon(key):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="{PATHS[key]}"/></svg>'


def link(url, text, cls='', suffix=''):
    return f'<a href="{escape(url)}" class="{cls}">{escape(text)}{icon(suffix) if suffix else ""}</a>'


def local(lang):
    def choose(zh, en, ja):
        return (zh, en, ja)[LANG.index(lang)]
    return choose


def shell(lang, title, body, practice=False):
    t = local(lang)
    base = 'shortfilm-kit/docs/' if practice else ('' if lang == 'zh' else '../')
    assets = base+'assets/'
    edit = base+'build.html' if practice else t('build.html','build.html','index.html')
    catalogues = ('index.html','en/index.html','ja/templates.html')
    languages = ''.join(f'<span aria-current="true">{s}</span>' if lang==x else link(base+path,s)
                        for x,path,s in zip(LANG,catalogues,('中文','EN','日本語')))
    x_label = t('关注 X','Follow on X','X をフォロー')
    sister = t('同系作品','Sister sites','関連サイト')
    courses = t('学 AI 编程','Learn AI coding','AIプログラミング')
    project = t('GitHub 项目','GitHub','GitHub')
    site = t('官网','Website','公式サイト')
    brand = t('短片工作台','Short Film Studio','短編スタジオ')
    logo = '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="10" fill="currentColor"/><path d="M9 9h5l-4 7H5zm8 0h5l-4 7h-5zm8 0h5l-4 7h-5zM10 19h16v8H10z" fill="#171716"/></svg>'
    nav = (f'<a aria-current="page" href="#lib">{t("练习室","Exercises","練習")}</a>'+link(base+'index.html','模板库') if practice else
           f'<a aria-current="page" href="#lib">{t("模板库","Templates","テンプレート")}</a>'+link('#topics',t('练习室','Exercises','練習')))
    nav += link(base+'watch.html' if practice else 'watch.html',t('样片馆','Screening room','作品例'))+link(edit+'#home',t('编辑器','Editor','編集'))
    return f'''<!doctype html>
<html lang="{t('zh-CN','en','ja')}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · {brand}</title><link rel="stylesheet" href="{assets}home.css">
<script defer src="{assets}home.js"></script></head>
<body><header><div class="wrap"><a class="brand" href="{edit}#home">{logo}{brand}</a>
<nav>{nav}</nav><div class="destinations">
<a href="https://prompts.aiolaola.com/" target="_blank" rel="noopener noreferrer">{site} ↗</a>
<a class="x-follow" href="https://x.com/jnMetaCode" target="_blank" rel="noopener noreferrer" aria-label="{x_label} · @jnMetaCode">{x_label}</a>
<a class="repo-link" href="https://github.com/jnMetaCode/ai-shortfilm-prompts" target="_blank" rel="noopener noreferrer">{project} ↗</a></div>
<div class="utilities"><span class="off">{t('离线版','Offline','オフライン')}</span>{languages}</div></div>
<div class="wrap ecosystem"><span>{sister}</span>
{link('https://www.aiolaola.com/',courses)}{link('https://ao.aiolaola.com/','AO')}{link('https://sp.aiolaola.com/','SP')}
{link('https://os.aiolaola.com/?utm_source=prompts&utm_campaign=shortfilm','OpenShorts')}</div></header>
<main class="wrap">{body}
<div id="empty" class="empty" hidden>{t('没有匹配的内容','No matches','一致する項目がありません')}<br>
<button id="reset">{t('显示全部','Show all','すべて表示')}</button></div>
</main><footer class="wrap footer">
{background(lang,assets,base)}
<div class="end-row"><span>AI SHORT FILM PROMPTS　 /　{t('本地创作','Local studio','ローカル制作')}</span>
{link(edit+'#home',t('打开编辑器','Open editor','編集を開く'),'','out')}</div></footer>
<dialog id="player" aria-labelledby="film-name"><div class="player-head"><span id="film-name"></span>
<button class="round" id="close-film" aria-label="{t('关闭','Close','閉じる')}">×</button></div>
<video controls playsinline preload="none"></video>
<p id="film-error" role="status" hidden>{t('未能播放。请检查是否完整解压，或用支持 WebM 的播放器打开文件。','Playback failed. Extract the entire ZIP or open the file in a WebM player.','再生できません。全体を展開するか、WebM 対応プレーヤーで開いてください。')}
<a id="film-file" download>{t('保存视频','Save video','動画を保存')}</a></p></dialog></body></html>'''


def filters(names):
    return '<div class="filters">'+''.join(f'<button data-filter="{key}" aria-pressed="{str(not key).lower()}">{name}</button>'
                                          for key,name in names.items())+'</div>'


def heading(title, count):
    return f'<h2>{title}<small id="count" aria-live="polite">{count}</small></h2>'


def play(assets, film, title, inner):
    return f'<button data-film="{assets}demo/{film}.webm" data-title="{title}" class="video-link">{inner}</button>'


# Short descriptions cover the treatment, without copying template prose.
TREATMENTS = {
 'pet-lifetime-narrative': ('story','paw','一生陪伴 · 时间跳切','A life in jump cuts','時間をつなぐカット'),
 'family-recipe-farewell': ('story','recipe','家庭记忆 · 手部特写','Cooking across generations','手元でつなぐ家族の記憶'),
 'elderly-cat-companion': ('story','cat','日常叙事 · 视线衔接','Eyelines in everyday life','日常と視線のつながり'),
 'animal-vlog': ('story','camera','第一视角 · 动物自拍','First-person, handheld','動物の一人称視点'),
 'food-asmr': ('product','food','感官特写 · 同期声','Texture and sync sound','質感と同期音'),
 'product-commercial': ('product','box','微距细节 · 节拍剪辑','Macro shots cut to rhythm','マクロとリズム'),
 'car-commercial': ('product','car','低机位 · 跟车运镜','Low tracking shots','低位置の追走撮影'),
 'cyberpunk-city': ('world','city','霓虹夜景 · 环境漫游','A neon city at night','ネオンの街を巡る'),
 'sci-fi-space': ('world','planet','太空失重 · 漂浮视角','Drifting in zero gravity','無重力の浮遊感'),
 'micro-drama': ('story','phone','对白反转 · 人物近景','Dialogue and reversals','台詞と逆転'),
 'movie-trailer': ('story','film','多镜叙事 · 悬念递进','Building suspense','緊張感を高めるカット'),
 'music-video': ('motion','note','舞台表演 · 节奏切换','Performance and rhythm','演奏とリズム'),
 'dance': ('motion','dance','全身构图 · 动作连贯','Full-body choreography','全身と動きの連続'),
 'sports-slowmo': ('motion','speed','高速摄影 · 动作定格','High-speed action','高速撮影の瞬間'),
 'fashion-film': ('product','shirt','造型展示 · 光影质感','Silhouette and light','シルエットと光'),
 'travel-vlog': ('outdoor','map','在地生活 · 街头纪实','Street life on location','街の日常を切り取る'),
 'drone-fpv': ('outdoor','drone','第一视角 · 低空穿越','Low-altitude fly-through','低空を通り抜ける'),
 'nature-timelapse': ('outdoor','sun','风光延时 · 光线变化','Changing natural light','光の移り変わり'),
 'anime-to-real': ('world','star','风格转换 · 形象衔接','Matching styles across cuts','画風と実写の接続'),
 'claymation': ('world','clay','手作质感 · 逐格动作','Handcrafted stop motion','手作りのコマ撮り'),
 'found-footage-horror': ('world','eye','监控机位 · 气氛悬疑','Surveillance and suspense','固定視点と緊張感')
}


# Use the public galleries as the inventory. Do not infer the full catalogue
# from the editor, which only knows the self-contained genre templates.
def gallery(lang):
    source = ROOT / 'docs' / ('index.html' if lang == 'zh' else 'en/index.html')
    text = source.read_text(encoding='utf-8').split('const ITEMS = [', 1)[1].split('];', 1)[0]
    entries = {}
    for raw in text.split('{cat:')[1:]:
        categories = json.loads(raw.split(']', 1)[0]+']')
        fields = {k:json.loads(v) for k,v in re.findall(r'(title|desc|path):("(?:[^"\\]|\\.)*")',raw)}
        path = Path(fields['path'])
        key = path.name.split('.')[0].lower()
        if (key in entries or not re.fullmatch(r'[a-z0-9-]+',key) or
                path.is_absolute() or '..' in path.parts or path.suffix != '.md' or
                path.parent.as_posix() not in ('.','templates','prompts','skills/shortfilm-prompt')):
            raise ValueError(f'Invalid catalogue document: {path}')
        entries[key] = dict(fields, categories=categories)
    if len(entries)!=37:
        raise ValueError('Review public gallery counts and translations before packaging')
    return entries


# Japanese exercise titles are supplied by the editor. Mark the language of
# each reference that has no Japanese source, including the original archives.
JA_REFS = {
    '15s-transformation': ('15秒の変身','ワンカットの変身を設計する'),
    'multi-shot-narrative': ('複数カットの物語','出来事を短いショットに分ける'),
    'genre-camera-sop': ('ジャンル別のカメラワーク','ホラーからSFまで5種類の撮影手順'),
    'camera-move-library': ('撮影技法50選','動き・構図・光の使い分け'),
    'atmosphere-prefabs': ('雰囲気と画質','光と質感を指定する文例集'),
    'negative-prompts': ('ネガティブプロンプト','避けたい描写を場面別に指定する'),
    'methodology': ('5段階の書き方','パン屋の閉店を例にした撮影ガイド'),
    'cases': ('事例研究','映像のトラブル14例とその直し方'),
    'skill': ('Claude Code Skill','短編プロンプト作成の手順とルール'),
    'project-planner': ('撮影計画表','人物と場所、カットのつながりを確認する'),
    'zombie-scavenger': ('ゾンビ清掃員','5段階の構成の原点'),
    'kamen-rider-transformations': ('仮面ライダーの変身集','変身シーンの5つのバリエーション'),
    'kaisa-transformation': ('カイ＝サの変身','変身シーンの描写'),
    'metal-gear-charge-combat': ('メタルギア風の戦闘','武器の充電から戦闘へ'),
    'pacific-rim-gundam': ('パシフィック・リムとガンダム','巨大ロボットの登場と合体'),
    'cyber-wuxia': ('サイバー武侠','衣装と照明の設定。物語は自分で書く')
}


def library(lang, rows, edit, choices):
    t = local(lang)
    base = '' if lang == 'zh' else '../'
    zh,en = gallery('zh'),gallery('en')
    genres = {row['id']:row for row in rows}
    if zh.keys()!=en.keys() or genres.keys()!=TREATMENTS.keys() or not genres.keys()<=zh.keys():
        raise ValueError('Gallery and editor inventories do not match')
    sections = {
        'genre':t('可编辑题材','Editable templates','編集できる作例'),
        'tools':t('通用模板与运镜工具','Templates & camera guides','汎用テンプレートと撮影技法'),
        'method':t('方法论、案例与 Skill','Methods, cases & Skill','ガイド・事例・Skill'),
        'archive':t('Mx-Shell 原始提示词','Mx-Shell archive','Mx-Shell アーカイブ')
    }
    blocks = {s:[] for s in sections}
    for key,meta in (zh if lang=='zh' else en).items():
        row = genres.get(key)
        category = meta['categories'][0]
        section = ('genre' if row else 'tools') if category=='template' else category
        path = meta['path']
        url = base+'p/'+Path(path).stem.lower()+'.html'
        title,desc = meta['title'],meta['desc']
        tags = [key,zh[key]['title'],en[key]['title'],sections[section]]
        group = section
        badge = example = ''
        if row:
            group,pict,*treatment = TREATMENTS[key]
            tags.extend([choices[group],row['label'],t(*treatment)])
            text = row['prompt']
            if row['vars']:
                values={v['name']:v['example'] for v in row['vars']}
                filled=re.sub(r'\{\{([a-z_0-9]+)\}\}',lambda m:values[m[1]],text)
                if '{{' in filled or not all(values.values()):
                    raise ValueError(f'Incomplete example: {key}')
                if lang=='ja':
                    text=re.sub(r'^(\d · .+)\n\n',r'\1\n',filled,flags=re.M)
                else:
                    example=f'<template data-example>{escape(filled)}</template>'
            if lang=='ja':
                url = 'library.html#'+key
                title,desc = row['label'],t(*treatment)
        else:
            pict = {'tools':'camera','method':'note','archive':'film'}[section]
            if lang=='ja':
                title,desc = JA_REFS[key]
                if key in ('methodology','project-planner'):
                    url,path = ('guide.html#method','methodology.ja.md') if key=='methodology' else ('guide.html#planner','templates/project-planner.ja.md')
                else:
                    badge = '中文' if section=='archive' else 'EN'
            text = (ROOT/path).read_text(encoding='utf-8')
        if not text.strip() or not desc.strip() or not title.strip():
            raise ValueError(f'Empty resource: {key}')
        page = link(url,t('独立页','Page','個別ページ'),'page','out')
        action = link(edit+'?g='+key+'#prompt',t('套用','Use','編集'),'use') if row else ''
        copy = t('复制提示词','Copy prompt','本文をコピー') if row else t('复制全文','Copy all','全文コピー')
        if example:
            copy=t('复制模板','Copy template','テンプレートをコピー')
        face = edit+'?g='+key+'#prompt' if row else url
        groups = ' '.join(dict.fromkeys([group,section,*meta['categories']]))
        label = f'<small> {badge}</small>' if badge else ''
        blocks[section].append(f'''<article class="resource" data-id="{key}" data-group="{groups}" data-tags="{escape(' '.join(tags))}">
<a href="{face}" class="resource-name"><span class="icon">{icon(pict)}</span><b>{escape(title)}{label}</b></a>
<p>{escape(desc)}</p><div class="resource-actions">{action}{page}
<button data-preview>{t('看示例','Example','作例') if example else t('查看','View','表示')}</button><button data-copy>{copy}</button></div>
<template>{escape(text)}</template>{example}</article>''')
    body = ''
    for section,cards in blocks.items():
        rights = (t('中文原文，仅供学习参考。版权归 Mx-Shell 所有。','Chinese originals for study only. © Mx-Shell.','中国語原文。学習用の資料です。© Mx-Shell。')
                  if section=='archive' else 'MIT')
        body+=f'''<section class="shelf" data-shelf="{section}"><div class="shelf-head"><h3>{sections[section]} <span>{len(cards)}</span></h3><small>{rights}</small></div>
<div class="grid">{''.join(cards)}</div></section>'''
    return f'''<div id="lib">{body}</div>
<dialog id="reader" aria-labelledby="read-name"><div class="player-head"><strong id="read-name"></strong>
<button id="read-close" class="round" aria-label="{t('关闭','Close','閉じる')}">×</button></div>
<label id="read-mode" hidden><input type="checkbox" id="show-example"> {t('使用已填好的示例（取消勾选可查看填空模板）','Use example values. Uncheck for the blank template.','作例を表示')}</label>
<textarea id="read-text" readonly aria-labelledby="read-name"></textarea><div class="read-actions">
<a class="link" id="read-page">{t('阅读排版原文','Formatted page','個別ページ')}</a>
<button class="btn primary" id="read-copy">{t('复制','Copy','コピー')}</button></div>
<p id="read-help" role="status" hidden>{t('未能写入剪贴板。已选中内容，请手动复制。','Clipboard unavailable. Copy the selected text manually.','選択したテキストを手動でコピーしてください。')}</p></dialog>
<div id="copied" role="status" hidden>{t('已复制','Copied','コピーしました')}</div>'''


def background(lang,assets,base):
    t=local(lang)
    root='https://github.com/jnMetaCode/ai-shortfilm-prompts'
    refs=[
        ('p/index.html',t('全部独立页','All pages','全ページ')),
        (t('p/methodology.zh.html','p/methodology.html','ja/guide.html#method'),t('五段式方法论','Five-stage guide','5段階の書き方')),
        (t('p/faq.zh.html','p/faq.html','ja/guide.html#faq'),'FAQ'),
        (t('p/cheatsheet.zh.html','p/cheatsheet.html','ja/guide.html#tips'),t('速查表','Cheat sheet','早見表')),
        ('../'+t('NOTICE.zh','NOTICE','NOTICE'),t('来源与许可','Credits & rights','出典と利用条件'))]
    online=[(root,'GitHub'),(root+'/blob/main/README'+t('.zh','','.ja')+'.md',t('安装 Claude Skill','Install Claude Skill','Claude Skill の導入')),
            ('https://os.aiolaola.com/?utm_source=prompts&utm_campaign=shortfilm','OpenShorts'),
            ('https://aiolaola.com/course/ai-comic-drama',t('AI 漫剧实战','AI comic course','AI漫画講座')),
            ('https://www.aiolaola.com/',t('aiOlaOla · 学 AI 编程','aiOlaOla · Learn AI coding','aiOlaOla · AIプログラミング')),
            ('https://ao.aiolaola.com/',t('AO · 多智能体编排','AO · Agent orchestration','AO · エージェント連携')),
            ('https://sp.aiolaola.com/',t('SP · Claude Code 技能合集','SP · Claude Code skills','SP · Claude Code スキル')),
            ('https://github.com/jnMetaCode','GitHub @jnMetaCode')]
    return f'''<section class="credits">
<div class="end-row"><h2>{t('作者与开源项目','Author & project','作者とプロジェクト')}</h2>
<a class="x-follow" href="https://x.com/jnMetaCode" target="_blank" rel="noopener noreferrer">{t('关注 X','Follow on X','X をフォロー')} · @jnMetaCode ↗</a></div>
<div class="credit-grid"><div class="extra"><p>{t('五段式写法源于对 Mx-Shell《丧尸清道夫》的拆解。jnMetaCode 整理了方法和模板。','jnMetaCode developed the five-stage framework from Mx-Shell’s Zombie Scavenger.','jnMetaCode が Mx-Shell の作品をもとに5段階の手順とテンプレートをまとめました。')}</p>
<p>{t('模型参考，输出前请核对各工具的格式要求。','Model references. Check the format in each tool before use.','モデル例。各ツールの入力形式をご確認ください。')} Seedance 2.0 · 小云雀 · Sora · Kling / 可灵 · 即梦 · Veo · 海螺 · Wan · Runway · Pika</p>
<div class="row">{''.join(link(base+url,title) for url,title in refs)}</div>
<p>{t('相关工具与作者主页（需联网）','Tools and authors (online)','関連ツールと作者（要ネット接続）')}</p>
<div class="row">{''.join(link(url,title) for url,title in online)}</div>
<p>{t('方法、模板和 Skill 采用 MIT 许可。Mx-Shell 原文仅供学习参考。','Methods, templates and Skill are MIT licensed. Mx-Shell archives are for study only.','手法・テンプレート・Skill は MIT。Mx-Shell の原文は学習用です。')}</p></div>
<div class="codes"><figure><img loading="lazy" src="{assets}qr-wechat.jpg" alt="WeChat"><figcaption>微信 · AI 不止语</figcaption></figure>
<figure><img loading="lazy" src="{assets}qr-douyin.jpg" alt="Douyin"><figcaption>抖音 · AIBZY</figcaption></figure></div></div></section>'''


def catalogue(lang, rows, with_start=False):
    t = local(lang)
    edit=t('build.html','build.html','index.html')
    assets=('' if lang=='zh' else '../')+'assets/'
    def topic(url,zh,en,ja):
        return link(url,t(zh,en,ja))
    features=[
      ('pet-lifetime-narrative',2250,t('一生相伴','A lifetime together','ずっと一緒に'),
       t('同一个男孩和一只狗，从初见到老去。4.46 秒静音样片，由 jnMetaCode 在 agency-orchestrator 中用 MiniMax-H3 生成。',
         'A boy and his dog grow up together. Silent 4.46 s preview by jnMetaCode, generated with MiniMax-H3 in agency-orchestrator.',
         '少年と犬の成長。jnMetaCode が agency-orchestrator で MiniMax-H3 を使って生成した4.46秒の無音映像です。')),
      ('product-commercial',4100,t('光落在表盘上','Light on the dial','文字盤の光'),
       t('用一道移动的高光衔接三个镜头，拍出金属、玻璃与指尖的质感。',
         'Follow one moving highlight across three shots of metal, glass and fingertips.',
         '一筋の光で3カットをつなぎ、金属やガラス、指先の質感を描きます。')),
      ('drone-fpv',1750,t('穿过峡谷','Through the canyon','峡谷を抜けて'),
       t('贴近岩壁，沿着落日的方向飞出峡谷。用前景和高度变化表现速度。',
         'Skim the canyon walls at sunset. Vary height and foreground detail to convey speed.',
         '夕暮れの岩壁をかすめ、高度と前景の変化で速度を伝えます。'))
    ]
    slides=''
    for i,(key,stamp,name,desc) in enumerate(features):
        slides+=f'''<div class="hero" data-feature="{i}" {"hidden" if i else ""}>
<img src="{assets}demo/{key}-{stamp}.jpg" alt="">
<div class="intro"><div class="kicker">{t("本期精选","Featured","おすすめ")}　/　0{i+1}</div>
<h1>{name}</h1><p>{desc}</p><div class="actions">
{link(edit+'?g='+key+'#prompt',t('使用模板','Use template','使ってみる'),'btn primary','arrow')}
{play(assets,key,name,icon('play')+t('播放样片','Play clip','映像を見る'))}</div></div></div>'''
    rail=f'''<div class="caption rail"><output id="position">01 / 03</output>
<button class="round" id="prev" aria-label="{t('上一个','Previous','前へ')}">{icon('left')}</button>
<button class="round" id="next" aria-label="{t('下一个','Next','次へ')}">{icon('right')}</button></div>'''
    choices={'':t('全部','All','すべて'),'story':t('故事短剧','Story','物語'),
             'product':t('商业广告','Ads','広告'),'outdoor':t('旅行风光','Travel','風景'),
             'motion':t('运动表演','Motion','動き'),'world':t('创意风格','Stylized','創作')}
    choices.update({
        'tools':t('通用工具','Tools','撮影技法'),
        'method':t('方法与案例','Guides','ガイド'),
        'archive':t('原始存档','Archive','原文'),
        'emotion':t('情感叙事','Family','家族'),
        'viral':t('热门与带货','Viral & commerce','人気・商品')})
    cards=library(lang,rows,edit,choices)
    back=link(('../../' if lang=='zh' else '../../../')+'START.html',
              t('返回练习室首页','Exercise home (中文)','練習トップ（中国語）'),'link','arrow') if with_start else ''
    groups={'':t('全部','All','すべて'),'template':t('模板库','Templates','テンプレート'),
            'method':choices['method'],'archive':choices['archive']}
    options=''.join(f'<option value="{k}">{v}</option>' for k,v in choices.items() if k not in ('','method','archive'))
    watch=edit+'?g=product-commercial&demo='
    story=edit+'?g=micro-drama&demo='
    links=[
        topic(edit+'?portfolio=demo#home','跨项目预算','Compare projects','複数作品の予算'),
        topic(watch+'inspection&recap=demo','成片复盘','Production review','制作の振り返り'),
        topic(watch+'inspection#home','从时间点改稿','Rework from a marker','マーカーで修正'),
        topic('watch.html#watch-cut-study','腕表粗剪','Rough cut','腕時計の仮編集'),
        topic(watch+'director#storyboard','本地试片连播','Local clip playlist','試写の連続再生'),
        topic(story+'episodes#screenplay','《旧车票》分集制作','Episode planner','各話の制作'),
        topic(watch+'watch#home','逐镜生成任务','Watch task queue','カット別タスク'),
        topic(story+'preflight','站台短剧检查','Station preflight','駅の場面の事前確認'),
        topic('watch.html#store','便利店失败复盘','Night shop retry','コンビニの再試行'),
        topic('watch.html#problems','按问题找样片','Inspect sample clips','指摘別の映像'),
        topic(watch+'inspection','腕表验收','Watch review','試写の確認'),
        topic(story+'cast#storyboard','三镜练习','Three shots','3カットの練習')]
    placeholder=t('搜索模板、运镜、案例…','Search templates, techniques…','テンプレート・撮影技法を検索')
    for key,count in [('template',27),('method',4),('archive',6)]:
        groups[key]+=' · '+str(count)
    title=t('AI 短片提示词库','AI short film library','AI短編プロンプト集')
    body=f'''<div class="feature">{slides}{rail}</div>
<div class="section-title library-title">{heading(title,37)}
<div class="row">{link(edit+'?start=idea#screenplay',t('从创意开始','Start with an idea','アイデアから'),'link','arrow')}
{link(edit+'#screenplay',t('已有剧本','Use a script','脚本から'),'link','arrow')}</div></div>
<div class="bar library-bar">{filters(groups)}
<select id="genre-filter" aria-label="{t('按题材筛选','Filter templates','絞り込み')}">
<option value="">{t('按题材筛选','Filter templates','ジャンルで絞る')}</option>{options}</select>
<label class="find">{icon('search')}<input type="search" id="query" placeholder="{placeholder}" aria-label="{placeholder}"></label></div>
{cards}
{back}
<details id="topics" class="more"><summary>{t('练习室 · 12 个练习与案例','Exercises and case studies · 12','練習と制作例 · 12')}</summary><div class="row">{''.join(links)}</div></details>
'''
    return shell(lang,title,body)


def practice_page():
    base='shortfilm-kit/docs/'
    assets=base+'assets/'
    editor=base+'build.html'
    watch='?g=product-commercial&demo='
    editors=[editor,base+'en/build.html',base+'ja/index.html']
    names=['中文','English','日本語']
    def downloads(tag):
        links=''
        for i,lang in enumerate(LANG):
            stem=f'examples/{tag}-{lang}'
            links+=f'<div class="row"><span>{names[i]}</span>{link(stem+".txt","报告" if not i else "TXT")}'
            for suffix in (['-01','-02'] if tag=='portfolio' else ['']):
                links+=f'<a href="{stem}{suffix}.json" download>JSON {suffix[1:]} ↓</a>'
            links+='</div>'
        return links
    def editions(query):
        return '<div class="row">'+''.join(link(edit+query,name) for edit,name in zip(editors[1:],names[1:]))+'</div>'
    portfolio='?portfolio=demo#home'
    recap=watch+'inspection&recap=demo'
    recommend=watch+'inspection&recommend=demo'
    director=watch+'director#storyboard'
    lessons=[
      ('budget','product-commercial-4100','下一部要花多少试片费？',
       '对比两部腕表广告，按不同模型的回片记录估算预算。',editor+portfolio,'试算预算',
       '<p>两部模拟作品共 7 次任务、6 次回片。把目标从 6 条改为 10 条，DEMO A 从 12 元变为 20 元，DEMO B 从 9 元变为 15 元。两种方案各自完成同一目标。再展开「下一部制片计划」，为不同镜头切换模型。</p>'
       '<p>两部作品的第 01 镜都出现了动作问题。优先试拍手指与表冠的接触。点「返回我的列表」，用「添加项目 JSON」同时选择下方同语言的两份文件。移除其中一个项目，观察预算变化。刷新清空列表。</p>'+editions(portfolio)+downloads('portfolio')),
      ('cut','companion-6100','留下来的那个',
       '用九张关键帧核对猫的视线，再逐帧检查手机亮屏时长。','companion-review/index.html','逐镜回看',
       '<p>先看第二镜猫的视线，再翻看第三镜开头两秒的 48 帧。画面来自已有样片，提示词改稿尚未实测。</p><div class="row">'+link('companion-review/phone-48.jpg','查看 48 帧')+link('companion-review/READ-ME.txt','记录与出处')+'</div>'),
      ('shoot','micro-drama-250','开拍前的六处问题',
       '打开站台短剧，从人物档案、对白和上一个镜头查找线索。',editor+'?g=micro-drama&demo=preflight','开始检查',
       '<p>点项目首页的「生成前检查」，进入第 02 镜。逐条核对角色服装、道具、动作、运镜和字幕，修正后再检查。</p><div class="row">'+link(editor+'?g=micro-drama&demo=episodes#screenplay','分集制作 · 旧车票')+'</div>'),
      ('shoot','product-commercial-1250','表冠真的转动了吗？',
       '回到 1.25 秒的指尖动作，比较两种构图与运镜方案。',editor+recommend,'比较运镜',
       '<p>保留 DEMO A，先看效果排序，再选平均费用最低。第一名从 5/6 次有效的微距变为 3/4 次有效的中近景。改用 DEMO B，展开未推荐的原因。模型和费用均为模拟数据。</p>'
       '<p>要改稿，打开下方腕表返工，选第 02 镜。展开「从问题标记改稿并建单」，预览单项修改再决定是否建单。</p>'
       +editions(recommend)+'<div class="row">'+link(editor+watch+'inspection#home','腕表返工')+'</div>'),
      ('cut','companion-10100','剪去 12 帧之后',
       '对齐两版手机熄屏的瞬间，比较裁剪前后的可见时长。','phone/index.html','对照 A / B',
       '<p>先保存自己的工作。在编辑器导入 phone/project.json，打开 A/B 对比，选择 phone 内的两段 MP4。点两侧时间按钮，再选「锁定当前时差」。</p>'
       '<div class="row">'+link('phone/comparison.txt','复核报告')+link(editor+'?g=elderly-cat-companion#home','打开项目区')+link('phone/project.json','项目 JSON')+'</div>'),
      ('cut','product-commercial-2750','最后一行字幕',
       '计划 4.5 秒，实际输出 107 帧。对照时间轴校准最后一句。','watch-review/zh/index.html','检查字幕',
       '<p>第三镜比计划短一帧。确认最后一行字幕是否在 4.239 秒结束。在三镜练习的「本地试片连播」选择 watch-practice/clips 下三段视频。</p><div class="row">'+link('watch-review/zh/cut.mp4','中文 MP4')+link('watch-review/zh/cut.srt','SRT')+link('watch-review/en/index.html','English')+link('watch-review/ja/index.html','日本語')+link(editor+director,'三镜练习')+'</div>'),
      ('budget','product-commercial-250','重试的钱花在哪里？',
       '从三镜任务的历史记录里，区分首次失败和后续重试。',editor+recap,'打开复盘',
       '<p>初次失败后，第 01 镜重试花费 2 元和 1.5 元。第 02 镜重试花费 3 元，合计 6.5 元。均为模拟费用。</p>'
       '<p>备份作品后，在同语言项目区导入练习 JSON。打开成片质量复盘，点第 01 镜 F2，把 2 CNY 改为 4 CNY。DEMO A 重试总额应从 5 元变为 7 元。导出 ZIP，核对 quality.txt。</p>'+editions(recap)+downloads('quality')),
      ('shoot','companion-1300','从亮屏到腕表高光',
       '把一次剪辑复盘写成复核清单，带到下一个项目。',editor+director,'打开腕表三镜',
       '<p>先保存工作。导入 lessons/watch-checklist.json，选第 02 镜，在「创作经验库」查看清单。先判断高光是否遮住手指，再决定是否缩短片头。</p>'
       '<p>从头练习时，在经验库导入 lessons/timing.json，搜索“多出的时长”，把方法加入其他镜头的复核清单。原案例剪掉的 12 帧只适用于原画面。</p>'
       '<div class="row">'+link('lessons/watch-checklist.json','练习项目')+link('lessons/timing.json','经验库')+'</div>'),
      ('budget','micro-drama-4100','五次使用，三次判定',
       '沿着五条模拟记录，检查经验的有效率和预计节省。','examples/outcomes-zh.txt','查看示例报告',
       '<p>备份后把同语言 JSON 导入项目区。到故事板展开「创作经验库」和「经验效果追踪」。第 04 镜无法判断，第 05 镜待核对。其余三次有效率为 2/3，预计节省 2 元和 2 credits。</p>'
       '<p>试着将第 04 镜改为有效，比较结果。费用按单位分开汇总。</p>'+downloads('outcomes'))]
    groups={'':'全部','shoot':'分镜与试片','cut':'剪辑与字幕','budget':'复盘与预算'}
    cards=''
    for g,img,title,desc,url,action,extra in lessons:
        cards+=f'''<article class="lesson" data-group="{g}"><div class="shot"><img src="{assets}demo/{img}.jpg" alt=""><span class="mark">{groups[g]}</span></div>
<div class="copy"><h3>{title}</h3><p>{desc}</p>{link(url,action,'link','arrow')}</div>
<details><summary>步骤与资料</summary><div class="extra">{extra}</div></details></article>'''
    player=play(assets,'awakening','拾荒者苏醒','<span class="round">'+icon('play')+'</span><span>拾荒者苏醒<small>PLAY　00:15</small></span>')
    body=f'''<div class="hero"><img src="{assets}demo/awakening.jpg" alt="">
<div class="intro"><div class="kicker">Short Film Studio</div>
<h1>从第一镜到成片</h1><p>写下创意，拆成分镜。用样片练习运镜、剪辑和预算。</p>
<div class="actions">{link(editor+'?start=idea#screenplay','从创意开始','btn primary','arrow')}{link(editor+'#screenplay','已有剧本','btn')}{link(base+'index.html','提示词库 · 37 项','btn')}</div></div>
<div class="caption">{player}</div></div>
<div class="section-title">{heading('实战练习','09')}{link(base+'watch.html#problems','按问题找样片','link','out')}</div>
<div class="bar">{filters(groups)}</div><div class="grid" id="lib">{cards}</div>
<details class="more"><summary>在本机重新渲染腕表案例</summary>
<div class="extra">观看示例无需安装工具。重新渲染请解压 cut-zh.zip，在 Mac 上打开 render.command，或在解压目录运行 <code>python3 render_cut.py</code>。需要 Python 3.9+、支持 libx264 的 FFmpeg、ffprobe 和 pango-view。缺少字幕工具时可加 <code>--plain</code> 只生成独立字幕。结果见 result/index.html。
<p>分享视频前请检查原声和文件元数据。{link('shortfilm-kit/NOTICE.zh','查看示例影像来源与条款','link')}</p></div></details>'''
    return shell('zh','练习室',body,True)


def local_indexes(docs):
    # file:// has no server to resolve a directory URL to index.html.
    anchor = re.compile(r"""(<a\b[^>]*?\shref=["'])([^"'?#\s]+/)(?=["'?#])""", re.I)
    for page in docs.rglob('*.html'):
        def explicit(match):
            path = match[2]
            if ':' in path or path.startswith('/'):
                return match[0]
            dest = (page.parent/path/'index.html').resolve()
            if dest.is_relative_to(docs.resolve()) and dest.is_file():
                return match[0]+'index.html'
            return match[0]
        source = page.read_text(encoding='utf-8')
        updated = anchor.sub(explicit,source)
        if updated != source:
            page.write_text(updated,encoding='utf-8')


def build(docs, start=None):
    if docs.resolve()==(ROOT/'docs').resolve():
        raise ValueError('Use a distribution directory, not the live site.')
    if start and (start.name!='START.html' or docs.resolve()!=(start.parent/'shortfilm-kit/docs').resolve()):
        raise ValueError('Expected START.html next to shortfilm-kit/.')
    def data(path, marker):
        return json.loads((docs/path).read_text(encoding='utf-8').split(marker,1)[1].strip().rstrip(';'))
    rows=data('assets/builder-data.js','window.BUILDER_DATA = ')
    rows['ja']=data('ja/genres.js','window.JA_GENRES = ')
    for filename in ['home.js','home.css']:
        shutil.copyfile(HERE/filename,docs/'assets'/filename)
    for lang,path in zip(LANG,['index.html','en/index.html','ja/templates.html']):
        (docs/path).write_text(catalogue(lang,rows[lang],bool(start)),encoding='utf-8')
    local_indexes(docs)
    if start:
        start.write_text(practice_page(),encoding='utf-8')


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('docs',type=Path)
    args.add_argument('--start',type=Path)
    opts=args.parse_args()
    build(opts.docs,opts.start)
