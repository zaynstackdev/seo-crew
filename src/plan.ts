// What Quill hands over: a plan for one article. Not the article itself, because the company rule is research first.
export type Plan = {
  title: string
  phrase: string
  reader: string
  why: string
  rivals: { title: string; url: string; missing: string }[]
  questions: string[]
  outline: { heading: string; covers: string }[]
  needs: string[]
  others: string[]
}
export const text = { type: 'string' }
export const list = (items: object) => ({ type: 'array', items })
export const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
export const PLAN_SCHEMA = object({
  title: text, phrase: text, reader: text, why: text,
  rivals: list(object({ title: text, url: text, missing: text })),
  questions: list(text), outline: list(object({ heading: text, covers: text })), needs: list(text), others: list(text),
})

const isText = (x: unknown): x is string => typeof x === 'string'
const isTexts = (x: unknown) => Array.isArray(x) && x.every(isText)
export function isPlan(x: unknown): x is Plan {
  const p = x as Plan
  return !!p && [p.title, p.phrase, p.reader, p.why].every((t) => isText(t) && t.trim()) && [p.questions, p.needs, p.others].every(isTexts)
    && Array.isArray(p.outline) && p.outline.length > 0 && p.outline.every((o) => isText(o?.heading) && isText(o?.covers))
    && Array.isArray(p.rivals) && p.rivals.every((r) => isText(r?.title) && isText(r?.url) && isText(r?.missing))
}
export const safeLink = (url: string) => { try { return new URL(url).protocol === 'https:' ? url : undefined } catch { return undefined } }

export function planText(p: Plan, site: string, date: string, model: string) {
  const items = (list: string[]) => list.map((t) => `- ${t}`).join('\n') || '- None'
  return `# Article plan: ${p.title}

For: ${site}
Date: ${date}, by Quill (${model})
Search volume and difficulty: **not checked**. Fill these in from two real tools before anyone writes the article.

- Main search: ${p.phrase}
- Reader: ${p.reader}
- Why this one first: ${p.why}

## Who answers it today
${items(p.rivals.map((r) => `[${r.title.replace(/[[\]]/g, '')}](${r.url}): ${r.missing}`))}

## Questions to answer
${items(p.questions)}

## Outline
${p.outline.map((o, i) => `${i + 1}. **${o.heading}**: ${o.covers}`).join('\n')}

## Needed before writing
${items(p.needs)}

## Other ideas
${items(p.others)}
`
}
