  function settingsNavIcon(id) {
    const paths = {
      account: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5"/>',
      signature: '<path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5z"/><path d="m13.8 6.7 3.5 3.5"/>',
      users: '<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M17 11a3.5 3.5 0 1 0-1-6.8M17 14.5a4 4 0 0 1 4 4V20"/>',
      import: '<path d="M12 3v12m-5-5 5 5 5-5M4 19h16"/>',
      receive: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
      system: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      worklinks: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
      telegram: '<path d="m21 3-7.5 18-3.7-7.8L2 9.5 21 3Z"/><path d="m9.8 13.2 5-5"/>',
      data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[id] || paths.system}</svg>`;
  }

  function settingsNavButton(id, title, description, admin) {
    return `<button class="settings-nav-item ${admin ? 'settings-admin-item' : ''}" data-settings-section="${id}"><span class="settings-nav-icon">${settingsNavIcon(id)}</span><span><b>${title}</b><small>${description}</small></span></button>`;
  }

  function statusPill(ready, label) {
    return `<span class="settings-status ${ready ? 'is-ready' : 'is-missing'}">${ready ? '✓' : '!' } ${escapeHtml(label)}</span>`;
  }

  function settingsSectionMarkup(sectionId, isAdmin) {
    const user = state.user || {};
    const admin = state.appSettings?.admin || {};
    const defaults = state.appSettings?.defaults || { fromSender: 'สพป.ชม.2', operationMode: 'normal' };
    const signatureHtml = user.signatureDataUrl
      ? `<img class="settings-signature-preview" src="${user.signatureDataUrl}" alt="ตัวอย่างลายเซ็น">`
      : (user.signatureConfigured?'<div class="settings-empty-signature" data-signature-loading>กำลังโหลดตัวอย่างลายเซ็น…</div>':'<div class="settings-empty-signature">ยังไม่ได้ตั้งค่าลายเซ็น</div>');

    const sections = {
      account: `<section class="settings-content-section">
        <div class="user410"><strong>${escapeHtml((user.name||'?').slice(0,1))}</strong><div>
        <h2>${escapeHtml(user.name)}</h2><p>${escapeHtml(user.role)} · ${escapeHtml(user.department||'ยังไม่ระบุฝ่าย')}</p></div></div>
        <div class="settings-info-grid">
        <div><span>อีเมลในทะเบียน</span><b>${escapeHtml(user.email||'ไม่ได้ระบุ')}</b></div>
        <div><span>ชื่อบัญชีในทะเบียน</span><b>@${escapeHtml(user.username)}</b></div>
        <div><span>งานรอดำเนินการ</span><b>${state.actionDocs.length} ฉบับ</b></div>
        <div><span>รอรับทราบ</span><b>${state.inboxDocs.length} ฉบับ</b></div></div>
        <details style="margin:16px 0"><summary style="cursor:pointer">เวลาตอบสนองล่าสุด</summary>
        ${[['pdf.fetch','รับไฟล์ PDF'],['signature.fetch','รับลายเซ็น'],['quick.first','เปิดอ่านจนเห็นหน้าแรก'],['pdf.first','แสดงหน้าแรกในพื้นที่ทำงาน'],['stamp.prepare','เตรียมตราและไฟล์'],['stamp.saved','บันทึกตราเสร็จ']].map(([key,label])=>{
          const last=(window.WMK_TIMINGS||[]).slice().reverse().find(x=>x.name===key);
          return '<p>'+label+' · '+(last?(last.ms/1000).toFixed(2)+' วินาที':'—')+'</p>';
        }).join('')}
        <small>แต่ละขั้นอาจทำพร้อมกัน เวลารับไฟล์รวมการเตรียมล่วงหน้า</small></details>
        <p class="settings-lead">ติดต่อผู้ดูแลเพื่อแก้ไขข้อมูลทะเบียน ก่อนออกจากเครื่องที่ใช้ร่วมกันให้ออกจากระบบทุกครั้ง</p>
        <button class="btn btn-muted" id="mySignature410">ลายเซ็นของฉัน · ${user.signatureConfigured||user.signatureDataUrl?'ตั้งค่าแล้ว':'ยังไม่ได้ตั้งค่า'} →</button></section>`,
      signature: `<section class="settings-content-section"><h2>ลายเซ็นของฉัน</h2><p class="settings-lead">ลายเซ็นถูกอ่านจาก signatureFileId ในชีต Users</p><div class="settings-signature-card">${signatureHtml}<div><b>${user.signatureConfigured || user.signatureDataUrl ? 'ตั้งค่าลายเซ็นแล้ว' : 'ยังไม่ได้ตั้งค่าลายเซ็น'}</b><p>ผู้ดูแลระบบเป็นผู้เปลี่ยนไฟล์ลายเซ็น เพื่อป้องกันการนำลายเซ็นของบุคคลอื่นมาใช้</p></div></div></section>`,
      users: `<section class="settings-content-section"><h2>จัดการผู้ใช้งาน</h2><p class="settings-lead">จัดการรายชื่อผู้ใช้ บทบาท สถานะบัญชี และข้อมูลที่เกี่ยวข้องกับการใช้งาน</p><div class="settings-summary-card"><div class="user-admin-toolbar"><div><b>ผู้ใช้งานทั้งหมด ${Number(admin.counts?.users || 0)} คน</b><p>ผู้ดูแลเปลี่ยนสิทธิ์ได้จากรายชื่อด้านล่าง</p></div><button id="open-users-sheet" class="btn btn-muted" type="button">เปิดชีต Users</button></div><input id="admin-user-search" class="input mt-4" placeholder="ค้นหาชื่อ ชื่อผู้ใช้ บทบาท หรือฝ่าย"><select id="userFilter410" aria-label="กรองสถานะบัญชี" class="input mt-2"><option value="">ทุกสถานะ</option><option value="on">เปิดใช้งาน</option><option value="off">ปิดใช้งาน</option></select><p id="userCount410" aria-live="polite"></p><div id="admin-user-list" class="admin-user-list"><div class="settings-loading-row">กำลังอ่านรายชื่อผู้ใช้...</div></div></div></section>`,
      import: `<section class="settings-content-section"><h2>ค่าเริ่มต้นการนำเข้า</h2><p class="settings-lead">ค่าที่กำหนดจะถูกใส่ให้อัตโนมัติเมื่อเปิดหน้าต่างนำเข้าหนังสือใหม่</p><form id="import-defaults-form" class="settings-form"><label>หน่วยงานผู้ส่งเริ่มต้น<input class="input" name="fromSender" value="${escapeHtml(defaults.fromSender || 'สพป.ชม.2')}" required></label><label>รูปแบบการดำเนินงานเริ่มต้น<select class="input" name="operationMode"><option value="normal" ${defaults.operationMode === 'normal' ? 'selected' : ''}>ปกติ</option><option value="acting" ${defaults.operationMode === 'acting' ? 'selected' : ''}>รองรักษาการ</option><option value="director" ${defaults.operationMode === 'director' ? 'selected' : ''}>รองผู้อำนวยการไม่อยู่</option></select></label><button class="btn btn-primary" type="submit">บันทึกค่าเริ่มต้น</button></form></section>`,
      receive: `<section class="settings-content-section"><h2>เลขรับและปีทะเบียน</h2><p class="settings-lead">ระบบจะนำเลขรับล่าสุดมาบวก 1 สำหรับเอกสารฉบับถัดไป</p><form id="receive-settings-form" class="settings-form"><label>เลขรับล่าสุด<input class="input" type="number" min="0" step="1" name="lastNumber" value="${Number(admin.receive?.lastNumber || 0)}" required></label><label>ปีทะเบียน พ.ศ.<input class="input" type="number" min="2500" max="3000" step="1" name="year" value="${Number(admin.receive?.year || new Date().getFullYear() + 543)}" required></label><div class="settings-next-number">เลขถัดไป: <b id="next-receive-number">${escapeHtml(admin.receive?.nextNumber || '-')}</b></div><button class="btn btn-primary" type="submit">บันทึกเลขรับ</button></form></section>`,
      system: `<section class="settings-content-section"><h2>ตรวจสอบระบบ</h2><p class="settings-lead">ตรวจสอบการเชื่อมต่อ Google Sheet, Drive และหน้าเว็บ</p><div id="system-status-grid" class="system-status-grid">${statusPill(true, 'Google Sheet พร้อม')}${statusPill(admin.system?.rootFolderReady, 'ตั้งค่าโฟลเดอร์หลัก')}${statusPill(admin.system?.originalFolderReady, 'ตั้งค่าเอกสารต้นฉบับ')}${statusPill(admin.system?.stampedFolderReady, 'ตั้งค่าเอกสารประทับตรา')}${statusPill(admin.system?.signatureFolderReady, 'ตั้งค่าโฟลเดอร์ลายเซ็น')}${statusPill(Number(admin.system?.designedConcurrentUsers || 0) >= 15, 'รองรับพร้อมกัน 15 คน')}<div class="settings-version-row"><span>Frontend</span><b>${escapeHtml(admin.system?.frontendVersion || '-')}</b></div><div class="settings-version-row"><span>เอกสารในทะเบียน</span><b>${Number(admin.counts?.documents || 0)}</b></div></div>${admin.system?.healthChecks?.length?`<div class="system-health-list">${admin.system.healthChecks.map(row=>`<div class="settings-version-row"><span>${escapeHtml(row[0])}</span><b>${row[1]?'ผ่าน':'ตรวจไม่ผ่าน'} · ${escapeHtml(row[2]||'')}</b></div>`).join('')}</div>`:'<p class="settings-lead">สถานะเริ่มต้นแสดงการตั้งค่าที่บันทึกไว้ กด “ตรวจสอบอีกครั้ง” เพื่อทดสอบการเชื่อมต่อจริง</p>'}<div class="webapp-link-card"><div><b>ลิงก์สำหรับเปิดระบบและส่งให้ผู้ใช้งาน</b><p>ใช้ลิงก์ Google Apps Script Web App ที่ลงท้ายด้วย <code>/exec</code> เท่านั้น</p><div class="mobile-url-box">${escapeHtml(admin.system?.webAppUrl || 'ยังอ่านลิงก์ Web App ไม่ได้')}</div></div><button id="copy-webapp-url" class="btn btn-primary" type="button" ${admin.system?.webAppUrl ? '' : 'disabled'}>คัดลอกลิงก์</button></div><div class="settings-warning-box">หากเปิดในเบราว์เซอร์หนึ่งได้ แต่อีกเบราว์เซอร์เปิดไม่ได้ ให้ตรวจ Deployment ว่าอนุญาต “ทุกคน” หรือให้ผู้ใช้ลงชื่อเข้า Google ด้วยบัญชีที่ได้รับอนุญาต และตรวจการอนุญาตคุกกี้ของเว็บไซต์ Google</div><div class="settings-actions"><button id="refresh-system-status" class="btn btn-primary" type="button">ตรวจสอบอีกครั้ง</button></div></section>`,

      telegram: `<section class="settings-content-section wmk-tg-simple"><h2>ตั้งค่าการแจ้งเตือน Telegram</h2><p class="settings-lead">ตั้งค่าการแจ้งเตือนอัตโนมัติของระบบสารบรรณ</p><div id="telegram-settings-status" class="settings-warning-box">กำลังตรวจสอบสถานะ...</div><form id="telegram-settings-form" class="settings-form"><label class="switch-row"><span><b>เปิดใช้งาน Telegram</b><small>Auto</small></span><input type="checkbox" id="tg-enabled"></label><label class="switch-row"><span><b>แจ้งเตือนเอกสาร</b><small>Auto · เมื่อธุรการจ่ายเรื่องสำเร็จ</small></span><input type="checkbox" id="tg-doc-enabled"></label><div class="settings-warning-box">การส่งอัตโนมัติและส่งด้วยตนเองใช้ข้อความเดียวกัน: 📢 แจ้งหนังสือราชการ · เลขรับ · เรื่อง · ผู้ดำเนินงาน (รายชื่อผู้รับ หรือประชาสัมพันธ์ครู) · กรุณาตรวจสอบเอกสารด้วยครับ 🙏</div><div class="settings-actions"><button id="tg-save" class="btn btn-primary" type="submit">บันทึกการตั้งค่า</button><button id="tg-test" class="btn btn-muted" type="button">ทดสอบ Telegram</button></div></form></section>`,
      worklinks: `<section class="settings-content-section"><h2>จัดการลิงค์งาน</h2><p class="settings-lead">เพิ่ม แก้ไข ลบ และกำหนดรูปภาพของลิงก์ได้เฉพาะธุรการ</p><button class="btn btn-primary" type="button" id="settings-worklinks-open">เปิดหน้าจัดการลิงค์งาน</button></section>`,
      data: `<section class="settings-content-section"><h2>จัดการข้อมูล</h2><p class="settings-lead">เปิดทะเบียนและโฟลเดอร์จัดเก็บข้อมูลของระบบ</p><div class="data-link-grid"><button data-open-url="${escapeHtml(admin.documentsSheetUrl || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6"/></svg> ชีต Documents<small>${Number(admin.counts?.documents || 0)} รายการ</small></button><button data-open-url="${escapeHtml(admin.auditSheetUrl || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg> Audit Log<small>${Number(admin.counts?.audit || 0)} รายการ</small></button><button data-open-url="${escapeHtml(admin.folders?.original || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 19h16"/></svg> เอกสารต้นฉบับ</button><button data-open-url="${escapeHtml(admin.folders?.stamped || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg> เอกสารประทับตรา</button><button data-open-url="${escapeHtml(admin.folders?.attachments || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 12.5 7.1-7.1a3 3 0 0 1 4.2 4.2l-9.2 9.2a5 5 0 0 1-7.1-7.1l9.2-9.2"/></svg> ไฟล์แนบ</button><button data-open-url="${escapeHtml(admin.folders?.signatures || '')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5z"/></svg> ลายเซ็น</button></div><div class="settings-warning-box">เพื่อป้องกันการลบผิด ระบบยังไม่ใส่ปุ่ม “ล้างข้อมูลทั้งหมด” ในหน้าเว็บ การล้างข้อมูลให้ทำจาก Google Sheet และ Drive หลังสำรองข้อมูลแล้ว</div><button id="settings-open-download-center" class="btn btn-primary mt-4" type="button">เปิดศูนย์ดาวน์โหลดเอกสาร</button></section>`,
    };
    if (!isAdmin && ['users', 'import', 'receive', 'system', 'data'].includes(sectionId)) return sections.account;
    return sections[sectionId] || sections.account;
  }


  // V10.5 Work links: settings persist in Script Properties and are checked server-side.
  const WORK_LINK_ICONS = {mail:'อีเมล',book:'คู่มือ',github:'GitHub',sheet:'Google Sheets',link:'ลิงก์',folder:'โฟลเดอร์',calendar:'ปฏิทิน'};
  const WORK_LINK_ICON_PATHS = {
    mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v15M8 7h8M8 11h8"/>',
    github:'<path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.1-1.5 6.1-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6S17.5 1.3 15 3.1a13.2 13.2 0 0 0-7 0C5.5 1.3 4.3 1.6 4.3 1.6a4.8 4.8 0 0 0-.1 3.6A5.2 5.2 0 0 0 2.8 8.8c0 5.2 3.1 6.4 6.1 6.7A3.4 3.4 0 0 0 8 18.1V22"/>',
    sheet:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M9 9v12M15 9v12M4 14h16"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
    folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3"/>'
  };
  let workLinksCache = null;
  function workLinkIcon(item) {
    if (item.imageUrl && /^https:\/\//i.test(item.imageUrl)) return `<img class="wmk-worklink-image" src="${escapeHtml(item.imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
    const icon = WORK_LINK_ICON_PATHS[item.icon] || WORK_LINK_ICON_PATHS.link;
    return `<span class="wmk-worklink-svg"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span>`;
  }
  async function openWorkLinksModal(editImmediately = false) {
    if (!isClericalUser()) return;
    const overlay = document.createElement('div');
    overlay.className = 'wmk-worklinks-overlay';
    overlay.innerHTML = `<div class="wmk-worklinks-dialog" role="dialog" aria-modal="true" aria-label="ลิงค์งาน"><div class="wmk-worklinks-head"><h2>ลิงค์งาน</h2><div><button type="button" class="wmk-worklinks-edit"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></svg> จัดการลิงก์</button><button type="button" class="wmk-worklinks-close" aria-label="ปิด">×</button></div></div><p class="wmk-worklinks-subtitle">เลือกเมนูเพื่อเปิดใช้งานระบบต่าง ๆ</p><div class="wmk-worklinks-body">กำลังโหลด...</div></div>`;
    document.body.appendChild(overlay);
    const body = overlay.querySelector('.wmk-worklinks-body');
    const close = () => overlay.remove();
    overlay.querySelector('.wmk-worklinks-close').onclick = close;
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    const load = async () => {
      try { workLinksCache = await gasCall('getWmkWorkLinks', state.token); render(editImmediately); }
      catch(e) { body.textContent = 'โหลดลิงก์ไม่สำเร็จ: '+e.message; }
    };
    function render(editMode) {
      const links = Array.isArray(workLinksCache) ? workLinksCache : [];
      overlay.querySelector('.wmk-worklinks-edit').innerHTML = editMode ? '← กลับไปหน้าลิงก์' : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></svg> จัดการลิงก์';
      overlay.querySelector('.wmk-worklinks-edit').onclick = () => render(!editMode);
      if (!editMode) {
        body.innerHTML = `<div class="wmk-worklinks-grid">${links.map(item=>`<a class="wmk-worklink-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${workLinkIcon(item)}<strong>${escapeHtml(item.name)}</strong><span>เปิดเว็บไซต์ ↗</span></a>`).join('')}</div>`;
        return;
      }
      body.innerHTML = `<div class="wmk-worklinks-editor"><div class="wmk-worklinks-fields">${links.map((item,i)=>`<div class="wmk-worklinks-entry" data-index="${i}"><div class="wmk-worklinks-thumb">${workLinkIcon(item)}</div><label>ชื่อ<input class="input wl-name" value="${escapeHtml(item.name)}" maxlength="70"></label><label>ลิงก์ HTTPS<input class="input wl-url" value="${escapeHtml(item.url)}"></label><label>รูปแบบ<select class="input wl-icon">${Object.keys(WORK_LINK_ICONS).map(k=>`<option value="${k}" ${item.icon===k?'selected':''}>${WORK_LINK_ICONS[k]} ${k}</option>`).join('')}</select></label><label>URL รูปภาพ (ถ้ามี)<input class="input wl-image" placeholder="https://..." value="${escapeHtml(item.imageUrl||'')}"></label><button type="button" class="wmk-wl-remove" data-remove="${i}">ลบ</button></div>`).join('')}</div><div class="wmk-worklinks-editor-actions"><button type="button" class="wmk-wl-add">＋ เพิ่มลิงก์งานใหม่</button><button type="button" class="wmk-wl-save">บันทึกลิงก์งาน</button></div></div>`;
      function collect() { return Array.from(body.querySelectorAll('.wmk-worklinks-entry')).map(el=>({name:el.querySelector('.wl-name').value.trim(),url:el.querySelector('.wl-url').value.trim(),icon:el.querySelector('.wl-icon').value,imageUrl:el.querySelector('.wl-image').value.trim()})); }
      body.querySelector('.wmk-wl-add').onclick = () => {workLinksCache=[...collect(),{name:'ลิงก์ใหม่',url:'https://example.com',icon:'link',imageUrl:''}];render(true);};
      body.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{workLinksCache=collect().filter((_,i)=>i!==Number(b.dataset.remove));render(true);});
      body.querySelector('.wmk-wl-save').onclick = async () => {
        const data=collect();
        try { body.querySelector('.wmk-wl-save').disabled=true;workLinksCache=await gasCall('saveWmkWorkLinks',state.token,data);render(false);Swal.fire({icon:'success',title:'บันทึกลิงก์งานแล้ว',timer:1400,showConfirmButton:false}); }
        catch(e){showError(e);render(true);}
      };
    }
    load();
  }
  async function openSettingsPanel() {
    const settingsStarted=performance.now(),token=state.token;
    if(!state.appSettings){
      try{
        if(state.appSettingsPromise)await state.appSettingsPromise;
        if(token!==state.token)return;
        if(!state.appSettings){
          loading('กำลังเปิดการตั้งค่า');
          const value=await gasCall('getApplicationSettings',token,true,'wmk491');
          if(token!==state.token)return;state.appSettings=value;Swal.close();
        }
      }catch(e){Swal.close();showError(e);return;}
    }
    const isAdmin = isClericalUser() || isDocumentMaintenanceAdmin();
    let activeSection = 'account';
    const overlay = document.createElement('div');
    overlay.className = 'settings-backdrop wmk-settings-page';
    overlay.innerHTML = `<div class="settings-shell wmk-v303-settings-shell" role="dialog" aria-modal="true" aria-label="การตั้งค่า">
      <header class="wmk-v303-settings-header">
        <div class="wmk-v303-settings-header-title"><span class="wmk-v303-settings-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></svg></span><div><small>WMK SARABAN / SETTINGS</small><h1>การตั้งค่าระบบ</h1><p>จัดการบัญชี ความปลอดภัย และการตั้งค่าระบบสารบรรณ</p></div></div>
        <button class="settings-close wmk-v303-close" type="button" aria-label="ปิดการตั้งค่า">× <span>กลับหน้าหลัก</span></button>
      </header>
      <div class="wmk-v303-settings-stage">
        <aside class="settings-sidebar wmk-v303-settings-sidebar"><div class="settings-sidebar-head"><div><h2>การตั้งค่าของฉัน</h2><p>${escapeHtml(state.user.role)}</p></div></div>
          <div class="navSearch410"><input type="search" placeholder="ค้นหาเมนูตั้งค่า" aria-label="ค้นหาเมนูตั้งค่า"><small aria-live="polite"></small></div>
          <nav>
          <div class="wmk-settings-nav-group">บัญชีและความปลอดภัย</div>
          ${settingsNavButton('account','บัญชีของฉัน','ข้อมูลบัญชีและสิทธิ์')}
          ${settingsNavButton('signature','ลายเซ็นของฉัน','ตรวจสถานะลายเซ็น')}
          ${settingsNavButton('security495','PIN และอุปกรณ์','เปลี่ยน PIN ประวัติเข้าใช้และอุปกรณ์')}
          ${isAdmin ? `<div class="wmk-settings-nav-group">การจัดการสารบรรณ</div>
          ${isSystemDocumentAdmin()?settingsNavButton('login','หน้าเข้าสู่ระบบ','สื่อและประกาศ',true):''}
          ${isSystemDocumentAdmin()?settingsNavButton('pinreset495','รีเซ็ต PIN ผู้บริหาร','จัดการและล้าง PIN ผู้บริหาร',true):''}
          ${isSystemDocumentAdmin()?settingsNavButton('health499','สุขภาพระบบ & สำรองข้อมูล','Health, Backup, ตรวจ PDF',true):''}
          ${settingsNavButton('ops49','ศูนย์ควบคุม','กำหนดเวลา ตรารับ ระบบและประวัติ',true)}
          ${settingsNavButton('users','จัดการผู้ใช้งาน','ผู้ใช้และสิทธิ์',true)}
          ${settingsNavButton('import','ค่าเริ่มต้นการนำเข้า','ผู้ส่งและเส้นทาง',true)}
          ${settingsNavButton('receive','เลขรับและปีทะเบียน','เลขเอกสารถัดไป',true)}
          ${settingsNavButton('system','ตรวจสอบระบบ','สถานะระบบทั้งหมด',true)}
          ${isClericalUser() ? settingsNavButton('worklinks','ลิงค์งาน','เพิ่มและจัดการลิงก์',true) : ''}
          ${settingsNavButton('telegram','แจ้งเตือน Telegram','การแจ้งเตือนเอกสาร',true)}
          ${settingsNavButton('data','จัดการข้อมูล','ชีตและโฟลเดอร์',true)}` : ''}
        </nav><button class="settings-close-bottom" type="button">ปิดการตั้งค่า</button></aside>
        <main id="settings-content" class="settings-content wmk-v303-settings-content"></main>
      </div></div>`;
    document.body.appendChild(overlay);

    const finder=overlay.querySelector('.navSearch410 input');
    finder.oninput=()=>{
      const q=finder.value.trim().toLocaleLowerCase('th');
      let hits=0;
      overlay.querySelectorAll('[data-settings-section]').forEach(b=>{
        const match=b.textContent.toLocaleLowerCase('th').includes(q);
        b.classList.toggle('noMatch410',!match);if(match)hits++;
      });
      overlay.querySelectorAll('.wmk-settings-nav-group').forEach(g=>g.classList.toggle('noMatch410',!!q));
      finder.nextElementSibling.textContent=q?(hits?'พบ '+hits+' หมวด':'ไม่พบหมวดที่ค้นหา'):'';
    };
    const content = overlay.querySelector('#settings-content');
    let adminSnapshotPromise=null;
    const ensureAdminSnapshot_=()=>{
      if(state.appSettings?.admin)return Promise.resolve(state.appSettings);
      if(adminSnapshotPromise)return adminSnapshotPromise;
      const currentToken=state.token;
      adminSnapshotPromise=gasCall('getApplicationSettings',currentToken,false).then(value=>{
        if(currentToken!==state.token)throw Error('เซสชันเปลี่ยนแล้ว');
        state.appSettings=value;return value;
      }).finally(()=>{adminSnapshotPromise=null;});
      return adminSnapshotPromise;
    };
    content.addEventListener('submit',e=>{
      if(!['telegram-settings-form','receive-settings-form','import-defaults-form'].includes(e.target.id))return;
      if(!confirm('ยืนยันการบันทึกการตั้งค่าของโรงเรียน')){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    const renderSection = (sectionId) => {
      activeSection=sectionId;
      if(isAdmin&&['users','import','receive','system','data'].includes(sectionId)&&!state.appSettings?.admin){
        overlay.querySelectorAll('[data-settings-section]').forEach(b=>{const on=b.dataset.settingsSection===sectionId;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');});
        content.scrollTop=0;content.innerHTML='<div class="settings-loading-row" role="status">กำลังโหลดข้อมูลผู้ดูแลระบบ…</div>';
        ensureAdminSnapshot_().then(()=>{if(token===state.token&&activeSection===sectionId&&overlay.isConnected)renderSection(sectionId);}).catch(error=>{if(overlay.isConnected)content.innerHTML=`<div class="settings-warning-box">โหลดข้อมูลผู้ดูแลไม่สำเร็จ: ${escapeHtml(error.message||error)}</div>`;});
        return;
      }
      if(sectionId==='ops49'&&isAdmin){
        overlay.querySelectorAll('[data-settings-section]').forEach(b=>{
          const on=b.dataset.settingsSection===sectionId;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');
        });
        content.scrollTop=0;return deskTools49.admin(content);
      }
      if(sectionId==='security495'){
        overlay.querySelectorAll('[data-settings-section]').forEach(b=>{const on=b.dataset.settingsSection===sectionId;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');});
        content.scrollTop=0;return renderSecurity495_(content);
      }
      if(sectionId==='pinreset495'&&isSystemDocumentAdmin()){
        overlay.querySelectorAll('[data-settings-section]').forEach(b=>{const on=b.dataset.settingsSection===sectionId;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');});
        content.scrollTop=0;return renderAdminPinReset495_(content);
      }
      if(sectionId==='health499'&&isSystemDocumentAdmin()){
        overlay.querySelectorAll('[data-settings-section]').forEach(b=>{const on=b.dataset.settingsSection===sectionId;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');});
        content.scrollTop=0;
        content.innerHTML='<div class="settings-loading-row" role="status">กำลังโหลดศูนย์สุขภาพระบบและสำรองข้อมูล…</div>';
        window.wmkRunModule410('upgrade499',()=>window.wmkRenderHealthBackup499(content)).catch(()=>{});
        return;
      }
      content.scrollTop=0;
      overlay.querySelectorAll('[data-settings-section]').forEach(b=>b.setAttribute('aria-current',b.dataset.settingsSection===sectionId?'page':'false'));
      content.innerHTML = `<div class="wmk-v303-settings-content-wrap"><div class="wmk-v303-settings-breadcrumb">การตั้งค่าระบบ <span>›</span> ${escapeHtml(({account:"บัญชีของฉัน",signature:"ลายเซ็น",users:"จัดการผู้ใช้",import:"ค่าเริ่มต้น",receive:"เลขรับและปีทะเบียน",system:"ตรวจสอบระบบ",worklinks:"ลิงก์งาน",telegram:"Telegram",data:"จัดการข้อมูล"})[sectionId] || "การตั้งค่า")}</div><div class="wmk-v303-settings-card">${settingsSectionMarkup(sectionId, isAdmin)}</div></div>`;
      overlay.querySelectorAll('[data-settings-section]').forEach((button) => button.classList.toggle('active', button.dataset.settingsSection === sectionId));
      if(sectionId==='login'&&isSystemDocumentAdmin())return loginSettings410(content);
      bindSettingsSection(sectionId);
      if(sectionId==='signature'&&state.user.signatureConfigured&&!state.user.signatureDataUrl){
        const token=state.token,card=content.querySelector('.settings-signature-card');
        gasCall('getMySignaturePreview',token).then(result=>{
          if(token!==state.token||activeSection!=='signature'||!card?.isConnected)return;
          state.user.signatureDataUrl=result?.dataUrl||'';
          const placeholder=card.querySelector('[data-signature-loading]');
          if(placeholder)placeholder.outerHTML=state.user.signatureDataUrl?`<img class="settings-signature-preview" src="${state.user.signatureDataUrl}" alt="ตัวอย่างลายเซ็น">`:'<div class="settings-empty-signature">ยังไม่ได้ตั้งค่าลายเซ็น</div>';
        }).catch(()=>{const placeholder=card?.querySelector('[data-signature-loading]');if(placeholder)placeholder.textContent='โหลดตัวอย่างลายเซ็นไม่สำเร็จ';});
      }
      if(sectionId === "worklinks") overlay.querySelector("#settings-worklinks-open")?.addEventListener("click",()=>{overlay.remove();openWorkLinksModal(true);});
    };

    const close = () => {overlay.remove();resumeDashboard406_();};

    const bindSettingsSection = (sectionId) => {
      if(sectionId==='account')overlay.querySelector('#mySignature410').onclick=()=>renderSection('signature');
      const usersButton = overlay.querySelector('#open-users-sheet');
      if (usersButton) usersButton.onclick = () => openExternal(state.appSettings?.admin?.usersSheetUrl);

      if (sectionId === 'users') {
        const list = overlay.querySelector('#admin-user-list');
        if(isSystemDocumentAdmin()){
          const btn=document.createElement('button');btn.type='button';btn.className='primary410';btn.textContent='เพิ่มหรือแก้ไขบุคลากรและลายเซ็น';btn.onclick=()=>deskTools49.admin(content,'people');list.before(btn);
        }
        const search = overlay.querySelector('#admin-user-search');
        const filter=overlay.querySelector('#userFilter410');
        const renderAdminUsers = () => {
          const query = String(search?.value || '').trim().toLowerCase();
          const filtered = (state.adminUsers || []).filter(item=>!filter.value||filter.value===(item.active?'on':'off')).filter((item) => `${item.name} ${item.username} ${item.role} ${item.department || ''} ${item.email || ''}`.toLowerCase().includes(query));
          overlay.querySelector('#userCount410').textContent='พบ '+filtered.length+' บัญชี';
          list.innerHTML = filtered.length ? filtered.map((item) => `
            <div class="admin-user-row ${item.active ? '' : 'is-inactive'}">
              <div class="admin-user-avatar">${escapeHtml((item.name || item.username || '?').slice(0, 1))}</div>
              <div class="admin-user-main"><b>${escapeHtml(item.name || '-')}</b><span>@${escapeHtml(item.username)} • ${escapeHtml(item.role || '-')}</span><small>${escapeHtml(item.department || 'ยังไม่ระบุฝ่าย')}${item.email ? ' • ' + escapeHtml(item.email) : ''}</small></div>
              <div class="admin-user-flags">${isSystemDocumentAdmin()&&item.userId!==state.user.userId?`<button class="btn" data-access="${escapeHtml(item.userId)}">แก้สิทธิ์</button>`:''}<span class="mini-status ${item.active ? 'ok' : 'off'}">${item.active ? 'ใช้งาน' : 'ปิดบัญชี'}</span><span class="mini-status ${item.signatureConfigured ? 'ok' : 'neutral'}">${item.signatureConfigured ? 'มีลายเซ็น' : 'ไม่มีลายเซ็น'}</span></div>
            </div>`).join('') : '<div class="settings-empty-row">ไม่พบผู้ใช้ที่ตรงกับคำค้นหา</div>';
        };
        filter.onchange=renderAdminUsers;
        if (search) search.oninput = debounce_(renderAdminUsers,120);
        list.onclick=e=>{
          const item=state.adminUsers.find(u=>u.userId===e.target.closest('[data-access]')?.dataset.access);
          if(!item||!isSystemDocumentAdmin())return;
          const a=office410('สิทธิ์ของ '+item.name,'access410');
          a.innerHTML=`<form class="form410"><label>บทบาท<select name="role">${['ธุรการ','รองผู้อำนวยการ','ผู้อำนวยการ','ครู','ผู้ดูแลระบบสารบรรณ'].map(r=>`<option ${r===item.role?'selected':''}>${r}</option>`).join('')}</select></label>
            <label><input type="checkbox" name="active" ${item.active?'checked':''}> เปิดใช้งานบัญชี</label><button class="primary410">บันทึกสิทธิ์</button></form>`;
          a.querySelector('form').onsubmit=async ev=>{
            ev.preventDefault();
            const f=ev.currentTarget,b=f.querySelector('button');
            if(b.disabled||!confirm('ยืนยันการแก้สิทธิ์ บัญชีนี้จะต้องเข้าสู่ระบบใหม่'))return;
            b.disabled=true;
            try{
              const r=await gasCall('setUserAccess410',state.token,{userId:item.userId,role:f.elements.role.value,active:f.elements.active.checked,updatedAt:item.updatedAt});
              if(!a.isConnected)return;
              Object.assign(item,r);a.closest('.office410').remove();renderAdminUsers();notifyDashboardChange_();
              Swal.fire('บันทึกสิทธิ์แล้ว','','success');
            }catch(err){showError(err);}finally{b.disabled=false;}
          };
        };
        gasCall('listUsersForAdmin', state.token)
          .then((result) => {
            if(!list.isConnected)return;state.adminUsers = result.users || [];
            renderAdminUsers();
          })
          .catch((error) => { list.innerHTML = `<div class="settings-error-row">${escapeHtml(error.message || error)}</div>`; });
      }

      if (sectionId === 'telegram') {
        const form=overlay.querySelector('#telegram-settings-form');
        const status=overlay.querySelector('#telegram-settings-status');
        const enabled=overlay.querySelector('#tg-enabled');
        const docEnabled=overlay.querySelector('#tg-doc-enabled');
        const sendTest=form.querySelector('#tg-test'), savePrefs=form.querySelector('#tg-save');
        sendTest.disabled=savePrefs.disabled=true;
        let savedSettings=null, savedChatId='';
        const load=async()=>{
          try {
            const result=await gasCall('getTelegramNotificationSettings',state.token);
            sendTest.disabled=!result.configured;savePrefs.disabled=false;
            savedSettings=result.settings||{}; savedChatId=result.chatId||'';
            enabled.checked=savedSettings.enabled===true || savedSettings.enabled==='true';
            docEnabled.checked=savedSettings.documentEnabled===true || savedSettings.documentEnabled==='true';
            status.textContent=result.configured?'พบการตั้งค่า Telegram · ตรวจสอบสวิตช์ Auto ด้านล่าง':'ยังไม่ได้ตั้งค่า Bot Token หรือ Chat ID';
          } catch(error){status.textContent=error.message||String(error);}
        };
        load();
        form.onsubmit=async(event)=>{
          event.preventDefault();
          if(!savedSettings){Swal.fire('ยังโหลดค่าไม่สำเร็จ','กรุณาลองใหม่','warning');return;}
          const payload={...savedSettings,enabled:enabled.checked,documentEnabled:docEnabled.checked,chatId:savedChatId};
          loading('กำลังบันทึกการตั้งค่า Telegram...');
          try {
            const result=await gasCall('saveTelegramNotificationSettings',state.token,payload);
            savedSettings=result.settings||payload;
            enabled.checked=!!savedSettings.enabled;docEnabled.checked=!!savedSettings.documentEnabled;
            status.textContent='บันทึกแล้ว · Auto Telegram: '+(enabled.checked?'เปิด':'ปิด')+' · แจ้งเตือนเอกสาร: '+(docEnabled.checked?'เปิด':'ปิด');
            Swal.fire('บันทึกสำเร็จ','ยืนยันการตั้งค่าจากระบบแล้ว','success');
          } catch(error){showError(error);}
        };
        overlay.querySelector('#tg-test').onclick=async()=>{
          const result=await Swal.fire({title:'ทดสอบ Telegram',text:'ส่งข้อความทดสอบไปยังกลุ่ม Telegram?',showCancelButton:true,confirmButtonText:'ทดสอบ',cancelButtonText:'ยกเลิก'});
          if(!result.isConfirmed)return;
          loading('กำลังส่งข้อความทดสอบ...');
          try{await gasCall('sendTelegramAdminTest',state.token,'✅ ทดสอบ Telegram ระบบสารบรรณ');Swal.fire('สำเร็จ','ส่งข้อความทดสอบแล้ว','success');}
          catch(error){showError(error);}
        };
      }

      const importForm = overlay.querySelector('#import-defaults-form');
      if (importForm) importForm.onsubmit = async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        loading('กำลังบันทึกค่าเริ่มต้น...');
        try {
          const result = await gasCall('saveImportDefaults', state.token, { fromSender: form.get('fromSender'), operationMode: form.get('operationMode') });
          state.appSettings.defaults = result.defaults;
          Swal.fire('สำเร็จ', 'บันทึกค่าเริ่มต้นการนำเข้าแล้ว', 'success');
        } catch (error) { showError(error); }
      };

      const receiveForm = overlay.querySelector('#receive-settings-form');
      if (receiveForm) {
        const updateNext = () => {
          const number = Number(receiveForm.elements.lastNumber.value || 0);
          const year = Number(receiveForm.elements.year.value || 0);
          overlay.querySelector('#next-receive-number').textContent = `${number + 1}/${year}`;
        };
        receiveForm.elements.lastNumber.oninput = updateNext;
        receiveForm.elements.year.oninput = updateNext;
        receiveForm.onsubmit = async (event) => {
          event.preventDefault();
          loading('กำลังบันทึกเลขรับ...');
          try {
            const result = await gasCall('saveReceiveSettings', state.token, { lastNumber: Number(receiveForm.elements.lastNumber.value), year: Number(receiveForm.elements.year.value) });
            state.appSettings.admin.receive = result.receive;
            overlay.querySelector('#next-receive-number').textContent = result.receive.nextNumber;
            Swal.fire('สำเร็จ', `เลขรับถัดไปคือ ${result.receive.nextNumber}`, 'success');
          } catch (error) { showError(error); }
        };
      }

      const copyWebAppButton = overlay.querySelector('#copy-webapp-url');
      if (copyWebAppButton) copyWebAppButton.onclick = () => copyTextToClipboard(state.appSettings?.admin?.system?.webAppUrl, 'คัดลอกลิงก์ Web App สำหรับส่งให้ผู้ใช้งานแล้ว');

      const refreshStatus = overlay.querySelector('#refresh-system-status');
      if (refreshStatus) refreshStatus.onclick = async () => {
        loading('กำลังตรวจสอบระบบ...');
        try {
          const result = await gasCall('refreshAdminSystemStatus', state.token);
          state.appSettings.admin = result.admin;
          Swal.close();
          renderSection('system');
        } catch (error) { showError(error); }
      };

      overlay.querySelectorAll('[data-open-url]').forEach((button) => button.onclick = () => openExternal(button.dataset.openUrl));
      const downloadButton = overlay.querySelector('#settings-open-download-center');
      if (downloadButton) downloadButton.onclick = () => { close(); openDownloadCenter(); };
    };

    overlay.querySelectorAll('[data-settings-section]').forEach((button) => button.onclick = () => renderSection(button.dataset.settingsSection));
    overlay.querySelectorAll('.settings-close, .settings-close-bottom').forEach((button) => button.onclick = close);
    overlay.onclick = (event) => { if (event.target === overlay) close(); };
    renderSection(activeSection);
    metric410('settings.open',settingsStarted);
  }

  function openDocumentManagementMenu() {
    if (!canManageDocumentRecipients()) {
      Swal.fire('ไม่มีสิทธิ์ใช้งาน', 'เมนูจัดการใช้ได้เฉพาะธุรการ รองผู้อำนวยการ และผู้อำนวยการ', 'warning');
      return;
    }
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop document-manage-backdrop';
    overlay.innerHTML = `<div class="modal-panel document-manage-menu-panel">
      <div class="document-manage-menu-heading">
        <div><span class="document-manage-kicker">จัดการเอกสารรับ</span><h2>เลือกสิ่งที่ต้องการดำเนินการ</h2><p>แก้ไขรายชื่อผู้รับ หรือดาวน์โหลด PDF ตามช่วงเวลา</p></div>
        <button class="text-2xl close-modal" type="button" aria-label="ปิด">×</button>
      </div>
      <div class="document-manage-option-grid">
        <button id="open-recipient-manager" class="document-manage-option recipient-option" type="button">
          <span class="document-manage-option-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M17 11a3.5 3.5 0 1 0-1-6.8M17 14.5a4 4 0 0 1 4 4V20"/></svg></span><span><b>แก้ไขผู้รับ</b><small>เพิ่มผู้รับที่ตกหล่น หรือลบผู้รับเดิมด้วย Checkbox โดยรักษาสถานะของคนที่ยังเลือกไว้</small></span><i>›</i>
        </button>
        <button id="open-pdf-download-manager" class="document-manage-option download-option" type="button">
          <span class="document-manage-option-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 19h16"/></svg></span><span><b>ดาวน์โหลดเอกสาร</b><small>เลือก PDF รายวัน รายสัปดาห์ รายเดือน หรือช่วงวันที่ และรวมหลายไฟล์เป็น ZIP</small></span><i>›</i>
        </button>
      </div>
      <div class="document-manage-permission-note">สิทธิ์เมนูนี้: ธุรการ • รองผู้อำนวยการ • ผู้อำนวยการ</div>
    </div>`;
    document.body.appendChild(overlay);
    const close = () => {overlay.remove();resumeDashboard406_();};
    overlay.querySelector('.close-modal').onclick = close;
    overlay.onclick = (event) => { if (event.target === overlay) close(); };
    overlay.querySelector('#open-recipient-manager').onclick = () => { close(); openRecipientManagementModal(); };
    overlay.querySelector('#open-pdf-download-manager').onclick = () => { close(); openDownloadCenter(); };
  }

  function recipientStatusLabel(recipient) {
    if (!recipient) return { text: 'ยังไม่ได้ส่ง', className: 'not-assigned' };
    if (recipient.acknowledgedAt) return { text: 'รับทราบแล้ว', className: 'acknowledged' };
    if (recipient.openedAt) return { text: 'เปิดอ่านแล้ว', className: 'opened' };
    return { text: 'ยังไม่ได้รับทราบ', className: 'pending' };
  }

  async function openRecipientManagementModal() {
    if (!canManageDocumentRecipients()) {
      Swal.fire('ไม่มีสิทธิ์ใช้งาน', 'แก้ไขผู้รับได้เฉพาะธุรการ รองผู้อำนวยการ และผู้อำนวยการ', 'warning');
      return;
    }
    const documents = sortDocumentsByReceiveNumberDesc(state.allDocs || []);
    if (!documents.length) {
      Swal.fire('ยังไม่มีเอกสาร', 'ไม่พบเอกสารสำหรับแก้ไขผู้รับ', 'info');
      return;
    }

    loading('กำลังอ่านรายชื่อผู้ใช้...');
    let users;
    try {
      users = await gasCall('listActiveUsers', state.token);
      Swal.close();
    } catch (error) {
      showError(error);
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop recipient-manager-backdrop';
    overlay.innerHTML = `<div class="modal-panel recipient-manager-panel">
      <div class="recipient-manager-heading">
        <div><span class="document-manage-kicker">จัดการผู้รับเอกสาร</span><h2>เพิ่มหรือลบผู้รับ</h2><p>ติ๊กชื่อที่ต้องการให้เป็นผู้รับ และเอาเครื่องหมายถูกออกจากชื่อที่ต้องการลบ</p></div>
        <button class="text-2xl close-modal" type="button" aria-label="ปิด">×</button>
      </div>
      <div class="recipient-manager-layout">
        <section class="recipient-document-picker">
          <label  for="recipient-document-search">ค้นหาเอกสาร</label>
          <input id="recipient-document-search" class="input" placeholder="เลขรับ เรื่อง หรือผู้ส่ง">
          <label  for="recipient-document-select">เลือกเอกสาร</label>
          <select id="recipient-document-select" class="input"><option value="">— กรุณาเลือกเอกสาร —</option></select>
          <div id="recipient-document-summary" class="recipient-document-summary"><p>เลือกเอกสารเพื่อแก้ไขรายชื่อผู้รับ</p></div>
          <div class="recipient-manager-warning"><b>สำคัญ</b><span>ผู้รับที่ยังคงติ๊กอยู่จะรักษาวันที่เปิดอ่านและสถานะรับทราบเดิมไว้</span></div>
        </section>
        <section class="recipient-user-section">
          <div class="recipient-user-toolbar">
            <div><h3>รายชื่อผู้ใช้งาน</h3><p id="recipient-selection-summary">ยังไม่ได้เลือกเอกสาร</p></div>
            <div class="recipient-quick-actions"><button id="recipient-select-all" class="btn btn-muted text-xs" type="button" disabled>เลือกทั้งหมด</button><button id="recipient-clear-all" class="btn btn-muted text-xs" type="button" disabled>ยกเลิกทั้งหมด</button></div>
          </div>
          <input id="recipient-user-search" class="input" placeholder="ค้นหาชื่อ บทบาท หรือฝ่าย" disabled>
          <div id="recipient-user-list" class="recipient-user-list"><div class="recipient-empty-state">กรุณาเลือกเอกสารก่อน</div></div>
        </section>
      </div>
      <div class="recipient-manager-footer"><button class="btn btn-muted close-modal-bottom" type="button">ยกเลิก</button><button id="save-document-recipients" class="btn btn-primary" type="button" disabled>บันทึกการแก้ไขผู้รับ</button></div>
    </div>`;
    document.body.appendChild(overlay);

    const documentSearch = overlay.querySelector('#recipient-document-search');
    const documentSelect = overlay.querySelector('#recipient-document-select');
    const documentSummary = overlay.querySelector('#recipient-document-summary');
    const userSearch = overlay.querySelector('#recipient-user-search');
    const userList = overlay.querySelector('#recipient-user-list');
    const selectionSummary = overlay.querySelector('#recipient-selection-summary');
    const selectAllButton = overlay.querySelector('#recipient-select-all');
    const clearAllButton = overlay.querySelector('#recipient-clear-all');
    const saveButton = overlay.querySelector('#save-document-recipients');
    let selectedDocument = null;
    let initialRecipientIds = new Set();
    let selectedUserIds = new Set();
    let recipientByUserId = new Map();
    let userPool = users.slice();

    const close = () => {overlay.remove();resumeDashboard406_();};
    overlay.querySelector('.close-modal').onclick = close;
    overlay.querySelector('.close-modal-bottom').onclick = close;
    overlay.onclick = (event) => { if (event.target === overlay) close(); };

    const renderDocumentOptions = () => {
      const query = String(documentSearch.value || '').trim().toLowerCase();
      const previous = documentSelect.value;
      const filtered = documents.filter((doc) => `${doc.recvNo} ${doc.subject} ${doc.fromSender}`.toLowerCase().includes(query));
      documentSelect.innerHTML = `<option value="">— กรุณาเลือกเอกสาร —</option>${filtered.map((doc) => `<option value="${escapeHtml(doc.docId)}">${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</option>`).join('')}`;
      if (filtered.some((doc) => doc.docId === previous)) documentSelect.value = previous;
      if (!filtered.length) documentSelect.innerHTML = '<option value="">ไม่พบเอกสารที่ค้นหา</option>';
      if (previous && !filtered.some((doc) => doc.docId === previous)) selectDocument('');
    };

    const updateSelectionSummary = () => {
      if (!selectedDocument) {
        selectionSummary.textContent = 'ยังไม่ได้เลือกเอกสาร';
        return;
      }
      const added = [...selectedUserIds].filter((id) => !initialRecipientIds.has(id)).length;
      const removed = [...initialRecipientIds].filter((id) => !selectedUserIds.has(id)).length;
      const retained = [...selectedUserIds].filter((id) => initialRecipientIds.has(id)).length;
      selectionSummary.textContent = `ผู้รับ ${selectedUserIds.size} คน • เพิ่ม ${added} • ลบ ${removed} • คงเดิม ${retained}`;
    };

    const renderUsers = () => {
      if (!selectedDocument) {
        userList.innerHTML = '<div class="recipient-empty-state">กรุณาเลือกเอกสารก่อน</div>';
        return;
      }
      const query = String(userSearch.value || '').trim().toLowerCase();
      const filtered = userPool.filter((user) => `${user.name} ${user.username || ''} ${user.role || ''} ${user.department || ''}`.toLowerCase().includes(query));
      if (!filtered.length) {
        userList.innerHTML = '<div class="recipient-empty-state">ไม่พบรายชื่อที่ค้นหา</div>';
        return;
      }
      userList.innerHTML = filtered.map((user) => {
        const recipient = recipientByUserId.get(user.userId);
        const status = recipientStatusLabel(recipient);
        return `<label class="recipient-checkbox-row ${selectedUserIds.has(user.userId) ? 'is-selected' : ''}">
          <input type="checkbox" class="recipient-user-check" value="${escapeHtml(user.userId)}" ${selectedUserIds.has(user.userId) ? 'checked' : ''}>
          <span class="recipient-check-visual" aria-hidden="true"></span>
          <span class="recipient-user-info"><b>${escapeHtml(user.name)}</b><small>${escapeHtml(user.role)}${user.department ? ' • ' + escapeHtml(user.department) : ''}</small></span>
          <span class="recipient-status-chip ${status.className}">${escapeHtml(status.text)}</span>
        </label>`;
      }).join('');
      userList.querySelectorAll('.recipient-user-check').forEach((input) => {
        input.onchange = () => {
          if (input.checked) selectedUserIds.add(input.value); else selectedUserIds.delete(input.value);
          updateSelectionSummary();
          renderUsers();
        };
      });
    };

    let selectionRequest=0;
    const selectDocument=async(docId)=>{
      const ticket=++selectionRequest,token=state.token;
      selectedDocument=documents.find(doc=>doc.docId===docId)||null;
      recipientByUserId=new Map();initialRecipientIds=new Set();selectedUserIds=new Set();
      userPool=users.slice();
      const enabled=!!selectedDocument;
      userSearch.disabled=!enabled;selectAllButton.disabled=true;clearAllButton.disabled=true;saveButton.disabled=true;
      if(!selectedDocument){
        documentSummary.innerHTML='<p>เลือกเอกสารเพื่อแก้ไขรายชื่อผู้รับ</p>';userSearch.value='';renderUsers();updateSelectionSummary();return;
      }
      documentSummary.innerHTML='<p>กำลังโหลดรายชื่อผู้รับของเอกสาร…</p>';
      userList.innerHTML='<div class="recipient-empty-state">กำลังโหลดรายชื่อผู้รับ…</div>';
      try{
        const detail=await ensureDocumentDetails_(docId);
        if(ticket!==selectionRequest||token!==state.token||!overlay.isConnected)return;
        const recipients=detail.recipients||[];
        recipientByUserId=new Map(recipients.map(recipient=>[recipient.userId,recipient]));
        const activeIds=new Set(users.map(user=>user.userId));
        const inactiveRecipientUsers=recipients.filter(recipient=>!activeIds.has(recipient.userId)).map(recipient=>({
          userId:recipient.userId,username:'',name:recipient.name||recipient.email||recipient.userId,
          role:'บัญชีเดิม/ปิดใช้งาน',email:recipient.email||'',department:''
        }));
        userPool=[...users,...inactiveRecipientUsers];
        initialRecipientIds=new Set(recipients.map(recipient=>recipient.userId));
        selectedUserIds=new Set(initialRecipientIds);
        selectAllButton.disabled=false;clearAllButton.disabled=false;saveButton.disabled=false;
        documentSummary.innerHTML=`<div class="recipient-summary-number">เลขรับ ${escapeHtml(selectedDocument.recvNo||'-')}</div><h3>${escapeHtml(selectedDocument.subject||'-')}</h3><p><b>จาก:</b> ${escapeHtml(selectedDocument.fromSender||'-')}</p><div class="recipient-summary-count">ผู้รับเดิม ${recipients.length} คน • รับทราบแล้ว ${recipients.filter(item=>item.acknowledgedAt).length} คน</div>`;
        updateSelectionSummary();renderUsers();
      }catch(error){
        if(ticket!==selectionRequest||!overlay.isConnected)return;
        documentSummary.innerHTML=`<p class="text-red-600">โหลดรายชื่อผู้รับไม่สำเร็จ: ${escapeHtml(error.message||error)}</p>`;
        userList.innerHTML='<div class="recipient-empty-state">ลองเลือกเอกสารอีกครั้ง</div>';
      }
    };


    documentSearch.oninput = renderDocumentOptions;
    documentSelect.onchange = () => selectDocument(documentSelect.value);
    userSearch.oninput = renderUsers;
    selectAllButton.onclick = () => { selectedUserIds = new Set(userPool.map((user) => user.userId)); updateSelectionSummary(); renderUsers(); };
    clearAllButton.onclick = () => { selectedUserIds.clear(); updateSelectionSummary(); renderUsers(); };

    saveButton.onclick = async () => {
      if (!selectedDocument) return;
      if (!selectedUserIds.size) {
        Swal.fire('ยังไม่มีผู้รับ', 'กรุณาเลือกผู้รับอย่างน้อย 1 คน เพื่อป้องกันเอกสารไม่มีผู้รับ', 'warning');
        return;
      }
      const userMap = new Map(userPool.map((user) => [user.userId, user]));
      const addedIds = [...selectedUserIds].filter((id) => !initialRecipientIds.has(id));
      const removedIds = [...initialRecipientIds].filter((id) => !selectedUserIds.has(id));
      const retainedIds = [...selectedUserIds].filter((id) => initialRecipientIds.has(id));
      const removedAcknowledged = removedIds.filter((id) => recipientByUserId.get(id)?.acknowledgedAt);
      const names = (ids) => ids.map((id) => userMap.get(id)?.name || recipientByUserId.get(id)?.name || id);
      const warningHtml = removedAcknowledged.length
        ? `<div class="recipient-confirm-danger"><b>มีผู้ที่รับทราบแล้วถูกลบ ${removedAcknowledged.length} คน</b><span>${names(removedAcknowledged).map(escapeHtml).join(', ')}</span></div>` : '';
      const confirmation = await Swal.fire({
        title: 'ยืนยันการแก้ไขผู้รับ?',
        html: `<div class="recipient-confirm-summary"><div><span>เพิ่ม</span><b>${addedIds.length} คน</b><small>${names(addedIds).map(escapeHtml).join(', ') || '-'}</small></div><div><span>ลบ</span><b>${removedIds.length} คน</b><small>${names(removedIds).map(escapeHtml).join(', ') || '-'}</small></div><div><span>คงเดิม</span><b>${retainedIds.length} คน</b></div></div>${warningHtml}<p class="recipient-confirm-note">สถานะของผู้รับที่ยังคงเลือกอยู่จะไม่ถูกล้าง</p>`,
        icon: removedAcknowledged.length ? 'warning' : 'question',
        showCancelButton: true,
        confirmButtonText: 'ยืนยันการแก้ไขผู้รับ',
        cancelButtonText: 'กลับไปตรวจสอบ',
        confirmButtonColor: removedAcknowledged.length ? '#b91c1c' : '#2563eb',
        reverseButtons: true,
      });
      if (!confirmation.isConfirmed) return;
      loading('กำลังบันทึกรายชื่อผู้รับ...');
      try {
        const result = await gasCall('updateDocumentRecipients', state.token, {
          docId: selectedDocument.docId,
          userIds: [...selectedUserIds],
          expectedRecipientIds: [...initialRecipientIds],
        });
        close();
        await loadDashboard(true);
        Swal.fire('บันทึกสำเร็จ', `เพิ่ม ${result.addedCount} คน • ลบ ${result.removedCount} คน • คงสถานะเดิม ${result.retainedCount} คน`, 'success');
      } catch (error) {
        showError(error);
      }
    };

    renderDocumentOptions();
  }

  function localDateKey(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function parseLocalDateInput(value) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function addLocalDays(date, amount) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + amount);
    return next;
  }

  function mondayOfWeek(date) {
    const day = date.getDay();
    return addLocalDays(date, day === 0 ? -6 : 1 - day);
  }

  function formatThaiDocumentDate(dateKey) {
    const date = parseLocalDateInput(dateKey);
    return date ? date.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'ไม่ทราบวันที่';
  }

  function sanitizeZipLabel(value) {
    return String(value || '').replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, '-').slice(0, 80);
  }

  function openDownloadCenter() {
    const docs = normalizedRoleKey() === 'ครู' ? state.inboxDocs : state.allDocs.length ? state.allDocs : [...state.actionDocs, ...state.inboxDocs];
    const unique = [...new Map(docs.map((doc) => [doc.docId, doc])).values()]
      .filter((doc) => doc.currentFileId)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const todayKey = localDateKey(new Date());
    const monthKey = todayKey.slice(0, 7);
    const weekMonday = mondayOfWeek(new Date());
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop download-manager-backdrop';
    overlay.innerHTML = `<div class="modal-panel download-manager-panel">
      <div class="download-manager-heading"><div><span class="document-manage-kicker">WMK DOCUMENT CENTER</span><h2>ดาวน์โหลดเอกสาร</h2><p>เลือกหนึ่งไฟล์เพื่อดาวน์โหลด PDF หรือเลือกหลายไฟล์เพื่อรวมเป็น ZIP</p></div><button class="text-2xl close-modal" type="button" aria-label="ปิด">×</button></div>
      <div class="download-period-tabs">
        <button class="download-period-tab active" data-download-mode="day" type="button">รายวัน</button>
        <button class="download-period-tab" data-download-mode="week" type="button">รายสัปดาห์</button>
        <button class="download-period-tab" data-download-mode="month" type="button">รายเดือน</button>
        <button class="download-period-tab" data-download-mode="custom" type="button">เลือกช่วงวันที่</button>
      </div>
      <div class="download-filter-panel">
        <div id="download-day-filter" class="download-filter-control"><label>วันที่<input id="download-day-value" class="input" type="date" value="${todayKey}"></label></div>
        <div id="download-week-filter" class="download-filter-control hide"><label>เลือกวันใดก็ได้ในสัปดาห์<input id="download-week-value" class="input" type="date" value="${localDateKey(weekMonday)}"></label><div id="download-week-label" class="download-range-label"></div></div>
        <div id="download-month-filter" class="download-filter-control hide"><label>เดือน<input id="download-month-value" class="input" type="month" value="${monthKey}"></label></div>
        <div id="download-custom-filter" class="download-filter-control download-custom-range hide"><label>ตั้งแต่วันที่<input id="download-start-value" class="input" type="date" value="${localDateKey(addLocalDays(new Date(), -6))}"></label><label>ถึงวันที่<input id="download-end-value" class="input" type="date" value="${todayKey}"></label></div>
        <input id="download-search" class="input download-search-input" placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง">
      </div>
      <div class="download-selection-toolbar"><div><b id="download-result-count">0 เอกสาร</b><span id="download-selected-count">เลือกแล้ว 0 ไฟล์</span></div><div><button id="select-all-download" class="btn btn-muted text-xs" type="button">เลือกทั้งหมดที่แสดง</button><button id="clear-download" class="btn btn-muted text-xs" type="button">ยกเลิกทั้งหมด</button></div></div>
      <div id="download-list" class="download-date-list"></div>
      <div id="download-progress" class="hide mt-4 wmk-download-progress" role="status" aria-live="polite"><div class="flex justify-between text-sm"><span id="download-progress-text">กำลังเตรียมไฟล์</span><span id="download-progress-percent">0%</span></div><div class="progress-track mt-2"><div id="download-progress-bar" class="progress-bar"></div></div></div>
      <div class="download-manager-footer"><span>ไฟล์ที่เลือกหลายรายการจะรวมเป็น ZIP อัตโนมัติ</span><button id="download-selected" class="btn btn-success" type="button">ดาวน์โหลดไฟล์ที่เลือก</button></div>
    </div>`;
    document.body.appendChild(overlay);

    let downloadBusy = false;
    let mode = 'day';
    let visibleDocs = [];
    const selectedIds = new Set();
    const close = () => { if (downloadBusy) return; overlay.remove(); };
    overlay.querySelector('.close-modal').onclick = close;
    overlay.onclick = (event) => { if (event.target === overlay) close(); };

    const dateRange = () => {
      if (mode === 'day') {
        const day = parseLocalDateInput(overlay.querySelector('#download-day-value').value);
        return day ? { start: day, end: day, label: localDateKey(day) } : null;
      }
      if (mode === 'week') {
        const selected = parseLocalDateInput(overlay.querySelector('#download-week-value').value);
        if (!selected) return null;
        const start = mondayOfWeek(selected);
        const end = addLocalDays(start, 6);
        overlay.querySelector('#download-week-label').textContent = `${formatThaiDocumentDate(localDateKey(start))} – ${formatThaiDocumentDate(localDateKey(end))}`;
        return { start, end, label: `${localDateKey(start)}_ถึง_${localDateKey(end)}` };
      }
      if (mode === 'month') {
        const match = overlay.querySelector('#download-month-value').value.match(/^(\d{4})-(\d{2})$/);
        if (!match) return null;
        const start = new Date(Number(match[1]), Number(match[2]) - 1, 1);
        const end = new Date(Number(match[1]), Number(match[2]), 0);
        return { start, end, label: `${match[1]}-${match[2]}` };
      }
      const start = parseLocalDateInput(overlay.querySelector('#download-start-value').value);
      const end = parseLocalDateInput(overlay.querySelector('#download-end-value').value);
      if (!start || !end || start > end) return null;
      return { start, end, label: `${localDateKey(start)}_ถึง_${localDateKey(end)}` };
    };

    const updateSelectedCount = () => {
      overlay.querySelector('#download-selected-count').textContent = `เลือกแล้ว ${selectedIds.size} ไฟล์`;
      overlay.querySelector('#download-selected').disabled = downloadBusy || selectedIds.size === 0;
    };

    const renderList = () => {
      const range = dateRange();
      const query = String(overlay.querySelector('#download-search').value || '').trim().toLowerCase();
      if (!range) {
        visibleDocs = [];
        overlay.querySelector('#download-list').innerHTML = '<div class="download-empty-state">กรุณาตรวจสอบช่วงวันที่ให้ถูกต้อง</div>';
        overlay.querySelector('#download-result-count').textContent = '0 เอกสาร';
        selectedIds.clear();
        updateSelectedCount();
        return;
      }
      const startKey = localDateKey(range.start);
      const endKey = localDateKey(range.end);
      visibleDocs = unique.filter((doc) => {
        const key = localDateKey(doc.createdAt);
        if (!key || key < startKey || key > endKey) return false;
        return !query || `${doc.recvNo} ${doc.subject} ${doc.fromSender}`.toLowerCase().includes(query);
      });
      // Keep selections when changing date range/search; download selected IDs persist until explicitly cleared.
      overlay.querySelector('#download-result-count').textContent = `${visibleDocs.length} เอกสาร`;
      if (!visibleDocs.length) {
        overlay.querySelector('#download-list').innerHTML = '<div class="download-empty-state"><b>ไม่พบเอกสารในช่วงเวลานี้</b><span>ลองเปลี่ยนวันที่หรือค้นหาด้วยคำอื่น</span></div>';
        updateSelectedCount();
        return;
      }
      const groups = new Map();
      visibleDocs.forEach((doc) => {
        const key = localDateKey(doc.createdAt) || 'unknown';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(doc);
      });
      overlay.querySelector('#download-list').innerHTML = [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([dateKey, groupDocs]) => {
        const groupIds = groupDocs.map((doc) => doc.docId);
        const allSelected = groupIds.every((id) => selectedIds.has(id));
        return `<section class="download-date-group" data-date-key="${escapeHtml(dateKey)}">
          <header><div><b>${escapeHtml(formatThaiDocumentDate(dateKey))}</b><span>${groupDocs.length} เอกสาร</span></div><button class="download-select-day" data-date-key="${escapeHtml(dateKey)}" type="button">${allSelected ? 'ยกเลิกวันนี้' : 'เลือกทั้งหมดวันนี้'}</button></header>
          <div class="download-day-documents">${groupDocs.map((doc) => `<label class="download-document-row ${selectedIds.has(doc.docId) ? 'is-selected' : ''}"><input type="checkbox" class="download-check" value="${escapeHtml(doc.docId)}" ${selectedIds.has(doc.docId) ? 'checked' : ''}><span class="download-check-visual"></span><span class="download-document-info"><b>${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</b><small>${escapeHtml(doc.fromSender)} • ${escapeHtml(doc.status)}</small></span><span class="download-pdf-badge">PDF</span></label>`).join('')}</div>
        </section>`;
      }).join('');
      overlay.querySelectorAll('.download-check').forEach((input) => {
        input.onchange = () => {
          if (input.checked) selectedIds.add(input.value); else selectedIds.delete(input.value);
          const list = overlay.querySelector('#download-list');
          const scroll = list.scrollTop;
          renderList();
          list.scrollTop = scroll;
        };
      });
      overlay.querySelectorAll('.download-select-day').forEach((button) => {
        button.onclick = () => {
          const dayDocs = visibleDocs.filter((doc) => localDateKey(doc.createdAt) === button.dataset.dateKey);
          const shouldSelect = !dayDocs.every((doc) => selectedIds.has(doc.docId));
          dayDocs.forEach((doc) => shouldSelect ? selectedIds.add(doc.docId) : selectedIds.delete(doc.docId));
          const list = overlay.querySelector('#download-list');
          const scroll = list.scrollTop;
          renderList();
          list.scrollTop = scroll;
        };
      });
      updateSelectedCount();
    };

    overlay.querySelectorAll('[data-download-mode]').forEach((button) => {
      button.onclick = () => {
        mode = button.dataset.downloadMode;
        overlay.querySelectorAll('[data-download-mode]').forEach((item) => item.classList.toggle('active', item === button));
        ['day', 'week', 'month', 'custom'].forEach((name) => overlay.querySelector(`#download-${name}-filter`).classList.toggle('hide', name !== mode));
        renderList();
      };
    });
    ['#download-day-value', '#download-week-value', '#download-month-value', '#download-start-value', '#download-end-value'].forEach((selector) => {
      overlay.querySelector(selector).onchange = renderList;
    });
    overlay.querySelector('#download-search').oninput = renderList;
    overlay.querySelector('#select-all-download').onclick = () => { visibleDocs.forEach((doc) => selectedIds.add(doc.docId)); renderList(); };
    overlay.querySelector('#clear-download').onclick = () => { selectedIds.clear(); renderList(); };
    overlay.querySelector('#download-selected').onclick = async () => {
      const ids = [...selectedIds];
      const downloadAction = overlay.querySelector('#download-selected');
      if (downloadAction.disabled) return;
      if (!ids.length) { Swal.fire('แจ้งเตือน', 'กรุณาเลือกเอกสารอย่างน้อย 1 ไฟล์', 'warning'); return; }
      const progress = overlay.querySelector('#download-progress');
      downloadAction.disabled = true;
      downloadBusy = true;
      progress.classList.remove('hide');
      try {
        if (ids.length === 1) {
          updateDownloadProgress(overlay, 0, 'กำลังรับ PDF (ไม่สามารถวัดไบต์ระหว่างโอนได้)');
          const result = await gasCall('getDocumentFile', state.token, ids[0], false);
          const downloadName = buildDocumentDownloadFileName(result.document);
          downloadBase64(result.file.base64, downloadName, 'application/pdf');
          updateDownloadProgress(overlay, 100, 'ดาวน์โหลด PDF สำเร็จ');
          return;
        }
        await window.wmkEnsureLibraries(['jszip']);
        const zip = new JSZip();
        // Bounded concurrency: reduce total wait without overwhelming Apps Script/Drive.
        // Progress represents actual completed file requests and JSZip compression,
        // not a simulated byte-level network progress indicator.
        let cursor = 0, finished = 0;
        const fetched = new Array(ids.length);
        const worker = async () => {
          while (cursor < ids.length) {
            const index = cursor++;
            const result = await gasCall('getDocumentFile', state.token, ids[index], false);
            if (!result?.file?.base64) throw new Error(`ไม่พบ PDF ลำดับที่ ${index + 1}`);
            fetched[index] = result;
            finished++;
            updateDownloadProgress(overlay, Math.round((finished / ids.length) * 70), `รับไฟล์แล้ว ${finished}/${ids.length}`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(3, ids.length) }, () => worker()));
        fetched.forEach((result) => {
          const downloadName = buildDocumentDownloadFileName(result.document);
          const safeName = uniqueFileName(zip, downloadName);
          zip.file(safeName, result.file.base64, { base64: true });
        });
        updateDownloadProgress(overlay, 70, 'กำลังบีบอัด ZIP');
        const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } }, (meta) => updateDownloadProgress(overlay, 70 + Math.round(meta.percent * .3), 'กำลังสร้าง ZIP'));
        const range = dateRange();
        downloadBlob(blob, `เอกสารราชการ-${sanitizeZipLabel(range?.label || todayKey)}-${ids.length}-ไฟล์.zip`);
        updateDownloadProgress(overlay, 100, 'สร้าง ZIP สำเร็จ');
      } catch (error) { showError(error); }
      finally { downloadBusy = false; downloadAction.disabled = selectedIds.size === 0; setTimeout(() => { if (progress.isConnected) progress.classList.add('hide'); }, 1800); }
    };
    renderList();
  }

  function updateDownloadProgress(overlay, percent, text) {
    percent = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    overlay.querySelector('#download-progress-bar').style.width = `${percent}%`;
    overlay.querySelector('#download-progress-percent').textContent = `${percent}%`;
    overlay.querySelector('#download-progress-text').textContent = text;
  }

  function uniqueFileName(zip, name) {
    const safe = String(name || 'document.pdf').replace(/[\\/:*?"<>|]/g, '_');
    if (!zip.file(safe)) return safe;
    const dot = safe.lastIndexOf('.');
    const base = dot > 0 ? safe.slice(0, dot) : safe;
    const ext = dot > 0 ? safe.slice(dot) : '';
    let index = 2;
    while (zip.file(`${base}-${index}${ext}`)) index++;
    return `${base}-${index}${ext}`;
  }

  async function renderSecurity495_(container) {
    const role = normalizedRoleKey();
    const isExecutive = role === 'ผู้อำนวยการ' || role === 'รองผู้อำนวยการ';
    const token = state.token;
    container.innerHTML = `<div class="wmk-v303-settings-content-wrap">
      <div class="wmk-v303-settings-breadcrumb">บัญชีและความปลอดภัย <span>›</span> PIN และอุปกรณ์</div>
      ${isExecutive ? `<section class="wmk-v303-settings-card" style="margin-bottom:16px">
        <h2>เปลี่ยนรหัส PIN 4 หลัก (ผู้บริหาร)</h2>
        <p class="settings-lead">ยืนยัน PIN เดิมก่อนตั้งรหัสใหม่ ระบบจะเข้ารหัสแบบไม่เก็บข้อความธรรมดาและออกจากระบบอุปกรณ์อื่นให้อัตโนมัติ</p>
        <form id="change-pin-form-495" style="display:grid;gap:10px;max-width:340px">
          <label>PIN เดิม 4 หลัก<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" id="old-pin-495" class="input" required></label>
          <label>PIN ใหม่ 4 หลัก<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" id="new-pin-495" class="input" required></label>
          <label>ยืนยัน PIN ใหม่<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" id="confirm-pin-495" class="input" required></label>
          <button type="submit" class="primary410">บันทึกรหัส PIN ใหม่</button>
        </form>
      </section>` : ''}
      <section class="wmk-v303-settings-card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div><h2 style="margin:0">อุปกรณ์ที่กำลังเข้าสู่ระบบ</h2><p class="settings-lead" style="margin:4px 0 0">ตรวจสอบอุปกรณ์และเพิกถอน Session ที่ไม่รู้จักได้ทันที</p></div>
          <button type="button" class="btn btn-muted" id="revoke-all-others-495">ออกจากระบบอุปกรณ์อื่นทั้งหมด</button>
        </div>
        <div id="sessions-list-495" style="margin-top:12px">กำลังโหลดรายการอุปกรณ์…</div>
      </section>
      <section class="wmk-v303-settings-card">
        <h2>ประวัติการเข้าใช้งาน (Login Activity Log)</h2>
        <div class="smart-bar498">
          <input type="search" id="act-q-495" class="input" placeholder="ค้นหาผู้ใช้ / บทบาท" style="max-width:220px">
          <select id="act-status-495" class="input"><option value="ALL">ทุกสถานะ</option><option value="SUCCESS">เข้าสู่ระบบสำเร็จ</option><option value="FAILED">เข้าสู่ระบบไม่สำเร็จ</option><option value="LOGOUT">ออกจากระบบ</option><option value="RESET_EXEC_PIN">รีเซ็ต PIN</option><option value="REVOKE_SESSION">เพิกถอนอุปกรณ์</option></select>
          <input type="date" id="act-from-495" class="input" title="ตั้งแต่วันที่">
          <input type="date" id="act-to-495" class="input" title="ถึงวันที่">
          <button type="button" id="act-search-495" class="primary410">ค้นหา</button>
        </div>
        <div id="activity-list-495" style="margin-top:10px;overflow-x:auto">กำลังโหลดประวัติ…</div>
      </section>
    </div>`;

    const pinForm = container.querySelector('#change-pin-form-495');
    if (pinForm) {
      pinForm.onsubmit = async (e) => {
        e.preventDefault();
        const oldPin = container.querySelector('#old-pin-495').value.trim();
        const newPin = container.querySelector('#new-pin-495').value.trim();
        const confirmPin = container.querySelector('#confirm-pin-495').value.trim();
        if (!/^[0-9]{4}$/.test(oldPin) || !/^[0-9]{4}$/.test(newPin)) return Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอก PIN เป็นตัวเลข 4 หลัก', 'warning');
        if (newPin !== confirmPin) return Swal.fire('ยืนยันไม่ตรงกัน', 'PIN ใหม่ทั้งสองช่องไม่ตรงกัน', 'warning');
        loading('กำลังเปลี่ยนรหัส PIN...');
        try {
          const res = await gasCall('changeExecutivePin', token, oldPin, newPin, confirmPin);
          Swal.close();
          pinForm.reset();
          await Swal.fire('สำเร็จ', res.message || 'เปลี่ยนรหัส PIN สำเร็จ', 'success');
          loadSessions(); loadLogs();
        } catch (err) { Swal.close(); showError(err); }
      };
    }

    const loadSessions = async () => {
      const box = container.querySelector('#sessions-list-495');
      try {
        const res = await gasCall('listMySessions', token);
        if (!box.isConnected || state.token !== token) return;
        const rows = res.sessions || [];
        box.innerHTML = rows.length ? `<table class="table499"><thead><tr><th>อุปกรณ์ / Browser</th><th>เข้าใช้ล่าสุด</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>${rows.map(s => `
          <tr>
            <td><b>${escapeHtml(s.device)}</b> · ${escapeHtml(s.browser)}<br><small>${escapeHtml(s.platform)}</small></td>
            <td>${escapeHtml(s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : '-')}</td>
            <td>${s.isCurrent ? '<span class="badge499 healthy">เครื่องนี้</span>' : '<span class="badge499 unknown">อุปกรณ์อื่น</span>'}</td>
            <td>${s.isCurrent ? '-' : `<button type="button" class="btn btn-muted" data-revoke-sid="${escapeHtml(s.sessionId)}">ออกจากระบบ</button>`}</td>
          </tr>`).join('')}</tbody></table>` : '<p>ไม่พบอุปกรณ์ที่กำลังใช้งาน</p>';
        box.querySelectorAll('[data-revoke-sid]').forEach(btn => {
          btn.onclick = async () => {
            if (!confirm('ต้องการเพิกถอน Session ของอุปกรณ์นี้หรือไม่?')) return;
            try {
              await gasCall('revokeMySession', token, btn.dataset.revokeSid);
              loadSessions(); loadLogs();
            } catch (err) { showError(err); }
          };
        });
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    container.querySelector('#revoke-all-others-495').onclick = async () => {
      if (!confirm('ต้องการออกจากระบบในอุปกรณ์อื่นทั้งหมดหรือไม่?')) return;
      try {
        const res = await gasCall('revokeMySession', token, 'ALL_OTHERS');
        await Swal.fire('เรียบร้อย', `ออกจากระบบอุปกรณ์อื่นแล้ว ${res.revokedCount || 0} เครื่อง`, 'success');
        loadSessions(); loadLogs();
      } catch (err) { showError(err); }
    };

    const loadLogs = async () => {
      const box = container.querySelector('#activity-list-495');
      try {
        const res = await gasCall('getLoginActivityLog', token, {
          query: container.querySelector('#act-q-495').value,
          status: container.querySelector('#act-status-495').value,
          dateFrom: container.querySelector('#act-from-495').value,
          dateTo: container.querySelector('#act-to-495').value,
        });
        if (!box.isConnected || state.token !== token) return;
        const logs = res.logs || [];
        box.innerHTML = logs.length ? `<table class="table499"><thead><tr><th>วันเวลา</th><th>ผู้ใช้ / Role</th><th>อุปกรณ์ / Browser</th><th>สถานะ</th></tr></thead><tbody>${logs.map(l => `
          <tr>
            <td>${escapeHtml(l.timestamp ? new Date(l.timestamp).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : '-')}</td>
            <td><b>${escapeHtml(l.username)}</b><br><small>${escapeHtml(l.role)}</small></td>
            <td>${escapeHtml(l.device)} · ${escapeHtml(l.browser)}</td>
            <td><span class="badge499 ${l.status === 'FAILED' ? 'error' : l.status === 'SUCCESS' ? 'healthy' : 'warning'}">${escapeHtml(l.status)}</span>${l.reason ? `<br><small>${escapeHtml(l.reason)}</small>` : ''}</td>
          </tr>`).join('')}</tbody></table>` : '<p>ไม่พบประวัติตามเงื่อนไขที่เลือก</p>';
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    container.querySelector('#act-search-495').onclick = loadLogs;
    loadSessions();
    loadLogs();
  }

  async function renderAdminPinReset495_(container) {
    const token = state.token;
    container.innerHTML = `<div class="wmk-v303-settings-content-wrap">
      <div class="wmk-v303-settings-breadcrumb">การจัดการสารบรรณ <span>›</span> รีเซ็ต PIN ผู้บริหาร</div>
      <section class="wmk-v303-settings-card">
        <h2>จัดการและรีเซ็ต PIN ผู้บริหาร</h2>
        <p class="settings-lead">ระบบจะไม่แสดงรหัส PIN เดิม เมื่อรีเซ็ตแล้วผู้บริหารต้องตั้ง PIN 4 หลักใหม่ในการเข้าสู่ระบบครั้งถัดไป และระบบจะบันทึกประวัติผู้รีเซ็ตใน AuditLog</p>
        <div id="exec-pin-list-495">กำลังโหลดรายชื่อผู้บริหาร…</div>
      </section>
    </div>`;
    const box = container.querySelector('#exec-pin-list-495');
    const refresh = async () => {
      try {
        const res = await gasCall('listExecutiveUsersForPinReset', token);
        if (!box.isConnected || state.token !== token) return;
        const list = res.executives || [];
        box.innerHTML = list.length ? `<table class="table499"><thead><tr><th>ชื่อผู้บริหาร</th><th>บทบาท</th><th>สถานะ PIN</th><th>ดำเนินการ</th></tr></thead><tbody>${list.map(u => `
          <tr>
            <td><b>${escapeHtml(u.name)}</b><br><small>@${escapeHtml(u.username)}</small></td>
            <td>${escapeHtml(u.role)}</td>
            <td>${u.pinConfigured ? '<span class="badge499 healthy">ตั้งค่า PIN แล้ว</span>' : '<span class="badge499 warning">ยังไม่ตั้งค่า PIN</span>'}${u.lockedUntil ? `<br><small class="text-red-600">ถูกล็อกถึง ${escapeHtml(new Date(u.lockedUntil).toLocaleTimeString('th-TH'))}</small>` : ''}</td>
            <td><button type="button" class="btn btn-muted" data-reset-exec="${escapeHtml(u.userId)}" ${u.pinConfigured || u.lockedUntil ? '' : 'disabled'}>รีเซ็ต PIN</button></td>
          </tr>`).join('')}</tbody></table>` : '<p>ไม่พบบัญชีผู้บริหาร</p>';
        box.querySelectorAll('[data-reset-exec]').forEach(btn => {
          btn.onclick = async () => {
            if (!confirm('ยืนยันการรีเซ็ต PIN ผู้บริหารรายนี้? ระบบจะบังคับให้ออกจากระบบและตั้ง PIN ใหม่')) return;
            loading('กำลังรีเซ็ต PIN...');
            try {
              const r = await gasCall('adminResetExecutivePin', token, btn.dataset.resetExec);
              Swal.close();
              await Swal.fire('สำเร็จ', r.message || 'รีเซ็ต PIN เรียบร้อยแล้ว', 'success');
              refresh();
            } catch (err) { Swal.close(); showError(err); }
          };
        });
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };
    refresh();
  }

;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.settings = true;
