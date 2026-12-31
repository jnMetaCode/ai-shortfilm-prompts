// Caption boundaries are thousandths of a shot. The preview and SRT use the
// same integer millisecond clock, even after trims, moves and script updates.
window.boardDirector=(()=>{
  const el=studioNode,button=studioButton;
  const limit=20;
  function sourceLines(shot,kind) {
    const lines=shot.sound.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    return kind==='all' ? lines : lines.filter(v=>
      speaker.test(v) && !/^(?:音效|効果音|sfx|sound)\s*[:：]/i.test(v));
  }
  const sameLines=(a,b)=>a?.length===b.length && b.every((v,i)=>a[i]===v);
  const speaker=/^([^:：\d][^:：]{0,39})[:：]\s*(\S.*)$/;
  const plain=text=>text.normalize('NFKC').replace(/[\s「」『』“”"]/g,'').replace(/[。.!！?？]+$/,'');
  function equivalent(line,caption) {
    // Speaker names can be omitted from subtitles. Keep a changed name visible.
    const dialogue=line.match(speaker);
    return plain(line)===plain(caption) || (dialogue && plain(dialogue[2])===plain(caption));
  }
  function captionReview(shot) {
    const cues=shot.cues || [];
    if (!cues.length) return;
    const src=shot.captionSource, kind=src?.kind || 'dialogue';
    const lines=sourceLines(shot,kind);
    if (!src && !lines.length) return;
    const text=cues.map(c=>c.text);
    const changed=!!src && !sameLines(src.lines,lines);
    if (!changed && sameLines(src?.kept,text)) return;
    const diff=text.findIndex((v,i)=>i>=lines.length || !equivalent(lines[i],v));
    if (diff<0 && text.length===lines.length) return;
    const at=diff>=0 ? diff : Math.max(0,Math.min(text.length-1,lines.length));
    return {at,kind,lines,changed};
  }
  function valid(shot) {
    const src=shot.captionSource;
    if (src!==undefined && (!src || !['all','dialogue'].includes(src.kind) ||
      !Array.isArray(src.lines) || src.lines.length>limit || !src.lines.every(v=>typeof v==='string') ||
      (src.kept!==undefined && (!Array.isArray(src.kept) || src.kept.length>limit ||
        !src.kept.every(v=>typeof v==='string'))))) return false;
    const {transition,cues}=shot;
    if (transition!==undefined && !['cut','mix','black'].includes(transition)) return false;
    return cues===undefined || (Array.isArray(cues) && cues.length<=limit && cues.every((c,i)=>
      c && typeof c.text==='string' && Number.isInteger(c.from) && Number.isInteger(c.to) &&
      c.from>=(i?cues[i-1].to:0) && c.to-c.from>=10 && c.to<=1000));
  }
  function timing([start,end],c) {
    const origin=Math.round(start*1000), duration=Math.round(end*1000)-origin;
    return [c.from,c.to].map(f=>origin+Math.round(f*duration/1000));
  }
  function track(shots,ranges) {
    return shots.flatMap((shot,i)=>(shot.cues||[]).filter(c=>c.text.trim()).map(c=>{
      const [start,end]=timing(ranges[i],c);
      return {start,end,text:c.text.trim(),i};
    }));
  }
  function stamp(ms) {
    const pad=n=>String(n).padStart(2,'0');
    return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(pad).join(':')+
      ','+String(ms%1000).padStart(3,'0');
  }
  function srt(shots,ranges) {
    return track(shots,ranges).map(({start,end,text},i)=>
      (i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+text.replace(/\r\n?/g,'\n').replace(/\n\s*\n/g,'\n')+'\n'
    ).join('\n');
  }
  function names(t) {
    return {cut:t('直接切换','Cut','カット'),mix:t('叠化','Dissolve','ディゾルブ'),black:t('淡出至黑再淡入','Dip to black','黒フェード')};
  }
  function describe(t,s,i,range) {
    const cues=track([s],[range]);
    return [i && s.transition && s.transition!=='cut' ? names(t)[s.transition] : '',
      ...cues.map(c=>stamp(c.start)+' – '+stamp(c.end)+'  '+c.text)].filter(Boolean).join('\n');
  }
  function editor(parent,{t,shot,index,commit,update,changed,preview}) {
    const panel=el(parent,'div','','cue-editor');
    const type=el(el(panel,'label',t('入镜转场','Incoming transition','前のカットからの切り替え')),'select','','shot-transition');
    for (const [key,value] of Object.entries(names(t))) type.add(new Option(value,key));
    type.value=shot.transition || 'cut';
    type.disabled=index===0;
    type.onchange=()=>{
      if (type.value==='cut') delete shot.transition;
      else shot.transition=type.value;
      update(); changed();
    };
    if (!index) el(panel,'p',t('第一镜直接开始。','The first shot starts immediately.','最初のカットはそのまま始まります。'));
    const tools=el(panel,'div');
    tools.className='studio-tools';
    const cues=shot.cues || [];
    // Insert in a gap if possible. Otherwise split the longest occupied interval.
    const add=button(tools,t('＋ 字幕','＋ Caption','＋ 字幕'),()=>{
      const gaps=[...cues,{from:1000}].map((c,i)=>({from:i?cues[i-1].to:0,to:c.from,i}));
      const widest=rows=>rows.reduce((a,b)=>b.to-b.from>a.to-a.from?b:a);
      let {from,to,i}=widest(gaps);
      if (to-from<10) {
        const longest=widest(cues);
        i=cues.indexOf(longest)+1;
        to=longest.to;
        from=longest.to=Math.floor((longest.from+to)/2);
      }
      cues.splice(i,0,{from,to,text:''});
      shot.cues=cues;
      commit();
      document.getElementById('cue-text-'+i).focus();
    },'cue-add');
    add.disabled=cues.length>=limit;
    button(tools,t('按行取用声音 / 台词','Use sound lines','音声・台詞を行ごとに取り込む'),()=>{
      const lines=sourceLines(shot,'all');
      if (!lines.length || lines.length>limit) return alert(t('请填写 1–20 行声音或台词。','Enter 1–20 sound or dialogue lines.','音声・台詞を1〜20行入力してください。'));
      if (cues.length && !confirm(t('替换本镜字幕？','Replace captions for this shot?','このカットの字幕を置き換えますか？'))) return;
      shot.captionSource={kind:'all',lines};
      shot.cues=distribute(lines);
      commit();
    },'cue-lines');
    const mismatch=el(panel,'div','','cue-mismatch');
    const diff=el(mismatch,'pre');
    function canRefresh(review) {
      const src=shot.captionSource;
      if (!review?.changed || src.lines.length!==cues.length || review.lines.length!==cues.length) return false;
      // A reordered speaker must not be silently assigned another speaker's timing.
      if (src.lines.some((line,i)=>line.match(speaker)?.[1].trim()!==review.lines[i].match(speaker)?.[1].trim())) return false;
      return cues.some((c,i)=>c.text===src.lines[i] && c.text!==review.lines[i]);
    }
    const revise=button(mismatch,t('更新未手改的字幕','Refresh unedited captions','未編集の字幕を更新'),()=>{
      const review=captionReview(shot);
      if (!canRefresh(review)) return;
      const src=shot.captionSource;
      cues.forEach((cue,i)=>{if (cue.text===src.lines[i]) cue.text=review.lines[i];});
      shot.captionSource={kind:src.kind,lines:review.lines};
      commit();
    },'cue-refresh');
    const keep=button(mismatch,t('保留现有字幕','Keep these captions','現在の字幕を維持'),()=>{
      const review=captionReview(shot);
      if (!review || review.lines.length>limit) return;
      shot.captionSource={kind:review.kind,lines:review.lines,kept:cues.map(c=>c.text)};
      commit();
    },'cue-keep');
    function check() {
      const review=captionReview(shot);
      mismatch.hidden=!review;
      if (!review) return;
      revise.disabled=!canRefresh(review);
      keep.disabled=review.lines.length>limit;
      diff.textContent=t('请核对当前字幕与声音原文','Compare captions with the current audio text','現在の字幕と音声の記述を確認')+
        '\n'+cues.map(c=>c.text).join('\n')+'\n→\n'+review.lines.join('\n')+
        (keep.disabled?'\n'+t('超过 20 行，请拆镜后核对。','Over 20 lines. Split this shot.','20行を超えています。カットを分割してください。'):
        review.lines.length===cues.length?'':'\n'+t('行数变化，请手动核对时间。','Line count changed. Check timing manually.','行数が変わったため時間を確認してください。'));
    }
    const rows=cues.map((c,i)=>{
      const row=el(panel,'div');
      row.className='cue-row';
      const head=el(row,'div');
      const time=el(head,'strong','','cue-time-'+i);
      const jump=button(head,t('定位','Seek','移動'),null,'cue-seek-'+i);
      button(head,t('移除','Remove','削除'),()=>{
        if (c.text && !confirm(t('删除此条字幕？','Delete this caption?','この字幕を削除しますか？'))) return;
        cues.splice(i,1);
        if (!cues.length) {delete shot.cues;delete shot.captionSource;}
        commit();
      },'cue-delete-'+i);
      studioField(row,t('字幕 ','Caption ','字幕 ')+(i+1),c.text,v=>{c.text=v;update();},'cue-text-'+i,2);
      const sliders={};
      for (const side of ['from','to']) {
        const text=side==='from'?t('出现','In','表示開始'):t('消失','Out','表示終了');
        const label=el(row,'label',text);
        const slider=el(label,'input','','cue-'+side+'-'+i);
        slider.type='range';
        slider.min=0; slider.max=1000; slider.step=1;
        slider.oninput=()=>{c[side]=+slider.value;update();};
        slider.onchange=changed;
        sliders[side]=slider;
      }
      return {time,sliders,jump};
    });
    return (range,timed)=>{
      check();
      rows.forEach(({time,sliders,jump},i)=>{
        const c=cues[i];
        const [start,end]=timing(range,c);
        jump.disabled=!timed;
        jump.onclick=()=>preview(start/1000);
        time.textContent=stamp(start)+' – '+stamp(end);
        sliders.from.min=i?cues[i-1].to:0;
        sliders.from.max=c.to-10;
        sliders.to.min=c.from+10;
        sliders.to.max=cues[i+1]?.from??1000;
        for (const side of ['from','to']) {
          sliders[side].value=c[side];
          sliders[side].setAttribute('aria-valuetext',stamp(side==='from'?start:end));
        }
      });
    };
  }
  function distribute(lines) {
    const edge=i=>Math.round(1000*i/lines.length);
    return lines.map((text,i)=>({text,from:edge(i),to:edge(i+1)}));
  }
  function overview(parent,{t,board,active,select,commit,number,download,name,open}) {
    const box=el(parent,'details','','board-overview');
    box.open=open;
    const summary=el(box,'summary',t('全片分镜与字幕','Shot overview & subtitles','全カットと字幕'));
    const count=el(summary,'span');
    const tools=el(box,'div');
    tools.className='studio-tools';
    const status=el(box,'p');
    status.setAttribute('role','status');
    const shots=board.shots;
    button(tools,t('用对白补齐未加字幕的镜头','Fill uncaptioned shots from dialogue','字幕のないカットに台詞を入れる'),()=>{
      const pending=shots.filter(s=>!s.cues?.length).map(shot=>({
        shot, lines:sourceLines(shot,'dialogue')
      })).filter(entry=>entry.lines.length);
      if (pending.some(entry=>entry.lines.length>limit))
        return alert(t('每镜最多 20 条字幕，请先拆镜。','Split shots with more than 20 captions.','字幕が20件を超えるカットを分けてください。'));
      if (!pending.length) {
        status.textContent=t('未找到可填入的「人物：台词」。已有字幕的镜头会跳过。','No speaker lines found. Shots with captions are skipped.','「人物：台詞」がありません。字幕のあるカットは対象外です。');
        return;
      }
      for (const {shot,lines} of pending) {
        shot.captionSource={kind:'dialogue',lines};
        shot.cues=distribute(lines);
      }
      commit();
    },'cue-fill');
    let content='';
    const save=button(tools,t('导出字幕 SRT','Export SRT','SRT出力'),()=>download(name(),content,'srt','text/plain;charset=utf-8'),'cue-export');
    el(box,'p',t('点卡片编辑。对白按「人物：台词」识别，已有字幕会保留。调整镜头时长时字幕等比例缩放。',
      'Select a card to edit. Speaker lines fill only shots without captions. Captions scale with shot duration.',
      'カードから編集できます。「人物：台詞」を字幕のないカットに取り込み、尺に合わせて表示時間を調整します。'));
    const grid=el(box,'div','','shot-gallery');
    const cards=shots.map((s,i)=>{
      const card=button(grid,'',()=>select(i));
      card.setAttribute('aria-pressed',String(active===i));
      const frame=el(card,'div');
      if (s.firstFrame && s.lastFrame) {
        boardImages.picture(frame,s.firstFrame,t('首帧','Opening','開始'));
        boardImages.picture(frame,s.lastFrame,t('尾帧','Closing','終了'));
      } else boardImages.cardImage(frame,board,s);
      if (!frame.children.length) el(frame,'strong',number(i));
      return {title:el(card,'strong'),action:el(card,'span'),caption:el(card,'small')};
    });
    const labels=names(t);
    return (ranges,valid)=>{
      const cues=valid?track(shots,ranges):[];
      count.textContent=shots.length+t(' 镜',' shots',' カット')+' · '+cues.length+t(' 条字幕',' captions',' 字幕');
      content=valid?srt(shots,ranges):'';
      save.disabled=!content;
      cards.forEach(({title,action,caption},i)=>{
        const shot=shots[i];
        title.textContent=number(i)+'  ·  '+ranges[i].join('–')+' s';
        action.textContent=shot.action.trim() || '…';
        caption.textContent=[i?labels[shot.transition||'cut']:'',shot.cues?.map(c=>c.text).join(' / ')].filter(Boolean).join(' · ');
      });
    };
  }
  function demo(t) {
    const b=boardImages.demo(t);
    const lines=[
      t('指尖停下。','Fingers pause.','指先が止まる。'),
      t('齿轮轻轻咬合。','The gears engage.','歯車がかみ合う。'),
      t('时间继续走。','Time moves on.','時は進む。')
    ];
    delete b.shots[0].lastFrame;
    b.shots[1].transition='mix';
    b.shots[2].transition='black';
    b.shots.forEach((s,i)=>{s.cues=[{from:150,to:850,text:lines[i]}];});
    return b;
  }
  return {valid,captionReview,sourceLines,track,srt,stamp,editor,overview,describe,demo};
})();
