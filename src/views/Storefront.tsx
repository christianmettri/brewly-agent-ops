import { useState, type FormEvent } from 'react'
import { DeviceArt, Plain } from '../components'
import { BAYS, BOX, CHECKOUT, FEATURES, HERO, REVIEWS, SPECS, STEPS } from '../content'
import { useDemo } from '../store'
import type { FaqItem } from '../types'

const COUNTRIES = [
  'Austria',
  'Belgium',
  'Finland',
  'France',
  'Germany',
  'Ireland',
  'Italy',
  'Netherlands',
  'Poland',
  'Portugal',
  'Spain',
  'Sweden',
]

export function Storefront() {
  const { state, dispatch } = useDemo()
  const fresh = state.changelog.find((entry) => entry.fresh)

  return (
    <div className="store">
      {fresh && (
        <div className="wrap">
          <aside className="release-banner" data-testid="release-banner" role="status">
            <p className="kicker">Docs agent · after your release approval</p>
            <p className="banner-title">{fresh.version} is on the changelog</p>
            <p>{fresh.text}</p>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => dispatch({ type: 'NAVIGATE', view: 'store', scrollTo: 'changelog' })}
            >
              Read the note
            </button>
          </aside>
        </div>
      )}

      <section className="hero wrap">
        <div className="hero-copy">
          <p className="kicker">{HERO.kicker}</p>
          <h1>
            {HERO.titleLead}
            <br />
            <em>{HERO.titleEm}</em>
          </h1>
          <p className="lede">{HERO.lede}</p>
          <p className="price">
            <strong>{HERO.price}</strong>
            <span>{HERO.priceNote}</span>
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn"
              data-testid="preorder-hero"
              onClick={() => dispatch({ type: 'NAVIGATE', view: 'checkout' })}
            >
              Pre-order
            </button>
            <button type="button" className="btn-ghost" onClick={() => dispatch({ type: 'NAVIGATE', view: 'companion' })}>
              Open the companion
            </button>
          </div>
        </div>
        <div className="hero-stage">
          <DeviceArt />
          <p className="caption">{HERO.drawing}</p>
        </div>
      </section>

      <ul className="trust wrap">
        <li>Four loose-leaf pods</li>
        <li>
          Firmware <span data-testid="store-firmware">{state.firmware}</span>
        </li>
        <li>Imagined for EU kitchens</li>
        <li>14-day withdrawal note</li>
      </ul>

      <section className="section wrap">
        <p className="kicker">The brewer</p>
        <h2>A quiet machine for people who already know their tea.</h2>
        <div className="feature-grid">
          {FEATURES.map((feature, index) => (
            <article key={feature.title} className="feature">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section wrap">
        <p className="kicker">Four bays</p>
        <h2>One counter, four teas.</h2>
        <div className="bay-grid">
          {BAYS.map((bay) => (
            <article key={bay.name} className="bay">
              <span className="swatch" style={{ background: bay.color }} aria-hidden="true" />
              <h3>{bay.name}</h3>
              <p>{bay.note}</p>
              <p className="temp">{bay.temp}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section wrap">
        <p className="kicker">How it works</p>
        <h2>Three steps, then the clock does the rest.</h2>
        <div className="how">
          {STEPS.map((step) => (
            <article key={step.n} className="how-step">
              <span>{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section wrap buy" id="pricing">
        <div className="spec-card">
          <p className="kicker">Specifications</p>
          <h2>Built like a small appliance. Priced like a story.</h2>
          <dl className="specs">
            {SPECS.map((spec) => (
              <div key={spec.k}>
                <dt>{spec.k}</dt>
                <dd>{spec.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <aside className="price-card">
          <p className="kicker">Brewly</p>
          <p className="price-lg">€149</p>
          <p>Incl. VAT. Fictional EU shipping is free. A pre-filled four-pack would be €24 and is not in this checkout.</p>
          <ul className="box">
            {BOX.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'NAVIGATE', view: 'checkout' })}>
            Pre-order
          </button>
          <p className="fine">Mock checkout. No card. No contract. The 14-day withdrawal right is explained for a real sale and does not start here.</p>
        </aside>
      </section>

      <section className="section wrap">
        <p className="kicker">Sample reviews</p>
        <h2>What sample kitchens said.</h2>
        <div className="reviews">
          {REVIEWS.map((review) => (
            <figure key={review.place} className="review">
              <figcaption className="sample">Sample review</figcaption>
              <blockquote>“{review.quote}”</blockquote>
              <p>{review.place}</p>
            </figure>
          ))}
        </div>
      </section>

      <section className="section wrap split">
        <div>
          <p className="kicker">FAQ</p>
          <h2>Before you press pre-order.</h2>
          <div className="faq-list">
            {state.faqs.map((item) => (
              <FaqRow key={item.q} item={item} />
            ))}
          </div>
        </div>
        <div>
          <div id="changelog" data-testid="changelog">
          <p className="kicker">Changelog</p>
          <h2>What the docs agent can publish</h2>
          <ol className="changelog-list">
            {state.changelog.map((entry) => (
              <li key={entry.version} className={entry.fresh ? 'changelog-item fresh' : 'changelog-item'}>
                <div className="changelog-top">
                  <strong>{entry.version}</strong>
                  <span>{entry.date}</span>
                  {entry.fresh && <em className="just">Just published</em>}
                </div>
                <p>
                  <Plain text={entry.text} />
                </p>
                {entry.docBody && (
                  <div className="doc-snippet">
                    <span>{entry.docTitle}</span>
                    <p>{entry.docBody}</p>
                  </div>
                )}
              </li>
            ))}
          </ol>
          <p className="fine">Entries marked “Just published” were written by the docs agent after a release approval in Agent Ops.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function FaqRow({ item }: { item: FaqItem }) {
  const [open, setOpen] = useState(Boolean(item.fresh))
  return (
    <div className={item.fresh ? 'faq-item fresh' : 'faq-item'}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>{item.q}</span>
        <span aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open && (
        <p>
          {item.fresh && <em className="just">Added by the docs agent</em>}
          {item.a}
        </p>
      )}
    </div>
  )
}

export function Checkout() {
  const { state, dispatch } = useDemo()
  const [country, setCountry] = useState('Austria')
  const [agreed, setAgreed] = useState(false)
  const [done, setDone] = useState(false)

  function complete(event: FormEvent) {
    event.preventDefault()
    if (!agreed) return
    setDone(true)
  }

  return (
    <div className="wrap checkout">
      <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'store' })}>
        Back to the product
      </button>
      <p className="kicker">Mock pre-order</p>
      <h1>{done ? CHECKOUT.resultTitle : CHECKOUT.title}</h1>
      {done ? (
        <div className="result" data-testid="checkout-result">
          <p className="lede">{CHECKOUT.resultBody}</p>
          <p>{CHECKOUT.notConfirmation}</p>
          <p>The region you picked, {country}, was not stored and was not sent anywhere.</p>
          <p>
            If this were a real EU distance contract, a 14-day withdrawal right would start when the goods arrived. It does
            not start here.
          </p>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'NAVIGATE', view: 'store' })}>
            Back to Brewly
          </button>
        </div>
      ) : (
        <form className="checkout-grid" onSubmit={complete}>
          <div className="summary">
            <p className="kicker">Order preview</p>
            <div className="line">
              <span>Brewly tea dispenser</span>
              <span>{state.checkoutPrice}</span>
            </div>
            <div className="line">
              <span>VAT</span>
              <span>Included</span>
            </div>
            <div className="line">
              <span>Demo shipping in the EU</span>
              <span>€0.00</span>
            </div>
            <div className="line total">
              <span>Total</span>
              <span data-testid="checkout-price">{state.checkoutPrice}</span>
            </div>
            <p className="fine">{CHECKOUT.lede}</p>
          </div>
          <div className="pay-panel">
            <label>
              Delivery region (sample)
              <select value={country} onChange={(event) => setCountry(event.target.value)}>
                {COUNTRIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <p className="fine">No name, street address, email, or card number is requested. This form cannot charge anyone.</p>
            <label className="check">
              <input
                type="checkbox"
                data-testid="checkout-agree"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
              />
              <span>{CHECKOUT.agree}</span>
            </label>
            <button type="submit" className="btn" data-testid="checkout-complete" disabled={!agreed}>
              Complete demo pre-order
            </button>
            <button
              type="button"
              className="linkish"
              onClick={() => dispatch({ type: 'NAVIGATE', view: 'withdrawal' })}
            >
              Read the 14-day withdrawal note
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
