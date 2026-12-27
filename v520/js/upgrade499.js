// ==================== upgrade499.js (v4.9.8 Smart Document & v4.9.9 Backup/Health) ====================
(function () {
  'use strict';

  function modal499_(title, bodyHtml, headExtra = '') {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal499-backdrop';
    backdrop.innerHTML = `<section class="modal499-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal499-head">
        <h2>${escapeHtml(title)}</h2>
        <div style="display:flex;gap:8px;align-items:center">${headExtra}<button type="button" class="btn btn-muted" data-close-499>ปิด</button></div>
      </div>
      <div class="modal499-body">${bodyHtml}</div>
    </section>`;
    document.body.appendChild(backdrop);
    backdrop.querySelector('[data-close-499]').onclick = () => backdrop.remove();
    return backdrop;
  }

  // ---------- v4.9.8: Recent Documents ----------
  window.wmkOpenRecentDocs498 = async function () {
    const token = state.token;
    loading('กำลังโหลดเอกสารที่เปิดล่าสุด...');
    try {
      const res = await gasCall('getUserDocumentPrefs', token);
      Swal.close();
      if (state.token !== token) return;
      const recent = res?.recent || [];
      const backdrop = modal499_(
        'เอกสารที่เปิดล่าสุด',
        recent.length
          ? `<table class="table499"><thead><tr><th>เลขรับ</th><th>ชื่อเรื่อง</th><th>เปิดล่าสุด</th><th>เปิด</th></tr></thead><tbody>${recent.map(r => `
            <tr>
              <td><b>${escapeHtml(r.recvNo || '-')}</b></td>
              <td>${escapeHtml(r.subject || '-')}</td>
              <td>${escapeHtml(r.openedAt ? new Date(r.openedAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : '-')}</td>
              <td><button type="button" class="btn btn-primary" data-open-recent="${escapeHtml(r.docId)}">เปิดอ่าน</button></td>
            </tr>`).join('')}</tbody></table>`
          : '<p style="color:#64748b">ยังไม่มีประวัติการเปิดเอกสาร</p>'
      );
      backdrop.querySelectorAll('[data-open-recent]').forEach(btn => {
        btn.onclick = () => {
          const docId = btn.dataset.openRecent;
          backdrop.remove();
          if (!findDoc(docId)) return Swal.fire('ไม่พบเอกสาร', 'เอกสารถูกลบหรือไม่มีสิทธิ์เข้าถึง', 'warning');
          window.wmkRunModule410('notifications', () => openQuickDocumentViewer(docId)).catch(() => {});
        };
      });
    } catch (err) {
      Swal.close();
      showError(err);
    }
  };

  // ---------- v4.9.8: Processing Time Report ----------
  window.wmkOpenProcessingReport498 = async function () {
    const token = state.token;
    const backdrop = modal499_(
      'รายงานระยะเวลาดำเนินงาน',
      `<div class="smart-bar498">
        <input type="text" id="pr-dept-498" class="input" placeholder="หน่วยงานต้นทาง" style="max-width:180px">
        <input type="text" id="pr-owner-498" class="input" placeholder="ผู้รับผิดชอบ / บทบาท" style="max-width:180px">
        <input type="date" id="pr-from-498" class="input" title="ตั้งแต่วันที่">
        <input type="date" id="pr-to-498" class="input" title="ถึงวันที่">
        <button type="button" id="pr-run-498" class="primary410">ค้นหา</button>
        <button type="button" id="pr-csv-498" class="btn btn-muted">ส่งออก CSV</button>
      </div>
      <div id="pr-body-498">กำลังประมวลผลรายงาน…</div>`
    );

    let lastRows = [];
    const load = async () => {
      const box = backdrop.querySelector('#pr-body-498');
      box.innerHTML = 'กำลังประมวลผลรายงาน…';
      try {
        const res = await gasCall('getProcessingTimeReport', token, {
          department: backdrop.querySelector('#pr-dept-498').value,
          responsible: backdrop.querySelector('#pr-owner-498').value,
          dateFrom: backdrop.querySelector('#pr-from-498').value,
          dateTo: backdrop.querySelector('#pr-to-498').value,
        });
        if (!box.isConnected || state.token !== token) return;
        lastRows = res?.rows || [];
        const overdueCount = lastRows.filter(r => r.overdue).length;
        const fmtD = v => v ? new Date(v).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' }) : '—';
        box.innerHTML = `<p style="margin:6px 0 10px">พบ <b>${lastRows.length}</b> รายการ · <span style="color:#dc2626;font-weight:700">เกินกำหนด (&gt;3 วัน): ${overdueCount} รายการ</span></p>
        <div style="overflow-x:auto"><table class="table499">
          <thead><tr><th>เลขรับ</th><th>เรื่อง</th><th>รับหนังสือ</th><th>เริ่มดำเนินการ</th><th>ผอ.พิจารณา</th><th>เสร็จสิ้น</th><th>รวม (ชม.)</th><th>ค้าง (วัน)</th></tr></thead>
          <tbody>${lastRows.map(r => `<tr>
            <td><b>${escapeHtml(r.recvNo)}</b></td>
            <td>${escapeHtml(r.subject)}<br><small>${escapeHtml(r.fromSender)}</small></td>
            <td>${escapeHtml(fmtD(r.receivedAt))}</td>
            <td>${escapeHtml(fmtD(r.firstActionAt))}</td>
            <td>${escapeHtml(fmtD(r.directorReviewAt))}</td>
            <td>${escapeHtml(fmtD(r.completedAt))}</td>
            <td>${r.totalHours}</td>
            <td>${r.overdue ? `<span class="badge499 error">${r.pendingDays} วัน (เกิน)</span>` : `${r.pendingDays} วัน`}</td>
          </tr>`).join('')}</tbody>
        </table></div>`;
      } catch (err) {
        if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`;
      }
    };

    backdrop.querySelector('#pr-run-498').onclick = load;
    backdrop.querySelector('#pr-csv-498').onclick = () => {
      if (!lastRows.length) return;
      const header = ['เลขรับ', 'เรื่อง', 'หน่วยงาน', 'รับหนังสือ', 'เริ่มดำเนินการ', 'ส่งต่อ', 'ผอ.พิจารณา', 'เสร็จสิ้น', 'รวม(ชม.)', 'ค้าง(วัน)', 'เกินกำหนด'];
      const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [header.map(esc).join(',')].concat(lastRows.map(r => [
        r.recvNo, r.subject, r.fromSender, r.receivedAt, r.firstActionAt, r.forwardedAt, r.directorReviewAt, r.completedAt, r.totalHours, r.pendingDays, r.overdue ? 'YES' : 'NO'
      ].map(esc).join(',')));
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      downloadBlob(blob, 'processing-time-report.csv');
    };
    load();
  };

  // ---------- v4.9.8: Pure-JS Bulk ZIP Download ----------
  function buildZipBlob498_(entries) {
    const crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[i] = c >>> 0;
    }
    const crc32 = (u8) => {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    };
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    entries.forEach(({ name, bytes }) => {
      const nameBytes = enc.encode(name);
      const crc = crc32(bytes);
      const size = bytes.length;

      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8
      local.setUint16(8, 0, true); // STORE
      local.setUint32(14, crc, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, nameBytes.length, true);
      parts.push(new Uint8Array(local.buffer), nameBytes, bytes);

      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, size, true);
      cd.setUint32(24, size, true);
      cd.setUint16(28, nameBytes.length, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), nameBytes);

      offset += 30 + nameBytes.length + size;
    });

    const cdSize = central.reduce((s, a) => s + a.length, 0);
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, entries.length, true);
    eocd.setUint16(10, entries.length, true);
    eocd.setUint32(12, cdSize, true);
    eocd.setUint32(16, offset, true);

    return new Blob([...parts, ...central, new Uint8Array(eocd.buffer)], { type: 'application/zip' });
  }

  window.wmkRunBulkZip498 = async function (docIds) {
    if (!docIds?.length) return Swal.fire('ยังไม่ได้เลือกเอกสาร', 'กรุณาติ๊กเลือกเอกสารที่ต้องการดาวน์โหลดอย่างน้อย 1 ฉบับ', 'info');
    if (docIds.length > 20) return Swal.fire('เกินจำนวนที่กำหนด', 'ดาวน์โหลดพร้อมกันได้สูงสุด 20 ฉบับต่อครั้ง', 'warning');
    loading(`กำลังเตรียมไฟล์ PDF (${docIds.length} ฉบับ)...`);
    try {
      const res = await gasCall('getBulkDocumentFiles', state.token, docIds);
      const files = res?.files || [];
      const okFiles = files.filter(f => f.ok && f.base64);
      const failed = files.filter(f => !f.ok);
      if (!okFiles.length) {
        Swal.close();
        return Swal.fire('ดาวน์โหลดไม่สำเร็จ', failed.map(f => `${f.docId}: ${f.error}`).join('\n') || 'ไม่พบไฟล์ PDF ที่พร้อมใช้งาน', 'error');
      }
      const entries = okFiles.map(f => ({ name: f.fileName, bytes: base64ToUint8Array(f.base64) }));
      const zipBlob = buildZipBlob498_(entries);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(zipBlob, `wmk-documents-${stamp}-${okFiles.length}.zip`);
      Swal.close();
      if (failed.length) {
        Swal.fire('ดาวน์โหลดบางส่วนสำเร็จ', `สำเร็จ ${okFiles.length} ฉบับ, ไม่พร้อมใช้งาน ${failed.length} ฉบับ`, 'warning');
      } else {
        Swal.fire('สำเร็จ', `ดาวน์โหลดไฟล์ ZIP (${okFiles.length} ฉบับ) เรียบร้อยแล้ว`, 'success');
      }
    } catch (err) {
      Swal.close();
      showError(err);
    }
  };

  // ---------- v4.9.9: System Health, Backup & Recovery Dashboard ----------
  window.wmkRenderHealthBackup499 = async function (container) {
    const token = state.token;
    container.innerHTML = `<div class="wmk-v303-settings-content-wrap">
      <div class="wmk-v303-settings-breadcrumb">การจัดการสารบรรณ <span>›</span> สุขภาพระบบ & สำรองข้อมูล</div>
      <section class="wmk-v303-settings-card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div><h2 style="margin:0">System Health Dashboard</h2><p class="settings-lead" style="margin:4px 0 0">ตรวจสอบสถานะระบบทั้งหมด แบบเรียลไทม์ (เฉพาะผู้ดูแลระบบ)</p></div>
          <button type="button" class="primary410" id="h499-refresh">ตรวจสอบสุขภาพระบบใหม่</button>
        </div>
        <div id="h499-health-box" style="margin-top:12px">กำลังตรวจสอบระบบ…</div>
      </section>

      <section class="wmk-v303-settings-card" style="margin-bottom:16px">
        <h2>สำรองทะเบียนและ PDF ฉบับปัจจุบัน</h2>
        <div class="smart-bar498">
          <button type="button" class="primary410" id="h499-backup-now">สำรองข้อมูลทันที (Sheets + PDFs)</button>
          <label>กำหนดการสำรองอัตโนมัติ:
            <select id="h499-schedule" class="input"><option value="MANUAL">กำหนดเอง (Manual)</option><option value="DAILY">ทุกวัน (02:00 น.)</option><option value="WEEKLY">ทุกสัปดาห์ (อาทิตย์ 02:00 น.)</option></select>
          </label>
          <button type="button" class="btn btn-muted" id="h499-save-sched">บันทึกกำหนดการ</button>
        </div>
        <div id="h499-backup-box" style="margin-top:10px">กำลังโหลดประวัติการสำรองข้อมูล…</div>
      </section>

      <section class="wmk-v303-settings-card">
        <h2>PDF Integrity, Missing Files & Duplicate Registry Check</h2>
        <div class="smart-bar498">
          <button type="button" class="btn btn-muted" id="h499-check-pdf">ตรวจสอบความสมบูรณ์ไฟล์ PDF & ไฟล์สูญหาย</button>
          <button type="button" class="btn btn-muted" id="h499-check-dup">ตรวจสอบเลขทะเบียนซ้ำ</button>
        </div>
        <div id="h499-diag-box" style="margin-top:10px;color:#64748b">กดปุ่มด้านบนเพื่อเริ่มตรวจสอบ</div>
      </section>
    </div>`;

    const loadHealth = async () => {
      const box = container.querySelector('#h499-health-box');
      box.innerHTML = 'กำลังตรวจสอบระบบ…';
      try {
        const res = await gasCall('getSystemHealth499', token);
        if (!box.isConnected || state.token !== token) return;
        const checks = res?.checks || [];
        box.innerHTML = `<p style="font-size:12px;color:#64748b;margin-bottom:8px">เวอร์ชัน ${escapeHtml(res.version)} · ตรวจล่าสุด ${escapeHtml(new Date(res.checkedAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }))} (${res.durationMs} ms)</p>
        <table class="table499"><thead><tr><th>องค์ประกอบ</th><th>สถานะ</th><th>รายละเอียด / แนวทางแก้ไข</th></tr></thead><tbody>${checks.map(c => `
          <tr>
            <td><b>${escapeHtml(c.name)}</b></td>
            <td><span class="badge499 ${escapeHtml(String(c.status || 'unknown').toLowerCase())}">${escapeHtml(c.status)}</span></td>
            <td>${escapeHtml(c.detail)}${c.action ? `<br><small style="color:#b45309">แนะนำ: ${escapeHtml(c.action)}</small>` : ''}</td>
          </tr>`).join('')}</tbody></table>`;
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    const loadBackups = async () => {
      const box = container.querySelector('#h499-backup-box');
      try {
        const res = await gasCall('getBackupHistory', token);
        if (!box.isConnected || state.token !== token) return;
        container.querySelector('#h499-schedule').value = res.schedule || 'MANUAL';
        const list = res.history || [];
        box.innerHTML = list.length ? `<table class="table499"><thead><tr><th>รหัส Backup</th><th>วันเวลา</th><th>ผู้สั่งการ</th><th>แถวข้อมูล</th><th>PDF</th><th>ผลลัพธ์</th></tr></thead><tbody>${list.map(b => `
          <tr>
            <td><b>${escapeHtml(b.backupId)}</b></td>
            <td>${escapeHtml(b.createdAt ? new Date(b.createdAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : '-')}</td>
            <td>${escapeHtml(b.triggeredBy)}</td>
            <td>${b.sheetRecords}</td>
            <td>${b.pdfCount}/${b.pdfTotal||b.pdfCount}${b.pdfIncomplete?'<br><small style="color:#b45309">PDF สำรองไม่ครบ</small>':''}</td>
            <td><span class="badge499 ${b.verified ? 'healthy' : 'warning'}">${escapeHtml(b.status)}</span>${b.pdfIncomplete&&b.details?.format===5?'<br><button type="button" class="primary410" data-resume500="'+escapeHtml(b.backupId)+'">ทำต่อ</button>':''}</td>
          </tr>`).join('')}</tbody></table>` : '<p style="color:#64748b">ยังไม่มีประวัติการสำรองข้อมูล</p>';
        box.querySelectorAll('[data-resume500]').forEach(button=>button.onclick=async()=>{
          if(token!==state.token||button.disabled)return;
          button.disabled=true;button.textContent='กำลังคัดลอก…';
          try{
            const r=await gasCall('continueBackupV5',token,button.dataset.resume500);
            if(!box.isConnected||state.token!==token)return;
            await loadBackups();
            if(!r.pdfIncomplete)Swal.fire('สำรองครบแล้ว',r.pdfCount+' ไฟล์','success');
            else if(!r.added)Swal.fire('ยังสำรองไม่ครบ','ตรวจสอบสิทธิ์และไฟล์ที่สูญหาย แล้วเลือกทำต่ออีกครั้ง','warning');
          }catch(e){button.disabled=false;button.textContent='ทำต่อ';showError(e);}
        });
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    container.querySelector('#h499-refresh').onclick = loadHealth;
    container.querySelector('#h499-backup-now').onclick = async () => {
      loading('กำลังสำรองข้อมูลและตรวจสอบความสมบูรณ์...');
      try {
        const r = await gasCall('runSystemBackup', token);
        Swal.close();
        const pdfText=`ไฟล์ PDF ${r.pdfCount}/${r.pdfTotal||r.pdfCount} ไฟล์`+(r.pdfIncomplete?' (เลือกทำต่อจากประวัติชุดนี้)':'');
        await Swal.fire(r.pdfIncomplete?'สำรองทะเบียนแล้ว แต่ PDF ยังไม่ครบ':'สำรองข้อมูลสำเร็จ',
          `รหัส: ${r.backupId}\nบันทึกข้อมูล ${r.sheetRecords} แถว\n${pdfText}`,
          r.pdfIncomplete?'warning':'success');
        loadBackups(); loadHealth();
      } catch (err) { Swal.close(); showError(err); }
    };
    container.querySelector('#h499-save-sched').onclick = async () => {
      const mode = container.querySelector('#h499-schedule').value;
      loading('กำลังบันทึกกำหนดการ...');
      try {
        await gasCall('saveBackupSchedule', token, mode);
        Swal.close();
        Swal.fire('สำเร็จ', 'บันทึกกำหนดการสำรองข้อมูลอัตโนมัติแล้ว', 'success');
        loadHealth();
      } catch (err) { Swal.close(); showError(err); }
    };

    container.querySelector('#h499-check-pdf').onclick = async () => {
      const box = container.querySelector('#h499-diag-box');
      box.innerHTML = 'กำลังสแกนไฟล์ PDF ใน Google Drive…';
      try {
        const res = await gasCall('runPdfIntegrityCheck', token);
        if (!box.isConnected) return;
        const issues = res.issues || [], orphans = res.orphans || [];
        box.innerHTML = `<p>ตรวจเอกสารทั้งหมด <b>${res.totalDocuments}</b> ฉบับ (ตรวจไฟล์ ${res.checkedFiles} ไฟล์) · <span class="badge499 ${issues.length ? 'error' : 'healthy'}">พบปัญหา ${issues.length} รายการ</span> · ไฟล์ไม่มีรายการในฐานข้อมูล ${orphans.length} ไฟล์</p>
          ${issues.length ? `<table class="table499"><thead><tr><th>เลขรับ</th><th>ประเภท</th><th>รายละเอียด</th></tr></thead><tbody>${issues.map(i => `<tr><td>${escapeHtml(i.recvNo || i.docId)}</td><td><span class="badge499 error">${escapeHtml(i.type)}</span></td><td>${escapeHtml(i.detail)}</td></tr>`).join('')}</tbody></table>` : ''}`;
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    container.querySelector('#h499-check-dup').onclick = async () => {
      const box = container.querySelector('#h499-diag-box');
      box.innerHTML = 'กำลังตรวจสอบเลขทะเบียนซ้ำ…';
      try {
        const res = await gasCall('checkDuplicateRegistry', token);
        if (!box.isConnected) return;
        const dupRecv = res.duplicateRecv || [], dupRef = res.duplicateRef || [];
        box.innerHTML = `<p>เลขรับซ้ำ (แยกตามปีงบประมาณ): <b>${dupRecv.length}</b> กลุ่ม · เลขที่หนังสือซ้ำ: <b>${dupRef.length}</b> กลุ่ม (ระบบจะไม่ลบข้อมูลอัตโนมัติ)</p>
          ${dupRecv.concat(dupRef).slice(0, 30).map(grp => `<div class="stat499" style="margin-bottom:8px">${grp.map(d => `<div><b>${escapeHtml(d.recvNo)}</b> (ปีงบ ${escapeHtml(d.fiscalYear)}) — ${escapeHtml(d.subject)}</div>`).join('')}</div>`).join('')}`;
      } catch (err) { if (box.isConnected) box.innerHTML = `<p class="text-red-600">${escapeHtml(err.message || err)}</p>`; }
    };

    loadHealth();
    loadBackups();
  };

  window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null);
  window.__WMK_MODULE_READY__.upgrade499 = true;
})();
