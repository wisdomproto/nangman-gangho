import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,roll,save,restore,selectOptions,optionGrade,optionFee} from './progress.js';
import {Battle} from './combat.js';
import {rivalRun} from './rivals.js';

function setup(path){
  const p=fresh();p.path=path;p.auto=false;p.career.levels.fill(9);
  const g=new Battle(p);
  g.begin(true,true,rivalRun(0),0);
  g.hero.x=350;g.boss.x=435;g.boss.hp=g.boss.max=1e9;g.boss.next=Infinity;
  g.boss.speed=0;g.status.crit=0;
  const seen=[],original=g.visual.bind(g);
  g.visual=(...args)=>{const f=original(...args);seen.push(f);return f};
  return {g,fx:type=>seen.filter(f=>f.type===type),step:seconds=>{for(let i=0;i<seconds*90;i++)g.tick(1/90)}};
}
test('Sword sends two passing blades and two returns through a line only once per sweep',()=>{
  const {g,step,fx}=setup(1);
  const enemy=g.spawn({x:620,y:g.hero.y},0,false);
  enemy.speed=0;enemy.next=Infinity;enemy.hp=enemy.max=1e7;
  const damage=g.damage.bind(g);let hits=0;
  g.damage=(e,n,id,i)=>{if(i?.discipline&&e===enemy)hits++;return damage(e,n,id,i)};
  g.cast(12,g.boss);step(1.25);
  assert.equal(fx('pathBlade').length,4);assert.equal(hits,4);
});
test('Unarmed combo does not proc itself, and switching classes cancels queued blows',()=>{
  const {g,step,fx}=setup(2);
  const combo=()=>{for(let i=0;i<3;i++)g.damage(g.boss,1,-1)};
  combo();step(1);assert.equal(fx('pathFist').length,4);
  assert.equal(fx('pathFist').filter(f=>f.last).length,1);
  combo();g.p.path=1;g.refresh();step(1);assert.equal(fx('pathFist').length,4);
});
test('Daoist echoes the real art once without restarting the cooldown or looping echoes',()=>{
  const {g,step,fx}=setup(3);
  g.cast(12,g.boss);step(.8);g.cast(13,g.boss);const ready=g.cds[13];step(3.3);
  assert.equal(fx('name').length,3);assert.equal(fx('name')[2].action.id,13);
  assert.equal(g.cds[13],ready);assert.equal(g.style.count,0);
  assert.deepEqual(fx('pathRune').map(f=>f.element),['ice','fire','violet','ice','fire','violet']);
});
test('Daoist keeps the last position if a sword strike lost its target before the echo',()=>{
  const {g,step,fx}=setup(3);
  g.style.count=g.style.period-1;
  const foe=g.spawn({x:437,y:g.hero.y},0,false);
  const action=g.stance(0,foe,0,.12,.19);
  foe.hp=0;g.boss.x=790;
  assert.equal(g.aimSword(action),undefined);
  step(.24);
  assert.equal(fx('pathRune')[0].x,437);
});
test('Each thousand equally spaced draws yields one S at option Lv.1 and two at Lv.2',t=>{
  let ticket=0;
  t.mock.method(Math,'random',()=>(ticket+.5)/1000);
  for(const rank of [1,2]){
    ticket=0;
    const p=fresh();
    p.rank=rank;p.coins=120000;p.locks=[false,true,true,true,true];
    let hits=0;
    for(ticket=0;ticket<1000;ticket++){
      assert.ok(roll(p));
      if(optionGrade(p,0)==='S')hits++;
    }
    assert.equal(hits,rank===1?1:2);
    assert.equal(p.coins,0);
  }
});
test('Locked options retain value, table and grade through rolls, presets and reload',()=>{
  const db=new Map();globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
  let p=fresh();p.rank=3;p.options=[8,2,10,2,2];p.locks=[true,false,true,false,false];
  const a=optionGrade(p,0),b=optionGrade(p,2);
  assert.equal(optionFee(p),80);assert.ok(roll(p));assert.equal(p.coins,420);
  assert.ok(selectOptions(p,1));assert.ok(save(p));p=restore();assert.ok(selectOptions(p,0));
  assert.equal(p.options[0],8);assert.equal(p.options[2],10);
  assert.deepEqual(p.locks,[true,false,true,false,false]);
  assert.deepEqual(p.optionLevels,[1,2,1,2,2]);
  assert.equal(optionGrade(p,0),a);assert.equal(optionGrade(p,2),b);
  p.locks.fill(true);const coins=p.coins;assert.equal(roll(p),false);assert.equal(p.coins,coins);
});
