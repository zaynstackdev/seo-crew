// npm run setup: fetches the three skill packs from their own repositories, at commits this version was tried with.
// They are other people's work (all MIT) and stay in packs/, outside our git.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { PACKS as REPOS } from '../src/crew.ts'
import { PACKS, hasSkills } from './skill.ts'

const COMMITS = { seo: '63e1a59', blog: 'c513e54', marketing: '52e78c7' } as const

if (process.argv.includes('--if-missing') && hasSkills()) process.exit(0)
mkdirSync(PACKS, { recursive: true })
for (const [pack, commit] of Object.entries(COMMITS) as [keyof typeof COMMITS, string][]) {
  const folder = join(PACKS, pack), repo = REPOS[pack].repo!
  console.log(`Getting ${repo}`)
  if (existsSync(folder)) rmSync(folder, { recursive: true })
  const git = (...args: string[]) => execFileSync('git', args, { stdio: ['ignore', 'ignore', 'inherit'] })
  git('clone', '--quiet', '--filter=blob:none', '--no-checkout', `https://github.com/${repo}.git`, folder)
  git('-C', folder, 'checkout', '--quiet', commit)
}
console.log('The skills are ready.')
