  function gasCall(functionName, ...args) {
    if(navigator.onLine===false&&functionName!=='logout')return Promise.reject(Error('ออฟไลน์ กรุณารอให้เชื่อมต่อแล้วตรวจสถานะก่อนบันทึกอีกครั้ง'));
    const started = performance.now();
    const record = ok => {
      const metrics = window.WMK_RPC_METRICS || (window.WMK_RPC_METRICS = []);
      metrics.push({name: functionName, ms: Math.round(performance.now() - started), ok});
      if (metrics.length > 100) metrics.shift();
    };
    return new Promise((resolve, reject) => {
      if (!window.google || !google.script || !google.script.run) {
        reject(new Error('หน้านี้ต้องเปิดผ่านลิงก์ Google Apps Script Web App'));
        return;
      }
      const runner = google.script.run
        .withSuccessHandler(value => { record(true); resolve(value); })
        .withFailureHandler(error => { record(false); reject(new Error(error && error.message ? error.message : String(error))); });
      runner[functionName](...args);
    });
  }

  function loading(title, text = '') {
    // WMK v3.0.7 patch: calm, compact loader without the segmented spinning ring.
    const safeTitle = escapeHtml(title || 'กำลังดำเนินการ');
    const safeText = text ? `<p class="wmk-loading-description">${escapeHtml(text)}</p>` : '';
    Swal.fire({
      html: `<div class="wmk-loading-content" role="status" aria-live="polite" aria-label="${safeTitle}">
        <div class="wmk-loading-mark" aria-hidden="true"><span>WMK</span><i></i></div>
        <div class="wmk-loading-title">${safeTitle}</div>${safeText}
        <div class="wmk-loading-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>`,
      showConfirmButton: false, allowOutsideClick: false, allowEscapeKey: false,
      customClass: { popup: 'wmk-loading-popup' },
    });
  }

  function showError(error) {
    const message = error && error.message ? error.message : String(error || 'เกิดข้อผิดพลาด');
    Swal.fire({title:'เกิดข้อผิดพลาด', text:message, icon:'error'});
    if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่/i.test(message)) clearSession();
  }

  function getWebDeviceId_() {
    const key = 'officialDocWebDeviceId';
    try { let value = localStorage.getItem(key) || '';
    if (!value) {
      value = 'WEB-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
      localStorage.setItem(key, value);
    }
    return value; } catch(_){return 'partitioned';}
  }

  function webClientInfo_() {
    return {
      deviceId: getWebDeviceId_(),
      platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios-web' : (/Android/i.test(navigator.userAgent) ? 'android-web' : 'desktop-web'),
      userAgent: navigator.userAgent || '',
    };
  }

  function clearSession(notifyTabs = true) {
    if (notifyTabs && state.token) publishSessionLogout_();
    try{for(const k of Object.keys(sessionStorage))if(k.startsWith('wmkPos:'))sessionStorage.removeItem(k);}catch(_){}
    document.querySelectorAll('.quick-pdf-viewer #quick-pdf-close').forEach(button => button.click());
    if (document.getElementById('workspace-view')) closeWorkspace();
    deferredPaint406_ = false;
    window.resetAcknowledgements_?.();
    state.rules49=null;state.desk450=null;state.calendarFilter=null;state.documentPage=1;
    window.Swal?.close();
    document.querySelectorAll('.modal-backdrop,.settings-backdrop,.wmk-worklinks-overlay,.stamp-tool-backdrop,.handwriting-backdrop,.office410').forEach(el=>el.remove());
    state.adminUsers=[];state.allUsers=[];state.revision='';state.handwritingHistory=[];state.handwritingDataUrl='';state.handwritingTarget=null;
    invalidateQuickFiles_();window.clearDocumentDetailsCache_?.();
    dashboardRequest_ = null;backoff410=nextPoll410=0;wmkPaperSummary_=null;wmkPaperLastPoll_=0;
    dashboardLastSyncAt_ = 0;
    dashboardDataSignature_ = '';
    if(typeof workLinksCache!=='undefined')workLinksCache=null;
    clearTimeout(remoteRefreshTimer_);
    remoteRefreshTimer_ = null;
    lastRemoteRefresh_ = 0;
    state.appSettings = state.displaySettings = null;state.appSettingsPromise=null;state.auditMetaRevision='';state.auditMetaPromise=null;
    state.allDocs = []; state.inboxDocs = []; state.actionDocs = [];
    state.completedDocs = []; state.acknowledgedDocs = [];
    docByIdMap_.clear();
    state.token = '';
    state.user = null;
    storeToken410('');
    renderLogin();
  }

  const boot410 = window.APP_BOOTSTRAP || {};
  const $410=id=>document.getElementById(id);
  function metric410(name,start){
    const data=window.WMK_TIMINGS||(window.WMK_TIMINGS=[]);
    data.push({name,ms:Math.round(performance.now()-start)});
    if(data.length>150)data.shift();
  }
  let presentation410={},mediaUrls410=[],loginTimer410,loginVideoTimer410,loginCleanup410;
  function releaseLogin410(){
    clearInterval(loginTimer410);clearTimeout(loginVideoTimer410);loginVideoTimer410=null;
    loginCleanup410?.();loginCleanup410=null;
    mediaUrls410.splice(0).forEach(url=>URL.revokeObjectURL(url));
  }
  function storeToken410(token){
    try{localStorage.removeItem('officialDocToken');}catch(_){}
    try{if(token)sessionStorage.setItem('officialDocToken',token);else sessionStorage.removeItem('officialDocToken');}catch(_){}
  }
  const modules410=new Map();
  const moduleAllowlist410=new Set(['dashboard','acknowledgement','office','documents','notifications','pdf-editor','settings','upgrade499']);
  function workspaceModules410(names){
    const requested=Array.isArray(names)?[...new Set(names)]:['dashboard','acknowledgement','office'];
    // The editor shares the reader's toolbar, page renderer and thumbnails.
    // Load both in parallel on demand and await both before opening the editor.
    if(requested.includes('pdf-editor')&&!requested.includes('notifications'))requested.unshift('notifications');
    return Promise.all(requested.map(name=>{
      if(!moduleAllowlist410.has(name))return Promise.reject(Error('ไม่อนุญาตให้โหลดโมดูล '+name));
      if(window.__WMK_MODULE_READY__?.[name])return Promise.resolve();
      if(!modules410.has(name))modules410.set(name,new Promise((resolve,reject)=>{
        const el=document.createElement('script');
        el.src=boot410.base+'/assets/js/'+name+'.js?v='+encodeURIComponent(boot410.frontendVersion);
        el.async=false;
        el.onerror=()=>{modules410.delete(name);reject(Error('โหลดโมดูล '+name+' ไม่สำเร็จ'));};
        el.onload=()=>window.__WMK_MODULE_READY__?.[name]?resolve():el.onerror();
        document.head.append(el);
      }));
      return modules410.get(name);
    }));
  }
  window.wmkEnsureModules410=workspaceModules410;
  window.wmkRunModule410=(name,callback)=>workspaceModules410([name]).then(()=>callback()).catch(error=>{showError(error);throw error;});
  function renderLogin(){
    releaseLogin410();
    root.innerHTML=`
    <main class="gate410">
      <section class="film410">
        <div class="login-video-loader495" id="videoLoader495" hidden></div>
        <img id="poster410" alt="" hidden><video id="video410" playsinline muted loop autoplay hidden></video>
        <header><img id="logo410" alt="" hidden><strong id="school410">โรงเรียนวัดแม่กะ</strong></header>
        <div><small>WMK &nbsp; / &nbsp; SARABAN</small><h1 id="welcome410">ยินดีต้อนรับ</h1><p id="news410"></p></div>
        <button id="pause410" hidden>หยุดวิดีโอ</button>
      </section>
      <section class="access410" id="login-form">
        <time id="time410"></time><div>
        <span class="eyebrow410">WMK &nbsp; • &nbsp; 4.9.9</span>
        <h2 id="system410">ระบบสารบรรณอิเล็กทรอนิกส์</h2>
        <p id="intro410">เลือกชื่อของคุณเพื่อเปิดหน้าทำงาน</p>
        <p id="notice410" hidden></p>
        <button type="button" class="primary410" id="choose410">เข้าสู่ระบบ &nbsp; →</button>
        <div id="accounts410" hidden>
          <div class="profileTop410"><strong id="count410">เลือกชื่อของคุณ</strong>
            <button type="button" id="back410">ย้อนกลับ</button></div>
          <input type="search" autocomplete="off" id="find410" aria-label="ค้นหาชื่อหรือบทบาท" placeholder="ค้นหาชื่อหรือบทบาท">
          <div id="people410" role="group" aria-label="รายชื่อบุคลากร"></div>
          <p hidden id="none410">ไม่พบชื่อที่ค้นหา</p>
        </div>
        <form id="exec492" hidden autocomplete="off">
          <button id="back492" type="button">← เลือกชื่ออื่น</button>
          <h3 id="name492"></h3><p id="guide492"></p>
          <label>รหัส 4 หลัก
            <input id="pin492" type="hidden" value="">
            <div class="pin-box-group495" id="pinGroup495" role="group" aria-label="รหัส PIN 4 หลัก">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="หลักที่ 1">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="หลักที่ 2">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="หลักที่ 3">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="หลักที่ 4">
            </div>
          </label>
          <label id="confirmRow492">ยืนยันรหัสอีกครั้ง
            <input id="again492" type="hidden" value="">
            <div class="pin-box-group495" id="againGroup495" role="group" aria-label="ยืนยันรหัส PIN 4 หลัก">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="ยืนยันหลักที่ 1">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="ยืนยันหลักที่ 2">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="ยืนยันหลักที่ 3">
              <input class="pin-digit495" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="ยืนยันหลักที่ 4">
            </div>
          </label>
          <button class="primary410" type="submit" id="submit492"></button>
        </form>
        <p id="feedback410" role="alert"></p></div>
        <footer><span id="status410">กำลังตรวจสอบการเชื่อมต่อ…</span><span id="help410"></span></footer>
      </section>
    </main>`;
    const gate=$410('login-form'), choose=$410('choose410'), error=$410('feedback410');
    const box=$410('accounts410'), list=$410('people410'), find=$410('find410'), back=$410('back410');
    const time=()=>{if(gate.isConnected)$410('time410').textContent=new Date().toLocaleString('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'full',timeStyle:'medium'});};
    time();loginTimer410=setInterval(time,1000);
    let busy=false, menu=null, picked=null;
    const panel=$410('exec492'),pin=$410('pin492'),again=$410('again492');
    const pinGroup=$410('pinGroup495'),againGroup=$410('againGroup495');
    const bindPinGroup495=(group,hiddenInput,nextFocus)=>{
      const boxes=[...group.querySelectorAll('.pin-digit495')];
      const sync=()=>{hiddenInput.value=boxes.map(b=>b.value).join('');};
      const fillFrom=(startIdx,digits)=>{
        for(let i=0;i<digits.length&&startIdx+i<boxes.length;i++)boxes[startIdx+i].value=digits[i];
        sync();
        const next=boxes[Math.min(startIdx+digits.length,boxes.length-1)];
        if(hiddenInput.value.length===4&&nextFocus)nextFocus();else next.focus();
      };
      boxes.forEach((box,idx)=>{
        box.oninput=()=>{
          group.classList.remove('is-error495');error.textContent='';
          const clean=box.value.replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-3664)).replace(/\D/g,'');
          if(!clean){box.value='';sync();return;}
          if(clean.length>1){fillFrom(idx,clean.slice(0,4-idx));return;}
          box.value=clean;sync();
          if(idx<boxes.length-1)boxes[idx+1].focus();
          else if(nextFocus&&hiddenInput.value.length===4)nextFocus();
        };
        box.onkeydown=e=>{
          if(e.key==='Backspace'){
            if(box.value){box.value='';sync();}
            else if(idx>0){boxes[idx-1].value='';sync();boxes[idx-1].focus();}
            e.preventDefault();
          }else if(e.key==='ArrowLeft'&&idx>0){boxes[idx-1].focus();e.preventDefault();}
          else if(e.key==='ArrowRight'&&idx<boxes.length-1){boxes[idx+1].focus();e.preventDefault();}
        };
        box.onpaste=e=>{
          const pasted=(e.clipboardData||window.clipboardData)?.getData('text')||'';
          const digits=pasted.replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-3664)).replace(/\D/g,'').slice(0,4);
          if(digits){e.preventDefault();fillFrom(0,digits);}
        };
      });
      return {
        boxes,
        clear:()=>{boxes.forEach(b=>b.value='');hiddenInput.value='';group.classList.remove('is-error495');},
        focus:()=>boxes[0]?.focus(),
        setDisabled:v=>boxes.forEach(b=>b.disabled=v),
        shake:()=>{group.classList.remove('is-error495');void group.offsetWidth;group.classList.add('is-error495');},
      };
    };
    const pinCtrl=bindPinGroup495(pinGroup,pin,()=>picked?.pinMode==='set'&&againCtrl.focus());
    const againCtrl=bindPinGroup495(againGroup,again,null);
    const clearPin=()=>{pinCtrl.clear();againCtrl.clear();panel.reset();panel.hidden=true;picked=null;};
    function select492(profile){
      if(busy)return;
      if(!profile.pinMode)return openProfile(profile.slot);
      const first=profile.pinMode==='set';
      error.textContent='';picked=profile;box.hidden=true;panel.hidden=false;
      pinCtrl.clear();againCtrl.clear();
      $410('name492').textContent=profile.name+' · '+profile.role;
      $410('guide492').textContent=first?'เข้าใช้ครั้งแรก กรุณาตั้งรหัสส่วนตัวเป็นตัวเลข 4 หลัก':'กรอกรหัสส่วนตัวเพื่อเข้าสู่ระบบ';
      $410('confirmRow492').hidden=!first;
      $410('submit492').textContent=first?'ตั้งรหัสและเข้าสู่ระบบ':'เข้าสู่ระบบ';
      pinCtrl.focus();
    }
    $410('back492').onclick=()=>{
      if(busy)return;
      clearPin();error.textContent='';box.hidden=false;list.querySelector('button:not([hidden])')?.focus();
    };
    panel.onsubmit=e=>{
      e.preventDefault();if(busy||!picked)return;
      if(!/^[0-9]{4}$/.test(pin.value)){error.textContent='กรุณากรอกรหัสตัวเลข 4 หลัก';pinCtrl.shake();pinCtrl.focus();return;}
      const first=picked.pinMode==='set';
      if(first&&again.value!==pin.value){error.textContent='รหัสทั้งสองช่องไม่ตรงกัน';againCtrl.shake();againCtrl.clear();againCtrl.focus();return;}
      const proof={mode:picked.pinMode,pin:pin.value,confirm:first?again.value:''};
      pinCtrl.clear();againCtrl.clear();openProfile(picked.slot,proof);
    };
    const waiting=value=>{
      pinCtrl.setDisabled(value);againCtrl.setDisabled(value);
      $410('submit492').disabled=$410('back492').disabled=value;
      busy=value; choose.disabled=back.disabled=find.disabled=value;
      list.querySelectorAll('button').forEach(el=>el.disabled=value);
    };
    function startOver(message){
      clearPin();menu=null;list.replaceChildren();find.value='';box.hidden=true;
      waiting(false);choose.hidden=false;error.textContent=message;
      choose.textContent=message?'โหลดรายชื่อใหม่':'เข้าสู่ระบบ →';
      gate.removeAttribute('aria-busy');choose.focus();
    }
    loginCleanup410=()=>{clearPin();menu=null;const video=gate.closest('.gate410')?.querySelector('video');
      if(video){video.pause();video.removeAttribute('src');video.load();}};
    back.onclick=()=>{if(!busy)startOver('');};
    const filter=()=>{
      const pattern=find.value.trim().toLowerCase();let matches=0;
      for(const b of list.children){
        b.hidden=!b.textContent.toLowerCase().includes(pattern);
        if(!b.hidden)matches++;
      }
      $410('count410').textContent='เลือกชื่อของคุณ ('+matches+')';
      $410('none410').hidden=matches>0;
    };
    find.oninput=filter;
    find.onkeydown=e=>{if(e.key==='ArrowDown')list.querySelector('button:not([hidden])')?.focus();};
    async function openProfile(slot,proof=null) {
      if(busy||!menu||!gate.isConnected)return;
      const loginStarted=performance.now();waiting(true);error.textContent='';loading('กำลังเปิดหน้าทำงาน');
      let issued='';
      try{
        const res=await gasCall('chooseWmkProfile410',menu.listId,slot,webClientInfo_(),proof);
        if(!res?.success||!res.token||!res.user)throw Error('เปิดบัญชีไม่ได้ กรุณาลองอีกครั้ง');
        metric410('login.select',loginStarted);issued=res.token;
        if(!gate.isConnected){gasCall('logout',issued).catch(()=>{});return;}
        state.token=issued;state.user=res.user;state.appSettings=null;state.appSettingsPromise=null;state.revision='';state.auditMetaRevision='';
        state.tab=normalizedRoleKey()==='ครู'?'inbox':isSystemDocumentAdmin()?'all':'action';
        gate.closest('.gate410')?.classList.add('is-entering495');
        await loadDashboard();
        if(state.token===issued){storeToken410(issued);Swal.close();}
      }catch(err){
        Swal.close();
        if(issued){
          gasCall('logout',issued).catch(()=>{});
          if(state.token===issued)clearSession(false);
        }
        const feedback=$410('feedback410');
        if(gate.isConnected&&picked&&!issued&&/รหัสไม่ถูกต้อง|กรอกรหัสผิดครบ|กรุณากรอกรหัส/.test(err.message)){
          waiting(false);error.textContent=err.message;pinCtrl.shake();pinCtrl.focus();return;
        }
        if(gate.isConnected)startOver(err.message||'กรุณาโหลดรายชื่ออีกครั้ง');
        else if(feedback)feedback.textContent=err.message||'กรุณาลองใหม่';
      }
    }
    choose.onclick=async()=>{
      if(busy)return;
      gate.setAttribute('aria-busy','true');waiting(true);
      choose.textContent='กำลังโหลดรายชื่อ…';error.textContent='';
      try{
        menu=await gasCall('getWmkProfileMenu410');
        if(!gate.isConnected)return;
        if(!menu?.profiles?.length||!menu.listId)throw Error('ไม่พบรายชื่อที่เปิดใช้งาน กรุณาติดต่อผู้ดูแล');
        const frag=document.createDocumentFragment();
        for(const profile of menu.profiles){
          const b=document.createElement('button');
          b.type='button';b.className='person410';
          const name=document.createElement('strong'), role=document.createElement('small'), arrow=document.createElement('span');
          name.textContent=profile.name;
          role.textContent=[profile.role,profile.hint].filter(Boolean).join(' · ');
          arrow.textContent='›';arrow.setAttribute('aria-hidden','true');
          b.append(name,role,arrow);b.onclick=()=>select492(profile);frag.append(b);
        }
        list.replaceChildren(frag);
        waiting(false);choose.hidden=true;box.hidden=false;find.hidden=menu.profiles.length<6;
        filter();list.scrollTop=0;
        if(matchMedia('(max-width:760px)').matches)box.scrollIntoView({block:'nearest'});
      }catch(err){
        if(gate.isConnected)startOver(err.message||'โหลดรายชื่อไม่ได้');
      }
    };
    metric410('login.shell',0);
    gasCall('getLoginPresentation').then(cfg=>{
      if(!gate.isConnected)return;
      presentation410=cfg;
      const show=(id,text)=>{$410(id).textContent=text||'';$410(id).hidden=!text;};
      show('school410',cfg.SCHOOL_NAME);show('system410',cfg.SYSTEM_NAME);show('welcome410',cfg.WELCOME_TEXT);
      ['news410','notice410'].forEach(id=>show(id,cfg.SHOW_ANNOUNCEMENT?cfg.ANNOUNCEMENT:''));
      show('help410',cfg.SUPPORT_CONTACT);
      show('status410',cfg.SHOW_SYSTEM_STATUS?(cfg.ready?'● เชื่อมต่อระบบแล้ว':'ยังไม่พร้อมให้บริการ'):'');
      $410('time410').hidden=!cfg.SHOW_CLOCK;
      const applyMedia=(key,id,file)=>{
        if(!file||!gate.isConnected)return;
        try{
          const data=base64ToUint8Array(file.data);
          const url=URL.createObjectURL(new Blob([data],{type:file.mime}));mediaUrls410.push(url);
          if(id==='icon'){
            const icon=document.querySelector('link[rel=icon]')||document.createElement('link');
            icon.rel='icon';icon.href=url;document.head.append(icon);return;
          }
          const el=$410(id);el.onerror=()=>{el.hidden=true;};
          if(id==='video410'){
            const pause=$410('pause410'),loader=$410('videoLoader495'),poster=$410('poster410');
            if(loader)loader.hidden=false;
            el.muted=cfg.VIDEO_MUTED;el.loop=cfg.VIDEO_LOOP;
            el.onplaying=()=>{if(loader)loader.hidden=true;el.hidden=false;pause.hidden=false;pause.textContent='หยุดวิดีโอ';};
            el.onpause=()=>pause.textContent='เล่นวิดีโอ';
            const fallbackPoster=()=>{if(loader)loader.hidden=true;pause.hidden=el.hidden=true;if(poster&&poster.getAttribute('src'))poster.hidden=false;};
            el.onerror=fallbackPoster;el.onstalled=fallbackPoster;
            pause.onclick=()=>el.paused?el.play().catch(()=>fallbackPoster()):el.pause();el.src=url;
            el.play().catch(()=>{if(loader)loader.hidden=true;if(!el.error){pause.hidden=false;pause.textContent='เล่นวิดีโอ';}else fallbackPoster();});
          }else{el.src=url;el.hidden=false;}
        }catch(_){/* retain the poster or school colours */}
      };
      const imageKeys=['LOGIN_POSTER_FILE_ID','LOGIN_LOGO_FILE_ID','LOGIN_FAVICON_FILE_ID'].filter(key=>Array.isArray(cfg.media)&&cfg.media.includes(key));
      if(imageKeys.length)gasCall('getLoginMediaBundle',imageKeys).then(bundle=>{
        if(!gate.isConnected)return;
        applyMedia('LOGIN_POSTER_FILE_ID','poster410',bundle?.LOGIN_POSTER_FILE_ID);
        applyMedia('LOGIN_LOGO_FILE_ID','logo410',bundle?.LOGIN_LOGO_FILE_ID);
        applyMedia('LOGIN_FAVICON_FILE_ID','icon',bundle?.LOGIN_FAVICON_FILE_ID);
      }).catch(()=>{});
      if(cfg.VIDEO_ENABLED&&Array.isArray(cfg.media)&&cfg.media.includes('LOGIN_VIDEO_FILE_ID')){
        const loadVideo=()=>{
          if(!gate.isConnected||busy||state.token)return;
          gasCall('getLoginMedia','LOGIN_VIDEO_FILE_ID').then(file=>applyMedia('LOGIN_VIDEO_FILE_ID','video410',file)).catch(()=>{});
        };
        loginVideoTimer410=setTimeout(loadVideo,150);
      }
    }).catch(()=>{if(gate.isConnected)$410('status410').textContent='โหลดการตั้งค่าไม่ได้ • ลองเข้าสู่ระบบอีกครั้ง';});
  }

  function pickedPin492_(){const f=document.getElementById('exec492');return !!f&&!f.hidden;}
  let sessionChannel_ = null;
  let pendingSessionShare_ = null;
  const hex410=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const hash410=async s=>hex410(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  try{
    sessionChannel_=new BroadcastChannel('wmk-410-'+boot410.webAppUrl);
    sessionChannel_.onmessage=async({data:d})=>{
      try{
        if(d?.type==='request'&&state.token&&state.user&&/^[a-f0-9]{64}$/.test(d.id)){
          const token=state.token;
          const ticket=await gasCall('shareSession410',token,d.id);
          if(token===state.token)sessionChannel_.postMessage({type:'response',id:d.id,ticket});
        }else if(d?.type==='response'&&pendingSessionShare_&&pendingSessionShare_.id===d.id){
          pendingSessionShare_.finish(d.ticket);
        }else if(d?.type==='logout'&&state.token&&d.id===await hash410(state.token))clearSession(false);
      }catch(_){}
    };
  }catch(_){}
  function publishSessionLogout_(){
    if(sessionChannel_)hash410(state.token).then(id=>sessionChannel_.postMessage({type:'logout',id})).catch(()=>{});
  }
  async function requestSharedSession_(){
    if(!sessionChannel_||!window.crypto?.subtle)return '';
    try{
      const verifier=hex410(crypto.getRandomValues(new Uint8Array(32))), id=await hash410(verifier);
      const ticket=await new Promise(resolve=>{
        const finish=t=>{clearTimeout(timer);pendingSessionShare_=null;resolve(t);};
        const timer=setTimeout(()=>finish(''),4000);
        pendingSessionShare_={id,finish};sessionChannel_.postMessage({type:'request',id});
      });
      return ticket?await gasCall('redeemSession410',ticket,verifier):'';
    }catch(_){return '';}
  }
  let bootstrapPromise_ = null;
  async function bootstrap() {
    if (bootstrapPromise_) return bootstrapPromise_;
    bootstrapPromise_ = (async () => {
      if (!state.token) {
        renderLogin();
        const shared = await requestSharedSession_();
        if (!shared || pickedPin492_() || state.token || !document.getElementById('login-form') || document.getElementById('login-form').hasAttribute('aria-busy')) return;
        state.token = shared;
      }

      // 4.0.0: ตัด getSessionInfo รอบแรกออก
      // getDashboardDocuments ตรวจ session และคืน user อยู่แล้ว จึงลด network round-trip 1 ครั้ง
      loading('กำลังเปิดระบบ...');
      try {
        await loadDashboard();
        storeToken410(state.token);
        Swal.close();
      } catch (error) {
        Swal.close();
        const msg = error && error.message ? error.message : String(error || '');
        if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่|ไม่พบผู้ใช้|ถูกปิดใช้งาน/i.test(msg)) {
          clearSession();
          return;
        }
        window.OFFICIAL_DOC_BOOT_ERROR = msg || 'ไม่สามารถโหลดข้อมูลระบบได้';
        throw error;
      }
    })();
    try {
      return await bootstrapPromise_;
    } finally {
      bootstrapPromise_ = null;
    }
  }

  // WMK V10.16: polling is best-effort; browsers may suspend timers for hidden tabs.
  let backoff410=0, nextPoll410=0,lastUserActivity410=Date.now();
  let dashboardRequest_ = null;
  let remoteRefreshTimer_ = null;
  let lastRemoteRefresh_ = 0;
  let changeChannel_;
  const signalName_ = 'wmk-saraban-changed-v406';
  function receiveDashboardSignal_() {
    if (!state.token || !state.user) return;
    invalidateQuickFiles_();
    if (document.hidden || !navigator.onLine) return;
    if (remoteRefreshTimer_) return;
    // Coalesce a burst, but schedule one trailing read when a newer change arrives.
    const delay = Math.max(450, lastRemoteRefresh_ + 3000 - Date.now());
    remoteRefreshTimer_ = setTimeout(() => {
      remoteRefreshTimer_ = null;
      if (!document.hidden && navigator.onLine) {
        lastRemoteRefresh_ = Date.now();
        syncDashboardSilently_(true, true);
      }
    }, delay);
  }
  try {
    changeChannel_ = new BroadcastChannel(signalName_);
    changeChannel_.onmessage = receiveDashboardSignal_;
  } catch (_) { /* Storage events work in older browsers. */ }
  window.addEventListener('storage', event => {
    if (event.key === signalName_ && event.newValue) receiveDashboardSignal_();
  });
  function notifyDashboardChange_() {
    invalidateQuickFiles_();
    try {
      if (changeChannel_) changeChannel_.postMessage(1);
      else localStorage.setItem(signalName_, String(Date.now()));
    } catch (_) { /* Keep polling when storage is unavailable. */ }
  }

  async function loadDashboardAuditMeta_(){
    const token=state.token,revision=state.revision;
    if(!token||!state.user||!revision||state.auditMetaRevision===revision)return;
    if(state.auditMetaPromise)return state.auditMetaPromise;
    const ids=(state.allDocs||[]).map(d=>d.docId).filter(Boolean);
    const request=gasCall('getDashboardAuditMeta',token,state.auditMetaRevision,ids).then(result=>{
      if(token!==state.token||!state.user)return;
      if(result?.unchanged){state.auditMetaRevision=result.revision||revision;return;}
      if(result?.stale||result?.revision!==state.revision)return;
      const meta=result.byDoc||{};
      (state.allDocs||[]).forEach(doc=>{
        const value=meta[doc.docId];if(!value)return;
        doc.referenceNo=value.referenceNo||'';doc.due49=value.due49||'';doc.step49=value.step49||'';
        doc.closed49=value.closed49||'';doc.remindedAt=value.remindedAt||'';
        if(value.dispatchType)doc.dispatchType=value.dispatchType;
      });
      state.auditMetaRevision=result.revision;
      const tracking=document.getElementById('tracking49');
      if(tracking)tracking.dispatchEvent(new Event('refresh49'));
      if(!document.querySelector('.office410,.settings-backdrop,.modal-backdrop,#workspace-view,.quick-pdf-viewer,.swal2-container')){
        if(typeof renderDocumentRows==='function')renderDocumentRows();
        window.repaintDesk450?.();
      }
    }).catch(error=>{
      if(token===state.token)console.warn('WMK dashboard audit metadata unavailable',error?.message||error);
    }).finally(()=>{if(state.auditMetaPromise===request)state.auditMetaPromise=null;});
    state.auditMetaPromise=request;return request;
  }
  window.ensureDashboardAuditMeta_=loadDashboardAuditMeta_;

  // One reader per session. A write while reading needs a fresh snapshot,
  // whereas simultaneous timer/focus events can share the existing request.
  function requestDashboard_(silent, afterWrite) {
    const token = state.token;
    if (remoteRefreshTimer_ && (!dashboardRequest_ || afterWrite)) {
      clearTimeout(remoteRefreshTimer_);
      remoteRefreshTimer_ = null;
    }
    if (dashboardRequest_?.token === token) {
      if (afterWrite){dashboardRequest_.dirty=true;dashboardRequest_.forceFull=true;}
      if (!silent) dashboardRequest_.silent = false;
      return dashboardRequest_.promise;
    }
    const job = { token, silent, dirty: false };
    dashboardRequest_ = job;
    job.promise = (async () => {
      do {
        job.dirty = false;
        let result;
        try {
          const known=job.silent&&!afterWrite&&!job.forceFull&&state.revision&&(state.tab==='telegram'||!deferredPaint406_||document.querySelector('.modal-backdrop,.office410,.settings-backdrop,#workspace-view,.swal2-container,.quick-pdf-viewer'))?state.revision:'';
          const start=performance.now();
          const modulesReady=window.__WMK_MODULE_READY__?.dashboard&&window.__WMK_MODULE_READY__?.acknowledgement&&window.__WMK_MODULE_READY__?.office?Promise.resolve():workspaceModules410(['dashboard','acknowledgement','office']);
          [result]=await Promise.all([gasCall('getDashboardDocuments',token,known,'wmk450','wmk49'),modulesReady]);
          if(job!==dashboardRequest_||token!==state.token)return;
          if(result.delta49){
            const dict=new Map(state.allDocs.map(d=>[d.docId,d]));
            for(const d of result.allDocs)dict.set(d.docId,d);
            if(state.revision!==result.delta49.from||result.delta49.order.some(id=>!dict.has(id)))
              result=await gasCall('getDashboardDocuments',token,'','wmk450','wmk49');
            else result.allDocs=result.delta49.order.map(id=>dict.get(id));
          }
          if(!result.unchanged)metric410('dashboard.response',start);
        }
        catch (error) {
          if (job !== dashboardRequest_ || token !== state.token) return;
          if (job.dirty) continue;
          throw error;
        }
        if (job !== dashboardRequest_ || token !== state.token) return;
        if (!job.dirty) {
          if(result.unchanged){
            dashboardLastSyncAt_=Date.now();
            updateDashboardSyncIndicator_('● ตรวจสอบแล้ว '+new Date().toLocaleTimeString('th-TH'));
          } else {
            applyDashboardResponse_(result,job.silent);
            state.revision=result.revision;
          }
          if(state.auditMetaRevision!==state.revision){
            const scheduleAudit=()=>{if(state.token===job.token)loadDashboardAuditMeta_();};
            if('requestIdleCallback' in window)window.requestIdleCallback(scheduleAudit,{timeout:3000});else setTimeout(scheduleAudit,1200);
          }
        }
      } while (job.dirty);
    })().finally(() => {
      if (dashboardRequest_ === job) dashboardRequest_ = null;
    });
    return job.promise;
  }
  let dashboardLastSyncAt_ = 0;
  let dashboardSyncTimer_ = null;
  let dashboardDataSignature_ = '';

  function dashboardSignature_(result) {
    if(result.buckets450)return JSON.stringify([result.user,result.allDocs,result.buckets450]);
    // Compare changes without creating another storage copy of confidential records.
    return JSON.stringify([
      result.user || null, result.actionDocs || [], result.inboxDocs || [],
      result.acknowledgedDocs || [], result.completedDocs || [], result.allDocs || []
    ]);
  }

  function updateDashboardSyncIndicator_(message, offline = false) {
    const node = document.getElementById('wmk-sync-indicator');
    if (!node) return;
    node.textContent = message.replace(/^[●◌] +/,'');
    node.classList.toggle('wmk-sync-offline', offline);
  }

  let deferredPaint406_ = false;
  function resumeDashboard406_() {
    if (!deferredPaint406_ || !state.user || state.tab === 'telegram') return;
    if (document.querySelector('#workspace-view, .swal2-container, .modal-backdrop, .settings-backdrop, .office410, .quick-pdf-viewer')) return;
    const query = document.getElementById('search-input')?.value || '';
    const filter = document.getElementById('doc-filter')?.value || 'all';
    deferredPaint406_ = false;
    renderDashboard();
    document.getElementById('search-input').value = query;
    document.getElementById('doc-filter').value = filter;
    renderDocumentRows();
  }
  function applyDashboardResponse_(result, preserveControls = false) {
    // A fresh session or changed role must not reuse another user's file cache.
    if (result.user && (state.user?.userId !== result.user.userId || state.user?.role !== result.user.role)) {
      invalidateQuickFiles_();
    }
    if(result.buckets450){
      const all=new Map(result.allDocs.map(d=>[d.docId,d]));
      for(const name of ['actionDocs','inboxDocs','acknowledgedDocs','completedDocs']){
        result[name]=(result.buckets450[name]||[]).map(id=>all.get(id)).filter(Boolean);
      }
    }
    if(result.rules49)state.rules49=result.rules49;
    const nextSignature = result.buckets450&&result.revision&&result.user?JSON.stringify([result.revision,result.user.userId,result.user.role,result.rules49?.version]):dashboardSignature_(result);
    const changed = nextSignature !== dashboardDataSignature_ || !state.user || !preserveControls;
    dashboardDataSignature_ = nextSignature;
    const oldQuery = preserveControls ? document.getElementById('search-input')?.value || '' : '';
    const oldFilter = preserveControls ? document.getElementById('doc-filter')?.value || 'all' : 'all';
    state.actionDocs = result.actionDocs || [];
    state.inboxDocs = result.inboxDocs || [];
    state.acknowledgedDocs = result.acknowledgedDocs || [];
    state.completedDocs = result.completedDocs || [];
    state.allDocs = result.allDocs || [];
    indexDocuments_([state.actionDocs, state.inboxDocs, state.acknowledgedDocs, state.completedDocs, state.allDocs]);
    state.user = result.user || state.user;
    if (state.user) {
      if (!state.displaySettings) applyDisplaySettings(loadDisplaySettings(state.user.username));
      if (isDocumentMaintenanceAdmin() && ['action','inbox'].includes(state.tab)) state.tab = 'all';
      if (!isClericalUser() && state.tab === 'telegram') state.tab = '';
      if (!state.tab || (normalizedRoleKey() === 'ครู' && state.tab === 'action')) state.tab = normalizedRoleKey() === 'ครู' ? 'inbox' : (isDocumentMaintenanceAdmin() ? 'all' : 'action');
    }
    dashboardLastSyncAt_ = Date.now();
    if (changed || !preserveControls) {
      // Do not replace open editor/modals or typed form fields during silent refresh.
      const overlayOpen = state.tab === 'telegram' || !!document.querySelector('#workspace-view, .swal2-container, .modal-backdrop, .settings-backdrop, .office410, .quick-pdf-viewer');
      deferredPaint406_ = preserveControls && overlayOpen;
      if (deferredPaint406_) dashboardDataSignature_ = '';
      if (!preserveControls || (!overlayOpen && document.getElementById('document-tbody'))) {
        releaseLogin410();
        if(preserveControls&&window.repaintDesk450?.()) {
          updateDashboardSyncIndicator_('อัปเดตล่าสุด '+new Date().toLocaleTimeString('th-TH'));
          return changed;
        }
        renderDashboard();
        if (preserveControls) {
          const search = document.getElementById('search-input');
          const filter = document.getElementById('doc-filter');
          if (search) search.value = oldQuery;
          if (filter) filter.value = oldFilter;
          renderDocumentRows();
        }
      }
    }
    updateDashboardSyncIndicator_('● อัปเดตล่าสุด ' + new Date(dashboardLastSyncAt_).toLocaleTimeString('th-TH', {hour:'2-digit',minute:'2-digit'}));
    return changed;
  }

  async function syncDashboardSilently_(force = false, afterWrite = false) {
    if (!state.token || !state.user || !navigator.onLine) {
      if (!navigator.onLine) updateDashboardSyncIndicator_('ออฟไลน์ • แสดงข้อมูลล่าสุดที่โหลดไว้', true);
      return;
    }
    if (!force && (document.hidden || Date.now()<nextPoll410 || dashboardRequest_))return;
    const token = state.token;
    updateDashboardSyncIndicator_('◌ กำลังตรวจข้อมูลใหม่…');
    try { await requestDashboard_(true, afterWrite);backoff410=nextPoll410=0; }
    catch (error) {
      if (state.token !== token) return;
      backoff410=Math.min(60000,backoff410*2||8000);nextPoll410=Date.now()+backoff410;
      updateDashboardSyncIndicator_('เชื่อมต่อไม่สำเร็จ • ใช้ข้อมูลเดิม', true);
      if (/เซสชันหมดอายุ|เข้าสู่ระบบใหม่|ถูกปิดใช้งาน/i.test(String(error.message || ''))) clearSession();
    }
  }

  ['pointerdown','keydown','touchstart','input'].forEach(type=>document.addEventListener(type,()=>{lastUserActivity410=Date.now();},{passive:true,capture:true}));
  function startDashboardSync_() {
    if(dashboardSyncTimer_)return;
    const schedule=()=>{
      if(!state.user){dashboardSyncTimer_=null;return;}
      const active=Date.now()-lastUserActivity410<30000;
      const delay=active?5000:15000;
      dashboardSyncTimer_=window.setTimeout(async()=>{
        dashboardSyncTimer_=null;
        if(!document.hidden&&navigator.onLine)await syncDashboardSilently_();
        schedule();
      },delay);
    };
    schedule();
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.user) syncDashboardSilently_(true);
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && state.user) syncDashboardSilently_(true);
  });
  window.addEventListener('online', () => { if (state.user) { syncDashboardSilently_(true); refreshWmkPaperStats_(true); } });
  window.addEventListener('offline', () => updateDashboardSyncIndicator_('ออฟไลน์ • แสดงข้อมูลล่าสุดที่โหลดไว้', true));

  async function loadDashboard(afterWrite = false) {
    const dashboardStarted=performance.now(),token=state.token;
    if (afterWrite) notifyDashboardChange_();
    await requestDashboard_(false,afterWrite);
    if(!token||state.token!==token)return;
    metric410('dashboard.ready',dashboardStarted);
    if(!afterWrite&&typeof prepareFirst492_==='function')prepareFirst492_(token);
    maybeOpenDeepLinkedDocument_();
    startDashboardSync_();
    if (!state.appSettings && (isClericalUser()||isSystemDocumentAdmin()) && !state.appSettingsPromise) {
      const request=gasCall('getApplicationSettings',token,true,'wmk491')
        .then(settings=>{if(token===state.token)state.appSettings=settings||state.appSettings;return settings;})
        .catch(()=>null)
        .finally(()=>{if(state.appSettingsPromise===request)state.appSettingsPromise=null;});
      state.appSettingsPromise=request;
    }
  }

  function maybeOpenDeepLinkedDocument_() {
    if (state.deepLinkHandled || !state.pendingDocId || !state.user) return;
    const docId = state.pendingDocId;
    state.deepLinkHandled = true;
    state.pendingDocId = '';
    window.setTimeout(() => {
      const doc = findDoc(docId);
      if (doc) {
        const isActionDoc = (state.actionDocs || []).some((item) => item.docId === docId);
        if (isActionDoc) window.wmkRunModule410('pdf-editor',()=>openWorkspace(docId,false)).catch(()=>{});
        else window.wmkRunModule410('notifications',()=>openQuickDocumentViewer(docId)).catch(()=>{});
      } else {
        Swal.fire('ไม่พบเอกสาร', 'เอกสารจากการแจ้งเตือนอาจถูกย้ายสถานะ หรือบัญชีนี้ไม่ได้เป็นผู้รับ กรุณาค้นหาจากเลขรับ', 'info');
      }
    }, 120);
  }

  function updateWmkClock_(){
    const node=document.getElementById('wmk-clock');
    if(!node)return;
    const date=new Date(),tz={timeZone:'Asia/Bangkok'};
    const text=opts=>new Intl.DateTimeFormat('th-TH',{...tz,...opts}).format(date);
    const full=text({dateStyle:'full'}),short=text({day:'numeric',month:'short',year:'numeric'});
    const time=text({hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    if(node.querySelector?.('.full451')){
      node.dateTime=date.toISOString();
      node.querySelector('.full451').textContent=full;
      node.querySelector('.short451').textContent=short;
      node.querySelector('b').textContent=time;
      node.parentElement.setAttribute('aria-label','เปิดปฏิทินโรงเรียนในแท็บใหม่ '+full+' เวลา '+time);
      const key=bangkokDateParts_(date).key;
      if(node.dataset.day&&node.dataset.day!==key)refreshShortcuts451();
      node.dataset.day=key;
    }else node.textContent=full+' '+time;
  }
  setInterval(updateWmkClock_, 30000);

  // Paper statistics are prepared server-side in small batches, never by blocking the dashboard.
  let wmkPaperSummary_ = null;
  let wmkPaperLastPoll_ = 0;
  let wmkPaperLoading_ = false;
  async function refreshWmkPaperStats_(force = false) {
    const counter = document.getElementById('wmk-paper-count');
    if (!state.token || !state.user || wmkPaperLoading_) return;
    if (!force && Date.now() - wmkPaperLastPoll_ < 60000) {
      if (counter && wmkPaperSummary_) counter.textContent = wmkPaperSummary_.complete ?
        `${wmkPaperSummary_.totalPages.toLocaleString('th-TH')} หน้า` : `ตรวจแล้ว ${wmkPaperSummary_.scannedFiles}/${wmkPaperSummary_.totalFiles}`;
      return;
    }
    wmkPaperLoading_ = true;
    wmkPaperLastPoll_ = Date.now();
    if (counter) counter.textContent = 'กำลังตรวจข้อมูล';
    try {
      const summary = await gasCall('wmkGetPaperStats', state.token);
      if(summary?.totalFiles==null||summary.scannedFiles==null||summary.totalPages==null)throw Error('ยังไม่มีสถิติ');
      wmkPaperSummary_ = summary;
      if (counter && counter.isConnected) counter.textContent = wmkPaperSummary_.complete ?
        `${wmkPaperSummary_.totalPages.toLocaleString('th-TH')} หน้า` : `ตรวจแล้ว ${wmkPaperSummary_.scannedFiles}/${wmkPaperSummary_.totalFiles}`;
    } catch (error) {
      if (counter && counter.isConnected) counter.textContent = 'ยังไม่มีสถิติ';
      console.warn('[WMK] paper summary:', error);
    } finally { wmkPaperLoading_ = false; }
  }
  function openWmkPaperStats_() {
    const info = wmkPaperSummary_;
    if (!info) {
      Swal.fire('กำลังตรวจข้อมูล', 'ยังไม่พบสถิติ กรุณาลองใหม่ภายหลัง', 'info');
      refreshWmkPaperStats_(true);
      return;
    }
    const pct = info.totalFiles ? Math.round(info.scannedFiles / info.totalFiles * 100) : 100;
    Swal.fire({
      title: '🌿 สถิติ PDF ทั้งระบบ',
      html: `<div class="wmk-paper-detail">
        <strong>${info.totalPages.toLocaleString('th-TH')} หน้า</strong>
        <p>ตรวจแล้ว ${info.scannedFiles.toLocaleString('th-TH')} / ${info.totalFiles.toLocaleString('th-TH')} ไฟล์ (${pct}%)</p>
        <div class="wmk-paper-progress"><span style="width:${pct}%"></span></div>
        <p>PDF.js ยืนยันแล้ว ${info.exactFiles.toLocaleString('th-TH')} ไฟล์ · ประเมินจากโครงสร้าง PDF ${info.estimatedFiles.toLocaleString('th-TH')} ไฟล์</p>
        <p>ไฟล์ที่ยังระบุจำนวนหน้าไม่ได้ ${info.unknownFiles.toLocaleString('th-TH')} ไฟล์</p>
        <p>ลดการใช้กระดาษโดยประมาณ ${info.totalPages.toLocaleString('th-TH')} แผ่น หากเอกสารที่นับได้ทดแทนการพิมพ์ 1 ชุด</p>
        <small>เป็นค่าประมาณตามจำนวนหน้าที่ตรวจพบ ไม่ใช่การวัดการพิมพ์จริง และอาจยังไม่ครอบคลุมไฟล์ที่ไม่รองรับ</small></div>`,
      confirmButtonText: 'ปิด', showDenyButton: isClericalUser() || isDocumentMaintenanceAdmin(),
      denyButtonText: 'ซิงก์ข้อมูล',
    }).then((r) => { if (r.isDenied) gasCall('wmkStartPaperSync',state.token,true).then(()=>refreshWmkPaperStats_(true)).catch(showError); });
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.auth = true;
