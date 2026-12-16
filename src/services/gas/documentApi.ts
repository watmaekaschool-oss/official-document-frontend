import { callRpc } from './rpcApi';

export const documentApi = {
  getFile: (token: string, docId: string, includeMetadata = false) => callRpc('getDocumentFile', token, docId, includeMetadata),
  getFileFast: (token: string, docId: string) => callRpc('getDocumentFileFast', token, docId),
  markOpened: (token: string, docId: string) => callRpc('markDocumentOpenedFast', token, docId),
  recordPageCount: (token: string, docId: string, pageCount: number) => callRpc('wmkRecordPdfPageCount', token, docId, pageCount),
  getSigningData: (token: string, docId: string) => callRpc('getAcknowledgementSigningData', token, docId),
  acknowledgeLegacy: (token: string, docId: string) => callRpc('acknowledgeLegacyDocument', token, docId),
  saveAcknowledgement: (token: string, payload: Record<string, unknown>) => callRpc('saveAcknowledgedDocument', token, payload),
  getAttachment: (token: string, attachmentId: string) => callRpc('getAttachmentFile', token, attachmentId),
  uploadAttachment: (form: HTMLFormElement) => callRpc('uploadAttachment', form),
  uploadNewDocument: (form: HTMLFormElement) => callRpc('uploadNewDocument', form),
  saveMergedDocument: (form: HTMLFormElement) => callRpc('saveMergedDocument', form),
  updateAdminMetadata: (token: string, payload: Record<string, unknown>) => callRpc('updateSystemAdminDocumentMetadata', token, payload),
  saveStamped: (token: string, payload: Record<string, unknown>) => callRpc('saveStampedDocument', token, payload),
  dispatch: (token: string, payload: Record<string, unknown>) => callRpc('dispatchDocument', token, payload),
  updateRecipients: (token: string, payload: Record<string, unknown>) => callRpc('updateDocumentRecipients', token, payload),
  getDispatchStampPage: (token: string, docId: string) => callRpc('getTelegramDispatchStampPage', token, docId),
};
