  async function openTelegramManualModal(inline=false,docId=''){
    if(!isClericalUser()&&!isDocumentMaintenanceAdmin())return;
    const overlay=document.createElement('div'),node=document.createElement('div');
    overlay.className=inline?'wmk-v10-inline':'modal-backdrop wmk-v10-backdrop';
    if(inline){
      const main=document.querySelector('.app-shell main');
      main?.querySelector('.wmk-v10-inline')?.remove();
      main?.insertBefore(overlay,$410('rail410'));overlay.append(node);
    }else{
      const panel=document.createElement('div'),close=document.createElement('button');
      close.type='button';close.textContent='ปิด ×';close.onclick=()=>overlay.remove();
      panel.className='panel500';panel.append(close,node);overlay.append(panel);document.body.append(overlay);
    }
    mountNotifications500(node,docId?'reminder':'public',docId);
  }
  async function showAckStatus(docId) {
    const doc=findDoc(docId);if(!doc)return;
    const token=state.token,el=office410('สถานะการรับทราบ','ackDetail410');
    el.innerHTML=`<h3>${escapeHtml(doc.subject)}</h3><p role="status">กำลังโหลดรายชื่อผู้รับ…</p>`;
    try{await ensureDocumentDetails_(docId);}catch(error){if(el.isConnected)el.querySelector('[role=status]').textContent=error.message||'โหลดรายชื่อไม่สำเร็จ';return;}
    if(token!==state.token||!el.isConnected)return;
    const rows=doc.recipients||[],signed=rows.filter(r=>r.acknowledgedAt).length;
    el.innerHTML=`<h3>${escapeHtml(doc.subject)}</h3>
      <div class="summary410"><b>รับทราบแล้ว ${signed} จาก ${rows.length} คน</b>
      <progress value="${signed}" max="${rows.length||1}"></progress><b>${rows.length?(100*signed/rows.length).toFixed(2):0}%</b>
      <span>คงเหลือ ${rows.length-signed} คน</span></div>
      ${isClericalUser()&&rows.length>signed?'<button type="button" class="primary410" id="remind450">เตือนทุกคนที่ยังไม่รับทราบในระบบ</button>':''}
      <div class="row410"><input type="search" aria-label="ค้นหาผู้รับ" placeholder="ค้นหาผู้รับ"><select aria-label="กรองการรับทราบ"><option value="">ทั้งหมด</option><option value="pending">รอรับทราบ</option><option value="signed">รับทราบแล้ว</option></select></div>
      <div class="ackList410" aria-live="polite"></div>`;
    if(el.querySelector('#remind450'))el.querySelector('#remind450').onclick=e=>remind450(doc,e.currentTarget);
    const input=el.querySelector('input'),select=el.querySelector('select');
    const paint=()=>{
      const filtered=rows.filter(r=>String(r.name||'').includes(input.value.trim())&&(!select.value||select.value===(r.acknowledgedAt?'signed':'pending')));
      el.querySelector('.ackList410').innerHTML=filtered.map(r=>`<div><b>${escapeHtml(r.name)}</b><span>${r.acknowledgedAt?'รับทราบแล้ว · '+date410(r.acknowledgedAt):'รอรับทราบ · '+elapsed450(r.assignedAt,new Date().toISOString())} · ช่อง ${Number(r.signatureSlot)||'—'}</span></div>`).join('')||'<p>ไม่พบผู้รับในรายการนี้</p>';
    };
    input.oninput=debounce_(paint,100);select.onchange=paint;paint();
  }

  async function openAttachments(docId) {
    const doc=findDoc(docId);if(!doc)return;
    const token=state.token;loading('กำลังอ่านไฟล์แนบ…');
    try{await ensureDocumentDetails_(docId);}catch(error){Swal.close();showError(error);return;}
    Swal.close();if(token!==state.token)return;
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    const attachmentList = (doc.attachments || []).map((item) => `<button class="download-attachment attachment-file-row" data-id="${escapeHtml(item.attachmentId)}"><span class="attachment-file-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 12.5 7.1-7.1a3 3 0 0 1 4.2 4.2l-9.2 9.2a5 5 0 0 1-7.1-7.1l9.2-9.2"/></svg></span><span><b>${escapeHtml(item.filename)}</b><small>โดย ${escapeHtml(item.uploadedBy)} • ${escapeHtml(item.mimeType || 'ไฟล์แนบ')}</small></span><span class="attachment-download-label">เปิด / ดาวน์โหลด</span></button>`).join('') || '<p class="text-slate-500 text-center py-5">ยังไม่มีไฟล์แนบแยก</p>';

    const mergeSection = isClericalUser() ? `
      <section class="merge-pdf-section wmk-simple-merge">
        <h3>รวม PDF เข้ากับเอกสารหลัก</h3>
        <form id="merge-pdf-form" class="space-y-3">
          <label class="wmk-dropzone" id="wmk-pdf-dropzone" for="merge-pdf-files" tabindex="0">
            <span class="wmk-drop-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg></span>
            <strong>วางไฟล์ PDF ที่นี่ หรือคลิกเพื่อเลือกไฟล์</strong>
            <small>เลือกได้หลายไฟล์ · ต่อท้ายเอกสารหลักตามลำดับที่เลือก</small>
            <input id="merge-pdf-files" type="file" accept="application/pdf,.pdf" multiple required>
          </label>
          <div id="merge-pdf-order" class="pdf-selection-summary"></div>
          <button class="btn btn-primary w-full" type="submit">รวม PDF</button>
        </form>
      </section>` : '';

    overlay.innerHTML = `<div class="modal-panel max-w-2xl">
      <div class="flex justify-between items-center mb-4"><div><h2 class="text-xl font-bold">ไฟล์เอกสารและไฟล์แนบ</h2><p class="text-sm text-slate-500">${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</p></div><button class="text-2xl close-modal">×</button></div>
      <button id="download-main-document" class="main-document-row"><span class="main-document-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg></span><span><b>เอกสารหลักฉบับปัจจุบัน</b><small>รวมตราประทับและ PDF ที่ถูกรวมเพิ่มเติมล่าสุด</small></span><span class="attachment-download-label">เปิด / ดาวน์โหลด</span></button>
      <section class="attachment-list-section"><h3>ไฟล์แนบแยก (${(doc.attachments || []).length})</h3><div class="space-y-2">${attachmentList}</div></section>
      ${mergeSection}
      <section class="attachment-upload-section">
        <h3>แนบไฟล์เพิ่มเติม</h3>
        <form id="attachment-form" class="space-y-3"><input type="hidden" name="sessionToken" value="${escapeHtml(state.token)}"><input type="hidden" name="docId" value="${escapeHtml(docId)}"><input class="input" name="attachmentFile" type="file" required><button class="btn btn-success w-full" type="submit">แนบไฟล์ตอบกลับ</button></form>
      </section>
    </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.close-modal').onclick = () => overlay.remove();

    overlay.querySelector('#download-main-document').onclick = async () => {
      const previewWindow = window.open('about:blank', '_blank');
      loading('กำลังเตรียมเอกสารหลัก...');
      try {
        const result = await gasCall('getDocumentFile', state.token, docId, false);
        previewOrDownloadFile(result.file, previewWindow);
        Swal.close();
      } catch (error) {
        if (previewWindow && !previewWindow.closed) previewWindow.close();
        showError(error);
      }
    };

    overlay.querySelectorAll('.download-attachment').forEach((button) => button.onclick = async () => {
      const previewWindow = window.open('about:blank', '_blank');
      loading('กำลังเตรียมไฟล์...');
      try {
        const result = await gasCall('getAttachmentFile', state.token, button.dataset.id);
        previewOrDownloadFile(result.file, previewWindow);
        Swal.close();
      } catch (error) {
        if (previewWindow && !previewWindow.closed) previewWindow.close();
        showError(error);
      }
    });

    const mergeForm = overlay.querySelector('#merge-pdf-form');
    if (mergeForm) {
      const mergeInput = overlay.querySelector('#merge-pdf-files');
      const mergeSummary = overlay.querySelector('#merge-pdf-order');
      renderPdfSelection(mergeInput, mergeSummary, 'เอกสารหลักฉบับปัจจุบันจะเป็นลำดับที่ 1');
      mergeInput.onchange = () => renderPdfSelection(mergeInput, mergeSummary, 'เอกสารหลักฉบับปัจจุบันจะเป็นลำดับที่ 1');
      const dropzone = overlay.querySelector('#wmk-pdf-dropzone');
      if (dropzone) {
        dropzone.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); mergeInput.click(); } });
        ['dragenter','dragover'].forEach(type => dropzone.addEventListener(type, event => { event.preventDefault(); dropzone.classList.add('dragging'); }));
        ['dragleave','drop'].forEach(type => dropzone.addEventListener(type, event => { event.preventDefault(); dropzone.classList.remove('dragging'); }));
        dropzone.addEventListener('drop', event => {
          const files = Array.from(event.dataTransfer?.files || []);
          if (!files.length) return;
          if (files.some(file => !(file.type === 'application/pdf' || /\.pdf$/i.test(file.name)))) { Swal.fire('ไฟล์ไม่ถูกต้อง', 'เลือกเฉพาะไฟล์ PDF', 'warning'); return; }
          const transfer = new DataTransfer(); files.forEach(file => transfer.items.add(file));
          mergeInput.files = transfer.files;
          mergeInput.dispatchEvent(new Event('change', {bubbles:true}));
        });
      }
      mergeForm.onsubmit = async (event) => {
        event.preventDefault();
        if (!mergeInput.files.length) { Swal.fire('กรุณาเลือก PDF', 'เลือกหรือวางไฟล์อย่างน้อยหนึ่งไฟล์', 'warning'); return; }
        loading('กำลังรวม PDF...', 'อ่านเอกสารหลักและต่อไฟล์ที่เลือก');
        try {
          const files = validatePdfFiles(selectedFiles(mergeInput));
          const current = await gasCall('getDocumentFile', state.token, docId, false);
          const merged = await mergePdfFiles(files, {
            prependBase64: current.file.base64,
            prependLabel: 'เอกสารหลักฉบับปัจจุบัน',
            fileName: `${doc.recvNo.replace('/', '-')}-${doc.subject}-merged.pdf`,
          });
          await uploadFileForm('saveMergedDocument', 'mergedPdfFile', merged.file, {
            sessionToken: state.token,
            docId,
            sourceNames: JSON.stringify(files.map((file) => file.name)),
            pageCount: merged.pageCount,
            expectedFileId: current.document.currentFileId,
          });

          const failedAttachments = [];
          for (const file of files) {
            try {
              await uploadAttachmentFile(docId, file);
            } catch (error) {
              failedAttachments.push(file.name);
            }
          }

          overlay.remove();
          await loadDashboard(true);
          if (failedAttachments.length) {
            Swal.fire({
              icon: 'warning',
              title: 'รวม PDF สำเร็จ',
              html: `<p>เอกสารหลักถูกอัปเดตเป็น ${merged.pageCount} หน้าแล้ว</p><p class="mt-2">แต่บันทึกไฟล์แนบแยกไม่สำเร็จ: ${escapeHtml(failedAttachments.join(', '))}</p>`,
            });
          } else {
            Swal.fire('รวม PDF สำเร็จ', `เอกสารหลักฉบับใหม่มีทั้งหมด ${merged.pageCount} หน้า และเก็บไฟล์ที่เลือกไว้ในรายการไฟล์แนบแล้ว`, 'success');
          }
        } catch (error) {
          showError(error);
        }
      };
    }

    overlay.querySelector('#attachment-form').onsubmit = async (event) => {
      event.preventDefault();
      loading('กำลังอัปโหลดไฟล์แนบ...');
      try {
        await gasCall('uploadAttachment', event.currentTarget);
        overlay.remove();
        await loadDashboard(true);
        Swal.fire('สำเร็จ', 'แนบไฟล์เรียบร้อยแล้ว', 'success');
      } catch (error) { showError(error); }
    };
  }


  async function openSystemAdminDocumentEditor(docId) {
    if (!isDocumentMaintenanceAdmin()) {
      Swal.fire('ไม่มีสิทธิ์', 'เมนูนี้ใช้ได้เฉพาะธุรการ / ผู้ดูแลระบบสารบรรณ', 'warning');
      return;
    }

    const doc = findDoc(docId);
    if (!doc) {
      Swal.fire('ไม่พบเอกสาร', 'กรุณารีเฟรชแล้วลองใหม่', 'warning');
      return;
    }

    const currentRole = String(doc.currentRole || '');
    const canEditStamp = ['ธุรการ', 'รองผู้อำนวยการ', 'ผู้อำนวยการ'].includes(currentRole)
      && doc.status !== 'รอธุรการจ่ายเรื่องให้ผู้รับ';

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    overlay.innerHTML = `<div class="modal-panel admin-document-editor-panel">
      <div class="flex justify-between items-start gap-3 mb-4">
        <div>
          <div class="admin-editor-kicker">ธุรการ / ผู้ดูแลระบบสารบรรณ • โหมดแก้ไขเท่านั้น</div>
          <h2 class="text-xl font-bold">${escapeHtml(doc.recvNo)} — แก้ไขเอกสาร</h2>
          <p class="text-xs text-slate-500 mt-1">การบันทึกจากหน้าต่างนี้จะไม่เปลี่ยนสถานะ ไม่เปลี่ยนคิว และไม่ส่งแจ้งเตือนผู้รับ</p>
        </div>
        <button type="button" class="text-2xl admin-editor-close">×</button>
      </div>

      <form id="admin-document-editor-form" class="space-y-4">
        <div class="admin-editor-grid">
          <label>ประเภทหนังสือ<input class="input" name="documentType" maxlength="100" value="${escapeHtml(doc.documentType||'หนังสือทั่วไป')}"></label>
          <label>เรื่อง
            <input class="input" name="subject" value="${escapeHtml(doc.subject || '')}" required>
          </label>
          <label>จาก
            <input class="input" name="fromSender" value="${escapeHtml(doc.fromSender || '')}" required>
          </label>
        </div>

        <div class="admin-editor-status">
          <div><span>สถานะเดิม</span><b>${escapeHtml(doc.status || '-')}</b></div>
          <div><span>คิวเดิม</span><b>${escapeHtml(doc.currentRole || '-')}</b></div>
        </div>



        <div class="admin-editor-tools">
          <button type="button" id="admin-quick-view" class="btn btn-muted">⚡ เปิดดูเอกสาร</button>
          ${canEditStamp
            ? '<button type="button" id="admin-edit-stamp" class="btn btn-purple">↔ แก้ตรา / ข้อความในตรา</button>'
            : '<span class="admin-editor-note">เอกสารนี้ผ่านขั้นประทับตราแล้ว สามารถแก้ข้อมูลตามสิทธิ์ได้ แต่ตราที่ฝังใน PDF ไม่สามารถลากแยกจากเนื้อ PDF ได้</span>'}
        </div>

        <div class="admin-editor-footer">
          <button type="button" class="btn btn-muted admin-editor-close">ยกเลิก</button>
          <button type="submit" class="btn btn-admin-edit">💾 บันทึกการแก้ไข</button>
        </div>
      </form>
    </div>`;

    document.body.appendChild(overlay);

    overlay.querySelectorAll('.admin-editor-close').forEach((btn) => {
      btn.onclick = () => overlay.remove();
    });

    overlay.querySelector('#admin-quick-view').onclick = () => openQuickDocumentViewer(docId);

    const editStampBtn = overlay.querySelector('#admin-edit-stamp');
    if (editStampBtn) {
      editStampBtn.onclick = () => {
        overlay.remove();
        window.wmkRunModule410('pdf-editor',()=>openWorkspace(docId,true,true)).catch(()=>{});
      };
    }

    overlay.querySelector('#admin-document-editor-form').onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const subject = String(form.elements.subject.value || '').trim();
      const fromSender = String(form.elements.fromSender.value || '').trim();


      if (!subject || !fromSender) {
        Swal.fire('ข้อมูลไม่ครบ', 'กรุณากรอกเรื่องและจาก', 'warning');
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'บันทึกการแก้ไข?',
        text: 'ระบบจะรักษาเลขรับ สถานะ คิว ผู้รับ และข้อมูลรับทราบทั้งหมดไว้เหมือนเดิม',
        showCancelButton: true,
        confirmButtonText: 'บันทึก',
        cancelButtonText: 'ยกเลิก',
      });
      if (!confirm.isConfirmed) return;

      loading('กำลังบันทึกการแก้ไข...');
      try {
        await gasCall('updateSystemAdminDocumentMetadata', state.token, {
          docId,expectedAt:doc.updatedAt,documentType:form.elements.documentType.value,
          subject,
          fromSender,
        });


        overlay.remove();
        await loadDashboard(true);
        Swal.fire('สำเร็จ', 'บันทึกการแก้ไขแล้ว โดย workflow และผู้รับเดิมไม่เปลี่ยน', 'success');
      } catch (error) {
        showError(error);
      }
    };
  }



  // Common document controls. Only the reader can rotate the view.
  function button411(id,icon,name,label='',style=''){
    return `<button type="button" id="${id}" class="b411 ${style}" title="${name}" aria-label="${name}">${icon411(icon)}${label?'<span>'+label+'</span>':''}</button>`;
  }
  function bar411(doc,mode,editor=false,extra=''){
    const head=escapeHtml(doc.subject||'เอกสาร');
    return `<div class="head411">
      ${button411(editor?'workspace-close':'quick-pdf-close','back','กลับไปยังทะเบียนหนังสือ','กลับ','back411')}
      <div class="title411"><div><b>${escapeHtml(doc.recvNo||'PDF')}</b> <span>${escapeHtml(mode)}</span></div><strong title="${head}">${head}</strong></div>
      ${extra}
      ${!editor?button411('print411','print','พิมพ์ไฟล์ PDF เดิม','พิมพ์','border411'):''}
      ${button411(editor?'download-current':'quick-pdf-download','down',editor?'ดาวน์โหลด PDF ก่อนแก้ไข':'ดาวน์โหลด PDF','ดาวน์โหลด','border411')}
    </div>
    <div class="tools411">
      ${button411('nav411','nav','แสดงหรือซ่อนภาพย่อ','ภาพย่อ')}
      <i></i>${button411('prev411','prev','หน้าก่อนหน้า')}
      <input type="text" inputmode="numeric" id="num411" aria-label="ไปยังหน้า" value="1" autocomplete="off">
      <span class="total411">/ <span id="total411">…</span></span>${button411('next411','next','หน้าถัดไป')}
      <i></i>${button411('zoom-out','minus','ย่อเอกสาร')}<strong id="zoom-label">…</strong>${button411('zoom-in','plus','ขยายเอกสาร')}
      <i></i>${button411('quick-pdf-fit','width','พอดีความกว้าง','พอดีความกว้าง')}
      ${button411('fit411','fit','แสดงเต็มหน้า','เต็มหน้า')}
      ${editor?'':button411('rotate411','turn','หมุนมุมมองตามเข็มนาฬิกา','หมุน')}
      ${editor?button411('preview410','eye','ดูตัวอย่าง','ดูตัวอย่าง','end411'):''}
    </div>`;
  }
  async function mountPages411(root,pdf,edit,started){
    const get=id=>root.querySelector('#'+id);
    const area=get(edit?'pdf-scroll-area':'quick-pdf-scroll'),host=get(edit?'pdf-pages':'quick-pdf-pages'),
      holder=host.parentElement,nav=get('thumbs410'),num=get('num411'),total=pdf.numPages;
    const views=edit?state.pdfPageViews:[],events=new AbortController(),opts={signal:events.signal};
    let commandedTop=null,completed=0,idx=0,angle=0,scale=1,mode='auto',dead=false,ready=false,raf,timer,observer,thumbs,resize;
    const single=matchMedia('(max-width:900px)');
    function navState(show){
      root.classList.toggle('noRail411',!show);
      get('nav411').setAttribute('aria-pressed',String(show));
    }
    navState(!single.matches&&total>1);
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',edit?'จัดการหนังสือ':'อ่านหนังสือ');
    get('total411').textContent=total;
    get('nav411').onclick=()=>{navState(root.classList.contains('noRail411'));if(single.matches)root.classList.remove('panel411')};
    root.dispose411=()=>{
      dead=true;events.abort();clearTimeout(timer);cancelAnimationFrame(raf);
      observer?.disconnect();thumbs?.disconnect();resize?.disconnect();
      for(const v of views){v.task?.cancel();v.small?.cancel();v.canvas.width=0;v.thumb.width=0}
    };
    function current(i,force=false){
      if(!force&&i===idx)return;
      nav.children[idx]?.removeAttribute('aria-current');
      idx=i;if(edit)state.currentPageNumber=i+1;
      if(document.activeElement!==num)num.value=i+1;
      get('prev411').disabled=i===0;get('next411').disabled=i+1>=views.length;
      const b=nav.children[i];if(!b)return;
      b.setAttribute('aria-current','page');
      if(nav.clientWidth&& (b.offsetTop<nav.scrollTop||b.offsetTop+b.offsetHeight>nav.scrollTop+nav.clientHeight))
        nav.scrollTop=b.offsetTop-(nav.clientHeight-b.offsetHeight)/2;
    }
    function jump(i){
      if(!ready||dead)return;
      i=Math.max(0,Math.min(views.length-1,i));
      if(single.matches)navState(false);
      if(mode==='page'&&i!==idx){current(i,true);rescale('page',0,false,true)}
      area.scrollTop+=views[i].shell.getBoundingClientRect().top-area.getBoundingClientRect().top-14;
      commandedTop=area.scrollTop;current(i,true);draw(views[i]);
    }
    function track(){
      if(commandedTop===area.scrollTop)return;
      commandedTop=null;
      const y=area.getBoundingClientRect().top+area.clientHeight*.42;
      let l=0,r=views.length-1;
      while(l<r){const m=(l+r)>>1;if(views[m].shell.getBoundingClientRect().bottom<y)l=m+1;else r=m}
      current(area.scrollHeight-area.scrollTop<=area.clientHeight+1&&area.scrollTop>1?views.length-1:l);
    }
    function bind(id,fn){get(id).onclick=()=>{if(ready)fn()}}
    bind('prev411',()=>jump(idx-1));bind('next411',()=>jump(idx+1));
    nav.onclick=e=>{const b=e.target.closest('[data-jump]');if(b)jump(+b.dataset.jump)};
    num.onfocus=()=>num.select();
    num.onblur=()=>{if(/^\d+$/.test(num.value)&&+num.value!==idx+1)jump(+num.value-1);num.value=idx+1};
    num.onkeydown=e=>{if(e.key==='Enter')num.blur();if(e.key==='Escape'){num.value=idx+1;num.blur();e.stopPropagation()}};
    const base=v=>v.page.getViewport({scale:1,rotation:(v.page.rotate+angle)%360});
    function dimension(v){
      const view=v.viewport=v.page.getViewport({scale,rotation:(v.page.rotate+angle)%360});
      for(const node of [v.shell,v.canvas]){
        node.style.width=view.width+'px';node.style.height=view.height+'px';
      }
      v.thumb.style.aspectRatio=view.width+'/'+view.height;
    }
    function discard(v){
      v.task?.cancel();v.task=null;v.rendering=v.rendered=false;
      v.shell.classList.remove('pdf-page-rendered','rendered');
      v.canvas.width=v.canvas.height=1;
    }
    async function draw(v){
      if(dead||!v||v.rendered||v.rendering)return;
      const {viewport,canvas}=v;
      // Render to a denser backing store without changing measured CSS or PDF coordinates.
      const d=Math.min(Math.max(1.65,devicePixelRatio||1),2.5,Math.sqrt(5800000/(viewport.width*viewport.height)),8192/Math.max(viewport.width,viewport.height));
      canvas.width=Math.max(1,Math.ceil(viewport.width*d));canvas.height=Math.max(1,Math.ceil(viewport.height*d));
      v.rendering=true;
      let task;
      try{
        task=v.task=v.page.render({viewport,canvasContext:canvas.getContext('2d'),transform:[d,0,0,d,0,0]});
        await task.promise;
        if(dead||v.task!==task)return;
        v.rendered=true;v.shell.classList.add('pdf-page-rendered','rendered');
        if(!v.small)mini(v);
        if(!v.done){
          v.done=true;if(!v.pageIndex)metric410(edit?'pdf.first':'quick.first',started);
          if(++completed===total)metric410(edit?'pdf.full':'quick.full',started);
        }
      }catch(err){
        if(dead||v.task!==task||err.name==='RenderingCancelledException')return;
        const retry=document.createElement('button');retry.textContent='แสดงหน้าไม่ได้ · ลองอีกครั้ง';
        retry.onclick=()=>{v.loading.textContent='กำลังเปิดหน้า…';draw(v)};v.loading.replaceChildren(retry);
      }finally{if(v.task===task){v.rendering=false;v.task=null}}
    }
    async function mini(v){
      if(dead||v.miniDone||v.small||v.rendering&&!v.rendered)return;
      const initial=base(v),viewport=v.page.getViewport({scale:192/initial.width,rotation:initial.rotation});
      const c=document.createElement('canvas');c.width=192;c.height=Math.max(1,Math.min(1500,Math.round(viewport.height)));
      let task;
      try{
        const ctx=c.getContext('2d');
        if(v.rendered)ctx.drawImage(v.canvas,0,0,c.width,c.height);
        else{
          task=v.small=v.page.render({viewport,canvasContext:ctx});await task.promise;
          if(dead||task!==v.small)return;
        }
        v.thumb.replaceWith(c);v.thumb=c;v.miniDone=true;
      }catch(_){}finally{if(task===v.small)v.small=null}
    }
    function fit(){
      const vp=base(views[idx]),w=Math.max(100,area.clientWidth-(area.clientWidth<580?24:56)),h=Math.max(120,area.clientHeight-38);
      return Math.max(.04, Math.min(4, mode==='auto'?Math.min(w,edit?910:990)/views.reduce((a,v)=>Math.max(a,base(v).width),vp.width):mode==='page'?Math.min(w/vp.width,h/vp.height):w/vp.width));
    }
    function displayScale(){
      if(edit)state.currentScale=scale;
      get('zoom-label').textContent=Math.round(scale*100)+'%';
      get('quick-pdf-fit').setAttribute('aria-pressed',String(mode==='width'));
      get('fit411').setAttribute('aria-pressed',String(mode==='page'));
      get('zoom-in').disabled=scale>=4;get('zoom-out').disabled=scale<=.2;
    }
    function rescale(next,step=0,rotate=false,navigating=false){
      if(dead||!ready||root.dataset.busy)return;
      mode=next;
      const here=views[idx].shell.getBoundingClientRect(),box=area.getBoundingClientRect();
      const y=(box.top+area.clientHeight*.4-here.top)/here.height,x=(box.left+area.clientWidth/2-here.left)/here.width;
      if(rotate)angle=(angle+90)%360;
      const s=step?Math.min(4,Math.max(.2,scale+step)):fit();
      const old=scale;scale=s;displayScale();
      if(Math.abs(old-scale)<.00001&&!rotate){if(next==='page'&&!navigating)jump(idx);return}
      const stamps=edit&&state.stampsInitialized?captureStampPlacements():[];
      let widest=0;
      observer?.disconnect();
      for(const v of views){
        discard(v);
        const blank=document.createElement('canvas');blank.width=blank.height=1;blank.className=v.canvas.className;
        v.canvas.replaceWith(blank);v.canvas=blank;
        if(rotate){v.small?.cancel();v.small=null;v.miniDone=false;v.thumb.width=1}
        dimension(v);widest=Math.max(widest,v.viewport.width);
      }
      holder.style.width=widest+'px';
      if(stamps.length){restoreStampPlacements(stamps);if(state.selectedStamp)updateStampPageTarget(state.selectedStamp)}
      const now=views[idx].shell.getBoundingClientRect();
      area.scrollTop+=now.top-box.top+(rotate||mode==='page'||here.top>=box.top-2?-14:y*now.height-area.clientHeight*.4);
      area.scrollLeft+=now.left-box.left+(rotate ? .5 : x)*now.width-area.clientWidth/2;
      commandedTop=area.scrollTop;draw(views[idx]);watch();
    }
    bind('zoom-in',()=>rescale('manual',.15));bind('zoom-out',()=>rescale('manual',-.15));
    bind('fit411',()=>rescale('page'));bind('quick-pdf-fit',()=>rescale('width'));
    if(!edit){
      bind('rotate411',()=>rescale(mode==='manual'?'auto':mode,0,true));
      area.ondblclick=()=>rescale(mode==='width'?'page':'width');
    }
    function watch(){
      thumbs?.disconnect();
      views.forEach(v=>{observer?.observe(v.shell);thumbs?.observe(v.thumb.parentNode)});
    }
    // Give page one priority. Request metadata in small batches without rasterizing all pages.
    let batch=[];
    for(let n=1;n<=total;n++){
      if(!batch.length){
        const amount=n===1?1:Math.min(total-n+1,6);
        batch=await Promise.all(Array.from({length:amount},(_,offset)=>pdf.getPage(n+offset)));
        if(dead)return;
      }
      const page=batch.shift();
      const shell=document.createElement('section'),canvas=document.createElement('canvas'),loading=document.createElement('div'),
      btn=document.createElement('button'),thumb=document.createElement('canvas');
      shell.className=edit?'pdf-page-shell':'sheet411 quick-pdf-page411';
      shell.dataset.pageIndex=n-1;shell.setAttribute('aria-label','หน้า '+n+' จาก '+total);
      canvas.className=edit?'pdf-page-canvas':'quick-pdf-canvas411';canvas.width=canvas.height=1;
      loading.className='waiting411';loading.textContent='กำลังเปิดหน้า '+n+'…';shell.append(canvas,loading);
      host.append(shell);btn.dataset.jump=n-1;btn.append(thumb,'หน้า '+n);nav.append(btn);
      if(edit)get('page410').add(new Option(n,n-1));
      const v={page,pageIndex:n-1,pageNumber:n,shell,canvas,loading,thumb,rendered:false,rendering:false};views.push(v);
      if(n===1){scale=fit();displayScale()}
      dimension(v);
      if(n===1){holder.style.width=v.viewport.width+'px';current(0,true);await draw(v);if(dead)return;Swal.close()}
    }
    holder.style.width=views.reduce((a,v)=>Math.max(a,v.viewport.width),0)+'px';
    ready=true;current(0,true);if(Math.abs(fit()-scale)>.00001)rescale('auto');
    if(window.IntersectionObserver){
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          const v=views[+entry.target.dataset.pageIndex];
          if(entry.isIntersecting)draw(v);
          else if(!dead&&Math.abs(idx-v.pageIndex)>1&&v.rendered)discard(v);
        }
      },{root:area,rootMargin:'650px 0px'});
      thumbs=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)mini(views[+e.target.dataset.jump])},{root:nav,rootMargin:'140px'});
      watch();
    }
    area.addEventListener('scroll',()=>{
      cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
        if(dead)return;track();
        if(!observer)views.slice(Math.max(0,idx-1),idx+3).forEach(draw);
        for(const v of views)if((v.rendered||v.rendering)&&Math.abs(v.pageIndex-idx)>3){
          const r=v.shell.getBoundingClientRect(),a=area.getBoundingClientRect();
          if(r.bottom<a.top-650||r.top>a.bottom+650)discard(v);
        }
      });
    },opts);
    if(views[1])draw(views[1]);
    if(!observer)views.slice(0,3).forEach(draw);
    resize=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{if(mode!=='manual')rescale(mode)},100)});
    resize.observe(area);
    single.addEventListener('change',()=>{navState(!single.matches&&total>1);root.classList.remove('panel411')},opts);
    document.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||root.dataset.busy||document.querySelector('.swal2-container,.handwriting-backdrop,#stamp-tool-menu')||e.target.closest('input,select,textarea,[contenteditable]'))return;
      if(e.key==='Escape'){
        if(root.classList.contains('panel411'))get('panelToggle411')?.click();
        else if(root.classList.contains('preview410'))get('preview410').click();
        else get(edit?'workspace-close':'quick-pdf-close').click();
      }else if(['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){
        e.preventDefault();jump(idx+(['ArrowRight','PageDown'].includes(e.key)?1:-1));
      }
    },opts);
  }

  async function openQuickDocumentViewer(docId){
    if(document.querySelector('.w411'))return;
    const doc=findDoc(docId);
    if(!doc)return Swal.fire('ไม่พบเอกสาร','กรุณารีเฟรชหน้าแล้วลองใหม่','warning');
    const session=state.token,start=performance.now();
    let viewer,pdf;
    function close(){
      viewer?.dispose411?.();viewer?.remove();pdf?.destroy().catch(()=>{});resumeDashboard406_();
    }
    loading('กำลังเปิดเอกสาร…');
    try{
      const [result]=await Promise.all([getDocumentFileQuick_(docId),window.wmkEnsureLibraries(['pdfjs'])]);
      if(!result?.file?.base64)throw Error('ไม่พบข้อมูล PDF');
      const data=result.file.base64;
      pdf=await pdfjsLib.getDocument({...pdfOptions410,data:base64ToUint8Array(data)}).promise;
      if(session!==state.token||document.querySelector('.w411')){await pdf.destroy();return}
      recordExactPageCount_(docId,pdf.numPages);
      viewer=document.createElement('div');viewer.className='quick-pdf-viewer w411';
      viewer.innerHTML=bar411(doc,'เปิดอ่าน')+`<div class="stage411"><nav id="thumbs410" aria-label="ภาพย่อ"></nav>
        <div id="quick-pdf-scroll" tabindex="0" aria-label="พื้นที่อ่านหนังสือ"><div class="holder411"><div id="quick-pdf-pages"></div></div></div></div>`;
      document.body.append(viewer);
      viewer.querySelector('#quick-pdf-close').onclick=close;
      viewer.querySelector('#quick-pdf-download').onclick=()=>downloadBase64(data,buildDocumentDownloadFileName(doc),'application/pdf');
      viewer.querySelector('#print411').onclick=()=>{
        const url=URL.createObjectURL(new Blob([base64ToUint8Array(data)],{type:'application/pdf'}));
        const tab=window.open(url,'_blank');
        if(tab){tab.opener=null;tab.addEventListener('load',()=>{try{tab.print()}catch(_){}},{once:true})}
        else viewer.querySelector('#quick-pdf-download').click();
        setTimeout(()=>URL.revokeObjectURL(url),120000);
      };
      await mountPages411(viewer,pdf,false,start);
      gasCall('recordRecentDocument',session,docId).catch(()=>{});
      window.wmkAttachPinchZoom496?.(viewer.querySelector('#quick-pdf-scroll'), delta => {
        viewer.querySelector(delta > 0 ? '#zoom-in' : '#zoom-out')?.click();
      });
    }catch(error){if(viewer&&!viewer.isConnected)return;close();quickPdfCache.delete(docId);showError(error)}
  }

  window.wmkAttachPinchZoom496 = function(scrollEl, onStepZoom) {
    if (!scrollEl || scrollEl.dataset.pinch496 === '1') return;
    scrollEl.dataset.pinch496 = '1';
    let startDist = 0, lastStepDist = 0;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    scrollEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        startDist = lastStepDist = dist(e.touches);
        scrollEl.classList.add('is-pinching496');
      }
    }, { passive: true });
    scrollEl.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && startDist > 0) {
        e.preventDefault();
        const d = dist(e.touches);
        if (Math.abs(d - lastStepDist) >= 42) {
          onStepZoom(d > lastStepDist ? 1 : -1);
          lastStepDist = d;
        }
      }
    }, { passive: false });
    const end = (e) => {
      if (e.touches.length < 2) {
        startDist = 0;
        scrollEl.classList.remove('is-pinching496');
      }
    };
    scrollEl.addEventListener('touchend', end, { passive: true });
    scrollEl.addEventListener('touchcancel', end, { passive: true });
  };

  window.openNotificationCenterModal497 = async function() {
    const token = state.token;
    loading('กำลังโหลดศูนย์การแจ้งเตือน...');
    try {
      const res = await gasCall('getNotificationCenter', token);
      Swal.close();
      if (state.token !== token) return;
      const allNotifs = res?.notifications || [];
      const sum = res?.summary || {};
      const backdrop = document.createElement('div');
      backdrop.className = 'modal499-backdrop';
      backdrop.innerHTML = `<section class="modal499-card" role="dialog" aria-modal="true" aria-label="ศูนย์การแจ้งเตือนและสรุปงานประจำวัน">
        <div class="modal499-head">
          <h2>ศูนย์การแจ้งเตือน & สรุปงานประจำวัน</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" class="btn btn-muted" id="nc-mark-all-497">อ่านทั้งหมด</button>
            <button type="button" class="btn btn-muted" id="nc-close-497">ปิด</button>
          </div>
        </div>
        <div class="modal499-body">
          <div class="grid499">
            <div class="stat499"><small>หนังสือเข้าใหม่วันนี้</small><strong>${Number(sum.newToday || 0)}</strong></div>
            <div class="stat499"><small>รอพิจารณา</small><strong>${Number(sum.pendingReview || 0)}</strong></div>
            <div class="stat499"><small>รอลงนามของคุณ</small><strong>${Number(sum.pendingSignature || 0)}</strong></div>
            <div class="stat499"><small>ใกล้ครบกำหนด (&gt;3 วัน)</small><strong>${Number(sum.dueSoon || 0)}</strong></div>
            <div class="stat499"><small>งานค้างดำเนินการ</small><strong>${Number(sum.overdueOrPending || 0)}</strong></div>
            <div class="stat499"><small>เสร็จสิ้นวันนี้</small><strong>${Number(sum.completedToday || 0)}</strong></div>
          </div>
          <div class="smart-bar498">
            <select id="nc-cat-497">
              <option value="ALL">ทั้งหมด (${allNotifs.length})</option>
              <option value="UNREAD">ยังไม่อ่าน (${allNotifs.filter(n => !n.read).length})</option>
              <option value="ด่วนที่สุด">ด่วนที่สุด</option>
              <option value="ด่วนมาก">ด่วนมาก</option>
              <option value="ด่วน">ด่วน</option>
              <option value="ใกล้ครบกำหนด">ใกล้ครบกำหนด</option>
              <option value="รอลงนาม">รอลงนาม</option>
              <option value="รออนุมัติ">รออนุมัติ</option>
              <option value="งานค้าง">งานค้าง</option>
            </select>
          </div>
          <div id="nc-list-497"></div>
        </div>
      </section>`;
      document.body.appendChild(backdrop);

      const updateBadge = (count) => {
        const b = document.getElementById('notif-badge-497');
        if (b) { b.textContent = count; b.hidden = count <= 0; }
      };
      updateBadge(allNotifs.filter(n => !n.read).length);

      const renderList = () => {
        const cat = backdrop.querySelector('#nc-cat-497').value;
        const list = allNotifs.filter(n => cat === 'ALL' ? true : cat === 'UNREAD' ? !n.read : n.category === cat);
        const host = backdrop.querySelector('#nc-list-497');
        host.innerHTML = list.length ? list.map(n => `
          <div class="notif-item497 ${n.read ? '' : 'unread'}" data-nid="${escapeHtml(n.id)}" data-doc-id="${escapeHtml(n.docId)}">
            <div>
              <span class="badge499 ${/ด่วน|ครบกำหนด/.test(n.category) ? 'error' : 'warning'}">${escapeHtml(n.category)}</span>
              <strong style="margin-left:6px">${escapeHtml(n.title)}</strong>
              <p style="margin:4px 0 0;color:#3f3f46">${escapeHtml(n.body)}</p>
              <small style="color:#71717a">${n.createdAt ? new Date(n.createdAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : ''}</small>
            </div>
            <span style="font-size:12px;color:${n.read ? '#71717a' : '#e31837'};font-weight:700">${n.read ? 'อ่านแล้ว' : 'ใหม่'}</span>
          </div>`).join('') : '<p style="color:#71717a">ไม่มีการแจ้งเตือนในหมวดนี้</p>';

        host.querySelectorAll('.notif-item497').forEach(el => {
          el.onclick = () => {
            const nid = el.dataset.nid, docId = el.dataset.docId;
            const item = allNotifs.find(x => x.id === nid);
            if (item && !item.read) {
              item.read = true;
              gasCall('markNotificationsRead', token, [nid]).catch(() => {});
              updateBadge(allNotifs.filter(n => !n.read).length);
            }
            backdrop.remove();
            const targetDoc = findDoc(docId);
            if (!targetDoc) return Swal.fire('ไม่พบเอกสาร', 'เอกสารถูกลบหรือคุณไม่มีสิทธิ์เข้าถึง', 'warning');
            const isQueued = state.actionDocs.some(d => d.docId === docId);
            if (isQueued && normalizedRoleKey() !== 'ครู') {
              window.wmkRunModule410('pdf-editor', () => openWorkspace(docId, true)).catch(() => {});
            } else {
              openQuickDocumentViewer(docId);
            }
          };
        });
      };

      backdrop.querySelector('#nc-cat-497').onchange = renderList;
      backdrop.querySelector('#nc-close-497').onclick = () => backdrop.remove();
      backdrop.querySelector('#nc-mark-all-497').onclick = async () => {
        allNotifs.forEach(n => n.read = true);
        updateBadge(0);
        renderList();
        gasCall('markNotificationsRead', token, 'ALL').catch(() => {});
      };
      renderList();
    } catch (err) {
      Swal.close();
      showError(err);
    }
  };

;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.notifications = true;
