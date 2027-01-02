import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {dashId} from './codex.js';
import {fresh,restore,save,stats} from './progress.js';
import {targets,wanted,readBounty,bountyOpen,bountyRun,finishBounty,equipBounty,prizeStones} from './bounty.js';
import {bountyInput,windowReady,armorHits,vulnerability} from './bounty-combat.js';
import {journeyWeek} from './journey.js';
import {village} from './village.js';
import {queueUnlock,chapterOrder} from './chapter-unlocks.js';
import {battleReport,readHistory} from './tactics.js';

const ok=()=>true;
const week=7*86400000,monday=Date.parse('2026-11-30T00:00:00+09:00');
const veteran=()=>Object.assign(fresh(),{step:99,won:true,level:181,auto:false});
function dateFor(id){
  for(let n=0;n<8;n++)if(wanted(journeyWeek(monday+n*week)).includes(id))return monday+n*week;
  assert.fail('Unreachable target '+id);
}
test('10-10 victory adds a tour and a postgame entrance, including subsequent rounds',()=>{
  const p=veteran(),[id]=wanted(journeyWeek());
  p.won=false;
  assert.ok(!bountyOpen(p));
  assert.equal(bountyRun(p,id),null);
  assert.doesNotMatch(village(p),/bounty:next/);
  p.won=true;
  p.rank=6;p.career.levels[0]=9;p.activities.lastTour=99;
  assert.ok(queueUnlock(p,100));
  assert.match(chapterOrder(p).name,/추적전/);
  assert.ok(bountyOpen(p));
  assert.match(village(p),/bounty:next/);
  Object.assign(p,{round:2,step:0,won:false});
  assert.equal(bountyRun(p,id).id,id);
  assert.equal(bountyRun(p,(id+3)%6),null);
  assert.equal(bountyRun(p,String(id)),null);
});
test('KST Monday changes two or three targets and rotates through all eight lineups',()=>{
  const w=journeyWeek(monday);
  assert.equal(journeyWeek(monday-1),w-1);
  const all=new Set();
  for(let i=0;i<8;i++){
    const a=wanted(w+i);
    assert.deepEqual(a.map(id=>id%3),[0,1,2]);
    assert.ok(a.filter(id=>!wanted(w+i+1).includes(id)).length>=2);
    all.add(a.join());
  }
  assert.equal(all.size,8);
  assert.deepEqual(wanted(w),wanted(w+8));
});
test('Only the first weekly victory pays. Replays, torn writes and expired encounters cannot duplicate prizes',()=>{
  const p=veteran(),stones=p.stones;
  const runs=wanted(journeyWeek(monday)).map(id=>bountyRun(p,id,monday));
  const win=(run,time=27,commit=ok,now=monday)=>finishBounty(p,run,time,commit,now);
  const before=structuredClone(p);
  assert.equal(win(runs[0],22,()=>false),null);
  assert.equal(win(runs[0],22,ok,monday+week),null);
  assert.equal(win(runs[0],46),null);
  assert.deepEqual(before,p);
  assert.ok(win(runs[0]).title);
  assert.equal(win(runs[0],30).best,27000);
  assert.equal(win(runs[0],20.9).best,20900);
  assert.equal(p.stones,stones+prizeStones);
  assert.ok(!win(runs[1]).full);
  assert.equal(win(runs[2]).aura,0);
  assert.equal(win(runs[2]).aura,null);
  assert.equal(p.stones,stones+prizeStones*3);
  assert.equal(p.bounty.clears,1);
  assert.deepEqual(readBounty(p.bounty,monday+week).best,{});
  for(let n=1;n<=4;n++){
    const now=monday+week*n;
    const rewards=wanted(journeyWeek(now)).map(i=>win(bountyRun(p,i,now),28,ok,now));
    assert.equal(rewards.at(-1).aura,n<3?n:null);
    assert.equal(p.bounty.clears,n+1);
  }
  assert.equal(p.bounty.titles.length,6);
});
test('Titles and auras survive a reload and rollover, do not alter combat stats and cannot be equipped before earning',()=>{
  const p=veteran(),before=stats(p),ids=wanted(journeyWeek()),[id]=ids;
  assert.equal(equipBounty(p,'title',id,ok),false);
  assert.equal(equipBounty(p,'aura',0,ok),false);
  assert.match(village(p),/toHunt notify/);
  for(const i of ids)finishBounty(p,bountyRun(p,i),22,ok);
  assert.doesNotMatch(village(p),/toHunt notify/);
  assert.equal(equipBounty(p,'aura',1,ok),false);
  assert.equal(equipBounty(p,'title',id,()=>false),false);
  assert.equal(p.bounty.title,null);
  assert.ok(equipBounty(p,'title',id,ok));
  assert.ok(equipBounty(p,'aura',0,ok));
  assert.deepEqual(stats(p),before);
  const previous=globalThis.localStorage;
  try{
    let data='';
    globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>{data=v}};
    save(p);
    const copy=restore(),s=readBounty(copy.bounty,Date.now()+week);
    assert.deepEqual(copy.bounty,readBounty(p.bounty));
    assert.equal(s.title,id);assert.equal(s.aura,0);assert.deepEqual(s.best,{});
    assert.ok(equipBounty(copy,'title',null,save));assert.equal(restore().bounty.title,null);
    delete p.bounty;save(p);assert.deepEqual(restore().bounty,readBounty());
  }finally{globalThis.localStorage=previous}
});

function until(g,fn,seconds=10){
  for(let i=0;i<seconds*120&&!fn();i++)g.tick(1/120);
  assert.ok(fn(),g.name+' at '+g.time+' '+g.state);
}
function encounter(id,enraged=false){
  const p=veteran(),run=bountyRun(p,id,dateFor(id));
  const g=new Battle(p,undefined,undefined,true,run,{live:true});
  g.hero.guard=100;
  if(enraged)g.damage(g.boss,g.boss.max*1.32/g.status.attack,0,{periodic:true});
  until(g,()=>g.bounty.window);
  assert.equal(g.second,enraged);
  assert.equal(g.route,'bounty');
  assert.equal(g.total,1);
  assert.equal(g.trial.span,45);
  assert.equal(g.lane.spell,targets[id].skill);
  return g;
}
const attacks=[
  'pillar pillar pillar pillar emblem','emblem emblem emblem','dash dash echo',
  'emblem stone stone stone','echo echo emblem','blade blade blade blade blade blade blade blade emblem'
];
for(const {id,name} of targets)test(name+' has distinct contacts, a stronger phase and an interrupt that cancels every hazard',()=>{
  const g=encounter(id),s=g.bounty,w=s.window;
  const rage=encounter(id,true);
  assert.equal(g.lane.hazards.map(z=>z.effect).join(' '),attacks[id]);
  assert.ok(rage.lane.hazards.length>g.lane.hazards.length);
  assert.ok(rage.bounty.window.until-rage.bounty.window.at<w.until-w.at);
  assert.equal(vulnerability(g,true),.38);
  if(id===0||id===2){
    assert.ok(!windowReady(s,g.time));
    until(g,()=>windowReady(s,g.time));
    if(id===2){g.request(dashId);assert.ok(g.hero.dash.manual)}
    else bountyInput(g,0);
  }else if(id===1){
    assert.ok(bountyInput(g,2));assert.ok(!bountyInput(g,2));assert.ok(!bountyInput(g,3));
    assert.equal(w.hits,1);
    bountyInput(g,0);bountyInput(g,1);
  }else if(id===3){
    const n=w.hits;
    for(let i=0;i<armorHits;i++)g.damage(g.boss,1,1,{periodic:true});
    assert.equal(w.hits,n);
    assert.ok(!bountyInput(g,0));
    for(let i=n;i<armorHits;i++)g.damage(g.boss,1);
    assert.ok(windowReady(s,g.time));bountyInput(g,0);
  }else if(id===4){
    assert.ok(!bountyInput(g,w.answer));
    until(g,()=>windowReady(s,g.time));bountyInput(g,w.answer);
  }else{
    bountyInput(g,0);until(g,()=>w.heat>.25);
    bountyInput(g,-1);until(g,()=>!w.heat);
    bountyInput(g,0);until(g,()=>!s.window);
  }
  assert.equal(s.breaks,1);assert.equal(s.window,null);
  assert.equal(g.boss.cast,null);assert.equal(g.lane.hazards.length,0);
  assert.equal(vulnerability(g,false),2.4);
  until(g,()=>g.time>=s.exposed);
  assert.equal(vulnerability(g,false),.38);
  until(g,()=>g.boss.cast);
  assert.equal(g.boss.cast.art.volley,undefined);
  until(g,()=>s.window);
  assert.equal(s.attempts,2);
  const log=battleReport(g);
  assert.equal(readHistory([log]).length,1);
  assert.ok(log.title.includes(name));assert.equal(log.counters,1);
  const xp=g.p.xp;
  g.damage(g.boss,g.boss.max*20);
  until(g,()=>g.state==='won');
  assert.equal(g.p.xp,xp);assert.equal(g.p.step,99);
  g.begin(true);assert.equal(g.bounty,null);assert.equal(g.lane,null);
});
test('Mistimed counters, premature dashes, wrong masks and short holds let the original attacks land',()=>{
  for(const id of [0,2,4,5]){
    const g=encounter(id),s=g.bounty,w=s.window;
    if(id===4)until(g,()=>windowReady(s,g.time));
    bountyInput(g,id===4?(w.answer+1)%3:0);
    if(id===5)bountyInput(g,-1);
    if(id!==5){
      until(g,()=>g.time>=w.until-.09);
      bountyInput(g,id===4?w.answer:0);
    }
    until(g,()=>g.time>=w.until);
    assert.equal(s.breaks,0);assert.equal(s.window,null);
    assert.ok(g.lane.hazards.some(z=>z.hit));
  }
});
test('The herbalist only absorbs intact bottles, and there is no payout on timeout',()=>{
  const g=encounter(1),b=g.boss;
  b.hp=b.max*.7;
  bountyInput(g,1);
  until(g,()=>!g.bounty.window);
  assert.ok(Math.abs(b.hp/b.max-.75)<.001);
  until(g,()=>g.state==='lost',50);
  assert.equal(g.reason,'시간 초과');
  assert.equal(g.p.bounty.titles.length,0);
  assert.deepEqual(g.p.bounty.best,{});
});
