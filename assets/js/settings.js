  function openSettingsPanel() {
    const isAdmin = isClericalUser() || isDocumentMaintenanceAdmin();
    let activeSection = 'account';
    const overlay = document.createElement('div');
    overlay.className = 'settings-backdrop wmk-settings-page';
    overlay.innerHTML = `<div class="settings-shell wmk-v303-settings-shell">
      <header class="wmk-v303-settings-header">
        <div class="wmk-v303-settings-header-title"><span class="wmk-v303-settings-icon" aria-hidden="true">⚙</span><div><small>WMK SARABAN / SETTINGS</small><h1>การตั้งค่าระบบ</h1><p>จัดการบัญชี ความปลอดภัย และการตั้งค่าระบบสารบรรณ</p></div></div>
        <button class="settings-close wmk-v303-close" type="button" aria-label="ปิดการตั้งค่า">× <span>กลับหน้าหลัก</span></button>
      </header>
      <div class="wmk-v303-settings-stage">
        <aside class="settings-sidebar wmk-v303-settings-sidebar"><div class="settings-sidebar-head"><div><h2>หมวดการตั้งค่า</h2><p>เลือกรายการเพื่อจัดการ</p></div></div><nav>
          <div class="wmk-settings-nav-group">บัญชีและความปลอดภัย</div>
          ${settingsNavButton('account','👤','บัญชีของฉัน','ข้อมูลบัญชีและสิทธิ์')}
          ${guideRoleKey() !== 'ครู' ? settingsNavButton('password','🔐','เปลี่ยนรหัสผ่าน','ดูแลความปลอดภัย') : ''}
          ${settingsNavButton('signature','✍️','ลายเซ็นของฉัน','ตรวจสถานะลายเซ็น')}
          ${isAdmin ? `<div class="wmk-settings-nav-group">การจัดการสารบรรณ</div>
          ${settingsNavButton('users','👥','จัดการผู้ใช้งาน','เปิดชีต Users',true)}
          ${settingsNavButton('import','📥','ค่าเริ่มต้นการนำเข้า','ผู้ส่งและเส้นทาง',true)}
          ${settingsNavButton('receive','🔢','เลขรับและปีทะเบียน','เลขเอกสารถัดไป',true)}
          ${settingsNavButton('system','🩺','ตรวจสอบระบบ','สถานะระบบทั้งหมด',true)}
          ${isClericalUser() ? settingsNavButton('worklinks','🔗','ลิงค์งาน','เพิ่มและจัดการลิงก์',true) : ''}
          ${settingsNavButton('telegram','✈️','แจ้งเตือน Telegram','การแจ้งเตือนเอกสาร',true)}
          ${settingsNavButton('data','🗂️','จัดการข้อมูล','ชีตและโฟลเดอร์',true)}` : ''}
        </nav><button class="settings-close-bottom" type="button">ปิดการตั้งค่า</button></aside>
        <main id="settings-content" class="settings-content wmk-v303-settings-content"></main>
      </div></div>`;
    document.body.appendChild(overlay);

    const content = overlay.querySelector('#settings-content');
    const renderSection = (sectionId) => {
      activeSection = sectionId;
      content.innerHTML = `<div class="wmk-v303-settings-content-wrap"><div class="wmk-v303-settings-breadcrumb">การตั้งค่าระบบ <span>›</span> ${escapeHtml(({account:"บัญชีของฉัน",password:"ความปลอดภัย",signature:"ลายเซ็น",users:"จัดการผู้ใช้",import:"ค่าเริ่มต้น",receive:"เลขรับและปีทะเบียน",system:"ตรวจสอบระบบ",worklinks:"ลิงก์งาน",telegram:"Telegram",data:"จัดการข้อมูล"})[sectionId] || "การตั้งค่า")}</div><div class="wmk-v303-settings-card">${settingsSectionMarkup(sectionId, isAdmin)}</div></div>`;
      overlay.querySelectorAll('[data-settings-section]').forEach((button) => button.classList.toggle('active', button.dataset.settingsSection === sectionId));
      bindSettingsSection(sectionId);
      if(sectionId === "worklinks") overlay.querySelector("#settings-worklinks-open")?.addEventListener("click",()=>{overlay.remove();openWorkLinksModal(true);});
    };

    const close = () => overlay.remove();

    const bindSettingsSection = (sectionId) => {
      const passwordForm = overlay.querySelector('#change-own-password-form');
      if (passwordForm) passwordForm.onsubmit = async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (form.get('newPassword') !== form.get('confirmPassword')) {
          Swal.fire('ตรวจสอบข้อมูล', 'รหัสผ่านใหม่และช่องยืนยันไม่ตรงกัน', 'warning');
          return;
        }
        loading('กำลังเปลี่ยนรหัสผ่าน...');
        try {
          const result = await gasCall('changeOwnPassword', state.token, form.get('currentPassword'), form.get('newPassword'));
          event.currentTarget.reset();
          Swal.fire(
            result.auditSaved === false ? 'เปลี่ยนรหัสผ่านแล้ว' : 'สำเร็จ',
            result.message || 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว',
            result.auditSaved === false ? 'warning' : 'success'
          );
        } catch (error) { showError(error); }
      };

      if (sectionId === 'workflowMascot' && !isAdmin) {
        overlay.querySelector('#save-workflow-mascot-settings').onclick = () => {
          const enabled = overlay.querySelector('#workflow-mascot-enabled').checked;
          saveWorkflowMascotSettings({ enabled });
          Swal.fire({
            icon: 'success',
            title: enabled ? 'เปิดมาสคอตแล้ว' : 'ปิดมาสคอตแล้ว',
            text: enabled ? 'มาสคอตแจ้งเตือนจะแสดงบนหน้ารายการเอกสาร' : 'มาสคอตถูกซ่อนแล้ว การทำงานและจำนวนแจ้งเตือนยังเหมือนเดิม',
            timer: 1700,
            showConfirmButton: false,
          });
          close();
          renderDashboard();
        };

        overlay.querySelector('#reset-workflow-mascot-settings').onclick = () => {
          saveWorkflowMascotSettings({ ...DEFAULT_WORKFLOW_MASCOT_SETTINGS });
          renderSection('workflowMascot');
        };
      }

      if (sectionId === 'mascots' && isAdmin) {
        const updateMascotPreview = () => {
          const preview = overlay.querySelector('#mascot-settings-preview');
          if (!preview) return;
          const selected = [...overlay.querySelectorAll('#mascot-choice-grid input:checked')].map((input) => input.value).slice(0, 10);
          preview.innerHTML = selected.length
            ? selected.map((id) => {
                const item = ADMIN_MASCOT_CATALOG.find((candidate) => candidate.id === id);
                return item ? `<span title="${escapeHtml(item.name)}">${item.icon}</span>` : '';
              }).join('')
            : '<em>ยังไม่ได้เลือกตัวละคร</em>';
        };
        overlay.querySelectorAll('#mascot-choice-grid input').forEach((input) => {
          input.onchange = () => {
            const checked = overlay.querySelectorAll('#mascot-choice-grid input:checked');
            if (checked.length > 10) {
              input.checked = false;
              Swal.fire('เลือกได้สูงสุด 10 ตัว', 'กรุณายกเลิกตัวละครบางตัวก่อนเลือกเพิ่ม', 'warning');
            }
            updateMascotPreview();
          };
        });
        updateMascotPreview();

        overlay.querySelector('#save-mascot-settings').onclick = () => {
          const selected = [...overlay.querySelectorAll('#mascot-choice-grid input:checked')].map((input) => input.value).slice(0, 10);
          const enabled = overlay.querySelector('#mascot-enabled').checked;
          if (enabled && !selected.length) {
            Swal.fire('ยังไม่ได้เลือกตัวละคร', 'กรุณาเลือกอย่างน้อย 1 ตัว หรือปิดการใช้งานมาสคอต', 'warning');
            return;
          }
          saveMascotSettings({
            enabled,
            selected,
            position: overlay.querySelector('input[name="mascotPosition"]:checked')?.value || 'top',
            speed: overlay.querySelector('#mascot-speed').value || 'normal',
          });
          Swal.fire({ icon: 'success', title: 'บันทึกมาสคอตแล้ว', text: 'การตั้งค่าใหม่จะแสดงทันทีบนหน้ารายการเอกสาร', timer: 1500, showConfirmButton: false });
          close();
          renderDashboard();
        };

        overlay.querySelector('#reset-mascot-settings').onclick = () => {
          saveMascotSettings({ ...DEFAULT_ADMIN_MASCOT_SETTINGS, selected: [...DEFAULT_ADMIN_MASCOT_SETTINGS.selected] });
          renderSection('mascots');
        };
      }

      const usersButton = overlay.querySelector('#open-users-sheet');
      if (usersButton) usersButton.onclick = () => openExternal(state.appSettings?.admin?.usersSheetUrl);

      if (sectionId === 'users') {
        const list = overlay.querySelector('#admin-user-list');
        const search = overlay.querySelector('#admin-user-search');
        const renderAdminUsers = () => {
          const query = String(search?.value || '').trim().toLowerCase();
          const filtered = (state.adminUsers || []).filter((item) => `${item.name} ${item.username} ${item.role} ${item.department || ''} ${item.email || ''}`.toLowerCase().includes(query));
          list.innerHTML = filtered.length ? filtered.map((item) => `
            <div class="admin-user-row ${item.active ? '' : 'is-inactive'}">
              <div class="admin-user-avatar">${escapeHtml((item.name || item.username || '?').slice(0, 1))}</div>
              <div class="admin-user-main"><b>${escapeHtml(item.name || '-')}</b><span>@${escapeHtml(item.username)} • ${escapeHtml(item.role || '-')}</span><small>${escapeHtml(item.department || 'ยังไม่ระบุฝ่าย')}${item.email ? ' • ' + escapeHtml(item.email) : ''}</small></div>
              <div class="admin-user-flags"><span class="mini-status ${item.active ? 'ok' : 'off'}">${item.active ? 'ใช้งาน' : 'ปิดบัญชี'}</span><span class="mini-status ${item.signatureConfigured ? 'ok' : 'neutral'}">${item.signatureConfigured ? 'มีลายเซ็น' : 'ไม่มีลายเซ็น'}</span></div>
              <button class="btn btn-primary admin-reset-password" type="button" data-user-id="${escapeHtml(item.userId)}" ${item.active ? '' : 'disabled'}>ตั้งรหัสใหม่</button>
            </div>`).join('') : '<div class="settings-empty-row">ไม่พบผู้ใช้ที่ตรงกับคำค้นหา</div>';
          list.querySelectorAll('.admin-reset-password').forEach((button) => {
            button.onclick = async () => {
              const target = state.adminUsers.find((item) => item.userId === button.dataset.userId);
              if (!target) return;
              const temporary = generateTemporaryPassword();
              const dialog = await Swal.fire({
                title: `ตั้งรหัสผ่านใหม่ให้ ${escapeHtml(target.name)}`,
                html: `<div class="admin-password-dialog"><p>ระบบไม่จำเป็นต้องทราบรหัสผ่านเดิม</p><label>รหัสผ่านใหม่<input id="admin-new-password" class="swal2-input" type="text" value="${temporary}" minlength="8"></label><label>ยืนยันรหัสผ่าน<input id="admin-confirm-password" class="swal2-input" type="text" value="${temporary}" minlength="8"></label><small>อย่างน้อย 8 ตัวอักษร กรุณาส่งรหัสให้เจ้าของบัญชีเป็นการส่วนตัว</small></div>`,
                showCancelButton: true,
                confirmButtonText: 'บันทึกรหัสใหม่',
                cancelButtonText: 'ยกเลิก',
                focusConfirm: false,
                preConfirm: () => {
                  const password = document.getElementById('admin-new-password').value;
                  const confirm = document.getElementById('admin-confirm-password').value;
                  if (password.length < 8) {
                    Swal.showValidationMessage('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
                    return false;
                  }
                  if (password !== confirm) {
                    Swal.showValidationMessage('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
                    return false;
                  }
                  return password;
                },
              });
              if (!dialog.isConfirmed) return;
              loading('กำลังตั้งรหัสผ่านใหม่...');
              try {
                const result = await gasCall('adminResetUserPassword', state.token, target.userId, dialog.value);
                await Swal.fire({
                  title: result.auditSaved === false ? 'เปลี่ยนรหัสผ่านแล้ว' : 'สำเร็จ',
                  html: `<p>${escapeHtml(result.message || 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว')}</p><div class="temporary-password-box"><span>${escapeHtml(dialog.value)}</span><button id="copy-temp-password" class="btn btn-muted" type="button">คัดลอกรหัส</button></div><p class="text-sm text-slate-500">ให้เจ้าของบัญชีเข้าสู่ระบบด้วยรหัสนี้ แล้วเปลี่ยนรหัสผ่านของตนเองอีกครั้ง</p>`,
                  icon: result.auditSaved === false ? 'warning' : 'success',
                  didOpen: () => {
                    const copy = document.getElementById('copy-temp-password');
                    if (copy) copy.onclick = () => copyTextToClipboard(dialog.value, 'คัดลอกรหัสผ่านแล้ว');
                  },
                });
              } catch (error) { showError(error); }
            };
          });
        };
        if (search) search.oninput = renderAdminUsers;
        gasCall('listUsersForAdmin', state.token)
          .then((result) => {
            state.adminUsers = result.users || [];
            renderAdminUsers();
          })
          .catch((error) => { list.innerHTML = `<div class="settings-error-row">${escapeHtml(error.message || error)}</div>`; });
      }

      if (sectionId === 'telegram') {
        const form=overlay.querySelector('#telegram-settings-form');
        const status=overlay.querySelector('#telegram-settings-status');
        const enabled=overlay.querySelector('#tg-enabled');
        const docEnabled=overlay.querySelector('#tg-doc-enabled');
        let savedSettings=null, savedChatId='';
        const load=async()=>{
          try {
            const result=await gasCall('getTelegramNotificationSettings',state.token);
            savedSettings=result.settings||{}; savedChatId=result.chatId||'';
            enabled.checked=savedSettings.enabled===true || savedSettings.enabled==='true';
            docEnabled.checked=savedSettings.documentEnabled===true || savedSettings.documentEnabled==='true';
            status.textContent=result.configured?'เชื่อมต่อ Telegram แล้ว · ตรวจสอบสวิตช์ Auto ด้านล่าง':'ยังไม่ได้ตั้งค่า Bot Token หรือ Chat ID';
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
          <span class="document-manage-option-icon">👥</span><span><b>แก้ไขผู้รับ</b><small>เพิ่มผู้รับที่ตกหล่น หรือลบผู้รับเดิมด้วย Checkbox โดยรักษาสถานะของคนที่ยังเลือกไว้</small></span><i>›</i>
        </button>
        <button id="open-pdf-download-manager" class="document-manage-option download-option" type="button">
          <span class="document-manage-option-icon">📥</span><span><b>ดาวน์โหลดเอกสาร</b><small>เลือก PDF รายวัน รายสัปดาห์ รายเดือน หรือช่วงวันที่ และรวมหลายไฟล์เป็น ZIP</small></span><i>›</i>
        </button>
      </div>
      <div class="document-manage-permission-note">สิทธิ์เมนูนี้: ธุรการ • รองผู้อำนวยการ • ผู้อำนวยการ</div>
    </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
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
          <label class="line-field-label" for="recipient-document-search">ค้นหาเอกสาร</label>
          <input id="recipient-document-search" class="input" placeholder="เลขรับ เรื่อง หรือผู้ส่ง">
          <label class="line-field-label" for="recipient-document-select">เลือกเอกสาร</label>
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

    const close = () => overlay.remove();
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

    const selectDocument = (docId) => {
      selectedDocument = documents.find((doc) => doc.docId === docId) || null;
      const recipients = selectedDocument?.recipients || [];
      recipientByUserId = new Map(recipients.map((recipient) => [recipient.userId, recipient]));
      const activeIds = new Set(users.map((user) => user.userId));
      const inactiveRecipientUsers = recipients
        .filter((recipient) => !activeIds.has(recipient.userId))
        .map((recipient) => ({
          userId: recipient.userId,
          username: '',
          name: recipient.name || recipient.email || recipient.userId,
          role: 'บัญชีเดิม/ปิดใช้งาน',
          email: recipient.email || '',
          department: '',
        }));
      userPool = [...users, ...inactiveRecipientUsers];
      initialRecipientIds = new Set(recipients.map((recipient) => recipient.userId));
      selectedUserIds = new Set(initialRecipientIds);
      const enabled = !!selectedDocument;
      userSearch.disabled = !enabled;
      selectAllButton.disabled = !enabled;
      clearAllButton.disabled = !enabled;
      saveButton.disabled = !enabled;
      if (!selectedDocument) {
        documentSummary.innerHTML = '<p>เลือกเอกสารเพื่อแก้ไขรายชื่อผู้รับ</p>';
        userSearch.value = '';
      } else {
        documentSummary.innerHTML = `<div class="recipient-summary-number">เลขรับ ${escapeHtml(selectedDocument.recvNo || '-')}</div><h3>${escapeHtml(selectedDocument.subject || '-')}</h3><p><b>จาก:</b> ${escapeHtml(selectedDocument.fromSender || '-')}</p><div class="recipient-summary-count">ผู้รับเดิม ${recipients.length} คน • รับทราบแล้ว ${recipients.filter((item) => item.acknowledgedAt).length} คน</div>`;
      }
      updateSelectionSummary();
      renderUsers();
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
        await loadDashboard();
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
    const docs = guideRoleKey() === 'ครู' ? state.inboxDocs : state.allDocs.length ? state.allDocs : [...state.actionDocs, ...state.inboxDocs];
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

  function base64ToUint8Array(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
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
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.settings = true;
