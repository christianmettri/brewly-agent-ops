# Brewly

Fictional hackathon demo (18 Dec 2026). Brewly is not a company, the €149 product price is not a sale, and checkout cannot take payment. No email is sent.

## What is on the page

1. **Store** — product page at €149, sample reviews, FAQ, changelog, EU-style footer, mock pre-order.
2. **Companion** — phone frame: status, schedule, pods, a report form, and a legal note. A report opens a local ticket.
3. **Agent Ops** — five cards (Support & Triage, Engineering, QA, GDPR & Compliance, Docs & Release). **Simulate incoming customer email** runs a scripted fallback offline. The two Approve buttons are human gates. The orchestrator is that code, not an agent.

Grok Bot is the agent brain. It reads support mail, runs the five roles, and posts the result. This app does not call a model.

## Desk API

`INBOUND_SECRET` gates approve and reset only. Send it as the header `x-brewly-secret` on `POST /api/state`. Desk posts are open on purpose for this fictional demo.

- `POST /api/agent-run` — no secret. Body `{ ticket: { from, subject, body }, steps: [{ agent, status, summary, evidence, output }], pr_url?, reply_draft?, changelog? }`. `agent` is `support`, `engineering`, `qa`, `gdpr`, or `docs`. The body must be 20KB or smaller. There is one demo case, and a post overwrites that case. The demo accepts 10 posts a minute in total. A posted changelog is ignored. Posted fields cannot approve a gate.
- `GET /api/state` — case status and gate decisions (`locked`, `pending`, `approved`). Anyone can read it. The stored letter, sender, and reply draft are not included.
- `POST /api/state` — header `x-brewly-secret`. Body `{ gate: "merge" | "reply" }` or `{ reset: true }`. Both screens read the shared case from `GET /api/state`.

QA counts on the desk come from `runDstSuite()` in the page. A posted “pass” does not change that count. Approving merge publishes changelog **1.2.1** on this browser’s store. Approving the reply marks it sent in the demo only.

The shared desk is stored for the published app. The scripted button does not need the secret.

## Demo bugs

These are on purpose, so a fix pull request can remove them.

1. **DST schedule** — `src/firmware/schedule.ts` line 18 adds the daylight-saving shift on top of an offset that already includes it, so 07:30 pours at 08:30. `src/firmware/schedule.test.ts` fails on this code and passes when that add is removed. CI runs `npm test`, so it is red until the fix.
2. **Checkout price** — `src/content.ts` line 14, `CHECKOUT_PRICE = '€194'`. The product page still shows €149.
3. **Withdrawal period** — `src/content.ts` line 17, `WITHDRAWAL_DAYS = 7`. The store footer and the companion legal note both read it. A real EU period is 14 days.

## Run

```bash
npm install
npm test
npm run dev
```

`npm test` is expected to fail while bug 1 is present. The other tests should pass: `npx vitest run --exclude src/firmware/schedule.test.ts`.

## Grok Build

The page is published with Grok Build (`publish-app`) as a public fictional demo. The secret stays on the host. Sample data only.
