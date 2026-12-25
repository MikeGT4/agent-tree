// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { PALETTES } from '../hooks/looks.ts'
import { agents, agentWithModel, clashOf, de, en, engine, has, oneAgent, pane, sayCommand, screen, startSession, steer, step, twoAgents } from './pane-kit.ts'

describe('Gleiche Datei', () => {
  test('gleicher Name in zwei Ordnern warnt nicht', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/index.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/test/index.ts', agentId: 'sub-2' } as never)
    const s = tree()
    expect([clashOf(s, 'sub-1'), clashOf(s, 'sub-2')]).toEqual([undefined, undefined])
  })

  test('dieselbe Datei warnt beide laufenden Agenten', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)
    const s = tree()
    expect(clashOf(s, 'sub-1')).toEqual({ file: 'api.ts', with: 'sub-2' })
    expect(clashOf(s, 'sub-2')).toEqual({ file: 'api.ts', with: 'sub-1' })
  })

  test('absoluter und relativer Pfad derselben Datei warnen', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/src/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: 'src/api.ts', agentId: 'sub-2' } as never)
    const s = tree()
    expect(clashOf(s, 'sub-1')).toEqual({ file: 'api.ts', with: 'sub-2' })
    expect(clashOf(s, 'sub-2')).toEqual({ file: 'api.ts', with: 'sub-1' })
  })

  test('Hauptsitzung und Agent an derselben Datei', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    expect(clashOf(tree(), 'sub-1')).toEqual({ file: 'api.ts', with: 'main' })
  })

  test('endet einer, verschwindet die Warnung beim anderen', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-2', reason: 'answer' })
    expect(clashOf(tree(), 'sub-1')).toBeUndefined()
  })

  test('meldet sich vor dem zweiten Schreiben, einmal je Datei', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    const held = (await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)) as { deny?: string }
    expect(held.deny).toBe('Agent Tree: Agent A already changed api.ts during this run. Read the file again, then make your change.')
    expect(clashOf(tree(), 'sub-2')).toEqual({ file: 'api.ts', with: 'sub-1' })
    const again = (await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)) as { deny?: string }
    expect(again.deny).toBeUndefined()
  })

  test('nach dem Ende des ersten Agenten kein Halt', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const free = (await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)) as { deny?: string }
    expect(free.deny).toBeUndefined()
  })

  test('Hauptsitzung wird vor einer Datei des Agenten gewarnt', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Write', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    const held = (await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts' } as never)) as { deny?: string }
    expect(held.deny).toContain('Agent A already changed api.ts')
  })

  test('Lesen hält nicht an', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    const read = (await $.tool.call({ tool: 'Read', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)) as { deny?: string }
    expect(read.deny).toBeUndefined()
  })

  test('kein Pfad im Zustand', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/geheim/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Read', file_path: '/p/geheim/b.ts', agentId: 'sub-2' } as never)
    const text = JSON.stringify(tree())
    expect(text).toContain('api.ts')
    expect(text.includes('geheim')).toBe(false)
  })
})

describe('Kontext je Agent in der Leiste', () => {
  test('gleiches Modell wie die Hauptsitzung: Prozent statt Tokenzahl', de, async ($, on) => {
    engine(on)
    await agentWithModel($, 'claude-opus-5-5')
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toContain('16 %')
    expect(text.includes('läuft · 32k')).toBe(false)
    await ui.unmount()
  })

  test('anderes Modell: Tokenzahl wie bisher', de, async ($, on) => {
    engine(on)
    await agentWithModel($, 'claude-haiku-5-5')
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toContain('läuft · 32k')
    expect(text.includes('16 %')).toBe(false)
    await ui.unmount()
  })

  test('jedes Farbschema hat eine Warnfarbe', () => {
    for (const palette of Object.values(PALETTES)) expect(typeof (palette as { warn?: string }).warn).toBe('string')
  })
})

describe('Aktionszeile', () => {
  test('ohne Auswahl: Hinweis und keine Hebel im Baum', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).toContain('Kasten anklicken')
    expect([has(text, 'halt:sub-1'), has(text, 'write:sub-1'), has(text, 'select:sub-1')]).toEqual([false, false, true])
    await ui.unmount()
  })

  test('gewählter Agent: Knöpfe in Worten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    for (const key of ['halt:sub-1', 'write:sub-1', 'pick:sub-1', 'detail:sub-1']) expect(has(text, key)).toBe(true)
    expect(text).toContain('Stoppen')
    expect(text).toContain('Schreiben')
    await ui.unmount()
  })

  test('Rückmeldung nach der Modellwahl', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'pick:sub-1' })
    await ui.press({ key: 'choose:sub-1:opus' })
    const text = await screen(ui)
    expect(text).toContain('Modell auf Opus gestellt')
    expect(text).toContain('nächsten Schritt')
    await ui.unmount()
  })

  test('schmale Leiste: alle Knöpfe da', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(40))
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    for (const key of ['halt:sub-1', 'write:sub-1', 'pick:sub-1', 'detail:sub-1']) expect(has(text, key)).toBe(true)
    await ui.unmount()
  })

  test('Zeilenmodus: Auswahl über die Zeile des Agenten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(30))
    expect(has(await screen(ui), 'select:sub-1')).toBe(true)
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    for (const key of ['halt:sub-1', 'write:sub-1', 'pick:sub-1', 'detail:sub-1']) expect(has(text, key)).toBe(true)
    await ui.unmount()
  })

  test('gewählter Agent nach /agent-tree clear entfernt: Hinweis statt Knöpfe', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    expect(has(await screen(ui), 'detail:sub-1')).toBe(true)
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    const text = await screen(ui)
    expect(has(text, 'detail:sub-1')).toBe(false)
    expect(text).toContain('Kasten anklicken')
    await ui.unmount()
  })

  test('Workflow gewählt: keine Knöpfe', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: 'Bau das', turnId: 't1' })
    await step($)
    await $.agent.spawn({ prompt: 'P.', description: 'Teil 1', subagentType: 'general-purpose', workflow: { runId: 'wf_x', agentIndex: 0 } } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:wf:wf_x' })
    const text = await screen(ui)
    expect(text).toContain('Workflow')
    expect([has(text, 'halt:sub-1'), has(text, 'write:sub-1'), has(text, 'pick:sub-1')]).toEqual([false, false, false])
    await ui.unmount()
  })

  test('gleiche Datei: Warnung in der Zeile', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/api.ts', agentId: 'sub-2' } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    expect(text).toContain('⚠ Agent B ändert api.ts auch')
    await ui.unmount()
  })

  test('englisch: Hinweis und Knöpfe auf Englisch', en, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).toContain('Click a box')
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    expect(text).toContain('Stop')
    expect(text).toContain('Write')
    await ui.unmount()
  })
})

describe('Detailkasten', () => {
  async function details($: Engine) {
    await oneAgent($)
    await $.tool.call({ tool: 'Edit', file_path: '/x/api.ts', agentId: 'sub-1' } as never)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    return ui
  }

  test('zeigt gelesene und geänderte Dateien', de, async ($, on) => {
    engine(on)
    const ui = await details($)
    const text = await screen(ui)
    expect(text).toContain('Gelesen: auth.ts')
    expect(text).toContain('Geändert: api.ts')
    await ui.unmount()
  })

  test('hat kein Eingabefeld und keinen Stopp-Knopf', de, async ($, on) => {
    engine(on)
    const ui = await details($)
    const text = await screen(ui)
    expect(text.includes('"key":"say:')).toBe(false)
    expect(has(text, 'stop:sub-1')).toBe(false)
    await ui.unmount()
  })
})

describe('Auswahl über Runden', () => {
  test('ein gewählter Agent aus einer früheren Runde fällt auf den Hinweis zurück', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    expect(has(await screen(ui), 'detail:sub-1')).toBe(true)
    await $.turn.complete({ answer: 'fertig', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' })
    await $.turn.start({ text: 'Nächste Runde', turnId: 't2' })
    await ui.redraw()
    const text = await screen(ui)
    expect(has(text, 'detail:sub-1')).toBe(false)
    expect(text).toContain('Kasten anklicken')
    await ui.unmount()
  })
})

describe('Platz und Hebel in der Leiste', () => {
  test('ein gewählter Kasten behält seine Nachbarn in der Reihe', de, async ($, on) => {
    engine(on)
    await agents($, 3)
    for (const rows of [40, 44, 47]) {
      const ui = await $.ui.mount(pane(67, rows))
      if (!has(await screen(ui), 'actions:close')) await ui.press({ key: 'select:sub-3' })
      const text = await screen(ui)
      expect([rows, has(text, 'actions:close'), ...['sub-1', 'sub-2', 'sub-3'].map(id => has(text, `select:${id}`))]).toEqual([rows, true, true, true, true])
      await ui.unmount()
    }
  })

  test('ein gewählter Kasten hinter der Grenze wird eingeblendet', de, async ($, on) => {
    engine(on)
    await agents($, 6)
    const tall = await $.ui.mount(pane(67, 90))
    await tall.press({ key: 'select:sub-5' })
    await tall.unmount()
    const ui = await $.ui.mount(pane(67, 47))
    expect(has(await screen(ui), 'select:sub-5')).toBe(true)
    await ui.unmount()
  })

  test('Details stehen anstelle des Protokolls', de, async ($, on) => {
    engine(on)
    await agents($, 3)
    await $.tool.call({ tool: 'Read', file_path: '/p/src/auth.ts', agentId: 'sub-1' } as never)
    const ui = await $.ui.mount(pane(67, 47))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'detail:sub-1' })
    const text = await screen(ui)
    expect(text).toContain('Gelesen: auth.ts')
    expect(text.includes('Sitzungsprotokoll')).toBe(false)
    await ui.unmount()
  })

  test('Details stehen kompakt unter der Aktionszeile, ohne Limits und Hilfezeile', de, async ($, on) => {
    engine(on)
    await agents($, 3)
    await $.tool.call({ tool: 'Read', file_path: '/p/src/auth.ts', agentId: 'sub-1' } as never)
    await $.session.measure({
      context: { window: 200000, tokens: 50000, percent: 25 },
      rateLimits: [{ kind: 'seven_day', percentUsed: 30, resetsAt: new Date(2026, 10, 11, 22, 0).toISOString() }],
      cost: { usd: 1.5 },
      changed: ['context', 'rateLimits'],
    } as never)
    const ui = await $.ui.mount(pane(67, 46))
    await ui.press({ key: 'select:sub-1' })
    expect(await screen(ui)).toContain('Woche')
    await ui.press({ key: 'detail:sub-1' })
    const text = await screen(ui)
    expect(text.includes('Woche')).toBe(false)
    expect(text.split('general-purpose · Agent 1').length - 1).toBe(1)
    expect(has(text, 'detail:close')).toBe(true)
    expect(text.includes('ctrl+x tab')).toBe(false)
    await ui.press({ key: 'detail:close' })
    expect(await screen(ui)).toContain('ctrl+x tab')
    await ui.unmount()
  })

  test('× in der Titelzeile schließt Auswahl, Wahl und Details', de, async ($, on) => {
    engine(on)
    await agents($, 2)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'detail:sub-1' })
    let text = await screen(ui)
    expect(has(text, 'actions:close')).toBe(true)
    await ui.press({ key: 'actions:close' })
    text = await screen(ui)
    expect([has(text, 'actions:close'), has(text, 'detail:close'), has(text, 'halt:sub-1')]).toEqual([false, false, false])
    expect(text).toContain('Kasten anklicken')
    await ui.press({ key: 'select:sub-2' })
    await ui.press({ key: 'pick:sub-2' })
    await ui.press({ key: 'actions:close' })
    expect(has(await screen(ui), 'choose:sub-2:opus')).toBe(false)
    await ui.unmount()
  })

  test('abgelehnte Änderung zählt nicht und warnt nicht', de, async ($, on) => {
    const { tree } = engine(on, [], { denyEdit: true })
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/denyEdit/api.ts' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/denyEdit/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/denyEdit/api.ts', agentId: 'sub-2' } as never)
    const s = tree()
    expect([clashOf(s, 'sub-1'), clashOf(s, 'sub-2'), s.agents.find(n => n.id === 'sub-1')?.changed]).toEqual([undefined, undefined, undefined])
  })

  test('gescheiterte Änderung zählt nicht und warnt nicht', de, async ($, on) => {
    const { tree } = engine(on, [], { failEdit: true })
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/failEdit/api.ts' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/failEdit/api.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/failEdit/api.ts', agentId: 'sub-2' } as never)
    const s = tree()
    expect([clashOf(s, 'sub-1'), clashOf(s, 'sub-2'), s.agents.find(n => n.id === 'sub-1')?.changed]).toEqual([undefined, undefined, undefined])
  })


  test('drei an einer Datei: endet die Hauptsitzung, warnen die beiden anderen weiter', de, async ($, on) => {
    const { tree } = engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/drei/x.ts' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/drei/x.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/drei/x.ts', agentId: 'sub-2' } as never)
    await $.turn.complete({ answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' } as never)
    const s = tree()
    expect([clashOf(s, 'sub-1'), clashOf(s, 'sub-2')]).toEqual([{ file: 'x.ts', with: 'sub-2' }, { file: 'x.ts', with: 'sub-1' }])
  })

  test('Auswahlwechsel schließt die Details des alten Agenten', de, async ($, on) => {
    engine(on)
    await agents($, 2)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'detail:sub-1' })
    await ui.press({ key: 'select:sub-2' })
    const text = await screen(ui)
    expect([has(text, 'detail:close'), has(text, 'halt:sub-2')]).toEqual([false, true])
    await ui.unmount()
  })

  test('beendeter Agent: kein Pfeil und kein Hinweis zur Modellwahl', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'pick:sub-1' })
    await ui.press({ key: 'choose:sub-1:sonnet' })
    await $.turn.complete({ answer: 'fertig', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' } as never)
    await ui.redraw()
    const text = await screen(ui)
    expect([text.includes('→ Sonnet'), text.includes('nächsten Schritt')]).toEqual([false, false])
    await ui.unmount()
  })

  test('Modellwechsel passt in den Kasten', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'pick:sub-1' })
    await ui.press({ key: 'choose:sub-1:sonnet' })
    expect(await screen(ui)).toContain('Haiku → Sonnet')
    await ui.unmount()
  })

  test('Denkstufe mit eigenem Knopf, er öffnet die Wahl', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    const text = await screen(ui)
    expect(has(text, 'level:sub-1')).toBe(true)
    expect(text).toContain('Denkstufe: Medium ▾')
    await ui.press({ key: 'level:sub-1' })
    expect(has(await screen(ui), 'effort:sub-1:high')).toBe(true)
    await ui.unmount()
  })

  test('die Wahl für einen Agenten steht unter der Aktionszeile', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-1' })
    await ui.press({ key: 'pick:sub-1' })
    const text = await screen(ui)
    expect(text.indexOf('"key":"choose:sub-1:opus"')).toBeGreaterThan(text.indexOf('"key":"halt:sub-1"'))
    await ui.unmount()
  })

  test('eine neue Sitzung vergisst die Dateien der alten', de, async ($, on) => {
    const { tree } = engine(on)
    await startSession($)
    await $.turn.start({ text: 'Bau das', turnId: 't1' })
    await step($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/neu/api.ts' } as never)
    await agents($, 1)
    await $.tool.call({ tool: 'Edit', file_path: '/p/neu/api.ts', agentId: 'sub-1' } as never)
    expect(clashOf(tree(), 'sub-1')).toBeUndefined()
  })
})

describe('Vom Detailkasten zum ganzen Bericht', () => {
  test('der Knopf im Detailkasten öffnet den Tab Berichte für diesen Agenten', de, async ($, on) => {
    engine(on)
    on('session.messages', () => ({ value: [{ role: 'user', text: 'Voller Auftrag', toolUses: [] }, { role: 'assistant', text: 'Volle Antwort', toolUses: [] }] }) as never)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    expect((await ui.find({ key: 'report:sub-1' }))?.props.label).toBe('ganzer Bericht ›')
    await ui.press({ key: 'report:sub-1' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"reports-view"')
    expect(text).toContain('Agent A')
    expect(text).toContain('Volle Antwort')
    await ui.unmount()
  })
})

describe('Stopp beim Wecken und Senden an endende Agenten', () => {
  const done1 = { answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' } as const
  async function detail($: Engine) {
    const ui = await $.ui.mount(pane(90))
    await steer(ui, 'detail:sub-1')
    await ui.redraw()
    return ui
  }

  test('nach dem Stopp beim Wecken läuft der Agent auf eine neue Nachricht wieder', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await detail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(done1)
    await $.turn.start({ text: 'Nimm b.ts', turnId: 't2', agentId: 'sub-1' } as never)
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    await $.turn.complete({ ...done1, answer: woken.answer })
    await sayCommand($, 'Jetzt c.ts')
    await $.turn.start({ text: 'Jetzt c.ts', turnId: 't3', agentId: 'sub-1' } as never)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('der Stopp beim Wecken übersteht /agent-tree clear', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await detail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(done1)
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    const before = seen.stepModels.length
    const woken = await step($, { agentId: 'sub-1' })
    expect(woken.answer).toMatch(/Im Agent Tree vom Nutzer gestoppt/)
    expect(seen.stepModels.length - before).toBe(0)
  })

  test('nach einem zugestellten Stopp läuft der Agent auf eine neue Nachricht wieder', de, async ($, on) => {
    const seen = engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await detail($)
    await sayCommand($, 'Nimm b.ts')
    await steer(ui, 'halt:sub-1')
    const stopped = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ ...done1, answer: stopped.answer })
    await sayCommand($, 'Jetzt c.ts')
    await $.turn.start({ text: 'Jetzt c.ts', turnId: 't3', agentId: 'sub-1' } as never)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('abgebrochen während des Sendens: nicht zugestellt', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    engine(on, [], refuse)
    await oneAgent($)
    const ui = await detail($)
    refuse.onSend = () => $.turn.complete({ ...done1, answer: '', isAborted: true })
    await sayCommand($, 'Nimm b.ts')
    refuse.onSend = undefined
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: nicht zugestellt/)
    await ui.unmount()
  })

  test('gescheitert während des Sendens: Statuszeile', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    const seen = engine(on, [], refuse)
    await oneAgent($)
    refuse.onSend = () => $.turn.complete({ ...done1, answer: '', reason: 'error' })
    await sayCommand($, 'Nimm b.ts')
    refuse.onSend = undefined
    expect(seen.status.some(line => /Korrektur nicht zugestellt/.test(line))).toBe(true)
  })

  test('gescheitert während des Sendens: Antwort des Befehls', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    engine(on, [], refuse)
    await oneAgent($)
    refuse.onSend = () => $.turn.complete({ ...done1, answer: '', reason: 'error' })
    const reply = await sayCommand($, 'Nimm b.ts')
    refuse.onSend = undefined
    expect(String((reply as { text?: string }).text)).toMatch(/nicht zugestellt/)
  })

  test('erkannter Code Mode steuert nach erneutem Start den Stopp', de, async ($, on) => {
    engine(on, [], { codeMode: false, stepTools: ['REPL'] })
    await oneAgent($)
    await startSession($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    const chunks: unknown[] = []
    await step($, { agentId: 'sub-1', chunks })
    expect(chunks.map(c => (c as { kind: string }).kind)).toEqual(['text', 'stop'])
    await ui.unmount()
  })

  test('eine zugestellte Nachricht an einen gestoppten Agenten gilt als geschickt', de, async ($, on) => {
    engine(on, [], { codeMode: true })
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    const stopped = await step($, { agentId: 'sub-1' })
    await $.turn.complete({ ...done1, answer: stopped.answer })
    await sayCommand($, 'Jetzt c.ts')
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Korrektur: geschickt/)
    await ui.unmount()
  })
})

describe('Gehaltener Stopp: Zeitfenster, Marken und Bereinigung', () => {
  const done1 = { answer: 'OK', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' } as const
  const done2 = { ...done1, agentId: 'sub-2' } as const
  async function detail($: Engine, id = 'sub-1') {
    const ui = await $.ui.mount(pane(90))
    await steer(ui, `detail:${id}`)
    await ui.redraw()
    return ui
  }

  test('Weckruf während des Sendens nach überholtem Stopp läuft', de, async ($, on) => {
    const refuse: { onSend?: () => Promise<unknown> } = {}
    const seen = engine(on, [], refuse)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(done1)
    const before = seen.stepModels.length
    refuse.onSend = () => step($, { agentId: 'sub-1' })
    await sayCommand($, 'Mach weiter')
    refuse.onSend = undefined
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('Nachricht zwischen Abgabe und Ende: Weckruf läuft', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await sayCommand($, 'Doch weiter')
    await $.turn.complete(done1)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('clear zwischen Abgabe und Ende: Weckruf wird gestoppt', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await ui.unmount()
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    await $.turn.complete(done1)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(0)
  })

  test('Abgabe ohne Korrektur, Schritt vor dem Ende läuft', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(1)
    await ui.unmount()
  })

  test('abgelaufene Einträge anderer Agenten werden entfernt', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    await $.agent.spawn({ prompt: 'Zweiter.', description: 'Zweiter', subagentType: 'Explore' } as never)
    await step($, { agentId: 'sub-2' })
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(done1)
    await clock.advance(61_000)
    await steer(ui, 'detail:sub-2')
    await ui.redraw()
    await steer(ui, 'halt:sub-2')
    await $.turn.complete(done2)
    const wake = seen.tree().stopWake ?? {}
    expect(Object.keys(wake)).toEqual(['sub-2'])
    await ui.unmount()
  })
  test('nach Ablauf geweckt, normal beendet: ein weiterer Weckruf läuft', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.tool.call({ tool: 'SubagentHandback', message: 'OK', agentId: 'sub-1' } as never)
    await $.turn.complete(done1)
    await clock.advance(61_000)
    await $.turn.start({ text: 'Weiter', turnId: 't2', agentId: 'sub-1' } as never)
    const first = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    const ranFirst = seen.stepModels.length - first
    await $.tool.call({ tool: 'SubagentHandback', message: 'Fertig', agentId: 'sub-1' } as never)
    await $.turn.complete({ ...done1, turnId: 't2', answer: 'Fertig' })
    await $.turn.start({ text: 'Noch was', turnId: 't3', agentId: 'sub-1' } as never)
    const second = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect([ranFirst, seen.stepModels.length - second]).toEqual([1, 1])
    await ui.unmount()
  })

  test('genau 60 s nach dem Ende wird der Weckruf noch gestoppt', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    const ui = await detail($)
    await steer(ui, 'halt:sub-1')
    await $.turn.complete(done1)
    await clock.advance(60_000)
    const before = seen.stepModels.length
    await step($, { agentId: 'sub-1' })
    expect(seen.stepModels.length - before).toBe(0)
    await ui.unmount()
  })
})
