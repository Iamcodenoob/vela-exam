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

import {prepare,available,paperFor,skillFor} from './bank.js'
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
 for(const [g,n] of Object.entries({P1:246,P2:200})){
 const pool=available(f,g)
 assert.equal(pool.length,n)
 assert(pool.every(q=>paperFor(q.id)===g&&q.key&&!q.issue))
 }
 assert(qs.every(q=>skillFor(q.id)&&['P1','P2'].includes(paperFor(q.id))))
 assert.equal(qs.filter(q=>q.issue).length,107)
 assert.equal(qs.filter(q=>q.issue&&paperFor(q.id)==='P2').length,25)
 assert.equal(qs.filter(q=>!q.issue&&q.id.startsWith('P1-')&&paperFor(q.id)==='P2').length,43)
 assert.equal(paperFor('P1-121'),'P2')
 assert.equal(paperFor('P1-251'),'P2')
 assert.equal(paperFor('P2-104'),'P1')
 assert.equal(paperFor('P2-10'),'P1')
 assert.equal(paperFor('A-169'),'P2')
 assert(qs[26].issue)
 assert(qs[182].issue)
})

import {coverage,drawRandom} from './bank.js'

test('random papers exhaust each section across multiple rounds without duplicates',()=>{
 for(const size of [246,200,20,21]){
 const pool=Array.from({length:size},(_,i)=>({id:'P1-'+(i+1)}))
 const history=[],seen=new Set()
 for(let n=0;n<36;n++){
 const state=coverage(pool,history,()=>true)
 assert.equal(state.seen.size,seen.size)
 const qs=drawRandom(pool,20,state)
 assert.equal(new Set(qs.map(q=>q.id)).size,20)
 for(const q of qs){
 if(seen.size===size)seen.clear()
 assert(!seen.has(q.id))
 seen.add(q.id)
 }
 history.unshift({papers:[{qs:qs.map(q=>({...q,a:'B'}))}]})
 }
 }
})
test('coverage respects previous mixed attempts, duplicate IDs, deletion and unrelated papers',()=>{
 const pool=['P1-1','P1-2','P1-3'].map(id=>({id,a:'A'}))
 const history=[{papers:[{src:1,qs:[pool[0],pool[0],{id:'P2-1'}]},{src:2,qs:[pool[1]]}]}]
 const state=()=>coverage(pool,history,p=>p.src===1)
 assert.deepEqual([...state().seen],['P1-1'])
 assert.deepEqual(drawRandom(pool,3,state()).at(-1),pool[0])
 history.pop()
 assert.equal(state().seen.size,0)
})

test('blank submissions, cleared answers and pre-reset results do not count',()=>{
 const pool=[{id:'P1-2'},{id:'A-1'},{id:'P1-3'}]
 const history=[{date:100,papers:[{qs:[pool[0],{...pool[1],a:'C'},{...pool[2],a:''}]}]}]
 assert.deepEqual([...coverage(pool,history,()=>true).seen],['A-1'])
 assert.equal(coverage(pool,history,()=>true,101).seen.size,0)
 assert.equal(paperFor('A-1'),'P1')
 assert.equal(paperFor('A-125'),'P2')
})
import {mixes,questionLog} from './bank.js'
test('source mixes use original prefixes and exclude notebook questions',()=>{
 const qs=Object.entries({P1:258,P2:124,A:171}).flatMap(([g,count])=>
 Array.from({length:count},(_,i)=>({id:g+'-'+(i+1),key:'A'})))
 const f={total:1130,qs}
 prepare(f)
 const sizes={Mix:446,A:75,Only1:249,Only2:122,Plus1:324,Plus2:197}
 for(const g in mixes){
 const pool=available(f,g)
 assert.equal(pool.length,sizes[g])
 assert.equal(new Set(pool.map(q=>q.id)).size,pool.length)
 assert(pool.every(q=>!q.issue))
 }
 assert(available(f,'Plus1').some(q=>q.id==='A-125'))
 assert(available(f,'Only2').every(q=>q.id.startsWith('P2-')))
})
test('history records repeated attempts separately and distinguishes skips from errors',()=>{
 const qs=[{id:'P1-95',a:'A',key:'C'},{id:'P1-247',key:'C'},{id:'A-60',a:'B',key:'B'}]
 const rows=questionLog([{date:99,papers:[{qs,submittedAt:88},{qs:[qs[0]]},{other:true,qs}]}],p=>!p.other)
 assert.deepEqual(rows.map(r=>r.status),['Mistakes','Mistakes','Skipped','Correct'])
 assert.deepEqual(rows.map(r=>r.date),[99,88,88,88])
})
import {pendingRows} from './bank.js'
test('retry list clears on correct answers, tracks later mistakes and deduplicates IDs',()=>{
 const row=(id,status)=>({q:{id},status})
 const rows=[row('A-60','Correct'),row('P1-95','Mistakes'),row('P1-247','Skipped'),
 row('A-60','Mistakes'),row('P1-95','Correct'),row('P1-247','Skipped')]
 assert.deepEqual(pendingRows(rows),[rows[1],rows[2]])
 assert.deepEqual(pendingRows([row('P1-95','Correct'),row('P1-247','Correct'),...rows]),[])
})

test('Paper 2 counts reasoning IDs across sources and holds back paused and skipped items',()=>{
 const f={qs:['P1-1','P2-1','P2-2','P2-3','P2-4','P2-5','A-96','A-112'].map(id=>({id,key:'A'}))}
 const history=[{date:10,papers:[{qs:[{id:'P2-1',a:'B'},{id:'A-96',a:'C'},{id:'P2-2'},{id:'A-112',a:'A'}]}]}]
 const paused=[{papers:[{qs:[{id:'P2-3',a:'D'},{id:'P2-4'}]}]}]
 const pool=available(f,'P2')
 const state=coverage(pool,history,()=>true,0,paused)
 assert.equal(state.seen.size,2)
 assert.equal(state.capacity,2)
 assert.equal(coverage(available(f,'Only2'),history,()=>true).seen.size,1)
 assert.deepEqual(drawRandom(pool,4,state).map(q=>q.id),['P2-5','P2-2'])
})
