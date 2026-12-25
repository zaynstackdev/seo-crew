// Saves what a person said yes to, as a text file in plans/<site>/. The only place where the crew writes anything.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Command, Made } from '../src/crew.ts'
import { planText } from '../src/plan.ts'
import { reportText } from '../src/report.ts'

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
export async function keep(origin: string, command: Command, made: Made, folder = join(import.meta.dirname, '..', 'plans')) {
  const place = join(folder, new URL(origin).host.replace(/[^a-z0-9.-]/gi, '-'))
  await mkdir(place, { recursive: true })
  const now = new Date()
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const [name, text] = made.kind === 'plan'
    ? [slug(made.plan.phrase) || 'article', planText(made.plan, origin, date, made.use.model)]
    : [slug(command.id), reportText(made.report, command.id.replace(':', ' '), origin, date, made.use.model, made.problems)]
  const file = join(place, `${date}-${name}.md`)
  await writeFile(file, text)
  return file
}
