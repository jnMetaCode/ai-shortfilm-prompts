// Small offline ZIP writer for a fixed set of paths. Store bytes verbatim (method 0).
function projectZip(limit=64*1024*1024) {
  const encoder = new TextEncoder();
  const files=[], directory=[];
  const now=new Date();
  const date=((now.getFullYear()-1980)<<9) | ((now.getMonth()+1)<<5) | now.getDate();
  const time=(now.getHours()<<11) | (now.getMinutes()<<5) | (now.getSeconds()>>1);
  let offset=0, centralSize=0;
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for (let i=0;i<8;i++) n=(n>>>1) ^ (n&1 ? 0xedb88320 : 0);
    return n;
  });
  function record(length, signature) {
    const view=new DataView(new ArrayBuffer(length));
    view.setUint32(0,signature,true);
    return view;
  }
  function add(path,content,executable=false) {
    const name=encoder.encode(path);
    const data=typeof content==='string' ? encoder.encode(content) : content;
    if (directory.length>=2*65535 || offset+centralSize+data.length+2*name.length+98>limit) throw new RangeError('archive size');
    let crc=0xffffffff;
    for (const byte of data) crc=crcTable[(crc^byte)&255]^(crc>>>8);
    const local=record(30,0x04034b50);
    local.setUint16(4,20,true);
    local.setUint16(6,0x800,true); // UTF-8
    local.setUint16(10,time,true);
    local.setUint16(12,date,true);
    local.setUint32(14,crc^0xffffffff,true);
    local.setUint32(18,data.length,true);
    local.setUint32(22,data.length,true);
    local.setUint16(26,name.length,true);
    const central=record(46,0x02014b50);
    central.setUint16(4,executable ? 0x0314 : 20,true);
    if (executable) central.setUint32(38,0o100755*65536,true);
    new Uint8Array(central.buffer,6,26).set(new Uint8Array(local.buffer,4));
    central.setUint32(42,offset,true);
    files.push(local.buffer,name,data);
    directory.push(central.buffer,name);
    offset+=30+name.length+data.length;
    centralSize+=46+name.length;
  }
  function finish() {
    const end=record(22,0x06054b50);
    end.setUint16(8,directory.length/2,true);
    end.setUint16(10,directory.length/2,true);
    end.setUint32(12,centralSize,true);
    end.setUint32(16,offset,true);
    return new Blob([...files,...directory,end.buffer],{type:'application/zip'});
  }
  return {add,finish};
}

// Names inside the archive come only from constants and indices. All project prose is text.
function exportProjectArchive({t,project,output,board,review,versions,screenplay}) {
  const zip=projectZip();
  const [prompt,negative]=output();
  const b=board.read();
  const doc=document.implementation.createHTMLDocument(project.name);
  doc.documentElement.lang=document.documentElement.lang;
  doc.head.prepend(doc.createElement('meta'));
  doc.head.firstChild.setAttribute('charset','utf-8');
  const viewport=doc.createElement('meta');
  viewport.name='viewport';
  viewport.content='width=device-width,initial-scale=1';
  doc.head.append(viewport);
  function el(parent,tag,text='') {
    const node=doc.createElement(tag);
    node.textContent=text;
    parent.append(node);
    return node;
  }
  el(doc.head,'style',
    'body{max-width:960px;margin:auto;padding:3vw;font:16px/1.55 system-ui;color:#202630;overflow-wrap:anywhere}'+
    'article{border-top:1px solid #bbb;break-inside:avoid}a{display:inline-block;margin:5px 16px 5px 0;color:#24538b}'+
    'pre{white-space:pre-wrap;font:inherit}img{max-width:100%;height:auto;max-height:220px}'+
    'figure{display:inline-block;margin:0 12px 10px 0;max-width:44%;vertical-align:top}figcaption{font-size:.87em}');
  const body=doc.body;
  el(body,'h1',project.name);
  el(body,'p',t('用同语言编辑器导入 project.json 继续编辑。图片为缩略图，视频请另行保存。',
    'Import project.json in the same language to resume. Images are thumbnails. Keep video files separately.',
    '同じ言語の編集画面で project.json を読み込むと再編集できます。画像は縮小版です。動画は別に保管してください。'));
  const files=el(body,'nav');
  function addText(path,text,parent=files) {
    zip.add(path,text);
    el(parent,'a',path).href=path;
  }
  function image(parent,path,src,label) {
    if (!src) return;
    const encoded=src.startsWith('data:') ? src.split(',')[1] : window.SHORTFILM_STILLS[src];
    if (!encoded) throw Error('missing still');
    zip.add(path,Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
    const figure=el(parent,'figure');
    const link=el(figure,'a');
    link.href=path;
    const img=el(link,'img');
    img.alt=label;
    img.setAttribute('src',path);
    el(figure,'figcaption',label);
  }
  addText('project.json',project.raw);
  if (screenplay.read()?.text) addText('screenplay.txt',screenplay.read().text);
  if (b) {
    el(body,'p',t('prompt.txt 汇总当前分镜，逐镜文件见 shots/。template.txt 是独立的模板原稿。',
      'prompt.txt collects the board prompts. Individual shots are in shots/. template.txt is a separate source draft.',
      'prompt.txt は絵コンテ全体、shots/ はカット別です。template.txt は別のテンプレート原文です。'));
    addText('template.txt',prompt);
  }
  addText('prompt.txt',b ? board.prompts() : prompt);
  if (negative) addText('negative.txt',negative);
  if (review.read()) addText('review.txt',review.reportText());
  if (versions.read()) addText('comparison.txt',versions.reportText());
  if (b) {
    const number=i=>String(i+1).padStart(2,'0');
    const times=board.ranges();
    addText('storyboard.txt',board.shotList());
    const jobs=board.jobs.report(),queue=board.jobs.report(true);
    if (jobs) addText('jobs.txt',jobs);
    if (queue) addText('queue.txt',queue);
    const outcomes=board.lessonReport();
    if (outcomes) {
      addText('lesson-results.txt',outcomes);
      const section=el(body,'details');
      el(section,'summary',t('经验效果追踪','Lesson outcomes','ノウハウの効果'));
      el(section,'pre',outcomes);
    }
    const records=board.ledger.records();
    const quality=board.quality.build(b,records);
    if (quality) {
      addText('quality.txt',quality.report);
      const section=el(body,'details');
      el(section,'summary',board.quality.title);
      el(section,'pre',quality.report);
    }
    if (records.length) {
      const totals=board.ledger.report(records),failures=board.ledger.lessons(records);
      addText('costs.txt',totals);
      addText('costs.csv',board.ledger.csv(records));
      if (failures) addText('failures.txt',failures);
      const costs=el(body,'details');
      el(costs,'summary',t('费用与失败复盘','Costs and failures','費用と失敗の振り返り'));
      el(costs,'pre',totals);
    }
    const takes=b.shots.map((s,i)=>s.takes?.length ? number(i)+' · '+board.takeReport(i) : '').filter(Boolean);
    if (takes.length) {
      addText('takes.txt',takes.join('\n\n'));
      const {rows,selectedText,reworkText}=board.delivery();
      // A clip's local clock can be mapped only to the unchanged planned cut.
      const markers=rows.flatMap(({i,pick,stale})=>{
        if (!pick?.markers) return [];
        const [start,end]=times[i].map(s=>Math.round(s*1000));
        return [...pick.markers].sort((a,b)=>a.at-b.at).map(n=>{
          const ms=Math.round(n.at*1000);
          const position=pick.study ? t('练习原片','Source exercise clip','練習用の元映像') :
            stale || !pick.edit || start+ms>=end ? t('需复核时间','Check timing','時刻要確認') :
            t('计划时间','Planned cut','予定時刻')+' '+boardDirector.stamp(start+ms);
          return [number(i)+' · V'+pick.id+' · '+n.at.toFixed(3)+' s · '+position,n.result,n.revision && '→ '+n.revision].filter(Boolean).join('\n');
        });
      });
      if (markers.length) addText('markers.txt',[t('选用版本原始标记 · 计划时间按原速、未裁切估算',
        'Selected take markers · Planned times assume untrimmed clips at normal speed',
        '採用版の元メモ · 予定時刻は等速・トリミングなしで算出'),...markers].join('\n\n'));
      const selected=selectedText(),rework=reworkText();
      if (selected) addText('selected.txt',selected);
      if (rework) addText('rework.txt',rework);
      const heading=t('选用版本验收','Selected take inspection','採用版の確認')+' · '+rows.filter(r=>r.passed).length+' / '+rows.length;
      const lines=rows.map((r,i)=>number(i)+' · '+r.text).join('\n');
      addText('inspection.txt',heading+'\n\n'+lines);
      el(body,'h2',heading);
      el(body,'pre',lines);
    }
    const subtitles=board.subtitles();
    if (subtitles) addText('subtitles.srt',subtitles);
    addText('checks.txt',board.report());
    const registry=[];
    el(body,'h2',t('人物与场景','Cast and locations','人物と場所'));
    for (const [prefix,items,images] of [['P',b.cast,b.castImages],['S',b.places,b.placesImages]]) {
      items.forEach((name,i)=>{
        const id=prefix+number(i);
        const text=id+' · '+(prefix==='P'?board.person(i):name);
        registry.push(text);
        el(body,'pre',text);
        image(body,'references/'+id+'.jpg',images?.[i],id);
      });
    }
    addText('references.txt',registry.join('\n\n'));
    el(body,'h2',board.format()+' · '+times.at(-1)[1]+' s');
    if (board.negative()) addText('shots/negative.txt',board.negative());
    b.shots.forEach((s,i)=>{
      const row=el(body,'article');
      const ids=['S'+number(s.place),...s.cast.map(id=>'P'+number(id))];
      const cut=s.jump && i ? ' · '+t('转场','Transition','場面転換') : '';
      el(row,'h3',number(i)+(s.source?' ['+s.source.id+']':'')+'　'+times[i].join('–')+' s　'+ids.join(' · ')+cut);
      const text=board.prompt(i);
      addText('shots/'+number(i)+'.txt',text,row);
      const frames=el(row,'div');
      image(frames,'frames/'+number(i)+'-start.jpg',s.firstFrame,t('首帧','Opening','開始'));
      image(frames,'frames/'+number(i)+'-end.jpg',s.lastFrame,t('尾帧','Closing','終了'));
      el(row,'pre',text);
      if (s.reviewMemo) el(row,'pre',t('本镜复核清单','Shot checklist','カットの確認メモ')+'\n'+s.reviewMemo);
      if (s.takes?.length) {
        const records=el(row,'details');
        el(records,'summary',t('试片版本','Takes','試写')+' · '+s.takes.length);
        el(records,'pre',board.takeReport(i));
      }
      const notes=boardDirector.describe(t,s,i,times[i]);
      if (notes) el(row,'pre',notes);
    });
  }
  zip.add('index.html','<!doctype html>\n'+doc.documentElement.outerHTML);
  return zip.finish();
}
