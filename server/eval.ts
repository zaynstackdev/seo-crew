// Scores Quill on real sites, so a change of model or instructions can be compared with the last one.
// Uses your Claude account: npm run eval -- yoursite.com [model]
import { appendFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { Site } from './checks.ts'
import { MODEL, opus, withModel } from './opus.ts'
import { planArticle } from './quill.ts'

const [site, model = MODEL] = process.argv.slice(2)
if (!site) { console.log('Which site? For example: npm run eval -- yoursite.com'); process.exit(1) }
const stop = new AbortController()
let tries = 0
const { plan, use, problems } = await planArticle(new Site(`https://${site}`, stop.signal), withModel(model, async (job) => { tries++; return opus(job) }), stop.signal, (t) => console.log('  ', t))
const row = { date: new Date().toISOString().slice(0, 16), site, model: use.model, passed: !problems.length, firstTry: tries === 1 && !problems.length, problems, seconds: use.seconds, tokensIn: use.tokensIn, tokensOut: use.tokensOut, title: plan.title, phrase: plan.phrase, rivals: plan.rivals.map((r) => r.url) }
const folder = join(import.meta.dirname, '..', 'evals')
await mkdir(folder, { recursive: true })
await appendFile(join(folder, 'quill.jsonl'), JSON.stringify(row) + '\n')
console.log(row)
