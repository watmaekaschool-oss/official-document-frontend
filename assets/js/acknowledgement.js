  async function acknowledge(docId) {
    if (wmkAcknowledgementBusy_) return;
    if (!state.user?.signatureConfigured) {
      Swal.fire('ยังไม่มีลายเซ็น', 'กรุณาส่งลายเซ็นต์ให้ผู้ดูแลระบบ', 'warning');
      return;
    }
    wmkAcknowledgementBusy_ = true;
    const button = [...document.querySelectorAll('.acknowledge-btn')]
      .find((element) => element.dataset.docId === String(docId));
    if (button) {
      button.disabled = true;
      button.classList.add('wmk-ack-busy');
      button.textContent = 'กำลังบันทึก...';
    }
    try {
      // Critical: do not show success before the server confirms PDF/signature save.
      await acknowledgeOneDocument_(docId);
      triggerWorkflowMascotProgress();
      try {
        await loadDashboard();
      } catch (refreshError) {
        // A successful acknowledgement must not be portrayed as failed due to refresh.
        console.warn('[WMK ACK] Saved but dashboard refresh failed', refreshError);
      }
      Swal.fire({ icon: 'success', title: 'รับทราบแล้ว', text: 'บันทึกการรับทราบเรียบร้อย', timer: 1600, showConfirmButton: false });
    } catch (error) {
      if (button?.isConnected) {
        button.disabled = false;
        button.classList.remove('wmk-ack-busy');
        button.textContent = 'รับทราบ';
      }
      showError(error);
    } finally {
      wmkAcknowledgementBusy_ = false;
    }
  }

  // WMK v3.0.7: One-click bulk acknowledgement; progress reflects confirmed saves.
  async function acknowledgeAllPendingDocuments() {
    if (wmkAcknowledgementBusy_) return;
    if (!state.user?.signatureConfigured) {
      Swal.fire('ยังไม่มีลายเซ็น', 'กรุณาส่งลายเซ็นต์ให้ผู้ดูแลระบบก่อนใช้ปุ่มรับทราบทั้งหมด', 'warning');
      return;
    }

    const pending = (state.inboxDocs || []).filter((doc) => {
      const own = (Array.isArray(doc.recipients) ? doc.recipients : [])
        .find((item) => item.userId === state.user.userId);
      return own && !own.acknowledgedAt;
    });
    if (!pending.length) {
      Swal.fire('ไม่มีเอกสารค้าง', 'คุณรับทราบเอกสารครบทั้งหมดแล้ว', 'info');
      return;
    }
    wmkAcknowledgementBusy_ = true;
    const button = document.getElementById('acknowledge-all-btn');
    if (button) {
      button.disabled = true;
      button.classList.add('wmk-ack-busy');
      button.textContent = `กำลังรับทราบ 0/${pending.length}`;
    }

    let successCount = 0;
    const failed = [];
    let processed = 0;
    try {
      Swal.fire({
        title: 'กำลังรับทราบเอกสาร',
        html: `<div id="ack-all-progress-text" role="status" aria-live="polite">กำลังเตรียม...</div>
               <div class="ack-all-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="ack-all-progress-bar"></div></div>`,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => Swal.showLoading(),
      });
      // Sequential writes are intentional: each acknowledgement updates the shared
      // stamped PDF and uses an acknowledgement version to avoid overwritten signatures.
      for (const doc of pending) {
        try {
          await acknowledgeOneDocument_(doc.docId);
          successCount += 1;
        } catch (error) {
          failed.push({ doc, message: String(error?.message || error || 'ไม่ทราบสาเหตุ') });
        }
        processed += 1;
        const percentage = Math.round((processed / pending.length) * 100);
        const textEl = document.getElementById('ack-all-progress-text');
        const barEl = document.getElementById('ack-all-progress-bar');
        const container = barEl?.parentElement;
        if (textEl) textEl.textContent = `ตรวจสอบแล้ว ${processed}/${pending.length} • สำเร็จ ${successCount} • ไม่สำเร็จ ${failed.length}`;
        if (barEl) barEl.style.width = `${percentage}%`;
        if (container) container.setAttribute('aria-valuenow', String(percentage));
        if (button?.isConnected) button.textContent = `กำลังรับทราบ ${processed}/${pending.length}`;
      }
      if (successCount) triggerWorkflowMascotProgress();
      try {
        await loadDashboard();
      } catch (refreshError) {
        console.warn('[WMK ACK ALL] Saved but dashboard refresh failed', refreshError);
      }
      if (!failed.length) {
        Swal.fire('สำเร็จ', `รับทราบเอกสารทั้งหมด ${successCount} ฉบับเรียบร้อยแล้ว`, 'success');
      } else {
        const failedHtml = failed.slice(0, 8).map((item) =>
          `<li>${escapeHtml(item.doc.recvNo)} — ${escapeHtml(item.doc.subject)}<br><small>${escapeHtml(item.message)}</small></li>`
        ).join('');
        Swal.fire({
          icon: 'warning', title: 'ดำเนินการเสร็จแล้วบางส่วน',
          html: `<div class="text-left"><p>สำเร็จ ${successCount} ฉบับ / ไม่สำเร็จ ${failed.length} ฉบับ</p>
                   <ul class="ack-all-failed-list">${failedHtml}</ul><p>รายการที่ไม่สำเร็จยังคงรับทราบใหม่ได้</p></div>`,
          confirmButtonText: 'ปิด',
        });
      }
    } catch (error) {
      showError(error);
    } finally {
      wmkAcknowledgementBusy_ = false;
      if (button?.isConnected) {
        button.disabled = false;
        button.classList.remove('wmk-ack-busy');
        button.textContent = '✅ รับทราบทั้งหมด';
      }
    }
  }


  function formatThaiLineSummaryDate(value) {
    const date = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Bangkok',
    }).format(date);
  }

  function lineSummaryRecipientStats(doc) {
    const recipients = Array.isArray(doc?.recipients) ? doc.recipients : [];
    const recipientCountFromDocument = Number(doc?.recipientCount || 0);
    const acknowledgedCountFromDocument = Number(doc?.ackCount || 0);
    const total = Math.max(recipients.length, Number.isFinite(recipientCountFromDocument) ? recipientCountFromDocument : 0);
    const acknowledgedFromRows = recipients.filter((item) => !!item.acknowledgedAt).length;
    const acknowledged = Math.min(total, Math.max(acknowledgedFromRows, Number.isFinite(acknowledgedCountFromDocument) ? acknowledgedCountFromDocument : 0));
    const pending = Math.max(total - acknowledged, 0);
    const pendingNames = recipients
      .filter((item) => !item.acknowledgedAt)
      .map((item) => String(item.name || item.email || '').trim())
      .filter(Boolean);
    return { total, acknowledged, pending, pendingNames };
  }

  function compareReceiveNumbersAsc(leftDoc, rightDoc) {
    const left = receiveNumberParts(leftDoc?.recvNo);
    const right = receiveNumberParts(rightDoc?.recvNo);
    if (left.valid !== right.valid) return left.valid ? -1 : 1;
    if (left.year !== right.year) return left.year - right.year;
    if (left.number !== right.number) return left.number - right.number;
    return String(leftDoc?.subject || '').localeCompare(String(rightDoc?.subject || ''), 'th');
  }

  function sortLineSummaryDocuments(documents) {
    return [...(documents || [])].sort((left, right) => {
      const leftDate = new Date(left?.createdAt || 0).getTime();
      const rightDate = new Date(right?.createdAt || 0).getTime();
      if (leftDate !== rightDate) return leftDate - rightDate;
      return compareReceiveNumbersAsc(left, right);
    });
  }

  function buildLineAcknowledgementSummary(documents, summaryDate) {
    const selectedDocuments = sortLineSummaryDocuments(documents);
    if (!selectedDocuments.length) return '';
    const lines = [
      '🔔 สรุปการรับทราบหนังสือราชการ',
      'โรงเรียนวัดแม่กะ',
      '',
      `วันที่ ${formatThaiLineSummaryDate(summaryDate || new Date())}`,
      '',
    ];

    selectedDocuments.forEach((doc, index) => {
      const stats = lineSummaryRecipientStats(doc);
      lines.push(`เรื่องที่ ${index + 1}`);
      lines.push('');
      lines.push(`เลขรับ ${String(doc.recvNo || '-').trim()}`);
      lines.push(`เรื่อง ${String(doc.subject || '-').trim()}`);
      lines.push(`จาก ${String(doc.fromSender || '-').trim()}`);
      lines.push('');
      lines.push(`ผู้รับทั้งหมด ${stats.total} คน`);
      lines.push(`รับทราบแล้ว ${stats.acknowledged} คน`);
      lines.push(`ยังไม่ได้รับทราบ ${stats.pending} คน`);
      lines.push('');
      lines.push('รายชื่อผู้ยังไม่ได้รับทราบ');
      if (stats.pending === 0) {
        lines.push('รับทราบครบทุกคนแล้ว');
      } else if (stats.pendingNames.length) {
        stats.pendingNames.forEach((name) => lines.push(name));
        const missingNameCount = Math.max(stats.pending - stats.pendingNames.length, 0);
        if (missingNameCount) lines.push(`ยังไม่พบชื่อผู้รับในข้อมูล ${missingNameCount} คน`);
      } else {
        lines.push(`ยังไม่พบชื่อผู้รับในข้อมูล ${stats.pending} คน`);
      }
      if (index < selectedDocuments.length - 1) lines.push('', '');
    });
    return lines.join('\n').trim();
  }


  async function openTelegramManualModalLegacy() {
    if (!isClericalUser()) return;
    const documents = [...new Map((state.allDocs || []).filter(d => d.docId).map(d => [d.docId, d])).values()];
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    overlay.innerHTML = `<div class="modal-panel" style="width:min(850px,96vw);max-height:92vh;overflow:auto;padding:24px">
      <div class="flex justify-between items-center mb-4"><h2 class="text-xl font-bold">✈️ แจ้งเตือน Telegram (ส่งด้วยตนเอง)</h2><button type="button" id="tgmanual-close" class="btn btn-muted">ปิด</button></div>
      <p class="mb-3 text-sm">เลือกหนังสือหลายฉบับ แล้วส่งแยกข้อความและรูปภาพรายฉบับ (เลือกหน้าภาพเหมือนกันทุกฉบับ)</p>
      <input id="tgmanual-search" class="input w-full mb-2" placeholder="ค้นหาเลขรับ / เรื่อง / ผู้ส่ง">
      <div id="tgmanual-doc" class="wmk-tg-checklist mb-3" role="group" aria-label="เลือกหนังสือหลายฉบับ"></div><p class="text-sm mb-2">ติ๊กเลือกเอกสาร • เลือกแล้ว <span id="tgmanual-count">0</span> ฉบับ • สูงสุด 10 ฉบับต่อครั้ง</p>
      <div id="tgmanual-info" class="mb-3 text-sm"></div>
      <label class="block mb-2">หน้า PDF ที่ต้องการส่งเป็นภาพ (เช่น 1 หรือ 1,2,3 หรือ 2-4; สูงสุด 5 หน้า)
        <input id="tgmanual-pages" class="input w-full" value="1" placeholder="1,2,3">
      </label>
      <label class="flex gap-2 items-center mb-3"><input id="tgmanual-pdf" type="checkbox" checked> แนบไฟล์ PDF ฉบับเต็ม</label>
      <label class="block mb-2">ข้อความปิดท้าย (ใช้เหมือนกันทุกฉบับ)
        <textarea id="tgmanual-message" class="input w-full" rows="4" maxlength="1500"></textarea>
      </label>
      <div id="tgmanual-preview" class="flex flex-wrap gap-2 mb-3"></div>
      <div class="flex gap-2 flex-wrap">
        <button id="tgmanual-render" type="button" class="btn btn-muted">👁️ ดูตัวอย่างภาพ</button>
        <button id="tgmanual-send" type="button" class="btn btn-primary">✈️ ยืนยันส่ง Telegram</button>
      </div>
      <p id="tgmanual-status" class="mt-3 text-sm" role="status"></p>
    </div>`;
    document.body.appendChild(overlay);
    const $ = id => overlay.querySelector('#'+id);
    const close = () => overlay.remove();
    $('tgmanual-close').onclick = close;
    const search = $('tgmanual-search');
    const select = $('tgmanual-doc');
    const status = $('tgmanual-status');
    let selectedIds = [];
    let loadedDocId = '';
    let loadedPdf = null;
    let cachedPages = [];
    let cacheKey = '';
    const escape = value => escapeHtml(String(value == null ? '' : value));
    function refreshList() {
      const q = search.value.trim().toLocaleLowerCase('th');
      const filtered = documents.filter(d => [d.recvNo,d.receiveNo,d.subject,d.sender,d.status].some(v=>String(v||'').toLocaleLowerCase('th').includes(q)));
      select.innerHTML = filtered.slice(0,300).map(d => `<label class="wmk-tg-doc"><input type="checkbox" value="${escape(d.docId)}" ${selectedIds.includes(String(d.docId)) ? 'checked' : ''}><span>${escape((d.recvNo||d.receiveNo||'')+' • '+(d.subject||'ไม่ระบุเรื่อง')+' • '+(d.status||''))}</span></label>`).join('');
      select.querySelectorAll('input[type="checkbox"]').forEach(input => input.addEventListener('change', () => {
        if(input.checked && selectedIds.length >= 10){input.checked=false;status.textContent='เลือกได้สูงสุด 10 ฉบับ';return;}
        selectedIds = input.checked ? [...new Set([...selectedIds,input.value])] : selectedIds.filter(id=>id!==input.value);
        onDocumentChange();
      }));
      onDocumentChange();
    }
    function onDocumentChange() {
      $('tgmanual-count').textContent=String(selectedIds.length);
      const d = documents.find(item=>item.docId===selectedIds[0]);
      loadedDocId = ''; loadedPdf = null; cachedPages=[]; cacheKey='';
      $('tgmanual-preview').innerHTML='';
      $('tgmanual-info').textContent=d ? `สถานะ: ${d.status||'-'} | เรื่อง: ${d.subject||'-'}` : 'ไม่พบหนังสือ';
      if (!$('tgmanual-message').value) $('tgmanual-message').value='กรุณาตรวจสอบเอกสารด้วยครับ 🙏';
      status.textContent='';
    }
    function pageNumbers(input,max) {
      const raw=input.trim();
      if (!raw) return [];
      const nums=[];
      for(const token of raw.split(',')) {
        const m=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if(!m) throw new Error('รูปแบบเลขหน้าไม่ถูกต้อง');
        const a=Number(m[1]), b=m[2]?Number(m[2]):a;
        if(a<1||b<a||b>max||b-a>20) throw new Error(`เลือกหน้าได้ตั้งแต่ 1 ถึง ${max}`);
        for(let i=a;i<=b;i++) if(!nums.includes(i)) nums.push(i);
      }
      if(nums.length>5) throw new Error('ส่งรูปได้สูงสุดครั้งละ 5 หน้า');
      return nums;
    }
    async function getPdf() {
      const docId=selectedIds[0];
      if(loadedPdf && loadedDocId===docId) return loadedPdf;
      const result=await gasCall('getTelegramManualDocumentPdf',state.token,docId);
      if(!result?.file?.base64) throw new Error('ไม่พบไฟล์ PDF');
      const bytes=base64ToUint8Array(result.file.base64);
      loadedPdf=await pdfjsLib.getDocument({data:bytes}).promise;
      loadedDocId=docId;
      return loadedPdf;
    }
    async function renderSelected() {
      if(!selectedIds.length) throw new Error('กรุณาเลือกหนังสือ');
      const pdf=await getPdf();
      const nums=pageNumbers($('tgmanual-pages').value,pdf.numPages);
      const key=selectedIds[0]+'|'+nums.join(',');
      if(cacheKey===key) return cachedPages;
      const rendered=[];
      const preview=$('tgmanual-preview');
      preview.innerHTML='';
      for(const number of nums) {
        const page=await pdf.getPage(number);
        const viewport=page.getViewport({scale:1.3});
        const canvas=document.createElement('canvas');
        const factor=Math.min(1,1600/Math.max(viewport.width,viewport.height));
        const scaled=page.getViewport({scale:1.3*factor});
        canvas.width=Math.ceil(scaled.width); canvas.height=Math.ceil(scaled.height);
        await page.render({canvasContext:canvas.getContext('2d'),viewport:scaled}).promise;
        const dataUrl=canvas.toDataURL('image/jpeg',0.78);
        if(dataUrl.length>2_500_000) throw new Error('ภาพหน้าที่ '+number+' มีขนาดใหญ่เกินไป');
        rendered.push({page:number,base64:dataUrl.split(',')[1]});
        const wrapper=document.createElement('div');
        wrapper.style.cssText='width:130px';
        const img=document.createElement('img');
        img.src=dataUrl; img.alt='ตัวอย่างหน้า '+number;
        img.style.cssText='width:100%;border:1px solid #ddd';
        wrapper.appendChild(img);
        const label=document.createElement('div');
        label.textContent='หน้า '+number; wrapper.appendChild(label); preview.appendChild(wrapper);
      }
      cachedPages=rendered;cacheKey=key;
      return rendered;
    }
    search.oninput=refreshList;
    select.onchange=onDocumentChange;
    $('tgmanual-pages').oninput=()=>{cacheKey='';cachedPages=[];};
    $('tgmanual-render').onclick=async()=>{
      status.textContent='กำลังสร้างภาพตัวอย่าง...';
      try{const imgs=await renderSelected();status.textContent=`พร้อมส่งภาพ ${imgs.length} หน้า`;}
      catch(e){status.textContent=e.message||String(e);}
    };
    function teacherNames(doc) {
      const names=(doc.recipients||[]).map(r=>typeof r==='string'?r:(r.name||r.fullName||r.displayName||'')).filter(Boolean);
      return [...new Set(names)].join(', ') || '-';
    }
    function buildMessage(doc) {
      return `📢 แจ้งหนังสือราชการ\nเลขรับ: ${doc.recvNo||doc.receiveNo||'-'}\nเรื่อง: ${doc.subject||'-'}\nผู้ดำเนินงาน: ${doc.dispatchType === 'ประชาสัมพันธ์ครู' || doc.dispatchMode === 'ประชาสัมพันธ์ครู' ? 'ประชาสัมพันธ์ครู' : teacherNames(doc)}\nกรุณาตรวจสอบเอกสารด้วยครับ 🙏`;
    }
    async function renderForDocument(docId) {
      selectedIds=[docId,...selectedIds.filter(id=>id!==docId)];
      loadedDocId='';loadedPdf=null;cacheKey='';cachedPages=[];
      return renderSelected();
    }
    $('tgmanual-send').onclick=async()=>{
      const sendBtn=$('tgmanual-send');
      if(sendBtn.disabled) return;
      const originalIds=[...selectedIds];
      try {
        if(!originalIds.length) throw new Error('กรุณาเลือกหนังสือ');
        if(originalIds.length>10) throw new Error('เลือกได้ไม่เกิน 10 ฉบับต่อครั้ง');
        const attachPdf=$('tgmanual-pdf').checked;
        if(!attachPdf&&!$('tgmanual-pages').value.trim()) throw new Error('กรุณาเลือกหน้าภาพ');
        if(!$('tgmanual-message').value.trim()) $('tgmanual-message').value='กรุณาตรวจสอบเอกสารด้วยครับ 🙏';
        const ok=await Swal.fire({title:'ยืนยันส่งหนังสือ '+originalIds.length+' ฉบับ?',text:'ระบบจะส่งแยกข้อความและภาพสำหรับหนังสือแต่ละฉบับ โปรดตรวจสอบชั้นความลับและข้อมูลส่วนบุคคลก่อนส่ง',icon:'warning',showCancelButton:true,confirmButtonText:'ยืนยันส่ง',cancelButtonText:'ยกเลิก'});
        if(!ok.isConfirmed) return;
        sendBtn.disabled=true;
        const completed=[];const failed=[];
        for(let i=0;i<originalIds.length;i++) {
          const id=originalIds[i];
          const d=documents.find(item=>item.docId===id);
          status.textContent=`กำลังส่ง ${i+1}/${originalIds.length}: ${d?.recvNo||d?.receiveNo||id}`;
          try {
            const images=await renderForDocument(id);
            const result=await gasCall('sendTelegramManualDocument',state.token,{docId:id,message:buildMessage(d),images,attachPdf});
            if(result?.success===false) throw new Error(result.message||'ส่งไม่สำเร็จ');
            completed.push(d?.recvNo||d?.receiveNo||id);
          } catch(e) {
            failed.push(`${d?.recvNo||d?.receiveNo||id}: ${e.message||String(e)}`);
          }
        }
        status.textContent=`สำเร็จ ${completed.length} ฉบับ / ไม่สำเร็จ ${failed.length} ฉบับ`;
        await Swal.fire({title:failed.length?'ส่งสำเร็จบางส่วน':'ส่งสำเร็จ',text:status.textContent+(failed.length?'\n'+failed.join('\n'):'') ,icon:failed.length?'warning':'success'});
      } catch(e){status.textContent=e.message||String(e);Swal.fire('ส่งไม่สำเร็จ',status.textContent,'error');}
      finally{selectedIds=originalIds;sendBtn.disabled=false;}
    };
    refreshList();
  }

  // V10: Clerk notification center. Uses existing authenticated Apps Script endpoints.
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.acknowledgement = true;
