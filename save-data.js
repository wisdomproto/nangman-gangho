// Synchronous commits are required by purchases, rewards and pagehide.
// Keep the v1 player fields at the root so older clients can still read them.
export const saveKey='gangho-journey-v1';
export const copies=[saveKey+':a',saveKey+':b'];
export const undoKey=saveKey+':before';
export const fileLimit=1024*1024;
const format='nangman-gangho',version=1;
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
});
// Detect accidental changes, including damage to Korean text. This is not authentication.
function checksum(text){
  let n=-1;
  for(let i=0;i<text.length;i++){
    const c=text.charCodeAt(i);
    n=(n>>>8)^table[(n^c)&255];
    n=(n>>>8)^table[(n^(c>>>8))&255];
  }
  return ((~n)>>>0).toString(16).padStart(8,'0');
}
const checkFor=(at,data)=>checksum(format+'/'+version+'/'+at+'/'+data);
function pack(data,at){
  const info={format,version,at,check:checkFor(at,data)};
  return data.slice(0,-1)+',"_save":'+JSON.stringify(info)+'}';
}
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
function safeTree(value,depth=0){
  if(depth>24)return false;
  if(typeof value==='string')return value.length<=8192&&!/[<>"\x00]/.test(value);
  if(typeof value==='number')return Number.isFinite(value);
  if(!value||typeof value!=='object')return true;
  if(Array.isArray(value))return value.length<=4096&&value.every(x=>safeTree(x,depth+1));
  return Object.keys(value).every(key=>key.length<128&&!/[<>"\x00]/.test(key)&&
    !['__proto__','constructor','prototype'].includes(key)&&safeTree(value[key],depth+1));
}
export class NewerSave extends Error{}
function unpack(raw,legacy=false){
  if(!raw||raw.length>fileLimit)return null;
  const data=JSON.parse(raw);
  if(!object(data))return null;
  const info=data._save;
  if(info===undefined&&!legacy)return null;
  if(info!==undefined){
    if(!object(info)||info.format!==format)return null;
    // A later release may no longer have the same character fields.
    if(info.version>version)throw new NewerSave();
    if(info.version!==version||!natural(info.at)||!info.at||info.at>8640000000000000)return null;
  }
  delete data._save;
  // Reject missing progress before migration can fill it with a new player's defaults.
  if(!safeTree(data)||!natural(data.level)||!data.level||!natural(data.step)||data.step>99||
    !Array.isArray(data.owned)||!data.owned.length||!Array.isArray(data.bag)||data.bag.length<3||
    !data.bag.every(row=>Array.isArray(row)&&row.length)||!Array.isArray(data.wear)||data.wear.length!==data.bag.length)return null;
  const text=JSON.stringify(data);
  if(info&&info.check!==checkFor(info.at,text))return null;
  return {at:info?.at??0,data,text};
}

export function createSaveStore({storage,fresh,hydrate,valid,now=Date.now}){
  let current=null,lastData=null,seen=false,watch=false,blocked='',notice='',degraded=false;
  let next=0,onProblem=()=>{},onWarning=()=>{},failed=false,hasProfile=false;
  function read(raw,legacy=false){
    try{
      const item=unpack(raw,legacy);
      if(item){
        const player=hydrate(item.data);
        if(valid(player))return {raw,at:item.at,player,text:item.text};
      }
    }catch(e){if(e instanceof NewerSave)throw e}
    return null;
  }
  function optional(raw){
    // A single unusable backup must not make a healthy primary inaccessible.
    try{return read(raw)}catch{return null}
  }
  function copiesOf(db){
    return copies.map((key,index)=>({index,item:optional(db.getItem(key))}))
      .filter(x=>x.item).sort((a,b)=>b.item.at-a.item.at);
  }
  function issue(reason){
    if(!blocked){blocked=reason;onProblem(reason)}
    return false;
  }
  function unchanged(db){
    if(!watch||!seen||(db.getItem(saveKey)??null)===current)return true;
    return issue('changed');
  }
  function warn(writeFailed,backupFailed){
    if(failed===writeFailed&&degraded===backupFailed)return;
    failed=writeFailed;degraded=backupFailed;
    onWarning({failed,degraded});
  }
  function mirror(db,raw){
    try{
      db.setItem(copies[next],raw);
      next=1-next;
      warn(false,false);
    }catch{
      // The primary already committed. Never tell a caller to repay the reward.
      warn(false,true);
    }
  }
  function commit(db,player,{reset=false,replace=false}={}){
    if(!unchanged(db)||blocked&&!reset&&!replace)return false;
    const {_save,...clean}=player;
    const data=JSON.stringify(clean);
    if(!reset&&!replace&&data===lastData&&current){
      if(degraded)mirror(db,current);
      else if(failed)warn(false,false);
      return true;
    }
    const at=Math.max(now(),(store.at||0)+1),raw=pack(data,at);
    if(raw.length>fileLimit||watch&&(!valid(clean)||!safeTree(clean)))return false;
    db.setItem(saveKey,raw);
    current=raw;lastData=data;seen=hasProfile=true;store.at=at;blocked='';
    if(reset||replace){
      // Old profiles must not become automatic recovery candidates.
      for(const key of reset?[...copies,undoKey]:copies){
        try{db.removeItem(key)}catch{/* keep a committed reset authoritative */}
      }
      next=0;
    }
    mirror(db,raw);
    return true;
  }
  const store={
    at:0,
    get status(){return {blocked,notice,degraded,failed,at:store.at,canExport:!blocked||hasProfile}},
    onProblem(fn){onProblem=fn},
    onWarning(fn){onWarning=fn;fn(store.status)},
    check(){
      try{return unchanged(storage())}catch{return issue('storage')}
    },
    load({guard=false}={}){
      watch=guard;seen=hasProfile=false;blocked=notice='';lastData=current=null;store.at=0;failed=degraded=false;next=0;
      try{
        const db=storage();
        current=db.getItem(saveKey)??null;seen=true;
        const main=read(current,true),history=copiesOf(db);
        const chosen=main||history[0]?.item;
        if(!chosen){
          if(current!==null||[...copies,undoKey].some(key=>db.getItem(key)!=null))issue('damaged');
          return fresh();
        }
        store.at=chosen.at;hasProfile=true;
        if(chosen.at)lastData=chosen.text;
        if(history.length)next=1-history[0].index;
        if(!main){
          notice='recovered';
          try{db.setItem(saveKey,chosen.raw);current=chosen.raw}
          catch{issue('storage')}
        }else if(!main.at){
          // A successful legacy migration gets a protected copy on first open.
          try{if(!commit(db,main.player))warn(true,true)}catch{warn(true,true)}
        }else if(!history.some(x=>x.item.raw===current))mirror(db,current);
        return chosen.player;
      }catch(e){hasProfile=false;issue(e instanceof NewerSave?'version':'storage');return fresh()}
    },
    save(player){
      if(blocked)return false;
      try{if(commit(storage(),player))return true}catch{/* a quota error can be retried */}
      if(!blocked)warn(true,degraded);
      return false;
    },
    reset(player){
      if(blocked&&blocked!=='damaged')return false;
      try{return commit(storage(),player,{reset:true})}catch{return false}
    },
    backups(){
      try{
        const db=storage(),before=optional(db.getItem(undoKey));
        const list=copiesOf(db).map(({item})=>item);
        if(before)list.unshift({...before,pinned:true});
        return list;
      }catch{return []}
    },
    export(player){
      if(!store.status.canExport)return null;
      try{
        const raw=pack(JSON.stringify(player),now());
        return read(raw)&&new TextEncoder().encode(raw).length<=fileLimit?raw:null;
      }catch{return null}
    },
    preview(raw){
      const item=read(raw);
      if(!item)throw Error('invalid');
      return item;
    },
    replace(player,raw){
      if(blocked&&blocked!=='damaged')return false;
      let db,previous,priorUndo,committed=false;
      try{
        const candidate=read(raw);
        db=storage();
        if(!candidate||!unchanged(db))return false;
        if(!blocked){
          // Do not replace a healthy save until we have a verified way back.
          priorUndo=db.getItem(undoKey);
          previous=store.export(player);
          if(!previous)return false;
          db.setItem(undoKey,previous);
          if(db.getItem(undoKey)!==previous)return false;
        }
        committed=commit(db,candidate.player,{replace:true});
        if(!committed)return false;
        return candidate.player;
      }catch{return false}
      finally{
        if(!committed&&previous){
          try{
            if(db.getItem(undoKey)===previous){
              if(priorUndo==null)db.removeItem(undoKey);
              else db.setItem(undoKey,priorUndo);
            }
          }catch{/* the primary was never changed */}
        }
      }
    }
  };
  return store;
}
