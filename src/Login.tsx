import {useEffect,useState} from 'react'
import {Clock,Mark,useTask} from './Common'
import {guest,menu,obj,str,strings,user,fallback,native} from './api'
import type {Obj,Profile,ProfileMenu,Session} from './types'
import {icon} from './Desk'

function device(){
 let id=crypto.randomUUID().toString()
 try{id=localStorage.getItem('wmkDeviceId')||id;localStorage.setItem('wmkDeviceId',id)}catch{}
 const agent=navigator.userAgent
 return {deviceId:id,userAgent:agent,platform:/Android/i.test(agent)?'android-web':/iPhone|iPad|iPod/i.test(agent)?'ios-web':'desktop-web'}
}
function Art(){
 return <svg className="art" viewBox="0 0 580 390" fill="none" aria-hidden="true">
 <defs><linearGradient id="paper" x2=".8" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#f9dfda"/></linearGradient><linearGradient id="fold" x2=".8" y2="1"><stop stopColor="#ff8590"/><stop offset="1" stopColor="#b30839"/></linearGradient><linearGradient id="gold" x2=".7" y2="1"><stop stopColor="#ffefbc"/><stop offset="1" stopColor="#edab55"/></linearGradient></defs>
 <g stroke="#fff" opacity=".21">{[145,164,183,202,221].map(r=><circle key={r} cx="286" cy="212" r={r}/>)}</g>
 <path d="M36 290Q25 233 170 236T469 131Q508 65 532 83" stroke="#ffd6a9" strokeDasharray="5 9" strokeWidth="2"/>
 <g transform="rotate(-9 288 219)"><rect x="143" y="133" width="281" height="191" rx="17" fill="#830328" stroke="#ffc1a3" strokeWidth="2"/>
 <rect x="174" y="54" width="221" height="237" rx="14" fill="url(#paper)"/>
 <path d="M205 97h50M205 127h161M205 145h135M205 163h156M205 181h86" stroke="#d7a4a4" strokeLinecap="round" strokeWidth="6"/><path d="M205 97h69" stroke="#b61641" strokeWidth="10" strokeLinecap="round"/>
 <path d="M143 150L285 244 424 150V306Q424 324 406 324H161Q143 324 143 306Z" fill="url(#fold)"/>
 <path d="M147 319L267 232Q284 220 301 232L420 319Q414 325 399 325H162Z" fill="#dc3051" stroke="#ff9393"/>
 <circle cx="285" cy="239" r="41" fill="url(#gold)"/><circle cx="285" cy="239" r="34" stroke="#b4743c" strokeWidth="1.5"/><path d="M267 228l8 25 10-20 10 20 8-25" stroke="#a6522b" strokeWidth="5" strokeLinejoin="round"/>
 </g><path d="M450 65l78-29-21 71-19-24-23 10 8-19Z" fill="url(#gold)"/><path d="M465 93l8-19 55-38-40 47Z" fill="#cd823e"/>
 <path d="M85 140l6 18 18 6-18 5-6 18-5-18-18-5 18-6Zm363 105 4 13 12 4-12 4-4 13-4-13-12-4 12-4Z" fill="#ffe0a6"/></svg>
}
export function Login({enter,notice}:{enter:(s:Session)=>void;notice:string}){
 const [cfg,config]=useState<Obj>({}),[media,update]=useState<Obj>({}),[list,set]=useState<ProfileMenu>(),[choice,pick]=useState<Profile>(),[query,search]=useState(''),[pin,code]=useState(''),[again,confirm]=useState(''),[failed,fail]=useState(false)
 const {run,busy,error,warn}=useTask()
 useEffect(()=>{let active=true
 guest('getLoginPresentation').then(v=>{
  if(!active)return
  const c=obj(v);config(c)
  const keys=strings(c.media),images=keys.filter(k=>k!=='LOGIN_VIDEO_FILE_ID')
  if(images.length)guest('getLoginMediaBundle',images).then(v=>{if(active)update(old=>({...old,...obj(v)}))}).catch(()=>{})
  if(c.VIDEO_ENABLED&&keys.includes('LOGIN_VIDEO_FILE_ID'))guest('getLoginMedia','LOGIN_VIDEO_FILE_ID').then(v=>{if(active)update(old=>({...old,video:v}))}).catch(()=>{})
 }).catch(()=>{if(active)warn('เชื่อมต่อระบบไม่ได้ ลองอีกครั้งหรือเปิดผ่าน Apps Script')})
 return()=>{active=false}
 },[])
 const src=(k:string)=>{const f=obj(media[k]);return /^(image|video)\//.test(str(f.mime))&&f.data?'data:'+f.mime+';base64,'+f.data:undefined}
 const favicon=src('LOGIN_FAVICON_FILE_ID')
 useEffect(()=>{
  if(!favicon)return
  const link=document.createElement('link');link.rel='icon';link.href=favicon
  document.head.append(link);return()=>link.remove()
 },[favicon])
 const [share,remember]=useState(false)
 const poster=src('LOGIN_POSTER_FILE_ID'),logo=src('LOGIN_LOGO_FILE_ID'),video=src('video')
 function choose(p:Profile){
  if(!list)return
  void run(async()=>{
   if(p.pinMode==='set'&&pin!==again)throw Error('รหัสทั้งสองครั้งไม่ตรงกัน')
   const proof=p.pinMode?{mode:p.pinMode,pin,confirm:again}:null
   code('');confirm('')
   const r=obj(await guest('chooseWmkProfile410',list.listId,p.slot,{...device(),shareTabs:share},proof,'wmk610'))
   if(!str(r.token)||!r.success)throw Error('เปิดบัญชีไม่ได้ กรุณาเลือกชื่ออีกครั้ง')
   enter({token:str(r.token),user:user(r.user),seed:r.dashboard})
  })
 }
 const input=(label:string,value:string,change:(s:string)=>void)=><label>{label}<input className="pin" aria-label={label} type="password" inputMode="numeric" pattern="[0-9]{4}" required autoComplete="off" maxLength={4} value={value} onChange={e=>change(e.target.value.replace(/\D/g,''))}/></label>
 const people=list?.profiles.filter(p=>[p.name,p.roleLabel,p.hint].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
 return <main className={'gate '+(list?'picking':'')}>
 <section className="cover">
 {poster?<img className="film" alt="" src={poster}/>:<Art/>}
 {video&&!failed&&<video className="film" poster={poster} src={video} playsInline autoPlay muted={cfg.VIDEO_MUTED!==false} loop={cfg.VIDEO_LOOP!==false} controls onError={()=>fail(true)}/>}
 <div className="school">{logo?<img alt="" src={logo}/>:<Mark/>}{str(cfg.SCHOOL_NAME)||'โรงเรียนวัดแม่กะ'}</div>
 <div className="greeting"><small>WMK &nbsp; / &nbsp; SARABAN</small><h1>{str(cfg.WELCOME_TEXT)||'ยินดีต้อนรับ'}</h1>{cfg.SHOW_ANNOUNCEMENT===true&&<p>{str(cfg.ANNOUNCEMENT)}</p>}</div>
 </section>
 <section className="access"><header><span className="eyebrow">WMK &nbsp; / &nbsp; 6.1.0</span>{cfg.SHOW_CLOCK!==false&&<Clock/>}</header>
 <div className="entrance">
 {!list?<><Mark/><h2>{str(cfg.SYSTEM_NAME)||'ระบบสารบรรณอิเล็กทรอนิกส์'}</h2><p>เลือกชื่อของคุณเพื่อเข้าสู่หน้าทำงาน</p>
 <label className="share601"><input type="checkbox" checked={share} onChange={e=>remember(e.target.checked)}/> ใช้เซสชันนี้ในแท็บใหม่บนเครื่องส่วนตัว</label>
 <button className="primary wide" disabled={busy} onClick={()=>run(async()=>set(menu(await guest('getWmkProfileMenu410'))))}>{busy?'กำลังโหลดรายชื่อ…':'เข้าสู่ระบบ'}{icon('next')}</button>
 <a className="btn wide" href="https://wmk-portal.vercel.app/" target="_blank" rel="noreferrer">{icon('grid')} WMK Portal ↗</a></>:<>
 <button disabled={busy} onClick={()=>{choice?pick(undefined):set(undefined);warn('');code('');confirm('');search('')}}>{icon('back')} ย้อนกลับ</button>
 {choice?<form onSubmit={e=>{e.preventDefault();choose(choice)}}><h2>{choice.name}</h2><p>{choice.roleLabel}</p>
 {input(choice.pinMode==='set'?'ตั้ง PIN 4 หลัก':'PIN 4 หลัก',pin,code)}{choice.pinMode==='set'&&input('ยืนยัน PIN อีกครั้ง',again,confirm)}
 <button className="primary wide" disabled={busy}>{busy?'กำลังตรวจสอบ…':'เข้าสู่ระบบ'}</button></form>:<>
 <h2>เลือกชื่อของคุณ</h2><input type="search" aria-label="ค้นหาชื่อหรือบทบาท" autoFocus placeholder="ค้นหาชื่อหรือบทบาท" value={query} onChange={e=>search(e.target.value)}/>
 <div className="people">{people?.map(p=><button key={p.slot} disabled={busy} onClick={()=>p.pinMode?pick(p):choose(p)}><i>{icon('person')}</i><span>{p.name}<small>{p.roleLabel} {p.hint}</small></span>{icon('next')}</button>)}{!people?.length&&<p>ไม่พบชื่อที่ค้นหา</p>}</div></>}
 </>}
 {(error||notice)&&<p role="alert">{error||notice}</p>}{!native&&fallback.startsWith('https://script.google.com/macros/s/')&&<a className="btn wide" target="_top" href={fallback}>เปิดผ่าน Apps Script ↗</a>}
 </div><footer>{cfg.SHOW_SYSTEM_STATUS!==false&&<span>{cfg.ready?'● เชื่อมต่อระบบแล้ว':cfg.ready===false?'ยังไม่พร้อมให้บริการ':''}</span>} {str(cfg.SUPPORT_CONTACT)}</footer></section></main>
}
