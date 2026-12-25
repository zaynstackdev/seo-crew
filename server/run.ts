// One run: the picked commands work one after another, team by team. When something is missing, the crew waits for an answer.
import { COMMANDS, type Answer, type Choice, type Command, type CrewEvent, type Made } from '../src/crew.ts'
import { CHECKS, CONDITIONS, Site } from './checks.ts'
import { keep as keepFile } from './keep.ts'
import { OpusError, type Opus } from './opus.ts'
import { planArticle } from './quill.ts'
import { KEYS } from '../src/keys.ts'
import type { GetKey } from './keys.ts'
import { ServiceError } from './services.ts'
import { hasSkills, runSkill } from './skill.ts'
import { allow } from './tools.ts'

const LIST: Choice[] = [{ answer: 'build', label: 'Add to build list' }, { answer: 'later', label: 'Later' }, { answer: 'skip', label: 'Skip' }]
/** `opus` is given by the live server only (api.ts). Without it nothing can spend the Claude plan, tests included. */
type Tools = { load?: typeof fetch; key?: GetKey; opus?: Opus; keep?: typeof keepFile }

/** Pause after each line, so a person can follow. The checks themselves are faster. */
const PACE_MS = 420
/** After this many failed tries a person has to look; the button to try again is gone. */
const MAX_FAILS = 2
/** After this many Opus jobs the crew asks before it goes on, so a long list can't use up the plan unnoticed. */
export const OPUS_PAUSE = 10

const noOpus: Opus = async () => { throw new OpusError('Opus is not connected.') }

export class Run {
  readonly events: CrewEvent[] = []
  finished: Promise<void>
  private listeners = new Set<(e: CrewEvent) => void>()
  private abort = new AbortController()
  private waiting?: { id: string; choices: Choice[]; resolve: (a: Answer) => void }
  private ids: Set<string>
  private pace: number
  private tools: Tools
  private opusJobs = 0
  /** Set when Opus must not be asked again in this run: the plan is used up, or the person said stop. */
  private noMore = ''

  constructor(url: string, ids: string[], pace = PACE_MS, tools: Tools = {}) {
    this.ids = new Set(ids)
    this.pace = pace
    this.tools = tools
    this.finished = this.work(new Site(url, this.abort.signal, tools.load, tools.key))
  }
  listen(fn: (e: CrewEvent) => void) {
    this.events.forEach(fn)
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  answer(id: string, answer: Answer) {
    if (this.waiting?.id !== id || !this.waiting.choices.some((c) => c.answer === answer)) return false
    const { resolve } = this.waiting
    this.waiting = undefined
    this.emit({ type: 'answered', id, answer })
    resolve(answer)
    return true
  }
  stop() { this.abort.abort() }

  private emit(e: CrewEvent) { this.events.push(e); this.listeners.forEach((fn) => fn(e)) }
  private step = (id: string) => (text: string) => { if (!this.abort.signal.aborted) this.emit({ type: 'step', id, text }) }
  private rest() { return new Promise<void>((done) => setTimeout(done, this.abort.signal.aborted ? 0 : this.pace)) }
  private async ask(id: string, question: string, choices: Choice[]) {
    const { signal } = this.abort
    const answer = await new Promise<Answer | undefined>((resolve) => {
      this.waiting = { id, choices, resolve }
      signal.addEventListener('abort', () => resolve(undefined), { once: true })
      this.emit({ type: 'state', id, state: 'asking' })
      this.emit({ type: 'ask', id, question, choices })
    })
    signal.throwIfAborted()
    return answer!
  }
  private end(id: string, state: 'done' | 'later' | 'failed') { this.emit({ type: 'state', id, state }) }

  private async code(site: Site, c: Command) {
    const { signal } = this.abort
    const question = await CHECKS[c.check!](site, {
      step: async (text) => { signal.throwIfAborted(); this.emit({ type: 'step', id: c.id, text }); await this.rest() },
      find: async (level, text) => { signal.throwIfAborted(); this.emit({ type: 'finding', id: c.id, level, text }); await this.rest() },
    })
    if (!question) return this.end(c.id, 'done')
    const plans = c.id === 'own:blog'
    const answer = await this.ask(c.id, question, plans ? [{ answer: 'build', label: 'Ask Opus to plan it' }, ...LIST.slice(1)] : LIST)
    if (plans && answer === 'build') return this.opus(site, c)
    this.end(c.id, answer === 'skip' ? 'done' : 'later')
  }

  /** A thinking subagent at work. A failed try can be repeated once or left; it never ends the whole run. */
  private async opus(site: Site, c: Command) {
    const { signal } = this.abort
    if (!this.noMore && this.opusJobs && this.opusJobs % OPUS_PAUSE === 0) {
      const go = await this.ask(c.id, `${this.opusJobs} Opus jobs are done, all from your Claude account. Go on?`, [{ answer: 'build', label: 'Go on' }, { answer: 'later', label: 'No more Opus' }])
      if (go !== 'build') this.noMore = 'You stopped the Opus jobs'
    }
    if (!this.noMore && !hasSkills() && c.id !== 'own:blog' && c.id !== 'blog:brief') this.noMore = 'the skills are missing, run "npm run setup"'
    if (this.noMore) { this.emit({ type: 'finding', id: c.id, level: 'warn', text: `Not done: ${this.noMore}` }); return this.end(c.id, 'later') }
    this.opusJobs++
    const ask = this.tools.opus ?? noOpus
    for (let fails = 0; ;) {
      this.emit({ type: 'state', id: c.id, state: 'working' })
      let question: string, choices: Choice[]
      let made: Made | undefined
      try {
        made = c.id === 'own:blog' || c.id === 'blog:brief' ? await planArticle(site, ask, signal, this.step(c.id)) : await runSkill(c, site, ask, signal, this.step(c.id))
        signal.throwIfAborted()
        this.emit({ type: 'made', id: c.id, made })
        const broken = made.problems.length ? ` It still breaks ${made.problems.length} of our rules.` : ''
        if (made.kind === 'report') {
          for (const f of made.report.findings) this.emit({ type: 'finding', id: c.id, level: f.level, text: f.text })
          this.emit({ type: 'step', id: c.id, text: made.report.summary })
          if (!made.report.proposals.length) return this.end(c.id, made.report.verdict === 'not_now' ? 'later' : 'done')
          const n = made.report.proposals.length
          question = `${n} thing${n > 1 ? 's' : ''} to improve.${broken} Add to the build list?`
          choices = LIST
        } else {
          question = `The article plan is ready.${broken} Keep it?`
          choices = [{ answer: 'keep', label: 'Keep the plan' }, { answer: 'drop', label: "Don't keep it" }]
        }
      } catch (err) {
        if (signal.aborted) throw err
        fails++
        question = err instanceof OpusError ? err.message : 'Something went wrong while asking Opus.'
        // A used-up plan or a lost sign-in would fail every next job in the same way.
        if (err instanceof OpusError && err.stop) { this.noMore = err.message; this.emit({ type: 'finding', id: c.id, level: 'missing', text: err.message }); return this.end(c.id, 'failed') }
        if (fails >= MAX_FAILS) question += ` It stopped after ${fails} tries.`
        choices = [...(fails < MAX_FAILS ? [{ answer: 'build', label: 'Try again' } as const] : []), { answer: 'later', label: 'Later' }]
      }
      const answer = await this.ask(c.id, question, choices)
      if (answer === 'build' && !made) continue
      const yes = !!made && (answer === 'keep' || answer === 'build')
      if (yes) {
        allow('saveFile', yes)
        this.emit({ type: 'kept', id: c.id, file: await (this.tools.keep ?? keepFile)(site.origin, c, made!) })
      }
      return this.end(c.id, yes || answer === 'skip' ? 'done' : 'later')
    }
  }

  private async work(site: Site) {
    await Promise.resolve()
    const { signal } = this.abort
    const picked = COMMANDS.filter((c) => this.ids.has(c.id) && c.how !== 'off')
    this.emit({ type: 'start', url: site.origin, agents: picked.map((c) => c.id) })
    for (const c of picked) {
      if (signal.aborted) break
      this.emit({ type: 'state', id: c.id, state: 'working' })
      await this.rest()
      try {
        const when = c.when && CONDITIONS[c.when]
        if (c.key && !site.key(c.key)) {
          this.emit({ type: 'finding', id: c.id, level: 'warn', text: `Not now: the ${KEYS[c.key].label} key is missing` })
          this.end(c.id, 'later')
        } else if (when && !(await when.test(site))) {
          this.emit({ type: 'finding', id: c.id, level: 'warn', text: `Not now: ${when.no}` })
          await this.rest()
          this.end(c.id, 'later')
        } else await (c.how === 'code' ? this.code(site, c) : this.opus(site, c))
      } catch (err) {
        if (signal.aborted) { this.emit({ type: 'state', id: c.id, state: 'asleep' }); break }
        const late = err instanceof Error && err.name === 'TimeoutError'
        this.emit({ type: 'finding', id: c.id, level: 'missing', text: err instanceof ServiceError ? err.message : late ? 'The site took too long to answer' : 'The site could not be reached' })
        this.end(c.id, 'failed')
      }
    }
    this.emit({ type: 'end', stopped: signal.aborted })
  }
}
