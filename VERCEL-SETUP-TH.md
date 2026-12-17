# การตั้งค่า Vercel สำหรับ WMK Saraban

## ค่าที่ต้องตั้งใน Project Settings > Build and Deployment

- Framework Preset: Vite
- Root Directory: `./` (หรือเว้นว่าง)
- Build Command: `npm run build` (ใช้ค่าอัตโนมัติได้)
- Output Directory: `dist` (**เปิด Override**)
- Install Command: ใช้ค่าอัตโนมัติ
- Node.js Version: 22.x หรือ 24.x (แพ็กเกจระบุ Node >=20.19.0)

## เหตุผล

Vite จะสร้างไฟล์ React ที่ `dist/assets/react/assets/` เพื่อคง URL ที่ Google Apps Script เรียกใช้อยู่:

- `/assets/react/assets/wmk-react.js`
- `/assets/react/assets/wmk-react.css`
- Lazy chunks และ PDF worker อยู่ในโฟลเดอร์เดียวกัน

รูปภาพที่ GAS Index.html เรียกจะถูกคัดลอกจาก `public/assets/images/` ไปที่ `dist/assets/images/`:

- `/assets/images/wmk-school-logo.png`
- `/assets/images/wmk-students-wai.png`

`vercel.json` ยังคง Redirect เฉพาะ `/` ไปยัง Google Apps Script Web App เดิม ส่วน URL ของ Assets จะให้บริการจาก Vercel ตามปกติ

## ข้อควรระวัง

- อย่าตั้ง Output Directory เป็น `assets/react` เพราะจะทำให้ path `/assets/react/assets/...` ไม่ตรงกับไฟล์ที่เผยแพร่
- อย่าเปลี่ยน Root Directory เป็น `assets/react`
- อย่าแก้ Script ID, Spreadsheet ID หรือ Script Properties ของ GAS
- การเปลี่ยนนี้ยังไม่ใช่การยืนยันว่า Production ทำงานครบ ต้องให้ CI ผ่านและทดสอบ URL ของ JS, CSS และรูปภาพก่อนเปลี่ยน FRONTEND_BASE_URL
