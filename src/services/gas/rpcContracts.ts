import type { DashboardResult, LoginOption, LoginResult, WmkClientInfo } from './authApi';

export interface UploadDocumentRpcResult {
  success: boolean;
  docId?: string;
  recvNo?: string;
  message?: string;
}

export interface PdfFileRpcResult {
  success: boolean;
  file?: { fileId?: string; name?: string; mimeType?: string; size?: number; base64?: string };
  message?: string;
}

export interface AdminUserRpcRecord {
  userId: string;
  username: string;
  name: string;
  role: string;
  email?: string;
  department?: string;
  active: boolean;
  signatureConfigured: boolean;
  updatedAt?: string;
}

export interface WorkLinkRpcRecord {
  name: string;
  url: string;
  icon: string;
  imageUrl?: string;
}

export interface RpcContracts {
  getWmkLoginOptions: { args: []; result: LoginOption[] };
  wmkLoginStep: { args: [username: string, clientInfo: WmkClientInfo]; result: LoginResult };
  getDashboardDocuments: { args: [sessionToken: string]; result: DashboardResult };
  getApplicationSettings: { args: [sessionToken: string]; result: Record<string, unknown> };
  logout: { args: [sessionToken: string]; result: { success: boolean } };
  wmkGetPaperStats: { args: [sessionToken: string]; result: Record<string, unknown> };
  wmkStartPaperSync: { args: [sessionToken: string, force: boolean]; result: Record<string, unknown> };
  getDocumentFile: { args: [sessionToken: string, docId: string, includeMetadata: boolean]; result: Record<string, unknown> };
  getDocumentFileFast: { args: [sessionToken: string, docId: string]; result: PdfFileRpcResult };
  markDocumentOpenedFast: { args: [sessionToken: string, docId: string]; result: { success: boolean } };
  wmkRecordPdfPageCount: { args: [sessionToken: string, docId: string, pageCount: number]; result: { success: boolean } };
  getAcknowledgementSigningData: { args: [sessionToken: string, docId: string]; result: Record<string, unknown> };
  acknowledgeLegacyDocument: { args: [sessionToken: string, docId: string]; result: Record<string, unknown> };
  saveAcknowledgedDocument: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  getAttachmentFile: { args: [sessionToken: string, attachmentId: string]; result: Record<string, unknown> };
  uploadAttachment: { args: [form: HTMLFormElement]; result: Record<string, unknown> };
  uploadNewDocument: { args: [form: HTMLFormElement]; result: UploadDocumentRpcResult };
  saveMergedDocument: { args: [form: HTMLFormElement]; result: Record<string, unknown> };
  updateSystemAdminDocumentMetadata: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  getTelegramManualDocumentPdf: { args: [sessionToken: string, docId: string]; result: Record<string, unknown> };
  sendTelegramManualDocument: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  listUsersForAdmin: { args: [sessionToken: string]; result: { success: boolean; users: AdminUserRpcRecord[] } };
  getTelegramNotificationSettings: { args: [sessionToken: string]; result: Record<string, unknown> };
  saveTelegramNotificationSettings: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  sendTelegramAdminTest: { args: [sessionToken: string, message: string]; result: Record<string, unknown> };
  saveImportDefaults: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  saveReceiveSettings: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  refreshAdminSystemStatus: { args: [sessionToken: string]; result: Record<string, unknown> };
  listActiveUsers: { args: [sessionToken: string]; result: Array<Record<string, unknown>> };
  updateDocumentRecipients: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  saveStampedDocument: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  getTelegramDispatchStampPage: { args: [sessionToken: string, docId: string]; result: Record<string, unknown> };
  dispatchDocument: { args: [sessionToken: string, payload: Record<string, unknown>]; result: Record<string, unknown> };
  getWmkWorkLinks: { args: [sessionToken: string]; result: WorkLinkRpcRecord[] };
  saveWmkWorkLinks: { args: [sessionToken: string, payload: WorkLinkRpcRecord[]]; result: WorkLinkRpcRecord[] };
}

export type RpcName = keyof RpcContracts;
