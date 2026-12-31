// Per-genre undo stacks and per-page recovery slots. Named drafts are never written here.
function createDeskState({t,lang,genres,parse,encode,restoreEntry,recover,mediaRevision,current}) {
  const el=studioNode, button=studioButton;
  const prefix='shortfilm-recovery:1:'+lang+':';
  const preference='shortfilm-autosave:'+lang;
  const stacks=new Map();
  let enabled=true,available=true;
  try { enabled=localStorage.getItem(preference)!=='off'; }
  catch { available=false; enabled=false; }
  const controls=document.createElement('div');
  controls.id='desk-history';
  const undo=button(controls,t('↶ 撤销','↶ Undo','↶ 元に戻す'),()=>move(-1),'desk-undo');
  const redo=button(controls,t('↷ 重做','↷ Redo','↷ やり直す'),()=>move(1),'desk-redo');
  const auto=document.createElement('div');
  auto.id='desk-auto';
  const label=el(auto,'label');
  const toggle=el(label,'input','','auto-toggle');
  toggle.type='checkbox';
  toggle.checked=enabled;
  toggle.disabled=!available;
  el(label,'span',t('本机自动保存','Local autosave','端末に自動保存'));
  const status=el(auto,'span','','auto-status');
  status.setAttribute('role','status');
  const panel=document.createElement('div');
  panel.id='desk-recovery';
  const heading=el(panel,'h3',t('恢复副本','Recovery copies','復元用コピー'));
  const count=el(heading,'span');
  const row=el(panel,'div');
  const list=el(row,'select','','recovery-list');
  list.setAttribute('aria-label',heading.textContent);
  const note=el(panel,'p');
  const hint=t('停笔约 1 秒后保存到此浏览器。仅在本机保留，含缩略图，不含视频。恢复后请另存为草稿。',
    'Autosave keeps a browser copy after a one-second pause. Includes thumbnails, excludes video. Save a draft after recovery.',
    '約1秒後にブラウザへ保存します。縮小画像を含み、動画は含みません。復元後は下書きとして保存してください。');
  const unavailable=t('存储不可用，请导出 JSON。','Storage unavailable. Export JSON.','保存領域が使えません。JSONで書き出してください。');
  const failed=t('自动保存失败，请检查输入与容量并导出备份。','Autosave failed. Check fields and storage, then export a backup.','自動保存できません。入力と容量を確認し、書き出してください。');
  const none=t('暂无恢复副本','No recovery copies','復元用コピーはありません');
  let records=[];
  function selected() { return records.find(r=>r.key===list.value); }
  function verified(record) {
    try {
      if (record && localStorage.getItem(record.key)===record.raw) return true;
    } catch {}
    refresh();
    note.textContent=t('副本已变化，请重新选择。','Copy changed. Select again.','コピーが変更されました。選び直してください。');
    return false;
  }
  const load=button(row,t('恢复','Recover','復元'),()=>{
    const r=selected();
    if (verified(r)) recover(r.project);
  },'recover-project');
  const remove=button(row,t('移除','Remove','削除'),()=>{
    const r=selected();
    if (!r || !confirm(t('删除此恢复副本？','Delete this recovery copy?', 'この復元用コピーを削除しますか？')+' '+r.label) || !verified(r)) return;
    try {
      localStorage.removeItem(r.key);
      for (const state of stacks.values()) if (state.slot===r.key) {
        state.saved=null;
        state.written=null;
      }
      refresh(); update();
    } catch {note.textContent=unavailable;}
  },'remove-recovery');
  function refresh() {
    const previous=list.value;
    records=[];
    try {
      for (const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))) {
        const raw=localStorage.getItem(key);
        try {
          const {time,project}=JSON.parse(raw);
          const genre=genres.find(g=>g.id===project.genre);
          if (!Number.isFinite(time) || !genre || project.lang!==lang || typeof project.name!=='string') continue;
          records.push({key,raw,time,project:JSON.stringify(project),label:project.name+' · '+genre.label+' · '+new Date(time).toLocaleString(lang)});
        } catch { /* Isolate malformed entries. Never load or rewrite them. */ }
      }
    } catch { note.textContent=unavailable; }
    records.sort((a,b)=>b.time-a.time);
    list.replaceChildren(...records.map(r=>new Option(r.label,r.key)));
    if (!records.length) list.add(new Option(none,''));
    if (records.some(r=>r.key===previous)) list.value=previous;
    count.textContent=String(records.length);
    list.disabled=load.disabled=remove.disabled=!records.length;
    note.textContent=available ? hint : unavailable;
  }
  function update() {
    const state=stacks.get(current());
    undo.disabled=!state?.past.length;
    redo.disabled=!state?.future.length;
    status.classList.toggle('failed',!!(enabled && state?.failed));
    status.textContent=!available ? unavailable : !enabled ? t('已关闭','Off','オフ') :
      state?.failed ? failed : state?.timer ? t('等待保存…','Pending…','保存待ち…') :
      state?.saved ? t('已保存副本 ','Copy saved ','コピー保存済み ')+new Date(state.saved).toLocaleTimeString(lang) :
      t('就绪','Ready','待機中');
  }
  function write(state) {
    clearTimeout(state.timer);
    state.timer=null;
    if (!enabled || !state.dirty) return;
    try {
      const raw=encode(state.genre,state.last.value);
      const {p}=parse(raw);
      const time=Date.now();
      const next=JSON.stringify({time,project:p});
      if (localStorage.getItem(state.slot)!==state.written) throw Error();
      localStorage.setItem(state.slot,next);
      state.written=next;
      state.saved=time;
      state.failed=false;
      refresh();
    } catch {state.failed=true;}
    update();
  }
  function cancel(state,drop) {
    clearTimeout(state.timer);
    state.timer=null;
    state.failed=false;
    if (drop && state.written) {
      try {
        if (localStorage.getItem(state.slot)===state.written) localStorage.removeItem(state.slot);
        state.written=null;
        state.saved=null;
        refresh();
      } catch { state.failed=true; }
    }
  }
  function schedule(state) {
    cancel(state,!state.dirty);
    if (state.dirty && enabled) state.timer=setTimeout(()=>write(state),1000);
  }
  function reset(genre,value,index,dirty=false) {
    const prior=stacks.get(genre);
    if (prior) cancel(prior,false);
    const token=window.crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2);
    const state={genre,slot:prefix+genre+':'+token,written:null,last:{value,index,clipRevision:mediaRevision()},past:[],future:[],dirty};
    stacks.set(genre,state);
    // A recovered copy already exists. Start a new slot on the next edit.
    update();
  }
  function push(stack,entry) {
    stack.push(entry);
    // Bound snapshots even when a project has many thumbnails.
    let size=0;
    for (let i=stack.length-1;i>=0;i--) {
      size+=stack[i].value.length;
      if (size>4*1024*1024 || stack.length-i>40) { stack.splice(0,i+1); break; }
    }
  }
  function observe(genre,value,index,dirty,input) {
    const state=stacks.get(genre);
    if (!state) return reset(genre,value,index,dirty);
    if (state.last.value!==value) {
      const now=Date.now();
      if (!input || input!==state.input || now-state.when>750) push(state.past,state.last);
      state.future=[];
      state.last={value,index,clipRevision:mediaRevision()};
      state.when=now;
      state.input=input;
      state.dirty=dirty;
      schedule(state);
    } else if (dirty!==state.dirty) {
      state.dirty=dirty;
      schedule(state);
    }
    update();
  }
  function saved(genre,value,index) {
    const state=stacks.get(genre);
    state.last={value,index,clipRevision:mediaRevision()};
    state.input=null;
    state.dirty=false;
    cancel(state,true);
    update();
  }
  function move(direction) {
    const state=stacks.get(current());
    const source=direction<0 ? state.past : state.future;
    if (!source.length) return;
    push(direction<0 ? state.future : state.past,state.last);
    state.input=null;
    state.last=source.pop();
    state.dirty=restoreEntry(state.last);
    schedule(state);
    update();
  }
  document.addEventListener('keydown',event=>{
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing || event.defaultPrevented) return;
    if (event.target.closest?.('textarea,input,select,[contenteditable]')) return;
    const key=event.key.toLowerCase();
    if (key!=='z' && key!=='y') return;
    event.preventDefault();
    move(event.shiftKey || key==='y' ? 1 : -1);
  });
  function enable(value) {
    enabled=value;
    toggle.checked=value;
    for (const state of stacks.values()) schedule(state);
    update();
  }
  toggle.onchange=()=>{
    enable(toggle.checked);
    try {localStorage.setItem(preference,enabled?'on':'off');}
    catch {note.textContent=unavailable;}
  };
  function flush() {
    for (const state of stacks.values()) if (state.timer) write(state);
  }
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) flush();});
  window.addEventListener('storage',event=>{
    if (event.key===preference) enable(event.newValue!=='off');
    if (!event.key || event.key.startsWith(prefix)) {
      for (const state of stacks.values()) {
        if ((!event.key || event.key===state.slot) && event.newValue!==state.written) {
          state.saved=state.written=null;
          cancel(state,false);
        }
      }
      refresh(); update();
    }
  });
  refresh();
  function select(index) {
    const state=stacks.get(current());
    state.last.index=index;
    state.input=null;
  }
  return {controls,auto,panel,observe,saved,reset,select};
}
