import { PDFDocument, degrees } from 'pdf-lib';
export interface PngStampPlacement { pageIndex:number; x:number; y:number; width:number; height:number; rotation?:number; }
export async function stampPngOnPdf(pdfBase64:string,pngDataUrl:string,placement:PngStampPlacement):Promise<string>{
 const pdfBytes=Uint8Array.from(atob(pdfBase64),c=>c.charCodeAt(0));
 const pdf=await PDFDocument.load(pdfBytes,{ignoreEncryption:false,updateMetadata:false});
 const pages=pdf.getPages();
 if(!Number.isInteger(placement.pageIndex)||placement.pageIndex<0||placement.pageIndex>=pages.length)throw new Error('เลขหน้า PDF ไม่ถูกต้อง');
 const pngBytes=Uint8Array.from(atob(pngDataUrl.split(',').pop()||''),c=>c.charCodeAt(0));
 const image=await pdf.embedPng(pngBytes);
 pages[placement.pageIndex].drawImage(image,{x:placement.x,y:placement.y,width:placement.width,height:placement.height,rotate:degrees(placement.rotation||0)});
 const saved=await pdf.save({useObjectStreams:true,addDefaultPage:false});
 let binary='';for(let i=0;i<saved.length;i+=0x8000)binary+=String.fromCharCode(...saved.subarray(i,i+0x8000));
 return btoa(binary);
}
