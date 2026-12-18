# Brewly: an AI agent team runs a one-person hardware startup

**One founder, five AI agents, two human gates: a real customer email becomes a diagnosed bug, a fix, a QA run and a drafted reply, and nothing ships or reaches a customer until the founder approves.**

Live demo: **https://brewly.apps.grok.bot** · [Companion app /companion](https://brewly.apps.grok.bot/companion) · [Stage split view /stage](https://brewly.apps.grok.bot/stage) · Agent Ops is in the top navigation.

> Brewly is a **fictional** EU smart loose-leaf tea dispenser (€149 incl. VAT, Vienna), invented for the Grok Build (Cursor) Hackathon Vienna on 18 Dec 2026. The checkout takes no payment and **no email is ever sent automatically**. Built and presented solo by Christian Mettri.

---

## 1. TL;DR for judges

A customer reports a bug from the companion phone app. A Grok Bot email routine (the agent brain) picks up the mail, runs five specialist roles and posts each step to this app's shared desk. The Agent Ops dashboard on the laptop updates live, on any screen. The pipeline stops twice for the founder: **Approve merge and release**, then **Approve customer reply**.

| Criterion | Weight | How Brewly scores | Verify in the repo |
|---|---|---|---|
| **Agent capability** | 30% | Five specialised roles hand off in sequence: Support & Triage, Engineering, QA, GDPR & Compliance, Docs & Release. Each role posts its own step to a shared desk, and the status advances from `open` to `triaged`, `awaiting release approval`, `release approved`, `reply awaiting approval` and `resolved`. Two enforced human gates sit in between. | Roles: `src/content.ts` (`AGENTS`). Step contract and status logic: `api/desk.ts` (`derive`, `snapshot`, `postAgentRun`). Gate order enforced server-side: `api/desk.ts` (`postState`). Tests: `src/server/desk.test.ts` ("approves only through the state endpoint, in order") |
| **Usefulness** | 25% | The founder goes from a customer complaint to a diagnosed cause, a fix, QA evidence, a compliance check, a changelog and a drafted reply without doing the legwork. They only decide the two things that carry risk. The same loop handles three different bug types. | Three scenarios: `src/content.ts` (`PRESET_EMAIL`, `PRICE_EMAIL`, `WITHDRAWAL_EMAIL`, `SCENARIOS`). Offline pipeline: `src/script.ts` |
| **Use of Grok Build** | 15% | Grok Build built the whole app: store, checkout, companion PWA, Agent Ops, stage view, desk API and tests. Every commit after the initial one is authored by the Grok Build cloud agent. In the live loop, Grok Build is the Engineering role: it finds the bug and opens the fix PR. | `git log --format='%an'`: the initial commit is `christianmettri`; the rest are `Cursor` |
| **Creativity** | 15% | The customer starts the agent team from their phone: the companion's **Report a problem** button opens the daylight-saving case on the agent desk. A one-person company runs as an agent team, with the founder in command. The EU compliance role is a first-class agent. | `src/views/Companion.tsx` (`ReportForm`). PWA: `public/manifest.webmanifest`, `index.html` |
| **Demo & pitch** | 15% | Three surfaces tell one story: store, phone app and ops dashboard. `/stage` shows phone and ops side by side. Two cases are already waiting (€194 checkout, 7-day withdrawal). **Simulate incoming customer email**, the three scenario buttons, and **Reset demo** work as a fallback. | `src/views/Stage.tsx`, `src/views/Ops.tsx` (inbox, scenario buttons, reset), `vercel.json` (rewrites) |

---

## 2. Architecture

```mermaid
flowchart LR
  C["Customer phone<br/>/companion · Report a problem"] -- "starts the case in the demo" --> OPS
  M["Brewly desk inbox<br/>(Grok Bot)"] -- "email trigger" --> B["Grok Bot routine<br/>agent brain · 5 roles"]
  B -- "Support & Triage" --> S["Support & Triage"]
  S --> E["Engineering"]
  E -- "fix + PR" --> GB["Grok Build cloud agent<br/>opens fix PR"]
  GB --> GH["GitHub Actions<br/>npm test (QA)"]
  E --> Q["QA"]
  GH --> Q
  Q --> G1{{"Gate 1<br/>Approve merge and release"}}
  G1 -- founder --> G["GDPR & Compliance"]
  G --> D["Docs & Release<br/>changelog 1.2.1 + reply draft"]
  D --> G2{{"Gate 2<br/>Approve customer reply"}}
  G2 -- founder --> R["Ticket Resolved<br/>(reply marked sent, never emailed)"]

  B -- "POST /api/agent-run<br/>one step per role" --> API["Desk API<br/>api/desk.ts"]
  G1 -. "POST /api/state {gate}" .-> API
  G2 -. "POST /api/state {gate}" .-> API
  API <--> DB[("Shared desk<br/>Postgres · brewly_desk")]
  OPS["Agent Ops dashboard<br/>laptop + phone"] -- "polls GET /api/state every 3 s" --> API
  API -- "merge approved → changelog 1.2.1" --> STORE["Storefront"]
```

**How the pieces connect**

1. **Intake.** `Report a problem` on `/companion` starts the daylight-saving case in Agent Ops (`src/views/Companion.tsx`). It does not send mail. A Grok Bot routine outside this repo can still post the same case to the desk API.
2. **Brain.** A Grok Bot routine on that inbox runs the five roles. This app has no model key and makes no model calls (`src/backend.ts`).
3. **Desk API.** Each role posts to `POST /api/agent-run` with `{ ticket, steps: [{ agent, status, summary, evidence, output }], pr_url?, reply_draft?, changelog? }`. `agent` must be one of `support | engineering | qa | gdpr | docs`. Steps for the same sender and subject merge into one case, and later posts replace that agent's earlier step (`api/desk.ts`). `pr_url` is accepted only if it is a GitHub pull-request URL.
4. **Shared state.** The case lives in one row of the `brewly_desk` table (`migrations/001_desk.sql`). `api/db.ts` uses Postgres when a database URL is set, a key-value/Blob fallback in production without one, and embedded PGlite locally.
5. **Live sync.** Every page polls `GET /api/state` every 3 seconds (`src/store.tsx`), so the phone and the laptop show the same case.
6. **Gates.** Gate state is derived on the server. Merge becomes `pending` once Engineering has posted. Reply becomes `pending` only after merge is approved and Docs has posted a draft (`api/desk.ts`, `snapshot`). Posted agent fields can never approve a gate (tested in `src/server/desk.test.ts`).
7. **Release.** When the shared case shows merge approved, the storefront adds changelog **1.2.1** and the companion shows firmware 1.2.1 (`src/model.ts`, `applyRemote`).

---

## 3. Agent pipeline

| # | Role | Input | Output | Gate after? |
|---|---|---|---|---|
| 1 | **Support & Triage** | Customer email or companion report | Classification (e.g. daylight-saving schedule fault, firmware 1.2.0) and a triaged case | No |
| 2 | **Engineering** | Triaged case | Root cause (`src/firmware/schedule.ts`: the DST shift is added on top of a time that already includes it), a fix diff and a pull request. In the live loop this is the Grok Build cloud agent. | No |
| 3 | **QA** | The proposed fix | Test evidence. GitHub Actions runs `npm test` on every push and PR (`.github/workflows/test.yml`). The page also counts the DST suite itself with `runDstSuite()`, so a posted "pass" cannot fake the count. | **Gate 1: Approve merge and release** |
| 4 | **GDPR & Compliance** | Approved change and draft reply | Check that public text contains no personal data, that the reply stays unsent until approval, and that EU consumer wording is correct | No |
| 5 | **Docs & Release** | Approved change | Changelog 1.2.1, FAQ entry and the customer reply draft | **Gate 2: Approve customer reply** |
| – | **Founder (human)** | Gate requests | Approves or holds. Approval of gate 2 marks the ticket **Resolved**. | – |

The orchestrator is plain code, not a sixth agent (`src/views/Ops.tsx`: "The orchestrator is the code around those buttons").

---

## 4. Why human gates matter

1. **Accountability stays with the founder.** What ships to devices and what is said to customers are the two decisions with legal and reputational weight. The agents prepare both, and the founder signs off.
2. **Gates are enforced, not decorative.** The server only unlocks merge after Engineering posts, and only unlocks reply after merge is approved and a draft exists. Out-of-order or forged approvals are rejected or ignored (`api/desk.ts`, `postState`; `src/server/desk.test.ts`).
3. **Nothing leaves the system on its own.** Approving the reply only marks it "sent in this demo". No mail transport exists in the code.
4. **Gates scale by exception.** Low-risk work (triage, diagnosis, tests, drafts) runs without asking. Only release and customer communication stop.

---

## 5. Two-minute demo walkthrough

| Time | Screen | What happens |
|---|---|---|
| 0:00 | Store | Fictional Brewly store, €149 incl. VAT. Banner: demo, nothing is charged. |
| 0:20 | Phone, `/companion` | The Kitchen unit shows "Last brew ran an hour late" (scheduled 07:30, poured 08:30, firmware 1.2.0). Press **Report a problem**. The case opens on Agent Ops. Nothing is emailed. |
| 0:45 | Agent Ops (laptop) | The Grok Bot routine wakes on the email. Support & Triage posts, and the case appears live. |
| 1:00 | Agent Ops | Engineering posts the root cause, the diff and the PR link. |
| 1:15 | Agent Ops / GitHub | QA posts the test evidence: the DST test is red before the fix (07:30 became 08:30). GDPR & Compliance checks next. |
| 1:30 | **Gate 1** | The founder presses **Approve merge and release**. The store changelog shows 1.2.1. |
| 1:40 | **Gate 2** | Docs & Release has drafted the reply. The founder presses **Approve customer reply**, and the ticket shows **Resolved**. No email is sent. |
| 1:55 | Agent Ops | **Reset demo** restores the planted bugs, puts the two waiting cases back, and clears the live case. |

**Already on the desk:** the €194 checkout case and the 7-day withdrawal case are loaded as finished agent work. **Approve fix** and **Approve reply** apply €149 and 14 days in this browser and mark the card resolved.

**Offline fallback:** the **Simulate incoming customer email** button and the three scenario buttons (*Brew an hour late*, *Charged €194 at checkout but page says €149*, *Your footer says 7-day withdrawal, isn't it 14?*) run the same pipeline locally from `src/script.ts`. **Fast** shortens the step timing.

### Planted bugs (intentional, so the agents have real work)

| Bug | Where | Correct value |
|---|---|---|
| Scheduled brew runs an hour late after the daylight-saving change | `src/firmware/schedule.ts` line 18 adds `dstShiftMinutes` | Delete `+ dstShiftMinutes` |
| Checkout shows €194, product page shows €149 | `src/content.ts` `CHECKOUT_PRICE` | `'€149'` |
| Withdrawal right says 7 days in the footer and the companion | `src/content.ts` `WITHDRAWAL_DAYS` | `14` |

---

## 6. How Grok Build was used

1. **Builder.** Grok Build (Cursor cloud agent) created and iterated the whole app: React + Vite front end, serverless desk API, Postgres storage, PGlite local fallback, Vitest suite and CI workflow. See `git log`.
2. **Engineering agent.** In the live loop, the Engineering role hands the bug to a Grok Build cloud agent, which locates the fault and opens the fix PR.
3. **Fast debugging loop.** Deployment failures were diagnosed from the live endpoints and function behaviour, then fixed by the same cloud agent: lazy driver loading, explicit ESM filenames (`.js`) for the desk module, and `pg` bundled into the functions (`vercel.json`).
4. **Published with Grok Build** as a public fictional demo at https://brewly.apps.grok.bot.

---

## 7. Run locally and test

```bash
npm install
npm run dev        # Vite on http://127.0.0.1:5173  (/, /companion, /stage)
npm test           # vitest run
npm run build      # tsc --noEmit && vite build && node scripts/migrate.mjs
npm run preview
```

- `npm test` is **expected to fail one test** while the DST bug is planted: `src/firmware/schedule.test.ts` expects 07:30 and gets 08:30. Checked on this commit: **1 failed, 22 passed (23 tests)**.
- Run everything except the planted failure: `npx vitest run --exclude src/firmware/schedule.test.ts`
- The desk API stores data in embedded PGlite locally when no `DATABASE_URL` is set (`api/db.ts`).
- CI: `.github/workflows/test.yml` runs `npm ci && npm test` on every push and pull request, so it stays red until the DST fix lands. That red run is the QA evidence.

**Desk API**

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/agent-run` | Open for the demo. Max 20 KB, 10 posts per minute per address and overall, one shared case. URLs and HTML are removed. The case expires after 30 minutes. | Agents post ticket and steps |
| `GET /api/state` | Public | Case, steps and gate states (`locked` / `pending` / `approved`) |
| `POST /api/state` | Open for the demo. Same 10 posts per minute. | `{ gate: "merge" \| "reply" }` or `{ reset: true }` |
| `GET /api/health` | Public | `{ ok: true }` |

---

## 8. Repo map

```
api/
  agent-run.ts        POST entry: agents post steps
  state.ts            GET shared state / POST gate + reset
  desk.ts             Case merge, status derivation, gate rules, rate limit, validation
  db.ts               Postgres / KV-Blob fallback / local PGlite
  driver.ts           Bundled Postgres driver
  health.ts           Health check
migrations/001_desk.sql   brewly_desk table (one shared case)
scripts/migrate.mjs       Applies migrations at build when a database is configured
src/
  App.tsx             Routes: store, checkout, companion, ops, stage, legal pages
  store.tsx           Demo state + 3 s polling of /api/state
  model.ts            Reducer: pipeline, approvals, planted cases, remote case → changelog 1.2.1
  script.ts           Deterministic offline agent pipeline with both gates
  backend.ts          Agent backend contract (scripted; no model calls)
  content.ts          Copy, agents, three scenarios, planted bug constants
  firmware/schedule.ts(+test)   Brew clock with the planted DST bug
  server/desk.test.ts Desk API tests
  model.test.ts       Gate, approval, scenario and content tests
  views/Storefront.tsx  Store + mock checkout
  views/Companion.tsx   Phone companion + Report a problem
  views/Ops.tsx         Agent Ops dashboard, waiting cases, gates, scenarios, reset
  views/Stage.tsx       Split view: companion + Agent Ops
  views/Legal.tsx       Impressum, privacy, withdrawal pages
.github/workflows/test.yml  QA in CI
public/manifest.webmanifest Companion PWA
vercel.json           Function bundling + /companion and /stage rewrites
```

---

## 9. Safety and EU compliance

1. **Fictional and labelled.** A banner on every page, the FAQ and the Impressum say Brewly is fictional (`src/App.tsx`, `src/content.ts`).
2. **No payment.** The mock checkout asks for no card, name or address (`src/content.ts`, `CHECKOUT`).
3. **No automatic email.** Replies are only marked sent inside the demo.
4. **Impressum placeholder** for the Austrian legal notice (§ 5 ECG, § 25 MedienG), clearly marked fictional (`IMPRESSUM`).
5. **Privacy page** shaped like a GDPR notice: what is stored, where, and for how long (`PRIVACY`).
6. **14-day withdrawal right** explained on its own page (`WITHDRAWAL`). The planted 7-day footer is bug 3.
7. **CE line** stating that the demo is not certified (`FOOTER.ce`).
8. **Data minimisation.** Posted text is length-capped, stored as plain text, and stripped of URLs and HTML. The case is removed after 30 minutes. The public case keeps the message and the agent notes. Every email address in that response is shown as `a***@example.com` (`api/desk.ts`, `maskEmails`). The page renders that text as text, not markup. A posted changelog is only published on the store if it contains no `@`, `<` or `>` (`src/model.ts`, `safeChangelog`). A test checks that public copy never contains personal mail or out-of-scope topics (`src/model.test.ts`).
9. **Gate order.** Approvals still have to happen in order. Agent posts cannot approve gates. For this demo, case posts and gate posts are open and limited to 10 a minute.

---

## 10. What's real vs simulated (honest)

| Part | Status |
|---|---|
| Store, checkout, companion PWA, Agent Ops, stage view | **Real** app, deployed |
| Shared desk (Postgres) and 3 s polling across devices | **Real**. `GET /api/state` responds with `x-brewly-desk: pg` |
| Customer report from the companion | **In the demo**, the button starts the case locally. It does not send mail. A routine outside the repo can still post the same case to the desk API |
| Grok Bot routine as the agent brain | **Real**, configured outside this repo. The repo only exposes the desk API it posts to |
| Agent steps on the dashboard | **Real posts** through `POST /api/agent-run`. `DeskRun` in `src/views/Ops.tsx` shows the posted `summary`, `evidence` and `output`, and uses the scripted daylight-saving text only when those fields are empty |
| QA | **Real** tests in Vitest and GitHub Actions. The DST test is red while the bug is present |
| Engineering PR by Grok Build | Designed flow. The repo currently has no pull requests, and the offline script shows a mock PR #184 |
| Offline "Simulate", scenario buttons, and the two waiting case cards | **Simulated** in the browser (`src/script.ts`, `src/model.ts`) |
| Fix applied to the store | Approving release publishes changelog 1.2.1 in the demo. Approving the planted price or withdrawal case corrects €194 → €149 or 7 → 14 days in that browser (`src/model.ts`) |
| Customer reply | Drafted and marked sent in the demo only. **Never emailed** |

---

## 11. Roadmap

1. **More roles:** marketing, supply chain and funding agents on the same desk and gates.
2. **Send after approval:** deliver the approved reply through the founder's mail, with the customer in control, plus an audit log of every gate decision.
3. **Multi-case and multi-product:** a real inbox of parallel cases with per-case cards, and several products per company.
