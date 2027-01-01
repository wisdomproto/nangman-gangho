// Purely scenic. No collision, RNG, player saves or timers on the battle clock.
// Keep the damage query authoritative, including on dodges and interrupted casts.
const surfaces=['stone','stone','wood','stone','wood','wood','stone','ice','stone','lava'];
const gusts=['petals','surf',null,'petals',null,'surf','venom',null,'rift',null];
export const floorSheet=i=>'breach-'+(surfaces[i]||'stone');
export const gustSheet=i=>gusts[i]?'squall-'+gusts[i]:null;
export const sceneSheets=i=>[floorSheet(i),gustSheet(i)].filter(Boolean);
export const heavyArt=id=>id===44||id===50;
export function openRuin(g){
  const {lane,hero,boss,time}=g;
  // Two flanking objects at the back and one near the front lip. First
  // the pressure wave, then the opening blow and finally the aftershock.
  const side=hero.x<boss.x?-1:1;
  lane.ruin={at:time,center:hero.x*.68+boss.x*.32,side,fall:[time+.055,Infinity,Infinity]};
  fracture(g,boss.x,boss.y,220);
}
export function fracture(g,x,y,size,at=g.time){
  if(!(g.live||g.preview)||g.resting)return;
  const marks=(g.scars ??= []);
  // Repeated blows reopen the same hole. Adjacent hits of a volley keep
  // their own centres. No append-only damage history during idle hunting.
  for(let i=marks.length-1;i>=0;i--){
    const m=marks[i];
    if(at-m.at>3.2||Math.abs(x-m.x)<25&&Math.abs(y-m.y)<20)marks.splice(i,1);
  }
  if(marks.length>=6)marks.shift();
  marks.push({x,y,size,at,spin:Math.floor(3*x+7*y+at*23)&3});
}
export function breakStage(g,z,last){
  const site=g.lane.ruin;
  if(!site||!z.duel.transformed)return;
  const {impact:t}=z;
  const x=z.x===z.ex?z.x:Math.max(Math.min(z.x,z.ex),Math.min(Math.max(z.x,z.ex),z.focus));
  const size=Math.min(236,(81+z.r*1.53)*(last?1.29:1));
  fracture(g,x,z.y,size,t);
  site.fall[1]=Math.min(site.fall[1],t+.045);
  if(last)site.fall[2]=Math.min(site.fall[2],t+.11);
}
