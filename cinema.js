import {drawFoe} from './foes.js';
import {frames,burstArt} from './impact-art.js';
import {atlas,cell,rider,shadow} from './actors.js';
import {laneScenery} from './render.js';

// Share the game's parallax scenery and actual walk cycles. No video download.
function stage(canvas,map,offset){
  const w=canvas.width,h=canvas.height,c=canvas.getContext('2d');
  const floor=h*.76;
  laneScenery(c,{info:{map},lane:{midY:floor},showcase:true},offset,0,w,h);
  return c;
}
function run(c,skin,mount,x,y,size,t,jump=0){
  c.save();c.translate(x,y);c.scale(size,size);
  shadow(c,0,2,34-jump/7);c.translate(0,-jump);
  rider(c,skin,mount,t,0,t*2.6,true);
  c.restore();
}
function petals(c,t){
  for(let i=0;i<36;i++){
    c.save();
    c.translate(c.canvas.width-((i*157+t*(92+i*4))%(c.canvas.width+40)),(i*73+t*55)%c.canvas.height);
    c.rotate(i+t*3);
    c.fillStyle=i%3?'#ff9eae':'#ffdfd2';
    c.beginPath();c.ellipse(0,0,3+i%6,2.8,0,0,Math.PI*2);c.fill();
    c.restore();
  }
}
export function drawSpot(canvas,k,skin){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t=reduced?1.6:k*4;
  const c=stage(canvas,1,t*410);
  run(c,skin,2,110+t*96,194,1.96,t,Math.max(0,Math.sin((t-1.1)*3.5))*29);
  petals(c,t);
  canvas.nextElementSibling.textContent=k<.45?'산길도 한달음에!':'구름마방 · 오늘은 내가 천리마';
}

const unit=n=>Math.min(1,Math.max(0,n));
const ease=n=>unit(n)**2*(3-2*unit(n));
const beats=[
  [0,'매화 산문  ·  해 질 무렵','막내 제자 연우는 매일 해 질 때까지\n소하 사저와 검을 맞댔다.'],
  [4.6,'소하 사저','“내일 아침도 만두 열 개다.\n하나라도 모자라면 꼭 나를 찾아와.”'],
  [9,'이튿날 새벽','사저의 방은 비어 있었다.\n문파의 비급도 함께 사라졌다.'],
  [13,'연우','“일곱, 여덟… 아홉?\n어라, 이 만두만 대나무 잎에 싸였네.”'],
  [17.4,'대나무 잎 안쪽  ·  사저의 글씨','“막내야, 청죽림 나루로 와.\n내가 비급을 가져간 이유를 알려 줄게.”'],
  [22,'산문 앞  ·  흑풍채의 매복','“저 녀석이다! 두목이 그 쪽지를\n가져오라고 했다!”'],
  [25.6,'연우','“우리 사저한테 무슨 짓을 한 거야!”'],
  [29,'매화검법  ·  첫 초식','“비켜!”'],
  [32.2,'연우','“흑풍채 두목이라면…\n사저가 어디로 갔는지 알겠지.”'],
  [36.4,'제1장  ·  빈 찜통','사저의 쪽지를 품고, 연우는\n흑풍채가 막아선 산문으로 달렸다.']
];
const length=40.5;

// Paint the steamed buns, bamboo rim and folded leaf in a close-up.
function breakfast(c,t){
  const w=c.canvas.width;
  c.save();c.translate(w/2,264);
  const s=Math.min(1.55,w/251)*(1+.055*ease(t/4));c.scale(s,s);
  function oval(x,y,a,b,fill){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();
  }
  for(let i=40;i>=0;i-=2){
    oval(0,i,108,76,i===40?'#51252a':i%12===0?'#ffcc74':i%12===2?'#9a4926':'#d7873b');
  }
  oval(0,0,109,77,'#672e18');oval(0,0,106,74,'#ffde8f');oval(0,0,98,68,'#844221');
  oval(0,4,95,63,'#b67036');
  for(let i=0;i<9;i++){
    const a=i*Math.PI/4,x=i===8?0:71*Math.cos(a),y=i===8?0:45*Math.sin(a);
    c.save();c.translate(x,y-6);
    oval(0,11,25,15,'#53162480');
    if(i===8){
      c.rotate(-.27);oval(0,0,29,22,'#234a31');
      for(let k=-2;k<3;k++){
        c.rotate(.33);oval(0,-1,26,19,k%2?'#568642':'#8ba23a');
        c.fillStyle='#d6ed76';c.fillRect(-25,-2,50,1);
      }
      c.strokeStyle='#863733';c.lineWidth=3;c.strokeRect(-3,-23,6,45);
    }else{
      const fill=c.createRadialGradient(-6,-12,1,0,-4,26);
      fill.addColorStop(0,'#fffef1');fill.addColorStop(.65,'#ffedc4');fill.addColorStop(1,'#d58d5e');
      oval(0,1,23,20,'#85402b');oval(0,0,22,19,fill);
      for(let j=0;j<8;j++){
        c.save();c.translate(0,-8);c.scale(1,.6);c.rotate(j*Math.PI/4);
        c.strokeStyle='#e8ae758c';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(3,3,0,13);c.stroke();c.restore();
      }
    }
    c.restore();
  }
  for(let j=0;j<6;j++){
    const u=(t*.42+j/6)%1;
    const haze=c.createRadialGradient(0,0,0,0,0,24);
    haze.addColorStop(0,'#fffde9a8');haze.addColorStop(1,'#fffde900');
    c.save();c.translate(55*Math.cos(j*4)+9*Math.sin(6*u),-28-90*u);c.scale(1,1.6);
    c.globalAlpha=Math.sin(u*Math.PI)*.66;oval(0,0,24,24,haze);c.restore();
  }
  c.restore();
}

function encounter(c,t,skin){
  const w=c.canvas.width,sz=Math.min(2,w/258),base=369;
  const contact=3.92,final=6.96;
  const recoil=ease((t-contact)/.36),rush=ease((t-6.57)/.46);
  const hop=Math.sin(Math.PI*unit((t-5.88)/1.1));
  const x=-153+82*ease(t/1.15)+29*ease((t-3.55)/.38)-34*recoil+89*rush;
  const y=-78*hop;
  const enemy=160-94*ease((t-.25)/1.4)-43*ease((t-3.3)/.62)+42*recoil;
  const shock=Math.max(0,1-Math.abs(t-final)*4);
  c.save();c.translate(w/2-23*sz*rush+shock*4*Math.sin(t*102),base);c.scale(sz,sz);
  function bandit(i){
    const hit=unit((t-final-.09*i)/.86);
    const pos=enemy+i*26+135*hit;
    c.save();c.translate(pos,-i*23);
    shadow(c,0,0,23);
    c.translate(0,-68*Math.sin(hit*Math.PI));c.rotate(hit*2);c.globalAlpha=1-hit*hit;
    drawFoe(c,atlas['foes-01'],{region:0,angle:Math.PI,size:i?49:65,kind:i,stride:2.3*t,
      moving:t<1.64||t>3.25&&t<3.47,cast:t>3.47&&t<4.36?{at:3.47,release:contact,impact:contact}:null},t);
    c.restore();
  }
  bandit(1);bandit(0);
  const age=t<5?t-contact:t-final;
  const swing=age>-.38&&age<.53;
  const running=t<1.15||t>5.45&&t<5.95;
  c.save();c.translate(x,0);shadow(c,0,0,29-hop*8);c.translate(0,y);
  rider(c,skin,4,t,t>7.6?Math.PI/4:0,t*2.2,running,
    swing?{frame:age<-.1?4:5,tilt:age<0?-.18:.14}:hop?{frame:4,tilt:-hop*.22}:null);
  c.restore();
  if(swing)frames(c,'edge-flow',0,unit((age+.19)/.68)*5,x+42,y-33,153,153,1);
  burstArt(c,'gold',-7,-36,135,(t-contact)/.54);
  if(t>5.2&&t<7.16)frames(c,'qi-currents',1,t*9,x,y-26,145,145,.8,true);
  for(let i=0;i<3;i++)burstArt(c,i?'plum':'slash',58+i*16,-24-i*16,125,(t-final-i*.09)/.64,.82);
  c.restore();
  if(shock){c.fillStyle='rgba(255,244,212,'+shock*.57+')';c.fillRect(0,0,w,540)}
}

function paintShot(canvas,i,t,time,p){
  const w=canvas.width,duel=time>=22&&time<32.2;
  const c=stage(canvas,0,duel?130+95*ease((time-22)/1.4):i===9?t*464:time*22);
  const portrait=w<500;
  if(i<2){
    c.fillStyle='#9f441a52';c.fillRect(0,0,w,540);
    const size=portrait?Math.min(130,w*.50):232;
    const pan=ease((time-3.85)/1.55);
    const x=w/2+(size*.51)*(1-pan);
    cell(c,'cast',0,0,x,367+pan*41,size*(1+pan*.69),-1);
    const a=time%2.1;
    c.save();c.translate(w/2-size*.47-pan*size*1.55,376);c.scale(size/80,size/80);
    shadow(c,0,0,29);
    rider(c,p.skin,4,t,0,0,false,a<1.1&&time<4.4?{frame:a<.55?4:5,tilt:a<.55?-.12:.13}:null);
    if(a>.42&&a<1.13)frames(c,'edge-flow',0,(a-.42)*7,36,-34,88,88,1);
    c.restore();
  }else if(i<5){
    c.fillStyle='#39172c92';c.fillRect(0,0,w,540);
    breakfast(c,time-9);
    if(i===4){
      const open=ease(t/.62),width=Math.min(w*.9,472);
      c.save();c.translate(w/2,251);c.rotate(-.04);c.scale(1,open);
      c.fillStyle='#58291c';c.fillRect(-width/2,-81,width,165);
      c.fillStyle='#ffe5ac';c.fillRect(-width/2+4,-71,width-8,145);
      c.strokeStyle='#ae7646';c.strokeRect(-width/2+11,-63,width-22,127);
      c.fillStyle='#563629';c.textAlign='center';c.font='23px Jua';
      c.fillText('청죽림 나루',0,-18);
      c.font='17px Jua';c.fillText('달이 뜨기 전에',0,14);
      c.fillStyle='#ac4029';c.fillText('소하',width*.32,46);c.restore();
    }
  }else if(duel)encounter(c,time-22,p.skin);
  else if(i===8){
    c.save();c.translate(w/2,388);const k=Math.min(4,w/95);c.scale(k,k);
    rider(c,p.skin,4,time,Math.PI/4);c.restore();
  }else run(c,p.skin,4,w*(.18+.17*t),393,Math.min(3.1,w/110),t,Math.max(0,Math.sin((t-1.13)*3.1))*34);
  petals(c,time);
  const fade=Math.max(0,1-3*Math.min(...[0,9,22,32.2,36.4,length].map(at=>Math.abs(time-at))));
  if(fade){
    c.fillStyle='rgba(26,11,28,'+fade+')';c.fillRect(0,0,w,540);
  }
}

export function prologue(view,p,sound,done){
  const film=document.createElement('section');
  film.id='prologue';
  film.innerHTML='<canvas></canvas><div><small></small><strong></strong></div><button>건너뛰기  »</button><i></i>';
  const canvas=film.querySelector('canvas'),skip=film.querySelector('button');
  view.append(film);skip.focus();
  let time=0,last=null,shot=-1,frame;
  function finish(){
    cancelAnimationFrame(frame);film.remove();done();
  }
  skip.onclick=finish;
  const cues=[[.55,'gust'],[2.65,'gust'],[9,'bell'],[17.4,'equip'],[22,'windup',0,.6],
    [25.55,'cast',0],[25.92,'counter'],[27.7,'gust'],[28.61,'cast',2],[28.96,'impact',2],[29.13,'swordEnd'],[36.4,'passage']];
  function tick(now){
    if(last!==null&&!document.hidden)time+=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;
    if(time>=length)return finish();
    while(cues.length&&time>=cues[0][0])sound(...cues.shift().slice(1));
    const i=beats.findLastIndex(([at])=>time>=at);
    if(i!==shot){
      shot=i;
      film.querySelector('small').textContent=beats[i][1];
      film.querySelector('strong').textContent=beats[i][2];
    }
    const w=Math.max(1,Math.round(540*view.clientWidth/view.clientHeight));
    if(canvas.width!==w||canvas.height!==540){canvas.width=w;canvas.height=540}
    paintShot(canvas,i,time-beats[i][0],time,p);
    film.querySelector('i').style.transform='scaleX('+time/length+')';
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
