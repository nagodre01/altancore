(() => {
  'use strict';
  const endpoint='https://ziyaretci-sayaci.erdoganaltan.workers.dev/';
  const productionHosts=new Set(['altancore.com','www.altancore.com','kamu-zarari-yolsuzluk.erdoganaltan.workers.dev']);
  const number=document.getElementById('visitCount');
  const caption=document.getElementById('visitStatus');
  if(!number||!caption)return;
  if(location.protocol!=='https:'||!productionHosts.has(location.hostname)){
    number.textContent='—';caption.textContent='Önizleme · sayaç devre dışı';return;
  }
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  async function update(){
    let token=null;
    try{
      token=sessionStorage.getItem('bc-visit-v1');
      if(!token||!uuid.test(token)){
        token=crypto.randomUUID();
        sessionStorage.setItem('bc-visit-v1',token);
      }
    }catch{token=null}
    try{
      const response=await fetch(endpoint,{method:token?'POST':'GET',...(token?{headers:{'Content-Type':'application/json'},body:JSON.stringify({token})}:{}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Error('counter unavailable');
      const data=await response.json();
      if(!Number.isSafeInteger(data.total)||data.total<0)throw Error('invalid count');
      number.textContent=new Intl.NumberFormat('tr-TR').format(data.total);
      caption.textContent='Toplam ziyaret oturumu';
    }catch{
      number.textContent='—';
      caption.textContent='Sayaç geçici olarak kullanılamıyor';
    }
  }
  update();
})();
