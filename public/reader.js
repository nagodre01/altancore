'use strict';
function reader(url,title){
  const esc=window.AC_CORE.esc;
  return '<bc-reader data-url="'+esc(url)+'" data-title="'+esc(title)+'"></bc-reader>';
}
customElements.define('bc-reader',class extends HTMLElement{
 connectedCallback(){
  let url;
  try{
    const root=new URL('../../',location.href)
    url=new URL(this.dataset.url,root)
    const path='/'+url.pathname.slice(root.pathname.length)
    if(!url.pathname.startsWith(root.pathname))throw Error('invalid path')
    if(url.origin!==location.origin || !(/^\/(ozel\/|assets\/evidence\/)/.test(path)||path==='/assets/kronoloji.mp4'))throw Error('invalid source');
  }catch{
    this.textContent='Kaynak bağlantısı geçerli değil.';return;
  }
  const name=this.dataset.title.split(' · s. ')[0];
  const isPdf=/\.pdf$/i.test(url.pathname), isVideo=/\.mp4$/i.test(url.pathname);
  const key=url.pathname.split('/').pop().replace(/\.pdf$/i,'');
  const pageMap=typeof lengths==='object' && lengths!==null?lengths:{};
  const count=Number.isInteger(pageMap[key]) && pageMap[key]>0?pageMap[key]:1;
  const previewAvailable=isPdf && Number.isInteger(pageMap[key]);
  const plain=url.href.split('#')[0];
  let page=Number(url.hash.split('#page=')[1])||1,z=100,request=0;
  const links='<div class="reader-links"><a class="open-original" target="_blank" rel="noopener noreferrer">Kaynağı yeni sekmede aç</a><a class="download-original" download>Kaynağı indir</a></div>';
  const initLinks=()=>{
    const link=this.querySelector('.open-original'),download=this.querySelector('.download-original');
    link.href=url.href;download.href=plain;
    if(/\.(pdf|png|jpe?g|mp4)$/i.test(name))download.download=name;
    return link;
  };
  if(isVideo){
    this.innerHTML='<div class="media-only"><video class="media-preview" controls playsinline preload="metadata"></video><p class="reader-status" role="status" hidden></p></div>'+links;
    const video=this.querySelector('video'),status=this.querySelector('.reader-status');
    initLinks();
    video.addEventListener('loadedmetadata',()=>{this.dataset.state='ready';status.hidden=true});
    video.addEventListener('error',()=>{this.dataset.state='error';status.hidden=false;status.textContent='Video burada açılamadı. Yeni sekmede açabilir veya indirebilirsiniz.'});
    video.setAttribute('aria-label',name);video.src=plain;return;
  }
  if(isPdf&&!previewAvailable){
    this.innerHTML='<p class="reader-status">Bu PDF’nin sayfa önizlemesi mevcut değil. Kaynağı doğrudan açabilir veya indirebilirsiniz.</p>'+links;
    initLinks();this.dataset.state='link';return;
  }
  this.innerHTML='<div class="bar"><button aria-label="Önceki sayfa">‹</button><label>Sayfa <input type="number" min="1" max="'+count+'" aria-label="Sayfa numarası"> / '+count+'</label><button aria-label="Sonraki sayfa">›</button><button aria-label="Küçült">−</button><button title="Genişliğe sığdır" aria-label="Genişliğe sığdır">100%</button><button aria-label="Büyüt">+</button></div><div class="paper" tabindex="0"><img hidden decoding="async"><p class="reader-status" role="status">Belge yükleniyor…</p></div>'+links;
  const [prev,next,minus,reset,plus]=this.querySelectorAll('button'),input=this.querySelector('input'),img=this.querySelector('img'),link=initLinks(),paper=img.parentNode,status=this.querySelector('.reader-status');
  function zoom(n){z=Math.min(300,Math.max(100,n));img.style.width=z+'%';reset.textContent=z+'%';minus.disabled=z===100;plus.disabled=z===300}
  const show=n=>{
    page=Math.max(1,Math.min(count,Math.round(n)||1));input.value=page;prev.disabled=page===1;next.disabled=page===count;
    const seq=++request,src=previewAvailable?'../../sayfa/'+key+'-'+page+'.jpg':plain;
    this.dataset.state='loading';paper.setAttribute('aria-busy','true');status.hidden=false;status.textContent='Belge yükleniyor…';img.hidden=true;
    img.alt=name+' · Sayfa '+page;
    const ready=()=>{if(seq!==request||!img.complete||!img.naturalWidth)return;this.dataset.state='ready';paper.setAttribute('aria-busy','false');status.hidden=true;img.hidden=false};
    const error=()=>{if(seq!==request)return;this.dataset.state='error';paper.setAttribute('aria-busy','false');img.hidden=true;status.hidden=false;status.textContent='Önizleme yüklenemedi. Belgeyi yeni sekmede açabilir veya indirebilirsiniz.'};
    img.onload=()=>{if(typeof img.decode==='function')img.decode().then(ready,()=>{if(img.naturalWidth)ready();else error()});else ready()};
    img.onerror=error;img.src=src;
    if(img.complete&&img.naturalWidth)img.onload();
    link.href=plain+(previewAvailable?'#page='+page:'');
    paper.scrollTop=paper.scrollLeft=0;
  };
  prev.onclick=()=>show(page-1);next.onclick=()=>show(page+1);input.onchange=()=>show(+input.value);input.onkeydown=e=>{if(e.key==='Enter')input.blur()};minus.onclick=()=>zoom(z-25);plus.onclick=()=>zoom(z+25);reset.onclick=()=>zoom(100);
  zoom(z);show(page);
 }
});
