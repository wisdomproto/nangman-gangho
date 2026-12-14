// Host provides consent-aware GPT bootstrap and a placement per reward.
// Local runs are always isolated from the ad network.
export const isLocalTest=(host=window)=>['localhost','127.0.0.1','[::1]'].includes(host.location.hostname);
export function adSource(id,host=window){
  if(isLocalTest(host))return 'test';
  return host.ganghoAdUnits?.[id]&&host.googletag?.apiReady?'gpt':'off';
}
export function presentRewarded(id,{progress,grant,finish},host=window){
  let ended=false,granted=false,visible=false,slot,service,timeout,frame;
  const listeners=[];
  function give(){
    if(ended||granted)return;
    granted=grant();
    if(!granted)end('expired');
  }
  function end(status){
    if(ended)return;
    ended=true;
    clearTimeout(timeout);
    if(frame)host.cancelAnimationFrame(frame);
    for(const [event,fn] of listeners)service.removeEventListener(event,fn);
    if(slot)host.googletag.destroySlots([slot]);
    finish(granted?'granted':status);
  }
  function listen(event,handler){
    const fn=e=>{if(!ended&&e.slot===slot)handler(e)};
    service.addEventListener(event,fn);
    listeners.push([event,fn]);
  }
  const cancel=()=>{if(!visible)end('skipped')};
  const source=adSource(id,host);
  if(source==='test'){
    let last=0,elapsed=0;
    function tick(now){
      if(ended)return;
      if(last&&!host.document.hidden)elapsed+=Math.min(100,now-last);
      last=now;progress(Math.min(1,elapsed/4000));
      if(elapsed>=4000){give();end('granted')}
      else frame=host.requestAnimationFrame(tick);
    }
    frame=host.requestAnimationFrame(tick);
  }else if(source==='gpt'){
    try{
      const tag=host.googletag;
      slot=tag.defineOutOfPageSlot(host.ganghoAdUnits[id],tag.enums.OutOfPageFormat.REWARDED);
      if(!slot){end('unavailable');return cancel}
      service=tag.pubads();
      slot.addService(service);
      listen('slotRenderEnded',e=>{if(e.isEmpty)end('unavailable')});
      listen('rewardedSlotReady',e=>{
        if(visible)return;
        clearTimeout(timeout);
        try{
          visible=true;
          if(e.makeRewardedVisible()===false)end('unavailable');
        }catch{end('unavailable')}
      });
      listen('rewardedSlotGranted',()=>{if(visible)give()});
      listen('rewardedSlotClosed',()=>end('skipped'));
      timeout=setTimeout(()=>end('unavailable'),14000);
      tag.display(slot);
    }catch{end('unavailable')}
  }else end('unavailable');
  return cancel;
}
