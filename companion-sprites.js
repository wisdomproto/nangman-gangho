import {atlas,cell,loadArt,spiritSprite} from './actors.js';
import {partners} from './companions.js';

// x, y, width, height, foot pivot. Weapon tips often extend over a grid
// boundary, so sample the painted bounds instead of equal-width squares.
const sprites=[null,
  [ // 너굴이
    [11,23,227,216,130],[266,23,230,214,143],[522,32,231,205,145],[776,31,231,207,141],[1035,23,227,215,138],[1284,33,237,204,140],
    [11,312,229,185,130],[268,298,228,197,125],[521,285,226,212,116],[777,272,230,196,120],[1022,294,274,202,122],[1291,310,230,187,119]
  ],
  [ // 부엉이
    [25,14,221,204,112],[279,18,224,190,110],[537,26,213,187,105],[813,30,169,205,84],[1043,30,220,182,110],[1306,16,212,200,108],
    [44,281,182,198,91],[269,271,226,204,113],[521,271,238,203,117],[781,296,226,178,113],[1029,276,243,197,121],[1291,280,235,187,117]
  ],
  [ // 산돼지
    [16,535,230,206,112],[263,545,244,194,130],[518,536,244,200,125],[773,534,241,197,122],[1021,540,219,200,121],[1267,550,267,189,111],
    [10,802,235,201,111],[258,798,229,204,124],[518,783,209,216,123],[781,768,198,200,117],[1017,815,247,192,128],[1289,824,237,182,107]
  ],
  [ // 소하
    [24,519,191,234,125],[275,520,210,232,129],[531,526,216,227,123],[792,524,210,224,130],[1045,527,219,225,127],[1301,520,209,232,129],
    [13,791,218,222,123],[270,783,217,230,133],[525,780,211,233,134],[781,797,248,215,127],[1038,799,227,214,124],[1296,783,209,230,127]
  ],
  [ // 소옥
    [26,29,260,180,146],[308,39,236,171,130],[563,34,233,173,126],[813,27,242,183,135],[1070,20,228,190,121],[1315,16,216,185,118],
    [20,298,250,174,126],[286,288,226,182,125],[541,276,212,195,110],[784,274,223,195,116],[1038,282,257,188,152],[1318,278,214,193,119]
  ],
  [ // 백린
    [22,520,238,237,135],[281,528,239,225,137],[537,525,224,229,127],[781,528,234,221,137],[1038,527,241,225,131],[1307,524,226,230,125],
    [13,823,229,188,117],[261,806,236,206,120],[509,788,218,220,125],[748,777,258,209,120],[997,797,282,211,124],[1285,817,250,192,116]
  ]
];
const sheet=id=>'party-'+partners[id].key;
const retry=new Map(),pending=new Map();
// Mask the glow at each tile's boundary once on load. Several translucent
// quills or lances can then cross without revealing rectangles in the mist.
function maskGlow(){
  const img=atlas['party-effects'];
  if(!img||img.getContext)return;
  const sheet=document.createElement('canvas'),step=img.width/6;
  sheet.width=img.width;sheet.height=img.height;
  const c=sheet.getContext('2d');
  c.drawImage(img,0,0);
  c.globalCompositeOperation='destination-in';
  c.drawImage(img,0,0);c.drawImage(img,0,0);
  for(let y=0;y<4;y++)for(let x=0;x<6;x++){
    c.save();c.translate(x*step,y*step);
    c.beginPath();c.rect(0,0,step,step);c.clip();
    for(const horizontal of [true,false]){
      const edge=horizontal?.11:y===1?.28:.14;
      const mask=c.createLinearGradient(0,0,horizontal?step:0,horizontal?0:step);
      mask.addColorStop(0,'transparent');mask.addColorStop(edge,'black');
      mask.addColorStop(1-edge,'black');mask.addColorStop(1,'transparent');
      c.fillStyle=mask;c.fillRect(0,0,step,step);
    }
    c.restore();
  }
  atlas['party-effects']=sheet;
}
export function loadPartner(id,withFX=true){
  if(!partners[id]||typeof Image==='undefined')return;
  const key=sheet(id);
  if(atlas[key]&&(!withFX||atlas['party-effects']))return;
  const tag=key+(withFX?'+':'');
  if(pending.has(tag))return pending.get(tag);
  if(retry.get(tag)>performance.now())return;
  const job=loadArt(withFX?[key,'party-effects']:[key])
    .then(()=>{if(withFX)maskGlow()})
    .catch(()=>{retry.set(tag,performance.now()+8000)}).finally(()=>pending.delete(tag));
  pending.set(tag,job);
  return job;
}
export function partnerCell(c,id,index,x,y,size,dir=1,tilt=0){
  const img=atlas[sheet(id)];
  if(!img){
    if(id===5)return spiritSprite(c,index/10,x,y-size*.48,size*1.4,dir);
    const people=id===4||id===6;
    return cell(c,people?'cast':'foes',people?(id===4?0:2):id-1,index<6?[0,1,2,3,2,1][index]:index<=8?4:5,x,y,size,dir,tilt);
  }
  const row=sprites[id],[sx,sy,w,h,pivot]=row[index];
  const scale=size/row[0][3];
  c.save();c.translate(x,y);c.scale(dir*scale,scale);c.rotate(tilt);
  c.drawImage(img,sx,sy,w,h,-pivot,-h,w,h);
  c.restore();
}
export function partnerPortrait(canvas,id){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);
  if(!id)return;
  partnerCell(c,id,0,w*.5,h*.86,h*(id===5?.58:.74));
  if(!atlas[sheet(id)])loadPartner(id,false)?.then(()=>{
    if(canvas.isConnected&&atlas[sheet(id)])partnerPortrait(canvas,id);
  });
}
