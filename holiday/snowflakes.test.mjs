import test from 'node:test';
import assert from 'node:assert/strict';
import {transact,walletState} from './snowflakes.js';
test('no overdrafts, duplicated earnings or recharges',()=>{
 let w=transact(null,'trade','fox');
 assert.equal(w.balance,0);assert.equal(w.wearing,'');
 for(const id of ['santa','santa','gift','hall'])w=transact(w,'reward',id);
 assert.equal(w.balance,3);
 for(const id of ['fox','fox','crown','phones','unknown'])w=transact(w,'trade',id);
 assert.equal(w.balance,0);assert.equal(w.ledger.length,6);
 assert.equal(transact(w,'wear','fox').wearing,'fox');
 assert.equal(transact(w,'wear','').balance,0);
 assert.deepEqual(walletState(JSON.parse(JSON.stringify(w))),w);
});
test('ignore invalid records and unowned outfits',()=>{
 const w=walletState({ledger:['crown','not-real','constructor',{},'hall','hall'],wearing:'phones',balance:100});
 assert.deepEqual(w.ledger,['hall']);assert.equal(w.balance,1);assert.equal(w.wearing,'');
 assert.equal(transact(w,'wear','fox').wearing,'');
});
