import { COMMAND, type Answer, type Choice, type Made } from './crew'
import { safeLink } from './plan'
import type { Agent } from './useCrew'

const MODELS: Record<string, string> = { 'claude-opus-5-6': 'Opus 5.6' }
const VERDICT = { fine: 'Nothing worth doing now', improve: 'Worth improving', not_now: 'Not now' }
const EFFORT = { small: 'Small job', medium: 'Medium job', big: 'Big job' }
const MARK = { ok: '✓', warn: '!', missing: '✕' }
const round = (n: number) => n >= 1000 ? `${Math.round(n / 1000)}k` : String(n)
const List = ({ title, items }: { title: string; items: string[] }) => items.length > 0 && <><h3>{title}</h3><ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul></>

/** What a subagent hands in, as a sheet of paper on the wall. All of it is text from a model, so it is only ever shown as text. */
export function Sheet({ id, agent, made, choices, onAnswer, onClose }: { id: string; agent: Agent; made: Made; choices?: Choice[]; onAnswer: (a: Answer) => void; onClose: () => void }) {
  const { use, problems } = made
  const command = COMMAND.get(id)!
  return (
    <article className="sheet" aria-label={`Result of ${command.name}`}>
      <button className="shut" onClick={onClose}>Close</button>
      <h2>{made.kind === 'plan' ? made.plan.title : command.job}</h2>
      {problems.length
        ? <div className="note bad"><b>Our rules found {problems.length === 1 ? 'a problem' : `${problems.length} problems`}</b> that Opus did not correct:<ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
        : <p className="note good"><b>Passed our rules.</b> {made.kind === 'plan' ? 'The rival pages really came up in the search.' : 'Every outside page it names really came up in the search.'} No made-up search numbers or promises.</p>}
      {made.kind === 'plan' ? <PlanBody plan={made.plan} /> : <ReportBody report={made.report} />}
      <p className="use">Command: {command.pack} {command.name}. {MODELS[use.model] ?? use.model}, {use.seconds} seconds, {round(use.tokensIn)} tokens read, {round(use.tokensOut)} written, from your Claude account.{agent.file && <><br />Saved: {agent.file}</>}</p>
      {choices && <div className="answers">{choices.map((c) => <button key={c.answer} onClick={() => onAnswer(c.answer)}>{c.label}</button>)}</div>}
    </article>
  )
}

function ReportBody({ report: r }: { report: Extract<Made, { kind: 'report' }>['report'] }) {
  return (
    <>
      <p className="lead"><b>{VERDICT[r.verdict]}.</b> {r.summary}</p>
      {r.proposals.length > 0 && <><h3>To do</h3><ol>{r.proposals.map((p, i) => <li key={i}><b>{p.title}</b> {p.what} <small>{EFFORT[p.effort]}</small></li>)}</ol></>}
      <h3>What it found</h3>
      <ul className="marks">{r.findings.map((f, i) => <li key={i} data-level={f.level}><i>{MARK[f.level]}</i><span>{f.text}{f.proof && <small>{f.proof}</small>}</span></li>)}</ul>
      <List title="Not checked" items={r.notChecked} />
    </>
  )
}

function PlanBody({ plan }: { plan: Extract<Made, { kind: 'plan' }>['plan'] }) {
  return (
    <>
      <p className="note"><b>Search volume not checked.</b> Look it up in two real tools before anyone writes this article.</p>
      <dl>
        <dt>Main search</dt><dd>{plan.phrase}</dd>
        <dt>Reader</dt><dd>{plan.reader}</dd>
        <dt>Why first</dt><dd>{plan.why}</dd>
      </dl>
      <h3>Outline</h3>
      <ol>{plan.outline.map((o, i) => <li key={i}><b>{o.heading}</b> {o.covers}</li>)}</ol>
      <h3>Who answers it today</h3>
      <ul>{plan.rivals.map((r, i) => <li key={i}>{safeLink(r.url) ? <a href={r.url} target="_blank" rel="noreferrer noopener">{r.title}</a> : <b>{r.title}</b>} {r.missing}</li>)}</ul>
      <List title="Questions to answer" items={plan.questions} />
      <List title="Needed before writing" items={plan.needs} />
      <List title="Other ideas" items={plan.others} />
    </>
  )
}
