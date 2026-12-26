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
export async function paint(doc,n,box,full=false){
 const page=await doc.getPage(n),view=page.getViewport({scale:2.5})
 const c=document.createElement('canvas')
 c.width=Math.ceil(view.width);c.height=Math.ceil(view.height)
 const ctx=c.getContext('2d',{willReadFrequently:true})
 await page.render({canvasContext:ctx,viewport:view}).promise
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


