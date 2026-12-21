'use strict';
  window.OFFICIAL_DOC_APP_STARTED = false;
  window.OFFICIAL_DOC_BOOT_ERROR = null;
  // Heavy document libraries are loaded only when the related feature is opened.
  // This keeps the login/dashboard startup path free of PDF parsing and ZIP code.
  const WMK_LAZY_LIBRARIES_ = Object.freeze({
    pdfjs: {globalName:'pdfjsLib'},
    pdfLib: { src: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', globalName: 'PDFLib' },
    html2canvas: { src: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', globalName: 'html2canvas' },
    jszip: { src: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', globalName: 'JSZip' },
  });
  const pdfBase410=window.APP_BOOTSTRAP.base+'/assets/pdfjs-5.6.205/';
  const pdfOptions410={isEvalSupported:false,standardFontDataUrl:pdfBase410+'standard_fonts/',cMapUrl:pdfBase410+'cmaps/',cMapPacked:true,wasmUrl:pdfBase410+'wasm/',iccUrl:pdfBase410+'iccs/'};
  const wmkLazyLibraryPromises_ = new Map();

  window.wmkEnsureLibraries = function (names) {
    const requested = Array.isArray(names) ? names : [names];
    return Promise.all(requested.map(function (name) {
      const config = WMK_LAZY_LIBRARIES_[name];
      if (!config) return Promise.reject(new Error('ไม่รู้จักไลบรารีที่ร้องขอ: ' + name));
      if (window[config.globalName]) return Promise.resolve(window[config.globalName]);
      if (wmkLazyLibraryPromises_.has(name)) return wmkLazyLibraryPromises_.get(name);

      if(name==='pdfjs'){
        const module=import(pdfBase410+'pdf.min.mjs').then(lib=>{
          lib.GlobalWorkerOptions.workerSrc=pdfBase410+'pdf.worker.min.mjs';
          window.pdfjsLib=lib;
          return lib;
        }).catch(err=>{wmkLazyLibraryPromises_.delete(name);throw err;});
        wmkLazyLibraryPromises_.set(name,module);return module;
      }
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
  const documentDetailsCache_ = new Map();
  const documentDetailsPending_ = new Map();
  function documentDetailsKey_(doc){return String(doc?.docId||'')+'|'+pdfRevision_(doc);}
  function applyCachedDocumentDetails_(doc){
    const value=documentDetailsCache_.get(documentDetailsKey_(doc));
    if(value){doc.recipients=value.recipients||[];doc.attachments=value.attachments||[];}
  }
  function clearDocumentDetailsCache_(){documentDetailsCache_.clear();documentDetailsPending_.clear();}
  async function ensureDocumentDetails_(docId){
    const doc=docByIdMap_.get(String(docId));if(!doc)throw new Error('ไม่พบเอกสาร');
    const token=state.token,key=documentDetailsKey_(doc),cached=documentDetailsCache_.get(key);
    if(cached){doc.recipients=cached.recipients||[];doc.attachments=cached.attachments||[];return cached;}
    if(documentDetailsPending_.has(key))return documentDetailsPending_.get(key);
    const promise=gasCall('getDocumentDetailsFast',token,docId,true,true).then(value=>{
      if(token!==state.token||documentDetailsKey_(doc)!==key||String(docId)+'|'+String(value?.revision||'')!==key)throw new Error('ข้อมูลเอกสารเปลี่ยนแปลง กรุณาเปิดใหม่');
      const result={recipients:Array.isArray(value?.recipients)?value.recipients:[],attachments:Array.isArray(value?.attachments)?value.attachments:[]};
      documentDetailsCache_.set(key,result);doc.recipients=result.recipients;doc.attachments=result.attachments;
      while(documentDetailsCache_.size>24)documentDetailsCache_.delete(documentDetailsCache_.keys().next().value);
      return result;
    }).finally(()=>{if(documentDetailsPending_.get(key)===promise)documentDetailsPending_.delete(key);});
    documentDetailsPending_.set(key,promise);return promise;
  }
  window.ensureDocumentDetails_ = ensureDocumentDetails_;
  window.clearDocumentDetailsCache_ = clearDocumentDetailsCache_;
  function indexDocuments_(lists) {
    const nextMap = new Map();
    lists.forEach((list) => {
      (list || []).forEach((doc) => {
        if (!doc) return;
        if (!doc._searchText) {
          doc._searchText = `${doc.documentType||''} ${doc.recvNo || ''} ${doc.subject || ''} ${doc.fromSender || ''} ${doc.status || ''} ${doc.operationMode || ''} ${doc.priority || ''} ${doc.dispatchMode || ''}`.toLowerCase();
        }
        if (!doc._recvParts) {
          doc._recvParts = receiveNumberParts(doc.recvNo);
        }
        if (doc._ts == null) {
          doc._ts = new Date(doc.updatedAt || doc.createdAt || 0).getTime() || 0;
        }
        applyCachedDocumentDetails_(doc);
        if (doc.docId && !nextMap.has(doc.docId)) nextMap.set(doc.docId, doc);
      });
    });
    docByIdMap_ = nextMap;
  }

  const SCHOOL_LOGO_URL = 'https://i.postimg.cc/k4TFzHPQ/Screenshot-2026-06-16-150410.png';
  const FRONTEND_BUILD_VERSION = 'v4.9.1';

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
    quickSignatureRequests_.clear();
    wmkRecordedPageCounts_.clear();
  }

  function pdfRevision_(doc) {
    return JSON.stringify([doc?.currentFileId, doc?.updatedAt, doc?.acknowledgementVersion]);
  }

  const quickSignatureRequests_=new Map();
  function ensurePdfSignature491_(docId,result,token,revision){
    if(result?.signatureDataUrl||!state.user?.signatureConfigured)return Promise.resolve(result);
    const key=String(docId)+'|'+revision+'|'+token;
    if(quickSignatureRequests_.has(key))return quickSignatureRequests_.get(key).then(()=>result);
    const promise=gasCall('getMySignaturePreview',token).then(value=>{
      if(token!==state.token||revision!==pdfRevision_(findDoc(docId)))throw new Error('เอกสารเปลี่ยนแปลง กรุณาเปิดใหม่');
      result.signatureDataUrl=value?.dataUrl||'';return result;
    }).catch(error=>{result.signatureUnavailable=true;console.warn('WMK signature preview unavailable',error?.message||error);return result;})
      .finally(()=>quickSignatureRequests_.delete(key));
    quickSignatureRequests_.set(key,promise);return promise;
  }

  function quickFileRequest_(docId,includeSignature=false) {
    const token=state.token,revision=pdfRevision_(findDoc(docId)),startedAt=performance.now();
    const cached=quickPdfCache.get(docId);
    if(cached?.token===token&&cached.revision===revision){
      quickPdfCache.delete(docId);quickPdfCache.set(docId,cached);
      return includeSignature&&!cached.result.signatureDataUrl?ensurePdfSignature491_(docId,cached.result,token,revision):Promise.resolve(cached.result);
    }
    quickPdfCache.delete(docId);
    const pending=quickPdfPrefetch.get(docId);
    if(pending?.token===token&&pending.revision===revision){
      return pending.promise.then(result=>includeSignature&&!result.signatureDataUrl?ensurePdfSignature491_(docId,result,token,revision):result);
    }
    const job={token,revision,includeSignature};quickPdfPrefetch.set(docId,job);
    job.promise=gasCall('getDocumentFileFast',token,docId,includeSignature).then(result=>{
      if(token!==state.token||quickPdfPrefetch.get(docId)!==job||revision!==pdfRevision_(findDoc(docId)))throw new Error('เอกสารเปลี่ยนแปลงแล้ว กรุณาเปิดใหม่');
      if(!result?.file?.base64)throw new Error('ไม่พบข้อมูล PDF');
      if(result.document&&pdfRevision_(result.document)!==revision)throw Error('เอกสารเปลี่ยนแปลง กรุณารีเฟรช');
      const metrics=window.WMK_TIMINGS||(window.WMK_TIMINGS=[]);metrics.push({name:'pdf.fetch',ms:Math.round(performance.now()-startedAt),bytes:result.file.base64.length});if(metrics.length>150)metrics.shift();
      if(result.document&&result.file.base64.length<16000000){
        quickPdfCache.set(docId,{token,revision,result});
        while(quickPdfCache.size>QUICK_PDF_CACHE_LIMIT||Array.from(quickPdfCache.values()).reduce((sum,item)=>sum+item.result.file.base64.length,0)>20000000)quickPdfCache.delete(quickPdfCache.keys().next().value);
      }
      return result;
    }).finally(()=>{if(quickPdfPrefetch.get(docId)===job)quickPdfPrefetch.delete(docId);});
    return job.promise;
  }

  function prefetchDocumentFile_(docId,includeSignature=false) {
    if(docId&&!navigator.connection?.saveData&&navigator.onLine!==false&&quickPdfPrefetch.size<2){
      window.wmkEnsureLibraries?.(['pdfjs']).catch(()=>{});
      return quickFileRequest_(docId,includeSignature).catch(()=>null);
    }
  }

  async function getDocumentFileQuick_(docId,includeSignature=false) {
    const token=state.token,result=await quickFileRequest_(docId,includeSignature);
    if(token!==state.token)throw new Error('เซสชันเปลี่ยนแล้ว');
    if(pdfRevision_(result.document)!==pdfRevision_(findDoc(docId)))throw new Error('เอกสารเปลี่ยนแล้ว กรุณารีเฟรช');
    gasCall('markDocumentOpenedFast',token,docId,result.document?.currentFileId).catch(()=>{});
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


  function primeFirstVisiblePdf_() {} // prefetch only on intent
  const root = document.getElementById('app-root');
  const state = {
    token: (()=>{try{return sessionStorage.getItem('officialDocToken')||'';}catch(_){return '';}})(),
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
    appSettingsPromise: null,
    adminUsers: [],
    displaySettings: null,
    pendingDocId: window.APP_BOOTSTRAP?.doc || new URLSearchParams(window.location.search).get('doc') || '',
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