import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import Fmt from './fmt.jsx'
import { Mol2D, nameOf, MOL } from './mol.jsx'
import Fig from './figs.jsx'
import { T, MODES } from './topics.js'
import { makeQuiz, makeAlevel, bossQuiz, makeBuild, makeDrill, withOpts, shuffle } from './questions.js'
import { record, flush, useStore, get, set } from './store.js'

const isMol = t => typeof t === 'string' && t.startsWith('m:')
export const Any = ({ t, w = 170, h = 110 }) => isMol(t) ? <Mol2D id={t.slice(2)} w={w} h={h} label="สูตรโครงสร้างตัวเลือก" /> : <Fmt t={t} />
const Bar = ({ v, n, right }) => <div class="gbar"><div class="gprog" role="progressbar" aria-valuenow={v} aria-valuemax={n}><i style={{ width: v / n * 100 + '%' }} /></div><span>{right}</span></div>

// ---------- multiple choice: quick quiz, A-Level set, mixed exam ----------
export function Quiz({ id, mode, done }) {
  const qs = useMemo(() => mode === 'boss' ? bossQuiz(id) : mode === 'alevel' ? makeAlevel(id) : makeQuiz(id), [])
  const [i, setI] = useState(0), [sel, setSel] = useState(null), [score, setScore] = useState(0), [streak, setStreak] = useState(0), [left, setLeft] = useState(0), [gain, setGain] = useState(0)
  const log = useRef([]), t0 = useRef(0), next = useRef(null)
  const q = qs[i], lim = q.t || 45, flat = mode === 'alevel'
  useEffect(() => { t0.current = Date.now(); setLeft(lim) }, [i])
  useEffect(() => {
    if (sel !== null) return
    const h = setInterval(() => { const l = lim - (Date.now() - t0.current) / 1000; setLeft(l); if (l <= 0) answer(-1) }, 200)
    return () => clearInterval(h)
  }, [i, sel])
  useEffect(() => { if (sel !== null) next.current?.focus({ preventScroll: true }) }, [sel])
  function answer(k) {
    if (sel !== null) return
    const ok = k >= 0 && q.opts[k].ok, f = Math.max(0, 1 - (Date.now() - t0.current) / 1000 / lim)
    let g = 0
    if (ok) { g = flat ? 250 : 100 + Math.round(50 * f) + Math.min(streak * 10, 50); setStreak(streak + 1) } else setStreak(0)
    log.current.push({ q, ok, k }); setGain(g); setScore(score + g); setSel(k)
  }
  const fwd = () => { if (i + 1 >= qs.length) done({ score, right: log.current.filter(x => x.ok).length, n: qs.length, wrong: log.current.filter(x => !x.ok) }); else { setSel(null); setI(i + 1); scrollTo(0, 0) } }
  const pics = q.opts.some(o => isMol(o.t))
  return <div class="quiz">
    <Bar v={i + (sel !== null)} n={qs.length} right={`${score.toLocaleString()} คะแนน`} />
    <div class="qmeta"><span>ข้อ {i + 1} จาก {qs.length}</span>{mode === 'boss' && sel !== null && <span class="tag">{T[q.topic].short}</span>}{!flat && streak > 1 && <span class="st">ถูกติดกัน {streak} ข้อ</span>}<span class={'clock' + (left < 8 ? ' low' : '')} aria-hidden="true">{Math.max(0, Math.ceil(left))} วิ</span></div>
    <h1 class="q"><Fmt t={q.q} /></h1>
    {q.m && <div class={'qpic n' + q.m.length}>{q.m.map(m => <Mol2D key={m} id={m} hi={q.hi} w={260} h={170} />)}</div>}
    {q.f && <div class="qfig"><Fig n={q.f} /></div>}
    {q.st && <ol class="stm">{q.st.map((x, k) => <li key={k}><b>{'กขค'[k]}</b><span><Fmt t={x} /></span></li>)}</ol>}
    <div class={'opts' + (pics ? ' pics' : '')}>{q.opts.map((o, k) => <button key={k} disabled={sel !== null} class={sel === null ? '' : o.ok ? 'ok' : k === sel ? 'no' : 'dim'} onClick={() => answer(k)}><Any t={o.t} />{sel !== null && (o.ok || k === sel) && <span class="mark">{o.ok ? '✓' : '✕'}<span class="sr">{o.ok ? 'คำตอบที่ถูก' : 'คำตอบของคุณ ผิด'}</span></span>}</button>)}</div>
    {sel !== null && <div class={'fb ' + (gain ? 'ok' : 'no')} role="status"><b>{gain ? `ถูกต้อง +${gain}` : sel < 0 ? 'หมดเวลา' : 'ยังไม่ถูก'}</b><p><Fmt t={q.e} /></p><button ref={next} class="btn" onClick={fwd}>{i + 1 >= qs.length ? 'ดูผล' : 'ข้อต่อไป'}</button></div>}
  </div>
}

// ---------- endless practice: no timer, no score; missed questions come back ----------
export function Drill({ id, back }) {
  const next = useMemo(() => makeDrill(id, get().drill?.[id]?.ok || []), []), again = useRef([]), btn = useRef(null)
  const [q, setQ] = useState(next), [n, setN] = useState(0), [ok, setOk] = useState(0), [sel, setSel] = useState(null), [redo, setRedo] = useState(false), [end, setEnd] = useState(false), wrong = useRef([])
  useEffect(() => { if (sel !== null) btn.current?.focus({ preventScroll: true }) }, [sel])
  const answer = k => {
    if (sel !== null) return
    const good = q.opts[k].ok, i = q.key.startsWith(id) ? +q.key.slice(id.length) : null
    setSel(k); setN(n + 1); if (good) setOk(ok + 1); else { again.current.push({ q, at: n + 5 }); if (!redo) wrong.current.push(q) }
    const d = get().drill?.[id] || { n: 0, ok: [] }
    set({ drill: { ...get().drill, [id]: { n: d.n + 1, ok: good && i !== null && !d.ok.includes(i) ? [...d.ok, i] : d.ok } } })
  }
  const fwd = () => {
    const r = again.current.findIndex(x => x.at <= n), back = r >= 0 ? again.current.splice(r, 1)[0].q : null
    setRedo(!!back); setQ(back ? withOpts(back) : next()); setSel(null); scrollTo(0, 0)
  }
  if (end) return <div class="res">
    <h1>{ok} <small>จาก {n} ข้อ</small></h1><p class="lead">{n ? `ถูก ${Math.round(ok / n * 100)}%` : ''}{wrong.current.length ? ` มี ${wrong.current.length} ข้อที่ควรทวน` : n ? ' ถูกทุกข้อ' : 'ยังไม่ได้ตอบ'}</p>
    <div class="row"><button class="btn" onClick={() => setEnd(false)}>ฝึกต่อ</button><a class="btn line" href={back}>กลับ</a></div>
    {wrong.current.length > 0 && <section class="rev"><h2>ข้อที่ควรทวน</h2>{wrong.current.map((q, i) => <details key={i}><summary><Fmt t={q.q} /></summary>{q.m && <div class={'qpic n' + q.m.length}>{q.m.map(m => <Mol2D key={m} id={m} hi={q.hi} />)}</div>}<div class="ans"><b>คำตอบ</b> <Any t={q.c[0]} /></div><p><Fmt t={q.e} /></p></details>)}</section>}
  </div>
  const pics = q.opts.some(o => isMol(o.t)), good = sel !== null && q.opts[sel].ok
  return <div class="quiz">
    <div class="qmeta"><span>ข้อที่ {n + (sel === null)}</span>{redo && <span class="tag">ข้อที่เคยผิด</span>}<span class="st">ถูก {ok}</span><button class="stop" onClick={() => setEnd(true)}>พอแค่นี้</button></div>
    <h1 class="q"><Fmt t={q.q} /></h1>
    {q.m && <div class={'qpic n' + q.m.length}>{q.m.map(m => <Mol2D key={m} id={m} hi={q.hi} w={260} h={170} />)}</div>}
    {q.f && <div class="qfig"><Fig n={q.f} /></div>}
    <div class={'opts' + (pics ? ' pics' : '')}>{q.opts.map((o, k) => <button key={k} disabled={sel !== null} class={sel === null ? '' : o.ok ? 'ok' : k === sel ? 'no' : 'dim'} onClick={() => answer(k)}><Any t={o.t} />{sel !== null && (o.ok || k === sel) && <span class="mark">{o.ok ? '✓' : '✕'}<span class="sr">{o.ok ? 'คำตอบที่ถูก' : 'คำตอบของคุณ ผิด'}</span></span>}</button>)}</div>
    {sel !== null && <div class={'fb ' + (good ? 'ok' : 'no')} role="status"><b>{good ? 'ถูกต้อง' : 'ยังไม่ถูก เดี๋ยวข้อนี้จะกลับมาอีก'}</b><p><Fmt t={q.e} /></p><button ref={btn} class="btn" onClick={fwd}>ข้อต่อไป</button></div>}
  </div>
}

// ---------- match pairs ----------
export function Match({ id, done }) {
  const t = T[id], P = useMemo(() => shuffle(t.match).slice(0, 6), [])
  const L = useMemo(() => shuffle(P.map((_, i) => i)), []), Rr = useMemo(() => shuffle(P.map((_, i) => i)), [])
  const [a, setA] = useState(null), [b, setB] = useState(null), [ok, setOk] = useState([]), [bad, setBad] = useState(null), miss = useRef(0), t0 = useRef(Date.now())
  useEffect(() => {
    if (a === null || b === null) return
    if (a === b) { const n = [...ok, a]; setOk(n); setA(null); setB(null); if (n.length === P.length) { const sec = (Date.now() - t0.current) / 1000; setTimeout(() => done({ score: Math.max(200, 1000 - miss.current * 60 - Math.max(0, Math.round((sec - 25) * 3))), note: `ใช้เวลา ${Math.round(sec)} วินาที พลาด ${miss.current} ครั้ง` }), 550) } }
    else { miss.current++; setBad([a, b]); const h = setTimeout(() => { setBad(null); setA(null); setB(null) }, 600); return () => clearTimeout(h) }
  }, [a, b])
  const cell = (i, side, v, f) => <button key={i} disabled={ok.includes(i) || !!bad} aria-pressed={v === i} class={(ok.includes(i) ? 'ok' : bad && bad[side] === i ? 'no' : v === i ? 'on' : '')} onClick={() => f(v === i ? null : i)}><Any t={P[i][side]} w={150} h={84} /></button>
  return <div><Bar v={ok.length} n={P.length} right={`${ok.length}/${P.length} คู่`} /><h1 class="q">{t.matchHint || 'แตะฝั่งซ้าย แล้วแตะคู่ของมันทางขวา'}</h1><div class="match"><div>{L.map(i => cell(i, 0, a, setA))}</div><div>{Rr.map(i => cell(i, 1, b, setB))}</div></div></div>
}

// ---------- sort into groups ----------
export function Sort({ id, done }) {
  const { t, bins, items } = T[id].sort, Q = useMemo(() => shuffle(items), [])
  const [i, setI] = useState(0), [sel, setSel] = useState(null), log = useRef([])
  const [x, ans] = Q[i]
  const put = k => { if (sel !== null) return; const ok = k === ans; log.current.push({ x, ok, a: bins[ans] }); setSel(k); setTimeout(() => { if (i + 1 >= Q.length) { const r = log.current.filter(z => z.ok).length; done({ score: r === Q.length ? 1000 : Math.floor(1000 / Q.length) * r, right: r, n: Q.length, wrongSort: log.current.filter(z => !z.ok) }) } else { setI(i + 1); setSel(null) } }, ok ? 550 : 1500) }
  return <div><Bar v={i} n={Q.length} right={`${i + 1}/${Q.length}`} /><h1 class="q">{t}</h1>
    <div class={'scard ' + (sel === null ? '' : sel === ans ? 'ok' : 'no')} key={i}><Any t={x} w={240} h={150} /></div>
    <p class="sfb" role="status">{sel === null ? ' ' : sel === ans ? 'ถูกต้อง' : `คำตอบคือ ${bins[ans]}`}</p>
    <div class={'bins n' + bins.length}>{bins.map((b, k) => <button key={k} disabled={sel !== null} class={sel === null ? '' : k === ans ? 'ok' : k === sel ? 'no' : 'dim'} onClick={() => put(k)}>{b}</button>)}</div></div>
}

// ---------- build the IUPAC name ----------
export function Build({ id, done }) {
  const Q = useMemo(() => makeBuild(T[id].build), [])
  const [i, setI] = useState(0), [p, setP] = useState([]), [tr, setTr] = useState(0), [st, setSt] = useState(null), [score, setScore] = useState(0), miss = useRef([])
  const q = Q[i], full = nameOf(q.id), txt = p.map(k => q.tiles[k]).join('')
  const check = () => {
    if (txt === q.ans.join('')) { setScore(score + [200, 120, 60][tr]); setSt('ok') }
    else if (tr >= 2) { miss.current.push({ x: 'm:' + q.id, a: full }); setSt('show') }
    else { setTr(tr + 1); setSt('no'); setTimeout(() => setSt(null), 700) }
  }
  const next = () => { if (i + 1 >= Q.length) done({ score, right: Q.length - miss.current.length, n: Q.length, wrongSort: miss.current }); else { setI(i + 1); setP([]); setTr(0); setSt(null) } }
  const end = st === 'ok' || st === 'show'
  return <div class="build"><Bar v={i + end} n={Q.length} right={`${score.toLocaleString()} คะแนน`} /><h1 class="q">เรียงชิ้นส่วนให้เป็นชื่อ IUPAC</h1>
    <div class="qpic n1"><Mol2D id={q.id} w={280} h={180} /></div>
    <div class={'slot ' + (st || '')} aria-live="polite">{end ? <b>{full}</b> : p.length ? p.map((k, j) => <button key={j} onClick={() => setP(p.filter((_, z) => z !== j))} aria-label={'เอา ' + q.tiles[k] + ' ออก'}>{q.tiles[k]}</button>) : <span>แตะชิ้นส่วนด้านล่างตามลำดับ</span>}</div>
    {!end && <><div class="chips">{q.tiles.map((x, k) => <button key={k} disabled={p.includes(k)} onClick={() => setP([...p, k])}>{x}</button>)}</div>
      <div class="row"><button class="btn line" disabled={!p.length} onClick={() => setP([])}>ล้าง</button><button class="btn" disabled={!p.length} onClick={check}>ตรวจชื่อ</button></div>
      <p class="hint">{tr ? `ยังไม่ถูก เหลืออีก ${3 - tr} ครั้ง` : 'มีชิ้นส่วนหลอกปนอยู่'} {MOL[q.id].th ? `ชื่อสามัญ: ${MOL[q.id].th}` : ''}</p></>}
    {end && <div class={'fb ' + (st === 'ok' ? 'ok' : 'no')}><b>{st === 'ok' ? `ถูกต้อง +${[200, 120, 60][tr]}` : 'ชื่อที่ถูกคือด้านบน'}</b><button class="btn" onClick={next}>{i + 1 >= Q.length ? 'ดูผล' : 'ข้อต่อไป'}</button></div>}
  </div>
}

// ---------- flashcards ----------
export function Cards({ id, back }) {
  const all = useMemo(() => shuffle(T[id].match), []), [d, setD] = useState(all), [f, setF] = useState(false)
  if (!d.length) return <div class="gate"><h1>จำได้ครบ {all.length} ใบแล้ว</h1><p>ไปเก็บคะแนนต่อได้เลย</p><a class="btn" href={back}>เลือกเกม</a></div>
  const [x, y] = d[0], nx = k => { setF(false); setD(k ? d.slice(1) : d.length > 1 ? [...d.slice(1), d[0]] : d) }
  return <div><Bar v={all.length - d.length} n={all.length} right={`เหลือ ${d.length} ใบ`} />
    <button class={'fcard' + (f ? ' back' : '')} onClick={() => setF(!f)} aria-label={f ? 'พลิกกลับ' : 'พลิกดูคำตอบ'}><Any t={f ? y : x} w={280} h={180} /><small>{f ? 'คำตอบ' : 'แตะเพื่อพลิก'}</small></button>
    <div class="row"><button class="btn line" disabled={!f} onClick={() => nx(false)}>ยังไม่แม่น</button><button class="btn" disabled={!f} onClick={() => nx(true)}>จำได้แล้ว</button></div></div>
}

// ---------- result ----------
export function Result({ r, id, mode, back, again }) {
  const s = useStore(), max = mode === 'boss' ? 3850 : MODES[mode].max, [info, setInfo] = useState(null), [sent, setSent] = useState('wait')
  useEffect(() => { setInfo(record(id, mode, r.score)); flush().then(ok => setSent(ok ? 'ok' : 'off')) }, [])
  const f = r.score / max, msg = r.right === r.n && r.n ? 'ถูกทุกข้อ' : f >= .75 ? 'แม่นมาก' : f >= .5 ? 'ใช้ได้เลย' : 'ทวนอีกนิดแล้วลองใหม่'
  return <div class="res">
    <div class="flask" aria-hidden="true"><svg viewBox="0 0 120 130"><defs><clipPath id="fk"><path d="M48 8h24v40l34 62a10 10 0 0 1 -9 14H23a10 10 0 0 1 -9 -14l34 -62z" /></clipPath></defs><g clip-path="url(#fk)"><rect class="liqd" x="0" width="120" height="130" y={124 - Math.max(.06, Math.min(1, f)) * 100} />{[[40, 0], [62, .6], [78, 1.1], [54, 1.7]].map(([x, d]) => <circle key={x} class="bub" cx={x} cy="120" r="4" style={{ animationDelay: d + 's' }} />)}</g><path class="glas" d="M44 8h32M48 8v40l-34 62a10 10 0 0 0 9 14h74a10 10 0 0 0 9 -14l-34 -62v-40" /></svg></div>
    <h1>{r.score.toLocaleString()} <small>คะแนน</small></h1>
    <p class="lead">{msg}{r.n ? ` ตอบถูก ${r.right} จาก ${r.n}` : ''} {r.note || ''}</p>
    {info && <p>{info.prev && r.score <= info.prev ? `สถิติของคุณยังเป็น ${info.best.toLocaleString()}` : info.prev ? `สถิติใหม่ เดิม ${info.prev.toLocaleString()}` : 'บันทึกเป็นสถิติแรกของคุณ'} {sent === 'ok' ? 'ส่งขึ้นอันดับแล้ว' : sent === 'off' ? 'ยังเชื่อมต่อไม่ได้ จะส่งขึ้นอันดับให้เองเมื่อออนไลน์' : 'กำลังส่งขึ้นอันดับ'}</p>}
    <div class="row"><button class="btn" onClick={again}>เล่นอีกครั้ง</button><a class="btn line" href="#/rank">ดูอันดับ</a><a class="btn line" href={back}>กลับ</a></div>
    {r.wrong?.length > 0 && <section class="rev"><h2>ข้อที่ควรทวน</h2>{r.wrong.map(({ q }, i) => <details key={i}><summary><Fmt t={q.q} /></summary>{q.m && <div class={'qpic n' + q.m.length}>{q.m.map(m => <Mol2D key={m} id={m} hi={q.hi} />)}</div>}{q.st && <ol class="stm">{q.st.map((x, k) => <li key={k}><b>{'กขค'[k]}</b><span><Fmt t={x} /></span></li>)}</ol>}<div class="ans"><b>คำตอบ</b> <Any t={q.c[0]} /></div><p><Fmt t={q.e} /></p><a href={`#/t/${q.topic}/read`}>อ่านเรื่อง{T[q.topic].short}</a></details>)}</section>}
    {r.wrongSort?.length > 0 && <section class="rev"><h2>ตัวที่ควรทวน</h2><ul class="ws">{r.wrongSort.map((w, i) => <li key={i}><Any t={w.x} w={130} h={80} /><b>{w.a}</b></li>)}</ul></section>}
  </div>
}
