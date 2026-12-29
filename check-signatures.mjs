import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore} from './progress.js';
import {rivals,rivalRun,rivalsOpen,learnedSignature,equipSignature,settleRival,chooseForm,signatureForm} from './rivals.js';
import {castSignature,stepSignature,signatureStats} from './signature.js';
import {Battle} from './combat.js';

test('6-10 is the unlock boundary. Existing victories count once, even on later rounds',()=>{
  const p=fresh();
  p.step=49;p.rivalWins=5;
  assert.ok(!rivalsOpen(p));
  assert.ok(!equipSignature(p,0,()=>true));
  assert.ok(!settleRival(p,5,()=>true));
  p.step=59;assert.ok(!rivalsOpen(p));
  p.step++;
  assert.ok(rivalsOpen(p));
  assert.ok(learnedSignature(p,4));
  assert.ok(!settleRival(p,4,()=>true));
  assert.ok(!equipSignature(p,5,()=>true));
  const before=structuredClone(p.decks);
  assert.ok(equipSignature(p,0,()=>true));
  assert.ok(!equipSignature(p,3,()=>false));
  assert.equal(p.signature,0);
  assert.ok(settleRival(p,5,()=>true));
  assert.equal(p.signature,0);
  assert.ok(learnedSignature(p,5));
  p.step=0;p.round=2;
  assert.ok(learnedSignature(p,0));
  assert.ok(equipSignature(p,5,()=>true));
  assert.ok(equipSignature(p,null,()=>true));
  assert.equal(p.signature,null);
  assert.deepEqual(p.decks,before);
});

test('Save upgrade derives the collection from wins and rejects unlearned equipment',t=>{
  const p={...fresh(),step:50,rivalWins:3};
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(p),setItem(){}}});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage});
  p.signatureForms={0:'spread',1:'invalid',6:'focus'};
  assert.deepEqual(restore().signatureForms,{0:'spread'});
  delete p.signature;
  assert.ok(learnedSignature(restore(),2));
  assert.equal(restore().signature,null);
  for(const id of [0,2,3,30,-1,1.5,'1']){
    p.signature=id;
    assert.equal(restore().signature,[0,2].includes(id)?id:null);
  }
});

function duel(id=0,auto=false){
  const g=new Battle({...fresh(),step:50,auto,rivalWins:30,signature:id});
  g.begin(true,true,rivalRun(0),0);
  g.hero.x=345;g.hero.hp=g.status.max=1e7;
  Object.assign(g.boss,{x:520,hp:1e9,max:1e9,next:Infinity,speed:0});
  g.cooldown=Infinity;g.status.crit=0;g.status.attack=1;
  return g;
}

test('All 30 techniques hit enemies using their own style and extra sequence, without creating hostile hazards',()=>{
  for(const r of rivals){
    const g=duel(r.id);
    assert.ok(castSignature(g),r.name);
    const {a,zones,power}=g.signatureCast;
    assert.equal(a.art.name,r.signature);
    assert.equal(a.art,r.arts.at(-1));
    assert.ok(zones.length>=3);
    assert.ok(Math.abs(zones.length*power-signatureStats(g.p,r.id).power)<1e-6);
    assert.equal(g.lane.hazards.length,0);
    while(g.time<a.impact-.01)g.tick(1/120);
    assert.equal(g.boss.hp,g.boss.max);
    while(g.time<a.last+.75)g.tick(1/120);
    assert.ok(zones.every(z=>z.resolved));
    assert.ok(zones.some(z=>z.hit));
    assert.equal(g.hero.hp,1e7);
    assert.ok(g.boss.hp<g.boss.max,r.name);
    assert.equal(g.signatureCast,null);
    assert.ok(!castSignature(g));
  }
});

test('Manual, automatic, cooldown shared across equipment swaps and wave changes',()=>{
  const g=duel();
  g.tick(1/120);
  assert.equal(g.signatureCast,null);
  assert.ok(castSignature(g));
  const ready=g.signatureReady;
  g.lane.group++;
  stepSignature(g);
  assert.equal(g.signatureCast,null);
  assert.ok(equipSignature(g.p,29,()=>true));
  g.refresh();
  assert.equal(g.signatureReady,ready);
  assert.ok(!castSignature(g));
  g.time=ready;
  g.boss.x=980;
  assert.ok(!castSignature(g));
  g.boss.x=500;g.p.auto=true;
  stepSignature(g);
  assert.equal(g.signatureCast.a.rival,29);
  g.begin(true,true,rivalRun(0));
  assert.equal(g.signatureCast,null);
  assert.ok(!castSignature(g));
});

test('An aimed beam only hits inside its rotated segment. Sealed targets and ore are skipped',()=>{
  const g=duel(2);
  const x=g.hero.x,y=g.hero.y;
  Object.assign(g.boss,{x,y:y-170});
  const add=(dx,dy,other={})=>Object.assign(g.spawn({x:x+dx,y:y+dy},0,false),{x:x+dx,y:y+dy,hp:1e6,max:1e6},other);
  const hit=add(0,-97),miss=add(100,-97),behind=add(0,120),ore=add(0,-97,{ore:true}),sealed=add(0,-97,{seal:10});
  assert.ok(castSignature(g));
  g.time=g.signatureCast.a.impact;
  stepSignature(g);
  assert.ok(hit.hp<hit.max);
  const hp=hit.hp;
  stepSignature(g);
  assert.equal(hit.hp,hp);
  for(const e of [miss,behind,ore,sealed])assert.equal(e.hp,e.max);
});


test('Encounter requires an open album and the corresponding victory, never grants resources or costs currency',()=>{
  const p=fresh(),ok=()=>true;
  p.step=49;p.rivalWins=1;
  assert.ok(!chooseForm(p,0,'spread',ok));
  p.step=60;p.rivalWins=0;
  assert.ok(!chooseForm(p,0,'focus',ok));
  p.rivalWins=1;
  const before=structuredClone(p);
  assert.ok(!chooseForm(p,1,'focus',ok));
  assert.ok(!chooseForm(p,0,'anything',ok));
  assert.ok(!chooseForm(p,0,'focus',()=>false));
  assert.deepEqual(p,before);
  for(const form of ['focus','spread','base']){
    assert.ok(chooseForm(p,0,form,ok));
    assert.equal(signatureForm(p,0),form);
    assert.deepEqual({...p,signatureForms:{}},before);
  }
});

test('All learned forms conserve the number of contacts, total power and cooldown across one or three targets',()=>{
  for(const r of rivals){
    const outcomes=[];
    for(const form of ['focus','spread']){
      const g=duel(r.id);
      for(const offset of [65,130,-40])g.spawn({x:g.hero.x+offset,y:g.hero.y+38},0,false);
      assert.ok(chooseForm(g.p,r.id,form,()=>true));
      const hits=[];
      g.damage=(e,power)=>hits.push({e,power});
      assert.ok(castSignature(g));
      const s=g.signatureCast;
      while(g.time<s.finish+.02){g.time+=1/120;stepSignature(g)}
      assert.equal(hits.length,s.zones.length,r.signature);
      assert.equal(new Set(hits.map(h=>h.e)).size,form==='focus'?1:3);
      assert.equal(hits[0].e,g.boss);
      const {power,cd}=signatureStats(g.p,r.id);
      assert.ok(Math.abs(hits.reduce((total,h)=>total+h.power,0)-power)<1e-6);
      assert.equal(g.signatureReady,cd);
      outcomes.push([hits.length,cd,power]);
    }
    assert.deepEqual(...outcomes);
  }
});

test('Form aim follows motion until impact, snapshot stays fixed after impact and does not leak into a fresh wave',()=>{
  const g=duel();
  chooseForm(g.p,0,'focus',()=>true);
  assert.ok(castSignature(g));
  const s=g.signatureCast,z=s.zones[0];
  g.boss.y+=39;
  chooseForm(g.p,0,'spread',()=>true);
  g.time=z.impact;stepSignature(g);
  const hitY=g.boss.y,hp=g.boss.hp;
  assert.ok(z.hit&&hp<g.boss.max);
  assert.equal(s.form,'focus');
  g.boss.y-=50;stepSignature(g);
  assert.equal(z.mark.y,hitY);
  g.lane.group++;
  g.time=s.a.last;stepSignature(g);
  assert.equal(g.boss.hp,hp);
  assert.equal(g.signatureCast,null);
});
