import {useState} from 'react'
import {obj,rows,str,type Rpc} from './api'
import {useTask} from './Common'
import type {Method} from './methods'
import type {Obj} from './types'
export function Operations({rpc,admin}:{rpc:Rpc;admin:boolean}){
 const [table,set]=useState<string[][]>([]),[more,next]=useState(false),[until,end]=useState(0),[msg,say]=useState('')
 const {run,busy,error}=useTask()
 function read(method:Method,append=false){
  void run(async()=>{
   const write=method==='backupRegister49'||method==='wmkStartPaperSync'
   if(write&&!confirm(method==='backupRegister49'?'สร้างสำเนาทะเบียนในโฟลเดอร์สำรองเดิมหรือไม่':'ยืนยันเริ่มซิงก์จำนวนหน้า PDF หรือไม่'))return
   const args=method==='events49'?[append?table.length:0,append?until:0]:method==='getProcessingTimeReport'?[{}]:method==='wmkStartPaperSync'?[true]:[]
   const res=await rpc(method,...args),d=obj(res)
   let records:string[][]=[]
   next(false);say('')
   if(method==='events49'){records=lines(d.data);next(!!d.more);end(Number(d.end))}
   if(method==='team49'||method==='health49'||method==='backupList49')records=lines(res)
   if(method==='getPendingRecipientDetails49')records=rows(res).map(p=>[str(p.docId),str(p.name),str(p.assignedAt)])
   if(method==='getProcessingTimeReport')records=rows(d.rows).map(p=>[str(p.recvNo),str(p.subject),str(p.status),str(p.totalHours)+' ชั่วโมง',str(p.pendingDays)+' วันค้าง'])
   if(method==='wmkGetPaperStats')records=[['ไฟล์ที่นับแล้ว',str(d.scannedFiles)+' / '+str(d.totalFiles)],['จำนวนหน้า',str(d.totalPages)],['ไฟล์ประมาณการ',str(d.estimatedFiles)],['ซิงก์ล่าสุด',str(d.lastSync)]]
   if(method==='wmkStartPaperSync')say(d.started?'เริ่มซิงก์แล้ว':'ยังไม่ได้เริ่ม โปรดตรวจการเปิดใช้ซิงก์จำนวนหน้า')
   if(method==='backupRegister49')say('สร้างสำเนาทะเบียนแล้ว '+str(res))
   if(method==='refreshAdminSystemStatus'){
    const c=obj(obj(d.admin).counts)
    records=[['บัญชี',str(c.users)],['หนังสือ',str(c.documents)],['ไฟล์แนบ',str(c.attachments)],['ประวัติ',str(c.audit)]]
   }
   set(append?[...table,...records]:records)
   if(!write&&!records.length)say('ไม่พบรายการ')
  })
 }
 function lines(v:unknown):string[][]{
  if(!Array.isArray(v))return []
  return v.filter(Array.isArray).map(row=>row.map((x:unknown)=>typeof x==='boolean'?x?'ผ่าน':'ตรวจสอบ':str(x)))
 }
 const labels:Partial<Record<Method,string>>={getProcessingTimeReport:'ระยะเวลาดำเนินการ',team49:'รายชื่อผู้รับ',getPendingRecipientDetails49:'ค้างรับทราบ',wmkGetPaperStats:'จำนวนหน้า PDF'}
 if(admin)Object.assign(labels,{events49:'ประวัติระบบ',health49:'ตรวจชีตและโฟลเดอร์',refreshAdminSystemStatus:'สถานะล่าสุด',wmkStartPaperSync:'ซิงก์จำนวนหน้า',backupRegister49:'สำรองทะเบียน',backupList49:'รายการสำรองทะเบียน'})
 return <details><summary>ติดตามงานและตรวจสอบข้อมูล</summary><fieldset disabled={busy}><div className="actions">{Object.entries(labels).map(([k,v])=><button key={k} onClick={()=>read(k as Method)}>{v}</button>)}</div>
 <p role="status">{busy?'กำลังโหลด…':error||msg}</p>
 <div className="tablewrap"><table><tbody>{table.map((row,i)=><tr key={i}>{row.map((s,j)=><td key={j}>{/^https:\/\/drive\.google\.com\//.test(s)?<a href={s} target="_blank" rel="noreferrer">เปิดใน Drive</a>:s}</td>)}</tr>)}</tbody></table></div>
 {more&&<button onClick={()=>read('events49',true)}>เพิ่มเติม</button>}</fieldset></details>
}
export function Account({rpc}:{rpc:Rpc}){
 const {busy,run,error}=useTask(),[sig,set]=useState(''),[data,info]=useState<Obj>()
 return <div className="actions">
 <button disabled={busy} onClick={()=>run(async()=>{if(sig){set('');return}const r=obj(await rpc('getMySignaturePreview'));if(!/^data:image\//.test(str(r.dataUrl)))throw Error('ยังไม่มีลายเซ็น');set(str(r.dataUrl))})}>{sig?'ซ่อนลายเซ็น':'ดูลายเซ็นของฉัน'}</button>
 {sig&&<img src={sig} alt="ลายเซ็นของฉัน" style={{maxWidth:170,maxHeight:80,background:'white'}}/>}
 <button disabled={busy} onClick={()=>run(async()=>info(obj(await rpc('getSessionInfo'))))}>ตรวจเซสชัน</button>
 {data&&<p>{str(obj(data.user).name)} · {str(data.idleExpiresAt)}</p>}{error&&<p role="alert">{error}</p>}</div>
}
