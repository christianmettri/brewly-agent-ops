import { useEffect, useState } from 'react'
import { Plain } from '../components'
import { PRESET_EMAIL } from '../content'
import { alarmForSchedule, formatCivil } from '../firmware/schedule'
import { useDemo } from '../store'

type Tab = 'home' | 'schedule' | 'pods' | 'report'

function scheduledToday(when: string, day: number): boolean {
  if (when === 'Every day') return true
  if (when === 'Weekdays') return day >= 1 && day <= 5
  if (when === 'Sunday') return day === 0
  return false
}

const SCHEDULE = [
  { id: 'am', when: 'Every day', time: '07:30', tea: 'Sencha Fukamushi', on: true },
  { id: 'pm', when: 'Weekdays', time: '15:30', tea: 'Darjeeling first flush', on: true },
  { id: 'sun', when: 'Sunday', time: '16:00', tea: 'Rooibos citrus', on: false },
]

const PODS = [
  { name: 'Sencha Fukamushi', pct: 64, note: 'Morning default' },
  { name: 'Darjeeling first flush', pct: 48, note: 'Afternoon' },
  { name: 'Rooibos citrus', pct: 81, note: 'Later' },
  { name: 'Earl Grey', pct: 18, note: 'Refill soon' },
]

export function Companion() {
  const { state } = useDemo()
  const [tab, setTab] = useState<Tab>('home')
  const [schedule, setSchedule] = useState(SCHEDULE)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000)
    return () => window.clearInterval(id)
  }, [])

  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const warn = state.deviceNotice.tone === 'warn'

  return (
    <div className="wrap companion-layout">
      <div className="companion-copy">
        <p className="kicker">Companion app</p>
        <h1>The Kitchen unit, in the browser.</h1>
        <p className="lede">
          This is the customer view of Brewly. Device status, brew schedules, pod levels, and a problem report. Report a
          problem opens a mail to the desk. It does not start a case on this phone.
        </p>
        <div className={`notice notice-${state.deviceNotice.tone}`}>
          <strong>{state.deviceNotice.title}</strong>
          <p>
            <Plain text={state.deviceNotice.body} />
          </p>
        </div>
        <p className="fine">
          Firmware on this demo unit: {state.firmware}. On iPhone, open the full-screen companion and use Add to Home
          Screen.
        </p>
        <p className="install-link">
          <a className="btn" href="/companion">
            Open full-screen companion
          </a>
        </p>
      </div>

      <div className="phone">
        <div className="phone-screen">
          <div className="status-bar">
            <span>{time}</span>
            <span>Brewly demo</span>
          </div>
          <div className="phone-body">
            {tab === 'home' && (
              <div>
                <p className="phone-kicker">Kitchen · online</p>
                <h2>Next brew</h2>
                <p className="next-time">{formatCivil(alarmForSchedule({ hour: 7, minute: 30 }, 60))}</p>
                <p>Sencha Fukamushi · scheduled 07:30</p>
                <p className="fine" data-testid="companion-legal">
                  Legal: {state.withdrawalDays}-day withdrawal right on a real EU sale. This demo forms no contract.
                </p>
                <div className={`notice notice-${state.deviceNotice.tone}`}>
                  <strong>{state.deviceNotice.title}</strong>
                  <p>{warn ? 'Last pour 08:30 · scheduled 07:30' : 'Last pour 07:30 · on schedule'}</p>
                  <p>
            <Plain text={state.deviceNotice.body} />
          </p>
                </div>
                <dl className="mini-stats">
                  <div>
                    <dt>Firmware</dt>
                    <dd>{state.firmware}</dd>
                  </div>
                  <div>
                    <dt>Wi-Fi</dt>
                    <dd>Connected</dd>
                  </div>
                  <div>
                    <dt>Reservoir</dt>
                    <dd>70%</dd>
                  </div>
                  <div>
                    <dt>Heater</dt>
                    <dd>Idle</dd>
                  </div>
                </dl>
                <h3 className="home-block">Today</h3>
                <ul className="schedule-list home-schedule">
                  {schedule
                    .filter((item) => scheduledToday(item.when, now.getDay()))
                    .map((item) => (
                      <li key={item.id}>
                        <div>
                          <strong>{item.time}</strong>
                          <p>
                            {item.tea} · {item.when}
                            {item.on ? '' : ' · off'}
                          </p>
                        </div>
                      </li>
                    ))}
                </ul>
                <h3 className="home-block">Pods</h3>
                <ul className="pod-list home-pods">
                  {PODS.map((pod) => (
                    <li key={pod.name}>
                      <div className="pod-label">
                        <strong>{pod.name}</strong>
                        <span>{pod.pct}%</span>
                      </div>
                      <div className="bar" aria-hidden="true">
                        <span style={{ width: `${pod.pct}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === 'schedule' && (
              <div>
                <h2>Schedule</h2>
                <ul className="schedule-list">
                  {schedule.map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>{item.time}</strong>
                        <p>
                          {item.tea} · {item.when}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.on}
                        aria-label={`${item.tea} schedule`}
                        className={item.on ? 'switch on' : 'switch'}
                        onClick={() =>
                          setSchedule((rows) => rows.map((row) => (row.id === item.id ? { ...row, on: !row.on } : row)))
                        }
                      >
                        <span />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === 'pods' && (
              <div>
                <h2>Pods</h2>
                <ul className="pod-list">
                  {PODS.map((pod) => (
                    <li key={pod.name}>
                      <div className="pod-label">
                        <strong>{pod.name}</strong>
                        <span>{pod.pct}%</span>
                      </div>
                      <div className="bar" aria-hidden="true">
                        <span style={{ width: `${pod.pct}%` }} />
                      </div>
                      <p>{pod.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === 'report' && <ReportForm />}
          </div>
          <div className="phone-tabs" role="tablist" aria-label="Companion sections">
            {(
              [
                ['home', 'Home'],
                ['schedule', 'Schedule'],
                ['pods', 'Pods'],
                ['report', 'Report'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                data-testid={id === 'report' ? 'phone-tab-report' : undefined}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ReportForm() {
  const { dispatch } = useDemo()
  return (
    <div className="report">
      <h2>Report a problem</h2>
      <p className="fine">Starts the daylight-saving case on the agent desk. Nothing is emailed.</p>
      <button
        type="button"
        className="btn"
        data-testid="report-problem"
        onClick={() => dispatch({ type: 'START', ticket: PRESET_EMAIL, at: new Date().toISOString() })}
      >
        Report a problem
      </button>
    </div>
  )
}
