// Derived from this storyboard only. A/B comparisons and the in-progress review
// are copies, never independent charges. Sum integer millionths without rounding.
window.productionLog=(()=>{
  const units=new Map();
  for (const [unit,aliases] of [
    ['CNY',['RMB','元','人民币','人民币元','CN¥']],['JPY',['日元','円','JP¥']],
    ['USD',['美元','US$']],['EUR',['欧元','€']],['GBP',['英镑','£']],
    ['credits',['credit']],['积分',[]],['点数',[]],['点',[]],['ポイント',[]],['クレジット',[]]
  ]) for (const alias of [unit,...aliases]) units.set(alias.toUpperCase(),unit);
  function parse(raw) {
    const text=raw.trim();
    if (!text) return {status:'missing'};
    if (text.length>120) return {status:'check'};
    const match=text.normalize('NFKC').match(/^([^\d\s.,]*)\s*(\d{1,15})(?:\.(\d{1,6}))?\s*([^\d\s.,]*)$/);
    if (!match || (match[1] && match[4])) return {status:'check'};
    const code=(match[1] || match[4]).toUpperCase();
    const amount=BigInt(match[2]+(match[3] || '').padEnd(6,'0'));
    if (!code && amount===0n) return {status:'zero'};
    const unit=units.get(code);
    return unit ? {status:'ok',unit,amount} : {status:'check'};
  }
  function decimal(amount) {
    const n=amount.toString().padStart(7,'0');
    const tail=n.slice(-6).replace(/0+$/,'');
    return n.slice(0,-6)+(tail?'.'+tail:'');
  }
  function totals(rows) {
    const sums=new Map();
    for (const {money:m} of rows) if (m.status==='ok')
      sums.set(m.unit,(sums.get(m.unit) || 0n)+m.amount);
    return [...sums].sort(([a],[b])=>a.localeCompare(b)).map(([unit,n])=>decimal(n)+' '+unit).join(' · ') || '—';
  }
  function causes(t) {
    return {
      unknown:t('未分类','Unclassified','未分類'),
      input:t('输入或参考素材','Input or reference','入力・参考素材'),
      service:t('服务或排队超时','Service or timeout','サービス・タイムアウト'),
      quota:t('额度不足','Quota exhausted','利用枠不足'),
      settings:t('参数或格式','Settings or format','設定・形式'),
      other:t('其他','Other','その他')
    };
  }
  const validCause=v=>v===undefined || (typeof v==='string' && Object.hasOwn(causes(zh=>zh),v));
  function create({t,read,number,select,name,download}) {
    const el=studioNode,button=studioButton;
    const title=t('费用与失败复盘','Costs and failures','費用と失敗の振り返り');
    const failed=t('生成失败','Failed generation','生成失敗');
    const fixes=t('试片需修改','Takes to revise','試写の修正');
    const selected=t('已选用','Selected','採用版');
    const all=t('已登记合计','Recorded total','記録済み合計');
    const hint=t('可填写 1.25 元、USD 0.50 或 30 credits。零费用可填 0。请用明确的币种代替 ¥ 或 $。每笔费用只填一处。',
      'Use 1.25 CNY, USD 0.50 or 30 credits. Enter 0 for free. Use currency codes for ¥ or $. Record each charge once.',
      '1.25 CNY、USD 0.50、30 credits など。無料は 0。¥ や $ は通貨コードで記入し、二重入力を避けてください。');
    const source=t('镜号与记录','Shot and record','カット・記録');
    const cost=t('费用原文','Entered cost','入力した費用');
    const note=t('仅汇总分镜任务和试片版本。按单位分别加总，选用和失败费用已含在合计内。未填、格式不明或外部编号重复的记录不计入。A/B 对比副本不计费。',
      'Only shot tasks and takes count. Separate totals by unit include selected takes and failures. Missing amounts, unclear entries and repeated provider IDs are excluded. A/B copies do not count.',
      'カットのタスクと試写のみを集計します。単位別の合計には採用版と失敗分を含みます。未記入・形式不明・外部ID重複と比較用コピーは集計しません。');
    const label={missing:t('未填','Missing','未記入'),check:t('核对单位或金额','Check amount or unit','金額・単位を確認'),
      duplicate:t('外部编号重复','Duplicate provider ID','外部ID重複'),duplicateTask:t('任务编号重复','Duplicate task ID','タスクID重複'),zero:t('零费用','Zero cost','費用ゼロ'),ok:t('已计入','Included','集計済み')};
    const categories=causes(t);
    function records(b=read()) {
      const rows=[];
      for (const [i,s] of (b?.shots || []).entries()) {
        function add(entry,kind,target,history=false) {
          const isTake=entry.id!==undefined;
          const failure=!isTake && entry.state==='failed';
          const issues=isTake?clipInspection.fixes(t,entry.assessment):[];
          if (!entry.cost.trim() && !failure && !issues.length &&
            (isTake ? !entry.job : entry.state==='queued')) return;
          const job=isTake?entry.job:entry;
          rows.push({i,kind,target,entry,history,issues,failure,job,model:entry.model,
            ref:job?.ref.trim() || '',chosen:isTake && entry.chosen,
            money:parse(entry.cost),reason:failure ? categories[entry.cause || 'unknown'] : issues.join(' / ')});
        }
        (s.failures || []).forEach((j,k)=>add(j,'F'+(k+1),'failure-'+k+'-cost',true));
        if (s.job) add(s.job,t('当前任务','Open task','現在のタスク'),'job-cost');
        for (const v of s.takes || []) add(v,'V'+v.id,'take-'+v.id+'-cost');
      }
      const refs=new Map();
      for (const r of rows) if (r.ref) refs.set(r.ref,(refs.get(r.ref)||0)+1);
      for (const r of rows) if (refs.get(r.ref)>1) r.money={status:'duplicate'};
      return rows;
    }
    const pending=r=>!['ok','zero'].includes(r.money.status);
    const heading=r=>[number(r.i),r.kind,r.chosen && selected,r.failure && failed,r.ref].filter(Boolean).join(' · ');
    const countBy=keys=>{
      const counts=new Map();
      for (const key of keys) counts.set(key,(counts.get(key)||0)+1);
      return [...counts].sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' × '+n).join(' · ');
    };
    function summary(rows) {
      const failures=rows.filter(r=>r.failure),revise=rows.filter(r=>r.issues.length);
      return [all+' · '+totals(rows),selected+' · '+totals(rows.filter(r=>r.chosen)),
        failed+' × '+failures.length+' · '+totals(failures),
        countBy(failures.map(r=>r.reason)),
        revise.length && fixes+' × '+revise.length+' · '+countBy(revise.flatMap(r=>r.issues)),
        ...['missing','check','duplicate','duplicateTask','zero'].map(key=>{
          const n=rows.filter(r=>r.money.status===key).length;
          return n && label[key]+' × '+n;
        })].filter(Boolean);
    }
    function entryText(r) {
      return [heading(r),r.model,r.entry.cost.trim() || '—',label[r.money.status],r.reason].filter(Boolean).join(' · ');
    }
    const byShot=t('按镜头汇总','Totals by shot','カット別集計');
    const byModel=t('按模型与设置汇总','Totals by model and settings','モデル・設定別集計');
    const unnamed=t('未填模型','Model not entered','モデル未記入');
    function breakdown(rows,key) {
      const groups=new Map();
      for (const r of rows) {
        const id=key==='model' ? r.model.trim() || unnamed : number(r.i);
        if (!groups.has(id)) groups.set(id,[]);
        groups.get(id).push(r);
      }
      return [...groups].map(([id,list])=>id+' · '+totals(list)+' · '+failed+' × '+list.filter(r=>r.failure).length);
    }
    function report(rows=records()) {
      if (!rows.length) return '';
      return [title,...summary(rows),note,hint,'',byShot,...breakdown(rows,'shot'),
        '',byModel,...breakdown(rows,'model'),'',source,...rows.map(entryText)].join('\n');
    }
    function lessons(rows=records()) {
      const list=rows.filter(r=>r.failure || r.issues.length);
      if (!list.length) return '';
      const lookup=new Map(rows.filter(r=>r.job).map(r=>[r.job.key,r]));
      return list.map(r=>{
        const v=r.entry, next=r.failure ? lookup.get(v.retryKey) : null;
        const queued=v.retryKey && read().shots[r.i].job?.key===v.retryKey && !next ? read().shots[r.i].job : null;
        return [entryText(r),r.job?.key,v.note || v.result,v.plan && t('下次尝试','Next change','次の変更')+' · '+v.plan,
          v.prompt,v.negative && t('负面词','Negative','ネガティブ指定')+'\n'+v.negative,
          v.retryKey && t('重试任务','Retry','再試行')+' · '+v.retryKey,
          next && entryText(next),next?.entry.result,queued && t('待提交','Queued','送信待ち'),
          (next || queued) && (next?.entry || queued).prompt!==v.prompt && (next?.entry || queued).prompt].filter(Boolean).join('\n');
      }).join('\n\n');
    }
    function csv(rows=records(),series=false) {
      const fields=[t('镜号','Shot','カット'),t('记录','Record','記録'),t('任务编号','Task ID','タスクID'),
        t('外部编号','Provider ID','外部ID'),t('模型','Model','モデル'),cost,t('计入金额','Included amount','集計額'),
        t('单位','Unit','単位'),t('核对','Status','確認'),selected,failed,t('原因','Reason','理由')];
      if (series) fields.unshift(t('分集','Episode','話数'));
      const quote=value=>{
        const s=String(value ?? '');
        // Spreadsheet imports may evaluate a leading formula even in quoted fields.
        return '"'+(/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(s)?"'":'')+s.replace(/"/g,'""')+'"';
      };
      const values=rows.map(r=>[...(series?[r.episode]:[]),number(r.i),r.kind,r.job?.key,r.ref,r.model,r.entry.cost,
        r.money.status==='ok'?decimal(r.money.amount):r.money.status==='zero'?'0':'',
        r.money.unit,label[r.money.status],Number(!!r.chosen),Number(r.failure),r.reason]);
      return '\ufeff'+[fields,...values].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
    }
    function locate(r) {
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
      select(r.i);
      const field=document.getElementById(r.target);
      for (let node=field;node;node=node.parentElement) if (node.tagName==='DETAILS') node.open=true;
      field.focus({preventScroll:true});
      field.scrollIntoView?.({block:'center'});
    }
    function dashboard(home) {
      const panel=el(home,'section','','desk-costs');
      el(panel,'h3',title);
      const stats=el(panel,'div','','cost-stats');
      el(panel,'p',note);
      el(panel,'p',hint);
      const breakdowns=el(panel,'details','','cost-breakdown');
      el(breakdowns,'summary',byShot+' / '+byModel);
      const subtotals=el(breakdowns,'pre');
      const tools=el(panel,'div','','cost-tools');
      const filter=el(tools,'select','','cost-filter');
      filter.setAttribute('aria-label',source);
      const groups={all:t('全部记录','All records','全記録'),pending:t('费用待核对','Check costs','費用を確認'),failed,fixes,selected};
      const match={all:()=>true,pending,failed:r=>r.failure,fixes:r=>r.issues.length,selected:r=>r.chosen};
      for (const key of Object.keys(groups)) el(filter,'option',groups[key]).value=key;
      button(tools,t('导出费用 CSV','Export costs CSV','費用CSV'),()=>
        download(name()+'-costs',csv(),'csv','text/csv;charset=utf-8'),'cost-export');
      const exportLessons=button(tools,t('导出失败复盘','Export failure notes','失敗記録を出力'),()=>
        download(name()+'-failures',lessons(),'txt','text/plain;charset=utf-8'),'failure-export');
      const list=el(panel,'div','','cost-list');
      let rows=[];
      function render() {
        list.replaceChildren();
        for (const r of rows.filter(match[filter.value])) {
          const link=button(list,'',()=>locate(r));
          link.dataset.target=r.target;
          link.dataset.status=r.money.status;
          el(link,'strong',heading(r));
          el(link,'span',[r.entry.cost.trim() || '—',label[r.money.status],r.reason,r.model].filter(Boolean).join(' · '));
        }
        if (rows.length && !list.children.length) el(list,'p',t('此筛选下没有记录。','No matching records.','該当する記録はありません。'));
      }
      filter.onchange=render;
      return ()=>{
        rows=records();
        panel.hidden=!rows.length;
        if (!rows.length) filter.value='all';
        subtotals.textContent=rows.length?[byShot,...breakdown(rows,'shot'),'',byModel,...breakdown(rows,'model')].join('\n'):'';
        stats.replaceChildren();
        if (rows.length) for (const text of summary(rows)) el(stats,'span',text);
        for (const opt of filter.options) opt.textContent=groups[opt.value]+' · '+rows.filter(match[opt.value]).length;
        exportLessons.disabled=!rows.some(r=>r.failure || r.issues.length);
        render();
        return rows;
      };
    }
    return {dashboard,records,report,lessons,csv,summary,locate};
  }
  return {create,parse,decimal,totals,causes,validCause};
})();
