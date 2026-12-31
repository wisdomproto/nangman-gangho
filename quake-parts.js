// Each piece retains the painter's original texture. Clip the hidden joints
// on the inside of the armour so the shoulder cap and cuff can overlap.
const parts={
  chest:[0,256,248,'M120 0H390V145L347 184L339 225L355 280L347 330L340 363L319 404L287 454L271 505H226L213 457L176 402L160 339L157 268L176 221L161 183L120 143Z'],
  raised:[2,256,249,'M187 0H306L322 77L347 127L334 179L342 237L338 300L319 343L337 369L311 401L277 456L272 502H239L205 432L187 392L162 361L180 327L174 234L175 193L155 146L176 84Z'],
  bent:[5,256,249,'M82 0H437V128L374 179L346 233L357 274L332 347L310 378L301 424L267 489H230L205 433L194 386L178 359L148 267L173 216L87 150Z'],
  shoulder:[0,370,239,'M348 148L372 174L394 203L435 169L444 279L434 285L413 263L387 262L346 247L321 225L335 212Z'],
  bicep:[0,369,254,'M350 221L413 225L433 315L404 347L355 341L341 292Z'],
  cuff:[4,430,302,'M367 318L397 308L446 292L483 283L499 269L502 326L454 398L381 384L349 389L365 342Z'],
  fist:[4,382,439,'M338 386L369 366L406 364L445 384L457 410L456 459L443 501L320 502L305 459L306 430Z']
};

const boxes={chest:[118,0,278,510],raised:[137,0,234,508],bent:[76,0,366,503],
  shoulder:[320,147,126,143],bicep:[340,220,102,128],cuff:[337,265,173,139],fist:[300,354,168,151]};
const sprites=new WeakMap();

// Clip each joint just once, while loading the link. Retire the pieces with
// their source sheet, and avoid full-atlas clips and readbacks during combat.
export function prepareSlam(img){
  if(!img||sprites.has(img))return;
  const kit={};
  for(const [key,[n,ax,ay,d]] of Object.entries(parts)){
    const [left,top,w,h]=boxes[key],src=document.createElement('canvas');
    src.width=w;src.height=h;
    const c=src.getContext('2d',{willReadFrequently:true});
    c.translate(-left,-top);c.clip(new Path2D(d));
    const sw=img.width/3,sh=img.height/2;
    c.drawImage(img,n%3*sw,Math.floor(n/3)*sh,sw,sh,0,0,512,512);
    // Remove the pale matte caught between the locks of hair and taper
    // the smoke below the waist without dulling the eyes or the gold.
    if(!top){
      const frame=c.getImageData(0,0,w,h),pixels=frame.data;
      for(let y=0;y<h;y++)for(let x=0,i=y*w*4;x<w;x++,i+=4){
        if(!pixels[i+3])continue;
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
        if((y>326||y<106||x+left<190||x+left>322)&&r>145&&g>135&&b>152&&b-g<54&&r-g<43)
          pixels[i+3]*=Math.max(0,1-(g-135)/41);
        if(y>368)pixels[i+3]*=Math.max(0,1-(y-368)/116);
      }
      c.putImageData(frame,0,0);
    }
    kit[key]={src,x:left-ax,y:top-ay};
  }
  sprites.set(img,kit);
}

export function part(c,img,key,x,y,rotation=0,sx=1,sy=sx){
  if(!sprites.has(img))prepareSlam(img);
  const piece=sprites.get(img)[key];
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(sx,sy);
  c.drawImage(piece.src,piece.x,piece.y);
  c.restore();
}
