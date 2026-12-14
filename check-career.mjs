// Run with node murim/check-career.mjs. All fights use the actual combat tick.
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {remaining} from './challenge.js';
import {fresh,stats,characterAlerts,prepareExam,trialWeapon,commitCareer,save,restore,resetProgress,
  studyOrder,syllabus,put,gearLine,gain,canCollect,huntTarget} from './progress.js';
import {careerWin,claimSeal,hasSeal,licensed,currentRank,lastRank,stages,schools,exams,
  examState,pathTitle,careerBonus} from './career.js';
import {isSupport} from './codex.js';

const db=new Map();
globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
let seed=43;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const ids=[1,2,3];
function fight(p,run){
  const before=structuredClone(p);
  const g=new Battle(p);g.begin(true,true,run);
  assert.equal(g.lane.span,run.final?60:30);
  assert.equal(!!g.boss,run.boss);
  if(run.final)assert.equal(g.boss.type,schools[run.path].portrait);
  for(let n=0;n<120*(run.span+5)&&['fight','clear'].includes(g.state);n++)g.tick(1/120);
  assert.ok(['won','lost'].includes(g.state));
  assert.deepEqual(p,before,'no inventory, collection, campaign, dungeon or job changes during combat');
  return g;
}
{
  const legacy=fresh();
  legacy.path=2;legacy.level=8;delete legacy.career;legacy.pathSeen=6;
  for(let i=0;i<huntTarget;i++)gain(legacy,false,true,30000);
  delete legacy.huntLoot.kills;save(legacy);
  const p=restore();
  assert.equal(p.path,2);assert.ok(licensed(p,2));assert.ok(!licensed(p,1));
  assert.deepEqual(p.career.wins,[0,0,0]);assert.equal(pathTitle(p),'권사');
  assert.equal(p.huntLoot.kills,huntTarget);assert.ok(canCollect(p.huntLoot));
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
  assert.deepEqual(p.career.wins,[0,0,0]);
  localStorage.setItem=old;
  assert.ok(resetProgress(p));assert.equal(licensed(p,2),false);
}
{
  const p=fresh();
  assert.ok(ids.every(id=>!prepareExam(p,id)));
  p.level=2;
  assert.deepEqual(characterAlerts(p).newPaths,[false,true,false,false]);
  const first=prepareExam(p,1);
  assert.equal(careerWin(p,{...first,part:2}),null);
  assert.ok(commitCareer(p,careerWin(p,first)));
  assert.equal(p.path,0);assert.ok(!licensed(p,1));
  assert.equal(prepareExam(restore(),1).part,2);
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
  assert.ok(!characterAlerts(p).tabs[3]);assert.equal(prepareExam(p,1),null);
  assert.equal(claimSeal(p,1),null);
  p.level=4;assert.equal(prepareExam(p,2).part,1);assert.equal(prepareExam(p,3),null);
}

// Balanced sample builds at each unlock, with a separately equipped weapon per school.
// Carry every real victory and seal forward into the next fight.
let cleared=0;
const p=fresh();
for(let rank=1;rank<=lastRank;rank++){
  const i=rank-1,[level,step]=exams[i],times=[];
  assert.equal(currentRank(p),rank);
  Object.assign(p,{level:level-1,step});
  assert.equal(prepareExam(p,1),null);
  p.level=level;
  if(step){p.step--;assert.equal(prepareExam(p,1),null);p.step++}
  p.rank=[0,2,3,3,4,4,5,5,5][i];
  const grade=[0,1,2,2,3,3,3,4,4][i];
  p.wear.fill(grade);p.forge.fill(2*i);p.training=[4,3,2,2,1,1].map(n=>n*i);
  p.growth.fill(Math.min(18,Math.floor((level-1)/6)));
  for(const slot of p.bag)for(let f=0;f<3;f++)slot[6*f+grade]=1;
  const known=studyOrder.filter(id=>syllabus[id][1]<=level&&syllabus[id][4]<=step&&!isSupport(id));
  known.slice(-8).reverse().forEach((id,j)=>{p.owned[id]=1;put(p,id,j)});
  for(const path of ids){
    p.level=Math.max(p.level,path*2);
    for(let part=1;part<=stages(rank);part++){
      assert.equal(claimSeal(p,rank),null);
      const run=prepareExam(p,path);
      assert.equal(run.part,part);assert.equal(run.rank,rank);
      const family=schools[path].family;
      assert.equal(gearLine(run.weapon),family);
      const g=fight(p,run);
      assert.equal(g.state,'won',run.name+' '+g.reason);
      if(run.final)times.push(Math.round(g.lane.span-remaining(g)));
      const before=careerBonus(p,family).total;
      assert.ok(commitCareer(p,careerWin(p,run)));
      assert.equal(careerBonus(p,family).total-before,run.bonus);
      assert.equal(careerWin(p,run),null);
      assert.deepEqual(restore().career,p.career);
      cleared++;
    }
    assert.equal(prepareExam(p,path),null);
    assert.equal(examState(p,path).open,false);
    assert.equal(pathTitle(p,path),schools[path].titles[i]);
  }
  assert.equal(p.path,1);assert.ok(hasSeal(p));assert.ok(characterAlerts(p).tabs[3]);
  const before=careerBonus(p,0).total;
  assert.equal(claimSeal(p,rank+1),null);
  assert.ok(commitCareer(p,claimSeal(p,rank)));
  assert.equal(careerBonus(p,0).total-before,30);
  assert.equal(claimSeal(p,rank),null);assert.equal(hasSeal(p),false);
  assert.deepEqual(restore().career,p.career);
  console.log('Tier',rank,'instructor times',times.join('/'),'s');
}
assert.equal(cleared,75);assert.equal(p.career.rank,lastRank);
assert.ok(ids.every(id=>!prepareExam(p,id)));assert.ok(!characterAlerts(p).tabs[3]);
console.log('75 live fights, nine seals, unlock order, retry, legacy saves, loan equipment and storage failures passed.');
