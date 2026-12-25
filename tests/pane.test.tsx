// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { PALETTES } from '../hooks/looks.ts'
import { LOGO_COLORS, LOGO_EMPTY, LOGO_FLASH } from '../hooks/logo.ts'
import { VERSION } from '../hooks/news.ts'
import { agents, de, engine, has, oneAgent, pane, sayCommand, screen, startSession, steer, step } from './pane-kit.ts'
import type { Appended } from './pane-kit.ts'

describe('Agent Tree', () => {
  test('der Befehl öffnet die Leiste und nennt sich', de, async ($, on) => {
    engine(on)
    await startSession($)
    const opened = await $.command.run({
      command: 'agent-tree',
      args: '',
      origin: { kind: 'composer' },
      presentation: { isFullscreen: true, columns: 200 },
    })
    expect(opened.text).toContain('Agent Tree')
  })

  test('beim Öffnen erscheinen Agenten, die vor dem Laden des Mods gestartet wurden', de, async ($, on) => {
    engine(on, [{ id: 'early-1', description: 'Vorher gestartet', type: 'Plan', status: 'running' }])
    await startSession($)
    const opened = await $.command.run({
      command: 'agent-tree',
      args: '',
      origin: { kind: 'composer' },
      presentation: { isFullscreen: true, columns: 200 },
    })
    expect(opened.text).toContain('1 Agent bisher')
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Vorher gestartet/)
    await ui.unmount()
  })

  test('die Leiste zeigt Hauptsitzung, Unteragent und Protokoll', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Hauptsitzung/)
    expect(await screen(ui)).toMatch(/Opus 5\.5/)
    expect(await screen(ui)).toMatch(/Code lesen/)
    expect(await screen(ui)).toMatch(/liest auth\.ts/)
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(seen.status.at(-1)).toBe('Unteragenten [1/1]')
    await ui.unmount()
  })

  test('ein verschachtelter Unteragent nennt seinen Auftraggeber, auf Terminal und Desktop', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    for (const surface of ['terminal', 'desktop'] as const) {
      const ui = await $.ui.mount({ ...pane(90), surface })
      expect(await screen(ui)).toMatch(/↳ unter Explore/)
      await ui.unmount()
    }
  })

  test('Modellwahl für neue Unteragenten setzt das Modell beim Start, ein eigenes Modell des Aufrufs bleibt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Modell für neue Unteragenten/)
    await ui.press({ key: 'choose:new:opus' })
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    await $.agent.spawn({ prompt: 'Q.', description: 'Eigen', subagentType: 'Plan', model: 'haiku' } as never)
    expect(seen.spawnModels.slice(-2)).toEqual(['opus', 'haiku'])
  })

  test('die Modellwahl für neue Unteragenten wird gespeichert, Standard leert sie', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:haiku' })
    expect(seen.storeSets.filter(s => s.key === 'model').at(-1)).toEqual({ key: 'model', value: 'haiku' })
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:default' })
    expect(seen.storeSets.filter(s => s.key === 'model').at(-1)).toEqual({ key: 'model', value: null })
    await ui.unmount()
  })

  test('die Wahl für einen einzelnen Agenten wird nicht gespeichert', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'choose:sub-1:sonnet' })
    expect(seen.storeSets.filter(s => s.key === 'model')).toEqual([])
    await ui.unmount()
  })

  test('eine gespeicherte Modellwahl gilt beim Start und steht am Knopf', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Sonnet ▾')
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('ein unbekanntes gespeichertes Modell gilt als Standard', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'gpt-9' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Standard ▾')
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBeUndefined()
  })

  test('ein Aussehen aus einem anderen Terminal gilt ab dem nächsten Zug', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    seen.stored.look = { style: 'ascii', colors: 'retro', light: 'gold' }
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toContain(PALETTES.retro.agent)
    await ui.unmount()
  })

  test('eine laufende Sitzung behält ihre Modellwahl, auch wenn ein anderes Terminal eine andere speichert', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet' })
    await oneAgent($)
    seen.stored.model = 'haiku'
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Sonnet ▾')
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('kann der Speicher nicht gelesen werden, bleibt die Wahl der Sitzung', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', look: { style: 'ascii', colors: 'retro', light: 'gold' } })
    await oneAgent($)
    seen.storeGetFails()
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Sonnet ▾')
    expect(await screen(ui)).toContain(PALETTES.retro.agent)
    await ui.unmount()
  })

  test('die Denkstufe für Unteragenten steht in der Auswahl, wird gespeichert und steht am Knopf', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.redraw()
    for (const key of ['effort:new:default', 'effort:new:low', 'effort:new:medium', 'effort:new:high', 'effort:new:xhigh', 'effort:new:max']) {
      expect(await ui.find({ key })).toBeDefined()
    }
    await ui.press({ key: 'effort:new:max' })
    expect(seen.storeSets.filter(s => s.key === 'effort').at(-1)).toEqual({ key: 'effort', value: 'max' })
    await ui.redraw()
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Standard · Max ▾')
    await ui.unmount()
  })

  test('die Denkstufe für Unteragenten gilt für ihre Schritte, nicht für die Hauptsitzung', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:low' })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-2' })
    expect(seen.stepEfforts.at(-1)).toBe('low')
    await step($)
    expect(seen.stepEfforts.at(-1)).toBe('high')
  })

  test('ein Modell ohne Denkstufe bekommt keine', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:low' })
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P', description: 'Neu', subagentType: 'Plan' } as never)
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('low')
    await step($, { agentId: 'sub-1', noEffort: true })
    expect(seen.stepEfforts.at(-1)).toBeUndefined()
  })

  test('die Denkstufe eines Agenten geht der für alle Unteragenten vor, mit Hinweis auf die nächste Nachricht', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:low' })
    await steer(ui, 'pick:sub-1')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/sobald es eine neue Nachricht bekommt/)
    await ui.press({ key: 'effort:sub-1:max' })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('max')
    expect(seen.storeSets.filter(s => s.key === 'effort').at(-1)).toEqual({ key: 'effort', value: 'low' })
  })

  test('Standard bei der Denkstufe leert sie', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:max' })
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:default' })
    expect(seen.storeSets.filter(s => s.key === 'effort').at(-1)).toEqual({ key: 'effort', value: null })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('eine gespeicherte Denkstufe gilt beim Start, eine unbekannte nicht', de, async ($, on) => {
    const seen = engine(on, [], {}, { effort: 'xhigh', model: 'opus' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Opus · XHigh ▾')
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('xhigh')
  })

  test('eine unbekannte gespeicherte Denkstufe gilt als Standard', de, async ($, on) => {
    const seen = engine(on, [], {}, { effort: 'turbo' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Standard ▾')
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    expect(seen.stepEfforts.at(-1)).toBe('medium')
  })

  test('Modellwahl für einen laufenden Agenten setzt seine nächsten Schritte um', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Modell für Explore · Code lesen/)
    await ui.press({ key: 'choose:sub-1:sonnet' })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    await step($, { agentId: 'sub-1' })
    await step($)
    expect(seen.stepModels.slice(-3)).toEqual(['sonnet', 'claude-sonnet-5-5', 'claude-opus-5-5'])
    const again = await $.ui.mount(pane(90))
    await steer(again, 'detail:sub-1')
    await again.redraw()
    expect(await screen(again)).toMatch(/Sonnet 5\.5 · /)
    await again.unmount()
  })

  test('eine Modellwahl bleibt bei ihrem Agenten, auch wenn die Uhr erst nach dem Öffnen der nächsten Auswahl antwortet', de, async ($, on) => {
    const seen = engine(on)
    let held = false
    let release: (() => void) | undefined
    on('clock.now', async () => {
      if (held) {
        held = false
        await new Promise<void>(resolve => (release = resolve))
      }
      return { value: 1_000 } as never
    })
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Plane.', description: 'Plan bauen', subagentType: 'Plan' } as never)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    held = true
    await ui.press({ key: 'choose:sub-1:sonnet' })
    await steer(ui, 'pick:sub-2')
    expect(release).toBeDefined()
    release?.()
    for (let i = 0; i < 4; i++) await ui.redraw()
    expect(await screen(ui)).toMatch(/Modell für Plan · Plan bauen/)
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    await step($, { agentId: 'sub-2' })
    expect(seen.stepModels.slice(-2)).toEqual(['sonnet', 'claude-haiku-4-5-20251001'])
  })

  test('eine schmale Leiste stapelt und bleibt gültig', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(52))
    expect(await screen(ui)).toMatch(/Code lesen/)
    await ui.unmount()
  })

  test('bei 38 Spalten stehen Unteragenten als kompakte Zeilen', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(38))
    expect(await screen(ui)).toMatch(/läuft · Explore · Code lesen/)
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('25 Agenten eines Workflows erscheinen als ein Kasten', de, async ($, on) => {
    engine(on)
    await startSession($)
    for (let i = 1; i <= 25; i++) {
      await $.agent.spawn({
        prompt: 'Prüfe.',
        description: `Prüfer ${i}`,
        subagentType: 'general-purpose',
        workflow: { runId: 'wf_test', agentIndex: i },
      } as never)
    }
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Workflow · 25/)
    await ui.unmount()
  })

  test('bei wenig Höhe werden Kästen zu Zeilen, dann wird der Rest gezählt', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Viel zu tun', turnId: 't1' })
    for (let i = 1; i <= 6; i++) {
      await $.agent.spawn({ prompt: 'Prüfe.', description: `Prüfung ${i}`, subagentType: 'general-purpose' } as never)
    }
    for (let i = 1; i <= 3; i++) {
      await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: `sub-${i}`, reason: 'answer' })
    }
    const list = await $.ui.mount(pane(90, 42))
    for (let i = 1; i <= 6; i++) expect(await screen(list)).toMatch(new RegExp(`Prüfung ${i}`))
    await list.unmount()
    const low = await $.ui.mount(pane(90, 32))
    for (let i = 1; i <= 6; i++) expect(await screen(low)).toMatch(new RegExp(`Prüfung ${i}`))
    expect(await screen(low)).not.toMatch(/Sitzungsprotokoll/)
    await low.unmount()
    const ui = await $.ui.mount(pane(90, 27))
    expect(await screen(ui)).toMatch(/Prüfung 6/)
    expect(await screen(ui)).not.toMatch(/"Prüfung 1/)
    expect(await screen(ui)).toMatch(/\+\d weitere beendet/)
    await ui.unmount()
  })

  test('bei 33 Zeilen Höhe stehen Unteragenten als Zeilen und das Protokoll bleibt', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90, 33))
    expect(await screen(ui)).toMatch(/läuft · Explore · Code lesen/)
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(await screen(ui)).not.toMatch(/schreibt nie/)
    await ui.unmount()
  })

  test('Agenten früherer Runden erscheinen als eine Zeile, die neuen als Kästen', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Erste Runde', turnId: 't1' })
    await $.agent.spawn({ prompt: 'A.', description: 'Alt eins', subagentType: 'Explore' } as never)
    await $.agent.spawn({ prompt: 'B.', description: 'Alt zwei', subagentType: 'Explore' } as never)
    for (const agentId of ['sub-1', 'sub-2']) {
      await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId, reason: 'answer' })
    }
    await $.turn.complete({ answer: 'fertig', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' })
    await $.turn.start({ text: 'Zweite Runde', turnId: 't2' })
    await $.agent.spawn({ prompt: 'C.', description: 'Neu', subagentType: 'Plan' } as never)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/aus früheren Runden: 2 Agenten/)
    expect(await screen(ui)).toMatch(/" *Neu *"/)
    expect(await screen(ui)).not.toMatch(/"Alt eins"/)
    await ui.unmount()
  })

  test('ein Hintergrundagent der Vorrunde, der in dieser Runde endet, bleibt als Kasten mit Rückweg', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Erste Runde', turnId: 't1' })
    await $.agent.spawn({ prompt: 'A.', description: 'Hintergrund', subagentType: 'Explore' } as never)
    await $.turn.complete({ answer: 'gestartet', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' })
    await $.turn.start({ text: 'Zweite Runde', turnId: 't2' })
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/" *Hintergrund *"/)
    expect(await screen(ui)).toMatch(/1 Antwort/)
    expect(await screen(ui)).not.toMatch(/aus früheren Runden/)
    await ui.unmount()
  })

  test('/clear beginnt den Baum neu, laufende Agenten bleiben stehen', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'P', description: 'Schon fertig', subagentType: 'Plan' } as never)
    await $.turn.complete({ turnId: 't1', agentId: 'sub-2', answer: 'ok', reason: 'answer', isAborted: false, durationMs: 5 } as never)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/Code lesen/)
    expect(text).not.toMatch(/Schon fertig/)
    expect(text).not.toMatch(/Prüf das Auth-Modul/)
    await ui.unmount()
  })

  test('ein neuer Start des Moduls behält den Baum', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Code lesen/)
    await ui.unmount()
  })

  test('nach /clear bleiben gespeichertes Modell und Denkstufe', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', effort: 'low' })
    await oneAgent($)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Sonnet · Low ▾')
    await ui.unmount()
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('nach /agent-tree clear bleibt die Wahl der Sitzung', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:opus' })
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('opus')
  })

  test('ein erneuter Start des Moduls überschreibt die Wahl der Sitzung nicht', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet' })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'choose:new:opus' })
    await ui.unmount()
    seen.stored.model = 'haiku'
    await startSession($)
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('opus')
  })

  test('Sitzungen ohne Bedienung übernehmen keine gespeicherte Wahl', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', effort: 'low' })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBeUndefined()
    expect(seen.toasts.join(' ')).not.toMatch(/gespeicherte Wahl/)
  })

  test('eine gespeicherte Wahl abseits von Standard meldet sich beim Start', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', effort: 'low' })
    await startSession($)
    expect(seen.toasts.join(' ')).toMatch(/gespeicherte Wahl für Unteragenten: Sonnet · Low/)
  })

  test('mit Standard meldet sich beim Start nichts', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: null, effort: null })
    await startSession($)
    expect(seen.toasts.join(' ')).not.toMatch(/gespeicherte Wahl/)
  })

  const limitAt = (month: number, day: number, hour: number, minute: number) => new Date(2026, month, day, hour, minute).toISOString()
  const limitWindows = [
    { kind: 'five_hour', percentUsed: 13, resetsAt: limitAt(9, 29, 1, 40) },
    { kind: 'seven_day', percentUsed: 84, resetsAt: limitAt(10, 2, 9, 0) },
  ]
  const measureLimits = ($: Engine, rateLimits: unknown[]) =>
    $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits, cost: { usd: 1.5 }, changed: ['context', 'rateLimits'] } as never)

  test('unten in der Leiste stehen das 5-Stunden- und das Wochenlimit', de, async ($, on) => {
    engine(on)
    await startSession($)
    await measureLimits($, limitWindows)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/5 h \S+ 13 % bis 01:40/)
    expect(text).toMatch(/Woche \S+ 84 % bis Mo\.? 09:00/)
    const texts = await ui.findAll({ type: 'Text' })
    const colorOf = (pattern: RegExp) => texts.find(f => pattern.test(f.text))?.props.color
    expect(colorOf(/Woche/)).toBeDefined()
    expect(colorOf(/Woche/)).not.toBe(colorOf(/^5 h /))
    await ui.unmount()
  })

  test('ohne Abo gibt es keine Zeile mit Limits', de, async ($, on) => {
    engine(on)
    await startSession($)
    await measureLimits($, [])
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).not.toMatch(/Woche|bis \d\d:\d\d/)
    await ui.unmount()
  })

  test('nach /clear bleiben die Limits stehen', de, async ($, on) => {
    engine(on)
    await startSession($)
    await measureLimits($, limitWindows)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Woche \S+ 84 %/)
    await ui.unmount()
  })

  test('beim Start liest die Leiste die Limits selbst', de, async ($, on) => {
    engine(on)
    on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: limitWindows } }) as never)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/5 h \S+ 13 %/)
    await ui.unmount()
  })

  test('die Limits auf Englisch', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await startSession($)
    await measureLimits($, limitWindows)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/5h \S+ 13% resets 01:40/)
    expect(text).toMatch(/week \S+ 84% resets Mon 09:00/)
    await ui.unmount()
  })

  test('der Kasten zeigt die Denkstufe, mit der der Unteragent läuft', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:sub-1')
    await ui.press({ key: 'effort:sub-1:low' })
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    const again = await $.ui.mount(pane(90))
    expect(await screen(again)).toMatch(/▮▯▯▯▯ low/)
    await again.unmount()
  })

  test('ein auf ein Modell mit Denkstufe umgestellter Agent bekommt die gewählte Stufe', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Los', turnId: 't1' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'pick:new')
    await ui.press({ key: 'effort:new:low' })
    await ui.unmount()
    await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
    const again = await $.ui.mount(pane(90))
    await steer(again, 'pick:sub-1')
    await again.press({ key: 'choose:sub-1:opus' })
    await again.unmount()
    await step($, { agentId: 'sub-1', noEffort: true })
    expect(seen.stepModels.at(-1)).toMatch(/opus/)
    expect(seen.stepEfforts.at(-1)).toBe('low')
  })

  test('nach dem Fortsetzen bleibt die gespeicherte Wahl', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', effort: 'low' })
    await oneAgent($)
    await $.session.end({ reason: 'resume', sessionId: 's1', resume: { id: 's2' } } as never)
    await $.agent.spawn({ prompt: 'P.', description: 'Neu', subagentType: 'Plan' } as never)
    expect(seen.spawnModels.at(-1)).toBe('sonnet')
  })

  test('ein erneuter Start meldet die gespeicherte Wahl nicht noch einmal', de, async ($, on) => {
    const seen = engine(on, [], {}, { model: 'sonnet', effort: 'low' })
    await startSession($)
    await startSession($)
    expect(seen.toasts.filter(t => /gespeicherte Wahl/.test(t))).toHaveLength(1)
  })

  const introOn = { options: { language: 'de', intro: true, tips: false } }
  const plantDots = /[█▀]/
  const plainDay = new Date(2026, 5, 15, 12).getTime()
  const introStart = async ($: Engine, on: On, saved: Record<string, unknown> = {}, now = plainDay) => {
    const clock = mock.clock(on, { now })
    const seen = engine(on, [], {}, saved)
    return { clock, seen }
  }

  test('beim Start baut sich das Logo auf, nach 2 s steht die normale Leiste', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1200)
    await ui.redraw()
    const growing = await screen(ui)
    expect(growing).toMatch(plantDots)
    expect(growing).toMatch(/AGENT TREE/)
    expect(growing).not.toMatch(/Sitzungsprotokoll/)
    await clock.advance(1000)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ein Klick überspringt das Intro', introOn, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'intro:skip' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('nach einem Update steht nach dem Intro die Karte mit dem Neuen, bis OK gedrückt wird', introOn, async ($, on) => {
    const { clock } = await introStart($, on, { seenVersion: '0.7.7' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(2200)
    await ui.redraw()
    const card = await screen(ui)
    expect(card).toContain(`AGENT TREE ${VERSION}`)
    expect(card).toMatch(/wurde aktualisiert/)
    expect(card).toMatch(/0\.7\.7 /)
    expect(card).toMatch(/Prompt-Cache und Auto-Compact im Blick/)
    expect(card).not.toMatch(/Verlauf: Klick zeigt deine Frage oder den Bericht/)
    expect(card).not.toMatch(/Läuft im Code Mode/)
    expect(card).not.toMatch(/Sitzungsprotokoll/)
    expect(card).toMatch(/\bOK\b/)
    await clock.advance(60_000)
    await ui.redraw()
    expect(await screen(ui)).toContain(`AGENT TREE ${VERSION}`)
    await ui.press({ key: 'notice:skip' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ohne Intro kommt die Karte direkt, weiter führt zur Leiste', de, async ($, on) => {
    await introStart($, on, { seenVersion: '0.7.6' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    const card = await screen(ui)
    expect(card).toContain(`AGENT TREE ${VERSION}`)
    expect(card).toMatch(/Prompt-Cache und Auto-Compact im Blick/)
    expect(card).not.toMatch(/Läuft im Code Mode/)
    await ui.press({ key: 'notice:skip' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('wird die Karte nie gezeichnet, gilt die Version nicht als gesehen', de, async ($, on) => {
    const { clock, seen } = await introStart($, on, { seenVersion: '0.7.7' })
    await startSession($)
    await clock.advance(6000)
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
  })

  test('wird die Leiste erst später geöffnet, steht die Karte fertig da', introOn, async ($, on) => {
    const { clock } = await introStart($, on, { seenVersion: '0.7.28' }, new Date(2026, 11, 23, 8).getTime())
    await startSession($)
    await clock.advance(60_000)
    const ui = await $.ui.mount(pane(90))
    const card = await screen(ui)
    expect(card).toContain(`AGENT TREE ${VERSION}`)
    expect(card).toContain('━'.repeat(20))
    await ui.press({ key: 'notice:skip' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ein Fenster mit älterer Fassung dreht die gemerkte Version nicht zurück', de, async ($, on) => {
    const { seen } = await introStart($, on, { seenVersion: '99.0.0' })
    await startSession($)
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
  })

  test('erst OK merkt die Version', de, async ($, on) => {
    const { clock, seen } = await introStart($, on, { seenVersion: '0.7.7' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(20_000)
    await ui.redraw()
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
    await ui.press({ key: 'notice:skip' })
    expect(seen.storeSets).toContainEqual({ key: 'seenVersion', value: VERSION })
    await ui.unmount()
  })

  test('bei einer Erstinstallation keine Karte, die Version wird gemerkt', de, async ($, on) => {
    const { seen } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(seen.storeSets).toContainEqual({ key: 'seenVersion', value: VERSION })
    await ui.unmount()
  })

  test('bei gleicher Version keine Karte und kein neuer Eintrag', de, async ($, on) => {
    const { seen } = await introStart($, on, { seenVersion: VERSION })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
    await ui.unmount()
  })

  test('ein bisheriger Nutzer ohne gemerkte Version sieht die Karte ohne alte Nummer', de, async ($, on) => {
    await introStart($, on, { star: 2 })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    const card = await screen(ui)
    expect(card).toContain(`AGENT TREE ${VERSION}`)
    expect(card).not.toMatch(/0\.7\.7 /)
    expect(card).not.toMatch(/▶/)
    await ui.unmount()
  })

  const typing = ($: Engine, on: On) => {
    on('prompt.edit', (_$, e) => ({ text: e.text.slice(0, e.start) + e.inputText + e.text.slice(e.end), cursor: e.start + e.inputText.length }))
    const host = $.prompt as unknown as { edit: (input: unknown) => Promise<unknown> }
    return (inputText: string) => host.edit({ origin: { kind: 'composer' }, text: '', cursor: 0, start: 0, end: 0, inputText })
  }

  test('nach dem Festtags-Intro kommt die Karte', introOn, async ($, on) => {
    const { clock } = await introStart($, on, { seenVersion: '0.7.28' }, new Date(2026, 11, 23, 8).getTime())
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(9100)
    await ui.redraw()
    expect(await screen(ui)).toContain(`AGENT TREE ${VERSION}`)
    await ui.unmount()
  })

  test('wer schon im Festtags-Intro tippt, sieht die Karte trotzdem, bis OK gedrückt wird', introOn, async ($, on) => {
    const { clock, seen } = await introStart($, on, { seenVersion: '0.7.28' }, new Date(2026, 11, 23, 8).getTime())
    const type = typing($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(3000)
    await ui.redraw()
    for (const key of ['h', 'a', 'l', 'l', 'o']) {
      await type(key)
      await clock.advance(120)
      await ui.redraw()
    }
    expect(await screen(ui)).toContain(`AGENT TREE ${VERSION}`)
    await clock.advance(20_000)
    await type('!')
    await ui.redraw()
    expect(await screen(ui)).toContain(`AGENT TREE ${VERSION}`)
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
    await ui.press({ key: 'notice:skip' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(seen.storeSets).toContainEqual({ key: 'seenVersion', value: VERSION })
    await ui.unmount()
  })

  test('eingebettet, ohne Klicks, schließt Tippen die Karte erst nach 5 s', de, async ($, on) => {
    const { clock, seen } = await introStart($, on, { seenVersion: '0.7.7' })
    const type = typing($, on)
    await startSession($)
    const base = pane(90)
    const ui = await $.ui.mount({ ...base, props: { ...base.props, placement: 'inline' } } as never)
    await clock.advance(4000)
    await type('h')
    await ui.redraw()
    expect(await screen(ui)).toContain(`AGENT TREE ${VERSION}`)
    expect(seen.storeSets.some(set => set.key === 'seenVersion')).toBe(false)
    await clock.advance(1500)
    await type('a')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    expect(seen.storeSets).toContainEqual({ key: 'seenVersion', value: VERSION })
    await ui.unmount()
  })

  test('an Weihnachten kommt das Logo mit Schmuck und Gruß, nach 9 s steht die Leiste', introOn, async ($, on) => {
    const { clock } = await introStart($, on, {}, new Date(2026, 11, 24, 18).getTime())
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(2600)
    await ui.redraw()
    const festive = await screen(ui)
    expect(festive).toMatch(plantDots)
    expect(festive).toMatch(/AGENT TREE/)
    expect(festive).toMatch(/Frohe Weihnachten!/)
    expect(festive).not.toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
    await clock.advance(6000)
    const later = await $.ui.mount(pane(90))
    expect(await screen(later)).not.toMatch(/Sitzungsprotokoll/)
    await clock.advance(600)
    await later.redraw()
    expect(await screen(later)).toMatch(/Sitzungsprotokoll/)
    await later.unmount()
  })

  test('an Neujahr in einer schmalen Leiste das normale Logo ohne Gruß', introOn, async ($, on) => {
    const { clock } = await introStart($, on, {}, new Date(2026, 11, 31, 20).getTime())
    await startSession($)
    const ui = await $.ui.mount(pane(36, 40))
    await clock.advance(1200)
    await ui.redraw()
    const shown = await screen(ui)
    expect(shown).not.toMatch(/neues Jahr/)
    await ui.unmount()
  })

  test('ab Werk kommt das Logo', { options: { language: 'de', tips: false } }, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1200)
    await ui.redraw()
    const shown = await screen(ui)
    expect(shown).toMatch(plantDots)
    expect(shown).not.toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('mit ausgeschalteter Option kein Intro', de, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('mit reduzierter Bewegung kein Intro', introOn, async ($, on) => {
    const { seen } = await introStart($, on)
    seen.settings.prefersReducedMotion = true
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ohne Bewegung kein Intro', { options: { language: 'de', intro: true, animate: false, tips: false } }, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ohne Bedienung kein Intro', introOn, async ($, on) => {
    await introStart($, on)
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ein erneuter Start durch Neuladen spielt kein zweites Intro', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(2100)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    await startSession($)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('eine Sitzung mit laufenden Agenten zeigt kein Intro', introOn, async ($, on) => {
    await introStart($, on)
    await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ohne Zeichnen endet das Intro nach 5 s', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    await clock.advance(5100)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('während des Intros gibt es genau einen Knopf, die Logozeilen sind Text', introOn, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    const buttons = await ui.findAll({ type: 'Button' })
    expect(buttons.map(b => String(b.key))).toEqual(['intro:skip'])
    expect(buttons[0]?.props.label).toBe('überspringen')
    expect((await ui.findAll({ type: 'Box' })).filter(f => String(f.key).startsWith('intro-row')).length).toBeGreaterThan(5)
    await ui.unmount()
  })

  test('das Logo behält seine Farben in jedem Aussehen, die Startzeilen folgen dem Aussehen', introOn, async ($, on) => {
    const look = { style: 'line', colors: 'light', light: 'standard' } as const
    const { clock } = await introStart($, on, { look })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1100)
    await ui.redraw()
    const colors = new Set((await ui.findAll({ type: 'Text' })).map(f => f.props.color).filter(Boolean))
    const allowed = new Set([...Object.values(LOGO_COLORS), LOGO_EMPTY, LOGO_FLASH, PALETTES.light.dim])
    expect(colors.has(LOGO_COLORS.O)).toBe(true)
    expect(colors.has(LOGO_COLORS.N)).toBe(true)
    expect([...colors].every(c => allowed.has(c as string))).toBe(true)
    await ui.unmount()
  })

  test('unter der Mindestbreite kein Intro', introOn, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(39))
    expect(await screen(ui)).not.toMatch(plantDots)
    await ui.unmount()
  })

  const runCommand = ($: Engine, args: string) =>
    $.command.run({ command: 'agent-tree', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })

  const brailleCount = (text: string) => [...text].filter(c => c === '█' || c === '▀').length

  test('/agent-tree intro spielt das Intro, auch bei ausgeschalteter Option', de, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    expect((await runCommand($, 'intro')).text).toMatch(/Intro läuft/)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1200)
    await ui.redraw()
    expect(await screen(ui)).toMatch(plantDots)
    expect(await screen(ui)).not.toMatch(/Sitzungsprotokoll/)
    await clock.advance(1000)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('/agent-tree intro mit Zusatz gibt es nicht und spielt nichts', de, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const answer = (await runCommand($, 'intro kaskade')).text
    expect(answer).toMatch(/gibt es nicht/)
    expect(answer).toMatch(/intro,/)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('Tippen in der Eingabe beendet das Intro, der Text bleibt, wie er ist', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    on('prompt.edit', (_$, e) => ({ text: e.text.slice(0, e.start) + e.inputText + e.text.slice(e.end), cursor: e.start + e.inputText.length }))
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(300)
    await ui.redraw()
    expect(brailleCount(await screen(ui))).toBeGreaterThan(0)
    const host = $.prompt as unknown as { edit: (input: unknown) => Promise<unknown> }
    const edited = await host.edit({ origin: { kind: 'composer' }, text: 'Ha', cursor: 2, start: 2, end: 2, inputText: 'l' })
    expect(edited).toEqual({ text: 'Hal', cursor: 3 })
    await clock.advance(1)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('/agent-tree intro nennt das Modell, auch wenn das Start-Intro aus war', de, async ($, on) => {
    const { clock } = await introStart($, on)
    on('session.model', () => ({ value: 'claude-haiku-5-5' }))
    await startSession($)
    await runCommand($, 'intro')
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1500)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Modell Haiku 5\.5/)
    await ui.unmount()
  })

  test('ein Intro, das nicht in die Leiste passt, treibt ihre Animation nicht an', de, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
    await runCommand($, 'intro')
    const ui = await $.ui.mount(pane(39))
    await ui.redraw()
    const before = await screen(ui)
    expect(before).toMatch(/Code lesen/)
    await clock.advance(40)
    await ui.redraw()
    expect(await screen(ui)).toBe(before)
    await ui.unmount()
  })

  test('am Ende bleibt das Logo stehen, bis die Leiste übernimmt', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1100)
    await ui.redraw()
    const grown = brailleCount(await screen(ui))
    expect(grown).toBeGreaterThan(50)
    for (let ms = 1100; ms < 1960; ms += 40) {
      await clock.advance(40)
      await ui.redraw()
      expect(brailleCount(await screen(ui))).toBe(grown)
    }
    await clock.advance(100)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('das Intro zeichnet sich von selbst neu, auch ohne Bewegung', { options: { language: 'de', intro: false, animate: false } }, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    await runCommand($, 'intro')
    const ui = await $.ui.mount(pane(90))
    const first = await screen(ui)
    for (let i = 0; i < 15; i++) await clock.advance(40)
    expect(brailleCount(await screen(ui))).toBeGreaterThan(0)
    expect(await screen(ui)).not.toBe(first)
    for (let i = 0; i < 45; i++) await clock.advance(40)
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('das Intro bleibt in der Höhe der Leiste und schneidet lange Zeilen', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    on('session.usage', () =>
      ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 35 }, { kind: 'seven_day', percentUsed: 8 }, { kind: 'spend_limit', percentUsed: 12 }] } }) as never,
    )
    await startSession($)
    await runCommand($, 'intro')
    const tooLow = await $.ui.mount(pane(90, 14))
    await clock.advance(1500)
    await tooLow.redraw()
    expect((await tooLow.findAll({ type: 'Box' })).filter(f => String(f.key).startsWith('intro-row'))).toHaveLength(0)
    await tooLow.unmount()
    for (const [cols, rows] of [[90, 20], [40, 20]] as const) {
      await runCommand($, 'intro')
      const ui = await $.ui.mount(pane(cols, rows))
      await clock.advance(1500)
      await ui.redraw()
      const rowsDrawn = (await ui.findAll({ type: 'Box' })).filter(f => String(f.key).startsWith('intro-row'))
      expect(rowsDrawn.length).toBeGreaterThan(0)
      expect(rowsDrawn.length).toBeLessThanOrEqual(rows - 3)
      const shown = [...rowsDrawn, ...(await ui.findAll({ type: 'Text' }))]
      expect(shown.every(f => [...f.text].length <= cols)).toBe(true)
      await ui.unmount()
    }
  })

  test('unter 14 Zeilen kein Intro', introOn, async ($, on) => {
    await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90, 13))
    expect(brailleCount(await screen(ui))).toBe(0)
    await ui.unmount()
  })

  test('eingebettet bleibt das Intro niedrig', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const inline = pane(90, 38)
    const ui = await $.ui.mount({ ...inline, props: { ...inline.props, placement: 'inline' } } as never)
    await clock.advance(1200)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/AGENT TREE/)
    const rowsDrawn = (await ui.findAll({ type: 'Box' })).filter(f => String(f.key).startsWith('intro-row'))
    expect(rowsDrawn.length).toBeGreaterThan(0)
    expect(rowsDrawn.length).toBeLessThanOrEqual(20)
    await ui.unmount()
  })

  test('ein neues Abspielen mitten im Intro beginnt von vorn', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(1200)
    await runCommand($, 'intro')
    await clock.advance(40)
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/AGENT TREE/)
    await clock.advance(1500)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/AGENT TREE/)
    await clock.advance(700)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('die Startzeilen bleiben während des Intros gleich', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(200)
    await $.turn.start({ text: 'Hallo', turnId: 't1' })
    await step($)
    await clock.advance(1300)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/AGENT TREE/)
    expect(await screen(ui)).not.toMatch(/Modell Opus/)
    await ui.unmount()
  })

  test('ein startender Agent beendet das Intro', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(300)
    await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Code lesen/)
    await ui.unmount()
  })

  test('eine unterdrückte erste Runde holt das Intro beim Neuladen nicht nach', introOn, async ($, on) => {
    await introStart($, on)
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('ein Neuladen mitten im Intro beginnt es nicht neu', introOn, async ($, on) => {
    const { clock } = await introStart($, on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await clock.advance(500)
    await startSession($)
    await clock.advance(1600)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Sitzungsprotokoll/)
    await ui.unmount()
  })

  test('englische Beschriftung, wenn die Sprache Englisch ist', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    for (const word of [/Main session/, /Reports/, /Session log/, /Sub-agent model: Default ▾/, /to sub-agents/]) expect(text).toMatch(word)
    expect(text).not.toMatch(/Hauptsitzung|Unteragenten|Sitzungsprotokoll/)
    expect(seen.status.at(-1)).toBe('Sub-agents [1/1]')
    await ui.unmount()
  })

  test('Tasten an den Knöpfen: m, 0 bis 4, x', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.hotkey).toBe('m')
    await steer(ui, 'pick:new')
    await ui.redraw()
    const keys = await Promise.all(
      ['choose:new:default', 'choose:new:haiku', 'choose:new:sonnet', 'choose:new:opus', 'choose:new:fable', 'picker:close'].map(async key => (await ui.find({ key }))?.props.hotkey),
    )
    expect(keys).toEqual(['0', '1', '2', '3', '4', 'x'])
    await ui.unmount()
  })

  test('die Desktop-App bekommt eine eigene Ansicht ohne Zeichenkunst', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount({ ...pane(90), surface: 'desktop' })
    const drawn = await screen(ui)
    expect(drawn).toMatch(/Opus 5\.5/)
    expect(drawn).toMatch(/Code lesen/)
    expect(drawn).not.toMatch(/[│┌▶░█]/)
    await ui.press({ key: 'select:sub-1' })
    await ui.redraw()
    expect(await ui.find({ key: 'halt:sub-1' })).toBeDefined()
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/"mono":true/)
    await ui.unmount()
    const terminal = await $.ui.mount(pane(90))
    expect(await screen(terminal)).toMatch(/AGENT TREE/)
    await terminal.unmount()
  })

  test('ein Claude Code ohne feste Schriftbreite bekommt die Reiter ohne sie', de, async ($, on) => {
    engine(on, [], { engine: '2.1.328' })
    await oneAgent($)
    const ui = await $.ui.mount({ ...pane(90), surface: 'desktop' })
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/"mono"/)
    expect(await screen(ui)).toMatch(/Code lesen/)
    await ui.unmount()
  })

  test('ein Klick auf den Typ zeigt Auftrag, Werkzeuge und letzte Antwort', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/Auftrag: Lies den Code\./)
    expect(text).toMatch(/Werkzeuge: 1 · liest auth\.ts/)
    expect(text).toMatch(/Zuletzt: noch keine Antwort/)
    expect((await ui.find({ key: 'halt:sub-1' }))?.props.hotkey).toBe('s')
    await steer(ui, 'detail:close')
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/Auftrag: /)
    await ui.unmount()
  })

  test('Details eines vorher gestarteten Agenten kommen aus seinem Verlauf', de, async ($, on) => {
    engine(on, [{ id: 'early-1', description: 'Vorher gestartet', type: 'Plan', status: 'running' }])
    on('session.messages', () =>
      ({
        value: [
          { role: 'user', text: 'Früher Auftrag mit Bearer abcdef123456', toolUses: [] },
          { role: 'assistant', text: 'Zwischenstand', toolUses: [] },
          { role: 'assistant', text: '', toolUses: [] },
        ],
      }) as never,
    )
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:early-1')
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/Auftrag: Früher Auftrag mit •••/)
    expect(text).toMatch(/Zuletzt: Zwischenstand/)
    await ui.unmount()
  })

  test('Stopp: Werkzeuge werden abgelehnt, der nächste Schritt endet den Agenten', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/hält an …/)
    const denied = await $.tool.call({ tool: 'Read', file_path: '/x/b.ts', agentId: 'sub-1' } as never)
    expect(JSON.stringify(denied)).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    const before = seen.stepModels.length
    const chunks: unknown[] = []
    const first = await step($, { agentId: 'sub-1', chunks })
    expect(chunks.map(c => (c as { kind: string }).kind)).toEqual(['text', 'tool', 'input', 'stop'])
    expect((chunks[1] as { id: string; name: string }).name).toBe('SubagentHandback')
    expect((chunks[1] as { id: string }).id).toMatch(/^toolu_01[A-Za-z0-9]{22}$/)
    expect(JSON.parse((chunks[2] as { json: string }).json)).toEqual({ message: 'Im Agent Tree vom Nutzer gestoppt, nach 1 Werkzeugaufruf.' })
    expect([seen.stepModels.length - before, first.stopReason, first.toolUses]).toEqual([
      0,
      'tool_use',
      [{ name: 'SubagentHandback', input: { message: 'Im Agent Tree vom Nutzer gestoppt, nach 1 Werkzeugaufruf.' } }],
    ])
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'Im Agent Tree vom Nutzer gestoppt.', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).not.toMatch(/deny/)
    const second = await step($, { agentId: 'sub-1' })
    expect([seen.stepModels.length - before, second.stopReason, second.toolUses.length]).toEqual([0, 'end_turn', 0])
    await $.turn.complete({ answer: second.answer, durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    await ui.press({ key: 'detail:close' })
    const text = await screen(ui)
    expect(text).toMatch(/○ gestoppt/)
    expect(text).toMatch(/Explore gestoppt/)
    expect(await step($)).toBeDefined()
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('Kosten der Sitzung stehen im Kasten der Hauptsitzung', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits: [], cost: { usd: 1.5 }, changed: ['context', 'cost'] } as never)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/Runde 1 · 1,50 \$/)
    expect(seen.status.at(-1)).toBe('Unteragenten [1/1] · Kontext [25 %] · 1,50 $')
    await ui.unmount()
  })

  test('ein Agent, der bei angefordertem Stopp selbst berichtet, endet normal', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    const own = await $.tool.call({ tool: 'SubagentHandback', message: 'Mein Bericht', agentId: 'sub-1' } as never)
    expect(JSON.stringify(own)).not.toMatch(/deny/)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await $.turn.complete({ answer: 'Mein Bericht', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/● fertig/)
    expect(text).not.toMatch(/○ gestoppt/)
    await ui.unmount()
  })

  test('lange Typen werden gekürzt statt umbrochen', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Lauf', turnId: 't1' })
    await $.agent.spawn({ prompt: 'P.', description: 'Messung', subagentType: 'performance-optimizer-extra' } as never)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'select:sub-1' }))?.props.label).toBe('performance-opti…')
    await ui.unmount()
  })

  test('ein Workflow ohne laufende Mitglieder zeigt Fehlschläge statt fertig', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Lauf', turnId: 't1' })
    for (let i = 1; i <= 3; i++) {
      await $.agent.spawn({ prompt: 'P.', description: `Teil ${i}`, subagentType: 'general-purpose', workflow: { runId: 'wf_f', agentIndex: i } } as never)
      await $.turn.complete({ answer: '', durationMs: 900, isAborted: false, turnId: 't1', agentId: `sub-${i}`, reason: 'error' })
    }
    const ui = await $.ui.mount(pane(38))
    expect(await screen(ui)).toMatch(/✗ 3 fehlgeschlagen · Workflow · 3/)
    await ui.unmount()
  })
})

describe('Korrektur', () => {
  async function openDetail($: Engine) {
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    return ui
  }

  const text = (row: Appended | undefined) => row?.message.content[0]?.text ?? ''

  test('Code Mode: der Stopp endet den Agenten ohne SubagentHandback', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    await ui.redraw()
    const denied = await $.tool.call({ tool: 'Bash', command: 'ping -c 20 127.0.0.1', agentId: 'sub-1' } as never)
    expect(JSON.stringify(denied)).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    const chunks: unknown[] = []
    const first = await step($, { agentId: 'sub-1', chunks })
    expect(chunks.map(c => (c as { kind: string }).kind)).toEqual(['text', 'stop'])
    expect([first.stopReason, first.toolUses]).toEqual(['end_turn', []])
    await $.turn.complete({ answer: first.answer, durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    await ui.press({ key: 'detail:close' })
    expect(await screen(ui)).toMatch(/○ gestoppt/)
    await ui.unmount()
  })

  test('Code Mode: eine Korrektur an einen laufenden Agenten geht per send, ohne Werkzeugnamen', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.unmount()
    expect(seen.appended.filter(row => row.agentId === 'sub-1').length).toBe(0)
    expect(seen.sent.length).toBe(1)
    expect(JSON.stringify(seen.sent[0]?.to)).toContain('sub-1')
    expect(seen.sent[0]?.text).toContain('Nur lesen')
    expect(seen.sent[0]?.text).toMatch(/in deinem Abschlussbericht/)
    expect(seen.sent[0]?.text).not.toMatch(/SubagentHandback/)
  })

  test('Code Mode: ein Codeblock steht als Schritt auf der Karte, und der Titel trägt das Kennzeichen', de, async ($, on) => {
    engine(on, [], { codeMode: true, stepTools: ['REPL', 'Poll'] })
    await oneAgent($)
    await step($, { agentId: 'sub-1' })
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toMatch(/CODE MODE/)
    expect(text).toMatch(/führt Code aus/)
    await ui.unmount()
  })

  test('Code Mode: die Korrektur geht per send ans Kind, der laufende Eltern-Agent bekommt nur eine Notiz', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-2')
    await ui.redraw()
    await sayCommand($, 'Nur lesen', 'sub-2')
    await ui.unmount()
    expect(seen.appended.some(row => row.agentId === 'sub-2')).toBe(false)
    expect(seen.appended.some(row => row.agentId === 'sub-1' && (row.message.content[0]?.text ?? '').includes('Nur lesen'))).toBe(true)
    expect(seen.sent.map(row => JSON.stringify(row.to))).toEqual(['"sub-2"'])
  })

  test('Code Mode: endet der Agent vor dem Lesen, bleibt die Korrektur geschickt und nichts geht nach', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/Korrektur: geschickt/)
    expect(seen.sent.length).toBe(1)
    expect(seen.status.some(line => /nicht zugestellt/.test(line))).toBe(false)
    await ui.unmount()
  })

  test('Code Mode: auch der kompakte Titel trägt das Kennzeichen', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90, 30))
    expect(await screen(ui)).toMatch(/CODE MODE/)
    await ui.unmount()
  })

  test('Code Mode: eine ungelesene Korrektur gilt nach einem Stopp als nicht zugestellt', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    const first = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ answer: first.answer, durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    await ui.unmount()
  })

  test('Code Mode: nach dem Stopp bleiben Aufrufe aus weiterlaufendem Code gesperrt', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    const first = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ answer: first.answer, durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const late = await $.tool.call({ tool: 'Bash', command: 'echo spaet', agentId: 'sub-1' } as never)
    expect(JSON.stringify(late)).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    await ui.unmount()
  })

  test('ohne Code Mode laufen Aufrufe eines gestoppten Agenten wie bisher an der Sperre vorbei', de, async ($, on) => {
    engine(on, [], { codeMode: false })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    await step($, { agentId: 'sub-1' })
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    const second = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ answer: second.answer, durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const late = await $.tool.call({ tool: 'Read', file_path: '/x/c.ts', agentId: 'sub-1' } as never)
    expect(JSON.stringify(late)).not.toMatch(/gestoppt/)
    await ui.unmount()
  })

  test('meldet die Werkzeugliste kein Code-Werkzeug, erkennt der erste Codeblock in einem Schritt den Code Mode', de, async ($, on) => {
    engine(on, [], { codeMode: false, stepTools: ['REPL'] })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).not.toMatch(/CODE MODE/)
    await $.turn.start({ text: 'Prüf das Auth-Modul', turnId: 't1' })
    await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
    await step($, { agentId: 'sub-1' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/CODE MODE/)
    expect(text).toMatch(/führt Code aus/)
    await ui.unmount()
  })

  test('ein am Codeblock erkannter Code Mode bleibt, wenn die Werkzeugliste erneut ohne Code-Werkzeug kommt', de, async ($, on) => {
    engine(on, [], { codeMode: false, stepTools: ['REPL'] })
    await oneAgent($)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/CODE MODE/)
    await ui.unmount()
  })

  test('ein Codeblock der Hauptsitzung erkennt den Code Mode, der Stopp eines Unteragenten kommt dann ohne Werkzeugaufruf', de, async ($, on) => {
    engine(on, [], { codeMode: false, mainStepTools: ['REPL'] })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toMatch(/CODE MODE/)
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    await steer(ui, 'halt:sub-1')
    const chunks: unknown[] = []
    await step($, { agentId: 'sub-1', chunks })
    expect(chunks.map(c => (c as { kind: string }).kind)).toEqual(['text', 'stop'])
    await ui.unmount()
  })

  test('Code Mode: Aufrufe eines normal beendeten Agenten bleiben erlaubt', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const later = await $.tool.call({ tool: 'Bash', command: 'echo weiter', agentId: 'sub-1' } as never)
    expect(JSON.stringify(later)).not.toMatch(/gestoppt/)
  })

  test('ohne Code Mode kein Kennzeichen und kein Codeschritt', de, async ($, on) => {
    engine(on, [], { codeMode: false, stepTools: ['Bash'] })
    await oneAgent($)
    await step($, { agentId: 'sub-1' })
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).not.toMatch(/CODE MODE/)
    expect(text).not.toMatch(/führt Code aus/)
    await ui.unmount()
  })

  test('eine Korrektur an einen laufenden Agenten geht per send, die Hauptsitzung erfährt sie', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.unmount()
    expect(seen.sent.length).toBe(1)
    expect(JSON.stringify(seen.sent[0]?.to)).toContain('sub-1')
    expect(seen.sent[0]?.text).toContain('Nur lesen')
    expect(seen.sent[0]?.text).toMatch(/Bericht über SubagentHandback/)
    expect(seen.appended.filter(row => row.agentId).length).toBe(0)
    expect(seen.appended.length).toBe(1)
    expect(text(seen.appended[0])).toContain('Code lesen')
    expect(text(seen.appended[0])).toContain('Nur lesen')
  })

  test('nach dem nächsten Schritt ist die Korrektur gelesen und hält die Rückgabe nicht mehr an', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).not.toMatch(/deny/)
  })

  test('an einen fertigen Agenten geht die Korrektur per send', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await openDetail($)
    await sayCommand($, 'Bitte noch die Tests')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    await ui.unmount()
    expect(seen.sent.length).toBe(1)
    expect(JSON.stringify(seen.sent[0]?.to)).toContain('sub-1')
    expect(seen.sent[0]?.text).toContain('Bitte noch die Tests')
    expect(seen.sent[0]?.text).toMatch(/Bericht über SubagentHandback/)
    expect(seen.appended.filter(row => row.agentId === 'sub-1').length).toBe(0)
  })

  test('eine ungelesene Korrektur hält SubagentHandback einmal an', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.unmount()
    const first = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(first)).toMatch(/deny/)
    expect(JSON.stringify(first)).toMatch(/neue Nachricht/)
    expect(JSON.stringify(first)).toMatch(/SubagentHandback erneut/)
    const second = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(second)).not.toMatch(/deny/)
  })

  test('ein angeforderter Stopp hat Vorrang vor der Korrektur', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await steer(ui, 'halt:sub-1')
    await ui.unmount()
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).not.toMatch(/neue Nachricht/)
  })

  test('leerer Text schickt nichts', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, '   ')
    await ui.redraw()
    expect(seen.appended.length + seen.sent.length).toBe(0)
    expect(await screen(ui)).not.toMatch(/Korrektur an/)
    await ui.unmount()
  })

  test('lehnt Claude Code die Zustellung ab, meldet sich die Korrektur in der Statuszeile und im Protokoll', de, async ($, on) => {
    const seen = engine(on, [], { send: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.redraw()
    expect(seen.appended.length + seen.sent.length).toBe(0)
    expect(seen.status.at(-1)).toMatch(/Korrektur nicht zugestellt/)
    await ui.press({ key: 'detail:close' })
    expect(await screen(ui)).toMatch(/Korrektur an Explore nicht zugestellt/)
    await ui.unmount()
  })

  test('ein langer Text geht ganz an den Agenten', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'x'.repeat(5000))
    await ui.unmount()
    expect(seen.sent[0]?.text).toContain('x'.repeat(5000))
  })
})

describe('Textfeld, Status und Stopp am Kasten', () => {
  async function openDetail($: Engine, columns = 90) {
    const ui = await $.ui.mount(pane(columns))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    return ui
  }

  test('in der Zeilenansicht bleibt das Zeichen der Korrektur trotz langer Beschreibung sichtbar', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const wide = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await wide.unmount()
    const ui = await $.ui.mount(pane(38))
    const label = String((await ui.find({ key: 'select:sub-1' }))?.props.label ?? '')
    expect(label).toMatch(/^läuft ✉ · Explore · /)
    await ui.unmount()
  })

  const finished = { answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' } as const

  test('nach einem angeforderten Stopp geht nichts weiter an den Agenten', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await ui.unmount()
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await $.turn.complete(finished)
    expect(seen.sent.length).toBe(1)
  })

  test('eine eingereihte Korrektur hält den Abschluss einmal an, nach dem Lesen geht er durch', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await ui.unmount()
    const held = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(held)).toMatch(/Bevor du abschließt/)
    await step($, { agentId: 'sub-1' })
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'OK, b.ts genommen', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).not.toMatch(/deny/)
  })

  test('endet ein Agent vor dem Lesen, bleibt die Korrektur geschickt und nichts geht nach; geweckt liest er sie', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await $.turn.complete(finished)
    await $.turn.complete(finished)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    expect(seen.sent.length).toBe(1)
    expect(seen.appended.some(row => (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(false)
    await step($, { agentId: 'sub-1' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: gelesen/)
    await ui.unmount()
  })

  test('ein Schritt während des Sendens der zweiten Korrektur zählt sie nicht als gelesen, beim Ende bleibt sie geschickt', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Erstens A')
    refuse.onSend = () => step($, { agentId: 'sub-1' })
    await sayCommand($, 'Zweitens B')
    refuse.onSend = undefined
    await $.turn.complete(finished)
    await ui.redraw()
    expect(seen.sent.length).toBe(2)
    const text = await screen(ui)
    expect(text).toMatch(/Korrektur: geschickt[^"]*Zweitens B/)
    expect(text).not.toMatch(/nicht zugestellt/)
    await ui.unmount()
  })

  test('scheitert dieselbe Korrektur beim zweiten Mal, bleibt die erste beim Ende geschickt', de, async ($, on) => {
    const refuse = { send: false }
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    refuse.send = true
    await sayCommand($, 'Nimm b.ts')
    refuse.send = false
    await $.turn.complete(finished)
    await ui.redraw()
    expect(seen.sent.length).toBe(1)
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    expect(seen.appended.some(row => (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(false)
    await ui.unmount()
  })

  test('mehrere Korrekturen gehen einzeln per send, beim Ende geht nichts nach', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Erstens A')
    await sayCommand($, 'Zweitens B')
    await ui.unmount()
    expect([seen.sent[0]?.text, seen.sent[1]?.text].join('|')).toMatch(/Erstens A[\s\S]*\|[\s\S]*Zweitens B/)
    await $.turn.complete(finished)
    expect(seen.sent.length).toBe(2)
  })

  test('nach /agent-tree clear gilt eine ungelesene Korrektur an einen laufenden Agenten beim Ende nicht als verloren', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    await $.turn.complete(finished)
    expect(seen.sent.length).toBe(1)
    expect(seen.status.some(line => /nicht zugestellt/.test(line))).toBe(false)
    expect(seen.appended.some(row => (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(false)
  })

  test('Code Mode: Korrektur, Stoppwunsch, der Agent endet selbst: geweckt wird er sofort gestoppt', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    const before = seen.stepModels.length
    const chunks: unknown[] = []
    await $.turn.start({ text: 'Nimm b.ts', turnId: 't2', agentId: 'sub-1' } as never)
    const woken = await step($, { agentId: 'sub-1', chunks })
    expect(chunks.map(c => (c as { kind: string }).kind)).toEqual(['text', 'stop'])
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await $.turn.complete({ ...finished, answer: woken.answer })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/○ gestoppt/)
    await ui.unmount()
  })

  test('Korrektur, Stoppwunsch, der Agent berichtet selbst: der Schritt mit der wartenden Nachricht wird gestoppt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    const before = seen.stepModels.length
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })

  test('Stoppwunsch überholt: nach eigener Abgabe und Ende wird ein Weckruf binnen 60 s gestoppt', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await $.turn.complete(finished)
    await clock.advance(59_000)
    const before = seen.stepModels.length
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })

  test('Stopp beim Wecken ohne turn.start: die Karte zeigt gestoppt, eine neue Nachricht des Nutzers läuft', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    await $.turn.complete({ ...finished, answer: woken.answer })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/○ gestoppt/)
    expect(JSON.stringify(seen.tree()?.log.at(-1))).toMatch(/"status":"stopped"/)
    const before = seen.stepModels.length
    await sayCommand($, 'Jetzt c.ts')
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('Stopp beim Wecken, das Ende des Weckrufs kommt nie an: eine neue Nachricht des Nutzers läuft trotzdem', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    await step($, { agentId: 'sub-1' })
    const before = seen.stepModels.length
    await sayCommand($, 'Jetzt c.ts')
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('nach einem Stopp beim Wecken läuft ein späterer Weckruf ohne Zutun des Nutzers normal', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    const woken = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ ...finished, answer: woken.answer })
    await ui.unmount()
    await clock.advance(120_000)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    const later = await $.ui.mount(pane(90))
    expect(await screen(later)).toMatch(/läuft/)
    const call = await $.tool.call({ tool: 'Bash', command: 'echo weiter', agentId: 'sub-1' } as never)
    expect(JSON.stringify(call)).not.toMatch(/gestoppt/)
    await later.unmount()
  })

  test('ein geweckter Agent ohne Startsignal steht beim ersten Schritt wieder als laufend da und lässt sich stoppen', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await $.turn.complete(finished)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/● fertig/)
    await step($, { agentId: 'sub-1' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/läuft/)
    await steer(ui, 'halt:sub-1')
    const before = seen.stepModels.length
    const stopped = await step($, { agentId: 'sub-1' })
    expect(stopped.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })

  test('die eigene Abgabe im Stopp zählt als Werkzeugaufruf', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'Mein Bericht', agentId: 'sub-1' } as never)
    expect(seen.tree()?.agents[0]?.toolCount).toBe(2)
    await ui.unmount()
  })

  test('Abgabe im Stopp, Ende mit Fehler, Fortsetzung und normales Ende: der nächste Weckruf läuft', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'Mein Bericht', agentId: 'sub-1' } as never)
    await $.turn.complete({ ...finished, answer: '', reason: 'error' })
    await $.turn.start({ text: 'weiter', turnId: 't2', agentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-1' })
    await $.turn.complete(finished)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('scheitert das Senden nach einem überholten Stopp, bleibt der Halt für den wartenden Weckruf bestehen', de, async ($, on) => {
    const refuse = { send: false }
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    refuse.send = true
    await sayCommand($, 'Jetzt c.ts')
    refuse.send = false
    const before = seen.stepModels.length
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })

  test('Stoppwunsch überholt: nach 60 s läuft ein geweckter Agent normal', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    await clock.advance(61_000)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(2)
    await ui.unmount()
  })

  test('Stoppwunsch überholt: schreibt der Nutzer dem Agenten danach selbst, läuft er', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    await sayCommand($, 'Mach doch weiter')
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('Stoppwunsch überholt: endet der Agent mit Fehler, wird ein späterer Weckruf nicht gestoppt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete({ ...finished, answer: '', reason: 'error' })
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('Stoppwunsch überholt: nach /agent-tree clear klebt der Stopp nicht an einem Agenten, der nicht mehr im Baum steht', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(finished)
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    await $.turn.complete({ ...finished, answer: woken.answer })
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    const later = await $.tool.call({ tool: 'Read', file_path: '/x/c.ts', agentId: 'sub-1' } as never)
    expect(JSON.stringify(later)).not.toMatch(/gestoppt/)
  })

  test('scheitert der Agent, während die Korrektur gesendet wird, gilt sie als nicht zugestellt', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await openDetail($)
    refuse.onSend = () => $.turn.complete({ ...finished, answer: '', reason: 'error' })
    await sayCommand($, 'Nimm b.ts')
    refuse.onSend = undefined
    await ui.redraw()
    expect(seen.sent.length).toBe(1)
    const text = await screen(ui)
    expect(text).toMatch(/Korrektur: nicht zugestellt/)
    expect(text).not.toMatch(/Korrektur: geschickt/)
    await ui.unmount()
  })

  test('einem Agenten im Stopp wird nichts mehr geschickt, die Nachricht gilt sofort als nicht zugestellt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    const said = await sayCommand($, 'Nimm b.ts')
    await ui.redraw()
    expect(seen.sent.length).toBe(0)
    expect(seen.appended.length).toBe(0)
    expect(said.text).toMatch(/nicht zugestellt/)
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    expect(seen.status.some(line => /Korrektur nicht zugestellt/.test(line))).toBe(true)
    await ui.unmount()
  })

  test('lehnt ein anderer Hook die eigene Abgabe ab, bleibt der Stopp bestehen', de, async ($, on) => {
    const seen = engine(on, [], { denyHandback: true })
    await oneAgent($)
    const ui = await openDetail($)
    await steer(ui, 'halt:sub-1')
    const own = await $.tool.call({ tool: 'SubagentHandback', message: 'Mein Bericht', agentId: 'sub-1' } as never)
    expect(JSON.stringify(own)).toMatch(/Regel/)
    const before = seen.stepModels.length
    const next = await step($, { agentId: 'sub-1' })
    expect(next.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })

  test('an einen fehlgeschlagenen Agenten geht nichts nach, die Korrektur gilt als nicht zugestellt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await $.turn.complete({ ...finished, answer: '', reason: 'error' })
    await ui.redraw()
    expect(seen.sent.length).toBe(1)
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    await ui.unmount()
  })

  test('gilt die Korrektur an ein Kind als nicht zugestellt, erfährt das auch der laufende Eltern-Agent', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    await sayCommand($, 'Nur lesen', 'sub-2')
    await $.turn.complete({ ...finished, agentId: 'sub-2', answer: '', reason: 'error' })
    expect(seen.appended.some(row => row.agentId === 'sub-1' && (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(true)
    expect(seen.appended.some(row => !row.agentId && (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(true)
  })

  test('ein beendeter Eltern-Agent bekommt keine Verlustnotiz', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    await sayCommand($, 'Nur lesen', 'sub-2')
    await $.turn.complete(finished)
    const before = seen.appended.length
    await $.turn.complete({ ...finished, agentId: 'sub-2', answer: '', reason: 'error' })
    expect(seen.appended.slice(before).some(row => row.agentId === 'sub-1')).toBe(false)
    expect(seen.appended.slice(before).some(row => !row.agentId && (row.message.content[0]?.text ?? '').includes('nicht mehr angekommen'))).toBe(true)
    expect(seen.status.some(line => /Korrektur nicht zugestellt/.test(line))).toBe(true)
  })

  test('endet der Eltern-Agent, während die Korrektur an sein Kind läuft, bekommt er keine Notiz', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    const seen = engine(on, [], refuse)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    refuse.onSend = () => $.turn.complete(finished)
    await sayCommand($, 'Nur lesen', 'sub-2')
    expect(seen.sent.some(row => JSON.stringify(row.to).includes('sub-1'))).toBe(false)
    expect(seen.appended.some(row => row.agentId === 'sub-1')).toBe(false)
  })

  test('nach einem Stopp bleibt keine ungelesene Korrektur als geschickt stehen', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await $.turn.complete(finished)
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    expect(seen.sent.length).toBe(1)
    await ui.unmount()
  })

  test('in der Zeilenansicht steht beim Stoppen „hält an“', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(38))
    await steer(ui, 'halt:sub-1')
    for (let i = 0; i < 3; i++) await ui.redraw()
    expect(String((await ui.find({ key: 'select:sub-1' }))?.props.label ?? '')).toMatch(/hält an/)
    await ui.unmount()
  })

  test('ein in dieser Runde beendeter Workflow bleibt sichtbar', de, async ($, on) => {
    engine(on)
    let tick = 1000
    on('clock.now', () => ({ value: (tick += 10) }) as never)
    await startSession($)
    await $.turn.start({ text: 'Lauf', turnId: 't1' })
    for (let i = 1; i <= 2; i++) {
      await $.agent.spawn({ prompt: 'P.', description: `Teil ${i}`, subagentType: 'general-purpose', workflow: { runId: 'wf_r', agentIndex: i } } as never)
    }
    await $.turn.complete({ answer: 'ok', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' })
    await $.turn.start({ text: 'Weiter', turnId: 't2' })
    for (let i = 1; i <= 2; i++) {
      await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't2', agentId: `sub-${i}`, reason: 'answer' })
    }
    const ui = await $.ui.mount(pane(38))
    expect(await screen(ui)).toMatch(/Workflow · 2/)
    await ui.unmount()
  })

  test('eine gelesene Korrektur wird beim Ende nicht nachgeschickt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await ui.unmount()
    await step($, { agentId: 'sub-1' })
    await $.turn.complete(finished)
    expect(seen.sent.length).toBe(1)
  })

  test('scheitert eine zweite Korrektur, bleibt die erste offen', de, async ($, on) => {
    const refuse = { send: false }
    engine(on, [], refuse)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Erste Korrektur')
    refuse.send = true
    await sayCommand($, 'Zweite Korrektur')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: geschickt[^"]*Erste Korrektur/)
    await ui.press({ key: 'detail:close' })
    expect(await screen(ui)).toMatch(/nicht zugestellt: Zweite Korrektur/)
    await ui.unmount()
  })

  test('ein per send neu gestarteter Agent liest die Korrektur schon im ersten Schritt', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    engine(on, [], refuse)
    await oneAgent($)
    await $.turn.complete(finished)
    refuse.onSend = () => step($, { agentId: 'sub-1' })
    const ui = await openDetail($)
    await sayCommand($, 'Nimm b.ts')
    await ui.unmount()
    const handback = await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    expect(JSON.stringify(handback)).not.toMatch(/deny/)
  })

  test('bei verschachtelten Agenten erfährt auch der laufende Eltern-Agent die Korrektur', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Prüfe.', description: 'Unterauftrag', subagentType: 'general-purpose', parentAgentId: 'sub-1' } as never)
    await step($, { agentId: 'sub-2' })
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-2')
    await ui.redraw()
    await sayCommand($, 'Nur lesen', 'sub-2')
    await ui.unmount()
    expect(seen.appended.some(row => row.agentId === 'sub-1' && (row.message.content[0]?.text ?? '').includes('Nur lesen'))).toBe(true)
    expect(seen.sent.some(row => JSON.stringify(row.to).includes('sub-1'))).toBe(false)
  })

  test('der Kasten zeigt geschickt und gelesen, der Detailkasten nennt den Stand', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await openDetail($)
    await sayCommand($, 'Nur lesen')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/läuft[^"]*✉/)
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    await step($, { agentId: 'sub-1' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/läuft[^"]*✓/)
    expect(await screen(ui)).toMatch(/Korrektur: gelesen/)
    await ui.unmount()
  })

  test('der Stopp-Knopf am Kasten stoppt den Agenten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    expect(await ui.find({ key: 'halt:sub-1' })).toBeDefined()
    await steer(ui, 'halt:sub-1')
    await ui.redraw()
    expect(await ui.find({ key: 'halt:sub-1' })).toBeUndefined()
    expect(await screen(ui)).toMatch(/hält an …/)
    const denied = await $.tool.call({ tool: 'Read', file_path: '/x/b.ts', agentId: 'sub-1' } as never)
    expect(JSON.stringify(denied)).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    await ui.unmount()
  })

})

describe('Sichtbarkeit beim Korrigieren', () => {
  test('der Agent mit offenem Detailkasten bleibt sichtbar', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'B.', description: 'Tests prüfen', subagentType: 'general-purpose' } as never)
    await $.agent.spawn({ prompt: 'C.', description: 'Doku holen', subagentType: 'general-purpose' } as never)
    for (const name of ['D', 'E', 'F']) await $.agent.spawn({ prompt: `${name}.`, description: `Teil ${name}`, subagentType: 'general-purpose' } as never)
    for (const id of ['sub-2', 'sub-3', 'sub-4', 'sub-5', 'sub-6']) await step($, { agentId: id })
    const tall = await $.ui.mount(pane(73, 90))
    await steer(tall, 'detail:sub-6')
    await tall.unmount()
    const ui = await $.ui.mount(pane(73, 34))
    expect(await screen(ui)).toMatch(/weitere/)
    expect(await ui.find({ key: 'ag:sub-6' })).toBeDefined()
    await ui.unmount()
  })
})

describe('Modellwahl, Zeile und Fokus', () => {
  test('die Modellwahl heißt Unteragenten-Modell', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect((await ui.find({ key: 'pick:new' }))?.props.label).toBe('Unteragenten-Modell: Standard ▾')
    await ui.unmount()
  })

  test('die Zeile „an Unteragenten“ bricht bei schmaler Leiste um', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(62))
    expect(await screen(ui)).toMatch(/"key":"label","flexDirection":"row","flexWrap":"wrap"/)
    await ui.unmount()
  })
})
