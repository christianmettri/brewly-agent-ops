import { useEffect, useRef, useState } from 'react'
import { DiffBlock, Plain } from '../components'
import { AGENTS, getScenario, maskContactEmail, PRESET_EMAIL, PRICE_EMAIL, STATUS_LABEL, WITHDRAWAL_EMAIL } from '../content'
import { runDstSuite } from '../firmware/schedule'
import { agentPhase, isRunning, WALK_MS, type AgentPhase } from '../model'
import { useDemo } from '../store'
import type { AgentId, RemoteState, ScenarioKind, Ticket, TicketDraft } from '../types'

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
  const running = isRunning(state)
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

  return (
    <div className="ops wrap">
      <div className="ops-toolbar">
        <div>
          <p className="kicker">Brewly · Vienna · EU</p>
          <h1>A company run by AI agents: one founder, 5 agents, 2 approval gates</h1>
          <p className="lede">The founder works alone and approves twice: the release, then the reply. Five agents prepare both. The store shows firmware 1.2.1 and the case is Resolved only after those two approvals. Nothing is emailed.</p>
          <ol className="judge-steps">
            <li>Run the demo</li>
            <li>Approve the release</li>
            <li>Approve the reply</li>
          </ol>
          <div className="ops-controls">
            <button
              type="button"
              className="btn-approve run-demo"
              data-testid="run-demo"
              disabled={running}
              onClick={() => openMail(PRESET_EMAIL)}
            >
              Run the demo
            </button>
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
            <details className="founder-fold">
              <summary>Founder</summary>
              <div className="founder-panel">
                <label className="founder-key">
                  Founder key
                  <input type="password" autoComplete="off" value={founderKey} onChange={(event) => setFounderKey(event.target.value)} />
                </label>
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
              </div>
            </details>
          </div>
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
      </div>

      <p className="firmware-line">
        Field firmware <strong data-testid="field-firmware">{state.firmware}</strong>
      </p>

      <div className="ops-stage">
        <div className="case-column">
          {state.tickets.map((item) => (
            <LiveCase key={item.id} ticket={item} />
          ))}
          <Inbox cases={state.planted} />
        </div>
        <aside className="ops-side">
          <section className="agents" aria-label="Agent team">
            <h2>The team</h2>
            <ul className="team-list">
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
          </section>
          <MiniLog />
        </aside>
      </div>
    </div>
  )
}

function MiniLog() {
  const { state, dispatch } = useDemo()
  return (
    <div className="mini-log" data-testid="mini-changelog">
      <header>
        <h2>Storefront changelog</h2>
        <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'store', scrollTo: 'changelog' })}>
          Open
        </button>
      </header>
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
  )
}

const AGENT_LINE: Record<AgentId, string> = {
  support: 'Classifies the report.',
  engineering: 'Finds the cause and writes the fix.',
  qa: 'Runs the checks.',
  gdpr: 'Checks the public text.',
  docs: 'Writes the changelog and the reply.',
}

function whyText(kind: ScenarioKind): string {
  if (kind === 'dst') {
    return 'The brew clock adds the daylight-saving shift on top of a timezone offset that already includes it. A 07:30 alarm therefore pours at 08:30.'
  }
  if (kind === 'price') return 'Checkout reads its own price constant, €194. The product page says €149.'
  if (kind === 'withdrawal') return 'The footer and the companion read a withdrawal constant of 7 days. A real EU distance sale of goods is 14 days.'
  if (kind === 'wifi') return 'The brewer drops the network when the router restarts and does not rejoin on its own.'
  if (kind === 'pod') return 'The level sensor can report an empty pod while leaf is still in it.'
  if (kind === 'temp') return 'The oolong profile stops at 78 °C while the companion shows 85 °C.'
  return 'The companion can keep a cached next-brew time after the device has a new one.'
}

function qaLine(kind: ScenarioKind): string {
  if (kind === 'dst') {
    const qa = runDstSuite()
    return `${qa.passed} passed, ${qa.failed} failed. The suite expects 07:30 and currently gets 08:30.`
  }
  const plan = getScenario(kind).testPlan[0]
  return plan ?? 'The checks for this change are listed with the fix.'
}

function shortBody(body: string): string {
  const text = body.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 2).join(' ')
  return text.length > 180 ? `${text.slice(0, 177)}…` : text
}

function LiveCase({ ticket }: { ticket: Ticket }) {
  const { state, dispatch } = useDemo()
  const scenario = getScenario(ticket.scenario)
  const pipeline = state.pipeline?.ticketId === ticket.id ? state.pipeline : null
  const waiting = pipeline && !pipeline.done ? pipeline.waitingFor : null
  const revealed = new Set(ticket.revealed)
  const fixReady = waiting === 'merge' || ticket.mergeApproved || revealed.has('gate-merge')
  const whyReady = fixReady || revealed.has('qa') || revealed.has('engineering')
  const replyReady = ticket.mergeApproved && (waiting === 'reply' || ticket.replyApproved || revealed.has('docs'))
  const working = Boolean(pipeline?.pending && !pipeline.waitingFor && !pipeline.done)
  const badge = ticket.replyApproved ? 'Resolved ✓' : working ? 'Working' : 'Waiting'

  function approve(gate: 'merge' | 'reply') {
    dispatch({ type: 'APPROVE', gate, at: new Date().toISOString() })
  }

  return (
    <FlowCard
      stepTitle={ticket.subject}
      body={shortBody(ticket.body)}
      sender={`${ticket.fromName} · ${maskContactEmail(ticket.fromEmail)}`}
      badge={badge}
      statusLabel={STATUS_LABEL[ticket.status]}
      statusTestId="ticket-status"
      agents={AGENTS.map((agent) => ({
        id: agent.id,
        name: agent.name,
        line: AGENT_LINE[agent.id],
        phase: agentPhase(agent.id, state, ticket),
      }))}
      showWhy={whyReady}
      why={whyText(ticket.scenario)}
      showFix={fixReady}
      diff={scenario.diff}
      qa={qaLine(ticket.scenario)}
      fixLabel={ticket.mergeApproved ? 'Fix approved' : 'Approve fix'}
      fixDisabled={waiting !== 'merge'}
      onFix={() => approve('merge')}
      fixTestId="approve-merge"
      showReply={replyReady}
      reply={scenario.reply(ticket).body}
      replyLabel={ticket.replyApproved ? 'Reply approved' : 'Approve reply'}
      replyDisabled={waiting !== 'reply'}
      onReply={() => approve('reply')}
      replyTestId="approve-reply"
      resolved={ticket.replyApproved}
    />
  )
}

function Inbox({ cases }: { cases: { id: string; scenario: 'price' | 'withdrawal'; fixOn: boolean; replyOn: boolean }[] }) {
  return (
    <>
      {cases.map((card) => (
        <PlantedCase key={card.id} card={card} />
      ))}
    </>
  )
}

function PlantedCase({ card }: { card: { id: string; scenario: 'price' | 'withdrawal'; fixOn: boolean; replyOn: boolean } }) {
  const { state, dispatch } = useDemo()
  const mail = card.scenario === 'price' ? PRICE_EMAIL : WITHDRAWAL_EMAIL
  const scenario = getScenario(card.scenario)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (card.fixOn || card.replyOn) return
    setCount(state.speed === 'fast' ? 5 : 0)
  }, [card.fixOn, card.replyOn, state.speed])

  useEffect(() => {
    if (state.speed === 'fast' || card.fixOn || count >= 5) return
    const timer = window.setTimeout(() => setCount((value) => Math.min(5, value + 1)), WALK_MS)
    return () => window.clearTimeout(timer)
  }, [count, state.speed, card.fixOn])

  const resolved = card.fixOn && card.replyOn
  const agentsDone = count >= 5 || card.fixOn
  return (
    <FlowCard
      testId={`case-${card.scenario}`}
      stepTitle={mail.subject}
      body={shortBody(mail.body)}
      sender={`${mail.fromName} · ${maskContactEmail(mail.fromEmail)}`}
      badge={resolved ? 'Resolved ✓' : agentsDone ? 'Waiting' : 'Working'}
      agents={AGENTS.map((agent, index) => ({
        id: agent.id,
        name: agent.name,
        line: AGENT_LINE[agent.id],
        phase: index < count || card.fixOn ? 'done' : index === count && !card.fixOn ? 'working' : 'idle',
      }))}
      showWhy={agentsDone}
      why={whyText(card.scenario)}
      showFix={agentsDone}
      diff={scenario.diff}
      qa={qaLine(card.scenario)}
      fixLabel={card.fixOn ? 'Fix approved' : 'Approve fix'}
      fixDisabled={card.fixOn}
      onFix={() => dispatch({ type: 'APPROVE_PLANTED', id: card.id, gate: 'fix' })}
      showReply={card.fixOn}
      reply={scenario.reply(mail).body}
      replyLabel={card.replyOn ? 'Reply approved' : 'Approve reply'}
      replyDisabled={card.replyOn}
      onReply={() => dispatch({ type: 'APPROVE_PLANTED', id: card.id, gate: 'reply' })}
      resolved={resolved}
    />
  )
}

function FlowCard({
  testId,
  stepTitle,
  body,
  sender,
  badge,
  statusLabel,
  statusTestId,
  agents,
  showWhy,
  why,
  showFix,
  diff,
  qa,
  fixLabel,
  fixDisabled,
  onFix,
  fixTestId,
  showReply,
  reply,
  replyLabel,
  replyDisabled,
  onReply,
  replyTestId,
  resolved,
}: {
  testId?: string
  stepTitle: string
  body: string
  sender: string
  badge: string
  statusLabel?: string
  statusTestId?: string
  agents: { id: string; name: string; line: string; phase: AgentPhase | 'idle' | 'working' | 'done' }[]
  showWhy: boolean
  why: string
  showFix: boolean
  diff: string
  qa: string
  fixLabel: string
  fixDisabled: boolean
  onFix: () => void
  fixTestId?: string
  showReply: boolean
  reply: string
  replyLabel: string
  replyDisabled: boolean
  onReply: () => void
  replyTestId?: string
  resolved: boolean
}) {
  const showAgents = true
  return (
    <article className={resolved ? 'flow-card resolved' : 'flow-card'} data-testid={testId}>
      <section className="flow-step">
        <h2><span>1</span> Issue</h2>
        <p className="flow-badge">{badge}</p>
        {statusLabel ? <p className="flow-meta" data-testid={statusTestId}>{statusLabel}</p> : null}
        <h3>{stepTitle}</h3>
        <p>{body}</p>
        <p className="flow-meta">{sender}</p>
      </section>
      {showAgents && (
        <section className="flow-step">
          <h2><span>2</span> Agents working</h2>
          <ul className="agent-checks">
            {agents.map((agent) => (
              <li key={agent.id} className={`check-${agent.phase}`}>
                <i aria-hidden="true">{agent.phase === 'done' ? '✓' : agent.phase === 'working' || agent.phase === 'hold' ? '' : '·'}</i>
                <div>
                  <strong>{agent.name}</strong>
                  <em>{agent.line}</em>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {showWhy && (
        <section className="flow-step">
          <h2><span>3</span> Why it happened</h2>
          <p>{why}</p>
        </section>
      )}
      {showFix && (
        <section className="flow-step">
          <h2><span>4</span> Proposed fix</h2>
          <DiffBlock diff={diff} />
          <p className="flow-meta">{qa}</p>
          <button type="button" className="btn-approve" data-testid={fixTestId} disabled={fixDisabled} onClick={onFix}>
            {fixLabel}
          </button>
        </section>
      )}
      {showReply && (
        <section className="flow-step">
          <h2><span>5</span> Customer reply</h2>
          {resolved ? <p className="flow-resolved">Resolved ✓</p> : null}
          <p className="reply-text">{reply}</p>
          <p className="flow-meta">Not sent automatically</p>
          <button type="button" className="btn-approve" data-testid={replyTestId} disabled={replyDisabled} onClick={onReply}>
            {replyLabel}
          </button>
        </section>
      )}
    </article>
  )
}

