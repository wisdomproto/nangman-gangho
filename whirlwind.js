import {drawSwordGale} from './sword-gale.js';
import {frames,burstArt,scatter} from './impact-art.js';
const tau=Math.PI*2;
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>x*x*(3-2*x);
const startDelay=.087;
function launchWind(g,start,end,art,disc,later){
  const wave=g.lane?.group;
  const travel=art.span-.36,period=travel/(art.hits-1);
  const dx=end.x-start.x,dy=end.y-start.y;
  const f=g.visual('whirlwind',start,art.span,{dir:Math.atan2(dy,dx),period,travel});
  // Render and hit-check the exact same ground point. No separate projectile,
  // no trail of shifted tornado copies, and no carry-over into the next wave.
  f.step=t=>{
    if(wave!==g.lane?.group){f.done=true;return}
    const s=ease(unit((t-f.at-startDelay)/travel));
    f.x=start.x+s*dx;f.y=start.y+s*dy;
    g.contain(f);
  };
  for(let i=0;i<art.hits;i++){
    later(startDelay+i*period,()=>{
      if(i===2)g.sound('gust',40,f.dir);
      f.step(g.time);
      const last=i===art.hits-1;
      // Carry caught enemies toward the next crest without widening the hit zone.
      const next=ease(unit((i+1)/(art.hits-1)));
      const drift={x:start.x+next*dx,y:start.y+next*dy};
      g.contain(drift);
      disc({x:f.x,y:f.y},art.radius,{pull:!last,last,drift,dir:last?f.dir:undefined});
    });
  }
  return f;
}

// Helical flow in screen space. z is height above the foot, sin(angle) gives
// depth. Points on the far side pass behind the cast and move left to right.
function orbit(z,angle,scale,lean){
  const radius=scale*(14+105*z*(.59+.41*z));
  const depth=Math.sin(angle);
  return {x:radius*Math.cos(angle)+lean*z*z,y:-z*198+radius*.31*depth,depth};
}

// Project narrow slices of the painted wind brush onto a tapered spiral.
// Each ribbon has its own pitch and angular speed so the crests pass each other.
function strand(c,src,clock,lean,front,index,opacity){
  const tile=src.width/4,th=src.height/4;
  const count=64,rise=index?1.77:1.57,scale=index?.83:1;
  const angle=(index?2.89:0)+clock*(index?13.2:15.6);
  let prev=orbit(0,angle,scale,lean);
  for(let j=0;j<count;j++){
    const z=(j+1)/count,a=angle-z*rise*tau;
    const q=orbit(z,a,scale,lean);
    const depth=(prev.depth+q.depth)*.5;
    if((depth>0)===front){
      const dx=q.x-prev.x;
      const k=(j%16)/16,step=Math.floor(j/16);
      const sx=tile*((step+index*2)%4+.032+.936*k);
      const width=(index?98:153)*(.52+.62*z)*(.86+.14*Math.sin(tau*k+clock*8));
      const shine=.63+.37*Math.sin(a*1.4+z*18+clock*13)**2;
      c.save();
      c.globalAlpha=opacity*shine*(.47+.53*Math.abs(depth))*unit((1-z)*14)*unit(z*14);
      c.translate(prev.x,prev.y);
      c.transform(dx, q.y-prev.y,0,width,0,0);
      c.drawImage(src,sx,0,tile*.936/16,th,-.026,-.5,1.052,1);
      c.restore();
    }
    prev=q;
  }
}

function drawWind(c,f,t,front,reduced,decal,sheet){
  if(f.done)return;
  // A fire reaction takes over the moving column, including its contact
  // centre. Keep the orbiting swords (painted separately) visible.
  if(t<f.flameUntil)return;
  if(f.swordStorm)return drawSwordGale(c,f,t,front,reduced,decal,sheet);
  const age=t-f.at,clock=age*(reduced?.46:1);
  const rise=1-(1-unit(age/.21))**3,exit=ease(unit((age-f.travel-startDelay)/.27));
  const alpha=unit(age/.072)*(1-exit);
  const beat=(age-startDelay)/f.period;
  const pulse=(1+Math.cos(tau*beat))*.5;
  const lean=-Math.cos(f.dir)*22+11*Math.sin(7.6*clock);
  const scale=(.37+.63*rise)*(1+exit*.32+.048*pulse);
  c.save();c.translate(f.x,f.y-7-exit*58);c.scale(scale,(.21+.79*rise)*(1-exit*.38));
  // Each crest forms and breaks on its own side of the funnel. Keep the
  // ellipse planted while the ribbons pass in front and behind the core.
  function rim(x,y,width,offset){
    for(let i=0;i<3;i++){
      const life=(clock*2.75+offset+i/3)%1;
      const direction=i===1?-1:1;
      c.save();c.translate(x+direction*(life-.5)*width*.32,y);
      c.scale(direction,i===2?-.38:.38);
      frames(c,'edge-flow',0,life*5,0,0,width,width,alpha*.87*Math.sin(Math.PI*life));
      c.restore();
    }
  }
  if(!front){
    rim(0,0,174,.09);
    for(let i=0;i<4;i++){
      const p=(i*.25+clock*1.25)%1;
      const z=.07+.8*p;
      decal(c,lean*z*z,-194*z,93+z*205,122+z*75,'whirlwind',4,3,3*p,.29*alpha*Math.sin(p*Math.PI));
    }
    c.save();
    c.transform(1,0,-lean/195,1,0,0);
    decal(c,0,-113,278,251,'wind-core',4,0,(clock*29)%16,.92*alpha);
    c.restore();
    rim(lean,-182,272,.57);
  }
  // Unwind the funnel into rising cuts on the fifth contact.
  const final=age-startDelay-f.travel;
  if(front&&final>=0){
    const u=unit(final/.27);
    burstArt(c,'jade',0,-28,289,u);
    if(!reduced)scatter(c,'slash',343,u);
  }
  if(front&&!reduced){
    for(let i=0;i<3;i++){
      const u=unit((final+.09-.034*i)/.28);
      if(!u||u===1)continue;
      c.save();c.translate(lean*u,-18-u*(89+34*i));
      c.rotate((i-1)*.65-.33);
      c.scale(i%2?-1:1,1);
      frames(c,'edge-flow',0,u*5,0,0,233+u*179,135+95*u,Math.sin(Math.PI*u));
      c.restore();
    }
  }
  const amount=alpha*(front?.94:.73);
  strand(c,sheet,clock,lean,front,0,amount);
  strand(c,sheet,clock,lean,front,1,amount*.86);
  // A handful of leaves at different heights provide stable visual markers
  // for the rotation. Each turns edge-on before passing behind the funnel.
  const count=reduced?5:15;
  for(let i=0;i<count;i++){
    const z=(i*.618+clock*(.79+.082*(i%4)))%1;
    const a=i*2.4+clock*(11.2+(i%4)*1.24);
    const p=orbit(z,a,1.12+.14*(i%3),lean);
    if((p.depth>0)!==front)continue;
    const opacity=alpha*unit(z*8)*unit((1-z)*6)*(front?1:.72);
    const w=(front?32:21)+4*Math.sin(i*1.8);
    c.save();c.translate(p.x,p.y);
    c.rotate(Math.atan2(.31*Math.cos(a)-.21,-Math.sin(a)));
    if(!reduced&&i%3===0)decal(c,-w*.68,0,2.7*w,w*.76,'whirlwind',4,0,1.5+1.49*Math.sin(i+clock*17),opacity*.82);
    decal(c,0,0,w,w,'whirlwind',4,2,1.5+1.48*Math.sin(17*clock+i),opacity);
    c.restore();
  }
  c.restore();
}

export {launchWind,orbit,drawWind};
