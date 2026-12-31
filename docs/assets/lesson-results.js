// Confirmed applications belong to a shot. Library summaries are opt-in copies,
// keyed by application ID. Neither source participates in production billing.
window.lessonResults=(()=>{
  const routes=['memo','prompt','rework'];
  const outcomes=['pending','fixed','remains','unclear'];
  const short=value=>typeof value==='string' && value.length<=120 && !/[\r\n]/.test(value);
  const key=item=>item.track || item.id || 'timing-sample';
  function valid(u,copy) {
    return !!u && shotTakes.validLink(u.id) && routes.includes(u.route) && outcomes.includes(u.result) &&
      [u.model,u.cost,u.base].every(short) && Object.keys(u).length===(copy?6:8) &&
      (copy || (shotTakes.validLink(u.lesson) && short(u.label) && u.label.trim() &&
       (u.route!=='rework' || (!u.model && !u.cost && u.result==='pending'))));
  }
  function history(items) {
    return Array.isArray(items) && items.every(u=>valid(u,true)) && new Set(items.map(u=>u.id)).size===items.length;
  }
  function board(shots) {
    const seen=new Set();
    return shots.every(s=>s?.lessonUses===undefined || (Array.isArray(s.lessonUses) && s.lessonUses.every(u=>{
      if (!valid(u,false) || seen.has(u.id)) return false;
      seen.add(u.id);
      return true;
    })));
  }
  function append(next,item,route,id=shotTakes.newLink()) {
    const label=Array.from(item.method.trim().replace(/\s+/g,' ')).slice(0,60).join('');
    next.lessonUses=[{lesson:key(item),label,id,route,result:'pending',model:'',cost:'',base:''},...(next.lessonUses || [])];
  }
  // Follow failed retries within the same shot only. A missing charge or a
  // duplicate provider receipt makes the whole comparison indeterminate.
  function resolve(shot,use,charges) {
    const {id,route,result,model,cost,base}=use;
    if (route!=='rework') return {id,route,result,model,cost,base};
    const failed=new Map((shot.failures || []).map(j=>[j.key,j]));
    const chain=[],seen=new Set();
    let ref=id;
    while (failed.has(ref) && !seen.has(ref)) {
      seen.add(ref);
      chain.push(ref);
      ref=failed.get(ref).retryKey;
    }
    const take=ref && shot.takes?.find(v=>v.job?.key===ref);
    const last=take || (ref && shot.job?.key===ref && shot.job);
    if (last) chain.push(ref);
    const amounts=chain.map(k=>charges.get(k));
    const units=new Set(amounts.map(m=>m?.unit).filter(Boolean));
    const known=last && units.size<=1 && amounts.every(m=>m && ['ok','zero'].includes(m.status));
    const sum=known?amounts.reduce((n,m)=>n+(m.amount || 0n),0n):0n;
    const total=known?(units.size?productionLog.decimal(sum)+' '+[...units][0]:'0'):'';
    return {id,route,result:take?.reworkResult || 'pending',base,cost:total,
      model:(last?.model || '').replace(/[\r\n]+/g,' ').trim().slice(0,120)};
  }
  function difference(u) {
    if (!['fixed','remains'].includes(u.result)) return;
    const a=productionLog.parse(u.base),b=productionLog.parse(u.cost);
    if (![a,b].every(m=>['ok','zero'].includes(m.status)) || (a.unit && b.unit && a.unit!==b.unit)) return;
    return {unit:a.unit || b.unit || '',amount:(a.amount || 0n)-(b.amount || 0n)};
  }
  function create({t,current,ledger,download,changed,select}) {
    const el=studioNode,button=studioButton;
    const title=t('经验效果追踪','Lesson outcomes','ノウハウの効果');
    const names={
      memo:t('复核清单','Checklist','確認メモ'),prompt:t('字段替换','Field edit','項目の変更'),rework:t('返工任务','Rework task','修正タスク'),
      pending:t('待核对','Pending','未確認'),fixed:t('有效','Worked','有効'),remains:t('无效','Did not work','効果なし'),unclear:t('无法判断','Inconclusive','判断不能')
    };
    const fields={
      model:t('实际模型与设置','Actual model and settings','実際のモデルと設定'),
      base:t('预计不用此法的返工费用','Estimated rework cost without this method','未使用時の手直し費用見込み'),
      cost:t('实际返工费用','Actual rework cost','実際の手直し費用')
    };
    const hint=t('有效率 = 有效 ÷（有效 + 无效）。预计节省 = 未采用时的预计费用 − 实际费用。仅统计有明确结论且单位一致的金额，负值代表超支。零费用填 0，未知留空。各次估算可能涉及同一笔费用，不计入项目账单。',
      'Rate = worked / conclusive uses. Estimated savings = expected cost without the method minus actual cost. Only conclusive, comparable pairs count. Negative means overrun. Enter 0 for free or leave unknown costs blank. Estimates can overlap and never affect billing.',
      '有効率は有効件数を判定済み件数で割った値です。推定削減額は未使用時の見込みから実費を引きます。判定済みで同じ単位の費用のみ集計し、負数は超過です。無料は0、不明は空欄。重複し得るため会計には加算しません。');
    const money=(n,unit)=>(n<0n?'−':'')+productionLog.decimal(n<0n?-n:n)+(unit?' '+unit:'');
    const saving=t('预计节省','Estimated savings','推定削減額');
    const noModel=t('未填模型','Model unspecified','モデル未入力');
    const scope=t('本项目','This project','この作品');
    function summary(rows) {
      const counts={pending:0,fixed:0,remains:0,unclear:0},sum=new Map();
      let compared=0;
      for (const row of rows) {
        counts[row.result]++;
        const delta=difference(row);
        if (!delta) continue;
        compared++;
        sum.set(delta.unit,(sum.get(delta.unit)||0n)+delta.amount);
      }
      const n=counts.fixed+counts.remains;
      const rate=n?counts.fixed+'/'+n+' ('+Number((100*counts.fixed/n).toFixed(1))+'%)':'—';
      return [t('使用','Uses','使用')+' '+rows.length,...outcomes.map(k=>names[k]+' '+counts[k]),
        t('有效率','Success rate','有効率')+' '+rate,
        saving+' '+([...sum].map(([unit,value])=>money(value,unit)).join(' / ') || '—')+
        ' ('+t('可比','comparable','比較可能')+' '+compared+'/'+rows.length+')'].join(' · ');
    }
    function grouped(rows) {
      const groups=new Map();
      for (const u of rows) {
        const k=u.model.trim() || noModel;
        if (!groups.has(k)) groups.set(k,[]);
        groups.get(k).push(u);
      }
      return [summary(rows),...[...groups].map(([k,list])=>k+' · '+summary(list))].join('\n');
    }
    function records() {
      const b=current().board;
      if (!b?.shots.some(s=>s.lessonUses?.length)) return [];
      const charges=new Map(ledger.records(b).filter(r=>r.job).map(r=>[r.job.key,r.money]));
      return b.shots.flatMap((s,i)=>(s.lessonUses || []).map(use=>({use,i,row:resolve(s,use,charges)})));
    }
    function merged(item,all=records()) {
      const rows=new Map((item.history || []).map(u=>[u.id,u]));
      const here=all.filter(r=>r.use.lesson===key(item));
      for (const {row} of here) rows.set(row.id,row);
      return {here:here.length,rows:[...rows.values()]};
    }
    function line(row) {
      const d=difference(row);
      const unknown=t('未知','Unknown','不明');
      const hint=d ? money(d.amount,d.unit) :
        row.result==='pending' || row.result==='unclear' ? t('等待明确判定','Awaiting a conclusion','判定待ち') :
        row.route==='rework' && !row.cost ? t('核对重试费用、单位及重复编号','Check retry costs, units and duplicate IDs','再試行の費用・単位・重複IDを確認') :
        !row.cost.trim() || !row.base.trim() ? t('缺少对照金额','Incomplete cost pair','比較金額が不足') :
        t('核对金额格式与单位','Check cost format and units','金額の形式と単位を確認');
      return [names[row.route],names[row.result],row.model || noModel,fields.base+' '+(row.base.trim() || unknown),
        fields.cost+' '+(row.cost.trim() || unknown),saving+' '+hint].join(' · ');

    }
    function groups(all) {
      const byLesson=new Map();
      for (const r of all) {
        if (!byLesson.has(r.use.lesson)) byLesson.set(r.use.lesson,[]);
        byLesson.get(r.use.lesson).push(r);
      }
      return [...byLesson.values()];
    }
    function report() {
      const all=records();
      if (!all.length) return '';
      return [title+' · '+scope,hint,...groups(all).map(items=>[
        items[0].use.label,grouped(items.map(r=>r.row)),...items.map(r=>String(r.i+1).padStart(2,'0')+' · '+line(r.row))
      ].join('\n'))].join('\n\n');
    }
    const root=document.createElement('details');
    root.id='lesson-results';
    const head=el(root,'summary');
    el(root,'p',hint);
    el(root,'p',t('按本镜逐次复核，费用请带单位，如 3 CNY。返工任务自动沿用回片判定、最终模型及本次重试链的费用。清单和字段替换需手填。',
      'Review each use on this shot. Include units, e.g. 3 CNY. Rework tasks use the returned decision, final model and all linked retry costs. Enter checklist and field results manually.',
      'このカットでの使用ごとに確認します。費用は3 CNYなど単位付きで入力。修正タスクは受領版の判定、最終モデル、再試行を含む費用を反映。メモと項目変更は手入力です。'));
    const total=el(root,'p','','lesson-total');
    const breakdown=el(root,'details','','lesson-breakdown');
    el(breakdown,'summary',t('按经验和模型查看，点击镜号复核','By lesson and model. Select a shot to review.','項目・モデル別に確認。カット番号で移動。'));
    const byLesson=el(breakdown,'div');
    let previous='';
    function showGroups(all) {
      if (!breakdown.open) return;
      const value=JSON.stringify(all.map(r=>[r.i,r.use.label,r.row]));
      if (value===previous) return;
      previous=value;
      byLesson.replaceChildren();
      for (const items of groups(all)) {
        const row=el(byLesson,'section');
        el(row,'strong',items[0].use.label);
        el(row,'pre',grouped(items.map(r=>r.row)));
        const tools=el(row,'div');tools.className='studio-tools';
        for (const i of new Set(items.map(r=>r.i))) button(tools,String(i+1).padStart(2,'0'),()=>{
          select(i);
          root.open=true;
          uses.scrollIntoView?.({block:'nearest'});
        });
      }
    }
    breakdown.ontoggle=()=>showGroups(records());
    const exportBtn=button(root,t('导出本项目效果报告','Export project outcomes','作品の効果を書き出す'),()=>{
      const text=report();
      if (text) download('lesson-results',text,'txt','text/plain;charset=utf-8');
    },'lesson-report');
    const uses=el(root,'div','','lesson-uses');
    const live=new Map();
    function refresh(all=records()) {
      const shot=current().shot;
      head.textContent=title+' · '+t('本镜','Shot','カット')+' '+(shot?.lessonUses?.length || 0)+' / '+scope+' '+all.length;
      showGroups(all);
      root.hidden=exportBtn.disabled=!all.length;
      total.textContent=scope+' · '+summary(all.map(r=>r.row));
      for (const {use,row} of all) {
        const target=live.get(use);
        if (target) target.textContent=line(row);
      }
      return all;
    }
    function reset() {
      const {shot,code}=current();
      live.clear();uses.replaceChildren();
      (shot?.lessonUses || []).forEach((use,index)=>{
        const box=el(uses,'section'),prefix='lesson-use-'+index+'-';
        el(box,'strong',code+' · '+names[use.route]+' · '+use.label);
        const info=el(box,'p');live.set(use,info);
        const controls=el(box,'div');controls.className='shot-fields';
        if (use.route!=='rework') {
          const state=el(el(controls,'label',t('复用效果','Result','効果')),'select','',prefix+'result');
          for (const k of outcomes) state.add(new Option(names[k],k));
          state.value=use.result;
          state.onchange=()=>{use.result=state.value;changed();};
        }
        for (const k of Object.keys(fields)) {
          if (use.route==='rework' && k!=='base') continue;
          const input=studioField(controls,fields[k],use[k],value=>{use[k]=value;},prefix+k);
          input.maxLength=120;
        }
      });
      refresh();
    }
    return {root,reset,refresh,report,merged,grouped};
  }
  return {key,append,history,board,create};
})();
