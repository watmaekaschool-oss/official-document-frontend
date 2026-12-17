import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type DashboardResult, type WmkDocument } from '../../services/gas/authApi';
import { SESSION_STORAGE_KEY, useAuthStore } from '../../stores/authStore';
import { didBecomeDashboardRefreshLeader, isDashboardRefreshLeader, releaseDashboardRefreshLease } from '../../services/background/tabRefresh';
import { publishSessionSyncEvent } from '../../services/background/sessionSync';
import { getAcknowledgedLabel, getActionLabel, getDashboardTabs, type DashboardTab } from './dashboardPermissions.mjs';
import { selectDashboardDocuments, type AcknowledgementFilter } from './documentSelectors.mjs';
import './dashboard.css';

const PdfWorkspace = lazy(() => import('../pdf/PdfWorkspace').then((module) => ({ default: module.PdfWorkspace })));
const UploadDocumentModal = lazy(() => import('../documents/UploadDocumentModal').then((module) => ({ default: module.UploadDocumentModal })));
const SettingsPage = lazy(() => import('../settings/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const TelegramManualModal = lazy(() => import('../telegram/TelegramManualModal').then((module) => ({ default: module.TelegramManualModal })));

function getDocumentsForTab(dashboard: DashboardResult | null, tab: DashboardTab): WmkDocument[] {
  if (!dashboard) return [];
  switch (tab) {
    case 'action': return dashboard.actionDocs;
    case 'inbox': return dashboard.inboxDocs;
    case 'all': return dashboard.allDocs;
    case 'acknowledged': return dashboard.acknowledgedDocs;
    case 'completed': return dashboard.completedDocs;
  }
}

export function DashboardPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const dashboard = useAuthStore((state) => state.dashboard);
  const clear = useAuthStore((state) => state.clear);
  const setDashboard = useAuthStore((state) => state.setDashboard);
  const role = user?.role || '';
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<DashboardTab>(() => getDashboardTabs(role)[0] || 'all');
  const [query, setQuery] = useState('');
  const [acknowledgementFilter, setAcknowledgementFilter] = useState<AcknowledgementFilter>('all');
  const [documentPage, setDocumentPage] = useState(1);
  const [selectedDocument, setSelectedDocument] = useState<WmkDocument | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [telegramDocument, setTelegramDocument] = useState<WmkDocument | null>(null);
  const deferredQuery = useDeferredValue(query);
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', token],
    queryFn: () => authApi.getDashboard(token),
    enabled: Boolean(token),
    initialData: dashboard ?? undefined,
    staleTime: 15_000,
    refetchInterval: () => token && isDashboardRefreshLeader(token) ? 30_000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
  });
  const busy = dashboardQuery.isFetching;

  useEffect(() => {
    if (!token) return;
    // Initialize this tab's local leadership state before the failover timer starts.
    isDashboardRefreshLeader(token);
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (didBecomeDashboardRefreshLeader(token)) {
        void queryClient.invalidateQueries({ queryKey: ['dashboard', token] });
      }
    }, 15_000);

    const releaseWhenInactive = () => {
      if (document.hidden) releaseDashboardRefreshLease(token);
    };
    const releaseOnPageHide = () => releaseDashboardRefreshLease(token);

    document.addEventListener('visibilitychange', releaseWhenInactive);
    window.addEventListener('pagehide', releaseOnPageHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', releaseWhenInactive);
      window.removeEventListener('pagehide', releaseOnPageHide);
      releaseDashboardRefreshLease(token);
    };
  }, [token, queryClient]);

  useEffect(() => {
    if (dashboardQuery.data && dashboardQuery.data !== dashboard) setDashboard(dashboardQuery.data);
  }, [dashboardQuery.data, dashboard, setDashboard]);

  useEffect(() => {
    if (!dashboardQuery.error) return;
    const message = dashboardQuery.error instanceof Error ? dashboardQuery.error.message : String(dashboardQuery.error);
    if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่|ถูกปิดใช้งาน|ไม่พบผู้ใช้/i.test(message)) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      publishSessionSyncEvent('logout');
      queryClient.removeQueries({ queryKey: ['dashboard', token] });
      clear();
    }
  }, [dashboardQuery.error, clear, queryClient, token]);

  const tabLabels: Record<DashboardTab, string> = {
    action: getActionLabel(role),
    inbox: 'จดหมายเข้า', all: 'จดหมายทั้งหมด', acknowledged: getAcknowledgedLabel(role), completed: 'ดำเนินการเสร็จสิ้น',
  };

  const selection = useMemo(() => selectDashboardDocuments<WmkDocument>({
    dashboard,
    tab,
    userId: user?.userId || '',
    query: deferredQuery,
    acknowledgementFilter,
    page: documentPage,
    pageSize: 25,
  }), [dashboard, tab, user?.userId, deferredQuery, acknowledgementFilter, documentPage]);
  const docs = selection.items;

  function changeTab(nextTab: DashboardTab) {
    setTab(nextTab);
    setDocumentPage(1);
    setAcknowledgementFilter('all');
  }

  async function refresh() {
    if (!token || busy) return;
    await dashboardQuery.refetch();
  }

  async function logout() {
    const currentToken = token;
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    publishSessionSyncEvent('logout');
    releaseDashboardRefreshLease(currentToken);
    queryClient.removeQueries({ queryKey: ['dashboard', currentToken] });
    clear();
    void authApi.logout(currentToken).catch(() => undefined);
  }

  const countFor = (key: DashboardTab) => getDocumentsForTab(dashboard, key).length;
  const tabs = getDashboardTabs(role);

  return (
    <div className="app-shell wmk-app-shell">
      <header className="topbar" role="banner">
        <div className="wmk-topbar-inner">
          <div className="brand-mark">
            <img className="brand-logo" src={window.WMK_SCHOOL_LOGO_URL || ''} alt="โลโก้โรงเรียนวัดแม่กะ" />
            <div className="brand-copy"><div className="brand-title-main">ระบบสารบรรณ WMK</div><div className="brand-title-sub">WATMAEKA SCHOOL · DIGITAL WORKFLOW</div></div>
          </div>
          <div className="wmk-topbar-actions">
            <button className="btn btn-muted" type="button" onClick={() => setShowSettings(true)}>ตั้งค่า</button>
            <div className="wmk-user-chip"><span className="wmk-user-avatar">{(user?.name || user?.username || 'ผ').slice(0, 1)}</span><span className="wmk-user-copy"><strong>{user?.name}</strong><small>{role}</small></span></div>
            <button className="btn btn-muted" type="button" onClick={refresh} disabled={busy}>{busy ? 'กำลังรีเฟรช…' : 'รีเฟรช'}</button>
            <button className="btn wmk-logout-btn" type="button" onClick={logout}>ออกจากระบบ</button>
          </div>
        </div>
      </header>
      <main className="wmk-v303-main">
        <aside className="wmk-dashboard-sidebar" aria-label="เมนูหลัก">
          <div className="wmk-sidebar-head-row"><div className="wmk-sidebar-user"><span className="wmk-sidebar-avatar">{(user?.name || 'ผ').slice(0, 1)}</span><span><strong>{user?.name}</strong><small>{role}</small></span></div></div>
          <button className="wmk-sidebar-home" type="button" onClick={() => changeTab(getDashboardTabs(role)[0] || 'all')}>⌂ <span>หน้าแรก</span></button>
          <div className="wmk-sidebar-section-title">เมนูเอกสาร</div>
          <nav className="dashboard-tabs wmk-tabs" aria-label="เมนูเอกสาร">
            {tabs.map((item) => <button key={item} className={`tab-button ${tab === item ? 'active' : ''}`} type="button" onClick={() => changeTab(item)}><span>{tabLabels[item]}</span><small>{countFor(item)}</small></button>)}
          </nav>
          <div className="wmk-sidebar-footer"><span>WMK SARABAN</span><small>VERSION 4.0.8</small></div>
        </aside>
        <section className="wmk-dashboard-content">
          <section className="wmk-welcome" aria-label="ยินดีต้อนรับ"><div className="wmk-welcome-copy"><span className="wmk-welcome-small">WORKSPACE OVERVIEW</span><strong>สวัสดี {user?.name || user?.username}</strong><div>ระบบสารบรรณอิเล็กทรอนิกส์ โรงเรียนวัดแม่กะ · {role}</div></div></section>
          <section className="wmk-overview" aria-label="สรุปเอกสาร">
            {tabs.map((item) => <button key={item} type="button" className={`wmk-overview-card ${tab === item ? 'wmk-stat-action' : ''}`} onClick={() => changeTab(item)}><span className="wmk-overview-copy"><small>{tabLabels[item]}</small><strong>{countFor(item)}</strong><em>รายการ</em></span><span className="wmk-overview-arrow">ดูรายการ</span></button>)}
          </section>
          <section className="wmk-document-workspace">
            <div className="wmk-document-toolbar">
              <div><h2>{tabLabels[tab]}</h2><p>เลือกหนังสือเพื่อดูรายละเอียดหรือดำเนินงานตามสิทธิ์</p></div>
              <div className="wmk-toolbar-actions">{role === 'ธุรการ' && <button className="btn btn-primary" type="button" onClick={() => setShowUpload(true)}>นำเข้าหนังสือใหม่</button>}<button className="btn btn-muted" type="button" onClick={refresh} disabled={busy}>รีเฟรช</button></div>
              <div className="wmk-document-filters">
                <label className="wmk-search-field"><span className="sr-only">ค้นหาเอกสาร</span><input className="input" value={query} onChange={(event) => { setQuery(event.target.value); setDocumentPage(1); }} placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง" /></label>
                {['inbox', 'all', 'acknowledged', 'completed'].includes(tab) && <label className="wmk-ack-filter-label"><span className="sr-only">กรองสถานะการรับทราบ</span><select className="input wmk-ack-filter" aria-label="กรองสถานะการรับทราบ" value={acknowledgementFilter} onChange={(event) => { setAcknowledgementFilter(event.target.value as AcknowledgementFilter); setDocumentPage(1); }}><option value="all">ทุกสถานะ</option><option value="unread">ยังไม่รับทราบ</option><option value="read">รับทราบแล้ว</option><option value="incomplete">รับทราบยังไม่ครบ</option><option value="complete">รับทราบครบ</option></select></label>}
              </div>
            </div>
            <div className="card table-wrap wmk-smart-table-wrap wmk-v303-table-wrap"><table className="data-table wmk-smart-table wmk-v303-table"><thead><tr><th>เลขรับ</th><th>เรื่อง / หน่วยงานผู้ส่ง</th><th>สถานะเอกสาร</th><th>คำสั่ง</th></tr></thead><tbody>
              {docs.map((doc) => {
                const ownRecipient = doc.recipients?.find((item) => item.userId === user?.userId);
                const recipientCount = Number(doc.recipientCount || 0);
                const acknowledgementCount = Number(doc.ackCount || 0);
                const needsAcknowledgement = tab === 'inbox' && !!ownRecipient && !ownRecipient.acknowledgedAt;
                return <tr key={doc.docId}>
                  <td>{doc.recvNo}</td>
                  <td><strong>{doc.subject}</strong><small>{doc.fromSender}</small></td>
                  <td><span>{doc.status}</span>{recipientCount > 0 && <small className={acknowledgementCount >= recipientCount ? 'wmk-ack-complete' : 'wmk-ack-pending'}>รับทราบ {acknowledgementCount}/{recipientCount}</small>}</td>
                  <td><div className="wmk-document-row-actions"><button className="btn btn-muted" type="button" onClick={() => setSelectedDocument(doc)}>ดูเอกสาร</button>{needsAcknowledgement && <button className="btn btn-primary" type="button" onClick={() => setSelectedDocument(doc)}>รับทราบ</button>}{role === 'ธุรการ' && <button className="btn btn-muted" type="button" onClick={() => setTelegramDocument(doc)}>Telegram</button>}</div></td>
                </tr>;
              })}
              {!docs.length && <tr><td colSpan={4} className="text-center">ไม่พบรายการเอกสาร</td></tr>}
            </tbody></table></div>
            <nav className="wmk-react-pagination" aria-label="แบ่งหน้ารายการเอกสาร">
              <span className="pagination-info">{selection.total ? `แสดง ${docs.length} จาก ${selection.total} รายการ · หน้า ${selection.page}/${selection.totalPages}` : 'ไม่มีรายการเอกสาร'}</span>
              <div className="wmk-react-pagination-actions">
                <button className="btn-page" type="button" onClick={() => setDocumentPage((page) => Math.max(1, page - 1))} disabled={selection.page <= 1}>← ก่อนหน้า</button>
                <button className="btn-page" type="button" onClick={() => setDocumentPage((page) => Math.min(selection.totalPages, page + 1))} disabled={selection.page >= selection.totalPages}>ถัดไป →</button>
              </div>
            </nav>
          </section>
        </section>
      </main>
      {telegramDocument && token && role === 'ธุรการ' && (
        <Suspense fallback={<div className="wmk-app-loading" role="status">กำลังเตรียม Telegram…</div>}>
          <TelegramManualModal token={token} document={telegramDocument} onClose={() => setTelegramDocument(null)} onSent={async () => { await queryClient.invalidateQueries({ queryKey: ['dashboard', token] }); setTelegramDocument(null); }} />
        </Suspense>
      )}
      {showSettings && (
        <Suspense fallback={<div className="wmk-app-loading" role="status">กำลังเตรียมการตั้งค่า…</div>}>
          <SettingsPage onClose={() => setShowSettings(false)} />
        </Suspense>
      )}
      {showUpload && token && (
        <Suspense fallback={<div className="wmk-app-loading" role="status">กำลังเตรียมแบบฟอร์มนำเข้า…</div>}>
          <UploadDocumentModal token={token} onClose={() => setShowUpload(false)} onUploaded={() => queryClient.invalidateQueries({ queryKey: ['dashboard', token] })} />
        </Suspense>
      )}
      {selectedDocument && token && (
        <Suspense fallback={<div className="wmk-pdf-overlay"><div className="wmk-pdf-state" role="status">กำลังเตรียมพื้นที่เอกสาร…</div></div>}>
          <PdfWorkspace token={token} document={selectedDocument} userRole={role} isAcknowledged={!!selectedDocument.recipients?.find((item) => item.userId === user?.userId)?.acknowledgedAt} onClose={() => setSelectedDocument(null)} onAcknowledged={async () => { await queryClient.invalidateQueries({ queryKey: ['dashboard', token] }); setSelectedDocument(null); }} />
        </Suspense>
      )}
    </div>
  );
}
