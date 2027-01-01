import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {dashId} from './codex.js';
import {laneClear} from './challenge.js';
import {castDuel} from './duel.js';
import {furyMoves,enterFury} from './fury.js';
import {opportunity,reversals} from './reversal.js';
import {threat,onBeat} from './riposte.js';
import {sourceName} from './damage-source.js';
import {atlas} from './actors.js';
import {drawReversal} from './reversal-art.js';
import {chiefView} from './fury-art.js';

const tick=g=>g.tick(1/120);
function run(g,until){
  for(let j=0;j<720&&!until()&&g.state==='fight';j++)tick(g);
  assert.ok(until(),'missed event on map '+g.info.map);
}
function gate(map,path=0,attack=0,quiet=false){
  const p=Object.assign(fresh(),{step:map*10+9,auto:false,path});
  const sounds=[];
  const g=new Battle(p,undefined,(...a)=>sounds.push(a),true,null,{live:true});
  g.record=sounds;g.reducedMotion=quiet;
  g.mobs=[];g.lane.group=g.lane.groups.length-2;laneClear(g);
  const b=g.boss,h=g.hero,l=g.lane;
  g.time=l.entry+.5;l.sighted=g.time-1;l.counterSeen=true;
  g.cooldown=Infinity;g.outfit=null;g.pet=null;g.second=true;
  Object.assign(b,{max:100000,hp:30000,next:Infinity,speed:0});b.camp.awake=true;
  Object.assign(h,{x:b.x+(attack?185:-185),y:b.y,hp:50000,guard:0});
  Object.assign(g.status,{max:100000,attack:1,crit:1});
  assert.ok(enterFury(g));
  run(g,()=>!l.fury);
  castDuel(g,b,furyMoves(map)[attack]);b.next=Infinity;
  return g;
}
function press(g){
  run(g,()=>threat(g)&&onBeat(g,threat(g)));
  assert.ok(opportunity(g,threat(g)));
  g.request(dashId);
  assert.ok(g.lane.dodge);
}
test('both directions, all 20 attacks and four jobs land only the agreed hits at their pictured times',()=>{
  assert.equal(new Set(reversals.map(x=>x.name)).size,10);
  for(const [i,rule] of reversals.entries())for(const move of [0,1])for(const path of [0,1,2,3]){
    const g=gate(i,path,move,path===2),l=g.lane,b=g.boss;
    press(g);run(g,()=>l.reversal);
    const r=l.reversal;
    assert.equal(r.hit,0);
    const rect={x:b.x-360,y:b.y-600,vw:508,vh:1128};
    for(const [j,[at]] of rule.beats.entries()){
      run(g,()=>r.hit>j);
      assert.ok(g.time>=r.at+at-1e-8&&g.time<=r.at+at+1/120);
      if(!g.reducedMotion&&j===rule.peak){
        const view=chiefView(g,rect);
        assert.ok(b.x-view.x>=154&&view.x+view.vw-b.x>=154,rule.name);
      }
    }
    run(g,()=>!l.riposte);
    const sum=rule.beats.reduce((s,x)=>s+x[1],0)*100;
    assert.equal(b.hp,25000-sum,rule.name);
    assert.equal(g.hero.hp,rule.heal?58000:50000);
    if(rule.freeze)assert.ok(b.frozen>g.time+1.85);
    if(rule.expose)assert.equal(b.openUntil,r.at+1.2+rule.expose);
    if(rule.rearm)assert.ok(g.cds[dashId]<=g.time);
    if(rule.stagger===1)assert.ok(b.brokenUntil>g.time);
    const key='reversal:'+i;
    assert.deepEqual(g.phase.rows.get(key),[key,sum,rule.beats.length,0]);
    assert.ok(sourceName(key,g.p).includes(rule.name));
    for(const name of ['awaken','turn','reversal'])assert.deepEqual(g.record.filter(x=>x[0]===name).map(a=>a[1]),[i]);
    assert.equal(g.record.filter(x=>x[0]==='recoil').length,rule.beats.length-1);
  }
});

test('missing a cast can be retried with broken scenery, one reward per boss',()=>{
  const g=gate(1),b=g.boss,l=g.lane;
  run(g,()=>!b.cast&&l.ruin.fall[2]<g.time);
  assert.ok(!l.reversal);
  castDuel(g,b,furyMoves(1)[1]);press(g);
  run(g,()=>l.reversal&&!l.riposte);
  const prior=l.reversal;
  g.cds[dashId]=0;b.openUntil=0;b.next=Infinity;
  castDuel(g,b,furyMoves(1)[0]);
  run(g,()=>threat(g)&&onBeat(g,threat(g)));
  assert.ok(!opportunity(g,threat(g)));
  g.request(dashId);run(g,()=>l.riposte);run(g,()=>!l.riposte);
  assert.equal(l.reversal,prior);assert.equal(b.hp,16000);
  g.begin(true,true);assert.ok(!g.lane.reversal);
});

test('no free reversal from an early tap, interrupted move, or automatic fighting',()=>{
  for(const mode of ['early','seal','auto']){
    const g=gate(4);
    if(mode==='auto')g.p.auto=true;
    if(mode==='early')g.request(dashId);
    if(mode==='seal'){press(g);g.boss.seal=g.time+2}
    run(g,()=>g.time>g.lane.entry+2.55);
    assert.ok(!g.lane.reversal);
    assert.equal(g.boss.hp,30000);
  }
});

test('the closing strike can kill, while a reserved relay opening remains finishable',()=>{
  for(const relay of [true,false]){
    const g=gate(9),b=g.boss,l=g.lane;
    if(relay){g.relay=true;l.poise={reserve:12000,base:.61,value:.87};b.hp=15250}
    else b.hp=259;
    press(g);run(g,()=>l.reversal);
    run(g,()=>l.reversal.hit===1);
    assert.equal(b.hp,relay?12000:1);
    run(g,()=>l.reversal.hit===2);
    assert.equal(b.hp,relay?12000:0);
    if(relay){run(g,()=>b.brokenUntil>g.time);assert.ok(l.poise.reserve)}
  }
});

test('the 3 by 2 effect sheet is sampled in order on the low-cost path, including the precise contact',()=>{
  const g=gate(2);press(g);run(g,()=>g.lane.reversal);
  const r=g.lane.reversal,key='turn-3',sheet=atlas[key]={},seen=new Set();
  g.renderTier=3;
  const ctx={globalAlpha:1,save(){},translate(){},scale(){},restore(){},drawImage(img,x,y){
    if(img===sheet)seen.add((y-1)/512*3+(x-1)/512);
  }};
  for(let n=-14;n<=49;n++){
    g.time=r.at+r.peak+n*.01;
    drawReversal(ctx,g,0,400,500,1100);
    if(n===0)assert.deepEqual([...seen],[0,1,2]);
  }
  assert.deepEqual([...seen],[0,1,2,3,4,5]);
  delete atlas[key];
});
