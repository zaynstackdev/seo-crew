import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { COMMAND, COMMANDS, LEADS, PACKS, type LeadId } from './crew'
import { EXTRAS, WHEN, isExtra, leadAgent, locked, people, signOf, teamOf } from './people'
import { Scene } from './scene/Scene'
import { Sheet } from './Sheet'
import { useCrew, type Agent } from './useCrew'

const MARK = { ok: '✓', warn: '!', missing: '✕' }
const MARK_WORDS = { ok: 'Fine', warn: 'Look at this', missing: 'Missing' }
const FREE = COMMANDS.filter((c) => c.how === 'code' && !c.key).map((c) => c.id)
const usesOpus = (id: string) => COMMAND.get(id)!.how === 'opus'

export function App() {
  const { crew, keys, start, answer, stop } = useCrew()
  const [url, setUrl] = useState(() => { try { return localStorage.getItem('crew-site') ?? '' } catch { return '' } })
  const [picked, setPicked] = useState<Set<string>>(() => new Set(FREE))
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set())
  const [view, setView] = useState<LeadId | null>(null)
  const [follow, setFollow] = useState(true)
  const [sheet, setSheet] = useState<string>()
  const [extra, setExtra] = useState(() => { try { return localStorage.getItem('crew-extra') === 'on' } catch { return false } })
  const running = crew.status === 'running'
  const busy = COMMANDS.find((c) => ['working', 'asking'].includes(crew.agents[c.id].state))
  const asked = crew.question && COMMAND.get(crew.question.id)

  // The wall goes where the work is, until you look somewhere else yourself.
  useEffect(() => { if (busy && follow) setView(busy.lead) }, [busy?.lead, follow]) // eslint-disable-line
  const newest = asked && crew.agents[asked.id].made ? asked.id : undefined
  useEffect(() => { if (newest) setSheet(newest) }, [newest])

  const toggle = (set: Set<string>, id: string) => { const next = new Set(set); if (!next.delete(id)) next.add(id); return next }
  const look = (id: LeadId | null) => { setFollow(false); setView(id) }
  const visible = COMMANDS.filter((c) => extra || !isExtra(c))
  const switchExtra = (on: boolean) => {
    setExtra(on)
    try { localStorage.setItem('crew-extra', on ? 'on' : 'off') } catch { /* only for this visit then */ }
    // What you can't see must not run.
    if (!on) setPicked((old) => new Set([...old].filter((id) => !isExtra(COMMAND.get(id)!))))
  }
  const wall = useMemo(() => people(crew, view, extra, keys), [crew, view, extra, keys])
  const tap = (id: string) => view ? setFlipped((old) => toggle(old, id)) : look(id as LeadId)
  const go = (e: FormEvent) => { e.preventDefault(); setFlipped(new Set()); setSheet(undefined); setFollow(true); try { localStorage.setItem('crew-site', url) } catch { /* only for this visit then */ } void start(url, [...picked]) }
  const pickTeam = (id: LeadId) => setPicked((old) => {
    const team = teamOf(id, extra).filter((c) => !locked(c, keys)).map((c) => c.id), next = new Set(old)
    const all = team.every((c) => old.has(c))
    for (const c of team) if (all) next.delete(c); else next.add(c)
    return next
  })

  const opus = [...picked].filter(usesOpus).length
  const ran = crew.ids.map((id) => crew.agents[id])
  const count = (test: (a: Agent) => boolean) => ran.filter(test).length
  const parts = [[count((a) => a.state === 'done' && !a.answer), 'fine'], [count((a) => a.answer === 'build' || a.answer === 'keep'), 'on the build list'], [count((a) => a.state === 'later' && a.answer !== 'build'), 'for later'], [count((a) => a.answer === 'skip'), 'skipped'], [count((a) => a.state === 'failed'), 'failed']] as const
  const summary = crew.status === 'over' && !crew.error ? `${parts.filter(([n]) => n).map(([n, w]) => `${n} ${w}`).join(', ') || 'Nothing was checked'}.` : ''
  const shown = sheet ? crew.agents[sheet] : undefined

  return (
    <div className="app">
      <aside className="panel">
        <h1>Site crew</h1>
        <p className="intro">{LEADS.length} leaders with {visible.length} subagents work on your site, one at a time. They stop and ask you when something is missing.</p>
        <form onSubmit={go}>
          <label htmlFor="url">Website</label>
          <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} disabled={running} placeholder="yoursite.com" autoComplete="off" spellCheck={false} />
          {running
            ? <button type="button" className="main quiet" onClick={stop}>Stop the crew</button>
            : <button className="main" disabled={!picked.size}>{picked.size ? `Start ${picked.size} subagent${picked.size > 1 ? 's' : ''}` : 'Pick a subagent first'}</button>}
          {!running && <p className="cost">{opus ? `${opus} of them use${opus === 1 ? 's' : ''} Opus from your Claude account. The crew asks again after every 10.` : 'All free: plain checks, no Opus.'}</p>}
        </form>
        {crew.error && <p className="error" role="alert">{crew.error}</p>}

        <div className="talk" data-on={crew.status !== 'ready'}>
          {asked && crew.question && (
            <section className="question" aria-live="assertive">
              <h2>{LEADS.find((l) => l.id === asked.lead)!.name}'s {asked.name.replaceAll('-', ' ')} asks</h2>
              <p>{crew.question.text}</p>
              <div className="answers">
                {crew.question.choices.map((c) => <button key={c.answer} onClick={() => answer(asked.id, c.answer)}>{c.label}</button>)}
              </div>
            </section>
          )}
          {!asked && (busy || summary) && (
            <p className="now" aria-live="polite">{busy ? <><b>{busy.name.replaceAll('-', ' ')}</b> {crew.agents[busy.id].step || 'is getting ready'}</> : <><b>Finished.</b> {summary}</>}</p>
          )}
          {!asked && busy && <Found agent={crew.agents[busy.id]} last={4} />}
        </div>

        <div className="picks">
          <button disabled={running} onClick={() => setPicked(new Set([...FREE, ...COMMANDS.filter((c) => c.key && keys[c.key]).map((c) => c.id)]))}>Only free checks</button>
          <button disabled={running} onClick={() => setPicked(new Set(visible.filter((c) => !locked(c, keys)).map((c) => c.id)))}>Pick all</button>
          <button disabled={running} onClick={() => setPicked(new Set())}>Clear</button>
        </div>
        <label className="switch">
          <input type="checkbox" role="switch" checked={extra} disabled={running} onChange={(e) => switchExtra(e.target.checked)} />
          <span><b>Enable extra agents</b><em>{EXTRAS.length} more, for a site with articles, a shop, a local business or an app</em></span>
        </label>
        <ul className="crew">
          {LEADS.map((l) => {
            const team = teamOf(l.id, extra), { agent, sign } = leadAgent(crew, l.id, extra), open = view === l.id
            const mine = team.filter((c) => picked.has(c.id)).length
            return (
              <li key={l.id} data-state={agent.state}>
                <div className="row">
                  <button className="who" aria-expanded={open} onClick={() => look(open ? null : l.id)}><b>{l.name}: {l.word.toLowerCase()}</b><span>{l.job}</span></button>
                  <span className="state">{agent.state === 'asleep' ? `${mine} of ${team.length}` : sign}</span>
                </div>
                {open && (
                  <div className="team">
                    <button className="all" disabled={running} onClick={() => pickTeam(l.id)}>Pick this whole team</button>
                    <ul>{team.map((c) => {
                      const a = crew.agents[c.id], why = locked(c, keys), off = !!why
                      return (
                        <li key={c.id} data-state={a.state} data-off={off}>
                          <label>
                            <input type="checkbox" checked={picked.has(c.id)} disabled={running || off} onChange={() => setPicked((old) => toggle(old, c.id))} />
                            <span><b>{c.name.replaceAll('-', ' ')}</b> <small className="pack" style={{ color: PACKS[c.pack].helmet }}>{PACKS[c.pack].label}</small><em>{why ?? c.job}</em>{c.when && <em className="when">{WHEN[c.when]}</em>}</span>
                            <span className="state">{off ? '' : a.state !== 'asleep' ? signOf(a) : c.how === 'opus' ? 'Opus' : 'Free'}</span>
                          </label>
                          {a.made && <button className="read" onClick={() => setSheet(c.id)}>Read the result</button>}
                          {!a.made && a.findings.length > 0 && a.state !== 'working' && <Found agent={a} />}
                        </li>
                      )
                    })}</ul>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <p className="credit">Skills by {Object.values(PACKS).flatMap((p) => p.repo ? [p.repo] : []).map((r, i) => <span key={r}>{i ? ', ' : ''}<a href={`https://github.com/${r}`} target="_blank" rel="noreferrer">{r}</a></span>)}.</p>
      </aside>
      <main className="stage">
        <Scene people={wall} view={view} flipped={flipped} onTap={tap} />
        {view && <button className="back" onClick={() => look(null)}>All teams</button>}
        {running && !follow && <button className="back follow" onClick={() => setFollow(true)}>Follow the work</button>}
        <p className="hint">{view ? 'Pull a badge to swing it. Click to read the back.' : 'Pull a badge to swing it. Click to see the team.'}</p>
        {sheet && shown?.made && <Sheet id={sheet} agent={shown} made={shown.made} choices={crew.question?.id === sheet ? crew.question.choices : undefined} onAnswer={(a) => answer(sheet, a)} onClose={() => setSheet(undefined)} />}
      </main>
    </div>
  )
}

function Found({ agent, last = 99 }: { agent: Agent; last?: number }) {
  return (
    <ul className="found">
      {agent.findings.slice(-last).map((f, i) => <li key={i} data-level={f.level}><i role="img" aria-label={MARK_WORDS[f.level]}>{MARK[f.level]}</i>{f.text}</li>)}
    </ul>
  )
}
