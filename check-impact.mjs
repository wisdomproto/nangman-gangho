import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle,strikeHeight} from './combat.js';
import {fresh} from './progress.js';
import {laneClear,remaining} from './challenge.js';
import {wavefronts} from './shockwave.js';
import {strikeAge} from './reactions.js';
import {damagePulse,damageSize,damageText} from './damage-art.js';

const dt=1/120;
const waves=g=>wavefronts(g,0,0,3000,2500);
function tick(g,n=1){for(let i=0;i<n;i++)g.tick(dt)}
function until(g,ready){
  for(let i=0;i<600&&!ready();i++)tick(g);
  assert.ok(ready(),`Expected event by ${g.time}s`);
}
function field(id,dx){
  const p=fresh();p.auto=false;p.owned.fill(1);
  const g=new Battle(p);g.preview=true;g.mobs=[];g.status.crit=0;g.status.attack=1;
  const e=g.spawn({x:g.hero.x+dx,y:g.hero.y},0,false,10);
  e.hp=e.max=1e7;
  g.cast(id,e);g.cooldown=Infinity;
  return {g,e};
}
function gate(reduced=false,step=4){
  const sounds=[];
  const g=new Battle({...fresh(),auto:false,step},undefined,s=>sounds.push(s),true);
  g.preview=true;g.reducedMotion=reduced;g.time=g.lane.entry;g.mobs=[];
  g.lane.group=g.lane.groups.length-2;laneClear(g);
  g.hero.x=g.boss.x-90;g.boss.next=Infinity;g.status.crit=0;
  g.cooldown=g.time+.1;
  return {g,sounds};
}

test('Basic contact holds four pose ticks without slowing the hunt or the trial',()=>{
  const {g,e}=field(-1,74);
  until(g,()=>e.hp<e.max);
  const start=g.time,cut=g.fx.find(f=>f.type==='cut');
  assert.ok(cut.tap&&e.recoil.anchor);
  assert.equal(cut.endX,e.x);assert.equal(cut.endY-cut.lift,e.y-strikeHeight(e));
  assert.equal(g.hero.state.strikeAt,start);
  assert.ok(g.fx.some(f=>f.type==='contact'&&f.tap&&f.at===start));
  tick(g,4);
  assert.ok(g.time>start&&strikeAge(g.time-start)<1e-7);
  assert.equal(strikeAge(.10),.10);
  assert.equal(g.hold,0);
  const a=gate().g,b=gate(true).g;
  for(let i=0;i<240;i++){
    tick(a);tick(b);
    assert.equal(a.time,b.time);assert.equal(a.boss.hp,b.boss.hp);
    assert.equal(remaining(a),remaining(b));
  }
  assert.ok(a.boss.hp<a.boss.max);assert.equal(a.lane.frozen,0);
  assert.ok(!b.fx.some(f=>f.tap));
});

test('The nine lenses use the damage centres and respect clipping and motion settings',()=>{
  const {g}=field(3,90);
  until(g,()=>g.fx.some(f=>f.type==='sun'&&f.pulses.length===2));
  const sun=g.fx.find(f=>f.type==='sun');
  until(g,()=>g.time>sun.pulses[1]+.05);
  const points=waves(g);
  assert.equal(points.length,9);
  assert.deepEqual(points.map(p=>[p.x,p.y]),sun.bursts.map(p=>[p.x,p.y-35]));
  assert.equal(wavefronts(g,0,0,10,10).length,0);
  g.p.screenShake=false;assert.equal(waves(g).length,0);
  g.p.screenShake=true;g.reducedMotion=true;assert.equal(waves(g).length,0);
  g.reducedMotion=false;tick(g,48);assert.equal(waves(g).length,0);
});

test('Dragon bites, six branching eruptions and the returning stomp have distinct centres',()=>{
  const {g:d}=field(4,378);
  until(d,()=>waves(d).length>0);
  const bite=d.fx.find(f=>f.type==='dragonWave');
  assert.equal(waves(d)[0].x,bite.x);assert.equal(waves(d)[0].y,bite.y-bite.lift);
  const {g}=field(50,100);
  until(g,()=>waves(g).length===6);
  assert.equal(new Set(waves(g).map(p=>[p.x,p.y].join())).size,6);
  until(g,()=>g.fx.some(f=>f.type==='eruption'&&f.stage===7));
  const end=g.fx.find(f=>f.type==='eruption'&&f.stage===7);
  until(g,()=>g.time>end.at+.07);
  assert.ok(waves(g).some(p=>p.x===end.x&&p.y===end.y&&p.amp>16));
});

test('A last-tick boss kill locks the score before the pause and slow motion',()=>{
  for(const reduced of [true,false]){
    const {g,sounds}=gate(reduced);
    g.lane.finish=g.time+1.5*dt;
    g.event(0,()=>g.damage(g.boss,1e6,-1));tick(g);
    assert.equal(g.state,'clear');
    assert.equal(g.boss.label.finishAt,g.time);
    assert.equal(g.boss.label.boss,true);
    const score=remaining(g),at=g.time;
    assert.ok(score>0&&score<dt);
    tick(g,18);
    assert.equal(g.fx.some(f=>f.type==='finisher'),!reduced);
    assert.equal(waves(g).length,reduced?0:1);
    assert.ok(reduced?g.time-at>.14:g.time-at<.07);
    until(g,()=>g.state==='won');
    assert.equal(remaining(g),score);assert.equal(g.kills,1);
    assert.equal(sounds.filter(s=>s==='up').length,1);
    g.begin(true);assert.equal(waves(g).length,0);assert.equal(g.hold,0);
  }
});

test('The final boss phase change and ordinary wave clear never trigger the finisher',()=>{
  const {g}=gate(false,99);
  g.damage(g.boss,1e12,4);tick(g,14);
  assert.ok(g.ally&&g.boss.hp>0);assert.equal(g.state,'fight');
  assert.equal(g.boss.label.finishAt,undefined);
  assert.ok(!g.fx.some(f=>f.type==='finisher'));
  const ordinary=new Battle(fresh(),undefined,undefined,true);
  ordinary.finishLane();tick(ordinary,18);
  assert.ok(ordinary.time>.14);assert.ok(!ordinary.fx.some(f=>f.type==='finisher'));
});

test('Outgoing labels scale only at display time and carry at Korean unit boundaries',()=>{
  for(const [raw,label] of [[1,'1,000'],[73,'73,000'],[9999,'9,999,000'],[10000,'1000만'],
    [99999,'9999만 9000'],[100000,'1억'],[115000,'1억 1500만'],[999999999,'9999억 9999만'],[314610,'3억 1461만'],[1547880,'15억 4788만'],[1e9,'1조']]){
    assert.equal(damageText(raw),label);
  }
});

test('Equal hits get stable individual digits without changing HP or consuming extra rolls',t=>{
  const {g,e}=field(-1,75);
  const rolls=[.123,.789,.456];
  const rng=t.mock.method(Math,'random',()=>rolls.shift());
  const display=f=>damageText(Number(f.txt),f.roll);
  const hit=at=>{g.time=at;g.damage(e,73,3,{periodic:true});return e.label};
  const first=hit(0),next=hit(.25);
  assert.equal(display(first),'73,123');
  assert.equal(display(next),'73,789');
  assert.equal(display(first),'73,123');
  assert.equal(hit(.35),next);
  assert.equal(display(next),'146,456');
  assert.equal(next.txt,'146');
  assert.equal(e.max-e.hp,219);
  assert.equal(rng.mock.callCount(),3);
  assert.equal(damageText(1,.9999),'1,040');
  assert.equal(damageText(9999,.9999),'9,999,999');
  assert.equal(damageText(10000,.9999),'1000만 999');
  assert.equal(damageText(10320,.25),'1032만 250');
  assert.equal(damageText(10320,.75),'1032만 750');
  assert.equal(damageText(99999,.9999),'9999만 9999');
  assert.equal(damageText(115000,.9999),'1억 1509만');
  assert.equal(damageText(999999999,.9999),'9999억 9999만');
});

test('Only critical hits get large digits, including on dragons, overlapping suns and boss kills',()=>{
  const {g,e}=field(-1,75);
  g.damage(e,20,4);
  assert.equal(e.label.style,'normal');
  assert.equal(damageSize(e.label),20);
  e.hp=40;
  g.damage(e,20,3,{sunIndex:0});
  g.damage(e,20,3,{sunIndex:1});
  assert.equal(e.label.suns,2);
  assert.equal(e.label.finishAt,0);
  assert.equal(damageSize(e.label),20);
  for(const crit of [0,1]){
    const {g:b}=gate();
    b.status.crit=crit;
    b.damage(b.boss,1,4);
    assert.equal(damageSize(b.boss.label),crit?31:20);
    b.damage(b.boss,1e6,4);
    assert.equal(b.boss.label.finishAt,b.time);
    assert.equal(damageSize(b.boss.label),crit?47:20);
  }
});

test('A flurry counts once, pops again on defeat, and keeps the unscaled total',()=>{
  const {g,e}=field(-1,75);
  e.hp=e.max=73;
  g.damage(e,25,3,{sunIndex:0});
  const hit=e.label;
  assert.equal(hit.recent,0);assert.equal(hit.finishAt,undefined);assert.equal(e.hp,48);
  g.time=.12;g.status.crit=1;g.status.critPower=2;
  g.damage(e,24,3,{sunIndex:1});
  assert.equal(e.label,hit);assert.equal(hit.finishAt,.12);assert.ok(hit.duration>.75);
  assert.equal(hit.suns,2);assert.equal(hit.txt,'73');assert.ok(hit.critical);
  assert.equal(damageSize(hit),39);
  assert.equal(e.hp,0);assert.equal(g.kills,1);assert.equal(g.combo,1);
  g.text(g.hero,'−12','bad');g.text(g.hero,'+2','heal');
  assert.deepEqual(g.fx.slice(-2).map(f=>[f.txt,f.recent]),[['−12',undefined],['+2',undefined]]);
});

test('outgoing hit pops settle quickly, including under dense volleys',()=>{
  for(const crit of [false,true]){
    const pulse=t=>damagePulse(t,crit,false,false);
    assert.ok(pulse(.052)>1.4&&pulse(.19)<1&&pulse(.4)<pulse(.19));
    assert.ok(damagePulse(.052,crit,true,false)<pulse(.052));
    assert.equal(damagePulse(.052,crit,false,true),1);
  }
});

test('golden guard hits the selected pack and counters the actual attacker once',()=>{
  const {g,e}=field(29,195),h=g.hero;
  const other=g.spawn({x:h.x-140,y:h.y},0,false,10);
  other.camp=e.camp;other.hp=other.max=1e6;
  e.next=other.next=Infinity;
  until(g,()=>e.hp<e.max);
  assert.equal(other.hp,other.max);
  const hp=h.hp,first=e.hp;
  g.hurtHero(100,other);
  g.hurtHero(100,e);
  assert.equal(h.hp,hp);
  const counter=g.fx.filter(f=>f.type==='rite'&&f.id===29&&f.counter);
  assert.equal(counter.length,1);
  assert.equal(counter[0].x,other.x);
  assert.equal(other.max,other.hp);
  tick(g,16);
  assert.ok(other.hp<other.max);
  assert.equal(e.hp,first);
});
