// The paper clock and every category use the same wall-clock interval.
// Background tabs may skip ticks, so charge the entire gap on the next event.
export function account(run,now){
 if(run.pausedAt!=null||run.rest!=null)return
 const p=run.papers[run.p]
 const until=p.limit?Math.min(now,run.start+p.limit):now
 if(until<=run.last)return
 const delta=until-run.last
 if(run.nav==='submit')p.confirmMs=(p.confirmMs||0)+delta
 else if(run.nav)p.navigatorMs=(p.navigatorMs||0)+delta
 else {
 const q=p.qs[run.i]
 q.ms=(q.ms||0)+delta
 }
 run.last=until
}

// Keep exact measurements. Distribute fractional seconds across the largest
// remainders once, so the table, charts and exported times agree to the second.
export function finalizeTiming(p){
 const values=[...p.qs.map(q=>q.ms||0),p.navigatorMs||0,p.confirmMs||0]
 const gap=Math.max(0,p.elapsed-values.reduce((sum,x)=>sum+x,0))
 values.push(gap)
 const display=values.map(v=>v-v%1000)
 const extra=(Math.floor(p.elapsed/1000)-display.reduce((sum,x)=>sum+x,0)/1000)
 const order=values.map((v,i)=>({i,part:v%1000})).sort((a,b)=>b.part-a.part)
 for(const {i} of order.slice(0,Math.max(0,extra)))display[i]+=1000
 p.qs.forEach((q,i)=>q.displayMs=display[i])
 p.timing={navigator:display.at(-3),confirmation:display.at(-2),untracked:display.at(-1)}
}

export const shown=q=>q.displayMs??(q.ms||0)
export function breakdown(p){
 const questions=p.qs.reduce((sum,q)=>sum+Math.floor(shown(q)/1000)*1000,0)
 const total=Math.floor(p.elapsed/1000)*1000
 // Earlier sessions did not record why time was missing.
 return {questions,total,...(p.timing||{untracked:Math.max(0,total-questions)})}
}
