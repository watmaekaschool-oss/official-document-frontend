export type Role = 'ผู้อำนวยการ' | 'รองผู้อำนวยการ' | 'ครู' | 'ธุรการ';
export interface Profile { slot:number; name:string; role:string; roleLabel:string; hint?:string; pinMode?:'set'|'enter'; }
export interface ProfileMenu { listId:string; profiles:Profile[]; }
export interface WmkUser { userId:string; username:string; name:string; role:string; roleLabel?:string; email?:string; department?:string; }
export interface WmkDocument {
  docId:string; recvNo:string; subject:string; fromSender:string; status:string; currentRole:string;
  createdAt?:string; updatedAt?:string; priority?:string; recipientCount?:number; ackCount?:number;
  myRecipient?:{userId:string;openedAt?:string;acknowledgedAt?:string}|null; currentFileId?:string; originalFileId?:string;
  [key:string]:unknown;
}
export interface LoginResult { success:boolean; token:string; user:WmkUser; }
export interface TeacherTelegramRow { userId:string; name:string; username:string; department:string; chatId:string; enabled:boolean; botTokenConfigured:boolean; botTokenMasked:string; configured:boolean; }
export interface RuntimeConfig { gasWebAppUrl:string; appVersion:string; bridgeTimeoutMs?:number; }
