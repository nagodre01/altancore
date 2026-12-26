import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.vtt':'text/vtt; charset=utf-8','.mp4':'video/mp4'};
export function startServer(port=0,host='127.0.0.1'){
 const server=http.createServer((req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
   const url=new URL(req.url,'http://localhost');
   let decoded=decodeURIComponent(url.pathname);
   if(decoded.endsWith('/'))decoded+='index.html';
   let file=path.resolve(root,'.'+decoded);
   if(!file.startsWith(root+path.sep)||path.basename(file)==='_headers'){res.writeHead(404);res.end();return}
   let status=200;
   if(!fs.existsSync(file)||!fs.statSync(file).isFile()){file=path.join(root,'404.html');status=404;}
   const st=fs.statSync(file),h={'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com; media-src 'self'; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"};
   let start=0,end=st.size-1;
   if(req.headers.range&&status===200){
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if(m){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+st.size});res.end();return}status=206;h['Content-Range']='bytes '+start+'-'+end+'/'+st.size;}
   }
   h['Content-Length']=end-start+1;res.writeHead(status,h);
   if(req.method==='HEAD'){res.end();return}
   fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(400);res.end()}
 });
 return new Promise(resolve=>server.listen(port,host,()=>resolve({server,url:'http://'+host+':'+server.address().port})));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4173);const {url}=await startServer(port);console.log('AltanCore önizleme: '+url);
}
