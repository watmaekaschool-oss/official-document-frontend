import {useEffect,useState} from 'react'
import {bytes,download,fileData,obj,role,rows,str,type Rpc} from './api'
import {useTask} from './Common'
import type {Doc,Dashboard,Obj} from './types'
import {pdfLib} from './pdf'
export function Details({readOnly=false,rpc,doc,db,saved,source,expectedFileId,admin}:{readOnly?:boolean;rpc:Rpc;doc:Doc;db:Dashboard;saved:(msg:string,next:boolean)=>Promise<void>;source:string;expectedFileId:string;admin:()=>void}){
 const {busy,run,warn,error}=useTask(),[detail,set]=useState<Obj>({}),[people,list]=useState<Obj[]>([]),[ids,select]=useState<string[]>([])
 const [trail,log]=useState<Obj[]>([])
 const {docId}=doc,r=role(db.user.role),clerk=r==='ธุรการ',recipients=rows(detail.recipients)
 useEffect(()=>{void run(async()=>{const d=obj(await rpc('getDocumentDetailsFast',docId,true,true));set(d);select(rows(d.recipients).map(p=>str(p.userId)))})},[docId])
 async function merge(files:File[]){
  if(!files.length||!confirm('ต่อท้าย PDF ฉบับปัจจุบันด้วยไฟล์ที่เลือกหรือไม่'))return
  const lib=await pdfLib(),out=await lib.PDFDocument.load(source)
  for(const file of files){const part=await lib.PDFDocument.load(await file.arrayBuffer());for(const p of await out.copyPages(part,part.getPageIndices()))out.addPage(p)}
  await rpc('saveMergedDocument',{docId,expectedFileId,pageCount:out.getPageCount(),sourceNames:JSON.stringify(files.map(f=>f.name)),mergedPdfFile:{name:'merged.pdf',mimeType:'application/pdf',base64:await out.saveAsBase64()}})
  let failed=0
  for(const f of files)try{await rpc('uploadAttachment',{docId,attachmentFile:await fileData(f)})}catch{failed++}
  await saved('ต่อหน้าแล้ว'+(failed?' · เก็บไฟล์แนบไม่สำเร็จ '+failed+' ไฟล์':''),false)
 }
 return <fieldset disabled={busy}><h3>{doc.status}</h3><p>{doc.fromSender} · {doc.referenceNo}</p>
 {!readOnly&&clerk&&<details><summary>แก้ไขข้อมูล</summary>
 <button onClick={admin}>เปิดโหมดแก้ตราโดยไม่เปลี่ยนคิว</button>
 <form onSubmit={e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));void run(async()=>{await rpc('updateSystemAdminDocumentMetadata',{...fields,docId,expectedAt:doc.updatedAt});await saved('แก้ไขแล้ว',false)})}}>
 <label>เรื่อง<input required name="subject" defaultValue={doc.subject}/></label><label>จาก<input required name="fromSender" defaultValue={doc.fromSender}/></label><label>ประเภท<input required name="documentType" defaultValue={doc.documentType}/></label><button>บันทึกข้อมูล</button></form>
 <button onClick={()=>run(async()=>{const next=prompt('เลขที่หนังสือ',doc.referenceNo);if(next!==null){await rpc('saveReference450',docId,doc.referenceNo||'',next);await saved('บันทึกเลขที่แล้ว',false)}})}>แก้เลขที่หนังสือ</button>
 <label>ต่อท้าย PDF<input type="file" multiple accept="application/pdf" onChange={e=>{const files=Array.from(e.target.files||[]);void run(()=>merge(files))}}/></label></details>}
 {!readOnly&&r!=='ครู'&&<form onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget).get('due');void run(async()=>{await rpc('changeDue49',docId,doc.due49||'',d);await saved('บันทึกกำหนดแล้ว',false)})}}><label>กำหนดส่ง<input type="date" name="due" defaultValue={doc.due49}/></label><button>บันทึกกำหนดส่ง</button></form>}
 <h3>ผู้รับ {recipients.length} คน</h3>
 {recipients.map(p=><p key={str(p.userId)}>{str(p.name)} · {p.acknowledgedAt?'รับทราบแล้ว':p.openedAt?'เปิดแล้ว':'ยังไม่เปิด'}</p>)}
 {!readOnly&&r!=='ครู'&&!!recipients.length&&<><button onClick={()=>run(async()=>list(rows(await rpc('listActiveUsers'))))}>แก้ไขผู้รับ</button>
 {people.map(p=><label key={str(p.userId)}><input type="checkbox" checked={ids.includes(str(p.userId))} onChange={e=>select(e.target.checked?[...ids,str(p.userId)]:ids.filter(i=>i!==p.userId))}/>{str(p.name)}</label>)}
 {!!people.length&&<button onClick={()=>run(async()=>{if(!confirm('ยืนยันเปลี่ยนผู้รับเป็น '+ids.length+' คน'))return;await rpc('updateDocumentRecipients',{docId,expectedRecipientIds:recipients.map(p=>p.userId),userIds:ids});await saved('ปรับผู้รับแล้ว',false)})}>ยืนยันผู้รับ</button>}
 {clerk&&<button onClick={()=>run(async()=>{if(!confirm('ส่ง Telegram เตือนผู้รับที่ค้างหรือไม่'))return;const v=obj(await rpc('remindRecipientsV5',docId));warn('ส่งแล้ว '+str(v.sent)+' · ข้าม '+str(v.skipped)+' · ไม่สำเร็จ '+str(v.failed))})}>เตือนผ่าน Telegram</button>}</>}
 <button onClick={()=>run(async()=>log(rows(await rpc('trail450',docId))))}>ประวัติการเดินหนังสือ</button>
 {trail.map((a,i)=><p key={i}>{str(a.at)} · {str(a.by)} · {str(a.action)} {str(a.route)}</p>)}
 {!readOnly&&<>
 {clerk&&recipients.some(p=>!p.acknowledgedAt)&&<button onClick={()=>run(async()=>{if(confirm('แจ้งเตือนผู้รับค้างในระบบหรือไม่')){const v=obj(await rpc('remindPending450',docId,recipients.filter(p=>!p.acknowledgedAt).map(p=>p.recipientId)));warn('แจ้งเตือนแล้ว '+str(v.count)+' คน')}})}>เตือนในระบบ</button>}
 {(clerk||r==='ผู้อำนวยการ')&&<button onClick={()=>run(async()=>{const v=obj(await rpc('getDirectorInkLayer',docId));await rpc('exportDirectorInkAudit',docId);download(new Blob([JSON.stringify(v)],{type:'application/json'}),'WMK-ink.json')})}>ส่งออกข้อมูลลายมือ</button>}
 </>}
 <h3>ไฟล์แนบ</h3>
 {rows(detail.attachments).map(a=><button key={str(a.attachmentId)} onClick={()=>run(async()=>{const f=obj(obj(await rpc('getAttachmentFile',a.attachmentId)).file);download(new Blob([bytes(str(f.base64))],{type:str(f.mimeType)}),str(a.filename))})}>{str(a.filename)}</button>)}
 {!readOnly&&<label>เพิ่มไฟล์แนบ<input type="file" onChange={e=>{const f=e.target.files?.[0];if(f&&confirm('แนบ '+f.name+' หรือไม่'))void run(async()=>{await rpc('uploadAttachment',{docId,attachmentFile:await fileData(f)});set(obj(await rpc('getDocumentDetailsFast',docId,true,true)))})}}/></label>
 }
 {error&&<p role="alert">{error}</p>}</fieldset>
}
