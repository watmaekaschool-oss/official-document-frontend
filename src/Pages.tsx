import {useEffect,useRef} from 'react'
import type {Pdf,View} from './pdf'
import {bounds,drawInk,type Stroke,type Stamp,type Box} from './Stamp'
export function PageView({pdf,n,turn=0,ready,mini=false,fail}:{pdf:Pdf;n:number;turn?:number;ready?:(v:View)=>void;mini?:boolean;fail:(s:string)=>void}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  let live=true,cancel=()=>{}
  const canvas=ref.current!
  void pdf.getPage(n).then(async p=>{
   if(!live)return
   const rotation=(p.rotate+turn)%360,v=p.getViewport({scale:1,rotation})
   const scale=mini?90/v.width:Math.min(2.5,Math.max(1.25,Math.min(window.innerWidth,860)*window.devicePixelRatio/v.width),Math.sqrt(6500000/(v.width*v.height)))
   const viewport=p.getViewport({scale,rotation})
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
   const task=p.render({canvas,canvasContext:canvas.getContext('2d')!,viewport})
   cancel=()=>task.cancel();await task.promise
   if(live)ready?.(v)
  }).catch(()=>{if(live)fail('แสดงหน้า '+n+' ไม่สำเร็จ')})
  return()=>{live=false;cancel();canvas.width=canvas.height=0}
 },[pdf,n,turn,mini])
 return <canvas ref={ref} aria-label={'หน้า '+n}/>
}
export function Layer({v,stamps,move,lines,change,pen,color,width}:{v:View;stamps:Stamp[];move:(i:number,p:Box)=>void;lines:Stroke[];change:(l:Stroke[])=>void;pen:boolean;color:string;width:number}){
 const ref=useRef<HTMLCanvasElement>(null),drag=useRef<{i:number;x:number;y:number}|undefined>(undefined),drawing=useRef<Stroke|undefined>(undefined)
 useEffect(()=>{const c=ref.current!;c.width=1600;c.height=Math.min(4800,1600*v.height/v.width);drawInk(c,lines)},[lines,v])
 const point=(e:React.PointerEvent):[number,number]=>{const r=ref.current!.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
 const frame=useRef<number|undefined>(undefined)
 function cancelFrame(){if(frame.current!==undefined)cancelAnimationFrame(frame.current);frame.current=undefined}
 useEffect(()=>()=>{cancelFrame();drawing.current=undefined},[v,lines])
 function finish(){cancelFrame();if(drawing.current)change([...lines,drawing.current]);drawing.current=undefined}
 return <><canvas className="ink" ref={ref} style={{pointerEvents:pen?'auto':'none'}} onPointerDown={e=>{
  if(!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);drawing.current={pts:[point(e)],w:width,color}
 }} onPointerMove={e=>{if(e.isPrimary&&drawing.current){drawing.current.pts.push(point(e))
   if(frame.current===undefined)frame.current=requestAnimationFrame(()=>{
    frame.current=undefined
    if(ref.current&&drawing.current)drawInk(ref.current,[...lines,drawing.current])
   })}}} onPointerUp={finish} onPointerCancel={finish}/>
 {stamps.map((s,i)=>{
 const {x,y,w}=bounds(s,v)
 return <canvas key={i} className="stamp" tabIndex={0} aria-label="ย้ายตราด้วยปุ่มลูกศร" ref={el=>{if(el){el.width=s.canvas.width;el.height=s.canvas.height;el.getContext('2d')!.drawImage(s.canvas,0,0)}}}
 style={{pointerEvents:pen?'none':'auto',left:x/v.width*100+'%',top:y/v.height*100+'%',width:w/v.width*100+'%'}}
 onKeyDown={e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();move(i,{...s.pos,x:x/v.width+(e.key==='ArrowLeft'?-.01:e.key==='ArrowRight'?.01:0),y:y/v.height+(e.key==='ArrowUp'?-.01:e.key==='ArrowDown'?.01:0)})}}
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const [a,b]=point(e);drag.current={i,x:a-x/v.width,y:b-y/v.height}}}
 onPointerMove={e=>{const d=drag.current;if(!d||d.i!==i)return;const [a,b]=point(e);move(i,{...s.pos,x:a-d.x,y:b-d.y})}}
 onLostPointerCapture={()=>drag.current=undefined}/>
 })}</>
}
