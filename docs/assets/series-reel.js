// The same integer timeline drives still previews, shot sheets and both SRT exports.
function seriesReel(panel,{t,board,label,open,download,deliver}) {
  const el=studioNode,button=studioButton;
  const number=i=>String(i+1).padStart(2,'0');
  const root=el(panel,'div','','series-reel');
  root.hidden=true;
  const action=t('打包已汇入的交付资料','Package merged snapshots','反映済みの納品資料を保存');
  button(root,action,deliver,'series-deliver');
  const preview=el(root,'details','','series-preview-player');
  const title=el(preview,'summary');
  const hint=el(preview,'p');
  const links=el(preview,'div');
  const host=el(preview,'div');
  let player,plan;
  const pause=()=>player?.pause();
  const clips=clipReel({t,series:true,download,pauseStills:pause});
  root.append(clips.root);
  document.addEventListener('desk-leave',pause);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  window.addEventListener('pagehide',pause);
  preview.ontoggle=()=>{if (!preview.open) pause();};
  function layout(batch) {
    const b={shots:[],places:[],cast:[],profiles:[],placesImages:[],castImages:[]};
    const ranges=[],entries=[],parts=[];
    let ms=0;
    for (const item of batch) {
      const src=item.p.storyboard,ep=label(item.m.index);
      const offset=ms,places=b.places.length,cast=b.cast.length;
      const local=[];
      for (const k of ['places','cast']) {
        b[k].push(...src[k]);
        b[k+'Images'].push(...src[k].map((_,j)=>src[k+'Images']?.[j]));
      }
      b.profiles.push(...src.cast.map((_,j)=>src.profiles?.[j]));
      for (const [i,s] of src.shots.entries()) {
        const end=ms+Math.round(+s.seconds*10)*100;
        const copy={...s,place:places+s.place,cast:s.cast.map(id=>id+cast)};
        if (!i) delete copy.transition;
        b.shots.push(copy);
        ranges.push([ms/1000,end/1000]);
        local.push([(ms-offset)/1000,(end-offset)/1000]);
        entries.push({item,i,ep,code:ep+' · '+number(i),start:ms,end});
        ms=end;
      }
      parts.push({item,ep,offset,local});
    }
    return {b,ranges,entries,parts,ms};
  }
  function render(batch) {
    pause();
    plan=layout(batch);
    const {b,entries,ranges,ms,parts}=plan;
    host.replaceChildren();
    links.replaceChildren();
    root.hidden=false;
    title.textContent=t('全剧分镜预演','Series storyboard','全話プレビュー')+' · '+batch.length+'/'+batch[0].m.total+' · '+ms/1000+' s';
    hint.textContent=t('按集号连续预演已汇入的静帧、转场和字幕，无声音。缺集不占时长。打开镜头前请先汇入编辑。',
      'Silent stills, transitions and captions in episode order. Missing episodes add no time. Merge edits before opening a shot.',
      '反映済みの静止画、切り替えと字幕を話順に無音で再生します。未読込の話は飛ばします。編集を反映してから開いてください。');
    clips.bind(entries.map(({item,i,ep})=>({shot:item.p.storyboard.shots[i],details:()=>board.cutDetails(item.p.storyboard,i,item.p.data.negative),code:ep+'-'+number(i)})));
    player=boardImages.player(host,{t,board:b,series:true,active:0,beforePlay:clips.pause,
      number:i=>entries[i].code,person:i=>board.writing.person(b,i),
      select:index=>{
        pause();
        const {item,i}=entries[index];
        if (open(item.raw)) board.jumpToFinding(i,'shot-action');
      }});
    player.refresh(ranges,true);
    for (const part of parts) button(links,part.ep+' · '+part.item.m.title,()=>player.preview(part.offset/1000));
  }
  function archive(zip,batch,report) {
    const {b,entries,ranges,parts}=plan;
    if (parts.length!==batch.length || parts.some((part,i)=>part.item!==batch[i])) throw Error();
    const doc=document.implementation.createHTMLDocument(report.title);
    doc.documentElement.lang=document.documentElement.lang;
    const meta=doc.createElement('meta');
    meta.name='viewport';meta.content='width=device-width,initial-scale=1';doc.head.append(meta);
    el(doc.head,'style','body{max-width:56rem;margin:auto;padding:1.5rem;font:16px/1.6 system-ui;background:#10151e;color:#e9edf3;overflow-wrap:anywhere}a{color:#ffdc8d;margin-right:1em}article{border-top:1px solid #678;padding:1em 0}pre{white-space:pre-wrap}h2{margin-top:2em}img{width:42%;max-height:240px;object-fit:contain}');
    el(doc.body,'h1',report.title);
    el(doc.body,'p',report.detail);
    el(doc.body,'p',t('按已汇入的分集顺序连续计时。缺集不占时长，视频原件另存。','Merged episodes in order. Missing episodes add no time. Keep original videos separately.','反映済みの各話を順に計時します。未読込の話は除き、元の動画は別に保管します。'));
    const link=(parent,path,name)=>{el(parent,'a',name).href=path;};
    for (const path of ['progress.txt','delivery.txt','series-costs.txt','series-costs.csv','timeline.txt']) link(doc.body,path,path);
    const putImage=(path,value)=>{
      const encoded=value.startsWith('data:') ? value.split(',')[1] : window.SHORTFILM_STILLS[value];
      if (!encoded) throw Error();
      zip.add(path,Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
    };
    const srt=boardDirector.srt(b.shots,ranges);
    if (srt) {
      zip.add('subtitles.srt',srt);
      link(doc.body,'subtitles.srt',t('连续字幕','Combined subtitles','全話字幕'));
    }
    let n=0;
    const timeline=[report.title,report.detail];
    for (const {item,ep,offset,local} of parts) {
      const {p,m}=item,src=p.storyboard,dir='production/'+ep+'/';
      const format=board.writing.formats[src.format || 'standard'];
      const heading=ep+' · '+m.title+' · '+boardDirector.stamp(offset)+' · '+format;
      timeline.push(heading);
      el(doc.body,'h2',heading);
      link(doc.body,'episodes/'+ep+'.json',ep+'.json');
      const add=(path,value)=>{
        if (!value) return;
        zip.add(dir+path,value);
        link(doc.body,dir+path,path);
      };
      add('screenplay.txt',p.screenplay?.text);
      add('subtitles.srt',boardDirector.srt(src.shots,local));
      if (['veo','kling'].includes(src.format)) add('negative.txt',p.data.negative);
      const registry=[];
      for (const k of ['cast','places']) src[k].forEach((name,i)=>{
        const id=(k==='cast'?'P':'S')+number(i),pic=src[k+'Images']?.[i];
        const path='references/'+id+'.jpg';
        registry.push([id,k==='cast'?board.writing.person(src,i):name,pic && path].filter(Boolean).join(' · '));
        if (pic) putImage(dir+path,pic);
      });
      add('references.txt',registry.join('\n\n'));
      const prompts=[];
      for (const [i,s] of src.shots.entries()) {
        const {code,start,end}=entries[n];
        const range=boardDirector.stamp(start)+' – '+boardDirector.stamp(end);
        const ids=['S'+number(s.place),...s.cast.map(id=>'P'+number(id))].join(' ');
        const line=[code,s.source && '['+s.source.id+']',range,ids,s.action].filter(Boolean).join(' · ');
        const notes=boardDirector.describe(t,s,i,ranges[n++]);
        timeline.push([line,notes].filter(Boolean).join('\n'));
        const article=el(doc.body,'article');
        el(article,'h3',line);
        for (const [field,suffix] of [['firstFrame','start'],['lastFrame','end']]) if (s[field]) {
          const path=dir+'frames/'+number(i)+'-'+suffix+'.jpg';
          putImage(path,s[field]);
          const img=el(article,'img');
          img.alt=code+' '+suffix;img.setAttribute('src',path);
        }
        const text=board.prompt(i,src);
        prompts.push(text);
        const path=dir+'shots/'+number(i)+'.txt';
        zip.add(path,text);
        link(article,path,number(i)+'.txt');
        el(article,'pre',text);
        if (notes) el(article,'p',notes);
      }
      add('prompts.txt',prompts.join('\n\n'));
    }
    zip.add('timeline.txt',timeline.join('\n\n'));
    zip.add('index.html','<!doctype html>\n'+doc.documentElement.outerHTML);
  }
  return {render,archive};
}
