import test from 'node:test'
import assert from 'node:assert/strict'
import {detect,keys} from './pdf.js'

test('sequential page and question numbers after a cover',()=>{
 const rows=['1 Cover','2 1 First question','3 2 Second question','4 3 Third question']
 assert.deepEqual(detect(rows).map(q=>[q.id,q.p]),[['1',2],['2',3],['3',4]])
 assert.deepEqual(detect(['Cover','2 1 First','3 9 Other']),[])
})

test('worked answers use question headings, including split headings and continuation pages',()=>{
 const rows=['1 Solutions','2 Q1 Solution: 2 Answer: D','3 Q 2 Solution: 1 Answer : B','4 Q3 Solution: graph','5 continued','6 Result 2 Answer: H']
 assert.deepEqual(keys(rows,true),{1:'D',2:'B',3:'H'})
})

test('compact keys, inline answers and bank headings still work',()=>{
 assert.deepEqual(keys(['1 A 2 C 3 F'],true),{1:'A',2:'C',3:'F'})
 assert.equal(detect(['Question 1 Example','Solutions Question 1 Correct answer: B'])[0].key,'B')
 assert.equal(detect(['P1-1. Example','Worked solutions','P1-1. Worked solution Answer: C'])[0].key,'C')
})

import {prepare,available} from './bank.js'
test('bank sections stay separate and omit unsupported entries on older imports',()=>{
 const qs=Object.entries({P1:258,P2:124,A:171}).flatMap(([g,count])=>
 Array.from({length:count},(_,i)=>({id:g+'-'+(i+1),key:'A'})))
 const f={total:1130,qs}
 for(const i of [15,26,240])qs[i].key=''
 prepare(f)
 assert.equal(qs[15].key,'I')
 assert.equal(qs[15].options,9)
 assert.equal(qs[240].key,'C')
 assert.equal(qs[258].solution,822)
 assert.equal(qs[552].solution,1116)
 for(const [g,n] of Object.entries({P1:249,P2:122,A:75})){
 const pool=available(f,g)
 assert.equal(pool.length,n)
 assert(pool.every(q=>q.id.startsWith(g+'-')&&q.key&&!q.issue))
 }
 assert(qs[26].issue)
 assert(qs[182].issue)
})
