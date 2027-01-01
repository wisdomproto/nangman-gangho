import {atlas} from './actors.js';
import {furyCell} from './stances.js';
import {frames,burstArt,scatter} from './impact-art.js';
import {furies} from './fury.js';

const unit=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,k)=>a+(b-a)*k;
const rise=(t,a,b)=>{const k=unit((t-a)/(b-a));return k*k*(3-2*k)};
const arc=(t,a,b)=>Math.sin(Math.PI*unit((t-a)/(b-a)));
const colors=['#ff6129','#5efaff','#ff8c2d','#ff79c4','#ffcf47','#42ffeb','#a1ff32','#7cdcff','#ff1768','#ff431f'];
const flecks=['fire','ice','fire','plum','gold','ice','jade','ice','violet','fire'];
export {colors as furyColors,flecks as furyFlecks};
const striking=[[6,6,7],[6,6,6,7,4,6,7],[7,7,4,7],[6,4,6,7,6],[6,7,6,7],
  [6,7,4,7],[6,7,6,4,7],[6,4,6,4,6,7,7],[6,4,7,6,7],[4,7,4,6,4,7]];
const reach=[[12,53],[21,43],[20,41],[-28,46],[-15,90],[-25,81],[46,42],[48,12]];
// Sample repeated strokes on the contact clock. A return dash can turn and
// take off a second time, without sliding in the previous follow-through.
export function furyPose(a,t){
  const {map,at,impact,beats,last}=a;
  const u=unit((t-at)/(impact-at)),wind=arc(u,0,1),swing=arc(t,impact-.12,impact+.17);
  let hit=-1;
  for(let n=0;n<beats.length&&t>=beats[n]-.039;n++)hit=n;
  const since=t-beats[hit],next=beats[hit+1],gap=next-beats[hit];
  let frame;
  if(hit<0)frame=u<.11?0:u<.47?3:u<.75?4:a.jump||a.rush?5:4;
  else if(t>last+.30)frame=0;
  else if(t>last+.17)frame=3;
  else if(next&&gap>.23&&since>gap*.51)frame=a.rush?5:a.jump?3:4;
  else if(a.art.fury===0)frame=striking[map][hit];
  else frame=a.jump||!a.rush&&hit%2===1?7:6;
  let air=0;
  if(a.jump){
    const f=unit((u-.22)/.78);
    air=(map===2?143:113)*4*f*(1-f);
    if(f>.85&&f<.95)frame=6;
  }else if(a.rush){
    for(const leg of a.legs)air+=arc(t,leg.when-.18,leg.when+.15)*(map===8?46:19);
  }else if([3,6,7,9].includes(map))air=22*rise(u,.32,.94)*(1-rise(t,last-.09,last+.17));
  const kick=hit<0?0:arc(since,-.04,Math.min(.19,gap||.19));
  return {furyFrame:frame,frame:Math.min(5,frame),row:a.art.row,air,hand:reach[frame],
    lean:-.076*wind+.082*kick,x:-6*wind+7*kick+3*swing};
}

// Six painted cels, on one sheet per fight. Blend the trailing edge of
// each drawing, retaining the sharp leading edge for most of the exposure.
function cel(c,i,frame,x,y,size,alpha=1){
  const img=atlas['wrath-'+(i+1)];
  if(!img){burstArt(c,flecks[i],x,y,size,unit(frame/5),alpha);return}
  const w=img.width/3,h=img.height/2,k=Math.floor(frame),blend=rise(frame-k,.28,1);
  const opacity=c.globalAlpha;
  for(let n=0;n<2;n++){
    const f=k+n,a=alpha*(n?blend:1-blend);
    if(a<=.005||f>5||f<0)continue;
    c.globalAlpha=unit(opacity*a);
    c.drawImage(img,f%3*w+1,(f>>1)*h+1,w-2,h-2,x-size*.5,y-size*.5,size,size);
  }
  c.globalAlpha=opacity;
}

export function wrathStrike(c,z,t,quiet){
  const i=z.duel.map,age=t-z.impact,u=unit(age/z.duration);
  const lead=[.19,.19,.32,.24,.18,.34,.26,.39,.31,.39][i];
  if(age< -lead)return;
  const k=unit(1+age/lead),last=z.impact===z.duel.last;
  const w=(z.r*2.28+46)*(last?1.19:1),fade=(1-rise(u,.62,1))*(quiet?.69:1);
  const lift=(1-k*k)*(quiet?0:1),angle=Math.PI;
  c.save();c.translate(z.x,z.y);
  if(z.effect==='chain'){
    const span=Math.abs(z.ex-z.x),dir=Math.sign(z.ex-z.x)||1;
    // The wake contracts from the embedded anchor back to the captain.
    c.scale(dir,1);
    frames(c,'qi-currents',0,k*2.1+2.9*u,span*.5,-23,span+93,66,fade*k);
    cel(c,i,1+k*2+u*2,span*rise(age,-.12,.18),-48,117,k*fade);
  }else{
    c.scale(z.dir*([4,5].includes(i)?-1:1),1);
    const dx=lift*[87,39,0,129,41,-63,15,0,0,-21][i];
    const dy=lift*[0,4,-99,-35,-19,-104,-8,-173,-24,-171][i];
    const height=[.21,.36,.39,.26,.31,.4,.36,.39,.28,.38][i];
    c.translate(dx,dy-w*height);
    if(i===3&&!quiet)c.rotate(-.42*angle*lift);
    const f=age<0?2.47*k:2.47+2.53*(1-(1-u)**1.72);
    cel(c,i,f,0,0,w,fade*rise(k,0,.42)*(last?.99:.91));
    if(!quiet&&age>=0)scatter(c,flecks[i],w*1.09,u,fade*.73);
  }
  c.restore();
}

// A continuous camera, centred on a pair, not just one fighter. All hit
// tests still use world coordinates. Keep telegraphed areas inside the frame.
export function chiefView(g,r){
  const b=g.boss,l=g.lane;
  if(!b?.chief||b.hp<=0||g.reducedMotion||g.peek||g.dock||g.trial&&!g.relay)return r;
  const ratio=r.vh/r.vw,side=ratio<1,q=l.fury;
  if(q&&!q.quiet){
    // Both ends of the push must match the normal duel framing.
    const base=duelView(g,r);
    const u=q.age/q.span,stop=rise(u,0,.28)*(1-rise(u,.73,1));
    const punch=arc(u,.30,.445),pull=rise(u,.44,.79);
    const w=mix(base.vw,Math.max(side?420:259,b.size*(2.32+.46*pull-.22*punch),b.size*1.83/ratio),stop);
    const shake=g.p.screenShake===false?0:5*arc(u,.31,.46);
    const cx=mix(base.x+base.vw/2,b.x+q.side*9,stop)+shake*Math.sin(146*q.age);
    const cy=mix(base.y+base.vh/2,b.y-b.size*(.4+.07*punch),stop)+shake*Math.sin(208*q.age);
    return {x:cx-w/2,y:cy-w*ratio/2,vw:w,vh:w*ratio};
  }
  return duelView(g,r);
}
function duelView(g,r){
  const b=g.boss,l=g.lane,t=g.time,h=g.hero,a=b.cast;
  const {x,y,vw,vh}=r,ratio=vh/vw,side=ratio<1;
  const seen=l.sighted==null?0:rise(t,l.sighted,l.sighted+.45);
  if(!seen&&!a)return r;
  const focus=seen||rise(t,a.at,a.at+.33);
  const entrance=seen?arc(t,l.sighted,l.sighted+.88):0;
  let pull=0,drive=0,clash=0,height=0,follow=b.x;
  if(a){
    pull=arc(t,a.at,a.impact);
    if(a.jump)height=126*arc(t,a.at+(a.impact-a.at)*.19,a.impact);
    for(const step of a.legs){
      drive=Math.max(drive,arc(t,step.begin-.11,step.end+.14));
      // Start the pan before a dash and let it settle after the actual
      // strike. It stays deterministic when scrubbing in the viewer.
      if(t>=step.begin-.19&&t<step.end+.20){
        const shift=rise(t,step.begin-.19,step.end+.20)-rise(t,step.begin,step.end);
        follow+=(step.to-step.from)*shift;
      }
    }
    for(const beat of a.beats)clash=Math.max(clash,arc(t,beat-.07,beat+.23));
  }
  const duel=side?Math.max(562,383/ratio):508;
  let w=duel*(1-.068*entrance-.052*pull+.088*drive-.058*clash);
  const rift=l.reversal;
  if(rift&&t<rift.until){
    const dt=t-rift.at,p=rift.peak;
    w*=1+.08*arc(dt,0,p)-.14*arc(dt,p-.04,p+.32);
    follow+=rift.side*27*arc(dt,0,p);
  }
  let min=Math.min(h.x-63,b.x-b.size*.68),max=Math.max(h.x+63,b.x+b.size*.68);
  for(const z of l.hazards){
    if(!z.duel||t<z.at-.57||t>z.impact+.46)continue;
    const k=rise(t,z.at-.57,z.at)*(1-rise(t,z.impact,z.impact+.46));
    min=Math.min(min,mix(z.focus,Math.min(z.x,z.ex)-z.r-15,k));
    max=Math.max(max,mix(z.focus,Math.max(z.x,z.ex)+z.r+15,k));
  }
  let shot=mix(h.x,follow,(b.fury?.32:.5)+.08*entrance+.06*pull);
  if(rift&&t<rift.until){
    // A long Daoist retreat used to push the far half of the ice prison
    // outside a narrow screen. Frame both endpoints through the last shards.
    const dt=t-rift.at,k=rise(dt,0,.25)*(1-rise(dt,rift.last+.16,rift.last+.53));
    min=mix(min,Math.min(min,b.x-186),k);
    max=mix(max,Math.max(max,b.x+186),k);
    shot=mix(shot,b.x+(h.x-b.x)*.25,k);
  }
  w=Math.max(w,max-min+18,(Math.abs(h.y-b.y)+b.size+height+83)/ratio);
  const px=Math.min(min+w/2,Math.max(max-w/2,shot));
  const py=(h.y+b.y)*.5-36-height*.36;
  const sx=g.p.screenShake===false?0:g.shake*Math.sin(t*172)*.7;
  const sy=g.p.screenShake===false?0:g.shake*Math.cos(t*148)*.7;
  const wide=mix(vw,w,focus);
  return {x:mix(x+vw/2,px+sx,focus)-wide/2,y:mix(y+vh/2,py+sy,focus)-wide*ratio/2,vw:wide,vh:wide*ratio};
}

// Intrusive spectacle stays on a separate clock. At no point in this
// sequence is the player required to read a marker or touch a button.
function portrait(c,img,rect,color,phase,quiet){
  if(!img)return;
  const {x,y,vw,vh}=rect,wide=vw>vh;
  const open=rise(phase,.045,.17)*(1-rise(phase,.65,.8));
  if(open<=0)return;
  c.save();
  c.translate(x+vw*.5,y+vh*(wide?.16:.265));
  c.rotate(wide?-.023:-.079);
  const height=Math.min(vh*(wide?.198:.167),vw*.355),w=height*img.width/img.height;
  const left=-vw*.55+(!quiet?vw*((1-open)*.22-.15*phase):0);
  const h=open*height;
  c.fillStyle='#15091c';c.fillRect(-vw,-h*.5-height*.032,vw*2,h+height*.067);
  c.fillStyle=color;
  c.fillRect(-vw,-h*.5-height*.019,vw*2,height*.017);
  c.fillRect(-vw,h*.5,vw*2,height*.017);
  c.beginPath();c.rect(-vw,-h*.5,vw*2,h);c.clip();
  const cover=Math.max(1,vw*1.25/w);
  c.drawImage(img,left,-height*cover*.5,w*cover,height*cover);
  if(!quiet){
    const light=c.createLinearGradient(-vw*.5,0,vw*.5,0);
    const t=unit((phase-.16)/.36);
    light.addColorStop(0,'#ffffff00');light.addColorStop(Math.max(0,t-.24),'#ffffff00');
    light.addColorStop(t,'#fff4c94a');light.addColorStop(Math.min(1,t+.14),'#ffffff00');
    c.fillStyle=light;c.fillRect(-vw*.5,-h*.5,vw,h);
  }
  c.restore();
}
function inscription(c,r,map,u,quiet){
  const {x,y,vw,vh}=r,[title,words]=furies[map],wide=vw>vh;
  const k=rise(u,.255,.356)*(1-rise(u,.8,.945));
  if(!k)return;
  const em=Math.min(vh*.117,vw*.134);
  c.save();c.globalAlpha=k;
  c.translate(x+vw*.5,y+vh*(wide?.81:.68)+(quiet?0:em*(1-k)*.48));
  c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
  function label(str,style,dy,ink,edge){
    c.font=style+',Jua,sans-serif';
    const m=c.measureText(str),base=dy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5;
    c.strokeStyle='#1b0b17';c.lineWidth=edge;c.fillStyle=ink;
    c.strokeText(str,0,base,vw*.88);c.fillText(str,0,base,vw*.88);
  }
  const metal=c.createLinearGradient(0,-em*.48,0,em*.45);
  metal.addColorStop(0,'#fffef2');metal.addColorStop(.48,'#fff6cf');
  metal.addColorStop(1,colors[map]);
  c.save();c.rotate(-.045);
  c.shadowColor='#130515';c.shadowBlur=5;
  label(title,em+'px Brush',0,metal,em*.09);
  c.restore();
  label(words,(em*.37)+'px Jua',em*.81,'#fff6dc',em*.095);
  c.restore();
}
export function drawFury(c,g,r,hero,original){
  const {x,y,vw,vh}=r,q=g.lane.fury,b=g.boss,i=b.chief.map;
  const quiet=q.quiet,age=q.age/q.span,u=quiet?.51:age;
  const size=b.size,color=colors[i],kind=flecks[i];
  const dark=quiet?.58:rise(u,0,.14)*(1-rise(u,.78,1));
  const f=age-.32;
  if(dark<.96)hero(c,g,[]);
  const bg=c.createRadialGradient(b.x,b.y-size*.49,0,b.x,b.y-size*.49,Math.min(vw,vh)*.78);
  bg.addColorStop(0,color);bg.addColorStop(.47,'#27152e');bg.addColorStop(1,'#0d0619');
  c.save();c.globalAlpha=dark*.91;c.fillStyle=bg;c.fillRect(x,y,vw,vh);c.restore();
  c.save();c.translate(b.x,b.y);
  c.fillStyle='#210a2088';c.beginPath();c.ellipse(0,0,size*.39,size*.09,0,0,Math.PI*2);c.fill();
  if(!quiet){
    if(f<0){
      // Draw the element in towards the core, then release it with the new form.
      const charge=rise(u,0,.32);
      c.save();c.translate(0,-size*.48);
      scatter(c,kind,size*2.28,1-charge*.91,dark);
      cel(c,i,2.65*charge,0,0,size*1.86,arc(u,.025,.32)*.72);
      c.restore();
    }
    if(f>-.095&&f<.47){
      const p=unit((f+.095)/.565);
      cel(c,i,p*5,0,-size*.52,size*2.21,arc(p,0,1)*.95);
    }
    if(f>0)burstArt(c,kind,0,-size*.47,size*2.86,f/.53,.88);
    if(f>.09&&f<.59)scatter(c,kind,size*2.57,(f-.09)/.5);
  }
  const side=q.side,frame=u<.349?3:u<.52?4:u<.61?5:u<.73?7:0;
  const hop=quiet?0:arc(u,.44,.605);
  c.translate(0,-hop*size*.1);
  if(!quiet)c.rotate(-side*.064*arc(u,.08,.31)+side*.058*arc(u,.57,.725));
  if((u<.32||!furyCell(c,atlas,i,frame,side,size)))
    original(c,i,size,u<.09?0:u<.22?3:4,side);
  c.restore();
  if(!quiet&&f>-.028&&f<.13){
    burstArt(c,kind,b.x,b.y-size*.55,size*1.63,(f+.028)/.158,.92);
  }
  if(!quiet&&u>.58&&u<.95){
    c.save();c.translate(b.x,b.y-size*.04);c.scale(1,.27);
    burstArt(c,kind,0,0,size*2.05,(u-.58)/.37,.91*dark);
    c.restore();
  }
  // Cinemascope mattes for the eye cut-in and the title. Fade back to
  // the road before returning control.
  c.save();c.fillStyle='#0a0614';c.globalAlpha=dark;
  const bar=vh*(vw>vh?.041:.115)*dark;
  c.fillRect(x,y,vw,bar);c.fillRect(x,y+vh-bar,vw,bar);c.restore();
  portrait(c,atlas['glare-'+(i+1)],r,color,u,quiet);
  inscription(c,r,i,u,quiet);
}
