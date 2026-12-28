import {useState,useEffect,type ReactNode} from 'react'
import {fileData,role,obj,rows,str,type Rpc} from './api'
import type {Obj,Dashboard,WmkUser} from './types'
import type {Method} from './methods'
import {Account,Operations} from './Operations'
import {Policy} from './Assistant'
import {Sheet,useTask} from './Common'
type Props={rpc:Rpc;db:Dashboard;user:WmkUser;refresh:()=>Promise<void>}
const menu:Record<string,string>={listMySessions:'อุปกรณ์',getLoginActivityLog:'ประวัติเข้าระบบ',pin:'เปลี่ยน PIN',people49:'บุคลากร',listExecutiveUsersForPinReset:'รีเซ็ต PIN',getApplicationSettings:'เลขรับและนำเข้า',rules:'ตรารับและกำหนดเวลา',getLoginAdmin:'หน้าเข้าสู่ระบบ',getWmkWorkLinks:'ลิงก์งาน',getBackupHistory:'สำรองข้อมูล',getSystemHealth499:'สถานะระบบ',checkDuplicateRegistry:'ตรวจรายการซ้ำ',runPdfIntegrityCheck:'ตรวจ PDF',getTelegramNotificationSettings:'ข้อความแจ้งเตือน',ai:'WMK AI',listUsersForAdmin:'สิทธิ์บัญชี'}
export function Settings(props:Props){
 const [tab,show]=useState('listMySessions')
 const r=role(props.user.role),keys=Object.keys(menu).filter((_,i)=>i<2||i===2&&['รองผู้อำนวยการ','ผู้อำนวยการ'].includes(r)||i>2&&r==='ธุรการ')
 return <section className="panel"><div className="actions">{keys.map(k=><button key={k} aria-pressed={k===tab} onClick={()=>show(k)}>{menu[k]}</button>)}</div>
 <h2>{menu[tab]}</h2>{tab==='listMySessions'&&<Account rpc={props.rpc}/>}{tab==='getSystemHealth499'&&<Operations rpc={props.rpc} admin/>}{tab==='ai'?<Policy call={props.rpc}/>:<Section key={tab} {...props} tab={tab}/>}</section>
}
function Section({tab,rpc,db,user,refresh}:Props&{tab:string}){
 const [data,set]=useState<unknown>(),[person,edit]=useState<Obj>(),[note,say]=useState(''),{busy,run,error}=useTask()
 const d=obj(data),links=rows(data),rules=db.rules
 async function load(){
  if(tab==='pin'||tab==='rules'){set({});return}
  set(await rpc(tab as Method,...(tab==='getLoginActivityLog'?[{}]:[])))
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
    await save(p);if(tab==='pin')form.reset();edit(undefined);say('บันทึกแล้ว');if(tab==='rules')await refresh();await load()
   })}}><fieldset disabled={busy}>{fields}<button className="primary">{title}</button>{error&&person&&<p role="alert">{error}</p>}</fieldset></form>
 }
 function fields(items:Record<string,string>,defaults:Obj={},type='text'){
  return <div className="grid">{Object.entries(items).map(([k,label])=><label key={k}>{label}<input type={type} name={k} defaultValue={str(defaults[k])}/></label>)}</div>
 }
 function checks(items:Record<string,string>,o:Obj){return Object.entries(items).map(([key,l])=><label key={key}><input type="checkbox" name={key} value="yes" defaultChecked={!!o[key]}/>{l}</label>)}
 const tg=obj(d.settings),defaults=obj(d.defaults),receive=obj(obj(d.admin).receive)
 const toggles={enabled:'เปิดใช้งาน',documentEnabled:'แจ้งเอกสาร',includeSender:'แสดงผู้ส่ง',includeActor:'แสดงผู้ดำเนินการ',includeResponsible:'แสดงผู้รับผิดชอบ',includeLink:'แนบลิงก์'}
 const dup=[d.duplicateRecv,d.duplicateRef].flatMap(a=>Array.isArray(a)?a.flatMap(v=>rows(v)):[])
 return <div><p role="status">{busy?'กำลังดำเนินการ…':note}</p>{error&&<p role="alert">{error} <button onClick={()=>run(load)}>โหลดใหม่</button></p>}
 {data!==undefined&&<fieldset disabled={busy}>
 {tab==='pin'&&form(['รหัสเดิม','รหัสใหม่','ยืนยันรหัสใหม่'].map((t,i)=><label key={t}>{t}<input name={'p'+i} required type="password" autoComplete="off" inputMode="numeric" pattern="[0-9]{4}" maxLength={4}/></label>),p=>rpc('changeExecutivePin',p.p0,p.p1,p.p2),'เปลี่ยน PIN')}
 {tab==='listMySessions'&&rows(d.sessions).map(s=><div className="line" key={str(s.sessionId)}>{str(s.device)} · {str(s.browser)} · {str(s.lastActiveAt)} {s.isCurrent?'เครื่องนี้':<button onClick={()=>action('revokeMySession',s.sessionId)}>ออกจากระบบเครื่องนี้</button>}</div>)}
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
 {form(fields({lastNumber:'เลขรับล่าสุด',year:'ปี พ.ศ.'},receive,'number'),p=>rpc('saveReceiveSettings',p),'ปรับเลขรับ')}</>}
 {tab==='rules'&&form(<>{fields({warn:'เตือนเมื่อครบ (วัน)',high:'เฝ้าระวัง (วัน)',late:'ล่าช้า (วัน)',soon:'ใกล้กำหนด (วัน)',unit:'ราคาต่อแผ่น',copies:'จำนวนชุด',hour:'ชั่วโมง',stamp:'ชื่อตรารับ'},rules)}
 <label>สีหมึก<select name="ink" defaultValue={str(rules.ink)}><option value="#1254c0">น้ำเงิน</option><option value="#193969">กรมท่า</option><option value="#20242c">ดำ</option></select></label>{checks({border:'กรอบตรารับ'},rules)}</>,p=>rpc('saveRules49',{...p,version:rules.version,border:p.border==='yes'}))}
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
