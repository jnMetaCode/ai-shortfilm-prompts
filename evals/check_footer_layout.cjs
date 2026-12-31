// Optional browser check, separate from the jsdom suite. No public site required.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function check(){
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.route(/^https?:/,route=>route.abort());
    for (const file of ['index.html','en/index.html','ja/templates.html']){
      const home=pathToFileURL(path.resolve(__dirname,'../docs',file));
      await page.goto(home.href+'#follow');
      for(const width of [320,375,600,768,1000,1001,1280,1480]){
        const context=file+' at '+width;
        await page.setViewportSize({width,height:850});
        const row=page.locator('footer .qr-row');
        await row.scrollIntoViewIfNeeded();
        const geometry=await row.evaluate(async el=>{
          const imgs=[...el.querySelectorAll('img')];
          await Promise.all(imgs.map(img=>img.decode()));
          await document.fonts.ready;
          const boxes=selector=>Array.from(el.querySelectorAll(selector),node=>{
            const {top,width,height}=node.getBoundingClientRect();
            return {top,width,height};
          });
          const overflow=[...el.closest('footer').querySelectorAll('a, img, h2, figcaption')].some(node=>{
            const rect=node.getBoundingClientRect();
            return rect.left < -1 || rect.right > document.documentElement.clientWidth+1;
          });
          return {overflow,images:boxes('img'),labels:boxes('b')};
        });
        assert.equal(geometry.overflow,false,context);
        for(const group of [geometry.images,geometry.labels]){
          assert.equal(group.length,3,context);
          assert.ok(group.every(b=>Math.abs(b.top-group[0].top)<1),context);
        }
        assert.ok(geometry.images.every(b=>b.width>80 && Math.abs(b.height-b.width)<1),context);
        const zoom=page.locator('.qr-zoom').last();
        await zoom.focus();
        await page.keyboard.press('Enter');
        const dialog=page.locator('.qr-lightbox[open]');
        await dialog.waitFor({timeout:3000});
        await dialog.locator('img').evaluate(img=>img.decode());
        assert.match(await dialog.locator('img').getAttribute('src'),/qr-douyin\.jpg$/);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden',timeout:3000});
        assert.ok(await zoom.evaluate(el=>document.activeElement===el),context);
        console.log('OK',context);
      }
    }
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
