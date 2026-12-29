// Frostlight shop: the one product list, live prices, the HOLIDAY25 sale, the grown-up step and checkout links.
// Every Frostlight purchase goes through here (the Market stalls, the Gift Guide, the pass shop and new items).
// Prices come from the public products feed; catalog.json (_build/frostlight_catalog.py) is the fallback.
// Items marked live show only once the feed lists them. Buying always opens Shopify checkout in a new tab,
// behind "Ask a grown-up". No card data and no secrets here.
import {createScheduler} from './scheduler.js';
const background=createScheduler();

export const SHOP='https://shop.bitdepth.audio';
export const FEED=SHOP+'/products.json?limit=250';
// HOLIDAY25 ended 2026-12-29 (the store stopped applying it; _build/sale_banner.py). It covers the
// software; gift cards and the small Frostlight items show their full price.
export const SALE={code:'HOLIDAY25',off:25,ends:Date.parse('2026-12-29T22:25:00Z'),kinds:['studio','rack','plugin'],until:'Jan 1'};
export const UTM={utm_source:'frostlight',utm_medium:'game',utm_campaign:'holiday25'};
const KINDS=[['studio','Studio'],['rack','Plugin racks'],['plugin','Plugins'],['gift-card','Gift cards'],['music','Music'],['game','Village items'],['support','Support']];
const cents=p=>Math.round(Number(p)*100);
export const dollars=c=>'$'+(c/100).toFixed(2);

// Snapshot items with the feed's prices and availability. Without a feed, the snapshot shows minus live items.
// With one, only what the feed lists and has available shows.
export function merge(snapshot,feed){
 let products=Array.isArray(feed?.products)?new Map(feed.products.map(p=>[p.handle,p])):null;
 return snapshot.flatMap(item=>{
  if(!products)return item.live?[]:[{...item,source:'snapshot'}];
  let p=products.get(item.handle);if(!p)return [];
  let options=(p.variants||[]).filter(v=>v.available!==false).map(v=>({id:String(v.id),title:v.title==='Default Title'?undefined:v.title.replace(/^(\d+) USD$/,'$$$1'),price:Number(v.price).toFixed(2)}));
  return options.length?[{...item,options,price:options[0].price,source:'feed'}]:[];
 });
}
export const onSale=(item,now=Date.now())=>now<SALE.ends&&item.sale!==false&&SALE.kinds.includes(item.kind);
// Shopify rounds the discount to the cent: $14.99 less 25% is $11.24.
export function priceOf(item,option=item.options[0],now=Date.now()){
 let full=cents(option.price),sale=onSale(item,now)?full-Math.round(full*SALE.off/100):null;
 return {full,sale,pay:sale??full,text:sale==null?dollars(full):dollars(sale)+' (was '+dollars(full)+')'};
}
export function giftNote(who,note){return ('Frostlight gift for '+(who||'a friend')+(note?' — '+note:'')).slice(0,300)}
// A cart permalink for one unit; during the sale, wrapped in a /discount/HOLIDAY25 link that applies the code.
export function checkoutUrl(item,option=item.options[0],{gift=null,now=Date.now()}={}){
 if(!option?.id)return null;
 let cart=new URL(SHOP+'/cart/'+option.id+':1');
 if(gift)cart.searchParams.set('note',giftNote(gift.who,gift.note));
 for(let [k,v] of Object.entries(UTM))cart.searchParams.set(k,v);
 if(!onSale(item,now))return cart.href;
 let u=new URL(SHOP+'/discount/'+SALE.code);u.searchParams.set('redirect',cart.pathname+cart.search);
 for(let [k,v] of Object.entries(UTM))u.searchParams.set(k,v);
 return u.href;
}
// The only way to a checkout: nothing opens unless a grown-up confirmed.
export function purchase(item,option,{grownUp=false,gift=null,now=Date.now(),open}={}){
 if(grownUp!==true)return null;
 let url=checkoutUrl(item,option,{gift,now});if(!url)return null;
 open(url);return url;
}
export const marketItems=list=>list.filter(i=>i.market!==false&&!i.adult);

let loaded=null;
// One fetch per page for the snapshot and the feed (window.__shopFeed is shared with older pages).
export function loadShop({fetch:get=globalThis.fetch.bind(globalThis),base='./'}={}){
 if(loaded)return loaded;
 let snap=get(base+'catalog.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
 let feed=globalThis.__shopFeed||=get(FEED,{signal:AbortSignal.timeout(5000)}).then(r=>r.ok?new Promise((resolve,reject)=>background.schedule(()=>r.json().then(resolve,reject),{timeout:1000})):Promise.reject(r.status));
 loaded=Promise.all([snap,feed.catch(()=>null)]).then(([s,f])=>merge(s,f));
 return loaded;
}
export function resetShop(){loaded=null;delete globalThis.__shopFeed}

// The Market dialog: stalls by kind, then one item's details, gift form and the grown-up step.
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls='m-btn')=>{let b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
let dlg=null,items=[],all=[],back=null;
function dialog(){
 if(dlg)return dlg;
 let css=el('link');css.rel='stylesheet';css.href=new URL('shop.css?v=1',import.meta.url).href;document.head.append(css);
 dlg=el('dialog',null,'market');dlg.setAttribute('aria-labelledby','marketTitle');
 let head=el('div',null,'m-head'),titles=el('div');titles.append(el('p','FROSTLIGHT MARKET','m-eyebrow'),el('h2','The Frostlight Market'));titles.lastChild.id='marketTitle';
 let close=btn('×',()=>dlg.close(),'m-close');close.setAttribute('aria-label','Close the market');
 head.append(titles,close);dlg.append(head,el('div',null,'m-body'));
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
 document.body.append(dlg);return dlg;
}
const body=()=>dialog().querySelector('.m-body');
function facts(item,root){
 let dl=el('dl',null,'m-facts');
 for(let [k,v] of [['You get',item.gets],['For how long',item.lasts],['Who sees it',item.seen]])if(v)dl.append(el('dt',k),el('dd',v));
 root.append(dl);
}
function priceTag(item,option){
 let p=priceOf(item,option),tag=el('span',null,'m-price');
 if(p.sale==null)tag.textContent=dollars(p.full);
 else{tag.append(el('strong',dollars(p.sale)),' ',el('s',dollars(p.full)));tag.setAttribute('aria-label',dollars(p.sale)+' in the holiday sale, usually '+dollars(p.full))}
 return tag;
}
function stalls(){
 back=null;let root=body();root.replaceChildren();
 root.append(el('p','Everything in the village is free. These are real things from the Bitdepth shop, with real prices in US dollars. Buying always needs a grown-up and opens the shop in a new tab.','m-note'));
 if(Date.now()<SALE.ends)root.append(el('p','Holiday sale: 25% off Bloom, Halflife, racks and plugins until '+SALE.until+'. The price already includes it.','m-sale'));
 if(!items.length){root.append(el('p','The shop is not answering right now. Please try again later.','m-note'));return}
 for(let [kind,label] of KINDS){
  let list=items.filter(i=>i.kind===kind);if(!list.length)continue;
  let sec=el('section',null,'m-section'),grid=el('div',null,'m-stalls');sec.append(el('h3',label),grid);
  for(let item of list){
   let stall=el('button',null,'m-stall');stall.type='button';stall.onclick=()=>detail(item);
   stall.append(el('strong',item.name),priceTag(item),el('span',item.gets,'m-gets'));grid.append(stall);
  }
  root.append(sec);
 }
 root.append(el('p','Prices '+(items[0]?.source==='feed'?'come live from':'are a saved copy of')+' shop.bitdepth.audio. Payment happens at Shopify checkout. Gift notes are saved with the order.','m-fine'));
}
function detail(item,mode='self'){
 back=stalls;let root=body();root.replaceChildren();
 root.append(btn('← All stalls',stalls,'m-back'));
 let card=el('article',null,'m-item');card.append(el('h3',item.name));
 let option=item.options[0],price=el('p',null,'m-big');price.append(priceTag(item,option));
 if(item.options.length>1){
  let pick=el('fieldset',null,'m-options');pick.append(el('legend','Amount'));
  item.options.forEach((o,i)=>{let l=el('label'),r=el('input');r.type='radio';r.name='m-option';r.checked=!i;r.onchange=()=>{option=o;price.replaceChildren(priceTag(item,o))};l.append(r,' '+(o.title||dollars(cents(o.price))));pick.append(l)});
  card.append(pick);
 }
 card.append(price);facts(item,card);
 let gift=el('div',null,'m-gift'),who=el('input'),note=el('input');who.maxLength=40;note.maxLength=160;who.autocomplete='off';note.autocomplete='off';
 let l1=el('label','Gift for (a first name is enough)'),l2=el('label','Gift note (optional)');l1.append(who);l2.append(note);
 gift.append(l1,l2,el('p','The note goes in the order note. Your receipt and download links go to the grown-up who checks out, to pass on.','m-fine'));
 let giftBox=el('label',null,'m-check'),giftOn=el('input');giftOn.type='checkbox';giftOn.checked=mode==='gift';giftBox.append(giftOn,' 🎁 Gift it to someone');
 gift.hidden=!giftOn.checked;giftOn.onchange=()=>gift.hidden=!giftOn.checked;
 card.append(giftBox,gift);
 // Ask a grown-up: a plain confirmation before anything opens.
 let ask=el('div',null,'m-ask');ask.setAttribute('role','group');ask.setAttribute('aria-label','Ask a grown-up');
 ask.append(el('h4','Ask a grown-up'),el('p','This costs real money. A grown-up checks the price and pays at the Bitdepth shop, in a new tab.'));
 // The HOLIDAY25 sale lives here, not in a banner over the game: the code is for the grown-up at checkout.
 if(onSale(item))ask.append(el('p','Holiday sale: code '+SALE.code+' takes '+SALE.off+'% off until '+SALE.until+'. Checkout applies it for you.','m-sale'));
 let okBox=el('label',null,'m-check'),ok=el('input');ok.type='checkbox';okBox.append(ok,' I am a grown-up and I want to buy this');
 let go=btn('Continue to checkout ↗',()=>{
  let url=purchase(item,option,{grownUp:ok.checked,gift:giftOn.checked?{who:who.value.trim(),note:note.value.trim()}:null,open:u=>window.open(u,'_blank','noopener')});
  if(url){ok.checked=false;go.disabled=true;status.textContent='Checkout opened in a new tab. You can keep playing here.'}
 },'m-btn m-go');
 go.disabled=true;ok.onchange=()=>go.disabled=!ok.checked;
 let status=el('p',null,'m-status');status.setAttribute('role','status');
 ask.append(okBox,go,status);card.append(ask);root.append(card);
 (giftOn.checked?who:root.querySelector('.m-back')).focus();
}
// Open the market, optionally at one item (by handle). Adults-only items open only when asked for by handle.
export async function openMarket(handle,mode){
 let d=dialog();if(!d.open)d.showModal();
 body().replaceChildren(el('p','Opening the market…','m-note'));
 all=await loadShop();items=marketItems(all);
 let item=handle&&all.find(i=>i.handle===handle);
 if(item)detail(item,mode);else{stalls();if(handle)body().prepend(el('p','That item is not in the shop right now.','m-sale'))}
}
if(globalThis.window)window.frostlightMarket={open:openMarket,items:()=>loadShop()};
