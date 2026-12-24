function reader(url,title){
 return '<bc-reader data-url="'+esc(url)+'" data-title="'+esc(title)+'"></bc-reader>'
}
customElements.define('bc-reader',class extends HTMLElement{
 connectedCallback(){
 const url=this.dataset.url,key=url.split('#')[0].split('/').pop().replace(/\.pdf$/i,''),count=lengths[key]||1,isPdf=/\.pdf$/i.test(url.split('#')[0])
 let page=Number(url.split('#page=')[1])||1,z=100,request=0
 this.innerHTML='<div class="bar"><button aria-label="Önceki sayfa">‹</button><label>Sayfa <input type="number" min="1" max="'+count+'" aria-label="Sayfa numarası"> / '+count+'</label><button aria-label="Sonraki sayfa">›</button><button aria-label="Küçült">−</button><button title="Genişliğe sığdır" aria-label="Genişliğe sığdır">100%</button><button aria-label="Büyüt">+</button></div><div class="paper" tabindex="0"><img hidden decoding="async"><p class="reader-status" role="status">Belge yükleniyor…</p></div><div class="reader-links"><a class="open-original" target="_blank" rel="noopener noreferrer">Belgeyi yeni sekmede aç</a><a class="download-original" download>Belgeyi indir</a></div>'
 const [prev,next,minus,reset,plus]=this.querySelectorAll('button'),input=this.querySelector('input'),img=this.querySelector('img'),link=this.querySelector('.open-original'),download=this.querySelector('.download-original'),paper=img.parentNode,status=this.querySelector('.reader-status')
 download.href=url.split('#')[0]
 const name=this.dataset.title.split(' · s. ')[0]
 if(/\.(pdf|png|jpe?g)$/i.test(name))download.download=name
 function zoom(n){z=Math.min(300,Math.max(100,n));img.style.width=z+'%';reset.textContent=z+'%';minus.disabled=z===100;plus.disabled=z===300}
 const show=n=>{
  page=Math.max(1,Math.min(count,Math.round(n)||1));input.value=page;prev.disabled=page===1;next.disabled=page===count
  const seq=++request,src=isPdf&&lengths[key]?'sayfa/'+key+'-'+page+'.jpg':url
  this.dataset.state='loading';paper.setAttribute('aria-busy','true');status.hidden=false;status.textContent='Belge yükleniyor…';img.hidden=true
  img.alt=name+' · Sayfa '+page
  const ready=()=>{if(seq!==request||!img.complete||!img.naturalWidth)return;this.dataset.state='ready';paper.setAttribute('aria-busy','false');status.hidden=true;img.hidden=false}
  const error=()=>{if(seq!==request)return;this.dataset.state='error';paper.setAttribute('aria-busy','false');img.hidden=true;status.hidden=false;status.textContent='Önizleme yüklenemedi. Belgeyi yeni sekmede açabilir veya indirebilirsiniz.'}
  img.onload=()=>{if(typeof img.decode==='function')img.decode().then(ready,()=>{if(img.naturalWidth)ready();else error()});else ready()}
  img.onerror=error
  img.src=src
  if(img.complete&&img.naturalWidth)img.onload()
  link.href=url.split('#')[0]+(isPdf&&lengths[key]?'#page='+page:'')
  paper.scrollTop=paper.scrollLeft=0
 }
 prev.onclick=()=>show(page-1);next.onclick=()=>show(page+1);input.onchange=()=>show(+input.value);input.onkeydown=e=>{if(e.key==='Enter')input.blur()};minus.onclick=()=>zoom(z-25);plus.onclick=()=>zoom(z+25);reset.onclick=()=>zoom(100);zoom(z);show(page)
 }
})
