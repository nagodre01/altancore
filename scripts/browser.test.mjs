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
 async function checkWelcome(tab){
   const button=tab.locator('.lk-btn'), video=tab.locator('#lk-welcome');
   const bounds=await video.boundingBox();
   assert(bounds && bounds.x>=0 && bounds.x+bounds.width<=tab.viewportSize().width+1);
   assert(await video.evaluate(v=>v.paused));
   await button.click();
   await tab.waitForFunction(()=>document.getElementById('lk-welcome').currentTime>0.3);
   assert(Math.abs(await video.evaluate(v=>v.duration)-15)<0.1);
   await tab.waitForFunction(()=>document.querySelector('#lk-welcome track').readyState===2);
   await button.click();
   assert(await video.evaluate(v=>v.paused));
   await video.evaluate(v=>v.currentTime=14.6);
   await button.click();
   await tab.waitForFunction(()=>document.getElementById('lk-welcome').ended);
   await button.click();
   await tab.waitForFunction(()=>document.getElementById('lk-welcome').currentTime<2);
   await video.evaluate(v=>v.pause());
   await tab.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 }
 await checkWelcome(page);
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
   await checkWelcome(mobile);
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
 // Exercise the consent flow at the actual production hostname without
 // contacting it or Google. The production config is exercised when enabled;
 // the fallback synthetic config and mocked Google tag never transmit real data.
 const configSource=fs.readFileSync('public/analytics-config.js','utf8');
 const configuredId=configSource.match(/measurementId:\s*'([^']*)'/)?.[1];
 const configEnabled=/enabled:\s*true/.test(configSource);
 const expectedId=configEnabled?configuredId:'G-TEST123456';
 const analyticsContext=await browser.newContext({viewport:{width:390,height:844}});
 const analyticsPage=await analyticsContext.newPage();
 const analyticsErrors=[],googleRequests=[],unexpectedRequests=[];
 analyticsPage.on('pageerror',e=>analyticsErrors.push(e.message));
 await analyticsContext.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin==='https://altancore.com'){
     if(u.pathname==='/analytics-config.js'&&!configEnabled){
       return route.fulfill({status:200,contentType:'application/javascript',body:"window.AC_ANALYTICS_CONFIG=Object.freeze({enabled:true,measurementId:'G-TEST123456',consentVersion:1});"});
     }
     const response=await route.fetch({url:url+u.pathname+u.search});
     return route.fulfill({response});
   }
   if(u.origin==='https://www.googletagmanager.com'&&u.pathname==='/gtag/js'){
     googleRequests.push(u.href);
     return route.fulfill({status:200,contentType:'application/javascript',body:"window.__gaMockLoaded=true;"});
   }
   unexpectedRequests.push(u.href);
   return route.abort();
 });
 const privacyUrl='https://altancore.com/?belge=D-01&utm_source=x&utm_medium=social&utm_campaign=bc01_belgesel&secret=never-send-this';
 await analyticsPage.goto(privacyUrl,{waitUntil:'load'});
 await analyticsPage.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree');
 // A deep-link detail is expected; close it to exercise the optional consent panel.
 if(await analyticsPage.locator('#detailDialog').isVisible())await analyticsPage.locator('#closeDetail').click();
 await analyticsPage.locator('#ac-cookie-panel').waitFor({state:'visible'});
 assert.equal(googleRequests.length,0,'No Google tag before consent');
 assert.equal(await analyticsPage.evaluate(()=>typeof window.gtag),'undefined');
 await analyticsPage.getByRole('button',{name:'Reddet',exact:true}).click();
 await analyticsPage.reload({waitUntil:'load'});
 await analyticsPage.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree');
 if(await analyticsPage.locator('#detailDialog').isVisible())await analyticsPage.locator('#closeDetail').click();
 assert.equal(googleRequests.length,0,'Reject persists without Google requests');
 assert.equal(await analyticsPage.locator('#ac-cookie-panel').isVisible(),false);
 await analyticsPage.locator('[data-cookie-preferences]').first().click();
 await analyticsPage.getByRole('button',{name:'Kabul et',exact:true}).click();
 await analyticsPage.waitForFunction(()=>window.__gaMockLoaded===true);
 assert.equal(googleRequests.length,1,'Exactly one loaded Google tag after grant');
 assert.equal(new URL(googleRequests[0]).searchParams.get('id'),expectedId,'Only the configured GA4 tag may load');
 await analyticsPage.locator('#caseGrid [data-case]').first().click();
 await analyticsPage.locator('#closeDetail').click();
 await analyticsPage.locator('#search').fill('PRIVATE SEARCH TEST');
 const queue=await analyticsPage.evaluate(()=>window.dataLayer.map(x=>Array.from(x)));
 const conf=queue.find(x=>x[0]==='config');
 assert.equal(conf[1],expectedId);assert.equal(conf[2].send_page_view,false);
 assert.equal(conf[2].allow_google_signals,false);assert.equal(conf[2].allow_ad_personalization_signals,false);
 assert.equal(conf[2].campaign_source,'x');assert.equal(conf[2].campaign_name,'bc01_belgesel');
 const pageview=queue.filter(x=>x[0]==='event'&&x[1]==='page_view');assert.equal(pageview.length,1);
 assert.equal(pageview[0][2].page_location,'https://altancore.com/');
 assert(queue.some(x=>x[0]==='event'&&x[1]==='case_open'));
 assert(queue.some(x=>x[0]==='event'&&x[1]==='archive_search'));
 assert(!JSON.stringify(queue).includes('PRIVATE SEARCH TEST')&&!JSON.stringify(queue).includes('never-send-this')&&!JSON.stringify(queue).includes('D-01'),'No private URL or free-form query data in events');
 await analyticsPage.locator('[data-cookie-preferences]').first().click();
 await analyticsPage.getByRole('button',{name:'Reddet',exact:true}).click();
 await analyticsPage.waitForLoadState('load');
 await analyticsPage.waitForFunction(()=>document.documentElement.dataset.acReady==='base,research,tree'&&typeof window.gtag==='undefined');
 assert.equal(googleRequests.length,1,'Revoking does not reload Google');
 await analyticsPage.goto('https://altancore.com/gizlilik/',{waitUntil:'load'});
 assert(await analyticsPage.getByRole('heading',{name:'Gizlilik ve çerez bilgileri'}).isVisible());
 assert.equal(googleRequests.length,1,'Privacy page never loads Google');
 assert.deepEqual(analyticsErrors,[]);
 assert.deepEqual(unexpectedRequests,[]);
 await analyticsContext.close();
 console.log('PASS analytics: mock only; no tag before consent, persistent rejection, opt-in, fixed campaign, sanitized events, revocation, privacy page.');
 assert.deepEqual(errors,[],'Unexpected client-side exceptions');
 assert.deepEqual(externalRequests,[],'Site must operate without external background requests');
 console.log('PASS browser: desktop, 390/320 px mobile, sections, search, share, videos, deep-link, reader, AltanAI, fault injection.');
} finally {
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
