// Fork-owned. A site that refuses to be framed used to leave the Feed with an error panel.
// Its text is shown here instead: what is stored of the job at once, and when that is
// nothing or only the start, the page itself, which the backend reads. The panel (children)
// is left for a job of which neither gives any text.
import React, { useEffect, useState } from 'react'
import api from '../api'
import { Helper, Link, Spinner } from '../ui'

const text = { responseType: 'text', transformResponse: (r) => r }
const ONLY_TEXT = 'Text only: this site does not allow its page to be shown here.'
const GONE = '<p style="padding:16px;font-family:sans-serif">The site has removed this page, and no text of it was stored.</p>'
const FULL = 1000   // a shorter description is usually a source's teaser (Adzuna sends 500 characters)

export default function PostingReader({ job, url, children }) {
  const [page, setPage] = useState({ id: null, html: null, note: '' })   // html null = no text to show

  useEffect(() => {
    const ac = new AbortController()
    const get = (path) => api.get(`/jobs/${job.id}/${path}`, { ...text, signal: ac.signal, timeout: 90000 }).then((r) => r.data)
    const show = (html, note) => { if (!ac.signal.aborted) setPage({ id: job.id, html: typeof html === 'string' && html.trim() ? html : null, note }) }
    const description = (job.description || '').trim()
    // a moment's wait: stepping through the list must not fetch every page passed on the way
    const timer = setTimeout(async () => {
      let html = null
      if (job.has_cached_page || description) html = await get('cached-page').catch(() => null)
      if (html && (job.has_cached_page || description.length >= FULL)) { show(html, ONLY_TEXT); return }
      if (html) show(html, 'Only the start of this posting is stored. Reading the rest from its page…')
      try {
        await get('live-page')                              // reads the page and stores its text
        show(await get('cached-page'), ONLY_TEXT)
      } catch (e) {
        const gone = e.response?.status === 410
        if (html || gone) show(html || GONE, gone ? 'This posting is no longer online.' : 'Only the start of this posting could be read.')
        else show(null)
      }
    }, 250)
    return () => { clearTimeout(timer); ac.abort() }
  }, [job.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (page.id !== job.id) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Spinner size={12} />
        <Helper>Loading the posting's text…</Helper>
      </div>
    )
  }
  if (!page.html) return children
  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 14px', borderBottom: '1px solid var(--line)' }}>
        <Helper style={{ flex: 1, minWidth: 0 }}>{page.note}</Helper>
        <Link href={url} target="_blank" rel="noopener noreferrer" style={{ flex: '0 0 auto' }}>Open the page ↗</Link>
      </div>
      <iframe title="posting text" srcDoc={page.html} sandbox="allow-popups" referrerPolicy="no-referrer"
        style={{ flex: 1, minHeight: 0, width: '100%', border: 'none', background: 'var(--iframe-bg)' }} />
    </div>
  )
}
