// Frostlight quest log: the dialog game.js opens from the 📜 button. Every open quest with a "Show me" button,
// a count of the locked ones, and the verses of the village carol found so far.
import * as Q from './quests.js';
export function renderLog(qDlg,{s,el,follow}){
 let t=Q.tracked(s);qDlg.innerHTML='';
 let head=el('div','g-dhead'),h=el('h2',null,'Quest log'),x=el('button','g-close','×');h.id='qlogTitle';x.setAttribute('aria-label','Close');x.onclick=()=>qDlg.close();head.append(h,x);
 qDlg.append(head,el('p','g-sub','The violet light and the map show the quest you follow. “Show me” walks you there.'));
 for(const [line,name] of Object.entries(Q.LINES)){
  let c=Q.count(s,line),ul=el('ul','g-qs'),locked=0;qDlg.append(el('h3',null,name+' · '+c.done+'/'+c.total));
  for(const q of Q.QUESTS.filter(q=>q.line===line)){
   let done=s.done.includes(q.id),st=Q.step(s,q);
   if(!done&&!Q.open(s).includes(q)){locked++;continue}
   let li=el('li',done?'done':q===t?'on':'');li.append(el('b',null,(done?'✓ ':q===t?'➜ ':'○ ')+q.title));
   if(st){
    if(q.story)li.append(el('span',null,q.giver+': “'+q.story+'”'));
    li.append(el('span',null,(q.steps.length>1?'Step '+((s.at[q.id]|0)+1)+' of '+q.steps.length+' · ':'')+st.text));
    let go=el('button',null,'Show me');go.setAttribute('aria-label','Show me the way · '+q.title);go.onclick=()=>follow(q);li.append(go);
   }
   ul.append(li);
  }
  if(locked)ul.append(el('li','locked','🔒 '+locked+' more '+(line==='carols'?'page'+(locked>1?'s':'')+' to find':'to come')));
  qDlg.append(ul);
  if(line==='carols'){let v=Q.verses(s);qDlg.append(el('h3',null,'🎶 The village carol'));
   if(v.length){let ol=el('ol','g-verses');for(const t of v)ol.append(el('li',null,t));qDlg.append(ol)}
   else qDlg.append(el('p','g-sub','Each page you bring back adds a verse.'))}
 }
}
