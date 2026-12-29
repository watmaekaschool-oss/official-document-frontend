import {useEffect,useMemo,useRef,useState} from 'react'
import {base,bytes,errorText,obj,role,rows,str,type Rpc} from './api'
import type {Doc,Dashboard,Obj,DispatchCommand,StampCommand} from './types'
import {Sheet,useTask} from './Common'
import {icon} from './Desk'
import {acknowledge,preview601,warmPdf,parse,type Pdf,type View} from './pdf'
import {acquire,release,clear,response,recordPages,mayWarm602,prefetch602} from './PdfCache'
import {PageView,Layer} from './Pages'
import {makeStamp,compose,type Box,type Ink} from './Stamp'
import {Assistant,Spark} from './Assistant'
import {Details} from './Details'

type Props={adjacent?:Doc;notice:string;working:boolean;perform:()=>void;doc:Doc;rpc:Rpc;db:Dashboard;close:()=>void;move:(delta:number)=>void;saved:(msg:string,next:boolean)=>Promise<void>}
export function Workspace({adjacent,notice,working,perform,doc,rpc,db,close,move,saved}:Props){
 const [pdf,show]=useState<Pdf>(),[n,page]=useState(1),[v,view]=useState<View>(),[scale,zoom]=useState(1),[rotation,rotate]=useState(0)
 const [file,set]=useState<Obj>({}),[people,list]=useState<Obj[]>([]),[sig,image]=useState<HTMLImageElement>(),[admin,force]=useState(false)
 const [panel,tab]=useState(''),[note,write]=useState(''),[department,dept]=useState(''),[choices,mark]=useState<string[]>([]),[ink,draw]=useState<Ink>({}),[pen,toggle]=useState(false),[color,tint]=useState('#1254c0'),[width,weight]=useState(3)
 const [type,route]=useState('บางคน'),[priority,level]=useState('ปกติ'),[ids,pick]=useState<string[]>([]),[review,confirm]=useState(false),[ai,ask]=useState(false)
 const [positions,place]=useState<Box[]>([{x:.57,y:.07,page:1,size:160},{x:.05,y:.44,page:1,size:194},{x:.05,y:.74,page:1,size:270}])
 const {busy,error,warn,run}=useTask(),live=useRef(true),opened=useRef(false),start=useRef([0,0,0,0])
 const stampPage=useRef(0),started602=useRef(0),received602=useRef(0)
 const {docId}=doc,permissions=obj(file.permissions),current=obj(file.document),source=str(obj(file.file).base64),expectedFileId=str(current.currentFileId)
 const canStamp=working&&permissions.canStamp===true,dispatch=working&&permissions.canDispatch===true,acting=str(permissions.actingRole)||db.user.role,clerk=role(acting)==='ธุรการ',director=acting==='ผู้อำนวยการ',me=db.user
 const finish=type==='ยุติเรื่อง',editing=panel==='edit',hasInk=Object.values(ink).some(a=>a.length)
 const targets=people.filter(p=>!finish&&(type==='บางคน'?ids.includes(str(p.userId)):type!=='ประชาสัมพันธ์ครู'||p.role==='ครู'))
 const change=(i:number,p:Box)=>place(old=>old.map((b,j)=>i===j?p:b))
 useEffect(()=>{
  let active=true,parsed:Pdf|undefined
  live.current=true;started602.current=performance.now()
  void warmPdf().catch(()=>{})
  void response(rpc,doc,db.revision,me.userId,admin,working).then(async r=>{
   if(!active)return
   const data=obj(r),d=obj(data.document),content=str(obj(data.file).base64)
   if(d.docId!==docId||!content||!str(d.currentFileId))throw Error('ข้อมูลเอกสารไม่สมบูรณ์')
   received602.current=performance.now();set(data)
   if(working)tab(obj(data.permissions).canDispatch||obj(data.permissions).canStamp?'edit':me.role==='ครู'?'':'info')
   if(working&&obj(data.permissions).canStamp&&(!admin||obj(data.permissions).actingRole===me.role)){
    void rpc('getMySignaturePreview').then(value=>{
     if(!active)return
     const src=str(obj(value).dataUrl)
     if(!src.startsWith('data:image/'))throw Error('ยังไม่ได้ตั้งค่าลายเซ็น')
     const im=new Image();im.onload=()=>{if(active)image(im)};im.onerror=()=>{if(active)warn('อ่านลายเซ็นไม่ได้')};im.src=src
    }).catch(e=>{if(active)warn(errorText(e))})
   }
   if(working&&obj(data.permissions).canDispatch)void rpc('getTelegramDispatchStampPage',docId).then(r=>{if(active)stampPage.current=Number(obj(r).page)||0}).catch(()=>{})
   if(working&&obj(data.permissions).canDispatch)void rpc('listActiveUsers').then(users=>{if(active)list(rows(users))}).catch(e=>warn(errorText(e)))
   const key=JSON.stringify([me.userId,docId,d.currentFileId,d.acknowledgementVersion])
   const result=await acquire(key,()=>parse(bytes(content)),()=>{}) as Pdf
   if(!active){release(result,false);return}
   parsed=result;show(result)
  }).catch(e=>{if(active)warn(errorText(e))})
  return()=>{active=false;live.current=false;release(parsed)}
 },[docId,admin,rpc,working])
 useEffect(()=>{
  if(!v||working||!adjacent||!mayWarm602())return
  const timer=window.setTimeout(()=>{if(mayWarm602())void prefetch602(rpc,adjacent,db.revision,me.userId)},650)
  return()=>clearTimeout(timer)
 },[!!v,adjacent?.docId,working,rpc,db.revision,me.userId])
 function ready(next:View){
  view(next)
  if(opened.current)return
  opened.current=true
  console.info('WMK PDF 6.0.2',{waitMs:Math.round(received602.current-started602.current),renderMs:Math.round(performance.now()-received602.current),totalMs:Math.round(performance.now()-started602.current)})
  if(pdf&&me.role==='ธุรการ')recordPages(rpc,doc,pdf.numPages)
  void rpc('markDocumentOpenedFast',docId,expectedFileId).catch(e=>warn(errorText(e)))
  void rpc('recordRecentDocument',docId).catch(()=>{})
 }
 const stamps=useMemo(()=>{
  if(!editing)return []
  const blue=str(db.rules.ink)||'#1254c0'
  if(dispatch)return targets.length?[makeStamp(positions[2],[],blue,true,undefined,targets.length)]:[]
  const lines=[...(clerk||!director&&doc.operationMode!=='รักษาการ'?['เรียน ผู้อำนวยการโรงเรียนวัดแม่กะ']:[]),[...choices,department].filter(Boolean).join(' '),...note.split('\n'),admin&&acting!==me.role?'':'('+me.name+')',acting+(doc.operationMode==='รักษาการ'&&!clerk?' รักษาการแทนผู้อำนวยการ':'')].filter(Boolean)
  const order=makeStamp(positions[1],lines,blue,false,sig)
  return clerk?[makeStamp(positions[0],[str(db.rules.stamp)||'โรงเรียนวัดแม่กะ','เลขรับที่ '+doc.recvNo,'วันที่ '+new Date(doc.createdAt||Date.now()).toLocaleDateString('th-TH',{timeZone:'Asia/Bangkok'})],blue,!!db.rules.border),order]:[order]
 },[positions,editing,targets.length,dispatch,clerk,director,admin,choices,department,note,sig,db.rules])
 const visible=stamps.filter(s=>s.pos.page===n)
 const dirty=()=>!editing||window.confirm('ออกจากการแก้ไขโดยไม่บันทึกหรือไม่')
 function jump(i:number){if(pdf&&i>=1&&i<=pdf.numPages&&i!==n){view(undefined);page(i)}}
 function changePanel(p:string){if(!dirty())return;toggle(false);if(rotation){view(undefined);rotate(0)}tab(panel===p?'':p)}
 async function save(){
  if(!pdf||!editing||!expectedFileId||(!canStamp&&!dispatch))return
  if(dispatch&&!finish&&!targets.length)throw Error('กรุณาเลือกผู้รับ')
  if(canStamp&&!sig&&!admin)throw Error('โหลดลายเซ็นไม่สำเร็จ ตรวจสอบลายเซ็นก่อนบันทึก')
  const {base64,box}=dispatch&&finish?{base64:'',box:null}:await compose(pdf,source,stamps,ink)
  if(!live.current)return
  let result:Obj,extra=''
  if(dispatch){
   const payload:DispatchCommand={telegramImages:finish?[]:await preview601(base64,stampPage.current>0&&stampPage.current<=pdf.numPages?stampPage.current:positions[2].page),docId,expectedFileId,type,priority,userIds:targets.map(p=>str(p.userId)),base64,acknowledgementBox:box}
   result=obj(await rpc('dispatchDocument',payload))
  }else{
   const placements=stamps.map(({pos})=>{
    const receive=pos===positions[0]
    const id=receive?'stamp-clerk-1':clerk?'stamp-clerk-2':director?'stamp-director':'stamp-deputy'
    return {id,page:pos.page,scale:pos.size/(receive?160:194)}
   })
   const payload:StampCommand={docId,expectedFileId,base64,adminEditOnly:admin,stampMeta:{
    role:me.role,actingRole:acting,operationMode:doc.operationMode||'',options:choices,department,
    text:note,handwriting:hasInk,scales:placements.map(({id,scale})=>({id,scale})),placements,pageCount:pdf.numPages
   }}
   result=obj(await rpc('saveStampedDocument',payload))
   if(hasInk&&director&&!admin)try{await rpc('saveDirectorInkLayer',{docId,pages:ink})}catch{extra=' · บันทึก PDF แล้ว แต่แยกเก็บลายมือไม่สำเร็จ'}
  }
  if(result.success!==true)throw Error('ตรวจผลในทะเบียนก่อนดำเนินการอีกครั้ง')
  const tg=obj(result.telegramResult)
  if(tg.counts)extra+=' · ส่งภาพ '+str(obj(tg.counts).photo)+' กลุ่ม · PDF '+str(obj(tg.counts).document)+' กลุ่ม'
  if(tg.failed||tg.skipped||tg.reason)extra+=' · Telegram '+(str(tg.reason)||('ไม่สำเร็จ '+(Number(tg.failed)||0)+' ข้าม '+(Number(tg.skipped)||0)))
  if(obj(result.register521).status==='pending')extra+=' · ทะเบียนคุมรอซิงก์ โปรดตรวจ retryRegister521 โดยไม่จ่ายซ้ำ'
  clear();await saved((finish&&dispatch?'ยุติเรื่องแล้ว':'บันทึกสำเร็จ')+extra,!admin&&!tg.failed&&tg.success!==false)
 }
 function print(){
  const u=URL.createObjectURL(new Blob([bytes(source)],{type:'application/pdf'}))
  const win=window.open(u,'_blank')
  if(!win){URL.revokeObjectURL(u);warn('โปรดอนุญาตหน้าต่างพิมพ์');return}
  win.opener=null;win.addEventListener('load',()=>{try{win.print()}catch{}},{once:true});setTimeout(()=>URL.revokeObjectURL(u),90000)
 }
 const limit=(s:number)=>zoom(Math.max(.6,Math.min(4,s)))
 return <Sheet title={doc.recvNo+' · '+doc.subject} kind="workspace" locked={busy} close={()=>{if(dirty())close()}}>
 {busy&&<div role="status" className="saving602"><progress/> กำลังบันทึก กรุณารอสักครู่…</div>}
 {!busy&&notice&&<div role="status" className="saved602">{notice}</div>}
 <div className="toolbar" inert={busy}>
 {!working&&(permissions.canStamp===true||permissions.canDispatch===true||db.inbox.some(d=>d.docId===docId))&&<button className="primary" onClick={perform}>{permissions.canDispatch?'จ่ายเรื่อง':permissions.canStamp?'ประทับตรา':'ดำเนินการ'}</button>}
 <strong className="mode601">{working?'ทำงาน':'อ่านอย่างเดียว'}</strong>
 <button aria-label="หน้าก่อน" disabled={n<=1} onClick={()=>jump(n-1)}>{icon('prev')}</button>
 <button onClick={()=>changePanel('pages')}>{n} / {pdf?.numPages||'…'}</button>
 <button aria-label="หน้าถัดไป" disabled={!pdf||n>=pdf.numPages} onClick={()=>jump(n+1)}>{icon('next')}</button>
 <button aria-label="ย่อ" onClick={()=>limit(scale-.2)}>{icon('minus')}</button><button onClick={()=>zoom(1)}>{Math.round(scale*100)}%</button><button aria-label="ขยาย" onClick={()=>limit(scale+.2)}>{icon('plus')}</button>
 <button aria-label="หมุน" disabled={editing} onClick={()=>{view(undefined);rotate((rotation+90)%360)}}>{icon('turn')}</button>
 <button disabled={!pdf} onClick={()=>changePanel('info')}>รายละเอียด</button>
 <button aria-label="พิมพ์" disabled={!pdf} onClick={print}>{icon('print')}</button>

 <button disabled={!pdf} onClick={()=>ask(true)}><Spark/> AI</button>
 {working&&db.inbox.some(d=>d.docId===docId)&&<button className="primary" disabled={busy||!pdf||editing} onClick={()=>window.confirm('ลงนามรับทราบหนังสือฉบับนี้')&&run(async()=>{await acknowledge(rpc,docId);clear();await saved('ลงนามแล้ว',false)})}>รับทราบ</button>}
 {(canStamp||dispatch)&&<button className="primary" disabled={!v||busy} onClick={()=>changePanel('edit')}>{editing?'ปิดเครื่องมือ':dispatch?'จ่ายเรื่อง':'ประทับตรา'}</button>}
 {!working&&<><button onClick={()=>move(-1)}>ฉบับก่อน</button><button onClick={()=>move(1)}>ฉบับถัดไป</button></>}
 </div>
 {error&&<p role="alert">{error}</p>}
 <div className="workbody"><div className="scrollpdf" onTouchStart={e=>{const [a,b]=Array.from(e.touches);start.current=[a.clientX,a.clientY,b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0,scale]}} onTouchMove={e=>{const [a,b]=Array.from(e.touches);if(b&&start.current[2]&&!pen)limit(start.current[3]*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/start.current[2])}} onTouchEnd={e=>{const [x,y,d]=start.current,t=e.changedTouches[0];if(!busy&&!working&&!d&&scale<=1&&Math.abs(x-t.clientX)>100&&Math.abs(y-t.clientY)<55)move(x>t.clientX?1:-1)}}>
 {!pdf?<p role="status">{error?'ไม่สามารถเปิดไฟล์ได้':'กำลังโหลด PDF…'}</p>:<div className="paper" style={{width:'min('+scale*100+'%, '+scale*860+'px)'}}>
 <PageView key={n+'-'+rotation} n={n} pdf={pdf} turn={rotation} ready={ready} fail={warn}/>
 {editing&&v&&<Layer v={v} stamps={visible} move={(i,p)=>change(positions.indexOf(visible[i].pos),p)} lines={ink[n]||[]} change={a=>draw({...ink,[n]:a})} pen={pen} color={color} width={width}/>}</div>}
 </div>
 {panel&&pdf&&<section className="tools">
 {panel==='pages'&&<div className="thumbs">{Array.from({length:Math.min(pdf.numPages,7)},(_,i)=>Math.max(1,Math.min(n-3,pdf.numPages-6))+i).map(i=><button key={i} aria-pressed={n===i} onClick={()=>jump(i)}><PageView n={i} mini pdf={pdf} fail={warn}/>{i}</button>)}<label>ไปหน้า<input type="number" min={1} max={pdf.numPages} onChange={e=>jump(+e.target.value)}/></label></div>}
 {panel==='info'&&<Details readOnly={!working} {...{rpc,doc,db,saved,source,expectedFileId}} admin={()=>{force(true);show(undefined);view(undefined);set({});image(undefined);tab('')}}/>}
 {editing&&<fieldset disabled={busy}>
 {dispatch?<><p className="help601">{finish?'เก็บเข้าแฟ้มโดยไม่ส่ง Telegram':type==='บางคน'?'ส่งภาพและ PDF เข้ากลุ่มของครูที่เลือก สมาชิกทั้งกลุ่มจะเห็นไฟล์':type==='ทุกคน'?'ส่งภาพและ PDF ให้ทุกกลุ่มครูที่เปิดใช้งาน':'ส่งภาพและ PDF ไปกลุ่มเดียวกับรองผู้อำนวยการ'}</p><label>การจ่ายเรื่อง<select value={type} onChange={e=>route(e.target.value)}>{['บางคน','ทุกคน','ประชาสัมพันธ์ครู','เวียนคณะครู','ยุติเรื่อง'].map(t=><option key={t}>{t}</option>)}</select></label>
 {!finish&&<label>ความเร่งด่วน<select value={priority} onChange={e=>level(e.target.value)}><option>ปกติ</option><option>ด่วน</option></select></label>}
 {type==='บางคน'&&people.map(p=><label key={str(p.userId)}><input type="checkbox" checked={ids.includes(str(p.userId))} onChange={e=>pick(e.target.checked?[...ids,str(p.userId)]:ids.filter(id=>id!==p.userId))}/>{str(p.name)} · {str(p.role)}</label>)}</>:<>
 <h3>{admin?'แก้ตราโดยไม่เปลี่ยนคิว':acting}</h3>
 {!clerk&&['ทราบ','พิจารณา','เห็นควรมอบ','ดำเนินการตามเสนอ','ยุติเรื่อง'].map(c=><label key={c}><input type="checkbox" checked={choices.includes(c)} onChange={e=>mark(e.target.checked?[...choices,c]:choices.filter(i=>i!==c))}/>{c}</label>)}
 {!clerk&&<label>กลุ่มงาน<select value={department} onChange={e=>dept(e.target.value)}><option value="">ไม่ระบุ</option>{['วิชาการ','บุคคล','งบประมาณ','ทั่วไป'].map(d=><option key={d}>{d}</option>)}</select></label>}
 <label>บันทึกเสนอ / ข้อสั่งการ<textarea rows={4} maxLength={600} value={note} onChange={e=>write(e.target.value)}/></label>
 {director&&!admin&&<><div className="actions"><button aria-pressed={pen} onClick={()=>toggle(!pen)}>{icon('pen')}{pen?'หยุดเขียน':'เขียนบนเอกสาร'}</button><button onClick={()=>draw({...ink,[n]:(ink[n]||[]).slice(0,-1)})}>ย้อนเส้น</button></div>
 <label>สีและขนาดปากกา<input type="color" value={color} onChange={e=>tint(e.target.value)}/><input aria-label="ขนาดเส้น" type="range" min="1" max="10" value={width} onChange={e=>weight(+e.target.value)}/></label>
 <button onClick={()=>run(async()=>{await rpc('saveDirectorInkLayer',{docId,pages:ink});warn('เก็บลายมือแล้ว')})}>เก็บลายมือ</button>
 <button onClick={()=>run(async()=>{const pages=obj(obj(await rpc('getDirectorInkLayer',docId)).pages);if(window.confirm('ใช้ลายมือเดิมแทนเส้นที่กำลังวาด'))draw(pages as Ink)})}>เรียกลายมือเดิม</button></>}
 </>}
 {stamps.map(s=>{const i=positions.indexOf(s.pos);return <label key={i}>{['ตรารับ','บันทึกเสนอ','กล่องทราบ'][i]} · ปรับขนาดกรอบ <output>{Math.round(100*s.pos.size/[160,194,270][i])}%</output> · หน้า {s.pos.page}<input type="range" min="90" max="540" value={s.pos.size} onChange={e=>change(i,{...s.pos,size:+e.target.value})}/>{s.pos.page!==n&&<button onClick={()=>change(i,{...s.pos,page:n})}>ย้ายมาหน้านี้</button>}</label>})}
 {!!stamps.length&&<p>ลากตราบนหน้ากระดาษ หรือใช้ปุ่มลูกศรเพื่อปรับตำแหน่ง</p>}
 <button className="primary wide" disabled={dispatch&&!finish&&!targets.length||!v||canStamp&&!admin&&!sig} onClick={()=>confirm(true)}>{canStamp&&!admin&&!sig?'กำลังรอลายเซ็น…':'ตรวจสอบก่อนบันทึก'}</button></fieldset>}
 </section>}</div>
 {review&&<Sheet title="ตรวจสอบก่อนบันทึก" locked={busy} close={()=>confirm(false)}><div className="pad"><b>{doc.recvNo} · {doc.subject}</b><p>{dispatch?type+' · '+targets.length+' คน · '+priority:admin?'แก้ไขโดยไม่ส่งต่อ':'ประทับตราและส่งต่อ'}</p>
 {targets.map(p=><p key={str(p.userId)}>{str(p.name)}</p>)}{stamps.map((s,i)=><p key={i}>{s.slots?'กล่องทราบ':'ตรา'} หน้า {s.pos.page}</p>)}
 <button className="primary" disabled={busy} onClick={()=>{confirm(false);void run(save)}}>ยืนยันบันทึก</button></div></Sheet>}
 {ai&&pdf&&<Sheet title="WMK AI" kind="assistant520" close={()=>ask(false)}><Assistant close={()=>ask(false)} q={{kind:'document',owner:me.userId,base,known:[],queue:[],role:me.role,title:doc.subject,docId,fileId:expectedFileId,revision:expectedFileId,prepare:async()=>pdf,jump,active:()=>live.current,call:rpc,apply:editing&&canStamp?r=>write(r.draft||''):undefined}}/></Sheet>}
 </Sheet>
}
