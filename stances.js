// Each row in a stance atlas has six drawings. Positive and zero indices
// select the new poses. Negative indices borrow a transition from the
// original actor sheet, e.g. -8 is the third frame of the leap.
// Impacts alternate with the in-between gestures on the combat clock.
// One entry per distinct time, even when several targets light up together.
export const masterStance=path=>'stance-master-'+path;
export const chiefStance=map=>'stance-chief-'+(map+1);
export const keeperStance=map=>'stance-keeper-'+(map+1);
const move=(ready,hits,finish,drive=7,lift=0)=>({ready,hits,finish,drive,lift});

const masters=[
  {
    설월참:move([-1,-2,9],[-3],[-4,-5],10),
    쇄빙낙검:move([-6,-7,-8,-9,-10],[-11],[7,6],5),
    유성섬:move([-18,0,1],[2],[-22,-23],13,12),
    칠성검우:move([3,12,4],[5,3,13,4,14],[5,3],3),
    빙하개벽:move([0,6,-8,6],[7,8,8,8,7,7,8,7,14],[7,6],3),
    학익쌍섬:move([9,0,1],[10,9,11],[0,-23],11,27),
    청뢰삼절:move([12,3,13],[14,13,5,4,14],[5,12],6),
    빙봉출운:move([12,15,17],[16,15,-16],[-17,3],6,16),
    천봉검진:move([18,19,12],[20,19,5,12,20,19,13,4,14],[20,6],4),
    만리설천:move([19,18,21,22],[16,15,13,4,5,12,16,22,13,4,5,19,20,21,22,9,23],[0,3],7,30)
  },{
    화운권:move([-1,-2,3],[-3],[-4,-5],12),
    진악추:move([-6,-7,-8,-9,-10],[-11],[20,2],5),
    비룡각:move([-18,0,-20],[1],[-22,2],11,36),
    홍련장:move([-13,3,13],[4,3,5],[4,3],8),
    산맥붕괴:move([6,7,23],[8,8,8,8,8,20,20,8,8],[2,6],3),
    연환비각:move([-18,0,9],[10,9,11],[0,2],10,39),
    적룡관일:move([-13,12,13],[14,13,14],[-16,13],7),
    염왕포효:move([6,15,16],[17,15,16],[15,3],9),
    천화유성:move([18,19,23],[20,18,5,18,8],[2,3],6),
    용호진천:move([15,21,16],[22,15,17,12,14,7,8],[20,2],9,21)
  },{
    그믐베기:move([-1,6,-2],[-3],[-4,-5],10),
    월영보:move([-18,0,1],[2],[8,-23],13,15),
    잔월낙하:move([-6,-7,-8,-9,17],[-11],[23,0],5),
    단혼연무:move([3,9,5],[4,6,8],[0,6],7),
    쌍월회귀:move([6,0,1],[8,7,22],[2,-23],11,21),
    자전쇄혼:move([9,3,10],[11,10,4,5,11],[6,9],5),
    삼경분신:move([12,3,13],[14,12,4,13,14],[13,12],4),
    야오비상:move([0,15,16],[17,21,23],[0,6],10,42),
    혈월십자:move([6,5,18],[19,6,20,18,8,10,11],[23,0],8),
    무영야행:move([3,13,21],[1,7,22,21,17,7,20,18,23],[15,0],12,25)
  }
];

const chiefs=[
  {
    '산채 돌진':move([6,0,1],[2],[11,0],13,17),
    흑풍회도:move([6,7,3],[4],[5,6],8),
    흑풍쌍참:move([0,6,7],[8,9,10],[11,6],10,18)
  },{
    청류격:move([0,1],[2],[3,0],10),
    역류파:move([0,3,4],[5],[2,0],6),
    쌍룡역류:move([0,6,7],[8,[9,10],11],[5,0],8)
  },{
    '철퇴 내려찍기':move([0,1,9],[2],[7,0],6),
    '장궤의 호통':move([6,3],[4,3,5],[4,3],4),
    파산철퇴:move([6,1,8],[7,6,2],[7,6],7),
    천근붕산:move([0,8,9,10],[11,2,7,10,11],[2,6],6)
  },{
    접선무:move([0,1,2],[5,1,4],[5,0],5),
    비연회귀:move([0,6,3],[4,7,5],[4,0],10,20),
    환영탈춤:move([0,1,6],[7,8,2],[6,1],5),
    천면분신:move([0,9,10],[11,9,2,1,8],[9,0],4,23)
  },{
    산군연타:move([5,0,3],[1,4,2],[3,0],10),
    대지진동:move([6,7,19],[8,8,9,9,11,11,8,8,9],[11,6],3),
    철산고:move([12,13,16],[14],[17,15],12),
    금강웅왕:move([18,19,7],[20,9,10],[5,0],6),
    패왕진각:move([18,7,19],[20,21,22,10,23],[9,18],7)
  },{
    해일참:move([0,3,1],[2],[5,6],9),
    회선쇄:move([6,1,7],[8,9,10],[11,0],12,18),
    폭풍낙뢰:move([12,16,13],[14,4,15,12,17],[11,6],6),
    쇄혼회류:move([6,18,3],[19,21,20],[11,0],9),
    철쇄용권:move([0,18,22],[19,[21,22],23,4,5,13,14],[11,6],9)
  },{
    독영분신:move([0,1,9],[2,0,10,1,2],[9,0],4),
    자전독침:move([0,3,4],[5,4,10,3,5],[9,0],6),
    귀영보:move([1,6,7],[8],[11,6],11,16),
    독연장:move([9,1,6],[10,9,11],[6,9],9),
    청사독무:move([12,13,16],[14,15,17],[14,12],5),
    만독귀심:move([18,20,21],[19,20,22,15,16,22,23],[18,12],5,19)
  },{
    빙하연섬:move([15,0,1],[2,15,17],[16,0],11,17),
    서릿발:move([12,3,21],[5,5,5,4,4,4,5,5,12],[4,0],4),
    칠성빙검:move([9,6,7],[8,6,13,7,8],[11,9],4),
    만년설벽:move([9,18,10],[11,10,8,9,11,10,13,7,12],[5,9],4),
    설랑검우:move([9,0,12],[13,15,14,13,17,7,8],[11,9],7),
    설령검옥:move([10,18,19,20],[13,14,17,15,8,10,20,3,22,21,23],[5,0],6,25)
  },{
    월영삼절:move([0,15,1],[2,0,11,1,8],[5,0],7),
    낙월:move([5,3,4,12],[5],[8,0],5),
    자전마광:move([0,6,7],[8,6,19,7,8],[18,0],5),
    반월귀참:move([12,9,3],[10,9,11],[5,0],10,21),
    적월십자:move([15,1,12],[13,1,14,12,2,7,8],[5,0],9),
    흑월식:move([15,16,17],[19,0,2,1,8],[18,0],6,16),
    혈월무간:move([18,15,17],[16,20,2,9,21,12,13,22,23],[5,0],7,24)
  },{
    마염관일:move([12,0,1],[2,1,2],[20,0],6),
    멸혼보:move([3,9,4],[5,3,4],[5,3],11,23),
    겁화유성:move([6,7,9],[8,6,17,7,11],[8,0],6),
    마룡진각:move([12,9,10],[11,11,8,8,8,11,11,11,17],[11,3],4),
    무간폭렬:move([0,12,13],[14,21,20],[13,12],9),
    적뢰삼겁:move([12,15,16],[17,16,20,7,17],[8,15],5),
    천마강림:move([12,18,19],[20,6,8,0,2],[1,12],6,17),
    천마멸세:move([15,18,22],[19,[21,6],8,16,17,13,20,[0,1],2,[7,22],23],[11,12],8,24)
  }
];

// The two techniques of each gate keeper. Movement across the lane and
// dive height still come from advanceKeeper, including both halves of a pass.
const keepers=[
  [move([0,1],[2],[1,0],12,11),move([4,3],[5,3,4],[3,0],6,16)],
  [move([3,0],[1,0,2],[1,3],4),move([0,3],[4,5,4,3,4],[5,3],8)],
  [move([0,1],[2,4,5],[3,0],7),move([3,4],[5,4,5,3,5],[4,0],4)],
  [move([0,2],[1,0,2],[0,3],4),move([3,4],[5,3,1,2,1],[0,5],10)],
  [move([3,0,1],[2,3,4],[3,5],6),move([3,4],[5,3,5],[2,3],9)],
  [move([0,1],[2,3,4],[3,0],7),move([3,4],[5,4,5,0,2],[3,4],6)],
  [move([0,3],[1,0,2],[5,0],4),move([0,3],[4,5,4,3,4],[5,0],5)],
  [move([3,0,1],[2,2,5,3,5],[2,3],5),move([3,4],[5,3,5,4,3,4,5,3,5],[3,2],4)],
  [move([0,1],[2,0,2,1,2,1,5],[2,0],6),move([0,3],[4,3,4,1,5],[2,0],8)],
  [move([0,1],[2,0,1,0,2],[0,3],5),move([3,5],[4,3,5,1,2],[0,3],10)]
];
const tower=[
  [move([0,3,1],[2],[5,0],6),move([0,5,3],[4],[5,0],11)],
  [move([6,9,7],[8],[7,6],4,12),move([6,8,9],[10],[11,6],10)],
  [move([12,17,13],[14],[15,12],6),move([12,13,15],[16],[17,12],10)],
  [move([18,19,20],[21],[20,18],5,14),move([18,19,21],[22],[23,18],10)]
];
const lion=move([0,1,3,2],[4],[5,0],10),leopard=move([0,1],[2],[3,4,5],9);

// Charge point relative to the foot pivot, measured in percent of body
// height. Follow the weapon or palm even during a second wind-up.
const masterHands=[
  [[20,8],[26,35],[64,26],[29,46],[1,72],[35,35],[6,37],[13,30],[4,30],[0,44],[34,61],[43,11],[6,41],[23,84],[31,15],[3,48],[45,48],[28,66],[0,17],[0,39],[30,38],[37,41],[40,67],[42,14]],
  [[3,40],[58,33],[4,4],[0,32],[48,52],[12,15],[23,47],[0,65],[0,5],[35,48],[54,52],[22,68],[-18,31],[5,40],[47,44],[0,50],[35,28],[49,34],[-15,61],[15,64],[5,5],[39,53],[48,46],[5,8]],
  [[13,0],[48,39],[28,12],[0,47],[45,51],[-5,61],[-23,44],[31,38],[37,13],[5,41],[-9,72],[17,9],[6,44],[2,31],[46,37],[1,0],[44,60],[39,14],[-16,66],[26,13],[37,58],[42,10],[35,40],[2,4]]
];
const chiefHands=[
  [[-38,12],[-28,53],[53,32],[9,76],[32,14],[37,7],[0,24],[27,58],[45,44],[-26,26],[46,36],[31,5]],
  [[41,30],[-29,41],[52,37],[42,10],[41,3],[43,79],[-2,94],[12,85],[16,3],[-26,43],[-25,46],[49,69]],
  [[41,21],[-10,88],[42,13],[30,42],[26,52],[41,41],[-36,31],[54,32],[-21,99],[-20,85],[12,6],[0,6]],
  [[13,38],[1,39],[-17,66],[-18,80],[20,12],[45,18],[-26,80],[26,49],[0,22],[13,45],[35,39],[39,47]],
  [[18,42],[49,49],[31,82],[24,50],[43,39],[0,39],[20,23],[0,90],[6,6],[4,15],[0,55],[19,3],[19,44],[34,35],[30,37],[19,21],[29,46],[23,4],[16,30],[23,56],[6,4],[27,31],[29,6],[21,10]],
  [[1,24],[-16,58],[54,34],[-29,27],[2,90],[45,8],[-24,21],[28,47],[54,25],[-25,29],[-36,39],[27,14],[32,69],[-10,79],[22,6],[37,39],[18,57],[41,0],[31,31],[42,39],[36,43],[-23,17],[7,83],[49,27]],
  [[3,41],[4,44],[39,44],[16,61],[19,76],[41,9],[12,15],[31,35],[47,39],[-20,48],[42,49],[40,39],[10,37],[22,58],[25,5],[17,39],[-35,58],[-14,21],[10,21],[37,42],[0,40],[0,32],[29,70],[0,4]],
  [[-29,40],[41,29],[49,7],[8,87],[19,13],[0,28],[30,62],[12,79],[30,34],[27,32],[0,48],[37,43],[1,1],[40,51],[34,29],[-25,45],[41,13],[49,41],[4,44],[5,41],[3,87],[-11,74],[42,1],[25,0]],
  [[20,40],[33,48],[43,42],[23,33],[10,72],[31,6],[31,44],[5,76],[33,5],[-24,43],[7,63],[48,42],[-21,44],[46,13],[25,72],[0,39],[43,44],[38,43],[0,21],[35,42],[-17,65],[37,41],[35,21],[10,9]],
  [[-17,31],[0,40],[44,48],[6,4],[54,43],[47,44],[-15,72],[15,85],[10,19],[20,42],[8,35],[16,2],[0,45],[27,30],[48,28],[10,55],[24,85],[17,6],[2,37],[38,46],[41,45],[4,44],[30,63],[0,1]]
];
const masterSize=[226,237,211],chiefSize=[191,195,199,214,198,212,230,202,213,231];
const keeperSize=[191,200,213,218,217,185,223,201,221,213];
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const arc=x=>Math.sin(Math.PI*clamp(x));

// Attack silhouettes lead contact by two frames. Short impacts share
// a planted pose, longer gaps give the actor time to draw back again.
function sample(plan,a,t,hit,beats,release){
  const {ready,hits,finish,drive,lift}=plan;
  const wind=hit-a.at,lead=Math.min(.038,wind*.11);
  const elapsed=t-a.at,u=clamp(elapsed/wind);
  if(elapsed<Math.min(.065,wind*.09)||t>=release-.045)return null;
  let index=0;
  while(index+1<beats.length&&t>=beats[index+1]-lead)index++;
  const dt=t-beats[index],next=beats[index+1],last=beats.at(-1);
  const between=next-beats[index];
  let cell;
  if(t<hit-lead){
    // Save the weight transfer for the end of the tell.
    const k=clamp((u-.10)/.84);
    cell=ready[Math.min(ready.length-1,Math.floor(k*ready.length))];
  }else if(next!==undefined){
    const recoil=Math.min(.17,between*.45);
    cell=hits[2*index+Number(dt>recoil)];
    // A turn or two-handed gather needs two drawings between blows.
    if(Array.isArray(cell))cell=cell[Number(dt>(recoil+between-lead)/2)];
  }else{
    const fraction=dt/(release-last);
    cell=fraction<.33?hits.at(-1):finish[Math.min(finish.length-1,Math.floor((fraction-.33)*finish.length/.54))];
  }
  const pulse=arc((dt+lead)/Math.min(.222,(next??release)-beats[index]));
  const pull=arc(u),thrust=pulse*(index%2?.86:1);
  const lean=-.065*pull+.085*thrust;
  const x=drive*(thrust-.58*pull);
  let air=0;
  if(a.jump){
    const k=clamp((u-.19)/.81);
    air=(a.grand?134:104)*(a.map==null?1:.73)*4*k*(1-k);
  }else if(a.rush){
    // Track the actual dash leg. The last beat of eclipse is on foot.
    for(const leg of a.legs)air+=lift*arc((t-leg.when+.165)/.32);
  }else if(lift){
    air=lift*ease((u-.33)/.43)*(1-ease((t-last+.29)/.33));
  }
  return {cell,air,lean,x};
}

export function duelStance(a,t,atlas){
  const master=a.map==null,i=master?a.path-1:a.map;
  const sheet=master?masterStance(a.path):chiefStance(i);
  const plan=(master?masters:chiefs)[i]?.[a.art.name];
  if(!plan||!atlas[sheet])return null;
  const m=sample(plan,a,t,a.impact,a.beats,a.until);
  if(!m)return {row:0,frame:0,x:0,lean:0,air:0};
  if(m.cell<0)return {...m,row:Math.floor(-m.cell/6),frame:-m.cell%6};
  return {...m,sheet,row:Math.floor(m.cell/6),frame:m.cell%6,
    height:(master?masterSize:chiefSize)[i],hand:(master?masterHands:chiefHands)[i][m.cell]};
}

export function regionalStance(e,t,atlas){
  const a=e.cast,r=e.raider;
  if(!a||e.frozen>t||e.bound>t)return null;
  let sheet,plan,height,hit=a.impact,until=a.until;
  if(a.signature==='keeper'){
    sheet=keeperStance(a.map);height=keeperSize[a.map];plan=keepers[a.map][a.move];
  }else if(r?.kind==='xp'){
    sheet='stance-tower';height=227;plan=tower[r.row][Number(a.signature===4)];
    until=hit+.36;
  }else if(r?.kind==='gold'&&r.row===3){
    sheet='stance-gold';height=210;plan=lion;until=hit+.21;
  }else if(r?.kind==='chase'&&r.row===3){
    sheet='stance-chase';height=205;plan=leopard;hit=a.release;until=e.flight.at;
  }
  if(!plan||!atlas[sheet])return null;
  const gestures=a.gestures??a.beats??[hit];
  const m=sample(plan,a,t,gestures[0],gestures,Math.min(until,gestures.at(-1)+.36));
  if(!m)return {idle:true};
  return {...m,sheet,height,row:Math.floor(m.cell/6),frame:m.cell%6};
}

// Low recovery poses in each boss's own atlas. The last frame is not
// always grounded (several keepers finish their last move in midair).
const lowChief=[11,8,11,8,17,14,23,23,23,23],lowKeeper=[0,2,5,5,2,2,4,2,5,2];
// Four columns and two rows. Each body is anchored on the same foot line
// rather than scaled to its bounding box (a crouch really gets shorter).
const furyHeights=[250,260,266,265,281,279,284,279,266,275];
export function furyCell(c,atlas,map,frame,dir,size){
  const pic=atlas['fury-'+(map+1)];
  if(!pic)return false;
  const w=pic.width/4,h=pic.height/2,s=size*(map<5?1.11:1.23)/furyHeights[map];
  c.save();c.scale(s*dir,s);
  c.drawImage(pic,frame%4*w,(frame>>2)*h,w,h,-w*.5,-h+11,w,h);
  c.restore();
  return true;
}
export function chiefCell(c,atlas,e,n,dir){
  const i=e.chief.map,sheet=chiefStance(i);
  if(e.fury&&furyCell(c,atlas,i,n===lowChief[i]?3:7,dir,e.size))return true;
  if(!atlas[sheet])return false;
  drawStance(c,atlas,{sheet,height:chiefSize[i],row:Math.floor(n/6),frame:n%6},e.size,dir);
  return true;
}
export function kneel(c,atlas,e,dir){
  if(e.chief)return chiefCell(c,atlas,e,lowChief[e.chief.map],dir);
  const i=e.region,sheet=keeperStance(i);
  if(!atlas[sheet])return false;
  const n=lowKeeper[i];
  drawStance(c,atlas,{sheet,height:keeperSize[i],row:Math.floor(n/6),frame:n%6},e.size,dir);
  return true;
}

// All sheets share the same sole anchor, including airborne cels.
export function drawStance(c,atlas,m,size,dir){
  const img=atlas[m.sheet],w=img.width/6,h=w*288/352;
  const s=352/w*size/m.height;
  c.save();c.scale(dir*s,s);
  c.drawImage(img,w*m.frame,h*m.row,w,h,-w/2,-h*272/288,w,h);
  c.restore();
}
