import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {startServer} from './server.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../release-manifest.json',import.meta.url),'utf8'));
test('every public file delivered intact; missing path 404, media supports ranges',async()=>{
 const {server,url}=await startServer();
 try{
  const queue=Object.entries(manifest.files).filter(([name])=>name!=='_headers');
  const total=queue.length;
  let ok=0;
  async function check(){
   while(queue.length){
    const [name,item]=queue.shift(),r=await fetch(url+'/'+name);
    assert.equal(r.status,200,name);
    const body=Buffer.from(await r.arrayBuffer());
    assert.equal(body.length,item.bytes,name);
    assert.equal(createHash('sha256').update(body).digest('hex'),item.sha256,name);
    if(name.endsWith('.js'))assert.match(r.headers.get('content-type'),/javascript/);
    if(name.endsWith('.pdf'))assert.equal(r.headers.get('content-type'),'application/pdf');
    if(name.endsWith('.mp4'))assert.equal(r.headers.get('content-type'),'video/mp4');
    ok++;
   }
  }
  await Promise.all(Array.from({length:6},check));assert.equal(ok,total);
  for(const f of ['/assets/kronoloji.mp4','/ozel/1.mp4']){
   const r=await fetch(url+f,{headers:{Range:'bytes=0-1023'}});
   assert.equal(r.status,206);assert.match(r.headers.get('Content-Range'),/^bytes 0-1023\//);assert.equal((await r.arrayBuffer()).byteLength,1024);
  }
  assert.equal((await fetch(url+'/nonexistent.js')).status,404);
  assert.equal((await fetch(url+'/_headers')).status,404);
  assert.equal((await fetch(url+'/counter.js')).status,404);
  const altan=await fetch(url+'/altanai/');assert.equal(altan.status,200);assert.match(await altan.text(),/Geliştirme aşamasında/);
  console.log('HTTP:',ok,'public files verified by SHA-256; both video Range responses passed.');
 } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
