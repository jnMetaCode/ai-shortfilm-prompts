// Series checkpoints never restore the open editor. Its unmerged edits have their own journal.
function seriesHistory(panel,{t,lang,label,item,check,commit,rate}) {
  const el=studioNode,button=studioButton;
  const prefix='shortfilm-series:1:'+lang+':';
  const toggle=document.getElementById('auto-toggle');
  const files=document.getElementById('desk-files');
  const store=el(files,'section','','series-recovery');
  const title=t('本机系列副本','Local series copies','シリーズの復元用コピー');
  el(store,'h3',title);
  const row=el(store,'div');
  const list=el(row,'select','','series-copies');
  list.setAttribute('aria-label',title);
  const message=el(store,'p','','series-recovery-status');
  const status=el(panel,'p','','series-storage');
  for (const node of [message,status]) node.setAttribute('role','status');
  const history=el(panel,'details','','series-history');
  const heading=el(history,'summary');
  const changes=el(history,'div','','series-diff');
  const offline=t('无本机存储，请下载分集 ZIP。','Storage unavailable. Download the episodes ZIP.','端末に保存できません。ZIPを保存してください。');
  const failed=t('系列未保存。请检查浏览器容量，下载 ZIP 备份。','Series not saved. Check browser storage and download a backup.','保存失敗。空き容量を確認し、ZIPを保存してください。');
  const conflict=t('副本已在别处更改，未覆盖。请下载 ZIP。','Copy changed elsewhere. Download a ZIP.','別画面で変更されたため上書きしません。ZIPを保存してください。');
  const question=t('仅替换系列列表，保留当前编辑区。继续？','Replace only the series list and keep the editor unchanged?','編集中の内容を保ち、一覧のみを置き換えますか？');
  const bad=t('副本已变化或损坏，当前列表已保留。','The copy changed or is invalid. Current list kept.','コピーが変更されたか無効です。現在の一覧を保持しました。');
  const fresh=()=>({key:prefix+shotTakes.newLink(),written:null});
  let slot,latest,previous,copies=[];
  const stamp=time=>new Date(time).toLocaleString(lang);
  const selected=()=>copies.find(c=>c.key===list.value);
  const restore=button(row,t('恢复系列','Recover series','シリーズ復元'),()=>{
    try {
      const record=selected();
      if (!record || record.written!==localStorage.getItem(record.key)) throw Error();
      const data=JSON.parse(record.written);
      const unpack=part=>{
        const source=part?.sameMaster?data.master:part?.master;
        if (source!==undefined && (!source || typeof source.text!=='string' || typeof source.numbered!=='string')) throw Error();
        if (!part || !Array.isArray(part.projects) || !Number.isSafeInteger(part.time) ||
            !Number.isFinite(new Date(part.time).getTime()) || typeof part.rate!=='string' || part.rate.length>120) throw Error();
        const batch=check(part.projects.map(i=>{
          if (!Number.isInteger(i)) throw Error();
          return item(data.pool[i]);
        }));
        if (batch[0].m.key!==data.key || batch[0].m.series!==data.name) throw Error();
        return {batch,source,time:part.time,rate:part.rate};
      };
      const current=unpack(data.latest),prior=data.previous && unpack(data.previous);
      if (prior) sameSeries(current,prior);
      if (!confirm(question+' '+data.name)) return;
      commit(current.batch,current.source,{current,prior,record});
      panel.scrollIntoView?.({block:'start'});
      message.textContent=t('系列列表已恢复。','Series list recovered.','一覧を復元しました。');
    } catch {message.textContent=bad;}
  },'series-restore');
  const remove=button(row,t('移除副本','Remove copy','コピー削除'),()=>{
    const record=selected();
    if (!record || !confirm(t('移除此系列的本机副本和上一版？','Remove this local copy and its previous version?','この端末のコピーと前版を削除しますか？'))) return;
    try {
      if (record.written!==localStorage.getItem(record.key)) throw Error();
      localStorage.removeItem(record.key);
      if (slot?.key===record.key) {
        slot=fresh();
        status.textContent=t('副本已移除。下次汇入会新建副本。','Removed. The next merge creates a new copy.','削除しました。次の反映時に新規保存します。');
      }
      refresh();
    } catch {message.textContent=bad;}
  },'series-remove');
  function refresh(prefer=list.value) {
    copies=[];
    let broken=0;
    message.textContent='';
    try {
      for (const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))) {
        try {
          const written=localStorage.getItem(key),v=JSON.parse(written);
          if (!v || typeof v.name!=='string' || !Array.isArray(v.pool) || !Number.isFinite(v.latest?.time)) throw Error();
          copies.push({key,written,name:v.name,time:v.latest.time});
        } catch {broken++;}
      }
    } catch {message.textContent=offline;}
    if (broken) message.textContent=bad;
    copies.sort((a,b)=>b.time-a.time);
    list.replaceChildren();
    for (const c of copies) list.add(new Option(c.name+' · '+stamp(c.time),c.key));
    if (copies.some(c=>c.key===prefer)) list.value=prefer;
    store.hidden=!copies.length && !broken;
    list.disabled=restore.disabled=remove.disabled=!copies.length;
  }
  function sameSeries(a,b) {
    const x=a.batch[0],y=b.batch[0];
    if (x.m.key!==y.m.key || x.m.series!==y.m.series || x.m.total!==y.m.total || x.p.genre!==y.p.genre) throw Error();
  }
  function save() {
    if (!latest) return;
    latest.rate=rate.value;
    if (!toggle.checked) {
      status.textContent=toggle.disabled?offline:t('本机自动保存已关闭，请下载 ZIP。','Autosave off. Download a ZIP.','自動保存はオフです。ZIPを保存してください。');
      return;
    }
    try {
      if (localStorage.getItem(slot.key)!==slot.written) {status.textContent=conflict;return;}
      const pool=[],ids=new Map();
      const pack=version=>version && ({time:version.time,rate:version.rate,
        ...(version.source===latest.source?{sameMaster:true}:{master:version.source}),
        projects:version.batch.map(({raw})=>{
        if (!ids.has(raw)) {ids.set(raw,pool.length);pool.push(raw);}
        return ids.get(raw);
      })});
      const m=latest.batch[0].m;
      const value=JSON.stringify({key:m.key,name:m.series,latest:pack(latest),previous:pack(previous),master:latest.source,pool});
      localStorage.setItem(slot.key,value);
      slot.written=value;
      status.textContent=t('系列已保存到本机','Series saved locally','シリーズを端末に保存')+' · '+stamp(Date.now());
      refresh(slot.key);
    } catch {status.textContent=failed;}
  }
  function compare() {
    history.hidden=!previous;
    changes.replaceChildren();
    if (!previous) return;
    const before=new Map(previous.batch.map(x=>[x.m.index,x]));
    const after=new Map(latest.batch.map(x=>[x.m.index,x]));
    const short=v=>String(v??'').replace(/\s+/g,' ').trim().slice(0,140) || '—';
    const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
    let count=0;
    for (const i of [...new Set([...before.keys(),...after.keys()])].sort((a,b)=>a-b)) {
      const x=before.get(i),y=after.get(i);
      if (x?.raw===y?.raw) continue;
      count++;
      const entry=el(changes,'div');
      el(entry,'b',label(i)+' · '+(y||x).m.title);
      const note=text=>el(entry,'p',text);
      if (!x || !y) {note(x?t('已移出','Removed','除外'):t('新增','Added','追加'));continue;}
      const a=x.p.storyboard,b=y.p.storyboard;
      const diff=(field,old,next)=>{if (old!==next) note(field+' · '+short(old)+' → '+short(next));};
      const old=x.p.screenplay?.text?.split('\n')||[],next=y.p.screenplay?.text?.split('\n')||[];
      let start=0;
      while (start<old.length && old[start]===next[start]) start++;
      if (start<Math.max(old.length,next.length)) diff(t('剧本首处变化','First script change','脚本の最初の差分')+' L'+(start+1),old[start],next[start]);
      const fields={appearance:t('外貌','Appearance','外見'),wardrobe:t('服装','Wardrobe','衣装'),props:t('道具','Props','小道具')};
      for (let j=0;j<Math.max(a.cast.length,b.cast.length);j++) {
        diff('P'+(j+1),a.cast[j],b.cast[j]);
        for (const k of Object.keys(fields)) diff((b.cast[j]||a.cast[j])+' · '+fields[k],a.profiles?.[j]?.[k],b.profiles?.[j]?.[k]);
      }
      const shots=board=>new Map(board.shots.map((s,j)=>[s.source?'['+s.source.id+']':'#'+(j+1),{s,j}]));
      const left=shots(a),right=shots(b);
      for (const id of new Set([...left.keys(),...right.keys()])) {
        const prev=left.get(id),now=right.get(id);
        if (!changed(prev,now)) continue;
        diff(id+' · '+t('镜序','Order','順番'),prev && prev.j+1,now && now.j+1);
        const keys={action:t('动作','Action','動作'),seconds:t('秒','Seconds','秒'),camera:t('运镜','Camera','カメラ'),sound:t('声音','Sound','音声'),start:t('入镜','Start','開始'),end:t('出镜','End','終了')};
        for (const [k,name] of Object.entries(keys)) diff(id+' · '+name,prev?.s[k],now?.s[k]);
        const other=Object.keys({...prev?.s,...now?.s}).filter(k=>!Object.hasOwn(keys,k) && k!=='source' && changed(prev?.s[k],now?.s[k]));
        const descriptions={cues:t('字幕','Captions','字幕'),captionSource:t('字幕来源','Caption source','字幕の元'),
          transition:t('转场','Transition','切り替え'),jump:t('跳切','Jump cut','ジャンプカット'),cast:t('人物','Cast','人物'),
          place:t('场景','Location','場所'),lighting:t('光线','Lighting','光'),propState:t('道具','Props','小道具'),daytime:t('时间','Time','時間'),
          takes:t('试片','Takes','試写'),job:t('任务','Task','タスク'),failures:t('失败记录','Failures','失敗履歴'),
          firstFrame:t('首帧','Opening frame','開始画像'),lastFrame:t('尾帧','Closing frame','終了画像')};
        if (other.length) note(id+' · '+[...new Set(other.map(k=>Object.hasOwn(descriptions,k)?descriptions[k]:t('其他记录','Other records','その他')))].join(', '));
      }
      diff(t('验收通过','Passed','合格'),x.stats.passed,y.stats.passed);
      if (!entry.querySelector('p')) note(t('项目设置或其他记录变化','Project settings or other records changed','作品設定などの変更'));
    }
    heading.textContent=t('上一版对照','Compare previous version','前版との比較')+' · '+stamp(previous.time)+' · '+count+t(' 集有变化',' changed episodes',' 話変更');
  }
  el(history,'p',t('仅切换整组快照。未汇入的编辑仍在编辑区，继续前请打开需要的版本。',
    'Switches the snapshot list only. Unmerged work stays in the editor. Open the desired snapshot to continue.',
    '一覧のみ切り替えます。未反映の編集はそのままです。続けるには目的の版を開いてください。'));
  button(history,t('切换到上一版','Switch to previous version','前版に切り替え'),()=>{
    if (!previous || !confirm(question)) return;
    commit(previous.batch,previous.source,{current:previous,prior:latest,record:slot,swap:true});
  },'series-rollback');
  history.hidden=true;
  function record(batch,source,state) {
    if (state) {
      latest=state.current;previous=state.prior;slot=state.record;
      rate.value=latest.rate;
      rate.dispatchEvent(new Event('input'));
      if (state.swap) save();
      else status.textContent=t('已恢复系列快照','Series restored','復元済み')+' · '+stamp(latest.time);
    } else {
      const current={batch,source,time:Date.now(),rate:rate.value};
      if (!latest || latest.batch[0].m.key!==batch[0].m.key) {
        slot=fresh();previous=null;
      } else {
        sameSeries(current,latest);
        if (batch.length!==latest.batch.length || batch.some((v,i)=>v.raw!==latest.batch[i].raw)) previous=latest;
      }
      latest=current;
      save();
    }
    compare();
  }
  rate.addEventListener('change',save);
  toggle.addEventListener('change',save);
  window.addEventListener('pagehide',()=>{if (latest && latest.rate!==rate.value) save();});
  window.addEventListener('storage',e=>{
    if (!e.key || e.key.startsWith(prefix)) {
      refresh();
      if (slot && (!e.key || e.key===slot.key) && slot.written!==e.newValue) status.textContent=conflict;
    }
  });
  refresh();
  return {record};
}
