import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const origin=new URL(process.argv[2]||'https://altancore.com/');
if(origin.protocol!=='https:'||origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password)throw Error('Provide a HTTPS site origin only.');
const manifest=JSON.parse(fs.readFileSync(new URL('../release-manifest.json',import.meta.url),'utf8'));
const queue=Object.entries(manifest.files).filter(([name])=>name!=='_headers');
const bad=[];let i=0;
async function check(){
 while(queue.length){
  const [name,meta]=queue.shift();
  const url=new URL(name,origin);
  try{
   const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(60000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   if(new URL(r.url).origin!==origin.origin)throw Error('Unexpected origin '+new URL(r.url).origin);
   const b=Buffer.from(await r.arrayBuffer());
   if(b.length!==meta.bytes||createHash('sha256').update(b).digest('hex')!==meta.sha256)throw Error('SHA-256 or size mismatch');
   if(name.endsWith('.js')&&!/javascript|ecmascript/i.test(r.headers.get('content-type')||''))throw Error('Unexpected JS content type');
   if(name.endsWith('.mp4')&&!/video\/mp4/i.test(r.headers.get('content-type')||''))throw Error('Unexpected video content type');
   if(name.endsWith('.pdf')&&!/application\/pdf/i.test(r.headers.get('content-type')||''))throw Error('Unexpected PDF content type');
   i++;
  }catch(e){bad.push(name+': '+e.message);}
 }
}
await Promise.all(Array.from({length:6},check));
try{
 const r=await fetch(new URL('/__altancore-release-check-missing-404__.js',origin),{signal:AbortSignal.timeout(15000)});
 if(r.status!==404)bad.push('Missing path should return 404, got '+r.status);
}catch(e){bad.push('404 test: '+e.message)}
console.log('Live verification:',i,'verified,',bad.length,'errors');
if(bad.length){console.error(bad.join('\n'));process.exitCode=1}
