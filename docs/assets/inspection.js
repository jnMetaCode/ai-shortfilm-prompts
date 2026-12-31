// A manual decision and an optional, explicitly captured technical snapshot.
// Never read pixels, upload footage or retain an object URL or filename.
window.clipInspection=(()=>{
  const checks=['subject','action','frame','continuity','audio'];
  const ratios=['','16:9','9:16','1:1','4:3'];
  const states=['pending','pass','fix','skip'];
  const positive=n=>Number.isFinite(n) && n>0;
  const validClip=c=>c && positive(c.seconds) && positive(c.width) && positive(c.height) &&
    Number.isInteger(c.width) && Number.isInteger(c.height) && Object.keys(c).length===3;
  const valid=a=>a===undefined || !!(a && typeof a==='object' && !Array.isArray(a) &&
    Object.keys(a).every(k=>checks.includes(k)?states.includes(a[k]):
      k==='clip'?validClip(a.clip):k==='target'?positive(a.target) && a.target<=600:
      k==='ratio'?ratios.includes(a.ratio):false));
  const labels=t=>({
    subject:t('人物、服装与道具','Cast, clothing and props','人物・衣装・小道具'),
    action:t('动作和接触点','Action and contact','動作・接触'),
    frame:t('构图与运镜','Framing and camera','構図・カメラ'),
    continuity:t('前后镜衔接','Continuity','カットのつながり'),
    audio:t('对白与字幕','Dialogue and captions','セリフ・字幕'),
    pending:t('待核对','Pending','未確認'),pass:t('通过','Pass','合格'),
    fix:t('需修改','Revise','要修正'),skip:t('不适用','N/A','対象外')
  });
  function specsIssues(t,a) {
    const c=a?.clip;
    if (!c) return [];
    const warnings=[];
    if (a.target && Math.abs(c.seconds-a.target)>.1+1e-9)
      warnings.push({code:'timing',field:'duration',message:t('时长偏差超过 0.1 秒','Duration differs by over 0.1 s','尺の差が0.1秒超')});
    if (a.ratio) {
      const [x,y]=a.ratio.split(':').map(Number);
      if (Math.abs(c.width*y/(c.height*x)-1)>.01)
        warnings.push({code:'camera',field:'ratio',message:t('画幅偏差超过 1%','Aspect ratio differs by over 1%','縦横比の差が1%超')});
    }
    return warnings;
  }
  const issues=(t,a)=>specsIssues(t,a).map(f=>f.message);
  function lessonTopics(t,a) {
    const topic={subject:'profile',action:'action',frame:'camera',continuity:'cut',audio:'caption'};
    const l=labels(t);
    return [...checks.filter(k=>a?.[k]==='fix').map(k=>({code:topic[k],field:k,message:l.fix+' · '+l[k]})),...specsIssues(t,a)];
  }
  function verdict(a) {
    if (checks.some(k=>a?.[k]==='fix')) return 'fix';
    if (checks.some(k=>!a?.[k] || a[k]==='pending') || !checks.some(k=>a[k]==='pass')) return 'pending';
    return 'pass';
  }
  const specs=c=>c.width+' × '+c.height+' · '+c.seconds.toFixed(3)+' s';
  function measurements(t,a) {
    const c=a?.clip;
    return [a?.target && t('目标 ','Target ','目標 ')+a.target+' s',a?.ratio,
      c && specs(c)].filter(Boolean);
  }
  function summary(t,a) {
    return [t('人工验收','Manual review','目視確認'),labels(t)[verdict(a)],
      ...measurements(t,a),...issues(t,a)].join(' · ');
  }
  function report(t,a) {
    if (!a) return '';
    const l=labels(t);
    return [summary(t,a),...checks.map(k=>l[k]+' · '+l[a[k] || 'pending'])].join('\n');
  }
  function fixes(t,a) {
    const l=labels(t);
    return checks.filter(k=>a?.[k]==='fix').map(k=>l[k]);
  }
  function selection(t,shot,now) {
    const pick=shot.takes?.find(v=>v.chosen);
    if (!pick) {
      const text=shot.takes?.length ? t('未选用版本','No take selected','採用版なし') :
        t('待试片','No take yet','試写待ち');
      return {passed:false,text,reason:text,group:'unpicked'};
    }
    const a=pick.assessment;
    const reasons=issues(t,a), l=labels(t);
    const revision=shotTakes.reason(t,pick,now);
    if (revision) reasons.unshift(revision);
    if (pick.reworkResult==='remains') reasons.push(t('原问题仍存在','Original issue remains','元の問題が未解決'));
    if (pick.reworkResult==='unclear') reasons.push(t('原问题待复核','Original issue needs review','元の問題を再確認'));
    const problems=fixes(t,a);
    if (problems.length) reasons.unshift(l.fix+' · '+problems.join(' / '));
    const group=reasons.length ? 'revise' : verdict(a)==='pass' ? 'pass' : 'pending';
    if (group==='pending') {
      const missing=checks.filter(k=>!a?.[k] || a[k]==='pending');
      reasons.push(l.pending+(missing.length?' · '+missing.map(k=>l[k]).join(' / '):''));
    }
    const passed=group==='pass';
    const reason=passed ? l.pass : reasons.join(' · ');
    const text=['V'+pick.id,reason,...measurements(t,a),
      !a?.clip && t('未记录视频规格','Clip specs not recorded','映像の仕様は未記録')].filter(Boolean).join(' · ');
    return {passed,text,reason,group,pick,stale:!!revision};
  }
  function editor(parent,{t,changed,video,attached,markers}) {
    const el=studioNode,l=labels(t);
    const root=el(parent,'div','','review-inspection');
    el(root,'h3',t('试片验收','Take inspection','試写チェック'));
    el(root,'p',t('逐项看过再判断。记录规格只保存分辨率与时长，不分析画面。','Review each item yourself. Capture stores dimensions and duration only.','映像は目視で確認します。記録するのは解像度と尺のみです。'));
    const fields={};
    const row=el(root,'div');
    row.className='inspection-grid';
    function choice(key,title,options) {
      const select=el(el(row,'label',title),'select','','inspect-'+key);
      for (const [value,text] of options) el(select,'option',text).value=value;
      fields[key]=select;
      select.onchange=()=>{refresh();changed();};
    }
    choice('ratio',t('目标画幅','Target ratio','目標の縦横比'),ratios.map(r=>[r,r || t('不限','Any','指定なし')]));
    for (const k of checks) choice(k,l[k],states.map(v=>[v,l[v]]));
    const line=el(root,'p','','inspect-summary');
    line.setAttribute('role','status');
    let clip,target;
    const current=()=>{
      const c={width:video.videoWidth,height:video.videoHeight,seconds:video.duration};
      return attached() && validClip(c) ? c : undefined;
    };
    const capture=studioButton(root,t('记录本片规格','Capture clip specs','映像の仕様を記録'),()=>{
      const c=current();
      if (!c) return;
      clip=c;changed();
    },'inspect-capture');
    const erase=studioButton(root,t('移除规格','Remove specs','仕様を削除'),()=>{clip=undefined;changed();},'inspect-clear');
    const warn=el(root,'p','','inspect-warnings');
    warn.setAttribute('role','status');
    function read() {
      const a={};
      for (const [key,field] of Object.entries(fields)) if (field.value && field.value!=='pending') a[key]=field.value;
      if (clip) a.clip={...clip};
      if (target) a.target=target;
      return Object.keys(a).length ? a : undefined;
    }
    function load(a) {
      clip=a?.clip;
      target=a?.target;
      for (const [key,field] of Object.entries(fields)) field.value=a?.[key] || (key==='ratio'?'':'pending');
    }
    function compatible() {
      const live=current();
      return !!(video.readyState && live && (!clip || specs(live)===specs(clip)));
    }
    function inRange() {
      const length=(current() || clip)?.seconds;
      // Markers are displayed in milliseconds, including a rounded end frame.
      return !length || markers().every(n=>n.time.valueAsNumber<=Math.round(length*1000)/1000);
    }
    function lock(value) {
      for (const field of Object.values(fields)) field.disabled=value;
      if (value) capture.disabled=true;
      erase.disabled=value;
    }
    function refresh() {
      const live=current(),a=read();
      line.textContent=summary(t,a);
      line.dataset.verdict=verdict(a);
      erase.hidden=!clip;
      capture.disabled=!live || (clip && specs(live)===specs(clip));
      const messages=[];
      if (live && clip && specs(live)!==specs(clip))
        messages.push(t('当前视频与已记录的规格不同，请复核。','This clip differs from the recorded specs. Review it.','現在の映像と記録済みの仕様が異なります。'));
      if (live && !capture.disabled) messages.push(...issues(t,{...a,clip:live}));
      if (!inRange())
        messages.push(t('有时间点超出片长。','A marker is past the end.','尺を超える時刻があります。'));
      warn.textContent=messages.join(' · ');
    }
    return {read,load,refresh,compatible,inRange,lock,setTarget:value=>{target=value;}};
  }
  return {valid,verdict,report,issues,selection,editor,fixes,lessonTopics};
})();
