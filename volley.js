import {radiusFactor} from './awakening.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const unit=t=>Math.min(1,Math.max(0,t));
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

// One independently steered projectile for each blade in the three ranks.
// The same positions are sampled by both the summon and the flight renderer.
function summon(g,act,art,disc){
  const h=g.hero,wave=g.lane?.group,blades=[];
  let camp=act.target.camp;
  const focused=act.form==='focus',sweep=act.form==='sweep';
  // Capture a single quarry for the whole salvo. Retarget only when it leaves play.
  let mark;
  const lock=list=>mark&&list.includes(mark)?mark:(mark=list.find(e=>e.boss)??list[0]);
  const flashes=new Map();
  let lastImpact,waveIndex=0;
  const fan=g.visual('volley',h,act.wind+art.span,{action:act,blades,wave,exalted:act.transcendent});
  for(let row=0;row<3;row++){
    const count=9+row*3,reach=116+row*54;
    for(let j=0;j<count;j++){
      const u=2*j/(count-1)-1,a=u*(.94+.045*row);
      let x=h.x+reach*Math.sin(a),y=h.y-(g.p.ride===4?45:74)-reach*Math.cos(a);
      let heading=a-Math.PI/2,side=u,birth=.09+row*.065+Math.abs(u)*.081;
      if(act.transcendent){
        // Eighteen blades peel off each wing. The centre stays open
        // until the final pointing gesture releases both sides at once.
        const n=blades.length,sign=n%2?1:-1,band=Math.floor(n/12),k=(n%12>>1)/5;
        x=h.x+sign*(74+band*37+68*k);
        y=h.y-(g.p.ride===4?49:73)-55-band*37-104*k;
        heading=sign*(.49+1.02*(1-k))-Math.PI/2;
        side=sign*(.31+.58*k);birth=.19+.055*band+.115*k;
      }
      blades.push({x,y,home:y,dir:heading,point:heading,
        birth,width:53+row*4,side,row,phase:(j*7+row*11)%13});
    }
  }
  const active=e=>e.hp>0&&!(e.seal>g.time)&&e.camp===camp&&distance(fan,e)<=art.range+e.r;
  fan.release=enemy=>{
    if(act.transcendent)camp=enemy.camp;
    const list=g.mobs.filter(active).sort((a,b)=>distance(a,enemy)-distance(b,enemy));
    if(!list.length){fan.done=true;return}
    act.releaseAt=g.time;
    // Dashing after release no longer cancels the airborne blades.
    fan.action=null;
    fan.launched=g.time;
    h.angle=act.a=Math.atan2(enemy.y-h.y,enemy.x-h.x);
    blades.forEach((s,i)=>{
      // All leave on the pointing frame. Stagger only the arrival by arc length.
      const target=focused?lock(list):list[i%list.length];
      const heading=Math.atan2(target.y-26-s.y,target.x-s.x);
      s.dir=heading+s.side*(focused?.39:.72+s.row*.14);
      aim(s,target,g.time,.26+.12*s.row+distance(s,target)/1540+.011*(i%7));
      s.trail=[];
    });
  };
  fan.step=t=>{
    if(fan.done)return;
    if((act.cancelled&&!act.releaseAt)||g.lane?.group!==wave||g.state!=='fight'){fan.done=true;return}
    const age=t-act.at;
    if(!act.releaseAt){
      const twist=unit((age/act.wind-.742)/.258);
      for(const s of blades){
        const rise=unit((age-s.birth)/.16);
        s.opacity=unit(rise*1.5);
        s.y=s.home+22*(1-rise)**2+2.6*Math.sin(age*11+s.side*4+s.row);
        const end=Math.atan2(act.target.y-26-s.y,act.target.x-s.x)+s.side*(focused?.39:.72+s.row*.14);
        s.dir=s.point+turn(s.point,end)*twist*twist*(3-2*twist);
      }
      return;
    }
    // Twelve larger swords arrive high from the flanks after the first
    // simultaneous launch. Pick living targets again for each group of four.
    if(waveIndex<3&&t-fan.launched>=.91+.28*waveIndex){
      const list=g.mobs.filter(active);
      if(!list.length)waveIndex=3;
      else{
        const n=waveIndex++;
        for(let j=0;j<4;j++){
          const target=focused?lock(list):list[(4*n+j)%list.length],side=j%2?1:-1;
          const s={x:fan.x+side*(136+110*(j>>1)+n*22),y:fan.y-236+42*(j>>1),
            phase:n*4+j,side,row:3,trail:[],opacity:0,width:120,echo:true,born:t};
          if(sweep){
            s.x=target.x+side*(28+36*(j>>1));s.y=target.y-205-26*n;
          }else if(focused){
            s.x=target.x+side*(171+47*(j>>1));s.y=target.y-83-65*(j>>1);
          }
          s.dir=Math.atan2(target.y-s.y,target.x-s.x)+side*(sweep?.11:focused?.52:.93);
          aim(s,target,t,.44+Math.min(.3,distance(s,target)/1890));
          blades.push(s);
        }
      }
    }
    let left=0;
    for(const s of blades){
      if(s.done)continue;
      if(s.echo)s.opacity=unit((t-s.born)/.105);
      if(s.target.hp<=0||s.target.seal>t||!g.mobs.includes(s.target)){
        let next,d=Infinity;
        if(focused){
          next=lock(g.mobs.filter(active));
          if(next)d=distance(s,next);
        }else for(const e of g.mobs)if(active(e)&&distance(s,e)<d){next=e;d=distance(s,e)}
        const flight=Math.min(.15+d/1340,fan.at+fan.duration-t-.025);
        if(!next||flight<.08||d>flight*1800){s.done=true;continue}
        aim(s,next,t,flight);
      }
      const k=unit((t-s.at)/s.duration),a=1-k;
      const x=a*a*s.ox+2*k*a*s.cx+k*k*s.target.x;
      const y=a*a*s.oy+2*k*a*s.cy+k*k*(s.target.y-s.target.size*.43);
      if(!g.reducedMotion&&t-s.last>=.021){
        s.trail.unshift({x:s.x,y:s.y});
        if(s.trail.length>8)s.trail.pop();
        s.last=t;
      }
      if(Math.hypot(x-s.x,y-s.y)>.001)s.dir=Math.atan2(y-s.y,x-s.x);
      s.x=x;s.y=y;
      if(k>=1){
        s.done=true;
        const hit=lastImpact={x:s.target.x,y:s.target.y};
        disc(hit,art.radius*radiusFactor(48,act.form),{dir:s.dir,echo:s.echo,aimedAt:s.target});
        if(s.trail.length)g.visual('afterglow',s,.145,{trail:s.trail,phase:s.phase});
        if(!(flashes.get(s.target)>t)){
          flashes.set(s.target,t+.12);
          g.visual('swordHit',hit,.25,{dir:s.dir,size:(s.echo?206:114+s.row*17)*(sweep?1.25:focused?.81:1),echo:s.echo});
        }
      }else left++;
    }
    if(!left&&waveIndex===3){
      fan.done=true;
      if(lastImpact){
        // A single visual flourish on the final contact. No extra area hit.
        g.visual('swordHit',lastImpact,.56,{size:308,final:true});
        if(!g.reducedMotion)g.shake=Math.max(g.shake,2.9);
        g.sound('swordEnd');
      }
    }
  };
  return fan;
}
function aim(s,target,t,duration){
  s.ox=s.x;s.oy=s.y;s.at=s.last=t;s.target=target;s.duration=duration;
  const arm=Math.min(234,Math.max(46,distance(s,target)*.49));
  s.cx=s.x+Math.cos(s.dir)*arm;s.cy=s.y+Math.sin(s.dir)*arm;
}

export {summon};
