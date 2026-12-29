// The phone layout (mobile.css, mobile.js) hangs on class names, attributes and inline
// style values written by upstream screens. Nothing breaks loudly when one of them
// changes: the phone layout just stops applying. So every hook is listed here with the
// file it comes from, and a merge that changes one fails with the place to look at.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const src = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8')
const css = src('mobile.css').replace(/\/\*[\s\S]*?\*\//g, '')
const js = src('mobile.js').replace(/^\s*\/\/.*$/gm, '')

const FEED = 'screens/JobFeed.jsx'
const APPS = 'screens/Applications.jsx'
// hook as mobile.css/mobile.js spells it → [file, what that file must contain][]
const HOOKS = {
  '.jn-v2': [['Shell.jsx', 'className="jn-v2"']],
  '.v2-rail': [['Shell.jsx', 'className="v2-rail" data-open=']],
  '.v2-railitem': [['Shell.jsx', 'v2-railitem"']],
  '.v2-railfoot': [['Shell.jsx', 'className="v2-railfoot"']],
  '.v2-menu': [['ui.jsx', "cx('v2-menu'"]],
  '.v2-fieldwrap': [[APPS, 'className="v2-fieldwrap"']],
  '.v2-arow': [[APPS, 'className="v2-arow"']],
  '.v2-rail-col': [[FEED, 'className="v2-rail-col"']],
  '.v2-bdc': [[FEED, 'className="v2-bdc"']],
  '.v2-tab': [[FEED, 'className="v2-tab"']],
  '[data-row]': [[FEED, '<Row key={j.id} data-row={i}']],
  '[data-open="false"]': [['Shell.jsx', "data-open={open ? 'true' : 'false'}"]],
  '[title="Collapse to icons"]': [['Shell.jsx', "'Collapse to icons'"]],
  '[title="Expand navigation"]': [['Shell.jsx', "'Expand navigation'"]],
  '[role="dialog"]': [['ui.jsx', 'role="dialog" aria-modal="true"']],
  '[aria-pressed="true"]': [['ui.jsx', 'aria-pressed={on === undefined ? undefined : !!on}']],
  '[title="Keyboard shortcuts"]': [[FEED, 'title="Keyboard shortcuts"']],
  '[aria-label="Search job titles"]': [[FEED, 'ariaLabel="Search job titles"']],
  // inline styles, in the form the browser gives them back
  '22px 30px 16px 24px': [[FEED, 'as="header" pad="22px 30px 16px 24px"'], [APPS, 'as="header" pad="22px 30px 16px 24px"']],
  '0px 30px 14px 24px': [[FEED, 'pad="0 30px 14px 24px"'], [APPS, 'pad="0 30px 14px 24px"']],
  'flex: 0 1 472px': [[FEED, "flex: '0 1 472px'"]],
  'flex: 0 0 472px': [[APPS, "flex: '0 0 472px'"]],
  'width: 472px': [[APPS, 'bottom: 14, width: 472,']],
  'px 30px': [[FEED, "'20px 30px 15px'"]],
  '8px 30px 8px 4px': [[FEED, "'8px 30px 8px 4px'"]],
  '16px 26px 14px': [[APPS, 'pad="16px 26px 14px"']],
  'height: 24px': [[FEED, "height: 24, padding: '0 11px'"]],
  'px 26px': [[APPS, 'pad="16px 26px 14px"']],
  'letter-spacing: 0.02em': [[APPS, "letterSpacing: '.02em'"], [FEED, "letterSpacing: '.02em' }}>⇧ range"]],
  'grid-template-columns: 1fr 1fr': [[APPS, "gridTemplateColumns: '1fr 1fr'"]],
  'position: fixed': [['Toast.jsx', "position: 'fixed', right: 16, bottom: 16, zIndex: 80"]],
  'bottom: 16px': [['Toast.jsx', 'bottom: 16']],
  'z-index: 80': [['Toast.jsx', 'zIndex: 80']],
}
// set by mobile.js itself
const OWN = ['[data-nav="open"]', '[data-pane="detail"]', '[data-filters="open"]', '[aria-expanded="true"]']

const hooksIn = (text) => new Set([
  ...[...text.matchAll(/\[style\*="([^"]+)"\]/g)].map((m) => m[1]),
  ...[...text.matchAll(/\[(?:data|aria|role|title)[a-z-]*(?:="[^"]+")?\]/g)].map((m) => m[0]),
  ...[...text.matchAll(/\.(?:v2|jn)-[a-z0-9-]+/g)].map((m) => m[0]),
])

describe('what the phone layout relies on in upstream files', () => {
  it.each(Object.entries(HOOKS))('%s', (hook, places) => {
    for (const [file, text] of places) {
      expect(src(file).includes(text), `src/${file} no longer contains ${text}: update "${hook}" in mobile.css / mobile.js, then this list`).toBe(true)
    }
  })

  it('lists every hook the stylesheet and the script use', () => {
    const used = new Set([...hooksIn(css), ...hooksIn(js)].filter((h) => !OWN.includes(h)))
    expect([...used].sort()).toEqual(Object.keys(HOOKS).sort())
  })

  it('keeps the page header, filter bar and panes where the sibling selectors expect them', () => {
    // `main header + div` is the filter bar; `list + *` is the detail pane
    for (const f of [FEED, APPS]) expect(src(f)).toMatch(/<\/HeaderRow>\s*\{\/\* (?:filter bar|toolbar) \*\/\}\s*<HeaderRow pad="0 30px 14px 24px"/)
    expect(src(FEED)).toMatch(/<\/section>\s*\{\/\* detail \*\/\}\s*<section /)
    expect(src(APPS)).toMatch(/<\/div>\s*\{\/\* detail \*\/\}\s*\{d \? <Detail /)
  })

  it('changes nothing outside the phone width', () => {
    const outside = css.slice(0, css.indexOf('@media')).trim()
    expect(outside).toBe('#jnm-bar, #jnm-scrim { display:none; }')
    expect(css.match(/@media/g)).toHaveLength(1)
    expect(css).toContain('@media (max-width:767px)')
  })
})

describe('phone behaviour', () => {
  const html = document.documentElement
  const $ = (s) => document.querySelector(s)
  const click = (s, init) => $(s).dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))
  const popped = () => new Promise((r) => { window.addEventListener('popstate', () => r(), { once: true }) })
  const back = async () => { const p = popped(); click('#jnm-back'); await p }
  let phone = true

  // what React Router does to history
  const go = (to) => window.history.pushState({ key: 'k', idx: (window.history.state?.idx ?? 0) + 1 }, '', to)
  const swap = (to) => window.history.replaceState({ key: 'r', idx: window.history.state?.idx ?? 0 }, '', to)

  beforeAll(async () => {
    window.matchMedia = () => ({ matches: phone })
    window.history.replaceState({ idx: 0 }, '', '/feed')
    await import('../mobile')
  })
  beforeEach(() => {
    phone = true
    const app = document.createElement('div')
    app.id = 'app'
    app.innerHTML = `
      <aside class="v2-rail" data-open="false"><div class="v2-railitem">Jobs</div><span title="Expand navigation"></span></aside>
      <main><div data-row="0"><b id="title">Role</b><i class="v2-bdc" id="score"></i><div class="v2-rail-col"><u id="skip"></u></div></div>
      <div class="v2-arow"><b id="app-row">Role</b></div></main>`
    document.body.append(app)
    go('/settings'); go('/feed')
  })
  afterEach(() => { $('#app').remove(); for (const k of ['nav', 'pane', 'filters']) delete html.dataset[k] })

  it('opens the rail as a drawer with labels, and closes it on a pick, the scrim or Escape', () => {
    const expand = vi.fn()
    $('[title="Expand navigation"]').addEventListener('click', expand)
    click('#jnm-menu')
    expect(html.dataset.nav).toBe('open')
    expect(expand).toHaveBeenCalledOnce()
    click('.v2-railitem')
    expect(html.dataset.nav).toBeUndefined()
    click('#jnm-menu'); click('#jnm-scrim')
    expect(html.dataset.nav).toBeUndefined()
    click('#jnm-menu'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(html.dataset.nav).toBeUndefined()
  })

  it('takes the theme from <html> and says what is open', async () => {
    html.dataset.theme = 'win98'; html.dataset.appearance = 'dark'
    click('#jnm-filters')
    await Promise.resolve()
    expect($('#jnm-bar').dataset).toMatchObject({ theme: 'win98', appearance: 'dark' })
    expect($('#jnm-filters').getAttribute('aria-expanded')).toBe('true')
    expect($('#jnm-menu').getAttribute('aria-expanded')).toBe('false')
  })

  it('opens a tapped row, and Back returns to the list on the job that is open now', async () => {
    const listEntry = window.history.state.idx
    swap('/feed?job=a')
    click('#title')
    expect(html.dataset.pane).toBe('detail')
    swap('/feed?job=b')          // the Feed moved on to the next job
    await back()
    expect(html.dataset.pane).toBeUndefined()
    expect(location.search).toBe('?job=b')
    expect(window.history.state.idx).toBe(listEntry)
  })

  it('steps over history entries a posting added inside its frame', async () => {
    click('#title')
    const steps = vi.spyOn(window.history, 'back').mockImplementationOnce(() => {})   // the frame's own entry
    const length = vi.spyOn(window.history, 'length', 'get').mockReturnValue(window.history.length + 1)
    await back()
    expect(html.dataset.pane).toBeUndefined()
    await new Promise((r) => { setTimeout(r, 350) })
    expect(steps).toHaveBeenCalledTimes(2)
    steps.mockRestore(); length.mockRestore()
  })

  it('works for Applications too', async () => {
    go('/applications')
    click('#app-row')
    expect(html.dataset.pane).toBe('detail')
    await back()
    expect(html.dataset.pane).toBeUndefined()
    expect(location.pathname).toBe('/applications')
  })

  it.each([['#skip', {}], ['#score', {}], ['#title', { ctrlKey: true }], ['#title', { shiftKey: true }]])('%s %o does not open the detail', (s, init) => {
    click(s, init)
    expect(html.dataset.pane).toBeUndefined()
  })

  it('leaves a desktop window and its history alone', () => {
    phone = false
    const before = window.history.state
    click('#title')
    expect(html.dataset.pane).toBeUndefined()
    expect(window.history.state).toEqual(before)
  })

  it('shows the job a link names, and Back then shows the list', () => {
    go('/applications'); go('/feed?job=a')
    expect(html.dataset.pane).toBe('detail')
    click('#jnm-back')
    expect(html.dataset.pane).toBeUndefined()
    expect(location.search).toBe('?job=a')
  })

  it('returns to the open job from another page, but to the list if the list was showing', async () => {
    swap('/feed?job=a')
    click('#title'); go('/cover-letters?job=a')
    expect(html.dataset.pane).toBeUndefined()
    let p = popped(); window.history.back(); await p
    expect(html.dataset.pane).toBe('detail')
    await back()
    go('/applications')
    p = popped(); window.history.back(); await p
    expect(location.pathname).toBe('/feed')
    expect(html.dataset.pane).toBeUndefined()
  })
})
