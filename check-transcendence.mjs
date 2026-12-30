import {directionIndex,crest} from './transcendent-art.js';
import {atlas} from './actors.js';
import {pursuitCamp} from './transcendent-combat.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh,restore} from './progress.js';
import {ascents,hasTranscendence,canTranscend,transcend} from './transcend.js';
const ids=[4,48,2,3,50];
function actor(){
  const p=Object.assign(fresh(),{level:225,round:2,step:17,temper:[...ids],cinders:15,stones:250000,auto:false});
  for(const i of ids)p.owned[i]=21;
  p.decks[p.preset]=[...ids,null,null,null];
  return p;
}
function scene(id,high=true){
  const p=actor();
  if(high)transcend(p,id);
  const g=new Battle(p);
  g.preview=true;g.mobs=[];g.fx=[];g.tickets=[];g.cooldown=Infinity;g.state='fight';
  const e=g.spawn({x:g.hero.x+212,y:g.hero.y},0,false,5);
  Object.assign(e,{next:Infinity,hp:1e14,max:1e14,speed:0,wake:Infinity});
  const hits=[],art=[],visual=g.visual.bind(g);
  g.visual=(type,point,duration,props)=>{
    const f=visual(type,point,duration,props);
    if(type==='transcend')art.push(f);
    return f;
  };
  g.damage=(target,power,skill,impact)=>{if(skill===id)hits.push({at:g.time,power,impact,target})};
  g.cast(id,e);
  const advance=seconds=>{for(let i=0;i<Math.round(seconds*120);i++)g.tick(1/120)};
  return {g,e,hits,art,advance};
}

test('Only the five tempered arts can transcend, and the price is charged once',()=>{
  const p=actor();
  for(const [key,value] of [['round',1],['stones',49999],['cinders',2],['temper',[]]]){
    const sample=structuredClone({...p,[key]:value});
    assert.equal(transcend(sample,2),false);
    assert.equal(sample.stones,key==='stones'?value:p.stones);
    assert.equal(sample.cinders,key==='cinders'?value:p.cinders);
  }
  assert.equal(canTranscend(p,45),false);
  assert.equal(Object.keys(ascents).length,5);
  for(const i of ids){
    assert.ok(transcend(p,i));
    assert.equal(transcend(p,i),false);
    assert.ok(hasTranscendence(p,i));
  }
  assert.deepEqual([p.cinders,p.stones],[0,0]);
  const before=globalThis.localStorage;
  try{
    globalThis.localStorage={getItem:()=>JSON.stringify({...p,transcended:[4,4,88,'2',-1,...ids]})};
    assert.deepEqual(restore().transcended,ids);
    globalThis.localStorage={getItem:()=>JSON.stringify({...p,transcended:undefined})};
    assert.deepEqual(restore().transcended,[]);
  }finally{globalThis.localStorage=before}
});

test('Three dragons keep their separate dives before the synchronized last pass',()=>{
  const {art,hits,advance}=scene(4);
  advance(5);
  const finishing=hits.filter(h=>h.impact.pass===3);
  assert.equal(hits.length,12);
  assert.equal(finishing.length,3);
  assert.equal(new Set(finishing.map(h=>h.at)).size,1);
  assert.equal(art.filter(f=>f.kind==='gold').length,1);
});
test('A sword formation releases 24 more swords, each hitting once at the end of its flight',()=>{
  const {art,hits,advance}=scene(48);
  advance(5);
  const blades=art.filter(f=>f.kind==='blade'),landed=art.filter(f=>f.kind==='impale');
  assert.equal(hits.length,72);
  assert.equal(blades.length,24);
  assert.equal(landed.length,24);
  for(const blade of blades)assert.ok(landed.some(f=>Math.abs(f.at-blade.at-blade.duration)<.009));
});
test('Ray convergence can be dodged, and a foe that enters the blast is hit',()=>{
  const {art,hits,e,advance}=scene(2);
  advance(.84);
  const focus=art.find(f=>f.kind==='focus');
  assert.equal(focus.tips.length,6);
  e.y+=280;
  advance(.61);
  assert.ok(art.find(f=>f.kind==='prism'));
  assert.ok(hits.every(h=>h.at<.84));
  const later=scene(2);
  later.advance(.9);
  const n=later.hits.length;
  later.advance(.4);
  assert.equal(later.hits.length,n+1);
});
test('Sun fire checks the nine impact positions each tick. Two patches stack and leaving stops damage',()=>{
  const {art,hits,e,advance}=scene(3);
  advance(.65);
  const pools=art.filter(f=>f.kind==='flame');
  assert.equal(pools.length,9);
  e.x=pools[0].x;e.y=pools[0].y;
  advance(.4);
  const first=hits.at(-1);
  assert.equal(first.impact.suns,1);
  e.x=(pools[0].x+pools[1].x)/2;e.y=(pools[0].y+pools[1].y)/2;
  advance(.4);
  assert.equal(hits.at(-1).power,first.power*2);
  e.x+=900;
  const count=hits.length;
  advance(2);
  assert.equal(hits.length,count);
});
test('The spirit connects on the stamp, then the usual cracks continue',()=>{
  const {art,hits,advance}=scene(50);
  advance(.27);assert.equal(hits.length,0);
  advance(.17);assert.ok(hits.length>0);
  assert.equal(art.find(f=>f.kind==='wrath').at,hits[0].at);
  assert.ok(Math.abs(hits[0].at-art[0].wind)<.009);
  advance(3);assert.ok(hits.at(-1).at>2);
});
test('No ascent effect on an ordinary cast or when the wind-up is cancelled',()=>{
  for(const id of ids){
    const normal=scene(id,false);normal.advance(5);
    assert.equal(normal.art.length,0);
    const cancel=scene(id);cancel.g.hero.state.cancelled=true;cancel.advance(5);
    assert.equal(cancel.hits.length,0);
  }
});

test('The three final dives retarget together after the marked enemy dies',()=>{
  const {art,g,e,hits,advance}=scene(4);
  advance(2.85);
  assert.equal(art.find(f=>f.kind==='gather').pack.mark,e);
  const next=g.spawn({x:e.x+61,y:e.y-20},0,false,5);
  Object.assign(next,{next:Infinity,hp:1e14,max:1e14,speed:0,wake:Infinity,camp:e.camp});
  e.hp=0;
  advance(1.35);
  const end=hits.filter(h=>h.impact.pass===3);
  assert.equal(end.length,3);
  assert.ok(end.every(h=>h.target===next));
});

test('A wave change discards queued rain, prism and burn damage',()=>{
  for(const [id,at] of [[48,1.93],[2,.85],[3,.64]]){
    const {g,advance,hits}=scene(id);
    advance(at);
    const count=hits.length;
    // Run only pending timers. Do not introduce the new lane's own attacks.
    g.lane={group:99};
    for(const timer of g.tickets.splice(0))timer.fn();
    assert.equal(hits.length,count);
  }
});

test('Only nearby engaged hunting packs can inherit pursuit when the original camp is dead',()=>{
  const camp={live:1,awake:true},sleep={live:20,awake:false},near={live:2,awake:true},far={live:9,awake:true};
  const foe=(camp,x)=>({home:true,hp:15,camp,x,y:0});
  const g={hero:{x:0,y:0},time:0,hunt:{},mobs:[foe(sleep,20),foe(far,498),foe(near,222)]};
  assert.equal(pursuitCamp(g,camp,g.hero,525),camp);
  camp.live=0;
  assert.equal(pursuitCamp(g,camp,g.hero,525),near);
  assert.equal(pursuitCamp(g,camp,g.hero,145),camp);
  g.lane={group:1};
  assert.equal(pursuitCamp(g,camp,g.hero,525),camp);
  g.lane=null;near.live=0;
  assert.equal(pursuitCamp(g,camp,g.hero,525),camp);
});

test('The late sword formation survives its initial target disappearing during the wind-up',()=>{
  const {g,e,advance,hits,art}=scene(48);
  e.hp=0;
  advance(1.64);
  assert.ok(art.some(f=>f.kind==='sky'));
  const arrival=g.spawn({x:e.x-15,y:e.y},0,false,5);
  Object.assign(arrival,{next:Infinity,hp:1e14,max:1e14,speed:0,wake:Infinity,camp:e.camp});
  advance(2.6);
  assert.equal(hits.length,24);
  assert.ok(hits.every(h=>h.target===arrival));
});

test('The first-beat effects belong to the transcendent cast and are separate from ordinary awakening',()=>{
  for(const id of [4,48,2,3]){
    const {g}=scene(id);
    const effects=g.fx.filter(f=>f.type==='visage');
    assert.equal(effects.length,1);
    assert.equal(effects[0].casting,g.hero.state);
    assert.equal(effects[0].id,id);
    assert.ok(effects[0].duration>g.hero.state.wind);
    assert.equal(scene(id,false).g.fx.some(f=>f.type==='visage'),false);
  }
  assert.equal(scene(50).g.fx.some(f=>f.type==='visage'),false);
});

test('The dragon and the lord face eight compass points, mirroring only the left profiles',()=>{
  const sides=['','-frontangle','-side','-backangle','-back'];
  const expected=[2,1,0,1,2,3,4,3];
  for(const [id,name] of [[4,'ascension-dragon'],[50,'transcendent-lord']]){
    const keys=sides.map(s=>name+s);
    const original=keys.map(key=>atlas[key]);
    try{
      for(const key of keys)atlas[key]={width:1536,height:1024,key};
      for(let i=0;i<8;i++){
        let sheet,flip=1;
        const dir=i*Math.PI/4;
        const ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(x){flip=x},
          drawImage(src,sx,sy,w,h){
            sheet=src.key;
            assert.ok(sx>=0&&sy>=0&&sx+w<=src.width&&sy+h<=src.height);
          }};
        assert.equal(directionIndex(dir),expected[i]);
        crest(ctx,id,dir,3,0,0,244,1);
        assert.equal(sheet,keys[expected[i]]);
        assert.equal(flip,i>=3&&i<=5?-1:1);
      }
    }finally{
      keys.forEach((key,i)=>{if(original[i])atlas[key]=original[i];else delete atlas[key]});
    }
  }
});

test('The transcendent sword fan opens two equal wings and launches from the formation',()=>{
  const {g,advance}=scene(48);
  const formation=g.fx.find(f=>f.type==='volley');
  assert.equal(formation.exalted,true);
  for(const sign of [-1,1]){
    const wing=formation.blades.filter(s=>(s.x-g.hero.x)*sign>0);
    assert.equal(wing.length,18);
    assert.ok(wing.every(s=>sign*(s.x-(g.hero.x+sign*74))>=0&&s.y<g.hero.y));
  }
  advance(g.hero.state.wind+.04);
  assert.ok(formation.blades.every(s=>s.trail?.length));
});
