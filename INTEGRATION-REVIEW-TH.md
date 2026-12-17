# รายงานการรวม WMK Saraban React — ผลตรวจจาก ZIP ที่ได้รับ

## ขอบเขตข้อมูลที่ได้รับ

1. ZIP `official-document-frontend-main(2).zip` มี 23 entries รวมโฟลเดอร์และไฟล์; มีไฟล์เดิมใน `assets/react/assets/` จำนวน 19 ไฟล์ ไม่ใช่ snapshot ของ Repository Main ทั้งหมด
2. ZIP `official-document-frontend-react-modernization-1(1).zip` มี 96 entries รวมโฟลเดอร์และไฟล์; มี Source Code, Tests, Assets, Vite, package และ workflow
3. ZIP `สารบัญโรงเรียนวัดแม่กะ.zip` มี 13 entries รวมไฟล์ Apps Script 11 ไฟล์, `appsscript.json` และ `Index.html`

## การเปลี่ยนแปลงในชุดรวมนี้

- ใช้ React Modernization เป็น Source of Truth สำหรับ frontend source/configuration
- เก็บ React build เดิมจาก Main ไว้ที่ `assets/react/assets/` เพื่อไม่ให้ชุดเดิมหายจากชุดไฟล์รวม
- ไม่คัดลอก Apps Script `.gs` หรือ `Index.html` เข้า root ของ GitHub Pages repository เพราะเป็นโปรเจกต์ Apps Script แยกต่างหาก
- แก้ชื่อพารามิเตอร์ TypeScript ของ `getDocumentFile` จาก `includeMetadata` เป็น `markOpened` ให้ตรงกับ Apps Script `getDocumentFile(sessionToken, docId, markOpened)` โดยคงค่าเริ่มต้น `false` และลำดับ arguments เดิม
- คง `index.html` เป็น Landing Page สำหรับ GitHub Pages และคง `Index.html` ของ Apps Script เป็นหน้า mount React แยกกัน
- คง `vercel.json` redirect ไปยัง Apps Script URL เดิม
- คง workflow เป็น build/test only; ไม่มี deploy อัตโนมัติ

## Static checks ที่ทำได้

- ตรวจ RPC contracts จำนวน 35 รายการ: พบชื่อฟังก์ชันตรงกับ Apps Script ทั้ง 35 รายการ
- ตรวจจุด mount: Apps Script `Index.html` มี `#app-root` และโหลด `wmk-react.js` / `wmk-react.css` จาก `/assets/react/assets/`
- ตรวจ `getDocumentFile`: พารามิเตอร์ตัวที่สามของ GAS คือ `markOpened` ไม่ใช่ `includeMetadata`

## ข้อจำกัดการทดสอบ

- `npm install` ไม่สำเร็จภายในเวลาที่มี เนื่องจาก dependency registry ไม่ตอบสนอง/หมดเวลาในสภาพแวดล้อมนี้
- จึงยังไม่ได้ยืนยัน `npm test`, `npm run typecheck`, `npm run build` หรือ browser runtime integration
- Main ZIP ที่ได้รับมีเฉพาะ React build assets ไม่ใช่ repository snapshot ทั้งหมด จึงไม่สามารถยืนยันว่าไม่มีไฟล์อื่นใน GitHub Main ที่อยู่นอก ZIP และอาจได้รับผลกระทบ
- Apps Script ZIP ไม่มีข้อมูล Script Properties หรือ Spreadsheet จริง จึงไม่สามารถทดสอบการเชื่อมต่อ Production ได้

## ข้อกำหนดก่อนเผยแพร่

1. อย่าลบไฟล์ Main เดิมโดยอาศัย ZIP นี้เป็น backup; ZIP Main ที่ได้รับไม่ใช่ backup เต็ม Repository
2. ให้ GitHub Actions ผ่าน Tests, TypeScript และ Build ก่อน
3. ตรวจ artifact ว่ามี `assets/react/assets/wmk-react.js`, `wmk-react.css`, manifest และ lazy chunks ครบ
4. ทดสอบ staging Apps Script Web App: login, session restore/logout, dashboard, upload, PDF worker, permissions และ audit
5. ค่อยเผยแพร่ build assets ไปยัง GitHub Pages หลังผ่านการทดสอบ
6. ห้ามแก้ Script ID, Spreadsheet ID, Script Properties หรือ production deployment โดยไม่มีการอนุมัติแยกต่างหาก

**สถานะ:** เป็นชุดรวม Source/Configuration แบบไม่ deploy; ยังไม่รับรองว่า production-ready จนกว่าการทดสอบ CI และ staging จะผ่าน
