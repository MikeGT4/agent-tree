// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, test } from 'claude-code/testing'

import { GREETING_BLINK, GREETING_FROM, HOLIDAY_COLS, HOLIDAY_FULL, HOLIDAY_MS, HOLIDAY_ROWS, HOLIDAY_SMALL, THEMES, holidayAt, holidayColor, holidayLayout, holidayRows, newYearOf } from '../hooks/holiday.ts'
import type { Holiday } from '../hooks/holiday.ts'
import { introFrame } from '../hooks/intro-model.ts'
import { LOGO_EMPTY, LOGO_MAP, LOGO_SIZE } from '../hooks/logo.ts'
import { PALETTES } from '../hooks/looks.ts'
import { WORDS } from '../hooks/words.ts'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()
const ALL: Holiday[] = ['christmas', 'newyear', 'halloween', 'easter', 'advent1', 'advent2', 'advent3', 'advent4', 'nicholas', 'carnival', 'valentine']
const width = (row: readonly { text: string }[]) => row.reduce((n, run) => n + [...run.text].length, 0)

describe('Feiertage', () => {
  test('Zeiträume nach dem Datum des Rechners', () => {
    expect([at(2026, 12, 23), at(2026, 12, 24), at(2026, 12, 26), at(2026, 12, 27)].map(holidayAt)).toEqual(['advent4', 'christmas', 'christmas', undefined])
    expect([at(2026, 12, 30), at(2026, 12, 31), at(2027, 1, 1), at(2027, 1, 4)].map(holidayAt)).toEqual([undefined, 'newyear', undefined, undefined])
    expect([at(2027, 12, 31), at(2028, 1, 1)].map(holidayAt)).toEqual(['newyear', undefined])
    expect([at(2026, 10, 28), at(2026, 10, 29), at(2026, 10, 31), at(2026, 11, 1)].map(holidayAt)).toEqual([undefined, 'halloween', 'halloween', undefined])
  })

  test('Advent ab dem jeweiligen Sonntag, Nikolaus geht vor', () => {
    expect([at(2026, 11, 28), at(2026, 11, 29), at(2026, 12, 5), at(2026, 12, 6), at(2026, 12, 7)].map(holidayAt)).toEqual([undefined, 'advent1', 'advent1', 'nicholas', 'advent2'])
    expect([at(2026, 12, 13), at(2026, 12, 19), at(2026, 12, 20), at(2026, 12, 23)].map(holidayAt)).toEqual(['advent3', 'advent3', 'advent4', 'advent4'])
    expect([at(2028, 12, 17), at(2028, 12, 23), at(2028, 12, 24)].map(holidayAt)).toEqual(['advent3', 'advent3', 'christmas'])
  })

  test('Ostern von Palmsonntag bis Mittwoch danach, Fastnacht von Weiberfastnacht bis Aschermittwoch, Valentinstag', () => {
    expect([at(2027, 3, 20), at(2027, 3, 21), at(2027, 3, 28), at(2027, 3, 31), at(2027, 4, 1)].map(holidayAt)).toEqual([undefined, 'easter', 'easter', 'easter', undefined])
    expect([at(2026, 3, 29), at(2026, 4, 8), at(2026, 4, 9)].map(holidayAt)).toEqual(['easter', 'easter', undefined])
    expect([at(2027, 2, 3), at(2027, 2, 4), at(2027, 2, 10), at(2027, 2, 11)].map(holidayAt)).toEqual([undefined, 'carnival', 'carnival', undefined])
    expect([at(2027, 2, 13), at(2027, 2, 14), at(2027, 2, 15)].map(holidayAt)).toEqual([undefined, 'valentine', undefined])
  })

  test('Neujahr grüßt mit dem kommenden Jahr', () => {
    expect(newYearOf(at(2026, 12, 31))).toBe(2027)
    expect(newYearOf(at(2027, 1, 1))).toBe(2027)
    expect(WORDS.de.holidayGreeting('newyear', 2027)).toBe('Frohes neues Jahr 2027!')
    expect(WORDS.en.holidayGreeting('christmas', 2027)).toBe('Merry Christmas!')
    expect(WORDS.de.holidayGreeting('advent2', 2027)).toBe('Einen schönen 2. Advent!')
    expect(WORDS.en.holidayGreeting('carnival', 2027)).toBe('Happy Carnival!')
  })

  test('jedes Fest hat sein eigenes Logo, aufgebaut bis eine Sekunde', () => {
    for (const holiday of ALL) {
      const { map } = THEMES[holiday]
      expect(map.length).toBe(LOGO_SIZE)
      for (const line of map) expect([...line].length).toBe(LOGO_SIZE)
      expect(map.some((line, r) => line !== LOGO_MAP[r])).toBe(true)
      let drawn = 0
      map.forEach((line, r) => [...line].forEach((kind, c) => {
        if (kind !== '.' && holidayColor(holiday, c + 4, r + 2, 1100) !== LOGO_EMPTY) drawn++
      }))
      expect(drawn).toBe(map.join('').replace(/\./g, '').length)
    }
  })

  test('im Advent brennen so viele Kerzen, wie Sonntage vergangen sind', () => {
    const flames = (holiday: Holiday) => Array.from({ length: HOLIDAY_COLS }, (_, x) => holidayColor(holiday, x, 0, 3000)).filter(c => c !== LOGO_EMPTY).length
    expect((['advent1', 'advent2', 'advent3', 'advent4'] as const).map(flames)).toEqual([1, 2, 3, 4])
  })

  test('vor einer Sekunde kein Schmuck, danach erscheint er', () => {
    for (const holiday of ALL) {
      const lit = (ms: number) => {
        let n = 0
        for (let y = 0; y < HOLIDAY_ROWS; y++) for (let x = 0; x < HOLIDAY_COLS; x++) {
          const inLogo = x >= 4 && x < 4 + LOGO_SIZE && y >= 2 && y < 2 + LOGO_SIZE
          if (!inLogo && holidayColor(holiday, x, y, ms) !== LOGO_EMPTY) n++
        }
        return n
      }
      expect(lit(900)).toBe(0)
      expect(lit(HOLIDAY_MS - 1)).toBeGreaterThan(5)
    }
    expect(holidayColor('christmas', 10, 0, 2500)).toBe('#F2C14E')
  })

  test('Fläche in zwei Größen, jede Zeile so breit wie die Leiste', () => {
    expect(holidayLayout(90, 40)).toBe(HOLIDAY_FULL)
    expect(holidayLayout(60, 30)).toBe(HOLIDAY_SMALL)
    expect(holidayLayout(40, 30)).toBeUndefined()
    for (const [cols, rows, layout] of [[90, 40, HOLIDAY_FULL], [50, 20, HOLIDAY_SMALL]] as const) {
      for (const row of holidayRows('easter', 2500, layout, cols, rows)) expect(width(row)).toBe(cols)
    }
  })

  test('der Gruß tippt sich ab 1,8 s im Rahmen ein, blinkt und steht bis 5 s', () => {
    const look = { palette: PALETTES.original, lang: 'de' as const, info: {}, holiday: 'halloween' as const, year: 2027 }
    expect(HOLIDAY_MS).toBe(5000)
    expect(introFrame(90, 60, 1500, look)?.greeting?.text).toBe('')
    expect(introFrame(90, 60, 2800, look)?.greeting?.text).toBe('☾  Fröhliches Halloween!  ☾')
    expect(introFrame(90, 60, 2800, look)?.greeting?.width).toBe(31)
    expect(introFrame(90, 60, 4900, look)?.greeting?.text).toBe('☾  Fröhliches Halloween!  ☾')
    expect(introFrame(90, 60, HOLIDAY_MS, look)).toBeUndefined()
    const lit = (ms: number) => introFrame(90, 60, ms, look)?.greeting?.lit
    expect([GREETING_FROM, GREETING_FROM + GREETING_BLINK, GREETING_FROM + 2 * GREETING_BLINK].map(lit)).toEqual([true, false, true])
    expect(introFrame(40, 30, 2800, look)?.greeting?.text).toContain('Fröhliches Halloween!')
    const en = { ...look, lang: 'en' as const, holiday: 'advent4' as const }
    expect(introFrame(40, 30, 3200, en)?.greeting?.text).toBe('❄  Happy fourth Sunday of Advent!  ❄')
    expect(introFrame(40, 30, 3200, en)?.greeting?.width).toBe(40)
  })

  test('in einer niedrigen Leiste weichen die Infozeilen der Szene, der Gruß bleibt', () => {
    const info = { model: 'Opus 5.5', effort: 'High', advisor: 'Opus', subAgents: 'Opus', limits: 'Woche 52 %' }
    const look = { palette: PALETTES.original, lang: 'de' as const, info, holiday: 'advent3' as const, year: 2027 }
    const lit = (frame: ReturnType<typeof introFrame>) => (frame?.rows ?? []).flat().filter(run => run.color === '#3FA46A').length
    expect(introFrame(66, 22, 2900, look)?.greeting?.text).toBe('❄  Einen schönen 3. Advent!  ❄')
    for (const height of [23, 24, 25, 26]) {
      const frame = introFrame(66, height, 2900, look)
      expect(frame?.greeting?.text).toBe('❄  Einen schönen 3. Advent!  ❄')
      expect(frame?.rows.length).toBeGreaterThanOrEqual(HOLIDAY_SMALL.height)
      expect(lit(frame)).toBeGreaterThan(0)
    }
    expect(introFrame(66, 40, 2900, look)?.lines.filter(Boolean).length).toBe(4)
    expect(introFrame(66, 24, 2900, look)?.lines.filter(Boolean).length).toBeLessThan(4)
  })
})
