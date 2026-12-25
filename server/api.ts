// The small local API behind the screen. It runs inside the dev server, on this computer only.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'
import { COMMAND, type Answer } from '../src/crew.ts'
import { keyFrom, whichKeys } from './keys.ts'
import { opus } from './opus.ts'
import { Run } from './run.ts'
import { hasSkills } from './skill.ts'

const key = keyFrom()
const runs = new Map<string, Run>()
const isAgent = (x: unknown): x is string => typeof x === 'string' && !!COMMAND.get(x) && COMMAND.get(x)!.how !== 'off'
const ANSWERS = new Set(['build', 'later', 'skip', 'keep', 'drop'])

export function siteUrl(text: unknown): string | undefined {
  if (typeof text !== 'string' || !text.trim()) return
  try {
    const u = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`)
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return
    return u.hostname.includes('.') || u.hostname === 'localhost' ? u.origin : undefined
  } catch { return }
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let text = ''
  for await (const part of req) { text += part; if (text.length > 10_000) throw new Error('too long') }
  return JSON.parse(text)
}

export async function api(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (!url.pathname.startsWith('/api/')) return next()
  const send = (status: number, data: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)) }
  // Only this computer, and only our own page: another website can't reach the crew through your browser.
  const host = req.headers.host ?? '', from = req.headers.origin
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) || (from && from !== `http://${host}`)) return send(403, { error: 'Not allowed' })
  const run = runs.get(url.searchParams.get('run') ?? '')

  // Only yes or no per service. A key itself never leaves the server.
  if (req.method === 'GET' && url.pathname === '/api/keys') return send(200, { ...whichKeys(key), skills: hasSkills() })
  if (req.method === 'GET' && url.pathname === '/api/events') {
    if (!run) return send(404, { error: 'This run is over. Start a new one.' })
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' })
    const off = run.listen((e) => res.write(`data: ${JSON.stringify(e)}\n\n`))
    req.on('close', off)
    return
  }
  // Only JSON posts: another website in the same browser can't send those without asking first.
  if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(405, { error: 'Not allowed' })
  let data: Record<string, unknown>
  try { data = await body(req) } catch { return send(400, { error: 'Could not read the request.' }) }

  if (url.pathname === '/api/start') {
    const site = siteUrl(data.url)
    if (!site) return send(400, { error: 'Type a website address, for example yoursite.com.' })
    const agents = Array.isArray(data.agents) ? data.agents.filter(isAgent) : []
    if (!agents.length) return send(400, { error: 'Pick at least one agent.' })
    for (const old of runs.values()) old.stop()
    runs.clear()
    const id = randomUUID()
    runs.set(id, new Run(site, agents, undefined, { opus, key }))
    return send(200, { run: id })
  }
  if (!run) return send(404, { error: 'This run is over. Start a new one.' })
  if (url.pathname === '/api/stop') { run.stop(); return send(200, {}) }
  if (url.pathname === '/api/answer' && isAgent(data.agent) && ANSWERS.has(String(data.answer)))
    return run.answer(data.agent, data.answer as Answer) ? send(200, {}) : send(409, { error: 'That question was already answered.' })
  send(404, { error: 'Not found' })
}
