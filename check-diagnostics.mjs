import test from 'node:test';
import assert from 'node:assert/strict';
import {installDiagnostics,sceneOf,outboxKey,preferenceKey} from './diagnostics.js';
import {validReport} from './error-protocol.js';
import {workerSource} from './tools/worker-source.mjs';
import worker from './tools/pages-worker.mjs';

const origin='https://nangman-gangho.pages.dev',url=origin+'/murim/api/errors',revision='a'.repeat(40);
const sample=()=>({id:'a'.repeat(32),version:revision,at:Date.now(),kind:'exception',type:'TypeError',
  reason:'not-callable',file:'main.js',trace:['main.js:1:12'],scene:sceneOf()});
function storage(){
  const items=new Map();
  return {getItem:key=>items.get(key)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
}
function browser(options={}){
  const timers=new Map(),requests=[],listeners={},host={
    document:{querySelector:()=>({content:revision})},location:new URL(origin),crypto,
    navigator:{onLine:true},localStorage:storage(),sessionStorage:storage(),
    setTimeout:(fn,delay)=>{timers.set(fn,delay);return fn},clearTimeout:fn=>timers.delete(fn),
    addEventListener:(name,fn)=>{listeners[name]=fn},
    async fetch(path,init){requests.push({path,...init});return {status:201}},...options
  };
  const api=installDiagnostics(host);
  return {api,host,timers,requests,emit:(name,event={})=>listeners[name]({target:host,...event}),
    async tick(delay=0){
      const fn=[...timers.keys()].find(fn=>timers.get(fn)===delay);
      assert.ok(fn,'expected timer '+delay+'ms');
      timers.delete(fn);fn();await new Promise(resolve=>setImmediate(resolve));
    }};
}

test('reports contain only game coordinates and fixed fields, even when errors and the scene contain secrets',async()=>{
  const {api,emit,tick,requests,host,timers}=browser();
  const player={round:2,level:119,step:70,nickname:'SECRET',bag:['SECRET']};
  const game={trial:{kind:'xp',level:19},info:{map:7,stage:1},lane:{group:0},time:20,boss:{fury:true},mobs:[{},{}]};
  let reads=0;
  api.connect(()=>{reads++;return {player,game,modal:'book',note:'SECRET'}},()=>{});
  api.released(game,{id:12,link:{partner:13,body:'SECRET'}});
  assert.equal(reads,0);
  const error=new TypeError('SECRET is not a function');
  const filename=origin+'/murim/combat.js?name=SECRET';
  error.stack=['TypeError: SECRET (https://nangman-gangho.pages.dev/murim/secret.js:11:22)',
    '    at SECRET ('+filename+':47:3)','at https://other.example/murim/secret.js:1:1',
    'update@'+origin+'/murim/main.js:88:9','at '+origin+'/private/secret.js:3:4'].join('\n');
  for(let i=0;i<20;i++)emit('error',{error,filename,lineno:47,colno:3});
  emit('unhandledrejection',{reason:error});
  assert.equal(reads,1);
  await tick();
  assert.equal(requests.length,1);
  const req=requests[0],data=JSON.parse(req.body);
  assert.equal(req.path,'/murim/api/errors');
  assert.equal(req.credentials,'omit');
  assert.equal(req.referrerPolicy,'origin');
  assert.doesNotMatch(req.body,/secret|https?:|nickname|bag|note/i);
  assert.ok(validReport(data));
  assert.equal(data.version,revision);
  assert.equal(data.reason,'not-callable');
  assert.deepEqual(data.trace,['combat.js:47:3','main.js:88:9']);
  assert.deepEqual(data.scene,{mode:'xp',menu:'book',round:2,level:119,chapter:8,stage:1,
    floor:19,wave:1,boss:2,enemies:2,skill:12,partner:13});
  assert.equal(host.sessionStorage.getItem(outboxKey),null);
  assert.equal(timers.size,0);
});

test('skill zero is valid. Current move wins and previous casts expire on scene changes',()=>{
  const game={info:{map:2,stage:6},lane:{group:3},hero:{state:{id:0}},time:10};
  const last={info:game.info,at:9,id:12,partner:13};
  assert.equal(sceneOf({game},last).skill,0);
  assert.equal(sceneOf({game},last).partner,null);
  game.hero.state=null;
  assert.equal(sceneOf({game},last).wave,4);
  assert.equal(sceneOf({game},last).mode,'gate');
  assert.equal(sceneOf({game},last).partner,13);
  assert.equal(sceneOf({game},{...last,at:7}).skill,null);
  assert.equal(sceneOf({game},{...last,id:0,partner:null}).skill,0);
  game.info={...game.info};
  assert.equal(sceneOf({game},last).skill,null);
  assert.equal(sceneOf({game,modal:'SECRET',loading:true}).menu,'other');
  assert.equal(sceneOf().mode,'boot');
});

test('script errors at boot, worker errors and offline storage warnings stay bounded',()=>{
  const {api,host,emit,timers}=browser({navigator:{onLine:false}});
  emit('error',{filename:'chrome-extension://ab/secret.js',error:new Error()});
  emit('error',{target:{tagName:'IMG',src:'https://other.example/murim/art/secret.webp'}});
  assert.equal(host.sessionStorage.getItem(outboxKey),null);
  emit('error',{target:{tagName:'SCRIPT',src:origin+'/murim/main.js?v=SECRET'}});
  const listeners={};
  api.watchWorker({addEventListener:(name,fn)=>listeners[name]=fn},'hd-worker.js');
  listeners.error({error:new Error('SECRET')});
  listeners.messageerror();
  api.capture('storage',null,{reason:'recovered'});
  for(let i=0;i<50;i++)api.capture('resource',null,{file:'icon-'+i+'.webp',reason:'decode'});
  const records=JSON.parse(host.sessionStorage.getItem(outboxKey));
  assert.equal(records.length,8);
  assert.deepEqual(records.slice(0,4).map(r=>r.reason),['missing','unknown','decode','recovered']);
  assert.equal(records[0].file,'main.js');
  assert.equal(records[1].file,'hd-worker.js');
  assert.equal(records[3].scene.mode,'boot');
  assert.equal(timers.size,0);
});

test('retry uses the same ID, honors rate limits and never creates a reporting loop',async()=>{
  const sent=[],statuses=[0,429,503,204];
  const {api,host,tick,timers,emit}=browser({navigator:{onLine:false},fetch:async(_,init)=>{
    sent.push(init.body);const status=statuses.shift();
    if(!status)throw new TypeError('network failure');
    return {status};
  }});
  const cause={get stack(){throw new Error('broken')}};
  api.capture('exception',cause);
  emit('unhandledrejection',{reason:'SECRET'});
  assert.equal(timers.size,0);
  host.navigator.onLine=true;emit('online');
  for(const delay of [0,5000,60000,120000])await tick(delay);
  assert.equal(sent.length,4);
  assert.equal(new Set(sent).size,1);
  assert.equal(host.sessionStorage.getItem(outboxKey),null);
  assert.equal(timers.size,0);
  assert.equal(JSON.parse(sent[0]).kind,'rejection');
});

test('reloading validates the tab outbox, opt-out clears it without touching saves',async()=>{
  const sessionStorage=storage(),localStorage=storage(),save='gangho-journey-v1';
  localStorage.setItem(save,'SECRET');
  const r=sample();
  sessionStorage.setItem(outboxKey,JSON.stringify([{...r,at:1},{...r,secret:true},r]));
  const {api,timers,emit,requests,tick}=browser({sessionStorage,localStorage});
  assert.deepEqual(JSON.parse(sessionStorage.getItem(outboxKey)),[r]);
  await tick();
  assert.equal(requests.length,1);
  api.capture('loading',new Error());
  assert.equal(api.setEnabled(false),true);
  assert.equal(sessionStorage.getItem(outboxKey),null);
  assert.equal(timers.size,0);
  assert.equal(browser({localStorage}).api.enabled,false);
  localStorage.setItem(preferenceKey,'on');emit('storage',{key:preferenceKey});
  assert.ok(api.enabled);
  assert.equal(localStorage.getItem(save),'SECRET');
  assert.equal(browser({location:new URL('https://unconfigured.example')}).api.enabled,false);
  const blocked={getItem(){throw new Error()},setItem(){throw new Error()}};
  assert.equal(browser({localStorage:blocked}).api.enabled,false);
});

test('same-frame errors are suppressed across a pending reload, then allowed after five minutes',async t=>{
  let clock=Date.now();
  t.mock.method(Date,'now',()=>clock);
  const sessionStorage=storage(),options={sessionStorage,navigator:{onLine:false}};
  const first=browser(options);
  const fail=b=>b.emit('error',{filename:origin+'/murim/main.js',lineno:24,colno:2,error:new TypeError('test')});
  fail(first);
  const second=browser(options);
  clock+=299999;fail(second);
  assert.equal(JSON.parse(sessionStorage.getItem(outboxKey)).length,1);
  clock++;fail(second);
  assert.equal(JSON.parse(sessionStorage.getItem(outboxKey)).length,2);
  clock+=86400000;
  second.host.navigator.onLine=true;second.emit('online');
  await second.tick();
  assert.equal(second.requests.length,0);
  assert.equal(sessionStorage.getItem(outboxKey),null);
});

test('opting out cancels active requests and a new opt-in cannot reuse the canceled item',async()=>{
  let signal;
  const {api,tick,host,timers}=browser({fetch:(_,init)=>new Promise((_,reject)=>{
    signal=init.signal;signal.addEventListener('abort',()=>reject(new Error()));
  })});
  api.capture('canvas',null,{reason:'context-lost'});
  await tick();
  api.setEnabled(false);api.setEnabled(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(signal.aborted);
  assert.equal(timers.size,0);
  assert.equal(host.sessionStorage.getItem(outboxKey),null);
});

function post(data,headers={},to=url){
  const body=JSON.stringify(data);
  return new Request(to,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
    'Content-Length':String(Buffer.byteLength(body)),...headers},body});
}
test('Pages bundle and local receiver are write-only and reject arbitrary content',async()=>{
  const bundle=await workerSource({},[]);
  const built=(await import('data:text/javascript;base64,'+Buffer.from(bundle).toString('base64'))).default;
  for(const target of [worker,built]){
    const files=new Map();
    const env={GAME_ART:{put(key,body,options){
      assert.equal(options.onlyIf.get('If-None-Match'),'*');
      if(files.has(key))return null;
      files.set(key,JSON.parse(body));return {};
    }}};
    const r=sample(),status=async req=>(await target.fetch(req,env)).status;
    assert.equal(await status(new Request(url)),405);
    assert.equal(await status(post(r,{Origin:'https://other.example'})),403);
    assert.equal(await status(post(r,{'Content-Type':'text/plain'})),415);
    assert.equal(await status(post(r,{'Content-Length':'2049'})),413);
    for(const bad of [{id:'../x'},{message:'SECRET'},{version:'../../feedback'},{file:'a.js?token=SECRET'},
      {scene:{...r.scene,save:'SECRET'}},{scene:{...r.scene,mode:'SECRET'}},{trace:['https://example.com/secret.js:1:2']},
      {scene:{...r.scene,partner:0}},{kind:'free text'},{trace:Array(5).fill('a.js:1:2')}]){
      assert.equal(await status(post({...r,...bad})),400);
    }
    assert.equal((await target.fetch(post(r),{})).status,503);
    assert.equal(await status(post(r)),201);
    assert.equal(await status(post(r)),204);
    assert.equal(files.size,1);
    const {received,...stored}=files.get('errors/'+revision+'/'+r.id+'.json');
    assert.ok(Date.parse(received));
    assert.deepEqual(stored,r);
  }
});

test('diagnostic bursts do not use up the manual feedback quota',async()=>{
  const headers={'CF-Connecting-IP':'192.0.2.55'};
  const send=async req=>(await worker.fetch(req,{GAME_ART:{put:()=>true}})).status;
  for(let i=0;i<20;i++)assert.equal(await send(post(sample(),headers)),201);
  assert.equal(await send(post(sample(),headers)),429);
  assert.equal(await send(post({id:'b'.repeat(32),version:'local',scene:'1-1',message:'확인'},headers,
    origin+'/murim/api/feedback')),201);
});
