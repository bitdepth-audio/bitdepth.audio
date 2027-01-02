// This is a local game save, never a source of money, entitlements or payment status.
export const rewards={santa:'Met Santa',hall:'Music hall visit',gift:'Gift discovered'};
export const styles={crown:'Sun crown',fox:'Fox ears',phones:'Headphones'};
export function walletState(value){
 const ledger=[],owned=[],earned=[];
 for(const entry of Array.isArray(value?.ledger)?value.ledger.slice(0,6):[]){
  if(typeof entry!=='string')continue;
  if(Object.hasOwn(rewards,entry)&&!earned.includes(entry))earned.push(entry);
  else if(Object.hasOwn(styles,entry)&&!owned.includes(entry)&&owned.length<earned.length)owned.push(entry);
  else continue;
  ledger.push(entry);
 }
 return {ledger,owned,earned,balance:earned.length-owned.length,wearing:owned.includes(value?.wearing)?value.wearing:''};
}
export function transact(current,operation,id){
 const w=walletState(current);
 if(operation==='reward'&&Object.hasOwn(rewards,id)&&!w.earned.includes(id))w.ledger.push(id);
 if(operation==='trade'&&Object.hasOwn(styles,id)&&!w.owned.includes(id)&&w.balance>=1){
  w.ledger.push(id);w.wearing=id;
 }
 if(operation==='wear'&&(id===''||w.owned.includes(id)))w.wearing=id;
 return walletState(w);
}
