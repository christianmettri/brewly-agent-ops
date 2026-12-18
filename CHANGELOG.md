# Changelog

## 1.2.1

Scheduled brews keep their civil time after a daylight-saving change. Firmware 1.2.0 added the one-hour shift on top of a timezone offset that already included it, so a 07:30 brew poured at 08:30. 1.2.1 stores the schedule as local time and applies that offset once.
