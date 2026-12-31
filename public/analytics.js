(() => {
  'use strict';
  const cfg=window.AC_ANALYTICS_CONFIG || {};
  const id=cfg.measurementId;
  const production=location.protocol==='https:'&&['altancore.com','www.altancore.com'].includes(location.hostname);
  const enabled=production&&cfg.enabled===true&&typeof id==='string'&&/^G-[A-Z0-9]{4,20}$/.test(id);
  const prefKey='altancore.analytics.preference';
  const ttl=180*24*60*60*1000;
  const denied={analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  const eventNames=new Set(['page_view','section_view','document_open','case_open','pdf_open','pdf_download','video_start','video_progress','video_complete','archive_search','altanai_open']);
  const sections=new Set(['hikaye','vakalar','belgesel','harita','ag','arsiv','yontem']);
  const allowedCampaigns=new Set(['bc01_belgesel','bc01','altancore','altanai']);
  let active=false, loaded=false, preference=null, panel=null, previousFocus=null;
  let searchSent=false, videoStates=new WeakMap();
  function readPreference(){
    try{
      const p=JSON.parse(localStorage.getItem(prefKey)||'null');
      if(p&&p.version===cfg.consentVersion&&['granted','denied'].includes(p.choice)&&Number.isFinite(p.time)&&p.time<=Date.now()&&Date.now()-p.time<ttl)return p.choice;
    }catch{}
    return null;
  }
  function storePreference(choice){
    preference=choice;
    try{localStorage.setItem(prefKey,JSON.stringify({choice,time:Date.now(),version:cfg.consentVersion}));}catch{}
  }
  function clearAnalyticsCookies(){
    try{
      for(const entry of document.cookie.split(';')){
        const name=entry.split('=')[0].trim();
        if(!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name))continue;
        const deletion=name+'=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie=deletion;
        document.cookie=deletion+'; Domain=altancore.com';
      }
    }catch{}
  }
  function privacySignal(){return navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';}
  function canonicalLocation(){
    // Deep-link IDs, free-text queries, arbitrary UTM values and anchors never
    // enter our event parameters. Only the selected page and fixed campaign IDs.
    if(location.pathname.startsWith('/belgeler/'))return 'https://altancore.com/belgeler/balcali/';
    return 'https://altancore.com/'+(location.pathname.startsWith('/altanai')?'altanai/':'');
  }
  function referrer(){
    try{
      const host=new URL(document.referrer).hostname.toLowerCase();
      if(['x.com','www.x.com','t.co','twitter.com','www.twitter.com'].includes(host))return 'https://x.com/';
      if(['youtube.com','www.youtube.com','youtu.be','m.youtube.com'].includes(host))return 'https://www.youtube.com/';
      if(/^www\.google\.[a-z.]{2,12}$/.test(host))return 'https://'+host+'/';
      if(['altancore.com','www.altancore.com'].includes(host))return 'https://altancore.com/';
    }catch{}
    return '';
  }
  function campaign(){
    const p=new URLSearchParams(location.search),source=p.get('utm_source'),medium=p.get('utm_medium'),name=p.get('utm_campaign');
    if(['x','youtube'].includes(source)&&medium==='social'&&allowedCampaigns.has(name))return {campaign_source:source,campaign_medium:'social',campaign_name:name};
    return {};
  }
  function send(name,params={}){
    if(!active||preference!=='granted'||!eventNames.has(name)||privacySignal())return;
    const safe={page_location:canonicalLocation(),page_title:location.pathname.startsWith('/altanai')?'AltanAI':'AltanCore',page_referrer:referrer()};
    if(sections.has(params.section))safe.section=params.section;
    if(['chronology','comic','welcome','other'].includes(params.media))safe.media=params.media;
    if([25,50,75].includes(params.percent))safe.percent=params.percent;
    try{window.gtag('event',name,safe);}catch{}
  }
  function activate(){
    if(!enabled||active||preference!=='granted'||privacySignal()||location.pathname.startsWith('/gizlilik'))return;
    active=true;
    const page={page_location:canonicalLocation(),page_title:location.pathname.startsWith('/altanai')?'AltanAI':'AltanCore',page_referrer:referrer()};
    window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',denied);
    window.gtag('consent','update',{...denied,analytics_storage:'granted'});
    window.gtag('set',{...page,allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:false});
    window.gtag('js',new Date());
    window.gtag('config',id,{...page,...campaign(),send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:15552000,cookie_update:false});
    const tag=document.createElement('script');
    tag.async=true;
    tag.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    tag.referrerPolicy='origin';
    tag.onload=()=>{loaded=true;};
    tag.onerror=()=>{active=false;window['ga-disable-'+id]=true;};
    document.head.appendChild(tag);
    send('page_view');
  }
  function closePanel(){
    if(!panel||panel.hidden)return;
    const restore=panel.contains(document.activeElement);
    panel.hidden=true;
    if(restore&&previousFocus&&typeof previousFocus.focus==='function')previousFocus.focus({preventScroll:true});
  }
  function choose(choice){
    if(!enabled||privacySignal())return;
    const wasActive=active||loaded;
    storePreference(choice);
    if(choice==='granted')activate();
    else{
      active=false;
      window['ga-disable-'+id]=true;
      clearAnalyticsCookies();
    }
    closePanel();
    updateStatus();
    // A loaded third-party script cannot safely be unloaded by removing its
    // tag. Reload with denied preference and no Google script instead.
    if(choice==='denied'&&wasActive)location.reload();
  }
  function updateStatus(){
    document.querySelectorAll('[data-analytics-status]').forEach(el=>{
      el.textContent=!enabled?'Analitik ölçüm henüz etkin değil.':privacySignal()?'Tarayıcınızın gizlilik tercihi nedeniyle analitik ölçüm kapalı.':preference==='granted'?'İstatistiksel ölçüme izin verdiniz.':preference==='denied'?'İstatistiksel ölçüm kapalı.':'İstatistiksel ölçüm için tercihiniz bekleniyor.';
    });
    document.querySelectorAll('[data-cookie-preferences]').forEach(b=>b.hidden=!enabled||privacySignal());
  }
  function showPanel(focus=false){
    if(!enabled||privacySignal()||!panel)return;
    previousFocus=document.activeElement;
    panel.hidden=false;
    if(focus)panel.querySelector('[data-consent-reject]').focus({preventScroll:true});
  }
  function media(v){return v.id==='lk-welcome'?'welcome':v.id==='film'?'chronology':v.closest('.source-details')?'comic':'other';}
  function videoState(v){
    if(!videoStates.has(v))videoStates.set(v,{started:false,last:null,watched:0,percent:new Set(),completed:false});
    return videoStates.get(v);
  }
  function bindEvents(){
    document.addEventListener('click',e=>{
      const el=e.target instanceof Element?e.target.closest('a,button'):null;
      if(!el)return;
      if(el.matches('[data-cookie-preferences]')){showPanel(true);return;}
      if(!active)return;
      if(el.matches('button[data-doc],button[data-ref]'))send('document_open');
      else if(el.matches('button[data-case]'))send('case_open');
      if(el.matches('a')){
        try{
          const href=new URL(el.href,location.origin);
          if(href.origin===location.origin&&/\.pdf$/i.test(href.pathname))send(el.hasAttribute('download')?'pdf_download':'pdf_open');
          if(href.origin===location.origin&&href.pathname==='/altanai/')send('altanai_open');
          if(href.origin===location.origin&&sections.has(href.hash.slice(1)))send('section_view',{section:href.hash.slice(1)});
        }catch{}
      }
    },true);
    document.addEventListener('input',e=>{
      if(active&&!searchSent&&e.target instanceof HTMLInputElement&&e.target.id==='search'&&e.target.value.trim().length>0){
        searchSent=true;send('archive_search'); // Never send the search query.
      }
    });
    document.addEventListener('play',e=>{
      const v=e.target;if(!active||!(v instanceof HTMLVideoElement))return;
      const s=videoState(v);s.last=v.currentTime;
      if(!s.started){s.started=true;send('video_start',{media:media(v)});}
    },true);
    document.addEventListener('seeking',e=>{
      if(active&&e.target instanceof HTMLVideoElement)videoState(e.target).last=null;
    },true);
    document.addEventListener('timeupdate',e=>{
      const v=e.target;if(!active||!(v instanceof HTMLVideoElement)||v.paused||v.seeking||!Number.isFinite(v.duration)||v.duration<=0)return;
      const s=videoState(v),t=v.currentTime;
      if(s.last!==null&&t>s.last&&t-s.last<5)s.watched+=t-s.last;
      s.last=t;
      for(const percent of [25,50,75])if(s.watched/v.duration*100>=percent&&!s.percent.has(percent)){s.percent.add(percent);send('video_progress',{media:media(v),percent});}
    },true);
    document.addEventListener('ended',e=>{
      const v=e.target;if(!active||!(v instanceof HTMLVideoElement))return;
      const s=videoState(v);
      if(!s.completed){s.completed=true;send('video_complete',{media:media(v)});}
    },true);
  }
  function init(){
    preference=readPreference();
    updateStatus();
    if(!enabled||privacySignal()){
      if(typeof id==='string'&&id)window['ga-disable-'+id]=true;
      clearAnalyticsCookies();
      return;
    }
    panel=document.createElement('section');
    panel.id='ac-cookie-panel';panel.className='ac-cookie-panel';panel.hidden=true;
    panel.setAttribute('aria-labelledby','ac-cookie-title');
    panel.innerHTML='<div class="ac-cookie-copy"><h2 id="ac-cookie-title">İsteğe bağlı analiz çerezleri</h2><p>Siteyi geliştirmek için Google Analytics ile ziyaret ve etkileşimleri ölçebiliriz. Seçiminiz siteye erişiminizi etkilemez. <a href="/gizlilik/">Gizlilik ve çerez bilgileri</a></p></div><div class="ac-cookie-actions"><button type="button" data-consent-reject>Reddet</button><button type="button" data-consent-accept>Kabul et</button></div>';
    document.body.appendChild(panel);
    panel.querySelector('[data-consent-accept]').addEventListener('click',()=>choose('granted'));
    panel.querySelector('[data-consent-reject]').addEventListener('click',()=>choose('denied'));
    bindEvents();
    if(preference==='granted')activate();
    else{window['ga-disable-'+id]=true;clearAnalyticsCookies();if(preference===null)showPanel();}
    window.addEventListener('storage',e=>{
      if(e.key!==prefKey)return;
      const next=readPreference();
      if(next!=='granted'&&(active||loaded)){
        active=false;window['ga-disable-'+id]=true;clearAnalyticsCookies();location.reload();return;
      }
      preference=next;updateStatus();
      if(next==='granted'){closePanel();activate();}
      else if(next===null)showPanel();
      else closePanel();
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
