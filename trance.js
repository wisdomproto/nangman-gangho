import {launchSweep} from './field-events.js';

// Combat time is authoritative for the meter, pose, projectile and hit.
export const tranceSpan=7;
export const tranceStyles=[
  {name:'청풍난무',color:'#70ffd2',gap:.52,count:2,flight:.20,sound:0},
  {name:'만검천류',color:'#67eaff',gap:.49,count:4,flight:.24,sound:48},
  {name:'맹호열천',color:'#ff962c',gap:.55,count:2,flight:.18,sound:44},
  {name:'구천뇌부',color:'#d19aff',gap:.73,count:3,flight:.35,sound:41}
];
export const newTrance=()=>({charge:0,active:null});
export const tranceAllowed=g=>!g.preview&&(!g.trial||!!g.endless)&&g.state==='fight';
export function buildMomentum(g){
  const m=g.trance;
  if(m.active||m.charge>=100||!tranceAllowed(g))return;
  let gain=g.combo>=10?4:g.combo>=4?3:2;
  // Early boss gates only contain twenty regular opponents. Clearing all
  // three packs must still leave a manual burst for the boss.
  if(g.lane&&g.elite&&!g.trial){
    const [first,second,third]=g.lane.groups;
    gain=Math.max(gain,Math.ceil(100/(first+second+third)));
  }
  m.charge=Math.min(100,m.charge+gain);
}

const live=(g,e)=>e.hp>0&&!e.ore&&!(e.seal>g.time)&&!(e.wake>g.time);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const eligible=(g,e)=>live(g,e)&&distance(g.hero,e)<(g.lane?370:315)+e.r;
function nearby(g){
  const h=g.hero;
  return g.mobs.filter(e=>eligible(g,e)).sort((a,b)=>distance(h,a)-distance(h,b));
}
export function unleash(g){
  if(!tranceAllowed(g)||g.trance.active||g.trance.charge<100||g.hero.hp<=0||
    g.lane?.entry>g.time||g.lane?.parry||g.lane?.finishing||g.lane?.fury||g.lane?.riposte)return false;
  const h=g.hero,t=g.time,path=g.p.path,first=nearby(g)[0];
  g.trance.charge=0;
  g.trance.active={path,at:t,until:t+tranceSpan,next:t+.28,beat:t+.28,volley:0,shots:[],
    face:first?angle(h,first):h.angle,group:g.lane?.group};
  // Leave ongoing casts intact. The opening stance takes priority over a new basic swing.
  g.cooldown=Math.max(g.cooldown,t+.5);
  if(!g.reducedMotion){g.hold=Math.max(g.hold,.072);g.shake=Math.max(g.shake,3)}
  launchSweep(g);
  g.sound('cast',tranceStyles[path].sound,0);
  return true;
}

// The same blade / charm sockets feed the orbit in the renderer and the
// start of the flight. No jump from the halo back to the caster's feet.
export function socket(path,h,t,i,ride){
  const y=h.y-(ride===4?40:62);
  if(path===1){
    const a=(i%9-4)*.365+.09*Math.sin(t*4+i),d=(i<9?88:129)+6*Math.cos(t*5+i);
    return {x:h.x+Math.sin(a)*d,y:y-10-Math.cos(a)*d*.81,dir:a-Math.PI/2};
  }
  const a=i*Math.PI/4+t*2.4;
  return {x:h.x+91*Math.cos(a),y:y-22+54*Math.sin(a)+12*Math.sin(3*a-t*2),dir:.34*Math.sin(i+3*t)};
}

// Split a sword fan or thunder volley across the formation. Never skip
// the nearest threat, even if only the back line has room to spread out.
function spread(list,n){
  const picks=[list.shift()];
  while(picks.length<n&&list.length){
    let best=-Infinity,index=0;
    for(let i=0;i<list.length;i++){
      let score=Infinity;
      for(const e of picks)score=Math.min(score,distance(list[i],e));
      if(score>best){best=score;index=i}
    }
    picks.push(list.splice(index,1)[0]);
  }
  return picks;
}
function volley(g,a,final){
  const {path}=a,s=tranceStyles[path],list=nearby(g),h=g.hero;
  if(!list.length)return false;
  const n=s.count*(final?2:1),v=a.volley++;
  const picks=path===1||path===3?spread(list,n):list;
  if(final)a.finale=g.time;
  a.face=angle(h,picks[0]);a.beat=g.time;
  for(let i=0;i<n;i++){
    const target=picks[i%picks.length],dir=angle(h,target),side=(v+i)%2?1:-1;
    const mark=(v*5+i*(path===1?5:3))%(path===1?18:8);
    const delay=i*(path===2?.135:path===3?.073:.051)*(final?.7:1);
    const start=g.time+delay;
    a.shots.push({target,mark,side,dir,start,from:null,final,order:i,hit:start+s.flight,
      x:target.x,y:target.y,done:false});
  }
  g.sound('cast',s.sound,a.face);
  return true;
}
function impact(g,a,z){
  const {path}=a,e=z.target;
  const radius=[74,62,94,82][path]*(z.final?1.33:1);
  const strength=[21,25,32,25][path]*(1+Math.min(g.p.level,200)*.016)*(z.final?1.65:1);
  // One direct strike, then a smaller splash at the actual point of impact.
  // Keep the damage of overlapping volleys bounded against an isolated boss.
  let remaining=8,contact=false;
  for(const m of g.mobs){
    if(!live(g,m)||m!==e&&(remaining<=0||distance(m,z)>radius+m.r*.5))continue;
    if(m!==e)remaining--;
    contact=true;
    const power=strength*(m===e?1:.56)*(m.boss?.32:1);
    g.damage(m,power,-1,{discipline:true,credit:'trance',dir:m===e?z.dir:angle(z,m),last:z.final});
  }
  if(contact)g.sound('impact',tranceStyles[path].sound,z.x-g.hero.x);
  z.done=true;
  if(!g.reducedMotion&&z.order===0)g.shake=Math.max(g.shake,z.final?6:path===2?3:1.6);
}
export function stepTrance(g){
  const a=g.trance.active,t=g.time;
  if(!a)return;
  if(t>=a.until||!tranceAllowed(g)){g.trance.active=null;return}
  if(a.group!==g.lane?.group){
    a.shots.length=0;a.group=g.lane.group;
  }
  // Even the last staggered talisman needs .61 s to land, plus time
  // for its last flash to fade before the seven-second cutoff.
  if(t>=a.next&&t<=a.until-.82){
    const final=t>=a.until-1.05;
    if(volley(g,a,final))a.next=final?a.until:Math.min(t+tranceStyles[a.path].gap,a.until-1.05);
    else a.next=t+.075;
  }
  for(let j=a.shots.length-1;j>=0;j--){
    const z=a.shots[j];
    if(t>=z.hit+.43){a.shots.splice(j,1);continue}
    if(z.done||t<z.start)continue;
    if(!z.from){
      const h=g.hero;
      z.from=a.path===1||a.path===3?socket(a.path,h,t-a.at,z.mark,g.p.ride):
        {x:h.x+Math.cos(z.dir)*19,y:h.y-(g.p.ride===4?42:63)+Math.sin(z.dir)*16,dir:z.dir};
    }
    if(!live(g,z.target)){
      // Prefer a nearby replacement early. A late miss still strikes the
      // ground where the victim fell, without teleporting to another pack.
      if(z.hit-t>.1){
        let best=108;
        for(const m of g.mobs)if(eligible(g,m)&&distance(m,z)<best){z.target=m;best=distance(m,z)}
      }
    }
    if(live(g,z.target)){
      z.x=z.target.x;z.y=z.target.y;z.dir=angle(z.from,z);
    }
    if(t>=z.hit)impact(g,a,z);
  }
}
