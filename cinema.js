import {drawFoe} from './foes.js';
import {frames,burstArt} from './impact-art.js';
import {atlas,rider,shadow,loadArt,releaseArt} from './actors.js';
import {partnerCell,loadPartner} from './companion-sprites.js';
import {laneScenery} from './render.js';

const unit=x=>Math.max(0,Math.min(x,1));
const ease=x=>unit(x)**2*(3-2*unit(x));
const arc=x=>Math.sin(Math.PI*unit(x));
const mix=(a,b,u)=>a+(b-a)*ease(u);
const keyFor=i=>'chronicle-'+(i?1+Math.floor((i-1)/3):0);
const panelFor=i=>i?(i-1)%3:2;
const opening=keyFor(0);
const height=960;

// One spread at a time. These optional illustrations never block a save or
// delay the first hunt. The live scenery can play on its own while loading.
export function prepareOpening(){
  loadPartner(4,false);
  loadArt([opening]).catch(()=>{});
}
function frame(canvas){
  const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight),w=height*ratio;
  const h=Math.min(1700,Math.max(960,Math.round(canvas.getBoundingClientRect().height*(devicePixelRatio||1))),Math.round(1800/ratio));
  const width=Math.max(1,Math.round(h*ratio));
  if(canvas.width!==width||canvas.height!==h){canvas.width=width;canvas.height=h}
  const c=canvas.getContext('2d');
  c.setTransform(h/height,0,0,h/height,0,0);
  return {c,w};
}
function wash(c,w,color){
  c.fillStyle=color;c.fillRect(0,0,w,height);
}
function road(c,w,map,x){
  laneScenery(c,{info:{map},lane:{midY:height*.695},showcase:true},x,0,w,height);
}
function plate(c,w,img,index,scale=1,fy=.5){
  // Keep the source painting intact. Clip each column to prevent its
  // neighbours from showing through when the camera reaches an edge.
  const sw=img.width/3,sh=img.height;
  const k=Math.max(w/(sw-10),height/(sh-8))*scale;
  const vw=w/k,vh=height/k;
  c.drawImage(img,(index+.5)*sw-vw/2,(sh-vh)*fy,vw,vh,0,0,w,height);
}
const accents=['#ff9abc','#aade61','#ffd17b','#ffadc1','#ff7543','#81eaff','#8cf8c1','#d6faff','#cf91ff','#ffe2a1'];
function motes(c,w,t,map=0,power=0){
  c.save();
  const falling=map===0||map===1||map===3||map===7;
  for(let i=0;i<36;i++){
    const size=1.2+i%6,rate=(20+size*12)*(map===7?.61:1);
    const phase=(i*.618034+t*rate/height)%1;
    const x=((i*93+t*rate*.53+power*size*23)%(w+80))-40+Math.cos(phase*7+i)*23;
    const y=(falling?phase:1-phase)*height;
    c.globalAlpha=(.39+.09*(i%6))*arc(phase);
    c.fillStyle=i%3?accents[map]:'#fff5ce';
    c.beginPath();
    if(falling&&map!==7)c.ellipse(x,y,size*(map===1?2.6:1.32),size*(.24+.4*Math.abs(Math.cos(t*4+i))),i+t*2,0,Math.PI*2);
    else c.arc(x,y,size*.52,0,Math.PI*2);
    c.fill();
  }
  c.restore();
}
function flash(c,w,age,strength){
  if(age<0||age>.145)return;
  c.save();c.globalAlpha=(1-age/.145)**2*strength;wash(c,w,'#fff9d9');c.restore();
}
function cut(c,x,y,age,face,angle,bloom,diameter=154){
  if(age<-.12||age>.46)return;
  c.save();c.translate(x,y);c.scale(face,1);c.rotate(angle);
  frames(c,'edge-flow',bloom?3:0,5*unit((age+.12)/.42),0,0,diameter,diameter,unit((.37-age)*9));
  c.restore();
  burstArt(c,bloom?'plum':'gold',x,y,diameter*.8,age/.44);
}

// The blade endpoints meet on the same beats as the two clash sounds.
// The second exchange crosses the actors before they turn to face each other.
function spar(c,w,t,p){
  const first=t-.82,second=t-2.26;
  const hit=first<.66?first:second;
  const recoil=ease(first/.34),rush=ease((second+.37)/.78);
  const x=-128+94*ease(t/.82)-31*recoil+134*rush;
  const y=122-90*ease(t/.8)+31*recoil-132*rush;
  const turn=second>.12?-1:1,jump=arc((second+.49)/.95);
  const close=1+arc((first+.2)/.55)*.12+.14*ease((second+.65)/.75);
  const size=Math.min(w/219,3.35)*close;
  road(c,w,0,90+117*t);
  wash(c,w,'#ff79352e');
  c.save();c.translate(w/2,593+Math.cos(4*t)*8);c.scale(size,size);
  const enter=t<.57||t>1.58&&t<1.91;
  const attack=hit>-.31&&hit<.41;
  const index=attack?6+Math.min(5,Math.floor((hit+.31)*9)):enter?Math.floor(t*12)%6:0;
  shadow(c,y,1,27-jump*7);
  partnerCell(c,4,index,y,-2-59*jump-Math.abs(Math.sin(t*11))*(enter?3:1),73,-turn,-.13*jump);
  c.save();c.translate(x,4);shadow(c,0,0,28);
  rider(c,p,4,t,turn===1?0:Math.PI,t*2.46,enter,
    attack?{frame:hit<-.054?4:5,tilt:turn*(hit<0?-.24:.23)*arc((hit+.31)/.72)}:null);
  c.restore();
  cut(c,0,-34,first,1,-.25,false,124);
  cut(c,-6,-55,second,-1,.78,true,157);
  c.restore();
  flash(c,w,hit,.48);
}
function encounter(c,w,t,p){
  const parry=t-1.28,hit=t-4.38;
  const back=ease(parry/.42),dash=ease((hit+.37)/.52);
  const x=-141+104*ease(t/1.27)-17*back+116*dash;
  const jump=arc((hit+1.05)/1.12);
  const pos=157-119*ease((t-.13)/1.14)+10*back;
  const zoom=1+.11*ease((t-1.5)/1.32)-.15*ease((t-3.7)/.62);
  const size=Math.min(w/225,3.25)*zoom;
  const shake=(age)=>unit(1-age/.22)*Math.sin(age*81)*(age>0?1:0);
  road(c,w,0,100+134*ease(t/1.28)+245*dash);
  const dark=unit((t-1.68)/1.55)*unit(-hit/.32);
  wash(c,w,'rgba(18,15,60,'+dark*.48+')');
  c.save();c.translate(w*.5+11*shake(parry)-w*.12*ease((hit+.38)/.64),607+shake(hit)*13);c.scale(size,size);
  for(let i=1;i>=0;i--){
    const u=unit((hit-i*.085)/.68);
    c.save();c.translate(pos+35*i+130*u,-17*i);shadow(c,0,0,24);
    c.translate(0,-64*arc(u));c.rotate(u*2.4);c.globalAlpha=1-u*u;
    drawFoe(c,atlas['foes-01'],{region:0,angle:Math.PI,size:i?59:74,kind:i,stride:2.5*t,
      moving:t<.88,cast:t>.88&&t<1.59?{at:.88,release:1.28,impact:1.28}:null},t);
    c.restore();
  }
  const swing=(parry>-.25&&parry<.34)||(hit>-.83&&hit<.54);
  const player=(px,py,alpha)=>{
    c.save();c.globalAlpha=alpha;c.translate(px,py);
    rider(c,p,4,t,0,t*2.39,t<1.03||hit>.72,
      swing?{frame:(hit<-.045&&parry>.38)||parry<-.05?4:5,tilt:hit<0?-.24*jump:.29*unit(1-hit*2)}:null);
    c.restore();
  };
  shadow(c,x,1,28-9*jump);
  if(t>2.46&&hit<.1)frames(c,'qi-currents',0,t*9,x,-jump*62-32,144,144,unit((t-2.46)*2),true);
  if(dash>0&&hit<.3){
    for(let j=3;j>=1;j--)player(-54+116*ease((hit+.37-.054*j)/.52),-62*arc((hit+1.05-.054*j)/1.12),.13*unit(1-hit/.3));
  }
  player(x+81*ease((hit-.72)/1.27),-62*jump,1);
  cut(c,0,-34,parry,1,-.34,false);
  cut(c,36,-34,hit,1,.56,false,203);
  for(let i=0;i<3;i++)burstArt(c,i?'plum':'jade',55+i*19,-34-i*13,158,(hit-i*.083)/.58,.88);
  c.restore();
  flash(c,w,parry,.41);flash(c,w,hit,.74);
}

const beats=[
  [0,'매화 산문  ·  해 질 무렵','“막내야, 한 번 더!”\n오늘도 사저의 검은 빨랐다.'],
  [3.36,'소하 사저','“내일도 만두 열 개야. 하나라도 모자라면\n꼭 나를 찾아와. 약속이다?”'],
  [7.24,'이튿날 아침','사저도, 문파의 비급도 사라졌다.\n찜통엔 만두가 아홉 개뿐이었다.'],
  [10.95,'연잎에 싼 아홉 번째 만두','연우야, 달이 뜨기 전에 청죽림 나루로 와.\n비급을 가져간 이유를 알려 줄게.'],
  [15.22,'흑풍채 산적','“두목이 봤대! 저놈 사저가 비급을 훔쳤어!”'],
  [17.62,'연우','“두목이 사저를 봤다고?”'],
  [19.18,'청풍일섬','“그럼 두목한테 안내해!”']
];
const length=20.94;
const cues=[[.51,'gust'],[.82,'counter'],[1.92,'gust'],[2.26,'impact',2],[3.36,'bell'],
  [7.24,'equip'],[10.95,'bell'],[15.22,'windup',0,.6],[16.5,'counter'],[17.86,'cast',0],
  [18.69,'gust'],[19.42,'cast',2],[19.6,'impact',2],[19.78,'swordEnd']];

function paintShot(canvas,i,t,p){
  const {c,w}=frame(canvas);
  if(!w)return;
  const duel=t>=beats[4][0],img=atlas[opening];
  if(i===0)spar(c,w,t,p);
  else if(duel)encounter(c,w,t-beats[4][0],p);
  else if(img){
    const note=ease((t-10.55)/1.1);
    const u=unit((t-beats[i===1?1:2][0])/(i===1?3.88:7.98));
    plate(c,w,img,i===1?0:1,1.008+.057*u+.20*note,i===1?.59:.44);
    if(i===3)wash(c,w,'rgba(23,10,15,'+note*.19+')');
  }else{
    road(c,w,0,t*50);
    if(i===1)partnerCell(c,4,0,w/2,650,293,-1);
    else {c.save();c.translate(w/2,637);c.scale(3.2,3.2);rider(c,p,4,t,Math.PI/4);c.restore()}
  }
  motes(c,w,t,0,duel?ease((t-19.42)/.82):ease((t-2.04)/.87));
  const fade=1-unit(Math.min(t,Math.abs(t-3.36),Math.abs(t-7.24),Math.abs(t-15.22),length-t)/.23);
  if(fade)wash(c,w,'rgba(23,11,24,'+fade+')');
}

export function prologue(view,p,sound,done){
  const film=document.createElement('section');
  film.id='prologue';
  film.innerHTML='<canvas aria-hidden="true"></canvas><div aria-live="polite"><small></small><strong></strong></div><button>건너뛰기  »</button><i></i>';
  const canvas=film.querySelector('canvas'),skip=film.querySelector('button'),bar=film.querySelector('i');
  view.append(film);skip.focus({preventScroll:true});
  let time=0,last=null,shot=-1,handle,cue=0,ended=false;
  function finish(){
    if(ended)return;
    ended=true;
    document.removeEventListener('visibilitychange',pause);
    cancelAnimationFrame(handle);film.remove();
    if(p.friend!==2&&p.friend!==4)releaseArt(['party-sky']);
    done();
  }
  function pause(){last=null}
  document.addEventListener('visibilitychange',pause);
  skip.onclick=finish;
  function tick(now){
    handle=requestAnimationFrame(tick);
    if(document.hidden||last!==null&&now-last<15)return;
    if(last!==null)time+=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;
    if(time>=length)return finish();
    while(cue<cues.length&&time>=cues[cue][0])sound(...cues[cue++].slice(1));
    const i=beats.findLastIndex(([at])=>time>=at);
    if(i!==shot){
      shot=i;
      film.classList.toggle('letter',i===3);
      film.querySelector('small').textContent=beats[i][1];
      film.querySelector('strong').textContent=beats[i][2];
    }
    paintShot(canvas,i,time,p);
    bar.style.transform='scaleX('+time/length+')';
  }
  handle=requestAnimationFrame(tick);
}

// A chapter starts in its own landscape. A sword cut lifts the curtain over
// the clue, then the camera holds while the player reads or stops auto-play.
export function chapterFilm(canvas,p,map,reduced,sound){
  const key=keyFor(map);
  let t=0,last=null,cut=false,chime=false,done=false,handle;
  const render=()=>{
    const {c,w}=frame(canvas);
    if(!w)return;
    const picture=atlas[key],u=reduced?1:ease((t-.87)/.68);
    if(!picture||u<1){
      road(c,w,map,110+Math.min(t,1.6)*370);
      const scale=Math.min(3.23,w/175);
      const step=reduced?0:Math.min(1.25,t);
      c.save();c.translate(w*(reduced?.5:.17+.34*step),589);c.scale(scale,scale);
      shadow(c,0,1,31);
      rider(c,p,p.ride,step,0,step*2.1,!reduced&&t<1,
        t<.72||t>1.34||reduced?null:{frame:t<.93?4:5,tilt:t<.93?-.19:.16});
      c.restore();
    }
    if(picture&&u>0){
      c.save();
      if(u<1){
        // Diagonal, feathered ink edge. No offscreen canvas needed.
        c.beginPath();
        for(let i=0;i<=36;i++){
          const x=i*w/36,y=height*(u*1.28-.028-i/155)+Math.sin(19*i)*17;
          c.lineTo(x,y);
        }
        c.lineTo(w,0);c.lineTo(0,0);c.clip();
      }
      plate(c,w,picture,panelFor(map),1+.065*(1-ease((t-.91)/4)),map===1?.64:.50);
      c.restore();
    }
    if(!reduced&&t>.81&&t<1.55){
      const age=t-1.02;
      const sz=Math.min(700,w*1.28);
      c.save();c.translate(w*.5,446);c.rotate(-.42);
      frames(c,'edge-flow',map%2?0:3,unit((age+.15)/.49)*5,0,0,sz,sz,.96*unit((.51-age)*6));
      c.restore();
      flash(c,w,age,.48);
    }
    if(!reduced&&map===5)burstArt(c,'gold',w*.73,504,318,(t-1.57)/.55);
    if(!reduced&&(map===4||map===8))flash(c,w,t-1.87,.34);
    if(!reduced&&(map===6||map===9))burstArt(c,map===9?'fire':'jade',w*(map===6?.29:.5),413,301,(t-1.68)/.83,.64);
    if(!reduced)motes(c,w,t,map,unit((t-.84)/.86));
  };
  const pause=()=>{last=null};
  const step=now=>{
    if(done)return;
    handle=requestAnimationFrame(step);
    if(document.hidden||last!==null&&now-last<(t<2.6?15:40))return;
    if(last!==null)t+=Math.min(.15,(now-last)/1000);
    last=now;
    if(t>=.83&&!cut){cut=true;sound('gust')}
    if(t>=1.44&&!chime){chime=true;sound(map===8||map===6?'bell':map===5?'counter':'gate')}
    render();
  };
  const resize=()=>{if(!done)render()};
  if(!atlas[key])loadArt([key]).then(()=>{
    if(done)releaseArt([key]);else render();
  }).catch(()=>{});
  render();
  if(!reduced)handle=requestAnimationFrame(step);
  document.addEventListener('visibilitychange',pause);
  window.addEventListener('resize',resize);
  return ()=>{
    done=true;cancelAnimationFrame(handle);
    window.removeEventListener('resize',resize);
    document.removeEventListener('visibilitychange',pause);
    releaseArt([key]);
    canvas.width=canvas.height=1;
  };
}
