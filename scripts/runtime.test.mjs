import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const pub=f=>fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
function boot(skip=[]){
 const staticHtml=pub('index.html'),elements=new Map(),listeners={};
 class El{
  constructor(id=''){this.id=id;this.innerHTML='';this.textContent='';this.hidden=false;this.value='';this.dataset={};this.style={};this.open=false;this.disabled=false;this.attrs={};this.events={};let classes=new Set();this.classList={add:(...x)=>x.forEach(v=>classes.add(v)),remove:(...x)=>x.forEach(v=>classes.delete(v)),contains:x=>classes.has(x),toggle:x=>classes.has(x)?(classes.delete(x),false):(classes.add(x),true)};}
  get childElementCount(){return this.innerHTML?1:0}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn)}
  append(e){this.innerHTML+=e.textContent}
  getBoundingClientRect(){return {width:700,height:400}}
  querySelector(){return null}
  querySelectorAll(){return []}
  scrollIntoView(){}
  focus(){}
  select(){}
  showModal(){this.open=true}
  close(){this.open=false}
 }
 const get=id=>{
  if(!elements.has(id))elements.set(id,new El(id));
  return elements.get(id);
 };
 for(const m of staticHtml.matchAll(/id="([^"]+)"/g))get(m[1]);
 get('acLoadStatus').hidden=true;
 const doc={documentElement:new El('html'),getElementById:get,addEventListener:(k,fn)=>(listeners['doc:'+k]??=[]).push(fn),createElement:()=>new El(),querySelector:()=>new El(),querySelectorAll:()=>[],execCommand:()=>true};
 doc.documentElement.scrollHeight=2200;
 get('film').currentTime=0;get('film').readyState=0;get('film').duration=386;
 const storage=new Map();
 const ctx=vm.createContext({document:doc,URL,URLSearchParams,location:new URL('https://altancore.com/'),innerHeight:800,innerWidth:1440,scrollY:0,console,navigator:{clipboard:{writeText:async()=>{}}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout:()=>1,clearTimeout:()=>{},addEventListener:(k,fn)=>(listeners[k]??=[]).push(fn),HTMLElement:class{},customElements:{define(){}},requestAnimationFrame:fn=>fn()});
 vm.runInContext('globalThis.window=globalThis;',ctx);
 for(const f of ['data/investigation.js','data/pages.js','data/map.js','base.js','reader.js','app.js','tree.js'])if(!skip.includes(f))vm.runInContext(pub(f),ctx,{filename:f,timeout:3000});
 for(const fn of listeners.load||[])fn();
 return {ctx,get,doc};
}
test('application generates all core sections from source data',()=>{
 const {get,doc}=boot();
 assert.equal(doc.documentElement.dataset.acReady,'base,research,tree');
 assert.equal((get('yearTabs').innerHTML.match(/class="year-tab"/g)||[]).length,6);
 assert.equal((get('caseGrid').innerHTML.match(/class="case-card"/g)||[]).length,6);
 get('moreCases').onclick();
 assert.equal((get('caseGrid').innerHTML.match(/class="case-card"/g)||[]).length,9);
 assert.match(get('resultCount').textContent,/22 kaynak/);
 get('moreDocs').onclick();get('moreDocs').onclick();
 assert.equal((get('docGrid').innerHTML.match(/class="doc-card"/g)||[]).length,22);
 assert.equal((get('networkNodes').innerHTML.match(/data-node=/g)||[]).length,7);
 assert.match(get('tree').innerHTML,/data-group=/);
 get('nextScene').onclick();assert.match(get('sceneCounter').textContent,/2 \/ 6/);
 get('shareTop').onclick();assert.equal(get('shareDialog').open,true);
 assert.equal(get('shareUrl').value,'https://altancore.com/');
 assert.equal(get('acLoadStatus').hidden,true);
});
test('missing research does not disable tree or share',()=>{
 const {get,doc}=boot(['data/investigation.js']);
 assert.equal(doc.documentElement.dataset.acReady,'base,tree');
 assert.match(get('acLoadStatus').textContent,/Araştırma/);
 assert.match(get('tree').innerHTML,/data-group=/);
 get('shareTop').onclick();assert.equal(get('shareDialog').open,true);
});
test('missing map does not disable investigation UI',()=>{
 const {get,doc}=boot(['data/map.js']);
 assert.equal(doc.documentElement.dataset.acReady,'base,research');
 assert.match(get('acLoadStatus').textContent,/Belge ağı/);
 assert.match(get('resultCount').textContent,/22 kaynak/);
});
