// A script is plain text. IDs are stamped into the source on first application, so a
// later edit can match a shot even after the board has been cut in a different order.
function scriptModel(t) {
  const fields=['seconds','action','sound','camera','start','end','jump','lighting','daytime','propState','cast','place'];
  const duration=v=>typeof v==='string' && /^\d{1,3}(\.\d)?$/.test(v) && +v>0 && +v<=600;
  const idPattern=/^\[([A-Za-z0-9_-]{1,24})\]\s*/;
  const limit=t('镜头、人物或场景最多各 64 项。','Limit of 64 shots, subjects or locations.','カット・人物・場所は各64件までです。');
  const timing=t('时长需为 0.1 至 600 秒，最多一位小数。','Use 0.1–600 seconds with at most one decimal.','秒数は0.1〜600、小数第1位までです。');
  const validLinks=shots=>{
    const ids=new Set();
    for (const {source} of shots) {
      if (source===undefined) continue;
      if (!source || typeof source.id!=='string' || !/^[A-Za-z0-9_-]{1,24}$/.test(source.id) ||
          ids.has(source.id) || !source.base) return false;
      const b=source.base;
      if (!duration(b.seconds) || !fields.every(key=>{
        if (key==='cast') return Array.isArray(b.cast) && b.cast.length<=64 && b.cast.every(v=>typeof v==='string');
        return typeof b[key]===(key==='jump'?'boolean':'string');
      })) return false;
      ids.add(source.id);
    }
    return true;
  };
  function parse(text,seconds,board,multi=false) {
    if (!duration(seconds)) throw Error(timing);
    const lines=text.split('\n'), beats=[], used=new Set(), reserved=new Set();
    for (const s of board?.shots || []) if (s.source) reserved.add(s.source.id);
    for (const line of lines) {
      const tag=line.trim().match(idPattern);
      if (tag) reserved.add(tag[1]);
    }
    let place='',daytime='',lighting='',people=[],current=null,scene=0,n=1;
    let chapter='',chapterLine=-1,rosterLine=-1;
    const empty=t('分集标题后需有镜头。','Each episode heading needs a shot.','各話の見出しにカットが必要です。');
    const number=i=>String(i).padStart(2,'0');
    const split=line=>line.split(/[|｜]/).map(x=>x.trim());
    const fail=(i,msg)=>{throw Error(t('第 '+(i+1)+' 行','Line '+(i+1),(i+1)+'行目')+' · '+msg);};
    for (const [i,raw] of lines.entries()) {
      let line=raw.trim();
      if (!line) continue;
      line=line.replace(/^(?:场景|場面|場所|シーン|scene)\s*[:：]/i,'#')
        .replace(/^(?:人物|角色|登場人物|cast|characters)\s*[:：]/i,'@')
        .replace(/^(?:音效|効果音|sfx|sound)\s*[:：]/i,'>');

      if (/^##(?:\s|$)/.test(line)) {
        if (!multi) fail(i,t('请使用分集导出。','Use episode export.','分割出力を使用してください。'));
        if (chapterLine>=0 && (!beats.length || beats.at(-1).line<chapterLine)) fail(chapterLine,empty);
        chapter=line.slice(2).trim();
        if (!chapter || chapter.length>80) fail(i,t('集名需为 1–80 个字符。','Use 1–80 characters for the episode title.','話名は1〜80字で入力してください。'));
        chapterLine=i;
        current=null;
        continue;
      }
      if (line.startsWith('#')) {
        const items=split(line.slice(1));
        if (!items[0] || items.length>3) fail(i,t('# 场景 | 时间 | 光线','# Location | Time | Light','# 場所 | 時間 | 光'));
        [place,daytime='',lighting='']=items;
        people=[]; rosterLine=-1; current=null; scene++;
        continue;
      }
      if (line.startsWith('@')) {
        rosterLine=i;
        people=[...new Set(line.slice(1).split(/[,，、]/).map(x=>x.trim()).filter(Boolean))];
        current=null;
        continue;
      }
      const tag=line.match(idPattern);
      if (tag) line=line.slice(tag[0].length);
      const speech=line.match(/^([^\d:：|｜>][^:：|｜]{0,39})[:：]\s*(.+)$/);
      const voiceOnly=speech && /^(?:旁白|ナレーション|narrator|v\.?o\.?)$/i.test(speech[1].trim());
      const voice=speech && {name:speech[1].trim(),words:speech[2],narration:!!voiceOnly,line:i};
      if (!tag && current && (speech || line.startsWith('>'))) {
        if (speech && !voiceOnly && !current.cast.includes(speech[1].trim())) current.cast.push(speech[1].trim());
        if (voice) current.voices.push(voice);
        current.lastLine=i;
        current.sound+=(current.sound?'\n':'')+(speech?line:line.slice(1).trim());
        continue;
      }
      const items=split(line);
      let length=seconds;
      if (items.length>1 && /^[+-]?[.\d]+\s*(s|秒)?$/i.test(items[0])) {
        length=items.shift().replace(/\s*(s|秒)$/i,'');
        if (!duration(length)) fail(i,timing);
      }
      if (!items[0] || items.length>4 || line.startsWith('>')) fail(i,t('请检查动作行和分隔符。','Check the action and separators.','動作と区切りを確認してください。'));
      if (!multi && beats.length>=64) throw Error(limit);
      let id=tag?.[1];
      if (!id) {
        do { id=(board?.episode?'E'+board.episode.index:'')+'S'+number(n++); } while (reserved.has(id));
        lines[i]='['+id+'] '+raw.trim();
      }
      if (used.has(id)) fail(i,t('重复镜号 ','Duplicate ID ','番号の重複 ')+id);
      used.add(id);
      const prev=beats.at(-1);
      const jump=!!prev && prev.scene!==scene;
      const [action,camera='',end='',propState='']=items;
      const inherited=!prev && board?.episode?.first===id ? board.episode.opening : '';
      current={id,line:i,lastLine:i,scene,chapter,chapterLine,roster:people,rosterLine,voices:voice?[voice]:[],cast:[...people],place,daytime,lighting,jump,
        seconds:length,start:prev && !jump ? prev.end : inherited,end,propState,camera,action,sound:''};
      if (speech) {
        const speaker=speech[1].trim();
        if (!voiceOnly && !current.cast.includes(speaker)) current.cast.push(speaker);
        current.action=t(speaker+'开口说话',speaker+' speaks',speaker+'が話す');
        current.sound=line;
      }
      beats.push(current);
    }
    if (chapterLine>=0 && (!beats.length || beats.at(-1).line<chapterLine)) fail(chapterLine,empty);
    const manyPeople=new Set(beats.flatMap(b=>b.cast)).size>64;
    if (!multi && manyPeople) throw Error(limit);
    return {text:lines.join('\n'),beats,separate:beats.length>64 || chapterLine>=0 || manyPeople};
  }
  // Compare each board value with its last imported value. Copy on write keeps a
  // failed import from partially changing references, images or order.
  function merge(original,beats,overwrite) {
    const b=original ? JSON.parse(JSON.stringify(original)) : {cast:[],places:[],shots:[],look:''};
    const linked=new Map(b.shots.filter(s=>s.source).map(s=>[s.source.id,s]));
    const added=[],kept=[];
    function register(key,name) {
      const existing=b[key].indexOf(name);
      if (existing>=0) return existing;
      if (b[key].length>=64) throw Error(limit);
      b[key].push(name);
      b[key+'Images']?.push(null);
      if (key==='cast') b.profiles?.push(null);
      return b[key].length-1;
    }
    let previous;
    for (const [i,beat] of beats.entries()) {
      const old=linked.get(beat.id);
      const shot=old || {};
      const base={};
      let hasEdits=false;
      for (const key of fields) {
        const current=old && (key==='place' ? b.places[old.place] :
          key==='cast' ? old.cast.map(id=>b.cast[id]) : old[key] ?? '');
        const equal=v=>JSON.stringify(v)===JSON.stringify(current);
        if (old && !overwrite && !equal(old.source.base[key]) && !equal(beat[key])) {
          base[key]=old.source.base[key];
          hasEdits=true;
          continue;
        }
        base[key]=beat[key];
        if (old && equal(beat[key])) continue;
        if (old && key==='place' && b.placesImages?.[old.place]) shotTakes.invalidate(shot,false);
        if (old && key==='cast' && old.cast.some(id=>b.castImages?.[id])) shotTakes.invalidate(shot,true);
        shot[key]=key==='place' ? register('places',beat.place) :
          key==='cast' ? beat.cast.map(name=>register('cast',name)) : beat[key];
      }
      if (hasEdits) kept.push(beat.id);
      shot.source={id:beat.id,base};
      if (!old) {
        if (b.shots.length>=64) throw Error(limit);
        const next=beats.slice(i+1).map(v=>linked.get(v.id)).find(Boolean);
        const at=previous ? b.shots.indexOf(previous)+1 : next ? b.shots.indexOf(next) : b.shots.length;
        b.shots.splice(at,0,shot);
        added.push(beat.id);
      }
      previous=shot;
    }
    if (!b.cast.length) b.cast.push('');
    return {board:b,added,kept,other:b.shots.length-beats.length};
  }
  return {parse,merge,validLinks};
}

function attachScreenplay({t,board,changed,download,name,genre,fits,exportEpisodes}) {
  const model=scriptModel(t);
  const panel=document.getElementById('screenplay');
  const el=studioNode,button=studioButton;
  const title=t('剧本与分镜拆解','Script to shots','脚本から絵コンテへ');
  const summary=el(panel,'summary',title);
  const count=el(summary,'span');
  const idea=el(panel,'details','','script-idea');
  el(idea,'summary',t('从一个创意开始','Start with an idea','アイデアから始める'));
  el(idea,'p',t('本机按建立、动作、收尾起草 9 秒练习。可继续改写，再同步到故事板。',
    'Draft a 9-second opening, action and ending locally. Edit the script before syncing.',
    '導入、動き、余韻の9秒の下書きを端末で作成。編集してから同期できます。'));
  const seed=studioField(idea,t('一句话动作','One action','一つの動作'),'',()=>{},'idea-action');
  seed.placeholder=t('阿宁从旧书里抽出一张车票','Lin pulls a ticket from an old book','リンが古本から切符を取り出す');
  const row=el(idea,'div');
  row.className='shot-fields';
  const person=studioField(row,t('主体','Subject','被写体'),'',()=>{},'idea-subject');
  const place=studioField(row,t('地点','Location','場所'),'',()=>{},'idea-place');
  const seedData=()=>[seed.value,person.value,place.value];
  const draft=()=>({text:text.value,seconds:seconds.value,...(seedData().some(Boolean)?{idea:seedData()}:{})});
  button(idea,t('起草三镜剧本','Draft three shots','3カットを作成'),()=>{
    const clean=s=>s.trim().replace(/[｜|]/g,' · ');
    const [action,who,where]=seedData().map(clean);
    if (!action) {seed.focus();return;}
    if (text.value && !confirm(reset)) return;
    const name=who || t('{{主体}}','{{subject}}','{{被写体}}');
    const location=where || t('{{地点}}','{{location}}','{{場所}}');
    const opening=t(name+'出现在'+location+'，停顿片刻',name+' pauses at '+location,location+'で'+name+'が立ち止まる');
    const ending=t('动作结束，画面停留在'+name+'身上','Hold on '+name+' after the movement',name+'の動きが止まった後もそのまま映す');
    text.value=['# '+location,'@ '+name,
      '2s | '+opening+' | '+t('固定全景','Static wide','固定の引き')+' | '+t('动作前静止','Still before action','動作直前の静止'),
      '4s | '+action+' | '+t('中景跟随动作','Follow in medium shot','動きを追う中景')+' | '+t('动作完成','Action complete','動作完了'),
      '3s | '+ending+' | '+t('固定近景','Static close-up','固定の寄り')].join('\n');
    clearUndo();render();changed();text.focus();
  },'idea-draft');
  const tools=el(panel,'div');
  tools.className='studio-tools';
  const example=t(
    '# 旧书店 | 傍晚 | 左侧暖窗光\n@ 阿宁, 店主\n3s | 阿宁把一本旧书放在柜台上 | 固定中景 | 书平放在柜台上 | 书在柜台上\n阿宁：里面好像夹了什么。\n2s | 店主翻开封底，露出一张车票 | 手部特写 | 车票露出一角 | 书在柜台上\n> 纸页翻动\n\n# 站台 | 夜晚 | 顶灯冷光\n@ 阿宁\n4s | 阿宁握着车票，望向远处 | 缓慢推近 | 车灯映在眼里 | 右手握票\n> 远处的汽笛',
    '# Used bookshop | Dusk | Warm window light from left\n@ Lin, Bookseller\n3s | Lin sets an old book on the counter | Locked medium shot | Book flat on counter | Book on counter\nLin: Something is tucked inside.\n2s | The bookseller opens the back cover to reveal a ticket | Hands close-up | Ticket peeks out | Book on counter\n> Rustling paper\n\n# Platform | Night | Cool overhead lights\n@ Lin\n4s | Lin looks down the tracks, holding the ticket | Slow push | Light reflected in eyes | Ticket in right hand\n> Distant whistle',
    '# 古書店 | 夕方 | 左の窓から暖かい光\n@ リン、店主\n3秒 | リンが古本を台に置く | 固定の中景 | 本が台に載る | 台の上の本\nリン：何か挟まっています。\n2秒 | 店主が裏表紙を開き、切符が見える | 手元の寄り | 切符の端が見える | 台の上の本\n> 紙の音\n\n# ホーム | 夜 | 頭上の青白い光\n@ リン\n4秒 | リンが切符を持ち遠くを見る | ゆっくり寄る | 瞳に光が映る | 右手に切符\n> 遠い汽笛');
  const reset=t('替换剧本文字？故事板暂不变。','Replace the script text? The board stays unchanged.','脚本の本文を置き換えますか？ 絵コンテは変わりません。');
  button(tools,t('载入《旧车票》练习','Load The Old Ticket','「古い切符」の例'),()=>{
    if (text.value && !confirm(reset)) return;
    clearUndo(); text.value=example;
    render(); changed();
  },'script-example');
  const seconds=studioField(tools,t('默认秒数','Default seconds','標準秒数'),'4',()=>render(),'script-seconds');
  seconds.inputMode='decimal';
  button(tools,t('导出剧本','Export script','脚本を出力'),()=>{
    if (text.value) download(name()+'-script',text.value,'txt','text/plain;charset=utf-8');
  },'script-export');
  el(panel,'p',t('用 # 场景 | 时间 | 光线 开场，@ 后列出人物，用逗号分隔。每行一个动作，可写成「3s | 动作 | 运镜 | 出镜状态 | 道具状态」。下一行写「人物：对白」或「> 声音」。',
    'Start with # Location | Time | Light and @ followed by comma-separated names. One action per line. Optional format “3s | Action | Camera | Closing state | Prop state”. Follow with “Name: dialogue” or “> sound”.',
    '「# 場所 | 時間 | 光」と「@ 人物、人物」で開始。1行1動作で「3秒 | 動作 | カメラ | 終了時の状態 | 小道具」と書けます。次の行に「名前：セリフ」または「> 音」を記入します。'));
  const grid=el(panel,'div');
  grid.className='script-grid';
  const text=studioField(grid,t('剧本原文','Script','脚本'),'',()=>render(),'script-source',14);
  text.placeholder=example;
  let original;
  const split=button(tools,t('按句拆开动作段落','Split prose into beats','動作を文ごとに分ける'),()=>{
    const segmenter=typeof Intl.Segmenter==='function' && new Intl.Segmenter(document.documentElement.lang,{granularity:'sentence'});
    const next=text.value.split('\n').flatMap(line=>{
      if (!line.trim() || /^\s*[@#>\[]/.test(line) || /[:：|｜]/.test(line)) return [line];
      const parts=segmenter ? Array.from(segmenter.segment(line),v=>v.segment) : line.split(/(?<=[。！？!?])\s*|(?<=\.)\s+/);
      return parts.map(v=>v.trim()).filter(Boolean);
    }).join('\n');
    if (next===text.value) return;
    original=text.value;
    text.value=next;
    undo.hidden=false;
    split.disabled=true;
    render(); changed();
  },'script-split');
  function clearUndo(){ original=undefined; undo.hidden=true; split.disabled=false; }
  const undo=button(tools,t('撤销拆句','Undo split','分割を戻す'),()=>{
    if (original!==undefined) text.value=original;
    clearUndo(); render(); changed();
  },'script-undo');
  clearUndo();
  text.addEventListener('input',clearUndo);
  const list=el(grid,'div','','script-list');
  const notes=scriptNotes(panel,{t,focusLine,text,name,download});
  const note=el(panel,'p');
  note.textContent=t('同步时自动补上 [镜号]，请保留编号。新镜加入故事板，已有镜头保留手改字段和排序。剧本删行不会删镜。',
    'Sync adds [IDs]. Keep them to match edits. New shots are inserted. Hand edits and board order are preserved. Removing script lines never deletes shots.',
    '同期時に付く [番号] を残してください。新しいカットを追加し、手直しと並び順を保ちます。行を消してもカットは削除されません。');
  const actions=el(panel,'div');
  actions.className='studio-tools';
  const apply=button(actions,t('同步到故事板','Sync to board','絵コンテに同期'),()=>sync(false),'script-apply');
  const force=button(actions,t('用剧本覆盖同编号字段','Overwrite matching fields','同じ番号の項目を上書き'),()=>sync(true),'script-force');
  const next=button(actions,'',()=>document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'})),'script-next');
  const status=el(panel,'p','','script-status');
  const episodeExample='## '+t('旧车票','The old ticket','古い切符')+'\n'+example+
        t('\n## 车来\n3s | 阿宁抬手挡住车灯 | 近景 | 手停在眼前 | 右手握票\n> 列车进站',
          '\n## Arrival\n3s | Lin raises a hand against the headlights | Close-up | Hand shields eyes | Ticket in right hand\n> Train arriving',
          '\n## 到着\n3秒 | リンが光を手で遮る | 寄り | 手を目の前に置く | 右手に切符\n> 電車の到着音');
  const episodes=seriesPlanner.editor(panel,{t,render,exportEpisodes,draft,model,board,focusLine,
    example:()=>{
      if (text.value && !confirm(reset)) return;
      clearUndo();
      text.value=episodeExample;
      render();changed();text.focus();
    }});
  status.setAttribute('role','status');
  function focusLine(i) {
    const lines=text.value.split('\n');
    const from=lines.slice(0,i).join('\n').length+(i?1:0);
    panel.open=true;
    text.focus();
    text.setSelectionRange(from,from+lines[i].length);
    const style=getComputedStyle(text),lineHeight=parseFloat(style.lineHeight) || 24;
    // Measure wrapped lines using the editor's text width, including on narrow screens.
    if (text.clientWidth) {
      const mirror=document.createElement('div');
      for (const key of ['font','letterSpacing','whiteSpace','overflowWrap','wordBreak','tabSize','lineHeight']) mirror.style[key]=style[key];
      Object.assign(mirror.style,{position:'fixed',visibility:'hidden',top:'0',left:'0',
        width:(text.clientWidth-parseFloat(style.paddingLeft || 0)-parseFloat(style.paddingRight || 0))+'px'});
      mirror.textContent=text.value.slice(0,from)+'M';
      document.body.append(mirror);
      text.scrollTop=Math.max(0,mirror.offsetHeight-2*lineHeight);
      mirror.remove();
    }
    text.scrollIntoView?.({block:'center'});
  }
  const signature=()=>board.read()?.shots.map(s=>(s.source?.id || '')+':'+s.seconds).join('|');
  let linked;
  function render() {
    linked=signature();
    next.hidden=!board.read();
    if (!next.hidden) next.textContent=t('查看故事板','Open storyboard','絵コンテを見る')+' · '+board.read().shots.length+
      t(' 镜',' shots',' カット')+' / '+board.ranges().at(-1)[1]+' s →';
    status.textContent=count.textContent='';
    list.replaceChildren();
    apply.disabled=force.disabled=true;
    try {
      const plan=model.parse(text.value,seconds.value,board.read(),true);
      const {beats,separate}=plan;
      notes.render(beats);
      episodes.update(plan);
      if (separate) {
        count.textContent=episodes.summary();
        status.textContent=t('请在分集区导出独立项目，当前故事板会保留。','Use episode export below. The current board will be preserved.','下の分割出力を使用してください。現在の絵コンテは保持されます。');
        return;
      }
      let ticks=0;
      for (const beat of beats) {
        const row=el(list,'div');
        const start=ticks;
        ticks+=Math.round(+beat.seconds*10);
        const open=button(row,'['+beat.id+']　'+start/10+'–'+ticks/10+' s',()=>focusLine(beat.line));
        open.title=t('回到剧本行','Edit source line','元の行へ');
        const index=board.read()?.shots.findIndex(s=>s.source?.id===beat.id);
        if (index>=0) button(row,t('镜头 ','Shot ','カット ')+(index+1)+' ↗',()=>board.goTo(beat.id));
        el(row,'strong',beat.place || '—');
        el(row,'p',beat.action);
        if (beat.sound) el(row,'small',beat.sound);
      }
      if (!beats.length) return;
      apply.disabled=false;
      force.disabled=!beats.some(beat=>board.read()?.shots.some(s=>s.source?.id===beat.id));
      count.textContent=beats.length+t(' 镜',' shots','カット')+' · '+ticks/10+' s';
    } catch (error) { notes.render([]);episodes.reset();status.textContent=error.message; }
  }
  function sync(overwrite) {
    try {
      const prev=board.read();
      const plan=model.parse(text.value,seconds.value,prev);
      if (!plan.beats.length) return;
      if (overwrite && !confirm(t('剧本将覆盖同编号镜头的手改字段，保留图片与排序。继续？',
        'Overwrite manual edits on matched shots? Images and order stay in place.',
        '同じ番号の手直しを上書きしますか？ 画像と順序は残ります。'))) return;
      const result=model.merge(board.isBlank() ? null : prev,plan.beats,overwrite);
      if (!board.valid(result.board)) throw Error(board.error);
      if (!fits(result.board,{...draft(),text:plan.text})) throw Error(t('同步后项目超过 1 MB，请减少图片或拆分剧本。',
        'The result exceeds 1 MB. Reduce images or split the script.','同期後の容量が1 MBを超えます。画像を減らすか脚本を分割してください。'));
      clearUndo();
      text.value=plan.text;
      board.apply(result.board,plan.beats[0].id);
      render();
      status.textContent=t('新增 ','Added ','追加 ')+result.added.length+t(' 镜 · 保留手改 ',' · kept edits ',' · 手直しを保持 ')+
        (result.kept.join(', ') || '0')+t(' · 仅在板上 ',' · board only ',' · 絵コンテのみ ')+result.other;
      changed();
    } catch (error) { status.textContent=error.message; }
  }
  let startIdea=window.shortfilmEntry.get('start')==='idea';
  let demoPending=genre()==='micro-drama' && window.shortfilmEntry.get('demo');
  function load(data) {
    clearUndo();
    text.value=data?.text ?? (demoPending==='script'?example:demoPending==='episodes'?episodeExample:'');
    seconds.value=data?.seconds ?? '4';
    [seed,person,place].forEach((node,i)=>node.value=data?.idea?.[i] || '');
    idea.open=(startIdea || !!data?.idea) && !text.value;
    startIdea=false;
    demoPending=false;
    render();
  }
  function locate(id) {
    const i=text.value.split('\n').findIndex(line=>line.trim().startsWith('['+id+']'));
    if (i>=0) {
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'screenplay'}));
      focusLine(i);
    }
    else alert(t('剧本中已找不到该编号。','ID no longer in script.','脚本にこの番号がありません。'));
  }
  panel.hidden=false;
  panel.open=demoPending || location.hash==='#screenplay';
  return {load,locate,refresh:()=>{if (linked!==signature()) render();},read:()=>text.value || seconds.value!=='4' || seedData().some(Boolean) ? draft() : undefined,
    valid:d=>d===undefined || !!(d && (d.idea===undefined ||
      (Array.isArray(d.idea) && d.idea.length===3 && d.idea.every(v=>typeof v==='string' && !/[\r\n]/.test(v)))) &&
      typeof d.text==='string' && typeof d.seconds==='string' && !/[\r\n]/.test(d.seconds)),error:title};
}
