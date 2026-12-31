// A manual production log. No provider requests, file paths or credentials.
window.shotJobs=(()=>{
  const states=['queued','sent','returned','failed'];
  const single=value=>typeof value==='string' && value.length<=120 && !/[\r\n]/.test(value);
  const identity=j=>j && shotTakes.validLink(j.key) && single(j.format) && j.format.trim() &&
    single(j.ref) && typeof j.note==='string';
  function valid(shots) {
    const keys=new Set();
    function unique(job) {
      if (!identity(job) || keys.has(job.key)) return false;
      keys.add(job.key);
      return true;
    }
    function attempt(j,history) {
      if (!unique(j) || !states.includes(j.state) || typeof j.prompt!=='string' || !j.prompt.trim() ||
          typeof j.negative!=='string' || typeof j.edit!=='string' || typeof j.referenceChanged!=='boolean' ||
          !single(j.model) || !single(j.cost)) return false;
      const optional=['cause','plan','retryKey'].filter(k=>Object.hasOwn(j,k));
      if (Object.keys(j).length!==11+optional.length+Number(j.rework!==undefined) || (history && j.state!=='failed')) return false;
      if (optional.length && (j.state!=='failed' || !productionLog.validCause(j.cause) ||
          (j.plan!==undefined && typeof j.plan!=='string'))) return false;
      return j.retryKey===undefined || (history && shotTakes.validLink(j.retryKey) && j.retryKey!==j.key);
    }
    const validShots=shots.every(s=>{
      if (!s || (s.takes!==undefined && !Array.isArray(s.takes)) || (s.job!==undefined && (!attempt(s.job,false) || !shotRework.valid(s,s.job.rework)))) return false;
      const earlier=new Set();
      if (s.failures!==undefined && (!Array.isArray(s.failures) || !s.failures.every(j=>{
        if (!attempt(j,true) || !shotRework.valid(s,j.rework) || earlier.has(j.retryKey)) return false;
        earlier.add(j.key);
        return true;
      }))) return false;
      return (s.takes || []).every((v,i)=>v && (v.job===undefined || (unique(v.job) && Object.keys(v.job).length===4+Number(v.job.rework!==undefined) && shotRework.valid(s,v.job.rework,i))));
    });
    if (!validShots) return false;
    // A deleted retry may be missing. Never link to another shot or two prior attempts.
    const retries=new Set();
    return shots.every(s=>{
      const own=new Set([s.job?.key,...(s.takes || []).map(v=>v.job?.key),...(s.failures || []).map(j=>j.key)]);
      return (s.failures || []).every(({retryKey:key})=>{
        if (!key) return true;
        if (retries.has(key) || (keys.has(key) && !own.has(key))) return false;
        retries.add(key);
        return true;
      });
    });
  }
  function receipt(t,j,s) {
    return [t('生成任务','Generation task','生成タスク')+' · '+j.key+' · '+j.format,
      j.ref && t('外部编号','External ID','外部ID')+' · '+j.ref,j.note,shotRework.summary(t,s,j.rework)].filter(Boolean).join('\n');
  }
  function create({t,read,number,snapshot,format,findings,fits,commit,commitStatus,select,review,download,name}) {
    const el=studioNode,button=studioButton;
    const title=t('逐镜生成任务','Generation tasks','カット別の生成タスク');
    const manual=t('仅在本机登记。请自行提交到模型平台并更新进度。请勿填写密钥。',
      'Local log only. Submit to your provider and update status manually. Never enter secrets.',
      '端末内の記録です。外部サービスへの送信と進捗更新は手動です。秘密情報は入力しないでください。');
    const labels={queued:t('待提交','Queued','送信待ち'),sent:t('已提交','Submitted','送信済み'),
      returned:t('已回片','Received','受領済み'),failed:t('失败','Failed','失敗'),
      stale:t('分镜有变','Outdated','要再確認')};
    function reason(i) {
      const j=read().shots[i].job;
      if (!j) return '';
      return shotTakes.reason(t,j,snapshot(i)) ||
        (format()!==j.format?t('提示词格式有变','Format changed','書式変更'):'');
    }
    function rows() {
      return (read()?.shots || []).flatMap((s,i)=>{
        const job=s.job;
        if (!job) return [];
        const warning=reason(i);
        return [{i,job,warning,group:warning?'stale':job.state}];
      });
    }
    function references(i) {
      const b=read(),s=b.shots[i];
      const refs=['S'+number(s.place),...s.cast.map(number).map(n=>'P'+n)];
      const paths=[];
      if (b.placesImages?.[s.place]) paths.push('references/'+refs[0]+'.jpg');
      s.cast.forEach((id,n)=>{if (b.castImages?.[id]) paths.push('references/'+refs[n+1]+'.jpg');});
      if (s.firstFrame) paths.push('frames/'+number(i)+'-start.jpg');
      if (s.lastFrame) paths.push('frames/'+number(i)+'-end.jpg');
      return [t('项目登记项','Project references','登録項目')+' · '+refs.join(' / '),
        paths.length && t('项目 ZIP 内图片','Images in project ZIP','プロジェクトZIP内の画像')+' · '+paths.join(' · ')].filter(Boolean).join('\n');
    }
    function report(queueOnly=false) {
      const list=rows().filter(row=>!queueOnly || row.group==='queued');
      if (!list.length) return '';
      const lines=list.map(({i,job:j,warning})=>[
        number(i)+' · '+labels[j.state]+(warning?' · '+labels.stale+' · '+warning:''),
        receipt(t,j,read().shots[i]),j.state==='failed' && causes[j.cause || 'unknown'],j.plan,!warning && references(i),j.model && t('模型','Model','モデル')+' · '+j.model,
        j.cost && t('费用','Cost','費用')+' · '+j.cost,
        t('任务原文','Task prompt','登録時の入力文'),j.prompt,
        j.negative && t('负面词','Negative prompt','ネガティブ指定')+'\n'+j.negative
      ].filter(Boolean).join('\n'));
      return [title+' · '+list.length,manual,...lines].join('\n\n');
    }
    function fresh(now) {
      return {key:shotTakes.newLink(),state:'queued',model:'',ref:'',cost:'',note:'',format:format(),
        prompt:now.text,negative:now.negative,edit:now.edit,referenceChanged:false};
    }
    function preview(i,change,inspect) {
      const b=read(),s=b.shots[i];
      if (s.job) return {message:t('本镜已有任务，请先处理。','Resolve the current task first.','既存のタスクを先に処理してください。')};
      if (!change.after.trim() || change.before===change.after)
        return {message:t('请填写与当前字段不同的新内容。','Enter a different value.','現在と異なる内容を入力してください。')};
      const next={...s,[change.field]:change.after};
      const candidate={...b,shots:b.shots.slice()};
      candidate.shots[i]=next;
      const now=snapshot(i,candidate);
      const list=inspect(candidate,i,candidate.shots.some(item=>item.cues?.length),now);
      return {candidate,next,now,list,ready:!blocked(list),field:change.field,after:change.after,
        prompt:[now.text,now.negative].filter(Boolean).join('\n\n'),message:list.map(f=>f.message).join('\n')};
    }
    function stage(i,change,inspect,item) {
      const b=read(),s=b.shots[i];
      if (shotTakes.full(s)) return {message:t('版本已满。','Take limit reached.','試写数の上限です。')};
      const planned=preview(i,change,inspect);
      if (!planned.now) return planned;
      const {candidate,next,now,prompt}=planned;
      const {v}=shotRework.origin(s,change);
      const stale=shotTakes.reason(t,v,snapshot(i));
      const message=[stale && 'V'+v.id+' · '+stale,planned.message].filter(Boolean).join('\n');
      if (!planned.ready) return {prompt,message};
      return {prompt,message,submit(){
        if (read()!==b || b.shots[i]!==s || s.job || s[change.field]!==change.before) return;
        next.job={...fresh(now),rework:change};
        if (item) lessonResults.append(next,item,'rework',next.job.key);
        if (!fits(candidate)) return alert(t('改稿和任务将超过 1 MB，本镜未改动。','Over 1 MB. Shot unchanged.','1 MBを超えるため変更しませんでした。'));
        const confirmEdit=t('只替换下列字段，并新建本地任务？','Replace only this field and create a local task?','この項目だけを置換し、端末にタスクを作成しますか？');
        if (!confirm([confirmEdit,shotRework.summary(t,s,change),message].filter(Boolean).join('\n\n'))) return;
        // Keep shot identity so that existing clip attachments follow the shot.
        s[change.field]=change.after;
        s.job=next.job;
        if (item) s.lessonUses=next.lessonUses;
        commit();
        const panel=document.getElementById('shot-job');
        panel.open=true;
        panel.scrollIntoView?.({block:'start'});
      }};
    }
    function createBatch(indices) {
      if (!indices.length) return;
      const b=read();
      const shots=b.shots.slice();
      for (const i of indices) {
        const s=shots[i], now=snapshot(i);
        if (s.job || shotTakes.full(s) || !s.action.trim()) return;
        shots[i]={...s,job:fresh(now)};
      }
      if (!fits({...b,shots})) return alert(t('加入任务后将超过 1 MB，未添加任何任务。',
        'Over 1 MB. No tasks were added.','1 MBを超えるため、タスクを追加しませんでした。'));
      for (const i of indices) b.shots[i].job=shots[i].job;
      commit();
    }
    const blocked=list=>list.some(f=>['duration','required','variable'].includes(f.code));
    function open(i) {
      if (!read()?.shots[i]) return;
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
      select(i);
      const panel=document.getElementById('shot-job');
      panel.open=true;
      panel.querySelector('summary').focus({preventScroll:true});
      panel.scrollIntoView?.({block:'start'});
    }
    let available=0;
    function candidates(checks) {
      return checks.flatMap((list,i)=>{
        const s=read().shots[i];
        return !list.length && !s.job && !s.takes?.length && !s.failures?.length ? [i] : [];
      });
    }
    function updateCandidates(checks) { available=candidates(checks).length; }
    function dashboard(home) {
      const panel=el(home,'section','','desk-jobs');
      const heading=el(panel,'h3');
      el(panel,'p',manual);
      const tools=el(panel,'div');
      const hint=el(panel,'p',t('有过试片或仍有检查提示？可到故事板逐镜建单。待提交文件只含未过期的待提交任务。',
        'For shots with takes or findings, create a task on the storyboard. Queued export skips changed shots.',
        '試写履歴や指摘がある場合は絵コンテで個別に作成してください。変更があるカットは送信待ちの出力から除外します。'));
      const batch=button(tools,'',()=>{
        const indices=candidates(findings());
        if (!indices.length) return;
        if (!confirm(t('为无检查提示、无任务且无试片版本的镜头建单？',
          'Create local tasks for shots with no findings, tasks or takes?',
          '指摘・タスク・試写履歴がないカットにタスクを作成しますか？')+'\n'+indices.map(number).join(' / '))) return;
        createBatch(indices);
      },'jobs-batch');
      const filter=el(tools,'select','','jobs-filter');
      filter.setAttribute('aria-label',t('筛选任务','Filter tasks','タスクを絞り込む'));
      const groups={all:t('全部','All','すべて'),...labels};
      for (const key of Object.keys(groups)) el(filter,'option',groups[key]).value=key;
      const sendFile=only=>download(name()+(only?'-queue':'-jobs'),report(only),'txt','text/plain;charset=utf-8');
      const queued=button(tools,t('导出待提交提示词','Export queued prompts','送信待ちを出力'),()=>sendFile(true),'jobs-queue');
      const all=button(tools,t('导出未归档任务','Export open tasks','未保存タスクを出力'),()=>sendFile(false),'jobs-export');
      const list=el(panel,'div','','jobs-list');
      function render() {
        const b=read();
        panel.hidden=!b;
        if (!b) { list.replaceChildren(); batch.disabled=true; filter.value='all'; return; }
        const items=rows();
        hint.hidden=available===b.shots.length;
        heading.textContent=title+' · '+items.length+' / '+b.shots.length;
        batch.textContent=t('批量加入无提示、无版本的镜头','Queue new shots with no findings','指摘・履歴のないカットを追加')+' · '+available;
        batch.disabled=!available;
        filter.hidden=queued.hidden=all.hidden=!items.length;
        if (!items.length) filter.value='all';
        queued.disabled=!items.some(r=>r.group==='queued');
        const match=(r,key)=>key==='all' || r.group===key || (key==='failed' && r.job.state==='failed');
        for (const opt of filter.options) opt.textContent=groups[opt.value]+' · '+items.filter(r=>match(r,opt.value)).length;
        list.replaceChildren();
        for (const {i,job:j,group,warning} of items.filter(r=>match(r,filter.value))) {
          const row=button(list,'',()=>open(i),'job-shot-'+number(i));
          row.dataset.group=group;
          el(row,'strong',[number(i),labels[j.state],j.ref || j.key.slice(0,8),j.model].filter(Boolean).join(' · '));
          el(row,'span',warning || b.shots[i].action.slice(0,78));
        }
        if (items.length && !list.children.length) el(list,'p',t('此筛选下暂无任务。','No matching tasks.','該当するタスクはありません。'));
      }
      filter.onchange=render;
      return render;
    }
    const causes=productionLog.causes(t);
    function failureFields(parent,j,prefix) {
      const fields=el(parent,'div','',prefix+'details');
      const cause=el(el(fields,'label',t('生成失败原因','Failure category','生成失敗の原因')),'select','',prefix+'cause');
      for (const [key,text] of Object.entries(causes)) el(cause,'option',text).value=key;
      cause.value=j.cause || 'unknown';
      cause.onchange=()=>{
        if (j.state!=='failed') return;
        if (cause.value==='unknown') delete j.cause;
        else j.cause=cause.value;
        commitStatus();
      };
      const plan=studioField(fields,t('下次只改哪一处','One change for the retry','再試行で変える点'),j.plan || '',value=>{
        if (j.state!=='failed') return;
        if (value) j.plan=value;
        else delete j.plan;
      },prefix+'plan',2);
      return {fields,cause,plan};
    }
    function archiveFailure(i,retry) {
      const b=read(),s=b.shots[i],j=s.job;
      if (j?.state!=='failed') return;
      const list=retry?findings()[i]:[];
      if (retry && (blocked(list) || shotTakes.full(s))) return;
      const message=retry ? t('保留此次失败记录，按当前分镜新建任务？新任务的编号、费用和备注需要重新填写。',
        'Save the failed attempt and queue the current shot? Enter a new provider ID, cost and notes for the new task.',
        '失敗を記録し、現在のカットでタスクを作成しますか？新しい外部ID・費用・メモは再入力してください。') :
        t('归档本次失败，暂不建新任务？','Archive this failure without creating a new task?','再試行せず失敗を記録しますか？');
      if (!confirm([message,...list.map(v=>v.message)].join('\n'))) return;
      const next={...s};
      const record={...j};
      if (retry) {
        next.job=fresh(snapshot(i));
        if (j.rework) next.job.rework=j.rework;
        if (j.format===next.job.format) next.job.model=j.model;
        record.retryKey=next.job.key;
      } else delete next.job;
      next.failures=[...(s.failures || []),record];
      const shots=b.shots.slice();
      shots[i]=next;
      if (!fits({...b,shots})) return alert(t('项目将超过 1 MB，原任务未改动。请先备份并精简。',
        'Over 1 MB. Original task unchanged. Back up and reduce the project first.',
        '1 MBを超えるため変更していません。バックアップして容量を減らしてください。'));
      b.shots[i]=next;
      commit();
    }
    function history(parent,s) {
      if (!s.failures?.length) return;
      const root=el(parent,'details','','job-history');
      el(root,'summary',t('失败记录','Failed attempts','失敗履歴')+' · '+s.failures.length);
      for (let k=s.failures.length-1;k>=0;k--) {
        const j=s.failures[k],prefix='failure-'+k+'-';
        const row=el(root,'details','',prefix+'row');
        el(row,'summary',['F'+(k+1),j.ref || j.key,j.model].filter(Boolean).join(' · '));
        if (j.retryKey) el(row,'p',t('重试任务','Retry','再試行')+' · '+j.retryKey);
        const ref=studioField(row,t('外部任务编号','Provider job ID','外部タスクID'),j.ref,v=>{j.ref=v;},prefix+'ref');
        ref.maxLength=120;
        const cost=studioField(row,t('实际费用与单位','Cost and unit','費用と単位'),j.cost,v=>{j.cost=v;},prefix+'cost');
        cost.maxLength=120;
        cost.placeholder='CNY 1.25 / 3 credits';
        studioField(row,t('失败备注','Notes','失敗メモ'),j.note,v=>{j.note=v;},prefix+'note',2);
        failureFields(row,j,prefix);
        el(row,'pre',[j.key,j.format,shotRework.summary(t,s,j.rework),j.prompt,j.negative].filter(Boolean).join('\n\n'));
      }
    }
    function editor(parent,i,keep) {
      const s=read().shots[i],j=s.job;
      history(parent,s);
      const panel=el(parent,'details','','shot-job');
      panel.open=keep;
      const heading=el(panel,'summary');
      el(panel,'p',manual);
      if (!j) {
        heading.textContent=t('为本镜建生成任务','Create a generation task','このカットのタスクを作成');
        const add=button(panel,t('加入待提交','Add to queue','送信待ちに追加'),()=>{
          const list=findings()[i];
          if (blocked(list)) return;
          if (list.length && !confirm(t('仍有检查提示，确认按当前内容建单？','Create a task despite these findings?','指摘が残っています。タスクを作成しますか？')+
            '\n'+list.map(v=>v.message).join('\n'))) return;
          createBatch([i]);
        },'job-add');
        const hint=el(panel,'p');
        return list=>{
          add.disabled=blocked(list) || shotTakes.full(s);
          hint.textContent=shotTakes.full(s)?t('版本已满。','Take limit reached.','試写数の上限です。'):
            blocked(list)?t('请先补齐必填项与变量。','Fill required fields and variables first.','必須項目と変数を記入してください。'):'';
          hint.hidden=!hint.textContent;
        };
      }
      el(panel,'p',j.key+' · '+j.format);
      if (j.rework) el(panel,'pre',shotRework.summary(t,s,j.rework),'job-rework');
      const warn=el(panel,'p','','job-warning');
      el(panel,'p',t('收到视频后，选「已回片」并开始验收。保存到本镜版本时，任务编号、备注和费用会随版本归档。',
        'On receipt, choose Received and start inspection. Saving the review as a take archives the task ID, notes and cost.',
        '動画が届いたら「受領済み」を選んで確認します。試写を保存すると、ID・メモ・費用もその版に残ります。'));
      const state=el(el(panel,'label',t('实际进度','Actual status','実際の進捗')),'select','','job-state');
      for (const key of states) el(state,'option',labels[key]).value=key;
      state.value=j.state;
      state.onchange=()=>{
        if (j.state==='failed' && state.value!=='failed') {
          if (!confirm(t('仅更正本次状态？这会清除失败分类和重试计划。要保留本次费用并重试，请取消后使用「保留失败记录并重试」。',
            'Correct this status and clear the failure category and plan? To keep this attempt and its cost, cancel and use Save failure and retry.',
            '状態を訂正して失敗分類・計画を消しますか？履歴と費用を残す場合はキャンセルし「記録して再試行」を使用してください。'))) {
            state.value=j.state;return;
          }
          delete j.cause;delete j.plan;
          failure.cause.value='unknown';failure.plan.value='';
        }
        j.state=state.value;refresh();commitStatus();
      };
      const pairs=el(panel,'div');
      pairs.className='shot-fields';
      for (const [key,label] of [['model',t('模型与设置','Model and settings','モデル・設定')],
        ['ref',t('外部任务编号','Provider job ID','外部タスクID')],['cost',t('实际费用与单位','Cost and unit','費用と単位')],
        ['note',t('生成备注或失败原因','Notes or failure reason','メモ・失敗理由')]]) {
        const field=studioField(pairs,label,j[key],value=>{j[key]=value;},'job-'+key,key==='note'?2:0);
        if (key!=='note') field.maxLength=120;
        if (key==='cost') field.placeholder='CNY 1.25 / 3 credits';
      }
      const failure=failureFields(panel,j,'job-');
      const actionsFailed=el(failure.fields,'div');
      actionsFailed.className='studio-tools';
      const retry=button(actionsFailed,t('保留失败记录并重试','Save failure and retry','記録して再試行'),()=>archiveFailure(i,true),'job-retry');
      button(actionsFailed,t('只归档失败记录','Archive failure only','失敗のみ記録'),()=>archiveFailure(i,false),'job-file');
      const retryHint=el(failure.fields,'p',t('请先补齐变量和必填项，并给新版本留出位置。','Fill required fields and variables and leave room for a new take.','必須項目と変数を入力し、試写の空きを確保してください。'));
      const saved=el(panel,'details');
      el(saved,'summary',t('任务原文','Task prompt','登録時の入力文'));
      el(saved,'pre',j.prompt+(j.negative?'\n\n'+t('负面词','Negative prompt','ネガティブ指定')+'\n'+j.negative:''));
      const actions=el(panel,'div');
      actions.className='studio-tools';
      const inspect=button(actions,t('用回片开始验收 →','Inspect received clip →','受領した動画を確認 →'),()=>{
        if (j.state==='returned' && !reason(i) && review.forJob(j))
          document.dispatchEvent(new CustomEvent('desk-view',{detail:'review'}));
      },'job-review');
      button(actions,t('移除本机任务','Remove local task','端末のタスクを削除'),()=>{
        if (!confirm(t('将移除任务原文、费用与备注。可先在首页导出。外部任务不会取消。继续？',
          'Remove this local task, cost and notes? Export first if needed. External jobs are unaffected.',
          '入力文、費用、メモを削除しますか？必要に応じて先に出力してください。外部の処理は継続します。'))) return;
        delete s.job;commit();
      },'job-remove');
      function refresh(checks) {
        failure.fields.hidden=j.state!=='failed';
        retry.disabled=failure.fields.hidden || shotTakes.full(s) || blocked(checks || findings()[i]);
        retryHint.hidden=!retry.disabled;
        const warning=reason(i);
        heading.textContent=title+' · '+labels[j.state]+(warning?' · '+labels.stale:'');
        warn.hidden=!warning;
        warn.textContent=warning+' · '+t('已从待提交清单排除。请核对原文，导出后可移除重建。',
          'Excluded from queued prompts. Check the saved text, export and recreate as needed.',
          '送信待ちの出力から除外。元の記述を確認し、必要なら出力後に作り直してください。');
        inspect.disabled=!!warning || j.state!=='returned' || shotTakes.full(s);
      }
      return refresh;
    }
    return {dashboard,editor,reason,report,preview,stage,updateCandidates};
  }
  return {valid,receipt,create};
})();
