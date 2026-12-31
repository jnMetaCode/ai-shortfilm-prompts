// Shared by the three galleries. ITEMS comes from the page.
'use strict';
const zh = document.documentElement.lang.startsWith('zh');
const ja = document.documentElement.lang === 'ja';
const t = (cn, en, jp) => zh ? cn : ja ? jp : en;
const root = zh ? '' : '../';
const byId = id => document.getElementById(id);
const translations = (window.JA_ITEMS || []).filter(i => i.jaPage);
const japanesePages = new Map(translations.map(i => [i.path, root + 'ja/' + i.jaPage]));
const japaneseSources = new Map(translations.map(i => [i.original, i.path]));
const pagePath = path => japanesePages.get(path) || root + 'p/' + path.split('/').pop().replace(/\.md$/, '.html').toLowerCase();
const editor = (id, lang) => root + ({zh:'build.html', en:'en/build.html', ja:'ja/index.html'})[lang] + '?g=' + id + '#prompt';
const locale = t('zh', 'en', 'ja');
function add(parent, tag, text, cls) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.textContent = text;
  parent.append(el);
  return el;
}

// The three existing, silent clips share one player and never autoplay.
const film = document.querySelector('.screen video');
const play = byId('play');
let playAttempt = 0;
function stopPlayer(error = false) {
  playAttempt++;
  film.controls = false;
  play.hidden = false;
  byId('media-error').hidden = !error;
}
play.onclick = async () => {
  const attempt = ++playAttempt;
  byId('media-error').hidden = true;
  play.hidden = true;
  film.controls = true;
  try {
    await film.play();
    if (attempt === playAttempt) film.focus();
  } catch {
    if (attempt === playAttempt) stopPlayer(true);
  }
};
film.onended = () => { stopPlayer(); film.load(); };
film.onerror = () => stopPlayer(true);
document.querySelectorAll('[data-film]').forEach((button, i, buttons) => {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    stopPlayer();
    const id = button.dataset.film;
    const name = button.getAttribute('aria-label');
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    film.poster = button.querySelector('img').src;
    film.src = root + 'assets/demo/' + id + '.webm';
    film.setAttribute('aria-label', name);
    play.setAttribute('aria-label', t('播放', 'Play', '再生') + ' · ' + name);
    byId('film-name').textContent = name;
    byId('film-number').textContent = String(i + 1).padStart(2, '0');
    byId('study').href = 'watch.html#' + id;
    byId('use-film').href = editor(id, locale);
  };
});

// Full text is only loaded on demand. A failed load can be retried.
const pending = {};
async function article(path) {
  const local = japanesePages.has(path);
  const key = local ? 'JA_CONTENT' : 'LIBRARY_CONTENT';
  if (!window[key]) {
    pending[key] ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = root + (local ? 'ja/content.js' : 'assets/library-content.js');
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    }).finally(() => { delete pending[key]; });
    await pending[key];
  }
  const [raw, html] = window[key]?.[path] || [];
  if (!raw?.trim() || /^\s*<(?:!doctype html|html)\b/i.test(raw) || !html?.trim()) throw Error('Missing article');
  return {raw, html};
}

const modal = byId('modal');
const body = byId('m-body');
const toast = byId('toast');
let hideTimer;
function notice(message, ok) {
  (modal.open ? modal : document.body).append(toast);
  byId('toast-t').textContent = message;
  toast.querySelector('.dot').textContent = ok ? '✓' : '!';
  toast.classList.add('show');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}
async function copyText(text, message) {
  if (!text?.trim()) return;
  try {
    await libraryWrite(text);
    notice(message || t('已复制', 'Copied', 'コピーしました'), true);
  } catch {
    // A selectable copy also works in restrictive browsers and local files.
    const box = document.createElement('dialog');
    box.className = 'manual';
    const label = t('无法访问剪贴板，请手动复制', 'Clipboard unavailable. Copy the selected text manually.', '選択したテキストを手動でコピーしてください。');
    add(box, 'p', label);
    const field = add(box, 'textarea', text);
    field.readOnly = true;
    field.setAttribute('aria-label', label);
    add(box, 'button', t('关闭', 'Close', '閉じる'), 'sbtn').onclick = () => box.remove();
    box.onclose = () => box.remove();
    document.body.append(box);
    if (box.showModal) box.showModal(); else box.open = true;
    field.focus();
    field.select();
  }
}
async function quickCopy(item, button) {
  const g = libraryCopy(item.path);
  button.disabled = true;
  try {
    if (g) await copyText(g.prompt, g.vars.length ? t('已复制模板，请替换 {{变量}}', 'Template copied. Replace {{variables}}.', 'コピーしました。{{変数}} を置き換えてください。') : '');
    else await copyText((await article(item.path)).raw, t('已复制全文', 'Full source copied', '全文をコピーしました'));
  } catch {
    notice(t('加载失败，请点击标题打开独立页', 'Could not load. Open the title for the full page.', '読み込めません。タイトルから本文を開いてください。'), false);
  } finally {
    button.disabled = false;
  }
}

let reading = 0;
const fill = byId('filled');
const promptButton = byId('m-copy-prompt');
const negativeButton = byId('m-negative');
const allButton = byId('m-copy-all');
async function preview(item, lang = locale) {
  const token = ++reading;
  const archive = item.cat.includes('archive');
  const original = item.original || item.path.replace(/\.zh\.md$/, '.md');
  const jp = japaneseSources.get(original);
  const path = archive ? item.path : lang === 'ja' ? jp :
    lang === 'zh' ? original.replace(/\.md$/, '.zh.md') : original;
  const g = libraryCopy(path);
  byId('m-title').textContent = item.title;
  byId('m-lang').hidden = archive;
  for (const b of document.querySelectorAll('[data-l]')) {
    b.hidden = b.dataset.l === 'ja' && !jp;
    b.setAttribute('aria-pressed', String(lang === b.dataset.l));
    b.onclick = () => preview(item, b.dataset.l);
  }
  byId('m-raw').href = 'https://github.com/jnMetaCode/ai-shortfilm-prompts/blob/main/' + path;
  byId('example').hidden = !g;
  negativeButton.hidden = !g?.negative;
  promptButton.hidden = !g;
  if (g) {
    byId('use-current').href = editor(g.id, lang);
    fill.closest('label').hidden = !g.vars.length;
    fill.checked = !!g.vars.length;
    const examples = new Map(g.vars.map(v => [v.name, v.example]));
    fill.onchange = () => {
      const text = fill.checked ? g.prompt.replace(/{{([^{}]+)}}/g, (match, key) => examples.get(key) || match) : g.prompt;
      byId('sample-text').textContent = text;
      promptButton.textContent = fill.checked ? t('复制示例', 'Copy example', '作例をコピー') : g.vars.length ? t('复制模板', 'Copy template', 'ひな形をコピー') : t('复制提示词', 'Copy prompt', '本文をコピー');
      promptButton.onclick = () => copyText(text);
    };
    fill.onchange();
    negativeButton.onclick = () => copyText(g.negative);
  }
  allButton.disabled = true;
  allButton.onclick = null;
  body.textContent = t('加载中…', 'Loading…', '読み込み中…');
  body.lang = archive ? 'zh' : lang;
  if (!modal.open) {
    if (modal.showModal) modal.showModal(); else modal.open = true;
    byId('m-close').focus();
  }
  modal.scrollTop = 0;
  try {
    const {raw, html} = await article(path);
    if (token !== reading || !modal.open) return;
    // Resolve the build-time HTML against its standalone page in p/ or ja/.
    body.innerHTML = html;
    const base = new URL(pagePath(path), document.baseURI);
    for (const a of body.querySelectorAll('a[href]')) {
      const url = new URL(a.getAttribute('href'), base);
      if (['http:', 'https:', 'mailto:', base.protocol].includes(url.protocol)) a.href = url;
      else a.removeAttribute('href');
    }
    for (const pre of body.querySelectorAll('pre')) {
      const copy = document.createElement('button');
      copy.textContent = t('复制代码段', 'Copy block', 'この部分をコピー');
      copy.className = 'block-copy';
      copy.onclick = () => copyText(pre.textContent);
      pre.after(copy);
    }
    allButton.onclick = () => copyText(raw);
    allButton.disabled = false;
  } catch {
    if (token !== reading) return;
    body.textContent = t('暂时无法读取全文。', 'The full text is unavailable. ', '本文を読み込めませんでした。');
    add(body, 'a', t('打开独立页 ↗', 'Read on its own page ↗', '別ページで読む ↗')).href = pagePath(path);
  }
}
byId('m-close').onclick = () => {
  if (modal.close) modal.close(); else modal.open = false;
};
modal.onclick = e => { if (e.target === modal) byId('m-close').click(); };

// Genre line drawings shared with the offline edition.
const icons = {
  "pet-lifetime-narrative": "M4 9a1.5 2 0 1 0 .1 0M9 4a1.5 2 0 1 0 .1 0M15 4a1.5 2 0 1 0 .1 0M20 9a1.5 2 0 1 0 .1 0M7 15q5-8 10 0c5 7-3 5-5 4s-11 3-5-4Z",
  "family-recipe-farewell": "M12 7Q8 4 2 5v14q5-1 10 2 5-3 10-2V5q-6-1-10 2v14M5 10l4 1m-4 3 4 1",
  "elderly-cat-companion": "M4 11V4l5 3q3-1 6 0l5-3v7c4 13-20 13-16 0Zm4 1v1m8-1v1m-5 2h2m-1 0v2",
  "animal-vlog": "M2 5h14v14H2zM16 10l6-4v12l-6-4M6 9h2",
  "food-asmr": "M2 12h20q-1 8-10 8T2 12ZM7 9Q5 7 7 4m5 5q-2-3 0-6m5 6q-2-2 0-5",
  "product-commercial": "m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7 5l9 5",
  "car-commercial": "m3 11 3-6h12l3 6v7H3Zm0 0h18M6 15h2m8 0h2M5 18v2m14-2v2",
  "cyberpunk-city": "M2 21h20M4 21V10h5v11M9 16V5l7-3v19m0-9h5v9M12 8h1m-1 4h1m-1 4h1",
  "sci-fi-space": "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM4 14C-8 28 33 4 20 9M19 3v3m-1-1h3",
  "micro-drama": "M5 2h14v20H5zM10 8v7l5-3.5ZM11 19h2",
  "movie-trailer": "M2 4h20v16H2Zm4 0v16M18 4v16M2 9h4m12 0h4M2 15h4m12 0h4M10 9v6l5-3Z",
  "music-video": "M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  "dance": "M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM3 4q10 11 18 0M12 9l-2 5 8 3 3-3M10 14l-6 7",
  "sports-slowmo": "M4 9h5m-8 4h5m-2 4h4M22 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 12l3-3",
  "fashion-film": "m2 7 6-4q4 6 8 0l6 4-2 5-3-1v10H7V11l-3 1Z",
  "travel-vlog": "m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17",
  "drone-fpv": "M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 6l14 12M5 18 19 6",
  "nature-timelapse": "M2 18h20M5 21h14M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2M21 7l-2 2",
  "anime-to-real": "m10 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM19 2v6m-3-3h6",
  "claymation": "M3 13Q3 6 12 4c9-2 13 14 3 16S2 18 3 13ZM8 11v1m7-1v1m-5 3q2 2 4 0",
  "found-footage-horror": "M2 12Q12-4 22 12 12 28 2 12Zm14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z"
};
const groups = {
  edit: [t('题材模板', 'Genre templates', 'ジャンル別の作例'), 'M4 5h16v14H4zm0 4h16M4 15h16'],
  tools: [t('分镜与运镜工具', 'Shot & camera tools', '絵コンテと撮影の手引き'), 'M3 7h18M3 17h18M9 4v6m6 4v6'],
  method: [t('方法、案例与 Skill', 'Guides, cases & Skill', 'ガイド・事例・Skill'), 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
  archive: [t('Mx-Shell 原始存档', 'Mx-Shell archive', 'Mx-Shell 原文資料'), 'M3 4h18v5H3zm2 5v11h14V9m-9 5h4']
};
const cards = ITEMS.map((item, i) => {
  const g = libraryCopy(item.path);
  const group = g ? 'edit' : item.cat[0] === 'template' ? 'tools' : item.cat[0];
  const card = document.createElement('article');
  card.className = 'card';
  const head = add(card, 'div', '', 'card-head');
  const icon = icons[g?.id] || groups[group][1];
  head.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="' + icon + '"/></svg>';
  if (ja && group === 'archive') add(head, 'span', '原文は中国語');
  if (item.feat) add(head, 'span', t('精选', 'Featured', 'おすすめ'));
  add(add(card, 'h4', ''), 'a', item.title).href = pagePath(item.path);
  if (item.en) add(card, 'small', item.en).lang = 'en';
  add(card, 'p', item.desc);
  const actions = add(card, 'div', '', 'actions');
  const view = add(actions, 'button', t('预览', 'Preview', 'プレビュー'), 'act view');
  view.onclick = () => preview(item);
  const label = !g ? t('复制全文', 'Copy all', '全文をコピー') : g.vars.length ? t('复制模板', 'Copy template', 'ひな形をコピー') : t('复制提示词', 'Copy prompt', '本文をコピー');
  const copy = add(actions, 'button', label, 'act copy');
  copy.dataset.i = i;
  copy.onclick = () => quickCopy(item, copy);
  if (g) add(actions, 'a', t('套用 →', 'Use →', '編集 →'), 'apply').href = editor(g.id, locale);
  for (const action of actions.children) action.setAttribute('aria-label', action.textContent + ' · ' + item.title);
  const terms = [item.title, item.en, item.desc, item.path, groups[group][0], g?.label].join(' ').normalize('NFKC').toLowerCase();
  return {card, group, terms, cats: ['all', group, ...item.cat]};
});

const query = byId('q');
const board = byId('board');
let active = 'all';
const filters = {
  all: t('全部', 'All', 'すべて'), template: t('模板库', 'Templates', 'テンプレート'), edit: t('可套用', 'Editable', '編集可能'), emotion: t('情感叙事', 'Family', '家族'),
  viral: t('热门与带货', 'Trending', '話題・広告'), tools: t('分镜工具', 'Tools', '撮影技法'),
  method: t('方法与案例', 'Guides', 'ガイド'), archive: t('原始存档', 'Archive', '原文資料')
};
for (const [key, label] of Object.entries(filters)) {
  const button = add(byId('side-nav'), 'button', label);
  button.dataset.filter = key;
  add(button, 'span', cards.filter(c => c.cats.includes(key)).length);
  button.onclick = () => {
    active = key;
    render();
    byId('lib').scrollIntoView?.();
  };
}
function render() {
  const words = query.value.normalize('NFKC').trim().toLowerCase().split(/\s+/);
  const matches = cards.filter(c => c.cats.includes(active) && words.every(w => c.terms.includes(w)));
  byId('count').textContent = matches.length;
  for (const b of byId('side-nav').children) b.setAttribute('aria-pressed', String(b.dataset.filter === active));
  board.replaceChildren();
  if (!matches.length) {
    const empty = add(board, 'p', t('没找到匹配的内容。', 'No matches. ', '該当する項目がありません。'), 'empty');
    add(empty, 'button', t('清空搜索和筛选', 'Clear search and filters', '検索と絞り込みを解除')).onclick = () => {
      query.value = '';
      active = 'all';
      render();
      query.focus();
    };
  }
  for (const [key, [name]] of Object.entries(groups)) {
    const found = matches.filter(c => c.group === key);
    if (!found.length) continue;
    const section = add(board, 'section', '', key);
    const title = add(section, 'h3', name);
    add(title, 'span', found.length);
    add(title, 'small', key === 'archive' ? t('© Mx-Shell · 仅供学习', '© Mx-Shell · Study only', '© Mx-Shell · 学習用に限る') : 'MIT');
    const grid = add(section, 'div', '', 'grid');
    for (const item of found) grid.append(item.card);
  }
}
// A starting path should still work after a previous search returned no results.
byId('browse').onclick = () => {
  active = 'edit';
  query.value = '';
  render();
};
document.querySelector('.routes a[href="#lib"]').onclick = () => {
  active = 'all';
  query.value = '';
  render();
};
query.oninput = render;
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('dialog[open]') && e.target !== query) {
    e.preventDefault();
    query.focus();
  }
});
render();

// The account images remain ordinary links if dialogs are unavailable.
const qrDialog = document.querySelector('.qr-lightbox');
if (qrDialog?.showModal) {
  for (const link of document.querySelectorAll('.qr-zoom')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const caption = byId(link.getAttribute('aria-describedby'));
      const title = caption.querySelector('b').textContent;
      const account = caption.querySelector('span').textContent;
      byId('qr-title').textContent = title;
      byId('qr-account').textContent = account;
      const image = qrDialog.querySelector('img');
      image.alt = title + ' · ' + account;
      image.src = link.href;
      qrDialog.querySelector('a').href = link.href;
      qrDialog.showModal();
    });
  }
  qrDialog.addEventListener('click', e => {
    if (e.target === qrDialog) qrDialog.close();
  });
}
