import test from 'node:test';
import assert from 'node:assert/strict';
import {trainingLimits,stats} from './battle-stats.js';
import {fresh,train,trainingAlerts,fee} from './progress.js';
import {mainJob,claim,resetPeriods} from './economy.js';
import {lossChoices} from './defeat.js';
import {activePairs} from './links.js';

function veteran(){
  const p=fresh();
  Object.assign(p,{round:2,step:69,rank:6,level:217,growthBreaks:3,coins:90000,ore:500,xp:0,
    growth:[40,40,40,36,30,30],training:[76,66,27,23,7,9],forgeBreaks:3,forge:[4,17,18,19,12,20]});
  resetPeriods(p);
  p.activities.journey={cursor:500,event:'stage',goal:170,stones:1000};
  return p;
}
const timeout={kind:'gate',reason:'시간 초과',boss:true};

test('Time loss shows an affordable useful attack drill and the right equipped weapon family',()=>{
  const p=veteran();
  p.bag[0][6]=1;p.wear[0]=6;p.forge[4]=2;
  p.options[3]=15;
  assert.equal(stats(p).crit,.85);
  assert.ok(p.coins<fee(p,0)&&p.coins>=fee(p,2));
  const snapshot=structuredClone(p);
  const choices=lossChoices(p,timeout);
  assert.equal(choices[0][0],'temper:4');
  assert.ok(choices.some(([key,name])=>key==='drill:2'&&name.includes('치명타 피해')));
  assert.deepEqual(p,snapshot);
  const hurt=lossChoices(p,{...timeout,reason:'체력 소진'});
  assert.ok(hurt.some(([key])=>key==='temper:1'));
  assert.ok(!hurt.some(([key])=>key==='drill:2'));
  p.ore=0;p.coins=0;
  assert.ok(!lossChoices(p,timeout).some(([key])=>/^(drill|temper):/.test(key)));
});

test('Failure advice uses the fixed loadout and can reach a useful accessory when the weapon caps',()=>{
  const p=veteran();
  p.bag[0][12]=1;p.forge[5]=1;p.presetGear=[[12,...p.wear.slice(1)]];
  assert.ok(lossChoices(p,timeout).some(([key])=>key==='temper:5'));
  p.forge[5]=22;p.forge[2]=10;p.forge[4]=0;
  assert.ok(lossChoices(p,timeout).some(([key])=>key==='temper:2'));
  assert.equal(p.wear[0],0);
});

test('The tower can offer a learned duel art even during the floor order, without touching pairs or changing orders',()=>{
  const p=veteran();p.round=1;p.step=99;p.activities.best.xp=18;
  p.activities.journey={cursor:390,event:'stage',goal:100,stones:1000};
  p.activities.practice={event:'xp',goal:19,towerFloor:19,practice:true,stones:500};
  p.owned.fill(15);p.decks[0]=[17,19,22,20,38,37,36,35];p.linkedArts=[[17,22],[],[]];
  const before=structuredClone(p);
  const report={...timeout,kind:'xp',tower:19};
  assert.equal(activePairs(p).length,2);
  assert.equal(lossChoices(p,report)[0][0],'duel:26:5');
  assert.deepEqual(p,before);
  assert.ok(!lossChoices(p,report,1).some(([key])=>key.startsWith('duel:')));
  p.autoArts[26]=false;
  assert.equal(lossChoices(p,report)[0][0],'duel:30:5');
  assert.ok(!lossChoices(p,{...report,reason:'체력 소진'}).some(([key])=>key.startsWith('duel:')));
});

test('A capped stat cannot charge gold, show a dot or strand an already assigned order',()=>{
  for(const i of [3,4]){
    const p=veteran();
    p.coins=1e8;p.growth[i]=50;p.training[i]=20;p.options[i]=10;
    p.activities.journey={event:'train',goal:21,slot:i,cursor:500,stones:500,gold:0,xp:0};
    assert.equal(trainingLimits(p)[i],20);
    assert.equal(trainingAlerts(p)[i],false);
    const before=p.coins;
    assert.equal(train(p,i),false);
    assert.equal(p.coins,before);
    const task=mainJob(p);
    assert.equal(task.goal,task.count);
    assert.match(task.name,/상한/);
    assert.ok(claim(p,'main',0));
    p.options[i]=0;p.growth[i]=25;
    assert.ok(train(p,i));
    assert.equal(p.training[i],21);
  }
});

test('A partial percentage point is still usable, and holding a button cannot spend past it',()=>{
  const p=veteran();p.growth[3]=40;p.options[3]=6.5;p.coins=1e8;
  assert.equal(trainingLimits(p)[3],24);
  assert.ok(train(p,3));
  assert.equal(stats(p).crit,.85);
  assert.equal(train(p,3),false);
});
