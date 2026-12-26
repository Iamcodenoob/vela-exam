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
