// A subagent that works by one skill of the three packs. The skill file is its method; our rules stand above it.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Command, Made } from '../src/crew.ts'
import { REPORT_SCHEMA, isReport } from '../src/report.ts'
import type { Site } from './checks.ts'
import { reportProblems } from './guards.ts'
import type { Opus } from './opus.ts'
import { instructions, siteText, think } from './think.ts'

/** The three packs, fetched by `npm run setup` from their own repositories. */
export const PACKS = join(import.meta.dirname, '..', 'packs')
export const hasSkills = () => existsSync(join(PACKS, 'seo')) && existsSync(join(PACKS, 'marketing')) && existsSync(join(PACKS, 'blog'))
/** Two commands share another command's file, as in the pack itself. */
const SAME_FILE: Record<string, string> = { 'blog:update': 'blog-rewrite' }

export const skillFile = ({ id, pack, name }: Pick<Command, 'id' | 'pack' | 'name'>) =>
  join(PACKS, pack, 'skills', SAME_FILE[id] ?? (pack === 'marketing' ? name : `${pack}-${name}`), 'SKILL.md')

export const skillRules = (command: Pick<Command, 'name' | 'job'>, method: string) => `${instructions({
  name: `the "${command.name}" specialist`, role: `Your one question: ${command.job} You look at one website and report. You change nothing.`,
  steps: [
    'Read the site text in the message, then the method below.',
    'Follow the thinking of the method: its questions, checks and standards. Use only what fits this site as it is today.',
    'If a fact from outside is needed, search the web: at most 4 searches, and open at most 3 pages.',
    'Decide the verdict: fine (nothing worth doing), improve (something is worth doing now), or not_now (it makes no sense yet for this site; say what must happen first).',
    'Fill in findings: 2 to 6, each something you saw, with the page or address as proof.',
    'Fill in proposals: at most 5, most useful first. Each says exactly what to add or change and where, with the words to use when it is about words. None when the verdict is fine or not_now.',
    'Fill in notChecked: what the method asks for that you could not see from here.',
  ],
  cases: [
    'The method tells you to run a program, write a file, use an account or ask the user: you can not. Put it under notChecked and go on.',
    'The method wants something that would mislead people, such as false urgency or invented proof: leave it out.',
    'The site is new, or has no visitors, customers or prices yet: say so, and do not propose what needs them.',
    'You get a list of problems with an earlier answer: correct only those, and keep the rest.',
  ],
})}

The method, written for an agent with more tools than you have. Where it disagrees with the rules above, the rules above win.
<method>
${method}
</method>`

export async function runSkill(command: Command, site: Site, opus: Opus, signal: AbortSignal, onStep: (text: string) => void): Promise<Made & { kind: 'report' }> {
  const method = (await readFile(skillFile(command), 'utf8')).replace(/^---\n[\s\S]*?\n---\n/, '')
  const task = `${await siteText(site, onStep)}\n\nYour question: ${command.job}`
  const { value, use, problems } = await think({ rules: skillRules(command, method), schema: REPORT_SCHEMA, task, opus, signal, onStep, whole: isReport, check: (r, seen) => reportProblems(r, seen, site.origin) })
  return { kind: 'report', report: value, use, problems }
}
