import { useEffect, useRef, useState } from 'react'
import { DiffBlock, formatClock, Plain } from '../components'
import { AGENTS, getScenario, PRESET_EMAIL, PRICE_EMAIL, STATUS_LABEL, WITHDRAWAL_EMAIL } from '../content'
import { runDstSuite } from '../firmware/schedule'
import { agentPhase, isRunning, type AgentPhase, type FeedItem } from '../model'
import { useDemo } from '../store'
import type { AgentId, RemoteState, Ticket, TicketDraft } from '../types'

function remotePhase(id: AgentId, remote: RemoteState): AgentPhase {
  const ticket = remote.ticket
  if (!ticket) return 'idle'
  const posted = (ticket.steps ?? []).some((step) => step.agent === id)
  if (id === 'engineering' && posted && remote.gates.merge === 'pending') return 'hold'
  if (id === 'docs' && remote.gates.reply === 'pending') return 'hold'
  return posted ? 'done' : 'idle'
}

const PHASE_LABEL: Record<AgentPhase, string> = {
  idle: 'Idle',
  directing: 'Directing',
  working: 'Working',
  hold: 'Needs you',
  done: 'Done',
}

export function Ops() {
  const { state, dispatch } = useDemo()
  const ticket = state.tickets.find((item) => item.id === state.selectedTicketId) ?? null
  const scenario = ticket ? getScenario(ticket.scenario) : null
  const running = isRunning(state)
  const waiting =
    state.pipeline && ticket && state.pipeline.ticketId === ticket.id && !state.pipeline.done
      ? state.pipeline.waitingFor
      : null
  const pending =
    state.pipeline && state.pipeline.pending && !state.pipeline.waitingFor && !state.pipeline.done
      ? state.pipeline.steps[state.pipeline.index]
      : undefined
  const showLive = Boolean(pending && state.pipeline?.ticketId === ticket?.id)
  const lock = useRef(false)
  const [founderKey, setFounderKey] = useState(() => window.localStorage.getItem('brewlyKey') ?? '')

  function openMail(ticket: TicketDraft) {
    if (lock.current) return
    lock.current = true
    window.setTimeout(() => {
      lock.current = false
    }, 700)
    dispatch({ type: 'START', at: new Date().toISOString(), ticket })
  }

  function approve(gate: 'merge' | 'reply') {
    dispatch({ type: 'APPROVE', gate, at: new Date().toISOString() })
  }

  return (
    <div className="ops wrap">
      <div className="ops-toolbar">
        <div>
          <p className="kicker">Brewly · Vienna · EU</p>
          <h1>A company run by AI agents: one founder, 5 agents, 2 human gates</h1>
          <p className="lede">Press Run the demo. Five agents diagnose a brew that is an hour late. You approve the release, then the reply. The store shows firmware 1.2.1 and the case is Resolved. Nothing is emailed. The orchestrator is the code around those buttons.</p>
          <ol className="judge-steps">
            <li>Run the demo</li>
            <li>Approve the release</li>
            <li>Approve the reply</li>
          </ol>
          <button type="button" className="btn-approve attention run-demo" data-testid="run-demo" onClick={() => openMail(PRESET_EMAIL)}>
            Run the demo
          </button>
          <p className="legal-inline">
            <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'impressum' })}>
              Impressum
            </button>
            <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'privacy' })}>
              Privacy policy
            </button>
            <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'withdrawal' })}>
              Withdrawal right
            </button>
          </p>
        </div>
        <div className="ops-actions">
          <button type="button" className="simulate" data-testid="simulate-email" onClick={() => openMail(PRESET_EMAIL)}>
            <span>{running ? 'Queue another sample email' : 'Simulate incoming customer email'}</span>
            <small>Preset bug: brew schedule fires an hour late after a daylight-saving change.</small>
          </button>
          <div className="scenario-row" aria-label="Sample customer emails">
            <button type="button" data-testid="scenario-dst" onClick={() => openMail(PRESET_EMAIL)}>
              Brew an hour late
            </button>
            <button type="button" data-testid="scenario-price" onClick={() => openMail(PRICE_EMAIL)}>
              Charged €194 at checkout but page says €149
            </button>
            <button type="button" data-testid="scenario-withdrawal" onClick={() => openMail(WITHDRAWAL_EMAIL)}>
              Your footer says 7-day withdrawal, isn&apos;t it 14?
            </button>
          </div>
          <div className="speed" role="group" aria-label="Demo speed">
            <button
              type="button"
              aria-pressed={state.speed === 'walk'}
              onClick={() => dispatch({ type: 'SET_SPEED', speed: 'walk' })}
            >
              Walkthrough
            </button>
            <button
              type="button"
              aria-pressed={state.speed === 'fast'}
              data-testid="speed-fast"
              onClick={() => dispatch({ type: 'SET_SPEED', speed: 'fast' })}
            >
              Fast
            </button>
          </div>
          <label className="founder-key">
            Founder key
            <input type="password" autoComplete="off" value={founderKey} onChange={(event) => setFounderKey(event.target.value)} />
            <button
              type="button"
              onClick={() => {
                const next = founderKey.trim()
                if (next) window.localStorage.setItem('brewlyKey', next)
                else window.localStorage.removeItem('brewlyKey')
                window.dispatchEvent(new Event('brewly-key'))
              }}
            >
              Save
            </button>
          </label>
          <button
            type="button"
            className="btn-ghost"
            data-testid="reset-demo"
            onClick={() => {
              const key = window.localStorage.getItem('brewlyKey')?.trim()
              if (key) {
                void fetch('/api/state', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json', 'x-brewly-secret': key },
                  body: JSON.stringify({ reset: true }),
                }).catch(() => undefined)
              }
              dispatch({ type: 'RESET' })
            }}
          >
            Reset demo
          </button>
        </div>
      </div>

      <p className="firmware-line">
        Field firmware <strong data-testid="field-firmware">{state.firmware}</strong>
      </p>
      <Inbox cases={state.planted} />

      <div className="ops-grid">
        <aside className="agents" aria-label="Agent team">
          <h2>The team</h2>
          <ul className="pipeline-row">
            {AGENTS.map((agent) => {
              const phase =
                state.remote?.ticket && !running ? remotePhase(agent.id, state.remote) : agentPhase(agent.id, state, ticket)
              return (
                <li key={agent.id} className={`agent phase-${phase}`}>
                  <span className="letter" aria-hidden="true">
                    {phase === 'done' ? '✓' : agent.letter}
                  </span>
                  <div>
                    <strong>{agent.name}</strong>
                    <em>{PHASE_LABEL[phase]}</em>
                  </div>
                </li>
              )
            })}
          </ul>
        </aside>

        <section className="feed" aria-label="Activity">
          <div className="chips">
            {state.remote?.ticket && (
              <div className="chip-row">
                <button type="button" aria-pressed={!ticket}>
                  {state.remote.ticket.id}
                  <small>{state.remote.ticket.status}</small>
                </button>
              </div>
            )}
            {state.tickets.map((item) => (
              <div key={item.id} className="chip-row">
                <button
                  type="button"
                  aria-pressed={item.id === state.selectedTicketId}
                  onClick={() => dispatch({ type: 'SELECT', id: item.id })}
                >
                  {item.id}
                  <small>{item.queued ? 'Queued' : STATUS_LABEL[item.status]}</small>
                </button>
                {item.queued && (
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => dispatch({ type: 'RUN_QUEUED', id: item.id, at: new Date().toISOString() })}
                  >
                    Run
                  </button>
                )}
              </div>
            ))}
          </div>
          {state.remote?.ticket && <DeskRun />}
          {!ticket && !state.remote?.ticket && (
            <div className="empty-case">
              <h2>No live case</h2>
              <p>The team is idle. Simulate the daylight-saving email, or file a report in the companion. The release and the reply will both stop for your approval.</p>
            </div>
          )}
          {showLive && pending && (
            <div className="feed-live">
              <span className="pulse" aria-hidden="true" />
              <p>{pending.working}</p>
            </div>
          )}
          {ticket && <FeedList ticket={ticket} />}
        </section>

        <aside className="case">
          {!ticket || !scenario ? (
            <p>The dossier fills in when a case starts. The changelog preview below is the same list as the store.</p>
          ) : (
            <>
              <p className="kicker">
                {ticket.id} · {ticket.source === 'email' ? 'Sample email' : 'Companion report'}
              </p>
              <p className="status-xl" data-testid="ticket-status" key={ticket.status}>
                {STATUS_LABEL[ticket.status]}
              </p>
              <article className="email-card">
                <p className="fine">
                  {ticket.source === 'email'
                    ? 'Invented sender · not a real inbox'
                    : 'Filed in the companion · not emailed'}
                </p>
                <p>
                  <strong>{ticket.fromName}</strong> · {ticket.fromEmail}
                </p>
                <h2>{ticket.subject}</h2>
                <p className="prose">{ticket.body}</p>
                <p className="fine">
                  {ticket.device} · sample id BREW-DEMO-{ticket.id.replace('BRL-', '')}. This id is not published on the
                  storefront.
                </p>
              </article>

              {ticket.revealed.includes('engineering') && (
                <div className="pr">
                  <header>
                    <span>brewly/firmware #{scenario.pr.number}</span>
                    <strong>{ticket.mergeApproved ? 'Merged in this demo' : 'Open'}</strong>
                  </header>
                  <p>{scenario.pr.title}</p>
                  <ul>
                    {scenario.pr.files.map((file) => (
                      <li key={file}>{file}</li>
                    ))}
                  </ul>
                  <p className="fine">Mock pull request. Nothing is pushed to a real repository.</p>
                  <button
                    type="button"
                    className="linkish"
                    onClick={() => document.getElementById(`${ticket.id}-engineering`)?.scrollIntoView({ block: 'nearest' })}
                  >
                    View the diff in the feed
                  </button>
                </div>
              )}

              {ticket.revealed.includes('legal') && (
                <p className="verdict">GDPR gatekeeper: clear. Public text has no personal data. The send still needs you.</p>
              )}

              {ticket.revealed.includes('reply') && (
                <article className="reply">
                  <header>
                    <span>{ticket.replyApproved ? 'Marked sent in this demo' : 'Draft · not sent'}</span>
                  </header>
                  <h3>{scenario.reply(ticket).subject}</h3>
                  <p className="prose">{scenario.reply(ticket).body}</p>
                </article>
              )}

              <div className="gates">
                <button
                  type="button"
                  className={waiting === 'merge' ? 'btn-approve attention' : 'btn-approve'}
                  data-testid="approve-merge"
                  disabled={waiting !== 'merge'}
                  onClick={() => approve('merge')}
                >
                  {ticket.mergeApproved ? 'Merge approved' : 'Approve merge and release'}
                </button>
                <p className="hint">
                  {ticket.mergeApproved
                    ? 'You approved this release.'
                    : waiting === 'merge'
                      ? 'The release stops here until you approve.'
                      : 'Agents are still working toward the pull request.'}
                </p>
                <button
                  type="button"
                  className={waiting === 'reply' ? 'btn-approve attention' : 'btn-approve'}
                  data-testid="approve-reply"
                  disabled={waiting !== 'reply'}
                  onClick={() => approve('reply')}
                >
                  {ticket.replyApproved ? 'Reply approved' : 'Approve customer reply'}
                </button>
                <p className="hint">
                  {ticket.replyApproved
                    ? 'Marked sent inside this demo. No email left the browser.'
                    : waiting === 'reply'
                      ? 'Nothing is transmitted. Approving resolves the ticket.'
                      : 'The reply is drafted after the changelog is published.'}
                </p>
              </div>
            </>
          )}

          <div className="mini-log" data-testid="mini-changelog">
            <header>
              <h2>Storefront changelog</h2>
              <button
                type="button"
                className="linkish"
                onClick={() => dispatch({ type: 'NAVIGATE', view: 'store', scrollTo: 'changelog' })}
              >
                Open
              </button>
            </header>
            <p className="fine">Same list as the store. It changes after you approve a release, when the docs agent publishes.</p>
            <ol>
              {state.changelog.slice(0, 4).map((entry) => (
                <li key={entry.version} className={entry.fresh ? 'fresh' : undefined}>
                  <strong>{entry.version}</strong>
                  {entry.fresh && <em className="just"> Just published</em>}
                  <span className="mini-log-text">
                    {' '}
                    <Plain text={entry.text} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {waiting === 'merge' && scenario && (
        <div className="approve-bar">
          <div>
            <strong>Release is waiting</strong>
            <p>PR #{scenario.pr.number} is not merged. The changelog is still the previous one.</p>
          </div>
          <button type="button" className="btn-approve attention" data-testid="approve-merge" onClick={() => approve('merge')}>
            Approve merge and release
          </button>
        </div>
      )}
      {waiting === 'reply' && (
        <div className="approve-bar">
          <div>
            <strong>Reply is waiting</strong>
            <p>Nothing is emailed. Approving marks it sent inside this demo and resolves the ticket.</p>
          </div>
          <button type="button" className="btn-approve attention" data-testid="approve-reply" onClick={() => approve('reply')}>
            Approve customer reply
          </button>
        </div>
      )}
    </div>
  )
}

function Inbox({ cases }: { cases: { id: string; scenario: 'price' | 'withdrawal'; fixOn: boolean; replyOn: boolean }[] }) {
  const { dispatch } = useDemo()
  return (
    <section className="inbox" aria-label="Customer cases">
      {cases.map((card) => {
        const mail = card.scenario === 'price' ? PRICE_EMAIL : WITHDRAWAL_EMAIL
        const scenario = getScenario(card.scenario)
        const resolved = card.fixOn && card.replyOn
        return (
          <article key={card.id} className={resolved ? 'case-card resolved' : 'case-card'} data-testid={`case-${card.scenario}`}>
            <header>
              <p className="kicker">{card.id}</p>
              <strong>{resolved ? 'Resolved' : 'Waiting'}</strong>
            </header>
            <h2>{mail.subject}</h2>
            <p>
              {mail.fromName} · {mail.fromEmail}
            </p>
            <p className="prose">{mail.body.split('\n').find((line) => line.trim().length > 20) ?? mail.body}</p>
            <p>
              <strong>Findings. </strong>
              {scenario.triage(mail)}
            </p>
            <p>
              <strong>Proposed fix. </strong>
              {scenario.diff}
            </p>
            <p>
              <strong>Draft reply. </strong>
              {scenario.reply(mail).body}
            </p>
            <div className="inbox-actions">
              <button
                type="button"
                className="btn-approve"
                disabled={card.fixOn}
                onClick={() => dispatch({ type: 'APPROVE_PLANTED', id: card.id, gate: 'fix' })}
              >
                {card.fixOn ? 'Fix approved' : 'Approve fix'}
              </button>
              <button
                type="button"
                className="btn-approve"
                disabled={card.replyOn}
                onClick={() => dispatch({ type: 'APPROVE_PLANTED', id: card.id, gate: 'reply' })}
              >
                {card.replyOn ? 'Reply approved' : 'Approve reply'}
              </button>
            </div>
          </article>
        )
      })}
    </section>
  )
}

function DeskRun() {
  const { state, dispatch } = useDemo()
  const ticket = state.remote?.ticket
  const gates = state.remote?.gates
  if (!ticket || !gates) return null
  const qa = runDstSuite()
  const sample = PRESET_EMAIL
  const story = getScenario('dst')
  const reply = story.reply(sample)
  const scripted: Record<string, string> = {
    support: story.triage(sample),
    engineering: story.engineering(sample),
    qa: story.testPlan.join(' '),
    gdpr: story.supply,
    docs: reply.body,
  }

  async function decide(gate: 'merge' | 'reply') {
    const key = window.localStorage.getItem('brewlyKey')?.trim()
    if (!key) return
    const res = await fetch('/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': key },
      body: JSON.stringify({ gate }),
    }).catch(() => null)
    if (!res?.ok) return
    dispatch({ type: 'APPLY_REMOTE', remote: await res.json() })
  }

  const anonymized = !ticket.body
  const keySaved = Boolean(window.localStorage.getItem('brewlyKey')?.trim())
  if (anonymized) {
    return (
      <div className="desk" data-testid="desk-run">
        <p className="kicker">
          {ticket.id} · {ticket.status}
        </p>
        <h2>{ticket.label || 'Support case'}</h2>
        {(ticket.steps ?? []).map((step) => (
          <article key={step.agent} className="feed-item">
            <h3>{step.agent}</h3>
            <p>{step.status}</p>
          </article>
        ))}
      </div>
    )
  }

  return (
    <div className="desk" data-testid="desk-run">
      <p className="kicker">
        {ticket.id} · posted run · {ticket.status}
      </p>
      <p className="fine">
        <Plain text={ticket.from || sample.fromName} />
      </p>
      <h2>
        <Plain text={ticket.subject || sample.subject} />
      </h2>
      <p className="prose">
        <Plain text={ticket.body || sample.body} />
      </p>
      {(ticket.steps ?? []).map((step) => {
        const posted = [step.summary, step.evidence, step.output].map((part) => part?.trim()).filter(Boolean).join(' · ')
        return (
          <article key={step.agent} className="feed-item">
            <h3>{step.agent}</h3>
            <p className="prose">
              <Plain text={posted || scripted[step.agent] || ''} />
            </p>
            {step.agent === 'qa' && (
              <p data-testid="qa-counts">
                {qa.passed} passed, {qa.failed} failed. Counted by running the suite in this page.
              </p>
            )}
          </article>
        )
      })}
      {(ticket.steps ?? []).some((step) => step.agent === 'docs') && (
        <article className="reply">
          <header>
            <span>{gates.reply === 'approved' ? 'Marked sent in this demo' : 'Draft · not sent'}</span>
          </header>
          <p className="prose">
            <Plain text={ticket.reply_draft || reply.body} />
          </p>
        </article>
      )}
      <button
        type="button"
        className={gates.merge === 'pending' ? 'btn-approve attention' : 'btn-approve'}
        disabled={!keySaved || gates.merge !== 'pending'}
        onClick={() => void decide('merge')}
      >
        {gates.merge === 'approved' ? 'Merge approved' : 'Approve merge and release'}
      </button>
      <button
        type="button"
        className={gates.reply === 'pending' ? 'btn-approve attention' : 'btn-approve'}
        disabled={!keySaved || gates.reply !== 'pending'}
        onClick={() => void decide('reply')}
      >
        {gates.reply === 'approved' ? 'Reply approved' : 'Approve customer reply'}
      </button>
    </div>
  )
}

function FeedList({ ticket }: { ticket: Ticket }) {
  const { state } = useDemo()
  const items = state.feed.filter((item) => item.ticketId === ticket.id)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [items.length])

  return (
    <div className="feed-list">
      {items.map((item) => (
        <FeedCard key={item.id} item={item} ticket={ticket} />
      ))}
      <div ref={endRef} />
    </div>
  )
}

function FeedCard({ item, ticket }: { item: FeedItem; ticket: Ticket }) {
  const agent = item.author === 'you' ? null : AGENTS.find((entry) => entry.id === item.author)
  const scenario = getScenario(ticket.scenario)
  return (
    <article className={`feed-item kind-${item.kind}`} id={item.stepId ? `${ticket.id}-${item.stepId}` : undefined}>
      <header>
        <span className="letter" aria-hidden="true">
          {item.author === 'you' ? 'You' : agent?.letter}
        </span>
        <div>
          <strong>{item.author === 'you' ? 'You' : agent?.name}</strong>
          <time dateTime={item.at}>{formatClock(item.at)}</time>
        </div>
      </header>
      <h3>{item.title}</h3>
      <p className="prose">{item.body}</p>
      {item.tags && (
        <ul className="tags">
          {item.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}
      {item.kind === 'engineering' && (
        <>
          <div className="pr">
            <header>
              <span>brewly/firmware #{scenario.pr.number}</span>
              <strong>{ticket.mergeApproved ? 'Merged in this demo' : 'Open'}</strong>
            </header>
            <p>{scenario.pr.title}</p>
          </div>
          <DiffBlock diff={scenario.diff} />
          <ol className="plan">
            {scenario.testPlan.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </>
      )}
      {item.kind === 'legal' && (
        <ul className="checks">
          {scenario.checks.map((check) => (
            <li key={check.label}>
              <span>Pass</span>
              <div>
                <strong>{check.label}</strong>
                <p>{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {item.kind === 'docs' && (
        <div className="doc-snippet">
          <span>{scenario.release.docTitle}</span>
          <p>{scenario.release.docBody}</p>
        </div>
      )}
      {item.kind === 'reply' && (
        <article className="reply">
          <h3>{scenario.reply(ticket).subject}</h3>
          <p className="prose">{scenario.reply(ticket).body}</p>
        </article>
      )}
    </article>
  )
}
