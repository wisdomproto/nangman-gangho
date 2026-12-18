import {burstArt,frames} from './impact-art.js';

// Only outgoing floating text uses this scale. Totals are added in combat units.
export const damageScale=1000;
const grouped=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
export function damageText(raw,roll=0){
  const n=raw*damageScale;
  if(n<1e7){
    // Vary only the three trailing digits, capped at 4% for tiny hits.
    // A hit keeps its roll for every frame, even if the font reloads.
    const tail=Math.ceil(roll*Math.min(damageScale-1,n*.04));
    return grouped.format(n+tail);
  }
  // Keep a long late-game hit legible on a phone. Truncate at the unit
  // boundary so the last hit before 1억 never reads 10,000만.
  let divisor=1e4,i=0;
  const units='만억조경해';
  while(n>=divisor*1e4&&i<units.length-1){divisor*=1e4;i++}
  const precision=n<divisor*10?100:n<divisor*100?10:1;
  // The thousands disappear in compact notation. Vary the last visible
  // digit instead, within 1% of the hit and below the next unit.
  const digits=Math.floor(n/(divisor/precision));
  const spread=Math.min(9,Math.floor(digits*.01),10000*precision-1-digits);
  return grouped.format((digits+Math.round(roll*spread))/precision)+units[i];
}

const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-unit(t))**3;
const colors={
  normal:['#ffffff','#fffdf2','#fff4d6','#ffd9aa','#34202b'],
  crit:  ['#fffffd','#fffba4','#ffda28','#ff9310','#522132'],
  shock: ['#ffffff','#caffff','#53efff','#32afff','#192049'],
  burn:  ['#fffad0','#ffcc62','#ff8e35','#ff5636','#551728'],
  finish:['#fffce5','#ffeb79','#ffac28','#ff5124','#530f23'],
  boss:  ['#ffffff','#ffffad','#ffe736','#ff8210','#720825']
};
const glyphs='0123456789,.!만억조경해타';
const cell=96,em=72;
const sheets=new Map();
const runs=new WeakMap();

// Rasterize the bevel and ink edge once per tint, rather than stroking
// every digit of a crowded volley on every frame.
function digits(tint){
  if(sheets.has(tint))return sheets.get(tint);
  if(!sheets.size&&document.fonts?.status==='loading')document.fonts.ready.then(()=>sheets.clear());
  const canvas=document.createElement('canvas');
  canvas.width=glyphs.length*cell;canvas.height=cell;
  const c=canvas.getContext('2d'),[lit,top,mid,foot,ink]=colors[tint];
  const bevel=c.createLinearGradient(0,20,0,76);
  bevel.addColorStop(0,lit);bevel.addColorStop(.43,top);
  bevel.addColorStop(.45,mid);bevel.addColorStop(1,foot);
  c.font=em+'px Jua, sans-serif';c.lineJoin='round';c.textAlign='center';
  const widths=[];
  for(let i=0;i<glyphs.length;i++){
    const ch=glyphs[i],x=(i+.5)*cell;
    widths.push(c.measureText(ch).width+3);
    c.strokeStyle='#210f20';c.lineWidth=14;c.strokeText(ch,x,77);
    c.strokeStyle=ink;c.lineWidth=13;c.strokeText(ch,x,72);
    c.strokeStyle=foot;c.lineWidth=3;c.strokeText(ch,x,73);
    c.fillStyle=bevel;c.fillText(ch,x,72);
  }
  const sheet={canvas,widths};
  sheets.set(tint,sheet);
  return sheet;
}

// Only a rolled critical earns the large lettering, including on a kill.
export function damageSize(f){
  if(!f.critical)return f.style==='burn'?18:20;
  if(f.finishAt==null)return 31;
  return f.boss?47:39;
}

function typeset(f){
  const finish=f.finishAt!=null;
  const tint=finish?(f.boss?'boss':'finish'):f.style;
  const sheet=digits(tint),prev=runs.get(f);
  if(prev?.sheet===sheet&&prev.txt===f.txt)return prev;
  const main=damageText(Number(f.txt),f.roll)+(f.critical?'!':'');
  const text=main+(f.suns>1?f.suns+'타':'');
  const chars=[];
  let width=0;
  for(let i=0;i<text.length;i++){
    const index=glyphs.indexOf(text[i]);
    const scale=i>=main.length?.64:index>12?.83:1;
    if(i===main.length)width+=13;
    const advance=sheet.widths[index]*scale;
    chars.push({index,x:width+advance/2,scale});
    width+=advance;
  }
  const run={sheet,chars,width,txt:f.txt,row:prev?.row,offset:prev?.offset};
  runs.set(f,run);
  return run;
}

function draw(c,f,run,t,x,y,size,reduced){
  const {chars,width,sheet}=run,age=t-f.recent,finish=f.finishAt!=null;
  const sparks=f.critical&&!reduced&&age<.36;
  const k=unit(age/.19),pop=reduced?0:Math.sin(Math.PI*ease(k));
  const scale=size/em*(1+pop*(f.critical?(finish?.27:.2):.05));
  c.save();
  c.globalAlpha=unit((f.at+f.duration-t)/.19)*(f.critical?1:.90);
  c.transform(scale,-scale*(f.critical?.075:.035),-scale*.14,scale,x,y);
  if(sparks){
    const phase=age/.36;
    frames(c,'impact-wisp',0,phase*5,0,0,width*1.8,190,.92*(1-phase));
    burstArt(c,'gold',-width*.46,-19,finish?175:114,phase,.98);
  }
  for(let i=0;i<chars.length;i++){
    const glyph=chars[i],s=cell*glyph.scale;
    const beat=unit((age-.009*i)/.12);
    const lift=reduced?0:(f.critical?11:5)*Math.sin(beat*Math.PI);
    c.drawImage(sheet.canvas,glyph.index*cell,0,cell,cell,
      glyph.x-width*.5-s*.5,24-(cell*.5+24)*glyph.scale-lift,s,s);
  }
  if(sparks){
    burstArt(c,'gold',width*.45,-36,finish?87:68,(age-.056)/.30,.98);
  }
  c.restore();
}

const priority=f=>(f.boss?8:0)+(f.critical?4:0)+(f.finishAt!=null?2:0)+(f.style==='burn'?0:1);
export function drawDamage(c,hits,g,{x,y,vw,vh},scale){
  const {time:t,hero,reducedMotion:reduced}=g,crowd=g.info.crowd&&!g.preview;
  const dense=hits.length>=8;
  hits.sort((a,b)=>priority(b)-priority(a));
  const placed=[];
  for(const f of hits){
    const run=typeset(f),finish=f.finishAt!=null;
    if(run.hidden)continue;
    const emSize=Math.min(damageSize(f)*scale*(crowd&&!f.boss?.88:1),vw*.42*em/run.width);
    const base=t-f.at;
    const rise=reduced?8:ease(base/.48)*33+base*15+(finish?ease((t-f.finishAt)/.35)*15:0);
    const half=(run.width+23)*emSize/em*(f.critical?(finish?.64:.60):.55);
    const h=emSize*(f.critical?1.24:1.1);
    const anchor=f.y-(crowd?8:0);
    // Route rising hits from below around the hero's face. Lock the side
    // on contact so the label won't follow the player as they run away.
    if(run.offset==null){
      const dx=f.x-hero.x,dy=anchor-hero.y;
      const side=dy>-32&&dy<72;
      const move=side?Math.max(0,half+28-Math.abs(dx)):0;
      run.offset=move*(dx<0?-1:1);
      if(dy<=-32&&dy>-(g.p.ride===4?73:100)&&Math.abs(dx)<half+22)run.row??=1;
    }
    const cx=Math.max(x+half,Math.min(x+vw-half,f.x+run.offset+(reduced?0:f.dx*ease(base/.5)*2)));
    const spacing=Math.max(35*scale,h+4),top=y+h*.82;
    let row=run.row??0,cy=Math.max(top,anchor-row*spacing-rise);
    if(cy-h/2>y+vh||anchor<y-h/2)continue;
    // Pick a lane once per impact. Never jump to another row or reappear
    // mid-flight when the player moves and nearby numbers come and go.
    // Leave gaps for the spell art instead of filling the freed space
    // with more rows of smaller numbers during a large area attack.
    const padding=run.placed?-h*.24:dense?26*scale:3;
    while(placed.some(a=>Math.abs(cx-a.x)<a.half+half+padding&&Math.abs(cy-a.y)<(a.h+h)/2+padding)){
      if(run.placed||row>=(dense?1:2)||cy===top){run.hidden=true;break}
      cy=Math.max(top,cy-spacing);row++;
    }
    if(run.hidden)continue;
    run.row=row;run.placed=true;
    placed.push({x:cx,y:cy,half,h});
    draw(c,f,run,t,cx,cy,emSize,reduced);
  }
}
