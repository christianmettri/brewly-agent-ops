import { createBackend } from './backend'
import {
  BASE_CHANGELOG,
  BASE_FAQS,
  CHECKOUT_PRICE,
  classify,
  getScenario,
  INITIAL_FIRMWARE,
  INITIAL_NOTICE,
  WITHDRAWAL_DAYS,
} from './content'
import type {
  AgentId,
  ChangelogEntry,
  DeviceNotice,
  FaqItem,
  Gate,
  RemoteState,
  ScenarioKind,
  ScriptInput,
  ScriptStep,
  Speed,
  Ticket,
  TicketDraft,
  TicketStatus,
  ViewId,
} from './types'

export const WALK_MS = 1500
export const FAST_MS = 650
export const STORAGE_KEY = 'brewly-demo-v1'

export type AgentPhase = 'idle' | 'directing' | 'working' | 'hold' | 'done'

export interface FeedItem {
  id: string
  ticketId: string
  at: string
  author: AgentId | 'you'
  title: string
  body: string
  kind: ScriptStep['kind'] | 'approval'
  tags?: string[]
  stepId?: string
}

export interface Pipeline {
  ticketId: string
  steps: ScriptStep[]
  index: number
  pending: boolean
  waitingFor: Gate | null
  done: boolean
}

export interface PlantedCase {
  id: string
  scenario: 'price' | 'withdrawal'
  fixOn: boolean
  replyOn: boolean
}

export interface AppState {
  view: ViewId
  speed: Speed
  planted: PlantedCase[]
  tickets: Ticket[]
  selectedTicketId: string | null
  pipeline: Pipeline | null
  feed: FeedItem[]
  changelog: ChangelogEntry[]
  faqs: FaqItem[]
  firmware: string
  deviceNotice: DeviceNotice
  changelogUnseen: boolean
  scrollTo: 'changelog' | null
  toast: string | null
  ticketSeq: number
  remote: RemoteState | null
  remotePublished: boolean
  checkoutPrice: string
  withdrawalDays: number
}

export type Action =
  | { type: 'NAVIGATE'; view: ViewId; scrollTo?: 'changelog' | null }
  | { type: 'SET_SPEED'; speed: Speed }
  | { type: 'START'; ticket: TicketDraft; at: string }
  | { type: 'COMMIT'; at: string }
  | { type: 'APPROVE'; gate: Gate; at: string }
  | { type: 'RESET' }
  | { type: 'DISMISS_TOAST' }
  | { type: 'SCROLLED' }
  | { type: 'SELECT'; id: string }
  | { type: 'RUN_QUEUED'; id: string; at: string }
  | { type: 'APPLY_REMOTE'; remote: RemoteState }
  | { type: 'APPROVE_PLANTED'; id: string; gate: 'fix' | 'reply' }

function plantedCases(): PlantedCase[] {
  return [
    { id: 'BRL-1839', scenario: 'price', fixOn: false, replyOn: false },
    { id: 'BRL-1840', scenario: 'withdrawal', fixOn: false, replyOn: false },
  ]
}

export function createInitialState(): AppState {
  return {
    view: 'store',
    speed: 'walk',
    planted: plantedCases(),
    tickets: [],
    selectedTicketId: null,
    pipeline: null,
    feed: [],
    changelog: BASE_CHANGELOG.map((entry) => ({ ...entry })),
    faqs: BASE_FAQS.map((item) => ({ ...item })),
    firmware: INITIAL_FIRMWARE,
    deviceNotice: { ...INITIAL_NOTICE },
    changelogUnseen: false,
    scrollTo: null,
    toast: null,
    ticketSeq: 1842,
    remote: null,
    remotePublished: false,
    checkoutPrice: CHECKOUT_PRICE,
    withdrawalDays: WITHDRAWAL_DAYS,
  }
}

export function isRunning(state: AppState): boolean {
  return Boolean(state.pipeline && !state.pipeline.done)
}

export function agentPhase(id: AgentId, state: AppState, ticket: Ticket | null): AgentPhase {
  if (!ticket || ticket.queued) return 'idle'
  const pipeline =
    state.pipeline && !state.pipeline.done && state.pipeline.ticketId === ticket.id
      ? state.pipeline
      : null
  const steps = pipeline?.steps ?? createBackend().build(ticket)
  const revealed = new Set(ticket.revealed)
  const pending = pipeline?.pending ? steps[pipeline.index] : undefined
  if (pending?.agent === id) return 'working'
  if (pipeline?.waitingFor) {
    const gateStep = steps.find((step) => step.gate === pipeline.waitingFor)
    if (gateStep?.agent === id) return 'hold'
  }
  if ([...revealed].some((stepId) => steps.find((step) => step.id === stepId)?.agent === id)) return 'done'
  return 'idle'
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'NAVIGATE':
      return {
        ...state,
        view: action.view,
        scrollTo: action.scrollTo ?? null,
        changelogUnseen: action.view === 'store' ? false : state.changelogUnseen,
      }
    case 'SET_SPEED':
      return { ...state, speed: action.speed }
    case 'DISMISS_TOAST':
      return { ...state, toast: null }
    case 'SCROLLED':
      return { ...state, scrollTo: null }
    case 'RESET': {
      const fresh = createInitialState()
      return {
        ...fresh,
        view: state.view === 'checkout' ? 'store' : state.view,
        speed: state.speed,
        toast: 'Demo reset. Checkout is €194 again, the withdrawal note is 7 days, and the two waiting cases are back.',
      }
    }
    case 'SELECT': {
      if (!state.tickets.some((ticket) => ticket.id === action.id)) return state
      if (isRunning(state) && action.id !== state.pipeline?.ticketId) return state
      return { ...state, selectedTicketId: action.id }
    }
    case 'START':
      return startTicket(state, action.ticket, action.at)
    case 'RUN_QUEUED':
      return runQueued(state, action.id, action.at)
    case 'APPLY_REMOTE':
      return applyRemote(state, action.remote)
    case 'COMMIT':
      return commit(state, action.at)
    case 'APPROVE':
      return approve(state, action.gate, action.at)
    case 'APPROVE_PLANTED':
      return approvePlanted(state, action.id, action.gate)
    default: {
      const unknown: never = action
      throw new Error(`Unknown action ${JSON.stringify(unknown)}`)
    }
  }
}

function safeChangelog(value: string | null): string | null {
  if (!value) return null
  const text = value.replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, 400)
  if (!text || text.includes('@') || text.includes('<') || text.includes('>')) return null
  return text
}

function revertRemoteRelease(state: AppState): AppState {
  const release = getScenario('dst').release
  return {
    ...state,
    remotePublished: false,
    changelog: state.changelog.filter((entry) => entry.version !== release.version),
    faqs: state.faqs.filter((item) => item.q !== release.faqQ),
    firmware: state.firmware === release.version ? INITIAL_FIRMWARE : state.firmware,
    deviceNotice: state.firmware === release.version ? { ...INITIAL_NOTICE } : state.deviceNotice,
  }
}

function applyRemote(state: AppState, remote: RemoteState): AppState {
  if (!remote || typeof remote.status !== 'string') return state
  const ticket = remote.ticket
  if (!ticket?.mergeApproved) {
    const base = state.remotePublished ? revertRemoteRelease(state) : state
    return { ...base, remote }
  }
  const release = getScenario('dst').release
  const text = safeChangelog(ticket.changelog ?? null) ?? release.changelog
  if (state.changelog.some((entry) => entry.version === release.version)) {
    return { ...state, remote, remotePublished: true }
  }
  const entry: ChangelogEntry = {
    version: release.version,
    date: release.date,
    text,
    fresh: true,
    docTitle: release.docTitle,
    docBody: release.docBody,
  }
  const faq: FaqItem = { q: release.faqQ, a: release.faqA, fresh: true }
  return {
    ...state,
    remote,
    remotePublished: true,
    changelog: [entry, ...state.changelog],
    faqs: state.faqs.some((item) => item.q === faq.q) ? state.faqs : [faq, ...state.faqs],
    firmware: release.version,
    deviceNotice: { tone: 'good', title: `Updated to ${release.version}`, body: text },
    changelogUnseen: true,
    toast: `Storefront changelog updated to ${release.version}.`,
  }
}

function startTicket(state: AppState, draft: TicketDraft, at: string): AppState {
  const normalized = normalizeDraft(draft)
  const scenario = normalized.scenario ?? classify(`${normalized.subject}\n${normalized.body}`)
  if (isRunning(state)) {
    const duplicate = state.tickets.some(
      (ticket) => ticket.queued && ticket.subject === normalized.subject && ticket.scenario === scenario,
    )
    if (duplicate) {
      return { ...state, view: 'ops', toast: 'That report is already queued.' }
    }
    const ticket = makeTicket(state, normalized, scenario, at, true)
    return {
      ...state,
      view: 'ops',
      tickets: [ticket, ...state.tickets],
      ticketSeq: state.ticketSeq + 1,
      toast: `${ticket.id} is queued. The current case is still running.`,
    }
  }
  const ticket = makeTicket(state, normalized, scenario, at, false)
  return {
    ...begin(state, ticket),
    tickets: [ticket, ...state.tickets],
    ticketSeq: state.ticketSeq + 1,
    toast: `${ticket.id} opened from ${ticket.source === 'email' ? 'a sample email' : 'the companion app'}.`,
  }
}

function runQueued(state: AppState, id: string, at: string): AppState {
  if (isRunning(state)) return state
  const ticket = state.tickets.find((item) => item.id === id && item.queued)
  if (!ticket) return state
  const next = { ...ticket, queued: false, createdAt: at }
  return {
    ...begin(state, next),
    tickets: state.tickets.map((item) => (item.id === id ? next : item)),
    toast: `${next.id} is running.`,
  }
}

function begin(state: AppState, ticket: Ticket): AppState {
  const steps = createBackend().build(ticket)
  return {
    ...state,
    view: 'ops',
    selectedTicketId: ticket.id,
    pipeline: {
      ticketId: ticket.id,
      steps,
      index: 0,
      pending: true,
      waitingFor: null,
      done: false,
    },
  }
}

function commit(state: AppState, at: string): AppState {
  const pipeline = state.pipeline
  if (!pipeline || !pipeline.pending || pipeline.waitingFor || pipeline.done) return state
  const step = pipeline.steps[pipeline.index]
  const ticket = state.tickets.find((item) => item.id === pipeline.ticketId)
  if (!step || !ticket) {
    return { ...state, pipeline: { ...pipeline, pending: false, done: true } }
  }

  const revealed = ticket.revealed.includes(step.id) ? ticket.revealed : [...ticket.revealed, step.id]
  let status: TicketStatus = step.ticketStatus ?? ticket.status
  let changelog = state.changelog
  let faqs = state.faqs
  let firmware = state.firmware
  let deviceNotice = state.deviceNotice
  let changelogUnseen = state.changelogUnseen
  let toast = state.toast
  let checkoutPrice = state.checkoutPrice
  let withdrawalDays = state.withdrawalDays

  if (step.effect === 'publish') {
    const scenario = getScenario(ticket.scenario)
    if (scenario.fix === 'price') checkoutPrice = '€149'
    if (scenario.fix === 'withdrawal') withdrawalDays = 14
    const entry: ChangelogEntry = {
      version: scenario.release.version,
      date: scenario.release.date,
      text: scenario.release.changelog,
      fresh: true,
      docTitle: scenario.release.docTitle,
      docBody: scenario.release.docBody,
    }
    if (!changelog.some((item) => item.version === entry.version)) {
      changelog = [entry, ...changelog]
    }
    const faq: FaqItem = {
      q: scenario.release.faqQ,
      a: scenario.release.faqA,
      fresh: true,
    }
    faqs = faqs.some((item) => item.q === faq.q) ? faqs.map((item) => (item.q === faq.q ? faq : item)) : [faq, ...faqs]
    firmware = scenario.release.version
    deviceNotice = {
      tone: 'good',
      title: `Updated to ${scenario.release.version}`,
      body: scenario.release.changelog,
    }
    changelogUnseen = true
    toast = `Storefront changelog updated to ${scenario.release.version}.`
  }

  const nextIndex = pipeline.index + 1
  const waitingFor = step.gate ?? null
  const done = !step.gate && nextIndex >= pipeline.steps.length

  return {
    ...state,
    tickets: state.tickets.map((item) => (item.id === ticket.id ? { ...item, revealed, status } : item)),
    feed: [
      ...state.feed,
      {
        id: `${ticket.id}-${step.id}`,
        ticketId: ticket.id,
        at,
        author: step.agent,
        title: step.title,
        body: step.body,
        kind: step.kind,
        tags: step.tags,
        stepId: step.id,
      },
    ],
    changelog,
    faqs,
    firmware,
    deviceNotice,
    changelogUnseen,
    toast,
    checkoutPrice,
    withdrawalDays,
    pipeline: {
      ...pipeline,
      index: nextIndex,
      pending: !step.gate && nextIndex < pipeline.steps.length,
      waitingFor,
      done,
    },
  }
}

function approvePlanted(state: AppState, id: string, gate: 'fix' | 'reply'): AppState {
  const card = state.planted.find((item) => item.id === id)
  if (!card || (card.fixOn && card.replyOn)) return state
  const next = state.planted.map((item) => {
    if (item.id !== id) return item
    return gate === 'fix' ? { ...item, fixOn: true } : { ...item, replyOn: true }
  })
  const updated = next.find((item) => item.id === id) ?? card
  let checkoutPrice = state.checkoutPrice
  let withdrawalDays = state.withdrawalDays
  if (gate === 'fix' || gate === 'reply') {
    if (card.scenario === 'price') checkoutPrice = '€149'
    if (card.scenario === 'withdrawal') withdrawalDays = 14
  }
  const done = updated.fixOn && updated.replyOn
  return {
    ...state,
    planted: next,
    checkoutPrice,
    withdrawalDays,
    toast: done ? `${card.id} resolved.` : gate === 'fix' ? `${card.id} fix approved.` : `${card.id} reply approved.`,
  }
}

function approve(state: AppState, gate: Gate, at: string): AppState {
  const pipeline = state.pipeline
  if (!pipeline || pipeline.done || pipeline.waitingFor !== gate) return state
  const ticket = state.tickets.find((item) => item.id === pipeline.ticketId)
  if (!ticket) return state

  if (gate === 'merge') {
    return {
      ...state,
      tickets: state.tickets.map((item) =>
        item.id === ticket.id ? { ...item, mergeApproved: true, status: 'releasing' } : item,
      ),
      feed: [
        ...state.feed,
        {
          id: `${ticket.id}-approve-merge`,
          ticketId: ticket.id,
          at,
          author: 'you',
          title: 'You approved the merge and release',
          body: 'The mock pull request is merged. No code was pushed to a real repository. Legal and docs run next. The storefront updates when the docs step finishes.',
          kind: 'approval',
        },
      ],
      pipeline: {
        ...pipeline,
        waitingFor: null,
        pending: pipeline.index < pipeline.steps.length,
        done: pipeline.index >= pipeline.steps.length,
      },
      toast: 'Release approved. The team can publish the changelog.',
    }
  }

  return {
    ...state,
    tickets: state.tickets.map((item) =>
      item.id === ticket.id ? { ...item, replyApproved: true, status: 'resolved' } : item,
    ),
    feed: [
      ...state.feed,
      {
        id: `${ticket.id}-approve-reply`,
        ticketId: ticket.id,
        at,
        author: 'you',
        title: 'You approved the customer reply',
        body: 'Marked as sent inside this demo. No email left the browser. The ticket is resolved.',
        kind: 'approval',
      },
    ],
    pipeline: { ...pipeline, waitingFor: null, pending: false, done: true },
    toast: `${ticket.id} resolved. No email was sent.`,
  }
}

function makeTicket(
  state: AppState,
  draft: TicketDraft,
  scenario: ScenarioKind,
  at: string,
  queued: boolean,
): Ticket {
  return {
    id: `BRL-${state.ticketSeq}`,
    source: draft.source,
    fromName: draft.fromName,
    fromEmail: draft.fromEmail,
    subject: draft.subject,
    body: draft.body,
    device: draft.device,
    scenario,
    status: 'open',
    queued,
    revealed: [],
    mergeApproved: false,
    replyApproved: false,
    createdAt: at,
  }
}

function normalizeDraft(draft: TicketDraft): TicketDraft {
  const fromName = cleanLine(draft.fromName, 40).replace(/[<>]/g, '') || 'Demo customer'
  const subject = cleanLine(draft.subject, 90) || 'Report from the companion app'
  const body = cleanBody(draft.body) || subject
  const device = cleanLine(draft.device, 40) || 'Kitchen'
  const fromEmail = draft.fromEmail.trim().toLowerCase().endsWith('@example.com')
    ? draft.fromEmail.trim()
    : 'customer@example.com'
  return { ...draft, fromName, subject, body, device, fromEmail }
}

function cleanLine(value: string, max: number): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanBody(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 600)
}

export function toScriptInput(ticket: Ticket): ScriptInput {
  return {
    source: ticket.source,
    fromName: ticket.fromName,
    fromEmail: ticket.fromEmail,
    subject: ticket.subject,
    body: ticket.body,
    device: ticket.device,
    scenario: ticket.scenario,
  }
}
