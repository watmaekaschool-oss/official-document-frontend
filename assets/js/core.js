'use strict';
  window.OFFICIAL_DOC_APP_STARTED = false;
  window.OFFICIAL_DOC_BOOT_ERROR = null;
  if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  function debounce_(fn, waitMs = 160) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), waitMs);
    };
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
  const FRONTEND_BUILD_VERSION = 'v.4.0.3';

  // v3.0.1: One fixed, accessible school-wide theme. Old local color choices are deliberately ignored.
  const DEFAULT_DISPLAY_SETTINGS = Object.freeze({
    preset: 'wmk-red-gold', primary: '#B91C2B', secondary: '#D9A83C',
    fontScale: 1, reducedMotion: false, highContrast: false,
    backgroundEnabled: false, backgroundUrl: '', backgroundOpacity: 0, pageSize: 25,
  });




  // 3.9.4 — cache PDF สำหรับเปิดเอกสารแบบด่วน
  const quickPdfCache = new Map();
  const quickPdfPrefetch = new Map();
  const QUICK_PDF_CACHE_LIMIT = 2;

  function rememberQuickPdf_(docId, result) {
    if (!docId || !result?.file?.base64) return result;
    quickPdfCache.delete(docId);
    quickPdfCache.set(docId, result);
    while (quickPdfCache.size > QUICK_PDF_CACHE_LIMIT) {
      const oldestKey = quickPdfCache.keys().next().value;
      quickPdfCache.delete(oldestKey);
    }
    return result;
  }

  async function prefetchDocumentFile_(docId) {
    if (!docId || quickPdfCache.has(docId)) return quickPdfCache.get(docId);
    if (quickPdfPrefetch.has(docId)) return quickPdfPrefetch.get(docId);

    const promise = gasCall('getDocumentFileFast', state.token, docId)
      .then((result) => rememberQuickPdf_(docId, result))
      .catch(() => null)
      .finally(() => quickPdfPrefetch.delete(docId));

    quickPdfPrefetch.set(docId, promise);
    return promise;
  }

  async function getDocumentFileQuick_(docId) {
    const markOpenedLater = () => {
      // ไม่รอ Sheet write ก่อนแสดง PDF
      Promise.resolve()
        .then(() => gasCall('markDocumentOpenedFast', state.token, docId))
        .catch(() => {});
    };

    const cached = quickPdfCache.get(docId);
    if (cached?.file?.base64) {
      markOpenedLater();
      return cached;
    }

    const pending = quickPdfPrefetch.get(docId);
    if (pending) {
      const result = await pending;
      if (result?.file?.base64) {
        markOpenedLater();
        return result;
      }
    }

    const result = await gasCall('getDocumentFileFast', state.token, docId);
    rememberQuickPdf_(docId, result);
    markOpenedLater();
    return result;
  }

  const wmkRecordedPageCounts_ = new Set();
  function recordExactPageCount_(docId, count) {
    if (!docId || !Number.isInteger(Number(count)) || Number(count) < 1) return;
    const key = `${docId}:${Number(count)}`;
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

  function mascotArt(type) {
    const colors = {
      girl: ['#f9a8d4', '#7c3aed', '#fff7ed'],
      boy: ['#93c5fd', '#2563eb', '#fff7ed'],
      teacher: ['#c4b5fd', '#6d28d9', '#fff7ed'],
      bunny: ['#ffffff', '#f9a8d4', '#ffe4e6'],
      cat: ['#fde68a', '#f59e0b', '#fff7ed'],
      bear: ['#d6a46f', '#92400e', '#fef3c7'],
      chick: ['#fde047', '#f59e0b', '#fff7ed'],
      duck: ['#fde047', '#f97316', '#fff7ed'],
      panda: ['#f8fafc', '#111827', '#ffffff'],
      puppy: ['#fdba74', '#9a3412', '#fff7ed'],
      bird: ['#7dd3fc', '#0369a1', '#fef3c7'],
    };
    const c = colors[type] || colors.bunny;
    const eye = '<circle cx="42" cy="39" r="2.7" fill="#1f2937"/><circle cx="58" cy="39" r="2.7" fill="#1f2937"/><circle cx="43" cy="38" r=".8" fill="#fff"/><circle cx="59" cy="38" r=".8" fill="#fff"/>';
    const blush = '<ellipse cx="34" cy="47" rx="5" ry="2.5" fill="#fda4af" opacity=".55"/><ellipse cx="66" cy="47" rx="5" ry="2.5" fill="#fda4af" opacity=".55"/>';
    if (['girl', 'boy', 'teacher'].includes(type)) {
      const hair = type === 'girl'
        ? '<path d="M28 34c0-18 10-27 23-27 15 0 24 10 23 28-7-8-14-11-23-11-9 0-16 3-23 10z" fill="#6b3f2a"/><path d="M27 31c-4 9-2 21 4 28" fill="none" stroke="#6b3f2a" stroke-width="8" stroke-linecap="round"/>'
        : type === 'boy'
          ? '<path d="M28 31c1-17 11-24 24-24 11 0 20 6 23 18-8-5-13-7-20-7l4-7-11 7-5-8-3 9-12 12z" fill="#4b342b"/>'
          : '<path d="M28 32c0-17 10-25 23-25 14 0 23 9 23 26-6-7-13-10-23-10-9 0-16 3-23 9z" fill="#3f2d29"/><circle cx="34" cy="35" r="5" fill="none" stroke="#6d28d9" stroke-width="2"/><circle cx="58" cy="35" r="5" fill="none" stroke="#6d28d9" stroke-width="2"/><path d="M39 35h14" stroke="#6d28d9" stroke-width="2"/>';
      const accessory = type === 'girl' ? '<path d="M23 22l8-6 5 9-10 3z" fill="#f472b6"/>' : type === 'teacher' ? '<rect x="70" y="51" width="13" height="18" rx="2" fill="#fef3c7" stroke="#92400e"/><path d="M74 55h6M74 59h6M74 63h5" stroke="#92400e" stroke-width="1.3"/>' : '';
      return `<svg class="mascot-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="50" cy="91" rx="25" ry="5" fill="#64748b" opacity=".18"/>
        <circle cx="50" cy="36" r="24" fill="${c[2]}" stroke="#fff" stroke-width="2"/>${hair}${eye}${blush}
        <path d="M45 49q5 5 10 0" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
        <rect x="31" y="58" width="38" height="28" rx="13" fill="${c[0]}" stroke="#fff" stroke-width="2"/>
        <path d="M42 61l8 7 8-7" fill="none" stroke="${c[1]}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="28" cy="70" r="7" fill="${c[2]}"/><circle cx="72" cy="70" r="7" fill="${c[2]}"/>
        <rect x="37" y="82" width="9" height="12" rx="4" fill="${c[1]}"/><rect x="54" y="82" width="9" height="12" rx="4" fill="${c[1]}"/>${accessory}
      </svg>`;
    }

    let ears = '';
    let extras = '';
    if (type === 'bunny') ears = '<ellipse cx="35" cy="18" rx="9" ry="19" fill="#fff" stroke="#f9a8d4" stroke-width="2"/><ellipse cx="65" cy="18" rx="9" ry="19" fill="#fff" stroke="#f9a8d4" stroke-width="2"/><ellipse cx="35" cy="18" rx="3" ry="12" fill="#fbcfe8"/><ellipse cx="65" cy="18" rx="3" ry="12" fill="#fbcfe8"/>';
    if (type === 'cat') ears = '<path d="M27 27L31 7l17 15z" fill="#fbbf24" stroke="#d97706" stroke-width="2"/><path d="M73 27L69 7 52 22z" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>';
    if (type === 'bear' || type === 'panda') ears = `<circle cx="29" cy="23" r="10" fill="${c[1]}"/><circle cx="71" cy="23" r="10" fill="${c[1]}"/>`;
    if (type === 'puppy') ears = '<ellipse cx="25" cy="35" rx="11" ry="18" fill="#9a3412" transform="rotate(22 25 35)"/><ellipse cx="75" cy="35" rx="11" ry="18" fill="#9a3412" transform="rotate(-22 75 35)"/>';
    if (type === 'bird') extras = '<path d="M72 42l14 7-14 7z" fill="#f59e0b"/><path d="M29 61q-17 5-13 18 12-1 22-12" fill="#38bdf8"/>';
    if (type === 'chick') extras = '<path d="M71 43l13 6-13 6z" fill="#f97316"/><path d="M32 63q-13 3-11 13 10 0 17-8" fill="#facc15"/>';
    if (type === 'duck') extras = '<path d="M69 42h16q7 0 7 7t-7 7H69z" fill="#fb923c"/><path d="M31 62q-15 4-13 15 11 0 20-9" fill="#facc15"/><path d="M43 28q7-7 14 0" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>';
    if (type === 'panda') extras += '<ellipse cx="39" cy="39" rx="7" ry="9" fill="#111827" transform="rotate(20 39 39)"/><ellipse cx="61" cy="39" rx="7" ry="9" fill="#111827" transform="rotate(-20 61 39)"/>';
    if (type === 'cat') extras += '<path d="M31 48h-15M31 53H14M69 48h15M69 53h17" stroke="#92400e" stroke-width="1.7" stroke-linecap="round"/>';

    return `<svg class="mascot-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="91" rx="27" ry="5" fill="#64748b" opacity=".18"/>${ears}
      <ellipse cx="50" cy="70" rx="25" ry="22" fill="${c[0]}" stroke="#fff" stroke-width="2"/>
      <circle cx="50" cy="41" r="27" fill="${c[0]}" stroke="#fff" stroke-width="2"/>${extras}${eye}${blush}
      <ellipse cx="50" cy="49" rx="9" ry="7" fill="${c[2]}"/>
      <circle cx="50" cy="47" r="2.7" fill="${c[1]}"/>
      <path d="M45 52q5 5 10 0" fill="none" stroke="${c[1]}" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="31" cy="72" rx="8" ry="11" fill="${c[0]}"/><ellipse cx="69" cy="72" rx="8" ry="11" fill="${c[0]}"/>
    </svg>`;
  }

  const ADMIN_MASCOT_CATALOG = [
    { id: 'chibi-girl', name: 'เด็กหญิงจิบิ', icon: mascotArt('girl'), message: 'สู้ ๆ นะคะ ✨' },
    { id: 'chibi-boy', name: 'เด็กชายจิบิ', icon: mascotArt('boy'), message: 'วันนี้ทำได้แน่นอน!' },
    { id: 'chibi-teacher', name: 'คุณครูจิบิ', icon: mascotArt('teacher'), message: 'ตรวจเอกสารเรียบร้อยนะคะ' },
    { id: 'bunny', name: 'กระต่ายน้อย', icon: mascotArt('bunny'), message: 'ฮึบ ๆ ไปกันต่อ!' },
    { id: 'cat', name: 'แมวน้อย', icon: mascotArt('cat'), message: 'เหมียว~ งานใกล้เสร็จแล้ว' },
    { id: 'bear', name: 'หมีน้อย', icon: mascotArt('bear'), message: 'พักสายตาสักนิดนะ' },
    { id: 'chick', name: 'ลูกเจี๊ยบ', icon: mascotArt('chick'), message: 'ปิ๊บ ๆ มีงานใหม่ไหมนะ' },
    { id: 'panda', name: 'แพนด้าน้อย', icon: mascotArt('panda'), message: 'ใจเย็น ๆ แล้วค่อยทำ' },
    { id: 'puppy', name: 'สุนัขน้อย', icon: mascotArt('puppy'), message: 'พร้อมช่วยตรวจงานแล้ว!' },
    { id: 'bird', name: 'นกน้อย', icon: mascotArt('bird'), message: 'มีข่าวสารมาส่งค่ะ' },
  ];

  const DEFAULT_ADMIN_MASCOT_SETTINGS = {
    enabled: true,
    selected: ['chibi-girl', 'bunny', 'cat'],
    position: 'top',
    speed: 'normal',
  };

  const DEFAULT_WORKFLOW_MASCOT_SETTINGS = {
    enabled: true,
  };

  const ROLE_GUIDES = {
    'ธุรการ': {
      title: 'คู่มือการใช้งานสำหรับธุรการ',
      intro: 'ใช้สำหรับนำเข้าหนังสือ ส่งต่อผู้บริหาร จ่ายเรื่องให้ผู้รับ และดูแลบัญชีผู้ใช้งาน',
      steps: [
        ['นำเข้าหนังสือใหม่', 'กด “นำเข้าหนังสือใหม่” กรอกผู้ส่ง เรื่อง และเลือกรูปแบบการดำเนินงาน สามารถเพิ่มหนังสือหลายฉบับพร้อมกัน โดยแต่ละ PDF เป็นคนละหนังสือ หรือเลือกโหมดรวม PDF เป็นฉบับเดียวได้'],
        ['รวม PDF เพิ่มเติม', 'กด “ไฟล์แนบ” แล้วเลือก “รวม PDF เข้ากับเอกสารหลัก” สามารถเลือกหลายไฟล์ตามลำดับที่ต้องการต่อท้าย'],
        ['ตราเรียนผู้อำนวยการ', 'ในตราเสนอเรียนผู้อำนวยการ ระบบจะแสดงลายเซ็นธุรการเหนือชื่อเมื่อกำหนด signatureFileId ในชีต Users แล้ว'],
        ['ติดตามงานรอดำเนินการ', 'เปิดแท็บ “งานรอดำเนินการ” เพื่อตรวจว่าเอกสารอยู่ที่รองผู้อำนวยการ ผู้อำนวยการ หรือรอจ่ายเรื่อง'],
        ['จ่ายเรื่องให้ผู้รับ', 'เมื่อเอกสารกลับมาที่ธุรการ ให้เลือกครูหรือผู้รับที่เกี่ยวข้อง แล้วกดส่งเรื่อง'],
        ['สรุปการรับทราบสำหรับ LINE', 'กดปุ่ม LINE ข้างปุ่มรีเฟรช เลือกช่วงวันและติ๊กเอกสารได้หลายฉบับ ระบบจะสรุปจำนวนผู้รับและรายชื่อผู้ยังไม่รับทราบเป็นข้อความเดียวสำหรับส่งใน LINE'],
        ['จัดการผู้รับและดาวน์โหลด', 'กด “จัดการ” ข้างแท็บจดหมายทั้งหมด เพื่อเพิ่มหรือลบผู้รับด้วย Checkbox หรือดาวน์โหลด PDF รายวัน รายสัปดาห์ รายเดือน และช่วงวันที่'],
        ['ตั้งรหัสผ่านใหม่', 'ไปที่ ⚙ การตั้งค่า → จัดการผู้ใช้งาน แล้วเลือก “ตั้งรหัสใหม่” กรณีผู้ใช้ลืมรหัสเดิม'],
        ['ตรวจสอบสถานะ', 'ดูตัวเลขรับทราบในจดหมายเข้าและจดหมายทั้งหมด สีแดงหมายถึงยังไม่ครบ สีเขียวหมายถึงครบแล้ว'],
      ],
    },
    'รองผู้อำนวยการ': {
      title: 'คู่มือการใช้งานสำหรับรองผู้อำนวยการ',
      intro: 'ใช้สำหรับเปิดหนังสือที่รอดำเนินการ ประทับตรา ลงลายเซ็น และส่งต่อ',
      steps: [
        ['เปิดงานรอดำเนินการ', 'เลือกเอกสารจากแท็บ “งานรอดำเนินการ” แล้วกด “ประทับตรา / จัดการ”'],
        ['เลือกข้อความในตรา', 'เลือก ทราบ พิจารณา เห็นควรมอบ ยุติเรื่อง และเลือกฝ่ายที่เกี่ยวข้อง พร้อมพิมพ์ข้อสั่งการ หรือกด “ใช้งานผ่าน iPad” เพื่อเขียนด้วยปากกา'],
        ['กรณีรักษาการ', 'ตราจะแสดงตำแหน่งรองผู้อำนวยการโรงเรียนวัดแม่กะ และรักษาการแทนผู้อำนวยการโรงเรียนวัดแม่กะ'],
        ['จัดวางตรา', 'ระบบแสดงเอกสารครบทุกหน้า สามารถลากตราไปยังหน้าที่ต้องการ แล้วใช้เครื่องมือย่อ–ขยายก่อนบันทึก'],
        ['ส่งต่อ', 'ตรวจความถูกต้องของตราและลายเซ็น แล้วกดยืนยันเพื่อส่งเอกสารตามเส้นทางงาน'],
        ['แก้ไขผู้รับ', 'กด “จัดการ” ข้างจดหมายทั้งหมด เพื่อเพิ่มผู้รับที่ตกหล่นหรือลบผู้รับเดิม โดยผู้รับที่ยังเลือกจะคงสถานะเดิม'],
      ],
    },
    'ผู้อำนวยการ': {
      title: 'คู่มือการใช้งานสำหรับผู้อำนวยการ',
      intro: 'ใช้สำหรับพิจารณาหนังสือ ประทับตรา ลงลายเซ็น และส่งกลับธุรการ',
      steps: [
        ['เปิดเอกสาร', 'เลือกเอกสารในแท็บ “งานรอดำเนินการ” และเปิดหน้าเอกสาร'],
        ['ระบุคำสั่ง', 'เลือกตัวเลือกในตรา แล้วพิมพ์ข้อสั่งการ หรือกด “ใช้งานผ่าน iPad” เพื่อเขียนด้วย Apple Pencil'],
        ['ตรวจลายเซ็น', 'ตรวจว่าลายเซ็นและชื่อผู้ลงนามแสดงถูกต้องก่อนบันทึก'],
        ['จัดวางตรา', 'ระบบแสดงเอกสารครบทุกหน้า สามารถลากตราไปยังหน้าที่ต้องการ และย่อ–ขยายไม่ให้ทับเนื้อหาสำคัญ'],
        ['ส่งกลับธุรการ', 'กดยืนยันเพื่อส่งเอกสารกลับให้ธุรการดำเนินการจ่ายเรื่อง'],
        ['แก้ไขผู้รับ', 'กด “จัดการ” ข้างจดหมายทั้งหมด เพื่อเพิ่มผู้รับที่ตกหล่นหรือลบผู้รับเดิม โดยระบบบันทึกประวัติไว้ใน Audit Log'],
      ],
    },
    'ผู้ดูแลระบบสารบรรณ': {
      title: 'คู่มือสำหรับผู้ดูแลระบบสารบรรณ',
      intro: 'บทบาทนี้ใช้สำหรับตรวจสอบและแก้ไขเอกสารเท่านั้น ไม่รับจดหมายเข้า ไม่รับงานรอดำเนินการ และไม่ถูกเลือกเป็นผู้รับเอกสาร',
      steps: [
        ['เปิดจดหมายทั้งหมด', 'ค้นหาเอกสารที่ต้องการจาก “จดหมายทั้งหมด” แล้วกด “แก้ไขเอกสาร”'],
        ['แก้ข้อความ', 'แก้ชื่อเรื่องและข้อมูล “จาก” ได้ โดยไม่เปลี่ยนสถานะหรือคิวของเอกสาร'],
        ['แก้ตราประทับ', 'เอกสารที่ยังอยู่ในขั้นธุรการ/รองฯ/ผอ. สามารถเปิดโหมดแก้ตรา ย้าย ย่อ/ขยาย และแก้ข้อความในตรา แล้วบันทึกโดยไม่ส่งต่อ'],
        ['ไม่มีการรับแจ้งเอกสาร', 'บัญชีผู้ดูแลระบบสารบรรณจะไม่อยู่ในรายชื่อผู้รับ และไม่มีปุ่มรับทราบเอกสาร'],
      ],
    },
    'ครู': {
      title: 'คู่มือการใช้งานสำหรับครู',
      intro: 'ใช้สำหรับเปิดอ่านหนังสือที่ได้รับ ดาวน์โหลดไฟล์ และยืนยันการรับทราบ',
      steps: [
        ['เปิดจดหมายเข้า', 'เลือกหนังสือจากแท็บ “จดหมายเข้า” แล้วกด “ดูเอกสาร”'],
        ['อ่านเอกสารและไฟล์แนบ', 'ตรวจรายละเอียดหนังสือและเปิดไฟล์แนบที่เกี่ยวข้อง'],
        ['กดรับทราบ', 'เมื่ออ่านเรียบร้อยแล้ว ให้กดปุ่ม “รับทราบ” ระบบจะนำลายเซ็นประจำบัญชีใส่ในกล่องทราบบน PDF อัตโนมัติ'],
        ['ดาวน์โหลด', 'ใช้ปุ่มดาวน์โหลดเมื่อต้องการเก็บไฟล์ไว้ในเครื่อง'],
        ['ตรวจข้อมูลบัญชี', 'ไปที่ ⚙ การตั้งค่า → บัญชีของฉัน เพื่อดูชื่อ บทบาท ฝ่าย และสถานะลายเซ็น'],
      ],
    },
  };

  const root = document.getElementById('app-root');
  const state = {
    token: localStorage.getItem('officialDocToken') || sessionStorage.getItem('officialDocToken') || '',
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
    mascotSettings: null,
    workflowMascotSettings: null,
    workflowMascotUntil: 0,
    workflowMascotTimer: null,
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
    const role = guideRoleKey();
    return ['ธุรการ', 'รองผู้อำนวยการ', 'ผู้อำนวยการ', 'ผู้ดูแลระบบสารบรรณ'].includes(role);
  }


  function lineLogoMarkup() {
    return `<svg class="line-button-logo" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="13" fill="#06c755"/><path d="M38.5 22.6c0-7.1-6.7-12.9-14.9-12.9S8.7 15.5 8.7 22.6c0 6.4 5.7 11.8 13.4 12.8.5.1 1.2.4 1.4.9.2.5.1 1.2.1 1.7l-.2 1.6c-.1.5-.4 2 1.8 1.1 2.2-.9 11.8-7 16.1-12 2.9-3.1 4.2-6.2 4.2-6.2h-7z" fill="#fff" opacity=".98" transform="translate(-5.8 0)"/><path d="M14.7 18.8h2.1v7h3.8v1.9h-5.9v-8.9zm7.1 0h2.1v8.9h-2.1v-8.9zm4 0h2l3.6 5.3v-5.3h2.1v8.9h-2l-3.6-5.3v5.3h-2.1v-8.9zm9.6 0h6v1.9h-3.9v1.5h3.7V24h-3.7v1.7h4.1v1.9h-6.2v-8.8z" fill="#06c755" transform="translate(-5.8 0)"/></svg>`;
  }

  function guideRoleKey() {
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
    style.setProperty('--app-primary-dark', '#891E2B');
    style.setProperty('--app-primary-soft', '#FFF0E8');
    style.setProperty('--app-secondary', theme.secondary);
    style.setProperty('--app-secondary-dark', '#A26D16');
    style.setProperty('--app-secondary-soft', '#FFF3D8');
    style.fontSize = '16px';
    document.documentElement.classList.remove('high-contrast', 'custom-app-background');
    document.documentElement.dataset.themePreset = 'wmk-red-gold';
    style.setProperty('--app-background-image', 'none');
    style.setProperty('--app-background-opacity', '0');
    state.displaySettings = theme;
  }

  function mascotStorageKey(username) {
    const key = String(username || state.user?.username || 'guest').toLowerCase();
    return `officialDocAdminMascots:${key}`;
  }

  function loadMascotSettings(username) {
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(mascotStorageKey(username)) || 'null');
    } catch (_) {}
    const next = { ...DEFAULT_ADMIN_MASCOT_SETTINGS, ...(stored || {}) };
    const validIds = new Set(ADMIN_MASCOT_CATALOG.map((item) => item.id));
    next.selected = Array.isArray(next.selected)
      ? next.selected.filter((id) => validIds.has(id)).slice(0, 10)
      : [...DEFAULT_ADMIN_MASCOT_SETTINGS.selected];
    if (!next.selected.length) next.selected = [...DEFAULT_ADMIN_MASCOT_SETTINGS.selected];
    next.position = ['top', 'page'].includes(next.position) ? next.position : 'top';
    next.speed = ['slow', 'normal', 'fast'].includes(next.speed) ? next.speed : 'normal';
    next.enabled = next.enabled !== false;
    return next;
  }

  function saveMascotSettings(settings) {
    const next = { ...DEFAULT_ADMIN_MASCOT_SETTINGS, ...(settings || {}) };
    next.selected = Array.isArray(next.selected) ? next.selected.slice(0, 10) : [];
    localStorage.setItem(mascotStorageKey(), JSON.stringify(next));
    state.mascotSettings = next;
    return next;
  }

  function workflowMascotStorageKey(username) {
    const key = String(username || state.user?.username || 'guest').toLowerCase();
    return `officialDocWorkflowMascot:${key}`;
  }

  function loadWorkflowMascotSettings(username) {
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(workflowMascotStorageKey(username)) || 'null');
    } catch (_) {}
    return {
      ...DEFAULT_WORKFLOW_MASCOT_SETTINGS,
      ...(stored || {}),
      enabled: stored?.enabled !== false,
    };
  }

  function saveWorkflowMascotSettings(settings) {
    const next = {
      ...DEFAULT_WORKFLOW_MASCOT_SETTINGS,
      ...(settings || {}),
      enabled: settings?.enabled !== false,
    };
    localStorage.setItem(workflowMascotStorageKey(), JSON.stringify(next));
    state.workflowMascotSettings = next;
    if (!next.enabled) {
      state.workflowMascotUntil = 0;
      if (state.workflowMascotTimer) {
        window.clearTimeout(state.workflowMascotTimer);
        state.workflowMascotTimer = null;
      }
    }
    return next;
  }

  function workflowMascotEnabled() {
    const settings = state.workflowMascotSettings || loadWorkflowMascotSettings();
    return settings.enabled !== false;
  }

  function mascotCharacterMarkup(item, index, speed) {
    const durationMap = { slow: 24, normal: 17, fast: 11 };
    const duration = durationMap[speed] || durationMap.normal;
    const delay = -(index * Math.max(1.8, duration / Math.max(3, ADMIN_MASCOT_CATALOG.length)));
    const pageTop = 18 + ((index * 13) % 66);
    const direction = index % 2 ? 'reverse' : 'normal';
    return `
      <button class="admin-mascot-character mascot-${escapeHtml(item.id)}"
        type="button"
        data-mascot-id="${escapeHtml(item.id)}"
        data-message="${escapeHtml(item.message)}"
        aria-label="${escapeHtml(item.name)}"
        title="แตะ ${escapeHtml(item.name)}"
        style="--mascot-index:${index};--mascot-duration:${duration}s;--mascot-delay:${delay}s;--mascot-page-top:${pageTop}%;--mascot-direction:${direction}">
        <span class="admin-mascot-body" aria-hidden="true">
          <span class="admin-mascot-icon">${item.icon}</span>
          <span class="admin-mascot-shadow"></span>
        </span>
      </button>`;
  }

  function mascotLayerMarkup() {
    if (!isClericalUser()) return '';
    const settings = state.mascotSettings || loadMascotSettings();
    if (!settings.enabled) return '';
    const selectedItems = settings.selected
      .map((id) => ADMIN_MASCOT_CATALOG.find((item) => item.id === id))
      .filter(Boolean)
      .slice(0, 10);
    if (!selectedItems.length) return '';
    const containerClass = settings.position === 'page'
      ? 'admin-mascot-layer mascot-position-page'
      : 'admin-mascot-runway mascot-position-top';
    return `
      <div id="admin-mascot-layer" class="${containerClass}" data-mascot-version="2.1.0" aria-label="มาสคอตสำหรับธุรการ">
        ${selectedItems.map((item, index) => mascotCharacterMarkup(item, index, settings.speed)).join('')}
      </div>`;
  }

  function createMascotBurst(character, message) {
    const rect = character.getBoundingClientRect();
    const burst = document.createElement('div');
    burst.className = 'mascot-click-burst';
    burst.style.left = `${rect.left + rect.width / 2}px`;
    burst.style.top = `${rect.top + rect.height / 2}px`;
    burst.innerHTML = `
      <span class="mascot-particle p1">♥</span>
      <span class="mascot-particle p2">★</span>
      <span class="mascot-particle p3">✦</span>
      <span class="mascot-particle p4">♥</span>
      <span class="mascot-speech">${escapeHtml(message || 'สวัสดีค่ะ')}</span>`;
    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 1500);
  }

  function bindAdminMascots() {
    if (!isClericalUser()) return;
    document.querySelectorAll('.admin-mascot-character').forEach((character) => {
      character.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const body = character.querySelector('.admin-mascot-body');
        const reactions = ['react-jump', 'react-spin', 'react-wiggle', 'react-pop'];
        const reaction = reactions[Math.floor(Math.random() * reactions.length)];
        body.classList.remove(...reactions);
        void body.offsetWidth;
        body.classList.add(reaction);
        createMascotBurst(character, character.dataset.message);
        window.setTimeout(() => body.classList.remove(reaction), 950);
      });
    });
  }


  function workflowMascotCounts() {
    if (isClericalUser()) return { pending: 0, unread: 0, action: 0 };
    const unread = (state.inboxDocs || []).filter((doc) => {
      const ownRecipient = (Array.isArray(doc.recipients) ? doc.recipients : []).find((item) => item.userId === state.user?.userId);
      return ownRecipient ? !ownRecipient.acknowledgedAt : false;
    }).length;
    const followup = 0;
    const action = (state.actionDocs || []).length;
    return { pending: unread + followup + action, unread, followup, action };
  }

  function workflowMascotMarkup() {
    if (isClericalUser() || !state.user || !workflowMascotEnabled()) return '';
    const counts = workflowMascotCounts();
    const celebrating = Number(state.workflowMascotUntil || 0) > Date.now();

    if (celebrating) {
      return `<aside id="workflow-mascot-host" class="workflow-mascot-host workflow-mascot-progress" aria-live="polite">
        <div class="workflow-mascot-card">
          <div class="workflow-mascot-art workflow-rabbit">${mascotArt('bunny')}</div>
          <div class="workflow-mascot-bubble"><b>ฮึบๆ ไปกันต่อ</b><span>บันทึกงานเรียบร้อยแล้ว</span></div>
        </div>
      </aside>`;
    }

    if (counts.pending > 0) {
      const detail = counts.unread > 0
        ? `มีเอกสารรอรับทราบ ${counts.unread} งาน`
        : counts.followup > 0
          ? `มีเอกสารรอกดดำเนินการเสร็จสิ้น ${counts.followup} งาน`
          : `มีเอกสารรอดำเนินการ ${counts.action} งาน`;
      return `<aside id="workflow-mascot-host" class="workflow-mascot-host workflow-mascot-new" aria-live="polite">
        <div class="workflow-mascot-card">
          <div class="workflow-mascot-art workflow-duck">${mascotArt('duck')}</div>
          <div class="workflow-mascot-bubble"><b>ปื๊บๆ มีงานใหม่เข้ามานะ</b><span>${escapeHtml(detail)}</span></div>
        </div>
      </aside>`;
    }

    return `<aside id="workflow-mascot-host" class="workflow-mascot-host workflow-mascot-done" aria-live="polite">
      <div class="workflow-mascot-card workflow-bear-card">
        <div class="workflow-mascot-art workflow-bear">${mascotArt('bear')}</div>
        <div class="workflow-mascot-bubble"><b>งานเสร็จแล้ว</b><span>ไม่มีงานค้างในขณะนี้</span></div>
      </div>
      <div class="workflow-mascot-card workflow-panda-card">
        <div class="workflow-mascot-art workflow-panda">${mascotArt('panda')}</div>
        <div class="workflow-mascot-bubble"><b>พักสายตาสักนิดนะ</b><span>แพนด้ากำลังกินไม้ไผ่อยู่</span></div>
      </div>
    </aside>`;
  }

  function refreshWorkflowMascot() {
    if (isClericalUser()) return;
    const slot = document.getElementById('workflow-mascot-slot');
    const current = document.getElementById('workflow-mascot-host');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = workflowMascotMarkup().trim();
    const next = wrapper.firstElementChild;
    if (current && next) {
      current.replaceWith(next);
    } else if (slot) {
      slot.replaceChildren(...(next ? [next] : []));
    }
  }

  function triggerWorkflowMascotProgress() {
    if (isClericalUser() || !workflowMascotEnabled()) return;
    state.workflowMascotUntil = Date.now() + 4300;
    if (state.workflowMascotTimer) window.clearTimeout(state.workflowMascotTimer);
    state.workflowMascotTimer = window.setTimeout(() => {
      state.workflowMascotUntil = 0;
      refreshWorkflowMascot();
    }, 4400);
  }

  function openRoleGuide() {
    const guide = ROLE_GUIDES[guideRoleKey()] || ROLE_GUIDES['ครู'];
    const steps = guide.steps.map(([title, description], index) => `
      <div class="role-guide-step">
        <span>${index + 1}</span>
        <div><b>${escapeHtml(title)}</b><p>${escapeHtml(description)}</p></div>
      </div>`).join('');
    Swal.fire({
      title: guide.title,
      html: `<div class="role-guide-content"><p class="role-guide-intro">${escapeHtml(guide.intro)}</p>${steps}<div class="role-guide-tip">คำแนะนำ: ตรวจชื่อ เลขรับ เรื่อง และผู้รับทุกครั้งก่อนยืนยันการส่งเอกสาร</div></div>`,
      width: 720,
      confirmButtonText: 'ปิดคู่มือ',
      confirmButtonColor: state.displaySettings?.primary || '#b91c1c',
      customClass: { popup: 'role-guide-popup' },
    });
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
