// Project-local observations. A returned task and its archived take are one
// attempt. A failed retry can also be a marker rework, but has only one charge.
window.productionQuality=(()=>{
  const finished=r=>r.job && (r.failure || r.entry.id!==undefined || r.job.state==='returned');
  function analyze(board,records,t) {
    const shots=board.shots.map((s,i)=>({i,failed:0,closed:0,issues:new Set(),revised:0,targets:[]}));
    const retries=new Set(board.shots.flatMap(s=>(s.failures || []).map(f=>f.retryKey).filter(Boolean)));
    const topics=new Map(),models=new Map(),units=new Set();
    let closed=0,failed=0,duplicates=0,rework=0,unknown=0,unnamed=0;
    function issue(shot,code,label) {
      shot.issues.add(label);
      if (!topics.has(code)) topics.set(code,{code,label,indices:new Set()});
      topics.get(code).indices.add(shot.i);
    }
    for (const r of records) {
      if (!finished(r)) continue;
      const shot=shots[r.i],extra=!!r.job.rework || retries.has(r.job.key);
      if (r.money.status==='duplicate') {
        duplicates++;
        if (extra) unknown++;
        shot.targets.push({r,extra});
        continue;
      }
      closed++;shot.closed++;
      if (r.failure) {
        failed++;shot.failed++;
        issue(shot,'job-'+(r.entry.cause || 'unknown'),r.reason);
      }
      if (r.failure || extra) shot.targets.push({r,extra});
      if (!extra) continue;
      rework++;
      const name=r.model.trim().replace(/\s+/g,' '),key=lessonRecommendations.normalize(name);
      if (!key) unnamed++;
      if (!models.has(key)) models.set(key,{name,amounts:new Map(),unknown:[],free:[]});
      const group=models.get(key),m=r.money;
      if (m.status==='ok') {
        units.add(m.unit);
        if (!group.amounts.has(m.unit)) group.amounts.set(m.unit,{sum:0n,shots:[]});
        const part=group.amounts.get(m.unit);
        part.sum+=m.amount;
        part.shots.push(r.i);
      } else if (m.status==='zero') group.free.push(r.i);
      else {unknown++;group.unknown.push(r.i);}
    }
    // A saved take can be reviewed without a submitted generation task.
    // Count an issue once per shot even when several versions have it.
    for (const shot of shots) for (const v of board.shots[shot.i].takes || []) {
      const findings=clipInspection.lessonTopics(t,v.assessment);
      if (v.reworkResult==='remains') findings.push({code:'remains',message:t('原问题仍存在','Original issue remains','元の問題が未解決')});
      if (findings.length) shot.revised++;
      for (const f of findings) issue(shot,f.field || f.code,f.message);
    }
    const priorities=[...topics.values()].sort((a,b)=>b.indices.size-a.indices.size);
    const risks=shots.filter(s=>s.closed || s.targets.length || board.shots[s.i].takes?.length)
      .sort((a,b)=>b.failed-a.failed || b.revised-a.revised || a.i-b.i);
    const groups=[...models.values()];
    const costs=[...units].sort().map(unit=>{
      const rows=groups.filter(g=>g.amounts.has(unit)).sort((a,b)=>{
        const delta=b.amounts.get(unit).sum-a.amounts.get(unit).sum;
        return delta===0n?0:delta>0n?1:-1;
      });
      return {unit,rows};
    });
    return {closed,failed,duplicates,rework,unknown,unnamed,priorities,risks,costs,groups};
  }
  function create({t,read,delivery,ledger,openWork,number}) {
    const title=t('成片质量复盘','Production review','制作の振り返り');
    const action=t('下一部优先检查','Check first next time','次作の優先確認');
    const cost=t('返工与重试实付','Rework and retry charges','修正・再試行の実費');
    const failures=t('生成失败','Failed generations','生成失敗');
    const revised=t('有问题的版本','Flagged takes','指摘のある試写');
    const shotsLabel=t('镜头','Shots','カット');
    const unknown=t('费用待核对','Check charges','費用を確認');
    const unnamed=t('未填模型','Model missing','モデル未記入');
    const small=t('不足 3 次','Under 3 attempts','3回未満');
    const rules=t('失败率只看已失败或已回片的任务。镜头按失败次数、问题版本数排序。改进建议按涉及镜头数排序，同镜同类只算一次，含旧版本。返工实付按每次实际执行的模型与设置统计，包含已结束的标记返工及失败后的重试，重叠只算一笔。普通首次尝试、待提交和已提交任务不算返工实付。不同单位分开，外部编号重复的任务排除。复盘不改变项目账单。',
      'Failure rates cover failed and returned tasks. Shots sort by failures, then flagged takes. Priorities count distinct shots across all versions. Charges include completed marker reworks and retries after failure, once each, under the actual model and settings. Ordinary first attempts, queued and submitted tasks are excluded from rework charges. Units stay separate. Duplicate provider IDs are excluded. Billing is unchanged.',
      '失敗率の対象は失敗・受領済みタスクです。失敗回数、指摘のある試写数の順に表示。改善案は旧版も含め同じ指摘をカット単位で集計します。実費は終了したマーカー修正と失敗後の再試行を実際のモデル・設定別に重複なく集計。通常の初回、送信待ち、送信済みは含みません。単位は別集計、外部ID重複は除外。請求額には影響しません。');
    const tips={
      subject:t('开拍前锁定服装和道具，逐镜对照同一张参考图。','Lock wardrobe and props against one reference before shooting.','衣装と小道具を同じ参照画像で照合します。'),
      action:t('先试一个动作，逐帧确认接触点和结束姿势。','Test a single action and check contact and end pose frame by frame.','一つの動作を試し、接触と終わりの姿勢をコマごとに確認します。'),
      frame:t('先用固定机位试构图，再单独加入一种运镜。','Test framing with a locked camera before adding a single move.','固定カメラで構図を試してから動きを一つ加えます。'),
      continuity:t('把前镜尾帧和后镜首帧并排，核对位置与朝向。','Compare adjacent end and start frames for position and direction.','前の末尾と次の先頭を並べ、位置と向きを確認します。'),
      audio:t('用对白核对字幕内容，再按声音调整入点与出点。','Check captions against dialogue, then align cues to the voice.','台詞と字幕を照合し、音声に合わせて表示区間を調整します。'),
      duration:t('先核对回片时长，再锁定剪辑点和字幕时间。','Check returned duration before locking cuts and subtitles.','受領素材の尺を確認してから編集点と字幕を確定します。'),
      ratio:t('用目标画幅试一镜，确认尺寸后再批量生成。','Verify the target aspect ratio on one shot before a batch.','一つのカットで縦横比を確認してから一括生成します。'),
      remains:t('重看原始时间点，每次只改一个字段再对比。','Revisit the original marker and compare one change at a time.','元のマーカーに戻り、一項目ずつ変えて比較します。'),
      'job-input':t('先用一组参考素材测试上传和格式。','Check the upload and format of one reference set first.','参照素材一組でアップロードと形式を確認します。'),
      'job-service':t('先查平台任务状态和扣费，再决定是否重试。','Check provider status and charges before retrying.','再試行前にサービス側の状態と課金を確認します。'),
      'job-quota':t('批量提交前核对剩余额度和单镜预算。','Check quota and per-shot budget before submitting a batch.','一括送信前に残高とカット別の予算を確認します。'),
      'job-settings':t('先用一镜确认模型参数、画幅和时长。','Validate model settings, ratio and duration on one shot.','一つのカットでモデル設定、画面比、尺を確認します。')
    };
    const tip=code=>tips[code] || t('补记失败原因，保留平台返回的错误说明。','Classify the failure and save the provider message.','失敗理由とサービスからのメッセージを記録します。');
    const ids=indices=>[...indices].sort((a,b)=>a-b).map(number).join(', ');
    const rate=(n,total)=>total?n+'/'+total+' ('+Number((100*n/total).toFixed(1))+'%)'+(total<3?' · '+small:''):'—';
    function build(b=read(),records=ledger.records(b),rows=delivery().rows) {
      if (!b || !b.shots.some(s=>s.takes?.length) && !records.some(finished)) return;
      const a=analyze(b,records,t);
      const overview=[
        t('选用且通过','Selected and passed','採用・合格')+' '+rows.filter(r=>r.passed).length+'/'+b.shots.length,
        failures+' '+rate(a.failed,a.closed),
        t('返工与重试','Reworks and retries','修正・再試行')+' × '+a.rework
      ];
      const notes=[
        b.shots.some(s=>s.takes?.some(v=>v.study)) && shotTakes.exerciseLabel(t),
        a.duplicates && t('已排除外部编号重复的任务','Excluded duplicate provider IDs','外部ID重複で除外')+' × '+a.duplicates,
        a.unknown && unknown+' × '+a.unknown,
        a.unnamed && unnamed+' × '+a.unnamed,
        (a.unknown || a.unnamed) && t('仅列已知金额，无法确定哪个模型花费最高。','Known amounts only. The highest-cost model is uncertain.','判明分のみ。最高額のモデルは確定できません。')
      ].filter(Boolean);
      const actions=a.priorities.map(p=>[p.label+' · '+shotsLabel+' '+ids(p.indices),
        tip(p.code)]);
      const amounts=[];
      function addAmount(label,g,indices) {
        amounts.push([label,g.name || unnamed,'× '+indices.length,shotsLabel+' '+ids(new Set(indices))].join(' · '));
      }
      for (const {unit,rows} of a.costs) for (const g of rows) {
        const part=g.amounts.get(unit);
        addAmount(productionLog.decimal(part.sum)+' '+unit,g,part.shots);
      }
      for (const g of a.groups) {
        if (g.free.length) addAmount('0',g,g.free);
        if (g.unknown.length) addAmount(unknown,g,g.unknown);
      }
      const shotLines=a.risks.map(s=>{
        const status=t('当前','Current','現在')+' · '+rows[s.i].reason;
        const text=[number(s.i)+' · '+failures+' '+rate(s.failed,s.closed),
          revised+' × '+s.revised,...s.issues,status].join(' · ');
        const evidence=s.targets.map(({r,extra})=>{
          const type=extra?t('返工或重试','Rework or retry','修正・再試行'):t('首次尝试','First attempt','初回');
          const amount=r.money.status==='duplicate'?t('编号重复，已排除','Duplicate ID excluded','ID重複のため除外'):
            ['ok','zero'].includes(r.money.status)?r.entry.cost.trim():unknown;
          return {r,label:[r.kind,type,r.model || unnamed,amount].join(' · ')};
        });
        return {index:s.i,text,evidence};
      });
      const report=[title,overview.join('   /   '),...notes,
        ...(actions.length?['',action,...actions.map(pair=>pair.join(' · '))]:[]),
        ...(amounts.length?['',cost,...amounts]:[]),
        ...(shotLines.length?['',shotsLabel,...shotLines.flatMap(row=>[row.text,...row.evidence.map(e=>'  '+e.label)])]:[]),'',rules].join('\n');
      return {overview,notes,actions,amounts,shotLines,report};
    }
    // Read-only teaching records never enter the editor, its ledger or the ZIP.
    function example() {
      const failed=(key,retryKey,model,cost)=>({key,retryKey,ref:key,state:'failed',cause:'service',model,cost});
      const take=(key,model,cost,action)=>({id:1,job:{key,ref:key},model,cost,assessment:{action}});
      const b={shots:[
        {failures:[failed('a','b','DEMO A','1 CNY'),failed('b','c','DEMO A','2 CNY')],takes:[take('c','DEMO B','1.5 CNY','fix')]},
        {failures:[failed('d','e','DEMO B','1 CNY')],takes:[take('e','DEMO A','3 元','fix')]},
        {takes:[take('f','DEMO A','2 CNY','pass')]}
      ]};
      const rows=b.shots.map((s,i)=>({passed:i===2,reason:i===2?t('通过','Passed','合格'):t('需修改','Revise','要修正')}));
      const data=build(b,ledger.records(b),rows);
      data.notes.unshift(t('模拟练习，未写入项目。第 01 镜首次失败的 1 元计入项目费用，之后重试的 2 元与 1.5 元才计入重试费用。',
        'Simulation only, never saved. Shot 01 starts with a 1 CNY failure. Only the next 2 and 1.5 CNY count as retry costs.',
        '保存されない模擬練習です。カット01の初回失敗は1元。再試行費用には続く2元と1.5元のみを含みます。'));
      return data;
    }
    function dashboard(home,{name,download,practice}) {
      const el=studioNode,button=studioButton;
      const panel=el(home,'section','','desk-quality');
      const header=el(panel,'div','','quality-header');
      const heading=el(header,'h3');
      const demo=button(header,'',()=>{simulated=!simulated;render();},'quality-demo');
      const save=button(header,t('导出复盘','Export review','振り返りを出力'),()=>{
        if (simulated) return;
        const text=build()?.report;
        if (text) download(name()+'-quality',text,'txt','text/plain;charset=utf-8');
      },'quality-export');
      const stats=el(panel,'div','','quality-stats');
      const notes=el(panel,'p','','quality-notes');
      const columns=el(panel,'div','','quality-columns');
      function column(label,id) {
        const box=el(columns,'div');
        el(box,'h4',label);
        return el(box,'div','',id);
      }
      const next=column(action,'quality-next'),money=column(cost,'quality-costs');
      const details=el(panel,'details');
      const summary=el(details,'summary');
      const list=el(details,'div','','quality-shots');
      const help=el(panel,'details');
      el(help,'summary',t('统计范围与算法','How counts work','集計対象と計算方法'));
      el(help,'p',rules);
      let simulated=practice,original,current,previous;
      function render() {
        const data=simulated?example():current;
        panel.hidden=!data;
        if (!data) {
          for (const box of [stats,notes,next,money,list]) box.replaceChildren();
          return;
        }
        panel.classList.toggle('is-demo',simulated);
        heading.textContent=(simulated?'DEMO · ':'')+title;
        demo.textContent=simulated?t('返回项目','Back to project','作品に戻る'):t('试用模拟数据','Try sample data','模擬データで試す');
        demo.setAttribute('aria-pressed',String(simulated));
        save.hidden=simulated;
        stats.replaceChildren();
        for (const text of data.overview) el(stats,'span',text);
        notes.textContent=data.notes.join('\n');
        notes.hidden=!data.notes.length;
        next.replaceChildren();
        for (const [why,tip] of data.actions) {
          const box=el(next,'article');
          el(box,'strong',why);
          el(box,'p',tip);
        }
        if (!data.actions.length) el(next,'p',t('尚无失败或修改记录。','No failures or revisions recorded.','失敗や修正の記録はありません。'));
        money.replaceChildren();
        for (const text of data.amounts) el(money,'article',text);
        if (!data.amounts.length) el(money,'p',t('暂无可汇总的返工费用。','No rework charges to total.','集計できる修正費用はありません。'));
        summary.textContent=t('查看逐镜记录','See shot history','カット別の履歴')+' · '+data.shotLines.length;
        list.replaceChildren();
        for (const {index,text,evidence} of data.shotLines) {
          const line=el(list,'article');
          if (simulated) {
            el(line,'strong',text);
            for (const e of evidence) el(line,'p',e.label);
          } else {
            button(line,text,()=>openWork(index),'quality-shot-'+number(index));
            for (const e of evidence) button(line,e.label,()=>ledger.locate(e.r));
          }
        }
      }
      if (practice) home.prepend(panel);
      return (records,rows)=>{
        if (original && original!==read()) {simulated=false;previous=undefined;}
        original=read();
        current=build(original,records,rows);
        // Keep focus and scroll when an unrelated project field changes.
        if (previous && previous===current?.report && simulated===panel.classList.contains('is-demo')) return;
        previous=current?.report;
        render();
      };
    }
    return {title,build,dashboard,tip};
  }
  return {create,analyze,finished};
})();
