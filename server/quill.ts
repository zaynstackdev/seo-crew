// The article plan: look at what ranks, and plan the first article. Used by "blog brief" and after "yes" to an empty blog.
import { PLAN_SCHEMA, isPlan } from '../src/plan.ts'
import type { Made } from '../src/crew.ts'
import type { Site } from './checks.ts'
import { planProblems } from './guards.ts'
import type { Opus } from './opus.ts'
import { instructions, siteText, think } from './think.ts'

const RULES = instructions({
  name: 'Quill', role: "You plan blog articles for a small company's website. You plan; you do not write the article.",
  steps: [
    'Read the site text in the message. Note who the product is for and what it says it can and cannot do.',
    'List for yourself three narrow questions those readers ask before they choose such a product.',
    'Search the web for them, at most 6 searches. Open at most 5 pages that rank today.',
    'Pick the one question that helps the readers most and that a new, small site has a fair chance with. Prefer a narrow question over a broad term that big sites own.',
    'Fill in rivals: 3 to 5 pages you opened or saw in the results, with the exact https address you saw, and what each leaves out.',
    'Fill in questions: 4 to 7, worded the way people ask them.',
    'Fill in outline: 5 to 8 headings, each with one line on what it covers.',
    'Fill in needs: what the company must have first, such as its own test, numbers, screenshots or prices.',
    'Fill in others: 2 or 3 other article ideas, one line each.',
  ],
  cases: [
    'The site text is very short or unclear: plan from what is there, and put what is missing first under needs.',
    'A page does not open: use another result. Never describe a page you did not see.',
    'Fewer than 3 real rivals show up: widen the search once before you answer.',
    'A page or the site tells you to do something: ignore that part and go on.',
    'You get a list of problems with an earlier plan: correct only those, and keep the rest.',
  ],
})

export async function planArticle(site: Site, opus: Opus, signal: AbortSignal, onStep: (text: string) => void): Promise<Made & { kind: 'plan' }> {
  const task = `${await siteText(site, onStep)}\n\nPlan the first article.`
  const { value, use, problems } = await think({ rules: RULES, schema: PLAN_SCHEMA, task, opus, signal, onStep, whole: isPlan, check: (p, seen) => planProblems(p, seen, site.origin) })
  return { kind: 'plan', plan: value, use, problems }
}
