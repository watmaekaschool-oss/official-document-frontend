  function openUploadModal() {
    const defaultSender = state.appSettings?.defaults?.fromSender || 'สพป.ชม.2';
    const defaultOperationMode = state.appSettings?.defaults?.operationMode || 'normal';
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop wmk-v303-upload-backdrop';

    const fileMeta = new Map();
    const uploadSession=state.token;

    const fileKey_ = (file) =>
      `${file.name || ''}|${Number(file.size || 0)}|${Number(file.lastModified || 0)}`;

    const subjectFromFileName_ = (name) =>
      String(name || '')
        .replace(/\.pdf$/i, '')
        .replace(/^\s*\d+\s*[-_.]?\s*/, '')
        .replace(/[_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    overlay.innerHTML = `<div class="modal-panel upload-single-window-panel wmk-v303-upload-panel" role="dialog" aria-modal="true" aria-label="นำเข้าหนังสือรับเรื่องใหม่">
      <header class="wmk-v303-upload-header"><div class="wmk-v303-upload-heading"><span class="wmk-v303-upload-heading-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg></span><div><small>WMK SARABAN / IMPORT DOCUMENTS</small><h2>นำเข้าหนังสือรับเรื่องใหม่</h2><p>เลือก PDF หลายฉบับ กำหนดรายละเอียด และเลือกเส้นทางดำเนินงาน</p></div></div><button type="button" class="wmk-v303-upload-close close-modal" aria-label="ปิด">×</button></header>
      <div class="wmk-v303-upload-steps"><span><b>1</b> เลือกไฟล์ PDF</span><span><b>2</b> ตรวจชื่อเรื่องและผู้ส่ง</span><span><b>3</b> การดำเนินงาน</span></div>
      <form id="upload-form" class="space-y-4 wmk-v303-upload-form">
        <input type="hidden" name="sessionToken" value="${escapeHtml(state.token)}">

        <section class="wmk-v303-upload-section"><div class="wmk-v303-upload-section-title"><strong>01 · เลือกเอกสาร PDF</strong><span>รองรับหลายฉบับ</span></div><div id="wmk-upload-dropzone" class="wmk-v303-upload-dropzone wmk-v304-dropzone" role="button" tabindex="0" aria-label="ลากไฟล์ PDF มาวาง หรือกดเลือกไฟล์จากอุปกรณ์"><div class="wmk-v304-drop-illustration" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 16V4m-5 5 5-5 5 5M4 19h16"/></svg></div><strong>ลากไฟล์ PDF มาวางที่นี่</strong><small>หรือเลือกไฟล์จากเครื่อง · เพิ่มได้หลายไฟล์ (ไม่เกิน 15 MB ต่อไฟล์)</small><button type="button" id="wmk-upload-browse" class="wmk-v304-browse-btn">＋ เลือกไฟล์ PDF</button><span id="wmk-upload-drop-status" class="wmk-v304-drop-status" role="status" aria-live="polite">ยังไม่ได้เลือกไฟล์</span><input id="new-document-pdf-files" class="wmk-v304-native-file" type="file" accept="application/pdf,.pdf" multiple required aria-label="เลือกเอกสาร PDF"></div></section>
        <section class="wmk-v303-upload-section wmk-v303-upload-files"><div class="wmk-v303-upload-section-title"><strong>02 · ตรวจสอบชื่อเรื่องและหน่วยงานผู้ส่ง</strong><span id="wmk-v303-upload-file-count">ยังไม่เลือกไฟล์</span></div><div class="wmk-upload-list-hint">แก้ไข “เรื่อง” และ “จาก” ได้ทันทีในทุกกล่อง · ไม่ต้องกดขยาย</div><div id="new-document-file-list" class="multi-file-click-list wmk-upload-scroll-list">
          <div class="multi-file-empty">ยังไม่ได้เลือกไฟล์ PDF</div>
        </div></section>

        <fieldset class="operation-picker wmk-v303-operation-picker"><legend>03 · เลือกเส้นทางการดำเนินงาน</legend>
          <label class="operation-option operation-normal">
            <input type="radio" name="operationMode" value="normal" ${defaultOperationMode === 'normal' ? 'checked' : ''}>
            <span><b>1. ปกติ</b><small>ธุรการ → รองผู้อำนวยการ → ผู้อำนวยการ</small></span>
          </label>
          <label class="operation-option operation-acting-option">
            <input type="radio" name="operationMode" value="acting" ${defaultOperationMode === 'acting' ? 'checked' : ''}>
            <span><b>2. รองรักษาการ</b><small>รองผู้อำนวยการรักษาการแทนผู้อำนวยการ</small></span>
          </label>
          <label class="operation-option operation-director-option">
            <input type="radio" name="operationMode" value="director" ${defaultOperationMode === 'director' ? 'checked' : ''}>
            <span><b>3. รองผู้อำนวยการไม่อยู่</b><small>ส่งตรงให้ผู้อำนวยการดำเนินงาน</small></span>
          </label>
        </fieldset>

        <div class="upload-two-actions wmk-v303-upload-footer"><span class="wmk-v303-upload-footer-note">ตรวจสอบข้อมูลทุกฉบับก่อนนำเข้า</span>
          <button type="button" class="btn btn-muted close-modal">ยกเลิก</button>
          <button id="multi-file-upload-submit" class="btn btn-add-book upload-add-book-blue" type="submit">
            + เพิ่มหนังสือ
          </button>
        </div>
      </form>
    </div>`;

    document.body.appendChild(overlay);
    overlay.addEventListener('keydown', (event) => { if (event.key === 'Escape') overlay.remove(); });

    const form = overlay.querySelector('#upload-form');
    const input = overlay.querySelector('#new-document-pdf-files');
    const listHost = overlay.querySelector('#new-document-file-list');
    const submitBtn = overlay.querySelector('#multi-file-upload-submit');
    // v3.0.4: drag & drop and browse use the SAME native input/form handler.
    // No separate upload API, no change to backend document workflow.
    const dropZone = overlay.querySelector('#wmk-upload-dropzone');
    const browseBtn = overlay.querySelector('#wmk-upload-browse');
    const dropStatus = overlay.querySelector('#wmk-upload-drop-status');
    let dragDepth = 0;
    const refreshDropStatus_ = () => {
      const count = input.files?.length || 0;
      if (dropStatus) dropStatus.textContent = count ? `เลือกแล้ว ${count} ไฟล์ PDF · ${([...input.files].reduce((n,f)=>n+f.size,0)/1048576).toFixed(2)} MB · ลากเพิ่มได้` : 'ยังไม่ได้เลือกไฟล์';
      dropZone?.classList.toggle('has-files', count > 0);
    };
    const addFiles_ = (incoming) => {
      syncMetaFromEditors_();
      const files = [...(input.files || []), ...(incoming || [])];
      validatePdfFiles(files);
      const unique = new Map(files.map((file) => [fileKey_(file), file]));
      const transfer = new DataTransfer();
      [...unique.values()].forEach((file) => transfer.items.add(file));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    // Separate picker: the native input used for submission must retain previously chosen files.
    const picker = document.createElement('input');
    picker.type = 'file'; picker.accept = 'application/pdf,.pdf'; picker.multiple = true;
    picker.className = 'wmk-v305-picker';
    picker.setAttribute('aria-label','เพิ่มเอกสาร PDF');
    picker.addEventListener('change', () => { try { addFiles_([...picker.files]); } catch (error) { showError(error); } picker.value = ''; });
    overlay.appendChild(picker);
    browseBtn.addEventListener('click', (event) => { event.stopPropagation(); picker.click(); });
    dropZone.addEventListener('click', (event) => {
      if (event.target.closest('button') || event.target === input) return;
      picker.click();
    });
    dropZone.addEventListener('keydown', (event) => {
      if (event.target !== dropZone || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault(); picker.click();
    });
    const markDrag_ = (active) => dropZone.classList.toggle('is-dragover', active);
    dropZone.addEventListener('dragenter', (event) => {
      if (!event.dataTransfer?.types?.includes('Files')) return;
      event.preventDefault(); dragDepth += 1; markDrag_(true);
    });
    dropZone.addEventListener('dragover', (event) => {
      if (!event.dataTransfer?.types?.includes('Files')) return;
      event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; markDrag_(true);
    });
    dropZone.addEventListener('dragleave', (event) => {
      event.preventDefault(); dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) markDrag_(false);
    });
    dropZone.addEventListener('drop', (event) => {
      event.preventDefault(); dragDepth = 0; markDrag_(false);
      const dropped = [...(event.dataTransfer?.files || [])];
      if (!dropped.length) return;
      try {
        validatePdfFiles(dropped);
        addFiles_(dropped);
      } catch (error) { showError(error); }
    });
    // Prevent a PDF dropped outside the target from navigating away from the app.
    // Scoped to this modal and automatically removed upon close.
    const blockExternalDrop_ = (event) => {
      if (!event.dataTransfer?.types?.includes('Files') || dropZone.contains(event.target)) return;
      event.preventDefault();
    };
    overlay.addEventListener('dragover', blockExternalDrop_);
    overlay.addEventListener('drop', blockExternalDrop_);


    overlay.querySelectorAll('.close-modal').forEach((button) => {
      button.onclick = () => overlay.remove();
    });

    function syncMetaFromEditors_() {
      listHost.querySelectorAll('.selected-file-card').forEach((card) => {
        const key = card.dataset.fileKey;
        if (!key || !fileMeta.has(key)) return;
        const meta = fileMeta.get(key);
        const subject = card.querySelector('.selected-file-subject');
        const sender = card.querySelector('.selected-file-sender');
        meta.referenceNo=card.querySelector('.refField450')?.value.trim()||'';
        meta.documentType=card.querySelector('.fileType410')?.value||'หนังสือทั่วไป';
        if (subject) meta.subject = String(subject.value || '').trim();
        if (sender) meta.sender = String(sender.value || '').trim();
      });
    }

    function renderSelectedFiles_() {
      syncMetaFromEditors_();

      let files;
      try {
        files = validatePdfFiles(selectedFiles(input), false);
      } catch (error) {
        input.value = '';
        listHost.innerHTML = '<div class="multi-file-empty">ยังไม่ได้เลือกไฟล์ PDF</div>';
        showError(error);
        return;
      }

      const activeKeys = new Set(files.map(fileKey_));
      [...fileMeta.keys()].forEach((key) => {
        if (!activeKeys.has(key)) fileMeta.delete(key);
      });

      files.forEach((file) => {
        const key = fileKey_(file);
        if (!fileMeta.has(key)) {
          fileMeta.set(key, {
            request49:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),
            subject: subjectFromFileName_(file.name),
            sender: defaultSender,
            expanded: true,
          });
        }
      });

      if (!files.length) {
        listHost.innerHTML = '<div class="multi-file-empty">ยังไม่ได้เลือกไฟล์ PDF</div>';
        submitBtn.textContent = '＋ เพิ่มหนังสือ';
        return;
      }

      submitBtn.textContent = files.length > 1
        ? `＋ เพิ่มหนังสือ ${files.length} ฉบับ`
        : '＋ เพิ่มหนังสือ';

      // Keep one visible, fully editable box for each PDF. Input events only update
      // the metadata Map; typing NEVER rebuilds the list or steals keyboard focus.
      const scrollTop = listHost.scrollTop;
      listHost.innerHTML = files.map((file, index) => {
        const key = fileKey_(file);
        const meta = fileMeta.get(key);
        return `<section class="selected-file-card wmk-v305-file-box" data-file-key="${escapeHtml(key)}" aria-label="เอกสารฉบับที่ ${index + 1}">
          <header class="wmk-v305-file-head">
            <span class="selected-file-number">${index + 1}</span>
            <span class="wmk-v305-file-title"><b title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</b>
              <small>${(Number(file.size || 0) / (1024 * 1024)).toFixed(2)} MB · PDF</small></span>
            <div class="upload450">
              <button type="button" class="aiBtn520" data-action="ai">✦ อ่านด้วย AI</button><button type="button" data-action="preview" title="ดู PDF ก่อนนำเข้า">ดู PDF</button>
              <button type="button" data-action="up" title="เลื่อนขึ้น" ${index===0?'disabled':''}><svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M8 14V2M2 8l6-6 6 6"/></svg></button>
              <button type="button" data-action="down" title="เลื่อนลง" ${index===files.length-1?'disabled':''}><svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M8 2v12M2 8l6 6 6-6"/></svg></button>
              <button type="button" data-action="remove" title="นำไฟล์ออก">นำออก</button></div>
          </header>
          <div class="wmk-v305-file-fields">
            <label><span>เลขที่หนังสือจากผู้ส่ง</span><input class="input refField450" maxlength="140" placeholder="ถ้ามี" value="${escapeHtml(meta.referenceNo||'')}"></label>
            <label><span>ประเภทหนังสือ</span><input class="input fileType410" maxlength="100" value="${escapeHtml(meta.documentType||'หนังสือทั่วไป')}"></label>
            <label><span>เรื่อง <em>*</em></span>
              <input class="input selected-file-subject" value="${escapeHtml(meta.subject)}" autocomplete="off" required maxlength="1000" aria-label="ชื่อเรื่องไฟล์ที่ ${index + 1}"></label>
            <label><span>จาก (หน่วยงานผู้ส่ง) <em>*</em></span>
              <input class="input selected-file-sender" value="${escapeHtml(meta.sender)}" autocomplete="off" required maxlength="500" aria-label="ผู้ส่งไฟล์ที่ ${index + 1}"></label>
          </div>
        </section>`;
      }).join('');
      listHost.scrollTop = scrollTop;
      listHost.querySelectorAll('.selected-file-subject, .selected-file-sender').forEach((field) => {
        field.addEventListener('input', () => {
          syncMetaFromEditors_();
          field.classList.toggle('wmk-v305-invalid', !field.value.trim());
        });
      });
    }

    listHost.addEventListener('click',e=>{
      const b=e.target.closest('button[data-action]');if(!b||submitBtn.disabled)return;
      const items=[...input.files],i=[...listHost.querySelectorAll('.selected-file-card')].indexOf(b.closest('.selected-file-card'));
      if(!items[i])return;
      const op=b.dataset.action;
      if(op==='ai'){
        const card=b.closest('.selected-file-card');
        return assistant520('import',null,items[i],r=>{
          for(const [cls,value] of [['.refField450',r.referenceNo],['.selected-file-subject',r.subject],['.selected-file-sender',r.sender]]){
            const field=card.querySelector(cls);
            if(value&&field){field.value=value.slice(0,field.maxLength);field.dispatchEvent(new Event('input',{bubbles:true}));}
          }
          syncMetaFromEditors_();
        },card);
      }
      if(op==='preview'){
        const url=URL.createObjectURL(items[i].slice(0,items[i].size,'application/pdf'));
        const tab=window.open(url,'_blank');
        if(tab)tab.opener=null;
        else Swal.fire('เปิดตัวอย่างไม่ได้','กรุณาอนุญาตหน้าต่างป๊อปอัปสำหรับเว็บนี้','info');
        setTimeout(()=>URL.revokeObjectURL(url),120000);return;
      }
      syncMetaFromEditors_();
      const j=i+(op==='up'?-1:1);
      if(op==='remove')items.splice(i,1);
      else if(items[j])[items[i],items[j]]=[items[j],items[i]];
      const data=new DataTransfer();items.forEach(file=>data.items.add(file));
      input.files=data.files;input.dispatchEvent(new Event('change'));
    });
    input.onchange = () => { renderSelectedFiles_(); refreshDropStatus_(); const node = overlay.querySelector('#wmk-v303-upload-file-count'); if (node) node.textContent = `${input.files?.length || 0} ไฟล์`; };
    renderSelectedFiles_();
    refreshDropStatus_();

    form.onsubmit = async (event) => {
      event.preventDefault();
      if(form.dataset.busy||uploadSession!==state.token)return;
      form.dataset.busy='1';

      try {
        syncMetaFromEditors_();
        const files = validatePdfFiles(selectedFiles(input));
        const operationMode =
          form.querySelector('input[name="operationMode"]:checked')?.value || 'normal';

        const jobs = files.map((file, index) => {
          const meta = fileMeta.get(fileKey_(file));
          // Important: NEVER replace a user-cleared field with the original filename/default.
          const subject = String(meta?.subject ?? '').trim();
          const sender = String(meta?.sender ?? '').trim();
          if (!subject || !sender) {
            const card = [...listHost.querySelectorAll('.wmk-v305-file-box')][index];
            const field = card?.querySelector(!subject ? '.selected-file-subject' : '.selected-file-sender');
            field?.classList.add('wmk-v305-invalid');
            field?.focus();
            field?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            throw new Error(`ไฟล์ที่ ${index + 1}: กรุณากรอก${!subject ? 'ชื่อเรื่อง' : 'หน่วยงานผู้ส่ง'}ให้ครบ`);
          }
          return {file,subject,sender,request49:meta.request49,documentType:meta.documentType,referenceNo:meta.referenceNo};
        });

        if (operationMode !== 'normal') {
          const detail = operationMode === 'acting'
            ? 'หนังสือทั้งหมดจะใช้โหมดรองรักษาการ'
            : 'หนังสือทั้งหมดจะข้ามคิวรองผู้อำนวยการและส่งตรงผู้อำนวยการ';

          const specialConfirm = await Swal.fire({
            icon: 'warning',
            title: 'ยืนยันการดำเนินงาน',
            text: detail,
            showCancelButton: true,
            confirmButtonText: 'ยืนยัน',
            cancelButtonText: 'กลับไปตรวจสอบ',
            confirmButtonColor: '#b91c1c',
          });
          if (!specialConfirm.isConfirmed) return;
        }

        const confirmation = await Swal.fire({
          icon: 'question',
          title: jobs.length > 1
            ? `เพิ่มหนังสือ ${jobs.length} ฉบับ?`
            : 'เพิ่มหนังสือฉบับนี้?',
          html: `<div class="text-left">
            <p>ระบบจะบันทึก PDF แต่ละไฟล์เป็นหนังสือแยกฉบับ และออกเลขรับต่อเนื่องอัตโนมัติ</p>
            <div class="batch-upload-confirm-list">
              ${jobs.slice(0, 10).map((job, index) =>
                `<div><b>${index + 1}.</b> ${escapeHtml(job.subject)}<br><small>${escapeHtml([job.referenceNo,job.sender].filter(Boolean).join(' · '))}</small></div>`
              ).join('')}
              ${jobs.length > 10 ? `<div><b>และอีก ${jobs.length - 10} ฉบับ</b></div>` : ''}
            </div>
          </div>`,
          showCancelButton: true,
          confirmButtonText: `＋ เพิ่มหนังสือ ${jobs.length} ฉบับ`,
          cancelButtonText: 'ยกเลิก',
        });
        if (!confirmation.isConfirmed) return;

        Swal.fire({
          title: 'กำลังเพิ่มหนังสือ',
          html: `<div id="batch-upload-progress-text">กำลังเตรียม...</div>
                 <div class="ack-all-progress"><div id="ack-all-progress-bar"></div></div>`,
          allowOutsideClick: false,
          allowEscapeKey: false,
          showConfirmButton: false,
          didOpen: () => Swal.showLoading(),
        });

        const success = [];
        const failed = [];
        const batchStart = performance.now();
        submitBtn.disabled = true;

        // ทำทีละไฟล์เพื่อให้เลขรับเรียงต่อเนื่อง และไม่ยิง Apps Script/Drive พร้อมกันจนหน่วง
        for (let i = 0; i < jobs.length; i += 1) {
          if(uploadSession!==state.token||!overlay.isConnected)return;
          const job = jobs[i];
          const textEl = document.getElementById('batch-upload-progress-text');
          const barEl = document.getElementById('ack-all-progress-bar');

          if (textEl) {
            textEl.textContent = `กำลังเพิ่ม ${i + 1}/${jobs.length} — ${job.subject}`;
          }
          if (barEl) {
            barEl.style.width = `${Math.round((i / jobs.length) * 100)}%`;
          }

          const fileStart = performance.now();
          try {
            // ไม่ใช้ PDFLib merge ในโหมดนี้: ส่งไฟล์ต้นฉบับตรง เพื่อลด RAM และเพิ่มความเสถียร
            if(navigator.onLine===false)throw Error('ออฟไลน์ เก็บไฟล์ไว้ให้ลองใหม่');
            const result = await uploadFileForm('uploadNewDocument', 'pdfFile', job.file, {
              sessionToken: state.token,
              fromSender: job.sender,
              request49:job.request49,subject: job.subject,documentType:job.documentType,referenceNo:job.referenceNo,
              operationMode,
              sourceNames: JSON.stringify([job.file.name]),
            });
            success.push({ job, result });
            console.info('[WMK perf] upload document completed (ms)', Math.round(performance.now() - fileStart));
          } catch (error) {
            console.warn('[WMK perf] upload document failed (ms)', Math.round(performance.now() - fileStart));
            failed.push({
              job,
              message: String(error?.message || error || 'ไม่ทราบสาเหตุ'),
            });
          }

          if (barEl) {
            barEl.style.width = `${Math.round(((i + 1) / jobs.length) * 100)}%`;
          }
        }

        console.info('[WMK perf] upload batch completed (ms)', Math.round(performance.now() - batchStart), 'success', success.length, 'failed', failed.length);
        if(uploadSession!==state.token)return;
        if(failed.length){
          const retry=new DataTransfer();
          failed.forEach(item=>retry.items.add(item.job.file));input.files=retry.files;
          input.dispatchEvent(new Event('change'));
        }else overlay.remove();
        await loadDashboard(true);

        const pending521=success.filter(x=>x.result.register521?.status==='pending').map(x=>x.result.recvNo);
        const done521=success.filter(x=>x.result.register521?.status==='ok').length;
        const note521=(done521?'<br>ลงทะเบียนคุมแล้ว '+done521+' ฉบับ':'')+(pending521.length?'<br>รับเอกสารแล้ว แต่ต้องตรวจทะเบียนคุม เลขรับ '+escapeHtml(pending521.join(', '))+' กรุณาตรวจช่องเลขรับและเรียก retryRegister521 โดยไม่ต้องนำเข้าไฟล์ซ้ำ':'');
        if (!failed.length) {
          const firstNo = success[0]?.result?.recvNo || '';
          const lastNo = success[success.length - 1]?.result?.recvNo || '';

          Swal.fire({
            icon: pending521.length?'warning':'success',
            title: 'เพิ่มหนังสือเรียบร้อย',
            html: (success.length > 1
              ? `เพิ่มสำเร็จ <b>${success.length} ฉบับ</b><br>เลขรับ ${escapeHtml(firstNo)} ถึง ${escapeHtml(lastNo)}`
              : `เลขรับ <b>${escapeHtml(firstNo)}</b>`)+note521,
          });
          return;
        }

        Swal.fire({
          icon: 'warning',
          title: success.length?'เพิ่มหนังสือเสร็จแล้วบางส่วน':'ยังไม่มีฉบับที่ยืนยันสำเร็จ',
          html: `<div class="text-left">
            <p>สำเร็จ <b>${success.length}</b> ฉบับ / ไม่สำเร็จ <b>${failed.length}</b> ฉบับ</p>${note521}
            <div class="batch-upload-failed-list">
              ${failed.slice(0, 8).map((item) =>
                `<div>• ${escapeHtml(item.job.subject)}<br><small>${escapeHtml(item.message)}</small></div>`
              ).join('')}
            </div>
            <p class="text-xs mt-2">ฉบับที่สำเร็จถูกบันทึกแล้ว สามารถนำเข้าใหม่เฉพาะรายการที่ไม่สำเร็จ</p>
          </div>`,
        });
      } catch (error) {
        showError(error);
      } finally {delete form.dataset.busy;submitBtn.disabled=false}
    };
  }

  async function normalizeSignatureImageDataUrl(signatureDataUrl) {
    if (/^data:image\/(png|jpe?g)/i.test(signatureDataUrl || '')) return signatureDataUrl;
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, image.naturalWidth || image.width || 1);
        canvas.height = Math.max(1, image.naturalHeight || image.height || 1);
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      image.onerror = () => reject(new Error('ไฟล์ลายเซ็นไม่ใช่รูปภาพที่รองรับ กรุณาติดต่อผู้ดูแลระบบ'));
      image.src = signatureDataUrl;
    });
  }

  async function embedSignatureIntoAcknowledgementSlot(fileBase64, signatureDataUrl, slot) {
    await window.wmkEnsureLibraries(['pdfLib']);
    const pdfDoc = await PDFLib.PDFDocument.load(fileBase64);
    const pages = pdfDoc.getPages();
    const page = pages[Number(slot.pageIndex) || 0];
    if (!page) throw new Error('ไม่พบหน้าสำหรับวางลายเซ็น');
    if (!signatureDataUrl) throw new Error('กรุณาส่งลายเซ็นต์ให้ผู้ดูแลระบบ');
    const normalizedSignature = await normalizeSignatureImageDataUrl(signatureDataUrl);
    const image = /^data:image\/(jpe?g)/i.test(normalizedSignature)
      ? await pdfDoc.embedJpg(normalizedSignature)
      : await pdfDoc.embedPng(normalizedSignature);
    const padding = Math.max(1.5, Math.min(Number(slot.width || 0), Number(slot.height || 0)) * 0.06);
    const maxWidth = Math.max(1, Number(slot.width) - padding * 2);
    const maxHeight = Math.max(1, Number(slot.height) - padding * 2);
    const ratio = Math.min(maxWidth / image.width, maxHeight / image.height);
    const width = image.width * ratio;
    const height = image.height * ratio;
    const angle=Number(slot.angle||0)*Math.PI/180;
    const dx=(Number(slot.width)-width)/2,dy=(Number(slot.height)-height)/2;
    page.drawImage(image,{x:Number(slot.x)+dx*Math.cos(angle)-dy*Math.sin(angle),
      y:Number(slot.y)+dx*Math.sin(angle)+dy*Math.cos(angle),width,height,rotate:PDFLib.radians(angle)});
    return await pdfDoc.saveAsBase64();
  }

  async function acknowledgeOneDocument_(docId, token, beforeCall) {
    let saved = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await beforeCall();
      const signing = await gasCall('getAcknowledgementSigningData', token, docId);
      if (signing?.success !== true) throw new Error(signing?.message || 'ตรวจสอบสิทธิ์รับทราบไม่สำเร็จ');
      if (signing.alreadyAcknowledged) {
        saved = signing;
        break;
      }
      if (signing.legacy) {
        await beforeCall();
        saved = await gasCall('acknowledgeLegacyDocument', token, docId);
        break;
      }
      const base64 = await embedSignatureIntoAcknowledgementSlot(
        signing.file.base64,
        signing.signatureDataUrl,
        signing.slot
      );
      try {
        await beforeCall();
        saved = await gasCall('saveAcknowledgedDocument', token, {
          docId,
          base64,
          expectedVersion: signing.expectedVersion,
          expectedFileId: signing.expectedFileId,
        });
        break;
      } catch (error) {
        if (!/ACK_VERSION_CONFLICT/.test(error?.message || '') || attempt >= 2) throw error;
      }
    }
    if (saved?.success !== true) throw new Error(saved?.message || 'ไม่สามารถบันทึกลายเซ็นได้ กรุณาลองใหม่');
    return saved;
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.documents = true;
