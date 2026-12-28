import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,levelUp,levelXP,save,restore,syllabus} from './progress.js';
import {createGifts} from './gift-ui.js';
import {lessonGear} from './codex.js';

const db=new Map();
globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
test('Level 6 grants the eligible lesson immediately without occupying a slot or spending a page',()=>{
  const p=fresh(),learned=[],before=structuredClone(p.decks);
  p.level=5;p.step=3;p.xp=levelXP(p);p.pages[18]=2;
  assert.ok(levelUp(p,learned));
  assert.deepEqual(learned,[18]);assert.equal(p.owned[18],1);
  assert.equal(p.pages[18],2);assert.equal(p.owned[14],0);
  assert.deepEqual(p.decks,before);assert.ok(save(p));assert.equal(restore().owned[18],1);
  assert.ok(!levelUp(p));assert.equal(p.owned[18],1);
});
test('Missing stage requirements and already learned arts prevent auto-spending',()=>{
  const p=fresh();p.level=5;p.xp=levelXP(p);assert.ok(levelUp(p));assert.equal(p.owned[18],0);
  for(const owned of [0,1]){
    const q=fresh(),id=lessonGear.findIndex(n=>n!==undefined);
    const [,lv,slot,,step,prior]=syllabus[id],item=lessonGear[id];
    q.level=lv-1;q.xp=levelXP(q);q.step=step;q.owned[prior]=1;q.owned[id]=owned;
    q.bag[slot][item]=1;q.pages[id]=1;
    assert.ok(levelUp(q));assert.equal(q.owned[id],1);
    assert.equal(q.bag[slot][item],owned);assert.equal(q.pages[id],owned);
  }
});
test('Attendance remains visible after claim and requires explicit navigation',()=>{
  const p=fresh(),views=[];
  const ui=createGifts({p,view:{querySelector:k=>['#battle','#system'].includes(k)?{}:null},show:(mode,title,html)=>views.push({title,html}),refresh(){},sound(){}});
  ui.home();ui.command('gift:open:weekly');const before=p.coins;
  ui.command('gift:claim');ui.command('gift:claim');
  assert.equal(p.coins,before+500);
  assert.equal(views.at(-1).title,views[1].title);
  assert.match(views.at(-1).html,/giftDays.*justPaid/s);
  assert.match(views.at(-1).html,/수령 완료.*금화/s);
  ui.dismiss();assert.equal(views.at(-1).title,'강호 선물');
});
