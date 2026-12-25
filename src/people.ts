// Turns the crew's state into badges: one per lead, or one per subagent of a lead.
import { COMMANDS, LEADS, PACKS, type AgentState, type Answer, type Command, type Condition, type Head, type LeadId } from './crew'
import { KEYS, type KeyName } from './keys'
import type { Agent, Crew } from './useCrew'

export type Person = { id: string; name: string; word: string; job: string; foot: string; head: Head; helmet: string; agent: Agent; sign: string }

const STATE_WORDS: Record<AgentState, string> = { asleep: 'Asleep', working: 'Working', asking: 'Needs you', done: 'Done', later: 'Later', failed: 'Failed' }
const ANSWER_WORDS: Record<Answer, string> = { build: 'On build list', later: 'Later', skip: 'Skipped', keep: 'Plan kept', drop: 'Not kept' }
export const signOf = (a: Agent) => a.answer && (a.state === 'done' || a.state === 'later') ? ANSWER_WORDS[a.answer] : STATE_WORDS[a.state]
/** Extra agents wait for a kind of site we don't have yet. They stay out of sight until they are switched on. */
export const isExtra = (c: Command) => !!c.when
export const EXTRAS = COMMANDS.filter(isExtra)
export const WHEN: Record<Condition, string> = { articles: 'For a blog with articles', shop: 'For a shop', local: 'For a local business', app: 'For an app' }
export type Keys = Partial<Record<KeyName | 'skills', boolean>>
/** Why a command can't be ticked now, or nothing when it can. */
export const locked = (c: Command, keys: Keys) => c.off ?? (c.key && !keys[c.key] ? `Needs your ${KEYS[c.key].label} key: npm run keys` : c.how === 'opus' && keys.skills === false ? 'Get the skills first: npm run setup' : undefined)
export const teamOf = (id: LeadId, extra: boolean) => COMMANDS.filter((c) => c.lead === id && (extra || !isExtra(c)))
const over = (a: Agent) => a.state === 'done' || a.state === 'later' || a.state === 'failed'

/** A lead is what its team is: working while one of them works, done when all picked ones are. */
export function leadAgent(crew: Crew, id: LeadId, extra: boolean): { agent: Agent; sign: string } {
  const team = teamOf(id, true).filter((c) => crew.ids.includes(c.id))
  const ready = team.filter((c) => over(crew.agents[c.id]))
  const busy = team.find((c) => ['working', 'asking'].includes(crew.agents[c.id].state))
  const findings = ready.flatMap((c) => crew.agents[c.id].findings)
  if (busy) {
    const now = crew.agents[busy.id]
    return { agent: { state: now.state, step: `${busy.name}: ${now.step}`, findings }, sign: now.state === 'asking' ? 'Needs you' : `${ready.length + 1} of ${team.length}` }
  }
  if (!ready.length) return { agent: { state: 'asleep', step: '', findings: [] }, sign: team.length && crew.status === 'running' ? 'Next up' : `${teamOf(id, extra).length} subagents` }
  const states = ready.map((c) => crew.agents[c.id].state)
  const state = states.every((s) => s === 'failed') ? 'failed' : states.some((s) => s !== 'done') ? 'later' : 'done'
  return { agent: { state, step: '', findings }, sign: `${ready.length} of ${team.length} done` }
}

const HEADS: Head[] = ['box', 'round', 'wide', 'tall']
export function people(crew: Crew, view: LeadId | null, extra: boolean, keys: Keys): Person[] {
  if (!view) return LEADS.map((l) => ({ ...l, foot: '', ...leadAgent(crew, l.id, extra) }))
  return teamOf(view, extra).map((c, i) => ({
    id: c.id, name: PACKS[c.pack].label, word: c.name.toUpperCase().replaceAll('-', ' '), job: c.job,
    foot: locked(c, keys) ?? `Command: ${c.pack} ${c.name}`, head: HEADS[(i * 3 + c.name.length) % 4], helmet: PACKS[c.pack].helmet,
    agent: crew.agents[c.id], sign: c.how === 'off' ? 'Can\'t run here' : locked(c, keys) && crew.agents[c.id].state === 'asleep' ? 'Needs a key' : signOf(crew.agents[c.id]),
  }))
}
