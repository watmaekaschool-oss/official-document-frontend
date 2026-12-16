import { callRpc } from './rpcApi';
import type { WorkLinkRpcRecord } from './rpcContracts';
import { dedupeRequest } from './requestDedup';

export const adminApi = {
  listUsers: (token: string) => dedupeRequest(`admin-users:${token}`, () => callRpc('listUsersForAdmin', token)),
  listActiveUsers: (token: string) => dedupeRequest(`active-users:${token}`, () => callRpc('listActiveUsers', token)),
  getTelegramSettings: (token: string) => dedupeRequest(`telegram-settings:${token}`, () => callRpc('getTelegramNotificationSettings', token)),
  saveTelegramSettings: (token: string, payload: Record<string, unknown>) => callRpc('saveTelegramNotificationSettings', token, payload),
  sendTelegramTest: (token: string, message: string) => callRpc('sendTelegramAdminTest', token, message),
  saveImportDefaults: (token: string, payload: Record<string, unknown>) => callRpc('saveImportDefaults', token, payload),
  saveReceiveSettings: (token: string, payload: Record<string, unknown>) => callRpc('saveReceiveSettings', token, payload),
  refreshSystemStatus: (token: string) => callRpc('refreshAdminSystemStatus', token),
  getWorkLinks: (token: string) => dedupeRequest(`work-links:${token}`, () => callRpc('getWmkWorkLinks', token)),
  saveWorkLinks: (token: string, payload: WorkLinkRpcRecord[]) => callRpc('saveWmkWorkLinks', token, payload),
  getPaperStats: (token: string) => dedupeRequest(`paper-stats:${token}`, () => callRpc('wmkGetPaperStats', token)),
  startPaperSync: (token: string, force: boolean) => callRpc('wmkStartPaperSync', token, force),
  getTelegramPdf: (token: string, docId: string) => callRpc('getTelegramManualDocumentPdf', token, docId),
  sendTelegramDocument: (token: string, payload: Record<string, unknown>) => callRpc('sendTelegramManualDocument', token, payload),
};
