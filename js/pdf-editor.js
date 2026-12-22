  function positionKey410(){
    return ['wmkPos',state.user.userId,state.currentDoc.docId,state.currentDoc.currentFileId].join(':');
  }
  function savePlacement410(){
    if(!state.currentDoc)return;
    const p=captureStampPlacements().find(p=>p.id==='acknowledgement-box-stamp');
    if(!p)return;
    const box=$410(p.id);
    p.scale=+box.dataset.scale;p.anchor=box.dataset.anchor||'manual';
    try{sessionStorage.setItem(positionKey410(),JSON.stringify(p));}catch(_){}
  }
  function savedPosition410(){
    try{
      const p=JSON.parse(sessionStorage.getItem(positionKey410()));
      if(p?.id==='acknowledgement-box-stamp'&&Number.isInteger(p.pageIndex)&&state.pdfPageViews[p.pageIndex]&&
        [p.xRatio,p.yRatio,p.scale].every(Number.isFinite))return p;
    }catch(_){}
  }
  function anchor410(stamp,index,mode){
    const page=state.pdfPageViews[index]?.canvas;
    if(!stamp||!page)return;
    stamp.dataset.pageIndex=String(index);
    stamp.dataset.anchor=mode;
    refreshStampBounds(stamp);setStampScale(stamp,+stamp.dataset.scale);
    const rect=page.getBoundingClientRect(),size=stamp.getBoundingClientRect();
    const margin=Math.min(14*getStampViewerFactor(),rect.width/10,rect.height/10);
    const x=mode==='right'?rect.width-size.width-margin:margin;
    const y=mode==='bottom'?rect.height-size.height-margin:margin;
    restoreStampPlacements([{id:stamp.id,pageIndex:index,xRatio:Math.max(0,x/rect.width),yRatio:Math.max(0,y/rect.height)}]);
    updateStampPageTarget(stamp);
  }
  function bindPointer410(stamp){
    let drag;
    stamp.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      selectStamp(stamp);
      if(e.target.closest('input,textarea,label,button,[data-handwriting-area]'))return;
      e.preventDefault();
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,scale:+stamp.dataset.scale,
        left:+stamp.dataset.x||0,top:+stamp.dataset.y||0,
        resize:!!e.target.closest('.stamp-resize-handle')||stamp.dataset.interactionMode==='resize'};
      stamp.setPointerCapture(e.pointerId);
    });
    stamp.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      if(!drag.moved&&Math.hypot(x,y)<4)return;
      drag.moved=true;stamp.dataset.anchor='manual';
      if(drag.resize)setStampScale(stamp,drag.scale+(x+y*.35)/(+stamp.dataset.baseWidth*getStampViewerFactor()));
      else{stamp.dataset.x=drag.left+x;stamp.dataset.y=drag.top+y;applyStampTransform(stamp);}
      updateStampPageTarget(stamp);
    });
    const end=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const tap=!drag.moved&&e.type==='pointerup';drag=null;
      snapStampIntoPage(stamp,false);updateStampPageTarget(stamp);savePlacement410();
      if(tap)openStampToolMenu(stamp);
    };
    ['pointerup','lostpointercapture','pointercancel'].forEach(t=>stamp.addEventListener(t,end));
  }
  function pdfRect410(rect,canvas,viewport){
    const x=(rect.left-canvas.left)*viewport.width/canvas.width;
    const y=(rect.top-canvas.top)*viewport.height/canvas.height;
    const w=rect.width*viewport.width/canvas.width,h=rect.height*viewport.height/canvas.height;
    const a=viewport.convertToPdfPoint(x,y+h), b=viewport.convertToPdfPoint(x+w,y+h), c=viewport.convertToPdfPoint(x,y);
    return {x:a[0],y:a[1],width:Math.hypot(b[0]-a[0],b[1]-a[1]),height:Math.hypot(c[0]-a[0],c[1]-a[1]),
      angle:Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)};
  }

  function suggest411(stamp){
    if(!stamp)return;
    const i=+stamp.dataset.pageIndex||0,v=state.pdfPageViews[i];
    if(!v?.rendered){stamp.scrollIntoView({block:'center'});return Swal.fire('รอให้หน้าเอกสารชัดก่อน','แล้วกดหาที่ว่างอีกครั้ง','info')}
    // Downsample the current page in memory. Summed-area table for dark pixels.
    const rect=v.canvas.getBoundingClientRect(),box=stamp.getBoundingClientRect();
    const c=document.createElement('canvas'),ratio=500/Math.max(rect.width,rect.height);
    const w=c.width=Math.ceil(rect.width*ratio),h=c.height=Math.ceil(rect.height*ratio);
    const ctx=c.getContext('2d');ctx.drawImage(v.canvas,0,0,w,h);
    document.querySelectorAll('.draggable-stamp').forEach(s=>{
      if(s===stamp)return;const r=s.getBoundingClientRect();
      ctx.fillRect((r.left-rect.left)*ratio,(r.top-rect.top)*ratio,r.width*ratio,r.height*ratio);
    });
    const data=ctx.getImageData(0,0,w,h).data,stride=w+1,ink=new Int32Array(stride*(h+1));
    for(let y=1;y<=h;y++){
      let row=0;
      for(let x=1;x<=w;x++){
        const k=((y-1)*w+x-1)*4;
        if(Math.min(data[k],data[k+1],data[k+2])<223)row++;
        ink[y*stride+x]=ink[(y-1)*stride+x]+row;
      }
    }
    const bw=Math.ceil(box.width*ratio)+6,bh=Math.ceil(box.height*ratio)+6;
    let best=null,cost=Infinity;
    for(let y=3;y+bh<=h-3;y+=2)for(let x=3;x+bw<=w-3;x+=2){
      const a=y*stride+x,b=a+bh*stride;
      if(ink[b+bw]-ink[a+bw]-ink[b]+ink[a])continue;
      const diff=Math.hypot(x-(box.left-rect.left)*ratio,y-(box.top-rect.top)*ratio);
      if(diff<cost){best={id:stamp.id,pageIndex:i,xRatio:(x+3)/w,yRatio:(y+3)/h};cost=diff}
    }
    if(!best)return Swal.fire('ไม่พบพื้นที่ว่างพอในหน้านี้','ลองย่อกล่อง หรือย้ายไปหน้าอื่นแล้วหาที่ว่างอีกครั้ง','info');
    stamp.dataset.anchor='manual';restoreStampPlacements([best]);selectStamp(stamp);savePlacement410();
    stamp.scrollIntoView({block:'center',inline:'nearest'});
  }
  function controls410(){
    const ws=$410('workspace-view'),page=$410('page410');
    const target=()=>state.selectedStamp||$410('acknowledgement-box-stamp')||ws.querySelector('.draggable-stamp');
    page.onchange=()=>{
      const index=+page.value,stamp=target();
      if(!stamp||!state.pdfPageViews[index])return;
      const prior=captureStampPlacements().find(p=>p.id===stamp.id);
      if(['bottom','right'].includes(stamp.dataset.anchor))anchor410(stamp,index,stamp.dataset.anchor);
      else if(prior)restoreStampPlacements([{...prior,pageIndex:index}]);
      selectStamp(stamp);savePlacement410();stamp.scrollIntoView({block:'center'});
    };
    $410('preview410').onclick=e=>{
      const on=ws.classList.toggle('preview410');
      ws.classList.remove('panel411');
      const label=on?'กลับไปแก้ไข':'ดูตัวอย่าง';
      e.currentTarget.innerHTML=icon411(on?'pen':'eye')+'<span>'+label+'</span>';
      e.currentTarget.title=label;e.currentTarget.setAttribute('aria-label',label);
      e.currentTarget.setAttribute('aria-pressed',String(on));
      $410('dispatch-panel')?.classList.toggle('hide410',on);
      ws.querySelectorAll('.draggable-stamp').forEach(s=>s.inert=on);
      $410('stamp-tool-menu')?.remove();
    };
    $410('reset410')?.addEventListener('click',()=>{
      const box=$410('acknowledgement-box-stamp');if(!box)return;
      box.dataset.scale='1';anchor410(box,0,'bottom');selectStamp(box);savePlacement410();box.scrollIntoView({block:'center'});
    });
    $410('suggest411').onclick=()=>suggest411(target());
    $410('locate411').onclick=()=>{const s=target();if(s){selectStamp(s);s.scrollIntoView({block:'center',inline:'nearest'})}};
    $410('panelToggle411')?.addEventListener('click',()=>{
      if(!ws.classList.contains('noRail411'))$410('nav411').click();
      ws.classList.toggle('panel411');
    });
  }
  function count410(){
    const type=document.querySelector('input[name="dispatch-type"]:checked')?.value;
    const finish=type==='ยุติเรื่อง',count=type&&!finish?acknowledgementRecipientCapacity_():0;
    $410('count410').textContent=finish?'เก็บเข้าแฟ้มโดยไม่ส่งต่อ':type?'ผู้รับ '+count+' คน':'ยังไม่ได้เลือกผู้รับ';
    const submit=$410('dispatch-submit');
    submit.disabled=!finish&&!count||!!$410('workspace-view').dataset.busy;
    submit.innerHTML=icon411(finish?'archive':'send')+(finish?'ยืนยันยุติเรื่อง':'ตรวจสอบและส่งเรื่อง');
    $410('panelToggle411').querySelector('span').textContent=finish?'ยุติเรื่อง':count?'ผู้รับ '+count+' คน':'จ่ายหนังสือ';
    if(!state.currentPermissions.canStamp)$410('stamp411').hidden=!count;
    return count;
  }
  async function busy411(ws,fn){
    if(ws.dataset.busy)return;
    if(navigator.onLine===false)return showError(Error('ไม่พบการเชื่อมต่อ เก็บหน้าต่างนี้ไว้แล้วลองอีกครั้งเมื่อออนไลน์'));
    ws.dataset.busy='1';ws.inert=true;
    try{await fn()}finally{delete ws.dataset.busy;ws.inert=false}
  }

  async function openWorkspace(docId, requestedAction) {
    if(document.querySelector(".w411"))return;
    let owningWorkspace;
    const doc = findDoc(docId);
    state.pdfStart=performance.now();
    loading('กำลังโหลด PDF...');
    try {
      const session = state.token;
      const [, result] = await Promise.all([window.wmkEnsureLibraries(['pdfjs']), getDocumentFileQuick_(docId,true)]);
      if (state.token !== session || document.querySelector(".w411")) return;
      if (!result?.file?.base64) throw new Error('ไม่พบข้อมูล PDF');
      if(state.user)state.user.signatureDataUrl=result.signatureDataUrl||'';
      if(result.permissions?.canStamp&&result.signatureUnavailable)
        throw Error('โหลดลายเซ็นไม่สำเร็จ กรุณาเปิดอีกครั้งก่อนประทับตรา');
      if((result.permissions?.canStamp||result.permissions?.canDispatch)&&!navigator.connection?.saveData)
        window.wmkEnsureLibraries(['pdfLib','html2canvas']).catch(()=>{});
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
      const dispatchControls = [...document.querySelectorAll('input[name="dispatch-type"]')];
      dispatchControls.forEach(input => { input.disabled = true; });
      const ws=owningWorkspace=$410('workspace-view');
      ws.querySelectorAll('#zoom-in,#zoom-out,#save-stamp,#page410').forEach(b=>b.disabled=true);
      const usersReady=state.currentPermissions.canDispatch
        ?gasCall('listActiveUsers',session).then(users=>({users}),error=>({error})):null;
      await loadPdf(state.originalPdfBase64);
      metric410('pdf.workspace.ready',state.pdfStart);
      if(!ws.isConnected)return;
      ws.querySelectorAll('#zoom-in,#zoom-out,#save-stamp,#page410').forEach(b=>b.disabled=false);
      gasCall('recordRecentDocument',session,docId).catch(()=>{});
      window.wmkAttachPinchZoom496?.($410('pdf-scroll-area'),delta=>{ws.querySelector(delta>0?'#zoom-in':'#zoom-out')?.click();});
      initDirectorInk496_(ws,docId,session,state.currentPermissions?.role==='ผู้อำนวยการ'&&state.currentPermissions?.canStamp);

      if(!state.currentPermissions||state.token!==session)return;
      if (state.currentPermissions.canStamp || state.currentPermissions.canDispatch) {
        if(!state.currentDoc)return;
        if (!document.getElementById('workspace-view') || state.token !== session) return;
        initializeStamps();
        state.stampsInitialized = true;
        if($410('stamp-clerk-1'))anchor410($410('stamp-clerk-1'),0,'right');
        document.querySelectorAll('.draggable-stamp').forEach((stamp) => updateStampPageTarget(stamp));
      }

      if (state.currentPermissions.canDispatch) {
        const list=await usersReady;
        if(!ws.isConnected||state.token!==session)return;
        if(list?.error)throw list.error;
        await loadDispatchUsers(list.users);
        if(!ws.isConnected||session!==state.token)return;
        dispatchControls.forEach(input => { input.disabled = false; });
      }
      if(ws.isConnected) Swal.close();
    } catch (error) { if(owningWorkspace&&!owningWorkspace.isConnected)return; if(owningWorkspace)closeWorkspace();showError(error); }
  }

  function renderWorkspace() {
    const doc = state.currentDoc;
    const permissions = state.currentPermissions || {};
    const role = permissions.actingRole || permissions.role || normalizedRoleKey();
    const canStamp = permissions.canStamp === true;
    const showDispatch = permissions.canDispatch === true;
    const adminEditOnly = permissions.adminEditOnly === true;
    const accessLabel = adminEditOnly
      ? (canStamp ? 'โหมดผู้ดูแล • แก้ตราโดยไม่ส่งต่อ' : 'โหมดผู้ดูแล • แก้ไข/ตรวจสอบ')
      : (canStamp
        ? 'โหมดประทับตรา'
        : showDispatch
          ? 'โหมดจ่ายเรื่อง'
          : 'โหมดอ่านอย่างเดียว');
    const workspace = document.createElement('div');
    workspace.id = 'workspace-view';

    workspace.className='workspace w411';
    const label=showDispatch?'จ่ายหนังสือ':accessLabel;
    const extra=(canStamp&&role==='ผู้อำนวยการ'?button411('ipad-handwriting','pen','ใช้งานผ่าน iPad','เขียน'):'')+
      (canStamp?button411('save-stamp','send',adminEditOnly?'บันทึกการแก้ไข':'บันทึกและส่งต่อ',adminEditOnly?'บันทึกการแก้ไข':'บันทึกและส่งต่อ','solid411'):'');
    workspace.innerHTML = bar411(doc,label+' · '+(doc.status||permissions.currentRole||''),true,extra)+`
      <div class="stamp411" id="stamp411" ${canStamp?'':'hidden'}>
        ${button411('locate411','pin','ไปที่ตราหรือกล่องที่เลือก',showDispatch?'ไปที่กล่องทราบ':'ไปที่ตรา')}
        <label>ย้ายไปหน้า <select id="page410" aria-label="ย้ายตราที่เลือกไปหน้า"></select></label>
        ${button411('suggest411','width','ลองจัดวางในที่ว่างของหน้านี้','หาที่ว่าง')}
        ${showDispatch?button411('reset410','circle','คืนกล่องไปซ้ายล่างของหน้าแรก','คืนตำแหน่ง'):''}
        <span>ลากเพื่อย้าย · ดึงมุมเพื่อปรับขนาด</span>
      </div>
      ${canStamp && role === 'ผู้อำนวยการ' ? `<div class="ink-toolbar496" id="director-ink-toolbar-496">
        <button type="button" id="ink-mode-pan-496" class="is-active">โหมดอ่าน/เลื่อน</button>
        <button type="button" id="ink-mode-draw-496">✍ โหมดเขียนด้วยปากกา</button>
        <button type="button" class="ink-color-dot496 is-active" data-ink-color="#1254c0" style="background:#1254c0" title="สีน้ำเงิน"></button>
        <button type="button" class="ink-color-dot496" data-ink-color="#dc2626" style="background:#dc2626" title="สีแดง"></button>
        <button type="button" class="ink-color-dot496" data-ink-color="#18181b" style="background:#18181b" title="สีดำ"></button>
        <select id="ink-width-496" title="ความหนาเส้น"><option value="2">เส้นบาง</option><option value="4" selected>เส้นกลาง</option><option value="7">เส้นหนา</option></select>
        <button type="button" id="ink-eraser-496">ยางลบ</button>
        <button type="button" id="ink-undo-496">ย้อนกลับ</button>
        <button type="button" id="ink-redo-496">ทำซ้ำ</button>
        <button type="button" id="ink-clear-496">ล้างหน้านี้</button>
        <button type="button" id="ink-save-496" style="background:#0f766e;color:#fff;border-color:#0f766e">บันทึกลายมือ</button>
        <button type="button" id="ink-export-496">Export PDF ลายมือ</button>
      </div>` : ''}
      <div class="stage411"><nav id="thumbs410" aria-label="ภาพย่อหน้า"></nav>
      ${showDispatch ? dispatchMarkup() : ''}
      
<div id="pdf-scroll-area" class="pdf-scroll-area">
        <div class="pdf-stage-wrap">
          <div id="pdf-container" class="pdf-container">
            <div id="pdf-pages" class="pdf-pages" aria-label="เอกสาร PDF ทุกหน้า"></div>
            ${canStamp ? stampMarkup(role, doc.recvNo) : ''}
          </div>
        </div>
      </div></div>`;
    document.body.appendChild(workspace);
    controls410();
    if(!showDispatch&&!canStamp)$410('preview410').hidden=true;
    document.getElementById('workspace-close').onclick = ()=>{if(!(canStamp||showDispatch)||confirm('ปิดพื้นที่ทำงานโดยไม่บันทึกหรือไม่'))closeWorkspace();};
    document.getElementById('download-current').onclick = () => downloadBase64(state.originalPdfBase64, buildDocumentDownloadFileName(doc), 'application/pdf');
    const ipadButton = document.getElementById('ipad-handwriting');
    if (ipadButton) ipadButton.onclick = () => openHandwritingPad();
    const saveButton = document.getElementById('save-stamp');
    if(canStamp&&!showDispatch)tools450(workspace);
    if (saveButton) saveButton.onclick = ()=>busy411(workspace,saveAndStamp);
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
      <div style="box-sizing:border-box;width:180px;padding:5px;color:${state.rules49?.ink||'#1254c0'};border:${state.rules49?.border?'1.5px solid currentColor':'none'};font-size:12px;line-height:1.55;overflow-wrap:anywhere"><div style="text-align:center;font-weight:700;font-size:14px">${escapeHtml(state.rules49?.stamp||'โรงเรียนวัดแม่กะ')}</div><div>เลขรับที่: <b>${escapeHtml(recvNo)}</b></div><div>วันที่: <b>${new Date().toLocaleDateString('th-TH')}</b></div></div>`) +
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
      if (stamp.dataset.wmkBound === '1') return;
      stamp.dataset.wmkBound = '1';
      const content = stamp.querySelector('.stamp-content');
      stamp.dataset.interactionMode = stamp.dataset.interactionMode || 'move';
      refreshStampBounds(stamp);
      setStampScale(stamp, Number(stamp.dataset.scale || 1));

      content.style.width=stamp.dataset.baseWidth+'px';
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

      bindPointer410(stamp);
    });

    document.querySelectorAll('[data-open-handwriting]').forEach((button) => {
      if(button.dataset.wmkBound)return;button.dataset.wmkBound='1';
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        openHandwritingPad();
      });
    });

    if (stamps[0] && !state.selectedStamp) {
      selectStamp(stamps[0]);
      snapStampIntoPage(stamps[0], false);
    }
    const container = document.getElementById('pdf-container');
    if (container && container.dataset.wmkBound !== '1') {
      container.dataset.wmkBound = '1';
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
      if(selected && $410('page410'))$410('page410').value=stamp.dataset.pageIndex;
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
    stamp.dataset.pageIndex=page.dataset.pageIndex;setStampScale(stamp,+stamp.dataset.scale);
    const pageRect = page.getBoundingClientRect();
    const stampRect = stamp.getBoundingClientRect();

    const maxLeft = Math.max(pageRect.left, pageRect.right - stampRect.width);
    const maxTop = Math.max(pageRect.top, pageRect.bottom - stampRect.height);
    const desiredLeft = Math.min(Math.max(stampRect.left, pageRect.left), maxLeft);
    const desiredTop = Math.min(Math.max(stampRect.top, pageRect.top), maxTop);
    const dx = desiredLeft - stampRect.left;
    const dy = desiredTop - stampRect.top;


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
      stamp.dataset.pageIndex=String(placement.pageIndex);
      setStampScale(stamp,+stamp.dataset.scale);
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
    if(stamp&&$410('stampPick450'))$410('stampPick450').value=stamp.id;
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
        stamp.dataset.anchor='manual';savePlacement410();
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
    return Math.max(.01, Number(state.currentScale || reference) / reference);
  }

  function setStampScale(stamp, scale) {
    const page=state.pdfPageViews[+stamp.dataset.pageIndex||0]?.viewport;
    const factor=getStampViewerFactor();
    const fit=page?Math.min(page.width/(+stamp.dataset.baseWidth*factor),page.height/(+stamp.dataset.baseHeight*factor)):2;
    const userScale=Math.min(fit,2,Math.max(.25,Number(scale)||1));
    const viewerFactor = getStampViewerFactor();
    const visualScale = userScale * viewerFactor;
    stamp.dataset.scale = String(userScale);
    const baseWidth = Number(stamp.dataset.baseWidth || 200);
    const baseHeight = Number(stamp.dataset.baseHeight || stamp.querySelector('.stamp-content').scrollHeight || 100);
    stamp.classList.toggle('compact411',baseWidth*visualScale<164);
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
    const workspace=$410('workspace-view');
    const loaded=await pdfjsLib.getDocument({...pdfOptions410, data: bytes }).promise;
    if(!workspace?.isConnected){await loaded.destroy();return;}
    state.currentPdf=loaded;
    console.info('[WMK perf] PDF parse (ms)', Math.round(performance.now() - startedAt));
    if (state.currentDoc?.docId) recordExactPageCount_(state.currentDoc.docId, state.currentPdf.numPages);
    state.currentPageNumber = 1;
    await mountPages411(workspace,loaded,true,state.pdfStart);
    console.info('[WMK perf] PDF viewer initialization (ms)', Math.round(performance.now() - startedAt));
  }

  async function captureStampAtNativeResolution(stamp, captureScale) {
    const originalContent = stamp.querySelector('.stamp-content');
    const clone = originalContent.cloneNode(true);
    const baseWidth = Number(stamp.dataset.baseWidth || originalContent.scrollWidth || 200);

    clone.classList.add('stamp-capture-clone');
    if(stamp.id==='acknowledgement-box-stamp')clone.classList.add('acknowledgement-box-compact');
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
        // The standalone stamp is the only body subtree needed for this PNG.
        ignoreElements:el=>el.parentElement===document.body&&el!==clone&&!['STYLE','LINK'].includes(el.tagName),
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


  function destination450(){
    const role=state.currentPermissions.actingRole||state.currentPermissions.role;
    const mode=state.currentDoc.operationMode;
    if(state.currentPermissions.adminEditOnly)return 'บันทึกโดยคงคิวเดิม';
    if(role==='ธุรการ')return mode==='ผู้อำนวยการดำเนินงาน'?'ผู้อำนวยการ':mode==='รักษาการ'?'รองผู้อำนวยการรักษาการ':'รองผู้อำนวยการ';
    return role==='รองผู้อำนวยการ'&&mode!=='รักษาการ'?'ผู้อำนวยการ':'ธุรการจ่ายหนังสือ';
  }
  function tools450(ws){
    const box=ws.querySelector('.stamp411');
    const text=ws.querySelector('.draggable-stamp textarea');
    if(!text||!box)return;
    const stamp=text.closest('.draggable-stamp');
    const act=state.currentPermissions.actingRole||state.currentPermissions.role;
    const title=act==='ธุรการ'?'บันทึกเสนอ':act==='ผู้อำนวยการ'?'ข้อสั่งการ':'บันทึกความเห็น';
    if($410('stamp-clerk-1')){
      const select=document.createElement('select');select.setAttribute('aria-label','เลือกตรา');
      select.add(new Option('ตรารับ','stamp-clerk-1'));select.add(new Option('บันทึกเสนอ',stamp.id));
      select.onchange=()=>{selectStamp($410(select.value));$410('locate411').click()};
      box.prepend(select);select.id='stampPick450';
    }
    const button=document.createElement('button');button.className='b411 compose450';button.innerHTML=icon411('pen')+title;
    box.prepend(button);
    button.onclick=async()=>{
      if(text.classList.contains('hide'))return openHandwritingPad();
      selectStamp(stamp);
      const choices=[...stamp.querySelectorAll('input[type="checkbox"],input[type="radio"]')];
      const phrases=act==='ธุรการ'?['เพื่อโปรดทราบ','เพื่อโปรดพิจารณา','เพื่อโปรดพิจารณาสั่งการ']:['ทราบ','มอบผู้เกี่ยวข้องดำเนินการ','แจ้งคณะครูเพื่อทราบ','ดำเนินการตามเสนอ'];
      const result=await Swal.fire({title,showCancelButton:true,confirmButtonColor:'#c41739',confirmButtonText:'วางบนเอกสาร',cancelButtonText:'กลับ',focusConfirm:false,
        html:`<div id="compose450"><p>ขั้นตอนถัดไป · ${escapeHtml(destination450())}</p>
          <div>${choices.map((el,i)=>`<label><input data-idx="${i}" type="${el.type}" name="mirror450" ${el.checked?'checked':''}>${escapeHtml(el.dataset.meta||el.value)}</label>`).join('')}</div>
          <textarea placeholder="${title}" rows="5" aria-label="${title}">${escapeHtml(text.value)}</textarea>
          <div>${phrases.map(s=>`<button type="button">${s}</button>`).join('')}</div>
          <small>ตรวจข้อความบนตราอีกครั้งก่อนบันทึก</small></div>`,
        didOpen:()=>{
          const host=$410('compose450'),field=host.querySelector('textarea');
          host.querySelectorAll('button').forEach(b=>b.onclick=()=>{
            field.setRangeText(b.textContent,field.selectionStart,field.selectionEnd,'end');field.focus();
          });
        },
        preConfirm:()=>({message:$410('compose450').querySelector('textarea').value,checked:[...$410('compose450').querySelectorAll('input')].map(el=>el.checked)})
      });
      if(!result.isConfirmed||!stamp.isConnected)return;
      text.value=result.value.message;text.dispatchEvent(new Event('input',{bubbles:true}));
      choices.forEach((el,i)=>{el.checked=result.value.checked[i];el.dispatchEvent(new Event('change',{bubbles:true}))});
      refreshStampBounds(stamp);setStampScale(stamp,+stamp.dataset.scale);snapStampIntoPage(stamp,false);
      selectStamp(stamp);stamp.scrollIntoView({block:'center',inline:'nearest'});
    };
  }
  async function approveStamp450(admin){
    const doc=state.currentDoc,meta=collectStampMeta();
    const clipped=[...document.querySelectorAll('.draggable-stamp textarea:not(.hide)')].some(t=>t.value&&t.scrollHeight>t.clientHeight+2);
    const result=await Swal.fire({
      title:admin?'ตรวจการแก้ไขตรา':'ตรวจสอบก่อนส่งต่อ',
      html:`<div class="review411"><b>${escapeHtml(doc.recvNo)}</b><div>${escapeHtml(doc.subject)}</div>
        <p>ขั้นตอนถัดไป · ${escapeHtml(destination450())}</p>
        <div>ตรา ${meta.placements.length} จุด · หน้า ${meta.placements.map(t=>t.page).join(' / ')}</div>
        <div>${escapeHtml([...meta.options,meta.department].filter(Boolean).join(' · '))}</div>
        <div style="white-space:pre-wrap">${escapeHtml(meta.handwriting?'มีข้อสั่งการลายมือ':meta.text)}</div>
        ${clipped?'<b>ข้อความอาจเกินกรอบ โปรดตรวจดูตัวอย่างก่อนส่ง</b>':''}</div>`,
      showCancelButton:true,focusCancel:true,confirmButtonColor:'#c41739',confirmButtonText:admin?'บันทึกการแก้ไข':'บันทึกและส่งต่อ',cancelButtonText:'กลับไปตรวจ'
    });
    return result.isConfirmed&&state.currentDoc===doc;
  }


  async function embedStamp492_(pdf,canvas){
    if(!canvas.toBlob)return pdf.embedPng(canvas.toDataURL('image/png'));
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png)throw Error('ไม่สามารถสร้างภาพตราได้');
    return pdf.embedPng(await png.arrayBuffer());
  }

  async function encodePdf492_(pdf){
    const bytes=await pdf.save();
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(new Blob([bytes],{type:'application/pdf'}));
    });
  }

  async function saveAndStamp() {
    const adminEditOnly=state.currentPermissions?.adminEditOnly===true;
    if(!await approveStamp450(adminEditOnly))return;
    const saveStart492=performance.now();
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
        const image = await embedStamp492_(pdfDoc,capture);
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

      if (typeof renderDirectorInkIntoPdfDoc496_ === 'function') {
        renderDirectorInkIntoPdfDoc496_(pdfDoc);
        saveDirectorInkSilent496_().catch(() => {});
      }

      const base64 = await encodePdf492_(pdfDoc);
      const stampMeta = collectStampMeta();
      metric410('stamp.prepare',saveStart492);
      const saveToken492=state.token,saveId492=state.currentDoc.docId;
      const result = await gasCall('saveStampedDocument', saveToken492, {
        docId: state.currentDoc.docId,
        expectedFileId: state.currentDoc.currentFileId,
        base64,
        stampMeta,
      });
      if(saveToken492!==state.token)return;
      quickPdfCache.delete(saveId492);
      metric410('stamp.saved',saveStart492);
      if(state.currentDoc?.docId===saveId492)closeWorkspace();
      void loadDashboard(true).catch(()=>{
        if(saveToken492===state.token)Swal.fire('บันทึกตราแล้ว','กรุณารีเฟรชทะเบียนเพื่อดูสถานะล่าสุด','warning');
      });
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


  function dispatchMarkup(){
    return `<aside id="dispatch-panel" class="d411">
      <div class="dhead411"><strong>${icon411('send')} จ่ายหนังสือ</strong>
        ${button411('dispatch-jump-document','file','ไปที่เอกสาร','ดูเอกสาร')}</div>
      <div class="dscroll411">
        <h3>รูปแบบการส่ง</h3>
        <div class="choices411">${[
          ['ทุกคน','ส่งให้ทุกคน','people'],['บางคน','ส่งให้บางคน','person'],
          ['เวียนคณะครู','เวียนคณะครู','circle'],['ประชาสัมพันธ์ครู','ประชาสัมพันธ์ครู','news'],['ยุติเรื่อง','ยุติเรื่อง','archive']
        ].map(([value,text,key])=>`<label>${icon411(key)}<span>${text}</span><input type="radio" name="dispatch-type" value="${value}"></label>`).join('')}</div>
        <section id="dispatch-users" class="hide">
          <h3>เลือกผู้รับ</h3>
          <input id="findRecipient410" type="search" aria-label="ค้นหาผู้รับ" placeholder="ค้นหาชื่อหรือกลุ่มงาน">
          <div id="dispatch-user-grid"></div><small id="empty411" hidden>ไม่พบรายชื่อที่ค้นหา</small>
        </section>
        <section id="dispatch-priority" class="hide">
          <h3>ความเร่งด่วน</h3>
          <div class="pri411"><label><input type="radio" name="dispatch-priority" value="ปกติ" checked>ปกติ</label><label><input type="radio" name="dispatch-priority" value="ด่วน">ด่วน</label></div>
          <small id="color411"></small>
        </section>
        <div id="ack-box-instruction" class="hide"><span>ตรวจตำแหน่งกล่อง “ทราบ” ก่อนส่ง</span>
          ${button411('checkBox411','pin','ดูตำแหน่งกล่องทราบ','ดูตำแหน่งกล่อง')}</div>
      </div>
      <div class="foot411"><strong id="count410" aria-live="polite">กำลังโหลดรายชื่อ…</strong>
        <button type="button" disabled id="dispatch-submit">${icon411('send')}ตรวจสอบและส่งเรื่อง</button></div>
      </aside>${button411('panelToggle411','people','เปิดหรือปิดแผงจ่ายหนังสือ','จ่ายหนังสือ','solid411')}`;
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
    if(state.selectedStamp===box)state.selectedStamp=null;
    if (box) box.remove();
    state.stampsInitialized = false;
  }


  function acknowledgementRecipientCapacity_() {
    const type = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
    const users = eligible411();
    if(type==='บางคน')return document.querySelectorAll('.dispatch-user:checked').length;
    if(type==='ประชาสัมพันธ์ครู')return users.filter(user=>user.role==='ครู').length;
    return type==='ทุกคน'||type==='เวียนคณะครู'?users.length:0;
  }

  function eligible411(){
    return (state.allUsers||[]).filter(u=>['ครู','ธุรการ','รองผู้อำนวยการ','ผู้อำนวยการ'].includes(u.role));
  }

  function placeAcknowledgementBoxBottomLeft_(){
    anchor410($410('acknowledgement-box-stamp'),0,'bottom');
  }

  function ensureAcknowledgementBox() {
    const selected = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
    const instruction = document.getElementById('ack-box-instruction');count410();

    if (!selected || selected === 'ยุติเรื่อง'|| !acknowledgementRecipientCapacity_()) {
      removeAcknowledgementBox();
      instruction?.classList.add('hide');
      return;
    }

    instruction?.classList.remove('hide');
    const capacity = acknowledgementRecipientCapacity_();
    const existing = document.getElementById('acknowledgement-box-stamp');

    // ถ้าจำนวนผู้รับเปลี่ยน ให้สร้าง slot ใหม่ให้ตรงกับจำนวนจริง
    if (existing && Number(existing.dataset.ackCapacity || 0) === capacity) {
      return;
    }
    const previousPlacement = existing ? captureStampPlacements().filter(p => p.id === existing.id) : [];
    const previousScale = existing ? Number(existing.dataset.scale || 1) : 1;
    if (existing){savePlacement410();removeAcknowledgementBox();}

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

    const prior=savedPosition410()||previousPlacement[0];
    if(prior){
      setStampScale(box,prior.scale||previousScale);
      if(prior.anchor==='bottom')anchor410(box,prior.pageIndex,'bottom');
      else restoreStampPlacements([prior]);
    }else placeAcknowledgementBoxBottomLeft_();
    selectStamp(box);savePlacement410();
  }

  async function prepareTelegramDispatchImages(info) {
    await window.wmkEnsureLibraries(['pdfjs']);
    const docId=state.currentDoc?.docId;
    if(!docId || !state.originalPdfBase64) return [];
    const pdf=state.currentPdf;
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
    const viewport=state.pdfPageViews[pageIndex].viewport;
    const box=pdfRect410(stampRect,pageRect,viewport);
    const slots=[...stamp.querySelectorAll('.ack-signature-target')].map(target=>({
      slot:+target.dataset.ackTarget,pageIndex,...pdfRect410(target.getBoundingClientRect(),pageRect,viewport)
    }));
    const capture=await captureStampAtNativeResolution(stamp,Math.min(6,Math.sqrt(12000000/(stamp.dataset.baseWidth*stamp.dataset.baseHeight))));
    const image=await embedStamp492_(pdfDoc,capture);
    page.drawImage(image,{x:box.x,y:box.y,width:box.width,height:box.height,rotate:PDFLib.degrees(box.angle)});
    return {base64:await encodePdf492_(pdfDoc),acknowledgementBox:{pageIndex,capacity:slots.length,slots,box}};
  }

  async function loadDispatchUsers(users) {
    const ws=$410('workspace-view');

    if(!ws?.isConnected)return;
    state.allUsers=users;
    const grid = document.getElementById('dispatch-user-grid');
    if(!grid)return;
    count410();
    $410('findRecipient410').oninput=debounce_(e=>{
      if(!grid.isConnected)return;
      const term=e.target.value.trim().toLowerCase();
      grid.querySelectorAll('label').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(term));
      $410('empty411').hidden=!!grid.querySelector('label:not([hidden])');
    },110);
    const deliverableUsers=eligible411();
    grid.innerHTML = deliverableUsers.map((user) => `<label class="bg-white border rounded-lg p-3 flex gap-2 ${user.signatureConfigured ? '' : 'dispatch-user-no-signature'}"><input type="checkbox" class="dispatch-user" value="${escapeHtml(user.userId)}"><span><b>${escapeHtml(user.name)}</b><br><small>${escapeHtml(user.role)}${user.department ? ' • ' + escapeHtml(user.department) : ''}</small>${user.signatureConfigured ? '' : '<br><small class="text-red-600">ยังไม่มีลายเซ็น</small>'}</span></label>`).join('');
    document.querySelectorAll('.dispatch-user').forEach((checkbox) => checkbox.onchange = ensureAcknowledgementBox);
    if (document.querySelector('input[name="dispatch-type"]:checked')) {
      ensureAcknowledgementBox();
    }
  }

  function initializeDispatch() {
    const refreshDispatchUi = () => {
      const type = document.querySelector('input[name="dispatch-type"]:checked')?.value || '';
      document.getElementById('dispatch-users')?.classList.toggle('hide', type !== 'บางคน');
      document.getElementById('dispatch-priority')?.classList.toggle('hide', !type || type === 'ยุติเรื่อง');
      ensureAcknowledgementBox();

      const urgent=document.querySelector('input[name="dispatch-priority"]:checked')?.value==='ด่วน';
      $410('color411').textContent='ปุ่มรับทราบสี'+(type==='เวียนคณะครู'?(urgent?'แดง–ม่วง':'แดง'):(urgent?'ม่วง':'เหลือง'));
      if(type&&type!=='ยุติเรื่อง'&&type!=='บางคน'&&!acknowledgementRecipientCapacity_())$410('count410').textContent='ไม่พบผู้รับในกลุ่มนี้';
    };
    document.querySelectorAll('input[name="dispatch-type"],input[name="dispatch-priority"]').forEach(radio=>radio.onchange=refreshDispatchUi);
    const ws=$410('workspace-view');
    $410('dispatch-jump-document').onclick=()=>{
      ws.classList.remove('panel411');
      $410('pdf-scroll-area').scrollTop=0;
    };
    $410('checkBox411').onclick=()=>{ws.classList.remove('panel411');$410('locate411').click()};
    $410('dispatch-submit').onclick = ()=>busy411(ws,async()=>{
      const selected = document.querySelector('input[name="dispatch-type"]:checked');
      if (!selected) { Swal.fire('แจ้งเตือน', 'กรุณาเลือกรูปแบบการส่งเรื่อง', 'warning'); return; }
      const userIds = selected.value==='บางคน'?[...document.querySelectorAll('.dispatch-user:checked')].map(input=>input.value):[];
      if (selected.value === 'บางคน' && !userIds.length) {
        Swal.fire('แจ้งเตือน', 'กรุณาเลือกผู้รับอย่างน้อย 1 คน', 'warning');
        return;
      }
      const priority = document.querySelector('input[name="dispatch-priority"]:checked')?.value || 'ปกติ';
      const finish=selected.value==='ยุติเรื่อง';
      const stamp=$410('acknowledgement-box-stamp'),count=acknowledgementRecipientCapacity_();
      if(!finish&&(!count||!stamp||+stamp.dataset.ackCapacity!==count))return;
      const recipients=eligible411().filter(u=>!finish&&(selected.value==='บางคน'?userIds.includes(String(u.userId)):selected.value!=='ประชาสัมพันธ์ครู'||u.role==='ครู'));
      const doc=state.currentDoc;
      const review=await Swal.fire({
        title:finish?'ยืนยันยุติเรื่อง':'ตรวจสอบก่อนส่ง',
        html:`<div class="review411"><b>เลขรับ ${escapeHtml(doc.recvNo)}</b>
          <div>${escapeHtml(doc.subject)}</div>
          ${finish?'<p>เก็บหนังสือเข้าแฟ้มโดยไม่ส่งต่อ</p>':`<p>${escapeHtml(selected.value)} · ${escapeHtml(priority)} · กล่องทราบหน้า ${+stamp.dataset.pageIndex+1}</p>
          <strong>ผู้รับ ${count} คน</strong><ol>${recipients.map(u=>`<li>${escapeHtml(u.name)} <small>${escapeHtml(u.role)}</small></li>`).join('')}</ol>`}</div>`,
        showCancelButton:true,focusCancel:true,confirmButtonColor:'#c41739',
        confirmButtonText:finish?'ยุติเรื่องและเก็บเข้าแฟ้ม':'ยืนยันส่งหนังสือ',cancelButtonText:'กลับไปแก้ไข'
      });
      if(!review.isConfirmed||!ws.isConnected||state.currentDoc!==doc)return;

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
            const stampInfo = await gasCall('getTelegramDispatchStampPage', state.token, state.currentDoc.docId);
            telegramImages=await prepareTelegramDispatchImages(stampInfo);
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
        try{sessionStorage.removeItem(positionKey410());}catch(_){}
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
    });
  }


  function closeWorkspace() {
    $410('workspace-view')?.dispose411?.();
    state.pdfRenderGeneration = (state.pdfRenderGeneration || 0) + 1;
    state.pdfPageObserver?.disconnect();
    state.pdfPageObserver = null;
    state.currentPdf?.destroy?.().catch(() => {});
    document.querySelectorAll('.draggable-stamp').forEach((stamp) => {
      if (stamp._stampResizeObserver) stamp._stampResizeObserver.disconnect();
    });
    state.pdfPageViews.forEach(v=>{v.task?.cancel();v.canvas.width=0;});
    $410('stamp-tool-menu')?.remove();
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

  // ==================== Director Digital Ink System (v4.9.6+) ====================
  let directorInkState496_ = null;

  function initDirectorInk496_(ws, docId, session, editable) {
    const pagesByNum = new Map();
    const redoByNum = new Map();
    const canvases = new Map();
    let activePage = 1;
    let color = '#1254c0';
    let width = 4;
    let eraser = false;

    directorInkState496_ = { docId, session, pagesByNum, editable };

    const redrawPage = (pageNumber) => {
      const canvas = canvases.get(pageNumber);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      const strokes = pagesByNum.get(pageNumber) || [];
      strokes.forEach((st) => {
        if (!st?.pts?.length) return;
        ctx.save();
        ctx.strokeStyle = st.color || '#1254c0';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (st.pts.length === 1) {
          ctx.fillStyle = st.color || '#1254c0';
          ctx.beginPath();
          ctx.arc(st.pts[0][0] * rect.width, st.pts[0][1] * rect.height, Math.max(1, (st.w || 3) * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else {
          for (let i = 1; i < st.pts.length; i++) {
            const p0 = st.pts[i - 1], p1 = st.pts[i];
            const pressure = Number.isFinite(p1[2]) ? Math.max(0.45, Math.min(1.6, p1[2] * 1.4)) : 1;
            ctx.lineWidth = Math.max(1, (st.w || 3) * pressure * (rect.width / 800));
            ctx.beginPath();
            ctx.moveTo(p0[0] * rect.width, p0[1] * rect.height);
            ctx.lineTo(p1[0] * rect.width, p1[1] * rect.height);
            ctx.stroke();
          }
        }
        ctx.restore();
      });
    };

    const mountPageCanvases = () => {
      const shells = ws.querySelectorAll('.pdf-page-shell');
      shells.forEach((shell, idx) => {
        const pageNumber = Number(shell.dataset.pageIndex ?? idx) + 1;
        if (canvases.has(pageNumber)) {
          redrawPage(pageNumber);
          return;
        }
        const pdfCanvas = shell.querySelector('.pdf-page-canvas');
        if (!pdfCanvas) return;
        if (getComputedStyle(shell).position === 'static') shell.style.position = 'relative';
        const inkCanvas = document.createElement('canvas');
        inkCanvas.className = 'director-ink-canvas496';
        inkCanvas.dataset.pageNumber = String(pageNumber);
        shell.appendChild(inkCanvas);
        canvases.set(pageNumber, inkCanvas);

        if (window.ResizeObserver) {
          const ro = new ResizeObserver(() => redrawPage(pageNumber));
          ro.observe(pdfCanvas);
        }

        if (editable) {
          let currentStroke = null;
          let activePointerId = null;
          const ptFromEvent = (e) => {
            const r = inkCanvas.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
            const y = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
            const p = e.pointerType === 'pen' && e.pressure > 0 ? Number(e.pressure.toFixed(2)) : 0.7;
            return [Number(x.toFixed(4)), Number(y.toFixed(4)), p];
          };
          const eraseNear = (pt) => {
            const list = pagesByNum.get(pageNumber) || [];
            const before = list.length;
            const kept = list.filter(st => !(st.pts || []).some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 0.025));
            if (kept.length !== before) {
              pagesByNum.set(pageNumber, kept);
              redrawPage(pageNumber);
            }
          };

          inkCanvas.addEventListener('pointerdown', (e) => {
            if (!ws.classList.contains('is-ink-mode496')) return;
            if (!e.isPrimary) return;
            e.preventDefault();
            activePage = pageNumber;
            activePointerId = e.pointerId;
            inkCanvas.setPointerCapture(e.pointerId);
            const pt = ptFromEvent(e);
            if (eraser) {
              eraseNear(pt);
              return;
            }
            currentStroke = { color, w: width, pts: [pt] };
            const list = pagesByNum.get(pageNumber) || [];
            list.push(currentStroke);
            pagesByNum.set(pageNumber, list);
            redoByNum.set(pageNumber, []);
            redrawPage(pageNumber);
          });
          inkCanvas.addEventListener('pointermove', (e) => {
            if (activePointerId !== e.pointerId || !ws.classList.contains('is-ink-mode496')) return;
            e.preventDefault();
            const pt = ptFromEvent(e);
            if (eraser) { eraseNear(pt); return; }
            if (!currentStroke) return;
            const last = currentStroke.pts[currentStroke.pts.length - 1];
            if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) >= 0.002) {
              currentStroke.pts.push(pt);
              redrawPage(pageNumber);
            }
          });
          const finish = (e) => {
            if (activePointerId !== e.pointerId) return;
            activePointerId = null;
            currentStroke = null;
          };
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => inkCanvas.addEventListener(ev, finish));
        }
        redrawPage(pageNumber);
      });
    };

    mountPageCanvases();

    // Load saved ink layer from backend
    gasCall('getDirectorInkLayer', session, docId).then((res) => {
      if (!ws.isConnected || state.token !== session) return;
      const pages = res?.pages || {};
      Object.entries(pages).forEach(([p, strokes]) => {
        if (Array.isArray(strokes)) pagesByNum.set(Number(p), strokes);
      });
      canvases.forEach((_, p) => redrawPage(p));
    }).catch(() => {});

    if (!editable) return;
    const tb = ws.querySelector('#director-ink-toolbar-496');
    if (!tb) return;
    const panBtn = tb.querySelector('#ink-mode-pan-496');
    const drawBtn = tb.querySelector('#ink-mode-draw-496');
    const eraserBtn = tb.querySelector('#ink-eraser-496');

    panBtn.onclick = () => {
      ws.classList.remove('is-ink-mode496');
      panBtn.classList.add('is-active');
      drawBtn.classList.remove('is-active');
    };
    drawBtn.onclick = () => {
      ws.classList.add('is-ink-mode496');
      drawBtn.classList.add('is-active');
      panBtn.classList.remove('is-active');
    };
    tb.querySelectorAll('[data-ink-color]').forEach((btn) => {
      btn.onclick = () => {
        eraser = false;
        eraserBtn.classList.remove('is-active');
        color = btn.dataset.inkColor;
        tb.querySelectorAll('[data-ink-color]').forEach(b => b.classList.toggle('is-active', b === btn));
        drawBtn.click();
      };
    });
    tb.querySelector('#ink-width-496').onchange = (e) => { width = Number(e.target.value) || 4; };
    eraserBtn.onclick = () => {
      eraser = !eraser;
      eraserBtn.classList.toggle('is-active', eraser);
      if (eraser) drawBtn.click();
    };
    tb.querySelector('#ink-undo-496').onclick = () => {
      const list = pagesByNum.get(activePage) || [];
      if (!list.length) return;
      const popped = list.pop();
      const redo = redoByNum.get(activePage) || [];
      redo.push(popped);
      redoByNum.set(activePage, redo);
      redrawPage(activePage);
    };
    tb.querySelector('#ink-redo-496').onclick = () => {
      const redo = redoByNum.get(activePage) || [];
      if (!redo.length) return;
      const restored = redo.pop();
      const list = pagesByNum.get(activePage) || [];
      list.push(restored);
      pagesByNum.set(activePage, list);
      redrawPage(activePage);
    };
    tb.querySelector('#ink-clear-496').onclick = () => {
      if (!confirm(`ยืนยันล้างลายมือทั้งหมดในหน้า ${activePage} หรือไม่?`)) return;
      pagesByNum.set(activePage, []);
      redoByNum.set(activePage, []);
      redrawPage(activePage);
    };
    tb.querySelector('#ink-save-496').onclick = async () => {
      loading('กำลังบันทึกลายมือผู้บริหาร...');
      try {
        const res = await saveDirectorInkSilent496_();
        Swal.close();
        Swal.fire('สำเร็จ', `บันทึกลายมือ ${res?.savedPages || 0} หน้าเรียบร้อยแล้ว`, 'success');
      } catch (err) { Swal.close(); showError(err); }
    };
    tb.querySelector('#ink-export-496').onclick = async () => {
      loading('กำลังสร้าง PDF พร้อมลายมือ...');
      try {
        await window.wmkEnsureLibraries(['pdfLib']);
        const pdfDoc = await PDFLib.PDFDocument.load(state.originalPdfBase64);
        renderDirectorInkIntoPdfDoc496_(pdfDoc);
        const bytes = await pdfDoc.save();
        downloadBlob(new Blob([bytes], { type: 'application/pdf' }), buildDocumentDownloadFileName(state.currentDoc).replace(/\.pdf$/i, '') + '-ink.pdf');
        gasCall('exportDirectorInkAudit', session, docId).catch(() => {});
        Swal.close();
      } catch (err) { Swal.close(); showError(err); }
    };
  }

  async function saveDirectorInkSilent496_() {
    if (!directorInkState496_?.editable) return null;
    const pages = {};
    directorInkState496_.pagesByNum.forEach((strokes, pageNum) => {
      pages[pageNum] = strokes;
    });
    return gasCall('saveDirectorInkLayer', directorInkState496_.session, {
      docId: directorInkState496_.docId,
      pages,
    });
  }

  function renderDirectorInkIntoPdfDoc496_(pdfDoc) {
    if (!directorInkState496_?.pagesByNum?.size || !window.PDFLib) return;
    const pdfPages = pdfDoc.getPages();
    const hexRgb = (hex) => {
      const m = String(hex || '#1254c0').replace('#', '');
      const n = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16) || 0x1254c0;
      return PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    };
    directorInkState496_.pagesByNum.forEach((strokes, pageNum) => {
      const pageIdx = pageNum - 1;
      const page = pdfPages[pageIdx];
      const viewport = state.pdfPageViews?.[pageIdx]?.viewport;
      if (!page || !strokes?.length) return;
      const { width: pw, height: ph } = page.getSize();
      strokes.forEach((st) => {
        if (!st?.pts?.length) return;
        const c = hexRgb(st.color);
        const thickness = Math.max(0.8, (st.w || 3) * 0.45);
        for (let i = 1; i < st.pts.length; i++) {
          const p0 = st.pts[i - 1], p1 = st.pts[i];
          const start = viewport
            ? viewport.convertToPdfPoint(p0[0] * viewport.width, p0[1] * viewport.height)
            : [p0[0] * pw, ph - p0[1] * ph];
          const end = viewport
            ? viewport.convertToPdfPoint(p1[0] * viewport.width, p1[1] * viewport.height)
            : [p1[0] * pw, ph - p1[1] * ph];
          page.drawLine({ start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] }, thickness, color: c, opacity: 0.96 });
        }
      });
    });
  }

;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__['pdf-editor'] = true;
