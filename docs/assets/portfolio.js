// Compare independent snapshots in memory. Do not restore them into the editor,
// scan local drafts, or carry scripts, media and provider notes into reports.
window.projectPortfolio=(()=>{
  const normalize=lessonRecommendations.normalize;
  const number=i=>String(i+1).padStart(2,'0');
  const clean=s=>s.trim().replace(/\s+/g,' ');
  function extract(p) {
    const job=j=>j && ({key:j.key,ref:j.ref,rework:!!j.rework,state:j.state,cause:j.cause,
      retryKey:j.retryKey,model:j.model,cost:j.cost});
    const shots=p.storyboard.shots.map(s=>({
      job:job(s.job),failures:(s.failures || []).map(job),
      takes:(s.takes || []).filter(v=>!v.study || v.job).map(v=>({
        id:v.id,model:v.model,cost:v.cost,assessment:v.assessment,reworkResult:v.reworkResult,job:job(v.job)
      }))
    }));
    return {name:p.name,genre:p.genre,shots};
  }
  // Each collision quarantines every matching attempt. Never choose a winner
  // by file order. Failed and returned attempts use the same identity rules.
  function analyze(items,ledger,t) {
    const keys=new Map(),refs=new Map(),models=new Map(),risks=new Map();
    const add=(map,key)=>{if (key) map.set(key,(map.get(key)||0)+1);};
    const projects=items.map(item=>{
      const rows=ledger.records(item).filter(productionQuality.finished);
      for (const r of rows) {add(keys,r.job.key);add(refs,r.ref);}
      return {item,rows,conflicts:[],closed:0,failed:0};
    });
    for (const [i,project] of projects.entries()) {
      const excluded=new Set();
      const usable=[];
      for (const r of project.rows) {
        const name=clean(r.model),key=normalize(name);
        if (!models.has(key)) models.set(key,{name,projects:new Set(),returns:new Set(),
          closed:0,received:0,assessed:0,passed:0,missing:0,duplicates:0,charges:[],reworks:[],units:new Set(),byProject:new Map()});
        const group=models.get(key);
        if (keys.get(r.job.key)>1 || refs.get(r.ref)>1 || r.money.status==='duplicate') {
          project.conflicts.push(number(r.i)+' · '+r.kind);
          group.duplicates++;
          excluded.add(r.job.key);
          continue;
        }
        usable.push(r);
        project.closed++;
        group.closed++;
        group.projects.add(i);
        group.charges.push(r);
        if (!group.byProject.has(i)) group.byProject.set(i,[]);
        group.byProject.get(i).push(r);
        if (r.money.status==='ok') group.units.add(r.money.unit);
        else if (r.money.status!=='zero') group.missing++;
        if (r.failure) {project.failed++;continue;}
        group.received++;
        group.returns.add(i);
        const v=r.entry;
        if (v.id===undefined) continue;
        const verdict=clipInspection.verdict(v.assessment);
        if (verdict==='fix' || clipInspection.issues(t,v.assessment).length || v.reworkResult==='remains') group.assessed++;
        else if (verdict==='pass' && v.reworkResult!=='unclear') {group.assessed++;group.passed++;}
      }
      const shots=project.item.shots.map(s=>({...s,takes:s.takes.filter(v=>!excluded.has(v.job?.key))}));
      const result=productionQuality.analyze({shots},usable,t);
      for (const shot of result.risks) for (const {r,extra} of shot.targets) {
        if (extra) models.get(normalize(r.model)).reworks.push(r);
      }
      for (const p of result.priorities) {
        if (!risks.has(p.code)) risks.set(p.code,{code:p.code,label:p.label,count:0,where:[]});
        const problem=risks.get(p.code);
        problem.count+=p.indices.size;
        problem.where.push('P'+number(i)+' · '+[...p.indices].sort((a,b)=>a-b).map(number).join(', '));
      }
    }
    return {projects,models:[...models.values()],risks:[...risks.values()].sort((a,b)=>
      b.where.length-a.where.length || b.count-a.count)};
  }
  // Total attempt cost per received clip, including failures. Round only the
  // final result to millionths. A unitless zero is compatible with any unit.
  function forecast(g,count) {
    if (!g.name) return {reason:'unnamed'};
    if (g.duplicates) return {reason:'duplicate'};
    if (g.missing) return {reason:'missing'};
    if (g.units.size>1) return {reason:'mixed'};
    if (g.returns.size<2 || g.received<3) return {reason:'few'};
    const sum=g.charges.reduce((n,r)=>n+(r.money.amount || 0n),0n);
    const numerator=sum*BigInt(count),den=BigInt(g.received);
    const total=(numerator+den/2n)/den;
    const unit=[...g.units][0];
    return {value:(total*den===numerator?'':'≈ ')+productionLog.decimal(total)+(unit?' '+unit:'')};
  }
  function sample() {
    const take=(key,model,cost,problem)=>({id:1,model:'DEMO '+model,cost:cost+' CNY',job:{key,ref:key},
      assessment:{subject:'pass',frame:'pass',action:'pass',continuity:'pass',audio:'skip',...(problem?{[problem]:'fix'}:{})}});
    return [
      {name:'DEMO 01',genre:'product-commercial',shots:[
        {failures:[{key:'a',ref:'a',state:'failed',cause:'service',model:'DEMO A',cost:'2 CNY',retryKey:'b'}],takes:[take('b','A',1,'action')]},
        {takes:[take('c','A',1)]},{takes:[take('d','B',1.5)]}]},
      {name:'DEMO 02',genre:'product-commercial',shots:[
        {takes:[take('e','A',2,'action')]},{takes:[take('f','B',1.5)]},{takes:[take('g','B',1.5,'frame')]}]}
    ];
  }
  function create({t,board,parse,genres,download,maxSize,snapshot}) {
    const el=studioNode,button=studioButton,get=id=>document.getElementById(id);
    const title=t('跨项目复盘','Compare projects','複数作品の振り返り');
    const examples=window.shortfilmEntry.get('portfolio')==='demo';
    const root=el(get('desk-home'),'section','','desk-portfolio');
    get('desk-samples').before(root);
    const heading=el(root,'h3',title);
    const open=button(get('desk-files'),title+' ↗',()=>{
      root.hidden=false;
      root.scrollIntoView?.({block:'start'});
      (simulated?demo:pick).focus({preventScroll:true});
    },'portfolio-open');
    if (examples) get('desk-home').prepend(root);
    root.hidden=!examples;
    open.setAttribute('aria-controls',root.id);
    el(root,'p',t('加入当前项目快照或多选同语言项目 JSON。只在此页分析，编辑后请移除旧快照再加入。刷新页面会清空列表。',
      'Add a snapshot or select project JSON files in this language. Remove and re-add edited snapshots. Reloading clears the list.',
      '現在の作品のスナップショットか同じ言語の作品JSONを追加。編集後は削除して再追加します。ページ更新で一覧は消えます。'));
    const controls=el(root,'div','','portfolio-controls');
    const files=el(controls,'input','','portfolio-files');
    Object.assign(files,{type:'file',multiple:true,accept:'.json,application/json',hidden:true});
    const pick=button(controls,t('添加项目 JSON','Add project JSON','作品JSONを追加'),()=>files.click(),'portfolio-import');
    const capture=button(controls,t('加入当前项目','Add current project','現在の作品を追加'),()=>append([snapshot()]),'portfolio-current');
    const demo=button(controls,'',()=>{
      if (!simulated) saved={genre:genre.value,target:target.value};
      simulated=!simulated;
      target.value=simulated?'6':saved.target;
      refresh(simulated?'':saved.genre);
    },'portfolio-demo');
    const clear=button(controls,t('清空列表','Clear list','一覧を消去'),()=>{items=[];refresh();},'portfolio-clear');
    const status=el(root,'p','','portfolio-status');
    status.setAttribute('role','status');
    const members=el(root,'div','','portfolio-members');
    const results=el(root,'div','','portfolio-results');
    const options=el(results,'div','','portfolio-options');
    const genre=el(el(options,'label',t('题材','Genre','ジャンル')),'select','','portfolio-genre');
    const target=el(el(options,'label',t('计划回片数','Planned returns','予定受領数')),'input','','portfolio-target');
    Object.assign(target,{type:'number',min:'1',max:'9999',step:'1',value:'6'});
    const save=button(options,t('导出跨项目报告','Export comparison','比較を出力'),()=>{
      if (!simulated && report) download('project-comparison',report,'txt','text/plain;charset=utf-8');
    },'portfolio-export');
    const totals=el(results,'p','','portfolio-totals');
    const warn=el(results,'p','','portfolio-warnings');
    const modelTitle=t('模型与回片预算','Models and estimated cost','モデルと受領予算');
    const riskTitle=t('下次优先检查','Check first next time','次回の優先確認');
    el(results,'h4',modelTitle);
    const models=el(results,'div','','portfolio-models');
    el(results,'h4',riskTitle);
    const risks=el(results,'div','','portfolio-risks');
    const rules=t('预算 = 已结束任务实付合计（含失败）÷ 回片数 × 计划回片数。各模型分别试算同一目标。每组模型与设置至少在 2 个项目中共回片 3 次才估算。回片不代表验收通过。验收仅看已明确判定的归档任务。重复任务或外部编号全部排除，缺费用或单位混用时不估价。风险按涉及项目数、镜头数排序，含手动试片，不含内置练习截图。仅供试片规划。',
      'Estimate = completed charges including failures / returned clips × planned returns. Each model estimates the same target separately. Require 3 returns across at least 2 projects per model and settings. Returns can fail review. Review covers conclusive archived tasks. Duplicate task or provider IDs are excluded. Missing or mixed costs prevent estimates. Risks rank by projects then shots, including manual takes but excluding built-in practice stills. For planning only.',
      '予算は失敗分を含む完了タスクの実費合計÷受領数×予定受領数。各モデルで同じ目標数を試算。モデル・設定別に2作品以上で計3件以上の受領が必要です。受領と合格は別集計で、審査は判定済みの保存分のみ。タスク・外部ID重複は除外。費用不明・単位混在は見積不可。指摘は作品数、カット数順で手動試写を含み、練習用静止画を除きます。計画の目安です。');
    el(results,'p',rules);
    const reasons={
      few:t('需至少 2 个项目共 3 次回片','Need 3 returns from at least 2 projects','2作品以上で計3件の受領が必要'),
      missing:t('费用缺失或不明','Missing or unclear costs','費用不足・不明'),
      mixed:t('费用单位混用','Mixed cost units','費用単位が混在'),
      duplicate:t('有重复编号','Duplicate IDs','ID重複'),
      unnamed:t('未填模型','Model missing','モデル未記入')
    };
    const planner=createTrialPlan(results,{t,board,forecast,download,reason:reasons});
    const invalid=t('未添加。请检查语言、项目格式和故事板，每个文件限 1 MB，最多 32 个项目。原列表已保留。',
      'Nothing added. Check language, project format and storyboard. Limit 1 MB each and 32 projects. Previous list kept.',
      '追加できません。言語・形式・絵コンテを確認してください。各1 MB、最大32作品。元の一覧は保持します。');
    let simulated=examples,items=[],analysis,report='',request=0,saved={genre:'',target:'6'};
    const label=id=>genres.find(g=>g.id===id).label;
    const nProjects=t('项目','Projects','作品');
    const failed=t('生成失败','Failed','生成失敗');
    const passed=t('验收通过','Passed review','確認合格');
    const received=t('回片','Received','受領');
    const spend=t('已知实付','Known charges','判明済み実費');
    const budget=t('预计费用','Estimated cost','見積費用');
    const fraction=(a,b)=>b?a+'/'+b+' ('+Number((100*a/b).toFixed(1))+'%)':'—';
    const known=rows=>{
      const text=productionLog.totals(rows);
      return text==='—' && rows.some(r=>r.money.status==='zero')?'0':text;
    };
    function display() {
      const count=/^[1-9]\d{0,3}$/.test(target.value)?Number(target.value):0;
      const bad=t('请输入 1–9999 的整数','Enter an integer from 1 to 9999','1～9999の整数を入力');
      target.setAttribute('aria-invalid',String(!count));
      save.disabled=!count;
      const {projects}=analysis;
      const closed=projects.reduce((n,p)=>n+p.closed,0),loss=projects.reduce((n,p)=>n+p.failed,0);
      totals.textContent=[nProjects+' × '+projects.length,failed+' '+fraction(loss,closed),received+' × '+(closed-loss)].join(' · ');
      const warnings=projects.flatMap((p,i)=>p.conflicts.length?['P'+number(i)+' · '+reasons.duplicate+' × '+p.conflicts.length+' · '+p.conflicts.join(', ')]:[]);
      warn.textContent=[!count && bad,...warnings].filter(Boolean).join('\n');
      warn.hidden=!warn.textContent;
      const lines=[title,genre.selectedOptions[0].textContent,totals.textContent,...projects.map((p,i)=>'P'+number(i)+' · '+p.item.name+' · '+label(p.item.genre)+' · '+failed+' '+fraction(p.failed,p.closed)),...warnings,
        '',modelTitle+' · '+received+' × '+count];
      models.replaceChildren();
      for (const g of analysis.models) {
        const card=el(models,'article');
        const prediction=count?forecast(g,count):{};
        const text=prediction.value || '— · '+(reasons[prediction.reason] || bad);
        const name=g.name || reasons.unnamed;
        const activity=[nProjects+' × '+g.projects.size,failed+' '+fraction(g.closed-g.received,g.closed),received+' × '+g.received].join(' · ');
        const review=passed+' '+fraction(g.passed,g.assessed)+' · '+t('未定','Undecided','未確定')+' '+(g.received-g.assessed);
        const retry=t('其中返工与重试','Including rework and retries','うち修正・再試行');
        const cost=spend+' · '+known(g.charges)+(g.reworks.length?' · '+retry+' × '+g.reworks.length+' · '+known(g.reworks):'');
        el(card,'strong',name);
        el(card,'p',activity);
        el(card,'p',review);
        el(card,'p',cost);
        el(card,'b',budget+' · '+text);
        lines.push('',name,activity,review,cost,budget+' · '+text);
        if (g.byProject.size) {
          const detail=el(card,'details');
          el(detail,'summary',t('按项目核对','Check by project','作品ごとの内訳'));
          for (const [i,rows] of g.byProject) {
            const n=rows.filter(r=>r.failure).length;
            const line=['P'+number(i),received+' × '+(rows.length-n),failed+' × '+n,known(rows)].join(' · ');
            el(detail,'p',line);
            lines.push('  '+line);
          }
        }
      }
      if (!models.children.length) lines.push(el(models,'p',t('暂无已结束的生成任务。','No completed tasks.','完了タスクはありません。')).textContent);
      lines.push('',riskTitle);
      risks.replaceChildren();
      for (const r of analysis.risks) {
        const card=el(risks,'article');
        const detail=[r.label,nProjects+' × '+r.where.length,t('镜头','Shots','カット')+' × '+r.count].join(' · ');
        const tip=board.quality.tip(r.code);
        el(card,'strong',detail);
        el(card,'p',tip);
        el(card,'p',r.where.join(' / '));
        lines.push(detail,tip,r.where.join(' / '));
      }
      if (!risks.children.length) lines.push(el(risks,'p',t('暂无问题记录。','No issues recorded.','指摘の記録はありません。')).textContent);
      report=count && !simulated?[...lines,'',rules].join('\n'):'';
    }
    function analyzeSelection() {
      const all=simulated?sample():items;
      analysis=analyze(all.filter(item=>!genre.value || item.genre===genre.value),board.ledger,t);
      members.replaceChildren();
      for (const [i,p] of analysis.projects.entries()) {
        const row=el(members,'article');
        el(row,'span','P'+number(i)+' · '+p.item.name+' · '+label(p.item.genre)+' · '+failed+' '+fraction(p.failed,p.closed));
        if (!simulated) button(row,t('移除','Remove','除外'),()=>{
          items=items.filter(item=>item!==p.item);
          refresh();
        });
      }
      results.hidden=!all.length;
      planner.load(analysis,simulated);
      display();
    }
    function refresh(keep=genre.value) {
      request++;
      root.classList.toggle('is-demo',simulated);
      heading.textContent=(simulated?'DEMO · ':'')+title;
      pick.disabled=capture.disabled=simulated;
      clear.disabled=simulated || !items.length;
      save.hidden=simulated;
      demo.setAttribute('aria-pressed',String(simulated));
      demo.textContent=simulated?t('返回我的列表','Back to my list','自分の一覧に戻る'):t('试用模拟数据','Try sample data','模擬データで試す');
      status.textContent=simulated?t('两部虚构短片。修改计划回片数试算费用，练习不会写入项目。',
        'Two fictional films. Change planned returns to test the estimate. Nothing is saved.',
        '架空の2作品です。予定受領数を変えて見積もりを試せます。保存されません。'):nProjects+' × '+items.length;
      genre.replaceChildren(new Option(t('全部题材','All genres','全ジャンル'),''));
      for (const id of new Set((simulated?sample():items).map(item=>item.genre))) genre.add(new Option(label(id),id));
      if ([...genre.options].some(opt=>opt.value===keep)) genre.value=keep;
      analyzeSelection();
    }
    function append(raws) {
      if (simulated) return;
      try {
        const next=[...items];
        for (const raw of raws) {
          const {p}=parse(raw);
          if (!p.storyboard?.shots.length || next.length>=32) throw Error();
          if (next.some(item=>item.genre===p.genre && normalize(item.name)===normalize(p.name))) {
            status.textContent=t('本批未添加。同题材下项目重名，请移除旧快照或给独立作品改名。','Batch skipped. Same genre and project name. Remove the old snapshot or rename a separate project.','同ジャンルで作品名が重複しています。旧版を除外するか別作品の名前を変更してください。追加はありません。');
            return;
          }
          next.push(extract(p));
        }
        items=next;
        refresh('');
      } catch {status.textContent=invalid;}
    }
    files.onchange=async()=>{
      const selected=Array.from(files.files);
      files.value='';
      if (!selected.length || simulated) return;
      const token=++request;
      if (selected.length+items.length>32 || selected.some(f=>f.size>maxSize)) {status.textContent=invalid;return;}
      try {
        const raws=await Promise.all(selected.map(f=>f.text()));
        if (token===request) append(raws);
      } catch {if (token===request) status.textContent=invalid;}
    };
    target.oninput=display;
    genre.onchange=analyzeSelection;
    refresh();
    return planner;
  }
  return {create,analyze,forecast};
})();
