import assert from 'node:assert/strict';
import test from 'node:test';
import {Battle} from './combat.js';
import {laneClear} from './challenge.js';
import {lessonGear,syllabus,requirements} from './codex.js';
import {fresh,save,restore,stats,fusionPlan,equipSet,prepareExam,trialWeapon} from './progress.js';
import {setPieces,gearFor,readGearPlans,spareCount} from './gear-plans.js';
import {battleReport,applyPlans,readHistory} from './tactics.js';
import {compareForms,compareSets,trainingWear,trainingMatch,planMatches,hz,duration} from './training.js';
import {dungeon} from './economy.js';

const setup=()=>{
  const p=fresh();
  p.round=2;p.level=162;p.step=9;p.owned.fill(15);
  for(const row of p.bag){
    for(const id of [2,8,28])row[id]=1;
    row.push(1,0,1,0,0,0);
  }
  p.wear.fill(8);
  return p;
};
const plans=()=>[28,38,36].map(setPieces);
const routes={hunt:2,gate:0,boss:1,gold:1,career:0};
const live=p=>new Battle(p,undefined,undefined,false,null,{live:true});
const ok=()=>true;

test('Gear plans commit with routes, preserve manual wear, survive reload and reject locked, absent or corrupt items',t=>{
  const p=setup(),before=structuredClone(p),store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  t.after(()=>{delete globalThis.localStorage});
  assert.equal(applyPlans(p,routes,plans(),()=>false),false);
  assert.equal(applyPlans(p,routes,[setPieces(41),null,null],ok),false);
  assert.deepEqual(p,before);
  const selected=plans();
  assert.equal(applyPlans(p,routes,selected,save),true);
  selected[0][1]=0;
  const next=restore();
  assert.deepEqual(next.routes,routes);
  assert.deepEqual(next.presetGear,plans());
  assert.deepEqual(next.wear,before.wear);
  assert.deepEqual(readGearPlans(next,[[],['8',8,8,8],[8,8,8,99]]),[null,null,null]);
  next.round=1;
  assert.deepEqual(readGearPlans(next,plans()),[setPieces(28),null,null]);
  delete next.presetGear;
  assert.ok(save(next));
  assert.deepEqual(restore().presetGear,[null,null,null]);
});

test('Hunt → gate → boss → hunt actually swaps gear, stats, aura and phase labels without free healing or a cooldown reset',()=>{
  const p=setup();
  assert.ok(applyPlans(p,routes,plans(),ok));
  const g=live(p),fixed=(i,id)=>{
    assert.equal(g.loadout.preset,i);
    assert.deepEqual(g.loadout.wear,setPieces(id));
    assert.equal(g.outfit.art.id,id);
    assert.equal(g.status.strength,stats({...p,preset:i,wear:setPieces(id)}).strength);
  };
  fixed(2,36);
  g.begin(true,true);fixed(0,28);
  const last=g.cds[12]=31,ready=g.setReady=19;
  g.hero.hp=Math.floor(g.status.max*.53);
  const ratio=g.hero.hp/g.status.max;
  for(let i=0;i<3;i++){
    g.time=g.lane.entry+2*(i+1);
    g.mobs.length=0;laneClear(g);
  }
  fixed(1,38);
  assert.equal(g.hero.hp,Math.floor(g.status.max*ratio));
  assert.equal(g.cds[12],last);
  assert.equal(g.setReady,ready);
  assert.equal(g.outfit.pulse,g.time);
  const r=battleReport(g,true);
  assert.deepEqual(r.phases.map(s=>s.wear[0]),[28,28,28,38]);
  assert.equal(readHistory([r]).length,1);
  delete r.phases[0].wear;
  assert.equal(readHistory([r]).length,1);
  r.phases[0].wear=[888,0,0,0];
  assert.equal(readHistory([r]).length,0);
  g.begin(true);fixed(2,36);
  g.begin(true,true,dungeon('gold',1));fixed(1,38);
  assert.equal(p.preset,0);assert.deepEqual(p.wear,setPieces(8));
});

test('Linked equipment follows manual changes. A mixed pinned copy is shared and starts a fresh hunt sample on change',()=>{
  const p=setup(),g=live(p);
  g.time=3;assert.ok(equipSet(p,28));g.refresh();
  assert.deepEqual(g.phase.wear,setPieces(28));
  assert.equal(g.phase.at,3);
  const mixed=[8,28,2,8];
  assert.ok(applyPlans(p,{hunt:0},[mixed,mixed,null],ok));g.refresh();
  assert.deepEqual(g.loadout.wear,mixed);assert.equal(g.outfit,null);
  const phase=g.phase;
  assert.ok(equipSet(p,2));g.refresh();assert.equal(g.phase,phase);
  assert.deepEqual(gearFor(p,2),p.wear);
  assert.equal(spareCount(p,1,28),0);
  p.bag[1][28]=3;
  assert.equal(fusionPlan(p).count,0);
  p.bag[1][28]=4;
  const outcome=fusionPlan(p);
  assert.equal(outcome.count,1);assert.equal(outcome.bag[1][28],1);
  p.bag[1][28]=0;
  g.refresh();assert.deepEqual(g.loadout.wear,p.wear);
});
test('A fixed last copy cannot pay for an advanced art and the examination weapon still takes priority',()=>{
  const p=setup(),id=lessonGear.findIndex(n=>n!=null),item=lessonGear[id],slot=syllabus[id][2];
  const wear=p.wear.slice();wear[slot]=item;p.bag[slot][item]=1;
  assert.ok(applyPlans(p,routes,[setPieces(28),wear,null],ok));
  assert.equal(requirements(p,id).copies,0);
  p.bag[slot][item]++;
  assert.equal(requirements(p,id).copies,1);
  const run=prepareExam(p,1),g=live(p);
  assert.ok(run);g.begin(true,true,run);
  assert.equal(g.loadout.wear[0],trialWeapon(p,1).id);
  assert.deepEqual(g.loadout.wear.slice(1),[28,28,28]);assert.equal(g.outfit,null);
  assert.deepEqual(p.wear,setPieces(8));
});

test('Identical decks separate by effective equipment in training, including worker input and awakening controls',()=>{
  const p=setup();
  p.decks=p.decks.map(()=>[4,3,48,51,26,43,2,32]);
  assert.ok(applyPlans(p,routes,plans(),ok));
  assert.equal(planMatches(p).length,6);
  const study=compareForms(p,2,4);
  for(let i=0;i<3;i++){
    assert.deepEqual(trainingWear(p,i),p.presetGear[i]);
    assert.equal(trainingMatch(study,i,'boss').game.outfit.art.id,36);
  }
  assert.ok(applyPlans(p,routes,[setPieces(8),null,setPieces(8)],ok));
  assert.equal(planMatches(p).length,2);
});
test('Set comparisons isolate unowned pieces, keep identical skills and return reproducible totals even at the execute threshold',()=>{
  const p=setup();
  p.decks[1]=[4,3,48,51,26,43,2,32];p.artForms[1]={4:'focus'};p.linkedArts[1]=[4,26,2];
  assert.ok(applyPlans(p,routes,[null,setPieces(28),null],ok));
  const old=structuredClone(p),trial=compareSets(p,1,[41,38]);
  assert.deepEqual(trial.gearStudy.ids,[41,38]);
  assert.equal(planMatches(trial).length,6);
  for(const mode of ['boss','pack']){
    const actual=trainingMatch(p,1,mode).step(hz*duration);
    const base=trainingMatch(trial,0,mode).step(hz*duration);
    assert.deepEqual({...actual,preset:0},base);
    for(const i of [1,2]){
      const m=trainingMatch(structuredClone(trial),i,mode);
      assert.deepEqual(m.game.loadout.decks[i],p.decks[1]);
      assert.deepEqual(m.game.loadout.artForms[i],p.artForms[1]);
      assert.ok(m.step(hz*duration).rows['set:'+trial.gearStudy.ids[i-1]].damage>0);
    }
  }
  const weak=compareSets(p,1,[41,38],true),m=trainingMatch(weak,2,'boss');
  const high=trainingMatch(trial,2,'boss').step(hz*duration).rows['set:38'];
  while(!m.finished)m.step(17);
  assert.equal(m.game.boss.next,Infinity);
  const low=m.report.rows['set:38'];
  assert.equal(low.hits,high.hits);assert.ok(Math.abs(low.damage-2*high.damage)<=low.hits);
  assert.deepEqual(p,old);
  p.round=1;
  assert.ok(compareSets(p,1,[41,38]).gearStudy.ids.every(id=>id<36));
  p.decks[1].fill(null);
  assert.equal(compareSets(p,1,[38,38]),null);
});
