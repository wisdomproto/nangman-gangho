import assert from 'node:assert/strict';
import {Battle} from './combat.js';
import {fresh} from './progress.js';
import {dashId,syllabus} from './codex.js';
import {artScale} from './masters.js';
import {pairs} from './links.js';
import {handForm} from './forms.js';
import {orbit} from './whirlwind.js';
import {swordColors} from './prism.js';
import {lamps} from './lighting.js';

function scene(ride=4){
  const p=fresh();
  p.owned.fill(1);p.auto=false;p.ride=ride;
  const g=new Battle(p),h=g.hero,camp={};
  g.preview=true;g.mobs=[];g.cooldown=Infinity;g.status.crit=0;g.status.attack=1;
  const add=(dx,dy,boss=false)=>{
    const e=g.spawn({x:h.x+dx,y:h.y+dy},0,boss,10);
    e.camp=camp;e.hp=e.max=1e6;return e;
  };
  const hits=[],damage=g.damage.bind(g);
  g.damage=(e,power,id,impact)=>{
    hits.push({e,power,id,t:g.time,at:impact?.origin});
    damage(e,power,id,impact);
  };
  const cast=(id,target)=>{g.cast(id,target);g.cooldown=Infinity};
  const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/120)};
  const beams=()=>g.fx.filter(f=>f.type==='beam');
  return {g,h,add,cast,tick,beams,hits};
}
function meridian(step=90,copies=15){
  const s=scene(),{g}=s;
  g.p.step=step;g.p.level=160;g.p.owned[26]=copies;g.refresh();
  g.status.crit=0;g.status.attack=1;
  return s;
}
assert.equal(syllabus[26][1],31);
for(const [step,copies,rank] of [[89,15,5],[90,14,4]]){
  const {g,h,add,cast,tick,hits}=meridian(step,copies);
  assert.equal(g.status.points[26],rank);
  cast(26,add(168,0,true));
  assert.ok(!h.state.burst);
  tick(96);
  assert.deepEqual(hits.map(r=>r.power),Array(4).fill(315*artScale(26,rank)));
}
for(let d=0;d<8;d++){
  const {g,h,add,cast,tick,beams,hits}=meridian();
  const a=d*Math.PI/4,along=r=>add(r*Math.cos(a),r*Math.sin(a),r===184);
  const boss=along(184),behind=along(296),base=315*artScale(26,6);
  assert.equal(g.status.points[26],6);
  cast(26,boss);
  assert.match(h.state.title,/절맥/);
  tick(24);
  const first=beams()[0];assert.equal(first.index,0);
  tick(17);assert.equal(beams()[0].index,1);
  tick(20);
  const last=beams()[0];
  assert.equal(last.index,2);assert.ok(last.width>first.width*2);
  assert.ok(h.state.burst);
  tick(54);
  assert.deepEqual(hits.map(r=>r.power),[base,base,base*3]);
  assert.ok(hits.every(r=>r.e===boss));
  assert.equal(behind.hp,behind.max);
  assert.equal(boss.max-boss.hp,2*Math.round(base*1.3)+Math.round(base*3*1.3));
}
{
  const {add,cast,tick,hits}=meridian();
  const lead=add(110,0),block=add(193,0),boss=add(290,0,true);
  lead.hp=1;block.hp=Math.round(315*artScale(26,6))+1;
  cast(26,lead);tick(95);
  assert.deepEqual(hits.map(r=>r.e===lead?'lead':r.e===block?'block':'boss'),['lead','block','block','boss','boss']);
  assert.equal(hits.at(-1).power,hits[0].power*3);
}
{
  // A wider finisher also hits a body just outside the first two shots.
  const {add,cast,tick,hits}=meridian();
  const edge=add(122,24),far=add(128,-38),boss=add(243,0,true);
  edge.r=far.r=10;
  cast(26,boss);tick(96);
  assert.deepEqual(hits.map(r=>r.e===edge?'edge':r.e===boss?'boss':'far'),['boss','boss','edge']);
  assert.equal(far.hp,far.max);
}
{
  const {h,add,cast,tick,hits}=meridian();
  cast(26,add(168,0));tick(27);h.state.cancelled=true;tick(75);
  assert.equal(hits.length,1);
}
{
  const {g,h,add,cast}=meridian();
  g.setLinks([pairs.find(q=>q.id===26)]);
  cast(26,add(180,0));
  assert.equal(h.state.title,'빙화쇄성');assert.ok(!h.state.burst);
}
for(let d=0;d<8;d++){
  const a=d*Math.PI/4,ux=Math.cos(a),uy=Math.sin(a);
  const {add,cast,tick,beams,hits}=scene();
  const along=(r,l=0)=>add(r*ux-l*uy,r*uy+l*ux);
  const line=[124,211,297,389].map(r=>along(r));
  const outside=[along(250,-72),along(260,72),along(590),along(-100)];
  for(const e of line)e.hp=1;
  cast(26,line[0]);tick(17);assert.equal(beams().length,0);
  tick(5);assert.equal(beams().length,1);
  const f=beams()[0];
  assert.ok(Math.abs(Math.sin(f.angle-a))<.04);
  tick(48);
  assert.equal(hits.length,4);
  for(let i=0;i<line.length;i++){
    assert.ok(hits[i].e===line[i],`heading ${d}, enemy ${i}`);assert.equal(hits[i].power,315);
  }
  for(const e of outside)assert.equal(e.hp,e.max);
  assert.equal(f.front,f.ray.length);
}
{
  const {add,cast,tick,beams,hits}=scene();
  const primary=add(131,0),evades=add(422,0),crosses=add(320,94);
  primary.hp=1;
  cast(26,primary);tick(21);
  assert.ok(hits.length===1&&hits[0].e===primary);
  const f=beams()[0],a=f.angle;
  primary.hp=0;evades.y+=90;crosses.y-=94;tick(50);
  assert.ok(hits.at(-1).e===crosses);assert.equal(evades.hp,evades.max);
  assert.equal(f.angle,a);assert.equal(f.hit.size,2);
}
for(let d=0;d<8;d++){
  const a=d*Math.PI/4;
  const {add,cast,tick,beams}=scene();
  const primary=add(Math.cos(a)*124,Math.sin(a)*124);
  cast(2,primary);tick(67);
  const rays=beams();
  assert.equal(rays.length,6);assert.equal(new Set(rays.map(f=>f.angle)).size,6);
  assert.ok(rays.every(f=>f.ray===rays[0].ray));
  assert.equal(rays.at(-1).angle-rays[0].angle>0.44,true);
  assert.ok(rays.every(f=>f.front>0));
  tick(52);
  assert.ok(rays.every(f=>f.hit.has(primary)),`main target at heading ${d}`);
  assert.equal(primary.max-primary.hp,1164);
}
{
  const {add,cast,tick,hits}=scene();
  const near=add(130,0),edge=add(520,105),miss=add(508,205);
  cast(2,near);tick(180);
  assert.equal(hits.filter(x=>x.e===edge).length,1);
  assert.equal(miss.hp,miss.max);
}
// The full fan stays bright long enough to see every colour, with damage
// limited to the first pass even when the afterglows persist.
{
  const {g,add,cast,tick,beams,hits}=scene();
  cast(2,add(116,0));tick(65);
  const sparks=g.fx.filter(f=>f.type==='contact'&&f.kind===2);
  assert.equal(new Set(swordColors).size,6);
  assert.deepEqual(sparks.map(f=>f.index),[0,1,2,3,4,5]);
  tick(24);
  const fan=beams(),lights=lamps(g);
  assert.equal(fan.length,6);
  for(const f of fan){
    assert.equal(f.front,f.ray.length);
    assert.ok(lights.some(l=>l.color===swordColors[f.index]));
  }
  const late=add(175,0);
  tick(29);
  assert.equal(hits.length,6);assert.equal(late.hp,late.max);
  assert.equal(beams().length,0);
}
// Mounted actors point from different heights. The same enemies should be
// in reach, including a target much closer than the end of the hand sprite.
for(let ride=0;ride<4;ride++)for(let d=0;d<8;d++)for(const id of [2,26]){
  const {add,cast,tick,hits,beams}=scene(ride);
  const a=d*Math.PI/4;
  const line=[74,124,211,297].map(r=>add(Math.cos(a)*r,Math.sin(a)*r));
  if(id===26)for(const e of line)e.hp=1;
  cast(id,line[0]);tick(id===26?28:71);
  assert.ok(beams().every(f=>f.view.y<0&&f.view.scale>0));
  tick(52);
  assert.equal(hits.filter(x=>x.e===line[0]).length,id===26?1:6);
  for(const e of line)assert.ok(hits.some(x=>x.e===e),`ride ${ride}, heading ${d}, art ${id}`);
}
{
  const {g,add,cast,tick,hits}=scene();
  const nearest=add(0,82);
  const line=[130,188,248,310].map(x=>add(x,0));
  const best=g.target(26,nearest.camp);
  assert.ok(line.includes(best));
  cast(26,best);tick(72);
  assert.equal(hits.length,4);assert.equal(nearest.hp,nearest.max);
  assert.ok(hits.every(hit=>hit.e===line[0]));
}
{
  const {g,add,cast,tick,hits}=scene();
  const behind=add(205,0),boss=add(155,0,true),weak=add(120,0);
  weak.hp=1;
  assert.ok(g.target(26)===boss);
  cast(26,boss);tick(85);
  assert.deepEqual(hits.map(h=>h.e===weak?'weak':h.e===boss?'boss':'other'),['weak','boss','boss','boss','boss']);
  assert.equal(behind.hp,behind.max);
  assert.equal(boss.max-boss.hp,4*Math.round(315*1.3));
}
{
  const {add,cast,tick,hits}=scene();
  const front=add(110,0),rear=add(190,0);
  front.hp=400;cast(26,front);tick(90);
  assert.equal(hits.length,2);assert.equal(rear.hp,rear.max);
}
for(const id of [2,26]){
  const {g,add,cast,tick,beams,hits}=scene();
  cast(id,add(250,0));tick(9);g.request(dashId);g.cooldown=Infinity;tick(180);
  assert.equal(beams().length,0);assert.equal(hits.length,0);
}
{
  const {g,h,add,cast,tick,hits}=scene();
  const e=add(105,0),boss=add(170,0,true),before=boss.x; // bosses resist the pull
  for(let i=2;i<6;i++)add(i*73,91);
  cast(40,e);tick(18);
  const f=g.fx.find(x=>x.type==='whirlwind');
  assert.equal(handForm(h.state,g.time).sheet,'kick');
  const times=new Set();
  let side=0,x=f.x;
  for(let j=0;j<199;j++){
    tick();side=Math.max(side,Math.abs(e.y-h.y));
    assert.ok(f.x>=x);x=f.x;
    for(const hit of hits)if(hit.t===g.time){
      assert.equal(hit.at.x,f.x);assert.equal(hit.at.y,f.y);
      times.add(hit.t);
    }
  }
  assert.ok(side>9);assert.equal(before,boss.x);
  assert.equal(times.size,5);assert.ok(!g.fx.includes(f));
  assert.equal(f.x,h.x+433);
  const front=orbit(.65,Math.PI/2+.16,1,0),back=orbit(.65,Math.PI*1.5+.16,1,0);
  assert.ok(front.depth>0&&front.x<0&&back.depth<0&&back.x>0);
}
// Opening techniques use normal combat displacement and boss immunity.
for(const id of [18,19,20])for(const boss of [true,false]){
  const {add,cast,tick,hits}=scene();
  const lead=add(140,0,boss),x=lead.x;
  cast(id,lead);tick(150);
  const power=e=>hits.filter(h=>h.e===e).map(h=>h.power);
  assert.deepEqual(power(lead),id===18?[78,78]:id===19?[102]:[56,56,84]);
  if(boss){assert.equal(lead.x,x);continue}
  if(id===18)assert.ok(lead.x<x-45);
  if(id===19)assert.ok(lead.x>x+80);
}
{
  const {add,cast,tick,hits}=scene();
  const group=[112,135,237,369,490,611].map(x=>add(x,0));
  cast(21,group[0]);tick(160);
  // First bloom hits two. Do not waste a hop on the second victim.
  assert.deepEqual(group.map(e=>hits.filter(h=>h.e===e).length),[1,1,1,1,1,0]);
}
// Rushes and delayed strikes must use actual positions, including a moving mark.
{
  const {h,add,cast,tick,hits,g}=scene();
  const e=add(190,0);
  cast(22,e);tick(26);
  assert.ok(h.x>e.x&&h.guard>g.time);
  assert.equal(hits.length,1);
}
{
  const {h,add,cast,tick,hits}=scene();
  const e=add(167,0),x=e.x;
  cast(23,e);tick(23);
  assert.equal(hits.length,0);
  tick(13);assert.equal(hits.length,1);
  assert.ok(Math.abs(h.x-x)<75);
  tick(38);assert.ok(e.x>x+100);assert.equal(hits.length,1);
}
{
  const {add,cast,tick,hits}=scene();
  const center=add(180,0),edge=add(260,80);
  cast(24,center);tick(96);
  assert.deepEqual(hits.filter(hit=>hit.e===center).map(hit=>hit.power),[121,181.5]);
  assert.deepEqual(hits.filter(hit=>hit.e===edge).map(hit=>hit.power),[121]);
}
{
  const {add,cast,tick,hits}=scene();
  const e=add(127,0),rear=add(480,0);
  cast(25,e);tick(50);assert.equal(hits.length,1);
  e.x+=210;tick(104);
  assert.equal(hits.filter(hit=>hit.e===e).length,3);
  assert.equal(hits.filter(hit=>hit.e===rear).length,1);
}
// Ice breaks once at expiry and cannot re-freeze or affect bosses.
{
  const {add,cast,tick,hits,g}=scene();
  const frozen=add(154,0),boss=add(198,65,true);
  cast(27,frozen);tick(61);
  assert.ok(frozen.frozen>g.time&&!boss.frozen);
  tick(100);
  assert.deepEqual(hits.filter(x=>x.e===frozen).map(x=>x.power),[225,90]);
  assert.equal(frozen.frozen,0);
  assert.equal(hits.filter(x=>x.e===boss).length,1);
}
{
  const {add,h,cast,tick,hits}=scene();
  const center=add(125,0),wing=add(115,183);
  cast(28,center);tick(62);
  assert.ok(wing.y-h.y<100);
  tick(30);assert.equal(hits.filter(x=>x.e===wing).length,2);
}
for(const early of [false,true]){
  const {g,add,cast,tick,hits}=scene();
  const e=add(122,0);
  cast(29,e);tick(early?44:86);
  g.hurtHero(5,e);g.hurtHero(5,e);tick(39);
  assert.deepEqual(hits.map(x=>x.power),[168,early?252:168]);
}
{
  const {add,cast,tick,hits}=scene();
  cast(30,add(223,0,true));tick(201);
  assert.deepEqual(hits.map(x=>Math.round(x.power*10)),[2430,2673,2916,3159]);
}
// Healing is capped per pulse and arrives with the returning wisps.
for(const count of [0,1,4]){
  const {g,h,add,cast,tick}=scene();
  g.status.max=1000;h.hp=400;
  const e=add(178,0);
  for(let i=1;i<count;i++)add(160,i*33);
  cast(31,e);tick(28);
  if(!count)e.hp=0;
  tick(20);assert.equal(h.hp,400);
  tick(161);assert.equal(h.hp,count===0?400:count===1?490:510);
}
for(const count of [1,10]){
  const {add,cast,tick,hits}=scene();
  const group=Array.from({length:count},(_,i)=>add(100+i*52,0));
  cast(32,group[0]);tick(172);
  assert.equal(new Set(hits.map(hit=>hit.e)).size,Math.min(count,8));
  assert.equal(hits.length,Math.min(count,8));
  assert.equal(hits.at(-1).power,378*1.6);
  assert.equal(hits.filter(hit=>hit.power>378).length,1);
}
{
  const {add,cast,tick,hits}=scene();
  const close=add(105,0),far=add(364,0);
  cast(33,close);tick(150);
  assert.equal(hits.filter(hit=>hit.e===close).length,6);
  assert.equal(hits.filter(hit=>hit.e===far).length,1);
}
{
  const {h,add,cast,tick,hits}=scene();
  const e=add(165,0),x=e.x,y=h.y;
  cast(34,e);tick(37);assert.ok(h.y<y);
  tick(15);assert.ok(h.y>y);
  tick(108);assert.equal(hits.length,6);
  assert.ok(e.x>x+90&&Math.cos(h.angle)>.95);
}
{
  const {add,cast,tick,hits}=scene(),e=add(180,0),x=e.x;
  cast(35,e);tick(150);
  assert.equal(hits.length,3);
  assert.ok(e.x>x+100);
}
{
  const {add,cast,tick,hits}=scene();
  cast(36,add(180,0));tick(200);
  assert.equal(new Set(hits.map(hit=>hit.at.x)).size,7);
  assert.equal(hits[6].power,hits[0].power*1.9);
}
{
  const {add,cast,tick,hits}=scene(),e=add(180,0);
  cast(37,e);tick(234);
  const late=add(180,0);
  tick(36);
  assert.deepEqual(hits.filter(hit=>hit.e===e&&hit.power>=116).map(hit=>hit.power),[116,116,116,116,116,203]);
  assert.equal(hits.find(hit=>hit.e===late).power,116);
}
for(const side of [-1,1]){
  const {add,cast,tick,hits}=scene(),e=add(side*180,0),x=e.x;
  cast(38,e);tick(85);
  assert.equal(e.x,x);
  tick(70);
  assert.equal(hits.length,2);
  assert.ok(hits[1].t-hits[0].t>=.31);
  assert.ok((e.x-x)*side>90);
}
{
  const {add,cast,tick,hits}=scene();
  cast(39,add(180,0,true));tick(300);
  assert.equal(hits.length,7);
  assert.ok(hits.slice(0,6).every(h=>h.power===132));
  assert.ok(Math.abs(hits[6].power-132*.33*6)<.001);
  assert.ok(hits[6].t-hits[0].t>=.62);
}
{
  const {add,cast,tick,hits}=scene();
  const e=add(150,0),x=e.x;
  cast(40,e);tick(230);
  assert.deepEqual(hits.map(h=>h.power),[205,205,205,205,287]);
  assert.ok(e.x>x+200);
}
{
  const {add,cast,tick,hits}=scene();
  const near=add(180,0),far=add(410,0);
  cast(41,near);tick(180);
  assert.deepEqual(hits.map(h=>h.e),[near,far]);
  assert.ok(hits[1].t-hits[0].t>.17);
  assert.equal(hits[0].power,hits[1].power*1.35);
}
{
  const {add,cast,tick,hits}=scene();
  const boss=add(180,0,true),edge=add(360,0);
  cast(42,boss);tick(34);
  boss.hp=0;tick(200);
  assert.deepEqual(hits.map(h=>h.e),[boss,edge,edge,edge,edge]);
  assert.equal(hits[4].power,201*1.65);
}
for(const boss of [false,true]){
  const {add,cast,tick,hits}=scene(),e=add(174,0,boss);
  cast(43,e);tick(137);
  assert.equal(hits.length,4);
  assert.equal(hits[3].power,boss?277:277*1.55);
  assert.ok(!e.frozen);
}
{
  const {add,cast,tick,hits}=scene(),center=add(230,0),rim=add(230,252);
  cast(44,center);tick(79);
  assert.deepEqual(hits.map(h=>h.e),[center]);
  tick(40);
  assert.deepEqual(hits.map(h=>h.e),[center,rim]);
  assert.ok(hits[1].t-hits[0].t>=.12);
}
{
  const {add,cast,tick,hits}=scene(),center=add(230,0),rim=add(230,187);
  const y=rim.y,origin={x:center.x,y:center.y};
  cast(45,center);tick(182);
  assert.ok(rim.y<y-80);
  const late=add(230,-120);
  tick(20);
  const petals=hits.filter(h=>h.e===center&&h.power>=230);
  assert.equal(petals.length,5);
  assert.ok(petals.slice(1).every((h,i)=>Math.hypot(h.at.x-origin.x,h.at.y-origin.y)<
    Math.hypot(petals[i].at.x-origin.x,petals[i].at.y-origin.y)));
  assert.equal(petals[4].power,230*1.56);
  assert.equal(hits.find(h=>h.e===late).power,230);
}
{
  const {add,cast,tick,hits}=scene(),first=add(180,0),next=add(380,0);
  cast(46,first);tick(30);
  first.hp=0;tick(190);
  assert.equal(hits.length,8);
  assert.equal(hits[0].e,first);
  assert.ok(hits.slice(1).every(h=>h.e===next));
  assert.equal(hits[7].power,142*1.85);
}
// Late finishers count contacts per target, never the cast's global beat.
for(const [id,base,count,final] of [[51,1360,4,1972],[54,53,8,106]]){
  const {add,cast,tick,hits}=scene(),boss=add(130,0,true);
  cast(id,boss);tick(id===51?290:185);
  const late=add(105,0);
  tick(60);
  assert.deepEqual(hits.filter(x=>x.e===boss).map(x=>x.power),[...Array(count-1).fill(base),final]);
  assert.deepEqual(hits.filter(x=>x.e===late).map(x=>x.power),[base]);
}
{
  const {add,cast,tick,hits}=scene(),near=add(55,0,true),far=add(245,0,true);
  cast(52,far);tick(34);
  const late=add(-155,0); // Relative to the hero after the 300-unit dash.
  tick(60);
  assert.deepEqual(hits.map(x=>x.e===near?'near':x.e===late?'late':'far'),['near','far','far','late','near']);
  assert.deepEqual(hits.map(x=>x.power),[112,112,168,112,168]);
}
{
  const {add,cast,tick,hits}=scene(),boss=add(200,0,true),mob=add(50,0);
  const anchor=boss.x,start=mob.x;
  cast(53,boss);tick(70);
  assert.ok(mob.x>start&&mob.x<anchor);
  tick(310);
  assert.equal(boss.x,anchor);
  assert.equal(hits.filter(x=>x.e===boss).length,9);
}
console.log('One piercing ray, six angles, all eight directions, moving targets, rotating wind and five hit windows OK');
