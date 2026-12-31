// A snapshot contains one genre in one language. Autosave uses separate recovery keys.
function attachProjects({genres, read, validate, restore, switchGenre, output, shotPlan}) {
  const lang = document.documentElement.lang;
  const t = (zh, en, ja) => ({'zh-CN': zh, en, ja})[lang];
  const prefix = 'shortfilm:1:' + lang + ':';
  const maxSize = 1024 * 1024;
  const box = document.getElementById('projects');
  const add = (tag, text, id, parent = box) => {
    const element = document.createElement(tag);
    element.textContent = text;
    element.id = id;
    parent.append(element);
    return element;
  };
  const group = add('div', '', 'project-actions');
  const title = add('input', '', 'project-name', group);
  title.type = 'text';
  title.maxLength = 80;
  title.placeholder = t('项目名称', 'Project name', 'プロジェクト名');
  title.setAttribute('aria-label', title.placeholder);
  const button = (id, text, click, parent = group) => {
    const el = add('button', text, id, parent);
    el.type = 'button';
    el.onclick = click;
    return el;
  };
  const notStored = t('浏览器存储不可用或空间不足，请导出 JSON 备份。', 'Storage unavailable or full. Export JSON to keep a copy.', '保存領域が使えません。JSONで書き出してください。');
  const invalid = t('项目格式有误、文件超过 1 MB 或编辑器语言不符。', 'Invalid project, over 1 MB or wrong editor language.', '形式、容量（上限1 MB）、または編集画面の言語が一致しません。');
  const message = add('p', '', 'project-status');
  message.setAttribute('role', 'status');
  const notify = text => { message.textContent = text; };
  const row = document.createElement('div');
  box.insertBefore(row, message);
  const list = add('select', '', 'project-list', row);
  const savedLabel = t('本机草稿', 'Saved on this device', 'この端末の下書き');
  list.setAttribute('aria-label', savedLabel);
  const key = name => prefix + name;
  const named = name => typeof name === 'string' && name.length <= 80 && name.trim() === name && !!name && !/[\x00-\x1f]/.test(name);
  const parse = raw => {
    if (typeof raw !== 'string' || new Blob([raw]).size > maxSize) throw Error();
    const p = JSON.parse(raw);
    const genre = genres.find(g => g.id === p.genre);
    if (p.type !== 'shortfilm' || p.version !== 1 || p.lang !== lang || !genre || !named(p.name)
        || !validate(p.data, genre) || components.some(([key, c]) => !c.valid(p[key]))) throw Error();
    return {p, genre};
  };
  function refresh(selected = '') {
    list.replaceChildren(new Option(savedLabel, ''));
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith(prefix)).sort();
      for (const k of keys) list.add(new Option(k.slice(prefix.length), k));
      list.value = selected;
    } catch { notify(notStored); }
    list.onchange();
  }
  const tools = {t, output, download, changed:sync, genre: () => read().genre,
    name: () => title.value.trim() || read().genre};
  const fitsProject = swap => new Blob([snapshot(false,swap).raw]).size<=maxSize;
  function fitsReview(data) {
    const b=board.read(),active=board.active();
    const swap={review:data};
    if (data.reviewKey && b && !b.shots[active].reviewKey)
      swap.storyboard={...b,shots:b.shots.map((s,i)=>i===active?{...s,reviewKey:data.reviewKey}:s)};
    return fitsProject(swap);
  }
  const review = attachReview({...tools, shot:bind=>board.take(bind), fitsReview});
  const fits = (storyboard, screenplay) => {
    const swap = {storyboard};
    if (screenplay) swap.screenplay=screenplay;
    return fitsProject(swap);
  };
  const board = attachStoryboard({...tools, review, compare:(letter,v)=>versions.insert(letter,v), reviewShot:()=>review.fromShot(), shotPlan, fits, selected:i=>{journal.select(i);review.refresh();}, locate:id=>screenplay.locate(id)});
  const screenplay = attachScreenplay({...tools, board, fits, exportEpisodes:options=>series.build(options)});
  const versions = attachComparison({...tools, board, review, fits:versions=>fitsProject({versions})});
  const components = [['review',review],['storyboard',board],['screenplay',screenplay],['versions',versions]];
  const extra = () => Object.fromEntries(components.map(([key, c]) => [key, c.read()]));
  const loadExtra = data => components.forEach(([key, c]) => c.load(data?.[key]));
  const sessions = new Map();
  let current, restoring=false;
  const pending = add('p', '', 'project-pending');
  const size = add('p','','project-size');
  const plain = button('export-no-images',t('导出无图 JSON','JSON without images','画像なしJSON'),()=>exportJSON(true));
  const warn = e => { e.preventDefault(); e.returnValue = true; };
  function sync(input) {
    if (restoring) return;
    const {genre, data} = read();
    if (genre !== current) {
      if (current) sessions.get(current).extra = extra();
      current = genre;
      loadExtra(sessions.get(genre)?.extra);
    }
    review.refresh();
    board.refresh();
    screenplay.refresh();
    const value = JSON.stringify([title.value, data, extra()]);
    plain.hidden=size.hidden=!boardImages.hasImages(board.read());
    if (!size.hidden) {
      const bytes=new Blob([snapshot(false).raw]).size;
      size.textContent=t('含图项目 ','With images ','画像込み ')+Math.ceil(bytes/1024)+' / 1024 KiB';
      size.classList.toggle('over',bytes>maxSize);
      if (bytes>maxSize) size.textContent+=t(' · 请移除部分图片或导出无图 JSON。',' · Remove images or export without them.',' · 画像を減らすか、画像なしで書き出してください。');
    }
    if (!sessions.has(genre)) sessions.set(genre, {baseline:value});
    const state = sessions.get(genre);
    state.dirty = state.baseline !== value;
    journal.observe(genre,value,board.active(),state.dirty,input?.nodeType===1 && input.type!=='checkbox' ? input : null);
    desk.update(genre);
    series.update();
    portfolio.refresh(value);
    const dirty = genres.filter(g => sessions.get(g.id)?.dirty);
    pending.textContent = dirty.length
      ? t('尚未保存为草稿 · ', 'Unsaved draft · ', '下書き未保存 · ') + dirty.map(g => g.label).join('、') : '';
    if (dirty.length) window.addEventListener('beforeunload', warn);
    else window.removeEventListener('beforeunload', warn);
  }
  function markSaved(key, raw) {
    const {genre, data} = read();
    const state = sessions.get(genre);
    state.baseline = JSON.stringify([title.value, data, extra()]);
    state.key = key;
    state.raw = raw;
    journal.saved(genre,state.baseline,board.active());
    sync();
  }
  function invalidate(key, raw) {
    for (const state of sessions.values()) {
      if (state.key && (!key || state.key === key) && state.raw !== raw) {
        state.baseline = null;
        state.dirty = true;
      }
    }
    sync();
  }
  function snapshot(withoutImages,override) {
    const {genre, data} = read();
    const name = title.value.trim() || genres.find(g => g.id === genre).label;
    const parts = {...extra(),...override};
    if (withoutImages && parts.storyboard) parts.storyboard=boardImages.strip(parts.storyboard);
    const raw = JSON.stringify({type:'shortfilm', version:1, lang, name, genre, data, ...parts}, null, 2);
    return {name,raw};
  }
  function serialize(withoutImages=false) {
    for (const [, c] of components) {
      if (!c.valid(c.read())) { notify(c.error); return; }
    }
    const {name,raw} = snapshot(withoutImages);
    try { parse(raw); } catch { notify(invalid); return; }
    return {name, raw};
  }
  button('save-project', t('保存草稿','Save draft','下書きを保存'), () => {
    const project = serialize();
    if (!project) return;
    const id = key(project.name);
    try {
      const prior = localStorage.getItem(id);
      const state = sessions.get(read().genre);
      if (state.key === id && prior !== null && state.raw !== prior) {
        notify(t('其他页面已改动这份草稿。请换个名称保存，或重新打开最新版本。',
          'This draft changed elsewhere. Save with a new name or open the latest version.',
          '別の画面で更新されました。別名で保存するか、最新版を開いてください。'));
        return;
      }
      if (prior !== null &&
          !confirm(t('覆盖同名草稿？','Replace the existing draft?','同名の下書きを上書きしますか？') + ' ' + project.name)) return;
      if (localStorage.getItem(id) !== prior) {
        notify(t('草稿在其他页面已变化，请另存。','The draft changed elsewhere. Save under a new name.', '別の画面で更新されました。別名で保存してください。'));
        return;
      }
      localStorage.setItem(id, project.raw);
      title.value = project.name;
      invalidate(id, project.raw);
      markSaved(id, project.raw);
      refresh(id);
      notify(t('已保存到当前浏览器','Saved in this browser','このブラウザに保存しました') + ' · ' + project.name);
    } catch { notify(notStored); }
  });
  function open(raw, savedKey, recovery=false) {
    let verified;
    try { verified = parse(raw); } catch { notify(invalid); return; }
    const {p, genre} = verified;
    if (!confirm(t('打开后将替换该题材的未保存内容。继续？','Replace unsaved edits in this genre?', 'このジャンルの未保存の編集を置き換えますか？') + ' ' + p.name)) return;
    if (current!==genre.id) sessions.get(current).extra=extra();
    restoring=true;
    try {
      restore(genre,p.data);
      title.value=p.name;
      current=genre.id;
      loadExtra(p);
    } finally { restoring=false; }
    for (const [key] of components) document.getElementById(key).open = Boolean(p[key]);
    const value=JSON.stringify([title.value,read().data,extra()]);
    sessions.set(current,{baseline:recovery ? null : value,key:savedKey,raw});
    journal.reset(current,value,board.active(),recovery);
    sync();
    desk.visit(p.storyboard?'storyboard':p.screenplay?'screenplay':'prompt');
    notify(t('已打开','Opened','開きました') + ' · ' + p.name);
    return true;
  }
  const load = button('load-project', t('打开','Open','開く'), () => {
    try { open(localStorage.getItem(list.value), list.value); } catch { notify(notStored); }
  }, row);
  const del = button('delete-project', t('删除','Delete','削除'), () => {
    const id=list.value;
    if (!id) return;
    try {
      const prior=localStorage.getItem(id);
      const state=sessions.get(current);
      const stale=()=> {
        refresh(id);
        notify(t('草稿已变化，请重新打开后再删除。','Draft changed. Reopen before deleting.','下書きが更新されました。開き直してから削除してください。'));
      };
      if (prior===null || (state.key===id && state.raw!==prior)) return stale();
      if (!confirm(t('删除本机草稿？','Delete saved draft?', '保存した下書きを削除しますか？') + ' ' + list.selectedOptions[0].text)) return;
      if (localStorage.getItem(id)!==prior) return stale();
      localStorage.removeItem(id);
      invalidate(id, null);
      refresh();
      notify(t('已删除本机草稿','Deleted saved draft','下書きを削除しました'));
    } catch { notify(notStored); }
  }, row);
  list.onchange = () => { load.disabled = del.disabled = !list.value; };
  function download(name, content, ext, mime) {
    const link = document.createElement('a');
    link.download = name.replace(/[\\/:*?"<>|]/g, '_') + '.' + ext;
    link.href = URL.createObjectURL(new Blob([content], {type:mime}));
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function exportJSON(withoutImages) {
    const project = serialize(withoutImages);
    if (project) download(project.name+(withoutImages?'-text':''), project.raw, 'json', 'application/json');
  }
  button('export-project', t('导出 JSON','Export JSON','JSON書き出し'), () => exportJSON(false));
  group.append(plain);
  button('export-zip', t('打包项目 ZIP','Export project ZIP','ZIPで一括出力'), () => {
    const project=serialize();
    if (!project) return;
    try {
      const archive=exportProjectArchive({t,project,output,board,review,versions,screenplay});
      download(project.name, archive, 'zip','application/zip');
      notify(t('已生成项目包。解压后打开 index.html，继续编辑请导入 project.json。',
        'ZIP created. Open index.html after extraction. Import project.json to edit.',
        'ZIPを作成しました。展開後に index.html を開き、再編集には project.json を読み込んでください。'));
    } catch (error) {
      notify(error instanceof RangeError ?
        t('项目包超过 64 MB，请拆分项目。','Archive exceeds 64 MB. Split the project.','64 MBを超えました。プロジェクトを分割してください。') :
        t('打包失败，请检查图片或导出 JSON。','Export failed. Check images or export JSON.','画像を確認するか、JSONで書き出してください。'));
    }
  });
  add('p', t('ZIP 含当前题材的剧本、提示词、图文分镜、参考缩略图、试片与 A/B 笔记。分享前请检查内容，原图和视频请另存。',
    'ZIP includes this genre’s script, prompts, storyboard, thumbnails, review and A/B notes. Check before sharing. Keep originals and video separately.',
    'ZIPには現在のジャンルの脚本・入力文・絵コンテ・縮小画像・試写と比較メモが含まれます。共有前に確認し、原画像と動画は別に保管してください。'), 'archive-help');
  button('export-text', t('导出文本','Export text','テキスト出力'), () => {
    const [template, negative] = output();
    const prompt=board.read() ? board.prompts() : template;
    const label = t('负面提示词','Negative prompt','ネガティブプロンプト');
    download(title.value.trim() || read().genre, prompt + (negative ? '\n\n' + label + '\n' + negative : ''), 'txt', 'text/plain;charset=utf-8');
  });
  const file = add('input', '', 'project-file', group);
  file.type = 'file';
  file.accept = '.json,application/json';
  file.hidden = true;
  file.onchange = async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    if (selected.size > maxSize) return notify(invalid);
    try { open(await selected.text()); } catch { notify(invalid); }
  };
  button('import-project', t('导入 JSON','Import JSON','JSON読み込み'), () => file.click());
  add('p', t('草稿只保存当前题材，自动保存的副本不会覆盖草稿。换设备请导出 JSON，在同语言编辑器导入。',
    'Drafts cover the current genre. Autosave keeps a separate copy. For another device, export JSON and import it in the same language.',
    '現在のジャンルだけをこのブラウザに保存します。自動保存のコピーは下書きと別に保管します。別の端末ではJSONを書き出し、同じ言語の画面で読み込んでください。'), 'project-help');
  function restoreEntry({value,index,clipRevision}) {
    const [name,data,parts]=JSON.parse(value);
    restoring=true;
    try {
      if (JSON.stringify(read().data)!==JSON.stringify(data)) restore(genres.find(g=>g.id===current),data);
      title.value=name;
      for (const [key,c] of components) {
        if (JSON.stringify(c.read())!==JSON.stringify(parts[key])) c.load(parts[key],{keepMedia:true,index,clipRevision});
      }
    } finally { restoring=false; }
    sync();
    return sessions.get(current).dirty;
  }
  const journal=createDeskState({t,lang,genres,parse,mediaRevision:review.mediaRevision,current:()=>current,restoreEntry,
    recover:raw=>open(raw,undefined,true),
    encode:(genre,value)=>{
      const [title,data,parts]=JSON.parse(value);
      const name=title.trim() || genres.find(g=>g.id===genre).label;
      return JSON.stringify({type:'shortfilm',version:1,lang,name,genre,data,...parts},null,2);
    }
  });
  const desk=createWorkspace({t,download,name:tools.name,genres,box,group,row,title,journal,switchGenre,board,screenplay,review,output});
  const series=seriesPlanner.dashboard({...tools,read,board,parse,open,lang,snapshot:()=>snapshot(false).raw});
  const portfolio=projectPortfolio.create({t,board,parse,genres,download,maxSize,snapshot:()=>snapshot(false).raw});
  refresh();
  window.addEventListener('storage', e => {
    if (!e.key || e.key.startsWith(prefix)) {
      invalidate(e.key, e.newValue);
      refresh(list.value);
      notify(t('其他页面更新了草稿列表，当前编辑已保留。','Drafts changed in another tab. Your edits are intact.', '別の画面で下書きが更新されました。編集中の内容は保持しています。'));
    }
  });
  sync();
  document.addEventListener('shortfilm-edit', sync);
  document.addEventListener('input', e => {
    if (e.target.matches('textarea, input:not([type=file],[type=range])')) {
      if (e.target.id==='auto-toggle' || e.target.closest('#desk-series,#desk-portfolio,#asset-shelf,#script-find')) return;
      if (message.textContent !== notStored) notify('');
      sync(e.target);
    }
  });
  box.hidden = false;
}
