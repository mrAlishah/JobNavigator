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
const SEARCHES = 'screens/Searches.jsx'
const COMPANIES = 'screens/Companies.jsx'
const STATS = 'screens/Stats.jsx'
const SETTINGS = 'screens/Settings.jsx'
const ACCOUNTS = 'screens/SettingsAccounts.jsx'
const PERSONA = 'screens/Persona.jsx'
const RESUMES = 'screens/Resumes.jsx'
const LETTERS = 'screens/CoverLetters.jsx'
const EDITORS = ['screens/ResumeEditor.jsx', 'screens/CoverLetterEditor.jsx']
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
  '.v2-btn': [['ui.jsx', "cx('v2-ctl', 'v2-btn'"]],
  '.v2-footerrow': [['ui.jsx', "cx('v2-footerrow'"]],
  '.v2-scroll': [[SEARCHES, 'className="v2-scroll" style={{ flex: 1, overflow: \'auto\', minHeight: 0 }}'], [COMPANIES, 'className="v2-scroll" style={{ flex: 1, overflow: \'auto\', minHeight: 0 }}']],
  '.v2-crow': [[COMPANIES, 'className="v2-crow"']],
  '.v2-cactions': [[COMPANIES, 'className="v2-cactions"']],
  '.v2-anchor': [[SETTINGS, 'className="v2-anchor"']],
  '.v2-acctstats': [[ACCOUNTS, 'className="v2-acctstats"']],
  '#runs': [[STATS, '<Card id="runs"']],
  '[data-row]': [[FEED, '<Row key={j.id} data-row={i}']],
  '[data-open="false"]': [['Shell.jsx', "data-open={open ? 'true' : 'false'}"]],
  '[title="Collapse to icons"]': [['Shell.jsx', "'Collapse to icons'"]],
  '[title="Expand navigation"]': [['Shell.jsx', "'Expand navigation'"]],
  '[role="dialog"]': [['ui.jsx', 'role="dialog" aria-modal="true"']],
  '[role="table"]': [[ACCOUNTS, '<div role="table"']],
  '[role="cell"]': [[ACCOUNTS, '<span role="cell"']],
  '[title="pdf"]': [['screens/ResumeEditor.jsx', '<iframe title="pdf" src={`${pdfUrl}']],
  '[title="cover letter preview"]': [['screens/CoverLetterEditor.jsx', '<iframe title="cover letter preview" src={`${pdfUrl}']],
  '[rows="4"]': [['screens/CoverLetterEditor.jsx', '<textarea value={text} rows={4}']],
  '[aria-pressed="true"]': [['ui.jsx', 'aria-pressed={on === undefined ? undefined : !!on}']],
  '[title="Keyboard shortcuts"]': [[FEED, 'title="Keyboard shortcuts"']],
  '[aria-label="Search job titles"]': [[FEED, 'ariaLabel="Search job titles"']],
  // inline styles, in the form the browser gives them back
  '22px 30px 16px': [['ui.jsx', "screen: '22px 30px 16px'"], ...[FEED, APPS, COMPANIES, RESUMES].map((f) => [f, 'pad="22px 30px 16px 24px"']), ...[SEARCHES, SETTINGS, PERSONA, LETTERS, STATS].map((f) => [f, 'as="header" variant="screen"'])],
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
  'align-items: center': [[RESUMES, "<div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>"]],
  'position: sticky; top: 0px': [SEARCHES, COMPANIES].map((f) => [f, "<TableHead style={{ position: 'sticky', top: 0, zIndex: 2 }}>"]),
  '14px 30px 24px': [[SEARCHES, "'14px 30px 24px'"]],
  'padding: 11px 16px; cursor: pointer': [[SEARCHES, "padding: '11px 16px', cursor: 'pointer'"]],
  'flex: 1 1 0%': [[SEARCHES, 'flex: 1, minWidth: 0'], [COMPANIES, 'flex: 1, minWidth: 118'], ...EDITORS.map((f) => [f, 'flex: 1, minWidth: 0'])],
  'flex: 0 0 169px': [[SEARCHES, "flex: '0 0 169px'"]],
  'grid-template-columns: 1.2fr 1fr 1fr': [[SEARCHES, "gridTemplateColumns: '1.2fr 1fr 1fr'"]],
  'grid-template-columns: 1.4fr 1fr': [[STATS, "gridTemplateColumns: '1.4fr 1fr'"]],
  '2px 30px 12px 24px': [[COMPANIES, 'pad="2px 30px 12px 24px"']],
  '0px 30px 0px 24px': [[COMPANIES, '<TableHead height={30} pad="0 30px 0 24px"']],
  'height: 20px': [[COMPANIES, '<Rule vertical length={20}']],
  'flex: 1.9 1 0%': [[COMPANIES, 'flex: 1.9, minWidth: healthMin, display']],
  'flex: 0 0 74px': [[COMPANIES, "flex: '0 0 74px'"]],
  '18px 30px 30px': [[STATS, "'18px 30px 30px'"]],
  'display: flex': [[STATS, "display: 'flex'"]],
  '14px 20px 10px': [[STATS, "padding: '14px 20px 10px', borderRight:"]],
  'border-right': [[STATS, "padding: '14px 20px 10px', borderRight:"]],
  'grid-template-columns: 1fr 1fr; gap: 12px': [[STATS, "gridTemplateColumns: '1fr 1fr', gap: 12 }"]],
  'height: 230px': [[STATS, '<Card style={{ height: 230,']],
  'height: 300px': [[STATS, '<Card style={{ height: 300,']],
  'align-items: baseline; gap: 9px': [[STATS, "alignItems: 'baseline', gap: 9,"]],
  'flex: 0 0 216px': [[SETTINGS, "flex: '0 0 216px'"]],
  '0px 40px 40px': [[SETTINGS, "'0 40px 40px'"]],
  'flex: 0 0 240px': [[ACCOUNTS, "flex: '0 0 240px'"]],
  '34px 0px 6px': [[SETTINGS, "'34px 0 6px'"]],
  '0px 26px 24px': [[PERSONA, "'0 26px 24px'"], [RESUMES, "'6px 30px 26px 24px'"]],
  '13px 30px 9px': [[LETTERS, 'pad="13px 30px 9px"']],
  '10px 30px 22px': [[LETTERS, "'10px 30px 22px'"]],
  'gap: 12px; line-height: 28px': [[RESUMES, "alignItems: 'baseline', gap: 12, lineHeight: '28px'"]],
  '10px 24px': EDITORS.map((f) => [f, '<HeaderRow pad="10px 24px"']),
  '9px 24px': EDITORS.map((f) => [f, '<HeaderRow pad="9px 24px"']),
  'flex: 1.1 1 0%': [[PERSONA, '<div style={{ flex: 1.1,']],
  'flex: 0 0 340px': [[LETTERS, "flex: '0 0 340px'"]],
  'flex: 0 0 47%': EDITORS.map((f) => [f, "<section className=\"v2-scroll\" style={{ flex: '0 0 47%'"]),
}
// set by mobile.js itself
const OWN = ['[data-nav="open"]', '[data-pane="detail"]', '[data-view="other"]', '[aria-expanded="true"]']

const hooksIn = (text) => new Set([
  ...[...text.matchAll(/\[style\*="([^"]+)"\]/g)].map((m) => m[1]),
  ...[...text.matchAll(/\[(?:data|aria|role|title|rows)[a-z-]*(?:="[^"]+")?\]/g)].map((m) => m[0]),
  ...[...text.matchAll(/\.(?:v2|jn)-[a-z0-9-]+|#runs/g)].map((m) => m[0]),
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
    // first column + *: the column the middle button brings
    for (const f of EDITORS) expect(src(f)).toMatch(/<\/section>\s*\{\/\* .*preview \*\/\}\s*<Surface as="section"/)
    expect(src(PERSONA)).toMatch(/<\/div>\s*\{\/\* right .*\*\/\}\s*<div style=\{\{ flex: 1,/)
    expect(src(LETTERS)).toMatch(/\{\/\* generate panel \*\/\}\s*<div className="v2-scroll" style=\{\{ flex: '0 0 340px'/)
  })

  it('has a middle button for routes the app still serves', () => {
    for (const path of ['feed', 'settings', 'persona', 'cover-letters', 'cover-letters/:id', 'resumes/:id']) expect(src('App.jsx')).toContain(`<Route path="${path}"`)
  })

  it('changes nothing outside the phone width', () => {
    const outside = css.slice(0, css.indexOf('@media')).trim()
    expect(outside).toBe('#jnm-bar, #jnm-scrim, #jnm-pdf { display:none; }')
    expect(css.match(/@media/g)).toHaveLength(1)
    expect(css).toContain('@media (max-width:767px)')
  })
})

const drawPdf = vi.hoisted(() => vi.fn())
vi.mock('../mobilePdf', () => ({ drawPdf }))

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
      <div class="v2-arow"><b id="app-row">Role</b></div><div class="v2-anchor">Models</div></main>`
    document.body.append(app)
    go('/settings'); go('/feed')
  })
  afterEach(() => { $('#app').remove(); for (const k of ['nav', 'pane', 'view']) delete html.dataset[k] })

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
    click('#jnm-view')
    await Promise.resolve()
    expect($('#jnm-bar').dataset).toMatchObject({ theme: 'win98', appearance: 'dark' })
    expect($('#jnm-view').getAttribute('aria-pressed')).toBe('true')
    expect($('#jnm-menu').getAttribute('aria-expanded')).toBe('false')
  })

  it.each([
    ['/feed', 'Filters', 'Filters'], ['/settings', 'Sections', 'Sections'], ['/persona', 'Autofill', 'Résumé'],
    ['/cover-letters', 'Generate', 'Letters'], ['/cover-letters/7', 'Preview', 'Edit'], ['/resumes/7', 'Preview', 'Edit'],
  ])('%s: the middle button says %s, then %s, and a new page starts on its first view', async (route, first, second) => {
    go(route)
    expect($('#jnm-view').hidden).toBe(false)
    expect($('#jnm-view').textContent).toBe(first)
    click('#jnm-view'); await Promise.resolve()
    expect(html.dataset.view).toBe('other')
    expect($('#jnm-view').textContent).toBe(second)
    swap(`${route}?q=1`)          // a search or filter written to the URL is not a new page
    expect(html.dataset.view).toBe('other')
    go('/stats')
    expect(html.dataset.view).toBeUndefined()
    expect($('#jnm-view').hidden).toBe(true)
  })

  it('has no middle button on an open job, and closes the Settings list on a pick', async () => {
    click('#title'); await Promise.resolve()
    expect($('#jnm-view').hidden).toBe(true)
    go('/settings'); click('#jnm-view'); click('.v2-anchor')
    expect(html.dataset.view).toBeUndefined()
  })

  describe('the PDF preview', () => {
    const page = (text) => Object.assign(document.createElement('canvas'), { id: text })
    const open = (src) => { go('/resumes/7'); $('main').innerHTML = `<section><iframe title="pdf" src="${src}"></iframe></section>` }
    const shown = () => [...document.querySelectorAll('#jnm-pdf canvas')].map((c) => c.id)
    beforeEach(() => { drawPdf.mockReset(); drawPdf.mockImplementation(async (url) => [page(url)]) })

    it('is drawn when Preview is opened, again for a new file, and goes with the editor', async () => {
      open('blob:a')
      await new Promise((r) => { setTimeout(r, 20) })
      expect(drawPdf).not.toHaveBeenCalled()
      click('#jnm-view')
      await vi.waitFor(() => expect(shown()).toEqual(['blob:a']))
      $('iframe').src = 'blob:b'
      await vi.waitFor(() => expect(shown()).toEqual(['blob:b']))
      expect(drawPdf).toHaveBeenCalledTimes(2)
      $('iframe').remove()
      await vi.waitFor(() => expect($('#jnm-pdf')).toBeNull())
    })

    it('keeps the newest file when an older one finishes later', async () => {
      let late
      drawPdf.mockImplementationOnce(() => new Promise((r) => { late = r }))
      open('blob:old'); click('#jnm-view')
      await vi.waitFor(() => expect(late).toBeDefined())
      $('iframe').src = 'blob:new'
      await vi.waitFor(() => expect(shown()).toEqual(['blob:new']))
      late([page('blob:old')]); await new Promise((r) => { setTimeout(r, 20) })
      expect(shown()).toEqual(['blob:new'])
    })

    it('says so when the file cannot be drawn', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      drawPdf.mockRejectedValue(new Error('bad file'))
      open('blob:bad'); click('#jnm-view')
      await vi.waitFor(() => expect($('#jnm-pdf').textContent).toContain('Download still works'))
      log.mockRestore()
    })

    it('leaves the frame alone on a desktop', async () => {
      phone = false
      open('blob:a'); html.dataset.view = 'other'
      await new Promise((r) => { setTimeout(r, 20) })
      expect(drawPdf).not.toHaveBeenCalled()
      expect($('#jnm-pdf')).toBeNull()
    })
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
