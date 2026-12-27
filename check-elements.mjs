import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {drawSuns} from './nine-suns.js';
import {dashId,sunStats} from './codex.js';
import {handForm} from './forms.js';

function field(){
  const p=fresh();p.auto=false;p.owned.fill(1);
  const g=new Battle(p);
  g.preview=true;g.mobs=[];g.reducedMotion=true;g.status.crit=0;g.status.attack=1;g.cooldown=Infinity;
  const camp={},h=g.hero,log=[];
  const enemy=(x,y=0,boss=false,group=camp)=>{
    const e=g.spawn({x:h.x+x,y:h.y+y},0,boss,10);
    e.hp=e.max=50000;e.next=Infinity;e.camp=group;
    return e;
  };
  const advance=frames=>{for(let i=0;i<frames;i++)g.tick(1/120)};
  const damage=g.damage.bind(g);
  g.damage=(e,n,id,impact)=>{
    const hp=e.hp;damage(e,n,id,impact);
    log.push({e,id,at:g.time,loss:hp-e.hp,tick:!!impact?.periodic,impact});
  };
  const cast=(id,e)=>{g.cast(id,e);g.cooldown=Infinity};
  return {g,h,enemy,advance,log,cast};
}
{
  const {g,h,enemy,advance,cast,log}=field(),e=enemy(225),outer=enemy(469),outside=enemy(542);
  const center=e.x,hp=h.hp;
  h.guard=0;cast(47,e);advance(34);
  g.hurtHero(100,e);
  assert.ok(h.hp<hp);
  advance(84);
  assert.ok(outer.x-center<60);
  advance(70);
  const hits=log.filter(d=>d.e===outer);
  assert.deepEqual(hits.map(d=>d.loss),[295,295,295,738]);
  assert.ok(hits.every(d=>d.impact.origin.x===center));
  assert.equal(outside.hp,outside.max);
  assert.ok(outer.x-center>90);
}
{
  const {g,h,enemy,advance,cast,log}=field(),e=enemy(170,0,true);
  g.status.max=1000;h.hp=100;
  cast(49,e);advance(390);
  const hits=log.filter(d=>!d.tick);
  assert.equal(hits.length,6);
  assert.equal(h.hp,250);
  assert.equal(hits[5].loss,Math.round(712*1.4));
}
{
  const {g,h,enemy,advance,cast,log}=field(),target=enemy(292,41,true);
  cast(48,target);
  const fan=g.fx.find(f=>f.type==='volley');
  advance(56);
  assert.equal(handForm(h.state,g.time).frame,2);
  assert.equal(fan.blades.length,36);
  assert.ok(fan.blades.every(s=>s.y<h.y-90&&s.opacity>.99&&!s.target));
  advance(21);
  assert.equal(handForm(h.state,g.time).frame,4);
  assert.ok(fan.blades.every(s=>s.target===target&&s.at===h.state.releaseAt));
  const effects=[],visual=g.visual.bind(g);
  g.visual=(...args)=>{const item=visual(...args);effects.push(item);return item};
  g.request(dashId);
  advance(336);
  assert.equal(log.length,48);assert.equal(target.max-target.hp,36*Math.round(86*1.3)+12*Math.round(86*1.5*1.3));
  assert.equal(fan.blades.length,48);
  assert.equal(log.filter(x=>x.impact.echo).length,12);
  assert.equal(new Set(fan.blades.slice(36).map(s=>s.at)).size,3);
  assert.ok(fan.done);
  const finish=effects.filter(f=>f.type==='swordHit'&&f.final);
  assert.equal(finish.length,1);assert.equal(finish[0].at,log.at(-1).at);
}
{
  const {g,enemy,advance,cast,log}=field();
  const one=enemy(298,-61),two=enemy(260,123),other=enemy(31,-131,false,{});
  cast(48,one);advance(101);
  const blades=g.fx.find(f=>f.type==='volley').blades;
  assert.equal(blades.filter(s=>s.target===one).length,18);
  const positions=blades.map(s=>[s.x,s.y]);
  one.hp=0;advance(1);
  assert.ok(blades.every((s,i)=>s.target===two&&Math.hypot(s.x-positions[i][0],s.y-positions[i][1])<24));
  for(let i=0;i<44;i++){two.x+=1;two.y-=.6;advance(1)}
  advance(225);
  assert.equal(log.filter(x=>x.e===two).length,48);
  assert.equal(other.hp,other.max);
}
{
  const {g,enemy,cast,advance,log}=field();
  cast(48,enemy(244));advance(44);g.request(dashId);g.cooldown=Infinity;advance(200);
  assert.equal(log.length,0);
}
{
  const {g,enemy,advance,log}=field(),e=enemy(100);
  g.damage(e,100,44);advance(42);g.damage(e,50,37);
  g.damage(e,100,32);advance(18);
  assert.ok(e.shocked>g.time);
  g.damage(e,100,0);assert.equal(log.at(-1).loss,112);
  g.damage(e,100,0);assert.equal(log.at(-1).loss,100);
  advance(190);assert.equal(e.burn,null);
  assert.deepEqual(log.filter(d=>d.tick).map(d=>[Math.round(d.at*120),d.loss]),[[60,6],[120,6],[180,6]]);
  g.damage(e,100,53);advance(145);g.damage(e,100,0);assert.equal(log.at(-1).loss,100);
}
{
  const {g,enemy,advance}=field(),e=enemy(104),boss=enemy(250,0,true);
  e.wake=0;e.next=0;e.cast={impact:.125};
  const x=e.x;
  g.damage(e,55,43);g.damage(boss,55,43);
  assert.ok(!boss.frozen);assert.equal(e.cast,null);
  advance(40);g.damage(e,48,0);advance(38);
  assert.equal(e.x,x);assert.ok(e.frozen>g.time);
  advance(3);assert.equal(e.frozen,0);
  assert.ok(g.fx.some(f=>f.type==='shatter'&&!f.defeated));
  g.damage(e,1,27);g.damage(e,100000,2);advance(1);
  assert.ok(!g.mobs.includes(e));assert.ok(g.fx.some(f=>f.type==='shatter'&&f.defeated));
  assert.ok(!g.fx.some(f=>f.type==='fade'&&f.actor===e));
}
{
  const {g,h,enemy,advance,log,cast}=field(),e=enemy(155);
  const fx=[],visual=g.visual.bind(g);
  g.visual=(...args)=>{const item=visual(...args);fx.push(item);return item};
  cast(50,e);advance(39);
  assert.equal(handForm(h.state,g.time).frame,3);assert.equal(log.length,0);
  advance(1);assert.equal(handForm(h.state,g.time).frame,4);
  assert.equal(log.length,1);advance(336);
  const pops=fx.filter(f=>f.type==='eruption');
  assert.equal(pops.length,38);assert.equal(pops[0].x,h.x+14);
  for(let i=1;i<=3;i++){
    const ring=pops.filter(f=>f.stage===i);
    assert.equal(ring.length,6);
    assert.ok(ring.every(f=>Math.abs(f.at-pops[0].at-.3*i)<.035));
    assert.ok(new Set(ring.map(f=>Math.round(Math.atan2(f.y-h.y,f.x-h.x)*3/Math.PI))).size>=5);
  }
  for(let i=1;i<=3;i++){
    const out=pops.filter(f=>f.stage===i),back=pops.filter(f=>f.stage===7-i);
    assert.deepEqual(back.map(f=>[f.x,f.y]),out.map(f=>[f.x,f.y]));
  }
  assert.equal(pops.at(-1).x,pops[0].x);assert.equal(pops.at(-1).y,pops[0].y);
  assert.ok(pops.at(-1).at-pops[0].at>2.4);
  const direct=log.filter(d=>!d.tick);
  assert.ok(direct.length>4&&direct.length<=8);
  assert.ok(direct.some(d=>d.impact.returning));
}
{
  const {g,h,enemy,advance,cast,log}=field();
  const start=h.x,e=enemy(130),frames=new Set(),heights=[];
  cast(44,e);
  for(let i=1;i<=78;i++){
    advance(1);
    const m=handForm(h.state,g.time);
    frames.add(m.frame);heights.push(m.air);
    if(i===38){assert.equal(m.frame,6);assert.ok(h.x>start&&h.x<start+130)}
    if(i<78)assert.equal(log.length,0);
  }
  assert.equal(frames.size,7);
  assert.ok(Math.max(...heights)>120);
  assert.equal(heights.at(-1),0);
  assert.equal(h.x,start+130);
  assert.equal(handForm(h.state,g.time).frame,5);
  assert.equal(Math.round(log[0].at*1000),650);
  assert.equal(log[0].loss,968);advance(200);
  assert.equal(log.filter(d=>d.tick).length,3);
}
{
  const {g,h,enemy,advance,cast,log}=field();
  cast(44,enemy(174));advance(43);
  g.request(dashId);g.cooldown=Infinity;advance(100);
  assert.equal(log.length,0);
  assert.ok(!g.fx.some(f=>f.id===44&&f.impact));
}
// Track the drawing pivots of the nine suns and the bursts replacing
// them. Rotation and scale are local to each sprite after translation.
function solarMarks(f,t,reduced){
  const stack=[],marks=[];
  let x=0,y=0;
  const ctx={
    save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},
    translate(dx,dy){x+=dx;y+=dy},scale(){},rotate(){}
  };
  drawSuns(ctx,f,t,(_,dx,dy,w,h,img,n,row,frame)=>{
    assert.ok(img!=='nine-suns'||row!==3,'the old central flower is still visible');
    if(img==='solar-burst'||img==='nine-suns'&&row===0)marks.push({x,y:y+35,img,frame});
  },reduced);
  return marks;
}
// Heat, the gap, a single blast and two overlapping blasts. The player
// can only take one heal and each enemy retains one burn timer.
for(const [level,radius,heal] of [[1,368,62],[4,404,113],[6,416,147]]){
  const {g,h,enemy,advance,cast,log}=field();
  g.status.points[3]=level;
  h.hp=g.status.max-heal;
  const inside=enemy(0,-radius*.45),gap=enemy(67),overlap=enemy(.65*radius,.055*radius);
  const edge=enemy(-radius),outside=enemy(0,radius+80);
  cast(3,inside);advance(22);
  assert.equal(handForm(h.state,g.time).frame,2);
  assert.equal(h.hp,g.status.max-heal);
  advance(5);
  const sun=g.fx.find(f=>f.type==='sun');
  assert.equal(h.hp,g.status.max);assert.equal(log.length,0);
  assert.equal(sun.radius,radius);assert.ok(sun.under);
  assert.equal(sun.at,h.state.releaseAt);
  assert.equal(solarMarks(sun,g.time,false).length,9);
  advance(40);
  const direct=e=>log.filter(d=>d.e===e&&!d.tick);
  const hits=direct(inside);
  assert.equal(hits.length,2);
  assert.deepEqual(direct(gap).map(d=>d.at),[sun.pulses[0]]);
  assert.deepEqual(direct(overlap).map(d=>d.at),[sun.pulses[0],sun.pulses[1],sun.pulses[1]]);
  assert.equal(new Set(direct(overlap).slice(1).map(d=>d.impact.sunIndex)).size,2);
  assert.equal(overlap.label.suns,2);
  assert.equal(Number(overlap.label.txt),2*hits[0].loss);
  assert.equal(overlap.max-overlap.hp,3*hits[0].loss);
  assert.equal(gap.max-gap.hp,hits[0].loss);
  assert.deepEqual(hits.map(d=>d.at),sun.pulses);
  assert.ok(Math.abs(hits[0].at-sun.at-.04)<1/120);
  assert.ok(Math.abs(hits[1].at-sun.at-.28)<1/120);
  for(const reduced of [false,true]){
    const at=hits[1].at;
    const poised=solarMarks(sun,at-.155,reduced);
    const outward=solarMarks(sun,at-.06,reduced);
    const burst=solarMarks(sun,at,reduced);
    for(const marks of [poised,outward,burst])assert.equal(marks.length,9);
    for(const hit of direct(overlap).slice(1)){
      const b=burst[hit.impact.sunIndex];
      assert.ok(Math.hypot(sun.x+b.x-hit.impact.origin.x,sun.y+b.y-hit.impact.origin.y)<.001);
    }
    const distance=p=>Math.hypot(p.x,p.y);
    for(const [i,b] of burst.entries()){
      const a=poised[i],p=outward[i];
      assert.ok(distance(a)<distance(p)&&distance(p)<distance(b));
      assert.ok(Math.abs(p.x*b.y-p.y*b.x)<.001,'sun left its radial path');
      assert.ok(distance(b)>radius*.5&&b.img==='solar-burst'&&b.frame===3);
      assert.ok(burst.slice(0,i).every(q=>Math.hypot(b.x-q.x,b.y-q.y)>radius*.25));
    }
    assert.equal(solarMarks(sun,at+.58,reduced).length,0);
  }
  advance(206);
  for(const e of [inside,gap,overlap])assert.equal(log.filter(d=>d.e===e&&d.tick).length,3);
  assert.ok(edge.hp<edge.max);assert.equal(outside.hp,outside.max);
}
// Enter the area between pulses. All nine visible centres must hit the
// newly arrived enemies, including when camera motion is reduced.
for(const reduced of [false,true]){
  const {g,h,enemy,advance,cast,log}=field();
  g.reducedMotion=reduced;g.status.points[3]=4;
  const escaping=enemy(272,0);
  cast(3,escaping);advance(47);
  const sun=g.fx.find(f=>f.type==='sun');
  assert.equal(sun.pulses.length,1);
  const burst=solarMarks(sun,sun.at+.28,reduced);
  escaping.slide=null;escaping.x=h.x+55;escaping.y=h.y;
  const arrivals=burst.map(b=>enemy(b.x,b.y));
  const border=sunStats(4).blastRadius;
  assert.equal(border,105);
  const north=burst[8],south=burst[4];
  const touch=enemy(north.x,north.y-border-arrivals[8].r+1);
  const miss=enemy(south.x,south.y+border+arrivals[4].r+1);
  advance(32);
  for(const [i,e] of arrivals.entries()){
    const hits=log.filter(d=>d.e===e);
    assert.equal(hits.length,1);
    assert.equal(hits[0].impact.sunIndex,i);
    assert.equal(hits[0].at,sun.pulses[1]);
  }
  assert.equal(log.filter(d=>d.e===escaping).length,1);
  assert.ok(touch.hp<touch.max);assert.equal(miss.hp,miss.max);
}
{
  const {g,h,enemy,advance,cast,log}=field();
  h.hp-=70;cast(3,enemy(90));advance(12);g.request(dashId);
  g.cooldown=Infinity;advance(128);
  assert.equal(log.length,0);assert.equal(h.hp,g.status.max-70);
  assert.ok(!g.fx.some(f=>f.type==='sun'));
}
for(const [id,at] of [[3,12],[3,44],[48,90],[50,49],[52,30],[53,55]]){
  const {g,enemy,cast,advance,log}=field(),e=enemy(212);
  cast(id,e);advance(at);
  // Change the group token while delayed hits are pending.
  g.lane={group:2,entry:0,end:2400,left:0,midY:1000,frozen:0,finish:30,hazards:[]};
  const count=log.length;
  for(const f of g.fx)if(f.type==='volley')f.step(g.time+1);
  for(const ticket of g.tickets)ticket.fn();
  assert.equal(log.length,count);
  assert.ok(g.fx.filter(f=>f.type==='volley').every(f=>f.done));
}
console.log('Nine independent solar blasts, overlaps, 36 + 12 swords, redirects, dash, freeze, burn, shock, impact poses, chained eruptions and wave boundaries OK');
