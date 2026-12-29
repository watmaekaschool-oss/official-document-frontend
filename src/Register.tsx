import {clear} from './PdfCache'
import {useEffect,useRef,useState} from 'react'
import type {Doc,Dashboard} from './types'
import {base,bytes,dateKey,download,errorText,fileData,obj,rows,stage,stages,str,strings,type Rpc} from './api'
import {Sheet,useTask} from './Common'
import {Assistant,Spark} from './Assistant'
import {acknowledge,parse,zip} from './pdf'
import {icon} from './Desk'
type Props={rpc:Rpc;refresh:()=>Promise<void>}
export function Register({list,warm,page,open,perform,canManage,rpc,refresh,filter,reset}:Props&{list:Doc[];warm?:(d:Doc)=>void;page:string;perform:(id:string)=>void;canManage:boolean;open:(id:string)=>void;filter:string;reset:()=>void}){
 const wait=useRef(0)
 useEffect(()=>()=>window.clearTimeout(wait.current),[])
 const [q,query]=useState(''),[sort,order]=useState('ล่าสุด'),[status,by]=useState(''),[day,date]=useState(''),[index,turn]=useState(1)
 const [fav,star]=useState<string[]>([]),[recent,history]=useState<string[]>([]),[checked,check]=useState<string[]>([]),[note,say]=useState('')
 const {busy,error,run,warn}=useTask(),live=useRef(true)
 useEffect(()=>{live.current=true;void rpc('getUserDocumentPrefs').then(v=>{if(live.current){star(strings(obj(v).favorites));history(rows(obj(v).recent).map(d=>str(d.docId)))}}).catch(e=>warn(errorText(e)));return()=>{live.current=false}},[rpc,warn])
 const bulk=page==='bulk',selectable=bulk||page==='inbox'
 const data=list.filter(d=>(page!=='fav'||fav.includes(d.docId))&&(page!=='recent'||recent.includes(d.docId))&&(!status||status===stage(d))&&(!day||dateKey(d.createdAt)===day)&&[d.recvNo,d.referenceNo,d.subject,d.fromSender,d.status].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 .sort((a,b)=>page==='recent'?recent.indexOf(a.docId)-recent.indexOf(b.docId):sort==='เลขรับ'?a.recvNo.localeCompare(b.recvNo,'th',{numeric:true}):str(b.createdAt).localeCompare(str(a.createdAt))*(sort==='ล่าสุด'?1:-1))
 const max=Math.max(1,Math.ceil(data.length/15)),n=Math.min(max,index)
 const visible=data.slice(15*(n-1),15*n),picked=data.filter(d=>checked.includes(d.docId))
 function sign(docs:Doc[]){
  if(!docs.length||!confirm('ยืนยันลงนามรับทราบ '+docs.length+' ฉบับ'))return
  void run(async()=>{
   const failed:string[]=[]
   for(const [i,d] of docs.entries()){
    if(!live.current)break
    say('กำลังลงนาม '+(i+1)+' / '+docs.length)
    try{await acknowledge(rpc,d.docId)}catch(e){failed.push(d.recvNo+' · '+errorText(e))}
    if(i+1<docs.length)await new Promise(ok=>setTimeout(ok,1000))
   }
   say('สำเร็จ '+(docs.length-failed.length)+' ฉบับ '+failed.join(' • '));check([]);clear();await refresh()
  })
 }
 async function batch(docs:Doc[]){
  const files=rows(obj(await rpc('getBulkDocumentFiles',docs.map(d=>d.docId))).files)
  if(docs.length===1&&files[0]?.ok&&files[0].base64){const f=files[0];download(new Blob([bytes(str(f.base64))],{type:'application/pdf'}),str(f.fileName)||'WMK.pdf');return}
  const z=await zip()
  for(const [i,f] of files.entries())if(f.ok&&f.base64)z.file((i+1)+'-'+str(f.fileName).replace(/[\\/]/g,'-'),str(f.base64),{base64:true})
  if(!Object.keys(z.files).length)throw Error('ดาวน์โหลดไม่ได้')
  download(await z.generateAsync({type:'blob'}),'WMK-เอกสาร.zip');say('ดาวน์โหลด '+Object.keys(z.files).length+' จาก '+docs.length+' ฉบับ')
 }
 return <section className="panel records">{bulk&&<p className="help601">เลือกดาวน์โหลด PDF รายฉบับ หรือรวมเป็น ZIP ครั้งละไม่เกิน 20 ฉบับ</p>}{page==='action'&&<p className="help601">แตะชื่อเรื่องเพื่ออ่าน หรือเลือกปุ่มดำเนินการของแต่ละฉบับ</p>}<div className="filters" onChange={()=>turn(1)}>
 <input type="search" placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง" aria-label="ค้นหาหนังสือ" value={q} onChange={e=>query(e.target.value)}/>
 <select aria-label="สถานะ" value={status} onChange={e=>by(e.target.value)}><option value="">ทุกสถานะ</option>{stages.map(s=><option key={s}>{s}</option>)}</select>
 <input type="date" aria-label="วันที่รับ" value={day} onChange={e=>date(e.target.value)}/>
 {page!=='recent'&&<select aria-label="เรียงลำดับ" value={sort} onChange={e=>order(e.target.value)}>{['ล่าสุด','เก่าสุด','เลขรับ'].map(k=><option key={k}>{k}</option>)}</select>}
 </div><div className="actions"><b>{data.length} ฉบับ</b>{filter&&<button onClick={reset}>ล้างตัวกรอง {icon('close')}</button>}
 {selectable&&<button disabled={busy||!visible.length} onClick={()=>{const ids=visible.map(d=>d.docId);check(ids.every(id=>checked.includes(id))?checked.filter(k=>!ids.includes(k)):[...new Set([...checked,...ids])])}}>เลือกทั้งหน้า</button>}
 {checked.length>0&&<button onClick={()=>check([])}>ล้างที่เลือก</button>}
 {bulk&&<button className="primary" disabled={busy||!picked.length||picked.length>20} onClick={()=>run(()=>batch(picked))}>{icon('down')} ZIP ({picked.length}/20)</button>}
 {page==='inbox'&&<button disabled={busy||!data.length} className="primary" onClick={()=>sign(picked.length?picked:data)}>รับทราบ{picked.length?'ที่เลือก':'ทั้งหมด'} ({picked.length||data.length})</button>}</div>
 <p role="status">{note}</p>{error&&<p role="alert">{error}</p>}
 {!data.length&&<div className="empty">{icon('inbox')}<h3>ไม่พบหนังสือในรายการนี้</h3></div>}
 {visible.map(d=><article onPointerEnter={e=>{if(!busy&&e.pointerType==='mouse'){clearTimeout(wait.current);wait.current=window.setTimeout(()=>warm?.(d),350)}}} onPointerLeave={()=>clearTimeout(wait.current)} onPointerDown={()=>clearTimeout(wait.current)} className={'entry row601'+(selectable?' select601':'')} key={d.docId}>
 {selectable&&<label><input type="checkbox" aria-label={'เลือก '+d.recvNo} checked={checked.includes(d.docId)} onChange={e=>check(e.target.checked?[...checked,d.docId]:checked.filter(k=>k!==d.docId))}/></label>}
 <button className="subject" onClick={()=>open(d.docId)}><span><b>{d.recvNo}</b> · {d.createdAt&&dateKey(d.createdAt)?new Date(d.createdAt).toLocaleDateString("th-TH",{dateStyle:"medium",timeZone:"Asia/Bangkok"}):"—"} {d.priority==='ด่วน'&&<em>ด่วน</em>}</span><strong>{d.subject}</strong><small>{d.fromSender} {d.referenceNo}</small></button>
 <span className="tag">{d.status} {d.recipientCount? ' · '+d.ackCount+'/'+d.recipientCount:''}</span>
 <div className="rowButtons"><button onClick={()=>open(d.docId)}>{icon('file')} เปิดอ่าน</button>
 {bulk?<button className="primary" disabled={busy} onClick={()=>run(()=>batch([d]))}>{icon('down')} PDF</button>:page==='action'?<button className="primary" onClick={()=>perform(d.docId)}>{d.status.includes('จ่ายเรื่อง')?'จ่ายเรื่อง':'ประทับตรา'}</button>:page==='all'&&canManage?<button onClick={()=>perform(d.docId)}>จัดการ</button>:null}
 {page==='inbox'&&<button disabled={busy} className="primary" onClick={()=>sign([d])}>รับทราบ</button>}</div>
 <button disabled={busy} aria-label={'รายการโปรด '+d.recvNo} aria-pressed={fav.includes(d.docId)} onClick={()=>run(async()=>star(strings(obj(await rpc('toggleFavoriteDocument',d.docId)).favorites)))}><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill={fav.includes(d.docId)?'currentColor':'none'}><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/></svg></button>
 </article>)}
 <div className="actions pager"><button disabled={n===1} onClick={()=>turn(n-1)}>ก่อนหน้า</button>{n} / {max}<button disabled={n===max} onClick={()=>turn(n+1)}>ถัดไป</button></div></section>
}
type Job={file:File;request49:string;fromSender:string;subject:string;referenceNo:string;status:'ready'|'pending'|'ok'|'failed';message:string}
export function Upload({db,rpc,refresh,notify}:Props&{db:Dashboard;notify:(message:string)=>void}){
 const picker=useRef<HTMLInputElement>(null)
 const [drag,hover]=useState(false),[result,report]=useState(''),[progress,step]=useState('')
 function add(input:FileList|null){
  if(!input||!ready||busy)return
  const seen=new Set(jobs.map(j=>[j.file.name,j.file.size,j.file.lastModified].join('/')))
  const files=Array.from(input).filter(file=>{
   const key=[file.name,file.size,file.lastModified].join('/')
   if(!file.size||!file.name.toLowerCase().endsWith('.pdf')||seen.has(key))return false
   seen.add(key);return true
  })
  report('');warn(files.length<input.length?'ข้ามไฟล์ซ้ำ ไฟล์ว่าง หรือไฟล์ที่ไม่ใช่ PDF':'')
  set(old=>[...old,...files.map(file=>({file,request49:crypto.randomUUID(),fromSender:sender,subject:file.name.slice(0,-4),referenceNo:'',status:'ready' as const,message:''}))])
 }
 const [next,number]=useState('')
 const [jobs,set]=useState<Job[]>([]),[mode,choose]=useState('normal'),[sender,change]=useState(''),[ai,ask]=useState<Job>(),[ready,init]=useState(false)
 const {run,busy,error,warn}=useTask(),live=useRef(true)
 useEffect(()=>{live.current=true;void rpc('getApplicationSettings',true,'wmk491').then(v=>{number(str(obj(v).nextReceive601));const d=obj(obj(v).defaults);change(str(d.fromSender));choose(str(d.operationMode)||'normal')}).catch(e=>warn(errorText(e))).finally(()=>init(true));return()=>{live.current=false}},[rpc,warn])
 const patch=(j:Job,p:Partial<Job>)=>set(old=>old.map(row=>row.request49===j.request49?{...row,...p}:row))
 async function send(){
  if(!confirm('ยืนยันนำเข้าเฉพาะรายการที่ยังไม่สำเร็จ'))return
  const total=jobs.filter(j=>j.status!=='ok').length
  let success=0,failed=0
  report('')
  for(const j of jobs){
   if(!live.current||!navigator.onLine)throw Error('หยุดนำเข้า กรุณาตรวจสอบรายการก่อนลองใหม่')
   if(j.status==='ok')continue
   step('กำลังบันทึก '+(success+failed+1)+' / '+total+' · '+j.file.name)
   patch(j,{status:'pending',message:'กำลังส่ง…'})
   try{
    const {file,request49,fromSender,subject,referenceNo}=j
    const pdfFile=await fileData(file)
    if(!live.current)return
    const r=obj(await rpc('uploadNewDocument',{pdfFile:{...pdfFile,mimeType:'application/pdf'},request49,fromSender,subject,referenceNo,operationMode:mode,sourceNames:JSON.stringify([file.name])}))
    if(!r.success)throw Error('ตรวจสอบทะเบียนก่อนส่งซ้ำ')
    success++;number('');patch(j,{status:'ok',message:'บันทึกแล้ว '+str(r.recvNo)})
   }catch(e){failed++;patch(j,{status:'failed',message:errorText(e)+' · ตรวจสอบทะเบียนก่อนลองใหม่'})}
  }
  const summary='บันทึกสำเร็จ '+success+' ฉบับ'+(failed?' · ไม่สำเร็จ '+failed+' ฉบับ ตรวจสอบรายการด้านล่าง':'')
  report(summary);notify(summary);step('กำลังอัปเดตทะเบียน…')
  await refresh()
 }
 return <form className="panel uploader602" onSubmit={e=>{e.preventDefault();void run(send)}}><fieldset disabled={busy||!ready}>
 <p className="help601">{next&&<strong>เลขรับถัดไป {next} · </strong>}ระบบออกเลขรับจริงเมื่อบันทึกสำเร็จ</p>
 <label>เส้นทางการเสนอ<select value={mode} disabled={jobs.some(j=>j.status!=='ready')} onChange={e=>choose(e.target.value)}><option value="normal">ปกติ</option><option value="acting">รองผู้อำนวยการรักษาการ</option><option value="director">เสนอผู้อำนวยการโดยตรง</option></select></label>
 <div className={'drop602'+(drag?' dragging':'')} onDragOver={e=>{e.preventDefault();hover(true)}} onDragLeave={()=>hover(false)} onDrop={e=>{e.preventDefault();hover(false);add(e.dataTransfer.files)}}>
 {icon('file')}<strong>ลากไฟล์ PDF มาวางที่นี่</strong><span>เลือกได้หลายฉบับในครั้งเดียว</span>
 <input ref={picker} hidden type="file" multiple accept=".pdf,application/pdf" onChange={e=>{add(e.target.files);e.target.value=''}}/>
 <button type="button" onClick={()=>picker.current?.click()}>{icon('plus')} เลือกไฟล์จากอุปกรณ์</button></div>
 {jobs.length>0&&<h2>รายการหนังสือ · {jobs.length} ฉบับ</h2>}
 {busy&&<div className="saving602" role="status"><progress/>{progress}</div>}
 {result&&<p className="help601" role="status">{result}</p>}
 {jobs.map(j=><fieldset className="file602" key={j.request49} disabled={j.status==='ok'}><legend>{j.file.name} · {Math.max(1,Math.round(j.file.size/1024)).toLocaleString('th-TH')} KB</legend><p role="status">{j.message}</p>
 {j.status!=='ok'&&<><div className="grid">{([['subject','เรื่อง'],['fromSender','จาก'],['referenceNo','เลขที่หนังสือ']] as const).map(([key,label])=><label key={key}>{label}<input required={key!=='referenceNo'} value={j[key]} onChange={e=>patch(j,{[key]:e.target.value})}/></label>)}</div>
 <div className="actions"><button type="button" onClick={()=>ask(j)}><Spark/> อ่านด้วย WMK AI</button><button type="button" onClick={()=>set(jobs.filter(v=>v!==j))}>นำออก</button></div></>}</fieldset>)}
 <button className="primary" disabled={!jobs.some(j=>j.status!=='ok')}>{busy?'กำลังนำเข้า…':jobs.some(j=>j.status==='failed')?'ลองใหม่เฉพาะไฟล์ที่ไม่สำเร็จ':'บันทึกหนังสือ'}</button></fieldset>{error&&<p role="alert">{error}</p>}
 {ai&&<Sheet title="อ่านหนังสือ" kind="assistant520" close={()=>ask(undefined)}><Assistant close={()=>ask(undefined)} q={{kind:'import',base,role:db.user.role,owner:db.user.userId,active:()=>live.current,prepare:async()=>parse(new Uint8Array(await ai.file.arrayBuffer())),known:db.all.map(d=>({no:d.recvNo,ref:d.referenceNo,subject:d.subject,sender:d.fromSender})),queue:[],call:rpc,jump:()=>{},file:ai.file,title:ai.file.name,apply:r=>patch(ai,{subject:r.subject||ai.subject,referenceNo:r.referenceNo||ai.referenceNo,fromSender:r.sender||ai.fromSender})}}/></Sheet>}</form>
}
