import assert from 'node:assert/strict';
import test from 'node:test';
import {drawCost,claim,listJobs,record} from './economy.js';
import {fresh,save,restore,resetProgress,draw,drawLevel,drawProgress,maxDrawLevel,levelXP,levelUp,stats,
  menuAlerts,canDraw,studyOrder,requirements,rollGrade,drawOdds,gradeOpensAt,bonusRank,createAutoSummon,resolveDraw,compareDraw,setDrawPreference} from './progress.js';

const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)};

test('equipment tier follows hero levels, including the last level, regardless of summon count',()=>{
  const p=fresh(),thresholds=[1,10,20,35,50,70,95,125,160,200];
  assert.equal(maxDrawLevel,thresholds.length);
  p.draws=99000;
  for(const [i,lv] of thresholds.entries()){
    if(i){
      p.level=lv-1;p.xp=levelXP(p);
      assert.equal(drawLevel(p),i);assert.ok(levelUp(p));
    }
    assert.equal(drawLevel(p),i+1);
    assert.equal(drawProgress(p).next,thresholds[i+1]);
    assert.equal(drawProgress(p).guaranteed,i>=7?4:i>=3?3:2);
  }
  p.level=1000;
  assert.equal(drawLevel(p),10);
  assert.ok(save(p));assert.deepEqual(restore(),p);
});

test('all 10,000 tickets at each tier match both odds columns and exclude locked grades',()=>{
  assert.deepEqual([0,1,2,3,4,5].map(gradeOpensAt),[1,1,1,3,5,8]);
  const tiers=[2,2,3,3,4,4,4,5,5,5];
  for(let level=1;level<=maxDrawLevel;level++){
    for(const bonus of [false,true]){
      const counts=[0,0,0,0,0,0];
      for(let ticket=0;ticket<10000;ticket++){
        const grade=rollGrade(level,bonus,(ticket+.5)/10000);
        counts[grade]++;
      }
      assert.deepEqual(counts,counts.map((_,g)=>Math.round(drawOdds(level,g,bonus)*10000)));
      assert.equal(counts.findLastIndex(Boolean),tiers[level-1]);
      assert.equal(counts.findIndex(Boolean),bonus?bonusRank(level):0);
      if(level===1)assert.deepEqual(counts,bonus?[0,0,10000,0,0,0]:[7300,2200,500,0,0,0]);
    }
  }
});

test('highest roll respects the hero level on a manual pull, an automatic pull and the guarantee',t=>{
  t.mock.method(Math,'random',()=>1-Number.EPSILON);
  for(const [level,grade] of [[1,2],[19,2],[20,3],[49,3],[50,4],[124,4],[125,5]]){
    const p=fresh();p.level=level;p.stones=1300;
    assert.equal(setDrawPreference(p,'grade',5),grade===5);
    assert.equal(draw(p,1,'compare')[0].grade,grade);
    assert.ok(resolveDraw(p,'keep'));
    assert.ok(draw(p,10).every(r=>r.grade===grade));
    assert.equal(draw(p,1,'auto')[0].grade,grade);
  }
});

test('one pool includes all four slots, charges 100, and counts the tenth across single and bulk pulls',t=>{
  const p=fresh();
  p.stones=1400;
  let k=0;
  t.mock.method(Math,'random',()=>k++%3===0?Math.floor(k/3)%4/4:0);
  for(let slot=0;slot<4;slot++)assert.equal(draw(p,1)[0].slot,slot);
  assert.equal(p.stones,1000);
  const results=draw(p,10);
  assert.equal(results.findIndex(r=>r.bonus),5);assert.equal(results[5].grade,2);
  assert.equal(results[5].study,true);assert.equal(p.insight,1);
  assert.equal(p.stones,0);assert.equal(p.draws,14);
  assert.equal(p.activities.daily.counts.draw,14);
  assert.equal(p.activities.weekly.counts.draw,14);
  assert.equal(p.activities.repeat.counts.draw,14);
  assert.deepEqual(drawProgress(restore()),{level:1,next:10,untilBonus:6,guaranteed:2});
  assert.deepEqual(draw(p,1),[]);assert.deepEqual(p.wear,[0,0,0,0]);
});

test('both save formats preserve the highest unlocked tier and the real ten-draw counter once',t=>{
  t.mock.method(Math,'random',()=>0);
  for(const [credit,expected] of [[undefined,10],[[0,0,0,0],3],[[0,0,210,0],6]]){
    const old=fresh();
    delete old.summon;
    old.draws=[159,34,90,35];old.drawCredit=credit;
    assert.ok(save(old));
    const p=restore();
    assert.equal(drawLevel(p),expected);
    assert.equal(p.draws,159);assert.equal(p.insight,0);
    assert.equal(draw(p,1)[0].grade,expected===10?4:expected===6?3:2);
    assert.equal(p.draws,160);assert.equal(p.insight,1);
    assert.deepEqual(restore(),p);
    assert.ok(resetProgress(p));
    assert.equal(drawLevel(restore()),1);assert.equal(p.draws,0);
  }
});

test('auto draw stops inside a batch before charging for the next piece and never auto-equips',t=>{
  const p=fresh();
  p.level=125;p.summon.batch=6;p.summon.grade=5;
  // Two ordinary duplicates, then an upgrade above the worn item but below the filter.
  let k=0;
  t.mock.method(Math,'random',()=>k++===7?.8:0);
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.start(),false);
  assert.equal(auto.step(),'compare');
  assert.equal(auto.run.active,false);assert.equal(auto.run.sold,2);
  assert.equal(p.stones,700);assert.equal(p.coins,540);assert.equal(p.xp,0);
  assert.equal(p.draws,3);assert.equal(p.bag[0][0],1);
  const {id}=p.summon.pending;
  assert.ok(id>0&&id<5);assert.equal(p.wear[0],0);
  assert.equal(p.bag[0][id],0);
  assert.equal(auto.resume(),false);assert.deepEqual(draw(p,10),[]);
  const copy=restore();
  assert.deepEqual(copy,p);assert.equal(createAutoSummon(copy).resume(),false);
  const preview=compareDraw(p,p.summon.pending);
  assert.equal(auto.afterComparison,7);
  assert.ok(preview.difference>0);assert.ok(auto.decide('equip'));
  assert.equal(stats(p).strength,preview.after);
  assert.equal(p.bag[0][0],1);assert.equal(p.bag[0][id],1);
  assert.equal(p.wear[0],id);assert.equal(resolveDraw(p,'sell'),false);
  assert.equal(auto.run.active,true);assert.equal(auto.remaining,7);
  assert.equal(auto.run.kept,1);assert.equal(auto.resume(),false);
  auto.stop();assert.equal(auto.step(),undefined);
  assert.equal(p.stones,700);
});

test('a full daily set funds 30 rolls and each tenth drop waits for a decision without ending the run',t=>{
  const p=fresh();p.stones=0;
  const daily=listJobs(p,'daily');
  for(const [i,job] of daily.entries()){
    if(job.event==='ad')continue;
    record(p,job.event,job.goal);
    assert.equal(claim(p,'daily',i).stones,job.stones);
  }
  assert.equal(p.stones,30*drawCost);
  assert.equal(listJobs(p,'weekly').reduce((n,j)=>n+j.stones,0),100*drawCost);
  assert.ok(setDrawPreference(p,'limit',30));
  t.mock.method(Math,'random',()=>0);
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  for(let n=1;n<=30;n++){
    assert.equal(auto.step(),n%10?'running':'compare');
    const [drop]=auto.run.drops;
    assert.equal(drop.slot,0);assert.equal(drop.id,n%10?0:2);
    if(n%10===0){
      assert.equal(auto.afterComparison,30-n);
      assert.ok(auto.decide('keep'));
      assert.equal(auto.run.active,n<30);
    }
  }
  assert.equal(p.stones,0);assert.equal(p.insight,3);
  assert.equal(p.draws,30);assert.equal(auto.run.count,30);
  const i=listJobs(p,'repeat').findIndex(j=>j.event==='draw');
  for(let n=0;n<3;n++)assert.equal(claim(p,'repeat',i).stones,2*drawCost);
  assert.equal(claim(p,'repeat',i),false);assert.equal(p.stones,6*drawCost);
});

test('a session snapshots its budget and does not spend currency earned later',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.stones=349;p.summon.limit=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.start());p.stones+=1200;
  assert.equal(auto.step(),'running');assert.equal(auto.step(),'running');assert.equal(auto.step(),'end');
  assert.equal(p.stones,1249);assert.equal(p.draws,3);
  assert.equal(auto.run.gold,60);assert.equal(auto.run.xp,3);
  assert.equal(auto.resume(),false);assert.deepEqual(restore(),p);
});

test('first copies, spare art materials, watched slots and sale opt-out survive filtering',t=>{
  const p=fresh();p.level=1;
  // A high-end loadout makes the low-grade test drops weaker.
  p.wear=[5,5,5,5];p.bag.forEach(row=>row[5]=1);
  p.summon.grade=5;
  p.summon.sets=false;
  let seq=[];
  t.mock.method(Math,'random',()=>seq.shift()??0);
  seq=[0,0,.4];
  assert.equal(draw(p,1,'auto')[0].action,'keep');
  assert.equal(p.bag[0][6],1);
  seq=[0,0,.4];
  assert.equal(draw(p,1,'auto')[0].action,'sell');
  assert.equal(p.bag[0][6],1);
  p.summon.watch=2;seq=[.5,0,0];
  assert.equal(draw(p,1,'auto')[0].action,'compare');
  assert.equal(p.summon.pending.slot,2);assert.ok(resolveDraw(p,'keep'));
  assert.equal(p.bag[2][0],2);
  p.summon.sell=false;
  assert.equal(draw(p,1,'auto')[0].action,'keep');
  assert.equal(p.bag[0][0],2);
  const req=studyOrder.map(id=>requirements(p,id)).find(r=>r.advanced);
  const {item,slot}=req;
  p.summon.watch=-1;p.summon.sell=true;
  p.wear[slot]=item;p.bag[slot][item]=1;
  p.level=200;
  const below=Array.from({length:item%6},(_,g)=>drawOdds(10,g)).reduce((a,b)=>a+b,0);
  seq=[slot/4,below+drawOdds(10,item%6)/2,Math.floor(item/6)/3];
  const [drop]=draw(p,1,'auto');
  assert.equal(drop.id,item);assert.equal(drop.action,'keep');assert.equal(p.bag[slot][item],2);
});

test('configured batch sizes unlock with hero progress and corrupt preferences cannot enable them',()=>{
  const p=fresh();
  for(const [level,size] of [[1,1],[20,2],[50,4],[125,6]]){
    if(level!==1){
      p.level=level-1;
      assert.equal(setDrawPreference(p,'batch',size),false);
    }
    p.level=level;
    assert.ok(setDrawPreference(p,'batch',size));
    assert.equal(restore().summon.batch,size);
  }
  assert.equal(setDrawPreference(p,'floor',10),false);
  assert.equal(setDrawPreference(p,'grade',99),false);
  assert.equal(setDrawPreference(p,'limit',-1),false);
  p.level=1;p.summon.batch=6;p.summon.pending={slot:7,id:77};
  assert.ok(save(p));
  assert.deepEqual(restore().summon,fresh().summon);
});

test('a matching set or bonus can pause a weaker drop, and disabled filters allow a sale',t=>{
  const p=fresh();
  p.wear=[5,1,5,5];p.wear.forEach((id,i)=>p.bag[i][id]=1);
  const auto=createAutoSummon(p);
  let i=0;
  t.mock.method(Math,'random',()=>i++%3===1?.8:0);
  assert.ok(auto.start());
  assert.equal(auto.step(),'compare');
  assert.ok(compareDraw(p,p.summon.pending).difference<0);
  assert.ok(auto.decide('keep'));
  assert.equal(auto.run.active,true);assert.equal(auto.run.kept,1);
  assert.ok(setDrawPreference(p,'sets',false));
  assert.ok(setDrawPreference(p,'stat',2));
  assert.equal(restore().summon.stat,2);
  assert.equal(auto.step(),'compare');
  assert.ok(auto.decide('sell'));
  assert.equal(p.coins,540);assert.equal(p.bag[0][1],1);
  assert.ok(setDrawPreference(p,'stat',-1));
  assert.equal(auto.run.active,true);assert.equal(auto.step(),'running');
  assert.equal(auto.run.sold,2);assert.equal(auto.run.kept,1);
  assert.equal(p.coins,580);assert.equal(p.bag[0][1],1);
});

test('a six-item batch costs only the remaining budget and writes the stop and counters together',t=>{
  const p=fresh();p.stones=450;p.level=125;p.draws=7;
  assert.ok(setDrawPreference(p,'batch',6));
  t.mock.method(Math,'random',()=>0);
  const write=t.mock.method(localStorage,'setItem');
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.step(),'compare');
  assert.equal(write.mock.callCount(),1);
  assert.equal(p.stones,150);assert.equal(p.draws,10);
  assert.deepEqual(auto.run.drops.map(d=>d.action),['sell','sell','compare']);
  assert.equal(p.insight,1);assert.equal(p.activities.daily.counts.draw,3);
  assert.equal(p.summon.pending.bonus,true);assert.equal(p.summon.pending.id,4);
  assert.deepEqual(restore(),p);
  assert.ok(auto.decide('equip'));assert.equal(p.wear[0],4);
  assert.equal(auto.run.active,true);assert.equal(auto.step(),'end');
  assert.equal(auto.run.drops.length,1);
  assert.equal(p.draws,11);assert.equal(p.stones,50);
  assert.equal(auto.resume(),false);
});

test('keeping or selling continues the original run only until its last draw',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.stones=300;p.summon.grade=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  p.stones+=500;
  for(let n=1;n<=3;n++){
    assert.equal(auto.step(),'compare');
    assert.equal(auto.step(),undefined);
    assert.equal(auto.afterComparison,3-n);
    assert.ok(auto.decide(n===2?'sell':'keep'));
    assert.equal(auto.run.active,n<3);
    assert.equal(auto.run.sold,Number(n>=2));
    assert.equal(auto.run.kept,n-auto.run.sold);
    assert.equal(auto.run.count,n);
    assert.equal(p.stones,800-100*n);
    assert.equal(auto.decide('sell'),false);
  }
  assert.equal(auto.step(),undefined);
  assert.equal(p.draws,3);assert.equal(p.coins,520);assert.equal(p.bag[0][0],3);
});

test('manual, reloaded and explicitly stopped comparisons never resume a run',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.summon.grade=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.step(),'compare');
  const copy=restore(),reloaded=createAutoSummon(copy);
  assert.equal(reloaded.afterComparison,0);
  assert.ok(reloaded.decide('sell'));assert.equal(reloaded.step(),undefined);
  auto.stop();
  assert.equal(auto.afterComparison,0);
  assert.ok(auto.decide('sell'));assert.equal(auto.step(),undefined);
  assert.equal(draw(p,1,'compare').length,1);
  assert.equal(auto.afterComparison,0);
  assert.ok(auto.decide('sell'));assert.equal(auto.step(),undefined);
  assert.equal(auto.run.count,1);assert.equal(auto.run.sold,0);
  assert.equal(p.draws,2);assert.equal(p.stones,800);
});

test('a failed decision stays paused until saved, and insufficient stones prevent resuming',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.summon.grade=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.step(),'compare');
  const fail=t.mock.method(localStorage,'setItem',()=>{throw Error('quota')});
  assert.equal(auto.decide('sell'),false);
  assert.equal(auto.run.active,false);assert.equal(auto.run.sold,0);
  assert.equal(auto.afterComparison,9);
  fail.mock.restore();
  assert.ok(auto.decide('sell'));assert.equal(auto.run.active,true);
  assert.equal(auto.step(),'compare');
  p.stones=99;
  assert.equal(auto.afterComparison,0);
  assert.ok(auto.decide('sell'));assert.equal(auto.run.active,false);
  assert.equal(auto.step(),undefined);assert.equal(p.stones,99);
});

test('closing a comparison with the last stone spent keeps the alert and sale is single-use',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.stones=100;
  const [r]=draw(p,1,'compare');
  assert.equal(r.action,'compare');assert.equal(p.stones,0);
  const saved=restore();
  assert.ok(menuAlerts(saved).shop);assert.equal(canDraw(saved),false);
  assert.ok(resolveDraw(saved,'sell'));assert.equal(saved.coins,520);
  assert.equal(saved.bag[0][0],1);assert.equal(saved.wear[0],0);
  assert.equal(menuAlerts(saved).shop,false);
  assert.equal(resolveDraw(saved,'sell'),false);assert.deepEqual(saved,restore());
});

test('failed persistence cannot spend stones, duplicate a reward or discard a pending comparison',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.draws=9;
  const auto=createAutoSummon(p);
  const old=structuredClone(p);
  const fail=t.mock.method(localStorage,'setItem',()=>{throw Error('quota')});
  assert.ok(auto.start());assert.equal(auto.step(),'error');assert.equal(auto.run.active,false);
  assert.deepEqual(p,old);
  fail.mock.restore();
  assert.ok(draw(p,1,'compare')[0].bonus);
  const pending=structuredClone(p);
  t.mock.method(localStorage,'setItem',()=>{throw Error('quota')});
  for(const command of ['equip','keep','sell']){
    assert.equal(resolveDraw(p,command),false);assert.deepEqual(p,pending);
  }
});
