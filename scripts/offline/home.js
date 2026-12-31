(() => {
  const get=id=>document.getElementById(id);
  const cards=[...document.querySelectorAll('#lib [data-group]')];
  const shelves=[...document.querySelectorAll('[data-shelf]')];
  const genre=get('genre-filter');
  const filters=[...document.querySelectorAll('[data-filter]')];
  const search=get('query');
  const normalize=text=>text.normalize('NFKC').toLowerCase().trim();
  let group='';
  function filter() {
    const words=normalize(search?.value || '').split(/\s+/);
    let count=0;
    for (const card of cards) {
      const text=normalize(card.textContent+' '+(card.dataset.tags || ''));
      const groups=card.dataset.group.split(' ');
      card.hidden=[group,genre?.value].some(g=>g && !groups.includes(g)) || !words.every(w=>text.includes(w));
      if (!card.hidden) count++;
    }
    for (const shelf of shelves) {
      const visible=shelf.querySelectorAll('[data-group]:not([hidden])').length;
      shelf.hidden=!visible;
      shelf.querySelector('h3 span').textContent=visible;
    }
    get('count').textContent=String(count).padStart(2,'0');
    get('empty').hidden=!!count;
    for (const btn of filters) btn.setAttribute('aria-pressed',String(group===btn.dataset.filter));
  }
  for (const btn of filters) btn.onclick=()=>{
    group=btn.dataset.filter;
    if (genre) genre.value='';
    filter();
  };
  if (genre) genre.onchange=()=>{group=genre.value?'template':'';filter();};
  if (search) search.oninput=filter;
  get('reset').onclick=()=>{
    group='';
    if (genre) genre.value='';
    if (search) search.value='';
    filter();
    (search || filters[0]).focus();
  };
  const topics=get('topics');
  if (topics) {
    get('lib').after(get('empty'));
    const expand=()=>{if (location.hash==='#topics') topics.open=true;};
    window.addEventListener('hashchange',expand);
    document.querySelector('a[href="#topics"]').onclick=()=>{topics.open=true;};
    expand();
    document.addEventListener('keydown',event=>{
      if (event.key==='/' && !event.metaKey && !event.ctrlKey && !event.altKey &&
          !event.target.closest?.('input,select,textarea') && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        search.focus();
      }
    });
    const reader=get('reader'),field=get('read-text'),help=get('read-help');
    let notice,request=0;
    const mode=get('show-example');
    const content=(card,filled)=>card.querySelector(filled?'[data-example]':'template').content.textContent;
    function preview(card,manual=false,filled=!!card.querySelector('[data-example]')) {
      get('read-name').textContent=card.querySelector('b').textContent;
      get('read-page').href=card.querySelector('.page').href;
      get('read-mode').hidden=!card.querySelector('[data-example]');
      mode.checked=filled;
      mode.onchange=()=>{
        request++;
        help.hidden=true;
        get('copied').hidden=true;
        field.value=content(card,mode.checked);
        field.scrollTop=0;
      };
      mode.onchange();
      help.hidden=!manual;
      if (!reader.open) {
        if (reader.showModal) reader.showModal();
        else {reader.open=true;reader.scrollIntoView?.();}
      }
      if (manual) {field.focus();field.select();}
      get('read-copy').onclick=()=>copy(card,mode.checked);
    }
    async function copy(card,filled=false) {
      const token=++request;
      try {
        await navigator.clipboard.writeText(content(card,filled));
        if (token!==request) return;
        help.hidden=true;
        const message=get('copied');
        (reader.open?reader:document.body).append(message);
        message.hidden=false;
        clearTimeout(notice);
        notice=setTimeout(()=>get('copied').hidden=true,1600);
      } catch {
        if (token===request) preview(card,true,filled);
      }
    }
    get('read-close').onclick=()=>{
      if (reader.close) reader.close();
      else reader.open=false;
    };
    reader.onclose=()=>{request++;field.value='';};
    for (const card of cards) {
      card.querySelector('[data-preview]').onclick=()=>{request++;preview(card);};
      card.querySelector('[data-copy]').onclick=()=>copy(card);
    }
  }
  const player=get('player'),video=player.querySelector('video');
  let playback=0;
  const failed=()=>{if (player.open) get('film-error').hidden=false;};
  video.onerror=failed;
  video.onplaying=()=>{get('film-error').hidden=true;};
  document.querySelectorAll('[data-film]').forEach(btn=>btn.onclick=()=>{
    if (!player.showModal) {location.href=btn.dataset.film;return;}
    const token=++playback;
    get('film-name').textContent=btn.dataset.title;
    get('film-error').hidden=true;
    get('film-file').href=btn.dataset.film;
    video.src=btn.dataset.film;
    player.showModal();
    video.play().catch(()=>{if (token===playback) failed();});
  });
  get('close-film').onclick=()=>player.close();
  player.onclose=()=>{
    playback++;
    video.pause();
    video.removeAttribute('src');
    video.load();
    get('film-error').hidden=true;
    get('film-file').removeAttribute('href');
  };
  const features=[...document.querySelectorAll('[data-feature]')];
  if (features.length>1) {
    let active=0;
    function step(n) {
      active=(active+n+features.length)%features.length;
      features.forEach((node,i)=>node.hidden=i!==active);
      get('position').value=String(active+1).padStart(2,'0')+' / 0'+features.length;
    }
    get('prev').onclick=()=>step(-1);
    get('next').onclick=()=>step(1);
  }
  filter();
})();
