import { useState, type FormEvent } from 'react'
import { maskContactEmail, routeComplaint } from '../content'
import { useDemo } from '../store'

const SUBJECT_EXAMPLE = 'The checkout says €194 but the product page says €149'
const MESSAGE_EXAMPLE = 'I stopped before paying. Can the checkout match the page?'
export const CONTACT_STORAGE_KEY = 'brewly-contact'

export function Contact() {
  const { dispatch } = useDemo()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')

  function send(event: FormEvent) {
    event.preventDefault()
    const fromName = name.trim() || 'Demo customer'
    const subjectText = subject.trim() || SUBJECT_EXAMPLE
    const body = message.trim() || MESSAGE_EXAMPLE
    const masked = maskContactEmail(email.trim() || 'christian@example.com')
    const scenario = routeComplaint(`${subjectText}\n${body}`)
    const at = new Date().toISOString()
    window.localStorage.setItem(
      CONTACT_STORAGE_KEY,
      JSON.stringify({ name: fromName, email: masked, subject: subjectText, message: body, scenario, at }),
    )
    dispatch({
      type: 'START',
      at,
      ticket: {
        source: 'email',
        fromName,
        fromEmail: masked,
        subject: subjectText,
        body,
        device: 'Kitchen',
        scenario,
      },
    })
  }

  return (
    <section className="contact wrap">
      <p className="kicker">Brewly · Vienna · EU</p>
      <h1>Contact</h1>
      <p className="lede">
        Write a complaint in your own words. The five agents pick it up on Agent Ops. The founder still approves the release, then the reply.
      </p>
      <form onSubmit={send}>
        <label>
          Name
          <input value={name} autoComplete="name" placeholder="Christian Mettri" onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            autoComplete="email"
            placeholder="christian@example.com"
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Subject
          <input value={subject} placeholder={SUBJECT_EXAMPLE} onChange={(event) => setSubject(event.target.value)} />
        </label>
        <label>
          Message
          <textarea value={message} placeholder={MESSAGE_EXAMPLE} onChange={(event) => setMessage(event.target.value)} />
        </label>
        <button type="submit" className="btn-approve" data-testid="contact-send">
          Send to Brewly support
        </button>
        <p className="contact-note">Demo only: nothing is emailed; the message stays in this browser and goes straight to Agent Ops.</p>
      </form>
    </section>
  )
}
