import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { authApi } from '../../services/gas/authApi';
import { adminApi } from '../../services/gas/adminApi';
import { useAuthStore } from '../../stores/authStore';
import './settings-page.css';

type SettingsSection = 'account' | 'signature' | 'users' | 'import' | 'receive' | 'system' | 'worklinks' | 'telegram' | 'data';

interface AdminSnapshot {
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  usersSheetUrl?: string;
  documentsSheetUrl?: string;
  auditSheetUrl?: string;
  folders?: Record<string, string>;
  counts?: Record<string, number>;
  receive?: { lastNumber: number; year: number; nextNumber: string };
  system?: Record<string, string | number | boolean>;
}

interface ApplicationSettings {
  success: boolean;
  isAdmin: boolean;
  defaults?: { fromSender?: string; operationMode?: string };
  admin?: AdminSnapshot | null;
}

interface AdminUser {
  userId: string;
  username: string;
  name: string;
  role: string;
  email?: string;
  department?: string;
  active: boolean;
  signatureConfigured: boolean;
}

interface WorkLink {
  name: string;
  url: string;
  icon: string;
  imageUrl?: string;
}

interface TelegramSettings {
  enabled: boolean;
  documentEnabled: boolean;
  includeSender: boolean;
  includeActor: boolean;
  includeResponsible: boolean;
  includeLink: boolean;
  header: string;
  documentTemplate: string;
  eventLabels: Record<string, string>;
}

const defaultTelegram: TelegramSettings = {
  enabled: false,
  documentEnabled: false,
  includeSender: true,
  includeActor: true,
  includeResponsible: true,
  includeLink: true,
  header: 'ระบบสารบรรณโรงเรียนวัดแม่กะ',
  documentTemplate: 'มีหนังสือราชการใหม่',
  eventLabels: { documentNew: 'หนังสือใหม่', documentPending: 'รอดำเนินการ', documentApproved: 'ดำเนินการแล้ว', documentChanged: 'มีการเปลี่ยนแปลง' },
};

const sectionLabels: Record<SettingsSection, string> = {
  account: 'บัญชีของฉัน', signature: 'ลายเซ็นของฉัน', users: 'จัดการผู้ใช้งาน', import: 'ค่าเริ่มต้นการนำเข้า', receive: 'เลขรับและปีทะเบียน', system: 'ตรวจสอบระบบ', worklinks: 'ลิงก์งาน', telegram: 'แจ้งเตือน Telegram', data: 'จัดการข้อมูล',
};

export function SettingsPage({ onClose }: { onClose: () => void }) {
  const { token, user } = useAuthStore();
  const [section, setSection] = useState<SettingsSection>('account');
  const [application, setApplication] = useState<ApplicationSettings | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [telegram, setTelegram] = useState<TelegramSettings>(defaultTelegram);
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramStatus, setTelegramStatus] = useState('');
  const [workLinks, setWorkLinks] = useState<WorkLink[]>([]);
  const [sender, setSender] = useState('สพป.ชม.2');
  const [operationMode, setOperationMode] = useState('normal');
  const [lastNumber, setLastNumber] = useState('0');
  const [year, setYear] = useState(String(new Date().getFullYear() + 543));
  const [systemSnapshot, setSystemSnapshot] = useState<AdminSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  onCloseRef.current = onClose;
  busyRef.current = busy;

  const role = user?.role || '';
  const isClerk = role === 'ธุรการ';
  const isAdmin = role === 'ธุรการ' || /ผู้ดูแลระบบสารบรรณ/.test(role);

  useEffect(() => {
    let active = true;
    authApi.getApplicationSettings(token)
      .then((raw) => {
        if (!active) return;
        const settings = raw as unknown as ApplicationSettings;
        setApplication(settings);
        setSender(settings.defaults?.fromSender || 'สพป.ชม.2');
        setOperationMode(settings.defaults?.operationMode || 'normal');
        if (settings.admin?.receive) {
          setLastNumber(String(settings.admin.receive.lastNumber ?? 0));
          setYear(String(settings.admin.receive.year ?? new Date().getFullYear() + 543));
        }
        setSystemSnapshot(settings.admin || null);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'โหลดการตั้งค่าไม่สำเร็จ'); });
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busyRef.current) onCloseRef.current(); };
    window.addEventListener('keydown', onKeyDown);
    return () => { active = false; window.removeEventListener('keydown', onKeyDown); };
  }, [token]);

  useEffect(() => {
    let active = true;
    if (section === 'users' && isAdmin && !users.length) {
      adminApi.listUsers(token).then((result) => { if (active) setUsers((result.users || []) as AdminUser[]); }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'โหลดรายชื่อผู้ใช้ไม่สำเร็จ'); });
    }
    if (section === 'telegram' && isAdmin) {
      adminApi.getTelegramSettings(token).then((raw) => {
        if (!active) return;
        const result = raw as unknown as { settings?: Partial<TelegramSettings>; configured?: boolean; chatId?: string };
        setTelegram({ ...defaultTelegram, ...(result.settings || {}), eventLabels: { ...defaultTelegram.eventLabels, ...(result.settings?.eventLabels || {}) } });
        setTelegramConfigured(result.configured === true);
        setTelegramChatId(result.chatId || '');
      }).catch((reason: unknown) => { if (active) setTelegramStatus(reason instanceof Error ? reason.message : 'โหลดการตั้งค่า Telegram ไม่สำเร็จ'); });
    }
    if (section === 'worklinks' && isClerk) {
      adminApi.getWorkLinks(token).then((links) => { if (active) setWorkLinks((links || []) as WorkLink[]); }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'โหลดลิงก์งานไม่สำเร็จ'); });
    }
    if (section === 'system' && isAdmin) {
      adminApi.refreshSystemStatus(token).then((raw) => { if (active) setSystemSnapshot((raw as { admin?: AdminSnapshot }).admin || null); }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'ตรวจสอบระบบไม่สำเร็จ'); });
    }
    return () => { active = false; };
  }, [section, isAdmin, isClerk, token]);

  const visibleUsers = useMemo(() => {
    const query = userSearch.trim().toLocaleLowerCase('th');
    return query ? users.filter((item) => `${item.name} ${item.username} ${item.role} ${item.department || ''} ${item.email || ''}`.toLocaleLowerCase('th').includes(query)) : users;
  }, [users, userSearch]);

  async function runSave(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true); setError(''); setStatus('กำลังบันทึก…');
    try { await action(); setStatus(successMessage); }
    catch (reason) { setError(reason instanceof Error ? reason.message : String(reason || 'บันทึกไม่สำเร็จ')); setStatus(''); }
    finally { setBusy(false); }
  }

  async function saveImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSave(async () => {
      const result = await adminApi.saveImportDefaults(token, { fromSender: sender, operationMode });
      setApplication((current) => current ? { ...current, defaults: { fromSender: sender, operationMode } } : current);
      return result;
    }, 'บันทึกค่าเริ่มต้นการนำเข้าแล้ว');
  }

  async function saveReceive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSave(async () => {
      const result = await adminApi.saveReceiveSettings(token, { lastNumber: Number(lastNumber), year: Number(year) });
      const receive = (result as { receive?: AdminSnapshot['receive'] }).receive;
      if (receive) setSystemSnapshot((current) => current ? { ...current, receive } : current);
      return result;
    }, 'บันทึกเลขรับและปีทะเบียนแล้ว');
  }

  async function saveTelegram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSave(async () => {
      const result = await adminApi.saveTelegramSettings(token, { ...telegram, chatId: telegramChatId });
      setTelegramStatus('บันทึกการตั้งค่า Telegram แล้ว');
      return result;
    }, 'บันทึกการตั้งค่า Telegram แล้ว');
  }

  async function sendTelegramTest() {
    await runSave(() => adminApi.sendTelegramTest(token, '✅ ทดสอบ Telegram ระบบสารบรรณโรงเรียนวัดแม่กะ'), 'ส่งข้อความทดสอบ Telegram แล้ว');
  }

  async function saveLinks() {
    await runSave(async () => {
      const result = await adminApi.saveWorkLinks(token, workLinks as unknown as Array<Record<string, unknown>>);
      setWorkLinks(result as WorkLink[]);
      return result;
    }, 'บันทึกลิงก์งานแล้ว');
  }

  function openExternal(url?: string) {
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  }

  const admin = systemSnapshot || application?.admin || null;
  const navigation = ['account', 'signature', ...(isAdmin ? ['users', 'import', 'receive', 'system', ...(isClerk ? ['worklinks'] : []), 'telegram', 'data'] : [])] as SettingsSection[];

  return (
    <div className="settings-backdrop wmk-settings-page wmk-react-settings-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="settings-shell wmk-v303-settings-shell wmk-react-settings-shell" role="dialog" aria-modal="true" aria-labelledby="wmk-settings-title">
        <header className="wmk-v303-settings-header">
          <div className="wmk-v303-settings-header-title"><span className="wmk-v303-settings-icon" aria-hidden="true">⚙</span><div><small>WMK SARABAN / SETTINGS</small><h1 id="wmk-settings-title">การตั้งค่าระบบ</h1><p>จัดการบัญชี ความปลอดภัย และการตั้งค่าระบบสารบรรณ</p></div></div>
          <button className="settings-close wmk-v303-close" type="button" aria-label="ปิดการตั้งค่า" disabled={busy} onClick={onClose}>× <span>กลับหน้าหลัก</span></button>
        </header>
        <div className="wmk-v303-settings-stage">
          <aside className="settings-sidebar wmk-v303-settings-sidebar"><div className="settings-sidebar-head"><div><h2>หมวดการตั้งค่า</h2><p>เลือกรายการเพื่อจัดการ</p></div></div><nav>
            <div className="wmk-settings-nav-group">บัญชีและความปลอดภัย</div>
            {navigation.map((item) => <button key={item} type="button" data-settings-section={item} className={`settings-nav-item ${section === item ? 'active' : ''}`} onClick={() => { setSection(item); setError(''); setStatus(''); }}><span className="settings-nav-icon">{item === 'account' ? '◎' : item === 'signature' ? '✎' : item === 'users' ? '♙' : item === 'import' ? '⇧' : item === 'receive' ? '№' : item === 'system' ? '◷' : item === 'worklinks' ? '↗' : item === 'telegram' ? '➤' : '▤'}</span><span><b>{sectionLabels[item]}</b><small>{item === 'account' ? 'ข้อมูลบัญชีและสิทธิ์' : item === 'signature' ? 'ตรวจสถานะลายเซ็น' : item === 'users' ? 'รายชื่อและสถานะผู้ใช้' : item === 'import' ? 'ผู้ส่งและเส้นทาง' : item === 'receive' ? 'เลขเอกสารถัดไป' : item === 'system' ? 'สถานะระบบทั้งหมด' : item === 'worklinks' ? 'เพิ่มและจัดการลิงก์' : item === 'telegram' ? 'การแจ้งเตือนเอกสาร' : 'ชีตและโฟลเดอร์'}</small></span></button>)}
          </nav><button className="settings-close-bottom" type="button" disabled={busy} onClick={onClose}>ปิดการตั้งค่า</button></aside>
          <main className="settings-content wmk-v303-settings-content">
            <div className="wmk-v303-settings-content-wrap"><div className="wmk-v303-settings-breadcrumb">การตั้งค่าระบบ <span>›</span> {sectionLabels[section]}</div><div className="wmk-v303-settings-card">
              {section === 'account' && <section className="wmk-settings-section"><h2>บัญชีของฉัน</h2><p>ข้อมูลบัญชีและบทบาทที่ระบบกำหนด</p><div className="wmk-settings-info-grid"><div><small>ชื่อผู้ใช้งาน</small><strong>{user?.name || '-'}</strong></div><div><small>Username</small><strong>{user?.username || '-'}</strong></div><div><small>บทบาท</small><strong>{role}</strong></div><div><small>อีเมล</small><strong>{user?.email || 'ไม่ได้ระบุ'}</strong></div></div></section>}
              {section === 'signature' && <section className="wmk-settings-section"><h2>ลายเซ็นของฉัน</h2><p>สถานะไฟล์ลายเซ็นที่ใช้ในขั้นตอนรับทราบเอกสาร</p><div className={`wmk-settings-status-card ${user?.signatureConfigured ? 'is-ready' : 'is-warning'}`}><strong>{user?.signatureConfigured ? 'มีลายเซ็นในระบบแล้ว' : 'ยังไม่พบลายเซ็นที่ตั้งค่าไว้'}</strong><span>{user?.signatureConfigured ? 'ระบบจะใช้ลายเซ็นตามสิทธิ์และตำแหน่งที่กำหนด' : 'กรุณาติดต่อธุรการเพื่อเพิ่มหรือปรับปรุงลายเซ็น'}</span></div></section>}
              {section === 'users' && <section className="wmk-settings-section"><h2>จัดการผู้ใช้งาน</h2><p>ตรวจสอบบัญชี บทบาท และสถานะลายเซ็น</p><input className="input" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="ค้นหาชื่อ Username หรือบทบาท" />{visibleUsers.map((item) => <div className="admin-user-row" key={item.userId}><div className="admin-user-avatar">{item.name.slice(0, 1)}</div><div className="admin-user-main"><b>{item.name}</b><span>@{item.username} · {item.role}</span><small>{item.department || 'ยังไม่ระบุฝ่าย'}</small></div><div className="admin-user-flags"><span className={`mini-status ${item.active ? 'ok' : 'off'}`}>{item.active ? 'ใช้งาน' : 'ปิดบัญชี'}</span><span className={`mini-status ${item.signatureConfigured ? 'ok' : 'neutral'}`}>{item.signatureConfigured ? 'มีลายเซ็น' : 'ไม่มีลายเซ็น'}</span></div></div>)}{!users.length && <p>{error || 'กำลังโหลดรายชื่อผู้ใช้…'}</p>}</section>}
              {section === 'import' && <form className="wmk-settings-section" onSubmit={saveImport}><h2>ค่าเริ่มต้นการนำเข้า</h2><p>กำหนดค่าที่ใช้เติมในแบบฟอร์มนำเข้าหนังสือใหม่</p><label>หน่วยงานผู้ส่งเริ่มต้น<input className="input" value={sender} maxLength={120} required onChange={(event) => setSender(event.target.value)} /></label><fieldset className="wmk-settings-radio-group"><legend>เส้นทางดำเนินงานเริ่มต้น</legend>{[['normal','ปกติ · ธุรการ → รองผู้อำนวยการ → ผู้อำนวยการ'],['acting','รองรักษาการ'],['director','รองผู้อำนวยการไม่อยู่ · ส่งตรงผู้อำนวยการ']].map(([value,label]) => <label key={value}><input type="radio" name="operationMode" checked={operationMode === value} onChange={() => setOperationMode(value)} /> {label}</label>)}</fieldset><button className="btn btn-primary" disabled={busy}>บันทึกค่าเริ่มต้น</button></form>}
              {section === 'receive' && <form className="wmk-settings-section" onSubmit={saveReceive}><h2>เลขรับและปีทะเบียน</h2><p>ปรับเลขรับล่าสุดและปี พ.ศ. สำหรับการออกเลขเอกสารถัดไป</p><div className="wmk-settings-form-grid"><label>เลขรับล่าสุด<input className="input" type="number" min="0" step="1" value={lastNumber} onChange={(event) => setLastNumber(event.target.value)} required /></label><label>ปีทะเบียน (พ.ศ.)<input className="input" type="number" min="2500" max="3000" step="1" value={year} onChange={(event) => setYear(event.target.value)} required /></label></div><div className="wmk-settings-next-number">เลขรับถัดไป: <strong>{Number(lastNumber) + 1}/{year}</strong></div><button className="btn btn-primary" disabled={busy}>บันทึกเลขรับ</button></form>}
              {section === 'system' && <section className="wmk-settings-section"><h2>ตรวจสอบระบบ</h2><p>ข้อมูลการเชื่อมต่อ Google Sheets, Drive และเวอร์ชัน Frontend</p><div className="wmk-settings-info-grid"><div><small>Spreadsheet</small><strong>{admin?.spreadsheetName || '-'}</strong></div><div><small>Frontend Version</small><strong>{String(admin?.system?.frontendVersion || '-')}</strong></div><div><small>จำนวนผู้ใช้</small><strong>{admin?.counts?.users ?? '-'}</strong></div><div><small>จำนวนหนังสือ</small><strong>{admin?.counts?.documents ?? '-'}</strong></div><div><small>เลขรับถัดไป</small><strong>{admin?.receive?.nextNumber || '-'}</strong></div></div><div className="wmk-settings-links">{[['Spreadsheet',admin?.spreadsheetUrl],['ชีต Users',admin?.usersSheetUrl],['ชีต Documents',admin?.documentsSheetUrl],['Audit Log',admin?.auditSheetUrl],['Google Drive Root',admin?.folders?.root]].filter((item) => item[1]).map(([label,url]) => <button key={String(label)} type="button" className="btn btn-muted" onClick={() => openExternal(String(url))}>{label} ↗</button>)}</div><button type="button" className="btn btn-primary" disabled={busy} onClick={() => { setBusy(true); adminApi.refreshSystemStatus(token).then((raw) => { setSystemSnapshot((raw as { admin?: AdminSnapshot }).admin || null); setStatus('ตรวจสอบระบบล่าสุดแล้ว'); }).catch((reason) => setError(reason instanceof Error ? reason.message : String(reason))).finally(() => setBusy(false)); }}>ตรวจสอบอีกครั้ง</button></section>}
              {section === 'telegram' && <form className="wmk-settings-section" onSubmit={saveTelegram}><h2>แจ้งเตือน Telegram</h2><p>{telegramConfigured ? 'เชื่อมต่อ Telegram แล้ว' : 'ยังไม่ได้ตั้งค่า Bot Token หรือ Chat ID ใน Script Properties'}</p><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.enabled} onChange={(event) => setTelegram((current) => ({ ...current, enabled: event.target.checked }))} /> เปิดใช้งานการแจ้งเตือน</label><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.documentEnabled} onChange={(event) => setTelegram((current) => ({ ...current, documentEnabled: event.target.checked }))} /> แจ้งเตือนเมื่อมีเอกสารใหม่</label><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.includeSender} onChange={(event) => setTelegram((current) => ({ ...current, includeSender: event.target.checked }))} /> แสดงหน่วยงานผู้ส่ง</label><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.includeActor} onChange={(event) => setTelegram((current) => ({ ...current, includeActor: event.target.checked }))} /> แสดงผู้ดำเนินการ</label><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.includeResponsible} onChange={(event) => setTelegram((current) => ({ ...current, includeResponsible: event.target.checked }))} /> แสดงผู้รับผิดชอบ</label><label className="wmk-settings-toggle"><input type="checkbox" checked={telegram.includeLink} onChange={(event) => setTelegram((current) => ({ ...current, includeLink: event.target.checked }))} /> แนบลิงก์เอกสาร</label><label>หัวข้อข้อความ<input className="input" maxLength={120} value={telegram.header} onChange={(event) => setTelegram((current) => ({ ...current, header: event.target.value }))} /></label><label>รูปแบบข้อความเอกสาร<textarea className="input" rows={4} value={telegram.documentTemplate} onChange={(event) => setTelegram((current) => ({ ...current, documentTemplate: event.target.value }))} /></label><label>Chat ID (อ่านจาก Script Properties)<input className="input" value={telegramChatId} maxLength={100} readOnly /></label><div className="wmk-settings-actions"><button className="btn btn-primary" disabled={busy}>บันทึก Telegram</button><button type="button" className="btn btn-muted" disabled={busy || !telegramConfigured} onClick={sendTelegramTest}>ส่งข้อความทดสอบ</button></div>{telegramStatus && <p role="status">{telegramStatus}</p>}</form>}
              {section === 'worklinks' && <section className="wmk-settings-section"><h2>ลิงก์งาน</h2><p>จัดการลิงก์งานที่แสดงในระบบสำหรับธุรการ</p>{workLinks.map((link, index) => <div className="wmk-worklink-row" key={`${index}-${link.name}`}><input className="input" aria-label="ชื่อ Link" value={link.name} onChange={(event) => setWorkLinks((current) => current.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder="ชื่อรายการ" /><input className="input" aria-label="URL Link" value={link.url} onChange={(event) => setWorkLinks((current) => current.map((item, i) => i === index ? { ...item, url: event.target.value } : item))} placeholder="https://..." /><button className="btn btn-muted" type="button" onClick={() => setWorkLinks((current) => current.filter((_, i) => i !== index))}>ลบ</button></div>)}<div className="wmk-settings-actions"><button className="btn btn-muted" type="button" disabled={workLinks.length >= 30} onClick={() => setWorkLinks((current) => [...current, { name: '', url: '', icon: 'link' }])}>＋ เพิ่มลิงก์</button><button className="btn btn-primary" type="button" disabled={busy} onClick={saveLinks}>บันทึกลิงก์</button></div></section>}
              {section === 'data' && <section className="wmk-settings-section"><h2>จัดการข้อมูล</h2><p>เปิดชีตและโฟลเดอร์ที่ผูกกับระบบเดิม</p><div className="wmk-settings-links">{[['Google Spreadsheet',admin?.spreadsheetUrl],['โฟลเดอร์ต้นฉบับ',admin?.folders?.original],['โฟลเดอร์ PDF ประทับตรา',admin?.folders?.stamped],['โฟลเดอร์เอกสารแนบ',admin?.folders?.attachments],['โฟลเดอร์ลายเซ็น',admin?.folders?.signatures],['โฟลเดอร์สำรอง',admin?.folders?.backups]].filter((item) => item[1]).map(([label,url]) => <button key={String(label)} type="button" className="btn btn-muted" onClick={() => openExternal(String(url))}>{label} ↗</button>)}</div></section>}
              {error && <p className="wmk-settings-error" role="alert">{error}</p>}
              {status && <p className="wmk-settings-success" role="status">{status}</p>}
              {!application && <p className="wmk-settings-loading">กำลังโหลดการตั้งค่า…</p>}
            </div></div>
          </main>
        </div>
      </div>
    </div>
  );
}
