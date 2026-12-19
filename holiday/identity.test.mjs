import test from 'node:test';
import assert from 'node:assert/strict';
import {badgeService} from './identity.mjs';

const config={STRIPE_IDENTITY_MODE:'test',STRIPE_IDENTITY_KEY:'rk_test_placeholder',
 STRIPE_IDENTITY_SESSION_LIMIT:'1',STRIPE_IDENTITY_DB:':memory:'};
const request={operation:'start',origin:'http://127.0.0.1:8766',auth:'Bearer '+'a'.repeat(64),data:{adult:true,consent:true}};
const status={...request,operation:'status',data:{}};
const fake={id:'vs_example',livemode:false,status:'requires_input',url:'https://verify.stripe.com/start/example',
 client_secret:'never-return',verified_outputs:{first_name:'private'}};
const response=data=>({ok:true,json:async()=>data});
test('inactive without a configured test or funded live environment',async()=>{
 for(const change of [{STRIPE_IDENTITY_KEY:''},{STRIPE_IDENTITY_MODE:'live'},{STRIPE_IDENTITY_SESSION_LIMIT:0},{STRIPE_IDENTITY_DB:''}]){
  assert.equal((await badgeService({...config,...change})(request)).status,'unavailable');
 }
});
test('explicit start, fixed return URL, device binding, redaction and no private fields',async()=>{
 let answer=fake;
 const calls=[];
 const verify=badgeService(config,async (url,options)=>{calls.push({url,options});return response(answer)});
 assert.equal((await verify(status)).status,'available');
 for(const bad of [{origin:'https://bitdepth.audio'},{auth:''},{data:{}},{data:{adult:false,consent:true}}]){
  assert.equal((await verify({...request,...bad})).status,'unavailable');
 }
 assert.equal(calls.length,0);
 assert.equal((await verify(request)).url,fake.url);
 assert.equal(calls[0].options.body.get('return_url'),request.origin+'/holiday/#badge');
 assert.equal(calls[0].options.body.get('options[document][require_matching_selfie]'),'false');
 assert.deepEqual(await verify({...status,data:{status:'verified'}}),{mode:'test',status:'requires_input'});
 assert.equal(calls[1].options.method,'GET');
 assert.equal((await verify({...request,auth:'Bearer '+'b'.repeat(64)})).status,'unavailable');
 answer={...fake,status:'processing'};
 assert.deepEqual(await verify(status),{mode:'test',status:'processing'});
 answer={...fake,status:'verified'};
 assert.deepEqual(await verify(status),{mode:'test',status:'verified'});
 answer={...answer,redaction:{status:'processing'}};
 assert.equal((await verify(status)).status,'redacted');
 assert.equal(calls.filter(c=>c.options.method==='POST').length,1);
});
test('timeouts, deceptive redirects, mode mismatches, and duplicate requests fail closed',async()=>{
 for(const change of [{url:'https://verify.stripe.com.invalid/a'},{livemode:true},{id:'bogus'},null]){
  const verify=badgeService(config,async()=>{if(!change)throw Error();return response({...fake,...change})});
  const [a,b]=await Promise.all([verify(request),verify(request)]);
  assert.equal(a.status,'unavailable');assert.equal(b.status,'unavailable');
 }
});
