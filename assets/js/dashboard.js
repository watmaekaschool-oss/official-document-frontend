  function renderDashboard() {
    const isTeacher = normalizedRoleKey() === 'ครู';
    const isMaintenanceAdmin = isDocumentMaintenanceAdmin();
    const actionLabel = isClericalUser() ? 'งานรอดำเนินการ'
      : normalizedRoleKey() === 'รองผู้อำนวยการ' ? 'รอพิจารณา' : 'รอสั่งการ';
    const acknowledgedLabel = isTeacher ? 'รับทราบแล้ว' : 'มีผู้รับทราบแล้ว';
    root.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <div class="max-w-7xl mx-auto px-4 py-3 flex justify-between gap-4 items-center">
            <div class="brand-mark">
              <img class="brand-logo" src="${SCHOOL_LOGO_URL}" alt="โลโก้โรงเรียน">
              <div class="brand-copy"><div class="brand-title-main text-lg">ระบบสารบรรณ WMK</div><div class="brand-title-sub pixel-build" aria-label="Watmaeka school">${pixelTextMarkup('Watmaeka school')}</div></div>
              <nav class="wmk-school-shortcuts" aria-label="เว็บแอปโรงเรียนวัดแม่กะ">
                <a id="wmk-portal-btn" class="wmk-school-shortcut wmk-school-shortcut-portal" hidden style="display:none" aria-disabled="true" target="_blank" rel="noopener noreferrer" title="เปิด Wmk portal ในแท็บใหม่">
                  <img class="wmk-school-shortcut-logo" src="${SCHOOL_LOGO_URL}" alt="ตราโรงเรียนวัดแม่กะ" loading="lazy">
                  <span class="wmk-school-shortcut-copy"><strong>Wmk portal</strong><small>รวม webapp โรงเรียนวัดแม่กะ</small></span>
                  <span class="wmk-school-shortcut-arrow" aria-hidden="true">↗</span>
                </a>
                <a id="wmk-document-search-btn" class="wmk-school-shortcut wmk-school-shortcut-search" hidden style="display:none" aria-disabled="true" target="_blank" rel="noopener noreferrer" title="เปิดระบบค้นหาเอกสารในแท็บใหม่">
                  <span class="wmk-school-shortcut-icon" aria-hidden="true">⌕</span>
                  <span class="wmk-school-shortcut-copy"><strong>ระบบค้นหาเอกสาร</strong><small>ค้นหาเอกสารของโรงเรียน</small></span>
                  <span class="wmk-school-shortcut-arrow" aria-hidden="true">↗</span>
                </a>
              </nav>
              ${isClericalUser() ? '<button id="wmk-worklinks-btn" class="btn wmk-worklinks-header" type="button">🔗 ลิงค์งาน</button>' : ''}
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right hidden sm:block"><div class="font-semibold">${escapeHtml(state.user.name)}</div><div class="text-xs text-amber-100">${escapeHtml(state.user.role)}</div></div>
              <button id="wmk-paper-counter" class="wmk-paper-counter" type="button" title="สถิติการลดการใช้กระดาษ (ประมาณการ)">🌿 <span id="wmk-paper-count">— หน้า</span></button>

              <button id="settings-btn" class="settings-gear-btn" type="button" aria-label="การตั้งค่า" title="การตั้งค่า">⚙</button>
              <button id="logout-btn" class="btn bg-red-950/40 text-white">ออกจากระบบ</button>
            </div>
          </div>
        </header>

        <main class="max-w-7xl mx-auto px-4 py-6 wmk-v303-main ${localStorage.getItem('wmkSidebarCollapsed') === '1' ? 'wmk-sidebar-collapsed' : ''}">
          <section class="wmk-welcome" aria-label="ยินดีต้อนรับ">
            <div class="wmk-welcome-copy"><div class="wmk-welcome-small">ยินดีต้อนรับ 👋</div><strong>${escapeHtml(state.user.name || state.user.username || '')}</strong><div>ระบบสารบรรณอิเล็กทรอนิกส์ โรงเรียนวัดแม่กะ · ${escapeHtml(state.user.role || '')}</div></div>
            <a class="wmk-calendar" hidden style="display:none" aria-disabled="true" target="_blank" rel="noopener noreferrer" title="เปิดปฏิทินโรงเรียน"><span>📅 ปฏิทินโรงเรียน ↗</span><time id="wmk-clock"></time></a>
          </section>
          <section class="wmk-overview" aria-label="สรุปเอกสาร">
            ${!isMaintenanceAdmin && !isTeacher ? `<button type="button" class="wmk-overview-card wmk-stat-action" data-go-tab="${isTeacher ? 'inbox' : 'action'}"><span class="wmk-overview-icon">▤</span><span class="wmk-overview-copy"><small>${actionLabel}</small><strong>${isTeacher ? state.inboxDocs.length : state.actionDocs.length}</strong><em>รายการ</em></span><span class="wmk-overview-arrow">↗</span></button>` : ''}
            ${!isMaintenanceAdmin ? `<button type="button" class="wmk-overview-card wmk-stat-inbox" data-go-tab="inbox"><span class="wmk-overview-icon">✉</span><span class="wmk-overview-copy"><small>จดหมายเข้า</small><strong>${state.inboxDocs.length}</strong><em>รายการ</em></span><span class="wmk-overview-arrow">↗</span></button>` : ''}
            <button type="button" class="wmk-overview-card wmk-stat-all" data-go-tab="all"><span class="wmk-overview-icon">▥</span><span class="wmk-overview-copy"><small>จดหมายทั้งหมด</small><strong>${state.allDocs.length}</strong><em>รายการ</em></span><span class="wmk-overview-arrow">↗</span></button>
            <button type="button" class="wmk-overview-card wmk-stat-ack" data-go-tab="acknowledged"><span class="wmk-overview-icon">✓</span><span class="wmk-overview-copy"><small>${acknowledgedLabel}</small><strong>${state.acknowledgedDocs.length}</strong><em>รายการ</em></span><span class="wmk-overview-arrow">↗</span></button>
          </section>
          <aside class="wmk-dashboard-sidebar" aria-label="เมนูหลัก">
            <div class="wmk-sidebar-head-row">
              <div class="wmk-sidebar-user"><span class="wmk-sidebar-avatar">${escapeHtml((state.user.name || state.user.username || 'ผ').slice(0,1))}</span><span><strong>${escapeHtml(state.user.name || state.user.username || '')}</strong><small>${escapeHtml(state.user.role || '')}</small></span></div>
              <button id="wmk-sidebar-collapse-btn" class="wmk-sidebar-collapse-btn" type="button" aria-label="ย่อ/ขยายเมนูด้านข้าง" title="ย่อ/ขยายเมนูด้านข้าง" aria-expanded="${localStorage.getItem('wmkSidebarCollapsed') === '1' ? 'false' : 'true'}">⇄</button>
            </div>
            <button class="wmk-sidebar-home" type="button" id="wmk-sidebar-home">⌂ <span>หน้าแรก</span></button>
            <div class="wmk-sidebar-section-title">เมนูเอกสาร</div>
          <div class="dashboard-tabs-row">
            <div class="dashboard-tabs wmk-tabs flex gap-2 overflow-auto pb-1">
              ${!isTeacher && !isMaintenanceAdmin ? `<button class="tab-button ${state.tab === 'action' ? 'active' : ''}" data-tab="action">${actionLabel} (${state.actionDocs.length})</button>` : ''}
            ${!isMaintenanceAdmin ? `<button class="tab-button ${state.tab === 'inbox' ? 'active' : ''}" data-tab="inbox">จดหมายเข้า (${state.inboxDocs.length})</button>` : ''}
              <button class="tab-button ${state.tab === 'all' ? 'active' : ''}" data-tab="all">จดหมายทั้งหมด (${state.allDocs.length})</button>

              ${isClericalUser() ? '<button id="wmk-telegram-tab" class="tab-button" type="button">จัดการการแจ้งเตือน</button>' : ''}
              <button class="tab-button ${state.tab === 'acknowledged' ? 'active' : ''}" data-tab="acknowledged">${acknowledgedLabel} (${state.acknowledgedDocs.length})</button>
            </div>
          </div>
            <div class="wmk-sidebar-section-title">เครื่องมือ</div><button class="wmk-sidebar-tool" type="button" id="wmk-sidebar-download">⬇ <span>ดาวน์โหลดเอกสาร</span></button><div class="wmk-sidebar-footer">WMK Saraban <span>v.4.0.6</span></div>
          </aside>
          <div class="wmk-table-title wmk-v303-section-heading"><div><span class="wmk-v303-eyebrow">WMK SARABAN · DOCUMENT WORKSPACE</span><h2>${({action:actionLabel,inbox:'จดหมายเข้า',all:'จดหมายทั้งหมด',acknowledged:acknowledgedLabel,completed:'เอกสารเสร็จสิ้น',telegram:'จัดการการแจ้งเตือน'}[state.tab] || 'รายการเอกสาร')}</h2><p>จัดการหนังสือราชการตามสิทธิ์ของคุณ</p></div><span id="wmk-sync-indicator" class="wmk-sync-indicator">● พร้อมใช้งาน</span></div>
          <div class="wmk-v303-document-workspace"><div class="wmk-context-toolbar wmk-v303-toolbar flex flex-wrap items-center justify-between gap-3 mb-4">
            <div class="flex flex-wrap gap-2 items-stretch">
              ${isClericalUser() ? '<button id="upload-btn" class="btn btn-success">＋ นำเข้าหนังสือใหม่</button>' : ''}
              <button id="refresh-btn" class="btn btn-muted">↻ รีเฟรช</button>
              ${state.inboxDocs.some((doc) => {
                const own = (Array.isArray(doc.recipients) ? doc.recipients : []).find((item) => item.userId === state.user.userId);
                return own && !own.acknowledgedAt;
              }) ? '<button id="acknowledge-all-btn" class="btn btn-ack-all" type="button">✅ รับทราบทั้งหมด</button>' : ''}
              ${isClericalUser() ? '<button id="telegram-manual-btn" class="btn btn-primary" type="button">✈️ แจ้งเตือน Telegram</button>' : ''}


              <button id="calendar-sort-btn" class="btn calendar-sort-btn" type="button" aria-label="จัดเรียงเอกสารตามปฏิทิน" title="จัดเรียงตามปฏิทิน">📅 <span>จัดเรียงตามปฏิทิน</span></button>
            </div>
            <div class="flex gap-2 items-center">
              <input id="search-input" class="input w-64 max-w-full" placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง">
              <select id="doc-filter" class="input w-auto">
                <option value="all">ทั้งหมด</option>
                <option value="unread">ยังไม่รับทราบ</option>
                <option value="read">รับทราบแล้ว</option>
                <option value="incomplete">รับทราบยังไม่ครบ</option>
                <option value="complete">รับทราบครบ</option>
              </select>
            </div>
          </div>
          <div id="wmk-ack-progress" role="status" aria-live="polite" hidden></div>
          <div id="calendar-active-filter"></div>
          <div class="wmk-v303-list-heading"><div><b>รายการหนังสือราชการ</b><small>เลือกหนังสือเพื่อดูรายละเอียดหรือดำเนินงานตามสิทธิ์</small></div><span class="wmk-v303-live-dot">● อัปเดตข้อมูลอัตโนมัติ</span></div>
          <div class="card table-wrap wmk-smart-table-wrap wmk-v303-table-wrap"><table class="data-table wmk-smart-table wmk-v303-table" aria-label="รายการเอกสารราชการ"><thead><tr><th>เลขรับ</th><th>เรื่อง / หน่วยงานผู้ส่ง</th><th>สถานะเอกสาร</th><th>คำสั่ง</th></tr></thead><tbody id="document-tbody"></tbody></table></div>
          <div id="document-pagination" class="document-pagination" aria-label="แบ่งหน้ารายการเอกสาร"></div></div>
        </main>
      </div>`;

    document.documentElement.dataset.frontendVersion = FRONTEND_BUILD_VERSION;

    updateWmkClock_();
    document.getElementById('logout-btn').onclick = async () => {
      const token = state.token;
      clearSession();
      try { await gasCall('logout', token); } catch (_) {}
    };
    document.getElementById('refresh-btn').onclick = () => syncDashboardSilently_(true);
    document.getElementById('wmk-sidebar-home')?.addEventListener('click', () => {
      state.tab = normalizedRoleKey() === 'ครู' ? 'inbox' : (isDocumentMaintenanceAdmin() ? 'all' : 'action');
      state.documentPage = 1;
      renderDashboard();
    });
    document.getElementById('wmk-sidebar-collapse-btn')?.addEventListener('click', () => {
      const mainEl = document.querySelector('.wmk-v303-main');
      if (!mainEl) return;
      const collapsed = mainEl.classList.toggle('wmk-sidebar-collapsed');
      localStorage.setItem('wmkSidebarCollapsed', collapsed ? '1' : '0');
      document.getElementById('wmk-sidebar-collapse-btn')?.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
    document.querySelectorAll('[data-go-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        state.tab = button.dataset.goTab;
        state.documentPage = 1;
        renderDashboard();
      });
    });
    const acknowledgeAllBtn = document.getElementById('acknowledge-all-btn');
    if (acknowledgeAllBtn) acknowledgeAllBtn.onclick = acknowledgeAllPendingDocuments;
    document.getElementById('wmk-sidebar-download')?.addEventListener('click', openDownloadCenter);
    document.getElementById('settings-btn').onclick = openSettingsPanel;
    document.getElementById('wmk-paper-counter')?.addEventListener('click', openWmkPaperStats_);
    refreshWmkPaperStats_();


    const uploadBtn = document.getElementById('upload-btn');
    if (uploadBtn) uploadBtn.onclick = openUploadModal;
    document.getElementById('telegram-manual-btn')?.addEventListener('click', openTelegramManualModalLegacy);
    const documentManageBtn = document.getElementById('document-manage-btn');
    if (documentManageBtn) documentManageBtn.onclick = openDocumentManagementMenu;
    document.getElementById('wmk-worklinks-btn')?.addEventListener('click', openWorkLinksModal);
    const telegramTab=document.getElementById('wmk-telegram-tab');
    if(telegramTab) { telegramTab.classList.toggle('active',state.tab==='telegram'); telegramTab.onclick=()=>{state.tab='telegram';state.documentPage=1;renderDashboard();}; }
    document.getElementById('calendar-sort-btn').onclick = openCalendarSortModal;
    document.querySelectorAll('[data-tab]').forEach((button) => {
      button.onclick = () => {
        state.tab = button.dataset.tab;
        state.documentPage = 1;
            renderDashboard();
      };
    });
    const debouncedSearchRender_ = debounce_(() => { state.documentPage = 1; renderDocumentRows(); }, 160);
    document.getElementById('search-input').addEventListener('input', debouncedSearchRender_);
    document.getElementById('doc-filter').addEventListener('change', () => { state.documentPage = 1; renderDocumentRows(); });
    bindDocumentTableEvents_();
    const mainNode = document.querySelector('.app-shell main');
    if (mainNode) mainNode.dataset.activeTab = state.tab;
    if (state.tab === 'telegram' && isClericalUser()) {
      const main=document.querySelector('.app-shell main');
      main?.classList.add('wmk-notification-mode');
      openTelegramManualModal(true);
    } else {
      renderDocumentRows();
    }
  }

  function currentDocuments() {
    if (state.tab === 'action') return state.actionDocs;
    if (state.tab === 'inbox') return state.inboxDocs;
    if (state.tab === 'acknowledged') return state.acknowledgedDocs;
    if (state.tab === 'completed') return state.completedDocs;
    return state.allDocs;
  }


  function receiveNumberParts(value) {
    const match = String(value || '').trim().replace(/^'/, '').match(/^(\d+)\s*\/\s*(\d{4})$/);
    if (!match) return { valid: false, number: -1, year: -1 };
    return { valid: true, number: Number(match[1]), year: Number(match[2]) };
  }

  function sortDocumentsByReceiveNumberDesc(documents) {
    return [...(documents || [])].sort((a, b) => {
      const left = a._recvParts || receiveNumberParts(a.recvNo);
      const right = b._recvParts || receiveNumberParts(b.recvNo);
      if (left.valid !== right.valid) return right.valid ? 1 : -1;
      if (left.year !== right.year) return right.year - left.year;
      if (left.number !== right.number) return right.number - left.number;
      const bTs = b._ts != null ? b._ts : (new Date(b.updatedAt || b.createdAt || 0).getTime() || 0);
      const aTs = a._ts != null ? a._ts : (new Date(a.updatedAt || a.createdAt || 0).getTime() || 0);
      return bTs - aTs;
    });
  }


  function bangkokDateParts_(value) {
    const date = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) return null;
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map = {};
    parts.forEach((part) => { if (part.type !== 'literal') map[part.type] = part.value; });
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      key: `${map.year}-${map.month}-${map.day}`,
      monthKey: `${map.year}-${map.month}`,
    };
  }

  function currentMonthCalendarFilter_() {
    const parts = bangkokDateParts_(new Date()) || { year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
    return { mode: 'month', year: parts.year, month: parts.month };
  }

  function addUtcDaysToYmd_(ymd, delta) {
    const match = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + Number(delta || 0)));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function weekRangeFromYmd_(ymd) {
    const match = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    const day = d.getUTCDay() || 7; // Monday=1 ... Sunday=7
    const start = addUtcDaysToYmd_(ymd, 1 - day);
    const end = addUtcDaysToYmd_(start, 6);
    return { start, end };
  }

  function filterDocumentsByCalendar_(documents) {
    const docs = [...(documents || [])];
    if (state.tab !== 'all') return docs;
    const filter = state.calendarFilter;
    if (!filter) return docs;
    return docs.filter((doc) => {
      const parts = bangkokDateParts_(doc.createdAt || doc.updatedAt);
      if (!parts) return false;
      if (filter.mode === 'year') return parts.year === Number(filter.year);
      if (filter.mode === 'week') {
        const range = weekRangeFromYmd_(filter.anchor);
        return !!range && parts.key >= range.start && parts.key <= range.end;
      }
      return parts.year === Number(filter.year) && parts.month === Number(filter.month);
    });
  }

  function thaiMonthName_(month) {
    return ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'][Number(month) - 1] || '';
  }

  function calendarFilterLabel_() {
    const filter = state.calendarFilter || currentMonthCalendarFilter_();
    if (filter.mode === 'year') return `รายปี พ.ศ. ${Number(filter.year) + 543}`;
    if (filter.mode === 'week') {
      const range = weekRangeFromYmd_(filter.anchor);
      if (!range) return 'รายสัปดาห์';
      const [sy, sm, sd] = range.start.split('-').map(Number);
      const [ey, em, ed] = range.end.split('-').map(Number);
      return `รายสัปดาห์ ${sd} ${thaiMonthName_(sm)} ${sy + 543} – ${ed} ${thaiMonthName_(em)} ${ey + 543}`;
    }
    return `รายเดือน ${thaiMonthName_(filter.month)} ${Number(filter.year) + 543}`;
  }

  function renderCalendarActiveFilter_() {
    const host = document.getElementById('calendar-active-filter');
    if (!host) return;
    if (state.tab !== 'all') {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = `<div class="calendar-filter-chip"><span>📅 ${escapeHtml(calendarFilterLabel_())}</span><button id="calendar-change-filter" type="button">เปลี่ยนช่วง</button></div>`;
    document.getElementById('calendar-change-filter')?.addEventListener('click', openCalendarSortModal);
  }

  async function openCalendarSortModal() {
    const allDocs = state.allDocs || [];
    const years = Array.from(new Set(allDocs.map((doc) => bangkokDateParts_(doc.createdAt || doc.updatedAt)?.year).filter(Boolean))).sort((a, b) => b - a);
    const nowParts = bangkokDateParts_(new Date());
    if (nowParts && !years.includes(nowParts.year)) years.unshift(nowParts.year);
    const current = state.calendarFilter || currentMonthCalendarFilter_();
    const defaultAnchor = current.mode === 'week' && current.anchor ? current.anchor : (nowParts?.key || new Date().toISOString().slice(0, 10));
    const defaultMonth = `${Number(current.year || nowParts.year)}-${String(Number(current.month || nowParts.month)).padStart(2, '0')}`;
    const defaultYear = Number(current.year || nowParts.year);
    let selectedMode = current.mode || 'month';

    const result = await Swal.fire({
      title: '📅 จัดเรียงตามปฏิทิน',
      html: `<div class="calendar-sort-dialog">
        <div class="calendar-mode-buttons">
          <button type="button" data-calendar-mode="week">รายสัปดาห์</button>
          <button type="button" data-calendar-mode="month">รายเดือน</button>
          <button type="button" data-calendar-mode="year">รายปี</button>
        </div>
        <div id="calendar-sort-input-host"></div>
        <p class="calendar-sort-note">เอกสารจะอ้างอิงวันที่ลงรับ และจดหมายทั้งหมดจะแสดงรายเดือนเป็นค่าเริ่มต้น</p>
      </div>`,
      showCancelButton: true,
      confirmButtonText: 'แสดงเอกสาร',
      cancelButtonText: 'ยกเลิก',
      didOpen: () => {
        const popup = Swal.getPopup();
        const host = popup.querySelector('#calendar-sort-input-host');
        const buttons = [...popup.querySelectorAll('[data-calendar-mode]')];
        const renderInput = () => {
          buttons.forEach((button) => button.classList.toggle('active', button.dataset.calendarMode === selectedMode));
          if (selectedMode === 'week') {
            host.innerHTML = `<label>เลือกวันที่ในสัปดาห์<input id="calendar-week-anchor" type="date" class="input" value="${escapeHtml(defaultAnchor)}"></label>`;
          } else if (selectedMode === 'year') {
            host.innerHTML = `<label>เลือกปี<select id="calendar-year" class="input">${years.map((year) => `<option value="${year}" ${year === defaultYear ? 'selected' : ''}>พ.ศ. ${year + 543}</option>`).join('')}</select></label>`;
          } else {
            host.innerHTML = `<label>เลือกเดือน<input id="calendar-month" type="month" class="input" value="${escapeHtml(defaultMonth)}"></label>`;
          }
        };
        buttons.forEach((button) => button.addEventListener('click', () => {
          selectedMode = button.dataset.calendarMode;
          renderInput();
        }));
        renderInput();
      },
      preConfirm: () => {
        const popup = Swal.getPopup();
        if (selectedMode === 'week') {
          const anchor = popup.querySelector('#calendar-week-anchor')?.value || '';
          if (!anchor) {
            Swal.showValidationMessage('กรุณาเลือกวันที่');
            return false;
          }
          return { mode: 'week', anchor };
        }
        if (selectedMode === 'year') {
          return { mode: 'year', year: Number(popup.querySelector('#calendar-year')?.value || defaultYear) };
        }
        const monthValue = popup.querySelector('#calendar-month')?.value || '';
        const match = monthValue.match(/^(\d{4})-(\d{2})$/);
        if (!match) {
          Swal.showValidationMessage('กรุณาเลือกเดือน');
          return false;
        }
        return { mode: 'month', year: Number(match[1]), month: Number(match[2]) };
      },
    });
    if (!result.isConfirmed || !result.value) return;
    state.calendarFilter = result.value;
    state.tab = 'all';
    state.documentPage = 1;
    renderDashboard();
  }

  function renderDocumentPagination_(totalCount) {
    const host = document.getElementById('document-pagination');
    if (!host) return;
    const pageSize = Number(state.displaySettings?.pageSize || 25);
    const totalPages = Math.max(1, Math.ceil(Number(totalCount || 0) / pageSize));
    state.documentPage = Math.max(1, Math.min(totalPages, Number(state.documentPage || 1)));
    if (totalPages <= 1) {
      host.innerHTML = totalCount ? `<span class="pagination-info">แสดง ${totalCount} รายการ</span>` : '';
      return;
    }
    const visible = [];
    const start = Math.max(1, state.documentPage - 2);
    const end = Math.min(totalPages, state.documentPage + 2);
    for (let page = start; page <= end; page += 1) visible.push(page);
    host.innerHTML = `<button type="button" class="btn-page" data-doc-page="${state.documentPage - 1}" ${state.documentPage <= 1 ? 'disabled' : ''}>← ก่อนหน้า</button>
      ${visible.map((page) => `<button type="button" class="btn-page ${page === state.documentPage ? 'active' : ''}" data-doc-page="${page}">${page}</button>`).join('')}
      <button type="button" class="btn-page" data-doc-page="${state.documentPage + 1}" ${state.documentPage >= totalPages ? 'disabled' : ''}>ถัดไป →</button>
      <span class="pagination-info">หน้า ${state.documentPage}/${totalPages} · ${totalCount} รายการ</span>`;
    host.querySelectorAll('[data-doc-page]').forEach((button) => {
      button.onclick = () => {
        const page = Number(button.dataset.docPage);
        if (!Number.isFinite(page) || page < 1 || page > totalPages) return;
        state.documentPage = page;
        renderDocumentRows();
        document.querySelector('.table-wrap')?.scrollIntoView({ behavior: state.displaySettings?.reducedMotion ? 'auto' : 'smooth', block: 'start' });
      };
    });
  }

  function acknowledgementButtonClass(doc) {
    const circular = doc?.dispatchMode === 'เวียนคณะครู' || doc?.dispatchType === 'เวียนคณะครู';
    const urgent = doc?.priority === 'ด่วน';
    if (circular && urgent) return 'ack-btn-circular-urgent';
    if (circular) return 'ack-btn-circular';
    if (urgent) return 'ack-btn-urgent';
    return 'ack-btn-normal';
  }

  function renderDocumentRows() {
    paintAckProgress_();
    const tbody = document.getElementById('document-tbody');
    if (!tbody) return;
    const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
    const filter = document.getElementById('doc-filter')?.value || 'all';
    let sourceDocs = currentDocuments();
    sourceDocs = sortDocumentsByReceiveNumberDesc(filterDocumentsByCalendar_(sourceDocs));
    renderCalendarActiveFilter_();
    let docs = sourceDocs.filter((doc) => {
      const text = doc._searchText || `${doc.recvNo} ${doc.subject} ${doc.fromSender} ${doc.status} ${doc.operationMode || ''} ${doc.priority || ''} ${doc.dispatchMode || ''}`.toLowerCase();
      if (query && !text.includes(query)) return false;
      const ownRecipient = (Array.isArray(doc.recipients) ? doc.recipients : []).find((item) => item.userId === state.user.userId);
      if (filter === 'unread') return ownRecipient ? !ownRecipient.acknowledgedAt : doc.ackCount < doc.recipientCount;
      if (filter === 'read') return ownRecipient ? !!ownRecipient.acknowledgedAt : false;
      if (filter === 'incomplete') return doc.recipientCount > 0 && doc.ackCount < doc.recipientCount;
      if (filter === 'complete') return doc.recipientCount > 0 && doc.ackCount === doc.recipientCount;
      return true;
    });
    const totalFiltered = docs.length;
    renderDocumentPagination_(totalFiltered);
    if (!docs.length) {
      tbody.innerHTML = '<tr class="wmk-empty-row"><td colspan="4"><div class="wmk-empty-document-state"><span aria-hidden="true">📂</span><strong>ไม่มีเอกสารในรายการนี้</strong><small>ลองเปลี่ยนตัวกรองหรือค้นหาด้วยคำอื่น</small></div></td></tr>';
      return;
    }
    const pageSize = Number(state.displaySettings?.pageSize || 25);
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    state.documentPage = Math.max(1, Math.min(totalPages, Number(state.documentPage || 1)));
    docs = docs.slice((state.documentPage - 1) * pageSize, state.documentPage * pageSize);
    try {
    const queueIds = new Set(state.actionDocs.map(item => item.docId));
    tbody.innerHTML = docs.map((doc) => {
      const isAckComplete = Number(doc.recipientCount || 0) > 0 && Number(doc.ackCount || 0) >= Number(doc.recipientCount || 0);
      const showAckCompletionColor = ['inbox', 'acknowledged', 'completed', 'all'].includes(state.tab);
      const ackStatusClass = showAckCompletionColor
        ? (isAckComplete ? 'text-green-600 font-bold' : 'text-red-600 font-bold')
        : 'text-slate-600';
      const completionCount = Number(doc.completionCount || 0);
      const recipientCount = Number(doc.recipientCount || 0);
      const recipientText = recipientCount
        ? `<button class="text-xs ${ackStatusClass} underline ack-status-btn" data-doc-id="${escapeHtml(doc.docId)}">รับทราบ ${doc.ackCount}/${recipientCount}</button>`
        : '';
      const ownRecipient = (Array.isArray(doc.recipients) ? doc.recipients : []).find((item) => item.userId === state.user.userId);
      const ackButton = state.tab === 'inbox' && ownRecipient && !ownRecipient.acknowledgedAt
        ? `<button class="btn text-xs acknowledge-btn ${acknowledgementButtonClass(doc)}" data-doc-id="${escapeHtml(doc.docId)}">รับทราบ</button>` : '';
      // Completion workflow retired; acknowledgement remains available.

      const priorityBadge = doc.priority === 'ด่วน' ? '<span class="badge badge-urgent">ด่วน</span>' : '<span class="badge badge-normal">ปกติ</span>';
      const circularBadge = doc.dispatchMode === 'เวียนคณะครู' || doc.dispatchType === 'เวียนคณะครู'
        ? '<span class="badge badge-circular">เวียนคณะครู</span>' : '';
      const readButton = `<button class="btn btn-muted text-xs view-doc-btn quick-view-btn" data-doc-id="${escapeHtml(doc.docId)}">📄 เปิดอ่าน</button>`;
      const inQueue = queueIds.has(doc.docId);
      const actionLabel = isClericalUser() && doc.status === 'รอธุรการจ่ายเรื่องให้ผู้รับ'
        ? 'จ่ายหนังสือ' : 'ประทับตรา / จัดการ';
      const actionButton = isDocumentMaintenanceAdmin()
        ? `<button class="btn btn-admin-edit text-xs admin-edit-doc-btn" data-doc-id="${escapeHtml(doc.docId)}">✏️ แก้ไขเอกสาร</button>${readButton}`
        : (inQueue && normalizedRoleKey() !== 'ครู'
          ? `<button class="btn btn-primary text-xs action-doc-btn" data-doc-id="${escapeHtml(doc.docId)}">${actionLabel}</button>${readButton}`
          : readButton);
      const replaceButton = ''; // WMK V6: PDF replacement retired; attachment merging retained.
      const reminderButton = isClericalUser() && recipientCount
        ? `<button class="btn btn-reminder text-xs reminder-doc-btn" data-doc-id="${escapeHtml(doc.docId)}">🔔 ส่งการแจ้งเตือน</button>`
        : '';
      // The same four-tab data and backend handlers power desktop rows and mobile compact cards.
      // Secondary actions retain their original class names and are wired below.
      const actionExtras = `${reminderButton}${replaceButton}<button type="button" class="btn btn-purple text-xs attachment-btn" data-doc-id="${escapeHtml(doc.docId)}">📎 ไฟล์แนบ / รวม PDF (${(doc.attachments || []).length})</button>`;
      const statusBadges = `<span class="badge">${escapeHtml(doc.status)}</span>${operationBadge(doc.operationMode)}${doc.recipientCount ? priorityBadge : ''}${circularBadge}`;
      return `<tr class="wmk-document-row wmk-smart-row" data-document-receive="${escapeHtml(doc.recvNo)}">
        <td class="wmk-smart-number"><span class="wmk-v303-file-symbol" aria-hidden="true">▤</span><strong>${escapeHtml(doc.recvNo)}</strong></td>
        <td class="wmk-smart-description"><div class="wmk-smart-subject" title="${escapeHtml(doc.subject)}">${escapeHtml(doc.subject)}</div><div class="wmk-smart-meta"><span class="wmk-v303-sender">จาก: ${escapeHtml(doc.fromSender)}</span><span>📎 ${(doc.attachments || []).length} ไฟล์</span></div></td>
        <td class="wmk-smart-status"><div class="wmk-smart-badges">${statusBadges}</div><div class="wmk-smart-ack">${recipientText}</div></td>
        <td class="wmk-document-actions-cell"><div class="wmk-smart-action-area"><div class="wmk-smart-primary">${actionButton}${ackButton}</div><details class="wmk-smart-more"><summary aria-label="คำสั่งเพิ่มเติมของเอกสาร ${escapeHtml(doc.recvNo)}">⋯ <span>เพิ่มเติม</span></summary><div class="wmk-smart-more-panel">${actionExtras}</div></details></div></td>
      </tr>`;
    }).join('');
    } catch (renderError) {
      console.error('[WMK] document row rendering failed', renderError);
      tbody.innerHTML = '<tr><td colspan="4" class="text-center py-8">ไม่สามารถแสดงรายการเอกสารได้ กรุณาตรวจสอบ Console และแจ้งผู้ดูแลระบบ</td></tr>';
      return;
    }

    paintAckProgress_();
    // V10.16: Event delegation on #document-tbody (bound once per renderDashboard)
  }

  function bindDocumentTableEvents_() {
    const tbody = document.getElementById('document-tbody');
    if (!tbody || tbody.dataset.wmkBound === '1') return;
    tbody.dataset.wmkBound = '1';

    tbody.addEventListener('toggle', (event) => {
      const menu = event.target;
      if (!menu || !menu.classList?.contains('wmk-smart-more') || !menu.open) return;
      tbody.querySelectorAll('.wmk-smart-more[open]').forEach((other) => {
        if (other !== menu) other.open = false;
      });
    }, true);

    tbody.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button || !tbody.contains(button)) return;
      const parentMenu = button.closest('.wmk-smart-more');
      if (parentMenu) parentMenu.open = false;
      if (!button.dataset.docId) return;
      if (button.classList.contains('action-doc-btn')) return openWorkspace(button.dataset.docId, true);
      if (button.classList.contains('admin-edit-doc-btn')) return openSystemAdminDocumentEditor(button.dataset.docId);
      if (button.classList.contains('view-doc-btn')) return openQuickDocumentViewer(button.dataset.docId);
      if (button.classList.contains('acknowledge-btn')) return acknowledge(button.dataset.docId);
      if (button.classList.contains('ack-status-btn')) return showAckStatus(button.dataset.docId);
      if (button.classList.contains('attachment-btn')) return openAttachments(button.dataset.docId);
      if (button.classList.contains('reminder-doc-btn')) return Swal.fire('ยกเลิกแล้ว', 'ใช้การแจ้งเตือน Telegram จากแท็บธุรการ', 'info');
    });

    tbody.addEventListener('focusin', (event) => {
      const btn = event.target.closest('.view-doc-btn');
      if (btn?.dataset?.docId) prefetchDocumentFile_(btn.dataset.docId);
    });

    tbody.addEventListener('touchstart', (event) => {
      const btn = event.target.closest('.view-doc-btn');
      if (btn?.dataset?.docId) prefetchDocumentFile_(btn.dataset.docId);
    }, { passive: true });
  }


  function findDoc(docId) {
    return docByIdMap_.get(docId) || [...state.actionDocs, ...state.inboxDocs, ...state.acknowledgedDocs, ...state.completedDocs, ...state.allDocs].find((doc) => doc.docId === docId);
  }


  const MAX_CLIENT_PDF_BYTES = 15 * 1024 * 1024;

  function selectedFiles(input) {
    return [...(input?.files || [])];
  }

  function validatePdfFiles(files, requireAtLeastOne = true) {
    const list = [...(files || [])];
    if (requireAtLeastOne && !list.length) throw new Error('กรุณาเลือกไฟล์ PDF อย่างน้อย 1 ไฟล์');
    list.forEach((file) => {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (!isPdf) throw new Error(`ไฟล์ ${file.name || '-'} ไม่ใช่ PDF`);
      if (Number(file.size || 0) <= 0) throw new Error(`ไฟล์ ${file.name || '-'} ว่างเปล่า`);
      if (Number(file.size || 0) > MAX_CLIENT_PDF_BYTES) throw new Error(`ไฟล์ ${file.name || '-'} มีขนาดเกิน 15 MB`);
    });
    return list;
  }

  function renderPdfSelection(input, host, prefixText = '') {
    if (!host) return;
    const files = selectedFiles(input);
    if (!files.length) {
      host.innerHTML = '<span class="text-slate-400">ยังไม่ได้เลือกไฟล์</span>';
      return;
    }
    host.innerHTML = `${prefixText ? `<div class="merge-prefix-note">${escapeHtml(prefixText)}</div>` : ''}<ol class="pdf-order-list">${files.map((file, index) => `<li><b>${index + 1}.</b><span>${escapeHtml(file.name)}</span><small>${(file.size / (1024 * 1024)).toFixed(2)} MB</small></li>`).join('')}</ol>`;
  }

  async function mergePdfFiles(files, options = {}) {
    const list = validatePdfFiles(files);
    const output = await PDFLib.PDFDocument.create();
    let pageCount = 0;

    const appendBytes = async (bytes, label) => {
      let source;
      try {
        source = await PDFLib.PDFDocument.load(bytes);
      } catch (error) {
        throw new Error(`ไม่สามารถเปิด PDF ${label || ''} ได้ อาจมีรหัสผ่านหรือไฟล์เสีย`);
      }
      const indices = source.getPageIndices();
      if (!indices.length) throw new Error(`PDF ${label || ''} ไม่มีหน้าเอกสาร`);
      const pages = await output.copyPages(source, indices);
      pages.forEach((page) => output.addPage(page));
      pageCount += pages.length;
    };

    if (options.prependBase64) {
      await appendBytes(base64ToUint8Array(options.prependBase64), options.prependLabel || 'เอกสารหลัก');
    }

    for (const file of list) {
      await appendBytes(new Uint8Array(await file.arrayBuffer()), file.name);
    }

    const mergedBytes = await output.save({ useObjectStreams: true });
    if (mergedBytes.length > MAX_CLIENT_PDF_BYTES) {
      throw new Error(`ไฟล์ที่รวมแล้วมีขนาด ${(mergedBytes.length / (1024 * 1024)).toFixed(2)} MB เกินขีดจำกัด 15 MB กรุณาลดจำนวนหรือบีบอัดไฟล์ก่อน`);
    }
    const name = String(options.fileName || `รวมเอกสาร-${Date.now()}.pdf`).replace(/[\\/:*?"<>|]/g, '_');
    return {
      file: new File([mergedBytes], name, { type: 'application/pdf', lastModified: Date.now() }),
      pageCount,
      size: mergedBytes.length,
    };
  }

  function buildFileUploadForm(fileFieldName, file, fields = {}) {
    if (typeof DataTransfer === 'undefined') {
      throw new Error('เบราว์เซอร์นี้ไม่รองรับการเตรียมไฟล์ กรุณาเปิดด้วย Google Chrome รุ่นปัจจุบัน');
    }
    const form = document.createElement('form');
    form.className = 'hide';
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value == null ? '' : String(value);
      form.appendChild(input);
    });
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.name = fileFieldName;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    form.appendChild(fileInput);
    document.body.appendChild(form);
    return form;
  }

  async function uploadFileForm(functionName, fileFieldName, file, fields) {
    if (functionName === 'uploadNewDocument') {
      // Some image exporters send a valid .pdf with an empty/generic MIME type.
      // Preserve the bytes, and never relabel a raw image as a PDF.
      const head = await file.slice(0, 1024).text();
      if (!head.includes('%PDF-')) throw new Error('ไม่พบส่วนหัว PDF กรุณาตรวจสอบไฟล์ที่แปลงจากภาพ');
      if (file.type !== 'application/pdf') {
        if (file.type && file.type !== 'application/octet-stream') throw new Error('ชนิดไฟล์ไม่ตรงกับ PDF');
        file = new File([file], file.name, {type:'application/pdf', lastModified:file.lastModified});
      }
    }
    const form = buildFileUploadForm(fileFieldName, file, fields);
    try {
      return await gasCall(functionName, form);
    } finally {
      form.remove();
    }
  }

  async function uploadAttachmentFile(docId, file) {
    return uploadFileForm('uploadAttachment', 'attachmentFile', file, {
      sessionToken: state.token,
      docId,
    });
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.dashboard = true;
