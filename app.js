import {open,scan,detect,keys,paint} from './pdf.js?v=display1'
import {account,finalizeTiming,shown,breakdown} from './timing.js?v=clock1'
import {isBank,prepare,available,sections,sources,paperFor,skillFor,coverage,drawRandom,mixes,questionLog,pendingRows} from './bank.js?v=skills1'
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const letters='ABCDEFGHI', range=n=>Array.from({length:n},(_,i)=>i)
const time=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
const paths={
 add:'M12 5v14M5 12h14',chart:'M4 20V10m7 10V4m7 16v-7',paper:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6M9 17h5',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',arrow:'M4 12h16m-6-6 6 6-6 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 stack:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',flag:'M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',play:'M7 4v16l13-8z',exit:'M14 4h6v16h-6M3 12h13m-6-6 6 6-6 6',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'}
const icon=k=>'<svg class="icon" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const btn=(t,fn,cls='')=>`<button class="${cls}" data-act="${fn}">${t}</button>`
const close=()=>modal.close()
const show=html=>{modal.innerHTML=html;modal.showModal()}
function warn(e){show('<h2>Something went wrong</h2><p>'+esc(e.message||e)+'</p>'+btn('Close','close'))}
const db=await new Promise((ok,no)=>{
 let r=indexedDB.open('vela',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('data')
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
})
function data(id,v){
 return new Promise((ok,no)=>{
 const tx=db.transaction('data',v===undefined?'readonly':'readwrite'),s=tx.objectStore('data')
 const r=v===undefined?s.get(id):v===null?s.delete(id):s.put(v,id)
 tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error)
 })
}
// Serialize changes across tabs. Reject stale edits rather than dropping newer sessions.
function updateList(key,previous,next){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('data','readwrite'),store=tx.objectStore('data'),request=store.get(key)
 let saved
 request.onsuccess=()=>{
 const current=request.result||[]
 if(previous&&JSON.stringify(previous)!==JSON.stringify(current)){tx.abort();return}
 saved=typeof next==='function'?next(current):next
 store.put(saved,key)
 }
 tx.onabort=()=>reject(tx.error||new Error('Saved sessions changed in another tab. Refresh and try again.'))
 tx.oncomplete=()=>{localStorage.velaUpdate=crypto.randomUUID();resolve(saved)}
 })
}
async function latest(){
 const [h,s]=await Promise.all([data('history'),data('pausedPapers')])
 history=h||[];pausedPapers=s||[]
}
window.addEventListener('storage',async e=>{
 if(!['velaUpdate','velaReset'].includes(e.key)||run||modal.open)return
 if(view==='home'||view==='log'||view==='stats'&&!review){
 await latest()
 if(!run&&!modal.open){if(view==='home')home();else if(view==='log')log();else if(view==='stats'&&!review)stats()}
 }
})
let library=await data('library')||[],history=await data('history')||[],run=JSON.parse(localStorage.velaRun||'null')
let pausedPapers=await data('pausedPapers')||[]
let dual=false,timed=true,docs={},view='home',zoom=1,full=false,scheme='',review=null
const slot=()=>({src:'',group:'All',mode:'Original order',count:20,minutes:75,custom:''})
let slots=[slot(),slot()]
const source=s=>library.find(x=>x.id===s.src)
library.forEach(prepare)
const bank=()=>library.find(isBank)
function choose(f,i){
 const s={...slot(),src:f.id,mode:f.qs.length>30?'Random sample':'Original order'}
 if(isBank(f))s.group=i?'P2':'P1'
 slots[i]=s
 if(i===0&&isBank(f)&&(!slots[1].src||isBank(source(slots[1]))))choose(f,1)
}
if(bank())choose(bank(),0)
function bankPaper(p){
 return isBank(source(p))||p.name?.startsWith('October 2026 · ')||
 /October.*2026.*Question.Bank/i.test(p.name)||p.qs.some(q=>q.solution&&q.options)
}
function progress(f,qs){
 return coverage(qs,history,p=>p.src===f.id||isBank(f)&&(bankPaper(p)||p.name===f.name),
 isBank(f)?Number(localStorage.velaReset||0):0,pausedPapers)
}
function meter(f,g){
 const {seen,total,round,held,remaining}=progress(f,available(f,g))
 const split=sections[g]?'<small>'+Object.keys(sources).map(prefix=>[...seen].filter(id=>id.startsWith(prefix+'-')).length+' '+prefix).join(' + ')+' IDs</small>':''
 return `<small>${seen.size} / ${total} done</small><progress max="${total}" value="${seen.size}"></progress><small>Round ${round} · ${total-seen.size} left</small>${split}${held.size?'<small>'+held.size+' in paused sessions · '+remaining+' available this round</small>':''}`
}
function coveragePanel(){
 const f=bank()
 return f?`<article><div class="row"><h2>Question bank progress</h2>${btn('Reset progress','resetBank','reset-button')}</div><div class="groups tracking">${Object.entries(sections).map(([g,title])=>'<div><b>'+title+'</b>'+meter(f,g)+'</div>').join('')}</div><small>Only answered questions count. Each paper starts a new round when complete.</small></article>`:''
}
function bankPanel(f,s,i){
 const groups=dual?[i?'P2':'P1']:Object.keys(sections)
 return `<div class="bank"><div class="row"><b>October 2026 question bank</b>${btn('Categories','categories '+f.id,'link')}${btn('Notes · '+f.qs.filter(q=>q.issue).length,'notes '+f.id,'link')}</div>
 <div class="groups">${groups.map(g=>btn(sections[g]+meter(f,g),'group '+i+' '+g,s.group===g?'picked':'')).join('')}</div>
 ${dual?'':`<div class="mixes">${Object.entries(mixes).map(([g,label])=>btn(label+'<br><small>'+progress(f,available(f,g)).seen.size+' / '+available(f,g).length+' done</small>','group '+i+' '+g,s.group===g?'picked':'')).join('')}</div>`}
 <p class="mix-note">${sections[s.group]?(s.group==='P1'?'Paper 1 · Applications of mathematical knowledge.':'Paper 2 · Mathematical reasoning.')+' Questions are grouped by skill across all PDF sections.'+(dual?'':' Choose '+s.group+' only for printed '+s.group+' IDs.'):mixes[s.group]+' · '+meter(f,s.group)} </p>
 <small>Only submitted answers count. Random samples leave out paused papers and draw skipped questions last.</small>
 <div class="row">${btn('Open notebook','notebook','link')}${btn('Reset progress','resetBank','reset-button')}</div></div>`
}
function categories(id){
 const f=get(id)
 show(`<div class="row"><h2>Question categories</h2>${btn('Close','close')}</div>
 <p>Vela groups questions by the main skill tested. The ID always matches the PDF. Paper 1 covers applications and calculations. Paper 2 covers reasoning, logic and proof.</p>
 <div class="logFilters"><input type="search" id="categorySearch" aria-label="Find ID or skill" placeholder="Find ID or skill">
 <select id="categoryFilter" aria-label="Show categories"><option value="">All questions</option><option value="P1">Paper 1</option><option value="P2">Paper 2</option><option value="moved">Reassigned P1 or P2 IDs</option><option value="A">Additional practice</option><option value="notes">Notebook</option></select></div>
 <p id="categoryCount"></p><div class="scroll"><table><thead><tr><th>PDF ID</th><th>Paper</th><th>Skill</th></tr></thead><tbody id="categoryRows"></tbody></table></div>`)
 function render(){
 const term=$('#categorySearch').value.trim().toLowerCase(),filter=$('#categoryFilter').value
 const rows=f.qs.filter(q=>{
 const group=paperFor(q.id),prefix=q.id.split('-')[0]
 if(filter==='moved'?(prefix==='A'||prefix===group):filter==='notes'?!q.issue:filter==='A'?prefix!=='A':filter&&filter!==group)return false
 return (q.id+' '+skillFor(q.id)).toLowerCase().includes(term)
 })
 $('#categoryCount').textContent=rows.length+' questions · '+rows.filter(q=>!q.issue).length+' graded · '+rows.filter(q=>q.issue).length+' notebook'
 $('#categoryRows').innerHTML=rows.map(q=>'<tr><td>'+esc(q.id)+'</td><td>'+sections[paperFor(q.id)]+(q.issue?'<br><small>Notebook</small>':'')+'</td><td>'+skillFor(q.id)+'</td></tr>').join('')
 }
 $('#categorySearch').oninput=render;$('#categoryFilter').onchange=render;render()
}
function notes(id){
 const f=get(id),excluded=f.qs.filter(q=>q.issue)
 show(`<div class="row"><h2>Bank notes</h2>${btn('Close','close')}</div><p>${f.qs.length-excluded.length} of ${f.qs.length} questions available. These ${excluded.length} entries are excluded from all sessions.</p>
 ${Object.entries(sources).map(([g,t])=>{
 const list=excluded.filter(q=>q.id.startsWith(g+'-'))
 return '<h3>'+g+' IDs · '+list.length+' excluded</h3>'+[...new Set(list.map(q=>q.issue))].map(issue=>'<p><b>'+esc(issue)+'</b><br>'+list.filter(q=>q.issue===issue).map(q=>esc(q.id)).join(', ')+'</p>').join('')
 }).join('')}${btn('Close','close','primary')}`)
}
function pool(s){
 if(isBank(source(s)))return available(source(s),s.group)
 let qs=source(s)?.qs||[]
 if(s.keyed)qs=qs.filter(q=>q.key)
 if(s.group==='All')return qs
 return qs.filter(q=>q.id.startsWith(s.group+'-'))
}
function selected(s){
 const qs=pool(s)
 if(s.mode==='Custom selection'){
 let nums=new Set()
 for(let x of s.custom.split(',')){
 let [a,b=a]=x.trim().split('-').map(Number)
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b>qs.length||a>b)return []
 for(let i=a;i<=b;i++)nums.add(i)
 }
 return [...nums].map(i=>qs[i-1])
 }
 return s.mode==='Random sample'?qs.slice(0,s.count):qs
}
const active=()=>slots.slice(0,dual?2:1)
const landscape=`<svg class="land" viewBox="0 0 570 160" aria-hidden="true">
<defs><linearGradient id="mist"><stop stop-color="#f6f8f6"/><stop offset=".4" stop-color="#f6f8f6" stop-opacity="0"/><stop offset=".9" stop-color="#f6f8f6" stop-opacity="0"/><stop offset="1" stop-color="#f6f8f6"/></linearGradient></defs>
<circle cx="385" cy="66" r="42" fill="#f4bc79"/>
${range(24).map(i=>`<path d="M0 ${112+i} Q95 ${140-i} 200 ${69+i*3} T410 ${94+i*2} T580 ${88+i}" fill="none" stroke="#8bb9ac" stroke-width=".9"/>`).join('')}
${range(22).map(i=>`<path d="M0 ${108+i*2} C155 ${65+i*4} 236 ${190-i} 370 ${102+i*2} S504 ${68+i*4} 580 ${92+i*2}" fill="none" stroke="#247c70" stroke-width="1"/>`).join('')}
<path d="M271 33q6 0 10 6q2-7 10-9m8 19q5 0 8 4q2-5 7-6" fill="none" stroke="#174e47" stroke-width="2"/><rect width="570" height="160" fill="url(#mist)"/></svg>`
function shell(tab,title,sub,body){
 view=tab;document.body.className=localStorage.velaTheme==='dark'?'dark':''
 main.innerHTML=`<header><nav><strong><svg viewBox="0 0 36 36" width="36"><path fill="#12816d" d="M1 5h10l8 18L28 1h7L21 34h-6z"/><path fill="#65bca6" d="M14 5h10l-5 12z"/></svg>Vela</strong>
 ${[['home','add','New session'],['library','stack','Library'],['notebook','paper','Notebook'],['log','clock','History'],['stats','chart','Performance']].map(([k,i,t])=>btn(icon(i)+t,k,k===tab?'current':'')).join('')}
 <small>${icon('lock')} Stored locally</small>${btn(document.body.classList.contains('dark')?'☀ Light mode':'☾ Dark mode','theme','theme')}</nav></header>
 <section><div class="hero"><div><h1>${title}</h1><p>${sub}</p></div>${landscape}</div>${body}</section>`
}
function options(items,value){return items.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}
const input=(i,key,value,min,max)=>`<input type="number" min="${min}" max="${max}" data-i="${i}" data-k="${key}" value="${value}">`
function setup(s,i){
 let file=source(s),n=pool(s).length
 let select=(key,items)=>`<select data-i="${i}" data-k="${key}">${options(items,s[key])}</select>`
 return `<article><div class="row"><h2>${icon('paper')} ${isBank(file)&&!dual?'Question source':'Paper '+(i+1)}</h2>${file?btn('Change PDF','change '+i,'link'):library.length?select('src',[['','Choose from library'],...library.map(f=>[f.id,f.name])]):''}</div>
 ${isBank(file)?bankPanel(file,s,i):file?`<div class="file"><b>${esc(file.name)}</b><small>${file.qs.length} questions · ${file.qs.filter(q=>q.key).length} answers detected</small><div>${btn('Check pages','pages '+file.id,'link')} · ${btn('Mark scheme','key '+file.id,'link')}</div></div>`:
 `<label class="drop" data-drop="${i}"><input hidden type="file" accept=".pdf" data-file="${i}"><span>${icon('upload')}</span><b>Drop your paper here or <u>browse</u></b><small>October 2026 question bank or another PDF</small></label>`}
 ${!isBank(file)&&file?.qs.some(q=>q.id.startsWith('P1-'))?`<label>Section${select('group',[['All','All sections'],['P1','Paper 1'],['P2','Paper 2'],['A','Additional practice']])}</label>`:''}
 ${!isBank(file)&&file&&file.qs.some(q=>!q.key)&&s.mode==='Random sample'?`<label><input type="checkbox" data-i="${i}" data-k="keyed" ${s.keyed?'checked':''}> Only sample questions with an answer key</label>`:''}
 <div class="fields"><label>Question order${select('mode',['Original order','Shuffle all','Random sample','Custom selection'].map(v=>[v,v]))}</label>
 ${s.mode==='Custom selection'?`<label>Positions in section<input placeholder="1-5, 8, 10" data-i="${i}" data-k="custom" value="${esc(s.custom)}"></label>`:`<label>Questions${s.mode==='Random sample'?input(i,'count',s.count,1,n||9999):'<output>'+(file?n:'All')+'</output>'}</label>`}
 ${timed?`<label>Time (min)${input(i,'minutes',s.minutes,1,999)}</label>`:''}</div></article>`
}
function savedPapers(){
 if(!pausedPapers.length)return ''
 return `<article class="saved"><h2>${icon('clock')}Paused sessions</h2>${pausedPapers.map(s=>{
 const p=s.papers[s.p],elapsed=s.pausedAt-s.start
 return `<div class="entry row"><div><b>${esc(p.name)}</b>
 <small>Question ${s.i+1} of ${p.qs.length} · ${p.limit?time(p.limit-elapsed+999)+' left':time(elapsed)+' elapsed'}</small>
 <small>${p.qs.filter(q=>q.a).length} answered · ${new Date(s.pausedAt).toLocaleString()}</small></div>
 <div>${btn('Discard','discard '+s.id,'link')}${btn(icon('play')+'Resume paper','restore '+s.id,'primary')}</div></div>`
 }).join('')}</article>`
}
function home(){
 shell('home',isBank(source(slots[0]))?'Question bank':'New session',isBank(source(slots[0]))?'October 2026 · Choose a paper or sit both back to back.':'Import the October 2026 bank or choose your own PDF.',`
 ${savedPapers()}
 <div class="layout"><div><article><h2>Session format</h2><div class="formats">${['Single paper','Two papers'].map((t,i)=>btn(icon(i?'stack':'paper')+'<span><b>'+t+'</b><small>'+(i?'2-minute break between papers':'One continuous sitting')+'</small></span><i></i>','format '+i,dual===!!i?'chosen':'')).join('')}</div></article>
 ${active().map(setup).join('')}</div><aside><article><h2>Session summary</h2>
 <div class="switch">${btn(icon('clock')+'Timed','timed',timed?'on':'')}${btn('∞ &nbsp; Untimed','free',!timed?'on':'')}</div>
 <div id="summary"></div><p class="note">${icon('clock')} Switching tabs keeps the current timer running. Use Pause to stop both timers.</p></article>
 ${bank()?retryButton():''}
 ${btn(icon('play')+'Try a sample session','demo','sample')}</aside></div>`)
 summary()
}
function summary(){
 let a=active(),n=a.reduce((t,s)=>t+selected(s).length,0),min=a.reduce((t,s)=>t+s.minutes,0)
 const limits=a.map(s=>s.mode==='Random sample'&&source(s)?progress(source(s),pool(s)):null)
 const blocked=limits.findIndex((l,i)=>l&&a[i].count>l.capacity&&l.held.size)
 let ready=blocked<0&&a.every(s=>selected(s).length&&(s.mode!=='Random sample'||s.count<=pool(s).length&&s.count>0&&Number.isInteger(s.count))&&(!timed||Number.isInteger(s.minutes)&&s.minutes>=1&&s.minutes<=999))
 $('#summary').innerHTML=`<dl><dt>Papers</dt><dd>${a.length}</dd><dt>Questions</dt><dd>${n||'—'}</dd>${dual?'<dt>Break</dt><dd>2 min</dd>':''}<dt>Total duration</dt><dd>${timed?min+(dual?2:0)+' min':'Untimed'}</dd></dl>
 ${ready?a.map((s,i)=>{
 if(s.mode!=='Random sample')return ''
 const {total,seen,round}=progress(source(s),pool(s)),left=total-seen.size
 if(s.count<=left)return ''
 return '<p class="rollover">'+(dual?'Paper '+(i+1)+' · ':'')+(left?left+' remaining, then ':'')+(s.count-left)+' from round '+(round+1)+'.</p>'
 }).join(''):''}
 ${blocked>=0?'<p>Paused sessions reserve questions. '+(dual?'Paper '+(blocked+1)+' · ':'')+'Up to '+limits[blocked].capacity+' available. Reduce the count or finish a paused session.</p>':''}
 <button class="primary wide" data-act="start" ${ready?'':'disabled'}>Start session ${icon('arrow')}</button>${!ready&&a.every(source)?'<small>Check the question selection and time.</small>':''}`
}
function shelf(){
 shell('library','Library','Papers and answer keys saved in this browser.',`<article><div class="row"><h2>My papers (${library.length})</h2><label class="primary">Import PDF<input hidden type="file" accept=".pdf" data-file="-1"></label></div>
 ${library.map(f=>isBank(f)?`<div class="entry"><b>October 2026 question bank</b>${btn('Categories','categories '+f.id,'link')}<small>${Object.entries(sections).map(([g,t])=>t+' · '+available(f,g).length).join('   /   ')}</small>${btn('Use bank','use '+f.id)}${btn('Notes','notes '+f.id)}${btn('Remove','remove '+f.id)}</div>`:`<div class="entry"><b>${esc(f.name)}</b><small>${f.qs.length} questions · ${f.qs.filter(q=>q.key).length} answers</small><div>${btn('Use paper','use '+f.id)}${btn('Check pages','pages '+f.id)}${btn('Mark scheme','key '+f.id)}${btn('Remove','remove '+f.id)}</div></div>`).join('')||'<p>Import a question bank or a paper to reuse it here.</p>'}</article>`)
}
const refresh=()=>view==='library'?shelf():home()
async function persist(){await data('library',library);close();refresh()}
async function upload(file,i){
 if(!file)return
 show('<h2>Importing PDF</h2><p id="status">Opening…</p>')
 try{
 const rows=await scan(file,t=>$('#status').textContent=t)
 let qs=detect(rows),guess=!qs.length
 if(guess)qs=rows.map((_,j)=>({id:String(j+1),p:j+1,end:j+1,key:''}))
 const f={name:file.name,id:crypto.randomUUID(),qs,total:rows.length,guess}
 await data(f.id,file);library.push(f)
 prepare(f)
 if(i>=0||isBank(f))choose(f,Math.max(i,0))
 await persist()
 if(guess)pages(f.id)
 }catch(e){warn(e)}
}
const get=id=>library.find(f=>f.id===id)
function pages(id){
 let f=get(id)
 show(`<h2>Question pages</h2><p>${f.guess?'No headings detected. Check for covers and solutions. ':''}Enter one PDF page per question. Use a dash for a question spanning several pages. Separate questions with commas.</p>
 <label>Pages 1–${f.total}<textarea id="numbers">${f.qs.map(q=>q.p===q.end?q.p:q.p+'-'+q.end).join(', ')}</textarea></label>
 <label>Preview page<input id="preview" type="number" min="1" max="${f.total}" value="${f.qs[0].p}"></label><div id="previewBox"></div>
 ${btn('Save pages','savePages '+id,'primary')}${btn('Cancel','close')}`)
 $('#preview').onchange=async()=>{
 let box=$('#previewBox');box.innerHTML=''
 try{await paint(await documentFor(id),+$('#preview').value,box,true,isBank(get(id)))}catch{box.textContent='Choose a valid page.'}
 };$('#preview').onchange()
}
async function savePages(id){
 let f=get(id),last=0
 let qs=$('#numbers').value.split(',').map((v,i)=>{
 const [p,end=p]=v.split('-').map(Number)
 if(!/^\s*\d+(\s*-\s*\d+)?\s*$/.test(v)||p<=last||end<p||end>f.total)throw Error('Use ascending page numbers without overlaps.')
 last=end
 let old=f.qs.find(q=>q.p===p)
 return {...old,id:old?.id||'p'+p,p,end,key:old?.key||''}
 })
 f.qs=qs;f.guess=false;await persist()
}
function key(id){
 const f=get(id)
 show(`<h2>Mark scheme</h2><p>Upload a numbered answer key or edit the letters in original question order. Use – for unknown answers. Check extracted answers before saving.</p>
 <input type="file" accept=".pdf" id="mark"><p id="status"></p><label>Answers for ${f.qs.length} questions<textarea id="answers">${f.qs.map(q=>q.key||'-').join(' ')}</textarea></label><p id="keyInfo"></p>
 ${btn('Save answers','saveKey '+id,'primary')}${btn('Cancel','close')}`)
 const info=()=>$('#keyInfo').textContent=($('#answers').value.match(/[A-H]/gi)||[]).length+' answers entered'
 $('#answers').oninput=info;info()
 $('#mark').onchange=async e=>{
 try{
 const field=$('#answers'),status=$('#status'),save=modal.querySelector('.primary')
 save.disabled=true;e.target.disabled=true
 const progress=s=>status.textContent=s
 const map=keys(await scan(e.target.files[0],progress),true)
 let found=0
 // Repair previously imported one-page-per-question fallbacks on save.
 if(f.qs.length===f.total&&f.qs.every((q,i)=>q.p===i+1&&q.id===String(i+1))){
 const parsed=detect(await scan(await data(id),progress))
 if(parsed.length===f.total-1&&parsed.every((q,i)=>q.p===i+2&&map[q.id]))field.repaired=parsed
 }
 if(!field.isConnected)return
 const qs=field.repaired||f.qs
 field.parentElement.firstChild.textContent='Answers for '+qs.length+' questions'
 field.value=qs.map((q,j)=>{
 let a=map[q.id]||(!q.id.includes('-')&&map[j+1])
 if(a)found++
 return a||q.key||'-'
 }).join(' ')
 status.textContent=found+' of '+qs.length+' matched.'+(field.repaired?' Saving will exclude the cover page.':'')+(found<qs.length?' Unmatched answers kept.':'')
 info();save.disabled=false;e.target.disabled=false
 }catch(e){warn(e)}
 }
}
async function saveKey(id){
 const f=get(id),a=$('#answers').value.toUpperCase().replace(/[\s,]/g,'').replaceAll('–','-')
 const qs=$('#answers').repaired||f.qs
 if(/[^A-H-]/.test(a)||a.length!==qs.length){$('#keyInfo').textContent='Enter exactly '+qs.length+' letters or dashes.';return}
 if($('#answers').repaired){f.qs=qs;f.guess=false}
 f.qs.forEach((q,i)=>q.key=a[i]==='-'?'':a[i]);await persist()
}
const examples=[
 ['If 3ˣ = 9, what is the value of 3ˣ⁺¹?', ['6','12','18','27','81'],'D'],
 ['Which of the following is a factor of x² − x − 12?', ['x + 2','x + 3','x + 4','x − 2','x − 3'],'B'],
 ['A fair coin is tossed three times. What is the probability of exactly two heads?', ['⅛','¼','⅓','⅜','½'],'D']
]
async function documentFor(id){
 if(!docs[id])docs[id]=data(id).then(file=>open(file))
 return docs[id]
}
async function start(demo=false){
 if(!demo){
 await latest()
 if(active().some(s=>s.mode==='Random sample'&&s.count>progress(source(s),pool(s)).capacity))return home()
 }
 const papers=demo?[{name:'Sample session',limit:timed?300000:0,qs:examples.map((a,i)=>({id:String(i+1),key:a[2],example:i}))}]:active().map(s=>{
 let f=source(s),qs=[...(s.mode==='Random sample'?pool(s):selected(s))]
 if(s.mode==='Random sample')qs=drawRandom(qs,s.count,progress(f,qs))
 if(s.mode==='Shuffle all'){
 for(let i=qs.length-1;i>0;i--){
 let j=Math.floor(Math.random()*(i+1));[qs[i],qs[j]]=[qs[j],qs[i]]
 }
 }
 return {name:isBank(f)?'October 2026 · '+(sections[s.group]||mixes[s.group]):f.name,src:f.id,limit:timed?s.minutes*60000:0,qs:structuredClone(qs)}
 })
 await begin(papers,demo)
}
async function begin(papers,demo=false){
 show('<h2>Preparing papers…</h2>')
 for(const p of papers)if(p.src)await documentFor(p.src)
 close()
 const now=Date.now()
 run={papers,p:0,i:0,start:now,last:now,demo}
 save();exam()
}
const paper=()=>run.papers[run.p],question=()=>paper().qs[run.i]
function save(){localStorage.velaRun=JSON.stringify(run)}
function charge(now){account(run,now)}
function tick(){
 if(!run||run.pausedAt)return
 const now=Date.now()
 if(run.rest){
 if(now>=run.rest)return second(run.rest)
 $('#rest').textContent=time(run.rest-now+999);return
 }
 let p=paper(),elapsed=now-run.start
 charge(p.limit?Math.min(now,run.start+p.limit):now)
 if(p.limit&&elapsed>=p.limit)return finish(run.start+p.limit)
 $('#clock').textContent=(p.limit?'Time Remaining ':'Time Elapsed ')+time(p.limit?p.limit-elapsed+999:elapsed)
 if(p.limit&&p.limit-elapsed<300000)$('#clock').className='urgent'
 if(Math.floor(now/1000)!==run.saved){run.saved=Math.floor(now/1000);save()}
}
function finish(now=Date.now()){
 if(paper().limit)now=Math.min(now,run.start+paper().limit)
 close();charge(now);run.nav=false
 paper().elapsed=now-run.start
 finalizeTiming(paper())
 paper().submittedAt=now
 if(run.papers.length>run.p+1){run.rest=now+120000;save();rest();return}
 let result={papers:run.papers,date:now,demo:run.demo}
 if(!run.demo){
 view='saving';run=null
 show('<h2>Saving results…</h2>')
 updateList('history',null,current=>[result,...current]).then(saved=>{
 history=saved;localStorage.removeItem('velaRun');close();results(result)
 }).catch(()=>show('<h2>Could not save results</h2><p>Reload this tab to recover the paper and try again.</p>'))
 return
 }
 run=null;localStorage.removeItem('velaRun');results(result)
}
function rest(){
 view='rest';document.body.className=''
 main.innerHTML=`<section class="pause"><article><h2>Paper 1 submitted</h2><h1 id="rest">02:00</h1><p>Take a break. Paper 2 starts automatically.</p>${btn('Start paper 2 now','second','primary')}</article></section>`;tick()
}
function second(now=Date.now()){
 run.p++;run.i=0;run.start=now;run.last=now;delete run.rest;save();exam()
}
function pause(){
 const now=Date.now(),limit=paper().limit
 if(limit&&now>=run.start+limit)return finish(run.start+limit)
 charge(now);run.pausedAt=now;save();pausedScreen()
}
function paperLabel(p,i){
 return p.name.startsWith('October 2026 · ')?esc(p.name.slice('October 2026 · '.length)):'Paper '+(+i+1)
}
function pausedScreen(){
 view='paused';document.body.className=''
 const elapsed=run.pausedAt-run.start,p=paper()
 main.innerHTML=`<section class="pause"><article><h2>Exam paused</h2>
 <p>${paperLabel(p,run.p)} · Question ${run.i+1} of ${p.qs.length}</p>
 <h1>${time(p.limit?p.limit-elapsed+999:elapsed)}</h1>
 <p>${p.limit?'Time remaining':'Time elapsed'} · Both timers are paused</p>
 ${btn(icon('play')+'Resume exam','resume','primary')}${btn('Back to main menu','park','link')}</article></section>`
}
async function park(){
 if(view!=='paused')return
 run.id ||= crypto.randomUUID()
 const next=[run,...pausedPapers.filter(s=>s.id!==run.id)]
 show('<h2>Saving session…</h2>')
 await updateList('pausedPapers',pausedPapers,next)
 pausedPapers=next
 localStorage.removeItem('velaRun');run=null
 close();home();window.scrollTo(0,0)
}
async function restore(id){
 const s=pausedPapers.find(item=>item.id===id)
 show('<h2>Opening session…</h2>')
 for(const p of s.papers)if(p.src)await documentFor(p.src)
 // Keep the saved copy until the active session is safely stored.
 localStorage.velaRun=JSON.stringify(s)
 const next=pausedPapers.filter(item=>item.id!==id)
 await updateList('pausedPapers',pausedPapers,next)
 pausedPapers=next;run=s;close();resume()
}
async function discard(id){
 if(!confirm('Discard this paused session and its answers? Your PDFs and completed results will stay saved.'))return
 const next=pausedPapers.filter(item=>item.id!==id)
 await updateList('pausedPapers',pausedPapers,next);pausedPapers=next;home()
}
function resume(){
 const now=Date.now()
 run.start+=now-run.pausedAt;run.last=now;delete run.pausedAt
 save();exam()
}
function exam(){
 if(run.pausedAt)return pausedScreen()
 view='exam';document.body.className='exam '+scheme
 const p=paper(),q=question(),last=run.i===p.qs.length-1
 main.innerHTML=`<div class="blue"><span>Test of Mathematics for University Admission${bankPaper(p)?' · '+paperLabel(p,run.p)+' · '+esc(q.id):run.papers.length>1?' · Paper '+(run.p+1):''}</span>
 <div>${icon('clock')}<span id="clock"></span><br>${icon('stack')} ${run.i+1} of ${p.qs.length}</div></div>
 <div class="toolbar">${btn('Ⅱ Pause','pause')}${btn('−','minus')}${btn('Zoom','reset')}${btn('+','plus')}${p.src?btn(full?'Trim margins':'Full page','full'):''}${btn(icon('expand'),'screen')}
 <div class="grow"></div><button data-act="flag" id="flag" aria-pressed="${!!q.flag}">${icon('flag')} <u>F</u>lag for Review</button>
 <select aria-label="Color Scheme" id="color">${options([['','Color Scheme'],['cream','Cream'],['night','White on black']],scheme)}</select></div>
 <div class="work"><div id="page"></div><div id="choices"></div></div>
 <footer>${btn(icon('exit')+'<u>E</u>nd '+(run.papers.length>1?'Paper':'Exam'),'end')}<div class="grow"></div>
 <button data-act="prev" ${run.i===0?'disabled':''}>${icon('back')} <u>P</u>revious</button>
 ${btn(icon('grid')+'Na<u>v</u>igator','nav')}${btn((last?'Review':'<u>N</u>ext')+icon('next'),last?'nav':'next')}</footer>`
 $('#color').onchange=e=>{scheme=e.target.value;document.body.className='exam '+scheme}
 $('#page').style.zoom=zoom
 draw(p,q,$('#page'));choices()
 if(run.nav==='submit')end()
 else if(run.nav)navigatorGrid()
 tick()
}
async function draw(p,q,box){
 if(!p.src){box.textContent=examples[q.example][0];return}
 box.textContent='Loading question…'
 try{
 const doc=await documentFor(p.src)
 const content=document.createElement('div')
 let marks
 for(let n=q.p;n<=q.end;n++)marks=await paint(doc,n,content,full,isBank(get(p.src)))
 box.replaceChildren(content)
 if(marks&&(!q.options||marks.length===q.options)&&q.p===q.end&&box.id==='page'&&box.isConnected){
 content.className='annotated'
 content.append($('#choices'))
 $('#choices').marks=marks
 choices()
 }
 }catch{box.textContent='Could not display this PDF page. Try reloading the site.'}
}
function choices(){
 const q=question(),demo=examples[q.example],marks=$('#choices').marks
 $('#choices').className=demo?'vertical':''
 $('#choices').innerHTML=letters.slice(0,demo?demo[1].length:(q.options||8)).split('').map((l,i)=>`<button role="radio" aria-checked="${q.a===l}" data-act="answer ${l}" class="${q.cross?.includes(l)?'cross':''}"><i></i>${demo?demo[1][i]:l}</button>`).join('')+
 (demo?'':'<small>Right-click to strike through · Select again to clear</small>')
 if(marks){
 $('#choices').className='overlay'
 $('#choices').innerHTML=marks.map(({letter:l,x,y})=>`<button aria-label="Answer ${l}" data-act="answer ${l}" role="radio" aria-checked="${q.a===l}" class="${q.cross?.includes(l)?'cross':''}" style="left:calc(${100*x}% - 22px);top:${y*100}%"><i></i></button>`).join('')
 }
 $('#choices').oncontextmenu=e=>{
 const b=e.target.closest('button');if(!b)return
 e.preventDefault();let l=b.dataset.act.at(-1)
 if(q.a===l)return
 q.cross=(q.cross||'').includes(l)?q.cross.replace(l,''):(q.cross||'')+l
 choices();save()
 }
}
function answer(l){
 if(!$('#choices [data-act="answer '+l+'"]'))return
 let q=question();q.a=q.a===l?'':l;q.cross=q.cross?.replace(l,'');choices();save()
}
function go(i){
 if(!paper().qs[i])return
 charge(Date.now());run.nav=false;run.i=+i;close();save();exam()
}
function navigatorGrid(filter='All'){
 charge(Date.now());run.nav=true;save()
 const qs=paper().qs
 show(`<h2>Navigator</h2><p>${qs.filter(q=>q.a).length} of ${qs.length} answered · ${qs.filter(q=>q.flag).length} flagged</p>
 ${['All','Unanswered','Flagged'].map(k=>btn(k,'nav '+k,k===filter?'primary':'')).join('')}
 <div class="grid">${qs.map((q,i)=>filter==='Unanswered'&&q.a||filter==='Flagged'&&!q.flag?'':btn((i+1)+(q.flag?' ⚑':''),'go '+i,(q.a?'done ':'')+(i===run.i?'here':''))).join('')||'None'}</div>
 ${btn('Return to question','return')}${btn('End paper','end','primary')}`)
}
function end(){
 charge(Date.now());run.nav='submit';save()
 const n=paper().qs.filter(q=>!q.a).length
 show(`<h2>Submit ${paperLabel(paper(),run.p)}?</h2><p>${n?n+' unanswered.':'All questions answered.'} You cannot change your answers after submission.</p>${btn('Review','nav')}${btn('Submit paper','submit','primary')}`)
}
function score(qs){
 const marked=qs.filter(q=>q.key)
 return marked.length?marked.filter(q=>q.key===q.a).length+' / '+marked.length:'Ungraded'
}
const date=r=>new Date(r.date).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
const all=r=>r.papers.flatMap(p=>p.qs)
function graph(values,labels,unit){
 let max=Math.max(1,...values)
 return '<div class="graph">'+values.map((v,i)=>`<div title="${esc(labels[i])} · ${unit(v)}"><small>${unit(v)}</small><div style="height:${Math.max(2,108*v/max)}px"></div><small>${esc(labels[i])}</small></div>`).join('')+'</div>'
}
function retryPool(mode='Both',scope=null){
 const f=bank()
 if(!f)return []
 const ids=new Set(pendingRows(questionLog(history,bankPaper)).filter(r=>mode==='Both'||mode===r.status).map(r=>r.q.id))
 return available(f,'Mix').filter(q=>ids.has(q.id)&&(!scope||scope.has(q.id)))
}
function missedIds(p){
 return new Set(p.qs.filter(q=>!q.a||q.key&&q.a!==q.key).map(q=>q.id))
}
function retryButton(){
 const n=retryPool().length
 return n?btn('Retry mistakes &amp; skipped · '+n,'retry','retry'):''
}
function retry(j){
 const scope=j===undefined?null:missedIds(review.papers[j])
 const countFor=mode=>retryPool(mode,scope).length
 const n=countFor('Both')
 if(!n)return
 const modes=[['Both','Mistakes + skipped'],['Mistakes','Mistakes only'],['Skipped','Skipped only']]
 show(`<h2>Retry paper</h2><p>Draw from the October bank. A correct answer on any submitted paper clears that question from your retry list.</p>
 <label>${scope?'From this paper':'From all papers'}<select id="retryMode">${options(modes.map(([v,t])=>[v,t+' · '+countFor(v)]).filter(([v])=>countFor(v)),'Both')}</select></label>
 <div class="fields"><label>Questions<input type="number" id="retryCount" min="1" max="${n}" value="${n}"></label>
 <label>Minutes<input type="number" id="retryMinutes" min="1" max="999" value="${Math.min(999,Math.ceil(n*3.75))}" disabled></label></div>
 <label><input id="retryFree" type="checkbox" checked> Untimed</label>
 <p id="retryInfo"></p>${btn('Start retry paper',scope?'startRetry '+j:'startRetry','primary')}${btn('Cancel','close')}`)
 const count=$('#retryCount'),minutes=$('#retryMinutes')
 $('#retryMode').onchange=()=>{count.value=count.max=countFor($('#retryMode').value);count.oninput()}
 count.oninput=()=>{minutes.value=Math.min(999,Math.ceil(+count.value*3.75))}
 $('#retryFree').onchange=e=>minutes.disabled=e.target.checked
}
async function startRetry(j){
 const count=+$('#retryCount').value,mins=+$('#retryMinutes').value,free=$('#retryFree').checked
 const pool=retryPool($('#retryMode').value,j===undefined?null:missedIds(review.papers[j]))
 if(!Number.isInteger(count)||count<1||count>pool.length||!free&&(!Number.isInteger(mins)||mins<1||mins>999)){
 $('#retryInfo').textContent='Check the question count and time.';return
 }
 const qs=drawRandom(pool,count,{seen:new Set()})
 await begin([{name:'October 2026 · Retry',src:bank().id,limit:free?0:mins*60000,qs:structuredClone(qs)}])
}
function log(mode='Answered'){
 const rows=questionLog(history,bankPaper)
 const pending=new Set(pendingRows(rows))
 shell('log','Question history','October 2026 question bank · Each attempt is listed by submission time.',`
 ${retryButton()}
 <article class="log"><div class="row"><div id="logTabs"></div>
 <div class="logFilters"><select id="origin" aria-label="Source"><option value="">All sources</option><option value="paperP1">Paper 1 by skill</option><option value="paperP2">Paper 2 by skill</option><option value="P1">P1 only</option><option value="P2">P2 only</option><option value="A">A only</option></select>
 <input id="findId" type="search" aria-label="Find question" placeholder="Find ID, e.g. P1-95"></div></div>
 <div id="logRows"></div></article>`)
 let page=0
 function render(){
 const term=$('#findId').value.trim().toUpperCase(),prefix=$('#origin').value
 const matches=rows.filter(({q})=>(!prefix||q.id.startsWith(prefix+'-')||prefix==='paper'+paperFor(q.id))&&q.id.includes(term))
 const filter=t=>matches.filter(r=>t==='Answered'?r.q.a:pending.has(r)&&r.status===t)
 $('#logTabs').innerHTML=['Answered','Mistakes','Skipped'].map(t=>`<button data-filter="${t}" aria-pressed="${t===mode}">${t} · ${filter(t).length}</button>`).join('')
 const list=filter(mode),start=page*30
 const visible=list.slice(start,start+30)
 $('#logRows').innerHTML=list.length?`<h3>Time per question</h3>
 ${graph(visible.map(r=>shown(r.q)),visible.map(r=>r.q.id),time)}
 <p>${new Set(list.map(r=>r.q.id)).size} unique questions · Select an ID to review the question and solution.</p>
 <div class="scroll"><table><thead><tr><th>Source ID</th><th>Submitted</th><th>Question</th><th>Your answer</th><th>Correct answer</th><th>Time spent</th></tr></thead>
 <tbody>${list.slice(start,start+30).map(({q,h,j,i,status,date:when})=>{
 const p=history[h].papers[j]
 return `<tr><td>${get(p.src)||bank()?btn(esc(q.id),'logReview '+h+' '+j+' '+i,'link'):esc(q.id)}${q.flag?' ⚑':''}</td><td>${date({date:when})}</td><td>${esc(p.name.replace('October 2026 · ',''))} · Q${i+1}</td><td class="${status==='Correct'?'good':status==='Mistakes'?'bad':''}">${q.a||'—'}</td><td>${q.key||'—'}</td><td>${time(shown(q))}</td></tr>`
 }).join('')}</tbody></table></div>
 ${list.length>30?`<div class="row"><button id="older" ${page?'':'disabled'}>Previous</button><small>${start+1}–${Math.min(start+30,list.length)} of ${list.length}</small><button id="more" ${start+30<list.length?'':'disabled'}>Next</button></div>`:''}`:'<p>No matching attempts. Submitted October bank papers appear here.</p>'
 if($('#more')){
 $('#older').onclick=()=>{page--;render();$('#logTabs').scrollIntoView()}
 $('#more').onclick=()=>{page++;render();$('#logTabs').scrollIntoView()}
 }
 }
 $('#logTabs').onclick=e=>{if(e.target.dataset.filter){mode=e.target.dataset.filter;page=0;render()}}
 $('#findId').oninput=$('#origin').onchange=()=>{page=0;render()}
 render()
}
function stats(){
 review=null
 let recent=history.slice(0,12).reverse(),graded=recent.filter(r=>all(r).some(q=>q.key))
 const attempts=questionLog(history,bankPaper).map(r=>r.q).filter(q=>q.key)
 const bySection=Object.entries(sections).map(([g,title])=>{
 const qs=attempts.filter(q=>paperFor(q.id)===g)
 return qs.length?`<tr><td>${title}</td><td>${score(qs)}</td><td>${time(qs.reduce((sum,q)=>sum+(q.ms||0),0)/qs.length)}</td></tr>`:''
 }).join('')
 shell('stats','Performance','Your completed sessions, in this browser.',coveragePanel()+(history.length?`
 ${bySection?`<article><h2>Bank performance</h2><table><thead><tr><th>Section</th><th>Correct / graded</th><th>Average time</th></tr></thead><tbody>${bySection}</tbody></table></article>`:''}
 <div class="charts"><article><h2>Score over time</h2>${graded.length?graph(graded.map(r=>{let m=all(r).filter(q=>q.key);return Math.round(100*m.filter(q=>q.key===q.a).length/m.length)}),graded.map(r=>'#'+(history.length-history.indexOf(r))),v=>v+'%'):'<p>Add a mark scheme to see scores.</p>'}</article>
 <article><h2>Average time per question</h2>${graph(recent.map(r=>all(r).reduce((a,q)=>a+(q.ms||0),0)/all(r).length),recent.map(r=>'#'+(history.length-history.indexOf(r))),time)}</article></div>
 <article><h2>Session history</h2>${history.map((r,i)=>`<div class="entry"><b>#${history.length-i} · ${date(r)} · ${score(all(r))}</b><small>${r.papers.map(p=>esc(p.name)).join(' + ')}</small>${btn('View results','result '+i,'link')}${btn(r.papers.length>1?'Delete session':'Delete paper','askDelete '+i,'link')}</div>`).join('')}</article>`:'<article><h2>No sessions yet</h2><p>Complete a paper to see your scores and timing graphs here.</p>'+btn('New session','home','primary')+'</article>'))
}
function timingSummary(p){
 const t=breakdown(p)
 const items=[['Questions',t.questions]]
 if(p.timing)items.push(['Navigator',t.navigator],['Submission screen',t.confirmation])
 if(t.untracked)items.push(['Untracked',t.untracked])
 items.push(['Total',t.total])
 return `<div class="timing">${items.map(([label,value])=>'<div><small>'+label+'</small><b>'+time(value)+'</b></div>').join('')}</div>
 ${t.untracked?'<p>Earlier timing data cannot separate time away from questions, navigation and rounding.</p>':''}`
}
function results(r){
 review=r
 shell('stats','Session results',date(r)+(r.demo?' · Sample session, excluded from history':''),`
 <article><div class="row"><h2>Raw score · ${score(all(r))}</h2>${btn('New session','home','primary')}</div>
 <p>${all(r).filter(q=>q.key).length} of ${all(r).length} questions have a key. Only keyed questions count towards the score.</p></article>
 ${!r.demo&&r.papers.some(bankPaper)?coveragePanel():''}
 ${r.papers.map((p,j)=>`<article><h2>${paperLabel(p,j)} · ${score(p.qs)}</h2><p>${esc(p.name)} · ${time(p.elapsed)} elapsed</p>
 ${timingSummary(p)}
 ${bankPaper(p)&&retryPool('Both',missedIds(p)).length?btn('Retry missed questions','retry '+j,'retry'):''}
 ${!r.demo?btn('Export PDF','exportPaper '+j,'primary')+btn('Delete paper','askDelete '+history.indexOf(r)+' '+j,'link'):''}<h3>Time per question</h3>${graph(p.qs.map(shown),p.qs.map((_,i)=>'Q'+(i+1)),time)}
 <p>Choose a question below to review your answer${isBank(get(p.src))?' and the worked solution':''}.</p>
 <table><thead><tr><th>Question</th><th>Source</th><th>Answer</th><th>Correct answer</th><th>Time</th></tr></thead>
 <tbody>${p.qs.map((q,i)=>`<tr><td>${!p.src||get(p.src)?btn('Q'+(i+1),'inspect '+j+' '+i,'link'):'Q'+(i+1)}${q.flag?' ⚑':''}</td><td>${esc(q.id)}</td><td class="${q.key?q.key===q.a?'good':'bad':''}">${q.a||'—'}</td><td>${q.key||'—'}</td><td>${time(shown(q))}</td></tr>`).join('')}</tbody></table></article>`).join('')}`)
}
function exportPaper(j){
 const p=review.papers[j],file=get(p.src)||(bankPaper(p)&&bank())
 if(!file)return show('<h2>PDF unavailable</h2><p>The original paper is missing from this browser’s library.</p>'+btn('Close','close'))
 const entries=p.qs.map((q,i)=>{
 const original=file.qs.find(x=>x.id===q.id)
 return {number:i+1,q:{...q,key:q.key||original?.key},solution:original?.solution,time:time(shown(q))}
 })
 show(`<h2>Export paper ${+j+1}</h2><p>Includes the questions, your answers, the answer key and time spent. The PDF is generated in this browser.</p>
 <label>Questions<select id="exportType">
 <option value="all">Entire paper</option><option value="miss">Mistakes and skipped</option>
 <option value="flag">Flagged</option><option value="custom">Custom selection</option></select></label>
 <div class="exportGrid">${entries.map(({q,number})=>`<label><input type="checkbox" checked> Q${number} · ${esc(q.id)}</label>`).join('')}</div>
 ${entries.some(e=>e.solution)?'<label><input id="worked" type="checkbox"> Include worked solutions</label>':''}
 <p id="exportInfo"></p><button class="primary" id="downloadReview">Download PDF</button>${btn('Cancel','close')}`)
 const boxes=[...modal.querySelectorAll('.exportGrid input')],type=$('#exportType')
 const download=$('#downloadReview'),info=$('#exportInfo')
 function update(){
 const n=boxes.filter(b=>b.checked).length
 info.textContent=n+' of '+boxes.length+' selected';download.disabled=!n
 }
 type.onchange=()=>{
 boxes.forEach((b,i)=>{
 const {q}=entries[i]
 b.checked=type.value==='all'||type.value==='miss'&&(!q.a||q.key&&q.a!==q.key)||type.value==='flag'&&!!q.flag
 })
 update()
 }
 boxes.forEach(b=>b.onchange=()=>{type.value='custom';update()})
 update()
 download.onclick=async()=>{
 const selected=entries.filter((_,i)=>boxes[i].checked),worked=$('#worked')?.checked
 download.disabled=true

 for(const control of modal.querySelectorAll('input,select'))control.disabled=true
 const active=()=>download.isConnected&&modal.open
 try{
 const {reviewPdf}=await import('./export.js?v=display1')
 const blob=await reviewPdf(await documentFor(file.id),selected,worked,isBank(file),(i,n)=>{
 if(!active())throw Error('Cancelled')
 info.textContent='Preparing question '+i+' of '+n+'…'
 })
 if(!active())return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='Vela-review-'+review.date+'-paper-'+(+j+1)+'.pdf'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 close()
 }catch(e){if(active())warn(e)}
 }
}
function askDelete(i,j){
 const r=history[i],single=j!==undefined
 const target=single?'paper '+(+j+1):'session'
 const papers=single?[r.papers[j]]:r.papers
 show(`<h2>Delete this ${target}?</h2><p>${date(r)} · ${papers.map(p=>esc(p.name)).join(' + ')}</p>
 <p>This removes the selected results and updates your graphs. Library PDFs and other attempts stay saved. This cannot be undone.</p>
 ${btn('Cancel','close')}${btn('Delete '+target,'erase '+i+(single?' '+j:''),'primary')}`)
}
async function erase(i,j){
 const next=history.slice()
 if(j===undefined||next[i].papers.length===1)next.splice(+i,1)
 else next[i]={...next[i],papers:next[i].papers.filter((_,index)=>index!==+j)}
 await updateList('history',history,next)
 history=next;review=null;close();stats()
}
const written=new Set(JSON.parse(localStorage.velaWritten||'[]'))
let notebookGroup='All',currentNote=localStorage.velaNote
function notebook(){
 const f=bank()
 if(!f)return shell('notebook','Notebook','Untimed practice on paper.',`<article><h2>Import the October 2026 bank</h2><p>Open questions without a single markable answer, then reveal the source solution.</p>${btn('Open library','library','primary')}</article>`)
 const items=f.qs.filter(q=>q.issue&&(notebookGroup==='All'||paperFor(q.id)===notebookGroup||q.id.startsWith(notebookGroup.slice(3)+'-')&&notebookGroup.startsWith('src')))
 const q=items.find(q=>q.id===currentNote)||items.find(q=>!written.has(q.id))||items[0]
 const index=items.indexOf(q)
 currentNote=localStorage.velaNote=q.id
 shell('notebook','Notebook','Solve on paper, then check the worked solution.',`
 <article class="notebook">
 <div class="row"><h2>${items.filter(x=>written.has(x.id)).length} / ${items.length} done</h2>
 <select aria-label="Notebook section" id="noteGroup">${options(Object.entries({All:'All notebook questions',P1:'Paper 1 by skill',P2:'Paper 2 by skill',srcP1:'P1 only',srcP2:'P2 only',srcA:'A only'}),notebookGroup)}</select></div>
 <div class="row note-controls">
 <button data-act="note ${items[index-1]?.id}" ${index?'':'disabled'}>Previous</button>
 <select id="notePick" aria-label="Notebook question">${options(items.map(x=>[x.id,x.id+(written.has(x.id)?' ✓':'')]),q.id)}</select>
 <button data-act="note ${items[index+1]?.id}" ${index===items.length-1?'disabled':''}>Next</button></div>
 <p>${sections[paperFor(q.id)]} · ${skillFor(q.id)}</p><small>${esc(q.issue)} This question is ungraded.</small>
 <div id="promptPage" class="sheet"></div>
 <div class="row">${btn(written.has(q.id)?'Mark unfinished':'Mark done','written','link')}${btn('Show solution','reveal','primary')}</div>
 <div class="sheet" hidden id="answerPage"></div></article>`)
 $('#noteGroup').onchange=e=>{notebookGroup=e.target.value;notebook()}
 $('#notePick').onchange=e=>{currentNote=e.target.value;notebook()}
 draw({src:f.id},q,$('#promptPage'))
}
const actions={
 retry,startRetry,exportPaper,
 log,logReview:(h,j,i)=>{review=history[h];actions.inspect(j,i)},
 park,restore,discard,
 pause,resume,
 notebook,note:id=>{currentNote=id;notebook()},
 written:()=>{
 if(written.has(currentNote))written.delete(currentNote)
 else written.add(currentNote)
 localStorage.velaWritten=JSON.stringify([...written]);notebook()
 },
 reveal:()=>{
 const box=$('#answerPage'),f=bank(),n=f.qs.find(q=>q.id===currentNote).solution
 box.hidden=!box.hidden
 $('[data-act="reveal"]').textContent=box.hidden?'Show solution':'Hide solution'
 if(!box.hidden){draw({src:f.id},{p:n,end:n},box);box.scrollIntoView({block:'nearest'})}
 },
 resetBank:()=>show('<h2>Reset both progress counters?</h2><p>All bank questions will be available again. Your scores, notebook and PDFs will stay saved.</p>'+btn('Cancel','close')+btn('Reset progress','confirmReset','primary')),
 confirmReset:()=>{localStorage.velaReset=Date.now();close();view==='stats'?stats():home()},
 askDelete,erase,
 home,library:shelf,stats,close,pages,key,savePages,saveKey,
 categories,notes,theme:()=>{
 const dark=document.body.classList.toggle('dark')
 localStorage.velaTheme=dark?'dark':'light'
 $('.theme').textContent=dark?'☀ Light mode':'☾ Dark mode'
 },
 group:(i,g)=>{slots[i].group=g;slots[i].custom='';slots[i].count=Math.min(slots[i].count,pool(slots[i]).length);home()},
 format:i=>{dual=!!+i;if(dual&&isBank(source(slots[0]))){slots[0].group='P1';if(!slots[1].src)choose(source(slots[0]),1)}home()},timed:()=>{timed=true;home()},free:()=>{timed=false;home()},
 use:id=>{choose(get(id),0);home()},change:i=>{slots[i]=slot();home()},
 remove:async id=>{
 if(pausedPapers.some(s=>s.papers.some(p=>p.src===id)))return show('<h2>Paper in use</h2><p>Finish or discard the paused session under New session before removing this PDF.</p>'+btn('Close','close'))
 if(!confirm('Remove this paper? Scores will remain, but you will lose its question previews.'))return
 library=library.filter(f=>f.id!==id);slots=slots.map(s=>s.src===id?slot():s)
 await persist();await data(id,null);delete docs[id]
 },
 start:()=>start(),demo:()=>start(true),second:()=>second(),answer,go,nav:navigatorGrid,end,submit:()=>finish(),
 return:()=>go(run.i),next:()=>go(run.i+1),prev:()=>go(run.i-1),
 flag:()=>{let q=question();q.flag=!q.flag;$('#flag').setAttribute('aria-pressed',q.flag);save()},
 plus:()=>$('#page').style.zoom=zoom=Math.min(3,zoom+.2),
 minus:()=>$('#page').style.zoom=zoom=Math.max(.6,zoom-.2),
 reset:()=>$('#page').style.zoom=zoom=1,full:()=>{full=!full;exam()},
 screen:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),
 result:i=>results(history[i]),inspect:(j,i)=>{
 let p=review.papers[j],q=p.qs[i]
 if(!get(p.src)&&bankPaper(p)&&bank())p={...p,src:bank().id}
 const original=get(p.src)?.qs.find(x=>x.id===q.id)
 show('<div class="row"><h2>Question '+(+i+1)+' · '+esc(q.id)+'</h2>'+btn('Close','close')+'</div>'+(bankPaper(p)&&skillFor(q.id)?'<p>'+sections[paperFor(q.id)]+' · '+skillFor(q.id)+'</p>':'')+'<p>Your answer <b>'+(q.a||'Unanswered')+'</b> · Correct answer <b>'+(q.key||original?.key||'Unknown')+'</b></p><div id="inspect"></div>'+(original?.solution?'<h3>Worked solution</h3><div id="solution"></div>':'')+btn('Close','close'))
 draw(p,q,$('#inspect'))
 if(original?.solution)draw(p,{p:original.solution,end:original.solution},$('#solution'))
 }
}
document.onclick=async e=>{
 let b=e.target.closest('[data-act]');if(!b)return
 let [fn,...args]=b.dataset.act.split(' ')
 try{await actions[fn](...args)}catch(err){warn(err)}
}
document.oninput=e=>{
 let t=e.target,{i,k}=t.dataset
 if(!k)return
 let s=slots[i];s[k]=t.type==='number'?Number(t.value):t.value
 if(k==='src'&&source(s)){choose(source(s),+i);home();return}
 if(t.type==='checkbox'){s.keyed=t.checked;summary();return}
 if(t.tagName==='SELECT'){if(k==='mode'||k==='src')s.keyed=false;s.count=Math.min(pool(s).length||20,20);home()}else summary()
}
document.onchange=e=>{if(e.target.dataset.file)upload(e.target.files[0],+e.target.dataset.file)}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();let d=e.target.closest('[data-drop]');if(d)upload(e.dataTransfer.files[0],+d.dataset.drop)}
modal.oncancel=e=>{if(run){e.preventDefault();go(run.i)}else if($('#status')&&!$('#mark'))e.preventDefault()}
document.onkeydown=e=>{
 if(view!=='exam'||modal.open||e.repeat||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return
 let k=e.key.toUpperCase()
 if(!e.altKey&&/^[A-I]$/.test(k))return answer(k)
 let fn=({ARROWLEFT:'prev',ARROWRIGHT:'next',N:'next',P:'prev',V:'nav',F:'flag',E:'end'})[k]
 if(fn){e.preventDefault();if(fn==='next'&&run.i===paper().qs.length-1)fn='nav';actions[fn]()}
}
function checkpoint(){if(run){charge(Date.now());save();tick()}}
document.addEventListener('visibilitychange',checkpoint)
window.onpagehide=checkpoint
if(run){run.rest?rest():exam()}else home()
setInterval(tick,250)
