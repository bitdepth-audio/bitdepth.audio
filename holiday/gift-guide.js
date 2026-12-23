// Gift Guide uses the Frostlight Market's catalog, prices and grown-up checkout.
import {loadShop, marketItems, priceOf, openMarket} from './shop.js';

export const GIFT_CATEGORIES = [
  {id:'kids', label:'Kids', note:'Village items and music gifts for a grown-up to review.'},
  {id:'baby', label:'Baby', note:'A Bitdepth gift card lets a grown-up choose something suitable.'},
  {id:'family', label:'Family', note:'Shared music making and flexible gift cards.'},
  {id:'music', label:'Music', note:'Music tools, instruments and sounds.'},
  {id:'books', label:'Books', note:'No books are listed in the Bitdepth shop yet.'},
  {id:'cozy', label:'Cozy', note:'Gentle sounds and creative time together.'}
];

const giftCard='bitdepth-audio-gift-card';
export function categoryItems(category, items) {
  const safe=marketItems(items);
  const pick=(fn)=>safe.filter(fn);
  switch(category){
    case 'kids': return pick(i=>i.kind==='game'||i.handle===giftCard);
    case 'baby': return pick(i=>i.handle===giftCard);
    case 'family': return pick(i=>i.handle===giftCard||i.kind==='music'||i.kind==='studio');
    case 'music': return pick(i=>['music','studio','rack','plugin'].includes(i.kind));
    case 'books': return [];
    case 'cozy': return pick(i=>i.kind==='music'||i.handle==='halflife'||i.handle==='aeolian'||i.handle==='chime');
    default: return [];
  }
}

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(text,fn,cls='g-btn')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
let dialog=null,items=[];
function makeDialog(){
  if(dialog)return dialog;
  const css=el('link');css.rel='stylesheet';css.href=new URL('gift-guide.css?v=1',import.meta.url).href;document.head.append(css);
  dialog=el('dialog',null,'gift-guide');dialog.setAttribute('aria-labelledby','giftGuideTitle');
  const head=el('div',null,'g-head'),titles=el('div');
  titles.append(el('p','FROSTLIGHT GIFT GUIDE','g-eyebrow'),el('h2','Find a thoughtful gift'));titles.lastChild.id='giftGuideTitle';
  const close=button('×',()=>dialog.close(),'g-close');close.setAttribute('aria-label','Close the gift guide');head.append(titles,close);
  dialog.append(head,el('p','Browse by category. Items are from the Bitdepth shop; prices are in US dollars. Checkout opens the shop in a new tab after a grown-up confirms.','g-intro'));
  const categories=el('nav',null,'g-categories');categories.setAttribute('aria-label','Gift categories');
  for(const category of GIFT_CATEGORIES)categories.append(button(category.label,()=>show(category), 'g-category'));
  dialog.append(categories,el('section',null,'g-results'));
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  document.body.append(dialog);return dialog;
}
function show(category){
  const root=dialog.querySelector('.g-results');root.replaceChildren();
  root.append(el('h3',category.label));
  root.append(el('p',category.note,'g-note'));
  const list=categoryItems(category.id,items);
  if(!list.length){root.append(el('p','No items in this category are available in the shop feed or saved catalog right now.','g-note'));return}
  const grid=el('div',null,'g-grid');
  for(const item of list){
    const card=el('article',null,'g-card');card.append(el('h4',item.name));
    const price=priceOf(item);const amount=el('p',price.text,'g-price');amount.setAttribute('aria-label','Price '+price.text);card.append(amount);
    card.append(el('p',item.gets,'g-gets'));
    const facts=el('p',item.lasts+' · '+item.seen,'g-facts');card.append(facts);
    card.append(el('p','Sold by Bitdepth Audio. Checkout is an external link to shop.bitdepth.audio.','g-merchant'));
    card.append(button('See details and ask a grown-up',()=>openMarket(item.handle),'g-open'));
    grid.append(card);
  }
  root.append(grid);
}
export async function openGiftGuide(){
  const d=makeDialog();if(!d.open)d.showModal();
  const root=d.querySelector('.g-results');root.replaceChildren(el('p','Loading the shop catalog…','g-note'));
  items=marketItems(await loadShop());
  show(GIFT_CATEGORIES[0]);
}

// Keep the optional support link this module has provided on pass.html since launch.
const experience=globalThis.document?.querySelector('.experience > div');
if(experience){
  const support=el('div',null,'magic-checkout');
  const title=el('h3','Keep the village free'),copy=el('p','Enjoy and share every experience for free. If you choose, you can support Bitdepth Audio with a voluntary $0.99 contribution.');
  const link=el('a','Optional support ↗','panel-btn');link.href='/go/frostlight-community-support/';
  const card=el('a','Bitdepth gift cards ↗');card.href='/go/bitdepth-audio-gift-card/';
  support.append(title,copy,link,el('p'));support.lastChild.append(card);experience.append(support);
}
