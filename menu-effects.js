import {decal} from './render.js';
import {atlas,rider} from './actors.js';
import {expeditionItem} from './arena-art.js';

const clamp=n=>Math.min(1,Math.max(0,n));
const lerp=(a,b,t)=>a+(b-a)*t;

// Crop and taper the four transparent layers once, before the first frame.
let layers;
function ascentLayers(){
  return [[0,0,623,590],[631,0,623,590],[0,597,623,657],[631,597,623,657]].map(([x,y,w,h])=>{
    const tile=document.createElement('canvas');
    tile.width=w;tile.height=h;
    const c=tile.getContext('2d');
    c.drawImage(atlas.ascension,x,y,w,h,0,0,w,h);
    c.globalCompositeOperation='destination-in';
    for(const axis of [[w,0],[0,h]]){
      const mask=c.createLinearGradient(0,0,...axis);
      mask.addColorStop(0,'transparent');mask.addColorStop(.05,'black');
      mask.addColorStop(.95,'black');mask.addColorStop(1,'transparent');
      c.fillStyle=mask;c.fillRect(0,0,w,h);
    }
    return tile;
  });
}
export function playAscension(canvas,skin,sound,manual=false,previous=skin){
  layers??=ascentLayers();
  const c=canvas.getContext('2d'),start=performance.now();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let struck=false;
  if(!reduced)sound('forge');
  function frame(now){
    if(!canvas.isConnected)return;
    const t=reduced?2.45:Math.min(2.45,(now-start)/1000);
    const gather=clamp(t/.65),burst=clamp((t-.65)/.52),unfold=1-(1-burst)**4;
    const flash=Math.sin(Math.PI*Math.sqrt(burst));
    if(!struck&&burst>0){struck=true;sound('learn')}
    c.clearRect(0,0,800,430);
    function stamp(index,y,w,h,alpha,angle=0){
      c.save();c.translate(400,y);c.rotate(angle);c.globalAlpha=clamp(alpha);
      c.drawImage(layers[index],-w/2,-h/2,w,h);c.restore();
    }
    const size=460-200*gather+134*unfold;
    stamp(0,229,size,size,.76*gather,-2*(1-gather)**2+t*.28);
    stamp(1,216,200+546*unfold,397,.87*unfold);
    stamp(2,292,625,180,.44+.35*gather,t*.04);
    c.save();c.translate(400,356-34*gather-18*flash+18*burst);
    const scale=2.76+.4*unfold;
    c.scale(scale,scale);rider(c,burst<.14?previous:skin,4,t,Math.PI/2);c.restore();
    stamp(3,231,220+576*unfold,210+410*unfold,flash);
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<52;i++){
      const a=2.4*i+t*.79,r=220-182*gather+unfold*(118+i%6*36);
      const x=400+Math.cos(a)*r,y=233+Math.sin(a)*r*.68-45*(t*i%5)/5;
      c.translate(x,y);c.rotate(a);
      c.fillStyle=i%2?'#ffcf72':'#64ffdf';
      c.globalAlpha=.58+.4*Math.sin(t*7+i);
      c.fillRect(-2,-1,4+19*flash,2.7);c.resetTransform();
    }
    c.restore();
    if(!manual&&t<2.45)requestAnimationFrame(frame);
  }
  if(manual)return t=>frame(start+t*1000);
  frame(start);
}

// The award is already saved. The canvas only stages the reveal, never the payout.
export function playReveal(stage,kind,skin){
  const canvas=stage.querySelector('canvas'),c=canvas.getContext('2d');
  const lesson=kind==='lesson',gold=kind==='gold',tower=kind==='xp'||kind==='mine';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=performance.now(),duration=lesson?2.85:3.3;
  const w=stage.clientWidth,h=stage.clientHeight,scale=Math.min(devicePixelRatio,1.75);
  canvas.width=w*scale;canvas.height=h*scale;c.scale(scale,scale);
  const gate=kind==='gate';
  const x=gate?w*.255:w/2,y=h*(gate?.49:.46),size=Math.min(w*.87,h*(gate?1.16:.85)),tau=Math.PI*2;
  layers??=ascentLayers();
  function seal(index,width,height,opacity,rotation=0){
    c.save();c.globalAlpha=clamp(opacity);c.rotate(rotation);
    c.drawImage(layers[index],-width/2,-height/2,width,height);
    c.restore();
  }
  function frame(now){
    if(!stage.isConnected||stage.closest('[hidden]'))return;
    const t=reduced?duration:Math.min(duration,Math.max(0,(now-start)/1000));
    const hit=clamp((t-.14)/.55),wave=1-(1-hit)**4,flare=Math.sin(hit**.56*Math.PI);
    c.clearRect(0,0,w,h);c.save();c.translate(x,y);
    c.globalCompositeOperation='lighter';
    const radius=size*(.4+.52*wave);
    const shine=c.createRadialGradient(0,0,0,0,0,radius);
    shine.addColorStop(0,tower?'#68fff9':'#ffdd7b');
    shine.addColorStop(.38,tower?'#1d92da99':'#f892266b');
    shine.addColorStop(1,'transparent');
    c.fillStyle=shine;
    c.save();c.rotate(.19*t);c.globalAlpha=.55+.4*flare;
    for(let i=0;i<24;i++){
      c.rotate(tau/24);c.beginPath();c.moveTo(0,0);
      c.lineTo(radius,-radius*(i%2?.025:.07));c.lineTo(radius,radius*.04);c.fill();
    }
    c.restore();
    const ring=size*(.48+.41*wave+.04*Math.sin(3*t));
    seal(0,ring,ring,.21+.36*wave,-1.1+wave+.25*t);
    if(flare>0){
      seal(3,size*1.7,size*1.4,flare*.68);
      decal(c,0,0,size*1.17,size*1.17,tower?'qi':'resonance',4,tower?0:4,hit*3,flare);
    }
    // A shower of spinning gold coins, or rising motes of inner energy.
    if(gold){
      const cell=atlas.badges.width/4;
      c.globalCompositeOperation='source-over';
      for(let i=0;i<26;i++){
        const u=clamp((t-.22-(i%5)*.11)/1.45);
        if(u<=0||u>=1)continue;
        const dx=(i%2?1:-1)*w*(.21+((i*17)%23)/90)*u**.55;
        const dy=h*(u*u*.96-(.53+i%6*.10)*Math.sin(u*Math.PI));
        const d=17+i%5*4;
        c.save();c.translate(dx,dy);c.rotate(i+t*3.5);c.scale(.23+.77*Math.abs(Math.cos(9*t+i)),1);
        c.globalAlpha=clamp((1-u)*3);
        c.drawImage(atlas.badges,cell+2,3*cell+2,cell-4,cell-4,-d/2,-d/2,d,d);c.restore();
      }
    }
    if(!lesson){
      const d=size*(.22+.24*wave+.045*flare);
      c.save();c.globalCompositeOperation='source-over';
      c.translate(0,18*(1-wave)-7*flare);c.globalAlpha=clamp(t*6);
      if(gold){
        const cell=atlas.objects.width/4;
        c.drawImage(atlas.objects,2*cell+4,cell+4,cell-8,cell-8,-d*.61,-d*.57,d*1.22,d*1.22);
      }else if(kind==='chase'||kind==='mine'){
        expeditionItem(c,kind==='mine'?0:2,0,0,d*1.07);
      }else{
        c.translate(0,d*.48);c.scale(d/69,d/69);rider(c,skin,4,t,Math.PI/2);
      }
      c.restore();
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<52;i++){
      const a=i*2.4+t*.36,phase=(i*.618+t*.47)%1;
      const r=size*(.13+.43*phase)*(.38+.62*wave);
      const dx=r*Math.cos(a),dy=r*Math.sin(a)*.77-(tower?phase*size*.19:0);
      const d=(i%4+2)*(1+flare);
      c.save();c.translate(dx,dy);c.rotate(a);
      c.globalAlpha=Math.sin(phase*Math.PI)*(.72+.26*flare);
      c.fillStyle=i%3===0?'#fffbd4':tower?'#60faff':'#ffbd40';
      c.beginPath();c.moveTo(-d,0);c.lineTo(-1,-1);c.lineTo(0,-d*1.6);c.lineTo(1,-1);
      c.lineTo(d,0);c.lineTo(1,1);c.lineTo(0,d*1.6);c.lineTo(-1,1);c.fill();c.restore();
    }
    c.restore();
    if(t<duration)requestAnimationFrame(frame);
  }
  frame(start);
}

// A short, non-interactive ribbon over the preview. It never
// moves the buttons, captures a tap or changes the player's progress.
export function playUpgrade(dialog,markup){
  const host=dialog.querySelector('.popupBody');
  host.insertAdjacentHTML('beforeend',markup);
  const banner=host.lastElementChild;
  banner.classList.add('artResult');
  const duration=banner.querySelector('.discovery')?3000:1550;
  const preview=host.querySelector('.spar');
  if(preview){
    const shelf=host.querySelector('.shelf');
    const top=shelf.offsetTop+Math.max(0,(Math.min(shelf.clientHeight,preview.offsetHeight+26)-banner.offsetHeight)/2);
    banner.style.top=Math.max(0,Math.min(top,shelf.offsetTop+shelf.offsetHeight-banner.offsetHeight))+'px';
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    setTimeout(()=>banner.remove(),duration);
    return;
  }
  const icon=banner.querySelector('.artGlow'),x=icon.offsetLeft+icon.offsetWidth/2,y=icon.offsetTop+icon.offsetHeight/2;
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  const w=banner.clientWidth,h=banner.clientHeight,ratio=Math.min(devicePixelRatio,2);
  canvas.width=w*ratio;canvas.height=h*ratio;c.scale(ratio,ratio);
  banner.prepend(canvas);
  const start=performance.now();
  function frame(now){
    if(!banner.isConnected)return;
    const elapsed=now-start;
    if(elapsed>=duration){banner.remove();return}
    const t=elapsed/1000,u=clamp(t/.62),ease=1-(1-u)**3;
    banner.style.opacity=clamp((duration-elapsed)/230);
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    // Rising jade sparks for a new level.
    if(u<1){
      const size=205-83*ease;
      decal(c,x,y,size,size,'qi',4,0,3*u,1-u*u);
    }
    c.save();
    for(let i=0;i<34;i++){
      const a=i*2.4,phase=(t*.81+i*.618)%1;
      const px=(i*79)%w+6*Math.sin(a+t*6),py=h*(1-phase);
      c.fillStyle=i%3===0?'#fff8bc':'#4fffe3';
      c.globalAlpha=Math.sin(phase*Math.PI)*(.33+.56*(1-u));
      const size=1+i%3;
      c.fillRect(px-size,py-1,size*2,2);
      c.fillRect(px-1,py-size,2,size*4);
    }
    c.restore();
    requestAnimationFrame(frame);
  }
  frame(start);
}

// The transaction is already complete. Closing or skipping only removes visuals.
export function playMenuEffect(body,kind,sound,source=''){
  const forge=kind==='success'||kind==='fail',split=kind==='salvage',fusion=kind==='fusion';
  const promotion=kind==='growth';
  const w=body.clientWidth,h=body.clientHeight,bounds=body.getBoundingClientRect();
  const hitSound=kind==='success'?'up':kind;
  if(!w||!h||matchMedia('(prefers-reduced-motion: reduce)').matches){if(!promotion)sound(hitSound);return}
  const center=el=>{
    const r=el.getBoundingClientRect();
    return [(r.left+r.width/2-bounds.left)*w/bounds.width,(r.top+r.height/2-bounds.top)*h/bounds.height];
  };
  const [sx,sy]=forge?center(body.querySelector('.smith .rail')||body):[w/2,h*.42];
  const target=body.querySelector(promotion?'.hexCore':'.forgeWheel [aria-pressed=true] .glyph');
  if((forge||promotion)&&!target)return;
  const [x,y]=target?center(target):
    split?center(body.querySelector('.salvageLoot .ore')):[w/2,h*.4];
  const cards=[...body.querySelectorAll('.prize')].map((card,i)=>({
    card,point:center(card.querySelector('.glyph')),rare:card.matches('.grade4,.grade5,.bonus'),delay:i*.05
  })).filter(({point})=>point[1]>0&&point[1]<h);
  const layer=document.createElement('button'),canvas=document.createElement('canvas');
  layer.type='button';layer.className='menuFx';layer.setAttribute('aria-label','연출 건너뛰기');
  layer.append(canvas);body.append(layer);
  const c=canvas.getContext('2d'),ratio=Math.min(devicePixelRatio,1.6);
  canvas.width=w*ratio;canvas.height=h*ratio;c.scale(ratio,ratio);
  const animations=[],hit=promotion?0:forge?.3:fusion?.42:split?.35:.32;
  const fail=kind==='fail';
  if(target){
    const movement=fail?['none','translateX(-5px)','translateX(5px)','translateX(-3px)','none']:
      ['none','scale(1.17)','none'];
    animations.push(target.animate({transform:movement},{duration:330,delay:hit*1000,easing:'ease-out'}));
  }
  for(const {card,delay} of cards){
    animations.push(card.animate([
      {transform:'translateY(18px) scale(.5)',opacity:0},
      {transform:'translateY(-3px) scale(1.07)',opacity:1,offset:.68},
      {transform:'none',opacity:1}
    ],{delay:1000*(hit+delay),duration:270,fill:'backwards',easing:'ease-out'}));
  }
  if(source){
    const moves=split?[[0,0]]:[[-134,36],[0,-116],[134,36]];
    for(const [dx,dy] of moves){
      const icon=document.createElement('span');
      icon.className='offering';icon.innerHTML=source;
      icon.style.left=x+'px';icon.style.top=y+'px';layer.append(icon);
      animations.push(icon.animate([
        {transform:'translate('+dx+'px,'+dy+'px) scale(.5)',opacity:0},
        {transform:'translate('+dx+'px,'+dy+'px) scale(1.12)',opacity:1,offset:.36},
        {transform:'scale(.25) rotate('+(split?28:0)+'deg)',opacity:0}
      ],{duration:hit*1000+60,easing:'ease-in',fill:'both'}));
    }
  }
  const hint=document.createElement('span');hint.className='skipFx';hint.textContent='눌러서 건너뛰기';
  if(!target)layer.append(hint);
  let done=false,struck=false,rare=false;
  function finish(){
    done=true;for(const a of animations)a.cancel();layer.remove();
  }
  layer.onclick=e=>{e.stopPropagation();finish()};
  function burst(px,py,t,size,atlas,row){
    if(t<0||t>=1)return;
    const d=size*(.58+.48*Math.sin(t*1.95));
    decal(c,px,py,d,d,atlas,4,row,3*t,Math.min(1,(1-t)*2));
  }
  function sparks(px,py,t,r,n,color){
    if(t<0||t>=1)return;
    c.save();c.fillStyle=color;c.globalAlpha=1-t*t;
    for(let i=0;i<n;i++){
      const angle=2.4*i,dist=r*(.55+.44*Math.sin(79*i))*(1-(1-t)**3);
      c.save();c.translate(px+Math.cos(angle)*dist,py+Math.sin(angle)*dist+t*t*r*.32);
      c.rotate(angle+4*t);c.fillRect(-2,-2,3+i%5,4);c.restore();
    }
    c.restore();
  }
  const start=performance.now();
  if(!promotion)sound(forge?'forge':kind);
  function frame(now){
    if(done||!layer.isConnected)return;
    const t=Math.max(0,(now-start)/1000),age=t-hit;
    if(age>.59+(cards.at(-1)?.delay||0)){finish();return}
    if(age>=0&&!struck){struck=true;if(forge)sound(hitSound)}
    c.clearRect(0,0,w,h);
    if(forge){
      for(let i=6;i>=0;i--){
        const u=(t-.016*i)/hit;
        if(u<0||u>1)continue;
        const px=lerp(sx,x,u)+Math.sin(u*Math.PI)*(x<sx?48:-48),py=lerp(sy,y,u);
        const d=85-i*10;
        decal(c,px,py,d,d,'qi',4,1,1.3,1-i/7);
      }
    }else if(!promotion){
      c.fillStyle='rgba(24,14,33,'+(.88*clamp(1-age/.22))+')';c.fillRect(0,0,w,h);
      if(kind==='summon'){
        const beam=Math.sin(Math.PI*clamp((age+.17)/.3));
        const glow=c.createLinearGradient(x-102,0,x+102,0);
        for(const [k,color] of [[0,'#ff9e2b00'],[.45,'#ffd054bb'],[.5,'#fffddd'],[.55,'#ffd054bb'],[1,'#ff9e2b00']])glow.addColorStop(k,color);
        c.save();c.globalAlpha=beam;c.fillStyle=glow;c.fillRect(x-102,0,204,h);c.restore();
      }
      burst(x,y,t/(hit+.26),394,'qi',split?0:1);
    }
    burst(x,y,age/.5,target&&!promotion?192:348,split||promotion?'resonance':'impacts',split?1:fail?3:4);
    sparks(x,y,age/.56,target?98:213,32,split?'#c39eff':fail?'#df6345':'#ffcc49');
    for(const {point:[px,py],delay,rare:isRare} of cards){
      const u=(age-delay)/.35;
      if(u<0||u>=1)continue;
      if(isRare&&!rare){rare=true;sound('rare')}
      burst(px,py,u,isRare?124:85,isRare?'resonance':'qi',isRare?4:1);
      if(isRare)sparks(px,py,u,62,13,'#ffb616');
    }
    requestAnimationFrame(frame);
  }
  frame(start);
}
