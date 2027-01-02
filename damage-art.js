import {limits} from './field-performance.js';
import {burstArt,frames} from './impact-art.js';

// Only outgoing floating text uses this scale. Totals are added in combat units.
export const damageScale=1000;
const grouped=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
export function damageText(raw,roll=0){
  const scaled=raw*damageScale;
  const n=scaled+Math.ceil(roll*Math.min(damageScale-1,scaled*.04));
  if(n<1e7)return grouped.format(n);
  // Keep the two leading Korean groups. Never round up into the next unit.
  const units=['','만','억','조','경','해'];
  let divisor=10000,i=1;
  while(n>=divisor*10000&&i<units.length-1){divisor*=10000;i++}
  // For 억 and above, vary the last displayed digit using the same hit roll.
  // Never carry into the next group or change the actual damage.
  const lower=Math.floor(n%divisor/(divisor/10000));
  const low=i>1?lower+Math.round(roll*Math.min(9,9999-lower)):lower;
  return Math.floor(n/divisor)+units[i]+(low?' '+low+units[i-1]:'');
}

const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-unit(t))**3;
const colors={
  normal:['#ffffff','#ffffff','#fcfdff','#e2e8f4','#110e18'],
  crit:  ['#ff5215','#ff8020','#ffb409','#ffe54a','#180b12'],
  burn:  ['#fffceb','#ffe6c7','#ffc8a3','#ff9465','#291426']
};

// Small emblems are baked into the same atlas as the numerals.
function emblem(c,ch,x){
  const hot=ch==='火',cold=ch==='氷';
  const path=new Path2D(hot?
    'M37 5C57 19 47 32 63 39L69 24C94 62 68 82 48 82C24 82 6 56 27 33L32 46Q45 31 37 5':
    cold?'M48 6L79 41L48 83L17 41Z':'M45 7H78L54 37H76L23 86L39 51H19Z');
  c.save();c.translate(x-48,0);
  c.strokeStyle='#180e1d';c.lineWidth=9;c.stroke(path);
  c.fillStyle=hot?'#ff4b20':cold?'#19bcff':'#ffca19';c.fill(path);
  c.fillStyle=hot?'#ffdf57':'#fff';
  c.fill(new Path2D(hot?'M47 39Q80 74 48 77Q26 71 47 39':cold?'M48 13L45 46L24 40Z M49 72L54 45L72 42Z':'M48 12H67L32 44Z'));
  c.restore();
}
const glyphs='0123456789,.!만억조경해타火氷雷';
const cell=96,em=72;
const sheets=new Map();
const runs=new WeakMap();

// Rasterize the bevel and ink edge once per tint, rather than stroking
// every digit of a crowded volley on every frame.
export function prepareDigits(){
  if(!document.fonts?.size||!document.fonts.check('72px Jua'))return;
  for(const key of Object.keys(colors)){
    const {canvas}=digits(key);
    canvas.getContext('2d').getImageData(0,0,1,1);
  }
}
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
    if('火氷雷'.includes(ch)){widths.push(84);if(typeof Path2D!=='undefined')emblem(c,ch,x);continue}
    widths.push(c.measureText(ch).width+3);
    c.strokeStyle='#210f20';c.lineWidth=14;c.strokeText(ch,x,77);
    c.strokeStyle=ink;c.lineWidth=15;c.strokeText(ch,x,72);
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
  const tint=f.critical?'crit':f.style==='burn'?'burn':'normal';
  const sheet=digits(tint),prev=runs.get(f);
  if(prev?.sheet===sheet&&prev.txt===f.txt&&prev.mark===f.mark&&
     prev.recent===f.recent&&prev.finishAt===f.finishAt)return prev;
  const main=(f.mark||'')+damageText(Number(f.txt),f.roll);
  const text=main+(f.suns>1?f.suns+'타':'');
  const chars=[];
  let width=0;
  for(let i=0;i<text.length;i++){
    if(text[i]===' '){width+=14;continue}
    const index=glyphs.indexOf(text[i]);
    const scale=i>=main.length?.64:index>12?.83:1;
    if(i===main.length)width+=13;
    const advance=sheet.widths[index]*scale;
    chars.push({index,x:width+advance/2,scale});
    width+=advance;
  }
  // A beam adds to the same total several times a second. Let its first
  // impact open out fully, with a fresh accent on a crit or the final blow.
  const follow=prev?.sheet===sheet&&f.finishAt==null&&f.recent-prev.beat<.17;
  const run={sheet,chars,width,mark:f.mark,txt:f.txt,recent:f.recent,finishAt:f.finishAt,
    beat:follow?prev.beat:f.recent,row:prev?.row,offset:prev?.offset,clearance:prev?.clearance};
  runs.set(f,run);
  return run;
}

// Reuse complete labels across frames. Slots have fixed ownership tokens so a
// recycled slot can never show another target's damage. No hit objects retained.
const slots=[],limit=40;
let cursor=0;
function lineImage(run){
  // Evicted labels finish on the glyph sheet instead of evicting the next
  // live label every frame when a volley exceeds the pool.
  if(run.slot)return run.slot.owner===run;
  if(run.width+cell>576)return false;
  const index=cursor++%limit;
  if(!slots[index]){
    const bitmap=document.createElement('canvas');
    bitmap.width=384;bitmap.height=64;
    const ctx=bitmap.getContext('2d');
    ctx.scale(2/3,2/3);
    slots[index]={ctx,bitmap};
  }
  const slot=slots[index],{ctx}=slot;
  slot.owner=run;run.slot=slot;
  run.span=Math.ceil((run.width+cell)*2/3);
  ctx.clearRect(0,0,576,cell);
  for(const glyph of run.chars){
    const s=cell*glyph.scale;
    ctx.drawImage(run.sheet.canvas,glyph.index*cell,0,cell,cell,
      glyph.x+(cell-s)/2,72*(1-glyph.scale),s,s);
  }
  return true;
}
// A short hit accent, then a compact number that leaves room for the next hit.
export function damagePulse(age,critical,packed,reduced){
  if(reduced)return 1;
  const peak=packed?(critical?1.28:1.34):(critical?1.5:1.72);
  if(age<.052)return 1+(peak-1)*ease(age/.052);
  const k=unit((age-.052)/.135);
  return peak+(.88-peak)*k*k*(3-2*k)-.14*unit((age-.187)/.32);
}
function draw(c,f,run,t,x,y,size,reduced,dense,opacity,pulse){
  const {chars,width,sheet}=run,age=t-run.beat,finish=f.finishAt!=null;
  const sparks=f.critical&&!reduced&&age<.36&&!run.simple;
  const scale=size/em*pulse;
  c.save();
  c.globalAlpha=opacity*unit((f.at+f.duration-t)/.24)*(f.critical?1:.97);
  c.transform(scale,-scale*(f.critical?.042:.012),-scale*.055,scale,x,y);
  if(sparks){
    // Fan the painted fragments outwards at native aspect, clear of the
    // digits. Stretching one 200px cell across a long total blurred it.
    const phase=age/.36,edge=width*.5+9+ease(phase)*17;
    const span=run.packed?104:finish?181:148;
    burstArt(c,'gold',edge,-14,span,phase);
    c.transform(-1,0,0,1,0,0);
    burstArt(c,'gold',edge,0,span,phase);
    c.transform(-1,0,0,1,0,0);
  }
  const settled=reduced||age>=.12+.009*(chars.length-1);
  if((settled||run.simple||dense&&!f.critical)&&lineImage(run)){
    const lift=settled?0:(f.critical?11:5)*Math.sin(unit(age/.15)*Math.PI);
    c.drawImage(run.slot.bitmap,0,0,run.span,64,-(width+cell)/2,-cell/2-lift,run.span*1.5,cell);
  }else for(let i=0;i<chars.length;i++){
    const glyph=chars[i],s=cell*glyph.scale;
    const beat=unit((age-.009*i)/.12);
    const lift=reduced?0:(f.critical?11:5)*Math.sin(beat*Math.PI);
    c.drawImage(sheet.canvas,glyph.index*cell,0,cell,cell,
      glyph.x-width*.5-s*.5,24-(cell*.5+24)*glyph.scale-lift,s,s);
  }
  if(sparks&&!run.packed&&age<.21){
    const sweep=age/.21;
    frames(c,'impact-wisp',0,0,width*(ease(sweep)-.5),-37,80,80,Math.sin(sweep*Math.PI));
  }
  c.restore();
}

const omitted=new WeakMap();
const priority=f=>(f.boss?8:0)+(f.critical?4:0)+(f.finishAt!=null?2:0)+(f.style==='burn'?0:1);
export function drawDamage(c,hits,g,{x,y,vw,vh,band,focus,title},scale){
  const {time:t,hero,reducedMotion:reduced}=g,crowd=g.info.crowd&&!g.preview;
  const dense=hits.length>=8,cap=limits(g.visualLevel);
  // Keep equally important contacts in cast order during the initial pop.
  // Otherwise each target swept by a beam can erase the previous frame.
  const burstStart=t-.12;
  hits.sort((a,b)=>priority(b)-priority(a)||
    (dense&&a.recent>burstStart&&b.recent>burstStart?a.recent-b.recent:b.recent-a.recent));
  const placed=[];
  let accents=0,ordinary=0;
  for(const f of hits){
    if(!f.boss&&ordinary>=cap.numbers){omitted.set(f,f.recent);continue}
    if(omitted.has(f)&&omitted.get(f)===f.recent)continue;
    const run=typeset(f),finish=f.finishAt!=null;
    if(run.hidden)continue;
    run.packed??=dense||focus;
    run.compact??=run.packed&&!f.boss?(f.critical?.8:.82):1;
    const peak=damagePulse(.052,f.critical,run.packed,reduced);
    const maxWidth=vw*(run.packed&&!f.boss?.31:.48);
    const emSize=Math.min(damageSize(f)*run.compact*scale*(crowd&&!f.boss?.88:1),maxWidth*em/(run.width*peak));
    const base=t-f.at;
    const rise=reduced?8:ease(base/.35)*38+base*24+(finish?ease((t-f.finishAt)/.35)*15:0);
    const half=(run.width+23)*emSize/em*peak*.5;
    const h=emSize*peak;
    // Use the target's silhouette at first contact. Leave the boss's HP
    // bar and attack warning visible without following later jumps/dashes.
    run.clearance??=f.boss?Math.max(0,(g.boss?.size??119)*.24-13)+40*scale:
      run.packed?36*scale:crowd?8:0;
    const anchor=f.y-run.clearance;
    // Route rising hits from below around the hero's face. Lock the side
    // on contact so the label won't follow the player as they run away.
    if(run.offset==null){
      const dx=f.x-hero.x,dy=anchor-hero.y;
      const side=dy>(focus?-56:-32)&&dy<(focus?105:72);
      const move=side?Math.max(0,half+(focus?48:28)-Math.abs(dx)):0;
      run.offset=move*(dx<0?-1:1);
      if(!side&&dy<=-32&&dy>-(g.p.ride===4?73:100)-(focus?26:0)&&Math.abs(dx)<half+28)run.row??=1;
    }
    const cx=Math.max(x+half,Math.min(x+vw-half,f.x+run.offset+(reduced?0:f.dx*ease(base/.5)*2)));
    // Keep critical numbers below the grade, including on short phones.
    const underGrade=band&&Math.abs(cx-x-vw/2)<half+band.span*.22;
    const spacing=Math.max(35*scale,h+4),top=y+(underGrade?band.bottom+h*.64:h*.82);
    let row=run.row??0,cy=Math.max(top,anchor-row*spacing-rise);
    if(cy-h/2>y+vh||f.y<y-h/2)continue;
    // Pick a lane once per impact. Never jump to another row or reappear
    // mid-flight when the player moves and nearby numbers come and go.
    // Leave gaps for the spell art instead of filling the freed space
    // with more rows of smaller numbers during a large area attack.
    // Reserve the peak until it has passed, then release space on both axes.
    const age=t-run.beat,pulse=damagePulse(age,f.critical,run.packed,reduced);
    const occupied=age<.052?1:pulse/peak;
    const padding=run.placed?1:dense?26*scale:3;
    while(placed.some(a=>Math.abs(cx-a.x)<a.half+half*occupied+padding&&Math.abs(cy-a.y)<(a.h+h*occupied)/2+padding)){
      if(run.placed||row>=(dense?1:2)||cy===top){run.hidden=true;break}
      cy=Math.max(top,cy-spacing);row++;
    }
    if(run.hidden)continue;
    // Keep the full spark sequence on bosses and the first four visible
    // criticals. Lock the choice so particles never start mid-flight.
    if(f.critical&&!reduced&&age<.36){
      run.simple??=!f.boss&&accents>=cap.accents;
      if(!run.simple)accents++;
    }
    run.row=row;run.placed=true;
    if(!f.boss)ordinary++;
    placed.push({x:cx,y:cy,half:half*occupied,h:h*occupied});
    // Fade the moving label, never snap its trajectory when the hero runs
    // underneath or the cast title appears between two hits.
    let opacity=1;
    if(focus){
      const head=hero.y-(g.p.ride===4?48:72);
      const across=unit((half+33-Math.abs(cx-hero.x))/26);
      opacity-=.79*across*unit((48-Math.abs(cy-head))/24);
    }
    if(title){
      const across=unit((half+92-Math.abs(cx-title.x))/21);
      opacity*=1-across*unit((46+h/2-Math.abs(cy-title.y+20))/17);
    }
    if(opacity>.01)draw(c,f,run,t,cx,cy,emSize,reduced,dense,opacity,pulse);
  }
}
