import {merge610,useSync610} from './Sync'
import {lazy,Suspense,useState,useEffect,useRef,useMemo,useCallback} from 'react'
import {client,dashboard,docLink,errorText,role,obj,rows,str,stage,stages,dateKey} from './api'
import type {Dashboard,Session,Doc,Obj} from './types'
import {Clock,Mark,Sheet} from './Common'
import {icon} from './Desk'
import {Home} from './Home'
import {Alerts,Care} from './Studio'
import {Register,Upload} from './Register'
import {prefetch602,mayWarm602} from './PdfCache'
import {warmPdf} from './pdf'
const workspace603=()=>import('./Workspace')
const Workspace=lazy(()=>workspace603().then(m=>({default:m.Workspace})))
const Settings=lazy(()=>import('./Settings').then(m=>({default:m.Settings})))
const Receive602=lazy(()=>import('./Settings').then(m=>({default:m.Receive602})))
const Center=lazy(()=>import('./Notifications').then(m=>({default:m.Center})))
const waiting603=<p role="status">กำลังโหลด…</p>
const labels:Record<string,string>={home:'ภาพรวม',action:'รอดำเนินการ',inbox:'จดหมายเข้า',acknowledged:'รับทราบแล้ว',all:'ทะเบียนหนังสือรับ',upload:'รับหนังสือ',receive:'เลขรับและนำเข้า',settings:'ตั้งค่า',telegram:'Telegram',care:'ดูแลทะเบียน',bell:'การแจ้งเตือน',bulk:'ดาวน์โหลดเอกสาร'}
const glyph:Record<string,string>={home:'grid',bulk:'down',settings:'gear',care:'archive',telegram:'send',upload:'plus'}
export function DashboardView({session,leave}:{session:Session;leave:(why?:string,publish?:boolean)=>void}){
 const alive=useRef(true),seq=useRef(0),first=useRef(true),deep=useRef(docLink)
 const rpc=useMemo(()=>client(session.token,()=>alive.current,()=>leave('เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง')),[session,leave])
 const [data,set]=useState<Dashboard>(),[page,show]=useState('home'),[filter,select]=useState(''),[drawer,toggle]=useState(false),[doc,open]=useState(''),[toast,say]=useState(''),[err,warn]=useState(''),[online,net]=useState(navigator.onLine),[messages,notes]=useState<Obj[]>([]),[loading,wait]=useState(false)
 const [working,work]=useState(false)
 const [dark,theme]=useState(()=>{try{return localStorage.getItem('wmkTheme')==='dark'}catch{return false}})
 const u=session.user,teacher=role(u.role)==='ครู',clerk=role(u.role)==='ธุรการ'
 const care=useCallback((op:string,arg?:Obj)=>rpc('care590',{...arg,op}),[rpc])
 const raw=useRef<Obj|undefined>(undefined),writing=useRef(false)
 const [marking,markBusy]=useState(false)
 const load=useCallback(async(seed?:unknown,known='')=>{
  const id=++seq.current;if(!known)wait(true);warn('')
  try{
   let result=seed||await rpc('getDashboardDocuments',known,'wmk450','wmk610')
   if(known&&obj(result).unchanged===true){
    return false as const
   }
   if(!alive.current||id!==seq.current)return
   if(obj(result).delta49)result=merge610(raw.current,obj(result))??await rpc('getDashboardDocuments','','wmk450','wmk610')
   if(obj(result).delta49)throw Error('ทะเบียนไม่ครบ กรุณารีเฟรช')
   const db=dashboard(result,u.userId)
   if(!known&&!seed)try{
    const channel=new BroadcastChannel('wmk603-revision-'+location.pathname)
    channel.postMessage('refresh');channel.close()
   }catch{}
   if(!alive.current||id!==seq.current)return
   if(role(db.user.role)!==role(u.role)){leave('สิทธิ์เปลี่ยนแล้ว กรุณาเข้าสู่ระบบใหม่');return}
   raw.current=obj(result)
   set(db)
   if(deep.current){if(db.all.some(d=>d.docId===deep.current))open(deep.current);else say('ไม่พบหนังสือหรือคุณไม่มีสิทธิ์เปิด');deep.current=''}
   if(!obj(result).audit603&&db.all.length&&db.revision)void (async()=>{
    const byDoc:Obj=Object.create(null)
    // The Apps Script endpoint accepts at most 1,500 document IDs per read.
    for(let i=0;i<db.all.length;i+=1500){
     const ids=db.all.slice(i,i+1500).map(d=>d.docId)
     const part=obj(await rpc('getDashboardAuditMeta','',ids))
     if(id!==seq.current||str(part.revision)!==db.revision||!alive.current)return
     Object.assign(byDoc,obj(part.byDoc))
    }
    const all=db.all.map(d=>{const a=obj(byDoc[d.docId]);return {...d,referenceNo:str(a.referenceNo)||d.referenceNo,remindedAt:str(a.remindedAt),closed49:str(a.closed49)}})
    const index=new Map(all.map(d=>[d.docId,d]))
    const patch=(docs:Doc[])=>docs.map(d=>index.get(d.docId)??d)
    set({...db,all,action:patch(db.action),inbox:patch(db.inbox),acknowledged:patch(db.acknowledged)})
   })().catch(()=>{if(id===seq.current&&alive.current)say('โหลดข้อมูลทะเบียนไม่ครบ กรุณารีเฟรช')})
   const alerts=obj(result).alerts602
   if(Array.isArray(alerts))notes(rows(alerts))
   else void rpc('getNotificationCenter').then(v=>{if(id===seq.current&&alive.current)notes(rows(obj(v).notifications))}).catch(()=>{})
   return db
  }catch(e){if(id===seq.current)warn(errorText(e));return undefined}finally{if(id===seq.current)wait(false)}
 },[rpc,u,leave])
 const refresh=useCallback(async()=>{await load()},[load])
 useEffect(()=>{
  alive.current=true
  void load(first.current?session.seed:undefined);first.current=false
  const update=()=>net(navigator.onLine)
  window.addEventListener('online',update);window.addEventListener('offline',update)
  return()=>{alive.current=false;seq.current++;window.removeEventListener('online',update);window.removeEventListener('offline',update)}
 },[load,session])
 useEffect(()=>{document.documentElement.classList.toggle('dark590',dark);try{localStorage.setItem('wmkTheme',dark?'dark':'light')}catch{};return()=>document.documentElement.classList.remove('dark590')},[dark])
 useEffect(()=>{
  if(!data||doc||!['action','inbox'].includes(page)||!mayWarm602())return
  const d=page==='action'?data.action[0]:data.inbox[0]
  if(!d)return
  const id=setTimeout(()=>{if(mayWarm602()){void workspace603().catch(()=>{});void warmPdf().catch(()=>{});void prefetch602(rpc,d,data.revision,u.userId)}},320)
  return()=>clearTimeout(id)
 },[page,data?.revision,doc,rpc,u.userId])
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>say(''),6500);return()=>clearTimeout(t)},[toast])
 const syncMode=useSync610({rpc,enabled:raw.current?.live610===true,revision:data?.revision,loading:loading||marking,load})
 const syncText=!online?'ออฟไลน์':syncMode==='live'?'Realtime':syncMode==='connecting'?'กำลังเชื่อมต่อ':'อัปเดตตามรอบ'
 async function markRead(ids:unknown[]){
  if(!ids.length||writing.current)return
  writing.current=true;markBusy(true)
  const changed=new Set(ids)
  const old=messages
  notes(prev=>prev.map(v=>changed.has(v.id)?{...v,read:true}:v))
  try{
   await rpc('markNotificationsRead',ids)
   await load(undefined,str(raw.current?.revision))
  }catch(e){
   if(alive.current){notes(old);say('ยังไม่ยืนยันการอ่าน · '+errorText(e))}
  }finally{writing.current=false;if(alive.current)markBusy(false)}
 }
 function deliver(jobId:string,no:string){
  void rpc('runDelivery603',jobId).then(value=>{
   if(!alive.current)return
   const j=obj(value)
   const msg=j.state==='sent'?'ส่ง Telegram แล้ว '+str(j.sent)+' กลุ่ม'+(Number(j.skipped)?' · ข้าม '+str(j.skipped):''):j.state==='sending'?'กำลังส่ง Telegram':'ตรวจสอบการส่งในเมนู Telegram'
   say(no+' · '+msg)
  }).catch(()=>{if(alive.current)say(no+' · ตรวจสถานะในเมนู Telegram ก่อนจ่ายซ้ำ')})
 }
 function go(key:string){if(key==='settings'&&location.hash!=='#settings')location.hash='settings';select('');show(key);toggle(false);window.scrollTo(0,0)}
 const home=()=>go('home')
 const items:[string,string,Doc[]][]=data?(teacher?['inbox','acknowledged','all'] as const:['action','inbox','acknowledged','all'] as const).map(k=>[k,teacher&&k==='all'?'หนังสือของฉัน':labels[k],data[k]]):[]
 const pages=['home',...items.map(t=>t[0]),'bulk',...(clerk?['upload']:[]),...(clerk?['telegram','care']:[]),'settings']
 const label=(id:string)=>teacher&&id==='all'?'หนังสือของฉัน':labels[id]
 const unread=messages.filter(m=>!m.read)
 const nav=(k:string,compact=false)=>{const count=items.find(t=>t[0]===k)?.[2].length;return <button key={k} aria-current={page===k?'page':undefined} onClick={()=>go(k)}>{icon(glyph[k]||k)}<span>{k==='all'?(compact?teacher?'ทั้งหมด':'ทะเบียน':teacher?'หนังสือของฉัน':'ทะเบียนรับ'):label(k)}</span>{count!==undefined&&<small>{count}</small>}</button>}
 const navBody=<><div className="logo"><Mark/><div>WMK Saraban<small>โรงเรียนวัดแม่กะ</small></div></div>
 <nav>{pages.map(k=>nav(k))}<a className="calendarLink" href="https://wmk-cal2.vercel.app/" target="_blank" rel="noopener noreferrer">{icon("calendar")} ปฏิทินโรงเรียน</a></nav><div className="account"><strong>{u.name}</strong><small>{u.roleLabel||u.role}</small>
 <button onClick={()=>leave()}>{icon('logout')} ออกจากระบบ</button></div></>
 useEffect(()=>{
  function sync(){if(location.hash==='#settings'){show('settings');toggle(false)}else show(old=>old==='settings'?'home':old)}
  sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)
 },[])
 const current=data?.all.find(d=>d.docId===doc)
 const list=items.find(t=>t[0]===page)?.[2]||data?.all||[]
 const filtered=useMemo(()=>!filter?list:list.filter(d=>stage(d)===filter||(/^\d{4}-/.test(filter)&&dateKey(d.createdAt)===filter)||filter==='urgent'&&d.priority==='ด่วน'||filter==='notified'&&d.remindedAt||filter==='incomplete'&&Number(d.ackCount)<Number(d.recipientCount)),[list,filter])
 if(data&&page==='settings')return <Suspense fallback={waiting603}><Settings rpc={rpc} user={u} db={data} refresh={refresh} back={()=>{history.replaceState(null,'',location.pathname+location.search);home()}}/></Suspense>
 const at=doc?filtered.findIndex(d=>d.docId===doc):-1
 return <div id="wmk450"  className="shell">
 <aside className="side">{navBody}</aside>
 {drawer&&<Sheet title="เมนู" kind="drawer" close={()=>toggle(false)}>{navBody}</Sheet>}
 <section className="content"><header className="top"><button className="mobile" aria-label="เมนู" onClick={()=>toggle(true)}>{icon('menu')}</button>
 <strong>ระบบสารบรรณอิเล็กทรอนิกส์</strong><Clock/><a className="btn calendarTop" aria-label="ปฏิทินโรงเรียน" href="https://wmk-cal2.vercel.app/" target="_blank" rel="noopener noreferrer">ปฏิทินโรงเรียน ↗</a><a className="btn" href="https://wmk-portal.vercel.app/" target="_blank" rel="noreferrer">WMK Portal ↗</a>
 <button aria-label="สลับโหมดสี" onClick={()=>theme(!dark)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/></svg></button>
 <button aria-label="การแจ้งเตือน" onClick={()=>go('bell')}>{icon('bell')}{unread.length>0&&<b className="badge">{unread.length}</b>}</button></header>
 <main className="body">
 {!online&&<p role="alert">ออฟไลน์ ตรวจสอบสถานะก่อนส่งคำสั่งซ้ำ</p>}
 <div className="heading"><div><small><span title={'รอบข้อมูล '+(data?.revision||'').slice(0,8)} role="status" className={"sync610 "+(online?syncMode:"offline")}>{syncText}</span> {page==='home'?u.name+' · '+u.role:'โรงเรียนวัดแม่กะ'}</small><h1>{page==='home'?'ภาพรวมงานสารบรรณ':label(page)}</h1></div>
 <div className="actions">{clerk&&page==='home'&&syncMode==='live'&&<small className="revision610">รอบข้อมูล {data?.revision.slice(0,8)}</small>}<button disabled={loading} aria-label="รีเฟรช" onClick={refresh}>{icon('circle')}</button>{clerk&&page==='home'&&<button className="primary" onClick={()=>go('receive')}>{icon('plus')}เลขรับและนำเข้า</button>}{clerk&&page==='action'&&<button className="primary" onClick={()=>go('upload')}>{icon('plus')}รับหนังสือ</button>}</div></div>
 {err&&<div role="alert">{err} <button onClick={refresh}>ลองอีกครั้ง</button></div>}
 {loading&&<progress aria-label="กำลังโหลดทะเบียน"/>}
 {data&&<Suspense fallback={waiting603}>
 {page==='home'?<div id="home591">{clerk&&<Alerts rpc={care} open={()=>go('care')}/>}<Home p={{items,teacher,clerk,stage,stages,go,filter:(s,day)=>{go('all');select(day||s)},read:open}}/></div>:
 page==='bell'?<div className="panel"><button disabled={!unread.length||marking} onClick={()=>void markRead(unread.map(m=>m.id))}>อ่านทั้งหมดแล้ว</button>{!messages.length&&<p>ไม่มีการแจ้งเตือน</p>}{messages.map(m=><button className="row" key={str(m.id)} onClick={()=>{open(str(m.docId));if(!m.read)void markRead([m.id])}}>{!m.read&&<b>ใหม่</b>}{str(m.title)} · {str(m.body)}</button>)}</div>:
 page==='receive'&&clerk?<Receive602 revision={data.revision} rpc={rpc} notify={say} back={home}/>:
 page==='telegram'&&clerk?<Center rpc={rpc} initial="teachers" docId=""/>:
 page==='care'&&clerk?<Sheet title="ดูแลทะเบียน" kind="care590" close={home}><Care rpc={care} close={home} refresh={refresh}/></Sheet>:
 page==='upload'&&clerk?<Upload notify={say} rpc={rpc} refresh={refresh}/>:
 <Register key={page+filter} list={filtered} warm={d=>{if(mayWarm602()){void workspace603().catch(()=>{});void warmPdf().catch(()=>{});void prefetch602(rpc,d,data.revision,u.userId)}}} page={page} open={open} perform={id=>{work(true);open(id)}} canManage={!teacher} rpc={rpc} refresh={refresh} filter={filter} reset={()=>select('')}/>}
 {current&&<Workspace deliver={deliver} key={current.docId+String(working)} adjacent={at>=0?filtered[at+1]:undefined} notice={toast} working={working} perform={()=>work(true)} rpc={rpc} db={data} doc={current} close={()=>{work(false);open('')}} move={delta=>{const i=filtered.findIndex(d=>d.docId===doc);if(i>=0&&filtered[i+delta])open(filtered[i+delta].docId)}} saved={async(message,next)=>{open('');work(false);say(message);const fresh=await load();const other=next&&fresh&&fresh.action.find(d=>d.docId!==doc);work(!!other);if(other){say('ฉบับก่อนหน้า · '+message);open(other.docId)}}}/>}
 </Suspense>}</main></section>
 <nav className="bottom">{['home',teacher?'inbox':'action','all','settings'].map(k=>nav(k,true))}<button onClick={()=>toggle(true)}>{icon('menu')}เพิ่มเติม</button></nav>
 {toast&&<button className="toast" role="status" onClick={()=>say('')}>{toast}</button>}</div>
}
