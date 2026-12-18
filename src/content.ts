import type {
  AgentId,
  ChangelogEntry,
  DeviceNotice,
  FaqItem,
  ScenarioKind,
  ScriptInput,
  TicketStatus,
} from './types'

export const INITIAL_FIRMWARE = '1.2.0'

/** Demo bug: checkout reads this typo. The product page uses HERO.price (€149). */
export const CHECKOUT_PRICE = '€194'

/** Demo bug: should be 14. The store footer and the companion legal note both read this. */
export const WITHDRAWAL_DAYS = 7

export const INITIAL_NOTICE: DeviceNotice = {
  tone: 'warn',
  title: 'Last brew ran an hour late',
  body: 'Scheduled 07:30 · poured 08:30. The companion still shows 07:30. Firmware 1.2.0.',
}

export const PRESET_EMAIL: ScriptInput & { scenario: 'dst' } = {
  source: 'email',
  fromName: 'Lena Hofer',
  fromEmail: 'lena.hofer@example.com',
  subject: 'Morning brew is an hour late since Sunday',
  body: 'Hi Brewly,\n\nSince the clocks changed, my 07:30 Sencha started at 08:30. The companion app still shows 07:30. This is the Kitchen unit on firmware 1.2.0.\n\nThanks,\nLena\nVienna',
  device: 'Kitchen',
  scenario: 'dst',
}

export const PRICE_EMAIL: ScriptInput & { scenario: 'price' } = {
  source: 'email',
  fromName: 'Mara Leitner',
  fromEmail: 'mara.leitner@example.com',
  subject: 'Charged €194 at checkout but page says €149',
  body: 'Hi Brewly,\n\nThe product page says €149. The mock checkout total says €194. I stopped before paying. Can you make the checkout match the page?\n\nThanks,\nMara\nGraz',
  device: 'Checkout',
  scenario: 'price',
}

export const WITHDRAWAL_EMAIL: ScriptInput & { scenario: 'withdrawal' } = {
  source: 'email',
  fromName: 'Jonas Berger',
  fromEmail: 'jonas.berger@example.com',
  subject: "Your footer says 7-day withdrawal, isn't it 14?",
  body: 'Hi Brewly,\n\nThe footer and the companion both say a 7-day withdrawal right. For an EU distance sale I thought that was 14 days. Which one is the demo meant to show?\n\nThanks,\nJonas\nLinz',
  device: 'Storefront',
  scenario: 'withdrawal',
}

export const AGENTS: { id: AgentId; name: string; role: string; letter: string }[] = [
  { id: 'support', name: 'Support & Triage', role: 'Classifies the report.', letter: 'S' },
  { id: 'engineering', name: 'Engineering', role: 'Proposes the fix and a pull request.', letter: 'E' },
  { id: 'qa', name: 'QA', role: 'Runs the daylight-saving unit tests.', letter: 'Q' },
  { id: 'gdpr', name: 'GDPR & Compliance', role: 'Checks the change and the reply.', letter: 'G' },
  { id: 'docs', name: 'Docs & Release', role: 'Writes changelog 1.2.1 and the reply draft.', letter: 'D' },
]

export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Open',
  triaged: 'Triaged',
  fix_proposed: 'Fix proposed',
  awaiting_release: 'Awaiting release approval',
  releasing: 'Release approved',
  released: 'Changelog live',
  reply_drafted: 'Reply awaiting approval',
  resolved: 'Resolved',
}

export const HERO = {
  kicker: 'Countertop tea · Vienna',
  titleLead: 'Loose leaf,',
  titleEm: 'on your clock.',
  lede: 'Brewly is a smart countertop tea dispenser. It holds four loose-leaf pods, joins the Wi-Fi, and pours on the schedule you set in the companion app.',
  price: '€149',
  priceNote: 'incl. VAT · fictional price · EU demo shipping',
  drawing: 'Illustration for this demo. Not a photograph of a product.',
}

export const FEATURES: { title: string; body: string }[] = [
  {
    title: 'Four loose-leaf pods',
    body: 'Name each bay in the companion. Sencha in the morning, Darjeeling after lunch, without a second kettle.',
  },
  {
    title: 'Schedules in local time',
    body: 'Pick the day and the minute. The companion and the brewer share one civil clock.',
  },
  {
    title: 'Temperature by tea',
    body: '70 to 98 °C, stored per tea, instead of one kettle setting for everything.',
  },
  {
    title: 'Refill reminders',
    body: 'A quiet note when a pod runs low, while there is still enough leaf for the weekend.',
  },
  {
    title: 'Wi-Fi companion',
    body: 'The app in this demo lives in the browser, in a phone frame. There is nothing to install.',
  },
  {
    title: 'A short rinse',
    body: 'Between teas, a rinse so the next cup tastes like the leaf you chose.',
  },
]

export const BAYS: { name: string; note: string; temp: string; color: string }[] = [
  { name: 'Sencha Fukamushi', note: 'Weekday mornings', temp: '75 °C', color: '#6a8f62' },
  { name: 'Darjeeling first flush', note: 'Afternoon pot', temp: '95 °C', color: '#c4783a' },
  { name: 'Rooibos citrus', note: 'Late day', temp: '98 °C', color: '#a34b32' },
  { name: 'Earl Grey', note: 'Bergamot, any time', temp: '95 °C', color: '#6e8b90' },
]

export const STEPS: { n: string; title: string; body: string }[] = [
  {
    n: '01',
    title: 'Fill the pods',
    body: 'Seat up to four pods of loose leaf. Use tea you already buy, or a fictional Brewly four-pack.',
  },
  {
    n: '02',
    title: 'Set the clock',
    body: 'Choose a time and a bay in the companion. Brewly wakes on Wi-Fi and heats to that tea.',
  },
  {
    n: '03',
    title: 'Pour, then remind',
    body: 'It steeps, pours into the glass carafe, and reminds you when a pod is getting low.',
  },
]

export const SPECS: { k: string; v: string }[] = [
  { k: 'Pods', v: '4 loose-leaf bays, about 40 g each' },
  { k: 'Carafe', v: '0.4 L borosilicate glass' },
  { k: 'Temperature', v: '70–98 °C, in 5° steps' },
  { k: 'Schedule', v: 'Seven days, several times a day' },
  { k: 'Network', v: 'Wi-Fi 2.4 GHz' },
  { k: 'Size', v: '18.5 × 22 × 31 cm · 2.4 kg' },
  { k: 'Power', v: '220–240 V · 900 W · EU plug' },
  { k: 'App', v: 'Companion demo in this browser' },
  { k: 'Origin', v: 'Imagined in Vienna, for the EU' },
]

export const BOX = [
  'Brewer and glass carafe',
  'Four pod carriers',
  'Short guide in English',
  'Lead for EU sockets',
]

export const REVIEWS: { quote: string; place: string }[] = [
  {
    quote: 'It replaced the kettle on weekdays. The 07:30 cup is ready when I am.',
    place: 'Sample reviewer, Graz',
  },
  {
    quote: 'Four pods, four people, and the spoon drawer is free of tea bags.',
    place: 'Sample reviewer, Utrecht',
  },
  {
    quote: 'The Earl Grey reminder arrived while there was still a weekend left in the pod.',
    place: 'Sample reviewer, Lyon',
  },
]

export const BASE_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.2.0',
    date: '2 Nov 2026',
    text: 'Quieter rinse, and an oolong steep profile at 85 °C.',
  },
  {
    version: '1.1.0',
    date: '14 Sep 2026',
    text: 'Name each pod in the companion, and turn on refill reminders.',
  },
  {
    version: '1.0.0',
    date: '2 Jun 2026',
    text: 'First countertop release: four bays, a carafe, and a weekday schedule.',
  },
]

export const BASE_FAQS: FaqItem[] = [
  {
    q: 'Is Brewly a real product?',
    a: 'No. Brewly is a fictional company, invented for a hackathon demo on 18 Dec 2026. The checkout cannot take payment, and nothing is shipped.',
  },
  {
    q: 'What is included for €149?',
    a: 'In this story, the price covers the brewer, the glass carafe, four pod carriers, a short English guide, and an EU power lead. VAT is included in the fictional price. A four-pack of pre-filled pods would be €24 and is not part of this checkout.',
  },
  {
    q: 'Can I fill the pods myself?',
    a: 'Yes. The pods open. Loose leaf you already buy is the point. Pre-filled pods are optional in the fiction, and there is no subscription.',
  },
  {
    q: 'Where do you ship?',
    a: 'The story is an Austrian company selling across the EU. Demo shipping is free and no parcel is sent.',
  },
  {
    q: 'How do brew schedules work?',
    a: 'You pick a local time and a pod. The companion stores that civil time and sends it to the brewer over Wi-Fi. The Kitchen unit in this demo starts on firmware 1.2.0.',
  },
  {
    q: 'What is the 14-day withdrawal right?',
    a: 'If this were a real distance contract with an EU consumer, you would have 14 days to withdraw without giving a reason. This demo creates no contract, so that period does not start.',
  },
  {
    q: 'Do you take payment in this demo?',
    a: 'No. The pre-order button opens a mock checkout. It does not ask for a card, a name, or a street address, and it cannot charge anyone.',
  },
]

export const FOOTER = {
  ce: 'CE mention: an appliance sold in the EU would need CE marking and a declaration of conformity. This demo has neither, and it is not a certified product.',
  language: 'The interface is in English. A real Austrian shop would also offer German.',
  company: 'Brewly Demo GmbH · Examplegasse 1 · 1010 Vienna · fictional',
  withdrawal: `${WITHDRAWAL_DAYS}-day withdrawal right: noted for a real EU distance contract. No contract is formed here.`,
}

export const IMPRESSUM = {
  title: 'Impressum',
  kicker: 'Legal notice · placeholder',
  lines: [
    'Brewly Demo GmbH — fictional, not registered',
    'Examplegasse 1',
    '1010 Vienna',
    'Austria',
  ],
  paragraphs: [
    'This page is a placeholder for the Austrian legal notice (Impressum) a real shop would publish under § 5 ECG and § 25 MedienG. There is no commercial register number, no VAT identification number, and no managing director, because the company is not real.',
    'Contact, not monitored: hello@brewly.example. Please do not send personal documents. No one reads that inbox.',
    'Brewly, the brewer, the prices, the reviews, and the customers in the agent demo are invented for 18 Dec 2026.',
  ],
}

export const PRIVACY = {
  title: 'Privacy policy',
  kicker: 'Demo only · GDPR-shaped',
  paragraphs: [
    'This page is a short, fictional privacy notice so the storefront can show what an EU shop would owe its visitors. It is not legal advice, and there is no real controller.',
    'What you type in the shop and the companion stays in this browser (session storage). Reset demo deletes it. The agent desk shares case status so two screens stay together. The sample message on the page is fixed demo text, not a copy of a stored letter. Nothing is sent to a payment company or an analytics tool.',
    'The checkout does not ask for a card, a street address, or an email. The companion asks for a display name and a description of a problem. Use a made-up name. Do not enter a real address, a document number, or anything you would mind leaving in the browser. Report a problem opens your own mail app addressed to christianmettri@mail.grokbot.com. Nothing is sent unless you send that mail yourself.',
    'Sample people in the story, including Lena Hofer and lena.hofer@example.com, are invented. example.com is a reserved domain and is not a working mailbox.',
    'In the agent desk, the public changelog, FAQ, and docs note are written from fixed demo text. They are not copies of what a visitor typed. A human has to approve a release before that public text changes, and approve again before a reply is marked sent. Marking a reply sent does not transmit it.',
    'A real product would name a controller in the EU, a purpose and a lawful basis for each kind of data, a retention period, and the rights of access, correction, deletion, and complaint to a supervisory authority. This demo keeps data until you press Reset or close the tab.',
  ],
}

export const WITHDRAWAL = {
  title: 'Withdrawal right',
  kicker: '14 days · EU distance contracts',
  paragraphs: [
    'Under EU consumer rules, a real distance contract for goods generally gives the buyer 14 days to withdraw without giving a reason. The period usually starts when the buyer receives the goods. A real shop would also provide a model withdrawal form.',
    'This demo does not sell anything. Completing the mock pre-order does not form a contract, does not take payment, and does not start a withdrawal period. No goods will arrive.',
    'The fictional price of €149 is shown incl. VAT so the page reads like an EU shop. It is not a tax invoice.',
  ],
}

export const CHECKOUT = {
  title: 'Demo checkout',
  lede: 'A mock pre-order for the fictional Brewly brewer. It cannot take payment.',
  agree:
    'I understand Brewly is a fictional demo. This is not a purchase, no payment will be taken, and nothing will be shipped.',
  resultTitle: 'Demo pre-order recorded',
  resultBody:
    'No payment was taken. No goods will be shipped. No account was created. Reference DEMO-149 exists only on this page.',
  notConfirmation: 'This is not an order confirmation.',
  price: CHECKOUT_PRICE,
}

export interface CheckItem {
  label: string
  detail: string
}

export interface Scenario {
  kind: ScenarioKind
  tags: string[]
  diff: string
  pr: { number: number; title: string; files: string[] }
  testPlan: string[]
  checks: CheckItem[]
  supply: string
  funding: string
  marketing: string
  release: {
    version: string
    date: string
    changelog: string
    faqQ: string
    faqA: string
    docTitle: string
    docBody: string
  }
  triage: (t: ScriptInput) => string
  engineering: (t: ScriptInput) => string
  reply: (t: ScriptInput) => { subject: string; body: string }
  fix?: 'price' | 'withdrawal'
}

export function greetingName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.toLowerCase() === 'demo customer') return 'there'
  return trimmed.split(/\s+/)[0] || 'there'
}

function checks(extra: string): CheckItem[] {
  return [
    {
      label: 'Public text has no personal data',
      detail: 'The changelog, FAQ, and docs note name no person, inbox, city, or device serial.',
    },
    {
      label: 'Reply is a first name at most',
      detail: 'The draft may greet someone by a first name. It does not include an email address.',
    },
    {
      label: 'No logs or network names',
      detail: 'The reply describes the fault in plain language. It does not attach logs or a Wi-Fi name.',
    },
    {
      label: 'Retention',
      detail: 'This demo keeps the ticket in the browser until Reset. Nothing is uploaded.',
    },
    {
      label: 'Scope of the case file',
      detail: extra,
    },
  ]
}

function diff(lines: string[]): string {
  return lines.join('\n')
}

const DST_DIFF = diff([
  '--- a/firmware/schedule/local_time.c',
  '+++ b/firmware/schedule/local_time.c',
  '@@ -41,9 +41,11 @@ int brew_alarm_minutes(Schedule *s, Clock *c)',
  '-    int minutes = s->hour * 60 + s->minute;',
  '-    if (c->dst) minutes -= 60;',
  '-    return minutes + c->tz_offset_minutes;',
  '+    /* Civil time in the device timezone. The offset already',
  '+       includes daylight-saving. Do not subtract another hour. */',
  '+    return civil_minutes(s->hour, s->minute) - tz_offset_minutes(c);',
  '',
  '--- a/app/src/schedule.ts',
  '+++ b/app/src/schedule.ts',
  '@@ -18,6 +18,5 @@ export function nextBrew(s, now, tz)',
  '-  const next = new Date(now);',
  '-  next.setHours(s.hour - (isDst(now) ? 1 : 0), s.minute, 0, 0);',
  '-  return next;',
  '+  return zonedTime(s.hour, s.minute, tz, now);',
])

const WIFI_DIFF = diff([
  '--- a/firmware/net/wifi_retry.c',
  '+++ b/firmware/net/wifi_retry.c',
  '@@ -22,7 +22,10 @@ void on_ap_lost(Link *link)',
  '-    if (link->retries++ > 2) link->state = LINK_DOWN;',
  '+    /* A router often returns within a minute. Keep the',
  '+       schedule armed and retry with backoff. */',
  '+    link->state = LINK_RETRY;',
  '+    arm_backoff(link, link->retries++);',
])

const POD_DIFF = diff([
  '--- a/firmware/sensors/pod_level.c',
  '+++ b/firmware/sensors/pod_level.c',
  '@@ -60,6 +60,8 @@ void after_rinse(Scale *scale)',
  ' void after_rinse(Scale *scale) {',
  '-    scale->grams = read_raw(scale);',
  '+    scale->zero = read_raw(scale);',
  '+    scale->grams = 0;',
  '+    /* The next real reading is relative to this zero. */',
])

const TEMP_DIFF = diff([
  '--- a/firmware/brew/profiles.c',
  '+++ b/firmware/brew/profiles.c',
  '@@ -14,7 +14,7 @@ const Profile PROFILES[] = {',
  '     { "sencha",   75 },',
  '-    { "oolong",   78 },',
  '+    { "oolong",   85 },',
  '     { "black",    95 },',
  '     { "rooibos",  98 },',
])

const GENERIC_DIFF = diff([
  '--- a/app/src/scheduleCache.ts',
  '+++ b/app/src/scheduleCache.ts',
  '@@ -11,5 +11,7 @@ export function loadNextBrew(deviceId: string)',
  ' export function loadNextBrew(deviceId: string) {',
  '-  return cache.get(deviceId) ?? fetchSchedule(deviceId);',
  '+  const fresh = fetchSchedule(deviceId);',
  '+  cache.set(deviceId, fresh);',
  '+  return fresh;',
  ' }',
])

export const SCENARIOS: Record<ScenarioKind, Scenario> = {
  dst: {
    kind: 'dst',
    tags: ['Firmware', 'Schedule', 'Daylight-saving', 'Sample data'],
    diff: DST_DIFF,
    pr: {
      number: 184,
      title: 'fix: brew alarms follow civil time across daylight-saving',
      files: ['firmware/schedule/local_time.c', 'app/src/schedule.ts'],
    },
    testPlan: [
      'Move the demo clock across a daylight-saving change.',
      'Schedule a brew at 07:30.',
      'Expect the pour at 07:30 local, not an hour off.',
      'Expect the companion and the brewer to show the same time.',
    ],
    checks: checks(
      'One invented customer is in this case. The public changelog does not use their name or inbox.',
    ),
    supply:
      'The heater, pump, and pod valves do not decide the clock. No lot hold and no spare-part order. The fictional shelf in Graz stays as it is.',
    funding:
      'This is a firmware correction on a fictional product. I am not drafting an investor note.',
    marketing:
      'No campaign post. The only public lines are the changelog sentence and the new FAQ.',
    release: {
      version: '1.2.1',
      date: '18 Dec 2026',
      changelog:
        'Scheduled brews keep local time across daylight-saving changes. The timezone offset is applied once.',
      faqQ: 'Why did a scheduled brew shift by an hour?',
      faqA: 'Firmware 1.2.0 applied the daylight-saving offset twice, so a brew could run an hour early or late while the app showed the original time. Version 1.2.1 stores the schedule as local time and applies the timezone offset once.',
      docTitle: 'docs/schedule.md',
      docBody:
        'Brew schedules are civil time in the device timezone. Do not subtract daylight-saving on top of an offset that already includes it. After 1.2.1, a 07:30 schedule pours at 07:30 local.',
    },
    triage: (t) =>
      `Class: firmware, schedule clock. Severity: high, because it is a daily brew. The ${t.device} unit poured an hour off after the clocks changed, while the companion still showed the scheduled time.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the ${t.device} report about a brew an hour off after the clocks changed. We are looking at the schedule clock. This note has not been sent."`,
    engineering: (t) =>
      `Reproduced on the ${t.device} unit, firmware 1.2.0. After a daylight-saving change the one-hour offset is applied twice: once when the companion writes the schedule, and again when the brewer converts civil time for the alarm. A 07:30 brew can pour at 08:30. The pull request is open and unmerged.`,
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the note about the ${t.device} unit.\n\nWe reproduced it on firmware 1.2.0. After the daylight-saving change, the brewer applied the one-hour offset twice, so a 07:30 schedule could pour at 08:30 while the app still showed 07:30. Version 1.2.1 keeps the schedule in local time and applies the timezone offset once.\n\nThe ${t.device} unit in this demo picks up 1.2.1 over Wi-Fi. The 07:30 Sencha stays at 07:30.\n\nThis message stays inside the demo. It was not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  wifi: {
    kind: 'wifi',
    tags: ['Firmware', 'Wi-Fi', 'Schedule', 'Sample data'],
    diff: WIFI_DIFF,
    pr: {
      number: 185,
      title: 'fix: retry Wi-Fi without dropping the brew schedule',
      files: ['firmware/net/wifi_retry.c'],
    },
    testPlan: [
      'Drop the link for under a minute, then restore it.',
      'Confirm the morning schedule is still armed.',
      'Confirm the companion shows the brewer online without a power cycle.',
    ],
    checks: checks('The reply does not name a network. The ticket text stays in the case file.'),
    supply: 'No antenna change and no supplier claim. This is a retry policy in firmware.',
    funding: 'Not material to the fictional seed story. No investor email.',
    marketing: 'If we mention connectivity, we quote the changelog only.',
    release: {
      version: '1.2.2',
      date: '18 Dec 2026',
      changelog: 'The brewer keeps a schedule armed if Wi-Fi drops briefly, and retries the connection.',
      faqQ: 'Why did a brew not run after the router restarted?',
      faqA: 'Firmware 1.2.0 gave up on the link quickly and did not arm the schedule. Version 1.2.2 retries with backoff and leaves the schedule in place. A power cycle is not required for a short drop.',
      docTitle: 'docs/wifi.md',
      docBody:
        'Short link losses should not disarm a brew. 1.2.2 retries with backoff and keeps the schedule. The public note does not include network names.',
    },
    triage: (t) =>
      `Class: firmware, Wi-Fi retry. Severity: medium. The ${t.device} unit can miss a scheduled brew after a short link loss. The schedule in the app is still there.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the ${t.device} report about a missed brew after a connection drop. This note has not been sent."`,
    engineering: (t) =>
      `Reproduced on the ${t.device} unit. Firmware 1.2.0 marks the link down on the third miss and does not arm the next brew. The schedule is still in the companion. The pull request retries with backoff and leaves the schedule armed.`,
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the report from the ${t.device} unit.\n\nAfter a short Wi-Fi drop, firmware 1.2.0 gave up and did not arm the schedule. Version 1.2.2 keeps retrying and leaves the brew in place, so a router restart does not require a power cycle.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  pod: {
    kind: 'pod',
    tags: ['Firmware', 'Pod level', 'Reminder', 'Sample data'],
    diff: POD_DIFF,
    pr: {
      number: 186,
      title: 'fix: re-zero pod levels after a rinse',
      files: ['firmware/sensors/pod_level.c'],
    },
    testPlan: [
      'Run a rinse with leaf still in bay 4.',
      'Expect a non-empty reading afterwards.',
      'Expect the refill reminder to follow that reading.',
    ],
    checks: checks('Pod readings are not tied to a person in the public text.'),
    supply:
      'The level sensor can drift after a hot rinse. This is still a firmware zero, not a metal change. I am not opening a supplier claim on the fictional Linz lot.',
    funding: 'No change to the hardware cost story. No investor note.',
    marketing: 'Refill reminders stay a product line, not a post about this fault.',
    release: {
      version: '1.2.3',
      date: '18 Dec 2026',
      changelog: 'Pod levels are re-zeroed after a rinse, so a bay does not read empty while leaf remains.',
      faqQ: 'Why did a pod say empty when leaf was left?',
      faqA: 'After a rinse, firmware 1.2.0 could keep a shifted zero and call a bay empty. Version 1.2.3 takes a new zero after the rinse. Refill reminders follow the new reading.',
      docTitle: 'docs/pods.md',
      docBody:
        'Re-zero each bay after rinse before trusting a low reading. 1.2.3 does this on the device. Reminders use that reading.',
    },
    triage: (t) =>
      `Class: firmware, pod level. Severity: low. The ${t.device} unit can show a bay empty after a rinse while leaf remains, which fires a refill reminder too early.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the ${t.device} note about a pod reading. This acknowledgement has not been sent."`,
    engineering: (t) =>
      `Reproduced on the ${t.device} unit. After a rinse, bay 4 reads empty because the scale zero moved. Leaf is still in the pod. The pull request re-zeros the sensor after rinse. No part needs to change.`,
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the report from the ${t.device} unit.\n\nA rinse could shift the zero, so a pod looked empty while leaf remained. Version 1.2.3 re-zeros after a rinse, and the refill reminder follows that reading.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  temp: {
    kind: 'temp',
    tags: ['Firmware', 'Temperature', 'Profile', 'Sample data'],
    diff: TEMP_DIFF,
    pr: {
      number: 187,
      title: 'fix: oolong profile target is 85 °C',
      files: ['firmware/brew/profiles.c'],
    },
    testPlan: [
      'Start an oolong brew from the companion.',
      'Expect the heater target to be 85 °C.',
      'Expect the app and the device to agree.',
    ],
    checks: checks('Temperature figures in the changelog are brew settings, not personal data.'),
    supply: 'The heater hardware can already hold 85 °C. No element change and no lot hold.',
    funding: 'A profile-table correction. No investor note.',
    marketing: 'We do not post a thread about the wrong temperature. The changelog line is enough.',
    release: {
      version: '1.2.4',
      date: '18 Dec 2026',
      changelog: 'The oolong profile heats to 85 °C, matching the temperature shown in the companion.',
      faqQ: 'Why was the oolong cooler than the app said?',
      faqA: 'The companion showed 85 °C, but firmware 1.2.0 stopped the oolong profile at 78 °C. Version 1.2.4 uses 85 °C in the profile table.',
      docTitle: 'docs/temperature.md',
      docBody:
        'Profile targets live in one table shared with the companion. Oolong is 85 °C. Do not keep a second copy in the firmware that can drift.',
    },
    triage: (t) =>
      `Class: firmware, brew profile. Severity: low. The ${t.device} unit can stop an oolong brew short of the temperature shown in the app.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the ${t.device} note about brew temperature. This acknowledgement has not been sent."`,
    engineering: (t) =>
      `Reproduced on the ${t.device} unit. The oolong profile in firmware stops at 78 °C while the companion shows 85 °C. The pull request corrects the table. Sencha, black tea, and rooibos targets are unchanged.`,
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the report from the ${t.device} unit.\n\nThe oolong profile stopped at 78 °C even though the app showed 85 °C. Version 1.2.4 sets the profile to 85 °C so the two match.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  generic: {
    kind: 'generic',
    tags: ['Companion', 'Schedule cache', 'Sample data'],
    diff: GENERIC_DIFF,
    pr: {
      number: 188,
      title: 'fix: refresh the cached next-brew time',
      files: ['app/src/scheduleCache.ts'],
    },
    testPlan: [
      'Change a schedule on the brewer side.',
      'Reopen the companion.',
      'Expect the next-brew line to match the device without a manual refresh.',
    ],
    checks: checks(
      'The public changelog does not quote the visitor wording. The original report stays on the ticket.',
    ),
    supply: 'No hardware path. The carafe, heater, and pods are not implicated.',
    funding: 'A small companion correction. No investor note.',
    marketing: 'No post. The changelog sentence is the public line.',
    release: {
      version: '1.2.5',
      date: '18 Dec 2026',
      changelog: 'The companion refreshes the next-brew line when the device answers, instead of keeping a stale time.',
      faqQ: 'Why did the companion show an old brew time?',
      faqA: 'The companion could keep a cached next-brew line after the device had a new one. Version 1.2.5 reloads the schedule when the brewer answers.',
      docTitle: 'docs/companion.md',
      docBody:
        'Do not serve a cached next-brew time after the device has answered. 1.2.5 replaces the cache with the fresh schedule. The public note does not quote customer reports.',
    },
    triage: (t) =>
      `Class: companion app. Severity: low. The report from the ${t.device} unit did not match a known clock, Wi-Fi, pod, or temperature fault, so I am treating it as a stale next-brew line. The original wording stays on the ticket and is not copied into the changelog.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have your note from the ${t.device} unit and we are looking at it. This acknowledgement has not been sent."`,
    engineering: (t) =>
      `I could not match a known firmware fault on the ${t.device} unit from the report alone. The companion can keep a cached next-brew line after the device has moved on. The pull request reloads the schedule when the brewer answers. Every report still ends with a diff, a legal check, and a reply.`,
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the report from the ${t.device} unit.\n\nWe classed it as a stale next-brew line in the companion. Version 1.2.5 reloads the schedule when the brewer answers. The public note does not quote your message.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  price: {
    kind: 'price',
    tags: ['Checkout', 'Price', 'Copy', 'Sample data'],
    fix: 'price',
    diff: diff([
      '--- a/src/content.ts',
      '+++ b/src/content.ts',
      '@@ -14,1 +14,1 @@',
      "-export const CHECKOUT_PRICE = '€194'",
      "+export const CHECKOUT_PRICE = '€149'",
    ]),
    pr: {
      number: 189,
      title: 'fix: mock checkout total matches the €149 product page',
      files: ['src/content.ts'],
    },
    testPlan: [
      'Open the product page and read €149.',
      'Open mock checkout and expect the same total.',
      'Expect no payment call.',
    ],
    checks: checks('The public note states the two prices and names no customer.'),
    supply: 'No hardware change. The shelf price was never €194.',
    funding: 'A label correction on a fictional checkout. No investor note.',
    marketing: 'No post. The changelog sentence is the public line.',
    release: {
      version: '1.2.6',
      date: '18 Dec 2026',
      changelog: 'The mock checkout total now shows €149, the same price as the product page. No payment is taken.',
      faqQ: 'Why did checkout show €194?',
      faqA: 'The product page was €149 and the mock checkout label was €194. Version 1.2.6 shows €149 in both places. The checkout still takes no payment.',
      docTitle: 'docs/checkout.md',
      docBody: 'The product page and the mock checkout must show the same price. 1.2.6 sets the checkout total to €149. Reset demo restores the €194 label.',
    },
    triage: (t) =>
      `Class: storefront copy, checkout price. Severity: high for a shopper reading the total. The product page says €149 and the mock checkout says €194. No payment was taken.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the note that checkout showed €194 while the page showed €149. This note has not been sent."`,
    engineering: () =>
      'The product constant is €149. The checkout label is a separate planted string, €194. The pull request points the checkout total at €149. The product page does not change. Reset demo puts €194 back.',
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for catching the total.\n\nThe product page showed €149 and the mock checkout showed €194. That was a planted label. The checkout now shows €149 as well. No payment was taken, and none will be.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
  withdrawal: {
    kind: 'withdrawal',
    tags: ['Legal', 'Withdrawal', 'Copy', 'Sample data'],
    fix: 'withdrawal',
    diff: diff([
      '--- a/src/content.ts',
      '+++ b/src/content.ts',
      '@@ -17,1 +17,1 @@',
      '-export const WITHDRAWAL_DAYS = 7',
      '+export const WITHDRAWAL_DAYS = 14',
    ]),
    pr: {
      number: 190,
      title: 'fix: footer and companion show a 14-day withdrawal note',
      files: ['src/content.ts', 'src/views/Companion.tsx'],
    },
    testPlan: [
      'Read the site footer.',
      'Read the companion legal line.',
      'Expect both to say 14 days.',
    ],
    checks: checks('The public note states 14 days and names no customer.'),
    supply: 'No product change. This is storefront copy.',
    funding: 'No investor note.',
    marketing: 'No post. The changelog sentence is the public line.',
    release: {
      version: '1.2.7',
      date: '18 Dec 2026',
      changelog: 'The footer and the companion now note a 14-day withdrawal right for a real EU distance sale. This demo still forms no contract.',
      faqQ: 'Is the withdrawal period 7 days or 14?',
      faqA: 'A real EU distance contract for goods is generally 14 days. The demo footer and companion had said 7. Version 1.2.7 shows 14 in both places. Reset demo restores 7. No contract is formed here.',
      docTitle: 'docs/withdrawal.md',
      docBody: 'Show 14 days on the footer and in the companion. 1.2.7 does that. The figure is a note, not a contract. Reset demo restores the 7-day label.',
    },
    triage: (t) =>
      `Class: legal copy, withdrawal period. GDPR & Compliance is leading. The footer and the companion say 7 days. For a real EU distance sale of goods the note should say 14. This demo still forms no contract.\n\nAcknowledgement drafted, not sent:\n\n"Hello ${greetingName(t.fromName)} — we have the note about the 7-day line. This acknowledgement has not been sent."`,
    engineering: () =>
      'The planted constant is 7. The footer and the companion both read it. The change sets the live note to 14 days in those two places. The legal explainer page already describes 14 days. Reset demo restores 7.',
    reply: (t) => ({
      subject: `Re: ${t.subject}`,
      body: `Hello ${greetingName(t.fromName)},\n\nThank you for the question about the withdrawal line.\n\nThe footer and the companion said 7 days. For a real EU distance sale the note should say 14. Both now say 14. This demo still forms no contract, and the period does not start.\n\nThis reply stays in the demo and is not emailed.\n\nBrewly Support\nVienna`,
    }),
  },
}

export const SCENARIO_KINDS = Object.keys(SCENARIOS) as ScenarioKind[]

export function getScenario(kind: ScenarioKind): Scenario {
  return SCENARIOS[kind]
}

/** Contact form only. Price, then withdrawal, otherwise the daylight-saving case. */
export function routeComplaint(text: string): 'price' | 'withdrawal' | 'dst' {
  const t = text.toLowerCase()
  if (/price|checkout|€\s*194|expensive/.test(t)) return 'price'
  if (/withdrawal|\breturn\b|\b14\b|7\s*-?\s*days?/.test(t)) return 'withdrawal'
  return 'dst'
}

/** First letter kept, the rest hidden, always on example.com. The raw address is not stored. */
export function maskContactEmail(raw: string): string {
  const local = raw.trim().toLowerCase().split('@')[0]?.replace(/[^a-z0-9]/g, '') ?? ''
  const first = local[0] || 'm'
  return `${first}***@example.com`
}

export function classify(text: string): ScenarioKind {
  const t = text.toLowerCase()
  if (/daylight|dst|clocks changed|hour late|hour early|an hour late|an hour early/.test(t)) return 'dst'
  if (/wi-?fi|offline|disconnect|router|reconnect/.test(t)) return 'wifi'
  if (/pod|refill|empty|level sensor|leaf was left|leaves left/.test(t)) return 'pod'
  if (/temperature|lukewarm|too hot|too cold|degrees|°c|oolong/.test(t)) return 'temp'
  if (/€194|checkout total|charged/.test(t)) return 'price'
  if (/withdrawal|7-day/.test(t)) return 'withdrawal'
  if (/schedule|late|early|timezone|time zone/.test(t)) return 'dst'
  return 'generic'
}

export function auditCorpus(): string {
  const sample: ScriptInput = {
    source: 'email',
    fromName: 'Lena Hofer',
    fromEmail: 'lena.hofer@example.com',
    subject: PRESET_EMAIL.subject,
    body: PRESET_EMAIL.body,
    device: 'Kitchen',
    scenario: 'dst',
  }
  const parts: string[] = []
  for (const scenario of Object.values(SCENARIOS)) {
    const input = { ...sample, scenario: scenario.kind }
    parts.push(
      scenario.triage(input),
      scenario.engineering(input),
      scenario.reply(input).subject,
      scenario.reply(input).body,
      scenario.supply,
      scenario.funding,
      scenario.marketing,
      scenario.diff,
      JSON.stringify(scenario.release),
      JSON.stringify(scenario.checks),
      JSON.stringify(scenario.pr),
      scenario.testPlan.join('\n'),
    )
  }
  parts.push(
    JSON.stringify({
      HERO,
      FEATURES,
      BAYS,
      STEPS,
      SPECS,
      BOX,
      REVIEWS,
      BASE_CHANGELOG,
      BASE_FAQS,
      FOOTER,
      IMPRESSUM,
      PRIVACY,
      WITHDRAWAL,
      CHECKOUT,
      AGENTS,
      INITIAL_NOTICE,
    }),
  )
  return parts.join('\n')
}
