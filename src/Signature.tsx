import {useRef,useState,type PointerEvent} from 'react'
import {client,errorText} from './api'
import type {Session} from './types'

type Point=[number,number]
export function Signature({session,done,leave}:{session:Session;done:()=>void;leave:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null),lines=useRef<Point[][]>([]),active=useRef(-1)
 const [busy,set]=useState(false),[error,warn]=useState('')
 function paint(){
  const c=ref.current!,ctx=c.getContext('2d')!
  ctx.clearRect(0,0,c.width,c.height)
  ctx.lineWidth=5;ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#122d77'
  for(const line of lines.current){
   ctx.beginPath()
   line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
   ctx.stroke()
  }
 }
 function draw(e:PointerEvent<HTMLCanvasElement>){
  if(active.current!==e.pointerId||busy)return
  const r=e.currentTarget.getBoundingClientRect()
  lines.current.at(-1)!.push([Math.min(896,Math.max(4,(e.clientX-r.left)*900/r.width)),Math.min(296,Math.max(4,(e.clientY-r.top)*300/r.height))])
  paint()
 }
 async function save(){
  const pts=lines.current.filter(l=>l.length>1).flat()
  if(pts.length<8)return warn('กรุณาวาดลายเซ็นให้ครบก่อนบันทึก')
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const x=Math.min(...xs)-4,y=Math.min(...ys)-4,w=Math.max(...xs)-x+4,h=Math.max(...ys)-y+4
  if(w<40||h<18)return warn('กรุณาวาดลายเซ็นให้ใหญ่ขึ้น')
  const c=document.createElement('canvas'),k=Math.min(860/w,272/h)
  c.width=900;c.height=300
  c.getContext('2d')!.drawImage(ref.current!,x,y,w,h,(900-w*k)/2,(300-h*k)/2,w*k,h*k)
  set(true)
  try{await client(session.token)('enrollSignature601',c.toDataURL());done()}catch(e){warn(errorText(e));set(false)}
 }
 return <main className="sign601"><section className="panel">
 <small>โรงเรียนวัดแม่กะ · ยืนยันลายเซ็น</small><h1>{session.user.name}</h1>
 <p>วาดลายเซ็นในกรอบด้วยนิ้ว ปากกา หรือเมาส์ ระบบจะจัดให้อยู่กึ่งกลางช่องลงนามโดยอัตโนมัติ</p>
 <canvas aria-label="วาดลายเซ็น" height={300} width={900} ref={ref}
 onPointerDown={e=>{if(!e.isPrimary||busy)return;warn('');active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);lines.current.push([]);draw(e)}}
 onPointerMove={draw} onLostPointerCapture={()=>active.current=-1}/>
 <p>ตรวจชื่อและลายเซ็นก่อนบันทึก หากต้องแก้ภายหลัง กรุณาติดต่อธุรการ</p>
 {error&&<p role="alert">{error}</p>}
 <fieldset className="actions" disabled={busy}><button onClick={()=>{lines.current.pop();paint()}}>ย้อนเส้น</button><button onClick={()=>{lines.current=[];paint()}}>วาดใหม่</button>
 <button className="primary" onClick={save}>{busy?'กำลังบันทึก…':'บันทึกลายเซ็น'}</button><button onClick={leave}>ออกจากระบบ</button></fieldset>
 </section></main>
}
