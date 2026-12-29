// The content of a résumé without what belongs to one tailor run: the notes, the pasted job description, that
// job's score and the suggested bullets nobody accepted yet. What "Duplicate" gives the new base résumé.
const JOB_KEYS = ['_tailor_notes', '_tailor_context', '_score']

export function duplicateData(data) {
  const copy = JSON.parse(JSON.stringify(data || {}))
  JOB_KEYS.forEach((key) => { delete copy[key] })
  if (Array.isArray(copy.experience)) copy.experience.forEach((entry) => { if (entry) delete entry.suggested_bullets })
  return copy
}
