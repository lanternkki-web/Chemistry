// Question makers for the isomer exam page. All answers come from data/iso.json (computed with RDKit in tools/iso.py).
import D from './data/iso.json'
export { D }
export const rnd = a => a[Math.floor(Math.random() * a.length)]
export const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
const by = (a, f) => a.reduce((o, x) => { (o[f(x)] ||= []).push(x); return o }, {})
export const TYPE = { skel: 'Skeleton isomer (โครงคาร์บอน)', pos: 'Position isomer (ตำแหน่ง)', func: 'Functional isomer (หมู่ฟังก์ชัน)', meta: 'Metamer (เมทาเมอร์)', none: 'ไม่ใช่ไอโซเมอร์กัน' }
export const REL = { enan: 'Enantiomer (อิแนนทิโอเมอร์)', dia: 'Diastereomer (ไดแอสเตอริโอเมอร์)', same: 'เป็นสารเดียวกัน' }
export const PARTS = [
  { id: 'p1', t: 'ประเภทของไอโซเมอร์โครงสร้าง', s: 'ดูสูตรแบบย่อ 2 สูตร แล้วบอกประเภท' },
  { id: 'p2', t: 'ตำแหน่งไครัลคาร์บอน', s: 'แตะคาร์บอนบนสูตรเส้นพันธะ' },
  { id: 'p3', t: 'cis-trans isomer', s: 'มีได้หรือไม่ และรูปนี้เป็น cis หรือ trans' },
  { id: 'p4', t: 'Enantiomer กับ Diastereomer', s: 'เทียบคู่สารแบบ Fischer และแบบเส้นทึบ-เส้นประ' },
  { id: 'p6', t: 'E/Z', s: 'เสริมข้อ 3 ใช้เมื่อหมู่บนพันธะคู่ต่างกันจนเรียก cis-trans ไม่ได้' },
  { id: 'p7', t: 'รวม cis-trans กับ E/Z', s: 'วิเคราะห์โครงสร้างเดียวกันทีละขั้น ตั้งแต่ cis-trans ถึง E/Z' },
  { id: 'p5', t: 'คอนฟิกุเรชัน R/S', s: 'เสริม ใช้เช็กคำตอบข้อ 4 ได้แม่นที่สุด' },
]
const pick = (o, right) => mix(Object.entries(o).map(([k, t]) => ({ t, ok: k === right })))
const ch = s => '$' + s + '$', pair = p => `${ch(p[0])} กับ ${ch(p[1])}`
const pool = i => ({ k: 'mol', i }), fis = f => ({ k: 'fis', f })
const flip = p => Math.random() < .5 ? p : [p[1], p[0], ...p.slice(2)]

const P1 = by(D.p1, p => p[2]), same1 = P1.none.filter(p => p[3].startsWith('เป็นสาร')), diff1 = P1.none.filter(p => !p[3].startsWith('เป็นสาร'))
function p1() {
  const k = rnd(['skel', 'pos', 'func', 'meta', 'none', 'skel', 'pos', 'func']), p = flip(k === 'none' ? rnd(Math.random() < .4 ? same1 : diff1) : rnd(P1[k]))
  if (k !== 'none' && Math.random() < .25) {
    const others = mix(Object.keys(TYPE).filter(x => x !== k)).slice(0, 3).map(x => rnd(P1[x]))
    return { q: `คู่ใดเป็น ${TYPE[k]}`, opts: mix([{ t: pair(p), ok: true }, ...others.map(o => ({ t: pair(o), ok: false }))]), e: p[3] + others.map(o => ` · ${pair(o)}: ${o[2] === 'none' ? 'ไม่ใช่ไอโซเมอร์กัน' : TYPE[o[2]].replace(/ \(.*/, '')}`).join('') }
  }
  const o = Object.keys(TYPE).map(x => ({ t: TYPE[x], ok: x === k })) // fixed order: same list every time, as in an exam
  return { q: 'สารคู่นี้เป็นไอโซเมอร์โครงสร้างประเภทใด', pics: [{ k: 'txt', t: ch(p[0]) }, { k: 'txt', t: ch(p[1]) }], opts: o, e: p[3] }
}

const P2 = by(D.p2, x => x.k.length ? 1 : 0)
export const why2 = x => x.k.length
  ? x.g.every(Boolean) ? x.g.map((g, i) => (x.k.length > 1 ? `ตัวที่ ${i + 1} ` : '') + 'ต่อกับ ' + g.map(t => ch(t)).join(', ')).join(' · ') + ' ต่างกันครบ 4 หมู่'
    : (x.k.length > 1 ? 'ทั้ง ' + x.k.length + ' ' : '') + 'ตำแหน่งนี้ต่อกับ 4 หมู่ที่ต่างกันหมด ถ้าอยู่ในวง ให้เดินรอบวงไปสองทาง ถ้าเจอไม่เหมือนกันถือว่าต่างหมู่'
  : x.r ? 'C ที่มี $CH3$ เดินรอบวงไปทางซ้ายหรือขวาก็เจอเหมือนกัน จึงนับเป็นหมู่ซ้ำ ไม่ใช่ไครัลคาร์บอน'
    : 'C ทุกตัวมีหมู่ซ้ำกันอย่างน้อย 2 หมู่ หรือมีพันธะคู่ จึงไม่มีไครัลคาร์บอน'
function p2() {
  if (Math.random() < .2) {
    const yes = Math.random() < .5, a = rnd(P2[yes ? 1 : 0]), o = mix(P2[yes ? 0 : 1]).slice(0, 3)
    return { q: yes ? 'สารใดมีไครัลคาร์บอน' : 'สารใดไม่มีไครัลคาร์บอน', opts: mix([{ m: a.m, ok: true }, ...o.map(x => ({ m: x.m, ok: false }))]), e: why2(a), hi: [a.m, a.k] }
  }
  const x = rnd(Math.random() < .2 ? P2[0] : P2[1])
  return { q: 'แตะไครัลคาร์บอนทุกตำแหน่ง', tap: x, e: why2(x) }
}

const YES = D.p3.filter(x => x[1]), NO = D.p3.filter(x => !x[1])
export const why3 = x => x[1] ? 'C ของพันธะคู่ทั้งสองตัวมีหมู่ 2 หมู่ที่ต่างกัน จึงวางได้ 2 แบบ' : x[2] === 'ene' ? `C ของพันธะคู่ตัวหนึ่งมี ${ch(x[3])} ซ้ำกันสองหมู่ สลับที่แล้วได้รูปเดิม` : x[2] === 'yne' ? 'พันธะสามเป็นเส้นตรง ไม่มีด้านเดียวกันหรือตรงข้าม' : 'มีแต่พันธะเดี่ยวซึ่งหมุนได้ จึงไม่มี cis-trans'
// ---------- structures with all four groups: [upper left, lower left, upper right, lower right] ----------
const ene = (l, on = []) => ({ k: 'ene', l, on })
/** positions of the group both carbons share, or null */
export const shared = l => { for (const i of [0, 1]) for (const j of [2, 3]) if (l[i] === l[j]) return [i, j]; return null }
export const ctOf = l => { const s = shared(l); return s ? (s[0] === s[1] - 2 ? 'cis' : 'trans') : 'no' }
const twin = l => l[0] === l[1] ? [0, 1] : l[2] === l[3] ? [2, 3] : null
const winAt = w => [w[0], w[1] + 2]
export const EN = D.en.flatMap(([f, c]) => f.map(([i, l, w, a]) => ({ i, l, w, a, ct: c ? ctOf(l) : 'no' }))), NONE = D.no.map(([i, l, w, a]) => ({ i, l, w, a, ct: 'none' }))
const ENC = by(EN, x => x.ct)
export const whyC = x => {
  if (x.ct === 'none') { const t = twin(x.l); return `C ${t[0] ? 'ด้านขวา' : 'ด้านซ้าย'}มี ${ch(x.l[t[0]])} ซ้ำกันสองหมู่ สลับที่แล้วได้รูปเดิม` }
  if (x.ct === 'no') return 'ไม่มีหมู่ที่เหมือนกันบน C ทั้งสองข้างให้เทียบ ต้องใช้ E/Z'
  return `${ch(x.l[shared(x.l)[0]])} มีทั้งสองข้าง และอยู่${x.ct === 'cis' ? 'ด้านเดียวกัน = cis' : 'คนละด้าน = trans'}`
}
const side = (l, w, n) => { const a = l.slice(n * 2, n * 2 + 2); return `${n ? 'ขวา' : 'ซ้าย'} ${ch(a[w[n]])} > ${ch(a[1 - w[n]])}` }
export const whyW2 = x => side(x.l, x.w, 0) + ' · ' + side(x.l, x.w, 1)
export const whyE = x => `หมู่ที่ชนะอยู่${x.a === 'Z' ? 'ด้านเดียวกัน = Z' : 'คนละด้าน = E'}`
function p7() {
  const x = Math.random() < .14 ? rnd(NONE) : rnd(ENC[rnd(['cis', 'trans', 'no'])])
  return { q: 'วิเคราะห์โครงสร้างนี้', ana: x, line: Math.random() < .5, e: '' }
}
const RING = by(D.ring, x => x[1])
function p3() {
  const z = Math.random()
  if (z < .3) {
    const x = rnd(Math.random() < .5 ? YES : NO), k = x[1] ? 0 : x[2] === 'ene' ? 1 : 2
    return { q: 'สารนี้มี cis-trans isomer หรือไม่', pics: [{ k: 'txt', t: ch(x[0]) }], after: (x[4] || []).map(l => ene(l, x[1] ? shared(l) || [] : twin(l))), opts: ['มี', 'ไม่มี เพราะ C ของพันธะคู่ตัวหนึ่งมีหมู่ซ้ำกัน', 'ไม่มี เพราะไม่มีพันธะคู่ C=C'].map((t, i) => ({ t, ok: i === k })), e: why3(x) }
  }
  if (z < .5) {
    const yes = Math.random() < .6, a = rnd(yes ? YES : NO), o = mix(yes ? NO : YES).slice(0, 3)
    return { q: yes ? 'สารใดมี cis-trans isomer ได้' : 'สารใดไม่มี cis-trans isomer', opts: mix([{ t: ch(a[0]), ok: true }, ...o.map(x => ({ t: ch(x[0]), ok: false }))]), after: (a[4] || []).map(l => ene(l, a[1] ? shared(l) || [] : twin(l))), e: why3(a) }
  }
  const ring = z > .78, k = rnd(ring ? ['cis', 'trans'] : ['cis', 'cis', 'trans', 'trans', 'none'])
  if (!ring) {
    const x = rnd(k === 'none' ? NONE : ENC[k]), full = Math.random() < .5, on = k === 'none' ? twin(x.l) : shared(x.l)
    return { q: 'สารนี้เป็น cis หรือ trans', pics: [full ? ene(x.l) : pool(x.i)], after: [full ? pool(x.i) : ene(x.l, on)], mark: full ? on : 0, opts: [['cis', 'cis'], ['trans', 'trans'], ['none', 'ไม่มี cis-trans']].map(([v, t]) => ({ t, ok: v === k })), e: whyC(x) }
  }
  const x = rnd(RING[k])
  return { q: 'หมู่แทนที่บนวงนี้เป็นแบบใด', pics: [pool(x[0])], opts: [['cis', 'cis'], ['trans', 'trans']].map(([v, t]) => ({ t, ok: v === k })),
    e: k === 'cis' ? 'สองหมู่เป็นเส้นแบบเดียวกัน (ทึบทั้งคู่หรือประทั้งคู่) อยู่ด้านเดียวกันของวง = cis' : 'หมู่หนึ่งเส้นทึบ อีกหมู่เส้นประ อยู่คนละด้านของวง = trans' }
}

const F2 = by(D.fp.filter(x => x[0][1].length === 2), x => x[2]), F1 = by(D.fp.filter(x => x[0][1].length === 1), x => x[2]), W = by(D.wp, x => x[2])
const rs = a => '(' + a.join(',') + ')'
export function whyF([a, b, k, la, lb]) {
  if (a[1].length === 1) {
    const g = f => [f[0], f[1][0][1], f[2], f[1][0][0]], A = g(a), B = g(b), d = A.filter((x, i) => x !== B[i])
    return `ก เป็น ${la[0]} และ ข เป็น ${lb[0]} · ` + (d.length === 2 ? `จาก ก ไป ข สลับที่ ${ch(d[0])} กับ ${ch(d[1])} คู่เดียว การสลับ 1 ครั้งได้ภาพในกระจก` : `จาก ก ไป ข หมู่ ${d.map(ch).join(', ')} วนที่กัน เท่ากับสลับ 2 ครั้ง จึงกลับมาเป็นตัวเดิม`)
  }
  const s = a[1].map((r, i) => r[0] !== b[1][i][0]), n = s.filter(Boolean).length, w = `ก เป็น ${rs(la)} และ ข เป็น ${rs(lb)} · `
  return w + (k === 'same' ? 'สลับซ้ายขวาครบทุก C ก็จริง แต่หมู่บนกับล่างเหมือนกัน โมเลกุลเป็นมีโซ หมุนกระดาษ 180° แล้วทับกันพอดี' : k === 'enan' ? 'ซ้ายขวาสลับครบทุก C จึงเป็นภาพในกระจกที่ซ้อนทับกันไม่ได้' : `สลับซ้ายขวาแค่ C ${s[0] ? 'ตัวบน' : 'ตัวล่าง'} อีกตัวเหมือนเดิม จึงไม่ใช่ภาพในกระจก`)
}
export function whyW([, , k, la, lb, f]) {
  if (f === 2) return 'cis กับ trans เป็นสเตอริโอไอโซเมอร์ที่ไม่ใช่ภาพในกระจกของกัน จึงเป็น Diastereomer'
  return `ก เป็น ${rs(la)} และ ข เป็น ${rs(lb)} · ` + (k === 'same' ? 'โมเลกุลสมมาตรเป็นมีโซ (R,S) กับ (S,R) คือสารตัวเดียวกัน' : k === 'enan' ? 'R กับ S กลับกันครบทุกตำแหน่ง จึงเป็นภาพในกระจก' : 'กลับแค่บางตำแหน่ง จึงไม่ใช่ภาพในกระจก')
}
function p4() {
  const z = Math.random(), q = 'สาร ก กับ ข สัมพันธ์กันแบบใด', o = k => Object.entries(REL).map(([v, t]) => ({ t, ok: v === k }))
  if (z < .1) {
    const want = Math.random() < .5, x = rnd(D.fp.filter(x => x[0][1].length === 2 && !!x[5] === want)), sym = x[0][0] === x[0][2]
    return { q: 'สารนี้เป็นสารมีโซหรือไม่', pics: [fis(x[0])], opts: [{ t: 'เป็นมีโซ', ok: want }, { t: 'ไม่เป็นมีโซ', ok: !want }], e: `C ทั้งสองเป็น ${rs(x[3])} ` + (want ? 'ครึ่งบนกับครึ่งล่างสะท้อนกันพอดี มีระนาบสมมาตรภายใน' : sym && x[0][1][0].join() === x[0][1][1].join() ? '' : 'ครึ่งบนกับครึ่งล่างไม่สะท้อนกัน จึงไม่มีระนาบสมมาตรภายใน') }
  }
  if (z < .55) { const k = rnd(['enan', 'enan', 'dia', 'dia', 'same']), x = rnd(F2[k]); return { q, pics: [fis(x[0]), fis(x[1])], ab: 1, opts: o(k), e: whyF(x) } }
  if (z < .72) { const k = rnd(['enan', 'same']), x = rnd(F1[k]); return { q, pics: [fis(x[0]), fis(x[1])], ab: 1, opts: o(k), e: whyF(x) } }
  const k = rnd(['enan', 'enan', 'enan', 'dia', 'dia', 'dia', 'same']), x = rnd(W[k])
  return { q, pics: [pool(x[0]), pool(x[1])], ab: 1, opts: o(k), e: whyW(x) }
}

// H is drawn on a wedge or a dash in all of these
const hBond = i => D.pool[i].b.find(b => b[2] === 1 && b[3] && D.pool[i].a[b[1]][0] === 'H')?.[3]
const RW = D.rw.filter(x => hBond(x[0]))
const FF = D.fp.filter(x => x[0][1].length === 2)
export const RANK = ['Br', 'Cl', 'F', 'OH', 'NH2', 'COOH', 'CHO', 'CH2OH', 'C3H7', 'C2H5', 'CH3', 'H']
function p5() {
  const z = Math.random()
  if (z < .5) {
    const [f, a] = rnd(D.rs), g = [f[0], f[1][0][1], f[2], f[1][0][0]], o = RANK.filter(x => g.includes(x)), low = g.indexOf(o[3]), side = low % 2
    return { q: 'คาร์บอนนี้เป็น R หรือ S', pics: [fis(f)], opts: ['R', 'S'].map(t => ({ t, ok: t === a })), e: `ลำดับ ${o.map(ch).join(' > ')} · ${ch(o[3])} อยู่${side ? 'แนวนอน (หันเข้าหาเรา) อ่านได้แล้วต้องกลับคำตอบ' : 'แนวตั้ง (หันหนีเรา) อ่านทิศได้เลย'} วน 1→2→3 เห็นเป็น${(a === 'R') !== !!side ? 'ตามเข็ม' : 'ทวนเข็ม'} จึงเป็น ${a}` }
  }
  if (z < .7) { const x = rnd(RW), up = hBond(x[0]) === 1, seen = (x[1] === 'R') !== up ? 'ตามเข็ม' : 'ทวนเข็ม'; return { q: 'ไครัลคาร์บอนในรูปนี้เป็น R หรือ S', pics: [pool(x[0])], opts: ['R', 'S'].map(t => ({ t, ok: t === x[1] })), e: `H (อันดับ 4) เป็นเส้น${up ? 'ทึบ หันเข้าหาเรา' : 'ประ หันหนีเรา'} วน 1→2→3 เห็นเป็น${seen} ${up ? 'ต้องกลับคำตอบ' : 'ใช้ได้เลย'} จึงเป็น ${x[1]}` } }
  const x = rnd(FF), a = x[3]
  return { q: 'C ตัวบนและตัวล่างเป็นอะไร (เรียง บน, ล่าง)', pics: [fis(x[0])], opts: ['R,R', 'R,S', 'S,R', 'S,S'].map(t => ({ t: '(' + t + ')', ok: t === a.join() })), e: `C ตัวบนเป็น ${a[0]} ตัวล่างเป็น ${a[1]} · H อยู่แนวนอนทั้งคู่ อ่านทิศแล้วต้องกลับคำตอบทุกครั้ง และอย่าลืมว่า C อีกตัวหนึ่งก็นับเป็นหมู่หนึ่ง` }
}

// first atom and the atoms on it, for explaining why one group outranks another
const Z = { I: 53, Br: 35, Cl: 17, F: 9, O: 8, N: 7, C: 6 }
const SET = { OCH3: ['O', 'C'], OH: ['O', 'H'], NH2: ['N', 'H,H'], CH2Br: ['C', 'Br,H,H'], CH2Cl: ['C', 'Cl,H,H'], COOH: ['C', 'O,O,O'], COCH3: ['C', 'O,O,C'], CHO: ['C', 'O,O,H'], CH2OH: ['C', 'O,H,H'], CN: ['C', 'N,N,N'], 'C(CH3)3': ['C', 'C,C,C'], 'CH=CH2': ['C', 'C,C,H'], 'CH(CH3)2': ['C', 'C,C,H'], C2H5: ['C', 'C,H,H'], CH3: ['C', 'H,H,H'] }
export const whyP = ([a, b]) => {
  const A = SET[a] || [a], B = SET[b] || [b]
  if (A[0] !== B[0]) return `อะตอมที่ติดกับ C ของพันธะคู่คือ ${A[0]} (เลขอะตอม ${Z[A[0]]}) กับ ${B[0]} (${Z[B[0]]}) เลขอะตอมมากกว่าชนะ`
  return `ตัวแรกเป็น ${A[0]} เหมือนกัน ดูอะตอมที่ต่อถัดไป (${A[1]}) กับ (${B[1]}) ` + (A[1] === B[1] ? 'ยังเสมอ จึงดูต่ออีกชั้น' : 'เทียบทีละตัวจากมากไปน้อย') + ` ${ch(a)} ชนะ` + (/=/.test(a) || /^CO|^CHO|^CN/.test(a) ? ' (พันธะคู่หรือพันธะสามนับอะตอมปลายทางซ้ำ)' : '')
}
function p6() {
  if (Math.random() < .3) { const x = rnd(D.pri); return { q: 'หมู่ใดมีลำดับความสำคัญสูงกว่า', opts: mix(x.map((t, i) => ({ t: ch('–' + t), ok: !i }))), e: whyP(x) } }
  const [i, a, hi, [l, r], lay, w] = rnd(D.ez), full = Math.random() < .5
  return { q: 'สารนี้เป็น E หรือ Z', pics: [full ? ene(lay) : pool(i)], show: hi, mark: full ? winAt(w) : 0, after: [full ? { ...pool(i), hi } : ene(lay, winAt(w))], opts: ['E', 'Z'].map(t => ({ t, ok: t === a })), e: `C ตัวหนึ่ง ${ch(l[0])} > ${ch(l[1])} อีกตัว ${ch(r[0])} > ${ch(r[1])} หมู่ที่ชนะ (แถบเหลืองในรูป) อยู่${a === 'Z' ? 'ด้านเดียวกัน = Z' : 'คนละด้าน = E'}` }
}
const MAKE = { p1, p2, p3, p4, p5, p6, p7 }
const key = q => JSON.stringify([q.q, q.pics, q.tap?.m, q.ana?.i, q.pics || q.tap || q.ana ? 0 : q.opts.filter(o => o.ok)])
export const makeIso = p => MAKE[p]()
/** next(): never repeats one of the last 25 questions */
export function stream(p) { const last = []; return () => { let q, n = 0; do q = MAKE[p](); while (last.includes(key(q)) && ++n < 60); last.push(key(q)); if (last.length > 25) last.shift(); return { ...q, p } } }
/** mock exam: five questions from each of the four exam topics */
export const mock = () => ['p1', 'p2', 'p3', 'p4'].flatMap(p => { const n = stream(p); return Array.from({ length: 5 }, n) })
