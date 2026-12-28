export {}
declare const self:DedicatedWorkerGlobalScope
type Line={n:number;text:string}
type Job={priority:string;due:string;no:string;subject:string;status:string}
type Input={pages:Line[];role:'ครู'|'ธุรการ'|'รองผู้อำนวยการ'|'ผู้อำนวยการ';pool:{name:string;department:string}[];known:{ref:string;subject:string;no:string}[]}
// Extractive Thai document analysis. No network or write APIs.
'use strict';
const digits=(s:string)=>String(s||'').replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-3664));
const norm=(s:string)=>digits(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'');
const cut=(s:string,n:number)=>s.length<=n?s:s.slice(0,n-1)+'…';
const groups:[string,RegExp][]=[
 ['วิชาการ',/วิชาการ|การเรียน|หลักสูตร|ประเมินผล|วัดผล|นักเรียน|การแข่งขัน|การสอน|การอ่าน|ทักษะ|นิเทศ|ข้อสอบ|o-net|nt\b/i],
 ['งบประมาณ',/งบประมาณ|เบิกจ่าย|การเงิน|พัสดุ|จัดซื้อ|จัดจ้าง|ค่าใช้จ่าย|บัญชี|เงินอุดหนุน/],
 ['บุคคล',/บุคลากร|อัตรากำลัง|ย้ายครู|เลื่อนขั้น|วิทยฐานะ|เลื่อนเงินเดือน|อบรมครู|พัฒนาครู|บรรจุ|เกษียณ/],
 ['ทั่วไป',/อาคาร|สถานที่|ปลอดภัย|สิ่งแวดล้อม|สุขภาพ|อนามัย|ภัยพิบัติ|ประชาสัมพันธ์|ธุรการ|จราจร|อาหารกลางวัน/]
];
const month='(?:มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|[มกพสตธ]\\s*\\.\\s*[คยพ]\\.)';
const date=new RegExp('(?<!\\d)(?:0?[1-9]|[12]\\d|3[01])(?:\\s*'+month+'\\s*(?:พ\\.?\\s*ศ\\.?\\s*)?|[/-](?:0?[1-9]|1[0-2])[/-])(?:25\\d\\d|20\\d\\d|\\d{2}(?![ก-ฮ\\d]))(?!\\d)');
const due=/ภายใน(?:วันที่|วัน)?|ไม่เกิน(?:วันที่)?|กำหนดส่ง|ส่งก่อน|อย่างช้า(?:ที่สุด)?|ภายในกำหนด|สิ้นสุด(?:วันที่)?|ก่อนวันที่/;
const action=/ขอให้|จึงขอ|ขอความ(?:ร่วมมือ|อนุเคราะห์)|โปรด|แจ้งให้|จัดส่ง|ลงทะเบียน|กรอก(?:ข้อมูล|แบบ)|ตอบแบบ|เข้าร่วม|ดำเนินการ|รายงานผล|มอบหมาย|ยืนยัน|ส่งข้อมูล|นำส่ง/;
const header=/^(?:เรียน|อ้างถึง|สิ่งที่ส่งมาด้วย|ที่\s|เรื่อง|ขอแสดงความ|โทร|ลงชื่อ|สำเนา|ด้วย\s|ตามที่|ตามหนังสือ)/;
function grams(t:string){
 const s=norm(t).slice(0,550),g=new Set<string>();
 for(let i=2;i<s.length;i++)g.add(s.slice(i-2,i+1));
 return g;
}
function sim(a:Set<string>,b:Set<string>){
 if(!a.size||!b.size)return 0;
 let n=0;for(const v of a)if(b.has(v))n++;
 return 2*n/(a.size+b.size);
}
// Weighted graph ranking with redundancy filtering, bounded for low-memory devices.
function rank(list:Line[],subject:string){
 const rows=list.filter(x=>x.text.length>=15&&!/^(เรื่อง|เรียน|โทร|ขอแสดง|ลงชื่อ|อ้างถึง|สิ่งที่ส่ง|ที่\s|https?:)/.test(x.text)).slice(0,110);
 const g=rows.map(r=>grams(r.text)),s=grams(subject);
 const w=g.map((a,i)=>g.map((b,j)=>i===j?0:sim(a,b)));
 const sums=w.map(r=>r.reduce((v,n)=>v+n,0)||1);
 const prior=rows.map((x,i)=>0.25+sim(g[i],s)+0.55/(i+1)+(action.test(x.text)?1.3:0)+(due.test(x.text)?1.5:0));
 let scores=prior;
 for(let t=0;t<8;t++)scores=w.map((r,i)=>0.3*prior[i]+0.7*r.reduce((v,n,j)=>v+n*scores[j]/sums[j],0));
 const picked:number[]=[];
 for(const i of rows.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])){
   if(picked.every(j=>w[i][j]<0.48)&&sim(g[i],s)<0.88)picked.push(i);
   if(picked.length>=3)break;
 }
 return picked.sort((a,b)=>a-b).map(i=>rows[i]);
}
function daily(queue:Job[]){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const urgent=(d:Job)=>/^ด่วน/.test(d.priority);
 const when=(d:Job)=>/^\d{4}-\d\d-\d\d/.test(d.due)?d.due.slice(0,10):'9999';
 const jobs=[...queue].sort((a,b)=>when(a).localeCompare(when(b))||Number(urgent(b))-Number(urgent(a)));
 return {summary:!jobs.length?'ไม่มีงานในคิวของคุณ':'มี '+jobs.length+' เรื่อง · เกินกำหนด '+jobs.filter(x=>when(x)<today).length+' · ครบกำหนดวันนี้ '+jobs.filter(x=>when(x)===today).length+' · ด่วน '+jobs.filter(urgent).length,
 tasks:jobs.map(d=>[when(d)<today?'เกินกำหนด':when(d)===today?'วันนี้':'',d.due&&String(d.due).slice(0,10),urgent(d)?d.priority:'',d.no,d.subject,d.status].filter(Boolean).join(' · ')),recipients:[],proof:[],duplicates:[]};
}
function analyse({pages,role,pool,known}:Input){
 const lines=pages.flatMap(({n,text})=>text.split(/\n+/).map(t=>({n,text:digits(t).replace(/\u200b/g,'').replace(/ํา/g,'ำ').replace(/\s+/g,' ').trim()})).filter(x=>x.text));
 const first=lines.filter(x=>x.n===1).slice(0,45);
 const sub=first.findIndex(x=>/^เรื่\s*อง\s*[:：]?/.test(x.text));
 let subject=sub>=0?first[sub].text.replace(/^เรื่\s*อง\s*[:：]?\s*/,''):'';
 if(sub>=0)for(const r of first.slice(sub+1,sub+4)){
   if(header.test(r.text)||action.test(r.text)||r.text.startsWith('ตาม'))break;
   subject+=(subject?' ':'')+r.text;
 }
 const top=first.slice(0,sub>=0?sub:10);
 const ref=top.map(x=>x.text.match(/^(?:ด่วน(?:มาก|ที่สุด)?\s*)?(?:เลข)?ที่\s*[:：]?\s*([ก-ฮA-Z.]{1,8}\s*\d[\d.\s-]*\/\s*[ว.]?\s*\d+(?:\/\d+)?|\d[\d.]*\s*\/\s*[ว.]?\s*\d+)/i)?.[1]).find(Boolean)||'';
 const issued=top.filter(x=>!/(วันที่รับ|เลขรับ|รับวันที่)/.test(x.text)).map(x=>x.text.match(date)?.[0]).filter(Boolean).pop()||'';
 const sender=top.map(x=>x.text.match(/(?:^จาก\s*[:：]?\s*|(?=สำนักงาน|กระทรวง|เทศบาล|กรม[ก-ฮ]|องค์การบริหาร|โรงเรียน|ที่ว่าการ|มหาวิทยาลัย|สถาบัน|ศูนย์)).{4,135}/)?.[0].replace(/^จาก\s*[:：]?\s*/,'').split(/(?:เลขรับ|เลขที่รับ|วันที่รับ|โทรศัพท์|\s+\d{5}(?:\s|$))/)[0].trim()).find(x=>x&&!/โรงเรียนวัดแม่กะ/.test(x))||'';
 const body=lines.filter((x,i)=>x.n!==1||sub<0||i>sub);
 const urgency=first.slice(0,12).map(x=>x.text.match(/^(?:ชั้นความเร็ว\s*[:：]?\s*)?(ด่วนที่สุด|ด่วนมาก|ด่วน)/)?.[1]).find(Boolean)||'';
 const deadlines:string[]=[],proof:Line[]=[];
 for(let i=0;i<body.length;i++){
  const x=body[i],m=due.exec(x.text);if(!m)continue;
  const text=x.text+(body[i+1]?.n===x.n?' '+body[i+1].text:'');
  const tail=text.slice(m.index,m.index+75);
  const hit=tail.match(date)||tail.match(/ภายใน\s*\d+\s*วัน(?:ทำการ)?/);
  if(!hit)proof.push({n:x.n,text:cut(text.slice(Math.max(0,m.index-50)),160)});
  if(hit&&!deadlines.includes(hit[0])){deadlines.push(hit[0]);proof.push({n:x.n,text:cut(text.slice(Math.max(0,m.index-50)),160)})}
 }
 const selected=rank(body,subject),tasks:string[]=[];
 for(const x of body){
   if(!action.test(x.text)||x.text.length<9||/^(เรียน|อ้างถึง|เรื่อง)/.test(x.text))continue;
   if(tasks.length<5&&!tasks.includes(x.text)){tasks.push(cut(x.text,220));proof.push(x)}
 }
 proof.push(...selected);
 if(sub>=0)proof.push(first[sub]);
 for(const item of top.filter(x=>/^ที่|ด่วน|สำนักงาน|^จาก|พ\.ศ\.|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม/.test(x.text)))proof.push(item);
 const summary=[subject,...selected.map(x=>cut(x.text,205))].filter(Boolean).join('\n')||'ไม่พบสาระสำคัญที่แยกได้ กรุณาตรวจต้นฉบับ';
 const context=[subject,...tasks].join(' ').trim()||summary;
 const departments=groups.filter(([,re])=>re.test(context)).map(([n])=>n);
 const recipients=pool.filter(x=>departments.some(n=>x.department.includes(n)||(n==='งบประมาณ'&&/การเงิน|พัสดุ/.test(x.department))));
 const target=departments.length?'กลุ่มงาน'+departments.join(' และกลุ่มงาน'):'ผู้เกี่ยวข้อง';
 const topic=subject?' เรื่อง'+cut(subject,68):'ตามหนังสือฉบับนี้';
 const deadline=deadlines.slice(0,5).join(' · ');
 const end=deadlines.length===1?' ภายใน '+deadline.replace(/^ภายใน\s*/,''):'';
 const draft=({ธุรการ:'เรียน ผู้อำนวยการโรงเรียนวัดแม่กะ\n'+(sender?cut(sender,55)+' แจ้ง':'ขอเสนอหนังสือ')+topic+' เพื่อโปรดพิจารณา',
 รองผู้อำนวยการ:'เรียน ผู้อำนวยการโรงเรียนวัดแม่กะ\nเห็นควรให้'+target+' พิจารณาดำเนินการ'+topic+end,
 ผู้อำนวยการ:'มอบหมาย'+target+' พิจารณาดำเนินการ'+topic+end+' และรายงานผล',
 ครู:'ตรวจสอบรายละเอียด'+topic+end+' และแจ้งผลการดำเนินงาน'})[role]||'';
 const gs=grams(subject);
 const duplicates=known.flatMap(d=>{
  const match=!!ref&&norm(ref)===norm(d.ref);
  const similar=gs.size>=9&&sim(gs,grams(d.subject))>=0.82;
  return match||similar?[[d.no,d.subject,match?'เลขที่ตรงกัน':'ชื่อเรื่องใกล้เคียง'].filter(Boolean).join(' · ')]:[];
 }).slice(0,6);
 return {summary,subject,referenceNo:ref.trim(),issued,sender,urgency:urgency||'ไม่พบชั้นความเร็วที่หัวหนังสือ',deadline,tasks,draft,departments,recipients,duplicates,
 proof:proof.filter((x,i)=>proof.findIndex(y=>x.text===y.text&&x.n===y.n)===i).slice(0,12).map(x=>({n:x.n,text:cut(x.text,230)}))};
}
self.onmessage=e=>{
 try{self.postMessage({result:e.data.queue?daily(e.data.queue):analyse(e.data)})}
 catch(err){self.postMessage({error:err instanceof Error?err.message:"วิเคราะห์ไม่ได้"})}
};
