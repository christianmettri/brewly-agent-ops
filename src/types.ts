export type ViewId =
  | 'store'
  | 'checkout'
  | 'companion'
  | 'ops'
  | 'stage'
  | 'impressum'
  | 'privacy'
  | 'withdrawal'
  | 'contact'

export type Speed = 'walk' | 'fast'

export type ScenarioKind = 'dst' | 'wifi' | 'pod' | 'temp' | 'generic' | 'price' | 'withdrawal'

export type AgentId = 'support' | 'engineering' | 'qa' | 'gdpr' | 'docs'

export interface RemoteStep {
  agent: AgentId
  status: string
  summary?: string
  evidence?: string
  output?: string
}

export interface RemoteTicket {
  id: string
  status: string
  label?: string
  from?: string
  subject?: string
  body?: string
  steps: RemoteStep[]
  pr_url?: string | null
  reply_draft?: string | null
  changelog?: string | null
  mergeApproved?: boolean
  replyApproved?: boolean
}

export interface RemoteState {
  ticket: RemoteTicket | null
  gates: { merge: 'pending' | 'approved' | 'locked'; reply: 'pending' | 'approved' | 'locked' }
  status: string
}

export type TicketStatus =
  | 'open'
  | 'triaged'
  | 'fix_proposed'
  | 'awaiting_release'
  | 'releasing'
  | 'released'
  | 'reply_drafted'
  | 'resolved'

export type Gate = 'merge' | 'reply'

export type StepKind = 'note' | 'triage' | 'engineering' | 'gate' | 'legal' | 'docs' | 'reply'

export interface TicketDraft {
  source: 'email' | 'companion'
  fromName: string
  fromEmail: string
  subject: string
  body: string
  device: string
  scenario?: ScenarioKind
}

export interface ScriptInput {
  source: 'email' | 'companion'
  fromName: string
  fromEmail: string
  subject: string
  body: string
  device: string
  scenario: ScenarioKind
}

export interface ScriptStep {
  id: string
  agent: AgentId
  working: string
  title: string
  body: string
  kind: StepKind
  gate?: Gate
  effect?: 'publish'
  ticketStatus?: TicketStatus
  tags?: string[]
}

export interface Ticket extends ScriptInput {
  id: string
  status: TicketStatus
  queued: boolean
  revealed: string[]
  mergeApproved: boolean
  replyApproved: boolean
  createdAt: string
}

export interface ChangelogEntry {
  version: string
  date: string
  text: string
  fresh?: boolean
  docTitle?: string
  docBody?: string
}

export interface FaqItem {
  q: string
  a: string
  fresh?: boolean
}

export interface DeviceNotice {
  tone: 'warn' | 'good'
  title: string
  body: string
}
