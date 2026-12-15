// One screen lock per visible auto battle. Pending requests can outlive a
// pause, a tab change or even a return to the title screen.
export function createScreenWake(api,indicate){
  const supported=typeof api?.request==='function';
  let held=null,pending=null,blocked=false;
  function forget(lock){
    if(held!==lock)return;
    held=null;
    indicate(false);
  }
  async function set(active){
    if(!supported)return;
    if(!active){
      pending=null;
      if(held){
        const lock=held;
        forget(lock);
        await lock.release().catch(()=>{});
      }
      return;
    }
    if(held?.released)forget(held);
    if(held||pending)return;
    const attempt=pending={};
    try{
      const lock=await api.request('screen');
      if(pending!==attempt){
        await lock.release();
        return;
      }
      blocked=lock.released;
      if(blocked)return;
      held=lock;
      lock.addEventListener('release',()=>{
        if(held!==lock)return;
        // Don't keep requesting a lock revoked by the OS to save power.
        blocked=true;
        forget(lock);
      },{once:true});
      indicate(true);
    }catch{
      if(pending===attempt)blocked=true;
    }finally{
      if(pending===attempt)pending=null;
    }
  }
  return {set,supported,get blocked(){return blocked}};
}
