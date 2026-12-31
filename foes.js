import {atlas} from './actors.js';
import {regionalStance,drawStance} from './stances.js';

// One transparent sheet per chapter. Rows are melee, ranged, heavy, gate 5.
// The art is aligned at the feet, with eight transparent pixels below them.
const heights=[
  [199,186,187,184],[186,181,176,177],[183,176,193,189],[182,200,191,187],[190,180,179,192],
  [178,188,149,176],[187,184,169,188],[194,179,192,196],[186,175,179,193],[191,195,185,193]
];
export const foeSheet=region=>'foes-'+String(region+1).padStart(2,'0');
export const foeNames=[
  ['매화 토끼','부채 까치','철권 불독'],['청죽 사마귀','죽림 학사','대나무 권사'],
  ['생쥐 요리사','참새 점소이','멧돼지 숙수'],['장터 잔나비','여우 술사','사자 무희'],
  ['흑풍 늑대','밤박쥐','산채 곰장수'],['수달 해적','백로 술사','철갑 꽃게'],
  ['산삼 동자','독버섯 요괴','독두꺼비'],['설원 여우','눈올빼미','빙갑 야크'],
  ['마교 소귀','흑묘 술사','철갑 무소'],['적룡 소귀','불꽃 가면','마화 우귀']
];
// Ranged enemies release the missile at 30% of the cast (see enemyWindup).
// A dash strikes during travel, other swings just before contact.
export function release(e,t){
  const a=e.cast;
  if(a.release!=null)return a.release;
  if(e.kind===1)return a.at+(a.impact-a.at)*.30;
  const lead=a.signature===0||a.legs?.length ? .11 : .065;
  // Start a fresh striking pose for follow-ups, including the return dash.
  let hit=a.impact;
  if(a.beats&&t!==undefined)for(const beat of a.beats){
    if(t<beat-lead)break;
    hit=beat;
  }
  return hit-lead;
}
export function foeFrame(e,t){
  if(e.frozen>t)return 0;
  if(e.bound>t&&e.raider)return 7;
  if(e.ore&&e.raider&&!e.cast)return [0,0,1,2,3,4,1,0][Math.floor(t*3.2+e.raider.row*2)%8];
  if(!e.cast)return e.moving?1+Math.floor(e.stride*4)%4:0;
  const dt=t-release(e,t);
  if(dt<0)return 5;
  if(dt<(e.kind===1?.18:e.boss?.25:.15))return 6;
  return e.kind===1&&dt>.47?0:7;
}
// Distant rank-and-file share a filtered copy of the current chapter's
// run cycle and contact shadow. Keep all four poses and the planted feet.
// Attacks, visible hits and the front rank still use the full light mask.
const marches=new WeakMap();
function patrolSheet(image){
  if(marches.has(image))return marches.get(image);
  const sheet=document.createElement('canvas');
  // The chapter sheets have different frame widths (240 to 296 px).
  const w=image.width/8,h=image.height/4,cw=Math.round(w*.75),ch=Math.round(h*.75);
  sheet.width=5*cw;sheet.height=3*ch;
  const ctx=sheet.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,5*w,3*h,0,0,sheet.width,sheet.height);
  const shadow=document.createElement('canvas');
  shadow.width=96;shadow.height=32;
  const brush=shadow.getContext('2d');
  brush.fillStyle='rgba(53,31,48,.26)';
  brush.beginPath();brush.ellipse(48,16,47,14.6,0,0,Math.PI*2);brush.fill();
  const patrol={sheet,shadow,w,h,cw,ch};
  marches.set(image,patrol);
  return patrol;
}
export function drawPatrol(c,img,e,t){
  const {sheet,shadow,w,h,cw,ch}=patrolSheet(img);
  const frame=e.moving?1+Math.floor(e.stride*4)%4:0;
  const stride=e.stride*2*Math.PI;
  const bob=frame?.062*Math.sin(stride)**2:.012*Math.sin(3.4*t+e.stride);
  const lean=frame?.03*Math.cos(stride):0;
  const side=Math.cos(e.angle)<0?-1:1;
  const s=e.size/heights[e.region][e.kind];
  const a=Math.cos(lean),b=Math.sin(lean),r=e.size*.38;
  c.save();
  if(e.arrived)c.globalAlpha*=Math.min(1,(t-e.arrived)*3.2);
  c.drawImage(shadow,e.x-r,e.y-r/3,2*r,2*r/3);
  c.transform(a*side,b,-b*side,a,e.x,e.y-e.size*bob);
  c.drawImage(sheet,frame*cw,e.kind*ch,cw,ch,-w*.5*s,(8-h)*s,w*s,h*s);
  c.restore();
}
export function drawFoe(c,img,e,t){
  const m=regionalStance(e,t,atlas);
  const frame=m?.idle?0:foeFrame(e,t),row=e.raider?.row??(e.boss?3:e.kind);
  const w=img.width/8,h=img.height/4,s=e.size/(e.raider?.height??heights[e.region][row]);
  const side=Math.cos(e.angle)<0?-1:1;
  if(m?.sheet){
    c.save();c.translate(m.x*side,-m.air);c.rotate(m.lean*side);
    drawStance(c,atlas,m,e.size,side);
    c.restore();return;
  }
  let shift=0,lift=0,lean=0;
  if(frame>=5&&e.cast){
    const at=release(e,t),u=Math.min(1,(t-e.cast.at)/(at-e.cast.at)),dt=t-at;
    const reach=e.kind===1?.085:e.cast.signature===0?.05:.15;
    const recoil=Math.max(0,1-Math.max(0,dt-.045)/(e.boss?.37:.24));
    shift=dt<0?-.057*u:reach*recoil;
    lift=dt<0?.024*Math.sin(u*Math.PI):.034*recoil;
    lean=dt<0?-.063*u:.052*recoil;
  }else if(frame&&!e.ore&&frame<5){
    const a=e.stride*Math.PI*2;
    lift=.062*Math.sin(a)**2;
    lean=.03*Math.cos(a);
  }else if(!(e.frozen>t))lift=.012*Math.sin(3.4*t+e.stride);
  c.save();
  if(!e.ore)c.translate(e.size*shift*Math.cos(e.angle),e.size*(shift*Math.sin(e.angle)-lift));
  c.scale(side,1);c.rotate(lean);
  c.drawImage(img,frame*w,row*h,w,h,-w*.5*s,(8-h)*s,w*s,h*s);
  c.restore();
}

// Keep the actual enemy in its defeat animation, including dungeon-only actors.
export function drawFallen(c,img,e,size,side){
  const row=e.raider?.row??(e.boss?3:e.kind);
  const w=img.width/8,h=img.height/4,s=size/(e.raider?.height??heights[e.region][row]);
  c.save();c.scale(side,1);
  c.drawImage(img,7*w,row*h,w,h,-w*.5*s,(8-h)*s,w*s,h*s);
  c.restore();
}
