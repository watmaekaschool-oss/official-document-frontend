import {useState,useEffect,type ReactNode} from 'react'
import {fileData,role,obj,rows,str,type Rpc} from './api'
import type {Obj,Dashboard,WmkUser} from './types'
import type {Method} from './methods'
import {icon} from './Desk'
import {Operations} from './Operations'
import {Sheet,useTask} from './Common'
type Props={rpc:Rpc;db:Dashboard;user:WmkUser;refresh:()=>Promise<void>}
const menu:Record<string,string>={getLoginActivityLog:'ประวัติเข้าระบบ',pin:'เปลี่ยน PIN',people49:'บุคลากร',listExecutiveUsersForPinReset:'รีเซ็ต PIN',getApplicationSettings:'ค่าเริ่มต้นการรับหนังสือ',getLoginAdmin:'หน้าเข้าสู่ระบบ',getWmkWorkLinks:'ลิงก์งาน',getBackupHistory:'สำรองข้อมูล',getSystemHealth499:'สถานะระบบ',checkDuplicateRegistry:'ตรวจรายการซ้ำ',runPdfIntegrityCheck:'ตรวจ PDF',getTelegramNotificationSettings:'ข้อความแจ้งเตือน',listUsersForAdmin:'สิทธิ์บัญชี'}
const groups602=[
 {label:'บัญชีของฉัน',glyph:'gear',items:['getLoginActivityLog','pin']},
 {label:'บุคลากร',glyph:'people',items:['people49','listExecutiveUsersForPinReset','listUsersForAdmin']},
 {label:'ระบบสารบรรณ',glyph:'file',items:['getApplicationSettings','getLoginAdmin','getWmkWorkLinks','getTelegramNotificationSettings']},
 {label:'ดูแลข้อมูล',glyph:'archive',items:['getBackupHistory','getSystemHealth499','checkDuplicateRegistry','runPdfIntegrityCheck']}
]
export function Settings({back,...props}:Props&{back:()=>void}){
 const [tab,show]=useState(''),[query,search]=useState(''),[group,select]=useState('')
 const r=role(props.user.role)
 const allowed=(k:string)=>k==='getLoginActivityLog'||(k==='pin'?['รองผู้อำนวยการ','ผู้อำนวยการ'].includes(r):r==='ธุรการ')
 const groups=groups602.filter(g=>g.items.some(allowed))
 const list=groups.filter(g=>!group||group===g.label).flatMap(g=>g.items.filter(allowed).filter(k=>(menu[k]+g.label).toLowerCase().includes(query.trim().toLowerCase())).map(k=>({...g,k})))
 function category(label:string){select(label);show('');search('');window.scrollTo(0,0)}
 return <div className="config602">
 <header><button onClick={back}>{icon('prev')} WMK Saraban</button><input type="search" aria-label="ค้นหาการตั้งค่า" placeholder="ค้นหาการตั้งค่า" value={query} onChange={e=>{search(e.target.value);show('');select('')}}/><strong>{props.user.name}</strong></header>
 <aside><nav aria-label="หมวดการตั้งค่า"><button aria-pressed={!group} onClick={()=>category('')}>{icon('grid')}ทั้งหมด</button>{groups.map(g=><button key={g.label} aria-pressed={group===g.label} onClick={()=>category(g.label)}>{icon(g.glyph)}{g.label}</button>)}</nav></aside>
 <main><div><h1>ตั้งค่า</h1><p>{props.user.roleLabel||r} · โรงเรียนวัดแม่กะ</p>
 <section className="panel stack602">{!tab?<><h2>{group||'เลือกสิ่งที่ต้องการตั้งค่า'}</h2>
 <div className="options602">{list.map(({k,label,glyph})=><button key={k} onClick={()=>{show(k);window.scrollTo(0,0)}}>{icon(glyph)}<span>{menu[k]}<small>{label}</small></span>{icon('next')}</button>)}</div>
 {!list.length&&<p>ไม่พบเมนูที่ค้นหา</p>}<button onClick={back}>{icon('prev')} กลับหน้าหลัก</button></>:
 <><button onClick={()=>show('')}>{icon('prev')} กลับไปเลือกเมนู</button><h2>{menu[tab]}</h2>
 {tab==='getSystemHealth499'&&<Operations rpc={props.rpc} admin/>}
 {<Section key={tab} {...props} tab={tab}/>}</>}</section></div></main></div>
}

export function Receive602({rpc,notify,back,revision}:{revision:string;rpc:Rpc;notify:(s:string)=>void;back:()=>void}){
 const [dirty,edit]=useState(false),[changed,signal]=useState(false)
 const [last,setLast]=useState(''),[year,setYear]=useState(''),[old,remember]=useState<Obj>(),[done,saved]=useState('')
 const {run,busy,error}=useTask()
 async function load(){
  const v=obj(await rpc('getApplicationSettings',true,'wmk491'))
  const [next,y]=str(v.nextReceive601).split('/')
  if(!next||!y||!v.receive602)throw Error('กรุณาอัปเดต Apps Script เป็น 6.1.0')
  signal(false);edit(false);remember(obj(v.receive602));setLast(String(Number(next)-1));setYear(y)
 }
 useEffect(()=>{
  if(dirty||busy){signal(true);return}
  void run(load)
 },[rpc,revision])
 return <form className="panel receive602" onSubmit={e=>{e.preventDefault();if(!old||!confirm('ให้หนังสือฉบับถัดไปใช้เลข '+(Number(last)+1)+'/'+year+' หรือไม่'))return
 void run(async()=>{saved('');const res=obj(await rpc('saveReceiveSettings',{lastNumber:last,year,expectedYear:old.year,expectedLast:old.lastNumber}))
 if(res.success!==true)throw Error('บันทึกไม่สำเร็จ')
 edit(false);signal(false);remember(obj(res.receive));const msg='บันทึกแล้ว · เลขรับถัดไป '+str(obj(res.receive).nextNumber);saved(msg);notify(msg)})}}>
 <h2>ปรับเลขรับและปีทะเบียน</h2><p>กรอกเลขล่าสุดที่ใช้แล้ว หากต้องการเริ่มที่ 1 ให้กรอก 0</p>
 {changed&&<p role="status">ทะเบียนมีการอัปเดต ระบบเก็บค่าที่กำลังแก้ไว้ <button type="button" disabled={busy} onClick={()=>run(load)}>โหลดค่าล่าสุดแทน</button></p>}
 <fieldset disabled={!old||busy} onChange={()=>edit(true)}><div className="grid"><label>เลขรับล่าสุด<input type="number" inputMode="numeric" required min="0" max="999999999" value={last} onChange={e=>{setLast(e.target.value);saved('')}}/></label>
 <label>ปี พ.ศ.<input type="number" inputMode="numeric" required min="2500" max="3000" value={year} onChange={e=>{setYear(e.target.value);saved('')}}/></label></div>
 <p className="help601">เลขรับถัดไป <strong>{last&&year?String(Number(last)+1)+'/'+year:'—'}</strong></p>
 <div className="actions"><button type="button" onClick={back}>กลับหน้าหลัก</button><button className="primary">บันทึกเลขรับ</button></div></fieldset>
 <p role="status">{busy?'กำลังดำเนินการ…':done}</p>{error&&<p role="alert">{error} <button type="button" onClick={()=>run(load)}>โหลดใหม่</button></p>}</form>
}
function Section({tab,rpc,user}:Props&{tab:string}){
 const [data,set]=useState<unknown>(),[person,edit]=useState<Obj>(),[note,say]=useState(''),{busy,run,error}=useTask()
 const d=obj(data),links=rows(data)
 async function load(){
  if(tab==='pin'){set({});return}
  set(await rpc(tab as Method,...(tab==='getLoginActivityLog'?[{}]:tab==='getApplicationSettings'?[true,'wmk491']:[])))
 }
 useEffect(()=>{void run(load)},[tab])
 function action(method:Method,...args:unknown[]){
  if(!confirm('ยืนยันดำเนินการรายการนี้หรือไม่'))return
  void run(async()=>{say('');await rpc(method,...args);say('ดำเนินการแล้ว');await load()})
 }
 function form(fields:ReactNode,save:(p:Obj)=>Promise<unknown>,title='บันทึก'){
  return <form className="setForm" onSubmit={e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form)
   if(!confirm('ยืนยัน'+title+'หรือไม่'))return
   void run(async()=>{
    say('');const p:Obj={}
    for(const [k,v] of fd){if(typeof v==='string')p[k]=v;else if(v.size)p[k]=await fileData(v)}
    await save(p);if(tab==='pin')form.reset();edit(undefined);say('บันทึกแล้ว');await load()
   })}}><fieldset disabled={busy}>{fields}<button className="primary">{title}</button>{error&&person&&<p role="alert">{error}</p>}</fieldset></form>
 }
 function fields(items:Record<string,string>,defaults:Obj={},type='text'){
  return <div className="grid">{Object.entries(items).map(([k,label])=><label key={k}>{label}<input type={type} name={k} defaultValue={str(defaults[k])}/></label>)}</div>
 }
 function checks(items:Record<string,string>,o:Obj){return Object.entries(items).map(([key,l])=><label key={key}><input type="checkbox" name={key} value="yes" defaultChecked={!!o[key]}/>{l}</label>)}
 const tg=obj(d.settings),defaults=obj(d.defaults)
 const toggles={enabled:'เปิดใช้งาน',documentEnabled:'แจ้งเอกสาร',includeSender:'แสดงผู้ส่ง',includeActor:'แสดงผู้ดำเนินการ',includeResponsible:'แสดงผู้รับผิดชอบ',includeLink:'แนบลิงก์'}
 const dup=[d.duplicateRecv,d.duplicateRef].flatMap(a=>Array.isArray(a)?a.flatMap(v=>rows(v)):[])
 return <div><p role="status">{busy?'กำลังดำเนินการ…':note}</p>{error&&<p role="alert">{error} <button onClick={()=>run(load)}>โหลดใหม่</button></p>}
 {data!==undefined&&<fieldset disabled={busy}>
 {tab==='pin'&&form(['รหัสเดิม','รหัสใหม่','ยืนยันรหัสใหม่'].map((t,i)=><label key={t}>{t}<input name={'p'+i} required type="password" autoComplete="off" inputMode="numeric" pattern="[0-9]{4}" maxLength={4}/></label>),p=>rpc('changeExecutivePin',p.p0,p.p1,p.p2),'เปลี่ยน PIN')}
 {tab==='getLoginActivityLog'&&rows(d.logs).map((s,i)=><p className="line" key={i}>{str(s.timestamp)} · {str(s.username)} · {str(s.status)} · {str(s.device)} {str(s.browser)}</p>)}
 {tab==='listExecutiveUsersForPinReset'&&rows(d.executives).map(p=><div className="line" key={str(p.userId)}>{str(p.name)} · {str(p.role)}<button disabled={!p.pinConfigured} onClick={()=>action('adminResetExecutivePin',p.userId)}>รีเซ็ต PIN</button></div>)}
 {tab==='listUsersForAdmin'&&rows(d.users).map(p=><div className="line" key={str(p.userId)}>{str(p.name)} · {str(p.role)}<button disabled={user.userId===p.userId} onClick={()=>action('setUserAccess410',{userId:p.userId,role:p.role,updatedAt:p.updatedAt,active:!p.active})}>{p.active?'ปิดบัญชี':'เปิดบัญชี'}</button></div>)}
 {tab==='people49'&&<><button className="primary" onClick={()=>edit({active:true,role:'ครู'})}>เพิ่มบัญชี</button>
 {rows(data).map(p=><button className="row" key={str(p.userId)} onClick={()=>edit(p)}>{str(p.name)} · {str(p.role)} · {p.active?'เปิดใช้งาน':'ปิดใช้งาน'} · {p.signatureConfigured?'มีลายเซ็น':'ไม่มีลายเซ็น'}</button>)}
 {person&&<Sheet title="ข้อมูลบุคลากร" locked={busy} close={()=>edit(undefined)}>{form(<>{fields({name:'ชื่อและนามสกุล',username:'ชื่อบัญชี',email:'อีเมล',department:'กลุ่มงาน'},person)}
 <label>บทบาท<select name="role" defaultValue={str(person.role)}>{['ครู','รองผู้อำนวยการ','ผู้อำนวยการ','ธุรการ'].map(r=><option key={r}>{r}</option>)}</select></label>
 <label>ลายเซ็น PNG / JPEG ไม่เกิน 1 MB<input name="image" type="file" accept="image/png,image/jpeg"/></label>
 {checks({active:'เปิดใช้งาน',clear:'ลบลายเซ็นเดิม'},person)}</>,p=>{const f=obj(p.image);return rpc('savePerson49',{...p,userId:person.userId||'',updated:person.updated||'',image:f.base64?'data:'+str(f.mimeType)+';base64,'+str(f.base64):'',active:p.active==='yes',clear:p.clear==='yes'})})}</Sheet>}</>}
 {tab==='getApplicationSettings'&&<>{form(<>{fields({fromSender:'ผู้ส่งเริ่มต้น'},defaults)}<label>เส้นทาง<select name="operationMode" defaultValue={str(defaults.operationMode)}><option value="normal">ปกติ</option><option value="acting">รักษาการ</option><option value="director">ส่งตรง ผอ.</option></select></label></>,p=>rpc('saveImportDefaults',p))}
 </>}
 {tab==='getLoginAdmin'&&form(<>{fields({SCHOOL_NAME:'โรงเรียน',SYSTEM_NAME:'ระบบ',WELCOME_TEXT:'คำต้อนรับ',ANNOUNCEMENT:'ประกาศ',SUPPORT_CONTACT:'ติดต่อ'},d)}
 {checks({VIDEO_ENABLED:'แสดงวิดีโอ',VIDEO_LOOP:'เล่นซ้ำ',VIDEO_MUTED:'ปิดเสียง',SHOW_CLOCK:'แสดงนาฬิกา',SHOW_SYSTEM_STATUS:'แสดงสถานะระบบ',SHOW_ANNOUNCEMENT:'แสดงประกาศ'},d)}
 {Object.entries({LOGO:'โลโก้',VIDEO:'วิดีโอ',POSTER:'ภาพสำรอง',FAVICON:'ไอคอน'}).map(([k,l])=><div key={k}><label>{l}<input name={'LOGIN_'+k+'_FILE_ID'} type="file" accept={k==='VIDEO'?'video/*':'image/*'}/></label>{checks({['remove_LOGIN_'+k+'_FILE_ID']:'นำ'+l+'เดิมออก'}, {})}</div>)}</>,p=>rpc('saveLoginAdmin',p))}
 {tab==='getBackupHistory'&&<><button onClick={()=>action('runSystemBackup')}>สำรองตอนนี้</button>
 {form(<label>กำหนดการ<select name="mode" defaultValue={str(d.schedule)}><option value="MANUAL">ด้วยตนเอง</option><option value="DAILY">ทุกวัน</option><option value="WEEKLY">ทุกสัปดาห์</option></select></label>,p=>rpc('saveBackupSchedule',p.mode))}
 {rows(d.history).map(h=><div className="line" key={str(h.backupId)}>{str(h.createdAt)} · {str(h.status)} · PDF {str(h.pdfCount)}/{str(h.pdfTotal)} {h.verified?'ตรวจแล้ว':<button onClick={()=>action('continueBackupV5',h.backupId)}>ทำต่อ</button>}</div>)}</>}
 {tab==='getWmkWorkLinks'&&<>{links.map((l,i)=><div key={i} className="line">{/^https:\/\//.test(str(l.url))&&<a href={str(l.url)} target="_blank" rel="noreferrer">{str(l.name)}</a>}<button onClick={()=>action('saveWmkWorkLinks',links.filter((_,j)=>i!==j))}>นำออก</button></div>)}{form(fields({name:'ชื่อลิงก์',url:'URL แบบ HTTPS'}),p=>rpc('saveWmkWorkLinks',[...links,{...p,icon:'link'}]),'เพิ่มลิงก์')}</>}
 {tab==='getTelegramNotificationSettings'&&form(<>{checks(toggles,tg)}{fields({header:'หัวข้อความ'},tg)}<label>ข้อความเอกสาร<textarea rows={7} name="documentTemplate" defaultValue={str(tg.documentTemplate)}/></label></>,p=>rpc('saveTelegramNotificationSettings',{...tg,...p,...Object.fromEntries(Object.keys(toggles).map(k=>[k,p[k]==='yes']))}))}
 {tab==='getSystemHealth499'&&rows(d.checks).map(s=><div key={str(s.id)} className="line">{str(s.name)} · {str(s.status)} · {str(s.detail)} {str(s.action)}</div>)}
 {tab==='runPdfIntegrityCheck'&&<><p>พบปัญหา {rows(d.issues).length} รายการ</p>{rows(d.issues).map((s,i)=><p key={i}>{str(s.recvNo)} · {str(s.detail)}</p>)}</>}
 {tab==='checkDuplicateRegistry'&&<><p>พบรายการซ้ำ {dup.length} รายการ</p>{dup.map((s,i)=><p key={i}>{str(s.recvNo)} · {str(s.referenceNo)} · {str(s.subject)}</p>)}</>}
 </fieldset>}</div>
}
