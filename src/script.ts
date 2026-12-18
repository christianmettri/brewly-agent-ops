import { getScenario, greetingName } from './content'
import { runDstSuite } from './firmware/schedule'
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
  const release = scenario.release
  if (ticket.scenario === 'withdrawal') return withdrawalScript(ticket, scenario, who, release)

  const qa = runDstSuite()
  const qaLines = qa.rows
    .map((row) => `${row.ok ? 'PASS' : 'FAIL'} ${row.name} (got ${row.actual})`)
    .join('\n')
  const dst = ticket.scenario === 'dst'

  return [
    {
      id: 'triage',
      agent: 'support',
      working: 'Support & Triage is classifying the report',
      title: 'Classified',
      kind: 'triage',
      ticketStatus: 'triaged',
      tags: scenario.tags,
      body: scenario.triage(ticket),
    },
    {
      id: 'engineering',
      agent: 'engineering',
      working: 'Engineering is proposing a fix',
      title: 'Fix proposed',
      kind: 'engineering',
      ticketStatus: 'fix_proposed',
      body: scenario.engineering(ticket),
    },
    {
      id: 'qa',
      agent: 'qa',
      working: dst ? 'QA is running the daylight-saving suite' : 'QA is checking the fix',
      title: dst ? 'DST suite ran' : 'Checks ran',
      kind: 'note',
      body: dst ? `${qa.passed} passed, ${qa.failed} failed.\n${qaLines}` : scenario.testPlan.join('\n'),
    },
    {
      id: 'gate-merge',
      agent: 'engineering',
      working: 'Waiting for release approval',
      title: 'Merge and release need you',
      kind: 'gate',
      gate: 'merge',
      ticketStatus: 'awaiting_release',
      body: `Pull request #${scenario.pr.number} stays open: ${scenario.pr.title}. The changelog stays on the previous version until you approve and Docs publishes.`,
    },
    {
      id: 'gdpr',
      agent: 'gdpr',
      working: 'GDPR & Compliance is checking the change and the reply',
      title: 'GDPR check',
      kind: 'legal',
      body: `Checked the changelog and the reply for ${who}. The public text has no personal data. The reply stays in this demo until you approve it. Nothing is emailed. Retention is until Reset.`,
    },
    {
      id: 'docs',
      agent: 'docs',
      working: 'Docs & Release is writing the changelog and the reply',
      title: 'Changelog 1.2.1 and reply draft',
      kind: 'docs',
      effect: 'publish',
      gate: 'reply',
      ticketStatus: 'reply_drafted',
      body: `Publishing ${release.version}. ${release.changelog} The reply draft is below. Approving marks it sent inside this demo and does not transmit it.`,
    },
  ]
}

function withdrawalScript(
  ticket: ScriptInput,
  scenario: ReturnType<typeof getScenario>,
  who: string,
  release: ReturnType<typeof getScenario>['release'],
): ScriptStep[] {
  return [
    {
      id: 'triage',
      agent: 'gdpr',
      working: 'GDPR & Compliance is leading the withdrawal note',
      title: 'Withdrawal note classified',
      kind: 'legal',
      ticketStatus: 'triaged',
      tags: scenario.tags,
      body: scenario.triage(ticket),
    },
    {
      id: 'engineering',
      agent: 'engineering',
      working: 'Engineering is proposing the copy change',
      title: 'Fix proposed',
      kind: 'engineering',
      ticketStatus: 'fix_proposed',
      body: scenario.engineering(ticket),
    },
    {
      id: 'qa',
      agent: 'qa',
      working: 'QA is checking the footer and the companion',
      title: 'Copy check',
      kind: 'note',
      body: scenario.testPlan.join('\n'),
    },
    {
      id: 'gate-merge',
      agent: 'gdpr',
      working: 'Waiting for release approval',
      title: 'Merge and release need you',
      kind: 'gate',
      gate: 'merge',
      ticketStatus: 'awaiting_release',
      body: `Pull request #${scenario.pr.number} stays open: ${scenario.pr.title}. The footer and the companion stay on 7 days until you approve and Docs publishes.`,
    },
    {
      id: 'docs',
      agent: 'docs',
      working: 'Docs & Release is writing the note and the reply',
      title: `Changelog ${release.version} and reply draft`,
      kind: 'docs',
      effect: 'publish',
      gate: 'reply',
      ticketStatus: 'reply_drafted',
      body: `Publishing ${release.version}. ${release.changelog} The reply for ${who} is below. Approving marks it sent inside this demo and does not transmit it.`,
    },
  ]
}
