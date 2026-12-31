import {forgeIndex} from './codex.js';

// No extra progression. Preview, saved outfits and automatic boss loadouts
// all look up the school of the weapon actually in the active slot.
export const thresholds=[0,3,8,15,22];
const titles=['기본','청죽','빙정','적룡','금봉'];
export function edgeTier(level){
  for(let i=thresholds.length-1;i>0;i--)if(level>=thresholds[i])return i;
  return 0;
}
export function weaponTier(p){
  if(!p?.forge||!p.wear)return 0;
  return edgeTier(p.forge[forgeIndex(0,p.wear[0])]);
}
export function temperHint(level){
  const n=edgeTier(level),next=thresholds[n+1];
  return titles[n]+(next?' → +'+next+' '+titles[n+1]:' · 최종 외형');
}

// Hand and tip in hundredths of each trimmed cel, before mirror and tilt.
// Rows follow the five facings of the movement sheet. The two lift/cut poses
// on the separate action sheet use the same registration for all three skins.
const grips=[
  [
    [53,81,29,95],[45,78,25,89],[48,76,26,87],[50,77,27,86],[56,49,36,21],[70,68,98,68],
    [51,81,29,95],[45,77,22,89],[45,79,25,91],[44,78,28,88],[44,48,32,16],[67,73,98,75],
    [46,81,19,94],[39,77,16,88],[41,79,25,89],[43,76,27,86],[38,50,28,21],[60,73,98,74],
    [58,81,33,95],[56,77,30,86],[56,77,30,86],[56,77,30,85],[67,46,88,17],[74,63,98,52],
    [75,80,94,97],null,null,null,[78,44,96,16],[72,65,98,55]
  ],[
    [44,83,20,96],[38,76,15,87],[40,74,21,85],[44,76,19,88],[51,47,22,20],[70,70,98,67],
    [44,81,16,96],[35,75,11,87],[38,73,17,84],[41,76,16,89],[45,47,24,14],[65,74,98,80],
    [35,80,13,94],[30,75,8,87],[34,75,15,85],[39,77,16,90],[36,50,24,19],[59,73,98,73],
    [58,80,31,96],[53,75,24,86],[60,74,33,85],[61,76,34,86],[78,42,98,14],[78,65,97,57],
    [75,81,97,98],[71,72,43,82],[70,74,44,82],[72,74,45,84],[84,44,96,15],[80,65,98,55]
  ],[
    [49,76,83,90],[44,72,25,91],[43,71,20,90],[42,69,27,85],[31,48,48,17],[70,66,98,64],
    [48,77,74,90],[39,71,19,87],[40,75,19,90],[42,70,20,84],[33,44,46,15],[67,69,98,76],
    [40,78,60,92],[35,70,16,85],[34,71,17,86],[35,69,17,85],[26,39,38,4],[70,70,98,70],
    [74,77,98,87],[55,71,33,86],[54,71,28,80],null,[70,41,96,16],[74,65,98,53],
    null,[59,69,28,85],null,null,[88,41,96,12],[72,60,98,50]
  ]
];
const cuts={72:[72,51,94,12],73:[67,79,98,96],82:[60,51,79,9],83:[47,73,88,96],
  92:[74,46,93,10],93:[70,77,99,94],102:[66,42,80,9],103:[71,75,98,94],
  122:[71,47,85,10],123:[55,76,82,95]};
const guard=[
  [54,67,82,69],[48,71,80,65],[48,67,80,69],[58,71,84,68],
  [52,69,80,70],[44,68,80,62],[45,67,78,70],[54,71,81,69],
  [41,67,82,68],[36,65,84,61],[37,67,80,65],[44,70,81,69],
  [75,65],[81,63],[73,61],[81,65],[27,66,82,66],[78,59],[73,60],[85,63]
];
const pivots=[0,0,252,507,756];
const glowRows=[0,2,1,0,0];
export function temperedCel(c,atlas,p,skin,paint,punches,time,size,quiet){
  const tier=weaponTier(p),steel=atlas['temper-steel'];
  if(!tier||!steel)return paint;
  const school=forgeIndex(0,p.wear[0]);
  const k=size/69,y0=pivots[tier],height=(pivots[tier+1]??1024)-y0;
  const shine=(x,y,width)=>{
    if(!atlas['impact-wisp']||quiet)return;
    const img=atlas['impact-wisp'],s=img.width/6;
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha*=.54+.22*Math.cos(time*8);
    c.drawImage(img,(1+Math.floor(time*12)%4)*s,glowRows[tier]*s,s,s,x-width*.5,y-width*.5,width,width);
    c.restore();
  };
  return (id,source,sx,sy,sw,sh,x,y,w,h)=>{
    if(paint)paint(id,source,sx,sy,sw,sh,x,y,w,h);
    else c.drawImage(source,sx,sy,sw,sh,x,y,w,h);
    const fists=source===atlas.gauntlets?guard[Math.floor(id/6)*4+id%6]:punches[id];
    if(fists){
      if(school!==5&&source!==atlas.gauntlets)return;
      for(let i=fists.length-2;i>=0;i-=2){
        const u=x+w*fists[i]/100,v=y+h*fists[i+1]/100;
        const width=(i?13:16+tier*.9)*k;
        c.save();c.translate(u,v);c.rotate(id%10===7?.67:-.16);
        if(fists[i]<40)c.scale(-1,1);
        c.drawImage(steel,572,y0/2,196,height/2,-width*.54,-width*.33,width,width*.66);
        shine(width*.19,0,width*1.23);c.restore();
      }
      return;
    }
    const grip=id<30?grips[skin][id]:cuts[id];
    if(!grip)return; // Staffs, palm strikes, kicks and empty hands keep their silhouettes.
    const [u,v,endX,endY]=grip,dx=w*(endX-u)/100,dy=h*(endY-v)/100;
    const dao=school===4;
    const reach=Math.hypot(dx,dy)*(1.12+tier*.12);
    const length=Math.max(28*k,reach*(dao?1.18:1.25));
    c.save();c.translate(x+w*u/100,y+h*v/100);c.rotate(Math.atan2(dy,dx));
    // The hand is already painted on the hilt. Start just beyond the knuckles.
    const width=length*(dao?.827:.80),thick=length*(dao?.38:.49);
    const start=.6*k;
    c.drawImage(steel,dao?317:54,y0/2,dao?253:213,height/2,start,-thick*.50,width,thick);
    if(school===5)c.drawImage(steel,572,y0/2,196,height/2,-7*k,-5*k,15*k,10*k);
    if(!quiet){
      const progress=(time*1.42)%1;
      shine(start+width*(.2+.8*progress),0,(10+3*tier)*k);
      if(tier>2)shine(start+width*.95,dao?-thick*.28:0,18*k);
    }
    c.restore();
  };
}
