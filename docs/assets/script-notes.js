// Heuristic editing notes. Keep the declared cast separate from inferred speakers.
function scriptNotes(panel,{t,focusLine,text,name,download}) {
  const el=studioNode,button=studioButton;
  const title=t('剧本诊断','Script notes','脚本チェック');
  const labels={pace:t('节奏','Pacing','テンポ'),repeat:t('重复动作','Repeated action','動作の重複'),
    speech:t('对白时长','Speech duration','台詞の長さ'),cast:t('人物出场','Cast entrances','人物の登場')};
  const root=el(panel,'details','','script-notes');
  const head=el(root,'summary');
  const intro=t('仅作排练参考。少于 1 秒或超过 10 秒的镜头、同场重复动作和人物变化会提示。对白粗估按每秒 5 个中日文字或 2.5 个英文单词，旁白计时，音效除外。',
    'Rehearsal guide only. Flags shots under 1 s or over 10 s, repeated actions and cast changes within a scene. Speech estimate uses 5 CJK characters or 2.5 English words per second. Includes narration, excludes effects.',
    '稽古の目安です。1秒未満と10秒超のカット、同一場面の動作の重複と人物変更を確認。毎秒5文字または英単語2.5語で概算し、ナレーションを含め効果音を除きます。');
  el(root,'p',intro);
  const bar=el(root,'div');
  bar.className='studio-tools';
  const filter=el(bar,'select','','script-note-filter');
  filter.setAttribute('aria-label',title);
  const save=button(bar,t('导出诊断','Export notes','確認結果を保存'),()=>{
    download(name()+'-notes',[head.textContent,intro,...notes.map(n=>n.text)].join('\n'),'txt','text/plain;charset=utf-8');
  },'script-note-export');
  const list=el(root,'div','','script-findings');
  const nav=el(panel,'div','','script-find');
  text.parentElement.parentElement.before(nav);
  nav.className='studio-tools';
  const term=el(nav,'input','','script-query');
  term.type='search';
  term.placeholder=t('查找集名、镜号或台词','Find title, shot or dialogue','話名・番号・台詞を検索');
  term.setAttribute('aria-label',term.placeholder);
  const result=el(nav,'output','','script-match');
  result.setAttribute('aria-live','polite');
  const back=button(nav,t('上一处','Previous','前へ'),()=>go(-1),'script-prev');
  const forward=button(nav,t('下一处','Next','次へ'),()=>go(1),'script-next-match');
  let hits=[],at=-1,notes=[];
  function search() {
    const q=term.value.trim().toLowerCase();
    hits=q?text.value.split('\n').flatMap((line,i)=>line.toLowerCase().includes(q)?[i]:[]):[];
    at=-1;
    back.disabled=forward.disabled=!hits.length;
    result.textContent=q?'0 / '+hits.length:'';
  }
  function go(step) {
    if (!hits.length) return;
    at=at<0?(step===1?0:hits.length-1):(at+step+hits.length)%hits.length;
    result.textContent=(at+1)+' / '+hits.length;
    focusLine(hits[at]);
  }
  term.oninput=search;
  term.onkeydown=e=>{if (e.key==='Enter' && !e.isComposing) {e.preventDefault();go(e.shiftKey?-1:1);}};
  function show() {
    list.replaceChildren();
    for (const n of notes) if (!filter.value || filter.value===n.code)
      button(list,n.text+' ↗',()=>focusLine(n.line));
  }
  filter.onchange=show;
  function render(beats) {
    search();
    notes=[];
    root.hidden=!beats.length;
    const prior=new Map();
    let ticks=0;
    for (const [i,b] of beats.entries()) {
      const add=(code,line,detail)=>notes.push({code,line,text:'L'+(line+1)+' ['+b.id+'] · '+labels[code]+' · '+detail});
      const prev=beats[i-1];
      ticks+=Math.round(+b.seconds*10);
      if (+b.seconds<1 || +b.seconds>10) add('pace',b.line,b.seconds+' s · '+b.action.slice(0,80));
      const key=b.action.normalize('NFKC').toLowerCase().replace(/[\s.!?。！？]+$/u,'');
      if (b.jump) prior.clear();
      // A standalone dialogue creates a synthetic "speaks" action.
      if (key && b.voices[0]?.line!==b.line) {
        if (prior.has(key)) add('repeat',b.line,'['+prior.get(key)+'] ↔ '+b.action.slice(0,80));
        prior.set(key,b.id);
      }
      if (prev && !b.jump && b.rosterLine>=0 && b.rosterLine!==prev.rosterLine && prev.rosterLine>=0) {
        const changes=[...b.roster.filter(v=>!prev.roster.includes(v)).map(v=>'＋'+v),
          ...prev.roster.filter(v=>!b.roster.includes(v)).map(v=>'−'+v)];
        if (changes.length) add('cast',b.rosterLine,changes.join(' · '));
      }
      let tenths=0;
      for (const voice of b.voices) {
        if (!voice.narration && b.rosterLine>=0 && !b.roster.includes(voice.name))
          add('cast',voice.line,voice.name+' · '+t('说话人未列在 @ 中','Speaker missing from @ list','話者が @ に未登録'));
        const units=voice.words.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]|[\p{Script=Latin}\p{N}]+(?:['’][\p{Script=Latin}]+)*/gu) || [];
        for (const u of units) tenths+=/^[\p{Script=Latin}\p{N}]/u.test(u)?4:2;
      }
      if (tenths>Math.round(+b.seconds*10)) add('speech',b.voices[0].line,'≈ '+tenths/10+' s > '+b.seconds+' s');
    }
    head.textContent=title+' · '+notes.length+' · '+ticks/10+' s';
    const selected=filter.value;
    filter.replaceChildren(new Option(t('全部','All','すべて')+' · '+notes.length,''));
    for (const [key,value] of Object.entries(labels)) {
      const count=notes.filter(n=>n.code===key).length;
      if (count) filter.add(new Option(value+' · '+count,key));
    }
    if ([...filter.options].some(o=>o.value===selected)) filter.value=selected;
    filter.disabled=save.disabled=!notes.length;
    show();
  }
  return {render};
}
