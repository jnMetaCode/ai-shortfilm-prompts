// Only an explicit save copies a resolved issue into the cross-project library.
// The templates and the media stay in their original project.
function createLessonBook({t,labels,download,current,reference,plan,apply,ledger,changed,selectShot}) {
  const el=studioNode,button=studioButton;
  const key='shortfilm-lessons:1',limit=1024*1024;
  const topics={
    profile:t('人物、服装与道具','Cast, wardrobe and props','人物・衣装・小道具'),
    camera:t('构图与运镜','Framing and camera','構図とカメラ'),
    action:t('动作与接触','Motion and contact','動作と接触'),
    cut:t('前后镜衔接','Continuity','つながり'),
    caption:t('声音与字幕','Audio and captions','音声と字幕'),
    timing:t('时长与节奏','Timing and pace','尺とテンポ'),
    other:t('其他问题','Other issues','その他')
  };
  const kinds={prompt:t('按改稿重新生成','Regenerated with revised prompt','修正した入力文で再生成'),
    edit:t('剪辑处理','Editing','編集'),other:t('其他或多项改动','Other or combined changes','その他・複数の変更')};
  const title=t('创作经验库','Lessons library','制作ノウハウ');
  const memoLabel=t('本镜复核清单','Shot checklist','カットの確認メモ');
  const invalid=t('经验库格式不符、超过 128 条或 1 MB。','Invalid library, over 128 entries or over 1 MB.','形式不正、128件または1 MBを超えています。');
  const temporary=t('当前仅在本页保存，请导出备份。','Session only. Export a backup.','このページのみで保持中。書き出して保存してください。');
  const sample={
    topic:'timing',kind:'edit',at:1.5,
    problem:t('《留下来的那个》· 手机亮屏超过目标时长','The One Who Stayed · Phone stays lit too long','そばに残った猫 · 携帯の点灯時間が長い'),
    method:t('先对齐熄屏帧，核对两版亮屏时长。裁短片头后检查整镜时长和前镜衔接。',
      'Align the screen-off frames and compare lit intervals. After trimming, recheck duration and the incoming cut.',
      '消灯のコマを揃えて点灯時間を比較。冒頭を切ったら全体の尺と前カットとのつながりを再確認。'),
    proof:t('第三镜 24 fps，剪去开头 12 帧。亮屏约 1.5 → 1 秒，整镜 107 → 95 帧。未重新生成。',
      'Shot 03 at 24 fps. Trimming 12 frames at the start reduced visible screen time from about 1.5 to 1 s and duration from 107 to 95 frames. No regeneration.',
      '第3カットは24 fps。冒頭12コマを切り、点灯は約1.5秒から1秒、全体は107コマから95コマに。再生成なし。')
  };
  const root=document.createElement('details');
  root.id='lesson-book';
  const heading=el(root,'summary');
  el(root,'p',t('在已解决的返工版中收藏经验。收藏是独立快照，按问题分类查找。请在新镜头重新验证。经验库单独导出。',
    'Save lessons from resolved reworks. These are independent snapshots. Search by issue and test each idea on the new shot. Back up the library separately.',
    '解決済みの試写から独立した記録を保存します。問題別に検索し、新しいカットでも再確認してください。ライブラリは別途書き出します。'));
  const tools=el(root,'div');tools.className='studio-tools';
  const file=el(tools,'input','','lesson-file');
  file.type='file';file.accept='.json,application/json';file.hidden=true;
  button(tools,t('导入经验库','Import lessons','読み込み'),()=>file.click(),'lesson-import');
  const backup=button(tools,t('导出经验库','Export lessons','書き出し'),()=>{
    download('shortfilm-lessons',pack(entries),'json','application/json');
  },'lesson-export');
  const status=el(root,'p','','lesson-status');status.setAttribute('role','status');
  const form=el(root,'section','','lesson-form');
  const memo=studioField(root,memoLabel+' · '+t('随项目保存，不写入提示词','Project only, excluded from prompts','作品に保存、入力文には含めません'),'',value=>{
    const {shot}=current();
    if (value) shot.reviewMemo=value;
    else delete shot.reviewMemo;
  },'lesson-memo',2);
  const results=lessonResults.create({t,current,ledger,download,changed,select:selectShot});
  root.append(results.root);
  const stats=new Map(),drafts=new WeakMap();
  const filter=el(root,'div');filter.className='shot-fields';
  const search=el(el(filter,'label',t('搜索问题、方法或结果','Search problems, methods or results','問題・方法・結果を検索')),'input','','lesson-search');
  search.type='search';
  function select(parent,label,id,items,first) {
    const node=el(el(parent,'label',label),'select','',id);
    node.add(new Option(first,''));
    for (const [k,text] of Object.entries(items)) node.add(new Option(text,k));
    return node;
  }
  const topicLabel=t('问题类型','Issue type','問題の種類');
  const category=select(filter,topicLabel,'lesson-topic',topics,t('全部','All','すべて'));
  const list=el(root,'div','','lesson-list');
  const preview=el(root,'section','','lesson-preview');
  let entries=[],stored=null,persistent=true,refreshDraft,request=0;
  let topicsNow=new Map();
  const recommendations=lessonRecommendations.create({t,topics,current:()=>({...current(),...reference()}),
    openItem(item,route) {
      if (!entries.includes(item) || !available(item)) return;
      category.value=item.topic;
      search.value='';
      render();
      const box=stats.get(item).details.parentElement;
      box.open=true;
      box.scrollIntoView?.({block:'center'});
      box.querySelector(route==='memo'?'.lesson-add':'.lesson-use').focus({preventScroll:true});
    }
  });
  root.insertBefore(recommendations.root,memo.parentElement);
  const pack=items=>JSON.stringify({type:'shortfilm-lessons',version:1,items});
  const text=v=>typeof v==='string' && !!v.trim();
  function valid(item) {
    if (!item || typeof item.paused!=='boolean' || !shotTakes.validLink(item.id) || !Number.isFinite(item.at) || item.at<0 ||
        !Number.isSafeInteger(item.from) || item.from<=0 || !Number.isSafeInteger(item.to) || item.to<=0 || item.from===item.to ||
        typeof item.kind!=='string' || !Object.hasOwn(kinds,item.kind) ||
        typeof item.topic!=='string' || !Object.hasOwn(topics,item.topic) ||
        ![item.problem,item.method,item.proof].every(text)) return false;
    if (item.track!==undefined && !shotTakes.validLink(item.track)) return false;
    if (item.history!==undefined && !lessonResults.history(item.history)) return false;
    const size=Object.keys(item).length-Number(item.track!==undefined)-Number(item.history!==undefined);
    if (item.kind!=='prompt') return size===10;
    return size===13 && typeof item.field==='string' && Object.hasOwn(labels,item.field) &&
      typeof item.before==='string' && text(item.after) && item.before!==item.after;
  }
  function distinct(items) {
    const keys=items.map(lessonResults.key);
    return !keys.includes('timing-sample') && new Set(keys).size===items.length;
  }
  function unpack(raw) {
    if (new Blob([raw]).size>limit) throw Error(invalid);
    const data=JSON.parse(raw);
    if (data.type!=='shortfilm-lessons' || data.version!==1 || !Array.isArray(data.items) ||
        data.items.length>128 || !data.items.every(valid) || !distinct(data.items) ||
        new Set(data.items.map(item=>item.id)).size!==data.items.length) throw Error(invalid);
    return data.items;
  }
  function message(value) {status.textContent=[value,!persistent && temporary].filter(Boolean).join(' · ');}
  function clearDraft() {preview.replaceChildren();refreshDraft=undefined;}
  function restore() {
    try {
      const raw=localStorage.getItem(key);
      entries=raw===null ? [] : unpack(raw);
      stored=raw;
    } catch {persistent=false;message('');}
    clearDraft();
    render();
  }
  function save(next,notice) {
    const raw=pack(next);
    if (next.length>128 || new Blob([raw]).size>limit || !next.every(valid) || !distinct(next)) {message(invalid);return false;}
    if (persistent) {
      try {
        if (localStorage.getItem(key)!==stored) {
          restore();
          message(t('另一页更新了经验库，请再试。','Library changed in another tab. Try again.','別の画面で更新されました。再試行してください。'));
          return false;
        }
        localStorage.setItem(key,raw);stored=raw;
      } catch {persistent=false;}
    }
    entries=next;
    clearDraft();message(notice);render();
    return true;
  }
  file.onchange=async()=>{
    const selected=file.files[0],token=++request;
    file.value='';
    if (!selected) return;
    try {
      if (selected.size>limit) throw Error(invalid);
      const incoming=unpack(await selected.text());
      if (token!==request) return;
      const added=incoming.filter(item=>!entries.some(old=>old.id===item.id));
      save([...added,...entries],t('新增','Added','追加')+' '+added.length+' · '+t('跳过已有记录','Skipped existing','既存分を除外')+' '+(incoming.length-added.length));
    } catch {if (token===request) message(invalid);}
  };
  function collect(shot,v) {
    if (current().shot!==shot || v.reworkResult!=='fixed' || !v.job?.rework) return;
    root.open=true;
    clearDraft();form.replaceChildren();
    const r=v.job.rework,{note}=shotRework.origin(shot,r);
    const old=entries.find(item=>item.id===v.job.key);
    el(form,'strong',t('整理本次经验','Record this lesson','今回の記録')+' · V'+r.from+' → V'+v.id+' · '+note.at.toFixed(3)+' s');
    el(form,'p',t('选择实际解决问题的方式，删去不希望跨项目保存的细节。仅重新生成时保留改前和改后的字段。切镜前请保存。',
      'Choose what actually resolved the issue. Remove private details. Only regeneration saves the before and after field. Save before switching shots.',
      '実際の解決方法を選び、共有しない情報を除いてください。再生成時のみ変更前後の項目を残します。カット移動前に保存してください。'));
    const pair=el(form,'div');pair.className='shot-fields';
    const choose=t('请选择','Choose','選択');
    const kind=select(pair,t('实际处理方式','What worked','解決方法'),'lesson-kind',kinds,choose);
    const topic=select(pair,topicLabel,'lesson-category',topics,choose);
    topic.value=old?.topic || '';
    const problem=studioField(form,t('原问题','Original issue','元の問題'),old?.problem || note.result,()=>{},'lesson-problem',2);
    const method=studioField(form,t('可复用的方法与适用条件','Method and when to use it','方法と適用条件'),old?.method || '',()=>{},'lesson-method',2);
    const proof=studioField(form,t('实际结果与局限','Observed result and limitations','実際の結果と限界'),old?.proof ||
      (v.markers || []).filter(n=>n.result.trim()).map(n=>n.at.toFixed(3)+' s · '+n.result).join('\n'),()=>{},'lesson-proof',2);
    const fields=el(form,'pre',labels[r.field]+'\n− '+r.before+'\n+ '+r.after,'lesson-fields');
    fields.hidden=true;
    kind.onchange=()=>{fields.hidden=kind.value!=='prompt';};
    const info=el(form,'p');info.setAttribute('role','status');
    const actions=el(form,'div');actions.className='studio-tools';
    button(actions,t('保存到经验库','Save lesson','保存'),()=>{
      if (current().shot!==shot || v.reworkResult!=='fixed' || !shot.takes.includes(v)) return;
      if (kind.value==='prompt' && (!v.prompt.includes(r.after.trim()) || r.before.trim()===r.after.trim())) {
        info.textContent=t('回片原文无法确认这项改稿，请核对或选择其他方式。','The returned prompt does not confirm this edit. Check the method.','受領時の入力文から変更を確認できません。方法を確認してください。');return;
      }
      const item={id:v.job.key,paused:false,from:r.from,to:v.id,at:note.at,topic:topic.value,kind:kind.value,
        problem:problem.value.trim(),method:method.value.trim(),proof:proof.value.trim(),
        ...(kind.value==='prompt'?{field:r.field,before:r.before,after:r.after}:{})};
      if (!old) item.track=shotTakes.newLink();
      else {
        if (old.track) item.track=old.track;
        if (old.history) item.history=old.history;
      }
      if (!valid(item)) {info.textContent=t('选好两项分类，并填写问题、方法和实际结果。','Choose both categories and complete all three fields.','2種類の分類と3つの記述をすべて記入してください。');return;}
      if (entries.some(x=>x.id===item.id) && !confirm(t('更新这条返工经验？','Update this saved lesson?','保存済みの記録を更新しますか？'))) return;
      search.value=category.value='';
      if (save([item,...entries.filter(x=>x.id!==item.id)],t('已收藏','Saved','保存しました'))) form.replaceChildren();
    },'lesson-save');
    button(actions,t('取消','Cancel','キャンセル'),()=>form.replaceChildren(),'lesson-cancel');
    form.scrollIntoView?.({block:'center'});
  }
  function available(item) {
    if (item.paused) return false;
    if (!item.id) return true;
    // When the originating board is open, honor a revised decision immediately.
    const found=current().board?.shots.flatMap(s=>s.takes || []).find(v=>v.job?.key===item.id);
    return !found || found.reworkResult==='fixed';
  }
  function edit(item) {
    if (!available(item)) return;
    clearDraft();
    const {shot,code}=current(),k=item.field;
    el(preview,'strong',code+' · '+labels[k]+' · '+item.problem);
    el(preview,'p',item.method);
    const before=el(preview,'pre');
    const draft=studioField(preview,t('按本镜调整全文','Adapt the replacement to this shot','このカット用に書き換え'),item.after,()=>refreshDraft(),'lesson-draft',3);
    const full=el(preview,'pre','','lesson-prompt');
    const issues=el(preview,'p','','lesson-findings');
    const submit=button(preview,t('只替换本镜此字段','Replace only this field','この項目だけ置換'),()=>{
      const next=refreshDraft();
      if (!submit.disabled && next) apply(next,item);
    },'lesson-apply');
    button(preview,t('取消','Cancel','キャンセル'),clearDraft,'lesson-close');
    // Reusing a field for a revision must link to this shot's own marker.
    const sources=(shot.takes || []).filter(v=>v.markers?.length);
    let transfer;
    if (sources.length && !shot.job && !shotTakes.full(shot)) {
      const tools=el(preview,'div');tools.className='studio-tools';
      const version=el(tools,'select','','lesson-version');
      version.setAttribute('aria-label',t('本镜原版','Original take here','このカットの元の版'));
      for (const v of sources) version.add(new Option('V'+v.id,v.id));
      transfer=button(tools,t('填入该版返工草稿','Fill revision draft','修正案に転記'),()=>{
        if (current().shot!==shot || !available(item)) return;
        const id='take-'+version.value+'-';
        const find=k=>document.getElementById(id+k);
        const target=find('draft');
        if (!target || (target.value && target.value!==draft.value &&
          !confirm(t('替换未确认的返工草稿？','Replace the unsaved revision?','未確定の修正案を置き換えますか？')))) return;
        document.getElementById('shot-takes').open=find('row').open=find('rework').open=true;
        find('field').value=k;
        target.value=draft.value;
        drafts.set(target,{item,value:draft.value});
        target.oninput();
        clearDraft();
        find('marker').focus({preventScroll:true});
        find('rework').scrollIntoView?.({block:'center'});
      },'lesson-transfer');
    }
    refreshDraft=()=>{
      const next=plan(k,draft.value);
      if (transfer) transfer.disabled=!draft.value.trim() || !available(item);
      before.textContent='− '+shot[k];
      full.textContent=next.prompt || '';
      issues.textContent=next.message;
      submit.disabled=!next.ready || current().shot!==shot || !available(item);
      return next;
    };
    refreshDraft();
    preview.scrollIntoView?.({block:'center'});
  }
  function draftSource(input,k) {
    const source=drafts.get(input);
    if (!source) return;
    const {item,value}=source;
    if (item.field===k && input.value===value && entries.includes(item) && available(item)) return item;
    drafts.delete(input);
  }
  function refreshResults() {
    const all=results.refresh();
    for (const [item,{details,text,sync}] of stats) {
      const {here,rows}=results.merged(item,all);
      details.hidden=!rows.length;
      if (sync) sync.hidden=!here;
      text.textContent=rows.length?results.grouped(rows):'';
    }
    // The library search only filters the catalogue, not the current shot's evidence.
    recommendations.refresh(entries.filter(available).map(item=>({item,rows:results.merged(item,all).rows})),topicsNow);
  }
  function track(row,item) {
    const details=el(row,'details');details.className='lesson-stats';
    el(details,'summary',t('本项目与已同步的复用效果','Outcomes here and in synced projects','この作品と同期済みの効果'));
    const text=el(details,'pre');
    const sync=item.id && button(details,t('同步本项目记录到经验库','Sync this project to library','この作品の記録を同期'),()=>{
      const {here,rows}=results.merged(item);
      if (!here || !entries.includes(item)) return;
      if (!confirm(t('同步复用编号、使用方式、判定、模型及费用？同一记录以当前项目为准。导出经验库时会包含这些信息。',
        'Sync use IDs, routes, decisions, models and costs? This project replaces matching records. Library exports will include them.',
        '記録ID・利用方法・判定・モデル・費用を同期しますか？同じ記録はこの作品を優先します。書き出しにも含まれます。')+' · '+here)) return;
      save(entries.map(e=>e===item?{...e,history:rows}:e),t('已同步','Synced','同期済み'));
    });
    if (sync) sync.className='lesson-sync';
    if (item.history?.length) button(details,t('清除同步副本','Clear synced copies','同期分を消去'),()=>{
      if (!confirm(t('只清除此条经验的所有同步记录？项目原记录保留。','Clear all synced copies for this lesson? Projects stay intact.','この項目の同期分を消去しますか？作品は残ります。'))) return;
      const {history,...rest}=item;
      save(entries.map(e=>e===item?rest:e),t('已清除同步副本','Synced copies cleared','同期分を消去しました'));
    }).className='lesson-forget';
    stats.set(item,{details,text,sync});
  }
  function render() {
    stats.clear();
    const count=entries.filter(item=>topicsNow.has(item.topic) && available(item)).length;
    related.hidden=!count;
    related.textContent=t('查看本镜相关经验','See related lessons','関連する記録')+' · '+count;
    heading.textContent=title+' · '+entries.length+' + '+t('1 个练习','1 example','練習1件');
    backup.disabled=!entries.length;
    list.replaceChildren();
    const q=search.value.trim().toLowerCase();
    const matching=[...entries,sample].filter(item=>(!category.value || category.value===item.topic ||
      (category.value==='related' && topicsNow.has(item.topic) && available(item))) &&
      [topics[item.topic],kinds[item.kind],item.problem,item.method,item.proof,item.before,item.after].some(v=>v?.toLowerCase().includes(q)));
    matching.sort((a,b)=>Number(topicsNow.has(b.topic))-Number(topicsNow.has(a.topic)));
    if (!matching.length) el(list,'p',t('没有匹配的经验。','No matching lessons.','一致する記録がありません。'));
    for (const item of matching) {
      const row=el(list,'details');
      const summary=el(row,'summary');
      const tags=[topicsNow.has(item.topic) && t('本镜有相关提示','Related finding','関連する指摘'),topics[item.topic],kinds[item.kind],
        item.id?'V'+item.from+' → V'+item.to:t('内置练习','Example','練習'),item.at.toFixed(3)+' s'];
      el(summary,'small',tags.filter(Boolean).join(' · '));
      el(summary,'span',item.problem);
      el(row,'pre',item.method);
      el(row,'p',item.proof);
      if (item.kind==='prompt') el(row,'pre',labels[item.field]+'\n− '+item.before+'\n+ '+item.after);
      track(row,item);
      const tools=el(row,'div');tools.className='studio-tools';
      if (available(item)) {
        button(tools,t('加入本镜复核清单','Add to checklist','確認メモに追加'),()=>{
          if (!available(item)) return;
          const text=topics[item.topic]+' · '+item.method;
          if (memo.value.split('\n\n').includes(text)) return;
          const value=[memo.value,text].filter(Boolean).join('\n\n');
          if (!apply({field:'reviewMemo',after:value},item)) return;
          memo.value=value;
          results.reset();
          refreshResults();
          memo.scrollIntoView?.({block:'nearest'});
        }).className='lesson-add';
        if (item.kind==='prompt') button(tools,t('预览用于本镜','Preview on this shot','適用前に確認'),()=>edit(item)).className='lesson-use';
      } else el(tools,'p',t('原问题已重新打开，请复核。','Source issue reopened. Recheck this lesson.','元の問題が再開されました。再確認してください。'));
      if (item.id) button(tools,t('移除收藏','Remove lesson','削除'),()=>{
        if (confirm(t('从经验库移除？项目中的副本保留。','Remove the lesson? Project copies stay intact.','記録を削除しますか？作品内のコピーは残ります。')))
          save(entries.filter(x=>x!==item),t('已移除','Removed','削除しました'));
      }).className='lesson-remove';
    }
    refreshResults();
  }
  category.add(new Option(t('与本镜检查相关','Related to this shot','このカットの指摘に関連'),'related'));
  const related=document.createElement('button');
  related.id='lesson-related';
  related.type='button';
  related.onclick=()=>{
    search.value='';
    category.value='related';
    render();
    root.open=true;
    recommendations.show();
  };
  function showDemo() {
    root.open=true;
    recommendations.show(true);
  }
  function reconsider(v) {
    const id=v.job?.key;
    if (v.reworkResult!=='fixed' && entries.some(x=>x.id===id && !x.paused)) {
      save(entries.map(item=>item.id===id?{...item,paused:true}:item),
        t('已暂停复用。复核后请重新收藏。','Lesson paused. Save again after review.','利用を停止しました。再確認後に保存し直してください。'));
    }
    reset();
  }
  function reset() {
    recommendations.reset();
    topicsNow=new Map();
    if (category.value==='related') category.value='';
    clearDraft();form.replaceChildren();
    results.reset();
    memo.value=current().shot?.reviewMemo || '';
    render();
  }
  function refresh(checks) {
    const next=new Map();
    for (const f of checks) if (Object.hasOwn(topics,f.code) && !next.has(f.code)) next.set(f.code,f.message);
    const changed=next.size!==topicsNow.size || [...next].some(([k])=>!topicsNow.has(k));
    topicsNow=next;
    if (changed) render();
    else refreshResults();
    refreshDraft?.();
  }
  search.oninput=category.onchange=()=>{clearDraft();render();};
  window.addEventListener('storage',e=>{if (persistent && (!e.key || e.key===key)) restore();});
  restore();
  return {root,title,related,showDemo,memoLabel,collect,reconsider,reset,refresh,draftSource,refreshResults,report:results.report};
}
