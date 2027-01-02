import {validReport,reportModes,reportMenus,errorTypes} from './error-protocol.js';

const endpoint='/murim/api/errors';
export const preferenceKey='gangho-error-reporting-v1',outboxKey='gangho-error-outbox-v1';
const limit=8,windowMs=5*60000,expires=86400000;
const integer=n=>Number.isSafeInteger(n)&&n>0?n:0;
const artId=n=>Number.isSafeInteger(n)&&n>=0&&n<=999?n:null;
const fingerprint=r=>[r.kind,r.type,r.reason,r.file,r.trace[0]].join('/');

// Called only on an incident. Never serialize the player, the DOM, or an action.
export function sceneOf({player,game,modal,loading,passage}={},last){
  const trial=game?.trial,info=game?.info;
  const mode=loading?'loading':passage?'passage':!game?(player?'title':'boot'):
    trial?trial.kind:game.lane?'gate':'field';
  const current=game?.hero?.state;
  const recent=game&&last&&last.info===info&&game.time>=last.at&&game.time-last.at<3?last:null;
  const active=artId(current?.id)!==null?current:null;
  return {
    mode:reportModes.includes(mode)?mode:'other',
    menu:!modal?'':reportMenus.includes(modal)?modal:'other',
    round:integer(player?.round),level:integer(player?.level),
    chapter:integer(info?info.map+1:player?Math.floor(player.step/10)+1:0),
    stage:integer(info?.stage??(player?player.step%10+1:0)),
    floor:integer(trial?.level??trial?.rank),wave:integer(game?.endless?.wave??(game?.lane?.group+1)),
    boss:game?.boss?(game.boss.fury?2:1):0,enemies:integer(game?.mobs?.length),
    skill:artId(active?.id??recent?.id),partner:artId(active?active.link?.partner:recent?.partner)
  };
}

function gameFile(src,origin){
  if(!src||typeof src!=='string')return '';
  try{
    const url=new URL(src,origin);
    if(url.origin!==origin)return '';
    return /^\/murim\/(?:art\/|media\/)?([a-z0-9_-]{1,64}\.(?:js|css|webp|ttf|mp3|mp4))$/.exec(url.pathname)?.[1]||'';
  }catch{return ''}
}
function frames(error,event,origin){
  const trace=[];
  function add(file,line,column){
    if(!file.endsWith('.js')||!line||line>9999999||column>9999999)return;
    const frame=file+':'+line+':'+column;
    if(!trace.includes(frame))trace.push(frame);
  }
  if(event?.filename)add(gameFile(event.filename,origin),integer(event.lineno),integer(event.colno));
  const stack=typeof error?.stack==='string'?error.stack.slice(0,4096):'';
  for(const row of stack.split('\n')){
    // Chrome/Android and Safari/Firefox. Discard all functions, parameters and query strings.
    if(!/^\s*(?:at |[\w.$<>]*@)/.test(row))continue;
    const m=/(?:\bat |@|\()(https?:\/\/[^\s()]+):(\d{1,7}):(\d{1,7})\)?$/.exec(row.trim());
    if(m)add(gameFile(m[1],origin),Number(m[2]),Number(m[3]));
    if(trace.length===4)break;
  }
  return trace;
}
function classify(message){
  if(typeof message!=='string')return 'unknown';
  if(/read properties of undefined|undefined is not an object/i.test(message))return 'undefined-read';
  if(/read properties of null|null is not an object/i.test(message))return 'null-read';
  if(/not a function/i.test(message))return 'not-callable';
  if(/not defined|can't find variable/i.test(message))return 'not-defined';
  if(/call stack|recursion/i.test(message))return 'stack-limit';
  if(/import|module script/i.test(message))return 'import';
  if(/network|failed to fetch|load failed/i.test(message))return 'fetch';
  return 'unknown';
}

export function installDiagnostics(host){
  const {location,document}=host;
  const version=document.querySelector('meta[name="revision"]')?.content||'local';
  const testing=['localhost','127.0.0.1','[::1]','nangman-gangho.pages.dev'].includes(location.hostname);
  let enabled=false,context=()=>({}),last=null,update=()=>{};
  let queue=[],pending=null,timer=null,failures=0;
  const seen=new Map(),reported=new WeakSet();

  function persist(){
    try{
      if(queue.length)host.sessionStorage.setItem(outboxKey,JSON.stringify(queue));
      else host.sessionStorage.removeItem(outboxKey);
    }catch{/* The game can still run and send from memory. */}
  }
  function cancelTimer(){
    if(timer!==null)host.clearTimeout(timer);
    timer=null;
  }
  function schedule(delay=0){
    if(!enabled||pending||!queue.length||timer!==null||host.navigator.onLine===false)return;
    timer=host.setTimeout(()=>{timer=null;void flush().catch(()=>{})},delay);
  }
  async function flush(){
    if(!enabled||pending||!queue.length)return;
    const now=Date.now();
    if(now-queue[0].at>=expires){
      queue=queue.filter(item=>now-item.at<expires);
      persist();
      if(!queue.length)return;
    }
    const item=queue[0],controller=new AbortController();
    pending=controller;
    const timeout=host.setTimeout(()=>controller.abort(),8000);
    let status=0;
    try{
      const response=await host.fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item),
        credentials:'omit',referrerPolicy:'origin',mode:'same-origin',redirect:'error',
        keepalive:true,signal:controller.signal
      });
      status=response.status;
    }catch{/* A failed diagnostic must never report itself. */}
    finally{host.clearTimeout(timeout)}
    if(pending!==controller)return;
    pending=null;
    if(!enabled)return;
    const retry=!status||status===200||status===408||status===429||status>=500;
    if(retry&&Date.now()-item.at<expires){
      const delay=[5000,30000,120000,600000][Math.min(failures++,3)];
      schedule(status===429?Math.max(60000,delay):delay);
    }else{
      failures=0;queue.shift();persist();schedule(1500);
    }
  }

  function configure(value){
    enabled=value;
    if(!enabled){
      cancelTimer();queue=[];persist();seen.clear();failures=0;
      pending?.abort();pending=null;last=null;
    }else schedule();
    update();
  }
  function readChoice(){
    try{
      const value=host.localStorage.getItem(preferenceKey);
      return value===null?testing:value==='on';
    }catch{return false}
  }
  function setEnabled(value){
    configure(!!value);
    try{host.localStorage.setItem(preferenceKey,enabled?'on':'off');return true}
    catch{return false}
  }

  function capture(kind,error,{file='',reason,event}={}){
    if(!enabled||queue.length>=limit)return;
    try{
      const now=Date.now();
      for(const [key,at] of seen)if(now-at>=windowMs)seen.delete(key);
      if(seen.size>=limit||reported.has(error))return;
      const trace=frames(error,event,location.origin);
      const type=errorTypes.includes(error?.name)?error.name:'Unknown';
      reason??=classify(error?.message??event?.message);
      file||=trace[0]?.split(':')[0]||'';
      const signature=fingerprint({kind,type,reason,file,trace});
      if(seen.has(signature))return;
      let scene;
      try{scene=sceneOf(context(),last)}catch{scene=sceneOf()}
      const id=Array.from(host.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      const report={id,at:now,version,kind,type,reason,file,trace,scene};
      if(!validReport(report))return;
      if(error&&typeof error==='object')reported.add(error);
      seen.set(signature,now);
      queue.push(report);persist();schedule();
    }catch{/* An exception may itself have throwing getters. */}
  }
  function onError(event){
    if(!enabled)return;
    const node=event.target;
    if(node!==host){
      if(!['SCRIPT','LINK','IMG','VIDEO','AUDIO','SOURCE'].includes(node?.tagName))return;
      const file=gameFile(node.currentSrc||node.src||node.href,location.origin);
      if(file)capture('resource',null,{file,reason:'missing'});
      return;
    }
    if(event.filename&&!gameFile(event.filename,location.origin))return;
    if(!event.error&&(!event.filename||event.message==='Script error.'))return;
    capture('exception',event.error,{event});
  }
  host.addEventListener('error',onError,true);
  host.addEventListener('unhandledrejection',event=>capture('rejection',event.reason));
  host.addEventListener('online',()=>{cancelTimer();schedule()});
  host.addEventListener('storage',event=>{
    if(event.key===preferenceKey||event.key===null)configure(readChoice());
  });
  host.addEventListener('pageshow',event=>{if(event.persisted)configure(readChoice())});
  if(readChoice()){
    try{
      const raw=host.sessionStorage.getItem(outboxKey);
      const old=raw&&raw.length<=limit*2048?JSON.parse(raw):[];
      const now=Date.now();
      if(Array.isArray(old))queue=old.filter(r=>validReport(r)&&r.at<=now&&now-r.at<expires).slice(0,limit);
      for(const r of queue)if(r.version===version&&now-r.at<windowMs)seen.set(fingerprint(r),r.at);
    }catch{/* A damaged queue is disposable. */}
    persist();configure(true);
  }else configure(false);
  return {
    get enabled(){return enabled},
    setEnabled,capture,
    connect(getScene,onChange){context=getScene;update=onChange},
    watchWorker(worker,file){
      worker.addEventListener('error',event=>capture('worker',event.error,{event,file}));
      worker.addEventListener('messageerror',()=>capture('worker',null,{file,reason:'decode'}));
    },
    released(game,action){
      if(enabled&&artId(action.id)!==null)last={info:game.info,at:game.time,id:action.id,partner:action.link?.partner};
    }
  };
}

// Standalone entry so a broken game module can be reported, and failure to
// load the reporter itself never prevents starting the game.
if(typeof window!=='undefined'&&window.document?.getElementById('errorReporter')){
  try{window.ganghoErrors=installDiagnostics(window)}catch{/* optional on restricted WebViews */}
}
