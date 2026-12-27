// Number of visible answer choices by section and printed ID, indexed from 1.
// Only layout metadata is stored here. PDF pages stay in the browser.
const counts = {
  "P1": "0686866666586855956688568758788655778656464866754678665666800004466788568604567656056676555766066666565666666566656456654556666565656555666656446665565565556555555665556554564655555555555566555555485565546655555565655655656564665545474866566555656565646766486",
  "P2": "08658488458888688848475855464558408888486865688858585856688865858556888865588588556888588585568888855584768885656688665888478",
  "A": "0580500040068500003000000500000000000004000050008885850455545506868565848845407600070476650900004000000000000000770000500048548848804764000000000040000000000076875555555055"
}
export const sections={P1:'Paper 1',P2:'Paper 2'}
export const sources={...sections,A:'Additional practice'}
// Editorial classification of the October bank by primary task. Keep the
// printed ID for solution lookup, historical results and no-repeat draws.
const applications=new Set([1,4,11,12,44,48,49,51,53,56,57,58,60,61,63,65,68,69,74,75,
 79,83,86,87,88,91,112,113,130,132,146,158,162,163,164,165,168,170,171])
const reasoning=new Set([2,8,13,18,25,39,50,52,55,59,64,66,67,70,71,72,73,76,96,
 118,122,123,124,125,126,127,128,129,133,134,135,159,160,161,166,167])
export function paperFor(id){
 const [group,n]=id.split('-')
 if(group!=='A')return group
 if(applications.has(+n))return 'P1'
 if(reasoning.has(+n))return 'P2'
 return null
}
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
