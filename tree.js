(()=>{
const [files,groups]=sourcesMap,tree=document.getElementById('tree')
let g=0,t=0,k=0
const target=new URLSearchParams(location.search).get('bag')
groups.forEach(([,topics],i)=>topics.forEach((topic,j)=>topic[3].forEach(([id],n)=>{if(target===id){g=i;t=j;k=n}})))
function render(){
 const [label,desc,refs,info]=groups[g][1][t],keys=refs.split(' ')
 const links=keys.map(key=>{const [id,p]=key.split(':'),[name,path]=files[id];return {name:name+(p?' · s. '+p:''),url:path+(p?'#page='+p:''),pdf:path.endsWith('.pdf')}})
 const current=links[k]
 tree.innerHTML='<div class="branches">'+groups.map(([name,topics],i)=>'<button aria-expanded="'+(i===g)+'" data-group="'+i+'">'+name+'<span>'+(i===g?'−':'+')+'</span></button>'+(i===g?'<div class="twigs">'+topics.map(([name],j)=>'<button data-topic="'+j+'" aria-pressed="'+(t===j)+'">'+name+'</button>').join('')+'</div>':'')).join('')+'</div><div class="leaf"><h3>'+label+'</h3><p>'+desc+'</p><div class="refs">'+links.map((l,i)=>'<button data-ref="'+i+'" aria-pressed="'+(k===i)+'">'+info[i][0]+' · '+esc(l.name)+'</button>').join('')+'</div>'+'<p class="source-note">'+esc(info[k].join(' · '))+'</p>'+reader(current.url,current.name)+'</div>'
}
tree.onclick=e=>{let b=e.target.closest('button[data-group],button[data-topic],button[data-ref]');if(!b||!tree.contains(b))return;let d=b.dataset;if(d.group!=null){if(g===+d.group){let o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',!o);b.nextElementSibling.hidden=o;tree.querySelector('.leaf').hidden=o;b.lastChild.textContent=o?'+':'−';return}g=+d.group;t=k=0}else if(d.topic!=null){t=+d.topic;k=0}else if(d.ref!=null)k=+d.ref;else return;render();if(innerWidth<780&&d.topic!=null)tree.querySelector('.leaf').scrollIntoView({block:'start'});else tree.querySelector('[data-'+Object.keys(d)[0]+'="'+Object.values(d)[0]+'"]').focus({preventScroll:true})}
render()
if(target&&/^B[0-9]{2}$/.test(target)&&innerWidth<780){
 const focusLeaf=()=>requestAnimationFrame(()=>tree.querySelector('.leaf').scrollIntoView({block:'start'}))
 if(document.readyState==='complete')focusLeaf();else addEventListener('load',focusLeaf,{once:true})
}
})()
