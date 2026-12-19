import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const base=(process.argv[2]||'https://after-the-last-page.pages.dev').replace(/\/$/,'');
const paths=['/','/books.html','/search.html','/authors.html','/authors/rebecca-yarros.html','/series.html','/books/wing.html','/news.html','/editorial.html','/journal/stormside.html','/quizzes.html','/club.html','/room.html','/shop.html','/videos.html','/events.html','/curation.html','/moderate.html','/editor-studio.html'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const width of [320,360,390,430,768,1280]){
  const context=await browser.newContext({viewport:{width,height:850},deviceScaleFactor:1,isMobile:width<680,hasTouch:width<680});
  const page=await context.newPage();
  for(const path of paths){
   await page.goto(base+path,{waitUntil:'domcontentloaded'});
   await page.locator('main').waitFor();
   const sizes=await page.evaluate(()=>({body:document.documentElement.scrollWidth,viewport:window.innerWidth}));
   assert.ok(sizes.body<=sizes.viewport+2,path+' at '+width+' overflows: '+JSON.stringify(sizes));
   if(path==='/'){
     if(width<=760){await page.locator('#nav-toggle').click();assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'true');await page.locator('#nav-toggle').click();}
     assert.equal(await page.locator('.radar-book').count(),6);
     const rail=await page.locator('.radar-rail').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
     if(width<=430)assert.ok(rail.scroll>rail.width,'Mobile books should be horizontally browsable');
     await page.locator('#start').click();assert.ok(await page.locator('#quiz-heading').isVisible());
     await page.locator('.choices button').first().click();
     assert.match(await page.locator('#quiz-box .kicker').textContent(),/QUESTION 2/);
     await page.locator('a[href="/books.html?trope=Enemies%20to%20lovers#shelf"]').click();
     await page.locator('#trope').waitFor();assert.equal(await page.locator('#trope').inputValue(),'Enemies to lovers');
     await page.locator('#clear').click();assert.equal(await page.locator('#trope').inputValue(),'');
    }
  }
  await page.goto(base+'/');await page.locator('#theme-toggle').click();
  const theme=await page.locator('html').getAttribute('data-theme');await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  await context.close();console.log(width+'px passed navigation, layout, theme checks');
 }
}finally{await browser.close();}
