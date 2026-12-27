// Number of visible answer choices by section and printed ID, indexed from 1.
// Only layout metadata is stored here. PDF pages stay in the browser.
const counts = {
  "P1": "0686866666586855956688568758788655778656464866754678665666800004466788568604567656056676555766066666565666666566656456654556666565656555666656446665565565556555555665556554564655555555555566555555485565546655555565655655656564665545474866566555656565646766486",
  "P2": "08658488458888688848475855464558408888486865688858585856688865858556888865588588556888588585568888855584768885656688665888478",
  "A": "0580500040068500003000000500000000000004000050008885850455545506868565848845407600070476650900004000000000000000770000500048548848804764000000000040000000000076875555555055"
}
export const sections={P1:'Paper 1',P2:'Paper 2'}
export const sources={...sections,A:'Additional practice'}
// October edition, keyed by the printed ID. Assign the primary task, not
// the PDF section. A question's markability is decided separately in prepare.
const skills=new Map()
function classify(paper,skill,groups){
 for(const [prefix,nums] of Object.entries(groups))for(const n of nums){
 const id=prefix+'-'+n
 if(skills.has(id))throw new Error('Duplicate classification '+id)
 skills.set(id,{paper,skill})
 }
}
classify('P1','Calculus, rates and optimisation',{
 P1:[1,3,4,25,31,41,43,44,45,72,79,91,101,104,106,111,114,130,134,139,141,144,157,159,167,168,170,182,184,193,213,221,222,227,243,246,247],
 A:[3,12,60,68,74,86,90,105,115,130,132,147,149]})
classify('P1','Geometry and measurement',{
 P1:[2,6,7,12,20,22,24,26,62,68,73,74,83,87,93,100,112,113,125,129,133,140,154,155,162,169,179,187,190,192,194,208,209,216,219,223,241,250],
 A:[14,19,31,35,56,61,65,78,98,99,112,150,151,162]})
classify('P1','Trigonometry',{
 P1:[15,23,29,32,52,59,60,67,84,86,98,108,126,136,146,165,180,236,238,245,253,254,257],
 A:[4,5,7,22,75,91,92,95,100,109,114,145,153]})
classify('P1','Sequences and sums',{
 P1:[5,9,14,21,33,35,49,50,53,69,71,78,89,97,99,107,124,128,137,150,153,164,178,189,207,218,233],
 A:[9,11,16,40,44,47,48,57,63,69,81,97,117,120,137,143,152,156]})
classify('P1','Probability and counting',{
 P1:[27,54,55,61,70,77,92,105,131,148,160,185,204,214,224,231,255],
 A:[1,38,41,87,140]})
classify('P1','Functions, graphs and roots',{
 P1:[8,11,13,16,17,18,19,28,30,34,46,57,65,76,80,94,109,110,123,127,135,147,156,158,163,166,183,191,201,210,211,212,220,239,242,244],
 P2:[104],A:[20,21,42,46,49,58,104,106,111,138,146,154,158,164,165,168]})
classify('P1','Algebra and arithmetic',{
 P1:[10,36,37,39,47,66,81,82,85,95,96,102,103,117,122,132,138,149,151,152,161,173,176,177,181,186,188,195,200,205,206,215,217,240,248,249,258],
 P2:[10],A:[6,15,26,27,28,32,36,43,45,51,53,54,77,79,80,82,83,84,88,89,93,94,101,108,113,116,136,142,148,163,170,171]})

classify('P2','Necessary and sufficient conditions',{
 P1:[40,42,63,64,75,115,120,142,143,171,174,196,203,225,229,230,232,234,251,252],
 P2:[2,4,5,8,18,20,26,27,28,38,50,52,60,63,69,73,77,86,89,99,101,109,122],
 A:[8,13,17,18,24,30,55,59,64,67,71,76,96,122,128,135,141,155,157,166,169]})
classify('P2','Logic, implications and quantifiers',{
 P1:[121,145,175,198,199,228,237],
 P2:[25,32,37,40,41,44,48,56,58,67,72,82,93,106,113,116,117],
 A:[34,39,50,62,119,126,160]})
classify('P2','Proof, errors and counterexamples',{
 P1:[48,172],P2:[3,14,19,24,42,43,54,55,61,65,66,74,80,81,91,92,107,110,111,112,118,123],
 A:[29,37,72,73,124,125,131,134,159,161,167]})
classify('P2','Invariants, divisibility and guarantees',{
 P1:[38,51,88,116,119,202,226,235],
 P2:[9,12,15,21,33,35,36,49,59,68,78,84,87,97,102,108,115,119],
 A:[10,25,85,102,110,129,133,139,144]})
classify('P2','Deductions from given information',{
 P1:[56,58,90,118,197,256],
 P2:[1,6,7,11,13,16,17,22,23,29,30,31,34,39,45,46,47,51,53,57,62,64,70,71,75,76,79,83,85,88,90,94,95,96,98,100,103,105,114,120,121,124],
 A:[2,23,33,52,66,70,103,107,118,121,123,127]})
export const paperFor=id=>skills.get(id)?.paper??null
export const skillFor=id=>skills.get(id)?.skill
const offset={P1:563,P2:821,A:945}
// These solutions give a result or an ordinal instead of a single letter.
// Match it to the corresponding printed choice in this edition.
const matched={'P1-16':'I','P1-50':'E','P1-73':'E','P1-78':'C','P1-93':'E',
 'P1-128':'C','P1-241':'C','P2-16':'E','A-96':'C','A-159':'C','A-160':'D'}
const issues={
 'P1-27':'Multiple parts with different answers.',
 'P2-10':'Multiple parts with different answers.',
 'P1-183':'The solution says none of the printed choices is correct.',
 'A-78':'The worked explanation is cut off and identifies a conflicting example.',
 'A-85':'The solution identifies more than one valid choice.',
 'A-89':'Two options give the same solution.'
}
export function isBank(f){
 return f?.total===1130&&f.qs.length===553&&f.qs[0].id==='P1-1'&&f.qs[258].id==='P2-1'&&f.qs[382].id==='A-1'
}
export function prepare(f){
 if(!isBank(f))return
 for(const q of f.qs){
 const [g,num]=q.id.split('-')
 q.options=Number(counts[g]?.[num]||0)
 q.solution=offset[g]+Number(num)
 q.key ||= matched[q.id]||''
 q.issue=issues[q.id]||(!q.options?'No complete set of labelled choices on the question page.':
 !q.key?'No single answer could be matched to the choices.':
 !'ABCDEFGHI'.slice(0,q.options).includes(q.key)?'The key points outside the printed choices.':'')
 if(q.issue)q.key=''
 }
}
export const mixes={Mix:'All mixed',A:'A only',Only1:'P1 only',Only2:'P2 only',Plus1:'P1 + all A',Plus2:'P2 + all A'}
const prefixes={Mix:['P1','P2','A'],A:['A'],Only1:['P1'],Only2:['P2'],Plus1:['P1','A'],Plus2:['P2','A']}
export function available(f,g){
 return f.qs.filter(q=>!q.issue&&q.key&&(prefixes[g]?prefixes[g].includes(q.id.split('-')[0]):paperFor(q.id)===g))
}

export function questionLog(history,belongs){
 const rows=[]
 history.forEach((session,h)=>session.papers.forEach((p,j)=>{
 if(!belongs(p))return
 p.qs.forEach((q,i)=>{
 const status=!q.a?'Skipped':!q.key?'Ungraded':q.a===q.key?'Correct':'Mistakes'
 rows.push({q,h,j,i,status,date:p.submittedAt||session.date})
 })
 }))
 return rows.sort((a,b)=>b.date-a.date)
}

// The log is newest first. Keep one unresolved attempt per printed ID.
export function pendingRows(rows){
 const seen=new Set(),pending=[]
 for(const row of rows){
 if(seen.has(row.q.id)||row.status==='Ungraded')continue
 seen.add(row.q.id)
 if(row.status!=='Correct')pending.push(row)
 }
 return pending
}

// Replay in submission order. Saved IDs survive re-imports and older mixed
// sessions. Removing a result also removes its contribution to progress.
export function coverage(pool,history,belongs,since=0,paused=[]){
 const eligible=new Set(pool.map(q=>q.id)),seen=new Set(),skipped=new Set(),held=new Set()
 let round=1
 for(let i=history.length-1;i>=0;i--){
 if(history[i].date<=since)continue
 for(const paper of history[i].papers){
 if(!belongs(paper))continue
 for(const {id,a} of paper.qs){
 if(!eligible.has(id))continue
 if(!a){if(!seen.has(id))skipped.add(id);continue}
 if(seen.size===eligible.size){seen.clear();skipped.clear();round++}
 skipped.delete(id)
 seen.add(id)
 }
 }
 }
 for(const session of paused)for(const p of session.papers){
 if(belongs(p))for(const {id} of p.qs)if(eligible.has(id))held.add(id)
 }
 const total=eligible.size
 const remaining=pool.filter(q=>!held.has(q.id)&&!seen.has(q.id)).length
 // A held, unfinished question prevents the current round from closing.
 const capacity=remaining<total-seen.size?remaining:total-held.size
 return {round,seen,total,skipped,held,remaining,capacity}
}

function shuffled(items){
 for(let i=items.length-1;i>0;i--){
 const j=Math.floor(Math.random()*(i+1))
 ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}

export function drawRandom(pool,count,{seen,skipped=new Set(),held=new Set(),capacity=pool.length}){
 pool=pool.filter(q=>!held.has(q.id))
 count=Math.min(count,capacity)
 const fresh=pool.filter(q=>!seen.has(q.id))
 const pick=shuffled(fresh.filter(q=>!skipped.has(q.id))).slice(0,count)
 if(pick.length<count)pick.push(...shuffled(fresh.filter(q=>skipped.has(q.id))).slice(0,count-pick.length))
 if(pick.length<count){
 // Complete the round first. The new round cannot reuse any of the tail.
 pick.push(...shuffled(pool.filter(q=>seen.has(q.id))).slice(0,count-pick.length))
 }
 return pick
}
