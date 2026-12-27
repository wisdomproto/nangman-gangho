// Offline sprite painter. Run with @napi-rs/canvas installed, then update the WebP manifest.
// All paths and particles are sampled in the output frame, with no raster inputs.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const tau=2*Math.PI, {sin,cos,pow}=Math, unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-unit(t))**3;
let c,seed;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const aqua=['#093f96','#008fee','#48edff','#eaffff'],gold=['#a12d07','#ff7400','#ffe044','#ffffdd'],
  pink=['#81075e','#eb087d','#ff70de','#fff4fc'],mint=['#04495a','#02b39e','#4affd6','#efffff'],
  violet=['#450689','#8924ff','#ee78ff','#fffaff'];
function light(x,y,r,col,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'ff');g.addColorStop(.32,col+'80');g.addColorStop(1,col+'00');
  c.globalAlpha=unit(a);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function ribbon(points,width,col,a){
  c.beginPath();
  for(let side of [1,-1])for(let i=0;i<points.length;i++){
    const j=side>0?i:points.length-1-i,[x,y,k]=points[j];
    const p=points[Math.max(0,j-1)],q=points[Math.min(points.length-1,j+1)];
    const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
    c.lineTo(x-side*k*width*sin(angle),y+side*k*width*cos(angle));
  }
  c.closePath();c.globalAlpha=unit(a);c.fillStyle=col;c.fill();
}
function enamel(path,w,p,a){
  for(const [s,j,k] of [[1.85,1,.11],[1.23,0,.71],[1,1,1],[.68,2,1],[.34,3,1]])
    ribbon(path,w*s,p[j],a*k);
}
function splinters(t,p,n,r,spread=1){
  for(let i=0;i<n;i++){
    const angle=rand()*tau,l=rand(),delay=rand()*.2,h=unit((t-delay)*1.26);
    const d=(.25+.73*rand())*r*(1-(1-h)**1.7),x=cos(angle)*d,y=sin(angle)*d*spread+24*h*h;
    c.save();c.translate(x,y);c.rotate(angle+.27*h);
    const w=1+8*l**4,z=(.04+.23*rand())*r*sin(Math.PI*h);
    const alpha=unit(1.7-1.8*h)*unit(h*13);
    ribbon([[-z,0,0],[0,0,1],[w*2,0,0]],w,p[i%3],alpha);
    ribbon([[-z*.67,0,0],[0,0,1],[w,0,0]],w*.45,p[3],alpha);
    if(i%9===0)light(0,0,w*4,p[2],alpha);
    c.restore();
  }
}
// Multiple independent ribbons with split tails and a narrow hot cutting edge.
function crescent(t,p,r,angle,sweep,w){
  c.save();c.rotate(angle);
  const head=ease(t*1.37),tail=unit((t-.22)*1.36)**1.6;
  for(let i=0;i<22;i++){
    const radius=r*(i===0?1:.66+rand()*.42),start=rand()*.49,end=rand()*.19;
    const line=[];
    for(let j=0;j<=70;j++){
      const k=j/70,u=tail+(head-tail)*(i===0?k:start+(1-start-end)*k);
      const theta=(u-.5)*sweep,dist=radius*(.87+.12*u)+sin(13*u+i)*r*.022+sin(37*u+i)*r*.008;
      line.push([cos(theta)*dist,sin(theta)*dist,pow(Math.max(0,sin(Math.PI*k)),.74)*(.26+k)*(1+.21*sin(28*u+i)+.09*sin(91*u+i))]);
    }
    if(i===0)enamel(line,w,p,unit((1-t)*5));
    else ribbon(line,(.039+rand()**4*.45)*w,p[i%4],.77*unit((1-t)*3));
  }
  for(let i=0;i<53;i++){
    const u=tail+(head-tail)*rand(),theta=(u-.5)*sweep;
    const length=(.06+rand()**2*.22)*r;
    const d=r*(.7+.32*rand()),z=(rand()-.65)*.20*r;
    c.save();c.rotate(theta);
    const a=unit((1-t)*3)*unit((head-tail)*3);
    ribbon([[d,0,0],[d+z*.36,-length*.24,1],[d+z,-length,0]],w*(.025+.13*rand()),p[i%4],.81*a);
    if(i%4===0)light(d,0,r*.056,p[2],a*.72);
    c.restore();
  }
  c.restore();
}
function burst(t,p){
  const a=unit((1-t)*1.45),r=390*ease(t);
  light(0,0,344,p[1],a);light(0,0,200,p[3],a*a);
  for(let i=0;i<10;i++){
    const angle=i*tau/10+rand()*.2;
    crescent(t,p,r*(.52+.42*rand()),angle,.36+rand()*.48,5+rand()*18);
  }
  splinters(t,p,145,470);
  splinters(t,p===violet?pink:gold,45,439);
  for(let i=0;i<16;i++){
    c.save();c.rotate(i*2.4);
    const tip=(.35+rand()*.64)*r;
    const start=t*t*tip;
    enamel([[start,0,0],[start+(tip-start)*.2,0,1],[tip,0,0]],3+rand()*11,p,unit((.77-t)*3));
    c.restore();
  }
  light(0,0,144,'#ffffff',unit(1.4-3*t));
}
function claw(t){
  c.rotate(-.73);
  for(let i=-1;i<=1;i++){
    const v=unit((t-(i+1)*.057)*1.15);
    const end=ease(v*1.65),start=v**2;
    for(let j=0;j<12;j++){
      const line=[],off=j===0?0:rand()*71-35;
      for(let k=0;k<=48;k++){
        const f=k/48,u=start+(end-start)*f;
        line.push([(u-.5)*(900-84*Math.abs(i)),i*(64+40*u)+116*(u-.6)**2+off+sin(u*27+j)*2,
          sin(Math.PI*f)**.8*(.47+f)]);
      }
      if(j===0)enamel(line,23,gold,unit((1-v)*4));
      else ribbon(line,rand()*5,gold[j%4],.65*(1-v));
    }
  }
  splinters(t,gold,67,479,.46);
}
function lightning(t,vertical){
  const p=vertical?violet:aqua;
  if(vertical){c.rotate(Math.PI/2);c.translate(-39,0)}
  const first=vertical?-411:-442,last=vertical?444:442;
  const alpha=unit((1-t)*3.8);
  function fracture(x,y,b,a,w,depth){
    const line=[[x,y,0]];
    function divide(x0,y0,x1,y1,n){
      if(n===0){line.push([x1,y1,.34+rand()*.85]);return}
      const k=.34+.3*rand(),wiggle=(.6*sin(16*t+rand()*tau)+rand()-.5)*w;
      const mx=x0+(x1-x0)*k+wiggle*.43;
      const my=y0+(y1-y0)*k+wiggle*n*.51;
      divide(x0,y0,mx,my,n-1);
      divide(mx,my,x1,y1,n-1);
    }
    divide(x,y,b,a,depth===2?5:3);
    line.at(-1)[2]=0;
    if(depth)for(let i=2;i<line.length-1;i+=depth===2?5:3){
      const [px,py]=line[i],s=rand()>.5?1:-1;
      const dx=(b-x)*(.06+.16*rand());
      const dy=s*(vertical?105:61)*(.42+rand())*(depth/2);
      fracture(px,py,Math.min(last,px+dx),py+dy,w*.29,depth-1);
    }
    if(depth===2)for(let i=2;i<line.length-1;i+=2){
      const [px,py]=line[i];light(px,py,64+rand()*28,p[1],alpha*.62);
    }
    if(depth===2){
      for(const [px,py] of line)light(px,py,56,p[2],alpha*.61);
      for(let i=1;i<=6;i++)ribbon(line,w*(1+i*.36),p[1],alpha*.09);
      ribbon(line,w*1.18,p[1],alpha);
      ribbon(line,w*.79,p[2],alpha);
      ribbon(line,w*.49,p[3],alpha);
      for(let i=0;i<55;i++){
        const j=Math.floor(rand()*(line.length-2))+1;
        const [px,py]=line[j],s=rand()>.5?1:-1;
        const d=rand()*44+3;
        const path=[[px,py,0],[px+6,py+s*d*.61,1],[px+rand()*41,py+s*d,0]];
        ribbon(path,1+rand()*3,p[i%4],alpha*.87);
        light(px+8,py+s*d*1.44,2+rand()*9,p[3],alpha);
      }
    }else{
      ribbon(line,w*1.84,p[1],alpha*.42);
      ribbon(line,w,p[2],alpha*.85);
      ribbon(line,w*.51,p[3],alpha);
    }
  }
  fracture(first,0,last,0,vertical?23:14,2);
  light(last,0,47,p[3],alpha);
  c.globalCompositeOperation='destination-in';
  const mask=c.createLinearGradient(first-55,0,last+58,0);
  for(const [pos,a] of [[0,0],[.10,1],[.92,1],[1,0]])mask.addColorStop(pos,'rgba(255,255,255,'+a+')');
  c.globalAlpha=1;c.fillStyle=mask;c.fillRect(first-55,-260,last-first+113,520);
}
function whirl(t){
  for(let i=0;i<2;i++){
    const p=i?pink:mint;
    c.save();c.rotate(t*tau+i*Math.PI);
    crescent(.49+.14*sin(t*tau*2+i),p,202,0,3.45,18);
    crescent(.48,p,165,-.24,2.8,6);
    for(let j=0;j<54;j++){
      const angle=rand()*2.81-1.62,r=145+rand()*87;
      const x=cos(angle)*r,y=sin(angle)*r;
      light(x,y,rand()*7+1,p[3],.9);
    }
    c.restore();
  }
}
const jobs=[
  ['azure',1024,1024,8,t=>{crescent(t,aqua,372,.15,4.55,34);splinters(t,aqua,102,473)}],
  ['claw',1024,1024,8,claw],
  ['shatter',1024,1024,8,t=>burst(t,aqua)],
  ['dash',1024,320,8,t=>lightning(t,false)],
  ['spark',512,512,8,t=>{c.scale(.5,.5);burst(t,aqua)}],
  ['bolt',512,1024,8,t=>lightning(t,true)],
  ['nova',1024,1024,8,t=>burst(t,violet)],
  ['dance',512,512,16,whirl],
  ['cross',512,512,8,t=>{
    c.scale(.5,.5);
    for(let i=0;i<2;i++){
      c.save();c.rotate(i?-.79:.79);
      const p=i?mint:pink,u=unit(t*1.13-.10*i);
      for(let j=0;j<11;j++){
        const x=-450+u*u*806,end=-450+ease(u*1.8)*900,y=j?rand()*120-60:0;
        const line=[[x,y,0],[x+(end-x)*.57,y*.54,1],[end,y*.68,0]];
        if(!j)enamel(line,34,p,unit((1-u)*4));
        else ribbon(line,rand()*6,p[j%4],.78*unit((1-u)*3));
      }
      c.restore();
    }
    splinters(t,mint,86,456);
  }]
];
for(const [key,w,h,count,draw] of jobs){
  if(process.argv.length>2&&!process.argv.includes(key))continue;
  const sheet=createCanvas(w*4,h*count/4);c=sheet.getContext('2d');
  for(let i=0;i<count;i++){
    seed=917;
    c.save();c.translate(w*(i%4+.5),h*(Math.floor(i/4)+.5));
    c.beginPath();c.rect(-w/2+2,-h/2+2,w-4,h-4);c.clip();
    draw(key==='dance'?i/count:(i+.48)/count);
    c.restore();
  }
  const data=sheet.toBuffer('image/webp',95);
  writeFileSync(new URL('../art/hd-'+key+'.webp',import.meta.url),data);
  console.log(key,data.length);
}

// Draw in a 1024-unit design space. Each atlas is rasterized directly at its
// own resolution. No source frames are sampled, even for secondary particles.
const flame=['#9d1710','#ff4806','#ffaf17','#fff6cd'];
const rose=['#950437','#ff2160','#ff91bf','#fff7ee'];
function shape(col,a,path){
  c.fillStyle=col;c.globalAlpha=unit(a);c.beginPath();path();c.closePath();c.fill();
}
function gradient(x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}

// Drifting, ridged turbulence fills the space between the hard-edged
// strokes. Lock the field to material coordinates across adjacent frames.
const lattice=Float32Array.from({length:65536},(_,i)=>{
  const v=sin(i*52.19+14.5)*8524.55;return v-Math.floor(v);
});
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  const o=i+256*j;
  return (lattice[o&65535]*(1-u)+lattice[(o+1)&65535]*u)*(1-v)
    +(lattice[(o+256)&65535]*(1-u)+lattice[(o+257)&65535]*u)*v;
}
function plasma(t,p,kind){
  const size=512,temp=createCanvas(size,size),ctx=temp.getContext('2d');
  const pixels=ctx.createImageData(size,size),arr=pixels.data;
  const water=kind==='water',fire=kind==='fire',palm=kind==='palm';
  const colors=p.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
  const theta=water?t*tau*(p===aqua?1:-1):.48*t;
  const spin=sin(theta),ct=cos(theta);
  const k=.17+.83*ease(t*1.3);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i-256)/245,y=(j-256)/245,r=Math.sqrt(x*x+y*y);
    if(r>=1)continue;
    const a=ct*x+spin*y,b=ct*y-spin*x;
    const inv=water?1:1/k;
    const u=inv*a,v=inv*b,roll=water?r*4.8:0;
    const q=u*cos(roll)+v*sin(roll),z=v*cos(roll)-u*sin(roll);
    const drift=water?0:t*1.65;
    const X=4*q+noise(q*7,z*7+drift),Y=4*z+noise(5*q,6*z-drift)+drift;
    const n=.5*noise(X,Y)+.25*noise(2*X,2*Y)+.16*noise(5*X,5*Y)+.09*noise(12*X,12*Y);
    const w=water?unit(1.24-2.7*Math.abs(r-.50)):palm?.95:unit(1.42-2.8*Math.abs(r/k-.58))*unit((1-t)*2.2);
    const f=unit((n-.27)*2.15);
    const shade=fire?unit((.9-f)*1.3):f;
    const col=shade*2.999,ix=Math.floor(col),frac=col-ix,pos=(j*size+i)*4;
    for(let m=0;m<3;m++)arr[pos+m]=colors[ix][m]*(1-frac)+colors[ix+1][m]*frac;
    arr[pos+3]=unit((1-r)*8)*unit((f-.22)*3.8)*w*(palm?105:224);
  }
  ctx.putImageData(pixels,0,0);
  c.save();
  c.globalAlpha=kind==='petal'?.23:kind==='fault'?.35:p===mint?.39:
    p===gold?.42:fire?.64:water?.77:.66;
  c.drawImage(temp,-512,-512,1024,1024);c.restore();
}
function flare(t,p){
  const k=ease(t*1.28),fade=unit((1-t)*2.1);
  light(0,0,410,p[1],fade);light(0,0,244,p[2],fade);
  for(let i=0;i<26;i++){
    c.save();c.rotate(i*2.4+.12*sin(i*7));
    const d=(i%3?200:395)*(.58+.49*rand()),r=d*k,b=d*(.9*t+.1*t*t),w=(3+rand()*11)*fade;
    const lean=(rand()-.5)*d*t;
    enamel([[b,0,0],[b+(r-b)*.28,lean*.24,1],[r,lean,0]],w,p,fade);
    c.restore();
  }
  if(p===gold)plasma(t,gold,'shine');
  splinters(t,p,120,484);
  light(0,0,267,p[3],unit(1.22-2*t));
}
function curl(t,p,amount,base=0){
  for(let i=0;i<amount;i++){
    const phase=rand(),a=tau*i/amount,sign=i%3?1:-1;
    const u=unit((t-.18*phase)*1.23),r=(196+rand()*235)*ease(u);
    const path=[];
    for(let j=0;j<=26;j++){
      const k=j/26,arm=k*(1-u*u)+u*u;
      const th=a+sign*(.3+.85*phase)*arm*arm+.079*sin(10*k+i+t*8);
      const d=base+r*arm;
      path.push([cos(th)*d,sin(th)*d,Math.sin(Math.PI*k)**.79*(1-k*.64)]);
    }
    enamel(path,12+25*phase,p,unit(3*(1-u))*unit(14*u));
  }
}
function combustion(t){
  const fade=unit((1-t)*2.5);
  light(0,0,411,flame[1],fade*.7);
  curl(t,flame,12);
  plasma(t,['#43141b','#a33416','#ff7712','#fff286'],'fire');
  for(let i=0;i<24;i++){
    const a=i*2.4,r=(149+rand()*206)*ease(t*1.3),k=rand();
    const x=r*cos(a),y=r*sin(a)-147*t*t;
    light(x,y,77,flame[1],fade*.88);
    const path=[];
    for(let j=0;j<=30;j++){
      const u=j/30;
      path.push([x+sin(u*7+i+9*t)*36*u,y-u*(52+134*k)*t,
        sin(Math.PI*u)**.61*(1-u*.8)]);
    }
    enamel(path,31*k,flame,fade);
  }
  for(let i=0;i<23;i++){
    const d=(249+rand()*171)*ease(t),s=16+rand()*54;
    c.save();c.rotate(i*2.4);c.translate(d,0);c.rotate(t*(i%3-1)*6);
    shape(gradient(-s,-s,s,s,'#fff28a','#f27310','#622017','#37131b'),fade,()=>{
      c.moveTo(-s,0);c.lineTo(-s*.61,-s*.66);c.lineTo(s,-s*.5);c.lineTo(s*.43,s);
    });
    c.restore();
  }
  splinters(t,gold,143,461);
  light(0,0,221,'#ffffdd',unit(1.7-t*3));
}
function embers(t){
  for(let i=0;i<31;i++){
    const x=sin(i*4.2)*(150+rand()*209),y=262+sin(i)*94;
    const k=(t*2+rand())%1,r=sin(k*Math.PI);
    const path=[];
    for(let j=0;j<=32;j++){
      const u=j/32;
      path.push([x+u*(sin(7*u+i-10*t)*47-x*.22),y-(290+187*cos(i*12))*k-u*303*r,
        pow(sin(Math.PI*u),.7)*(1-.84*u)*r]);
    }
    light(x,y-268*k,108,flame[1],.64*r);
    enamel(path,55,flame,.92*r);
  }
  for(let i=0;i<54;i++){
    const k=(rand()+t)%1,x=(rand()-.5)*776+sin(i+k*6)*42;
    ribbon([[x,205-568*k,0],[x+1,240-568*k,1],[x-5,259-568*k,0]],4,gold[i%2+2],sin(k*Math.PI));
  }
}
function vortex(t,p,inward){
  // Logarithmic arms and foam move independently through the loop seam.
  const sign=inward?-1:1;
  light(0,0,481,p[0],.95);
  for(let i=0;i<68;i++){
    const a=i*2.4,d=rand(),wave=t*tau*sign;
    const outer=210+218*d,scale=i%6===0?1:.21;
    const pts=[];
    for(let j=0;j<=52;j++){
      const k=j/52,angle=a+wave+(1.4+2*d)*k*sign;
      const r=outer*(.31+k*.63)+sin(8*k+a-wave)*13+sin(32*k+i+wave)*6;
      pts.push([cos(angle)*r,sin(angle)*r,sin(k*Math.PI)**.8*(.6+k)]);
    }
    if(scale===1)enamel(pts,12+rand()*16,p,.81);
    else ribbon(pts,2+rand()*4,p[i%4],.8);
  }
  plasma(t,p,'water');
  for(let i=0;i<188;i++){
    const u=(t+rand())%1,r=68+(inward?1-u:u)*360,a=t*tau*sign+rand()*tau;
    const x=cos(a)*r,y=sin(a)*r;
    light(x,y,4+rand()*12,p[3],sin(Math.PI*u));
  }
  light(0,0,246,p[0],.98);
}
function leaf(p,w,h,a,petal=false){
  const ink=gradient(0,0,0,-h,p[0],p[1],p[2],p[3]);
  shape(ink,a,()=>{
    c.moveTo(0,0);
    c.bezierCurveTo(-w*.94,-h*.3,-w*.54,-h*.95,0,-h);
    c.bezierCurveTo(w*.24,-h*.74,w*1.13,-h*.39,0,0);
  });
  shape(p[1],a*.69,()=>{
    c.moveTo(0,0);c.quadraticCurveTo(w*.26,-h*.61,0,-h);
    c.bezierCurveTo(w*.15,-h*.63,w*.94,-h*.45,0,0);
  });
  ribbon([[0,0,0],[w*.07,-h*.52,1],[0,-h,0]],w*.034,p[3],a*.86);
  for(const s of [-1,1])for(let i=1;i<=4;i++){
    const y=-i*.14*h;
    ribbon([[w*.06,y,0],[s*w*.21,y-h*.12,1],[s*w*.38,y-h*.23,0]],w*.014,p[3],a*(petal?.4:.69));
  }
}
function foliage(t,p,petal){
  for(let i=0;i<29;i++){
    const u=unit((t-.008*i)*1.29),a=i*2.4+u*.85,r=(160+203*rand())*ease(u);
    const w=33+rand()*66;
    c.save();c.translate(r*cos(a),r*sin(a)*.86+114*u*u-67*u);
    c.rotate(a+u*(i%2?4:-4));c.scale(.18+.82*Math.abs(sin(u*7+i)),1);
    leaf(p,w*(petal?.76:.46),w,unit((1-u)*3)*unit(12*u),petal);
    c.restore();
  }
}
function lotus(t){
  const open=ease(t*1.54),breakup=unit((t-.53)*2.2);
  c.save();c.translate(0,103-113*breakup);
  light(0,0,445,rose[1],.58*(1-breakup));
  for(let layer=0;layer<3;layer++){
    for(let i=-3;i<=3;i++){
      const a=i*(.12+.39*open+.52*breakup)+layer*.08;
      const h=(411-76*layer-18*Math.abs(i))*(.56+.44*open);
      c.save();c.rotate(a);
      c.translate(0,-breakup*(i%2?205:117)-34*open);
      leaf(['#771226','#da153f','#ff6090','#fff2a1'],203-layer*24,h,unit((1-t)*3),true);
      c.restore();
    }
    light(0,-80,206-layer*32,layer===1?'#fff7ca':rose[2],unit(1.4-1.45*t));
  }
  c.restore();plasma(t,rose,"petal");splinters(t,rose,69,442);
}
function fault(t){
  const k=ease(t*1.61),fade=unit((1-t)*2.4);
  light(0,0,341,mint[1],fade*.65);plasma(t,mint,"fault");
  for(let i=0;i<15;i++){
    c.save();c.rotate(i*2.4);
    const path=[[0,0,1.55]],len=(208+rand()*214)*k;
    for(let j=1;j<=8;j++){
      const x=j/8*len,y=(rand()-.5)*86;
      path.push([x,y,1-j/9]);
      if(j%2&&j<7){
        const s=i%2?1:-1;
        enamel([[x,y,1],[x+22,y+s*52,.69],[x+84,y+s*77,0]],7,mint,fade);
      }
    }
    ribbon(path,26,'#092e43',fade);enamel(path,12,mint,fade);
    c.restore();
  }
  splinters(t,mint,99,470);
}

function palm(t){
  const spread=ease(t*1.6),fade=unit((1-t)*3.4);
  c.save();c.translate(-14,113);
  light(0,-83,486,gold[1],fade);
  // A continuous outline keeps the knuckles attached as the fingers unfurl.
  const a=spread,b=1-a;
  c.beginPath();c.moveTo(-94,245);
  c.bezierCurveTo(-87,126,-208,99,-172,-99);
  c.bezierCurveTo(-183-73*a,-159,-205-76*a,-241+85*b,-181-65*a,-248+85*b);
  c.bezierCurveTo(-148-65*a,-266+85*b,-136,-159,-109,-140);
  c.bezierCurveTo(-106,-167,-129-42*a,-332+142*b,-115-36*a,-361+142*b);
  c.bezierCurveTo(-93-20*a,-407+142*b,-82,-361+142*b,-72,-312+130*b);
  c.bezierCurveTo(-49,-186,-39,-140,-23,-156);
  c.bezierCurveTo(-17,-167,-23,-399+145*b,-5,-415+145*b);
  c.bezierCurveTo(36,-455+145*b,57,-409+145*b,51,-340+115*b);
  c.bezierCurveTo(42,-154,55,-131,70,-145);
  c.bezierCurveTo(90,-163,105+56*a,-357+147*b,120+65*a,-361+147*b);
  c.bezierCurveTo(172+70*a,-375+147*b,185+52*a,-315+141*b,161+50*a,-275+123*b);
  c.bezierCurveTo(162,-169,126,-94,151,-34);
  c.bezierCurveTo(183,25,206+59*a,-110,294+61*a,-57);
  c.bezierCurveTo(349+39*a,-15,298+45*a,9,263+37*a,16);
  c.bezierCurveTo(199,43,212,108,112,154);
  c.quadraticCurveTo(62,172,67,251);
  c.lineTo(-94,245);c.closePath();
  for(const [w,col,alpha] of [[92,'#ff960a',.11],[44,'#ffb61a',.36],[22,'#ffde55',.8],[10,'#fffbd7',1]]){
    c.lineJoin='round';c.strokeStyle=col;c.globalAlpha=fade*alpha;c.lineWidth=w;c.stroke();
  }
  c.globalAlpha=fade;
  c.fillStyle=gradient(-194,-56,155,114,'#ffb211','#a44c04','#ffbf2a','#cf6c00','#fff27e');c.fill();
  c.save();c.clip();plasma(t,gold,'palm');
  for(let i=0;i<7;i++){
    const path=[];
    for(let j=0;j<=22;j++){
      const u=j/22;
      path.push([-228+460*u,-92+i*37+sin(i*13+u*4)*58-82*u,sin(Math.PI*u)]);
    }
    ribbon(path,i%2?3:6,gold[3],fade*(i<3?.62:.17));
  }
  c.restore();
  c.save();c.translate(0,150);c.scale(1,.6);
  light(0,113,282,gold[3],fade);
  for(let i=0;i<4;i++)crescent(.36+.14*t,gold,230+i*36,.9+i*.61,3.85,14);
  c.restore();c.restore();
  splinters(t,gold,73,465);
}
function arc(t){
  const head=.08+1.26*ease(t*2.6),tail=-1.34+2.52*t**1.6;
  for(let i=0;i<29;i++){
    const line=[],off=i?(rand()-.6)*151:0;
    for(let j=0;j<=56;j++){
      const u=j/56,a=tail+(head-tail)*u;
      const r=287+93*ease(t*2)+off+sin(14*u+i)*6;
      line.push([r*cos(a)-165,r*sin(a),sin(Math.PI*u)**.86]);
    }
    if(!i)enamel(line,56*(1-t*t),mint,unit(3*(1-t)));
    else ribbon(line,rand()*7,mint[i%4],.87*unit((1-t)*2));
  }
  splinters(t,mint,42,412);
}
import {sheetColumns} from '../hd-effects.js';
import {drawRidgeFrame} from '../ice-ridge.js';
// Large-area seals use a transparent centre so the fighters stay readable.
const amber=['#602218','#ff5711','#ffc339','#ffffe5'];
function corona(t){
  const radius=172+203*ease(t),fade=unit((1-t)*3.3);
  for(let i=0;i<43;i++){
    const a=i*2.4+t*(i%2?1.2:2.2),r=radius*(.67+.49*rand());
    const length=.36+rand()*1.5,points=[];
    for(let j=0;j<=46;j++){
      const f=j/46,b=a+f*length,d=r+(1-f)*(32+sin(i*17)*46)+sin(f*9+i+6*t)*12+sin(f*31+i)*3;
      points.push([cos(b)*d,sin(b)*d,sin(Math.PI*f)**.74*(.3+f)]);
    }
    enamel(points,2+rand()**3*17,amber,fade*(.2+.76*rand()));
    if(i%4===0)light(r*cos(a),r*sin(a),96,flame[1],fade*.64);
  }
  splinters(t,amber,130,485);
}
function crater(t,fire){
  const p=fire?flame:amber,fade=unit((1-t)*3.2);
  plasma(t,flame,'fault');
  light(0,0,410,p[1],fade*.69);
  for(let i=0;i<32;i++){
    c.save();c.rotate(i*2.4);
    const d=(190+rand()*280)*ease(t*1.64),s=i%2?1:-1,points=[];
    for(let j=0;j<=14;j++){
      const u=j/14,x=d*u,y=sin(u*5+i)*31*u+(rand()-.5)*45*u;
      points.push([x,y,(1-u)*(.55+rand())]);
      if(j%4===2)enamel([[x,y,1],[x+18,y+s*23,.4],[x+47,y+s*62,0]],4,p,fade);
    }
    ribbon(points,34,'#77131c',fade*.55);enamel(points,17,p,fade);
    c.restore();
  }
  splinters(t,p,132,463);light(0,0,212,p[3],unit(1.4-2*t));
}
function eject(t){
  for(let i=0;i<86;i++){
    const a=i*2.4,r=(.42+rand()*.58)*436*ease(t),x=cos(a)*r,y=sin(a)*r+202*t*t-124*t;
    const s=rand()**3*29+5,fade=unit((1-t)*4);
    c.save();c.translate(x,y);c.rotate(a+t*7);
    light(0,0,s*2.6,flame[1],fade*.81);
    ribbon([[-s,-s*.5,.2],[0,0,1],[s,s*.22,.1]],s,'#571726',fade);
    enamel([[-s,-s*.59,0],[0,-s*.89,1],[s,s*.2,0]],s*.21,flame,fade);
    c.restore();
  }
  splinters(t,flame,157,469);
}
function shards(t){
  const fade=unit((1-t)*3),open=ease(t*1.6);
  for(let i=-6;i<=6;i++){
    c.save();c.translate(0,266);c.rotate(i*.21*open);
    const h=(674-42*Math.abs(i))*(.62+.38*rand())*open,w=45+rand()*77;
    const y=-215*unit((t-.55)*2);
    light(0,y-h*.55,w*2,aqua[1],fade*.65);
    const facet=(side,col)=>shape(col,fade,()=>{
      c.moveTo(0,y);c.lineTo(w*side,y-h*.58);c.lineTo(0,y-h);c.lineTo(-w*.12,y-h*.42);
    });
    facet(1,gradient(0,y,0,y-h,'#154799','#53eaff','#eeffff'));
    facet(-1,gradient(0,y,0,y-h,'#38bbfe','#e4faff','#3c8fff'));
    enamel([[-w,y-h*.58,0],[0,y-h,1],[w,y-h*.58,0]],5,aqua,fade);
    c.restore();
  }
  splinters(t,aqua,144,469);light(0,204,269,aqua[3],fade);
}
function comet(t){
  c.save();c.rotate(-.65);c.translate(-208,0);
  for(let i=0;i<48;i++){
    const d=235+rand()*408,y=rand()*246-123,line=[];
    for(let j=0;j<=29;j++){
      const k=j/29;
      line.push([k*d,y*(1-k*.7)+k*(sin(9*k+i-10*t)*42+sin(21*k+i-16*t)*14),sin(k*Math.PI)**.6*(1-.68*k)]);
    }
    enamel(line,4+rand()*31,flame,.72);
  }
  light(0,0,264,flame[1],1);
  shape(gradient(-132,0,145,0,'#fff4af','#ff5605','#59152c'),1,()=>c.arc(0,0,139,0,tau));
  c.scale(.35,.35);c.rotate(t*5);crater(.5,true);c.restore();
}
function calligraphy(t,kind){
  const p=['#452317','#c0843e','#ffe292','#fffff2'],fade=unit((1-t)*3.9);
  if(kind===3){c.scale(1,.82);flare(t,p);return}
  c.save();if(kind===2)c.rotate(-.58);
  for(let i=0;i<56;i++){
    const x0=-484+694*unit((t-.36)*1.5)**1.6+rand()*125,x1=-122+622*ease(t*2.6)-rand()*90;
    const d=i===0?0:(rand()-.5)*(kind===1?183:101);
    const curve=[];
    for(let j=0;j<=54;j++){
      const u=j/54,x=x0+(x1-x0)*u;
      curve.push([x,d*(1.3-u)+sin(i+u*8)*6+(kind===1?162-x*x*.001:0),sin(u*Math.PI)**.75*(1+.41*sin(i+u*54))]);
    }
    if(!i){ribbon(curve,91,'#19101a',.92*fade)}
    else ribbon(curve,2+rand()*12,i%4?'#170f1b':p[2],fade*(.4+rand()*.54));
    if(i===55){
      const edge=curve.map(([x,y,k])=>[x,y-d*(1.3-(x-x0)/(x1-x0)),k]);
      enamel(edge,26,p,fade);
    }
  }
  for(let i=0;i<172;i++){
    const x=(rand()-.5)*941,y=(rand()-.5)*529*ease(t);
    shape(i%4?'#1a131c':'#ffe8ad',fade,()=>c.ellipse(x,y,1+rand()*8,1+rand()*4,0,0,tau));
  }
  c.restore();splinters(t,p,56,457,.71);
}

function spiritEdge(t){
  const p=aqua,fade=unit((1-t)*3.3);
  for(let i=0;i<9;i++){
    const y=(i-4)*8,line=[];
    for(let j=0;j<=70;j++){
      const f=j/70,x=f*870-435;
      line.push([x,y+sin(f*9+i*.65-7*t)*52,f*(1-f)*4]);
    }
    enamel(line,i===4?24:5,p,fade*(i===4?1:.65));
  }
  light(0,0,189,p[2],fade);splinters(t,p,85,436,.35);
}
function plum(t){
  foliage(t,rose,true);splinters(t,rose,80,413);
  light(0,0,321,rose[2],unit(1.38-1.8*t));
  if(t<.56)light(0,0,145,rose[3],unit(1.45-t*3));
}
function wingBurst(t){
  for(let i=0;i<26;i++){
    const a=i*2.4,r=(130+rand()*277)*ease(t),s=(24+rand()*69)*unit((1-t)*3);
    c.save();c.translate(r*cos(a),r*sin(a));c.rotate(a+t*1.5);
    leaf(mint,s*.65,s,unit((1-t)*3),false);c.restore();
  }
  curl(t,mint,8);light(0,0,213,mint[3],unit(1.4-t*2));
}
// Fine fragments travel out of the bright core and keep their own momentum.
function splinterFan(t,p,ice=false){
  const fade=unit((1-t)*3.8);
  for(let i=0;i<69;i++){
    const a=i*2.4+rand()*.23,s=rand()**2,u=unit((t-.13*rand())*1.34);
    const r=(154+rand()*218)*(1-(1-u)**2),l=(24+128*s)*sin(u*2.83);
    const w=l*(.08+rand()*.16);
    c.save();c.translate(0,71*u*u);c.rotate(a);c.translate(r,0);
    c.rotate((rand()-.5)*u*2.8);
    if(ice){
      const g=gradient(-l,0,l,0,p[1],p[2],p[3]);
      shape(g,fade,()=>{c.moveTo(-l,0);c.lineTo(.18*l,w);c.lineTo(l,0);c.lineTo(0,-w)});
      ribbon([[-l,0,0],[0,-w*.44,1],[l,0,0]],w*.53,p[0],fade*.83);
      ribbon([[0,-w,0],[l*.32,-w*.56,1],[l,0,0]],3,p[3],fade);
      ribbon([[-l,0,0],[0,0,1],[l,0,0]],1.6,p[3],fade);
    }else{
      light(0,0,w*3+.001,p[2],fade*.51);
      enamel([[-l*1.4,0,0],[0,w,1],[l,-w*.7,0]],w*.72,p,fade);
    }
    c.restore();
  }
}
function freeze(t){
  light(0,0,372,aqua[1],unit((1-t)*1.3)*.63);
  splinters(t,aqua,132,434);splinterFan(t,aqua,true);
  light(0,0,256,aqua[3],unit(1.37-3*t));
}
function discharge(t,p){
  const a=unit((1-t)*2.8);
  for(let i=0;i<16;i++){
    c.save();c.rotate(i*2.4);
    const len=(190+rand()*245)*ease(t*1.6),pts=[];
    const drift=rand()-.5;
    for(let j=0;j<=21;j++){
      const k=j/21,u=t*t+(1-t*t)*k;
      const x=u*len,y=u*(73*sin(u*6+i+4*t)+drift*105+rand()*58);
      pts.push([x,y,k===0?0:(1-k)**.65]);
      if(j%6===4)enamel([[x,y,1],[x+21,y-33,.55],[x+54,y-11,.32],[x+107,y-50,0]],5,p,a);
    }
    enamel(pts,5+rand()*11,p,a);c.restore();
  }
  light(0,0,246,p[2],a*.62);light(0,0,123,p[3],a);
  splinters(t,p,122,476);
}
function firestorm(t){
  const fade=unit((1-t)*2.9);
  light(0,0,410,flame[1],fade*.86);
  for(let j=0;j<27;j++){
    c.save();c.rotate(j*2.4);const r=(176+rand()*241)*ease(1.77*t);
    const path=[];
    for(let i=0;i<=49;i++){
      const k=i/49,u=.89*t*t+(1-.89*t*t)*k;
      path.push([u*r,u*(sin(k*5+j+t*6)*46+sin(k*18+j+t*14)*11),sin(k*Math.PI)**.72*(1-.8*k)*(1+.21*sin(38*k+j))]);
    }
    enamel(path,9+rand()*36,flame,fade);c.restore();
  }
  splinterFan(t,amber);light(0,0,259,amber[3],unit(1.82-t*3.3));
}
const large=[
  ['glint',480,8,t=>{flare(t,amber);splinterFan(t,gold)}],
  ['sleet',512,8,freeze],['blitz',448,8,t=>discharge(t,violet)],
  ['wildfire',480,8,firestorm],
  ['plum',464,8,plum],['pinion',384,8,wingBurst],
  ['icebreak',432,8,shards],['meteor',544,8,comet],
  ['silk',384,8,spiritEdge],
  ['curve',432,6,t=>crescent(t,gold,347,0,3.25,53)],
  ['sunwheel',736,8,corona],
  ['dragonwave',544,8,t=>{c.scale(1,.71);burst(t,gold);splinterFan(t,amber)}],
  ['crater',512,8,t=>crater(t,false)],['slag',480,8,eject],
  ...[0,1,2,3].map(i=>['ink'+i,560,8,t=>calligraphy(t,i)]),
];
const shared=[
  ...large,
  ['gold',640,8,t=>flare(t,gold)],['fire',640,8,combustion],
  ['frost',704,8,t=>{plasma(t,aqua,"frost");splinters(t,aqua,115,465);flare(t,aqua)}],
  ['shock',512,8,t=>{plasma(t,violet,"shock");curl(t,violet,8);flare(t,violet)}],
  ['jade',576,8,t=>{plasma(t,mint,"jade");curl(t,mint,8);flare(t,mint)}],
  ['tide',832,12,t=>vortex(t,aqua,false)],
  ['drain',608,12,t=>vortex(t,violet,true)],
  ['sweep',640,8,t=>{crescent(t,mint,391,0,4.6,43);splinters(t,aqua,57,437)}],
  ['arc',704,18,arc],
  ['leaves',544,18,t=>foliage(t,['#235313','#6bc024','#c6fb45','#fffccb'],false)],
  ['petals',640,18,t=>foliage(t,rose,true)],
  ['blaze',512,20,embers],
  ['palm',512,8,palm],
  ['lotus',640,12,lotus],
  ['fault',640,8,fault],
  ['ridge',512,36,t=>{
    c.scale(1024/240,1024/240);c.translate(0,54);
    drawRidgeFrame(c,t);
    c.translate(0,-77);c.scale(.216,.216);
    splinters(t,aqua,65,414);
  }]
];
for(const [key,size,count,draw] of shared){
  if(process.argv.length>2&&!process.argv.includes(key))continue;
  const cols=sheetColumns(key,count);
  const sheet=createCanvas(size*cols,size*Math.ceil(count/cols));c=sheet.getContext('2d');
  for(let i=0;i<count;i++){
    seed=341;
    c.save();c.translate(size*(i%cols+.5),size*(Math.floor(i/cols)+.5));
    c.scale(size/1024,size/1024);c.beginPath();c.rect(-510,-510,1020,1020);c.clip();
    draw(key==='ridge'?i/35:(i+.36)/count);
    c.restore();
  }
  const data=sheet.toBuffer('image/webp',94);
  writeFileSync(new URL('../art/hd-'+key+'.webp',import.meta.url),data);
  console.log(key,data.length);
}
