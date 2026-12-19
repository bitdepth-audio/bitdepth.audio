// Verification stays separate from gameplay. Only the optional panel contacts this service.
const api=['127.0.0.1','localhost'].includes(location.hostname)?'http://127.0.0.1:8767':'https://frostlight-world.fly.dev';
const status=document.getElementById('identityStatus'),button=document.getElementById('verify');
const storageKey='frostlight-badge-v1';
const unavailable='Verification is currently unavailable. All game features are open.';
let busy=false;
export async function checkBadge(operation='status'){
 if(busy)return;
 busy=true;button.hidden=true;
 try{
  let token=localStorage.getItem(storageKey);
  if(!token){
   const random=crypto.getRandomValues(new Uint8Array(32));
   token=Array.from(random,n=>n.toString(16).padStart(2,'0')).join('');
   localStorage.setItem(storageKey,token);
  }
  const response=await fetch(api+'/identity/'+operation,{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify(operation==='start'?{adult:true,consent:true}:{}),
   cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)
  });
  if(!response.ok)throw Error();
  const data=await response.json();
  if(operation==='start'&&data.url){
   const target=new URL(data.url);
   if(target.origin!=='https://verify.stripe.com'||target.username||target.password)throw Error();
   location.assign(target.href);return;
  }
  const test=data.mode==='test';
  const texts={
   available:'Free to players. For adults only. Continuing confirms you are 18 or older and agree to use Stripe for this optional check.',
   processing:'Stripe is checking your document. You can keep playing.',
   requires_input:'The check is unfinished. You can return to Stripe or leave it here.',
   verified:'✓ Document verified for this character on this device.',
   canceled:'Check closed. Your game is unchanged.',
   redacted:'Verification details removed or scheduled for removal.'
  };
  status.textContent=(test?'Test only. Use synthetic data. ':'')+(texts[data.status]||unavailable);
  document.getElementById('characterTitle').textContent=data.status==='verified'&&!test?'Your character ✓':'Your character';
  if(['available','requires_input','processing'].includes(data.status)){
   const processing=data.status==='processing';
   button.hidden=false;
   button.textContent=processing?'Check result':test?'Open Stripe test':'Continue to Stripe';
   button.onclick=()=>checkBadge(processing?'status':'start');
  }
 }catch{status.textContent=unavailable}
 finally{busy=false}
}
