// Decode and trim one sheet at a time, away from the combat clock.
// Only the alpha channel determines bounds. Copy texels directly from
// the decoded image, never resample or round-trip through getImageData.
function bounds(ctx,width,height,cols,count){
  const pixels=ctx.getImageData(0,0,width,height).data;
  const dx=width/cols,dy=height/Math.ceil(count/cols);
  const cells=[];
  for(let i=0;i<count;i++){
    const x=i%cols*dx,y=Math.floor(i/cols)*dy;
    const left=Math.floor(x),right=Math.ceil(x+dx),top=Math.floor(y),bottom=Math.ceil(y+dy);
    let l=right,r=left,t=bottom,b=top;
    for(let j=top;j<bottom;j++){
      let start=left,end=right;
      const base=4*j*width+3;
      while(start<right&&!pixels[base+4*start])start++;
      if(start===right)continue;
      while(end>start&&!pixels[base+4*(end-1)])end--;
      if(start<l)l=start;
      if(end>r)r=end;
      if(j<t)t=j;
      b=j+1;
    }
    if(b<=t){cells.push(null);continue}
    // Retain a transparent filtering margin, including half-pixel grids.
    l=Math.max(left,l-4);r=Math.min(right,r+4);
    t=Math.max(top,t-4);b=Math.min(bottom,b+4);
    const sx=Math.max(l,x+1),sy=Math.max(t,y+1);
    const w=Math.min(r,x+dx-1)-sx,h=Math.min(b,y+dy-1)-sy;
    cells.push(w<=0||h<=0?null:{l,t,width:r-l,height:b-t,
      sx:sx-l,sy:sy-t,w,h,ox:(sx-x-1)/(dx-2),oy:(sy-y-1)/(dy-2),rw:w/(dx-2),rh:h/(dy-2)});
  }
  return cells;
}

function pack(cells){
  const sorted=cells.filter(Boolean).sort((a,b)=>b.height-a.height);
  if(!sorted.length)return;
  let best=Infinity,result;
  const min=Math.max(...sorted.map(c=>c.width));
  for(let limit=min;limit<=4096;limit+=48){
    const shelves=[],positions=[];
    let w=0,h=0;
    for(const cell of sorted){
      let row=shelves.find(s=>s.x+cell.width<=limit);
      if(!row){
        row={x:0,y:h};shelves.push(row);
        h+=cell.height+2;
      }
      positions.push([row.x,row.y]);
      w=Math.max(w,row.x+cell.width);
      row.x+=cell.width+2;
    }
    if(h<=4096&&w*h<best){
      best=w*h;
      result={w,h,positions,sorted};
    }
  }
  return result;
}
function compact(source,cols,count){
  const {width,height}=source;
  const canvas=new OffscreenCanvas(width,height);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0);
  const cells=bounds(ctx,width,height,cols,count);
  const layout=pack(cells);
  if(!layout||layout.w*layout.h>=width*height*.96)return {image:source};
  canvas.width=canvas.height=1;
  // Separate the CPU bounds pass from the display surface.
  const output=new OffscreenCanvas(layout.w,layout.h);
  const dst=output.getContext('2d');
  for(const [i,cell] of layout.sorted.entries()){
    const [x,y]=layout.positions[i];
    const {l,t,width:w,height:h}=cell;
    dst.drawImage(source,l,t,w,h,x,y,w,h);
    cell.sx+=x;cell.sy+=y;
  }
  return {image:output.transferToImageBitmap(),cells};
}
let queue=Promise.resolve();
self.onmessage=({data:{id,url,cols,count,trim}})=>{
  // Overlap downloads without retaining a whole deck of decoded originals.
  const bytes=fetch(url,{signal:AbortSignal.timeout(30000)}).then(r=>r.ok?r.blob():null).catch(()=>null);
  queue=queue.then(async()=>{
    let source;
    try{
      source=await createImageBitmap(await bytes);
      const {image,cells}=trim?compact(source,cols,count):{image:source};
      self.postMessage({id,image,cells},[image]);
    }catch{
      self.postMessage({id});
    }finally{
      source?.close();
    }
  });
};
