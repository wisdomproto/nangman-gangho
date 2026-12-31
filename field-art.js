import {rareSprite,rareSignal} from './rare-art.js';
import {atlas} from './actors.js';
import {recoilPose} from './reactions.js';
import {burstArt,scatter,storm} from './impact-art.js';
import {tranceStyles} from './trance.js';
import {waveRadius} from './field-events.js';

const unit=x=>Math.max(0,Math.min(1,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
const tau=2*Math.PI;
const hues=['jade','ice','fire','violet'];

// 4 poses per row. Each sheet has a separate transparent margin around each pose.
function tile(c,img,row,n,x,y,w,h){
  const sw=img.width/4,sh=img.height/3;
  c.drawImage(img,n*sw+1,row*sh+1,sw-2,sh-2,x-w/2,y-h/2,w,h);
}
function blend(c,name,row,frame,x,y,w,h,opacity=1){
  const img=atlas[name],n=Math.min(3,Math.floor(frame)),mix=frame-n;
  if(!img||frame<0||opacity<=0)return;
  const a=c.globalAlpha;
  c.globalAlpha=a*opacity*(1-mix);
  if(mix<1)tile(c,img,row,n,x,y,w,h);
  if(mix>0&&n<3){
    c.globalAlpha=a*opacity*mix;
    tile(c,img,row,n+1,x,y,w,h);
  }
  c.globalAlpha=a;
}

let smallArmy;
function armySheet(){
  if(smallArmy)return smallArmy;
  const sheet=document.createElement('canvas');
  sheet.width=480;sheet.height=321;
  const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(atlas['field-army'],0,0,480,321);
  const left=document.createElement('canvas');
  left.width=sheet.width;left.height=sheet.height;
  const reverse=left.getContext('2d');
  reverse.translate(left.width,0);reverse.scale(-1,1);reverse.drawImage(sheet,0,0);
  const shadow=document.createElement('canvas');
  shadow.width=80;shadow.height=24;
  const shade=shadow.getContext('2d');
  shade.fillStyle='#4e180f52';shade.beginPath();shade.ellipse(40,12,39,11,0,0,tau);shade.fill();
  return smallArmy={right:sheet,left,shadow};
}
const walk=[0,1,2,1];
function soldier(c,e,size,t,dead,x,y){
  const army=armySheet(),left=Math.cos(e.angle)<0;
  const n=dead?2:e.cast?(t>e.cast.impact-.1?3:1):walk[Math.floor(e.stride*4)%4];
  tile(c,left?army.left:army.right,e.flank,left?3-n:n,x,y-size*.405,size*1.16,size*1.03);
}
export function guestSprite(c,e,size,t,dead=false){
  if(e.rare)return rareSprite(c,e,size,t,dead);
  if(e.guest==='raid')return soldier(c,e,size,t,dead,0,0);
  const row=e.guest==='toad'?1:e.guest==='master'?2:0;
  let n=row===0?walk[Math.floor(e.stride*4)%4]:e.pose||0;
  if(row!==2&&(dead||e.hurt>t))n=3;
  if(Math.cos(e.angle)<0)c.scale(-1,1);
  tile(c,atlas['field-guests'],row,n,0,-size*[.43,.335,.453][row],size*1.16,size*1.03);
}
export function drawGuest(c,e,t,line){
  if(t<e.entry)return;
  const mob=e.guest==='raid',pose=recoilPose(e,t),bob=e.moving?Math.sin(e.stride*2*tau)*2.7:Math.sin(t*6)*1.65;
  const k=unit((t-e.entry)/.18);
  // Most of the 150 invaders are running. Keep their bob and foot contact
  // without rebuilding 150 matrix stacks and shadow paths per frame.
  if(mob&&(!e.recoil||t>=e.recoil.at+e.recoil.span)){
    const a=c.globalAlpha,r=e.size*.38;
    if(k<1)c.globalAlpha=a*k;
    c.drawImage(armySheet().shadow,e.x-r,e.y-r*.29,r*2,r*.58);
    soldier(c,e,e.size,t,false,e.x,e.y+bob+(1-k)*10);
    if(k<1)c.globalAlpha=a;
    return;
  }
  c.save();c.translate(e.x,e.y);
  c.globalAlpha*=k;
  c.fillStyle='#4e180f52';c.beginPath();c.ellipse(0,0,e.size*.37,e.size*.101,0,0,tau);c.fill();
  if(!mob)line(c,0,-e.size-(e.lift||0)-4,86,6,e.hp/e.max,'#ffb731');
  c.translate(pose.dx,-pose.up-(e.lift||0)+bob+(1-k)*10);
  c.rotate(pose.tilt);
  c.scale(1+pose.squeeze,1-pose.squeeze);
  guestSprite(c,e,e.size,t);
  c.restore();
}

export function drawRemains(c,f,u){
  const w=f.size,fade=unit((1-u)*4);
  if(f.type==='crater'){
    blend(c,'fall-bursts',2,u*3,0,-w*.20,w,w*.69,fade);
  }else if(f.type==='shatter'){
    blend(c,'fall-bursts',0,3*unit(u*1.14),0,-w*.59,w*(2.16+u*1.35),w*(1.92+u*1.08),fade);
  }else{
    const s=w*(1.78+.82*u);
    blend(c,'fall-bursts',1,3*unit(u*1.08),Math.cos(f.dir)*u*24,-s*(.33+u*.28),s,s*.96,fade);
  }
}

export function raidScale(g){
  const v=g.hunt?.event;
  if(v?.kind!=='raid'||g.peek||g.dock)return 1;
  const enter=ease((g.time-v.at)/.44),exit=v.result?ease((g.time-v.result.at-.29)/.93):0;
  return 1+(g.reducedMotion?0:.39)*enter*(1-exit);
}
// Keep the painted wave contour intact. Thin only the extra bursts behind it.
const waveDetail=new WeakMap();
export function drawWave(c,g,z){
  const age=g.time-z.at,r=waveRadius(age),path=z.path,row=Math.max(0,path-1);
  const end=z.finish?g.time-z.finish:0;
  if(end>.52)return;
  const tint=hues[path];
  if(!waveDetail.has(z))waveDetail.set(z,g.visualLevel||0);
  const detail=waveDetail.get(z);
  c.save();c.translate(z.x,z.y-21);
  const start=(age-.005)/.57;
  if(!g.reducedMotion){
    burstArt(c,tint,0,-18,264,start,.89);
    if(start<1)scatter(c,tint,292,start);
  }
  if(r>0&&end<.45){
    const n=g.reducedMotion?8:path===2?9:path===3?11:14;
    const alpha=unit(r/64)*(1-ease(end/.45));
    const spin=path===1?.34:path===2?-.24:.04;
    for(let i=0;i<n;i++){
      const phase=i*2.39996,dir=tau*i/n+spin*age+Math.cos(phase)*.07;
      const front=r*(.97+.084*Math.sin(phase));
      const w=Math.min(214,44+r*.7)*(.91+.18*Math.cos(phase));
      const h=Math.min(w*.93,front*tau/n*(path===1?1.02:1.2));
      const frame=1.91*ease(r/(142+49*Math.cos(phase)))+1.09*ease(end/.24);
      c.save();c.rotate(dir);c.translate(front-w*.31,0);
      c.rotate(spin*1.26);
      blend(c,'raid-waves',row,frame,0,0,w,h,alpha*.93);
      if(!g.reducedMotion&&path===1)
        blend(c,'trance-sword',0,unit(age-.18)*3,w*.11,-h*.28,w*.83,w*.51,alpha);
      if(!g.reducedMotion&&path===3&&i%2){
        c.save();c.rotate(-dir);
        storm(c,i%3?0:1,0,0,320,92,(age-.32-.11*Math.cos(i))/.51,alpha*.87);
        c.restore();
      }
      if(!g.reducedMotion&&i%(detail<2?2:detail+1)===0){
        const k=unit((age-.35-i%3*.035)/.65);
        if(path===3)storm(c,2,-w*.45,0,w*1.48,74,k,alpha*.75);
        else burstArt(c,tint,-w*.39,0,w*.78,k,alpha*.85);
      }
      c.restore();
    }
  }
  if(!g.reducedMotion)for(const e of g.hunt.event.troops){
    if(e.hp>0||e.number%(7+detail*3)!==0)continue;
    const k=(g.time-e.hurt+.088)/.31;
    if(k<0||k>=1)continue;
    burstArt(c,e.number%2===0?tint:'gold',e.x-z.x,e.y-z.y,111,k,.93);
  }
  if(z.finish&&!g.reducedMotion){
    burstArt(c,'gold',0,-12,244,end/.46,.66);
    scatter(c,tint,391,end/.52);
  }
  c.restore();
}

export function fieldImpact(c,f,u){
  if(f.kind==='thunder'){
    storm(c,0,0,0,360,186,u);burstArt(c,'violet',0,-18,216,u);
  }else if(f.kind==='fire'){
    blend(c,'fall-bursts',1,3*u,0,-87,227,244,unit(5*(1-u)));
    burstArt(c,'fire',0,0,285,u);
  }else{
    burstArt(c,'jade',0,-30,211,u);
    c.rotate(f.dir);blend(c,'raid-waves',0,3*u,72*u-12,0,195,146,unit(5*(1-u)));
  }
}
function ribbon(c,w,h){
  const gradient=c.createLinearGradient(-w,0,w,0);
  for(const [k,v] of [[0,'#300c1100'],[.2,'#400f20ed'],[.5,'#200e21fa'],[.8,'#400f20ed'],[1,'#300c1100']])
    gradient.addColorStop(k,v);
  c.fillStyle=gradient;c.fillRect(-w,-h,w*2,h*2);
  const glint=c.createLinearGradient(-w,0,w,0);
  glint.addColorStop(0,'#ffd87700');glint.addColorStop(.5,'#ffde80');glint.addColorStop(1,'#ffd87700');
  c.fillStyle=glint;for(const y of [h,-h])c.fillRect(-w,y,2*w,1.6);
}
function instruction(v,t){
  if(v.result)return v.result.text;
  if(v.rare){
    if(v.warning&&!v.warning.fired)return '적을 눌러 '+v.rare.attack+' 차단!';
    return v.troops[0].stagger>t?'반격 성공! 지금 공격하세요':v.rare.loot[3]+' 획득 기회 · 시간 내 처치!';
  }
  if(v.kind==='raid')return v.wave?'마교 대습격   '+v.kills+' / '+v.count:'무아지경을 눌러 격파!';
  if(v.kind==='toad')return v.coins?'누적 금화 +'+v.coins:'때릴 때마다 금화 획득!';
  if(v.kind==='thief')return '도망치기 전에 처치!';
  if(v.kind==='master')return '장풍을 피해 고수 제압!';
  return '낙뢰와 불길을 피해 생존!';
}

export function fieldBanner(c,g,{x,y,vw,vh},lettering){
  const v=g.hunt.event,t=g.time,z=v.wave;
  if(g.peek||g.dock)return;
  if(v.rare)rareSignal(c,v,t,lettering,g.reducedMotion);
  if(g.showcase)return;
  const result=v.result,age=t-v.at,finish=result?t-result.at:0;
  const opacity=unit(age*7)*unit((2.35-finish)*3);
  const scale=Math.min(vw/500,vh/730);
  // Keep the result and the class title in one place. At the northern edge
  // the camera stops before the hero does, so put the ribbon below the action.
  const tall=vh>vw*1.8;
  const y0=tall?.29:.17;
  const lift=tall&&v.startY<(v.kind==='raid'?820:640)?1:0;
  const portraitRare=v.rare&&vh>vw*1.42;
  let anchor=vh*(portraitRare?(lift?.62:.33):y0+.32*lift)+y;
  if(v.rare&&!v.result){
    const e=v.troops[0];
    // Reserve the enemy's head and the counter target, including its jump.
    const top=e.y-e.size-69,bottom=e.y+19;
    if(anchor+34*scale>top&&anchor-34*scale<bottom){
      const alternate=y+vh*(portraitRare?(lift?.33:.62):.87);
      if(alternate-34*scale>bottom||alternate+34*scale<top)anchor=alternate;
    }
  }
  c.save();c.translate(x+vw*.5,anchor);
  c.scale(scale,scale);c.globalAlpha=opacity;
  if(z?.finish&&result.success){
    const flash=g.reducedMotion?0:Math.sin(unit(finish/.27)*Math.PI);
    const k=.92+.18*flash;
    ribbon(c,187,48);
    c.save();c.translate(0,-11);c.scale(k,k);
    const gold=c.createLinearGradient(0,-27,0,18);
    gold.addColorStop(0,'#fffed2');gold.addColorStop(.46,'#ffeb77');gold.addColorStop(1,'#ff8f10');
    lettering(c,z.down+'명 격파!',0,15,46,gold,'#450e20');
    if(!g.reducedMotion)for(const side of [-1,1])burstArt(c,'gold',side*126,-3,108,finish/.64,.82);
    c.restore();
    lettering(c,result.text,0,34,19,'#94ffdd','#301628');
  }else{
    ribbon(c,v.rare?176:140,31);
    const status=result?(result.success?'완료':'종료'):v.kind==='raid'?v.kills+' / '+v.count:Math.ceil(v.end-t)+'초';
    const style=z&&!result&&tranceStyles[z.path];
    lettering(c,style?'무아지경  ·  '+style.name:(v.rare?'희귀 · ':'')+v.name+'   '+status,0,-4,22,style?.color||'#ffdb83','#37111b');
    lettering(c,instruction(v,t),0,19,18,result?'#94ffdd':'#fff5de','#301628');
    if(!result){
      const frac=style?v.kills/v.count:unit((v.end-t)/(v.end-v.at));
      c.fillStyle=style?.color||(frac>.25?'#ffca54':'#ff6541');c.fillRect(-86,29,172*frac,3);
    }
  }
  c.restore();
}
