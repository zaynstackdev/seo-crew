// What every thinking subagent hands back, whatever its skill. One shape, so one sheet and one set of rules fit all.
import { list, object, text } from './plan.ts'

export type Report = {
  verdict: 'fine' | 'improve' | 'not_now'
  summary: string
  findings: { level: 'ok' | 'warn' | 'missing'; text: string; proof: string }[]
  proposals: { title: string; what: string; effort: 'small' | 'medium' | 'big' }[]
  notChecked: string[]
}
const one = (...of: string[]) => ({ type: 'string', enum: of })
export const REPORT_SCHEMA = object({
  verdict: one('fine', 'improve', 'not_now'), summary: text,
  findings: list(object({ level: one('ok', 'warn', 'missing'), text, proof: text })),
  proposals: list(object({ title: text, what: text, effort: one('small', 'medium', 'big') })),
  notChecked: list(text),
})
const full = (x: unknown) => typeof x === 'string' && x.trim() !== ''
export function isReport(x: unknown): x is Report {
  const r = x as Report
  return !!r && ['fine', 'improve', 'not_now'].includes(r.verdict) && full(r.summary)
    && Array.isArray(r.findings) && r.findings.every((f) => ['ok', 'warn', 'missing'].includes(f?.level) && full(f.text) && typeof f.proof === 'string')
    && Array.isArray(r.proposals) && r.proposals.every((p) => full(p?.title) && full(p.what) && ['small', 'medium', 'big'].includes(p.effort))
    && Array.isArray(r.notChecked) && r.notChecked.every((t) => typeof t === 'string')
}

export function reportText(r: Report, command: string, site: string, date: string, model: string, problems: string[]) {
  const items = (l: string[]) => l.map((t) => `- ${t}`).join('\n') || '- None'
  return `# To build: ${command}

For: ${site}
Date: ${date}, by the "${command}" subagent (${model})
${problems.length ? `\nOur rules found problems that were not corrected:\n${items(problems)}\n` : ''}
${r.summary}

## To do
${r.proposals.map((p, i) => `${i + 1}. **${p.title}** (${p.effort}): ${p.what}`).join('\n') || 'Nothing.'}

## What it found
${items(r.findings.map((f) => `${{ ok: 'Fine', warn: 'Look at this', missing: 'Missing' }[f.level]}: ${f.text}${f.proof ? ` (${f.proof})` : ''}`))}

## Not checked
${items(r.notChecked)}
`
}
