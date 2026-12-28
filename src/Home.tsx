import {useState,useEffect,useRef,useCallback} from 'react'
import type {WmkDocument} from './types'
import {icon} from './Desk'

type Entry = WmkDocument & {due49?:string,remindedAt?:string}
type Bucket=[string,string,Entry[]]
export interface HomeData {
 sheets:string,items:Bucket[],teacher:boolean,clerk:boolean,stages:string[],stage:(d:Entry)=>string,
 go:(tab:string,reset:boolean)=>void,filter:(status:string,day?:string)=>void,read:(id:string)=>void
}
const ymd=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'})
const short=new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'})
const months=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']
const labels=['7 วัน','30 วัน','รายเดือน','รายปี']
const num=(n:number)=>n.toLocaleString('th-TH')
const day=(ts:number)=>Number.isFinite(ts)?ymd.format(ts):''
const dateOf=(d:Entry)=>Date.parse(d.createdAt||d.updatedAt||'')
const shift=(s:string,n:number)=>day(Date.parse(s+'T00:00:00Z')+n*86400000)
function grouped(dates:string[],size:number){
 const counts=new Map<string,number>()
 for(const d of dates)if(d){const k=d.slice(0,size);counts.set(k,(counts.get(k)||0)+1)}
 return counts
}
function Count({value}:{value:number}){
 const ref=useRef<HTMLElement>(null)
 useEffect(()=>{
  const node=ref.current
  if(!node||!value||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const start=performance.now()
  let frame=0
  const tick=(time:number)=>{
   const t=Math.min(1,Math.max(0,(time-start)/380))
   node.textContent=num(Math.round(value*(1-(1-t)**3)))
   if(t<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(frame)
 },[value])
 return <b ref={ref}>{num(value)}</b>
}
function Sparkline({docs,today}:{docs:Entry[],today:string}){
 const map=grouped(docs.map(d=>day(dateOf(d))),10)
 const series=Array.from({length:7},(_,i)=>map.get(shift(today,i-6))||0)
 const max=Math.max(1,...series)
 const points=series.map((v,i)=>[i*12+2,28-v/max*24])
 return <svg className="spark591" viewBox="0 0 76 32" aria-hidden="true">
 <title>จำนวนในกลุ่มนี้ตามวันรับ 7 วันล่าสุด</title>
 <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points.map(p=>p.join(',')).join(' ')}/>
 <circle cx="74" cy={points[6][1]} r="2" fill="currentColor"/></svg>
}
function Volume({dates,today,teacher}:{dates:string[],today:string,teacher:boolean}){
 const [mode,setMode]=useState(0)
 const thisYear=today.slice(0,4)
 const years=[...new Set([thisYear,...dates.filter(Boolean).map(d=>d.slice(0,4))])].sort()
 const [selected,pick]=useState(thisYear)
 const year=years.includes(selected)?selected:thisYear
 const scrollEnd=useCallback((el:HTMLDivElement|null)=>{if(el)el.scrollLeft=el.scrollWidth},[])
 const counts=grouped(dates,[10,10,7,4][mode])
 const length=mode?30:7
 const keys=mode===3?years:mode===2?months.map((_,i)=>year+'-'+String(i+1).padStart(2,'0')):Array.from({length},(_,i)=>shift(today,i-length+1))
 const series=keys.map(k=>counts.get(k)||0)
 const peak=Math.max(1,...series)
 const label=(k:string)=>mode===3?String(+k+543):mode===2?months[+k.slice(5)-1]:k.slice(8)+'/'+k.slice(5,7)
 return <div className="box591 volume591">
  <div className="head591"><h2>{teacher?'หนังสือของฉัน':'ปริมาณหนังสือรับ'}</h2>
   <div className="period591" role="group" aria-label="ช่วงเวลา">{labels.map((l,i)=><button key={l} aria-pressed={mode===i} onClick={()=>setMode(i)}>{l}</button>)}</div></div>
  <div className="volumeNote591"><span><b>{num(series.reduce((a,b)=>a+b,0))}</b> ฉบับ</span>
  {mode===2?<select aria-label="ปี พ.ศ." value={year} onChange={e=>pick(e.target.value)}>{years.slice().reverse().map(y=><option value={y} key={y}>พ.ศ. {+y+543}</option>)}</select>:mode===3?'ทุกปีที่มีข้อมูล':short.format(Date.parse(keys[0]))+' – '+short.format(Date.parse(today))}</div>
  <div className="chart591" key={mode+year} ref={scrollEnd} tabIndex={0} aria-label="กราฟจำนวนหนังสือตามวันรับ">
   <div style={{minWidth:keys.length*(mode===3?56:mode===1?32:40)}}>{keys.map((k,i)=>
    <div key={k} className="bar591" title={label(k)+' · '+num(series[i])+' ฉบับ'}>
     <b>{num(series[i])}</b><i style={{height:series[i]?Math.max(4,89*series[i]/peak):2,opacity:series[i]?1:.18}}/><small>{label(k)}</small>
    </div>)}</div>
  </div>
 </div>
}
function Ring({rows,p}:{rows:Entry[],p:HomeData}){
 const counts=p.stages.map(s=>rows.filter(d=>p.stage(d)===s).length)
 const total=rows.length,parts=counts.map(n=>total?n*100/total:0)
 const colors=['#5174dc','#ea941c','#119579']
 return <div className="box591 status591"><h2>สถานะหนังสือ{p.teacher?'ของฉัน':'รับ'}</h2>
 <div className="statusBody591"><div className="donut591">
 <svg viewBox="0 0 120 120" aria-hidden="true">
 <circle cx="60" cy="60" r="50" fill="none" stroke="#8991ac24" strokeWidth="13"/>
 {parts.map((n,i)=>n>0?<circle key={i} cx="60" cy="60" r="50" pathLength="100" fill="none" stroke={colors[i]} strokeWidth="13"
 strokeDasharray={n+' '+(100-n)} strokeDashoffset={-parts.slice(0,i).reduce((a,b)=>a+b,0)} transform="rotate(-90 60 60)"/>:null)}</svg>
 <span><b>{num(total)}</b>ฉบับ</span></div>
 <div className="legend591">{p.stages.map((s,i)=><button key={s} onClick={()=>p.filter(s)}>
 <i style={{background:colors[i]}}/><span>{s}</span><b>{num(counts[i])}</b><small>{+parts[i].toFixed(1)}%</small></button>)}</div></div>
 </div>
}
export function Home({p}:{p:HomeData}){
 const rows=p.items.find(t=>t[0]==='all')?.[2]||[]
 const today=day(Date.now()),dates=rows.map(d=>day(dateOf(d)))
 const recent=rows.slice().sort((a,b)=>((dateOf(b)||0)-(dateOf(a)||0))||b.recvNo.localeCompare(a.recvNo,'th',{numeric:true})).slice(0,5)
 const urgent=rows.filter(d=>d.priority==='ด่วน').length
 const incomplete=p.teacher?(p.items.find(t=>t[0]==='inbox')?.[2]||[]).filter(d=>d.remindedAt).length:rows.filter(d=>Number(d.recipientCount)>0&&Number(d.ackCount)<Number(d.recipientCount)).length
 return <div className="home591">
 <div className="cards591">{p.items.map(([key,label,docs])=>
  <button data-go-tab={key} key={key} onClick={()=>p.go(key,true)} aria-label={label+' '+docs.length+' ฉบับ'}>
  <i>{icon(key)}</i><span>{label}<Count value={docs.length}/></span><Sparkline docs={docs} today={today}/></button>)}</div>
 <div className="plots591"><Volume dates={dates} today={today} teacher={p.teacher}/><Ring p={p} rows={rows}/></div>
 <div className="box591 attention591">
 <button onClick={()=>p.filter('all',today)}>{icon('calendar')}<span>รับเข้าวันนี้<b>{num(dates.filter(d=>d===today).length)} ฉบับ</b></span></button>
 <button onClick={()=>p.filter('urgent')}>{icon('bolt')}<span>หนังสือด่วนทั้งหมด<b>{num(urgent)} ฉบับ</b></span></button>
 <button onClick={()=>p.filter(p.teacher?'notified':'incomplete')}>{icon('waiting')}<span>{p.teacher?'มีการเตือนซ้ำ':'รับทราบยังไม่ครบ'}<b>{num(incomplete)} ฉบับ</b></span></button>
 {p.teacher?<button onClick={()=>p.go('acknowledged',true)}>{icon('acknowledged')}<span>รับทราบแล้ว<b>{num(p.items.find(t=>t[0]==='acknowledged')?.[2].length||0)} ฉบับ</b></span></button>:<button onClick={()=>p.go("paper",true)}>{icon("leaf")}<span>ประหยัดกระดาษ<b>{p.sheets}</b></span></button>}
 </div>
 <div className="box591 shortcuts591"><h2>ทางลัด</h2><div>
 {p.clerk&&<button onClick={()=>p.go("upload",true)}>{icon('plus')}นำเข้าหนังสือ</button>}
 <button onClick={()=>p.go('all',true)}>{icon('all')}{p.teacher?'หนังสือของฉัน':'ทะเบียนหนังสือรับ'}</button>
 {!p.teacher&&<button onClick={()=>p.go("reports",true)}>{icon('chart')}รายงานสารบรรณ</button>}
 <a href="https://wmk-cal2.vercel.app/" target="_blank" rel="noopener noreferrer">{icon('calendar')}ปฏิทินโรงเรียน</a>
 <button onClick={()=>p.go("bulk",true)}>{icon('down')}ดาวน์โหลดเอกสาร</button>
 <a href="https://wmk-portal.vercel.app/" target="_blank" rel="noopener noreferrer">{icon('grid')}WMK Portal ↗</a>
 </div></div>
 <div className="box591 recent591"><div className="head591"><h2>หนังสือเข้าล่าสุด</h2><button onClick={()=>p.go('all',true)}>{p.teacher?'ดูหนังสือของฉัน':'ดูหนังสือทั้งหมด'} →</button></div>
 {recent.length?recent.map(d=><button key={d.docId} className="item591" onClick={()=>p.read(d.docId)}>
  <span><b>{d.recvNo}</b><small>{Number.isFinite(dateOf(d))?short.format(dateOf(d)):'—'}</small></span>
  <span><strong>{d.subject}</strong><small>{d.fromSender||'ไม่ระบุหน่วยงาน'}</small></span>
  <em data-stage={p.stages.indexOf(p.stage(d))}>{p.stage(d)}</em><span>{icon('file')} เปิดอ่าน</span>
 </button>):<p>ยังไม่มีหนังสือในรายการของคุณ</p>}</div>
 </div>
}
