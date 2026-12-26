'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let toastTimer;
  function notify(msg) {
    $('toast').textContent=msg;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800);
  }
  const received=new Set(), errors=[];
  function ready(name) {
    received.add(name);
    document.documentElement.dataset.acReady=[...received].sort().join(',');
  }
  function unavailable(message, ids=[]) {
    if (!errors.includes(message)) errors.push(message);
    const banner=$('acLoadStatus');
    banner.hidden=false;
    banner.textContent=errors.join(' ')+' Sayfayı yeniden yükleyin; sorun sürerse site yöneticisine bildirin.';
    ids.forEach(id=>{
      const container=$(id);
      if(!container || container.childElementCount) return;
      const note=document.createElement('p');
      note.className='ac-section-error';
      note.textContent='Bu bölüm geçici olarak yüklenemiyor.';
      container.append(note);
    });
  }
  function openShare(label,param,value) {
    const u=new URL(location.href);
    u.search='';u.hash='';
    if(param)u.searchParams.set(param,value);
    $('shareUrl').value=u.href;
    $('shareLabel').textContent=label;
    $('shareX').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(label)+'&url='+encodeURIComponent(u.href);
    $('shareLinkedIn').href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(u.href);
    if(!$('shareDialog').open)$('shareDialog').showModal();
  }
  window.AC_CORE=Object.freeze({$,esc,notify,openShare,ready,unavailable});
  function updateProgress(){
    const max=document.documentElement.scrollHeight-innerHeight;
    $('progress').style.width=(max>0?scrollY/max*100:0)+'%';
  }
  addEventListener('scroll',updateProgress,{passive:true});
  addEventListener('resize',updateProgress);
  $('menuBtn').addEventListener('click',()=>{
    const on=$('nav').classList.toggle('open');
    $('menuBtn').setAttribute('aria-expanded',String(on));
  });
  $('nav').addEventListener('click',e=>{
    if(e.target.closest('a')){
      $('nav').classList.remove('open');
      $('menuBtn').setAttribute('aria-expanded','false');
    }
  });
  addEventListener('keydown',e=>{
    if(e.key==='Escape' && $('nav').classList.contains('open')){
      $('nav').classList.remove('open');
      $('menuBtn').setAttribute('aria-expanded','false');
      $('menuBtn').focus();
    }
  });
  try{if(localStorage.getItem('bc01.large')==='1')document.documentElement.classList.add('large-text')}catch{}
  $('reading').setAttribute('aria-pressed',String(document.documentElement.classList.contains('large-text')));
  $('reading').addEventListener('click',()=>{
    const on=document.documentElement.classList.toggle('large-text');
    $('reading').setAttribute('aria-pressed',String(on));
    try{localStorage.setItem('bc01.large',on?'1':'0')}catch{}
    notify(on?'Büyük yazı modu açık':'Standart yazı boyutu');
  });
  $('closeShare').onclick=()=>$('shareDialog').close();
  $('shareDialog').addEventListener('click',e=>{if(e.target===$('shareDialog'))$('shareDialog').close()});
  $('copyLink').onclick=async()=>{
    try {
      await navigator.clipboard.writeText($('shareUrl').value);
      notify('Bağlantı kopyalandı');
    } catch {
      $('shareUrl').select();
      try{if(document.execCommand('copy')){notify('Bağlantı kopyalandı');return;}}catch{}
      notify('Bağlantıyı seçip elle kopyalayabilirsiniz');
    }
  };
  $('shareTop').onclick=()=>openShare('Çukurova Üniversitesi: kamu zararı ve yolsuzluk iddiaları, 2017–2026 | AltanCore');
  // Unhandled runtime errors cannot silently leave all content blank.
  addEventListener('load',()=>{
    if(!received.has('research'))unavailable('Araştırma bölümleri başlatılamadı.',['timelineBody','caseGrid','chapterList','networkNodes','docGrid']);
    if(!received.has('tree'))unavailable('Belge ağı başlatılamadı.',['tree']);
  },{once:true});
  updateProgress();
  ready('base');
})();

(() => {
  const v=document.getElementById('lk-welcome');
  if (!v) return;
  const button=document.querySelector('.lk-btn');
  const label=button.querySelector('span');
  button.hidden=false;
  v.controls=false;
  const sync=()=>{
    button.classList.toggle('playing',!v.paused);
    label.textContent=v.ended?'Tekrar dinle':!v.paused?'Duraklat':v.currentTime?'Devam et':'Beni dinle';
    if (v.ended) v.controls=false;
  };
  function start(){
    v.controls=true;
    v.play().catch(()=>{sync();label.textContent='Tekrar dene';});
  }
  button.addEventListener('click',()=>v.paused?start():v.pause());
  v.addEventListener('click',()=>{if(!v.controls) start();});
  for(const evt of ['play','pause','ended']) v.addEventListener(evt,sync);
})();
