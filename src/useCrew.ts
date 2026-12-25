import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { COMMANDS, type AgentState, type Answer, type Choice, type CrewEvent, type Finding, type Made } from './crew'
import type { KeyName } from './keys'

export type Agent = { state: AgentState; step: string; findings: Finding[]; answer?: Answer; made?: Made; file?: string }
export type Crew = {
  status: 'ready' | 'running' | 'over'
  url: string
  /** The commands of this run, in order. */
  ids: string[]
  agents: Record<string, Agent>
  question?: { id: string; text: string; choices: Choice[] }
  error?: string
}
type Action = CrewEvent | { type: 'error'; text: string }

const asleep = (): Record<string, Agent> => Object.fromEntries(COMMANDS.map((c) => [c.id, { state: 'asleep', step: '', findings: [] }]))
const first: Crew = { status: 'ready', url: '', ids: [], agents: asleep() }

function reduce(crew: Crew, e: Action): Crew {
  const change = (id: string, part: Partial<Agent>): Crew => ({ ...crew, agents: { ...crew.agents, [id]: { ...crew.agents[id], ...part } } })
  switch (e.type) {
    case 'start': return { status: 'running', url: e.url, ids: e.agents, agents: asleep() }
    case 'state': return { ...change(e.id, { state: e.state }), question: crew.question?.id === e.id && e.state !== 'asking' ? undefined : crew.question }
    case 'step': return change(e.id, { step: e.text })
    case 'finding': return change(e.id, { step: e.text, findings: [...crew.agents[e.id].findings, { level: e.level, text: e.text }] })
    case 'ask': return { ...change(e.id, { step: e.question }), question: { id: e.id, text: e.question, choices: e.choices } }
    case 'made': return change(e.id, { made: e.made })
    case 'kept': return change(e.id, { step: 'Saved', file: e.file })
    case 'answered': return change(e.id, { answer: e.answer })
    case 'end': return { ...crew, status: 'over', question: undefined }
    case 'error': return { ...crew, status: crew.status === 'running' ? 'over' : crew.status, question: undefined, error: e.text }
  }
}

async function post(path: string, data: unknown) {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
  const reply = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(reply.error ?? 'The crew did not answer. Is the server still running?')
  return reply
}
const words = (err: unknown) => err instanceof Error && !(err instanceof TypeError) ? err.message : 'The crew did not answer. Is the server still running?'

// The run goes on in the server. This tab only remembers which one it was watching.
const remember = (id: string) => { try { sessionStorage.setItem('crew-run', id) } catch { /* then a reload starts fresh */ } }
const remembered = () => { try { return sessionStorage.getItem('crew-run') } catch { return null } }

export function useCrew() {
  const [crew, act] = useReducer(reduce, first)
  const run = useRef('')
  const source = useRef<EventSource>(undefined)
  // `again`: after a reload. If that run is over by now, say nothing and start fresh.
  const follow = useCallback((id: string, again: boolean) => {
    source.current?.close()
    run.current = id
    remember(id)
    const events = (source.current = new EventSource(`/api/events?run=${id}`))
    let heard = false
    events.onmessage = (m) => {
      heard = true
      const e = JSON.parse(m.data) as CrewEvent
      act(e)
      if (e.type === 'end') events.close()
    }
    // Leaving the page also ends up here, so a run that did answer stays remembered.
    events.onerror = () => { events.close(); if (!heard) remember(''); if (heard || !again) act({ type: 'error', text: 'Lost contact with the crew. Start again.' }) }
  }, [])
  useEffect(() => {
    const id = remembered()
    if (id) follow(id, true)
    return () => source.current?.close()
  }, [follow])

  const start = useCallback(async (url: string, agents: string[]) => {
    source.current?.close()
    try { follow((await post('/api/start', { url, agents })).run, false) }
    catch (err) { act({ type: 'error', text: words(err) }) }
  }, [follow])
  const answer = useCallback(async (id: string, choice: Answer) => {
    try { await post(`/api/answer?run=${run.current}`, { agent: id, answer: choice }) }
    catch (err) { act({ type: 'error', text: words(err) }) }
  }, [])
  const stop = useCallback(() => { post(`/api/stop?run=${run.current}`, {}).catch((err) => act({ type: 'error', text: words(err) })) }, [])
  // Which keys are there. Asked again when you come back to the page, for example after adding one in the terminal.
  const [keys, setKeys] = useState<Partial<Record<KeyName | 'skills', boolean>>>({})
  useEffect(() => {
    const ask = () => { fetch('/api/keys').then((r) => r.json()).then(setKeys).catch(() => {}) }
    ask()
    window.addEventListener('focus', ask)
    return () => window.removeEventListener('focus', ask)
  }, [])
  return { crew, keys, start, answer, stop }
}
