import {fullSet} from './gear-arts.js';
import {trackDragon} from './dragon-rig.js';

const accents={ice:27,snow:43,feather:28,cut:12,wave:25,qi:31,sword:30,claw:20,fist:17,
  fire:37,lotus:15,thunder:42,bolt:32,sun:3,quake:44,venom:39,moon:18,steel:17,mirror:10,icicle:43};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=p=>({x:p.x,y:p.y});
const alive=(g,e)=>e.hp>0&&!(e.wake>g.time||e.seal>g.time);
const nearby=(g,o,r)=>g.mobs.filter(e=>alive(g,e)&&distance(e,o)<=r+e.r)
  .sort((a,b)=>distance(a,o)-distance(b,o));

// A pending strike belongs to a particular outfit and encounter, not just
// its numeric ID. Re-equipping the same outfit cannot bypass its cooldown.
export function syncSet(g,wear){
  const art=fullSet(wear);
  if(art===g.outfit?.art)return;
  if(g.outfit)g.fx=g.fx.filter(f=>!f.outfit);
  g.outfit=art?{art,hits:0,pulse:-Infinity}:null;
}
function later(g,outfit,delay,fn){
  const pack=g.lane?.group;
  g.event(delay,()=>{
    if(g.outfit===outfit&&g.state==='fight'&&g.hero.hp>0&&g.lane?.group===pack)fn();
  });
}
export function setCast(g,action){
  const state=g.outfit;
  if(!state||g.preview||state.art.trigger!=='cast'||g.style?.repeating||action.id<0)return;
  later(g,state,action.wind,()=>{
    if(!action.cancelled)charge(g,state,action.target);
  });
}
export function setContact(g,e,crit,impact){
  const state=g.outfit;
  if(!state||g.preview||impact?.periodic||impact?.discipline||impact?.iceBreak||impact?.journey||impact?.credit!=null)return;
  const a=state.art;
  if(a.trigger==='cast'||(a.trigger==='crit'&&!crit))return;
  charge(g,state,e);
}
function charge(g,state,e){
  if(g.time<g.setReady||g.state!=='fight')return;
  const a=state.art;
  if(a.trigger==='chance'){
    // Practice comparisons have their own stable rolls, separate from crits.
    const roll=g.trial?.kind==='training'?
      ((g.setSeed=(Math.imul(g.setSeed,1664525)+1013904223)>>>0)/4294967296):Math.random();
    if(roll*100>=a.n)return;
  }else if(++state.hits<a.n)return;
  state.hits=0;
  state.pulse=g.time;
  g.setReady=g.time+a.cd;
  const center=point(e||g.hero);
  // A killing blow may trigger the set, but never interrupts the kill bookkeeping.
  later(g,state,0,()=>unleash(g,state,e,center));
}

function unleash(g,outfit,mark,center){
  const {art}=outfit,{id,power}=art,h=g.hero;
  const laterIn=(delay,fn)=>later(g,outfit,delay,fn);
  const around=()=>nearby(g,h,565);
  const primary=()=>mark!==h&&mark&&alive(g,mark)?mark:nearby(g,center,288)[0]||around()[0];
  const strongest=()=>around().sort((a,b)=>Number(b.boss)-Number(a.boss)||b.max-a.max)[0];
  const active=()=>primary()||center;
  const reduce=n=>{for(let i=0;i<g.cds.length;i++)if(g.cds[i]>g.time)g.cds[i]=Math.max(g.time,g.cds[i]-n)};
  const heal=fraction=>{
    const add=Math.min(Math.round(g.status.max*fraction),g.status.max-h.hp);
    if(add>0){h.hp+=add;g.text(h,'+'+add,'heal')}
  };
  function hit(e,origin,props={}){
    const bonus=((id===8||id===34)&&e.boss)||(id===14&&e.frozen>g.time)||(id===24&&e.hp<=e.max/2)||(id===38&&e.hp<=e.max*.35);
    g.damage(e,power*(bonus?2:1),-1,{origin,credit:'set:'+id,setArt:id,...props});
  }
  function burst(o,motif,radius,seq=0,props={},from=null){
    const lift=o.size?o.size*.45:25,at=point(o);
    const duration=motif==='ice'?.67:motif==='bolt'?.33:motif==='fire'?.41:.54;
    g.visual('setBurst',at,duration,{outfit,motif,radius,seq,lift,from,under:o===h||motif==='venom'});
    const targets=radius?nearby(g,at,radius).slice(0,10):alive(g,o)?[o]:[];
    if(targets.length)g.sound('impact',accents[motif],at.x-h.x);
    for(const e of targets)hit(e,props.pull?at:h,props);
  }
  const echo=(count,spacing,fn)=>{for(let i=0;i<count;i++)laterIn(i*spacing,()=>fn(i))};
  const shoot=(target,motif,i=0,r=0,props={})=>{
    if(!target)return;
    const dragon=motif==='dragon',duration=dragon?.46:motif==='star'?.26:.32;
    const f=g.visual('setShot',h,duration,{outfit,motif,seq:i,target,side:i%2?-1:1});
    if(dragon){
      const start={x:0,y:0,s:0},mirror=target.x<h.x?-1:1;
      f.rig={...start,at:g.time,wing:0,travel:0,path:[start],palm:{x:0,y:0},start,face:mirror>0?-.8:Math.PI+.8,mirror,lift:0};
    }
    laterIn(duration,()=>{
      if(!alive(g,target)&&!r)return;
      burst(target,dragon?(id===2?'wave':'sun'):motif==='star'?'sun':id===20?'ice':id===13||id===19?'cut':id===18?'feather':'fire',r,i,props);
    });
  };
  function volley(count,motif,r=0,props={}){
    const victims=around();
    echo(count,.092,i=>{
      const locked=victims.length&&victims[i%victims.length];
      shoot(locked&&alive(g,locked)?locked:primary(),motif,i,r,props);
    });
  }
  function chain(limit,motif,single){
    const seen=new Set();
    let origin=point(h);
    const strike=(target,i)=>{
      if(!target||i>=limit)return;
      seen.add(target);
      burst(target,motif,motif==='fire'?78:0,i,motif==='bolt'?{element:32}:{},origin);
      origin=point(target);
      laterIn(.128,()=>{
        const next=nearby(g,origin,224).find(e=>!seen.has(e));
        strike(next||(seen.size===1&&i+1<single&&alive(g,target)?target:null),i+1);
      });
    };
    strike(motif==='fire'?mark||center:primary(),0);
  }
  const freeze={element:27},shock={element:32};
  switch(id){
    case 0:burst(active(),'cut',63);break;
    case 1:echo(2,.21,i=>burst(h,'cut',112,i));break;
    case 2:shoot(primary(),'dragon',0,88);break;
    case 3:burst(h,'qi',166);reduce(.8);break;
    case 4:volley(3,'wing');break;
    case 5:echo(3,.19,i=>burst(strongest()||center,'sword',i===2?138:64,i));break;
    case 6:burst(active(),'cut',70);heal(.01);break;
    case 7:burst(h,'wave',147,0,{pull:true});break;
    case 8:burst(active(),'ice',106,0,freeze);break;
    case 9:echo(3,.135,i=>burst(around().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]||center,'cut',46,i));break;
    case 10:burst(active(),'sun',110);laterIn(.28,()=>burst(h,'sun',139,1));break;
    case 11:chain(3,'fire',3);break;
    case 12:burst(around()[0]||center,'fist',0,0,{lock:.45});break;
    case 13:around().slice(0,3).forEach((e,i)=>shoot(e,'leaf',i));break;
    case 14:echo(2,.29,i=>burst(active(),'snow',108,i,freeze));break;
    case 15:burst(active(),'lotus',139,0,{pull:true});heal(.02);break;
    case 16:echo(2,.2,i=>shoot(strongest(),'dragon',i,92));break;
    case 17:volley(5,'wing');break;
    case 18:shoot(around().at(-1),'wing');break;
    case 19:echo(2,.13,i=>shoot(primary(),'leaf',i));break;
    case 20:volley(2,'wing',0,freeze);break;
    case 21:burst(around().at(-1)||center,'cut',95);laterIn(.26,()=>burst(around()[0]||center,'cut',95,1));break;
    case 22:volley(3,'star',66);break;
    case 23:volley(3,'wing',93);break;
    case 24:burst(active(),'claw',60);break;
    case 25:burst(h,'wave',150,0,{lock:.4});break;
    case 26:echo(2,.19,i=>burst(active(),'claw',83,i,shock));break;
    case 27:chain(3,'bolt',1);break;
    case 28:chain(5,'bolt',3);break;
    case 29:echo(3,.24,i=>burst(active(),'thunder',98,i,shock));break;
    case 30:burst(h,'lotus',116);heal(.01);break;
    case 31:echo(2,.32,i=>burst(active(),'lotus',128,i,{pull:true}));break;
    case 32:echo(2,.36,i=>burst(active(),'snow',126,i,i?{}:freeze));break;
    case 33:echo(3,.22,i=>{burst(active(),'lotus',119,i);reduce(.2)});break;
    case 34:burst(active(),'fist',111,0,{lock:.6});break;
    case 35:{
      const o=strongest()||center;
      g.visual('setShot',o,.3,{outfit,motif:'meteor',target:o,seq:0,side:1});
      laterIn(.3,()=>{
        const pos=point(o);
        burst(pos,'fire',114);
        echo(3,.16,i=>burst(pos,'fire',124+18*i,i+1));
      });
      break;
    }
    case 36:{
      const target=active(),a=Math.atan2(target.y-h.y,target.x-h.x),at=point(target);
      echo(3,.19,i=>{
        const d=(i-1)*68;
        burst({x:at.x+d*Math.cos(a),y:at.y+d*Math.sin(a)},'quake',108,i,{dir:a});
      });
      break;
    }
    case 37:{
      const at=point(active());
      echo(5,.4,i=>burst(at,'venom',143,i,{pull:i===0}));
      break;
    }
    case 38:echo(3,.2,i=>burst(strongest()||center,'moon',i===2?112:63,i));break;
    case 39:
      h.guard=Math.max(h.guard,g.time+.6);
      echo(2,.23,i=>burst(h,'steel',159+43*i,i,{lock:.28}));
      break;
    case 40:{
      const o=strongest()||center;
      echo(4,.17,i=>burst(alive(g,o)?o:active(),i===3?'fire':'mirror',i===3?154:75,i));
      break;
    }
    case 41:{
      const o=active();
      echo(5,.14,i=>burst(alive(g,o)?o:active(),'icicle',i===4?154:83,i,i?{}:freeze));
      break;
    }
  }
}

// Drive the small dragon with the same articulated spine as the large
// dragon. Sample in simulation time so head and teeth meet the hit frame.
export function stepSpirit(f,t,reduced){
  const d=f.rig,k=Math.min(1,(t-f.at)/f.duration),v=k*(.76+.24*k),wave=Math.sin(k*Math.PI);
  const x=((f.target.x-f.x)*v-d.mirror*wave*38)/.56;
  const y=((f.target.y-f.y-f.target.size*.45+35)*v-wave*(95+f.seq*42))/.56;
  const dx=x-d.x,dy=y-d.y,turn=Math.atan2(dy,dx)-d.face;
  d.face+=Math.atan2(Math.sin(turn),Math.cos(turn))*.43;
  d.travel+=Math.hypot(dx,dy);d.x=x;d.y=y;d.progress=k;
  trackDragon(d,t,reduced);
}
