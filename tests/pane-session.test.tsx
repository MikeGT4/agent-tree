// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { DEFAULT_LOOK, LOOK_OPTIONS, PALETTES } from '../hooks/looks.ts'
import { VERSION } from '../hooks/news.ts'
import { de, engine, oneAgent, pane, screen, startSession, steer, step } from './pane-kit.ts'

describe('Fast Mode per Knopf', () => {
  test('der Knopf zeigt den Stand aus Claude Codes Einstellungsmenü und liegt auf der Taste f', de, async ($, on) => {
    engine(on, [], { fast: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const button = await ui.find({ key: 'fast:toggle' })
    expect(button?.props.label).toBe('↯ Fast Mode: aus')
    expect(button?.props.hotkey).toBe('f')
    await ui.unmount()
  })

  test('ist der Fast Mode beim Start an, steht der Knopf auf an', de, async ($, on) => {
    engine(on, [], { fast: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: an')
    await ui.unmount()
  })

  test('ohne Fast-Mode-Zeile in Claude Code zeigt die Leiste keinen Knopf', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await ui.find({ key: 'fast:toggle' })).toBeUndefined()
    await ui.unmount()
  })

  test('der Knopf schaltet den Fast Mode über /fast ein und wieder aus', de, async ($, on) => {
    const seen = engine(on, [], { fast: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'fast:toggle' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.commands.at(-1)).toEqual({ command: 'fast', args: 'on' })
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: an')
    await ui.press({ key: 'fast:toggle' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.commands.at(-1)).toEqual({ command: 'fast', args: 'off' })
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: aus')
    expect(seen.toasts.join(' ')).not.toMatch(/Fast Mode/)
    await ui.unmount()
  })

  test('stellt Claude Code nicht um, bleibt der Knopf beim alten Stand und eine Meldung erscheint', de, async ($, on) => {
    const seen = engine(on, [], { fast: false, fastFails: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'fast:toggle' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.commands.at(-1)).toEqual({ command: 'fast', args: 'on' })
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: aus')
    expect(seen.toasts.join(' ')).toMatch(/Claude Code hat den Fast Mode nicht umgestellt/)
    await ui.unmount()
  })

  test('lehnt Claude Code den Befehl /fast ab, erscheint eine Meldung', de, async ($, on) => {
    const seen = engine(on, [], { fast: false, command: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'fast:toggle' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.toasts.join(' ')).toMatch(/\/fast ist in dieser Sitzung nicht verfügbar/)
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: aus')
    await ui.unmount()
  })

  test('ein Umschalten von Hand kommt beim nächsten Zug in der Leiste an', de, async ($, on) => {
    const seen = engine(on, [], { fast: false })
    await oneAgent($)
    for (const row of seen.rows) row.value = true
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: an')
    await ui.unmount()
  })

  test('ein getipptes /fast lässt das Mod unberührt, der Knopf folgt mit dem nächsten Zug', de, async ($, on) => {
    engine(on, [], { fast: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await $.command.run({ command: 'fast', args: 'on', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: aus')
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: an')
    await ui.unmount()
  })

  test('verschwindet die Zeile aus dem Einstellungsmenü, verschwindet der Knopf', de, async ($, on) => {
    const seen = engine(on, [], { fast: true })
    await oneAgent($)
    seen.rows.length = 0
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect(await ui.find({ key: 'fast:toggle' })).toBeUndefined()
    await ui.unmount()
  })

  test('auf Englisch heißt der Stand on und off', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on, [], { fast: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast mode: off')
    await ui.press({ key: 'fast:toggle' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast mode: on')
    await ui.unmount()
  })

  test('die Hilfe führt die Taste f, sobald es den Knopf gibt', de, async ($, on) => {
    engine(on, [], { fast: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    expect(await screen(ui)).toContain('f: Fast Mode')
    await ui.unmount()
  })

  test('die Hilfe nennt die eigene Version, das Neue und das Kennzeichen des Code Mode', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain(`Zuletzt neu, Stand ${VERSION}`)
    expect(text).toContain('Prompt-Cache und Auto-Compact im Blick')
    expect(text).toContain('„CODE MODE“ im Titel: die Sitzung läuft im Code Mode.')
    await ui.unmount()
  })

  test('die Stern-Bitte kommt in den ersten zwei Sitzungen ohne Kreuz, dann in jeder vierten mit Kreuz, bis man sie wegklickt', de, async ($, on) => {
    engine(on)
    const help = async () => {
      await startSession($)
      const ui = await $.ui.mount(pane(90, 400))
      await ui.press({ key: 'tab:help' })
      await ui.redraw()
      return { ui, text: await screen(ui), off: await ui.find({ key: 'star:off' }) }
    }
    for (let i = 1; i <= 2; i++) {
      const { ui, text, off } = await help()
      expect(text).toContain('Stern auf GitHub')
      expect(off).toBeUndefined()
      await ui.unmount()
    }
    {
      const { ui, text } = await help()
      expect(text).not.toContain('Stern auf GitHub')
      await ui.unmount()
    }
    const fourth = await help()
    expect(fourth.text).toContain('Stern auf GitHub')
    expect(fourth.off).toBeDefined()
    await fourth.ui.press({ key: 'star:off' })
    await fourth.ui.redraw()
    expect(await screen(fourth.ui)).not.toContain('Stern auf GitHub')
    await fourth.ui.unmount()
    for (let i = 1; i <= 7; i++) await startSession($)
    const later = await help()
    expect(later.text).not.toContain('Stern auf GitHub')
    await later.ui.unmount()
  })

  test('passt der Inhalt nicht ins Fenster, steht rechts ein Scrollbalken', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(50, 10))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const bar = await ui.find({ key: 'scrollbar' })
    expect(bar?.props.height).toBe(10)
    expect(bar?.props.left).toBe(49)
    expect(await screen(ui)).toContain('┃')
    await ui.unmount()
  })

  test('passt alles ins Fenster, gibt es keinen Scrollbalken', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90, 400))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    expect(await ui.find({ key: 'scrollbar' })).toBeUndefined()
    await ui.unmount()
  })

  test('ohne den Knopf führt die Hilfe die Taste f nicht', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    expect(await screen(ui)).not.toContain('f: Fast Mode')
    await ui.unmount()
  })

  test('nach /clear bleibt der Knopf mit seinem Stand stehen', de, async ($, on) => {
    engine(on, [], { fast: true })
    await oneAgent($)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'fast:toggle' }))?.props.label).toBe('↯ Fast Mode: an')
    await ui.unmount()
  })
})

describe('Aussehen in der Leiste', () => {
  const command = ($: Engine, args: string) =>
    $.command.run({ command: 'agent-tree', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })

  async function openLook($: Engine, columns = 90) {
    const ui = await $.ui.mount(pane(columns))
    await ui.press({ key: 'look:open' })
    await ui.redraw()
    return ui
  }

  test('der Knopf Aussehen hat die Taste a und öffnet alle Möglichkeiten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'look:open' }))?.props.hotkey).toBe('a')
    await ui.press({ key: 'look:open' })
    await ui.redraw()
    for (const row of ['style', 'colors', 'light'] as const) {
      for (const id of LOOK_OPTIONS[row]) expect(await ui.find({ key: `look:${row}:${id}` })).toBeDefined()
    }
    expect((await ui.find({ key: 'look:style:line' }))?.props.variant).toBe('primary')
    expect(await ui.find({ key: 'look:default' })).toBeDefined()
    expect((await ui.find({ key: 'look:close' }))?.props.hotkey).toBe('x')
    await ui.press({ key: 'look:close' })
    await ui.redraw()
    expect(await ui.find({ key: 'look:style:line' })).toBeUndefined()
    await ui.unmount()
  })

  test('ein Stil wirkt sofort und wird gespeichert', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openLook($)
    await ui.press({ key: 'look:style:braille' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/⡏/)
    expect(text).toMatch(/⣿/)
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { ...DEFAULT_LOOK, style: 'braille' } })
    await ui.unmount()
  })

  test('ein Farbschema färbt mit seinen Werten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openLook($)
    await ui.press({ key: 'look:colors:light' })
    await ui.redraw()
    expect(await screen(ui)).toContain(PALETTES.light.agent)
    expect(await screen(ui)).not.toContain(PALETTES.original.agent)
    await ui.unmount()
  })

  test('Teile lassen sich aus- und wieder einblenden, die Wahl wird gespeichert', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits: [], promptCache: { ttl: '1h', expiresAt: Date.now() + 1_800_000 }, changed: ['context', 'promptCache'] } as never)
    const ui = await openLook($)
    for (const part of ['cache', 'local', 'log', 'limits']) expect((await ui.find({ key: `lookpart:${part}` }))?.props.variant).toBe('primary')
    expect(await screen(ui)).toMatch(/Prompt-Cache/)
    await ui.press({ key: 'lookpart:cache' })
    await ui.press({ key: 'lookpart:log' })
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/warm, noch/)
    expect(await screen(ui)).not.toMatch(/Sitzungsprotokoll/)
    expect(await screen(ui)).not.toContain('┄▶')
    expect((await ui.find({ key: 'lookpart:cache' }))?.props.variant).toBeUndefined()
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { ...DEFAULT_LOOK, hidden: ['cache', 'log'] } })
    await ui.press({ key: 'lookpart:cache' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Prompt-Cache/)
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { ...DEFAULT_LOOK, hidden: ['log'] } })
    await ui.unmount()
  })

  test('ausgeblendete Teile bleiben beim nächsten Start aus', de, async ($, on) => {
    engine(on, [], {}, { look: { ...DEFAULT_LOOK, hidden: ['cache', 'log'] } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).not.toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('im hellen Farbthema hat die Leiste ein eigenes Aussehen, das dunkle bleibt', de, async ($, on) => {
    const seen = engine(on, [], { theme: 'light' }, { look: { ...DEFAULT_LOOK, colors: 'retro' } })
    await oneAgent($)
    const ui = await openLook($)
    expect(await screen(ui)).toContain('helle Farbthema')
    expect(await screen(ui)).toContain(PALETTES.retro.agent)
    await ui.press({ key: 'look:colors:light' })
    await ui.redraw()
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look:light', value: { ...DEFAULT_LOOK, colors: 'light' } })
    expect(seen.stored.look).toEqual({ ...DEFAULT_LOOK, colors: 'retro' })
    await ui.unmount()
  })

  test('im dunklen Farbthema gilt das dunkle Aussehen, nicht das helle', de, async ($, on) => {
    engine(on, [], { theme: 'dark' }, { look: { ...DEFAULT_LOOK, colors: 'retro' }, 'look:light': { ...DEFAULT_LOOK, colors: 'light' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toContain(PALETTES.retro.agent)
    await ui.unmount()
  })

  test('steht das Farbthema auf auto, gilt ein gemeinsames Aussehen ohne Hinweis', de, async ($, on) => {
    const seen = engine(on, [], { theme: 'auto' })
    await oneAgent($)
    const ui = await openLook($)
    expect(await screen(ui)).not.toContain('Farbthema')
    await ui.press({ key: 'look:colors:mono' })
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { ...DEFAULT_LOOK, colors: 'mono' } })
    await ui.unmount()
  })

  test('lässt sich eine Einstellung nicht speichern, sagt die Leiste das einmal', de, async ($, on) => {
    const seen = engine(on, [], { storeSet: true })
    await oneAgent($)
    const ui = await openLook($)
    await ui.press({ key: 'look:style:hud' })
    await ui.press({ key: 'look:colors:mono' })
    await ui.redraw()
    expect(seen.toasts.filter(t => t.includes('nicht speichern'))).toHaveLength(1)
    expect(await screen(ui)).toContain(PALETTES.mono.agent)
    await ui.unmount()
  })

  test('eine gespeicherte Wahl gilt beim Start', de, async ($, on) => {
    engine(on, [], {}, { look: { style: 'ascii', colors: 'retro' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toContain(PALETTES.retro.agent)
    expect(text).toMatch(/#{5}/)
    await ui.unmount()
  })

  test('zurück auf Standard setzt alles zurück', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openLook($)
    await ui.press({ key: 'look:style:hud' })
    await ui.press({ key: 'look:colors:mono' })
    await ui.press({ key: 'look:default' })
    await ui.redraw()
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: DEFAULT_LOOK })
    expect(await screen(ui)).toContain(PALETTES.original.agent)
    await ui.unmount()
  })

  test('der Befehl stellt Stil, Farben und Licht um', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    expect((await command($, 'stil braille')).text).toMatch(/Braille/)
    expect((await command($, 'farben retro')).text).toMatch(/Retro/)
    expect((await command($, 'licht gold')).text).toMatch(/Gold/)
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { style: 'braille', colors: 'retro', light: 'gold' } })
  })

  test('ein unbekannter Name nennt die Möglichkeiten', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const text = (await command($, 'stil zickzack')).text ?? ''
    expect(text).toMatch(/Linie/)
    expect(text).toMatch(/ASCII/)
    expect(seen.storeSets.filter(s => s.key === 'look')).toEqual([])
  })

  test('bei 38 Spalten sind alle Knöpfe der Auswahl da', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openLook($, 38)
    for (const row of ['style', 'colors', 'light'] as const) {
      for (const id of LOOK_OPTIONS[row]) expect(await ui.find({ key: `look:${row}:${id}` })).toBeDefined()
    }
    await ui.unmount()
  })

  test('mit Bewegung färbt die Lichtfarbe eine Zelle des Balkens', de, async ($, on) => {
    engine(on, [], {}, { look: { light: 'gold' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toContain('#F2C14E')
    await ui.unmount()
  })

  test('die Lichtfarbe liegt auf drei Zellen des Balkens und auf dem fließenden Punkt am Stamm', de, async ($, on) => {
    engine(on, [], {}, { look: { light: 'gold' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    const gold = [...text.matchAll(/"color":"#F2C14E"\},"children":\["([^"]*)"\]/g)].map(m => m[1]).join('')
    expect(gold).toBe('●███')
    await ui.unmount()
  })

  test('die Auswahl zeigt das Licht als Vorschau, auch wenn nichts läuft', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'look:open' })
    await ui.redraw()
    await ui.press({ key: 'look:light:gold' })
    await ui.redraw()
    expect(await screen(ui)).toContain('#F2C14E')
    await ui.unmount()
  })

  test('ohne Bewegung kein Lichtstreifen', { options: { language: 'de', animate: false, tips: false } }, async ($, on) => {
    engine(on, [], {}, { look: { light: 'gold' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).not.toContain('#F2C14E')
    expect(text).not.toMatch(/[▓▒]/)
    await ui.unmount()
  })

  test('Mono behält die Statuszeichen', de, async ($, on) => {
    engine(on, [], {}, { look: { colors: 'mono' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toContain(PALETTES.mono.agent)
    expect(text).toMatch(/◐ läuft/)
    await ui.unmount()
  })

  test('kann der Speicher nicht gelesen werden, gilt beim Speichern das aktuelle Aussehen', de, async ($, on) => {
    const refuse = { storeGet: false }
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'look:open' })
    await ui.redraw()
    await ui.press({ key: 'look:style:braille' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    refuse.storeGet = true
    await ui.press({ key: 'look:colors:retro' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { style: 'braille', colors: 'retro', light: 'standard' } })
    await ui.unmount()
  })

  test('der Trennpunkt bricht mit dem Aussehen-Knopf um', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/"key":"look-group"/)
    await ui.unmount()
  })

  test('Aussehen zurück per Befehl, ein unbekanntes Argument nennt die gültigen', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await command($, 'stil braille')
    await command($, 'aussehen zurück')
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: DEFAULT_LOOK })
    const help = (await command($, 'stopt')).text ?? ''
    expect(help).toMatch(/stop/)
    expect(help).toMatch(/clear/)
    expect(help).not.toMatch(/geöffnet/)
  })

  test('eine Wahl ändert im Speicher nur ihre Zeile', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    seen.stored.look = { style: 'braille', colors: 'original', light: 'standard' }
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'look:open' })
    await ui.redraw()
    await ui.press({ key: 'look:colors:retro' })
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.storeSets.at(-1)).toEqual({ key: 'look', value: { style: 'braille', colors: 'retro', light: 'standard' } })
    await ui.unmount()
  })

  test('Pixel zeichnet Rahmen aus Halbblöcken und kräftige Äste', de, async ($, on) => {
    engine(on, [], {}, { look: { style: 'pixel' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/▗▄/)
    expect(text).toMatch(/▝▀/)
    expect(text).toMatch(/[━┃]/)
    await ui.unmount()
  })

  test('HUD zeichnet nur Ecken', de, async ($, on) => {
    engine(on, [], {}, { look: { style: 'hud' } })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/┌╴/)
    expect(text).toMatch(/╶┐/)
    await ui.unmount()
  })
})

describe('Stern-Hinweis', () => {
  const star = (toasts: string[]) => toasts.filter(t => t.includes('github.com/MikeGT4/agent-tree'))

  test('bittet beim zweiten Sitzungsstart genau einmal um einen Stern', de, async ($, on) => {
    const e = engine(on)
    await startSession($)
    expect(star(e.toasts)).toEqual([])
    await startSession($)
    await startSession($)
    expect(star(e.toasts).length).toBe(1)
  })

  test('in Sitzungen ohne Bedienung bittet er nicht', de, async ($, on) => {
    const e = engine(on)
    for (let i = 0; i < 3; i++) await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    expect(star(e.toasts)).toEqual([])
  })
})

describe('Modell der Hauptsitzung', () => {
  const settle = async (ui: { redraw: () => Promise<unknown> }) => {
    for (let i = 0; i < 3; i++) await ui.redraw()
  }

  test('die Überschrift des Hauptkastens öffnet die Auswahl mit Modellzeile und Denkstufen', de, async ($, on) => {
    engine(on, [], { model: 'default' })
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    const title = await ui.find({ key: 'model:main' })
    expect(title?.props.label).toBe('Opus 5.5 · Hauptsitzung ▾')
    expect(title?.props.hotkey).toBeUndefined()
    await ui.press({ key: 'model:main' })
    await settle(ui)
    expect(await screen(ui)).toMatch(/Modell der Hauptsitzung:/)
    for (const key of ['choose:main:default', 'choose:main:haiku', 'choose:main:sonnet', 'choose:main:opus', 'choose:main:fable', 'effort:main:default', 'effort:main:max', 'picker:close']) {
      expect(await ui.find({ key })).toBeDefined()
    }
    expect((await ui.find({ key: 'choose:main:default' }))?.props.variant).toBe('primary')
    expect((await ui.find({ key: 'choose:main:opus' }))?.props.variant).toBeUndefined()
    expect(await screen(ui)).toMatch(/wie \/model/)
    await ui.unmount()
  })

  test('ohne Modellzeile in Claude Codes Einstellungsmenü bleibt die Überschrift Text', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    expect(await ui.find({ key: 'model:main' })).toBeUndefined()
    expect(await screen(ui)).toMatch(/Opus 5\.5 · Hauptsitzung/)
    expect(await screen(ui)).not.toMatch(/Hauptsitzung ▾/)
    await ui.unmount()
  })

  test('eine gesperrte Modellzeile ergibt keine Auswahl', de, async ($, on) => {
    engine(on, [], { model: 'default', modelLocked: true })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await ui.find({ key: 'model:main' })).toBeUndefined()
    await steer(ui, 'pick:main')
    expect(await ui.find({ key: 'choose:main:sonnet' })).toBeUndefined()
    await ui.unmount()
  })

  test('die Wahl geht als /model an Claude Code, die Überschrift folgt und die Auswahl schließt', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default' })
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'choose:main:sonnet' })
    await settle(ui)
    expect(seen.commands.at(-1)).toEqual({ command: 'model', args: 'sonnet' })
    expect((await ui.find({ key: 'model:main' }))?.props.label).toBe('Sonnet 5.5 · Hauptsitzung ▾')
    expect(await ui.find({ key: 'choose:main:sonnet' })).toBeUndefined()
    expect(seen.toasts.join(' ')).not.toMatch(/Modell/)
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:sonnet' }))?.props.variant).toBe('primary')
    expect((await ui.find({ key: 'choose:main:default' }))?.props.variant).toBeUndefined()
    await ui.unmount()
  })

  test('Standard schickt /model default', de, async ($, on) => {
    const seen = engine(on, [], { model: 'haiku' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'model:main' }))?.props.label).toBe('Haiku 5.5 · Hauptsitzung ▾')
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:haiku' }))?.props.variant).toBe('primary')
    await ui.press({ key: 'choose:main:default' })
    await settle(ui)
    expect(seen.commands.at(-1)).toEqual({ command: 'model', args: 'default' })
    expect((await ui.find({ key: 'model:main' }))?.props.label).toBe('Opus 5.5 · Hauptsitzung ▾')
    expect(seen.toasts.join(' ')).not.toMatch(/Modell/)
    await ui.unmount()
  })

  test('die Auswahl bietet nur Modelle an, die Claude Codes Menü führt', de, async ($, on) => {
    engine(on, [], { model: 'default', modelOptions: ['default', 'sonnet', 'opus', 'opus[1m]'] })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    expect(await ui.find({ key: 'choose:main:sonnet' })).toBeDefined()
    expect(await ui.find({ key: 'choose:main:opus' })).toBeDefined()
    expect(await ui.find({ key: 'choose:main:haiku' })).toBeUndefined()
    expect(await ui.find({ key: 'choose:main:fable' })).toBeUndefined()
    expect((await ui.find({ key: 'choose:main:opus[1m]' }))?.props.label).toBe('Opus 1M')
    await ui.unmount()
  })

  test('die 1M-Fassung lässt sich wählen und wird über /model gesetzt', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'choose:main:opus[1m]' })
    await settle(ui)
    expect(seen.commands.at(-1)).toEqual({ command: 'model', args: 'opus[1m]' })
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:opus[1m]' }))?.props.variant).toBe('primary')
    expect((await ui.find({ key: 'choose:main:opus' }))?.props.variant).toBeUndefined()
    await ui.unmount()
  })

  test('eine Fassung mit großem Kontextfenster ist selbst hervorgehoben', de, async ($, on) => {
    engine(on, [], { model: 'fable[1m]' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:fable[1m]' }))?.props.variant).toBe('primary')
    expect((await ui.find({ key: 'choose:main:fable' }))?.props.variant).toBeUndefined()
    expect((await ui.find({ key: 'choose:main:default' }))?.props.variant).toBeUndefined()
    await ui.unmount()
  })

  test('stellt Claude Code das Modell nicht um, bleiben Überschrift und Hervorhebung beim alten Stand', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default', modelFails: true })
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'choose:main:sonnet' })
    await settle(ui)
    expect(seen.commands.at(-1)).toEqual({ command: 'model', args: 'sonnet' })
    expect((await ui.find({ key: 'model:main' }))?.props.label).toBe('Opus 5.5 · Hauptsitzung ▾')
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:default' }))?.props.variant).toBe('primary')
    expect((await ui.find({ key: 'choose:main:sonnet' }))?.props.variant).toBeUndefined()
    await ui.unmount()
  })

  test('lehnt Claude Code den Befehl /model ab, erscheint eine Meldung', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default', command: true })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'choose:main:sonnet' })
    await settle(ui)
    expect(seen.toasts.join(' ')).toMatch(/\/model ist in dieser Sitzung nicht verfügbar/)
    await ui.unmount()
  })

  test('ein Wechsel von Hand kommt beim nächsten Zug in der Auswahl an', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default' })
    await startSession($)
    for (const row of seen.rows) if (row.key === 'model') row.value = 'opus'
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    expect((await ui.find({ key: 'choose:main:opus' }))?.props.variant).toBe('primary')
    await ui.unmount()
  })

  test('die Wahl für einen Unteragenten schickt kein /model', de, async ($, on) => {
    const seen = engine(on, [], { model: 'default' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await settle(ui)
    expect(seen.commands.filter(c => c.command === 'model')).toEqual([])
    await ui.unmount()
  })

  test('englisch heißt die Zeile Main session model', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on, [], { model: 'default' })
    await startSession($)
    await $.turn.start({ text: 'Go', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'model:main' }))?.props.label).toBe('Opus 5.5 · Main session ▾')
    await steer(ui, 'pick:main')
    expect(await screen(ui)).toMatch(/Main session model:/)
    expect(await screen(ui)).toMatch(/like \/model/)
    await ui.unmount()
  })
})

describe('Denkstufe der Hauptsitzung', () => {
  test('die Hauptsitzung hat einen Knopf für ihre Denkstufe, die Auswahl zeigt nur Stufen', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    const button = await ui.find({ key: 'pick:main' })
    expect(button?.props.hotkey).toBe('e')
    expect(button?.props.label).toMatch(/Effort .*high ▾/)
    await steer(ui, 'pick:main')
    expect(await screen(ui)).toMatch(/Denkstufe der Hauptsitzung:/)
    for (const key of ['effort:main:default', 'effort:main:low', 'effort:main:medium', 'effort:main:high', 'effort:main:xhigh', 'effort:main:max', 'picker:close']) {
      expect(await ui.find({ key })).toBeDefined()
    }
    expect(await ui.find({ key: 'choose:main:opus' })).toBeUndefined()
    await ui.unmount()
  })

  test('die gewählte Stufe geht ab der nächsten Anfrage der Hauptsitzung hinaus und wird gespeichert', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:medium' })
    expect(await ui.find({ key: 'effort:main:low' })).toBeUndefined()
    expect(seen.storeSets.filter(s => s.key === 'mainEffort').at(-1)).toEqual({ key: 'mainEffort', value: 'medium' })
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('medium')
    await ui.redraw()
    expect((await ui.find({ key: 'pick:main' }))?.props.label).toMatch(/Effort .*medium ▾/)
    await ui.unmount()
  })

  test('Unteragenten behalten ihre eigene Stufe', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Lesen', subagentType: 'Explore' } as never)
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('Standard gibt die Stufe an Claude Code zurück', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:max' })
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:default' })
    await ui.unmount()
    expect(seen.storeSets.filter(s => s.key === 'mainEffort').at(-1)).toEqual({ key: 'mainEffort', value: null })
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('high')
  })

  test('ein Modell ohne Denkstufe bekommt keine', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await ui.unmount()
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($, { noEffort: true })
    expect(seen.stepEfforts.at(-1)).toBeUndefined()
  })

  test('eine gespeicherte Stufe gilt nach dem Start und meldet sich', de, async ($, on) => {
    const seen = engine(on, [], {}, { mainEffort: 'low' })
    await startSession($)
    expect(seen.toasts.join(' ')).toMatch(/Denkstufe der Hauptsitzung: Low/)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('low')
  })

  test('Sitzungen ohne Bedienung übernehmen keine gespeicherte Stufe', de, async ($, on) => {
    const seen = engine(on, [], {}, { mainEffort: 'low' })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('high')
  })

  test('auf Englisch', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    expect(await screen(ui)).toMatch(/Main session effort:/)
    await ui.unmount()
  })
})

describe('Nach /clear in einer neuen Sitzung', () => {
  test('Limits und alle Wahlen bleiben, obwohl die neue Sitzung leer beginnt', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await $.session.measure({
      context: { window: 200000, tokens: 50000, percent: 25 },
      rateLimits: [{ kind: 'seven_day', percentUsed: 84, resetsAt: new Date(2026, 10, 2, 9, 0).toISOString() }],
      cost: { usd: 1.5 },
      changed: ['context', 'rateLimits'],
    } as never)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:medium' })
    await ui.unmount()
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    seen.sessionReplaced()
    await $.turn.start({ text: 'Neu', turnId: 't9' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('medium')
    const after = await $.ui.mount(pane(90))
    const text = await screen(after)
    expect(text).toMatch(/Woche \S+ 84 %/)
    expect(text).toMatch(/Opus/)
    expect(text).toMatch(/Code lesen/)
    expect((await after.find({ key: 'pick:new' }))?.props.label).toMatch(/Sonnet/)
    await after.unmount()
  })
})

describe('Schreiben an Unteragenten', () => {
  const run = ($: Engine, args: string) =>
    $.command.run({ command: 'agent-tree', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } } as never)

  test('✎ am Kasten legt den Befehl in die Eingabe, ein Entwurf bleibt dahinter', de, async ($, on) => {
    const seen = engine(on)
    on('prompt.read', () => ({ value: { text: 'Bitte kürzer', cursor: 12 } }) as never)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    expect(await ui.find({ key: 'write:sub-1' })).toBeDefined()
    await steer(ui, 'write:sub-1')
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.fills.at(-1)).toBe('/agent-tree an sub-1 Bitte kürzer')
    expect(seen.toasts.join(' ')).toMatch(/Nachricht an Explore · Code lesen eintippen, Enter schickt sie/)
    await ui.unmount()
  })

  test('ein früheres Ziel in der Eingabe wird ersetzt, nicht doppelt vorangestellt', de, async ($, on) => {
    const seen = engine(on)
    on('prompt.read', () => ({ value: { text: '/agent-tree an sub-9 Hallo', cursor: 26 } }) as never)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'write:sub-1')
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.fills.at(-1)).toBe('/agent-tree an sub-1 Hallo')
    await ui.unmount()
  })

  test('auch ein fertiger Agent hat den Knopf', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    expect(await ui.find({ key: 'write:sub-1' })).toBeDefined()
    await ui.unmount()
  })

  test('/agent-tree an <Kennung> <Text> schickt die Nachricht an den laufenden Agenten', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const result = await run($, 'an sub-1 Bitte nur die Datei auth.ts lesen')
    expect(result.text).toMatch(/Nachricht an Explore · Code lesen geschickt/)
    expect(seen.sent.some(row => JSON.stringify(row.to).includes('sub-1') && row.text.includes('Bitte nur die Datei auth.ts lesen'))).toBe(true)
  })

  test('unbekannte Kennung und fehlender Text werden genannt', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    expect((await run($, 'an zzz Hallo')).text).toMatch(/Kein Agent mit der Kennung zzz/)
    expect((await run($, 'an sub-1')).text).toMatch(/Text fehlt/)
  })

  test('lehnt Claude Code die Zustellung ab, sagt der Befehl das', de, async ($, on) => {
    engine(on, [], { send: true })
    await oneAgent($)
    expect((await run($, 'an sub-1 Hallo')).text).toMatch(/nicht zugestellt/)
  })

  test('auf Englisch mit to', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    const seen = engine(on)
    on('prompt.read', () => ({ value: { text: '', cursor: 0 } }) as never)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'write:sub-1')
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(seen.fills.at(-1)).toBe('/agent-tree to sub-1 ')
    await ui.unmount()
    expect((await run($, 'to sub-1 Shorter please')).text).toMatch(/Message sent to Explore · Code lesen/)
  })
})

describe('Tasten und Übergabe nach /clear', () => {
  test('eine Denkstufe für einen laufenden Agenten steht als „→ Stufe“ am Kasten, bis eine Nachricht sie wirksam macht', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'effort:sub-1:high' })
    await ui.press({ key: 'picker:close' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/medium → high/)
    await $.session.append({ agentId: 'sub-1', message: { type: 'user', content: [{ type: 'text', text: 'x' }] } } as never).catch(() => undefined)
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'an sub-1 Bitte kürzer', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } } as never)
    const stream = $.turn.step({ turnId: 't1', index: 3, model: 'claude-haiku-4-5-20251001', effort: 'medium', messageCount: 9, agentId: 'sub-1' })
    let read = await stream.next()
    while (!read.done) read = await stream.next()
    const after = await $.ui.mount(pane(90))
    const text = await screen(after)
    expect(text).not.toMatch(/medium → high/)
    expect(text).toMatch(/high/)
    await after.unmount()
  })

  test('startet nach /clear zuerst ein Agent, nimmt er die übernommene Wahl, und der nächste Zug löscht ihn nicht', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await ui.unmount()
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    seen.sessionReplaced()
    await $.agent.spawn({ prompt: 'P.', description: 'Nach dem Leeren', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
    await $.turn.start({ text: 'Weiter', turnId: 't9' })
    const after = await $.ui.mount(pane(90))
    expect(await screen(after)).toMatch(/Nach dem Leeren/)
    await after.unmount()
  })

  test('der Knopf „überspringen“ und alle Tasten laufen über genau einen Hook', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    expect(await ui.find({ key: 'effort:main:low' })).toBeUndefined()
    await ui.press({ key: 'look:open' })
    expect(await ui.find({ key: 'look:default' })).toBeDefined()
    await ui.unmount()
  })
})

describe('Zweites /clear, Intro, Aussehen und Eingaben', () => {
  const run = ($: Engine, args: string) =>
    $.command.run({ command: 'agent-tree', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } } as never)
  const clearSession = async ($: Engine, seen: { sessionReplaced: () => void }, id = 's1') => {
    await $.session.end({ reason: 'clear', sessionId: id, resume: { id } } as never)
    seen.sessionReplaced()
  }
  const blocks = (text: string) => [...text].filter(c => c === '█' || c === '▀').length

  test('zweimal /clear ohne Eingabe dazwischen behält alle Wahlen', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await ui.unmount()
    await clearSession($, seen, 's1')
    await clearSession($, seen, 's2')
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('low')
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('nach /clear wirkt ein Druck in der Leiste sofort', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await clearSession($, seen)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    expect(await ui.find({ key: 'effort:main:low' })).toBeDefined()
    await ui.unmount()
  })

  test('nach /clear bleibt das gespeicherte Aussehen sofort sichtbar und die Statuszeile leert sich', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true }, { look: { style: 'ascii', colors: 'retro', light: 'standard' } })
    await oneAgent($)
    expect(seen.status.at(-1)).toMatch(/Unteragenten \[1\/1\]/)
    await clearSession($, seen)
    expect(seen.status.at(-1) ?? '').not.toMatch(/Unteragenten/)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toContain(PALETTES.retro.main)
    await ui.unmount()
  })

  test('nach /clear und einem Neuladen spielt das Intro nicht mitten in der Unterhaltung', { options: { language: 'de', intro: true, tips: false } }, async ($, on) => {
    const clock = mock.clock(on, { now: new Date(2026, 5, 15, 12).getTime() })
    const seen = engine(on, [], { clearResets: true })
    await startSession($)
    const first = await $.ui.mount(pane(90))
    await clock.advance(2500)
    await first.redraw()
    expect(blocks(await screen(first))).toBe(0)
    await first.unmount()
    await clearSession($, seen)
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(300)
    await ui.redraw()
    expect(blocks(await screen(ui))).toBe(0)
    await ui.unmount()
  })

  test('zwei Ereignisse gleichzeitig nach /clear nehmen beide die übernommene Wahl und bleiben im Baum', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await ui.unmount()
    await clearSession($, seen)
    await Promise.all([
      $.agent.spawn({ prompt: 'A', description: 'Eins', subagentType: 'Plan' } as never),
      $.agent.spawn({ prompt: 'B', description: 'Zwei', subagentType: 'Plan' } as never),
    ])
    expect(seen.spawnModels.slice(-2)).toEqual(['sonnet', 'sonnet'])
    const after = await $.ui.mount(pane(90))
    const text = await screen(after)
    expect(text).toMatch(/Eins/)
    expect(text).toMatch(/Zwei/)
    await after.unmount()
  })

  test('/agent-tree intro auf einer offenen Leiste spielt das Logo ohne Zeichnen von außen', { options: { language: 'de', intro: false, tips: false } }, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await run($, 'intro')
    await clock.advance(400)
    expect(blocks(await screen(ui))).toBeGreaterThan(0)
    await ui.unmount()
  })

  test('ein Agent ohne Denkstufe zeigt keinen Pfeil', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await $.agent.spawn({ prompt: 'P', description: 'Ohne', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-1', noEffort: true })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'effort:sub-1:high' })
    await ui.press({ key: 'picker:close' })
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/→ high/)
    await ui.unmount()
  })

  test('/agent-tree look ohne „zurück“ löscht das Aussehen nicht', de, async ($, on) => {
    const seen = engine(on, [], {}, { look: { style: 'ascii', colors: 'retro', light: 'gold' } })
    await startSession($)
    for (const args of ['look', 'aussehen', 'look gold']) expect((await run($, args)).text).toMatch(/gibt es nicht/)
    expect(seen.storeSets.filter(s => s.key === 'look')).toEqual([])
    expect((await run($, 'aussehen zurück')).text).toMatch(/zurück auf Standard/)
  })

  test('nach einer Notiz an die Hauptsitzung gilt ihre gewählte Stufe als gesendet', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await ui.unmount()
    await run($, 'an sub-1 Bitte kürzer')
    const stream = $.turn.step({ turnId: 't1', index: 1, model: 'claude-opus-5-5', effort: 'high', messageCount: 5 })
    let read = await stream.next()
    while (!read.done) read = await stream.next()
    const after = await $.ui.mount(pane(90))
    expect((await after.find({ key: 'pick:main' }))?.props.label).toBe('Effort low ▾')
    await after.unmount()
  })

  test('ein Schritt, bevor die Korrektur gespeichert ist, zählt sie nicht als gelesen', de, async ($, on) => {
    let release: () => void = () => undefined
    const held = new Promise<void>(resolve => {
      release = resolve
    })
    const seen = engine(on, [], { onSend: () => held })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    const sending = run($, 'an sub-1 Bitte kürzer')
    try {
      for (let i = 0; i < 100_000 && seen.sent.length === 0; i++) await Promise.resolve()
      expect(seen.sent.length).toBe(1)
      await ui.redraw()
      expect(await screen(ui)).not.toMatch(/Korrektur: geschickt/)
      await step($, { agentId: 'sub-1' })
    } finally {
      release()
    }
    expect((await sending).text).toMatch(/geschickt/)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'Bericht', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).toMatch(/deny/)
    await ui.unmount()
  })
})

describe('Wahlen und Stopps laufender Agenten über /clear', () => {
  const run = ($: Engine, args: string) =>
    $.command.run({ command: 'agent-tree', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } } as never)
  const clearSession = async ($: Engine, seen: { sessionReplaced: () => void }, id = 's1') => {
    await $.session.end({ reason: 'clear', sessionId: id, resume: { id } } as never)
    seen.sessionReplaced()
  }
  const toolStep = async ($: Engine, agentId: string | undefined, effort: 'medium' | 'high') => {
    const stream = $.turn.step({ turnId: 't1', index: 1, model: agentId ? 'claude-sonnet-5-5' : 'claude-opus-5-5', effort, messageCount: 5, ...(agentId ? { agentId } : {}) })
    let read = await stream.next()
    while (!read.done) read = await stream.next()
  }
  const newAgentsOn = async ($: Engine, level: string) => {
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: `effort:new:${level}` })
    await ui.unmount()
  }

  test('ein laufender Agent behält seine Stufe über /agent-tree clear und /clear', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'P', description: 'Mit Low', subagentType: 'Plan' } as never)
    await newAgentsOn($, 'default')
    await $.agent.spawn({ prompt: 'P', description: 'Ohne Wahl', subagentType: 'Plan' } as never)
    await newAgentsOn($, 'high')
    await run($, 'clear')
    await step($, { agentId: 'sub-1' })
    await step($, { agentId: 'sub-2' })
    expect(seen.stepEfforts.slice(-2)).toEqual(['low', 'medium'])
    await clearSession($, seen)
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    await step($, { agentId: 'sub-1' })
    await step($, { agentId: 'sub-2' })
    expect(seen.stepEfforts.slice(-2)).toEqual(['low', 'medium'])
    await $.agent.spawn({ prompt: 'P', description: 'Neu', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-3' })
    expect(seen.stepEfforts.at(-1)).toBe('high')
  })

  test('ein von der Liste aufgenommener Agent bekommt die Stufe für neue Agenten nicht', de, async ($, on) => {
    const seen = engine(on, [{ id: 'bg-1', status: 'running', type: 'Explore', description: 'Hintergrund' }])
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.turn.complete({ turnId: 't1', answer: 'ok', reason: 'end_turn', isAborted: false, durationMs: 10 } as never)
    await step($, { agentId: 'bg-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('eine Fortsetzung bekommt die Stufe für neue Agenten nicht, auch ohne Knoten', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'Weiter', description: 'Alt', subagentType: 'Plan', resume: { agentId: 'old-7' } } as never)
    await step($, { agentId: 'old-7' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('ein Ereignis der endenden Sitzung verbraucht die Übergabe nicht', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:sonnet' })
    await ui.unmount()
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    await step($, { agentId: 'sub-1' })
    seen.sessionReplaced()
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('low')
    await $.agent.spawn({ prompt: 'P', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('nach /clear zeichnet eine offene Leiste ohne laufende Agenten neu', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Code lesen/)
    await $.turn.complete({ turnId: 't1', agentId: 'sub-1', answer: 'ok', reason: 'answer', isAborted: false, durationMs: 5 } as never)
    await clearSession($, seen)
    expect(await screen(ui)).not.toMatch(/Code lesen/)
    await ui.unmount()
  })

  test('ein aufgenommener Agent mit gewählter Stufe zeigt die ausstehende Änderung', de, async ($, on) => {
    engine(on, [{ id: 'bg-1', status: 'running', type: 'Explore', description: 'Hintergrund' }])
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await $.turn.complete({ turnId: 't1', answer: 'ok', reason: 'end_turn', isAborted: false, durationMs: 10 } as never)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:bg-1')
    await ui.press({ key: 'effort:bg-1:high' })
    await ui.press({ key: 'picker:close' })
    await toolStep($, 'bg-1', 'medium')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/medium → high/)
    await ui.unmount()
  })

  test('eine Zeile von außen an die Hauptsitzung zählt als Eingabe für ihre Stufe', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await step($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:main')
    await ui.press({ key: 'effort:main:low' })
    await ui.unmount()
    await $.session.append({ message: { type: 'user', role: 'user', content: [{ type: 'text', text: 'Hinweis' }] }, door: 'delivery' } as never)
    await toolStep($, undefined, 'high')
    const after = await $.ui.mount(pane(90))
    expect((await after.find({ key: 'pick:main' }))?.props.label).toBe('Effort low ▾')
    await after.unmount()
  })

  test('ein verschachtelter Agent zeigt die ausstehende Stufe', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await $.agent.spawn({ prompt: 'P', description: 'Eltern', subagentType: 'Plan' } as never)
    await $.agent.spawn({ prompt: 'K', description: 'Kind', subagentType: 'Explore', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    const ui = await $.ui.mount(pane(120))
    await steer(ui, 'pick:sub-2')
    await ui.press({ key: 'effort:sub-2:high' })
    await ui.press({ key: 'picker:close' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/medium → high/)
    await ui.unmount()
  })

  test('Standard für einen Agenten nimmt seine festgehaltene Stufe zurück', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'P', description: 'Neu', subagentType: 'Plan' } as never)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'effort:sub-1:default' })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('das Protokoll nennt die Stufe für neue Unteragenten', de, async ($, on) => {
    engine(on)
    await startSession($)
    await newAgentsOn($, 'low')
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Denkstufe für neue Unteragenten: Low/)
    await ui.unmount()
  })

  test('ein nach /agent-tree clear wieder aufgenommener Agent zeigt die Stufe, mit der er läuft', de, async ($, on) => {
    engine(on, [{ id: 'sub-1', status: 'running', type: 'Plan', description: 'Mit Low' }])
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'P', description: 'Mit Low', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-1' })
    await newAgentsOn($, 'high')
    await run($, 'clear')
    await $.turn.complete({ turnId: 't1', answer: 'ok', reason: 'end_turn', isAborted: false, durationMs: 10 } as never)
    await toolStep($, 'sub-1', 'high')
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/Mit Low/)
    expect(text).not.toMatch(/high → low/)
    expect(text).toMatch(/▮▯▯▯▯ low/)
    await ui.unmount()
  })

  test('ein angeforderter Stopp bleibt über /agent-tree clear und /clear bestehen', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    await ui.unmount()
    await run($, 'clear')
    await clearSession($, seen)
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const before = seen.stepModels.length
    const chunks: unknown[] = []
    await step($, { agentId: 'sub-1', chunks })
    expect(seen.stepModels.length - before).toBe(0)
    expect(JSON.stringify(chunks)).toMatch(/SubagentHandback/)
  })


  test('ein verborgener Agent, den die Liste nicht führt, behält seine Stufe nach dem nächsten Zug', de, async ($, on) => {
    const seen = engine(on, [])
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'P', description: 'Workflow-Agent', subagentType: 'Plan' } as never)
    await run($, 'clear')
    await $.turn.complete({ turnId: 't1', answer: 'ok', reason: 'end_turn', isAborted: false, durationMs: 10 } as never)
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('low')
  })

  test('nach /clear bleibt ein laufender Agent ansprechbar und meldet seine echten Werkzeugaufrufe beim Stopp', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await $.tool.call({ tool: 'Read', input: { file_path: '/a.ts' }, agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Read', input: { file_path: '/b.ts' }, agentId: 'sub-1' } as never)
    await clearSession($, seen)
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    expect((await run($, 'an sub-1 Bitte kürzer')).text).toMatch(/geschickt/)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    await ui.unmount()
    const chunks: unknown[] = []
    await step($, { agentId: 'sub-1', chunks })
    expect(JSON.stringify(chunks)).toMatch(/nach 3 Werkzeugaufrufen/)
  })

  test('eine Zeile an einen laufenden Agenten zählt auch nach /clear als Eingabe', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await step($, { agentId: 'sub-1' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'effort:sub-1:high' })
    await ui.press({ key: 'picker:close' })
    await ui.unmount()
    await $.session.append({ message: { type: 'user', role: 'user', content: [{ type: 'text', text: 'Hinweis' }] }, door: 'delivery', agentId: 'sub-1' } as never)
    await clearSession($, seen)
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    await toolStep($, 'sub-1', 'medium')
    const after = await $.ui.mount(pane(90))
    expect(await screen(after)).not.toMatch(/medium → high/)
    await after.unmount()
  })

  test('ein Schritt einer Schleife, die nie gestartet wurde, bekommt die Stufe für neue Agenten nicht', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await step($, { agentId: 'fork-compaction-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('ein später Schritt der endenden Sitzung stellt die alte Statuszeile nicht wieder her', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    expect(seen.status.at(-1)).toBe('')
    await $.session.measure({ context: { window: 200000, tokens: 4000, percent: 2 }, rateLimits: [], cost: { usd: 0.1 }, changed: ['context', 'cost'] } as never)
    expect(seen.status.at(-1)).toBe('')
  })

  test('ohne Eingabefeld meldet der Schreib-Knopf das, auch wenn Claude Code das Füllen ablehnt', de, async ($, on) => {
    const seen = engine(on, [], { fillFails: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'write:sub-1')
    await ui.unmount()
    expect(seen.toasts.at(-1) ?? '').not.toMatch(/Enter schickt/)
  })

  test('ein beendeter Agent, der nach /agent-tree clear fortgesetzt wird, behält seine festgehaltene Stufe', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    await newAgentsOn($, 'low')
    await $.agent.spawn({ prompt: 'P', description: 'Teammitglied', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-1' })
    await $.turn.complete({ turnId: 't1', agentId: 'sub-1', answer: 'ok', reason: 'answer', isAborted: false, durationMs: 5 } as never)
    await newAgentsOn($, 'high')
    await run($, 'clear')
    await $.agent.spawn({ prompt: 'Weiter', description: 'Teammitglied', subagentType: 'Plan', resume: { agentId: 'sub-1' } } as never)
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('low')
  })

  test('ein Agent, der kurz nach /clear noch in der alten Sitzung endet, kommt nicht als laufend in die neue', de, async ($, on) => {
    const seen = engine(on, [], { clearResets: true })
    await oneAgent($)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    await $.turn.complete({ turnId: 't1', agentId: 'sub-1', answer: 'ok', reason: 'answer', isAborted: false, durationMs: 5 } as never)
    seen.sessionReplaced()
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).not.toMatch(/Code lesen/)
    await ui.unmount()
  })
})
