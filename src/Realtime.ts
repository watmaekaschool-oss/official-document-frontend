// Load Firebase only after the backend has enabled a private reader.
import {initializeApp,deleteApp} from 'firebase/app'
import {initializeAuth,inMemoryPersistence,signInWithCustomToken,signOut} from 'firebase/auth'
import {getDatabase,goOffline,onValue,ref} from 'firebase/database'
import type {Obj} from './types'
let instance=0
export function connect(grant:Obj,pulse:(revision:string)=>void,status:(ok:boolean)=>void,retry:()=>void){
 const {apiKey,projectId,databaseURL,token}=grant
 if(typeof apiKey!=='string'||typeof projectId!=='string'||typeof token!=='string'||typeof databaseURL!=='string'||
    !/^https:\/\/[a-z0-9-]+\.(?:firebaseio\.com|(?:asia-southeast1|europe-west1)\.firebasedatabase\.app)$/.test(databaseURL))throw Error('Realtime config')
 const app=initializeApp({apiKey,projectId,databaseURL},'wmk610-'+ ++instance)
 const auth=initializeAuth(app,{persistence:inMemoryPersistence})
 let closed=false,connected=false,ready=false
 const off:Array<()=>void>=[]
 const timeout=window.setTimeout(()=>{if(!closed&&!(connected&&ready))retry()},20000)
 const report=()=>{
  if(closed)return
  if(connected&&ready)clearTimeout(timeout)
  status(connected&&ready)
 }
 const failed=()=>{if(!closed)retry()}
 void signInWithCustomToken(auth,token).then(()=>{
  if(closed)return
  const db=getDatabase(app)
  off.push(()=>goOffline(db))
  off.push(onValue(ref(db,'.info/connected'),s=>{connected=s.val()===true;report()},failed))
  off.push(onValue(ref(db,'wmk610/revision'),s=>{
   if(closed)return
   const v=s.val()
   if(typeof v!=='string'||!(/^[a-f0-9-]{36}$/).test(v)){failed();return}
   ready=true;report();pulse(v)
  },failed))
 }).catch(failed)
 return ()=>{
  if(closed)return
  closed=true;clearTimeout(timeout)
  off.reverse().forEach(stop=>stop())
  void signOut(auth).catch(()=>{}).then(()=>deleteApp(app)).catch(()=>{})
 }
}
