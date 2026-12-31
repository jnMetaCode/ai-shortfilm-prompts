// Optional Playwright regression check for the served HTML and CSS, including file://.
const {chromium, firefox, webkit}=require('playwright');
const {pathToFileURL,fileURLToPath}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const docs=pathToFileURL(path.resolve(__dirname,'../docs')+path.sep);

// Emulate a static host that ignores Range requests and serves the whole WebM.
async function checkHostedClips(page, gallery, editor){
  const site='https://shortfilm.test/';
  await page.route(site+'**',route=>{
    const url=new URL(route.request().url());
    const file=new URL(url.pathname.slice(1),docs);
    if(!file.href.startsWith(docs.href)) return route.abort();
    return route.fulfill({status:200,path:fileURLToPath(file)});
  });
  await page.goto(new URL(gallery.replace(/[^/]+$/, 'watch.html'),site).href);
  const section=page.locator('#product-commercial');
  const buttons=section.locator('.frame-times button');
  await buttons.nth(1).evaluate(b=>{b.click();b.nextElementSibling.click()});
  const target=Number(await section.locator('[data-at]').nth(2).getAttribute('data-at'));
  await page.waitForFunction(t=>{
    const v=document.querySelector('#product-commercial video');
    return !v.seeking && v.readyState>=2 && Math.abs(v.currentTime-t)<.04;
  },target);
  assert.equal(await buttons.nth(2).getAttribute('aria-pressed'),'true');
  await page.locator('#store').scrollIntoViewIfNeeded();
  await page.locator('#store .transport button:last-child').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('#store video')].every(v=>
    !v.seeking && v.readyState>=2 && Math.abs(v.currentTime/v.duration-.85)<.01));
  const review=await section.locator('.practice a').last().getAttribute('href');
  assert.ok(review.startsWith(path.basename(editor)+'?'));
  await page.goto(new URL(review,page.url()).href);
  await page.waitForFunction(()=>{
    const v=document.getElementById('review-video');
    const cue=window.FILM_STUDIES['product-commercial'].at;
    return !v.seeking && v.readyState>=2 && Math.abs(v.currentTime-cue)<.04;
  }).catch(async error=>{
    const state=await page.locator('#review-video').evaluate(v=>({
      time:v.currentTime, ready:v.readyState, seeking:v.seeking, error:v.error?.message
    }));
    throw new Error(editor+' review '+JSON.stringify(state),{cause:error});
  });
}

async function check(engine){
  const browser=await engine.launch();
  try {
    const errors=[];
    for(const [gallery,editor] of [['index.html','build.html'],['en/index.html','en/build.html'],['ja/templates.html','ja/index.html']]){
      // Isolate media decoders and navigation history across languages.
      const page=await browser.newPage();
      page.setDefaultTimeout(6000);
      await page.route(/^https?:/,r=>r.abort());
      page.on('pageerror',e=>errors.push(e.message));
      for(const file of [gallery,editor]){
        await page.goto(new URL(file,docs).href);
        await page.waitForSelector(file===gallery?'.card':'#desk-tabs');
        for(const width of [320,375,381,390,421,480,600,601,768,940,941,1024,1101,1171,1251,1366,1440]){
          await page.setViewportSize({width,height:844});
          if(file===gallery) await page.waitForSelector(width>940?'.nav-search #q':'.library-head #q');
          const problems=await page.evaluate(()=>{
            const broken=[];
            if(document.documentElement.scrollWidth>innerWidth+1) broken.push('page overflow');
            const tabs=document.querySelector('#desk-tabs');
            if(tabs && tabs.scrollWidth>tabs.clientWidth+1) broken.push('hidden workspaces');
            const oneRow=(elements,name)=>{
              const items=Array.from(elements,e=>e.getBoundingClientRect());
              if(items.length && Math.max(...items.map(r=>r.top))>=Math.min(...items.map(r=>r.bottom))) broken.push(name);
            };
            for(const selector of ['.nav-in .brand,.nav-in .social','.nav-in .routes a,.languages a,#find','.start-links a']){
              oneRow(document.querySelectorAll(selector),selector);
            }
            if(document.querySelector('#board')){
              for(const el of document.querySelectorAll('.nav-in,.card-meta,.actions,.start-links,.cta,.intro,.cinema,.film-switch,.shortcuts')){
                if(el.scrollWidth>el.clientWidth+1) broken.push(el.className+' overflow');
              }
              const intro=document.querySelector('.intro').getBoundingClientRect();
              const reel=document.querySelector('.cinema').getBoundingClientRect();
              if(!reel.width || !reel.height) broken.push('hidden inline player');
              if(innerWidth<=940 && reel.top<intro.bottom) broken.push('player overlaps intro');
              if(innerWidth>940){
                if(intro.right>reel.left || reel.top>=intro.bottom || intro.top>=reel.bottom) broken.push('expected side-by-side hero');
                const side=document.querySelector('.side').getBoundingClientRect();
                if(side.right>document.querySelector('#board').getBoundingClientRect().left) broken.push('sidebar overlaps cards');
              }
            }
            for(const row of document.querySelectorAll('.card .actions')) oneRow(row.children,'card actions');
            return broken;
          });
          assert.deepEqual(problems,[],file+' at '+width);
        }
        if(file===editor) continue;
        await page.fill('#q','product-commercial');
        await page.waitForSelector('.card .apply');
        assert.equal(await page.locator('.card').count(),1);
        await page.setViewportSize({width:320,height:720});
        await page.waitForSelector('.library-head #q');
        assert.equal(await page.inputValue('#q'),'product-commercial');
        await page.click('.browse-all');
        assert.equal(await page.locator('.card').count(),37);
        const video=page.locator('.cinema video');
        assert.ok(await video.isVisible());
        assert.ok(await video.evaluate(v=>v.paused));
        await page.click('[data-film=product-commercial]');
        await page.click('#play');
        await page.waitForFunction(()=>document.querySelector('.cinema video').currentTime>0);
        await page.click('[data-film=drone-fpv]');
        assert.ok(await video.evaluate(v=>v.paused && v.src.endsWith('/drone-fpv.webm')));
        assert.ok(await page.locator('#play').isVisible());
        assert.equal(await page.locator('#study').getAttribute('href'),'watch.html#drone-fpv');
        assert.ok((await page.locator('#use-film').getAttribute('href')).endsWith('?g=drone-fpv#prompt'));
        await page.click('#find');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'q');
        await page.click('[data-filter=clips]');
        const links=page.locator('.clip-link');
        assert.equal(await links.count(),6);
        for(const img of await links.locator('img').all()){
          await img.scrollIntoViewIfNeeded();
          await img.evaluate(el=>el.decode());
        }
        await page.locator('.card .view').first().click();
        for(const lang of ['zh','en','ja']){
          await page.click('[data-l='+lang+']');
          await page.waitForSelector('#m-body[lang='+lang+'] h1');
          assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1),file+' '+lang);
        }
        await page.click('#m-close');
        await page.fill('#q','product-commercial');
        await links.click();
        await page.waitForSelector('#product-commercial video');
        for (const link of await page.locator('nav a[lang]').all()) {
          assert.ok((await link.getAttribute('href')).endsWith('#product-commercial'));
        }
        for (const section of await page.locator('section').all()) {
          const id=await section.getAttribute('id');
          const times=section.locator('[data-at]');
          const shortcuts=section.locator('.frame-times button');
          for (const i of [2,0,3,1]) {
            const cue=times.nth(i);
            const seconds=Number(await cue.getAttribute('data-at'));
            if (i===2) await cue.click();
            else await shortcuts.nth(i).click();
            await page.waitForFunction(([id,seconds])=>{
              const video=document.getElementById(id).querySelector('video');
              return !video.seeking && video.readyState>=2 && Math.abs(video.currentTime-seconds)<.04;
            },[id,seconds]).catch(async error=>{
              const state=await section.locator('video').first().evaluate(v=>({
                time:v.currentTime, ready:v.readyState, seeking:v.seeking, error:v.error?.message
              }));
              throw new Error(gallery+' '+id+' @ '+seconds+'s '+JSON.stringify(state),{cause:error});
            });
            assert.equal(await shortcuts.nth(i).getAttribute('aria-pressed'),'true',id);
            const note=section.locator('.frame-note p');
            assert.equal(await note.textContent(),await section.locator('li').nth(i).locator('p').textContent());
            assert.ok(await note.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1),id);
          }
        }
        await page.goBack();
        await page.waitForSelector('#q');
        assert.equal(await page.inputValue('#q'),'product-commercial');
        assert.equal(await page.locator('[data-filter=clips]').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.card').count(),1);
        console.log(engine.name(),gallery,editor,'OK');
      }
      await checkHostedClips(page,gallery,editor);
      console.log(engine.name(),gallery,'HTTP 200 video seeks OK');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
const engines={chromium,firefox,webkit};
check(engines[process.argv[2] || 'chromium']).catch(e=>{console.error(e);process.exitCode=1;});
