import {warmRise,crest,brush,wings,comet,orbit,eruption} from './rise-art.js';

// The player's actual combat rating is the only source of points. This
// transient timeline never changes a stat, repeats a purchase or saves data.
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>1-(1-clamp(v))**3;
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
function label(c,text,x,y,size,width,fill){
  c.font=size+'px Jua, sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.lineJoin='round';c.lineWidth=size*.14;c.strokeStyle='#2a0f16';
  c.strokeText(text,x,y+1.4,width);c.fillStyle=fill;c.fillText(text,x,y,width);
}
function banner(c,s,t,still){
  const elapsed=Math.max(0,t-s.start),age=t-s.hit,d=t-s.release;
  const rank=s.major?2:s.count>=3?1:0;
  // The chime resolves half a second after a promotion / lift of the finger.
  const surge=s.major?elapsed:d;
  const peak=still?0:Math.sin(Math.PI*clamp((surge-(rank?305:0))/(rank?375:300)));
  const bump=still?0:Math.sin(Math.PI*clamp(age/166));
  const total=still?s.to:reading(s,t),change=s.to-s.base;
  c.save();c.translate(s.cx,s.y);
  const zoom=still?1:.87+.13*ease(elapsed/182)+.027*peak;
  c.scale(s.size,s.size);
  brush(c,still?2:2*clamp(elapsed/175),Math.min(548,s.w/s.size*1.15));
  c.scale(zoom,zoom);
  if(!still){
    c.save();
    c.scale(1,s.clearance);
    if(rank){
      // Keep building while held, then let the same flames unfold and scatter.
      const curl=s.major?0:1.95+.5*Math.sin(Math.min(elapsed,s.release-s.start)/144);
      const frame=curl+(3-curl)*clamp(surge/485)+2*clamp((surge-485)/560);
      wings(c,98,-17,134,frame);
      if(surge>175)eruption(c,0,22,272,139,(surge-175)/860);
    }else wings(c,101,-21,122,5*elapsed/650);
    c.restore();
  }
  crest(c,rank);
  if(!still&&rank){
    const phase=(surge-180)/820;
    if(phase>0&&phase<1){
      const x=rank===2?125:134;
      for(const side of [-1,1])orbit(c,side*x,0,73,73,11*phase);
    }
  }
  const heading=s.count>1&&s.finish?(d>=0?s.count+'회 '+s.finish:s.title+'  ·  '+s.count+'회'):s.title;
  label(c,heading,0,-14,17,182,'#ffdf96');
  const gold=c.createLinearGradient(0,0,0,23);
  gold.addColorStop(0,'#fffde1');gold.addColorStop(.56,'#ffe78a');gold.addColorStop(1,'#ffb53f');
  label(c,'전투력',-77,10,16,44,'#ffedc8');
  label(c,fmt(total),-18,10,27,66,gold);
  c.save();c.translate(61,10);c.scale(1+.065*peak,1+.095*bump+.12*peak);
  label(c,'+'+fmt(change),0,0,28,75,'#74ffcf');c.restore();
  c.restore();
}

// The two pearls follow opposite curves. Rotate to the tangent so their
// hand-painted tails follow the flight even from the bottom training row.
function absorb(c,ray,t){
  const {from,to,at,dir}=ray,u=clamp((t-at)/410);
  if(!u||u===1)return;
  const dx=to.x-from.x,dy=to.y-from.y;
  const bend=dir*Math.min(86,Math.hypot(dx,dy)*.26);
  const q=u*(.77+.23*u),arc=4*q*(1-q),slope=4-8*q;
  const angle=Math.atan2(dy-slope*29,dx+slope*bend);
  const x=from.x+dx*q+bend*arc,y=from.y+dy*q-29*arc;
  comet(c,x,y,angle,49+26*arc,dir>0,u);
}
export function powerFeedback(view,sound,reduced){
  let sheet,ctx,frame=0,state,rays=[],charged=false,timer;
  const prepare=()=>warmRise(reduced.matches);
  function clear(){
    cancelAnimationFrame(frame);clearTimeout(timer);
    view.classList.remove('showingGain','tightGain');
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
        const age=t-s.start,d=t-s.release;
        // Don't restart the portrait animation on each repeat (up to 11/s).
        const charge=clamp((age-150)/440)*(4.4+.9*Math.sin(age/160));
        const phase=s.count>=3?(d<0?charge:4.4+6.6*clamp(d/850)):11*clamp((age-145)/880);
        orbit(ctx,x,y-2,115,115,phase);
      }
    }
    ctx.save();
    ctx.globalAlpha=still?1:clamp((s.release+1100-t)/235);
    banner(ctx,s,t,still);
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
    const header=(document.getElementById('statusBar').getBoundingClientRect().bottom-box.top)*unit;
    const tight=space-header<119;
    const size=s.size=Math.min(w/455,1.17,Math.max(.81,space/149));
    s.cx=w/2;s.y=Math.max(size*49,Math.min(space-56*size,header+72));
    if(dialog&&space>94)s.y=Math.min(space*.58,150);
    // An auto-summon equip can take us straight to the field.
    if(document.getElementById('overlay').hidden)s.y=148;
    // Keep the painted tips inside the available strip above the nameplate.
    s.clearance=clamp((s.y-(tight||dialog?3:header))/(size*120));
    view.classList.toggle('tightGain',tight);
    s.target=profile?middle(profile.getBoundingClientRect()):null;
    if(!sheet){
      sheet=document.createElement('canvas');sheet.className='powerRise';
      view.classList.add('showingGain');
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
      rays=rays.filter(r=>s.hit-r.at<410).slice(-4);
      if(s.count===1)rays.push({from,to,at:s.hit+52,dir:1});
      rays.push({from,to,at:s.hit,dir:s.count%2?-1:1});
    }
  }
  function add(key,title,before,after,held=false){
    if(after<=before)return;
    const t=performance.now(),s=gainStep(state,key,before,after,t,held);
    state=s;charged=!document.getElementById('overlay').hidden;clearTimeout(timer);
    s.title=title;s.major=['levelUp','advanceGrowth','ascend','breakForge','career'].includes(key);
    s.finish=key.startsWith('train:')?'연속 수련 완료':key.startsWith('point:')?'연속 성장 완료':'';
    // A full-height skill popup already has a result with room for the gain.
    // Don't put a second plaque across the skill name or the auto-cast switch.
    const result=!held&&view.querySelector('.itemVeil .artResult.artReveal');
    if(result){
      const header=result.querySelector('small');
      const box=view.getBoundingClientRect();
      const gap=result.closest('.popupBody').getBoundingClientRect().top-box.top;
      if(header&&gap*view.clientWidth/box.width<105){
        header.append(' · 전투력 +'+fmt(after-before));
        sound('rise',s.count);
        clear();return;
      }
    }
    measure(s);
    // A reduced-motion banner has no animation loop to redraw a late plate.
    const loading=prepare();
    if(reduced.matches&&loading)loading.then(()=>{
      if(state===s&&!frame){clearTimeout(timer);frame=requestAnimationFrame(pulse)}
    });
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
  return {add,clear,endHold,consume,prepare};
}

// The two passes wrap around the actual fighter, even on a moving mount.
export function returnAura(c,g,front){
  const t=g.time-g.growthAt;
  if(!(t>=0&&t<1.16)||g.peek||g.lane||g.reducedMotion)return;
  const {x,y}=g.hero,ride=g.p.ride!==4;
  // A mounted rider stands higher. Keep both feet and the orbit registered
  // at ground level while allowing the crest to clear the taller silhouette.
  orbit(c,x,y+2,230,78,11*t/1.16,front);
  if(front)return;
  eruption(c,x,y+2,255,ride?295:252,t/1.16);
}
