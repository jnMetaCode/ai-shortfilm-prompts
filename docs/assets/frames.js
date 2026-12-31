// Visual storyboard. Only self-contained JPEG thumbnails and bundled still IDs enter a project.
window.boardImages = (() => {
  const el = studioNode, button = studioButton;
  const stills = [250,1250,2750,4100].map(ms => 'product-commercial-' + ms);
  const media = new URL('demo/', document.currentScript?.src ||
    new URL(document.documentElement.lang === 'zh-CN' ? 'assets/' : '../assets/', location.href));
  function validImage(value) {
    if (typeof value !== 'string') return false;
    if (stills.includes(value)) return true;
    const prefix = 'data:image/jpeg;base64,';
    if (!value.startsWith(prefix + '/9j/') || value.length > 100000) return false;
    try {
      const bytes = atob(value.slice(prefix.length));
      return bytes.endsWith('\xff\xd9') && btoa(bytes) === value.slice(prefix.length);
    } catch { return false; }
  }
  function valid(b) {
    const check = (refs, items) => refs === undefined ||
      (Array.isArray(refs) && refs.length === items.length && refs.every(v => v === null || validImage(v)));
    return check(b.castImages,b.cast) && check(b.placesImages,b.places) &&
      b.shots.every(s => [s.firstFrame,s.lastFrame].every(v => v === undefined || validImage(v)));
  }
  function strip(b) {
    const {castImages,placesImages,...text} = b;
    text.shots = b.shots.map(({firstFrame,lastFrame,...shot}) => {
      const cast=shot.cast.some(id=>castImages?.[id]);
      if (cast || firstFrame || lastFrame || placesImages?.[shot.place]) {
        if (shot.takes) shot.takes=shot.takes.map(v=>({...v}));
        shotTakes.invalidate(shot,cast);
      }
      return shot;
    });
    return text;
  }
  function hasImages(b) {
    return !!(b && (b.castImages?.some(Boolean) || b.placesImages?.some(Boolean) ||
      b.shots.some(s=>s.firstFrame || s.lastFrame)));
  }
  function picture(parent, value, alt) {
    const img = el(parent,'img');
    img.alt = alt;
    img.src = stills.includes(value) ? new URL(value + '.jpg', media).href : value;
    return img;
  }
  function demo(t) {
    const watch = t('机械腕表','Mechanical watch','機械式腕時計');
    const place = t('木桌','Wooden tabletop','木の机');
    const states = [
      t('腕表静置','Watch at rest','静止した腕時計'),
      t('指尖接近表冠','Finger near the crown','指先が竜頭に近づく'),
      t('表盘出现反光','Reflections on the dial','文字盤に反射光'),
      t('手离开画面','Hand out of frame','手が画面から消える')
    ];
    const actions = [
      t('侧光照亮表壳，手从右侧靠近。','Side light catches the case. A hand approaches from the right.','ケースに横から光が当たり、右から手が近づく。'),
      t('手指接触表冠，视线移到表盘。','Fingers touch the crown. Attention shifts to the dial.','指が竜頭に触れ、視線が文字盤に移る。'),
      t('手移开，腕表留在桌上。','The hand withdraws, leaving the watch on the table.','手が離れ、机に時計が残る。')
    ];
    const cameras = [t('低机位','Low angle','ローアングル'),t('微距','Macro','マクロ'),t('侧面全景','Wide side view','横からの引き')];
    return {
      cast:[watch],places:[place],castImages:[stills[2]],placesImages:[stills[0]],
      look:t('暖色侧光，浅景深','Warm side light, shallow focus','暖色の斜光、浅い被写界深度'),
      shots:actions.map((action,i)=>({
        action, camera:cameras[i], start:states[i], end:states[i+1], sound:'',
        cast:[0], place:0, seconds:['1','2','1.5'][i], jump:false,
        firstFrame:stills[i], lastFrame:stills[i+1]
      }))
    };
  }
  function thumbnail(source, width, height) {
    if (!width || !height) throw Error();
    const canvas = document.createElement('canvas');
    const scale = Math.min(1,480/Math.max(width,height));
    canvas.width = Math.max(1,Math.round(width*scale));
    canvas.height = Math.max(1,Math.round(height*scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#10131a';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
    for (const quality of [0.72,0.5,0.32]) {
      const jpeg = canvas.toDataURL('image/jpeg',quality);
      if (validImage(jpeg)) return jpeg;
    }
    throw Error();
  }
  // Every redraw detaches the old control. A slow decode must never update a different shot.
  function picker(parent, {t, id, label, value, change, frame=false}) {
    const box = el(parent,'div');
    box.className = 'board-picker';
    const pick = button(box,'',()=>file.click(),id+'-pick');
    if (value) picture(pick,value,'');
    el(pick,'span',(value ? t('更换','Replace','変更') : '＋')+' '+label);
    const file = el(box,'input','',id);
    file.type='file';
    file.accept='image/jpeg,image/png,image/webp';
    file.hidden=true;
    file.setAttribute('aria-label',label);
    const info = el(box,'small');
    info.setAttribute('role','status');
    const failed = t('请选择 20 MB 以内的 JPEG、PNG 或 WebP。','Choose a JPEG, PNG or WebP up to 20 MB.','20 MB以下のJPEG、PNG、WebPを選んでください。');
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      file.value='';
      if (!file.accept.split(',').includes(f.type) || f.size > 20*1024*1024) {
        info.textContent=failed;
        return;
      }
      pick.disabled=true;
      info.textContent=t('正在处理…','Resizing…','処理中…');
      let bitmap;
      try {
        bitmap = await createImageBitmap(f);
        if (box.isConnected) change(thumbnail(bitmap,bitmap.width,bitmap.height));
      } catch {
        info.textContent=failed;
      } finally {
        bitmap?.close();
        pick.disabled=false;
      }
    };
    if (frame) {
      button(box,t('截取试片画面','Use review frame','試写から取得'),()=>{
        const v = document.getElementById('review-video');
        try {
          if (v.hidden || v.readyState < 2 || v.seeking) throw Error();
          v.pause();
          change(thumbnail(v,v.videoWidth,v.videoHeight));
        } catch {
          info.textContent=t('先在试片记录中选取视频，暂停在目标画面。','Pause a loaded video in Take review first.','試写メモで動画を読み込み、目的の位置で一時停止してください。');
        }
      },id+'-capture');
    }
    if (value) button(box,t('移除','Remove','外す'),()=>change(null),id+'-remove')
      .setAttribute('aria-label',t('移除 ','Remove ','外す ')+label);
  }
  function fallback(b,s) {
    return b.placesImages?.[s.place] || s.cast.map(i=>b.castImages?.[i]).find(Boolean);
  }
  function cardImage(card,b,s) {
    const source = s.firstFrame || s.lastFrame || fallback(b,s);
    const old = card.querySelector('img');
    if (source === old?.dataset.key && stills.includes(source)) return;
    if (source && old?.src === source) return;
    old?.remove();
    if (source) {
      const img = picture(card,source,'');
      if (stills.includes(source)) img.dataset.key=source;
      card.prepend(img);
    }
  }
  // Keep draft controls, review notes and unlinked references out of the printout.
  async function printBoard({t,board,name,times,prompt,number,jumpLabel}) {
    if (document.getElementById('board-print')) return;
    const page = el(document.body,'article','','board-print');
    const cleanup = () => {
      document.body.classList.remove('printing-board');
      page.remove();
      window.removeEventListener('afterprint',cleanup);
    };
    try {
      el(page,'h1',name+' · '+times.at(-1)[1]+' s');
      for (const [i,shot] of board.shots.entries()) {
        const row = el(page,'div');
        const pictures = el(row,'div');
        const frames = [[shot.firstFrame,t('首帧','Opening','開始')],[shot.lastFrame,t('尾帧','Closing','終了')]];
        if (!shot.firstFrame && !shot.lastFrame) {
          frames.push([board.placesImages?.[shot.place],'S'+number(shot.place)]);
          for (const id of shot.cast) frames.push([board.castImages?.[id],'P'+number(id)]);
        }
        for (const [src,label] of frames) {
          if (!src) continue;
          const figure = el(pictures,'figure');
          picture(figure,src,label);
          el(figure,'figcaption',label);
        }
        if (!pictures.childElementCount) el(pictures,'h2',number(i));
        const text = el(row,'div');
        el(text,'strong',times[i].join('–')+' s'+(i && shot.jump?' · '+jumpLabel:''));
        el(text,'p',prompt(i));
        const notes=boardDirector.describe(t,shot,i,times[i]);
        if (notes) el(text,'p',notes);
      }
      await Promise.all([...page.querySelectorAll('img')].map(img=>img.decode?.()));
      document.body.classList.add('printing-board');
      window.addEventListener('afterprint',cleanup);
      window.print();
    } catch {
      cleanup();
      alert(t('请检查分镜图片和浏览器打印功能。','Check the images and browser print support.','画像とブラウザの印刷機能を確認してください。'));
    }
  }
  function player(parent,{t,board,active,select,number,person,series=false,beforePlay}) {
    // Keep both timelines mounted without sharing focus targets.
    const key=id=>series && id ? 'series-'+id.replace(/^board-/,'') : id;
    const el=(root,tag,text,id)=>studioNode(root,tag,text,key(id));
    const button=(root,text,run,id)=>studioButton(root,text,run,key(id));
    const wrap = el(parent,'div','','board-player');
    const stage = el(wrap,'div','','board-stage');
    const frame=el(stage,'div','','current-frame');
    const blend=el(stage,'div','','previous-frame');
    blend.setAttribute('aria-hidden','true');
    const subtitle=el(stage,'div','','board-subtitle');
    const side = el(wrap,'div','','board-caption');
    const label = el(side,'strong','','board-now');
    const action = el(side,'p','','board-action');
    const camera = el(side,'p');
    const refs = el(side,'div','','board-refs');
    const ruler=el(wrap,'div','','board-ruler');
    const shots=el(ruler,'div','','shot-track');
    const captions=el(ruler,'div','','subtitle-track');
    const cursor=el(ruler,'div','','board-playhead');
    const tools = el(wrap,'div');
    tools.className='studio-tools';
    const playText=t('▶ 播放分镜','▶ Play board','▶ 絵コンテ再生');
    const play=button(tools,playText,toggle,'board-play');
    const run=button(tools,t('全片预演','Play from start','全編プレビュー'),()=>{
      seek(0);
      toggle();
      wrap.scrollIntoView?.({block:'center'});
    },'board-run');
    const restart=button(tools,t('回到开头','Rewind','先頭へ'),()=>seek(0),'board-rewind');
    const slider=el(tools,'input','','board-seek');
    slider.type='range';
    slider.min=0;
    slider.step='0.001';
    slider.setAttribute('aria-label',t('预览时间','Preview time','プレビュー位置'));
    slider.oninput=()=>seek(+slider.value);
    const clock=el(tools,'output','','board-clock');
    const edit=button(tools,'',()=>select(current),'board-edit-shot');
    const expand=button(tools,t('大画面','Wide view','拡大表示'),()=>{
      const wide=wrap.classList.toggle('wide');
      expand.setAttribute('aria-pressed',String(wide));
      wrap.scrollIntoView?.({block:'center'});
    },'board-expand');
    expand.setAttribute('aria-pressed','false');
    let cues=[],cueNodes=[],shotNodes=[],shown;
    function segment(row,start,end,text,description) {
      const node=button(row,text,()=>seek(start/1000));
      node.style.left=start/(10*total)+'%';
      node.style.width=(end-start)/(10*total)+'%';
      node.title=description;
      node.setAttribute('aria-label',description);
      return node;
    }
    function layout(valid) {
      shots.replaceChildren();
      captions.replaceChildren();
      ruler.hidden=!valid;
      shown=null;
      subtitle.textContent='';
      if (!valid) return;
      cues=boardDirector.track(board.shots,ranges);
      shotNodes=ranges.map(([start,end],i)=>segment(shots,Math.round(start*1000),Math.round(end*1000),
        number(i),number(i)+' · '+start+'–'+end+' s '+board.shots[i].action));
      cueNodes=cues.map(c=>segment(captions,c.start,c.end,c.text,c.start/1000+' s · '+c.text));
      captions.hidden=!cues.length;
    }
    // Transition envelopes use playhead time, so paused seeks match playback.
    function composite(s,start,end) {
      const ms=Math.round(time*1000);
      cursor.style.left=(time/total*100)+'%';
      const cue=cues.findIndex(c=>c.start<=ms && ms<c.end);
      if (shown!==cue) {
        cueNodes[shown]?.removeAttribute('aria-current');
        cueNodes[cue]?.setAttribute('aria-current','true');
        shown=cue;
        subtitle.textContent=cues[cue]?.text||'';
      }
      const half=Math.min(.2,(end-start)/2);
      const incoming=current>0 && s.transition;
      const outgoing=board.shots[current+1]?.transition;
      const fade=incoming==='black' ? (time-start)/half : 1;
      const tail=outgoing==='black' ? (end-time)/half : 1;
      frame.style.opacity=Math.min(1,fade,tail);
      blend.style.opacity=incoming==='mix'?Math.max(0,1-(time-start)/Math.min(.4,(end-start)/2)):0;
    }
    let ranges, total, time=0, current=active, tick=null, origin, lastKey='';
    function pause() {
      if (tick !== null) cancelAnimationFrame(tick);
      tick=null;
      play.textContent=playText;
    }
    function render(at) {
      time=Math.max(0,Math.min(total,Math.round(at*1000)/1000));
      slider.value=time;
      clock.textContent=time.toFixed(1)+' / '+total.toFixed(1)+' s';
      const i = ranges.findIndex(([,end]) => end>time);
      current = i < 0 ? ranges.length-1 : i;
      const s=board.shots[current], [start,end]=ranges[current];
      const late = time >= (start+end)/2;
      const key = current+'-'+late;
      composite(s,start,end);
      if (key===lastKey) return;
      lastKey=key;
      const closing = s.lastFrame && (late || !s.firstFrame);
      const value = closing ? s.lastFrame : s.firstFrame || fallback(board,s);
      const kind = closing ? t('尾帧','Closing','終了') : s.firstFrame ? t('首帧','Opening','開始') :
        value ? t('参考图','Reference','参考画像') : t('文字分镜','Text only','テキスト');
      label.textContent=number(current)+(series?'':' / '+number(board.shots.length-1))+'　·　'+kind;
      shotNodes.forEach((node,i)=>node.setAttribute('aria-current',String(i===current)));
      frame.replaceChildren();
      blend.replaceChildren();
      if (value) picture(frame,value,kind);
      else {
        el(frame,'strong',number(current));
        el(frame,'span',s.action);
      }
      if (current && s.transition==='mix' && !late) {
        const prev=board.shots[current-1];
        const outgoing=prev.lastFrame || prev.firstFrame || fallback(board,prev);
        if (outgoing) picture(blend,outgoing,'');
        else {
          el(blend,'strong',number(current-1));
          el(blend,'span',prev.action);
        }
      }
      action.textContent=s.action || '—';
      camera.textContent=[s.camera,s.sound].filter(Boolean).join(' · ');
      refs.replaceChildren();
      const reference=(name,image)=>{
        const item=el(refs,'span');
        if (image) picture(item,image,name);
        el(item,'span',name);
      };
      reference(board.places[s.place] || 'S'+String(s.place+1).padStart(2,'0'),board.placesImages?.[s.place]);
      for (const id of s.cast) reference(person(id) || 'P'+String(id+1).padStart(2,'0'),board.castImages?.[id]);
      edit.textContent=t('编辑镜头 ','Edit shot ','カット編集 ')+number(current);
    }
    function seek(pos) { pause(); render(pos); }
    function step(now) {
      render((now-origin)/1000);
      if (time>=total) pause();
      else tick=requestAnimationFrame(step);
    }
    function toggle() {
      if (tick !== null) return pause();
      beforePlay?.();
      if (time>=total) render(0);
      origin=performance.now()-time*1000;
      tick=requestAnimationFrame(step);
      play.textContent=t('Ⅱ 暂停','Ⅱ Pause','Ⅱ 一時停止');
    }
    function refresh(next,valid) {
      pause();
      ranges=next;
      total=ranges.at(-1)[1];
      slider.max=total;
      slider.disabled=play.disabled=run.disabled=restart.disabled=edit.disabled=!valid;
      layout(valid);
      lastKey='';
      if (valid) render(ranges[active][0]);
      else {
        frame.replaceChildren();
        blend.replaceChildren();
        label.textContent=t('请先修正时长','Fix shot durations first','秒数を修正してください');
        action.textContent=camera.textContent=clock.textContent='';
        refs.replaceChildren();
      }
    }
    function preview(at) {
      seek(at);
      wrap.scrollIntoView?.({block:'center'});
    }
    return {refresh,pause,preview};
  }
  return {valid,validImage,picture,strip,hasImages,demo,picker,cardImage,player,printBoard};
})();
