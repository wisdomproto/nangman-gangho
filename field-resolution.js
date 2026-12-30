// Sample actual presentation intervals, independently of the combat clock.
// Ignore loading stalls. Require sustained recovery before increasing detail.
export function fieldResolution(){
  let tier=0,elapsed=0,frames=0,stable=0,stalls=0;
  return function sample(dt){
    if(!(dt>0)||dt>.24){
      elapsed=frames=stable=stalls=0;
      return tier;
    }
    // A single slow frame can be a decode. A run of them needs relief now,
    // including phones that cannot present a frame within 150 ms.
    stalls=dt>=.065?stalls+1:0;
    if(stalls>=4){
      tier=Math.min(3,tier+1);
      elapsed=frames=stable=stalls=0;
      return tier;
    }
    elapsed+=dt;
    frames++;
    if(elapsed>=1.5){
      const fps=frames/elapsed;
      elapsed=frames=0;
      if(fps<45)tier=Math.min(fps<26||tier===3?3:2,tier+1);
      stable=tier&&fps>56?stable+1:0;
      if(stable>=8){tier--;stable=0}
    }
    return tier;
  };
}
export function fieldPixels(width,height,dpr,tier,touch=false){
  // A tall, high-DPI field can fill millions of pixels before a single
  // overlapping effect. Keep the independent HUD and source artwork native.
  const ceiling=touch?Math.min(2.2,Math.sqrt(1500000/(width*height))):2.5;
  const native=Math.min(dpr,ceiling,2480/Math.max(width,height));
  const ratio=Math.min(native,Math.max(1.25,native*(1-.16*tier)));
  return [Math.round(width*ratio),Math.round(height*ratio)];
}
