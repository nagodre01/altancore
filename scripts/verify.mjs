import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),pub=path.join(root,'public');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const walk=(dir)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const p=path.join(dir,e.name);
 assert(!e.isSymbolicLink(),'Symbolic link not permitted: '+p);
 return e.isDirectory()?walk(p):[p];
});
const fileMap=Object.fromEntries(walk(pub).map(p=>{
 const bytes=fs.readFileSync(p);
 assert(bytes.length>0,'Empty file: '+path.relative(pub,p));
 assert(bytes.length<=25*1024*1024,'File exceeds 25 MiB: '+path.relative(pub,p));
 return [path.relative(pub,p).split(path.sep).join('/'),{bytes:bytes.length,sha256:sha(bytes)}];
}).sort(([a],[b])=>a.localeCompare(b,'en')));
const lock=json(path.join(root,'v12-source-lock.json'));
assert.equal(Object.keys(lock.files).length,lock.asset_count);
for(const [name,value] of Object.entries(lock.files))assert.deepEqual(fileMap[name],value,'Changed or missing V12 source: '+name);
for(const name of ['index.html','altanai/index.html','gizlilik/index.html','analytics.js','analytics-config.js','analytics.css','404.html','robots.txt','sitemap.xml','assets/altancore-icon.png','style.css','brand.css','base.js','app.js','reader.js','tree.js','release.json'])assert(fileMap[name],'Missing required file: '+name);
for(const name of Object.keys(fileMap).filter(n=>n.endsWith('.js'))){
 const checked=spawnSync(process.execPath,['--check',path.join(pub,name)],{encoding:'utf8'});
 assert.equal(checked.status,0,'JS syntax failure '+name+' '+checked.stderr);
}
const ctx=vm.createContext({});
const code=['data/investigation.js','data/map.js','data/pages.js'].map(f=>fs.readFileSync(path.join(pub,f),'utf8')).join('\n;\n');
vm.runInContext('globalThis.window=globalThis;\n'+code+'\n;globalThis.mapData=sourcesMap;globalThis.pageData=lengths;',ctx,{timeout:3000});
const {BC_DATA:d,mapData:[files,groups],pageData:pageMap}=ctx;
const dataJson=json(path.join(pub,'data/investigation.json'));
assert.equal(JSON.stringify(d),JSON.stringify(dataJson),'JS/JSON data mismatch');
const rel=json(path.join(pub,'release.json'));
assert.equal(d.documents.length,rel.documents);
assert.equal(d.cases.length,rel.cases);
assert.equal(d.scenes.length,rel.scenes);
assert.equal(d.nodes.length,rel.institution_nodes);
const ids=new Set(d.documents.map(x=>x.id)),cases=new Set(d.cases.map(x=>x.id));
assert.equal(ids.size,d.documents.length);assert.equal(cases.size,d.cases.length);
for(const x of [...d.cases,...d.scenes,...d.nodes]) for(const id of x.docs||[])assert(ids.has(id),'Unknown record '+id);
for(const x of d.scenes)assert(cases.has(x.case),'Unknown case '+x.case);
for(const x of d.documents) for(const e of x.excerpts||[])assert(fileMap[e.url],'Missing excerpt '+e.url);
for(const [,f] of files){const normalized=path.posix.normalize(f);assert(!normalized.startsWith('../') && fileMap[normalized],'Missing source '+f);}
const refs=groups.flatMap(([,topics])=>topics.flatMap(t=>{
 const keys=t[2].split(' ');
 assert.equal(keys.length,t[3].length,'Topic source mismatch');
 for(const k of keys){const [id,p]=k.split(':');assert(files[id],'Invalid source index '+k);if(p){const fname=files[id][1].split('/').pop().replace(/\.pdf$/i,'');assert(Number(p)>=1 && Number(p)<=pageMap[fname],'Invalid PDF page '+k);}}
 return Array.from(t[3]);
}));
assert.equal(refs.length,rel.source_links);assert.equal(new Set(refs.map(x=>x[0])).size,refs.length);
let pages=0;
for(const [k,n] of Object.entries(pageMap))for(let i=1;i<=n;i++){pages++;assert(fileMap['sayfa/'+k+'-'+i+'.jpg'],'Missing preview '+k+'-'+i)}
const html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
assert.equal(json(path.join(root,"package.json")).version,rel.release,"Package/release version mismatch");
const scriptMatches=[...html.matchAll(/<script\s+defer\s+src="([^"?]+)\?v=([^"]+)"/g)];
assert(scriptMatches.every(m=>m[2]===rel.release),"Script cache version mismatch");
const scripts=scriptMatches.map(m=>m[1]);
assert.deepEqual(scripts,['data/investigation.js','data/pages.js','data/map.js','base.js','reader.js','app.js','tree.js','analytics-config.js','analytics.js'],'Script order or version invalid');
assert(html.includes('href="altanai/"')&&html.includes('AltanCore'));
assert(html.includes('rel="canonical" href="https://altancore.com/"'));
assert(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
assert(html.includes('href="/gizlilik/"'));
const sitemap=fs.readFileSync(path.join(pub,'sitemap.xml'),'utf8');
assert(sitemap.includes('<loc>https://altancore.com/</loc>')&&!sitemap.includes('/altanai/')&&!sitemap.includes('/gizlilik/'));
const analyticContext=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(pub,'analytics-config.js'),'utf8'),analyticContext);
const analytics=analyticContext.window.AC_ANALYTICS_CONFIG;
assert(typeof analytics.enabled==='boolean'&&typeof analytics.measurementId==='string');
assert(!analytics.enabled||/^G-[A-Z0-9]{4,20}$/.test(analytics.measurementId),'Enabled analytics needs real-format measurement ID');
assert(!/<script[^>]+src=["']https:\/\//.test(html),'External scripts must never be loaded unconditionally');
assert(!html.includes('workers.dev')&&!html.includes('visit-counter')&&!html.includes('counter.js'));
assert(!fileMap['counter.js']&&!fileMap['_headers'],'Legacy hosting files must not be in public/');
for(const name of Object.keys(fileMap).filter(n=>/\.(html|js|css)$/i.test(n)))assert(!fs.readFileSync(path.join(pub,name),'utf8').includes('ziyaretci-sayaci.erdoganaltan.workers.dev'),'Legacy counter dependency: '+name);
assert(fs.readFileSync(path.join(pub,'altanai/index.html'),'utf8').includes('Geliştirme aşamasında'));
const list={release:rel.release,total_files:Object.keys(fileMap).length,total_bytes:Object.values(fileMap).reduce((n,x)=>n+x.bytes,0),files:fileMap};
const manifest=path.join(root,'release-manifest.json');
if(process.argv.includes('--write')){
 fs.writeFileSync(manifest,JSON.stringify(list,null,2)+'\n');
 console.log('Manifest written.');
}else assert.deepEqual(json(manifest),list,'Release manifest mismatch. Do not deploy until complete files are restored and verified.');
console.log('PASS:',list.total_files+' files, '+lock.asset_count+' unchanged source files, '+d.documents.length+' records, '+d.cases.length+' cases, '+d.scenes.length+' scenes, '+refs.length+' links, '+pages+' page previews, '+d.nodes.length+' institutions.');
