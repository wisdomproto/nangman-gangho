import {launchWind} from './whirlwind.js';
import {erupt} from './rupture.js';
import {summon} from './volley.js';
import {techniques,meteorFlight} from './codex.js';
import {artScale} from './masters.js';

const tau=Math.PI*2,unit=x=>Math.min(1,Math.max(0,x));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const point=({x,y})=>({x,y});
const offset=(p,a,d)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
const alive=(g,e)=>e&&e.hp>0&&!(e.seal>g.time)&&g.mobs.includes(e);

export const seeking=new Set([30,38,39,42,46,48,51]);
const mobile=new Set([22,23,34,52]);
export const canPursue=id=>id===26||seeking.has(id)||mobile.has(id);
const colors=['#55efff','#ffc74b','#ff5926','#ff6bc2','#52faff','#ff9532',
 '#89aaff','#47cfff','#ff328b','#90e6ff','#fff289','#ffac41',
 '#23dfff','#b048ff','#ffe62c','#ff76da','#5aff92','#ffcf4f',
 '#84adff','#ff6930','#6aeaff','#acff34','#3af8cf','#ffb31c',
 '#c778ff','#6ecfff','#ff4912','#ff4380','#b170ff','#48ef98',
 '#afdfff','#ff793f','#ff4389','#ffc856','#62ecff','#b39aff'];
export const tint=id=>colors[id-18];
export const sheets=Array.from({length:6},(_,i)=>'master'+(i+1));
export const spiritSheet='spirit-motion';

// A redirect gets a new curve starting with the current velocity. The skill
// keeps its deadline, so it cannot wander indefinitely or jump across waves.
function curve(f,to,time,seconds,bend,turn=false){
  f.from=point(f);f.start=time;f.flight=seconds;f.aim=to;
  const d=distance(f,to),dir=angle(f,to),tangent=turn?f.dir:dir+bend;
  f.control=offset(f,tangent,Math.min(255,d*(.42+.28*Math.abs(bend))));
}
export function stepArt(g,f){
  if(f.done)return;
  if(f.follow){Object.assign(f,point(f.follow));return}
  if(!f.aim)return;
  if(f.wave!==g.lane?.group){f.done=true;return}
  const t=g.time;
  if(f.seek&&!alive(g,f.aim)){
    const next=f.seek(f);
    if(!next){f.done=true;return}
    const reach=distance(f,next);
    const seconds=Math.min(f.at+f.duration-t-.01,.11+reach/940);
    if(seconds<.045||reach>seconds*1650){f.done=true;return}
    curve(f,next,t,seconds,0,true);
  }
  const s=unit((t-f.start)/f.flight);
  const a=f.from,b=f.control,c=f.aim;
  let x=(1-s)**2*a.x+2*s*(1-s)*b.x+s*s*c.x;
  let y=(1-s)**2*a.y+2*s*(1-s)*b.y+s*s*c.y;
  if(f.orbit){
    const w=f.orbit*Math.sin(Math.PI*s),theta=f.axis+Math.PI*s*Math.sign(w);
    x+=w*Math.cos(theta);y+=w*Math.sin(theta);
  }
  if(f.trail&&t-f.lastSample>=.016){
    f.trail.unshift({x:f.x,y:f.y,dir:f.dir,phase:f.phase||0});f.lastSample=t;
    if(f.trail.length>5)f.trail.pop();
  }
  const previous=point(f);
  if(distance(f,{x,y})>.001)f.dir=Math.atan2(y-f.y,x-f.x);
  f.x=x;f.y=y;f.phase=s;
  f.onMove?.(previous,f);
  if(s>=1){
    f.done=true;f.onLand?.(c,f.dir);
  }
}

export function castArt(g,id,target){
  const art=techniques[id],h=g.hero,dir=angle(h,target),wave=g.lane?.group;
  const act=g.stance(id,target,dir,art.wind,id===34?art.span:Math.max(.20,art.hold));
  if(id===34)h.combo=act;
  const base=art.power*artScale(id,g.status.points[id]),r=art.radius;
  const bank=new Map();
  const later=(dt,fn)=>g.event(dt,()=>{if(wave===g.lane?.group&&g.state==='fight')fn()});
  const strike=(e,origin,impact={})=>{
    if(!e||e.hp<=0||e.seal>g.time)return false;
    const n=bank.get(e)||0;if(n>=art.hits)return false;
    bank.set(e,n+1);
    g.damage(e,base,id,{origin,last:n+1===art.hits,...impact});return true;
  };
  const disc=(p,radius,impact)=>{
    let n=0;
    for(const e of g.mobs)if(distance(p,e)<=radius+.5*e.r&&strike(e,p,impact))n++;
    return n;
  };
  const nearest=(p,reach,avoid=null)=>{
    let next,best=Infinity;
    for(const e of g.mobs){
      if(e.hp<=0||e.seal>g.time||e.camp!==target.camp||avoid?.has(e))continue;
      const d=distance(p,e);
      if(d<best&&d<=reach+e.r){next=e;best=d}
    }
    return next;
  };
  const heal=fraction=>{
    const amount=Math.min(g.status.max-h.hp,Math.round(g.status.max*fraction));
    if(amount>0){h.hp+=amount;g.text(h,'+'+amount,'heal')}
  };
  const size=2*r+18;
  const show=(p,width=size,duration=.48,extra={})=>
    g.visual('rite',p,duration,{id,size:width,dir,spin:0,...extra});
  // Centre the hit on the bright frame. Independent outer fragments coast
  // beyond that instant, even after the target has disappeared.
  const burst=(p,width=size,duration=.55,extra={})=>{
    show(p,width,duration,{burst:true,...extra});
    if(id>=36)show(p,width*.62,duration*.77,{id:id%2?53:52,accent:true,spin:.35,under:extra.under});
  };
  const fly=(from,to,seconds,width,opts={})=>{
    const f=show(from,width,seconds+(opts.seek?.58:.035),{
      wave,trail:[],lastSample:g.time,dir:angle(from,to),...opts});
    curve(f,to,g.time,seconds,opts.bend||0);return f;
  };
  const path=(from,to,width,hitSet)=>{
    const x=to.x-from.x,y=to.y-from.y,q=x*x+y*y||1;
    for(const e of g.mobs){
      if(e.hp<=0||hitSet.has(e))continue;
      const k=unit(((e.x-from.x)*x+(e.y-from.y)*y)/q);
      if(Math.hypot(e.x-from.x-k*x,e.y-from.y-k*y)<=width+e.r*.42){
        hitSet.add(e);strike(e,from,{dir:angle(from,to)});
      }
    }
  };
  const stream=(from,to,seconds,width,bend=0,after)=>{
    const hit=new Set();
    return fly(from,to,seconds,width*2.6,{bend,onMove:(a,b)=>path(a,b,width,hit),onLand:after});
  };
  const pulses=(count,period,fn)=>{
    fn(0);
    for(let i=1;i<count;i++)later(i*period,()=>fn(i));
  };
  const fan=id===48?summon(g,act,art,disc):null;
  const link=(from,to,row,duration)=>g.visual('current',{x:(from.x+to.x)/2,y:(from.y+to.y)/2},duration,
    {dir:angle(from,to),len:distance(from,to),row,under:row===0});
  later(art.wind,()=>{
    if(act.cancelled)return;
    const start=point(h),enemy=alive(g,target)?target:nearest(h,art.range);
    if(!enemy&&canPursue(id)){if(fan)fan.done=true;return}
    const p=point(enemy||target),a=angle(start,p),side=a+Math.PI/2;
    const hand=offset(start,a,Math.min(36,distance(start,p)*.42));
    const end=offset(start,a,art.range+74);
    g.sound('cast',id,a);
    switch(id){
      case 18:
        stream(hand,end,.32,r,.36,()=>stream(end,h,.38,r,.36));break;
      case 19:
        stream(hand,end,.42,r);break;
      case 20:
        pulses(3,.106,j=>{
          show(offset(start,a,85),236,.31,{turn:(j-1)*.37,mirror:!!(j%2)});
          for(const e of g.mobs)if(distance(start,e)<=r+e.r&&Math.cos(angle(start,e)-a)>.39)strike(e,start,{dir:a});
        });break;
      case 21:case 32:{
        const visited=new Set(),limit=id===21?4:8;
        const chain=(from,to,n)=>{
          if(!to||n>=limit)return;
          visited.add(to);
          const dest=point(to);
          if(id===32){
            const mid={x:(from.x+dest.x)/2,y:(from.y+dest.y)/2};
            show(mid,distance(from,dest)+40,.235,{dir:angle(from,dest),bolt:true,rotate:true});
          }else show(dest,163,.40,{spin:.8});
          later(id===32?.066:.118,()=>{
            if(id===32)strike(to,from);else disc(dest,r);
            chain(dest,nearest(dest,id===32?r:187,visited),n+1);
          });
        };
        chain(hand,enemy,0);break;
      }
      case 22:case 23:{
        const reach=distance(start,p)+(id===22?-32:48);
        const dest=offset(start,a,Math.max(0,reach));g.contain(dest);
        const length=distance(start,dest),span=id===22?.108:.177;
        h.dash={...start,a,at:g.time,reach:length,span};
        h.guard=Math.max(h.guard,g.time+span+.06);
        if(id===23)stream(start,dest,span,r);else show(start,143,.31,{spin:-1.6});
        later(span,()=>{burst(dest,size,.39,{spin:id===22?1.6:0});disc(dest,r,{dir:a})});
        break;
      }
      case 24:
        pulses(2,.17,j=>{
          const b=a+(j?-1:1)*.76;
          show(p,302,.38,{turn:j?.25:-.25});
          path(offset(p,b,-r),offset(p,b,r),66,new Set());
        });break;
      case 40:
        launchWind(g,start,end,art,disc,later);break;
      case 25:case 31:case 37:case 47:{
        const center=id===47?h:p;
        if(id===47){h.guard=Math.max(h.guard,g.time+2);h.shieldUntil=g.time+2}
        const period=(art.span-.36)/(art.hits-1);
        pulses(art.hits,period,j=>{
          const k=j/(art.hits-1),last=j===art.hits-1;
          const at=point(center);
          const rad=r*(id===25?.6+.4*k:1);
          burst(at,rad*(id===47?1.3:2),period+.29,{spin:[25,31,37].includes(id)?1:0,follow:id===47?h:null});
          later(.087,()=>{
            const pull=id===31&&!last;
            const hits=disc(at,rad,{pull,last});
            if(hits&&id===31)heal(.02);

          });
        });break;
      }
      case 49:{
        const seen=new Set();
        function blaze(at,j){
          const last=j===art.hits-1;
          burst(at,r*(last?2.35:1.85),.58,{rise:true,mirror:!!(j%2)});
          later(.09,()=>{if(disc(at,r*(last?1.18:1),{last})&&!j)heal(.15)});
          if(last)return;
          later(.145,()=>{
            const to=nearest(at,art.range,seen)||nearest(at,art.range);
            if(!to)return;
            seen.add(to);
            const sign=j%2?-1:1;
            fly(at,to,.35,189,{bend:sign*.62,seek:f=>nearest(f,art.range),axis:-Math.PI/2,
              orbit:sign*79,onLand:e=>blaze(point(e),j+1)});
          });
        }
        if(enemy)seen.add(enemy);
        blaze(p,0);break;
      }
      case 51:{
        const seek=f=>g.mobs.find(e=>e.boss&&e.camp===target.camp&&alive(g,e)&&distance(f,e)<art.range)||nearest(f,art.range);
        function rush(from,to,j){
          if(!to)return;
          const last=j===art.hits-1,sign=j%2?1:-1;
          const seconds=j?.566:Math.min(.67,.21+distance(hand,to)/1260);
          fly(from,to,seconds,last?286:222,{bend:sign*.48,seek,
            orbit:j?sign*(last?199:166):0,axis:a+1.74*j,onLand:e=>{
              const pos=point(e),radius=r*(last?1.16:.78);
              burst(pos,radius*1.96,last?.73:.49,{impact:last,mirror:sign>0});
              disc(pos,radius,{last});
              if(!last)later(.103,()=>rush(pos,seek(pos),j+1));
            }});
        }
        rush(hand,enemy,0);break;
      }
      case 30:case 38:case 39:{
        const marked=new Set(),count=id===38?1:art.hits;
        const seek=f=>nearest(f,art.range);
        pulses(count,id===39?.135:.075,j=>{
          // The aimed enemy (including a boss) owns the first shot. Scatter only subsequent swords or butterflies.
          const focus=j===0&&alive(g,enemy);
          const to=focus?enemy:nearest(hand,art.range,marked)||seek(hand);
          if(!to)return;
          marked.add(to);
          const bend=(j%2?1:-1)*(id===38?.51:1.13-j*.076);
          const seconds=Math.min(.7,.21+distance(hand,to)/(id===39?970:1260)+.018*j);
          const width=({30:118,38:208,39:119})[id];
          fly(hand,to,seconds,width,{bend,seek,sequence:j,onLand:(e,heading)=>{
            if(wave!==g.lane?.group)return;
            const pos=point(e);
            if(id===30){strike(e,hand);show(pos,87,.22,{id:52});return}
            if(id===39){show(pos,166,.46,{spin:.65});disc(pos,r);return}
            const mirror=Math.cos(heading)<0;
            burst(pos,r*1.74,.57,{mirror});disc(pos,r*.79,{last:false});
            later(.31,()=>{burst(pos,r*2.12,.81,{impact:true,mirror});if(!disc(pos,r))g.sound('impact',id,pos.x-h.x)});
          }});
        });break;
      }
      case 27:
        g.visual('frost',p,.76,{size,under:true});
        burst(p,size,.79);later(.105,()=>disc(p,r,{lock:.78}));break;
      case 28:
        show(offset(start,a,103),426,.58,{rotate:true});
        for(const sign of [-1,1]){
          const center=offset(offset(start,a,102),side,sign*84);
          disc(center,r*.63,{dir:a});
        }break;
      case 29:{
        const bell=()=>{burst(h,size,.48);disc(h,r)};
        bell();h.guard=Math.max(h.guard,g.time+1.2);h.shieldUntil=g.time+1.2;
        h.counter={until:g.time+1.2,ring:bell};break;
      }
      case 33:
        for(let i=-2;i<=2;i++)stream(hand,offset(start,a+.186*i,art.range+94),.49,r*.84);
        break;
      case 34:case 42:case 46:{
        let aim=enemy;
        if(id===34)later(art.span,()=>{if(h.combo===act)h.combo=null});
        pulses(art.hits,(art.span-.23)/(art.hits-1),j=>{
          if(!alive(g,aim))aim=nearest(aim||h,art.range);
          if(!aim)return;
          const pos=point(aim);
          if(id===34){
            if(h.dash?.manual||act.cancelled)return;
            const d=angle(h,pos),reach=Math.max(0,distance(h,pos)-63);
            if(reach>8)h.dash={...point(h),a:d,at:g.time,span:.081,reach};
          }
          const at=id===46?offset(pos,side,j%2?42:-42):pos;
          show(at,id===42?289:190,.32,{mirror:j%2===1,turn:id===34?j*.4:0});
          later(.082,()=>disc(pos,r,{last:j+1===art.hits}));
        });break;
      }
      case 43:
        pulses(art.hits,.246,j=>{
          const q=offset(start,a,Math.max(55,distance(start,p)-174)+j*116);
          g.contain(q);
          g.visual('icePillar',q,.69,{size:193+j*16,under:true});
          later(.106,()=>disc(q,r,{lock:.66}));
        });break;
      case 35:
        pulses(art.hits,.21,j=>{
          const q=offset(p,a,(j-(art.hits-1)/2)*97);
          show(q,r*1.85,.58,{rise:true});
          later(.106,()=>disc(q,r,{dir:a}));
        });break;
      case 36:case 45:
        pulses(art.hits,(art.span-.42)/(art.hits-1),j=>{
          const last=j===art.hits-1;
          const q=offset(p,j*2.4,last?0:r*(id===36?.68:.52));
          if(id===36&&j===0)show(p,r*3.35,1.23,{spin:.4});
          burst(q,r*(last?1.93:1.21),last?.6:.38,{impact:last&&id===45,turn:j*.89});
          later(.093,()=>disc(q,r,{last}));
        });break;
      case 41:
        show(p,530,.84,{rise:true});
        later(.212,()=>{if(!disc(p,r))g.sound('impact',id,p.x-h.x);show(p,380,.48,{id:52})});break;
      case 48:
        fan.release(enemy);break;
      case 50:
        erupt(g,start,a,art,strike,later);break;
      case 52:{
        const dest=offset(start,a,distance(start,p)+55);
        g.contain(dest);
        const span=.15,heading=angle(start,dest),reach=distance(start,dest);
        h.dash={...start,a:heading,at:g.time,span,reach};
        h.guard=Math.max(h.guard,g.time+span+.09);
        link(start,dest,0,.33);
        const seen=new Set();
        let prev=start;
        for(let i=1;i<=6;i++)later(i*span/6,()=>{
          const q=offset(start,heading,reach*(1-(1-i/6)**2));
          path(prev,q,r,seen);prev=q;
        });
        later(.30,()=>{link(start,dest,2,.28);path(start,dest,r,new Set())});
        break;
      }
      case 53:{
        const vertices=[];
        pulses(art.hits,.309,j=>{
          const core=j>=6,last=j===art.hits-1;
          const q=core?point(p):offset(p,a+Math.PI+j*tau/3+(j>=3?Math.PI/3:0),r*(j<3?.76:.48));
          g.contain(q);
          if(j&&!core)link(vertices[j-1],q,2,.48);
          if(j===2||j===5)link(q,vertices[j-2],2,.51);
          if(core)for(const v of vertices.slice(j===6?3:0,j===7?3:6))link(v,q,2,.38);
          else vertices.push(q);
          g.visual('bolt',q,.52,{size:core?392+61*(j-6):302});
          if(last)show(q,r*2.62,.68,{spin:.73});
          later(.085,()=>disc(q,r*(last?1.35:1),{last}));
        });break;
      }
      case 44:
        act.releaseAt=g.time;
        fly({x:p.x+212,y:p.y-387},p,meteorFlight,238,{under:true,onLand:()=>{
          if(wave!==g.lane?.group)return;
          burst(p,562,.68,{id:37,impact:true,under:true});if(!disc(p,r))g.sound('impact',id,p.x-h.x);
        }});break;
    }
  });
}

// Local coordinates, measured from the live effect. No simulation state or
// random numbers here. Pausing and scrubbing must reproduce the same pose.
const ease=n=>1-(1-unit(n))**3;
const beat=(cycles,phase=0)=>1.5-1.5*Math.cos(tau*(cycles+phase));

// A held pose interrupted by a short dissolve keeps the legs and wingtips
// readable. A constant blend between two distant poses would show extra limbs.
function pose(x){
  const frame=Math.floor(x),u=unit((x-frame-.27)/.46);
  return frame+u*u*(3-2*u);
}
export function spiritPose(id,age,progress,sequence=0){
  if(id===38)return pose(progress<.36?progress*5.55:2+unit((progress-.64)/.34));
  if(id===39)return pose(beat(age*4.1,sequence*.19));
  if(id===49)return pose(beat(age*2.45,.02));
  if(id===28)return pose(beat(unit(age/.42)*.74));
}

// A traveling crescent with independently moving head and tapered tail.
// Two offset quadratic strokes give a sharp tip without expensive blur filters.
function crescent(c,r,angle,sweep,weight,color,opacity){
  if(opacity<.01)return;
  c.save();c.rotate(angle);if(sweep<0)c.scale(1,-1);
  const arc=Math.min(2.76,Math.abs(sweep));
  const x=r*Math.cos(arc),y=r*Math.sin(arc);
  c.globalAlpha=unit(opacity);
  for(let i=0;i<2;i++){
    c.fillStyle=i?'#fffcdf':color;
    const w=weight*(i?.31:1),cx=(r+w)*Math.cos(arc*.5),cy=(r+w)*Math.sin(arc*.5);
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(cx*2-(x+r)*.5,cy*2-y*.5,r,0);
    c.quadraticCurveTo((cx-w*Math.cos(arc*.5))*2-(x+r)*.5,(cy-w*Math.sin(arc*.5))*2-y*.5,x,y);
    c.fill();
  }
  c.restore();
}

// Each loose shard has its own launch time, velocity, fall and roll. Keeping
// the seeds fixed also means drawing a frame never changes a critical hit.
export function spray(c,size,life,color,count=7,petals=false){
  if(life<=0||life>=1)return;
  c.save();
  for(let j=0;j<count;j++){
    const t=unit((life-(j*7%13)*.012)*1.18);
    if(!t||t>=1)continue;
    const a=j*2.39996+.31,b=a+(petals?.89*t:0),v=size*(.31+.022*(j*11%9));
    const r=(petals?ease(t):t*(1.64-.64*t))*v;
    const x=r*Math.cos(b),y=r*.76*Math.sin(b)-size*.24*t*(1-t)+size*.15*t*t;
    c.save();c.translate(x,y);c.rotate(b+(petals?t*(5+j%4):.26*t));
    const w=Math.min(23,size*.071)*(1-.32*t),h=w*(petals?.49:.16);
    c.scale(w,h*(petals?.24+.76*Math.abs(Math.cos(a+t*7)):1));
    c.globalAlpha=Math.min(1,t*8,(1-t)*2.7);c.fillStyle=color;
    c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(.15,-1.6,1,0);
    c.quadraticCurveTo(.38,1.8,-1,0);c.fill();
    c.fillStyle='#fff9dd';c.beginPath();c.moveTo(-.77,0);c.lineTo(.95,-.12);
    c.lineTo(.42,.53);c.fill();c.restore();
  }
  c.restore();
}

// Follow past world-space positions rather than rotating a row of copies
// of the projectile. Two moving threads converge at the head on every turn.
export function wake(c,f,age,lift){
  const n=f.trail?.length;
  if(!n)return;
  const amplitude=Math.min(23,f.size*.16);
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let side=-1;side<=1;side+=2){
    c.beginPath();c.moveTo(0,0);
    let x=0,y=0;
    for(let i=0;i<n;i++){
      const p=f.trail[i],u=(i+1)/n;
      const sway=side*amplitude*u*Math.sin(age*28-u*3.8);
      const nx=p.x-f.x-Math.sin(p.dir)*sway;
      const ny=p.y-f.y+lift-flightLift(f.id,p.phase)+Math.cos(p.dir)*sway;
      c.quadraticCurveTo(x,y,(nx+x)/2,(ny+y)/2);x=nx;y=ny;
    }
    c.lineTo(x,y);
    c.globalAlpha=.44;c.strokeStyle=tint(f.id);c.lineWidth=amplitude*.43;c.stroke();
    c.globalAlpha=.86;c.strokeStyle='#fffede';c.lineWidth=amplitude*.113;c.stroke();
  }
  c.restore();
}

export function flightLift(id,k){
  if(id===49)return 38+83*Math.sin(Math.PI*k);
  if(id===38)return 38+44*Math.sin(Math.PI*k);
  return 38;
}
export function drawSpirit(c,f,age,k,decal,reduced){
  const {id,size,dir,sequence}=f;
  const frame=spiritPose(id,age,k,sequence);
  if(frame===undefined)return false;
  const row=id===38?0:id===49?1:id===39?2:3;
  c.save();
  const fade=unit(age/.047);
  let width=size;
  if(id===38){
    // Crouch, extend, strike. Aim the paws down only during the dive.
    const sign=Math.cos(dir)<0?-1:1;
    c.scale(sign,1);c.rotate(Math.sin(dir)*.25+.20*(k-.55));
    c.translate(-size*.12,0);
  }else if(id===49){
    c.rotate(Math.cos(dir)*.26);c.translate(0,10);width*=1.13;
  }else if(id===39){
    c.rotate(.36*Math.sin(age*17+(sequence||0))+.37*Math.cos(dir));
    c.translate(0,-6*Math.sin(age*25));
  }else{
    // Wing roots stay at the point between the two real strike centres.
    const root=[.55,.53,.49,.41],j=Math.floor(frame);
    const y=root[j]+((root[j+1]??root[j])-root[j])*(frame-j);
    c.rotate(dir+Math.PI/2);
    c.translate(0,size*(.5-y));
    if(!reduced){
      for(const s of [-1,1])crescent(c,size*.33,s*(.4+k*2),s*1.7,8,'#ffc65d',Math.sin(k*Math.PI)*.85);
      if(k>.24)spray(c,size,(k-.24)/.76,'#ffd378',9,true);
    }
  }
  decal(c,0,0,width,width,spiritSheet,4,row,frame,fade*(id===28?unit((1-k)/.32):1));
  c.restore();return true;
}

// Distinct timing for outward waves, the inward pull and the two rotating
// currents. The empty centre keeps enemies and their health bars readable.
export function orbit(c,id,size,age,u,alpha){
  const pull=id===31,water=id===25,fire=id===37||id===45;
  const count=pull?4:water?3:2,sense=pull?-1:1;
  const radius=size*(pull?.46-.36*u:.13+.34*ease(u));
  const strength=alpha*unit((1-u)*2);
  c.save();
  if(fire||id===47||id===29||id===41)c.scale(1,.46);
  for(let i=0;i<count;i++){
    const color=id===51?(i?'#06cfff':'#ffac12'):tint(id);
    const angle=sense*age*(pull?8.6:6.5)+i*tau/count;
    const r=radius*(.96+.10*Math.sin(age*11+i));
    crescent(c,r,angle,-sense*(1.85+.6*Math.sin(age*9)),size*.021,color,strength);
    if(!pull&&!water)continue;
    for(let j=0;j<3;j++){
      const t=(age*1.68+j/3+i*.16)%1;
      const v=size*(.09+.44*(pull?1-t:t)),b=angle+sense*(t*2+j*2);
      c.fillStyle=j%2?color:'#fff9e4';c.globalAlpha=strength*Math.sin(Math.PI*t);
      c.beginPath();c.ellipse(Math.cos(b)*v,Math.sin(b)*v,3.1,7,b,0,tau);c.fill();
    }
  }
  c.restore();
}

export function cutMotion(c,dir,size,u,color,reverse=false){
  const t=unit(u*1.46),side=reverse?-1:1;
  const a=dir+side*(2.9*ease(t)-1.32);
  crescent(c,size*.38,a,-side*(.5+2.06*Math.sin(t*Math.PI)),size*.045,color,unit((1-t)*3));
  crescent(c,size*.48,a-.36*side,-side*1.37,size*.011,color,Math.sin(t*Math.PI));
}

export function arcBolt(c,length,u){
  // Pin only the trunk to the targets. Short, uneven branches split off
  // from the same animated bend and extinguish before the trunk.
  const life=unit((1-u)*1.9),n=13,reach=Math.min(16,length*.1);
  c.save();c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.moveTo(-length*.5,0);
  for(let j=1;j<=n;j++){
    const k=(j+(j===n?0:.29*Math.sin(86*j)))/n;
    const x=length*(k-.5);
    const noise=.68*Math.cos(39.31*j+u*12)+.35*Math.cos(6.68*j*j-u*22);
    const y=Math.sin(k*Math.PI)*reach*noise;
    c.lineTo(x,y);
    if((j===4||j===9)&&u<.67){
      const side=j===4?-1:1;
      const offset=reach*side*unit((.67-u)*6);
      c.lineTo(x+length*.075,y+offset*.73);
      c.lineTo(x+length*.062,y+offset*.98);
      c.lineTo(x+length*.17,y+offset*1.35);
      c.moveTo(x,y);
    }
  }
  c.globalAlpha=life*.39;c.lineWidth=7;c.strokeStyle='#ffad18';c.stroke();
  c.globalAlpha=life*.9;c.lineWidth=2;c.strokeStyle='#fffee5';c.stroke();
  c.restore();
}
