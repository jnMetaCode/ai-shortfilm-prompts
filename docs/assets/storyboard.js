// Shared presentation helpers. Never interpret project text as markup.
function studioNode(parent, tag, text = '', id = '') {
  const node = document.createElement(tag);
  if (id) node.id = id;
  node.textContent = text;
  parent.append(node);
  return node;
}

function studioButton(parent, label, action, id) {
  const node = studioNode(parent, 'button', label, id);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function studioField(parent, label, value, change, id, rows = 0) {
  const node = studioNode(studioNode(parent, 'label', label), rows ? 'textarea' : 'input', '', id);
  if (rows) node.rows = rows;
  node.value = value;
  node.oninput = () => change(node.value);
  return node;
}

function attachStoryboard({t, download, review, compare, reviewShot, name, changed, genre, shotPlan, output, fits, locate, selected}) {
  const el = studioNode, button = studioButton, field = studioField;
  const panel = document.getElementById('storyboard');
  const summary = el(panel, 'summary', t('多镜头故事板','Storyboard','絵コンテ'));
  const count = el(summary, 'span');
  const body = el(panel, 'div');
  const shotLabel = t('镜头','Shot','カット');
  const place = t('场景','Location','場所');
  const cast = t('人物与主体','Cast & subjects','人物・被写体');
  const look = t('全片统一的光线、镜头与色调','Shared lighting, lens and grade','共通の光・レンズ・色調');
  const continuity = {
    daytime:t('故事时间','Story time','劇中の時間'),
    lighting:t('本镜光线','Shot lighting','カットの光'),
    propState:t('道具位置与状态','Prop position and state','小道具の位置と状態')
  };
  const links = scriptModel(t);
  const labels = {
    action:t('动作','Action','動作'), camera:t('景别与运镜','Framing and camera','画角とカメラ'),
    sound:t('声音 / 台词','Audio / dialogue','音・セリフ'), start:t('入镜状态','Opening state','開始時の状態'),
    end:t('出镜状态','Closing state','終了時の状態')
  };
  const number = i => String(i + 1).padStart(2, '0');
  const writing = shotWriting(t);
  const jumpLabel = t('有意跳切或转场','Intentional change of scene or time','意図的な場面転換');
  let board, active = 0, updateView, player, timeline, refreshNegative;
  const person=id=>writing.person(board,id);
  const format=()=>writing.formats[board?.format || 'standard'];
  const negative=()=>['kling','veo'].includes(board?.format) ? output()[1] : '';
  const demoParam = window.shortfilmEntry.get('demo');
  let demoPending = (genre()==='product-commercial' && ['watch','director','inspection'].includes(demoParam)) ||
    (genre()==='micro-drama' && ['cast','preflight'].includes(demoParam));
  const clips=clipReel({t,review,download,pauseStills:()=>player?.pause()});
  let drawnBoard;
  panel.addEventListener('toggle', () => { if (!panel.open) { clips.pause(); player?.pause(); timeline?.cancel(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player?.pause(); });
  const newShot = previous => ({
    seconds:'4', cast:previous ? [...previous.cast] : [], place:previous?.place ?? 0,
    start:previous?.end || '', end:'', action:'', camera:'', sound:'', jump:false,
    daytime:previous?.daytime || '',lighting:previous?.lighting || '',propState:previous?.propState || ''
  });
  const blank = () => ({look:'', cast:[''], places:[''], shots:[newShot()]});
  function assetConflict(item) {
    if (!board) return;
    const ids=board[item.kind].flatMap((name,id)=>name.trim()===item.name?[id]:[]);
    if (ids.length!==1) return;
    const id=ids[0], cast=item.kind==='cast';
    const profile=cast ? board.profiles?.[id] : null;
    const image=board[item.kind+'Images']?.[id] || null;
    if (image===item.image && ['appearance','wardrobe','props'].every(k=>(profile?.[k] || '')===(item.profile?.[k] || ''))) return;
    const shots=board.shots.flatMap((s,i)=>(cast?s.cast.includes(id):s.place===id)?[number(i)]:[]);
    return {profile,image,shots};
  }
  const shelf=createAssetShelf({t,download,read:()=>board,use:useAsset,conflict:assetConflict});
  function useAsset(item,scope,alias) {
    const b=board ? JSON.parse(JSON.stringify(board)) : blank();
    const shot=b.shots[active];
    const key=item.kind, images=key+'Images', people=key==='cast';
    const matches=b[key].flatMap((v,i)=>v.trim()===item.name?[i]:[]);
    if (matches.length>1) throw Error(t('项目中有多个同名项，请先区分名称。','Rename duplicate entries in the project first.','先に同名の設定を区別してください。'));
    const prior=matches[0];
    if (scope==='copy' && (!alias || b[key].some(v=>v.trim()===alias)))
      throw Error(t('请填写未使用的新名称。','Choose an unused name.','未使用の名前を入力してください。'));
    if (scope==='all' && !confirm(t('将替换所有关联镜头的同名资料，素材中缺少的档案或图片也会清除。继续？',
      'Replace this entry for every linked shot? Missing profile or image data will clear the corresponding fields.',
      '関連する全カットを更新しますか？素材にない設定や画像もクリアされます。'))) return false;
    let id=scope==='copy' ? undefined : prior;
    if (id===undefined) {
      const empty=b[key].length===1 && !b[key][0] && !b[images]?.[0] && !(people && b.profiles?.[0]);
      if (empty) id=0;
      else {
        if (b[key].length>=64) throw Error(t('登记项已满。','Registry is full.','登録数が上限です。'));
        id=b[key].length;
        b[key].push('');
        b[images]?.push(null);
        if (people) b.profiles?.push(null);
      }
      b[key][id]=alias || item.name;
    }
    if (item.image || (scope==='all' && b[images]?.[id])) {
      b[images] ??= b[key].map(()=>null);
      shotTakes.replaceReference(b,key,id,item.image);
      b[images][id]=item.image;
      if (!b[images].some(Boolean)) delete b[images];
    }
    if (people) {
      if (item.profile || (scope==='all' && b.profiles?.[id])) {
        b.profiles ??= b.cast.map(()=>null);
        b.profiles[id]=item.profile || null;
        if (!b.profiles.some(Boolean)) delete b.profiles;
      }
      if (!shot.cast.includes(id)) {
        const replace=scope==='copy' && shot.cast.includes(prior);
        if (b.castImages?.[id] || (replace && b.castImages?.[prior])) shotTakes.invalidate(shot,true);
        if (replace) shot.cast=shot.cast.map(v=>v===prior ? id : v);
        else shot.cast.push(id);
      }
    } else {
      if (shot.place!==id) shotTakes.invalidate(shot,false);
      shot.place=id;
    }
    if (!fits(b)) throw Error(t('项目将超过 1 MB。','Project would exceed 1 MB.','1 MBを超えます。'));
    clips.transfer(b.shots,true);
    board=b;
    commit();
    return true;
  }
  function importPlan() {
    const {subjects,place,look,beats,direction} = shotPlan();
    if (!list(beats) || !beats.every(beat => validDuration(beat.seconds))) {
      return alert(t('未找到可拆分的分镜，请检查第 5 段和时间标记。','Check the section 5 heading and shot markers.','第5項と時刻の表記を確認してください。'));
    }
    const b = blank();
    b.look = look || '';
    if (direction) b.direction=direction;
    if (subjects.length) b.cast = subjects;
    b.places = [place || ''];
    b.shots = beats.map(beat => ({...newShot(), ...beat, cast:subjects.map((_,i)=>i)}));
    return start(b);
  }
  function example() {
    const b = blank();
    const samples = storyboardExamples(t);
    const [style, subjects, locations, beats] = samples[genre() === 'travel-vlog' ? 'drone-fpv' : genre()] || samples.default;
    b.look = style;
    b.cast = subjects;
    b.places = locations;
    if (genre()==='micro-drama') {
      b.profiles = [
        {appearance:t('黑色短发，左眉一颗痣','Short black hair, mole by left eyebrow','黒い短髪、左眉のほくろ'),
          wardrobe:t('白衬衫，袖口卷起','White shirt, sleeves rolled up','袖をまくった白シャツ'),
          props:t('蓝色工牌','Blue ID badge','青い社員証')},
        {appearance:t('灰发向后梳','Swept-back grey hair','後ろになでつけた白髪'),
          wardrobe:t('深灰西装','Charcoal suit','濃い灰色のスーツ'),
          props:t('银色钢笔夹在胸袋','Silver pen in breast pocket','胸ポケットに銀のペン')}
      ];
    }
    b.shots = beats.map(([action,camera,start,end,sound],i) => ({
      ...newShot(), action, camera, start, end, sound, cast:subjects.map((_,j) => j)
    }));
    return b;
  }
  const line = v => typeof v === 'string' && !/[\r\n]/.test(v);
  const list = a => Array.isArray(a) && a.length > 0 && a.length <= 64;
  const index = (v,a) => Number.isInteger(v) && v >= 0 && v < a.length;
  const validDuration = s => typeof s === 'string' && /^\d{1,3}(\.\d)?$/.test(s) && +s > 0 && +s <= 600;
  const valid = b => b === undefined || Boolean(b && seriesPlanner.valid(b.episode) && typeof b.look === 'string' &&
    (b.direction===undefined || typeof b.direction==='string') &&
    list(b.cast) && b.cast.every(line) && list(b.places) && b.places.every(line) &&
    list(b.shots) && shotJobs.valid(b.shots) && lessonResults.board(b.shots) && shotTakes.validLinks(b.shots) && b.shots.every(s => s && Object.keys(continuity).every(k=>s[k]===undefined || line(s[k])) &&
      shotTakes.valid(s) && (s.reviewMemo===undefined || typeof s.reviewMemo==='string') && (s.castRecord===undefined || typeof s.castRecord==='string') &&
      validDuration(s.seconds) && boardDirector.valid(s) && typeof s.jump === 'boolean' &&
      index(s.place,b.places) && Array.isArray(s.cast) && new Set(s.cast).size === s.cast.length &&
      s.cast.every(id => index(id,b.cast)) && Object.keys(labels).every(k => typeof s[k] === 'string')) && boardImages.valid(b) && writing.valid(b) && links.validLinks(b.shots));
  const error = t('每镜需填写 0.1 至 600 秒，最多一位小数。','Enter 0.1–600 seconds per shot, with at most one decimal.','各カットは0.1〜600秒、小数第1位まで入力してください。');
  function ranges() {
    let tenths = 0;
    return board.shots.map(s => {
      const start = tenths;
      tenths += validDuration(s.seconds) ? Math.round(+s.seconds * 10) : 0;
      return [start / 10, tenths / 10];
    });
  }
  function prompt(i = active,b=board) {
    if (!b) return '';
    return writing.prompt(b,i,number,{...labels,...continuity},shotLabel);
  }
  // Model-specific prompts can omit the shot number, cut, subtitles and adjacent states.
  // Always compare those independently of the model text. No image bytes are copied.
  function snapshot(i,b=board,neg=negative()) {
    const s=b.shots[i], prev=b.shots[i-1], next=b.shots[i+1];
    const edit=JSON.stringify([i,s.jump,s.transition || 'cut',
      (s.cues || []).map(c=>[c.from,c.to,c.text]),
      prev && [prev.action,prev.end],next && [next.action,next.start,next.jump]]);
    return {text:writing.prompt(b,i,number,{...labels,...continuity},shotLabel),negative:neg,edit};
  }
  function cutDetails(b,i,negativeText) {
    const s=b.shots[i],pick=s.takes?.find(v=>v.chosen);
    const neg=['veo','kling'].includes(b.format) ? negativeText || '' : '';
    return {place:b.places[s.place],cast:s.cast.map(id=>({name:b.cast[id].trim(),profile:writing.person(b,id)})),
      format:writing.formats[b.format || 'standard'],prompt:prompt(i,b),negative:neg,
      take:pick ? ['V'+pick.id,pick.model,pick.prompt,pick.negative,pick.result,pick.cost,
        clipInspection.selection(t,s,snapshot(i,b,neg)).text].filter(Boolean).join('\n') : ''};
  }
  function episodeStats(b,negativeText) {
    const neg=['veo','kling'].includes(b.format)?negativeText || '':'';
    let ticks=0,passed=0,selected=0,pending=0;
    const issues=[];
    for (const [i,s] of b.shots.entries()) {
      ticks+=Math.round(+s.seconds*10);
      const now=snapshot(i,b,neg);
      const decision=clipInspection.selection(t,s,now);
      const add=(code,message,target)=>issues.push({i,code,message,target});
      if (!decision.passed) add('take',decision.text);
      if (s.job) {
        const reason=shotTakes.reason(t,s.job,now) ||
          (s.job.format!==writing.formats[b.format || 'standard'] ? t('提示词格式有变','Format changed','書式変更') : '');
        const states={queued:t('待提交','Queued','送信待ち'),sent:t('已提交','Submitted','送信済み'),
          returned:t('已回片待归档','Received, awaiting archive','受領済み・未保存'),failed:t('任务失败','Failed task','タスク失敗')};
        add('job',[states[s.job.state],reason].filter(Boolean).join(' · '),'job-state');
      }
      // A series handoff also flags dialogue when the whole episode lacks captions.
      for (const f of inspect(b,i,true,now)) if (f.code!=='take') add(f.code,f.message,f.target);
      if (decision.pick) selected++;
      if (decision.passed) passed++;
      if (s.job) pending++;
    }
    return {ticks,shots:b.shots.length,passed,selected,pending,issues};
  }
  function take(bind=false) {
    if (!board) return;
    const s=board.shots[active];
    if (bind && !s.reviewKey) s.reviewKey=bind===true ? shotTakes.newLink() : bind;
    const label=shotLabel+' '+number(active)+(s.source?' ['+s.source.id+']':'')+' · '+format();
    return {label,reviewMemo:s.reviewMemo,rework:shotRework.summary(t,s,s.job?.rework),job:s.job && !jobs.reason(active) ? s.job : undefined,seconds:validDuration(s.seconds)?+s.seconds:undefined,reviewKey:s.reviewKey,...snapshot(active),full:shotTakes.full(s),ready:validDuration(s.seconds) && !!s.action.trim()};
  }
  function prompts() {
    return board.shots.map((_,i)=>prompt(i)).join('\n\n');
  }
  function subtitles() {
    return board ? boardDirector.srt(board.shots,ranges()) : '';
  }
  function shotList() {
    if (!board) return '';
    const times=ranges();
    const text=board.shots.map((shot,i)=>[
      number(i)+(shot.source?' ['+shot.source.id+']':'')+' · '+times[i].join('–')+' s'+(i && shot.jump ? ' · '+jumpLabel : ''),prompt(i),
      shot.reviewMemo && lessons.memoLabel+'\n'+shot.reviewMemo,boardDirector.describe(t,shot,i,times[i])
    ].filter(Boolean).join('\n')).join('\n\n');
    return [format(),text,negative() && t('负面提示词','Negative prompt','ネガティブプロンプト')+'\n'+negative()].filter(Boolean).join('\n\n');
  }
  // Compare a user-approved text snapshot. This does not analyze rendered images.
  function castRecord(s,b=board) {
    return JSON.stringify(s.cast.map(id=>{
      const p=b.profiles?.[id];
      return [b.cast[id],p?.appearance || '',p?.wardrobe || '',p?.props || ''];
    }));
  }
  function inspection(i) {
    return clipInspection.selection(t,board.shots[i],snapshot(i));
  }
  function delivery() {
    const rows=(board?.shots || []).map((s,i)=>({
      ...inspection(i),i,number:number(i),action:s.action.trim(),source:s.source?.id
    }));
    const label=r=>r.number+(r.source?' ['+r.source+']':'')+' · '+r.text;
    const selected=rows.filter(r=>r.pick);
    const pending=rows.filter(r=>!r.passed);
    function selectedText() {
      if (!selected.length) return '';
      const title=t('已选用提示词快照','Selected prompt snapshots','採用版の入力文')+' · '+selected.length+' / '+rows.length;
      return [title,...rows.map(r=>{
        const v=r.pick;
        if (!v) return label(r);
        return [label(r),v.context,v.model,v.prompt,v.negative &&
          t('负面提示词','Negative prompt','ネガティブ指定')+'\n'+v.negative].filter(Boolean).join('\n');
      })].join('\n\n');
    }
    function reworkText() {
      if (!pending.length) return '';
      const title=t('待处理镜头','Shots to review','要確認カット')+' · '+pending.length+' / '+rows.length;
      return [title,...pending.map(r=>[label(r),r.action,r.pick?.result].filter(Boolean).join('\n'))].join('\n\n');
    }
    return {rows,selectedText,reworkText};
  }
  function openWork(i) {
    if (!board?.shots[i]) return;
    document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
    select(i);
    const a=board.shots[i].takes;
    const section=body.querySelector(a?.length?'#shot-takes':'#shot-output');
    section.open=true;
    const pick=a?.find(v=>v.chosen);
    const target=pick ? section.querySelector('#take-'+pick.id+'-row') : section;
    target.open=true;
    target.querySelector('summary').focus({preventScroll:true});
    target.scrollIntoView?.({block:'start'});
  }
  function takeReport(i) {
    return shotTakes.report(t,board.shots[i],snapshot(i));
  }
  const inspect=shotPreflight({t,number,labels,continuity,validDuration,error,castRecord,snapshot});
  const ledger=productionLog.create({t,read:()=>board,number,select,name,download});
  const quality=productionQuality.create({t,read:()=>board,delivery,ledger,openWork,number});
  const jobs=shotJobs.create({t,read:()=>board,number,snapshot,format,findings,fits,commit,commitStatus:changed,select,review,download,name});
  const lessons=createLessonBook({t,labels,download,ledger,changed,selectShot:select,
    current:()=>({board,shot:board?.shots[active],code:shotLabel+' '+number(active)}),
    reference:()=>{
      const shot=board?.shots[active];
      if (!shot) return {};
      const picked=shot.takes?.find(v=>v.chosen);
      const take=picked && !shotTakes.reason(t,picked,snapshot(active)) ? picked : undefined;
      const task=shot.job && !jobs.reason(active) ? shot.job : undefined;
      const model=task?.model.trim() || take?.model.trim() || '';
      return {model,source:model && (task?.model.trim()?t('任务','Task','タスク'):'V'+take.id)};
    },
    plan:(field,after)=>jobs.preview(active,{field,before:board.shots[active][field],after},inspect),
    apply({field,after,candidate,message},item) {
      const shot=board.shots[active],memo=field==='reviewMemo';
      const proposed=candidate || {...board,shots:board.shots.map(s=>s===shot?{...s,reviewMemo:after}:s)};
      lessonResults.append(proposed.shots[active],item,memo?'memo':'prompt');
      if (!fits(proposed)) {
        alert(t('超过 1 MB，本镜未改动。','Over 1 MB. Shot unchanged.','1 MBを超えるため変更しませんでした。'));
        return false;
      }
      if (!memo && !confirm([t('替换当前字段？请重新试片确认效果。','Replace this field? Test the new shot.','この項目を置換しますか？再試写してください。'),
          shotLabel+' '+number(active)+' · '+labels[field],'− '+shot[field],'+ '+after,message].filter(Boolean).join('\n'))) return false;
      shot[field]=after;
      shot.lessonUses=proposed.shots[active].lessonUses;
      if (memo) changed();
      else {
        commit();
        const target=document.getElementById('shot-'+field);
        target.focus({preventScroll:true});
        target.scrollIntoView?.({block:'center'});
      }
      return true;
    }
  });
  const checked=t('文字检查未发现问题，画面和声音仍需试片确认。','No text issues found. Review picture and sound separately.','記述上の問題は見つかりません。映像と音声は試写で確認してください。');
  const checkTitle=t('生成前检查','Preflight','生成前チェック');
  let checkCount=0;
  function findings() {
    const captions=board.shots.some(s=>s.cues?.length);
    return board.shots.map((_,i)=>inspect(board,i,captions));
  }
  function report() {
    const entries=findings().flatMap((list,i)=>list.map(issue=>number(i)+' · '+issue.message));
    return entries.join('\n') || checked;
  }
  function jumpToFinding(i,target) {
    const isNegative=target==='negative';
    document.dispatchEvent(new CustomEvent('desk-view',{detail:isNegative?'prompt':'storyboard'}));
    if (!isNegative) {
      if (target==='previous-end') { i--; target='shot-end'; }
      if (active!==i) select(i);
    }
    let input=isNegative ? document.getElementById('neg-output') || document.getElementById('negative') :
      document.getElementById(target);
    if (target==='shot-people') input=input.querySelector('input');
    if (target==='shot-takes') input=input.querySelector('summary');
    for (let el=input;el;el=el.parentElement) if (el.tagName==='DETAILS') el.open=true;
    input.focus({preventScroll:true});
    input.scrollIntoView?.({block:'center'});
  }
  function showChecks() {
    document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
    const list=body.querySelector('#board-checks');
    const first=list.querySelector('button') || list;
    first.focus({preventScroll:true});
    first.scrollIntoView?.({block:'center'});
  }
  function goTo(id) {
    const i=board?.shots.findIndex(s=>s.source?.id===id);
    if (i>=0) {
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'storyboard'}));
      panel.open=true;
      select(i);
      document.getElementById('board-strip').scrollIntoView?.({block:'center'});
    }
  }
  function apply(next,id) {
    clips.transfer(next.shots);
    board=next;
    panel.open=true;
    select(Math.max(0,board.shots.findIndex(s=>s.source?.id===id)),false);
  }
  function select(i, scrollPage = true) {
    active = i;
    if (scrollPage) selected(i);
    draw();
    const card = body.querySelector('#board-strip [aria-pressed=true]');
    if (scrollPage) card.scrollIntoView?.({block:'nearest',inline:'nearest'});
    else card.parentElement.scrollLeft = card.offsetLeft - card.parentElement.offsetLeft;
  }
  function commit(i = active) { select(i,false); changed(); }
  function start(value) {
    if (board && !confirm(t('替换当前故事板？','Replace the current storyboard?', '現在の絵コンテを置き換えますか？'))) return;
    board = value;
    commit(0);
    return true;
  }
  function draw() {
    const sameBoard = drawnBoard===board;
    const opened = new Set(sameBoard ? [...body.querySelectorAll('.cast-profile[open]')].map(n=>n.id) : []);
    const keepOverview = !sameBoard || (body.querySelector('#board-overview')?.open ?? true);
    const keepWide = sameBoard && body.querySelector('#board-player')?.classList.contains('wide');
    const keepOutput = sameBoard && body.querySelector('details.shot-output')?.open;
    const keepJob=sameBoard && body.querySelector('#shot-job')?.open;
    const keepTakes=sameBoard && body.querySelector('#shot-takes')?.open;
    drawnBoard = board;
    player?.pause();
    timeline?.cancel();
    timeline = player = refreshNegative = null;
    body.replaceChildren();
    const tools = el(body, 'div');
    tools.className = 'studio-tools';
    button(tools, t('从当前正文拆分','Import editor beats','本文から取り込む'), importPlan, 'board-import');
    button(tools, t('新建空白故事板','New storyboard','新規作成'), () => start(blank()), 'board-new');
    const samples = storyboardExamples(t);
    const demo = samples[genre() === 'travel-vlog' ? 'drone-fpv' : genre()] || samples.default;
    button(tools, t('载入三镜示例','Load 3-shot example','3カットの例') + ' · ' + demo[1][0], () => start(example()), 'board-example');
    button(tools,t('▶ 腕表图像分镜','▶ Watch ad board','▶ 腕時計の絵コンテ'),()=>start(boardImages.demo(t)),'board-demo');
    el(body,'p',t('三镜示例是新编练习，尚未实测。故事板独立于提示词区的模板正文。','These new three-shot exercises are untested. Editing a board leaves the template text unchanged.','3カットの例は未検証の練習用です。絵コンテを編集してもテンプレート本文は変わりません。'));
    el(body,'p',t('拆分时第 5 段每个标记独立成卡，未标时长的暂按 4 秒。请复核出镜主体，手动补齐场景和衔接。','Each section 5 marker becomes a card. Untimed blocks default to 4 s. Check the cast and complete locations and cut states.','本文の3区間を現在の秒数で取り込みます。各カットの被写体と場所を確認し、前後の状態を補ってください。'));
    lessons.reset();
    shelf.reset();
    body.append(shelf.root);
    if (!board) {
      clips.bind([]);
      checkCount=0;
      count.textContent = '';
      el(body,'p',t('先登记人物和场景，再逐镜安排动作。故事板随当前题材的草稿保存。','Register subjects and locations, then plan each shot. Save with the current genre draft.','人物と場所を登録し、カットごとに動作を決めます。下書きと一緒に保存できます。'));
      return;
    }
    const b = board, shots = b.shots, s = shots[active], previous = shots[active-1];
    const shortcuts=el(body,'div','','shot-jumpbar');
    body.prepend(shortcuts);
    const shotMenu=el(shortcuts,'select','','jump-shot');
    shotMenu.setAttribute('aria-label',t('切换镜头','Choose shot','カットを選択'));
    const options=shots.map((_,i)=>{
      const option=el(shotMenu,'option');
      option.value=i;
      return option;
    });
    shotMenu.value=active;
    shotMenu.onchange=()=>{
      select(Number(shotMenu.value));
      body.querySelector('#shot-action').scrollIntoView?.({block:'center'});
    };
    const destination=el(shortcuts,'select','','jump-destination');
    destination.setAttribute('aria-label',t('跳到编辑区','Jump to section','編集箇所へ移動'));
    for (const [id,title] of [
      ['',t('跳转…','Jump to…','移動先…')],
      ['board-player',t('预演','Preview','プレビュー')],
      ['clips-panel',t('试片连播','Clip playlist','動画連続再生')],
      ['board-strip',t('时间线','Timeline','タイムライン')],
      ['shot-action',t('动作','Action','動作')],
      ['cue-editor',t('字幕','Captions','字幕')],
      ['board-checks',t('生成前检查','Preflight','生成前チェック')],
      ['shot-output',t('提示词','Prompt','入力文')],
      ['lesson-book',lessons.title],
      ['shot-job',t('生成任务','Generation task','生成タスク')],
      ['shot-takes',t('试片版本','Takes','試写')],
      ['openshorts','OpenShorts']
    ]) el(destination,'option',title).value=id;
    destination.onchange=()=>{
      const target=document.getElementById(destination.value);
      destination.value='';
      if (!target) return;
      if (target.tagName==='DETAILS') target.open=true;
      target.scrollIntoView?.({block:'start'});
    };
    button(tools,t('导出分镜表','Export shot list','全カット出力'), () => {
      if (!valid(b)) return alert(error);
      download(name()+'-storyboard', shotList(), 'txt', 'text/plain;charset=utf-8');
    }, 'board-export');
    button(tools,t('打印图文分镜表','Print illustrated board','絵コンテを印刷'),()=>{
      if (!valid(b)) return alert(error);
      player.pause();
      return boardImages.printBoard({t,board:b,name:name(),times:ranges(),prompt,number,jumpLabel});
    },'board-print-button');
    player = boardImages.player(body,{t,board:b,active,select,number,person,beforePlay:clips.pause});
    clips.bind(shots.map((shot,i)=>({shot,code:number(i),details:()=>cutDetails(b,i,negative())})),active);
    body.append(clips.root);
    if (keepWide) {
      body.querySelector('#board-player').classList.add('wide');
      body.querySelector('#board-expand').setAttribute('aria-pressed','true');
    }
    el(body,'p',t('按时长播放静帧，过半切到尾帧。无帧时显示场景图、人物图或镜号。腕表示例用历史样片截帧重新编排。',
      'Stills switch halfway through each shot. Without frames, the player shows a location, subject or shot number. The watch example rearranges stills from an earlier take.',
      '各カットの中間で終了画像に切り替わります。画像がない場合は場所、人物、番号の順で表示。腕時計の例は過去の試写の静止画を再構成しています。'));
    el(body,'p',t('图片仅在本机处理。草稿和 JSON 含缩略图，分享前可选择不含图的 JSON。请自行保留原图。',
      'Images are resized locally. Drafts and JSON include thumbnails. For sharing, you can export JSON without images. Keep your originals.',
      '画像は端末内で縮小され、下書きとJSONに含まれます。共有用に画像なしのJSONも選べます。原本は別に保管してください。'));
    el(body,'p',t('预演使用静帧，无声。镜头下方可设转场和字幕，点时间轴上的字幕定位。腕表字幕是剪辑练习。',
      'Silent still preview. Edit transitions and captions below each shot. Click a subtitle to seek. The watch captions are an editing exercise.',
      '静止画による無音プレビューです。各カットの下で切り替えと字幕を編集し、字幕を押すとその位置に移動します。腕時計の字幕は編集練習用です。'));
    const overview=boardDirector.overview(body,{t,board:b,active,select,commit,number,download,name,open:keepOverview});
    const grid = el(body,'div');
    grid.className = 'studio-grid';
    const left = el(grid,'div');
    field(left,look,b.look,v => { b.look = v; updateView(); },'board-look',3);
    field(left,t('跨镜头设定','Shared directions','共通の演出'),b.direction || '',v=>{
      if (v) b.direction=v; else delete b.direction;
      updateView();
    },'board-direction',3);
    const entries=el(left,'div');
    entries.className='registry-groups';
    const registry = (key, title) => {
      const left=el(entries,'div');
      const people = key === 'cast';
      const images = key+'Images';
      const header = el(left,'h3',title);
      button(header,'＋ '+t('添加','Add','追加'), () => {
        b[key].push('');
        b[images]?.push(null);
        if (people) b.profiles?.push(null);
        commit();
        document.getElementById(key+'-'+(b[key].length-1)).focus();
      },'add-'+key).disabled = b[key].length >= 64;
      b[key].forEach((text,id) => {
        const row = el(left,'div');
        row.className = 'registry-row';
        field(row,(people?'P':'S')+number(id),text,v => {
          b[key][id]=v;
          document.getElementById((people?'cast-option-':'scene-option-')+id).textContent = v || (people?'P':'S')+number(id);
          updateView();
        },key+'-'+id);
        const used = shots.some(x => people ? x.cast.includes(id) : x.place === id);
        const remove = button(row,'×', () => {
          if ((b[key][id] || b[images]?.[id] || (people && b.profiles?.[id])) && !confirm(t('删除此项？','Remove this entry?', 'この項目を削除しますか？'))) return;
          b[key].splice(id,1);
          b[images]?.splice(id,1);
          if (people) b.profiles?.splice(id,1);
          for (const shot of shots) {
            if (people) shot.cast = shot.cast.map(n => n > id ? n-1 : n);
            else if (shot.place > id) shot.place--;
          }
          commit();
        });
        remove.disabled = used || b[key].length === 1;
        remove.title = used ? t('请先解除所有镜头关联','Detach from all shots first','先に全カットから外してください') : t('删除','Delete','削除');
        remove.setAttribute('aria-label',remove.title+' '+title+number(id));
        if (people) {
          const profile=writing.editor(left,b,id,number,()=>updateView());
          profile.open=opened.has(profile.id) || (!sameBoard && id===0 && !!b.profiles?.[0]);
        }
        boardImages.picker(left,{t,id:key+'-photo-'+id,value:b[images]?.[id],
          label:(people?'P':'S')+number(id)+' '+t('参考图','reference','参考画像'),
          change(value) {
            if (!b[images]) b[images] = b[key].map(()=>null);
            shotTakes.replaceReference(b,key,id,value);
            b[images][id]=value;
            if (!b[images].some(Boolean)) delete b[images];
            commit();
          }
        });
        const save=button(left,t('收藏到素材库','Save to library','素材集に登録'),()=>shelf.collect(b,key,id),key+'-collect-'+id);
        save.className='collect-asset';
      });
    };
    registry('cast',cast);
    registry('places',place);
    el(left,'p',t('改动登记信息会更新所有关联镜头。请先解除镜头关联再删除。','Changes apply to every linked shot. Detach an entry from all shots before deleting it.','変更は全ての関連カットに反映されます。削除する前に各カットから外してください。'));
    const right = el(grid,'div');
    const strip = el(right,'div','','board-strip');
    strip.setAttribute('aria-label',t('分镜时间线','Shot timeline','カットのタイムライン'));
    const cards = shots.map((_,i) => {
      const card = button(strip,'',() => select(i));
      card.setAttribute('aria-pressed',String(active === i));
      return card;
    });
    timeline=attachTimeline(strip,cards,shots,{t,number,commit,pause:player.pause,validDuration});
    const actions = el(right,'div');
    actions.className = 'studio-tools';
    button(actions,'＋ '+t('加一镜','Add shot','追加'), () => {
      shots.splice(active+1,0,newShot(s)); commit(active+1);
    },'shot-add').disabled = shots.length >= 64;
    button(actions,t('复制一镜','Duplicate','複製'), () => {
      const {source,takes,job,failures,reviewKey,lessonUses,...copy}=s;
      shots.splice(active+1,0,JSON.parse(JSON.stringify(copy))); commit(active+1);
    },'shot-duplicate').disabled = shots.length >= 64;
    for (const step of [-1,1]) {
      const i = active + step;
      button(actions,step < 0 ? t('← 前移','← Earlier','← 前へ') : t('后移 →','Later →','後へ →'), () => {
        [shots[active],shots[i]] = [shots[i],shots[active]]; commit(i);
      },step < 0 ? 'shot-earlier':'shot-later').disabled = !index(i,shots);
    }
    button(actions,t('删镜','Delete shot','削除'), () => {
      const question=s.job || s.failures?.length || s.takes?.length ?
        t('删除本镜及其任务、版本和费用记录？如需保留，请先导出项目。','Delete this shot with its tasks, takes and costs? Export the project first to keep a copy.','タスク・試写・費用を含めてこのカットを削除しますか？必要なら先に出力してください。') :
        t('删除当前镜头？','Delete this shot?', 'このカットを削除しますか？');
      if (!confirm(question)) return;
      shots.splice(active,1); commit(Math.min(active,shots.length-1));
    },'shot-delete').disabled = shots.length === 1;
    if (s.source) button(actions,t('回到剧本','Go to script','脚本へ')+' ['+s.source.id+']',()=>locate(s.source.id),'shot-source');
    const frames=el(right,'div','','shot-frames');
    function setFrame(key,value) {
      if (s[key]!==value) shotTakes.invalidate(s,false);
      if (value) s[key]=value;
      else delete s[key];
      commit();
    }
    for (const [key,label] of [['firstFrame',t('首帧','Opening frame','開始画像')],['lastFrame',t('尾帧','Closing frame','終了画像')]]) {
      boardImages.picker(frames,{t,id:'shot-'+key,label,value:s[key],frame:true,change:value=>setFrame(key,value)});
    }
    if (previous?.lastFrame) button(right,t('用上一镜尾帧作首帧','Start with previous closing frame','前の終了画像を使う'),()=>{
      if (!s.firstFrame || confirm(t('替换首帧？','Replace opening frame?','開始画像を置き換えますか？')))
        setFrame('firstFrame',previous.lastFrame);
    },'shot-bridge');
    const pair = el(right,'div');
    pair.className = 'shot-fields';
    const duration = field(pair,shotLabel+' '+number(active)+' · '+t('秒','seconds','秒'),s.seconds,v => {s.seconds=v;updateView();},'shot-duration');
    duration.inputMode='decimal';
    const scene = el(el(pair,'label',place),'select','','shot-place');
    b.places.forEach((v,i) => el(scene,'option',v || 'S'+number(i),'scene-option-'+i).value = i);
    scene.value = s.place;
    scene.onchange = () => { shotTakes.invalidate(s,false); s.place = +scene.value; commit(); };
    const people = el(right,'div','','shot-people');
    el(people,'strong',cast);
    b.cast.forEach((v,i) => {
      const label = el(people,'label');
      const check = el(label,'input');
      check.type = 'checkbox';
      check.checked = s.cast.includes(i);
      el(label,'span',v || 'P'+number(i),'cast-option-'+i);
      check.onchange = () => {
        if (b.castImages?.[i]) shotTakes.invalidate(s,true);
        s.cast = check.checked ? [...s.cast,i] : s.cast.filter(n => n!==i);
        commit();
      };
    });
    if (previous) {
      const jump = el(el(right,'label',jumpLabel),'input','','shot-jump');
      jump.type = 'checkbox';
      jump.checked = s.jump;
      jump.onchange = () => { s.jump = jump.checked; updateView(); changed(); };
      button(right,t('沿用上一镜结尾','Use previous closing state','前カットの終わりを使用'), () => {
        if (s.start && s.start !== previous.end && !confirm(t('替换入镜状态？','Replace opening state?', '開始時の状態を置き換えますか？'))) return;
        s.start = previous.end; commit();
      },'shot-link').disabled = !previous.end.trim();
    }
    const approval=button(right,'',()=>{
      delete s.castImageChanged;
      s.castRecord=castRecord(s);
      commit();
    },'shot-approve');
    const continuityFields=el(right,'div','','continuity-fields');
    for (const [key,label] of Object.entries(continuity)) {
      field(continuityFields,label,s[key] || '',v=>{s[key]=v;updateView();},'shot-'+key);
    }
    const states = el(right,'div');
    states.className = 'shot-fields';
    for (const k of ['start','end','action','camera','sound']) {
      field(['start','end'].includes(k)?states:right,labels[k],s[k],v => {s[k]=v;updateView();},'shot-'+k,2);
    }
    const cueEditor=boardDirector.editor(right,{t,shot:s,index:active,commit,update:()=>updateView(),changed,preview:player.preview});
    const checkHeading=el(body,'h3',checkTitle,'check-heading');
    el(body,'p',t('点提示可跳到对应字段。按文字核对运镜、字幕和档案里明确写出的颜色。服装变化或意译可能是有意安排，生成前请自行确认。',
      'Select a finding to edit its field. Text checks cover camera cues, captions and explicit profile colors. Verify intended changes or translations.',
      '項目を押すと該当欄に移動します。カメラ・字幕・設定の色を記述で照合します。意図した変更や翻訳はご自身で確認してください。'));
    const reviewTools=el(body,'div');
    reviewTools.className='studio-tools';
    button(reviewTools,t('导出连续性检查','Export continuity check','つながりを出力'),()=>{
      download(name()+'-checks',report(),'txt','text/plain;charset=utf-8');
    },'board-report');
    el(reviewTools,'p',t('比对相邻镜头的文字。有意转场时跳过该处比对。','Checks adjacent shot text. Intentional transitions skip that cut.','隣り合う記述を照合します。意図的な転換は除きます。'));
    const warnings = el(body,'div','','board-checks');
    warnings.tabIndex=-1;
    warnings.setAttribute('aria-labelledby','check-heading');
    checkHeading.setAttribute('role','status');
    body.append(lessons.related);
    const config=el(body,'div');
    config.className='shot-output';
    const formatSelect=el(el(config,'label',t('分镜提示词格式','Shot prompt format','カットの出力形式')),'select','','shot-format');
    for (const [key,text] of Object.entries(writing.formats)) el(formatSelect,'option',text).value=key;
    formatSelect.value=b.format || 'standard';
    const tip=el(config,'p');
    const details = el(body,'details','','shot-output');
    details.open=!!(sameBoard ? keepOutput : b.format || s.source);
    formatSelect.onchange=()=>{
      if (formatSelect.value==='standard') delete b.format;
      else b.format=formatSelect.value;
      details.open=true;
      updateView();
      changed();
    };
    el(details,'summary',t('当前镜头提示词','Current shot prompt','このカットのプロンプト'));
    const preview = el(details,'textarea','','shot-prompt');
    preview.readOnly = true;
    preview.rows = 7;
    const shotCheck=button(details,'',showChecks,'shot-checks');
    const copy = button(details,t('复制本镜','Copy shot','コピー'),async () => {
      try { await navigator.clipboard.writeText(preview.value); info.textContent=t('已复制','Copied','コピーしました'); }
      catch { preview.focus();preview.select();info.textContent=t('已选中，请手动复制','Selected for manual copy','選択した文章をコピーしてください'); }
    });
    const use=button(details,t('用此镜头试片 →','Review this shot →','このカットを試写 →'),()=>{
      if (reviewShot()) document.dispatchEvent(new CustomEvent('desk-view',{detail:'review'}));
    },'shot-review');
    const info = el(details,'span');
    info.setAttribute('role','status');
    const extra=el(details,'div');
    const neg=el(el(extra,'label',t('编辑器负面提示词','Editor negative prompt','本文のネガティブ指定')),'textarea','','shot-negative');
    neg.rows=2;
    neg.readOnly=true;
    const negInfo=el(extra,'span');
    negInfo.setAttribute('role','status');
    button(extra,t('复制负面词','Copy negative','ネガティブ指定をコピー'),async ()=>{
      try { await navigator.clipboard.writeText(neg.value); negInfo.textContent=t('已复制','Copied','コピーしました'); }
      catch { neg.focus(); neg.select(); negInfo.textContent=t('请手动复制','Copy the selection','選択範囲をコピーしてください'); }
    },'shot-copy-negative');
    refreshNegative=()=>{
      const value=negative();
      if (neg.value!==value) { neg.value=value; negInfo.textContent=''; }
      extra.hidden=!value;
    };
    body.append(lessons.root);
    const updateJob=jobs.editor(body,active,!!keepJob);
    const updateTakes=shotTakes.editor(body,{t,b,s,take,commit,fits,compare,review,changed,lessons,labels,stage:(change,item)=>jobs.stage(active,change,inspect,item),open:!!keepTakes});
    openShortsExchange(body,{t,b,number,person,prompt,negative,validDuration,name,download,fits,commit});
    updateView = () => {
      updateTakes();
      const approved=!s.castImageChanged && s.castRecord===castRecord(s);
      approval.disabled=!s.cast.length || approved;
      approval.textContent=approved ? t('本镜角色档案已确认','Shot profiles approved','人物設定を確認済み') :
        t('确认本镜外貌、服装、道具和参考图','Approve appearance, clothing, props and references','外見・衣装・小道具・参考画像を確認');
      timeline.refresh();
      tip.textContent=writing.tips[formatSelect.value];
      refreshNegative();
      const times = ranges();
      count.textContent = shots.length+' '+t('镜','shots','カット')+' · '+times.at(-1)[1]+' s';
      warnings.replaceChildren();
      const checks=findings();
      jobs.updateCandidates(checks);
      updateJob(checks[active]);
      const pick=s.takes?.find(v=>v.chosen);
      const reviewIssues=pick && !shotTakes.reason(t,pick,snapshot(active)) ?
        clipInspection.lessonTopics(t,pick.assessment).map(f=>({...f,message:'V'+pick.id+' · '+f.message})) : [];
      lessons.refresh([...checks[active],...reviewIssues]);
      checkCount=checks.reduce((sum,list)=>sum+list.length,0);
      shotCheck.hidden=!checks[active].length;
      shotCheck.textContent=t('核对本镜','Check this shot','このカットを確認')+' · '+checks[active].length;
      shotCheck.onclick=()=>{
        const row=body.querySelector('#check-shot-'+active);
        row.querySelector('button').focus({preventScroll:true});
        row.scrollIntoView?.({block:'center'});
      };
      checkHeading.textContent=checkTitle+' · '+checkCount;
      shots.forEach((shot,i) => {
        const problems=checks[i];
        options[i].textContent=shotLabel+' '+number(i)+' · '+(shot.action.trim().slice(0,48) || '…');
        const card = cards[i];
        boardImages.cardImage(card,b,shot);
        (card.querySelector('strong') || el(card,'strong')).textContent=number(i)+'　'+times[i].join('–')+' s'+(shot.takes?.some(v=>v.chosen)?' ★':'');
        (card.querySelector('span') || el(card,'span')).textContent=shot.action.trim() || '…';
        card.classList.toggle('warning', Boolean(problems.length));
        if (problems.length) {
          const row=el(warnings,'div','','check-shot-'+i);
          el(row,'strong',shotLabel+' '+number(i));
          for (const {code,message,target} of problems) {
            const link=button(row,message,()=>jumpToFinding(i,target));
            link.dataset.field=target;
            link.dataset.check=code;
            link.setAttribute('aria-label',shotLabel+' '+number(i)+' · '+message);
          }
        }
      });
      if (!warnings.childElementCount) warnings.textContent = checked;
      const timed=shots.every(shot=>validDuration(shot.seconds));
      overview(times,timed);
      cueEditor(times[active],timed);
      player.refresh(times,timed);
      clips.captions();
      preview.value = prompt();
      copy.disabled = !validDuration(s.seconds);
      use.disabled=copy.disabled || !s.action.trim();
      info.textContent='';
    };
    updateView();
  }
  function load(data,{index=0}={}) {
    updateView = undefined;
    board = data;
    const showLessonDemo=demoPending && !data && demoParam==='inspection' && !location.hash &&
      window.shortfilmEntry.get('recommend')==='demo';
    if (demoPending && !data) board = demoParam==='preflight' ? preflightExample(t) : demoParam==='cast' ? example() :
      demoParam==='director' ? boardDirector.demo(t) : boardImages.demo(t);
    if (demoPending && !data && demoParam==='inspection') {
      // Illustrative decisions on existing stills, not separate generated clips.
      const context=shotTakes.exerciseLabel(t);
      // Markers refer to the complete source study, not the recut shot clock.
      const notes=[
        {at:0.25,result:t('低机位看得清表壳边缘的亮线。本镜仅练习构图验收。',
          'The low angle shows the bright case edge. Framing check only.',
          '低い位置からケースの縁の光が見える。構図だけを確認。'),revision:''},
        {at:1.25,result:t('指尖靠近表冠，但无法确认上链。','Finger near the crown, winding unclear.','指が竜頭に近づくが回転は不明。'),
          revision:t('下次固定侧面微距，让一道刻纹清楚地转过半圈。',
            'Hold a side macro and follow a ridge through half a turn.','側面のマクロで溝の半回転を追う。')}
      ];
      notes.forEach((note,i)=>{
        const result=note.at+' s · '+[note.result,note.revision].filter(Boolean).join(' ');
        const s=board.shots[i];
        const assessment=i ? {action:'fix'} : {frame:'pass',subject:'skip',action:'skip',continuity:'skip',audio:'skip'};
        s.takes=[{id:1,chosen:true,referenceChanged:false,context,study:'product-commercial',markers:[note],edit:snapshot(i).edit,prompt:prompt(i),model:'',cost:'',negative:'',result,assessment}];
      });
    }
    demoPending = false;
    active = Math.min(index,(board?.shots.length || 1)-1);
    draw();
    if (showLessonDemo) lessons.showDemo();
  }
  panel.hidden = false;
  panel.open = demoPending || location.hash === '#storyboard';
  return {load,apply,importPlan,report,goTo,active:()=>active,pause:()=>{player?.pause(); timeline?.cancel();},
    ledger,jobs,quality,findings,lessonReport:lessons.report,episodeStats,cutDetails,writing,jumpToFinding,showChecks,checkCount:()=>checkCount,
    isBlank:()=>JSON.stringify(board)===JSON.stringify(blank()),read:()=>board,valid,error,take,takeReport,delivery,openWork,prompt,prompts,shotList,subtitles,negative,format,person,ranges,
    refresh:()=>{lessons.refreshResults();if (refreshNegative && document.getElementById('shot-negative').value!==negative()) updateView();}};
}

// Editorial exercises. These three-shot plans are independent of the recorded model runs.
function storyboardExamples(t) {
  const line = (zh,en,ja) => t(zh,en,ja).split('|');
  const still = t('固定中景','Static medium shot','固定の中景');
  const close = t('手部特写','Close-up on hands','手元の寄り');
  const wide = t('缓慢拉远','Slow pullback','ゆっくり引く');
  function plan(style,cast,place,states,actions,cameras,sounds) {
    return [style,cast,[place],actions.map((action,i)=>[action,cameras[i],states[i],states[i+1],sounds[i]])];
  }
  const cat = plan(
    t('窗光从左侧照入，暖色低反差','Warm low contrast, window light from the left','左の窓から暖かい光、低いコントラスト'),
    line('灰白猫|穿开衫的奶奶','Grey and white cat|Grandmother in a cardigan','灰白の猫|カーディガンの祖母'),
    t('木地板的旧客厅','Old living room with wooden floor','板張りの古い居間'),
    line('猫在门边|碗放到地板上|猫吃完抬头|手背贴着猫的脸','Cat by door|Bowl on floor|Cat looks up|Cheek against hand','戸口の猫|床に器|猫が顔を上げる|手の甲に猫の頬'),
    line('奶奶蹲下放碗|猫靠近吃两口|猫用脸蹭奶奶的手','She crouches and sets down the bowl|The cat takes two bites|The cat nuzzles her hand','祖母がしゃがんで器を置く|猫が二口食べる|猫が手に頬を寄せる'),
    [still,close,wide],line('碗碰木板|进食声|呼噜声','Bowl taps wood|Eating|Purring','器の音|食べる音|喉を鳴らす音'));
  return {
    default:cat,
    'pet-lifetime-narrative':plan(
      t('暖色窗光，固定机位','Warm window light, locked camera','暖かな窓光、固定カメラ'),
      line('红项圈小狗|条纹衫男孩','Puppy in a red collar|Boy in stripes','赤い首輪の子犬|しま柄のシャツの少年'),
      t('客厅的纸箱旁','Beside a box in the living room','居間の箱のそば'),
      line('小狗在箱内|爪子搭住箱沿|男孩伸出右手|鼻尖碰到手心','Puppy inside box|Paws on rim|Boy offers right hand|Nose touches palm','箱の中の子犬|縁に前足|少年が右手を差し出す|鼻が手のひらに触れる'),
      line('小狗探出头|男孩蹲下伸手|小狗嗅他的手','Puppy peeks out|Boy crouches and offers hand|Puppy sniffs hand','子犬が顔を出す|少年がしゃがんで手を出す|子犬が手の匂いを嗅ぐ'),
      [still,still,close],line('纸箱响|衣料摩擦|嗅闻','Cardboard rustles|Fabric shifts|Sniffing','箱の音|衣擦れ|鼻息')),
    'product-commercial':plan(
      t('左侧暖光，微距，锁定色温','Warm light from left, macro, fixed white balance','左から暖色光、マクロ、色温度固定'),
      [t('钢壳机械表','Steel watch','スチールの腕時計')],t('胡桃木桌面','Walnut tabletop','くるみ材の机'),
      line('表冠向右|指尖触到表冠|秒针开始走动|表盘居中','Crown right|Finger touches crown|Second hand begins moving|Dial centered','竜頭は右|指が竜頭に触れる|秒針が動き出す|文字盤が中央'),
      line('光掠过表壳|手指旋紧表冠|手移开，整表显露','Light skims the case|Fingers wind the crown|Hand leaves to reveal the watch','ケースに光が走る|竜頭を巻く|手を離し全体を見せる'),
      [still,close,wide],line('室内底噪|棘轮声|滴答','Room tone|Ratchet|Tick','環境音|歯車の音|秒針の音')),
    'drone-fpv':plan(
      t('日出，广角，金色侧光','Sunrise, wide lens, gold side light','日の出、広角、金の斜光'),
      [t('弯曲的河道','Winding river','蛇行する川')],t('红岩峡谷','Red rock canyon','赤い岩の峡谷'),
      line('岩台上空|靠近峡谷入口|到达岩缝出口|山谷全景','Above ledge|Canyon entrance|Gap exit|Valley vista','岩棚の上|谷の入口|岩間の出口|谷の全景'),
      line('沿岩台向前飞|贴着岩壁穿过狭缝|拉升露出河道','Fly along ledge|Pass through gap|Rise to reveal river','岩棚沿いを飛ぶ|隙間を抜ける|上昇して川を見せる'),
      line('低空前推|轻微左倾|水平拉升','Low push|Bank left|Level ascent','低空前進|左傾|水平に上昇'),
      line('风声|风声增强|远处水声','Wind|Wind builds|Distant water','風|強い風|水音')),
    'micro-drama':plan(
      t('冷窗光与台灯，保持视线轴','Cool window, desk lamp, hold axis','青い窓光と卓上灯、軸を固定'),
      line('年轻职员|部门经理','Young clerk|Department manager','若手社員|部長'),t('夜间办公室','Office at night','夜のオフィス'),
      line('信在手中|信放在桌上|照片滑到桌边|职员抬眼','Letter in hand|Letter on desk|Photo near edge|Clerk looks up','手に手紙|机に手紙|机の端に写真|社員が顔を上げる'),
      line('职员放下辞职信|经理推回一张照片|职员停住，望向经理','Clerk sets down resignation|Manager slides over a photo|Clerk freezes, looks up','辞表を置く|上司が写真を差し出す|社員が手を止め見上げる'),
      [still,close,t('反打近景','Reverse close-up','切り返しの寄り')],line('纸声|摩擦声|呼吸声','Paper|Sliding|Breath','紙の音|擦れる音|息'))
  };
}
