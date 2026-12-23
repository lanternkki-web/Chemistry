// Question makers. Every generated question is computed from the molecule library,
// whose names and structures were cross-checked with OPSIN and RDKit.
import { MOL, nameOf } from './mol.jsx'
import { T } from './topics.js'
import MIX from './content/mix.js'
import { XG } from './gens.js'

export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
export const pick = a => a[Math.floor(Math.random() * a.length)]
const ids = Object.keys(MOL)
const nC = id => +(MOL[id].f.match(/^C(\d*)/)?.[1] || 1)
export const inSet = s => ids.filter(i => MOL[i].set === s)

export const CLS = { alkane: 'แอลเคน', cycloalkane: 'ไซโคลแอลเคน', alkene: 'แอลคีน', alkyne: 'แอลไคน์', aromatic: 'อะโรมาติกไฮโดรคาร์บอน', haloalkane: 'แฮโลแอลเคน', alcohol: 'แอลกอฮอล์', phenol: 'ฟีนอล', ether: 'อีเทอร์', aldehyde: 'แอลดีไฮด์', ketone: 'คีโตน', acid: 'กรดคาร์บอกซิลิก', ester: 'เอสเทอร์', amine: 'เอมีน', amide: 'เอไมด์', nitrile: 'ไนไตรล์' }
const WHY = { alkane: 'มีแต่พันธะเดี่ยว C–C และ C–H เป็นโซ่เปิด', cycloalkane: 'คาร์บอนต่อกันเป็นวงและมีแต่พันธะเดี่ยว', alkene: 'มีพันธะคู่ C=C', alkyne: 'มีพันธะสาม C≡C', aromatic: 'มีวงเบนซีนและมีเฉพาะ C กับ H', haloalkane: 'มีแฮโลเจนต่อกับคาร์บอน', alcohol: 'มี –OH ต่อกับคาร์บอนที่ไม่ใช่วงเบนซีน', phenol: 'มี –OH ต่อกับวงเบนซีนโดยตรง', ether: 'มี C–O–C โดยไม่มี C=O อยู่ติดกัน', aldehyde: 'มี C=O ที่มี H เกาะอยู่ (–CHO)', ketone: 'มี C=O ที่ต่อกับคาร์บอนทั้งสองข้าง', acid: 'มีหมู่ –COOH', ester: 'มี –COO– เชื่อมกับหมู่คาร์บอน', amine: 'มี N ต่อกับคาร์บอน โดยไม่มี C=O ติดกับ N', amide: 'มี N ต่อกับ C=O', nitrile: 'มี –C≡N' }
const clsPool = ids.filter(i => CLS[MOL[i].c] && !['vinylchloride', 'styrene', 'naphthalene', 'urea', 'cumene', 'methane'].includes(i))

const near = (id, pool, n = 3) => {
  const s = i => Math.abs(nC(i) - nC(id)) * 2 + (MOL[i].c === MOL[id].c ? 0 : 3) + Math.random() * 3
  return pool.filter(i => i !== id).sort((a, b) => s(a) - s(b)).slice(0, n)
}
const parse = f => Object.fromEntries([...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], +(m[2] || 1)]))
const show = o => Object.entries(o).filter(([, n]) => n > 0).map(([e, n]) => e + (n > 1 ? n : '')).join('')
const SP = { 3: 'sp^{3}', 2: 'sp^{2}', 1: 'sp' }

const ISO = {
  'โครงคาร์บอน': [['butane', '2mp'], ['pentane', '2mb'], ['2mb', '22dmp'], ['hexane', '3mpent'], ['2mpent', '23dmb'], ['but1ene', '2mpropene'], ['butan1ol', '2mpropan1ol'], ['cbutane', 'mecpropane']],
  'ตำแหน่ง': [['butan1ol', 'butan2ol'], ['pentan2one', 'pentan3one'], ['but1ene', 'but2ene'], ['but1yne', 'but2yne'], ['oxylene', 'pxylene'], ['1clbutane', '2clbutane'], ['propan1amine', 'propan2amine'], ['pent1ene', 'pent2ene']],
  'หมู่ฟังก์ชัน': [['ethanol', 'dme'], ['propan2ol', 'mee'], ['butanal', 'butan2one'], ['ethanoic', 'methylmethanoate'], ['butanoic', 'ethylethanoate'], ['chexane', 'hex3ene'], ['pent1yne', 'penta13diene'], ['chexene', '4mhex2yne']],
  'ไม่ใช่ไอโซเมอร์กัน': [['butane', 'but1ene'], ['ethanol', 'ethanal'], ['pentane', 'cpentane'], ['propan1ol', 'propanal'], ['benzene', 'chexane'], ['ethanoic', 'ethanal'], ['acetone', 'butan2one'], ['ethanamine', 'ethanamide']],
}
ISO['หมู่ฟังก์ชัน'].pop() // chexene and 4-methylhex-2-yne differ by one carbon
ISO['หมู่ฟังก์ชัน'].push(['cpentene', 'pent2yne'])

const GEN = {
  name(set) {
    const pool = inSet(set), id = pick(pool)
    return { q: 'สารในภาพมีชื่อ IUPAC ว่าอะไร', m: [id], c: [nameOf(id), ...near(id, pool).map(nameOf)], e: `${nameOf(id)}${MOL[id].th ? ` (${MOL[id].th})` : ''}`, key: 'n' + id }
  },
  struct(set) {
    const pool = inSet(set), id = pick(pool)
    return { q: `โครงสร้างใดคือ **${nameOf(id)}**`, c: ['m:' + id, ...near(id, pool).map(i => 'm:' + i)], e: `${nameOf(id)} มีสูตร $${MOL[id].f}$`, key: 's' + id }
  },
  cls() {
    const id = pick(clsPool), k = MOL[id].c, aro = /benz|phenol|anil/.test(MOL[id].n)
    const others = Object.keys(CLS).filter(x => x !== k && !(aro && x === 'aromatic') && !(k === 'aromatic' && x === 'alkene'))
    const close = { ester: ['acid', 'ether', 'ketone'], ether: ['ester', 'alcohol', 'ketone'], amide: ['amine', 'ketone', 'nitrile'], amine: ['amide', 'nitrile', 'alcohol'], aldehyde: ['ketone', 'acid', 'alcohol'], ketone: ['aldehyde', 'ester', 'ether'], acid: ['ester', 'aldehyde', 'alcohol'], alcohol: ['ether', 'phenol', 'aldehyde'], phenol: ['alcohol', 'ether', 'ketone'] }[k]
    return { q: 'สารในภาพเป็นสารประเภทใด', m: [id], c: [k, ...(close || shuffle(others).slice(0, 3))].map(x => CLS[x]), e: `${WHY[k]} สารนี้คือ ${nameOf(id)}`, key: 'c' + id }
  },
  formula() {
    const id = pick(ids.filter(i => { const c = nC(i); return c > 2 && c < 9 && !/[+-]/.test(MOL[i].f) && !['ez', 'rs', 'rs0', 'rs2', 'multi'].includes(MOL[i].c) }))
    const f = parse(MOL[id].f), S = new Set([show(f)])
    for (const [dc, dh] of shuffle([[0, 2], [0, -2], [1, 2], [-1, -2], [1, 0], [-1, 0]])) { const g = { ...f, C: f.C + dc, H: f.H + dh }; if (g.H > 0 && g.C > 0 && g.H <= 2 * g.C + 2 + (g.N || 0)) S.add(show(g)); if (S.size > 3) break }
    const O = f.O || 0
    return { q: 'สูตรโมเลกุลของสารในภาพคือข้อใด', m: [id], c: [...S].map(x => `$${x}$`), e: `มีคาร์บอน ${f.C} อะตอม ไฮโดรเจน ${f.H} อะตอม${O ? ` ออกซิเจน ${O} อะตอม` : ''} สารนี้คือ ${nameOf(id)}`, key: 'f' + id }
  },
  hyb() {
    const want = pick([3, 2, 1]), pool = ids.filter(i => !['rs', 'rs0', 'rs2'].includes(MOL[i].c) && nC(i) > 1 && nC(i) < 9 && MOL[i].h.includes(want))
    const id = pick(pool), at = pick(MOL[id].h.map((h, i) => h === want ? i : -1).filter(i => i >= 0))
    return { q: 'คาร์บอนที่วงไว้มีไฮบริไดเซชันแบบใด', m: [id], hi: [at], c: [SP[want], ...[3, 2, 1].filter(x => x !== want).map(x => SP[x])], e: { 3: 'มีแต่พันธะเดี่ยว 4 พันธะ จึงเป็น sp^{3}', 2: 'มีพันธะคู่ 1 พันธะ (ซิกมา 3 พันธะ) จึงเป็น sp^{2}', 1: 'มีพันธะสาม หรือพันธะคู่ 2 พันธะ (ซิกมา 2 พันธะ) จึงเป็น sp' }[want], key: 'h' + id + at }
  },
  sigpi() {
    const id = pick(ids.filter(i => MOL[i].s < 17 && MOL[i].s > 3 && MOL[i].p > 0 && !/[+-]/.test(MOL[i].f)))
    const pi = Math.random() < .5, v = pi ? MOL[id].p : MOL[id].s
    const w = shuffle(pi ? [v + 1, v + 2, v - 1, v + 3] : [v - 1, v + 1, v + 2, v - 2, v + MOL[id].p]).filter((x, i, a) => x >= 0 && x !== v && a.indexOf(x) === i).slice(0, 3)
    return { q: `โมเลกุลนี้มีพันธะ${pi ? 'ไพ (π)' : 'ซิกมา (σ)'} ทั้งหมดกี่พันธะ`, m: [id], c: [v, ...w].map(String), t: 75, e: `สูตร $${MOL[id].f}$ มี ${MOL[id].s}σ และ ${MOL[id].p}π (อย่าลืมนับพันธะ C–H)`, key: 'p' + id }
  },
  ez() {
    if (Math.random() < .25) { const id = pick(['2mbut2ene', 'propene', '2mbut1ene', '23dmbut2ene', '3mbut1ene', 'but1ene']); return { q: 'สารในภาพเป็น E, Z หรือไม่มีไอโซเมอร์เรขาคณิต', m: [id], c: ['ไม่มีไอโซเมอร์เรขาคณิต', 'E', 'Z'], e: 'มีคาร์บอนของพันธะคู่อย่างน้อย 1 ตัวที่ต่อกับหมู่ซ้ำกัน 2 หมู่', key: 'z' + id } }
    const id = pick(ids.filter(i => MOL[i].c === 'ez')), a = MOL[id].ez[0]
    return { q: 'สารในภาพเป็น E, Z หรือไม่มีไอโซเมอร์เรขาคณิต', m: [id], c: [a, a === 'E' ? 'Z' : 'E', 'ไม่มีไอโซเมอร์เรขาคณิต'], t: 60, e: a === 'Z' ? 'หมู่ที่เลขอะตอมสูงกว่าของทั้งสองข้างอยู่ด้านเดียวกัน' : 'หมู่ที่เลขอะตอมสูงกว่าของทั้งสองข้างอยู่ตรงข้ามกัน', key: 'z' + id }
  },
  rs() {
    if (Math.random() < .25) { const id = pick(['propan2ol', '2brpropane', '2mpropanoic', 'glycine', '3mpent']); return { q: 'คาร์บอนไครัลในภาพเป็น R หรือ S', m: [id], c: ['ไม่มีคาร์บอนไครัล', 'R', 'S'], e: 'ไม่มีคาร์บอนใดที่ต่อกับหมู่ต่างกันครบ 4 หมู่', key: 'r' + id } }
    const id = pick(ids.filter(i => ['rs', 'rs0'].includes(MOL[i].c) && MOL[i].cip?.length === 1)), a = MOL[id].cip[0][1]
    return { q: 'คาร์บอนไครัลในภาพเป็น R หรือ S', m: [id], c: [a, a === 'R' ? 'S' : 'R', 'ไม่มีคาร์บอนไครัล'], t: 75, e: `จัดลำดับด้วยเลขอะตอม แล้วมองโดยให้หมู่ลำดับ 4 อยู่ด้านหลัง ได้ทิศ${a === 'R' ? 'ตามเข็มนาฬิกา' : 'ทวนเข็มนาฬิกา'} จึงเป็น ${a}${MOL[id].n ? ` (${nameOf(id)})` : ''}`, key: 'r' + id }
  },
  iso() {
    const k = pick(Object.keys(ISO)), p = shuffle(pick(ISO[k]))
    const [x, y] = p.map(i => MOL[i].f)
    return { q: 'สารสองตัวนี้เป็นไอโซเมอร์กันแบบใด', m: p, c: [k, ...Object.keys(ISO).filter(x => x !== k)], e: x === y ? `สูตรโมเลกุล $${x}$ เหมือนกัน (${p.map(nameOf).join(' และ ')})` : `สูตรโมเลกุลต่างกัน คือ $${x}$ และ $${y}$`, key: 'i' + p.join() }
  },
}
export { GEN, ISO, XG }

export const withOpts = q => ({ ...q, opts: shuffle(q.c.map((t, i) => ({ t, ok: i === 0 }))) })
const fromStatic = (q, topic, i, tag = '') => ({ q: q[0], c: q[1], e: q[2], ...(q[3] || {}), key: topic + tag + i, topic })
// every question maker of a topic, molecule-based (GEN) and computed (XG)
const makers = id => [...(T[id].gens || []).map(g => () => GEN[g[0]](g[1])), ...XG[id]]
export const makeOne = id => ({ ...pick(makers(id))(), topic: id })
// quick quiz of one topic: hand-written questions + computed ones
export function makeQuiz(id, n = 10) {
  const st = shuffle(T[id].quiz.map((q, i) => fromStatic(q, id, i)))
  const out = [], seen = new Set()
  let guard = 0
  while (out.length < n && guard++ < 300) {
    const item = Math.random() < .4 || !st.length ? makeOne(id) : st.pop()
    const pic = item.m?.length === 1 && 'm:' + item.m[0] // one picture per round, so no question gives away another
    if (seen.has(item.key) || (pic && guard < 150 && seen.has(pic))) continue
    seen.add(item.key); seen.add(pic); out.push(withOpts(item))
  }
  return shuffle(out)
}
// endless practice: unseen hand-written questions first, mixed with computed ones
export function makeDrill(id, done = []) {
  const all = T[id].quiz.map((q, i) => fromStatic(q, id, i)), fresh = all.filter((_, i) => !done.includes(i))
  let st = shuffle(fresh.length ? fresh : all); const recent = []
  return () => {
    for (let k = 0; ; k++) {
      if (!st.length) st = shuffle(all)
      const q = Math.random() < .45 ? makeOne(id) : st.pop()
      if (recent.includes(q.key) && k < 40) continue
      recent.push(q.key); if (recent.length > 40) recent.shift()
      return withOpts(q)
    }
  }
}
export const makeAlevel = id => shuffle(T[id].al.map((q, i) => withOpts({ t: 180, ...fromStatic(q, id, i, 'a') }))).slice(0, 4)
// mixed exam: only from its own bank (content/mix.js), never from topic questions
const SHARE = { g3: 1, g4: 1, g5: 1, g7: 2, g8: 1, g9: 2, g11: 1, g12: 2, g13: 2, g14: 2 } // 15 general + 5 organic
export function bossQuiz(k, n = 20) {
  const all = MIX.map((q, i) => withOpts({ t: 180, ...fromStatic(q.slice(1), q[0], i, 'x') }))
  if (k !== 'ba') return shuffle(all.filter(q => (q.topic[0] === 'o') === (k === 'bo'))).slice(0, n)
  const out = []
  for (const t in SHARE) out.push(...shuffle(all.filter(q => q.topic === t)).slice(0, SHARE[t]))
  const org = shuffle(all.filter(q => q.topic[0] === 'o'))
  return shuffle([...out, ...org.slice(0, n - out.length)])
}

const LOC = /^-?[\d,N]+-$/
export function makeBuild(sets, n = 6) {
  const pool = shuffle(sets.flatMap(inSet).filter(i => MOL[i].n.split('|').length > 2)).slice(0, n)
  return pool.map(id => {
    const ans = MOL[id].n.split('|').filter(x => x !== ' ')
    const extra = new Set(), loc = ans.filter(x => LOC.test(x))
    if (loc.length) { const l = pick(loc); extra.add(l.includes('N') ? '2-' : l.replace(/\d(?=\D*$)/, d => +d === 1 ? 2 : +d > 2 && Math.random() < .5 ? +d - 1 : +d + 1)) }
    for (const g of shuffle([['methyl', 'ethyl', 'propyl'], ['but', 'pent', 'hex', 'hept'], ['butan', 'propan', 'pentan', 'ethan'], ['ane', 'ene', 'yne'], ['ol', 'al', 'one', 'oic acid'], ['amine', 'amide'], ['di', 'tri', 'tetra']])) {
      if (extra.size >= 3) break
      if (g.some(x => ans.includes(x))) { const o = g.filter(x => !ans.includes(x)); if (o.length) extra.add(pick(o)) }
    }
    ans.forEach(x => extra.delete(x))
    return { id, ans, tiles: shuffle([...ans, ...extra]) }
  })
}
