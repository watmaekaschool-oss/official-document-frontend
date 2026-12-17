# รายงานตรวจและเตรียม WMK Saraban React สำหรับ Vercel

## ขอบเขตและข้อจำกัดของชุดข้อมูล

- ZIP Main ที่ได้รับมีเฉพาะ React build assets ใน `assets/react/assets/` ไม่ใช่ snapshot ของ Repository Main ทั้งหมด
- ZIP React Modernization มี React Source, Tests, CSS, Vite configuration และ workflow
- ZIP Apps Script มีไฟล์ `.gs`, `appsscript.json` และ `Index.html` จำนวน 13 รายการ
- ไม่ได้แก้ไข Google Apps Script Source, Script ID, Spreadsheet ID หรือ Script Properties

## การตั้งค่า Build ที่ปรับ

1. เปลี่ยน Vite `outDir` เป็น `dist` เพื่อให้ตรงกับ Vercel Output Directory
2. กำหนด React entry, lazy chunks, CSS และ imported assets ให้อยู่ใต้ `assets/react/assets/`
3. คง `base: './'` เพื่อให้ lazy chunks โหลดสัมพันธ์กับตำแหน่งของ React entry bundle
4. เพิ่ม `public/assets/images/` สำหรับภาพโลโก้และภาพนักเรียนที่ GAS `Index.html` เรียกผ่าน `frontendBaseUrl`
5. ปรับ GitHub Actions ให้เก็บ artifact จาก `dist/assets/react/` และ `dist/assets/images/`
6. เพิ่ม `build:check-output` เพื่อให้ CI ตรวจไฟล์หลักที่ต้องมีหลัง Build
7. คง `vercel.json` redirect เฉพาะ `/` ไปยัง GAS Web App URL เดิม

## URL ที่ต้องคงเดิม

- `/assets/react/assets/wmk-react.js`
- `/assets/react/assets/wmk-react.css`
- `/assets/react/assets/<lazy-chunk>.js`
- `/assets/images/wmk-school-logo.png`
- `/assets/images/wmk-students-wai.png`

## Vercel Project Settings

- Framework Preset: Vite
- Root Directory: `./` หรือเว้นว่าง
- Build Command: `npm run build`
- Output Directory: `dist` (เปิด Override)
- Install Command: ใช้ค่าอัตโนมัติ
- Node.js: 22.x หรือ 24.x; package กำหนดขั้นต่ำ `>=20.19.0`

## Static checks ที่ทำได้

- ตรวจว่า GAS `Index.html` เรียก React JS/CSS ภายใต้ `/assets/react/assets/`
- ตรวจว่า GAS `Index.html` เรียกรูปภาพภายใต้ `/assets/images/`
- ตรวจว่า Vite output paths ถูกกำหนดให้ตรงกับ URL เหล่านั้น
- ตรวจว่า `vercel.json` ยังคง redirect เฉพาะ root path `/`
- ตรวจ JSON syntax ของ `package.json` และ `vercel.json`

## ยังไม่ได้ยืนยัน

- ยังไม่ได้รัน `npm test`, `npm run typecheck` หรือ `npm run build` ในสภาพแวดล้อมนี้ เพราะไม่มี `node_modules` และยังไม่ได้ติดตั้ง dependencies
- ยังไม่ได้ทดสอบ URL บน Vercel จริง
- ยังไม่ได้ทดสอบ browser runtime กับ GAS Production หรือ Staging
- ยังไม่สามารถรับรองว่าไม่มีผลกระทบต่อไฟล์อื่นใน GitHub Main ที่ไม่อยู่ใน ZIP Main ที่ได้รับ

## ขั้นตอนก่อน Production

1. อัปโหลด Source ชุดนี้เข้า branch สำรองหรือ branch สำหรับทดสอบก่อน ไม่ลบ Main เดิม
2. ให้ GitHub Actions ผ่าน Tests, TypeScript และ Build
3. ตรวจ artifact ว่ามี React JS/CSS, lazy chunks, PDF worker และภาพทั้งสองไฟล์
4. ตั้ง Vercel Output Directory เป็น `dist` แล้ว Deploy Preview
5. ตรวจ HTTP status และ content ของ React JS/CSS, lazy chunks, PDF worker และภาพทั้งสอง URL
6. ทดสอบ Login, session restore/logout, dashboard, permissions, upload, PDF และ settings บน Staging
7. เปลี่ยน Production frontend URL หรือ Deploy Production ต่อเมื่อผลทดสอบผ่านและได้รับอนุมัติ
