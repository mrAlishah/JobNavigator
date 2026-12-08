// Shared résumé-content editors. A Resume's `json_data` and a Persona's `resume_content` are the
// same shape, so /resumes/:id and /persona edit it with the *same* components.
//
// Real data is looser than the EMPTY skeleton (unknown keys, missing sections). Every mutation
// goes through mutate(), which deep-clones and writes one path, so unknown keys survive.
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { Band, Button, Card, DashedAdd, Helper, Input, Label, MoveArrows, RemoveLink, RemoveX, SectionHead, Segmented, Select, Switch, Textarea } from '../ui'

// The résumé sections' add-line IS ui.jsx's DashedAdd (accent ink · 1px dashed
// --dashadd-border · r6 · 11.5 · h28, `big` = 32/12/500) — re-exported under the
// same name so Persona/ResumeEditor keep importing it from here.
export { DashedAdd } from '../ui'

export const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype'])
// Spread `kb(fn)` onto a span/div control to make it tabbable, announce a role, and fire
// the handler on Enter/Space. The focus ring is theme.css's `[tabindex="0"]:focus-visible`.
export const kb = (fn, role = 'button') => ({
  tabIndex: 0,
  role,
  onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e) } },
})
export const EMPTY = { header: { name: '', contact_items: [] }, summary: '', experience: [], skills: {}, education: [], projects: [], publications: [] }
export const SECTION_ORDER = ['Header', 'Summary', 'Experience', 'Skills', 'Education', 'Projects', 'Publications', 'Settings']
export const PERSONA_SECTIONS = SECTION_ORDER.filter((name) => name !== 'Settings')
// The résumé editor lists every section, Settings included; Persona uses PERSONA_SECTIONS.
export const resumeSectionNames = () => SECTION_ORDER

// Section counts for the collapsed header, from whichever sections exist.
export const sectionCounts = (data) => ({
  Experience: data.experience?.length || 0,
  Skills: Object.keys(data.skills || {}).length,
  Education: data.education?.length || 0,
  Projects: data.projects?.length || 0,
  Publications: data.publications?.length || 0,
})

// The two mutation helpers both screens use. `onData(next)` owns persistence.
export function makeMutators(data, onData) {
  const mutate = (fn) => { const d = JSON.parse(JSON.stringify(data || EMPTY)); fn(d); onData(d) }
  const setField = (path, val) => {
    const keys = String(path).split('.'); if (keys.some((k) => DANGEROUS.has(k))) return
    mutate((d) => { let o = d; for (let i = 0; i < keys.length - 1; i++) { if (o == null || typeof o !== 'object') return; o = o[keys[i]] } if (o && typeof o === 'object') o[keys[keys.length - 1]] = val })
  }
  return { mutate, setField }
}

// ── field primitives (v2-styled, with the **bold** shortcut) ─────────────────
export function Field({ label, value, onChange, placeholder, multiline, rows, flex }) {
  const boldKey = (e) => {
    if (!((e.ctrlKey || e.metaKey) && e.key === 'b')) return
    e.preventDefault()
    const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd, t = ta.value
    if (s === en) return
    const sel = t.slice(s, en)
    if (t.slice(s - 2, s) === '**' && t.slice(en, en + 2) === '**') { onChange(t.slice(0, s - 2) + sel + t.slice(en + 2)); setTimeout(() => { ta.selectionStart = s - 2; ta.selectionEnd = en - 2 }, 0) }
    else { onChange(t.slice(0, s) + '**' + sel + '**' + t.slice(en)); setTimeout(() => { ta.selectionStart = s + 2; ta.selectionEnd = en + 2 }, 0) }
  }
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: flex || undefined, minWidth: 0 }}>
      {label && <Helper size="xs">{label}</Helper>}
      {multiline
        ? <Textarea value={value || ''} onChange={onChange} onKeyDown={boldKey} placeholder={placeholder} rows={rows || 3} />
        : <Input value={value || ''} onChange={onChange} placeholder={placeholder} />}
    </label>
  )
}
// Bullet text: borderless auto-growing textarea so a bullet reads as flowing text (the row
// supplies the border/highlight). Default line-height is 19px so bullet rows stay on whole pixels.
export function BulletText({ value, onChange, placeholder, bold, lh }) {
  const ref = useRef(null)
  const fit = () => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' } }
  // Measure after layout (useLayoutEffect, not useEffect), and again on resize — otherwise
  // long text can be measured at a pre-layout width and get stuck clipped to one line.
  useLayoutEffect(fit, [value])
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(fit); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const boldKey = (e) => {
    if (!((e.ctrlKey || e.metaKey) && e.key === 'b')) return
    e.preventDefault()
    const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd, t = ta.value
    if (s === en) return
    const sel = t.slice(s, en)
    if (t.slice(s - 2, s) === '**' && t.slice(en, en + 2) === '**') { onChange(t.slice(0, s - 2) + sel + t.slice(en + 2)); setTimeout(() => { ta.selectionStart = s - 2; ta.selectionEnd = en - 2 }, 0) }
    else { onChange(t.slice(0, s) + '**' + sel + '**' + t.slice(en)); setTimeout(() => { ta.selectionStart = s + 2; ta.selectionEnd = en + 2 }, 0) }
  }
  // ui: keep — a bullet is flowing text, not a field; the row around it supplies the box.
  return <textarea ref={ref} value={value || ''} onChange={(e) => onChange(e.target.value)} onInput={fit} onKeyDown={boldKey} rows={1} placeholder={placeholder}
    style={{ flex: 1, minWidth: 0, border: 'none', background: 'transparent', resize: 'none', outline: 'none', fontFamily: 'var(--sans)', fontSize: 12.5, lineHeight: lh || '19px', color: bold ? 'var(--text)' : 'var(--text-2)', fontWeight: bold ? 600 : 400, padding: 0, overflow: 'hidden' }} />
}
// The worded remove and the ✕ live in ui.jsx; re-exported so Persona/ResumeEditor
// keep importing them from this file.
export { RemoveLink, RemoveX } from '../ui'
// Removals are undoable, never confirmed. `mutate` closes over stale render data, so keep the
// live one in a ref; `onRemoved(label, restore)` is the toast host — without it, removal is immediate.
export function useUndoRemove(mutate, onRemoved) {
  const live = useRef(mutate)
  live.current = mutate
  return (label, remove, restore) => { mutate(remove); onRemoved?.(label, () => live.current(restore)) }
}
// The vertical rule separating the two halves of an editor's context band: a 1×11
// block in --edge. One shared component so the two bands cannot drift apart.
export const BandRule = () => (
  <span aria-hidden="true" style={{ display: 'inline-block', width: 1, height: 11, margin: '0 9px', verticalAlign: 'middle', alignSelf: 'center', background: 'var(--edge)' }} />
)
// `note` is the second line. It defaults to the résumé PDF wording; Persona
// overrides it, since its resume_content is a source pool that never prints.
export const EmptyState = ({ what, note }) => (
  <Band interactive={false} style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
    <span style={{ fontSize: 12.5, lineHeight: '18px', color: 'var(--text-2)' }}>No {what} yet</span>
    <Helper style={{ textAlign: 'center' }}>{note || 'Empty sections are left out of the PDF.'}</Helper>
  </Band>
)
// MenuHead / MenuItem used to be declared here too. There is now one of each,
// in ui.jsx — the résumé editor imports them straight from '../ui'.
export const MicroField = ({ label, value, onChange, placeholder }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    <Label>{label}</Label>
    <Input value={value || ''} onChange={onChange} placeholder={placeholder} ariaLabel={label} />
  </div>
)

// The collapsible section card shared by both screens. `meta` is the optional
// right-aligned note (ResumeEditor's "● changed by tailoring").
export function SectionShell({ name, count, open, onToggle, meta, children }) {
  return (
    <Card style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
      <SectionHead card open={!!open} onToggle={onToggle} style={{ padding: '10px 14px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{name}</span>
          {count != null && <Helper>({count})</Helper>}
        </span>
        {meta}
      </SectionHead>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 14px 14px', borderTop: '1px solid var(--line-soft)' }}>
          {children}
        </div>
      )}
    </Card>
  )
}

// Renders the right section editor for a SECTION_ORDER name. Tailoring props are
// optional — Persona passes none, so nothing renders as changed.
const TITLED_SECTIONS = new Set(['Summary', 'Skills', 'Experience', 'Education', 'Projects', 'Publications'])

export function SectionEditor(props) {
  if (!TITLED_SECTIONS.has(props.name)) return <SectionBody {...props} />
  const { data, mutate } = props
  const key = props.name.toLowerCase()
  // An empty title means "keep the template's own heading". Written with mutate, not setField,
  // because setField ignores a path whose parent (`section_titles`) doesn't exist yet.
  return <>
    <div style={{ paddingTop: 10 }}>
      <MicroField label="Header title" value={data.section_titles?.[key]} placeholder="Template default"
        onChange={(v) => mutate((d) => { d.section_titles = { ...d.section_titles, [key]: v } })} />
    </div>
    <SectionBody {...props} />
  </>
}

function SectionBody({ name, data, setField, mutate, baseData, emptyNote, pageHint = true, onError, onRemoved, hasProfileImage, imagePosition }) {
  switch (name) {
    case 'Header': return <HeaderEditor data={data} setField={setField} mutate={mutate} onRemoved={onRemoved} />
    case 'Summary': return <SummaryEditor pageHint={pageHint} data={data} setField={setField} baseSummary={baseData?.summary} />
    case 'Experience': return <ExperienceEditor emptyNote={emptyNote} data={data} setField={setField} mutate={mutate} baseExp={baseData?.experience} onRemoved={onRemoved} />
    case 'Skills': return <SkillsEditor emptyNote={emptyNote} data={data} mutate={mutate} baseSkills={baseData?.skills} onError={onError} onRemoved={onRemoved} />
    case 'Education': return <EducationEditor emptyNote={emptyNote} data={data} setField={setField} mutate={mutate} onRemoved={onRemoved} />
    case 'Projects': return <ProjectsEditor emptyNote={emptyNote} data={data} setField={setField} mutate={mutate} onRemoved={onRemoved} />
    case 'Publications': return <PublicationsEditor emptyNote={emptyNote} data={data} setField={setField} mutate={mutate} onRemoved={onRemoved} />
    case 'Settings': return <SettingsEditor data={data} setField={setField} hasProfileImage={hasProfileImage} imagePosition={imagePosition} />
    default: return null
  }
}

const PHOTO_SIDES = [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }]

// Both switches read ON until the field says false (upstream's footer is opt-in: `=== true`). The photo side is
// `imagePosition` (the editor resolves a legacy template id's side); without it, the saved side, else right.
export function SettingsEditor({ data, setField, hasProfileImage, imagePosition }) {
  const side = imagePosition || (data.profile_image_position === 'left' ? 'left' : 'right')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 10 }}>
      <Switch on={data.profile_image_enabled !== false} onChange={(v) => setField('profile_image_enabled', v)} label="Profile image"
        disabled={hasProfileImage === false}
        title={hasProfileImage === false ? 'The selected template has no profile image' : 'Show the profile image in templates that support it.'} />
      <Helper>Shows the picture from Settings › Résumés in templates that support one.</Helper>
      {hasProfileImage !== false && <>
        <Label>Photo position</Label>
        <Segmented size="sm" ariaLabel="Photo position" options={PHOTO_SIDES} value={side} disabled={data.profile_image_enabled === false}
          onChange={(v) => setField('profile_image_position', v)} />
      </>}
      <Switch on={data.footer_enabled !== false} onChange={(v) => setField('footer_enabled', v)} label="Page footer"
        title="Print your name, the job title and the company at the foot of every page of this résumé's PDF and Word downloads." />
      <Helper>Adds “name - job title - company” in small type at the foot of every page.</Helper>
    </div>
  )
}

// Mirrors backend _STYLE_FONTS; the API drops anything else.
const STYLE_FONTS = ['Arial', 'Calibri', 'Georgia', 'Times New Roman', 'Garamond', 'Verdana', 'Manrope']

// Writes one `data.style` value at `path`. '' / undefined removes it (template default) and
// prunes the objects it empties, so a cleared style leaves no `style` key behind.
function setStyle(mutate, path, value) {
  mutate((d) => {
    const trail = [d.style = d.style || {}]
    path.slice(0, -1).forEach((k) => { trail.push(trail[trail.length - 1][k] = trail[trail.length - 1][k] || {}) })
    const leaf = trail[trail.length - 1]
    if (value === undefined) delete leaf[path[path.length - 1]]; else leaf[path[path.length - 1]] = value
    for (let i = trail.length - 1; i > 0; i--) if (!Object.keys(trail[i]).length) delete trail[i - 1][path[i - 1]]
    if (!Object.keys(d.style).length) delete d.style
  })
}

// Mirrors backend _STYLE_PARTS: each part is one class of element a click can select.
export const STYLE_PARTS = {
  header: ['name', 'title', 'contact'],
  summary: ['heading', 'text'],
  experience: ['heading', 'entry', 'title', 'meta', 'description', 'bullets'],
  skills: ['heading', 'label', 'line'],
  education: ['heading', 'entry', 'school', 'location', 'degree'],
  projects: ['heading', 'entry', 'name', 'url', 'description', 'bullets'],
  publications: ['heading', 'entry', 'name', 'description', 'bullets'],
}
export const STYLE_AREAS = ['page', 'image', ...Object.keys(STYLE_PARTS), ...Object.entries(STYLE_PARTS).flatMap(([sec, ps]) => ps.map((x) => `${sec}.${x}`))]
const cap = (w) => w[0].toUpperCase() + w.slice(1)
export const styleAreaLabel = (key) => key === 'page' ? 'Page margins' : key === 'image' ? 'Profile image'
  : key.includes('.') ? key.split('.').map(cap).join(' › ') : `${cap(key)} section`

const SIDES = ['top', 'right', 'bottom', 'left']
const BULLETS = [['•', '•'], ['–', '–'], ['▪', '▪'], ['◦', '◦'], ['none', 'None']]
const FLAG = (cur) => (cur === undefined ? '' : cur ? '1' : '0')

const STYLE_ROW = { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }
// An uncontrolled number box (so "1." survives typing); '' or junk clears the value.
function StyleNumber({ label, value, onValue, ...rest }) {
  return <Input type="number" step="any" width="84px" ariaLabel={label} title={label} defaultValue={value ?? ''} {...rest}
    onChange={(v) => onValue(v === '' || Number.isNaN(Number(v)) ? undefined : Number(v))} />
}

// Every property of one selected part (`style.parts[partKey]`). Uncontrolled number inputs, like StyleSettings.
function PartProperties({ data, mutate, partKey }) {
  const [round, setRound] = useState(0)
  const cur = data.style?.parts?.[partKey] || {}
  const set = (prop, v) => setStyle(mutate, ['parts', partKey, prop], v)
  const num = (prop, label, placeholder) => <StyleNumber key={`${round}${prop}`} label={label} value={cur[prop]} placeholder={placeholder} onValue={(v) => set(prop, v)} />
  const choice = (prop, label, options, flag) => <Select width="120px" ariaLabel={label} value={flag ? FLAG(cur[prop]) : cur[prop] ?? ''}
    options={[['', 'Default'], ...options]} onPick={(v) => set(prop, v === '' ? undefined : flag ? v === '1' : v)} />
  // lint: allow — a native colour input takes only a #rrggbb value (no CSS variable); black is its empty-state swatch, not a style
  const color = (prop, label) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
    <input type="color" aria-label={label} title={label} value={cur[prop] || '#000000'} onChange={(e) => set(prop, e.target.value)} />
    {cur[prop] && <Button size="sm" title={`Clear ${label}`} onClick={() => set(prop, undefined)}>×</Button>}
  </span>
  return <div key={round} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6 }}>
    <Label>Text</Label>
    <div style={STYLE_ROW}>
      <Select width="150px" ariaLabel="Part font" value={cur.font || ''} options={[['', 'Template default'], ...STYLE_FONTS.map((f) => [f, f])]} onPick={(v) => set('font', v || undefined)} />
      {num('size', 'Part size (pt)', 'size')}
      {num('line_height', 'Part line height', 'line')}
      {num('letter_spacing', 'Part letter spacing (pt)', 'spacing')}
      {color('color', 'Part color')}
    </div>
    <div style={STYLE_ROW}>
      {choice('bold', 'Part bold', [['1', 'Bold'], ['0', 'Normal']], true)}
      {choice('italic', 'Part italic', [['1', 'Italic'], ['0', 'Normal']], true)}
      {choice('align', 'Part align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['justify', 'Justify']])}
      {choice('case', 'Part case', [['none', 'As typed'], ['upper', 'UPPERCASE']])}
    </div>
    {['margin', 'padding'].map((kind) => <React.Fragment key={kind}>
      <Label>{cap(kind)} (pt)</Label>
      <div style={STYLE_ROW}>{SIDES.map((side) => num(`${kind}_${side}`, `Part ${kind} ${side} (pt)`, side))}</div>
    </React.Fragment>)}
    {partKey.endsWith('.heading') && <>
      <Label>Rule under the heading</Label>
      <div style={STYLE_ROW}>{num('rule_width', 'Part rule width (pt)', 'width (0 = none)')}{color('rule_color', 'Part rule color')}</div>
    </>}
    {partKey.endsWith('.bullets') && <>
      <Label>Bullets</Label>
      <div style={STYLE_ROW}>{choice('bullet', 'Part bullet', BULLETS)}{num('indent', 'Part indent (pt)', 'indent')}</div>
    </>}
    <div><Button size="sm" onClick={() => { setStyle(mutate, ['parts', partKey], undefined); setRound((n) => n + 1) }}>Reset style</Button></div>
  </div>
}

// The preview's properties panel: the controls for the selected area `only` — 'page', 'image', a
// section key or a part key ('experience.bullets').
export function StyleSettings({ data, mutate, hasProfileImage, only }) {
  // Uncontrolled inputs (so "1." survives typing); Reset remounts them with the emptied values.
  const [round, setRound] = useState(0)
  const style = data.style || {}
  if (only?.includes('.')) return <PartProperties key={only} data={data} mutate={mutate} partKey={only} />
  const num = (path, label, extra) => <StyleNumber key={`${round}${path}`} label={label} value={path.reduce((o, k) => o?.[k], style)}
    onValue={(v) => setStyle(mutate, path, v)} {...extra} />
  return <div key={round} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6 }}>
    {only === 'page' && <>
      <Label>Page margins (in)</Label>
      <div style={STYLE_ROW}>
        {['top', 'right', 'bottom', 'left'].map((side) => <React.Fragment key={side}>
          {num(['page', side], `Margin ${side} (in)`, { placeholder: side })}
        </React.Fragment>)}
      </div>
    </>}
    {only === 'image' && <>
      <Label>Profile image (px)</Label>
      <div style={STYLE_ROW}>
        {['width', 'height'].map((side) => <React.Fragment key={side}>
          {num(['image', side], `Image ${side} (px)`, { placeholder: side, disabled: hasProfileImage === false })}
        </React.Fragment>)}
      </div>
    </>}
    {STYLE_PARTS[only] && <>
      <div style={STYLE_ROW}>
        <span style={{ width: 84, fontSize: 12 }}>{cap(only)}</span>
        <Select width="150px" ariaLabel={`${cap(only)} font`} value={style.sections?.[only]?.font || ''}
          options={[['', 'Template default'], ...STYLE_FONTS.map((f) => [f, f])]}
          onPick={(v) => setStyle(mutate, ['sections', only, 'font'], v || undefined)} />
        {num(['sections', only, 'size'], `${cap(only)} size (pt)`, { placeholder: 'size' })}
        {num(['sections', only, 'line_height'], `${cap(only)} line height`, { placeholder: 'line' })}
      </div>
      {['margin', 'padding'].map((kind) => <React.Fragment key={kind}>
        <Label>{`Whole section ${kind} (pt)`}</Label>
        <div style={STYLE_ROW}>{SIDES.map((side) => num(['sections', only, `${kind}_${side}`], `Section ${kind} ${side} (pt)`, { placeholder: side }))}</div>
      </React.Fragment>)}
    </>}
    <div><Button size="sm" onClick={() => {
      setStyle(mutate, only === 'page' || only === 'image' ? [only] : ['sections', only], undefined)
      setRound((n) => n + 1)
    }}>Reset style</Button></div>
  </div>
}

export function HeaderEditor({ data, setField, mutate, onRemoved }) {
  const items = data.header?.contact_items || []
  const undoRemove = useUndoRemove(mutate, onRemoved)
  // A Persona's resume_content has no `header` after an import, and setField() will not invent
  // the missing branch, so name/title go through mutate() and create it here.
  const setHeader = (key, v) => mutate((d) => {
    if (!d.header || typeof d.header !== 'object') d.header = { contact_items: [] }
    d.header[key] = v
  })
  const move = (i, dir) => mutate((d) => { const a = d.header.contact_items; const j = i + dir; if (j < 0 || j >= a.length) return;[a[i], a[j]] = [a[j], a[i]] })
  const arrows = (i) => <MoveArrows onUp={() => move(i, -1)} onDown={() => move(i, 1)} />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <Label>Full name</Label>
        <Input value={data.header?.name || ''} onChange={(v) => setHeader('name', v)} ariaLabel="Full name" />
      </div>
      {/* header.title round-trips through the API and prints in the templates.
          Optional: an empty value renders nothing at all in the PDF. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <Label>Title</Label>
        <Input value={data.header?.title || ''} onChange={(v) => setHeader('title', v)} placeholder="Headline, e.g. Senior Product Manager" ariaLabel="Title" />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <Label>Contact items</Label>
          <Helper size="xs" style={{ marginLeft: 'auto' }}>text · link · stub</Helper>
        </div>
        {items.map((it, i) => {
          const showStub = it.url && !it.url.startsWith('mailto:')
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ flex: '45 1 0', minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}>   {/* controls + text: 45 % of the row */}
              {arrows(i)}
              <Input value={it.text || ''} onChange={(v) => setField(`header.contact_items.${i}.text`, v)} placeholder="Display text" ariaLabel="Contact item text" style={{ flex: 1, minWidth: 0 }} />
              </div>
              <div style={{ flex: '55 1 0', minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}>   {/* url + stub: 55 % */}
              <Input value={it.url || ''} onChange={(v) => setField(`header.contact_items.${i}.url`, v)} placeholder="URL (optional)" ariaLabel="Contact item URL" style={{ flex: 1, minWidth: 0 }} />
              {showStub && <Input value={it.stub || ''} onChange={(v) => setField(`header.contact_items.${i}.stub`, v)} placeholder="id" mono ariaLabel="Tracked link stub" title="Short stub used in the tracked link, e.g. l, w, gh" style={{ flex: '0 0 34px', padding: '0 6px', textAlign: 'center' }} />}
              <RemoveX onClick={() => undoRemove('Removed contact item',
                (d) => d.header.contact_items.splice(i, 1),
                (d) => { d.header = d.header || {}; (d.header.contact_items = d.header.contact_items || []).splice(i, 0, it) })} />
              </div>
            </div>
          )
        })}
        <DashedAdd onClick={() => mutate((d) => { d.header = d.header || { contact_items: [] }; (d.header.contact_items = d.header.contact_items || []).push({ text: '', url: '' }) })}>+ Add contact item</DashedAdd>
      </div>
    </div>
  )
}
export function ExperienceEditor({ emptyNote, data, setField, mutate, baseExp, onRemoved }) {
  const exp = data.experience || []
  const undoRemove = useUndoRemove(mutate, onRemoved)
  const [open, setOpen] = useState(() => new Set([0]))   // first entry open by default
  const setBullet = (i, bi, v) => mutate((d) => { d.experience[i].bullets[bi] = v })
  const addBullet = (i) => mutate((d) => { d.experience[i].bullets = d.experience[i].bullets || []; d.experience[i].bullets.push('') })
  const bulletMark = (i, bi, txt) => {
    if (!baseExp) return null
    const bb = baseExp[i]?.bullets || []
    if (bi >= bb.length) return { kind: 'added', label: 'Added by tailoring' }
    if (bb[bi] !== txt) return { kind: 'changed', label: 'Changed by tailoring', base: bb[bi] }
    return null
  }
  const entryChanged = (e, i) => (e.bullets || []).some((b, bi) => bulletMark(i, bi, b)) || (e.suggested_bullets || []).length > 0
  const toggle = (i) => setOpen((p) => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 10 }}>
      {exp.map((e, i) => {
        const ch = entryChanged(e, i), isOpen = open.has(i), nb = (e.bullets || []).length
        return (
          // Containers are never tinted — only the prose rows inside them are; the header's
          // ● flags unreviewed changes, and bullet rows carry the --change-soft/--change-bg treatment.
          <Card key={i} style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
            {/* explicit integer line-height: at the inherited 1.5, 12.5px lands this row (and
                every row below it) on a half pixel, where Chrome rounds 1px borders away */}
            <SectionHead card open={isOpen} onToggle={() => toggle(i)} style={{ alignItems: 'baseline', padding: '9px 11px' }}>
              <span style={{ flex: '0 1 auto', minWidth: 0, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.title || 'Untitled role'}</span>
              <span style={{ flex: '0 1 auto', minWidth: 0, fontSize: 12, color: 'var(--text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.company}</span>
              <Helper style={{ flex: '0 0 auto', marginLeft: 'auto' }}>{e.date}</Helper>
              <Helper style={{ flex: '0 0 auto' }}>{nb} bullet{nb === 1 ? '' : 's'}</Helper>
              {/* lineHeight 1: this head is baseline-aligned, so a 10px glyph on the row's
                  18px line-height would ride a font-dependent baseline offset */}
              {ch && <span title="Contains unreviewed tailoring changes" style={{ flex: '0 0 auto', fontSize: 10, lineHeight: 1, color: 'var(--warn)' }}>●</span>}
            </SectionHead>
            {isOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '2px 11px 11px', borderTop: '1px solid var(--line-soft)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, paddingTop: 9 }}>
                  <Field label="Company" value={e.company} onChange={(v) => setField(`experience.${i}.company`, v)} />
                  <Field label="Title" value={e.title} onChange={(v) => setField(`experience.${i}.title`, v)} />
                  <Field label="Location" value={e.location} onChange={(v) => setField(`experience.${i}.location`, v)} />
                  <Field label="Date" value={e.date} onChange={(v) => setField(`experience.${i}.date`, v)} placeholder="Jan 2022 – Present" />
                </div>
                <Field label="Description" value={e.description} onChange={(v) => setField(`experience.${i}.description`, v)} placeholder="Optional role description" />
                {(e.bullets || []).map((b, bi) => {
                  const m = bulletMark(i, bi, b)
                  return (
                    /* ui: keep — a field-shaped prose row (r6), not a card */
                    <div key={bi} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', border: `1px solid ${m ? 'var(--change-soft)' : 'var(--line)'}`, background: m ? 'var(--change-bg)' : 'var(--surface)', boxShadow: m ? 'var(--change-edge)' : undefined, borderRadius: 'var(--radius-field)' }}>
                      <span title={m?.label || ''} style={{ flex: '0 0 auto', color: m ? 'var(--ai)' : 'var(--muted)', fontSize: 11, lineHeight: '19px' }}>{m ? '✦' : '—'}</span>
                      <BulletText value={b} onChange={(v) => setBullet(i, bi, v)} />
                      {m?.kind === 'changed' && <span onClick={() => setBullet(i, bi, m.base)} title="Decline this tailoring change — restores the base text" style={{ flex: '0 0 auto', fontSize: 11, color: 'var(--warn)', cursor: 'pointer', fontWeight: 500, lineHeight: '19px' }}>↩</span>}
                      <RemoveX size={10} lh="19px" onClick={() => undoRemove('Removed bullet',
                        (d) => d.experience[i].bullets.splice(bi, 1),
                        (d) => { d.experience[i].bullets = d.experience[i].bullets || []; d.experience[i].bullets.splice(bi, 0, b) })} />
                    </div>
                  )
                })}
                {/* ui: keep — same field-shaped prose row, always tinted */}
                {(e.suggested_bullets || []).map((sb, k) => (
                  <div key={`sb${k}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', border: '1px solid var(--change-soft)', background: 'var(--change-bg)', boxShadow: 'var(--change-edge)', borderRadius: 'var(--radius-field)' }}>
                    <span title="Suggested by tailoring. Kept unless you decline it in Review." style={{ flex: '0 0 auto', color: 'var(--ai)', fontSize: 11, lineHeight: '19px' }}>✦</span>
                    <span style={{ flex: 1, fontSize: 12.5, lineHeight: '19px', color: 'var(--text-2)' }}>{sb}</span>
                    {/* ui: keep — the row's markers and this tag ride the 19px prose line of BulletText; Helper's 16px would unalign them */}
                    <span style={{ flex: '0 0 auto', fontSize: 9.5, color: 'var(--muted)', lineHeight: '19px' }}>suggested</span>
                  </div>
                ))}
                <DashedAdd onClick={() => addBullet(i)}>+ Add bullet</DashedAdd>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}><RemoveLink onClick={() => undoRemove('Removed role',
                  (d) => d.experience.splice(i, 1),
                  (d) => { d.experience = d.experience || []; d.experience.splice(i, 0, e) })}>Remove role</RemoveLink></div>
              </div>
            )}
          </Card>
        )
      })}
      {exp.length === 0 && <EmptyState note={emptyNote} what="experience" />}
      <DashedAdd big onClick={() => mutate((d) => { d.experience = d.experience || []; d.experience.push({ company: '', title: '', location: '', date: '', description: '', bullets: [] }) })}>+ Add experience</DashedAdd>
    </div>
  )
}
// Summary as a marked row (tailoring ✦/— + revert + highlight) with a char-count meta
export function SummaryEditor({ data, setField, baseSummary, pageHint = true }) {
  const txt = data.summary || ''
  const changed = baseSummary != null && baseSummary !== txt
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 10 }}>
      {/* ui: keep — the summary is one field-shaped prose row (r6), not a card */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 11px', border: `1px solid ${changed ? 'var(--change-soft)' : 'var(--line)'}`, background: changed ? 'var(--change-bg)' : 'var(--surface)', boxShadow: changed ? 'var(--change-edge)' : undefined, borderRadius: 'var(--radius-field)' }}>
        <span title={changed ? 'Changed by tailoring' : ''} style={{ flex: '0 0 auto', color: changed ? 'var(--ai)' : 'var(--muted)', fontSize: 11, lineHeight: '19px' }}>{changed ? '✦' : '—'}</span>
        <BulletText value={txt} onChange={(v) => setField('summary', v)} />
        {changed && <span onClick={() => setField('summary', baseSummary)} title="Decline this tailoring change — restores the base text" style={{ flex: '0 0 auto', fontSize: 11, color: 'var(--warn)', cursor: 'pointer', fontWeight: 500, lineHeight: '19px' }}>↩</span>}
      </div>
      <Helper size="xs">{txt.length} characters</Helper>
    </div>
  )
}

// Skills: fixed-width category + value with tailoring ✦/revert/highlight when changed
export function SkillsEditor({ emptyNote, data, mutate, baseSkills, onError, onRemoved }) {
  const entries = Object.entries(data.skills || {})
  const undoRemove = useUndoRemove(mutate, onRemoved)
  // A category name is user text, so the dotted-path setField would silently drop writes
  // to a category containing a "." (".NET", "Node.js"). Write the key directly instead.
  const setVal = (k, v) => { if (DANGEROUS.has(k)) return; mutate((d) => { d.skills = d.skills || {}; d.skills[k] = v }) }
  // Refuse a rename onto an existing category (would silently overwrite its values) and a
  // blank name; the caller reverts the uncontrolled input.
  const rename = (oldK, newK) => {
    if (oldK === newK) return true
    if (!newK.trim()) { onError?.('A skills category needs a name.'); return false }
    if (DANGEROUS.has(newK)) { onError?.(`“${newK}” can’t be used as a category name.`); return false }
    if (Object.prototype.hasOwnProperty.call(data.skills || {}, newK)) { onError?.(`“${newK}” already exists — renaming onto it would erase its values.`); return false }
    mutate((d) => { const ns = {}; for (const [k, v] of Object.entries(d.skills)) ns[k === oldK ? newK : k] = v; d.skills = ns })
    return true
  }
  const move = (k, dir) => mutate((d) => { const e = Object.entries(d.skills); const i = e.findIndex(([x]) => x === k); const j = i + dir; if (i < 0 || j < 0 || j >= e.length) return;[e[i], e[j]] = [e[j], e[i]]; d.skills = Object.fromEntries(e) })
  const liveRename = useRef(rename)
  liveRename.current = rename
  const arrows = (k) => <MoveArrows onUp={() => move(k, -1)} onDown={() => move(k, 1)} />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 10 }}>
      {entries.map(([k, v], ei) => {
        const changed = baseSkills != null && (k in baseSkills) && String(baseSkills[k] || '') !== String(v || '')
        const added = baseSkills != null && !(k in baseSkills)
        const marked = changed || added
        return (
          // Keyed by position, not by category name — a name key would remount the
          // input and steal the caret on every debounced rename commit.
          <div key={ei} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {arrows(k)}
            <CategoryName name={k} rename={liveRename} />
            {/* --change-bg fill is reserved for tailored prose (experience bullets, summary);
                a skills row keeps its field colour and signals via ✦ + --change-soft border. */}
            {/* ui: keep — a *field* box (h29 · r6), not a card */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6, height: 29, padding: '0 9px', border: `1px solid ${marked ? 'var(--change-soft)' : 'var(--edge)'}`, background: 'var(--surface-2)', boxShadow: marked ? 'var(--change-edge)' : undefined, borderRadius: 'var(--radius-field)' }}>
              {marked && <span title={added ? 'Added by tailoring' : 'Changed by tailoring'} style={{ flex: '0 0 auto', color: 'var(--ai)', fontSize: 10 }}>✦</span>}
              {/* ui: keep — bare input inside the row's own bordered box, not a field */}
              <input value={v} onChange={(e) => setVal(k, e.target.value)} placeholder="Skill values…" style={{ flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none', fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--sans)' }} />
              {/* --change-ink, not --good: this mark means "tailoring added it", and the
                  two are the same colour in the default palette but not in a theme
                  whose tailoring tint is its own (saas: violet). */}
              {added && <span title="Added by tailoring" style={{ flex: '0 0 auto', padding: '1px 6px', borderRadius: 'var(--radius-inline)', background: 'var(--change-soft)', color: 'var(--change-ink)', fontSize: 11, fontWeight: 500 }}>added</span>}
              {changed && <span onClick={() => setVal(k, baseSkills[k])} title="Decline this tailoring change" style={{ flex: '0 0 auto', fontSize: 11, color: 'var(--warn)', cursor: 'pointer', fontWeight: 500 }}>↩</span>}
            </div>
            {/* restore rebuilds the key order so the row comes back where it was */}
            <RemoveX onClick={() => undoRemove('Removed skill category',
              (d) => { delete d.skills[k] },
              (d) => { const en = Object.entries(d.skills || {}); en.splice(ei, 0, [k, v]); d.skills = Object.fromEntries(en) })} />
          </div>
        )
      })}
      {entries.length === 0 && <EmptyState note={emptyNote} what="skills" />}
      <DashedAdd onClick={() => mutate((d) => { d.skills = d.skills || {}; d.skills[`Skill ${Object.keys(d.skills).length + 1}`] = '' })}>+ Add skill row</DashedAdd>
    </div>
  )
}
// Same 500ms trailing debounce as the rest of the screen, with the rename-collision refusal
// intact: a refused name snaps back to the stored one. Blur flushes any pending rename immediately.
function CategoryName({ name, rename }) {
  const [draft, setDraft] = useState(name)
  const timer = useRef(null)
  useEffect(() => { setDraft(name) }, [name])
  useEffect(() => () => clearTimeout(timer.current), [])
  const commit = (v) => { clearTimeout(timer.current); if (v !== name && !rename.current(name, v)) setDraft(name) }
  return (
    <Input value={draft} placeholder="Category" ariaLabel="Skill category"
      onChange={(v) => { setDraft(v); clearTimeout(timer.current); timer.current = setTimeout(() => commit(v), 500) }}
      onBlur={() => commit(draft)}
      style={{ flex: '0 0 118px', fontWeight: 500 }} />
  )
}
export function EducationEditor({ emptyNote, data, setField, mutate, onRemoved }) {
  const undoRemove = useUndoRemove(mutate, onRemoved)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 10 }}>
      {(data.education || []).map((e, i) => (
        <Card key={i} style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <MicroField label="School" value={e.school} onChange={(v) => setField(`education.${i}.school`, v)} />
            <MicroField label="Location" value={e.location} onChange={(v) => setField(`education.${i}.location`, v)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <MicroField label="Degree" value={e.degree} onChange={(v) => setField(`education.${i}.degree`, v)} />
            <MicroField label="Years" value={e.years} onChange={(v) => setField(`education.${i}.years`, v)} placeholder="2015 – 2019" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><RemoveLink onClick={() => undoRemove('Removed education entry',
            (d) => d.education.splice(i, 1),
            (d) => { d.education = d.education || []; d.education.splice(i, 0, e) })} /></div>
        </Card>
      ))}
      {(data.education || []).length === 0 && <EmptyState note={emptyNote} what="education" />}
      <DashedAdd big onClick={() => mutate((d) => { d.education = d.education || []; d.education.push({ school: '', location: '', degree: '' }) })}>+ Add education</DashedAdd>
    </div>
  )
}
export function ProjectsEditor({ emptyNote, data, setField, mutate, onRemoved }) {
  const undoRemove = useUndoRemove(mutate, onRemoved)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 10 }}>
      {(data.projects || []).map((p, i) => (
        <Card key={i} style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <MicroField label="Name" value={p.name} onChange={(v) => setField(`projects.${i}.name`, v)} />
            <MicroField label="URL" value={p.url} onChange={(v) => setField(`projects.${i}.url`, v)} />
          </div>
          <MicroField label="Description" value={p.description} onChange={(v) => setField(`projects.${i}.description`, v)} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <Label>Bullets</Label>
            {(p.bullets || []).map((b, bi) => (
              /* ui: keep — field-shaped prose row (r6), as in Experience */
              <div key={bi} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', border: '1px solid var(--line)', background: 'var(--surface)', borderRadius: 'var(--radius-field)' }}>
                <span style={{ flex: '0 0 auto', color: 'var(--muted)', fontSize: 11, lineHeight: '19px' }}>—</span>
                <BulletText value={b} onChange={(v) => mutate((d) => { d.projects[i].bullets[bi] = v })} />
                <RemoveX size={10} lh="19px" onClick={() => undoRemove('Removed bullet',
                  (d) => d.projects[i].bullets.splice(bi, 1),
                  (d) => { d.projects[i].bullets = d.projects[i].bullets || []; d.projects[i].bullets.splice(bi, 0, b) })} />
              </div>
            ))}
            <DashedAdd onClick={() => mutate((d) => { d.projects[i].bullets = d.projects[i].bullets || []; d.projects[i].bullets.push('') })}>+ Add bullet</DashedAdd>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><RemoveLink onClick={() => undoRemove('Removed project',
            (d) => d.projects.splice(i, 1),
            (d) => { d.projects = d.projects || []; d.projects.splice(i, 0, p) })}>Remove project</RemoveLink></div>
        </Card>
      ))}
      {(data.projects || []).length === 0 && <EmptyState note={emptyNote} what="projects" />}
      <DashedAdd big onClick={() => mutate((d) => { d.projects = d.projects || []; d.projects.push({ name: '', description: '', url: '', bullets: [] }) })}>+ Add project</DashedAdd>
    </div>
  )
}
export function PublicationsEditor({ emptyNote, data, setField, mutate, onRemoved }) {
  const pubs = data.publications || []
  const undoRemove = useUndoRemove(mutate, onRemoved)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10 }}>
      {pubs.length === 0 ? <EmptyState note={emptyNote} what="publications" /> : pubs.map((p, i) => (
        <Card key={i} style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <MicroField label="Title" value={p.title} onChange={(v) => setField(`publications.${i}.title`, v)} />
          <MicroField label="Description" value={p.description} onChange={(v) => setField(`publications.${i}.description`, v)} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><RemoveLink onClick={() => undoRemove('Removed publication',
            (d) => d.publications.splice(i, 1),
            (d) => { d.publications = d.publications || []; d.publications.splice(i, 0, p) })} /></div>
        </Card>
      ))}
      <DashedAdd big onClick={() => mutate((d) => { d.publications = d.publications || []; d.publications.push({ title: '', description: '' }) })}>+ Add publication</DashedAdd>
    </div>
  )
}
