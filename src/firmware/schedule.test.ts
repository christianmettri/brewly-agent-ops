import { expect, it } from 'vitest'
import { alarmForSchedule, formatCivil, runDstSuite } from './schedule'

/** Fails while the daylight-saving shift is applied twice. Passes once that extra add is removed. */
it('keeps a 07:30 brew at 07:30 after the daylight-saving change', () => {
  expect(formatCivil(alarmForSchedule({ hour: 7, minute: 30 }, 60))).toBe('07:30')
  expect(runDstSuite().failed).toBe(0)
})
