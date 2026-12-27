import {lazy,Suspense,useEffect,useState} from 'react';
import AppShell from './components/AppShell';
import LoginPage from './pages/LoginPage';
import {getSession,getSessionToken,setSessionToken,rpc,getDocuments} from './services/api';
import {bridge} from './services/api';
import type {WmkUser,WmkDocument,LoginResult} from './types';
const DashboardPage=lazy(()=>import('./pages/DashboardPage'));
const DocumentsPage=lazy(()=>import('./pages/DocumentsPage'));
const DocumentViewerPage=lazy(()=>import('./pages/DocumentViewerPage'));
const SettingsPage=lazy(()=>import('./pages/SettingsPage'));
const TeacherTelegramPage=lazy(()=>import('./pages/TeacherTelegramPage'));
const AnnouncementsPage=lazy(()=>import('./pages/AnnouncementsPage'));
export default function App(){
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[token,setToken]=useState(''),[user,setUser]=useState<WmkUser|null>(null),[page,setPage]=useState('dashboard'),[doc,setDoc]=useState<WmkDocument|null>(null);
 useEffect(()=>{let alive=true;(async()=>{try{await bridge.connect();if(!alive)return;const saved=getSessionToken();if(saved){try{const s=await getSession(saved);if(alive&&s.user){setToken(saved);setUser(s.user);}}catch{setSessionToken('')}}}catch(e){if(alive)setError((e as Error).message)}finally{if(alive)setReady(true)}})();return()=>{alive=false}},[]);
 useEffect(()=>{if(user&&token){const id=new URLSearchParams(location.search).get('doc');if(id){getDocuments(token).then(result=>{const found=(result.allDocs||[]).find((d:any)=>d.docId===id);if(found){setDoc(found);setPage('viewer')}else setPage('documents')}).catch(()=>setPage('documents'))}}},[user,token]);
 function login(result:LoginResult){setSessionToken(result.token);setToken(result.token);setUser(result.user);setPage('dashboard')}
 async function logout(){const current=token;setSessionToken('');setToken('');setUser(null);setDoc(null);setPage('dashboard');try{await rpc('logout',current)}catch{}}
 if(!ready)return <div className="boot-screen"><div className="portal-spinner"/><b>กำลังเชื่อมต่อ WMK Saraban v5.0.0</b>{error&&<p>{error}</p>}</div>;
 if(!user)return <LoginPage onLogin={login}/>;
 const open=(d:WmkDocument)=>{setDoc(d);setPage('viewer')};
 return <AppShell user={user} page={page} onNavigate={p=>{setDoc(null);setPage(p)}} onLogout={logout}><Suspense fallback={<div className="page-loading"><div className="portal-spinner"/>กำลังโหลดหน้าจอ…</div>}>
  {page==='dashboard'&&<DashboardPage user={user} token={token} onOpen={open}/>}
  {page==='documents'&&<DocumentsPage token={token} user={user} onOpen={open}/>}
  {page==='viewer'&&doc&&<DocumentViewerPage token={token} doc={doc} onBack={()=>setPage('documents')}/>}
  {page==='settings'&&<SettingsPage token={token}/>}
  {page==='telegram'&&<TeacherTelegramPage token={token}/>}
  {page==='announcements'&&<AnnouncementsPage token={token}/>}
 </Suspense></AppShell>;
}
