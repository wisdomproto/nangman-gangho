import {atlas} from './actors.js';
import {wisp} from './attire-art.js';

// Paint light on the floor before units and warnings. Only small, transparent
// drifting particles cross the fighters. No changes to collision or game RNG.
const {sin,cos,PI}=Math,turn=2*PI;
const fract=x=>x-Math.floor(x);
const seed=i=>fract(sin(i*133.7+9)*43218.397);
const sat=n=>Math.min(1,Math.max(0,n));
const tint=['#ffda8820','#19594728','#6b210534','#ffac3917','#1a226553',
  '#036b943e','#12445f42','#6793ed28','#18044043','#2504133b'];
const shade=['#a8354775','#003d409a','#430a099c','#9020417a','#0e0b4299',
  '#005d85a6','#162555a6','#1564bf94','#140036c0','#1a0015bd'];

export function weatherLevel(g){
  if(!g.live||g.preview||g.trial||g.arena||g.endless||g.peek||g.showcase||
     g.lane?.defeat||g.lane?.finishing||g.lane?.parry)return -1;
  if(g.reducedMotion||g.resting)return 4;
  return Math.min(3,Math.max(g.visualLevel||0,g.renderTier||0,g.trance?.active?2:0));
}

function sheet(w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  return canvas;
}
function patch(c,x,y,rx,ry,color){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function grade(map){
  return sheet(160,260,(c,w,h)=>{
    c.fillStyle=tint[map];c.fillRect(0,0,w,h);
    const edge=c.createRadialGradient(82,118,22,82,118,148);
    edge.addColorStop(0,'#00000000');edge.addColorStop(.37,'#00000000');edge.addColorStop(1,shade[map]);
    c.fillStyle=edge;c.fillRect(0,0,w,h);
    if(map===2||map===9){
      patch(c,5,89,69,78,map===2?'#ff941566':'#ff4b118a');
      patch(c,158,181,85,100,map===2?'#ed56105e':'#ff4f0080');
    }else if(map===6||map===8){
      patch(c,12,89,63,88,map===6?'#00776772':'#af13ff69');
      patch(c,144,184,59,92,map===6?'#3450a386':'#5c22ff9e');
    }else if(map===5){
      patch(c,7,110,54,150,'#00cfe498');patch(c,160,132,55,139,'#00cdd79e');
    }
  });
}
function beam(c,x,y,length,wide,strength){
  c.save();c.translate(x,y);c.rotate(.45);
  const glow=c.createLinearGradient(0,0,0,length);
  glow.addColorStop(0,'#fffdda00');glow.addColorStop(.18,'#fffad8');
  glow.addColorStop(1,'#fff8ac00');
  c.fillStyle=glow;c.globalAlpha=strength;c.beginPath();c.moveTo(0,0);c.lineTo(wide*.63,0);
  c.lineTo(wide*1.6,length);c.lineTo(-wide*.42,length);c.fill();c.restore();
}
function foliage(id){
  // Swaying bamboo fronds and pink plum boughs cast different shadows.
  const bamboo=id===1;
  const mask=sheet(384,518,c=>{
    c.fillStyle=bamboo?'#064745':'#913859';c.strokeStyle=c.fillStyle;
    c.translate(-14,26);
    for(let j=0;j<6;j++){
      const x=68+seed(j+9)*168,y=35+seed(j)*370;
      c.lineWidth=3+j%4;c.beginPath();c.moveTo(0,216);
      c.quadraticCurveTo(x*.47,y,x,y-37);c.stroke();
      for(let i=0;i<7;i++){
        const u=i/8,tx=x-x*u,ty=y-37+(248-y)*u*u;
        for(let k=0;k<4;k++){
          c.save();c.translate(tx,ty);c.rotate((k-1.9)*.84+seed(i+6*j));
          c.beginPath();
          const l=20+seed(j*7+i+k*143)*(bamboo?74:31),d=bamboo?6:12;
          c.moveTo(0,0);c.bezierCurveTo(l*.38,-d,l*.68,-d,l,l*.22);
          c.quadraticCurveTo(l*.47,d*1.48,0,0);c.fill();c.restore();
        }
      }
    }
    c.globalCompositeOperation='destination-in';
    const fade=c.createLinearGradient(0,0,333,0);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
    c.fillStyle=fade;c.fillRect(0,-26,398,518);
  });
  return sheet(384,518,c=>{
    c.filter='blur(4px)';c.drawImage(mask,0,0);
  });
}
function windows(){
  return sheet(400,470,c=>{
    patch(c,118,250,274,213,'#ffba3d98');
    c.translate(-5,130);c.transform(1,.24,-.57,1,0,0);
    const gold=c.createLinearGradient(0,0,370,0);
    gold.addColorStop(0,'#fff986');gold.addColorStop(.62,'#ffe593c2');gold.addColorStop(1,'#ffdc6700');
    c.fillStyle=gold;
    for(let j=0;j<5;j++){
      const x=74*j;
      c.fillRect(x,0,64,6);c.fillRect(x,202,64,6);
      for(let k=0;k<3;k++){
        c.fillRect(x+23*k,11,17,17);c.fillRect(x+23*k,180,17,17);
        c.fillRect(x+23*k,34,17,140);
      }
    }
  });
}
function mist(){
  return sheet(350,161,c=>{
    for(let j=0;j<32;j++)patch(c,74+seed(j)*202,48+seed(j+21)*56,28+seed(j+32)*57,14+seed(j+2)*30,'#e8fbff38');
  });
}
function foam(){
  // Sparse lines of refracted light, warped in overlapping strips at runtime.
  return sheet(245,510,(c,w,h)=>{
    c.lineCap='round';
    const pt=(i,j)=>[i*56+37*seed(i-j*12),j*29+18*seed(j+i*10)];
    function thread([x,y],[u,v]){
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo((x+u)*.5+11*seed(x)-6,(y+v)*.5+11*seed(y)-6,u,v);
      c.strokeStyle='#58faff50';c.lineWidth=6;c.stroke();
      c.strokeStyle='#e6ffffe0';c.lineWidth=1+seed(x)*2.5;c.stroke();
    }
    for(let i=-1;i<5;i++)for(let j=-1;j<18;j++){
      const p=pt(i,j);thread(p,pt(i+1,j));if(seed(j+9*i)>.32)thread(p,pt(i,j+1));
    }
    c.globalCompositeOperation='destination-in';patch(c,0,236,w,h*.56,'#ffffff');
  });
}
function cracks(){
  return sheet(300,416,(c,w,h)=>{
    function split(x,y,a,d,k){
      for(let j=0;j<k;j++){
        const angle=a+(seed(x+y+j)-.5)*1.9,len=11+seed(x*y)*27;
        const nx=x+cos(angle)*len,ny=y+sin(angle)*len,b=d*(1-j/k);
        c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);
        c.strokeStyle='#320713bd';c.lineWidth=b*2.95;c.stroke();
        c.strokeStyle='#ff3d19';c.lineWidth=b*1.62;c.stroke();
        c.strokeStyle='#ffcc57';c.lineWidth=b*.55;c.stroke();
        if(j%3===0&&d>2)split(x,y,angle+(j%2?-1:1),b*.55,3);
        x=nx;y=ny;
      }
    }
    for(let i=0;i<6;i++)split(0,105+i*35,(i-2.5)*.44,6+seed(i)*4,6+i%3*2);
    c.globalCompositeOperation='destination-in';patch(c,0,208,w,208,'#ffffff');
  });
}
// Close foliage, separate from the shadows on the path. A single sprite for
// each bough; a cluster of flowers never costs one draw call per petal.
function bough(id){
  return sheet(290,254,(c,w,h)=>{
    const size=atlas.objects.width/4;
    c.drawImage(atlas.objects,(id===1?size:0)+2,(id===6?size*2:0)+2,size-4,size*.71,0,0,w,h);
    c.globalCompositeOperation='destination-in';
    const fade=c.createLinearGradient(0,0,0,h);
    fade.addColorStop(.63,'#000');fade.addColorStop(1,'#0000');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
  });
}
function snowfall(){
  return sheet(304,234,c=>{
    for(let i=0;i<30;i++){
      const x=23+258*seed(i*3),y=25+174*seed(i*17);
      const r=1+seed(i+3)*2.3;
      patch(c,x,y,r*2.9,r*2.9,'#ffffff');
      c.beginPath();c.fillStyle='#fff';c.ellipse(x,y,r*1.18,r*.85,.7,0,turn);c.fill();
    }
  });
}
function flurries(c,fx,w,h,t){
  c.save();c.globalAlpha=.77;
  for(let i=0;i<5;i++){
    const k=i%2?1:.73,offset=.65*t+.13*sin(1.57*t);
    const x=fract(i*.61+offset*(.39+.10*k))*(w+308*k)-308*k;
    const y=fract(i*.41+t*(.091+.028*k))*(h+246*k)-246*k;
    c.drawImage(fx,x,y,304*k,234*k);
  }
  c.restore();
}
// Highlights ascend through the edges of the two final battlefields.
function spiritFire(c,x,y,t,arcane){
  const phase=t*1.84,flames=atlas['silk-flame'];
  c.save();c.translate(x,y);
  if(arcane){
    for(let j=0;j<3;j++){
      const a=phase+j*turn/3,px=22*cos(a),py=43*sin(a)+13*cos(t*1.36+j);
      patch(c,px,py-27,70,94,'#9642ff9b');
      wisp(c,flames,j===1?1:3,t*.64+j*.73,px,py,72+23*cos(a),.39*sin(a),.94);
    }
  }else{
    patch(c,0,-21,104,122,'#ff6114c7');
    for(let j=0;j<4;j++){
      const a=t+j*.92;
      wisp(c,flames,2,a*.79,j*17-25,9*cos(j*5),103+36*sin(a*3),.25*cos(phase+j),.83);
    }
  }
  c.restore();
}
// Reuse only the current palette and its masks (< 2 MiB even in the grove).
let active;
function prepare(id){
  if(active?.id===id)return active;
  return active={id,wash:grade(id),
    bough:id<2||id===6?bough(id):null,snow:id===7?snowfall():null,
    pattern:id<2||id===6?foliage(id):id===2?windows():id===5?foam():id===9?cracks():null,
    mist:[4,5,6,7,8,9].includes(id)?mist():null,
    lantern:id===3?lantern():null,particles:flakes(id)};
}
function lantern(){
  // Isolate the painted lantern from the tavern sign, down to its tassel.
  return sheet(84,157,c=>{
    c.beginPath();c.moveTo(32,0);c.lineTo(52,0);c.lineTo(58,18);c.lineTo(84,30);
    c.lineTo(84,72);c.lineTo(57,94);c.lineTo(64,157);c.lineTo(24,157);
    c.lineTo(21,89);c.quadraticCurveTo(-16,51,20,24);c.closePath();c.clip();
    c.drawImage(atlas.objects,228,372,84,157,0,0,84,157);
  });
}
function flakes(id){
  if(id===4||id===5)return [];
  return [0,1,2].map(i=>sheet(64,64,c=>{
    c.translate(32,32);
    if(id===7){
      patch(c,0,0,31,31,'#ffffff');c.fillStyle='#fffffffb';
      c.beginPath();c.arc(0,0,7+i*2,0,turn);c.fill();
      if(i===2){
        c.lineWidth=3.8;c.strokeStyle='white';
        for(let j=0;j<6;j++){
          c.rotate(turn/6);c.beginPath();c.moveTo(0,0);c.lineTo(0,26);
          c.moveTo(-7,21);c.lineTo(0,15);c.lineTo(7,21);c.stroke();
        }
      }
    }else if(id===0||id===1||id===3||id===6&&i===1){
      const cols=id===0?['#f6417c','#ff8aa1','#ffabc8']:id===1?['#228453','#609925','#b6ce44']:id===6?['','#d063ed']:['#ed3820','#ffc81b','#16bda3'];
      const g=c.createLinearGradient(0,-20,0,20);
      g.addColorStop(0,'#fff8c4');g.addColorStop(.5,cols[i]);g.addColorStop(1,cols[i]);
      c.fillStyle=g;c.strokeStyle=id===1?'#234728a9':'#8f234379';c.lineWidth=1.6;
      c.beginPath();
      if(!id||id===6){
        c.moveTo(-26,0);c.bezierCurveTo(-10,-22,17,-26,24,-7);
        c.lineTo(19,0);c.lineTo(26,4);c.bezierCurveTo(16,24,-8,19,-26,0);
      }else if(id===1){
        c.moveTo(-31,1);c.quadraticCurveTo(-2,-20,31,3);c.quadraticCurveTo(1,8,-31,1);
      }else{c.moveTo(-22,-7);c.lineTo(27,-15);c.lineTo(16,9);c.lineTo(-12,16)}
      c.closePath();c.fill();c.stroke();
      c.strokeStyle='#fff3a490';c.lineWidth=2;c.beginPath();c.moveTo(-19,1);c.quadraticCurveTo(2,-6,17,-1);c.stroke();
    }else{
      const col=id===8?'#e370ff':id===6?(i?'#91ffde':'#f6ff33'):id===9?'#ff5412':'#ffb93a';
      patch(c,0,0,31,31,col+'ee');patch(c,0,0,15,15,col);
      c.fillStyle=id===8?'#fff2ff':'#ffffc8';c.beginPath();c.ellipse(0,0,4+i,6,0,0,turn);c.fill();
    }
  }));
}
function lanterns(c,art,w,h,t,offset){
  const cord=x=>h*.12+60*sin(x/w*PI)+x*.10;
  const bob=sin(t*.83)*.13;
  c.strokeStyle='#612519ce';c.lineWidth=2.1;c.beginPath();
  for(let x=-10;x<w+20;x+=8)c.lineTo(x,cord(x)+offset);
  c.stroke();
  for(let j=0;j<7;j++){
    const x=w*(j+.58)/7,y=cord(x)+offset;
    c.save();c.translate(x,y);c.rotate(bob+.13*cos(t*1.65+j));
    const r=j%2?39:56;
    patch(c,0,r*.57,r,r,'#ffab1677');
    c.drawImage(art,-r*.5,-2,r,r*1.57);c.restore();
  }
}
function ripples(c,w,h,t,n){
  c.lineWidth=1.35;
  for(let i=0;i<n;i++){
    const f=fract(i*.63+t*1.38),j=i*181+Math.floor(i*.63+t*1.38);
    const x=seed(j+71)*w,y=seed(j-61)*h;
    const r=4+f*18;
    c.globalAlpha=.54*(1-f);
    c.strokeStyle='#c0efff';c.beginPath();c.ellipse(x,y,r,r*.38,0,0,turn);c.stroke();
    if(f<.29){
      c.beginPath();c.moveTo(x-6,y-8);c.lineTo(x-1,y);c.lineTo(x+8,y-10);c.stroke();
    }
  }
  c.globalAlpha=1;
}
function refraction(c,pattern,x,y,t,level){
  const step=level>0?51:17;
  c.globalAlpha=.62;
  for(let j=0;j<510;j+=step){
    const skew=sin(j*.021+t*1.5)*9+cos(j*.05-t)*3;
    c.drawImage(pattern,0,j,245,step,x+skew,y+j,254,step+1);
  }
  c.globalAlpha=1;
}
export function fieldLight(c,g,x,y,vw,vh,level){
  const id=g.info.map,fx=prepare(id),road=!!g.lane;
  const scale=Math.min(vw/530,vh/870),w=vw/scale,h=vh/scale;
  const reduced=level===4;
  const t=reduced?0:g.time,move=sin(t*1.21);
  const dx=12*sin(.005*x),dy=55*sin(y*.0038),drift=dy+move*3;
  c.save();c.scale(scale,scale);
  c.globalAlpha=road?.6:1;c.drawImage(fx.wash,0,0,w,h);c.globalAlpha=1;
  if(!road){
    if(id===0||id===1||id===6){
      const bamboo=id===1;
      for(let j=0;j<2;j++){
        c.save();if(j){c.translate(w,h);c.rotate(PI)}
        c.translate(-43+dx+sin(t+j)*6,h*.104+drift);
        c.rotate(.052*sin(t*.87+j));
        c.globalAlpha=bamboo?.43:id===0?.32:.27;
        c.drawImage(fx.pattern,0,0,bamboo?357:307,482);c.restore();
        c.save();
        if(j){c.translate(w,h*.39);c.scale(-1,1)}
        c.translate(-157+dx*.54,h*.18+drift*.78);
        c.rotate(.084*sin(t*1.5+j));
        c.globalAlpha=.92;c.drawImage(fx.bough,0,0,217,191);c.restore();
      }
    }else if(id===2){
      c.globalAlpha=.56+.038*sin(t*5)+.023*cos(t*12);
      c.drawImage(fx.pattern,-57+dx,h*.05+dy,390,455);
      c.save();c.translate(w+85,h*.89+dy);c.rotate(PI);c.drawImage(fx.pattern,0,0,354,424);c.restore();
      c.globalAlpha=1;
    }else if(id===3){
      lanterns(c,fx.lantern,w,h,t,28+drift*.28);
    }else if(id===5){
      refraction(c,fx.pattern,-37,h*.133+dy,t,level);
      c.save();c.translate(w,h);c.rotate(PI);
      refraction(c,fx.pattern,-38,h*.074-dy,t+2,level);c.restore();
    }else if(id>=8){
      if(id===9){
        c.globalAlpha=.88+.12*move;
        c.drawImage(fx.pattern,-18+dx,h*.17+dy,314,374);
        c.save();c.translate(w+16,h*.791+dy);c.rotate(PI);
        c.drawImage(fx.pattern,0,0,264,318);c.restore();c.globalAlpha=1;
      }
      spiritFire(c,34,h*.37+dy,t,id===8);
      spiritFire(c,w-35,h*.696+dy,t+2.51,id===8);
    }
  }
  if(id===0||id===1||id===6){
    const x=w*.55+dx+.012*w*move;
    beam(c,x,-94,784,88,id===1?.17:.13);
    beam(c,x+72,-94,596,15,.18);
    beam(c,x+101,-67,543,37,.11);
  }
  if(id===4&&!reduced){
    const cycle=fract(t/9.8+.82)*9.8;
    // A cool gradual brightening in the distance, never a white screen.
    if(cycle<1.5)patch(c,w*.82,h*.18,w,h*.66,'#a9ddff'+Math.round(119*sin(PI*cycle/1.5)**2).toString(16).padStart(2,'0'));
    if(level<2)ripples(c,w,h,t,level?5:10);
  }
  if(fx.mist&&(level<2||id===7)){
    const frost=id===7,speed=frost?1.4:.35;
    for(let j=0;j<(level>1?2:3);j++){
      const a=j*2.4+t*speed,xx=(j%2?w:0)+sin(a)*91;
      c.globalAlpha=frost?.65:id===5?.43:.18;
      c.drawImage(fx.mist,xx-287,h*(.21+j*.24)+drift+sin(a)*33-118,574,230);
    }
  }
  c.restore();
}
function rain(c,t,w,h,n){
  c.lineWidth=1.3;
  for(let j=0;j<2;j++){
    c.strokeStyle=j?'#f0fcff9b':'#9ad6ff88';
    c.beginPath();
    for(let i=j;i<n;i+=2){
      const v=fracRain(i,t,h),len=18+14*j+9*seed(i);
      const x=fract(seed(i+2)-v*.34*h/w-t*.043)*w;
      const y=v*(h+len);
      c.moveTo(x,y);c.lineTo(x+len*.41,y-len);
    }
    c.stroke();
  }
}
const fracRain=(i,t,h)=>fract(seed(i*37)+t*(950+seed(i)*737)/h);
function glints(c,t,w,h,n){
  for(let i=0;i<n;i++){
    const a=i*8.54+t*1.3,x=(i%2?w:0)+(i%2?-1:1)*(seed(i)*156+17+19*sin(a));
    const y=h*seed(i+15)+5*cos(a);
    c.globalAlpha=.9*sat(sin(a*1.9));c.fillStyle='#fffee0';
    c.beginPath();c.ellipse(x,y,6+seed(i)*18,1.55,0,0,turn);c.fill();
    if(i%3===0){c.beginPath();c.ellipse(x,y,1,9,0,0,turn);c.fill()}
  }
}
export function fieldAir(c,g,x,y,vw,vh,n){
  const id=g.info.map,fx=prepare(id),t=g.time;
  const scale=Math.min(vw/530,vh/870),w=vw/scale,h=vh/scale;
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(id===4||id===5&&g.lane?.ruin)rain(c,t,w,h,Math.max(8,n)*4);
  else if(id===5)glints(c,t,w,h,n*2);
  else{
    const lift=id===2||id===8||id===9,grove=id===6,snow=id===7;
    if(snow)flurries(c,fx.snow,w,h,t);
    const wind=sin(1.42*t),count=snow?n+6:grove?n*2+4:lift?n+8:n+5;
    const fall=snow?127:id===3?72:46;
    const breeze=snow?113*t-59*wind:id===1?41*t+37*wind:15*t+20*wind;
    for(let i=0;i<count;i++){
      const k=i%3,s=seed(i*4+1),depth=.55+s*.83,a=t*(.82+seed(i+3)*.69)+i*5.33;
      let px,py,opacity=.87,angle=a,size=11+11*s,flip=1;
      if(grove&&k!==1){
        px=seed(i)*w+cos(a)*27;py=seed(i+94)*h+sin(a*1.43)*32;
        size=28+s*32;angle=0;opacity=.64+.35*sin(a*3.6);
      }else if(lift){
        const cycle=fract(seed(i+6)+t*(id===2?.22:.37)*depth);
        const edge=i%2?w:0;
        px=(id===2?seed(i+8)*w:edge+(w*.5-edge)*seed(i)*.86)+sin(a*3)*14;
        py=seed(i+22)*h+107-cycle*(id===9?210:141);
        opacity=sin(cycle*PI);size=(id===2?10:22)+s*19;
        angle=id===2?a:.56*sin(a*3);flip=id===2?1:.38;
      }else{
        px=fract(seed(i*3+11)+(breeze*depth-x*.06*depth+sin(a*1.76)*23)/(w+54))*(w+54)-27;
        py=fract(seed(i*5+8)+(t*fall*depth-y*.068*depth+cos(a)*11)/(h+54))*(h+54)-27;
        angle=sin(a)*.9+a*.31;flip=.18+.82*Math.abs(cos(a*2.34));
        if(snow){
          angle=-.54;flip=1;size=11+19*s**3;opacity=.87;
        }else if(id===1)size+=10;
      }
      // Keep the hero and enemy tells readable, especially on the narrow road.
      if(Math.abs(px-w*.5)<w*.21&&Math.abs(py-h*.5)<h*.18)opacity*=.37;
      c.save();c.globalAlpha=opacity;c.translate(px,py);c.rotate(angle);
      c.drawImage(fx.particles[k],-size*.5,-size*flip*.5,size,size*flip);c.restore();
    }
  }
  c.restore();
}
