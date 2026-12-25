import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../ops/counter-worker.js';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('../ops/counter-schema.sql',import.meta.url),'utf8'));
db.exec('UPDATE counters SET total=12 WHERE id=1'); // isolated test only, never in production
const binding={
 prepare(sql){return {args:[],sql,bind(...args){this.args=args;return this},first(){return Promise.resolve(db.prepare(sql).get())}}},
 async batch(commands){return commands.map(({sql,args})=>sql.startsWith('SELECT')?{results:[db.prepare(sql).get(...args)]}:(db.prepare(sql).run(...args),{results:[]}))}
};
const endpoint='https://ziyaretci-sayaci.erdoganaltan.workers.dev/';
const fetcher=(method,origin,token)=>worker.fetch(new Request(endpoint,{method,headers:{...(origin?{'Origin':origin}:{}),...(method==='POST'?{'Content-Type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify({token})}:{})}),{DB:binding});
test('real SQLite schema preserves count and deduplicates repeated tabs',async()=>{
 const origin='https://altancore.com',token='12345678-abcd-4abc-aabc-1234567890ab';
 let r=await fetcher('OPTIONS',origin);assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await fetcher('GET',origin);assert.equal((await r.json()).total,12);
 r=await fetcher('POST',origin,token);assert.equal((await r.json()).total,13);
 r=await fetcher('POST',origin,token);assert.equal((await r.json()).total,13);
 r=await fetcher('POST','https://www.altancore.com','87654321-abcd-4abc-aabc-1234567890ab');assert.equal((await r.json()).total,14);
 r=await fetcher('POST','https://untrusted.invalid',token);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 r=await fetcher('POST',origin,'bad');assert.equal(r.status,400);
 r=await fetcher('GET','https://kamu-zarari-yolsuzluk.erdoganaltan.workers.dev');assert.equal((await r.json()).total,14);
 db.exec(fs.readFileSync(new URL('../ops/counter-schema.sql',import.meta.url),'utf8')); // idempotent schema check
 r=await fetcher('GET',null);assert.equal((await r.json()).total,14);
});
