import { useState, useEffect } from 'preact/hooks'
import { MODES, modesOf, T } from './topics.js'

const URL_ = 'https://hypjznnewuqpbcpgqtgi.supabase.co/rest/v1/rpc/'
// Publishable key: safe in the browser. Tables are closed; only the five game functions are callable.
const KEY = 'sb_publishable_BhHAqL2QFhK6ACOZlBc00w_XDgO6JnD'
export async function rpc(fn, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000)
  try {
    const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal })
    const j = await r.json().catch(() => null)
    if (!r.ok) throw Object.assign(new Error(j?.message || 'HTTP ' + r.status), { code: j?.message })
    return j
  } finally { clearTimeout(t) }
}

const LS = 'chem-krob-mu'
const blank = { player: null, scores: {}, read: {}, sum: {}, queue: {}, drill: {} }
let S = blank
try { S = { ...blank, ...JSON.parse(localStorage.getItem(LS) || '{}') } } catch { /* private mode: keep in memory */ }
const subs = new Set()
export const get = () => S
export function set(p) { S = { ...S, ...p }; try { localStorage.setItem(LS, JSON.stringify(S)) } catch { /* ignore */ } subs.forEach(f => f(S)) }
export function useStore() { const [s, f] = useState(S); useEffect(() => { subs.add(f); f(S); return () => subs.delete(f) }, []); return s }

const newSecret = () => { const a = crypto.getRandomValues(new Uint8Array(15)); return [...a].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('').replace(/(.{5})/g, '$1-').slice(0, 17) + [...crypto.getRandomValues(new Uint8Array(5))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('') }
export const ERR = { NAME_TAKEN: 'มีคนใช้ชื่อนี้แล้ว ลองเติมเลขหรือเปลี่ยนชื่อ', BAD_NAME: 'ชื่อต้องมี 1–20 ตัวอักษร', NO_PLAYER: 'ไม่พบรหัสนี้ ตรวจตัวอักษรอีกครั้ง' }

export async function saveProfile(name, avatar) {
  name = name.trim().replace(/\s+/g, ' ')
  if (!name || [...name].length > 20) throw new Error(ERR.BAD_NAME)
  const cur = S.player, secret = cur?.secret || newSecret()
  try {
    const p = await rpc(cur?.online ? 'update_player' : 'register_player', cur?.online ? { p_secret: secret, p_name: name, p_avatar: avatar } : { p_name: name, p_avatar: avatar, p_secret: secret })
    set({ player: { ...p, secret, online: true } }); flush()
  } catch (e) {
    if (ERR[e.code]) throw new Error(ERR[e.code])
    // offline: play now, register later
    set({ player: { ...(cur || {}), name, avatar, secret, online: cur?.online || false } })
  }
}
export async function restore(code) {
  try {
    const p = await rpc('get_me', { p_secret: code.trim().toLowerCase() })
    const scores = { ...S.scores }; for (const k in p.scores) scores[k] = Math.max(scores[k] || 0, p.scores[k])
    set({ player: { id: p.id, name: p.name, avatar: p.avatar, secret: code.trim().toLowerCase(), online: true }, scores })
  } catch (e) { throw new Error(ERR[e.code] || 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง') }
}
export function record(topic, mode, score) {
  const k = topic + ':' + mode, prev = S.scores[k] || 0, best = Math.max(prev, score)
  set({ scores: { ...S.scores, [k]: best }, queue: { ...S.queue, [k]: Math.max(S.queue[k] || 0, score) } })
  return { prev, best }
}
let busy = null
export function flush() { return busy ||= doFlush().finally(() => { busy = null }) }
async function doFlush() {
  if (!S.player) return false
  if (!S.player.online) {
    try { const p = await rpc('register_player', { p_name: S.player.name, p_avatar: S.player.avatar, p_secret: S.player.secret }); set({ player: { ...S.player, ...p, online: true } }) } catch { return false }
  }
  for (const k of Object.keys(S.queue)) {
    const [t, m] = k.split(':'), v = S.queue[k]
    try { await rpc('submit_score', { p_secret: S.player.secret, p_topic: t, p_mode: m, p_score: v }) } catch (e) { if (!e.code) return false }
    if (S.queue[k] === v) { const q = { ...S.queue }; delete q[k]; set({ queue: q }) }
  }
  return true
}
export const total = s => Object.values(s.scores).reduce((a, b) => a + b, 0)
// 0..1 : reading 15%, summary 10%, games 75%
export function progress(s, id) {
  const m = modesOf(T[id])
  const g = m.reduce((a, k) => a + Math.min(1, (s.scores[id + ':' + k] || 0) / (MODES[k].max * .75)), 0) / m.length
  return (s.read[id] ? .15 : 0) + (s.sum[id] ? .1 : 0) + g * .75
}
