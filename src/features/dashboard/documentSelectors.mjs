const TAB_SOURCE = Object.freeze({
  action: 'actionDocs',
  inbox: 'inboxDocs',
  all: 'allDocs',
  acknowledged: 'acknowledgedDocs',
  completed: 'completedDocs',
});

function receiveNumberParts(value) {
  const match = String(value || '').trim().replace(/^'/, '').match(/^(\d+)\s*\/\s*(\d{4})$/);
  if (!match) return { valid: false, number: -1, year: -1 };
  return { valid: true, number: Number(match[1]), year: Number(match[2]) };
}

function sortByReceiveNumberDescending(documents) {
  return [...documents].sort((left, right) => {
    const a = left._recvParts || receiveNumberParts(left.recvNo);
    const b = right._recvParts || receiveNumberParts(right.recvNo);
    if (a.valid !== b.valid) return b.valid ? 1 : -1;
    if (a.year !== b.year) return b.year - a.year;
    if (a.number !== b.number) return b.number - a.number;
    const aTime = Number(left._ts ?? new Date(left.updatedAt || left.createdAt || 0).getTime()) || 0;
    const bTime = Number(right._ts ?? new Date(right.updatedAt || right.createdAt || 0).getTime()) || 0;
    return bTime - aTime;
  });
}

function matchesAcknowledgementFilter(document, userId, filter) {
  if (!filter || filter === 'all') return true;
  const recipients = Array.isArray(document.recipients) ? document.recipients : [];
  const ownRecipient = recipients.find((recipient) => recipient.userId === userId);
  const acknowledged = Boolean(ownRecipient?.acknowledgedAt);
  const recipientCount = Number(document.recipientCount || 0);
  const acknowledgementCount = Number(document.ackCount || 0);
  if (filter === 'unread') return ownRecipient ? !acknowledged : acknowledgementCount < recipientCount;
  if (filter === 'read') return ownRecipient ? acknowledged : false;
  if (filter === 'incomplete') return recipientCount > 0 && acknowledgementCount < recipientCount;
  if (filter === 'complete') return recipientCount > 0 && acknowledgementCount >= recipientCount;
  return true;
}

export function selectDashboardDocuments({
  dashboard,
  tab = 'all',
  userId = '',
  query = '',
  acknowledgementFilter = 'all',
  page = 1,
  pageSize = 25,
} = {}) {
  const sourceKey = TAB_SOURCE[tab] || TAB_SOURCE.all;
  const source = Array.isArray(dashboard?.[sourceKey]) ? dashboard[sourceKey] : [];
  const term = String(query || '').trim().toLocaleLowerCase('th');
  const filtered = sortByReceiveNumberDescending(source).filter((document) => {
    if (term) {
      const searchable = document._searchText || [
        document.recvNo, document.subject, document.fromSender, document.status,
        document.operationMode, document.priority, document.dispatchMode,
      ].filter(Boolean).join(' ');
      if (!String(searchable).toLocaleLowerCase('th').includes(term)) return false;
    }
    return matchesAcknowledgementFilter(document, userId, acknowledgementFilter);
  });
  const safePageSize = Math.max(1, Math.floor(Number(pageSize) || 25));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(Number(page) || 1)));
  const offset = (safePage - 1) * safePageSize;
  return {
    items: filtered.slice(offset, offset + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}
