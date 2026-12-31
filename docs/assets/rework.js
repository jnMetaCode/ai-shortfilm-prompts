// A rework is one board edit tied to an immutable marker on an older take.
// Only the link and the actual field change travel with the local task.
window.shotRework=(()=>{
  const fields=['action','camera','start','end','sound'];
  function valid(s,r,index=-1) {
    if (r===undefined) return true;
    if (!r || Object.keys(r).length!==5 || !fields.includes(r.field) ||
        typeof r.before!=='string' || typeof r.after!=='string' || !r.after.trim() || r.before===r.after ||
        !Number.isInteger(r.marker) || r.marker<0) return false;
    const source=s.takes?.findIndex(v=>v?.id===r.from);
    // Takes are prepended. Reject self-links and cycles, including imported data.
    return source>index && !!s.takes[source].markers?.[r.marker];
  }
  function origin(s,r) {
    const v=s.takes.find(v=>v.id===r.from);
    return {v,note:v.markers[r.marker]};
  }
  function summary(t,s,r) {
    if (!r) return '';
    const {v,note}=origin(s,r);
    const name={
      action:t('动作','Action','動作'),camera:t('景别与运镜','Framing and camera','画角とカメラ'),
      start:t('入镜状态','Opening state','開始時の状態'),end:t('出镜状态','Closing state','終了時の状態'),
      sound:t('声音与对白','Audio and dialogue','音声と台詞')
    }[r.field];
    return [t('返工来源','Rework from','修正元')+' · V'+v.id+' · '+note.at.toFixed(3)+' s'+
      (v.study?t('（完整样片）',' (full sample)','（全編）'):''),
      note.result,note.revision && '→ '+note.revision,
      t('首次改稿','Initial edit','最初の修正')+' · '+name,'− '+(r.before || '—'),'+ '+r.after].filter(Boolean).join('\n');
  }
  function editor(row,{t,s,v,id,labels,stage,lessons}) {
    const el=studioNode;
    const box=el(row,'details','',id+'rework');
    box.className='rework';
    el(box,'summary',t('从问题标记改稿并建单','Revise from a marker and queue','時刻メモから修正して登録'));
    el(box,'p',t('选一个问题，改当前分镜中的一项。草稿在确认前不会保存。旧版和选用状态保留，外部生成需自行提交。',
      'Choose a marker and edit one current shot field. The draft is temporary until confirmed. Takes and selection stay intact. Submit externally yourself.',
      'メモを選び、現在のカットの1項目を修正します。確定前の下書きは保存されません。旧版と採用状態を残します。外部送信は手動です。'));
    const controls=el(box,'div');controls.className='shot-fields';
    const marker=el(el(controls,'label',t('原版时间点','Original marker','元の時刻')),'select','',id+'marker');
    v.markers.forEach((n,i)=>marker.add(new Option((i+1)+' · '+n.at.toFixed(3)+' s',String(i))));
    const key=el(el(controls,'label',t('要修改的字段','Field to change','修正する項目')),'select','',id+'field');
    for (const k of fields) key.add(new Option(labels[k],k));
    const evidence=el(box,'pre','',id+'evidence');
    const current=el(box,'pre','',id+'before');
    const draft=studioField(box,t('修改后全文','Replacement text','修正後の全文'),'',refresh,id+'draft',3);
    const tools=el(box,'div');tools.className='studio-tools';
    const use=studioButton(tools,t('填入修改建议','Use suggestion','修正案を入力'),()=>fill(v.markers[marker.value].revision),id+'suggest');
    studioButton(tools,t('取用当前字段','Use current field','現在の値を入力'),()=>fill(s[key.value]),id+'current');
    const preview=el(box,'details');
    el(preview,'summary',t('预览修改后的完整提示词','Preview full revised prompt','修正後の入力文を確認'));
    const prompt=el(preview,'pre','',id+'preview');
    const findings=el(box,'p','',id+'findings');
    findings.setAttribute('role','status');
    const apply=studioButton(box,t('确认改稿并加入待提交','Apply edit and queue','修正を確定し送信待ちに追加'),()=>{
      const next=refresh();
      if (!apply.disabled && next) next.submit();
    },id+'queue');
    function fill(text) {
      if (draft.value && draft.value!==text && !confirm(t('替换未确认的草稿？','Replace the unsaved draft?','未確定の下書きを置き換えますか？'))) return;
      draft.value=text;
      refresh();
      draft.focus();
    }
    function refresh() {
      const n=v.markers[marker.value],k=key.value;
      evidence.textContent=[n.result,n.revision && '→ '+n.revision].filter(Boolean).join('\n');
      current.textContent=labels[k]+' · '+(s[k] || '—');
      use.disabled=!n.revision.trim();
      const next=stage({from:v.id,marker:Number(marker.value),field:k,before:s[k],after:draft.value},lessons.draftSource(draft,k));
      prompt.textContent=next.prompt || '';
      preview.hidden=!next.prompt;
      findings.textContent=next.message;
      apply.disabled=!next.submit;
      return next;
    }
    key.onchange=marker.onchange=refresh;
    box.ontoggle=()=>{if(box.open) refresh();};
    return ()=>{if(box.open) refresh();};
  }
  return {valid,origin,summary,editor};
})();
