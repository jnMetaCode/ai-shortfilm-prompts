// Work from immutable episode snapshots. Only a deliberate merge reads the live project.
function seriesReview(panel,{t,board,label,open,applyProfiles}) {
  const el=studioNode,button=studioButton,ledger=board.ledger;
  const model=scriptModel(t);
  const costs=t('全剧费用与预算','Series costs and estimate','シリーズの費用と見積もり');
  const delivery=t('全剧交付检查','Series handoff checks','シリーズの納品確認');
  const estimate=t('预计剩余费用（每个未通过镜头再试一次）','Estimate (one retry per unapproved shot)','残りの見積額（未合格カット各1回）');
  const fields={appearance:t('外貌','Appearance','外見'),wardrobe:t('服装','Wardrobe','衣装'),props:t('道具','Props','小道具')};
  const labels={
    gap:t('缺集或缺镜','Missing episodes or shots','話・カットの不足'),
    take:t('试片与验收','Takes and review','試写と確認'),
    caption:t('字幕','Captions','字幕'),
    job:t('生成任务','Generation tasks','生成タスク'),
    cut:t('镜头衔接','Continuity','つながり'),
    other:t('其他生成前检查','Other preflight checks','その他の事前確認')
  };
  const root=el(panel,'div','','series-review');
  const section=(id,title)=>{
    const group=el(root,'details','',id);
    el(group,'summary',title);
    return group;
  };
  const budget=section('series-budget',costs);
  const money=el(budget,'div','','series-costs');
  el(budget,'p',t('仅计已载入分集。按单位分别合计，失败费用包含在内。重复的外部编号或任务编号、空缺及单位不明金额不计入。',
    'Loaded episodes only. Totals by unit include failures. Duplicate provider or task IDs, missing costs and unclear units are excluded.',
    '読込済みの各話を単位別に集計し、失敗分も含めます。外部ID・タスクIDの重複、空欄、単位不明は除きます。'));
  const rate=studioField(budget,t('每个未通过镜头再试一次的单价','One more attempt per unapproved shot','未合格カットを各1回試す単価'),'',()=>refreshEstimate(),'series-rate');
  rate.placeholder=t('如 0.5 元','e.g. USD 0.50','例 10 円');
  rate.maxLength=120;
  const forecast=el(budget,'p','','series-estimate');
  forecast.setAttribute('role','status');
  const checks=section('series-checks',delivery);
  const count=el(checks.querySelector('summary'),'span','','series-check-count');
  el(checks,'p',t('按已载入的快照检查。有对白但无字幕也会提示。打开问题会载入对应快照，请先汇入本集修改。',
    'Checks loaded snapshots, including dialogue without captions. Merge edits before opening a finding, which loads its snapshot.',
    '読込済みの各話と字幕のない台詞を確認します。指摘を開くと保存時の内容に戻るため、先に編集を反映してください。'));
  const filter=el(checks,'select','','series-filter');
  filter.setAttribute('aria-label',delivery);
  const list=el(checks,'div','','series-issues');
  let current,seriesKey;
  function estimateText(remaining,key) {
    const raw=key===seriesKey?rate.value.trim():'';
    if (!raw) return '';
    const m=productionLog.parse(raw);
    if (m.status==='zero') return estimate+' · '+remaining+' × 0 = 0';
    if (m.status!=='ok') return t('请填写明确单价与单位，例如 1.25 元。','Enter a unit price such as 1.25 USD.','単価と単位を記入してください。例 10 円');
    return estimate+' · '+remaining+' × '+productionLog.decimal(m.amount)+' '+m.unit+' = '+
      productionLog.decimal(BigInt(remaining)*m.amount)+' '+m.unit;
  }
  function refreshEstimate() {
    forecast.textContent=current ? estimateText(current.remaining,seriesKey) : '';
  }
  function audit(batch,report) {
    const issues=[],records=[],refs=new Map(),keys=new Map();
    const total=batch[0].m.total,key=batch[0].m.key;
    let next=1,remaining=0;
    function gap(end) {
      if (end<next) return;
      issues.push({code:'gap',text:labels.gap+' · '+label(next)+(end===next?'':' – '+label(end))});
    }
    for (const [j,item] of batch.entries()) {
      const {m,p,stats}=item,b=p.storyboard,episode=label(m.index);
      gap(m.index-1);
      next=m.index+1;
      remaining+=stats.shots-stats.passed;
      const add=({i,code,message,target})=>{
        const s=b.shots[i];
        const id=s ? ' · #'+String(i+1).padStart(2,'0')+(s.source?' ['+s.source.id+']':'') : '';
        issues.push({item,i,code:Object.hasOwn(labels,code)?code:'other',target,text:episode+id+' · '+message});
      };
      if (report.lines[j].warning) add({i:0,code:'cut',target:'shot-start',message:report.lines[j].warning});
      const prev=batch[j-1];
      if (m.continuous && !b.shots[0].jump && prev?.m.index===m.index-1) {
        const prior=prev.p.storyboard, last=prior.shots.at(-1), first=b.shots[0];
        const compare=(name,target,before,after)=>{
          const a=before?.trim() || '',z=after?.trim() || '';
          if (a!==z) add({i:0,code:'cut',target,message:name+' · '+(a || '—')+' → '+(z || '—')});
        };
        const props={daytime:t('时间','Time','時間'),lighting:t('光线','Lighting','光'),propState:t('道具状态','Prop state','小道具の状態')};
        for (const [k,name] of Object.entries(props)) compare(name,'shot-'+k,last[k],first[k]);
        const names=(scene,shot)=>shot.cast.map(id=>scene.cast[id]).sort().join(', ');
        compare(t('人物','Cast','人物'),'shot-people',names(prior,last),names(b,first));
        for (const id of first.cast) {
          const person=b.cast[id],previous=last.cast.find(k=>prior.cast[k]===person);
          if (previous===undefined || !person.trim() || !unique(prior,person) || !unique(b,person)) continue;
          for (const [k,name] of Object.entries(fields))
            compare(person+' · '+name,'profile-'+id+'-'+k,prior.profiles?.[previous]?.[k],b.profiles?.[id]?.[k]);
        }
      }
      if (p.screenplay?.text.trim()) {
        try {
          const ids=new Set(b.shots.map(s=>s.source?.id));
          const lines=p.screenplay.text.split('\n');
          const beats=model.parse(p.screenplay.text,p.screenplay.seconds,b).beats;
          for (const beat of beats) if (!ids.has(beat.id)) {
            const tagged=lines[beat.line].trim().startsWith('['+beat.id+']');
            add({code:'gap',message:(tagged?'['+beat.id+'] ':t('第 '+(beat.line+1)+' 行 ','Line '+(beat.line+1)+' ',(beat.line+1)+' 行目 '))+
              t('剧本动作未关联镜头','Script action has no linked shot','脚本の動作にカットがありません')});
          }
        } catch {add({code:'gap',message:t('请检查分集剧本格式','Check episode script format','各話の脚本形式を確認')});}
      }
      stats.issues.forEach(add);
      for (const r of ledger.records(b)) {
        records.push({...r,episode});
        if (r.ref) refs.set(r.ref,(refs.get(r.ref)||0)+1);
        if (r.job) keys.set(r.job.key,(keys.get(r.job.key)||0)+1);
      }
    }
    gap(total);
    const byEpisode=new Map();
    for (const r of records) {
      if (refs.get(r.ref)>1) r.money={status:'duplicate'};
      else if (keys.get(r.job?.key)>1) r.money={status:'duplicateTask'};
      if (!byEpisode.has(r.episode)) byEpisode.set(r.episode,[]);
      byEpisode.get(r.episode).push(r);
    }
    const costsText=[...ledger.summary(records),...batch.map(({m})=>{
      const ep=label(m.index),rows=byEpisode.get(ep)||[];
      return ep+' · '+productionLog.totals(rows)+' · '+t('失败','Failed','失敗')+' '+productionLog.totals(rows.filter(r=>r.failure));
    })];
    return {key,issues,records,costsText,remaining};
  }
  function archive(zip,batch,report) {
    const a=audit(batch,report);
    const title=[report.title,report.detail];
    zip.add('series-costs.csv',ledger.csv(a.records,true));
    zip.add('series-costs.txt',[...title,costs,...a.costsText,estimateText(a.remaining,a.key)].filter(Boolean).join('\n'));
    zip.add('delivery.txt',[...title,delivery+' · '+a.issues.length,...a.issues.map(v=>labels[v.code]+' · '+v.text)].join('\n'));
  }
  function renderIssues() {
    list.replaceChildren();
    const found=current.issues.filter(x=>!filter.value || x.code===filter.value);
    for (const {text,item,i,target} of found) {
      if (!item) {el(list,'p',text);continue;}
      button(list,text+' ↗',()=>{
        if (!open(item.raw)) return;
        if (i===undefined) document.dispatchEvent(new CustomEvent('desk-view',{detail:'screenplay'}));
        else if (target) board.jumpToFinding(i,target);
        else board.openWork(i);
      });
    }
  }
  filter.onchange=renderIssues;
  function render(batch,report) {
    current=audit(batch,report);
    if (seriesKey!==current.key) rate.value='';
    seriesKey=current.key;
    money.replaceChildren();
    for (const value of current.costsText) el(money,'p',value);
    refreshEstimate();
    count.textContent=' · '+current.issues.length;
    filter.replaceChildren(new Option(t('全部','All','すべて')+' · '+current.issues.length,''));
    for (const [code,name] of Object.entries(labels)) {
      const n=current.issues.filter(x=>x.code===code).length;
      if (n) filter.add(new Option(name+' · '+n,code));
    }
    renderIssues();
    loaded=batch;
    signature=undefined;
  }
  const cast=section('series-profiles',t('跨集同步角色档案','Sync character profiles','人物設定を各話に反映'));
  const hint=el(cast,'p');
  const person=el(cast,'select','','series-person');
  person.setAttribute('aria-label',t('当前集人物','Current cast','編集中の人物'));
  const preview=el(cast,'div','','series-preview');
  const result=el(cast,'p','','series-profile-status');
  result.setAttribute('role','status');
  let loaded=[],signature;
  const sync=button(cast,t('汇入本集、同步勾选集并下载','Merge current, sync checked episodes and download','この話と選択した話を反映して保存'),()=>{
    const selected=[...preview.querySelectorAll('input:checked')].map(input=>+input.value);
    if (!selected.length) return;
    const b=board.read();
    if (signature!==identity(b)) {update();return;}
    const name=b.cast[+person.value];
    if (!confirm(t('按预览更新以下分集的角色档案并下载？','Apply the previewed profile changes and download?','プレビューの人物設定を反映して保存しますか？')+
        '\n'+name+' · '+selected.map(label).join(', '))) return;
    try {
      applyProfiles(selected,person.value);
      result.textContent=t('已更新','Updated','更新済み')+' · '+selected.map(label).join(', ');
    } catch {
      result.textContent=t('无法合并。请核对分集、镜号和大小。原快照已保留。',
        'Check episode IDs, shot IDs and size. Original snapshots kept.','話数・カット番号・容量を確認してください。元のデータを保持しました。');
    }
  },'series-sync');
  const identity=b=>JSON.stringify([b?.episode?.key,b?.episode?.index,b?.cast,b?.profiles]);
  const unique=(b,name)=>b.cast.filter(v=>v.trim()===name.trim()).length===1;
  function change(source,id,target) {
    const name=source.cast[id],index=target.cast.indexOf(name);
    if (index<0 || !unique(source,name) || !unique(target,name)) return;
    const profile=source.profiles?.[id], before=target.profiles?.[index] || {appearance:'',wardrobe:'',props:''};
    const keys=Object.keys(fields).filter(k=>profile?.[k].trim() && profile[k]!==before[k]);
    if (!keys.length) return;
    const after={...before};
    for (const k of keys) after[k]=profile[k];
    return {index,after,diffs:keys.map(k=>fields[k]+' · '+(before[k] || '—')+' → '+profile[k])};
  }
  function patch(source,id,target) {
    const delta=change(source,id,target);
    if (!delta) throw Error();
    target.profiles??=target.cast.map(()=>null);
    target.profiles[delta.index]=delta.after;
  }
  function compare() {
    result.textContent='';
    preview.replaceChildren();
    sync.disabled=true;
    const source=board.read(),id=person.value;
    if (!id) return;
    const name=source.cast[id];
    for (const {p,m} of loaded) {
      if (m.index===source.episode.index) continue;
      const target=p.storyboard;
      if (!unique(source,name) || target.cast.includes(name) && !unique(target,name)) {
        el(preview,'p',label(m.index)+' · '+t('同名冲突，已跳过','Ambiguous name, skipped','同名のため除外'));
        continue;
      }
      const delta=change(source,id,target);
      if (!delta) continue;
      const affected=target.shots.flatMap((s,i)=>s.cast.includes(delta.index)?[s.source?.id || '#'+(i+1)]:[]);
      const row=el(preview,'label');
      const check=el(row,'input','','series-target-'+m.index);
      Object.assign(check,{type:'checkbox',value:String(m.index)});
      check.onchange=()=>{sync.disabled=!preview.querySelector('input:checked');};
      el(row,'b',label(m.index)+' · '+m.title+' · '+t('影响镜头','Affected shots','対象カット')+' '+(affected.join(', ') || '—'));
      for (const diff of delta.diffs) el(row,'span',diff);
    }
    if (!preview.children.length) el(preview,'p',t('没有可更新的同名角色。','No matching profiles to update.','更新対象の同名人物はいません。'));
  }
  person.onchange=compare;
  function update() {
    root.hidden=!loaded.length;
    if (!loaded.length) return;
    const b=board.read();
    const key=identity(b);
    if (signature===key) return;
    signature=key;
    const active=b?.episode?.key===seriesKey;
    person.replaceChildren();
    if (active) b.cast.forEach((name,i)=>{
      if (name.trim() && Object.keys(fields).some(k=>b.profiles?.[i]?.[k].trim())) person.add(new Option(name,String(i)));
    });
    person.hidden=sync.hidden=!person.length;
    hint.textContent=person.hidden ?
      t('请打开本系列的一集，填写角色外貌、服装或道具，再回到这里。','Open an episode in this series and edit a character profile first.','シリーズの話を開き、人物設定を記入してください。') :
      label(b.episode.index)+' · '+t('只复制当前人物已填的文字到勾选的同名角色，保留参考图和空字段对应的原值。关联的试片、任务和角色确认需复核。',
        'Only filled fields replace matching names in checked episodes. Images and other fields stay intact. Recheck linked takes, tasks and approvals.',
        '選択した話の同名人物に記入済み項目のみを反映します。画像と他の値は保持します。試写・タスク・承認を再確認してください。');
    compare();
  }
  return {render,archive,update,patch};
}
