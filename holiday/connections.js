const $=id=>document.getElementById(id);
$('permissionLocation').onclick=()=> $('gps').scrollIntoView({behavior:'smooth',block:'center'});
$('permissionAudio').onclick=()=> $('audio').scrollIntoView({behavior:'smooth',block:'center'});
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const redirect=location.origin+location.pathname;
function secure(url){let u=new URL(url);if(u.protocol!=='https:')throw Error('Use an HTTPS provider');return u}
async function discovery(issuer){let u=secure(issuer);let r=await fetch(u.href.replace(/\/$/,'')+'/.well-known/openid-configuration');if(!r.ok)throw Error('Provider discovery failed');let d=await r.json();if(d.issuer.replace(/\/$/,'')!==issuer.replace(/\/$/,''))throw Error('Issuer mismatch');for(let k of ['authorization_endpoint','token_endpoint','userinfo_endpoint'])secure(d[k]);return d}
$('oidcForm').onsubmit=async e=>{e.preventDefault();try{
 let issuer=$('issuer').value.trim().replace(/\/$/,''),client=$('clientId').value.trim(),d=await discovery(issuer),verifier=random(),state=random();
 let challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 sessionStorage.setItem('holiday-oidc',JSON.stringify({issuer,client,verifier,state}));
 let u=new URL(d.authorization_endpoint);u.search=new URLSearchParams({response_type:'code',client_id:client,redirect_uri:redirect,scope:'openid profile',state,code_challenge:challenge,code_challenge_method:'S256'});location.assign(u.href);
}catch(err){$('oidcStatus').textContent=err.message}};
let params=new URLSearchParams(location.search);
if(params.has('code')||params.has('error')){
 (async()=>{try{
 let saved=JSON.parse(sessionStorage.getItem('holiday-oidc')||'null');sessionStorage.removeItem('holiday-oidc');
 history.replaceState(null,'',location.pathname+location.hash);
 if(!saved||params.get('state')!==saved.state)throw Error('Connection state mismatch');
 if(params.has('error'))throw Error('Provider declined connection');
 let d=await discovery(saved.issuer),r=await fetch(d.token_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:saved.client,redirect_uri:redirect,code:params.get('code'),code_verifier:saved.verifier})});
 if(!r.ok)throw Error('Token exchange failed');let token=await r.json();
 let info=await fetch(d.userinfo_endpoint,{headers:{Authorization:'Bearer '+token.access_token}});if(!info.ok)throw Error('Profile unavailable');let profile=await info.json();
 $('oidcStatus').textContent='Connected as '+(profile.name||profile.preferred_username||'guest');$('disconnect').hidden=false;
 }catch(err){$('oidcStatus').textContent=err.message}document.querySelector('.connections').open=true;
 })();
}
$('disconnect').onclick=()=>{$('oidcStatus').textContent='Disconnected.';$('disconnect').hidden=true;sessionStorage.removeItem('holiday-oidc')};
