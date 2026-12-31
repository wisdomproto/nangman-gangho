// Follow-up strikes stay with the original cast, even when another skill
// starts before they land. Never carry an attack into the next gate wave.
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const live=(g,e,camp)=>e.hp>0&&!(e.seal>g.time)&&e.camp===camp;
// In open-field hunts a high-level attack may wipe out a camp long
// before its last volley. Only pursue nearby packs already in combat.
export function pursuitCamp(g,camp,origin,range){
  if(!g.hunt||g.preview||g.lane||!camp||camp.live>0)return camp;
  let next=camp,best=421;
  for(const e of g.mobs){
    if(!e.home||!e.camp?.awake||!e.camp.live||e.hp<=0||e.seal>g.time)continue;
    const d=dist(g.hero,e);
    if(d<best&&dist(origin,e)<=range){next=e.camp;best=d}
  }
  return next;
}
function field(g,action){
  const group=g.lane?.group,camp=action.target.camp;
  const later=(delay,fn)=>g.event(delay,()=>{
    if(g.state==='fight'&&(!action.cancelled||action.releaseAt!=null)&&group===g.lane?.group)fn();
  });
  const targets=(p,r)=>g.mobs.filter(e=>live(g,e,camp)&&dist(e,p)<=r+e.r);
  const show=(kind,p,span,extra)=>g.visual('transcend',p,span,{kind,group,...extra});
  return {later,targets,show};
}
export function skyBlades(g,act,origin,base){
  const {later,show}=field(g,act);
  let camp=act.target.camp;
  const focus={x:origin.x+Math.cos(act.a)*168,y:origin.y+Math.sin(act.a)*100};
  const sky={x:focus.x,y:focus.y-254};
  later(.87,()=>show('sky',sky,2.42));
  for(let round=0;round<6;round++){
    const used=new Set();
    for(let j=0;j<4;j++)later(1.22+round*.305+j*.045,()=>{
      camp=pursuitCamp(g,camp,origin,525);
      const list=g.mobs.filter(e=>live(g,e,camp)&&dist(e,origin)<=525+e.r);
      if(!list.length)return;
      // Distribute successive ranks across a crowd. A solitary boss
      // receives every blade, including the heavier final four.
      const offset=(round*4+j)%list.length;
      let e=list[offset];
      for(let k=1;used.has(e)&&k<list.length;k++)e=list[(offset+k)%list.length];
      used.add(e);
      const theta=round*.74+j*Math.PI/2;
      const from={x:sky.x+Math.cos(theta)*194,y:sky.y+Math.sin(theta)*42};
      const span=.315+.046*Math.sin(theta),last=round===5;
      const blade=show('blade',from,span,{enemy:e,theta,last});
      later(span,()=>{
        // A fallen target leaves the sword to strike empty ground.
        blade.done=true;
        const point={x:e.x,y:e.y};
        show('impale',point,.38,{last});
        if(!live(g,e,camp)||!g.mobs.includes(e)||dist(e,origin)>600+e.r)return;
        g.damage(e,base*(last?1.5:1),48,{origin:from,glance:!last,last});
      });
    });
  }
}
export function refract(g,act,ray,art,power){
  const {later,targets,show}=field(g,act);
  const tips=Array.from({length:art.pulses},(_,j)=>{
    const a=ray.angle+art.spread*(2*j/(art.pulses-1)-1);
    return {x:ray.x+ray.length*Math.cos(a),y:ray.y+ray.length*Math.sin(a)};
  });
  // Lock the focus once the last colour pierces. Enemies may move into
  // or out of the blast before the returning threads meet.
  later(.31,()=>{
    const ux=Math.cos(ray.angle),uy=Math.sin(ray.angle);
    const list=targets(ray,ray.length).filter(e=>{
      const dx=e.x-ray.x,dy=e.y-ray.y,along=dx*ux+dy*uy;
      return along>=0&&Math.abs(dx*uy-dy*ux)<=along*Math.tan(art.spread)+e.r+art.width;
    });
    const mark=list.find(e=>e.boss)||list.find(e=>e===act.target)||list[0]||act.target;
    const p={x:mark.x,y:mark.y};
    show('focus',p,.405,{tips});
    later(.405,()=>{
      show('prism',p,.535);
      for(const e of targets(p,151))g.damage(e,power*2.4,2,{origin:p,link:act.link?.name,last:true});
    });
  });
}
export function inferno(g,act,points,radius,power){
  const {later,show}=field(g,act);
  for(const p of points)show('flame',p,2.44,{under:true,radius,index:p.index});
  for(let j=1;j<=5;j++)later(.4*j,()=>{
    for(const e of g.mobs){
      const visitor=g.hunt&&!g.lane&&!g.preview&&e.home&&e.camp?.awake;
      if(!live(g,e,visitor?e.camp:act.target.camp))continue;
      let count=0;
      for(const p of points)if(dist(e,p)<=radius+e.r&&++count===2)break;
      if(count)g.damage(e,power*.24*count,3,{periodic:true,suns:count});
    }
  });
}
export function apparition(g,act){
  const {show}=field(g,act);
  show('lord',g.hero,act.wind+.67,{under:true,behindCaster:true,wind:act.wind,hero:g.hero,casting:act});
}
export function crush(g,act,point,power){
  const {show,targets}=field(g,act);
  act.incarnateAt=point;
  show('wrath',point,.74,{dir:act.a});
  for(const e of targets(point,300))g.damage(e,power*2.1,50,{origin:point,glance:true});
}
