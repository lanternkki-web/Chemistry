import { useEffect, useRef, useState } from 'preact/hooks'
import Fmt from './fmt.jsx'
import { Mol2D } from './mol.jsx'
import { D, PARTS, stream, mock, EN, NONE, whyC, whyW2, whyE } from './iso.js'
import { useStore, set, get } from './store.js'

// ---------- Fischer projection ----------
const LEFT = { OH: 'HO', CH3: 'H3C', NH2: 'H2N', COOH: 'HOOC', CHO: 'OHC', CH2OH: 'HOH2C', C2H5: 'C2H5', C3H7: 'C3H7', 'CH(CH3)2': '(CH3)2CH', 'C(CH3)3': '(CH3)3C', 'CH=CH2': 'CH2=CH', CH2CH2CH3: 'CH3CH2CH2', CH2Cl: 'ClCH2', CH2Br: 'BrCH2', COCH3: 'CH3CO', OCH3: 'CH3O', CN: 'NC' }
const Lab = ({ t, x, y, a = 'middle' }) => <text x={x} y={y} text-anchor={a}>{t.split(/(\d+)/).map((s, i) => i % 2 ? <tspan key={i} font-size="11" dy="4">{s}</tspan> : s && <tspan key={i} dy={i ? -4 : 0}>{s}</tspan>)}</text>
export function Fischer({ f, w = 190 }) {
  const [t, r, b] = f, s = 52, h = 78 + r.length * s, c = w / 2, y0 = 30
  return <svg class="mol fis" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`ฟิชเชอร์โพรเจกชัน บน ${t} ${r.map(q => `ซ้าย ${q[0]} ขวา ${q[1]}`).join(' ')} ล่าง ${b}`}>
    <g stroke="currentColor" stroke-width="1.9"><line x1={c} x2={c} y1={y0} y2={h - 28} />{r.map((q, i) => <line key={i} x1={c - 34} x2={c + 34} y1={y0 + 34 + i * s} y2={y0 + 34 + i * s} />)}</g>
    <Lab t={t} x={c} y={22} /><Lab t={b} x={c} y={h - 11} />
    {r.map((q, i) => <g key={i}><Lab t={LEFT[q[0]] || q[0]} x={c - 40} y={y0 + 39 + i * s} a="end" /><Lab t={q[1]} x={c + 40} y={y0 + 39 + i * s} a="start" /></g>)}
  </svg>
}
/** C=C with its four groups written out. on: marked positions, pick: makes the groups tappable */
export function Ene({ l, on = [], pick, off, good, line = true }) {
  const P = [[104, 34], [104, 136], [216, 34], [216, 136]]
  return <svg class="mol ene" viewBox="0 0 320 170" role="img" aria-label={`โครงสร้าง C=C ซ้ายบน ${l[0]} ซ้ายล่าง ${l[1]} ขวาบน ${l[2]} ขวาล่าง ${l[3]}`}>
    {line && <><line x1="14" x2="116" y1="85" y2="85" class="axis" /><line x1="204" x2="306" y1="85" y2="85" class="axis" /></>}
    {P.map(([x, y], i) => { const L = i < 2, w0 = (l[i].replace(/\d/g, '').length * 11.5 + (l[i].match(/\d/g) || []).length * 7.5) + 16, w = Math.max(42, w0), d = (w - w0) / 2, c = good ? (good.includes(i) ? ' ok' : on.includes(i) ? ' no' : '') : on.includes(i) ? ' on' : ''
      return <g key={i} class={'grp' + c + (pick && !off ? ' can' : '')} {...(pick ? { role: 'button', tabIndex: off ? -1 : 0, 'aria-pressed': on.includes(i), 'aria-label': `${L ? 'ซ้าย' : 'ขวา'}${i % 2 ? 'ล่าง' : 'บน'} ${l[i]}`, onClick: () => off || pick(i), onKeyDown: e => { if (!off && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(i) } } } : {})}>
        <rect x={L ? x + 8 - w + d : x - 8 - d} y={y - 20} width={w} height="40" rx="8" /><Lab t={(L ? LEFT[l[i]] : 0) || l[i]} x={x} y={y + 6} a={L ? 'end' : 'start'} /></g> })}
    <g stroke="currentColor" stroke-width="2"><line x1="139" x2="181" y1="81" y2="81" /><line x1="139" x2="181" y1="89" y2="89" /><line x1="106" y1="55" x2="122" y2="74" /><line x1="106" y1="115" x2="122" y2="96" /><line x1="214" y1="55" x2="198" y2="74" /><line x1="214" y1="115" x2="198" y2="96" /></g>
    <Lab t="C" x={130} y={91} /><Lab t="C" x={190} y={91} />
  </svg>
}
const Pic = ({ p, hi, two, mark }) => p.k === 'txt' ? <div class="ctxt"><Fmt t={p.t} /></div> : p.k === 'fis' ? <Fischer f={p.f} /> : p.k === 'ene' ? <Ene l={p.l} on={mark || p.on} /> : <Mol2D m={D.pool[p.i]} hi={hi || p.hi} w={two ? 200 : 260} h={two ? 160 : 170} max={38} />

const After = ({ a }) => a?.length > 0 && <div class={'qpic iq after n' + a.length + (a[0].k === 'ene' ? ' st1' : '')}>{a.map((p, i) => <figure key={i}><Pic p={p} two={a.length > 1} /></figure>)}</div>
// ---------- one structure, analysed step by step ----------
const CT = { cis: 'cis', trans: 'trans', no: 'เรียก cis-trans ไม่ได้ ใช้ E/Z อย่างเดียว', none: 'ไม่มีไอโซเมอร์เรขาคณิต (มีหมู่ซ้ำ)' }
const Said = ({ ok, t }) => <p class={'said ' + (ok ? 'ok' : 'no')} role="status"><b>{ok ? '✓' : '✕'}</b> <Fmt t={t} /></p>
function Ana({ x, line, onEnd }) {
  const [a, setA] = useState(null), [on, setOn] = useState([]), [w, setW] = useState(null), [z, setZ] = useState(null)
  const good = x.a ? [x.w[0], x.w[1] + 2] : [], sames = on.length === 2
  const one = k => { setA(k); if (x.ct === 'none') onEnd(k === 'none') }
  const two = () => setW(good.every(i => on.includes(i)))
  const three = k => { setZ(k); onEnd(a === x.ct && w && k === x.a) }
  const pick = i => setOn([...on.filter(j => (j < 2) !== (i < 2)), i])
  const Opt = ({ k, t, v, right, f }) => <button disabled={v !== null} class={v === null ? '' : k === right ? 'ok' : k === v ? 'no' : 'dim'} onClick={() => f(k)}>{t}{v !== null && (k === right || k === v) && <span class="mark">{k === right ? '✓' : '✕'}</span>}</button>
  return <>
    <div class="qpic iq">{line && <figure><Mol2D m={D.pool[x.i]} w={260} h={150} max={38} /></figure>}{(!line || a !== null) && <figure><Ene l={x.l} on={w === null ? on : good} good={w === null ? null : good} pick={a !== null && x.a && w === null ? pick : null} />{line && <figcaption class="sm">รูปเดียวกัน เขียนให้เห็นครบ 4 หมู่</figcaption>}</figure>}</div>
    <h2 class="stp">1. ถ้าเรียกแบบ cis-trans เป็นแบบใด</h2>
    <div class="opts">{Object.entries(CT).map(([k, t]) => <Opt key={k} k={k} t={t} v={a} right={x.ct} f={one} />)}</div>
    {a !== null && <Said ok={a === x.ct} t={whyC(x)} />}
    {a !== null && x.a && <><h2 class="stp">2. แตะหมู่ที่ชนะในรูป ข้างละ 1 หมู่</h2>
      {w === null ? <button class="btn" disabled={!sames} onClick={two}>ตรวจ</button> : <Said ok={w} t={whyW2(x)} />}</>}
    {w !== null && <><h2 class="stp">3. เป็น E หรือ Z</h2><div class="opts">{['E', 'Z'].map(k => <Opt key={k} k={k} t={k} v={z} right={x.a} f={three} />)}</div></>}
  </>
}
const sumA = x => x.ct === 'none' ? 'ไม่มีไอโซเมอร์เรขาคณิต' : x.ct === 'no' ? `เรียก cis-trans ไม่ได้ เป็น ${x.a}` : `${x.ct} และ ${x.a}`

// ---------- one question ----------
function Ask({ q, onAnswer, foot }) {
  const [sel, setSel] = useState(null), [on, setOn] = useState([]), btn = useRef(null)
  const done = sel !== null
  useEffect(() => { if (done) btn.current?.focus({ preventScroll: true }) }, [done])
  const end = (k, ok, a) => { if (done) return; setSel(k); onAnswer(ok, a) }
  const good = q.tap || q.ana ? sel === true : done && q.opts[sel].ok
  const check = list => { const k = q.tap.k, ok = list.length === k.length && list.every(i => k.includes(i)); setOn(list); end(ok, ok, list) }
  const cls = i => done ? (q.tap.k.includes(i) ? 'ok' : on.includes(i) ? 'no' : '') : on.includes(i) ? 'on' : ''
  const pics = !q.tap && !q.ana && q.opts[0].m !== undefined
  return <>
    <h1 class="q"><Fmt t={q.q} /></h1>
    {q.pics && <div class={'qpic iq n' + q.pics.length + (q.pics[0].k === 'txt' ? ' tx' : '')}>{q.pics.map((p, i) => <figure key={i}><Pic p={p} mark={done && q.mark} hi={done ? q.show : undefined} two={q.pics.length > 1} />{q.ab && <figcaption>{'กข'[i]}</figcaption>}</figure>)}</div>}
    {q.ana && <Ana x={q.ana} line={q.line} onEnd={ok => end(ok, ok)} />}
    {q.tap && <>
      <div class="qpic iq tapbox"><Mol2D m={D.pool[q.tap.m]} w={340} h={240} max={44} tap={{ on, cls, off: done, pick: i => setOn(on.includes(i) ? on.filter(x => x !== i) : [...on, i]) }} label="สูตรเส้นพันธะ แตะคาร์บอนเพื่อเลือก" /></div>
      {!done && <div class="row"><button class="btn line" disabled={on.length > 0} onClick={() => check([])}>ไม่มีไครัลคาร์บอน</button><button class="btn" disabled={!on.length} onClick={() => check(on)}>ตรวจ {on.length > 0 ? on.length + ' ตำแหน่ง' : ''}</button></div>}
    </>}
    {!q.tap && !q.ana && <div class={'opts' + (pics ? ' pics' : '')}>{q.opts.map((o, k) => <button key={k} disabled={done} class={!done ? '' : o.ok ? 'ok' : k === sel ? 'no' : 'dim'} onClick={() => end(k, o.ok, k)}>{pics ? <Mol2D m={D.pool[o.m]} hi={done && o.ok ? q.hi?.[1] : []} w={170} h={120} label={'ตัวเลือก ' + (k + 1)} /> : <Fmt t={o.t} />}{done && (o.ok || k === sel) && <span class="mark">{o.ok ? '✓' : '✕'}</span>}</button>)}</div>}
    {done && <div class={'fb ' + (good ? 'ok' : 'no')} role="status"><b>{good ? 'ถูกต้อง' : foot.bad}</b>{q.ana ? <p><b>สรุป</b> {sumA(q.ana)}{q.ana.a && <> · {whyE(q.ana)}</>}{(q.ana.ct === 'cis' && q.ana.a === 'E') || (q.ana.ct === 'trans' && q.ana.a === 'Z') ? ' ข้อนี้เป็นกับดัก เพราะหมู่ที่เหมือนกันไม่ใช่หมู่ที่ชนะทั้งสองข้าง' : ''}</p> : <p><Fmt t={q.e} /></p>}<After a={q.after} /><button ref={btn} class="btn" onClick={foot.go}>{foot.t}</button></div>}
  </>
}
const Review = ({ list }) => list.length > 0 && <section class="rev"><h2>ข้อที่ควรทวน</h2>{list.map((q, i) => <details key={i}><summary><Fmt t={q.q} />{q.pics?.[0].k === 'txt' && <> <Fmt t={q.pics.map(p => p.t).join(' กับ ')} /></>}</summary>
  {q.pics && q.pics[0].k !== 'txt' && <div class={'qpic iq n' + q.pics.length}>{q.pics.map((p, j) => <figure key={j}><Pic p={p} mark={q.mark} hi={q.show} two={q.pics.length > 1} />{q.ab && <figcaption>{'กข'[j]}</figcaption>}</figure>)}</div>}
  {q.tap && <div class="qpic iq"><Mol2D m={D.pool[q.tap.m]} hi={q.tap.k} w={300} h={200} max={40} /></div>}
  {q.ana && <div class="qpic iq"><Ene l={q.ana.l} on={q.ana.a ? [q.ana.w[0], q.ana.w[1] + 2] : []} /></div>}
  {!q.tap && !q.ana && q.opts[0].m !== undefined && <div class="qpic iq"><Mol2D m={D.pool[q.hi[0]]} hi={q.hi[1]} w={260} h={160} /></div>}
  <div class="ans"><b>{q.ana ? sumA(q.ana) : q.tap ? (q.tap.k.length ? `ไครัล ${q.tap.k.length} ตำแหน่ง` : 'ไม่มีไครัลคาร์บอน') : q.opts[0].t !== undefined && <Fmt t={q.opts.find(o => o.ok).t} />}</b></div><p><Fmt t={q.ana ? whyC(q.ana) + (q.ana.a ? ' · ' + whyW2(q.ana) + ' · ' + whyE(q.ana) : '') : q.e} /></p></details>)}</section>

const mark = (p, ok) => { const s = get().iso || {}, d = s[p] || { n: 0, ok: 0 }; set({ iso: { ...s, [p]: { n: d.n + 1, ok: d.ok + ok } } }) }
const BACK = '#/exam/iso/play'
const Shell = ({ t, k, children }) => <main class="page game org"><div class="gh"><a href={BACK} class="x" aria-label="ออกจากการฝึก">✕</a><b>{t}</b><span>{k}</span></div>{children}</main>

/** unlimited practice of one part: no timer, missed questions come back */
function Practice({ p }) {
  const next = useRef(null); next.current ||= stream(p)
  const again = useRef([]), wrong = useRef([])
  const [q, setQ] = useState(() => next.current()), [n, setN] = useState(0), [ok, setOk] = useState(0), [k, setK] = useState(0), [redo, setRedo] = useState(false), [end, setEnd] = useState(false), [ans, setAns] = useState(false)
  const P = PARTS.find(x => x.id === p)
  const got = good => { setAns(true); setN(n + 1); if (good) setOk(ok + 1); else { again.current.push({ q, at: n + 5 }); if (!redo) wrong.current.push(q) } mark(p, good ? 1 : 0) }
  const fwd = () => { const i = again.current.findIndex(x => x.at <= n), b = i >= 0 ? again.current.splice(i, 1)[0].q : null; setRedo(!!b); setQ(b || next.current()); setAns(false); setK(k + 1); scrollTo(0, 0) }
  if (end) return <Shell t={P.t}><div class="res"><h1>{ok} <small>จาก {n} ข้อ</small></h1><p class="lead">{n ? `ถูก ${Math.round(ok / n * 100)}%` : 'ยังไม่ได้ตอบ'}</p><div class="row"><button class="btn" onClick={() => { setEnd(false); if (ans) fwd() }}>ฝึกต่อ</button><a class="btn line" href={BACK}>กลับ</a></div><Review list={wrong.current} /></div></Shell>
  return <Shell t={P.t} k="ฝึกยาว"><div class="quiz"><div class="qmeta"><span>ข้อที่ {n + !ans}</span>{redo && <span class="tag">ข้อที่เคยผิด</span>}<span class="st">ถูก {ok}</span><button class="stop" onClick={() => setEnd(true)}>พอแค่นี้</button></div>
    <Ask key={k} q={q} onAnswer={got} foot={{ t: 'ข้อต่อไป', go: fwd, bad: 'ยังไม่ถูก เดี๋ยวข้อนี้จะกลับมาอีก' }} /></div></Shell>
}
function Mock() {
  const [qs, setQs] = useState(mock), [i, setI] = useState(0), [log, setLog] = useState([]), [end, setEnd] = useState(false)
  const restart = () => { setQs(mock()); setI(0); setLog([]); setEnd(false); scrollTo(0, 0) }
  const got = ok => { setLog([...log, ok]); mark(qs[i].p, ok ? 1 : 0) }
  const fwd = () => { if (i + 1 < qs.length) setI(i + 1); else { const r = log.filter(Boolean).length, s = get().iso || {}; set({ iso: { ...s, best: Math.max(s.best || 0, r) } }); setEnd(true) } scrollTo(0, 0) }
  if (end) { const r = log.filter(Boolean).length; return <Shell t="ข้อสอบจำลอง"><div class="res"><h1>{r} <small>จาก {qs.length} ข้อ</small></h1>
    <div class="isum">{PARTS.slice(0, 4).map((p, j) => { const v = log.slice(j * 5, j * 5 + 5).filter(Boolean).length; return <a key={p.id} href={'#/exam/iso/' + p.id}><b>{j + 1}. {p.t}</b><span class={v < 4 ? 'lo' : ''}>{v}/5 {v < 4 ? 'ไปฝึกเพิ่ม' : 'ผ่าน'}</span></a> })}</div>
    <div class="row"><button class="btn" onClick={restart}>ทำชุดใหม่</button><a class="btn line" href={BACK}>กลับ</a></div><Review list={qs.filter((_, j) => !log[j])} /></div></Shell> }
  return <Shell t="ข้อสอบจำลอง" k="20 ข้อ"><div class="quiz"><div class="qmeta"><span>ข้อ {i + 1} จาก {qs.length}</span><span class="tag">{PARTS.find(p => p.id === qs[i].p).t}</span></div>
    <Ask key={qs[i].p + i + JSON.stringify(qs[i].q)} q={qs[i]} onAnswer={got} foot={{ t: i + 1 < qs.length ? 'ข้อต่อไป' : 'ดูผลสอบ', go: fwd, bad: 'ยังไม่ถูก' }} /></div></Shell>
}

// ---------- study guide ----------
const Ul = ({ a, o }) => { const L = o ? 'ol' : 'ul'; return <L>{a.map((x, i) => <li key={i}><Fmt t={x} /></li>)}</L> }
const Tb = ({ h, r }) => <div class="tw" tabIndex={0}><table><thead><tr>{h.map((x, i) => <th key={i}><Fmt t={x} /></th>)}</tr></thead><tbody>{r.map((q, i) => <tr key={i}>{q.map((x, j) => <td key={j}><Fmt t={x} /></td>)}</tr>)}</tbody></table></div>
const Warn = ({ t }) => <p class="note warn"><b>ระวัง</b> <Fmt t={t} /></p>
const Tip = ({ t }) => <p class="note tip"><b>จำง่าย</b> <Fmt t={t} /></p>
const Go = ({ n, t = 'ฝึกข้อนี้' }) => <p><a class="btn" href={'#/exam/iso/p' + n}>{t}</a></p>
const Pair = ({ a, cap }) => <figure class="mols"><div class="mrow n2 iq">{a.map((f, i) => <figure key={i}><Fischer f={f} /></figure>)}</div><figcaption><Fmt t={cap} /></figcaption></figure>
const alk = (k, i) => D.pool[D.alk.filter(x => x[1] === k)[i][0]], ring = (k, i) => D.pool[D.ring.filter(x => x[1] === k)[i][0]]
const Mols = ({ a, cap }) => <figure class="mols"><div class={'mrow n' + a.length}>{a.map((x, i) => <Mol2D key={i} m={x[0]} hi={x[1]} w={170} h={120} />)}</div><figcaption><Fmt t={cap} /></figcaption></figure>
const Case = ({ t, f }) => { const x = [...EN, ...NONE].find(f); return <figure class="mols case"><b>{t}</b><Ene l={x.l} on={x.a ? [x.w[0], x.w[1] + 2] : []} /><figcaption><Fmt t={whyC(x) + (x.a ? ' · ' + whyE(x) : '')} /></figcaption></figure> }
const B2 = (a, b) => ['CH3', [a ? ['H', 'Br'] : ['Br', 'H'], b ? ['H', 'OH'] : ['OH', 'H']], 'CH3']
const two = x => D.p2.filter(x)
function Guide() {
  const one = two(x => x.k.length === 1 && x.g[0])[0], r2 = two(x => x.k.length === 2 && !x.g[0])[0], r0 = two(x => x.r)[0]
  return <article class="read">
    <section><h2>1. ประเภทของไอโซเมอร์โครงสร้าง</h2>
      <Ul o a={['นับ C, H, O ของทั้งสองสูตรก่อน ถ้าไม่เท่ากัน = **ไม่ใช่ไอโซเมอร์**', 'หมู่ฟังก์ชันต่างกัน = **Functional**', 'หมู่เดียวกัน แต่มี O, N หรือ –COO– คั่น และ C สองข้างไม่เท่ากัน = **Metamer**', 'หมู่เดียวกัน โซ่ C เหมือนกัน แต่หมู่หรือพันธะคู่ย้ายที่ = **Position**', 'โซ่ C เปลี่ยนจากตรงเป็นกิ่ง = **Skeleton**']} />
      <Tb h={['ประเภท', 'ตัวอย่าง']} r={[['Skeleton', '$CH3CH2CH2CH3$ กับ $CH3CH(CH3)CH3$'], ['Position', '$CH3CH2CH2OH$ กับ $CH3CH(OH)CH3$'], ['Functional', '$CH3CH2OH$ กับ $CH3OCH3$'], ['Metamer', '$CH3CH2OCH2CH3$ กับ $CH3OCH2CH2CH3$']]} />
      <Warn t="เขียนกลับซ้ายขวาไม่ใช่ไอโซเมอร์ เช่น $CH3CH2CH(CH3)2$ กับ $(CH3)2CHCH2CH3$ เป็นสารเดียวกัน" />
      <p>คู่ที่ต้องจำ: แอลกอฮอล์–อีเทอร์, แอลดีไฮด์–คีโตน, กรดคาร์บอกซิลิก–เอสเทอร์, แอลไคน์–ไดอีน</p>
      <p>แอลคีนกับไซโคลแอลเคน เช่น <Fmt t="$C5H10$" /> แบบโซ่เปิดกับแบบวง ไฟล์สรุปจัดเป็น Skeleton แต่บางตำราจัดเป็นประเภทอื่น จึงไม่ได้ใส่ในโจทย์ ถ้าไม่แน่ใจให้ถามครู</p><Go n={1} /></section>
    <section><h2>2. หาไครัลคาร์บอนจากเส้นพันธะ</h2>
      <p>ไครัลคาร์บอนคือ C ที่ต่อกับ 4 หมู่ต่างกันทั้งหมด ในสูตรเส้นพันธะให้ตัดตัวที่ไม่ใช่ออกก่อน</p>
      <Ul o a={['ตัด C ปลายโซ่ ($CH3$) และมุมที่ไม่มีหมู่เกาะ ($CH2$) เพราะมี H ซ้ำ', 'ตัด C ที่มีพันธะคู่ พันธะสาม และ C ในวงเบนซีน', 'C ที่เหลือคือจุดแตกกิ่ง ดูว่า 4 หมู่ต่างกันหมดไหม อย่าลืม H ที่ไม่ได้เขียน', 'ถ้าอยู่ในวง ให้เดินรอบวงไปสองทาง เจอไม่เหมือนกันถือว่าต่างหมู่']} />
      <Mols a={[[D.pool[one.m], one.k], [D.pool[r2.m], r2.k], [D.pool[r0.m], []]]} cap="วงกลมคือไครัลคาร์บอน รูปสุดท้ายไม่มี เพราะเดินรอบวงไปสองทางแล้วเจอเหมือนกัน" />
      <Go n={2} /></section>
    <section><h2>3. cis-trans isomer</h2>
      <Ul o a={['ต้องมีพันธะคู่ C=C หรือเป็นวง เพราะหมุนไม่ได้', 'C ของพันธะคู่**แต่ละตัว**ต้องมี 2 หมู่ที่ต่างกัน ถ้าตัวใดมีหมู่ซ้ำ เช่น $CH2=$ หรือ $(CH3)2C=$ ไม่มี cis-trans', 'หมู่ที่เหมือนกันอยู่ด้านเดียวกัน = **cis** อยู่ตรงข้าม = **trans**', 'บนวง: ทึบกับทึบ หรือประกับประ = **cis** ส่วนทึบกับประ = **trans**']} />
      <Mols a={[[alk('cis', 0), []], [alk('trans', 0), []]]} cap="ซ้าย cis-but-2-ene ขวา trans-but-2-ene" />
      <Mols a={[[ring('cis', 4), []], [ring('trans', 4), []]]} cap="บนวง ซ้าย cis ขวา trans" />
      <Go n={3} /></section>
    <section><h2>เสริมข้อ 3: E/Z</h2>
      <p>ใช้เมื่อหมู่บน C ทั้งสองไม่มีหมู่ที่เหมือนกันให้เทียบ จึงเรียก cis-trans ไม่ได้ แต่จะใช้กับสารที่เรียก cis-trans ได้ก็ได้เหมือนกัน</p>
      <Ul o a={['แยกดู C ของพันธะคู่**ทีละตัว** หมู่ไหนใน 2 หมู่ชนะ ดูเลขอะตอมของตัวที่ติดกับ C ก่อน', 'ถ้าเสมอ ดูอะตอมที่ต่อถัดไป พันธะคู่นับอะตอมปลายทาง 2 ครั้ง เช่น CHO เป็น (O,O,H)', 'หมู่ที่ชนะของ C ทั้งสองอยู่**ด้านเดียวกัน = Z** อยู่**คนละด้าน = E**']} />
      <Mols a={['Z', 'E'].map(k => { const x = D.ez.find(e => e[1] === k && e[3][0][0] === 'Cl' && e[3][1][0] === 'I'); return [D.pool[x[0]], x[2]] })} cap="ซ้าย Z ขวา E วงกลมคือหมู่ที่ชนะ (Cl > F และ I > Br)" />
      <Mols a={[(x => [D.pool[x[0]], x[2]])(D.ez.find(e => e[1] === 'E' && e[3].flat().join() === 'CH3,H,Br,CH3'))]} cap="กับดัก: 2-bromobut-2-ene รูปนี้ $CH3$ สองหมู่อยู่ด้านเดียวกัน แต่เป็น **E** เพราะต้องเทียบ Br กับ $CH3$" />
      <Tip t="Z = “Zame side” ด้านเดียวกัน" /><Warn t="cis ไม่ได้แปลว่า Z เสมอไป และให้ดูเลขอะตอมทีละชั้น ไม่ใช่มวลรวมของทั้งหมู่" /><Go n={6} t="ฝึก E/Z" /></section>
    <section><h2>รวม: วิเคราะห์โครงสร้าง cis-trans กับ E/Z</h2>
      <p>วาดเส้นตามแนวพันธะคู่แล้วแบ่งเป็นด้านบนกับด้านล่าง จากนั้นถามสองคำถามนี้แยกกัน</p>
      <Tb h={['', 'เทียบอะไร', 'ด้านเดียวกัน', 'คนละด้าน']} r={[['cis-trans', 'หมู่ที่**เหมือนกัน**ของสองข้าง', 'cis', 'trans'], ['E/Z', 'หมู่ที่**ชนะ**ของแต่ละข้าง', 'Z', 'E']]} />
      <Case t="cis และ Z" f={x => x.ct === 'cis' && x.a === 'Z'} />
      <Case t="trans และ E" f={x => x.ct === 'trans' && x.a === 'E'} />
      <Case t="กับดัก: cis แต่เป็น E" f={x => x.ct === 'cis' && x.a === 'E' && x.l.includes('Br')} />
      <Case t="เรียก cis-trans ไม่ได้ ใช้ E/Z อย่างเดียว" f={x => x.ct === 'no' && x.a === 'Z' && !x.l.includes('H')} />
      <Case t="ไม่มีทั้ง cis-trans และ E/Z" f={x => x.ct === 'none'} />
      <p>แถบเหลืองคือหมู่ที่ชนะ หน้านี้ใช้หลักตามไฟล์เรียน คือมีหมู่เหมือนกันอย่างน้อย 1 คู่จึงเรียก cis-trans บางตำราดูจากโซ่หลักแทน ในโจทย์เลือกมาเฉพาะสารที่สองหลักนี้ไม่ขัดกัน</p>
      <Go n={7} t="ฝึกรวม cis-trans + E/Z" /></section>
    <section><h2>4. Enantiomer กับ Diastereomer</h2>
      <p>ข้อนี้คือจุดที่คอนฟิกุเรชันแทรกอยู่ สูตรและการต่ออะตอมเหมือนกัน ต่างแค่การชี้ในสามมิติ</p>
      <Pair a={[B2(1, 0), B2(0, 1)]} cap="ซ้ายขวาสลับ**ครบทุก C** เป็นภาพในกระจก = Enantiomer" />
      <Pair a={[B2(1, 0), B2(1, 1)]} cap="สลับ**แค่บาง C** ไม่ใช่ภาพในกระจก = Diastereomer" />
      <Tb h={['เทียบ R/S ของสองสาร', 'ความสัมพันธ์']} r={[['กลับครบทุกตำแหน่ง เช่น (R,R) กับ (S,S)', 'Enantiomer (ยกเว้นมีโซ)'], ['กลับแค่บางตำแหน่ง เช่น (R,S) กับ (R,R)', 'Diastereomer'], ['เหมือนกันทุกตำแหน่ง', 'สารเดียวกัน'], ['มีไครัล C ตัวเดียว', 'เป็น Diastereomer จากไครัล C ไม่ได้'], ['cis กับ trans', 'Diastereomer']]} />
      <Pair a={[['CH3', [['H', 'Br'], ['H', 'Br']], 'CH3'], ['CH3', [['Br', 'H'], ['Br', 'H']], 'CH3']]} cap="กับดักมีโซ: สลับครบทุก C แต่หมุนกระดาษ 180° แล้วทับกันพอดี จึงเป็นสารเดียวกัน" />
      <Warn t="มีโซยังมี R และ S ครบ คือตัวหนึ่ง R อีกตัว S แค่ผลหักล้างกัน จึงไม่บิดระนาบแสง" /><Go n={4} /></section>
    <section><h2>เสริม: คอนฟิกุเรชัน R/S</h2>
      <Ul o a={['เรียงลำดับ 4 หมู่ตาม**เลขอะตอม**ของอะตอมที่ติดกับไครัล C ถ้าเท่ากันดูอะตอมถัดไป', 'วน 1→2→3 ตามเข็ม = R ทวนเข็ม = S', 'หมู่อันดับ 4 อยู่เส้นประ หรือแนวตั้งของ Fischer: ใช้คำตอบนั้นได้เลย', 'หมู่อันดับ 4 อยู่เส้นทึบ หรือแนวนอนของ Fischer: **กลับคำตอบ**', 'หมู่อันดับ 4 อยู่เส้นธรรมดา: สลับมันกับหมู่บนเส้นประ อ่านทิศ แล้ว**กลับคำตอบ**']} />
      <Tip t="ลำดับที่เจอบ่อย: Br > Cl > F > OH > $NH2$ > COOH > CHO > $CH2OH$ > $C2H5$ > $CH3$ > H" />
      <h2 class="fixh">จุดในไฟล์สรุปที่ควรแก้</h2>
      <p>คำนวณซ้ำทุกข้อในหน้า R/S แล้ว มี 2 ข้อที่คำตอบไม่ตรง</p>
      <Pair a={[['CH3', [['H', 'Cl'], ['Cl', 'H']], 'CH3']]} cap="2,3-dichlorobutane: C ตัวบนเป็น S ถูกแล้ว แต่ตัวล่างต้องเป็น **S** (ในไฟล์เขียน R) เพราะอันดับ 2 คือ C ที่ต่อ Cl ไม่ใช่ $CH3$" />
      <Mols a={[[FIX, []]]} cap="2-bromo-2-chloropentane รูปนี้ต้องเป็น **R** (ในไฟล์เขียน S)" />
      <Warn t="สูตรลัด “หมู่น้อยสุดอยู่เส้นปกติ ตอบได้เลย” ใช้ไม่ได้ทุกรูป ข้อนี้พลาดเพราะสูตรนี้ ให้ใช้วิธีสลับกับเส้นประแทน ถูกเสมอ" />
      <Go n={5} t="ฝึก R/S" /></section>
  </article>
}
// drawn as in the class file: propyl and CH3 plain, Br wedge, Cl dash
const FIX = { a: [['C', 0, 0, 0], ['C', .87, -.5, 3], ['C', -.87, -.5, 2], ['C', -1.73, 0, 2], ['C', -2.6, -.5, 3], ['Br', -.45, .95, 0], ['Cl', .6, .85, 0]], b: [[0, 1, 1], [0, 2, 1], [2, 3, 1], [3, 4, 1], [0, 5, 1, 1], [0, 6, 1, 2]] }

export default function IsoExam({ tab = 'read' }) {
  const s = useStore().iso || {}
  if (tab === 'mock') return <Mock />
  if (PARTS.some(p => p.id === tab)) return <Practice key={tab} p={tab} />
  return <main class="page org">
    <h1>ติวสอบไอโซเมอร์</h1><p class="lead">อ่านวิธีคิด แล้วฝึกตาม 4 ข้อที่ออกสอบ</p>
    <nav class="tabs">{[['read', 'วิธีคิด'], ['play', 'ฝึกโจทย์']].map(([k, n]) => <a key={k} href={'#/exam/iso/' + k} aria-current={(tab === 'play' ? 'play' : 'read') === k ? 'page' : undefined}>{n}</a>)}</nav>
    {tab !== 'play' ? <Guide /> : <div class="play">
      <a class="mode drill" href="#/exam/iso/mock"><div><b>ข้อสอบจำลอง 20 ข้อ</b><span>ข้อละ 5 จาก 4 เรื่อง บอกผลแยกเรื่องตอนจบ</span></div><em>{s.best !== undefined ? `ดีสุด ${s.best}/20` : 'เริ่มสอบ'}</em></a>
      {PARTS.map((p, i) => <a key={p.id} class="mode" href={'#/exam/iso/' + p.id}><div><b>{i < 4 ? i + 1 + '. ' : ''}{p.t}</b><span>{p.s}</span></div><em>{s[p.id] ? <>{s[p.id].n} ข้อ ถูก {Math.round(s[p.id].ok / s[p.id].n * 100)}%</> : 'เริ่มฝึก'}</em></a>)}
      <p class="hint">โจทย์สุ่มใหม่เรื่อย ๆ ไม่จับเวลา ไม่คิดคะแนนขึ้นอันดับ ข้อที่ผิดจะวนกลับมา</p>
    </div>}
  </main>
}
