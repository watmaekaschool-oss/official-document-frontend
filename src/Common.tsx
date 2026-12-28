import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {errorText} from './api'
import {icon} from './Desk'
export function Sheet({title,children,close,kind='',locked=false}:{title:string;children:ReactNode;close:()=>void;kind?:string;locked?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return()=>el.close()},[])
 return createPortal(<dialog className={'sheet '+kind} ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();if(!locked)close()}}>
 {!['care590','assistant520'].includes(kind)&&<header className="sheetTitle"><h2>{title}</h2><button aria-label="ปิด" disabled={locked} onClick={close}>{icon('close')}</button></header>}{children}</dialog>,document.body)
}
export function useTask(){
 const running=useRef(false),[busy,set]=useState(false),[error,warn]=useState('')
 async function run(fn:()=>Promise<void>){
  if(running.current)return
  running.current=true;set(true);warn('')
  try{await fn()}catch(e){warn(errorText(e))}finally{running.current=false;set(false)}
 }
 return {busy,error,warn,run}
}
export function Clock(){
 const [date,set]=useState(new Date())
 useEffect(()=>{const t=setInterval(()=>set(new Date()),30000);return()=>clearInterval(t)},[])
 return <time>{date.toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'})} น.</time>
}
export function Mark(){return <svg aria-hidden="true" width="46" height="46" viewBox="0 0 48 48"><rect width="48" height="48" rx="14" fill="#ae123e"/><path d="M10 12l7 24 7-18 7 18 7-24" fill="none" stroke="white" strokeWidth="4.5" strokeLinejoin="round"/><circle cx="24" cy="10" r="2.5" fill="#ffca77"/></svg>}
