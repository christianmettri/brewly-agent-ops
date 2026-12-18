export type ViewId =
  | 'store'
  | 'checkout'
  | 'companion'
  | 'ops'
  | 'impressum'
  | 'privacy'
  | 'withdrawal'

export type Speed = 'walk' | 'fast'

export type ScenarioKind = 'dst' | 'wifi' | 'pod' | 'temp' | 'generic'

export type AgentId =
  | 'orchestrator'
  | 'support'
  | 'engineering'
  | 'webdocs'
  | 'legal'
  | 'supply'
  | 'marketing'
  | 'funding'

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
