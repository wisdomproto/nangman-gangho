import {cells} from './rival-cells.js';
import {atlas,loadArt} from './actors.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const sheet=id=>'rivals-'+Math.floor(id/6);
export function loadRival(id){
  return loadArt([sheet(id),'duel-spirits']);
}
export function rivalSprite(c,id,dir,size,frame){
  const img=atlas[sheet(id)];
  if(!img)return false;
  const [x,y,w,h]=cells[id][frame],k=size/cells[id][0][3];
  // The weapon extends to viewer left. Keep the planted heel as pivot.
  c.save();c.scale(-dir*k,k);
  c.drawImage(img,x,y,w,h,-w*[.5,.49,.44,.62,.52][frame],-h,w,h);
  c.restore();return true;
}
export function portraitRival(canvas,id){
  const c=canvas.getContext('2d');
  c.save();c.translate(canvas.width/2,canvas.height*.965);
  rivalSprite(c,id,-1,canvas.height*.92,0);c.restore();
}
export function rivalPose(a,t){
  const k=clamp((t-a.at)/(a.impact-a.at)),row=a.art.row;
  const prev=a.beats.findLast(v=>v<=t+.069),next=a.beats.find(v=>v>t+.069);
  const dt=t-(prev??a.impact),rest=t-a.last;
  const drive=Math.sin(Math.PI*clamp((dt+.09)/.30));
  const wind=Math.sin(Math.PI*k);
  const leap=row===1,flight=clamp((k-.18)/.82);
  const air=leap?Math.sin(flight*Math.PI)*111:row===3?drive*17:0;
  let frame=0;
  if(prev==null){
    frame=k<.13?0:leap?(k<.32?2:4):row===3?(k<.5?2:1):row===2?(k<.44?2:4):k<.35?1:2;
  }else if(rest<.27){
    frame=dt<.16?3:next-t<.18?2:rest>=0?1:row===2?4:2;
  }
  const lean=drive*.13-wind*.1+(leap?.21*Math.sin(flight*5):0);
  return {row,frame,air,x:11*drive-7*wind,lean,hand:[[20,44],[29,39],[15,35],[54,42],[16,87]][frame]};
}
