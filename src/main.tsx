import {useEffect,useRef,useState,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {Signature} from './Signature'
import {Login} from './Login'
import {DashboardView} from './Dashboard'
import {client,dashboard,guest,native,errorText} from './api'
import {clearAssistant} from './Assistant'
import {resetChecks} from './Studio'
import {clear} from './PdfCache'
import type {Session} from './types'

const hex=(v:ArrayBuffer)=>Array.from(new Uint8Array(v),b=>b.toString(16).padStart(2,'0')).join('')
const hash=async (v:string)=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))
const channelName='wmk-601-'+location.pathname.replace(/index\.html$/,'')+'-'+(window.APP_BOOTSTRAP?.webAppUrl||window.WMK_CONFIG?.gasWebAppUrl)
function store(t:string){try{if(t)sessionStorage.setItem('officialDocToken',t);else sessionStorage.removeItem('officialDocToken')}catch{}}
function App(){
 const [session,set]=useState<Session>(),[notice,say]=useState(''),[starting,start]=useState(false)
 const current=useRef(''), touched=useRef(false),channel=useRef<BroadcastChannel|null>(null)
 const enter=useCallback((s:Session)=>{current.current=s.token;store(s.token);set(s);say('')},[])
 const leave=useCallback((reason='',publish=true)=>{
  const t=current.current
  if(!t)return
  current.current='';store('');set(undefined);say(reason);clear();clearAssistant();resetChecks();touched.current=true
  if(publish){
   void hash(t).then(id=>channel.current?.postMessage({type:'logout',id})).catch(()=>{})
   void guest('logout',t).catch(()=>say('ออกจากระบบบนเครื่องแล้ว โปรดตรวจอุปกรณ์ที่เชื่อมต่อเมื่อออนไลน์'))
  }
 },[])
 useEffect(()=>{
  let alive=true,request='',saved='',timer=0
  try{saved=sessionStorage.getItem('officialDocToken')||''}catch{}
  async function restore(token:string){
   if(!alive||touched.current||!token||current.current)return
   start(true)
   try{
    const seed=await client(token)('getDashboardDocuments','','wmk450','wmk49')
    if(alive&&!current.current&&!touched.current)enter({token,user:dashboard(seed).user,seed})
   }catch(e){if(alive){store('');say(errorText(e))}}finally{if(alive)start(false)}
  }
  if(saved)void restore(saved)
  const touch=()=>{if(!saved&&request)touched.current=true}
  window.addEventListener('pointerdown',touch,{once:true})
  window.addEventListener('keydown',touch,{once:true})
  try{
   const c=new BroadcastChannel(channelName);channel.current=c
   const verifier=hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
   c.onmessage=async({data:d})=>{
    const t=current.current
    try{
     if(t&&d?.type==='logout'&&d.id===await hash(t)&&t===current.current)leave('',false)
     if(t&&d?.type==='request'&&/^[a-f0-9]{64}$/.test(d.id)){
      const ticket=await guest('shareSession410',t,d.id)
      if(ticket&&alive&&t===current.current)c.postMessage({type:'response',id:d.id,ticket})
     }
     if(!t&&!touched.current&&request&&d?.type==='response'&&d.id===request){
      request='';await restore(await guest<string>('redeemSession410',d.ticket,verifier))
     }
    }catch{}
   }
   if(!saved)void hash(verifier).then(id=>{if(alive){request=id;c.postMessage({type:'request',id});timer=window.setTimeout(()=>{request=''},30000)}}).catch(()=>{})
  }catch{}
  return()=>{alive=false;clearTimeout(timer);channel.current?.close();channel.current=null;window.removeEventListener('pointerdown',touch);window.removeEventListener('keydown',touch)}
 },[enter,leave])
 if(starting)return <p role="status" className="loading">กำลังตรวจสอบบัญชี…</p>
 if(session&&session.user.signatureConfigured===false)return <Signature session={session} leave={()=>leave()} done={()=>set({...session,user:{...session.user,signatureConfigured:true},seed:undefined})}/>
 return session?<DashboardView key={session.user.userId} session={session} leave={leave}/>:<Login enter={enter} notice={notice}/>
}
if(!native&&'serviceWorker'in navigator)void navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
createRoot(document.getElementById('wmk-boot')!).render(<App/>)
