import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compose} from './festival/builders.js';
test('NPC modules only deploy bounded blocks, one plot per builder',async()=>{
 for(let i=0;i<50;i++){
  const {src,ops,author}=compose(59924621+i,i%5);const result=[];
  const mod=await import('data:text/javascript,'+encodeURIComponent(src));mod.default((...args)=>result.push(args));
  assert.deepEqual(result,ops);assert.ok(author>=0&&author<5&&ops.length<=18);
  assert.ok(ops.every(([dx,y,h,c])=>Math.abs(dx)<=4&&y>=0&&h>0&&c<=4));
 }
});
