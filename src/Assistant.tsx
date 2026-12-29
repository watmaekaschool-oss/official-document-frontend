import type {Method} from './methods'
import {useEffect,useState,useRef} from 'react'
type Mode='auto'|'lite'|'standard'|'advanced'
type Person={name:string,department:string}
type Report={summary:string,referenceNo?:string,issued?:string,sender?:string,subject?:string,urgency?:string,deadline?:string,tasks:string[],draft?:string,recipients:Person[],departments?:string[],proof:{n:number,text:string}[],duplicates:string[],notes?:string[],count?:number,scans?:number[],cached?:boolean}
type Call=(name:Method,...args:unknown[])=>Promise<unknown>
export type Request={prepare:()=>Promise<unknown>,known:unknown[],queue:unknown[],owner:string,revision?:string,kind:'import'|'document'|'daily',file?:File,docId?:string,fileId?:string,title:string,base:string,role:string,apply?:(r:Report)=>void,active:()=>boolean,call:Call,jump:(n:number)=>void}
type Status={engine:string,enabled:boolean,mode:Mode,ocr:boolean,cache:boolean,allowModel:boolean,pool?:Person[]}
const memo={docs:new Map(),files:new WeakMap()}
export function clearAssistant(){memo.docs.clear();memo.files=new WeakMap()}
const levels={lite:'Lite',standard:'Standard',advanced:'Advanced',auto:'เลือกตามอุปกรณ์'}
function modeFor(pref:Mode){
 const nav=navigator as Navigator & {deviceMemory?:number,gpu?:unknown}
 const memory=nav.deviceMemory??4,cores=nav.hardwareConcurrency??2
 if(pref==='lite'||cores<4||memory<4||/Android|iPhone|iPad|Mobile/i.test(nav.userAgent)||(/Macintosh/.test(nav.userAgent)&&nav.maxTouchPoints>1))return 'lite'
 if(pref!=='standard'&&nav.gpu&&memory>=8&&cores>=8)return 'advanced'
 return 'standard'
}
function validate(s:unknown){
 const cfg=s as Status
 if(cfg?.engine!=='browser')throw Error('กรุณาเผยแพร่ Apps Script V6.0.2 แล้วเปิดระบบใหม่')
 return cfg
}
export function Spark(){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="m10 3 2.6 7L20 13l-7.4 2.6L10 23l-2.7-7.4L1 13l6.3-3L10 3ZM19 1l1.1 3.2L23 5.4l-2.9 1.2L19 10l-1.3-3.4-3-1.2 3-1.2Z"/></svg>}
export function Policy({call}:{call:Call}){
 const [s,set]=useState<Status>(),[msg,tell]=useState('กำลังโหลด…'),[busy,lock]=useState(false)
 useEffect(()=>{call('assistantStatus520').then(validate).then(x=>{set(x);tell('')}).catch(e=>tell(e.message))},[call])
 async function save(){
   if(!s||busy)return
   lock(true);tell('กำลังบันทึก…')
   const {enabled,ocr,cache,mode,allowModel}=s
   try{set(validate(await call('saveBrowserAI530',{enabled,ocr,cache,mode,allowModel})));clearAssistant();tell('บันทึกแล้ว มีผลเมื่อเปิดผู้ช่วยครั้งถัดไป')}
   catch(e){tell((e as Error).message)}finally{lock(false)}
 }
 return <section className="policy530"><h2><Spark/> WMK AI · Browser Edition</h2>
 <p>ตั้งค่าสำหรับโรงเรียน การวิเคราะห์ทำบนเครื่องของผู้ใช้</p>
 {s&&<fieldset disabled={busy}>
 {([['enabled','เปิดผู้ช่วย WMK AI'],['ocr','อ่านข้อความจากภาพสแกนภาษาไทยและอังกฤษ'],['cache','จำข้อความของหนังสือที่เปิดล่าสุด 5 ฉบับในหน่วยความจำจนออกจากระบบ'],['allowModel','ให้ผู้ใช้เลือกดาวน์โหลดโมเดลภาษาเพิ่มเติมได้']] as const).map(([key,title])=><label key={key}><input type="checkbox" checked={s[key]} onChange={e=>set({...s,[key]:e.target.checked})}/>{title}</label>)}
 <label>ระดับการประมวลผล<select value={s.mode} onChange={e=>set({...s,mode:e.target.value as Mode})}>{Object.entries(levels).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
 <p>เครื่องนี้ใช้ {levels[modeFor(s.mode)]} · มือถือใช้ Lite เพื่อลดการใช้หน่วยความจำ ทุกระดับอ่าน PDF และสรุปจากข้อความได้ โมเดลเสริมใช้เฉพาะ Standard หรือ Advanced เมื่อกดดาวน์โหลด</p>
 <button type="button" onClick={save}>บันทึกการตั้งค่า</button>
 <button type="button" onClick={()=>{clearAssistant();tell('ล้างข้อความที่จำไว้ในแท็บนี้แล้ว')}}>ล้างข้อความในแท็บนี้</button>
 </fieldset>}<p role="status">{msg}</p></section>
}
function Original({file}:{file:File}){
 const [src,set]=useState('')
 useEffect(()=>{
   const url=URL.createObjectURL(file.slice(0,file.size,'application/pdf'))
   set(url)
   return ()=>URL.revokeObjectURL(url)
 },[file])
 return src?<a href={src} target="_blank" rel="noopener noreferrer" className="again530">เปิดต้นฉบับเพื่อตรวจเทียบ ↗</a>:null
}
export function Assistant({q,close}:{q:Request,close:()=>void}){
 const [s,set]=useState<Status>(),[r,show]=useState<Report>(),[progress,tell]=useState(''),[error,warn]=useState(''),[draft,edit]=useState(''),[force,scan]=useState(false),[bilingual,mix]=useState(false),[extra,refined]=useState(''),[smaller,small]=useState(false)
 const [reviewed,review]=useState(false)
 const job=useRef<AbortController|null>(null)
 const daily=q.kind==='daily',upload=q.kind==='import',mode=modeFor(s?.mode||'auto'),target=smaller?'standard':mode
 useEffect(()=>{let here=true
   q.call('assistantStatus520',...(q.docId?[{docId:q.docId,fileId:q.fileId}]:[])).then(validate).then(cfg=>{if(here){set(cfg);if(!cfg.cache||!cfg.enabled)clearAssistant()}}).catch(e=>{if(here)warn(e.message)})
   return ()=>{here=false;job.current?.abort()}
 },[q])
 async function run(model=false){
  if(!s?.enabled||job.current)return
  const j=new AbortController();job.current=j
  const update=(m:string)=>{if(!j.signal.aborted&&q.active())tell(m)}
  tell(model?'กำลังเตรียมโมเดล…':'กำลังวิเคราะห์…');warn('')
  try{
   const engine=await import(/* @vite-ignore */ q.base+'/v590/ai/engine.mjs')
   if(j.signal.aborted)return
   if(!q.active())throw Error('ข้อมูลเปลี่ยนแล้ว กรุณาเปิดอีกครั้ง')
   const out=model?await engine.refine(r,target,j.signal,update):await engine.run(q,{...s,bilingual},mode,force,j.signal,update,memo)
   if(j.signal.aborted)return
   if(!q.active())throw Error('ข้อมูลเปลี่ยนแล้ว กรุณาเปิดอีกครั้ง')
   if(model)refined(out)
   else{show(out);review(false);edit(out.draft||'');refined('')}
  }catch(e){if(!j.signal.aborted)warn((e as Error)?.message||'อ่านไม่ได้ กรุณาตรวจสอบไฟล์')}
  finally{if(job.current===j){tell('');job.current=null}}
 }
 function apply(){
  if(!q.active()||!r||!q.apply)return warn('ข้อมูลเปลี่ยนแล้ว กรุณาเปิดอีกครั้ง')
  try{q.apply({...r,draft});close()}catch(e){warn((e as Error).message)}
 }
 const fields=([['เลขที่หนังสือ','referenceNo'],['จาก','sender'],['เรื่อง','subject']] as const)
 return <>
 <header><span><Spark/> WMK AI</span><button onClick={close} aria-label="ปิดผู้ช่วย">×</button></header>
 <article><h2>{daily?'แผนงานวันนี้':upload?'อ่านข้อมูลจากหนังสือ':'สรุปและช่วยดำเนินงาน'}</h2><p className="subtitle520">{q.title}</p>
 {!s&&!error&&<p role="status">กำลังอ่านการตั้งค่า…</p>}
 {s&&!s.enabled&&<p>ธุรการปิดผู้ช่วยไว้ในการตั้งค่า WMK AI</p>}
 {s?.enabled&&!r&&<div className="consent520"><b>ประมวลผลบนอุปกรณ์นี้ · {levels[mode]}</b>
 <p>{daily?'จัดลำดับงานจากคิวของคุณตามกำหนดส่งและความเร่งด่วน':('อ่าน PDF และคัดข้อความสำคัญจากต้นฉบับ'+(s.ocr?' ใช้ OCR สำหรับหน้าสแกน':' · ปิด OCR อยู่')+' กรุณาเปิดหน้านี้ไว้จนอ่านเสร็จ')}</p>
 {!daily&&s.ocr&&<label className="check530"><input type="checkbox" checked={force} disabled={!!progress} onChange={e=>scan(e.target.checked)}/>ใช้ OCR ทุกหน้าเมื่อข้อความเพี้ยน</label>}
 {!daily&&s.ocr&&<label className="check530"><input type="checkbox" checked={bilingual} disabled={!!progress} onChange={e=>mix(e.target.checked)}/>เพิ่มภาษาอังกฤษสำหรับเอกสารสองภาษา</label>}
 <small>ไม่มีค่าบริการ API · ไม่ส่งเนื้อหาไปให้บริการ AI ภายนอก</small></div>}
 {r&&<>
 {!daily&&<p className="chip530">{levels[mode]} · {r.count} หน้า · OCR {r.scans?.length||0} หน้า {r.cached?'· ใช้ข้อความที่อ่านไว้':''}</p>}
 {r.notes?.map((n,i)=><p className="note530" key={i}>{n}</p>)}
 {upload&&q.file&&<Original file={q.file}/>}
 {!!r.duplicates.length&&<div className="note530"><b>อาจซ้ำกับหนังสือในทะเบียน</b>{r.duplicates.map((x,i)=><p key={i}>{x}</p>)}</div>}
 <h3>{daily?'คิวงานของคุณ':'สรุปจากต้นฉบับ'}</h3><p>{r.summary}</p>
 {!daily&&<dl>{fields.map(([label,key])=><div key={key}><dt>{label}</dt><dd>{upload?<input aria-label={label} value={r[key]||''} onChange={e=>{review(false);show({...r,[key]:e.target.value})}} placeholder="ตรวจต้นฉบับ"/>:r[key]||'ไม่พบ'}</dd></div>)}
 {([['ลงวันที่',r.issued],['กำหนดส่ง',r.deadline],['ความเร่งด่วน',r.urgency]]).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'ไม่พบ'}</dd></div>)}</dl>}
 {!!r.tasks.length&&<><h3>สิ่งที่ต้องทำ</h3><ol>{r.tasks.map((t,i)=><li key={i}>{t}</li>)}</ol></>}
 {!!r.proof.length&&<details><summary>หลักฐานจากเอกสาร ({r.proof.length})</summary>{r.proof.map((x,i)=><p key={i}>{upload?<b>หน้า {x.n}</b>:<button onClick={()=>{if(q.active()){close();q.jump(x.n)}}}>ไปหน้า {x.n} ↗</button>} {x.text}</p>)}</details>}
 {!!r.departments?.length&&q.role==='ธุรการ'&&<><h3>กลุ่มงานที่อาจเกี่ยวข้อง</h3><p>{r.departments.join(' · ')}</p></>}
 {!!r.recipients.length&&<><p>{r.recipients.map(x=>x.name+' ('+x.department+')').join(' · ')}</p><small>เลือกผู้รับด้วยตนเองในแผงจ่ายหนังสือ</small></>}
 {!daily&&!upload&&r.draft&&<label><h3>ร่างข้อความสำหรับ{q.role}</h3><textarea value={draft} onChange={e=>edit(e.target.value)} rows={4}/></label>}
 {!daily&&mode!=='lite'&&s?.allowModel&&<details><summary>เรียบเรียงเพิ่มเติมด้วยโมเดลภาษา</summary>
 {mode==='advanced'&&<label className="check530"><input type="checkbox" checked={smaller} disabled={!!progress} onChange={e=>small(e.target.checked)}/>ใช้รุ่นเล็กแทน WebGPU</label>}
 <p>ดาวน์โหลด Qwen2.5 {target==='advanced'?'1.5B · WebGPU FP16 ประมาณ 1.25 GB':'0.5B · WASM ประมาณ 810 MB'} จาก Hugging Face เฉพาะเมื่อกด ใช้ข้อความสรุปและสิ่งที่ต้องทำบนเครื่อง ผลอาจคลาดเคลื่อน</p>
 <button disabled={!!progress} onClick={()=>run(true)}>โหลดและเรียบเรียงในเครื่อง</button>{extra&&<p>{extra}</p>}</details>}
 <p className="subtitle520">ตรวจสอบกับต้นฉบับก่อนใช้{upload?' ระบบจะกรอกเฉพาะช่องที่มีข้อความและคงวันที่รับของโรงเรียน':''}</p>
 {upload&&!!r.scans?.length&&<label className="check530 note530"><input checked={reviewed} type="checkbox" onChange={e=>review(e.target.checked)}/>ตรวจเลขที่ ผู้ส่ง และเรื่องกับต้นฉบับแล้ว</label>}
 {!daily&&<button className="again530" disabled={!!progress} onClick={()=>{show(undefined);warn('')}}>เลือกวิธีอ่านใหม่</button>}</>}
 {error&&<p role="alert">{error}</p>}
 </article>
 {progress&&<div className="progress530" role="status">{progress}</div>}
 <footer>{progress?<button onClick={()=>{job.current?.abort();job.current=null;tell('')}}>ยกเลิก</button>:<>
 <button onClick={close}>ปิด</button>
 {s?.enabled&&!r&&<button className="run520" onClick={()=>run()}>{daily?'จัดลำดับงาน':'อ่านและสรุป'}</button>}
 {r&&q.apply&&(upload?fields.some(([,k])=>r[k]?.trim()):draft.trim())&&<button className="run520" disabled={upload&&!!r.scans?.length&&!reviewed} onClick={apply}>{upload?'กรอกข้อมูลลงแบบฟอร์ม':'นำร่างไปใส่ในตรา'}</button>}
 {r&&!q.apply&&<button className="run520" onClick={async()=>{try{await navigator.clipboard.writeText([r.summary,...r.tasks,draft,extra].filter(Boolean).join('\n'));warn('คัดลอกแล้ว')}catch{warn('กรุณาเลือกข้อความเพื่อคัดลอก')}}}>คัดลอก</button>}</>}
 </footer></>
}
