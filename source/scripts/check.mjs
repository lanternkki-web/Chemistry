// Consistency checks for the lesson data. Run with `npm run check`.
import { build } from 'vite'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
writeFileSync('scripts/.entry.js', `export * from '../src/topics.js'; export * from '../src/questions.js'; export { MOL, D3, nameOf } from '../src/mol.jsx'; export { FIG } from '../src/figs.jsx'; export { default as MIX } from '../src/content/mix.js'`)
await build({ configFile: false, oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } }, logLevel: 'error', build: { lib: { entry: 'scripts/.entry.js', formats: ['es'], fileName: 'check' }, outDir: 'node_modules/.check', emptyOutDir: true, minify: false } })
const M = await import(pathToFileURL('node_modules/.check/check.js'))
const { TOPICS, T, MOL, D3, FIG, MIX, ISO, GEN, XG, makeOne, makeDrill, makeQuiz, makeAlevel, bossQuiz, makeBuild, nameOf } = M
let bad = 0; const err = (...a) => { bad++; console.log('✗', ...a) }
const mol = (t, w) => { if (typeof t === 'string' && t.startsWith('m:') && !MOL[t.slice(2)]) err('unknown molecule', t, w) }
const markup = (t, w) => { if (typeof t === 'string') { if ((t.match(/\$/g) || []).length % 2) err('odd $', w, t); if ((t.match(/\*\*/g) || []).length % 2) err('odd **', w, t); if (t.split('**').some((x, i) => i % 2 && x.includes('$'))) err('bold around chemistry', w, t); if (/[_^]\{[^}]*$/.test(t)) err('open brace', w, t) } }
const q1 = (q, w) => { const [s, c, e, o = {}] = q; [s, e, ...c, ...(o.st || [])].forEach(t => { mol(t, w); markup(t, w) }); if (new Set(c).size !== c.length) err('duplicate choice', w, s); if (c.length < 3) err('few choices', w, s); if (!e) err('no explanation', w, s); (o.m || []).forEach(m => MOL[m] || err('mol', m, w)); if (o.f && !FIG[o.f]) err('fig', o.f, w)
  const ms = c.filter(x => x.startsWith('m:')).map(x => MOL[x.slice(2)]); if (ms.length && ms.length !== c.length) err('mixed choices', w, s) }
for (const t of TOPICS) {
  t.quiz.forEach(q => { q1(q, t.id); if (q[1].length !== 4) err('want 4 choices', t.id, q[0]) }); t.al.forEach(q => { q1(q, t.id + ' al'); if (q[1].length !== 5) err('want 5 choices', t.id, q[0]) })
  const L = t.match.map(x => x[0]), R = t.match.map(x => x[1]); if (new Set(L).size < L.length || new Set(R).size < R.length) err('match not one-to-one', t.id); if (L.length < 6) err('match short', t.id); t.match.flat().forEach(x => { mol(x, t.id); markup(x, t.id) })
  t.sort.items.forEach(([x, k]) => { mol(x, t.id); markup(x, t.id); if (!t.sort.bins[k]) err('bin', t.id, x) }); if (new Set(t.sort.items.map(x => x[0])).size !== t.sort.items.length) err('dup sort', t.id)
  const walk = b => { if (typeof b === 'string') return markup(b, t.id); const [k, ...a] = b; if (k === 'm') a[0].forEach(m => MOL[m] || err('mol', m, t.id)); if (k === 'm3' && !D3[a[0]]) err('3d', a[0]); if (k === 'f' && !FIG[a[0]]) err('fig', a[0]); if (k === 't') { a[1].forEach(r => { if (r.length !== a[0].length) err('table width', t.id, r[0]); r.forEach(c => markup(c, t.id)) }) } else a.flat().forEach(c => markup(c, t.id)); if (!['ul', 'ol', 't', 'eq', 'tip', 'warn', 'm', 'm3', 'f', 'ex'].includes(k)) err('block', k) }
  t.detail.forEach(d => d.b.forEach(walk)); t.sum.table[1].forEach(r => { if (r.length !== t.sum.table[0].length) err('sum table', t.id, r[0]) }); [...t.sum.points, ...t.sum.traps, t.sum.memo, ...t.sum.table.flat(2)].forEach(x => markup(x, t.id))
}
MIX.forEach(([tp, ...q]) => { T[tp] || err('topic', tp); q1(q, 'mix'); if (q[1].length !== 5) err('want 5', q[0]) })
// mixed bank must not repeat topic questions
const norm = s => s.replace(/[\s*$]/g, ''), seen = new Set(TOPICS.flatMap(t => [...t.quiz, ...t.al].map(q => norm(q[0] + (q[3]?.st || '') + (q[3]?.m || '')))))
MIX.forEach(q => seen.has(norm(q[1] + (q[4]?.st || '') + (q[4]?.m || ''))) && err('repeats a topic question', q[1]))
{ const k = TOPICS.flatMap(t => [...t.quiz, ...t.al].map(q => norm(q[0] + (q[3]?.st || '') + (q[3]?.m || '') + (/^(สารใด|โครงสร้างใด|โมเลกุลใด|ข้อใด)/.test(q[0]) ? q[1][0] : '')))), s2 = new Set(); k.forEach(x => { if (s2.has(x)) err('duplicate question', x); s2.add(x) }) }
if (new Set(MIX.map(q => norm(q[1] + (q[4]?.st || '') + (q[4]?.m || '')))).size !== MIX.length) err('mix has duplicates')
// facts that can be computed
const C = id => +(MOL[id].f.match(/^C(\d*)/)[1] || 1)
T.o2.sort.items.forEach(([x, k]) => C(x.slice(2)) !== k + 4 && err('carbon count', x))
T.o6.match.forEach(([a, b]) => MOL[a.slice(2)].f !== MOL[b.slice(2)].f && err('not isomers', a, b))
for (const k in ISO) ISO[k].forEach(([a, b]) => { const same = MOL[a]?.f === MOL[b]?.f; if (same !== (k !== 'ไม่ใช่ไอโซเมอร์กัน')) err('iso', k, a, b) })
// every generator, many times
for (const g in GEN) for (const set of ({ name: ['alk', 'ene', 'yne', 'aro', 'O', 'N'], struct: ['alk', 'ene', 'O', 'N'] }[g] || [0])) for (let i = 0; i < 400; i++) { const q = GEN[g](set); if (new Set(q.c).size !== q.c.length || q.c.length < 3) err('gen', g, set, q.c) }
// computed questions: valid, and enough different ones in every topic
const variety = {}
for (const t of TOPICS) { const K = new Set(); for (let i = 0; i < 6000; i++) { const q = makeOne(t.id); if (new Set(q.c).size !== q.c.length || q.c.length < 3 || q.c.length > 5 || q.c.some(x => /NaN(?!O)|undefined|Infinity/.test(x)) || /NaN(?!O)|undefined|Infinity/.test(q.q + q.e)) err('computed', t.id, q.q, q.c, q.e); [q.q, q.e, ...q.c].forEach(x => { mol(x, t.id); markup(x, t.id) }); K.add(q.key) } variety[t.id] = K.size; if (t.quiz.length + K.size < 100) err('too little variety', t.id, K.size); const d = makeDrill(t.id), D = []; for (let i = 0; i < 200; i++) D.push(d().key); if (new Set(D.slice(0, 40)).size < 40) err('drill repeats early', t.id) }
console.log('hand-written / computed per topic:', TOPICS.map(t => `${t.id} ${t.quiz.length + t.al.length}/${variety[t.id]}`).join('  '))
for (let i = 0; i < 60; i++) { for (const t of TOPICS) { const z = makeQuiz(t.id); if (z.length !== 10 || new Set(z.map(q => q.key)).size !== 10) err('quiz size', t.id, z.length); makeAlevel(t.id) } for (const k of ['bo', 'bg', 'ba']) { const z = bossQuiz(k); if (z.length !== 20 || new Set(z.map(q => q.key)).size !== 20) err('boss', k, z.length) } }
for (const t of TOPICS.filter(t => t.build)) for (let i = 0; i < 100; i++) makeBuild(t.build).forEach(b => { if (new Set(b.tiles).size < new Set(b.ans).size || b.tiles.length <= b.ans.length - 1) err('build', b) })
console.log(`topics ${TOPICS.length}, molecules ${Object.keys(MOL).length}, quiz ${TOPICS.reduce((a, t) => a + t.quiz.length, 0)}, A-Level ${TOPICS.reduce((a, t) => a + t.al.length, 0)}, mixed ${MIX.length}, problems ${bad}`)
process.exit(bad ? 1 : 0)
