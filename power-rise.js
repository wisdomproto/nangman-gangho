// The player's actual combat rating is the only source of points. This
// transient timeline never changes a stat, repeats a purchase or saves data.
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>1-(1-clamp(v))**3;
const tau=Math.PI*2;
const fmt=n=>n.toLocaleString('en-US');
export function reading(s,t){
  return Math.round(s.from+(s.to-s.from)*ease((t-s.hit)/175));
}
export function gainStep(prev,key,old,to,t,held=false){
  if(to<=old)return null;
  const chain=prev&&prev.key===key&&prev.to===old&&
    (prev.held||(!held&&t-prev.hit<395&&!prev.released));
  return {key,base:chain?prev.base:old,from:chain?reading(prev,t):old,to,hit:t,
    count:chain?prev.count+1:1,start:chain?prev.start:t,held,
    release:held?Infinity:t+225};
}
function sun(c,x,y,r,w,opacity=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,w);g.addColorStop(1,'#ffaf1800');
  c.save();c.globalAlpha*=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function star(c,x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#fff8c6';c.beginPath();
  for(let i=0;i<8;i++){
    const d=i%2?.22:1;
    c.lineTo(Math.cos(i*tau/8)*d*r,Math.sin(i*tau/8)*d*r*1.35);
  }
  c.closePath();c.fill();c.restore();
}
function gold(c,y,h){
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#fffbe0');g.addColorStop(.42,'#ffdf71');
  g.addColorStop(.58,'#ffa32a');g.addColorStop(1,'#ffdf80');
  return g;
}
function ribbon(c){
  const shade=c.createLinearGradient(-191,0,191,0);
  for(const [d,v] of [[0,0],[.12,.92],[.25,.99],[.76,.99],[.91,.92],[1,0]])
    shade.addColorStop(d,'rgba(43,15,28,'+v+')');
  c.fillStyle=shade;c.fillRect(-191,-34,382,68);
  for(const dir of [-1,1]){
    c.save();c.scale(dir,1);
    const bar=c.createLinearGradient(0,0,199,0);
    bar.addColorStop(0,'#ffef92');bar.addColorStop(.65,'#e69636');bar.addColorStop(1,'#ff852900');
    c.fillStyle=bar;
    c.fillRect(0,-34,199,2.4);c.fillRect(0,32,199,2.4);
    c.fillRect(0,-29,173,.8);c.fillRect(0,29,173,.8);
    c.beginPath();c.moveTo(145,33);c.lineTo(175,28);c.lineTo(186,28);c.lineTo(159,34);c.fill();
    c.restore();
  }
}
function crest(c,img,x,now,glow){
  c.save();c.translate(x,0);
  sun(c,0,0,64,'#ff9716',.8);
  c.save();c.rotate(now*.0016);
  for(let i=0;i<16;i++){
    c.rotate(tau/16);c.beginPath();c.moveTo(-5,-25);c.lineTo(0,-36-(i%2?8:20)*glow);c.lineTo(5,-25);
    c.fillStyle='#ffcd44a0';c.fill();
  }
  c.restore();
  c.fillStyle=gold(c,-34,68);c.strokeStyle='#521d0d';c.lineWidth=2.3;
  c.beginPath();c.arc(0,0,33,0,tau);c.fill();c.stroke();
  c.beginPath();c.arc(0,0,28,0,tau);c.fillStyle='#b34216';c.fill();c.stroke();c.clip();
  sun(c,0,8,44,'#ffe98c');
  c.drawImage(img,-29,-29,58,58);
  c.restore();
}
function label(c,text,x,y,size,width,fill,anchor='center'){
  c.font=size+'px Jua, sans-serif';c.textAlign=anchor;c.textBaseline='middle';
  c.lineJoin='round';c.lineWidth=size*.14;c.strokeStyle='#2a0f16';
  c.strokeText(text,x,y+1.4,width);c.fillStyle=fill;c.fillText(text,x,y,width);
}
function banner(c,s,t,img,still){
  const age=t-s.hit,d=t-s.release,elapsed=t-s.start;
  const heat=Math.min(s.count/9,1),final=d>=0,big=s.count>=3||s.major;
  const release=still||d<0?0:Math.sin(Math.PI*clamp((d-110)/420));
  const bump=still?0:Math.sin(Math.PI*clamp(age/173));
  const now=still?0:elapsed;
  const total=still?s.to:reading(s,t),change=s.to-s.base;
  c.save();c.translate(s.cx,s.y);
  const k=still?1:(.9+.1*ease(elapsed/185)+.026*bump+.058*release);
  c.scale(k*s.size,k*s.size);
  if(!still){
    c.save();c.scale(1,.33);
    sun(c,0,0,220,'#ffad27',.60+heat*.2);c.restore();
  }
  ribbon(c);
  if(!still){
    const x=(now*.38)%495-230;
    c.save();c.translate(x,0);c.transform(1,0,-.47,1,0,0);
    c.globalAlpha*=clamp((170-Math.abs(x))/49);
    c.fillStyle='#ffeb9360';c.fillRect(0,-32,18,64);c.fillRect(23,-32,5,64);c.restore();
    for(let i=0;i<13+heat*13;i++){
      const u=(now/970+i*.347)%1;
      const x=159*Math.sin(i*39.1)+u*12,y=(i%2?1:-1)*(30+u*(i%4+2)*6);
      c.save();c.globalAlpha*=Math.sin(u*Math.PI);
      star(c,x,y,1.3+i%3*.68,i+.14*u);c.restore();
    }
  }
  crest(c,img,-127,now,heat+bump+release);
  const heading=s.count>1&&s.finish?(final?s.count+'회 '+s.finish:s.title+'  ·  '+s.count+'회'):s.title;
  label(c,heading,21,-14,16,212,'#ffdd88');
  label(c,'전투력',-89,10,17,48,'#ffdfab','left');
  label(c,fmt(total),2,10,29,85,gold(c,-2,24));
  c.save();c.translate(102,9);c.scale(1+.1*release,1+.10*bump+.18*release);
  label(c,'+'+fmt(change),0,0,30,90,'#73ffca');c.restore();
  if(release){
    c.save();c.globalAlpha*=release;
    for(const side of [-1,1]){
      const x=side*138;sun(c,x,32,41,'#ffd430');star(c,x,32,10,0);
    }
    c.restore();
  }
  if(big&&d>120&&!still){
    const phase=clamp((d-120)/650);
    c.save();c.globalAlpha*=Math.sin(Math.PI*phase);
    for(let i=0;i<25;i++){
      const a=i*2.4,r=35+ease(phase)*(26+i%6*12);
      star(c,Math.cos(a)*r*1.89,Math.sin(a)*r*.74,(i%4+2)*(1-.48*phase),a+phase);
    }
    c.restore();
  }
  c.restore();
}
// Curved filaments converge on the live portrait, leaving the touch target
// free. The arc tails shrink at the destination instead of snapping off.
function absorb(c,ray,t){
  const {from,to,at,dir}=ray,u=clamp((t-at)/365);
  if(!u||u===1)return;
  const ex=to.x-from.x,ey=to.y-from.y;
  c.save();c.translate(from.x,from.y);
  const bend=dir*Math.min(70,Math.hypot(ex,ey)*.32);
  const k=ease(u*.72)/ease(.72);
  let x=0,y=0;
  for(let i=0;i<=12;i++){
    const q=Math.max(0,k-(1-i/12)*.41*Math.sin(Math.PI*u));
    const prevX=x,prevY=y;
    x=ex*q+4*q*(1-q)*bend;
    y=ey*q-4*q*(1-q)*38;
    if(!i)continue;
    c.strokeStyle=i<7?'#ffa71f96':'#fff3a2';
    c.lineWidth=i*.36;c.beginPath();c.moveTo(prevX,prevY);c.lineTo(x,y);c.stroke();
  }
  sun(c,x,y,21,'#ffc118');star(c,x,y,6,dir*u);c.restore();
}
export function powerFeedback(view,sound,reduced){
  let sheet,ctx,frame=0,state,rays=[],charged=false,timer;
  const face=document.getElementById('face');
  function clear(){
    cancelAnimationFrame(frame);clearTimeout(timer);
    frame=0;sheet?.remove();sheet=ctx=state=null;rays=[];
  }
  function pulse(t){
    frame=0;
    const s=state;
    if(document.hidden||!s||t>=s.release+1100)return clear();
    const still=reduced.matches;
    ctx.clearRect(0,0,s.w,s.h);
    if(!still){
      for(const ray of rays)absorb(ctx,ray,t);
      if(s.target){
        const {x,y}=s.target;
        const k=clamp((t-s.hit)/575),heat=clamp(s.count/10);
        const burst=clamp((t-s.release)/560);
        ctx.save();ctx.translate(x,y);
        ctx.globalAlpha=clamp(Math.sin(k*Math.PI)+Math.sin(burst*Math.PI)*1.4+(s.held?heat*.67:0));
        sun(ctx,0,0,55,'#ffcd28',.65);
        ctx.strokeStyle='#fff392';ctx.lineWidth=2.6;
        ctx.beginPath();ctx.arc(0,0,29+3*k+20*burst,0,tau);ctx.stroke();
        for(let i=0;i<6;i++){
          const a=t*.005+i*tau/6,r=32+8*heat+30*burst;
          star(ctx,Math.cos(a)*r,Math.sin(a)*r,i%2?5:3,a*.3);
        }
        ctx.restore();
      }
    }
    ctx.save();
    ctx.globalAlpha=still?1:clamp((s.release+1100-t)/235);
    banner(ctx,s,t,face,still);
    ctx.restore();
    if(still){
      if(!s.held)timer=setTimeout(clear,Math.max(1,s.release+1100-t));
    }else frame=requestAnimationFrame(pulse);
  }
  function measure(s){
    const w=s.w=view.clientWidth,h=s.h=view.clientHeight;
    const box=view.getBoundingClientRect(),unit=w/box.width;
    const middle=r=>({x:unit*(r.left+r.width/2-box.left),y:unit*(r.top+r.height/2-box.top)});
    const dialog=view.querySelector('.itemVeil .popupBody');
    const top=(dialog||document.getElementById('panel')).getBoundingClientRect().top;
    const space=(top-box.top)*unit;
    const profile=!dialog&&view.querySelector('.heroStrip .headPic');
    const size=s.size=Math.min(w/404,1.08,dialog&&space<103?.81:1);
    s.cx=w/2;s.y=Math.max(size*49,Math.min(space-51*size,146));
    if(dialog&&space>94)s.y=Math.min(space*.58,135);
    // An auto-summon equip can take us straight to the field.
    if(document.getElementById('overlay').hidden)s.y=148;
    s.target=profile?middle(profile.getBoundingClientRect()):null;
    if(!sheet){
      sheet=document.createElement('canvas');sheet.className='powerRise';
      sheet.setAttribute('role','status');view.append(sheet);
      ctx=sheet.getContext('2d');
    }
    const ratio=Math.min(2.4,Math.max(1,devicePixelRatio/unit));
    if(sheet.width!==Math.round(w*ratio)||sheet.height!==Math.round(h*ratio)){
      sheet.width=Math.round(w*ratio);sheet.height=Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    if(!reduced.matches&&s.target){
      const el=view.querySelector('[data-menu="'+s.key+'"]');
      if(!el)return;
      const from=middle(el.getBoundingClientRect());
      if(from.y<=space||from.y>=h-55)return;
      const to=s.target;
      rays=rays.filter(r=>s.hit-r.at<370);
      for(const dir of [-1,1])rays.push({from,to,at:s.hit+(dir+1)*23,dir});
    }
  }
  function add(key,title,before,after,held=false){
    if(after<=before)return;
    const t=performance.now(),s=gainStep(state,key,before,after,t,held);
    state=s;charged=!document.getElementById('overlay').hidden;clearTimeout(timer);
    s.title=title;s.major=['levelUp','advanceGrowth','ascend','breakForge','career'].includes(key);
    s.finish=key.startsWith('train:')?'연속 수련 완료':key.startsWith('point:')?'연속 성장 완료':'';
    measure(s);
    sheet.dataset.total=String(s.to);
    sheet.dataset.amount=String(s.to-s.base);
    sheet.dataset.count=String(s.count);
    if(!held)sheet.textContent=title+' · 전투력 '+fmt(after)+' (+'+fmt(after-s.base)+')';
    if(s.major)sound('surge');
    else if(key==='strike')sound('polish');
    else sound('rise',s.count);
    if(!frame)frame=requestAnimationFrame(pulse);
  }
  function endHold(){
    if(!state?.held)return;
    state.held=false;state.released=true;state.release=performance.now();
    sheet.textContent=state.count+'회 '+state.finish+' · 전투력 '+fmt(state.to)+' (+'+fmt(state.to-state.base)+')';
    if(state.count>=3)sound('surge');
    if(!frame)frame=requestAnimationFrame(pulse);
  }
  function consume(){
    const fire=charged;charged=false;
    return fire;
  }
  return {add,clear,endHold,consume};
}

// The two passes wrap around the actual fighter, even on a moving mount.
export function returnAura(c,g,front){
  const t=g.time-g.growthAt;
  if(!(t>=0&&t<1.16)||g.peek||g.lane||g.reducedMotion)return;
  const h=g.hero,burst=clamp((t-.32)/.84),charge=ease(t/.42);
  const light=Math.sin(Math.PI*ease(t/.83));
  c.save();c.translate(h.x,h.y-42);
  if(!front){
    sun(c,0,0,97,'#ffb334',.87*(1-burst));
    c.save();c.scale(1,.49);
    sun(c,0,76,86,'#ffffb0',light);c.restore();
    for(let i=0;i<10;i++){
      const x=60*Math.cos(i*4.72),y=30+18*Math.sin(i*4.72);
      const len=(96+i%4*29)*Math.sin(Math.PI*ease(burst));
      const beam=c.createLinearGradient(x,y,x,y-len-1);
      beam.addColorStop(0,'#ffe44500');beam.addColorStop(.25,'#ffed89d1');
      beam.addColorStop(1,'#fff0a500');c.fillStyle=beam;
      c.fillRect(x,y-len,3+i%4*4,len);
    }
  }
  for(let i=0;i<3;i++){
    const a=t*6.7+i*tau/3;
    c.lineCap='round';
    for(let j=1;j<=18;j++){
      const b=a-(18-j)*.115;
      if((Math.sin(b)>0)!==front)continue;
      const radius=130-87*charge+31*burst+(18-j)*1.45;
      const y=24-charge*32-56*burst+(18-j)*1.7;
      c.globalAlpha=j/18*(1-burst)*clamp(t*7);
      c.strokeStyle=i===1?'#74ffdf':'#ffac1c';c.lineWidth=j*.38;
      c.beginPath();c.ellipse(0,y,radius,radius*.44,0,b-.14,b);c.stroke();
      c.strokeStyle='#ffffcc';c.lineWidth=j*.15;c.stroke();
      if(j===18)star(c,radius*Math.cos(b),y+radius*.44*Math.sin(b),8,b);
    }
  }
  if(front){
    c.globalAlpha=1;
    const flash=Math.sin(Math.PI*clamp((t-.28)/.31));
    sun(c,0,6,86,'#fffdd9',flash*.86);
    for(let i=0;i<19;i++){
      const a=i*2.4+t,r=70+33*Math.cos(i*5);
      const x=Math.cos(a)*((1-charge)*r*1.6+ease(burst)*r),y=Math.sin(a)*r*(1-charge*.8)-ease(burst)*(30+i%6*15);
      c.globalAlpha=clamp(t*10)*(1-burst);
      star(c,x,y,2+i%4*1.4,a);
    }
  }
  c.restore();
}
