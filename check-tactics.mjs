import assert from 'node:assert/strict';
import test from 'node:test';
import {Battle} from './combat.js';
import {fresh,restore,save,stats,prepareExam,slotLevels} from './progress.js';
import {activeDeck} from './codex.js';
import {laneClear,reviveGate} from './challenge.js';
import {dungeon,archiveRun} from './economy.js';
import {rivalRun,hermitLesson} from './rivals.js';
import {battleReport,rememberBattle,totals,usable,presetFor,readHistory} from './tactics.js';
import {trainingMatch} from './training.js';

function setup(){
  const p=fresh();
  p.level=200;p.step=99;p.owned.fill(15);
  p.decks=[[4,3,48,51,26,43,2,32],[44,50,40,48,53,45,49,3],[26,43,4,3,2,32,40,48]];
  p.artForms=[{4:'sweep'},{50:'sweep'},{4:'focus'}];
  p.linkedArts=[[4,26,2],[44,40],[26,4,2,40]];
  p.routes={hunt:1,gate:0,boss:2,xp:2};
  p.encounters.found=['hermit'];
  return p;
}
const live=(p,lane=false,run=null)=>new Battle(p,undefined,undefined,lane,run,{live:true});

test('Hunt, normal packs, gate boss and return use independent presets, preserving the edit tab and cooldowns',()=>{
  const p=setup(),decks=structuredClone(p.decks);
  const g=live(p);
  assert.equal(g.loadout.preset,1);
  assert.deepEqual(activeDeck(g.loadout),p.decks[1]);
  assert.deepEqual(g.links.map(q=>q.id),[44,40]);
  g.request(26);assert.equal(g.pending,-1);
  g.request(50);assert.equal(g.pending,44); // Both slots queue 천마지진.
  g.begin(true,true);
  assert.equal(g.loadout.preset,0);
  const initial=g.stance(4,g.mobs[0],0,.1,.1);
  assert.equal(initial.form,'sweep');
  const last=g.cds[4];
  for(let i=0;i<3;i++){
    assert.equal(g.loadout.preset,0);
    g.mobs.length=0;
    g.time=g.lane.entry+2*(i+1);
    laneClear(g);
  }
  assert.equal(g.loadout.preset,2);
  assert.equal(g.status.points[40],stats({...p,preset:2}).points[40]);
  assert.deepEqual(g.links.map(q=>q.id),[26,4,2,40]);
  assert.equal(g.cds[4],last);
  assert.equal(g.stance(4,g.boss,0,.1,.1).form,'focus');
  assert.deepEqual(battleReport(g).phases.map(s=>s.time),[2,2,2,0]);
  assert.deepEqual(battleReport(g).phases.map(s=>s.forms[4]),['sweep','sweep','sweep','focus']);
  g.begin(true);
  assert.equal(g.loadout.preset,1);
  assert.equal(p.preset,0);assert.deepEqual(p.decks,decks);
  assert.deepEqual(p.battleLog,[]);
  p.step=70;g.begin(true,true);
  for(let i=0;i<3;i++){g.mobs.length=0;laneClear(g)}
  assert.equal(g.loadout.preset,0);
  assert.equal(g.route,'gate');
});

test('Dormant or empty routes fall back without populating any slot or changing a manual preset',()=>{
  const p=fresh();
  p.preset=2;p.decks[1].fill(null);p.decks[1][7]=12;
  p.routes={hunt:1,gate:0,boss:1};
  assert.equal(usable(p,1),false);
  assert.equal(presetFor(p,'hunt'),2);
  assert.equal(presetFor(p,'boss'),0);
  delete p.routes.gate;
  assert.equal(presetFor(p,'boss'),2);
  p.level=slotLevels[7];assert.equal(presetFor(p,'hunt'),1);
  const g=live(p);
  g.time=1;g.kills=8;
  assert.equal(battleReport(g).kills,8);
  p.decks[1].fill(null);g.refresh();
  assert.deepEqual(battleReport(g).phases.map(s=>s.preset),[2]);
  assert.equal(battleReport(g).kills,0);
  assert.equal(battleReport(g).time,0);
  assert.ok(!p.decks[1].some(Number.isInteger));
});

test('Switching an awakening or a link on the hunting preset starts a fresh sample',()=>{
  const p=setup(),g=live(p);
  g.time=8;g.kills=16;g.refresh();
  assert.equal(battleReport(g).kills,16);
  p.artForms[1][50]='focus';g.refresh();
  assert.equal(battleReport(g).kills,0);
  assert.equal(battleReport(g).phases[0].forms[50],'focus');
  g.time=15;g.kills=18;p.linkedArts[1]=[];g.refresh();
  assert.equal(battleReport(g).time,0);
  assert.equal(p.preset,0);
});

test('Dungeons, career, duel and the hermit use their own rule even if a boss appears immediately',()=>{
  const p=setup();
  const runs=[...['gold','xp','mine','chase'].map(kind=>dungeon(kind,1)),archiveRun(p,4),prepareExam(p,1),rivalRun(0),hermitLesson(p)];
  for(const d of runs){
    assert.ok(d);
    const k=d.fortune??d.kind;
    p.routes[k]=1;
    const g=live(p,true,d);
    assert.equal(g.route,k);
    assert.equal(g.loadout.preset,1);
    assert.equal(battleReport(g).route,k);
    assert.equal(battleReport(g).phases.length,1);
    assert.equal(p.preset,0);
    delete p.routes[k];
  }
  const training=trainingMatch(p,2,'boss');
  assert.equal(training.game.loadout.preset,2);
  assert.equal(training.game.phase,null);
  assert.equal(new Battle(p).loadout.preset,0);
  assert.deepEqual(p.battleLog,[]);
});

test('Ledger separates overkill, received HP, criticals, combination and secondary sources',()=>{
  const p=setup(),g=live(p,true);
  g.time=g.lane.entry+2;g.status.crit=1;
  for(const [i,credit] of ['counter','signature','career','moon',-1,4,'sun'].entries()){
    const e=g.mobs[i];e.hp=10;e.seal=0;
    if(credit==='sun')g.damage(e,1,3,{burnLink:'sun',periodic:true});
    else if(typeof credit==='number')g.damage(e,1,credit);
    else g.damage(e,1,-1,{credit});
  }
  g.hero.hp=10;g.hurtHero(9999,g.mobs.at(-1));
  const r=battleReport(g),s=totals(r.phases);
  assert.equal(s.damage,70);assert.equal(s.hits,7);assert.equal(s.crits,6);
  assert.equal(s.taken,10);assert.equal(s.kills,7);
  assert.equal(s.time,2);
  assert.deepEqual(s.rows.map(row=>row.key),['counter','signature','career','moon','basic','art:4','pair:4']);
  assert.equal(readHistory([r]).length,1);
});

test('Final boss phase protection, hit stop, revival and a failed retry produce consistent records',()=>{
  const p=setup();p.step=99;
  const g=live(p,true);
  g.time=g.lane.entry+5;
  for(let i=0;i<3;i++){g.mobs.length=0;laneClear(g)}
  g.lane.frozen=.5;
  const e=g.boss;e.seal=0;
  g.damage(e,1e10,4);
  assert.equal(e.hp,e.max*.34);
  g.state='lost';g.lane.stop=g.time;g.reason='체력 소진';
  rememberBattle(g,false);
  assert.equal(p.battleLog[0].time,5.5);
  assert.equal(totals(p.battleLog[0].phases).damage,e.max-e.hp);
  assert.equal(p.battleLog[0].left,34);
  assert.ok(reviveGate(g));
  g.time+=3;g.damage(e,1e10,4);g.finishLane();
  rememberBattle(g,true);
  assert.equal(p.battleLog.length,1);
  const win=p.battleLog[0];
  assert.equal(win.time,8.5);
  assert.equal(totals(win.phases).damage,e.max);
  assert.equal(win.revived,true);assert.equal(win.won,true);
  g.begin(true,true);
  rememberBattle(g,false);
  assert.equal(p.battleLog.length,2);
  assert.equal(p.battleLog[1],win);
});

test('At most eight independent logs survive save/restore. Bad keys cannot become UI sources',()=>{
  const p=setup(),g=live(p,true);
  let value;
  globalThis.localStorage={getItem:()=>value,setItem:(_,v)=>value=v};
  try{
    for(let i=0;i<10;i++){
      g.begin(true,true);g.time=g.lane.entry+i;
      rememberBattle(g,true);
    }
    assert.equal(p.battleLog.length,8);
    save(p);
    assert.deepEqual(restore().battleLog,p.battleLog);
    p.battleLog[0].phases[0].rows=[['art:50000',1,1,1]];
    p.routes={invalid:1,hunt:3,boss:2,gate:'0'};
    save(p);
    const clean=restore();
    assert.deepEqual(clean.routes,{boss:2});
    assert.equal(clean.battleLog.length,7);
    delete p.routes;delete p.battleLog;
    save(p);
    assert.deepEqual(restore().routes,{});
    assert.deepEqual(restore().battleLog,[]);
  }finally{delete globalThis.localStorage}
});
