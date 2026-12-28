import type {View,Pdf} from './pdf'
import {pdfLib} from './pdf'
import type {DispatchCommand} from './types'
export type Stroke={pts:[number,number][];color:string;w:number}
export type Ink=Record<number,Stroke[]>
export type Box={x:number;y:number;page:number;size:number}
export type Stamp={pos:Box;canvas:HTMLCanvasElement;slots:number;columns:number}
export function rect(v:View,x:number,y:number,w:number,h:number){
 const [a,b]=v.convertToPdfPoint(x,y+h),[c,d]=v.convertToPdfPoint(x+w,y+h),[e,f]=v.convertToPdfPoint(x,y)
 const round=(n:number)=>Math.round(n*1000)/1000
 return {x:round(a),y:round(b),width:round(Math.hypot(c-a,d-b)),height:round(Math.hypot(e-a,f-b)),angle:Math.round(Math.atan2(d-b,c-a)*180/Math.PI)}
}
export function drawInk(c:HTMLCanvasElement,lines:Stroke[]){
 const ctx=c.getContext('2d')!
 ctx.clearRect(0,0,c.width,c.height)
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const s of lines){
  ctx.strokeStyle=s.color;ctx.lineWidth=s.w*c.width/800;ctx.beginPath()
  for(const [x,y] of s.pts)ctx.lineTo(x*c.width,y*c.height)
  if(s.pts.length===1)ctx.lineTo(s.pts[0][0]*c.width+.1,s.pts[0][1]*c.height)
  ctx.stroke()
 }
}
export function makeStamp(pos:Box,lines:string[],color:string,border:boolean,image?:HTMLImageElement,slots=0){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 const columns=Math.max(1,Math.ceil(Math.sqrt(slots*.52)))
 const width=slots?columns*92:235
 const split:string[]=[]
 ctx.font='600 12px Sarabun'
 for(const line of lines){
  let part=''
  for(const char of line){if(ctx.measureText(part+char).width>width-18){split.push(part);part=''}part+=char}
  split.push(part)
 }
 const height=slots?24+Math.ceil(slots/columns)*38:14+split.length*18+(image?39:0)
 canvas.width=width*3;canvas.height=height*3;ctx.scale(3,3)
 ctx.fillStyle=color;ctx.strokeStyle=color;ctx.font='600 12px Sarabun';ctx.textAlign='center'
 if(border||slots)ctx.strokeRect(.6,.6,width-1.2,height-1.2)
 if(slots){
  ctx.fillText('ทราบ',width/2,17)
  for(let i=0;i<slots;i++)ctx.strokeRect(i%columns*92,24+Math.floor(i/columns)*38,92,38)
 }else{
  split.forEach((s,i)=>ctx.fillText(s,width/2,20+i*18+(image&&i>=split.length-2?39:0)))
  if(image){const k=Math.min(138/image.width,37/image.height);ctx.drawImage(image,(width-k*image.width)/2,6+(split.length-2)*18,k*image.width,k*image.height)}
 }
 return {pos,canvas,columns,slots}
}
export function bounds(s:Stamp,v:View){
 const w=Math.min(v.width,s.pos.size,v.height*s.canvas.width/s.canvas.height),h=w*s.canvas.height/s.canvas.width
 return {x:Math.max(0,Math.min(v.width-w,v.width*s.pos.x)),y:Math.max(0,Math.min(v.height-h,v.height*s.pos.y)),w,h}
}
export async function compose(pdf:Pdf,source:string,stamps:Stamp[],ink:Ink){
 const lib=await pdfLib(),out=await lib.PDFDocument.load(source)
 let box:DispatchCommand['acknowledgementBox']=null
 for(const s of stamps){
  const pageIndex=s.pos.page-1,v=(await pdf.getPage(pageIndex+1)).getViewport({scale:1})
  const {x,y,w,h}=bounds(s,v),r=rect(v,x,y,w,h)
  const image=await out.embedPng(s.canvas.toDataURL())
  out.getPage(pageIndex).drawImage(image,{...r,rotate:lib.degrees(r.angle)})
  if(s.slots){
   const k=w/(s.columns*92)
   const slots=Array.from({length:s.slots},(_,i)=>({slot:i+1,pageIndex,...rect(v,x+i%s.columns*92*k,y+(24+Math.floor(i/s.columns)*38)*k,92*k,38*k)}))
   if(slots.some(t=>t.width<25||t.height<12))throw Error('เพิ่มขนาดกล่องทราบเพื่อให้ลงนามได้')
   box={pageIndex,capacity:s.slots,slots,box:r}
  }
 }
 for(const [p,lines] of Object.entries(ink)){
  if(!lines.length)continue
  const v=(await pdf.getPage(+p)).getViewport({scale:1}),c=document.createElement('canvas')
  const k=Math.min(3,Math.sqrt(8000000/(v.width*v.height)));c.width=v.width*k;c.height=v.height*k
  drawInk(c,lines);const r=rect(v,0,0,v.width,v.height)
  out.getPage(+p-1).drawImage(await out.embedPng(c.toDataURL()),{...r,rotate:lib.degrees(r.angle)})
  c.width=c.height=0
 }
 return {base64:await out.saveAsBase64(),box}
}
