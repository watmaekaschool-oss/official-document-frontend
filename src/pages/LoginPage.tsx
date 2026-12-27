import { useEffect,useMemo,useState } from 'react';
import { chooseProfile,getProfileMenu,rpc,getDeviceInfo } from '../services/api';
import type { Profile,ProfileMenu,LoginResult } from '../types';

type Props={onLogin:(result:LoginResult)=>void};
export default function LoginPage({onLogin}:Props){
  const [menu,setMenu]=useState<ProfileMenu|null>(null),[query,setQuery]=useState(''),[selected,setSelected]=useState<Profile|null>(null);
  const [pin,setPin]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[presentation,setPresentation]=useState<any>(null),[video,setVideo]=useState('');
  const [loading,setLoading]=useState(true);
  useEffect(()=>{let alive=true;
    getProfileMenu().then(v=>{if(alive)setMenu(v)}).catch(e=>{if(alive)setError((e as Error).message)}).finally(()=>{if(alive)setLoading(false)});
    rpc<any>('getLoginPresentation').then(async v=>{if(!alive)return;setPresentation(v);if(v?.VIDEO_ENABLED&&v?.media?.includes('LOGIN_VIDEO_FILE_ID')){try{const m=await rpc<any>('getLoginMedia','LOGIN_VIDEO_FILE_ID');if(alive&&m?.data)setVideo('data:'+m.mime+';base64,'+m.data)}catch{}}}).catch(()=>{});
    return()=>{alive=false};
  },[]);
  const profiles=useMemo(()=>menu?.profiles?.filter(p=>(p.name+' '+p.roleLabel+' '+(p.hint||'')).toLowerCase().includes(query.toLowerCase()))||[],[menu,query]);
  async function enter(profile:Profile,code?:string,confirmCode?:string){
    if(!menu?.listId)return;setBusy(true);setError('');
    try{const proof=profile.pinMode?{mode:profile.pinMode,pin:code||'',confirm:confirmCode||''}:undefined;const result=await chooseProfile(menu.listId,profile.slot,getDeviceInfo(),proof);onLogin(result)}catch(e){setError((e as Error).message);setBusy(false);if(/หมดอายุ|เปลี่ยนแปลง/.test((e as Error).message)){getProfileMenu().then(setMenu).catch(()=>{})}}
  }
  function choose(profile:Profile){setSelected(profile);setPin('');setConfirm('');setError('');if(!profile.pinMode)void enter(profile)}
  return <div className="login-page"><section className="login-visual">
    {video&&<video className="login-video" src={video} autoPlay muted={presentation?.VIDEO_MUTED!==false} loop={presentation?.VIDEO_LOOP!==false} playsInline/>}
    <div className="visual-overlay"/><div className="visual-brand"><span className="logo-large">WMK</span><span>WAT MAE KA SCHOOL</span></div><div className="visual-copy"><span className="eyebrow">OFFICIAL DOCUMENT WORKSPACE</span><h1>{presentation?.SCHOOL_NAME||'โรงเรียนวัดแม่กะ'}</h1><p>{presentation?.WELCOME_TEXT||'ยินดีต้อนรับเข้าสู่ระบบสารบรรณอิเล็กทรอนิกส์'}</p></div><div className="visual-foot">SECURE · SIMPLE · CONNECTED</div>
  </section><section className="login-panel"><div className="login-heading"><span className="eyebrow red">WMK SARABAN · 5.0.0</span><h2>เข้าสู่ระบบ</h2><p>เลือกชื่อของคุณเพื่อเข้าสู่พื้นที่ทำงาน</p></div>
    {!selected?<><input className="search-input" placeholder="ค้นหาชื่อหรือบทบาท..." value={query} onChange={e=>setQuery(e.target.value)}/>{loading?<div className="skeleton-list"><i/><i/><i/></div>:<div className="profile-grid">{profiles.map(p=><button key={p.slot} className="profile-button" onClick={()=>choose(p)} disabled={busy}><span className="profile-avatar">{p.name.slice(0,1)}</span><span className="profile-meta"><b>{p.name}</b><small>{p.roleLabel}</small>{p.hint&&<small>{p.hint}</small>}</span><span className="profile-arrow">›</span></button>)}</div>}{!loading&&!profiles.length&&<div className="empty-state">ไม่พบรายชื่อที่ค้นหา</div>}</>:<div className="pin-card"><button className="back-link" onClick={()=>setSelected(null)}>← กลับไปเลือกรายชื่อ</button><div className="profile-avatar large">{selected.name.slice(0,1)}</div><h3>{selected.name}</h3><p>{selected.roleLabel}</p><div className="pin-label">{selected.pinMode==='set'?'ตั้ง PIN 4 หลักครั้งแรก':'กรอก PIN 4 หลัก'}</div><input className="pin-input" inputMode="numeric" maxLength={4} type="password" placeholder="••••" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,4))}/>{selected.pinMode==='set'&&<input className="pin-input" inputMode="numeric" maxLength={4} type="password" placeholder="ยืนยัน PIN 4 หลัก" value={confirm} onChange={e=>setConfirm(e.target.value.replace(/\D/g,'').slice(0,4))}/>}<button className="primary-button full" disabled={busy||pin.length!==4||(selected.pinMode==='set'&&confirm.length!==4)} onClick={()=>void enter(selected,pin,confirm)}>{busy?'กำลังเข้าสู่ระบบ…':'เข้าสู่ระบบ'}</button></div>}
    {error&&<div className="error-message" role="alert">{error}</div>}<div className="login-footer">สำหรับบุคลากรโรงเรียนวัดแม่กะเท่านั้น</div>
  </section></div>;
}
