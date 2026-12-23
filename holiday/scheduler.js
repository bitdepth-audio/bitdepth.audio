// Background work yields to the browser when possible and remains cancellable on every path.
export function createScheduler(host=globalThis){
 let generation=0;
 return {
  schedule(task,{delay=0,timeout=1000}={}){
   let cancelled=false,id=null,kind='',controller=null,delayId=null;generation++;
   const run=()=>{if(!cancelled)task()};
   const dispatch=()=>{
    if(cancelled)return;
    try{
     if(host.scheduler?.postTask){kind='task';controller=new AbortController();id=host.scheduler.postTask(run,{priority:'background',signal:controller.signal});id?.catch?.(()=>{})}
     else if(host.requestIdleCallback){kind='idle';id=host.requestIdleCallback(run,{timeout})}
     else{kind='timer';id=host.setTimeout(run,0)}
    }catch{kind='timer';id=host.setTimeout(run,0)}
   };
   try{
    if(delay>0)delayId=host.setTimeout(dispatch,delay);else dispatch();
   }catch{kind='timer';id=host.setTimeout(run,delay)}
   return ()=>{if(cancelled)return;cancelled=true;try{if(delayId!==null)host.clearTimeout(delayId);if(kind==='idle')host.cancelIdleCallback?.(id);else if(kind==='timer')host.clearTimeout(id);else if(kind==='task')controller?.abort()}catch{}}
  },
  get generation(){return generation}
 };
}

// One state machine owns freeze, visibility and in-view pauses. Repeated events are harmless.
export function createLifecycle({start,stop,canRun=()=>true}){
 let frozen=false,running=false,disposed=false;
 const reconcile=()=>{let want=!disposed&&!frozen&&canRun();if(want===running)return;running=want;(want?start:stop)()};
 return {freeze(){frozen=true;reconcile()},resume(){frozen=false;reconcile()},change:reconcile,dispose(){disposed=true;reconcile()},get running(){return running},get frozen(){return frozen}};
}
