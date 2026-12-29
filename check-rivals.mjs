import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {rivals,rivalRun,settleRival} from './rivals.js';
import {castDuel} from './duel.js';
import {masterPose} from './duel-art.js';
import {cells} from './rival-cells.js';

test('Thirty illustrated opponents have distinct signature attacks that connect',()=>{
  assert.equal(new Set(rivals.map(r=>r.signature)).size,30);
  for(const r of rivals){
    assert.equal(cells[r.id].length,5);
    for(const art of r.arts){
      const g=new Battle({...fresh(),auto:false});
      g.begin(true,true,rivalRun(r.id),0);
      g.hero.x=350;g.hero.hp=g.status.max=1e8;g.boss.x=532;
      g.cooldown=Infinity;
      const a=castDuel(g,g.boss,art);
      g.boss.next=Infinity;
      assert.equal(a.rival,r.id);
      assert.ok(g.lane.hazards.every(h=>h.power>0&&Number.isFinite(h.impact+h.x+h.ex)));
      assert.deepEqual(a.beats,[...new Set(a.beats)].sort((x,y)=>x-y));
      assert.ok(a.beats.length>=(art.pattern?3:1));
      assert.equal(masterPose(a,a.impact).frame,3);
      while(g.time<a.until&&g.state==='fight')g.tick(1/90);
      assert.ok(g.hero.hp<1e8,r.name+' '+art.name);
    }
  }
});
test('Rival rewards require a successful save and cannot repeat or skip opponents',()=>{
  const p=fresh(),before=p.stones;
  assert.equal(settleRival(p,0,()=>true),false);
  p.step=60;
  assert.equal(settleRival(p,0,()=>false),false);
  assert.equal(p.stones,before);
  for(const r of rivals){
    assert.equal(settleRival(p,r.id+1,()=>true),false);
    assert.ok(settleRival(p,r.id,()=>true));
    assert.equal(settleRival(p,r.id,()=>true),false);
  }
  assert.equal(p.rivalWins,30);
  assert.equal(p.insight,20);
  assert.equal(p.stones-before,22500);
  assert.equal(p.step,60);
});
