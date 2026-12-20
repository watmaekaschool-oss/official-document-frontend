  // One in-memory worker per login. Never persist tokens, signatures or PDFs.
  let ackQueue_ = newAckQueue_();
  function newAckQueue_() {
    return { rows: new Map(), jobs: [], worker: null, next: 0, batch: false };
  }

  function resetAcknowledgements_() { ackQueue_ = newAckQueue_(); }

  function paintAckProgress_() {
    const rows = ackQueue_.rows;
    const counts = {pending:0, success:0, failed:0};
    rows.forEach(item => counts[item.status]++);
    const status = document.getElementById('wmk-ack-progress');
    if (status) {
      status.hidden = !rows.size;
      status.textContent = rows.size
        ? 'รอบันทึก ' + counts.pending + ' · สำเร็จ ' + counts.success + ' · ไม่สำเร็จ ' + counts.failed
        : '';
      if (counts.failed) {
        const failed = [...rows.values()].find(item => item.status === 'failed');
        status.textContent += ' — ' + failed.error + ' (ลองอีกครั้งได้ที่จดหมายเข้า)';
      }
    }
    document.querySelectorAll('.acknowledge-btn').forEach(button => {
      const item = rows.get(button.dataset.docId);
      if (!item) return;
      button.disabled = item.status !== 'failed';
      button.dataset.status = item.status;
      button.textContent = { pending:'รอบันทึก…', success:'รับทราบแล้ว', failed:'ลองอีกครั้ง' }[item.status];
      button.title = item.error || '';
    });
    const all = document.getElementById('acknowledge-all-btn');
    if (all) {
      all.disabled = counts.pending > 0;
      all.textContent = counts.pending ? 'รอบันทึก ' + counts.pending + ' ฉบับ' : '✅ รับทราบทั้งหมด';
    }
  }

  function acknowledge(docId) { return enqueueAck_([docId], false); }

  function acknowledgeAllPendingDocuments() {
    const ids = state.inboxDocs.filter(doc => doc.recipients?.some(
      row => row.userId === state.user.userId && !row.acknowledgedAt
    )).map(doc => doc.docId);
    return enqueueAck_(ids, true);
  }

  function enqueueAck_(ids, batch) {
    if (!state.user?.signatureConfigured) {
      return Swal.fire('ยังไม่มีลายเซ็น', 'กรุณาส่งลายเซ็นต์ให้ผู้ดูแลระบบ', 'warning');
    }
    const q = ackQueue_;
    const token = state.token;
    if (!token) return;
    if (!q.worker) {
      // Keep failed rows retryable. Retire completed jobs only once the server
      // has removed them from the inbox, so a stale refresh cannot enqueue twice.
      const pendingIds = new Set(state.inboxDocs.map(doc => doc.docId));
      for (const [id, row] of q.rows) {
        if (!pendingIds.has(id) && row.status !== 'pending') q.rows.delete(id);
      }
    }
    for (const id of ids) {
      const previous = q.rows.get(id);
      if (previous && previous.status !== 'failed') continue;
      const job = { id, status:'pending' };
      q.rows.set(id, job);
      q.jobs.push(job);
    }
    if (batch && q.jobs.length) q.batch = true;
    paintAckProgress_();
    if (!q.worker && q.jobs.length) {
      q.worker = drainAcknowledgements_(q, token).finally(() => {
        q.worker = null;
        q.batch = false;
        if (q === ackQueue_) paintAckProgress_();
      });
    }
    return q.worker;
  }

  async function drainAcknowledgements_(q, token) {
    const current = () => q === ackQueue_ && token === state.token;
    async function beforeCall() {
      while (q.batch && performance.now() < q.next && current()) {
        await new Promise(resolve => setTimeout(resolve, Math.ceil(q.next - performance.now())));
      }
      if (!current()) throw new Error('เซสชันเปลี่ยนแล้ว');
      if (!navigator.onLine) throw new Error('ออฟไลน์ กรุณาเชื่อมต่อแล้วลองอีกครั้ง');
      q.next = performance.now() + 1000;
    }
    do {
      let changed = false;
      while (q.jobs.length && current()) {
        const job = q.jobs.shift();
        try {
          const save = () => acknowledgeOneDocument_(job.id, token, beforeCall);
          // Serialize same-document attempts across tabs where Web Locks is supported.
          if (navigator.locks?.request) await navigator.locks.request('wmk-ack-' + job.id, save);
          else await save();
          if (!current()) return;
          job.status = 'success';
          changed = true;
          quickPdfCache.delete(job.id);
          quickPdfPrefetch.delete(job.id);
        } catch (error) {
          if (!current()) return;
          job.status = 'failed';
          job.error = error?.message || 'บันทึกไม่สำเร็จ';
        }
        paintAckProgress_();
      }
      if (changed && current()) {
        notifyDashboardChange_();
        try {
          await beforeCall();
          await requestDashboard_(true, true);
        } catch (_) {
          if (current()) updateDashboardSyncIndicator_('บันทึกแล้ว • กรุณารีเฟรชรายการ', true);
        }
      }
    } while (q.jobs.length && current());
  }


  async function openTelegramManualModalLegacy() {
    if (!isClericalUser()) return;
    const documents = [...new Map((state.allDocs || []).filter(d => d.docId).map(d => [d.docId, d])).values()];
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    overlay.innerHTML = `<div class="modal-panel" style="width:min(850px,96vw);max-height:92vh;overflow:auto;padding:24px">
      <div class="flex justify-between items-center mb-4"><h2 class="text-xl font-bold"><svg class="wmk-inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7.5 18-3.7-7.8L2 9.5 21 3Z"/><path d="m9.8 13.2 5-5"/></svg> แจ้งเตือน Telegram (ส่งด้วยตนเอง)</h2><button type="button" id="tgmanual-close" class="btn btn-muted">ปิด</button></div>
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
        <button id="tgmanual-render" type="button" class="btn btn-muted"><svg class="wmk-inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg> ดูตัวอย่างภาพ</button>
        <button id="tgmanual-send" type="button" class="btn btn-primary"><svg class="wmk-inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7.5 18-3.7-7.8L2 9.5 21 3Z"/><path d="m9.8 13.2 5-5"/></svg> ยืนยันส่ง Telegram</button>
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
      await window.wmkEnsureLibraries(['pdfjs']);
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
