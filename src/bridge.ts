import type { RuntimeConfig } from './types';

type Pending = { resolve:(value:unknown)=>void; reject:(error:Error)=>void; timer:number };
type BridgeMessage = { type:string; nonce:string; requestId?:string; ok?:boolean; result?:unknown; error?:string };

function randomHex(bytes=24):string {
  const data=new Uint8Array(bytes); crypto.getRandomValues(data);
  return Array.from(data, b=>b.toString(16).padStart(2,'0')).join('');
}
function validGoogleBridgeOrigin(origin:string):boolean {
  try { const u=new URL(origin); return u.protocol==='https:' && !u.port && (
    u.hostname==='script.google.com' || u.hostname==='script.googleusercontent.com' ||
    /^[a-z0-9-]+-script[.]googleusercontent[.]com$/.test(u.hostname)
  ); }
  catch { return false; }
}

export class AppsScriptBridge {
  private iframe:HTMLIFrameElement|null=null;
  private nonce='';
  private bridgeOrigin='';
  private peer:Window|null=null;
  private ready:Promise<void>|null=null;
  private readyResolve:(()=>void)|null=null;
  private readyReject:((e:Error)=>void)|null=null;
  private pending=new Map<string,Pending>();
  private listener=(event:MessageEvent)=>this.onMessage(event);
  private config:RuntimeConfig;
  private disposed=false;

  constructor(config:RuntimeConfig){ this.config=config; }

  connect():Promise<void> {
    if(this.ready)return this.ready;
    if(!this.config.gasWebAppUrl || this.config.gasWebAppUrl.includes('PASTE_EXISTING'))
      return Promise.reject(new Error('ยังไม่ได้ตั้งค่า Apps Script Web App URL ใน public/runtime-config.js'));
    const url=new URL(this.config.gasWebAppUrl);
    if(url.protocol!=='https:' || !url.pathname.endsWith('/exec'))
      return Promise.reject(new Error('Apps Script URL ต้องเป็น HTTPS Web App URL ที่ลงท้ายด้วย /exec'));
    this.nonce=randomHex(24);
    this.ready=new Promise<void>((resolve,reject)=>{this.readyResolve=resolve;this.readyReject=reject;});
    window.addEventListener('message',this.listener);
    const iframe=document.createElement('iframe');
    iframe.title='WMK secure Apps Script bridge';
    iframe.setAttribute('aria-hidden','true');
    iframe.tabIndex=-1;
    iframe.style.cssText='position:fixed;width:1px;height:1px;left:-20px;bottom:-20px;border:0;opacity:0;pointer-events:none';
    const join=url.search?'&':'?';
    iframe.src=url.toString()+join+'bridge=1&nonce='+encodeURIComponent(this.nonce);
    this.iframe=iframe;
    document.body.appendChild(iframe);
    // Retry the iframe handshake only. No application request has been posted yet.
    let retried=false;
    const wait=Math.max(15000,this.config.bridgeTimeoutMs||20000);
    const onTimeout=()=>{
      if(!this.readyResolve||this.disposed)return;
      if(retried){
        this.failReady(new Error('ยังไม่ได้รับการตอบกลับจาก Google กรุณาเปิดผ่าน Apps Script โดยตรง'));
        return;
      }
      retried=true;
      const fresh=iframe.cloneNode(false) as HTMLIFrameElement;
      this.nonce=randomHex(24);
      fresh.src=url.toString()+join+'bridge=1&nonce='+encodeURIComponent(this.nonce);
      this.iframe=fresh;
      iframe.replaceWith(fresh);
      timeout=window.setTimeout(onTimeout,wait);
    };
    let timeout=window.setTimeout(onTimeout,wait);
    this.ready.finally(()=>window.clearTimeout(timeout)).catch(()=>{});
    return this.ready;
  }

  private failReady(error:Error){ if(this.readyResolve){this.readyReject?.(error);this.readyResolve=null;this.readyReject=null;} }

  private onMessage(event:MessageEvent){
    const root=this.iframe?.contentWindow;
    if(this.disposed || !root || !event.source || !('parent' in event.source))return;
    if(!validGoogleBridgeOrigin(event.origin))return;
    const msg=event.data as BridgeMessage;
    if(!msg || msg.nonce!==this.nonce)return;
    if(msg.type==='WMK_BRIDGE_READY'){
      if(this.peer || !this.readyResolve)return;
      // Only trust a live descendant of this particular deployment frame.
      let cursor:Window=event.source;
      try {
        for(let depth=0;depth<6 && cursor!==root;depth++){
          if(cursor===cursor.parent)return;
          cursor=cursor.parent;
        }
      } catch { return; }
      if(cursor!==root)return;
      this.peer=event.source;
      this.bridgeOrigin=event.origin;
      this.readyResolve?.();this.readyResolve=null;this.readyReject=null;
      return;
    }
    if(event.source!==this.peer || event.origin!==this.bridgeOrigin)return;
    if(msg.type==='WMK_RPC_RESULT' && msg.requestId){
      const pending=this.pending.get(msg.requestId);if(!pending)return;
      window.clearTimeout(pending.timer);this.pending.delete(msg.requestId);
      if(msg.ok)pending.resolve(msg.result);else pending.reject(new Error(msg.error||'Apps Script request failed'));
    }
  }

  async call<T>(method:string,...args:unknown[]):Promise<T>{
    await this.connect();
    const peer=this.peer;
    if(this.disposed || !peer || !this.bridgeOrigin)throw new Error('Apps Script bridge is not ready');
    if(!/^[A-Za-z0-9_]{1,80}$/.test(method))throw new Error('ชื่อ API ไม่ถูกต้อง');
    const requestId=randomHex(16);
    return new Promise<T>((resolve,reject)=>{
      const timeoutMs=/^(get|list|choose|share|redeem)/.test(method)&&!/(Pdf|File|Media|Bulk|Report|Health)/i.test(method)?45000:330000;
      const timer=window.setTimeout(()=>{this.pending.delete(requestId);reject(new Error('คำขอใช้เวลานานเกินกำหนด กรุณาตรวจสอบสถานะก่อนกดซ้ำ'));},timeoutMs);
      this.pending.set(requestId,{resolve:resolve as (v:unknown)=>void,reject,timer});
      try{peer.postMessage({type:'WMK_RPC_REQUEST',nonce:this.nonce,requestId,method,args},this.bridgeOrigin)}catch(error){window.clearTimeout(timer);this.pending.delete(requestId);reject(error)}
    });
  }

  dispose(){
    this.failReady(new Error('Bridge closed'));this.disposed=true;window.removeEventListener('message',this.listener);
    this.pending.forEach(p=>{window.clearTimeout(p.timer);p.reject(new Error('Bridge closed'));});this.pending.clear();
    this.iframe?.remove();this.iframe=null;this.peer=null;
  }
}
