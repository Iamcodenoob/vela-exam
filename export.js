import {PDFDocument,StandardFonts,rgb} from './vendor/pdf-lib.esm.min.js'
import {paint} from './pdf.js?v=display1'

// Render only visible page content. Some bank pages have unrelated questions
// outside the clipping region of the underlying PDF text layer.
export async function reviewPdf(doc,entries,includeSolutions,octoberBank,progress){
 const out=await PDFDocument.create()
 out.setTitle('Vela question review')
 const regular=await out.embedFont(StandardFonts.Helvetica)
 const bold=await out.embedFont(StandardFonts.HelveticaBold)
 const teal=rgb(.03,.40,.35),ink=rgb(.08,.17,.19)
 async function pageFor(entry,n,solution=false){
 const {q,number,time}=entry
 const holder=document.createElement('div')
 await paint(doc,n,holder,false,octoberBank)
 const canvas=holder.firstChild
 const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
 canvas.width=canvas.height=0
 const image=await out.embedJpg(await jpg.arrayBuffer())
 const page=out.addPage([595,842])
 const label=(text,x,y,size,font=regular,color=ink)=>page.drawText(text,{x,y,size,font,color})
 label('VELA   /   '+(solution?'WORKED SOLUTION':'QUESTION REVIEW'),32,801,10,bold,teal)
 label('Page '+out.getPageCount(),514,801,10)
 const part=!solution&&q.end>q.p?'    ('+(n-q.p+1)+' of '+(q.end-q.p+1)+')':''
 label('Q'+number+'    /    '+q.id+part,32,765,18,bold)
 label('Your answer: '+(q.a||'Skipped'),32,737,11)
 label('Correct answer: '+(q.key||'Unknown'),206,737,11,bold,teal)
 label('Time: '+time+(q.flag?'    Flagged':''),404,737,11)
 page.drawLine({start:{x:32,y:718},end:{x:563,y:718},thickness:1,color:teal})
 const scale=Math.min(531/image.width,663/image.height,.66)
 const width=image.width*scale,height=image.height*scale
 page.drawImage(image,{x:32,y:695-height,width,height})
 }
 for(const [i,entry] of entries.entries()){
 progress(i+1,entries.length)
 for(let n=entry.q.p;n<=entry.q.end;n++)await pageFor(entry,n)
 if(includeSolutions&&entry.solution)await pageFor(entry,entry.solution,true)
 }
 return new Blob([await out.save()],{type:'application/pdf'})
}
