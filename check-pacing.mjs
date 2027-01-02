import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {nextHuntRaise} from './codex.js';
import {claim,complete,mainJob,record,readyXPQuest,migrateOrders} from './economy.js';
import {firstStep,guideCopy} from './activities.js';
import {fresh,gain,huntLevel,nextHuntGate,huntRoom,levelUp,levelXP,huntLimit,huntTarget,nextHuntTarget,canCollect,accrueHunt,collectHunt,
  save,restore,slotLevels,openSlots,deck,assigned,activeDeck,put,stats,reward,requirements,learn} from './progress.js';

let saved;
globalThis.localStorage={setItem:(_,data)=>{saved=data},getItem:()=>saved};
const now=Date.now();
const spend=p=>{while(levelUp(p)){}};

test('each chapter requires field kills, with no time gate or change to the drop rate',()=>{
  const targets=[150,300,450,540,600,690,780,900,1200,1500];
  for(const [chapter,goal] of targets.entries()){
    const p=fresh();p.step=chapter*10;
    assert.equal(huntTarget(p),goal);
    for(let i=0;i<goal-1;i++)gain(p,false,true,now);
    gain(p,true,false,now);
    assert.equal(collectHunt(p,now),null);
    assert.equal(p.huntLoot.kills,goal-1);
    gain(p,false,true,now);
    assert.ok(canCollect(p.huntLoot));
    gain(p,false,true,now);
    const drop=collectHunt(p,now);
    assert.equal(drop.coins,2*(goal+1)+30*Math.floor((goal+1)/30));
    assert.equal(drop.ore,Math.floor((goal+1)/30));
    assert.equal(collectHunt(p,now),null);
  }
});

test('a partial or ready chest keeps its goal until claimed, including across saves',()=>{
  const p=fresh();p.step=9;
  for(let i=0;i<149;i++)gain(p,false,true,now);
  p.step=10;save(p);
  const q=restore();
  assert.equal(huntTarget(q),150);assert.equal(nextHuntTarget(q),300);
  assert.equal(collectHunt(q,now),null);
  gain(q,false,true,now);
  q.step=20;
  assert.ok(canCollect(q.huntLoot));
  assert.equal(collectHunt(q,now).coins,450);
  assert.equal(huntTarget(q),450);
  accrueHunt(q,now+huntLimit);
  q.step=30;
  assert.equal(huntTarget(q),540);
  assert.equal(collectHunt(q,now+huntLimit),null);
  gain(q,false,true,now+huntLimit);save(q);
  const r=restore();r.step=90;
  assert.equal(huntTarget(r),540);
  assert.equal(nextHuntTarget(r),1500);
});

test('a legacy chest can finish at 150 once and repeat campaigns keep the final target',()=>{
  for(const count of [0,149,150,243]){
    const p=fresh();p.step=98;
    for(let i=0;i<count;i++)gain(p,false,true,now);
    delete p.huntLoot.target;
    save(p);
    const q=restore();
    assert.equal(huntTarget(q),count?150:1500);
    assert.equal(canCollect(q.huntLoot),count>=150);
    if(count===149)gain(q,false,true,now);
    if(count)assert.ok(collectHunt(q,now));
    assert.equal(huntTarget(q),1500);
    q.round=2;q.step=0;
    assert.equal(huntTarget(q),1500);
    for(let i=0;i<150;i++)gain(q,false,true,now);
    assert.equal(collectHunt(q,now),null);
  }
});

test('stored kills, time bonuses and repeated gate attempts share the stage allowance',()=>{
  for(const [step,cap,drop] of [[0,3,2],[10,9,2],[20,16,3],[50,50,9],[63,73,12],[70,88,15],[80,113,19],[90,144,24]]){
    const p=fresh();p.step=step;p.level=cap-1;
    assert.equal(huntLevel(p),cap);
    p.xp=levelXP(p)-drop-3;
    assert.equal(gain(p,false,true,now),drop);
    assert.equal(gain(p,true,false,now),3);
    for(let n=0;n<Math.max(300,huntTarget(p));n++)assert.equal(gain(p,false,true,now),0);
    assert.equal(huntRoom(p),0);assert.equal(p.xpRemainder,0);
    assert.equal(accrueHunt(p,now+huntLimit).xp,0);
    const chest=collectHunt(p,now+huntLimit);
    assert.ok(chest.coins&&chest.ore);assert.equal(chest.xp,0);
    const next=restore();spend(next);
    assert.equal(next.level,cap);assert.equal(next.xp,0);
    assert.equal(gain(next,false,true,now+huntLimit),0);
    next.step+=3;assert.ok(gain(next,false,true,now+huntLimit)>0);
  }
});
test('2-1 cannot bank a path to level 49, and earned rewards remain usable',()=>{
  const p=fresh();p.step=10;
  const room=huntRoom(p);
  for(let i=0;i<5000;i++)gain(p,false,true,now);
  assert.equal(p.xp,room);assert.equal(p.level,1);
  spend(p);assert.equal(p.level,9);assert.equal(p.xp,0);
  assert.ok(claim(p,'daily',0,now).xp);assert.ok(complete(p,'xp',1,false,now));
  assert.ok(complete(p,'xp',2,false,now));
  spend(p);assert.ok(p.level>9);
  p.level=49;p.xp=100;save(p);
  const old=restore();assert.equal(gain(old,false,true,now),0);
  assert.equal(old.level,49);assert.equal(old.xp,100);
});
test('offline experience cannot be repeatedly collected past the cap',()=>{
  const p=fresh();accrueHunt(p,now);
  Object.assign(p.activities,{index:2,lesson:0});
  const job=mainJob(p);
  const room=huntRoom(p);
  assert.equal(accrueHunt(p,now+huntLimit).xp,room);
  assert.equal(firstStep(p,job),'');
  for(let n=0;n<huntTarget(p);n++)assert.equal(gain(p,false,true,now+huntLimit),0);
  assert.equal(firstStep(p,job),'#huntChest');
  assert.equal(firstStep(p,job,'hunt'),'#takeHunt');
  assert.match(guideCopy(p,job,'takeHunt')[0],/경험치/);
  assert.equal(collectHunt(p,now+huntLimit).xp,room);
  assert.equal(firstStep(p,job,'character'),'[data-menu="levelUp"]');
  assert.equal(accrueHunt(p,now+2*huntLimit).xp,0);
  spend(p);assert.equal(p.level,3);assert.equal(p.xp,0);
});
test('hunting limits never decrease and the named gate is the next actual increase',()=>{
  const p=fresh();
  let last=0;
  for(p.round=1;p.round<=3;p.round++){
    for(p.step=0;p.step<100;p.step++){
      const limit=huntLevel(p);
      assert.ok(limit>=last);
      const next=[1,2,3].find(delta=>huntLevel({...p,step:p.step+delta})>limit);
      assert.ok(next);
      const gate=(p.step+next-1)%100;
      assert.equal(nextHuntGate(p),Math.floor(gate/10)+1+'-'+(gate%10+1));
      assert.deepEqual(nextHuntRaise(p),{
        gate:nextHuntGate(p),remaining:next,level:huntLevel({...p,step:p.step+next})
      });
      last=limit;
    }
    p.step=99;p.won=true;
    assert.ok(huntLevel(p)>last);
    assert.equal(huntLevel(p),huntLevel({...p,won:false,step:0,round:p.round+1}));
    p.won=false;
  }
});
test('old saves keep unlocked positions, banked levels and progress, including the unclaimed portion',()=>{
  const p=fresh();
  delete p.xpCurve;
  p.level=40;p.step=50;
  p.owned.fill(1);p.decks[2]=[12,13,14,15,16,17,18,5];p.preset=2;
  p.xp=142+72;p.huntLoot.xp=72;
  save(p);const x=restore();
  assert.equal(x.xpCurve,3);assert.equal(x.level,40);
  assert.equal(openSlots(x),8);assert.deepEqual(activeDeck(x),p.decks[2]);
  assert.equal(x.xp,levelXP(x)+Math.floor(levelXP({level:41})/2));
  assert.equal(x.xp+x.huntLoot.xp,levelXP(x)+levelXP({level:41}));
  save(x);assert.deepEqual(restore(),x);
  assert.ok(levelUp(x));assert.ok(!levelUp(x));
  assert.equal(openSlots({...fresh(),level:40}),6);
  for(const level of [8,9,12]){
    const y=fresh();delete y.xpCurve;
    y.level=level;y.step=10;
    y.activities.journey={cursor:41,event:'level',goal:13,stones:500,gold:0,xp:0};
    save(y);
    const order=mainJob(restore());
    assert.equal(order.event,level<9?'level':'stage');
    assert.equal(order.goal,level<9?9:11);
  }
});
test('the Lv.16–19 ramp preserves earned levels, partial XP and unclaimed XP exactly once',()=>{
  const p=fresh();
  Object.assign(p,{step:23,level:16,xpCurve:2,xp:4200+2450,gifts:{away:{xp:6950+7200+90}}});
  p.huntLoot.xp=2450;
  save(p);
  const x=restore();
  assert.equal(x.xpCurve,3);
  assert.equal(x.xp,levelXP(x)+3400);
  assert.equal(x.huntLoot.xp,3400);
  assert.equal(x.gifts.away.xp,7850+8300+90);
  assert.equal(x.legacySlots,undefined);
  save(x);assert.deepEqual(restore(),x);
  assert.ok(levelUp(x));assert.ok(!levelUp(x));
  const y=fresh();
  Object.assign(y,{level:20,xpCurve:2,xp:12551});
  save(y);assert.equal(restore().xp,12551);
});
test('the third chapter leads up to the first guard one level per gate and never above the hunt cap',()=>{
  for(const [step,goal] of [[21,17],[22,18],[23,19]]){
    const p=fresh();
    Object.assign(p,{step,level:goal-1,xp:levelXP({level:goal-1})});
    p.activities.journey={event:'stage',goal:step+1,cursor:82,stones:1000,gold:480,xp:0};
    migrateOrders(p);
    const order=mainJob(p);
    assert.equal(order.event,'level');
    assert.equal(order.goal,goal);
    assert.equal(order.goal,huntLevel(p));
    assert.ok(levelUp(p));
    assert.equal(claim(p,'main',0).event,'level');
    assert.equal(p.activities.journey.goal,step+1);
  }
});
test('live hunting guidance hands off to missions, loot and a manual level without paying for hints',()=>{
  const p=fresh();
  Object.assign(p,{level:18,step:23,xp:5500,auto:false});
  const a=p.activities;
  a.journey={event:'level',goal:19,cursor:82,stones:500,gold:0,xp:0};
  const raw={...a.journey},before=p.stones;
  const task=mainJob(p);
  assert.ok(task.fieldStudy);
  assert.equal(task.count,p.xp);
  assert.equal(task.goal,levelXP(p));
  assert.equal(firstStep(p,task,'','','0',{requested:true}),'#auto');
  assert.equal(claim(p,'main',0),false);
  record(p,'kill',100);
  assert.equal(readyXPQuest(p),'daily');
  assert.equal(mainJob(p).event,'level');
  assert.ok(claim(p,'daily',0));
  assert.ok(mainJob(p).fieldStudy);
  Object.assign(p.huntLoot,{target:450,kills:447,xp:levelXP(p)-p.xp});
  assert.equal(mainJob(p).count,447);
  assert.equal(mainJob(p).goal,450);
  assert.equal(claim(p,'main',0),false);
  p.huntLoot.kills=450;
  assert.equal(mainJob(p).event,'level');
  assert.equal(firstStep(p,mainJob(p),'','','0',{requested:true}),'#huntChest');
  assert.deepEqual(a.journey,raw);
  assert.ok(collectHunt(p));
  assert.equal(p.level,18);
  assert.ok(levelUp(p));
  const paid=p.stones;
  assert.ok(paid>before);
  assert.equal(claim(p,'main',0).stones,500);
  assert.equal(p.stones,paid+500);
});
test('all presets enforce the same level gates for manual placement',()=>{
  const p=fresh();p.owned.fill(1);
  assert.deepEqual(slotLevels,[1,1,3,6,15,30,60,90]);
  for(const preset of p.decks.keys()){
    p.preset=preset;
    for(let i=2;i<8;i++){
      p.level=slotLevels[i]-1;
      assert.equal(openSlots(p),i);assert.equal(put(p,i,i),false);
      p.xp=levelXP(p);assert.ok(levelUp(p));
      assert.equal(openSlots(p),i+1);
      assert.ok(put(p,i,i));assert.ok(assigned(p,i));
    }
  }
  const starter=fresh();starter.step=1;reward(starter);
  starter.step++;
  assert.equal(starter.owned[14],0);
  assert.ok(learn(starter,14));assert.ok(!assigned(starter,14));
  assert.equal(deck(starter)[2],null);
});
test('entry gates only unlock lessons and learning preserves every preset across reloads',()=>{
  const p=fresh(),initial=structuredClone(p.decks);
  assert.equal(p.owned.filter(Boolean).length,2);
  for(const [stage,id] of [[2,14],[5,15],[10,16],[15,17]]){
    p.step=stage-1;
    assert.equal(learn(p,id),false);
    const loot=reward(p);
    p.step++;
    assert.ok(!loot.some(item=>item.kind==='art'||item.kind==='page'));
    assert.ok(requirements(p,id).ready);
    p.xp=levelXP(p);assert.ok(levelUp(p));
    save(p);
    const again=restore();
    assert.equal(again.owned.filter(Boolean).length,2);
    assert.deepEqual(again.decks,initial);
    assert.ok(requirements(again,id).ready);
  }
  delete p.school;
  save(p);
  const legacy=restore();
  assert.deepEqual(legacy.owned,p.owned);
  assert.deepEqual(legacy.decks,initial);
  assert.ok(legacy.pages[18]);
  p.level=40;
  const before=[p.coins,p.insight,...p.pages];
  for(const id of [17,14,16,15])assert.ok(learn(p,id));
  assert.deepEqual([p.coins,p.insight,...p.pages],before);
  assert.deepEqual(p.decks,initial);
  save(p);
  assert.deepEqual(restore().owned,p.owned);
  assert.deepEqual(restore().decks,initial);
  assert.ok(put(p,17,2));
  assert.deepEqual(deck(p),[12,13,17,null,null,null,null,null]);
});
test('locked positions in old presets grant no active or support effects until unlocked',()=>{
  const p=fresh();p.owned.fill(1);p.decks[0]=[12,13,14,15,16,17,18,5];
  save(p);
  const x=restore();assert.deepEqual(deck(x),deck(p));
  assert.deepEqual(activeDeck(x),[12,13]);assert.equal(stats(x).points[5],0);
  const g=new Battle(x);
  g.request(14);assert.equal(g.pending,-1);
  for(let n=0;n<1200;n++)g.tick(1/120);
  assert.equal(g.cds[14],0);assert.equal(g.cds[5],0);
  x.level=slotLevels[7];assert.equal(stats(x).points[5],2);assert.ok(assigned(x,14));
  assert.deepEqual(deck(x),deck(p));
});
test('Support benefits follow the active preset and not the auto-cast switch',()=>{
  const p=fresh();p.level=slotLevels[6];
  const ids=[5,6,7,8,9];
  for(const id of ids){p.owned[id]=3;p.autoArts[id]=false}
  const base=stats(p);
  assert.deepEqual(base.points.slice(5,10),[0,0,0,0,0]);
  p.decks[1]=[12,13,...ids,null];p.preset=1;
  const equipped=stats(p);
  assert.deepEqual(equipped.points.slice(5,10),[3,3,3,3,3]);
  assert.equal(equipped.heal,6);
  assert.ok(equipped.resist<base.resist&&equipped.cooldown<base.cooldown);
  assert.ok(equipped.speed>base.speed&&equipped.dash<base.dash);
  p.preset=0;
  assert.deepEqual(stats(p),base);
});
