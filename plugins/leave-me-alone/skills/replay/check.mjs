// Headless check of a replay page. No dependencies: Node 22 or later and any Chrome or chrome-headless-shell.
//   node check.mjs <page.html> <folder for screenshots>
// Plays every scenario to the end, in every view the page has (sequence, flowchart), at 1440 and 390 px, light and dark, saves screenshots, prints what is wrong.
// Exits 1 on a FAIL. A WARN needs a human look. The screenshots still have to be looked at: this measures, it does not judge.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [page, outArg] = process.argv.slice(2)
if (!page || !outArg) { console.error('usage: node check.mjs <page.html> <folder for screenshots>'); process.exit(2) }
const out = resolve(outArg)
mkdirSync(out, { recursive: true })
let failed = false
const fail = m => { failed = true; console.log('FAIL', m) }
const warn = m => console.log('WARN', m)

// ---------- the file itself ----------
const html = readFileSync(page, 'utf8')
const from = html.indexOf('var REPLAY'), to = html.indexOf('END OF DATA', from) // the comment at the top of the file names the marker too
if (from < 0 || to < 0) { console.error('The page has no data block: "var REPLAY" and "END OF DATA" must both be there.'); process.exit(2) }
const data = html.slice(from, to)
const title = html.match(/<title>([^<]*)<\/title>/)?.[1]
const looksPrivate = {
  'an email address': /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi,
  'a uuid': /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  'a long hex id': /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{12,}\b/gi,
  'a key or token': /\b(?:sk|pk|rk)[-_][\w-]{12,}|\bgh[opsu]_\w{20,}|\bAKIA[A-Z0-9]{12,}|\beyJ[\w-]{10,}\.[\w-]+/g,
  'a home folder': /(?:\/home\/|\/Users\/|C:\\Users\\)[\w.-]+/g,
  'an IP address': /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
}
for (const [what, re] of Object.entries(looksPrivate)) for (const m of new Set(data.match(re))) warn(`the data block shows ${what}: ${m}`)
if (/^\s*example: true/m.test(data)) warn('example: true is still set, so the page says that the run is invented')

// ---------- browser ----------
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME
  const cache = join(homedir(), '.cache/puppeteer/chrome-headless-shell')
  if (existsSync(cache)) {
    const version = n => n.match(/\d+/g).map(Number)
    const dirs = readdirSync(cache).filter(n => /-\d[\d.]*$/.test(n)).sort((a, b) => version(b)[0] - version(a)[0])
    for (const dir of dirs) for (const sub of readdirSync(join(cache, dir))) {
      const bin = join(cache, dir, sub, 'chrome-headless-shell')
      if (existsSync(bin)) return bin
    }
  }
  for (const name of ['chromium', 'google-chrome-stable', 'google-chrome', 'chrome']) {
    try { return execFileSync('which', [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch {}
  }
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  if (existsSync(mac)) return mac
  console.error('No Chrome found. Set CHROME to the path of a Chrome or chrome-headless-shell.'); process.exit(2)
}
// The same wrapper that the Artifact tool puts around a page: standards mode, charset, viewport.
const wrapped = join(out, 'wrapped.html')
writeFileSync(wrapped, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<style>:root{color-scheme:light}body{margin:0}[hidden]{display:none!important}</style></head><body>' + html + '</body></html>')
const profile = mkdtempSync(join(tmpdir(), 'replay-check-'))
const chrome = spawn(findChrome(), ['--headless', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'])
const wsUrl = await new Promise((ok, no) => {
  let err = ''
  chrome.stderr.on('data', c => { err += c; const m = err.match(/ws:\/\/\S+/); if (m) ok(m[0]) })
  chrome.on('error', no); chrome.on('exit', () => no(new Error('Chrome stopped: ' + err)))
})
const ws = new WebSocket(wsUrl)
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no })
let n = 0
const waiting = new Map(), errors = []
let onLoad
ws.onmessage = e => {
  const m = JSON.parse(e.data)
  if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.no(new Error(m.error.message)) : w.ok(m.result) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    const text = m.params.args.map(a => a.value ?? a.description ?? '').join(' ')
    if (!text.startsWith('replay data: ')) errors.push(text) // those are printed from the list of problems
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`)
  if (m.method === 'Page.loadEventFired') onLoad?.()
}
let sessionId
const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId })) })
const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const run = async expression => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}
let mouseIn = false
const shot = async (name, full) => {
  if (mouseIn) { // a box under the mouse is shaded, and the shade takes a moment to go
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
    await new Promise(r => setTimeout(r, 350)); mouseIn = false
  }
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, ...(full ? { clip: { x: 0, y: 0, width: full.w, height: full.h, scale: 1 } } : {}) })
  writeFileSync(join(out, name + '.png'), Buffer.from(r.data, 'base64'))
}
const click = async (x, y) => { mouseIn = true; for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }) }
const press = async id => {
  const [x, y] = await run(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
  await click(x, y)
}

// ---------- measured inside the page ----------
const MEASURE = `(() => {
  const bad = [], sc = document.getElementById('dg'), svg = document.querySelector('#dg-body svg'), W = svg.viewBox.baseVal.width
  if (document.documentElement.scrollWidth > innerWidth) bad.push('the page scrolls sideways: ' + document.documentElement.scrollWidth + ' px wide')
  document.querySelectorAll('.lane').forEach(l => { if (l.scrollWidth > l.clientWidth + 1 || l.scrollHeight > l.clientHeight + 1) bad.push('participant name does not fit: ' + l.textContent) })
  const boxes = []
  document.querySelectorAll('.msg').forEach((g, i) => g.querySelectorAll('.mt').forEach(t => {
    const b = t.getBBox()
    if (b.x < 28 || b.x + b.width > W) bad.push('label of step ' + (i + 1) + ' leaves the diagram: ' + t.textContent)
    boxes.push({ i, b })
  }))
  boxes.forEach((p, j) => boxes.slice(j + 1).forEach(q => { if (p.i !== q.i && p.b.x < q.b.x + q.b.width && q.b.x < p.b.x + p.b.width && p.b.y + 3 < q.b.y + q.b.height - 3 && q.b.y + 3 < p.b.y + p.b.height - 3) bad.push('labels of steps ' + (p.i + 1) + ' and ' + (q.i + 1) + ' overlap') }))
  document.querySelectorAll('#panel *').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('the panel cuts off: ' + e.textContent.slice(0, 60)) })
  const now = document.querySelector('.msg.now .hit').getBoundingClientRect(), r = sc.getBoundingClientRect(), top = r.top + document.getElementById('dg-head').offsetHeight
  if (now.top < top - 2 || now.bottom > r.bottom + 2) bad.push('the current step is not in view')
  return bad
})()`
// The flowchart. The arrow lines come from data-p: the corner points, before the corners are rounded.
const MEASURE_FLOW = `(() => {
  const bad = [], sc = document.getElementById('dg'), svg = document.querySelector('#dg-body svg.flow')
  if (!svg) return ['the flowchart is not drawn']
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height, flow = window.REPLAY.flow
  const rect = e => { const b = e.getBBox(); return { l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height } }
  const hit = (p, q, by) => p.l < q.r - by && q.l < p.r - by && p.t < q.b - by && q.t < p.b - by
  const outside = p => p.l < 0 || p.t < 0 || p.r > W || p.b > H
  if (document.documentElement.scrollWidth > innerWidth) bad.push('the page scrolls sideways: ' + document.documentElement.scrollWidth + ' px wide')
  const boxes = [...document.querySelectorAll('#dg-body .fn')].map(g => ({ g, name: flow.boxes[g.dataset.n].id, id: flow.boxes[g.dataset.n].id, r: rect(g.querySelector('.sh')) }))
  if (boxes.length !== flow.boxes.length) bad.push('the flowchart draws ' + boxes.length + ' of ' + flow.boxes.length + ' boxes')
  boxes.forEach((p, i) => {
    if (outside(p.r)) bad.push('box "' + p.name + '" is cut off')
    p.g.querySelectorAll('.nt,.ns').forEach(t => { const q = rect(t); if (q.l < p.r.l + 3 || q.r > p.r.r - 3 || q.t < p.r.t - 1 || q.b > p.r.b + 1) bad.push('the text does not fit in box "' + p.name + '": ' + t.textContent) })
    boxes.slice(i + 1).forEach(q => { if (hit(p.r, q.r, 0)) bad.push('boxes "' + p.name + '" and "' + q.name + '" overlap') })
  })
  const names = flow.arrows.map(a => a.id || a.from + '>' + a.to), lines = []
  document.querySelectorAll('#dg-body .fe').forEach(g => {
    const i = +g.dataset.a, a = flow.arrows[i], p = g.querySelector('.eg').dataset.p.split(' ').map(q => q.split(',').map(Number))
    const from = boxes.find(b => b.id === a.from), to = boxes.find(b => b.id === a.to)
    const near = ([x, y], b) => b && x > b.r.l - 4 && x < b.r.r + 4 && y > b.r.t - 4 && y < b.r.b + 4
    if (!near(p[0], from) || !near(p[p.length - 1], to)) bad.push('arrow "' + names[i] + '" does not touch both of its boxes')
    p.slice(1).forEach((q, k) => lines.push({ i, to: a.to, from: a.from, l: Math.min(p[k][0], q[0]), r: Math.max(p[k][0], q[0]), t: Math.min(p[k][1], q[1]), b: Math.max(p[k][1], q[1]) }))
  })
  names.forEach((n, i) => { if (!lines.some(l => l.i === i)) bad.push('arrow "' + n + '" is not drawn') })
  lines.forEach((p, j) => {
    if (outside(p)) bad.push('arrow "' + names[p.i] + '" is cut off')
    boxes.forEach(b => { if (p.l < b.r.r - 3 && p.r > b.r.l + 3 && p.t < b.r.b - 3 && p.b > b.r.t + 3) bad.push('arrow "' + names[p.i] + '" runs through box "' + b.name + '"') })
    lines.slice(j + 1).forEach(q => {
      if (p.i === q.i || p.to === q.to) return
      const flat = p.t === p.b && q.t === q.b && Math.abs(p.t - q.t) < 5 && Math.min(p.r, q.r) - Math.max(p.l, q.l) > 6
      const tall = p.l === p.r && q.l === q.r && Math.abs(p.l - q.l) < 5 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 6
      if (flat || tall) bad.push('arrows "' + names[p.i] + '" and "' + names[q.i] + '" lie on top of each other: move a box')
    })
  })
  const labels = [...document.querySelectorAll('#dg-body .el')].map(t => ({ i: +t.dataset.l, text: t.textContent, r: rect(t) }))
  const marks = [...document.querySelectorAll('#dg-body .marks > g')].map(g => ({ g, r: rect(g) }))
  labels.forEach((p, j) => {
    const name = 'label "' + p.text + '" of arrow "' + names[p.i] + '"'
    if (outside(p.r)) bad.push(name + ' is cut off')
    boxes.forEach(b => { if (hit(p.r, b.r, 1)) bad.push(name + ' covers box "' + b.name + '"') })
    marks.forEach(m => { if (hit(p.r, m.r, 1)) bad.push(name + ' covers a number') })
    lines.forEach(l => { if (l.l < p.r.r - 1 && l.r > p.r.l + 1 && l.t < p.r.b - 2 && l.b > p.r.t + 2) bad.push('arrow "' + names[l.i] + '" runs through ' + name) })
    labels.slice(j + 1).forEach(q => { if (p.i !== q.i && hit(p.r, q.r, 2)) bad.push(name + ' overlaps label "' + q.text + '"') })
  })
  marks.forEach(m => { if (outside(m.r)) bad.push('a number on a box is cut off') })
  document.querySelectorAll('#panel *').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('the panel cuts off: ' + e.textContent.slice(0, 60)) })
  const box = document.querySelector('#dg-body .fn.now .sh'), arrow = document.querySelector('#dg-body .fe.now .eg'), at = box || arrow
  if (!at) bad.push('nothing is lit at step ' + (window.__replay.state().idx + 1))
  else {
    const now = at.getBoundingClientRect(), r = sc.getBoundingClientRect()
    if (box ? now.top < r.top - 2 || now.bottom > r.bottom + 2 || now.left < r.left - 2 || now.right > r.right + 2 : now.top > r.bottom || now.bottom < r.top || now.left > r.right || now.right < r.left) bad.push('the current box is not in view')
  }
  return bad
})()`
// Plays to the end and samples the scroll position at every frame. A smooth scroll moves in many small jumps.
const PLAY = ms => `new Promise(done => {
  const sc = document.getElementById('dg'), P = window.__replay, seen = new Set(); let last = sc.scrollTop, moves = 0, scrolls = 0, jump = 0, calm = 9, frames = 0
  const t0 = performance.now(), log = P.state().shown; if (log) log.length = 0
  P.pace(${ms}); P.play()
  const tick = () => {
    const y = sc.scrollTop, s = P.state(); seen.add(s.idx); frames++
    if (y !== last) { moves++; if (calm > 5) scrolls++; jump = Math.max(jump, Math.abs(y - last)); last = y; calm = 0 } else calm++
    if (!s.playing && calm > 40) done({ end: s.idx === s.n - 1, seen: log ? new Set(log).size : seen.size, fps: Math.round(frames / (performance.now() - t0) * 1000), n: s.n, moves, scrolls, jump: Math.round(jump) })
    else requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})`

try {
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ['light', 'dark']) {
    const at = `${w}px ${theme}`
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'no-preference' }] })
    const loaded = new Promise(ok => { onLoad = ok })
    await send('Page.navigate', { url: pathToFileURL(wrapped).href })
    await loaded
    await run('document.fonts.ready.then(() => new Promise(r => setTimeout(r, 200)))')
    const first = w === 1440 && theme === 'light'
    if (first) {
      const s = await run('({ problems: window.__replay?.problems ?? ["the engine did not start"], title: window.REPLAY?.title })')
      s.problems.forEach(fail)
      if (s.title !== title) fail(`<title> says "${title}" and REPLAY.title says "${s.title}"`)
    }
    if (!await run('!!window.__replay?.state')) { await shot(`${w}-${theme}-broken`); continue }
    if (first) { // real input: the Play button, the slider, a key
      await press('scrub')
      const half = await run('window.__replay.state()')
      if (Math.abs(half.idx - (half.n - 1) / 2) > 1) fail(`the slider does not move the run: a click in its middle shows step ${half.idx + 1} of ${half.n}`)
      await run('document.activeElement.blur(); window.__replay.go(0); new Promise(r => setTimeout(r, 900))')
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
      if (await run('window.__replay.state().idx') !== 1) fail('the right arrow key does not move one step')
      await press('b-play')
      if (!await run('window.__replay.state().playing')) fail('the Play button does not start the run')
      await run('window.__replay.stop()')
    }
    const { scenarios, views = ['sequence'] } = await run('window.__replay.state()')
    if (first && views.length > 1) { // the switch, with real clicks: the step must stay
      await run('window.__replay.go(2)')
      for (const v of [views[1], views[0]]) {
        await press('view-' + v)
        const s = await run('window.__replay.state()')
        if (s.view !== v || s.idx !== 2) fail(`the switch to ${v} shows the view ${s.view} at step ${s.idx + 1}, not at step 3`)
      }
    }
    for (const view of views) for (let k = 0; k < scenarios; k++) {
      const flow = view === 'flow', measure = flow ? MEASURE_FLOW : MEASURE, who = `${at}, ${views.length > 1 || flow ? view + ', ' : ''}scenario ${k + 1}`
      if (views.length > 1) await run(`window.__replay.view('${view}')`)
      await run(`window.__replay.scenario(${k}); scrollTo(0, 0)`)
      const name = `${w}-${theme}-${flow ? 'flow-' : ''}${k + 1}`
      if (k === 0) await shot(name + '-start')
      const played = await run(PLAY(first ? 1200 : 400))
      if (!played.end || played.seen !== played.n) fail(`${who}: played ${played.seen} of ${played.n} steps`)
      if (first && !played.scrolls) console.log(`skip ${who}: smooth scrolling was not tested, because the whole picture fits and nothing scrolled`)
      if (first && played.scrolls) {
        // Scrolling without animation moves in 1 frame and must fail. A short smooth scroll on a busy machine can take only 3.
        const frames = Math.round(played.moves / played.scrolls)
        if (frames >= 3) console.log(`ok   ${who}: smooth scrolling, about ${frames} frames for each of ${played.scrolls} scrolls, biggest move ${played.jump} px`)
        else if (played.fps < 30) warn(`${who}: this machine is busy (${played.fps} frames a second), so the smooth-scroll test was skipped. Run the check again later`)
        else fail(`${who}: the diagram jumps instead of scrolling (${frames} frames for each scroll)`)
      }
      const bad = new Set(await run(measure))
      await new Promise(r => setTimeout(r, 700))
      await shot(name + '-end')
      for (let i = 0; i < played.n; i++) {
        await run(`window.__replay.go(${i}); new Promise(r => requestAnimationFrame(r))`)
        for (const b of await run(measure)) bad.add(b)
        if (i === Math.floor(played.n / 2)) { await new Promise(r => setTimeout(r, 700)); await shot(name + '-middle') }
      }
      if (flow && first) { // a real click on each box that is in view: it opens a step of that box, or says that this run does not come here
        await run('window.__replay.go(0); new Promise(r => setTimeout(r, 300))')
        const count = await run('window.REPLAY.flow.boxes.length')
        for (let i = 0; i < count; i++) {
          const spot = await run(`(() => { const r = document.querySelector('#dg-body .fn[data-n="${i}"] .sh').getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return document.elementFromPoint(x, y)?.closest('.fn')?.dataset.n === '${i}' ? [x, y] : null })()`)
          if (!spot) continue
          await click(...spot)
          if (!await run(`!!document.querySelector('#panel .peek') || !!document.querySelector('#dg-body .fn.now[data-n="${i}"], #dg-body .fn.past[data-n="${i}"]')`)) fail(`${who}: a click on box ${i + 1} does nothing`)
        }
      }
      if (w < 500) { // last, because a full-page capture moves the scroll position
        await run(`window.__replay.go(${played.n - 1}); scrollTo(0, 0); new Promise(r => setTimeout(r, 500))`)
        await shot(name + '-full', await run('({ w: innerWidth, h: document.documentElement.scrollHeight })'))
      }
      bad.forEach(b => fail(`${who}: ${b}`))
      if (!bad.size) console.log(`ok   ${who}: ${played.n} steps, nothing overflows`)
    }
    if (first && views.includes('flow')) { // nothing may move when the reader asked for less motion
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
      const moved = await run(`(async () => { const P = window.__replay; P.view('flow'); P.scenario(0); P.pace(150); P.play(); let m = 0
        for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, 60)); m += document.querySelectorAll('#dg-body .dot').length } P.stop(); return m })()`)
      if (moved) fail('the flowchart still moves when the reader asked for reduced motion')
    }
  }
  new Set(errors).forEach(e => fail('page error: ' + e))
} finally {
  ws.close(); chrome.kill()
  await new Promise(r => setTimeout(r, 300))
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`${failed ? 'FAILED' : 'PASSED'}. Now look at the screenshots in ${out}`)
process.exit(failed ? 1 : 0)
