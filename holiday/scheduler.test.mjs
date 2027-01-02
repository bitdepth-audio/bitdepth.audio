import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createScheduler,createLifecycle} from './scheduler.js';

test('scheduler uses postTask, idle callback, then timer and cancels queued work',async()=>{
 let ran=0,signal;
 const taskHost={scheduler:{postTask(fn,o){signal=o.signal;return Promise.resolve().then(()=>{if(!signal.aborted)fn()})}},setTimeout,clearTimeout};
 const task=createScheduler(taskHost),cancel=task.schedule(()=>ran++);cancel();await Promise.resolve();assert.equal(ran,0);assert.equal(signal.aborted,true);
 let delayed;const delayedCancel=createScheduler({scheduler:taskHost.scheduler,setTimeout(fn){delayed=fn;return 7},clearTimeout(){}}).schedule(()=>ran++,{delay:10});delayed();await Promise.resolve();assert.equal(ran,1);delayedCancel();
 const callbacks=new Map();let n=0;
 const idle=createScheduler({requestIdleCallback(fn){callbacks.set(++n,fn);return n},cancelIdleCallback(id){callbacks.delete(id)},setTimeout,clearTimeout});
 const stop=idle.schedule(()=>ran++);stop();assert.equal(callbacks.size,0);
 let timerFn;const timer=createScheduler({setTimeout(fn){timerFn=fn;return 1},clearTimeout(){}});timer.schedule(()=>ran++);timerFn();assert.equal(ran,2);
});

test('lifecycle reconciles repeated freeze, resume, visibility and view changes once',()=>{
 let visible=true,starts=0,stops=0;
 const life=createLifecycle({start(){starts++},stop(){stops++},canRun:()=>visible});
 life.change();assert.equal(starts,1);
 life.freeze();life.freeze();assert.equal(stops,1);
 visible=false;life.resume();life.change();assert.equal(starts,1);
 visible=true;life.change();assert.equal(starts,2);
 life.dispose();life.dispose();assert.equal(stops,2);
});
