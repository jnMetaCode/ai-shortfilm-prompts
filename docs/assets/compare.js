// Some static hosts return 200 for WebM byte ranges. Chromium then clamps
// every seek to zero. Buffer only our short bundled demos, never user files.
function loadDemoSource(src, attach) {
  if (!/^https?:$/.test(location.protocol) || !window.fetch || !URL.createObjectURL) {
    attach(src);
    return;
  }
  fetch(src, {mode:'same-origin'}).then(response => {
    if (!response.ok) throw Error('Demo unavailable');
    return response.blob();
  }).then(blob => {
    if (!blob.size || !blob.type.startsWith('video/')) throw Error('Invalid demo');
    return URL.createObjectURL(blob);
  }).then(attach, () => attach(src));
}

// Match equal lines in order. Cap the table so a large pasted script cannot freeze the editor.
function compareLines(before, after) {
  const a = before ? before.split('\n') : [], b = after ? after.split('\n') : [];
  const rows = [];
  if ((a.length + 1) * (b.length + 1) > 200000 || a.length + b.length > 1500) {
    return before === after ? [['same',before]] : [['minus',before],['plus',after]];
  }
  const matches = Array.from({length:a.length+1}, () => new Uint16Array(b.length+1));
  for (let i=a.length-1;i>=0;i--) {
    for (let j=b.length-1;j>=0;j--) {
      matches[i][j] = a[i] === b[j] ? 1 + matches[i+1][j+1] : Math.max(matches[i+1][j],matches[i][j+1]);
    }
  }
  let i=0, j=0;
  while (i<a.length || j<b.length) {
    if (i<a.length && a[i] === b[j]) { rows.push(['same',a[i++]]); j++; }
    else if (j===b.length || (i<a.length && matches[i+1][j] >= matches[i][j+1])) rows.push(['minus',a[i++]]);
    else rows.push(['plus',b[j++]]);
  }
  return rows;
}

// Synchronous transport uses equal elapsed seconds, stopping at the shorter take.
// The scrubber can also align relative positions for films of different lengths.
function pairTransport(parent, videos, t) {
  const el = studioNode;
  const tools = el(parent,'div');
  tools.className = 'studio-tools transport';
  const ready = () => videos.every(v => v.readyState && Number.isFinite(v.duration) && v.duration > 0 && !v.error);
  // Limit transport to the time range shared by A and B after aligning a cut.
  let offset=0;
  const shift=()=>mode.value==='offset'?offset:0;
  const first=()=>Math.max(0,-shift());
  const length=()=>Math.min(videos[0].duration,videos[1].duration-shift());
  let playing = false;
  const stop = () => {
    if (!playing) return;
    playing = false;
    videos.forEach(v => v.pause());
  };
  const play = studioButton(tools,t('同步播放','Play together','同時再生'), async () => {
    stop();
    if (!ready()) return;
    if (mode.value!=='offset') mode.value='time';
    const start = videos[0].currentTime >= length() - 0.03 ? first() : Math.max(first(),videos[0].currentTime);
    playing = true;
    try {
      videos.forEach((video,i)=>{ video.currentTime=start+i*shift(); video.muted=true; });
      await Promise.all(videos.map(v => v.play()));
    } catch {
      stop();
      status.textContent = t('无法同步播放，请使用单独的播放键。','Use individual playback controls.','個別に再生してください。');
    }
  });
  const pause = studioButton(tools,t('暂停','Pause','一時停止'), () => {
    playing=false;
    videos.forEach(v=>v.pause());
  });
  const mode = el(tools,'select');
  mode.setAttribute('aria-label',t('拖动方式','Seek mode','シーク方法'));
  el(mode,'option',t('按相同秒数','Same second','同じ秒数')).value='time';
  el(mode,'option',t('按相同比例','Same percentage','同じ進捗率')).value='ratio';
  if (parent.id==='versions') el(mode,'option',t('锁定当前时差','Lock current offset','現在の時差を固定')).value='offset';
  const slider = el(tools,'input');
  slider.type='range';
  slider.max=1000;
  slider.value=0;
  slider.setAttribute('aria-label',t('对照位置','Compare position','比較位置'));
  const status = el(tools,'span');
  const fps=el(tools,'select');
  fps.setAttribute('aria-label',t('步进帧率','Step rate','コマ送りのフレームレート'));
  for (const rate of [24,25,30,50,60,23.976,29.97,59.94]) fps.add(new Option(rate+' fps',String(rate)));
  const step=direction=>{
    if (!ready()) return;
    playing=false;
    for (const v of videos) v.pause();
    const ratio=mode.value==='ratio';
    const span=ratio?videos[0].duration:length();
    const at=Math.max(first(),Math.min(span,Math.min(span,videos[0].currentTime)+direction/Number(fps.value)));
    videos.forEach((v,i)=>{v.currentTime=ratio?at/span*v.duration:at+i*shift();});
    refresh();
  };
  const back=studioButton(tools,t('← 上一帧','← Previous frame','← 前のコマ'),()=>step(-1),'pair-previous');
  const forward=studioButton(tools,t('下一帧 →','Next frame →','次のコマ →'),()=>step(1),'pair-next');
  const help=el(tools,'small',t('按所选帧率步进。比例模式以 A 为准。变帧率视频请核对时间码。',
    'Steps use the selected rate and clip A in percentage mode. Check timecodes for variable frame rates.',
    '選択したフレームレートで移動します。割合モードはAが基準です。可変フレームレートでは時刻も確認してください。'));
  help.className='step-help';
  const preset = parent.id === 'store-controls' && studioButton(tools,
    t('对齐结尾 · 85%','Compare at 85%','85%で比較'), () => {
      mode.value='ratio';
      slider.value=850;
      slider.oninput();
    });
  function refresh() {
    if (preset) preset.disabled = !ready();
    fps.disabled = back.disabled = forward.disabled = play.disabled = pause.disabled = slider.disabled = mode.disabled = !ready();
    status.textContent = ready() ? videos.map((v,i) => (i?'B ':'A ')+v.currentTime.toFixed(3)+' / '+v.duration.toFixed(3)+' s').join('　') :
      t('载入两段可播放的视频后启用同步。','Load two playable clips to sync.','両方の映像を読み込むと同期できます。');
    if (ready()) {
      const span=(mode.value==='ratio'?videos[0].duration:length())-first();
      slider.value=span>0 ? 1000*(videos[0].currentTime-first())/span : 0;
      if (mode.value==='offset') status.textContent+=' · B − A = '+shift().toFixed(3)+' s';
      if (mode.value==='ratio') status.textContent += ' · '+Math.round(slider.value/10)+'%';
    }
    slider.setAttribute('aria-valuetext',status.textContent);
  }
  slider.oninput = () => {
    if (!ready()) return;
    const fraction = slider.value / 1000;
    playing=false;
    videos.forEach((v,i)=>{
      v.pause();
      v.currentTime=mode.value==='ratio'?fraction*v.duration:first()+fraction*(length()-first())+i*shift();
    });
    refresh();
  };
  function unlock() {
    if (mode.value==='offset') mode.value='time';
    offset=0;
  }
  mode.onchange=()=>{
    stop();
    if (mode.value==='offset' && ready()) {
      videos.forEach(v=>v.pause());
      offset=videos[1].currentTime-videos[0].currentTime;
      if (length()<=first()) unlock();
    } else unlock();
    refresh();
  };
  for (const v of videos) {
    for (const event of ['loadedmetadata','durationchange','emptied','error']) v.addEventListener(event,refresh);
    v.addEventListener('ended',stop);
    v.addEventListener('pause',()=>{if (playing && v.paused) stop();});
    v.addEventListener('timeupdate',() => {
      if (playing && ready() && v===videos[0]) {
        if (v.currentTime >= length()) stop();
        else if (Math.abs(v.currentTime+shift()-videos[1].currentTime) > 0.18) videos[1].currentTime = Math.max(0,v.currentTime+shift());
      }
      refresh();
    });
  }
  refresh();
  return {stop,refresh,unlock};
}

function attachComparison({t, name, output, board, review, changed, download, genre, fits}) {
  const el=studioNode, button=studioButton, field=studioField;
  const panel=document.getElementById('versions');
  const heading=t('提示词与成片对比','Compare prompts & clips','プロンプト・映像比較');
  el(panel,'summary',heading);
  el(panel,'p',t('把修改前后两版分别放入 A 和 B。文字会随项目保存，视频仅在本页播放。默认按相同秒数播放。两版剪辑起点不同时，先分别定位，再选「锁定当前时差」同步播放或步进。',
    'Capture A before editing and B afterwards. Text stays with the draft. Clips stay in this tab. Sync uses elapsed seconds. For different cuts, seek each clip and select Lock current offset before playing or stepping.',
    '変更前をA、変更後をBに記録します。保存するのは文章のみです。通常は同じ秒数で同期します。編集位置が異なる場合はそれぞれの時刻に合わせ、「現在の時差を固定」で再生・コマ送りできます。'));
  const columns = el(panel,'div');
  columns.className='version-pair';
  const labels = {
    model:t('模型与设置','Model and settings','モデルと設定'),
    prompt:t('提示词','Prompt','入力文'),
    negative:t('负面提示词','Negative prompt','ネガティブプロンプト'),
    cost:t('实际费用与单位（选填）','Actual cost and unit (optional)','実費と単位（任意）'),
    result:t('结果与取舍','Outcome and decision','結果と判断')
  };
  const sides = ['A','B'].map(letter => {
    const side = el(columns,'div');
    side.className = 'version';
    el(side,'h3',letter+'　'+(letter==='A'?t('修改前','Before','変更前'):t('修改后','After','変更後')));
    const id = 'version-'+letter+'-';
    const tools = el(side,'div');
    tools.className = 'studio-tools';
    const fields = {};
    function capture([text,negative=''],model) {
      if (!text) return;
      if ((fields.prompt.value || fields.negative.value) &&
          !confirm(t('替换这一版提示词和负面词？','Replace the prompt and negative prompt?', '入力文とネガティブプロンプトを置き換えますか？'))) return;
      setTimes();
      fields.prompt.value=text;
      fields.negative.value=negative;
      if (model !== undefined) fields.model.value=model;
      render();
      changed();
    }
    button(tools,t('从编辑器取用','From editor','本文を使用'),()=>capture(output()),id+'capture');
    button(tools,t('从当前镜头取用','From shot','選択カット'),()=>{
      if (!board.prompt()) return alert(t('请先建立故事板。','Create a storyboard first.','先に絵コンテを作成してください。'));
      capture([board.prompt(),board.negative()],board.read().format ? board.format() : undefined);
    },id+'shot');
    button(tools,t('从试片记录取用','From review','試写メモ'),()=>{
      const data=review.read();
      if (!data?.original) return alert(t('请先填写试片原文。','Record a prompt in Take review first.','試写メモに入力文を記録してください。'));
      capture([data.original,data.negative],data.model);
    },id+'review');
    for (const [key,label] of Object.entries(labels)) {
      fields[key]=field(side,label,'',()=>render(),id+key,key==='prompt'?6:2);
    }
    const file = field(side,t('本地视频','Local clip','動画を選択'),'',()=>{},id+'file');
    file.type='file';
    file.accept='video/*';
    const player = el(side,'video','',id+'video');
    player.setAttribute('aria-label',letter);
    player.controls = player.muted = player.playsInline = true;
    player.hidden = true;
    let url;
    function release(clear = true) {
      if (url) {
        transport.stop();
        transport.unlock();
        player.pause();
        player.removeAttribute('src');
        player.load();
        URL.revokeObjectURL(url);
        url = null;
      }
      if (clear) file.value='';
      player.hidden = close.hidden = true;
      error.textContent='';
    }
    const close = button(side,t('关闭视频','Remove clip','動画を閉じる'),()=>release());
    close.hidden = true;
    const error = el(side,'p');
    file.onchange=()=>{
      const clip=file.files[0];
      if (!clip) return;
      release(false);
      url=URL.createObjectURL(clip);
      player.src=url;
      player.hidden=close.hidden=false;
    };
    player.onerror=()=>{
      if (!url) return;
      release();
      error.textContent=t('无法播放这个文件。','Unsupported clip.','再生できないファイルです。');
    };
    const pins=el(side,'div','',id+'markers');
    pins.className='studio-tools';
    let times;
    function setTimes(values) {
      times=values?.length ? values : undefined;
      pins.replaceChildren();
      pins.hidden=!times;
      for (const at of times || []) button(pins,'▶ '+at.toFixed(3)+' s',()=>{
        if (!url || !player.readyState || !Number.isFinite(player.duration) || player.error) {
          error.textContent=t('请载入对应版本的原视频。','Load the matching original clip.','該当版の元動画を開いてください。');
          return;
        }
        if (at>Math.round(player.duration*1000)/1000) {
          error.textContent=t('时间点超出片长，请核对视频。','Marker outside the clip. Check the file.','動画の範囲外です。ファイルを確認してください。');
          return;
        }
        transport.stop();
        transport.unlock();
        for (const s of sides) if (!s.player.hidden) s.player.pause();
        player.currentTime=Math.min(at,player.duration);
        error.textContent='';
        transport.refresh();
      });
    }
    return {player,release,fields,setTimes,get times(){return times;}};
  });
  const transport=pairTransport(panel,sides.map(side=>side.player),t);
  const info=el(panel,'p');
  const costs=el(panel,'p','','version-costs');
  function costDifference(pair) {
    if (!pair?.some(v=>v.cost?.trim())) return '';
    const [a,b]=pair.map(v=>productionLog.parse(v.cost || ''));
    if (![a,b].every(m=>['zero','ok'].includes(m.status)))
      return t('费用缺失或格式不明，暂不计算差额。','Missing or unclear cost. No difference calculated.','費用が未入力または書式不明のため差額を計算できません。');
    if (a.unit && b.unit && a.unit!==b.unit)
      return t('费用单位不同，请分别核对。','Different units. Check costs separately.','単位が異なるため個別に確認してください。');
    const delta=(b.amount || 0n)-(a.amount || 0n);
    return t('费用差额','Cost difference','費用差額')+' · B − A = '+(delta<0n?'−':delta>0n?'+':'')+
      productionLog.decimal(delta<0n?-delta:delta)+(a.unit||b.unit?' '+(a.unit||b.unit):'');
  }
  const diff=el(panel,'div','','version-diff');
  const read = () => {
    const values = sides.map(s => ({...Object.fromEntries(Object.entries(s.fields)
      .filter(([k,f])=>k!=='cost' || f.value).map(([k,f]) => [k,f.value])),...(s.times?{times:s.times}:{})}));
    return values.some(v => Object.keys(labels).some(k=>v[k])) ? values : undefined;
  };
  const valid = data => data===undefined || (Array.isArray(data) && data.length===2 &&
    data.every(v => v && (v.times===undefined || (Array.isArray(v.times) && v.times.length<=100 &&
      v.times.every(at=>Number.isFinite(at) && at>=0))) && Object.keys(labels).every(k=>typeof v[k]==='string' || (k==='cost' && v[k]===undefined))));
  function render() {
    diff.replaceChildren();
    const pair=read();
    costs.textContent=costDifference(pair);
    costs.hidden=!costs.textContent;
    document.getElementById('version-export').disabled = !pair;
    if (!pair) {info.textContent='';return;}
    for (const [k,label] of Object.entries(labels)) {
      if ((pair[0][k]||'')===(pair[1][k]||'')) continue;
      el(diff,'strong',label);
      for (const [type,text] of compareLines(pair[0][k],pair[1][k])) {
        const line=el(diff,'div',({plus:'+ ',minus:'− ',same:'  '})[type]+text);
        line.className=type;
      }
    }
    info.textContent=diff.childElementCount ? t('− A 中移除的行　+ B 中新增的行','− Removed from A　+ Added in B','− Aから削除　+ Bに追加') :
      t('两版文字相同','Text matches','文章は同じです');
  }
  function reportText() {
    const text=read().map((v,i)=>[i?'B':'A',...Object.keys(labels).map(k=>labels[k]+'\n'+(v[k]||''))].join('\n\n'));
    if (costs.textContent) text.push(costs.textContent);
    return text.concat([...diff.children].map(n=>n.textContent).join('\n')).join('\n\n');
  }
  button(panel,t('导出对照报告','Export comparison','比較結果を出力'),()=>{
    if (read()) download(name()+'-AB',reportText(), 'txt','text/plain;charset=utf-8');
  },'version-export');
  // Study links seed the initial session once. Opening a project always wins.
  let initialStudy=window.shortfilmEntry.get('study');
  function load(data,{keepMedia=false}={}) {
    const study=window.FILM_STUDIES?.[initialStudy];
    initialStudy=null;
    if (!data && study?.genre===genre()) {
      const item=study.versions[document.documentElement.lang];
      data=[
        {prompt:study.original,result:item.origin+'\n'+item.result},
        {prompt:item.revision,result:t('单镜改稿，尚未生成','Single-shot revision, unrendered','1カットの改稿、未生成')+' · '+item.lesson}
      ];
    }
    sides.forEach((s,i)=>{
      if (!keepMedia) s.release();
      s.setTimes(data?.[i]?.times);
      for (const [key,f] of Object.entries(s.fields)) f.value=data?.[i][key] || '';
    });
    render();
    transport.refresh();
  }
  panel.ontoggle=()=>{ if (!panel.open) for (const s of sides) if (!s.player.hidden) s.player.pause(); };
  panel.hidden=false;
  panel.open=location.hash==='#versions';
  function insert(letter,take) {
    if (letter==='pair') {
      const pair=take.map(v=>({...Object.fromEntries(Object.keys(labels).map(k=>[k,v[k] || ''])),
        ...(v.times?.length?{times:v.times}:{})}));
      if (!fits(pair)) {
        alert(t('对比副本将超过 1 MB，原对比保留。','Over 1 MB. Existing comparison kept.','1 MBを超えるため元の比較を残しました。'));
        return false;
      }
      if ((read() || sides.some(s=>!s.player.hidden)) && !confirm(t('替换 A/B 两栏并关闭已选视频？','Replace both sides and detach their clips?','A/B両方を置換し動画を外しますか？'))) return false;
      load(pair);
      changed();
      return true;
    }
    const side=sides[letter==='A'?0:1];
    if ((Object.values(side.fields).some(f=>f.value) || !side.player.hidden) &&
        !confirm(t('替换该栏全部文字并卸下本地视频？','Replace all fields and detach the clip?', 'この列の全項目を置換し、動画を外しますか？')+' '+letter)) return false;
    side.release();
    side.setTimes(take.markers?.map(n=>n.at));
    for (const [key,node] of Object.entries(side.fields)) node.value=take[key];
    render();
    changed();
    return true;
  }
  return {read,valid,load,insert,error:heading,reportText};
}
