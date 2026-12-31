import {part} from './quake-parts.js';
import {atlas} from './actors.js';
import {burstArt} from './impact-art.js';
import {clamp,ease,glow,spray} from './link-strokes.js';
import {slamFlight} from './codex.js';

// Contact is t = 0. Author the joints in the frontal painting's 512px
// coordinates. The last knuckle stops at the floor before the chest settles.
// t, shoulder xy, elbow xy, knuckles xy, fist roll, fist scale, chest tilt
const keys=[
  [-.40,108,-200,156,-128,117,-48, .03,.65, .06],
  [-.33,116,-225,184,-173,207,-107,-.54,.68,.025],
  [-.26,117,-247,192,-217,218,-250,-1.64,.74,-.035],
  [-.19,109,-270,174,-317,158,-394,-2.40,.72,-.06],
  [-.13, 99,-281,150,-357,109,-462,-2.96,.69,-.034],
  [-.09,109,-268,176,-329,114,-408,-2.5,.77,.02],
  [-.055,124,-241,195,-262,109,-270,-1.29,1.03,.056],
  [-.025,134,-217,196,-181,123,-120,-.45,1.11,.048],
  [0,134,-188,189,-124,133,-54,-.056,1,.01],
  [.055,127,-153,186,-111,134,-54,-.056,1,.0],
  [.125,130,-179,185,-120,135,-54,-.041,1,-.02],
  [.22,129,-170,186,-119,135,-54,-.041,1,.0],
  [.41,111,-180,169,-107,135,-54,-.056,.97,.02]
];

export function slamPose(since,side){
  // The leading elbow starts the backswing. Bring the hands together on
  // the very same contact tick, including on slow frames.
  const time=since+.016*side*Math.sin(Math.PI*clamp(-since/.39));
  let j=0;
  while(j<keys.length-2&&time>keys[j+1][0])j++;
  const a=keys[j],b=keys[j+1],prev=keys[j-1]||a,next=keys[j+2]||b;
  const dt=b[0]-a[0],u=clamp((time-a[0])/dt);
  const sample=i=>{
    const v=b[i]-a[i];
    const enter=(a[i]-prev[i])*v>0?(b[i]-prev[i])*dt/(b[0]-prev[0]):0;
    const exit=(next[i]-b[i])*v>0?(next[i]-a[i])*dt/(next[0]-a[0]):0;
    return a[i]+v*u*u*(3-2*u)+u*(1-u)*((1-u)*enter-u*exit);
  };
  return {sx:sample(1),sy:sample(2),ex:sample(3),ey:sample(4),x:sample(5),y:sample(6),
    roll:sample(7),scale:sample(8),tilt:sample(9)};
}

function upper(c,img,p){
  const dx=p.ex-p.sx,dy=p.ey-p.sy;
  part(c,img,'bicep',p.sx,p.sy,Math.atan2(dy,dx)-1.34,1.06,Math.hypot(dx,dy)/74);
}
function hand(c,img,p){
  const dx=p.x-p.ex,dy=p.y-p.ey,len=Math.hypot(dx,dy);
  part(c,img,'cuff',p.ex,p.ey,Math.atan2(dy,dx)-1.9,.88+.12*p.scale,Math.max(.44,len/135));
  part(c,img,'fist',p.x,p.y,p.roll,p.scale);
}

export function demonSlam(c,f,act,t,quiet){
  if(!act.leap)return;
  const {end,span}=act.leap;
  const since=t-(act.landedAt??(act.at+act.wind+(span||slamFlight)));
  const appear=ease((since+slamFlight)/.15),fade=appear*clamp((.39-since)/.21);
  if(!fade)return;
  // One immovable summoning point. Never carry the whole image with the hero.
  c.translate(end.x-f.x,end.y-f.y);
  const img=atlas['transcendent-lord'];
  const power=ease((since+.33)/.21)*clamp(-since/.095);
  glow(c,'night',0,-94,349,263,fade*.88);
  if(!quiet)spray(c,'plum',0,-117,145,(since+slamFlight)/.57,12,1.3,.84);
  if(!img)return;
  const body=slamPose(since,0),arms=[slamPose(since,-1),slamPose(since,1)];
  c.save();c.scale(.64,.64);c.globalAlpha*=fade;
  const sink=(1-appear)*57;
  c.translate(0,sink);
  for(let i=0;i<2;i++){
    c.save();c.scale(i?1:-1,1);upper(c,img,arms[i]);c.restore();
  }
  const raised=clamp((power-.62)*6),bow=clamp((since+.042)/.028);
  const alpha=c.globalAlpha;
  if(raised<.5&&bow<.5)part(c,img,'chest',0,body.sy,body.tilt);
  if(raised>=.5)part(c,img,'raised',0,body.sy,body.tilt);
  if(bow>=.5)part(c,img,'bent',0,body.sy,body.tilt);
  c.globalAlpha=alpha;
  for(let i=0;i<2;i++){
    const p=arms[i];
    c.save();c.scale(i?1:-1,1);
    part(c,img,'shoulder',p.sx,p.sy-.08*(p.sy-p.ey),Math.atan2(p.ey-p.sy,p.ex-p.sx)*.32-.23,1.08);
    if(!quiet&&since>-.108&&since<.014){
      for(let j=2;j>=1;j--){
        c.globalAlpha=alpha*(.23/j);
        const prev=slamPose(since-.017*j,i?1:-1);
        part(c,img,'fist',prev.x,prev.y,prev.roll,prev.scale);
      }
      c.globalAlpha=alpha;
    }
    hand(c,img,p);
    if(power>.01)glow(c,'plum',p.x,p.y,198,164,power*.68);
    c.restore();
  }
  c.restore();
  if(!quiet&&since>=0){
    for(const sign of [-1,1]){
      burstArt(c,'violet',sign*85,-6,181,since/.30,fade);
      spray(c,'plum',sign*85,-6,135,since/.34,9,sign,.48);
    }
  }
}
