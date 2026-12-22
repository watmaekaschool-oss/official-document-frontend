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
    <section class="overview451">
      <h3>สถานะหนังสือรับ <small>${fmt450(state.allDocs.length)} ฉบับ</small></h3>
      <div class="strip451" aria-hidden="true">${counts.map((n,i)=>`<i class="tone451-${i}" style="flex-grow:${n}"></i>`).join('')}</div>
      ${stages410.map((s,i)=>`<button type="button" class="stat451 tone451-${i}" data-stage451="${i}" title="ดูหนังสือที่${s}">
        <i>${glyph450(['inbox','action','acknowledged'][i])}</i><span>${s}</span><strong>${fmt450(counts[i])}</strong><small>${state.allDocs.length?Number((counts[i]*100/state.allDocs.length).toFixed(1)):0}%</small>
      </button>`).join('')}
    </section>
    <section><h3>การแจ้งเตือน <em>${pending.length}</em></h3>
    <p>รอดำเนินการ ${state.actionDocs.length} · รอรับทราบ ${state.inboxDocs.length}</p>${links(pending)}</section>
    <section><h3>การเปลี่ยนแปลงล่าสุด</h3>${links(state.allDocs)}</section>
  </aside>`;
}
function mountRail410(){
  const rail=$410('rail410'), toggle=$410('toggleRail410');
  const show=open=>{rail.classList.toggle('visible410',open);toggle.setAttribute('aria-expanded',String(open));};
  toggle.onclick=()=>show(!rail.classList.contains('visible410'));
  $410('closeRail410').onclick=()=>show(false);
  rail.onclick=e=>{
    const status=e.target.closest('[data-stage451]');
    if(status){show(false);filterRegister451(stages410[Number(status.dataset.stage451)]);return;}
    const id=e.target.closest('[data-detail]')?.dataset.detail;if(id){show(false);detail410(id);}};
  $410('profile410').onclick=()=>{show(false);window.wmkRunModule410('settings',()=>openSettingsPanel()).catch(()=>{});};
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
      <p>${d.due49?'กำหนด '+escapeHtml(deskTools49.date(d.due49)):'ยังไม่กำหนดวัน'}
      ${['ธุรการ','รองผู้อำนวยการ','ผู้อำนวยการ'].includes(normalizedRoleKey())?'<button class="primary410" data-x="due">กำหนดวัน</button>':''}</p>
      <h3>ประวัติการดำเนินงาน</h3><div role="status">กำลังอ่านประวัติ…</div></div>`;
    const close=()=>node.closest('.office410')?.remove();
    let warmTimer=null;
    const warmPdfIntent=e=>{
      const key=e.target.closest('[data-x]')?.dataset.x;
      if(!['pdf','work'].includes(key))return;
      clearTimeout(warmTimer);
      warmTimer=setTimeout(()=>{
        window.wmkEnsureModules410?.([key==='work'?'pdf-editor':'notifications']).catch(()=>{});
        prefetchDocumentFile_(id,key==='work');
      },100);
    };
    node.addEventListener('pointerover',warmPdfIntent);
    node.addEventListener('pointerdown',e=>{const key=e.target.closest('[data-x]')?.dataset.x;if(['pdf','work'].includes(key)){clearTimeout(warmTimer);window.wmkEnsureModules410?.([key==='work'?'pdf-editor':'notifications']).catch(()=>{});prefetchDocumentFile_(id,key==='work');}},{passive:true});
    node.onclick=async e=>{
      const key=e.target.closest('[data-x]')?.dataset.x;
      if(!key)return;
      if(key==='due')return deskTools49.due(d,()=>{close();detail410(id)});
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
      if(['pdf','work','sign'].includes(key))document.getElementById('tracking49')?.remove();
      if(key==='pdf')window.wmkRunModule410('notifications',()=>openQuickDocumentViewer(id)).catch(()=>{});
      if(key==='work')window.wmkRunModule410('pdf-editor',()=>openWorkspace(id,queued)).catch(()=>{});
      if(key==='people')window.wmkRunModule410('notifications',()=>showAckStatus(id)).catch(()=>{});
      if(key==='sign')reviewAck450([id],false);
    };
    const log=node.querySelector('[role=status]');
    const labels={DUE49:'แก้ไขกำหนด',UPLOAD_DOCUMENT:'ลงทะเบียนรับ',MERGE_DOCUMENT_PDF:'รวม PDF',STAMP_AND_FORWARD:'เกษียนและส่งต่อ',DISPATCH_DOCUMENT:'จ่ายหนังสือ',ACKNOWLEDGE_DOCUMENT_WITH_SIGNATURE:'ลงนามรับทราบ',ACKNOWLEDGE_LEGACY_DOCUMENT:'รับทราบ',ACKNOWLEDGE_DOCUMENT:'รับทราบ',UPDATE_DOCUMENT_RECIPIENTS:'แก้ไขผู้รับ',SYSTEM_ADMIN_EDIT_METADATA:'แก้ไขข้อมูล',SYSTEM_ADMIN_EDIT_STAMP:'แก้ไขตรา',UPLOAD_ATTACHMENT:'เพิ่มไฟล์แนบ',REMIND450:'เตือนผู้ที่ยังไม่รับทราบ',REFERENCE450:'แก้ไขเลขที่หนังสือ'};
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
    const token=state.token;
    let details;
    try{details=await ensureDocumentDetails_(d.docId);}catch(error){showError(error);return;}
    if(token!==state.token||!button.isConnected)return;
    const ids=(details.recipients||[]).filter(r=>!r.acknowledgedAt&&r.recipientId).map(r=>r.recipientId);
    if(!ids.length)return;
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

async function loginSettings410(content){
  const labels={SCHOOL_NAME:'ชื่อโรงเรียน',SYSTEM_NAME:'ชื่อระบบ',WELCOME_TEXT:'ข้อความต้อนรับ',ANNOUNCEMENT:'ประกาศ',SUPPORT_CONTACT:'ติดต่อผู้ดูแล',VIDEO_ENABLED:'เปิดวิดีโอ',VIDEO_MUTED:'ปิดเสียง',VIDEO_LOOP:'เล่นซ้ำ',SHOW_CLOCK:'นาฬิกา',SHOW_SYSTEM_STATUS:'สถานะระบบ',SHOW_ANNOUNCEMENT:'แสดงประกาศ',LOGIN_LOGO_FILE_ID:'ตราโรงเรียน',LOGIN_VIDEO_FILE_ID:'วิดีโอ MP4',LOGIN_POSTER_FILE_ID:'ภาพสำรอง',LOGIN_FAVICON_FILE_ID:'ไอคอนแท็บ'};
  content.innerHTML='<p class="skeleton410">กำลังโหลดการตั้งค่า…</p>';
  const node=content.firstChild;
  try{
    const data=await gasCall('getLoginAdmin',state.token);
    if(!node.isConnected)return;
    content.innerHTML=`<h2>หน้าเข้าสู่ระบบ</h2><form class="form410" id="loginMedia492">
      <p>ข้อมูลและสื่อจะแสดงก่อนเข้าสู่ระบบ ใช้เฉพาะสื่อประชาสัมพันธ์</p>
      ${Object.entries(labels).map(([k,title])=>{
        const v=data[k],video=k.includes('VIDEO'),size=video?'12 MB':k.includes('FAVICON')?'256 KB':'2 MB';
        if(k.endsWith('_FILE_ID'))return `<div><label>${title} · ${size}<input type="file" name="${k}" accept="${video?'video/mp4':'image/png,image/jpeg,image/webp'}"></label>${v?`<label><input type="checkbox" name="remove_${k}" value="yes"> ยกเลิกการแสดงไฟล์เดิม</label>`:''}</div>`;
        return typeof v==='boolean'?`<label><input type="checkbox" value="yes" name="${k}" ${v?'checked':''}> ${title}</label>`:`<label>${title}<input maxlength="500" name="${k}" value="${escapeHtml(v)}" ${k.endsWith('_NAME')?'required':''}></label>`;
      }).join('')}<input type="hidden" name="sessionToken"><button class="primary410">บันทึกการตั้งค่า</button></form>`;
    const form=content.querySelector('#loginMedia492');
    const input=form.elements.LOGIN_VIDEO_FILE_ID;
    const preview=document.createElement('video'),note=document.createElement('p');
    preview.id='loginPreview492';preview.controls=true;preview.playsInline=true;preview.muted=true;preview.hidden=true;
    note.textContent='เลือก MP4 ไม่เกิน 12 MB เพื่อดูตัวอย่างก่อนบันทึก แนะนำ H.264';
    input.closest('div').append(note,preview);
    let objectUrl='';
    const releaseVideo=()=>{
      if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl='';}
      preview.pause();preview.removeAttribute('src');preview.hidden=true;
    };
    const watcher=new MutationObserver(()=>{if(!form.isConnected){watcher.disconnect();releaseVideo();}});
    watcher.observe(document.body,{childList:true,subtree:true});
    input.onchange=()=>{
      releaseVideo();input.setCustomValidity('');note.textContent='';
      const f=input.files[0];if(!f)return;
      if(!f.size||f.type!=='video/mp4'||f.size>12*1048576){
        note.textContent='กรุณาเลือกไฟล์ MP4 ขนาดไม่เกิน 12 MB';input.setCustomValidity(note.textContent);input.reportValidity();return;
      }
      note.textContent=f.name+' · '+(f.size/1048576).toFixed(2)+' MB';
      form.elements.VIDEO_ENABLED.checked=true;
      if(form.elements.remove_LOGIN_VIDEO_FILE_ID)form.elements.remove_LOGIN_VIDEO_FILE_ID.checked=false;
      preview.onerror=()=>{if(objectUrl)note.textContent='เล่นคลิปนี้ไม่ได้ กรุณาตรวจไฟล์ MP4 และลองเข้ารหัสแบบ H.264';};
      preview.src=objectUrl=URL.createObjectURL(f);preview.hidden=false;
    };
    form.onsubmit=async e=>{
      e.preventDefault();const b=form.querySelector('button');
      if(!form.reportValidity())return;
      if(b.disabled||!confirm('ยืนยันการแสดงข้อมูลและสื่อเหล่านี้ต่อผู้ที่ยังไม่ได้เข้าสู่ระบบหรือไม่'))return;
      b.disabled=true;form.elements.sessionToken.value=state.token;
      try{
        await gasCall('saveLoginAdmin',form);
        if(form.isConnected){Swal.fire('บันทึกแล้ว','ตรวจสอบผลเมื่อเปิดหน้าเข้าสู่ระบบ','success');loginSettings410(content);}
      }catch(err){showError(err);}finally{b.disabled=false;form.elements.sessionToken.value='';}
    };
  }catch(err){if(node.isConnected)content.textContent=err.message;}
}

const deskTools49=(()=>{
  const h=x=>escapeHtml(String(x??'')),num=n=>Number(n).toLocaleString('th-TH',{maximumFractionDigits:2});
  const defaults={warn:2,high:4,late:7,soon:2,copies:1,unit:.5,hour:8,daily:false,stamp:'โรงเรียนวัดแม่กะ',ink:'#1254c0',border:false,version:''};
  const rule=()=>({...defaults,...state.rules49});
  const key=v=>v?bangkokDateParts_(v)?.key||'':'',today=()=>key(new Date()),diff=(b,a)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
  const date=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+(+s.slice(0,4)+543):'—';
  const start=d=>key(d.createdAt),done=d=>stage410(d)===stages410[2];
  const options=(values,sel)=>values.map(v=>`<option ${v===sel?'selected':''}>${h(v)}</option>`).join('');
  const btn=(id,label,main=false)=>`<button type="button" id="${id}" class="${main?'red49':''}">${label}</button>`;
  const $$=(node,id)=>node.querySelector('#'+id);
  const say=(node,m)=>node.textContent=m;
  const action=async(b,f)=>{
    if(!b||b.disabled)return;
    b.disabled=true;
    try{await f()}catch(e){showError(e)}finally{b.disabled=false}
  };
  function panel(title,id){
    const node=office410(title,id);
    node.className='ops49';node.parentNode.classList.add('large49');return node;
  }
  const labels=['ปกติ','ควรติดตาม','เร่งติดตาม','ค้างดำเนินการ'];
  function grade(n,r){return n>=r.late?3:n>=r.high?2:n>=r.warn?1:0}
  function deadline(d,now,r){
    if(!d.due49||done(d))return '';
    const n=diff(d.due49,now);
    return n<0?'เกินกำหนด '+(-n)+' วัน':n===0?'ครบกำหนดวันนี้':n<=r.soon?'อีก '+n+' วัน':'';
  }
  function alerts(node){
    const now=today(),r=rule(),items=[...new Map([...state.actionDocs,...state.inboxDocs].map(d=>[d.docId,d])).values()].filter(d=>deadline(d,now,r));
    if(!items.length)return;
    const b=document.createElement('button');b.textContent='ใกล้ครบหรือเกินกำหนด '+items.length+' ฉบับ · ดูงานของฉัน';
    b.onclick=()=>track(true);node.append(b);
  }
  async function due(d,after){
    const token=state.token;
    const a=await Swal.fire({title:'กำหนดวันดำเนินการ',text:'เลขรับ '+d.recvNo+' · เว้นว่างเพื่อล้างกำหนด',input:'date',inputValue:d.due49||'',showCancelButton:true,confirmButtonText:'บันทึก',cancelButtonText:'กลับ',confirmButtonColor:'#bc1539'});
    if(!a.isConfirmed||token!==state.token)return;
    try{
      await gasCall('changeDue49',token,d.docId,d.due49||'',a.value||'');
      if(token!==state.token)return;
      await loadDashboard(true);if(state.token===token){
        after();document.getElementById('trackList49')?.dispatchEvent(new Event('refresh49'));
      }
    }catch(e){showError(e)}
  }
  function track(mine=false){
    const token=state.token,teacher=normalizedRoleKey()==='ครู',restricted=teacher||mine;
    const node=panel(restricted?'งานของฉันที่ใกล้ครบหรือเกินกำหนด':'ติดตามหนังสือ','tracking49');
    let team=[],pendingByDoc=new Map(),pendingLoaded=false;
    node.innerHTML=`<div class="line49"><input type="search" id="query49" placeholder="ค้นหาเลขรับ เรื่อง ผู้รับ หรือผู้ดำเนินการ" aria-label="ค้นหางานค้าง">
      <select id="group49" aria-label="ขั้นตอน"><option>ทุกขั้นตอน</option></select>
      <select id="level49" aria-label="ระดับการติดตาม">${options(['ทุกระดับ','ใกล้ครบกำหนด','เกินกำหนด',...labels])}</select>
      ${btn('again49','รีเฟรช')}</div>
      <div id="trackInfo49"></div><div id="trackList49"></div>${btn('moreTrack49','แสดงเพิ่ม')}`;
    const el=id=>$$(node,id);
    let cap=30,rows=[];
    function prepare(){
      if(!pendingLoaded){el('trackList49').textContent='กำลังโหลดข้อมูลผู้รับที่ยังไม่รับทราบ…';return;}
      const r=rule(),now=today(),own=new Set([...state.inboxDocs,...state.actionDocs].map(d=>d.docId));
      rows=[];
      for(const d of state.allDocs){
        if(done(d)||restricted&&(!own.has(d.docId)||!deadline(d,now,r)))continue;
        const step=d.recipientCount?'รอรับทราบ':d.currentRole||d.status||'รอตรวจสอบ';
        const missing=pendingByDoc.get(d.docId)||[];
        const people=missing.length?missing.map(u=>[u.name,key(u.assignedAt)]):[[team.filter(a=>a[0]===step).map(a=>a[1]).join(' / ')||step,key(d.step49)||start(d)]];
        const ages=people.map(a=>a[1]?Math.max(0,diff(now,a[1])):null);
        const age=Math.max(-1,...ages.filter(a=>a!==null));
        rows.push({d,people,ages,age,step,sev:grade(age,r),days:diff(d.due49,now),note:deadline(d,now,r)});
      }
      rows.sort((a,b)=>Number(b.days<0)-Number(a.days<0)||Number(!!b.note)-Number(!!a.note)||b.age-a.age);
      const chosen=el('group49').value;
      el('group49').innerHTML=options(['ทุกขั้นตอน',...new Set(rows.map(o=>o.step))],chosen);
      render();
    }
    function render(){
      const q=normalize450(el('query49').value),status=el('level49').value,role=el('group49').value;
      const list=rows.filter(o=>(role==='ทุกขั้นตอน'||o.step===role)&&(status==='ทุกระดับ'||labels[o.sev]===status||status==='เกินกำหนด'&&o.days<0||status==='ใกล้ครบกำหนด'&&o.days>=0&&o.note)&&(!q||normalize450([o.d.recvNo,o.d.subject,o.d.fromSender,o.d.referenceNo,o.step,...o.people.map(a=>a[0])].join(' ')).includes(q)));
      const r=rule();
      el('trackInfo49').innerHTML=`<div class="mini49"><b>${list.length} ฉบับ</b><span>เกินกำหนด ${list.filter(o=>o.days<0).length}</span><span>ใกล้ครบ ${list.filter(o=>o.note&&o.days>=0).length}</span></div>
        <p>ติดตามเมื่อครบ ${r.warn} / ${r.high} / ${r.late} วันปฏิทิน · นับจากวันมอบหมายหรือวันที่เข้าขั้นตอนล่าสุด หากไม่มีประวัติจะระบุวันที่ใช้แทน</p>`;
      el('trackList49').innerHTML=list.slice(0,cap).map(({d,step,note,days,people,age,ages,sev})=>`<section class="task49" data-key="${h(d.docId)}">
        <div><div class="meta49"><b>${h(d.recvNo)}</b> · ${h(d.status)} <span class="level49 l${sev}">${age<0?'ไม่มีวันที่':labels[sev]+' · '+age+' วัน'}</span></div>
        <strong>${h(d.subject)}</strong><p>${h(step)} · ${people.map(([name,at],i)=>h(name)+(ages[i]===null?' (ไม่มีวันที่)':' ('+ages[i]+' วัน)')).join(' · ')}
        ${!d.step49&&!d.recipientCount?' · นับจากวันรับ':''}</p>
        <div class="${days<0?'redText49':''}">${d.due49?'กำหนด '+date(d.due49):'ยังไม่กำหนดวัน'} ${note?' · '+note:''}</div></div>
        <div class="line49"><button data-act="detail">รายละเอียด</button>
        ${!teacher&&d.recipientCount?'<button data-act="people">ติดตามผู้รับ</button>':''}
        ${!teacher&&!isSystemDocumentAdmin()?'<button data-act="due">กำหนดวัน</button>':''}</div>
      </section>`).join('')||'<p>ไม่มีงานค้างตามเงื่อนไขนี้</p>';
      el('moreTrack49').hidden=list.length<=cap;
    }
    for(const id of ['query49','group49','level49'])el(id).oninput=()=>{cap=30;render()};
    el('moreTrack49').onclick=()=>{cap+=30;render()};
    el('again49').onclick=e=>action(e.currentTarget,async()=>{pendingLoaded=false;await requestDashboard_(false,true);if(!node.isConnected)return;const [list]=await Promise.all([gasCall('getPendingRecipientDetails49',token),window.ensureDashboardAuditMeta_?.()]);if(token!==state.token||!node.isConnected)return;pendingByDoc=new Map();(list||[]).forEach(r=>{if(!pendingByDoc.has(r.docId))pendingByDoc.set(r.docId,[]);pendingByDoc.get(r.docId).push(r)});pendingLoaded=true;prepare()});
    el('trackList49').onclick=e=>{
      const a=e.target.closest('button')?.dataset.act,id=e.target.closest('[data-key]')?.dataset.key;
      if(!a||state.token!==token)return;
      const d=findDoc(id);if(!d)return prepare();
      if(a==='due')return due(d,()=>{});
      if(a==='detail')detail410(id);else window.wmkRunModule410('notifications',()=>showAckStatus(id)).catch(()=>{});
    };
    el('trackList49').addEventListener('refresh49',prepare);
    Promise.all([gasCall('getPendingRecipientDetails49',token),window.ensureDashboardAuditMeta_?.()]).then(([list])=>{if(!node.isConnected||token!==state.token)return;pendingByDoc=new Map();(list||[]).forEach(r=>{if(!pendingByDoc.has(r.docId))pendingByDoc.set(r.docId,[]);pendingByDoc.get(r.docId).push(r)});pendingLoaded=true;prepare()}).catch(error=>{if(!node.isConnected)return;pendingLoaded=true;prepare();showError(error)});
    if(!teacher)gasCall('team49',token).then(v=>{if(node.isConnected&&token===state.token){team=v;prepare()}}).catch(()=>{});
  }
  function report49(docs,pages,r,meta){
    const groups=new Map(),people=new Map(),files=new Set(),times=[],register=[];
    let estimated=0,total=0,unknown=0,completed=0,missing=0;
    const byDoc=meta||{};
    for(const d of docs){
      const sender=d.fromSender||'ไม่ระบุ';
      const g=groups.get(sender)||[sender,0,0,0];groups.set(sender,g);g[1]++;
      const info=byDoc[d.docId]||{recipientCount:d.recipientCount||0,ackCount:d.ackCount||0,latestAckAt:'',people:[],pdfFileIds:[]};
      const complete=done(d);let end=info.closed49||d.closed49||'';
      if(complete&&info.recipientCount>0&&info.ackCount>=info.recipientCount)end=info.latestAckAt||end;
      const elapsed=end&&d.createdAt?(Date.parse(end)-Date.parse(d.createdAt))/3600000:NaN;
      if(complete){g[2]++;completed++;if(Number.isFinite(elapsed)&&elapsed>=0)times.push(elapsed)}else g[3]++;
      for(const u of info.people||[]){
        const id=u.userId||u.name,row=people.get(id)||[u.name||'ไม่ระบุ',0,0,0,0];people.set(id,row);row[1]++;
        if(u.acknowledgedAt)row[2]++;else{row[3]++;missing++;}
        row[4]=Math.round(row[2]*1000/row[1])/10;
      }
      for(const f of [d.currentFileId,...(info.pdfFileIds||[])]){
        if(!f||files.has(f))continue;files.add(f);
        if(!pages[f]){unknown++;continue;}total+=Number(pages[f][0]);if(!pages[f][1])estimated++;
      }
      register.push([d.recvNo,date(start(d)),info.referenceNo||d.referenceNo||'—',d.subject,sender,d.status,d.ackCount+'/'+d.recipientCount,date(info.due49||d.due49)]);
    }
    const avg=times.length?Math.round(times.reduce((a,b)=>a+b,0)*100/times.length)/100:'—';
    return [
      ['สรุปผล',['ตัวชี้วัด','จำนวน','หน่วย'],[['หนังสือรับ',docs.length,'ฉบับ'],['เสร็จสิ้น',completed,'ฉบับ'],['ยังดำเนินการ',docs.length-completed,'ฉบับ'],['ค้างรับทราบ',missing,'รายการ'],['เวลาเฉลี่ยตั้งแต่รับจนจบ',avg,'ชั่วโมง จาก '+times.length+' ฉบับที่มีเวลาครบ'],['หน้าที่นับได้',total,'หน้า รวมไฟล์ประมาณ '+estimated+' ไฟล์'],['ยังไม่นำมาคำนวณ',unknown,'ไฟล์ที่ไม่มีจำนวนหน้า'],['จำนวนชุดที่สมมติต่อฉบับ',r.copies,'ชุด'],['กระดาษที่อาจลดได้',total*r.copies,'แผ่น พิมพ์หน้าเดียว'],['ต้นทุนต่อแผ่น',r.unit,'บาท'],['ค่าใช้จ่ายที่อาจลดได้',Math.round(total*r.copies*r.unit*100)/100,'บาท โดยประมาณ']],[40,17,43]],
      ['ทะเบียนหนังสือรับ',['เลขรับ','วันที่รับ','เลขที่ผู้ส่ง','เรื่อง','จาก','สถานะ','ทราบ','กำหนด'],register,[10,10,11,26,14,13,6,10]],
      ['หน่วยงานผู้ส่ง',['หน่วยงานผู้ส่ง','ทั้งหมด','เสร็จสิ้น','คงค้าง'],[...groups.values()].sort((a,b)=>b[1]-a[1]),[52,16,16,16]],
      ['รับทราบรายบุคคล',['ผู้รับ','ได้รับ','รับทราบ','ค้าง','ร้อยละ'],[...people.values()].sort((a,b)=>b[3]-a[3]),[40,15,15,15,15]]
    ];
  }

  function reports(){
    const node=panel('รายงานสารบรรณ','report49'),token=state.token;
    const time=bangkokDateParts_(new Date());
    const fy=time.year+543+(time.month>=10?1:0);
    const snapshot=state.revision,docs=state.allDocs.slice(),years=docs.map(d=>Number(start(d).slice(0,4))+543);
    const choices=[...new Set([time.year+543,fy,...years,...docs.map(d=>Number(fiscal450(d)))])].filter(n=>n>543).sort((a,b)=>b-a);
    node.innerHTML=`<div class="line49">
      <select id="range49" aria-label="ช่วงรายงาน">${options(['รายเดือน','รายปี','ปีงบประมาณ','ทั้งหมด'])}</select>
      <select id="month49" aria-label="เดือน">${options(Array.from({length:12},(_,i)=>thaiMonthName_(i+1)),thaiMonthName_(time.month))}</select>
      <select id="year49" aria-label="ปี พ.ศ.">${options(choices,time.year+543)}</select>
      ${btn('excel49','Excel ทั้ง 4 ตาราง')+btn('pdf49','PDF')+btn('printBtn49','พิมพ์',true)}</div>
      <div id="export49" role="status">กำลังตรวจดัชนีจำนวนหน้า…</div>
      <div class="line49"><span>ตราโรงเรียน</span><img id="logo49" alt="" hidden><input type="file" id="local49" accept="image/jpeg,image/png" aria-label="เลือกตราสำหรับรายงาน"></div>
      <div class="mini49" id="metrics49"></div><div class="tabs49" id="tabs49"></div><h3 id="period49"></h3>
      <div class="grid49" id="grid49"></div><p>คัดตามวันที่รับ ใช้สถานะปัจจุบัน · เวลาเฉลี่ยใช้การรับทราบครบหรือเวลายุติเรื่อง · กระดาษและค่าใช้จ่ายเป็นค่าประมาณจาก PDF ฉบับปัจจุบันและไฟล์แนบที่มีจำนวนหน้า</p>`;
    const el=id=>$$(node,id);
    let pages={},reportMeta={},index=0,sets=[],period='',logo='',local=false;
    function draw(){
      const mode=el('range49').selectedIndex,y=+el('year49').value,m=el('month49').selectedIndex+1;
      el('month49').hidden=mode!==0;el('year49').hidden=mode===3;
      const list=docs.filter(d=>mode===3||start(d)&&(mode===2?+fiscal450(d)===y:+start(d).slice(0,4)+543===y&&(mode===1||+start(d).slice(5,7)===m)));
      period=mode===3?'ทุกปี':mode===2?'ปีงบประมาณ '+y:mode===1?'ปี พ.ศ. '+y:thaiMonthName_(m)+' '+y;
      sets=report49(sortDocumentsByReceiveNumberDesc(list),pages,rule(),reportMeta);
      el('metrics49').innerHTML=sets[0][2].slice(0,4).map(a=>`<span>${a[0]} <b>${num(a[1])}</b></span>`).join('');
      el('tabs49').innerHTML=sets.map(([name],i)=>`<button data-table="${i}" aria-pressed="${i===index}">${name}</button>`).join('');
      const [title,headers,rows]=sets[index];
      say(el('period49'),title+' · '+period);
      el('grid49').innerHTML=`<table><thead><tr>${headers.map(c=>'<th>'+h(c)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+h(c)+'</td>').join('')+'</tr>').join('')}</tbody></table>${rows.length?'':'<p>ไม่มีข้อมูลในช่วงนี้</p>'}`;
    }
    for(const id of ['range49','month49','year49'])el(id).onchange=()=>{
      if(id==='range49')el('year49').value=el('range49').selectedIndex===2?fy:time.year+543;
      draw();
    };
    el('tabs49').onclick=e=>{if(e.target.dataset.table!=null){index=+e.target.dataset.table;draw()}};
    const setLogo=s=>{logo=s;el('logo49').src=s;el('logo49').hidden=false};
    el('local49').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const src=await image49(f);local=true;setLogo(src)}catch(err){showError(err)}};
    gasCall('getLoginMedia','LOGIN_LOGO_FILE_ID').then(v=>{if(node.isConnected&&!local&&v?.data)setLogo('data:'+v.mime+';base64,'+v.data)}).catch(()=>{});
    const buttons=['excel49','pdf49','printBtn49'].map(id=>el(id));
    buttons.forEach(b=>{
      b.disabled=true;
      b.onclick=async()=>{
        buttons.forEach(t=>t.disabled=true);
        try{
          if(!node.isConnected||token!==state.token)return;
          if(b===buttons[0])xlsx49(sets,period);
          else await publish49(sets[index],period,logo,b===buttons[2],node,token);
        }catch(e){showError(e)}finally{buttons.forEach(t=>t.disabled=false)}
      };
    });
    draw();
    gasCall('reportData49',token).then(v=>{
      if(!node.isConnected||token!==state.token)return;
      if(v.version&&snapshot&&v.version!==snapshot){
        say(el('export49'),'มีการเปลี่ยนแปลงทะเบียน กรุณาปิดรายงาน กดรีเฟรช แล้วเปิดใหม่');return;
      }
      pages=v.pages;reportMeta=v.byDoc||{};draw();buttons.forEach(b=>b.disabled=false);say(el('export49'),'PDF และพิมพ์ใช้ตารางที่เลือก · หากไม่มีตราให้เลือก PNG หรือ JPEG จากเครื่อง');
    }).catch(err=>{if(node.isConnected)say(el('export49'),'อ่านดัชนีไม่ได้ กรุณาเปิดใหม่ก่อนส่งออก')});
  }


  async function image49(file){
    if(!/^image\/(jpeg|png)$/.test(file.type)||!file.size||file.size>1048576)throw Error('เลือกภาพ PNG หรือ JPEG ขนาดไม่เกิน 1 MB');
    const url=await new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>fail(Error('อ่านรูปไม่ได้'));f.readAsDataURL(file)});
    const img=new Image();img.src=url;await img.decode();return url;
  }
  function xlsx49(sets,period){
    // Stored ZIP with inline string cells, no macros or external workbook references.
    const book='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pack='http://schemas.openxmlformats.org/package/2006/relationships';
    const encoding=new TextEncoder(),parts=[],directory=[];
    let offset=0;
    const words=(...fields)=>{
      const buf=new Uint8Array(fields.reduce((a,b)=>a+(Array.isArray(b)?4:2),0)),v=new DataView(buf.buffer);
      let i=0;for(const f of fields)if(Array.isArray(f)){v.setUint32(i,f[0],true);i+=4}else{v.setUint16(i,f,true);i+=2}
      return buf;
    };
    function push(path,xml){
      const bytes=encoding.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml),name=encoding.encode(path);
      let crc=-1;
      for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
      const common=[20,0,0,0,33,[~crc],[bytes.length],[bytes.length],name.length,0];
      const head=words([0x04034b50],...common);
      directory.push(words([0x02014b50],20,...common,0,0,0,[0],[offset]),name);
      parts.push(head,name,bytes);offset+=head.length+name.length+bytes.length;
    }
    const xml=v=>h(String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''));
    const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
    push('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/>${sets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${types}worksheet+xml"/>`).join('')}</Types>`);
    push('_rels/.rels',`<Relationships xmlns="${pack}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    push('xl/workbook.xml',`<workbook xmlns="${book}" xmlns:r="${rel}"><sheets>${sets.map(([n],i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
    push('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${pack}">${sets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`);
    sets.forEach(([title,head,rows,widths],i)=>{
      const list=[['โรงเรียนวัดแม่กะ',title,period],head,...rows];
      const values=list.map((row,j)=>`<row r="${j+1}">${row.map((v,k)=>{
        const pos=String.fromCharCode(65+k)+(j+1);
        return typeof v==='number'?`<c r="${pos}"><v>${v}</v></c>`:`<c r="${pos}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
      }).join('')}</row>`).join('');
      push('xl/worksheets/sheet'+(i+1)+'.xml',`<worksheet xmlns="${book}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((n,k)=>`<col min="${k+1}" max="${k+1}" width="${Math.max(18,n*1.8)}" customWidth="1"/>`).join('')}</cols><sheetData>${values}</sheetData><autoFilter ref="A2:${String.fromCharCode(64+head.length)}${list.length}"/></worksheet>`);
    });
    const n=directory.length/2;
    downloadBlob(new Blob([...parts,...directory,words([0x06054b50],0,0,n,n,[directory.reduce((s,p)=>s+p.length,0)],[offset],0)],{type:types+'sheet'}),'สารบรรณ-'+period+'.xlsx');
  }
  async function publish49([title,head,rows,width],period,src,print,node,token){
    const live=()=>node.isConnected&&state.token===token;
    if(!rows.length)throw Error('ไม่มีข้อมูลในช่วงที่เลือก');
    const logo=new Image();logo.crossOrigin='anonymous';logo.src=src||SCHOOL_LOGO_URL;
    let ok=true;try{await Promise.race([logo.decode(),new Promise((_,bad)=>setTimeout(bad,4000))])}catch(_){ok=false}
    if(!live()||(!ok&&!confirm('โหลดตราโรงเรียนไม่ได้ กดตกลงเพื่อออกเอกสารโดยไม่มีตรา หรือยกเลิกเพื่อเลือกภาพจากเครื่อง')))return;
    if(print){
      const root=document.createElement('div');root.id='print49';
      root.innerHTML=`<style>@page {size:A4 landscape;margin:12mm}</style>${ok?'<img alt="" height="65">':''}<h2>โรงเรียนวัดแม่กะ</h2><h3>${h(title)} · ${h(period)}</h3>`;
      if(ok)root.querySelector('img').src=logo.src;
      root.append(node.querySelector('table').cloneNode(true));document.body.append(root);
      try{if(ok)await root.querySelector('img').decode();if(live())window.print()}finally{root.remove()}
      return;
    }
    await window.wmkEnsureLibraries(['pdfLib']);await document.fonts.ready;
    const pdf=await PDFLib.PDFDocument.create(),canvas=document.createElement('canvas');
    const W=1754,H=1240,left=64,usable=W-left*2;
    canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d'),font='"Noto Sans Thai",Sarabun,sans-serif';
    const set=(sz,w=400)=>{c.font=w+' '+sz+'px '+font;c.textBaseline='top'};
    const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('th',{granularity:'grapheme'}):null;
    function wrap(txt,max){
      let line='';const lines=[];
      for(const part of (seg?seg.segment(String(txt)):String(txt))){
        const ch=part.segment||part;
        if(ch==='\n'||line&&c.measureText(line+ch).width>max){lines.push(line);line=''}
        if(ch!=='\n')line+=ch;
      }
      return lines.concat(line);
    }
    let y=0,page=0;
    const draw=(cells,height,header)=>{
      let x=left;
      cells.forEach((lines,i)=>{
        const w=usable*width[i]/100;
        c.fillStyle=header?'#e7eef6':'white';c.fillRect(x,y,w,height);
        c.strokeStyle='#a6b2c4';c.strokeRect(x,y,w,height);c.fillStyle='#172d43';
        lines.forEach((v,j)=>c.fillText(v,x+9,y+8+j*32));x+=w;
      });y+=height;
    };
    function begin(){
      c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#152840';c.textAlign='center';
      if(ok){const scale=Math.min(102/logo.width,100/logo.height);c.drawImage(logo,left,34,logo.width*scale,logo.height*scale)}
      set(34,700);c.fillText('โรงเรียนวัดแม่กะ',W/2,40);
      set(26,600);c.fillText(title+' · '+period,W/2,92);c.textAlign='left';y=152;
      set(21,700);draw(head.map(v=>[v]),49,true);set(21);
    }
    async function flush(){
      if(!live())throw Error('ยกเลิกการส่งออก');
      c.fillStyle='#4b5970';set(19);c.fillText('ระบบสารบรรณอิเล็กทรอนิกส์   •   '+date(today()),left,H-55);c.fillText('หน้า '+(++page),W-170,H-55);
      const bytes=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
      const image=await pdf.embedJpg(await bytes.arrayBuffer());
      pdf.addPage([842,595]).drawImage(image,{x:0,y:0,width:842,height:595});
      say($$(node,'export49'),'สร้าง PDF หน้า '+page+' …');
    }
    begin();
    for(const row of rows){
      const cells=row.map((v,i)=>wrap(v,usable*width[i]/100-20));
      let lines=Math.max(...cells.map(a=>a.length));
      if(y+lines*32+15>H-80&&y>201){await flush();begin()}
      while(lines){
        const take=Math.min(lines,Math.floor((H-80-y-15)/32));
        if(take<1){await flush();begin();continue}
        draw(cells.map(a=>a.splice(0,take)),take*32+15,false);lines-=take;
      }
    }
    await flush();
    const file=await pdf.save();
    if(live()){downloadBlob(new Blob([file],{type:'application/pdf'}),title+'-'+period+'.pdf');say($$(node,'export49'),'สร้าง PDF แล้ว '+page+' หน้า')}
  }


  function admin(content,section='rules'){
    const token=state.token,system=isSystemDocumentAdmin();
    const pages=[['rules','เกณฑ์และตรารับ'],['health','สถานะระบบ'],['events','ประวัติ'],...(system?[['people','บุคลากรและลายเซ็น'],['backup','สำรองทะเบียน']]:[])];
    content.innerHTML=`<div class="ops49"><h2>ศูนย์ควบคุม</h2><div class="tabs49">${pages.map(([k,v])=>`<button data-key="${k}" aria-pressed="${section===k}">${v}</button>`).join('')}</div><section id="box49"></section></div>`;
    const box=$$(content,'box49'),el=id=>$$(box,id),live=()=>box.isConnected&&token===state.token;
    content.querySelector('.tabs49').onclick=e=>{if(e.target.dataset.key)admin(content,e.target.dataset.key)};
    const rpc=(name,...values)=>gasCall(name,token,...values);
    const field=(n,label,value,opt='')=>`<label>${label}<input name="${n}" value="${h(value)}" ${opt}></label>`;
    const check=(n,label,value)=>`<label class="inline49"><input type="checkbox" name="${n}" ${value?'checked':''}> ${label}</label>`;
    function settings(){
      const r=rule();
      const numeric=(key,label,opt='min="1"')=>field(key,label,r[key],'type="number" required '+opt);
      box.innerHTML=`<form id="policy49"><h3>ติดตามงานตามจำนวนวันปฏิทิน</h3>
      <div class="fields49">${numeric('warn','ควรติดตามเมื่อครบ')+numeric('high','เร่งติดตามเมื่อครบ')+numeric('late','ค้างดำเนินการเมื่อครบ')+numeric('soon','เตือนก่อนครบกำหนด','min="0" max="60"')}</div>
      <h3>สรุปรายวันทาง Telegram</h3>${check('daily','เปิดส่งสรุปไปยังกลุ่มที่ตั้งค่าไว้',r.daily)}
      <div class="line49"><label>ช่วงเวลาประเทศไทย<select name="hour">${Array.from({length:24},(_,i)=>`<option value="${i}" ${i===r.hour?'selected':''}>${String(i).padStart(2,'0')}.00 – ${String(i).padStart(2,'0')}.59 น.</option>`).join('')}</select></label></div>
      <p>ส่งยอดงานแต่ละขั้นตอนและเลขรับที่ใกล้หรือเกินกำหนด วันละหนึ่งครั้งเมื่อเปิด Telegram ต้องการปิดให้เอาเครื่องหมายออกแล้วบันทึก</p>
      <h3>การคำนวณในรายงาน</h3><div class="fields49">${numeric('unit','ต้นทุนต่อแผ่น (บาท)','min="0" step=".01"')+numeric('copies','จำนวนชุดที่สมมติ')}</div>
      <h3>ตรารับสำหรับการประทับครั้งถัดไป</h3><div class="fields49">${field('stamp','ข้อความหัวตรา',r.stamp,'required maxlength="50"')}
      <label>สีหมึก<select name="ink">${['#1254c0','#193969','#20242c'].map((v,i)=>`<option value="${v}" ${v===r.ink?'selected':''}>${['น้ำเงิน','กรมท่า','ดำ'][i]}</option>`).join('')}</select></label></div>
      ${check('border','แสดงกรอบตรา',r.border)}
      <div id="sample49"><b></b><br>เลขรับที่ 001/2569<br>วันที่ ${date(today())}</div><p>การตั้งค่าตราจะไม่แก้ PDF ที่บันทึกแล้ว</p>
      <button class="red49" type="submit">บันทึกการตั้งค่า</button></form>`;
      const form=el('policy49'),f=form.elements;
      const preview=()=>{const v=el('sample49');v.style.border=f.border.checked?'1.5px solid currentColor':'none';v.style.color=f.ink.value;v.querySelector('b').textContent=f.stamp.value};
      form.oninput=preview;preview();
      form.onsubmit=e=>{
        e.preventDefault();if(!live()||!confirm('ยืนยันบันทึกค่าของโรงเรียน'+(f.daily.checked?' และเปิดสรุปรายวันลงกลุ่ม Telegram':'')+'?'))return;
        action(form.querySelector('button'),async()=>{
          const saved=await rpc('saveRules49',{...Object.fromEntries(new FormData(form)),daily:f.daily.checked,border:f.border.checked,version:r.version});
          if(token!==state.token)return;
          state.rules49=saved;notifyDashboardChange_();
          if(live()){settings();Swal.fire('บันทึกการตั้งค่าแล้ว','','success')}
        });
      };
    }
    async function people(){
      const users=await rpc('people49');if(!live())return;
      box.innerHTML=`<div class="line49">${btn('add49','เพิ่มบุคลากร',true)}<input id="who49" type="search" placeholder="ค้นหาชื่อ บทบาท หรือฝ่าย"></div><div id="records49"></div>`;
      const show=()=>{
        const q=normalize450(el('who49').value);
        el('records49').innerHTML=users.map((u,i)=>normalize450([u.name,u.role,u.username,u.department].join(' ')).includes(q)?`<div class="task49"><div><strong>${h(u.name)}</strong> · ${h(u.role)}<p>${h(u.department)} · ${u.active?'เปิดใช้':'ปิดใช้'} · ${u.signatureConfigured?'มีลายเซ็น':'ยังไม่มีลายเซ็น'}</p></div><button data-i="${i}">แก้ไข</button></div>`:'').join('');
      };
      el('who49').oninput=show;show();
      el('records49').onclick=e=>{const u=users[e.target.dataset.i];if(u)edit(u)};
      el('add49').onclick=()=>edit({active:true,role:'ครู'});
    }
    function edit(u){
      const self=u.userId===state.user.userId;
      box.innerHTML=`<form id="staff49"><h3>${u.userId?'แก้ไขบุคลากร':'เพิ่มบุคลากร'}</h3><div class="fields49">
      ${field('name','ชื่อและนามสกุล',u.name,'required')+field('username','ชื่อบัญชี',u.username,self?'readonly':'required')+field('email','อีเมล',u.email,'type="email" '+(self?'readonly':''))+field('department','ฝ่าย / กลุ่มงาน',u.department)}
      <label>บทบาท<select name="role">${options(self?[u.role]:['ครู','ธุรการ','รองผู้อำนวยการ','ผู้อำนวยการ','ผู้ดูแลระบบสารบรรณ'],u.role)}</select></label></div>
      ${self?'':check('active','เปิดใช้งาน',u.active)}
      <h3>ลายเซ็น</h3><p>PNG หรือ JPEG ไม่เกิน 1 MB เลือกไฟล์เพื่อเพิ่มหรือเปลี่ยนลายเซ็น การเปลี่ยนลายเซ็นจะไม่แก้เอกสารที่ลงนามแล้ว</p>
      <input id="sign49" type="file" accept="image/png,image/jpeg"><img id="preview49" hidden alt="ลายเซ็นใหม่">
      ${u.signatureConfigured?check('clear','ยกเลิกการใช้ลายเซ็นเดิม โดยเก็บไฟล์ไว้',false):''}
      <div class="line49"><button class="red49" type="submit">บันทึกข้อมูล</button>${btn('back49','กลับ')}</div></form>`;
      const form=el('staff49'),f=form.elements;
      el('back49').onclick=()=>admin(content,'people');
      el('sign49').onchange=async e=>{
        const file=e.target.files[0],im=el('preview49');
        im.hidden=true;if(!file)return;
        try{im.src=await image49(file);im.hidden=false}catch(err){e.target.value='';showError(err)}
      };
      form.onsubmit=e=>{
        e.preventDefault();
        action(form.querySelector('button[type=submit]'),async()=>{
          const file=el('sign49').files[0],clear=!!f.clear?.checked;
          if(file&&clear)throw Error('เลือกเปลี่ยนลายเซ็นหรือยกเลิกอย่างใดอย่างหนึ่ง');
          const data={...Object.fromEntries(new FormData(form)),userId:u.userId||'',updated:u.updated||'',active:self||!!f.active.checked,clear};
          if(file)data.image=await image49(file);
          if(!live()||!form.isConnected||!confirm('ยืนยันบันทึกข้อมูล '+data.name+' และสิทธิ์ '+data.role+'?'))return;
          await rpc('savePerson49',data);
          if(token!==state.token)return;
          state.adminUsers=[];state.allUsers=[];notifyDashboardChange_();
          if(live()){admin(content,'people');Swal.fire('บันทึกแล้ว','ผู้ที่เปลี่ยนข้อมูลอาจต้องเข้าระบบอีกครั้ง','success')}
        });
      };
    }
    async function fetchPanel(){
      say(box,'กำลังอ่านข้อมูล…');
      if(section==='rules')return settings();
      if(system&&section==='people')return people();
      if(section==='health'){
        const checks=await rpc('health49');if(!live())return;
        box.innerHTML=checks.map(([k,ok,v])=>`<div class="task49"><b>${h(k)}</b><span class="level49 l${ok?0:3}">${ok?'พร้อม · ':''}${h(v)}</span></div>`).join('')+btn('check49','ตรวจอีกครั้ง');
        el('check49').onclick=()=>admin(content,section);
      }
      if(system&&section==='backup'){
        const list=await rpc('backupList49');if(!live())return;
        box.innerHTML=`<h3>สำรองข้อมูลทะเบียน</h3><p>เก็บไฟล์ JSON บีบอัดในโฟลเดอร์สำรองเดิม รวมข้อมูลทะเบียน ผู้รับ ผู้ใช้ ประวัติ การตั้งค่าบางส่วน และรหัสอ้างอิงไฟล์ ไม่มีเนื้อหา PDF รูปลายเซ็น รหัสผ่าน หรือเซสชัน</p>
          ${btn('saveBackup49','สร้างสำเนาทะเบียน',true)}<h3>สำเนาล่าสุด</h3>${list.map(([name,url,bytes])=>`<div class="task49"><a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(name)}</a> ${num(bytes/1024)} KB</div>`).join('')||'ยังไม่มีสำเนา'}`;
        el('saveBackup49').onclick=e=>action(e.currentTarget,async()=>{
          if(!confirm('สร้างสำเนาทะเบียนใน Google Drive ของโรงเรียน?'))return;
          const name=await rpc('backupRegister49');if(live()){admin(content,'backup');Swal.fire('สำรองข้อมูลแล้ว',name,'success')}
        });
      }
      if(section==='events'){
        let offset=0,end=0;
        box.innerHTML='<div id="log49"></div>'+btn('next49','ดูรายการก่อนหน้า');
        async function more(){
          const v=await rpc('events49',offset,end);if(!live())return;
          offset+=v.data.length;end=v.end;
          el('log49').insertAdjacentHTML('beforeend',v.data.map(([t,n,r,a,d])=>`<div class="task49"><div><b>${h(n)}</b> · ${h(r)}<p>${h(date410(t))}</p></div><div>${h(({DUE49:'กำหนดวัน',USER_EDIT49:'แก้ไขบัญชี',USER_ADD49:'เพิ่มผู้ใช้',RULES49:'ปรับการตั้งค่า',DIGEST49:'ส่งสรุปรายวัน',DIGEST_FAILED49:'สรุปรายวันส่งไม่สำเร็จ',BACKUP49:'สำรองทะเบียน',LOGIN:'เข้าสู่ระบบ',UPLOAD_DOCUMENT:'นำเข้าหนังสือ',STAMP_AND_FORWARD:'ประทับตรา',DISPATCH_DOCUMENT:'จ่ายหนังสือ',REMIND450:'เตือนผู้รับ',ACKNOWLEDGE_DOCUMENT_WITH_SIGNATURE:'ลงชื่อรับทราบ'})[a]||a)} ${h(d)}</div></div>`).join('')||'ยังไม่มีประวัติ');
          el('next49').hidden=!v.more;
        }
        el('next49').onclick=e=>action(e.currentTarget,more);await action(el('next49'),more);
      }
    }
    fetchPanel().catch(e=>{if(live())say(box,e.message)});
  }
  return {admin,reports,track,due,alerts,date};
})();


window.__WMK_MODULE_READY__.office=true;
