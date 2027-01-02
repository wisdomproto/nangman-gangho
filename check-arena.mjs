import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {archiveRun,dungeon,complete} from './economy.js';
import {remaining,laneClear,chapterStats,challengeStats} from './challenge.js';
import {citadel} from './gate-passes.js';
import {arenaReady,arenaAction,arenaMeter,flyingBooks,touchBook} from './arena.js';
import {timingBand,timingKick} from './arena-art.js';
import {raidPreview} from './foe-preview.js';
import {raiders,raidFiles} from './raiders.js';
import {drawFoe,foeFrame,release} from './foes.js';

function enter(kind,level=1,auto=false){
  const p=fresh();p.auto=auto;
  const g=new Battle(p);
  g.begin(true,true,dungeon(kind,level));
  g.status.crit=0;
  return g;
}
function until(g,predicate){
  for(let i=0;i<120*36;i++){
    if(predicate())return;
    if(!['fight','clear'].includes(g.state))break;
    g.tick(1/120);
  }
  assert.fail(`Condition missed at ${g.time}s (${g.state}, ${g.reason})`);
}
test('a timed strike only breaks the current formation and never spends passes or keys',()=>{
  const p=fresh();
  p.step=20;p.auto=false;
  const g=new Battle(p);
  g.begin(true,true,citadel(p));
  const before=p.activities.seals,keys={...p.activities.keys};
  assert.equal(g.arena.wave,1);
  assert.equal(g.arena.counters,0);
  until(g,()=>arenaMeter(g)?.grade==='perfect');
  assert.ok(arenaAction(g));
  assert.ok(g.mobs.every(e=>e.slide?.span>0&&e.stun>g.time));
  assert.equal(g.arena.broken,g.time+3.5);
  assert.equal(g.arena.perfect,1);
  assert.ok(!arenaAction(g));
  g.mobs.length=0;
  until(g,()=>g.arena.wave===2);
  assert.equal(g.arena.broken,0);
  assert.ok(g.mobs.some(e=>e.x>g.arena.x)&&g.mobs.some(e=>e.x<g.arena.x));
  assert.equal(p.activities.seals,before);
  assert.deepEqual(p.activities.keys,keys);
});
for(const [step,field,first,invasion,boss,captain,bossPower] of [
  [49,1280000,1280000,142000000,152000000,14500000,4.5],
  [59,2860000,2380000,176000000,176000000,17600000,5.1],
  [69,7080000,6230400,202000000,204000000,26000000,6.7]
]){
  test(`${Math.ceil(step/10)}-10 keeps four waves on one clock with gate-only captain and chief HP`,()=>{
    for(const round of [1,2]){
      const base=chapterStats(step,round);
      assert.equal(base.boss,round===1?field:invasion);
      const expected=round===1?{...base,boss:first}:{...base,boss,captain,bossPower};
      const g=new Battle({...fresh(),step,round},undefined,undefined,true);
      assert.deepEqual(g.lane.stats,expected);
      assert.equal(g.lane.span,30);
      assert.equal(g.lane.groups.length,4);
      for(let i=0;i<3;i++){
        assert.ok(!g.boss);
        const captains=g.mobs.filter(e=>e.eliteKind!=null);
        assert.equal(captains.length,round===2?1:0);
        for(const e of captains)assert.equal(e.max,Math.ceil(captain*(e.eliteKind===0?1.2:1)));
        g.mobs.length=0;
        assert.equal(laneClear(g),false);
      }
      assert.equal(g.boss.max,expected.boss);
      assert.equal(g.boss.hp,g.boss.max);
      assert.ok(challengeStats(step-10,round).boss<g.boss.max&&g.boss.max<challengeStats(step+10,round).boss);
      for(const other of [step-1,step+1])assert.deepEqual(challengeStats(other,round),chapterStats(other,round));
      if(round===1)assert.deepEqual(challengeStats(step-5,round),chapterStats(step-5,round));
    }
    assert.deepEqual(challengeStats(step,3),chapterStats(step,3));
  });
}
test('7-10 keeps its ordinary enemies and attack values on both curves',()=>{
  for(const [round,common,attack] of [[1,34000,45],[2,160950,326.7]]){
    assert.equal(challengeStats(69,round).common,common);
    assert.equal(challengeStats(69,round).attack,attack);
  }
  assert.equal(challengeStats(64).boss,4220000);
  assert.equal(challengeStats(79).boss,12000000);
});

test('Floor 19 retains the first-clear reward, counter window and neighbouring tower masters',()=>{
  const g=enter('xp',19);
  assert.equal(g.boss.max,93752163);
  assert.equal(remaining(g),30);
  assert.equal(g.trial.first,10467600);
  assert.equal(g.trial.amount,5233800);
  assert.equal(enter('xp',18).boss.max,57392715);
  assert.equal(enter('xp',20).boss.max,187264884);
  until(g,()=>arenaMeter(g)?.grade==='perfect');
  assert.ok(arenaAction(g));
  assert.equal(g.arena.exposed,2.35);
  assert.equal(g.arena.counters,1);
});

test('Vault raids approach from four sides, ring interrupts and repels them, then recharges',()=>{
  const g=enter('gold'),a=g.arena,v=a.vault,before=structuredClone(g.p);
  assert.equal(remaining(g),30);
  assert.equal(arenaAction(g),false);
  assert.equal(g.mobs.length,9);
  assert.equal(new Set(g.mobs.map(e=>Math.sign(e.x-a.x)+2*Math.sign(e.y-a.y))).size,4);
  g.input={x:0,y:-1};
  until(g,()=>g.mobs.some(e=>e.cast&&!e.cast.done));
  const raider=g.mobs.find(e=>e.cast),distance=()=>Math.hypot(raider.x-v.x,raider.y-v.y),start=distance();
  assert.ok(g.hero.y<v.y-150);
  assert.equal(arenaAction(g),true);
  assert.equal(arenaAction(g),false);
  assert.ok(g.mobs.every(e=>!e.cast&&e.stun>g.time));
  until(g,()=>g.time>a.ring+.38);
  assert.ok(distance()>start+40);
  assert.equal(v.hp,v.max);
  assert.equal(arenaReady(g),false);
  until(g,()=>arenaReady(g));
  assert.ok(g.time>=a.ring+5&&g.time<a.ring+5.01);
  assert.ok(a.wave>=2&&g.mobs.length>9);
  assert.deepEqual(g.p,before);
});
test('A broken vault ends the trial with the hero still alive, without spending a key',()=>{
  const g=enter('gold',5),before=structuredClone(g.p);
  until(g,()=>g.state==='lost');
  assert.equal(g.reason,'금고 파괴');
  assert.equal(g.hero.hp,g.status.max);
  assert.equal(g.arena.vault.hp,0);
  assert.deepEqual(g.p,before);
  g.begin(true,true,null,.84);
  assert.equal(g.arena,null);
  assert.equal(arenaAction(g),false);
  until(g,()=>g.time>=g.lane.opened+.75);
  assert.equal(remaining(g),30);
  assert.equal(g.lane.groups.length,4);
});
test('Duel counters require timing, remove the pending hit and amplify damage during stagger only',()=>{
  const g=enter('xp'),boss=g.boss,hp=g.hero.hp;
  assert.equal(g.total,1);
  until(g,()=>boss.cast);
  assert.equal(arenaAction(g),false);
  const first=boss.cast;
  until(g,()=>g.time>=first.impact);
  assert.ok(g.hero.hp<hp);
  assert.equal(arenaAction(g),false);
  until(g,()=>arenaMeter(g)?.grade==='good');
  const hit=boss.cast.zone,health=g.hero.hp;
  assert.notEqual(hit.id,first.zone.id);
  assert.equal(arenaAction(g),true);
  assert.equal(arenaAction(g),false);
  assert.equal(g.arena.counters,1);
  assert.ok(!g.lane.hazards.includes(hit));
  assert.equal(boss.cast,null);
  const damage=()=>{
    const previous=boss.hp;
    g.damage(boss,20,-1);
    return previous-boss.hp;
  };
  assert.equal(damage(),33);
  until(g,()=>g.time>=g.arena.counterAt+1.8);
  assert.equal(g.hero.hp,health);
  assert.equal(damage(),20);
  g.begin(true);
  assert.equal(g.arena,null);
  assert.equal(g.boss,null);
});
test('A finishing counter just before timeout locks in the clear immediately',()=>{
  const g=enter('xp');
  until(g,()=>arenaMeter(g)?.grade==='perfect');
  g.lane.finish=g.time+1/240;
  g.boss.hp=1;
  assert.equal(arenaAction(g),true);
  assert.equal(g.state,'clear');
  assert.equal(arenaAction(g),false);
  until(g,()=>g.state==='won');
  assert.equal(g.kills,1);
  assert.ok(remaining(g)>0);
});
test('A first tower lesson survives the opening parry and rewards the next art, leaving advanced floors unchanged',()=>{
  for(const floor of [1,4,5]){
    const g=enter('xp',floor),master=g.boss;
    g.cooldown=Infinity;g.status.attack=1.3;
    until(g,()=>arenaMeter(g)?.grade==='perfect');
    const before=master.hp;
    assert.ok(arenaAction(g));
    assert.equal(before-master.hp,Math.round(220*1.3*(floor<5?1:2.35)));
    const left=master.hp;
    g.damage(master,100,-1);
    assert.equal(left-master.hp,Math.round(100*1.3*2.35));
    until(g,()=>arenaReady(g));
    assert.equal(g.arena.cast,2);
  }
});
test('The bell cues both passes of the moving needle and restores 15% on gold',()=>{
  const g=enter('gold'),v=g.arena.vault;
  for(let pass=0;pass<2;pass++){
    until(g,()=>arenaMeter(g)?.cue==='soon');
    until(g,()=>arenaMeter(g)?.cue==='now');
    assert.equal(arenaMeter(g).grade,'perfect');
    if(!pass)until(g,()=>arenaMeter(g)?.position>.95);
  }
  v.hp=10;
  assert.ok(arenaAction(g));
  assert.equal(v.hp,10+Math.ceil(v.max*.15));
  assert.equal(g.arena.perfect,1);
  assert.equal(arenaMeter(g),null);
});
test('A moving thief can be bound, taking more damage, before the next thief arrives',()=>{
  for(const timed of [false,true]){
    const g=enter('chase'),a=g.arena,e=a.target;
    until(g,()=>arenaReady(g)&&(!timed||g.time>=e.flight?.at));
    if(timed)assert.ok(e.moving);
    assert.equal(arenaAction(g),true);
    assert.equal(arenaAction(g),false);
    const {x,y,hp}=e;
    assert.ok(Math.abs(e.bound-g.time-(timed?3:1.65))<.01);
    g.damage(e,20);
    assert.equal(hp-e.hp,29);
    until(g,()=>g.time>=e.boundAt+.3);
    assert.deepEqual([e.x,e.y],[x,y]);
    g.damage(e,5000);
    until(g,()=>a.wave===2);
    assert.equal(g.state,'fight');
    assert.equal(g.mobs.length,1);
    assert.notEqual(e,a.target);
    assert.equal(g.kills,1);
    assert.equal(a.wave,2);
    assert.equal(arenaReady(g),timed);
    assert.equal(a.runningCatches||0,Number(timed));
  }
});
test('A boulder targets the old position. Moving away, staying and smashing have distinct outcomes',()=>{
  for(const action of ['move','stay','smash']){
    const g=enter('mine'),a=g.arena,hp=g.hero.hp;
    g.cooldown=100;
    until(g,()=>!!a.rock);
    const r=a.rock;
    assert.equal(arenaAction(g),false);
    if(action==='move')g.input.x=1;
    until(g,()=>arenaReady(g));
    if(action==='smash'){
      assert.equal(arenaAction(g),true);
      assert.equal(arenaAction(g),false);
    }
    until(g,()=>g.time>r.impact+.1);
    assert.equal(g.hero.hp<hp,action==='stay');
    assert.equal(a.counters,action==='smash'?1:0);
    for(const e of g.mobs)assert.equal(e.max-e.hp,action==='smash'?68:0);
  }
});
test('Smashing the last veins settles once. Failing to mine spends no keys',()=>{
  const g=enter('mine'),before=structuredClone(g.p);
  until(g,()=>arenaReady(g));
  for(const e of g.mobs)e.hp=1;
  assert.ok(arenaAction(g));
  assert.equal(g.state,'clear');
  assert.equal(g.kills,4);
  assert.equal(arenaAction(g),false);
  assert.deepEqual(g.p,before);
  const loss=enter('mine',3);
  until(loss,()=>loss.state==='lost');
  assert.deepEqual(loss.p,before);
});
test('All 16 dungeon actors animate from the right row, damaging only their target on contact',()=>{
  const manifest=JSON.parse(readFileSync(new URL('./art/manifest.json',import.meta.url)));
  const sheets=new Set(),skills=new Set();
  for(const [kind,rows] of Object.entries(raiders)){
    for(const name of raidFiles(kind))sheets.add(manifest[name+'.webp'].sha256);
    for(const raider of rows){
      skills.add(raider.skill);
      const {g,beats:[hit],seek}=raidPreview(kind,raider.row);
      const target=g.arena.vault??g.hero,hp=target.hp,e=g.mobs[0];
      assert.equal(e.raider,raider);
      assert.equal(foeFrame(e,0),5);
      const ctx={save(){},translate(){},scale(){},rotate(){},restore(){},drawImage(_,x,y,w,h){
        assert.deepEqual([x/w,y/h],[6,raider.row]);
      }};
      drawFoe(ctx,{width:2048,height:1024},e,release(e)+.01);
      seek(hit-.02);
      assert.equal(target.hp,hp);
      seek(hit+.025);
      assert.ok(target.hp<hp,raider.skill);
      if(kind==='gold')assert.equal(g.hero.hp,g.status.max);
      const effect=g.lane.hazards.find(z=>z.hit)??g.fx.find(f=>f.type==='danger');
      assert.equal(effect.raider,raider);
      seek(0);
      assert.equal((g.arena.vault??g.hero).hp,hp);
    }
  }
  assert.equal(skills.size,16);
  // Four actor and four attack sheets, the phoenix dive and three
  // dungeon stance sheets (tower, gold vault and bandit leader).
  assert.equal(sheets.size,12);
});
test('Every attack yields to its dungeon defence, including airborne weapons',()=>{
  for(const [kind,rows] of Object.entries(raiders))for(const {row,name} of rows){
    const {g,seek,duration}=raidPreview(kind,row,{counter:true,reduced:true});
    const target=g.arena.vault??g.hero,hp=target.hp;
    seek(duration);
    assert.equal(target.hp,hp,name);
    if(kind==='gold')assert.ok(g.arena.ring>0);
    else assert.equal(g.arena.counters,1);
    assert.equal(g.lane.hazards.length,0);
    if(kind==='chase')assert.ok(g.arena.target.bound>g.time);
    if(kind==='mine')assert.ok(g.arena.rock.smashed);
  }
});
test('Tower masters rotate through four floors and their transverse attacks cover both sides',()=>{
  for(const {row} of raiders.xp){
    assert.equal(enter('xp',row+5).boss.raider,raiders.xp[row]);
    const {g,seek,beats:[hit]}=raidPreview('xp',row,{sweep:true});
    const z=g.boss.cast.zone;
    assert.equal(z.id,4);
    assert.equal(Math.abs(z.x-z.ex),188);
    assert.equal((z.x+z.ex)/2,g.hero.x);
    g.hero.x=z.ex;
    seek(hit+.01);
    assert.ok(g.hero.hp<g.status.max);
  }
});
test('A thief can be interrupted before release or dodged after release, with limited late-floor damage',()=>{
  for(const mode of ['interrupt','evade','hit']){
    const g=enter('chase',25),e=g.arena.target,hp=g.hero.hp;
    g.cooldown=Infinity;
    until(g,()=>e.cast);
    const z=e.cast.zone;
    if(mode==='interrupt')e.cast=null;
    else{
      until(g,()=>z.launched);
      if(mode==='evade')g.input.x=1;
    }
    until(g,()=>g.time>=z.impact+.05);
    assert.equal(!!z.hit,mode!=='interrupt');
    assert.equal(g.hero.hp<hp,mode==='hit');
    assert.ok(hp-g.hero.hp<=Math.ceil(g.status.max*.05));
  }
});
test('Surviving veins take turns, while an airborne rock keeps the original mineral and aim',()=>{
  const g=enter('mine'),a=g.arena;
  g.status.max=g.hero.hp=100000;g.cooldown=Infinity;
  until(g,()=>!!a.rock);
  const first=a.rock;
  assert.equal(first.raider,raiders.mine[0]);
  for(const e of g.mobs.slice(0,2))g.damage(e,e.hp+100);
  until(g,()=>!!first.done);
  assert.equal(g.fx.find(f=>f.type==='danger').raider,raiders.mine[0]);
  for(const row of [2,3,2]){
    const old=a.rock;
    until(g,()=>a.rock!==old);
    assert.equal(a.rock.source.raider,raiders.mine[row]);
  }
});
test('All first floors can be cleared on auto, with one payout and no campaign progression',()=>{
  for(const kind of ['gold','xp','chase','mine']){
    const g=enter(kind,1,true),p=g.p,before=structuredClone(p);
    until(g,()=>g.state==='won');
    assert.equal(g.kills,g.total);
    assert.ok(remaining(g)>0);
    assert.deepEqual(p,before);
    assert.equal(complete(p,kind,1),g.trial.first);
    assert.equal(complete(p,kind,1),0);
    assert.equal(p.activities.keys[kind],before.activities.keys[kind]);
    assert.equal(p.step,before.step);
  }
});

test('Tower meter crosses centre twice and a missed tap cannot be retried',()=>{
  const g=enter('xp',5),e=g.boss;
  for(const pass of [0,1]){
    until(g,()=>arenaMeter(g)?.cue==='soon');
    const notice=g.time;
    until(g,()=>arenaMeter(g)?.grade==='perfect');
    assert.equal(arenaMeter(g).cue,'now');
    assert.ok(g.time-notice>.08&&g.time-notice<.2);
    if(!pass){
      until(g,()=>arenaMeter(g)?.position>.95);
      assert.equal(arenaMeter(g).cue,'return');
    }
  }
  assert.ok(arenaAction(g));
  assert.equal(g.arena.exposed,2.35);
  assert.equal(g.arena.perfect,1);
  assert.equal(e.cast,null);
  until(g,()=>arenaReady(g));
  e.hp=Math.floor(e.max*.5);
  const before=e.hp,impact=e.cast.impact;
  assert.ok(arenaAction(g));
  assert.equal(g.arena.verdict.grade,'miss');
  assert.equal(arenaAction(g),false);
  until(g,()=>g.time>=impact);
  assert.equal(e.hp,before+Math.ceil(e.max*.05));
});
test('A perfect bell heals the vault and starts a damage boost, a miss consumes cooldown',()=>{
  const g=enter('gold'),a=g.arena;
  until(g,()=>arenaMeter(g)?.grade==='perfect');
  a.vault.hp=20;
  assert.ok(arenaAction(g));
  assert.equal(a.vault.hp,20+Math.ceil(.15*a.vault.max));
  assert.equal(a.boost,2.4);
  const miss=enter('gold');
  until(miss,()=>arenaReady(miss));
  assert.ok(arenaAction(miss));
  assert.equal(miss.arena.verdict.grade,'miss');
  assert.ok(!miss.arena.ring&&!arenaReady(miss));
});
test('Green bell repels without scattering as far as gold and boosts follow-up damage',()=>{
  const g=enter('gold'),e=g.mobs[0];
  until(g,()=>arenaMeter(g)?.grade==='good');
  assert.ok(arenaAction(g));
  assert.ok(e.hp<e.max&&e.hp>0);
  assert.ok(Math.abs(Math.hypot(e.slide.x,e.slide.y)-54)<.01);
  assert.equal(g.arena.boost,1.95);
  assert.ok(g.arena.surge>g.time);
});

test('Archive seals require ordered taps for every wave, and cannot be bypassed by overpowering the guards',()=>{
  const p=fresh(),g=new Battle(p),d=archiveRun(p,12);
  p.auto=false;
  g.begin(true,true,d);
  const tap=num=>{
    const q=flyingBooks(g).find(b=>b.num===num);
    return touchBook(g,q.x,q.y);
  };
  assert.equal(tap(1),false);
  until(g,()=>g.time>=g.lane.entry);
  assert.equal(g.boss,null);
  assert.equal(arenaMeter(g),null);
  assert.equal(arenaAction(g),false);
  const first=flyingBooks(g);
  until(g,()=>g.time>=g.lane.entry+.2);
  assert.notDeepEqual(first,flyingBooks(g));
  assert.ok(tap(1));until(g,()=>g.time>=g.arena.ready);
  assert.ok(tap(3));assert.equal(g.arena.step,0);
  assert.ok(tap(1));assert.equal(g.arena.step,0);
  for(let wave=1;wave<=d.groups.length;wave++){
    assert.equal(g.arena.wave,wave);
    assert.equal(g.arena.open,false);
    assert.equal(g.mobs.length,d.groups[wave-1]);
    for(const e of g.mobs){
      g.damage(e,1e9,12);
      assert.equal(e.hp,Math.ceil(e.max*.45));
    }
    for(let n=1;n<=d.seals;n++){
      until(g,()=>g.time>=g.arena.ready);
      assert.ok(tap(n));assert.equal(g.arena.step,n);
    }
    assert.equal(g.arena.open,true);
    assert.equal(tap(1),false);
    for(const e of g.mobs)g.damage(e,1e9,12);
    until(g,()=>g.arena.wave>wave||g.state==='clear');
  }
  assert.equal(g.kills,g.total);
  assert.equal(g.arena.counters,d.groups.length);
});
test('Archive auto combat cannot solve the seals or pay out books on timeout',()=>{
  const p=fresh(),g=new Battle(p);
  g.begin(true,true,archiveRun(p,12));
  g.hero.guard=Infinity;
  for(let i=0;i<120*34&&g.state==='fight';i++)g.tick(1/120);
  assert.equal(g.state,'lost');assert.equal(g.arena.counters,0);
  assert.equal(p.pages[12],0);
});

test('the held needle, label and camera kick agree for counter and bell, with unchanged perfect rewards',()=>{
  for(const kind of ['xp','gold']){
    const kicks=[];
    const view={style:{transform:'scale(0.8)'},animate(frames,opts){
      assert.equal(frames[0].transform,frames.at(-1).transform);
      assert.ok(frames.every(frame=>frame.transform.startsWith('scale(0.8) ')));
      kicks.push(opts.duration);
    }};
    for(const [target,grade,center] of [[.1,'miss',false],[.33,'good',false],[.43,'perfect',false],[.49,'perfect',true]]){
      const g=enter(kind,18),a=g.arena;
      g.p.screenShake=true;
      until(g,()=>arenaMeter(g)?.position>=target);
      const m=arenaMeter(g);
      assert.ok(arenaAction(g));
      assert.equal(arenaMeter(g),null);
      assert.deepEqual([a.verdict.grade,a.verdict.center,a.verdict.position],[grade,center,m.position]);
      if(grade==='perfect')assert.equal(kind==='xp'?a.exposed:a.boost,kind==='xp'?2.35:2.4);
      assert.equal(timingBand(g,572,1238).u,0);
      timingKick(view,g);
      g.p.screenShake=false;timingKick(view,g);
      g.p.screenShake=true;g.reducedMotion=true;timingKick(view,g);
      until(g,()=>g.time-a.verdict.at>=1);
      assert.equal(timingBand(g,572,1238),undefined);
    }
    assert.equal(kicks.length,3);
    assert.ok(kicks[0]<kicks[1]&&kicks[1]<kicks[2]);
  }
});
