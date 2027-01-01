import {pins} from './hairpins.js';
import {noTrim} from './attire.js';

// The four columns use slightly different ink bounds. Insets also keep mipmaps
// from sampling neighbouring parts on a small phone.
const pieces=[
  [[27,59,261,156],[330,41,283,177],[648,34,268,188],[952,20,298,203]],
  [[5,251,305,294],[318,251,300,294],[624,248,305,298],[935,248,311,299]],
  [[104,551,103,318],[392,551,156,319],[629,552,303,309],[1010,548,172,327]],
  [[4,877,305,337],[314,876,312,337],[631,874,305,325],[938,877,310,326]]
];
const {sin,cos,PI}=Math;
function piece(c,pic,path,row,x,y,w,angle=0,anchor=.5,opacity=1){
  const [sx,sy,sw,sh]=pieces[row][path],h=w*sh/sw;
  c.save();c.translate(x,y);if(angle)c.rotate(angle);
  c.globalAlpha*=opacity;
  c.drawImage(pic,sx,sy,sw,sh,-w/2,-h*anchor,w,h);
  c.restore();
}

// Per-fist anchors in the original pose rectangle. Entries are in profile,
// front, rear quarter, rear, front quarter order for each punch.
export const punches={
  30:[55,66,67,66],40:[47,64,66,64],50:[71,58],60:[71,56],110:[49,68,67,68],
  31:[86,64,41,72],41:[44,63,66,71],51:[85,54,35,71],61:[79,52,39,71],111:[73,69,43,71],
  74:[49,65,64,65],84:[44,62,60,62],94:[70,58],124:[49,65,64,65],
  75:[47,71,38,65],85:[28,68,82,65],95:[59,69,45,67],105:[32,63,74,64],125:[35,66,27,64],
  76:[83,46,45,72],86:[72,50,38,72],96:[80,37,39,70],106:[79,36,38,69],126:[78,48,39,72],
  77:[59,90,29,49],87:[51,90,77,42],97:[71,91,30,48],107:[73,91,29,49],127:[54,91,25,51]
};

// Palette shader for cloth and silk ties. Keep skin, gold trim and lighting
// untouched. Cache individual cels, never a second 2k sheet for every realm.
const dyes=new Map();
let area=0;
function silk(look,id,pic,sx,sy,sw,sh){
  const {path,rank}=look,high=rank>=4,early=rank===0;
  if(early&&(path===1||path===2))return;
  const key=path*750+(high?500:early?250:0)+id;
  if(dyes.has(key)){
    const found=dyes.get(key);
    dyes.delete(key);dyes.set(key,found);return found;
  }
  const el=document.createElement('canvas');el.width=sw;el.height=sh;
  const ctx=el.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(pic,sx,sy,sw,sh,0,0,sw,sh);
  const pixels=ctx.getImageData(0,0,sw,sh),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const r=d[i],g=d[i+1],b=d[i+2];
    if(path===1){
      if(b-r>32&&b>g){
        d[i]=r*.78;d[i+1]=high?g*1.22:g*.93+b*.26;d[i+2]=high?b*1.11:b*.94;
      }
    }else if(r>g*1.69&&r-b>20&&b>g*.67&&r>79){
      // Saturated red silk, excluding the warmer gold cuff/cheek colours.
      if(path===2&&high){d[i]=r*1.21;d[i+1]=g*.72+r*.28;d[i+2]=b*.49}
      else if(path===2&&!early){d[i]=r*1.14;d[i+1]=g*1.5;d[i+2]=b*.58}
      else if(path===3){d[i]=r*(high?.93:early?.45:.74);d[i+1]=g*.83;d[i+2]=r*1.18}
      else if(path===0){d[i]=g*.88;d[i+1]=r*.94;d[i+2]=r*(high?.92:.61)}
    }else if(path===3||path===0){
      if(b>r+9&&g>r+9&&r>14){
        d[i]=path===3?b*.82:r*.75;d[i+1]=path===3?g*.61:g;d[i+2]=path===3?b*1.25:g*.73;
      }else if(path===3&&r<108&&r>=g&&r-g<32&&r-b<26){
        d[i]=r*.92;d[i+1]=g*.89;d[i+2]=b*1.51;
      }
    }
  }
  ctx.putImageData(pixels,0,0);
  dyes.set(key,el);area+=sw*sh;
  while(area>4_000_000){
    const k=dyes.keys().next().value,old=dyes.get(k);
    area-=old.width*old.height;dyes.delete(k);
  }
  return el;
}

function cape(c,atlas,path,rank,t,step,view,moving,x,y,k){
  c.save();c.translate(x,y);
  const side=view!==2&&view!==6;
  if(side&&atlas.mantles){
    const phase=(moving?step*4:0)+t*(moving?1.7:2.85),frame=Math.floor(phase)%4,u=phase%1;
    const length=(rank===2?34:rank===3?44:rank===4?46:49)*k;
    const scale=length/288;
    c.rotate((moving?.04:-.16)+.074*sin(t*5));
    c.scale(scale,scale);
    const py=[67,72,58,56][path],px=[318,320,323,330];
    const paint=(n,alpha)=>{
      const a=c.globalAlpha;c.globalAlpha*=alpha;
      c.drawImage(atlas.mantles,n*384,path*256,384,256,-px[n],-py,384,256);
      c.globalAlpha=a;
    };
    const blend=Math.max(0,(u-.62)/.38);
    paint(frame,Math.min(1,2*(1-blend)));
    if(blend)paint((frame+1)%4,Math.min(1,2*blend));
  }else{
    const width=(rank===2?31:rank===3?37:40)*k;
    c.rotate(.08*sin(t*4)+.12*sin(step*PI*2));
    piece(c,atlas.vestments,path,1,0,0,width,0,.08);
  }
  c.restore();
}

export function wisp(c,flames,path,t,x,y,w,radians,alpha){
  if(!flames)return;
  const phase=t*13%6,frame=Math.floor(phase);
  c.save();c.translate(x,y);c.rotate(radians);
  const opacity=c.globalAlpha*alpha;
  for(let i=0;i<2;i++){
    c.globalAlpha=opacity*(i?phase-frame:1-phase+frame);
    c.drawImage(flames,(frame+i)%6*256+3,path*256+3,250,250,-w*.5,-w*.86,w,w);
  }
  c.restore();
}

function regalia(c,atlas,look,t,moving,m,x,y,k,view){
  const pic=atlas.vestments,flames=atlas['silk-flame'];
  const {rank,path,ink}=look;
  if(rank>=5){
    const angle=path===3?.11*sin(t*1.7):t*(path===2?1.26:.35);
    const scale=rank===6?94:79;
    piece(c,pic,path,3,x,y-7*k,k*(scale+sin(t*2)*1.6),angle,.5,rank===6?.78:.59);
  }
  const flash=m?.frame===5||m?.sheet==='pose'&&[1,3,13].includes(m.frame);
  const sign=flash?1:0;
  if(path===1||path===0&&rank>=3){
    const count=rank>=4&&rank!==5?4:rank>=3?2:1;
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,band=i>>1;
      const a=side*(.32+band*.48+.11*sin(t*3+band)+.14*sign);
      const bx=count===1?-31:side*(27+band*5+sign*3),by=band*13-12+3*sin(t*3.7+i*.74);
      piece(c,pic,path,2,x+bx*k,y+by*k,(path?20:12)*k,a,.56,.95);
    }
  }else if(path===3){
    const count=rank>=4?4:rank>=3?3:2;
    for(let j=0;j<count;j++){
      const a=t*2+Math.PI*2*j/count,s=sin(a);
      const r=33+(rank>=4?6:0)+2*sign;
      piece(c,pic,3,2,x+k*r*cos(a),y+(12*s+4*cos(2*a)-3)*k,(11+s*2)*k,.43*cos(a)+.15,.5,.96);
    }
  }
  if(rank<3)return;
  for(const i of [-1,1]){
    if(path===2||rank>=4){
      const size=k*((path===2?34:24)+4*(rank-3)+sign*7);
      wisp(c,flames,path,t+i*.09+1,x+i*(23+2*sign)*k,y+21*k,size,i*(.3+.1*cos(5*t)),path===2?1:.8);
    }
    if(rank===6)wisp(c,flames,path,t+1+i*.18,x+i*5*k,y+36*k,k*36,i*1.37,.89);
  }
  // Short light motes follow the gait and stay outside the face.
  c.save();
  const opacity=c.globalAlpha;
  for(let i=0;i<(rank<5?5:10);i++){
    const f=(i*.618+t*(.52+.06*(i%3)))%1;
    const dx=cos(i*14.7+t*.93)*(29+10*f)-(moving&&view!==2&&view!==6?f*22:0);
    const r=(.4+1.5*sin(f*PI))*k;
    c.globalAlpha=opacity*sin(f*PI);
    c.fillStyle=i%2?'#fff9d6':ink;
    c.beginPath();c.ellipse(x+dx*k,y+(27-72*f)*k,r*.7,r*1.9,.3,0,PI*2);c.fill();
  }
  c.restore();
}

// Called inside the same flipped/tilted pose transform as the source cel.
// Back layers are anchored to the shoulders, ornaments to the hair tie.
export function dressCel(c,atlas,look,t,step,moving,m,dir,size,portrait=false){
  const pic=atlas.vestments;
  if(!pic||noTrim(look))return null;
  const {path,rank,skin}=look,ref=pins[skin],k=size/69;
  const back=dir>=5;
  return (id,source,sx,sy,sw,sh,x,y,w,h)=>{
    const cx=x+w*ref[id*2]/100,cy=y+h*ref[id*2+1]/100;
    const nx=cx+(dir===0||dir===4?3:0)*k;
    const ny=Math.min(-29*k,cy+(id>=30&&id<135?29:31)*k);
    const capeX=nx+(dir===2||dir===6?0:-4*k);
    if(!portrait){
      regalia(c,atlas,look,t,moving,m,0,-33*k,k,dir);
      if(rank>=2&&!back)cape(c,atlas,path,rank,t,step,dir,moving,capeX,ny,k);
    }
    const material=silk(look,id,source,sx,sy,sw,sh);
    if(!portrait&&rank>=3&&moving&&!m){
      const a=c.globalAlpha;
      for(let n=2;n>=1;n--){
        c.globalAlpha=a*(3-n)*.10;
        const dx=cos(dir*PI/4),dy=sin(dir*PI/4);
        const trailX=x-Math.abs(dx)*k*n*12,trailY=y-dy*k*n*8;
        if(material)c.drawImage(material,trailX,trailY,w,h);
        else c.drawImage(source,sx,sy,sw,sh,trailX,trailY,w,h);
      }
      c.globalAlpha=a;
    }
    if(material)c.drawImage(material,x,y,w,h);
    else c.drawImage(source,sx,sy,sw,sh,x,y,w,h);
    if(path===2&&punches[id]&&!portrait){
      const pose=punches[id],f=id%10;
      const glove=(u,v,r,a)=>piece(c,pic,path,2,x+u*w/100,y+v*h/100,r*k,a,.5);
      if(pose[2])glove(pose[2],pose[3],f===5?9:11,.28);
      glove(pose[0],pose[1],f===1||f===7?16:f===5?10:12,f===7?-.04:f===6?.42:-.21);
    }
    if(rank>=2&&back&&!portrait)cape(c,atlas,path,rank,t,step,dir,moving,capeX,ny,k*.83);
    if(rank>=1){
      const width=[0,25,25,26,28,28,29][rank]*k;
      piece(c,pic,path,0,cx,cy+2*k,width,(dir===0||dir===4?.12:0),.84);
    }
  };
}
