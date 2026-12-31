// Load shipped HTML and local classic scripts in their actual order. No remote requests.
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM,ResourceLoader,VirtualConsole}=require('jsdom');
const fs=require('node:fs');
const path=require('node:path');
const docs=path.join(__dirname,'..','docs');
class Local extends ResourceLoader {
  fetch(url) {
    const u=new URL(url);
    if (u.hostname!=='example.org') return null;
    return Promise.resolve(fs.readFileSync(path.join(docs,u.pathname)));
  }
}
async function open(t,file,prepare){
  const errors=[],copies=[];
  const log=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
  const {window:w}=new JSDOM(fs.readFileSync(path.join(docs,file),'utf8'),{
    url:'https://example.org/'+file,resources:new Local(),runScripts:'dangerously',virtualConsole:log,
    beforeParse:w=>{w.navigator.clipboard={writeText:async text=>copies.push(text)};prepare?.(w);}
  });
  t.after(()=>{w.close();assert.deepEqual(errors,[]);});
  await new Promise(resolve=>w.addEventListener('load',resolve));
  return {w,copies,d:w.document};
}
for (const home of ['index.html','en/index.html','ja/templates.html']) {
  test(home+' clip links, film title search and category recovery',async t=>{
    const {d}=await open(t,home);
    const q=d.querySelector('#q');
    d.querySelector('#find').click();
    assert.equal(d.activeElement,q);
    const category=key=>d.querySelector('[data-filter='+key+']');
    category('clips').click();
    const links=[...d.querySelectorAll('.card .clip-link')];
    assert.equal(links.length,6);
    assert.equal(d.querySelectorAll('.card').length,links.length);
    const watch=fs.readFileSync(path.join(docs,path.dirname(home),'watch.html'),'utf8');
    for (const a of links) {
      const url=new URL(a.href);
      assert.equal(url.pathname,path.posix.resolve('/',path.dirname(home),'watch.html'));
      assert.ok(watch.includes('<section id="'+url.hash.slice(1)+'">'));
      const image=new URL(a.querySelector('img').src).pathname;
      assert.ok(fs.existsSync(path.join(docs,image)),image);
      assert.ok(image.startsWith('/assets/demo/'+url.hash.slice(1)+'-'));
      assert.ok(a.getAttribute('aria-label'));
    }
    for (const tab of d.querySelectorAll('[data-film]')) {
      q.value=tab.getAttribute('aria-label');
      q.oninput();
      assert.equal(category('clips').querySelector('span').textContent,'1');
      assert.equal(category('archive').querySelector('span').textContent,'0');
      assert.equal(d.querySelector('.clip-link').hash,'#'+tab.dataset.film);
      category('archive').click();
      d.querySelector('.show-matches').click();
      assert.equal(q.value,tab.getAttribute('aria-label'));
      assert.equal(category('all').getAttribute('aria-pressed'),'true');
      assert.equal(d.querySelector('.clip-link').hash,'#'+tab.dataset.film);
    }
    q.value='no-such-film-abcd';
    q.oninput();
    assert.equal(d.querySelector('.show-matches'),null);
    d.querySelector('.empty button').click();
    assert.equal(d.querySelectorAll('.card').length,37);
  });
}
for(const lang of ['zh','en']){
  const suffix=lang==='zh'?'.zh':'';
  test(lang+' gallery includes every editor genre and rejects missing or empty documents',async t=>{
    const {w,copies,d}=await open(t,lang==='zh'?'index.html':'en/index.html');
    const cards=[...d.querySelectorAll('#board .card')];
    for (const g of w.BUILDER_DATA[lang]) {
      const card=cards.find(node=>node.querySelector('a').href.endsWith('/p/'+g.id+suffix+'.html'));
      assert.ok(card,g.id);
      const link=new URL(card.querySelector('.apply').href);
      assert.equal(link.pathname,lang==='zh'?'/build.html':'/en/build.html');
      assert.equal(link.searchParams.get('g'),g.id);
      assert.equal(link.hash,'#prompt');
      await card.querySelector('.copy').onclick();
      assert.equal(copies.pop(),g.prompt);
    }
    assert.equal(w.LIBRARY_CONTENT,undefined,'editor shortcuts must not load the full library');
    for(const [ok,body] of [[false,'Not found'],[true,'   '],[true,'<!DOCTYPE html><html>']]){
      w.fetch=async()=>({ok,text:async()=>body});
      await assert.rejects(w.libraryFetch('missing.md'));
      w.LIBRARY_CONTENT={'methodology.md':ok?[body,'<p>invalid</p>']:undefined};
      const button=d.createElement('button');
      await w.quickCopy({path:'methodology.md'},button);
      assert.ok(!button.classList.contains('ok'));
      assert.equal(copies.length,0);
    }
    w.navigator.clipboard.writeText=async()=>{throw Error('disabled');};
    const button=d.createElement('button');
    const g=w.BUILDER_DATA[lang][0];
    await w.quickCopy({path:'templates/'+g.id+suffix+'.md'},button);
    assert.equal(d.querySelector('.manual textarea').value,g.prompt);
    assert.equal(copies.length,0);
    assert.ok(!button.classList.contains('ok'));
  });
  test(lang+' individual page keeps original Markdown, prompt and negative separate',async t=>{
    const {w,copies,d}=await open(t,'p/micro-drama'+suffix+'.html');
    const g=w.BUILDER_DATA[lang].find(v=>v.id==='micro-drama');
    for(const id of ['copyPrompt','copyNegative','copyAll'])await d.getElementById(id).onclick();
    assert.equal(copies[0],g.prompt);
    assert.equal(copies[1],g.negative);
    assert.equal(copies[2],fs.readFileSync(path.join(docs,'../templates/micro-drama'+suffix+'.md'),'utf8'));
  });
}

for (const lang of ['zh','en']) {
  test(lang+' reference cards copy full documents and fall back to local pages',async t=>{
    const {w,d,copies}=await open(t,lang==='zh'?'index.html':'en/index.html');
    const cards=[...d.querySelectorAll('#board .card')];
    assert.equal(cards.length,37);
    const refs=cards.filter(card=>!w.BUILDER_DATA[lang].some(g=>card.querySelector('a').href.includes('/p/'+g.id+'.')));
    assert.equal(refs.length,16);
    const items=w.eval('ITEMS');
    w.fetch=async()=>{throw Error('offline');};
    for(const card of refs) {
      const copy=card.querySelector('.copy');
      assert.match(copy.textContent,/复制全文|Copy all/);
      await copy.onclick();
      const file=items[copy.dataset.i].path;
      const source=fs.readFileSync(path.join(docs,'..',file),'utf8');
      assert.equal(copies.pop(),source);
      await card.querySelector('.view').onclick();
      assert.ok(d.querySelector('#m-body h1, #m-body h2, #m-body p'),file);
      assert.equal(d.querySelector('#m-copy-prompt').hidden,true);
      await d.querySelector('#m-copy-all').onclick();
      assert.equal(copies.pop(),source);
    }
    assert.equal(d.querySelectorAll('script[src$="library-content.js"]').length,1);
    w.LIBRARY_CONTENT={};
    for(const card of cards) {
      await card.querySelector('.view').onclick();
      assert.equal(d.querySelector('#m-body a').href,card.querySelector('a').href);
    }
  });
}

test('public home pages expose the project and the author independently',()=>{
  for(const file of ['index.html','en/index.html','ja/index.html','ja/templates.html']){
    const {window:w}=new JSDOM(fs.readFileSync(path.join(docs,file),'utf8'));
    const d=w.document,nav=d.querySelector('nav'),footer=d.querySelector('footer');
    assert.equal(nav.querySelector('.repo-link').href,'https://github.com/jnMetaCode/ai-shortfilm-prompts');
    for(const area of [nav,footer]){
      const x=area.querySelector('a.x-follow');
      assert.equal(x.href,'https://x.com/jnMetaCode');
      assert.equal(x.closest('[hidden],details'),null);
      assert.ok(x.relList.contains('noopener'));
    }
    assert.ok(footer.querySelector('.x-follow').textContent.includes('@jnMetaCode'));
    for (const code of [nav.querySelector('.x-preview img'),footer.querySelector('.x-code img')]) {
      assert.equal(code.closest('a').href,'https://x.com/jnMetaCode');
      assert.ok(code.closest('a').relList.contains('noopener'));
      assert.equal(path.resolve(docs,path.dirname(file),code.src),path.resolve(docs,'assets/qr-x.png'));
      assert.equal(code.width,148);
      assert.equal(code.height,148);
    }
    if(file!=='ja/index.html'){
      for(const host of ['www.aiolaola.com','ao.aiolaola.com','sp.aiolaola.com'])
        assert.ok(nav.querySelector('a[href^="https://'+host+'/"]'));
      assert.equal(footer.querySelectorAll('figure img').length,2);
    }
    w.close();
  }
});

for (const lang of ['zh','en']) {
  const home=lang==='zh'?'index.html':'en/index.html';
  test(lang+' preview examples, originals, negatives and language targets stay separate',async t=>{
    const {w,d,copies}=await open(t,home);
    const items=w.eval('ITEMS');
    const samples=[...d.querySelectorAll('.card')].filter(c=>c.querySelector('.apply'));
    assert.equal(samples.length,21);
    w.fetch=async()=>{throw Error('offline');};
    for(const card of samples){
      const file=items[card.querySelector('.copy').dataset.i].path;
      const g=w.libraryCopy(file);
      await card.querySelector('.view').onclick();
      const fill=d.querySelector('#filled');
      assert.equal(fill.checked,!!g.vars.length);
      assert.equal(d.querySelector('#use-current').href,card.querySelector('.apply').href);
      const sample=d.querySelector('#sample-text').textContent;
      assert.doesNotMatch(sample,/\{\{.+?\}\}/,g.id);
      await d.querySelector('#m-copy-prompt').onclick();
      assert.equal(copies.pop(),sample);
      if(g.vars.length) fill.click();
      await d.querySelector('#m-copy-prompt').onclick();
      assert.equal(copies.pop(),g.prompt);
      if(g.negative) {
        await d.querySelector('#m-negative').onclick();
        assert.equal(copies.pop(),g.negative);
      }
      await d.querySelector('#m-copy-all').onclick();
      assert.equal(copies.pop(),fs.readFileSync(path.join(docs,'..',file),'utf8'));
      await d.querySelector(lang==='zh'?'[data-l=en]':'[data-l=zh]').onclick();
      assert.equal(new URL(d.querySelector('#use-current').href).pathname,lang==='zh'?'/en/build.html':'/build.html');
      assert.equal(d.querySelector('#m-copy-all').disabled,false);
      d.querySelector('#m-close').click();
      assert.equal(d.querySelector('#modal').open,false);
    }
    assert.equal(Object.keys(w.LIBRARY_CONTENT).length,72);
    for (const [file,[raw,html]] of Object.entries(w.LIBRARY_CONTENT)) {
      const slug=path.basename(file,'.md').toLowerCase()+'.html';
      assert.equal(raw,fs.readFileSync(path.join(docs,'..',file),'utf8'));
      assert.ok(fs.readFileSync(path.join(docs,'p',slug),'utf8').includes(html),file);
    }
  });
  test(lang+' filters combine with search and reset, player switches all destinations',async t=>{
    const {w,d}=await open(t,home);
    const q=d.querySelector('#q');
    for(const [section,count] of Object.entries({template:27,edit:21,emotion:3,viral:12,tools:6,method:4,archive:6,all:37})){
      d.querySelector('[data-filter='+section+']').click();
      assert.equal(d.querySelectorAll('.card').length,count,section);
      assert.equal(Number(d.querySelector('#count').textContent),count);
    }
    w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'/'}));
    assert.equal(d.activeElement,q);
    q.value='Pet lifetime';
    q.oninput();
    assert.equal(d.querySelectorAll('.card').length,1);
    d.querySelector('[data-filter=archive]').click();
    d.querySelector('.empty button').click();
    assert.equal(d.querySelectorAll('.card').length,37);
    q.value='ＦＰＶ';
    q.oninput();
    assert.equal(d.querySelectorAll('.card').length,1);
    d.querySelector('#browse').onclick();
    assert.equal(d.querySelectorAll('.card').length,21);
    assert.equal(q.value,'');
    d.querySelector('.routes a[href="#lib"]').onclick();
    assert.equal(d.querySelectorAll('.card').length,37);
    const video=d.querySelector('video'),play=d.querySelector('#play');
    assert.equal(video.autoplay,false);
    video.play=async()=>{};
    video.load=()=>{};
    for(const button of d.querySelectorAll('[data-film]')){
      button.click();
      assert.equal(play.hidden,false);
      const id=button.dataset.film;
      assert.ok(video.src.endsWith('/demo/'+id+'.webm'));
      assert.equal(video.poster,button.querySelector('img').src);
      assert.equal(d.querySelector('#study').hash,'#'+id);
      assert.equal(new URL(d.querySelector('#use-film').href).searchParams.get('g'),id);
      await play.onclick();
      assert.equal(video.controls,true);
    }
    video.onended();
    assert.equal(video.controls,false);
    video.play=async()=>{throw Error('unsupported');};
    await play.onclick();
    assert.equal(play.hidden,false);
    assert.equal(d.querySelector('#media-error').hidden,false);
  });
}

test('local file galleries load their own content and ignore stale previews',async t=>{
  const {pathToFileURL,fileURLToPath}=require('node:url');
  for(const file of ['index.html','en/index.html','ja/templates.html']){
    const loads=[];
    class Files extends ResourceLoader {
      fetch(url) {
        if(!url.startsWith('file:')) return null;
        loads.push(fileURLToPath(url));
        return Promise.resolve(fs.readFileSync(fileURLToPath(url)));
      }
    }
    const home=path.join(docs,file);
    const {window:w}=new JSDOM(fs.readFileSync(home,'utf8'),{
      url:pathToFileURL(home).href,resources:new Files(),runScripts:'dangerously'
    });
    t.after(()=>w.close());
    await new Promise(resolve=>w.addEventListener('load',resolve));
    const d=w.document;
    const views=d.querySelectorAll('.card .view');
    assert.equal(views.length,37);
    await Promise.all([views[0].onclick(),views[6].onclick(),views[2].onclick()]);
    assert.equal(loads.filter(f=>f.endsWith(file.startsWith('ja/')?'ja/content.js':'library-content.js')).length,1);
    assert.equal(d.querySelector('#m-title').textContent,w.eval('ITEMS')[2].title);
    assert.ok(d.querySelector('#m-body h1'));
    for(const view of views) {
      await view.onclick();
      assert.ok(d.querySelector('#m-body h1,#m-body p'));
      for(const a of d.querySelectorAll('#m-body a[href^="file:"]')) {
        const target=fileURLToPath(a.href);
        assert.ok(target.startsWith(docs+path.sep) && fs.existsSync(target),target);
      }
    }
  }
});

test('Japanese gallery exposes all 37 entries with working sources, filters and destinations',async t=>{
  const {w,d,copies}=await open(t,'ja/templates.html');
  const entries=w.JA_ITEMS;
  assert.equal(entries.length,37);
  assert.equal(new Set(entries.map(x=>x.path)).size,37);
  assert.equal(d.querySelectorAll('.card').length,37);
  assert.equal(d.querySelectorAll('.apply').length,21);
  for(const [key,count] of Object.entries({template:27,edit:21,tools:6,method:4,archive:6,all:37})){
    d.querySelector('[data-filter='+key+']').click();
    assert.equal(d.querySelectorAll('.card').length,count);
  }
  for(const card of d.querySelectorAll('.card')){
    const copy=card.querySelector('.copy');
    const item=entries[copy.dataset.i];
    const article=new URL(card.querySelector('a').href);
    const page=fs.readFileSync(path.join(docs,article.pathname),'utf8');
    const text=fs.readFileSync(path.join(docs,'..',item.path),'utf8');
    const g=w.libraryCopy(item.path);
    if(g){
      const target=new URL(card.querySelector('.apply').href);
      assert.equal(target.pathname,'/ja/index.html');
      assert.equal(target.searchParams.get('g'),g.id);
      assert.equal(target.hash,'#prompt');
    }
    await copy.onclick();
    assert.equal(copies.pop(),g?.prompt || text);
    await card.querySelector('.view').onclick();
    assert.equal(d.querySelector('#m-lang').hidden,item.cat.includes('archive'));
    if(item.jaPage){
      assert.ok(article.hash && page.includes('id="'+article.hash.slice(1)+'"'),item.path);
      assert.equal(d.querySelector('#m-body').lang,'ja');
      assert.ok(d.querySelector('#m-body h1'),item.path);
      assert.equal(d.querySelector('#m-raw').href.split('/main/').pop(),item.path);
      if(g) {
        const plain=d.querySelector('#sample-text').textContent;
        assert.doesNotMatch(plain,/\{\{/);
        for(const v of g.vars)assert.ok(plain.includes(v.example));
        await d.querySelector('#m-negative').onclick();
        assert.equal(copies.pop(),g.negative);
      }
    }else{
      assert.ok(item.path.startsWith('prompts/'));
      assert.match(card.textContent,/中国語/);
    }
    await d.querySelector('#m-copy-all').onclick();
    assert.equal(copies.pop(),text);
    d.querySelector('#m-close').click();
  }
  for(const b of d.querySelectorAll('[data-film]')){
    b.click();
    const target=new URL(d.querySelector('#use-film').href);
    assert.equal(target.pathname,'/ja/index.html');
    assert.equal(target.searchParams.get('g'),b.dataset.film);
    assert.ok(fs.readFileSync(path.join(docs,'ja/watch.html'),'utf8').includes('id="'+b.dataset.film+'"'));
  }
});

test('every localized preview switches between the correct Chinese, English and Japanese sources',async t=>{
  const {d,w,copies}=await open(t,'en/index.html');
  const entries=w.eval('ITEMS');
  const japanese=w.JA_ITEMS.filter(i=>i.jaPage);
  assert.equal(japanese.length,31);
  assert.equal(new Set(japanese.map(i=>i.original)).size,31);
  for(const item of japanese) {
    const original=entries.findIndex(e=>e.path===item.original);
    assert.ok(original>=0,item.path);
    await d.querySelector('.copy[data-i="'+original+'"]').closest('.card').querySelector('.view').onclick();
    for(const [lang,file] of [['ja',item.path],['zh',item.original.replace(/\.md$/,'.zh.md')],['en',item.original]]){
      const b=d.querySelector('[data-l='+lang+']');
      assert.equal(b.hidden,false);
      await b.onclick();
      assert.equal(d.querySelector('#m-copy-all').disabled,false,file);
      await d.querySelector('#m-copy-all').onclick();
      assert.equal(copies.pop(),fs.readFileSync(path.join(docs,'..',file),'utf8'));
      if(lang==='ja' && item.path.startsWith('templates/ja/')) {
        assert.equal(new URL(d.querySelector('#use-current').href).pathname,'/ja/index.html');
      }
    }
    d.querySelector('#m-close').click();
  }
});

for (const file of ['index.html','en/index.html','ja/templates.html']) {
  test(file+' footer keeps creator, repository, lessons and all QR destinations distinct',async t=>{
    const {d}=await open(t,file);
    const footer=d.querySelector('#follow');
    assert.equal(footer.querySelector('.profile-link').href,'https://github.com/jnMetaCode');
    assert.equal(footer.querySelector('.repo-link').href,'https://github.com/jnMetaCode/ai-shortfilm-prompts');
    assert.equal(footer.querySelector('.x-code').href,'https://x.com/jnMetaCode');
    for (const host of ['aiolaola.com/course/ai-comic-drama','www.aiolaola.com/','ao.aiolaola.com/','sp.aiolaola.com/','os.aiolaola.com/'])
      assert.ok(footer.querySelector('a[href^="https://'+host+'"]'),host);
    for (const link of footer.querySelectorAll('a[target="_blank"]'))
      assert.ok(link.relList.contains('noopener'),link.href);
    assert.match(footer.querySelector('.legal').textContent,/MIT.*Mx-Shell/s);
    const codes=footer.querySelectorAll('.qr-row img');
    assert.equal(codes.length,3);
    for(const el of footer.querySelectorAll('.qr-zoom')){
      assert.equal(el.href,el.querySelector('img').src);
      assert.ok(d.getElementById(el.getAttribute('aria-describedby')));
    }
  });
  test(file+' account preview changes images and preserves ordinary link gestures',async t=>{
    const {w,d}=await open(t,file,w=>{
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;};
    });
    const box=d.querySelector('.qr-lightbox');
    const links=d.querySelectorAll('.qr-zoom');
    assert.equal(links.length,2);
    for (const [i,key] of [[0,'wechat'],[1,'douyin'],[0,'wechat']]){
      const link=links[i];
      const caption=d.getElementById(key+'-name');
      assert.equal(link.getAttribute('aria-haspopup'),'dialog');
      link.click();
      assert.equal(box.open,true);
      assert.equal(box.querySelector('img').src,link.href);
      assert.ok(link.href.endsWith('/assets/qr-'+key+'.jpg'));
      assert.equal(box.querySelector('a').href,link.href);
      assert.equal(box.querySelector('h2').textContent,caption.querySelector('b').textContent);
      assert.equal(box.querySelector('#qr-account').textContent,caption.querySelector('span').textContent);
      box.querySelector('img').click();
      assert.equal(box.open,true);
      box.click();
      assert.equal(box.open,false);
      let intercepted;
      link.addEventListener('click',e=>{intercepted=e.defaultPrevented;e.preventDefault();},{once:true});
      link.dispatchEvent(new w.MouseEvent('click',{metaKey:true,bubbles:true,cancelable:true}));
      assert.equal(intercepted,false);
      assert.equal(box.open,false);
    }
  });
}

test('editors return to explicit local gallery files and expose the creator',()=>{
  for (const [file,gallery] of [['build.html','index.html'],['en/build.html','index.html'],['ja/index.html','templates.html']]){
    const {window:w}=new JSDOM(fs.readFileSync(path.join(docs,file),'utf8'));
    assert.equal(w.document.querySelector('nav .brand').getAttribute('href'),gallery);
    assert.ok(w.document.querySelector('nav a[href="'+gallery+'#lib"]'));
    assert.equal(w.document.querySelector('footer .x-follow').href,'https://x.com/jnMetaCode');
    w.close();
  }
});

for (const file of ['index.html','en/index.html','ja/templates.html']) {
  test(file+' keeps gallery shortcuts visible and separate from the editor', async t=>{
    const {d}=await open(t,file);
    const editor=file.startsWith('ja/')?'index.html':'build.html';
    assert.equal(d.querySelector('.cta .open-builder').getAttribute('href'),editor+'#prompt');
    assert.equal(d.querySelector('.generator').getAttribute('href'),editor+'#prompt');
    assert.ok(d.querySelector('.cta a[href^="https://os.aiolaola.com/"]'));
    assert.ok(d.querySelector('.more-links a[href*="method"]'));
    assert.ok(d.querySelector('.cta a[href*="README"],.cta a[href$="#install"]'));
    assert.equal(d.querySelectorAll('.models span').length,10);
    assert.equal(d.querySelector('.start-links .primary').getAttribute('href'),editor+'?start=idea#screenplay');
    assert.ok(d.querySelector('.start-links a[href="'+editor+'#screenplay"]'));
    assert.ok(d.querySelector('.more-links a[href$="#storyboard"]'));
    assert.ok(d.querySelector('.more-links a[href*="demo=script"]'));
    assert.equal(d.querySelectorAll('.hero > .cinema [data-film]').length,3);
    assert.equal(d.querySelector('.cinema video').autoplay,false);
    d.querySelector('#browse').onclick();
    assert.equal(d.querySelectorAll('.card').length,21);
    d.querySelector('.browse-all').onclick();
    assert.equal(d.querySelectorAll('.template .card').length,27);
    assert.equal(d.querySelectorAll('.card .page').length,37);
    assert.equal(d.querySelectorAll('.archive .license').length,0);
    for (const card of d.querySelectorAll('.card')) {
      assert.equal(card.querySelector('.page').href, card.querySelector('h4 a').href);
      assert.ok(card.querySelector('.view') && card.querySelector('.copy'));
    }
  });
}
