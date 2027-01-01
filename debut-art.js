import {atlas} from './actors.js';
import {sample} from './rise-art.js';

const unit=x=>Math.max(0,Math.min(1,x));
const out=x=>1-(1-unit(x))**3;
const smooth=x=>{x=unit(x);return x*x*(3-2*x)};
const ramp=(t,from,to)=>smooth((t-from)/(to-from));

// Six different paintings per atlas. The ink is two wide strokes per row,
// everything else has three 512 px cells. Register the lower crown by its
// jewel and the lid by its feet rather than the changing visible bounds.
function cel(c,key,frame,x,y,width,height=width,opacity=1){
  const pic=atlas['debut-'+key];
  if(!pic||opacity<=0)return;
  const cols=key==='ink'?2:3;
  c.save();
  c.globalAlpha*=unit(opacity);
  sample(c,Math.max(0,Math.min(5,frame)),i=>{
    const sx=(i%cols)*pic.width/cols,sy=Math.floor(i/cols)*pic.height/(6/cols);
    const sw=pic.width/cols,sh=pic.height/(6/cols);
    const pad=key==='crown'&&i>=3?21:0;
    c.drawImage(pic,sx+1,sy+1-pad,sw-2,sh-2+pad,x-width/2,y-height/2-pad*height/sh,width,height*(1+pad/sh));
  });
  c.restore();
}

// Ink faces have very different ascenders. Centre the painted bounds so
// Hangul, the five seals and the Jua fallback share one baseline visually.
function write(c,text,y,size,face,color,max,edge=3,shadow='#21101b'){
  c.font=size+'px '+face+', Jua, sans-serif';
  c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
  const m=c.measureText(text),base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  c.strokeStyle=shadow;c.lineWidth=edge;c.fillStyle=color;
  c.strokeText(text,0,base,max);c.fillText(text,0,base,max);
}
function metal(c,y,h,red=false){
  const g=c.createLinearGradient(0,y-h*.45,0,y+h*.48);
  g.addColorStop(0,'#fffdeb');g.addColorStop(.42,'#fff3ac');
  g.addColorStop(.72,red?'#ff9869':'#ffbc35');g.addColorStop(1,red?'#ff5945':'#ffe58a');
  return g;
}

export function debutArt(c,art,age,still,hero,top){
  const t=still?.46:age,combo=art.combo;
  if(!still&&hero&&t<.45){
    // Follow a dash or a leap. The space inside the arc stays clear.
    c.save();c.translate(hero.x,hero.y);
    const ring=146+out(t/.3)*65;
    cel(c,'spirit',t*13.6,0,0,ring,ring,.86*(1-ramp(t,.24,.44)));
    if(combo&&t>.055){
      c.scale(-1,1);
      cel(c,'spirit',(t-.055)*13.5,0,0,ring*1.2,ring*1.2,.6*(1-ramp(t,.22,.44)));
    }
    c.restore();
  }
  c.save();
  c.translate(0,top-(still?0:out(t/.78)*7));
  c.rotate(-.053);
  // Reserve the title area in a single short horizontal band. The
  // decorative strokes grow first, leaving the hit and numbers below it.
  const ink=t<.16?t*18.75:3+out((t-.16)/.62)*2;
  cel(c,'ink',ink,0,-12,530,255);
  if(combo){
    c.save();c.scale(-1,-1);
    cel(c,'ink',ink-.4,0,-6,546,243,.8);
    c.restore();
  }
  if(t>.045){
    const reveal=out((t-.045)/.225);
    c.save();c.beginPath();c.rect(-248,-126,510*reveal,255);c.clip();
    const seal=art.glyph;
    const y=seal?1:9;
    const font=seal?57:93;
    c.shadowColor='#250801';c.shadowBlur=8;c.shadowOffsetY=3;
    write(c,seal||art.name,y,font,seal?'Seal':'Brush',metal(c,y,seal?52:63),332,seal?2:3,'#40200a');
    c.restore();
    c.save();c.globalAlpha*=ramp(t,.11,.23);
    if(seal)write(c,art.name,47,25,'Jua','#fff1bf',270,5);
    write(c,combo?'조합 무공  ·  첫 발동':'무공 첫 발동',-49,21,'Jua',combo?'#ffe48b':'#91ffef',240,5);
    c.restore();
  }
  if(!still){
    const x=-239+502*out(t/.34);
    cel(c,'burst',0,x,0,156,132,1-ramp(t,.14,.4));
    cel(c,'burst',5,0,-7,510,205,ramp(t,.1,.32)*(1-ramp(t,.45,1)));
    if(combo&&t<.72){
      c.scale(-1,1);
      cel(c,'burst',0,-x,24,215,144,1-ramp(t,.23,.54));
    }
  }
  c.restore();
}

export function treasureArt(c,reward,age,still,icon){
  const {mythic,name,grade,extra}=reward;
  const t=still?1.35:age;
  const rise=out((t-.43)/.44),flare=ramp(t,.355,.47)*(1-ramp(t,.5,.76));
  const jewelY=69-139*rise-12*Math.sin(rise*Math.PI)+(still?0:Math.sin((t-.8)*5)*3);
  const chestY=9+108*rise-19*(1-out(t/.19));
  const lift=ramp(t,.17,.46),pulse=Math.sin(lift*Math.PI);
  const lid=t<.16?t*5:t<.48?.8+(t-.16)*10:4+ramp(t,.56,1.05);
  const w=321+11*pulse-66*rise;
  // A coil below the latch feeds a single flare, then opens into two
  // plumes behind the item. The chest silhouette stays pinned to its feet.
  if(t<.65)cel(c,'burst',0,0,58,394,335,1-ramp(t,.31,.63));
  if(t>.32){
    const wings=t<.72?2+out((t-.32)/.4):3+ramp(t,.72,1.34);
    cel(c,'burst',wings,0,jewelY+8,483,443,ramp(t,.32,.53));
    if(mythic)cel(c,'crown',Math.max(0,t-.52)*6.7,0,jewelY+3,342,338,ramp(t,.5,.69));
  }
  cel(c,'chest',lid,0,chestY,w,w,ramp(t,0,.085)*(1-rise*.10));
  if(t>.15&&t<.82){
    cel(c,'burst',1,0,36-81*rise,322,489,ramp(t,.25,.4)*(1-ramp(t,.46,.78)));
    cel(c,'burst',2,0,52-98*rise,497,448,flare);
  }
  if(!still&&t>.31){
    const a=t-.31;
    cel(c,'glints',a*4.6,0,-78-74*a+92*a*a,495,506,ramp(a,0,.08)*(1-ramp(a,.88,1.34)));
    if(mythic&&a>.48){
      c.save();c.scale(-1,1);
      cel(c,'glints',(a-.48)*4,0,-67+118*(a-1)**2,440,457,ramp(a,.48,.69)*(1-ramp(a,1.36,1.96)));
      c.restore();
    }
  }
  const iconIn=ramp(t,.48,.66);
  icon.style.opacity=iconIn;
  icon.style.transform='translateY('+jewelY+'px) scale('+(.34+.66*rise+.1*Math.sin(rise*Math.PI))+') translate(-50%, -50%)';
  if(t<.42)return;
  c.globalAlpha*=ramp(t,.45,.71);
  cel(c,'burst',5,0,-24,492,505);
  const y=-269-12*rise;
  write(c,grade+' 장비 획득',y,65,'Brush',metal(c,y,45,mythic),369,6,'#44150e');
  write(c,name,267,43,'Jua','#fff4cc',395,7,'#3c1916');
  if(extra)write(c,extra,310,23,'Jua','#ffde8d',430,4);
  if(!still){
    cel(c,'burst',0,-167,y,112,112,.84);
    cel(c,'burst',0,167,y,112,112,.84);
    cel(c,'burst',5,10,-28+87*(t-.55),501,493,.5+.27*Math.cos(t*8));
  }
}
