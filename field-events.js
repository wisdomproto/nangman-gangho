import {rares,rareSlot} from './rare-events.js';
import {bounds,clamp} from './terrain.js';

const tau=2*Math.PI;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const facing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const point=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
export const fieldEvents={
  raid:{name:'마교 대습격',span:24},
  thief:{name:'보물 도적',span:12},
  master:{name:'고수의 습격',span:18},
  toad:{name:'황금 두꺼비',span:16},
  storm:{name:'천지이변',span:14}
};
const ranks=[18,24,29,36,43];
export const armySize=ranks.reduce((a,b)=>a+b,0);
const opening=3;
export const waveRadius=age=>Math.max(0,age-.24)*565;

function enlist(g,v,p,size,hp){
  const e=g.spawn(p,0,false);
  e.home={...p};e.camp=v.camp;e.guest=v.kind;e.size=size;e.r=size>=70?20:11;
  e.hp=e.max=hp;
  e.number=v.troops.length;v.troops.push(e);
  return e;
}
function surround(g,v){
  // Pull the formation in from the edge rather than stacking a rank against the wall.
  const h=g.hero;
  const center={x:clamp(h.x,bounds.x+302,bounds.r-302),y:clamp(h.y,bounds.y+322,bounds.b-322)};
  v.ready=g.time+opening;
  const offset=Math.random()*tau;
  // Inward wedges leave irregular gaps between the flanks, even on a flat field.
  const flanks=Array.from({length:11},()=>Math.random()*53-25);
  for(let row=0;row<ranks.length;row++){
    for(let i=0;i<ranks[row];i++){
      const turn=(i+Math.random()*.64)/ranks[row],flank=Math.floor(turn*flanks.length);
      const dir=offset+tau*turn+.067*Math.sin(turn*tau*flanks.length)+row*.043;
      const p=point(center,dir,142+row*39+flanks[flank]+Math.random()*34);
      p.y=center.y+(p.y-center.y)*1.07;
      const e=enlist(g,v,p,46+row%2*3,g.hunt.health[1]);
      e.flank=(row+i)%3;e.speed=78+row*7;e.angle=facing(e,h);e.moving=true;
      e.seal=e.wake=v.ready;e.next=v.ready+.35+Math.random()*.8;
      e.entry=g.time+.059*row+Math.random()*.15;
      e.speedFactor=.67+Math.random()*.65;
    }
  }
  g.trance.charge=100;
}

export function startFieldEvent(g,kind){
  const f=g.hunt,rare=rares[kind],def=fieldEvents[kind]??rare;
  if(!f||f.event||!def||g.preview||g.trial||g.state!=='fight'||g.trance.active)return false;
  const h=g.hero,t=g.time,count=kind==='raid'?armySize:kind==='storm'?0:1;
  const v=f.event={kind,name:def.name,at:t,startY:h.y,end:t+def.span,count,kills:0,coins:0,troops:[],
    camp:{x:h.x,y:h.y,count,live:count,awake:true},next:t+.45,turn:0};
  if(count){
    f.focus=v.camp;f.vx=f.vy=0;f.prey=null;
    if(kind==='raid')surround(g,v);
    else{
      const d=h.x>960?-1:1;
      const p={x:h.x+137*d,y:h.y+(h.y>1170?-75:75)};
      const hp=kind==='toad'?20:g.hunt.health[0]*(kind==='master'?19:7);
      const e=enlist(g,v,p,rare?.size??(kind==='master'?99:85),rare?g.hunt.health[0]*rare.hp:hp);
      if(rare){
        e.rare=v.rare=rare;v.next=t+1.04;
        e.stagger=0;e.r=rare.index===1?27:20;
      }
      e.entry=t;e.wake=e.seal=t+.34;
      e.angle=facing(e,h);v.camp.x=p.x;v.camp.y=p.y;
    }
    g.total+=count;
  }
  g.sound('bell');
  return true;
}

export function launchSweep(g){
  const v=g.hunt?.event;
  if(v?.kind!=='raid'||v.result||v.wave)return;
  const a=g.trance.active,t=g.time,h=g.hero;
  v.wave={at:t,path:a.path,x:h.x,y:h.y,down:0};
  v.end=Math.max(v.end,t+1.7);
  // Prevent a stray patrol's hit flash from hiding the release pose.
  h.guard=Math.max(h.guard,t+1);
  a.next=t+1.14;
  g.cooldown=Math.max(g.cooldown,a.next);
  for(const e of v.troops)if(e.hp>0){
    e.cast=null;e.seal=e.wake=t+1.7;
  }
}
function stop(g,v,success){
  if(v.result)return;
  const loot=g.p.huntLoot,k=g.info.map;
  const bonus={raid:['stones',100+10*k,'소환석'],master:['ore',3+k,'강화석'],
    thief:['coins',380+60*k,'금화'],storm:['stones',110+10*k,'소환석']}[v.kind];
  let text='시간 종료';
  if(success&&v.rare){
    const [key,base,step,name]=v.rare.loot,value=base+step*k;
    loot[key]+=value;text='전리품에 '+name+' +'+value;
    g.visual('rarePrize',v.troops[0],.85,{kind:v.kind});
  }else if(success&&bonus){
    const [key,value,name]=bonus;
    loot[key]+=value;text='전리품에 '+name+' +'+value;
  }else if(v.kind==='toad')text='전리품에 금화 +'+v.coins;
  else if(!success)text=v.kind==='storm'?'기력 소진':v.kind==='raid'?v.kills+'명 격파':'상대가 떠났어요';
  v.result={at:g.time,success,text};
  if(!success){
    v.camp.live=0;
    for(const e of v.troops)if(e.hp>0){
      e.hp=0;e.cast=null;e.burn=null;
      g.visual('retreat',e,.32,{actor:e});
    }
  }
  v.warning=null;
  if(v.rare)v.troops[0].tell=null;
  if(success)g.sound(v.rare?'rareLoot':'up');
}

export function guestHit(g,e){
  const v=g.hunt.event;
  if(e.guest==='toad'){
    const coins=18+3*g.info.map;
    v.coins+=coins;g.p.huntLoot.coins+=coins;
    for(const dir of [-1,0,1])g.visual('coin',e,.55,{dir:dir*2+Math.random()-.5,y:e.y-32});
    if((e.hp%4)===0)g.sound('bell');
  }
  if(e.hp>0)return;
  v.kills++;
  if(v.kills===v.count)stop(g,v,true);
}

function sweep(g,v){
  const z=v.wave,age=g.time-z.at;
  if(age<.24)return;
  if(!z.struck){
    z.struck=true;
    g.sound('boom');g.sound('impact',[0,48,44,41][z.path],0);
    if(!g.reducedMotion)g.shake=5;
  }
  const r=waveRadius(age);
  for(const e of v.troops){
    if(e.hp<=0||distance(z,e)>r&&age<1.6)continue;
    // Invaders alone are vulnerable to the opening wave. All rewards, kills
    // and HP still go through the same path as a normal hit.
    const dir=facing(z,e);
    e.seal=g.time;
    g.damage(e,1,-1,{credit:'trance',discipline:true,surge:true,dir});
    if(e.hp>0)continue;
    z.down++;
    if(z.down===1){
      g.sound('impact',44,0);
      if(!g.reducedMotion){g.fieldSlow=g.time+.135;g.shake=8;g.hold=.04}
    }
    if(z.down%40===0)g.sound('impact',[0,48,44,41][z.path],e.x-z.x);
  }
  if(v.result){
    z.finish=g.time;
    if(!g.reducedMotion){g.hold=.052;g.shake=9;g.fieldSlow=g.time+.07}
  }
}

// The master commits to a spot before lunging. The thief changes direction
// near walls, the toad jumps in an arc and pays once per actual contact.
export function moveGuest(g,e,dt){
  const h=g.hero,v=g.hunt.event,t=g.time;
  if(e.guest==='raid'){
    if(t>=e.wake)return false;
    if(t<e.entry)return true;
    e.angle=facing(e,h);
    const speed=Math.max(0,Math.min(1,(distance(h,e)-68)/56))*(t-v.at<.96?49:13);
    const step=speed*e.speedFactor*dt;
    e.moving=step>0;e.stride+=step/49;
    e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;
    return true;
  }
  if(t<e.wake)return true;
  const age=t-v.at;
  e.moving=false;e.lift=0;
  if(e.guest==='master'){
    const w=v.warning;
    if(w){
      e.pose=2;
      if(t>=w.impact){
        e.pose=3;
        const k=Math.min(1,(t-w.impact)/.14);
        e.x=w.from.x+(w.x-w.from.x)*.83*k;e.y=w.from.y+(w.y-w.from.y)*.83*k;
        if(!w.done&&k>=1){
          w.done=true;g.visual('fieldImpact',w,.54,{kind:'palm',dir:e.angle});
          g.sound('cast',1,e.angle);
          if(distance(h,w)<w.r)g.hurtHero(39,e);
        }
        if(t>w.impact+.45){v.warning=null;v.next=t+1.32}
      }
    }else{
      e.angle=facing(e,h);e.pose=0;
      if(t>=v.next){
        v.warning={from:{x:e.x,y:e.y},x:h.x,y:h.y,at:t,impact:t+.78,ex:h.x,id:3,r:88,kind:'palm'};
      }else if(distance(e,h)>98){
        Object.assign(e,point(e,e.angle,dt*126));e.moving=true;e.pose=1;
      }
    }
  }else if(e.guest==='thief'){
    const nearWall=e.x<bounds.x+90||e.x>bounds.r-90||e.y<bounds.y+90||e.y>bounds.b-90;
    if(t>=v.next){
      e.angle=(nearWall?facing(e,{x:960,y:1152}):facing(h,e))+(v.turn++%2?1:-1)*.86;
      v.next=t+.79;
    }
    const step=dt*(distance(e,h)>192?56:138);
    e.moving=true;e.stride+=step/57;
    Object.assign(e,point(e,e.angle,step));
  }else{
    const k=(age%1.65)/1.65;
    if(k<.51)e.angle=facing(e,h)+(Math.floor(age/1.65)%2?1:-1)*1.52;
    if(k>.56){
      e.lift=43*Math.sin(Math.PI*(k-.56)/.44);
      Object.assign(e,point(e,e.angle,dt*105));
    }
    e.pose=k>.56?2:k>.39?1:0;
  }
  g.contain(e);
  v.camp.x=e.x;v.camp.y=e.y;
  return true;
}

function weather(g,v){
  const t=g.time,h=g.hero;
  if(t>=v.next&&!v.warning){
    const fire=v.turn++%2===1;
    const aim=fire?g.hunt.prey||h:h;
    v.warning={x:aim.x,y:aim.y,at:t,impact:t+.88,ex:aim.x,id:fire?1:2,r:fire?108:73,kind:fire?'fire':'thunder'};
  }
  const w=v.warning;
  if(!w||t<w.impact)return;
  v.next=t+.77;v.warning=null;
  g.visual('fieldImpact',w,.61,{kind:w.kind});
  g.sound('impact',w.kind==='fire'?44:41,w.x-h.x);
  if(!g.reducedMotion)g.shake=Math.max(g.shake,3);
  if(distance(w,h)<w.r)g.hurtHero(24,w);
  for(const e of g.mobs)if(e.hp>0&&distance(w,e)<w.r+e.r)
    g.damage(e,4,w.kind==='fire'?44:42,{origin:w,discipline:true,credit:'weather'});
}
function schedule(g,dt){
  if(!g.live||g.browsing||g.trial||g.preparingFieldArt)return;
  const clock=g.fieldClock??={left:28,bag:Object.keys(fieldEvents)};
  clock.left-=dt;
  const rare=rareSlot(g,clock);
  if(rare){startFieldEvent(g,rare);return}
  if(clock.left>0||g.trance.active||g.hero.dash||g.hero.state?.leap)return;
  if(!clock.bag.length){
    // Shuffle once per cycle.
    clock.bag=Object.keys(fieldEvents);
    for(let i=clock.bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [clock.bag[i],clock.bag[j]]=[clock.bag[j],clock.bag[i]];
    }
    if(clock.bag[0]===clock.last)clock.bag.push(clock.bag.shift());
  }
  if(clock.bag[0]==='raid'&&clock.left>-12){
    const {x,y}=g.hero;
    if(x<389||x>1530||y<620||y>1650)return;
  }
  clock.last=clock.bag.shift();
  startFieldEvent(g,clock.last);
  clock.left=75+Math.random()*30;
  clock.rolled=false;clock.wait=null;clock.rollAt=clock.left-24-Math.random()*18;
}
export function stepField(g,dt){
  const v=g.hunt.event;
  if(!v){schedule(g,dt);return}
  if(v.result){
    if(g.time>=v.result.at+2.35)g.hunt.event=null;
    return;
  }
  if(v.wave)sweep(g,v);
  else if(v.kind==='storm')weather(g,v);
  if(g.time>=v.end)stop(g,v,v.kind==='storm'&&g.hero.hp>0);
}
export function lostField(g){
  const v=g.hunt.event;
  if(v&&!v.result)stop(g,v,false);
}
