import { PICS, Pic } from './avatars.jsx'
import { XG } from './gens.js'
import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import './style.css'
import Fmt from './fmt.jsx'
import { Mol2D, Mol3D, nameOf } from './mol.jsx'
import Fig from './figs.jsx'
import { T, FAMILIES, famOf, NO, MODES, modesOf, BOSS } from './topics.js'
import IsoExam from './iso.jsx'
import { useStore, set, get, saveProfile, restore, rpc, flush, total, progress } from './store.js'
import { Quiz, Match, Sort, Build, Cards, Drill, Result } from './games.jsx'

export const go = h => { location.hash = h }
const useRoute = () => {
  const [r, f] = useState(location.hash)
  useEffect(() => { const h = () => { f(location.hash); scrollTo(0, 0) }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  return r.replace(/^#\/?/, '').split('/').filter(Boolean)
}
const AV = ['benzene', 'ethanol', 'chexane', 'acetone', 'cpropane', 'isoprene', 'cpentane', 'toluene', 'cbutane', 'naphthalene']
const TINT = ['#0c7d6f', '#2f56c9', '#b06a00', '#c22c4c', '#6b4bb3']
const PICK = [...Object.keys(PICS), ...AV]
export const Avatar = ({ id, s = 40 }) => PICS[id] ? <span class="av" style={{ width: s, height: s, background: PICS[id][1] }}><Pic id={id} /></span> : <span class="av" style={{ width: s, height: s, background: TINT[Math.max(0, AV.indexOf(id)) % 5] }}><Mol2D id={AV.includes(id) ? id : 'benzene'} w={90} h={90} label="รูปประจำตัว" /></span>

// ---------- lesson blocks ----------
function Block({ b }) {
  if (typeof b === 'string') return <p><Fmt t={b} /></p>
  const [k, ...a] = b
  switch (k) {
    case 'ul': return <ul>{a.map((x, i) => <li key={i}><Fmt t={x} /></li>)}</ul>
    case 'ol': return <ol>{a.map((x, i) => <li key={i}><Fmt t={x} /></li>)}</ol>
    case 't': return <Table head={a[0]} rows={a[1]} />
    case 'eq': return <p class="eq"><Fmt t={a[0]} /></p>
    case 'tip': return <p class="note tip"><b>จำง่าย</b> <Fmt t={a[0]} /></p>
    case 'warn': return <p class="note warn"><b>ระวัง</b> <Fmt t={a[0]} /></p>
    case 'm': return <figure class="mols"><div class={'mrow n' + Math.min(a[0].length, 4)}>{a[0].map(id => <Mol2D key={id} id={id} label={nameOf(id)} />)}</div>{a[1] && <figcaption><Fmt t={a[1]} /></figcaption>}</figure>
    case 'm3': return <figure class="m3"><Mol3D id={a[0]} h={200} label={a[1]?.replace(/[$^_{}]/g, '')} /><figcaption><Fmt t={a[1]} /><small>ลากเพื่อหมุน</small></figcaption></figure>
    case 'f': return <figure class="fig"><Fig n={a[0]} />{a[1] && <figcaption><Fmt t={a[1]} /></figcaption>}</figure>
    case 'ex': return <details class="ex"><summary><span>ลองคิด</span><Fmt t={a[0]} /></summary><p><Fmt t={a[1]} /></p></details>
    default: return null
  }
}
const Table = ({ head, rows }) => <div class="tw" tabIndex={0}><table><thead><tr>{head.map((h, i) => <th key={i}><Fmt t={h} /></th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Fmt t={c} /></td>)}</tr>)}</tbody></table></div>

// ---------- home ----------
const HERO = [
  ['caffeine', 'คาเฟอีน', 'มีไนโตรเจน 4 อะตอมในวง พบในชา กาแฟ และโกโก้'],
  ['vanillin', 'วานิลลิน', 'กลิ่นวานิลลา มีครบทั้งแอลดีไฮด์ ฟีนอล และอีเทอร์'],
  ['aspirin', 'แอสไพริน', 'ยาแก้ปวดที่มีทั้งหมู่คาร์บอกซิลและเอสเทอร์'],
  ['vitc', 'วิตามินซี', 'มีคาร์บอนไครัล 2 ตำแหน่ง ในส้มและฝรั่ง'],
  ['chexane', 'ไซโคลเฮกเซน', 'หมุนดูจะเห็นว่าวงไม่แบน แต่เป็นรูปเก้าอี้'],
  ['ethanol', 'เอทานอล', 'หมู่ –OH ทำให้ละลายน้ำได้ทุกอัตราส่วน'],
]
function Home() {
  const s = useStore(), [i, setI] = useState(() => Math.floor(Math.random() * HERO.length))
  const [id, th, fact] = HERO[i]
  return <main class="home">
    <a class="mode drill org exam" href="#/exam/iso"><div><b>ติวสอบไอโซเมอร์</b><span>วิธีคิดและโจทย์ตรงตาม 4 ข้อที่ออกสอบ</span></div><em>เปิด</em></a>
    <section class="hero">
      <div class="hero-t">
        <h1>เคมีครบหมู่</h1>
        <p class="lead">อ่านละเอียด ทวนสรุป แล้วตะลุยโจทย์ ทีละช่องจนเต็มตารางธาตุของคุณเอง</p>
        {s.player ? <div class="hello"><Avatar id={s.player.avatar} s={48} /><div><b>{s.player.name}</b><span>{total(s).toLocaleString()} คะแนน</span></div><button class="btn line" onClick={() => go('/rank')}>ดูอันดับ</button></div> : <NameForm />}
      </div>
      <div class="hero-m">
        <Mol3D id={id} h={250} label={th} />
        <div class="hero-c"><div><b>{th}</b><span>{fact}</span></div><button class="btn line sm" onClick={() => setI((i + 1) % HERO.length)}>โมเลกุลถัดไป</button></div>
      </div>
    </section>
    {FAMILIES.map(f => <section key={f.k} class={'fam ' + f.k}>
      <h2>{f.name}</h2>
      <div class="grid">{f.ids.map(t => <Tile key={t} id={t} p={progress(s, t)} />)}</div>
    </section>)}
    <section class="boss">
      <h2>สอบรวมบท</h2>
      <p>ข้อสอบชุดนี้แยกคลังไว้ต่างหาก ไม่ซ้ำกับโจทย์ในแต่ละบท</p>
      {Object.entries(BOSS).map(([k, b]) => <a key={k} class="brow" href={'#/play/' + k + '/boss'}><div><b>{b.name}</b><span>{b.desc}</span></div><em>{s.scores[k + ':boss'] ? s.scores[k + ':boss'].toLocaleString() : 'เริ่มสอบ'}</em></a>)}
    </section>
    <footer>
      <p>เนื้อหาเรียบเรียงใหม่จากเอกสารประกอบการเรียน และหัวข้อใน “สรุปเคมี A-LEVEL” ของ ณัฐชนน จริยานุรัตน์ โจทย์แนว A-Level แต่งขึ้นใหม่ ไม่ใช่ข้อสอบจริง</p>
      <p>ชื่อและโครงสร้างสารอินทรีย์ตรวจทานด้วย OPSIN และ RDKit</p>
    </footer>
  </main>
}
const Tile = ({ id, p }) => <a class="tile" href={'#/t/' + id} aria-label={`${T[id].title} ทำไปแล้ว ${Math.round(p * 100)} เปอร์เซ็นต์`}>
  <span class="fill" style={{ height: p * 100 + '%' }} />
  <span class="no">{NO[id]}</span>{p > 0 && <span class="pc">{Math.round(p * 100)}%</span>}
  <strong>{T[id].sym}</strong><span class="nm"><Fmt t={T[id].short} /></span>
</a>

// ---------- name / profile ----------
function NameForm({ done, edit }) {
  const p = get().player
  const [n, setN] = useState(p?.name || ''), [a, setA] = useState(p?.avatar || PICK[0]), [e, setE] = useState(''), [busy, setB] = useState(false)
  const save = async ev => { ev.preventDefault(); setB(true); setE(''); try { await saveProfile(n, a); done?.() } catch (x) { setE(x.message) } setB(false) }
  return <form class="nf" onSubmit={save}>
    <label for="nm">ชื่อที่จะขึ้นบนอันดับ</label>
    <div class="nf-r"><input id="nm" value={n} maxLength={20} onInput={x => setN(x.currentTarget.value)} placeholder="ชื่อเล่น เช่น มะปราง" autocomplete="nickname" /><button class="btn" disabled={busy || !n.trim()}>{busy ? 'กำลังบันทึก' : 'บันทึกชื่อ'}</button></div>
    {e && <p class="err" role="alert">{e}</p>}
    <div class="avs" role="radiogroup" aria-label="เลือกรูปโปรไฟล์">{PICK.map(x => <button type="button" key={x} role="radio" aria-checked={a === x} aria-label={PICS[x]?.[0] || nameOf(x)} class={a === x ? 'on' : ''} onClick={() => setA(x)}><Avatar id={x} s={40} /></button>)}</div>
  </form>
}
function Me() {
  const s = useStore(), [c, setC] = useState(''), [m, setM] = useState(''), [cp, setCp] = useState(false)
  const back = async e => { e.preventDefault(); setM('กำลังตรวจรหัส'); try { await restore(c); setM('กู้คืนเรียบร้อย'); setC('') } catch (x) { setM(x.message) } }
  return <main class="page">
    <h1>โปรไฟล์</h1>
    <NameForm key={s.player?.id || 'x'} edit={!!s.player} done={() => go('/')} />
    {s.player?.online && <section class="sec"><h2>เล่นต่อในเครื่องอื่น</h2><p>คัดลอกรหัสนี้ไปวางในช่องด้านล่างของอีกเครื่อง คะแนนจะตามไปด้วย อย่าส่งให้คนอื่น เพราะใครมีรหัสจะเล่นในชื่อคุณได้</p><div class="nf-r"><code>{s.player.secret}</code><button class="btn line" onClick={() => navigator.clipboard?.writeText(s.player.secret).then(() => setCp(true), () => {})}>{cp ? 'คัดลอกแล้ว' : 'คัดลอกรหัส'}</button></div></section>}
    <section class="sec"><h2>มีรหัสจากเครื่องเดิม</h2><form class="nf-r" onSubmit={back}><input aria-label="รหัสจากเครื่องเดิม" value={c} onInput={e => setC(e.currentTarget.value)} placeholder="วางรหัสที่นี่" /><button class="btn line" disabled={!c.trim()}>กู้คืน</button></form>{m && <p role="status">{m}</p>}</section>
  </main>
}

// ---------- leaderboard ----------
export function Board({ scope, limit = 50 }) {
  const s = useStore(), [d, setD] = useState(null), [err, setErr] = useState(false), [n, setN] = useState(0)
  useEffect(() => { let on = true; setErr(false); setD(null); (async () => { await flush(); try { const r = await rpc('leaderboard', { p_scope: scope, p_limit: limit }); on && setD(r) } catch { on && setErr(true) } })(); return () => { on = false } }, [scope, n])
  if (err) return <div class="empty"><p>โหลดอันดับไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่ คะแนนที่เล่นไว้ยังอยู่ในเครื่องและจะส่งให้เองเมื่อเชื่อมต่อได้</p><button class="btn line" onClick={() => setN(n + 1)}>ลองใหม่</button></div>
  if (!d) return <div class="empty" role="status"><p>กำลังโหลดอันดับ</p></div>
  if (!d.length) return <div class="empty"><p>ยังไม่มีใครทำคะแนนในตารางนี้ เล่นสักเกมแล้วขึ้นเป็นคนแรกได้เลย</p></div>
  return <ol class="board">{d.map(r => <li key={r.id} class={(r.id === s.player?.id ? 'me ' : '') + (r.rank <= 3 ? 'top' : '')}><span class={'rk r' + r.rank}>{r.rank}</span><Avatar id={r.avatar} s={38} /><span class="who"><b>{r.name}</b><small>{r.games} เกม</small></span><strong>{r.total.toLocaleString()}</strong></li>)}</ol>
}
function Rank() {
  const [k, setK] = useState('all')
  return <main class="page"><h1>อันดับคะแนน</h1><p class="lead">รวมคะแนนที่ดีที่สุดของแต่ละเกม เล่นซ้ำเกมเดิมจะนับเฉพาะครั้งที่ทำได้สูงสุด</p>
    <div class="seg" role="tablist">{[['all', 'ทั้งหมด'], ['o', 'เคมีอินทรีย์'], ['g', 'เคมีทั่วไป'], ['ba', 'สนามจำลอง']].map(([v, t]) => <button key={v} role="tab" aria-selected={k === v} onClick={() => setK(v)}>{t}</button>)}</div>
    <Board scope={k} /></main>
}

// ---------- topic ----------
function Topic({ id, tab = 'read' }) {
  const s = useStore(), t = T[id]
  if (!t) return <main class="page"><p>ไม่พบหัวข้อนี้</p><a class="btn" href="#/">กลับหน้าแรก</a></main>
  return <main class={'page topic ' + famOf(id)}>
    <header class="th"><div class="tile big" aria-hidden="true"><span class="fill" style={{ height: progress(s, id) * 100 + '%' }} /><span class="no">{NO[id]}</span><strong>{t.sym}</strong></div><div><h1><Fmt t={t.title} /></h1><p><Fmt t={t.goal} /></p></div></header>
    <nav class="tabs">{[['read', 'เนื้อหาละเอียด'], ['sum', 'สรุป'], ['play', 'ตะลุยโจทย์']].map(([k, n]) => <a key={k} href={`#/t/${id}/${k}`} aria-current={tab === k ? 'page' : undefined}>{n}</a>)}</nav>
    {tab === 'read' ? <Read t={t} /> : tab === 'sum' ? <Sum t={t} /> : <Play t={t} s={s} />}
  </main>
}
function Read({ t }) {
  return <article class="read">
    <details class="toc"><summary>ในบทนี้มี {t.detail.length} หัวข้อ</summary><ol>{t.detail.map((d, i) => <li key={i}><button onClick={() => document.getElementById('s' + i)?.scrollIntoView({ behavior: 'smooth' })}>{d.h}</button></li>)}</ol></details>
    {t.detail.map((d, i) => <section key={i} id={'s' + i}><h2><Fmt t={d.h} /></h2>{d.b.map((b, j) => <Block key={j} b={b} />)}</section>)}
    <div class="end"><button class="btn" onClick={() => { set({ read: { ...get().read, [t.id]: true } }); go(`/t/${t.id}/sum`) }}>อ่านจบแล้ว ไปดูสรุป</button></div>
  </article>
}
function Sum({ t }) {
  const u = t.sum
  return <article class="read sumr">
    <section><h2>ใจความสำคัญ</h2><ul class="pts">{u.points.map((p, i) => <li key={i}><Fmt t={p} /></li>)}</ul></section>
    {u.memo && <p class="memo"><Fmt t={u.memo} /></p>}
    <section><h2>ตารางสรุป</h2><Table head={u.table[0]} rows={u.table[1]} /></section>
    <section><h2>จุดที่พลาดบ่อย</h2><ul class="traps">{u.traps.map((p, i) => <li key={i}><Fmt t={p} /></li>)}</ul></section>
    <div class="end"><button class="btn" onClick={() => { set({ sum: { ...get().sum, [t.id]: true } }); go(`/t/${t.id}/play`) }}>จำได้แล้ว ไปตะลุยโจทย์</button></div>
  </article>
}
function Play({ t, s }) {
  const d = s.drill?.[t.id]
  return <div class="play">
    {(t.id === 'o6' || t.id === 'o7') && <a class="mode warm" href="#/exam/iso/play" style={{ marginBottom: 10 }}><div><b>ติวสอบไอโซเมอร์</b><span>โจทย์ตรงตาม 4 ข้อที่ออกสอบ พร้อมข้อสอบจำลอง</span></div><em>เปิด</em></a>}
    <a class="mode drill" href={`#/play/${t.id}/drill`}><div><b>ฝึกยาว ไม่จำกัดข้อ</b><span>ไม่จับเวลา ข้อที่ผิดจะวนกลับมา {XG[t.id].length || t.gens?.length ? `มีโจทย์เขียนไว้ ${t.quiz.length} ข้อ และสุ่มข้อใหม่ให้เรื่อย ๆ` : ''}</span></div><em>{d ? `ทำแล้ว ${d.n.toLocaleString()} ข้อ` : 'เริ่มฝึก'}</em></a>
    <a class="mode warm" href={`#/play/${t.id}/cards`}><div><b>บัตรคำ</b><span>วอร์มอัปก่อนเล่น พลิกดูคำตอบ ตัวที่ยังจำไม่ได้จะวนกลับมา</span></div><em>ไม่คิดคะแนน</em></a>
    {modesOf(t).map(m => { const v = s.scores[t.id + ':' + m] || 0; return <a key={m} class="mode" href={`#/play/${t.id}/${m}`}><div><b>{MODES[m].name}</b><span>{MODES[m].desc}</span></div><em>{v ? <><strong>{v.toLocaleString()}</strong> / {MODES[m].max.toLocaleString()}</> : 'ยังไม่เคยเล่น'}</em></a> })}
    <h2>อันดับของบทนี้</h2><Board scope={t.id} limit={10} />
  </div>
}

// ---------- game shell ----------
const FREE = { cards: 'บัตรคำ', drill: 'ฝึกยาว' } // modes without a score
function Game({ id, mode }) {
  const s = useStore(), [run, setRun] = useState(0), [res, setRes] = useState(null)
  const boss = mode === 'boss', t = T[id], title = boss ? BOSS[id]?.name : t?.short
  if (!title || (!boss && !FREE[mode] && !modesOf(t).includes(mode))) return <main class="page"><p>ไม่พบเกมนี้</p><a class="btn" href="#/">กลับหน้าแรก</a></main>
  const back = boss ? '#/' : `#/t/${id}/play`
  const G = { quiz: Quiz, alevel: Quiz, boss: Quiz, match: Match, sort: Sort, build: Build, cards: Cards, drill: Drill }[mode]
  return <main class={'page game ' + famOf(id)}>
    <div class="gh"><a href={back} class="x" aria-label="ออกจากเกม">✕</a><b>{title}</b><span>{boss ? '' : FREE[mode] || MODES[mode].name}</span></div>
    {!s.player && !FREE[mode] ? <div class="gate"><h1>ตั้งชื่อก่อนเริ่ม</h1><p>เพื่อบันทึกคะแนนขึ้นอันดับ</p><NameForm /></div>
      : res ? <Result r={res} id={id} mode={mode} back={back} again={() => { setRes(null); setRun(run + 1) }} />
      : <G key={run + id + mode} id={id} mode={mode} done={setRes} back={back} />}
  </main>
}

function App() {
  const r = useRoute(), s = useStore()
  useEffect(() => { flush(); const f = () => flush(); addEventListener('online', f); return () => removeEventListener('online', f) }, [])
  const [a, b, c] = r, inGame = a === 'play' || (a === 'exam' && /^(p\d|mock)$/.test(c || ''))
  return <>
    {!inGame && <header class="top"><a href="#/" class="logo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l11.300 6.500v13L16 29 4.700 22.500v-13z" /><circle cx="16" cy="16" r="5.600" /></svg>เคมีครบหมู่</a><nav><a href="#/" aria-current={!a ? 'page' : undefined}>ตาราง</a><a href="#/rank" aria-current={a === 'rank' ? 'page' : undefined}>อันดับ</a><a href="#/me" aria-current={a === 'me' ? 'page' : undefined}>{s.player ? s.player.name : 'ตั้งชื่อ'}</a></nav></header>}
    {!a ? <Home /> : a === 't' ? <Topic key={b + c} id={b} tab={c} /> : a === 'play' ? <Game key={b + '/' + c} id={b} mode={c} /> : a === 'exam' ? <IsoExam key={c || 'read'} tab={c} /> : a === 'rank' ? <Rank /> : a === 'me' ? <Me /> : <Home />}
  </>
}
render(<App />, document.getElementById('app'))
