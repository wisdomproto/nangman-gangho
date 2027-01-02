import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh,restore,save,resetProgress,fusionPlan} from './progress.js';
import {techniques,books,gearGrade} from './codex.js';
import {pairs} from './links.js';
import {equipment} from './battle-stats.js';
import {discover,prizeFor} from './debuts.js';

function setup(id,q){
  const p=fresh();p.level=200;p.auto=false;p.owned.fill(10);
  p.decks[0]=[id,q?.partner??null,...Array(6).fill(null)];
  if(q)p.linkedArts[0]=[id];
  const g=new Battle(p,undefined,undefined,false,null,{live:true});
  g.hero.guard=Infinity;g.cooldown=Infinity;g.mobs=[];
  const target=g.spawn({x:g.hero.x+87,y:g.hero.y+8},0,false,10);
  target.hp=target.max=1e8;target.speed=0;
  const shown=[];
  g.onRelease=act=>{const data=discover(g,act);if(data)shown.push(data)};
  return {g,p,target,shown,advance(){for(let i=0;i<120;i++)g.tick(1/120)}};
}

test('Actual releases cover every manual once, even for volleys and multiple strikes',()=>{
  for(const [id,book] of books.entries()){
    const {g,shown,target,advance}=setup(id);
    g.cast(id,target);advance();
    assert.equal(shown.length,1,book.name);
    assert.equal(shown[0].name,book.name);
    assert.equal(shown[0].glyph,techniques[id].glyph);
    g.cds.fill(0);g.cast(id,target);advance();
    assert.equal(shown.length,1,book.name);
  }
});

test('Both slots of each link have one shared debut, separate from the base art',()=>{
  for(const q of pairs){
    const {g,p,shown,target,advance}=setup(q.id,q);
    g.cast(q.partner,target);advance();
    g.cds.fill(0);g.cast(q.id,target);advance();
    assert.deepEqual(shown,[{name:q.name,combo:true,glyph:null}],q.name);
    assert.deepEqual(p.debuts,{['link:'+q.id]:true});
    g.setLinks([]);
    g.cds.fill(0);g.cast(q.id,target);advance();
    assert.equal(shown.length,2,q.name);
  }
});

test('Cancelled windup, practice, basic attack and simulated battles consume nothing',()=>{
  const {g,p,shown,target,advance}=setup(4);
  g.cast(4,target);
  assert.deepEqual(p.debuts,{});
  g.hero.state.cancelled=true;advance();
  g.cast(-1,target);advance();
  g.preview=true;g.cast(4,target);advance();
  assert.ok(!discover(new Battle(p),{id:4}));
  assert.deepEqual(p.debuts,{});
  assert.equal(shown.length,0);
});

test('First release survives reload, older saves and reset work independently',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let data='{}';
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>data,setItem:(_,raw)=>{data=raw}}});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage});
  for(const raw of ['{}','{"debuts":null}','{"debuts":[]}']){
    // Exercise the migration on a real pre-backup save, not a missing profile.
    const {debuts,...old}=fresh();
    data=JSON.stringify({...old,...JSON.parse(raw)});assert.deepEqual(restore().debuts,{});
  }
  const {g,p,target,advance}=setup(4);
  g.cast(4,target);advance();assert.ok(save(p));
  const restored=restore();
  assert.ok(!discover({...g,p:restored},{id:4}));
  assert.ok(resetProgress(restored));
  assert.deepEqual(restore().debuts,{});
});

test('Only actual legendary and mythic items in all equipment families qualify',()=>{
  for(const [slot,items] of equipment.entries())for(const [id,name] of items.entries()){
    const r={slot,id};
    for(const action of ['sell','compare'])assert.equal(prizeFor([{...r,action}]),undefined);
    for(const action of ['keep','equip',undefined]){
      const got=prizeFor([{...r,action}]);
      if(gearGrade(id)<4)assert.equal(got,undefined);
      else{
        assert.equal(got.name,name);
        assert.equal(got.mythic,gearGrade(id)===5);
      }
    }
  }
  assert.equal(prizeFor([{kind:'ore',qty:10},{kind:'talisman',id:4,slot:0}]),undefined);
  assert.equal(prizeFor([{kind:'gear',id:4,slot:0}]).name,'의천검');
});

test('Fusion celebrates net results, prioritizes mythic and counts the whole batch once',()=>{
  const p=fresh();p.level=200;
  p.bag[0][3]=9;p.bag[1][3]=6;
  const reward=prizeFor(fusionPlan(p).list);
  assert.equal(reward.name,'천룡검');
  assert.equal(reward.extra,'외 전설 이상 장비 2개');
});
