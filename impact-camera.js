// A render-only push, directional recoil and release. No extra hit stop:
// the battle clock, queued hits and all trial deadlines keep running.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const ease=v=>v*v*(3-2*v);
function available(g){
  const l=g.lane;
  return g.live&&!g.preview&&!g.peek&&!g.dock&&!g.resting&&!g.reducedMotion&&g.p.screenShake!==false&&
    !g.debutZoom&&!g.trance?.active&&!l?.parry&&!l?.finishing&&!l?.fury&&!l?.defeat&&!l?.riposte&&
    !l?.reversal&&!g.arena?.timing&&!g.endless?.burst&&g.trial?.kind!=='training';
}
export function impactBeat(g,e,dir,force=1,tone='gold'){
  if(!available(g)||g.time<g.lane?.entry||g.time<g.nextBeat)return;
  const heavy=force>1,span=heavy?.56:.37;
  const hunt=g.hunt&&!g.hunt.event;
  const weight=(hunt?.65:1)*(g.visualLevel>=2?.78:1);
  g.nextBeat=g.time+(heavy?1.12:hunt?2.65:1.7);
  const lift=Math.min(68,(e.size||66)*.48);
  const x=e.x,y=e.y-lift;
  const a=Number.isFinite(dir)?dir:Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
  g.beatView={at:g.time,span,x,y,dx:Math.cos(a),dy:Math.sin(a),weight:force*weight,group:g.lane?.group};
  g.visual('beatAccent',{x,y},heavy?.42:.31,{dir:a,force,tone,group:g.lane?.group});
}
export function impactView(g,view){
  const beat=g.beatView;
  if(!beat||!available(g)||beat.group!==g.lane?.group)return view;
  const k=(g.time-beat.at)/beat.span;
  if(k<=0||k>=1)return view;
  const {x,y,vw,vh}=view;
  const fx=beat.x-x,fy=beat.y-y;
  if(fx<0||fx>vw||fy<0||fy>vh)return view;
  const push=k<.18?ease(k/.18):1-ease((k-.18)/.82);
  const recoil=Math.sin(k*13.2)*Math.exp(-5*k);
  const z=.063*push*beat.weight;
  // Keep the hero in the frame even when a distant enemy takes the blow.
  // Cropping inside the base view also keeps the field edges covered.
  const offset=(focus,hero,size,d)=>{
    const low=Math.max(0,Math.min(size*z,hero-size*.08));
    const high=Math.max(0,Math.min(size*z,hero-size*(.92-z)));
    return clamp(z*(focus*.72+hero*.28)+d*recoil*beat.weight*7.5,high,low);
  };
  return {...view,x:x+offset(fx,g.hero.x-x,vw,beat.dx),y:y+offset(fy,g.hero.y-y-30,vh,beat.dy),
    vw:vw*(1-z),vh:vh*(1-z)};
}

const tones={thunder:'violet',frost:'ice',sun:'fire',earth:'gold',meteor:'fire',wind:'jade',shadow:'violet',jade:'jade',lotus:'plum',stars:'gold'};
export function punchIn(g,e,id,crit,impact){
  if(g.time<g.nextBeat)return;
  if(impact?.accent&&impact.evolution){
    impactBeat(g,e,impact.dir,1.72,tones[impact.evolution]);
  }else if(!g.travel&&id>=0&&!impact?.partner&&!impact?.discipline&&!impact?.glance&&
    (impact?.last||crit&&(e.boss||e.hp<=0)||impact?.link&&e.hp<=0)){
    impactBeat(g,e,impact?.dir,impact?.last||impact?.link?1.27:1,crit?'gold':'ice');
  }
}
