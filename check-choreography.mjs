import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './progress.js';
import {Battle} from './combat.js';
import {books,dashId,skins} from './codex.js';
import {castMotion,poses} from './choreography.js';
import {drawForm,formSheets} from './forms.js';

function scene(id){
  const p=fresh();p.auto=false;p.owned.fill(1);
  const g=new Battle(p),h=g.hero;
  g.preview=true;g.mobs=[];g.status.crit=0;
  const e=g.spawn({x:h.x+86,y:h.y},0,false,10);
  e.next=Infinity;e.hp=e.max=1e8;
  const hits=[];
  g.damage=(_,n,key)=>{if(key===id)hits.push(castMotion(h,g.time))};
  g.cast(id,e);g.cooldown=Infinity;
  return {g,h,hits,e};
}

test('every cast changes drawings and only sword attacks use a blade',()=>{
  const blades=new Set([0,1,10,12,15,18,24,42,54]);
  for(const [id,book] of books.entries()){
    const {g,h}=scene(id),frames=new Set();
    let armed=false;
    for(let i=0;i<(id===54?220:190);i++){
      const m=castMotion(h,g.time);
      if(h.state)assert.ok(m,book.name);
      if(m){
        assert.ok(Number.isInteger(m.frame),book.name);
        if(!m.sheet||m.sheet==='pose'&&[poses.rise,poses.chop].includes(m.frame))armed=true;
        frames.add(m.sheet+'/'+m.frame);
      }
      g.tick(1/120);
    }
    assert.equal(armed,blades.has(id),book.name);
    assert.ok(frames.size>=2,book.name);
    assert.equal(castMotion(h,g.time),null,book.name);
  }
});

test('contact frames follow all strikes beyond the movement lock',()=>{
  const named=m=>m.sheet==='pose'?m.frame:m.sheet;
  for(const [id,expected] of [
    [6,['palm','palm','palm']],
    [14,[poses.jab,poses.hook,poses.jab]],
    [17,[poses.smash]],
    [20,[poses.rake,poses.claw,poses.rake]],
    [24,[poses.chop,poses.rise]],
    [34,['kick',poses.kick,'kick',poses.kick,'kick',poses.kick]]
  ]){
    const {g,h,hits}=scene(id);
    for(let i=0;i<128;i++){
      g.tick(1/120);
      if(id===34&&i===44){assert.equal(h.state,null);assert.ok(castMotion(h,g.time))}
    }
    assert.deepEqual(hits.map(named),expected,books[id].name);
  }
});

test('a manual dodge, a new attack or a new battle supersedes the kick',()=>{
  for(const change of ['dodge','attack','reset']){
    const {g,h,e}=scene(34);
    for(let i=0;i<46;i++)g.tick(1/120);
    assert.ok(castMotion(h,g.time));
    if(change==='attack')g.cast(-1,e);
    if(change==='dodge')g.request(dashId);
    if(change==='reset')g.begin();
    assert.equal(castMotion(h,g.time),null);
    for(let i=0;i<14;i++)g.tick(1/120);
    assert.equal(castMotion(h,g.time),null);
  }
});

test('each costume supplies both banks for every angle, on foot and mounted',()=>{
  for(const [skin,{id}] of skins.entries()){
    const key='pose-'+id;
    assert.ok(formSheets(skin).includes(key));
    const pic={width:1600,height:1760},atlas={[key]:pic};
    for(const size of [69,56])for(let d=0;d<8;d++)for(const frame of Object.values(poses)){
      const flip=d>=3&&d<=5?-1:1;
      let drawn=false;
      const c={save(){},restore(){},translate(){},scale(x){assert.equal(x,flip)},
        drawImage(image,x,y,w,h,...dest){
          assert.equal(image,pic);assert.ok(dest.every(Number.isFinite));
          assert.equal(x,frame%10*w);
          const row=d===1||d===3?8+Math.floor(frame/10):[0,0,1,0,0,2,3,2][d]+4*Math.floor(frame/10);
          assert.equal(y,row*h);
          assert.ok(x+w<=pic.width&&y+h<=pic.height);drawn=true;
        }};
      drawForm(c,atlas,skin,0,0,size,d,flip,{sheet:'pose',frame});
      assert.ok(drawn);
    }
  }
});
