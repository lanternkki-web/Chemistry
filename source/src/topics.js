import a from './content/org1.js'
import b from './content/org2.js'
import c from './content/org3.js'
import d from './content/org4.js'
import e from './content/org5.js'
import f from './content/gen1.js'
import g from './content/gen2.js'
import h from './content/gen3.js'
import al from './content/alevel.js'
import al2 from './content/alevel2.js'
import mo from './content/more-org.js'
import mg from './content/more-gen.js'

export const TOPICS = [...a, ...b, ...c, ...d, ...e, ...f, ...g, ...h].map(t => ({ ...t, quiz: [...t.quiz, ...(mo[t.id] || mg[t.id] || [])], al: [...al[t.id], ...(al2[t.id] || [])] }))
export const T = Object.fromEntries(TOPICS.map(t => [t.id, t]))
export const FAMILIES = [
  { k: 'org', name: 'เคมีอินทรีย์', ids: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8', 'o9', 'o10', 'o11'] },
  { k: 'str', name: 'โครงสร้างของสาร', ids: ['g2', 'g3', 'g4', 'g5', 'g6'] },
  { k: 'qty', name: 'ปริมาณและการคำนวณ', ids: ['g1', 'g7', 'g8', 'g9'] },
  { k: 'chg', name: 'การเปลี่ยนแปลงของสาร', ids: ['g10', 'g11', 'g12', 'g13', 'g14'] },
]
export const famOf = id => FAMILIES.find(x => x.ids.includes(id))?.k || (id === 'bg' ? 'str' : 'org')
// running number shown on each tile, in reading order
export const NO = Object.fromEntries(FAMILIES.flatMap(x => x.ids).map((id, i) => [id, i + 1]))

export const MODES = {
  quiz: { name: 'ตอบไว', max: 1850, desc: '10 ข้อ ยิ่งตอบเร็วและถูกติดกันยิ่งได้คะแนน' },
  build: { name: 'ต่อชื่อ IUPAC', max: 1200, desc: 'ดูโครงสร้าง แล้วเรียงชิ้นส่วนให้เป็นชื่อที่ถูก' },
  match: { name: 'จับคู่', max: 1000, desc: 'จับคู่ 6 คู่ให้ครบ พลาดน้อยและไวได้คะแนนมาก' },
  sort: { name: 'แยกกลุ่ม', max: 1000, desc: 'ดูทีละใบ แล้วส่งลงกลุ่มให้ถูก' },
  alevel: { name: 'แนว A-Level', max: 1000, desc: '4 ข้อ 5 ตัวเลือก ข้อละ 250 คะแนน ไม่คิดโบนัสความเร็ว' },
}
export const modesOf = t => ['quiz', t.build && 'build', 'match', 'sort', 'alevel'].filter(Boolean)
export const BOSS = {
  bo: { name: 'สอบรวมเคมีอินทรีย์', desc: '20 ข้อ ทุกเรื่องของเคมีอินทรีย์' },
  bg: { name: 'สอบรวมเคมีทั่วไป', desc: '20 ข้อ ตั้งแต่อะตอมถึงไฟฟ้าเคมี' },
  ba: { name: 'สนามจำลอง A-Level', desc: '20 ข้อ คละทุกบทตามสัดส่วนข้อสอบจริงโดยประมาณ' },
}
