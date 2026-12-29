import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,stats,save,tier} from './progress.js';
import {artForm,chooseForm,hasPath} from './awakening.js';
import {compareForms,planMatches,trainingMatch,duration,hz} from './training.js';
import {activePairs} from './links.js';

function build(id,owned=15){
  const p=fresh();
  p.step=99;p.level=200;p.owned[id]=owned;
  p.decks=p.decks.map(()=>[id,...Array(7).fill(null)]);
  return p;
}
test('Forms unlock at martial level five, are preset-local and leave the automatic bonus intact',()=>{
  const p=build(4,14);
  assert.equal(chooseForm(p,4,'focus'),false);
  p.owned.fill(15);
  assert.deepEqual(p.owned.map((_,i)=>i).filter(i=>hasPath(p,i)),[4,48,50]);
  assert.ok(!chooseForm(p,26,'sweep'));
  assert.ok(!chooseForm(p,4,'other'));
  assert.equal(planMatches(p).length,2);
  const before=structuredClone(p);
  assert.ok(chooseForm(p,4,'focus'));
  p.preset=1;
  assert.equal(artForm(p,4),'base');
  assert.ok(chooseForm(p,4,'sweep'));
  assert.equal(artForm({...p,preset:0},4),'focus');
  assert.equal(artForm({...p,preset:2},4),'base');
  assert.equal(planMatches(p).length,6);
  assert.equal(stats(p).points[4],6);
  chooseForm(p,4,'base');p.preset=0;
  chooseForm(p,4,'base');
  assert.deepEqual(p,before);
});

test('Existing saves start in base form. Bad or locked choices are discarded on restore',()=>{
  const p=build(4);
  let value;
  globalThis.localStorage={getItem:()=>value,setItem:(_,v)=>value=v};
  try{
    delete p.artForms;
    save(p);
    assert.deepEqual(restore().artForms,[{},{},{}]);
    p.artForms=[{4:'focus',48:'sweep',99:'sweep'},null,{4:'???'}];
    save(p);
    const clean=restore();
    assert.deepEqual(clean.artForms,[{4:'focus'},{},{}]);
    assert.equal(artForm(clean,4),'focus');
  }finally{delete globalThis.localStorage}
});

test('Comparing a learned copy under level five changes only the preview and keeps the other connections',()=>{
  const p=build(4,1);
  p.owned[40]=15;p.owned[48]=15;
  p.decks[2]=[4,40,48,null,null,null,null,null];
  p.linkedArts[2]=[40];
  p.autoArts[4]=false;
  const before=structuredClone(p),q=compareForms(p,2,4);
  assert.equal(q.study.preview,true);
  assert.equal(tier(q,4),5);
  assert.equal(q.autoArts[4],true);
  assert.equal(compareForms(p,0,50),null);
  assert.equal(compareForms(p,0,48),null);
  assert.equal(planMatches(q).length,6);
  for(let i=0;i<3;i++){
    const m=trainingMatch(q,i,'boss');
    assert.equal(m.game.status.points[4],i===0?5:6);
    assert.deepEqual(activePairs(m.game.p).map(a=>a.id),[40]);
    assert.deepEqual(m.game.p.decks[i],p.decks[2]);
    m.step(180);
  }
  assert.deepEqual(p,before);
});

for(const id of [4,48,50])test('Form '+id+' specializes in a boss or a crowd and replays deterministically',()=>{
  const p=build(id);
  const q=compareForms(p,0,id);
  for(const mode of ['boss','pack']){
    const results=q.decks.map((_,i)=>trainingMatch(q,i,mode).step(duration*hz));
    const [base,focus,sweep]=results.map(r=>r.rows['art:'+id].damage);
    assert.ok(base>0);
    assert.ok(mode==='boss'?focus>sweep:sweep>focus,[mode,base,focus,sweep].join(' '));
    const best=mode==='boss'?1:2;
    const m=trainingMatch(q,best,mode);
    while(!m.finished)m.step(23);
    assert.deepEqual(m.report,results[best]);
  }
});

test('A cast locks the chosen form, prioritizes the boss, and never doubles the opening dragon hit',()=>{
  for(const [id,cap] of [[4,9],[48,48],[50,8]]){
    for(const form of ['focus','sweep']){
      const p=build(id);
      chooseForm(p,id,form);
      const m=trainingMatch(p,0,'pack'),g=m.game;
      const boss=g.mobs[2];boss.boss=true;g.boss=boss;
      for(const e of g.mobs){e.hp=e.max=1e11;e.speed=0}
      const hits=new Map(),damage=g.damage.bind(g);
      g.damage=(e,n,type,impact)=>{
        if(type===id&&!impact?.periodic){
          const events=hits.get(e)??[];
          events.push(impact);hits.set(e,events);
        }
        damage(e,n,type,impact);
      };
      g.p.auto=false;g.cast(id,g.mobs[0]);g.cooldown=Infinity;
      chooseForm(g.p,id,'base');
      m.step(hz*5);
      assert.ok(hits.size);
      for(const list of hits.values()){
        assert.ok(list.length<=cap);
        if(id===4)assert.ok(list.filter(v=>!v.wing&&!v.pass).length<=1);
      }
      if(form!=='focus')continue;
      const events=hits.get(boss);
      assert.ok(events?.length);
      if(id===4)assert.equal(events.length,9);
      if(id===48)assert.equal(events.filter(e=>e.aimedAt===boss).length,48);
      if(id===50)assert.equal(events.filter(e=>e.sealBurst).length,1);
    }
  }
});
