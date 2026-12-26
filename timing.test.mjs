import test from 'node:test'
import assert from 'node:assert/strict'
import {account,finalizeTiming,breakdown} from './timing.js'

test('long gaps, revisits, pause, navigation and overdue submission',()=>{
 const p={limit:4500000,qs:[{},{}]}
 const run={papers:[p],p:0,i:0,start:100,last:100}
 account(run,100100)
 run.i=1;account(run,300100)
 run.nav=true;account(run,363100)
 run.nav='submit';account(run,370100)
 run.nav=false;run.pausedAt=370100;account(run,490100)
 delete run.pausedAt;run.start+=120000;run.last=490100
 run.i=0;account(run,9000000)
 p.elapsed=p.limit
 finalizeTiming(p)
 assert.equal(p.qs[1].ms,200000)
 assert.deepEqual(breakdown(p),{questions:4430000,navigator:63000,confirmation:7000,untracked:0,total:4500000})
})
test('untimed sessions balance fractional seconds without changing raw times',()=>{
 const p={limit:0,qs:Array.from({length:20},()=>({}))}
 const run={start:0,last:0,p:0,papers:[p]}
 for(let i=0;i<20;i++){run.i=i;account(run,12679*(i+1))}
 run.nav=true;account(run,254911)
 run.nav='submit';account(run,256123)
 p.elapsed=256123;finalizeTiming(p)
 const t=breakdown(p)
 assert.equal(t.questions+t.navigator+t.confirmation,256000)
 assert.equal(t.untracked,0)
 assert(p.qs.every(q=>q.ms===12679))
})
test('legacy sessions retain displayed times and indicate missing time',()=>{
 assert.equal(breakdown({elapsed:4500000,qs:[{ms:4037999}]}).untracked,463000)
})
