// Sample actual presentation intervals, independently of the combat clock.
// Ignore loading stalls. Require sustained recovery before increasing detail.
export function fieldResolution(){
  let tier=0,elapsed=0,frames=0,stable=0;
  return function sample(dt){
    if(!(dt>0)||dt>.15){
      elapsed=frames=stable=0;
      return tier;
    }
    elapsed+=dt;
    frames++;
    if(elapsed>=1.5){
      const fps=frames/elapsed;
      elapsed=frames=0;
      if(fps<45)tier=Math.min(2,tier+1);
      stable=tier&&fps>56?stable+1:0;
      if(stable>=8){tier--;stable=0}
    }
    return tier;
  };
}
export function fieldPixels(width,height,dpr,tier){
  const native=Math.min(dpr,2.5,2480/Math.max(width,height));
  const ratio=Math.min(native,Math.max(1.25,native*(1-.16*tier)));
  return [Math.round(width*ratio),Math.round(height*ratio)];
}
