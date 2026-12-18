import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PRESET_EMAIL, WITHDRAWAL_DAYS } from '../content'
import { alarmForSchedule, formatCivil } from '../firmware/schedule'
import { useDemo } from '../store'

type Tab = 'home' | 'schedule' | 'pods' | 'report'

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

const ROOMS = ['Kitchen', 'Studio', 'Office']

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
          This is the customer view of Brewly. Device status, brew schedules, pod levels, and a problem report. Filing a
          report opens a support ticket for the agent team. Nothing is uploaded and no email is sent.
        </p>
        <div className={`notice notice-${state.deviceNotice.tone}`}>
          <strong>{state.deviceNotice.title}</strong>
          <p>{state.deviceNotice.body}</p>
        </div>
        <p className="fine">Firmware on this demo unit: {state.firmware}. The phone frame is part of the page, not a separate install.</p>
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
                  Legal: {WITHDRAWAL_DAYS}-day withdrawal right on a real EU sale. This demo forms no contract.
                </p>
                <div className={`notice notice-${state.deviceNotice.tone}`}>
                  <strong>{state.deviceNotice.title}</strong>
                  <p>{warn ? 'Last pour 08:30 · scheduled 07:30' : 'Last pour 07:30 · on schedule'}</p>
                  <p>{state.deviceNotice.body}</p>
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
  const [text, setText] = useState('')
  const [name, setName] = useState('Demo customer')
  const [room, setRoom] = useState('Kitchen')
  const [subject, setSubject] = useState('')
  const [preset, setPreset] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)

  function applyPreset() {
    setText(PRESET_EMAIL.body)
    setSubject(PRESET_EMAIL.subject)
    setName(PRESET_EMAIL.fromName)
    setRoom(PRESET_EMAIL.device)
    setPreset(true)
    setError('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const body = text.trim()
    if (body.length < 8) {
      setError('Describe the problem in a few words. This stays in the browser.')
      return
    }
    if (lock.current) return
    lock.current = true
    window.setTimeout(() => {
      lock.current = false
    }, 700)
    const untouchedPreset = preset && body === PRESET_EMAIL.body
    dispatch({
      type: 'START',
      at: new Date().toISOString(),
      ticket: {
        source: 'companion',
        fromName: name,
        fromEmail: untouchedPreset ? PRESET_EMAIL.fromEmail : 'customer@example.com',
        subject: (untouchedPreset ? subject : subject.trim() || body.split('\n')[0]).slice(0, 90),
        body,
        device: room,
        scenario: untouchedPreset ? 'dst' : undefined,
      },
    })
  }

  return (
    <form className="report" onSubmit={submit}>
      <h2>Report a problem</h2>
      <p className="fine">Creates a support ticket in Agent Ops. Not emailed. Not a real desk.</p>
      <button type="button" className="btn-ghost" data-testid="use-preset" onClick={applyPreset}>
        Use the daylight-saving example
      </button>
      <label>
        Display name
        <input
          value={name}
          autoComplete="off"
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label>
        Which unit
        <select value={room} onChange={(event) => setRoom(event.target.value)}>
          {ROOMS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <label>
        What happened
        <textarea
          value={text}
          maxLength={600}
          rows={6}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <a
        className="btn"
        href="mailto:christianmettri@mail.grokbot.com?subject=Brewly%20brews%20an%20hour%20late&body=Hi%2C%20since%20the%20daylight-saving%20change%20my%20Kitchen%20unit%20(firmware%201.2.0)%20brews%20my%2007%3A30%20tea%20at%2008%3A30.%20Can%20you%20help%3F"
      >
        Report a problem
      </a>
      <button type="submit" className="btn" data-testid="submit-report">
        Submit report
      </button>
    </form>
  )
}
