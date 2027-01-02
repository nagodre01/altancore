// Restore all verified delivery videos from repository parts before serving or validating.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'..'),manifest=require('../release-manifest.json')
for(const [name,count] of Object.entries({story:18,line:11,comic:3})){
 const parts=Array.from({length:count},(_,i)=>fs.readFileSync(path.join(root,'media-source',name+'.part'+String(i).padStart(2,'0'))))
 const video=Buffer.concat(parts),entry=manifest.files['media/'+name+'.mp4']
 if(video.length!==entry.bytes||crypto.createHash('sha256').update(video).digest('hex')!==entry.sha256)throw Error(name+'.mp4 integrity failure')
 fs.writeFileSync(path.join(root,'public/media',name+'.mp4'),video)
}
