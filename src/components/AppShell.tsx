import type { ReactNode } from 'react';
import type { WmkUser } from '../types';

type Props={user:WmkUser;page:string;onNavigate:(page:string)=>void;onLogout:()=>void;children:ReactNode};
export default function AppShell({user,page,onNavigate,onLogout,children}:Props){
  const isAdmin=['ธุรการ','ผู้ดูแลระบบสารบรรณ'].includes(user.role);
  const nav=[['dashboard','ภาพรวม','◫'],['documents','ทะเบียนหนังสือรับ','▤'],...(isAdmin?[['settings','ตั้งค่าระบบ','⚙'],['telegram','แจ้งเตือนครู','✉'],['announcements','ประชาสัมพันธ์','📣']]:[])];
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand-mini"><span className="brand-mark">WMK</span><div><b>WMK SARABAN</b><small>ระบบสารบรรณอิเล็กทรอนิกส์</small></div></div>
      <div className="side-caption">WORKSPACE</div><nav>{nav.map(([id,label,icon])=><button key={id} className={page===id?'nav-item active':'nav-item'} onClick={()=>onNavigate(id)}><span>{icon}</span>{label}</button>)}</nav>
      <div className="sidebar-bottom"><div className="user-chip"><div className="avatar">{user.name?.slice(0,1)||'W'}</div><div><b>{user.name}</b><small>{user.roleLabel||user.role}</small></div></div><button className="logout-link" onClick={onLogout}>ออกจากระบบ ↗</button><small className="version">WMK Saraban v5.0.0</small></div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="top-kicker">WAT MAE KA SCHOOL</span><b>ระบบสารบรรณอิเล็กทรอนิกส์</b></div><div className="top-right"><span className="online-dot"/> ระบบพร้อมใช้งาน</div></header><section className="page-content">{children}</section></main>
  </div>;
}
