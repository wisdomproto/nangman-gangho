import assert from 'node:assert/strict';
import test from 'node:test';
import {saveKey,copies} from './save-data.js';
import {drawCost,claim,listJobs,record} from './economy.js';
import {gear,gearBonus,forgeIndex,combine,fusionPlan,learn,reward,fresh,save,restore,resetProgress,draw,drawLevel,drawProgress,maxDrawLevel,levelXP,levelUp,stats,
  menuAlerts,canDraw,studyOrder,requirements,rollGrade,drawOdds,gradeOpensAt,createAutoSummon,resolveDraw,compareDraw,setDrawPreference} from './progress.js';

test('all 144 drops, shared weapon upgrades, old inventories and matching materials',t=>{
  const p=fresh();
  p.level=200;p.stones=144*drawCost;
  p.bag=p.bag.map(row=>row.slice(0,18));
  p.bag[0][17]=2;p.wear[0]=17;
  save(p);
  const x=restore();
  assert.equal(x.wear[0],17);
  x.bag.forEach((row,s)=>{
    assert.deepEqual(row.slice(0,18),p.bag[s]);
    assert.deepEqual(row.slice(18),Array(18).fill(0));
  });
  let seq=[];
  t.mock.method(Math,'random',()=>seq.shift()??0);
  for(const [s,row] of gear.entries())for(const [id,name] of row.entries()){
    const g=id%6;
    const below=Array.from({length:g},(_,i)=>drawOdds(10,i)).reduce((a,b)=>a+b,0);
    seq=[s/4,below+drawOdds(10,g)/2,(Math.floor(id/6)+.5)/6];
    const [drop]=draw(x,1);
    assert.deepEqual([drop.slot,drop.id,drop.text],[s,id,name]);
    assert.equal(forgeIndex(s,id),forgeIndex(s,id%18));
  }
  assert.equal(new Set([1,7,13,19,25,31].map(i=>gearBonus(i).stat)).size,6);
  for(const id of [18,24,30]){
    const a=fresh();a.bag[0][id]=3;
    assert.equal(combine(a),1);assert.equal(a.bag[0][id+1],1);
  }
  const a=fresh();a.level=175;a.step=94;a.owned[47]=1;a.pages[4]=1;
  const {slot,item}=requirements(a,4);
  a.wear[slot]=item;a.bag[slot][item]=1;a.bag[slot][item+18]=1;
  assert.equal(requirements(a,4).item,item+18);
  assert.ok(learn(a,4,'materials'));
  assert.equal(a.bag[slot][item],1);assert.equal(a.bag[slot][item+18],0);
  for(const [i,step] of [2,5,8].entries()){
    const run=fresh();run.step=step;reward(run);
    assert.equal(run.bag[(step+1)%4][18+i*6],1);
  }
});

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
    assert.equal(drawProgress(p).untilStudy,10);
  }
  p.level=1000;
  assert.equal(drawLevel(p),10);
  assert.ok(save(p));assert.deepEqual(restore(),p);
});

test('all 100,000 tickets at every tier match the displayed rates and exclude locked grades',()=>{
  assert.deepEqual([0,1,2,3,4,5].map(gradeOpensAt),[1,1,1,3,5,8]);
  const tiers=[2,2,3,3,4,4,4,5,5,5];
  for(let level=1;level<=maxDrawLevel;level++){
    const counts=[0,0,0,0,0,0];
    for(let ticket=0;ticket<100000;ticket++){
      const grade=rollGrade(level,(ticket+.5)/100000);
      counts[grade]++;
    }
    assert.deepEqual(counts,counts.map((_,g)=>Math.round(drawOdds(level,g)*100000)));
    assert.equal(counts.findLastIndex(Boolean),tiers[level-1]);
    assert.equal(counts.findIndex(Boolean),0);
    if(level===1)assert.deepEqual(counts,[89800,10000,200,0,0,0]);
    if(level===5)assert.equal(counts[4],50);
    if(level===8)assert.equal(counts[5],5);
    if(level===10)assert.equal(counts[5],50);
  }
});

test('Lv.15 opens rare fusion without consuming blocked copies in a batch',()=>{
  for(let slot=0;slot<4;slot++)for(let i=0;i<36;i+=6){
    const p=fresh();p.level=14;p.bag[slot][i]=9;
    assert.equal(combine(p),3);
    assert.deepEqual(p.bag[slot].slice(i,i+3),[0,3,0]);
    assert.equal(fusionPlan(p).blockedGrade,2);
    assert.equal(combine(p),0);
    p.level=15;
    assert.equal(fusionPlan(p).blockedGrade,null);
    assert.equal(combine(p),1);
    assert.deepEqual(p.bag[slot].slice(i,i+3),[0,0,1]);
  }
  const p=fresh();p.level=7;
  assert.equal(drawOdds(drawLevel(p),2),.002);
  for(p.level=1;p.level<=9;p.level++){
    assert.equal(drawOdds(drawLevel(p),2),.002);
    assert.equal(rollGrade(drawLevel(p),.99799),1);
    assert.equal(rollGrade(drawLevel(p),.998),2);
  }
  p.level=7;
  p.bag[0][2]=3;
  assert.equal(combine(p),0);assert.equal(p.bag[0][2],3);
  p.level=10;
  assert.equal(drawOdds(drawLevel(p),2),.015);
  p.level=15;assert.equal(combine(p),1);
});

test('highest roll respects the hero level even on the tenth roll',t=>{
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
  assert.equal(results.findIndex(r=>r.study),5);assert.equal(results[5].grade,0);
  assert.equal(results[5].study,true);assert.equal(p.insight,1);
  assert.equal(p.stones,0);assert.equal(p.draws,14);
  assert.equal(p.activities.daily.counts.draw,14);
  assert.equal(p.activities.weekly.counts.draw,14);
  assert.equal(p.activities.repeat.counts.draw,14);
  assert.deepEqual(drawProgress(restore()),{level:1,next:10,untilStudy:6});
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
    assert.equal(draw(p,1)[0].grade,0);
    assert.equal(p.draws,160);assert.equal(p.insight,1);
    assert.deepEqual(restore(),p);
    assert.ok(resetProgress(p));
    assert.equal(drawLevel(restore()),1);assert.equal(p.draws,0);
  }
});

test('auto draw stops inside a batch before charging for the next piece and never auto-equips',t=>{
  const p=fresh();
  p.level=125;p.summon.batch=6;p.summon.grade=5;p.summon.fusion=false;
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

test('daily stones fund 30 continuous rolls with study points but no forced comparison',t=>{
  const p=fresh();p.stones=0;
  const daily=listJobs(p,'daily');
  for(const [i,job] of daily.entries()){
    if(job.event==='ad')continue;
    record(p,job.event,job.goal);
    assert.equal(claim(p,'daily',i).stones,job.stones);
  }
  assert.equal(p.stones,30*drawCost);
  assert.equal(listJobs(p,'weekly').reduce((n,j)=>n+j.stones,0),100*drawCost);
  assert.equal(setDrawPreference(p,'limit',30),false);
  t.mock.method(Math,'random',()=>0);
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  for(let n=1;n<=30;n++){
    assert.equal(auto.step(),n<30?'running':'end');
    const [drop]=auto.run.drops;
    assert.equal(drop.slot,0);assert.equal(drop.id,0);
    assert.equal(drop.study,n%10===0);
  }
  assert.equal(p.stones,0);assert.equal(p.insight,3);
  assert.equal(p.draws,30);assert.equal(auto.run.count,30);
  const i=listJobs(p,'repeat').findIndex(j=>j.event==='draw');
  for(let n=0;n<3;n++)assert.equal(claim(p,'repeat',i).stones,2*drawCost);
  assert.equal(claim(p,'repeat',i),false);assert.equal(p.stones,6*drawCost);
});

test('old limits are discarded and stones claimed during a run carry it past 100 rolls',t=>{
  t.mock.method(Math,'random',()=>0);
  for(const limit of [10,30,100,0]){
    const old=fresh();old.stones=1049;delete old.summon.fusion;old.summon.limit=limit;old.summon.watch=2;
    assert.ok(save(old));
    const p=restore(),auto=createAutoSummon(p);
    assert.equal('limit' in p.summon,false);assert.equal(p.summon.watch,2);
    assert.ok(auto.start());
    for(let i=0;i<105;i++){
      if(i===7)p.stones+=9500;
      assert.equal(auto.step(),i===104?'end':'running');
    }
    assert.equal(p.stones,49);assert.equal(p.draws,105);
    assert.equal(p.summon.fusion,true);assert.equal(p.bag[0][0],3);
    assert.equal(auto.run.gold,2060);assert.equal(p.insight,10);
    assert.equal(auto.resume(),false);assert.deepEqual(restore(),p);
  }
});

test('fusion priority counts equipped copies within a batch and restocks after merging',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();p.level=125;p.stones=18*drawCost;
  assert.ok(setDrawPreference(p,'batch',6));
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.step(),'running');
  assert.deepEqual(auto.run.drops.map(r=>r.action),['keep','keep','sell','sell','sell','sell']);
  assert.equal(p.bag[0][0],3);assert.equal(auto.run.gold,80);
  assert.equal(combine(p),1);assert.equal(p.bag[0][0],0);
  // The other three starting pieces would request a set comparison.
  assert.ok(setDrawPreference(p,'sets',false));
  assert.equal(auto.step(),'running');
  assert.deepEqual(auto.run.drops.map(r=>r.action),['keep','keep','keep','sell','sell','sell']);
  assert.equal(p.bag[0][0],3);assert.equal(p.bag[0][1],1);
  assert.ok(setDrawPreference(p,'sell',false));
  assert.equal(auto.step(),'end');assert.equal(p.bag[0][0],9);
  assert.equal(auto.run.sold,7);assert.deepEqual(restore(),p);
});

test('fusion priority is persisted and only affects future automatic sales',t=>{
  t.mock.method(Math,'random',()=>0);
  const p=fresh();
  assert.equal(setDrawPreference(p,'fusion',1),false);
  assert.ok(setDrawPreference(p,'fusion',false));
  const x=restore();assert.equal(x.summon.fusion,false);
  assert.equal(draw(x,1,'auto')[0].action,'sell');
  assert.ok(setDrawPreference(x,'fusion',true));
  assert.equal(draw(x,1,'auto')[0].action,'keep');
  assert.ok(setDrawPreference(x,'fusion',false));
  assert.equal(draw(x,1,'auto')[0].action,'sell');
  assert.equal(x.bag[0][0],2);
});

test('first copies, spare art materials, watched slots and sale opt-out survive filtering',t=>{
  const p=fresh();p.level=1;
  // A high-end loadout makes the low-grade test drops weaker.
  p.wear=[5,5,5,5];p.bag.forEach(row=>row[5]=1);
  p.summon.grade=5;
  p.summon.sets=false;p.summon.fusion=false;
  let seq=[];
  t.mock.method(Math,'random',()=>seq.shift()??0);
  seq=[0,0,.2];
  assert.equal(draw(p,1,'auto')[0].action,'keep');
  assert.equal(p.bag[0][6],1);
  seq=[0,0,.2];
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
  seq=[slot/4,below+drawOdds(10,item%6)/2,Math.floor(item/6)/6];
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

test('a lower set piece is kept without pausing unless explicitly watching the bonus',t=>{
  const p=fresh();
  p.wear=[5,1,5,5];p.wear.forEach((id,i)=>p.bag[i][id]=1);
  const auto=createAutoSummon(p);
  let i=0;
  t.mock.method(Math,'random',()=>i++%3===1?.95:0);
  assert.ok(auto.start());
  assert.equal(auto.step(),'running');
  assert.ok(compareDraw(p,auto.run.drops[0]).difference<0);
  assert.equal(p.summon.pending,null);
  assert.equal(auto.run.active,true);assert.equal(auto.run.kept,1);
  assert.ok(setDrawPreference(p,'sets',false));
  assert.ok(setDrawPreference(p,'stat',2));
  assert.equal(restore().summon.stat,2);
  assert.equal(auto.step(),'compare');
  assert.ok(auto.decide('sell'));
  assert.equal(p.coins,540);assert.equal(p.bag[0][1],1);
  assert.ok(setDrawPreference(p,'stat',-1));
  assert.ok(setDrawPreference(p,'fusion',false));
  assert.equal(auto.run.active,true);assert.equal(auto.step(),'running');
  assert.equal(auto.run.sold,2);assert.equal(auto.run.kept,1);
  assert.equal(p.coins,580);assert.equal(p.bag[0][1],1);
});

test('a six-item batch charges only real drops and stops on a natural legendary roll',t=>{
  const p=fresh();p.stones=450;p.level=125;p.draws=7;
  assert.ok(setDrawPreference(p,'batch',6));
  let k=0;
  t.mock.method(Math,'random',()=>k++===7?.999:0);
  const write=t.mock.method(localStorage,'setItem');
  const auto=createAutoSummon(p);
  assert.ok(auto.start());assert.equal(auto.step(),'compare');
  assert.equal(write.mock.calls.filter(c=>c.arguments[0]===saveKey).length,1);
  assert.equal(write.mock.calls.filter(c=>copies.includes(c.arguments[0])).length,1);
  assert.equal(p.stones,150);assert.equal(p.draws,10);
  assert.deepEqual(auto.run.drops.map(d=>d.action),['keep','keep','compare']);
  assert.equal(p.insight,1);assert.equal(p.activities.daily.counts.draw,3);
  assert.equal(p.summon.pending.id,4);
  assert.deepEqual(restore(),p);
  assert.ok(auto.decide('equip'));assert.equal(p.wear[0],4);
  assert.equal(auto.run.active,true);assert.equal(auto.step(),'end');
  assert.equal(auto.run.drops.length,1);
  assert.equal(p.draws,11);assert.equal(p.stones,50);
  assert.equal(auto.resume(),false);
});

test('same jade and weaker armor skip the comparison, stale saves keep the paid item once',t=>{
  const p=fresh();p.level=51;p.wear=[14,3,2,3];p.wear.forEach((id,s)=>p.bag[s][id]=1);
  const auto=createAutoSummon(p);
  const seq=[.25,.975,.2, .5,.975,0, .5,.975,0, .25,.975,.2];
  t.mock.method(Math,'random',()=>seq.shift());
  assert.ok(compareDraw(p,{slot:1,id:8}).difference<0);
  assert.ok(auto.start());
  assert.equal(auto.step(),'running');
  assert.equal(auto.run.drops[0].text,'은하갑');
  assert.equal(p.bag[1][8],1);
  p.summon.watch=2;p.summon.stat=2;
  assert.equal(auto.step(),'running');
  assert.equal(auto.run.drops[0].text,'비취환');
  p.summon.sell=false;
  const old=p.bag[2][2];
  assert.equal(auto.step(),'running');assert.equal(p.bag[2][2],old+1);
  assert.equal(p.summon.pending,null);
  p.summon.watch=1;
  assert.equal(auto.step(),'compare');assert.equal(p.summon.pending.id,8);
  assert.deepEqual(restore().summon.pending,p.summon.pending);
  p.summon.watch=-1;p.summon.stat=-1;
  for(const r of [{slot:1,id:8},{slot:2,id:2}]){
    p.summon.pending=r;save(p);
    const copy=restore(),n=p.bag[r.slot][r.id];
    assert.equal(copy.summon.pending,null);save(copy);
    assert.equal(restore().bag[r.slot][r.id],n+1);
  }
});

test('a rare Cheonghak jade with higher displayed power does not interrupt legendary gear',t=>{
  const p=fresh();
  Object.assign(p,{level:119,wear:[9,4,34,2],path:1,rank:5,training:[79,47,60,50,1,0]});
  p.forge[4]=1;p.wear.forEach((id,s)=>p.bag[s][id]=1);
  const drop={slot:2,id:20};
  assert.ok(compareDraw(p,drop).difference>0);
  const rolls=[.5,.96,.58];
  t.mock.method(Math,'random',()=>rolls.shift());
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  assert.equal(auto.step(),'running');
  assert.equal(auto.run.drops[0].text,'청학옥패');
  assert.equal(p.summon.pending,null);
  assert.equal(p.wear[2],34);
  assert.equal(p.bag[2][20],1);
  p.summon.pending=drop;save(p);
  const reloaded=restore();
  assert.equal(reloaded.summon.pending,null);
  assert.equal(reloaded.bag[2][20],2);
});

test('keeping or selling continues the original run only until its last draw',t=>{
  t.mock.method(Math,'random',()=>.4);
  const p=fresh();p.stones=300;p.summon.grade=0;
  const auto=createAutoSummon(p);
  assert.ok(auto.start());
  for(let n=1;n<=3;n++){
    assert.equal(auto.step(),'compare');
    assert.equal(auto.step(),undefined);
    assert.equal(auto.afterComparison,3-n);
    assert.ok(auto.decide(n===2?'sell':'keep'));
    assert.equal(auto.run.active,n<3);
    assert.equal(auto.run.sold,Number(n>=2));
    assert.equal(auto.run.kept,n-auto.run.sold);
    assert.equal(auto.run.count,n);
    assert.equal(p.stones,300-100*n);
    assert.equal(auto.decide('sell'),false);
  }
  assert.equal(auto.step(),undefined);
  assert.equal(p.draws,3);assert.equal(p.coins,520);assert.equal(p.bag[1][12],2);
});

test('manual, reloaded and explicitly stopped comparisons never resume a run',t=>{
  t.mock.method(Math,'random',()=>.4);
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
  t.mock.method(Math,'random',()=>.4);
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
  t.mock.method(Math,'random',()=>.4);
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
  t.mock.method(Math,'random',()=>.4);
  const p=fresh();p.draws=9;
  const auto=createAutoSummon(p);
  const old=structuredClone(p);
  const fail=t.mock.method(localStorage,'setItem',()=>{throw Error('quota')});
  assert.ok(auto.start());assert.equal(auto.step(),'error');assert.equal(auto.run.active,false);
  assert.deepEqual(p,old);
  fail.mock.restore();
  assert.ok(draw(p,1,'compare')[0].study);
  const pending=structuredClone(p);
  t.mock.method(localStorage,'setItem',()=>{throw Error('quota')});
  for(const command of ['equip','keep','sell']){
    assert.equal(resolveDraw(p,command),false);assert.deepEqual(p,pending);
  }
});

test('order summons stop inside a batch, preserve the comparison and leave the next ordinary run unlimited',t=>{
  const p=fresh();
  p.level=125;p.stones=50000;p.summon.batch=6;p.summon.grade=5;p.summon.fusion=false;
  // An upgrade at 3, and another exactly on the eighth and final order draw.
  let k=0;
  t.mock.method(Math,'random',()=>[7,22].includes(k++)?.8:0);
  const auto=createAutoSummon(p);
  for(const invalid of [0,-1,.5,NaN])assert.equal(auto.start(invalid),false);
  assert.ok(auto.start(8));
  assert.equal(auto.step(),'compare');
  assert.equal(auto.afterComparison,5);
  assert.ok(auto.decide('sell'));
  assert.ok(auto.run.active);
  assert.equal(auto.step(),'compare');
  assert.equal(auto.afterComparison,0);
  assert.ok(auto.decide('keep'));
  assert.equal(auto.resume(),false);
  assert.equal(p.draws,8);
  assert.equal(p.stones,49200);
  assert.ok(auto.start(3));
  assert.equal(auto.step(),'end');
  assert.equal(auto.run.count,3);
  assert.ok(auto.start());
  assert.equal(auto.remaining,489);
  for(let i=0;i<4;i++)assert.equal(auto.step(),'running');
  assert.equal(auto.run.count,24);
  assert.ok(auto.run.active);
});
