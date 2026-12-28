import {useEffect,useState} from 'react'
import {dateKey as key,done,download as downloadBlob,obj,type Rpc} from './api'
import {Operations} from './Operations'
import {useTask} from './Common'
import type {Doc,Dashboard} from './types'
type Cell=string|number
type Table=[string,string[],Cell[][],number[]]
type Info={referenceNo?:string;due49?:string;closed49?:string;recipientCount:number;ackCount:number;latestAckAt:string;people:{userId:string;name:string;department:string;acknowledgedAt:string}[];pdfFileIds:string[]}
type Meta={pages:Record<string,[number,boolean]>;byDoc:Record<string,Info>}
const date=(s?:string)=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+(+s.slice(0,4)+543):'—'
const start=(d:Doc)=>key(d.createdAt)
const h=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  function report49(docs:Doc[],pages:Meta["pages"],r:{unit:number;copies:number},meta:Meta["byDoc"]):Table[]{
    const groups=new Map<string,[string,number,number,number]>(),people=new Map<string,[string,number,number,number,number]>(),files=new Set<string>(),times=[],register=[];
    let estimated=0,total=0,unknown=0,completed=0,missing=0;
    const byDoc=meta||{};
    for(const d of docs){
      const sender=d.fromSender||'ไม่ระบุ';
      const g:[string,number,number,number]=groups.get(sender)||[sender,0,0,0];groups.set(sender,g);g[1]++;
      const info=byDoc[d.docId]||{recipientCount:d.recipientCount||0,ackCount:d.ackCount||0,latestAckAt:'',people:[],pdfFileIds:[]};
      const complete=done(d);let end=info.closed49||d.closed49||'';
      if(complete&&info.recipientCount>0&&info.ackCount>=info.recipientCount)end=info.latestAckAt||end;
      const elapsed=end&&d.createdAt?(Date.parse(end)-Date.parse(d.createdAt))/3600000:NaN;
      if(complete){g[2]++;completed++;if(Number.isFinite(elapsed)&&elapsed>=0)times.push(elapsed)}else g[3]++;
      for(const u of info.people||[]){
        const id=u.userId||u.name,row:[string,number,number,number,number]=people.get(id)||[u.name||'ไม่ระบุ',0,0,0,0];people.set(id,row);row[1]++;
        if(u.acknowledgedAt)row[2]++;else{row[3]++;missing++;}
        row[4]=Math.round(row[2]*1000/row[1])/10;
      }
      for(const f of [d.currentFileId,...(info.pdfFileIds||[])]){
        if(!f||files.has(f))continue;files.add(f);
        if(!pages[f]){unknown++;continue;}total+=Number(pages[f][0]);if(!pages[f][1])estimated++;
      }
      register.push([d.recvNo,date(start(d)),info.referenceNo||d.referenceNo||'—',d.subject,sender,d.status,d.ackCount+'/'+d.recipientCount,date(info.due49||d.due49)]);
    }
    const urgent=[],waiting=[],units=new Map<string,[string,number,number,number]>(),stages=new Map<string,number>(),days=new Map<string,number>();
    for(const d of docs){
      const unitSet=new Set<string>(),when=start(d);
      days.set(when,(days.get(when)||0)+1);
      if(!done(d)){const step=d.currentRole||d.status;stages.set(step,(stages.get(step)||0)+1)}
      if(d.priority?.startsWith('ด่วน'))urgent.push([d.recvNo,date(when),d.subject,d.priority,d.status]);
      for(const person of byDoc[d.docId]?.people||[]){
        const dep=person.department||'ไม่ระบุกลุ่ม';
        unitSet.add(dep);
        if(!person.acknowledgedAt)waiting.push([d.recvNo,d.subject,person.name,dep,date(byDoc[d.docId]?.due49)]);
      }
      for(const dep of unitSet){
        const row:[string,number,number,number]=units.get(dep)||[dep,0,0,0];row[1]++;row[done(d)?2:3]++;units.set(dep,row);
      }
    }
    const avg=times.length?Math.round(times.reduce((a,b)=>a+b,0)*100/times.length)/100:'—';
    return [
      ['สรุปผล',['ตัวชี้วัด','จำนวน','หน่วย'],[['หนังสือรับ',docs.length,'ฉบับ'],['เสร็จสิ้น',completed,'ฉบับ'],['ยังดำเนินการ',docs.length-completed,'ฉบับ'],['ค้างรับทราบ',missing,'รายการ'],['เวลาเฉลี่ยตั้งแต่รับจนจบ',avg,'ชั่วโมง จาก '+times.length+' ฉบับที่มีเวลาครบ'],['หน้าที่นับได้',total,'หน้า รวมไฟล์ประมาณ '+estimated+' ไฟล์'],['ยังไม่นำมาคำนวณ',unknown,'ไฟล์ที่ไม่มีจำนวนหน้า'],['จำนวนชุดที่สมมติต่อฉบับ',r.copies,'ชุด'],['กระดาษที่อาจลดได้',total*r.copies,'แผ่น พิมพ์หน้าเดียว'],['ต้นทุนต่อแผ่น',r.unit,'บาท'],['ค่าใช้จ่ายที่อาจลดได้',Math.round(total*r.copies*r.unit*100)/100,'บาท โดยประมาณ']],[40,17,43]],
      ['ทะเบียนหนังสือรับ',['เลขรับ','วันที่รับ','เลขที่ผู้ส่ง','เรื่อง','จาก','สถานะ','ทราบ','กำหนด'],register,[10,10,11,26,14,13,6,10]],
      ['หน่วยงานผู้ส่ง',['หน่วยงานผู้ส่ง','ทั้งหมด','เสร็จสิ้น','คงค้าง'],[...groups.values()].sort((a,b)=>b[1]-a[1]),[52,16,16,16]],
      ['รับทราบรายบุคคล',['ผู้รับ','ได้รับ','รับทราบ','ค้าง','ร้อยละ'],[...people.values()].sort((a,b)=>b[3]-a[3]),[40,15,15,15,15]],
      ['ยังไม่รับทราบ',['เลขรับ','เรื่อง','ครู','กลุ่มงาน','กำหนด'],waiting,[13,35,22,19,11]],
      ['หนังสือด่วน',['เลขรับ','วันที่','เรื่อง','ระดับ','สถานะ'],urgent,[13,12,38,14,23]],
      ['กลุ่มบริหาร',['กลุ่มงาน','ได้รับ','เสร็จสิ้น','ค้าง'],[...units.values()],[43,19,19,19]],
      ['งานค้างตามขั้นตอน',['ผู้ดำเนินการ','จำนวน'],[...stages],[72,28]],
      ['สถิติรายวัน',['วันที่','รับเข้า'],[...days].sort().map(([day,n])=>[date(day),n]),[72,28]]
    ];
  }
  function xlsx49(sets:Table[],period:string){
    // Stored ZIP with inline string cells, no macros or external workbook references.
    const book='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pack='http://schemas.openxmlformats.org/package/2006/relationships';
    const encoding=new TextEncoder(),parts:Uint8Array<ArrayBuffer>[]=[],directory:Uint8Array<ArrayBuffer>[]=[];
    let offset=0;
    const words=(...fields:(number|number[])[])=>{
      const buf=new Uint8Array(fields.reduce<number>((a,b)=>a+(Array.isArray(b)?4:2),0)),v=new DataView(buf.buffer);
      let i=0;for(const f of fields)if(Array.isArray(f)){v.setUint32(i,f[0],true);i+=4}else{v.setUint16(i,f,true);i+=2}
      return buf;
    };
    function push(path:string,xml:string){
      const bytes=encoding.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml),name=encoding.encode(path);
      let crc=-1;
      for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
      const common:(number|number[])[]=[20,0,0,0,33,[~crc],[bytes.length],[bytes.length],name.length,0];
      const head=words([0x04034b50],...common);
      directory.push(words([0x02014b50],20,...common,0,0,0,[0],[offset]),name);
      parts.push(head,name,bytes);offset+=head.length+name.length+bytes.length;
    }
    const xml=(v:Cell)=>h(String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''));
    const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
    push('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/>${sets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${types}worksheet+xml"/>`).join('')}</Types>`);
    push('_rels/.rels',`<Relationships xmlns="${pack}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    push('xl/workbook.xml',`<workbook xmlns="${book}" xmlns:r="${rel}"><sheets>${sets.map(([n],i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
    push('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${pack}">${sets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`);
    sets.forEach(([title,head,rows,widths],i)=>{
      const list=[['โรงเรียนวัดแม่กะ',title,period],head,...rows];
      const values=list.map((row,j)=>`<row r="${j+1}">${row.map((v,k)=>{
        const pos=String.fromCharCode(65+k)+(j+1);
        return typeof v==='number'?`<c r="${pos}"><v>${v}</v></c>`:`<c r="${pos}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
      }).join('')}</row>`).join('');
      push('xl/worksheets/sheet'+(i+1)+'.xml',`<worksheet xmlns="${book}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((n,k)=>`<col min="${k+1}" max="${k+1}" width="${Math.max(18,n*1.8)}" customWidth="1"/>`).join('')}</cols><sheetData>${values}</sheetData><autoFilter ref="A2:${String.fromCharCode(64+head.length)}${list.length}"/></worksheet>`);
    });
    const n=directory.length/2;
    downloadBlob(new Blob([...parts,...directory,words([0x06054b50],0,0,n,n,[directory.reduce((s,p)=>s+p.length,0)],[offset],0)],{type:types+'sheet'}),'สารบรรณ-'+period+'.xlsx');
  }
export function Reports({db,rpc}:{db:Dashboard;rpc:Rpc}){
 const [meta,set]=useState<Meta>(),[idx,pick]=useState(0),[from,startOn]=useState(''),[until,endOn]=useState('')
 const {run,error}=useTask()
 useEffect(()=>{void run(async()=>{
  const r=obj(await rpc('reportData49'))
  if(!r.pages||!r.byDoc||Object.values(obj(r.byDoc)).some(x=>!Array.isArray(obj(x).people)))throw Error('อ่านข้อมูลรายงานไม่ได้')
  set(r as Meta)
 })},[rpc])
 if(!meta)return <p role="status">{error||'กำลังเตรียมรายงาน…'}</p>
 const items=db.all.filter(d=>(!from||start(d)>=from)&&(!until||start(d)<=until))
 const tables=report49(items,meta.pages,{unit:Number(db.rules.unit??.5),copies:Number(db.rules.copies??1)},meta.byDoc)
 const [title,head,body]=tables[idx],period=(from?date(from):'เริ่มต้น')+' ถึง '+(until?date(until):'ปัจจุบัน')
 return <section className="panel report"><Operations rpc={rpc} admin={false}/><div className="filters"><label>ตั้งแต่<input type="date" value={from} onChange={e=>startOn(e.target.value)}/></label>
 <label>ถึง<input type="date" min={from} value={until} onChange={e=>endOn(e.target.value)}/></label>
 <label>ตารางรายงาน<select value={idx} onChange={e=>pick(+e.target.value)}>{tables.map(([t],i)=><option key={t} value={i}>{i+1}. {t}</option>)}</select></label>
 <button onClick={()=>xlsx49(tables,period.replaceAll('/','-'))}>Excel ทั้ง 9 ตาราง</button><button className="primary" onClick={()=>window.print()}>พิมพ์ / บันทึก PDF</button></div>
 <h2>{title} · โรงเรียนวัดแม่กะ</h2><p>{period}</p><div className="tablewrap"><table><thead><tr>{head.map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{body.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
 {!body.length&&<p>ไม่มีข้อมูลในช่วงนี้</p>}</section>
}
