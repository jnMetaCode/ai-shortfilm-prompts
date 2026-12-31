const {JSDOM,ResourceLoader,VirtualConsole}=require("jsdom"),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
// Exercise only trusted local builds. No remote assets are fetched.
const pack=path.resolve(process.argv[2] || 'dist/offline-studio');
class Local extends ResourceLoader {
 fetch(url) {
  if (!url.startsWith('file:')) throw Error('External asset '+url);
  const file=fileURLToPath(url);
  if (!file.startsWith(pack+'/'))throw Error(file);
  return Promise.resolve(fs.readFileSync(file));
 }
}
const errors=[];
async function load(url,mobile) {
 const {window:w}=new JSDOM(fs.readFileSync(fileURLToPath(url),'utf8'),{url:url.href,resources:new Local(),runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push([url.href.slice(pack.length+7),e.message.slice(0,100)])),beforeParse:w=>{
   w.matchMedia=()=>({matches:mobile});w.TextEncoder=TextEncoder;w.Blob=Blob;
   w.HTMLElement.prototype.scrollIntoView=()=>{};
   w.confirm=()=>true;
   w.URL.createObjectURL=()=> 'blob:mock';w.URL.revokeObjectURL=()=>{};
   w.HTMLAnchorElement.prototype.click=()=>{};
 }});
 await new Promise(resolve=>w.addEventListener('load',resolve));
 return w;
}
// Opening a shipped exercise and immediately exporting it must preserve the entire project.
async function roundTripExamples() {
 const editors={'zh-CN':'build.html',en:'en/build.html',ja:'ja/index.html'};
 let count=0;
 for (const file of fs.readdirSync(pack,{recursive:true}).filter(f=>f.endsWith('.json'))) {
  const raw=fs.readFileSync(path.join(pack,file)),input=JSON.parse(raw);
  if (input.type!=='shortfilm') continue;
  const url=pathToFileURL(path.join(pack,'shortfilm-kit/docs',editors[input.lang]));
  const w=await load(url,false);
  try {
   const field=w.document.getElementById('project-file'),blobs=[];
   w.URL.createObjectURL=blob=>{blobs.push(blob);return 'blob:mock';};
   Object.defineProperty(field,'files',{value:[new Blob([raw])]});
   await field.onchange();
   w.document.getElementById('export-project').click();
   assert.equal(blobs.length,1,'Export failed for '+file);
   assert.deepEqual(JSON.parse(await blobs[0].text()),input,'Project changed on export: '+file);
   count++;
  } finally { w.close(); }
 }
 assert.equal(count,18,'Check the sample project inventory');
 console.log('projects imported and re-exported unchanged',count);
}
// Compare the clipboard payload from each shipped card with its own detail page.
async function checkCatalogue(w) {
 const cards=[...w.document.querySelectorAll('.resource')];
 assert.equal(cards.length,37);
 assert.equal(new Set(cards.map(c=>c.dataset.id)).size,37);
 const copies=[];
 const clipboard={writeText:async text=>copies.push(text)};
 w.navigator.clipboard=clipboard;
 for (const card of cards) {
  const url=new URL(card.querySelector('.page').href);
  await card.querySelector('[data-copy]').onclick();
  const text=copies.pop();
  assert.ok(text?.trim(),card.dataset.id);
  const page=await load(url,false);
  try {
   if (url.hash) {
    const section=page.document.getElementById(url.hash.slice(1));
    assert.ok(section,url.href);
    if (card.querySelector('.use')) {
     assert.equal(section.querySelector('pre').textContent,text,card.dataset.id);
    }
   } else {
    page.navigator.clipboard=clipboard;
    await page.document.getElementById(card.querySelector('.use')?'copyPrompt':'copyAll').onclick();
    assert.equal(copies.pop(),text,card.dataset.id);
   }
  } finally {page.close();}
 }
 console.log(w.document.documentElement.lang,'resources checked',cards.length);
}
(async()=>{
 await roundTripExamples();
 const pages=['START.html','shortfilm-kit/docs/index.html','shortfilm-kit/docs/en/index.html','shortfilm-kit/docs/ja/templates.html'];
 const links=new Set();
 for(const f of pages){
  const w=await load(pathToFileURL(path.join(pack,f)),false);
  if (f!=='START.html') await checkCatalogue(w);
  for (const a of w.document.querySelectorAll('a[href]')) if(a.href.includes('/docs/') && /\/(build|watch|ja\/index)\.html/.test(a.href)) links.add(a.href);
  w.close();
 }
 for(const mobile of [false,true]){
  let templates=0;
  for(const link of links) {
   const url=new URL(link),w=await load(url,mobile),d=w.document;
   const $=id=>d.getElementById(id), q=url.searchParams;
   try{
    if(url.pathname.endsWith('/watch.html')){
     if (url.hash) assert.ok($(url.hash.slice(1)));
    }else{
     const tab=d.body.dataset.desk;
     if (!tab) throw Error('no workspace');
     if(url.hash)assert.equal(tab,url.hash.slice(1));
     if(q.has('g')) assert.equal($('desk-genre').value,q.get('g'));
     if(q.get('start')==='idea') assert.ok($('script-idea').open);
     if(q.has('recap'))assert.ok($('desk-quality').classList.contains('is-demo'));
     if(q.has('recommend'))assert.ok($('lesson-recommendations').open);
     if(q.has('portfolio'))assert.ok($('desk-portfolio').classList.contains('is-demo'));
     if(q.has('g')&&url.hash==='#prompt'){
      templates++;
      const output=$('output') || $('full-text');
      assert.ok((output.value || output.textContent).trim() && !output.closest('.desk-off,[hidden]'));
      $('board-example').click();
      assert.equal($('board-strip').children.length,3);
      if($('board-checks').querySelectorAll('button').length) throw Error('example has findings');
     }
     for(const panel of ['home','screenplay','cast','storyboard','prompt','review','versions']){
      $('desk-'+panel+'-tab').click();assert.equal(d.body.dataset.desk,panel);
     }
    }
   }catch(e){errors.push([link.slice(pack.length+7),e.message.slice(0,110)]);}
   w.close();
  }
  assert.equal(templates,63);
  console.log(mobile?'mobile branch':'desktop branch',links.size,templates,'errors',errors.length);
 }
 console.log(errors.slice(0,6));if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
