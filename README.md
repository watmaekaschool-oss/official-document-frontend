# ชุด GitHub Pages

นำ assets ทั้งโฟลเดอร์พร้อมไฟล์ย่อย, index.html, signin.html และ .nojekyll ไปไว้ที่รากของเว็บไซต์ทดสอบ เมื่อเปิด Web App ครั้งแรกด้วย ?action=identity ให้ดาวน์โหลด identity.json และวางข้าง signin.html ตามคู่มือใน docs ของชุดหลัก

ห้ามเผยแพร่ backend, tests, docs หรือ Script Properties ไฟล์ vercel.json เป็นการตั้งค่าชี้ไปยังระบบเดิม ห้ามนำไปใช้ใน Sandbox หน้า index.html ใช้ลิงก์จาก identity.json และไม่มี API สำหรับรันระบบเอง เปิดระบบจาก Web App /exec
