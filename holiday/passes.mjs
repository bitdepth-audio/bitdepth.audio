// Frostlight pass tokens: base64url(JSON payload) + "." + base64url(HMAC-SHA256(secret, payload)).
// Issued by bloom-delivery on the Shopify thank-you page; verified here. Payload: {v,o,p,q,iat}.
import {createHmac, timingSafeEqual} from 'node:crypto';
import {PRODUCTS as ITEMS} from './items.mjs';
export const PRODUCTS=['frostlight-weather','frostlight-expansion','frostlight-voice',...ITEMS];
export function signPass(payload,secret){const body=Buffer.from(JSON.stringify(payload)).toString('base64url');return body+'.'+createHmac('sha256',secret).update(body).digest('base64url')}
export function verifyPass(tok,secret){
 if(typeof tok!=='string'||tok.length>600)return null;
 const [body,sig,extra]=tok.split('.');if(!body||!sig||extra!==undefined)return null;
 const want=createHmac('sha256',secret).update(body).digest(),got=Buffer.from(sig,'base64url');
 if(got.length!==want.length||!timingSafeEqual(got,want))return null;
 let p;try{p=JSON.parse(Buffer.from(body,'base64url').toString('utf8'))}catch{return null}
 if(!p||p.v!==1||!/^\d{1,20}$/.test(String(p.o))||!PRODUCTS.includes(p.p)||!Number.isInteger(p.q)||p.q<1||p.q>99||!Number.isFinite(p.iat))return null;
 if(p.g!==undefined&&(!Number.isInteger(p.g)||p.g<1||p.g>1000))return null;
 return {o:String(p.o),p:p.p,q:p.q,iat:p.iat,g:p.g||0};
}
