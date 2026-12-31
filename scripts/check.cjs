const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
const root=path.resolve(__dirname,'../public')
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const f=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''))
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 const size=fs.statSync(f).size
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=range?Number(range[1]):0,end=Math.min(size-1,Number(range?.[2]||size-1))
 const type={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',jpg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',vtt:'text/vtt',pdf:'application/pdf'}[f.split('.').pop()]
 res.setHeader('Content-Type',type||'application/octet-stream');res.setHeader('Accept-Ranges','bytes')
 if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 res.setHeader('Content-Length',end-start+1);res.writeHead(range?206:200)
 const stream=fs.createReadStream(f,{start,end});res.on('close',()=>stream.destroy());stream.pipe(res)
})
async function test(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']})
 try{
 for(const width of [390,1440,320,768]){
 const p=await b.newPage({viewport:{width,height:850},hasTouch:width<500})
 p.setDefaultTimeout(28000)
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('file:')?r.continue():(errors.push('external'),r.abort()))
 const go=async u=>{await p.goto(base+u,{waitUntil:'domcontentloaded'})}
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('dialog[open]')].every(x=>x.scrollWidth<=x.clientWidth+2)),p.url())
 const pair=async()=>{
 await p.waitForFunction(()=>document.querySelectorAll('#detailDialog[open] bc-reader[data-state="ready"]').length===2)
 const urls=await p.locator('#detailDialog .open-original').evaluateAll(els=>els.map(e=>e.href))
 assert(urls[0].endsWith('/ozel/27.pdf#page=22')&&urls[1].endsWith('/ozel/8.png'),urls.join())
 await fit()
 }
 await go('');await p.click('.projects [data-panel=archive]')
 assert.match(await p.innerText('.counts'),/22 kaynak/)
 await fit()
 await p.click('a[href*="kesit="]');await pair()
 await p.click('#detailDialog [data-case="sartname"]')
 await p.waitForSelector('#detailDialog [data-doc="D-08"]')
 await p.click('#detailDialog [data-compare]');await p.waitForFunction(()=>document.querySelectorAll('#detailDialog bc-reader[data-state="ready"]').length===2)
 await p.click('#closeDetail');await fit()
 await p.click('.crumb a:last-child');await p.waitForSelector('dialog[open] .counts')
 await p.click('.primary-link');await p.waitForSelector('#tree bc-reader[data-state="ready"]')
 await fit()
 await p.click('details.lk summary');await p.click('.lk-btn')
 await p.waitForFunction(()=>document.querySelector('#lk-welcome').currentTime>0)
 await p.evaluate(()=>document.querySelector('#film').play())
 await p.waitForFunction(()=>document.querySelector('#lk-welcome').paused && !document.querySelector('#film').paused)
 await p.evaluate(()=>document.querySelector('#film').pause())
 await p.click('details.lk summary');await p.waitForFunction(()=>document.querySelector('#lk-welcome').paused)
 await p.click('.social-altanai');await p.waitForSelector('.zoom')
 await p.click('.close');await p.waitForSelector('dialog',{state:'hidden'})
 console.log(width,'archive, pair, return, avatar, AI OK')
 for(const [key,file] of [['price','hesap'],['film','son']]){
  await go('#kararlarin-anatomisi')
  await p.click('[data-go="'+key+'"]')
  assert.equal(await p.getAttribute('article video','src'),'media/'+file+'.mp4')
  await p.evaluate(()=>document.querySelector('article video').play())
  await p.waitForFunction(()=>document.querySelector('article video').currentTime>0)
  await fit()
  await p.click('.close')
  await p.waitForSelector('dialog',{state:'hidden'})
 }
 await go('')
 await p.click('[data-panel="lab"]')
 await p.waitForSelector('summary:text("Türkçe Veritabanını Artırma")')
 await fit()
 await p.click('.close')
 await p.waitForSelector('dialog',{state:'hidden'})
 console.log(width,'film playback, exclusive archive media and technology OK')
 if(width===390){
  await go('#arsiv');await p.waitForURL('**/belgeler/balcali/#arsiv')
  await p.fill('#search','19/3060')
  await p.click('[data-save="D-02"]')
  await p.reload({waitUntil:'domcontentloaded'})
  assert.equal(await p.getAttribute('[data-save="D-02"]','aria-label'),'Listemden çıkar')
  await go('?vaka=sartname');await p.waitForSelector('#detailDialog [data-doc="D-08"]')
  await p.click('[data-share-case]');assert.match(await p.inputValue('#shareUrl'),/balcali\/\?vaka=sartname$/)
  await go('?belge=D-11');await p.waitForSelector('#detailDialog .linked-doc[href*="d11-sartname"]')
  await go('?bag=B20#harita');await p.waitForSelector('#tree a[href$="ozel/8.png"]')
  await go('?t=75#belgesel');await p.waitForFunction(()=>document.querySelector('#film')?.currentTime>=74)
  await go('altanai/');await p.waitForSelector('.zoom')
  await go('belgeler/');await p.waitForSelector('#tree bc-reader[data-state="ready"]')
  await go('#iki-kelime');await p.waitForSelector('a[href*="kesit="]');await p.click('a[href*="kesit="]');await pair()
  await go('gizlilik/');await p.waitForSelector('h1')
  console.log('legacy links, saved list, share, film OK')
  await p.goto(pathToFileURL(root+'/index.html').href+'#iki-kelime')
  await p.click('a[href*="kesit="]');await pair()
  console.log('offline comparison OK')
 }
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
