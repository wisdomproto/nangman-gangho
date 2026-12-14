import {arts,sunHits} from './codex.js';

const unit=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const t=unit(v);return t*t*(3-2*t)};
const ease=v=>1-(1-unit(v))**3;
const tau=2*Math.PI;
const sheet='nine-suns',wind=arts[3].wind;
const flight=.16,launch=sunHits[1]-flight;
const flatten=.72,finalSpin=5.3*launch;

// Both rendering and combat use these same ground offsets. The -35
// drawing offset lifts the fire to torso height, not across the ground.
const rays=Array.from({length:9},(_,i)=>{
  const a=finalSpin+tau*i/9-Math.PI/2;
  const reach=.764+.018*Math.sin(i*3.7);
  return {a,reach,dx:Math.cos(a),dy:Math.sin(a)*flatten};
});
export function sunBursts(origin,radius){
  return rays.map(({dx,dy,reach},index)=>({
    index,x:origin.x+radius*reach*dx,y:origin.y+radius*reach*dy
  }));
}

// Spin during the wind-up, draw in after the first hit and stop turning
// at launch. Each sun then races straight out along its own spoke.
function corona(c,radius,t,first,second,decal,reduced){
  if(second>=.57)return;
  const k=unit(t/launch);
  // Reduced motion shortens the approach, keeping the same destinations.
  const spin=(5.3*(t<0?t:launch*k*(1+k-k*k))-finalSpin)*(reduced?.23:1);
  const gather=smooth((t+wind)/wind);
  const pull=smooth((first+.018)/.096);
  const close=.076+.361*gather-.158*pull;
  const run=unit(1+second/flight);
  const travel=run*run*(1.68-.68*run);
  const tail=smooth((run-.04)/.46)*(1-smooth(second/.127));
  const size=radius*(.091+.156*gather-.023*pull+.081*travel);
  const lit=smooth((t+wind)/.116)*(reduced?.72:1);
  const crack=smooth((second+.047)/.032);
  const spent=unit(second/.57);
  for(let i=0;i<rays.length;i++){
    const ray=rays[i],a=ray.a+spin;
    const dx=spin?Math.cos(a):ray.dx,dy=spin?Math.sin(a)*flatten:ray.dy;
    const reach=close*(1-travel)+ray.reach*travel;
    const depth=1+.071*dy;
    const d=size*depth;
    const frame=1.5-1.5*Math.cos(16*t+i*2.7);
    c.save();c.translate(radius*reach*dx,radius*reach*dy);
    if(!reduced&&second<.127){
      // Let the short orbital streamers burn away as the straight
      // trails stretch from the caster to the departing spheres.
      const swirl=1-smooth((first+.018)/.109);
      if(swirl>0){
        c.save();c.rotate(Math.atan2(dx*flatten,-Math.sin(a)));
        decal(c,0,0,d*1.38,d*1.21,sheet,4,1,frame,lit*.85*swirl,.82);
        c.restore();
      }
      if(tail>0){
        c.save();c.rotate(Math.atan2(dy,dx));
        const length=radius*(reach-.095)*Math.hypot(dx,dy)*1.21*(1-.84*smooth(second/.136));
        decal(c,0,0,length,d*1.21,sheet,4,1,1.15+.54*frame,lit*tail,.82);
        c.restore();
      }
    }
    if(crack<1){
      c.save();c.rotate(a+(reduced?0:t*3.44));
      decal(c,0,0,d,d,sheet,4,0,frame,lit*(1-crack*crack));
      c.restore();
    }
    if(crack>0){
      // The orb fractures just before contact. Frame 3 flashes on the
      // second damage tick, then the fragments continue outwards.
      const u=Math.max(0,second)*(1+.128*Math.sin(4.1*i+1.5));
      const cel=second<0?2.7*unit(1+second/.047):3+12*(1-(1-unit(u/.55))**1.48);
      const w=radius*depth*(.304+.063*smooth((second+.041)/.041)+.14*ease(u/.099)+.046*spent);
      const drift=radius*.039*ease(u/.36);
      c.translate(drift*dx,drift*dy);
      c.rotate(a+1.63*i);
      decal(c,0,0,w,w,'solar-burst',4,0,cel,lit*crack*(1-smooth((spent-.63)/.37)));
    }
    c.restore();
  }
}

// The first hit sends a short heat wave across the floor. Keep the
// centre open so the hands and the paths of all nine suns stay clear.
function heat(c,r,age,decal,reduced){
  const u=age/.227;
  if(u<0||u>=1)return;
  const w=r*(.57+1.51*ease(u*1.71));
  c.save();c.scale(1,flatten);
  if(!reduced)c.rotate(-1.22*u);
  decal(c,0,0,w,w,sheet,4,2,.24+2.76*ease(u*.96),(reduced?.29:.67)*(1-smooth((u-.31)/.69)));
  c.restore();
}

export function gatherSuns(c,action,t,radius,decal,reduced){
  if(action.releaseAt!==undefined)return;
  const age=Math.min(0,t-action.at-action.wind);
  c.translate(0,-35);
  corona(c,radius,age,age-sunHits[0],age-sunHits[1],decal,reduced);
}

export function drawSuns(c,f,t,decal,reduced){
  const first=t-(f.pulses[0]??f.at+sunHits[0]);
  const second=t-(f.pulses[1]??f.at+sunHits[1]);
  c.translate(0,-35);
  if(f.pulses.length)heat(c,f.radius,first,decal,reduced);
  corona(c,f.radius,t-f.at,first,second,decal,reduced);
}
