'use strict';
  window.OFFICIAL_DOC_APP_STARTED = false;
  window.OFFICIAL_DOC_BOOT_ERROR = null;
  // Heavy document libraries are loaded only when the related feature is opened.
  // This keeps the login/dashboard startup path free of PDF parsing and ZIP code.
  const WMK_LAZY_LIBRARIES_ = Object.freeze({
    pdfjs: {
      src: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      globalName: 'pdfjsLib',
      afterLoad: function (lib) {
        if (lib && lib.GlobalWorkerOptions && !lib.GlobalWorkerOptions.workerSrc) {
          lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
      },
    },
    pdfLib: { src: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', globalName: 'PDFLib' },
    html2canvas: { src: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', globalName: 'html2canvas' },
    interact: { src: 'https://cdn.jsdelivr.net/npm/interactjs/dist/interact.min.js', globalName: 'interact' },
    jszip: { src: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', globalName: 'JSZip' },
  });
  const wmkLazyLibraryPromises_ = new Map();

  window.wmkEnsureLibraries = function (names) {
    const requested = Array.isArray(names) ? names : [names];
    return Promise.all(requested.map(function (name) {
      const config = WMK_LAZY_LIBRARIES_[name];
      if (!config) return Promise.reject(new Error('ไม่รู้จักไลบรารีที่ร้องขอ: ' + name));
      if (window[config.globalName]) return Promise.resolve(window[config.globalName]);
      if (wmkLazyLibraryPromises_.has(name)) return wmkLazyLibraryPromises_.get(name);

      const promise = new Promise(function (resolve, reject) {
        const script = document.createElement('script');
        script.src = config.src;
        script.async = true;
        script.onload = function () {
          const library = window[config.globalName];
          if (!library) {
            wmkLazyLibraryPromises_.delete(name);
            script.remove();
            reject(new Error('โหลดไลบรารีไม่สำเร็จ: ' + name));
            return;
          }
          try {
            if (typeof config.afterLoad === 'function') config.afterLoad(library);
            resolve(library);
          } catch (error) {
            wmkLazyLibraryPromises_.delete(name);
            reject(error);
          }
        };
        script.onerror = function () {
          wmkLazyLibraryPromises_.delete(name);
          script.remove();
          reject(new Error('ไม่สามารถดาวน์โหลดไลบรารี ' + name + ' ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่'));
        };
        document.head.appendChild(script);
      });
      wmkLazyLibraryPromises_.set(name, promise);
      return promise;
    }));
  };

  function debounce_(fn, waitMs = 160) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), waitMs);
    };
  }

  /** Read UI preferences without making storage availability a startup requirement. */
  function readSidebarCollapsed_() {
    try { return localStorage.getItem('wmkSidebarCollapsed') === '1'; }
    catch (_) { return false; }
  }
  function writeSidebarCollapsed_(collapsed) {
    try { localStorage.setItem('wmkSidebarCollapsed', collapsed ? '1' : '0'); }
    catch (_) { /* Preference only; navigation remains usable. */ }
  }

  let docByIdMap_ = new Map();
  function indexDocuments_(lists) {
    const nextMap = new Map();
    lists.forEach((list) => {
      (list || []).forEach((doc) => {
        if (!doc) return;
        if (!doc._searchText) {
          doc._searchText = `${doc.recvNo || ''} ${doc.subject || ''} ${doc.fromSender || ''} ${doc.status || ''} ${doc.operationMode || ''} ${doc.priority || ''} ${doc.dispatchMode || ''}`.toLowerCase();
        }
        if (!doc._recvParts) {
          doc._recvParts = receiveNumberParts(doc.recvNo);
        }
        if (doc._ts == null) {
          doc._ts = new Date(doc.updatedAt || doc.createdAt || 0).getTime() || 0;
        }
        if (doc.docId && !nextMap.has(doc.docId)) nextMap.set(doc.docId, doc);
      });
    });
    docByIdMap_ = nextMap;
  }

  const SCHOOL_LOGO_URL = 'https://i.postimg.cc/k4TFzHPQ/Screenshot-2026-06-16-150410.png';
  const FRONTEND_BUILD_VERSION = 'v4.1.0-batch1';

  // v3.0.1: One fixed, accessible school-wide theme. Old local color choices are deliberately ignored.
  const DEFAULT_DISPLAY_SETTINGS = Object.freeze({
    preset: 'wmk-pearl-red', primary: '#E31837', secondary: '#FFFFFF',
    fontScale: 1, reducedMotion: false, highContrast: false,
    backgroundEnabled: false, backgroundUrl: '', backgroundOpacity: 0, pageSize: 25,
  });




  // 3.9.4 — cache PDF สำหรับเปิดเอกสารแบบด่วน
  const quickPdfCache = new Map();
  const quickPdfPrefetch = new Map();
  const QUICK_PDF_CACHE_LIMIT = 2;

  function invalidateQuickFiles_() {
    quickPdfCache.clear();
    quickPdfPrefetch.clear();
    wmkRecordedPageCounts_.clear();
  }

  function pdfRevision_(doc) {
    return JSON.stringify([doc?.currentFileId, doc?.updatedAt, doc?.acknowledgementVersion]);
  }

  function quickFileRequest_(docId) {
    const token = state.token;
    const revision = pdfRevision_(findDoc(docId));
    const cached = quickPdfCache.get(docId);
    if (cached?.token === token && cached.revision === revision) return Promise.resolve(cached.result);
    quickPdfCache.delete(docId);
    const pending = quickPdfPrefetch.get(docId);
    if (pending?.token === token && pending.revision === revision) return pending.promise;
    const job = { token, revision };
    quickPdfPrefetch.set(docId, job);
    job.promise = gasCall('getDocumentFileFast', token, docId).then(result => {
      if (token !== state.token || quickPdfPrefetch.get(docId) !== job ||
          revision !== pdfRevision_(findDoc(docId))) {
        throw new Error('เอกสารเปลี่ยนแปลงแล้ว กรุณาเปิดใหม่');
      }
      if (!result?.file?.base64) throw new Error('ไม่พบข้อมูล PDF');
      if (result.document && pdfRevision_(result.document) === revision) {
        quickPdfCache.set(docId, { token, revision, result });
        while (quickPdfCache.size > QUICK_PDF_CACHE_LIMIT) {
          quickPdfCache.delete(quickPdfCache.keys().next().value);
        }
      }
      return result;
    }).finally(() => {
      if (quickPdfPrefetch.get(docId) === job) quickPdfPrefetch.delete(docId);
    });
    return job.promise;
  }

  function prefetchDocumentFile_(docId) {
    if (docId) return quickFileRequest_(docId).catch(() => null);
  }

  async function getDocumentFileQuick_(docId) {
    const token = state.token;
    const result = await quickFileRequest_(docId);
    if (token !== state.token) throw new Error('เซสชันเปลี่ยนแล้ว');
    gasCall('markDocumentOpenedFast', token, docId).catch(() => {});
    return result;
  }

  const wmkRecordedPageCounts_ = new Set();
  function recordExactPageCount_(docId, count) {
    if (!docId || !Number.isInteger(Number(count)) || Number(count) < 1) return;
    const key = JSON.stringify([docId, pdfRevision_(findDoc(docId)), Number(count)]);
    if (wmkRecordedPageCounts_.has(key)) return;
    wmkRecordedPageCounts_.add(key);
    gasCall('wmkRecordPdfPageCount', state.token, docId, Number(count))
      .catch(() => wmkRecordedPageCounts_.delete(key));
  }

  function base64PdfToBlobUrl_(base64) {
    const bytes = base64ToUint8Array(base64);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }


  let quickPrimeTimer_ = 0;

  function primeFirstVisiblePdf_() {
    clearTimeout(quickPrimeTimer_);

    // Proactive PDF prefetch competes with document APIs on slower devices.
    // Open-on-click uses the existing two-entry in-memory PDF cache instead.
    return;
    if (navigator.connection?.saveData || document.hidden) return;

    quickPrimeTimer_ = window.setTimeout(() => {
      const buttons = [...document.querySelectorAll('.quick-view-btn[data-doc-id]')].slice(0, 2);
      const docIds = buttons.map((button) => button.dataset.docId).filter(Boolean);
      if (!docIds.length) return;

      const run = async () => {
        for (const docId of docIds) {
          if (quickPdfCache.has(docId) || quickPdfPrefetch.has(docId)) continue;
          await prefetchDocumentFile_(docId);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      };

      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(run, { timeout: 700 });
      } else {
        window.setTimeout(run, 80);
      }
    }, 80);
  }

  const root = document.getElementById('app-root');
  const state = {
    token: sessionStorage.getItem('officialDocToken') || '',
    user: null,
    actionDocs: [],
    inboxDocs: [],
    acknowledgedDocs: [],
    completedDocs: [],
    allDocs: [],
    tab: 'action',
    currentDoc: null,
    currentPermissions: null,
    originalPdfBase64: '',
    currentPdf: null,
    currentPageNumber: 1,
    currentScale: 1.3,
    stampReferenceScale: 1.3,
    pdfPageViews: [],
    stampsInitialized: false,
    selectedStamp: null,
    stampInteractionMode: 'move',
    handwritingDataUrl: '',
    handwritingTarget: null,
    handwritingHistory: [],
    handwritingHasInk: false,
    allUsers: [],
    appSettings: null,
    adminUsers: [],
    displaySettings: null,
    pendingDocId: new URLSearchParams(window.location.search).get('doc') || '',
    deepLinkHandled: false,
    documentPage: 1,
    calendarFilter: null,
    calendarReturnTab: 'all',
  };

  applyDisplaySettings(loadDisplaySettings());

  function normalizedUserRole() {
    return String(state.user?.role || '')
      .normalize('NFC')
      .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
      .replace(/[.．·•_()（）\-]/g, '');
  }

  function isSystemDocumentAdmin() {
    const role = normalizedUserRole();
    return role.includes('ผู้ดูแลระบบสารบรรณ') || role === 'superadmin' || role === 'systemadmin';
  }

  function isClericalUser() {
    const role = normalizedUserRole();
    return role === 'ธุรการ' || role.includes('ธุรการ');
  }

  function isDocumentMaintenanceAdmin() {
    return isSystemDocumentAdmin();
  }

  function canManageDocumentRecipients() {
    const role = normalizedRoleKey();
    return ['ธุรการ', 'รองผู้อำนวยการ', 'ผู้อำนวยการ', 'ผู้ดูแลระบบสารบรรณ'].includes(role);
  }


  function normalizedRoleKey() {
    const role = normalizedUserRole();
    if (role.includes('ผู้ดูแลระบบสารบรรณ') || role === 'superadmin' || role === 'systemadmin') {
      return 'ผู้ดูแลระบบสารบรรณ';
    }
    if (role.includes('รองผู้อำนวยการ') || role.includes('รองผู้อำนวย') || role.includes('รองผอ') || role.includes('รองฯ')) {
      return 'รองผู้อำนวยการ';
    }
    if (role.includes('ผู้อำนวยการ') || role.includes('ผู้อำนวย') || role === 'ผอ' || role.startsWith('ผอ')) {
      return 'ผู้อำนวยการ';
    }
    if (role.includes('ธุรการ')) return 'ธุรการ';
    return 'ครู';
  }

  function loadDisplaySettings() {
    // Do not read previous per-user theme settings; every role receives the same WMK theme.
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }

  function applyDisplaySettings() {
    const theme = { ...DEFAULT_DISPLAY_SETTINGS };
    const style = document.documentElement.style;
    style.setProperty('--app-primary', theme.primary);
    style.setProperty('--app-primary-dark', '#BE123C');
    style.setProperty('--app-primary-soft', '#FFF0F2');
    style.setProperty('--app-secondary', theme.secondary);
    style.setProperty('--app-secondary-dark', '#F7F7F5');
    style.setProperty('--app-secondary-soft', '#F7F7F5');
    style.fontSize = '16px';
    document.documentElement.classList.remove('high-contrast', 'custom-app-background');
    document.documentElement.dataset.themePreset = 'wmk-pearl-red';
    style.setProperty('--app-background-image', 'none');
    style.setProperty('--app-background-opacity', '0');
    state.displaySettings = theme;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function pixelTextMarkup(text) {
    return [...String(text || '')]
      .map((character, index) => `<span class="pixel-letter" style="--pixel-index:${index}">${character === ' ' ? '&nbsp;' : escapeHtml(character)}</span>`)
      .join('');
  }

  function operationBadge(operationMode) {
    if (operationMode === 'รักษาการ') {
      return '<span class="operation-badge operation-acting">รักษาการ</span>';
    }
    if (operationMode === 'ผู้อำนวยการดำเนินงาน') {
      return '<span class="operation-badge operation-director">ผู้อำนวยการดำเนินงาน</span>';
    }
    return '';
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.core = true;
