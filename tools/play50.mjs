// Local gameplay audit. Run with node tools/play50.mjs [output.json].
// CAMPAIGN=1 runs to 10-10. SEAL_AD=1 accepts a seal ad only on blocked days.
// The battle and reward code is shared with the game. Only input and the wall clock are scripted.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {Battle} from '../combat.js';
import {remaining} from '../challenge.js';
import {fresh,save,restore,stats,train,levelUp,levelXP,huntLevel,spare,investGrowth,advanceGrowth,
  openSlots,activeDeck,learn,put,studyOrder,requirements,combine,best,forgeIndex,enhance,advanceForge,
  gearGrade,compareDraw,createAutoSummon,prepareExam,commitCareer,accrueHunt,canCollect,collectHunt,
  reward,ranks,gear,tier} from '../progress.js';
import {citadel} from '../gate-passes.js';
import {arenaMeter,arenaAction} from '../arena.js';
import {finishCitadel,campaignGate,resetPeriods,rewardTicket,claim,claimAll,mainJob,dungeon,complete} from '../economy.js';
import {books,isSupport} from '../codex.js';
import {careerWin} from '../career.js';
const out=process.argv[2],seed=Number(process.env.SEED||81),maxTime=Number(process.env.LIMIT||14400);
const hz=Number(process.env.HZ||120),campaign=process.env.CAMPAIGN==='1',target=campaign?Infinity:Number(process.env.TARGET||50);
const pace=Number(process.env.PACE||35);
const started=performance.now();
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(x=>String(x).padStart(2,'0')).join(':');
const gate=n=>Math.floor(n/10)+1+'-'+(n%10+1);
let rng=seed,ticks=0;
const epoch=Date.parse('2031-01-06T10:00:00+09:00');
let days=1;
const now=()=>ticks/hz;
Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
Date.now=()=>epoch+(days-1)*86400000+Math.floor(1000*now());
const storage=new Map();
globalThis.localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
const p=fresh(),game=new Battle(p),auto=createAutoSummon(p);
const log=[],gates={},income={field:0,gates:0,order:0,tower:0,chest:0,sales:0},time={field:0,gates:0,trials:0};
const sum=row=>row.reduce((a,b)=>a+b,0);
const status=()=>({days,seals:p.activities.seals,tower:p.activities.best.xp,sec:Math.round(now()),at:clock(now()),stage:gate(p.step),step:p.step+1,
  level:p.level,xp:p.xp,need:levelXP(p),cap:huntLevel(p),strength:stats(p).strength,
  kills:p.kills,field:p.fieldKills,coins:p.coins,stones:p.stones,draws:p.draws,
  orders:mainJob(p).n,goal:mainJob(p).name,training:p.training.slice(),rank:p.rank,
  wear:p.wear.map((id,s)=>gear[s][id]),grades:p.wear.map(gearGrade).join(''),forge:p.forge.slice(),
  deck:activeDeck(p).map(i=>i==null?null:books[i].name+' '+tier(p,i)),slots:openSlots(p)});
const note=(type,extra={})=>{
  const x={type,...status(),...extra};log.push(x);
  if(!process.env.QUIET&&(type==='fail'||type==='level'&&[2,5,10,12,15,20,25,30,35,40,42,44,45,46,47,48,49,50].includes(p.level)||type==='clear'&&p.step%10===0))
    console.log(x.at,x.stage,'Lv'+p.level,'P'+x.strength,x.grades,'+'+x.forge[0],type,x.reason||'',x.boss??'',x.left??'',x.goal);
};
const credit=(source,fn)=>{const before=p.xp;const result=fn();income[source]+=p.xp-before;return result};
function tick(){
  if(game.arena?.citadel&&arenaMeter(game)?.cue==='now')arenaAction(game);
  ticks++;game.tick(1/hz);
}
function settle(){
  accrueHunt(p);
  if(canCollect(p.huntLoot)){
    const got=credit('chest',()=>collectHunt(p));assert.ok(got);
    note('chest',{got});
  }
  // Tap each completed field order before collecting the three mission tabs.
  let fieldReward;
  while((fieldReward=credit('order',()=>claim(p,'main',0))))note('order',{got:fieldReward});
  const jobs=credit('order',()=>claimAll(p));
  if(jobs.count)note('missions',{got:jobs});
  while(p.level<target&&levelUp(p))note('level');
  while(spare(p)>0){
    advanceGrowth(p);
    const order=[0,1,0,3,0,4,2,1,5],start=(p.level-1-spare(p))%order.length;
    assert.ok(order.some((_,j)=>investGrowth(p,order[(start+j)%order.length])));
  }
  advanceGrowth(p);
  while(p.step>=ranks[p.rank+1]){
    p.rank++;if(p.rank===1)p.options.fill(2);
  }
  const job=mainJob(p);
  const trainOrder=[0,1,0,3,4,2,0,1];
  if(['train','attack','health'].includes(job.event)){
    while(p.training[job.slot]<job.goal&&train(p,job.slot)){}
  }
  if(job.event!=='train'||p.training[job.slot]>=job.goal){
    for(let i=sum(p.training);train(p,trainOrder[i%trainOrder.length]);i++){}
  }
  for(const id of studyOrder){
    if(!p.owned[id])learn(p,id,requirements(p,id).fund);
    while(learn(p,id)){}
  }
  const attacks=studyOrder.filter(id=>p.owned[id]&&!isSupport(id)).reverse().slice(0,openSlots(p));
  attacks.forEach((id,i)=>assert.ok(put(p,id,i)));
  for(const id of attacks)if(learn(p,id,'insight'))break;
  combine(p);best(p);
  const s=forgeIndex(0,p.wear[0]),order=[s,1,s,2,s,3,1,...[0,4,5].filter(i=>i!==s)];
  let n=sum(p.forge);
  if(job.event==='forge'){
    const i=job.slot??s;
    while(p.forge[i]<job.goal&&(advanceForge(p)||enhance(p,i))){}
  }
  if(job.event!=='forge'||p.forge[job.slot??s]>=job.goal)
    while(advanceForge(p)||order.some(()=>enhance(p,order[n++%order.length]))){}
  game.refresh();
  assert.ok(save(p));
}
function hunt(seconds){
  const start=now(),end=ticks+Math.round(seconds*hz);
  const canDraw=p.step>=5;
  if(canDraw)auto.start();
  let due=ticks+Math.ceil(.72*hz),nextCheck=ticks+10*hz;
  while(ticks<end&&p.level<target){
    const before=p.xp;tick();income.field+=p.xp-before;
    if(auto.run?.active&&ticks>=due){
      const state=credit('sales',()=>auto.step());
      assert.notEqual(state,'error');
      if(state==='compare'){
        const equip=compareDraw(p,p.summon.pending).difference>0;
        assert.ok(auto.decide(equip?'equip':'keep'));game.refresh();
      }
      due=ticks+Math.ceil((state==='compare'?2.8:.72)*hz);
    }
    if(ticks>=nextCheck){
      settle();nextCheck=ticks+10*hz;
      if(canDraw&&!auto.run?.active)auto.start();
    }
  }
  auto.stop();time.field+=now()-start;
  settle();
}
function battle(trial=null){
  const start=now(),step=p.step,pre=status();
  if(!trial&&process.env.SNAPSHOTS)gates[step+1]??=structuredClone(p);
  game.begin(true,true,trial);
  credit(trial?'field':'gates',()=>{
    for(let i=0;i<(game.lane.span+5)*hz&&['fight','clear'].includes(game.state);i++)tick();
  });
  assert.ok(['won','lost'].includes(game.state));
  const win=game.state==='won';
  const result={attempt:gate(step),number:step+1,seconds:+(game.lane.span-remaining(game)).toFixed(1),
    reason:game.reason,left:game.total-game.kills,boss:game.boss?Math.max(0,Math.ceil(game.boss.hp/game.boss.max*100)):null,
    hp:Math.max(0,Math.round(game.hero.hp/game.status.max*100)),power:pre.strength};
  time[trial?'trials':'gates']+=now()-start;
  if(win){
    if(!trial){credit('gates',()=>reward(p));if(p.step===99)p.won=true;else p.step++}
    else if(trial.kind==='career'){
      assert.ok(commitCareer(p,careerWin(p,trial)));
    }else if(trial.kind==='citadel')result.prize=finishCitadel(p,trial);
    else result.prize=credit('tower',()=>complete(p,trial.kind,trial.level));
  }
  if(trial)note('trial',{...result,trial:trial.kind,floor:trial.level??trial.rank,win});
  else note(win?'clear':'fail',result);
  game.begin(true);
  return win;
}
let failures=0;
const retryAt={};
function sideTrips(){
  for(const kind of ['gold','xp','chase','mine']){
    if(p.level>=target||now()<(retryAt[kind]||0))continue;
    const level=p.activities.best[kind]+1;
    if(!battle(dungeon(kind,level))){
      retryAt[kind]=now()+600;
      if(level>1&&p.activities.keys[kind]&&failures){
        const prize=credit('tower',()=>complete(p,kind,level-1,true));
        if(prize)note('sweep',{trial:kind,floor:level-1,prize});
      }
    }
    settle();
  }
  if(!p.path&&p.level<target){
    const exam=prepareExam(p,1);if(exam)battle(exam);
  }
}
note('start');accrueHunt(p);
while(p.level<target&&now()<maxTime&&!p.won){
  hunt(failures?Math.min(180,pace+30*failures):pace);
  if(p.level>=target)break;
  if(p.step>=9&&(failures||p.step%10===9))sideTrips();
  if(p.level>=target)break;
  settle();
  if(p.level>=target)break;
  const gate=campaignGate(p);
  if(gate.locked){
    if(gate.tower<gate.goal){
      const next=p.activities.best.xp+1;
      const win=battle(dungeon('xp',next));
      if(!win&&next>1&&p.activities.keys.xp){
        credit('tower',()=>complete(p,'xp',next-1,true));
      }
      settle();
      if(!win&&gate.tower<gate.goal)failures++;
    }
    if(process.env.SEAL_AD==='1'&&campaignGate(p).seals<gate.need){
      const ad=rewardTicket(p,'seal');
      if(ad){assert.ok(ad.grant());note('ad')}
    }
    const ready=campaignGate(p);
    if(ready.locked){
      if(ready.seals<ready.need){
        const run=citadel(p);
        if(!battle(run)){
          p.activities.failedFormation=run.level;
          failures++;
        }
      }
      if(failures>=18)break;
      continue;
    }
  }
  assert.ok(!campaignGate(p).locked);
  if(battle())failures=0;
  else failures++;
  settle();
  if(failures>=18)break;
}
assert.ok(save(p));
assert.equal(restore().level,p.level);
assert.equal(sum(Object.values(income)),Array.from({length:p.level-1},(_,i)=>levelXP({level:i+1})).reduce((a,b)=>a+b,0)+p.xp);
const runtimeSeconds=+((performance.now()-started)/1000).toFixed(2);
const result={seed,hz,pace,target,income,time,runtimeSeconds,final:status(),log,save:p,gates};
if(out)writeFileSync(out,JSON.stringify(result));
console.log('Day',days,'Lv.'+p.level,gate(p.step),clock(now()),'runtime',runtimeSeconds,'s','gate losses',log.filter(x=>x.type==='fail').length,'kills',p.kills,'XP',income);
if(campaign)assert.ok(p.won,'Progression stopped before 10-10');
else assert.equal(p.level,target,'Progression stopped before target level');
