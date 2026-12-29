import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,accrueHunt,collectHunt,huntRoom,gain,huntLimit} from './progress.js';
import {giftState,returnToField,readyGifts,giftPage,startBounty,takeGifts} from './gifts.js';
import {createGifts} from './gift-ui.js';
const day=86400000,t=Date.parse('2026-12-01T00:01:00+09:00');
let data;
globalThis.localStorage={setItem(k,v){data=v},getItem(){return data}};
test('field and list flag claimable gifts immediately and a claim plays its own cue',ctx=>{
  ctx.mock.method(Date,'now',()=>t);
  const p=fresh(),label={},sounds=[];
  const badge={dataset:{},setAttribute(){},querySelector:()=>label,
    classList:{toggle(key,on){badge[key]=on}}};
  const nodes={'#gifts':badge,'#system':{},'#battle':{}};
  let html='';
  const ui=createGifts({p,view:{querySelector:key=>nodes[key]},
    show:(mode,title,body)=>{html=body},sound:key=>sounds.push(key),refresh:()=>ui.tick()});
  for(const key of readyGifts(p,t))takeGifts(p,key,t);
  ui.tick();assert.equal(badge.notify,false);
  p.kills=30;ui.tick();assert.equal(badge.notify,true);
  assert.equal(badge.dataset.ready,'1');
  ui.home();assert.match(html,/gift:open:tasks" class="available notify"/);
  ui.command('gift:open:tasks');ui.command('gift:claim');ui.dismiss();
  assert.deepEqual(sounds,['gift']);assert.equal(badge.notify,false);
});
test('rookie and weekly claims update the banner and the claimed day without a second receipt or scrolling',ctx=>{
  ctx.mock.method(Date,'now',()=>t);
  const p=fresh(),content={scrollTop:0,scrollHeight:900};
  Object.assign(giftState(p,t),{rookie:1,weekly:6});
  const nodes={'#battle':{},'#system':{},'#content':content};
  let html='';
  const ui=createGifts({p,view:{querySelector:key=>nodes[key]},
    show:(_,title,body)=>{html=body},refresh(){},sound(){}});
  ui.welcome(()=>{});
  for(const [day,kind,amount] of [[2,'강화석',30],[7,'소환석',1500]]){
    assert.match(html,/gift:claim/);
    ui.command('gift:claim');
    assert.ok(html.includes(day+'일차 수령 완료'));
    assert.ok(html.includes(kind+' +'+amount.toLocaleString('ko-KR')));
    assert.match(html,/role="status".*수령 완료.*giftDays/s);
    assert.match(html,new RegExp('justPaid stamped">\\s*<span>'+day+'일차'));
    assert.doesNotMatch(html,/giftReveal|gift:claim/);
    assert.equal(content.scrollTop,0);
    assert.match(html,/다음 선물/);
    ui.command('gift:back');
  }
  ui.command('gift:claim');
  assert.match(html,/giftReveal receipt/);
});
test('first login, repeat visits, midnight, missed days and cycle rollover',()=>{
  const p=fresh();
  assert.deepEqual(readyGifts(p,t),['rookie','weekly','mail']);
  for(const key of readyGifts(p,t))assert.ok(takeGifts(p,key,t));
  assert.deepEqual(readyGifts(restore(),t),[]);
  assert.equal(takeGifts(p,'weekly',t+day-61000),null);
  assert.deepEqual(readyGifts(p,t+day-60000),['rookie','weekly']);
  for(let i=1;i<7;i++){
    for(const key of ['weekly','rookie']){
      const now=t+2*i*day;
      assert.equal(giftPage(p,key,now)[i].ready,true);
      assert.ok(takeGifts(p,key,now));
      assert.equal(takeGifts(p,key,now),null);
    }
  }
  assert.deepEqual(readyGifts(p,t+13*day),['weekly']);
  assert.equal(giftPage(p,'weekly',t+13*day)[0].ready,true);
});
test('return grants only new time rewards and protects hunting XP and kills',()=>{
  const p=fresh();accrueHunt(p,t);
  Object.assign(p.huntLoot,{kills:150,target:150,coins:125,ore:3});
  returnToField(p,t+2*day);
  assert.equal(p.gifts.ms,huntLimit);
  assert.equal(p.gifts.away.stones,360);
  returnToField(p,t+3*day);assert.equal(p.gifts.away.stones,360);
  assert.equal(p.huntLoot.coins,125);
  const room=huntRoom(p),before=p.coins;
  const loot=takeGifts(p,'away',t+2*day);
  assert.equal(huntRoom(p),room);assert.equal(takeGifts(p,'away',t+2*day),null);
  assert.equal(collectHunt(p,t+2*day).coins,125);
  assert.equal(p.coins,before+loot.coins+125);
  returnToField(p,t+4*day);assert.equal(p.gifts.away.stones,360);
});
test('bounty counts only in time, pays unlocked milestones once and resets at midnight',()=>{
  const p=fresh();
  assert.ok(startBounty(p,t));assert.equal(startBounty(p,t),false);
  for(let i=0;i<400;i++)gain(p,false,true,t+1000);
  for(let i=0;i<300;i++)gain(p,false,true,t+1800000);
  assert.deepEqual(takeGifts(p,'wanted',t+1800001,true),{stones:800});
  assert.equal(takeGifts(p,'wanted',t+1800002),null);
  assert.ok(startBounty(p,t+day));assert.equal(p.gifts.wanted.kills,0);
});
test('tasks stay gated by day and mail by stage, save errors do not consume a claim',ctx=>{
  const p=fresh();giftState(p,t);
  p.kills=2000;p.step=12;p.draws=100;
  assert.equal(giftPage(p,'tasks',t).filter(r=>r.ready).length,3);
  assert.equal(giftPage(p,'mail',t).filter(r=>r.ready).length,3);
  const before=structuredClone(p);
  const fail=ctx.mock.method(localStorage,'setItem',()=>{throw Error()});
  assert.equal(takeGifts(p,'mail',t),false);assert.deepEqual(p,before);
  fail.mock.restore();
  assert.deepEqual(takeGifts(p,'tasks',t+4*day),{coins:7500,ore:75,stones:8000,insight:3});
  assert.equal(takeGifts(p,'tasks',t+4*day),null);
});

test('day 4 shows the kill and milestone rewards separately, without leaving the page on claim',ctx=>{
  ctx.mock.method(Date,'now',()=>t);
  const p=fresh(),g=giftState(p,t-3*day);
  Object.assign(p,{kills:765,draws:0,step:1});
  g.paid=['task00','task02','task10','task20'];
  let html='',cues=0;
  const ui=createGifts({p,view:{querySelector:k=>['#battle','#system'].includes(k)?{}:null},
    show:(_,title,body)=>{html=body},refresh(){},sound(){cues++}});
  ui.command('gift:open:tasks');
  const {coins,stones}=p;
  assert.match(html,/4일차 과제 1개 · 누적 보상 1개/);
  assert.match(html,/모두 받기 · 2개/);
  assert.match(html,/gift:take:task30/);
  assert.match(html,/gift:take:bonus5/);
  assert.doesNotMatch(html,/gift:take:bonus10|gift:take:task31/);
  ui.command('gift:take:task30');
  assert.equal(p.coins,coins+2000);
  assert.equal(p.stones,stones);
  assert.match(html,/gift:tab:3" aria-pressed="true"/);
  assert.doesNotMatch(html,/gift:take:task30|모두 받기|giftReveal/);
  assert.match(html,/gift:take:bonus5/);
  ui.command('gift:take:task30');
  assert.equal(p.coins,coins+2000);
  ui.command('gift:take:bonus5');
  assert.equal(p.stones,stones+500);
  assert.equal(cues,2);
  assert.doesNotMatch(html,/gift:take:|gift:claim/);
  assert.match(html,/총 획득.*금화 2,000.*소환석 500/);
  assert.equal(takeGifts(restore(),'tasks',t),null);
});
test('a milestone can be taken first and claim-all pays only the remaining days and milestones',()=>{
  const p=fresh();giftState(p,t-4*day);
  Object.assign(p,{kills:1500,step:12,draws:100});
  assert.deepEqual(takeGifts(p,'tasks',t,false,'bonus15'),{stones:2000,insight:3});
  assert.deepEqual(takeGifts(p,'tasks',t,false,'task11'),{ore:10});
  assert.equal(giftPage(p,'tasks',t).filter(r=>r.ready).length,16);
  assert.deepEqual(takeGifts(p,'tasks',t),{coins:7500,ore:65,stones:6000});
  assert.equal(takeGifts(p,'tasks',t),null);
});
test('an unavailable task, unknown ID or failed save cannot pay or consume other ready rewards',ctx=>{
  const p=fresh();giftState(p,t);
  Object.assign(p,{kills:1500,step:1});
  const before=structuredClone(p);
  for(const id of ['task40','task01','bonus5','missing','']){
    assert.equal(takeGifts(p,'tasks',t,false,id),null);
  }
  ctx.mock.method(localStorage,'setItem',()=>{throw Error()});
  assert.equal(takeGifts(p,'tasks',t,false,'task00'),false);
  assert.deepEqual(p,before);
});
