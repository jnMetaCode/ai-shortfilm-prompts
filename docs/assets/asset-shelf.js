// The shelf is separate from projects. Entries are copied in both directions.
function createAssetShelf({t,download,use,conflict,read}) {
  const el=studioNode,button=studioButton;
  const key='shortfilm-assets:1', limit=1024*1024;
  const root=document.createElement('details');
  root.id='asset-shelf';
  const title=el(root,'summary');
  el(root,'p',t('从人物或场景下方收藏。取用时复制到当前镜头，之后修改不会影响原项目。素材库单独保存在浏览器里。',
    'Save a subject or location below. Reuse copies it to the active shot. Edits stay in this project. The library is stored separately in this browser.',
    '人物や場所の欄から登録します。使用すると選択カットにコピーされ、元のプロジェクトには影響しません。素材集はブラウザに別途保存します。'));
  el(root,'p',t('展开「更多参考图」为同一条目添加视角、服装或场景版本。先填名称，再选图。项目带入当前使用的图，完整图库请单独导出。',
    'Open Additional views, enter a name, then pick an image for another angle, outfit or setting. Projects keep the chosen image. Export the full library separately.',
    '「追加の参考画像」で名前を入力し、別の角度・衣装・場所の画像を選びます。作品には選択した画像が入ります。全画像は素材集から保存してください。'));
  const tools=el(root,'div');
  tools.className='studio-tools';
  const status=el(root,'p','','asset-status');
  status.setAttribute('role','status');
  const search=el(el(root,'label',t('查找名称、外貌、服装或道具','Search name, appearance, clothing or props','名前・外見・衣装・小道具で検索')),'input','','asset-search');
  search.type='search';
  const category=el(tools,'select','','asset-kind');
  category.setAttribute('aria-label',t('素材类别','Asset type','素材区分'));
  category.add(new Option(t('全部素材','All assets','全素材'),''));
  category.add(new Option(t('人物与服装','Cast and outfits','人物と衣装'),'cast'));
  category.add(new Option(t('场景','Locations','場所'),'places'));
  category.onchange=render;
  const preview=el(root,'div','','asset-conflict');
  function reset() {
    preview.hidden=true;
    preview.replaceChildren();
  }
  const list=el(root,'div','','asset-items');
  const empty=el(root,'p',t('没有符合条件的素材。','No matches.','該当する素材がありません。'),'asset-empty');
  search.oninput=()=>{reset();render();};
  const invalid=t('素材格式错误或超过 1 MB。','Invalid library or over 1 MB.','形式が不正、または1 MBを超えています。');
  const volatile=t('仅在本页保留，请导出素材库备份。','Session only. Export your library now.','このページのみで保持しています。素材集を書き出してください。');
  let entries=[],stored=null,persistent=true;
  const pack=items=>JSON.stringify({type:'shortfilm-assets',version:1,items});
  function clean(item) {
    if (!item || !['cast','places'].includes(item.kind) || typeof item.name!=='string' ||
        !item.name.trim() || /[\r\n]/.test(item.name) || (item.image!=null && !boardImages.validImage(item.image))) throw Error(invalid);
    const entry={kind:item.kind,name:item.name.trim(),image:item.image ?? null};
    if (entry.kind==='cast' && item.profile!=null) {
      const {appearance,wardrobe,props}=item.profile;
      if (![appearance,wardrobe,props].every(v=>typeof v==='string')) throw Error(invalid);
      entry.profile={appearance,wardrobe,props};
    }
    if (item.views!==undefined) {
      if (!Array.isArray(item.views)) throw Error(invalid);
      const seen=new Set();
      entry.views=item.views.map(v=>{
        if (!v || typeof v.label!=='string' || !v.label.trim() || v.label.length>60 ||
            /[\r\n]/.test(v.label) || !boardImages.validImage(v.image) ||
            (v.wardrobe!==undefined && (entry.kind!=='cast' || typeof v.wardrobe!=='string' ||
             v.wardrobe.length>240 || /[\r\n]/.test(v.wardrobe)))) throw Error(invalid);
        const label=v.label.trim(),key=label.toLowerCase();
        if (seen.has(key)) throw Error(invalid);
        seen.add(key);
        return {label,image:v.image,...(v.wardrobe?.trim()?{wardrobe:v.wardrobe.trim()}:{})};
      });
    }
    return entry;
  }
  const matches=(a,b)=>a.kind===b.kind && a.name===b.name;
  function unpack(raw) {
    if (new Blob([raw]).size>limit) throw Error(invalid);
    const data=JSON.parse(raw);
    if (data.type!=='shortfilm-assets' || data.version!==1 || !Array.isArray(data.items) || data.items.length>128) throw Error(invalid);
    return data.items.map(clean);
  }
  const file=el(tools,'input','','asset-file');
  file.type='file';
  file.accept='.json,application/json';
  file.hidden=true;
  button(tools,t('导入素材库','Import library','素材集を読み込む'),()=>file.click(),'asset-import');
  const backup=button(tools,t('导出素材库','Export library','素材集を書き出す'),()=>{
    download('shortfilm-assets',pack(entries),'json','application/json');
  },'asset-export');
  function choose(entry,scope,alias,expected) {
    status.textContent='';
    const item=clean(entry);
    const current=conflict(item);
    if (current && (!scope || JSON.stringify(current)!==expected)) {
      reset();
      preview.hidden=false;
      el(preview,'strong',item.name+' · '+t('同名资料有差异','Different data for this name','同名の設定に差があります'));
      el(preview,'p',t('关联镜号','Linked shots','関連カット')+' · '+(current.shots.join(' / ') || '—'));
      const columns=el(preview,'div');
      columns.className='shot-fields';
      for (const [v,label] of [[current,t('项目中的资料','In project','プロジェクト')],[item,t('素材库中的资料','From library','素材集')]]) {
        const side=el(columns,'div');
        el(side,'strong',label);
        if (v.image) boardImages.picture(side,v.image,label);
        else el(side,'p',t('无参考图','No image','参考画像なし'));
        if (item.kind==='cast') el(side,'p',Object.values(v.profile || {}).filter(Boolean).join(' · ') || t('无档案','No profile','設定なし'));
      }
      const name=el(el(preview,'label',t('仅本镜使用时，给副本取一个会写入提示词的新名称','For this shot only, name the copy as it should appear in prompts','このカットだけに使う場合は入力文に表示する別名を指定')),'input','','asset-alias');
      const buttons=el(preview,'div');
      buttons.className='studio-tools';
      const key=JSON.stringify(current);
      button(buttons,t('仅本镜用副本','Use copy in this shot','このカットに別名で使用'),()=>choose(entry,'copy',name.value.trim(),key),'asset-copy');
      button(buttons,t('更新同名档案并用于本镜','Update all linked shots and use here','同名の設定を更新してこのカットに使用'),()=>choose(entry,'all',null,key),'asset-update');
      button(buttons,t('取消','Cancel','キャンセル'),reset,'asset-cancel');
      name.focus({preventScroll:true});
      preview.scrollIntoView?.({block:'nearest'});
      return;
    }
    try {
      if (use(item,scope,alias)) {
        reset();
        status.textContent=t('已复制到当前镜头','Copied to shot','カットにコピーしました')+' · '+(alias || item.name);
      }
    } catch (error) { status.textContent=error.message; }
  }
  function gallery(row,entry,i) {
    const cast=entry.kind==='cast',views=entry.views || [];
    const box=el(row,'details','','asset-views-'+i);
    box.className='asset-views';
    el(box,'summary',t('更多参考图','Additional views','追加の参考画像')+' · '+views.length);
    const update=next=>{
      const replacement={...entry,views:next};
      if (!next.length) delete replacement.views;
      const copy=entries.slice();
      copy[i]=replacement;
      if (save(copy,t('参考图已更新','Views updated','参考画像を更新'))) {
        const again=document.getElementById('asset-views-'+i);
        if (again) {again.open=true;again.scrollIntoView?.({block:'nearest'});}
      }
    };
    for (const [j,v] of views.entries()) {
      const tile=el(box,'div');
      boardImages.picture(tile,v.image,v.label);
      el(tile,'strong',v.label);
      if (v.wardrobe) el(tile,'small',v.wardrobe);
      const bar=el(tile,'div');
      bar.className='studio-tools';
      button(bar,t('用此图','Use view','この画像を使用'),()=>{
        const variant={...entry,image:v.image};
        if (v.wardrobe) variant.profile={appearance:'',props:'',...entry.profile,wardrobe:v.wardrobe};
        choose(variant);
      },'asset-view-use-'+i+'-'+j);
      button(bar,t('移除','Remove','削除'),()=>{
        if (confirm(t('移除此参考图？','Remove this view?','この参考画像を削除しますか？')+' '+v.label))
          update(views.filter(x=>x!==v));
      },'asset-view-remove-'+i+'-'+j);
    }
    const label=studioField(box,t('视角或版本名称','Angle or variant','アングルや版の名前'),'',()=>{},'asset-view-label-'+i);
    label.placeholder=cast?t('侧面、冬装','Profile, winter outfit','横顔、冬服'):t('夜景、反打','Night, reverse angle','夜景、切り返し');
    label.maxLength=60;
    const outfit=cast && studioField(box,t('仅此图的服装（选填）','Outfit for this view (optional)','この画像の衣装（任意）'),'',()=>{},'asset-view-outfit-'+i);
    if (outfit) outfit.maxLength=240;
    const info=el(box,'p','','asset-view-info-'+i);
    info.setAttribute('role','status');
    function add(image) {
      const key=label.value.trim();
      if (!key || views.some(v=>v.label.toLowerCase()===key.toLowerCase())) {
        info.textContent=t('请填写不重复的名称。','Use a unique name.','重複しない名前を入力してください。');
        label.focus();return;
      }
      try {
        const wardrobe=outfit && outfit.value.trim();
        const item=clean({...entry,views:[...views,{label:key,image,...(wardrobe?{wardrobe}:{})}]});
        update(item.views);
      } catch {info.textContent=invalid;}
    }
    boardImages.picker(box,{t,id:'asset-view-image-'+i,label:t('添加图片','Add image','画像を追加'),change:add});
    button(box,t('添加项目中同名的参考图','Add matching project image','同名の画像を作品から追加'),()=>{
      const b=read();
      const match=b?.[entry.kind].flatMap((v,id)=>v.trim()===entry.name?[id]:[]) || [];
      const image=match.length===1 && b[entry.kind+'Images']?.[match[0]];
      if (image) add(image);
      else info.textContent=t('项目中没有唯一的同名参考图。','No unique matching image in this project.','同名の画像を1つに特定できません。');
    },'asset-view-current-'+i);
  }
  function render() {
    reset();
    const q=search.value.trim().toLowerCase();
    title.textContent=t('人物与场景素材库','Cast and location library','人物・場所の素材集')+' · '+entries.length;
    list.replaceChildren();
    backup.disabled=!entries.length;
    entries.forEach((entry,i)=>{
      if (category.value && entry.kind!==category.value) return;
      const viewMatch=q && entry.views?.some(v=>[v.label,v.wardrobe || ''].some(s=>s.toLowerCase().includes(q)));
      if (q && !viewMatch && ![entry.name,...Object.values(entry.profile || {})].some(v=>v.toLowerCase().includes(q))) return;
      const row=el(list,'div');
      if (entry.image) boardImages.picture(row,entry.image,entry.name);
      el(row,'strong',(entry.kind==='cast'?t('人物','Subject','人物'):t('场景','Location','場所'))+' · '+entry.name);
      if (entry.profile) el(row,'small',Object.values(entry.profile).filter(Boolean).join(' · '));
      const buttons=el(row,'div');
      buttons.className='studio-tools';
      button(buttons,t('用于当前镜头','Use in shot','カットに使用'),()=>choose(entry),'asset-use-'+i);
      button(buttons,t('移除','Remove','削除'),()=>{
        if (confirm(t('从素材库移除？','Remove from this library?', '素材集から削除しますか？')+' '+entry.name))
          save(entries.filter((_,j)=>j!==i),t('已移除','Removed','削除しました'));
      },'asset-delete-'+i);
      gallery(row,entry,i);
      if (viewMatch) row.querySelector('.asset-views').open=true;
    });
    empty.hidden=(!q && !category.value) || !!list.children.length;
  }
  function restore() {
    try {
      const raw=localStorage.getItem(key);
      entries=raw===null ? [] : unpack(raw);
      stored=raw;
    } catch {
      persistent=false;
      status.textContent=volatile;
    }
    render();
  }
  function save(next,message) {
    const raw=pack(next);
    if (next.length>128 || new Blob([raw]).size>limit) {
      status.textContent=t('素材库上限 128 项、1 MB。','Library limit is 128 entries and 1 MB.','上限は128件、1 MBです。');
      return;
    }
    if (persistent) {
      try {
        if (localStorage.getItem(key)!==stored) {
          restore();
          status.textContent=t('另一页已修改素材库，请重新操作。','Library changed in another tab. Try again.','別の画面で変更されました。もう一度操作してください。');
          return;
        }
        localStorage.setItem(key,raw);
        stored=raw;
      } catch { persistent=false; }
    }
    entries=next;
    status.textContent=message+(persistent?'':' · '+volatile);
    render();
    return true;
  }
  function collect(b,kind,id) {
    root.open=true;
    if (!b[kind][id].trim()) {
      status.textContent=t('请先填写名称。','Enter a name first.','先に名前を入力してください。');
      return;
    }
    const item=clean({kind,name:b[kind][id],profile:b.profiles?.[id],image:b[kind+'Images']?.[id]});
    const index=entries.findIndex(v=>matches(v,item));
    if (index>=0 && !confirm(t('覆盖素材库中的同名条目？','Replace the saved entry?', '同名の素材を更新しますか？')+' '+item.name)) return;
    const next=entries.slice();
    if (entries[index]?.views) item.views=entries[index].views;
    next[index<0?next.length:index]=item;
    category.value='';
    search.value='';
    save(next,t('已收藏','Saved','登録しました')+' · '+item.name);
  }
  file.onchange=async()=>{
    const selected=file.files[0];
    file.value='';
    if (!selected) return;
    try {
      if (selected.size>limit) throw Error(invalid);
      const incoming=unpack(await selected.text());
      const next=entries.slice();
      for (const entry of incoming) if (!next.some(v=>matches(v,entry))) next.push(entry);
      const added=next.length-entries.length;
      save(next,t('新增 ','Added ','追加 ')+added+t(' · 跳过同名 ',' · duplicates skipped ',' · 同名を除外 ')+(incoming.length-added));
    } catch { status.textContent=invalid; }
  };
  restore();
  window.addEventListener('storage',event=>{
    if (persistent && (event.key===key || !event.key)) restore();
  });
  return {root,collect,reset};
}
