// Replace ONLY the code of the existing ziyaretci-sayaci Worker.
// Retain the existing D1 binding DB and database belgeler-ziyaret; no reset or migration.
const ORIGINS = new Set([
  'https://altancore.com',
  'https://www.altancore.com',
  'https://kamu-zarari-yolsuzluk.erdoganaltan.workers.dev',
]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function headers(origin){
  const h=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});
  if(ORIGINS.has(origin))h.set('Access-Control-Allow-Origin',origin);
  return h;
}
function response(data,status,origin){return new Response(JSON.stringify(data),{status,headers:headers(origin)})}
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin');
  const reply=(data,status=200)=>response(data,status,origin);
  const url=new URL(request.url);
  if(url.pathname!=='/')return reply({error:'not_found'},404);
  if(origin&&!ORIGINS.has(origin))return reply({error:'forbidden'},403);
  if(request.method==='OPTIONS')return ORIGINS.has(origin)?new Response(null,{status:204,headers:headers(origin)}):reply({error:'forbidden'},403);
  try{
   if(!env.DB)return reply({error:'database_not_bound'},503);
   if(request.method==='GET'){
    const row=await env.DB.prepare('SELECT total FROM counters WHERE id=1').first();
    if(!Number.isSafeInteger(row?.total)||row.total<0)return reply({error:'not_initialized'},503);
    return reply({total:row.total});
   }
   if(request.method!=='POST')return reply({error:'method_not_allowed'},405);
   if(!ORIGINS.has(origin))return reply({error:'forbidden'},403);
   if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply({error:'bad_content_type'},415);
   const length=Number(request.headers.get('Content-Length'));
   if(length>150)return reply({error:'too_large'},413);
   let raw;
   try{raw=await request.text()}catch{return reply({error:'invalid_body'},400)}
   if(raw.length>150)return reply({error:'too_large'},413);
   let token;
   try{token=JSON.parse(raw).token}catch{return reply({error:'invalid_json'},400)}
   if(typeof token!=='string'||!uuid.test(token))return reply({error:'invalid_token'},400);
   // Same database and trigger as V9/V12. Repeated tab tokens do not increment the total.
   const result=await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO sessions(token) VALUES (?)').bind(token.toLowerCase()),
    env.DB.prepare('SELECT total FROM counters WHERE id=1'),
   ]);
   const row=result[1]?.results?.[0];
   if(!Number.isSafeInteger(row?.total)||row.total<0)return reply({error:'not_initialized'},503);
   return reply({total:row.total});
  }catch{return reply({error:'counter_unavailable'},503)}
 }
};
