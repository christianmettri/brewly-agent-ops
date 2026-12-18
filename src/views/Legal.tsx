import { FOOTER, IMPRESSUM, PRIVACY, WITHDRAWAL } from '../content'
import { useDemo } from '../store'

export function Legal({ page }: { page: 'impressum' | 'privacy' | 'withdrawal' }) {
  const { dispatch } = useDemo()
  const copy = page === 'impressum' ? IMPRESSUM : page === 'privacy' ? PRIVACY : WITHDRAWAL

  return (
    <article className="wrap legal">
      <button type="button" className="linkish" onClick={() => dispatch({ type: 'NAVIGATE', view: 'store' })}>
        Back to the product
      </button>
      <p className="kicker">{copy.kicker}</p>
      <h1>{copy.title}</h1>
      {page === 'impressum' && (
        <address>
          {IMPRESSUM.lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </address>
      )}
      {copy.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p className="fine">{FOOTER.ce}</p>
    </article>
  )
}
