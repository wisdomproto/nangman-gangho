import {shatter} from './elements.js';
import {bladeWind,quake,openingLink,starFall} from './links.js';
import {launchWind} from './whirlwind.js';
import {directFactor} from './awakening.js';
import {skyBlades,apparition,crush,pursuitCamp} from './transcendent-combat.js';
import {erupt} from './rupture.js';
import {fracture} from './breakage.js';
import {summon} from './volley.js';
import {techniques,slamFlight} from './codex.js';
import {atlas} from './actors.js';
import {startPair,advancePair,pawY} from './twin-flight.js';
import {burstArt,scatter,slashArt} from './impact-art.js';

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
 '#afdfff','#ff793f','#ff4389','#ffc856','#62ecff','#b39aff','#60ffff'];
export const tint=id=>colors[id-18];
export const sheets=Array.from({length:6},(_,i)=>'master'+(i+1));
export const spiritSheet='spirit-motion';

// A redirect gets a new curve starting with the current velocity. The skill
// keeps its deadline, so it cannot wander indefinitely or jump across waves.
function curve(f,to,time,seconds,bend,turn=false){
  // Re-aim the flight without rewinding the leap or the final dive.
  if(turn&&(f.id===38||f.id===39))f.redirectPhase=f.flightPose;
  f.from=point(f);f.start=time;f.flight=seconds;f.aim=to;
  // Face the destination at launch. Knockback can move a nearby target
  // back across the take-off point several times during one short flight.
  if(f.id===38)f.facing=to.x<f.x?-1:1;
  const d=distance(f,to),dir=angle(f,to),tangent=turn?f.dir:dir+bend;
  f.control=offset(f,tangent,Math.min(255,d*(.42+.28*Math.abs(bend))));
}
export function stepArt(g,f){
  if(f.done)return;
  if(f.mark&&g.time-f.at<.19&&alive(g,f.mark)){
    Object.assign(f,point(f.mark));
    if(f.hand&&!f.sequence){f.dir=angle(f.hand,f);f.travel=distance(f.hand,f)}
  }
  if(f.rush){
    if(f.wave!==g.lane?.group||f.action.cancelled||g.hero.dash?.manual){f.done=true;return}
    const previous=point(f);
    Object.assign(f,point(g.hero));
    f.onMove(previous,f);
    if(!g.hero.dash){f.done=true;f.onLand(f)}
    return;
  }
  if(f.follow){
    if(f.venom&&!alive(g,f.follow)){f.done=true;return}
    Object.assign(f,point(f.follow));return;
  }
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
  if(f.id===39){
    const wave=Math.sin(Math.PI*s)**2*Math.sin(s*Math.PI*3+f.sequence*1.4)*Math.min(31,f.flight*60);
    x-=wave*Math.sin(f.axis);y+=wave*Math.cos(f.axis);
  }
  if(f.id===18){
    // Half ellipses share a tangent at the turnaround. The return leg
    // ends at the player's current position, even after a sidestep.
    const v=(1-Math.cos(Math.PI*s))*.5;
    const arc=42*Math.sin(Math.PI*s)*(f.returning?-1:1);
    x=a.x+(c.x-a.x)*v+arc*Math.sin(f.axis);
    y=a.y+(c.y-a.y)*v-arc*Math.cos(f.axis);
  }
  if(f.orbit){
    const w=f.orbit*Math.sin(Math.PI*s),theta=f.axis+Math.PI*s*Math.sign(w);
    x+=w*Math.cos(theta);y+=w*Math.sin(theta);
  }
  if(f.trail&&t-f.lastSample>=.016){
    f.trail.unshift({x:f.x,y:f.y,dir:f.dir,phase:f.flightPose??f.phase??0});f.lastSample=t;
    if(f.trail.length>5)f.trail.pop();
  }
  const previous=point(f);
  if(distance(f,{x,y})>.001)f.dir=Math.atan2(y-f.y,x-f.x);
  f.x=x;f.y=y;f.phase=s;
  if(f.id===38||f.id===39)f.flightPose=s+(f.redirectPhase||0)*(1-s);
  if(f.pair)advancePair(f,g.time,g.reducedMotion);
  f.onMove?.(previous,f);
  if(s>=1){
    f.done=true;f.onLand?.(c,f.dir,f.facing);
  }
}

export function castArt(g,id,target){
  const art=techniques[id],h=g.hero,dir=angle(h,target),wave=g.lane?.group;
  const act=g.stance(id,target,dir,art.wind,id===34||id===54?art.span:Math.max(.20,art.hold));
  if(id===34)h.combo=act;
  const base=art.power*act.scale,r=art.radius;
  const bank=new Map();
  const venom=id===39?new Map():null;
  const later=(dt,fn)=>g.event(dt,()=>{if(wave===g.lane?.group&&g.state==='fight')fn()});
  const strike=(e,origin,impact={})=>{
    if(!e||e.hp<=0||e.seal>g.time)return false;
    const n=bank.get(e)||0;if(n>=art.hits)return false;
    bank.set(e,n+1);
    const bonus=(id===20&&n===2)||(id===24&&n===1);
    const breaksIce=id===43&&impact.last&&e.frozen>g.time;
    if(breaksIce)shatter(g,e,false);
    const scale=id===51&&impact.last?1+.15*n:
      id===52&&impact.echo&&n?1.5:
      id===54&&impact.last&&n===7?2:
      id===47&&impact.last?2.5:
      id===48&&impact.echo&&e.boss?1.5:
      id===49&&impact.last&&e.burn?1.4:
      breaksIce?1.55:
      id===45&&impact.last?1+.14*n:
      id===46&&impact.last?1.85:
      id===42&&impact.last?1.65:
      id===40&&impact.last?1.4:
      id===41&&impact.core?1.35:
      id===36&&impact.last?1+n*.15:
      id===37&&impact.last&&e.burn?1.75:
      impact.thunder?1.6:(bonus||impact.perfect)?1.5:impact.iceBreak?0.4:id===30?1+n*.1:1;
    const hit={origin,link:act.link?.name,last:n+1===art.hits,...impact};
    if(breaksIce){hit.iceBreak=true;hit.lock=.24}
    let modifier=1;
    if(id===48&&impact.aimedAt){
      if(act.form==='focus'&&impact.aimedAt===e)modifier=directFactor(48,act.form);
      if(act.form==='sweep'&&impact.aimedAt!==e)modifier=1.18;
    }
    if(id===50&&impact.sealBurst)modifier=2;
    g.damage(e,base*scale*modifier,id,hit);
    // Each victim carries a single venom charge per cast, even in overlapping clouds.
    if(id===39&&n&&venom.has(e))venom.get(e).stacks=n+1;
    if(id===39&&!n&&e.hp>0){
      venom.set(e,show(e,82,.62,{follow:e,venom:true,stacks:1}));
      later(.62,()=>{
        if(!alive(g,e))return;
        const stacks=bank.get(e);
        show(e,101+stacks*17,.48,{hatch:true,stacks});
        g.damage(e,base*.33*stacks,id,{origin:point(e),last:true,hatch:true});
      });
    }
    if(id===33&&n===2&&e.hp>0){
      show(e,94,.17,{follow:e,primed:true});
      later(.17,()=>{
        if(!alive(g,e))return;
        show(e,169,.31,{detonate:true});
        strike(e,point(e),{needleBurst:true,dir,last:true});
      });
    }
    return true;
  };
  const disc=(p,radius,impact)=>{
    let n=0;
    for(const e of g.mobs)if(distance(p,e)<=radius+.5*e.r&&strike(e,p,impact))n++;
    return n;
  };
  const nearest=(p,reach,avoid=null,camp=target.camp)=>{
    let next,best=Infinity;
    for(const e of g.mobs){
      if(e.hp<=0||e.seal>g.time||e.camp!==camp||avoid?.has(e))continue;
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
    g.visual('rite',p,duration,{id,size:width,dir,paired:!!act.link,...extra});
  // Centre the hit on the bright frame. Independent outer fragments coast
  // beyond that instant, even after the target has disappeared.
  const burst=(p,width=size,duration=.55,extra={})=>{
    show(p,width,duration,{burst:true,...extra});
    if(id>=36)show(p,width*.62,duration*.77,{id:id%2?53:52,accent:true,under:extra.under});
  };
  const fly=(from,to,seconds,width,opts={})=>{
    const f=show(from,width,seconds+(opts.seek?.58:.035),{
      wave,trail:[],lastSample:g.time,dir:angle(from,to),...opts});
    curve(f,to,g.time,seconds,opts.bend||0);return f;
  };
  const path=(from,to,width,hitSet,extra,contact=strike)=>{
    const x=to.x-from.x,y=to.y-from.y,q=x*x+y*y||1;
    for(const e of g.mobs){
      if(e.hp<=0||hitSet.has(e))continue;
      const k=unit(((e.x-from.x)*x+(e.y-from.y)*y)/q);
      if(Math.hypot(e.x-from.x-k*x,e.y-from.y-k*y)<=width+e.r*.42){
        hitSet.add(e);contact(e,from,{dir:angle(from,to),...extra});
      }
    }
  };
  const stream=(from,to,seconds,width,bend=0,after)=>{
    const hit=new Set();
    return fly(from,to,seconds,width*2.6,{bend,onMove:(a,b)=>path(a,b,width,hit),onLand:after});
  };
  // The paired art shares the actual dash, invulnerability window and
  // returning contact line with 섬전보. Its sword hits have a separate bank.
  function flashStep(start,p,a,paired=false){
    const dest=offset(start,a,distance(start,p)+(paired?83:55));
    g.contain(dest);
    const span=.15,heading=angle(start,dest),reach=distance(start,dest);
    h.dash={...start,a:heading,at:g.time,span,reach,pierce:true};
    h.guard=Math.max(h.guard,g.time+span+.09);
    show(start,reach,.42,{id:52,flashStep:true,dir:heading,span,skin:g.p.skin,ride:g.p.ride});
    const seen=new Set(),width=techniques[52].radius;
    const contact=paired?(e,origin,params)=>{
      const factor=params.echo&&seen.has(e)?1.5:1;
      g.damage(e,base*.34*factor,52,{origin,...params,glance:true,link:act.link.name});
    }:strike;
    let prev=start;
    for(let i=1;i<=6;i++)later(i*span/6,()=>{
      if(act.cancelled||h.dash?.manual)return;
      const q=offset(start,heading,reach*(1-(1-i/6)**2));
      path(prev,q,width,seen,{},contact);prev=q;
    });
    later(paired?.25:.22,()=>{
      if(act.cancelled)return;
      const back=new Set(),travel=.17;
      show(dest,reach,.39,{id:52,flashStep:true,echo:true,dir:heading+Math.PI,span:travel});
      let tail=dest;
      for(let i=1;i<=8;i++)later(i*travel/8,()=>{
        const q=offset(dest,heading+Math.PI,reach*i/8);
        path(tail,q,width,back,{echo:true,last:true},contact);tail=q;
      });
    });
  }
  const pulses=(count,period,fn)=>{
    fn(0);
    for(let i=1;i<count;i++)later(i*period,()=>fn(i));
  };
  if(id===50&&act.transcendent)apparition(g,act);
  const fan=id===48?summon(g,act,art,disc):null;
  const link=(from,to,row,duration)=>g.visual('current',{x:(from.x+to.x)/2,y:(from.y+to.y)/2},duration,
    {dir:angle(from,to),len:distance(from,to),row,under:row===0});
  later(art.wind,()=>{
    if(act.cancelled)return;
    const start=point(h);
    const raining=fan&&act.transcendent;
    const camp=raining?pursuitCamp(g,target.camp,start,art.range):target.camp;
    const enemy=alive(g,target)?target:nearest(h,art.range,null,camp);
    if(!enemy&&canPursue(id)&&!raining){if(fan)fan.done=true;return}
    const p=point(enemy||target),a=angle(start,p),side=a+Math.PI/2;
    act.releaseAt=g.time;
    act.facing=a;
    const hand=offset(start,a,Math.min(36,distance(start,p)*.42));
    const end=offset(start,a,art.range+74);
    g.onRelease?.(act);
    g.sound(act.link?'linkCast':'cast',id,a);
    if(act.link)openingLink(g,act,start,p,a,base);
    switch(id){
      case 54:
        show(h,size*1.13,art.span,{follow:h});
        pulses(art.hits,art.span/art.hits,j=>later(.09,()=>{
          const last=j===art.hits-1,q=point(h);
          if(last)show(q,r*2.36,.39,{cross:true,dir:h.angle});
          disc(q,r,{last});
        }));
        break;
      case 18:{
        const leg=returning=>{
          const hit=new Set();
          fly(returning?end:hand,returning?h:end,returning?.38:.32,r*2.6,{
            axis:a,dir:a+(returning?1:-1)*Math.PI/2,returning,onMove:(prev,f)=>path(prev,f,r,hit,returning?
              {pull:true,dir:a,last:true}:{dir:a}),
            onLand:at=>{
              show(at,returning?110:166,.23,{dir:a,returning});
              if(!returning)leg(true);
            }
          });
        };
        leg(false);break;
      }
      case 19:{
        const hit=new Set();
        fly(hand,end,.42,r*2.6,{
          onMove:(prev,f)=>path(prev,f,r*(.48+.68*f.phase),hit,{dir:a}),
          onLand:at=>show(at,2.4*r,.26,{dir:a})
        });
        break;
      }
      case 20:
        pulses(3,.106,j=>{
          g.beat(act,j,a);
          show(offset(start,a,91),j===2?246:203,j===2?.29:.157,{dir:a,sequence:j});
          for(const e of g.mobs)if(distance(start,e)<=r+e.r&&Math.cos(angle(start,e)-a)>.39)
            strike(e,start,{dir:a,index:j});
        });break;
      case 21:{
        // Splash victims have already spent their one hit. Skip them when
        // bouncing, and replace a dead mark while the flower is airborne.
        const next=pos=>nearest(pos,187,bank);
        const hop=(from,to,n)=>{
          if(!to||n>=4)return;
          fly(from,to,.084+distance(from,to)/1950,105,{
            bend:n%2?.88:-.88,sequence:n,seek:next,
            onLand:at=>{
              const center=point(at);
              disc(center,r);
              const dest=n<3&&next(center);
              show(center,dest?144:199,dest?.29:.44,{sequence:n,final:!dest});
              if(dest)hop(center,dest,n+1);
            }
          });
        };
        hop(hand,enemy,0);break;
      }
      case 32:{
        const visited=new Set();
        const chain=(from,to,n)=>{
          if(!to||n>=8)return;
          visited.add(to);
          const dest=point(to);
          const mid={x:(from.x+dest.x)/2,y:(from.y+dest.y)/2};
          show(mid,distance(from,dest)+40,.20,{dir:angle(from,dest),sequence:n});
          later(.066,()=>{
            const next=n<7&&nearest(dest,r,visited);
            if(next){
              strike(to,from);
              chain(dest,next,n+1);
            }else if(alive(g,to)){
              // The terminal bolt replaces the final arc's damage, even for a lone target.
              show(to,224,.39,{thunder:true,follow:to});
              later(.09,()=>{if(alive(g,to))strike(to,from,{thunder:true})});
            }
          });
        };
        chain(hand,enemy,0);break;
      }
      case 22:case 23:{
        const blink=id===22,span=blink?.108:.177;
        const dest=offset(p,a,blink?53:48);g.contain(dest);
        const heading=angle(start,dest),reach=distance(start,dest);
        h.dash={...start,a:heading,at:g.time,reach,span,art:id};
        h.guard=Math.max(h.guard,g.time+span+(blink?.18:.06));
        if(blink){
          show(start,reach,.235,{dir:heading,pass:true,action:act,skin:g.p.skin,ride:g.p.ride});
          later(span,()=>{
            if(act.cancelled||h.dash?.manual)return;
            act.facing=h.angle=angle(h,p);
            burst(h,size,.34);
            disc(h,r);
          });
        }else{
          const hit=new Set();
          show(start,size,span+.08,{dir:heading,rush:true,wave,action:act,
            onMove:(prev,f)=>path(prev,f,r,hit,{dir:heading}),
            onLand:at=>{burst(at,size,.35,{dir:heading});disc(at,r,{dir:heading})}
          });
        }
        break;
      }
      case 24:{
        const length=act.link?195:r;
        if(act.link)flashStep(start,p,a,true);
        const cut=j=>{
          const face=act.link&&j?angle(h,p):a;
          if(act.link&&j&&!act.cancelled&&!h.dash?.manual)h.angle=face;
          g.beat(act,j,face);
          const b=a+(j?-1:1)*.76;
          show(p,2*length,.35,{dir:b,sequence:j});
          path(offset(p,b,-length),offset(p,b,length),66,new Set(),{index:j});
        };
        if(act.link){later(.075,()=>cut(0));later(.245,()=>cut(1))}
        else pulses(2,.17,cut);
        break;
      }
      case 25:{
        const period=(art.span-.36)/2;
        const center=point(p);
        pulses(3,period,j=>{
          const rad=r*(.6+.2*j);
          const pulse=show(center,rad*2,period+.29,{sequence:j,period,dir:a,travel:distance(hand,p),mark:enemy,hand});
          later(.19,()=>{
            if(alive(g,enemy))Object.assign(pulse,point(enemy));
            Object.assign(center,point(pulse));
            pulse.mark=null;
            disc(center,rad,{last:j===2,index:j});
          });
        });
        break;
      }
      case 40:{
        const wind=launchWind(g,start,end,art,disc,later);
        if(act.link)bladeWind(g,wind,base,r,later);
        break;
      }
      case 31:{
        const period=(art.span-.36)/3;
        show(p,size,art.span+.16,{period,sequence:0,under:true,vortex:true});
        pulses(4,period,j=>later(.087,()=>{
          const hits=disc(p,r,{pull:j<3,last:j===3});
          if(!hits)return;
          const span=.245;
          show(p,116,span,{drain:true,hero:h,sequence:j});
          later(span,()=>{
            if(h.hp<=0)return;
            heal(.02+(j===3?Math.min(3,hits)*.01:0));
            show(h,89,.24,{restore:true,follow:h});
          });
        }));
        break;
      }
      case 37:{
        const period=(art.span-.36)/5;
        show(p,r*2,art.span+.24,{period,field:true,under:true});
        show(p,r*1.35,.38,{palm:true,dir:a,travel:distance(hand,p)});
        pulses(6,period,j=>later(.18,()=>{
          const last=j===5;
          disc(p,r,{last});
          if(last)show(p,r*2,.46,{impact:true});
        }));
        break;
      }
      case 47:{
        // Anchor the fault to the target's ground position at release.
        pulses(4,.255,j=>{
          const last=j===3,reach=r*[1,.8,.60,.91][j];
          const delay=last?.156:.09;
          show(p,reach*2,last?.73:.45,{under:true,sequence:j,delay,last,dir:a});
          later(delay,()=>{
            disc(p,reach,{last});
            if(last){
              g.sound('rupture');
              if(!g.reducedMotion)g.shake=Math.max(g.shake,5.4);
            }
          });
        });break;
      }
      case 49:{
        const seen=new Set();
        function blaze(at,j){
          const last=j===art.hits-1;
          show(at,r*(last?2.25:1.35),last?.68:.47,{last,under:true});

          later(.09,()=>{if(disc(at,r*(last?1.18:1),{last})&&!j)heal(.15)});
          if(last)return;
          later(.145,()=>{
            const to=nearest(at,art.range,seen)||nearest(at,art.range);
            if(!to)return;
            seen.add(to);
            const sign=j%2?-1:1;
            fly(at,to,.35,119,{bend:sign*.38,seek:f=>nearest(f,art.range),axis:-Math.PI/2,
              orbit:sign*32,onLand:e=>blaze(point(e),j+1)});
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
          const f=fly(from,to,seconds,last?286:222,{bend:0,seek,sequence:j,onLand:e=>{
            const pos=point(e),radius=r*(last?1.16:.78);
            g.visual('twinHit',pos,last?.69:.45,{size:radius*1.92,last,sequence:j,side:f.pair.side});
            disc(pos,radius,{last});
            if(!last)later(.103,()=>rush(pos,seek(pos),j+1));
          }});
          startPair(f,j===0?(Math.cos(a)<0?-1:1):sign);
        }
        rush(hand,enemy,0);break;
      }
      case 30:case 38:case 39:{
        const marked=new Set(),count=id===38?1:id===39?art.hits-1:art.hits;
        const seek=f=>nearest(f,art.range);
        pulses(count,id===39?.099:.075,j=>{
          // The aimed enemy (including a boss) owns the first shot. Scatter only subsequent swords or butterflies.
          const focus=j===0&&alive(g,enemy);
          const to=focus?enemy:nearest(hand,art.range,marked)||seek(hand);
          if(!to)return;
          marked.add(to);
          const bend=(j%2?1:-1)*(id===38?.51:1.13-j*.076);
          const seconds=Math.min(.7,.21+distance(hand,to)/(id===39?970:1260)+(id===39?.009:.018)*j);
          const width=({30:147,38:240,39:112})[id];
          fly(hand,to,seconds,width,{bend,seek,axis:angle(hand,to),sequence:j,onLand:(e,heading,face)=>{
            if(wave!==g.lane?.group)return;
            const pos=point(e);
            if(id===30){
              const index=bank.get(e)||0;
              strike(e,hand,{dir:heading,index});
              g.visual('swordHit',pos,.255,{dir:heading,size:107+index*23,final:index===3});
              return;
            }
            if(id===39){show(pos,2*r,.43,{dir:heading,under:true,sequence:j});disc(pos,r);return}
            const mirror=face<0;
            show(pos,width,.74,{mirror,dir:heading});
            disc(pos,r*.79,{last:false,lock:.32});
            later(.31,()=>{
              show(pos,r*2.12,.5,{impact:true,mirror,dir:heading});
              if(!disc(pos,r,{last:true,roar:true}))g.sound('impact',id,pos.x-h.x);
            });
          }});
        });break;
      }
      case 27:
        burst(p,size,.79,{dir:a,travel:distance(hand,p)});
        later(.24,()=>{
          disc(p,r,{lock:.78});
          const frozen=[...bank.keys()].filter(e=>!e.boss&&e.hp>0&&e.frozen>g.time);
          later(.78,()=>{
            for(const e of frozen){
              // A fresh freeze from another cast owns its own expiry.
              if(!alive(g,e)||!e.frozen||e.frozen>g.time+1e-6)continue;
              shatter(g,e,false);
              strike(e,p,{iceBreak:true});
            }
          });
        });break;
      case 28:{
        const center=offset(start,a,116);
        show(center,476,.58,{dir:a});
        later(.204,()=>{
          for(const e of g.mobs){
            const dx=e.x-center.x,dy=e.y-center.y;
            const along=dx*Math.cos(a)+dy*Math.sin(a),across=dy*Math.cos(a)-dx*Math.sin(a);
            if(Math.hypot(along,Math.abs(across)-84)>r*.63+e.r*.5)continue;
            strike(e,center,{dir:side+(across>0?Math.PI:0),gather:Math.min(107,Math.abs(across)*.78),last:false});
          }
        });
        later(.39,()=>disc(center,r*.59,{dir:a,last:true}));
        break;
      }
      case 29:{
        // Lock the effect and damage to the same contact point. A hazard
        // without a living attacker still gets blocked, but cannot be struck.
        const raised=g.time;
        const guard=show(h,158,1.2,{follow:h,guard:true});
        const punish=(source,counter)=>{
          if(!alive(g,source)||wave!==g.lane?.group)return;
          const at=point(source),delay=counter?.085:.115;
          const perfect=counter&&g.time-raised<=.45;
          if(counter)guard.block=g.time;
          show(at,2*r,delay+.42,{counter,perfect,delay,dir:angle(h,at),reach:distance(h,at)});
          later(delay,()=>disc(at,r,{last:counter,perfect}));
          return true;
        };
        punish(enemy,false);
        h.guard=Math.max(h.guard,g.time+1.2);h.shieldUntil=Math.max(h.shieldUntil||0,g.time+1.2);
        h.counter={until:g.time+1.2,strike:source=>punish(source,true)};break;
      }
      case 33:
        // Centre needle, then two progressively wider pairs.
        for(let i=-2;i<=2;i++)later(.064*Math.abs(i),()=>{
          stream(hand,offset(start,a+.186*i,art.range+94),.39,r*.84);
        });
        break;
      case 34:{
        let aim=enemy;
        later(art.span,()=>{if(h.combo===act)h.combo=null});
        pulses(6,(art.span-.23)/5,j=>{
          if(h.dash?.manual||act.cancelled)return;
          if(!alive(g,aim))aim=nearest(h,art.range);
          if(!aim)return;
          const mark=aim,last=j===5;
          const sideAngle=a+Math.PI+[0,.85,-.85,1.05,-1.05,0][j];
          const dest=offset(mark,sideAngle,last?49:61);
          g.contain(dest);
          const facing=angle(dest,mark),d=angle(h,dest),reach=distance(h,dest);
          g.beat(act,j,facing);
          if(reach>6){
            h.dash={...point(h),a:d,at:g.time,span:.081,reach};
            show(h,reach,.15,{trace:true,dir:d,under:true});
          }
          later(.082,()=>{
            if(act.cancelled||h.dash?.manual)return;
            const at=point(mark),dir=angle(h,at);
            if(distance(h,at)>r+mark.r+25)return;
            h.angle=act.facing=dir;
            show(at,last?211:136,last?.32:.155,{dir,sequence:j,last});
            disc(at,r,{dir,last});
          });
        });
        break;
      }
      case 42:{
        let aim=enemy;
        pulses(art.hits,(art.span-.23)/(art.hits-1),j=>{
          if(!alive(g,aim))aim=nearest(aim||h,art.range);
          if(!aim)return;
          const last=j===art.hits-1,delay=last?.164:.082;
          const bolt=show(aim,last?383:239+j*12,delay+(last?.48:.24),
            {sequence:j,last,mark:aim,delay});
          later(delay,()=>{
            if(alive(g,bolt.mark))Object.assign(bolt,point(bolt.mark));
            bolt.mark=null;
            const pos=point(bolt);
            disc(pos,last?r*1.42:r,{last,dir:angle(h,pos)});
          });
        });break;
      }
      case 46:{
        let aim=enemy;
        pulses(art.hits,(art.span-.23)/(art.hits-1),j=>{
          if(!alive(g,aim))aim=nearest(aim||h,art.range);
          if(!aim)return;
          const last=j===art.hits-1,delay=last?.15:.098;
          const clone=show(aim,last?283:205,delay+.238,{
            mark:aim,sequence:j,dir:(j%2?Math.PI:0)+(j%4<2?.39:-.39),delay,last});
          later(delay,()=>{
            if(alive(g,clone.mark))Object.assign(clone,point(clone.mark));
            clone.mark=null;
            disc(point(clone),r,{last,dir:clone.dir});
          });
        });break;
      }
      case 43:
        pulses(art.hits,.246,j=>{
          const q=offset(start,a,Math.max(29,distance(start,p)-162)+j*108);
          g.contain(q);
          const last=j===art.hits-1;
          g.visual('icePillar',q,last?.82:.62,{size:last?301:181+j*21,under:true,last,dir:a,sequence:j});
          later(.106,()=>disc(q,r,{lock:.66,last,dir:a}));
        });break;
      case 35:
        pulses(3,.21,j=>{
          const q=offset(p,a,(j-1)*97),last=j===2;
          show(q,r*(last?1.92:1.5),.47,{sequence:j,dir:a});
          later(.106,()=>disc(q,r,{dir:a,last,staff:j}));
        });break;
      case 36:{
        // Store the same seven world offsets for both the links and the strikes.
        const stars=[[-.86,-.39],[-.59,-.58],[-.31,-.42],[0,-.14],[.68,-.28],[.76,.36],[.13,.48]]
          .map(([x,y])=>({x:r*x,y:r*y}));
        const period=(art.span-.42)/6;
        show(p,r*2.5,1.44,{stars,period,under:!act.link});
        pulses(7,period,j=>{
          const last=j===6,q={x:p.x+stars[j].x,y:p.y+stars[j].y};
          if(act.link)starFall(g,q,base,last,j);
          show(q,r*(last?1.98:1.14),last?.54:.31,{burst:true,last,turn:j*.89});
          later(.093,()=>disc(q,r,{last}));
        });break;
      }
      case 45:
        pulses(art.hits,(art.span-.42)/(art.hits-1),j=>{
          const last=j===art.hits-1;
          const turn=a+j*tau*.25,reach=last?0:r*(.71-.153*j);
          const q=offset(p,turn,reach);
          show(q,r*(last?2.08:.78+.092*j),last?.68:.49,{impact:last,turn,reach,sequence:j});
          later(.093,()=>{
            for(const e of g.mobs)if(distance(q,e)<=r+.5*e.r)
              strike(e,q,{last,pull:!last,center:p,dir:angle(p,e)});
          });
        });break;
      case 41:
        show(p,530,.84,{rise:true});
        // Four advancing fronts share the per-cast hit cap. A displaced enemy cannot be hit again.
        pulses(4,.065,j=>later(.212,()=>{
          if(!j)show(p,2*r,.52,{wavefront:true,under:true,rise:true});
          disc(p,r*(.34+.22*j),{core:j===0,last:true});
        }));break;
      case 48:
        if(enemy)fan.release(enemy);else fan.done=true;
        if(act.transcendent)skyBlades(g,act,start,base);
        break;
      case 50:
        erupt(g,start,a,art,strike,later,act.form,enemy);
        if(act.transcendent)crush(g,act,start,base);
        break;
      case 52:
        flashStep(start,p,a);
        break;
      case 53:{
        const vertices=[];
        pulses(art.hits,.309,j=>{
          const core=j>=6,last=j===art.hits-1;
          const q=core?point(p):offset(p,a+Math.PI+j*tau/3+(j>=3?Math.PI/3:0),r*(j<3?.76:.48));
          g.contain(q);
          if(!core)vertices.push(q);
          later(.085,()=>{
            if(j&&!core)link(vertices[j-1],q,2,.48);
            if(j===2||j===5)link(q,vertices[j-2],2,.51);
            if(core&&!last)for(const v of vertices.slice(j===6?3:0,j===7?3:6))link(v,q,2,.38);
            disc(q,r*(last?1.35:1),{last,center:p,pull:!core});
          });
          g.visual('bolt',q,.52,{size:core?392+61*(j-6):302,cage:true,core,last});
          if(last)g.visual('thunderCage',q,.73,{vertices,radius:r*1.35,under:true});
        });break;
      }
      case 44:{
        // Commit to a reachable landing site. Do not follow a fleeing foe or
        // teleport when the target dies, the wave resets or the player dodges.
        const end=offset(start,a,Math.min(art.range,distance(start,p)));
        end.r=h.r;g.contain(end);
        act.leap={start,end,span:slamFlight};
        h.angle=a;
        later(slamFlight,()=>{
          if(act.cancelled||h.state!==act)return;
          act.landedAt=g.time;
          const floor=point(h);
          fracture(g,floor.x,floor.y,248);
          if(act.link)quake(g,floor,a,base);
          show(floor,2*r,.52,{under:true,ground:true});
          show(floor,2*r,.48,{impact:true,under:true});
          // The contact and the expanding fault line are one hit per victim.
          if(!disc(floor,r*.39,{last:true,core:true}))g.sound('impact',id,floor.x-h.x);
          for(let i=1;i<=3;i++)later(i*.042,()=>disc(floor,r*(.39+.61*i/3),{last:true}));
          if(!g.reducedMotion)g.shake=Math.max(g.shake,6);
        });
        break;
      }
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
  if(id===28)return pose(beat(.87*progress));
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
  if(id===21)return 25+33*Math.sin(Math.PI*k);
  if(id===49)return 15+4*k*(1-k)*94;
  if(id===38)return 38+44*Math.sin(Math.PI*k);
  return 38;
}

export function whiteTiger(c,index,size,face,opacity){
  const img=atlas['tiger-leap'],cell=img.width/4;
  c.save();c.scale(face,1);c.globalAlpha*=opacity;
  c.drawImage(img,index%4*cell+1,(index>>2)*cell+1,cell-2,cell-2,
    -size*.79,-size*pawY[index],size,size);
  c.restore();
}
export function drawSpirit(c,f,age,k,decal,reduced){
  const {id,size,dir,sequence}=f;
  if(id===38&&atlas['tiger-leap']){
    c.save();c.translate(0,20);
    whiteTiger(c,Math.min(9,Math.floor(k*10)),size,f.facing??1,unit(age/.05));
    c.restore();return true;
  }
  const frame=spiritPose(id,age,k,sequence);
  if(frame===undefined)return false;
  const row=id===38?0:id===39?2:3;
  c.save();
  const fade=unit(age/.047);
  let width=size;
  if(id===38){
    // Crouch, extend, strike. Aim the paws down only during the dive.
    const sign=Math.cos(dir)<0?-1:1;
    c.scale(sign,1);c.rotate(Math.sin(dir)*.25+.45*(k-.55));
    c.translate(-size*.12,0);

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
      for(const s of [-1,1]){
        const u=unit((k-.03)*1.15);
        burstArt(c,'feather',s*size*(.09+.35*u),size*(.18-.32*Math.sin(u*Math.PI)),size*.46,u,.91);
      }
      if(k>.24)scatter(c,'gold',size,(k-.24)/.76);
    }
  }
  decal(c,0,0,width,width,spiritSheet,4,row,frame,fade*(id===28?unit((1-k)/.32):1));
  c.restore();return true;
}

// Fire breaks outward while a moving pair of green wakes guard the turtle.
export function cutMotion(c,dir,size,u,color,reverse=false){
  const t=unit(u*1.39);
  if(t>=1)return;
  c.save();c.rotate(dir);c.scale(1,reverse?-1:1);
  c.rotate((t-.5)*1.55);
  slashArt(c,size*1.06,t,color);
  c.restore();
}
