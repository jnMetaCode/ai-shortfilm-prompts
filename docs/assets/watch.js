const labels = {
  'zh-CN': ['原文已复制', '已选中，请手动复制'],
  en: ['Copied', 'Selected for manual copying'],
  ja: ['コピーしました', '選択した本文を手動でコピーしてください']
}[document.documentElement.lang];

const clips = document.querySelector('.chapters');
function syncLanguageLinks() {
  // A language change should keep the same film, including the A/B example.
  const hash = [...clips.children].find(link => link.hash === location.hash)?.hash || '';
  for (const link of document.querySelectorAll('nav a[lang]')) link.hash = hash;
}
syncLanguageLinks();
window.addEventListener('hashchange', syncLanguageLinks);

for (const section of document.querySelectorAll('section')) {
  const video = section.querySelector('video');
  const buttons = [...section.querySelectorAll('[data-at]')];
  const tools = section.querySelector('.frame-tools');
  const hint = tools.querySelector('.frame-hint');
  const note = tools.querySelector('.frame-note');
  const shortcuts = buttons.map(button => {
    const item = button.closest('li').querySelector('b');
    const shortcut = document.createElement('button');
    shortcut.textContent = button.textContent;
    shortcut.setAttribute('aria-pressed', 'false');
    shortcut.setAttribute('aria-label', button.textContent + ' · ' + item.textContent);
    tools.querySelector('.frame-times').append(shortcut);
    return shortcut;
  });
  tools.hidden = false;
  let current, pending, loading = false, prepared = false;
  function mark(active) {
    if (current === active) return;
    current = active;
    buttons.forEach((button, i) => {
      const selected = String(button === active);
      button.setAttribute('aria-current', selected);
      shortcuts[i].setAttribute('aria-pressed', selected);
    });
    hint.hidden = !!active;
    note.hidden = !active;
    if (!active) return;
    const row = active.closest('li');
    note.querySelector('b').textContent = row.querySelector('b').textContent;
    note.querySelector('p').textContent = row.querySelector('p').textContent;
  }
  function seek() {
    if (!pending || loading || (video.readyState === 1 && !video.seekable.length)) return;
    const active = pending;
    pending = null;
    video.pause();
    video.currentTime = Number(active.dataset.at);
    mark(active);
  }
  video.addEventListener('loadedmetadata', seek);
  video.addEventListener('loadeddata', seek);
  function select(button, fromList) {
    if (fromList && matchMedia('(max-width:780px)').matches) {
      video.scrollIntoView({block:'start'});
      shortcuts[buttons.indexOf(button)].focus({preventScroll:true});
    }
    if (video.error) return;
    const waiting = !!pending;
    pending = button;
    if (loading) return;
    if (!prepared && /^https?:$/.test(location.protocol)) {
      loading = true;
      video.pause();
      tools.setAttribute('aria-busy', 'true');
      loadDemoSource(video.src, src => {
        prepared = true;
        loading = false;
        tools.removeAttribute('aria-busy');
        video.preload = 'auto';
        video.src = src;
        video.load();
      });
    } else if (video.readyState) seek();
    else if (!waiting) {
      video.preload = 'auto';
      video.load();
    }
  }
  buttons.forEach((button, i) => {
    button.disabled = false;
    button.onclick = () => select(button, true);
    shortcuts[i].onclick = () => select(button, false);
  });
  video.ontimeupdate = () => {
    if (pending || video.error || video.seeking) return;
    // Match the millisecond precision of the stills. Chromium can report
    // 4.099999 immediately after a seek to the 4.10 s cue.
    const time = Math.round(video.currentTime * 1000);
    mark(buttons.filter(b => Math.round(Number(b.dataset.at) * 1000) <= time).pop());
  };
  video.onerror = () => {
    pending = null;
    tools.hidden = true;
    buttons.forEach(button => button.disabled = true);
  };
  video.onplay = () => {
    for (const other of document.querySelectorAll('video')) if (other !== video) other.pause();
  };
  const copy = section.querySelector('.copy');
  copy.hidden = false;
  copy.onclick = async () => {
    const source = section.querySelector('pre');
    try {
      await navigator.clipboard.writeText(source.textContent);
      copy.nextElementSibling.textContent = labels[0];
    } catch {
      window.getSelection().selectAllChildren(source);
      copy.nextElementSibling.textContent = labels[1];
    }
  };
}

const store = document.getElementById('store-controls');
if (store) {
  const videos = [...document.querySelectorAll('#store video')];
  const translate = (zh,en,ja) => ({'zh-CN':zh,en,ja})[document.documentElement.lang];
  pairTransport(store, videos, translate);
  // Keep the A/B pair off the network until it is near the viewport.
  function preparePair() {
    for (const clip of videos) loadDemoSource(clip.getAttribute('src'), src => {
      clip.preload = 'metadata';
      clip.src = src;
    });
  }
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      near.disconnect();
      preparePair();
    }, {rootMargin:'480px'});
    near.observe(document.getElementById('store'));
  } else preparePair();
  for (const clip of videos) clip.onplay = () => {
    for (const other of document.querySelectorAll('section video')) if (!other.paused) other.pause();
  };
}

const topics=document.getElementById('topics');
topics.hidden=false;
for (const toggle of topics.querySelectorAll('button')) {
  toggle.onclick=()=>{
    for (const option of topics.children) option.setAttribute('aria-pressed',String(option===toggle));
    for (const card of document.querySelectorAll('[data-issue]'))
      card.hidden=toggle.dataset.topic!=='all' && card.dataset.issue!==toggle.dataset.topic;
  };
}
for (const link of document.querySelectorAll('[data-seek]')) {
  link.onclick=event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const cue=document.getElementById(link.hash.slice(1))?.querySelector('[data-at="'+link.dataset.seek+'"]');
    if (cue && !cue.disabled) cue.click();
  };
}

// Use separate evidence for the public clips and the logged local retry.
const exercise=document.getElementById('store-exercise');
if (exercise) {
  const t=(zh,en,ja)=>({'zh-CN':zh,en,ja})[document.documentElement.lang];
  const el=studioNode;
  exercise.hidden=false;
  el(exercise,'h3',t('先看结尾，再核对重试记录','Check the endings and the retry log','結末と再試行記録を確認'));
  const answers=[
    t('没有看到老人','Older man missing','老人が映らない'),
    t('没有看到店员','Clerk missing','店員が映らない'),
    t('两人都在画中','Both visible','二人とも映る')
  ];
  const cases=[
    ['A · 5–7 s',t('看玻璃外侧，老人没有出现。','Look outside the window. The older man is missing.','窓の外に老人が映っていません。'),0],
    ['B · 9–13 s',t('两人同框，杯身字样还需核对。','Both appear. Check the lettering on the cup separately.','二人とも映っています。カップの文字は別途確認してください。'),2],
    [t('本地第三镜重试 · 仅有文字记录','Local retry · written log only','第3カット再試行 · 記録のみ'),
      t('这次只见老人。B 使用了另一个模型，不能证明这次改词有效。',
        'Only the older man appeared. B used a different model and cannot validate the retry.',
        '老人だけが映りました。B は別モデルのため、この変更の効果は判定できません。'),1]
  ];
  const fields=cases.map(([name,explanation,correct],i)=>{
    const row=el(exercise,'div');
    const field=el(el(row,'label',name),'select','','store-answer-'+i);
    el(field,'option',t('选择观察结果','Choose an observation','観察結果を選ぶ')).value='';
    answers.forEach((text,k)=>{el(field,'option',text).value=k;});
    const response=el(row,'p');
    field.onchange=()=>{response.textContent='';score.textContent='';};
    return {field,response,correct,explanation};
  });
  studioButton(exercise,t('对照记录','Check answers','記録と照合'),()=>{
    let count=0;
    for (const {field,response,correct,explanation} of fields) {
      const right=field.value===String(correct);
      if (right) count++;
      response.textContent=!field.value?t('请选择。','Select an answer.','選んでください。'):
        (right?'✓ ':t('再核对 · ','Check again · ','再確認 · '))+explanation;
    }
    score.textContent=count+' / '+fields.length;
  },'store-check');
  const score=el(exercise,'span','','store-score');
  score.setAttribute('role','status');
  const copy=document.getElementById('store-copy');
  copy.hidden=false;
  copy.onclick=async()=>{
    const prompt=copy.previousElementSibling;
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      copy.nextElementSibling.textContent=labels[0];
    } catch {
      window.getSelection().selectAllChildren(prompt);
      copy.nextElementSibling.textContent=labels[1];
    }
  };
}
