// A File is associated with one live shot object, never an array position or a saved project.
function clipReel({t,series=false,pauseStills,review,download}) {
  const el=studioNode,button=studioButton;
  const id=part=>(series?'series-clips-':'clips-')+part;
  const root=document.createElement('details');
  root.className='clip-reel';
  root.id=id('panel');
  const title=el(root,'summary');
  const example=series?'EP01-01.mp4, EP02-01.mp4':'01.mp4, 02.mp4';
  el(root,'p',t('逐镜选片，或按显示的镜序命名后批量导入。仅在本页本次分镜保留。按原片时长播放，跳过缺片，字幕按比例预览。切换项目或替换分镜后需重新选片。',
    'Choose files per shot or batch by displayed shot number. Play original lengths, skip gaps and scale captions for preview. Files stay in this session. Reattach after replacing a board or switching projects.',
    'カットごとに選ぶか、表示番号で一括読込。元の尺で再生し、動画のない箇所は飛ばして字幕を比例表示します。動画は一時利用です。作品や絵コンテの切替後は再選択してください。')+' '+example);
  const tools=el(root,'div');
  tools.className='studio-tools';
  const input=el(tools,'input','',id('files'));
  Object.assign(input,{type:'file',multiple:true,hidden:true,accept:'video/*'});
  button(tools,t('按镜序批量选片','Match numbered files','番号で一括読込'),()=>input.click(),id('pick'));
  const run=button(tools,t('▶ 从头连播','▶ Play in order','▶ 連続再生'),()=>playNext(-1),id('run'));
  const next=button(tools,t('下一段','Next clip','次の動画'),()=>playNext(active),id('next'));
  if (review) button(tools,t('把试片区视频用于当前镜头','Attach review video to active shot','試写の動画を選択カットに使用'),()=>{
    const file=review.localFile();
    if (!file) {status.textContent=t('请先在试片区选择本地视频。','Choose a local video in Review first.','先に試写で動画を選んでください。');return;}
    assign([[rows[selected],file]]);
  },id('review'));
  const clear=button(tools,t('清空选片','Clear clips','選択を解除'),()=>{
    if (!confirm(t('解除全部本地视频关联？','Detach all clips?','すべての動画を解除しますか？'))) return;
    files.clear();stop();render();
  },id('clear'));
  const status=el(root,'p','',id('status'));
  status.setAttribute('role','status');
  const cut=roughCut(root,{t,id,download,series,read:()=>({rows,files})});
  const stage=el(root,'div');
  stage.className='clip-screen';
  const subtitle=el(root,'div','',id('subtitle'));
  subtitle.className='clip-text';
  const list=el(root,'div','',id('list'));
  list.className='clip-list';
  const files=new Map();
  let rows=[],active=-1,selected=0,video,url,continuing=false;
  const failed=t('此片无法播放，请更换文件或跳到下一段。','Cannot play this file. Replace it or skip to the next clip.','再生できません。交換するか次へ進んでください。');
  function stop() {
    const old=video;
    video=undefined;
    if (old) {
      old.onloadedmetadata=old.ontimeupdate=old.onended=old.onerror=old.onplay=null;
      if (!old.paused) old.pause();
      old.removeAttribute('src');
      old.remove();
    }
    if (url) URL.revokeObjectURL(url);
    url=undefined;
    active=-1;
    status.textContent=subtitle.textContent='';
    next.disabled=true;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  }
  function pause() {continuing=false;if (video && !video.paused) video.pause();}
  document.addEventListener('desk-leave',pause);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  window.addEventListener('pagehide',stop);
  root.ontoggle=()=>{if (!root.open) pause();};
  const following=i=>rows.findIndex(({shot},j)=>j>i && files.has(shot));
  function playNext(i) {
    const index=following(i);
    if (index>=0) play(index);
    else {
      next.disabled=true;
      status.textContent=t('连播结束','Playback finished','再生終了');
      subtitle.textContent='';
    }
  }
  function play(index) {
    const {shot,code}=rows[index],file=files.get(shot);
    if (!file) return;
    const muted=video?.muted ?? true;
    stop();
    pauseStills();
    active=index;
    continuing=true;
    next.disabled=following(index)<0;
    list.children[index].setAttribute('aria-current','true');
    const v=video=el(stage,'video','',id('video'));
    Object.assign(v,{controls:true,muted,playsInline:true});
    v.setAttribute('aria-label',code);
    const target=code+' · '+t('计划','Plan','予定')+' '+shot.seconds+' s';
    status.textContent=target;
    let cues=[];
    v.onloadedmetadata=()=>{
      if (video!==v || !Number.isFinite(v.duration) || v.duration<=0) return;
      status.textContent=target+' · '+t('实长','Actual','実尺')+' '+v.duration.toFixed(3)+' s';
      cues=boardDirector.track([shot],[[0,v.duration]]);
      v.ontimeupdate();
    };
    v.ontimeupdate=()=>{
      if (video!==v) return;
      const ms=Math.round(v.currentTime*1000);
      subtitle.textContent=cues.find(c=>ms>=c.start && ms<c.end)?.text || '';
    };
    v.onplay=()=>{if (video===v) {continuing=true;pauseStills();}};
    v.onended=()=>{if (video===v && continuing) playNext(index);};
    v.onerror=()=>{
      if (video!==v) return;
      const more=following(index)>=0;
      stop();active=index;next.disabled=!more;
      status.textContent=code+' · '+failed;
    };
    const blocked=()=>{
      if (video===v) status.textContent=code+' · '+t('请使用视频控件开始播放。','Use the player controls to start.','動画の再生ボタンを押してください。');
    };
    try {
      url=URL.createObjectURL(file);
      v.src=url;
      v.play()?.catch(blocked);
    } catch {blocked();}
  }
  const valid=file=>file && file.size>0 && (/^video\//i.test(file.type) || (!file.type && /\.(mp4|m4v|mov|webm|ogv)$/i.test(file.name)));
  function assign(pairs) {
    const seen=new Set();
    for (const [row,file] of pairs) {
      if (!row || !rows.includes(row) || !valid(file) || seen.has(row)) {
        status.textContent=t('文件无效、镜号重复或找不到镜头。本次未导入。','Invalid file, duplicate or unknown shot number. Nothing imported.','形式または番号が無効・重複のため取り込みませんでした。')+' '+example;
        return;
      }
      seen.add(row);
    }
    if (pairs.some(([r])=>files.has(r.shot)) && !confirm(t('替换已关联的视频？','Replace attached clips?','関連付けた動画を置き換えますか？'))) return;
    stop();
    for (const [{shot},file] of pairs) files.set(shot,file);
    render();
  }
  input.onchange=()=>{
    const batch=Array.from(input.files);
    input.value='';
    if (!batch.length) return;
    const codes=new Map(rows.map(r=>[r.code,r]));
    assign(batch.map(file=>[codes.get(file.name.replace(/\.[^.]+$/,'').toUpperCase()),file]));
  };
  function captions() {
    rows.forEach(({shot},i)=>{
      const node=list.children[i]?.firstChild;
      if (node) node.textContent=rows[i].code+(shot.source?' ['+shot.source.id+']':'')+' · '+shot.action.slice(0,60)+' · '+shot.seconds+' s';
    });
  }
  function render() {
    title.textContent=t('本地试片连播','Local clip playlist','ローカル動画の連続再生')+' · '+files.size+'/'+rows.length;
    run.disabled=clear.disabled=!files.size;
    cut.refresh();
    list.replaceChildren();
    rows.forEach((row,i)=>{
      const f=files.get(row.shot),line=el(list,'div');
      el(line,'strong');
      const picker=el(line,'input','',id('file-'+i));
      Object.assign(picker,{type:'file',accept:'video/*',hidden:true});
      picker.onchange=()=>{
        const file=picker.files[0];
        picker.value='';
        if (file) assign([[row,file]]);
      };
      const choose=button(line,f?t('更换','Replace','交換'):t('选片','Choose clip','動画選択'),()=>picker.click());
      choose.setAttribute('aria-label',row.code+' · '+choose.textContent);
      if (!f) return;
      button(line,'▶ '+f.name,()=>play(i),id('play-'+i));
      button(line,t('解除','Detach','解除'),()=>{stop();files.delete(row.shot);render();},id('remove-'+i));
    });
    captions();
  }
  function bind(entries,at=0) {
    stop();
    rows=entries;
    selected=at;
    const keep=new Set(rows.map(r=>r.shot));
    for (const shot of files.keys()) if (!keep.has(shot)) files.delete(shot);
    render();
  }
  // Only transfer across known copy-on-write edits, never across project loads.
  function transfer(next,sameOrder=false) {
    const ids=new Map(next.filter(s=>s.source).map(s=>[s.source.id,s]));
    rows.forEach(({shot},i)=>{
      const target=sameOrder?next[i]:shot.source && ids.get(shot.source.id);
      if (target && files.has(shot)) files.set(target,files.get(shot));
    });
  }
  return {root,bind,pause,captions,transfer};
}
