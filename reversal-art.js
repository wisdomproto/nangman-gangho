import {atlas} from './actors.js';
import {frames,burstArt,storm,slashArt} from './impact-art.js';
import {frontSize} from './ruin-art.js';

const {max,min,cos,sin,PI}=Math;
const unit=v=>max(0,min(1,v)),mix=(a,b,u)=>a+(b-a)*u;
const rise=(t,a,b)=>{const u=unit((t-a)/(b-a));return u*u*(3-2*u)};
const ink=['#350222','#0a3027','#400917','#310d35','#23122a','#021638','#08231d','#0d2841','#12071f','#210814'];
const glint=['plum','jade','fire','plum','gold','ice','jade','ice','violet','fire'];
const scale=[316,285,369,338,320,366,303,341,343,386];
const lift=[.49,.44,.46,.44,.65,.52,.64,.54,.43,.55];

// Dampen the backdrop only. The actor, HUD, dodge marks and numbers stay readable.
export function turnShade(c,g,x,y,w,h){
  const r=g.lane.reversal,u=g.time-r.at;
  if(u<0||u>r.last+.33||g.reducedMotion||g.state!=='fight')return;
  c.save();
  c.globalAlpha=rise(u,0,.135)*(1-rise(u,r.last-.05,r.last+.33))*.49;
  c.fillStyle=ink[r.map];c.fillRect(x,y,w,h);c.restore();
}

// Six 512px paintings per boss. Frame 2 is centred on the exact contact.
// Interpolate the changing silhouettes, never scale a still across the burst.
function contact(c,i,t,x,y,size,alpha,low){
  if(t<-.137||t>.49)return;
  const sheet=atlas['turn-'+(i+1)],fade=alpha*rise(t,-.137,-.045)*(1-rise(t,.287,.49));
  if(!sheet){burstArt(c,glint[i],x,y,size,(t+.045)/.45,fade);return}
  const pose=t<=0?max(0,2+t/.068):t<.083?2+t/.083:3+2*(1-(1-unit((t-.083)/.407))**1.64);
  const n=low?Math.round(pose):Math.floor(pose),k=low?0:rise(pose-n,.1,.95);
  const base=c.globalAlpha;
  for(let j=0;j<2;j++){
    const p=n+j,v=(j?k:1-k)*fade;
    if(p>5||v<.005)continue;
    c.globalAlpha=v*base;
    c.drawImage(sheet,p%3*512+1,Math.floor(p/3)*512+1,510,510,x-size/2,y-size/2,size,size);
  }
  c.globalAlpha=base;
}
function prop(c,pic,x,y,w,angle,opacity=1,part=-1){
  if(!pic||opacity<=.002)return;
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=opacity;
  if(part<0)c.drawImage(pic,1,1,360,360,-w/2,-w/2,w,w);
  else c.drawImage(pic,363+(part&1)*228,1+(part>>1)*160,226,158,-w*.5,-w*.35,w,.7*w);
  c.restore();
}
function stream(c,key,row,x1,y1,x2,y2,width,u,opacity=1){
  if(u<=0||u>=1)return;
  const dx=x2-x1,dy=y2-y1;
  c.save();c.translate((x2+x1)*.5,(y2+y1)*.5);c.rotate(Math.atan2(dy,dx));
  frames(c,key,row,u*5,0,0,Math.hypot(dx,dy)+32,width,sin(PI*u)*opacity);
  c.restore();
}
function fall(c,pic,u,x,y,size,angle,dx){
  if(u>=1)return;
  const k=u*u;
  c.save();c.translate(x+dx*k,mix(y,-10,rise(u,.09,.86)));c.rotate(angle*k);
  prop(c,pic,0,-size*.47,size,0,1-rise(u,.88,1));c.restore();
}
function debris(c,r,pic,t,low){
  if(t<0||t>.56)return;
  for(let j=0;j<(low?2:6);j++){
    const u=unit((t-j*.008)/(.4+(j%3)*.06)),dir=j%2?1:-1;
    if(u<=0||u>=1)continue;
    const k=1-(1-u)**2,d=81+(j*67+r.map*11)%108;
    const y=-37+54*u-4*u*(1-u)*(66+(j%3)*53);
    prop(c,pic,dir*d*k,y,28+9*(j%3),dir*(j+u*7),1-rise(u,.44,1),j);
  }
}

export function drawReversal(c,g,x,y,w,h){
  const l=g.lane,r=l.reversal,b=r.boss,t=g.time-r.at;
  if(t<0||g.time>r.until||b!==g.boss||b.seal>g.time)return;
  // If the impact is lethal, let the existing burst decay over the
  // first defeat frames. Never play a hit cancelled by an earlier kill.
  if(b.hp<=0||g.state!=='fight'){
    if(g.state==='clear'&&r.hit>r.rule.peak)
      contact(c,r.map,t-r.peak,b.x,b.y-b.size*.48,scale[r.map],.86,true);
    return;
  }
  const i=r.map,site=l.ruin,pic=atlas['wreck-'+(i+1)],size=frontSize(i);
  const tier=max(g.renderTier||0,g.visualLevel||0),low=tier>=2;
  const hit=t-r.peak,last=t-r.last;
  // Start on the exact foreground prop, even after a dash has exchanged sides.
  const anchor=site?site.center+site.side*189:r.source.x;
  const home=max(x+28,min(x+w-28,anchor)),dir=home<b.x?1:-1;
  const sx=(home-b.x)*dir,sy=l.midY+min(188,h*.282)-b.y-size*.5-2;
  c.save();c.translate(b.x,b.y);c.scale(dir,1);
  if(g.reducedMotion||tier>=3){
    contact(c,i,hit,0,-b.size*.48,scale[i]*.77,.9,true);
    c.restore();return;
  }
  const beats=r.rule.beats;
  const u=unit(t/r.peak),fade=1-rise(t,r.peak-.065,r.peak+.02);
  const middle=-b.size*.45;
  // Secondary materials and their actual paths, before and behind the main strike.
  switch(i){
    case 0:{ // Cut the lantern free. The two halves cross on the return.
      for(const sign of [-1,1]){
        const d=sign<0?0:1,a=beats[d][0],p=unit(t/a);
        const px=sx*(1-p)+sign*150*sin(p*PI),py=sy*(1-p)+middle*p-123*sin(p*PI);
        prop(c,pic,px,py,62,sign*p*4,1-rise(p,.83,1),d+2);
        c.save();c.translate(0,middle);c.rotate(sign*.66);
        slashArt(c,276,(t-a+.13)/.34,'#ff6151');c.restore();
      }
      break;
    }
    case 1:{ // Three spears spring from the stalks, striking in a fan.
      for(let j=0;j<3;j++){
        const p=unit(1+(t-beats[j][0])/.28),a=j*1.91-2.1;
        const dx=cos(a)*159,dy=sin(a)*113+middle;
        const ax=mix(sx,dx,rise(t,0,.16+j*.03)),ay=mix(sy,dy,rise(t,0,.16+j*.03));
        const px=ax*(1-p),py=mix(ay,middle,p);
        prop(c,pic,px,py,85,Math.atan2(py-middle,px)-PI*.5,1-rise(p,.93,1));
        stream(c,'edge-flow',3,ax,ay,px,py,58,p);
      }break;
    }
    case 2:{ // Lift, kick, then ignite the barrel's leaking fuse.
      for(let j=low?1:4;j>=0;j--){
        const p=unit(u-j*.055),px=sx*(1-p),py=mix(sy,-35,p)-4*p*(1-p)*159;
        if(!j)prop(c,pic,px,py,size*1.15,p*6.2,fade);
        else if(p>0)burstArt(c,'fire',px,py,72,(u-p)*2.22,fade*.85);
      }break;
    }
    case 3:{ // Two mirror lanterns catch the same beam from opposite sides.
      for(const s of [-1,1]){
        const a=beats[s<0?0:1][0],p=rise(t,0,.27);
        const px=mix(sx,139*s,p),py=mix(sy,-86+24*s,p)-61*sin(p*PI);
        prop(c,pic,px,py,size,s*.37*sin(p*PI),1-rise(t,a,a+.12));
        stream(c,'edge-flow',0,px,py,-px*.53,-97-py,96,(t-a+.14)/.31);
        burstArt(c,'plum',px,py,165,(t-a+.09)/.37);
      }break;
    }
    case 4:{ // A gilded stake conducts sky lightning to the target.
      const k=rise(t,0,.26),px=mix(sx,-79,k),py=mix(sy,-57,k);
      prop(c,pic,px,py,128,-.54*sin(k*PI),fade);
      storm(c,0,px,py,353,144,(t-.126)/.35,.91);
      storm(c,3,px*.5,middle,124,122,(t-.22)/.38);
      storm(c,1,0,-9,411,191,(hit+.12)/.43);break;
    }
    case 5:{ // The breaker runs back across the deck and brings the mast down.
      const p=rise(t,.09,.52),px=mix(sx,67,p);
      if(!low)frames(c,'qi-currents',0,5*p,px-51,-16,274,134,sin(PI*p));
      contact(c,i,(t-.38)*1.46,px-48,-64,227,.94,low);
      fall(c,pic,u,sx,sy+size*.5,172,1.48,-sx-132);
      break;
    }
    case 6:{ // Tip the cauldron, then draw three trails of purified qi home.
      const k=rise(t,0,.29),px=mix(sx,-85,k),py=mix(sy,-69,k)-62*sin(k*PI);
      prop(c,pic,px,py,size,2.2*k,1-rise(t,.32,.57));
      stream(c,'qi-currents',1,px,py,0,-12,87,(t-.08)/.49);
      for(let j=0;j<3;j++){
        const p=unit((t-beats[j][0])/.36),v=sin(PI*p);
        if(v>0)burstArt(c,'jade',(g.hero.x-b.x)*dir*p,middle+(21-middle)*p-42-v*(44+26*j),77,.14+p*.56,v);
      }break;
    }
    case 7:{ // Crystal walls thrust inward from both sides before fracturing.
      for(const s of [-1,1]){
        const k=rise(t,s<0?.03:.12,.36);
        prop(c,pic,mix(sx,64*s,k),mix(sy,-56,k),146,-s*.48*k,fade);
        if(!low)burstArt(c,'ice',s*75,-7,111,(t-.21)/.37);
      }break;
    }
    case 8:{ // Fragments orbit at different depths and converge into the eclipse.
      const k=rise(t,0,.24),radius=1-rise(t,.26,.65);
      for(let j=0;j<(low?4:8);j++){
        const a=j*PI/4+t*7.9;
        const px=mix(sx,139*radius*cos(a),k),py=mix(sy,middle+92*radius*sin(a),k);
        prop(c,pic,px,py,55+14*sin(a),a,fade,j%6);
      }
      if(t<.59)frames(c,'qi-currents',1,5*t/.59,0,middle,228,203,sin(PI*t/.59));
      break;
    }
    case 9:{ // The severed dragon pillar tips, slams, then splits the paving.
      const k=unit(t/.45),v=rise(k,0,.37),a=1.49*rise(k,.25,1);
      const base=mix(sx,-167,v),foot=mix(sy+size*.5,16,v);
      c.save();c.translate(base,foot);c.rotate(a);
      prop(c,pic,0,-110,236,0,1-rise(t,.43,.51));c.restore();
      if(!low&&t<.41)stream(c,'edge-flow',1,sx-52,sy+69,base+89,-51,109,t/.41);
      for(const sign of [-1,1])burstArt(c,'fire',sign*89,0,177,(t-.44)/.4);
      break;
    }
  }
  for(let j=0;j<r.hit;j++)if(j!==r.rule.peak)
    burstArt(c,glint[i],0,middle,135,(t-beats[j][0])/.23);
  // The column of fire climbs from the collapsed pillar after contact.
  const climb=i===9?.15*rise(hit,0,.103):0;
  contact(c,i,hit,0,-scale[i]*(lift[i]+climb-.23),scale[i],1,low);
  debris(c,r,pic,last,low);
  c.restore();
}
