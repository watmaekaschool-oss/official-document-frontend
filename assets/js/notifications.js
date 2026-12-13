  async function openTelegramManualModal(inline = false) {
    if (!isClericalUser()) return;
    const eligible = [...new Map([...(state.allDocs || []), ...(state.inboxDocs || []), ...(state.actionDocs || [])].filter(d => d.docId &&
      /แจ้งให้ทราบ\s*\/\s*ดำเนินการ/.test(String(d.status || ''))).map(d => [String(d.docId), d])).values()];
    const overlay = document.createElement('div');
    overlay.className = inline ? 'wmk-v10-inline' : 'modal-backdrop wmk-v10-backdrop';
    overlay.innerHTML = `<section class="wmk-v10-panel">
      <div class="wmk-v10-header"><h2>🔔 จัดการการแจ้งเตือน</h2>${inline ? '' : '<button id="tgmanual-close" class="btn btn-muted" type="button">ปิด</button>'}</div>
      <div class="wmk-v10-toolbar"><div class="wmk-v10-period"><button id="tgmanual-today" class="wmk-v10-period-active" type="button">วันนี้</button><button id="tgmanual-week" type="button">สัปดาห์นี้</button><button id="tgmanual-month" type="button">เดือนนี้</button></div>
      <div class="wmk-v10-actions"><button id="tgmanual-manage" class="wmk-v10-green" type="button">📄 จัดการหน้า</button><button id="tgmanual-send-selected" class="wmk-v10-blue" type="button" disabled>🔔 ส่งแจ้งเตือน (เลือกเอกสารก่อน)</button></div></div>
      <div class="wmk-v10-filter"><input id="tgmanual-search" class="input" placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง"><label class="wmk-v109-field">วันที่ใช้กรองและเรียง<select id="tgmanual-datebasis" class="input"><option value="updated">วันที่อัปเดตล่าสุด</option><option value="created">วันที่บันทึกหนังสือ</option></select></label><label class="wmk-v109-field">ลำดับเอกสาร<select id="tgmanual-sort" class="input"><option value="desc">ใหม่ที่สุด → เก่าที่สุด</option><option value="asc">เก่าที่สุด → ใหม่ที่สุด</option></select></label><span id="tgmanual-count">เลือก 0 ฉบับ</span></div>
      <div id="tgmanual-doc" class="wmk-v10-docs" role="group" aria-label="เลือกเอกสารแจ้งเตือน"></div>
      <div id="tgmanual-manage-area" class="wmk-v10-manage hide"><h3>จัดการหน้าภาพที่จะส่ง</h3><p>เลือกเอกสารด้านบน จากนั้นตรวจสอบภาพตัวอย่างและระบุหน้าที่ต้องการส่งแยกตามเอกสาร (สูงสุด 5 หน้า/ฉบับ)</p><div id="tgmanual-pages-list"></div></div>
      <p id="tgmanual-status" role="status"></p>
    </section>`;
    if (inline) {
      const main=document.querySelector('.app-shell main');
      const tabs=main?.querySelector('.dashboard-tabs-mascot-row');
      main?.appendChild(overlay);
    } else document.body.appendChild(overlay);
    const $ = id => overlay.querySelector('#'+id);
    if(!inline) $('tgmanual-close').onclick = () => overlay.remove();
    const selected = new Set();
    const pageChoice = new Map();
    const pdfCache = new Map();
    const pageCount = new Map();
    let period = 'today';
    let manageOpen = false;
    const escape = value => escapeHtml(String(value == null ? '' : value));
    // V10.9: Parse actual timestamps, Thai Buddhist years and Thai-formatted dates.
    // Do not sort by receiving number or by lexicographic display strings.
    const bangkokKey = value => {
      const d = parseDocumentDate(value);
      return d ? new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(d) : '';
    };
    function parseDocumentDate(value) {
      if(value == null || value === '') return null;
      if(value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
      if(typeof value === 'number') {
        const d=new Date(value < 100000000000 ? value*1000 : value);
        return Number.isFinite(d.getTime()) ? d : null;
      }
      const raw=String(value).trim();
      // 28/10/2569, 28-10-2026, optionally HH:mm:ss, in Bangkok local time.
      const th=raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
      if(th) {
        const day=+th[1],month=+th[2],year=+th[3]-(+th[3]>=2400?543:0),h=+(th[4]||0),m=+(th[5]||0),sec=+(th[6]||0);
        const d=new Date(Date.UTC(year,month-1,day,h-7,m,sec));
        return year>=1900 && month>=1 && month<=12 && day>=1 && day<=31 && Number.isFinite(d.getTime()) ? d : null;
      }
      const isoThai=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(.*)$/);
      if(isoThai && +isoThai[1]>=2400) {
        return parseDocumentDate(`${isoThai[3]}/${isoThai[2]}/${+isoThai[1]-543}${isoThai[4]||''}`);
      }
      const d=new Date(raw);
      return Number.isFinite(d.getTime()) ? d : null;
    }
    const dateValue = d => $('tgmanual-datebasis').value==='created'
      ? (d.createdAt || d.receivedAt || d.receiveDate)
      : (d.updatedAt || d.createdAt || d.receivedAt || d.receiveDate);
    const todayKey = bangkokKey(new Date());
    const nowParts = todayKey.split('-').map(Number);
    const todayUtc = new Date(Date.UTC(nowParts[0],nowParts[1]-1,nowParts[2]));
    const weekday = todayUtc.getUTCDay();
    const monday = new Date(todayUtc.getTime() - (weekday===0?6:weekday-1)*86400000);
    const mondayKey = monday.toISOString().slice(0,10);
    function filteredDocs() {
      const q = $('tgmanual-search').value.trim().toLocaleLowerCase('th');
      const direction=$('tgmanual-sort').value==='asc'?1:-1;
      return eligible.filter(d => {
        const key = bangkokKey(dateValue(d));
        const inPeriod = period === 'today' ? key === todayKey : period === 'week' ? (key >= mondayKey && key <= todayKey) : (key.slice(0,7) === todayKey.slice(0,7));
        return inPeriod && [d.recvNo,d.receiveNo,d.subject,d.fromSender,d.sender].some(v => String(v||'').toLocaleLowerCase('th').includes(q));
      }).sort((a,b) => {
        const at=parseDocumentDate(dateValue(a))?.getTime() ?? -Infinity;
        const bt=parseDocumentDate(dateValue(b))?.getTime() ?? -Infinity;
        if(at!==bt) return direction*(at-bt);
        const num=d=>Number(String(d.recvNo||d.receiveNo||'').match(/^\d+/)?.[0]||0);
        return direction*(num(a)-num(b));
      });
    }
    function refresh() {
      const docs = filteredDocs();
      $('tgmanual-count').textContent = `เลือก ${selected.size} ฉบับ (สูงสุด 10)`; $('tgmanual-send-selected').disabled = selected.size === 0; $('tgmanual-send-selected').textContent = selected.size ? `🔔 ส่งแจ้งเตือน (${selected.size} ฉบับ)` : '🔔 ส่งแจ้งเตือน (เลือกเอกสารก่อน)';
      $('tgmanual-doc').innerHTML = docs.length ? docs.map(d => `<label class="wmk-v10-doc"><input type="checkbox" data-id="${escape(d.docId)}" ${selected.has(String(d.docId))?'checked':''}><span><b>${escape(d.recvNo||d.receiveNo||'-')}</b><small>${escape(d.fromSender||d.sender||'')}</small></span><span class="wmk-v10-subject">${escape(d.subject||'ไม่ระบุเรื่อง')}<small>${escape(d.status||'')}</small></span></label>`).join('') : `<div class="wmk-v10-empty"><b>ไม่มีหนังสือที่เข้าเกณฑ์ในช่วงนี้</b><p>ลองเปลี่ยนช่วงวันที่ หรือค้นหาโดยเลขรับและชื่อเรื่อง</p>${eligible.length && period === 'today' ? '<button type="button" class="btn btn-muted" id="tgmanual-empty-week">ดูสัปดาห์นี้</button>' : ''}</div>`;
      $('tgmanual-empty-week')?.addEventListener('click', () => setPeriod('week'));
      $('tgmanual-doc').querySelectorAll('input[data-id]').forEach(input => input.onchange = () => {
        if (input.checked && selected.size>=10) { input.checked=false; $('tgmanual-status').textContent='เลือกได้สูงสุด 10 ฉบับ'; return; }
        if(input.checked) selected.add(input.dataset.id); else selected.delete(input.dataset.id);
        refresh(); if(manageOpen) renderManage();
      });
    }
    async function getPdf(docId) {
      if(pdfCache.has(docId)) return pdfCache.get(docId);
      const result=await gasCall('getTelegramManualDocumentPdf',state.token,docId);
      if(!result?.file?.base64) throw new Error('ไม่พบ PDF ของเอกสาร');
      const pdf=await pdfjsLib.getDocument({data:base64ToUint8Array(result.file.base64)}).promise;
      pdfCache.set(docId,pdf);pageCount.set(docId,pdf.numPages);
      return pdf;
    }
    function parsePages(raw,max) {
      const nums=[];
      for(const part of String(raw||'').split(',')) {
        const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if(!m) throw new Error('รูปแบบเลขหน้าไม่ถูกต้อง เช่น 1,2,3 หรือ 1-3');
        const from=Number(m[1]),to=m[2]?Number(m[2]):from;
        if(from<1||to<from||to>max) throw new Error(`เลือกหน้าได้ตั้งแต่ 1 ถึง ${max}`);
        for(let n=from;n<=to;n++) if(!nums.includes(n)) nums.push(n);
        if(nums.length>5) throw new Error('เลือกภาพได้สูงสุด 5 หน้าต่อฉบับ');
      }
      return nums;
    }
    async function drawPages(docId,nums,previewTarget) {
      const pdf=await getPdf(docId), images=[];
      if(previewTarget) previewTarget.innerHTML='';
      for(const number of nums) {
        const page=await pdf.getPage(number);
        const view=page.getViewport({scale:1.3});
        const factor=Math.min(1,1600/Math.max(view.width,view.height));
        const scaled=page.getViewport({scale:1.3*factor});
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(scaled.width);canvas.height=Math.ceil(scaled.height);
        await page.render({canvasContext:canvas.getContext('2d'),viewport:scaled}).promise;
        const dataUrl=canvas.toDataURL('image/jpeg',0.78);
        if(dataUrl.length>2500000) throw new Error(`ภาพหน้า ${number} มีขนาดใหญ่เกินไป`);
        images.push({page:number,base64:dataUrl.split(',')[1]});
        if(previewTarget) {
          const tile=document.createElement('div');tile.className='wmk-v10-page-tile';
          const img=document.createElement('img');img.src=dataUrl;img.alt=`ตัวอย่างหน้า ${number}`;
          const label=document.createElement('small');label.textContent=`หน้า ${number}`;
          tile.append(img,label);previewTarget.append(tile);
        }
      }
      return images;
    }
    async function renderManage() {
      const host=$('tgmanual-pages-list');
      host.innerHTML='';
      if(!selected.size) {host.textContent='กรุณาเลือกเอกสารก่อนจัดการหน้า';return;}
      for(const docId of selected) {
        const doc=eligible.find(d=>String(d.docId)===docId);
        const card=document.createElement('section');card.className='wmk-v10-page-card';
        const heading=document.createElement('b');heading.textContent=`${doc?.recvNo||docId} — ${doc?.subject||''}`;
        const hint=document.createElement('p');hint.textContent='กำลังอ่านจำนวนหน้า PDF...';
        const input=document.createElement('input');input.className='input';input.placeholder='เช่น 1 หรือ 1,2,3';input.value=pageChoice.get(docId)||'1';
        const previewButton=document.createElement('button');previewButton.type='button';previewButton.className='btn btn-muted';previewButton.textContent='ดูภาพตัวอย่าง';
        const thumbs=document.createElement('div');thumbs.className='wmk-v10-thumbs';
        card.append(heading,hint,input,previewButton,thumbs);host.append(card);
        input.onchange=()=>{pageChoice.set(docId,input.value.trim());thumbs.innerHTML='';};
        previewButton.onclick=async()=>{
          previewButton.disabled=true;
          try {const pdf=await getPdf(docId);const nums=parsePages(input.value,pdf.numPages);pageChoice.set(docId,input.value.trim());await drawPages(docId,nums,thumbs);hint.textContent=`PDF ทั้งหมด ${pdf.numPages} หน้า · จะส่งภาพ ${nums.join(', ')}`;}
          catch(e){hint.textContent=e.message||String(e);}finally{previewButton.disabled=false;}
        };
        try {const pdf=await getPdf(docId);hint.textContent=`PDF ทั้งหมด ${pdf.numPages} หน้า · เลือกหน้าภาพที่ต้องการส่ง`;}
        catch(e){hint.textContent=`อ่าน PDF ไม่สำเร็จ: ${e.message||e}`;}
      }
    }
    $('tgmanual-send-selected').onclick=async()=>{
      const ids=[...selected];
      if(!ids.length) return;
      const confirmation=await Swal.fire({title:`ส่ง Telegram ${ids.length} ฉบับ?`,text:'ส่งข้อความพร้อมภาพหน้าที่เลือกและไฟล์ PDF ฉบับเต็ม ตรวจสอบข้อมูลก่อนส่ง',icon:'question',showCancelButton:true,confirmButtonText:'ส่งแจ้งเตือน',cancelButtonText:'ยกเลิก'});
      if(!confirmation.isConfirmed) return;
      const button=$('tgmanual-send-selected');button.disabled=true;
      const succeeded=[],failed=[];
      for(let i=0;i<ids.length;i++){
        const id=ids[i],doc=eligible.find(d=>String(d.docId)===id);
        $('tgmanual-status').textContent=`กำลังส่ง ${i+1}/${ids.length} ฉบับ...`;
        try{
          const pdf=await getPdf(id);
          const pages=parsePages(pageChoice.get(id)||'1',pdf.numPages);
          const images=await drawPages(id,pages,null);
          const recipients=Array.isArray(doc.recipients)?doc.recipients:[];
          const names=recipients.map(r=>r.name||r.fullName||r.username||'').filter(Boolean);
          const message=`📢 แจ้งหนังสือราชการ\nเลขรับ: ${doc.recvNo||doc.receiveNo||'-'}\nเรื่อง: ${doc.subject||'-'}\nผู้ดำเนินงาน: ${doc.dispatchType === 'ประชาสัมพันธ์ครู' || doc.dispatchMode === 'ประชาสัมพันธ์ครู' ? 'ประชาสัมพันธ์ครู' : (names.join(', ')||'-')}\nกรุณาตรวจสอบเอกสารด้วยครับ 🙏`;
          const result=await gasCall('sendTelegramManualDocument',state.token,{docId:id,message,images,attachPdf:true});
          if(result?.success===false)throw new Error(result.message||'Telegram ไม่ตอบรับ');
          succeeded.push(doc.recvNo||id);
        }catch(e){failed.push(`${doc?.recvNo||id}: ${e.message||e}`);}
      }
      $('tgmanual-status').textContent=`สำเร็จ ${succeeded.length} ฉบับ / ไม่สำเร็จ ${failed.length} ฉบับ`;
      await Swal.fire({title:failed.length?'ส่งสำเร็จบางส่วน':'ส่งสำเร็จ',text:$('tgmanual-status').textContent+(failed.length?'\n'+failed.join('\n'):''),icon:failed.length?'warning':'success'});
      button.disabled=selected.size===0;
    };
    $('tgmanual-search').oninput=refresh;
    $('tgmanual-datebasis').onchange=()=>{selected.clear();refresh();if(manageOpen)renderManage();};
    $('tgmanual-sort').onchange=refresh;
    function setPeriod(next) {period=next;$('tgmanual-today').classList.toggle('wmk-v10-period-active',next==='today');$('tgmanual-week').classList.toggle('wmk-v10-period-active',next==='week');$('tgmanual-month').classList.toggle('wmk-v10-period-active',next==='month');selected.clear();refresh();if(manageOpen)renderManage();}
    $('tgmanual-today').onclick=()=>setPeriod('today');
    $('tgmanual-week').onclick=()=>setPeriod('week');
    $('tgmanual-month').onclick=()=>setPeriod('month');
    $('tgmanual-manage').onclick=()=>{manageOpen=!manageOpen;$('tgmanual-manage-area').classList.toggle('hide',!manageOpen);if(manageOpen)renderManage();};
    refresh();
  }

  function openLineNotificationModal() {
    if (!isClericalUser()) {
      Swal.fire('ไม่มีสิทธิ์ใช้งาน', 'เมนูสรุปการรับทราบสำหรับ LINE ใช้ได้เฉพาะบัญชีธุรการ', 'warning');
      return;
    }

    const documents = [...new Map(sortDocumentsByReceiveNumberDesc(state.allDocs || []).map((doc) => [doc.docId, doc])).values()]
      .filter((doc) => Number(doc.recipientCount || (doc.recipients || []).length || 0) > 0)
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));
    const today = new Date();
    const todayKey = localDateKey(today);
    const monthKey = todayKey.slice(0, 7);
    const weekMonday = mondayOfWeek(today);
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop line-notification-backdrop';
    overlay.innerHTML = `<div class="modal-panel line-notification-panel line-summary-panel">
      <div class="line-modal-heading">
        <div class="line-modal-title-wrap">${lineLogoMarkup()}<div><h2>สรุปการรับทราบสำหรับส่ง LINE</h2><p>เลือกเอกสารได้หลายวัน ระบบจะแสดงวันที่สร้างสรุปวันนี้เพียงครั้งเดียวและไม่แสดงเวลา</p></div></div>
        <button class="text-2xl close-modal" type="button" aria-label="ปิด">×</button>
      </div>
      <div class="line-modal-grid line-summary-grid">
        <section class="line-picker-section line-summary-picker">
          <div class="download-period-tabs line-summary-period-tabs">
            <button class="download-period-tab active" data-line-mode="day" type="button">รายวัน</button>
            <button class="download-period-tab" data-line-mode="week" type="button">รายสัปดาห์</button>
            <button class="download-period-tab" data-line-mode="month" type="button">รายเดือน</button>
            <button class="download-period-tab" data-line-mode="custom" type="button">เลือกหลายวัน</button>
          </div>
          <div class="download-filter-panel line-summary-filter-panel">
            <div id="line-day-filter" class="download-filter-control"><label>วันที่<input id="line-day-value" class="input" type="date" value="${todayKey}"></label></div>
            <div id="line-week-filter" class="download-filter-control hide"><label>เลือกวันใดก็ได้ในสัปดาห์<input id="line-week-value" class="input" type="date" value="${localDateKey(weekMonday)}"></label><div id="line-week-label" class="download-range-label"></div></div>
            <div id="line-month-filter" class="download-filter-control hide"><label>เดือน<input id="line-month-value" class="input" type="month" value="${monthKey}"></label></div>
            <div id="line-custom-filter" class="download-filter-control download-custom-range hide"><label>ตั้งแต่วันที่<input id="line-start-value" class="input" type="date" value="${localDateKey(addLocalDays(today, -6))}"></label><label>ถึงวันที่<input id="line-end-value" class="input" type="date" value="${todayKey}"></label></div>
            <input id="line-document-search" class="input download-search-input" placeholder="ค้นหาเลขรับ เรื่อง หรือผู้ส่ง">
          </div>
          <div class="download-selection-toolbar line-summary-toolbar"><div><b id="line-result-count">0 เอกสาร</b><span id="line-selected-count">เลือกแล้ว 0 เรื่อง</span></div><div><button id="select-all-line-docs" class="btn btn-muted text-xs" type="button">เลือกทั้งหมดที่แสดง</button><button id="clear-line-docs" class="btn btn-muted text-xs" type="button">ยกเลิกทั้งหมด</button></div></div>
          <div id="line-document-list" class="download-date-list line-summary-document-list"></div>
        </section>
        <section class="line-message-section line-summary-message-section">
          <div class="line-message-heading"><div><h3>ข้อความสรุปสำหรับคัดลอก</h3><p>วันที่ด้านบนคือวันนี้ เอกสารทุกวันจะเรียงต่อกันเป็นเรื่องที่ 1, 2, 3</p></div><span class="line-local-badge">ไม่ใช้โทเคน</span></div>
          <div id="line-summary-date" class="line-summary-today">วันที่ ${formatThaiLineSummaryDate(today)}</div>
          <textarea id="line-message-text" class="input line-message-text line-summary-message-text" placeholder="เลือกเอกสารเพื่อสร้างสรุป" disabled></textarea>
          <div id="line-message-warning" class="line-message-warning">กรุณาเลือกเอกสารอย่างน้อย 1 เรื่อง</div>
          <div class="line-message-actions">
            <button id="reset-line-message" class="btn btn-muted" type="button" disabled>คืนข้อความเดิม</button>
            <button id="copy-line-message" class="btn line-copy-btn" type="button" disabled>${lineLogoMarkup()}<span>คัดลอกข้อความ</span></button>
          </div>
        </section>
      </div>
    </div>`;
    document.body.appendChild(overlay);

    let mode = 'day';
    let visibleDocuments = [];
    let generatedMessage = '';
    const selectedIds = new Set();
    const list = overlay.querySelector('#line-document-list');
    const messageArea = overlay.querySelector('#line-message-text');
    const warning = overlay.querySelector('#line-message-warning');
    const resetButton = overlay.querySelector('#reset-line-message');
    const copyButton = overlay.querySelector('#copy-line-message');
    const close = () => overlay.remove();
    overlay.querySelector('.close-modal').onclick = close;
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });

    const dateRange = () => {
      if (mode === 'day') {
        const day = parseLocalDateInput(overlay.querySelector('#line-day-value').value);
        return day ? { start: day, end: day } : null;
      }
      if (mode === 'week') {
        const selected = parseLocalDateInput(overlay.querySelector('#line-week-value').value);
        if (!selected) return null;
        const start = mondayOfWeek(selected);
        const end = addLocalDays(start, 6);
        overlay.querySelector('#line-week-label').textContent = `${formatThaiDocumentDate(localDateKey(start))} – ${formatThaiDocumentDate(localDateKey(end))}`;
        return { start, end };
      }
      if (mode === 'month') {
        const match = overlay.querySelector('#line-month-value').value.match(/^(\d{4})-(\d{2})$/);
        if (!match) return null;
        return {
          start: new Date(Number(match[1]), Number(match[2]) - 1, 1),
          end: new Date(Number(match[1]), Number(match[2]), 0),
        };
      }
      const start = parseLocalDateInput(overlay.querySelector('#line-start-value').value);
      const end = parseLocalDateInput(overlay.querySelector('#line-end-value').value);
      return start && end && start <= end ? { start, end } : null;
    };

    const selectedDocuments = () => sortLineSummaryDocuments(documents.filter((doc) => selectedIds.has(doc.docId)));

    const refreshMessage = () => {
      const chosen = selectedDocuments();
      generatedMessage = buildLineAcknowledgementSummary(chosen, new Date());
      messageArea.value = generatedMessage;
      messageArea.disabled = !chosen.length;
      resetButton.disabled = !chosen.length;
      copyButton.disabled = !chosen.length;
      overlay.querySelector('#line-selected-count').textContent = `เลือกแล้ว ${chosen.length} เรื่อง`;
      warning.classList.toggle('hide', chosen.length > 0);
    };

    const renderList = () => {
      const range = dateRange();
      const query = String(overlay.querySelector('#line-document-search').value || '').trim().toLowerCase();
      if (!range) {
        visibleDocuments = [];
        list.innerHTML = '<div class="download-empty-state">กรุณาตรวจสอบช่วงวันที่ให้ถูกต้อง</div>';
        overlay.querySelector('#line-result-count').textContent = '0 เอกสาร';
        refreshMessage();
        return;
      }
      const startKey = localDateKey(range.start);
      const endKey = localDateKey(range.end);
      visibleDocuments = documents.filter((doc) => {
        const key = localDateKey(doc.createdAt);
        if (!key || key < startKey || key > endKey) return false;
        return !query || `${doc.recvNo} ${doc.subject} ${doc.fromSender}`.toLowerCase().includes(query);
      });
      overlay.querySelector('#line-result-count').textContent = `${visibleDocuments.length} เอกสาร`;
      if (!visibleDocuments.length) {
        list.innerHTML = '<div class="download-empty-state"><b>ไม่พบเอกสารในช่วงเวลานี้</b><span>ลองเปลี่ยนวันที่หรือเลือกช่วงวันที่อื่น</span></div>';
        refreshMessage();
        return;
      }
      const groups = new Map();
      visibleDocuments.forEach((doc) => {
        const key = localDateKey(doc.createdAt) || 'unknown';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(doc);
      });
      list.innerHTML = [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([dateKey, groupDocs]) => {
        const groupIds = groupDocs.map((doc) => doc.docId);
        const allSelected = groupIds.every((id) => selectedIds.has(id));
        return `<section class="download-date-group" data-date-key="${escapeHtml(dateKey)}">
          <header><div><b>${escapeHtml(formatThaiDocumentDate(dateKey))}</b><span>${groupDocs.length} เอกสาร</span></div><button class="download-select-day" data-line-date-key="${escapeHtml(dateKey)}" type="button">${allSelected ? 'ยกเลิกวันนี้' : 'เลือกทั้งหมดวันนี้'}</button></header>
          <div class="download-day-documents">${groupDocs.sort(compareReceiveNumbersAsc).map((doc) => {
            const stats = lineSummaryRecipientStats(doc);
            return `<label class="download-document-row line-summary-document-row ${selectedIds.has(doc.docId) ? 'is-selected' : ''}"><input type="checkbox" class="line-summary-check" value="${escapeHtml(doc.docId)}" ${selectedIds.has(doc.docId) ? 'checked' : ''}><span class="download-check-visual"></span><span class="download-document-info"><b>${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</b><small>${escapeHtml(doc.fromSender)} • รับทราบ ${stats.acknowledged}/${stats.total}</small></span><span class="line-pending-badge ${stats.pending === 0 ? 'is-complete' : ''}">${stats.pending === 0 ? 'ครบแล้ว' : `ค้าง ${stats.pending}`}</span></label>`;
          }).join('')}</div>
        </section>`;
      }).join('');
      overlay.querySelectorAll('.line-summary-check').forEach((input) => {
        input.onchange = () => {
          if (input.checked) selectedIds.add(input.value); else selectedIds.delete(input.value);
          renderList();
        };
      });
      overlay.querySelectorAll('[data-line-date-key]').forEach((button) => {
        button.onclick = () => {
          const dayDocuments = visibleDocuments.filter((doc) => localDateKey(doc.createdAt) === button.dataset.lineDateKey);
          const shouldSelect = !dayDocuments.every((doc) => selectedIds.has(doc.docId));
          dayDocuments.forEach((doc) => shouldSelect ? selectedIds.add(doc.docId) : selectedIds.delete(doc.docId));
          renderList();
        };
      });
      refreshMessage();
    };

    overlay.querySelectorAll('[data-line-mode]').forEach((button) => {
      button.onclick = () => {
        mode = button.dataset.lineMode;
        overlay.querySelectorAll('[data-line-mode]').forEach((item) => item.classList.toggle('active', item === button));
        ['day', 'week', 'month', 'custom'].forEach((name) => overlay.querySelector(`#line-${name}-filter`).classList.toggle('hide', name !== mode));
        selectedIds.clear();
        renderList();
      };
    });
    ['#line-day-value', '#line-week-value', '#line-month-value', '#line-start-value', '#line-end-value'].forEach((selector) => {
      overlay.querySelector(selector).onchange = () => { selectedIds.clear(); renderList(); };
    });
    overlay.querySelector('#line-document-search').oninput = renderList;
    overlay.querySelector('#select-all-line-docs').onclick = () => { visibleDocuments.forEach((doc) => selectedIds.add(doc.docId)); renderList(); };
    overlay.querySelector('#clear-line-docs').onclick = () => { selectedIds.clear(); renderList(); };
    resetButton.onclick = () => { messageArea.value = generatedMessage; };
    copyButton.onclick = async () => {
      const chosen = selectedDocuments();
      if (!chosen.length) return;
      const copied = await copyTextToClipboard(messageArea.value, 'คัดลอกสรุปการรับทราบสำหรับส่งใน LINE แล้ว');
      if (copied) {
        gasCall('recordLineDailySummaryCopy', state.token, chosen.map((doc) => doc.docId))
          .catch((error) => console.warn('บันทึก Audit Log สรุป LINE ไม่สำเร็จ', error));
      }
    };

    renderList();
  }

  function showAckStatus(docId) {
    const doc = findDoc(docId);
    const html = (doc.recipients || []).map((item) => {
      const ackLabel = item.acknowledgedAt ? 'รับทราบแล้ว' : 'ยังไม่รับทราบ';
      return `<div class="ack-status-person-row"><div><b>${item.acknowledgedAt ? '✅' : '❌'} ${escapeHtml(item.name)}</b><small>ช่องลายเซ็น ${Number(item.signatureSlot || 0) || '-'}</small></div><div><span>${escapeHtml(ackLabel)}</span></div></div>`;
    }).join('') || '<p>ยังไม่มีผู้รับ</p>';
    Swal.fire({ title: 'สถานะการรับทราบ', html: `<div class="text-left max-h-80 overflow-auto">${html}</div>`, confirmButtonText: 'ปิด' });
  }


  function openAttachments(docId) {
    const doc = findDoc(docId);
    if (!doc) return;
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    const attachmentList = (doc.attachments || []).map((item) => `<button class="download-attachment attachment-file-row" data-id="${escapeHtml(item.attachmentId)}"><span class="attachment-file-icon">📎</span><span><b>${escapeHtml(item.filename)}</b><small>โดย ${escapeHtml(item.uploadedBy)} • ${escapeHtml(item.mimeType || 'ไฟล์แนบ')}</small></span><span class="attachment-download-label">เปิด / ดาวน์โหลด</span></button>`).join('') || '<p class="text-slate-500 text-center py-5">ยังไม่มีไฟล์แนบแยก</p>';

    const mergeSection = isClericalUser() ? `
      <section class="merge-pdf-section wmk-simple-merge">
        <h3>รวม PDF เข้ากับเอกสารหลัก</h3>
        <form id="merge-pdf-form" class="space-y-3">
          <label class="wmk-dropzone" id="wmk-pdf-dropzone" for="merge-pdf-files" tabindex="0">
            <span class="wmk-drop-icon">📄</span>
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
      <button id="download-main-document" class="main-document-row"><span class="main-document-icon">📄</span><span><b>เอกสารหลักฉบับปัจจุบัน</b><small>รวมตราประทับและ PDF ที่ถูกรวมเพิ่มเติมล่าสุด</small></span><span class="attachment-download-label">เปิด / ดาวน์โหลด</span></button>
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
          await loadDashboard();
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
        await loadDashboard();
        Swal.fire('สำเร็จ', 'แนบไฟล์เรียบร้อยแล้ว', 'success');
      } catch (error) { showError(error); }
    };
  }


  async function openSystemAdminDocumentEditor(docId) {
    if (!isDocumentMaintenanceAdmin()) {
      Swal.fire('ไม่มีสิทธิ์', 'เมนูนี้ใช้ได้เฉพาะผู้ดูแลระบบสารบรรณ', 'warning');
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
          <div class="admin-editor-kicker">ผู้ดูแลระบบสารบรรณ • โหมดแก้ไขเท่านั้น</div>
          <h2 class="text-xl font-bold">${escapeHtml(doc.recvNo)} — แก้ไขเอกสาร</h2>
          <p class="text-xs text-slate-500 mt-1">การบันทึกจากหน้าต่างนี้จะไม่เปลี่ยนสถานะ ไม่เปลี่ยนคิว และไม่ส่งแจ้งเตือนผู้รับ</p>
        </div>
        <button type="button" class="text-2xl admin-editor-close">×</button>
      </div>

      <form id="admin-document-editor-form" class="space-y-4">
        <div class="admin-editor-grid">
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
        openWorkspace(docId, true);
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
          docId,
          subject,
          fromSender,
        });


        overlay.remove();
        await loadDashboard();
        Swal.fire('สำเร็จ', 'บันทึกการแก้ไขแล้ว โดย workflow และผู้รับเดิมไม่เปลี่ยน', 'success');
      } catch (error) {
        showError(error);
      }
    };
  }


  async function openQuickDocumentViewer(docId) {
    const doc = findDoc(docId);
    if (!doc) {
      Swal.fire('ไม่พบเอกสาร', 'กรุณารีเฟรชหน้าแล้วลองใหม่', 'warning');
      return;
    }

    loading('กำลังเปิดเอกสาร...');
    let quickPdf = null;
    let observer = null;
    let renderGeneration = Date.now();

    try {
      const result = await getDocumentFileQuick_(docId);
      if (!result?.file?.base64) throw new Error('ไม่พบข้อมูล PDF');

      // 3.9.7: ไม่ใช้ <iframe src="blob:..."> อีกต่อไป
      // Chrome บางเครื่อง/นโยบายองค์กรอาจบล็อก PDF blob ใน iframe
      // ใช้ PDF.js render ภายในหน้าเว็บโดยตรงแทน
      const bytes = base64ToUint8Array(result.file.base64);
      quickPdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      recordExactPageCount_(docId, quickPdf.numPages);

      const viewer = document.createElement('div');
      viewer.className = 'quick-pdf-viewer';
      viewer.innerHTML = `
        <div class="quick-pdf-toolbar">
          <div class="quick-pdf-title">
            <b>⚡ ${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</b>
            <small>Quick Viewer • ${quickPdf.numPages} หน้า • โหลดหน้าแรกก่อน แล้วโหลดหน้าถัดไปเมื่อเลื่อน</small>
          </div>
          <div class="quick-pdf-actions">
            <button type="button" class="btn btn-success" id="quick-pdf-download">⬇ ดาวน์โหลด</button>
            <button type="button" class="btn btn-muted" id="quick-pdf-fit">พอดีหน้าจอ</button>
            <button type="button" class="btn btn-danger" id="quick-pdf-close">✕ ปิด</button>
          </div>
        </div>
        <div class="quick-pdf-scroll" id="quick-pdf-scroll">
          <div class="quick-pdf-pages" id="quick-pdf-pages"></div>
        </div>
      `;
      document.body.appendChild(viewer);

      const scroll = viewer.querySelector('#quick-pdf-scroll');
      const pagesHost = viewer.querySelector('#quick-pdf-pages');
      const pageViews = [];
      let quickScale = 1.15;

      const cleanup = () => {
        renderGeneration += 1;
        if (observer) {
          try { observer.disconnect(); } catch (_) {}
          observer = null;
        }
        try { quickPdf?.destroy?.(); } catch (_) {}
        viewer.remove();
      };

      const calcScale = (page) => {
        const natural = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(320, Math.min(1180, scroll.clientWidth - 34));
        const fitScale = availableWidth / natural.width;
        return Math.max(.65, Math.min(1.55, Math.min(quickScale, fitScale)));
      };

      const renderPage = async (view, generation) => {
        if (!view || view.rendered || view.rendering || generation !== renderGeneration) return;
        view.rendering = true;
        try {
          const page = view.page || await quickPdf.getPage(view.pageNumber);
          if (generation !== renderGeneration) return;
          view.page = page;

          const scale = calcScale(page);
          const viewport = page.getViewport({ scale });
          const outputScale = Math.min(window.devicePixelRatio || 1, 1.2);

          view.canvas.width = Math.floor(viewport.width * outputScale);
          view.canvas.height = Math.floor(viewport.height * outputScale);
          view.canvas.style.width = `${Math.floor(viewport.width)}px`;
          view.canvas.style.height = `${Math.floor(viewport.height)}px`;
          view.shell.style.width = `${Math.floor(viewport.width)}px`;
          view.shell.style.minHeight = `${Math.floor(viewport.height)}px`;

          const ctx = view.canvas.getContext('2d', { alpha: false });
          const transform = outputScale !== 1
            ? [outputScale, 0, 0, outputScale, 0, 0]
            : null;

          await page.render({
            canvasContext: ctx,
            viewport,
            transform,
          }).promise;

          if (generation === renderGeneration) {
            view.rendered = true;
            view.shell.classList.add('rendered');
            view.loading.textContent = '';
          }
        } catch (error) {
          if (generation === renderGeneration) {
            view.loading.textContent = 'โหลดหน้านี้ไม่สำเร็จ';
            console.warn('Quick PDF page render failed', view.pageNumber, error);
          }
        } finally {
          view.rendering = false;
        }
      };

      // สร้าง placeholder ทุกหน้าแบบเบา ๆ ก่อน
      for (let pageNumber = 1; pageNumber <= quickPdf.numPages; pageNumber += 1) {
        const shell = document.createElement('section');
        shell.className = 'quick-pdf-page';
        shell.dataset.pageIndex = String(pageNumber - 1);

        const label = document.createElement('div');
        label.className = 'quick-pdf-page-label';
        label.textContent = `หน้า ${pageNumber} / ${quickPdf.numPages}`;

        const canvas = document.createElement('canvas');
        canvas.className = 'quick-pdf-canvas';

        const loadingEl = document.createElement('div');
        loadingEl.className = 'quick-pdf-page-loading';
        loadingEl.textContent = pageNumber === 1 ? 'กำลังเปิดหน้าแรก…' : 'รอโหลดเมื่อเลื่อนมาถึง';

        shell.append(label, canvas, loadingEl);
        pagesHost.appendChild(shell);

        pageViews.push({
          pageNumber,
          shell,
          canvas,
          loading: loadingEl,
          page: null,
          rendered: false,
          rendering: false,
        });
      }

      // หน้าแรก render ก่อนเสมอ
      if (pageViews[0]) {
        pageViews[0].page = await quickPdf.getPage(1);
        await renderPage(pageViews[0], renderGeneration);
      }

      // หน้าใกล้ viewport render อัตโนมัติ
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const idx = Number(entry.target?.dataset?.pageIndex);
            renderPage(pageViews[idx], renderGeneration);
          });
        }, {
          root: scroll,
          rootMargin: '1000px 0px',
          threshold: 0.01,
        });

        pageViews.forEach((view) => observer.observe(view.shell));
      } else {
        // browser เก่ามาก: render ทีละหน้าแบบ background
        (async () => {
          for (let i = 1; i < pageViews.length; i += 1) {
            if (!document.body.contains(viewer)) break;
            await renderPage(pageViews[i], renderGeneration);
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        })();
      }

      // เตรียมหน้า 2 แบบ background เพื่อให้เลื่อนครั้งแรกไม่สะดุด
      if (pageViews[1]) {
        const warm = () => renderPage(pageViews[1], renderGeneration);
        if ('requestIdleCallback' in window) {
          requestIdleCallback(warm, { timeout: 600 });
        } else {
          setTimeout(warm, 60);
        }
      }

      viewer.querySelector('#quick-pdf-close').onclick = cleanup;
      viewer.querySelector('#quick-pdf-download').onclick = () =>
        downloadBase64(result.file.base64, buildDocumentDownloadFileName(doc), 'application/pdf');

      viewer.querySelector('#quick-pdf-fit').onclick = async () => {
        quickScale = quickScale === 1.15 ? 1.55 : 1.15;

        // reset เฉพาะหน้าที่ render แล้ว แล้ว render ใหม่เมื่อจำเป็น
        const visibleTop = scroll.scrollTop;
        renderGeneration += 1;
        const generation = renderGeneration;

        pageViews.forEach((view) => {
          view.rendered = false;
          view.rendering = false;
          view.shell.classList.remove('rendered');
          view.loading.textContent = 'กำลังปรับขนาด…';
        });

        if (pageViews[0]) await renderPage(pageViews[0], generation);
        scroll.scrollTop = visibleTop;

        if (observer) {
          observer.disconnect();
          pageViews.forEach((view) => observer.observe(view.shell));
        }
      };

      Swal.close();
    } catch (error) {
      try { observer?.disconnect?.(); } catch (_) {}
      try { quickPdf?.destroy?.(); } catch (_) {}
      showError(error);
    }
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.notifications = true;
