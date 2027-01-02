// Lease at most one idle PDF.js document. Never share an active rendering task.
interface Parsed {numPages:number,destroy:()=>Promise<void>}
interface Lease {key:string,pdf:Parsed,expires:number}
let idle:Lease|undefined,alarm:number|undefined,epoch=0
const keys=new WeakMap<Parsed,{epoch:number,key:string}>()
function drop(){
 if(alarm)window.clearTimeout(alarm)
 const old=idle;idle=undefined
 if(old)void old.pdf.destroy().catch(()=>{})
}
export function clear(){epoch++;drop();recent.clear();inflight610.clear();warmed610='';warmAt610=0}
export async function acquire(key:string,parse:()=>Promise<Parsed>,used:()=>void){
 if(idle?.key===key&&idle.expires>Date.now()){
  const pdf=idle.pdf;idle=undefined;window.clearTimeout(alarm);used();return pdf
 }
 drop()
 const before=epoch,pdf=await parse()
 keys.set(pdf,{key,epoch:before})
 return pdf
}
export function release(pdf?:Parsed,canKeep=true){
 if(!pdf||idle?.pdf===pdf)return
 const meta=keys.get(pdf)
 if(!meta||!canKeep||meta.epoch!==epoch||pdf.numPages>60){
   void pdf.destroy().catch(()=>{});return
 }
 drop();idle={pdf,key:meta.key,expires:Date.now()+90000}
 alarm=window.setTimeout(drop,90000)
}

// In-memory only. Never retain signature bytes or a failed request.
import type {Rpc} from './api'
import {obj,str} from './api'
import type {Doc,Obj} from './types'
let warming=false
// Suppress background repeats on unrelated register changes. Foreground reads
// still require the exact user, revision and document version.
let warmed610='',warmAt610=0
const inflight610=new Map<string,Promise<unknown>>()
const recent=new Map<string,{value:Obj;size:number;expires:number}>()
export async function response(rpc:Rpc,d:Doc,revision:string,owner:string,admin:boolean,_working:boolean){
 const key=JSON.stringify([owner,revision,d.docId,d.currentFileId,d.updatedAt,d.acknowledgementVersion,admin])
 const hit=recent.get(key)
 if(hit&&hit.expires>Date.now()&&navigator.onLine){
  recent.delete(key);recent.set(key,hit);return hit.value
 }
 recent.delete(key)
 const generation=epoch
 let request=inflight610.get(key)
 if(!request){
  request=rpc('getDocumentFileFast',d.docId,false,d.row492||0,admin)
  inflight610.set(key,request)
 }
 let value:Obj
 try{value=obj(await request)}finally{if(inflight610.get(key)===request)inflight610.delete(key)}
 const doc=obj(value.document),size=str(obj(value.file).base64).length
 if(doc.docId!==d.docId||d.currentFileId&&doc.currentFileId!==d.currentFileId)throw Error('ไฟล์เปลี่ยนแล้ว โปรดรีเฟรชทะเบียนก่อนเปิดอีกครั้ง')
 if(generation===epoch&&d.currentFileId&&revision&&size>0&&size<7500000&&!value.signatureDataUrl){
  const item={value,size,expires:Date.now()+45000}
  recent.set(key,item)
  while(recent.size>3||Array.from(recent.values()).reduce((total,entry)=>total+entry.size,0)>12000000){
   recent.delete(recent.keys().next().value!)
  }
  expire602(key,item.expires)
 }
 return value
}
export function mayWarm602(){
 const c=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection
 return !document.hidden&&navigator.onLine&&!c?.saveData&&!/2g/.test(c?.effectiveType||'')
}
function expire602(key:string,expires:number){
 window.setTimeout(()=>{if(recent.get(key)?.expires===expires)recent.delete(key)},45000)
}

export async function prefetch602(rpc:Rpc,d:Doc,revision:string,owner:string){
 if(warming||!mayWarm602()||!revision||!d.currentFileId)return
 const fingerprint=JSON.stringify([owner,d.docId,d.currentFileId,d.updatedAt,d.acknowledgementVersion])
 if(fingerprint===warmed610&&Date.now()-warmAt610<45000)return
 const generation=epoch
 warming=true
 try{
  await response(rpc,d,revision,owner,false,false)
  if(generation===epoch){warmed610=fingerprint;warmAt610=Date.now()}
 }catch{/* foreground open shows errors */}finally{warming=false}
}
