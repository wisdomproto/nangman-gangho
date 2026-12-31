import {hd} from './hd-effects.js';
import {burstArt} from './impact-art.js';

const clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**3;
const {sin,cos,PI}=Math;
const strips={},N=18,baseCell=192;
const largeCells=new Set(['pressure','talon','nightEdge','sunEdge','spiritBlade']);

// Paint the two edges independently so that the crest rolls forward and
// the tail frays. Bake once, never trace curves in a crowded battle.
function stroke(c,path,width,color,opacity){
  c.globalAlpha=clamp(opacity);c.fillStyle=color;c.beginPath();
  for(const side of [1,-1])for(let i=0;i<=32;i++){
    const t=side===1?i/32:1-i/32;
    const [x,y]=path(t,side*width*sin(PI*t)**.83);
    c.lineTo(x,y);
  }
  c.fill();
}
const inks=[
  ['#04669b','#00dfbc','#acfdfc'],['#147444','#82ef39','#fff488'],
  ['#541597','#b839ff','#ffd4ff'],['#b7094e','#ff356b','#ffc4cc'],
  ['#954106','#ffb421','#fff39c'],['#741122','#ff4215','#ffcf58'],
  ['#2942aa','#299eff','#c0feff']
];
function brush(c,path,w,id,u){
  const [rim,body,light]=inks[id];
  const fade=clamp((1-u)*2);
  stroke(c,path,w*1.3,rim,.65*fade);
  stroke(c,path,w,body,.96*fade);
  for(let i=0;i<12;i++){
    const start=.22*(1+sin(i*23+u*3)),end=.86+.14*cos(i*14+u*4);
    stroke(c,(t,r)=>path(start+(end-start)*t,r+w*(1.28*sin(5*i)+.16*cos(14*t+i+8*u))),
      w*(.045+.085*(i%3)),i%2?light:body,.79*fade);
  }
  stroke(c,path,w*.56,light,fade);
  stroke(c,path,w*.29,'white',fade);
}
function debris(c,u,id){
  for(let i=0;i<19;i++){
    const q=clamp((u-.011*i)*1.28);
    if(!q||q===1)continue;
    const a=i*2.4+.66*q,dist=(47+29*sin(i*24))*out(q);
    c.save();c.translate(cos(a)*dist,sin(a)*dist*.84+25*q*q-16*q);
    c.rotate(a+q*(i%2?4:-3));
    c.scale(.62+.42*sin(i*32),.18+.82*Math.abs(sin(9*q+i)));
    c.globalAlpha=clamp((1-q)*3);
    c.fillStyle=inks[id][0];c.beginPath();c.moveTo(-10,0);
    c.bezierCurveTo(-1,-8,7,-5,11,0);c.bezierCurveTo(2,7,-4,6,-10,0);c.fill();
    c.fillStyle=i%3?inks[id][1]:'#ffd650';c.beginPath();c.moveTo(-9,0);
    c.quadraticCurveTo(0,-9,11,0);c.quadraticCurveTo(-2,2,-9,0);c.fill();
    c.fillStyle='#ffffd6';c.fillRect(-6,-.6,12,1.2);
    c.restore();
  }
}
function swordLine(c,u,id){
  const lead=out(.32+u*3.6),tail=clamp((u-.39)*1.6)**2;
  const line=(t,r)=>{
    const v=tail+(lead-tail)*t;
    return [170*v-85,r+7*sin(PI*v)*(1-u*2)];
  };
  brush(c,line,8,id,u*.88);
  // Run the specular edge down opposite sides of the paired swords.
  const pos=lead*.89,sign=id===4?1:-1;
  for(let i=0;i<9;i++){
    const a=sign*(.2+i*.33),r=(9+sin(i*37)*6)*sin(u*PI);
    stroke(c,(t,s)=>[pos*170-85+cos(a)*r*t,sign*4+s+sin(a)*r*t],1.3,inks[id][2],1-u);
  }
  stroke(c,(t,r)=>[155*t-79,r+sign*(3+16*sin(PI*t)*sin(PI*u))],1.5,inks[id][2],.84*(1-u));
  for(let i=0;i<11;i++){
    const x=(i*.618%1)*142-71,side=i%2?1:-1;
    const y=side*(8+37*u*(1+sin(i)));
    stroke(c,(t,r)=>[x+t*17,y+r+t*side*8],1.7,inks[id][2],1-u);
  }
}
const paint={
  arc(c,u){
    const head=.08+1.26*out(u*2.6),tail=-1.34+2.52*u**1.6;
    const edge=(t,r)=>{
      const a=tail+(head-tail)*t,d=56+18*out(u*2)+r;
      return [d*cos(a)-31,d*sin(a)];
    };
    brush(c,edge,13*(1-u*u),0,u);
    for(let i=0;i<8;i++){
      const a=tail+(head-tail)*i/8;
      stroke(c,(t,r)=>[(32+t*44)*cos(a)-31,(32+t*44)*sin(a)+r],1,'#edffff',1-u);
    }
  },
  needle(c,u){
    // Folded steel point, a moving specular highlight and two silk tails.
    for(const side of [-1,1]){
      const silk=(t,r)=>[-8-80*t,r+side*t*(11+9*sin(t*7-u*12))];
      stroke(c,silk,4,'#a21255',1);
      stroke(c,silk,2,'#ffa2e4',1);
    }
    const point=(t,r)=>[-16+109*t,r*(1.5-t)];
    stroke(c,point,6,'#3d1246',1);
    stroke(c,point,4,'#bedfff',1);
    stroke(c,(t,r)=>[109*t-16,r-1],2,'#fff',1);
    const shine=37+32*sin(u*8);
    stroke(c,(t,r)=>[shine+r,34*(t-.5)],2.6,'#fffde9',1);
  },
  windSword(c,u){paint.spiritBlade(c,u,true)},
  spiritBlade(c,u,gilded=false){
    // Bevel, brass guard, rippling silk and an advancing glint. The nose
    // stays registered while the two loose cords respond to the flight.
    const phase=2*PI*u;
    function metal(color,points){
      c.fillStyle=color;c.globalAlpha=1;c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fill();
    }
    for(const side of [-1,1]){
      const silk=(t,r)=>[-46-t*46,r+side*(6+t*10)+sin(t*5+phase)*t*15];
      stroke(c,silk,5,gilded?'#8d071d':'#134e96',.9);
      stroke(c,silk,3,gilded?'#ff5725':'#29e7fc',1);
    }
    metal(gilded?'#482216':'#102445',[[-57,-5],[-16,-8],[66,-7],[94,0],[66,7],[-16,8],[-57,5]]);
    metal('#fafdff',[[-18,-6],[66,-5],[91,0],[-18,6]]);
    metal(gilded?'#ff9a00':'#29bfff',[[-18,0],[87,0],[66,5],[-18,6]]);
    metal('#ffe591',[[-51,-4],[-14,-4],[-14,4],[-51,4]]);
    for(let i=0;i<4;i++)metal('#5d3341',[[-49+7*i,-4],[-45+7*i,-4],[-42+7*i,4],[-46+7*i,4]]);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      metal('#732f0b',[[-24,0],[-26,-13],[-11,-23],[-15,-11],[-4,-4],[-7,0]]);
      metal('#ffcb44',[[-22,0],[-24,-12],[-14,-19],[-18,-11],[-8,-4],[-10,0]]);
      metal('#fff7bc',[[-23,-9],[-20,-11],[-8,-4],[-11,-3]]);
      c.restore();
    }
    if(gilded){
      metal('#da5904',[[-22,-2],[51,0],[-22,2]]);
      metal('#592818',[[-29,0],[-18,-10],[-6,0],[-18,10]]);
      metal('#ffb416',[[-25,0],[-18,-7],[-10,0],[-18,7]]);
      metal('#fb3312',[[-21,0],[-18,-4],[-14,0],[-18,4]]);
    }
    const x=-12+84*u;
    stroke(c,(t,r)=>[x+r,42*(t-.5)],2.3,'white',sin(PI*u));
  },
  slip(c,u){
    for(const sign of [-1,1]){
      const wind=(t,r)=>{
        const v=u*u+(out(u*2.1)-u*u)*t;
        return [168*v-84,sign*24*sin(6*v-5*u)*sin(PI*v)+r];
      };
      brush(c,wind,6,0,u);
    }
  },
  sunEdge(c,u){swordLine(c,u,4)},
  nightEdge(c,u){swordLine(c,u,6)},
  moon(c,u){
    // The inner blade splits into ripples and rejoins the outer edge.
    for(const s of [-1,1]){
      const curve=(t,r)=>{
        const a=(t-.5)*2.65,d=70+r+s*7*sin(PI*t)*sin(PI*u*2);
        return [d*cos(a)-48,d*sin(a)];
      };
      brush(c,curve,s>0?6:3,s>0?6:0,.12);
    }
  },
  pressure(c,u){
    for(const s of [-1,1]){
      const front=(t,r)=>[12+r-57*t*t+8*sin(8*t-9*u),s*(76*t+4)];
      brush(c,front,7,4,u*.65);
      for(let i=0;i<6;i++){
        const y=15+10*i,x=35-y*y/110;
        stroke(c,(t,r)=>[x-76*t,y*s+r+4*sin(8*t+18*u+i)],2,'#fff8ba',.62);
      }
    }
  },
  talon(c,u){
    for(const j of [-1,0,1]){
      const v=clamp((u+.02-j*.045)*1.1);
      const rake=(t,r)=>{
        const x=v*v*.85+(out(.26+v*2.65)-v*v*.85)*t;
        return [158*x-79,r+33*(x*x-.4)+j*(12+15*x)];
      };
      brush(c,rake,7.3-3*v,5,v);
      for(let i=0;i<12;i++){
        const x=out(v*1.8)*.93-.23*(i%4),[px,py]=rake(x,0);
        const z=sin(i*14)*12*(1-v);
        stroke(c,(t,r)=>[px-21*t,py+z*(t+.38)+r],1.4,i%2?'#fffed1':'#ff5f19',clamp(1.3-1.44*v));
      }
    }
  },
  gust(c,u){
    for(const sign of [-1,1]){
      brush(c,(t,r)=>[151*t-78,sign*(7+18*sin(PI*t))*sin(6*t-8*u)+r],7,1,u);
    }
  },
  hook(c,u){
    brush(c,(t,r)=>[145*t-71,r+(32*sin(PI*t)-8)*(1-u*1.7)],9,2,u);
  },
  cut(c,u){
    const h=out(.29+u*2.7);
    brush(c,(t,r)=>[166*(u*.82+(h-u*.82)*t)-83,r+19*sin(PI*t)-11],10*(1-u*.6),3,u);
  },
  leaves:(c,u)=>debris(c,u,1),
  petals:(c,u)=>debris(c,u,3)
};
export function prepareOpening(){
  for(const [key,draw] of Object.entries(paint)){
    if(strips[key])continue;
    const el=document.createElement('canvas');
    const cell=largeCells.has(key)?320:baseCell;
    el.width=cell*6;el.height=cell*3;
    const c=el.getContext('2d');
    for(let i=0;i<N;i++){
      c.save();c.translate(cell*(i%6+.5),cell*(Math.floor(i/6)+.5));
      c.scale(cell/baseCell,cell/baseCell);draw(c,i/(N-1));c.restore();
    }
    strips[key]=el;
  }
}
export function trail(c,key,u,x,y,w,h,alpha=1){
  if(!strips[key]||u<0||u>=1)return;
  if((key==='arc'||key==='leaves'||key==='petals')&&hd(c,key,u*(N-1)/N,x,y,w,h,alpha))return;
  const cell=strips[key].width/6,t=u*(N-1),a=c.globalAlpha;
  for(let i=Math.floor(t);i<=Math.ceil(t);i++){
    c.globalAlpha=a*alpha*(1-Math.abs(t-i));
    c.drawImage(strips[key],i%6*cell,Math.floor(i/6)*cell,cell,cell,x-w/2,y-h/2,w,h);
  }
  c.globalAlpha=a;
}
export function openingFx(c,f,u,reduced){
  c.translate(0,-29);
  if(f.type==='plum'&&!reduced&&u<.48){
    c.save();c.rotate(f.from);c.scale(1,f.sequence%2?-1:1);
    const span=Math.max(1,f.length-23);
    trail(c,'cut',u/.48,-span*.5,0,span*1.24,118,.81);
    c.restore();
  }
  c.rotate(f.dir);
  if(f.type==='sweep'){
    const w=f.size*2.42;
    trail(c,'arc',u,w*31/192,0,w,w*.83);
    if(!reduced)trail(c,'arc',(u-.13)*1.16,w*.13,0,w*.76,w*.64,.55);
  }else if(f.type==='palm'){
    const x=f.length*u;
    if(x<1)return;
    const start=Math.min(x,22);
    trail(c,'gust',u*.69,(x+start)*.5,0,(x-start)*1.28,178);
    burstArt(c,'jade',x,0,86,.08+.37*u);
  }else{
    const w=f.size;
    c.rotate(.66);
    trail(c,'cut',u,0,0,w*1.19,w);
    if(f.sequence===4){
      c.rotate(-.66);
      c.translate(-w*.33,0);
      burstArt(c,'plum',0,0,w*1.27,u);
      if(!reduced)trail(c,'petals',u,0,0,w*2,w*2);
    }
  }
}
