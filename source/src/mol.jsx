import { useEffect, useRef } from 'preact/hooks'
import A from './data/mols-a.json'
import B from './data/mols-b.json'
import D3 from './data/mols3d.json'

export const MOL = { ...A, ...B }
export { D3 }
export const nameOf = id => (MOL[id].n || MOL[id].th || id).replace(/\|/g, '')
export const formulaOf = id => MOL[id].f.replace(/([+-]\d*)$/, '')

const INK = { O: '#d02c3f', N: '#2b55d4', Cl: '#12813f', F: '#0d8a86', Br: '#9a4316', I: '#6a35a8', S: '#9a7400', P: '#c25a00' }

// ---- 2D skeletal formula ----
export function Mol2D({ id, m: raw, hi = [], tap, w = 220, h = 150, label, max = 30 }) {
  const m = raw || MOL[id]
  if (!m) return <em>{id}?</em>
  const xs = m.a.map(a => a[1]), ys = m.a.map(a => a[2])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const pad = 26
  const k = Math.min((w - pad * 2) / Math.max(x1 - x0, .01), (h - pad * 2) / Math.max(y1 - y0, .01), max)
  const X = x => w / 2 + (x - (x0 + x1) / 2) * k, Y = y => h / 2 + (y - (y0 + y1) / 2) * k
  const fs = Math.max(11, Math.min(15, k * .5))
  const nb = m.a.map(() => [])
  m.b.forEach(b => { nb[b[0]].push(b[1]); nb[b[1]].push(b[0]) })
  const shown = m.a.map((a, i) => a[0] !== 'C' || nb[i].length === 0)
  const lines = []
  m.b.forEach((b, bi) => {
    const [i, j, o, x] = b
    let ax = X(m.a[i][1]), ay = Y(m.a[i][2]), bx = X(m.a[j][1]), by = Y(m.a[j][2])
    const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L
    const gap = a => (a[0].length > 1 ? fs * .78 : fs * .66)
    if (shown[i]) { ax += ux * gap(m.a[i]); ay += uy * gap(m.a[i]) }
    if (shown[j]) { bx -= ux * gap(m.a[j]); by -= uy * gap(m.a[j]) }
    const px = -uy, py = ux, d = Math.max(3.4, k * .13)
    const ln = (s, t = 0, key = '') => <line key={bi + key} x1={ax + px * s + ux * t} y1={ay + py * s + uy * t} x2={bx + px * s - ux * t} y2={by + py * s - uy * t} />
    if (o === 1 && x === 1) lines.push(<polygon key={bi} points={`${ax},${ay} ${bx + px * 4},${by + py * 4} ${bx - px * 4},${by - py * 4}`} fill="currentColor" stroke="none" />)
    else if (o === 1 && x === 2) {
      const n = 6
      for (let q = 1; q <= n; q++) { const f = q / n, hw = 4.2 * f; lines.push(<line key={bi + 'h' + q} x1={ax + (bx - ax) * f + px * hw} y1={ay + (by - ay) * f + py * hw} x2={ax + (bx - ax) * f - px * hw} y2={ay + (by - ay) * f - py * hw} />) }
    } else if (o === 1) lines.push(ln(0))
    else if (o === 3) lines.push(ln(0, 0, 'a'), ln(d, k * .06, 'b'), ln(-d, k * .06, 'c'))
    else if (x === 0) lines.push(ln(d / 2, 0, 'a'), ln(-d / 2, 0, 'b'))
    else {
      // y axis is flipped on screen, data side is already in screen space
      const ti = shown[i] ? 0 : k * .12, tj = shown[j] ? 0 : k * .12, s = d * x
      lines.push(ln(0, 0, 'a'), <line key={bi + 'b'} x1={ax + px * s + ux * ti} y1={ay + py * s + uy * ti} x2={bx + px * s - ux * tj} y2={by + py * s - uy * tj} />)
    }
  })
  const labels = m.a.map((a, i) => {
    if (!shown[i]) return null
    const [el, x, y, nH, ch] = a
    const cx = X(x), cy = Y(y)
    const dx = nb[i].reduce((s, j) => s + m.a[j][1] - x, 0), dy = nb[i].reduce((s, j) => s + m.a[j][2] - y, 0)
    const fill = INK[el] || 'currentColor'
    const H = nH ? <>H{nH > 1 && <tspan font-size={fs * .72} dy={fs * .22}>{nH}</tspan>}</> : null
    const chg = ch ? <tspan font-size={fs * .75} dy={-fs * .35}>{ch > 0 ? '+' : '−'}</tspan> : null
    const st = { fontSize: fs, fontWeight: 600, fill }
    if (nH && nb[i].length >= 2 && Math.abs(dx) < Math.abs(dy) + .4) {
      const up = dy > 0
      return <g key={'l' + i} style={st} text-anchor="middle"><text x={cx} y={cy + fs * .36}>{el}</text><text x={cx} y={cy + (up ? -fs * .55 : fs * 1.28)}>H</text></g>
    }
    const half = el.length > 1 ? fs * .62 : fs * .37
    if (nH && dx > .15) return <text key={'l' + i} x={cx + half} y={cy + fs * .36} style={st} text-anchor="end">H{nH > 1 && <tspan font-size={fs * .72} dy={fs * .22}>{nH}</tspan>}<tspan dy={nH > 1 ? -fs * .22 : 0}>{el}</tspan></text>
    return <text key={'l' + i} x={cx - half} y={cy + fs * .36} style={st} text-anchor="start">{el}{H}{chg}</text>
  })
  return (
    <svg class="mol" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label || 'สูตรโครงสร้างของโมเลกุล'}>
      {hi.map(i => <circle key={'c' + i} cx={X(m.a[i][1])} cy={Y(m.a[i][2])} r={Math.max(11, k * .36)} class="hi" />)}
      <g stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{lines}</g>
      {labels}
      {tap && m.a.map((a, i) => a[0] === 'C' && <circle key={'t' + i} cx={X(a[1])} cy={Y(a[2])} r={Math.max(9, k * .42)} class={'tap ' + tap.cls(i)} role="button" tabIndex={tap.off ? -1 : 0} aria-pressed={tap.on.includes(i)} aria-label={'คาร์บอนตำแหน่งที่ ' + (i + 1)} onClick={() => tap.off || tap.pick(i)} onKeyDown={e => { if (!tap.off && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap.pick(i) } }} />)}
    </svg>
  )
}

// ---- 3D ball and stick on a canvas, drag to rotate ----
const CPK = { H: ['#ffffff', '#aebcc4'], C: ['#77848f', '#26313b'], O: ['#ff8b8b', '#c21d30'], N: ['#8aa7ff', '#2143b8'], F: ['#8ff0dd', '#0d8a78'], Cl: ['#8fe6a4', '#1a8a43'], S: ['#ffe27a', '#c79a00'], P: ['#ffc27a', '#d06a00'], B: ['#ffc9b0', '#d1734a'], Be: ['#d6f59a', '#7da61e'], Na: ['#cbb2ff', '#7347c9'] }
const R = { H: .32, C: .46, O: .45, N: .45, F: .42, Cl: .6, S: .6, P: .6, B: .48, Be: .5, Na: .6 }
export function Mol3D({ id, h = 220, spin = true, label }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, m = D3[id]
    if (!cv || !m) return
    const g = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let rx = -.35, ry = .5, drag = null, auto = spin && !still, vis = false, raf = 0, W = 0
    const size = () => { W = cv.clientWidth; cv.width = W * dpr; cv.height = h * dpr; draw() }
    const rad = Math.max(...m.a.map(a => Math.hypot(a[1], a[2], a[3]) + (R[a[0]] || .5)))
    function draw() {
      if (!W) return
      const s = Math.min(W, h) * .46 / rad
      const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry)
      const P = m.a.map(a => {
        const x = a[1] * cy + a[3] * sy, z = -a[1] * sy + a[3] * cy
        const y = a[2] * cx - z * sx, z2 = a[2] * sx + z * cx, p = 1 + z2 / (rad * 7)
        return { x: W / 2 + x * s * p, y: h / 2 - y * s * p, z: z2, p, e: a[0] }
      })
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, h)
      const items = P.map((a, i) => ({ z: a.z, i }))
      m.b.forEach(b => items.push({ z: (P[b[0]].z + P[b[1]].z) / 2 - .05, b }))
      items.sort((a, b) => a.z - b.z)
      g.lineCap = 'round'
      for (const it of items) {
        if (it.b) {
          const [i, j, o] = it.b, a = P[i], b = P[j], L = Math.hypot(b.x - a.x, b.y - a.y) || 1
          const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, w = s * (o > 1 ? .1 : .17), gap = s * .19
          for (let q = 0; q < o; q++) {
            const d = (q - (o - 1) / 2) * gap
            for (const [c, wd] of [['#7d8b96', w], ['#dfe7ec', w * .42]]) { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); g.moveTo(a.x + nx * d, a.y + ny * d); g.lineTo(b.x + nx * d, b.y + ny * d); g.stroke() }
          }
        } else {
          const a = P[it.i], r = (R[a.e] || .5) * s * a.p, c = CPK[a.e] || ['#ddd', '#888']
          const gr = g.createRadialGradient(a.x - r * .35, a.y - r * .4, r * .1, a.x, a.y, r)
          gr.addColorStop(0, '#fff'); gr.addColorStop(.35, c[0]); gr.addColorStop(1, c[1])
          g.fillStyle = gr; g.beginPath(); g.arc(a.x, a.y, r, 0, 7); g.fill()
        }
      }
    }
    const tick = () => { if (!vis) { raf = 0; return } if (auto) { ry += .009; draw() } raf = auto || drag ? requestAnimationFrame(tick) : 0 }
    const go = () => { if (!raf) raf = requestAnimationFrame(tick) }
    const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) go() }); io.observe(cv)
    const down = e => { drag = [e.clientX, e.clientY]; auto = false; cv.setPointerCapture?.(e.pointerId) }
    const move = e => { if (!drag) return; ry += (e.clientX - drag[0]) * .011; rx -= (e.clientY - drag[1]) * .011; drag = [e.clientX, e.clientY]; draw() }
    const up = () => { drag = null }
    const key = e => { const d = { ArrowLeft: [0, -.2], ArrowRight: [0, .2], ArrowUp: [.2, 0], ArrowDown: [-.2, 0] }[e.key]; if (d) { e.preventDefault(); auto = false; rx += d[0]; ry += d[1]; draw() } }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('keydown', key)
    const ro = new ResizeObserver(size); ro.observe(cv); size()
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect() }
  }, [id, h])
  return <canvas ref={ref} class="mol3d" style={{ height: h }} tabIndex={0} role="img" aria-label={(label || 'แบบจำลองโมเลกุล 3 มิติ') + ' ลากเพื่อหมุน'} />
}
