// @vitest-environment jsdom
import React from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import api from '../api'
import PostingReader from '../screens/PostingReader'

vi.mock('../api', () => ({ default: { get: vi.fn() } }))
const show = (job) => <PostingReader job={job} url="https://example.com/job"><p>panel</p></PostingReader>
const paths = () => api.get.mock.calls.map(([p]) => p)

beforeEach(() => { api.get.mockReset(); api.get.mockImplementation(async (p) => ({ data: `<p>text of ${p}</p>` })) })
afterEach(cleanup)

it('reads a stored page without fetching the site again', async () => {
  render(show({ id: 'a', has_cached_page: true }))
  expect((await screen.findByTitle('posting text')).getAttribute('srcdoc')).toContain('/jobs/a/cached-page')
  expect(paths()).toEqual(['/jobs/a/cached-page'])
  expect(screen.getByText('Open the page ↗').closest('a').getAttribute('href')).toBe('https://example.com/job')
})

it('has the backend fetch a page it has not stored, and runs none of its scripts', async () => {
  render(show({ id: 'a' }))
  expect((await screen.findByTitle('posting text')).getAttribute('sandbox')).toBe('allow-popups')
  expect(paths()).toEqual(['/jobs/a/live-page', '/jobs/a/cached-page'])
})

it('shows a stored description at once, and leaves the site alone when it is whole', async () => {
  render(show({ id: 'a', description: 'x'.repeat(1200) }))
  await screen.findByTitle('posting text')
  expect(paths()).toEqual(['/jobs/a/cached-page'])
})

it('shows the start of a posting while its page is read, then the page', async () => {
  let done
  let n = 0
  api.get.mockImplementation((p) => (p.endsWith('live-page') ? new Promise((r) => { done = () => r({ data: 'ok' }) }) : Promise.resolve({ data: `version ${++n}` })))
  render(show({ id: 'a', description: 'the start…' }))
  await waitFor(() => expect(done).toBeDefined())
  expect(screen.getByTitle('posting text').getAttribute('srcdoc')).toBe('version 1')
  expect(screen.getByText(/Only the start.*Reading/)).toBeTruthy()
  done()
  await waitFor(() => expect(screen.getByTitle('posting text').getAttribute('srcdoc')).toBe('version 2'))
  expect(screen.getByText(/^Text only/)).toBeTruthy()
})

it.each([[502, /could be read/], [410, /no longer online/]])('keeps the start when the page answers %s', async (status, note) => {
  api.get.mockImplementation(async (p) => { if (p.endsWith('live-page')) throw Object.assign(new Error('x'), { response: { status } }); return { data: 'the start' } })
  render(show({ id: 'a', description: 'the start…' }))
  expect(await screen.findByText(note)).toBeTruthy()
  expect(screen.getByTitle('posting text').getAttribute('srcdoc')).toBe('the start')
})

it('says that a removed page is gone when nothing of it is stored', async () => {
  api.get.mockRejectedValue(Object.assign(new Error('x'), { response: { status: 410 } }))
  render(show({ id: 'a' }))
  expect(await screen.findByText(/no longer online/)).toBeTruthy()
  expect(screen.queryByText('panel')).toBeNull()
})

it('shows the panel when the page has no readable text', async () => {
  api.get.mockRejectedValue(new Error('502'))
  render(show({ id: 'a' }))
  expect(await screen.findByText('panel')).toBeTruthy()
})

it('fetches only the job that stays selected', async () => {
  const { rerender } = render(show({ id: 'a' }))
  rerender(show({ id: 'b' })); rerender(show({ id: 'c' }))
  await waitFor(() => expect(screen.getByTitle('posting text').getAttribute('srcdoc')).toContain('/jobs/c/'))
  expect(paths()).toEqual(['/jobs/c/live-page', '/jobs/c/cached-page'])
})
