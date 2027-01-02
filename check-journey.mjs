import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {activeDeck} from './codex.js';
import {fresh,restore,save} from './progress.js';
import {resetPeriods} from './economy.js';
import {experienceStep,journeyModes} from './chapter-unlocks.js';
import {battleReport,readHistory} from './tactics.js';
import {journeyMenu} from './journey-ui.js';
import {completed,evolutions,partnerOf,evolvedKey} from './journey-scrolls.js';
import {impactView,impactBeat} from './impact-camera.js';
import {changeJourney,journeyWeek,journeyOpen,choices,readJourney,mapFor,expedition,orePrize,scrolls,tripTotal,legendaryChoices} from './journey.js';

const ok=()=>true;
const act=(p,action,value)=>changeJourney(p,action,value,ok);
const index=(p,kind)=>mapFor(p.journey.week)[p.journey.run.step].findIndex(v=>v.kind===kind);
function player(art=0,mode=0){
  const p=fresh();
  p.step=50;p.round=2;p.level=49;
  assert.ok(act(p,'start',{art,mode}));
  return p;
}
function embark(p,kind='raid'){
  const i=index(p,kind);
  assert.ok(act(p,'enter',i));
  return expedition(p.journey,i);
}
test('A journey lesson credits a real encounter, even on defeat, but never an exit or failed save',()=>{
  for(const [mode,key] of journeyModes.entries()){
    const p=player(0,mode);
    for(const earlier of journeyModes.slice(0,mode))p.journey.times[journeyModes.indexOf(earlier)]=75000;
    const first=embark(p);
    assert.notEqual(experienceStep(p,key),'done');
    assert.ok(act(p,'settle',{trial:first,won:false,seconds:1,abandoned:true}).lost);
    assert.notEqual(experienceStep(p,key),'done');
    assert.ok(act(p,'start',{art:0,mode}));
    const loss={trial:embark(p),won:false,seconds:12};
    assert.equal(changeJourney(p,'settle',loss,()=>false),false);
    assert.notEqual(experienceStep(p,key),'done');
    assert.ok(act(p,'settle',loss).lost);
    assert.equal(experienceStep(p,key),'done');
    assert.equal(p.journey.times[mode],0);
  }
});
function victory(p,trial,life=.75){
  const event={trial,won:true,life,seconds:10.25};
  assert.equal(changeJourney(p,'settle',event,()=>false),false);
  assert.ok(p.journey.run.lock!=null);
  const result=act(p,'settle',event);
  assert.ok(result);
  assert.equal(act(p,'settle',event),false);
  return result;
}
function choose(p){
  const r=p.journey.run;
  assert.equal(new Set(r.offer).size,3);
  assert.ok(r.offer.every(n=>!r.picks.includes(n)));
  assert.equal(act(p,'pick',r.picks[0]),false);
  assert.ok(act(p,'pick',r.offer[0]));
}

function tripUI(p,commit=ok){
  let html;
  const ui=journeyMenu({p,save:commit,show:(_,title,body)=>{html=body},content:{querySelector:()=>null},
    say(){},sound(){},refresh(){},rewardCards:()=>''});
  return {...ui,get html(){return html}};
}
test('journey route counts five encounters across seven stops and returns to the same step from help',()=>{
  const p=player(),ui=tripUI(p);
  const sections=['전투 1/5','정비','전투 2/5','전투 3/5','정비','전투 4/5','보스전 5/5'];
  const left=[5,4,4,3,2,2,1];
  for(const [step,name] of sections.entries()){
    ui.home();
    assert.ok(ui.html.includes('<h3>'+name+' '));
    assert.ok(ui.html.includes(step===6?'보스전만 남았어요':'남은 전투 '+left[step]+'회'));
    assert.equal((ui.html.match(/aria-current="step"/g)||[]).length,1);
    assert.equal((ui.html.match(/구간 (전투|보스|정비) 완료/g)||[]).length,step);
    const snap=structuredClone(p.journey);
    ui.command('rules');
    assert.match(ui.html,/한 판에 전투 5회/);
    assert.match(ui.html,/도전은 무제한/);
    ui.command('home');
    assert.deepEqual(p.journey,snap);
    assert.equal(p.journey.daily.clears,0);
    if(name==='정비'){
      ui.command('path-'+index(p,'cave'));
      assert.ok(ui.html.includes((step+1)+'구간 정비 · 남은 전투 '+left[step]+'회'));
      ui.command('rest');
      continue;
    }
    ui.finish(embark(p,step===6?'chief':'raid'),true,.8,'',12);
    assert.ok(ui.html.includes((step+1)+'구간 · '+name));
    if(step<6){
      ui.command('home');
      assert.ok(ui.html.includes('다음은 '+(step+2)+'구간 · '+sections[step+1]));
      ui.command('pick-'+p.journey.run.offer[0]);
    }
  }
  assert.equal(p.journey.daily.clears,1);
  assert.equal(p.journey.run,null);
  ui.home();
  assert.match(ui.html,/한 판 7구간 · 전투 5회/);
  assert.match(ui.html,/2 \/ 3회 남음/);
});
test('defeat preserves all daily clears and a fourth completion can still be attempted for a record',()=>{
  const p=player(),ui=tripUI(p);
  ui.finish(embark(p),false,0,'시간 초과',32);
  assert.match(ui.html,/완주 보상 횟수는 그대로/);
  ui.home();
  assert.match(ui.html,/3 \/ 3회 남음/);
  for(const mode of [0,1,2])fullTrip(p,mode,Date.now());
  ui.home();
  assert.match(ui.html,/오늘 완주 보상 3회 수령 완료/);
  assert.match(ui.html,/유람 기록 도전/);
  ui.command('start');
  assert.equal(p.journey.run.step,0);
  assert.match(ui.html,/기록 도전 중/);
  assert.equal(p.journey.daily.clears,3);
});
test('First cash and first merchant explain spending separately, survive reload and never spend for the player',()=>{
  const previous=globalThis.localStorage;
  let data;
  globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>data=v};
  try{
    const p=player(),ui=tripUI(p,save);
    ui.finish(embark(p),true,1,'',10);
    assert.match(ui.html,/엽전 \+2/);
    assert.match(ui.html,/cashLesson[\s\S]*3개[\s\S]*35%/);
    assert.ok(restore().journeyCashTaught);
    choose(p);
    const shop='path-'+index(p,'shop');
    ui.command('path-'+index(p,'cave'));
    assert.doesNotMatch(ui.html,/shopIntro/);
    assert.ok(!p.journeyShopTaught);
    const before=structuredClone(p.journey);
    ui.command(shop);
    assert.match(ui.html,/shopIntro/);
    assert.match(ui.html,/엽전 1개 부족/);
    assert.match(ui.html,/체력이 가득 찼어요/);
    assert.match(ui.html,/비밀 동굴 보기/);
    for(const op of ['study','rest'])assert.ok(ui.html.includes('data-do="journey:'+op+'" disabled'));
    const loaded=restore(),next=tripUI(loaded);
    assert.deepEqual(loaded.journey,before);
    next.command(shop);
    assert.doesNotMatch(next.html,/shopIntro/);
    next.command('path-'+index(loaded,'cave'));
    next.command('rest');
    next.finish(embark(loaded),true,.4,'',10);
    assert.doesNotMatch(next.html,/cashLesson/);
  }finally{globalThis.localStorage=previous}
});
test('Merchant shows the actual healing and study cost, including the more expensive second stop',()=>{
  for(const op of ['rest','study']){
    const p=player(),ui=tripUI(p);
    ui.finish(embark(p,'duel'),true,.21,'',10);
    choose(p);
    const coins=p.coins;
    ui.command('path-'+index(p,'shop'));
    assert.match(ui.html,/체력 33% → 93%/);
    assert.match(ui.html,/비급 구매[\s\S]*엽전 3개/);
    ui.command(op);
    assert.equal(p.coins,coins);
    assert.equal(p.journey.run.cash,op==='rest'?2:0);
    if(op==='study')choose(p);
    else assert.ok(Math.abs(p.journey.run.life-.93)<1e-6);
    for(let i=0;i<2;i++){victory(p,embark(p));choose(p)}
    ui.command('path-'+index(p,'shop'));
    assert.doesNotMatch(ui.html,/shopIntro/);
    assert.match(ui.html,/비급 구매[\s\S]*엽전 5개/);
    if(op==='study')assert.match(ui.html,/엽전 1개 부족/);
  }
});
test('Disabled guidance, defeat and failed writes never mark a journey tip as seen',()=>{
  const p=player();
  tripUI(p).finish(embark(p),false,0,'',10);
  assert.ok(!p.journeyCashTaught);
  assert.ok(act(p,'start',{art:0,mode:0}));
  let writable=false;
  const ui=tripUI(p,()=>writable);
  ui.finish(embark(p),true,.45,'',10);
  assert.ok(!p.journeyCashTaught);
  writable=true;
  ui.command('retry');
  assert.match(ui.html,/cashLesson/);
  choose(p);
  writable=false;
  const shop='path-'+index(p,'shop');
  ui.command(shop);
  assert.ok(!p.journeyShopTaught);
  const q=player(),quiet=tripUI(q);
  q.showHints=false;
  quiet.finish(embark(q),true,.45,'',10);
  assert.doesNotMatch(quiet.html,/cashLesson/);
  choose(q);
  quiet.command('path-'+index(q,'shop'));
  assert.doesNotMatch(quiet.html,/shopIntro/);
  assert.ok(!q.journeyCashTaught&&!q.journeyShopTaught);
});

test('Asura leaves room to heal after the last duel and still has the strongest final battle',()=>{
  const routes=[0,1,2].map(mode=>{
    const p=player(0,mode);
    const battles=[];
    for(let step=0;step<6;step++){
      if(step===1||step===4){assert.ok(act(p,'rest',index(p,'cave')));continue}
      const trial=embark(p,'duel');
      battles.push(trial);
      victory(p,trial,.4);choose(p);
    }
    assert.ok(act(p,'heal'));
    const boss=embark(p,'chief');
    assert.equal(boss.life,.87);
    assert.equal(boss.span,45);
    return [...battles,boss];
  });
  for(let i=0;i<5;i++){
    const [easy,hard,asura]=routes.map(route=>route[i]);
    assert.ok(easy.hp<hard.hp&&hard.hp<asura.hp);
    assert.ok(easy.attack<hard.attack&&hard.attack<asura.attack);
  }
  const last=routes[2][3],boss=routes[2][4];
  assert.ok(last.attack<750);
  assert.equal(boss.attack,515);
  const g=new Battle(player(0,2),undefined,undefined,true,boss,{live:true});
  assert.equal(g.boss.max,380000000);
});

test('Second round chapter 1 unlock and Korean Monday rollover, retaining only permanent rewards',()=>{
  const sunday=Date.parse('2032-03-07T23:59:59+09:00'),monday=sunday+1000;
  assert.equal(journeyWeek(monday),journeyWeek(sunday)+1);
  const p=fresh();p.step=9;p.round=2;
  assert.equal(journeyOpen(p),false);
  assert.equal(act(p,'start',{art:0,mode:0}),false);
  p.step=10;
  assert.ok(journeyOpen(p));
  const s=p.journey=readJourney({owned:[1],trail:1,iron:3},sunday);
  assert.ok(changeJourney(p,'start',{art:3,mode:0},ok,sunday));
  const current=p.journey;
  assert.deepEqual(mapFor(current.week),mapFor(s.week));
  assert.notDeepEqual(mapFor(current.week),mapFor(current.week+1));
  assert.equal(changeJourney(p,'enter',0,ok,monday),false);
  const clean=readJourney(current,monday);
  resetPeriods(p,monday);
  assert.deepEqual(p.journey,clean);
  assert.equal(clean.run,null);
  assert.deepEqual([clean.iron,clean.owned,clean.trail],[3,[1],1]);
  p.round=3;p.step=0;
  assert.ok(journeyOpen(p));
});

test('Saved route locks the chosen battle, and a pending scroll cannot be rerolled',()=>{
  const p=player(2);
  const d=embark(p,'duel');
  assert.equal(act(p,'enter',1-d.index),false);
  assert.equal(expedition(p.journey,1-d.index),null);
  let data;
  const previous=globalThis.localStorage;
  globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>data=v};
  try{
    assert.ok(save(p));
    const loaded=restore();
    assert.deepEqual(expedition(loaded.journey,d.index),d);
    assert.equal(victory(loaded,d,.46).cash,3);
    assert.ok(Math.abs(loaded.journey.run.life-.58)<1e-6);
    assert.equal(act(loaded,'study',index(loaded,'shop')),false);
    save(loaded);
    assert.deepEqual(restore().journey,loaded.journey);
    choose(loaded);
    const preview=choices(loaded.journey,59);
    assert.ok(act(loaded,'study',index(loaded,'shop')));
    assert.deepEqual(loaded.journey.run.offer,preview);
    assert.equal(loaded.journey.run.cash,0);
  }finally{globalThis.localStorage=previous}
});

test('Full health never consumes coins, a cave can be passed and a duplicate selection is harmless',()=>{
  const p=player();
  victory(p,embark(p,'duel'),1);choose(p);
  assert.equal(act(p,'rest',index(p,'shop')),false);
  assert.equal(p.journey.run.cash,3);
  assert.ok(act(p,'rest',index(p,'cave')));
  assert.equal(p.journey.run.step,2);
  assert.equal(act(p,'rest',0),false);
  assert.equal(p.journey.run.cash,3);
  assert.equal(p.journey.run.offer,null);
  const copy=structuredClone(p.journey);
  copy.run.picks=[0,0];
  assert.equal(readJourney(copy).run,null);
  assert.deepEqual(p.journey,readJourney(p.journey));
});

test('Complete seven nodes, craft, receive the weekly bonus once, lose and restart',()=>{
  const p=player(1),ore=p.ore,before=[p.xp,p.coins+125000,p.step];
  for(const first of [true,false]){
    if(!first)assert.ok(act(p,'start',{art:0,mode:2}));
    for(let i=0;i<6;i++){
      assert.equal(p.journey.run.step,i);
      if(i===1||i===4){
        if(i===1)assert.equal(act(p,'study',index(p,'shop')),false);
        const old=p.journey.run.life;
        assert.ok(act(p,'study',index(p,'cave')));
        assert.equal(p.journey.run.life,old-.18);
      }else victory(p,embark(p));
      choose(p);
    }
    assert.equal(p.journey.run.picks.length,7);
    assert.ok(act(p,'heal'));
    assert.equal(p.journey.run.life,1);
    assert.equal(act(p,'heal'),false);
    const chief=embark(p,'chief');
    assert.ok(chief.boss);
    const cleared=victory(p,chief);
    assert.equal(cleared.prize,first);
    assert.equal(cleared.record,true);
    assert.equal(p.journey.times[chief.mode],51250);
    assert.equal(p.journey.iron,Number(first));
    assert.equal(p.journey.run,null);
    assert.equal(p.ore,ore+orePrize);
    assert.ok(act(p,'wear',2));
    assert.equal(p.journey.iron,0);
    assert.equal(act(p,'wear',1),false);
    assert.ok(act(p,'wear',-1));
    assert.equal(p.journey.trail,null);
  }
  assert.deepEqual([p.xp,p.coins,p.step],before);
  assert.ok(act(p,'start',{art:3,mode:0}));
  const trial=embark(p);
  assert.ok(act(p,'settle',{trial,life:0,won:false}).lost);
  assert.ok(act(p,'start',{art:1,mode:0}));
  embark(p);
  assert.equal(act(p,'settle',{trial,life:1,won:true}),false);
  assert.ok(act(p,'abandon'));
  assert.equal(p.journey.run,null);
  assert.ok(act(p,'wear',2));
});

const monday=Date.parse('2032-03-08T00:00:00+09:00'),day=86400000;
function fullTrip(p,mode,now){
  const doAction=(a,v)=>changeJourney(p,a,v,ok,now);
  assert.ok(doAction('start',{mode,art:0}));
  for(let step=0;step<7;step++){
    if(step===1||step===4){assert.ok(doAction('rest',index(p,'cave')));continue}
    const i=index(p,step===6?'chief':'raid');
    assert.ok(doAction('enter',i));
    const trial=expedition(p.journey,i);
    const result=doAction('settle',{trial,won:true,life:.4,seconds:10});
    assert.ok(result);
    if(step===6)return result;
    assert.equal(p.journey.run.life,.52);
    assert.ok(doAction('pick',p.journey.run.offer[0]));
    p.journey=readJourney(p.journey,now);
  }
}
test('seven KST days of paid victories, daily limit and weekly choice chest at each difficulty',()=>{
  for(const mode of [0,1,2]){
    const p=player(),rate=2**mode;
    const {coins,stones,insight,ore,xp}=p;
    for(let i=0;i<7;i++){
      const now=monday+i*day;
      resetPeriods(p,now);
      const total={coins:25000*rate,stones:600*rate,insight:rate};
      for(let n=1;n<=3;n++){
        assert.deepEqual(tripTotal(p.journey,mode),total);
        const result=fullTrip(p,mode,now);
        assert.equal(result.prize,i===0&&n===1);
        assert.deepEqual(result.earned,total);
        assert.equal(p.journey.daily.clears,n);
      }
      const record=fullTrip(p,mode,now+day-1);
      assert.deepEqual(record.earned,{coins:0,stones:0,insight:0});
      assert.deepEqual([p.coins-coins,p.stones-stones,p.insight-insight],Object.values(total).map(q=>q*3*(i+1)));
      assert.deepEqual([p.xp,p.ore-ore,p.journey.iron,p.journey.boxes],[xp,30,1,1]);
    }
    resetPeriods(p,monday+7*day);
    assert.equal(p.journey.boxes,1);
    assert.ok(fullTrip(p,mode,monday+7*day).prize);
    assert.equal(p.journey.boxes,2);
  }
});
test('retreat, loss, difficulty changes and a failed write cannot duplicate a leg or consume a clear',()=>{
  const p=player(),{coins,stones}=p;
  const d=embark(p),event={trial:d,won:true,life:.4,seconds:10},before=structuredClone(p);
  assert.equal(changeJourney(p,'settle',event,()=>false),false);
  assert.deepEqual(p,before);
  assert.deepEqual(act(p,'settle',event).pay,{coins:5000,stones:40,insight:0});
  assert.ok(act(p,'abandon'));
  for(const [mode,delta] of [[0,0],[2,15000],[1,0]]){
    assert.ok(act(p,'start',{mode,art:2}));
    assert.equal(victory(p,embark(p,'duel')).pay.coins,delta);
    choose(p);act(p,'rest',index(p,'cave'));
    assert.ok(act(p,'settle',{trial:embark(p),won:false}).lost);
    assert.equal(p.journey.daily.clears,0);
  }
  assert.equal(p.coins-coins,20000);assert.equal(p.stones-stones,160);
  for(const mode of [2,0,1])fullTrip(p,mode,Date.now());
  const last=fullTrip(p,2,Date.now());
  assert.equal(last.earned.coins,0);
  assert.equal(p.coins-coins,175000);
  assert.equal(p.stones-stones,4200);
});
test('a legacy first clear receives one chest, the selected gear survives a reload and no other item changes',()=>{
  const p=player(),today=Date.now();
  p.journey=readJourney({week:journeyWeek(today),claimed:true},today);
  const unopened=structuredClone(p);
  assert.equal(p.journey.boxes,1);
  assert.deepEqual(legendaryChoices,[4,10,16,22,28,34]);
  const value={slot:2,id:34,boxes:1};
  for(const bad of [{slot:-1},{slot:4},{id:35},{id:36},{id:3},{boxes:0}])
    assert.equal(act(p,'unbox',{...value,...bad}),false);
  assert.equal(changeJourney(p,'unbox',value,()=>false),false);
  assert.deepEqual(p,unopened);
  assert.ok(act(p,'unbox',value));
  p.journey=readJourney(p.journey);
  assert.equal(act(p,'unbox',value),false);
  unopened.journey.boxes=0;unopened.bag[2][34]++;
  assert.deepEqual(p,unopened);
});

function spar(art=0,kind='raid',extra=[]){
  const p=player(art);
  p.auto=false;
  const trial=embark(p,kind);
  trial.picks.push(...extra);
  trial.intro=0;
  const g=new Battle(p,undefined,undefined,true,trial,{live:true});
  g.cooldown=Infinity;g.status.crit=0;g.status.attack=1;
  for(const [i,e] of g.mobs.entries()){
    e.x=g.hero.x+180+i*12;e.y=g.hero.y+i%3*26;
    e.speed=0;e.next=Infinity;e.hp=e.max=1e7;
  }
  return g;
}
const advance=(g,t)=>{for(let i=0;i<Math.ceil(t*120);i++)g.tick(1/120)};
const effects=(g,type)=>g.fx.filter(f=>f.type==='itinerant'&&f.art===type);

test('Every starter has a visible, optional evolution on its first win, including saved offers above 8',()=>{
  assert.equal(scrolls.length,20);
  assert.deepEqual(evolutions.flatMap(q=>[q.a,q.b]).sort((a,b)=>a-b),scrolls.map((_,i)=>i));
  for(let i=0;i<4;i++){
    const p=player(i),ui=tripUI(p),mate=partnerOf(i);
    assert.equal(partnerOf(mate),i);
    const saved=structuredClone(p.decks);
    ui.finish(embark(p),true,.9,'',10);
    ui.command('home');
    assert.match(ui.html,/boonChoice evolves/);
    for(let attempts=1;attempts<=100;attempts++){
      const offer=choices({...p.journey,attempts});
      assert.equal(new Set(offer).size,3);
      assert.ok(offer.includes(mate)&&!offer.includes(i));
      assert.ok(offer.some(n=>scrolls[n].id!=null));
    }
    p.journey=readJourney(p.journey);
    ui.command('pick-'+mate);
    assert.match(ui.html,/진화 성공/);
    assert.equal(completed(p.journey.run.picks).length,1);
    assert.deepEqual(p.decks,saved);
    ui.command('read-'+mate);
    assert.ok(ui.html.includes(completed(p.journey.run.picks)[0].text));
  }
  const p=player();
  victory(p,embark(p));
  p.journey.run.offer=[12,16,19];
  assert.deepEqual(readJourney(p.journey).run.offer,[12,16,19]);
  assert.ok(act(p,'pick',19));
  assert.deepEqual(readJourney(p.journey).run.picks,[0,19]);
});

test('Ten pairs deal their own credited damage on live targets, including a single duelist',()=>{
  for(const q of evolutions)for(const kind of ['raid','duel']){
    const initial=q.a<4?q.a:1;
    const g=spar(initial,kind,[q.a,q.b].filter(x=>x!==initial)),e=g.mobs[0];
    const label=q.name+' '+kind;
    if(q.key==='thunder')g.cast(4,e);
    else if(q.key==='sun')g.damage(e,10,26);
    else if(q.key==='frost'){
      g.damage(e,10,43);
      advance(g,.19);
      const blades=effects(g,'iceSword');
      assert.equal(blades.length,7);
      assert.equal(new Set(blades.map(b=>b.target)).size,Math.min(7,g.mobs.length));
    }else if(q.key==='earth'){g.hero.guard=-1;g.hurtHero(1,e)}
    else if(q.key==='shadow'||q.key==='jade'){
      g.travel.hits=q.key==='shadow'?9:7;
      g.damage(e,10,0);
    }else{
      g.travel.casts=q.key==='wind'||q.key==='meteor'?3:2;
      g.cast(0,e);
    }
    g.cooldown=Infinity;
    advance(g,1.86);
    const row=g.phase.rows.get(evolvedKey(q));
    assert.ok(row?.[1]>0,label);
    const report=battleReport(g);
    assert.deepEqual(readHistory([report]),[report],label);
    if(kind==='duel'&&['frost','meteor'].includes(q.key))assert.equal(row[2],q.key==='frost'?7:5,label);
    assert.ok(g.beatView,label);
  }
});
test('An evolution never leaks damage to a later wave or repeats its own procs',()=>{
  const g=spar(3,'raid',[2,14,15]);
  g.damage(g.mobs[0],5,43);advance(g,.21);
  assert.equal(effects(g,'iceSword').length,7);
  g.lane.group++;advance(g,1.4);
  assert.equal(g.phase.rows.has('evolution:frost'),false);
  assert.equal(g.travel.hits,1);
});
test('Impact framing stays inside the base view, respects settings and releases without changing time',()=>{
  const g=spar(),frame={x:g.hero.x-120,y:g.hero.y-300,vw:540,vh:600};
  g.time=1;impactBeat(g,g.mobs[0],0,1.72);
  g.time+=.1;
  const v=impactView(g,frame);
  assert.ok(v.vw<frame.vw&&v.vw>frame.vw*.88);
  assert.ok(v.x>=frame.x&&v.x+v.vw<=frame.x+frame.vw);
  assert.ok(g.hero.x>=v.x&&g.hero.x<=v.x+v.vw);
  assert.equal(g.time,1.1);
  g.p.screenShake=false;assert.equal(impactView(g,frame),frame);
  g.p.screenShake=true;g.reducedMotion=true;assert.equal(impactView(g,frame),frame);
  g.reducedMotion=false;g.lane.finishing={};assert.equal(impactView(g,frame),frame);
  g.lane.finishing=null;g.time+=.5;assert.equal(impactView(g,frame),frame);
});

test('Borrowed arts use the configured journey preset without teaching, spending or changing the field',()=>{
  const p=player();
  p.routes.journey=2;p.decks[2][1]=13;p.owned[13]=1;
  const d=embark(p);
  d.picks=[0,1,2,3];d.life=.4;
  const before=structuredClone(p);
  const g=new Battle(p,undefined,undefined,true,d,{live:true});
  assert.deepEqual(activeDeck(g.loadout).slice(0,4),[4,26,48,43]);
  assert.equal(g.loadout.preset,2);
  assert.equal(g.hero.hp,Math.round(g.status.max*.4));
  assert.equal(g.route,'journey');
  assert.equal(g.arena,null);
  assert.ok(g.mobs.every(e=>e.region===d.map));
  g.damage(g.mobs[0],1e6,26);
  assert.deepEqual(p,before);
  g.begin(true);
  assert.equal(g.travel,null);
  assert.deepEqual(activeDeck(g.loadout),activeDeck(p));
});

test('Nine live dragons launch in three waves and ordinary casts keep three',()=>{
  for(const count of [9,3]){
    const g=spar(0,'duel');
    if(count===3)g.travel.picks.clear();
    g.cast(4,g.boss);g.cooldown=Infinity;
    advance(g,.85);
    const dragons=g.fx.filter(f=>f.type==='dragon');
    assert.equal(dragons.length,count);
    assert.equal(new Set(dragons.map(f=>f.at)).size,count/3);
    advance(g,1.1);
    assert.ok(g.boss.hp<g.boss.max);
  }
});

test('Prism splits from a kill and its returns hit a lone boss; stale waves cannot do damage',()=>{
  for(const kind of ['raid','duel']){
    const g=spar(1,kind),victim=g.mobs[0];
    if(kind==='raid')victim.hp=1;
    g.damage(victim,100,26,{dir:0});
    assert.equal(effects(g,'split').length,3);
    assert.ok(effects(g,'split').every(f=>f.x===victim.x));
    advance(g,.46);
    assert.equal(effects(g,'gem').length,3);
    assert.equal(g.phase.rows.get('art:26')[2],4);
  }
  const g=spar(1);
  g.mobs[0].hp=1;g.damage(g.mobs[0],100,26);
  g.lane.group++;
  advance(g,.36);
  assert.equal(g.phase.rows.get('art:26')[2],1);
});

test('A reborn blade finds a live target and ice shatters into a real area freeze',()=>{
  const g=spar(2);
  g.mobs[0].hp=1;
  g.damage(g.mobs[0],100,48);
  assert.equal(effects(g,'sword').length,1);
  advance(g,.57);
  assert.equal(effects(g,'pierce').length,1);
  assert.equal(g.phase.rows.get('art:48')[2],2);
  const duel=spar(2,'duel');
  for(let i=0;i<6;i++)duel.damage(duel.boss,1,48);
  assert.equal(effects(duel,'sword').length,1);
  const b=spar(3),[a,near,far]=b.mobs;
  far.x+=400;a.hp=1;b.damage(a,90,43);
  assert.equal(effects(b,'crystal').length,1);
  assert.ok(!near.frozen);
  advance(b,.18);
  assert.ok(near.frozen>b.time&&near.hp<near.max);
  assert.equal(far.hp,far.max);
  assert.equal(effects(b,'crystal').length,1);
});

test('Five passive scrolls do actual damage, healing and reduction and survive battle report validation',()=>{
  const ids=[4,5,6,7,8];
  const g=spar(3,'duel',ids),e=g.boss;
  assert.equal(g.status.resist,spar(3,'duel').status.resist*.8);
  g.hero.hp=Math.round(g.status.max*.5);
  for(let i=0;i<12;i++)g.damage(e,1,0);
  for(let i=0;i<3;i++)g.stance(0,e,0,.05,.12);
  g.hero.guard=-1;g.hurtHero(1,e);
  const hp=g.hero.hp;
  advance(g,.64);
  assert.ok(g.hero.hp>hp);
  for(const i of ids)assert.ok(g.phase.rows.has('journey:'+i),scrolls[i].name);
  const report=battleReport(g);
  assert.deepEqual(readHistory([report]),[report]);
});
