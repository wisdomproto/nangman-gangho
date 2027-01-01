import {atlas,rider,shadow} from './actors.js';
import {poseTrack} from './choreography.js';
import {masterPose,masterBody} from './duel-art.js';
import {kneel} from './stances.js';
import {frames,burstArt,storm,scatter} from './impact-art.js';
import {iceSpire} from './flow-art.js';
import {hd,hdRow} from './hd-effects.js';
import {beats,guardTime,impactAt,litMoon,showTime,iceHits} from './chief-counter.js';

const unit=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{const u=unit(x);return u*u*(3-2*u)};
const rise=(t,a,b)=>smooth((t-a)/(b-a));
const arc=(t,a,b)=>Math.sin(Math.PI*unit((t-a)/(b-a)));
const colors=['#ff9915','#47dffe','#ffc540','#ff679c','#ff5c1e','#69d9ff','#4aefab','#95efff','#bf66ff','#ff722b'];
const bloom=['gold','ice','gold','plum','fire','violet','jade','ice','violet','fire'];
const slot=i=>(i-2)*94.68;
const tracks=[
  [[0,'block'],[.075,'drive',7,0,.13],[.15,'tuck',2,5,.18],[.24,'wings'],[.32,'kick',6],[.43,'tuck'],[.54,'land',-5,0,.17],[.65,'guard']],
  [[0,'open'],[.105,'chamber',-8,0,-.18],[.21,'double',10,4,.15],[.31,'push',12],[.48,'guide'],[.68,'open'],[.87,'seal']],
  [[0,'knee'],[.07,'tuck',-4],[.16,'wings',3,7,-.12],[.285,'rise'],[.36,'tuck',0,3,.2],[.43,'kick',12,0,.25],[.57,'drive'],[.69,'land'],[.8,'guard']],
  [[0,'draw'],[.09,'block'],[.162,'drive',10],[.242,'thrust',13],[.32,'rise',-3,5],[.433,'chop',11,6,.2],[.535,'thrust'],[.67,'draw']],
  [[0,'block'],[.081,'chamber',-5],[.16,'hook',7],[.229,'jab',12],[.302,'guard'],[.39,'smash',9],[.48,'double',10,3,.16],[.64,'open']],
  [[0,'pole'],[.1,'rise',-7],[.147,'chop',7],[.235,'draw'],[.302,'thrust',9],[.415,'sweep',10],[.52,'guide'],[.76,'draw']],
  [[0,'seal'],[.112,'open'],[.204,'wings',0,3],[.298,'sky'],[.402,'aim'],[.5,'point',6],[.67,'open'],[.812,'seal']],
  [[0,'guard'],[.101,'lift'],[.16,'high',-4,4,-.1],[.203,'smash'],[.29,'drive'],[.351,'thrust',9],[.42,'rise'],[.52,'chop',11],[.62,'land'],[.8,'draw']],
  [[0,'draw'],[.081,'drive'],[.128,'thrust',10],[.205,'tuck'],[.31,'chop',4],[.39,'block'],[.5,'rise',-3,8],[.563,'sweep',15],[.66,'thrust'],[.8,'draw']],
  [[0,'double'],[.085,'block',-7],[.17,'rise',0,5],[.269,'drive'],[.341,'thrust',14,3,.21],[.514,'chop',12],[.6,'thrust',7],[.8,'draw']]
];

function halo(c,x,y,w,tint,a){
  if(a<.005)return;
  c.save();c.globalAlpha*=unit(a);
  const g=c.createRadialGradient(x,y,0,x,y,w);
  g.addColorStop(0,'#fffde3');g.addColorStop(.24,tint);g.addColorStop(1,tint+'00');
  c.fillStyle=g;c.fillRect(x-w,y-w,w*2,w*2);c.restore();
}
function flow(c,row,x,y,w,h,t,k=.82){
  frames(c,'qi-currents',row,t*13%6,x,y,w,h,k,true);
}
function edge(c,x,y,angle,w,h,t,row=3,strength=1){
  if(t<0||t>=1)return;
  c.save();c.translate(x,y);c.rotate(angle);
  frames(c,'edge-flow',row,t*5,0,0,w,h,strength*unit(5*(1-t)));c.restore();
}
function wake(c,kind,x,y,w,t,n,dir=0){
  if(t<0||t>1)return;
  for(let i=0;i<n;i++){
    const a=i*2.4-t*.54,k=unit((t-i*.012)*1.35),d=1-(1-k)**2;
    const dx=(Math.cos(a)+dir)*w*d;
    const dy=(Math.sin(a)*.44-.5)*w*d+k*k*w*.67;
    burstArt(c,i%3?kind:'gold',x+dx,y+dy,38+i%4*11,.1+.86*k,unit(5*(1-k)));
  }
}

// All three clocks below are presentation time. Contact is tied to the
// sound and poise award, and the frozen world coordinates are restored.
const landing=[[0,'block'],[.04,'tuck',4,2,.15],[.107,'wings'],[.194,'drive'],[.26,'land'],[.31,'guard']];
function heroPos(s,v){
  const {q,id}=s;
  let x=-116,air=0,face=0,y=0;
  switch(id){
    case 0:
      x+=153*rise(v,.06,.55);air=105*arc(v,.045,.55);if(v>.3)face=Math.PI;
      break;
    case 1:x-=19*(q.age/q.span)*(1-rise(v,.05,.35));break;
    case 2:x+=166*rise(v,0,.514)-55*rise(v,.55,.8);air=116*arc(v,.016,.691);break;
    case 3:{
      const tx=slot(q.answer)*q.dir;
      face=tx<0?Math.PI:0;x=(tx+(tx<0?57:-57))*rise(v,.07,.406);
      y=170*(1-rise(v,.07,.41));air=31*arc(v,.102,.48);break;
    }
    case 4:
      x+=78*rise(v,.105,.49)-17*rise(v,.51,.8);
      x-=14*arc(q.age+v-q.last,0,.26);
      break;
    case 5:x+=101*rise(v,.205,.47);air=22*arc(v,.17,.5);break;
    case 6:
      x=lerp((q.ball-.5)*284*q.dir,-64,rise(v,.03,.48));
      y=24*(1-rise(v,.03,.4));
      air=50*arc(v,.064,.707);break;
    case 7:x+=156*rise(v,.218,.53)-38*rise(v,.55,.81);air=18*arc(v,.14,.54);break;
    case 8:
      x+=302*rise(v,.042,.209)-227*rise(v,.235,.39)+226*rise(v,.426,.613);
      if(v>.192&&v<.39||v>.63)face=Math.PI;
      air=47*arc(v,.18,.43)+27*arc(v,.45,.68);break;
    case 9:x+=67*rise(v,.245,.53)-12*rise(v,.535,.84);break;
  }
  if(q.quiet){x=id===3?0:-109;air=0;face=0}
  const blend=s.focus;
  const from=s.initial(s.g.hero);
  // Vault back over the opponent after crossing to the far side. Both
  // actors must never slide through one another as the camera hands back.
  const back=v-impactAt[id]-.368;
  const vault=!q.quiet&&back>=0&&(id===0||id===8||id===3&&slot(q.answer)*q.dir<0);
  if(vault)face=back<.12?Math.PI:0;
  else if(blend<.24&&v>0)face=0;
  const stand=['guard','open',q.held?'knee':'guard','draw',q.age-q.last<.27?'block':'guard','draw','seal','block','draw',q.held?'double':'chamber'][id];
  return {x:lerp(from.x,x,blend),y:lerp(from.y,y,blend),air:air*blend+(vault?86*arc(back,0,.312):0),face,
    m:vault?poseTrack(landing,face,back):v>0?poseTrack(tracks[id],face,v):poseTrack([[0,stand]],face,0)};
}
function body(c,s,v,alpha=1){
  const p=heroPos(s,v);
  if(alpha===1)shadow(c,p.x,p.y,33-p.air*.1);
  c.save();c.translate(p.x,p.y-p.air);c.globalAlpha*=alpha;
  c.scale(1.09,1.09);
  rider(c,s.g.p,4,s.t,p.face,0,false,p.m);c.restore();
}
function enemy(c,s,x,y,phase,size,ghost=false){
  const {q,id,u}=s,b=q.boss,a=q.cast;
  const tilt=q.quiet?0:arc(u,0,.37);
  const m=masterPose(a,lerp(a.at,a.impact,Math.min(1,phase))+Math.max(0,phase-1)*.17);
  const lift=ghost||q.quiet?0:Math.min(35,m.air)*unit(1-u*10)*(id===2?1-rise(s.v,0,.115):1)+tilt*[44,72,61,30,46,39,51,64,32,63][id];
  shadow(c,x,y,size*.36-lift*.12);
  c.save();c.translate(x,y-lift);c.rotate(.29*tilt);
  if(u<.09||ghost||!kneel(c,atlas,b,-1))masterBody(c,b,-1,m,size);
  c.restore();
}
function opponent(s){
  const {id,q,t,v,u}=s;
  let x=115,phase=.22+.61*unit(q.age/q.span)+.08*Math.sin(t*5)+.56*rise(v,0,.38);
  if(id===0){
    x=lerp(144,18,rise(q.age,1.59,2.96));
    x=lerp(x,-152,rise(v,0,.47))+59*rise(u,0,.38);
  }
  if(id===3)x=slot(q.answer)*q.dir;
  if(id===2)phase=lerp(.22+.54*unit(q.age/q.span),1.13,rise(v,0,.118));
  if(id===4){
    const beat=beats[Math.min(2,q.hits)];
    const after=1-rise(t-q.last,0,.24);
    const approach=unit((q.age-(beat-guardTime-.52))/.87);
    const press=q.hits===3?after:Math.max(approach,after);
    phase=.19+.91*press;
    x-=77*press;
  }
  if(id===6)x=148;
  if(id!==0&&id!==3)x+=38*arc(u,0,.48);
  if(q.quiet&&id!==3)x=115;
  const prev=s.initial(s.g.boss);
  return {x:lerp(prev.x,x,s.focus),y:prev.y*(1-s.focus),phase};
}


function charge(c,s){
  const {x,y}=s.b;
  const {t,id,q}=s;
  const k=unit(q.age*3.9)*(1-rise(s.v,.01,.4));
  if(!k)return;
  halo(c,x,y-51,108,colors[id],.47*k);
  if(q.quiet)return;
  for(let j=0;j<6;j++){
    const p=(t*1.32+j*.243)%1,dy=(j%3)*27;
    const a=j*2.4+.47*p,r=127-95*p;
    burstArt(c,bloom[id],x+r*Math.cos(a),y-dy+54*Math.sin(a)*(1-p),55,.11+.5*p,.94*Math.sin(p*Math.PI)*k);
  }
}
function rock(c,x,y,size,rot,alpha){
  const sheet=atlas.objects;
  if(!sheet)return;
  const w=sheet.width/4;
  c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha*=alpha;
  c.drawImage(sheet,2*w+4,4,w-8,w-8,-size*.5,-size*.88,size,size);c.restore();
}
function rush(c,s){
  const {t,u,v,b,q}=s;
  for(let i=0;i<3;i++){
    const k=rise(u,.02*i,.49);
    rock(c,-223+(i%2)*18-82*k,-38*i-arc(u,0,.53)*i*24,131-i*16,i*.31-k*1.4,1-k);
  }
  if(u<0){
    c.save();c.translate(b.x+45,-42);c.scale(-1,1);
    edge(c,-16,2,0,170+110*rise(v,0,.35),67,(t*2.6)%1,3);
    c.restore();
    if(v)for(let j=1;j<=3;j++)burstArt(c,'fire',b.x+35*j,-15,84,(v*3+j*.26)%1);
  }else{
    hd(c,'crater',u/.62,-156,0,244,100,.97);
    if(!q.quiet)for(let i=0;i<9;i++){
      const r=unit((u-.018*i)/.48);
      rock(c,-178+(57+i*20)*r,-48*(1-r)-Math.sin(Math.PI*r)*(45+i%4*34),25+i%4*10,i+r*6,unit(4*(1-r)));
    }
    wake(c,'fire',-185,-31,122,u/.58,12,.83);
  }
}
function tide(c,s){
  const {t,q,v,u}=s;
  const x=lerp(66-109*unit(q.age/q.span),-65,q.drag);
  const force=rise(v,.055,.54),where=lerp(x,132,force);
  for(let j=0;j<3;j++){
    const fade=unit((.51-u)*3);
    c.save();c.translate(where+(j-1)*26,-21);c.scale(v>.107?1:-1,1);
    const p=(t*1.32+.29*j)%1;
    if(!hdRow(c,'duet',1,p*5,-27,7-j*17,202,98+j*38,fade*(j===1?.95:.64)))
      flow(c,0,0,-15,191,131,t+j*.28,fade*.76);
    c.restore();
  }
  flow(c,0,where-12,-8,245,59,t,unit((.52-u)*3));
  if(v)edge(c,where,-36,-.47,242,226,v/.79,0);
  if(u>0)wake(c,'ice',108,-48,144,u/.61,14,.27);
}
function fault(c,s){
  const {q,v,u,b}=s;
  if(!v){
    const k=unit(q.charge/.77);
    flow(c,2,-116,-6,94+73*k,44+32*k,s.t,.64);
    halo(c,-116,-11,73,'#ffbc1c',.5*k);
    return;
  }
  for(let i=0;i<4;i++){
    const k=(v-.117-i*.059)/.56;
    if(k<0||k>=1)continue;
    const x=61-i*74;
    burstArt(c,'fire',x,-13,134,k,.78);
    if(!hd(c,'fault',k,x,-21,158,112,1))burstArt(c,'gold',x,-15,145,k);
  }
  edge(c,58,-72,.77,224,151,(v-.305)/.412,0);
  burstArt(c,'fire',b.x,-43,235,u/.38);
  hd(c,'crater',u/.6,108,4,239,94,1);
}
function masks(c,s){
  const {q,t,v,u,b}=s;
  const k=rise(q.age,0,.42),real=b.x;
  for(let i=0;i<5;i++){
    const tx=slot(i)*q.dir,x=lerp(0,tx,k),y=3+5*Math.sin(i*3+t*4);
    if(q.answer===i){
      if(!q.result||v<.35){
        halo(c,x,2,68,'#ffb91e',.89);
        burstArt(c,'gold',x,3,91,.105+.036*Math.cos(t*6),1);
        flow(c,2,x,4,113,41,t,.96);
        for(let j=0;j<3;j++)burstArt(c,'gold',x-33+32*j,6,38,.142+.08*Math.sin(5*t+j),.94);
      }
      continue;
    }
    const a=unit((v-.06*Math.abs(i-q.answer))/.43);
    if(a<1){
      c.save();c.globalAlpha*=k*(1-a);
      enemy(c,s,x+(x-real)*.13*a,y-a*51,.22+.45*(Math.sin(t*3+i)+1)*.5,85,true);c.restore();
      if(a)burstArt(c,'plum',tx,-43,143,a);
    }
  }
  if(!v)return;
  for(const d of [-1,1]){
    const p=(v-(d<0?.08:0))/.63;
    edge(c,real,-38,.79*d,261,104,p,3);
  }
  frames(c,'bloom-fall',3,5*v/.93,real,-34,271,221,unit((.94-v)*3));
  burstArt(c,'plum',real,-46,206,u/.46);
}
function blows(c,s){
  const {q,t,v,u,b}=s;
  const since=t-q.last,p=unit(1-since/.37);
  if(!v){
    const a=unit(1-(beats[q.hits]-t)/1.04);
    frames(c,'hand-forms',1,a*3,-17-a*a*45,-103+a*a*58,124,120,.88*a);
  }
  if(p>0){
    burstArt(c,'gold',-81,-38,172,1-p,.93);
    flow(c,2,-110,-21,134,155,t,p*.87);
  }
  if(v){
    for(let j=0;j<3;j++){
      const a=(v-.08*j)/.59;
      if(a<0||a>=1)continue;
      const x=lerp(-80,124,rise(a,0,.64));
      frames(c,'hand-forms',1,5*a,x,-(37+j*20),153,139,unit(5*(1-a)));
    }
    hd(c,'crater',u/.61,114,0,257,109,.94);
    burstArt(c,'fire',b.x,-42,266,u/.49);
    wake(c,'fire',108,-31,148,u/.58,10,.4);
  }
}

// Individual blued steel links recoil toward their own anchor when cut.
function chain(c,s){
  const {q,t,v,u}=s;
  for(let j=0;j<3;j++){
    const cut=j<q.hits,leave=cut?unit((t-q.last+(q.hits-j-1)*.3)/.33):0;
    if(leave>=1)continue;
    for(let i=0;i<20;i++){
      const dx=i/19,from=dx<.5,drop=Math.sin(Math.PI*dx);
      c.save();
      c.globalAlpha*=1-leave;
      c.translate(-91+182*dx+(from?-112:112)*leave,-27+(j-1)*12*(1+drop*1.86)+
        8*drop*Math.sin(t*6+j*2+3*dx)-drop*54*arc(leave,0,1));
      c.rotate(.46*Math.sin(dx*6.2+t*3+j)+leave*i);
      c.scale(1,i%2?.6:1);
      const g=c.createLinearGradient(0,-6,0,6);
      g.addColorStop(0,'#94cadb');g.addColorStop(.26,'#fcffff');g.addColorStop(.52,'#395282');g.addColorStop(1,'#77bdff');
      c.beginPath();c.ellipse(0,0,8,4.5,0,0,2*Math.PI);
      c.lineWidth=5;c.strokeStyle='#13162c';c.stroke();c.lineWidth=3;c.strokeStyle=g;c.stroke();c.restore();
    }
    if(cut)burstArt(c,'ice',0,-61+34*j,132,leave);
  }
  const k=(t-q.last)/.32;
  edge(c,-17,-49,q.hits%2?.7:-.7,233,63,k);
  if(v){
    storm(c,3,0,-39,294,141,(v-.1)/.62,1);
    for(let j=0;j<3;j++)storm(c,1,86+j*29,0,282,133,(u+.1-.056*j)/.49);
  }
}


function poison(c,s){
  const {q,t,v,u}=s;
  const target=(q.safe-.5)*284*q.dir;
  const k=1-rise(v,.1,.47);
  for(let i=-2;i<=2;i++){
    if(Math.abs(i*92-target)<50)continue;
    const x=i*92+(1-k)*i*65;
    flow(c,1,x,-4,157,67,t+i+3,k*.88);
    burstArt(c,'violet',x,-24-(.5+.5*Math.sin(i+t*5))*14,177,.24+.14*Math.sin(t*4+i),.61*k);
  }
  flow(c,0,target,-6,120,51,t,k);
  if(!v)return;
  const p=rise(v,.22,.52),x=lerp(target,149,p);
  frames(c,'bloom-fall',0,5*v/.95,-61,-45,243,223,unit(5*(.95-v)));
  flow(c,0,x,-36,161,119,t,unit((.34-u)*4));
  for(let j=0;j<5;j++){
    const z=(v-.036*j)/.59;
    if(z<0||z>=1)continue;
    const h=arc(z,0,.85);
    burstArt(c,'jade',lerp(-81,154,rise(z,0,.85)),-44+(j-3)*29*h,85,z);
  }
  burstArt(c,'jade',136,-47,272,u/.52);
}
function frost(c,s){
  const {q,t,v,u}=s;
  const hero=-116,after=t-q.last,left=1-q.hits/iceHits;
  if(v<.43){
    const k=.16+.08*(1-left)+.69*rise(v,.02,.43);
    for(let i=-1;i<=1;i++){
      c.save();c.translate(hero+27*i+i*58*rise(v,.05,.37),4);
      c.rotate(i*(.14+.6*rise(v,0,.44)));
      iceSpire(c,0,0,i?122:159,k,(i?.94:.65)*unit((.43-v)*5));c.restore();
    }
    if(after<.37)burstArt(c,'gold',hero+(q.hits%2?27:-23),-34-(q.hits%3)*15,127,after/.37);
  }
  if(v>0){
    wake(c,'ice',hero,-37,94,v/.48,10);
    for(let j=0;j<5;j++){
      const p=(v-.134-.049*j)/.47;
      if(p<0||p>=1)continue;
      const x=-119+j*61;
      iceSpire(c,x,6,148+j*8,p,1);
    }
    edge(c,72,-42,-.79,222,78,(v-.37)/.37);
    burstArt(c,'ice',114,-31,235,u/.48);
  }
}
function moons(c,s){
  const {q,t,v,u}=s;
  const mark=litMoon(q),id=q.age<showTime?q.moons[mark]:q.moons[q.hits-1];
  if(!v){
    for(let j=0;j<3;j++){
      const focus=j===id;
      const x=81+(j-1)*77,y=-116+Math.abs(j-1)*16;
      const hue=['#ff582b','#5dbbff','#ffe27a'][j];
      halo(c,x,y,focus?59:32,hue,focus?.89:.43);
      burstArt(c,['fire','ice','gold'][j],x,y,focus?93:58,.142+.058*Math.sin(t*7+j),focus?.99:.64);
    }
    return;
  }
  for(let j=0;j<3;j++){
    const a=(v-[.061,.24,.443][j])/.41;
    edge(c,56,-53,[0,-.57,.85][j],346,79,a);
    burstArt(c,['fire','ice','gold'][j],112,-41,146,a-.15);
  }
  for(const d of [-1,1]){
    c.save();c.translate(107,-41);c.scale(d,1);
    edge(c,0,0,d*.3,276,246,(u+.121)/.564,0);
    c.restore();
  }
  storm(c,1,98,0,332,200,u/.5);
}
function clash(c,s){
  const {q,t,v,u}=s;
  const split=lerp(-42,74,q.charge)+6*Math.sin(t*21);
  const core=lerp(split,137,rise(v,.02,.44)),k=1-rise(v,.27,.46);
  const a=(t*1.8)%1;
  if(k>0){
    const w=115-core;
    hd(c,'inferno',.14+.52*(.5+.5*Math.sin(t*12)),core+w/2,-31,w+28,104,.95*k);
    for(let j=0;j<2;j++){
      const phase=(a+.5*j)%1;
      storm(c,2,core+w*.5,-33,w+18,86,phase,.9*k);
      edge(c,(core-91)/2,-39,.024*(j?1:-1),core+115,88,.11+.75*phase,3,.94*k);
      burstArt(c,j?'fire':'gold',core,-41,121,phase,k);
    }
    halo(c,core,-42,71,'#fff193',.64*k);
  }
  if(!v)return;
  edge(c,32,-49,-.22,395,143,(v-.17)/.57);
  burstArt(c,'fire',119,-43,265,u/.55);
  for(let j=0;j<5;j++){
    const p=(u-.028*j)/.49;
    if(p<0||p>=1)continue;
    c.save();c.translate(112,-35);c.rotate(j*1.257+.24);
    edge(c,57+69*p,0,0,196,85,p);c.restore();
  }
  wake(c,'gold',109,-41,152,u/.64,16);
}

const stages=[rush,tide,fault,masks,blows,chain,poison,frost,moons,clash];
export function drawCounter(c,g,rect){
  const q=g.lane.parry,{id,age,result,out}=q;
  const v=result==='win'?out:0,u=v-impactAt[id],t=age+out;
  const focus=rise(t,0,.24)*(1-(result==='miss'?rise(out,.35,.7):rise(u,.41,.69)));
  const {x,y,vw,vh}=rect,scale=vw/526;
  const cx=x+vw*.5,cy=y+vh*.535;
  const s={g,q,id,t,u,v,focus,initial:a=>{
    return {x:(a.x-cx)*q.dir/scale,y:(a.y-cy)/scale};
  }};
  const veil=c.createRadialGradient(cx,cy-47,16,cx,cy-42,vw*.84);
  veil.addColorStop(0,['#78321e','#0d4361','#68391b','#562049','#792b1b','#172944','#17433b','#133771','#311559','#581631'][id]);
  veil.addColorStop(1,'#100b23');
  c.save();c.fillStyle=veil;c.globalAlpha=focus*(q.quiet?.57:.83);c.fillRect(x,y,vw,vh);c.restore();
  const shake=q.shake&&u>=0?6*unit(1-u/.26):0;
  c.save();c.translate(cx+shake*Math.sin(u*172),cy+shake*Math.sin(u*106));
  // Ease out for the counter wind-up, then snap in exactly on contact.
  const zoom=q.quiet||result!=='win'?1:1-.05*arc(u,-.32,-.10)+.14*arc(u,-.11,.18)+.036*arc(u,.18,.48);
  c.scale(scale*q.dir*zoom,scale*zoom);
  // Keep the UI and the selectable copies stationary until the player wins.
  // For the moon dash the hero ends on the far side of the strike.
  const dx=id===0?-152:id===3?slot(q.answer)*q.dir:id===6?155:118;
  if(!q.quiet&&result==='win'){
    const pan=rise(v,.035,.41)*(1-rise(u,.26,.65));
    const weight=id===8?.68:id===3?.54:id===0?.50:.35;
    c.translate(-dx*weight*pan,0);
  }
  s.b=opponent(s);
  const b=s.b;
  c.save();c.globalAlpha*=focus;
  if(id!==3)charge(c,s);
  if(id===0||id===3||id===6)stages[id](c,s);
  c.restore();
  enemy(c,s,b.x,b.y,b.phase,id===3?86:Math.min(q.boss.size*1.1,124));
  if(!q.quiet&&v>0)for(let i=4;i>0;i--){
    const a=v-i*.03;
    if(a<0)continue;
    const d=Math.abs(heroPos(s,v).x-heroPos(s,a).x);
    if(d>11)body(c,s,a,(.44-i*.084)*unit(d/48)*focus);
  }
  const encased=id===7&&v<.16;
  if(encased)body(c,s,v);
  c.save();c.globalAlpha*=focus;
  if(id!==0&&id!==3&&id!==6)stages[id](c,s);
  if(u>=0){
    const h=id===0?-32:-44;
    const a=u/.53;
    if(!q.quiet){
      halo(c,dx,h,167,colors[id],unit(1-u*4)*.84);
      c.save();c.translate(dx,h);scatter(c,bloom[id],214,a,.95);c.restore();
      wake(c,bloom[id],dx,h,132,u/.59,9);
    }
    burstArt(c,'gold',dx,h,173,u/.34,.91);
    burstArt(c,bloom[id],dx,h,203,u/.495,.95);
  }
  c.restore();
  if(!encased)body(c,s,v);
  c.restore();
}
