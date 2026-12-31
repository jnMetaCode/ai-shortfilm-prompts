// Pure ranking over deduplicated, local outcome records. Never infer the
// generation model from the prompt layout, or a rerender from a checklist.
window.lessonRecommendations=(()=>{
  const minimum=3;
  const normalize=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  function evidence(item,rows,model,route) {
    const scope=rows.filter(r=>(!model || normalize(r.model)===model) &&
      (route==='memo'?r.route==='memo':r.route==='prompt' || r.route==='rework'));
    const judged=scope.filter(r=>r.result==='fixed' || r.result==='remains');
    const n=judged.length, wins=judged.filter(r=>r.result==='fixed').length;
    const amounts=judged.map(r=>productionLog.parse(r.cost));
    const units=[...new Set(amounts.map(m=>m.unit).filter(Boolean))];
    const priced=amounts.filter(m=>m.status==='ok' || m.status==='zero');
    const total=priced.reduce((sum,m)=>sum+(m.amount || 0n),0n);
    const complete=n>0 && priced.length===n && units.length<=1;
    return {item,n,wins,units,total,complete,priced:priced.length,unresolved:scope.length-n,
      score:(wins+1)/(n+2)};
  }
  function rank(cards,unit) {
    const candidates=[],excluded=[];
    for (const c of cards) {
      const reason=c.n<minimum?'few':c.wins*2<=c.n?'low':
        unit && (!c.complete || (c.units.length && c.units[0]!==unit))?'cost':'';
      if (reason) excluded.push({...c,reason});
      else candidates.push(c);
    }
    candidates.sort((a,b)=>{
      if (unit) {
        // Compare exact means before rounding the display to millionths.
        const d=a.total*BigInt(b.n)-b.total*BigInt(a.n);
        if (d!==0n) return d<0n?-1:1;
      }
      return b.score-a.score || b.n-a.n;
    });
    return {candidates,excluded};
  }
  function mean(c) {
    const count=BigInt(c.n);
    const rounded=(c.total+count/2n)/count;
    return (rounded*count===c.total?'':'≈ ')+productionLog.decimal(rounded)+(c.units.length?' '+c.units[0]:'');
  }
  // Read-only fixtures never enter the library, the shot or its reports.
  function example(t) {
    return [
      [t('固定侧面微距，保留表冠和指尖','Lock the side macro on crown and finger','側面のマクロで竜頭と指先を固定'),[5,6,4],[1,4,2]],
      [t('固定中近景，只让手指移动','Hold a medium close-up, move only the finger','固定のミディアム寄りで指だけ動かす'),[3,4,1.5],[4,5,3]],
      [t('沿表盘缓慢推进','Push in slowly along the dial','文字盤にゆっくり寄る'),[1,1,1],[1,1,1]]
    ].map(([method,...sets])=>({item:{topic:'camera',kind:'prompt',method},
      rows:sets.flatMap(([wins,n,price],index)=>Array.from({length:n},(_,i)=>({
        model:index?'DEMO B':'DEMO A',route:'prompt',result:i<wins?'fixed':'remains',cost:price+' CNY'
      })))}));
  }
  function create({t,topics,current,openItem}) {
    const el=studioNode,button=studioButton;
    const root=document.createElement('details');
    root.id='lesson-recommendations';
    const head=el(root,'summary');
    const controls=el(root,'div');controls.className='shot-fields';
    function menu(id,label) {
      return el(el(controls,'label',label),'select','','recommend-'+id);
    }
    const topic=menu('topic',t('要解决的问题','Issue to address','解決する問題'));
    topic.add(new Option(t('自动匹配本镜','Match this shot','このカットから選ぶ'),''));
    for (const [key,text] of Object.entries(topics)) topic.add(new Option(text,key));
    const model=menu('model',t('实际模型与设置','Actual model and settings','実際のモデルと設定'));
    const route=menu('route',t('复用方式','Use as','利用方法'));
    route.add(new Option(t('改稿或返工','Prompt edit or rework','入力文の修正・再試行'),'prompt'));
    route.add(new Option(t('复核清单','Checklist','確認メモ'),'memo'));
    const order=menu('order',t('排序依据','Order by','並べ替え'));
    const context=el(root,'p','','recommend-context');
    const count=el(root,'p','','recommend-count');
    count.setAttribute('role','status');
    const list=el(root,'div','','recommend-list');
    const more=el(root,'details','','recommend-exclusions');
    const reasons=el(more,'summary');
    const excluded=el(more,'div');
    const rules=el(root,'details');
    el(rules,'summary',t('推荐依据与局限','How ranking works','推薦の基準と限界'));
    el(rules,'p',t('只比较同类问题和所选用法。至少 3 次明确判定，且有效次数过半。待核对、无法判断和已暂停的经验不参与排序。按实际模型与设置的完整名称匹配，忽略大小写和多余空格。',
      'Match the issue and use type. Require at least 3 conclusive uses and a majority of successes. Pending, inconclusive and paused records do not rank. Model and settings must match the full name, ignoring case and extra spaces.',
      '同じ問題と使い方で判定済み3件以上、有効が過半数の記録を対象にします。未確認・判断不能・停止中は除外。モデルと設定は大文字小文字や余分な空白を除き名称全体で照合します。'));
    el(rules,'p',t('效果优先按（有效次数 + 1）÷（明确判定次数 + 2）排序，同分优先样本多的做法。费用优先只比较全部明确记录都有同单位实际费用的做法，按平均费用从低到高排列。零费用可参与，缺失不算零。结果来自人工记录，需在本镜复验。',
      'Effectiveness uses (successes + 1) / (conclusive uses + 2), favoring larger samples on ties. Cost order requires complete actual costs in the chosen unit and compares means, lowest first. Zero is valid. Missing costs are unknown. Test these observations on this shot.',
      '効果順は（有効数 + 1）÷（判定済み件数 + 2）で、同点なら件数を優先。費用順は判定済み全件に同じ単位の実費がある場合のみ平均の安い順。無料と未入力は区別します。このカットでも再確認してください。'));
    const demo=button(root,'',toggle,'recommend-demo');
    let simulated=false,cache='',saved,latest=[],signals=new Map();
    const demoRows=example(t);
    const allLabel=t('全部模型（合并统计）','All models combined','全モデル合算');
    const title=t('本镜经验推荐','Suggestions for this shot','このカットへの提案');
    const declined={
      few:t('样本不足 3 次','Fewer than 3 decisions','判定が3件未満'),
      low:t('有效次数未过半','Successes do not exceed half','有効が過半数未満'),
      cost:t('费用不完整或单位不匹配','Costs missing or different units','費用不足または単位不一致')
    };
    function replaceOptions(node,options,keep) {
      if (keep && !options.has(keep)) options.set(keep,node.selectedOptions[0]?.textContent || keep);
      const signature=JSON.stringify([...options]);
      if (node.dataset.options===signature) return;
      node.dataset.options=signature;
      node.replaceChildren(...[...options].map(([v,k])=>new Option(k,v)));
      node.value=keep || '';
    }
    function explain(c) {
      if (!c.n && !c.unresolved) return t('此模型与用法下没有记录','No records for this model and use type','このモデルと利用方法の記録なし');
      const success=c.n?c.wins+'/'+c.n+' ('+Number((100*c.wins/c.n).toFixed(1))+'%)':'—';
      return [t('有效','Worked','有効')+' '+success,
        t('未定','Unresolved','未確定')+' '+c.unresolved,
        t('平均实际费用','Mean actual cost','平均実費')+' '+(c.complete?mean(c):'—'),
        c.n && !c.complete && (c.units.length>1?t('单位混用','Mixed units','単位混在'):
          t('已填费用','Priced','費用あり')+' '+c.priced+'/'+c.n)].filter(Boolean).join(' · ');
    }
    function update() {
      const data=simulated?demoRows:latest;
      const {model:source='',code,source:label}=current();
      const auto=simulated?'DEMO A':source.trim();
      const names=new Map([['',auto?(simulated?'DEMO':label)+' · '+auto:allLabel]]);
      if (auto) names.set('all',allLabel);
      for (const {rows} of data) for (const row of rows) {
        if (row.model.trim()) names.set('name-'+normalize(row.model),row.model.trim());
      }
      replaceOptions(model,names,model.value);
      const target=model.value==='all'?'':model.value?model.value.slice(5):normalize(auto);
      const eligible=data.filter(({item})=>route.value==='memo' || item.kind==='prompt');
      const issue=simulated?'camera':topic.value || [...signals.keys()].find(k=>eligible.some(c=>c.item.topic===k)) || signals.keys().next().value;
      const cards=eligible.filter(({item})=>item.topic===issue).map(({item,rows})=>evidence(item,rows,target,route.value));
      const units=new Set(cards.flatMap(c=>c.units));
      const sorts=new Map([['',t('效果优先','Effectiveness first','効果順')]]);
      for (const unit of units) sorts.set(unit,t('平均费用最低','Lowest mean cost','平均費用の安い順')+' · '+unit);
      replaceOptions(order,sorts,order.value);
      const {candidates,excluded:others}=rank(cards,order.value);
      const shown=candidates.slice(0,3);
      const sourceText=simulated?t('模拟练习，模型、费用和结果均为示例。不会写入项目或经验库。',
        'Simulation only. Models, costs and results are examples. Nothing is saved.',
        '模擬練習です。モデル・費用・結果は例であり保存されません。'):
        issue?(signals.get(issue) || t('手动选择','Manual selection','手動選択')):
        t('本镜未匹配到问题。可手动选择要检查的类别。','No matched issue. Choose a category to check.','該当する指摘はありません。確認したい種類を選んでください。');
      const caption=[simulated?'DEMO':code,topics[issue],model.selectedOptions[0].textContent,sourceText].filter(Boolean).join(' · ');
      const signature=JSON.stringify([caption,route.value,order.value,simulated,shown.map(c=>[c.item.method,explain(c)]),others.map(c=>[c.item.method,c.reason,explain(c)]),candidates.length]);
      if (signature===cache) return;
      cache=signature;
      head.textContent=(simulated?'DEMO · ':'')+title+' · '+shown.length;
      context.textContent=caption;
      count.textContent=shown.length?t('优先查看','Top matches','優先表示')+' '+shown.length+' / '+candidates.length:
        !issue?'':!cards.length?t('暂无此类经验。可切换复用方式或导入经验库。','No matching lessons. Try another use type or import a library.','該当する記録がありません。利用方法を変更するか読み込んでください。'):
        t('没有达到条件的做法。请核对下方原因或调整筛选。','No qualifying method. Check exclusions or adjust the filters.','条件を満たす方法がありません。理由や条件をご確認ください。');
      list.replaceChildren();
      for (const c of shown) {
        const box=el(list,'article');
        el(box,'strong',c.item.method);
        el(box,'p',explain(c));
        if (!simulated) button(box,t('查看证据与用法','Review evidence and use','根拠と使い方を見る'),()=>openItem(c.item,route.value));
      }
      more.hidden=!others.length;
      reasons.textContent=t('未推荐的原因','Why other methods were excluded','対象外の理由')+' · '+others.length;
      excluded.replaceChildren();
      for (const c of others) el(excluded,'p',c.item.method+' · '+declined[c.reason]+' · '+explain(c));
    }
    function toggle() {
      if (!simulated) {
        saved=[topic.value,model.value,route.value,order.value];
        topic.value='camera';route.value='prompt';model.value=order.value='';
      }
      simulated=!simulated;
      topic.disabled=route.disabled=simulated;
      root.classList.toggle('is-demo',simulated);
      demo.textContent=simulated?t('返回本镜','Back to shot','カットに戻る'):t('试用模拟数据','Try sample data','模擬データで試す');
      demo.setAttribute('aria-pressed',String(simulated));
      if (!simulated) {
        topic.value=saved[0];route.value=saved[2];model.value=order.value='';
        update();
        model.value=saved[1];
        update();
        order.value=saved[3];
      }
      update();
    }
    demo.textContent=t('试用模拟数据','Try sample data','模擬データで試す');
    for (const node of [topic,model,route,order]) node.onchange=()=>{
      if (node!==order) order.value='';
      update();
    };
    function reset() {
      if (simulated) toggle();
      topic.value=model.value=order.value='';
      route.value='prompt';
      more.open=false;
      cache='';
    }
    function show(withDemo=false) {
      reset();
      const matched=latest.filter(c=>signals.has(c.item.topic));
      if (matched.length && !matched.some(c=>c.item.kind==='prompt')) route.value='memo';
      root.open=true;
      if (withDemo) toggle();
      else update();
      root.scrollIntoView?.({block:'start'});
    }
    function refresh(data,issues) {
      if (!simulated && (data.length!==latest.length || data.some((c,i)=>c.item!==latest[i].item))) cache='';
      latest=data;
      signals=issues;
      update();
    }
    return {root,refresh,reset,show};
  }
  return {create,evidence,rank,normalize};
})();
