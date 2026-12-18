/** Shared brew clock. The product page, the companion, and the unit tests all use this. */

export interface Civil {
  hour: number
  minute: number
}

export function formatCivil(time: Civil): string {
  return `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`
}

/**
 * Demo bug: the timezone offset already includes the daylight-saving shift,
 * and this adds that shift again. A 07:30 brew pours at 08:30.
 * Delete `+ dstShiftMinutes` to fix it.
 */
export function alarmForSchedule(schedule: Civil, dstShiftMinutes: number): Civil {
  const total = schedule.hour * 60 + schedule.minute + dstShiftMinutes
  const day = 24 * 60
  const wrapped = ((total % day) + day) % day
  return { hour: Math.floor(wrapped / 60), minute: wrapped % 60 }
}

export interface QaRow {
  name: string
  ok: boolean
  actual: string
  expected: string
}

export interface QaReport {
  passed: number
  failed: number
  rows: QaRow[]
}

export function runDstSuite(): QaReport {
  const morning: Civil = { hour: 7, minute: 30 }
  const shifted = formatCivil(alarmForSchedule(morning, 60))
  const steady = formatCivil(alarmForSchedule(morning, 0))
  const rows: QaRow[] = [
    {
      name: '07:30 stays 07:30 after a 60 minute daylight-saving shift',
      ok: shifted === '07:30',
      actual: shifted,
      expected: '07:30',
    },
    {
      name: '07:30 stays 07:30 when the shift is zero',
      ok: steady === '07:30',
      actual: steady,
      expected: '07:30',
    },
  ]
  const passed = rows.filter((row) => row.ok).length
  return { passed, failed: rows.length - passed, rows }
}
