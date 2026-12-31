// A series is a collection of independent, validated project snapshots.
window.seriesPlanner=(()=>{
  const el=studioNode,button=studioButton;
  const label=i=>'EP'+String(i).padStart(2,'0');
  const named=s=>typeof s==='string' && s.trim() && s.length<=80 && !/[\x00-\x1f]/.test(s);
  const valid=m=>m===undefined || !!(m && shotTakes.validLink(m.key) && named(m.series) && named(m.title) &&
    Number.isSafeInteger(m.index) && Number.isSafeInteger(m.total) && m.index>=1 && m.index<=m.total &&
    typeof m.first==='string' && /^[A-Za-z0-9_-]{1,24}$/.test(m.first) &&
    typeof m.opening==='string' && typeof m.continuous==='boolean');
  function split(beats,size,tooMany) {
    const groups=[];
    for (let i=0;i<beats.length;) {
      let end=i, boundary=i;
      const cast=new Set();
      while (end<beats.length && end-i<size && beats[end].chapterLine===beats[i].chapterLine) {
        const beat=beats[end];
        if (beat.cast.length>64) throw Error('['+beat.id+'] · '+tooMany);
        for (const person of beat.cast) cast.add(person);
        if (cast.size>64) break;
        if (beat.jump) boundary=end;
        end++;
      }
      if (beats[end]?.chapterLine===beats[i].chapterLine && !beats[end].jump && boundary>i) end=boundary;
      groups.push(beats.slice(i,end));
      i=end;
    }
    return groups;
  }
  // Rebuild only context directives. Dialogue and sound stay with their action.
  function body(group,lines) {
    const out=[];
    let prev;
    for (const beat of group) {
      const scene=prev?.scene!==beat.scene;
      if (scene && beat.place) out.push('# '+[beat.place,beat.daytime,beat.lighting].join(' | '));
      if (scene || beat.roster!==prev.roster) out.push('@ '+beat.roster.join(', '));
      for (let i=beat.line;i<=beat.lastLine;i++) out.push(lines[i]);
      prev=beat;
    }
    return out.join('\n');
  }
  function editor(panel,{t,render,exportEpisodes,draft,model,board,focusLine,example}) {
    const box=el(panel,'details','','series-editor');
    const header=el(box,'summary');
    el(header,'strong',t('分集制作','Episode planner','分割制作'));
    const summary=el(header,'span');
    el(box,'p',t('用 ## 集名 分集，# 场景 换景。超长时优先按场景拆分。仅带入同名人物、场景的档案与参考图及全片设置。手改镜头、试片和费用保留在原项目。',
      'Use ## Title for episodes and # Location for scenes. Long sections split at scene breaks where possible. Only matching profiles, references and shared settings carry over. Shot edits, takes and costs stay in the original.',
      '## 話名 で各話、# 場所 で場面を区切ります。長い場合は場面の切れ目を優先します。同名の人物設定・参照画像と共通設定を引き継ぎ、手直し・試作・費用は元の作品に残します。'));
    const bar=el(box,'div');
    bar.className='studio-tools';
    const size=studioField(bar,t('每集最多镜数','Shots per episode (max)','各話の上限'),'64',render,'episode-size');
    Object.assign(size,{type:'number',min:'1',max:'64',step:'1'});
    button(bar,t('试用两集示例','Try two episodes','全2話の例'),example,'episode-example');
    const limit=t('每集上限需为 1–64 的整数。','Enter an integer from 1 to 64.','1〜64の整数を入力してください。');
    const save=button(bar,t('导出分集 ZIP','Export episodes ZIP','各話のZIPを書き出す'),()=>{
      try {
        const source=draft();
        const plan=model.parse(source.text,source.seconds,board.read(),true);
        exportEpisodes({plan,groups:groupsFor(plan),model,source});
        status.textContent=t('已生成新系列。解压后可逐集打开 JSON，或到项目首页查看本次分集。',
          'New series created. Extract the JSON files or view the episodes on Home.',
          '新シリーズを作成しました。解凍して各話のJSONを開くか、ホームで確認できます。');
        view.hidden=false;
      } catch (err) {status.textContent=err.message || t('导出失败','Export failed','出力失敗');}
    },'episode-export');
    const view=button(bar,t('查看分集进度','View progress','各話の進捗'),()=>{
      document.dispatchEvent(new CustomEvent('desk-view',{detail:'home'}));
      document.getElementById('desk-series').scrollIntoView?.({block:'start'});
    },'series-overview');
    const status=el(box,'p','','episode-status');
    status.setAttribute('role','status');
    const list=el(box,'div','','episode-list');
    function groupsFor(plan) {
      if (!/^(?:[1-9]|[1-5]\d|6[0-4])$/.test(size.value)) throw Error(limit);
      return split(plan.beats,+size.value,t('同镜人物超过 64 人。','More than 64 subjects in one shot.','同じカットの人物が64人を超えています。'));
    }
    function reset() {
      list.replaceChildren();
      status.textContent=summary.textContent='';
      save.disabled=view.hidden=true;
    }
    function update(plan) {
      reset();
      if (!plan.beats.length) return;
      if (plan.separate) box.open=true;
      let groups;
      try {groups=groupsFor(plan);} catch (e) {status.textContent=summary.textContent=e.message;return;}
      summary.textContent=groups.length+t(' 集',' episodes',' 話')+' · '+plan.beats.length+t(' 镜',' shots',' カット');
      for (const [i,g] of groups.entries()) {
        const row=el(list,'div'), first=g[0];
        button(row,label(i+1)+' · '+(first.chapter || first.place || first.id),()=>focusLine(first.line));
        const ticks=g.reduce((sum,b)=>sum+Math.round(+b.seconds*10),0);
        el(row,'span','['+first.id+'] → ['+g.at(-1).id+'] · '+g.length+t(' 镜',' shots',' カット')+' · '+ticks/10+' s');
      }
      save.disabled=false;
    }
    return {update,reset,summary:()=>summary.textContent};
  }
  function dashboard({t,read,board,parse,open,lang,name,download,snapshot}) {
    const get=id=>document.getElementById(id);
    const files=el(get('desk-files'),'input','','series-files');
    Object.assign(files,{type:'file',multiple:true,accept:'.json',hidden:true});
    button(get('desk-files'),t('汇总分集 JSON（可多选）','Load episode JSON files','各話のJSONをまとめて開く'),()=>files.click(),'series-import');
    const feedback=el(get('desk-files'),'p','','series-feedback');
    feedback.setAttribute('role','status');
    const panel=el(get('desk-home'),'section','','desk-series');
    get('desk-samples').before(panel);
    const heading=el(panel,'h3');
    const totals=el(panel,'p','','series-totals');
    const rows=el(panel,'div','','series-list');
    el(panel,'p',t('预演和交付包使用已汇入的版本。修改后请先汇入本集。恢复系列或切换版本不会替换当前编辑。大项目请另存 ZIP。',
      'Preview and delivery use merged snapshots. Merge edits first. Recovery and rollback leave the editor untouched. Keep a ZIP backup.',
      '反映済みの版をプレビュー・納品します。編集後は先に反映してください。復元や版の切替では編集画面を変更しません。ZIPも保存してください。'));
    const pending=el(panel,'p','','series-unmerged');
    pending.textContent=t('编辑区与已汇入版本不同。若要交付当前修改，请先汇入本集。若要沿用列表中的版本，请打开对应分集。',
      'Editor and snapshots differ. Merge first to deliver your edits, or open an episode to use its saved version.',
      '編集中の内容と一覧が異なります。編集を納品するには先に反映し、保存版を使うには一覧から開いてください。');
    const controls=el(panel,'div');
    const reel=seriesReel(panel,{t,board,label,open,download,deliver:()=>{
      try {archive(items,master,true);note.textContent='';}
      catch (e) {note.textContent=e instanceof RangeError?large:invalid;}
    }});
    const review=seriesReview(panel,{t,board,label,open,applyProfiles});
    const history=seriesHistory(panel,{t,lang,label,item,check,commit,rate:get('series-rate')});
    const note=el(panel,'p','','series-status');
    note.setAttribute('role','status');
    const invalid=t('请选择同一系列、同一语言的有效分集 JSON，每集一次，镜号不可重复。原列表已保留。',
      'Choose valid episode JSON files from one series and language. Episode and shot IDs must be unique. Previous list kept.',
      '同じシリーズ・言語の各話のJSONを選択してください。話数とカット番号は重複できません。元の一覧を保持しました。');
    const large=t('分集包超过 64 MB，请减少参考图或分批处理。','Bundle exceeds 64 MB. Reduce images or use smaller batches.','64 MBを超えます。画像を減らすか分けてください。');
    const max=64*1024*1024;
    let items=[],master,revision=0;
    function item(raw) {
      const {p}=parse(raw);
      const b=p.storyboard;
      if (!b?.episode || !b.shots.length) throw Error(invalid);
      return {raw,p,m:b.episode,stats:board.episodeStats(b,p.data.negative)};
    }
    function check(batch) {
      const first=batch[0], ids=new Set(), seen=new Set();
      if (!first) throw Error(invalid);
      for (const {m,p} of batch) {
        if (m.key!==first.m.key || m.total!==first.m.total || m.series!==first.m.series ||
          p.genre!==first.p.genre || seen.has(m.index)) throw Error(invalid);
        seen.add(m.index);
        for (const s of p.storyboard.shots) if (s.source) {
          if (ids.has(s.source.id)) throw Error(invalid);
          ids.add(s.source.id);
        }
      }
      return batch.sort((a,b)=>a.m.index-b.m.index);
    }
    function describe(s) {
      return [s.shots+t(' 镜',' shots',' カット'),s.ticks/10+' s',
        t('已选','Selected','採用')+' '+s.selected,t('验收通过','Passed','合格')+' '+s.passed+'/'+s.shots,
        t('进行中','Active','進行中')+' '+s.pending].join(' · ');
    }
    function report(batch) {
      const sum={shots:0,ticks:0,selected:0,passed:0,pending:0};
      const lines=batch.map(({m,p,stats},i)=>{
        for (const key in sum) sum[key]+=stats[key];
        const prev=batch[i-1],first=p.storyboard.shots[0];
        let warning='';
        if (m.continuous && !first.jump) {
          const last=prev?.p.storyboard.shots.at(-1);
          if (!prev || prev.m.index!==m.index-1) warning=t('未载入上一集','Previous episode missing','前話未読込');
          else if (first.source?.id!==m.first || !last.end?.trim() || last.end.trim()!==first.start?.trim() ||
              prev.p.storyboard.places[last.place]!==p.storyboard.places[first.place])
            warning=t('请核对跨集衔接','Review episode continuity','前話とのつながりを確認');
        }
        return {title:label(m.index)+' · '+m.title,detail:describe(stats),warning};
      });
      const info=batch[0].m;
      return {title:info.series+' · '+t('已载入','Loaded','読込済み')+' '+batch.length+'/'+info.total,detail:describe(sum),lines};
    }
    function archive(batch,source,full=false) {
      const zip=projectZip(), r=report(batch);
      const text=[r.title,r.detail,...r.lines.map(l=>[l.title,l.detail,l.warning].filter(Boolean).join(' · '))];
      zip.add('progress.txt',text.join('\n'));
      review.archive(zip,batch,r);
      if (source) {
        zip.add('script.txt',source.text);
        zip.add('numbered.txt',source.numbered);
      }
      for (const {m,raw} of batch) zip.add('episodes/'+label(m.index)+'.json',raw);
      if (full) reel.archive(zip,batch,r);
      const blob=zip.finish();
      if (blob.size>max) throw new RangeError();
      download(batch[0].m.series+(full?'-delivery':'-episodes'),blob,'zip','application/zip');
    }
    function commit(batch,source,state) {
      if (!state && items[0]?.m.key===batch[0].m.key) {
        if (items[0].m.series!==batch[0].m.series || items[0].m.total!==batch[0].m.total || items[0].p.genre!==batch[0].p.genre) throw Error(invalid);
      }
      revision++;
      items=batch;master=source;
      feedback.textContent=note.textContent='';
      const r=report(items);
      review.render(items,r);
      reel.render(items);
      history.record(items,master,state);
      heading.textContent=r.title;
      totals.textContent=r.detail;
      rows.replaceChildren();
      for (const [i,line] of r.lines.entries()) {
        const {raw,m,stats}=items[i];
        const row=el(rows,'div');
        button(row,line.title+' ↗',()=>open(raw),'series-open-'+m.index);
        const meter=el(row,'progress');
        meter.max=stats.shots;meter.value=stats.passed;
        meter.setAttribute('aria-label',line.title+' · '+line.detail);
        el(row,'span',line.detail);
        if (line.warning) el(row,'strong',line.warning);
      }
      update();
    }
    function applyProfiles(indices,id) {
      const current=item(snapshot());
      const targets=new Set(indices);
      const batch=items.filter(x=>x.m.index!==current.m.index).map(other=>{
        if (!targets.delete(other.m.index)) return other;
        const copy=JSON.parse(other.raw);
        review.patch(current.p.storyboard,id,copy.storyboard);
        return item(JSON.stringify(copy,null,2));
      });
      if (targets.size) throw Error(invalid);
      batch.push(current);
      check(batch);
      archive(batch,master);
      commit(batch,master);
    }
    const merge=button(controls,t('汇入本集并下载 ZIP','Merge current episode and download ZIP','この話を反映しZIPで保存'),()=>{
      try {
        const current=item(snapshot());
        const batch=check([...items.filter(x=>x.m.index!==current.m.index),current]);
        archive(batch,master);
        commit(batch,master);
        note.textContent=label(current.m.index)+' · '+t('已更新','Updated','更新済み');
      } catch (e) {note.textContent=e instanceof RangeError?large:invalid;}
    },'series-update');
    const save=button(controls,t('下载已载入的快照 ZIP','Download loaded snapshots ZIP','読込済みのZIPを保存'),()=>{
      try {archive(items,master);} catch {note.textContent=large;}
    },'series-download');
    function update() {
      review.update();
      const active=board.read()?.episode;
      note.textContent='';
      panel.hidden=!active && !items.length;
      if (!items.length) heading.textContent=active ? active.series+' · '+label(active.index) : '';
      merge.hidden=!active || !!items.length && items[0].m.key!==active.key;
      save.hidden=!items.length;
      const entry=active && !merge.hidden && items.find(x=>x.m.index===active.index);
      pending.hidden=!active || merge.hidden || !items.length || !!entry && JSON.stringify(entry.p,null,2)===snapshot();
      if (active && merge.hidden) note.textContent=t('当前项目属于另一系列，请先汇总对应文件。','Current episode belongs to a different series. Load its files first.','別シリーズを編集中です。対応するファイルを読み込んでください。');
    }
    files.onchange=async()=>{
      const list=Array.from(files.files);
      files.value='';
      if (!list.length) return;
      const token=++revision;
      try {
        if (list.some(f=>f.size>1024*1024) || list.reduce((n,f)=>n+f.size,0)>max) throw Error(invalid);
        const batch=[];
        for (const f of list) {
          batch.push(item(await f.text()));
          if (token!==revision) return;
        }
        commit(check(batch));
        panel.scrollIntoView?.({block:'start'});
      } catch {if (token===revision) feedback.textContent=invalid;}
    };
    function shared(b,original) {
      if (!original) return;
      for (const key of ['look','direction','format']) if (original[key]!==undefined) b[key]=original[key];
      for (const [key,field] of [['cast','profiles'],['cast','castImages'],['places','placesImages']]) {
        if (!original[field]) continue;
        const refs=b[key].map(value=>{
          if (!value) return null;
          const i=original[key].indexOf(value);
          if (i!==original[key].lastIndexOf(value)) throw Error(t('请先区分同名人物或地点','Disambiguate duplicate names','同じ名前を区別してください')+' · '+value);
          return original[field][i] || null;
        });
        if (refs.some(Boolean)) b[field]=refs;
      }
    }
    function build({plan,groups,model,source}) {
      const original=board.read(),series=name(),key=shotTakes.newLink(),{genre,data}=read();
      const lines=plan.text.split('\n'), batch=[];
      let bytes=0;
      for (const [i,g] of groups.entries()) {
        const first=g[0],index=i+1;
        const meta={series,key,index,total:groups.length,title:first.chapter || first.place.slice(0,80).trim() || series,
          first:first.id,continuous:i>0 && !first.jump,opening:first.start};
        const screenplay={text:body(g,lines),seconds:source.seconds};
        const parsed=model.parse(screenplay.text,source.seconds,{episode:meta,shots:[]});
        const b=model.merge(null,parsed.beats,false).board;
        b.episode=meta;
        shared(b,original);
        const projectName=(label(index)+' '+series+(first.chapter?' · '+first.chapter:''))
          .slice(0,80).replace(/[\uD800-\uDBFF]$/,'').trim();
        const raw=JSON.stringify({type:'shortfilm',version:1,lang,name:projectName,genre,data,storyboard:b,screenplay},null,2);
        bytes+=new Blob([raw]).size;
        if (bytes>max) throw Error(large);
        try {batch.push(item(raw));} catch {
          throw Error(label(index)+' · '+t('请检查项目名、档案和单集大小（最多 1 MB）。',
            'Check project name, references and size (1 MB per episode).','作品名・参照・容量（各話1 MBまで）を確認してください。'));
        }
      }
      const scripts={text:source.text,numbered:plan.text};
      check(batch);
      try {archive(batch,scripts);} catch {throw Error(large);}
      commit(batch,scripts);
    }
    return {update,build};
  }
  return {valid,editor,dashboard};
})();
