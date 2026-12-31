import {skipped} from './field-performance.js';
import {swordColors} from './prism.js';
import {chiefColors} from './chiefs.js';
import {enemyColors} from './keepers.js';
import {tint} from './technique-effects.js';
import {clamp} from './terrain.js';
import {blinkId,seekerId,techniques} from './codex.js';

// The light travels with the same points as the combat art. Coalesce
// neighbouring sparks so a packed group does not turn the ground white.
const colors=['#37f6ff','#ffce74','#419bff','#ff852e','#ffc53e','#429aff','#d775ff','#56ffc0','#37ffe4','#ffe485','#ba63ff','#40d7ff',
  '#86fff1','#78b8ff','#f7adff','#ff699c','#91ffff','#ffc952'];
const hostile=['#ff5039','#ff5b33','#ea50ff','#ff8733','#ff3339'];
const unit=v=>clamp(v,0,1);
function lamps(g,limit=8){
  const lights=[],h=g.hero;
  const add=(x,y,color,r,force)=>{
    if(force<.045)return;
    const prev=lights.find(l=>l.color===color&&Math.hypot(l.x-x,l.y-y)<.5*Math.max(l.r,r));
    if(prev){
      if(force>prev.force){prev.x=x;prev.y=y;prev.force=force}
      prev.r=Math.max(r,prev.r);return;
    }
    lights.push({x,y,color,r,force});
  };
  for(const f of g.fx){
    if(f.type==='text'||f.type==='fade'||f.type==='ashes'||f.type==='coin'||skipped(f))continue;
    const a=g.time-f.at,k=unit(a/f.duration),pulse=Math.sin(Math.PI*k);
    const dir=f.dir||0,projection=(dist,tint,r,s)=>add(f.x+Math.cos(dir)*dist,f.y+Math.sin(dir)*dist,tint,r,s);
    switch(f.type){
      case 'tempest':add(f.x,f.y,'#ffb734',335,.84*pulse);break;
      case 'blink':
        projection(f.len*unit(a/techniques[blinkId].wind),colors[blinkId],156,.73*(1-k));break;
      case 'seeker':
        if(!f.done)add(f.x,f.y,colors[seekerId],106,.52*(1-k));break;
      case 'rite':
        if(!f.done&&!f.accent)add(f.x,f.y,tint(f.id)||'#ffd387',f.size*.59,f.aim?.53:.92*pulse);
        break;
      case 'whirlwind':add(f.x,f.y-48,'#39eaba',162,.73*pulse);break;
      case 'volley':{
        const charge=f.launched?unit(1-(g.time-f.launched)/.22):unit(a/.4);
        add(f.x,f.y-165,'#18ebca',220,.84*charge);
        break;
      }
      case 'swordHit':add(f.x,f.y-18,'#ffcf43',f.size*(f.final?1.1:.77),.96*(1-k));break;
      case 'finisher':add(f.x,f.y,'#ffbf43',231,1.12*(1-unit(k/.64))**2);break;
      case 'eruption':add(f.x,f.y,'#ff5e19',f.size*.67,.77*(1-k));break;
      case 'icePillar':add(f.x,f.y,'#60dfff',f.size*.8,.79*pulse);break;
      case 'bolt':add(f.x,f.y,'#abaaff',f.size*.56,.95*pulse);break;
      case 'contact':{
        const col=f.kind===2?swordColors[f.index]:colors[f.kind]||tint(f.kind)||colors[0];
        add(f.x,f.y,col,f.size*1.7,.71*(1-k));break;
      }
      case 'cut':add(f.endX??f.x,f.endY??f.y,colors[0],145,.56*(1-k));break;
      case 'gather':{
        const j=unit(a/f.action.wind),strength=j*(1-unit((a-f.action.wind)/(.74*f.action.hold)));
        if(f.id===44){add(h.x,h.y,'#ff8232',124,.52*strength);break}
        const d=f.id===3||f.id===50?0:32;
        add(f.x+d*Math.cos(f.action.a),f.y+d*Math.sin(f.action.a),f.id===2?'#ffdf87':colors[f.id]||tint(f.id),166,.93*strength);break;
      }
      case 'charge':if(f.id>=0)add(f.x,f.y,colors[f.id],115,.57*k);break;
      case 'plum':add(f.x,f.y,colors[15],123,.76*pulse);break;
      case 'crush':add(f.x,f.y,colors[17],f.size,.98*pulse);break;
      case 'sweep':projection(f.size*.58,colors[12],f.size,.62*pulse);break;
      case 'taiji':add(f.x,f.y,colors[0],f.size*.65,.72*pulse);break;
      case 'palm':projection(Math.min(f.length,a*1180),colors[13],121,.7*pulse);break;
      case 'flower':add(f.x,f.y,colors[15],152,.62*pulse);break;
      case 'inkCut':add(f.x,f.y,colors[1],f.radius*.66,.48*pulse);break;
      case 'beam':{
        const col=f.id===2?swordColors[f.index]:tint(f.id);
        if(f.lock)add(f.lock.x,f.lock.y,col,112+12*f.count,.82);
        else add(f.ray.x+f.ux*f.front,f.ray.y+f.uy*f.front,col,99,pulse*.64);
        if(!f.index)add(f.ray.x,f.ray.y,f.id===2?'#ffdf87':col,128,pulse*.48);break;
      }
      case 'dragon':{
        const hit=f.impactAt!==undefined;
        add(f.x,f.y,colors[4],hit?288:167,hit?1-unit((g.time-f.impactAt)/.37):.56+.37*(f.progress||0));
        if(!hit&&f.path.length>9){
          const back=f.path[Math.floor(f.path.length*.46)];
          add(back.x,back.y+34,colors[4],149,.7*pulse);
        }
        break;
      }
      case 'sun':{
        const hit=f.pulses.at(-1);
        const flash=hit===undefined?0:1-unit((g.time-hit)/.18);
        // The outgoing suns carry the flash at their own impact points.
        add(f.x,f.y,colors[3],f.radius*1.35,.41*pulse+(f.pulses.length>1?.16:.57)*flash);break;
      }
      case 'sunder':add(f.x,f.y,colors[4],254,1-k);break;
      case 'inner':
        if(f.row===2)projection(Math.min(561,a*1000),colors[7],175,.88*pulse);
        else add(f.follow?h.x:f.x,f.follow?h.y:f.y,colors[f.row+5],f.size*.83,f.row===3?.45*pulse:.78*pulse);
        break;
      case 'danger':add(f.x,f.y,f.raider?.color??enemyColors[f.region]??hostile[0],f.size*1.64,.77*(1-k));break;
    }
  }
  if(g.lane)for(const z of g.lane.hazards){
    if(g.time<z.at)continue;
    const s=z.hit?1-(g.time-z.impact)/z.duration:.34*(g.time-z.at)/(z.impact-z.at);
    const hue=z.raider?.color??(z.keeper?enemyColors[z.keeper.map]:z.duel?chiefColors[z.duel.map]??['','#79caff','#ff7730','#b367ff'][z.duel.path]:hostile[z.id]);
    add(z.x,z.y,hue,z.r*3.55,s);
    if(z.ex!==z.x)add((z.x+z.ex)*.5,z.y,hue,222,s);
  }
  const rock=g.arena?.rock;
  if(rock?.raider&&!rock.done){
    const a=unit((g.time-rock.at)/(rock.impact-rock.at));
    add(rock.x,rock.y,rock.raider.color,140,a*.6);
    if(rock.source.hp>0)add(rock.source.x,rock.source.y,rock.raider.color,101,a*.75);
  }
  const top=lights.sort((a,b)=>b.force-a.force).slice(0,limit);
  if(g.reducedMotion)for(const l of top)l.force*=.5;
  return top;
}
const pools=new Map();
function lightPool(color){
  if(pools.has(color))return pools.get(color);
  const p=document.createElement('canvas');p.width=p.height=256;
  const c=p.getContext('2d'),gradient=c.createRadialGradient(128,128,0,128,128,128);
  gradient.addColorStop(0,'#fffbd3ba');gradient.addColorStop(.26,color+'89');
  gradient.addColorStop(.67,color+'39');gradient.addColorStop(1,color+'00');
  c.fillStyle=gradient;c.fillRect(0,0,256,256);pools.set(color,p);return p;
}
function illuminate(c,lights){
  if(!lights.length)return;
  c.save();
  for(const l of lights){
    const p=lightPool(l.color),r=l.r;
    c.globalAlpha=l.force*.76;
    c.drawImage(p,l.x-r,l.y-r*.72,2*r,r*1.44);
  }
  c.restore();
}
function layer(){
  const el=document.createElement('canvas');el.width=el.height=512;
  return el.getContext('2d');
}
let paint,mask;
// Work inside the actual sprite alpha. Subtract a shifted silhouette for
// the light-facing rim. The temporary layers are reused across all actors.
function figure(c,lights,x,y,height,foot,air,flash,draw,corruption=0){
  let key=null,strength=0;
  for(const l of lights){
    const d=Math.hypot(x-l.x,y-l.y);
    const power=l.force*unit(1-d/(l.r+foot));
    if(power>strength){strength=power;key=l}
  }
  const angle=key?Math.atan2(key.y-y-height*.28,key.x-x):0;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const size=foot*(1-.39*unit(air/54));
  c.save();c.fillStyle='#351f30';c.globalAlpha*=.26*(1-.35*unit(air/54));
  c.beginPath();c.ellipse(x-dx*strength*foot*.48,y-dy*strength*foot*.22,size*(1+.43*strength),size*.31,angle*.14,0,2*Math.PI);c.fill();
  c.restore();
  c.save();c.translate(x,y-air);
  if(strength<.08&&!flash&&!corruption){draw(c);c.restore();return}
  // The mask is already sized to the output scale. Building a new mipmap
  // from two changing scratch canvases for every impact stalls dense volleys.
  c.imageSmoothingQuality='low';
  paint??=layer();mask??=layer();
  // Match the mask to the on-screen actor. Oversampling dozens of small
  // enemies at 2.2x costs up to five times as many pixels on a 1x screen.
  const d=Math.min(2.2,510/(height*2.75),Math.max(1,c.getTransform().a));
  const w=Math.ceil(height*2.75*d),px=w*.5,py=w*.72;
  paint.clearRect(0,0,w,w);
  paint.save();paint.translate(px,py);paint.scale(d,d);draw(paint);paint.restore();
  if(corruption){
    // Colour the painted silhouette only. Leave the road and hit markers clear.
    const wash=paint.createLinearGradient(0,py-height*d,0,py);
    wash.addColorStop(0,'#ff287b39');wash.addColorStop(.43,'#39013863');wash.addColorStop(1,'#870949bc');
    paint.save();paint.globalCompositeOperation='source-atop';paint.globalAlpha=corruption;
    paint.fillStyle=wash;paint.fillRect(0,0,w,w);paint.restore();
  }
  if(strength>=.08){
    const color=key.color,step=d*(1.6+strength*1.55);
    mask.clearRect(0,0,w,w);
    mask.save();
    mask.drawImage(paint.canvas,0,0,w,w,0,0,w,w);
    mask.globalCompositeOperation='destination-out';
    mask.drawImage(paint.canvas,0,0,w,w,-dx*step,-dy*step,w,w);
    mask.globalCompositeOperation='source-in';mask.fillStyle=color;mask.fillRect(0,0,w,w);
    mask.restore();
    // Tint only the side facing the closest strong light.
    paint.save();paint.globalCompositeOperation='source-atop';
    const cx=px,cy=py-height*d*.52;
    const gradient=paint.createLinearGradient(cx,cy,cx+dx*w*.19,cy+dy*w*.19);
    gradient.addColorStop(0,color+'1b');gradient.addColorStop(1,color+'e2');
    paint.globalAlpha=strength*.76;paint.fillStyle=gradient;paint.fillRect(0,0,w,w);
    paint.restore();
    c.save();c.globalAlpha*=Math.min(1,strength*1.25);
    c.drawImage(mask.canvas,0,0,w,w,(-px+dx*step*.56)/d,(-py+dy*step*.56)/d,w/d,w/d);
    paint.save();paint.globalAlpha=unit(.18+strength*1.58);
    paint.globalCompositeOperation='screen';paint.drawImage(mask.canvas,0,0,w,w,0,0,w,w);
    paint.restore();
    c.restore();
  }
  if(flash){
    paint.save();paint.globalCompositeOperation='source-atop';paint.globalAlpha=flash*.7;
    paint.fillStyle='#fffcdd';paint.fillRect(0,0,w,w);paint.restore();
  }
  c.drawImage(paint.canvas,0,0,w,w,-px/d,-py/d,w/d,w/d);
  c.restore();
}

export {lamps,illuminate,figure,lightPool};
