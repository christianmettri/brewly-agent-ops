import { getScenario, greetingName } from './content'
import type { ScriptInput, ScriptStep } from './types'

/**
 * Scripted agent turns. A later model backend can return the same list:
 * triage, a diff and a mock pull request, a GDPR check, a docs publish,
 * a customer reply, and two gates (`merge`, then `reply`).
 * The demo never calls a network from here.
 */
export function buildScript(ticket: ScriptInput): ScriptStep[] {
  const scenario = getScenario(ticket.scenario)
  const who = greetingName(ticket.fromName)
  const source = ticket.source === 'email' ? 'a sample email' : 'the companion app'
  const release = scenario.release

  return [
    {
      id: 'open',
      agent: 'orchestrator',
      working: 'Orchestrator is opening the case',
      title: 'Case accepted',
      kind: 'note',
      body: `New case from ${source}: “${ticket.subject}”. Device: ${ticket.device}. I am sending it through support, firmware, the GDPR gatekeeper, docs, and back to support. Merging a release and sending the reply both stop for you. I will not publish the changelog or close the ticket on my own.`,
    },
    {
      id: 'triage',
      agent: 'support',
      working: 'Support & Triage is classifying the report',
      title: 'Classified, acknowledgement drafted',
      kind: 'triage',
      ticketStatus: 'triaged',
      tags: scenario.tags,
      body: scenario.triage(ticket),
    },
    {
      id: 'supply',
      agent: 'supply',
      working: 'Hardware & Supply Chain is checking the parts path',
      title: 'Parts path checked',
      kind: 'note',
      body: scenario.supply,
    },
    {
      id: 'engineering',
      agent: 'engineering',
      working: 'App & Firmware Engineering is reproducing the fault',
      title: 'Reproduced, pull request opened',
      kind: 'engineering',
      ticketStatus: 'fix_proposed',
      body: scenario.engineering(ticket),
    },
    {
      id: 'gate-merge',
      agent: 'orchestrator',
      working: 'Orchestrator is holding the release',
      title: 'Merge and release need you',
      kind: 'gate',
      gate: 'merge',
      ticketStatus: 'awaiting_release',
      body: `Pull request #${scenario.pr.number} is ready: ${scenario.pr.title}. Approving merges it inside this demo and lets legal and docs continue. The storefront does not change until the docs step, and that step cannot run before this approval.`,
    },
    {
      id: 'legal',
      agent: 'legal',
      working: 'EU Legal & Compliance is checking data handling',
      title: 'GDPR gate is clear',
      kind: 'legal',
      body: `I reviewed the planned changelog and the rules for the reply to ${who}. The public text has no personal data. The reply may use a first name, must not include a Wi-Fi name or logs, and stays in this browser until you approve it. Retention here is until Reset. I would block the publish if any check failed. This one is clear. Sending still needs you.`,
    },
    {
      id: 'funding',
      agent: 'funding',
      working: 'Funding is checking investor relevance',
      title: 'No investor action',
      kind: 'note',
      body: scenario.funding,
    },
    {
      id: 'docs',
      agent: 'webdocs',
      working: 'Web/Docs & Storefront is writing the public note',
      title: 'Changelog, FAQ, and docs updated',
      kind: 'docs',
      effect: 'publish',
      ticketStatus: 'released',
      body: `Publishing ${release.version} on the storefront. Changelog: ${release.changelog} The FAQ gains one question, and ${release.docTitle} is attached under the changelog. No names, inboxes, or serials are in the public text.`,
    },
    {
      id: 'marketing',
      agent: 'marketing',
      working: 'Marketing is checking the public wording',
      title: 'Public wording held to the changelog',
      kind: 'note',
      body: scenario.marketing,
    },
    {
      id: 'reply',
      agent: 'support',
      working: 'Support & Triage is drafting the reply',
      title: 'Customer reply drafted',
      kind: 'reply',
      gate: 'reply',
      ticketStatus: 'reply_drafted',
      body: 'The draft is below and in the case file. It has not been sent. Please approve it before it is marked sent. Approving does not transmit anything.',
    },
  ]
}
