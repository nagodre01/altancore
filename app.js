'use strict';
const data=window.BC_DATA;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const docs=new Map(data.documents.map(d=>[d.id,d]));
const cases=new Map(data.cases.map(c=>[c.id,c]));
let scene=0,category='Tümü',caseLimit=6,docLimit=6,nodeId='cu',savedOnly=false,activeDetail=null,toastTimer;
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem('bc01.saved')||'[]'));if(localStorage.getItem('bc01.large')==='1')document.documentElement.classList.add('large-text')}catch{}
const saveStorage=()=>{try{localStorage.setItem('bc01.saved',JSON.stringify([...saved]))}catch{}};
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function approvedExcerpts(d){return (d.excerpts||[]).filter(e=>e.redaction==='approved'&&e.source_file_verified===true&&/^assets\/evidence\/[a-z0-9-]+\.pdf$/.test(e.url))}
function safeUrl(d){const e=approvedExcerpts(d)[0];if(!e)return null;try{const v=new URL(e.url,location.href);return v.origin===location.origin?v.href:null}catch{return null}}
const lmLabel=d=>({supported:'NotebookLM: eşleştirme bildirildi',partial:'Kısmi eşleştirme',missing:'Birincil kaynak eksik'}[d.lm_assessment]||'Eşleştirme bekliyor');
function notes(title,items){return items?.length?'<details class="source-details"><summary>'+esc(title)+'</summary><ul>'+items.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></details>':''}
function evidenceLinks(d){const list=approvedExcerpts(d);return list.length>1?'<div class="dialog-docs"><h3>Kaynak PDF kesitleri</h3><p class="source-note">Bağlı dosyalar özgün nüshadan alınmış seçili görüntülerdir; kişisel veri ve imza alanları dışarıda bırakılmıştır. Tam belge yerine geçmez.</p>'+list.map(e=>'<a class="linked-doc" href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer"><i aria-hidden="true">▤</i><span>'+esc(e.title)+'<small class="source-caption">'+esc(e.reference)+'</small></span><small>PDF ↗</small></a>').join('')+'</div>':''}
function mappingList(d){return '<div class="dialog-docs"><h3>NotebookLM kaynak künyeleri ('+(d.matches||[]).length+')</h3><p class="source-note">Bu eşleştirmeler NotebookLM raporundan aktarılmıştır; her kaynak dosya bağımsız incelenmiş değildir. PDF indeksi yalnızca raporda varsa gösterilir.</p>'+(d.matches||[]).map(m=>'<div class="record-panel mapping-record"><h3>'+esc(m.document_title)+'</h3><p>'+esc(m.source_filename)+' · '+esc(m.printed_page||'Basılı sayfa belirtilmedi')+'</p><p>'+[m.document_date,m.document_number,m.pdf_page_index==null?null:'PDF sayfa: '+m.pdf_page_index+(m.pdf_page_end_index&&m.pdf_page_end_index!==m.pdf_page_index?'–'+m.pdf_page_end_index:'')].filter(Boolean).map(esc).join(' · ')+'</p><p class="source-note">'+esc(m.supports_which_claim)+'</p></div>').join('')+notes('Kaynak sınırlamaları',d.limitations)+'</div>'}

function docLink(id){const d=docs.get(id);if(!d)return '';return '<button class="linked-doc" data-doc="'+esc(d.id)+'"><i aria-hidden="true">▤</i><span>'+esc(d.title)+'</span><small>'+esc(d.id)+'</small></button>'}
function linkList(ids){return ids.map(docLink).join('')}
function updateProgress(){let max=document.documentElement.scrollHeight-innerHeight;$('progress').style.width=(max>0?scrollY/max*100:0)+'%'}
addEventListener('scroll',updateProgress,{passive:true});addEventListener('resize',updateProgress);
$('menuBtn').addEventListener('click',()=>{let on=$('nav').classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',String(on))});
$('nav').addEventListener('click',e=>{if(e.target.closest('a')){$('nav').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')}});
$('reading').setAttribute('aria-pressed',String(document.documentElement.classList.contains('large-text')));
$('reading').addEventListener('click',()=>{let on=document.documentElement.classList.toggle('large-text');$('reading').setAttribute('aria-pressed',String(on));try{localStorage.setItem('bc01.large',on?'1':'0')}catch{}notify(on?'Büyük yazı modu açık':'Standart yazı boyutu')});
function sceneArt(s){
 let art='';
 if(s.visual==='date')art='<div class="split-art"><div class="art-block"><span>İsnat edilen gün</span><b>30 Ekim</b><span>2020</span></div><div class="connector">3 gün</div><div class="art-block"><span>Tebliğ</span><b>2 Kasım</b><span>2020</span></div></div>';
 if(s.visual==='purchase')art='<div class="split-art"><div class="art-block"><span>Bakım ve dolum</span><b>126963</b><span>İstem numarası</span></div><div class="connector">↔</div><div class="art-block"><span>Parça alımı</span><b>19/3060</b><span>Alım dosyası</span></div></div>';
 if(s.visual==='start')art='<div class="art-main"><span class="art-symbol" aria-hidden="true">▤</span><div class="big">E.33116</div><span class="tiny">04.08.2017 · Teknik görevlendirme</span></div>';
 if(s.visual==='audit')art='<div class="split-art"><div class="art-block"><span>Sayıştay</span><b>2020</b><span>Denetim raporu</span></div><div class="connector">↔</div><div class="art-block"><span>YÖK</span><b>2021</b><span>Değerlendirme</span></div></div>';
 if(s.visual==='court')art='<div class="split-art"><div class="art-block"><span>İş Mahkemesi</span><b>2022</b><span>İşe iade kararı</span></div><div class="connector">›</div><div class="art-block"><span>İstinaf</span><b>2023</b><span>BAM kararı</span></div></div>';
 if(s.visual==='new')art='<div class="art-main"><div class="big">96</div><span class="tiny">Sayfalık kaynak seti · CİMER</span><span class="tiny">2026/85612 soruşturma kaydı</span></div>';
 return '<div class="scene-art" aria-label="Dönemin görsel özeti">'+art+'<span class="art-mini">'+(s.visual==='date'?'Tutanak düzenleme: 3 Kasım 2020':'Kaynak özetine göre')+'</span></div>';
}
function renderScene(){
 const s=data.scenes[scene];
 $('yearTabs').innerHTML=data.scenes.map((x,i)=>'<button class="year-tab" role="tab" id="year-'+i+'" aria-selected="'+(i===scene)+'" aria-controls="timelineBody" tabindex="'+(i===scene?0:-1)+'" data-scene="'+i+'">'+esc(x.year)+'</button>').join('');
 $('timelineBody').setAttribute('aria-labelledby','year-'+scene);
 $('timelineBody').innerHTML='<div class="scene-copy"><div class="scene-year">'+esc(s.year)+'</div><div class="eyebrow">'+esc(s.date)+'</div><h3>'+esc(s.title)+'</h3><p>'+esc(s.summary)+'</p><div class="scene-links"><button class="btn dark" data-case="'+esc(s.case)+'">İlgili vakayı incele</button><button class="btn outline" data-scene-docs="'+scene+'">Kaynaklar ('+s.docs.length+')</button></div></div>'+sceneArt(s);
 $('prevScene').disabled=scene===0;$('nextScene').disabled=scene===data.scenes.length-1;$('sceneCounter').textContent=(scene+1)+' / '+data.scenes.length+' dönem';
}
function selectScene(i,focus=false){scene=Math.max(0,Math.min(data.scenes.length-1,i));renderScene();if(focus)$('year-'+scene).focus()}
$('yearTabs').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End'){e.preventDefault();selectScene(e.key==='Home'?0:e.key==='End'?data.scenes.length-1:scene+(e.key==='ArrowRight'?1:-1),true)}});
$('prevScene').onclick=()=>selectScene(scene-1);$('nextScene').onclick=()=>selectScene(scene+1);
function metric(c){return '<div class="case-numbers"><div><b>'+esc(c.leftValue)+'</b><span>'+esc(c.leftTitle)+'</span></div><div class="middle" aria-hidden="true">↔</div><div><b>'+esc(c.rightValue)+'</b><span>'+esc(c.rightTitle)+'</span></div></div><div class="metric">'+esc(c.metric)+'</div>'}
function renderCases(){
 let categories=['Tümü',...new Set(data.cases.map(c=>c.category))];$('caseFilters').innerHTML=categories.map(c=>'<button class="chip" data-cat="'+esc(c)+'" aria-pressed="'+(category===c)+'">'+esc(c)+'</button>').join('');
 const list=data.cases.filter(c=>category==='Tümü'||c.category===category);
 $('caseGrid').innerHTML=list.slice(0,caseLimit).map(c=>'<article class="case-card"><div class="case-visual theme-'+esc(c.category)+'">'+metric(c)+'</div><div class="case-body"><div class="category">'+esc(c.category)+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.intro)+'</p><div class="case-bottom"><button class="text-btn" data-case="'+esc(c.id)+'">Karşılaştırmayı aç</button><small>'+c.docs.length+' kayıt</small></div></div></article>').join('')+(list.length>caseLimit?'<div class="more-wrap"><button class="btn outline" id="moreCases">Diğer '+(list.length-caseLimit)+' vakayı göster</button></div>':'');
 const more=$('moreCases');if(more)more.onclick=()=>{caseLimit=list.length;renderCases()};
}
function dialog(title,kicker,html){$('dialogKicker').textContent=kicker;$('dialogContent').innerHTML='<h2 class="dialog-title" id="detailTitle">'+esc(title)+'</h2>'+html;if(!$('detailDialog').open)$('detailDialog').showModal();$('detailDialog').scrollTop=0;}
function openCase(id){const c=cases.get(id);if(!c)return;activeDetail={kind:'case',id};const verified=c.docs.map(docs.get.bind(docs)).filter(d=>d&&safeUrl(d));dialog(c.title,c.status,'<p class="dialog-intro">'+esc(c.intro)+'</p><div class="compare-metric">'+metric(c)+'</div><div class="compare-side"><div class="record-panel"><span class="label-meta">İlk kayıt / anlatım</span><h3>'+esc(c.leftTitle)+'</h3><p>'+esc(c.left)+'</p></div><div class="record-panel"><span class="label-meta">Karşılaştırılan kayıt / başvuru</span><h3>'+esc(c.rightTitle)+'</h3><p>'+esc(c.right)+'</p></div></div><div class="question"><strong>İnceleme sorusu</strong><br>'+esc(c.question)+'</div><p class="source-note">Bu metinler NotebookLM kaynak özetinden aktarılmıştır; belge alıntısı veya bağımsız doğrulama değildir.</p>'+notes('Kaynak düzeltmeleri',c.corrections)+notes('İnceleme sınırları',c.limitations)+notes('Açık sorular',c.open_questions)+(verified.length>=2?'<button class="btn outline" data-compare="'+esc(id)+'">Belge kesitlerini yan yana aç</button>':'')+'<div class="dialog-docs"><h3>İlişkili kaynak kayıtları</h3>'+linkList(c.docs)+'</div><div class="dialog-buttons"><button class="btn dark" data-share-case="'+esc(id)+'">Bu vakayı paylaş</button></div>')}
function openSceneDocs(i){const s=data.scenes[i];if(!s)return;activeDetail={kind:'scene',id:i};dialog(s.title,s.year+' · KAYNAK KAYITLARI','<p class="dialog-intro">'+esc(s.summary)+'</p>'+linkList(s.docs)+'<div class="dialog-buttons"><button class="btn dark" data-case="'+esc(s.case)+'">İlgili vakaya geç</button></div>')}
function openDoc(id){const d=docs.get(id);if(!d)return;const prior=activeDetail;activeDetail={kind:'doc',id,previous:prior?.kind==='doc'?prior.previous:prior};const url=safeUrl(d);const related=data.cases.filter(c=>c.docs.includes(id));const savedTxt=saved.has(id)?'★ Listemden çıkar':'☆ İnceleme listeme ekle';const embed=url?reader(url,d.title):'';
 dialog(d.title,d.id+' · '+d.status,'<p class="dialog-intro">'+esc(d.summary)+'</p><div class="record-info">'+[['Tarih',d.date],['Kurum',d.institution],['Evrak / dosya no',d.reference],['Ek / sayfa',d.page],['Belge türü',d.kind],['Eşleştirme',lmLabel(d)],['PDF durumu',url?'Seçili kaynak kesiti bağlı':'İlgili kaynaklar belge ağında']].map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>'+originals(d)+embed+evidenceLinks(d)+mappingList(d)+'<div class="dialog-buttons">'+(activeDetail.previous?.kind==='case'?'<button class="btn outline" data-case="'+esc(activeDetail.previous.id)+'">Vakaya dön</button>':'')+'<button class="btn dark" data-save="'+esc(id)+'">'+savedTxt+'</button><button class="btn outline" data-share-doc="'+esc(id)+'">Kaydı paylaş</button></div><div class="dialog-docs"><h3>Bağlantılı vakalar</h3>'+related.map(c=>'<button class="linked-doc" data-case="'+esc(c.id)+'"><i aria-hidden="true">⇄</i><span>'+esc(c.title)+'</span></button>').join('')+'</div>');
}
function openCompare(id){const c=cases.get(id);if(!c)return;const available=c.docs.map(docs.get.bind(docs)).filter(d=>d&&safeUrl(d));if(available.length<2)return;activeDetail={kind:'case',id};dialog(c.title,'BELGE KESİTLERİ','<p class="dialog-intro">Karşılaştırmak istediğiniz iki seçili kaynak kesitini açın; tam belgelerin yerini tutmaz.</p><div class="compare-side">'+[0,1].map(i=>'<div><label>Belge '+(i+1)+'<select class="compare-select" data-pane="'+i+'">'+available.map((d,j)=>'<option value="'+esc(d.id)+'" '+(j===i?'selected':'')+'>'+esc(d.title)+'</option>').join('')+'</select></label><div id="pane-'+i+'">'+reader(safeUrl(available[i]),available[i].title)+'</div></div>').join('')+'</div><button class="btn outline" data-case="'+esc(id)+'">Vakaya dön</button>');document.querySelectorAll('.compare-select').forEach(s=>s.onchange=()=>{$('pane-'+s.dataset.pane).innerHTML=reader(safeUrl(docs.get(s.value)),docs.get(s.value).title)})}
$('closeDetail').onclick=()=>$('detailDialog').close();$('detailDialog').addEventListener('click',e=>{if(e.target===$('detailDialog'))$('detailDialog').close()});
$('detailDialog').addEventListener('close',()=>{activeDetail=null});
function fmtTime(t){t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const film=$('film');
const chapterTimes=[0,50,75,175,225,250,325];const chapterTitles=['Giriş','2017: Başlangıç','2019: Alımlar ve bildirimler','2020: Tutanak ve fesih','2020–2021: Denetim','2022–2023: Yargı','2026: Yeni süreç'];
function renderChapters(){const t=film.currentTime||0;let idx=chapterIndex(t);if(idx<0)idx=0;
 $('chapterList').innerHTML=chapterTitles.map((title,i)=>'<button class="chapter-btn '+(i===idx?'active':'')+'" data-time="'+chapterTimes[i]+'" aria-current="'+(i===idx?'true':'false')+'"><time>'+fmtTime(chapterTimes[i])+'</time><span>'+esc(title)+'</span></button>').join('');
 const s=data.scenes[Math.max(0,idx-1)];$('chapterInfo').innerHTML='<div class="chapter-info">İlgili konu: <button class="text-btn" data-case="'+esc(s.case)+'">'+esc(cases.get(s.case).title)+'</button></div>';
}
let lastChapter=-1;film.addEventListener('timeupdate',()=>{let i=chapterIndex(film.currentTime);if(i!==lastChapter){lastChapter=i;renderChapters()}});
film.addEventListener('error',()=>notify('Video yüklenemedi. Bağlantıyı ve tarayıcınızı kontrol edin.'));
const seekVideo=t=>{const apply=()=>{film.currentTime=Math.min(t,Math.max(0,film.duration||t));renderChapters()};if(film.readyState>0)apply();else film.addEventListener('loadedmetadata',apply,{once:true})};
function renderNetwork(){
 const central=data.nodes.find(n=>n.id==='cu');const panel=$('networkCanvas');const rect=panel.getBoundingClientRect();$('networkLines').innerHTML=data.nodes.filter(n=>n.id!=='cu').map(n=>{let dx=(n.x-central.x)/100*rect.width,dy=(n.y-central.y)/100*rect.height;return '<span class="network-line '+(nodeId===n.id||nodeId==='cu'?'active':'')+'" style="left:'+central.x+'%;top:'+central.y+'%;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)*180/Math.PI+'deg)"></span>'}).join('');
 $('networkNodes').innerHTML=data.nodes.map(n=>'<button class="network-node '+(nodeId===n.id?'active':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" data-node="'+esc(n.id)+'" aria-pressed="'+(n.id===nodeId)+'"><strong>'+esc(n.name)+'</strong><small>'+esc(n.subtitle)+'</small></button>').join('');
 const n=data.nodes.find(n=>n.id===nodeId);$('nodeDetails').innerHTML='<div class="eyebrow">'+esc(n.subtitle)+'</div><h3>'+esc(n.name)+'</h3><p>'+esc(n.desc)+'</p><div class="label-meta">'+n.docs.length+' ilişkili kayıt</div>'+linkList(n.docs);
}
let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(renderNetwork,100)});
const fold=s=>String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
function fillFilter(id,items){$(id).innerHTML='<option value="">Tümü</option>'+items.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')}
function visibleDocs(){const q=fold($('search').value.trim());return data.documents.filter(d=>(!savedOnly||saved.has(d.id))&&(!$('yearFilter').value||d.year===$('yearFilter').value)&&(!$('institutionFilter').value||d.institution===$('institutionFilter').value)&&(!$('statusFilter').value||d.status===$('statusFilter').value)&&(!q||fold([d.title,d.summary,d.date,d.reference,d.institution,d.page,d.kind,d.id,...(d.matches||[]).flatMap(m=>[m.source_filename,m.document_title,m.document_number])].join(' ')).includes(q)))}
function renderDocs(){const list=visibleDocs();$('resultCount').textContent=list.length+' kaynak kaydı · '+list.filter(safeUrl).length+' PDF kesiti bağlı kayıt';$('savedFilter').textContent=(savedOnly?'★':'☆')+' İnceleme listem ('+saved.size+')';$('savedFilter').setAttribute('aria-pressed',String(savedOnly));$('docGrid').innerHTML=list.length?list.slice(0,docLimit).map(d=>'<article class="doc-card"><header><span class="doc-type">'+esc(d.kind)+'</span><span>'+esc(d.date)+'</span></header><h3>'+esc(d.title)+'</h3><p>'+esc(d.institution)+' · '+esc(d.reference)+'</p><span class="pending">'+(safeUrl(d)?'PDF kesiti bağlı · '+esc(lmLabel(d)):esc(lmLabel(d)))+'</span><div class="doc-foot"><button class="text-btn" data-doc="'+esc(d.id)+'">Kaydı incele</button><button class="text-btn" data-save="'+esc(d.id)+'" aria-label="'+(saved.has(d.id)?'Listemden çıkar':'Listeme ekle')+'">'+(saved.has(d.id)?'★':'☆')+'</button></div></article>').join('')+(list.length>docLimit?'<div class="more-wrap"><button class="btn outline" id="moreDocs">Diğer '+(list.length-docLimit)+' kaydı göster</button></div>':''):'<div class="empty"><strong>Bu filtrelerle kayıt bulunamadı.</strong><p>Aramayı veya filtreleri değiştirin.</p></div>';const more=$('moreDocs');if(more)more.onclick=()=>{docLimit+=9;renderDocs()}}
['search','yearFilter','institutionFilter','statusFilter'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{docLimit=6;renderDocs()}));
$('savedFilter').onclick=()=>{savedOnly=!savedOnly;docLimit=6;renderDocs()};$('reset').onclick=()=>{$('search').value='';['yearFilter','institutionFilter','statusFilter'].forEach(i=>$(i).value='');savedOnly=false;docLimit=6;renderDocs()};
function toggleSave(id){if(!docs.has(id))return;const has=saved.has(id);if(has)saved.delete(id);else saved.add(id);saveStorage();renderDocs();if(activeDetail?.kind==='doc'&&activeDetail.id===id){const b=$('dialogContent').querySelector('[data-save]');if(b)b.textContent=has?'☆ İnceleme listeme ekle':'★ Listemden çıkar'}notify(has?'İnceleme listenizden çıkarıldı':'İnceleme listenize eklendi')}
function openShare(label,param,value){const u=new URL(location.href);u.search='';u.hash='';if(param)u.searchParams.set(param,value);$('shareUrl').value=u.href;$('shareLabel').textContent=label;$('shareX').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(label)+'&url='+encodeURIComponent(u.href);$('shareLinkedIn').href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(u.href);$('shareDialog').showModal()}
$('closeShare').onclick=()=>$('shareDialog').close();$('shareDialog').addEventListener('click',e=>{if(e.target===$('shareDialog'))$('shareDialog').close()});
$('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText($('shareUrl').value);notify('Bağlantı kopyalandı')}catch{$('shareUrl').select();if(document.execCommand('copy'))notify('Bağlantı kopyalandı');else notify('Bağlantıyı seçip elle kopyalayabilirsiniz')}};
$('shareTop').onclick=()=>openShare('Çukurova Üniversitesi: kamu zararı ve yolsuzluk iddiaları, 2017–2026 | Belgeler Konuşuyor');$('filmShare').onclick=()=>openShare('Belgeler Konuşuyor · Video '+fmtTime(film.currentTime),'t',Math.floor(film.currentTime));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.scene!==undefined)selectScene(Number(d.scene),true);
 else if(d.cat!==undefined){category=d.cat;caseLimit=6;renderCases()}
 else if(d.case)openCase(d.case);
 else if(d.doc)openDoc(d.doc);
 else if(d.sceneDocs!==undefined)openSceneDocs(Number(d.sceneDocs));
 else if(d.node){nodeId=d.node;renderNetwork();document.querySelector('[data-node="'+nodeId+'"]')?.focus()}
 else if(d.time!==undefined){seekVideo(Number(d.time))}
 else if(d.save)toggleSave(d.save);
 else if(d.shareCase)openShare('Belgeler Konuşuyor · '+cases.get(d.shareCase).title,'vaka',d.shareCase);
 else if(d.shareDoc)openShare('Belgeler Konuşuyor · '+docs.get(d.shareDoc).title,'belge',d.shareDoc);
 else if(d.compare)openCompare(d.compare);
 else if(d.imageZoom){let img=$('docImage');if(img){let z=Number(img.dataset.zoom||100)+Number(d.imageZoom)*20;z=Math.max(60,Math.min(240,z));img.dataset.zoom=z;img.style.maxWidth='none';img.style.width=z+'%';$('imagePercent').textContent=z+'%'}}
});
renderScene();renderCases();renderChapters();renderNetwork();
fillFilter('yearFilter',[...new Set(data.documents.map(d=>d.year))].sort());fillFilter('institutionFilter',[...new Set(data.documents.map(d=>d.institution))].sort((a,b)=>a.localeCompare(b,'tr')));fillFilter('statusFilter',[...new Set(data.documents.map(d=>d.status))]);renderDocs();$('path-count').textContent=data.documents.length+' kayıt';
const params=new URLSearchParams(location.search);if(params.has('vaka')){const id=params.get('vaka');if(cases.has(id))openCase(id)}else if(params.has('belge')){const id=params.get('belge');if(docs.has(id))openDoc(id)}else if(params.has('t')){let t=Number(params.get('t'));if(Number.isFinite(t)&&t>=0){$('belgesel').scrollIntoView();seekVideo(t)}}

function originals(d){
 const ids=[[1,2,3,4],[8,9,10,11,7],[25],[28,23,24,26,27],[35,36,37,38],[40,41],[39],[12,13,14,19],[42],[44,45],[15,16,17,18,20],[53,54,51,52],[55],[56],[33],[32,34],[29,30,31],[43],[57,58,59],[46,47,48,49],[43],[5,6,21,22]][Number(d.id.slice(2))-1]
 const notes=sourcesMap[1].flatMap(([,ts])=>ts.flatMap(t=>t[3]))
 return '<div class="dialog-docs"><h3>Belge ağında incele</h3>'+ids.map(n=>{const [id,note]=notes[n-1];return '<p><a href="?bag='+id+'#harita" target="_blank" rel="noopener">'+id+' · '+esc(note)+' ↗</a></p>'}).join('')+'</div>'
}

function chapterIndex(time){for(let i=chapterTimes.length-1;i>=0;i--)if(time>=chapterTimes[i])return i;return -1}
