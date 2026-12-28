type Notify=(text:string)=>void
type Item={str:string;transform:number[];width:number;height:number;hasEOL:boolean}
interface Page{getViewport:(o:{scale:number})=>{width:number;height:number};render:(o:object)=>{promise:Promise<void>;cancel:()=>void};getTextContent:()=>Promise<{items:Item[]}>;cleanup:()=>void}
type PDF={destroy:()=>Promise<void>;numPages:number;getPage:(n:number)=>Promise<Page>;fingerprints:string[]}
type Q={kind:string;active:()=>boolean;prepare:()=>Promise<PDF>;role:string;owner:string;file?:File;docId?:string;revision?:string;queue:unknown[];known:unknown[]}
type Stored={pages:{n:number;text:string}[];notes:string[];scans:number[]}
type Cache={docs:Map<string,Stored>;files:WeakMap<File,Map<string,Stored>>}
type Report={summary:string;tasks:string[];deadline:string;draft:string}
type Ocr={recognize:(c:HTMLCanvasElement)=>Promise<{data:{text:string;confidence:number}}>;terminate:()=>Promise<unknown>}
declare global{interface Window{Tesseract:{createWorker:(langs:string[],oem:number,opts:object)=>Promise<Ocr>}}}
const stop=()=>new DOMException('ยกเลิกแล้ว','AbortError');
function guard(signal:AbortSignal,q:Q){
 if(signal.aborted)throw stop();
 if(!q.active())throw Error('เอกสารหรือผู้ใช้เปลี่ยนแล้ว กรุณาเปิดอีกครั้ง');
}
function wait<T>(task:Promise<T>,signal:AbortSignal,ms:number,warning:string){
 return new Promise<T>((ok,no)=>{
   const abort=()=>no(stop()),timer=setTimeout(()=>no(Error(warning)),ms);
   signal.addEventListener('abort',abort,{once:true});
   if(signal.aborted)abort();
   Promise.resolve(task).then(ok,no);
   function cleanup(){clearTimeout(timer);signal.removeEventListener('abort',abort)}
   task.then(cleanup,cleanup);
 });
}
function workerJob<T=Report>(file:string,data:object,signal:AbortSignal,notify:Notify){
 const path=new URL(file,import.meta.url).href;
 const link=URL.createObjectURL(new Blob(['importScripts('+JSON.stringify(path)+');'],{type:'text/javascript'}));
 let w:Worker;
 const model=file==='model.js';
 const job=new Promise<T>((resolve,reject)=>{
   w=new Worker(link);
   w.onmessage=({data:d})=>{
     if(d.progress)notify(d.progress);
     else if(d.error)reject(Error(d.error));
     else resolve(d.result);
   };
   w.onerror=()=>reject(Error('เปิดตัวประมวลผลไม่ได้ กรุณาตรวจไฟล์ v590/ai'));
   w.postMessage(data);
 });
 return wait(job,signal,model?480000:30000,'ใช้เวลานานเกินไป กรุณาลองอีกครั้ง').finally(()=>{w?.terminate();URL.revokeObjectURL(link)});
}
const base=new URL('.',import.meta.url).href.slice(0,-1);
async function ocrWorker(signal:AbortSignal,notify:(n:number)=>void,bilingual:boolean){
 if(!window.Tesseract){
   const load=new Promise((resolve,reject)=>{
     const s=document.createElement('script');
     s.src=base+'/tesseract.min.js';s.onload=resolve;s.onerror=()=>reject(Error('โหลด OCR ไม่สำเร็จ'));document.head.append(s);
   });
   await wait(load,signal,30000,'โหลด OCR ไม่สำเร็จ');
 }
 if(signal.aborted)throw stop();
 let expired=false;
 const boot=window.Tesseract.createWorker(bilingual?['tha','eng']:['tha'],1,{
   langPath:base,workerPath:base+'/worker.min.js',corePath:base,workerBlobURL:true,
   cachePath:'wmk530',gzip:true,logger:(d:{status:string;progress:number})=>{
     if(!expired&&!signal.aborted&&d.status==='recognizing text')notify(Math.round(100*d.progress));
   },errorHandler:()=>{}
 });
 try{return await wait(boot,signal,85000,'เปิด OCR ไม่สำเร็จ')}
 catch(e){expired=true;boot.then(w=>w.terminate(),()=>{});throw e}
}
function plain(items:Item[]){
 const rows:{y:number;end:boolean;parts:Item[]}[]=[];
 for(const t of items){
   if(!t.str?.trim())continue;
   const [, , ,h,,y]=t.transform;
   const last=rows.at(-1);
   if(!last||Math.abs(last.y-y)>Math.max(2,Math.abs(h)*0.32)||last.end)rows.push({y,end:t.hasEOL,parts:[t]});
   else{last.parts.push(t);last.end=t.hasEOL}
 }
 return rows.map(r=>{
   let text='',end=-Infinity;
   for(const t of r.parts.sort((a,b)=>a.transform[4]-b.transform[4])){
     const x=t.transform[4];
     text+=(text&&x-end>Math.max(1.3,t.height*0.14)?' ':'')+t.str;
     end=x+t.width;
   }
   return text.trim();
 }).join('\n');
}
function good(s:string){
 if(/(?:ที,|เรื,อง|พื[1I]นที|[\u0000-\u0008])/.test(s))return false;
 const letters=(s.match(/[ก-ฮA-Za-z0-9๐-๙]/g)||[]).length;
 return letters>=35 && (s.match(/[\ufffd\ue000-\uf8ff]/g)||[]).length<letters/10 && (/[ก-ฮ]/.test(s)||/[A-Za-z]{3,}/.test(s));
}
async function scan(page:Page,worker:Ocr,lite:boolean,signal:AbortSignal){
 const v=page.getViewport({scale:1}),pixels=lite?2100000:4100000;
 const scale=Math.min(3.4,Math.sqrt(pixels/(v.width*v.height)),3900/Math.max(v.width,v.height));
 const viewport=page.getViewport({scale});
 const c=document.createElement('canvas');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);
 const ctx=c.getContext('2d',{alpha:false});
 const render=page.render({canvasContext:ctx,viewport,background:'white'});
 const cancel=()=>render.cancel();
 signal.addEventListener('abort',cancel,{once:true});
 try{
  await render.promise;
  if(signal.aborted)throw stop();
  const {data}=await wait(worker.recognize(c),signal,150000,'อ่านหน้าเอกสารไม่สำเร็จ');
  return data;
 }finally{signal.removeEventListener('abort',cancel);c.width=c.height=0}
}
export async function run(q:Q,cfg:{ocr:boolean;bilingual:boolean;cache:boolean;pool:unknown[]},mode:string,force:boolean,signal:AbortSignal,notify:Notify,memo:Cache){
 guard(signal,q);
 if(q.kind==='daily')return workerJob('analyse.js',{queue:q.queue},signal,notify);
 const lite=mode==='lite';
 let pdf:PDF|undefined,ocr:Ocr|undefined,now='',failed=false;
 const pages:Stored["pages"]=[],notes:string[]=[],scans:number[]=[],unread:number[]=[];
 try{
   notify('กำลังเตรียมเอกสาร');
   const pending=q.prepare();
   if(q.file)pending.then(d=>{if(signal.aborted&&!pdf)d.destroy().catch(()=>{})},()=>{});
   pdf=await pending;
   guard(signal,q);
   const fp=pdf.fingerprints?.join('-');
   const key=JSON.stringify([q.owner,q.docId,q.revision,mode,force,cfg.ocr,cfg.bilingual,fp]);
   const cached=(cfg.cache&&fp)?(q.file?memo.files.get(q.file)?.get(key):memo.docs.get(key)):null;
   if(cached){pages.push(...cached.pages);notes.push(...cached.notes);scans.push(...cached.scans)}
   else{
     for(let n=1;n<=pdf.numPages;n++){
       guard(signal,q);now='หน้า '+n+' / '+pdf.numPages;notify('กำลังอ่าน '+now);
       let text='';
       try{
        const page=await pdf.getPage(n);
        try{text=plain((await page.getTextContent()).items)}catch{}
        guard(signal,q);
        if((force||!good(text))&&cfg.ocr&&!failed){
          notify('กำลังเตรียม OCR · '+now);
          if(!ocr){
            try{ocr=await ocrWorker(signal,pct=>notify('OCR · '+now+' · '+pct+'%'),cfg.bilingual)}
            catch(e){failed=true;throw e}
          }
          guard(signal,q);
          const data=await scan(page,ocr,lite,signal);
          if(data.text.trim()&&(force||data.text.trim().length>=text.trim().length||!good(text))){
            text=data.text;scans.push(n);
            if(data.confidence<65)notes.push('OCR หน้า '+n+' มีความมั่นใจต่ำ');
          }
        }
        if(q.file)page.cleanup();
       }catch(e){guard(signal,q);if(!failed)notes.push('อ่านหน้า '+n+' ได้ไม่ครบ')}
       if(!text.trim()||(!good(text)&&text.length<12))unread.push(n);
       else pages.push({n,text:text.slice(0,32000)});
       if(text.length>32000)notes.push('ใช้เฉพาะ 32,000 ตัวอักษรแรกของหน้า '+n);
       if(pages.reduce((s,p)=>s+p.text.length,0)>750000&&n<pdf.numPages){notes.push('เอกสารยาวมาก วิเคราะห์ถึงหน้า '+n+' จาก '+pdf.numPages);break}
     }
     if(failed)notes.push('โหลด OCR ไม่สำเร็จ ตรวจไฟล์ใน v590/ai และการเชื่อมต่อ');
     if(unread.length)notes.push('หน้าไม่มีข้อความหรืออ่านไม่ได้ '+unread.join(', '));
     if(!pages.length)throw Error((failed?'โหลด OCR ไม่สำเร็จ กรุณาตรวจไฟล์ v590/ai':cfg.ocr?'อ่านตัวอักษรไม่ได้ กรุณาตรวจคุณภาพไฟล์':'กรุณาให้ธุรการเปิด OCR สำหรับเอกสารสแกน'));
     guard(signal,q);
     if(cfg.cache&&fp&&!failed&&!unread.length){
       if(q.file)memo.files.set(q.file,new Map([[key,{pages,scans,notes}]]));
       else{
         if(memo.docs.size>=5)memo.docs.delete(memo.docs.keys().next().value!);
         memo.docs.set(key,{pages,scans,notes});
       }
     }
   }
   guard(signal,q);notify('กำลังสรุปและตรวจหลักฐาน');
   const report=await workerJob('analyse.js',{pages,role:q.role,pool:cfg.pool||[],known:q.known},signal,notify);
   const advice=scans.length?['ตรวจเลขที่และวันที่กับต้นฉบับอีกครั้ง โดยเฉพาะเลขไทยบนหน้าสแกน']:[]; 
   if(scans.length&&report.deadline)report.draft=report.draft.replace(' ภายใน '+report.deadline.replace(/^ภายใน\s*/,''),'');
   return {...report,notes:advice.concat(notes),scans,count:pdf.numPages,cached:!!cached};
 }finally{if(ocr)await ocr.terminate();if(pdf&&q.file)await pdf.destroy().catch(()=>{})}
}
export async function refine(report:Report,mode:string,signal:AbortSignal,notify:Notify){
 const prompt=[report.summary,...report.tasks].join('\n').slice(0,1300);
 return workerJob<string>('model.js',{base,prompt,mode},signal,notify);
}
