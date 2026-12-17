import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { authApi, type LoginOption } from '../../services/gas/authApi';
import { SESSION_STORAGE_KEY, useAuthStore } from '../../stores/authStore';
import { publishSessionSyncEvent } from '../../services/background/sessionSync';
import { useQueryClient } from '@tanstack/react-query';

const LOGIN_CACHE_KEY = 'wmkLoginOptionsCache';
const LOGIN_CACHE_TTL = 5 * 60 * 1000;

function readCachedOptions(): LoginOption[] {
  try {
    const cached = JSON.parse(localStorage.getItem(LOGIN_CACHE_KEY) || 'null') as { users?: LoginOption[]; expiresAt?: number } | null;
    return cached && Number(cached.expiresAt) > Date.now() && Array.isArray(cached.users) ? cached.users : [];
  } catch {
    return [];
  }
}

function getClientInfo() {
  const key = 'officialDocWebDeviceId';
  let deviceId = localStorage.getItem(key) || '';
  if (!deviceId) {
    deviceId = `WEB-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(key, deviceId);
  }
  const ua = navigator.userAgent || '';
  return {
    deviceId,
    platform: /iPhone|iPad|iPod/i.test(ua) ? 'ios-web' : /Android/i.test(ua) ? 'android-web' : 'desktop-web',
    userAgent: ua,
  };
}

interface LoginPageProps {
  onMobileHelp?: () => void;
}

export function LoginPage({ onMobileHelp }: LoginPageProps) {
  const [users, setUsers] = useState<LoginOption[]>(readCachedOptions);
  const [username, setUsername] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(users.length === 0);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(users.length ? 'เลือกชื่อของคุณเพื่อเข้าใช้งาน' : 'กำลังเตรียมรายชื่อผู้ใช้งาน');
  const [error, setError] = useState('');
  const [showMobileHelp, setShowMobileHelp] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    authApi.getLoginOptions()
      .then((result) => {
        if (!Array.isArray(result)) throw new Error('รูปแบบรายชื่อผู้ใช้งานไม่ถูกต้อง');
        if (!active) return;
        setUsers(result);
        setLoadingUsers(false);
        setStatus(result.length ? 'เลือกชื่อของคุณเพื่อเข้าใช้งาน' : 'ไม่พบรายชื่อผู้ใช้งานที่เปิดใช้งาน');
        try { localStorage.setItem(LOGIN_CACHE_KEY, JSON.stringify({ users: result, expiresAt: Date.now() + LOGIN_CACHE_TTL })); } catch { /* Cache is an optimization only. */ }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setLoadingUsers(false);
        if (!users.length) setStatus(`โหลดรายชื่อไม่สำเร็จ: ${reason instanceof Error ? reason.message : 'กรุณาลองใหม่'}`);
      });
    return () => { active = false; };
    // Cached options are deliberately used for immediate first paint and revalidated once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>();
    users.forEach((user) => counts.set(user.name, (counts.get(user.name) || 0) + 1));
    return counts;
  }, [users]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !username) return;
    setSubmitting(true);
    setError('');
    setStatus('กำลังตรวจสอบชื่อผู้ใช้งาน…');
    let issuedToken = '';
    try {
      const result = await authApi.login(username, getClientInfo());
      if (!result.success || !result.token || !result.user) {
        throw new Error(result.message || 'ชื่อผู้ใช้ไม่ถูกต้องหรือบัญชีถูกระงับ');
      }
      issuedToken = result.token;
      const dashboard = await authApi.getDashboard(result.token);
      localStorage.setItem(SESSION_STORAGE_KEY, result.token);
      sessionStorage.setItem(SESSION_STORAGE_KEY, result.token);
      publishSessionSyncEvent('login');
      queryClient.setQueryData(['dashboard', result.token], dashboard);
      setAuthenticated(result.token, result.user, dashboard);
    } catch (reason) {
      if (issuedToken) void authApi.logout(issuedToken).catch(() => undefined);
      const message = reason instanceof Error ? reason.message : 'ไม่สามารถเข้าสู่ระบบได้';
      setError(message);
      setStatus('เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  const logo = window.WMK_SCHOOL_LOGO_URL || '';
  const students = window.WMK_STUDENTS_IMAGE_URL || '';
  const version = window.APP_BOOTSTRAP?.version || '4.0.8';
  const webAppUrl = window.APP_BOOTSTRAP?.webAppUrl || '';

  async function copyWebAppUrl() {
    if (!webAppUrl) return;
    try {
      await navigator.clipboard.writeText(webAppUrl);
      setCopyStatus('คัดลอกลิงก์เรียบร้อยแล้ว');
    } catch {
      setCopyStatus('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกลิงก์ด้วยตนเอง');
    }
  }

  return (
    <div className="wmk-login-shell wmk-school-login">
      <section className="wmk-login-brand-panel" aria-label="โรงเรียนวัดแม่กะ">
        <div className="wmk-school-identity">
          <img className="wmk-login-brand-logo" src={logo} alt="ตราโรงเรียนวัดแม่กะ" />
          <div>
            <h2>โรงเรียนวัดแม่กะ</h2>
            <strong>Watmaeka School</strong>
            <p>สำนักงานเขตพื้นที่การศึกษาประถมศึกษาเชียงใหม่ เขต 2</p>
          </div>
        </div>
        <div className="wmk-school-slogan">
          <strong>สองก้าว 9 A.I,T,G.</strong>
          <span>ใช้พื้นที่เป็นฐาน สร้างนวัตกรรม นำเทคโนโลยี ผู้เรียนมีความเป็นเลิศ</span>
        </div>
        <img className="wmk-login-students" src={students} alt="นักเรียนโรงเรียนวัดแม่กะยืนไหว้อย่างสุภาพ" />
        <div className="wmk-login-brand-foot">ระบบสารบรรณอิเล็กทรอนิกส์ · WMK SARABAN v4.0.8</div>
      </section>

      <section className="wmk-login-content">
        <div className="login-card wmk-login-card">
          <div className="wmk-login-heading">
            <span className="wmk-login-eyebrow">WMK DIGITAL WORKFLOW</span>
            <h1 className="login-system-title">เข้าสู่ระบบ</h1>
            <p className="wmk-login-description">ระบบสารบรรณอิเล็กทรอนิกส์ โรงเรียนวัดแม่กะ</p>
          </div>
          <form className="wmk-login-form" onSubmit={handleSubmit}>
            <div className="wmk-login-field">
              <label className="font-semibold text-sm" htmlFor="login-username">เลือกชื่อผู้ใช้งาน</label>
              <div className="wmk-login-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5"/></svg>
                <select id="login-username" className="input login-input" autoComplete="username" required value={username} disabled={submitting || loadingUsers} onChange={(event) => setUsername(event.target.value)}>
                  <option value="">{loadingUsers ? 'กำลังโหลดรายชื่อผู้ใช้งาน…' : 'เลือกชื่อผู้ใช้งาน'}</option>
                  {users.map((user) => <option key={user.username} value={user.username}>{user.name}{(duplicateNames.get(user.name) || 0) > 1 ? ` · ${user.username}` : ''}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary login-submit w-full" type="submit" disabled={!username || submitting || users.length === 0} aria-busy={submitting}>
              <span>{submitting ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
            </button>
            <p className="wmk-login-status" role="status" aria-live="polite">{error || status}</p>
          </form>
          <div className="wmk-login-help-row"><span>พบปัญหาในการเข้าใช้งาน?</span><button className="login-help-link" type="button" onClick={onMobileHelp || (() => setShowMobileHelp(true))}>วิธีเปิดบนมือถือ</button></div>
          <div className="wmk-login-security-note"><span>เข้าใช้งานตามบัญชีและสิทธิ์ที่โรงเรียนกำหนด</span></div>
          <p className="wmk-login-version">WMK Saraban · {version} · Watmaeka School</p>
        </div>
      </section>
      {showMobileHelp && (
        <div className="wmk-mobile-help-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowMobileHelp(false); }}>
          <section className="wmk-mobile-help-dialog" role="dialog" aria-modal="true" aria-labelledby="wmk-mobile-help-title">
            <button className="wmk-mobile-help-close" type="button" aria-label="ปิด" onClick={() => setShowMobileHelp(false)}>×</button>
            <h2 id="wmk-mobile-help-title">เปิดระบบบน Google Chrome มือถือ</h2>
            <div className="mobile-help-step"><b>1. ใช้ลิงก์ Web App เท่านั้น</b><p>ลิงก์ที่ถูกต้องควรเป็น Google Apps Script และลงท้ายด้วย <code>/exec</code> ไม่ใช่ลิงก์ GitHub Pages</p></div>
            <div className="mobile-help-step"><b>2. เปิดด้วย Chrome ปกติ</b><p>หลีกเลี่ยงโหมดไม่ระบุตัวตน และตรวจว่า Chrome อนุญาตคุกกี้สำหรับเว็บไซต์ Google</p></div>
            <div className="mobile-help-step"><b>3. ตรวจสิทธิ์ Deployment</b><p>ผู้ดูแลควรตั้งสิทธิ์เข้าถึงให้ตรงกับนโยบายของโรงเรียน</p></div>
            {webAppUrl ? <div className="mobile-url-box">{webAppUrl}</div> : <p className="wmk-mobile-help-warning">ยังอ่าน URL ของ Web App ไม่ได้ กรุณาติดต่อธุรการ</p>}
            {copyStatus && <p role="status">{copyStatus}</p>}
            <div className="wmk-mobile-help-actions"><button type="button" className="btn btn-muted" onClick={() => setShowMobileHelp(false)}>ปิด</button>{webAppUrl && <button type="button" className="btn btn-primary" onClick={copyWebAppUrl}>คัดลอกลิงก์</button>}</div>
          </section>
        </div>
      )}
    </div>
  );
}
