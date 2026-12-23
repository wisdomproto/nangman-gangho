import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './tools/pages-worker.mjs';

test('feedback is write-only, validated, and retries use the same object',async()=>{
  const origin='https://test.example',url=origin+'/murim/api/feedback';
  const data={id:'a'.repeat(32),scene:'1-1 매화 산문',message:'  전투 중 끊김  ',version:'local'};
  const files=new Map();
  const env={GAME_ART:{put(key,body,options){
    assert.equal(options.onlyIf.get('If-None-Match'),'*');
    if(files.has(key))return null;
    files.set(key,JSON.parse(body));return {};
  }}};
  const send=async(body,from=origin,bindings=env)=>(await worker.fetch(new Request(url,{
    method:'POST',headers:{Origin:from,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))},body
  }),bindings)).status;
  const post=JSON.stringify({...data,ignored:'unused'});
  assert.equal(await send(post),201);
  assert.equal(await send(post),204);
  assert.equal(files.size,1);
  const saved=files.get('feedback/'+data.id+'.json');
  assert.equal(saved.message,'전투 중 끊김');
  assert.equal(saved.ignored,undefined);
  assert.equal((await worker.fetch(new Request(url),env)).status,405);
  assert.equal(await send(post,'https://other.example'),403);
  assert.equal(await send('bad'),400);
  assert.equal(await send(JSON.stringify({...data,id:'../path'})),400);
  assert.equal(await send(JSON.stringify({...data,message:' '})),400);
  assert.equal(await send(JSON.stringify({...data,message:'가'.repeat(1001)})),400);
  assert.equal(await send('a'.repeat(8193)),413);
  assert.equal(await send(post,origin,{}),503);
});
