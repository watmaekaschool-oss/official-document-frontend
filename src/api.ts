import {AppsScriptBridge} from './bridge'
import {methods,type Method} from './methods'
import type {Obj,WmkUser,Dashboard,Doc,ProfileMenu,Role} from './types'
interface Runner{
 withSuccessHandler(f:(value:unknown)=>void):Runner
 withFailureHandler(f:(reason:{message:string})=>void):Runner
 apiBridgeDispatch(method:Method,args:unknown[],nonce:string):void
}
declare global{interface Window{APP_BOOTSTRAP?:{base:string;doc?:string;webAppUrl:string};google?:{script:{run:Runner}}}}
const boot=window.APP_BOOTSTRAP
export const base=(boot?.base||new URL('.',location.href).href).replace(/\/$/,'')
export const docLink=boot?.doc||new URLSearchParams(location.search).get('doc')||''
const url=window.WMK_CONFIG?.gasWebAppUrl||''
export const fallback=url+(/^[\w-]{1,120}$/.test(docLink)?'?doc='+encodeURIComponent(docLink):'')
export const native=!!boot
export const isObj=(x:unknown):x is Obj=>!!x&&typeof x==='object'&&!Array.isArray(x)
export const obj=(x:unknown):Obj=>isObj(x)?x:{}
export const str=(x:unknown)=>typeof x==='string'||typeof x==='number'?String(x):''
export const rows=(x:unknown):Obj[]=>Array.isArray(x)?x.filter(isObj):[]
export const strings=(x:unknown):string[]=>Array.isArray(x)?x.filter(v=>typeof v==='string'):[]
export const errorText=(e:unknown)=>e instanceof Error?e.message:'ไม่สามารถดำเนินการได้'
export class ApiError extends Error{constructor(public method:Method,message:string){super(message)}}
const isMethod=(value:string):value is Method=>Object.hasOwn(methods,value)
let bridge:AppsScriptBridge|undefined
const nonce=()=>crypto.randomUUID().replaceAll('-','')
async function invoke(method:Method,args:unknown[]):Promise<unknown>{
 if(!navigator.onLine)throw Error('ออฟไลน์ กรุณาเชื่อมต่อแล้วลองอีกครั้ง')
 if(!native){
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url))throw Error('ตรวจสอบ URL ของ Apps Script')
  bridge??=new AppsScriptBridge({gasWebAppUrl:url,appVersion:'6.1.0',bridgeTimeoutMs:window.WMK_CONFIG?.bridgeTimeoutMs})
  const current=bridge
  try{await current.connect()}catch(e){current.dispose();if(bridge===current)bridge=undefined;throw e}
  return current.call(method,...args)
 }
 const run=window.google?.script.run
 if(!run)throw Error('ไม่พบ Google Apps Script')
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('หมดเวลา โปรดตรวจผลก่อนส่งคำขอซ้ำ')),330000)
  run.withSuccessHandler(v=>{clearTimeout(timer);resolve(v)}).withFailureHandler(e=>{clearTimeout(timer);reject(Error(e.message))}).apiBridgeDispatch(method,args,nonce())
 })
}
window.addEventListener('pagehide',()=>{bridge?.dispose();bridge=undefined})
export type Rpc=<T=unknown>(method:Method,...args:unknown[])=>Promise<T>
const forms=new Set(['uploadNewDocument','saveMergedDocument','uploadAttachment','saveLoginAdmin'])
export function client(token='',alive=()=>true,expired=()=>{}):Rpc{
 const reads=new Map<string,Promise<unknown>>()
 return async <T=unknown>(method:Method,...args:unknown[])=>{
  if(!alive())throw Error('เซสชันเปลี่ยนแล้ว')
  if(!isMethod(method))throw Error('ไม่อนุญาตคำสั่งนี้')
  const input=!token?args:forms.has(method)?[{...obj(args[0]),sessionToken:token}]:[token,...args]
  if(input.length>methods[method].length)throw Error('จำนวนข้อมูลเกินสัญญา API')
  const key=/^(get|list|people49|wmkGet)/.test(method)?method+JSON.stringify(args):''
  let task=key?reads.get(key):undefined
  if(!task){task=invoke(method,input);if(key)reads.set(key,task)}
  try{
   const result=await task
   if(!alive())throw Error('เซสชันเปลี่ยนแล้ว')
   if(isObj(result)&&result.success===false)throw Error(str(result.message)||'คำสั่งไม่สำเร็จ')
   if(result!=null&&!isObj(result)&&!Array.isArray(result)&&typeof result!=='string'&&typeof result!=='boolean'&&typeof result!=='number')throw Error('รูปแบบคำตอบไม่ถูกต้อง')
   return result as T
  }catch(e){
   const msg=errorText(e)
   if(token&&alive()&&/เข้าสู่ระบบใหม่|เซสชันหมดอายุ|เซสชันไม่ถูกต้อง|บัญชีนี้ถูกปิดใช้งาน|session expired/i.test(msg))expired()
   throw new ApiError(method,msg)
  }finally{if(key&&reads.get(key)===task)reads.delete(key)}
 }
}
export const guest=client()
export const role=(s:string):Role=>/ธุรการ|ผู้ดูแลระบบสารบรรณ|superadmin|systemadmin/i.test(s)?'ธุรการ':/^รอง/.test(s)?'รองผู้อำนวยการ':/^ผู้อำนวย|^ผอ/.test(s)?'ผู้อำนวยการ':'ครู'
export function user(x:unknown):WmkUser{
 if(!isObj(x)||!str(x.userId)||!str(x.role)||!str(x.name))throw Error('ข้อมูลบัญชีไม่สมบูรณ์')
 return {...x,userId:str(x.userId),name:str(x.name),role:str(x.role),username:str(x.username)}
}
export function menu(x:unknown):ProfileMenu{
 if(isObj(x)&&Array.isArray(x.profiles)&&!x.profiles.length)throw Error('ไม่พบบัญชีที่เข้าใช้งานได้ กรุณาติดต่อธุรการ')
 if(!isObj(x)||!str(x.listId)||!Array.isArray(x.profiles))throw Error('โหลดรายชื่อไม่ได้')
 return {listId:str(x.listId),profiles:rows(x.profiles).filter(p=>Number.isInteger(p.slot)&&str(p.name)).map(p=>({slot:Number(p.slot),name:str(p.name),role:str(p.role),roleLabel:str(p.roleLabel)||str(p.role),hint:str(p.hint),pinMode:p.pinMode==='set'||p.pinMode==='enter'?p.pinMode:undefined}))}
}
export function dashboard(x:unknown,uid?:string):Dashboard{
 if(!isObj(x)||!Array.isArray(x.allDocs))throw Error('ไม่พบข้อมูลทะเบียน')
 const u=user(x.user)
 if(uid&&u.userId!==uid)throw Error('บัญชีเปลี่ยน กรุณาเข้าสู่ระบบใหม่')
 const all:Doc[]=rows(x.allDocs).filter(d=>str(d.docId)&&str(d.subject)).map((d):Doc=>({...d,docId:str(d.docId),subject:str(d.subject),recvNo:str(d.recvNo),fromSender:str(d.fromSender),status:str(d.status),currentRole:str(d.currentRole)}))
 .filter(d=>role(u.role)!=='ครู'||d.myRecipient?.userId===u.userId)
 const bucket=(n:string)=>{
  const ids=new Set([...strings(obj(x.buckets450)[n]),...rows(x[n]).map(v=>v.docId)])
  return all.filter(d=>ids.has(d.docId))
 }
 return {user:u,all,revision:str(x.revision),rules:obj(x.rules49),action:role(u.role)==='ครู'?[]:bucket('actionDocs'),inbox:bucket('inboxDocs'),acknowledged:bucket('acknowledgedDocs')}
}
export async function fileData(file:File){
 const base64=await new Promise<string>((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]);fr.onerror=()=>no(Error('อ่านไฟล์ไม่สำเร็จ'));fr.readAsDataURL(file)})
 return {name:file.name,mimeType:file.type||'application/octet-stream',base64}
}
export function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function bytes(encoded:string){
 const native=(Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array}).fromBase64
 if(native)return native.call(Uint8Array,encoded)
 const binary=atob(encoded),out=new Uint8Array(binary.length)
 for(let i=0;i<binary.length;i++)out[i]=binary.charCodeAt(i)
 return out
}
const bangkokDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok'})
export const dateKey=(s?:string)=>{const t=s?Date.parse(s):NaN;return Number.isFinite(t)?bangkokDate.format(t):''}
export const stages=['ลงรับแล้ว','กำลังดำเนินการ','เสร็จสิ้นแล้ว']
export const done=(d:Doc)=>d.currentRole==='สิ้นสุด'||d.status.includes('ยุติเรื่อง')||!!d.recipientCount&&Number(d.ackCount)>=d.recipientCount
export const stage=(d:Doc)=>stages[done(d)?2:d.status==='รอธุรการประทับตรา'?0:1]
