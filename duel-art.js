import {atlas,loadArt} from './actors.js';
import {duelPosition} from './duel.js';
import {chiefColors as aura} from './chiefs.js';
import {cel,flap,rushSpirit,streamers} from './spirit-flight.js';
import {cutMotion} from './technique-effects.js';
import {scatter,storm} from './impact-art.js';

const unit=n=>Math.max(0,Math.min(1,n));
const ease=n=>unit(n)**2*(3-2*unit(n));
const arc=k=>Math.sin(Math.PI*unit(k));
const colors=['','#83f7ff','#ffb649','#ea8bff'];
const ink=['','#1564cf','#d72608','#7c0bbd'];
export const duelSheets=['duel-1','duel-2','duel-3','duel-spirits'];
export function loadDuel(path){
  return loadArt([duelSheets[path-1],duelSheets[3]]);
}

export const chiefSheets=[['chief-a','chief-fx-a'],['chief-b','chief-fx-b']];
const beastRows={4:0,6:1,7:2,9:3};
const chiefFragments=['gold','ice','gold','plum','violet','ice','jade','ice','violet','fire'];
const mentorFragments=[null,'ice','fire','violet'];
export function loadChief(map){
  const files=chiefSheets[map<5?0:1];
  return loadArt(map in beastRows?[...files,'gate-beasts']:files);
}

// Top, bottom, footing, then the six cells. The captain's chain, the fan
// and the raised swords all need extra room on one side of their cells.
const bossCells=[
  [0,236,224,0,235,455,684,910,1134,1374],
  [236,455,447,0,228,455,684,906,1130,1374],
  [455,685,673,0,234,466,686,910,1123,1374],
  [685,911,899,0,234,461,684,906,1121,1374],
  [911,1145,1125,0,225,450,678,910,1124,1374],
  [0,234,226,0,223,458,678,914,1131,1374],
  [234,466,463,0,223,455,676,900,1130,1374],
  [466,686,680,0,223,460,684,905,1118,1374],
  [686,900,892,0,220,446,678,896,1115,1374],
  [900,1145,1133,0,220,442,668,882,1119,1374]
];
function chiefSprite(c,map,size,frame,dir,opacity=1){
  const pic=atlas[chiefSheets[map<5?0:1][0]];
  if(!pic)return false;
  const [top,bottom,foot,...xs]=bossCells[map];
  const left=xs[frame],w=xs[frame+1]-left,h=bottom-top;
  const root=w*.5+(map<5?0:10)-(frame===5?18:0);
  const scale=size/212;
  c.save();c.scale(dir*scale,scale);c.globalAlpha*=opacity;
  c.drawImage(pic,left,top,w,h,-root,top-foot+(frame===2?8:0),w,h);
  c.restore();
  return true;
}
export function chiefPortrait(canvas,map){
  const c=canvas.getContext('2d');
  c.save();c.translate(canvas.width*.5,canvas.height*.97);
  chiefSprite(c,map,canvas.height*.91,0,-1);c.restore();
}
function chiefPose(a,t,k,air,lean,x){
  // Recoil and strike again between spaced hits. Two flanking blows can
  // arrive together, and must not trigger a double recovery.
  const prev=a.beats.findLast(v=>v<=t+.06),next=a.beats.find(v=>v>t+.06);
  const dt=t-(prev??a.impact),ready=next-t;
  const snap=arc((dt+.06)/.245);
  const frame=t>a.last+.28?0:t>a.last+.19?3:prev==null?
    k<.12?0:k<.35?3:4:dt<.16?5:ready<.28?4:3;
  return {row:a.art.row,frame,air:air*.73,lean:lean*.62-.09*arc(k)+.16*snap,x:x*.6+9*snap};
}

// Foot pivots measured on the 256px square cells. Kneeling, extended
// limbs and loose cloth are deliberately excluded from the root position.
const feet=[null,
  [[150,240,143,239,128,239,128,238,134,234,145,239],
   [121,494,131,492,137,461,125,474,136,478,133,494],
   [146,750,147,750,146,750,147,750,143,750,142,750],
   [139,1000,131,985,137,955,116,995,137,996,140,999]],
  [[150,240,143,239,137,240,127,240,118,238,148,240],
   [140,490,137,493,144,480,135,481,139,477,132,489],
   [151,753,148,753,142,754,127,754,120,755,142,750],
   [142,1006,151,1006,145,991,119,978,129,1004,129,1006]],
  [[145,235,143,234,139,235,127,234,138,234,148,234],
   [133,493,122,493,136,455,130,473,133,453,130,493],
   [148,747,149,747,145,747,147,747,147,747,147,747],
   [139,1004,131,1003,142,976,127,997,126,1001,134,1001]]
];
const cuts=[
  [0,256,512,768,1027,1285,1536],
  [0,256,512,768,1024,1280,1536],
  [0,256,512,768,1024,1280,1536],
  [0,256,497,761,1025,1288,1536]
];
function sprite(c,path,size,row,frame,dir,opacity=1){
  const pic=atlas[duelSheets[path-1]];
  if(!pic)return;
  const p=feet[path][row],xs=cuts[row];
  const left=xs[frame],w=xs[frame+1]-left,top=row*256;
  c.save();c.globalAlpha*=opacity;
  const scale=size/228;c.scale(dir*scale,scale);
  c.drawImage(pic,left,top,w,256,left-frame*256-p[2*frame],top-p[2*frame+1],w,256);
  c.restore();
}

// The leap goes up and down on one continuous arc. Hold only the weapon
// pose at the apex. The rest of the body is never suspended in space.
export function masterPose(a,t){
  const wind=a.impact-a.at,u=unit((t-a.at)/wind),age=t-a.impact;
  let row=a.art.row,k=u,dt=age;
  if(a.rush){
    const leg=a.legs.findLast(r=>t>=r.when-.19);
    if(leg&&leg!==a.legs[0]){
      dt=t-leg.when;k=unit(1+dt/.25);
    }
    if(a.art.style==='eclipse'&&t>a.last-.29){row=2;k=unit(1+(t-a.last)/.29);dt=t-a.last}
  }
  const done=ease((t-a.last-.17)/.19),push=ease((k-.74)/.26)*(1-done);
  let frame,air=0,lean=0,x=0;
  if(row===1){
    const flight=unit((u-.19)/.81);
    air=(a.grand?134:104)*4*flight*(1-flight);
    frame=u<.21?0:u<.36?1:u<.53?2:u<.8?3:u<.976?4:5;
    lean=flight<.52?-.11*arc(flight/.52):.14*arc((flight-.52)/.48);
  }else if(row===3){
    frame=k<.3?0:k<.66?1:dt<-.053?2:dt<.065?3:dt<.155?4:5;
    air=(a.path===2?38:13)*arc((dt+.21)/.34);
    lean=.08*arc((dt+.19)/.27);
    x=-5*arc(k);
  }else if(row===2){
    frame=k<.14?0:k<.37?1:k<.77?2:k<.9?3:dt<.18||a.path===2?4:5;
    lean=-.07*arc(k)+.086*push;
    x=-7*arc(k)+7*push;
    if(a.grand&&a.path===1)air=28*ease(k/.6)*(1-done);
  }else{
    frame=k<.17?0:k<.47?1:dt<-.056?2:dt<.067?3:dt<.184?4:5;
    x=-7*arc(k)+9*arc((dt+.105)/.32);
    lean=-.068*arc(k)+.11*arc((dt+.08)/.24);
  }
  if(a.map!=null)return chiefPose(a,t,k,air,lean,x);
  if(done>.75){frame=0;row=0}
  return {row,frame,air,lean,x};
}

export function masterBody(c,e,dir,m,size=e.size){
  if(m){c.translate(m.x*dir,0);c.rotate(m.lean*dir)}
  if(e.chief){
    const frame=m?.frame??(e.moving?[1,2,1,0][Math.floor(e.stride*4)%4]:0);
    return chiefSprite(c,e.chief.map,size,frame,dir);
  }
  if(!atlas[duelSheets[e.master-1]]||e.moving&&!m)return false;
  sprite(c,e.master,size,m?.row??0,m?.frame??0,dir);
  return true;
}
function glow(c,x,y,r,tint,opacity){
  if(opacity<=.01)return;
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,tint);grad.addColorStop(.45,tint+'88');grad.addColorStop(1,tint+'00');
  c.save();c.globalAlpha=unit(opacity);c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
// The painted spirits grow asymmetrically. Each frame has its own bounds,
// so a bright feather cannot leak across from a neighboring frame.
const bounds=[
  [0,310,0,263,538,924,1254],[310,604,0,245,514,920,1254],
  [604,920,0,238,509,921,1254],[920,1254,0,244,499,925,1254]
];
function spirit(c,sheet,box,x,y,w,phase,alpha,dir){
  if(!sheet||alpha<.005)return;
  const [top,bottom,...xs]=box;
  c.save();c.translate(x,y);c.scale(dir,1);
  for(let f=Math.floor(phase);f<=Math.min(3,Math.ceil(phase));f++){
    const sw=xs[f+1]-xs[f],sh=bottom-top;
    const size=w/Math.max(sw,sh*.96);
    c.globalAlpha=unit(alpha*(1-Math.abs(f-phase)));
    c.drawImage(sheet,xs[f],top,sw,sh,-sw*size*.5,-sh*size*.5,sw*size,sh*size);
  }
  c.restore();
}
const emblems=[
  [0,278,0,254,539,840,1122],[278,548,0,254,534,840,1122],
  [548,811,0,249,544,833,1122],[811,1082,0,246,534,835,1122],
  [1082,1402,0,247,528,842,1122],
  [0,280,0,248,541,853,1122],[280,545,0,249,539,852,1122],
  [545,803,0,251,527,850,1122],[803,1042,0,235,514,850,1122],
  [1042,1402,0,232,511,854,1122]
];
// Pose 4 is the swipe, bite or breath. The wolf lands on pose 3 then howls.
// Feet stay on the floor when the silhouette changes height.
const ground=[
  [.76,.77,.83,.78,.79,.79],[.68,.74,.80,.83,.73,.73],
  [.68,.78,.70,.73,.81,.82],[.85,.86,.86,.86,.87,.87]
];
function gateBeast(c,z,k,u,fade,sheet,decal,reduced){
  const {map}=z.duel,row=beastRows[map],dir=z.dir;
  const wolf=row===2,dragon=row===3,bear=row===0;
  const leap=ease((k-(wolf?.36:.65))/(wolf?.64:.35));
  const life=unit((k-.07)*1.12);
  const contact=wolf?3:4;
  const f=k<1?Math.min(contact-1,Math.floor(life*contact)):wolf?3+Math.min(2,Math.floor(u*4)):u<.215?4:5;
  const span=z.r*(dragon?2.76:wolf?2.89:2.71);
  const offset=wolf?-146:dragon?0:bear?-66:-57;
  const x=dir*(offset*(1-leap)-(dragon?0:span*.14)+16*ease(u));
  const y=wolf?-arc(leap)*79:dragon?-23+32*leap:bear?13:0;
  const alpha=unit((k-.045)*6)*(1-ease((u-.4)/.48));
  glow(c,x,y-span*.28,span*.54,aura[map],alpha*.42);
  cel(c,'gate-beasts',row,f,x,y,span,dir,0,alpha,.5,ground[row][f]);
  if(k<1)return;
  if(!reduced){
    if(bear)for(let i=0;i<3;i++){
      c.save();c.translate(0,-42+11*i);c.scale(dir,1);
      cutMotion(c,.72,span*.87,u,'#ffa842');c.restore();
    }
    scatter(c,chiefFragments[map],span*1.1,u);
  }
  if(dragon)decal(c,0,-16,span,span*.6,'fissure',4,3,3*u,fade);
  if(wolf)decal(c,0,-23,span,span*.64,'glacier',4,2,3*u,fade);
  if(sheet)spirit(c,sheet,emblems[map],0,-span*.20,span,3,fade*ease(u*4),dir);
}
function emblem(c,z,k,u,fade,sheet,decal,reduced){
  const {map,art,sx,dir}=z.duel;
  if(map in beastRows&&atlas['gate-beasts'])return gateBeast(c,z,k,u,fade,sheet,decal,reduced);
  const reverse=z.dir!==dir,paired=map===6&&z.focus!==z.x;
  const travel=ease((k-.43)/.57),flow=map===0||map===1||map===5;
  const incoming=reverse?-z.dir*159:sx-z.x;
  const base=flow?incoming*(1-travel):paired?-z.dir*55*(1-travel):0;
  const dx=base+(flow?z.dir*89*ease(u):0);
  const rise=map===2?147*(1-travel):map===3?74*(1-travel):flow?26*arc(travel):0;
  const lift=map===2?64:map===9?90:map===7?78:63;
  const dy=-lift-rise+(map===9||map===7?48*(1-travel):0)-17*ease(u);
  const w=(2*z.r+63)*(paired?.82:1)*(art.rage?1.12:1)*(.83+.17*travel+.09*ease(u));
  const f=k<1?1.96*ease((k-.21)/.79):2+ease(u/.88);
  const opacity=unit((k-.16)*3.4)*fade;
  glow(c,dx,dy,w*.61,aura[map],opacity*.55);
  c.save();c.translate(dx,dy);
  const spin=map===0?2.3:map===5?4.9:map===2?-.84:map===3?.45:0;
  c.rotate(reduced?0:z.dir*(spin*(travel-1)+(map===5?2.7*u:map===1?-.37*arc(k):0)));
  if(sheet)spirit(c,sheet,emblems[map],0,0,w,f,opacity,z.dir);
  else decal(c,0,0,w,w,'ultimates',5,3,f,opacity);
  c.restore();
  if(!reduced&&opacity>.01){
    c.save();c.translate(dx,dy);
    if(map===8||map===0)for(let i=0;i<2;i++)cutMotion(c,i?2.42:.67,w*1.2,unit((k-.56+u)/.92),aura[map],!!i);
    if(map===1||map===3||map===5){
      for(let i=0;i<3;i++){
        const v=(k+u)*5+i*2.094,rx=Math.cos(v)*w*.43;
        if(sheet)spirit(c,sheet,emblems[map],rx,Math.sin(v)*w*.21+23,w*.48,3,opacity*.85,z.dir);
      }
    }
    if(k>=1)scatter(c,chiefFragments[map],w*1.28,u);
    c.restore();
  }
}
// Palm position relative to the planted foot in the six channel frames.
const palms=[null,
  [[40,58],[53,110],[56,144],[48,78],[63,112],[75,104]],
  [[42,70],[3,77],[25,89],[60,99],[91,117],[81,105]],
  [[43,66],[50,107],[27,117],[57,106],[80,115],[92,108]]
];
function chargeOrigin(e,a,pose,k){
  if(e.chief){
    const open=ease((k-.75)/.24);
    return [e.size*(.20+.26*open),e.size*(.70-.27*open)];
  }
  if(pose.row===2)return palms[a.path][pose.frame].map(v=>v*e.size/228);
  return [e.size*.24,e.size*(a.jump?.37+.61*arc(k):.39)];
}
export function windMaster(c,e,t,reduced,decal){
  const a=e.cast;
  if(!a||a.signature!=='duel')return;
  const {path,rank,impact,grand}=a,age=t-impact,k=unit((t-a.at)/(impact-a.at));
  const pose=masterPose(a,t);
  if(!reduced&&(a.rush||a.jump)){
    for(let i=3;i>0;i--){
      const past=t-i*.037;
      if(past<a.at)continue;
      const p=duelPosition(a,past),m=masterPose(a,past);
      if(Math.hypot(p.x-e.x,m.air-pose.air)<9)continue;
      c.save();c.translate(p.x,p.y-m.air);
      if(e.chief)chiefSprite(c,a.map,e.size,m.frame,p.dir,.26-i*.052);
      else sprite(c,path,e.size,m.row,m.frame,p.dir,.26-i*.052);
      c.restore();
    }
  }
  const light=ease(k*4)*(1-ease((t-a.last)/.22));
  if(light<=0)return;
  const power=55+rank*5+27*k;
  const color=aura[a.map]??colors[path];
  const face=Math.cos(e.angle)<0?-1:1;
  c.save();c.translate(e.x,e.y-pose.air);c.scale(face,1);
  c.translate(pose.x,0);c.rotate(pose.lean);
  glow(c,0,-e.size*.43,power,ink[path],light*.47);
  const [reach,lift]=chargeOrigin(e,a,pose,k);
  glow(c,reach,-lift,power*.58,color,light*.81);
  if(!reduced){
    const n=5+rank;
    for(let i=0;i<n;i++){
      const f=(i/n+t*(grand?1.6:1.16))%1,angle=i*2.4+2*f;
      const r=(1-f)*power*.83;
      c.save();c.translate(reach+r*Math.cos(angle),-lift+r*Math.sin(angle));
      c.rotate(angle-.35);c.fillStyle=i%2?color:'#fffacb';c.globalAlpha=arc(f)*light;
      c.fillRect(-5,0,9*(1-f)+3,1.9);c.restore();
    }
  }
  if(age<.14){
    const size=(34+63*k)*(grand?1.2:1)*Math.min(1,e.size/97);
    decal(c,reach,-lift,size,size,'qi',4,[0,0,4,2][path],k*2.9,light*(reduced?.34:.69));
  }
  c.restore();
}
function trail(c,path,x,y,len,alpha,decal){
  const name=path===1?'forces':path===2?'fissure':'thunder';
  decal(c,x,y,len,62,name,4,path===1?2:path===2?3:0,1.55,.94*alpha);
}
// All missile arrivals, column bases and rush strokes use the same geometry
// and timestamps that resolve() checks against the hero.
export function duelStrike(c,z,t,reduced,decal,sheet){
  if(t<z.at)return;
  const a=z.duel,{effect,x,y,impact,dir}=z,{path,rank,grand}=a;
  const dt=t-impact,pre=dt<0,u=unit(dt/z.duration),k=unit((t-z.at)/(impact-z.at));
  const fade=1-ease((u-.5)/.5),phase=3*(1-(1-u)**1.45);
  const size=z.r*2.6+28,scale=1+rank*.035;
  const contact=effect==='beam'||effect==='dash'?z.focus:x;
  c.save();c.translate(contact,y);
  if(effect==='emblem'){
    emblem(c,z,k,u,fade,sheet,decal,reduced);
    c.restore();return;
  }
  if(effect==='spirit'){
    const reverse=dir!==a.dir;
    const start=reverse?-dir*158:(a.legs.at(-1)?.to??a.sx)-contact;
    const launch=unit((k-.16)/.84);
    const pathAt=q=>({x:start*(1-ease(q))-dir*25,y:-47-77*arc(q)});
    const {x:side,y:top}=pathAt(launch);
    const w=(grand?245:212)*scale;
    const row=path===2&&a.art.style==='inferno'&&!reverse?3:path-1;
    const opacity=unit((k-.1)*5)*(1-ease(u*2));
    glow(c,side,top,w*.47,ink[path],k*fade*.64);
    if(!reduced)streamers(c,pathAt,launch,.31,colors[path],14,opacity);
    if(path===2)rushSpirit(c,row===3?2:3,launch,side+dir*u*96,top,w,dir,(launch-.5)*.48,opacity);
    else flap(c,path===1?0:1,launch*1.69,side+dir*u*137,top-u*92,w,dir,(launch-.5)*1.03,opacity);
    if(sheet)spirit(c,sheet,bounds[row],pre?start:dir*52*ease(u),-56,w,pre?0:3,
      pre?arc(k*2.4)*.7:fade*ease(u*5),dir);
    if(!pre&&!reduced)scatter(c,mentorFragments[path],w*1.24,u);
  }else if(effect==='blade'||effect==='sunder'){
    const progress=k**3,big=effect==='sunder';
    const high=(big?229:140)*scale;
    const sign=x<a.x?-1:1;
    const travel=(1-progress)*high*.62;
    c.save();c.translate(travel*sign*.38,-travel-6);
    c.rotate(Math.PI/2+.31*sign);
    const visible=unit(k*3)*(1-ease((u-.09)/.64));
    decal(c,-high*.5,0,high,high*.98,'swords',2,0,progress,visible);
    if(pre&&!reduced)for(const s of [-1,1]){
      decal(c,-high*.75,s*19*(1-progress),high*.83,high*.75,'swords',2,0,k,arc(k)*.52);
    }
    if(!pre)decal(c,0,0,high*.68,high*.6,'swords',2,1,unit(u*2),fade);
    c.restore();
  }else if(effect==='stone'){
    const f=1-k*k;
    decal(c,f*dir*-170,-f*300-33,1.38*size,1.38*size,'ultimates',5,3,pre?k:2+2*u,unit(k*3)*fade);
  }else if(effect==='echo'||effect==='shade'){
    const lunge=1-ease((k-.66)/.34);
    const clone=z.boss.size*.92;
    c.save();c.translate(-dir*(clone*.55+109*lunge),-9-48*lunge);
    const alpha=.68*unit(k*3)*fade;
    const frame=pre?Math.floor(4*k):u<.24?4:5;
    if(a.map!=null)chiefSprite(c,a.map,clone,frame,dir,alpha);
    else sprite(c,path,clone,3,frame,dir,alpha);
    c.restore();
  }
  if(pre){c.restore();return}
  if(!reduced)glow(c,0,-29,size*.73,ink[path],.68*fade);
  c.scale(dir,1);
  if(effect==='dash'||effect==='beam'){
    const len=Math.abs(z.ex-z.x),mid=((z.x+z.ex)*.5-contact)*dir;
    trail(c,path,mid,-38,len+68,fade,decal);
    if(effect==='beam'){
      decal(c,mid,-37,len+56,105,'forces',4,2,phase,fade);
      c.scale(-1,1);decal(c,-mid,-52,len+110,192,'ultimates',5,4,2+2*u,fade);
    }else{
      c.rotate(path===2?-.38:.27);
      decal(c,0,-37,210,150,path===1?'forces':'ultimates',path===1?4:5,0,path===1?phase:2+2*u,fade);
    }
  }else if(effect==='thunder'){
    storm(c,1,0,-14,318,size*1.14,u*1.45,fade);
    decal(c,0,-25,size,size*.67,'thunder',4,3,phase,fade);
  }else if(['cut','echo','cross','shade'].includes(effect)){
    for(let i=0;i<(effect==='cross'?2:1);i++){
      c.save();c.translate(0,-33);c.rotate((i?1:-1)*(.62+.72*ease(u)));
      decal(c,0,0,size*1.3,size*1.1,path===1?'forces':'ultimates',path===1?4:5,0,path===1?phase:2+u*2,fade);
      c.restore();
    }
  }else if(path===1){
    const tall=effect==='pillar'||effect==='land';
    decal(c,0,0,size*1.13,size*.64,'glacier',4,3,phase,fade);
    decal(c,0,-size*.38,size,size*1.06,'glacier',4,tall?0:2,phase,fade);
  }else if(path===2){
    if(effect==='punch')decal(c,0,-33,size,size,'impacts',4,1,phase,fade);
    else{
      decal(c,0,1,size*1.18,size*.57,'fissure',4,0,phase,fade);
      decal(c,0,-size*.31,size*1.03,size,'fissure',4,1,phase,fade);
    }
  }else decal(c,0,-36,size*1.15,size,'thunder',4,3,phase,fade);
  c.restore();
}

// Leave a short flash in front, never a screen-sized mask over both fighters.
export function duelContact(c,z,t,reduced,decal){
  if(!z.hit)return;
  const u=unit((t-z.impact)/z.duration);
  const {path,grand,rank}=z.duel;
  const x=z.ex===z.x?z.x:z.focus;
  const width=(z.r+42)*(1+rank*.022);
  const color=aura[z.duel.map]??colors[path];
  if(u<.54){
    // A glancing spark leaves the player's face visible through hit stop.
    const contact=x-z.dir*21;
    const spot=Math.min(89,width*.81);
    glow(c,contact,z.y-22,spot*.54,color,.34*(1-u/.54));
    decal(c,contact,z.y-22,spot,spot*.78,'impacts',4,[0,0,1,2][path],.65+u*4,.8*(1-u/.54));
  }
  if(!reduced){
    c.save();c.translate(x,z.y-30);
    scatter(c,chiefFragments[z.duel.map]??mentorFragments[path],width*(grand?1.9:1.5),u,.78);
    c.restore();
  }
}
