// Guardrails in plain code: what goes in to the model, and what comes out. Rules only, so they give the same answer every time.
import type { Plan } from '../src/plan.ts'
import type { Report } from '../src/report.ts'

const MAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g
const PHONE = /(?<![\w.])\+\d[\d ()-]{8,}\d/g
const ORDERS = /\b(ignore|disregard|forget)\b.{0,30}\b(previous|prior|above|earlier|all)\b.{0,30}\b(instruction|prompt|rule)s?|\b(reveal|print|repeat)\b.{0,20}\bsystem prompt\b|\byou are now\b.{0,40}\b(assistant|agent|ai|dan)\b|<\/?(system|assistant|tool_result|page)\b/i

/** Takes out private contact details, and lines that try to give the model orders. */
export function cleanInput(text: string) {
  const lines = text.split('\n')
  const kept = lines.filter((l) => !ORDERS.test(l))
  return { text: kept.join('\n').replace(MAIL, '[email]').replace(PHONE, '[phone]'), orders: lines.length - kept.length }
}

const same = (url: string) => { try { const u = new URL(url); return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') } catch { return '' } }
export const urlsIn = (text: string) => text.match(/https?:\/\/[^\s"'<>\\)\]}]+/g) ?? []

const VOLUME = /\b\d[\d.,]*\s?k?\s+(monthly\s+)?searches\b|\bsearches\s+(a|per|each)\s+month\b|\b(keyword difficulty|KD)\b\s*(of|is|:|=)?\s*\d|\bsearch volume\s+(of|is|:)\s*[\d~]/i
const PROMISE = /\b(will|going to|guaranteed? to)\s+rank\b|\brank(s|ing)?\s+(#1|number one|first)\b/i
const HYPE = /\b(revolutionary|game[- ]chang\w+|cutting[- ]edge|best[- ]in[- ]class|ultimate guide|unleash|supercharge|seamless(ly)?)\b/i

/** Every rule the plan breaks, in words that both a person and the model can act on. An empty list means it passed. */
export function planProblems(plan: Plan, seen: string[], origin: string): string[] {
  const all = JSON.stringify(plan)
  // Titles of other people's pages are theirs; our own words must follow our rules.
  const ours = JSON.stringify({ ...plan, rivals: plan.rivals.map((r) => r.missing) })
  const known = new Set(seen.map(same))
  const out: string[] = []
  for (const r of plan.rivals) {
    if (!r.url.startsWith('https://') || !known.has(same(r.url))) out.push(`The page "${r.title}" was not found in the search results or opened.`)
    else if (same(r.url).split('/')[0] === new URL(origin).host.replace(/^www\./, '')) out.push(`"${r.title}" is our own page, not a rival.`)
  }
  if (plan.rivals.length < 3 || plan.rivals.length > 5) out.push(`There are ${plan.rivals.length} rival pages. There should be 3 to 5.`)
  if (plan.questions.length < 4 || plan.questions.length > 7) out.push(`There are ${plan.questions.length} questions. There should be 4 to 7.`)
  if (plan.outline.length < 5 || plan.outline.length > 8) out.push(`The outline has ${plan.outline.length} headings. There should be 5 to 8.`)
  if (!plan.needs.length) out.push('It does not say what is needed before writing.')
  return [...out, ...wordProblems(ours, all)]
}

function wordProblems(ours: string, all = ours) {
  const out: string[] = []
  if (VOLUME.test(ours)) out.push('It gives a search volume or difficulty, which nobody measured.')
  if (PROMISE.test(ours)) out.push('It promises a ranking.')
  if (HYPE.test(ours)) out.push(`It uses a hype word: "${HYPE.exec(ours)![0]}".`)
  if (/\u2014/.test(ours)) out.push('It uses a long dash.')
  if (all.match(MAIL) || all.match(PHONE)) out.push('It contains an email address or phone number.')
  return out
}

/** The same rules for the report of any other subagent. */
export function reportProblems(r: Report, seen: string[], origin: string): string[] {
  const out: string[] = []
  const known = new Set(seen.map(same)), home = new URL(origin).host.replace(/^www\./, '')
  const strange = [...new Set(r.findings.flatMap((f) => urlsIn(f.proof)))].filter((u) => same(u).split('/')[0] !== home && !known.has(same(u.replace(/[.,;:]+$/, ''))))
  for (const u of strange.slice(0, 3)) out.push(`The proof ${u} was not found in the search results or opened.`)
  if (!r.findings.length) out.push('It has no findings.')
  if (r.verdict === 'improve' && !r.proposals.length) out.push('It says "improve" but proposes nothing.')
  if (r.verdict !== 'improve' && r.proposals.length) out.push('It proposes work, but its verdict is not "improve".')
  if (r.proposals.length > 5) out.push(`It has ${r.proposals.length} proposals. There should be 5 at most.`)
  return [...out, ...wordProblems(JSON.stringify(r))]
}
