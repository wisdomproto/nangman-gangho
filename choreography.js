import {handForm} from './forms.js';
import {blinkId} from './codex.js';

// Indices in pose-{skin}. The lower bank starts at 10. Other stances
// reuse the existing finger, double-palm, sword and raised-arm cells.
export const poses={
  guard:0,jab:1,open:2,push:3,pole:4,sweep:5,tuck:6,kick:7,claw:8,rake:9,
  seal:10,wings:11,rise:12,chop:13,block:14,drive:15,hook:16,smash:17,darts:18,toss:19
};
const old={
  chamber:{sheet:'palm',frame:0,planted:true},double:{sheet:'palm',frame:1,planted:true},
  lift:{sheet:'slam',frame:1},high:{sheet:'slam',frame:2},lower:{sheet:'slam',frame:3},
  press:{sheet:'slam',frame:4},floor:{sheet:'slam',frame:5},
  knee:{sheet:'stomp',frame:1},land:{sheet:'stomp',frame:4},
  sky:{sheet:'point',frame:2},aim:{sheet:'point',frame:3},guide:{sheet:'point',frame:4},point:{sheet:'point',frame:5},
  draw:{frame:4},thrust:{frame:5}
};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function pose(name,dir,reach=0,lift=0,lean=0){
  const c=Math.cos(dir);
  const cell=old[name]??{sheet:'pose',frame:poses[name]};
  return {...cell,facing:dir,x:c*reach,y:Math.sin(dir)*reach*.74-lift,tilt:lean*c,
    up:0,after:0,fall:0};
}

// [time, drawing, step along aim, height, lean]. Negative times are
// fractions of the windup. Zero is the simulation's emission tick.
// Only the planted root interpolates. Limbs change with the drawn poses.
const tracks={
  0:[[-1,'draw'],[-.52,'rise',-3,1,-.08],[0,'thrust',8],[.052,'chop',11,0,.05],[.152,'chop',3],[.20,'chop']],
  5:[[-1,'seal'],[-.5,'open',-3],[0,'double',5],[.11,'open',4],[.23,'seal',0,3],[.32,'seal']],
  7:[[-1,'guard'],[-.58,'knee',-2,4],[0,'tuck',2,11],[.09,'kick',6,15],[.19,'drive',8,9],[.30,'land',4],[.4,'guard']],
  8:[[-1,'open'],[-.52,'guard',-2],[0,'block',0,-2],[.088,'block',0,1],[.16,'guard']],
  9:[[-1,'open'],[-.65,'seal',0,1],[0,'wings',0,4],[.11,'wings',0,2],[.168,'seal']],
  11:[[-1,'open'],[-.64,'aim',-2],[-.27,'guide'],[0,'point',6],[.076,'guide',3],[.134,'point',6],[.235,'point',1]],
  12:[[-1,'draw'],[-.43,'rise',-4,2,-.14],[0,'thrust',9,3],[.056,'chop',13,0,.14],[.14,'chop',6],[.205,'draw']],
  13:[[-1,'chamber'],[-.56,'open',-5,0,-.11],[0,'push',8],[.052,'push',11,0,.09],[.131,'open',5],[.205,'chamber']],
  16:[[-1,'guard'],[-.67,'knee',-2,1],[-.29,'tuck',0,5],[0,'kick',3,11],[.077,'kick',6,19,-.06],[.138,'tuck',2,10],[.177,'land',1],[.206,'guard']],
  17:[[-1,'guard'],[-.6,'hook',-2,1,-.07],[-.22,'hook',-3,5,-.12],[0,'smash',6],[.09,'smash',5],[.152,'land',1],[.2,'guard']],
  18:[[-1,'chop'],[-.42,'thrust',-4,0,.11],[0,'rise',9,4,-.14],[.07,'rise',7,2,-.09],[.16,'draw']],
  19:[[-1,'open'],[-.58,'chamber',-4,0,-.11],[0,'push',9],[.045,'push',14,0,.13],[.144,'open',4],[.19,'chamber']],
  21:[[-1,'open'],[-.52,'wings',-4,2,-.14],[0,'toss',10,4,.17],[.086,'open',6,1,.08],[.18,'open']],
  22:[[-1,'block'],[-.5,'knee',-2,1],[0,'drive',2,3],[.06,'tuck',6,12,-.15],[.108,'land',3],[.165,'guard']],
  23:[[-1,'guard'],[-.57,'block',-6,-2,-.12],[0,'drive',3,-2,.14],[.11,'drive',9,1,.22],[.166,'drive',12,2,.15],[.20,'guard']],
  25:[[-1,'seal'],[-.62,'open',-2],[0,'push',4],[.075,'double',6],[.146,'open',3],[.21,'seal']],
  27:[[-1,'block'],[-.6,'open',-5,1,-.1],[0,'push',9,1,.075],[.098,'push',11,1,.11],[.174,'open',4],[.22,'chamber']],
  28:[[-1,'seal'],[-.4,'block',-3],[0,'wings',3,4],[.08,'wings',5,9],[.16,'open',4,5],[.228,'double',9,1,.1]],
  29:[[-1,'guard'],[-.6,'seal',0,1],[0,'block',2,-3,.12],[.086,'block',4,1,.05],[.17,'chamber']],
  30:[[-1,'seal'],[-.65,'sky',-1,2],[-.28,'aim',-2],[0,'point',6,1,.09],[.078,'guide',2,3,-.09],[.165,'point',8,2,.13],[.28,'aim',3],[.36,'open']],
  31:[[-1,'seal'],[-.53,'claw',-4,0,-.13],[0,'push',11],[.082,'claw',7],[.17,'guard',-5,0,-.14],[.27,'seal',0,5],[.34,'seal']],
  32:[[-1,'guard'],[-.58,'chamber',-4,0,-.09],[0,'jab',11,3,.14],[.057,'jab',14,1,.18],[.135,'guard',3],[.2,'chamber']],
  33:[[-1,'open'],[-.74,'darts',-2],[-.25,'darts',-4,2,-.12],[0,'toss',8,1,.14],[.061,'darts',3,2,-.1],[.128,'toss',10,0,.16],[.21,'open',3],[.276,'chamber']],
  35:[[-1,'pole'],[-.57,'pole',-5,3,-.22],[-.16,'pole',-4,6,-.29],[0,'sweep',10,1,.18],[.087,'sweep',13,-2,.22],[.195,'sweep',3],[.262,'pole']],
  36:[[-1,'seal'],[-.67,'aim',-2,1],[0,'sky',0,8,-.12],[.131,'aim',2,5],[.21,'point',9,2,.14],[.31,'open']],
  37:[[-1,'guard'],[-.66,'open',-2],[-.34,'chamber',-4,0,-.11],[0,'double',10,1,.12],[.082,'double',13,0,.16],[.23,'push',6],[.316,'open']],
  38:[[-1,'guard'],[-.6,'claw',-2],[-.21,'drive',-4],[0,'jab',9,5,.15],[.09,'hook',11,8,-.14],[.19,'guard',4,2],[.285,'chamber']],
  39:[[-1,'seal'],[-.62,'open',-3],[-.24,'lift',-2,2],[0,'wings',1,5],[.08,'toss',6,6],[.17,'wings',4,3],[.25,'open',2,1],[.32,'seal']],
  40:[[-1,'guard'],[-.54,'knee',-3,3],[-.21,'tuck',0,9],[0,'kick',4,13,-.12],[.084,'kick',8,19,-.17],[.15,'drive',9,12],[.224,'land',4],[.30,'guard']],
  41:[[-1,'seal'],[-.7,'open',-2],[-.37,'lift',-2,2],[0,'high',0,4],[.115,'lower',2,2],[.168,'press',5],[.212,'floor',6],[.31,'land',3],[.38,'chamber']],
  42:[[-1,'draw'],[-.52,'rise',-3,2,-.1],[0,'chop',6],[.097,'chop',4],[.182,'rise',-1,2],[.262,'thrust',6],[.355,'chop',2]],
  43:[[-1,'seal'],[-.66,'chamber',-4],[-.28,'open',-6,2,-.12],[0,'push',5],[.091,'double',12,0,.09],[.21,'double',8],[.3,'open',2],[.39,'chamber']],
  45:[[-1,'seal'],[-.6,'open',0,2],[-.22,'wings',-2,3],[0,'high',0,7],[.095,'lower',1,4],[.19,'seal',3,1],[.29,'open',1],[.36,'seal']],
  46:[[-1,'guard'],[-.55,'seal',-2],[0,'wings',1,6],[.078,'guide',5,7],[.153,'point',7,2],[.22,'guard']],
  47:[[-1,'seal'],[-.65,'wings',-3,2],[-.3,'high',-2,6],[0,'lower',3,4],[.065,'press',6,1],[.112,'floor',9],[.216,'land',5],[.30,'guard']],
  49:[[-1,'chamber'],[-.68,'seal',0,1],[-.32,'lift',0,4],[0,'wings',0,8],[.145,'high',0,14],[.25,'wings',0,11],[.37,'lower',0,4],[.45,'seal']],
  51:[[-1,'seal'],[-.64,'wings',0,2],[-.35,'chamber',-4],[0,'push',6],[.095,'open',2],[.18,'jab',7,1],[.29,'chamber',-1],[.36,'double',8],[.49,'open',3],[.55,'guard']],
  52:[[-1,'guard'],[-.53,'knee',-3,2],[0,'drive',1,4],[.07,'drive',6,6,.12],[.145,'drive',4,2],[.17,'land',2],[.207,'guard']],
  53:[[-1,'seal'],[-.64,'aim',-1,1],[-.28,'sky',0,4],[0,'sky',0,7],[.101,'wings',0,5],[.205,'block',0,2],[.284,'press',3],[.349,'floor',4],[.425,'land']]
};

export {track as poseTrack};
function track(keys,a,time){
  let i=0;
  while(i+1<keys.length&&time>=keys[i+1][0])i++;
  const from=keys[i],to=keys[i+1];
  const k=to?smooth(clamp((time-from[0])/(to[0]-from[0]))):0;
  const value=j=>(from[j]||0)*(1-k)+(to?.[j]||0)*k;
  return pose(from[1],a,value(2),value(3),value(4));
}

// Each pair starts on a real hit or launch, even when hit stop or a
// retarget shifts the next one. The last strike gets a longer follow-through.
const combinations={
  1:{ready:'draw',hits:['thrust','rise','chop'],back:'draw',snap:.087},
  6:{ready:'chamber',hits:['double','double','double'],back:'open',snap:.084},
  14:{ready:'guard',hits:['jab','hook','jab'],back:'guard',snap:.054},
  15:{ready:'draw',hits:['chop','rise','thrust','rise','chop'],back:'draw',snap:.08},
  20:{ready:'claw',hits:['rake','claw','rake'],back:'open',snap:.069},
  24:{ready:'rise',hits:['chop','rise'],back:'thrust',snap:.113}
};
function combo(act,dir,time,elapsed){
  const {ready,hits,back,snap}=combinations[act.id];
  if(act.beat===undefined){
    const bend=clamp(time+1);
    return pose(ready,dir,-3*bend,0,-.08*bend);
  }
  const last=act.beat===hits.length-1,hold=last?Math.max(.094,snap):snap;
  const force=1-smooth(clamp((elapsed-hold*.38)/hold));
  const reach=force*(last?10:7);
  const key=elapsed<hold?hits[act.beat]:last?ready:back;
  const n=act.beat;
  if(act.id===24)return pose(key,dir,(n?13:8)*force,(n?7:1)*force,(n?-.17:.14)*force);
  if(act.id===20)return pose(key,dir,[8,5,14][n]*force,[1,5,2][n]*force,[.15,-.17,.19][n]*force);
  if(act.id===14)return pose(key,dir,[6,9,14][n]*force,n===1?5*force:0,[.06,-.12,.16][n]*force);
  if(act.id===15)return pose(key,dir,[7,5,12,8,14][n]*force,[0,4,8,6,0][n]*force,[.11,-.14,0,-.15,.16][n]*force);
  return pose(key,dir,reach,0,.074*force);
}
function kicks(act,dir,elapsed){
  if(act.beat===undefined)return pose('knee',dir,0,2);
  // The chase moves for 81 ms. Contact is scheduled at 82 ms after
  // each takeoff and can face a new opponent for the next kick.
  const last=act.beat===5,air=Math.sin(Math.PI*clamp(elapsed/(last?.173:.136)));
  const key=elapsed<.046?'tuck':elapsed<.112?(act.beat%2?'kick':'side'):last?'land':'knee';
  const m=pose(key==='side'?'kick':key,dir,(last?12:7)*air,[6,11,8,14,10,21][act.beat]*air,(act.beat%2?-.14:.09)*air);
  if(key==='side'){m.sheet='kick';m.frame=0;m.after=elapsed}
  return m;
}

export function castMotion(h,t){
  const act=h.state??h.followThrough;
  if(!act||act.cancelled||act.id<0||h.dash?.manual)return null;
  const {id,at,wind}=act,dir=act.facing??act.a;
  const elapsed=t-act.beatAt;
  if(!h.state&&elapsed>=(id===34?.196:.149))return null;
  const after=t-(act.releaseAt??at+wind);
  const time=after<0?after/wind:after;
  if(id===54){
    const turn=danceTurns(Math.max(0,after));
    return {frame:after<0||turn*2%1<.16?4:5,facing:dir+turn*Math.PI*2,x:0,y:-3*Math.sin(turn*Math.PI*2)**2,tilt:.09*Math.cos(turn*Math.PI*2)};
  }
  if(tracks[id])return track(tracks[id],dir,time);
  if(combinations[id])return combo(act,dir,time,elapsed);
  if(id===34)return kicks(act,dir,elapsed);
  if(id===blinkId){
    const k=clamp((t-at)/wind),reach=1-smooth(clamp((after-.025)/.098));
    if(!act.landed)return pose('draw',dir,0,7*Math.sin(k*Math.PI),-.08);
    return pose(act.struck.size%2?'chop':'rise',dir,8*reach,0,.086*reach);
  }
  return handForm(act,t);
}

export function danceTurns(age){
  const beat=age/.2;
  return (beat-.095*Math.sin(beat*2*Math.PI))*.5;
}

// Poses change on the same beats as the gate counter. The body and
// its trailing images sample this track at different instants.
const ripostes=[
  [[0,'draw',-4,0,-.12],[.078,'rise',0,5,-.12],[.165,'thrust',12,3,.14],[.22,'chop',5],[.29,'draw']],
  [[0,'draw',-5,1,-.13],[.062,'chop',6,11,.19],[.126,'draw',-6,6,-.13],[.17,'rise',-3,2,-.19],[.203,'chop',14,1,.23],[.28,'thrust',5],[.34,'draw']],
  [[0,'block',-4],[.07,'guard',0,3],[.126,'jab',10,1,.14],[.18,'hook',-3,2,-.07],[.224,'smash',9,2,.14],[.285,'guard',-5,0,-.13],[.342,'drive',15,4,.18],[.42,'block',6],[.48,'guard']],
  [[0,'seal',-2],[.09,'open',-5,9,-.11],[.155,'wings',-2,14],[.238,'chamber',-4,8,-.07],[.286,'double',10,6,.13],[.37,'open',4,3],[.43,'seal']]
];
export function riposteMotion(a,t){
  const age=Math.max(0,t-a.at);
  const dir=a.path===1&&age<.118?Math.atan2(a.end.y-a.from.y,a.end.x-a.from.x):a.face;
  return track(ripostes[a.path],dir,age);
}
