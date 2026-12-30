import {slamFlight,slamId,stompId,skins} from './codex.js';

// Four views, with the rear quarter and front quarter mirrored for leftward attacks.
// The anchors are the centre of the planted feet in each 256-pixel cell.
const rows=[0,0,1,0,0,2,3,2];
const slamPivot=[[148,146,139,133,131,137],[143,145,141,135,139,141],
  [140,143,138,134,124,138],[145,143,139,134,128,137]];
const stompPivot=[[149,143,132,135,131,132],[145,142,139,132,131,137],
  [140,145,138,136,127,130],[147,148,139,133,128,131]];
const pointPivot=[[142,142,134,120,112,110],[145,143,137,125,124,128],
  [141,140,131,123,114,111],[140,142,132,121,116,115]];
const peakPivot=[218,190,163],peakBase=[325,316,307,314];
const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>unit(t)**2*(3-2*unit(t));
export function formSheets(skin){
  return ['slam','stomp','point','pose'].map(key=>key+'-'+skins[skin].id);
}

// The same row, lean and fingertip anchor drive both the pose and the
// emitted ray. Coordinates below are measured on the pointing atlas.
export function pointPose(a){
  const d=(Math.round(a*4/Math.PI)+8)%8,sign=d>=3&&d<=5?-1:1;
  if(d===6)return {row:3,frame:2,dx:-14,dy:0,x:15,y:-71,sign};
  if(d===5||d===7)return {row:2,frame:3,dx:1,dy:2,x:27,y:-56,sign};
  if(d===2)return {row:1,frame:5,dx:-13,dy:0,x:14,y:-23,sign};
  if(d===1||d===3)return {row:1,frame:5,dx:-1,dy:6,x:14,y:-23,sign};
  return {row:0,frame:5,dx:0,dy:1,x:35,y:-26,sign};
}
// Hand position for the crouch and the two-palm extension, in each of
// the four atlas views. Shift the palm with the seated rider on mounts.
export function palmAnchor(a,ride,push){
  const d=(Math.round(a*4/Math.PI)+8)%8,row=rows[d],sign=d>=3&&d<=5?-1:1;
  const scale=ride===4?1:56/69;
  const x=[14,1,16,0][row]+[24,1,18,0][row]*push;
  const y=[-18,-19,-26,-24][row]+[-10,-10,-14,-28][row]*push;
  return {x:sign*(x*scale+[0,-8,-8,-10,0][ride]),y:y*scale-[42,28,29,31,0][ride]};
}
export function handForm(act,t){
  const age=t-act.at,up=unit(age/act.wind);
  if(act.id===2||act.id===26){
    const after=t-(act.releaseAt??act.at+act.wind);
    const aim=pointPose(act.a);
    const frame=up<.26?0:up<.47?3:up<.67&&aim.frame===5?4:aim.frame;
    return {sheet:'point',frame,up,after,aim};
  }
  if(act.id===3){
    const after=t-(act.releaseAt??act.at+act.wind);
    // Raise both hands, open them on the first pulse, then press down.
    const frame=up<.25?0:up<.56?1:after<.042?2:after<.21?3:after<.265?4:after<.36?5:after<.415?4:0;
    return {sheet:'slam',frame,up,fall:ease((after-.18)/.115)};
  }
  if(act.id===4){
    const after=t-(act.releaseAt??act.at+act.wind);
    return {sheet:'palm',frame:up<.84||after>act.hold-.078?0:1,up,after};
  }
  if(act.id===40){
    const after=age-act.wind;
    if(after>=-.012&&after<.143)return {sheet:'kick',frame:0,up,after};
    const frame=up<.34?0:up<.65?1:up<1?2:after<.19?2:after<.247?1:0;
    return {sheet:'stomp',frame,up,after};
  }
  if(act.id===48){
    const after=t-(act.releaseAt??act.at+act.wind);
    // The rear angle has a clear intermediate raised hand. From the
    // front, lift on the pointing side to avoid swapping hands mid-gesture.
    const rear=Math.sin(act.a)<-.38;
    const frame=up<.105?0:up<.18?(rear?1:3):up<.826?2:after<0?3:after<.095?4:5;
    return {sheet:'point',frame,up,after};
  }
  if(act.id===stompId){
    const after=age-act.wind;
    // The foot leaves the ground, pauses at knee height, and lands on the emission tick.
    const frame=up<.21?0:up<.43?1:up<.83?2:up<1?3:after<.09?4:after<.23?5:after<.305?4:0;
    return {sheet:'stomp',frame,up,after};
  }
  if(act.id!==slamId)return null;
  const launch=.105,release=act.releaseAt??act.at+act.wind;
  const land=act.landedAt??release+slamFlight;
  const flight=unit((age-launch)/(land-act.at-launch));
  const recovery=t-land;
  // The shadow stays under the feet. Use the same clock for every skin
  // and strike the floor exactly on the damage tick.
  const air=4*flight*(1-flight)*(108+flight*53);
  const fall=unit((flight-.58)/.42);
  const frame=age<.055?0:age<launch?4:flight<.13?1:flight<.32?2:
    flight<.64?6:flight<.75?2:flight<.85?3:flight<.97?4:
    recovery<.103?5:recovery<.151?4:0;
  const facing=act.facing??act.a,side=Math.cos(facing)<0?-1:1;
  const tilt=side*(.17*Math.sin(fall*Math.PI)-.11*Math.sin(flight*Math.PI));
  return {sheet:'slam',frame,up,fall,air,facing,tilt};
}

// After two banks of four views come the front diagonals, including
// the chamber, double push, raised knee, landing and short kick.
function diagonalCell(m){
  if(m.sheet==='pose')return m.frame;
  if(m.sheet==='palm'&&m.planted)return 20+m.frame;
  if(m.sheet==='stomp'&&m.facing!==undefined){
    if(m.frame===1)return 22;
    if(m.frame===4)return 23;
  }
  if(m.sheet==='kick'&&m.facing!==undefined)return 24;
  return -1;
}
export function drawForm(c,atlas,skin,x,base,size,dir,flip,m,paint=null){
  const draw=(id,...args)=>paint?paint(id,...args):c.drawImage(...args);
  const row=m.aim?.row??rows[dir],peak=m.frame===6,stomp=m.sheet==='stomp';
  const diagonal=dir===1||dir===3?diagonalCell(m):-1;
  if(m.sheet==='pose'||diagonal>=0){
    const pic=atlas['pose-'+skins[skin].id];
    if(pic){
      // The planted foot is at 268 in the source 280px cell.
      const w=pic.width/10,h=pic.height/11,span=size*280/234;
      const cell=diagonal>=0?80+diagonal:row*10+(m.frame>=10?40:0)+m.frame%10;
      c.save();c.translate(x,base);c.scale(flip,1);
      draw(30+cell,pic,cell%10*w,Math.floor(cell/10)*h,w,h,-span/2,-span*268/280,span,span);
      c.restore();return true;
    }
    if(m.sheet==='pose')return false;
  }
  if(m.sheet==='palm'){
    const pic=atlas['dragon-palm'];
    if(!pic)return false;
    const cw=pic.width/6,ch=pic.height/4,col=skin*2+m.frame;
    const wind=ease(m.up/.72),press=ease((m.up-.67)/.33)*(1-ease((m.after-.33)/.17));
    const spring=Math.sin(Math.PI*unit((m.after+.055)/.18));
    const forward=m.planted?0:(-5*wind+11*press+3*spring)*size/69;
    const scale=size/231;
    c.save();c.translate(x+forward*Math.cos(dir*Math.PI/4),base+forward*Math.sin(dir*Math.PI/4));
    c.scale(flip,1);c.rotate(!m.planted&&(row===0||row===2)?-.061*wind+.102*press:0);
    draw(207+row*2+m.frame,pic,col*cw,row*ch,cw,ch,-129*scale,-246*scale,cw*scale,ch*scale);
    c.restore();return true;
  }
  const kick=m.sheet==='kick';
  const key=kick?'wind-kick':peak?'slam-peak':m.sheet+'-'+skins[skin].id;
  const pic=atlas[key];
  if(!pic)return false;
  const cw=pic.width/(peak||kick?3:6),ch=pic.height/4;
  if(kick){
    const scale=size/331,k=unit((m.after+.012)/.155),b=Math.sin(k*Math.PI);
    const pivot=[145,171,143,142][row];
    c.save();c.translate(x,base-5*b);c.scale(flip,1);c.rotate(.075*(1-2*k));
    draw(215+row,pic,skin*cw,row*ch,cw,ch,-pivot*scale,-345*scale,cw*scale,ch*scale);
    c.restore();return true;
  }
  const point=m.sheet==='point';
  const pivot=point?pointPivot[row][m.frame]:peak?peakPivot[skin]:(stomp?stompPivot:slamPivot)[row][m.frame];
  const foot=point?240:peak?peakBase[row]:stomp?241:skin===2?239:237;
  const scale=size/(peak?273:skin===2?229:223);
  const lean=point?ease(m.up*3)*(1-ease((m.up-.8)/.2)):stomp?ease(m.up*1.6)-ease((m.up-.7)/.3):ease(m.up)-ease(m.fall);
  const forward=point?ease((m.up-.84)/.16)*(1-ease(m.after/.34)):stomp?ease((m.up-.76)/.24)*(1-ease(m.after/.33)):ease((m.fall-.42)/.58);
  if(m.aim){
    const lean=ease((m.up-.19)/.5)*(size/69);
    x+=flip*m.aim.dx*lean;base+=m.aim.dy*lean;
  }
  const tilt=m.aim?0:(row===0||row===2)?-.043*lean+.054*forward:0;
  c.save();c.translate(x,base);c.scale(flip,1);c.rotate(tilt);
  draw(peak?219+row:(point?183:stomp?159:135)+row*6+m.frame,pic,(peak?skin:m.frame)*cw,row*ch,cw,ch,-pivot*scale,-foot*scale,cw*scale,ch*scale);
  c.restore();return true;
}
