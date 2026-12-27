import { AppsScriptBridge } from './bridge';
import type { ProfileMenu, LoginResult, WmkDocument, TeacherTelegramRow } from '../types';

const config=window.WMK_CONFIG||{};
export const bridge=new AppsScriptBridge({gasWebAppUrl:config.gasWebAppUrl||'',appVersion:config.appVersion||'5.0.0',bridgeTimeoutMs:config.bridgeTimeoutMs});
export const rpc=<T=any>(method:string,...args:unknown[])=>bridge.call<T>(method,...args);
export const getProfileMenu=()=>rpc<ProfileMenu>('getWmkProfileMenu410');
export const chooseProfile=(menuId:string,slot:number,info:Record<string,string>,proof?:Record<string,string>)=>rpc<LoginResult>('chooseWmkProfile410',menuId,slot,info,proof||null);
export const getSession=(token:string)=>rpc<{success:boolean;user:LoginResult['user']}>('getSessionInfo',token);
export const getDashboard=(token:string)=>rpc<any>('getDashboardDocuments',token,'','wmk450','wmk49');
export const getDocuments=(token:string)=>getDashboard(token);
export const getTeacherTelegram=(token:string)=>rpc<{success:boolean;teachers:TeacherTelegramRow[]}>('getTeacherTelegramSettingsV5',token);
export const saveTeacherTelegram=(token:string,payload:Record<string,unknown>)=>rpc('saveTeacherTelegramConfigV5',token,payload);
export const testTeacherTelegram=(token:string,userId:string)=>rpc('testTeacherTelegramConfigV5',token,userId);
export const getPublicAnnouncements=(token:string)=>rpc<any>('getPublicAnnouncementSettingsV5',token);
export const savePublicAnnouncements=(token:string,payload:Record<string,unknown>)=>rpc('savePublicAnnouncementSettingsV5',token,payload);
export const sendPublicAnnouncement=(token:string,message:string)=>rpc('sendPublicAnnouncementV5',token,{message});

export async function filePayload(file:File){
  if(file.size>15*1024*1024)throw new Error('ไฟล์ต้องมีขนาดไม่เกิน 15 MB');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return {name:file.name,mimeType:file.type||'application/octet-stream',base64:btoa(binary)};
}
export function getSessionToken(){return sessionStorage.getItem('wmk.v5.session')||'';}
export function setSessionToken(token:string){if(token)sessionStorage.setItem('wmk.v5.session',token);else sessionStorage.removeItem('wmk.v5.session');}
export function getDeviceInfo(){
  let deviceId=localStorage.getItem('wmk.v5.device');
  if(!deviceId){deviceId=crypto.randomUUID();localStorage.setItem('wmk.v5.device',deviceId);}
  return {deviceId,platform:/iPhone|iPad|iPod/i.test(navigator.userAgent)?'ios-web':/Android/i.test(navigator.userAgent)?'android-web':'desktop-web',userAgent:navigator.userAgent||''};
}
