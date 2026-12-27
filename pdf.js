import {getDocument,GlobalWorkerOptions} from './vendor/pdf.min.mjs'
GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
export async function open(file){
 return getDocument({data:await file.arrayBuffer(),standardFontDataUrl:new URL('./vendor/standard_fonts/',location.href).href,wasmUrl:new URL('./vendor/wasm/',location.href).href}).promise
}
export async function scan(file,status){
 const doc=await open(file), rows=[]
 try{
 for(let i=1;i<=doc.numPages;i++){
 if(i%5===1)status('Reading page '+i+' of '+doc.numPages)
 const p=await doc.getPage(i)
 rows.push((await p.getTextContent()).items.map(t=>t.str?.trim()).filter(Boolean).join(' '))
 p.cleanup()
 }
 return rows
 }finally{await doc.loadingTask.destroy()}
}
export function keys(rows,table=false){
 const map={}
 // Keep the printed question number across continuation pages. A number
 // just before "Answer:" in worked maths is usually the computed result.
 if(table){
 let current
 const worked={}
 for(const row of rows){
 const heading=row.match(/^(?:\d+\s+)?Q(?:uestion)?\s*(\d+)\b/i)
 if(heading)current=heading[1]
 if(!current)continue
 const answer=row.match(/\bAnswer\s*:\s*([A-H])\b/i)
 if(answer)worked[current]=answer[1].toUpperCase()
 }
 if(Object.keys(worked).length&&rows.some(s=>/\bSolution\s*:/i.test(s)))return worked
 }
 for(const s of rows){
 const id=s.match(/^((?:P[12]|A)-\d+)\. Worked solution/i)
 if(id){
 // A standalone ninth choice is distinct from Roman-numeral statements.
 if(/\bAnswer:\s*I\s*$/.test(s)){map[id[1]]='I';continue}
 let letter=s.match(/\bAnswer(?:[:.]|\s)\s*([A-H])(?=[.:\s]|$)/)?.[1]||s.match(/\bAnswer.*?\((?:option )?([A-H])\)\.?\s*\d*$/)?.[1]
 letter ||= s.match(/\boption ([A-H])\./)?.[1]
 if(letter)map[id[1]]=letter
 continue
 }
 for(const m of s.matchAll(/(?:Question\s*|Q\s*)?(\d+)\s*[.):-]?\s*(?:Correct )?Answer\s*[:.-]?\s*([A-H])\b/gi))map[m[1]]=m[2].toUpperCase()
 if(table&&!/correct answer/i.test(s)&&/^(?:(?:question|number|no\.?|answer|key|mark|scheme|q|paper|\d+)\s+)*(?:(?:P[12]-|A-)?\d+\s*[.):-]?\s+[A-H]\b)/i.test(s)){
 for(const m of s.matchAll(/\b((?:P[12]-|A-)?\d{1,4})\s*[.):-]?\s+([A-H])\b/g))map[m[1]]=m[2]
 }
 }
 return map
}
export function detect(rows){
 // Some papers put the page number before the plain question number.
 // Require a complete sequence after the cover before skipping it.
 const numbered=rows.slice(1).map((row,i)=>{
 const match=row.match(/^(\d+)\s+(\d+)\s+\S/)
 if(+match?.[1]===i+2&&+match?.[2]===i+1)
 return {id:match[2],p:i+2,end:i+2,key:''}
 })
 if(numbered.length>=2&&numbered.every(Boolean))return numbered
 let list=[],key=keys(rows),bank=false
 for(let i=0;i<rows.length;i++){
 let s=rows[i],m=s.match(/^((?:P[12]|A)-\d+)\./),q=s.match(/^(?:Question|Q)\s*(\d+)\b/i)
 if(/^(?:Worked solutions?|Solutions\b|Mark scheme|Answer key)/i.test(s)||q&&/Correct answer:/i.test(s))break
 if(m||q){
 let id=(m||q)[1]
 if(list.some(x=>x.id===id))break
 bank ||= !!m
 list.push({id,p:i+1,end:i+1,key:key[id]||''})
 }else if(!bank&&list.length&&s.trim()&&!/^\d+$/.test(s))list.at(-1).end=i+1
 }
 return list
}
export async function paint(doc,n,box,full=false,octoberBank=false){
 const page=await doc.getPage(n),view=page.getViewport({scale:2.5})
 const c=document.createElement('canvas')
 c.width=Math.ceil(view.width);c.height=Math.ceil(view.height)
 const ctx=c.getContext('2d',{willReadFrequently:true})
 await page.render({canvasContext:ctx,viewport:view}).promise
 if(octoberBank&&doc.numPages===1130)repairBankPage(ctx,n,view.scale)
 // Trim surrounding whitespace and isolated page numbers while keeping vector diagrams.
 let left=0,top=0
 if(!full){
 let w=c.width,h=c.height,data=ctx.getImageData(0,0,w,h).data,x0=w,y0=h,x1=0,y1=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 if(y>h*.93&&x>w*.45&&x<w*.55)continue
 if(data[(y*w+x)*4]<235){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 }
 if(x1>x0){
 let l=Math.max(0,x0-10),t=Math.max(0,y0-10)
 left=l;top=t
 let cut=ctx.getImageData(l,t,Math.min(w-l,x1-l+12),Math.min(h-t,y1-t+12))
 c.width=cut.width;c.height=cut.height;ctx.putImageData(cut,0,0)
 }
 }
 c.style.width=c.width*.64+'px';box.append(c)
 if(full)return
 const items=(await page.getTextContent()).items
 const marks=items.filter(t=>/^[A-I]\.$/.test(t.str?.trim())).map(t=>{
 const [x,y]=view.convertToViewportPoint(t.transform[4],t.transform[5])
 return {letter:t.str.trim()[0],x:(x-left)/c.width,y:(y-top-t.height*.9)/c.height}
 })
 if(marks.length>=4&&marks.every((m,i)=>m.letter==='ABCDEFGHI'[i]&&Math.abs(m.x-marks[0].x)*c.width<15&&(!i||m.y>marks[i-1].y)))return marks
}



// Local rendering corrections for the 1,130-page October edition only.
// Coordinates are in PDF points from the top left. Never modify the source file.
function repairBankPage(ctx,n,scale){
 const debris={46:[270,213,12,9],238:[434,173,13,8],242:[380,158,15,11]}
 if(!debris[n]&&![13,96,547].includes(n))return
 ctx.save()
 ctx.setTransform(scale,0,0,scale,0,0)
 const clear=(...rect)=>{ctx.fillStyle='#fff';ctx.fillRect(...rect);ctx.fillStyle='#111'}
 if(debris[n])clear(...debris[n])
 if(n===13){
 // Restore the lower four plots under the original E-H labels.
 clear(108,216,370,62)
 for(let i=0;i<4;i++){
 const x=158+90*i,y=264
 ctx.beginPath()
 ctx.moveTo(x-41,y);ctx.lineTo(x+42,y)
 ctx.moveTo(x,y+6);ctx.lineTo(x,y-46)
 ctx.strokeStyle='#999';ctx.lineWidth=.45;ctx.stroke()
 ctx.strokeStyle='#111';ctx.lineWidth=.85
 for(const dir of i%2?[-1,1]:[1]){
 ctx.beginPath()
 for(let t=2.5;t<=40;t+=.1){
 const height=i<2?Math.max(100/t,t):100/t+.54*t-4.7
 ctx.lineTo(x+dir*t,y-height)
 }
 ctx.stroke()
 }
 }
 }
 if(n===96){
 clear(65,100,465,90)
 ctx.font='11px Georgia, serif'
 const lines=['Let f(x) = ax² + bx + c. Stretch its graph vertically by a factor of 2 to obtain g(x).',
 'Translate the original graph 6 units to the right to obtain h(x).',
 'Given h(x) + g(x) = 30x² + 30x + 30, find a + b + c.']
 lines.forEach((line,i)=>ctx.fillText(line,74,117+20*i,440))
 }
 if(n===547){
 // The scan stops at IV. Continue the displayed attempt, retaining all seven options.
 const canvas=ctx.canvas
 const start=Math.round(216*scale),height=Math.round(126*scale)
 ctx.drawImage(canvas,0,start,canvas.width,height,0,286,canvas.width/scale,height/scale)
 clear(65,193,460,93)
 ctx.font='10.5px Georgia, serif'
 ctx.fillText('V.   sin(2x) = 0  or  tan x = 0.',82,206)
 ctx.fillText('VI.  x = 0, π/2, π, 3π/2 or 2π.',82,224)
 ctx.fillText('Identify the first incorrect step.',70,250)
 ctx.font='italic 9px Georgia, serif'
 ctx.fillText('Lines V and VI are adapted because the original scan is incomplete.',70,268)
 }
 ctx.restore()
}
