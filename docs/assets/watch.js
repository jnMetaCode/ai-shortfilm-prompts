const labels = {
  'zh-CN': ['原文已复制', '已选中，请手动复制'],
  en: ['Copied', 'Selected for manual copying'],
  ja: ['コピーしました', '選択した本文を手動でコピーしてください']
}[document.documentElement.lang];

for (const section of document.querySelectorAll('section')) {
  const video = section.querySelector('video');
  const buttons = [...section.querySelectorAll('[data-at]')];
  const mark = active => buttons.forEach(button => {
    button.setAttribute('aria-current', button === active ? 'true' : 'false');
  });
  let target;
  function seek() {
    video.pause();
    video.currentTime = target;
    if (matchMedia('(max-width:780px)').matches) video.scrollIntoView({block: 'center'});
  }
  for (const button of buttons) {
    button.disabled = false;
    button.onclick = () => {
      target = Number(button.dataset.at);
      if (video.readyState) seek();
      else {
        video.addEventListener('loadedmetadata', seek, {once: true});
        video.load();
      }
    };
  }
  video.ontimeupdate = () => mark(buttons.filter(b => Number(b.dataset.at) <= video.currentTime).pop());
  video.onerror = () => buttons.forEach(button => button.disabled = true);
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
