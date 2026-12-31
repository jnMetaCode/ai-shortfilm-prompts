// Build an isolated package. Exercise the actual file pages without a server.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'shortfilm-home-'));
const docs=path.join(temp,'shortfilm-kit/docs');
const start=path.join(temp,'START.html');
test.before(()=>{
  for (const sub of ['assets','en','ja']) fs.mkdirSync(path.join(docs,sub),{recursive:true});
  for (const name of ['assets/builder-data.js','ja/genres.js'])
    fs.copyFileSync(path.join(root,'docs',name),path.join(docs,name));
  fs.mkdirSync(path.join(docs,'p'));
  fs.writeFileSync(path.join(docs,'p','test.html'),
    '<a href="../en/">Library</a><a href="../en/#lib">Library</a><a href="https://example.org/">External</a>');
  execFileSync('python3',[path.join(root,'scripts/offline/build.py'),docs,'--start',start]);
});
test.after(()=>fs.rmSync(temp,{force:true,recursive:true}));
function setup(t,file) {
  const dom=new JSDOM(fs.readFileSync(file,'utf8'),{url:'file://'+file,runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const {window:w}=dom, d=w.document;
  const $=id=>d.getElementById(id);
  w.eval(fs.readFileSync(path.join(docs,'assets/home.js'),'utf8'));
  assert.equal(d.querySelectorAll('h1').length>0,true);
  assert.equal(d.querySelectorAll('script[src^="http"],link[href^="http"],img[src^="http"]').length,0);
  const player=$('player'),video=d.querySelector('video');
  player.showModal=()=>{player.open=true;};
  player.close=()=>{player.open=false;player.onclose();};
  video.play=async()=>{};
  video.pause=video.load=()=>{};
  d.querySelector('[data-film]').click();
  assert.ok(player.open && video.src.endsWith('.webm'));
  $('close-film').click();
  assert.ok(!player.open && !video.hasAttribute('src'));
  return {w,d,$};
}
test('offline practice page exposes all resources and keeps instructions collapsed',t=>{
  const {d,$}=setup(t,start);
  assert.equal($('lib').children.length,9);
  assert.equal(d.querySelectorAll('details[open]').length,0);
  assert.equal(d.querySelectorAll('a[href^="examples/portfolio-"]').length,9);
  d.querySelector('[data-filter=budget]').click();
  assert.equal($('count').textContent,'03');
  d.querySelector('.lesson summary').click();
  assert.ok(d.querySelector('.lesson details').open);
  assert.ok(d.querySelector('a[href*="start=idea"]'));
});
for (const file of ['index.html','en/index.html','ja/templates.html']) {
  test(file+' offline catalogue filters, searches, switches featured clips and links 21 genres',t=>{
    const {d,w,$}=setup(t,path.join(docs,file));
    assert.equal(new Set([...d.querySelectorAll('#lib .use')].map(a=>a.href)).size,21);
    const active=()=>d.querySelector('[data-feature]:not([hidden]) a').href;
    assert.match(active(),/pet-lifetime-narrative/);
    $('prev').click();assert.match(active(),/drone-fpv/);
    $('next').click();$('next').click();assert.match(active(),/product-commercial/);
    const find=q=>{$('query').value=q;$('query').dispatchEvent(new w.Event('input'));};
    const select=value=>{$('genre-filter').value=value;$('genre-filter').onchange();};
    for(const [key,n] of [['template',27],['method',4],['archive',6],['',37]]){
      d.querySelector('[data-filter="'+key+'"]').click();
      assert.equal(d.querySelectorAll('.resource:not([hidden])').length,n);
    }
    for(const [key,n] of [['emotion',3],['viral',12],['tools',6],['product',4]]){
      select(key);assert.equal(d.querySelectorAll('.resource:not([hidden])').length,n);
    }
    find('ＦＰＶ');
    assert.ok(!$('empty').hidden);
    $('reset').click();assert.equal($('count').textContent,'37');
    find('fpv');assert.equal($('count').textContent,'01');
    d.querySelector('a[href="#topics"]').click();assert.ok($('topics').open);
    assert.equal($('topics').querySelectorAll('a').length,12);
  });
  test(file+' preserves all original resources, preview text and clipboard fallback',async t=>{
    const {d,w,$}=setup(t,path.join(docs,file));
    const lang=file.split('/')[0]==='index.html'?'zh':file.split('/')[0];
    const data=fs.readFileSync(path.join(docs,lang==='ja'?'ja/genres.js':'assets/builder-data.js'),'utf8');
    w.eval(data);
    const genres=w.JA_GENRES || w.BUILDER_DATA[lang];
    const original=fs.readFileSync(path.join(root,'docs',lang==='zh'?'index.html':'en/index.html'),'utf8');
    const paths=[...original.split('const ITEMS = [')[1].split('];')[0].matchAll(/path:"([^"]+)"/g)].map(m=>m[1]);
    assert.equal(paths.length,37);
    assert.equal(new Set([...d.querySelectorAll('#lib .page')].map(a=>a.href)).size,37);
    const copies=[];
    w.navigator.clipboard={writeText:async str=>copies.push(str)};
    const reader=$('reader');
    reader.showModal=()=>{reader.open=true;};
    reader.close=()=>{reader.open=false;reader.onclose();};
    for (const source of paths) {
      const key=path.basename(source).split('.')[0].toLowerCase();
      const card=d.querySelector('[data-id="'+key+'"]');
      assert.ok(card,key);
      const genre=genres.find(g=>g.id===key);
      const local=lang==='ja' && {methodology:'methodology.ja.md','project-planner':'templates/project-planner.ja.md'}[key];
      let expected=genre?.prompt || fs.readFileSync(path.join(root,local || source),'utf8');
      assert.ok(expected.trim() && card.querySelector('p').textContent.trim());
      assert.equal(!!card.querySelector('.use'),!!genre);
      card.querySelector('[data-preview]').click();
      assert.ok(reader.open);
      if (genre?.vars.length) {
        let example=expected;
        for (const v of genre.vars) example=example.replaceAll('{{'+v.name+'}}',v.example);
        assert.ok(!example.includes('{{'));
        if (lang==='ja') expected=example.replace(/^(\d · .+)\n\n/gm,'$1\n');
        else {
          assert.ok($('show-example').checked);
          assert.equal($('read-text').value,example);
          await $('read-copy').onclick();
          assert.equal(copies.pop(),example);
          $('show-example').click();
        }
      }
      assert.equal($('read-text').value,expected,key);
      assert.equal($('read-page').href,card.querySelector('.page').href);
      $('read-close').click();
      await card.querySelector('[data-copy]').onclick();
      assert.equal(copies.pop(),expected,key);
    }
    w.navigator.clipboard.writeText=async()=>{throw Error('denied');};
    await d.querySelector('[data-id=methodology] [data-copy]').onclick();
    assert.ok(reader.open && !$('read-help').hidden);
    assert.equal($('read-text').selectionEnd,$('read-text').value.length);
    assert.equal($('read-text').selectionStart,0);
  });
}


test('local archive links resolve to files with their fragments intact',()=>{
  assert.equal(fs.readFileSync(path.join(docs,'p','test.html'),'utf8'),
    '<a href="../en/index.html">Library</a><a href="../en/index.html#lib">Library</a><a href="https://example.org/">External</a>');
});

test('offline player exposes a recovery link and ignores old playback failures',async t=>{
  const {d,$}=setup(t,start);
  const player=$('player'),video=player.querySelector('video');
  let rejectOld;
  video.play=()=>new Promise((_,reject)=>{rejectOld=reject;});
  const btn=d.querySelector('[data-film]');
  btn.click();
  $('close-film').click();
  video.play=async()=>{};
  btn.click();
  rejectOld(new Error('closed'));
  await Promise.resolve();
  assert.ok($('film-error').hidden);
  video.dispatchEvent(new d.defaultView.Event('error'));
  assert.ok(!$('film-error').hidden);
  assert.equal($('film-file').getAttribute('href'),btn.dataset.film);
  video.dispatchEvent(new d.defaultView.Event('playing'));
  assert.ok($('film-error').hidden);
  $('close-film').click();
  assert.ok(!$('film-file').hasAttribute('href'));
});

test('home and all catalogues retain visible navigation, credits and both QR codes',t=>{
  for(const file of [start,...['index.html','en/index.html','ja/templates.html'].map(f=>path.join(docs,f))]){
    const {d}=setup(t,file);
    const direct=(area,href)=>{
      const a=d.querySelector(area+' a[href="'+href+'"]');
      assert.ok(a && !a.closest('details,[hidden]'),area+' '+href);
      return a;
    };
    for(const area of ['header','footer']){
      assert.ok(direct(area,'https://x.com/jnMetaCode').relList.contains('noopener'));
      direct(area,'https://github.com/jnMetaCode/ai-shortfilm-prompts');
      for(const host of ['www.aiolaola.com','ao.aiolaola.com','sp.aiolaola.com']) direct(area,'https://'+host+'/');
    }
    direct('header','https://prompts.aiolaola.com/');
    direct('footer','https://github.com/jnMetaCode');
    assert.equal(d.querySelectorAll('footer .codes img').length,2);
    assert.equal(d.querySelector('footer .codes').closest('details,[hidden]'),null);
  }
});
