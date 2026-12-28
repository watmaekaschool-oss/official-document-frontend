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
 "recordRecentDocument": [
  "sessionToken",
  "docId"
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
 "sendTelegramAdminTest": [
  "sessionToken"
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
 "getUserDocumentPrefs": [
  "sessionToken"
 ],
 "getProcessingTimeReport": [
  "sessionToken",
  "filters"
 ],
 "getBulkDocumentFiles": [
  "sessionToken",
  "docIds"
 ],
 "wmkGetPaperStats": [
  "sessionToken"
 ],
 "wmkStartPaperSync": [
  "sessionToken",
  "runNow"
 ],
 "wmkRecordPdfPageCount": [
  "sessionToken",
  "docId",
  "count"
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
 "saveRules49": [
  "token",
  "p"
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
 "reportData49": [
  "token"
 ],
 "changeDue49": [
  "token",
  "id",
  "previous",
  "date"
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
 "toggleFavoriteDocument": [
  "sessionToken",
  "docId"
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
 "saveBrowserAI530": [
  "token",
  "params"
 ],
 "assistantStatus520": [
  "token",
  "request"
 ],
 "getTelegramDispatchStampPage": [
  "sessionToken",
  "docId"
 ]
} as const
export type Method = keyof typeof methods
