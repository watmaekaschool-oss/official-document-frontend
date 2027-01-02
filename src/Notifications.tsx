import type {Method} from './methods'
import {useEffect,useState} from 'react'
import type {TeacherTelegramRow as Teacher} from './types'
type Rpc=<T>(method:Method,...args:unknown[])=>Promise<T>
type Public={chatId:string,enabled:boolean,configured:boolean,tokenConfigured:boolean}
type Result={sent:number,failed:number,skipped:number,message?:string}
type Tab='teachers'|'public'|'reminder'
type Props={rpc:Rpc,docId:string,initial:Tab}
function Row({teacher:t,rpc}:{teacher:Teacher,rpc:Rpc}){
 const [token,setToken]=useState(''),[chat,setChat]=useState(t.chatId),[enabled,toggle]=useState(t.botTokenConfigured?t.enabled:true)
 const [saved,setSaved]=useState(t),[busy,lock]=useState(false),[status,say]=useState('')
 const dirty=Boolean(token||saved.chatId!==chat||saved.enabled!==enabled)
 async function action(which:string){
  if(busy)return
  if(which==='test'&&!confirm('ส่งข้อความทดสอบไปยังช่องของ '+t.name+' หรือไม่'))return
  if(which==='clear'&&!confirm('ลบการเชื่อมต่อของ '+t.name+' หรือไม่'))return
  lock(true);say('กำลังดำเนินการ…')
  try{
   if(which==='test')say((await rpc<Result>('testTeacherTelegramConfigV5',t.userId)).message||'ส่งแล้ว')
   else {
    const clear=which==='clear'
    if(!clear&&(!chat.trim()||(!token.trim()&&!saved.botTokenConfigured)))throw Error('กรอก Bot Token และ Chat ID ให้ครบ')
    const res=await rpc<Teacher>('saveTeacherTelegramConfigV5',{userId:t.userId,chatId:clear?'':chat.trim(),botToken:clear?'':token.trim(),clearToken:clear,clearChatId:clear,enabled:!clear&&enabled})
    setSaved(res);setToken('');setChat(res.chatId);toggle(clear?true:res.enabled);say(clear?'ลบการเชื่อมต่อแล้ว':'บันทึกแล้ว')
   }
  }catch(e){say((e as Error).message)}finally{lock(false)}
 }
 return <fieldset disabled={busy} className="teacher500"><legend>{t.name} <small>{saved.enabled?'เปิดอยู่':saved.botTokenConfigured?'ปิดอยู่':'ยังไม่ตั้งค่า'}</small></legend>
 <div className="fields500">
 <label>Bot Token<input type="password" autoComplete="new-password" value={token} placeholder={saved.botTokenConfigured?'•••• ใช้โทเคนเดิม':'กรอกโทเคน'} onChange={e=>setToken(e.target.value)}/></label>
 <label>Chat ID<input type="text" autoComplete="off" placeholder="-100…" value={chat} onChange={e=>setChat(e.target.value)}/></label>
 <button className="primary500" onClick={()=>action('save')}>บันทึก</button></div>
 <div className="tools500"><label><input type="checkbox" checked={enabled} onChange={e=>toggle(e.target.checked)}/> เปิดส่ง</label>
 <button disabled={dirty||!saved.enabled} onClick={()=>action('test')}>ทดสอบส่ง</button>
 {saved.botTokenConfigured&&<button onClick={()=>action('clear')}>ล้างค่า</button>}<span role="status">{status}</span></div></fieldset>
}
function Queue603({rpc}:{rpc:Rpc}){
 const [jobs,set]=useState<{jobId:string;state:string;no:string;sent:number;skipped:number;at:number}[]>([]),[msg,say]=useState(''),[rev,refresh]=useState(0)
 const states:Record<string,string>={queued:'รอส่ง',sending:'กำลังส่ง',sent:'ส่งแล้ว',review:'ตรวจสอบก่อนส่งซ้ำ',skipped:'ข้ามการส่ง'}
 useEffect(()=>{
  let active=true,timer=0
  void rpc<{jobs:typeof jobs}>('getDeliveryStatus603').then(v=>{
   if(!active)return
   set(v.jobs);say('')
   if(v.jobs.some(j=>['queued','sending'].includes(j.state)))timer=window.setTimeout(()=>refresh(n=>n+1),12000)
  }).catch(()=>{if(active)say('อ่านสถานะไม่ได้ โปรดตรวจสอบรุ่น Apps Script')})
  return()=>{active=false;clearTimeout(timer)}
 },[rpc,rev])
 return <details className="queue603"><summary>สถานะส่งหนังสือ · {jobs.filter(j=>j.state==='review').length} รายการต้องตรวจสอบ</summary>
 <button type="button" onClick={()=>refresh(n=>n+1)}>อัปเดตสถานะ</button>
 <p role="status">{msg||(!jobs.length?'ยังไม่มีรายการ':'ตรวจกลุ่มปลายทางก่อนส่งซ้ำหากมีรายการผิดพลาด')}</p>
 <ul>{jobs.map(j=><li key={j.jobId}><span>{j.no} · {new Date(j.at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</span>
 <strong data-state={j.state}>{states[j.state]} · สำเร็จ {j.sent} กลุ่ม · ข้าม {j.skipped}</strong>
 {j.state==='queued'&&<button type="button" onClick={()=>void rpc('runDelivery603',j.jobId).then(()=>refresh(n=>n+1)).catch(()=>say('ตรวจสอบคิวก่อนดำเนินการต่อ'))}>ส่งคิวนี้</button>}</li>)}</ul></details>
}

export function Center({rpc,docId,initial}:Props){
 const [tab,select]=useState(initial),[teachers,list]=useState<Teacher[]>([]),[query,search]=useState('')
 const [pub,setPub]=useState<Public>(),[body,write]=useState(''),[token,setToken]=useState(''),[dirty,mark]=useState(false)
 const [status,say]=useState('กำลังโหลด…'),[busy,lock]=useState(false),[retry,refresh]=useState(0)
 useEffect(()=>{
  let active=true
  Promise.all([rpc<{teachers:Teacher[]}>('getTeacherTelegramSettingsV5'),rpc<Public>('getPublicAnnouncementSettingsV5')]).then(([rows,config])=>{
   if(active){list(rows.teachers);setPub(config);say('')}
  }).catch(e=>{if(active)say(e.message)})
  return ()=>{active=false}
 },[rpc,retry])
 async function run(kind:string){
   if(busy||!pub)return
   if(kind==='send'&&!confirm('ยืนยันส่งข้อความนี้เข้ากลุ่มประชาสัมพันธ์ของโรงเรียน'))return
   if(kind==='remind'&&!confirm('ยืนยันส่งเตือนผู้รับที่ยังไม่ได้รับทราบอีกครั้ง'))return
   lock(true);say('กำลังดำเนินการ…')
   try{
    if(kind==='save'){
     setPub(await rpc<Public>('savePublicAnnouncementSettingsV5',{enabled:pub.enabled,chatId:pub.chatId,botToken:token}))
     mark(false);setToken('');say('บันทึกการตั้งค่าแล้ว')
    }else if(kind==='send'){
      await rpc('sendPublicAnnouncementV5',{message:body});write('');say('ส่งประชาสัมพันธ์แล้ว')
    }else {
      const r=await rpc<Result>('remindRecipientsV5',docId)
      say('ส่งสำเร็จ '+r.sent+' · ข้าม '+r.skipped+' · ไม่สำเร็จ '+r.failed)
    }
   }catch(e){say((e as Error).message)}finally{lock(false)}
 }
 return <section className="tg500"><h2>การแจ้งเตือน Telegram</h2>{!docId&&<Queue603 rpc={rpc}/>}
 <nav>{(['teachers','public','reminder'] as Tab[]).filter(t=>t!=='reminder'||docId).map(t=><button key={t} aria-pressed={tab===t} disabled={busy} onClick={()=>{select(t);if(pub)say('')}}>{t==='public'?'ประชาสัมพันธ์และเวียนครู':t==='teachers'?'รายชื่อครู ('+teachers.length+')':'เตือนผู้รับ'}</button>)}</nav>
 {!pub&&status!=='กำลังโหลด…'&&<button onClick={()=>refresh(v=>v+1)}>โหลดอีกครั้ง</button>}
 {pub&&<><div hidden={tab!=='teachers'}>
 <p>รายชื่อจากชีต Users ครูที่ใช้ Chat ID เดียวกันจะได้รับภาพและ PDF เพียงชุดเดียวต่อกลุ่ม สมาชิกทุกคนในกลุ่มจะเห็นไฟล์ เว้น Bot Token ว่างเพื่อใช้ค่าเดิม</p>
 <input type="search" placeholder="ค้นหาชื่อครู" aria-label="ค้นหาชื่อครู" value={query} onChange={e=>search(e.target.value)}/>
 {teachers.length===0&&<p>ยังไม่มีบัญชีครูที่เปิดใช้งาน</p>}
 {teachers.map(t=><div key={t.userId} hidden={!t.name.includes(query.trim())}><Row teacher={t} rpc={rpc}/></div>)}</div>
 <fieldset hidden={tab!=='public'} disabled={busy}><p>กลุ่มสำหรับประกาศและเวียนคณะครู</p>
 <div className="fields500"><label>Bot Token<input type="password" autoComplete="new-password" value={token} onChange={e=>{mark(true);setToken(e.target.value)}} placeholder={pub.tokenConfigured?'•••• ใช้โทเคนเดิม':'กรอกโทเคน'}/></label>
 <label>Chat ID กลุ่ม<input value={pub.chatId} onChange={e=>{mark(true);setPub({...pub,chatId:e.target.value})}}/></label>
 <button onClick={()=>run('save')}>บันทึก</button></div>
 <label><input type="checkbox" checked={pub.enabled} onChange={e=>{mark(true);setPub({...pub,enabled:e.target.checked})}}/> ส่งประกาศ ประชาสัมพันธ์ครู และเวียนคณะครูเข้ากลุ่มรองฯ (หนังสือแนบภาพและ PDF)</label>
 <p>การเปลี่ยนคิวงานจะไม่ส่ง Telegram ถึงผู้บริหาร</p>
 <label>ข้อความประชาสัมพันธ์<textarea rows={5} maxLength={3900} value={body} onChange={e=>write(e.target.value)}/></label>
 <button className="primary500" disabled={!pub.enabled||dirty||!pub.configured||!body.trim()} onClick={()=>run('send')}>ส่งประชาสัมพันธ์</button></fieldset>
 {tab==='reminder'&&<><p>ส่งเตือนเฉพาะครูที่มีชื่อเป็นผู้รับและยังไม่ได้รับทราบหนังสือฉบับนี้</p><button disabled={busy} onClick={()=>run('remind')}>ส่งเตือนอีกครั้ง</button></>}</>}
 <p role="status" aria-live="polite">{status}</p></section>
}
