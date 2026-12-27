import {hd} from './hd-effects.js';
// One reusable 36-frame sheet. All facets share a base, but grow, split
// and tumble on separate clocks. The impact is registered at cell six.
const unit=n=>Math.max(0,Math.min(n,1));
const size=240;
let sheet;
function facet(c,ink,ax,ay,bx,by,cx,cy){
  c.fillStyle=ink;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(cx,cy);c.fill();
}
function shard(c,i,t){
  const k=i-4,side=k<0?-1:1;
  const r=unit((t-.013*Math.abs(k))/.22);
  const fall=unit((t-.37-.039*Math.abs(k)-.023*(i%2))/.43);
  if(!r||fall>=1)return;
  const len=(137-18*Math.abs(k)+13*Math.cos(i*5))*(1-(1-r)**3);
  const w=(16-Math.abs(k)*1.6)*Math.sqrt(r);
  c.save();c.translate(9*k,3*Math.cos(7*i));
  c.rotate(k*.182+.18-.13*r);
  c.globalAlpha=unit(5*(1-fall));
  // The two faces break free at different speeds.
  for(const s of [-1,1]){
    c.save();
    const d=fall*(24+6*(i%3));
    c.translate(d*(s+.35*side),d*(4.9*fall-2.4));
    c.rotate(fall*(s*1.32+side*.29));
    const x=s*w,tip=-len,middle=-len*(.55+.17*Math.sin(i));
    const glint=Math.exp(-((t-.21-.024*k)**2)/.0013);
    const ink=c.createLinearGradient(0,0,x,tip);
    ink.addColorStop(0,'#efffff');ink.addColorStop(.28,s<0?'#51c8ff':'#1255b7');
    ink.addColorStop(.68,s<0?'#95fbff':'#269afa');ink.addColorStop(1,'#eaffff');
    facet(c,ink,0,4,x,middle,0,tip);
    facet(c,s<0?'#288ced':'#123296',x,middle,x*.52,1,0,3);
    facet(c,'#d3ffff',0,tip,x,middle,x*.8,middle*.93);
    facet(c,'#ffffff',0,tip,1.6*s,middle,0,0);
    facet(c,'rgba(255,255,255,'+(.26+.72*glint)+')',x,middle,0,middle*.61,0,middle*1.27);
    c.restore();
  }
  c.restore();
}
export function drawRidgeFrame(c,t){
  for(const j of [0,8,2,6,4,1,7,3,5])shard(c,j,t);
}
export function prepareRidge(){
  if(sheet)return;
  sheet=document.createElement('canvas');sheet.width=sheet.height=6*size;
  const c=sheet.getContext('2d');
  for(let i=0;i<36;i++){
    c.save();c.translate(i%6*size,Math.floor(i/6)*size);
    c.beginPath();c.rect(0,0,size,size);c.clip();c.translate(120,174);
    drawRidgeFrame(c,i/35);
    c.restore();
  }
}
export function ridge(c,w,age,span,side,alpha){
  if(!sheet)return;
  const t=age<.106?6*age/.106:6+29*unit((age-.106)/(span-.106));
  c.save();c.scale(side,1);
  if(hd(c,'ridge',t/36,0,-w*.225,w,w,alpha)){c.restore();return}
  for(let j=0;j<=1;j++){
    const i=Math.floor(t)+j,mix=1-Math.abs(i-t);
    if(mix<.001||i>=36)continue;
    c.globalAlpha=alpha*mix;
    c.drawImage(sheet,i%6*size,Math.floor(i/6)*size,size,size,-w*.5,-w*.725,w,w);
  }
  c.restore();
}
