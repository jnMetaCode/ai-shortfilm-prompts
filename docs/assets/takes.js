// A take belongs to a shot, not to its position on the timeline. No media is copied.
window.shotTakes = (() => {
  const exerciseLabel=t=>t('腕表验收练习 · 根据历史样片截帧重新编排，判定仅供练习。',
        'Watch exercise · Decisions illustrate a recut of existing stills.',
        '腕時計の練習 · 既存の静止画を再構成した判定例です。');
  const limit=20;
  const textFields=['prompt','negative','model','cost','result'];
  const keys=new Set([...textFields,'job','reworkResult','context','assessment','markers','study','edit','id','chosen','referenceChanged']);
  // Review links are created only when a shot is actually sent to Review.
  // Copies must never inherit the original shot's attachment.
  const newLink=()=>window.crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2);
  const validLink=value=>typeof value==='string' && /^[a-z0-9-]{8,64}$/i.test(value);
  function validLinks(shots) {
    const ids=shots.filter(s=>s?.reviewKey!==undefined).map(s=>s.reviewKey);
    return ids.every(validLink) && ids.length===new Set(ids).size;
  }
  function validMarkers(notes) {
    return Array.isArray(notes) && notes.length<=100 && notes.every(n=>
      n && Number.isFinite(n.at) && n.at>=0 && typeof n.result==='string' &&
      typeof n.revision==='string' && Object.keys(n).length===3);
  }
  function valid(s) {
    const a=s.takes;
    return (s.castImageChanged===undefined || typeof s.castImageChanged==='boolean') &&
      (a===undefined || (Array.isArray(a) && a.length<=limit && a.every(v=>
        v && Number.isSafeInteger(v.id) && v.id>0 &&
        textFields.every(k=>typeof v[k]==='string') && v.prompt.trim() &&
        (v.reworkResult===undefined || (v.job?.rework && ['fixed','remains','unclear'].includes(v.reworkResult))) &&
        (v.markers===undefined || validMarkers(v.markers)) &&
        (v.study===undefined || (v.study==='product-commercial' && v.markers?.length)) &&
        (v.edit===undefined || typeof v.edit==='string') && clipInspection.valid(v.assessment) && (v.context===undefined || typeof v.context==='string') &&
        typeof v.chosen==='boolean' && typeof v.referenceChanged==='boolean' &&
        Object.keys(v).every(k=>keys.has(k))) &&
        new Set(a.map(v=>v.id)).size===a.length && a.filter(v=>v.chosen).length<=1));
  }
  const full=s=>s.takes?.length>=limit;
  function invalidate(s,cast) {
    delete s.reviewKey;
    if (s.job) s.job={...s.job,referenceChanged:true};
    if (cast && s.castRecord!==undefined) s.castImageChanged=true;
    for (const v of s.takes || []) v.referenceChanged=true;
  }
  function replaceReference(b,key,id,value) {
    if ((b[key+'Images']?.[id] || null)===(value || null)) return;
    const cast=key==='cast';
    for (const s of b.shots) if (cast ? s.cast.includes(id) : s.place===id) invalidate(s,cast);
  }
  function reason(t,v,now) {
    if (v.referenceChanged) return t('参考图有变动','Reference changed','参考画像に変更あり');
    if (v.prompt!==now.text || v.negative!==now.negative) return t('提示词有变动','Prompt changed','入力文に変更あり');
    if (v.edit===undefined && v.assessment) return t('旧验收缺少剪辑记录，请复核','Legacy review has no edit snapshot. Recheck it.','旧版の編集情報がありません。再確認してください。');
    if (v.edit!==undefined && v.edit!==now.edit) return t('镜序、衔接或字幕有变动','Cut order, continuity or captions changed','順序・つながり・字幕に変更あり');
    return '';
  }
  function labels(t) {
    return {
      chosen:t('选用','Selected','採用'),
      model:t('实际模型与设置','Actual model and settings','使用モデルと設定'),
      cost:t('实际费用与单位','Cost and unit','費用と単位'),
      result:t('试片结果与修改经验','Result and lessons','試写結果と改善点'),
      negative:t('负面提示词','Negative prompt','ネガティブ指定')
    };
  }
  function outcomes(t) {
    return {fixed:t('已解决','Resolved','解決'),remains:t('仍有问题','Still present','未解決'),unclear:t('无法判断','Inconclusive','判断できない')};
  }
  function decision(t,v) {
    return v.reworkResult && t('原问题复核','Original issue','元の問題')+' · '+outcomes(t)[v.reworkResult];
  }
  function report(t,s,now) {
    const l=labels(t);
    return (s.takes || []).map(v=>[
      ['V'+v.id,v.chosen && l.chosen,reason(t,v,now)].filter(Boolean).join(' · '),
      v.job && shotJobs.receipt(t,v.job,s),decision(t,v),v.context,clipInspection.report(t,v.assessment),
      ...['model','cost','result'].filter(k=>v[k]).map(k=>l[k]+' · '+v[k]),
      v.prompt,v.negative && l.negative+'\n'+v.negative
    ].filter(Boolean).join('\n')).join('\n\n');
  }
  // Stage the entire batch before committing. A failed return must never attach only part of a cut.
  function append(t,b,entries,fits,finished) {
    const staged=new Map();
    for (const [shot,data] of entries) {
      const a=shot.takes || [];
      if (full(shot)) return t('每镜最多 20 版，请先备份并整理。','Limit of 20 takes per shot. Back up and trim first.','各カット20件まで。バックアップ後に整理してください。');
      let id=Math.max(0,...a.map(v=>v.id))+1;
      if (!Number.isSafeInteger(id)) {
        id=1;
        while (a.some(v=>v.id===id)) id++;
      }
      staged.set(shot,[{id,chosen:false,referenceChanged:false,model:'',negative:'',cost:'',result:'',...data},...a]);
    }
    const shots=b.shots.map(s=>{
      if (!staged.has(s)) return s;
      const next={...s,takes:staged.get(s)};
      if (s===finished) delete next.job;
      return next;
    });
    if (!fits({...b,shots}))
      return t('项目将超过 1 MB，请先备份并精简。','Project would exceed 1 MB. Back up and reduce it first.','1 MBを超えます。バックアップ後に整理してください。');
    for (const [s,takes] of staged) s.takes=takes;
    if (finished) delete finished.job;
    return '';
  }
  function editor(parent,{t,b,s,take,commit,fits,compare,review,changed,lessons,labels:fieldLabels,stage,open}) {
    const el=studioNode,button=studioButton,l=labels(t);
    const root=el(parent,'details','','shot-takes');
    root.open=open;
    const a=s.takes || [];
    el(root,'summary',t('本镜试片版本','Shot takes','カット別の試写')+' · '+a.length+' / '+limit);
    el(root,'p',t('先保存提示词快照，再填写实际设置和费用。选用标记随镜头保存，当前分镜保持原样。视频需另存。',
      'Save a snapshot, then record settings and cost. Selection stays with the shot and leaves the board intact. Keep clips separately.',
      '入力文を保存して設定と費用を記録します。採用マークは絵コンテの内容を変えません。動画は別に保存してください。'));
    const tools=el(root,'div');
    tools.className='studio-tools';
    const status=el(root,'p','','take-status');
    if (a.length===limit) status.textContent=t('已满 20 版，请先备份再删除旧版。','20 takes saved. Back up before removing older takes.','20件保存済みです。古い版を削除する前に保存してください。');
    status.setAttribute('role','status');
    function save(fromReview) {
      const now=take();
      const data=fromReview ? review.read() : null;
      if (fromReview && (!review.canArchive(now,data))) {
        status.textContent=t('请在试片区核对镜头来源、剪辑、视频和时间点。',
          'Check shot, edit, clip and markers in Review.','試写でカット・編集・映像・時刻を確認してください。');
        return;
      }
      const v={edit:now.edit,...(data?.assessment?{assessment:data.assessment}:{}),prompt:now.text,negative:now.negative,model:data?.model || '',
        ...(data?.notes.length ? {markers:data.notes} : {}),
        result:data ? data.notes.map(n=>'['+n.at.toFixed(3)+' s] '+n.result+'\n→ '+n.revision).join('\n') : ''};
      if (data?.jobKey) {
        const {key,format,ref,note,cost,rework}=s.job;
        v.job={key,format,ref,note,...(rework?{rework}:{})};
        v.cost=cost;
      }
      status.textContent=append(t,b,[[s,v]],fits,v.job ? s : undefined);
      if (status.textContent) return;
      commit();
    }
    const add=button(tools,t('保存本镜版本','Save shot take','このカットを保存'),()=>save(false),'take-add');
    const importNotes=button(tools,t('连同本镜试片笔记保存','Save with matching review notes','試写メモと保存'),()=>save(true),'take-review');
    function comparison(v) {
      const result=[v.context,clipInspection.report(t,v.assessment),v.result,decision(t,v)].filter(Boolean).join('\n');
      return {...v,result};
    }
    const refresh=a.map(v=>{
      const id='take-'+v.id+'-';
      const row=el(root,'details','',id+'row');
      row.open=v===a[0];
      const title=el(row,'summary');
      const updateTitle=()=>{title.textContent=['V'+v.id,v.chosen && '★ '+l.chosen,v.model,v.cost].filter(Boolean).join(' · ');};
      updateTitle();
      const warning=el(row,'p','',id+'warning');
      if (v.job) {
        const receipt=el(row,'pre',shotJobs.receipt(t,v.job,s),id+'job');
        const ref=studioField(row,t('外部任务编号','Provider job ID','外部タスクID'),v.job.ref,value=>{
          v.job.ref=value;
          receipt.textContent=shotJobs.receipt(t,v.job,s);
        },id+'ref');
        ref.maxLength=120;
      }
      if (v.job?.rework) {
        const r=v.job.rework;
        const {v:base,note}=shotRework.origin(s,r);
        const outcome=el(el(row,'label',t('原问题复核（选用需另行确认）','Original issue (select the take separately)','元の問題（採用は別途指定）')),'select','',id+'outcome');
        outcome.add(new Option(t('待核对','Pending','未確認'),''));
        for (const [k,text] of Object.entries(outcomes(t))) outcome.add(new Option(text,k));
        outcome.value=v.reworkResult || '';
        const collect=button(row,t('收藏到创作经验库','Save to lessons library','制作ノウハウに保存'),()=>lessons.collect(s,v),id+'lesson');
        collect.disabled=v.reworkResult!=='fixed';
        outcome.onchange=()=>{
          if (outcome.value) v.reworkResult=outcome.value;
          else delete v.reworkResult;
          collect.disabled=v.reworkResult!=='fixed';
          lessons.reconsider(v);
          changed();
        };
        button(row,t('对比原版与返工版','Compare original and rework','修正前後を比較')+' · V'+base.id+' → V'+v.id,()=>{
          const before=comparison(base),after=comparison(v);
          before.times=[note.at];
          after.times=v.markers?.map(n=>n.at);
          before.result=['V'+base.id,note.at.toFixed(3)+' s · '+note.result,before.result].filter(Boolean).join('\n');
          after.result=['V'+v.id,shotRework.summary(t,s,r),after.result].filter(Boolean).join('\n');
          if (compare('pair',[before,after])) document.dispatchEvent(new CustomEvent('desk-view',{detail:'versions'}));
        },id+'pair');
      }
      if (v.context) el(row,'pre',v.context);
      if (v.assessment) el(row,'pre',clipInspection.report(t,v.assessment));
      const pair=el(row,'div');
      pair.className='shot-fields';
      for (const k of ['model','cost','result']) studioField(k==='result'?row:pair,l[k],v[k],value=>{
        v[k]=value;updateTitle();
      },id+k,k==='result'?3:2);
      if (v.markers?.length) {
        const saved=el(row,'details');
        el(saved,'summary',t('原始时间点（独立于上方总结）','Original markers (separate from summary)','保存時の時刻メモ（要約とは別に保持）')+' · '+v.markers.length);
        for (const n of v.markers) el(saved,'pre',n.at.toFixed(3)+' s · '+n.result+'\n→ '+n.revision);
        button(row,t('回看原始标记 →','Revisit markers →','保存時のメモを開く →'),()=>{
          if (review.recall(v)) document.dispatchEvent(new CustomEvent('desk-view',{detail:'review'}));
        },id+'recall');
      }
      const revise=v.markers?.length ? shotRework.editor(row,{t,s,v,id,labels:fieldLabels,stage,lessons}) : null;
      const snapshot=el(row,'details');
      el(snapshot,'summary',t('查看原文','View snapshot','保存した入力文'));
      el(snapshot,'pre',v.prompt+(v.negative?'\n\n'+l.negative+'\n'+v.negative:''));
      const actions=el(row,'div');
      actions.className='studio-tools';
      button(actions,v.chosen?t('取消选用','Unselect','採用解除'):l.chosen,()=>{
        for (const item of a) item.chosen=item===v && !item.chosen;
        commit();
      },id+'choose');
      const retry=button(actions,t('按当前分镜复验 →','Recheck current shot →','現在のカットで再確認 →'),()=>{
        if (review.retry(v)) document.dispatchEvent(new CustomEvent('desk-view',{detail:'review'}));
      },id+'retry');
      for (const letter of ['A','B']) button(actions,t('放入 ','Send to ','比較へ ')+letter,()=>{
        if (compare(letter,comparison(v))) status.textContent=t('已放入版本对比 ','Sent to comparison ','比較に追加 ')+letter;
      },id+letter);
      button(actions,t('删除版本','Delete take','試写を削除'),()=>{
        const linked=[s.job,...(s.failures || []),...a.map(item=>item.job)].filter(j=>j?.rework?.from===v.id);
        const notice=linked.length ? t('相关任务和新版会保留，但将失去返工关联与原问题复核结果。','Related tasks and takes will lose this link and the issue decision.','関連タスクと試写から修正元リンクと判定が消えます。')+'\n' : '';
        if (!confirm(notice+t('删除这条试片记录及其费用？','Delete this take and its cost?','この試写と費用を削除しますか？'))) return;
        for (const item of a) if (linked.includes(item.job)) {
          delete item.reworkResult;
          lessons.reconsider(item);
        }
        for (const job of linked) delete job.rework;
        s.takes=a.filter(item=>item!==v);
        if (!s.takes.length) delete s.takes;
        commit();
      },id+'delete');
      return now=>{
        revise?.();
        warning.textContent=reason(t,v,now);
        warning.hidden=!warning.textContent;
        retry.disabled=!now.ready || now.full;
      };
    });
    button(tools,t('打开 A/B 对比 →','Compare A/B →','A/B 比較 →'),()=>{
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'versions'}));
    },'take-compare');
    return ()=>{
      const now=take();
      add.disabled=importNotes.disabled=!now.ready || a.length>=limit;
      refresh.forEach(update=>update(now));
    };
  }
  return {exerciseLabel,newLink,validLink,validLinks,reason,valid,full,append,invalidate,replaceReference,editor,report,validMarkers};
})();
