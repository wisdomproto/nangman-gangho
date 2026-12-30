// Use the same impact positions and timestamps as the simulation. The rings
// are a lens over the floor and ground effects, never over actors or the HUD.
export function wavefronts(g,x,y,vw,vh){
  const waves=[];
  if(g.reducedMotion||g.p.screenShake===false)return waves;
  function pulse(p,lift,at,span,reach,strength){
    const u=(g.time-at)/span;
    if(!(u>0&&u<1))return;
    const r=reach*(.07+u*(1.54-.61*u)),w=Math.min(60,reach*.15+11,r*.84);
    const cy=p.y-lift,b=r+w;
    if(p.x+b<x||p.x-b>x+vw||cy+b<y||cy-b>y+vh)return;
    const amp=strength*Math.min(1,u*9)*(1-u*u)**2;
    if(amp>.25)waves.push({x:p.x,y:cy,r,w,amp});
  }
  for(const f of g.fx){
    switch(f.type){
      case 'dragonWave':
        pulse(f,f.lift,f.at,f.duration*.72,f.radius,f.radius*.055);break;
      case 'sun':
        pulse(f,35,f.pulses[0],.24,.85*f.radius,12);
        if(f.pulses.length>1)for(const sun of f.bursts)pulse(sun,35,f.pulses[1],.26,.38*f.radius,8);
        break;
      case 'eruption':
        if(f.stage===7)pulse(f,0,f.at,.41,350,21);
        else if(!f.stage)pulse(f,0,f.at,.28,197,13);
        else pulse(f,0,f.at,.22,f.size*.53,6);
        break;
      case 'finisher':pulse(f,0,f.at,.44,388,25);break;
    }
  }
  return waves;
}

// One bounded snapshot shared by all simultaneous impacts, including the nine
// suns. Each quad shades only the moving band. No CPU pixel readback.
// A tall chain of impacts can span most of a portrait viewport. Budget
// more rows for the lens without allocating a full square 960px buffer.
const width=544,height=960;
const dimensions=`vec2(${width}.0,${height}.0)`;
const vertex=`
  attribute vec2 corner;
  uniform vec4 wave;
  varying vec2 delta,uv;
  void main(){
    delta=corner*(wave.z+wave.w);
    uv=(wave.xy+delta)/${dimensions};
    gl_Position=vec4(uv.x*2.0-1.0,1.0-uv.y*2.0,0.0,1.0);
  }`;
const fragment=`
  precision highp float;
  uniform sampler2D floorMap;
  uniform vec4 wave;
  uniform vec2 bounds;
  uniform float power;
  varying vec2 delta,uv;
  void main(){
    float d=length(delta);
    float s=(d-wave.z)/wave.w;
    if(abs(s)>=1.0)discard;
    float crest=1.0-smoothstep(0.0,1.0,abs(s));
    vec2 dir=delta/max(1.0,d);
    vec2 offset=dir*power*crest/${dimensions};
    vec2 texel=clamp(uv-offset,0.5/${dimensions},bounds);
    vec3 color=texture2D(floorMap,texel).rgb;
    // Light compresses on the leading edge and falls away behind the crest.
    color+=vec3(1.0,.94,.79)*s*crest*power/wave.w*.62;
    float opacity=(1.0-smoothstep(.58,1.0,abs(s)))*min(1.0,6.0*power/wave.w);
    gl_FragColor=vec4(color*opacity,opacity);
  }`;

let gpu,copy;
function surface(){
  const el=document.createElement('canvas');
  el.width=width;el.height=height;
  return el;
}
function build(gl){
  const program=gl.createProgram();
  for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,code);gl.compileShader(shader);
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);return null;
  }
  gl.useProgram(program);
  const slot=gl.getAttribLocation(program,'corner');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot,2,gl.FLOAT,false,0,0);
  const tex=gl.TEXTURE_2D;
  gl.bindTexture(tex,gl.createTexture());
  gl.texImage2D(tex,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,edge,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const wave=gl.getUniformLocation(program,'wave'),power=gl.getUniformLocation(program,'power');
  const bounds=gl.getUniformLocation(program,'bounds');
  return (c,waves,x,y,w,h,scale)=>{
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.texSubImage2D(tex,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,copy.canvas);
    gl.uniform2f(bounds,(w*scale-.5)/width,(h*scale-.5)/height);
    for(const p of waves){
      gl.uniform4f(wave,(p.x-x)*scale,(p.y-y)*scale,p.r*scale,p.w*scale);
      gl.uniform1f(power,p.amp*scale);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    c.drawImage(gl.canvas,0,0,w*scale,h*scale,x,y,w,h);
  };
}

export function prepareRefraction(){
  if(gpu!==undefined)return;
  const canvas=surface();
  const gl=canvas.getContext('webgl',{antialias:false,depth:false,stencil:false});
  gpu=gl?build(gl):null;
  if(gl){
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null});
    canvas.addEventListener('webglcontextrestored',()=>{gpu=build(gl)});
  }
}

// With GPU effects disabled by the browser, magnify a feathered annulus
// rather than drawing an opaque circle or reading pixels on the CPU.
function fallback(c,p,x,y,sx,sy){
  const extent=p.r+p.w,n=Math.min(384,Math.ceil(extent*2*sx)),mid=n/2;
  const sample=extent*p.r/(p.r+p.amp);
  copy.clearRect(0,0,n,n);
  copy.drawImage(c.canvas,(p.x-x-sample)*sx,(p.y-y-sample)*sy,2*sample*sx,2*sample*sy,0,0,n,n);
  const mask=copy.createRadialGradient(mid,mid,mid*(p.r-p.w)/extent,mid,mid,mid);
  mask.addColorStop(0,'transparent');mask.addColorStop(.5,'#000');mask.addColorStop(1,'transparent');
  copy.globalCompositeOperation='destination-in';copy.fillStyle=mask;copy.fillRect(0,0,n,n);
  copy.globalCompositeOperation='source-over';
  c.save();c.globalAlpha=Math.min(1,5*p.amp/p.w);
  c.drawImage(copy.canvas,0,0,n,n,p.x-extent,p.y-extent,2*extent,2*extent);
  c.restore();
}
export function refract(c,g,x,y,vw,vh){
  const waves=wavefronts(g,x,y,vw,vh);
  if(!waves.length)return;
  prepareRefraction();
  copy??=surface().getContext('2d');
  const sx=c.canvas.width/vw,sy=c.canvas.height/vh;
  if(!gpu){
    for(const p of waves)fallback(c,p,x,y,sx,sy);
    return;
  }
  let l=x+vw,r=x,top=y+vh,b=y;
  for(const p of waves){
    const d=p.r+p.w+2;
    l=Math.min(l,p.x-d);r=Math.max(r,p.x+d);
    top=Math.min(top,p.y-d);b=Math.max(b,p.y+d);
  }
  l=Math.max(l,x);top=Math.max(top,y);
  const w=Math.min(r,x+vw)-l,h=Math.min(b,y+vh)-top;
  const scale=Math.min(sx,sy,width/w,height/h);
  if(w*scale<2||h*scale<2)return;
  copy.drawImage(c.canvas,(l-x)*sx,(top-y)*sy,w*sx,h*sy,0,0,w*scale,h*scale);
  gpu(c,waves,l,top,w,h,scale);
}
