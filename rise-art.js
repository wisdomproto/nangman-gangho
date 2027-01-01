import {atlas,loadArt} from './actors.js';

// Effects are optional. Never make starting the game or buying a level wait
// on these sheets. The field memory pass drops the decoded copies after use.
const plates='rise-crests',ink='rise-ink',plume='rise-plumes',swirl='rise-orbit',
  gather='rise-gather',burst='rise-burst',pearl='rise-pearls';
const stills=[plates,ink],sheets=[...stills,plume,swirl,pearl,gather,burst];
let retryAt=0;
export function warmRise(still=false){
  // One failed request during a held drill must not become eleven retries/s.
  if(performance.now()<retryAt)return;
  const missing=(still?stills:sheets).filter(key=>!atlas[key]);
  if(missing.length)return loadArt(missing).catch(()=>{retryAt=performance.now()+5000});
}
const clamp=x=>Math.max(0,Math.min(1,x));

// Blend consecutive paintings using continuous time. Feather only the part
// of the interval near a change so fine highlights keep their sharpness.
export function sample(c,index,draw){
  const i=Math.floor(index),p=clamp((index-i-.13)/.74);
  const mix=p*p*(3-2*p),alpha=c.globalAlpha;
  if(mix<1){
    c.globalAlpha=alpha*(1-mix*mix);
    draw(i);
  }
  if(mix>0){
    c.globalAlpha=alpha*mix;
    draw(i+1);
  }
  c.globalAlpha=alpha;
}
function tile(c,key,index,cols,rows,x,y,w,h){
  const pic=atlas[key];
  if(!pic)return;
  const cw=pic.width/cols,ch=pic.height/rows;
  c.drawImage(pic,index%cols*cw+1,Math.floor(index/cols)*ch+1,cw-2,ch-2,x,y,w,h);
}

const inkRows=[26,331,658];
export function brush(c,frame,width){
  const pic=atlas[ink];
  if(!pic)return;
  sample(c,frame,i=>c.drawImage(pic,0,inkRows[i],1536,337,-width*.5,-72,width,138));
}

// Each nameplate has a different centre line and text well.
const centres=[176,498,829];
export function crest(c,rank){
  const pic=atlas[plates];
  if(!pic)return;
  c.drawImage(pic,0,centres[rank]-149,1536,298,-199,-49,398,98);
}

// Origin at the glowing root of the plume, on either side of a nameplate.
export function wings(c,x,y,span,frame){
  if(frame<0||frame>5)return;
  c.save();c.translate(0,y);
  c.globalAlpha*=Math.min(1,frame*3,(5-frame)*2);
  sample(c,frame,i=>{
    c.save();
    for(let k=0;k<2;k++){
      tile(c,plume,i,3,2,x-.204*span,-.735*span,span,span);
      c.scale(-1,1);
    }
    c.restore();
  });
  c.restore();
}

export function comet(c,x,y,angle,d,jade,u){
  if(u<=0||u>=1)return;
  c.save();c.translate(x,y);c.rotate(angle);
  c.globalAlpha*=Math.min(1,u*7,(1-u)*5);
  sample(c,u*5,i=>tile(c,pearl,i+(jade?6:0),3,4,-.81*d,-.25*d,d,d*.5));
  c.restore();
}

// A shallow orbit can be drawn in two passes with the actor in between.
export function orbit(c,x,y,w,h,frame,front){
  if(frame<0||frame>11)return;
  c.save();c.translate(x,y);
  if(front===undefined)c.rotate(frame*.25);
  else{
    c.beginPath();c.rect(-w/2,front?0:-h/2,w,h/2);c.clip();
  }
  c.globalAlpha*=Math.min(1,frame*2,11-frame);
  sample(c,frame,i=>tile(c,swirl,i,4,3,-w/2,-h/2,w,h));
  c.restore();
}

// Register the two sheets at the base of the pillar, not the centre of
// their cells. The eruption stays on the ground as the drawing rises.
const roots=[[261,451],[764,447],[1266,449],[257,951],[764,952],[1267,951],
  [266,445],[761,445],[1264,445],[261,950],[760,950],[1262,950]];
const times=[0,.08,.17,.236,.291,.35,.423,.505,.593,.704,.84,1];
export function eruption(c,x,y,w,h,u){
  if(u<=0||u>=1)return;
  let i=0;
  while(u>times[i+1])i++;
  const phase=i+(u-times[i])/(times[i+1]-times[i]);
  c.save();c.translate(x,y);
  c.globalAlpha*=Math.min(1,u*14,(1-u)*6);
  sample(c,phase,n=>{
    const [bx,by]=roots[n];
    tile(c,n<6?gather:burst,n%6,3,2,-w*(bx%512)/512,-h*(by%512)/512,w,h);
  });
  c.restore();
}
