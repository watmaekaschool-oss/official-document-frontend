import { callRpc } from './rpcApi';
import { dedupeRequest } from './requestDedup';

export interface LoginOption {
  name: string;
  username: string;
}

export interface WmkUser {
  userId: string;
  username: string;
  name: string;
  role: string;
  email?: string;
  department?: string;
  active?: boolean;
  signatureConfigured?: boolean;
}

export interface LoginResult {
  success: boolean;
  mode?: string;
  message?: string;
  token?: string;
  user?: WmkUser;
  idleDays?: number;
}

export interface DashboardResult {
  success: boolean;
  user: WmkUser;
  actionDocs: WmkDocument[];
  inboxDocs: WmkDocument[];
  acknowledgedDocs: WmkDocument[];
  completedDocs: WmkDocument[];
  allDocs: WmkDocument[];
}

export interface WmkDocument {
  docId: string;
  recvNo: string;
  subject: string;
  fromSender: string;
  status: string;
  currentRole: string;
  updatedAt?: string;
  createdAt?: string;
  priority?: string;
  operationMode?: string;
  dispatchMode?: string;
  dispatchType?: string;
  ackCount?: number;
  recipientCount?: number;
  completionCount?: number;
  _searchText?: string;
  _ts?: number;
  recipients?: Array<{ userId: string; name: string; acknowledgedAt?: string; completedAt?: string }>;
  attachments?: Array<{ attachmentId: string; filename: string; mimeType: string }>;
}

export interface WmkClientInfo {
  deviceId: string;
  platform: string;
  userAgent: string;
}

const dashboardRequests = new Map<string, Promise<DashboardResult>>();
let loginOptionsRequest: Promise<LoginOption[]> | null = null;

function getLoginOptionsDeduplicated(): Promise<LoginOption[]> {
  if (loginOptionsRequest) return loginOptionsRequest;
  loginOptionsRequest = callRpc('getWmkLoginOptions').finally(() => { loginOptionsRequest = null; });
  return loginOptionsRequest;
}

function getDashboardDeduplicated(token: string): Promise<DashboardResult> {
  const existing = dashboardRequests.get(token);
  if (existing) return existing;
  const request = callRpc('getDashboardDocuments', token).finally(() => {
    if (dashboardRequests.get(token) === request) dashboardRequests.delete(token);
  });
  dashboardRequests.set(token, request);
  return request;
}

export const authApi = {
  getLoginOptions: getLoginOptionsDeduplicated,
  login: (username: string, clientInfo: WmkClientInfo) => callRpc('wmkLoginStep', username, clientInfo),
  getDashboard: getDashboardDeduplicated,
  getApplicationSettings: (token: string) => dedupeRequest(`application-settings:${token}`, () => callRpc('getApplicationSettings', token)),
  logout: (token: string) => callRpc('logout', token),
};
