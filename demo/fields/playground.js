// The field playground: a description edited, compiled by the build tool's C++ (fields.wasm) to WGSL as it is typed, rendered by
// WebGPU. Presets by name; ?preset=<name> opens one (the documentation embeds it so); ?only=<name> shows just that one.
import { createFields } from '../fields.js?v=1b8841355f'

const PRESETS = {
  noise: { field: 'noise', scale: 40 },
  fbm: { field: 'ramp', of: { field: 'fbm', octaves: 6, scale: 70 }, stops: [[-0.7, '#0e1a22'], [0, '#3d6a85'], [0.7, '#d9ecf5']] },
  turbulence: { field: 'ramp', of: { field: 'turbulence', octaves: 6, scale: 60 }, stops: [[0, '#1a1410'], [0.5, '#a0603a'], [1.1, '#f3dcc0']] },
  cellular: { field: 'ramp', of: { field: 'cellular', return: 'f2-f1', scale: 36 }, stops: [[0, '#101418'], [0.08, '#e9eef2'], [0.5, '#5a6f80']] },
  warp: { field: 'ramp', of: { field: 'warp', of: { field: 'fbm', octaves: 5 }, by: { field: 'fbm', octaves: 4 }, amount: 1.6, scale: 90 }, stops: [[-0.8, '#1d1230'], [0, '#6b3fa0'], [0.8, '#f2d7ff']] },
  marble: {
    field: 'code', lang: 'js', params: { base: '#e2e1dd', vein: '#3f4145', k: 7, amp: 5.5 },
    source: `// white marble: veins where a sine, bent by turbulence, peaks
export default (p, u) => {
  const t = turbulence(p.x / 80, p.y / 80, p.z, 6)
  const v = Math.pow(0.5 + 0.5 * Math.sin(u.k * p.x / 80 + u.amp * t), 14)
  return mix(u.base, u.vein, v)
}`
  },
  wood: {
    field: 'code', lang: 'js', params: { light: '#7a4a28', dark: '#2a160b' },
    source: `// walnut: rings warped by noise, darker figure and pores
const rings = (c, w) => 0.5 + 0.5 * Math.sin(c * 1.6 + 7 * w)
export default (p, u) => {
  const w = fbm(p.x / 140, p.y / 9, p.z, 4)
  const figure = 0.5 + 0.5 * noise(p.x / 60, p.y / 25, p.z)
  const pores = clamp(noise(p.x / 1.4, p.y * 2.5, 0) * 3 - 1.6, 0, 1)
  const k = clamp(0.55 * Math.pow(rings(p.y, w), 3) + 0.35 * figure + 0.25 * pores, 0, 1)
  return mix(u.light, u.dark, k)
}`
  },
  wgsl: {
    field: 'code', lang: 'wgsl', params: { a: '#ff5a36', b: '#2b59ff' },
    source: `// WGSL, as written: a field's function of its point
fn field(p: vec3f) -> vec4f {
  let r = length(fract(p.xy / 48.0) - vec2f(0.5));
  return mix(u.a, u.b, smoothstep(0.2, 0.22, r + 0.05 * noise(p.x / 20.0, p.y / 20.0, p.z)));
}`
  }
}

const q = new URLSearchParams(location.search), only = q.get('only'), first = only || q.get('preset') || 'marble'
const src = document.getElementById('src'), code = document.getElementById('code'), codeLab = document.getElementById('codeLab'), msg = document.getElementById('msg'), cv = document.getElementById('out'), bar = document.getElementById('presets')
const zr = document.getElementById('z'), zv = document.getElementById('zv')
const say = (t, err) => { msg.textContent = t; msg.classList.toggle('err', !!err) }

for (const name of Object.keys(PRESETS)) {
  if (only && name !== only) continue
  const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', String(name === first))
  b.addEventListener('click', () => { for (const x of bar.children) x.setAttribute('aria-pressed', String(x === b)); show(name) })
  bar.append(b)
}
// (the source shown: a description as JSON - author code's source in its own editor, as its lines; joined again to run)
function show (name) {
  const d = structuredClone(PRESETS[name]), has = typeof d.source === 'string'
  code.hidden = codeLab.hidden = !has; code.value = has ? d.source : ''; if (has) delete d.source
  src.value = JSON.stringify(d, null, 2); run()
}
const description = () => { const d = JSON.parse(src.value); if (!code.hidden) d.source = code.value; return d }

const F = await createFields().catch((e) => { say(String(e), true); return null })
if (!F) say('This browser does not let pages use the GPU: fields run on the GPU (the specification has no slower fallback).', true)
let pending = 0, busy = false
async function run () {
  if (!F) return
  const mine = ++pending; if (busy) return; busy = true
  try {
    let d; try { d = description() } catch (e) { say('Not JSON: ' + e.message, true); return }
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(8, Math.round(cv.clientWidth * dpr)), h = Math.max(8, Math.round(cv.clientHeight * dpr))
    const t0 = performance.now(), z = +zr.value
    const img = await F.render(d, w, h, { x0: 0, y0: 0, step: 1 / dpr, z0: z })
    if (img.error) { say(img.error, true); return }
    cv.width = w; cv.height = h; cv.getContext('2d').putImageData(img, 0, 0)
    say(`compiled and rendered ${w} × ${h} in ${(performance.now() - t0).toFixed(1)} ms`)
  } finally { busy = false; if (mine !== pending) run() }
}
src.addEventListener('input', run); code.addEventListener('input', run); zr.addEventListener('input', () => { zv.textContent = (+zr.value).toFixed(2); run() })
new ResizeObserver(() => run()).observe(cv)
show(first)
