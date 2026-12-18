import { useEffect, useRef } from 'react'

export function Plain({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.textContent = text
  }, [text])
  return <span ref={ref} />
}

export function PodMark() {
  return (
    <svg className="pod-mark" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect x="1" y="1" width="8" height="8" rx="2" fill="#1d5c40" />
      <rect x="13" y="1" width="8" height="8" rx="2" fill="#c4783a" />
      <rect x="1" y="13" width="8" height="8" rx="2" fill="#a34b32" />
      <rect x="13" y="13" width="8" height="8" rx="2" fill="#6e8b90" />
    </svg>
  )
}

export function DeviceArt() {
  return (
    <svg className="device-art" viewBox="0 0 360 460" role="img" aria-label="Illustration of the Brewly countertop tea dispenser">
      <ellipse cx="180" cy="438" rx="108" ry="12" fill="rgba(28,25,21,0.12)" />
      <rect x="96" y="58" width="168" height="352" rx="34" fill="#26231f" />
      <rect x="96" y="58" width="22" height="352" rx="34" fill="#3a362f" />
      <rect x="118" y="36" width="124" height="34" rx="14" fill="#3c3832" />
      <rect x="156" y="22" width="48" height="18" rx="8" fill="#26231f" />
      <rect x="122" y="104" width="116" height="176" rx="20" fill="#141311" />
      <rect x="132" y="114" width="96" height="156" rx="16" fill="#e7f4ef" />
      <rect x="140" y="122" width="8" height="120" rx="4" fill="#ffffff" opacity="0.55" />
      <path d="M132 196h96v58a16 16 0 0 1-16 16h-64a16 16 0 0 1-16-16z" fill="#c4783a" />
      <rect x="118" y="300" width="124" height="64" rx="16" fill="#141311" />
      <circle cx="146" cy="332" r="11" fill="#6a8f62" />
      <circle cx="176" cy="332" r="11" fill="#c4783a" />
      <circle cx="206" cy="332" r="11" fill="#a34b32" />
      <circle cx="236" cy="332" r="11" fill="#6e8b90" />
      <circle cx="180" cy="382" r="4" fill="#8fd0a6" />
    </svg>
  )
}

export function DiffBlock({ diff }: { diff: string }) {
  return (
    <pre className="diff" aria-label="Proposed code diff">
      {diff.split('\n').map((line, index) => (
        <div key={`${index}-${line}`} className={`diff-${lineKind(line)}`}>
          {line || ' '}
        </div>
      ))}
    </pre>
  )
}

function lineKind(line: string): string {
  if (line.startsWith('+++') || line.startsWith('---')) return 'file'
  if (line.startsWith('@@')) return 'hunk'
  if (line.startsWith('+')) return 'add'
  if (line.startsWith('-')) return 'del'
  return 'ctx'
}

export function formatClock(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}
