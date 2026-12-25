// Asks Claude Opus through the Claude Code that is installed and signed in on this computer.
// It can only search and read the web: no files, no commands, no connectors, no saved session.
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { urlsIn } from './guards.ts'
import { keyFrom } from './keys.ts'
import { MODEL_TOOLS } from './tools.ts'

export type Use = { model: string; tokensIn: number; tokensOut: number; seconds: number }
export type OpusJob = { rules: string; task: string; schema: object; model?: string; signal: AbortSignal; onStep: (text: string) => void }
export type Opus = (job: OpusJob) => Promise<{ value: unknown; use: Use; seen: string[] }>
/** The same Opus door with another model, for comparing them. */
export const withModel = (model: string, ask: Opus): Opus => (job) => ask({ ...job, model })

export const MODEL = 'claude-opus-5-6'
const MAX_MINUTES = 8
const MAX_TURNS = 24
const TOOLS = MODEL_TOOLS.join(',')

/** Problems a person can act on. The text is shown on screen. */
export class OpusError extends Error {
  /** True when the next job would fail in the same way. */
  stop: boolean
  constructor(message: string, stop = false) { super(message); this.stop = stop }
}

export const args = (job: Pick<OpusJob, 'rules' | 'schema' | 'model'>) => [
  '-p', '--model', job.model ?? MODEL, '--effort', 'medium',
  '--output-format', 'stream-json', '--verbose', '--json-schema', JSON.stringify(job.schema),
  '--system-prompt', job.rules, '--tools', TOOLS, '--allowedTools', TOOLS, '--permission-mode', 'dontAsk',
  '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--max-turns', String(MAX_TURNS),
]

/** Claude Code uses your own sign-in, or your API key when you saved one. Nothing else from this shell leaks in. */
export const cleanEnv = (env: NodeJS.ProcessEnv, apiKey?: string) => ({
  ...Object.fromEntries(Object.entries(env).filter(([k]) => !/^(CLAUDE|ANTHROPIC)|(_KEY|_TOKEN|_SECRET|PASSWORD)$/.test(k))),
  PATH: `${join(homedir(), '.local/bin')}:/opt/homebrew/bin:${env.PATH ?? ''}`,
  ...(apiKey && { ANTHROPIC_API_KEY: apiKey }),
})

const host = (url: unknown) => { try { return new URL(String(url)).host.replace(/^www\./, '') } catch { return 'a page' } }

/** One line of Claude Code's output, as words for the screen. */
export function stepOf(line: Record<string, any>): string | undefined {
  if (line.type !== 'assistant') return
  for (const part of line.message?.content ?? []) {
    if (part.type !== 'tool_use') continue
    if (part.name === 'WebSearch') return `Searching: ${String(part.input?.query ?? '').slice(0, 90)}`
    if (part.name === 'WebFetch') return `Reading ${host(part.input?.url)}`
    if (part.name === 'StructuredOutput') return 'Writing the answer'
  }
}

/** `model` is the one that wrote the answer. Claude Code also uses a small model to pre-read web pages. */
export function resultOf(line: Record<string, any>, model: string): { value: unknown; use: Use } {
  const text = String(line.result ?? '')
  if (/limit/i.test(text) && line.is_error) throw new OpusError('Your Claude plan has reached its limit. Try again after it resets.', true)
  if (/log ?in|authenticat|oauth/i.test(text) && line.is_error) throw new OpusError('Claude Code is signed out. Run "claude" in a terminal and sign in.', true)
  if (line.subtype === 'error_max_turns') throw new OpusError('Opus needed too many steps and was stopped.')
  if (line.is_error || line.structured_output === undefined) throw new OpusError('Opus gave no usable answer. Try again.')
  const all = line.modelUsage?.[model] ?? {}
  const sum = (...n: (number | undefined)[]) => n.reduce<number>((a, b) => a + (b ?? 0), 0)
  return {
    value: line.structured_output,
    use: { model, tokensIn: sum(all.inputTokens, all.cacheReadInputTokens, all.cacheCreationInputTokens), tokensOut: sum(all.outputTokens), seconds: Math.round((line.duration_ms ?? 0) / 1000) },
  }
}

export const opus: Opus = async (job) => {
  // An empty folder, so no project notes are read along.
  const folder = await mkdtemp(join(tmpdir(), 'site-crew-'))
  try {
    const signal = AbortSignal.any([job.signal, AbortSignal.timeout(MAX_MINUTES * 60_000)])
    const child = spawn('claude', args(job), { cwd: folder, env: cleanEnv(process.env, keyFrom()('claude')), signal, stdio: ['pipe', 'pipe', 'ignore'] })
    const failed = new Promise<never>((_, no) => child.on('error', (err: NodeJS.ErrnoException) => {
      if (job.signal.aborted) no(job.signal.reason)
      else no(new OpusError(err.code === 'ENOENT' ? 'Claude Code is not installed. Get it at claude.com/claude-code.' : `Opus took longer than ${MAX_MINUTES} minutes and was stopped.`))
    }))
    child.stdin.on('error', () => {})
    child.stdin.end(job.task)
    const read = (async () => {
      let model = 'unknown model'
      const seen: string[] = []
      for await (const text of createInterface({ input: child.stdout })) {
        let line: Record<string, any>
        try { line = JSON.parse(text) } catch { continue }
        if (line.type === 'assistant') model = line.message?.model ?? model
        // Addresses that really came up: search results and opened pages. A plan may only name these.
        if (line.type === 'user') seen.push(...urlsIn(JSON.stringify(line.message?.content ?? '')))
        for (const part of line.type === 'assistant' ? line.message?.content ?? [] : []) if (part.name === 'WebFetch') seen.push(String(part.input?.url))
        const step = stepOf(line)
        if (step) job.onStep(step)
        if (line.type === 'result') return { ...resultOf(line, model), seen }
      }
      signal.throwIfAborted()
      throw new OpusError('Claude Code stopped without an answer. Is it signed in?')
    })()
    read.catch(() => {})
    return await Promise.race([read, failed])
  } finally { await rm(folder, { recursive: true, force: true }) }
}
