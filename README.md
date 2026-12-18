# Brewly

Fictional hackathon demo (18 Dec 2026). Brewly is not a company, the €149 price is not a sale, and the checkout cannot take payment.

The product in the story is a smart countertop tea dispenser: Wi-Fi, a companion app, four loose-leaf pods, brew schedules, and refill reminders. An Austrian company, in the fiction, selling across the EU.

## Three parts

1. **Store** — product page, sample reviews, FAQ, changelog, EU-style footer (Impressum, privacy, 14-day withdrawal, CE mention), and a mock pre-order.
2. **Companion** — phone-frame app with device status, schedule, pod levels, and a problem report that opens a support ticket.
3. **Agent Ops** — the company desk. Eight agents handle a case. Merging a release and marking the customer reply sent both stop for a person. After the release is approved, the docs agent publishes the changelog on the store. After the reply is approved, the ticket is resolved. Nothing is emailed.

Press **Reset demo** to run it again. **Walkthrough** and **Fast** change the pace. State stays in this browser until reset or the tab closes.

## Run

```bash
npm install
npm test
npm run dev
```

## Agents

The loop is scripted so the demo works with no API key and no network. `src/backend.ts` is the plug-in point: a later `AgentBackend` can return the same step list (`merge` gate, `publish` effect, `reply` gate). Do not put a key in the repo. Read it from the environment at runtime if you add a model.

Sample people, inboxes, and the device id are invented. Public changelog text does not copy what a visitor types.
