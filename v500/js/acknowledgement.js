  // One in-memory worker per login. Never persist tokens, signatures or PDFs.
  let ackQueue_ = newAckQueue_();
  function newAckQueue_() {
    return { rows: new Map(), jobs: [], worker: null, next: 0, batch: false };
  }

  function resetAcknowledgements_() { ackQueue_ = newAckQueue_(); }

  function paintAckProgress_() {
    const rows = ackQueue_.rows;
    const counts = {pending:0, success:0, failed:0};
    rows.forEach(item => counts[item.status]++);
    const status = document.getElementById('wmk-ack-progress');
    if (status) {
      status.hidden = !rows.size;
      status.textContent = rows.size
        ? 'รอบันทึก ' + counts.pending + ' · สำเร็จ ' + counts.success + ' · ไม่สำเร็จ ' + counts.failed
        : '';
      if (counts.failed) {
        const failed = [...rows.values()].find(item => item.status === 'failed');
        status.textContent += ' — ' + failed.error + ' (ลองอีกครั้งได้ที่จดหมายเข้า)';
      }
    }
    document.querySelectorAll('.acknowledge-btn').forEach(button => {
      const item = rows.get(button.dataset.docId);
      if (!item) return;
      button.disabled = item.status !== 'failed';
      button.dataset.status = item.status;
      button.textContent = { pending:'รอบันทึก…', success:'รับทราบแล้ว', failed:'ลองอีกครั้ง' }[item.status];
      button.title = item.error || '';
    });
    const all = document.getElementById('acknowledge-all-btn');
    if (all) {
      all.disabled = counts.pending > 0;
      all.textContent = counts.pending ? 'รอบันทึก ' + counts.pending + ' ฉบับ' : '✅ รับทราบทั้งหมด';
    }
  }

  function acknowledge(docId) { return enqueueAck_([docId], false); }

  function acknowledgeAllPendingDocuments() {
    const ids=state.inboxDocs.filter(doc=>doc.myRecipient?.userId===state.user.userId&&!doc.myRecipient.acknowledgedAt).map(doc=>doc.docId);
    return enqueueAck_(ids, true);
  }

  function enqueueAck_(ids,batch){
    if(!window.__WMK_MODULE_READY__?.documents)return window.wmkEnsureModules410(['documents']).then(()=>enqueueAck_(ids,batch));
    if (!state.user?.signatureConfigured) {
      return Swal.fire('ยังไม่มีลายเซ็น', 'กรุณาส่งลายเซ็นต์ให้ผู้ดูแลระบบ', 'warning');
    }
    const q = ackQueue_;
    const token = state.token;
    if (!token) return;
    if (!q.worker) {
      // Keep failed rows retryable. Retire completed jobs only once the server
      // has removed them from the inbox, so a stale refresh cannot enqueue twice.
      const pendingIds = new Set(state.inboxDocs.map(doc => doc.docId));
      for (const [id, row] of q.rows) {
        if (!pendingIds.has(id) && row.status !== 'pending') q.rows.delete(id);
      }
    }
    for (const id of ids) {
      const previous = q.rows.get(id);
      if (previous && previous.status !== 'failed') continue;
      const job = { id, status:'pending' };
      q.rows.set(id, job);
      q.jobs.push(job);
    }
    if (batch && q.jobs.length) q.batch = true;
    paintAckProgress_();
    if (!q.worker && q.jobs.length) {
      q.worker = drainAcknowledgements_(q, token).finally(() => {
        q.worker = null;
        q.batch = false;
        if (q === ackQueue_) paintAckProgress_();
      });
    }
    return q.worker;
  }

  async function drainAcknowledgements_(q, token) {
    const current = () => q === ackQueue_ && token === state.token;
    async function beforeCall() {
      while (q.batch && performance.now() < q.next && current()) {
        await new Promise(resolve => setTimeout(resolve, Math.ceil(q.next - performance.now())));
      }
      if (!current()) throw new Error('เซสชันเปลี่ยนแล้ว');
      if (!navigator.onLine) throw new Error('ออฟไลน์ กรุณาเชื่อมต่อแล้วลองอีกครั้ง');
      q.next = performance.now() + 1000;
    }
    do {
      let changed = false;
      while (q.jobs.length && current()) {
        const job = q.jobs.shift();
        try {
          const save = () => acknowledgeOneDocument_(job.id, token, beforeCall);
          // Serialize same-document attempts across tabs where Web Locks is supported.
          if (navigator.locks?.request) await navigator.locks.request('wmk-ack-' + job.id, save);
          else await save();
          if (!current()) return;
          job.status = 'success';
          changed = true;
          quickPdfCache.delete(job.id);
          quickPdfPrefetch.delete(job.id);
        } catch (error) {
          if (!current()) return;
          job.status = 'failed';
          job.error = error?.message || 'บันทึกไม่สำเร็จ';
        }
        paintAckProgress_();
      }
      if (changed && current()) {
        notifyDashboardChange_();
        try {
          await beforeCall();
          await requestDashboard_(true, true);
        } catch (_) {
          if (current()) updateDashboardSyncIndicator_('บันทึกแล้ว • กรุณารีเฟรชรายการ', true);
        }
      }
    } while (q.jobs.length && current());
  }



;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.acknowledgement = true;
