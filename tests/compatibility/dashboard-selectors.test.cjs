const test = require('node:test');
const assert = require('node:assert/strict');

test('dashboard selector preserves receive-number ordering, acknowledgement filters, and pagination', async () => {
  const { selectDashboardDocuments } = await import('../../src/features/dashboard/documentSelectors.mjs');
  const dashboard = {
    actionDocs: [], inboxDocs: [
      { docId: 'd1', recvNo: '2/2568', subject: 'Alpha', fromSender: 'School', status: 'รอรับทราบ', ackCount: 0, recipientCount: 2, recipients: [{ userId: 'u1' }] },
      { docId: 'd2', recvNo: '10/2568', subject: 'Beta', fromSender: 'District', status: 'รับทราบแล้ว', ackCount: 2, recipientCount: 2, recipients: [{ userId: 'u1', acknowledgedAt: '2026-01-01' }] },
      { docId: 'd3', recvNo: '1/2569', subject: 'Gamma', fromSender: 'School', status: 'รอรับทราบ', ackCount: 1, recipientCount: 2, recipients: [{ userId: 'u1', acknowledgedAt: '' }] },
    ],
    allDocs: [], acknowledgedDocs: [], completedDocs: [],
  };

  const all = selectDashboardDocuments({ dashboard, tab: 'inbox', userId: 'u1', page: 1, pageSize: 2 });
  assert.deepEqual(all.items.map((doc) => doc.docId), ['d3', 'd2']);
  assert.equal(all.total, 3);
  assert.equal(all.totalPages, 2);

  const unread = selectDashboardDocuments({ dashboard, tab: 'inbox', userId: 'u1', acknowledgementFilter: 'unread', page: 1, pageSize: 25 });
  assert.deepEqual(unread.items.map((doc) => doc.docId), ['d3', 'd1']);

  const read = selectDashboardDocuments({ dashboard, tab: 'inbox', userId: 'u1', acknowledgementFilter: 'read', page: 1, pageSize: 25 });
  assert.deepEqual(read.items.map((doc) => doc.docId), ['d2']);

  const incomplete = selectDashboardDocuments({ dashboard, tab: 'inbox', userId: 'u1', acknowledgementFilter: 'incomplete', page: 1, pageSize: 25 });
  assert.deepEqual(incomplete.items.map((doc) => doc.docId), ['d3', 'd1']);

  const complete = selectDashboardDocuments({ dashboard, tab: 'inbox', userId: 'u1', acknowledgementFilter: 'complete', page: 1, pageSize: 25 });
  assert.deepEqual(complete.items.map((doc) => doc.docId), ['d2']);
});

test('dashboard selector searches all legacy searchable document fields and clamps out-of-range pages', async () => {
  const { selectDashboardDocuments } = await import('../../src/features/dashboard/documentSelectors.mjs');
  const dashboard = {
    actionDocs: [], inboxDocs: [], acknowledgedDocs: [], completedDocs: [],
    allDocs: [
      { docId: 'a', recvNo: '5/2568', subject: 'Meeting', fromSender: 'School', status: 'ใหม่', priority: 'ด่วน', operationMode: 'normal', dispatchMode: 'เวียนคณะครู' },
      { docId: 'b', recvNo: '4/2568', subject: 'Budget', fromSender: 'District', status: 'รอ', priority: 'ปกติ' },
    ],
  };
  const searched = selectDashboardDocuments({ dashboard, tab: 'all', query: 'เวียนคณะครู', page: 1, pageSize: 25 });
  assert.deepEqual(searched.items.map((doc) => doc.docId), ['a']);
  const lastPage = selectDashboardDocuments({ dashboard, tab: 'all', page: 99, pageSize: 1 });
  assert.equal(lastPage.page, 2);
  assert.deepEqual(lastPage.items.map((doc) => doc.docId), ['b']);
});
