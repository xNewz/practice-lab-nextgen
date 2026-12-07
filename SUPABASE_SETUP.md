# คู่มือตั้งค่า Supabase (Free Tier) สำหรับ Practice-Lab

โปรเจกต์นี้ถูก Migrate จาก MySQL + Prisma + Custom JWT มาใช้ **Supabase เต็มรูปแบบ** (Database, Auth, Google OAuth, Realtime) โดยออกแบบให้ใช้งานได้บน **Supabase Free Tier** (ฟรี 100%)

---

## 1. สร้างโปรเจกต์ Supabase ฟรี
1. ไปที่ [https://supabase.com](https://supabase.com) และสร้าง Project ใหม่ (เลือก Free Plan)
2. แนะนำเลือก Region เป็น **Southeast Asia (Singapore)** เพื่อความเร็วสูงสุดในไทย

## 2. รัน SQL Schema, Triggers, RLS และ Realtime
1. เปิด **SQL Editor** ใน Supabase Dashboard
2. คัดลอกเนื้อหาทั้งหมดจากไฟล์ `supabase/schema.sql` ไปวางแล้วกด **Run**
   - สร้างตารางทั้งหมด (`users`, `classrooms`, `enrollments`, `assignments`, `submissions`, `exam_violations`, `user_badges`, `system_logs`, `system_settings`, `banned_ips`)
   - สร้าง Trigger ซิงค์ข้อมูลจาก `auth.users` มา `public.users` อัตโนมัติเมื่อสมัครสมาชิกหรือล็อกอินด้วย Google
   - เปิดใช้ Row Level Security (RLS) และ Realtime สำหรับ `exam_violations` และ `submissions`

## 3. ตั้งค่า Environment Variables
คัดลอก `.env.example` เป็น `.env.local` แล้วกรอกค่าจาก **Project Settings → API Keys**:

```env
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
SUPABASE_SECRET_KEY="sb_secret_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

*(ระบบรองรับชื่อตัวแปรแบบเดิม `NEXT_PUBLIC_SUPABASE_ANON_KEY` และ `SUPABASE_SERVICE_ROLE_KEY` ด้วยเช่นกัน)*

> ⚠️ **ห้าม** เปิดเผย `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` ฝั่ง Client (ใช้เฉพาะบน Server Actions / API Routes)

## 4. ตั้งค่า Authentication & Google OAuth (ฟรี)
ใน **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (หรือโดเมนจริงเมื่อ Deploy)
- **Redirect URLs**: เพิ่ม:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/verify`
  - (และ URL ของ Production เช่น `https://your-app.vercel.app/auth/callback`)

### เปิดใช้ Google Login (ฟรี):
1. ไปที่ **Authentication → Providers → Google** แล้วเปิดใช้งาน
2. นำ Client ID / Client Secret จาก Google Cloud Console มาใส่ โดยตั้ง Authorized Redirect URI ใน Google เป็น:
   `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
3. หากต้องการให้ผู้ใช้เชื่อมบัญชี Google เพิ่มทีหลังในหน้า Profile ได้ ให้เปิด **Enable Manual Linking** ใน **Authentication → Settings**

### หมายเหตุเรื่อง Email บน Free Tier:
- Supabase มี SMTP เริ่มต้นให้ฟรี แต่จำกัด **2 ฉบับ/ชั่วโมง**
- **แนะนำ**: ใช้ Gmail App Password ฟรีตั้งค่าใน **Authentication → SMTP Settings** (ใช้ `smtp.gmail.com`, port `465`) จะส่งอีเมลยืนยันตัวตนได้ไม่ติดลิมิต 2 ฉบับ/ชม.
- สำหรับ **อีเมลแจ้งเตือนการบ้านแบบกลุ่ม** ระบบยังคงใช้ `nodemailer` + Gmail SMTP ฟรี (ตั้งค่า `SMTP_USER` และ `SMTP_PASS` ใน `.env.local`)

## 5. สร้างบัญชี Admin คนแรก
1. สมัครสมาชิกผ่านหน้า `/register` หรือล็อกอินด้วย Google ตามปกติ (ระบบจะตั้งสิทธิ์เป็น `LEARNER`)
2. เข้าไปที่ Supabase Dashboard → **Table Editor → users** (หรือรัน SQL):
   ```sql
   update public.users set role = 'ADMIN' where email = 'your-admin@email.com';
   ```
