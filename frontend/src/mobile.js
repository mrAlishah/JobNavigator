// The phone layout's behaviour (fork-owned; the styles are in mobile.css).
//
// Everything here works from outside the React tree, on class names and attributes,
// so main.jsx's import is the only line this feature adds to an upstream file.
//
//   <html data-nav="open">      the rail is open as a drawer
//   <html data-pane="detail">   Jobs/Applications show the open row, not the list
//   <html data-view="other">    the middle button's view is on (VIEWS below)
//
// Opening a row adds a history entry, so the phone's own back button returns to the list.
import './mobile.css'

const PHONE = '(max-width: 767px)'
const STORE = 'jobnavigator_mobile_detail'

// The middle button, by screen: what it brings, and what it says once that is showing.
const VIEWS = [
  [/\/feed\/?$/, 'Filters', 'Filters'],                              // the whole filter bar
  [/\/settings\/?$/, 'Sections', 'Sections'],                       // the section list
  [/\/persona\/?$/, 'Autofill', 'Résumé'],                          // the second column
  [/\/cover-letters\/?$/, 'Generate', 'Letters'],                   // the form beside the list
  [/\/(?:resumes|cover-letters)\/[^/]+$/, 'Preview', 'Edit'],       // the page beside the form
]

const html = document.documentElement
const isPhone = () => !!window.matchMedia?.(PHONE).matches
const toggle = (key, value, on) => { if (on) html.dataset[key] = value; else delete html.dataset[key] }
const inDetail = () => html.dataset.pane === 'detail'

// ── history ─────────────────────────────────────────────────────────────────
// Which history entries show a detail pane, keyed by React Router's `idx`: a number for
// one added here (history.length at the time; the list is one step back) or 'link' for a
// page opened on a job. Kept for the tab's life, because a phone reloads a tab it had
// put to sleep.
const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || {} } catch { return {} } }
const entries = read()
const idx = () => window.history.state?.idx ?? 0
const mark = (kind) => {
  if (kind) entries[idx()] = kind; else delete entries[idx()]
  try { sessionStorage.setItem(STORE, JSON.stringify(entries)) } catch { /* private mode: a reload then shows the list */ }
}

// The Feed names its open job in the URL. Applications does not, so a return to that
// screen starts at its list.
const namesJob = () => /\/feed\/?$/.test(location.pathname) && new URLSearchParams(location.search).has('job')

let path = location.pathname
let url = location.href
const push = window.history.pushState.bind(window.history)

function routed(kind) {
  if (location.pathname !== path) {
    path = location.pathname
    toggle('nav'); toggle('view')
    if (kind !== 'pop') mark(namesJob() ? 'link' : null)
    toggle('pane', 'detail', namesJob() && !!entries[idx()])
  } else if (kind === 'push') mark(inDetail() ? window.history.length : null)   // a link from one job to another
  url = location.href
  paint()
}
for (const [name, kind] of [['pushState', 'push'], ['replaceState', 'replace']]) {
  const original = window.history[name].bind(window.history)
  window.history[name] = (...args) => { original(...args); routed(kind) }
}
// capture: before the router's own listener
window.addEventListener('popstate', () => {
  if (location.pathname !== path) { routed('pop'); return }
  const detail = !!entries[idx()]
  // Back to the list: the entry still names the job that was open before. Give it the
  // current one, or the router would tell the Feed to reopen the old job.
  if (!detail && inDetail() && isPhone()) window.history.replaceState(window.history.state, '', url)
  toggle('pane', 'detail', detail)
  url = location.href
}, true)

function openDetail() {
  if (inDetail()) return
  push({ ...window.history.state, idx: idx() + 1 }, '')
  mark(window.history.length)
  toggle('pane', 'detail', true)
}
const showList = () => { mark(null); toggle('pane') }
function back() {
  const here = idx()
  if (typeof entries[here] !== 'number') { showList(); return }
  // A posting that moved on inside its frame put entries of its own on top of ours, and
  // stepping through those changes nothing on this page: step until ours is left.
  let steps = 1 + Math.min(5, Math.max(0, window.history.length - entries[here]))
  const step = () => {
    if (idx() !== here) return
    if (!steps--) { showList(); return }
    window.history.back()
    setTimeout(step, 300)
  }
  step()
}

// Opened from a link that names a job (a digest, another device): show that job. The
// Feed also keeps the URL in step by itself, so on a reload only the marks count.
if (namesJob() && performance.getEntriesByType?.('navigation')[0]?.type === 'navigate' && !entries[idx()]) mark('link')
toggle('pane', 'detail', namesJob() && !!entries[idx()])

// ── bottom bar ──────────────────────────────────────────────────────────────
const make = (tag, id, props = {}) => Object.assign(document.createElement(tag), { id, ...props })
const button = (id, text, onclick) => make('button', id, { type: 'button', textContent: text, onclick })

const menu = button('jnm-menu', '☰ Menu', () => {
  const open = html.dataset.nav !== 'open'
  // a rail left as an icon strip has no labels to show
  if (open) document.querySelector('.v2-rail[data-open="false"] [title="Expand navigation"]')?.click()
  toggle('nav', 'open', open)
})
const view = button('jnm-view', '', () => toggle('view', 'other', html.dataset.view !== 'other'))
const bar = make('nav', 'jnm-bar', { className: 'jn-v2' })
bar.setAttribute('aria-label', 'Phone navigation')
bar.append(menu, view, button('jnm-back', '‹ Back', back))
const scrim = make('div', 'jnm-scrim', { onclick: () => toggle('nav') })
document.body.append(scrim, bar)

// The bar sits outside the shell, so it takes the theme and its own state from <html>.
function paint() {
  for (const key of ['theme', 'appearance']) if (html.dataset[key]) bar.dataset[key] = html.dataset[key]
  menu.setAttribute('aria-expanded', html.dataset.nav === 'open')
  const other = html.dataset.view === 'other'
  const labels = VIEWS.find(([route]) => route.test(location.pathname))
  view.hidden = !labels || inDetail()
  view.textContent = labels ? labels[other ? 2 : 1] : ''
  view.setAttribute('aria-pressed', other)
}
new MutationObserver(paint).observe(html, { attributes: true })
paint()

document.addEventListener('click', (e) => {
  if (!isPhone() || !(e.target instanceof Element)) return
  if (e.target.closest('.v2-railitem')) toggle('nav')
  if (e.target.closest('main .v2-anchor')) toggle('view')   // a Settings section was picked
  // a control inside a row does its own job; ⇧/Ctrl pick rows
  if (e.target.closest('a, button, .v2-rail-col, .v2-bdc') || e.shiftKey || e.ctrlKey || e.metaKey) return
  if (e.target.closest('main [data-row], main .v2-arow')) openDetail()
})
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle('nav') })

// ── PDF preview ─────────────────────────────────────────────────────────────
// The editors show their PDF in a frame, which a phone leaves empty. The pages are drawn
// beside it instead: when Preview is opened, and again when the editor has a new file.
const pages = make('div', 'jnm-pdf')
let drawn = null
async function preview() {
  const frame = isPhone() && document.querySelector('iframe[title="pdf"], iframe[title="cover letter preview"]')
  if (!frame) { if (drawn) { drawn = null; pages.remove(); pages.replaceChildren() } return }
  if (frame.src === drawn || html.dataset.view !== 'other') return
  const file = drawn = frame.src
  if (frame.nextSibling !== pages) { pages.replaceChildren('Rendering the preview…'); frame.after(pages) }
  try {
    const { drawPdf } = await import('./mobilePdf')
    const canvases = await drawPdf(file, pages.clientWidth - 20)
    if (drawn === file) pages.replaceChildren(...canvases)
  } catch (e) {
    console.error('pdf preview', e)
    if (drawn === file) pages.replaceChildren('The preview could not be drawn. Download still works.')
  }
}
const watch = new MutationObserver(preview)
watch.observe(document.body, { subtree: true, childList: true, attributeFilter: ['src'] })
watch.observe(html, { attributeFilter: ['data-view'] })
