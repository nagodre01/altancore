import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startServer} from './server.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const {server,url}=await startServer();
let browser;
try {
 const options={headless:true,args:['--no-sandbox']};
 if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
 browser=await chromium.launch(options);
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();
 const errors=[],externalRequests=[];
 page.on('request',r=>{if(!r.url().startsWith(url+'/')&&!r.url().startsWith('data:'))externalRequests.push(r.url())});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/',{waitUntil:'load'});
 await page.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree');
 assert.equal(await page.locator('#yearTabs [role=tab]').count(),6);
 assert.equal(await page.locator('#caseGrid .case-card').count(),6);
 await page.locator('#moreCases').click();assert.equal(await page.locator('#caseGrid .case-card').count(),9);
 await page.locator('#moreDocs').click();await page.locator('#moreDocs').click();assert.equal(await page.locator('#docGrid .doc-card').count(),22);
 assert.equal(await page.locator('#networkNodes [data-node]').count(),7);
 assert.equal(await page.locator('#tree [data-group]').count(),4);
 assert.equal(await page.locator('#acLoadStatus').isVisible(),false);
 await page.locator('#nextScene').click();assert.match(await page.locator('#sceneCounter').innerText(),/2 \/ 6/);
 await page.locator('#search').fill('Sayıştay');assert.match(await page.locator('#resultCount').innerText(),/kaynak kaydı/);
 await page.locator('#reset').click();assert.match(await page.locator('#resultCount').innerText(),/22 kaynak/);
 await page.locator('#caseGrid [data-case]').first().click();assert.equal(await page.locator('#detailDialog').isVisible(),true);
 await page.locator('#closeDetail').click();
 await page.locator('#shareTop').click();assert.equal(await page.locator('#shareDialog').isVisible(),true);await page.locator('#closeShare').click();
 assert.equal(await page.locator('#visitStatus, #visitCount, .visit-counter').count(),0,'Legacy counter must not render');
 // Local video playback/metadata and correct delivery with Range requests.
 await page.locator('#film').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.getElementById('film').readyState>=1,undefined,{timeout:15000});
 const dur=await page.locator('#film').evaluate(v=>v.duration);
 assert(dur>380&&dur<390);
 await page.locator('.source-details').filter({hasText:'Çizgi roman anlatımı'}).locator('summary').click();
 await page.locator('.source-details video').evaluate(v=>v.load());
 await page.waitForFunction(()=>document.querySelector('.source-details video').readyState>=1,undefined,{timeout:15000});
 assert((await page.locator('.source-details video').evaluate(v=>v.duration))>800);
 // Deep-link modal and document source viewer.
 await page.goto(url+'/?belge=D-01',{waitUntil:'load'});
 await page.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree');
 const hasDetail=await page.locator('#detailDialog').isVisible();
 assert(hasDetail,'Deep-link document should open its dialog');
 await page.locator('#closeDetail').click();
 await page.locator('#tree .refs button').first().click();
 await page.locator('#tree bc-reader').waitFor({state:'attached'});
 await page.waitForFunction(()=>['ready','link'].includes(document.querySelector('#tree bc-reader')?.dataset.state),undefined,{timeout:15000});
 await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
 fs.mkdirSync('test-results',{recursive:true});
 await page.screenshot({path:'test-results/desktop.png'});
 await page.getByRole('link',{name:'AltanAI — geliştirme aşamasında'}).click();
 await page.getByRole('heading',{name:'Geliştirme aşamasında'}).waitFor();
 await page.screenshot({path:'test-results/altanai.png'});
 for(const width of [390,320]){
   const mobile=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   mobile.on('pageerror',e=>errors.push(e.message));
   await mobile.goto(url+'/',{waitUntil:'load'});
   await mobile.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree');
   assert(await mobile.locator('.social-altanai').isVisible());
   const dimensions=await mobile.locator('.topbar').evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));
   assert(dimensions.scroll<=dimensions.client+1,'Header overflows at '+width+'px');
   await mobile.locator('#menuBtn').click();assert(await mobile.locator('#nav').isVisible());
   await mobile.locator('#menuBtn').click();
   await mobile.screenshot({path:'test-results/mobile-'+width+'.png'});
   await mobile.getByRole('link',{name:'AltanAI — geliştirme aşamasında'}).click();
   await mobile.getByRole('heading',{name:'Geliştirme aşamasında'}).waitFor();
   await mobile.close();
 }
 // Fault injection verifies graceful degradation and independent menus.
 for(const [file,ready] of [['investigation.js','base,tree'],['map.js','base,research']]){
   const broken=await browser.newPage();
   await broken.route('**/data/'+file+'?*',route=>route.abort());
   await broken.goto(url+'/',{waitUntil:'load'});
   await broken.waitForFunction(expected=>document.documentElement.dataset.acReady===expected,ready);
   assert(await broken.locator('#acLoadStatus').isVisible());
   await broken.locator('#shareTop').click();assert(await broken.locator('#shareDialog').isVisible());
   await broken.close();
 }
 assert.deepEqual(errors,[],'Unexpected client-side exceptions');
 assert.deepEqual(externalRequests,[],'Site must operate without external background requests');
 console.log('PASS browser: desktop, 390/320 px mobile, sections, search, share, videos, deep-link, reader, AltanAI, fault injection.');
} finally {
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
