import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,save,saveData,resetProgress,replaceProgress} from './progress.js';
import {saveKey,copies,undoKey,fileLimit} from './save-data.js';

const open=()=>restore({guard:true});
function device(){
  const db=new Map();
  const storage={
    getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
  };
  globalThis.localStorage=storage;
  const p=open();
  return {db,storage,p};
}
function late(p){
  Object.assign(p,{round:2,step:70,level:119,kills:8721,coins:277778,stones:20759,rank:3,read:[0,1,2]});
  p.bag[0][3]=2;p.wear[0]=3;p.forge[0]=12;p.owned[2]=3;p.pages[5]=7;
  p.training[0]=16;p.decks[0][2]=2;p.activities.daily.counts.kill=61;
  return p;
}
function checkLate(p){
  assert.deepEqual([p.round,p.step,p.level,p.kills,p.coins,p.stones,p.rank],[2,70,119,8721,277778,20759,3]);
  assert.deepEqual([p.bag[0][3],p.wear[0],p.forge[0],p.owned[2],p.pages[5],p.training[0],p.decks[0][2],p.activities.daily.counts.kill],[2,3,12,3,7,16,2,61]);
}
test('a valid v1 save is protected on first open, even before pressing start',()=>{
  const {db,p}=device();
  db.set(saveKey,JSON.stringify(late(p)));
  const restored=open();
  checkLate(restored);
  assert.equal(restored._save,undefined);
  assert.equal(JSON.parse(db.get(saveKey))._save.version,1);
  assert.equal(db.get(copies[0]),db.get(saveKey));
  assert.equal(saveData.status.blocked,'');
});
test('only changes rotate the two copies across pagehide and reload',()=>{
  const {db,p}=device();
  for(let i=1;i<=3;i++){p.level=i;assert.ok(save(p))}
  assert.deepEqual(saveData.backups().map(q=>q.player.level),[3,2]);
  const before=new Map(db);
  assert.ok(save(p));assert.ok(save(open()));
  assert.deepEqual(db,before);
});
for(const [name,breakIt] of [
  ['cut off JSON',db=>db.set(saveKey,db.get(saveKey).slice(0,70))],
  ['missing primary',db=>db.delete(saveKey)],
  ['empty profile',db=>db.set(saveKey,'{}')],
  ['parseable corruption',db=>db.set(saveKey,db.get(saveKey).replace('"level":119','"level":1'))],
]){
  test('automatic recovery from '+name+' repairs the primary',()=>{
    const {db,p}=device();
    assert.ok(save(p));assert.ok(save(late(p)));
    const original=db.get(saveKey);
    breakIt(db);assert.notEqual(db.get(saveKey),original);
    checkLate(open());assert.equal(saveData.status.notice,'recovered');
    assert.equal(db.get(saveKey),original);
    checkLate(open());assert.equal(saveData.status.notice,'');
  });
}
test('a corrupt latest copy falls back to the remaining good one',()=>{
  const {db,p}=device();
  assert.ok(save(late(p)));p.level++;assert.ok(save(p));
  db.set(saveKey,'{');db.set(copies[1],'null');
  checkLate(open());assert.equal(db.get(copies[0]),db.get(saveKey));
});
test('bad primary and backups are protected from pagehide, then recoverable from a file',()=>{
  const {db,p}=device(),raw=saveData.export(late(p));
  for(const k of [saveKey,...copies])db.set(k,'{"step":70');
  const before=new Map(db),placeholder=open();
  assert.equal(saveData.status.blocked,'damaged');
  assert.equal(save(placeholder),false);assert.equal(saveData.export(placeholder),null);
  assert.equal(replaceProgress(placeholder,'{}'),false);
  assert.deepEqual(db,before);
  assert.ok(replaceProgress(placeholder,raw));assert.ok(save(placeholder));
  assert.equal(saveData.status.blocked,'');checkLate(open());
  assert.ok(!db.has(undoKey));
});
test('an explicit reset clears stale history, preserves unrelated storage and cannot resurrect old progress',()=>{
  const {db,p}=device();
  assert.ok(save(late(p)));db.set(undoKey,db.get(saveKey));db.set('unrelated','mine');
  for(const k of [saveKey,...copies])db.set(k,'?');
  const blocked=open();
  assert.equal(saveData.status.blocked,'damaged');
  assert.ok(resetProgress(blocked));assert.equal(saveData.status.blocked,'');
  assert.equal(db.get('unrelated'),'mine');assert.ok(!db.has(undoKey));
  assert.equal(saveData.backups().length,1);
  db.delete(saveKey);assert.equal(open().level,1);
});
test('file transfer between independent devices is previewed, committed, and reversible after more saves',()=>{
  const a=device();assert.ok(save(late(a.p)));
  const raw=saveData.export(a.p),untouched=new Map(a.db);
  const b=device();b.p.level=7;b.p.coins=951;assert.ok(save(b.p));
  const before=new Map(b.db);
  checkLate(saveData.preview(raw).player);assert.deepEqual(b.db,before);
  assert.ok(replaceProgress(b.p,raw));checkLate(b.p);assert.ok(save(b.p));
  assert.ok(saveData.backups().filter(q=>!q.pinned).every(q=>q.player.level===119));
  const p=open();checkLate(p);
  for(let i=0;i<5;i++){p.level++;assert.ok(save(p))}
  const [previous]=saveData.backups();assert.ok(previous.pinned);
  assert.equal(previous.player.level,7);
  assert.ok(replaceProgress(p,previous.raw));
  assert.equal(open().coins,951);assert.equal(saveData.backups()[0].player.level,124);
  assert.deepEqual(a.db,untouched);
});
test('reject wrong game, invalid checksum, legacy files, unsupported versions and oversized files without writing',()=>{
  const {db,p}=device();assert.ok(save(p));
  const raw=saveData.export(late(fresh())),before=new Map(db);
  for(const bad of ['{}','null','',raw.slice(0,-6),JSON.stringify(p),' '.repeat(fileLimit+1)+raw,
    raw.replace('nangman-gangho','other'),raw.replace('"version":1','"version":2'),raw.replace('277778','278000')]){
    assert.throws(()=>saveData.preview(bad));
    assert.equal(replaceProgress(p,bad),false);assert.deepEqual(db,before);
  }
  assert.equal(saveData.export({...p,custom:'<img onerror=alert(1)>'}),null);
  assert.equal(saveData.export({...p,custom:JSON.parse('{"__proto__":{}}')}),null);
  assert.equal(saveData.export({...p,coins:-1}),null);
});
test('unsupported primary format blocks writes even if an older copy exists',()=>{
  const {db,p}=device();assert.ok(save(p));
  db.set(saveKey,JSON.stringify({_save:{format:'nangman-gangho',version:2},newData:{}}));
  const before=new Map(db);open();assert.equal(saveData.status.blocked,'version');
  assert.ok(!save(p));assert.ok(!resetProgress(p));assert.deepEqual(before,db);
});
test('a damaged optional copy never hides the primary or the other valid copy',()=>{
  const {db,p}=device();assert.ok(save(p));assert.ok(save(late(p)));
  const bad=db.get(saveKey).replace('"version":1','"version":9');
  db.set(copies[0],bad);db.set(undoKey,bad);
  checkLate(open());assert.equal(saveData.status.blocked,'');
  assert.equal(saveData.backups().length,1);
});
test('the pre-transfer character is available by choice if the imported character and copies are lost',()=>{
  const {db,p}=device();
  assert.ok(save(late(p)));assert.ok(replaceProgress(p,saveData.export(fresh())));
  for(const key of [saveKey,...copies])db.delete(key);
  const locked=open();assert.equal(saveData.status.blocked,'damaged');
  const [before]=saveData.backups();assert.ok(before.pinned);
  assert.ok(replaceProgress(locked,before.raw));checkLate(open());
});
test('legacy data with missing inventory cannot silently reset the bag',()=>{
  const {db,p}=device();assert.ok(save(late(p)));
  db.set(saveKey,JSON.stringify({...p,bag:[],wear:[]}));
  checkLate(open());assert.equal(saveData.status.notice,'recovered');
});
test('backup quota failure does not roll back a paid transaction and retry repairs the mirror',()=>{
  const {db,storage,p}=device(),write=storage.setItem;
  storage.setItem=(k,v)=>{if(k!==saveKey)throw Error('full');write(k,v)};
  assert.ok(save(late(p)));assert.ok(saveData.status.degraded);
  checkLate(JSON.parse(db.get(saveKey)));
  storage.setItem=write;assert.ok(save(p));assert.ok(!saveData.status.degraded);
  assert.equal(db.get(saveKey),db.get(copies[0]));
});
test('failed primary writes leave the character, pin and backups intact',()=>{
  const {db,storage,p}=device(),raw=saveData.export(late(fresh()));
  assert.ok(save(p));db.set(undoKey,saveData.export({...p,level:20}));
  const before=new Map(db),write=storage.setItem;
  for(const key of [saveKey,undoKey]){
    storage.setItem=(k,v)=>{if(k===key)throw Error('full');write(k,v)};
    assert.equal(replaceProgress(p,raw),false);
    assert.equal(p.level,1);assert.deepEqual(db,before);
  }
  storage.setItem=()=>{throw Error('full')};
  assert.ok(!save({...p,level:5}));assert.ok(saveData.status.failed);
  assert.ok(!resetProgress(p));assert.deepEqual(db,before);
  storage.setItem=write;assert.ok(save(p));assert.ok(!saveData.status.failed);
});
test('a blocked browser or a failed recovery write never clobbers the last good data',()=>{
  const {db,storage,p}=device();assert.ok(save(late(p)));db.set(saveKey,'bad');
  const before=new Map(db);
  storage.setItem=()=>{throw Error('write blocked')};
  const recovered=open();
  checkLate(recovered);assert.equal(saveData.status.blocked,'storage');
  checkLate(saveData.preview(saveData.export(recovered)).player);
  assert.equal(save(p),false);
  storage.getItem=()=>{throw Error('read blocked')};
  const placeholder=open();assert.equal(saveData.status.blocked,'storage');
  assert.equal(saveData.export(placeholder),null);
  assert.ok(!save(fresh()));assert.deepEqual(db,before);
});
test('a stale tab and an invalid live profile cannot overwrite progress',()=>{
  const {db,p}=device();assert.ok(save(p));
  const before=new Map(db),newer=saveData.export(late(fresh()));
  assert.ok(!save({...p,step:100}));assert.ok(!save({...p,coins:NaN}));
  assert.deepEqual(db,before);
  db.set(saveKey,newer);assert.ok(!save(p));assert.ok(!resetProgress(p));
  assert.equal(saveData.status.blocked,'changed');assert.equal(db.get(saveKey),newer);
  checkLate(open());
});
