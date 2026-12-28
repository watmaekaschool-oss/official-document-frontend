import {useState,useEffect,useRef} from 'react'
type Row={id:string,no:string,title:string,stamp:string,trash:boolean}
type Inventory={docs:Row[],backups:string[],storage:{used?:number,limit?:number}}
type Proof={proof:string,title:string,sender:string,currentSender:string,size:number}
type History={by:string,action:string,at:string}
type Check={name:string,count:number,issues:string[]}
type RPC=(op:string,arg?:Record<string,unknown>)=>Promise<unknown>
const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'})
const key=(d:Date)=>Number.isFinite(d.getTime())?stamp.format(d):''
const year=()=>Number(key(new Date()).slice(0,4))+543
let lastCheck=0
const checks=new Map<number,Check>()
export function Alerts({rpc,open}:{rpc:RPC,open:()=>void}){
 const [result,set]=useState(checks.get(year()))
 useEffect(()=>{
  if(year()<2570||Date.now()-lastCheck<300000)return
  let alive=true
  const timer=setTimeout(()=>{lastCheck=Date.now()
   rpc('check',{year:year()}).then(r=>{if(alive){checks.set(year(),r as Check);set(r as Check)}}).catch(()=>{if(alive)set({name:'ตรวจทะเบียนไม่สำเร็จ',count:0,issues:['ตรวจสอบสิทธิ์และการเชื่อมต่อ']})})
  },6500)
  return ()=>{alive=false;clearTimeout(timer)}
 },[rpc])
 return result?.issues.length?<button className="issue590" onClick={open}>{result.name} · พบ {result.issues.length} จุดที่ต้องตรวจสอบ ↗</button>:null
}
function PdfScan({rpc,docs}:{rpc:RPC,docs:Row[]}){
 const [progress,update]=useState({index:0,checked:0,issues:[] as string[]})
 const [busy,set]=useState(false),[error,warn]=useState('')
 const flag=useRef(false)
 useEffect(()=>()=>{flag.current=false},[])
 const items=docs.filter(d=>!d.trash)
 async function scan(){
  if(busy)return
  flag.current=true;set(true);warn('')
  let state=progress.index>=items.length?{index:0,checked:0,issues:[] as string[]}:progress
  try{
   while(flag.current&&state.index<items.length){
    const ids=items.slice(state.index,state.index+8).map(d=>d.id)
    const data=await rpc('inspect',{ids}) as {checked:number,issues:string[]}
    state={index:state.index+ids.length,checked:state.checked+data.checked,issues:state.issues.concat(data.issues)}
    update(state)
   }
  }catch(e){warn((e as Error).message||'ตรวจไม่สำเร็จ กดทำต่อได้')}finally{set(false)}
 }
 return <><p>ตรวจลิงก์ต้นฉบับและฉบับปัจจุบัน พร้อมตรวจส่วนต้นและท้าย PDF ขนาดไม่เกิน 25 MB ทีละ 8 ฉบับ</p>
 <progress max={items.length||1} value={progress.index}/><p role="status">{progress.index} / {items.length} ฉบับ · อ่าน PDF {progress.checked} ไฟล์ · พบ {progress.issues.length} จุด</p>
 {busy?<button onClick={()=>{flag.current=false}}>พักหลังจบชุดนี้</button>:<button disabled={!items.length} onClick={scan}>{progress.index>0&&progress.index<items.length?'ทำต่อ':'เริ่มตรวจ'}</button>}
 <p>{error}</p>{progress.issues.map((t,i)=><p key={i}>{t}</p>)}</>
}
export function Care({rpc,refresh,close}:{rpc:RPC,refresh:()=>Promise<void>,close:()=>void}){
 const [db,set]=useState<Inventory>(),[tab,select]=useState(0),[id,pick]=useState(''),[q,query]=useState(''),[bk,backup]=useState(''),[busy,lock]=useState(false),[message,say]=useState(''),[history,log]=useState<History[]>([]),[pre,preview]=useState<Proof>(),[check,report]=useState<Check>(),[y,change]=useState(Math.max(2570,year()))
 async function call(fn:()=>Promise<void>){
  if(busy)return
  lock(true);say('')
  try{await fn()}catch(e){say((e as Error).message||String(e))}finally{lock(false)}
 }
 async function load(){const data=await rpc('list') as Inventory;set(data);backup(data.backups[0]||'')}
 useEffect(()=>{void call(load)},[])
 const options=db?.docs.filter(d=>d.trash===(tab===2)&&(d.no+' '+d.title).toLowerCase().includes(q.trim().toLowerCase()))||[]
 const row=options.find(d=>d.id===id)
 const args={id,stamp:row?.stamp,backup:bk}
 function reset(){pick('');log([]);preview(undefined)}
 function write(op:string){
  if(!row||!confirm((op==='trash'?'ย้ายเข้าถังขยะและเก็บไฟล์เดิม':op==='undo'?'นำกลับเข้าทะเบียน':'กู้คืนชื่อเรื่อง ผู้ส่ง และสำเนา PDF ตามตัวอย่าง')+' · '+row.no+' ?'))return
  void call(async()=>{
   const result=await rpc(op,{...args,proof:pre?.proof||''}) as {register521?:{status:string}};reset();report(undefined);checks.clear();lastCheck=0
   try{await refresh();await load();say(result.register521?.status==='pending'?'กู้คืนแล้ว แต่ยังไม่ได้อัปเดตทะเบียนคุม กรุณาตรวจการเชื่อมต่อ':'บันทึกแล้ว ตรวจทะเบียนคุมอีกครั้งเมื่อข้อมูลเปลี่ยน')}catch{say('บันทึกแล้ว กรุณารีเฟรชก่อนดำเนินการต่อ')}
  })
 }
 return <><header><h2>ทะเบียนและการกู้คืน</h2><button disabled={busy} onClick={close}>ปิด ✕</button></header>
 <section><p>พื้นที่ Google Drive ที่ใช้ {size(db?.storage.used)} จาก {size(db?.storage.limit)}</p>
 <fieldset disabled={busy}><nav>{['เทียบทะเบียน','ประวัติและจัดเก็บ','ถังขยะ','กู้จากสำเนา','ตรวจไฟล์ PDF'].map((n,i)=><button key={n} aria-pressed={tab===i} onClick={()=>{select(i);reset();query('');say('')}}>{n}</button>)}</nav>
 {tab===4?<PdfScan docs={db?.docs||[]} rpc={rpc}/>:tab===0?<><label>ทะเบียนคุมปี พ.ศ.<input type="number" min={2570} max={2669} value={y} onChange={e=>{report(undefined);change(+e.target.value)}}/></label>
 <button className="strong590" onClick={()=>call(async()=>{const res=await rpc('check',{year:y}) as Check;report(res);checks.set(y,res)})}>เทียบข้อมูล A–F</button>
 {check&&<><h3>{check.name} · {check.count} ฉบับ · พบ {check.issues.length} จุด</h3>{check.issues.map((t,i)=><p key={i}>{t}</p>)}</>}</>:<>
 <input placeholder="ค้นหาเลขรับหรือเรื่อง" aria-label="ค้นหาเอกสาร" value={q} onChange={e=>{query(e.target.value);reset()}}/>
 <select aria-label="เลือกหนังสือ" value={id} onChange={e=>{reset();pick(e.target.value)}}><option value="">เลือกหนังสือ ({options.length})</option>{options.map(d=><option key={d.id} value={d.id}>{d.no} · {d.title}</option>)}</select>
 {row&&<><h3>{row.no} · {row.title}</h3>
 {tab===1&&<><button className="strong590" onClick={()=>call(async()=>log(await rpc('audit',{id}) as History[]))}>ประวัติการแก้ไข</button><button onClick={()=>write('trash')}>ย้ายเข้าถังขยะ</button><p>ซ่อนจากงานและคงไฟล์ ลายเซ็น เลขรับ และทะเบียนคุมเดิม</p>
 {history.map((item,i)=><p key={i}>{new Date(item.at).toLocaleString('th-TH')} · {item.by} · {item.action}</p>)}</>}
 {tab===2&&<button onClick={()=>write('undo')}>นำกลับเข้าทะเบียน</button>}
 {tab===3&&<><p>กู้คืนชื่อเรื่อง ผู้ส่ง และ PDF ของเอกสารที่ยังมีรายการเดิม โดยคงผู้รับและประวัติไว้ ระบบจะหยุดหากรุ่นลายเซ็นหรือไฟล์เปลี่ยน</p>
 <select aria-label="ชุดสำรอง" value={bk} onChange={e=>{backup(e.target.value);preview(undefined)}}>{db?.backups.map(t=><option key={t}>{t}</option>)}</select>
 {!bk?<p>ยังไม่มีชุดสำรองที่ผ่านการตรวจสอบ</p>:<button onClick={()=>call(async()=>preview(await rpc('preview',args) as Proof))}>ตรวจสอบก่อนกู้คืน</button>}
 {pre&&<div className="proof590"><b>ข้อมูลที่จะกู้คืน</b><p>{pre.title}</p><p>ผู้ส่งเดิม {pre.currentSender} → {pre.sender}</p><p>PDF {(pre.size/1048576).toFixed(2)} MB · เก็บไฟล์เดิมใน Drive</p><button className="strong590" onClick={()=>write('recover')}>ยืนยันกู้คืน</button></div>}</>}
 </>}</>}</fieldset><p role="status">{busy?'กำลังดำเนินการ…':message}</p></section></>
}
export function resetChecks(){checks.clear();lastCheck=0}
const size=(n?:number)=>typeof n==='number'&&n>=0?(n/1073741824).toFixed(2)+' GB':'ไม่ระบุ'
