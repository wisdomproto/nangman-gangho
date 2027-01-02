import {atlas,shadow} from './actors.js';
import {arenaReady,flyingBooks} from './arena.js';
import {fallingOre,brokenOre} from './raid-effects.js';
import {bell,guardWave,poseAt} from './flow-art.js';
import {frames,burstArt} from './impact-art.js';

const tau=2*Math.PI;
export function arenaView(g,w,h,shake){
  const portrait=h>w;
  const vw=portrait?Math.max(572,w/h*826):Math.max(966,w/h*596),vh=vw*h/w;
  return {vw,vh,x:g.arena.x-(portrait?.5:.46)*vw+shake*Math.sin(g.time*164),
    y:g.arena.y-(portrait?.461:.535)*vh+shake*Math.cos(g.time*157)};
}
export function court(c,g,x,y,vw,vh){
  const a=g.arena,dx=a.x-x,dy=a.y-y;
  if(a.archive)return archiveCourt(c,dx,dy,vw,vh);
  const pic=a.chase||a.mine||a.citadel?atlas.expeditions:atlas.arenas,half=pic.width/2;
  const left=a.vault||a.chase||a.citadel;
  const w=vw*(vw>vh?1.08:1)+20,h=g.showcase?vh*2.43:Math.max(2*dy,2*(vh-dy),Math.min(w*2,1000))+12;
  c.drawImage(pic,(left?0:half)+3,1,half-6,pic.height-2,g.showcase?(vw-w)*.5:dx-w/2,dy-h/2,w,h);
  const shade=c.createLinearGradient(0,0,0,vh);
  shade.addColorStop(0,'#150b2844');shade.addColorStop(.29,'#42173200');
  shade.addColorStop(.63,'#43161700');shade.addColorStop(1,'#210f27a1');
  c.fillStyle=shade;c.fillRect(0,0,vw,vh);
}
export function expeditionItem(c,index,x,y,size){
  const pic=atlas['expedition-items'],cell=pic.width/2;
  c.drawImage(pic,index%2*cell+2,(index>>1)*cell+2,cell-4,cell-4,x-size/2,y-size/2,size,size);
}
function mineFx(c,g){
  const {rock:z,shards=[]}=g.arena,t=g.time;
  for(const s of shards){
    const k=(t-s.at)/.53;
    if(k<1)brokenOre(c,s.raider,s.x,s.y,k,147,g.reducedMotion);
  }
  if(!z)return;
  if(!z.done)return fallingOre(c,g,z);
  const k=(t-z.done)/.54;
  if(!z.smashed||k>=1)return;
  const y=z.y-41;
  // The hammer closes the distance in the first few ticks. Its head splits
  // into fragments as the mineral-specific eruption takes over.
  const swing=Math.min(1,k/.16),breakup=Math.max(0,(k-.16)/.84);
  frames(c,'relic-break',1,poseAt(3*swing+2*breakup),z.x-32*(1-swing),
    z.y-59-43*(1-swing),162,162,Math.min(1,(1-k)*3));
  brokenOre(c,z.raider,z.x,z.y,k,215,g.reducedMotion);
  for(const e of g.mobs)for(let j=0;j<5;j++){
    const u=Math.max(0,Math.min(1,2*k-j*.075));
    glint(c,z.x+(e.x-z.x)*u,y+(e.y-38-y)*u-37*Math.sin(Math.PI*u),12-j,1-k);
  }
}
function ropeFx(c,g){
  const e=g.arena.target,h=g.hero,t=g.time;
  if(e.hp<=0)return;
  if(e.flight){
    const k=Math.min(1,Math.max(0,(t-e.flight.at+.58)/.58));
    for(let i=1;i<5;i++){
      const u=i*.17;
      glint(c,e.x+(e.flight.x-e.x)*u,e.y+(e.flight.y-e.y)*u,6,k*(1-u));
    }
  }
  if(!(e.bound>t))return;
  const age=t-e.boundAt,k=Math.min(1,age/.17),x=e.x,y=e.y-e.size*.37;
  c.save();c.lineCap='round';
  if(age<.45){
    c.globalAlpha=Math.min(1,(.45-age)*5);
    c.beginPath();c.moveTo(h.x,h.y-32);
    c.quadraticCurveTo((x+h.x)/2,(y+h.y)/2+17,x,y);
    c.strokeStyle='#914221';c.lineWidth=6;c.stroke();
    c.strokeStyle='#fff38a';c.lineWidth=3;c.stroke();
    burstArt(c,'gold',x,y,126,age/.45,.84);
    if(!g.reducedMotion){
      const slide=Math.min(1,age/.15);
      burstArt(c,'gold',h.x+(x-h.x)*slide,h.y-32+(y-h.y+32)*slide,64,slide);
    }
  }
  for(let i=-1;i<2;i++){
    c.beginPath();c.ellipse(x,y+i*8,53-27*k,11,i*.23,0,Math.PI);
    c.strokeStyle='#a64b29';c.lineWidth=6;c.stroke();c.strokeStyle='#ffe474';c.lineWidth=3;c.stroke();
  }
  // Move the knot with the tightening loop. Keep the bound status visible.
  expeditionItem(c,2,x+39-20*k,y+9+7*Math.sin(k*Math.PI),39);
  c.restore();
}
function glint(c,x,y,r,alpha){
  c.save();c.translate(x,y);c.globalAlpha=alpha;c.fillStyle='#fffbd6';
  c.beginPath();c.moveTo(0,-r);c.lineTo(r*.18,-r*.16);c.lineTo(r*.78,0);
  c.lineTo(r*.18,r*.14);c.lineTo(0,r);c.lineTo(-r*.18,r*.14);c.lineTo(-r*.78,0);c.lineTo(-r*.18,-r*.16);
  c.fill();c.restore();
}
export function timingBand(g,w,h){
  const u=timingProgress(g);
  if(u>=1)return;
  const y=h>w?Math.max(.23*h,.46*w):.2*h,span=Math.min(w,h*(h>w?.48:.66));
  return {u,y,span,bottom:y+span*.089};
}
export function arenaMotes(c,g,x,y,w,h,band){
  if(g.arena.archive)paintBooks(c,g);
  if(band)timingBanner(c,g,x+w/2,y+band.y,band.span,band.u);
  if(g.reducedMotion)return;
  const a=g.arena,t=g.time;
  for(let i=0;i<17;i++){
    const u=(i*.38197+t*(a.chase?.19:a.mine?.074:.11)*(1+i%3*.24))%1;
    const px=x+(i*233.49+t*(a.chase?51:12)+Math.sin(i+t)*9+10)%w;
    const py=y+(a.vault||g.boss?u:1-u)*h;
    const fade=Math.sin(u*Math.PI);
    if(a.vault){glint(c,px,py,3+i%5,fade*.73);continue}
    c.save();c.translate(px,py);c.globalAlpha=fade*.74;
    if(a.mine){
      c.rotate(t*.51+i);c.fillStyle=i%2?'#8dfaff':'#e6c1ff';c.fillRect(-1.6,-1.6,3.2,3.2);
    }else{
      c.rotate(a.chase?.67+Math.sin(i+t)*.3:i*6+t*2);
      c.fillStyle=a.chase?(i%2?'#ff621c':'#ffdc8a'):'#ff8eaf';
      c.beginPath();c.ellipse(0,0,a.chase?1.1:2,a.chase?3:5,0,0,tau);c.fill();
    }
    c.restore();
  }
}
export function treasure(c,g){
  const v=g.arena.vault,t=g.time,part=atlas.objects.width/4;
  const hurt=Math.max(0,(v.hurt-t)/.22),now=g.reducedMotion?0:t;
  c.save();c.translate(v.x,v.y);
  shadow(c,0,0,49);
  c.translate(3*hurt*Math.sin(now*67),-4*hurt);
  c.drawImage(atlas.objects,part*2+4,part+4,part-8,part-8,-52,-82,104,104);
  if(hurt){
    c.globalCompositeOperation='lighter';c.globalAlpha=hurt*.68;
    c.drawImage(atlas.objects,part*2+4,part+4,part-8,part-8,-52,-82,104,104);
  }
  c.restore();
  for(let i=0;i<5;i++){
    const k=(i*.383+now*.8)%1;
    glint(c,v.x+[-26,34,14,-10,39][i],v.y-48-k*41,5+i,Math.sin(k*Math.PI));
  }
}
export function arenaFlare(c,g,decal,line,lettering){
  const a=g.arena,t=g.time,v=a.vault;
  if(a.archive)return;
  c.save();
  if(a.verdict?.grade==='perfect'&&!g.reducedMotion){
    const hit=a.verdict,age=t-hit.at,focus=a.citadel?a.impact:v||g.boss;
    if(age<.62&&focus){
      c.save();c.translate(focus.x,focus.y-38);
      const width=hit.center?335:247;
      burstArt(c,'gold',0,0,width,age/.5,.94);
      if(hit.center){
        c.rotate(v?0:Math.atan2(focus.y-g.hero.y,focus.x-g.hero.x));
        for(const side of [-1,1]){
          c.save();c.rotate(side*.55);
          frames(c,'edge-flow',0,Math.min(5,age*11),0,0,width*1.16,128,Math.min(.92,(.62-age)*3.8));
          c.restore();
        }
      }
      c.restore();
    }
  }
  if(a.citadel){
    const elapsed=t-a.ring;
    if(a.leader?.hp>0&&!(a.broken>t))
      guardWave(c,a.leader.x,a.leader.y-35,120,t,1,g.reducedMotion);
    if(elapsed>=0&&elapsed<.65){
      const u=elapsed/.65;
      c.translate(a.impact.x,a.impact.y-16);c.scale(1,.73);
      for(let i=0;i<3;i++){
        c.rotate(tau/3);
        frames(c,'edge-flow',0,Math.min(5,u*6),-145*(1-u)**3,0,280,120,Math.min(1,(1-u)*3));
      }
    }
  }else if(a.chase)ropeFx(c,g);
  else if(a.mine){
    mineFx(c,g);
    for(const e of g.mobs)if(e.hp>0&&e.hp<e.max)line(c,e.x,e.y-e.size-4,62,5,e.hp/e.max,'#6eeeff');
  }
  else if(v){
    line(c,v.x,v.y-78,85,7,v.hp/v.max,v.hp>v.max*.3?'#ffca32':'#fa4242');
    const u=(t-a.ring)/.71;
    if(u>=0&&u<1){
      const size=130+474*(1-(1-u)**3);
      c.save();c.translate(v.x,v.y-12);c.scale(1,.78);
      decal(c,0,0,size,size,'arena-arts',4,1,Math.min(3,u*4.2+.48),Math.min(1,(1-u)*3.6));
      c.restore();
      bell(c,v.x,v.y,172,u,1,g.reducedMotion);
      for(let i=0;i<16;i++){
        const dir=i*tau/16+u*.16;
        glint(c,v.x+size*.42*Math.cos(dir),v.y+size*.34*Math.sin(dir)-13,13,1-u);
      }
    }
  }else{
    const e=g.boss,h=g.hero;
    if(arenaReady(g)){
      guardWave(c,h.x,h.y-38,159,t-e.cast.parry,.92,g.reducedMotion);
    }
    if(a.broken>t){
      const u=(t-a.counterAt)/.53;
      if(u<1){
        decal(c,h.x,h.y-38,164+96*u,164+96*u,'arena-arts',4,2,2+u*5,Math.max(0,.83-1.5*u));
        c.save();c.translate(h.x,h.y-37);
        c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
        const len=Math.hypot(e.x-h.x,e.y-h.y);
        decal(c,len*.5,-5,len+125,124,'forces',4,2,3*u,.6*(1-u));
        c.restore();
        decal(c,e.x,e.y-41,215+60*u,215+60*u,'arena-arts',4,3,4.3*u,Math.min(1,(1-u)*3));
      }
      if(e.hp>0){
        for(let i=0;i<3;i++){
          const k=t*6+i*tau/3;
          glint(c,e.x+32*Math.cos(k),e.y-e.size-13+9*Math.sin(k),10,.95);
        }
        lettering(c,'무방비',e.x,e.y-e.size-46,20,'#fff7a3');
      }
    }
  }
  c.restore();
}

function paintBooks(c,g){
  const a=g.arena,t=g.time;
  if(a.open||t<g.lane.entry||g.state!=='fight')return;
  const img=atlas.navigation,w=img.width/3,h=img.height/2;
  for(const b of flyingBooks(g)){
    if(b.num<=a.step)continue;
    const next=b.num===a.step+1,lit=next&&a.wrong<=t;
    const size=lit?87:69;
    c.save();c.translate(b.x,b.y);
    if(lit){
      const k=g.reducedMotion?.3:t%1;
      frames(c,'impact-wisp',0,1+k*3,0,0,152,152,.84);
      c.shadowColor='#fff798';c.shadowBlur=15;
    }else c.globalAlpha=.84;
    c.drawImage(img,w,0,w,h,-size/2,-size/2,size,size);
    c.shadowBlur=0;
    c.fillStyle=lit?'#ffe065':'#392140';c.strokeStyle=lit?'#91451b':'#ffd491';c.lineWidth=3;
    c.beginPath();c.arc(20,15,21,0,tau);c.fill();c.stroke();
    c.font='31px Jua, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=lit?'#542110':'#ffffff';c.fillText(String(b.num),20,18);
    if(lit){
      c.translate(0,-56+(g.reducedMotion?0:Math.sin(t*8)*5));
      c.beginPath();c.moveTo(-14,-7);c.lineTo(0,6);c.lineTo(14,-7);c.closePath();
      c.stroke();c.fillStyle='#ffef64';c.fill();
    }
    c.restore();
  }
}

// A fixed wooden library interior. Cache joinery, scrolls and floor inlay
// at device resolution so that only the orbit and combat redraw each tick.
let library;
export function trimCourt(){
  if(library){library.canvas.width=library.canvas.height=1;library=null}
}
function archiveCourt(c,dx,dy,vw,vh){
  const ratio=Math.min(2,c.getTransform().a),w=Math.ceil(vw+42),h=Math.ceil(vh+42);
  if(!library||library.w!==w||library.h!==h||library.ratio!==ratio){
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/w,canvas.height/h);
    const x=(w-vw)*.5+vw*(vh>vw?.5:.46),y=(h-vh)*.5+vh*(vh>vw?.461:.535);
    ctx.translate(x,y);
    library={canvas,w,h,ratio,x,y};
    paintLibrary(ctx,w,h);
  }
  c.drawImage(library.canvas,dx-library.x,dy-library.y,w,h);
}
function paintLibrary(c,w,h){
  function rect(x,y,width,height,color){
    c.fillStyle=color;c.fillRect(x,y,width,height);
  }
  function halo(x,y,r,center,end){
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,center);light.addColorStop(1,end);
    rect(x-r,y-r,2*r,2*r,light);
  }
  rect(-w,-h,2*w,h*2,'#231824');
  const woods=['#6c4038','#75473a','#734236','#714138','#704034'];
  for(let j=-6;j<=8;j++){
    const y=j*42;
    for(let i=-6;i<6;i++){
      const x=i*222+(j%2)*111;
      rect(x,y,221,41,woods[Math.abs(i*11+j*7)%5]);
      rect(x,y,221,1,'#e9976350');
      for(let k=0;k<4;k++)rect(x+12+34*k,y+6+((i+7)*3+k*13)%31,51,1,'#441c2940');
    }
  }
  c.save();c.scale(1,.79);
  function circle(r,width,color,fill){
    c.beginPath();c.arc(0,0,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  circle(318,9,'#352130','#194348');
  circle(312,3,'#bd8650');
  circle(280,2,'#d7ad71','#326260');
  circle(273,1,'#a6c8a6');
  for(let i=0;i<32;i++){
    c.rotate(tau/32);
    rect(-18,293,36,3,'#e1b978');rect(16,285,3,10,'#e1b978');
    rect(-18,297,3,9,'#e1b978');
  }
  for(let i=0;i<8;i++){
    c.rotate(tau/8);
    for(let n=0;n<3;n++){
      rect(-26,195+n*11,52,6,'#f8dc9188');
      if(i&(1<<n))rect(-4,195+n*11,8,6,'#326260');
    }
  }
  circle(173,2,'#fbda8977');circle(165,1,'#fbda8977');
  for(let i=0;i<8;i++){
    c.rotate(tau/8);c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(-63,90,0,158);
    c.quadraticCurveTo(63,90,0,10);c.strokeStyle='#fff3b234';c.lineWidth=3;c.stroke();
  }
  c.restore();
  const bindings=['#5a7871','#8d3842','#446185','#b37942','#56436d'];
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    const base=side>0?267:258;
    rect(-w,base-7,2*w,h,'#281628');
    for(let i=-6;i<6;i++){
      const x=i*156;
      for(let j=0;j<7;j++){
        const y=base+j*64;
        rect(x,y,156,10,'#864530');rect(x,y+9,156,2,'#e0974d');
        for(let k=0;k<11;k++){
          const left=x+13+k*12,n=Math.abs(i*13+j*7+k*11),height=30+n%19;
          rect(left,y+13,10,height,bindings[n%5]);
          rect(left+1,y+14,1,height-2,'#ffe89a77');
          rect(left+2,y+18,6,3,'#ddb876');rect(left+3,y+height-2,4,10,'#f0d397');
        }
      }
      rect(x-7,base,16,h,'#602731');rect(x-4,base,4,h,'#a74a32');
      rect(x-10,base-4,22,14,'#be793c');rect(x-10,base-3,22,3,'#ffce74');
    }
    for(const x of [-225,225]){
      halo(x,base,137,'#ff9936c9','#ff651000');
      rect(x-17,base-22,34,44,'#e27831');rect(x-13,base-20,26,40,'#ffd27b');
      rect(x-9,base-18,18,36,'#fff4b9');
      for(const dy of [-25,22])rect(x-21,base+dy,42,6,'#51212b');
      rect(x-3,base-42,6,17,'#d64a31');
    }
    c.restore();
  }
  halo(0,0,Math.max(w,h),'#16143500','#110b26ef');
}

// Shake the scene and its HUD together on impact. Keep the viewport's
// original fit and crop each kick inside its frame, even on a narrow phone.
export function timingKick(view,g){
  const hit=g.arena?.verdict;
  if(!hit||hit.grade==='miss'||g.reducedMotion||g.p.screenShake===false)return;
  const power=hit.center?1:hit.grade==='perfect'?.65:.26;
  const pose=(x,y,zoom)=>{
    const z=zoom*power;
    return {transform:`${view.style.transform} translate(${(x-.5)*z}%,${(y-.5)*z}%) scale(${1+z/100})`};
  };
  view.animate?.([
    pose(0,0,0),pose(-.42,.22,3.8),pose(.39,-.26,3.3),pose(-.32,.24,2.5),
    pose(.21,-.24,1.95),pose(-.14,.18,1.4),pose(.12,-.12,.78),pose(0,0,0)
  ],{duration:116+power*158,easing:'ease-out'});
}

// Make room for the grade in the warning strip for exactly its lifetime.
export function timingProgress(g){
  const hit=g.arena.verdict;
  if(!hit||g.showcase)return 1;
  const span=hit.center?.94:hit.grade==='perfect'?.8:hit.grade==='miss'?.46:.62;
  return (g.time-hit.at)/span;
}
function timingBanner(c,g,x,y,span,u){
  const hit=g.arena.verdict;
  const perfect=hit.grade==='perfect',miss=hit.grade==='miss',center=hit.center;
  const still=g.reducedMotion,fade=Math.min(1,(1-u)*4);
  const size=center?74:perfect?66:miss?38:53;
  const label=center?'정중앙!':perfect?'완벽!':miss?'빗나감':'성공!';
  const accent=perfect?'#ffe466':miss?'#ffc2b4':'#82ffe4';
  const ink=perfect?'#571904':miss?'#59192c':'#073654';
  const k=span/572;
  c.save();c.translate(x,y);c.scale(k,k);
  if(!still&&center){
    // A second pair of flares opens above the first at the very centre.
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.rotate(-.19);
      frames(c,'impact-wisp',0,Math.min(5,u*6),132*(1-(1-u)**3),0,166,102,fade*.8);
      c.restore();
    }
  }
  if(!still&&perfect){
    // Painted sparks bloom behind the letters and split into two tails.
    c.save();c.scale(1,.53);
    burstArt(c,'gold',0,0,center?452:347,u,.92);
    c.restore();
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const open=1-(1-u)**4;
      const reach=(center?174:131)*open;
      frames(c,'impact-wisp',3,u*5,reach,-7,205,99,.86*fade);
      for(let i=0;i<(center?9:5);i++){
        const a=(i-4)*.21,travel=(90+i%4*21)*open;
        glint(c,reach*.66+Math.cos(a)*travel,Math.sin(a)*travel*.68,
          (6+i%3*3)*Math.sin(Math.PI*u)**.6,fade);
      }
      c.restore();
    }
  }
  if(!still){
    const pop=miss?1:1+.34*Math.exp(-12*u)*Math.sin(21*u-.84);
    c.translate(0,-19*u);c.rotate(miss?0:-.065);c.scale(pop,pop);
  }
  c.globalAlpha=fade;c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px Jua, sans-serif';c.lineJoin='round';
  c.transform(1,0,-.125,1,0,0);
  const fill=c.createLinearGradient(0,-size*.45,0,size*.45);
  fill.addColorStop(0,'#fff');fill.addColorStop(.46,'#fff8dc');
  fill.addColorStop(.51,accent);fill.addColorStop(1,perfect?'#ff921d':miss?'#e67164':'#11dbac');
  c.strokeStyle=ink;c.lineWidth=size*.21;c.strokeText(label,0,size*.075);
  c.strokeStyle=accent;c.lineWidth=size*.225;c.strokeText(label,0,0);
  c.strokeStyle=ink;c.lineWidth=size*.155;c.strokeText(label,0,0);
  c.fillStyle=fill;c.fillText(label,0,0);
  if(center&&!still){
    const sweep=Math.min(1,u*2.8);
    glint(c,-130+260*sweep,-27,19,Math.sin(sweep*Math.PI)*fade);
  }
  c.restore();
}
