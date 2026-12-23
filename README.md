# เคมีครบหมู่

เว็บทบทวนเคมี ม.ปลาย 25 บท เน้นเคมีอินทรีย์ 11 บท แต่ละบทมี เนื้อหาละเอียด สรุป และตะลุยโจทย์ พร้อมอันดับคะแนน

## เปิดเว็บ

1. ไปที่ **Settings → Pages** ของ repo นี้
2. Source เลือก **Deploy from a branch** แล้วเลือก **main** กับ **/ (root)** กด Save
3. รอ 1–2 นาที แล้วเปิด https://lanternkki-web.github.io/Chemistry/

## โจทย์มีอะไรบ้าง

| ชุด | จำนวน | อยู่ที่ไฟล์ |
|---|---|---|
| แยกบท (ตอบไว และฝึกยาว) | เขียนไว้ 718 ข้อ | `source/src/content/org*.js`, `gen*.js`, `more-*.js` |
| สุ่มสร้างใหม่ | ทุกบท คำนวณคำตอบจากข้อมูลทุกครั้ง | `source/src/gens.js`, `questions.js` |
| แนว A-Level แยกบท | 186 ข้อ | `source/src/content/alevel.js`, `alevel2.js` |
| สอบรวมบท | 73 ข้อ ไม่ซ้ำกับโจทย์แยกบท | `source/src/content/mix.js` |

โจทย์แนว A-Level แต่งขึ้นใหม่ ไม่ใช่ข้อสอบจริง

## แก้เนื้อหา

ไฟล์ที่เว็บใช้จริงคือ `index.html` และ `assets/` ซึ่งสร้างจากโฟลเดอร์ `source/`

```
cd source
npm install
npm run check     # ตรวจข้อมูลโจทย์และชื่อสาร
npm run build     # ได้โฟลเดอร์ dist
rm -rf ../assets && cp -r dist/. ..   # นำไปแทนไฟล์ที่หน้าแรกของ repo
```

ตารางฐานข้อมูลของอันดับคะแนน (Supabase) อยู่ที่ `source/supabase/schema.sql`

## ที่มา

เนื้อหาเรียบเรียงใหม่จากเอกสารประกอบการเรียน และใช้หัวข้อของ “สรุปเคมี A-LEVEL” โดย ณัฐชนน จริยานุรัตน์ (CC BY-NC-ND 4.0) เป็นแนว ชื่อและโครงสร้างสารอินทรีย์ตรวจด้วย OPSIN และ RDKit
