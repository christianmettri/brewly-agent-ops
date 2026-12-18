/** Shared brew clock. The product page, the companion, and the unit tests all use this. */

export interface Civil {
  hour: number
  minute: number
}

export function formatCivil(time: Civil): string {
  return `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`
}

/**
 * 1.2.1: the timezone offset already includes the daylight-saving shift,
 * so the schedule is stored as civil time and the shift is not added again.
 * A 07:30 brew pours at 07:30. `dstShiftMinutes` is kept for callers.
 */
export function alarmForSchedule(schedule: Civil, dstShiftMinutes: number): Civil {
  void dstShiftMinutes
  const total = schedule.hour * 60 + schedule.minute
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
