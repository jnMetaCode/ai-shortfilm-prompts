// A session-only estimate. Never queue a task or alter a take from a plan.
function createTrialPlan(parent,{t,board,forecast,download,reason}) {
  const el=studioNode,button=studioButton;
  const title=t('下一部制片计划','Plan the next shoot','次作の制作計画');
  const root=el(parent,'details','','trial-plan');
  el(root,'summary',title);
  const rules=t('按当前故事板每镜计划一条回片。优先安排有返工记录、历史同类问题或前检提示的镜头，开拍前先处理提示。默认优先选择可估价、至少验收 3 次且有通过记录的模型，按（通过数 + 1）÷（已判定数 + 2）排序。可逐镜更换。每种模型独立合计，费用按历史均值估算。计划不会创建任务。',
    'Plan one return per shot. Check retries, recurring issues and preflight warnings first. Defaults require a cost estimate, 3 reviews and at least one pass, ranked by (passes + 1) / (decisions + 2). Change the model per shot. Historical costs are subtotaled per model. No tasks are created.',
    '各カット1本の受領を予定し、再試行・過去の共通課題・事前確認を優先します。見積可能で判定3回以上かつ合格実績のあるモデルを（合格数＋1）÷（判定数＋2）で並べます。カットごとに変更可能。費用は履歴からモデル別に集計し、タスクは作成しません。');
  el(root,'p',rules);
  const start=button(root,t('读取当前故事板','Use current storyboard','現在の絵コンテを使用'),build,'plan-build');
  const save=button(root,t('导出计划','Export plan','計画を書き出す'),()=>{
    if (text && !demo) download('trial-plan',text,'txt','text/plain;charset=utf-8');
  },'plan-export');
  const summary=el(root,'p','','plan-summary');
  summary.setAttribute('role','status');
  const list=el(root,'div','','plan-shots');
  const skipped=el(root,'p','','plan-skipped');
  let data,demo=false,text='',revision;
  const unknown=t('待选择','Choose a model','未選択');
  const shot=t('镜头','Shot','カット');
  const number=i=>String(i+1).padStart(2,'0');
  function reset() {
    text='';
    save.disabled=true;
    list.replaceChildren();
    summary.textContent=skipped.textContent='';
  }
  function current() {
    const b=board.read();
    if (!b || board.isBlank()) return [];
    const checks=board.findings();
    return board.delivery().rows.map(({i,action,passed,group,pick,stale})=>{
      const s=b.shots[i];
      const skip=s.job?t('已有任务','Existing task','タスクあり'):passed?t('已通过','Passed','合格'):
        s.takes?.length && group!=='revise'?t('先选用或验收','Select or review first','先に採用・確認'):'';
      const tags={camera:'frame',caption:'audio',cut:'continuity',profile:'subject'};
      const codes=checks[i].map(f=>tags[f.code] || f.code);
      if (pick && !stale) codes.push(...clipInspection.lessonTopics(t,pick.assessment).map(f=>f.field));
      for (const j of s.failures || []) codes.push('job-'+(j.cause || 'unknown'));
      return {i,action,skip,codes,retry:!!s.failures?.length || group==='revise',warnings:checks[i].length};
    });
  }
  function build() {
    reset();
    const rows=demo?[
      {i:0,action:t('表面光线移动','Light crosses the dial','文字盤を横切る光'),codes:[],warnings:0},
      {i:1,action:t('手指转动表冠','Turn the crown','竜頭を回す'),codes:['action'],warnings:0},
      {i:2,action:t('正面定格','Hold the front view','正面で静止'),codes:['frame'],warnings:0}
    ]:current();
    if (!rows.length) {
      summary.textContent=t('请先在故事板添加镜头。','Add shots to the storyboard first.','先に絵コンテにカットを追加してください。');
      return;
    }
    const groups=data.models.filter(g=>g.name && g.closed);
    const score=g=>g.passed>0 && g.assessed>=3 && forecast(g,1).value?(g.passed+1)/(g.assessed+2):0;
    groups.sort((a,b)=>score(b)-score(a) || b.assessed-a.assessed);
    skipped.textContent=rows.filter(r=>r.skip).map(r=>number(r.i)+' · '+r.skip).join(' / ');
    const active=rows.filter(r=>!r.skip);
    for (const row of active) row.risk=data.risks.find(r=>row.codes.includes(r.code));
    const priority=r=>[Number(!!r.retry),r.risk?.where.length || 0,r.warnings];
    active.sort((a,b)=>{
      const x=priority(a),y=priority(b);
      return y[0]-x[0] || y[1]-x[1] || y[2]-x[2] || a.i-b.i;
    });
    for (const r of active) {
      const box=el(list,'article');
      r.title=shot+' '+number(r.i)+' · '+r.action;
      el(box,'strong',r.title);
      r.note=[r.retry && t('优先复试','Retest first','再試行を優先'),
        r.warnings && t('先检查','Preflight first','事前確認')+' × '+r.warnings,
        r.risk && r.risk.label+' · '+board.quality.tip(r.risk.code)].filter(Boolean).join(' / ');
      if (r.note) el(box,'p',r.note);
      const select=el(box,'select','','plan-model-'+number(r.i));
      select.setAttribute('aria-label',r.title);
      select.add(new Option(unknown,''));
      for (const [i,g] of groups.entries()) select.add(new Option(g.name+' · '+g.passed+'/'+g.assessed,String(i)));
      if (groups.length && score(groups[0])) select.value='0';
      select.onchange=update;
      r.select=select;
      r.cost=el(box,'span');
    }
    function update() {
      const counts=new Map(),lines=[];
      let missing=0;
      for (const r of active) {
        const g=groups[r.select.value];
        const price=g?forecast(g,1):null;
        if (price?.value) counts.set(g,(counts.get(g)||0)+1);
        else missing++;
        r.cost.textContent=price?.value || (price?reason[price.reason]:unknown);
        lines.push([r.title,r.note,g?.name,r.cost.textContent].filter(Boolean).join(' · '));
      }
      const totals=[t('计划回片','Planned returns','予定受領')+' × '+active.length,
        ...[...counts].map(([g,n])=>g.name+' × '+n+' · '+forecast(g,n).value),
        missing && t('待估价','Unpriced','見積待ち')+' × '+missing].filter(Boolean).join(' / ');
      summary.textContent=totals;
      text=[title,rules,totals,...lines,skipped.textContent].join('\n');
      save.disabled=demo || !active.length;
    }
    update();
  }
  return {
    load(analysis,simulated) {
      data=analysis;demo=simulated;reset();
      start.hidden=save.hidden=demo;
      if (demo) build();
    },
    refresh(value) {
      if (revision!==value && !demo && text) {
        reset();
        summary.textContent=t('项目已更新，请重新读取故事板。','Project changed. Reload the storyboard.','作品が更新されました。再読み込みしてください。');
      }
      revision=value;
    }
  };
}
