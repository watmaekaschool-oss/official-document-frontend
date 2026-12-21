'use strict';
const stages410=['ลงรับแล้ว','กำลังดำเนินการ','เสร็จสิ้นแล้ว'];
function stage410(d){
  if(d.currentRole==='สิ้นสุด'||d.status?.includes('ยุติเรื่อง')||d.recipientCount>0&&d.ackCount>=d.recipientCount)return stages410[2];
  return d.status==='รอธุรการประทับตรา'?stages410[0]:stages410[1];
}
function date410(d){return d?new Date(d).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Bangkok'}):'—';}
function rail410(){
  const pending=[...new Map([...state.actionDocs,...state.inboxDocs].map(d=>[d.docId,d])).values()];
  pending.sort((a,b)=>Number(!!b.remindedAt)-Number(!!a.remindedAt)||Number(b.priority==='ด่วน')-Number(a.priority==='ด่วน'));
  const links=docs=>docs.slice(0,4).map(d=>`<button data-detail="${escapeHtml(d.docId)}"><small>${escapeHtml(d.recvNo)} · ${date410(d.updatedAt)}</small>${escapeHtml(d.subject)}</button>`).join('')||'<p>ยังไม่มีรายการ</p>';
  const counts=[0,0,0];state.allDocs.forEach(d=>counts[stages410.indexOf(stage410(d))]++);
  return `<aside id="rail410" aria-label="ข้อมูลและการแจ้งเตือน">
    <button id="closeRail410">ปิด ×</button>
    <button id="profile410"><strong>${escapeHtml(state.user.name)}</strong><small>${escapeHtml(state.user.role)} · บัญชีของฉัน ↗</small></button>
    <time id="wmk-clock"></time>
    <section><h3>การแจ้งเตือน <em>${pending.length}</em></h3>
    <p>รอดำเนินการ ${state.actionDocs.length} · รอรับทราบ ${state.inboxDocs.length}</p>${links(pending)}</section>
    <section><h3>สถานะหนังสือรับ</h3>${stages410.map((s,i)=>`<div class="meter410">${s}<b>${counts[i]}</b><progress max="${state.allDocs.length||1}" value="${counts[i]}"></progress></div>`).join('')}</section>
    <section><h3>การเปลี่ยนแปลงล่าสุด</h3>${links(state.allDocs)}</section>
  </aside>`;
}
function mountRail410(){
  const rail=$410('rail410'), toggle=$410('toggleRail410');
  const show=open=>{rail.classList.toggle('visible410',open);toggle.setAttribute('aria-expanded',String(open));};
  toggle.onclick=()=>show(!rail.classList.contains('visible410'));
  $410('closeRail410').onclick=()=>show(false);
  rail.onclick=e=>{const id=e.target.closest('[data-detail]')?.dataset.detail;if(id){show(false);detail410(id);}};
  $410('profile410').onclick=()=>{show(false);openSettingsPanel();};
  if($410('outMenu410'))$410('outMenu410').onclick=openOut410;
}
function office410(title,id){
  const panel=document.createElement('div');
  panel.id=id;panel.className='office410';
  panel.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><header><h2>${escapeHtml(title)}</h2><button aria-label="ปิด">×</button></header><article></article></section>`;
  document.body.append(panel);
  panel.querySelector('header button').onclick=()=>{panel.remove();resumeDashboard406_();};
  panel.querySelector('header button').focus();
  return panel.querySelector('article');
}

  function elapsed450(from,to){
    if(!from||!to)return '—';
    const n=Math.floor((Date.parse(to)-Date.parse(from))/60000);
    if(!Number.isFinite(n)||n<0)return '—';
    return n<1?'น้อยกว่า 1 นาที':[Math.floor(n/1440)+' วัน',Math.floor(n%1440/60)+' ชม.',n%60+' นาที'].filter(v=>!v.startsWith('0 ')).join(' ');
  }
  async function detail410(id){
    const d=findDoc(id);if(!d)return;
    const node=office410('รายละเอียดและเส้นทางหนังสือ','detail410'),token=state.token;
    const mode=d.operationMode||'ปกติ',canEdit=isClericalUser()||isDocumentMaintenanceAdmin();
    const route=mode==='รักษาการ'?'ธุรการ → รองฯ รักษาการ → ธุรการ':mode==='ผู้อำนวยการดำเนินงาน'?'ธุรการ → ผู้อำนวยการ → ธุรการ':'ธุรการ → รองผู้อำนวยการ → ผู้อำนวยการ → ธุรการ';
    const own=userAck450(d),queued=state.actionDocs.some(item=>item.docId===id);
    node.innerHTML=`<div class="trail450"><b>เลขรับ ${escapeHtml(d.recvNo)} · ${escapeHtml(date410(d.createdAt))}</b>
      <h2>${escapeHtml(d.subject)}</h2><p>${escapeHtml(d.fromSender)} · ${escapeHtml(d.documentType||'หนังสือทั่วไป')} · ${escapeHtml(d.priority||'ปกติ')}</p>
      <div class="ref450">เลขที่หนังสือ <strong>${escapeHtml(d.referenceNo||'ยังไม่ระบุ')}</strong>
        ${canEdit?'<button data-x="ref">แก้ไขเลขที่</button>':''}</div>
      <div class="track410">${stages410.map(s=>`<span class="${stage410(d)===s?'current':''}">${s}</span>`).join('')}</div>
      <div class="route450"><strong>${escapeHtml(d.status)}</strong> · ${escapeHtml(d.currentRole||'—')}<br>${route} · ${escapeHtml(d.dispatchType||'ยังไม่จ่าย')}
        <div data-age></div></div>
      <div class="row410"><button data-x="pdf" class="primary410">เปิดอ่าน</button>
      <button data-x="work">${queued?'ดำเนินการ':'เปิดเครื่องมือ PDF'}</button>
      ${d.recipientCount?'<button data-x="people">ติดตามผู้รับ '+(+d.ackCount||0)+'/'+(+d.recipientCount)+'</button>':''}
      ${own&&!own.acknowledgedAt?'<button data-x="sign">ลงชื่อรับทราบ</button>':''}</div>
      <h3>ประวัติการดำเนินงาน</h3><div role="status">กำลังอ่านประวัติ…</div></div>`;
    const close=()=>node.closest('.office410')?.remove();
    node.onclick=async e=>{
      const key=e.target.closest('[data-x]')?.dataset.x;
      if(!key)return;
      if(key==='ref'){
        const r=await Swal.fire({title:'เลขที่หนังสือจากผู้ส่ง',input:'text',inputValue:d.referenceNo||'',inputAttributes:{maxlength:'140'},showCancelButton:true,cancelButtonText:'กลับ',confirmButtonText:'บันทึก'});
        if(!r.isConfirmed||!node.isConnected||state.token!==token)return;
        try{
          await gasCall('saveReference450',token,id,d.referenceNo||'',r.value||'');
          if(token!==state.token)return;
          close();await loadDashboard(true);
        }catch(error){showError(error)}
        return;
      }
      close();
      if(key==='pdf')openQuickDocumentViewer(id);
      if(key==='work')openWorkspace(id,queued);
      if(key==='people')showAckStatus(id);
      if(key==='sign')reviewAck450([id],false);
    };
    const log=node.querySelector('[role=status]');
    const labels={UPLOAD_DOCUMENT:'ลงทะเบียนรับ',MERGE_DOCUMENT_PDF:'รวม PDF',STAMP_AND_FORWARD:'เกษียนและส่งต่อ',DISPATCH_DOCUMENT:'จ่ายหนังสือ',ACKNOWLEDGE_DOCUMENT_WITH_SIGNATURE:'ลงนามรับทราบ',ACKNOWLEDGE_LEGACY_DOCUMENT:'รับทราบ',ACKNOWLEDGE_DOCUMENT:'รับทราบ',UPDATE_DOCUMENT_RECIPIENTS:'แก้ไขผู้รับ',SYSTEM_ADMIN_EDIT_METADATA:'แก้ไขข้อมูล',SYSTEM_ADMIN_EDIT_STAMP:'แก้ไขตรา',UPLOAD_ATTACHMENT:'เพิ่มไฟล์แนบ',REMIND450:'เตือนผู้ที่ยังไม่รับทราบ',REFERENCE450:'แก้ไขเลขที่หนังสือ'};
    try{
      const events=await gasCall('trail450',token,id);
      if(!node.isConnected)return;
      let since=d.status==='รอธุรการประทับตรา'?d.createdAt:null;
      const history=events.map(e=>{
        const step=['STAMP_AND_FORWARD','DISPATCH_DOCUMENT','UPLOAD_DOCUMENT'].includes(e.action);
        const duration=since&&step&&e.action!=='UPLOAD_DOCUMENT'?elapsed450(since,e.at):'';
        if(step)since=e.at;
        return `<li><strong>${escapeHtml(labels[e.action]||e.action)}${e.route?' → '+escapeHtml(e.route):''}</strong>
          <span>${escapeHtml(e.by)}${e.role&&e.role!==e.by?' · '+escapeHtml(e.role):''}</span>
          <small>${date410(e.at)}${duration?' · ใช้เวลา '+duration:''}</small></li>`;
      });
      const waiting=stage410(d)!==stages410[2];
      if(waiting&&since)node.querySelector('[data-age]').textContent='รอในขั้นตอนนี้ '+elapsed450(since,new Date().toISOString());
      log.innerHTML=history.length?'<ol>'+history.reverse().join('')+'</ol>':'ยังไม่มีประวัติ';
    }catch(err){log.textContent=err.message}
  }
  async function remind450(d,button){
    const ids=d.recipients.filter(r=>!r.acknowledgedAt&&r.recipientId).map(r=>r.recipientId);
    if(!ids.length)return;
    const token=state.token;
    const ok=await Swal.fire({title:'เตือนผ่านกล่องงานในระบบ',text:'เลขรับ '+d.recvNo+' · แจ้งเฉพาะผู้ที่ยังไม่รับทราบในเอกสารนี้ สูงสุด '+ids.length+' คน ไม่ส่งเข้ากลุ่ม Telegram',showCancelButton:true,focusCancel:true,confirmButtonText:'ยืนยันแจ้งเตือน',cancelButtonText:'กลับ'});
    if(!ok.isConfirmed||!button.isConnected||token!==state.token||button.disabled)return;
    button.disabled=true;
    try{
      const result=await gasCall('remindPending450',token,d.docId,ids);
      if(state.token!==token)return;
      button.closest('.office410')?.remove();
      await loadDashboard(true);
      Swal.fire('ตรวจสอบแล้ว',result.count?'บันทึกการเตือนในระบบสำหรับ '+result.count+' คน':'ไม่มีผู้รับที่ยังต้องเตือน','success');
    }catch(error){showError(error)}finally{button.disabled=false}
  }

let refreshOut410Job;
async function refreshOut410(){
  const panel=$410('out410');
  if(!panel)return;
  if(refreshOut410Job?.panel===panel){refreshOut410Job.again=true;return;}
  const job=refreshOut410Job={panel};
  const list=$410('outList410'), q=$410('outQuery410'),filter=$410('outFilter410');
  try{
    const docs=await gasCall('listOutgoing410',state.token);
    if(!panel.isConnected)return;
    const paint=()=>{
      const term=q.value.toLowerCase().trim();
      list.innerHTML=docs.map((d,i)=>{
        if(filter.value&&d.status!==filter.value||![d.number,d.destination,d.subject,d.details,d.owner,d.date].join(' ').toLowerCase().includes(term))return '';
        return `<button class="outRow410" data-index="${i}"><small>${escapeHtml(d.number)} · ${escapeHtml(d.date)}</small><strong>${escapeHtml(d.subject)}</strong><span>${escapeHtml(d.destination)} · ${escapeHtml(d.owner)}</span><b>${escapeHtml(d.status)} ↗</b></button>`;
      }).join('')||'<p>ไม่พบหนังสือส่ง</p>';
    };
    q.oninput=debounce_(paint,120);filter.onchange=paint;
    list.onclick=e=>{const b=e.target.closest('[data-index]');if(b)outForm410(docs[b.dataset.index]);};paint();
  }catch(e){list.textContent=e.message;}finally{if(job===refreshOut410Job){refreshOut410Job=null;if(job.again)refreshOut410();}}
}
function openOut410(){
  const a=office410('ทะเบียนหนังสือส่ง','out410');
  a.innerHTML=`<div class="row410"><input type="search" placeholder="ค้นหาเลขที่ เรื่อง หรือปลายทาง" id="outQuery410">
    <select id="outFilter410"><option value="">ทุกสถานะ</option>${stages410.map(s=>'<option>'+s+'</option>').join('')}</select>
    <button id="outRefresh410">รีเฟรช</button>${isClericalUser()||isSystemDocumentAdmin()?'<button id="newOut410" class="primary410">+ ลงทะเบียนส่ง</button>':''}</div>
    <div id="outList410" aria-live="polite"><p class="skeleton410">กำลังโหลดทะเบียน…</p></div>`;
  $410('outRefresh410').onclick=refreshOut410;
  if($410('newOut410'))$410('newOut410').onclick=()=>outForm410({});
  refreshOut410();
}
function outForm410(d){
  const edit=isClericalUser()||isSystemDocumentAdmin();
  const a=office410(d.number||'ลงทะเบียนส่งใหม่','outEdit410');
  const requestId=hex410(crypto.getRandomValues(new Uint8Array(16)));
  a.innerHTML=`<form class="form410"><fieldset ${edit?'':'disabled'}>
    <label>วันที่<input name="date" type="date" required value="${escapeHtml(d.date||bangkokDateParts_(new Date()).key)}"></label>
    <label>ถึง<input name="destination" required maxlength="300" value="${escapeHtml(d.destination)}"></label>
    <label>เรื่อง<input name="subject" required maxlength="500" value="${escapeHtml(d.subject)}"></label>
    <label>รายละเอียด<textarea name="details" maxlength="4000">${escapeHtml(d.details)}</textarea></label>
    <label>สถานะ<select name="status">${stages410.map(s=>`<option ${s===d.status?'selected':''}>${s}</option>`).join('')}</select></label>
    ${edit?'<label>เพิ่ม PDF ได้ครั้งละ 5 ไฟล์ รวม 15 MB<input type="file" multiple accept="application/pdf" name="attachments"></label><button class="primary410">บันทึกหนังสือส่ง</button>':''}
    </fieldset></form><h3>ไฟล์แนบ</h3>${d.files?.map((f,i)=>`<button class="btn" data-file="${i}">↓ ${escapeHtml(f.name)}</button>`).join('')||'ไม่มีไฟล์แนบ'}
    <h3>ประวัติ</h3>${d.history?.slice().reverse().map(e=>`<p>${date410(e.at)} · ${escapeHtml(e.by)} · ${escapeHtml(e.action)} · ${escapeHtml(e.status)}</p>`).join('')||'ยังไม่มีประวัติ'}`;
  a.querySelectorAll('[data-file]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{const f=await gasCall('getOutgoingFile410',state.token,d.id,+b.dataset.file);if(a.isConnected)downloadBase64(f.base64,f.name,f.mimeType);}
    catch(e){showError(e);}finally{b.disabled=false;}
  });
  const form=a.querySelector('form');
  form.onsubmit=async e=>{
    e.preventDefault();const btn=form.querySelector('button');if(!edit||btn.disabled)return;
    const files=[...form.elements.attachments.files];
    if(files.length>5||files.reduce((n,f)=>n+f.size,0)>15728640)return showError(Error('แนบ PDF ได้ 5 ไฟล์ รวมไม่เกิน 15 MB'));
    if(!confirm('ยืนยันบันทึกหนังสือส่งหรือไม่'))return;
    btn.disabled=true;
    try{
      const p=Object.fromEntries(new FormData(form));delete p.attachments;
      p.files=await Promise.all(files.map(f=>new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onerror=()=>reject(Error('อ่านไฟล์ไม่สำเร็จ'));
        reader.onload=()=>resolve({name:f.name,mime:f.type,data:reader.result.split(',')[1]});
        reader.readAsDataURL(f);
      })));
      if(!a.isConnected)return;
      const saved=await gasCall('saveOutgoing410',state.token,{...p,id:d.id||'',updatedAt:d.updatedAt||'',requestId});
      if(!a.isConnected)return;
      $410('outEdit410').remove();notifyDashboardChange_();refreshOut410();
      Swal.fire({title:'บันทึกแล้ว',text:saved.number,icon:'success'});
    }catch(err){showError(err);}finally{btn.disabled=false;}
  };
}
async function loginSettings410(content){
  const labels={SCHOOL_NAME:'ชื่อโรงเรียน',SYSTEM_NAME:'ชื่อระบบ',WELCOME_TEXT:'ข้อความต้อนรับ',ANNOUNCEMENT:'ประกาศ',SUPPORT_CONTACT:'ติดต่อผู้ดูแล',VIDEO_ENABLED:'เปิดวิดีโอ',VIDEO_MUTED:'ปิดเสียง',VIDEO_LOOP:'เล่นซ้ำ',SHOW_CLOCK:'นาฬิกา',SHOW_SYSTEM_STATUS:'สถานะระบบ',SHOW_ANNOUNCEMENT:'แสดงประกาศ',LOGIN_LOGO_FILE_ID:'ตราโรงเรียน',LOGIN_VIDEO_FILE_ID:'วิดีโอ MP4',LOGIN_POSTER_FILE_ID:'ภาพสำรอง',LOGIN_FAVICON_FILE_ID:'ไอคอนแท็บ'};
  content.innerHTML='<p class="skeleton410">กำลังโหลดการตั้งค่า…</p>';
  const node=content.firstChild;
  try{
    const data=await gasCall('getLoginAdmin',state.token);
    if(!node.isConnected)return;
    content.innerHTML=`<h2>หน้าเข้าสู่ระบบ</h2><form class="form410">
      <p>ข้อมูลและสื่อจะแสดงก่อนเข้าสู่ระบบ ใช้เฉพาะสื่อประชาสัมพันธ์</p>
      ${Object.entries(labels).map(([k,title])=>{
        const v=data[k],video=k.includes('VIDEO'),size=video?'12 MB':k.includes('FAVICON')?'256 KB':'2 MB';
        if(k.endsWith('_FILE_ID'))return `<div><label>${title} · ${size}<input type="file" name="${k}" accept="${video?'video/mp4':'image/png,image/jpeg,image/webp'}"></label>${v?`<label><input type="checkbox" name="remove_${k}" value="yes"> ยกเลิกการแสดงไฟล์เดิม</label>`:''}</div>`;
        return typeof v==='boolean'?`<label><input type="checkbox" value="yes" name="${k}" ${v?'checked':''}> ${title}</label>`:`<label>${title}<input maxlength="500" name="${k}" value="${escapeHtml(v)}" ${k.endsWith('_NAME')?'required':''}></label>`;
      }).join('')}<input type="hidden" name="sessionToken"><button class="primary410">บันทึกการตั้งค่า</button></form>`;
    const form=content.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();const b=form.querySelector('button');
      if(b.disabled||!confirm('ยืนยันการแสดงข้อมูลและสื่อเหล่านี้ต่อผู้ที่ยังไม่ได้เข้าสู่ระบบหรือไม่'))return;
      b.disabled=true;form.elements.sessionToken.value=state.token;
      try{
        await gasCall('saveLoginAdmin',form);
        if(form.isConnected){Swal.fire('บันทึกแล้ว','ตรวจสอบผลเมื่อเปิดหน้าเข้าสู่ระบบ','success');loginSettings410(content);}
      }catch(err){showError(err);}finally{b.disabled=false;form.elements.sessionToken.value='';}
    };
  }catch(err){if(node.isConnected)content.textContent=err.message;}
}
window.__WMK_MODULE_READY__.office=true;
