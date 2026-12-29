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
export function clear(){epoch++;drop();recent.clear();counted.clear()}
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
const recent=new Map<string,{value:Obj;size:number;expires:number}>()
const counted=new Set<string>()
export function recordPages(rpc:Rpc,d:Doc,n:number){
 const key=JSON.stringify([d.docId,d.currentFileId,n])
 if(counted.has(key))return
 counted.add(key)
 void rpc('wmkRecordPdfPageCount',d.docId,n).catch(()=>counted.delete(key))
}
export async function response(rpc:Rpc,d:Doc,revision:string,owner:string,admin:boolean,_working:boolean){
 const key=JSON.stringify([owner,revision,d.docId,d.currentFileId,d.updatedAt,d.acknowledgementVersion,admin])
 const hit=recent.get(key)
 if(hit&&hit.expires>Date.now()&&navigator.onLine){
  recent.delete(key);recent.set(key,hit);return hit.value
 }
 recent.delete(key)
 const generation=epoch
 const value=obj(await rpc('getDocumentFileFast',d.docId,false,d.row492||0,admin))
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
 warming=true
 try{await response(rpc,d,revision,owner,false,false)}catch{/* foreground open shows errors */}finally{warming=false}
}
