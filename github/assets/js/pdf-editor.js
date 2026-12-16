  async function openWorkspace(docId, requestedAction) {
    const doc = findDoc(docId);
    loading('กำลังโหลด PDF...');
    try {
      await window.wmkEnsureLibraries(['pdfjs']);
      const session = state.token;
      const result = await gasCall('getDocumentFile', session, docId, true);
      if (state.token !== session) return;
      if (!result?.file?.base64) throw new Error('ไม่พบข้อมูล PDF');
      state.currentDoc = { ...doc, ...result.document };
      state.currentPermissions = result.permissions || {
        role: normalizedRoleKey(),
        currentRole: state.currentDoc.currentRole || '',
        assignedToUserRole: false,
        canStamp: false,
        canDispatch: false,
        readOnly: true,
        reason: 'ไม่พบข้อมูลสิทธิ์จากระบบ',
      };
      state.originalPdfBase64 = result.file.base64;
      state.pdfPageViews = [];
      state.stampsInitialized = false;

      if (requestedAction && !state.currentPermissions.canStamp && !state.currentPermissions.canDispatch) {
        Swal.close();
        await Swal.fire({
          icon: 'warning',
          title: 'เอกสารไม่อยู่ในคิวดำเนินการ',
          html: `<div class="text-left leading-7">
            <div><b>บทบาทของคุณ:</b> ${escapeHtml(state.currentPermissions.role || normalizedRoleKey())}</div>
            <div><b>คิวปัจจุบัน:</b> ${escapeHtml(state.currentPermissions.currentRole || state.currentDoc.currentRole || '-')}</div>
            <div class="mt-2">${escapeHtml(state.currentPermissions.reason || 'เปิดเอกสารได้ในโหมดอ่านอย่างเดียว')}</div>
          </div>`,
          confirmButtonText: 'เปิดอ่านเอกสาร',
        });
      }

      renderWorkspace();
      await loadPdf(state.originalPdfBase64);

      if (state.currentPermissions.canStamp && document.querySelector('.draggable-stamp')) {
        await window.wmkEnsureLibraries(['interact']);
        initializeStamps();
        state.stampsInitialized = true;
        document.querySelectorAll('.draggable-stamp').forEach((stamp) => updateStampPageTarget(stamp));
      }

      if (state.currentPermissions.canDispatch) {
        await loadDispatchUsers();
      }
      Swal.close();
    } catch (error) { showError(error); }
  }

  function renderWorkspace() {
    const doc = state.currentDoc;
    const permissions = state.currentPermissions || {};
    const role = permissions.actingRole || permissions.role || normalizedRoleKey();
    const canStamp = permissions.canStamp === true;
    const showDispatch = permissions.canDispatch === true;
    const adminEditOnly = permissions.adminEditOnly === true;
    const workspaceHeading = canStamp ? 'เกษียณหนังสือและประทับตรา' : (showDispatch ? 'จ่ายหนังสือให้ผู้รับ' : 'ตรวจสอบเอกสาร');
    const accessLabel = adminEditOnly
      ? (canStamp ? 'โหมดผู้ดูแล • แก้ตราโดยไม่ส่งต่อ' : 'โหมดผู้ดูแล • แก้ไข/ตรวจสอบ')
      : (canStamp
        ? 'โหมดประทับตรา'
        : showDispatch
          ? 'โหมดจ่ายเรื่อง'
          : 'โหมดอ่านอย่างเดียว');
    const workspace = document.createElement('div');
    workspace.id = 'workspace-view';
    workspace.className = 'workspace';
    workspace.innerHTML = `
      <div class="workspace-toolbar">
        <div class="flex items-center gap-3"><button id="workspace-close" class="btn btn-muted">← กลับ</button><div><div class="workspace-heading"><span class="workspace-heading-label">${workspaceHeading}</span><div class="font-bold">${escapeHtml(doc.recvNo)} — ${escapeHtml(doc.subject)}</div><div class="text-xs">${escapeHtml(doc.status)} • ${escapeHtml(accessLabel)} • ${escapeHtml(state.user?.name || "")}</div></div></div></div>
        <div class="workspace-toolbar-actions" aria-label="เครื่องมือจัดการเอกสาร">
          <div class="workspace-zoom-group"><button id="zoom-out" class="btn btn-muted">−</button><span id="zoom-label" class="text-sm min-w-14 text-center">${Math.round(state.currentScale * 100)}%</span><button id="zoom-in" class="btn btn-muted">＋</button></div>
          ${canStamp ? `${role === 'ผู้อำนวยการ' ? '<button id="ipad-handwriting" class="btn btn-ipad" type="button">✍ ใช้งานผ่าน iPad</button>' : ''}<button id="save-stamp" class="btn ${adminEditOnly ? 'btn-admin-edit' : 'btn-primary'}">${adminEditOnly ? '💾 บันทึกการแก้ไข' : 'บันทึกและส่งต่อ'}</button>` : ''}
          ${!canStamp && !showDispatch ? `<span class="workspace-readonly-note">อ่านอย่างเดียว • คิวปัจจุบัน: ${escapeHtml(permissions.currentRole || doc.currentRole || '-')}</span>` : ''}
          <button id="download-current" class="btn btn-success">ดาวน์โหลด PDF</button>
        </div>
      </div>
      <div id="pdf-scroll-area" class="pdf-scroll-area">
        ${showDispatch ? dispatchMarkup() : ''}
        <div class="pdf-stage-wrap">
          <div id="pdf-container" class="pdf-container">
            <div id="pdf-pages" class="pdf-pages" aria-label="เอกสาร PDF ทุกหน้า"></div>
            ${canStamp ? stampMarkup(role, doc.recvNo) : ''}
          </div>
        </div>
      </div>`;
    document.body.appendChild(workspace);
    document.getElementById('workspace-close').onclick = closeWorkspace;
    document.getElementById('download-current').onclick = () => downloadBase64(state.originalPdfBase64, buildDocumentDownloadFileName(doc), 'application/pdf');
    document.getElementById('zoom-in').onclick = async () => {
      state.currentScale = Math.min(2.2, state.currentScale + .15);
      await renderAllPdfPages();
    };
    document.getElementById('zoom-out').onclick = async () => {
      state.currentScale = Math.max(.7, state.currentScale - .15);
      await renderAllPdfPages();
    };
    const ipadButton = document.getElementById('ipad-handwriting');
    if (ipadButton) ipadButton.onclick = () => openHandwritingPad();
    const saveButton = document.getElementById('save-stamp');
    if (saveButton) saveButton.onclick = saveAndStamp;
    if (showDispatch) initializeDispatch();
  }

  function stampMarkup(role, recvNo) {
    const signature = state.user.signatureDataUrl || '';
    if (role === 'รองผู้อำนวยการ') {
      const isActing = state.currentDoc?.operationMode === 'รักษาการ';
      if (isActing) {
        return stampWrapper('stamp-deputy-acting', 250, `
          <div class="acting-stamp-card">
            <div class="acting-stamp-grid acting-stamp-check-grid">
              <label class="acting-stamp-option"><input type="checkbox" data-meta="ทราบ"><span>ทราบ</span></label>
              <label class="acting-stamp-option"><input type="checkbox" data-meta="พิจารณา"><span>พิจารณา</span></label>
              <label class="acting-stamp-option"><input type="checkbox" data-meta="เห็นควรมอบ"><span>เห็นควรมอบ</span></label>
              <label class="acting-stamp-option"><input type="checkbox" data-meta="ยุติเรื่อง"><span>ยุติเรื่อง</span></label>
            </div>

            <div class="acting-stamp-grid acting-stamp-department-grid">
              <label class="acting-stamp-option"><input type="radio" name="deputy-acting-dept" value="วิชาการ"><span>วิชาการ</span></label>
              <label class="acting-stamp-option"><input type="radio" name="deputy-acting-dept" value="บุคคล"><span>บุคคล</span></label>
              <label class="acting-stamp-option"><input type="radio" name="deputy-acting-dept" value="งบประมาณ"><span>งบประมาณ</span></label>
              <label class="acting-stamp-option"><input type="radio" name="deputy-acting-dept" value="ทั่วไป"><span>ทั่วไป</span></label>
            </div>

            <textarea class="stamp-textarea acting-stamp-comment" rows="4" placeholder="บันทึกความคิดเห็น / ข้อสั่งการ"></textarea>

            <div class="acting-stamp-signature">
              ${signature ? `<img class="acting-stamp-signature-image" src="${signature}" alt="ลายเซ็น">` : '<div class="acting-stamp-signature-space"></div>'}
              <div class="acting-stamp-user-name">(${escapeHtml(state.user.name)})</div>
              <div class="acting-stamp-position">รองผู้อำนวยการโรงเรียนวัดแม่กะ</div>
              <div class="acting-stamp-position acting-stamp-position-acting">รักษาการแทนผู้อำนวยการโรงเรียนวัดแม่กะ</div>
            </div>
          </div>`);
      }
      return stampWrapper('stamp-deputy', 235, `
        <div style="width:235px;padding:5px;color:#1254c0;font-size:11px;line-height:1.45">
          <div style="font-weight:700;font-size:12px;margin-bottom:4px">เรียน ผู้อำนวยการโรงเรียนวัดแม่กะ</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px"><span>เพื่อโปรด</span><label><input type="checkbox" data-meta="ทราบ"> ทราบ</label><label><input type="checkbox" data-meta="พิจารณา"> พิจารณา</label></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:4px"><label><input type="checkbox" data-meta="เห็นควรมอบ"> เห็นควรมอบ</label><label><input type="checkbox" data-meta="ยุติเรื่อง"> ยุติเรื่อง</label></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:0 8px 4px"><label><input type="radio" name="deputy-dept" value="วิชาการ"> วิชาการ</label><label><input type="radio" name="deputy-dept" value="บุคคล"> บุคคล</label><label><input type="radio" name="deputy-dept" value="งบประมาณ"> งบประมาณ</label><label><input type="radio" name="deputy-dept" value="ทั่วไป"> ทั่วไป</label></div>
          <textarea class="stamp-textarea" rows="3" placeholder="บันทึกความเห็นเพิ่มเติม"></textarea>
          <div style="text-align:center;margin-top:5px">${signature ? `<img src="${signature}" style="height:32px;max-width:145px;object-fit:contain;margin:auto">` : ''}<div>(${escapeHtml(state.user.name)})</div><div style="font-size:9px">รองผู้อำนวยการโรงเรียนวัดแม่กะ</div></div>
        </div>`);
    }
    if (role === 'ผู้อำนวยการ') {
      return stampWrapper('stamp-director', 220, `
        <div style="width:220px;padding:5px;color:#1254c0;font-size:11px;line-height:1.45">
          <div style="display:flex;justify-content:space-around;font-weight:700"><label><input type="checkbox" data-meta="ทราบ"> ทราบ</label><label><input type="checkbox" data-meta="ยุติเรื่อง"> ยุติเรื่อง</label></div>
          <div style="text-align:center;font-weight:700;margin:5px 0"><label><input type="checkbox" data-meta="ดำเนินการตามเสนอ"> ดำเนินการตามเสนอ</label></div>
          <div class="stamp-order-title">ข้อสั่งการ <button type="button" class="stamp-ui-only stamp-handwriting-open" data-open-handwriting title="เขียนผ่าน iPad">✍ เขียน</button></div>
          <div class="stamp-order-area" data-handwriting-area>
            <textarea class="stamp-textarea stamp-order-textarea" rows="4" placeholder="พิมพ์ข้อสั่งการ หรือกด ใช้งานผ่าน iPad"></textarea>
            <img class="stamp-handwriting-image hide" alt="ข้อสั่งการลายมือสีน้ำเงิน">
            <button type="button" class="stamp-ui-only stamp-handwriting-edit hide" data-open-handwriting>แตะเพื่อแก้ไขลายมือ</button>
          </div>
          <div style="text-align:center;margin-top:5px">${signature ? `<img src="${signature}" style="height:34px;max-width:145px;object-fit:contain;margin:auto">` : ''}<div>(${escapeHtml(state.user.name)})</div><div style="font-size:9px">ผู้อำนวยการโรงเรียนวัดแม่กะ</div></div>
        </div>`);
    }
    return stampWrapper('stamp-clerk-1', 180, `
      <div style="width:180px;padding:5px;color:#1254c0;font-size:12px;line-height:1.55"><div style="text-align:center;font-weight:700;font-size:14px">โรงเรียนวัดแม่กะ</div><div>เลขรับที่: <b>${escapeHtml(recvNo)}</b></div><div>วันที่: <b>${new Date().toLocaleDateString('th-TH')}</b></div></div>`) +
      stampWrapper('stamp-clerk-2', 245, `
      <div class="clerk-forward-stamp">
        <div>เรียน <b>ผู้อำนวยการโรงเรียนวัดแม่กะ</b></div>
        <textarea class="stamp-textarea" rows="4" placeholder="บันทึกเสนอ"></textarea>
        <div class="clerk-forward-signature-block">
          ${signature
            ? `<img class="clerk-forward-signature-image" src="${signature}" alt="ลายเซ็น ${escapeHtml(state.user.name)}">`
            : '<div class="clerk-forward-signature-space" aria-hidden="true"></div>'}
          <div class="clerk-forward-name">(${escapeHtml(state.user.name)})</div>
        </div>
      </div>`);
  }

  function stampWrapper(id, width, content) {
    const top = id.includes('2') ? 170 : id.includes('deputy') ? 250 : id.includes('director') ? 360 : 35;
    return `<div id="${id}" class="draggable-stamp stamp-mode-move" style="left:35px;top:${top}px;width:${width}px" data-base-width="${width}" data-scale="1" data-interaction-mode="move"><div class="stamp-content">${content}</div><span class="stamp-scale-label">100%</span><span class="stamp-mode-label">โหมด: ย้าย</span><span class="stamp-resize-handle" title="ลากเพื่อย่อ/ขยาย"></span></div>`;
  }

  function initializeStamps() {
    const stamps = document.querySelectorAll('.draggable-stamp');
    if (!stamps.length) return;

    stamps.forEach((stamp) => {
      const content = stamp.querySelector('.stamp-content');
      stamp.dataset.interactionMode = stamp.dataset.interactionMode || 'move';
      refreshStampBounds(stamp);
      setStampScale(stamp, Number(stamp.dataset.scale || 1));

      const images = [...content.querySelectorAll('img')];
      images.forEach((image) => {
        const update = () => {
          refreshStampBounds(stamp);
          setStampScale(stamp, Number(stamp.dataset.scale || 1));
          snapStampIntoPage(stamp, false);
        };
        if (image.complete) {
          if (image.decode) image.decode().catch(() => {}).finally(update);
          else update();
        } else {
          image.addEventListener('load', update, { once: true });
          image.addEventListener('error', update, { once: true });
        }
      });

      if (window.ResizeObserver) {
        const observer = new ResizeObserver(() => {
          refreshStampBounds(stamp);
          setStampScale(stamp, Number(stamp.dataset.scale || 1));
        });
        observer.observe(content);
        stamp._stampResizeObserver = observer;
      }

      let tapStart = null;
      stamp.addEventListener('pointerdown', (event) => {
        selectStamp(stamp);
        if (event.target.closest('input, textarea, label, .stamp-resize-handle')) return;
        tapStart = { x: event.clientX, y: event.clientY };
      });
      stamp.addEventListener('pointerup', (event) => {
        if (!tapStart || event.target.closest('input, textarea, label, .stamp-resize-handle')) {
          tapStart = null;
          return;
        }
        const distance = Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y);
        tapStart = null;
        if (distance < 9) openStampToolMenu(stamp);
      });
      stamp.addEventListener('pointercancel', () => { tapStart = null; });
      initResizeHandle(stamp);
    });

    document.querySelectorAll('[data-open-handwriting]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        openHandwritingPad();
      });
    });

    try { interact('.draggable-stamp').unset(); } catch (_) {}
    interact('.draggable-stamp').draggable({
      ignoreFrom: '.stamp-resize-handle, input, textarea, label',
      listeners: {
        move(event) {
          const target = event.target;
          selectStamp(target);
          const mode = target.dataset.interactionMode || 'move';
          if (mode === 'resize') {
            const currentScale = Number(target.dataset.scale || 1);
            const baseWidth = Number(target.dataset.baseWidth || 200);
            const viewerFactor = getStampViewerFactor();
            const delta = (event.dx + event.dy) / 2;
            const nextScale = Math.min(2, Math.max(.5, currentScale + delta / (baseWidth * viewerFactor)));
            setStampScale(target, nextScale);
            updateStampPageTarget(target);
            return;
          }
          const x = (parseFloat(target.dataset.x) || 0) + event.dx;
          const y = (parseFloat(target.dataset.y) || 0) + event.dy;
          target.dataset.x = x;
          target.dataset.y = y;
          applyStampTransform(target);
          updateStampPageTarget(target);
        },
        end(event) {
          snapStampIntoPage(event.target, true);
          updateStampPageTarget(event.target);
        }
      },
      modifiers: [interact.modifiers.restrictRect({ restriction: '#pdf-container', endOnly: true })]
    });

    if (stamps[0]) {
      selectStamp(stamps[0]);
      snapStampIntoPage(stamps[0], false);
    }
    const container = document.getElementById('pdf-container');
    if (container) {
      container.addEventListener('pointerdown', (event) => {
        if (!event.target.closest('.draggable-stamp')) selectStamp(null);
      });
    }
  }

  function getPdfPageElements() {
    return [...document.querySelectorAll('.pdf-page-shell')];
  }

  function findClosestPageForStamp(stamp) {
    const pages = getPdfPageElements();
    if (!pages.length || !stamp) return null;
    const stampRect = stamp.getBoundingClientRect();
    const centerX = stampRect.left + stampRect.width / 2;
    const centerY = stampRect.top + stampRect.height / 2;
    let closest = pages[0];
    let closestDistance = Number.POSITIVE_INFINITY;

    pages.forEach((page) => {
      const rect = page.getBoundingClientRect();
      if (centerX >= rect.left && centerX <= rect.right && centerY >= rect.top && centerY <= rect.bottom) {
        closest = page;
        closestDistance = -1;
        return;
      }
      if (closestDistance === -1) return;
      const dx = centerX < rect.left ? rect.left - centerX : centerX > rect.right ? centerX - rect.right : 0;
      const dy = centerY < rect.top ? rect.top - centerY : centerY > rect.bottom ? centerY - rect.bottom : 0;
      const distance = Math.hypot(dx, dy);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = page;
      }
    });
    return closest;
  }

  function updateStampPageTarget(stamp) {
    if (!stamp) return null;
    const page = findClosestPageForStamp(stamp);
    const selected = state.selectedStamp === stamp;
    getPdfPageElements().forEach((item) => item.classList.toggle('stamp-target-page', selected && item === page));
    if (page) {
      stamp.dataset.pageIndex = page.dataset.pageIndex || '0';
      const label = stamp.querySelector('.stamp-mode-label');
      if (label) {
        const mode = (stamp.dataset.interactionMode || 'move') === 'resize' ? 'ย่อ/ขยาย' : 'ย้าย';
        label.textContent = `โหมด: ${mode} • หน้า ${Number(stamp.dataset.pageIndex) + 1}`;
      }
    }
    return page;
  }

  function snapStampIntoPage(stamp, animate) {
    const page = findClosestPageForStamp(stamp);
    const container = document.getElementById('pdf-container');
    if (!page || !container || !stamp) return;
    const pageRect = page.getBoundingClientRect();
    const stampRect = stamp.getBoundingClientRect();

    const maxLeft = Math.max(pageRect.left, pageRect.right - stampRect.width);
    const maxTop = Math.max(pageRect.top, pageRect.bottom - stampRect.height);
    const desiredLeft = Math.min(Math.max(stampRect.left, pageRect.left), maxLeft);
    const desiredTop = Math.min(Math.max(stampRect.top, pageRect.top), maxTop);
    const dx = desiredLeft - stampRect.left;
    const dy = desiredTop - stampRect.top;

    if (animate) stamp.classList.add('stamp-snapping');
    stamp.dataset.x = (parseFloat(stamp.dataset.x) || 0) + dx;
    stamp.dataset.y = (parseFloat(stamp.dataset.y) || 0) + dy;
    applyStampTransform(stamp);
    stamp.dataset.pageIndex = page.dataset.pageIndex || '0';
    if (animate) window.setTimeout(() => stamp.classList.remove('stamp-snapping'), 180);
  }

  function captureStampPlacements() {
    const pages = getPdfPageElements();
    if (!pages.length) return [];
    return [...document.querySelectorAll('.draggable-stamp')].map((stamp) => {
      const page = findClosestPageForStamp(stamp);
      if (!page) return null;
      const pageRect = page.getBoundingClientRect();
      const stampRect = stamp.getBoundingClientRect();
      return {
        id: stamp.id,
        pageIndex: Number(page.dataset.pageIndex || 0),
        xRatio: pageRect.width ? (stampRect.left - pageRect.left) / pageRect.width : 0,
        yRatio: pageRect.height ? (stampRect.top - pageRect.top) / pageRect.height : 0,
      };
    }).filter(Boolean);
  }

  function restoreStampPlacements(placements) {
    if (!placements?.length) return;
    const container = document.getElementById('pdf-container');
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    placements.forEach((placement) => {
      const stamp = document.getElementById(placement.id);
      const page = document.querySelector(`.pdf-page-shell[data-page-index="${placement.pageIndex}"]`);
      if (!stamp || !page) return;
      const pageRect = page.getBoundingClientRect();
      stamp.style.left = `${pageRect.left - containerRect.left + placement.xRatio * pageRect.width}px`;
      stamp.style.top = `${pageRect.top - containerRect.top + placement.yRatio * pageRect.height}px`;
      stamp.dataset.x = '0';
      stamp.dataset.y = '0';
      applyStampTransform(stamp);
      snapStampIntoPage(stamp, false);
    });
  }

  function selectStamp(stamp) {
    document.querySelectorAll('.draggable-stamp').forEach((item) => item.classList.toggle('selected', item === stamp));
    state.selectedStamp = stamp;
    if (stamp) updateStampPageTarget(stamp);
    else getPdfPageElements().forEach((item) => item.classList.remove('stamp-target-page'));
  }

  function setStampInteractionMode(stamp, mode) {
    const normalizedMode = mode === 'resize' ? 'resize' : 'move';
    stamp.dataset.interactionMode = normalizedMode;
    stamp.classList.toggle('stamp-mode-move', normalizedMode === 'move');
    stamp.classList.toggle('stamp-mode-resize', normalizedMode === 'resize');
    const label = stamp.querySelector('.stamp-mode-label');
    if (label) label.textContent = normalizedMode === 'resize' ? 'โหมด: ย่อ/ขยาย' : 'โหมด: ย้าย';
    state.stampInteractionMode = normalizedMode;
    selectStamp(stamp);
  }

  function openStampToolMenu(stamp) {
    selectStamp(stamp);
    const oldMenu = document.getElementById('stamp-tool-menu');
    if (oldMenu) oldMenu.remove();
    const overlay = document.createElement('div');
    overlay.id = 'stamp-tool-menu';
    overlay.className = 'stamp-tool-backdrop';
    overlay.innerHTML = `
      <div class="stamp-tool-sheet" role="dialog" aria-modal="true" aria-label="เครื่องมือตราประทับ">
        <div class="stamp-tool-title">เลือกวิธีปรับตราประทับ</div>
        <div class="stamp-tool-help">หลังเลือกแล้ว ให้แตะค้างและลากบนตราประทับ</div>
        <button type="button" class="stamp-tool-option" data-mode="move">
          <span class="stamp-tool-number">1</span>
          <span><b>ย้าย</b><small>ลากตราไปยังตำแหน่งที่ต้องการ</small></span>
        </button>
        <button type="button" class="stamp-tool-option" data-mode="resize">
          <span class="stamp-tool-number">2</span>
          <span><b>ย่อ / ขยาย</b><small>ลากไปทางขวาเพื่อขยาย ลากซ้ายเพื่อย่อ</small></span>
        </button>
        <div class="stamp-quick-resize">
          <button type="button" data-scale-step="-0.1">− ย่อ</button>
          <span>${Math.round(Number(stamp.dataset.scale || 1) * 100)}%</span>
          <button type="button" data-scale-step="0.1">＋ ขยาย</button>
        </div>
        <button type="button" class="stamp-tool-cancel">ปิด</button>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('pointerdown', (event) => {
      if (event.target === overlay) close();
    });
    overlay.querySelectorAll('[data-mode]').forEach((button) => {
      button.addEventListener('click', () => {
        setStampInteractionMode(stamp, button.dataset.mode);
        close();
        Swal.fire({
          toast: true,
          position: 'bottom',
          timer: 1800,
          showConfirmButton: false,
          icon: 'info',
          title: button.dataset.mode === 'resize' ? 'โหมดย่อ/ขยาย: ลากบนตราเพื่อปรับขนาด' : 'โหมดย้าย: ลากตราไปยังตำแหน่งใหม่'
        });
      });
    });
    overlay.querySelectorAll('[data-scale-step]').forEach((button) => {
      button.addEventListener('click', () => {
        setStampInteractionMode(stamp, 'resize');
        const step = Number(button.dataset.scaleStep || 0);
        setStampScale(stamp, Math.min(2, Math.max(.5, Number(stamp.dataset.scale || 1) + step)));
        const percent = overlay.querySelector('.stamp-quick-resize span');
        if (percent) percent.textContent = `${Math.round(Number(stamp.dataset.scale || 1) * 100)}%`;
      });
    });
    overlay.querySelector('.stamp-tool-cancel').addEventListener('click', close);
  }


  function getHandwritingElements() {
    const area = document.querySelector('[data-handwriting-area]');
    return {
      area,
      textarea: area?.querySelector('.stamp-order-textarea') || null,
      image: area?.querySelector('.stamp-handwriting-image') || null,
      editButton: area?.querySelector('.stamp-handwriting-edit') || null,
    };
  }

  function setHandwritingMode(enabled, dataUrl) {
    const { textarea, image, editButton } = getHandwritingElements();
    if (!textarea || !image) return;
    if (enabled && dataUrl) {
      image.src = dataUrl;
      image.classList.remove('hide');
      textarea.classList.add('hide');
      editButton?.classList.remove('hide');
      state.handwritingDataUrl = dataUrl;
      return;
    }
    image.classList.add('hide');
    image.removeAttribute('src');
    textarea.classList.remove('hide');
    editButton?.classList.add('hide');
    state.handwritingDataUrl = '';
  }

  function openHandwritingPad() {
    const { textarea, image } = getHandwritingElements();
    if (!textarea || !image) {
      Swal.fire({
        icon: 'info',
        title: 'ยังไม่พบช่องข้อสั่งการ',
        text: 'ปุ่มนี้ใช้ในขั้นตอนที่ผู้อำนวยการเขียนข้อสั่งการ',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    const existing = image.classList.contains('hide') ? '' : (image.getAttribute('src') || state.handwritingDataUrl || '');
    const overlay = document.createElement('div');
    overlay.id = 'ipad-handwriting-pad';
    overlay.className = 'handwriting-backdrop';
    overlay.innerHTML = `
      <section class="handwriting-dialog" role="dialog" aria-modal="true" aria-label="เขียนข้อสั่งการผ่าน iPad">
        <header class="handwriting-toolbar">
          <button type="button" class="handwriting-cancel">← ยกเลิก</button>
          <div class="handwriting-heading">
            <b>เขียนข้อสั่งการผ่าน iPad</b>
            <small>ใช้ Apple Pencil หรือนิ้วเขียน หมึกสีน้ำเงิน</small>
          </div>
          <div class="handwriting-actions">
            <button type="button" class="handwriting-undo">↶ ย้อนกลับ</button>
            <button type="button" class="handwriting-clear">ล้างทั้งหมด</button>
            <button type="button" class="handwriting-done">เสร็จสิ้น</button>
          </div>
        </header>
        <div class="handwriting-paper-wrap">
          <div class="handwriting-paper-label">ข้อสั่งการ</div>
          <canvas class="handwriting-canvas" aria-label="พื้นที่เขียนข้อสั่งการ"></canvas>
          <div class="handwriting-tip">วางฝ่ามือได้ตามปกติ และเขียนในกรอบด้วย Apple Pencil</div>
        </div>
        <footer class="handwriting-footer">
          <button type="button" class="handwriting-keyboard">⌨ กลับไปพิมพ์ข้อความ</button>
          <span>ลายมือจะถูกวางลงในตราประทับและบันทึกลง PDF</span>
        </footer>
      </section>`;
    document.body.appendChild(overlay);

    const canvas = overlay.querySelector('.handwriting-canvas');
    const ctx = canvas.getContext('2d', { alpha: true });
    state.handwritingTarget = { textarea, image };
    state.handwritingHistory = [];
    state.handwritingHasInk = Boolean(existing);

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const snapshot = state.handwritingHasInk ? canvas.toDataURL('image/png') : existing;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1254c0';
      if (snapshot) restoreHandwritingSnapshot(ctx, canvas, snapshot);
    };

    const restoreExisting = () => {
      if (!existing) return;
      restoreHandwritingSnapshot(ctx, canvas, existing);
    };

    requestAnimationFrame(() => {
      resizeCanvas();
      restoreExisting();
    });

    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    let activePointerId = null;

    const pointFromEvent = (event) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    canvas.addEventListener('pointerdown', (event) => {
      if (activePointerId !== null) return;
      event.preventDefault();
      canvas.setPointerCapture?.(event.pointerId);
      activePointerId = event.pointerId;
      drawing = true;
      state.handwritingHistory.push(canvas.toDataURL('image/png'));
      if (state.handwritingHistory.length > 20) state.handwritingHistory.shift();
      const point = pointFromEvent(event);
      lastX = point.x;
      lastY = point.y;
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
    }, { passive: false });

    canvas.addEventListener('pointermove', (event) => {
      if (!drawing || event.pointerId !== activePointerId) return;
      event.preventDefault();
      const point = pointFromEvent(event);
      const pressure = event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : .45;
      ctx.lineWidth = 2.1 + pressure * 3.2;
      ctx.strokeStyle = '#1254c0';
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      lastX = point.x;
      lastY = point.y;
      state.handwritingHasInk = true;
    }, { passive: false });

    const finishStroke = (event) => {
      if (activePointerId !== null && event.pointerId !== activePointerId) return;
      drawing = false;
      activePointerId = null;
      ctx.closePath();
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'pen') finishStroke(event);
    });

    const close = () => {
      state.handwritingTarget = null;
      overlay.remove();
    };

    overlay.querySelector('.handwriting-cancel').addEventListener('click', close);
    overlay.querySelector('.handwriting-clear').addEventListener('click', () => {
      state.handwritingHistory.push(canvas.toDataURL('image/png'));
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      state.handwritingHasInk = false;
    });
    overlay.querySelector('.handwriting-undo').addEventListener('click', () => {
      const previous = state.handwritingHistory.pop();
      if (!previous) return;
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      restoreHandwritingSnapshot(ctx, canvas, previous);
      state.handwritingHasInk = true;
    });
    overlay.querySelector('.handwriting-keyboard').addEventListener('click', () => {
      setHandwritingMode(false, '');
      close();
      textarea.focus();
      Swal.fire({
        toast: true,
        position: 'bottom',
        timer: 1600,
        showConfirmButton: false,
        icon: 'info',
        title: 'กลับสู่โหมดพิมพ์ข้อความแล้ว',
      });
    });
    overlay.querySelector('.handwriting-done').addEventListener('click', () => {
      if (!state.handwritingHasInk) {
        Swal.fire({
          icon: 'warning',
          title: 'ยังไม่ได้เขียนข้อสั่งการ',
          text: 'กรุณาเขียนในกรอบ หรือกดกลับไปพิมพ์ข้อความ',
          confirmButtonText: 'เขียนต่อ',
        });
        return;
      }
      const dataUrl = trimHandwritingCanvas(canvas, '#1254c0');
      setHandwritingMode(true, dataUrl);
      close();
      refreshStampBounds(document.getElementById('stamp-director'));
      setStampScale(document.getElementById('stamp-director'), Number(document.getElementById('stamp-director')?.dataset.scale || 1));
      Swal.fire({
        toast: true,
        position: 'bottom',
        timer: 1800,
        showConfirmButton: false,
        icon: 'success',
        title: 'บันทึกลายมือสีน้ำเงินแล้ว',
      });
    });
  }

  function restoreHandwritingSnapshot(ctx, canvas, dataUrl) {
    if (!dataUrl) return;
    const image = new Image();
    image.onload = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.drawImage(image, 0, 0, canvas.clientWidth, canvas.clientHeight);
    };
    image.src = dataUrl;
  }

  function trimHandwritingCanvas(canvas) {
    const sourceCtx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const pixels = sourceCtx.getImageData(0, 0, width, height);
    const data = pixels.data;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha < 8) continue;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }

    if (maxX < minX || maxY < minY) return canvas.toDataURL('image/png');
    const pad = Math.max(16, Math.round((window.devicePixelRatio || 1) * 10));
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);
    const trimmed = document.createElement('canvas');
    trimmed.width = maxX - minX + 1;
    trimmed.height = maxY - minY + 1;
    trimmed.getContext('2d').drawImage(canvas, minX, minY, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
    return trimmed.toDataURL('image/png');
  }

  function initResizeHandle(stamp) {
    const handle = stamp.querySelector('.stamp-resize-handle');
    handle.addEventListener('pointerdown', (event) => {
      event.preventDefault(); event.stopPropagation(); selectStamp(stamp);
      const startX = event.clientX;
      const startScale = Number(stamp.dataset.scale || 1);
      const onMove = (moveEvent) => {
        const delta = moveEvent.clientX - startX;
        const baseWidth = Number(stamp.dataset.baseWidth || 200);
        const viewerFactor = getStampViewerFactor();
        const scale = Math.min(2, Math.max(.5, startScale + delta / (baseWidth * viewerFactor)));
        setStampScale(stamp, scale);
        updateStampPageTarget(stamp);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function refreshStampBounds(stamp) {
    const content = stamp.querySelector('.stamp-content');
    if (!content) return;
    const baseWidth = Number(stamp.dataset.baseWidth || content.scrollWidth || 200);
    // scrollHeight is measured before CSS transform, so it represents the
    // true content size and prevents the frame from drifting away.
    const baseHeight = Math.max(1, content.scrollHeight, content.offsetHeight);
    stamp.dataset.baseWidth = String(baseWidth);
    stamp.dataset.baseHeight = String(baseHeight);
  }

  function getStampViewerFactor() {
    const reference = Number(state.stampReferenceScale || 1.3);
    return Math.max(.35, Number(state.currentScale || reference) / reference);
  }

  function setStampScale(stamp, scale) {
    const userScale = Math.min(2, Math.max(.5, Number(scale) || 1));
    const viewerFactor = getStampViewerFactor();
    const visualScale = userScale * viewerFactor;
    stamp.dataset.scale = String(userScale);
    const baseWidth = Number(stamp.dataset.baseWidth || 200);
    const baseHeight = Number(stamp.dataset.baseHeight || stamp.querySelector('.stamp-content').scrollHeight || 100);
    stamp.style.width = `${baseWidth * visualScale}px`;
    stamp.style.height = `${baseHeight * visualScale}px`;
    stamp.querySelector('.stamp-content').style.transform = `scale(${visualScale})`;
    stamp.querySelector('.stamp-scale-label').textContent = `${Math.round(userScale * 100)}%`;
    applyStampTransform(stamp);
  }

  function applyStampTransform(stamp) {
    const x = parseFloat(stamp.dataset.x) || 0;
    const y = parseFloat(stamp.dataset.y) || 0;
    stamp.style.transform = `translate(${x}px, ${y}px)`;
  }

  async function loadPdf(base64) {
    await window.wmkEnsureLibraries(['pdfjs']);
    const startedAt = performance.now();
    if (!window.pdfjsLib?.getDocument) throw new Error('โหลด PDF.js ไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ');
    const bytes = base64ToUint8Array(base64);
    state.currentPdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    console.info('[WMK perf] PDF parse (ms)', Math.round(performance.now() - startedAt));
    if (state.currentDoc?.docId) recordExactPageCount_(state.currentDoc.docId, state.currentPdf.numPages);
    state.currentPageNumber = 1;
    await renderAllPdfPages();
    console.info('[WMK perf] PDF viewer initialization (ms)', Math.round(performance.now() - startedAt));
  }

  async function renderPdfPageView_(view, generation) {
    if (!view || view.rendered || view.rendering) return;
    if (generation !== state.pdfRenderGeneration) return;

    view.rendering = true;
    try {
      const ctx = view.canvas.getContext('2d');
      if (!ctx || !view.canvas.width || !view.canvas.height) throw new Error('ไม่สามารถเตรียมพื้นที่แสดง PDF ได้');
      await view.page.render({
        canvasContext: ctx,
        viewport: view.viewport,
      }).promise;
      if (generation === state.pdfRenderGeneration) {
        view.rendered = true;
        view.shell.classList.add('pdf-page-rendered');
      }
    } catch (error) {
      // ถ้าเปลี่ยน zoom/เอกสารระหว่าง render ให้ปล่อยงานเก่าจบโดยไม่รบกวนผู้ใช้
      if (generation === state.pdfRenderGeneration) {
        const loadingNode = view.shell.querySelector('.pdf-page-loading');
        if (loadingNode) loadingNode.textContent = 'แสดงหน้าไม่ได้ กรุณาปิดแล้วเปิดเอกสารอีกครั้ง';
        console.warn('PDF page render failed', view.pageNumber, error);
      }
    } finally {
      view.rendering = false;
    }
  }

  async function renderAllPdfPages() {
    if (!state.currentPdf) return;
    const placements = captureStampPlacements();
    const pagesHost = document.getElementById('pdf-pages');
    const container = document.getElementById('pdf-container');
    if (!pagesHost || !container) return;

    if (state.pdfPageObserver) {
      try { state.pdfPageObserver.disconnect(); } catch (_) {}
      state.pdfPageObserver = null;
    }

    state.pdfRenderGeneration = Number(state.pdfRenderGeneration || 0) + 1;
    const generation = state.pdfRenderGeneration;

    pagesHost.innerHTML = '';
    state.pdfPageViews = [];
    let maxWidth = 0;

    // สร้างโครงทุกหน้าก่อน แต่ยังไม่ render canvas ทุกหน้า
    // ทำให้เอกสารยาว ๆ เปิดหน้าแรกได้เร็วและไม่ล็อก UI
    for (let pageNumber = 1; pageNumber <= state.currentPdf.numPages; pageNumber += 1) {
      const page = await state.currentPdf.getPage(pageNumber);
      if (generation !== state.pdfRenderGeneration) return;

      const viewport = page.getViewport({ scale: state.currentScale });
      const shell = document.createElement('section');
      shell.className = 'pdf-page-shell pdf-page-pending';
      shell.dataset.pageIndex = String(pageNumber - 1);
      shell.style.width = `${viewport.width}px`;
      shell.style.height = `${viewport.height}px`;
      shell.setAttribute('aria-label', `หน้า ${pageNumber} จาก ${state.currentPdf.numPages}`);

      const label = document.createElement('div');
      label.className = 'pdf-page-label';
      label.textContent = `หน้า ${pageNumber} / ${state.currentPdf.numPages}`;

      const canvas = document.createElement('canvas');
      canvas.className = 'pdf-page-canvas';
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      const placeholder = document.createElement('div');
      placeholder.className = 'pdf-page-loading';
      placeholder.textContent = pageNumber === 1 ? 'กำลังเปิดหน้าแรก…' : 'กำลังเตรียมหน้า…';

      shell.append(label, canvas, placeholder);
      pagesHost.appendChild(shell);
      maxWidth = Math.max(maxWidth, viewport.width);

      state.pdfPageViews.push({
        pageIndex: pageNumber - 1,
        pageNumber,
        shell,
        canvas,
        viewport,
        page,
        rendered: false,
        rendering: false,
      });
    }

    container.style.width = `${maxWidth}px`;
    const label = document.getElementById('zoom-label');
    if (label) label.textContent = `${Math.round(state.currentScale * 100)}%`;

    // หน้าแรกต้องพร้อมก่อน แล้วปล่อย UI ให้ผู้ใช้ใช้งานได้
    const first = state.pdfPageViews[0];
    if (first) await renderPdfPageView_(first, generation);

    // หน้าที่เข้ามาใกล้ viewport จะถูก render ก่อน
    if ('IntersectionObserver' in window) {
      const scrollRoot = document.getElementById('pdf-scroll-area');
      state.pdfPageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const pageIndex = Number(entry.target?.dataset?.pageIndex);
          const view = state.pdfPageViews?.[pageIndex];
          if (view) renderPdfPageView_(view, generation);
        });
      }, {
        root: scrollRoot || null,
        rootMargin: '900px 0px',
        threshold: 0.01,
      });

      state.pdfPageViews.forEach((view) => state.pdfPageObserver.observe(view.shell));
    }

    // เตรียมหน้า 2–3 แบบ background เพื่อให้เลื่อนต่อได้ลื่น
    const warmNextPages = async () => {
      for (let i = 1; i < Math.min(3, state.pdfPageViews.length); i += 1) {
        if (generation !== state.pdfRenderGeneration) return;
        await renderPdfPageView_(state.pdfPageViews[i], generation);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    };
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => warmNextPages(), { timeout: 700 });
    } else {
      setTimeout(() => warmNextPages(), 50);
    }

    document.querySelectorAll('.draggable-stamp').forEach((stamp) => {
      refreshStampBounds(stamp);
      setStampScale(stamp, Number(stamp.dataset.scale || 1));
    });

    restoreStampPlacements(placements);
    if (!placements.length) {
      document.querySelectorAll('.draggable-stamp').forEach((stamp) => snapStampIntoPage(stamp, false));
      if (document.getElementById('acknowledgement-box-stamp')) requestAnimationFrame(() => placeAcknowledgementBoxBottomLeft_());
    }
    if (state.selectedStamp) updateStampPageTarget(state.selectedStamp);
  }

  async function captureStampAtNativeResolution(stamp, captureScale) {
    const originalContent = stamp.querySelector('.stamp-content');
    const clone = originalContent.cloneNode(true);
    const baseWidth = Number(stamp.dataset.baseWidth || originalContent.scrollWidth || 200);

    clone.classList.add('stamp-capture-clone');
    clone.style.transform = 'none';
    clone.style.width = `${baseWidth}px`;
    clone.style.height = 'auto';
    clone.style.position = 'fixed';
    clone.style.left = '-12000px';
    clone.style.top = '0';
    clone.style.zIndex = '-1';
    clone.style.pointerEvents = 'none';
    clone.style.color = '#1254c0';
    clone.style.background = 'transparent';

    clone.querySelectorAll('.stamp-ui-only').forEach((element) => element.remove());
    clone.querySelectorAll('.stamp-textarea.hide, .stamp-handwriting-image.hide').forEach((element) => element.remove());

    const originalInputs = [...originalContent.querySelectorAll('input')];
    const cloneInputs = [...clone.querySelectorAll('input')];
    cloneInputs.forEach((input, index) => {
      const source = originalInputs[index];
      if (!source) return;
      input.checked = source.checked;
      input.value = source.value;
    });

    const originalTextareas = [...originalContent.querySelectorAll('textarea')];
    const cloneTextareas = [...clone.querySelectorAll('textarea')];
    cloneTextareas.forEach((textarea, index) => {
      const source = originalTextareas[index];
      textarea.value = source ? source.value : '';
    });

    document.body.appendChild(clone);
    try {
      const cloneImages = [...clone.querySelectorAll('img')];
      await Promise.all(cloneImages.map((image) => {
        if (image.complete) return image.decode ? image.decode().catch(() => {}) : Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        });
      }));

      // Replace textarea controls with static text before capture. This avoids
      // browser-specific textarea rasterization and keeps Thai text aligned.
      const liveTextareas = [...clone.querySelectorAll('textarea')];
      liveTextareas.forEach((textarea) => {
        const computed = getComputedStyle(textarea);
        const div = document.createElement('div');
        div.className = 'temp-text-div';
        div.textContent = textarea.value || '';
        div.style.width = `${textarea.offsetWidth}px`;
        div.style.minHeight = `${textarea.offsetHeight}px`;
        div.style.padding = computed.padding;
        div.style.margin = computed.margin;
        div.style.font = computed.font;
        div.style.fontFamily = computed.fontFamily;
        div.style.fontSize = computed.fontSize;
        div.style.fontWeight = computed.fontWeight;
        div.style.lineHeight = computed.lineHeight;
        div.style.letterSpacing = computed.letterSpacing;
        div.style.whiteSpace = 'pre-wrap';
        div.style.overflowWrap = 'anywhere';
        div.style.color = '#1254c0';
        textarea.replaceWith(div);
      });

      // Reflow once after replacing controls.
      void clone.offsetHeight;
      return await html2canvas(clone, {
        backgroundColor: null,
        scale: captureScale,
        useCORS: true,
        logging: false,
        removeContainer: true,
        imageTimeout: 15000,
        foreignObjectRendering: false,
        scrollX: 0,
        scrollY: 0,
      });
    } finally {
      clone.remove();
    }
  }

  async function saveAndStamp() {
    const adminEditOnly = state.currentPermissions?.adminEditOnly === true;
    loading(adminEditOnly ? 'กำลังบันทึกการแก้ไขตรา...' : 'กำลังประทับตราทุกหน้าที่เลือกและส่งต่อ...');
    try {
      await window.wmkEnsureLibraries(['pdfLib', 'html2canvas']);
      const pdfDoc = await PDFLib.PDFDocument.load(state.originalPdfBase64);
      const pdfPages = pdfDoc.getPages();
      const stamps = [...document.querySelectorAll('.draggable-stamp')];
      if (!stamps.length) throw new Error('ไม่พบตราประทับในเอกสาร');

      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const stampCaptureScale = Math.min(8, Math.max(6, (window.devicePixelRatio || 1) * 3));

      for (const stamp of stamps) {
        snapStampIntoPage(stamp, false);
        const pageShell = findClosestPageForStamp(stamp);
        if (!pageShell) throw new Error('ไม่พบหน้าสำหรับวางตราประทับ');

        const pageIndex = Number(pageShell.dataset.pageIndex || 0);
        const page = pdfPages[pageIndex];
        const canvas = pageShell.querySelector('.pdf-page-canvas');
        if (!page || !canvas) throw new Error(`ไม่สามารถอ่านหน้า ${pageIndex + 1} ได้`);

        const pageRect = canvas.getBoundingClientRect();
        const stampRect = stamp.getBoundingClientRect();
        // Match PDF.js's actual page viewport, including the PDF /Rotate value.
        // Using page width/height ratios here misplaces or inverts stamps on rotated PDFs.
        const pageView = state.pdfPageViews?.[pageIndex];
        const viewport = pageView?.viewport;
        if (!viewport) throw new Error(`ไม่พบข้อมูลมุมหมุนหน้า ${pageIndex + 1}`);

        const localX = Math.min(
          Math.max(0, stampRect.left - pageRect.left),
          Math.max(0, pageRect.width - stampRect.width)
        );
        const localY = Math.min(
          Math.max(0, stampRect.top - pageRect.top),
          Math.max(0, pageRect.height - stampRect.height)
        );

        const capture = await captureStampAtNativeResolution(stamp, stampCaptureScale);
        const image = await pdfDoc.embedPng(capture.toDataURL('image/png'));
        // Translate visual canvas corners back into PDF coordinates. The lower-left
        // corner is the image anchor; the lower-right determines its orientation.
        const x0 = localX * viewport.width / pageRect.width;
        const y0 = localY * viewport.height / pageRect.height;
        const x1 = (localX + stampRect.width) * viewport.width / pageRect.width;
        const y1 = (localY + stampRect.height) * viewport.height / pageRect.height;
        const bottomLeft = viewport.convertToPdfPoint(x0, y1);
        const bottomRight = viewport.convertToPdfPoint(x1, y1);
        const topLeft = viewport.convertToPdfPoint(x0, y0);
        const width = Math.hypot(bottomRight[0] - bottomLeft[0], bottomRight[1] - bottomLeft[1]);
        const height = Math.hypot(topLeft[0] - bottomLeft[0], topLeft[1] - bottomLeft[1]);
        const angle = Math.atan2(bottomRight[1] - bottomLeft[1], bottomRight[0] - bottomLeft[0]);
        page.drawImage(image, {
          x: bottomLeft[0], y: bottomLeft[1], width, height,
          rotate: PDFLib.radians(angle),
        });
        stamp.dataset.pageIndex = String(pageIndex);
      }

      const base64 = await pdfDoc.saveAsBase64();
      const stampMeta = collectStampMeta();
      const result = await gasCall('saveStampedDocument', state.token, {
        docId: state.currentDoc.docId,
        expectedFileId: state.currentDoc.currentFileId,
        base64,
        stampMeta,
      });
      quickPdfCache.delete(state.currentDoc.docId);
      closeWorkspace();
      await loadDashboard(true);
      Swal.fire(
        'สำเร็จ',
        adminEditOnly
          ? 'บันทึกตำแหน่งตราและข้อความฉบับแก้ไขแล้ว โดยสถานะและคิวเดิมไม่เปลี่ยน'
          : 'ประทับตราในหน้าที่เลือกและส่งต่อเรียบร้อยแล้ว เอกสารถูกนำออกจากคิวของคุณแล้ว',
        'success'
      );
    } catch (error) { showError(error); }
  }

  function collectStampMeta() {
    const meta = {
      role: state.user.role,
      actingRole: state.currentPermissions?.actingRole || state.currentPermissions?.role || state.user.role,
      operationMode: state.currentDoc?.operationMode || '',
      options: [],
      department: '',
      text: '',
      handwriting: false,
      scales: [],
      placements: [],
      pageCount: Number(state.currentPdf?.numPages || 0),
    };
    document.querySelectorAll('.draggable-stamp input[type="checkbox"]:checked').forEach((input) => meta.options.push(input.dataset.meta || input.value || 'checked'));
    const department = document.querySelector('.draggable-stamp input[type="radio"]:checked');
    if (department) meta.department = department.value;
    meta.text = [...document.querySelectorAll('.draggable-stamp textarea:not(.hide)')].map((textarea) => textarea.value).filter(Boolean).join('\n');
    meta.handwriting = Boolean(document.querySelector('.stamp-handwriting-image:not(.hide)'));
    meta.scales = [...document.querySelectorAll('.draggable-stamp')].map((stamp) => ({
      id: stamp.id,
      scale: Number(stamp.dataset.scale || 1),
    }));
    meta.placements = [...document.querySelectorAll('.draggable-stamp')].map((stamp) => ({
      id: stamp.id,
      page: Number(stamp.dataset.pageIndex || 0) + 1,
      scale: Number(stamp.dataset.scale || 1),
    }));
    return meta;
  }

  function dispatchMarkup() {
    return `<div id="dispatch-panel" class="dispatch-panel dispatch-panel-top">
      <div class="dispatch-top-head">
        <div>
          <h3 class="text-xl font-bold text-red-800">ดำเนินการขั้นสุดท้าย</h3>
          <div class="dispatch-top-note">เลือกการส่งได้ทันทีจากด้านบนของเอกสาร ไม่ต้องเลื่อนไปท้าย PDF</div>
        </div>
        <button id="dispatch-jump-document" type="button" class="btn btn-muted">↓ ไปที่เอกสาร</button>
      </div>
      <div class="dispatch-section-title">1. เลือกรูปแบบการส่ง</div>
      <div class="dispatch-choice-grid dispatch-choice-grid-top">
        <label class="dispatch-all-choice"><input type="radio" name="dispatch-type" value="ทุกคน"> <span><svg class="wmk-inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M17 11a3.5 3.5 0 1 0-1-6.8M17 14.5a4 4 0 0 1 4 4V20"/></svg> ส่งให้ทุกคน</span></label>
        <label><input type="radio" name="dispatch-type" value="บางคน"> ส่งให้บางคน</label>
        <label><input type="radio" name="dispatch-type" value="เวียนคณะครู"> เวียนคณะครู</label>
        <label><input type="radio" name="dispatch-type" value="ประชาสัมพันธ์ครู"> 📣 ประชาสัมพันธ์ครู</label>
        <label><input type="radio" name="dispatch-type" value="ยุติเรื่อง"> ยุติเรื่อง</label>
      </div>
      <div id="dispatch-priority" class="dispatch-priority-panel hide">
        <div class="dispatch-section-title">2. เลือกประเภทหนังสือ</div>
        <div class="dispatch-priority-options">
          <label class="priority-normal"><input type="radio" name="dispatch-priority" value="ปกติ" checked> ปกติ <small>ปุ่มรับทราบสีเหลือง</small></label>
          <label class="priority-urgent"><input type="radio" name="dispatch-priority" value="ด่วน"> ด่วน <small>ปุ่มรับทราบสีม่วง</small></label>
        </div>
        <div class="dispatch-color-note">เวียนคณะครูใช้ปุ่มสีแดง และถ้าเลือกด่วนร่วมด้วยจะเป็นปุ่มสองสีแดง–ม่วง</div>
      </div>
      <div id="dispatch-users" class="hide border rounded-xl bg-amber-50 p-4">
        <div class="font-bold mb-3">เลือกผู้รับ</div>
        <div id="dispatch-user-grid" class="user-grid"></div>
      </div>
      <div id="ack-box-instruction" class="ack-box-instruction hide">3. กล่อง “ทราบ” จะอยู่บริเวณด้านบนของหน้าแรก • สามารถลากย้าย ย่อ หรือขยายได้ ก่อนกดยืนยันส่งเรื่อง</div>
      <div class="text-right mt-5"><button id="dispatch-submit" class="btn btn-success">ยืนยันตำแหน่งและส่งเรื่อง</button></div>
    </div>`;
  }

  function acknowledgementBoxContent(capacity) {
    const columns = capacity > 4 ? 2 : 1;
    const slots = Array.from({ length: Math.max(1, capacity) }, (_, index) => `
      <div class="ack-sign-slot" data-ack-slot="${index + 1}">
        <span class="ack-slot-number">${index + 1}.</span>
        <span class="ack-signature-target" data-ack-target="${index + 1}"></span>
      </div>`).join('');
    return `<div class="acknowledgement-box-card ack-columns-${columns}" style="--ack-columns:${columns}"><div class="acknowledgement-box-title">ทราบ</div><div class="acknowledgement-slot-grid">${slots}</div></div>`;
  }

  function removeAcknowledgementBox() {
    const box = document.getElementById('acknowledgement-box-stamp');
    if (box?._stampResizeObserver) box._stampResizeObserver.disconnect();
    if (box) box.remove();
    state.stampsInitialized = false;
  }


  function acknowledgementRecipientCapacity_() {
    const type = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
    const deliverableUsers = (state.allUsers || []).filter((user) =>
      !String(user.role || '').includes('ผู้ดูแลระบบสารบรรณ')
    );

    if (type === 'บางคน') {
      return Math.max(1, document.querySelectorAll('.dispatch-user:checked').length);
    }
    if (type === 'ประชาสัมพันธ์ครู') {
      return Math.max(1, deliverableUsers.filter((user) => String(user.role || '').trim() === 'ครู').length);
    }
    if (type === 'ทุกคน' || type === 'เวียนคณะครู') {
      return Math.max(1, deliverableUsers.length);
    }
    return 1;
  }

  function placeAcknowledgementBoxBottomLeft_(attempt = 0) {
    const box = document.getElementById('acknowledgement-box-stamp');
    const container = document.getElementById('pdf-container');
    const firstPage = document.querySelector('.pdf-page-shell[data-page-index="0"]') || document.querySelector('.pdf-page-shell');
    const canvas = firstPage?.querySelector('.pdf-page-canvas');
    if (!box || !container) return;
    if (!firstPage || !canvas || !canvas.width || !canvas.height || canvas.getBoundingClientRect().height < 20) {
      if (attempt < 18) requestAnimationFrame(() => placeAcknowledgementBoxBottomLeft_(attempt + 1));
      return;
    }

    if (attempt === 0) {
      box.style.width = '178px';
      box.dataset.baseWidth = '178';
      box.dataset.scale = '1';
      setStampScale(box, 1);
    }

    requestAnimationFrame(() => {
      const containerRect = container.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      const boxRect = box.getBoundingClientRect();
      const marginX = 12;
      const marginY = 14;
      const minLeft = canvasRect.left - containerRect.left + marginX;
      const maxLeft = canvasRect.right - containerRect.left - boxRect.width - marginX;
      const minTop = canvasRect.top - containerRect.top + marginY;
      const maxTop = canvasRect.bottom - containerRect.top - boxRect.height - marginY;
      const left = Math.max(0, Math.min(minLeft, maxLeft));
      const top = Math.max(minTop, maxTop);
      box.style.left = `${left}px`;
      box.style.top = `${Math.max(0, top)}px`;
      box.dataset.pageIndex = String(Number(firstPage.dataset.pageIndex || 0));
      box.dataset.x = '0';
      box.dataset.y = '0';
      box.style.transform = 'translate(0px, 0px)';
      updateStampPageTarget(box);
    });
  }

  function ensureAcknowledgementBox() {
    const selected = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
    const instruction = document.getElementById('ack-box-instruction');

    if (!selected || selected === 'ยุติเรื่อง') {
      removeAcknowledgementBox();
      instruction?.classList.add('hide');
      return;
    }

    instruction?.classList.remove('hide');
    if (instruction) {
      instruction.textContent =
        '3. กล่อง “ทราบ” จะวางเริ่มต้นที่มุมซ้ายล่างของหน้าแรก ขนาดกะทัดรัดประมาณ 1/10 ของ A4 • สามารถลาก ย่อ หรือขยายได้';
    }

    const capacity = acknowledgementRecipientCapacity_();
    const existing = document.getElementById('acknowledgement-box-stamp');

    // ถ้าจำนวนผู้รับเปลี่ยน ให้สร้าง slot ใหม่ให้ตรงกับจำนวนจริง
    if (existing && Number(existing.dataset.ackCapacity || 0) === capacity) {
      return;
    }
    if (existing) removeAcknowledgementBox();

    const container = document.getElementById('pdf-container');
    if (!container) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = stampWrapper(
      'acknowledgement-box-stamp',
      178,
      acknowledgementBoxContent(capacity)
    );

    const box = wrapper.firstElementChild;
    box.classList.add('acknowledgement-box-stamp', 'acknowledgement-box-compact');
    box.dataset.ackCapacity = String(capacity);
    container.appendChild(box);

    initializeStamps();
    state.stampsInitialized = true;

    // PDF หน้าแรกอาจเพิ่ง render เสร็จ จึงวางหลัง layout 1–2 frame
    requestAnimationFrame(() => {
      requestAnimationFrame(placeAcknowledgementBoxBottomLeft_);
    });
  }


  async function prepareTelegramDispatchImages() {
    await window.wmkEnsureLibraries(['pdfjs']);
    const docId=state.currentDoc?.docId;
    if(!docId || !state.originalPdfBase64) return [];
    const info=await gasCall('getTelegramDispatchStampPage',state.token,docId);
    const pdf=await pdfjsLib.getDocument({data:base64ToUint8Array(state.originalPdfBase64)}).promise;
    const count=Math.min(Math.max(1,Number(info?.page)||1),pdf.numPages,5);
    const images=[];
    for(let i=1;i<=count;i++){
      const page=await pdf.getPage(i);
      const initial=page.getViewport({scale:1});
      const scale=Math.min(1.3,1200/Math.max(initial.width,initial.height));
      const viewport=page.getViewport({scale});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      let base64='';
      for(const quality of [0.75,0.6,0.45,0.3]){
        base64=canvas.toDataURL('image/jpeg',quality).split(',')[1];
        if(base64.length<2400000) break;
      }
      if(base64.length>=2400000) break;
      images.push({page:i,base64});
    }
    return images;
  }

  async function captureAcknowledgementBoxForDispatch() {
    await window.wmkEnsureLibraries(['pdfLib', 'html2canvas']);
    const stamp = document.getElementById('acknowledgement-box-stamp');
    if (!stamp) throw new Error('ไม่พบกล่อง “ทราบ” บนเอกสาร');
    snapStampIntoPage(stamp, false);
    const pageShell = findClosestPageForStamp(stamp);
    if (!pageShell) throw new Error('ไม่พบหน้าสำหรับวางกล่องทราบ');
    const pageIndex = Number(pageShell.dataset.pageIndex || 0);
    const pdfDoc = await PDFLib.PDFDocument.load(state.originalPdfBase64);
    const page = pdfDoc.getPages()[pageIndex];
    const canvas = pageShell.querySelector('.pdf-page-canvas');
    if (!page || !canvas) throw new Error('ไม่สามารถอ่านหน้า PDF ได้');
    const pageRect = canvas.getBoundingClientRect();
    const stampRect = stamp.getBoundingClientRect();
    const scaleX = page.getWidth() / pageRect.width;
    const scaleY = page.getHeight() / pageRect.height;
    const localX = Math.max(0, stampRect.left - pageRect.left);
    const localY = Math.max(0, stampRect.top - pageRect.top);
    const captureScale = Math.min(8, Math.max(6, (window.devicePixelRatio || 1) * 3));
    const capture = await captureStampAtNativeResolution(stamp, captureScale);
    const image = await pdfDoc.embedPng(capture.toDataURL('image/png'));
    page.drawImage(image, {
      x: localX * scaleX,
      y: page.getHeight() - localY * scaleY - stampRect.height * scaleY,
      width: stampRect.width * scaleX,
      height: stampRect.height * scaleY,
    });
    const slots = [...stamp.querySelectorAll('.ack-signature-target')].map((target) => {
      const rect = target.getBoundingClientRect();
      const targetLocalX = localX + (rect.left - stampRect.left);
      const targetLocalY = localY + (rect.top - stampRect.top);
      return {
        slot: Number(target.dataset.ackTarget || 0),
        pageIndex,
        x: targetLocalX * scaleX,
        y: page.getHeight() - targetLocalY * scaleY - rect.height * scaleY,
        width: rect.width * scaleX,
        height: rect.height * scaleY,
      };
    });
    return {
      base64: await pdfDoc.saveAsBase64(),
      acknowledgementBox: {
        pageIndex,
        capacity: slots.length,
        slots,
        box: {
          x: localX * scaleX,
          y: page.getHeight() - localY * scaleY - stampRect.height * scaleY,
          width: stampRect.width * scaleX,
          height: stampRect.height * scaleY,
        },
      },
    };
  }

  async function loadDispatchUsers() {
    state.allUsers = await gasCall('listActiveUsers', state.token);
    const grid = document.getElementById('dispatch-user-grid');
    const deliverableUsers = state.allUsers.filter((user) => !String(user.role || '').includes('ผู้ดูแลระบบสารบรรณ'));
    grid.innerHTML = deliverableUsers.map((user) => `<label class="bg-white border rounded-lg p-3 flex gap-2 ${user.signatureConfigured ? '' : 'dispatch-user-no-signature'}"><input type="checkbox" class="dispatch-user" value="${escapeHtml(user.userId)}"><span><b>${escapeHtml(user.name)}</b><br><small>${escapeHtml(user.role)}${user.department ? ' • ' + escapeHtml(user.department) : ''}</small>${user.signatureConfigured ? '' : '<br><small class="text-red-600">ยังไม่มีลายเซ็น</small>'}</span></label>`).join('');
    document.querySelectorAll('.dispatch-user').forEach((checkbox) => checkbox.onchange = ensureAcknowledgementBox);
    if (document.querySelector('input[name="dispatch-type"]:checked')) {
      removeAcknowledgementBox();
      ensureAcknowledgementBox();
    }
  }

  function initializeDispatch() {
    const refreshDispatchUi = () => {
      const type = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
      document.getElementById('dispatch-users')?.classList.toggle('hide', type !== 'บางคน');
      document.getElementById('dispatch-priority')?.classList.toggle('hide', !type || type === 'ยุติเรื่อง');
      ensureAcknowledgementBox();

      if (type === 'ทุกคน') {
        window.setTimeout(() => {
          const box = document.getElementById('acknowledgement-box-stamp');
          const firstPage = document.querySelector('.pdf-page-shell');
          (box || firstPage)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      }
    };
    document.querySelectorAll('input[name="dispatch-type"]').forEach((radio) => radio.onchange = refreshDispatchUi);
    document.querySelectorAll('.dispatch-user').forEach((checkbox) => checkbox.onchange = () => {
      refreshDispatchUi();
      ensureAcknowledgementBox();
    });

    const jumpDocumentButton = document.getElementById('dispatch-jump-document');
    if (jumpDocumentButton) {
      jumpDocumentButton.onclick = () => {
        const firstPage = document.querySelector('.pdf-page-shell') || document.getElementById('pdf-container');
        firstPage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }

    document.getElementById('dispatch-submit').onclick = async () => {
      const selected = document.querySelector('input[name="dispatch-type"]:checked');
      if (!selected) { Swal.fire('แจ้งเตือน', 'กรุณาเลือกรูปแบบการส่งเรื่อง', 'warning'); return; }
      const userIds = [...document.querySelectorAll('.dispatch-user:checked')].map((input) => input.value);
      if (selected.value === 'บางคน' && !userIds.length) {
        Swal.fire('แจ้งเตือน', 'กรุณาเลือกผู้รับอย่างน้อย 1 คน', 'warning');
        return;
      }
      const priority = document.querySelector('input[name="dispatch-priority"]:checked')?.value || 'ปกติ';
      loading(selected.value === 'ยุติเรื่อง' ? 'กำลังยุติเรื่อง...' : 'กำลังวางกล่องทราบและจ่ายเรื่อง...');
      try {
        let stamped = { base64: '', acknowledgementBox: null };
        if (selected.value !== 'ยุติเรื่อง') stamped = await captureAcknowledgementBoxForDispatch();
        // V10.10: Preflight the required stamped pages before committing dispatch.
        // A missing image must not silently turn into a successful dispatch without notice.
        let telegramImages = [];
        let telegramImageWarning = '';
        if (selected.value !== 'ยุติเรื่อง') {
          try {
            telegramImages = await prepareTelegramDispatchImages();
            const stampInfo = await gasCall('getTelegramDispatchStampPage', state.token, state.currentDoc.docId);
            const required = Math.min(Math.max(1, Number(stampInfo?.page) || 1), 5);
            if (telegramImages.length !== required) {
              telegramImageWarning = `เตรียมรูปภาพได้ ${telegramImages.length}/${required} หน้า`;
            }
          } catch (imageError) {
            telegramImageWarning = String(imageError?.message || imageError || 'ไม่สามารถเตรียมรูปภาพได้');
            console.warn('Telegram dispatch image preflight failed', imageError);
          }
          if (telegramImageWarning) {
            const decision = await Swal.fire({
              title: 'รูปภาพสำหรับ Telegram ยังไม่พร้อม',
              text: telegramImageWarning + ' หากดำเนินการต่อ ระบบจะจ่ายเรื่องให้ผู้รับ แต่ Telegram อัตโนมัติอาจส่งไม่สำเร็จ คุณสามารถส่งด้วยตนเองภายหลังได้',
              icon: 'warning', showCancelButton: true,
              confirmButtonText: 'จ่ายเรื่องต่อ', cancelButtonText: 'กลับไปตรวจสอบ'
            });
            if (!decision.isConfirmed) { Swal.close(); return; }
          }
        }
        const dispatchResult = await gasCall('dispatchDocument', state.token, {
          docId: state.currentDoc.docId,
        expectedFileId: state.currentDoc.currentFileId,
          type: selected.value,
          priority,
          userIds,
          base64: stamped.base64,
          acknowledgementBox: stamped.acknowledgementBox,
          telegramImages,
        });
        const tg = dispatchResult?.telegramResult;
        const telegramFailed = selected.value !== 'ยุติเรื่อง' && (!tg || tg.success === false || tg.skipped === true);
        closeWorkspace();
        await loadDashboard(true);
        if (telegramFailed) {
          const reason = tg?.reason === 'missing-required-images'
            ? `รูปภาพไม่ครบ (${tg.preparedPages || 0}/${tg.expectedPages || '?'} หน้า)`
            : (tg?.reason || (tg?.skipped ? 'ปิดการแจ้งเตือนอัตโนมัติในการตั้งค่า' : 'ไม่ได้รับผลยืนยันการส่ง Telegram'));
          console.warn('WMK V10.10 Telegram dispatch not confirmed', tg);
          await Swal.fire({
            title: 'จ่ายเรื่องสำเร็จ แต่ Telegram ยังไม่ยืนยันการส่ง',
            text: reason + ' — โปรดตรวจสอบข้อความในกลุ่ม Telegram ก่อนส่งซ้ำผ่านเมนูจัดการการแจ้งเตือน เพื่อป้องกันข้อความซ้ำ',
            icon: 'warning', confirmButtonText: 'รับทราบ'
          });
        } else {
          Swal.fire('สำเร็จ', selected.value === 'ยุติเรื่อง'
            ? 'ยุติเรื่องและเก็บเข้าแฟ้มเรียบร้อยแล้ว'
            : 'จ่ายเรื่องและส่ง Telegram อัตโนมัติเรียบร้อยแล้ว', 'success');
        }
      } catch (error) { showError(error); }
    };
  }


  function closeWorkspace() {
    state.pdfRenderGeneration = (state.pdfRenderGeneration || 0) + 1;
    state.pdfPageObserver?.disconnect();
    state.pdfPageObserver = null;
    state.currentPdf?.destroy?.().catch(() => {});
    document.querySelectorAll('.draggable-stamp').forEach((stamp) => {
      if (stamp._stampResizeObserver) stamp._stampResizeObserver.disconnect();
    });
    try { interact('.draggable-stamp').unset(); } catch (_) {}
    const workspace = document.getElementById('workspace-view');
    if (workspace) workspace.remove();
    resumeDashboard406_();
    state.currentDoc = null;
    state.currentPermissions = null;
    state.originalPdfBase64 = '';
    state.currentPdf = null;
    state.pdfPageViews = [];
    state.stampsInitialized = false;
    state.selectedStamp = null;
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

  function openMobileAccessHelp() {
    const webAppUrl = String(window.APP_BOOTSTRAP?.webAppUrl || state.appSettings?.admin?.system?.webAppUrl || '').trim();
    Swal.fire({
      title: 'เปิดระบบบน Google Chrome มือถือ',
      width: 680,
      html: `
        <div class="mobile-help-content">
          <div class="mobile-help-step"><b>1. ใช้ลิงก์ Web App เท่านั้น</b><p>ลิงก์ที่ถูกต้องควรเป็น Google Apps Script และลงท้ายด้วย <code>/exec</code> ไม่ใช่ลิงก์ GitHub Pages</p></div>
          <div class="mobile-help-step"><b>2. เปิดด้วย Chrome ปกติ</b><p>หลีกเลี่ยงโหมดไม่ระบุตัวตน และตรวจว่า Chrome อนุญาตคุกกี้สำหรับเว็บไซต์ Google</p></div>
          <div class="mobile-help-step"><b>3. ตรวจสิทธิ์ Deployment</b><p>ผู้ดูแลควรตั้ง “ผู้ที่มีสิทธิ์เข้าถึง” เป็น “ทุกคน” หรือให้ผู้ใช้ลงชื่อเข้า Google ด้วยบัญชีที่ได้รับอนุญาต</p></div>
          ${webAppUrl ? `<div class="mobile-url-box">${escapeHtml(webAppUrl)}</div>` : '<div class="settings-warning-box">ยังอ่าน URL ของ Web App ไม่ได้ กรุณาให้ธุรการเปิดเมนู ตรวจสอบระบบ</div>'}
        </div>`,
      showCancelButton: !!webAppUrl,
      confirmButtonText: webAppUrl ? 'คัดลอกลิงก์' : 'ปิด',
      cancelButtonText: 'ปิด',
      preConfirm: () => webAppUrl ? copyTextToClipboard(webAppUrl, 'คัดลอกลิงก์สำหรับเปิดบนมือถือแล้ว') : true,
    });
  }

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
      : '<div class="settings-empty-signature">ยังไม่ได้ตั้งค่าลายเซ็น</div>';

    const sections = {
      account: `<section class="settings-content-section wmk-v303-account-section"><div class="wmk-v303-content-heading"><span aria-hidden="true"><svg class="wmk-inline-icon" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5"/></svg></span><div><h2>ข้อมูลบัญชีของฉัน</h2><p class="settings-lead">ข้อมูลจากทะเบียนผู้ใช้ของระบบ · อ่านอย่างเดียว</p></div></div><div class="settings-info-grid"><div><span>ชื่อผู้ใช้งาน</span><b>${escapeHtml(user.name)}</b></div><div><span>ชื่อบัญชี</span><b>${escapeHtml(user.username)}</b></div><div><span>บทบาท</span><b>${escapeHtml(user.role)}</b></div><div><span>ฝ่าย/งาน</span><b>${escapeHtml(user.department || 'ยังไม่ระบุ')}</b></div><div><span>อีเมล</span><b>${escapeHtml(user.email || 'ยังไม่ระบุ')}</b></div><div><span>ลายเซ็น</span><b class="wmk-v303-signature-status">${user.signatureConfigured || user.signatureDataUrl ? '✓ ตั้งค่าแล้ว' : 'ยังไม่ตั้งค่า'}</b></div></div></section>`,
      signature: `<section class="settings-content-section"><h2>ลายเซ็นของฉัน</h2><p class="settings-lead">ลายเซ็นถูกอ่านจาก signatureFileId ในชีต Users</p><div class="settings-signature-card">${signatureHtml}<div><b>${user.signatureConfigured || user.signatureDataUrl ? 'ตั้งค่าลายเซ็นแล้ว' : 'ยังไม่ได้ตั้งค่าลายเซ็น'}</b><p>ผู้ดูแลระบบเป็นผู้เปลี่ยนไฟล์ลายเซ็น เพื่อป้องกันการนำลายเซ็นของบุคคลอื่นมาใช้</p></div></div></section>`,
      users: `<section class="settings-content-section"><h2>จัดการผู้ใช้งาน</h2><p class="settings-lead">จัดการรายชื่อผู้ใช้ บทบาท สถานะบัญชี และข้อมูลที่เกี่ยวข้องกับการใช้งาน</p><div class="settings-summary-card"><div class="user-admin-toolbar"><div><b>ผู้ใช้งานทั้งหมด ${Number(admin.counts?.users || 0)} คน</b><p>ปรับสถานะบัญชีในชีต Users ให้มีผลกับการเข้าสู่ระบบ</p></div><button id="open-users-sheet" class="btn btn-muted" type="button">เปิดชีต Users</button></div><input id="admin-user-search" class="input mt-4" placeholder="ค้นหาชื่อ ชื่อผู้ใช้ บทบาท หรือฝ่าย"><div id="admin-user-list" class="admin-user-list"><div class="settings-loading-row">กำลังอ่านรายชื่อผู้ใช้...</div></div></div></section>`,
      import: `<section class="settings-content-section"><h2>ค่าเริ่มต้นการนำเข้า</h2><p class="settings-lead">ค่าที่กำหนดจะถูกใส่ให้อัตโนมัติเมื่อเปิดหน้าต่างนำเข้าหนังสือใหม่</p><form id="import-defaults-form" class="settings-form"><label>หน่วยงานผู้ส่งเริ่มต้น<input class="input" name="fromSender" value="${escapeHtml(defaults.fromSender || 'สพป.ชม.2')}" required></label><label>รูปแบบการดำเนินงานเริ่มต้น<select class="input" name="operationMode"><option value="normal" ${defaults.operationMode === 'normal' ? 'selected' : ''}>ปกติ</option><option value="acting" ${defaults.operationMode === 'acting' ? 'selected' : ''}>รองรักษาการ</option><option value="director" ${defaults.operationMode === 'director' ? 'selected' : ''}>รองผู้อำนวยการไม่อยู่</option></select></label><button class="btn btn-primary" type="submit">บันทึกค่าเริ่มต้น</button></form></section>`,
      receive: `<section class="settings-content-section"><h2>เลขรับและปีทะเบียน</h2><p class="settings-lead">ระบบจะนำเลขรับล่าสุดมาบวก 1 สำหรับเอกสารฉบับถัดไป</p><form id="receive-settings-form" class="settings-form"><label>เลขรับล่าสุด<input class="input" type="number" min="0" step="1" name="lastNumber" value="${Number(admin.receive?.lastNumber || 0)}" required></label><label>ปีทะเบียน พ.ศ.<input class="input" type="number" min="2500" max="3000" step="1" name="year" value="${Number(admin.receive?.year || new Date().getFullYear() + 543)}" required></label><div class="settings-next-number">เลขถัดไป: <b id="next-receive-number">${escapeHtml(admin.receive?.nextNumber || '-')}</b></div><button class="btn btn-primary" type="submit">บันทึกเลขรับ</button></form></section>`,
      system: `<section class="settings-content-section"><h2>ตรวจสอบระบบ</h2><p class="settings-lead">ตรวจสอบการเชื่อมต่อ Google Sheet, Drive และหน้าเว็บ</p><div id="system-status-grid" class="system-status-grid">${statusPill(true, 'Google Sheet พร้อม')}${statusPill(admin.system?.rootFolderReady, 'โฟลเดอร์หลัก')}${statusPill(admin.system?.originalFolderReady, 'เอกสารต้นฉบับ')}${statusPill(admin.system?.stampedFolderReady, 'เอกสารประทับตรา')}${statusPill(admin.system?.signatureFolderReady, 'โฟลเดอร์ลายเซ็น')}${statusPill(Number(admin.system?.designedConcurrentUsers || 0) >= 15, 'รองรับพร้อมกัน 15 คน')}<div class="settings-version-row"><span>Frontend</span><b>${escapeHtml(admin.system?.frontendVersion || '-')}</b></div><div class="settings-version-row"><span>เอกสารในทะเบียน</span><b>${Number(admin.counts?.documents || 0)}</b></div></div><div class="webapp-link-card"><div><b>ลิงก์สำหรับเปิดระบบและส่งให้ผู้ใช้งาน</b><p>ใช้ลิงก์ Google Apps Script Web App ที่ลงท้ายด้วย <code>/exec</code> เท่านั้น</p><div class="mobile-url-box">${escapeHtml(admin.system?.webAppUrl || 'ยังอ่านลิงก์ Web App ไม่ได้')}</div></div><button id="copy-webapp-url" class="btn btn-primary" type="button" ${admin.system?.webAppUrl ? '' : 'disabled'}>คัดลอกลิงก์</button></div><div class="settings-warning-box">หากเปิดในเบราว์เซอร์หนึ่งได้ แต่อีกเบราว์เซอร์เปิดไม่ได้ ให้ตรวจ Deployment ว่าอนุญาต “ทุกคน” หรือให้ผู้ใช้ลงชื่อเข้า Google ด้วยบัญชีที่ได้รับอนุญาต และตรวจการอนุญาตคุกกี้ของเว็บไซต์ Google</div><div class="settings-actions"><button id="refresh-system-status" class="btn btn-primary" type="button">ตรวจสอบอีกครั้ง</button></div></section>`,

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
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__['pdf-editor'] = true;
