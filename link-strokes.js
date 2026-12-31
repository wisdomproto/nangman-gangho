// Tapered light on the simulated paths. The painted frames provide the edge
// texture. Draw the streak into one cached surface per palette, even on mobile.
export const clamp=n=>Math.max(0,Math.min(1,n));
export const ease=n=>1-(1-clamp(n))**3;
export const tau=2*Math.PI;
const spectrum={
  jade:['#023631','#03bc7a','#baff85'],amber:['#943806','#ff9315','#fff084'],
  rose:['#690937','#fe1658','#ffb4cc'],sapphire:['#061678','#006bff','#68faff'],
  ice:['#143f99','#1acaff','#baffff'],plum:['#360555','#b32fff','#ff94ff'],
  lava:['#480830','#f32b11','#ffbf21'],night:['#1c043a','#6621d9','#d89aff']
};
const cache=new Map();
function surface(tone,kind){
  const key=tone+kind;
  if(cache.has(key))return cache.get(key);
  const a=document.createElement('canvas'),ray=kind==='ray';
  a.width=ray?512:192;a.height=ray?72:192;
  const c=a.getContext('2d'),[deep,hue,lit]=spectrum[tone];
  if(kind==='haze'){
    const g=c.createRadialGradient(96,96,0,96,96,96);
    g.addColorStop(0,hue+'ac');g.addColorStop(.48,deep+'55');g.addColorStop(1,deep+'00');
    c.fillStyle=g;c.fillRect(0,0,192,192);
  }else if(kind==='star'){
    const g=c.createRadialGradient(96,96,0,96,96,96);
    g.addColorStop(0,'white');g.addColorStop(.1,lit);g.addColorStop(.25,hue+'ca');g.addColorStop(.54,hue+'46');g.addColorStop(1,hue+'00');
    c.fillStyle=g;c.fillRect(0,0,192,192);
    c.translate(96,96);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      c.fillStyle=i%2?'#fff':'#ffffef';
      c.beginPath();c.moveTo(-11,0);c.quadraticCurveTo(-2,-5,0,-96);
      c.quadraticCurveTo(2,-5,11,0);c.fill();
    }
  }else{
    // The tip is brighter than the wake. Keep a hot, hairline inner edge.
    c.translate(0,36);
    for(const [color,w,alpha] of [[deep,35,.34],[hue,24,.87],[lit,12,1],['#fffffa',5,1]]){
      const g=c.createLinearGradient(0,0,512,0);
      g.addColorStop(0,color+'00');g.addColorStop(.39,color+'86');g.addColorStop(.86,color);g.addColorStop(1,color+'bd');
      c.fillStyle=g;c.globalAlpha=alpha;c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(217,0,384,-w*1.6,512,0);c.bezierCurveTo(402,w,253,w*.1,0,0);c.fill();
    }
  }
  cache.set(key,a);
  return a;
}
export function glow(c,tone,x,y,w,h,intensity){
  if(intensity<=.01||w<=0||h<=0)return;
  const before=c.globalAlpha;c.globalAlpha=before*clamp(intensity);
  c.drawImage(surface(tone,'haze'),x-w/2,y-h/2,w,h);c.globalAlpha=before;
}
export function star(c,tone,x,y,w,alpha=1,a=0,ratio=1){
  if(alpha<=.01||w<=0)return;
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=clamp(alpha);
  c.drawImage(surface(tone,'star'),-w*.5,-w*ratio*.5,w,w*ratio);c.restore();
}
export function lance(c,tone,x,y,a,len,w,alpha=1){
  if(len<1||alpha<.01||w<.2)return;
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=clamp(alpha);
  c.drawImage(surface(tone,'ray'),-len,-w/2,len,w);c.restore();
}
// Sample the head's past positions. Width falls off with distance along
// the stroke, so acceleration and tight turns do not leave a row of dots.
export function wake(c,tone,path,head,tail,width,alpha,steps=11){
  const end=clamp(head),start=clamp(tail);
  if(end<=start||alpha<=.01)return;
  const [dark,hue,lit]=spectrum[tone],pts=[];
  for(let i=0;i<=steps;i++)pts.push(path(start+(end-start)*i/steps));
  const last=pts[steps],first=pts[0];
  for(const [color,scale,opacity] of [[dark,1.45,.48],[hue,1,.92],[lit,.53,.96],['#fffffb',.19,.97]]){
    const gradient=c.createLinearGradient(first.x,first.y,last.x,last.y);
    gradient.addColorStop(0,color+'00');gradient.addColorStop(.81,color);
    const a=c.globalAlpha;c.globalAlpha=a*opacity*clamp(alpha);c.fillStyle=gradient;
    c.beginPath();c.moveTo(first.x,first.y);
    for(const sign of [1,-1]){
      for(let j=1;j<steps;j++){
        const i=sign>0?j:steps-j,p=pts[i],k=i/steps;
        const r=width*scale*k*(1-k*k)*sign;
        const x=pts[i+1].x-pts[i-1].x,y=pts[i+1].y-pts[i-1].y;
        const n=r/(Math.hypot(x,y)||1);
        c.lineTo(p.x-y*n,p.y+x*n);
      }
      if(sign>0)c.lineTo(last.x,last.y);
    }
    c.closePath();c.fill();c.globalAlpha=a;
  }
}
export function spray(c,tone,x,y,reach,u,count,angle=0,aspect=1){
  if(u<0||u>=1)return;
  for(let j=0;j<count;j++){
    const a=j*2.39996+angle,k=clamp(u*1.18-.06*(j%4)),s=Math.sin(k*Math.PI);
    const d=reach*(.51+.16*(j%4))*ease(k);
    const px=x+d*Math.cos(a),py=y+d*Math.sin(a)*aspect-reach*.15*s;
    if(j%3===0)star(c,tone,px,py,reach*(.28+.08*(j%4))*s,1-k*k,a+k*2);
    else lance(c,tone,px,py,a,reach*.38*s,reach*.074*s,1-k*k);
  }
}
