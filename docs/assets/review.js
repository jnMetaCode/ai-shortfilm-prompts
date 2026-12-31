// One review per draft. Video bytes, names, paths and object URLs never enter a project.
function attachReview({t, output, download, name, changed, shot, genre, fitsReview}) {
  const panel = document.getElementById('review');
  const el = (parent, tag, text, id) => {
    const node = document.createElement(tag);
    if (id) node.id = id;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  };
  const button = (parent, label, action, id) => {
    const b = el(parent, 'button', label, id);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const field = (parent, tag, label, id) => {
    const wrap = el(parent, 'label', label);
    return el(wrap, tag, '', id);
  };
  const heading = t('试片记录','Take review','試写メモ');
  const modelLabel = t('模型与版本','Model and version','モデルとバージョン');
  const originalLabel = t('本次使用的提示词','Prompt for this take','この試写の入力文');
  const observed = t('画面实际出现了什么','What happened on screen','実際の映像');
  const next = t('下次只改这一处','One change to try','次に試す変更');
  const seconds = t('秒','Seconds','秒');
  el(panel, 'summary', heading + '　·　' + t('对照本地视频','Compare a local clip','手元の動画と比較'));
  el(panel, 'p', t('选取本地视频，停在想检查的画面，再添加时间点。保存草稿或导出 JSON 可保留记录。视频仅在本页播放，重新打开时需再选文件。',
    'Choose a local clip, pause and mark a moment. Save the draft or export JSON to keep notes. Video stays in this page only. Reselect it when reopening.',
    '端末の動画を開き、確認したい位置で時刻を記録します。メモは下書きかJSONに保存できます。動画は保存されないため、開き直すときは再度選択してください。'));
  const columns = el(panel, 'div', '', 'review-columns');
  const left = el(columns, 'div');
  const file = field(left, 'input', t('选择本地视频','Local video','動画を選ぶ'), 'review-file');
  file.type = 'file';
  file.accept = 'video/*';
  const video = el(left, 'video', '', 'review-video');
  video.controls = true;
  video.muted = true;
  video.playsInline = true;
  video.hidden = true;
  video.setAttribute('aria-label', heading);
  const info = el(left, 'p', '', 'review-info');
  info.setAttribute('role', 'status');
  const practice=el(left,'p','','review-practice');
  let url, localFile, exampleTime, initialPractice=window.shortfilmEntry.get('inspect');
  const transport=el(left,'div','','review-transport');
  transport.hidden=true;
  for (const step of [-1,1]) button(transport,step<0?'−0.1 s':'+0.1 s',()=>{
    if (!url || !video.readyState || !Number.isFinite(video.duration)) return;
    video.pause();
    video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+step/10));
  },step<0?'review-back':'review-forward');
  const slow=button(transport,'0.5×',()=>{
    video.playbackRate=video.playbackRate===.5?1:.5;
    slow.setAttribute('aria-pressed',String(video.playbackRate===.5));
  },'review-slow');
  slow.setAttribute('aria-label',t('半速播放','Half speed','半速再生'));
  slow.setAttribute('aria-pressed','false');
  const mark=button(transport,t('标记','Mark','記録'),()=>add.click(),'review-mark');
  const clock=el(transport,'span','','review-clock');
  video.ontimeupdate=()=>{clock.textContent=video.currentTime.toFixed(3)+' s';};
  video.onratechange=()=>slow.setAttribute('aria-pressed',String(video.playbackRate===.5));
  // The counter belongs to this tab's undo history only. A file's name, path
  // or matching dimensions cannot establish that it is the reviewed clip.
  let mediaRevision=0,pendingLink=false;
  const relink=el(left,'div','','review-relink');
  relink.hidden=true;
  el(relink,'p',t('已有时间点或验收记录。请核实这是之前的视频。相同规格也可能是不同素材。',
    'This review contains notes or checks. Verify that this is the original clip, even if its specs match.',
    'メモや確認結果が残っています。同じ仕様でも、以前の映像か確認してください。'));
  const resume=button(relink,t('确认是原片，继续','Same clip, resume','元の映像で再開'),()=>{
    if (!inspection.compatible()) return;
    pendingLink=false;
    refresh();
  },'review-resume');
  button(relink,t('换片并重新验收','Start a new clip review','別の動画で再確認'),()=>{
    if (!confirmReset()) return;
    resetEvidence();
    changed();
  },'review-replace');
  const remove = button(left, t('关闭视频','Close clip','動画を閉じる'), () => detach(), 'review-close');
  function detach(clear = true) {
    if (url) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      practice.textContent='';
      exampleTime=undefined;
      url = null;
      localFile=undefined;
    }
    pendingLink=false;
    if (clear) file.value = '';
    info.textContent = '';
    video.hidden = remove.hidden = transport.hidden = true;
    clock.textContent='';
    video.playbackRate=1;
    slow.setAttribute('aria-pressed','false');
    refresh();
  }
  function seekExample() {
    // WebKit can fire loadedmetadata before a seekable frame exists.
    if (video.readyState===1 && !video.seekable.length) return;
    if (exampleTime!==undefined && video.duration>exampleTime) {
      video.currentTime=exampleTime;
      exampleTime=undefined;
    }
  }
  video.addEventListener('loadeddata',seekExample);
  video.onloadedmetadata = () => {
    seekExample();
    transport.hidden=!url || !Number.isFinite(video.duration);
    video.ontimeupdate();
    refresh();
    if (url) info.textContent = video.videoWidth + ' × ' + video.videoHeight + ' · ' + video.duration.toFixed(3) + ' s';
  };
  video.onerror = () => {
    if (!url) return;
    detach();
    info.textContent = t('视频无法解码，请换一个浏览器支持的文件。','Unable to play this file. Try a supported format.', '再生できません。別の形式をお試しください。');
  };
  function hasEvidence(data) {
    return !!(data?.notes.length || Object.keys(data?.assessment || {}).some(k=>!['ratio','target'].includes(k)));
  }
  function confirmReset() {
    return confirm(t('换片会清空当前时间点、验收记录和模型。已归档版本保留。继续？',
      'Clear markers, inspection and model for the new clip? Archived takes stay intact.',
      '別の動画に切り替え、メモ・確認結果・モデルを消去しますか？保存済みの版は残ります。'));
  }
  function resetEvidence() {
    pendingLink=false;
    if (jobKey) jobKey=jobRef=reviewKey=edit=undefined;
    markers.replaceChildren();
    rows.length=0;
    model.value='';
    const a=inspection.read();
    inspection.load({target:a?.target,ratio:a?.ratio});
  }
  file.onchange = () => {
    const clip=file.files[0];
    if (!clip) return;
    const evidence=hasEvidence(read());
    const replacing=url && !pendingLink && evidence;
    if (replacing && !confirmReset()) {file.value='';return;}
    const nextUrl=URL.createObjectURL(clip);
    if (replacing) resetEvidence();
    detach(false);
    pendingLink=evidence && !replacing;
    url=nextUrl;
    localFile=clip;
    mediaRevision++;
    video.src=url;
    video.hidden=remove.hidden=false;
    if (replacing) changed();
    else refresh();
  };
  const model = field(left, 'input', modelLabel, 'review-model');
  model.maxLength = 120;
  const original = field(left, 'textarea', originalLabel, 'review-prompt');
  original.rows = 5;
  const source=el(left,'p','','review-origin');
  const checkpoint=el(left,'pre','','review-rework');
  const memo=el(left,'pre','','review-memo');
  let origin, negative, reviewKey, edit, jobKey, jobRef;
  function matches(now,data) {
    if (data?.jobKey && (now?.job?.key!==data.jobKey || now.job.ref!==data.jobRef || now.job.state!=='returned')) return false;
    return !!(now && data?.reviewKey && data.reviewKey===now.reviewKey && data.edit===now.edit &&
      data.origin===now.label && data.original===now.text && (data.negative || '')===now.negative);
  }
  function canArchive(now,data) {
    return !!(!pendingLink && now?.ready && !now.full && valid(data) && matches(now,data) && inspection.inRange());
  }
  function capture(take) {
    const text = take?.text ?? output()[0];
    if ((original.value || origin || rows.length || inspection.read()) &&
        (take ? !matches(take,read()) : origin || original.value!==text)) {
      const clear=rows.length || model.value || url || inspection.read();
      const warning=clear ? t(
        '切换试片会清空当前时间点、验收、模型并卸下视频。请先保存为本镜版本或导出记录。继续切换？',
        'Switching clears markers, inspection and model and detaches the clip. Save a take or export your notes first. Continue?',
        '切り替えると時刻・確認結果・モデルを消去し動画を外します。先にメモを保存してください。続けますか？') :
        t('替换试片原文？','Replace the recorded prompt?', '記録した入力文を置き換えますか？');
      if (!confirm(warning)) return;
      if (clear) load();
    }
    if (!take || !matches(take,read())) jobKey=jobRef=undefined;
    original.value = text;
    reviewKey=take ? shot(true).reviewKey : undefined;
    edit=take?.edit;
    origin=take?.label;
    inspection.setTarget(take?.seconds);
    negative=take?.negative || undefined;
    changed();
    return true;
  }
  const fromShot=button(left,'',()=>capture(shot()),'review-shot');
  button(left,t('取用模板正文','Use template text','テンプレート本文を使う'),()=>capture(),'review-capture');
  original.oninput=()=>{origin=negative=reviewKey=edit=jobKey=jobRef=undefined;inspection.setTarget(undefined);};

  const archive=button(left,t('保存到本镜版本 →','Save as shot take →','カット別に保存 →'),()=>{
    document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
    const takes=document.getElementById('shot-takes');
    takes.open=true;
    document.getElementById('take-review').click();
    document.getElementById('shot-takes').scrollIntoView?.({block:'nearest'});
  },'review-archive');
  const compare=button(left,t('去对比版本 →','Compare versions →','比較へ →'),()=>{
    document.dispatchEvent(new CustomEvent('desk-view',{detail:'versions'}));
  },'review-compare');
  const right = el(columns, 'div');
  const markers = el(right, 'div', '', 'review-markers');
  const rows = [];
  const inspection=clipInspection.editor(right,{t,changed,video,attached:()=>!!url,markers:()=>rows});
  function addMarker({at, result = '', revision = ''}) {
    const row = el(markers, 'div');
    const controls = el(row, 'div');
    const time = field(controls, 'input', seconds);
    time.type = 'number';
    time.min = 0;
    time.step = 'any';
    time.value = at;
    const jump = button(controls, t('定位','Seek','移動'), () => {
      if (!url || !video.readyState) {
        info.textContent = t('请先载入视频。','Load the clip first.', '動画を先に開いてください。');
        return;
      }
      if (!validTime(time.valueAsNumber) || time.valueAsNumber > Math.round(video.duration*1000)/1000) {
        info.textContent = t('时间点超出视频范围。','Time outside the clip.', '動画の範囲外です。');
        return;
      }
      info.textContent = '';
      video.pause();
      video.currentTime = Math.min(video.duration,time.valueAsNumber);
      video.scrollIntoView?.({block:'nearest'});
    });
    jump.title = seconds;
    const what = field(row, 'textarea', observed);
    const change = field(row, 'textarea', next);
    what.value = result;
    change.value = revision;
    const item = {time, what, change};
    rows.push(item);
    button(controls, t('删除','Remove','削除'), () => {
      if ((what.value || change.value) && !confirm(t('删除此记录？','Remove this note?', 'このメモを削除しますか？'))) return;
      rows.splice(rows.indexOf(item), 1);
      row.remove();
      add.disabled = false;
      changed();
    });
    item.rework=button(controls,t('保存本版并从这里改稿','Save take and revise here','この版を保存してここから修正'),()=>{
      if (archive.disabled) return;
      const index=rows.indexOf(item);
      const prior=document.getElementById('shot-takes');
      archive.click();
      // Saving redraws the board only on success. Never open an older take on failure.
      if (prior.isConnected) return;
      const box=document.querySelector('#shot-takes .rework');
      if (!box) return;
      box.open=true;
      const select=box.querySelector('select');
      select.value=String(index);
      select.onchange();
      box.scrollIntoView?.({block:'center'});
      select.focus({preventScroll:true});
    });
    item.rework.className='review-revise';
    add.disabled = rows.length >= 100;
    return what;
  }
  const add = button(right, t('＋ 标记当前时间','＋ Mark time','＋ 時刻を記録'), () => {
    if (url) video.pause();
    const what = addMarker({at: url ? Number(video.currentTime.toFixed(3)) : 0});
    what.focus();
    changed();
  }, 'review-add');
  const read = () => {
    const assessment=inspection.read();
    if (!model.value && !original.value && !rows.length && !assessment) return undefined;
    return {
      ...(jobKey?{jobKey,jobRef}:{}),...(reviewKey?{reviewKey,edit}:{}),...(assessment ? {assessment} : {}),model:model.value, original:original.value, ...(origin?{origin,negative}:{}),
      notes:rows.map(({time, what, change}) => ({at:time.valueAsNumber, result:what.value, revision:change.value}))
    };
  };
  const validTime = n => Number.isFinite(n) && n >= 0;
  const valid = data => data === undefined || Boolean(data && clipInspection.valid(data.assessment) && typeof data.model === 'string' &&
    ((data.jobKey===undefined && data.jobRef===undefined) || (data.reviewKey && shotTakes.validLink(data.jobKey) &&
      typeof data.jobRef==='string' && data.jobRef.length<=120 && !/[\r\n]/.test(data.jobRef))) &&
    ((data.reviewKey===undefined && data.edit===undefined) ||
      (shotTakes.validLink(data.reviewKey) && typeof data.edit==='string' && !!data.origin)) &&
    (data.origin===undefined || typeof data.origin==='string') &&
    (data.negative===undefined || typeof data.negative==='string') &&
    data.model.length <= 120 && !/[\r\n]/.test(data.model) && typeof data.original === 'string' &&
    shotTakes.validMarkers(data.notes));
  const error = t('请填写非负秒数后再保存。','Enter a nonnegative time before saving.', '時刻に0以上の秒数を入力してください。');
  function reportText() {
    const data = read();
    const lines = [heading + ' · ' + name(), modelLabel, data.model, '', originalLabel, data.origin || '', data.original];
    if (data.jobKey) lines.push([data.jobKey,data.jobRef].filter(Boolean).join(' · '));
    if (data.negative) lines.push(t('负面提示词','Negative prompt','ネガティブ指定'),data.negative);
    if (data.assessment) lines.push('',clipInspection.report(t,data.assessment));
    for (const note of data.notes.sort((a,b) => a.at - b.at)) {
      lines.push('', '[' + note.at.toFixed(3) + ' s]', observed, note.result, next, note.revision);
    }
    return lines.join('\n');
  }
  const report = button(right, t('导出试片记录','Export review','試写メモを書き出す'), () => {
    const data = read();
    if (!data) return;
    if (!valid(data)) { info.textContent = error; return; }
    download(name() + '-review', reportText(), 'txt', 'text/plain;charset=utf-8');
  }, 'review-export');
  right.insertBefore(add, markers);
  right.insertBefore(report, markers);
  function refresh() {
    inspection.refresh();
    relink.hidden=!pendingLink;
    resume.disabled=!pendingLink || !inspection.compatible();
    model.disabled=original.disabled=pendingLink;
    markers.inert=pendingLink;
    inspection.lock(pendingLink);
    add.disabled=pendingLink || rows.length>=100;
    mark.disabled=add.disabled;
    const data=read();
    report.disabled = !data;
    const take=shot();
    compare.disabled=!original.value.trim();
    archive.hidden=!take || !origin;
    archive.disabled=!canArchive(take,data);
    for (const row of rows) {
      row.rework.hidden=archive.hidden;
      row.rework.disabled=archive.disabled;
    }
    fromShot.hidden=!take;
    fromShot.disabled=!take?.ready;
    fromShot.textContent=t('取用当前镜头','Use selected shot','選択カットを使う')+' · '+(take?.label || '');
    source.textContent=origin ? t('记录来源','Snapshot','記録元')+' · '+origin : '';
    checkpoint.textContent=jobKey && matches(take,data) && take.rework ? take.rework : '';
    checkpoint.hidden=!checkpoint.textContent;
    memo.hidden=!(take?.reviewMemo && matches(take,data));
    memo.textContent=memo.hidden?'':t('本镜复核清单','Shot checklist','カットの確認メモ')+'\n'+take.reviewMemo;
    if (jobKey) source.textContent+=' · '+[jobKey,jobRef].filter(Boolean).join(' · ');
    if (jobKey && !matches(take,data)) source.textContent+=' · '+t(
      '此任务已归档、移除或有变动。请核对任务单。','Task archived, removed or changed. Check the task list.','タスクは保存済み、削除済み、または変更されています。一覧を確認してください。');
    else if (origin && !reviewKey) source.textContent+=' · '+t(
      '历史记录仅供回看。如需新验收，请重新取用当前镜头。',
      'Historical notes only. Capture the current shot to start a new review.',
      '履歴の参照用です。再確認には現在のカットを取り直してください。');
    else if (origin && !matches(take,data)) source.textContent+=' · '+t(
      '镜头、参考图或剪辑记录不匹配。可导出旧笔记，或重新取用当前镜头复验。',
      'Shot, reference or edit does not match. Export prior notes or capture this shot again.',
      'カット・参考画像・編集記録が一致しません。メモを保存するか、カットを取り直してください。');
  }
  function load(data,{keepMedia=false,clipRevision,study}={}) {
    if (!keepMedia) detach();
    else if (url) pendingLink=clipRevision!==mediaRevision && hasEvidence(data);
    const slug=study || initialPractice;
    initialPractice=null;
    if ((!data || study) && slug && Object.hasOwn(window.FILM_STUDIES,slug)) {
      const exercise=window.FILM_STUDIES[slug];
      if (exercise.genre===genre()) {
        const label=exercise.versions[document.documentElement.lang].origin;
        data ??= {model:'',original:exercise.original,notes:[]};
        exampleTime=study ? data.notes[0].at : exercise.at;
        url=(document.documentElement.lang==='zh-CN'?'./':'../')+'assets/demo/'+slug+'.webm';
        mediaRevision++;
        video.muted=true;
        video.preload='auto';
        const revision=mediaRevision;
        loadDemoSource(url,src=>{
          // Closing the exercise or choosing another clip cancels this result.
          if (!url || revision!==mediaRevision) {
            if (src.startsWith('blob:')) URL.revokeObjectURL(src);
            return;
          }
          url=src;
          video.src=url;
        });
        video.hidden=remove.hidden=false;
        practice.textContent=t('无声样片练习','Silent clip exercise','無音の確認練習')+' · '+label+' · '+exercise.at+' s';
      }
    }
    inspection.load(data?.assessment);
    model.value = data?.model || '';
    original.value = data?.original || '';
    origin=data?.origin;
    jobKey=data?.jobKey;
    jobRef=data?.jobRef;
    reviewKey=data?.reviewKey;
    edit=data?.edit;
    negative=data?.negative;
    markers.replaceChildren();
    rows.length = 0;
    add.disabled = false;
    data?.notes.forEach(addMarker);
    refresh();
  }
  function recall(v) {
    // The archived assessment is for reference. Never bind it to today's shot.
    const data={origin:shot().label+' · V'+v.id,original:v.prompt,negative:v.negative || undefined,
      model:v.model.length<=120 && !/[\r\n]/.test(v.model) ? v.model : '',notes:v.markers,assessment:v.assessment};
    if (!fitsReview(data)) {
      alert(t('回看副本会使项目超过 1 MB。请先备份并腾出空间。',
        'The review copy would exceed 1 MB. Back up and free space first.',
        'コピーすると1 MBを超えます。バックアップして空きを確保してください。'));
      return false;
    }
    if ((read() || url) && !confirm(t('回看会替换试片区的笔记并关闭当前视频。已归档版本不变。继续？',
      'Replace the current notes and close the clip? Archived takes stay intact.',
      '試写欄のメモを置き換えて動画を閉じますか？保存済みの版は変わりません。'))) return false;
    load(data,{study:v.study});
    changed();
    return true;
  }
  function forJob(job) {
    const now=shot();
    if (!now?.ready || now.full || now.job!==job || job.state!=='returned') return false;
    const current=read();
    if (current?.jobKey===job.key && matches(now,current)) return true;
    const data={jobKey:job.key,jobRef:job.ref,original:job.prompt,negative:job.negative || undefined,origin:now.label,
      edit:job.edit,model:job.model,assessment:{target:now.seconds},notes:[],reviewKey:now.reviewKey || shotTakes.newLink()};
    if (!fitsReview(data)) {
      alert(t('试片副本会超过 1 MB，请先精简项目。','Review would exceed 1 MB. Reduce project size first.','1 MBを超えるため、先に容量を減らしてください。'));
      return false;
    }
    if ((current || url) && !confirm(t('开始验收本次回片？将替换当前试片区内容并关闭视频，已归档版本保留。',
      'Inspect this return? This replaces the current review and closes its clip. Archived takes stay intact.',
      '受領した動画を確認しますか？試写欄を置き換えて動画を閉じます。保存済みの版は残ります。'))) return false;
    shot(data.reviewKey);
    load(data);
    changed();
    return true;
  }
  function retry(previous) {
    const now=shot();
    if (!now?.ready || now.full) return false;
    if ((read() || url) && !confirm(t('用当前分镜开始新一轮验收？会清空试片区并卸下视频，已归档版本保留。',
      'Start a fresh review of the current shot? This clears the review and detaches its clip. Archived takes stay intact.',
      '現在のカットを再確認しますか？試写欄を消去し動画を外します。保存済みの版は残ります。'))) return false;
    const assessment={target:now.seconds};
    if (previous.assessment?.ratio) assessment.ratio=previous.assessment.ratio;
    load({reviewKey:shot(true).reviewKey,edit:now.edit,original:now.text,origin:now.label,negative:now.negative || undefined,model:'',assessment,notes:[]});
    changed();
    return true;
  }
  panel.ontoggle = () => { if (!panel.open && url) video.pause(); };
  panel.hidden = false;
  panel.open = location.hash === '#review';
  return {read, load, valid, canArchive, localFile:()=>localFile, mediaRevision:()=>mediaRevision, refresh, error, reportText, retry, recall, forJob, fromShot:()=>capture(shot())};
}
