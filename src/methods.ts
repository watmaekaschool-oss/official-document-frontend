export const methods = {
 "getWmkProfileMenu410": [],
 "chooseWmkProfile410": [
  "listId",
  "slot",
  "info",
  "proof",
  "client"
 ],
 "getSessionInfo": [
  "sessionToken"
 ],
 "logout": [
  "sessionToken"
 ],
 "shareSession410": [
  "token",
  "challenge"
 ],
 "redeemSession410": [
  "ticket",
  "verifier"
 ],
 "getDashboardDocuments": [
  "sessionToken",
  "knownRevision",
  "compact450",
  "mode49"
 ],
 "getDashboardAuditMeta": [
  "token",
  "knownRevision",
  "requestedDocIds"
 ],
 "getNotificationCenter": [
  "sessionToken"
 ],
 "markNotificationsRead": [
  "sessionToken",
  "notificationIds"
 ],
 "getDocumentDetailsFast": [
  "sessionToken",
  "docId",
  "includeRecipients",
  "includeAttachments"
 ],
 "getDocumentFileFast": [
  "sessionToken",
  "docId",
  "includeSignature",
  "rowHint",
  "forceAdminEditOnly"
 ],
 "getDocumentFile": [
  "sessionToken",
  "docId",
  "markOpened"
 ],
 "markDocumentOpenedFast": [
  "sessionToken",
  "docId",
  "expectedFileId"
 ],
 "getMySignaturePreview": [
  "sessionToken"
 ],
 "getAcknowledgementSigningData": [
  "sessionToken",
  "docId"
 ],
 "acknowledgeLegacyDocument": [
  "sessionToken",
  "docId"
 ],
 "saveAcknowledgedDocument": [
  "sessionToken",
  "payload"
 ],
 "uploadNewDocument": [
  "formObject"
 ],
 "saveMergedDocument": [
  "formObject"
 ],
 "uploadAttachment": [
  "formObject"
 ],
 "saveStampedDocument": [
  "sessionToken",
  "payload"
 ],
 "dispatchDocument": [
  "sessionToken",
  "payload"
 ],
 "updateDocumentRecipients": [
  "sessionToken",
  "payload"
 ],
 "updateSystemAdminDocumentMetadata": [
  "sessionToken",
  "payload"
 ],
 "getApplicationSettings": [
  "sessionToken",
  "light",
  "compact491"
 ],
 "listActiveUsers": [
  "sessionToken"
 ],
 "listUsersForAdmin": [
  "sessionToken"
 ],
 "setUserAccess410": [
  "token",
  "p"
 ],
 "getLoginPresentation": [],
 "getLoginMedia": [
  "key"
 ],
 "getLoginMediaBundle": [
  "keys"
 ],
 "getLoginAdmin": [
  "token"
 ],
 "saveLoginAdmin": [
  "form"
 ],
 "getTelegramNotificationSettings": [
  "sessionToken"
 ],
 "saveTelegramNotificationSettings": [
  "sessionToken",
  "payload"
 ],
 "remindRecipientsV5": [
  "sessionToken",
  "docId"
 ],
 "continueBackupV5": [
  "sessionToken",
  "backupId"
 ],
 "getTeacherTelegramSettingsV5": [
  "sessionToken"
 ],
 "saveTeacherTelegramConfigV5": [
  "sessionToken",
  "payload"
 ],
 "testTeacherTelegramConfigV5": [
  "sessionToken",
  "userId"
 ],
 "getPublicAnnouncementSettingsV5": [
  "sessionToken"
 ],
 "savePublicAnnouncementSettingsV5": [
  "sessionToken",
  "payload"
 ],
 "sendPublicAnnouncementV5": [
  "sessionToken",
  "payload"
 ],
 "getBackupHistory": [
  "sessionToken"
 ],
 "runSystemBackup": [
  "sessionToken"
 ],
 "saveBackupSchedule": [
  "sessionToken",
  "scheduleMode"
 ],
 "runPdfIntegrityCheck": [
  "sessionToken"
 ],
 "checkDuplicateRegistry": [
  "sessionToken"
 ],
 "getSystemHealth499": [
  "sessionToken"
 ],
 "refreshAdminSystemStatus": [
  "sessionToken"
 ],
 "changeExecutivePin": [
  "sessionToken",
  "oldPin",
  "newPin",
  "confirmPin"
 ],
 "listExecutiveUsersForPinReset": [
  "sessionToken"
 ],
 "adminResetExecutivePin": [
  "sessionToken",
  "targetUserId"
 ],
 "getLoginActivityLog": [
  "sessionToken",
  "filters"
 ],
 "listMySessions": [
  "sessionToken"
 ],
 "revokeMySession": [
  "sessionToken",
  "targetSessionId"
 ],
 "enrollSignature601": [
  "sessionToken",
  "image"
 ],
 "getBulkDocumentFiles": [
  "sessionToken",
  "docIds"
 ],
 "getWmkWorkLinks": [
  "sessionToken"
 ],
 "saveWmkWorkLinks": [
  "sessionToken",
  "links"
 ],
 "saveImportDefaults": [
  "sessionToken",
  "payload"
 ],
 "saveReceiveSettings": [
  "sessionToken",
  "payload"
 ],
 "people49": [
  "token"
 ],
 "savePerson49": [
  "token",
  "p"
 ],
 "health49": [
  "token"
 ],
 "backupList49": [
  "token"
 ],
 "backupRegister49": [
  "token"
 ],
 "events49": [
  "token",
  "offset",
  "until"
 ],
 "team49": [
  "token"
 ],
 "remindPending450": [
  "token",
  "id",
  "keys"
 ],
 "saveReference450": [
  "token",
  "id",
  "previous",
  "next"
 ],
 "trail450": [
  "token",
  "id"
 ],
 "getPendingRecipientDetails49": [
  "token"
 ],
 "exportDirectorInkAudit": [
  "sessionToken",
  "docId"
 ],
 "saveDirectorInkLayer": [
  "sessionToken",
  "payload"
 ],
 "getDirectorInkLayer": [
  "sessionToken",
  "docId"
 ],
 "getAttachmentFile": [
  "sessionToken",
  "attachmentId"
 ],
 "care590": [
  "token",
  "p"
 ],
 "getTelegramDispatchStampPage": [
  "sessionToken",
  "docId"
 ],
 "getDeliveryStatus603": [
  "sessionToken"
 ],
 "runDelivery603": [
  "sessionToken",
  "jobId"
 ],
 "getRealtime610": ["sessionToken"]
} as const
export type Method = keyof typeof methods
