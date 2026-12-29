// Fork-owned. A site that refuses to be framed used to leave the Feed with an error panel.
// The backend can read most of those pages, so their text is shown here instead; the panel
// (children) stays for the rest: pages that need a login or are built by scripts.
import React, { useEffect, useState } from 'react'
import api from '../api'
import { Helper, Link, Spinner } from '../ui'

const text = { responseType: 'text', transformResponse: (r) => r }

export default function PostingReader({ job, url, children }) {
  const [page, setPage] = useState({ id: null, html: null })   // html null = no text to show

  useEffect(() => {
    const ac = new AbortController()
    const get = (path) => api.get(`/jobs/${job.id}/${path}`, { ...text, signal: ac.signal })
    // a moment's wait: stepping through the list must not fetch every page passed on the way
    const timer = setTimeout(async () => {
      let html = null
      try {
        if (!job.has_cached_page) await get('live-page')   // fetches the page and stores its text
        html = (await get('cached-page')).data
      } catch { /* the panel says what to do */ }
      if (!ac.signal.aborted) setPage({ id: job.id, html: typeof html === 'string' && html.trim() ? html : null })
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
        <Helper style={{ flex: 1, minWidth: 0 }}>Text only: this site does not allow its page to be shown here.</Helper>
        <Link href={url} target="_blank" rel="noopener noreferrer" style={{ flex: '0 0 auto' }}>Open the page ↗</Link>
      </div>
      <iframe title="posting text" srcDoc={page.html} sandbox="allow-popups" referrerPolicy="no-referrer"
        style={{ flex: 1, minHeight: 0, width: '100%', border: 'none', background: 'var(--iframe-bg)' }} />
    </div>
  )
}
