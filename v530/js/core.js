'use strict';
  window.OFFICIAL_DOC_APP_STARTED = false;
  window.OFFICIAL_DOC_BOOT_ERROR = null;
  // Heavy document libraries are loaded only when the related feature is opened.
  // This keeps the login/dashboard startup path free of PDF parsing and ZIP code.
  const WMK_LAZY_LIBRARIES_ = Object.freeze({
    pdfjs: {globalName:'pdfjsLib'},
    pdfLib: { src: window.APP_BOOTSTRAP.base+'/v530/pdf-lib.js', globalName: 'PDFLib' },
    html2canvas: { src: window.APP_BOOTSTRAP.base+'/v530/canvas.js', globalName: 'html2canvas' },
    jszip: { src: window.APP_BOOTSTRAP.base+'/v530/zip.js', globalName: 'JSZip' },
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
  const FRONTEND_BUILD_VERSION = 'v5.3.0';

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
    window.WMK5.cache.clear();quickPdfCache.clear();
    quickPdfPrefetch.clear();
    quickSignatureRequests_.clear();
    clearTimeout(firstDocTimer492_);
    wmkRecordedPageCounts_.clear();
  }

  function pdfRevision_(doc) {
    return JSON.stringify([doc?.currentFileId, doc?.updatedAt, doc?.acknowledgementVersion]);
  }

  const quickSignatureRequests_=new Map();
  // Coalesce signature requests only within the same signed-in account.
  function ownInk492_(token){
    const key=token+'|'+(state.user?.userId||'');
    const old=quickSignatureRequests_.get(key);
    if(old&&old.until>Date.now())return old.promise;
    const task={until:Infinity},started=performance.now();
    task.promise=gasCall('getMySignaturePreview',token).then(data=>{
      metric410('signature.fetch',started);
      task.until=Date.now()+60000;
      if(!data?.dataUrl||token!==state.token)throw Error('signature unavailable');
      return data.dataUrl;
    }).catch(()=>{if(quickSignatureRequests_.get(key)===task)quickSignatureRequests_.delete(key);return '';});
    quickSignatureRequests_.set(key,task);
    return task.promise;
  }

  async function quickFileRequest_(docId,includeSignature=false){
    const token=state.token,doc=findDoc(docId),revision=pdfRevision_(doc);
    const wantInk=includeSignature&&state.user?.signatureConfigured&&doc?.status!=='รอธุรการจ่ายเรื่องให้ผู้รับ';
    const file=fetchBytes492_(docId,false);
    if(!wantInk)return file;
    return ensurePdfSignature491_(docId,file,token,revision);
  }
  async function ensurePdfSignature491_(docId,file,token,revision){
    const [result,ink]=await Promise.all([file,ownInk492_(token)]);
    if(token!==state.token||revision!==pdfRevision_(findDoc(docId)))throw Error('กรุณาเปิดเอกสารใหม่');
    if(!result.permissions?.canStamp)return result;
    const signatureDataUrl=ink||result.signatureDataUrl||state.user?.signatureDataUrl||'';
    return {...result,signatureDataUrl,signatureUnavailable:!signatureDataUrl};
  }

  function fetchBytes492_(docId,includeSignature=false){
    const token=state.token,revision=pdfRevision_(findDoc(docId)),startedAt=performance.now();
    const cached=quickPdfCache.get(docId);
    if(cached?.token===token&&cached.revision===revision){
      quickPdfCache.delete(docId);quickPdfCache.set(docId,cached);
      metric410('pdf.cache.hit',startedAt);
      return Promise.resolve(cached.result);
    }
    quickPdfCache.delete(docId);
    const pending=quickPdfPrefetch.get(docId);
    if(pending?.token===token&&pending.revision===revision){
      return pending.promise;
    }
    const job={token,revision,includeSignature};quickPdfPrefetch.set(docId,job);
    job.promise=gasCall('getDocumentFileFast',token,docId,includeSignature,findDoc(docId)?.row492||null).then(result=>{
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

  async function getDocumentFileQuick_(docId,includeSignature=false,adminEditOnly=false) {
    const token=state.token;
    let result;
    if(adminEditOnly){
      // Do not reuse the normal viewer cache: this request carries an explicit
      // edit-without-forwarding permission that must be verified server-side.
      result=await gasCall('getDocumentFileFast',token,docId,includeSignature,findDoc(docId)?.row492||null,true);
      if(token!==state.token)throw new Error('เซสชันเปลี่ยนแล้ว');
      if(!result?.file?.base64)throw new Error('ไม่พบข้อมูล PDF');
    }else{
      result=await quickFileRequest_(docId,includeSignature);
    }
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


  function primeFirstVisiblePdf_() {} // Older dashboard hooks should not prefetch on every refresh.
  let firstDocTimer492_;
  function prepareFirst492_(token){
    clearTimeout(firstDocTimer492_);
    const tab=state.tab;
    if(state.pendingDocId||state.deepLinkHandled)return;
    firstDocTimer492_=setTimeout(()=>{
      const network=navigator.connection;
      if(token!==state.token||!token||tab!==state.tab||document.hidden||navigator.onLine===false||
         network?.saveData||/2g/.test(network?.effectiveType||'')||quickPdfPrefetch.size||quickPdfCache.size||
         document.querySelector('.w411,.settings-backdrop,.modal-backdrop,.office410,.swal2-container'))return;
      const row=document.querySelector('tbody tr[data-key] .view-doc-btn')?.closest('tr');
      const btn=row?.querySelector('.action-doc-btn')||row?.querySelector('.view-doc-btn');
      if(!btn||!btn.getClientRects().length||btn.getBoundingClientRect().top>innerHeight)return;
      const id=btn.dataset.docId,editor=btn.classList.contains('action-doc-btn');
      if(!id||!findDoc(id))return;
      window.wmkEnsureModules410?.([editor?'pdf-editor':'notifications']).catch(()=>{});
      // No read receipt until getDocumentFileQuick_ is invoked by the user.
      prefetchDocumentFile_(id,editor);
    },650);
  }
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
    // v5.3.0: the former clerk and document-admin roles are one combined role.
    return role.includes('ธุรการ') || role.includes('ผู้ดูแลระบบสารบรรณ') || role === 'superadmin' || role === 'systemadmin';
  }

  function isClericalUser() {
    const role = normalizedUserRole();
    return role.includes('ธุรการ') || role.includes('ผู้ดูแลระบบสารบรรณ') || role === 'superadmin' || role === 'systemadmin';
  }

  function isDocumentMaintenanceAdmin() {
    return isSystemDocumentAdmin() || isClericalUser();
  }

  function canManageDocumentRecipients() {
    const role = normalizedRoleKey();
    return ['ธุรการ', 'รองผู้อำนวยการ', 'ผู้อำนวยการ'].includes(role);
  }

  function displayRoleLabel(role) {
    const value=String(role||'').normalize('NFC').replace(/[\s\u200B-\u200D\uFEFF]+/g,'');
    return value.includes('ธุรการ')||value.includes('ผู้ดูแลระบบสารบรรณ')||value==='superadmin'||value==='systemadmin'
      ? 'ธุรการ / ผู้ดูแลระบบสารบรรณ' : String(role||'');
  }


  function normalizedRoleKey() {
    const role = normalizedUserRole();
    if (role.includes('ธุรการ') || role.includes('ผู้ดูแลระบบสารบรรณ') || role === 'superadmin' || role === 'systemadmin') {
      return 'ธุรการ';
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
  // Shared by the initial dashboard and on-demand workspaces. No feature imports at boot.
  function icon411(key){
    const paths={
      back:'M20 12H4m7-7-7 7 7 7',down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
      print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
      nav:'M3 4h18v16H3zM9 4v16M6 8h.1M6 12h.1',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
      plus:'M5 12h14M12 5v14',minus:'M5 12h14',width:'M3 5v14M21 5v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
      fit:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M9 7h6v10H9z',
      turn:'M20 10a8 8 0 1 1-2-4l2 2m0-6v6h-6',
      eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      send:'M3 10 21 3l-7 18-3-8-8-3Zm8 3L21 3',close:'M6 6l12 12M18 6 6 18',
      people:'M14 20v-2a5 4 0 0 0-5-4H7a5 4 0 0 0-5 4v2M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q5 0 5 6',
      person:'M14 20v-2a5 4 0 0 0-5-4H7a5 4 0 0 0-5 4v2M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M15 11l2 2 5-5',
      circle:'M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
      news:'M3 9h5l12-5v16L8 15H3zM8 9v6l2 6H6l-2-6',archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
      pin:'M4 4h16v16H4zM8 8h8v4H8zM8 16h5',pen:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
      file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5'
    };
    return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  }

  function buildDocumentDownloadFileName(doc) {
    const receiveNumber = String(doc?.recvNo || 'ไม่ทราบเลขรับ')
      .trim()
      .replace(/[\\/]+/g, '-')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .replace(/\s+/g, ' ')
      .slice(0, 40) || 'ไม่ทราบเลขรับ';
    const subject = String(doc?.subject || 'ไม่มีชื่อเรื่อง')
      .trim()
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[. ]+$/g, '')
      .slice(0, 120) || 'ไม่มีชื่อเรื่อง';
    return `${receiveNumber} (${subject}).pdf`;
  }

  function base64ToUint8Array(base64) {
    const started=performance.now();
    if(typeof Uint8Array.fromBase64==='function'){
      const bytes=Uint8Array.fromBase64(base64);metric410('base64.decode',started);return bytes;
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    metric410("base64.decode",started);return bytes;
  }

  function downloadBase64(base64, name, mimeType) {
    const bytes = base64ToUint8Array(base64);
    downloadBlob(new Blob([bytes], { type: mimeType || 'application/octet-stream' }), name);
  }

  function previewOrDownloadFile(file, previewWindow) {
    const mimeType = String(file?.mimeType || '').toLowerCase();
    if (mimeType === 'application/pdf' || /\.pdf$/i.test(file?.name || '')) {
      const bytes = base64ToUint8Array(file.base64);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      if (previewWindow && !previewWindow.closed) {
        previewWindow.location.replace(url);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 120000);
      return;
    }
    if (previewWindow && !previewWindow.closed) previewWindow.close();
    downloadBase64(file.base64, file.name, file.mimeType);
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name || 'download';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openExternal(url) {
    if (!url) {
      Swal.fire('ไม่พบลิงก์', 'ระบบยังไม่มีลิงก์สำหรับรายการนี้', 'warning');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function copyTextToClipboard(text, successMessage) {
    const value = String(text || '').trim();
    if (!value) {
      Swal.fire('ไม่พบข้อมูล', 'ยังไม่มีข้อความหรือลิงก์ให้คัดลอก', 'warning');
      return false;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      Swal.fire('คัดลอกแล้ว', successMessage || 'คัดลอกเรียบร้อยแล้ว', 'success');
      return true;
    } catch (error) {
      Swal.fire({
        title: 'คัดลอกไม่สำเร็จ',
        html: `<p>แตะค้างที่ลิงก์ด้านล่างแล้วเลือกคัดลอก</p><div class="mobile-url-box">${escapeHtml(value)}</div>`,
        icon: 'warning',
      });
      return false;
    }
  }

;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.core = true;
function mountNotifications500(node,tab,docId){
 const token=state.token;
 window.WMK5.mount(node,(name,...args)=>token&&token===state.token&&node.isConnected?gasCall(name,token,...args):Promise.reject(Error('กรุณาเปิดหน้าต่างนี้อีกครั้ง')),tab,docId);
}

function assistant520(kind,doc,file,apply,host,opened,role){
 const token=state.token,revision=pdfRevision_(doc),active=()=>!!token&&state.token===token&&(!host||host.isConnected)&&(!doc||revision===pdfRevision_(findDoc(doc.docId)));
 const brief=d=>({id:d.docId,no:d.recvNo,ref:d.referenceNo,subject:d.subject,sender:d.fromSender,due:d.due49,priority:d.priority,status:d.status});
 const todo=new Map();
 for(const d of state.inboxDocs||[])todo.set(d.docId,{...brief(d),status:'รอรับทราบ'});
 for(const d of state.actionDocs||[])todo.set(d.docId,brief(d));
 window.WMK5.assistant({kind,file,base:window.APP_BOOTSTRAP.base,role:role||state.user.role,
   revision,owner:state.user.userId,queue:[...todo.values()],known:kind==='import'?(state.allDocs||[]).map(brief):[],
   jump:n=>host?.querySelector('.quick-pdf-page411[data-page-index="'+(n-1)+'"],.pdf-page-shell[data-page-index="'+(n-1)+'"]')?.scrollIntoView({block:'start'}),
   prepare:async()=>{
     if(!file){if(!opened)throw Error('กรุณารอให้ PDF เปิดเสร็จแล้วลองอีกครั้ง');return opened}
     await window.wmkEnsureLibraries(['pdfjs']);
     const task=pdfjsLib.getDocument({...pdfOptions410,data:new Uint8Array(await file.arrayBuffer())});
     task.onPassword=()=>{task.destroy().catch(()=>{})};
     return task.promise;
   },docId:doc?.docId,fileId:doc?.currentFileId,
   title:doc?.subject||file?.name||'งานรอดำเนินการและรอรับทราบของคุณ',
   active,apply,call:(method,payload)=>active()?gasCall(method,token,...(payload?[payload]:[])):Promise.reject(Error('รายการเปลี่ยนแล้ว กรุณาเปิดอีกครั้ง'))});
}

function openParsed520(doc,data){
 const start=performance.now();
 const key=JSON.stringify([state.token,doc.docId,pdfRevision_(doc)]);
 return window.WMK5.cache.acquire(key,()=>pdfjsLib.getDocument({...pdfOptions410,data:base64ToUint8Array(data)}).promise,()=>metric410('pdf.reuse',start));
}
