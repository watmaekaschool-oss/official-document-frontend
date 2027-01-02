import type {Rpc} from './api'
import {base,obj,str} from './api'
import type {Slot} from './types'
export interface View{width:number;height:number;convertToPdfPoint:(x:number,y:number)=>[number,number]}
export interface Page{
 rotate:number;getViewport:(x:{scale:number;rotation?:number})=>View
 render:(p:{canvas:HTMLCanvasElement;canvasContext:CanvasRenderingContext2D;viewport:View})=>{promise:Promise<void>;cancel:()=>void}
}
export interface Pdf{numPages:number;getPage:(i:number)=>Promise<Page>;destroy:()=>Promise<void>}
type Engine={GlobalWorkerOptions:{workerSrc:string};getDocument:(x:object)=>{promise:Promise<Pdf>;destroy:()=>Promise<void>;onPassword?:()=>void}}
const dir=base+'/assets/pdfjs-5.6.205/'
let requested603=false
export function warmPdf():Promise<Engine>{
 if(!requested603&&navigator.onLine){
  requested603=true
  const link=document.createElement('link')
  link.rel='prefetch';link.href=dir+'pdf.worker.min.mjs';link.as='script';document.head.append(link)
 }
 return import(/* @vite-ignore */dir+'pdf.min.mjs')}
export async function parse(data:Uint8Array){
 const lib:Engine=await warmPdf()
 lib.GlobalWorkerOptions.workerSrc=dir+'pdf.worker.min.mjs'
 const task=lib.getDocument({data,cMapUrl:dir+'cmaps/',cMapPacked:true,standardFontDataUrl:dir+'standard_fonts/',wasmUrl:dir+'wasm/',iccUrl:dir+'iccs/',isEvalSupported:false})
 task.onPassword=()=>void task.destroy().catch(()=>{})
 return task.promise
}
const loaded=new Map<string,Promise<void>>()
export async function library(name:'pdf-lib'|'zip'){
 if(!loaded.has(name))loaded.set(name,new Promise<void>((ok,no)=>{
  const tag=document.createElement('script')
  tag.onload=()=>ok();tag.onerror=()=>{loaded.delete(name);no(Error('โหลดเครื่องมือไม่สำเร็จ'))}
  tag.src=base+'/v590/'+name+'.js';document.head.append(tag)
 }))
 await loaded.get(name)
}
declare const PDFLib:typeof import('pdf-lib')
declare const JSZip:typeof import('jszip')
export async function pdfLib(){await library('pdf-lib');return PDFLib}
export async function zip(){await library('zip');return new JSZip()}
export async function acknowledge(rpc:Rpc,docId:string,cached?:Record<string,unknown>){
 const hint=cached?.modified603&&cached.base64&&cached.fileId?{id:docId,fileId:cached.fileId,modified:cached.modified603,size:cached.size}:undefined
 async function sign(){
  const s=obj(await rpc('getAcknowledgementSigningData',hint||docId))
  if(s.success!==true)throw Error('ตรวจสอบสิทธิ์รับทราบไม่สำเร็จ')
  if(s.alreadyAcknowledged)return
  if(s.legacy){await rpc('acknowledgeLegacyDocument',docId);return}
  const slot=s.slot as Slot
  if(!slot||![slot.x,slot.y,slot.width,slot.height,slot.pageIndex].every(Number.isFinite)||!s.expectedFileId)throw Error('ช่องลายเซ็นไม่สมบูรณ์')
  const content=s.reuse603&&hint?.fileId===s.expectedFileId?str(cached?.base64):str(obj(s.file).base64)
  if(!content)throw Error('กรุณาเปิดไฟล์ฉบับล่าสุดใหม่')
  const lib=await pdfLib(),pdf=await lib.PDFDocument.load(content)
  const sig=str(s.signatureDataUrl)
  if(!/^data:image\/(png|jpe?g);base64,/.test(sig))throw Error('กรุณาตรวจสอบลายเซ็นกับธุรการ')
  const image=await (/image\/png/.test(sig)?pdf.embedPng(sig):pdf.embedJpg(sig))
  const pad=Math.max(1.5,Math.min(slot.width,slot.height)*.06)
  const scale=Math.min((slot.width-2*pad)/image.width,(slot.height-2*pad)/image.height)
  if(scale<=0)throw Error('ขนาดช่องลงนามไม่ถูกต้อง')
  const width=image.width*scale,height=image.height*scale,dx=(slot.width-width)/2,dy=(slot.height-height)/2,a=(slot.angle||0)*Math.PI/180
  pdf.getPage(slot.pageIndex).drawImage(image,{x:slot.x+dx*Math.cos(a)-dy*Math.sin(a),y:slot.y+dx*Math.sin(a)+dy*Math.cos(a),width,height,rotate:lib.radians(a)})
  const result=obj(await rpc('saveAcknowledgedDocument',{docId,base64:await pdf.saveAsBase64(),expectedVersion:s.expectedVersion,expectedFileId:s.expectedFileId}))
  if(result.success!==true)throw Error('กรุณาตรวจสอบผลการลงนามก่อนทำซ้ำ')
 }
 if(navigator.locks)await navigator.locks.request('wmk-ack-'+docId,sign);else await sign()
}

export async function preview601(data:string,page:number){
 let pdf:Pdf|undefined
 try{
  pdf=await parse(Uint8Array.from(atob(data.split(',').pop()!),c=>c.charCodeAt(0)))
  const p=await pdf.getPage(page),v=p.getViewport({scale:1})
  const viewport=p.getViewport({scale:1450/Math.max(v.width,v.height)})
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
  await p.render({canvas,canvasContext:canvas.getContext('2d')!,viewport}).promise
  return [canvas.toDataURL('image/jpeg',.84)]
 }catch{return []}finally{await pdf?.destroy().catch(()=>{})}
}
