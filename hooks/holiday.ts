// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { LOGO_COLORS, LOGO_EMPTY, LOGO_FLASH, LOGO_SIZE, cellTime } from './logo.ts'
import type { LogoLayout, LogoRun } from './logo.ts'

export type Holiday = 'christmas' | 'newyear' | 'halloween' | 'easter' | 'advent1' | 'advent2' | 'advent3' | 'advent4' | 'nicholas' | 'carnival' | 'valentine'

export const HOLIDAY_COLS = 21
export const HOLIDAY_ROWS = 17
export const HOLIDAY_MS = 7000
export const GREETING_BLINK = 400
export const GREETING_FROM = 1800
export const GREETING_STEP = 35
const LOGO_X = 4
const LOGO_Y = 2
const FLASH_MS = 80
const GOLD = '#F2C14E'
const SNOW = '#F4F4FC'
const GROUND = '#C9D2E6'
const ORANGE = LOGO_COLORS.O ?? '#E6845D'
const GREY = LOGO_COLORS.G ?? '#8E8E9A'
const BLUE = LOGO_COLORS.B ?? '#7CAAE8'
const GREEN = LOGO_COLORS.N ?? '#7BE396'
const RED = '#E5484D'
const PINK = '#F28AA8'

export const HOLIDAY_FULL: LogoLayout = { cell: 3, pitch: 4, glyphs: ['█', '▀'], width: HOLIDAY_COLS * 4 - 1, height: HOLIDAY_ROWS * 2 }
export const HOLIDAY_SMALL: LogoLayout = { cell: 1, pitch: 2, glyphs: ['▀'], width: HOLIDAY_COLS * 2 - 1, height: HOLIDAY_ROWS }

export function holidayLayout(cols: number, rows: number): LogoLayout | undefined {
  if (cols >= HOLIDAY_FULL.width && rows >= HOLIDAY_FULL.height) return HOLIDAY_FULL
  if (cols >= HOLIDAY_SMALL.width && rows >= HOLIDAY_SMALL.height) return HOLIDAY_SMALL
  return undefined
}

function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { month, day }
}

const DAY_MS = 86_400_000

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month - 1, day) / DAY_MS)
}

function weekday(dayNo: number): number {
  return new Date(dayNo * DAY_MS).getUTCDay()
}

const ADVENTS = ['advent1', 'advent2', 'advent3', 'advent4'] as const

function adventOf(year: number, today: number): Holiday | undefined {
  const christmasEve = dayNumber(year, 12, 24)
  const fourth = christmasEve - weekday(christmasEve)
  if (today >= christmasEve) return undefined
  for (let n = 3; n >= 0; n--) if (today >= fourth - 7 * (3 - n)) return ADVENTS[n]
  return undefined
}

export function holidayAt(epochMs: number): Holiday | undefined {
  const date = new Date(epochMs)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const today = dayNumber(year, month, day)
  if (month === 12 && day >= 24 && day <= 26) return 'christmas'
  if (month === 12 && day === 31) return 'newyear'
  if (month === 12 && day === 6) return 'nicholas'
  if (month === 11 || month === 12) {
    const advent = adventOf(year, today)
    if (advent) return advent
  }
  if (month === 10 && day >= 29) return 'halloween'
  if (month === 2 && day === 14) return 'valentine'
  const easter = easterSunday(year)
  const offset = today - dayNumber(year, easter.month, easter.day)
  if (offset >= -52 && offset <= -46) return 'carnival'
  if (offset >= -7 && offset <= 3) return 'easter'
  return undefined
}

export function newYearOf(epochMs: number): number {
  const date = new Date(epochMs)
  return date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear()
}

type Spot = readonly [x: number, y: number, color: string, from: number]
type Mark = readonly [x: number, y: number, kind: string, from: number]
type Field = Map<string, string>

const spot = (x: number, y: number) => `${x},${y}`

const KINDS: Readonly<Record<string, string>> = {
  O: ORANGE, G: GREY, B: BLUE, N: GREEN, R: RED, W: SNOW, Y: GOLD, P: PINK,
  T: '#3FA46A', L: '#A97BE0', S: GROUND, K: '#14141C',
}
const LIGHTS = [RED, GOLD, BLUE, SNOW, GREEN]
const SPARKS = [GOLD, ORANGE, BLUE, GREEN, PINK, SNOW]

function kindColor(kind: string, x: number, y: number, ms: number): string {
  if (kind === 'F') return Math.floor(ms / 150 + x) % 3 ? GOLD : ORANGE
  if (kind === 'J') return Math.floor(ms / 130 + x * 2) % 4 ? GOLD : ORANGE
  if (kind === 'I') return LIGHTS[(Math.floor(ms / 300) + x + y) % LIGHTS.length] ?? GOLD
  if (kind === 'Z') return SPARKS[(Math.floor(ms / 120) + 3 * x + 5 * y) % SPARKS.length] ?? GOLD
  if (kind === 'C') return SPARKS[(x + 2 * y) % SPARKS.length] ?? GOLD
  return KINDS[kind] ?? LOGO_EMPTY
}

function markColor(kind: string, x: number, y: number, ms: number, from: number): string | undefined {
  if (ms < from) return undefined
  return ms < from + FLASH_MS ? LOGO_FLASH : kindColor(kind, x, y, ms)
}

function themeTime(r: number, c: number): number {
  if (r === 0) return 960
  if (r === LOGO_SIZE - 1) return 1000
  return cellTime(r, c)
}

function flashIn(field: Field, spots: readonly Spot[], ms: number): void {
  for (const [x, y, color, from] of spots) if (ms >= from) field.set(spot(x, y), ms < from + FLASH_MS ? LOGO_FLASH : color)
}

function falling(field: Field, flakes: readonly (readonly [x: number, endY: number, from: number])[], ms: number, color = SNOW, pace = 70): void {
  for (const [x, endY, from] of flakes) {
    if (ms < from) continue
    const y = Math.min(endY, -1 + Math.floor((ms - from) / pace))
    if (y >= 0) field.set(spot(x, y), color)
  }
}

function snowfall(ms: number): Field {
  const field: Field = new Map()
  falling(field, [[1, 2, 1000], [19, 1, 1060], [3, 6, 1120], [17, 4, 1180], [0, 9, 1240], [20, 7, 1300], [2, 12, 1360], [18, 10, 1420], [1, 14, 1480], [19, 13, 1540]], ms)
  flashIn(field, Array.from({ length: HOLIDAY_COLS }, (_, x): Spot => [x, 16, GROUND, 1500 + 35 * Math.abs(x - 10)]), ms)
  return field
}

function rockets(ms: number): Field {
  const field: Field = new Map()
  const launches: Spot[] = [[2, 4, ORANGE, 1000], [18, 3, BLUE, 1250], [18, 12, GOLD, 1500], [2, 12, GREEN, 1750]]
  for (const [cx, cy, color, from] of launches) {
    const flight = 30 * (16 - cy)
    if (ms >= from && ms < from + flight) {
      field.set(spot(cx, 16 - Math.floor((ms - from) / 30)), GREY)
      continue
    }
    const burst = from + flight
    if (ms < burst) continue
    const sparks: Spot[] = [[cx, cy, color, burst]]
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) sparks.push([cx + dx, cy + dy, color, burst + 60])
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) sparks.push([cx + dx, cy + dy, color, burst + 130])
    flashIn(field, sparks.filter(([x, y]) => x >= 0 && x < HOLIDAY_COLS && y >= 0 && y < HOLIDAY_ROWS), ms)
  }
  return field
}

function bats(ms: number): Field {
  const field: Field = new Map()
  for (const [targetX, y, from] of [[17, 1, 1000], [18, 6, 1200], [17, 10, 1400], [0, 8, 1600]] as const) {
    if (ms < from) continue
    const travelled = Math.floor((ms - from) / 60)
    const x = targetX > 10 ? Math.max(targetX, 23 - travelled) : Math.min(targetX, -3 + travelled)
    const shape = Math.floor(ms / 140 + y) % 2 === 0 ? [[0, 0], [1, 1], [2, 0]] : [[0, 1], [1, 0], [2, 1]]
    for (const [dx, dy] of shape) if (x + (dx ?? 0) >= 0 && x + (dx ?? 0) < HOLIDAY_COLS) field.set(spot(x + (dx ?? 0), y + (dy ?? 0)), GREY)
  }
  flashIn(field, [[1, 0, GOLD, 1100], [2, 0, GOLD, 1140], [0, 1, GOLD, 1180], [0, 2, GOLD, 1220], [1, 3, GOLD, 1260], [2, 3, GOLD, 1300]], ms)
  return field
}

const CONFETTI = [ORANGE, BLUE, GREEN, GOLD, PINK]

function confetti(ms: number): Field {
  const field: Field = new Map()
  const pieces = [[0, 3, 1000], [2, 7, 1060], [1, 12, 1120], [3, 15, 1180], [18, 2, 1030], [20, 6, 1090], [19, 11, 1150],
    [17, 15, 1210], [1, 1, 1300], [19, 0, 1330], [0, 16, 1400], [20, 16, 1430], [6, 16, 1560], [14, 16, 1620]] as const
  pieces.forEach(([x, endY, from], i) => falling(field, [[x, endY, from]], ms, CONFETTI[i % CONFETTI.length] ?? GOLD, 55))
  return field
}

function hearts(ms: number): Field {
  const field: Field = new Map()
  const shape = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]] as const
  for (const [left, top, color, from] of [[0, 12, RED, 1000], [18, 9, PINK, 1250], [1, 4, PINK, 1500], [17, 1, RED, 1750]] as const) {
    if (ms < from) continue
    const y0 = Math.max(top, 17 - Math.floor((ms - from) / 45))
    const beat = ms > from + 900 && Math.floor(ms / 260) % 2 === 0
    for (const [dx, dy] of shape) if (y0 + dy < HOLIDAY_ROWS) field.set(spot(left + dx, y0 + dy), beat && dx === 0 && dy === 0 ? SNOW : color)
  }
  return field
}

function meadow(ms: number): Field {
  const field: Field = new Map()
  const grass: Spot[] = Array.from({ length: HOLIDAY_COLS }, (_, x) => [x, 16, GREEN, 1000 + 30 * x])
  const flowers: Spot[] = [[1, 15, GREEN, 2050], [1, 14, GREEN, 2100], [1, 13, GOLD, 2150], [0, 13, GOLD, 2200], [2, 13, GOLD, 2200], [1, 12, GOLD, 2200],
    [19, 15, GREEN, 2150], [19, 14, PINK, 2200], [18, 14, PINK, 2250], [20, 14, PINK, 2250], [19, 13, PINK, 2250]]
  flashIn(field, [...grass, ...flowers], ms)
  return field
}

function above(lines: readonly string[], from: number): Mark[] {
  const marks: Mark[] = []
  lines.forEach((line, dy) => {
    ;[...line].forEach((kind, dx) => {
      if (kind !== '.') marks.push([LOGO_X + dx, dy, kind, from + 70 * dy + 20 * Math.abs(dx - 6)])
    })
  })
  return marks
}

export type HolidayTheme = { map: readonly string[]; marks: readonly Mark[]; scene: (ms: number) => Field; sign: string; color: string }

function adventTheme(candles: number): HolidayTheme {
  const flames = [0, 1, 2, 3].map(i => (i < candles ? 'F' : '.'))
  return {
    map: ['...R.R.R.R...', '...TRTTTRT...', '...TTTTTTT...', '......T......', '..TTTTTTTTT..', '.WWW.WWW.WWW.', '.BBB.BBB.NNN.',
      '.BBB.BBB.NNN.', '..TTTTTTTTT..', '......T......', '....OOOOO....', '....OOOOO....', '.............'],
    marks: above([`...${flames.join('.')}...`, '...R.R.R.R...'], 1150),
    scene: snowfall,
    sign: '❄',
    color: RED,
  }
}

export const THEMES: Readonly<Record<Holiday, HolidayTheme>> = {
  advent1: adventTheme(1),
  advent2: adventTheme(2),
  advent3: adventTheme(3),
  advent4: adventTheme(4),
  nicholas: {
    map: ['...RRRRRR....', '..WWWWWWWWW..', '....OOOOO....', '......G......', '..YYYYYYYYY..', '.RRR.BBB.NNN.', '.RYR.BYB.NYN.',
      '.RRR.BBB.NNN.', '..YYYYYYYYY..', '......G......', '....OOOOO....', '....OOOOO....', '.............'],
    marks: above(['..........W..', '.....RRRRR...'], 1100),
    scene: snowfall,
    sign: '❄',
    color: RED,
  },
  christmas: {
    map: ['......Y......', '....RRYRR....', '....RRYRR....', '......T......', '..TITITITIT..', '.RRR.YYY.SSS.', '.RYR.YRY.SRS.',
      '.RRR.YYY.SSS.', '..TITITITIT..', '......T......', '....TTYTT....', '....TTYTT....', '.............'],
    marks: above(['......Y......', '.....YYY.....'], 1100),
    scene: snowfall,
    sign: '❄',
    color: RED,
  },
  newyear: {
    map: ['.............', '....YYYYY....', '....YYYYY....', '......Y......', '..YYYYYYYYY..', '.ZZZ.ZZZ.ZZZ.', '.ZZZ.ZZZ.ZZZ.',
      '.ZZZ.ZZZ.ZZZ.', '..YYYYYYYYY..', '......Y......', '....YYYYY....', '....YYYYY....', '.............'],
    marks: above(['...Z.....Z...', '.....Z.Z.....'], 1100),
    scene: rockets,
    sign: '✦',
    color: GOLD,
  },
  carnival: {
    map: ['....RRYBB....', '...YYYYYYY...', '....OOOOO....', '......G......', '..CCCCCCCCC..', '.RYR.BWB.NPN.', '.YRY.WBW.PNP.',
      '.RYR.BWB.NPN.', '..CCCCCCCCC..', '......G......', '....OOOOO....', '....OOOOO....', '.............'],
    marks: [...above(['..Y.......Y..', '...R.....B...'], 1100), [LOGO_X + 6, 0, 'Y', 1300]],
    scene: confetti,
    sign: '✦',
    color: ORANGE,
  },
  valentine: {
    map: ['.....R.R.....', '....RRRRR....', '.....RRR.....', '......R......', '..PPPPPPPPP..', '.PPP.RRR.PPP.', '.PPP.RRR.PPP.',
      '.PPP.RRR.PPP.', '..PPPPPPPPP..', '.....P.P.....', '....RRRRR....', '.....RRR.....', '......R......'],
    marks: [],
    scene: hearts,
    sign: '♥',
    color: RED,
  },
  easter: {
    map: ['.....W.W.....', '....WWWWW....', '....WKPKW....', '......N......', '..NNNNNNNNN..', '.BBB.PPP.YYY.', '.YYY.BBB.PPP.',
      '.BBB.PPP.YYY.', '..NNNNNNNNN..', '......N......', '....OOOOO....', '....OOOOO....', '.............'],
    marks: above(['.....W.W.....', '.....P.P.....'], 1100),
    scene: meadow,
    sign: '✿',
    color: GREEN,
  },
  halloween: {
    map: ['......T......', '....OJOJO....', '....OJJJO....', '......G......', '..GGGGGGGGG..', '.WWW.LLL.NNN.', '.KWK.LKL.NKN.',
      '.W.W.LLL.NNN.', '..GGGGGGGGG..', '......G......', '....OOOOO....', '....OJOJO....', '.............'],
    marks: [],
    scene: bats,
    sign: '☾',
    color: ORANGE,
  },
}

export function holidayField(holiday: Holiday, ms: number): Field {
  const theme = THEMES[holiday]
  const field = theme.scene(ms)
  theme.map.forEach((line, r) => {
    ;[...line].forEach((kind, c) => {
      if (kind === '.') return
      const color = markColor(kind, c, r, ms, themeTime(r, c))
      if (color) field.set(spot(LOGO_X + c, LOGO_Y + r), color)
    })
  })
  for (const [x, y, kind, from] of theme.marks) {
    const color = markColor(kind, x, y, ms, from)
    if (color && x >= 0 && x < HOLIDAY_COLS && y >= 0 && y < HOLIDAY_ROWS) field.set(spot(x, y), color)
  }
  return field
}

export function holidayColor(holiday: Holiday, x: number, y: number, ms: number, field: Field = holidayField(holiday, ms)): string {
  return field.get(spot(x, y)) ?? LOGO_EMPTY
}

function joined(runs: readonly LogoRun[]): LogoRun[] {
  const out: LogoRun[] = []
  for (const run of runs) {
    if (!run.text) continue
    const last = out[out.length - 1]
    if (last && last.color === run.color) last.text += run.text
    else out.push(run.color ? { text: run.text, color: run.color } : { text: run.text })
  }
  return out
}

export function holidayRows(holiday: Holiday, ms: number, layout: LogoLayout, cols: number, rows: number): LogoRun[][] {
  const field = holidayField(holiday, ms)
  const left = Math.max(0, Math.floor((cols - layout.width) / 2))
  const top = Math.max(0, Math.floor((rows - layout.height) / 2))
  const span = layout.glyphs.length
  return Array.from({ length: rows }, (_, line) => {
    const inside = line - top
    const y = Math.floor(inside / span)
    if (inside < 0 || y >= HOLIDAY_ROWS) return [{ text: ' '.repeat(cols) }]
    const glyph = layout.glyphs[inside % span] ?? '▀'
    const runs: LogoRun[] = [{ text: ' '.repeat(left) }]
    for (let x = 0; x < HOLIDAY_COLS; x++) {
      if (x > 0) runs.push({ text: ' '.repeat(layout.pitch - layout.cell) })
      runs.push({ text: glyph.repeat(layout.cell), color: holidayColor(holiday, x, y, ms, field) })
    }
    runs.push({ text: ' '.repeat(Math.max(0, cols - left - layout.width)) })
    return joined(runs)
  })
}
