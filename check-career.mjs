// Run with node murim/check-career.mjs. All fights use the actual combat tick.
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {remaining} from './challenge.js';
import {fresh,stats,characterAlerts,prepareExam,trialWeapon,commitCareer,save,restore,resetProgress,
  studyOrder,syllabus,put,gearLine,gain,canCollect,huntTarget} from './progress.js';
import {careerWin,schoolRank,licensed,currentRank,lastRank,schools,exams,
  examState,pathTitle,careerBonus} from './career.js';
import {isSupport} from './codex.js';

const db=new Map();
globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
let seed=43;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const ids=[1,2,3];
// Four equipped arts, training, one breakthrough and the first summon drops.
function starter(){
  const p=Object.assign(fresh(),{level:6,step:10,rank:1,wear:[1,1,0,1],friend:2,metFriends:4});
  p.wear.forEach((id,slot)=>p.bag[slot][id]=1);
  p.training=[5,4,0,1,0,0];p.growth[0]=3;p.options.fill(2);
  p.forge[0]=2;p.forge[1]=1;
  p.owned[14]=1;p.owned[18]=3;
  put(p,14,2);put(p,18,3);
  return p;
}
function fight(p,run){
  const before=structuredClone(p);
  const g=new Battle(p);g.begin(true,true,run);
  assert.equal(g.lane.span,60);
  assert.equal(g.total,1);
  assert.equal(g.mobs[0],g.boss);
  assert.equal(g.boss.type,schools[run.path].portrait);
  assert.equal(run.arts.length,run.rank+1);
  for(let n=0;n<120*(run.span+5)&&['fight','clear'].includes(g.state);n++)g.tick(1/120);
  assert.ok(['won','lost'].includes(g.state));
  assert.deepEqual(p,before,'no inventory, collection, campaign, dungeon or job changes during combat');
  return g;
}
{
  const legacy=starter();
  legacy.wear[0]=0;
  legacy.path=2;legacy.level=8;delete legacy.career;legacy.pathSeen=6;
  for(let i=0;i<huntTarget(legacy);i++)gain(legacy,false,true,30000);
  delete legacy.huntLoot.kills;save(legacy);
  const p=restore();
  assert.equal(p.path,2);assert.ok(licensed(p,2));assert.ok(!licensed(p,1));
  assert.deepEqual(p.career.levels,[0,0,0]);assert.equal(pathTitle(p),'권사');
  assert.equal(p.huntLoot.kills,huntTarget(p));assert.ok(canCollect(p.huntLoot));
  const exam=prepareExam(p,2);
  assert.equal(exam.weapon,12);assert.equal(trialWeapon(p,2).label,'시험용 대여');
  assert.equal(p.wear[0],0);assert.equal(p.bag[0][12],0);
  const g=fight(p,exam);assert.equal(g.state,'won');
  assert.equal(g.status.crit,stats(p).crit+.2);
  g.begin(true);assert.deepEqual(g.status,stats(p));
  p.bag[0][13]=1;p.bag[0][15]=1;
  assert.equal(prepareExam(p,2).weapon,15);
  const old=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('full')};
  assert.equal(commitCareer(p,careerWin(p,exam)),false);
  assert.deepEqual(p.career.levels,[0,0,0]);
  localStorage.setItem=old;
  assert.ok(resetProgress(p));assert.equal(licensed(p,2),false);
}
{
  for(const [level,step] of [[2,0],[6,9],[5,10],[50,9]]){
    const locked=Object.assign(fresh(),{level,step});
    assert.ok(ids.every(id=>!prepareExam(locked,id)));
    assert.deepEqual(characterAlerts(locked).newPaths,[false,false,false,false]);
  }
  const p=starter();
  assert.deepEqual(characterAlerts(p).newPaths,[false,true,true,true]);
  const first=prepareExam(p,1);
  assert.equal(careerWin(p,{...first,rank:2}),null);
  assert.equal(p.path,0);assert.ok(!licensed(p,1));
  assert.equal(first.common,45);
  const run=prepareExam(p,1);
  const g=new Battle(p);g.begin(true,true,run);
  g.hero.hp=0;g.tick(2);assert.equal(g.state,'lost');
  assert.deepEqual(prepareExam(p,1),run);
  const stalled=new Battle(p);stalled.begin(true,true,run);stalled.lane.frozen=60;
  stalled.tick(stalled.lane.entry+.01);assert.equal(stalled.reason,'시간 초과');
  assert.equal(remaining(stalled),0);
  assert.deepEqual(prepareExam(p,1),run);
  const boss=fight(p,run);assert.equal(boss.state,'won');assert.ok(boss.second);
  assert.ok(commitCareer(p,careerWin(p,run)));assert.equal(p.path,1);
  assert.ok(!characterAlerts(p,{guided:true}).tabs[3]);assert.equal(prepareExam(p,1),null);
  assert.equal(schoolRank(p,1),1);
  assert.equal(prepareExam(p,2).rank,1);assert.equal(prepareExam(p,3).rank,1);
}

// Legacy all-school seal, completed and partial trials migrate once.
{
  const p=fresh();Object.assign(p,{level:190,step:97,path:2,career:{rank:3,wins:[1,3,0],legacy:0}});
  save(p);const hero=restore();
  assert.deepEqual(hero.career.levels,[3,4,3]);
  assert.equal(prepareExam(hero,2).rank,5);
  assert.equal(prepareExam(hero,1).rank,4);
  p.career.wins=[1,0,0];save(p);const partial=restore();
  assert.equal(careerBonus(partial,0).common,170);
  save(partial);assert.deepEqual(restore().career,partial.career);
}
for(const id of ids){
  let hero=Object.assign(fresh(),{level:200,step:99});
  for(let i=1;i<=9;i++){
    const run=prepareExam(hero,id);assert.equal(run.rank,i);
    hero=careerWin(hero,run);assert.ok(hero);assert.equal(hero.path,id);
    assert.equal(schoolRank(hero,id),i);
    assert.equal(prepareExam(hero,id%3+1).rank,1);
    assert.equal(careerWin(hero,run),null);
  }
  assert.equal(prepareExam(hero,id),null);
}
// An open exam is no longer a guaranteed victory with starter gear.
{
  for(const path of ids)for(const rank of [1,2]){
    const [level,step]=exams[rank-1];
    const p=Object.assign(fresh(),{level,step,path:rank===1?0:path});
    p.career.levels[path-1]=rank-1;
    const run=prepareExam(p,path),g=fight(p,run);
    assert.equal(g.state,'lost');
    assert.ok(g.boss.hp>0);
    assert.deepEqual(prepareExam(p,path),run);
  }
}
// Progression samples from daily training, with a separately equipped weapon per school.
// Test minimum requirements first, then fight with earned gear and upgraded skills.
// Carry every real victory forward into the next fight.
let cleared=0;
const p=fresh();
for(let rank=1;rank<=lastRank;rank++){
  const i=rank-1,[level,step]=exams[i],times=[];
  assert.equal(currentRank(p),rank);
  Object.assign(p,{level:level-1,step});
  assert.equal(prepareExam(p,1),null);
  p.level=level;
  if(step){p.step--;assert.equal(prepareExam(p,1),null);p.step++}
  p.level=[6,16,27,44,60,114,145,175,190][i];
  p.step=[10,20,35,45,60,80,85,90,95][i];
  p.rank=[1,2,3,4,4,5,5,5,5][i];
  const grade=[0,2,3,4,4,4,5,5,5][i];
  p.wear.fill(grade);p.forge.fill([0,5,8,11,13,18,24,29,30][i]);
  p.forgeBreaks=[0,0,1,1,2,4,5,5,5][i];
  const attack=[10,32,40,49,71,82,86,97,98][i];
  p.training=[1,.8,.4,.28,.23,0].map(f=>Math.round(attack*f));
  p.growth.fill(Math.floor((p.level-1)/6));
  p.growthBreaks=Math.floor(p.growth[0]/10);
  if(i){p.options.fill(i<5?10:12);p.optionLevels.fill(2);p.friend=1}
  for(const slot of p.bag)for(let f=0;f<3;f++)slot[6*f+grade]=1;
  const known=studyOrder.filter(id=>syllabus[id][1]<=p.level&&syllabus[id][4]<=p.step&&!isSupport(id));
  const skillLevel=[1,4,4,5,5,5,6,6,6][i];
  known.slice(-8).reverse().forEach((id,j)=>{p.owned[id]=skillLevel*(skillLevel+1)/2;put(p,id,j)});
  for(const path of ids){
    const run=prepareExam(p,path);
    assert.equal(run.rank,rank);
    const family=schools[path].family;
    assert.equal(gearLine(run.weapon),family);
    const g=fight(p,run);
    assert.equal(g.state,'won',run.name+' '+g.reason);
    times.push(Math.round(g.lane.span-remaining(g)));
    if(i>0)assert.ok(g.lane.turn>=2,run.name+' should allow multiple attacks');
    const before=careerBonus(p,family).total;
    assert.ok(commitCareer(p,careerWin(p,run)));
    assert.equal(careerBonus(p,family).total-before,run.bonus);
    assert.equal(careerWin(p,run),null);
    assert.deepEqual(restore().career,p.career);
    cleared++;
    assert.equal(prepareExam(p,path),null);
    assert.equal(examState(p,path).open,false);
    assert.equal(pathTitle(p,path),schools[path].titles[i]);
  }
  assert.equal(p.path,1);
  assert.equal(careerBonus(p,0).total,55*rank+30*Math.max(0,rank-2));
  assert.ok(ids.every(id=>schoolRank(p,id)===rank));
  console.log('Tier',rank,'instructor times',times.join('/'),'s');
}
assert.equal(cleared,27);assert.equal(schoolRank(p,1),lastRank);
assert.ok(ids.every(id=>!prepareExam(p,id)));assert.ok(!characterAlerts(p).tabs[3]);
console.log('27 duels, independent ranks, unlock order, retry, legacy credits, loan equipment and storage failures passed.');

// Each first exam must stand up to several casts and an actual second phase.
for(const path of ids){
  const p=starter(),run=prepareExam(p,path);
  const g=fight(p,run);
  assert.equal(g.state,'won');
  assert.ok(g.second&&g.lane.turn>=3);
  assert.ok(g.time>=20&&g.time<45,run.name+' took '+g.time);
}
// A better geared player who postponed their first exam should feel stronger.
{
  const novice=fresh();
  Object.assign(novice,{level:10,step:14,wear:[2,31,26,7],friend:2,metFriends:6});
  novice.wear.forEach((item,slot)=>novice.bag[slot][item]=1);
  novice.training=[27,4,0,2,0,0];novice.growth[0]=7;
  novice.forge[0]=novice.forge[1]=2;
  novice.owned[14]=1;novice.owned[18]=6;
  put(novice,14,2);put(novice,18,3);
  for(const path of ids){
    const run=prepareExam(novice,path);
    const times=[];
    for(let i=0;i<9;i++){
      const g=fight(novice,run);
      assert.equal(g.state,'won');
      assert.ok(g.second&&g.lane.turn>=3);
      times.push(g.lane.span-remaining(g));
    }
    const median=times.sort((a,b)=>a-b)[4];
    assert.ok(median>=9&&median<=16,run.name+' took '+median);
  }
}
