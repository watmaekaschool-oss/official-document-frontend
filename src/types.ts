export type Role = 'ผู้อำนวยการ' | 'รองผู้อำนวยการ' | 'ครู' | 'ธุรการ';
export interface Profile { slot:number; name:string; role:string; roleLabel:string; hint?:string; pinMode?:'set'|'enter'; }
export interface ProfileMenu { listId:string; profiles:Profile[]; }
export interface WmkUser { signatureConfigured?:boolean; userId:string; username:string; name:string; role:string; roleLabel?:string; email?:string; department?:string; }
export interface WmkDocument {
  docId:string; recvNo:string; subject:string; fromSender:string; status:string; currentRole:string;
  createdAt?:string; updatedAt?:string; priority?:string; recipientCount?:number; ackCount?:number;
  myRecipient?:{userId:string;openedAt?:string;acknowledgedAt?:string}|null; currentFileId?:string; originalFileId?:string;
  [key:string]:unknown;
}
export interface LoginResult { success:boolean; token:string; user:WmkUser; }
export interface TeacherTelegramRow { userId:string; name:string; username:string; department:string; chatId:string; enabled:boolean; botTokenConfigured:boolean; botTokenMasked:string; configured:boolean; }
export interface RuntimeConfig { gasWebAppUrl:string; appVersion:string; bridgeTimeoutMs?:number; }
export type Obj=Record<string,unknown>
export interface Session {token:string;user:WmkUser;seed?:unknown}
export type Doc=WmkDocument & {due49?:string;referenceNo?:string;remindedAt?:string;closed49?:string;documentType?:string;operationMode?:string;row492?:number}
export type Dashboard={user:WmkUser;all:Doc[];action:Doc[];inbox:Doc[];acknowledged:Doc[];revision:string;rules:Obj}
export type Slot={pageIndex:number;slot:number;x:number;y:number;width:number;height:number;angle:number}
export type Notice={id:string;title:string;docId:string;body:string;read:boolean}
export type StampCommand={docId:string;expectedFileId:string;base64:string;stampMeta:Obj;adminEditOnly:boolean}
export type DispatchCommand={telegramImages:string[];docId:string;expectedFileId:string;type:string;priority:string;userIds:string[];base64:string;acknowledgementBox:{pageIndex:number;slots:Slot[];capacity:number;box:Omit<Slot,'pageIndex'|'slot'>}|null}
