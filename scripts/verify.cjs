const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),vm=require('vm'),crypto=require('crypto')
process.chdir(path.resolve(__dirname,'..'))
const read=x=>fs.readFileSync('public/'+x,'utf8')
const js=(file,key)=>vm.runInNewContext(read('data/'+file+'.js')+';'+key,{window:{}},{timeout:2000})
const data=JSON.parse(read('data/investigation.json'))
assert.deepEqual(JSON.parse(JSON.stringify(js('investigation','window.BC_DATA'))),data)
const [files,groups]=js('map','sourcesMap'),lengths=js('pages','lengths')
function present(name){
 assert(fs.existsSync('public/'+name)&&fs.statSync('public/'+name).size>0,name)
}
let refs=0,previews=0
for (const [name,count] of Object.entries(lengths)){
 for(let i=1;i<=count;i++){present('sayfa/'+name+'-'+i+'.jpg');previews++}
}
for(const [,topics] of groups)for(const [,desc,list,info] of topics){
 const links=list.trim().split(/\s+/);assert.equal(links.length,info.length)
 for(const link of links){
 const [idx,page]=link.split(':')
 const name=files[idx][1];present(name)
 if(page)assert(+page>0&&+page<=lengths[path.basename(name,'.pdf')],name)
 refs++
 }}
const ids=new Set(data.documents.map(d=>d.id))
for(const c of data.cases)for(const id of c.docs)assert(ids.has(id))
for(const d of data.documents)for(const x of d.excerpts||[]){present(x.url);assert.equal(x.redaction,'approved')}
assert.deepEqual([data.scenes.length,data.cases.length,ids.size,refs],[6,9,22,59])
for(const f of ['index.html','belgeler/balcali/index.html','gizlilik/index.html','belgeler/index.html','altanai/index.html','notlar/index.html','laboratuvar/index.html','arastirmalar/index.html','teknoloji/altan-ai/index.html','belgeler/balcali/kronoloji/index.html','belgeler/balcali/karsilastirma/index.html','belgeler/balcali/kaynaklar/index.html','belgeler/balcali/belge-agi/index.html']){
 const html=read(f).replace(/<script[^>]*>[\s\S]*?<\/script>/gi,tag=>tag.slice(0,tag.indexOf('>')+1))
 for(const m of html.matchAll(/(?:src|href|poster)="([^"]+)"/g)){
 const url=new URL(m[1],'http://local/'+f)
 if(url.origin==='http://local')present(url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':''))
 }}
const list=fs.readdirSync('public',{recursive:true}).filter(f=>fs.statSync('public/'+f).isFile()).map(f=>f.split(path.sep).join('/')).sort()
let result={}
for(const f of list){
 const buf=fs.readFileSync('public/'+f)
 result[f]={bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex')}
}
const manifest={release:'10.1-rc1',archive:'14.0.0',total_files:list.length,total_bytes:Object.values(result).reduce((n,v)=>n+v.bytes,0),files:result}
if(process.argv.includes('--write'))fs.writeFileSync('release-manifest.json',JSON.stringify(manifest,null,2)+'\n')
else assert.deepEqual(manifest,JSON.parse(fs.readFileSync('release-manifest.json')))
console.log({refs,previews,files:list.length,bytes:manifest.total_bytes})
