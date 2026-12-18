# Brewly: an AI agent team runs a one-person hardware startup

**One founder, five AI agents, two approval gates: a real customer email becomes a diagnosed bug, a fix, a QA run and a drafted reply, and nothing ships or reaches a customer until the founder approves.**

Live demo: **https://brewly.apps.grok.bot** · [Companion app /companion](https://brewly.apps.grok.bot/companion) · [Stage split view /stage](https://brewly.apps.grok.bot/stage) · Agent Ops is in the top navigation.

![Agent Ops, with a case card in five steps](docs/agent-ops.png)

Daylight-saving fix, changelog 1.2.1: [branch `fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1) · [compare with main](https://github.com/christianmettri/brewly-agent-ops/compare/main...fix/dst-1.2.1) · [PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1). On that branch `npm test` is green: **20 passed (20)**. This demo branch keeps the bug planted, so its DST test stays red until that fix lands. The pull request is open and unmerged.

> Brewly is a **fictional** EU smart loose-leaf tea dispenser (€149 incl. VAT, Vienna), invented for the Grok Build (Cursor) Hackathon Vienna on 18 Dec 2026. The checkout takes no payment and **no email is ever sent automatically**. Built and presented solo by Christian Mettri.

## The vision: a company run by AI agents

**Our goal is a company that AI agents run end to end, while the human founder only takes the decisions that carry real risk.** Support, engineering, QA, compliance, docs and releases are all agent jobs. The founder works as a board of one: they set the direction and approve the high-stakes moments (shipping firmware to devices, speaking to customers). Brewly is the first working slice of that: a real customer email goes through an AI team to a tested fix and a drafted reply, and only two clicks from a human are needed. The same pattern scales to the rest of a hardware company.

**Roadmap, not built.** The goal is a company where AI agents handle the day-to-day across every channel, so the founder can focus on product and strategy and only decides what is risky.

**Brewly is a placeholder product.** The tea dispenser is fictional and only stands in for any connected hardware product: the agent team, gates and desk work the same for any device. Roles we can add with the same pattern:
- **Firmware agent:** builds, tests and stages OTA firmware updates, with the release gate in front of devices.
- **CAD / mechanical agent:** edits parametric CAD models (for example through Fusion's API) and exports parts for 3D-printed prototypes.
- **Hardware & supply-chain agent:** BOM costing, supplier quotes, stock and lead-time alerts, with the purchase orders behind a human gate.
- **Mobile app agents:** in production, the companion is a native iOS and Android app. The phone app in this repo is a web stand-in for testing, and the same Report flow, Engineering PRs and QA gate would cover the App Store and Play Store builds (crash reports, store reviews and release notes as inputs).
- **Marketing, funding and certification agents:** launch posts, EU/Austrian grant applications (FFG, aws), and CE/RED/RoHS/WEEE technical files.

---

## 1. TL;DR for judges

Open Agent Ops and press **Run the demo**. Five agents work a daylight-saving case. Two buttons stop for you: **Approve merge and release**, then **Approve customer reply**. The store changelog becomes 1.2.1 and the case shows **Resolved**. Two other cases are already waiting (€194 checkout, 7-day withdrawal). Nothing is emailed and nothing is charged.

A Grok Bot routine outside this repo can also post the same case to the desk. The dashboard polls that shared case.

## By the numbers

- **5** agents
- **2** approval gates
- **0** emails sent automatically
- **0** payments
- **2** founder clicks per case
- **3** planted bugs
- **20** tests (`npm test` on this branch: 1 failed | 19 passed (20); on [PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1): 20 passed (20))
- CI green on [PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1)

Evidence for the live routine and the fix: [docs/agent-run-log.md](docs/agent-run-log.md).

| Criterion | Weight | How Brewly scores | Verify in the repo |
|---|---|---|---|
| **Agent capability** | 30% | Five specialised roles hand off in sequence: Support & Triage, Engineering, QA, GDPR & Compliance, Docs & Release. Each role posts its own step to a shared desk, and the status advances from `open` to `triaged`, `awaiting release approval`, `release approved`, `reply awaiting approval` and `resolved`. Two enforced approval gates sit in between. | Roles: `src/content.ts` (`AGENTS`). Step contract and status logic: `api/desk.ts` (`derive`, `postAgentRun`). Gates enforced server-side: `api/desk.ts` (`postState`). Tests: `src/server/desk.test.ts` ("rejects a missing or wrong desk key on every write") |
| **Usefulness** | 25% | The founder goes from a customer complaint to a diagnosed cause, a fix, QA evidence, a compliance check, a changelog and a drafted reply without doing the legwork. They only decide the two things that carry risk. The same loop handles three different bug types. | Three scenarios: `src/content.ts` (`PRESET_EMAIL`, `PRICE_EMAIL`, `WITHDRAWAL_EMAIL`, `SCENARIOS`). Offline pipeline: `src/script.ts` |
| **Use of Grok Build** | 15% | Grok Build built the whole app: store, checkout, companion PWA, Agent Ops, stage view, desk API and tests. One commit is the initial commit by christianmettri. Every commit after that on this branch is by the Grok Build cloud agent. In the live loop, Grok Build is the Engineering role: it finds the bug and opens the fix. | `git log --format='%an'` |
| **Creativity** | 15% | The customer starts the agent team from their phone: **Report a problem** opens the daylight-saving case on the agent desk. A one-person company runs as an agent team, with the founder in command. The EU compliance role is a first-class agent. | `src/views/Companion.tsx` (`ReportForm`). PWA: `public/manifest.webmanifest`, `index.html` |
| **Demo & pitch** | 15% | Three surfaces tell one story: store, phone app and ops dashboard. `/stage` shows phone and ops side by side. **Run the demo**, two waiting case cards, and **Reset demo** work with no presenter. | `src/views/Stage.tsx`, `src/views/Ops.tsx` |

---

## 2. Judge self-test: verify one real bug in 3 minutes

You don't need us. Every step below runs against the public repo and the live app.

**A. Watch the agents (browser, 1 min)**
1. Open https://brewly.apps.grok.bot → **Agent Ops** → **Run the demo**.
2. The case card walks five steps: **Issue**, **Agents working**, **Why it happened**, **Proposed fix** (**Approve fix**), then **Customer reply** (**Approve reply**). Click both approvals.
3. Open the **Store**: changelog now shows **1.2.1**; the case shows **Resolved**. **Reset demo** puts it back.

Or write your own complaint at /contact and watch the agents pick it up.

**B. Reproduce the real bug in code (terminal, 2 min)**
```bash
git clone https://github.com/christianmettri/brewly-agent-ops && cd brewly-agent-ops
npm ci
npx vitest run src/firmware/schedule.test.ts   # RED: expects a 07:30 brew, gets 08:30 after the DST change
git checkout fix/dst-1.2.1
npm test                                         # GREEN: Tests  20 passed (20)
git diff main..fix/dst-1.2.1 -- src/firmware     # the actual fix, a few lines in schedule.ts
```
[PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1) from `fix/dst-1.2.1` into `main` is the Engineering agent's output. It is open and deliberately **not merged**, because merging is a human gate. GitHub Actions on that pull request completed successfully.

**C. Check the human gate is real, not just a button (terminal, 30 s)**
```bash
curl -s https://brewly.apps.grok.bot/api/state            # public view only. With no open case: status "idle", both gates locked, ticket null. A live case adds id, status, agent names, and a short label. No message, sender, or reply.
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://brewly.apps.grok.bot/api/agent-run \
  -H "content-type: application/json" -d '{}'              # 401: agents and gates can't be driven without the founder key
```

**D. Two more planted bugs for the agents to find**
- Checkout total says **€194**, product page says **€149** (`src/content.ts`, `CHECKOUT_PRICE`).
- Footer says **7-day** withdrawal; EU law requires **14 days** (`src/content.ts`, `WITHDRAWAL_DAYS`).
Both appear as waiting cases in Agent Ops.

---

## 3. Architecture

```mermaid
flowchart LR
  C["Customer phone<br/>/companion · Report a problem"] -- "starts the case in the demo" --> OPS
  M["Brewly desk inbox<br/>(Grok Bot)"] -- "email trigger" --> B["Grok Bot routine<br/>agent brain · 5 roles"]
  B -- "Support & Triage" --> S["Support & Triage"]
  S --> E["Engineering"]
  E -- "fix + PR" --> GB["Grok Build cloud agent<br/>opens fix/dst-1.2.1"]
  GB --> GH["GitHub Actions<br/>npm test (QA)"]
  E --> Q["QA"]
  GH --> Q
  Q --> G1{{"Gate 1<br/>Approve merge and release"}}
  G1 -- founder --> G["GDPR & Compliance"]
  G --> D["Docs & Release<br/>changelog 1.2.1 + reply draft"]
  D --> G2{{"Gate 2<br/>Approve customer reply"}}
  G2 -- founder --> R["Ticket Resolved<br/>(reply marked sent, never emailed)"]

  B -- "POST /api/agent-run<br/>desk key" --> API["Desk API<br/>api/desk.ts"]
  G1 -. "POST /api/state {gate}" .-> API
  G2 -. "POST /api/state {gate}" .-> API
  API <--> DB[("Shared desk<br/>Postgres · brewly_desk")]
  OPS["Agent Ops dashboard<br/>laptop + phone"] -- "polls GET /api/state every 3 s" --> API
  API -- "merge approved → changelog 1.2.1" --> STORE["Storefront"]
```

**How the pieces connect**

1. **Intake.** `Report a problem` on `/companion` starts the daylight-saving case in Agent Ops (`src/views/Companion.tsx`). It does not send mail. **Run the demo** on Agent Ops starts the same case. A Grok Bot routine outside this repo can still post the case to the desk API.
2. **Brain.** A Grok Bot routine on that inbox runs the five roles. This app has no model key and makes no model calls (`src/backend.ts`).
3. **Desk API.** Each role posts to `POST /api/agent-run` with `{ ticket, steps: [{ agent, status, summary, evidence, output }], pr_url?, reply_draft?, changelog? }`. The header `x-brewly-secret` is required. `agent` must be one of `support | engineering | qa | gdpr | docs`. Steps for the same sender and subject merge into one case, and later posts replace that agent's earlier step (`api/desk.ts`). `pr_url` is accepted only if it is a GitHub pull-request URL. Changelog text is stored only from these signed posts.
4. **Shared state.** The case lives in one row of the `brewly_desk` table (`migrations/001_desk.sql`). `api/db.ts` uses Postgres when a database URL is set, a key-value/Blob fallback in production without one, and embedded PGlite locally.
5. **Live sync.** Every page polls `GET /api/state` every 3 seconds (`src/store.tsx`). Without the desk key the response is the case id, status, agent names, step statuses, gates, and a short label. With the key, the same route returns the message and the agent notes.
6. **Gates.** Gate state is derived on the server. Merge becomes `pending` once Engineering has posted. Reply becomes `pending` only after merge is approved and Docs has posted a draft (`api/desk.ts`, `snapshot`). An agent post cannot set the approval flags. `POST /api/state` needs the same desk key.
7. **Release.** When the shared case shows merge approved to a caller with the key, the storefront adds changelog **1.2.1** and the companion shows firmware 1.2.1 (`src/model.ts`, `applyRemote`). **Run the demo** does the same release locally, with no server write.

---

## 4. Agent pipeline

| # | Role | Input | Output | Gate after? |
|---|---|---|---|---|
| 1 | **Support & Triage** | Customer email or companion report | Classification (e.g. daylight-saving schedule fault, firmware 1.2.0) and a triaged case | No |
| 2 | **Engineering** | Triaged case | Root cause (`src/firmware/schedule.ts`: `dstShiftMinutes` is added on top of a clock that already includes the shift), a fix diff and a pull request. The fix is on [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1). | No |
| 3 | **QA** | The proposed fix | Test evidence. GitHub Actions runs `npm test` on every push and PR (`.github/workflows/test.yml`). The page also counts the DST suite itself with `runDstSuite()`, so a posted "pass" cannot fake the count. | **Gate 1: Approve merge and release** |
| 4 | **GDPR & Compliance** | Approved change and draft reply | Check that public text contains no personal data, that the reply stays unsent until approval, and that EU consumer wording is correct | No |
| 5 | **Docs & Release** | Approved change | Changelog 1.2.1, FAQ entry and the customer reply draft | **Gate 2: Approve customer reply** |
| – | **Founder (human)** | Gate requests | Approves or holds. Approval of gate 2 marks the ticket **Resolved**. | – |

The orchestrator is plain code, not a sixth agent (`src/views/Ops.tsx`: "The orchestrator is the code around those buttons").

---

## 5. Why human gates matter

1. **Accountability stays with the founder.** What ships to devices and what is said to customers are the two decisions with legal and reputational weight. The agents prepare both, and the founder signs off.
2. **Gates are enforced, not decorative.** The server only unlocks merge after Engineering posts, and only unlocks reply after merge is approved and a draft exists. A missing or wrong desk key is rejected (`api/desk.ts`, `postState`; `src/server/desk.test.ts`).
3. **Nothing leaves the system on its own.** Approving the reply only marks it "sent in this demo". No mail transport exists in the code.
4. **Gates scale by exception.** Low-risk work (triage, diagnosis, tests, drafts) runs without asking. Only release and customer communication stop.

---

## 6. Two-minute demo walkthrough

| Time | Screen | What happens |
|---|---|---|
| 0:00 | Agent Ops | Press **Run the demo**. The daylight-saving card opens on step 1, **Issue**. |
| 0:20 | Agent Ops | Step 2, **Agents working**: Support & Triage, Engineering, QA, GDPR & Compliance, and Docs & Release check off. Walkthrough animates them. Fast shows them at once. |
| 0:45 | Agent Ops | Step 3, **Why it happened**: the brew clock adds the daylight-saving shift on top of an offset that already includes it, so 07:30 pours at 08:30. Step 4, **Proposed fix**, shows the diff and the QA result. Press **Approve fix**. The store changelog shows 1.2.1. |
| 1:10 | Agent Ops | Step 5, **Customer reply**, appears only after the fix is approved. It says the reply is not sent automatically. Press **Approve reply**. The card shows **Resolved ✓**. |
| 1:30 | Agent Ops | The €194 checkout card and the 7-day withdrawal card use the same five steps. **Approve fix** sets €149 or 14 days in this browser. **Approve reply** resolves the card. |
| 1:50 | Agent Ops | **Reset demo** puts the bugs back and clears the live case. |

`/stage` shows the phone and Agent Ops together. **Report a problem** on the phone starts the same daylight-saving case. It does not send mail.

### Planted bugs (intentional, so the agents have real work)

| Bug | Where | Correct value |
|---|---|---|
| Scheduled brew runs an hour late after the daylight-saving change | `src/firmware/schedule.ts` line 18 adds `dstShiftMinutes` | Delete `+ dstShiftMinutes` (done on [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1)) |
| Checkout shows €194, product page shows €149 | `src/content.ts` line 14, `CHECKOUT_PRICE` | `'€149'` |
| Withdrawal right says 7 days in the footer and the companion | `src/content.ts` line 17, `WITHDRAWAL_DAYS` | `14` |

---

## 7. How Grok Build was used

1. **Builder.** Grok Build (Cursor cloud agent) created and iterated the whole app: React + Vite front end, serverless desk API, Postgres storage, PGlite local fallback, Vitest suite and CI workflow. See `git log`.
2. **Engineering agent.** The Engineering role's fix is [PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1) on [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1), changelog 1.2.1. On that branch the DST test passes. The pull request is open and unmerged.

**How Grok Build kept a human in the loop.** Grok Build's own security review blocked publishing twice: once because anyone could write the gates, and once because the customer's text was on the public case. The fix is commit `7dbaec5` (18 Dec 2026, 16:32 Europe/Vienna): every write checks the founder key's hash, and the public view is only an anonymized label, status, agent names, and gates. Commit `514e18f` (16:34 Europe/Vienna the same day) keeps those writes behind the key. The app published after that. The two founder clicks, **Approve fix** and **Approve reply**, are still required before a changelog or a reply is marked done, and no email is sent.
3. **Fast debugging loop.** Deployment failures were diagnosed from the live endpoints and function behaviour, then fixed by the same cloud agent: lazy loading, explicit ESM filenames (`.js`) for the desk module, and `pg` bundled into the functions (`vercel.json`).
4. **Published with Grok Build** as a public fictional demo at https://brewly.apps.grok.bot.

---

## 8. Run locally and test

```bash
npm install
npm run dev        # Vite on http://127.0.0.1:5173  (/, /companion, /stage)
npm test           # vitest run
npm run build      # tsc --noEmit && vite build && node scripts/migrate.mjs
npm run preview
```

- `npm test` on this demo branch is **expected to fail one test** while the DST bug is planted: `src/firmware/schedule.test.ts` expects 07:30 and gets 08:30. Checked on this commit, the `Tests` line is **1 failed | 19 passed (20)**.
- On [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1) the same command is green. The `Tests` line is **20 passed (20)**.
- Run everything except the planted failure: `npx vitest run --exclude src/firmware/schedule.test.ts`
- The desk API stores data in embedded PGlite locally when no `DATABASE_URL` is set (`api/db.ts`).
- CI: `.github/workflows/test.yml` runs `npm ci && npm test` on every push and pull request. On this branch it stays red until the DST fix lands. That red run is the QA evidence. The fix branch is the green run.

**Desk API**

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/agent-run` | Header `x-brewly-secret`. The server hashes the trimmed value with SHA-256 and compares it to the committed hash. Max 20 KB. URLs and HTML are removed. The case expires after 30 minutes. | Agents post ticket and steps |
| `GET /api/state` | Public view is the case id, status, agent names, step statuses, gates, and a short label. The message and agent notes need the same desk key. | Case state |
| `POST /api/state` | Same desk key | `{ gate: "merge" \| "reply" }` or `{ reset: true }` |
| `GET /api/health` | Public | `{ ok: true }` |

---

## 9. Repo map

```
api/
  agent-run.ts        POST entry: agents post steps
  state.ts            GET shared state / POST gate + reset
  desk.ts             Case merge, status derivation, gate rules, key check, validation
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
  views/Ops.tsx         Agent Ops: Run the demo, waiting cases, gates, reset
  views/Contact.tsx     Contact form. Local only. Starts the agent pipeline
  views/Stage.tsx       Split view: companion + Agent Ops
  views/Legal.tsx       Impressum, privacy, withdrawal pages
.github/workflows/test.yml  QA in CI
public/manifest.webmanifest Companion PWA
vercel.json           Function bundling + /companion and /stage rewrites
```

---

## 10. Safety and EU compliance

1. **Fictional and labelled.** A banner on every page, the FAQ and the Impressum say Brewly is fictional (`src/App.tsx`, `src/content.ts`).
2. **No payment.** The mock checkout asks for no card, name or address (`src/content.ts`, `CHECKOUT`).
3. **No automatic email.** Replies are only marked sent inside the demo.
4. **Impressum placeholder** for the Austrian legal notice (§ 5 ECG, § 25 MedienG), clearly marked fictional (`IMPRESSUM`).
5. **Privacy page** shaped like a GDPR notice: what is stored, where, and for how long (`PRIVACY`).
6. **14-day withdrawal right** explained on its own page (`WITHDRAWAL`). The planted 7-day footer is bug 3.
7. **CE line** stating that the demo is not certified (`FOOTER.ce`).
8. **Data minimisation.** Posted text is length-capped and stripped of control characters, URLs, and HTML. A posted changelog is only published on the store if it contains no `@`, `<` or `>` (`src/model.ts`, `safeChangelog`). The public case keeps a short label and does not include the message, the sender, or the reply.
9. **Signed writes.** `POST /api/agent-run` and `POST /api/state` need `x-brewly-secret`. The server trims it, hashes it with SHA-256, and compares that digest to the committed hash with a constant-time compare. A wrong or missing key is rejected. Unauthenticated failures are rate limited. The public read is anonymized. Agent posts cannot approve gates.

---

## 11. What's real vs simulated (honest)

| Part | Status |
|---|---|
| Store, checkout, companion PWA, Agent Ops, stage view | **Real** app, deployed |
| Shared desk (Postgres) and 3 s polling across devices | **Real**. `GET /api/state` responds with `x-brewly-desk: pg` |
| Public case | **Real** and anonymized: id, status, agent names, step statuses, gates, and a short label. No message, sender, or reply draft |
| Full case text | Returned only when the request carries a valid desk key. The Agent Ops **Founder key** field stores that key in this browser and sends it on later reads and approvals |
| Customer report from the companion | **In the demo**, the button starts the case locally. It does not send mail. A routine outside the repo can still post the same case to the desk API with the desk key |
| Grok Bot routine as the agent brain | **Real**, configured outside this repo. The repo only exposes the desk API it posts to |
| Agent steps on the dashboard | **Real posts** through `POST /api/agent-run` when the key is present. `DeskRun` shows the posted `summary`, `evidence`, and `output` for a keyed read, and the anonymized label otherwise |
| QA | **Real** tests in Vitest and GitHub Actions. The DST test is red on this branch and green on [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/tree/fix/dst-1.2.1) |
| Engineering fix | **Real branch** [`fix/dst-1.2.1`](https://github.com/christianmettri/brewly-agent-ops/compare/main...fix/dst-1.2.1), changelog 1.2.1 in `CHANGELOG.md`. The offline script still shows a mock pull-request number |
| **Run the demo**, the two waiting case cards, and **Reset demo** | **Simulated** in the browser (`src/script.ts`, `src/model.ts`). They do not write to the desk |
| Contact page `/contact` | **Local**. The note is saved in this browser and the five agents run it. Nothing is posted and nothing is emailed |
| Fix applied to the store | Approving release publishes changelog 1.2.1 in the demo. Approving the planted price or withdrawal case corrects €194 → €149 or 7 → 14 days in that browser (`src/model.ts`) |
| Customer reply | Drafted and marked sent in the demo only. **Never emailed** |

---

## 12. Roadmap

1. **More roles:** marketing, supply chain and funding agents on the same desk and gates.
2. **Send after approval:** deliver the approved reply through the founder's mail, with the customer in control, plus an audit log of every gate decision.
3. **Multi-case and multi-product:** a real inbox of parallel cases with per-case cards, and several products per company.
4. **FUTURE — Social listening agent (roadmap, not built):** watches Google reviews, X, Reddit and App Store / Google Play reviews for complaints about the product, opens them as cases in Agent Ops like an email, and drafts public replies that still wait for the founder's Approve reply gate.
