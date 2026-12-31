// Capture the entry link before the template editor adds its default genre to the URL.
window.shortfilmEntry = new URLSearchParams(location.search);
function createWorkspace({t,download,name,genres,box,group,row,title,journal,switchGenre,board,screenplay,review,output}) {
  const el=studioNode, button=studioButton, get=id=>document.getElementById(id);
  const prompt=document.querySelector('.builder,.workspace');
  const home=document.createElement('div');
  home.id='desk-home';
  const tabs=document.createElement('div');
  tabs.id='desk-tabs';
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label',t('工作区','Workspaces','作業エリア'));
  box.after(tabs,home);
  const genre=el(group,'select','','desk-genre');
  genre.setAttribute('aria-label',t('当前题材','Active genre','ジャンル'));
  for (const g of genres) genre.add(new Option(g.label,g.id));
  genre.onchange=()=>switchGenre(genres.find(g=>g.id===genre.value));
  group.prepend(genre,title,journal.controls);
  group.after(journal.auto);
  const panels={
    home:[home,document.querySelector('main > header'),get('install')],
    screenplay:[get('screenplay')],cast:[get('storyboard')],storyboard:[get('storyboard')],
    prompt:[prompt,document.querySelector('.why')],review:[get('review')],versions:[get('versions')]
  };
  const names={
    home:t('项目首页','Project','プロジェクト'),
    screenplay:t('剧本','Script','脚本'),
    cast:t('角色与场景','Cast & places','人物・場所'),
    storyboard:t('故事板','Storyboard','絵コンテ'),
    prompt:t('提示词','Prompt','プロンプト'),
    review:t('试片','Review','試写'),
    versions:t('版本对比','Compare','比較')
  };
  const controls={};
  for (const [id,name] of Object.entries(names)) {
    controls[id]=button(tabs,name,()=>visit(id),'desk-'+id+'-tab');
  }
  // The same board backs the registry and timeline. Never clone its form or media.
  if (window.ResizeObserver) new ResizeObserver(()=>{
    document.body.style.setProperty('--desk-height',tabs.offsetHeight+'px');
  }).observe(tabs);
  const all=new Set(Object.values(panels).flat().filter(Boolean));
  function visit(id,scroll=true) {
    if (!Object.hasOwn(panels,id)) return;
    const selected=panels[id];
    if (document.body.dataset.desk!==id) {
      board.pause();
      document.dispatchEvent(new Event("desk-leave"));
      for (const v of document.querySelectorAll('#review video,#versions video')) if (!v.paused) v.pause();
    }
    document.body.dataset.desk=id;
    for (const panel of all) {
      panel.classList.toggle('desk-off',!selected.includes(panel));
      if (selected.includes(panel) && panel.tagName==='DETAILS') panel.open=true;
    }
    for (const [key,control] of Object.entries(controls)) control.setAttribute('aria-pressed',String(key===id));
    const active=controls[id];
    if (tabs.scrollWidth>tabs.clientWidth) tabs.scrollLeft=active.offsetLeft-(tabs.clientWidth-active.offsetWidth)/2;
    if (scroll) {
      if (location.protocol!=='file:') history.replaceState(null,'','#'+id);
      controls[id].focus({preventScroll:true});
      if (matchMedia('(max-width:820px)').matches) tabs.scrollIntoView?.({block:'start'});
      else if (box.getBoundingClientRect().top<0) box.scrollIntoView?.({block:'start'});
    }
  }
  document.addEventListener('desk-view',e=>visit(e.detail));
  window.addEventListener('hashchange',()=>visit(location.hash.slice(1)==='install'?'home':location.hash.slice(1),false));
  const starts=el(home,'section','','desk-starts');
  function startPath(id,title,detail,open) {
    const item=button(starts,'',open,'start-'+id);
    el(item,'strong',title+' →');
    el(item,'span',detail);
  }
  startPath('idea',t('我只有一个创意','I have an idea','アイデアから'),
    t('用一句话起草三镜','Draft three shots from one line','一文から3カットを下書き'),()=>{
      visit('screenplay');
      get('script-idea').open=true;
      get('idea-action').focus();
    });
  startPath('script',t('我已经有剧本','I have a script','脚本から'),
    t('粘贴剧本，按动作拆镜','Paste scenes and split actions','脚本を貼り付けて分割'),()=>{
      visit('screenplay');
      get('script-idea').open=false;
      get('script-source').focus();
    });
  startPath('template',t('我想直接套用模板','Use a template','テンプレートから'),
    t('选择题材，填写提示词','Choose a genre and fill the prompt','ジャンルを選び入力'),()=>visit('prompt'));
  button(prompt,t('拆分到故事板 →','Send to storyboard →','絵コンテに分割 →'),()=>{
    if (board.importPlan()) visit('storyboard');
  },'prompt-to-board');
  const progress=el(home,'section','','desk-progress');
  const heading=el(progress,'h1');
  const stats=el(progress,'p','','desk-stats');
  const line=el(progress,'div');
  const meter=el(line,'progress','','desk-meter');
  meter.max=5;
  meter.setAttribute('aria-label',t('创作进度','Project progress','制作の進捗'));
  const tally=el(line,'span');
  const steps=[
    ['screenplay',t('写下剧本','Write the script','脚本を書く')],
    ['cast',t('登记人物和场景','Name a subject and location','人物と場所を登録する')],
    ['storyboard',t('填写每镜动作和时长','Set every action and duration','各カットの動作と秒数を決める')],
    ['prompt',t('补齐提示词','Complete the prompt','入力文を仕上げる')],
    ['review',t('记录试片结果','Record a review observation','試写の結果を記録する')]
  ].map(([id,text])=>button(progress,text,()=>visit(id)));
  const checks=button(progress,'',board.showChecks,'desk-checks');
  const storage=el(home,'section','','desk-files');
  el(storage,'h3',t('本机草稿','Local drafts','端末の下書き'));
  storage.append(row,get('project-help'),journal.panel);
  el(storage,'h3',t('导入与导出','Import & export','読み込み・書き出し'));
  const transfers=el(storage,'div');
  for (const id of ['import-project','export-project','export-no-images','export-text','project-file']) transfers.append(get(id));
  storage.append(get('archive-help'));
  const updateJobs=board.jobs.dashboard(home);
  const updateCosts=board.ledger.dashboard(home);
  const work=el(home,'section','','desk-work');
  const workTitle=el(work,'h3');
  const practiceInfo=el(work,'p','','work-practice');
  const workTools=el(work,'div');
  const filter=el(workTools,'select','','work-filter');
  filter.setAttribute('aria-label',t('筛选镜头','Filter shots','カットを絞り込む'));
  const filters={
    todo:t('待处理','To do','要確認'),revise:t('需修改或复核','Revise or recheck','修正・再確認'),
    pending:t('待验收','Pending inspection','確認待ち'),unpicked:t('未选用','No selection','未採用'),
    pass:t('已通过','Passed','合格'),all:t('全部','All','すべて')
  };
  const options=Object.entries(filters).map(([id,text])=>{
    const option=el(filter,'option',text);
    option.value=id;
    return option;
  });
  const exportList=(key,suffix)=>download(name()+'-'+suffix,board.delivery()[key](),'txt','text/plain;charset=utf-8');
  const pendingFile=button(workTools,t('导出待处理清单','Export to-do list','要確認一覧を出力'),()=>exportList('reworkText','rework'),'work-export');
  const selectedFile=button(workTools,t('导出选用提示词','Export selected prompts','採用版を出力'),()=>exportList('selectedText','selected'),'selected-export');
  el(work,'p',t('点镜号回到对应版本。清单包含全部待处理镜头，选用提示词保留当时的原文和验收状态。',
    'Open a shot to inspect its take. The list includes all outstanding shots. Selected prompts retain the original text and review status.',
    'カットから採用版を確認できます。一覧は未完了の全件、採用版は保存時の入力文と判定を出力します。'));
  const workList=el(work,'div','','work-list');
  let workGenre;
  function showWork(rows) {
    const todo=rows.filter(r=>!r.passed).length;
    const picked=rows.filter(r=>r.pick).length;
    practiceInfo.textContent=rows.some(r=>r.pick?.context===shotTakes.exerciseLabel(t)) ? shotTakes.exerciseLabel(t) : '';
    practiceInfo.hidden=!practiceInfo.textContent;
    workTitle.textContent=t('逐镜验收','Shot review','カット別の確認')+' · '+filters.todo+' '+todo+' / '+rows.length;
    pendingFile.disabled=!todo;
    selectedFile.disabled=!picked;
    const match=(row,id)=>id==='all' || (id==='todo'?!row.passed:row.group===id);
    for (const option of options) option.textContent=filters[option.value]+' · '+rows.filter(r=>match(r,option.value)).length;
    workList.replaceChildren();
    for (const r of rows.filter(r=>match(r,filter.value))) {
      const item=button(workList,'',()=>board.openWork(r.i),'work-shot-'+r.number);
      item.dataset.group=r.group;
      el(item,'strong',r.number+(r.pick?' · V'+r.pick.id:'')+'　'+(r.action.slice(0,72) || '…'));
      el(item,'span',r.reason);
    }
    if (!workList.children.length) el(workList,'p',todo?t('此筛选下没有镜头。','No matching shots.','該当するカットはありません。'):
      t('已全部通过。','All shots passed.','全カット合格です。'));
  }
  filter.onchange=()=>showWork(board.delivery().rows);
  const samples=el(home,'section','','desk-samples');
  const assets=document.documentElement.lang==='zh-CN'?'./assets/':'../assets/';
  function example(link,poster,text) {
    const a=el(samples,'a');
    a.href=link;
    a.target='_blank';
    a.rel='noopener';
    const img=el(a,'img');
    img.alt='';
    img.src=assets+'demo/'+poster+'.jpg';
    el(a,'span',text+' ↗');
  }
  example('?g=micro-drama&demo=script#screenplay','micro-drama-1750',t('练习 · 从短剧剧本拆镜','Exercise · Script to shots','練習 · 脚本からカットへ'));
  example('?g=product-commercial&demo=director#storyboard','product-commercial-1250',t('预演 · 腕表广告与字幕','Preview · Watch ad & captions','プレビュー · 腕時計の広告と字幕'));
  example('?g=micro-drama&demo=preflight','micro-drama-2750',t('练习 · 找出站台短剧的六处问题','Exercise · Six checks at the station','練習 · 駅の場面で6つの問題を確認'));
  example('watch.html#problems','awakening-3500',t('按问题找样片 · 练习验收','Find issues and review clips','問題を探して試写を確認'));
  function update(id) {
    genre.value=id;
    const b=board.read();
    const shots=b?.shots || [];
    updateJobs();
    const records=updateCosts();
    const reviewed=shots.some(s=>s.takes?.length) || records.length?board.delivery().rows:[];
    updateQuality(records,reviewed);
    const secs=b ? board.ranges().at(-1)?.[1] : 0;
    const notes=review.read()?.notes.filter(n=>n.result.trim() && Number.isFinite(n.at) && n.at>=0).length || 0;
    heading.textContent=title.value.trim() || genre.selectedOptions[0].text;
    stats.textContent=[shots.length+t(' 镜',' shots',' カット'),secs+' s',notes+t(' 条试片记录',' observations',' 件の試写メモ')].join('   /   ');
    work.hidden=!shots.some(s=>s.takes?.length);
    if (workGenre!==id || work.hidden) filter.value='todo';
    workGenre=id;
    if (!work.hidden) {
      const rows=reviewed;
      showWork(rows);
      stats.textContent+='   /   '+t('选用且验收通过 ','Selected and passed ','採用・確認済み ')+rows.filter(r=>r.passed).length+' / '+shots.length;
    }
    checks.hidden=!b;
    if (station) get('station-intro').hidden=!b || b.cast[0]!==t('阿宁','Ning','寧') || id!=='micro-drama';
    const count=board.checkCount();
    checks.dataset.done=String(!count);
    checks.textContent=t('生成前检查','Preflight','生成前チェック')+' · '+
      (count ? count+t(' 项待核对',' to check',' 件を確認') : t('未发现文字问题','No text issues found','記述上の問題なし'));
    const filled=text=>text.trim();
    const ready=[screenplay.read()?.text.trim(),b?.cast.some(filled) && b.places.some(filled),
      shots.length && shots.every(s=>s.action.trim()) && board.valid(b),
      shots.some(s=>s.source) ? shots.every((s,i)=>s.action.trim() && !/\{\{[^{}]+\}\}/.test(board.prompt(i))) :
        get('copy') ? !get('copy').disabled : output()[0].trim() && !get('prompt-check').textContent,notes];
    steps[3].onclick=()=>visit(shots.some(s=>s.source)?'storyboard':'prompt');
    meter.value=ready.filter(Boolean).length;
    tally.textContent=meter.value+' / '+meter.max;
    steps.forEach((step,i)=>{
      step.dataset.done=String(Boolean(ready[i]));
      step.setAttribute('aria-label',step.textContent+' · '+(ready[i]?t('已完成','Done','完了'):t('待完成','To do','未完了')));
    });
  }
  const route=location.hash.slice(1);
  const query=window.shortfilmEntry;
  const practice=query.get('demo')==='inspection' && query.get('g')==='product-commercial';
  if (practice) home.prepend(work);
  const updateQuality=board.quality.dashboard(home,{name,download,practice:practice && query.get('recap')==='demo'});
  if (route==='home' && query.get('demo')==='watch') home.prepend(get('desk-jobs'));
  const station=query.get('demo')==='preflight' && query.get('g')==='micro-drama';
  if (station) {
    home.prepend(progress);
    const intro=el(progress,'p',t('站台练习 · 第 02 镜故意留下六处问题。点生成前检查，逐条定位并修正。请以角色档案、上一镜结尾和原对白为准。',
      'Station exercise · Shot 02 contains six intentional issues. Open Preflight and use the profile, previous ending and dialogue to resolve them.',
      '駅の練習 · カット 02 には意図的な問題が6件あります。生成前チェックを開き、人物設定・前のカットの終わり・台詞に合わせましょう。'));
    intro.id='station-intro';
    progress.insertBefore(intro,checks);
  }
  const start=practice || station?'home':query.get('start')==='idea' || ['script','episodes'].includes(query.get('demo'))?'screenplay':query.has('demo')?'storyboard':query.has('g')?'prompt':'home';
  const initial=practice && !route && query.get('recommend')==='demo'?'storyboard':route;
  visit(Object.hasOwn(panels,initial)?initial:initial==='install'?'home':start,false);
  if (document.body.dataset.desk==='home' && !route && location.protocol!=='file:') history.replaceState(null,'','#home');
  return {visit,update};
}
