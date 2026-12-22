
  function glyph450(key){
    const icons={
      chart:'M3 3v18h18M7 16v-5m5 5V6m5 10V9',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
      waiting:'M5 3h14M5 21h14M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4',
      menu:'M3 6h18M3 12h18M3 18h18',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      action:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 7v5l3 2',
      inbox:'M3 13l3-9h12l3 9v6H3zM3 13h5l2 3h4l2-3h5',
      all:'M3 5h7l2 2h9v13H3zM3 11h18',acknowledged:'M21 12a9 9 0 1 1-9-9M8 11l4 4 9-10',
      bell:'M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20h4',
      search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
      calendar:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h3',link:'M11 13l2-2m-4 4 6-6M11 5l2-2a6 6 0 0 1 8 8l-3 3M6 10l-3 3a6 6 0 0 0 8 8l2-2',
      logout:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',gear:'M4 8l4-4 3 1 3-1 5 3v4l2 3-3 5h-4l-3 2-5-3v-3l-3-3zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      filter:'M4 5h16M7 12h10M10 19h4',leaf:'M19 3C18 6 3 1 4 13c1 10 18 9 15-10M4 21l11-11',
      clip:'M8 13l7-7a3 3 0 0 1 4 4L9 20a5 5 0 0 1-7-7L13 2M6 16l9-9'
    };
    return icons[key]?`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`:icon411(key);
  }
  const fmt450=n=>Number(n||0).toLocaleString('th-TH');
  function navItems450(){
    const role=normalizedRoleKey(),teacher=role==='ครู',admin=isDocumentMaintenanceAdmin();
    return [
      ...(!teacher&&!admin?[['action',isClericalUser()?'งานรอดำเนินการ':role==='รองผู้อำนวยการ'?'รอพิจารณา':'รอสั่งการ',state.actionDocs]]:[]),
      ...(!admin?[['inbox',teacher?'รอลงชื่อรับทราบ':'หนังสือเข้า',state.inboxDocs]]:[]),
      ['all',teacher?'หนังสือของฉัน':'หนังสือทั้งหมด',state.allDocs],
      ['acknowledged',teacher?'รับทราบแล้ว':'มีผู้รับทราบแล้ว',state.acknowledgedDocs]
    ];
  }
  function desk450(){
    const owner=state.user.userId+'|'+state.user.role;
    if(state.desk450?.owner!==owner)state.desk450={owner,tabs:{}};
    return state.desk450.tabs[state.tab]??={q:'',status:'all',order:'desc',day:'',fy:'',calYear:'',dept:'',owner:'',prio:'',kind:'',route:'',favOnly:false,page:1,top:0,extra:false,calendar:null};
  }
  function fiscal450(d){
    const a=d.createdAt||d.updatedAt;if(!a)return '';
    const t=bangkokDateParts_(a);return t?String(t.year+543+(t.month>=10?1:0)):'';
  }
  function normalize450(s){return String(s||'').toLowerCase().replace(/[๐-๙]/g,x=>String(x.charCodeAt(0)-3664)).replace(/\s/g,'')}
  function userAck450(d){return d.myRecipient?.userId===state.user.userId?d.myRecipient:d.recipients?.find(r=>r.userId===state.user.userId)}
  function stats450(){
    return navItems450().map(([key,label,docs])=>`<button type="button" data-go-tab="${key}" aria-pressed="${key===state.tab}"><i>${glyph450(key)}</i><span>${label}<b data-count450="${key}">${fmt450(docs.length)}</b></span></button>`).join('');
  }
  function refreshShortcuts451(){
    const docs=state.allDocs,today=bangkokDateParts_(new Date()).key;
    const dated=docs.filter(d=>(d.createdAt||d.updatedAt)&&bangkokDateParts_(d.createdAt||d.updatedAt)?.key===today).length;
    const third=normalizedRoleKey()==='ครู'?state.inboxDocs.filter(d=>d.remindedAt).length:docs.filter(d=>d.recipientCount>0&&d.ackCount<d.recipientCount).length;
    [dated,docs.filter(d=>d.priority==='ด่วน').length,third].forEach((count,i)=>{
      const badge=$410('quick451-'+i)?.querySelector?.('small');
      if(badge)badge.textContent=fmt450(count);
    });
  }
  function filterRegister451(status,day=''){
    const tab=status==='notified'?'inbox':'all';
    state.tab=tab;
    const x=desk450();
    Object.assign(x,{q:'',status,day,fy:'',kind:'',route:'',page:1,top:0,calendar:null,extra:!!day,order:'desc'});
    state.documentPage=1;state.calendarFilter=null;
    renderDashboard();
    $410('list450').scrollTop=x.top=0;
  }
  function choose450(tab,reset=false){
    const list=$410('list450');
    if(list&&list.dataset.tab===state.tab)desk450().top=list.scrollTop;
    state.tab=tab;
    if(reset&&state.desk450)delete state.desk450.tabs[tab];
    const x=desk450();state.documentPage=x.page;state.calendarFilter=x.calendar;
    renderDashboard();
    if(reset)$410("list450").scrollTop=x.top=0;
  }
  function options450(list,value){
    return [...new Set([...list,value].filter(Boolean))].sort((a,b)=>b.localeCompare(a,'th')).map(a=>`<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
  }
  function filters450(x){
    return `<div class="filter450">
      <label class="query450">${glyph450('search')}<input id="search-input" type="search" aria-label="ค้นหาหนังสือ" placeholder="ค้นหาเลขรับ เลขที่หนังสือ เรื่อง หรือผู้ส่ง" value="${escapeHtml(x.q)}"></label>
      <select id="doc-filter" aria-label="สถานะ"><option value="all">ทุกสถานะ</option>${stages410.map(s=>'<option>'+s+'</option>').join('')}<option value="unread">ยังไม่รับทราบ</option><option value="read">รับทราบแล้ว</option><option value="incomplete">รับทราบยังไม่ครบ</option><option value="complete">รับทราบครบ</option><option value="urgent">ด่วน</option><option value="notified">มีการเตือนซ้ำ</option></select>
      <select id="sort450" aria-label="เรียงลำดับ"><option value="desc">เลขรับล่าสุด</option><option value="asc">เลขรับเก่าสุด</option><option value="new">อัปเดตล่าสุด</option><option value="urgent">ด่วนก่อน</option><option value="pending">ค้างนานก่อน</option><option value="title">เรื่อง ก–ฮ</option></select>
      <button id="more450" aria-expanded="${x.extra}">${glyph450('filter')} ตัวกรอง</button>
      <button id="clear450" title="ล้างตัวกรอง" aria-label="ล้างตัวกรอง">${glyph450('close')}</button>
    </div>
    <div id="extra450" ${x.extra?'':'hidden'}>
      <label>วันที่รับ<input type="date" id="day450"></label>
      <label>ปีปฏิทิน (พ.ศ.)<select id="calYear498"><option value="">ทุกปี</option>${options450(state.allDocs.map(d=>{const t=bangkokDateParts_(d.createdAt||d.updatedAt);return t?String(t.year+543):'';}),x.calYear)}</select></label>
      <label>ปีงบประมาณ<select id="fy450"><option value="">ทุกปี</option>${options450(state.allDocs.map(fiscal450),x.fy)}</select></label>
      <label>หน่วยงานต้นทาง<select id="dept498"><option value="">ทุกหน่วยงาน</option>${options450(state.allDocs.map(d=>d.fromSender),x.dept)}</select></label>
      <label>ผู้รับผิดชอบ<select id="owner498"><option value="">ทุกคน</option>${options450(state.allDocs.map(d=>d.currentRole),x.owner)}</select></label>
      <label>ชั้นความเร็ว<select id="prio498"><option value="">ทุกระดับ</option>${options450(['ปกติ','ด่วน','ด่วนมาก','ด่วนที่สุด'],x.prio)}</select></label>
      <label>ประเภทหนังสือ<select id="kind450"><option value="">ทุกประเภท</option>${options450(state.allDocs.map(d=>d.documentType||'หนังสือทั่วไป'),x.kind)}</select></label>
      <label>เส้นทาง<select id="route450"><option value="">ทุกเส้นทาง</option><option>ปกติ</option><option>รักษาการ</option><option>ผู้อำนวยการดำเนินงาน</option></select></label>
      <button id="calendar-sort-btn">${glyph450('calendar')} สัปดาห์ / เดือน / ปี</button>
    </div><div id="calendar-active-filter"></div>`;
  }
  function renderDashboard(){
    const teacher=normalizedRoleKey()==='ครู',clerk=isClericalUser(),x=desk450(),items=navItems450();
    const name=escapeHtml(state.user.name||state.user.username),role=escapeHtml(state.user.role);
    const title=teacher?'ห้องทำงานครู':clerk||isDocumentMaintenanceAdmin()?'ทะเบียนหนังสือรับ':'ห้องทำงานผู้บริหาร';
    const tool=(id,icon,label,cls='')=>`<button type="button" id="${id}" class="${cls}" title="${label}" aria-label="${label}">${glyph450(icon)}<span>${label}</span></button>`;
    const tabs=items.map(([key,label,docs])=>`<button data-tab="${key}" title="${label}" aria-label="${label}" ${state.tab===key?'aria-current="page"':''}>${glyph450(key)}<span>${label}</span><small data-count450="${key}">${fmt450(docs.length)}</small></button>`).join('');
    const page=items.find(([key])=>key===state.tab)?.[1]||'รายการหนังสือ';
    const prev=$410('list450');
    if(prev&&prev.dataset.tab===state.tab&&$410('wmk450')?.dataset.owner===state.desk450.owner)x.top=prev.scrollTop;
    root.innerHTML=`<div id="wmk450" class="app-shell" data-owner="${escapeHtml(state.desk450.owner)}">
    <header class="bar450">
      ${tool('wmk-sidebar-collapse-btn','menu','เมนู','icon450')}
      <div class="brand450"><img src="${SCHOOL_LOGO_URL}" alt=""><div>สารบรรณ <b>WMK</b><small>โรงเรียนวัดแม่กะ</small></div></div>
      <a id="wmk-portal-btn" href="https://wmk-portal.vercel.app/" rel="noopener noreferrer" target="_blank">${glyph450('grid')} WMK Portal</a>
      <a id="schoolCalendar451" href="https://wmk-cal2.vercel.app/" target="_blank" rel="noopener noreferrer" title="เปิดปฏิทินโรงเรียนในแท็บใหม่">
        ${glyph450('calendar')}<time id="wmk-clock"><span class="full451"></span><span class="short451"></span><b></b></time></a>
      ${clerk?tool('wmk-worklinks-btn','link','ลิงก์งาน'):''}
      <button type="button" id="wmk-paper-counter" title="สถิติการใช้กระดาษ">${glyph450('leaf')}<span id="wmk-paper-count">— หน้า</span></button>
      ${tool('toggleRail410','bell','แจ้งเตือน','icon450')}
      <button type="button" id="notif-center-btn" class="icon450" title="ศูนย์การแจ้งเตือน & สรุปประจำวัน" aria-label="ศูนย์การแจ้งเตือน">${glyph450('bell')}<span id="notif-badge-497" style="background:#e31837;color:#fff;border-radius:999px;padding:1px 6px;font-size:11px;margin-left:4px" hidden>0</span></button>
      <button id="who450" title="บัญชีของฉัน"><i>${name.slice(0,1)}</i><span>${name}<small>${role}</small></span></button>
      ${tool('settings-btn','gear','ตั้งค่า','icon450')+tool('logout-btn','logout','ออกจากระบบ')}
    </header>
    <main id="desk450" class="desk450 ${readSidebarCollapsed_()&&!window.matchMedia?.('(max-width:960px)')?.matches?'fold450':''} ${state.tab==='telegram'?'tg450':''}">
      <nav class="side450" aria-label="เมนูหลัก">
        ${tool('wmk-sidebar-home','grid','หน้าแรก')}<p>หนังสือรับ</p>${tabs}
        <p>ทางลัด</p>
        ${[['calendar','รับเข้าวันนี้'],['bolt','หนังสือด่วน'],teacher?['bell','มีการเตือนซ้ำ']:['waiting','รับทราบยังไม่ครบ']].map(([icon,label],i)=>`<button class="quick451" type="button" id="quick451-${i}" title="${label}" aria-label="${label}">${glyph450(icon)}<span>${label}</span><small></small></button>`).join('')}
        ${!teacher?tool('tasks49','waiting','ติดตามหนังสือ')+tool('reports49','chart','รายงานสารบรรณ'):''}
        <p>เครื่องมือ</p>
        ${clerk?tool('wmk-telegram-tab','bell','แจ้งเตือน Telegram'):''}
        ${tool('wmk-sidebar-download','down','ดาวน์โหลดเอกสาร')}
        <div class="compactNav450">
          ${tool('compactMe450','gear', 'บัญชีของฉัน')}
          ${tool('compactRefresh450','circle','รีเฟรช')}
          ${clerk?tool('compactLinks450','link','ลิงก์งาน'):''}
          ${tool('compactPaper450','leaf','สถิติการใช้กระดาษ')}
        </div>
        <small>WMK SARABAN &nbsp; 4.9.9</small>
      </nav>
      <section class="board450" id="list450" data-tab="${state.tab}">
        <div class="intro450"><div><h1>${title}</h1><small id="wmk-sync-indicator">อัปเดตข้อมูลอัตโนมัติ</small></div>
        ${tool('refresh-btn','circle','รีเฟรช','icon450')}
        ${clerk?tool('upload-btn','plus','นำเข้าหนังสือ','main450'):''}
        <button id="acknowledge-all-btn" class="main450" ${state.inboxDocs.length&&state.tab==='inbox'?'':'hidden'}>รับทราบทั้งหมด</button></div>
        <div class="stats450">${stats450()}</div>
        <div id="banner450"></div>
        <section class="papers450"><div class="section450"><h2>${page}</h2><span id="total450"></span>
        <button id="urgent450" aria-pressed="false"></button></div>
        ${filters450(x)}
        <div class="smart-bar498" id="smart-bar-498">
          <button type="button" id="fav-filter-498" class="${x.favOnly?'is-on':''}">★ รายการโปรด</button>
          <button type="button" id="recent-docs-498">เปิดล่าสุด</button>
          ${!teacher?'<button type="button" id="proc-report-498">รายงานระยะเวลา</button>':''}
          <button type="button" id="bulk-dl-toggle-498">ดาวน์โหลดหลายไฟล์ (ZIP)</button>
          <button type="button" id="bulk-dl-run-498" class="is-on" hidden>ดาวน์โหลด ZIP ที่เลือก (0)</button>
        </div>
        <div id="wmk-ack-progress" role="status" aria-live="polite" hidden></div>
        <div class="table-wrap"><table aria-label="รายการหนังสือราชการ"><thead><tr><th>เลขรับ / วันที่</th><th>เรื่องและหน่วยงานผู้ส่ง</th><th>สถานะ</th><th>ดำเนินการ</th></tr></thead><tbody id="document-tbody"></tbody></table></div>
        <div id="document-pagination" aria-label="แบ่งหน้า"></div></section>
      </section>${rail410()}</main>
      <nav class="mobile-nav496" id="mobile-nav-496" aria-label="เมนูหลักมือถือ">
        ${items.slice(0,3).map(([key,label,docs])=>`<button type="button" data-mobile-tab="${key}" class="${state.tab===key?'is-active':''}" ${state.tab===key?'aria-current="page"':''}>${glyph450(key)}<span>${escapeHtml(label)}</span>${docs.length?`<small>${docs.length}</small>`:''}</button>`).join('')}
        <button type="button" id="mnav-notif-496">${glyph450('bell')}<span>แจ้งเตือน</span></button>
        <button type="button" id="mnav-settings-496">${glyph450('gear')}<span>ตั้งค่า</span></button>
      </nav></div>`;
    document.documentElement.dataset.frontendVersion='v4.9.9';
    $410('quick451-0').onclick=()=>filterRegister451('all',bangkokDateParts_(new Date()).key);
    $410('quick451-1').onclick=()=>filterRegister451('urgent');
    $410('quick451-2').onclick=()=>filterRegister451(teacher?'notified':'incomplete');
    refreshShortcuts451();
    if(!teacher){
      $410('tasks49').onclick=()=>deskTools49.track();
      $410('reports49').onclick=()=>deskTools49.reports();
    }
    mountRail410();updateWmkClock_();
    const logo=root.querySelector?.('.brand450 img');
    if(logo){
      logo.onerror=()=>logo.hidden=true;
      if(logo.complete&&!logo.naturalWidth)logo.hidden=true;
    }
    for(const [key,target] of Object.entries({Me:'who450',Refresh:'refresh-btn',Paper:'wmk-paper-counter',Links:'wmk-worklinks-btn'})){
      const btn=$410('compact'+key+'450');
      if(btn)btn.onclick=()=>{main.classList.remove('menu450');menu.setAttribute('aria-expanded','false');$410(target)?.click()};
    }
    const main=$410('desk450'),menu=$410('wmk-sidebar-collapse-btn');
    const small=()=>window.matchMedia?.('(max-width:960px)')?.matches;
    menu.setAttribute('aria-expanded',String(!small()&&!readSidebarCollapsed_()));
    menu.onclick=()=>{
      const narrow=small();
      const open=narrow?main.classList.toggle('menu450'):!main.classList.toggle('fold450');
      if(!narrow)writeSidebarCollapsed_(!open);
      else $410('rail410').classList.remove('visible410');
      menu.setAttribute('aria-expanded',String(open));
    };
    main.addEventListener('click',e=>{if(!e.target.closest('.side450'))main.classList.remove('menu450')});
    $410('toggleRail410').addEventListener('click',()=>main.classList.remove('menu450'));
    $410('wmk-sidebar-home').onclick=()=>choose450(items[0][0],true);
    root.querySelectorAll('[data-go-tab],button[data-tab],[data-mobile-tab]').forEach(b=>b.onclick=()=>choose450(b.dataset.goTab||b.dataset.tab||b.dataset.mobileTab));
    const openSettings=()=>window.wmkRunModule410('settings',()=>openSettingsPanel()).catch(()=>{});
    $410('who450').onclick=$410('settings-btn').onclick=$410('mnav-settings-496').onclick=openSettings;
    const openNotifCenter=()=>window.wmkRunModule410('notifications',()=>window.openNotificationCenterModal497?.()).catch(()=>{});
    $410('notif-center-btn').onclick=$410('mnav-notif-496').onclick=openNotifCenter;
    if(!state.userPrefs498Loaded){
      state.userPrefs498Loaded=true;
      gasCall('getUserDocumentPrefs',state.token).then(res=>{
        state.favoriteDocIds=new Set(res?.favorites||[]);
        state.recentDocs498=res?.recent||[];
        if(desk450().favOnly)renderDocumentRows();
      }).catch(()=>{});
      gasCall('getNotificationCenter',state.token).then(res=>{
        const badge=$410('notif-badge-497');
        if(badge&&res?.unreadCount>0){badge.textContent=res.unreadCount;badge.hidden=false;}
      }).catch(()=>{});
    }
    $410('fav-filter-498').onclick=e=>{x.favOnly=!x.favOnly;e.currentTarget.classList.toggle('is-on',x.favOnly);state.documentPage=1;renderDocumentRows();};
    $410('recent-docs-498').onclick=()=>window.wmkRunModule410('upgrade499',()=>window.wmkOpenRecentDocs498()).catch(()=>{});
    if($410('proc-report-498'))$410('proc-report-498').onclick=()=>window.wmkRunModule410('upgrade499',()=>window.wmkOpenProcessingReport498()).catch(()=>{});
    $410('bulk-dl-toggle-498').onclick=e=>{
      state.bulkSelectMode498=!state.bulkSelectMode498;
      if(!state.bulkSelectMode498)state.bulkSelected498=new Set();
      e.currentTarget.classList.toggle('is-on',state.bulkSelectMode498);
      $410('bulk-dl-run-498').hidden=!state.bulkSelectMode498;
      renderDocumentRows();
    };
    $410('bulk-dl-run-498').onclick=()=>window.wmkRunModule410('upgrade499',()=>window.wmkRunBulkZip498(Array.from(state.bulkSelected498||[]))).catch(()=>{});
    ['settings-btn','who450','wmk-sidebar-download','wmk-worklinks-btn'].forEach(id=>{
      const button=$410(id);if(button){const warm=()=>window.wmkEnsureModules410?.(['settings']).catch(()=>{});button.addEventListener('pointerenter',warm,{once:true});button.addEventListener('focus',warm,{once:true});}
    });
    ['upload-btn'].forEach(id=>{const button=$410(id);if(button){const warm=()=>window.wmkEnsureModules410?.(['documents']).catch(()=>{});button.addEventListener('pointerenter',warm,{once:true});button.addEventListener('focus',warm,{once:true});}});
    const telegramButton=$410('wmk-telegram-tab');if(telegramButton){const warm=()=>window.wmkEnsureModules410?.(['notifications']).catch(()=>{});telegramButton.addEventListener('pointerenter',warm,{once:true});telegramButton.addEventListener('focus',warm,{once:true});}
    $410('wmk-paper-counter').onclick=openWmkPaperStats_;refreshWmkPaperStats_();
    $410('wmk-sidebar-download').onclick=()=>window.wmkRunModule410('settings',()=>openDownloadCenter()).catch(()=>{});
    if(clerk){
      $410('upload-btn').onclick=()=>window.wmkRunModule410('documents',()=>openUploadModal()).catch(()=>{});
      $410('wmk-worklinks-btn').onclick=()=>window.wmkRunModule410('settings',()=>openWorkLinksModal()).catch(()=>{});
      $410('wmk-telegram-tab').onclick=()=>window.wmkRunModule410('notifications',()=>choose450('telegram')).catch(()=>{});
      if(state.tab==='telegram')$410('wmk-telegram-tab').setAttribute('aria-current','page');
    }
    $410('refresh-btn').onclick=()=>requestDashboard_(false,true).catch(showError);
    $410('logout-btn').onclick=async()=>{
      if(!confirm('ออกจากระบบทุกแท็บที่ใช้เซสชันนี้หรือไม่'))return;
      const token=state.token;clearSession();try{await gasCall('logout',token)}catch(_){showError(Error('ยังยืนยันการออกจากระบบฝั่งเซิร์ฟเวอร์ไม่ได้'))}
    };
    $410('acknowledge-all-btn').onclick=()=>reviewAck450(state.inboxDocs.map(d=>d.docId),true);
    const update=()=>{state.documentPage=1;renderDocumentRows()};
    $410('search-input').oninput=debounce_(e=>{if(e.target.isConnected){x.q=e.target.value;update()}},140);
    for(const [id,key] of Object.entries({'doc-filter':'status',sort450:'order',day450:'day',fy450:'fy',calYear498:'calYear',dept498:'dept',owner498:'owner',prio498:'prio',kind450:'kind',route450:'route'})){
      const node=$410(id);if(!node)continue;node.value=x[key]||'';
      node.onchange=()=>{x[key]=node.value;if(key==='day'||key==='fy'||key==='calYear'){x.calendar=state.calendarFilter=null;if(node.value){['day','fy','calYear'].filter(k=>k!==key).forEach(k=>{x[k]='';const el=$410(k==='calYear'?'calYear498':k+'450');if(el)el.value='';});}}update()};
    }
    $410('clear450').onclick=()=>choose450(state.tab,true);
    $410('more450').onclick=e=>{x.extra=!x.extra;$410('extra450').hidden=!x.extra;e.currentTarget.setAttribute('aria-expanded',String(x.extra))};
    $410('calendar-sort-btn').onclick=openCalendarSortModal;
    $410('urgent450').onclick=()=>{$410('doc-filter').value=x.status=x.status==='urgent'?'all':'urgent';update()};
    bindDocumentTableEvents_();
    if(state.tab==='telegram'&&clerk)openTelegramManualModal(true);
    else renderDocumentRows();
    if($410('list450'))$410('list450').scrollTop=x.top;
  }
  function repaintDesk450(){
    if(!$410('wmk450')||$410('wmk450').dataset.owner!==state.user.userId+'|'+state.user.role||
      $410('list450')?.dataset.tab!==state.tab||state.tab==='telegram')return false;
    for(const [key,,docs] of navItems450())root.querySelectorAll('[data-count450="'+key+'"]').forEach(n=>n.textContent=fmt450(docs.length));
    $410('acknowledge-all-btn').hidden=state.tab!=='inbox'||!state.inboxDocs.length;
    refreshShortcuts451();
    const old=$410('rail410'),opened=old.classList.contains('visible410'),top=old.scrollTop;
    old.outerHTML=rail410();mountRail410();updateWmkClock_();$410('rail410').scrollTop=top;
    if(opened)$410('rail410').classList.add('visible410');
    renderDocumentRows();return true;
  }

  function currentDocuments() {
    if (state.tab === 'action') return state.actionDocs;
    if (state.tab === 'inbox') return state.inboxDocs;
    if (state.tab === 'acknowledged') return state.acknowledgedDocs;
    if (state.tab === 'completed') return state.completedDocs;
    return state.allDocs;
  }


  function receiveNumberParts(value) {
    const match = String(value || '').trim().replace(/^'/, '').match(/^(\d+)\s*\/\s*(\d{4})$/);
    if (!match) return { valid: false, number: -1, year: -1 };
    return { valid: true, number: Number(match[1]), year: Number(match[2]) };
  }

  function sortDocumentsByReceiveNumberDesc(documents) {
    return [...(documents || [])].sort((a, b) => {
      const left = a._recvParts || receiveNumberParts(a.recvNo);
      const right = b._recvParts || receiveNumberParts(b.recvNo);
      if (left.valid !== right.valid) return right.valid ? 1 : -1;
      if (left.year !== right.year) return right.year - left.year;
      if (left.number !== right.number) return right.number - left.number;
      const bTs = b._ts != null ? b._ts : (new Date(b.updatedAt || b.createdAt || 0).getTime() || 0);
      const aTs = a._ts != null ? a._ts : (new Date(a.updatedAt || a.createdAt || 0).getTime() || 0);
      return bTs - aTs;
    });
  }


  const wmkBangkokDateFormatter_ = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function bangkokDateParts_(value) {
    const date = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) return null;
    const parts = wmkBangkokDateFormatter_.formatToParts(date);
    const map = {};
    parts.forEach((part) => { if (part.type !== 'literal') map[part.type] = part.value; });
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      key: `${map.year}-${map.month}-${map.day}`,
      monthKey: `${map.year}-${map.month}`,
    };
  }

  function currentMonthCalendarFilter_() {
    const parts = bangkokDateParts_(new Date()) || { year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
    return { mode: 'month', year: parts.year, month: parts.month };
  }

  function addUtcDaysToYmd_(ymd, delta) {
    const match = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + Number(delta || 0)));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function weekRangeFromYmd_(ymd) {
    const match = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    const day = d.getUTCDay() || 7; // Monday=1 ... Sunday=7
    const start = addUtcDaysToYmd_(ymd, 1 - day);
    const end = addUtcDaysToYmd_(start, 6);
    return { start, end };
  }

  function filterDocumentsByCalendar_(documents) {
    const docs = [...(documents || [])];
    if (state.tab !== 'all' && !state.calendarFilter?.onTab450) return docs;
    const filter = state.calendarFilter;
    if (!filter) return docs;
    const range = filter.mode === 'week' ? weekRangeFromYmd_(filter.anchor) : null;
    return docs.filter((doc) => {
      const parts = bangkokDateParts_(doc.createdAt || doc.updatedAt);
      if (!parts) return false;
      if (filter.mode === 'year') return parts.year === Number(filter.year);
      if (filter.mode === 'week') {
        return !!range && parts.key >= range.start && parts.key <= range.end;
      }
      return parts.year === Number(filter.year) && parts.month === Number(filter.month);
    });
  }

  function thaiMonthName_(month) {
    return ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'][Number(month) - 1] || '';
  }

  function calendarFilterLabel_() {
    const filter = state.calendarFilter || currentMonthCalendarFilter_();
    if (filter.mode === 'year') return `รายปี พ.ศ. ${Number(filter.year) + 543}`;
    if (filter.mode === 'week') {
      const range = weekRangeFromYmd_(filter.anchor);
      if (!range) return 'รายสัปดาห์';
      const [sy, sm, sd] = range.start.split('-').map(Number);
      const [ey, em, ed] = range.end.split('-').map(Number);
      return `รายสัปดาห์ ${sd} ${thaiMonthName_(sm)} ${sy + 543} – ${ed} ${thaiMonthName_(em)} ${ey + 543}`;
    }
    return `รายเดือน ${thaiMonthName_(filter.month)} ${Number(filter.year) + 543}`;
  }

  function renderCalendarActiveFilter_() {
    const host = document.getElementById('calendar-active-filter');
    if (!host) return;
    if (state.tab !== 'all') {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = `<div class="calendar-filter-chip"><span>📅 ${escapeHtml(calendarFilterLabel_())}</span><button id="calendar-change-filter" type="button">เปลี่ยนช่วง</button></div>`;
    document.getElementById('calendar-change-filter')?.addEventListener('click', openCalendarSortModal);
  }

  async function openCalendarSortModal() {
    const allDocs = state.allDocs || [];
    const years = Array.from(new Set(allDocs.map((doc) => bangkokDateParts_(doc.createdAt || doc.updatedAt)?.year).filter(Boolean))).sort((a, b) => b - a);
    const nowParts = bangkokDateParts_(new Date());
    if (nowParts && !years.includes(nowParts.year)) years.unshift(nowParts.year);
    const current = state.calendarFilter || currentMonthCalendarFilter_();
    const defaultAnchor = current.mode === 'week' && current.anchor ? current.anchor : (nowParts?.key || new Date().toISOString().slice(0, 10));
    const defaultMonth = `${Number(current.year || nowParts.year)}-${String(Number(current.month || nowParts.month)).padStart(2, '0')}`;
    const defaultYear = Number(current.year || nowParts.year);
    let selectedMode = current.mode || 'month';

    const result = await Swal.fire({
      title: '📅 จัดเรียงตามปฏิทิน',
      html: `<div class="calendar-sort-dialog">
        <div class="calendar-mode-buttons">
          <button type="button" data-calendar-mode="week">รายสัปดาห์</button>
          <button type="button" data-calendar-mode="month">รายเดือน</button>
          <button type="button" data-calendar-mode="year">รายปี</button>
        </div>
        <div id="calendar-sort-input-host"></div>
        <p class="calendar-sort-note">เอกสารจะอ้างอิงวันที่ลงรับ และหนังสือทั้งหมดจะแสดงรายเดือนเป็นค่าเริ่มต้น</p>
      </div>`,
      showCancelButton: true,
      confirmButtonText: 'แสดงเอกสาร',
      cancelButtonText: 'ยกเลิก',
      didOpen: () => {
        const popup = Swal.getPopup();
        const host = popup.querySelector('#calendar-sort-input-host');
        const buttons = [...popup.querySelectorAll('[data-calendar-mode]')];
        const renderInput = () => {
          buttons.forEach((button) => button.classList.toggle('active', button.dataset.calendarMode === selectedMode));
          if (selectedMode === 'week') {
            host.innerHTML = `<label>เลือกวันที่ในสัปดาห์<input id="calendar-week-anchor" type="date" class="input" value="${escapeHtml(defaultAnchor)}"></label>`;
          } else if (selectedMode === 'year') {
            host.innerHTML = `<label>เลือกปี<select id="calendar-year" class="input">${years.map((year) => `<option value="${year}" ${year === defaultYear ? 'selected' : ''}>พ.ศ. ${year + 543}</option>`).join('')}</select></label>`;
          } else {
            host.innerHTML = `<label>เลือกเดือน<input id="calendar-month" type="month" class="input" value="${escapeHtml(defaultMonth)}"></label>`;
          }
        };
        buttons.forEach((button) => button.addEventListener('click', () => {
          selectedMode = button.dataset.calendarMode;
          renderInput();
        }));
        renderInput();
      },
      preConfirm: () => {
        const popup = Swal.getPopup();
        if (selectedMode === 'week') {
          const anchor = popup.querySelector('#calendar-week-anchor')?.value || '';
          if (!anchor) {
            Swal.showValidationMessage('กรุณาเลือกวันที่');
            return false;
          }
          return { mode: 'week', anchor };
        }
        if (selectedMode === 'year') {
          return { mode: 'year', year: Number(popup.querySelector('#calendar-year')?.value || defaultYear) };
        }
        const monthValue = popup.querySelector('#calendar-month')?.value || '';
        const match = monthValue.match(/^(\d{4})-(\d{2})$/);
        if (!match) {
          Swal.showValidationMessage('กรุณาเลือกเดือน');
          return false;
        }
        return { mode: 'month', year: Number(match[1]), month: Number(match[2]) };
      },
    });
    if (!result.isConfirmed || !result.value) return;
    state.calendarFilter = result.value;
    const x=desk450();x.calendar=state.calendarFilter={...result.value,onTab450:true};x.day=x.fy='';
    state.documentPage=1;
    renderDashboard();
  }

  function renderDocumentPagination_(totalCount) {
    const host = document.getElementById('document-pagination');
    if (!host) return;
    const pageSize = Number(state.displaySettings?.pageSize || 25);
    const totalPages = Math.max(1, Math.ceil(Number(totalCount || 0) / pageSize));
    state.documentPage = Math.max(1, Math.min(totalPages, Number(state.documentPage || 1)));
    if (totalPages <= 1) {
      host.innerHTML = totalCount ? `<span class="pagination-info">แสดง ${totalCount} รายการ</span>` : '';
      return;
    }
    const visible = [];
    const start = Math.max(1, state.documentPage - 2);
    const end = Math.min(totalPages, state.documentPage + 2);
    for (let page = start; page <= end; page += 1) visible.push(page);
    host.innerHTML = `<button type="button" class="btn-page" data-doc-page="${state.documentPage - 1}" ${state.documentPage <= 1 ? 'disabled' : ''}>← ก่อนหน้า</button>
      ${visible.map((page) => `<button type="button" class="btn-page ${page === state.documentPage ? 'active' : ''}" data-doc-page="${page}">${page}</button>`).join('')}
      <button type="button" class="btn-page" data-doc-page="${state.documentPage + 1}" ${state.documentPage >= totalPages ? 'disabled' : ''}>ถัดไป →</button>
      <span class="pagination-info">หน้า ${state.documentPage}/${totalPages} · ${totalCount} รายการ</span>`;
    host.querySelectorAll('[data-doc-page]').forEach((button) => {
      button.onclick = () => {
        const page = Number(button.dataset.docPage);
        if (!Number.isFinite(page) || page < 1 || page > totalPages) return;
        state.documentPage = page;
        renderDocumentRows();
        document.querySelector('.table-wrap')?.scrollIntoView({ behavior: state.displaySettings?.reducedMotion ? 'auto' : 'smooth', block: 'start' });
      };
    });
  }

  function acknowledgementButtonClass(doc) {
    const circular = doc?.dispatchMode === 'เวียนคณะครู' || doc?.dispatchType === 'เวียนคณะครู';
    const urgent = doc?.priority === 'ด่วน';
    if (circular && urgent) return 'ack-btn-circular-urgent';
    if (circular) return 'ack-btn-circular';
    if (urgent) return 'ack-btn-urgent';
    return 'ack-btn-normal';
  }


  function renderDocumentRows(){
    const tbody=$410('document-tbody');if(!tbody)return;
    const x=desk450(),teacher=normalizedRoleKey()==='ครู';
    x.q=$410('search-input')?.value||'';x.status=$410('doc-filter')?.value||'all';
    x.calendar=state.calendarFilter;
    const query=normalize450(x.q),filter=x.status;
    const list=currentDocuments();
    $410('urgent450').textContent='ด่วน '+fmt450(list.filter(d=>d.priority==='ด่วน').length);
    $410('urgent450').setAttribute('aria-pressed',String(filter==='urgent'));
    const alerts=state.inboxDocs.filter(d=>d.remindedAt);
    const banner=$410('banner450');
    banner.innerHTML=alerts.length?`<button>${glyph450('bell')} ธุรการเตือนให้รับทราบ ${alerts.length} ฉบับ · ดูรายการ</button>`:'';
    if(banner.firstElementChild)banner.firstElementChild.onclick=()=>{choose450('inbox',true);$410('doc-filter').value='notified';renderDocumentRows()};
    if(typeof deskTools49!=='undefined')deskTools49.alerts(banner);
    const chip=$410('calendar-active-filter');
    chip.innerHTML=x.calendar?`<button>${escapeHtml(calendarFilterLabel_())} ×</button>`:'';
    if(chip.firstElementChild)chip.firstElementChild.onclick=()=>{state.calendarFilter=x.calendar=null;state.documentPage=1;renderDocumentRows()};
    const rows=filterDocumentsByCalendar_(list).filter(d=>{
      if(x.favOnly&&!state.favoriteDocIds?.has(d.docId))return false;
      if(x.calYear){const t=bangkokDateParts_(d.createdAt||d.updatedAt);if(!t||String(t.year+543)!==x.calYear)return false;}
      if(x.dept&&(d.fromSender||'')!==x.dept)return false;
      if(x.owner&&(d.currentRole||'')!==x.owner)return false;
      if(x.prio&&(d.priority||'ปกติ')!==x.prio)return false;
      if(x.fy&&fiscal450(d)!==x.fy||x.day&&(!(d.createdAt||d.updatedAt)||bangkokDateParts_(d.createdAt||d.updatedAt)?.key!==x.day))return false;
      if(x.kind&&(d.documentType||'หนังสือทั่วไป')!==x.kind||x.route&&(d.operationMode||'ปกติ')!==x.route)return false;
      if(query&&!normalize450([d.referenceNo,d.recvNo,d.subject,d.fromSender,d.status,d.documentType,d.operationMode,d.dispatchMode,d.priority].join(' ')).includes(query))return false;
      const own=userAck450(d);
      if(stages410.includes(filter))return stage410(d)===filter;
      if(filter==='unread')return own?!own.acknowledgedAt:d.ackCount<d.recipientCount;
      if(filter==='read')return !!own?.acknowledgedAt;
      if(filter==='incomplete')return d.recipientCount>0&&d.ackCount<d.recipientCount;
      if(filter==='complete')return d.recipientCount>0&&d.ackCount===d.recipientCount;
      if(filter==='urgent')return d.priority==='ด่วน';
      if(filter==='notified')return !!d.remindedAt;
      return true;
    });
    const docs=sortDocumentsByReceiveNumberDesc(rows);
    if(x.order==='asc')docs.reverse();
    if(x.order==='new')docs.sort((a,b)=>b._ts-a._ts);
    if(x.order==='pending')docs.sort((a,b)=>a._ts-b._ts);
    if(x.order==='title')docs.sort((a,b)=>String(a.subject||'').localeCompare(b.subject||'','th'));
    if(x.order==='urgent')docs.sort((a,b)=>Number(b.priority==='ด่วน')-Number(a.priority==='ด่วน'));
    renderDocumentPagination_(docs.length);x.page=state.documentPage;
    $410('total450').textContent=fmt450(docs.length)+' ฉบับ';
    const pageSize=Number(state.displaySettings?.pageSize||25),queue=new Set(state.actionDocs.map(d=>d.docId));
    const html=docs.slice((x.page-1)*pageSize,x.page*pageSize).map(d=>{
      const id=escapeHtml(d.docId),own=userAck450(d),total=+d.recipientCount||0,count=+d.ackCount||0;
      const urgent=d.priority==='ด่วน',finished=stage410(d)===stages410[2];
      const cmd=(css,label,icon='')=>`<button type="button" data-doc-id="${id}" class="${css}">${icon?glyph450(icon):''}${label}</button>`;
      const progress=total?cmd('ack-status-btn meter450',`<span>รับทราบ ${count}/${total} <b>${Math.round(count*100/total)}%</b></span><progress max="${total}" value="${count}"></progress>`):'';
      const action=isDocumentMaintenanceAdmin()?cmd('admin-edit-doc-btn','แก้ไขเอกสาร'):
        queue.has(d.docId)&&!teacher?cmd('action-doc-btn main450',isClericalUser()?(d.status==='รอธุรการจ่ายเรื่องให้ผู้รับ'?'จ่ายหนังสือ':'ประทับตรา'):normalizedRoleKey()==='รองผู้อำนวยการ'?'พิจารณา':'สั่งการ'):'';
      const ack=own&&!own.acknowledgedAt?cmd('acknowledge-btn '+acknowledgementButtonClass(d),'รับทราบ'):'';
      const badge=teacher&&own?(own.acknowledgedAt?'รับทราบแล้ว':'รอรับทราบ'):stage410(d);
      const stamp=own?.acknowledgedAt?'รับทราบ '+date410(own.acknowledgedAt):own?.openedAt?'เปิดอ่านแล้ว':'';
      const isFav=!!state.favoriteDocIds?.has(d.docId);
      const isBulk=!!state.bulkSelectMode498,isChecked=!!state.bulkSelected498?.has(d.docId);
      return `<tr data-key="${id}">
        <td>${isBulk?`<input type="checkbox" class="bulk-doc-cb498" data-doc-id="${id}" ${isChecked?'checked':''} style="margin-right:6px;width:18px;height:18px">`:''}<strong>${escapeHtml(d.recvNo)}</strong><small>${d.createdAt?escapeHtml(new Date(d.createdAt).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bangkok'})):'—'}</small></td>
        <td><button type="button" class="fav-btn498" data-doc-id="${id}" title="รายการโปรด" style="border:0;background:transparent;cursor:pointer;font-size:16px;color:${isFav?'#eab308':'#cbd5e1'};margin-right:4px">${isFav?'★':'☆'}</button>${urgent?'<em class="urgent450">ด่วน</em>':''}${d.remindedAt?'<em class="urgent450">เตือนซ้ำ</em>':''}${cmd('detailBtn410 subject450',escapeHtml(d.subject))}
        <small>${d.referenceNo?escapeHtml(d.referenceNo)+' · ':''}${escapeHtml(d.fromSender)} ${d.attachmentCount?' · '+d.attachmentCount+' ไฟล์':''}</small>
        ${d.operationMode||d.dispatchMode||d.dispatchType?'<small>'+escapeHtml([d.operationMode,d.dispatchMode||d.dispatchType].filter(Boolean).join(' · '))+'</small>':''}
        ${d.due49&&!finished?'<small class="when49">ครบกำหนด '+escapeHtml(deskTools49.date(d.due49))+'</small>':''}
        ${stamp?'<small>'+escapeHtml(stamp)+'</small>':''}</td>
        <td><span class="stage450 ${teacher?own?.acknowledgedAt?'done':'':' '+(finished?'done':'')}">${badge}</span>
        ${!total?'<small>'+escapeHtml(d.status)+'</small>':progress}</td>
        <td><div class="actions450">${action}${cmd('view-doc-btn','เปิดอ่าน','file')}${ack}
        <details class="wmk-smart-more"><summary aria-label="เพิ่มเติม">•••</summary><div>
        ${cmd('detailBtn410','ข้อมูลและเส้นทาง','action')}
        ${cmd('attachment-btn','ไฟล์แนบ / รวม PDF ('+Number(d.attachmentCount||0)+')','clip')}
        ${isClericalUser()&&total?cmd('reminder-doc-btn','แจ้งเตือน Telegram','send'):''}
        ${total?cmd('ack-status-btn','ติดตามผู้รับ','people'):''}</div></details></div></td></tr>`;
    });
    if(!html.length)html.push('<tr class="empty450"><td colspan="4">ไม่มีหนังสือในรายการนี้ ลองเลือกหมวดอื่นหรือล้างตัวกรอง</td></tr>');
    if(!tbody.children)tbody.innerHTML=html.join('');
    else{
      // Keep identical rows, keyboard focus and the current scroll position during polling.
      const saved=new Map([...tbody.children].map(row=>[row.dataset.key,row]));
      const parser=document.createElement('tbody');
      html.forEach((text,i)=>{
        const key=docs[(x.page-1)*pageSize+i]?.docId;
        let row=saved.get(key);
        if(!row||row._source450!==text){
          parser.innerHTML=text;row=parser.firstElementChild;row._source450=text;
        }
        if(row!==tbody.children[i])tbody.insertBefore(row,tbody.children[i]||null);
      });
      while(tbody.children.length>html.length)tbody.lastElementChild.remove();
    }
    paintAckProgress_();
  }
  async function reviewAck450(ids,batch){
    const token=state.token,uid=state.user.userId;
    const pending=ids.map(findDoc).filter(d=>d&&userAck450(d)&&!userAck450(d).acknowledgedAt);
    if(!pending.length)return;
    if(!state.user.signatureConfigured)return Swal.fire('ยังไม่มีลายเซ็น','กรุณาติดต่อผู้ดูแลระบบเพื่อเพิ่มลายเซ็น','warning');
    const answer=await Swal.fire({title:batch?'ลงชื่อรับทราบทั้งหมด':'ยืนยันการรับทราบ',
      html:`<div class="review411"><b>${escapeHtml(state.user.name)}</b><p>${batch?'ทุกฉบับในกล่องเข้า รวมรายการที่ตัวกรองซ่อนไว้':'หนังสือที่เลือก'} · ${pending.length} ฉบับ</p><ol>${pending.map(d=>`<li>${escapeHtml(d.recvNo)} · ${escapeHtml(d.subject)}</li>`).join('')}</ol></div>`,
      confirmButtonText:'รับทราบ '+pending.length+' ฉบับ',cancelButtonText:'กลับ',focusCancel:true,showCancelButton:true,confirmButtonColor:'#c41739'});
    if(!answer.isConfirmed||state.token!==token||uid!==state.user?.userId)return;
    const remaining=pending.filter(d=>{const now=findDoc(d.docId);return now&&userAck450(now)&&!userAck450(now).acknowledgedAt&&now.currentFileId===d.currentFileId});
    if(remaining.length!==pending.length)return Swal.fire('รายการเปลี่ยนแปลง','โปรดตรวจรายการอีกครั้ง','info');
    return enqueueAck_(remaining.map(d=>d.docId),batch);
  }

  function bindDocumentTableEvents_() {
    const tbody = document.getElementById('document-tbody');
    if (!tbody || tbody.dataset.wmkBound === '1') return;
    tbody.dataset.wmkBound = '1';

    tbody.addEventListener('toggle', (event) => {
      const menu = event.target;
      if (!menu || !menu.classList?.contains('wmk-smart-more') || !menu.open) return;
      const pop=menu.querySelector('div');
      if(pop){
        pop.style.removeProperty('transform');
        const edge=pop.getBoundingClientRect();
        const dx=Math.max(8-edge.left,Math.min(0,window.innerWidth-8-edge.right));
        if(dx)pop.style.transform='translateX('+dx+'px)';
        if(edge.bottom>innerHeight)pop.scrollIntoView({block:'nearest'});
      }
      tbody.querySelectorAll('.wmk-smart-more[open]').forEach((other) => {
        if (other !== menu) other.open = false;
      });
    }, true);

    tbody.addEventListener('click', (event) => {
      const cb = event.target.closest('.bulk-doc-cb498');
      if (cb && tbody.contains(cb)) {
        state.bulkSelected498 = state.bulkSelected498 || new Set();
        if (cb.checked) state.bulkSelected498.add(cb.dataset.docId);
        else state.bulkSelected498.delete(cb.dataset.docId);
        const runBtn = $410('bulk-dl-run-498');
        if (runBtn) runBtn.textContent = `ดาวน์โหลด ZIP ที่เลือก (${state.bulkSelected498.size})`;
        return;
      }
      const favBtn = event.target.closest('.fav-btn498');
      if (favBtn && tbody.contains(favBtn)) {
        const docId = favBtn.dataset.docId;
        gasCall('toggleFavoriteDocument', state.token, docId).then(res => {
          state.favoriteDocIds = new Set(res?.favorites || []);
          renderDocumentRows();
        }).catch(showError);
        return;
      }
      const button = event.target.closest('button');
      if (!button || !tbody.contains(button)) return;
      const parentMenu = button.closest('.wmk-smart-more');
      if (parentMenu) parentMenu.open = false;
      if (!button.dataset.docId) return;
      if(button.classList.contains('detailBtn410'))return detail410(button.dataset.docId);
      if (button.classList.contains('action-doc-btn')) return window.wmkRunModule410('pdf-editor',()=>openWorkspace(button.dataset.docId,true)).catch(()=>{});
      if (button.classList.contains('admin-edit-doc-btn')) return window.wmkRunModule410('notifications',()=>openSystemAdminDocumentEditor(button.dataset.docId)).catch(()=>{});
      if (button.classList.contains('view-doc-btn')) return window.wmkRunModule410('notifications',()=>openQuickDocumentViewer(button.dataset.docId)).catch(()=>{});
      if (button.classList.contains('acknowledge-btn')) return reviewAck450([button.dataset.docId],false);
      if (button.classList.contains('ack-status-btn')) return window.wmkRunModule410('notifications',()=>showAckStatus(button.dataset.docId)).catch(()=>{});
      if (button.classList.contains('attachment-btn')) return window.wmkRunModule410('notifications',()=>openAttachments(button.dataset.docId)).catch(()=>{});
      if (button.classList.contains('reminder-doc-btn')) return window.wmkRunModule410('notifications',()=>openTelegramManualModal()).catch(()=>{});
    });

    let intentTimer=null,intentButton=null;
    const warmDocumentIntent=btn=>{
      if(!btn?.dataset?.docId)return;
      const module=btn.classList.contains('action-doc-btn')?'pdf-editor':'notifications';
      window.wmkEnsureModules410?.([module]).catch(()=>{});
      prefetchDocumentFile_(btn.dataset.docId,btn.classList.contains('action-doc-btn'));
    };
    tbody.addEventListener('pointerover',event=>{
      if(event.pointerType==='touch')return;
      const btn=event.target.closest('.view-doc-btn,.action-doc-btn');
      if(!btn||btn.contains(event.relatedTarget))return;
      clearTimeout(intentTimer);intentButton=btn;
      intentTimer=setTimeout(()=>{if(intentButton===btn&&btn.isConnected)warmDocumentIntent(btn);},130);
    });
    tbody.addEventListener('pointerout',event=>{
      const btn=event.target.closest('.view-doc-btn,.action-doc-btn');
      if(btn&&!btn.contains(event.relatedTarget)){clearTimeout(intentTimer);if(intentButton===btn)intentButton=null;}
    });
    tbody.addEventListener('pointerdown',event=>{
      const btn=event.target.closest('.view-doc-btn,.action-doc-btn');if(btn)warmDocumentIntent(btn);
    },{passive:true});
    tbody.addEventListener('focusin',event=>{const btn=event.target.closest('.view-doc-btn,.action-doc-btn');if(btn)warmDocumentIntent(btn);});
    tbody.addEventListener('touchstart',event=>{const btn=event.target.closest('.view-doc-btn,.action-doc-btn');if(btn)warmDocumentIntent(btn);},{passive:true});
  }


  function findDoc(docId) {
    return docByIdMap_.get(docId) || [...state.actionDocs, ...state.inboxDocs, ...state.acknowledgedDocs, ...state.completedDocs, ...state.allDocs].find((doc) => doc.docId === docId);
  }


  const MAX_CLIENT_PDF_BYTES = 15 * 1024 * 1024;

  function selectedFiles(input) {
    return [...(input?.files || [])];
  }

  function validatePdfFiles(files, requireAtLeastOne = true) {
    const list = [...(files || [])];
    if (requireAtLeastOne && !list.length) throw new Error('กรุณาเลือกไฟล์ PDF อย่างน้อย 1 ไฟล์');
    list.forEach((file) => {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (!isPdf) throw new Error(`ไฟล์ ${file.name || '-'} ไม่ใช่ PDF`);
      if (Number(file.size || 0) <= 0) throw new Error(`ไฟล์ ${file.name || '-'} ว่างเปล่า`);
      if (Number(file.size || 0) > MAX_CLIENT_PDF_BYTES) throw new Error(`ไฟล์ ${file.name || '-'} มีขนาดเกิน 15 MB`);
    });
    return list;
  }

  function renderPdfSelection(input, host, prefixText = '') {
    if (!host) return;
    const files = selectedFiles(input);
    if (!files.length) {
      host.innerHTML = '<span class="text-slate-400">ยังไม่ได้เลือกไฟล์</span>';
      return;
    }
    host.innerHTML = `${prefixText ? `<div class="merge-prefix-note">${escapeHtml(prefixText)}</div>` : ''}<ol class="pdf-order-list">${files.map((file, index) => `<li><b>${index + 1}.</b><span>${escapeHtml(file.name)}</span><small>${(file.size / (1024 * 1024)).toFixed(2)} MB</small></li>`).join('')}</ol>`;
  }

  async function mergePdfFiles(files, options = {}) {
    await window.wmkEnsureLibraries(['pdfLib']);
    const list = validatePdfFiles(files);
    const output = await PDFLib.PDFDocument.create();
    let pageCount = 0;

    const appendBytes = async (bytes, label) => {
      let source;
      try {
        source = await PDFLib.PDFDocument.load(bytes);
      } catch (error) {
        throw new Error(`ไม่สามารถเปิด PDF ${label || ''} ได้ อาจมีรหัสผ่านหรือไฟล์เสีย`);
      }
      const indices = source.getPageIndices();
      if (!indices.length) throw new Error(`PDF ${label || ''} ไม่มีหน้าเอกสาร`);
      const pages = await output.copyPages(source, indices);
      pages.forEach((page) => output.addPage(page));
      pageCount += pages.length;
    };

    if (options.prependBase64) {
      await appendBytes(base64ToUint8Array(options.prependBase64), options.prependLabel || 'เอกสารหลัก');
    }

    for (const file of list) {
      await appendBytes(new Uint8Array(await file.arrayBuffer()), file.name);
    }

    const mergedBytes = await output.save({ useObjectStreams: true });
    if (mergedBytes.length > MAX_CLIENT_PDF_BYTES) {
      throw new Error(`ไฟล์ที่รวมแล้วมีขนาด ${(mergedBytes.length / (1024 * 1024)).toFixed(2)} MB เกินขีดจำกัด 15 MB กรุณาลดจำนวนหรือบีบอัดไฟล์ก่อน`);
    }
    const name = String(options.fileName || `รวมเอกสาร-${Date.now()}.pdf`).replace(/[\\/:*?"<>|]/g, '_');
    return {
      file: new File([mergedBytes], name, { type: 'application/pdf', lastModified: Date.now() }),
      pageCount,
      size: mergedBytes.length,
    };
  }

  function buildFileUploadForm(fileFieldName, file, fields = {}) {
    if (typeof DataTransfer === 'undefined') {
      throw new Error('เบราว์เซอร์นี้ไม่รองรับการเตรียมไฟล์ กรุณาเปิดด้วย Google Chrome รุ่นปัจจุบัน');
    }
    const form = document.createElement('form');
    form.className = 'hide';
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value == null ? '' : String(value);
      form.appendChild(input);
    });
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.name = fileFieldName;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    form.appendChild(fileInput);
    document.body.appendChild(form);
    return form;
  }

  async function uploadFileForm(functionName, fileFieldName, file, fields) {
    if (functionName === 'uploadNewDocument') {
      // Some image exporters send a valid .pdf with an empty/generic MIME type.
      // Preserve the bytes, and never relabel a raw image as a PDF.
      const head = await file.slice(0, 1024).text();
      if (!head.includes('%PDF-')) throw new Error('ไม่พบส่วนหัว PDF กรุณาตรวจสอบไฟล์ที่แปลงจากภาพ');
      if (file.type !== 'application/pdf') {
        if (file.type && file.type !== 'application/octet-stream') throw new Error('ชนิดไฟล์ไม่ตรงกับ PDF');
        file = new File([file], file.name, {type:'application/pdf', lastModified:file.lastModified});
      }
    }
    const form = buildFileUploadForm(fileFieldName, file, fields);
    try {
      return await gasCall(functionName, form);
    } finally {
      form.remove();
    }
  }

  async function uploadAttachmentFile(docId, file) {
    return uploadFileForm('uploadAttachment', 'attachmentFile', file, {
      sessionToken: state.token,
      docId,
    });
  }
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.dashboard = true;
