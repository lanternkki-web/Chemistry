// Text markup used in the lesson files:
//   $H2SO4$ chemistry mode (digits after a letter/bracket become subscripts)
//   **bold**, _{sub}, ^{sup}
// Thai technical words the browser tends to break in the middle of
const KEEP = 'สเตอริโอไอโซเมอร์|อิแนนทิโอเมอร์|ไดแอสเตอริโอเมอร์|ไอโซเมอร์|คอนฟอร์เมชัน|คอนฟอร์เมอร์|คอนฟิกูเรชัน|ไฮบริดออร์บิทัล|ออร์บิทัล|ไฮบริไดเซชัน|ไฮบริไดซ์|สารอนินทรีย์|อนินทรีย์|สารอินทรีย์|จำนวน|ไซโคลแอลเคน|ไซโคลแอลคีน|ไซโคลเฮกเซน|ไซโคลเฮกซีน|แอลดีไฮด์|แอลกอฮอล์|แอลเคน|แอลคีน|แอลไคน์|คาร์บอกซิลิก|คาร์บอกซิล|คาร์บอนิล|เอสเทอริฟิเคชัน|เอสเทอร์|อีเทอร์|อะโรมาติก|เอไมด์|เอมีน|คีโตน|พอลิเมอไรเซชัน|โคพอลิเมอร์|พอลิเมอร์|มอนอเมอร์|ไฮโดรคาร์บอน|ไฮโดรเจน|ไนโตรเจน|ออกซิเจน|คาร์บอน|อิเล็กตรอน|ออกซิเดชัน|รีดักชัน|ออกซิไดส์|รีดิวซ์|ไอออไนเซชัน|อิเล็กโทรเนกาติวิตี|เลอชาเตอลิเอ|มาร์คอฟนิคอฟ|อินดิเคเตอร์|ฟีนอล์ฟทาลีน|บัฟเฟอร์|เอนทาลปี|โมเลกุล|โมลาริตี|โมแลลิตี|เวเลนซ์|โคเวเลนต์|อิเล็กโทรไลต์|อิเล็กโทรลิซิส|กัลวานิก|แคโทด|แอโนด|สัมประสิทธิ์|ไฮโดรลิซิส|สะปอนนิฟิเคชัน|เทอร์มอพลาสติก|เทอร์มอเซต|โพรเจกชัน'
const RE = new RegExp('(' + KEEP + ')', 'g')
const words = (t, k) => typeof t !== 'string' ? t : t.split(RE).map((w, i) => i % 2 ? <span class="nb" key={k + i}>{w}</span> : w)
function supsub(s, key) {
  const out = []; const re = /([_^])\{([^}]*)\}/g; let i = 0, m
  while ((m = re.exec(s))) {
    if (m.index > i) out.push(words(s.slice(i, m.index), key + 'w' + i))
    out.push(m[1] === '_' ? <sub key={key + m.index}>{m[2]}</sub> : <sup key={key + m.index}>{m[2]}</sup>)
    i = re.lastIndex
  }
  if (i < s.length) out.push(words(s.slice(i), key + 'w' + i))
  return out
}
export function chem(s) {
  const t = s
    .replace(/\s*<=>\s*/g, ' ⇌ ').replace(/\s*->\s*/g, ' → ')
    .replace(/\^([0-9]*[+\-−]|[0-9]+)/g, (_, x) => `^{${x.replace('-', '−')}}`)
    .replace(/([A-Za-z)\]])(\d+)/g, (m, a, d) => `${a}_{${d}}`)
  // undo subscripts created inside ^{ } groups
  return t.replace(/\^\{([^}]*?)_\{(\d+)\}/g, '^{$1$2')
}
export default function Fmt({ t }) {
  if (t == null) return null
  // long compound words may break at a sensible place
  const parts = String(t).split(/(\$[^$]+\$)/)
  return parts.map((p, i) => {
    if (p[0] === '$' && p.length > 2) return <span class="chem" key={i}>{supsub(chem(p.slice(1, -1)), i + 'c')}</span>
    return p.split(/(\*\*[^*]+\*\*)/).map((q, j) => q.startsWith('**')
      ? <b key={i + '-' + j}>{supsub(q.slice(2, -2), 'b' + j)}</b> : supsub(q, 'n' + i + j))
  })
}
