  function gasCall(functionName, ...args) {
    return new Promise((resolve, reject) => {
      if (!window.google || !google.script || !google.script.run) {
        reject(new Error('หน้านี้ต้องเปิดผ่านลิงก์ Google Apps Script Web App'));
        return;
      }
      const runner = google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler((error) => reject(new Error(error && error.message ? error.message : String(error))));
      runner[functionName](...args);
    });
  }

  function loading(title, text = '') {
    // WMK v3.0.7 patch: calm, compact loader without the segmented spinning ring.
    const safeTitle = escapeHtml(title || 'กำลังดำเนินการ');
    const safeText = text ? `<p class="wmk-loading-description">${escapeHtml(text)}</p>` : '';
    Swal.fire({
      html: `<div class="wmk-loading-content" role="status" aria-live="polite" aria-label="${safeTitle}">
        <div class="wmk-loading-mark" aria-hidden="true"><span>WMK</span><i></i></div>
        <div class="wmk-loading-title">${safeTitle}</div>${safeText}
        <div class="wmk-loading-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>`,
      showConfirmButton: false, allowOutsideClick: false, allowEscapeKey: false,
      customClass: { popup: 'wmk-loading-popup' },
    });
  }

  function showError(error) {
    const message = error && error.message ? error.message : String(error || 'เกิดข้อผิดพลาด');
    Swal.fire('เกิดข้อผิดพลาด', message, 'error');
    if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่/i.test(message)) clearSession();
  }

  function getWebDeviceId_() {
    const key = 'officialDocWebDeviceId';
    let value = localStorage.getItem(key) || '';
    if (!value) {
      value = 'WEB-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
      localStorage.setItem(key, value);
    }
    return value;
  }

  function webClientInfo_() {
    return {
      deviceId: getWebDeviceId_(),
      platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios-web' : (/Android/i.test(navigator.userAgent) ? 'android-web' : 'desktop-web'),
      userAgent: navigator.userAgent || '',
    };
  }

  function clearSession() {
    document.querySelectorAll('.quick-pdf-viewer #quick-pdf-close').forEach(button => button.click());
    if (document.getElementById('workspace-view')) closeWorkspace();
    deferredPaint406_ = false;
    resetAcknowledgements_();
    invalidateQuickFiles_();
    dashboardRequest_ = null;
    dashboardLastSyncAt_ = 0;
    dashboardDataSignature_ = '';
    clearTimeout(remoteRefreshTimer_);
    remoteRefreshTimer_ = null;
    lastRemoteRefresh_ = 0;
    state.appSettings = state.displaySettings = null;
    state.allDocs = []; state.inboxDocs = []; state.actionDocs = [];
    state.completedDocs = []; state.acknowledgedDocs = [];
    docByIdMap_.clear();
    state.token = '';
    state.user = null;
    localStorage.removeItem('officialDocToken');
    sessionStorage.removeItem('officialDocToken');
    renderLogin();
  }

  function renderLogin() {
    root.innerHTML = `
      <div class="wmk-login-shell">
        <section class="wmk-login-brand-panel" aria-label="ระบบสารบรรณโรงเรียนวัดแม่กะ">
          <div class="wmk-login-brand-top">
            <img class="wmk-login-brand-logo" src="${SCHOOL_LOGO_URL}" alt="ตราโรงเรียนวัดแม่กะ">
            <span>WATMAEKA SCHOOL</span>
          </div>
          <div class="wmk-login-brand-copy">
            <span class="wmk-login-kicker">DIGITAL WORKFLOW · WMK</span>
            <h2>เอกสารทุกเรื่อง<br><span>ในพื้นที่เดียว</span></h2>
            <p>จัดการหนังสือราชการ ติดตามการดำเนินงาน และรับทราบเอกสารได้ในพื้นที่ทำงานเดียว</p>
          </div>
          <div class="wmk-login-art" aria-hidden="true">
            <div class="wmk-login-art-orbit"></div>
            <div class="wmk-login-art-sheet wmk-login-art-sheet-back"><span></span><i></i><i></i><i></i></div>
            <div class="wmk-login-art-sheet wmk-login-art-sheet-front"><b></b><span></span><i></i><i></i><i></i><em></em></div>
            <div class="wmk-login-art-check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6.5"/></svg></div>
          </div>
          <div class="wmk-login-brand-foot"><span class="wmk-login-live-dot"></span> ระบบสารบรรณอิเล็กทรอนิกส์ โรงเรียนวัดแม่กะ</div>
        </section>

        <section class="wmk-login-content">
          <div class="login-card wmk-login-card">
            <div class="wmk-login-mobile-brand">
              <img class="brand-logo login" src="${SCHOOL_LOGO_URL}" alt="โลโก้โรงเรียนวัดแม่กะ">
              <span>WMK SARABAN</span>
            </div>
            <div class="wmk-login-heading">
              <span class="wmk-login-eyebrow">WMK · DIGITAL WORKSPACE</span>
              <h1 class="login-system-title">เข้าสู่ระบบ</h1>
              <p class="wmk-login-description">กรุณากรอกชื่อผู้ใช้เพื่อเข้าใช้งานระบบสารบรรณ</p>
            </div>
            <form id="login-form" class="wmk-login-form">
              <div class="wmk-login-field">
                <label class="font-semibold text-sm" for="login-username">ชื่อผู้ใช้</label>
                <div class="wmk-login-input-wrap">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5"/></svg>
                  <input id="login-username" class="input login-input" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="กรอกชื่อผู้ใช้ของคุณ" required maxlength="80">
                </div>
              </div>
              <button class="btn btn-primary login-submit w-full" type="submit">
                <span>เข้าสู่ระบบ</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
              </button>
            </form>
            <div class="wmk-login-help-row">
              <span>พบปัญหาในการเข้าใช้งาน?</span>
              <button id="mobile-access-help" class="login-help-link" type="button">วิธีเปิดบนมือถือ</button>
            </div>
            <div class="wmk-login-security-note">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.6 2.7 8 7 10 4.3-2 7-5.4 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg>
              <span>ระบบเข้าสู่ระบบเดิม · อยู่ระหว่างปรับปรุงการยืนยันตัวตน</span>
            </div>
            <p class="wmk-login-version">WMK Saraban · ${escapeHtml(window.APP_BOOTSTRAP?.version || '')} · Watmaeka School</p>
          </div>
        </section>
      </div>`;
    const mobileHelpButton = document.getElementById('mobile-access-help');
    if (mobileHelpButton) mobileHelpButton.onclick = openMobileAccessHelp;

    const loginForm = document.getElementById('login-form');
    const loginName = document.getElementById('login-username');
    const submit = loginForm.querySelector('button[type="submit"]');
    const loginCard = loginForm.closest('.login-card');
    if (loginCard) loginCard.classList.add('wmk-login-enter');

    let busy = false;

    async function completeWmkLogin_(result) {
      state.token = result.token;
      state.user = result.user;
      applyDisplaySettings(loadDisplaySettings(state.user.username));
      localStorage.removeItem('officialDocToken');
      sessionStorage.setItem('officialDocToken', state.token);
      state.tab = normalizedRoleKey() === 'ครู'
        ? 'inbox'
        : (isDocumentMaintenanceAdmin() ? 'all' : 'action');
      await loadDashboard();
      Swal.close();
    }

    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy) return;

      const username = String(loginName.value || '').trim();
      loginName.value = username;
      if (!username) {
        loginName.focus();
        return;
      }

      busy = true;
      submit.disabled = true;
      submit.classList.add('is-loading');
      submit.setAttribute('aria-busy', 'true');
      loginName.readOnly = true;

      try {
        loading('กำลังตรวจสอบชื่อผู้ใช้...');
        const result = await gasCall('wmkLoginStep', username, webClientInfo_());
        if (!loginForm.isConnected) return;

        if (!result?.success || !result.token || !result.user) {
          Swal.fire(
            'เข้าสู่ระบบไม่สำเร็จ',
            (result && result.message) || 'ชื่อผู้ใช้ไม่ถูกต้องหรือบัญชีถูกระงับ',
            'error'
          );
          loginName.readOnly = false;
          loginName.focus();
          loginName.select();
          return;
        }

        await completeWmkLogin_(result);
      } catch (error) {
        if (loginForm.isConnected) loginName.readOnly = false;
        showError(error);
      } finally {
        busy = false;
        if (loginForm.isConnected) {
          submit.disabled = false;
          submit.classList.remove('is-loading');
          submit.removeAttribute('aria-busy');
          loginName.readOnly = false;
        }
      }
    });
  }

  let bootstrapPromise_ = null;
  async function bootstrap() {
    if (bootstrapPromise_) return bootstrapPromise_;
    bootstrapPromise_ = (async () => {
      if (!state.token) {
        renderLogin();
        return;
      }

      // 4.0.0: ตัด getSessionInfo รอบแรกออก
      // getDashboardDocuments ตรวจ session และคืน user อยู่แล้ว จึงลด network round-trip 1 ครั้ง
      loading('กำลังเปิดระบบ...');
      try {
        await loadDashboard();
        localStorage.removeItem('officialDocToken'); sessionStorage.setItem('officialDocToken',state.token);
        Swal.close();
      } catch (error) {
        Swal.close();
        const msg = error && error.message ? error.message : String(error || '');
        if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่|ไม่พบผู้ใช้|ถูกปิดใช้งาน/i.test(msg)) {
          clearSession();
          return;
        }
        window.OFFICIAL_DOC_BOOT_ERROR = msg || 'ไม่สามารถโหลดข้อมูลระบบได้';
        throw error;
      }
    })();
    try {
      return await bootstrapPromise_;
    } finally {
      bootstrapPromise_ = null;
    }
  }

  // WMK V10.16: polling is best-effort; browsers may suspend timers for hidden tabs.
  const WMK_SYNC_INTERVAL_MS = 30000;
  let dashboardRequest_ = null;
  let remoteRefreshTimer_ = null;
  let lastRemoteRefresh_ = 0;
  let changeChannel_;
  const signalName_ = 'wmk-saraban-changed-v406';
  function receiveDashboardSignal_() {
    if (!state.token || !state.user) return;
    invalidateQuickFiles_();
    if (document.hidden || !navigator.onLine) return;
    if (remoteRefreshTimer_) return;
    // Coalesce a burst, but schedule one trailing read when a newer change arrives.
    const delay = Math.max(450, lastRemoteRefresh_ + WMK_SYNC_INTERVAL_MS - Date.now());
    remoteRefreshTimer_ = setTimeout(() => {
      remoteRefreshTimer_ = null;
      if (!document.hidden && navigator.onLine) {
        lastRemoteRefresh_ = Date.now();
        syncDashboardSilently_(true, true);
      }
    }, delay);
  }
  try {
    changeChannel_ = new BroadcastChannel(signalName_);
    changeChannel_.onmessage = receiveDashboardSignal_;
  } catch (_) { /* Storage events work in older browsers. */ }
  window.addEventListener('storage', event => {
    if (event.key === signalName_ && event.newValue) receiveDashboardSignal_();
  });
  function notifyDashboardChange_() {
    invalidateQuickFiles_();
    try {
      if (changeChannel_) changeChannel_.postMessage(1);
      else localStorage.setItem(signalName_, String(Date.now()));
    } catch (_) { /* Keep polling when storage is unavailable. */ }
  }

  // One reader per session. A write while reading needs a fresh snapshot,
  // whereas simultaneous timer/focus events can share the existing request.
  function requestDashboard_(silent, afterWrite) {
    const token = state.token;
    if (remoteRefreshTimer_ && (!dashboardRequest_ || afterWrite)) {
      clearTimeout(remoteRefreshTimer_);
      remoteRefreshTimer_ = null;
    }
    if (dashboardRequest_?.token === token) {
      if (afterWrite) dashboardRequest_.dirty = true;
      if (!silent) dashboardRequest_.silent = false;
      return dashboardRequest_.promise;
    }
    const job = { token, silent, dirty: false };
    dashboardRequest_ = job;
    job.promise = (async () => {
      do {
        job.dirty = false;
        let result;
        try { result = await gasCall('getDashboardDocuments', token); }
        catch (error) {
          if (job !== dashboardRequest_ || token !== state.token) return;
          if (job.dirty) continue;
          throw error;
        }
        if (job !== dashboardRequest_ || token !== state.token) return;
        if (!job.dirty) applyDashboardResponse_(result, job.silent);
      } while (job.dirty);
    })().finally(() => {
      if (dashboardRequest_ === job) dashboardRequest_ = null;
    });
    return job.promise;
  }
  let dashboardLastSyncAt_ = 0;
  let dashboardSyncTimer_ = null;
  let dashboardDataSignature_ = '';

  function dashboardSignature_(result) {
    // Compare changes without creating another storage copy of confidential records.
    return JSON.stringify([
      result.user || null, result.actionDocs || [], result.inboxDocs || [],
      result.acknowledgedDocs || [], result.completedDocs || [], result.allDocs || []
    ]);
  }

  function updateDashboardSyncIndicator_(message, offline = false) {
    const node = document.getElementById('wmk-sync-indicator');
    if (!node) return;
    node.textContent = message;
    node.classList.toggle('wmk-sync-offline', offline);
  }

  let deferredPaint406_ = false;
  function resumeDashboard406_() {
    if (!deferredPaint406_ || !state.user || state.tab === 'telegram') return;
    if (document.querySelector('#workspace-view, .swal2-container, .modal-overlay, .settings-overlay, .quick-pdf-viewer')) return;
    const query = document.getElementById('search-input')?.value || '';
    const filter = document.getElementById('doc-filter')?.value || 'all';
    deferredPaint406_ = false;
    renderDashboard();
    document.getElementById('search-input').value = query;
    document.getElementById('doc-filter').value = filter;
    renderDocumentRows();
  }
  function applyDashboardResponse_(result, preserveControls = false) {
    // A fresh session or changed role must not reuse another user's file cache.
    if (result.user && (state.user?.userId !== result.user.userId || state.user?.role !== result.user.role)) {
      invalidateQuickFiles_();
    }
    const nextSignature = dashboardSignature_(result);
    const changed = nextSignature !== dashboardDataSignature_ || !state.user;
    dashboardDataSignature_ = nextSignature;
    const oldQuery = preserveControls ? document.getElementById('search-input')?.value || '' : '';
    const oldFilter = preserveControls ? document.getElementById('doc-filter')?.value || 'all' : 'all';
    state.actionDocs = result.actionDocs || [];
    state.inboxDocs = result.inboxDocs || [];
    state.acknowledgedDocs = result.acknowledgedDocs || [];
    state.completedDocs = result.completedDocs || [];
    state.allDocs = result.allDocs || [];
    indexDocuments_([state.actionDocs, state.inboxDocs, state.acknowledgedDocs, state.completedDocs, state.allDocs]);
    state.user = result.user || state.user;
    if (state.user) {
      if (!state.displaySettings) applyDisplaySettings(loadDisplaySettings(state.user.username));
      if (isDocumentMaintenanceAdmin() && ['action','inbox'].includes(state.tab)) state.tab = 'all';
      if (!isClericalUser() && state.tab === 'telegram') state.tab = '';
      if (!state.tab || (normalizedRoleKey() === 'ครู' && state.tab === 'action')) state.tab = normalizedRoleKey() === 'ครู' ? 'inbox' : (isDocumentMaintenanceAdmin() ? 'all' : 'action');
    }
    dashboardLastSyncAt_ = Date.now();
    if (changed || !preserveControls) {
      // Do not replace open editor/modals or typed form fields during silent refresh.
      const overlayOpen = state.tab === 'telegram' || !!document.querySelector('#workspace-view, .swal2-container, .modal-overlay, .settings-overlay, .quick-pdf-viewer');
      deferredPaint406_ = preserveControls && overlayOpen;
      if (deferredPaint406_) dashboardDataSignature_ = '';
      if (!preserveControls || (!overlayOpen && document.getElementById('document-tbody'))) {
        renderDashboard();
        if (preserveControls) {
          const search = document.getElementById('search-input');
          const filter = document.getElementById('doc-filter');
          if (search) search.value = oldQuery;
          if (filter) filter.value = oldFilter;
          renderDocumentRows();
        }
      }
    }
    updateDashboardSyncIndicator_('● อัปเดตล่าสุด ' + new Date(dashboardLastSyncAt_).toLocaleTimeString('th-TH', {hour:'2-digit',minute:'2-digit'}));
    return changed;
  }

  async function syncDashboardSilently_(force = false, afterWrite = false) {
    if (!state.token || !state.user || !navigator.onLine) {
      if (!navigator.onLine) updateDashboardSyncIndicator_('ออฟไลน์ • แสดงข้อมูลล่าสุดที่โหลดไว้', true);
      return;
    }
    if (!force && (document.hidden || Date.now() - dashboardLastSyncAt_ < WMK_SYNC_INTERVAL_MS - 1000)) return;
    const token = state.token;
    updateDashboardSyncIndicator_('◌ กำลังตรวจข้อมูลใหม่…');
    try { await requestDashboard_(true, afterWrite); }
    catch (error) {
      if (state.token !== token) return;
      updateDashboardSyncIndicator_('เชื่อมต่อไม่สำเร็จ • ใช้ข้อมูลเดิม', true);
      if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่|ถูกปิดใช้งาน/i.test(String(error.message || ''))) clearSession();
    }
  }

  function startDashboardSync_() {
    if (dashboardSyncTimer_) return;
    dashboardSyncTimer_ = window.setInterval(() => {
      if (!document.hidden && navigator.onLine) syncDashboardSilently_();
    }, WMK_SYNC_INTERVAL_MS);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.user) syncDashboardSilently_(true);
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && state.user) syncDashboardSilently_(true);
  });
  window.addEventListener('online', () => { if (state.user) { syncDashboardSilently_(true); refreshWmkPaperStats_(true); } });
  window.addEventListener('offline', () => updateDashboardSyncIndicator_('ออฟไลน์ • แสดงข้อมูลล่าสุดที่โหลดไว้', true));

  async function loadDashboard(afterWrite = false) {
    const token = state.token;
    if (afterWrite) notifyDashboardChange_();
    await requestDashboard_(false, afterWrite);
    if (!token || state.token !== token) return;
    maybeOpenDeepLinkedDocument_();
    startDashboardSync_();
    if (!state.appSettings) {
      gasCall('getApplicationSettings', token)
        .then(settings => { if (token === state.token) state.appSettings = settings || state.appSettings; })
        .catch(() => {});
    }
  }

  function maybeOpenDeepLinkedDocument_() {
    if (state.deepLinkHandled || !state.pendingDocId || !state.user) return;
    const docId = state.pendingDocId;
    state.deepLinkHandled = true;
    state.pendingDocId = '';
    window.setTimeout(() => {
      const doc = findDoc(docId);
      if (doc) {
        const isActionDoc = (state.actionDocs || []).some((item) => item.docId === docId);
        if (isActionDoc) openWorkspace(docId, false);
        else openQuickDocumentViewer(docId);
      } else {
        Swal.fire('ไม่พบเอกสาร', 'เอกสารจากการแจ้งเตือนอาจถูกย้ายสถานะ หรือบัญชีนี้ไม่ได้เป็นผู้รับ กรุณาค้นหาจากเลขรับ', 'info');
      }
    }, 120);
  }

  function updateWmkClock_() {
    const node = document.getElementById('wmk-clock');
    if (node) node.textContent = new Intl.DateTimeFormat('th-TH', {timeZone:'Asia/Bangkok', dateStyle:'full', timeStyle:'short'}).format(new Date());
  }
  setInterval(updateWmkClock_, 30000);

  // Paper statistics are prepared server-side in small batches, never by blocking the dashboard.
  let wmkPaperSummary_ = null;
  let wmkPaperLastPoll_ = 0;
  let wmkPaperLoading_ = false;
  async function refreshWmkPaperStats_(force = false) {
    const counter = document.getElementById('wmk-paper-count');
    if (!state.token || !state.user || wmkPaperLoading_) return;
    if (!force && Date.now() - wmkPaperLastPoll_ < 60000) {
      if (counter && wmkPaperSummary_) counter.textContent = wmkPaperSummary_.complete ?
        `${wmkPaperSummary_.totalPages.toLocaleString('th-TH')} หน้า` : `ตรวจแล้ว ${wmkPaperSummary_.scannedFiles}/${wmkPaperSummary_.totalFiles}`;
      return;
    }
    wmkPaperLoading_ = true;
    wmkPaperLastPoll_ = Date.now();
    if (counter) counter.textContent = 'กำลังตรวจข้อมูล';
    try {
      wmkPaperSummary_ = await gasCall('wmkGetPaperStats', state.token);
      if (counter && counter.isConnected) counter.textContent = wmkPaperSummary_.complete ?
        `${wmkPaperSummary_.totalPages.toLocaleString('th-TH')} หน้า` : `ตรวจแล้ว ${wmkPaperSummary_.scannedFiles}/${wmkPaperSummary_.totalFiles}`;
    } catch (error) {
      if (counter && counter.isConnected) counter.textContent = 'ยังไม่มีสถิติ';
      console.warn('[WMK] paper summary:', error);
    } finally { wmkPaperLoading_ = false; }
  }
  function openWmkPaperStats_() {
    const info = wmkPaperSummary_;
    if (!info) {
      Swal.fire('กำลังตรวจข้อมูล', 'ยังไม่พบสถิติ กรุณาลองใหม่ภายหลัง', 'info');
      refreshWmkPaperStats_(true);
      return;
    }
    const pct = info.totalFiles ? Math.round(info.scannedFiles / info.totalFiles * 100) : 100;
    Swal.fire({
      title: '🌿 สถิติ PDF ทั้งระบบ',
      html: `<div class="wmk-paper-detail">
        <strong>${info.totalPages.toLocaleString('th-TH')} หน้า</strong>
        <p>ตรวจแล้ว ${info.scannedFiles.toLocaleString('th-TH')} / ${info.totalFiles.toLocaleString('th-TH')} ไฟล์ (${pct}%)</p>
        <div class="wmk-paper-progress"><span style="width:${pct}%"></span></div>
        <p>PDF.js ยืนยันแล้ว ${info.exactFiles.toLocaleString('th-TH')} ไฟล์ · ประเมินจากโครงสร้าง PDF ${info.estimatedFiles.toLocaleString('th-TH')} ไฟล์</p>
        <p>ไฟล์ที่ยังระบุจำนวนหน้าไม่ได้ ${info.unknownFiles.toLocaleString('th-TH')} ไฟล์</p>
        <p>ลดการใช้กระดาษโดยประมาณ ${info.totalPages.toLocaleString('th-TH')} แผ่น หากเอกสารที่นับได้ทดแทนการพิมพ์ 1 ชุด</p>
        <small>เป็นค่าประมาณตามจำนวนหน้าที่ตรวจพบ ไม่ใช่การวัดการพิมพ์จริง และอาจยังไม่ครอบคลุมไฟล์ที่ไม่รองรับ</small></div>`,
      confirmButtonText: 'ปิด', showDenyButton: isClericalUser() || isDocumentMaintenanceAdmin(),
      denyButtonText: 'ซิงก์ข้อมูล',
    }).then((r) => { if (r.isDenied) gasCall('wmkStartPaperSync',state.token,true).then(()=>refreshWmkPaperStats_(true)).catch(showError); });
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.auth = true;
