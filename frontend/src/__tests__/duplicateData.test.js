import { describe, expect, it } from 'vitest'
import { duplicateData } from '../screens/duplicateData'

describe('duplicateData', () => {
  it('drops what belongs to one tailor run and keeps the content', () => {
    const source = {
      summary: 'S', section_titles: { summary: 'Profile' }, profile_image_enabled: false,
      experience: [{ company: 'Acme', bullets: ['a'], suggested_bullets: ['b'] }, null],
      _tailor_notes: 'n', _tailor_context: { job_description: 'jd' }, _score: { Tailored: 80 },
    }
    const before = JSON.parse(JSON.stringify(source))
    expect(duplicateData(source)).toEqual({
      summary: 'S', section_titles: { summary: 'Profile' }, profile_image_enabled: false,
      experience: [{ company: 'Acme', bullets: ['a'] }, null],
    })
    expect(source).toEqual(before)   // the open résumé keeps its own suggestions
  })

  it('accepts a résumé with no data or a malformed experience', () => {
    expect(duplicateData(null)).toEqual({})
    expect(duplicateData({ experience: 'x' })).toEqual({ experience: 'x' })
  })
})
