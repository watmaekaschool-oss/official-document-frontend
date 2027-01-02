import {useEffect,useRef,useState} from 'react'
import {obj,rows,str,type Rpc} from './api'
import type {Obj} from './types'

// Apply a delta only against its exact, authorized snapshot. Removed IDs vanish.
export function merge610(base:Obj|undefined,next:Obj):Obj|undefined{
 if(!next.delta49)return next
 const d=obj(next.delta49)
 if(!base||!base.revision||base.revision!==d.from||!Array.isArray(d.order)||
  !Array.isArray(next.allDocs)||!Array.isArray(base.allDocs)||
  obj(base.user).userId!==obj(next.user).userId||obj(base.user).role!==obj(next.user).role)return
 const records=new Map(rows(base.allDocs).map(v=>[str(v.docId),v]))
 const ids=new Set(d.order)
 if(ids.size!==d.order.length)return
 for(const v of rows(next.allDocs)){
  if(!ids.has(v.docId))return
  records.set(str(v.docId),v)
 }
 if(!d.order.every(id=>typeof id==='string'&&id&&records.has(id)))return
 return {...next,delta49:undefined,allDocs:d.order.map(id=>records.get(id))}
}
type Mode='connecting'|'live'|'poll'|'offline'
type Args={rpc:Rpc;enabled:boolean;revision?:string;loading:boolean;load:(seed?:unknown,known?:string)=>Promise<unknown>}
export function useSync610({rpc,enabled,revision,loading,load}:Args){
 const now=useRef({revision,loading,load})
 now.current={revision,loading,load}
 const [mode,set]=useState<Mode>('poll')
 const [visible,show]=useState(!document.hidden&&navigator.onLine)
 useEffect(()=>{
  const seen=()=>show(!document.hidden&&navigator.onLine)
  const hide=()=>show(false)
  window.addEventListener('pagehide',hide);window.addEventListener('pageshow',seen)
  document.addEventListener('visibilitychange',seen)
  window.addEventListener('offline',seen);window.addEventListener('online',seen)
  return ()=>{document.removeEventListener('visibilitychange',seen);window.removeEventListener('offline',seen)
    window.removeEventListener('online',seen);window.removeEventListener('pageshow',seen);window.removeEventListener('pagehide',hide)}
 },[])
 const active=!!revision&&visible
 const resumed=useRef(false)
 useEffect(()=>{
  if(!active){set(navigator.onLine?'poll':'offline');return}
  let end=false,live=false,reading=false,pending=false,delay=9000,attempts=0
  let poll=0,burst=0,retry=0,epoch=0,misses=0,stop:(()=>void)|undefined
  const schedule=()=>{
   clearTimeout(poll)
   if(!end)poll=window.setTimeout(tick,(live?60000:delay)+Math.random()*1200)
  }
  async function tick(){
   if(end||document.hidden||!navigator.onLine)return
   if(reading||now.current.loading){pending=true;if(!reading)wake(700);return}
   const {load,revision}=now.current
   if(!revision)return
   reading=true;pending=false
   try{
    const fresh=await load(undefined,revision)
    if(fresh===undefined){
     if(++misses<4)wake(1800*misses)
    }else misses=0
    delay=fresh?9000:Math.min(45000,delay+9000)
   }finally{
    reading=false
    if(!end){schedule();if(pending)wake(240)}
   }
  }
  function wake(ms=140){
   if(end||burst)return
   burst=window.setTimeout(()=>{burst=0;void tick()},ms+Math.random()*700)
  }
  function state(ok:boolean){
   if(end)return
   if(ok)attempts=0
   if(live!==ok){live=ok;schedule();if(!ok)wake(400)}
   set(ok?'live':'poll')
  }
  function restart(ms:number){
   if(end)return
   epoch++;stop?.();stop=undefined;clearTimeout(retry)
   state(false)
   retry=window.setTimeout(start,ms)
  }
  async function start(){
   if(end||!enabled)return
   const id=++epoch
   const current=()=>!end&&id===epoch
   const fail=()=>{if(current())restart(Math.min(120000,5000*2**Math.min(attempts++,5))+Math.random()*1000)}
   try{
    const [grant,m]=await Promise.all([rpc('getRealtime610').then(obj),import('./Realtime')])
    if(!current())return
    if(!grant.enabled){restart(120000);wake(300);return}
    retry=window.setTimeout(()=>restart(0),35*60000)
    stop=m.connect(grant,v=>{if(current()&&v!==now.current.revision)wake()},ok=>{if(current())state(ok)},fail)
   }catch{fail()}
  }
  let channel:BroadcastChannel|undefined
  try{
   channel=new BroadcastChannel('wmk603-revision-'+location.pathname)
   channel.onmessage=e=>{if(e.data==='refresh')wake()}
  }catch{}
  schedule()
  if(resumed.current)wake()
  resumed.current=true
  if(enabled){set('connecting');void start()}else state(false)
  return ()=>{end=true;epoch++;clearTimeout(poll);clearTimeout(burst);clearTimeout(retry);channel?.close();stop?.()}
 },[rpc,active,enabled])
 return mode
}
