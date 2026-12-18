import { describe, expect, it } from 'vitest'
import {
  auditCorpus,
  CHECKOUT_PRICE,
  classify,
  maskContactEmail,
  routeComplaint,
  getScenario,
  PRESET_EMAIL,
  PRICE_EMAIL,
  SCENARIO_KINDS,
  WITHDRAWAL_DAYS,
  WITHDRAWAL_EMAIL,
} from './content'
import { createInitialState, reducer, type AppState } from './model'
import type { TicketDraft } from './types'

const AT = '2026-12-18T08:00:00.000Z'
const BANNED =
  /pill|supplement|medicin|medication|health|wellness|vitamin|pharma|dosage|\bdose\b|prescription|\bdrug\b|\bpatient\b/i

function start(draft: TicketDraft, state = createInitialState()): AppState {
  return reducer(state, { type: 'START', ticket: draft, at: AT })
}

function drive(state: AppState): AppState {
  let next = state
  let guard = 0
  while (next.pipeline?.pending && !next.pipeline.waitingFor && !next.pipeline.done && guard < 20) {
    next = reducer(next, { type: 'COMMIT', at: AT })
    guard += 1
  }
  return next
}

function finish(draft: TicketDraft): AppState {
  let state = drive(start(draft))
  state = reducer(state, { type: 'APPROVE', gate: 'merge', at: AT })
  state = drive(state)
  state = reducer(state, { type: 'APPROVE', gate: 'reply', at: AT })
  return state
}

describe('routeComplaint', () => {
  it('sends checkout wording to the price case and everything else to daylight-saving', () => {
    expect(routeComplaint('The checkout says €194 but the product page says €149')).toBe('price')
    expect(routeComplaint('This is expensive')).toBe('price')
    expect(routeComplaint('Is the withdrawal 7 days or 14? I want to return it')).toBe('withdrawal')
    expect(routeComplaint('My brew is an hour late since the clocks changed')).toBe('dst')
    expect(routeComplaint('the schedule moved')).toBe('dst')
    expect(maskContactEmail('Mara.Leitner@Gmail.com')).toBe('m***@example.com')
  })
})

describe('classify', () => {
  it('maps the preset daylight-saving email to the clock fault', () => {
    expect(classify(PRESET_EMAIL.body)).toBe('dst')
    expect(classify('wifi keeps dropping after the router restarts')).toBe('wifi')
    expect(classify('pod reads empty but leaf was left')).toBe('pod')
    expect(classify('oolong is too cold')).toBe('temp')
    expect(classify('the app feels odd today')).toBe('generic')
  })
})

describe('script contract', () => {
  it('keeps both human gates and publishes only between them', () => {
    for (const kind of SCENARIO_KINDS) {
      const steps = getScenario(kind)
      expect(steps.kind).toBe(kind)
    }
    const state = start(PRESET_EMAIL)
    const ids = state.pipeline?.steps.map((step) => step.id) ?? []
    expect(ids).toEqual(['triage', 'engineering', 'qa', 'gate-merge', 'gdpr', 'docs'])
    const mergeAt = ids.indexOf('gate-merge')
    const docsAt = ids.indexOf('docs')
    expect(mergeAt).toBeGreaterThan(ids.indexOf('engineering'))
    expect(docsAt).toBeGreaterThan(mergeAt)
    expect(state.pipeline?.steps[mergeAt]?.gate).toBe('merge')
    expect(state.pipeline?.steps[docsAt]?.effect).toBe('publish')
    expect(state.pipeline?.steps[docsAt]?.gate).toBe('reply')
  })

  it('keeps public copy free of personal mail and out-of-scope topics', () => {
    expect(auditCorpus()).not.toMatch(BANNED)
    for (const kind of SCENARIO_KINDS) {
      const scenario = getScenario(kind)
      const reply = scenario.reply({ ...PRESET_EMAIL, scenario: kind })
      const published = JSON.stringify(scenario.release) + reply.subject + reply.body
      expect(published).not.toContain('@')
      expect(published).not.toContain('lena.hofer')
      expect(published).not.toMatch(BANNED)
    }
  })
})

describe('approval loop', () => {
  it('updates the changelog only after release approval, then resolves on the reply', () => {
    let state = drive(start(PRESET_EMAIL))
    expect(state.pipeline?.waitingFor).toBe('merge')
    expect(state.tickets[0]?.status).toBe('awaiting_release')
    expect(state.changelog.map((entry) => entry.version)).toEqual(['1.2.0', '1.1.0', '1.0.0'])

    state = reducer(state, { type: 'APPROVE', gate: 'merge', at: AT })
    expect(state.tickets[0]?.status).toBe('releasing')
    expect(state.changelog.some((entry) => entry.version === '1.2.1')).toBe(false)

    state = drive(state)
    expect(state.pipeline?.waitingFor).toBe('reply')
    expect(state.tickets[0]?.status).toBe('reply_drafted')
    expect(state.changelog[0]).toMatchObject({
      version: '1.2.1',
      fresh: true,
      text: expect.stringContaining('daylight-saving'),
    })
    expect(state.faqs[0]?.q).toMatch(/shift by an hour/)
    expect(state.firmware).toBe('1.2.1')
    expect(state.deviceNotice.tone).toBe('good')
    expect(JSON.stringify(state.changelog) + JSON.stringify(state.faqs)).not.toContain('Lena')
    expect(JSON.stringify(state.changelog)).not.toContain('BREW-DEMO')

    state = reducer(state, { type: 'APPROVE', gate: 'reply', at: AT })
    expect(state.tickets[0]?.status).toBe('resolved')
    expect(state.pipeline?.done).toBe(true)
    expect(state.feed.map((item) => item.author)).toEqual([
      'support',
      'engineering',
      'qa',
      'engineering',
      'you',
      'gdpr',
      'docs',
      'you',
    ])
    expect(state.feed.map((item) => item.body).join('\n')).not.toContain('@')
  })

  it('corrects the checkout price and the withdrawal note only after release approval, and reset restores both bugs', () => {
    let price = drive(start(PRICE_EMAIL))
    expect(price.pipeline?.waitingFor).toBe('merge')
    expect(price.checkoutPrice).toBe(CHECKOUT_PRICE)
    price = reducer(price, { type: 'APPROVE', gate: 'merge', at: AT })
    price = drive(price)
    expect(price.checkoutPrice).toBe('€149')
    expect(price.changelog[0]?.text).toMatch(/€149/)
    expect(price.withdrawalDays).toBe(WITHDRAWAL_DAYS)

    let days = drive(start(WITHDRAWAL_EMAIL))
    expect(days.pipeline?.steps[0]?.agent).toBe('gdpr')
    expect(days.pipeline?.steps.map((step) => step.gate).filter(Boolean)).toEqual(['merge', 'reply'])
    expect(days.withdrawalDays).toBe(7)
    days = reducer(days, { type: 'APPROVE', gate: 'merge', at: AT })
    days = drive(days)
    expect(days.withdrawalDays).toBe(14)
    expect(days.checkoutPrice).toBe('€194')

    const reset = reducer(days, { type: 'RESET' })
    expect(reset.checkoutPrice).toBe('€194')
    expect(reset.withdrawalDays).toBe(7)
    expect(reset.tickets).toEqual([])
  })

  it('ignores an early approval and a second reply click', () => {
    const opened = start(PRESET_EMAIL)
    const ignored = reducer(opened, { type: 'APPROVE', gate: 'merge', at: AT })
    expect(ignored.tickets[0]?.mergeApproved).toBe(false)
    const done = finish(PRESET_EMAIL)
    const again = reducer(done, { type: 'APPROVE', gate: 'reply', at: AT })
    expect(again.tickets[0]?.status).toBe('resolved')
    expect(again.feed.filter((item) => item.kind === 'approval')).toHaveLength(2)
  })

  it('publishes a different note for a Wi-Fi report', () => {
    const done = finish({
      source: 'companion',
      fromName: 'Demo customer',
      fromEmail: 'person@gmail.com',
      subject: 'wifi keeps dropping',
      body: 'The brewer goes offline when the router restarts.',
      device: 'Studio',
    })
    expect(done.tickets[0]?.fromEmail).toBe('customer@example.com')
    expect(done.tickets[0]?.scenario).toBe('wifi')
    expect(done.changelog[0]?.version).toBe('1.2.2')
  })

  it('does not copy a typed address into the changelog', () => {
    const done = finish({
      source: 'companion',
      fromName: '<img onerror=alert(1)>',
      fromEmail: 'real.person@gmail.com',
      subject: 'pod reads empty',
      body: 'The pod still has leaf but shows empty. Contact me at real.person@gmail.com',
      device: 'Kitchen',
    })
    const ticket = done.tickets[0]
    expect(ticket?.fromName).not.toContain('<')
    expect(ticket?.fromEmail).toBe('customer@example.com')
    expect(ticket?.scenario).toBe('pod')
    const published = JSON.stringify(done.changelog) + JSON.stringify(done.faqs) + done.deviceNotice.body
    expect(published).not.toContain('gmail.com')
    expect(published).not.toContain('<')
    expect(done.changelog[0]?.version).toBe('1.2.3')
  })

  it('queues a second case until the first is finished, then resets', () => {
    let state = start(PRESET_EMAIL)
    const first = state.tickets[0]?.id
    state = start(
      {
        source: 'companion',
        fromName: 'Demo customer',
        fromEmail: 'customer@example.com',
        subject: 'wifi keeps dropping',
        body: 'The link drops every morning.',
        device: 'Office',
      },
      state,
    )
    expect(state.tickets).toHaveLength(2)
    expect(state.tickets[0]?.queued).toBe(true)
    expect(state.selectedTicketId).toBe(first)
    state = reducer(state, { type: 'SELECT', id: state.tickets[0]!.id })
    expect(state.selectedTicketId).toBe(first)

    state = reducer(state, { type: 'SET_SPEED', speed: 'fast' })
    state = reducer(state, { type: 'RESET' })
    expect(state.speed).toBe('fast')
    expect(state.view).toBe('ops')
    expect(state.tickets).toHaveLength(0)
    expect(state.firmware).toBe('1.2.0')
    expect(state.changelog.map((entry) => entry.version)).toEqual(['1.2.0', '1.1.0', '1.0.0'])
    expect(state.planted.every((card) => !card.fixOn && !card.replyOn)).toBe(true)
  })

  it('applies a planted checkout fix and restores it on reset', () => {
    let state = createInitialState()
    const price = state.planted.find((card) => card.scenario === 'price')
    expect(price).toBeTruthy()
    expect(state.checkoutPrice).toBe('€194')
    state = reducer(state, { type: 'APPROVE_PLANTED', id: price!.id, gate: 'fix' })
    expect(state.checkoutPrice).toBe('€149')
    state = reducer(state, { type: 'APPROVE_PLANTED', id: price!.id, gate: 'reply' })
    expect(state.planted.find((card) => card.id === price!.id)?.fixOn).toBe(true)
    expect(state.planted.find((card) => card.id === price!.id)?.replyOn).toBe(true)
    state = reducer(state, { type: 'RESET' })
    expect(state.checkoutPrice).toBe('€194')
    expect(state.planted.find((card) => card.scenario === 'price')?.fixOn).toBe(false)
  })

  it('follows the shared desk onto the storefront and clears it when the desk is reset', () => {
    const pending = {
      status: 'awaiting release approval',
      gates: { merge: 'pending' as const, reply: 'locked' as const },
      ticket: {
        id: 'BRL-2001',
        from: 'l***@example.com',
        subject: 'Brew is an hour late',
        body: '07:30 poured at 08:30',
        steps: [
          { agent: 'engineering' as const, status: 'done', summary: 'fix', evidence: 'shift', output: 'once' },
          { agent: 'docs' as const, status: 'done', summary: '1.2.1', evidence: 'note', output: 'draft' },
        ],
        pr_url: null,
        reply_draft: null,
        changelog: null,
        mergeApproved: false,
        replyApproved: false,
        status: 'awaiting release approval',
      },
    }
    let state = reducer(createInitialState(), { type: 'APPLY_REMOTE', remote: pending })
    expect(state.changelog.some((entry) => entry.version === '1.2.1')).toBe(false)
    state = reducer(state, {
      type: 'APPLY_REMOTE',
      remote: {
        ...pending,
        status: 'release approved',
        gates: { merge: 'approved', reply: 'locked' },
        ticket: { ...pending.ticket, mergeApproved: true, status: 'release approved' },
      },
    })
    expect(state.changelog[0]?.version).toBe('1.2.1')
    state = reducer(state, {
      type: 'APPLY_REMOTE',
      remote: { ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' },
    })
    expect(state.changelog.some((entry) => entry.version === '1.2.1')).toBe(false)
    expect(state.firmware).toBe('1.2.0')
  })
})
