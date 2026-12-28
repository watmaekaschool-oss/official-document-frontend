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
export function clear(){epoch++;drop();last=undefined;clearTimeout(cleanup);counted.clear()}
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

// One short-lived response per session, invalidated by document and dashboard revisions.
import type {Rpc} from './api'
import {obj,str} from './api'
import type {Doc,Obj} from './types'
let last:{key:string;value:Obj;expiry:number}|undefined
let cleanup:number|undefined
const counted=new Set<string>()
export function recordPages(rpc:Rpc,d:Doc,n:number){
 const key=JSON.stringify([d.docId,d.currentFileId,n])
 if(counted.has(key))return
 counted.add(key)
 void rpc('wmkRecordPdfPageCount',d.docId,n).catch(()=>counted.delete(key))
}
export async function response(rpc:Rpc,d:Doc,revision:string,owner:string,admin:boolean,working:boolean){
 const key=JSON.stringify([owner,revision,d.docId,d.currentFileId,d.updatedAt,d.acknowledgementVersion,admin,working])
 if(last?.key===key&&last.expiry>Date.now()&&navigator.onLine)return last.value
 const generation=epoch
 const value=obj(await rpc('getDocumentFileFast',d.docId,working,d.row492||0,admin))
 if(d.currentFileId&&obj(value.document).currentFileId!==d.currentFileId)throw Error('ไฟล์เปลี่ยนแล้ว โปรดรีเฟรชทะเบียนก่อนเปิดอีกครั้ง')
 if(generation===epoch&&d.currentFileId&&revision&&str(obj(value.file).base64).length<7500000&&value.file&&!value.signatureUnavailable){
  last={key,value,expiry:Date.now()+45000}
  clearTimeout(cleanup);cleanup=window.setTimeout(()=>{last=undefined},45000)
 }
 return value
}
