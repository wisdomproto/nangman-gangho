// In firing order, from the first edge of the fan to the last.
export const swordColors=['#ff1645','#ff6408','#ffdc00','#00e485','#008dff','#9834ff'];
const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const k=unit(x);return k*k*(3-2*k)};
const head=6,hit=12,lotus=18;

// Bake the four painted frames of the shaft, blade and impact into six
// palettes once. The final row holds the full-colour blossom at the hand.
export function preparePrism(src){
  return {...bakePrism(src,false),rays:bakePrism(src,true)};
}
// Preserve native width for the shafts. Keep heads, hits and the blossom compact.
function bakePrism(src,rays){
  const tile=144,count=4,rows=rays?head:lotus+1-head;
  const cellWidth=rays?Math.floor(src.width/count):tile,w=cellWidth*count;
  const sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=tile*rows;
  const c=sheet.getContext('2d');
  c.imageSmoothingQuality='high';
  c.drawImage(src,0,0,w,4*tile);
  const raw=c.getImageData(0,0,w,4*tile).data;
  const pixels=c.createImageData(w,sheet.height),out=pixels.data;
  const band=tile*w*4;
  const rgb=swordColors.map(hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)));
  for(let x=0;x<w;x++){
    const u=(x%cellWidth+.5)/cellWidth;
    // Keep the six colours separate as they leave the same fingertip.
    const waist=.14+.86*smooth(u/.49);
    for(let y=0;y<tile;y++){
      const v=(y+.5)/tile,p=(y*w+x)*4;
      const edge=unit(19*Math.min(u,1-u,v,1-v));
      for(let layer=rays?0:1;layer<(rays?1:3);layer++){
        const z=layer?v-.5:(v-.5)/waist;
        if(Math.abs(z)>=.48)continue;
        const sy=layer?y:Math.floor((.51+z)*tile);
        const q=raw[layer*band+(sy*w+x)*4]/255;
        const halo=layer?0:Math.exp(-z*z*68);
        if(q<.046&&halo<.018)continue;
        const shine=unit((q-.65)/.34);
        const value=.68+.32*unit(q*2+halo*.8);
        const alpha=255*unit(Math.max(1.28*halo,(q-.036)*1.78))*(layer?edge:1);
        for(let j=0;j<6;j++){
          const dst=(6*layer+j-(rays?0:head))*band+p;
          for(let k=0;k<3;k++)out[dst+k]=value*rgb[j][k]*(1-shine)+255*shine;
          out[dst+3]=alpha;
        }
      }
      if(rays)continue;
      const from=3*band+p,to=(lotus-head)*band+p;
      const light=Math.max(raw[from],raw[from+1],raw[from+2]);
      if(light>10){
        for(let k=0;k<3;k++)out[to+k]=raw[from+k]*255/light;
        out[to+3]=Math.min(255,(light-8)*1.67)*edge;
      }
    }
  }
  c.putImageData(pixels,0,0);
  return {sheet,rows,count};
}

// Continue the fully opened part of the ray with mirrored seams. Its
// tapered start stays at the fingertip even across the longest diagonals.
export function paintShaft(c,src,sx,sy,sw,sh,x,y,width,height){
  const span=254;
  c.drawImage(src,sx,sy,sw,sh,x,y,span,height);
  const tail=span*.5;
  c.save();c.translate(x+span,y);c.scale(-1,1);
  for(let offset=span;offset<width;offset+=tail){
    const len=Math.min(tail,width-offset),sample=sw*len/span;
    const reverse=(offset-span)%(2*tail)===0;
    const start=reverse?sx+sw-sample:sx+sw*.5;
    c.drawImage(src,start,sy,sample,sh,reverse?-len:0,0,len,height);
    c.translate(reverse?-tail:tail,0);c.scale(-1,1);
  }
  c.restore();
}

export function drawPrism(c,f,age,decal,reduced){
  const i=f.index,k=age/f.duration,length=f.front*f.view.scale;
  const fade=1-smooth((k-.72)/.28);
  const reach=unit(f.front/f.ray.length);
  const drive=Math.sin(Math.PI*reach);
  const frame=1.5-1.49*Math.cos(age*27+i*.91);
  const thick=(reduced?96:113+drive*24+6*Math.cos(age*31+i))*(.35+.65*fade);
  const point=Math.min(121,length*1.04)*(.82+.18*fade);
  // Align the leading crystal with the live hit front. The body behind it
  // opens up to full width after the first part of the fan.
  const body=length-point*.33;
  decal(c,0,0,body,thick,'prism',4,i,frame,fade,0);
  decal(c,length,0,point,Math.min(thick*.99,point),'prism',4,head+i,.4+reach*2.56,fade,.924);
  if(reduced)return;
  // A second crest chases the point, then breaks into fragments.
  const crest=unit((age-.082)/.265);
  if(crest>0&&crest<1){
    const x=length*crest;
    decal(c,x,0,128,66,'prism',4,head+i,frame,Math.sin(crest*Math.PI)*.85,.74);
  }
  if(reach===1){
    const drift=unit((age-f.ray.length/f.speed)/.23);
    decal(c,length-5,0,65,65,'prism',4,hit+i,drift*3,1-drift);
  }
}

export function prismCharge(c,tip,k,after,decal,reduced){
  const charge=smooth((k-.47)/.53);
  if(!charge||after>.51)return;
  const opening=smooth(after/.094),release=smooth((after-.23)/.28);
  const size=(36+38*charge+22*opening)*(reduced?.75:1);
  c.translate(tip.x,tip.y);
  if(!reduced)c.rotate(-.85*(1-charge)+.5*opening+.42*release);
  decal(c,0,0,size,size,'prism',4,lotus,charge+opening+release,charge*(1-release));
}

export function prismHit(c,f,u,decal,reduced){
  const size=f.size*(reduced?1.07:1.46)*(.73+.35*smooth(u*3));
  c.translate(0,-f.lift);c.rotate(f.dir+f.index*1.17);
  const frame=u<.18?u/.18:1+2*(u-.18)/.82;
  decal(c,0,0,size,size,'prism',4,hit+f.index,frame,1-smooth((u-.59)/.41));
}
