// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { PALETTES } from '../hooks/looks.ts'
import { pathMark } from '../hooks/model.ts'
import { wordsFor } from '../hooks/words.ts'
import { agents, de, en, engine, has, oneAgent, pane, screen, settled, startSession, step, twoAgents, usage } from './pane-kit.ts'

describe('Tabs', () => {
  const TAB_KEYS = ['tab:tree', 'tab:reports', 'tab:files', 'tab:log', 'tab:usage', 'tab:terminals', 'tab:help']

  test('die Leiste zeigt sieben Tabs als Reiter, der Baum ist gewählt', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    for (const key of TAB_KEYS) expect(await ui.find({ key })).toBeDefined()
    const text = await screen(ui)
    for (const word of ['Baum', 'Berichte', 'Dateien', 'Verlauf', 'Kosten', 'Fenster', '?']) expect(text).toContain(word)
    expect(text).toContain('"key":"tab-tops"')
    expect(text).toContain('"key":"main"')
    await ui.unmount()
  })

  test('ein anderer Tab nimmt den Baum weg, der Tab Baum holt ihn zurück', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    expect(await screen(ui)).not.toContain('"key":"main"')
    await ui.press({ key: 'tab:tree' })
    await ui.redraw()
    expect(await screen(ui)).toContain('"key":"main"')
    await ui.unmount()
  })

  test('mit den kurzen Namen bleiben alle sieben Reiter bis 55 Spalten gerahmt', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(55))
    expect(await screen(ui)).toContain('"key":"tab-tops"')
    await ui.unmount()
  })

  test('bei schmaler Leiste wird aus den Reitern ein Streifen', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(44))
    for (const key of TAB_KEYS) expect(await ui.find({ key })).toBeDefined()
    expect(await screen(ui)).not.toContain('"key":"tab-tops"')
    await ui.unmount()
  })

  test('auch bei niedriger Leiste bleiben die Reiter mit ihrem Rahmen', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90, 30))
    for (const key of TAB_KEYS) expect(await ui.find({ key })).toBeDefined()
    expect(await screen(ui)).toContain('"key":"tab-tops"')
    await ui.unmount()
  })

  test('vor dem Titel steht kein Logo', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text).not.toContain('"key":"mark"')
    expect(text).not.toMatch(/[▀▄]/)
    await ui.unmount()
  })

  test('die Farblegende steht im Tab Hilfe und nicht mehr im Kopf', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(await screen(ui)).not.toContain('"key":"legend"')
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    expect(await screen(ui)).toContain('"key":"legend"')
    await ui.unmount()
  })

  test('am Tab Dateien steht ein Warnzeichen, solange zwei Agenten dieselbe Datei ändern', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    expect(JSON.stringify(await ui.find({ key: 'tab:files' }))).not.toContain('⚠')
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/index.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/index.ts', agentId: 'sub-2' } as never)
    await ui.redraw()
    expect(JSON.stringify(await ui.find({ key: 'tab:files' }))).toContain('⚠')
    await ui.unmount()
  })

  test('am Tab Berichte steht ein Punkt, bis die neue Antwort gesehen ist', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    expect(JSON.stringify(await ui.find({ key: 'tab:reports' }))).not.toContain('●')
    await $.turn.complete({ answer: 'Fertig.', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    expect(JSON.stringify(await ui.find({ key: 'tab:reports' }))).toContain('●')
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    await ui.press({ key: 'tab:tree' })
    await ui.redraw()
    expect(JSON.stringify(await ui.find({ key: 'tab:reports' }))).not.toContain('●')
    await ui.unmount()
  })
})

describe('Tab Verlauf', () => {
  test('zeigt alle Einträge, die neuesten zuerst', de, async ($, on) => {
    engine(on)
    await agents($, 3)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"log-view"')
    expect(text.indexOf('gestartet: Agent 3')).toBeGreaterThan(-1)
    expect(text.indexOf('gestartet: Agent 3')).toBeLessThan(text.indexOf('gestartet: Agent 1'))
    await ui.unmount()
  })

  test('der Filter zeigt nur eine Quelle, alle hebt ihn auf', de, async ($, on) => {
    engine(on)
    await agents($, 2)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Runde 1/)
    await ui.press({ key: 'logfilter:agent' })
    await ui.redraw()
    const filtered = await screen(ui)
    expect(filtered).toMatch(/gestartet: Agent 2/)
    expect(filtered).not.toMatch(/Runde 1/)
    await ui.press({ key: 'logfilter:all' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/Runde 1/)
    await ui.unmount()
  })

  test('ein Filter ohne Treffer behauptet nicht, es sei nichts geschehen', de, async ($, on) => {
    engine(on)
    await agents($, 2)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:session' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/0 Einträge/)
    expect(text).not.toMatch(/noch nichts geschehen/)
    await ui.unmount()
  })

  test('ohne Einträge steht dort, dass noch nichts geschehen ist', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/noch nichts geschehen/)
    await ui.unmount()
  })
})

describe('Tab Dateien', () => {
  test('zeigt je Agent alle geänderten und gelesenen Dateien, nicht nur die letzten sechs', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    for (let i = 1; i <= 8; i++) await $.tool.call({ tool: 'Edit', file_path: `/p/src/teil${i}.ts`, agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Read', file_path: '/p/src/lesen.ts', agentId: 'sub-2' } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:files' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"files-view"')
    for (let i = 1; i <= 8; i++) expect(text).toContain(`teil${i}.ts`)
    for (const word of ['Agent A', 'Agent B', 'lesen.ts', 'Geändert (8)', 'Gelesen (1']) expect(text).toContain(word)
    expect(text).toMatch(/Gelesen \(1, ~\d[^)]*\): lesen\.ts ~\d/)
    expect(text).toContain('Geändert (0)')
    expect(text).not.toContain('Geändert (0):')
    await ui.unmount()
  })

  test('doppelt geänderte Dateien stehen oben mit beiden Agenten', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/index.ts', agentId: 'sub-1' } as never)
    await $.tool.call({ tool: 'Edit', file_path: '/p/src/index.ts', agentId: 'sub-2' } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:files' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"files-clash"')
    expect(text).toMatch(/index\.ts · Agent A \+ Agent B/)
    expect(text.indexOf('"key":"files-clash"')).toBeLessThan(text.indexOf('"key":"files:sub-1"'))
    await ui.unmount()
  })

  test('ohne Dateien steht dort ein Hinweis', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:files' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/noch keine Dateien/)
    await ui.unmount()
  })
})

describe('Der ganze Kasten ist die Klickfläche', () => {
  test('die Klickfläche eines Kastens umfasst alle seine Zeilen', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    const button = JSON.stringify(await ui.find({ key: 'select:sub-1' }))
    for (const word of ['Explore', 'Haiku', 'Code lesen', 'liest auth.ts', 'läuft']) expect(button).toContain(word)
    await ui.unmount()
  })

  test('jeder Kasten bleibt ein einziger Knopf', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    const text = await screen(ui)
    expect(text.split('"key":"select:sub-1"').length - 1).toBe(1)
    expect(text.split('"type":"Button"').length - 1).toBe((await ui.findAll({ type: 'Button' })).length)
    const buttons = (await ui.findAll({ type: 'Button' })).map(b => String(b.props.key ?? b.key ?? ''))
    expect(buttons.filter(key => key.includes('sub-1'))).toEqual(['select:sub-1'])
    await ui.unmount()
  })

  test('ein Druck auf die Klickfläche wählt den Agenten', de, async ($, on) => {
    engine(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'select:sub-2' })
    await ui.redraw()
    expect(String((await ui.find({ key: 'select:sub-2' }))?.props.label ?? '')).toMatch(/^▸ /)
    await ui.unmount()
  })
})

describe('Tab Verbrauch', () => {
  test('in der Tabelle steht die Aufgabe vor dem Agententyp, damit sie in schmalen Leisten lesbar bleibt', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(69))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).toContain(' Code lesen · Explore')
    await ui.unmount()
  })

  test('zeigt die Limits, den Kontext der Hauptsitzung und je Agent Modell, Kontext und Werkzeuge', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const rateLimits = [
      { kind: 'five_hour', percentUsed: 13 },
      { kind: 'seven_day', percentUsed: 84 },
    ]
    await $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits, cost: { usd: 1.5 }, changed: ['context', 'rateLimits'] } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"usage-view"')
    for (const word of ['13 %', '84 %', 'Kontext 50k', 'Code lesen', 'Haiku', 'Werkzeuge']) expect(text).toContain(word)
    await ui.unmount()
  })

  test('zeigt je Agent die Denkstufe und darunter die Auswertung mit echtem Verbrauch, Hauptsitzung und Limits', de, async ($, on) => {
    engine(on, [{ id: 'sub-1', description: 'Code lesen', type: 'Explore', status: 'running', usage: [{ ...usage, model: 'claude-haiku-4-5-20251001' }], cost: { usd: 0.25 } }] as never)
    await oneAgent($)
    await $.turn.complete({ turnId: 't1', answer: 'fertig' } as never)
    const rateLimits = [{ kind: 'seven_day', percentUsed: 40 }]
    await $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits, cost: { usd: 1.5 }, changed: ['context', 'rateLimits'] } as never)
    const ui = await $.ui.mount(pane(100))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    const text = await screen(ui)
    for (const word of ['Stufe', 'Medium', 'Auswertung', '1 Agent', '32k Tokens', '0,25 $', '40 %']) expect(text).toContain(word)
    expect(text.indexOf('Auswertung')).toBeLessThan(text.indexOf('40 %'))
    expect(text.indexOf('Code lesen')).toBeLessThan(text.indexOf('Auswertung'))
    await ui.unmount()
  })

  test('ohne Unteragenten steht dort, dass es noch keine gibt', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/noch keine Unteragenten/)
    await ui.unmount()
  })
})

describe('Tab Fenster', () => {
  const otherPeer = (at: number) => ({
    id: 'other',
    folder: 'claude_hermes',
    rootKey: 'fremd',
    branch: 'main',
    running: 1,
    costUsd: 0.42,
    at,
    changed: [{ key: pathMark('/x/auth.ts'), name: 'auth.ts', at }],
    notes: [{ path: '/home/u/claude_hermes/CLAUDE.md', name: 'CLAUDE.md', at }],
  })

  test('zeigt dieses und die anderen offenen Terminals, eine Markdown-Änderung von dort und legt die Frage in die Eingabe', de, async ($, on) => {
    const t = engine(on)
    mock.clock(on, { now: 5_000_000 })
    t.stored['peer:other'] = otherPeer(5_000_000)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:terminals' })
    await ui.redraw()
    const text = await screen(ui)
    for (const word of ['Dieses Terminal', 'Andere Terminals', 'claude_hermes', 'main', '1 Agent läuft', '0,42 $', 'Markdown in anderen Terminals geändert', 'CLAUDE.md', 'Hier prüfen']) expect(text).toContain(word)
    expect(Object.keys(t.stored).filter(k => k.startsWith('peer:')).length).toBe(2)
    expect(t.toasts.some(x => x.includes('claude_hermes hat CLAUDE.md geändert'))).toBe(true)
    await ui.press({ key: `notetake:${pathMark('other|/home/u/claude_hermes/CLAUDE.md|5000000')}` })
    await ui.redraw()
    expect(t.fills.at(-1)).toContain('/home/u/claude_hermes/CLAUDE.md')
    expect(await screen(ui)).not.toContain('Hier prüfen')
    await ui.unmount()
  })

  test('warnt, wenn ein anderes Terminal dieselbe Datei geändert hat, und vergisst alte Einträge', de, async ($, on) => {
    const t = engine(on)
    const now = 5_000_000
    mock.clock(on, { now })
    t.stored['peer:other'] = otherPeer(now)
    t.stored['peer:alt'] = { ...otherPeer(now - 2 * 60 * 60_000), id: 'alt' }
    await oneAgent($)
    await $.tool.call({ tool: 'Edit', file_path: '/x/auth.ts', old_string: 'a', new_string: 'b' } as never)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:terminals' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('Gleiche Datei in zwei Terminals')
    expect(text).toContain('auth.ts · hier und in claude_hermes')
    expect(t.stored['peer:alt']).toBeUndefined()
    expect(t.toasts.some(x => x.includes('auth.ts wurde auch im Terminal claude_hermes geändert'))).toBe(true)
    await ui.unmount()
  })

  test('das Limit sagt, wann es bei diesem Tempo voll ist, auch in der schmalen Leiste, und vergisst es ohne neue Messung', de, async ($, on) => {
    engine(on)
    const clock = mock.clock(on, { now: 5_000_000 })
    await startSession($)
    const measure = (percentUsed: number) =>
      $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits: [{ kind: 'five_hour', percentUsed }], changed: ['rateLimits'] } as never)
    await measure(50)
    await clock.advance(10 * 60_000)
    await measure(70)
    const ui = await $.ui.mount(pane(56))
    await ui.redraw()
    expect(await screen(ui)).toContain('voll in ~15 min')
    await clock.advance(31 * 60_000)
    await ui.redraw()
    expect(await screen(ui)).not.toContain('voll in ~')
    await ui.unmount()
  })

  test('ohne andere Terminals steht dort, dass keins offen ist', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:terminals' })
    await ui.redraw()
    expect(await screen(ui)).toContain('kein anderes Terminal mit Agent Tree offen')
    await ui.unmount()
  })
})

describe('Lokales Modell', () => {
  const localOn = { options: { language: 'de', intro: false, tips: false, localModel: 'qwen2.5-coder:7b', localUrl: 'http://127.0.0.1:11434/v1/' } }

  test('ab Werk aus: kein Werkzeug, im Reiter Kosten steht, wie man es einschaltet', de, async ($, on) => {
    engine(on)
    const registered: unknown[] = []
    on('tool.register', (_, e) => {
      registered.push(e)
      return { value: { tool: 'x' } } as never
    })
    await startSession($)
    expect(registered).toEqual([])
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Lokales Modell aus')
    await ui.unmount()
  })

  test('eingeschaltet meldet es ein Werkzeug an, fragt den Server im OpenAI-Format und zählt mit', localOn, async ($, on) => {
    engine(on)
    const registered: { name?: string }[] = []
    on('tool.register', (_, e) => {
      registered.push(e as { name?: string })
      return { value: { tool: 'mcp__agent-tree__local_model' } } as never
    })
    const asked: { url: string; body: string }[] = []
    on('http.fetch', (_, e) => {
      const r = e as { url: string; init?: { body?: string } }
      asked.push({ url: r.url, body: r.init?.body ?? '' })
      return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ choices: [{ message: { content: 'kurz gefasst' } }], usage: { total_tokens: 1200 } }) } } as never
    })
    await startSession($)
    expect(registered.map(r => r.name)).toEqual(['local_model'])
    const answered = (await $.tool.call({ tool: 'mcp__agent-tree__local_model', prompt: 'Fasse zusammen: lang', system: 'kurz' } as never)) as { result?: unknown }
    expect(answered.result).toBe('kurz gefasst')
    const completion = asked.find(a => a.url.endsWith('/chat/completions'))
    expect(completion?.url).toBe('http://127.0.0.1:11434/v1/chat/completions')
    expect(JSON.parse(completion?.body ?? '{}')).toEqual({ model: 'qwen2.5-coder:7b', stream: false, messages: [{ role: 'system', content: 'kurz' }, { role: 'user', content: 'Fasse zusammen: lang' }] })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    const text = await screen(ui)
    for (const word of ['Lokales Modell', 'qwen2.5-coder:7b', 'auf Zuruf', '1 Aufruf', '1,2k Tokens']) expect(text).toContain(word)
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const log = await screen(ui)
    expect(log).toContain('Lokales Modell qwen2.5-coder:7b: 1200 Tokens')
    expect(log).toContain('Fasse zusammen: lang')
    await ui.press({ key: 'logfilter:local' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Lokales Modell qwen2.5-coder:7b')
    await ui.unmount()
  })

  test('der Kasten im Baum: einrichten, suchen, Modell wählen, Stufe wechseln, gespeichert', de, async ($, on) => {
    const t = engine(on)
    const registered: { name?: string; description?: string }[] = []
    on('tool.register', (_, e) => {
      registered.push(e as { name?: string; description?: string })
      return { value: { tool: 'mcp__agent-tree__local_model' } } as never
    })
    on('http.fetch', (_, e) => {
      const url = (e as { url: string }).url
      if (url === 'http://127.0.0.1:11434/v1/models') return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ data: [{ id: 'gemma3:12b' }, { id: 'qwen2.5:3b' }] }) } } as never
      throw new Error('kein Server')
    })
    const copied: string[] = []
    on('ui.copy', (_, e) => {
      copied.push((e as { text: string }).text)
      return { value: undefined } as never
    })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.redraw()
    expect(await screen(ui)).toContain('Lokales Modell einrichten')
    await ui.press({ key: 'local:open' })
    await ui.redraw()
    let text = await screen(ui)
    expect(text).toContain('2 Modelle gefunden, wählen')
    expect(text).toContain('qwen2.5:3b · 127.0.0.1:11434')
    await ui.press({ key: 'localpick:1' })
    await ui.redraw()
    text = await screen(ui)
    expect(text).toContain('qwen2.5:3b ▾')
    expect(text).toContain('auf Zuruf ▾')
    expect(t.stored.localChoice).toEqual({ model: 'qwen2.5:3b', url: 'http://127.0.0.1:11434/v1', mode: 'ask' })
    expect(registered.at(-1)?.description).toContain('only when the user asks')
    await ui.press({ key: 'local:mode' })
    await ui.redraw()
    expect(await screen(ui)).toContain('selbstständig ▾')
    expect(registered.at(-1)?.description).toContain('Prefer it for longer texts')
    await ui.press({ key: 'local:mode' })
    await ui.redraw()
    expect(await screen(ui)).toContain('aus ▾')
    expect(registered.at(-1)?.description).toContain('Do not call this tool')
    await ui.press({ key: 'local:open' })
    await ui.press({ key: 'local:guide' })
    await ui.press({ key: 'local:setup' })
    expect(copied).toEqual(['https://github.com/MikeGT4/agent-tree/blob/main/docs/LOCAL.md'])
    expect(t.fills.at(-1)).toContain('Ollama')
    await ui.unmount()
  })

  test('ohne Server: Hinweis, Anleitung und Einrichten lassen', de, async ($, on) => {
    engine(on)
    on('http.fetch', () => {
      throw new Error('kein Server')
    })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'local:open' })
    await ui.redraw()
    const text = await screen(ui)
    for (const word of ['kein lokaler Server gefunden', 'erneut suchen', 'Anleitung', 'Einrichten lassen']) expect(text).toContain(word)
    await ui.unmount()
  })

  for (const [columns, rows] of [[56, 43], [67, 58], [90, 58]] as const) {
    test(`bei wenig Höhe und laufenden Agenten bleibt der geöffnete Kasten stehen (${columns} × ${rows})`, de, async ($, on) => {
      engine(on)
      on('http.fetch', () => {
        throw new Error('kein Server')
      })
      await agents($, 3)
      const ui = await $.ui.mount(pane(columns, rows))
      expect(has(await screen(ui), 'local:open')).toBe(true)
      await ui.press({ key: 'local:open' })
      await ui.redraw()
      const text = await screen(ui)
      expect(has(text, 'local:setup')).toBe(true)
      await ui.unmount()
    })
  }

  test('antwortet der Server nicht, bekommt Claude eine Absage mit der Bitte, es selbst zu tun', localOn, async ($, on) => {
    engine(on)
    on('tool.register', () => ({ value: { tool: 'mcp__agent-tree__local_model' } }) as never)
    on('http.fetch', () => ({ value: { status: 500, ok: false, headers: {}, text: '' } }) as never)
    await startSession($)
    const answered = (await $.tool.call({ tool: 'mcp__agent-tree__local_model', prompt: 'x' } as never)) as { deny?: string; isError?: boolean; text?: string }
    expect(JSON.stringify(answered)).toContain('HTTP 500')
  })
})

describe('Tab Hilfe', () => {
  test('zeigt Tasten, Zeichen, Befehle und den Weg zur Anleitung', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"help-view"')
    for (const word of ['Tasten', 's: stoppen', 'a: Aussehen', 'Größe', 'Linke Kante der Leiste mit der Maus ziehen', 'Zeichen', 'läuft', 'fehlgeschlagen', 'Befehle', '/agent-tree', 'Anleitung', 'tree/main/docs']) expect(text).toContain(word)
    await ui.unmount()
  })

  test('auf Englisch führt der Weg zur englischen Anleitung', { options: { language: 'en', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const text = await screen(ui)
    for (const word of ['Keys', 'Size', 'Drag the left edge of the pane with the mouse', 'Signs', 'Commands', 'Guide', 'tree/main/docs']) expect(text).toContain(word)
    await ui.unmount()
  })

  test('eingebettet fehlt der Hinweis auf das Ziehen der Kante', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const docked = pane(90)
    const ui = await $.ui.mount({ ...docked, props: { ...docked.props, placement: 'inline' } } as never)
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"help-view"')
    expect(text).not.toContain('"key":"help-size"')
    expect(text).not.toContain('Kante der Leiste')
    await ui.unmount()
  })
})

describe('Tab Berichte', () => {
  const longTask = 'Lies den Code und liste jede Stelle auf, an der Sitzungen geprüft werden. '.repeat(4).trim()
  const longAnswer = `Zeile eins der Antwort.\n\n${'Ein langer Absatz. '.repeat(30).trim()}`
  const history = (on: On, answer: () => string = () => longAnswer) =>
    on('session.messages', (_, e) =>
      ({
        value: [
          { role: 'user', text: `${longTask} (${String((e as { agentId?: string }).agentId)})`, toolUses: [] },
          { role: 'assistant', text: `${answer()} (${String((e as { agentId?: string }).agentId)})`, toolUses: [] },
        ],
      }) as never,
    )

  test('zeigt Aufgabe und Antwort im Volltext, nicht nur den Auszug', de, async ($, on) => {
    engine(on)
    history(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"reports-view"')
    expect(text).toContain(`${longTask} (sub-1)`)
    expect(text).toContain(`${'Ein langer Absatz. '.repeat(30).trim()} (sub-1)`)
    await ui.unmount()
  })

  test('ein Klick auf einen anderen Agenten zeigt dessen Bericht', de, async ($, on) => {
    engine(on)
    history(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toContain('(sub-2)')
    await ui.press({ key: 'report:sub-1' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('Ein langer Absatz. (sub-1)')
    expect(text).not.toContain('Ein langer Absatz. (sub-2)')
    await ui.unmount()
  })

  test('nach dem Ende des Agenten steht die endgültige Antwort da', de, async ($, on) => {
    engine(on)
    let answer = 'Zwischenstand'
    history(on, () => answer)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Zwischenstand (sub-1)')
    answer = 'Endergebnis'
    await $.turn.complete({ answer: 'Endergebnis', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Endergebnis (sub-1)')
    await ui.unmount()
  })

  test('die übergebene Antwort zählt, nicht der letzte Zwischentext', de, async ($, on) => {
    engine(on)
    on('session.messages', () =>
      ({
        value: [
          { role: 'user', text: 'Auftrag', toolUses: [] },
          { role: 'assistant', text: 'Bevor ich abgebe, prüfe ich noch etwas.', toolUses: [{ tool_use_id: 'u1', tool: 'SubagentHandback', input: { message: 'Endbericht mit drei Punkten' } }] },
        ],
      }) as never,
    )
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('Endbericht mit drei Punkten')
    expect(text).not.toContain('Bevor ich abgebe')
    await ui.unmount()
  })

  test('ist der Verlauf nicht lesbar, steht das dort', de, async ($, on) => {
    engine(on)
    on('session.messages', () => {
      throw new Error('kein Zugriff')
    })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/nicht lesbar/)
    await ui.unmount()
  })

  test('ohne Unteragenten steht dort, dass es noch keine gibt', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/noch keine Unteragenten/)
    await ui.unmount()
  })

  test('die Reiterchen zeigen, welcher Agent fertig ist und welcher läuft', de, async ($, on) => {
    engine(on)
    history(on)
    await twoAgents($)
    await $.turn.complete({ answer: 'Fertig 1', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain(' ● Agent A ')
    expect(text).toContain(' ◐ Agent B ')
    expect(text).not.toContain('● general-purpose')
    await ui.unmount()
  })

  test('endet ein anderer Agent, bleibt der gezeigte Bericht im Volltext stehen', de, async ($, on) => {
    engine(on)
    history(on)
    await twoAgents($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Ein langer Absatz. (sub-2)')
    await $.turn.complete({ answer: 'Fertig 1', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('Ein langer Absatz. (sub-2)')
    expect(text).not.toMatch(/lädt/)
    await ui.unmount()
  })

  test('startet ein neuer Agent, bleibt der gezeigte Bericht im Volltext stehen', de, async ($, on) => {
    engine(on)
    history(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    await $.agent.spawn({ prompt: 'B', description: 'Agent B', subagentType: 'general-purpose' } as never)
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('Ein langer Absatz. (sub-1)')
    expect(text).not.toMatch(/lädt/)
    await ui.unmount()
  })

  test('wird der gezeigte Agent entfernt, lädt der Tab den Bericht des nächsten', { options: { language: 'de', intro: false, maxAgents: 5 } }, async ($, on) => {
    engine(on)
    history(on)
    await startSession($)
    await $.turn.start({ text: 'Bau das', turnId: 't1' })
    await step($)
    for (const name of ['A', 'B', 'C', 'D', 'E']) await $.agent.spawn({ prompt: name, description: `Agent ${name}`, subagentType: 'general-purpose' } as never)
    await $.turn.complete({ answer: 'A fertig', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Ein langer Absatz. (sub-1)')
    await $.agent.spawn({ prompt: 'F', description: 'Agent F', subagentType: 'general-purpose' } as never)
    await ui.press({ key: 'report:sub-1' })
    for (let i = 2; i <= 6; i++) await $.turn.complete({ answer: `${i} fertig`, durationMs: 900, isAborted: false, turnId: 't1', agentId: `sub-${i}`, reason: 'answer' })
    await $.agent.spawn({ prompt: 'G', description: 'Agent G', subagentType: 'general-purpose' } as never)
    await ui.redraw()
    const text = await screen(ui)
    expect(text).not.toContain('(sub-1)')
    expect(text).toMatch(/Ein langer Absatz\. \(sub-[2-7]\)/)
    expect(text).not.toMatch(/lädt/)
    await ui.unmount()
  })

  test('antwortet eine ältere Anfrage zuletzt, bleibt die neuere Antwort stehen', de, async ($, on) => {
    engine(on)
    let release: () => void = () => undefined
    const hold = new Promise<void>(resolve => {
      release = resolve
    })
    let calls = 0
    on('session.messages', async () => {
      calls += 1
      const mine = calls
      if (mine === 1) await hold
      return { value: [{ role: 'user', text: 'Auftrag', toolUses: [] }, { role: 'assistant', text: mine === 1 ? 'ALTER Zwischenstand' : 'NEUE Endantwort', toolUses: [] }] } as never
    })
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    for (let i = 0; i < 40; i++) await Promise.resolve()
    await $.turn.complete({ answer: 'Endantwort', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    await ui.redraw()
    expect(await screen(ui)).toContain('NEUE Endantwort')
    release()
    for (let i = 0; i < 40; i++) await Promise.resolve()
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('NEUE Endantwort')
    expect(text).not.toContain('ALTER Zwischenstand')
    await ui.unmount()
  })

  test('nach einer abgelehnten Übergabe zählt der neuere Text', de, async ($, on) => {
    engine(on)
    on('session.messages', () =>
      ({
        value: [
          { role: 'user', text: 'Auftrag', toolUses: [] },
          { role: 'assistant', text: 'Ich bin fertig.', toolUses: [{ tool_use_id: 'u1', tool: 'SubagentHandback', input: { message: 'ENTWURF: fertig' } }] },
          { role: 'user', text: '', toolUses: [] },
          { role: 'assistant', text: 'NEUER TEXT nach der Korrektur', toolUses: [{ tool_use_id: 'u2', tool: 'Read', input: { file_path: '/x' } }] },
        ],
      }) as never,
    )
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:reports' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('NEUER TEXT nach der Korrektur')
    expect(text).not.toContain('ENTWURF')
    await ui.unmount()
  })
})

describe('Verlauf 0.7.11: Untermenü, Aufklappen, Sprung', () => {
  const longQuestion = 'Genau und dann haben wir bei Hilfe siehst du ja die Zeichenerklärung, da ist ja Zeichen läuft, fertig, fehlgeschlagen und gestoppt, ganz am Ende steht ZIELWORT'

  test('die Filter stehen als gerahmte Leiste über der Zeile Sitzungsprotokoll', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"log-filter-top"')
    expect(text).toContain('"key":"log-filter-bottom"')
    expect(text.indexOf('"key":"logfilter:all"')).toBeLessThan(text.indexOf('Sitzungsprotokoll'))
    await ui.unmount()
  })

  test('bei 38 Spalten bleiben die Filter ohne Rahmen bedienbar', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(38))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:agent' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).not.toContain('"key":"log-filter-top"')
    expect(text).toMatch(/gestartet: Agent 1/)
    expect(text).not.toMatch(/Runde 1/)
    await ui.unmount()
  })

  test('die eigene Frage klappt als Kiste auf und wieder zu', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: longQuestion, turnId: 't1' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/ZIELWORT/)
    await ui.press({ key: 'logopen:1' })
    await ui.redraw()
    const open = await screen(ui)
    expect(open).toContain('"key":"log-question"')
    expect(open).toMatch(/ZIELWORT/)
    await ui.press({ key: 'logopen:1' })
    await ui.redraw()
    expect(await screen(ui)).not.toMatch(/ZIELWORT/)
    await ui.unmount()
  })

  test('die ganze Frage bleibt im Arbeitsspeicher und nicht im Zustand', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    await $.turn.start({ text: longQuestion, turnId: 't1' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logopen:1' })
    await ui.redraw()
    expect(JSON.stringify(seen.tree())).not.toMatch(/ZIELWORT/)
    expect(JSON.stringify(seen.storeSets)).not.toMatch(/ZIELWORT/)
    await ui.unmount()
  })

  test('nach /clear klappt keine fremde Frage auf', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: longQuestion, turnId: 't1' })
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    await startSession($)
    await $.turn.start({ text: 'Neue Frage', turnId: 't2' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const keys = [...(await screen(ui)).matchAll(/"key":"(logopen:\d+)"/g)].map(m => m[1] ?? '')
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) await ui.press({ key })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).not.toMatch(/ZIELWORT/)
    expect(text).toMatch(/Neue Frage/)
    await ui.unmount()
  })

  test('eine klickbare Zeile bleibt mit ihrem Zeichen in einer Zeile', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.turn.start({ text: longQuestion, turnId: 't1' })
    const ui = await $.ui.mount(pane(72))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const label = (await ui.find({ key: 'logopen:1' }))?.props.label as string
    expect(label.endsWith('›')).toBe(true)
    expect([...label].length).toBeLessThanOrEqual(72)
    await ui.unmount()
  })

  test('unter Haupt sind die 20 neuesten Fragen klickbar, auch zwischen anderen Einträgen', de, async ($, on) => {
    engine(on)
    await startSession($)
    for (let i = 1; i <= 30; i++) {
      await $.turn.start({ text: `Frage ${i}`, turnId: `t${i}` })
      await $.turn.complete({ answer: 'OK', durationMs: 100, isAborted: false, turnId: `t${i}`, reason: 'answer' })
    }
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:main' })
    await ui.redraw()
    const keys = [...(await screen(ui)).matchAll(/"key":"logopen:(\d+)"/g)].map(m => Number(m[1]))
    expect(keys.length).toBe(20)
    expect(Math.max(...keys)).toBe(30)
    expect(Math.min(...keys)).toBe(11)
    await ui.unmount()
  })

  test('ein Eintrag eines Agenten springt zu seinem Bericht', de, async ($, on) => {
    engine(on)
    await agents($, 2)
    await $.turn.complete({ answer: 'Antwort von eins', durationMs: 900, isAborted: false, turnId: 't1', agentId: 'sub-1', reason: 'answer' })
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const text = await screen(ui)
    const key = text.match(/"key":"(logjump:sub-1:[^"]+)"/)?.[1]
    expect(key).toBeDefined()
    await ui.press({ key: key ?? '' })
    await ui.redraw()
    const shown = await screen(ui)
    expect(shown).toContain('"key":"reports-view"')
    expect(shown).toMatch(/Agent 1/)
    await ui.unmount()
  })

  test('ein Hinweis sagt, was der Klick auf eine Zeile tut, nur wenn eine klickbar ist', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    expect(await screen(ui)).toContain('Zeile mit › anklicken: deine Frage oder den Bericht zeigen')
    await ui.press({ key: 'logfilter:session' })
    await ui.redraw()
    expect(await screen(ui)).not.toContain('Zeile mit › anklicken')
    await ui.unmount()
  })

  test('Einträge der Sitzung sind nicht klickbar', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:session' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).not.toMatch(/"key":"logjump:/)
    expect(text).not.toMatch(/"key":"logopen:/)
    await ui.unmount()
  })

  test('der gewählte Filter wird gespeichert', de, async ($, on) => {
    const seen = engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:agent' })
    await ui.redraw()
    expect(seen.storeSets).toContainEqual({ key: 'logFilter', value: 'agent' })
    await ui.press({ key: 'logfilter:all' })
    await ui.redraw()
    expect(seen.storeSets).toContainEqual({ key: 'logFilter', value: null })
    await ui.unmount()
  })

  test('der gespeicherte Filter gilt in der nächsten Sitzung', de, async ($, on) => {
    engine(on, [], {}, { logFilter: 'agent' })
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toMatch(/gestartet: Agent 1/)
    expect(text).not.toMatch(/Runde 1/)
    await ui.unmount()
  })

  test('der Filter bleibt nach /clear', de, async ($, on) => {
    engine(on)
    await agents($, 1)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:log' })
    await ui.press({ key: 'logfilter:agent' })
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } } as never)
    await startSession($)
    await $.turn.start({ text: 'Nach dem Leeren', turnId: 't2' })
    await ui.redraw()
    const text = await screen(ui)
    expect(text).toContain('"key":"log-view"')
    expect(text).not.toMatch(/Nach dem Leeren/)
    await ui.unmount()
  })
})

describe('Farben 0.7.11: Zeichen und Verbrauch', () => {
  test('die Zeichenerklärung trägt die Farben des Baums', de, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    await ui.press({ key: 'tab:help' })
    await ui.redraw()
    const texts = await ui.findAll({ type: 'Text' })
    const colorOf = (pattern: RegExp) => texts.find(f => pattern.test(f.text))?.props.color
    const p = PALETTES.original
    expect(colorOf(/^◐ läuft$/)).toBe(p.agent)
    expect(colorOf(/^● fertig$/)).toBe(p.done)
    expect(colorOf(/^✗ fehlgeschlagen$/)).toBe(p.failed)
    expect(colorOf(/^○ gestoppt$/)).toBe(p.dim)
    await ui.unmount()
  })

  test('der Verbrauch ist grün, gelb und ab 80 % rot', de, async ($, on) => {
    engine(on)
    await startSession($)
    await $.session.measure({
      context: { window: 200000, tokens: 50000, percent: 25 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 20 }, { kind: 'seven_day', percentUsed: 64 }],
      cost: { usd: 1 },
      changed: ['rateLimits'],
    } as never)
    const ui = await $.ui.mount(pane(90))
    const texts = await ui.findAll({ type: 'Text' })
    const colorOf = (pattern: RegExp) => texts.find(f => pattern.test(f.text))?.props.color
    const p = PALETTES.original
    expect(colorOf(/^5 h /)).toBe(p.done)
    expect(colorOf(/Woche \S+ 64 %/)).toBe(p.warn)
    await $.session.measure({
      context: { window: 200000, tokens: 50000, percent: 25 },
      rateLimits: [{ kind: 'seven_day', percentUsed: 85 }],
      cost: { usd: 1 },
      changed: ['rateLimits'],
    } as never)
    await ui.redraw()
    const later = await ui.findAll({ type: 'Text' })
    expect(later.find(f => /Woche \S+ 85 %/.test(f.text))?.props.color).toBe(p.failed)
    await ui.unmount()
  })
})

describe('Tipps 0.7.12', () => {
  const tips = { options: { language: 'de', intro: false } }
  const helpText = async (ui: { findAll: (q: { type: string }) => Promise<{ text: string }[]> }) =>
    (await ui.findAll({ type: 'Text' })).map(f => f.text).find(text => /^(Tipp?: |ctrl\+x tab)/.test(text)) ?? ''

  test('ab Werk steht unten ein Tipp, und die Reihe merkt sich, wo sie steht', tips, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toBe('Tipp: Im Verlauf › anklicken: deine Frage oder der Bericht')
    expect(seen.storeSets).toContainEqual({ key: 'tip', value: 1 })
    await ui.unmount()
  })

  test('die nächste Sitzung zeigt den nächsten Tipp', tips, async ($, on) => {
    const seen = engine(on, [], {}, { tip: 1 })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toBe('Tipp: ctrl+x tab, dann Tab und Enter: alles geht ohne Maus')
    expect(seen.storeSets).toContainEqual({ key: 'tip', value: 2 })
    await ui.unmount()
  })

  test('nach dem letzten Tipp beginnt die Reihe von vorn', tips, async ($, on) => {
    engine(on, [], {}, { tip: wordsFor('de').tips.length })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toBe('Tipp: Im Verlauf › anklicken: deine Frage oder der Bericht')
    await ui.unmount()
  })

  test('ein kaputter gespeicherter Wert beginnt beim ersten Tipp', tips, async ($, on) => {
    engine(on, [], {}, { tip: 'quatsch' })
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toBe('Tipp: Im Verlauf › anklicken: deine Frage oder der Bericht')
    await ui.unmount()
  })

  test('ohne Tipps steht die Tastenzeile da', de, async ($, on) => {
    const seen = engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toMatch(/^ctrl\+x tab: Leiste/)
    expect(seen.storeSets.some(s => s.key === 'tip')).toBe(false)
    await ui.unmount()
  })

  test('ohne Bedienung kein Tipp', tips, async ($, on) => {
    const seen = engine(on)
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toMatch(/^ctrl\+x tab: Leiste/)
    expect(seen.storeSets.some(s => s.key === 'tip')).toBe(false)
    await ui.unmount()
  })

  test('die Tipps auf Englisch', { options: { language: 'en', intro: false } }, async ($, on) => {
    engine(on)
    await startSession($)
    const ui = await $.ui.mount(pane(90))
    expect(await helpText(ui)).toBe('Tip: in the Log, click › for your prompt or the report')
    await ui.unmount()
  })
})

describe('Länge der Tipps', () => {
  test('jeder Tipp passt in eine Leiste von 64 Spalten', () => {
    for (const lang of ['de', 'en']) for (const tip of wordsFor(lang).tips) expect([...tip].length).toBeLessThanOrEqual(64)
  })
})

describe('Neu in 0.8.0', () => {
  const cached = (left: number, more: Record<string, unknown> = {}) =>
    ({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits: [], promptCache: { ttl: '1h', isWarm: left > 0, expiresAt: Date.now() + left, recacheTokens: 412_000, ...more }, changed: ['context', 'promptCache'] }) as never

  test('der Prompt-Cache steht im Baum und bei den Kosten', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.session.measure(cached(38 * 60_000))
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).toMatch(/warm, noch 3[78] min/)
    expect(await screen(ui)).toMatch(/hält 412k/)
    await ui.press({ key: 'tab:usage' })
    await ui.redraw()
    expect(await screen(ui)).toMatch(/warm, noch 3[78] min/)
    await ui.unmount()
  })

  test('ein abgelaufener Cache nennt Größe und Ursache', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.session.measure(cached(-1000, { lastMissCauses: ['tools_changed'] }))
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).toMatch(/abgelaufen/)
    expect(await screen(ui)).toMatch(/liest 412k neu/)
    expect(await screen(ui)).toMatch(/neu wegen Tools/)
    await ui.unmount()
  })

  test('ein wartendes Terminal wird markiert, nach oben sortiert und einmal gemeldet', de, async ($, on) => {
    const now = Date.now()
    const other = (id: string, more: Record<string, unknown> = {}) => ({ id, folder: `ordner-${id}`, rootKey: id, running: 0, at: now, changed: [], notes: [], ...more })
    const seen = engine(on, [], {}, { 'peer:a': other('a'), 'peer:b': other('b', { waits: 'permission' }) })
    await oneAgent($)
    const ui = await $.ui.mount(pane(110))
    await settled(ui)
    expect(JSON.stringify(await ui.find({ key: 'tab:terminals' }))).toMatch(/Fenster !/)
    await ui.press({ key: 'tab:terminals' })
    await settled(ui)
    const text = await screen(ui)
    expect(text).toMatch(/wartet auf deine Freigabe/)
    expect(text.indexOf('ordner-b')).toBeLessThan(text.indexOf('ordner-a'))
    expect(seen.toasts.filter(t => t.includes('ordner-b')).length).toBe(1)
    await ui.unmount()
  })

  test('der eigene Wartestatus steht im gemeinsamen Speicher und geht wieder weg', de, async ($, on) => {
    const seen = engine(on)
    await oneAgent($)
    const own = () => Object.entries(seen.stored).filter(([key]) => key.startsWith('peer:')).map(([, value]) => value as { waits?: string })
    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' } as never)
    expect(own().map(p => p.waits)).toEqual(['permission'])
    await $.session.state({ status: 'busy' } as never)
    expect(own().map(p => p.waits)).toEqual([undefined])
  })

  test('nach einem Sitzungswechsel zieht der eigene Eintrag um, statt den alten Namen zu behalten', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const seen = engine(on)
    await oneAgent($)
    await clock.advance(1000)
    const keys = () => Object.keys(seen.stored).filter(key => key.startsWith('peer:'))
    const before = keys()
    expect(before.length).toBe(1)
    seen.sessionReplaced()
    await clock.advance(31_000)
    expect(keys().length).toBe(1)
    expect(keys()).not.toEqual(before)
  })

  const filling = (on: On, more: Record<string, unknown> = {}) =>
    on('session.usage', () => ({ value: { startedAt: Date.parse('2026-12-22T09:12:00Z'), context: { window: 200_000, breakdown: { isAutoCompactEnabled: true, autoCompactThreshold: 167_000, totalTokens: 41_000, ...more } }, rateLimits: [] } }) as never)
  const fullContext = { context: { window: 200_000, tokens: 150_000, percent: 75 }, rateLimits: [], changed: ['context'] } as never
  const rest = ($: Engine) => $.turn.complete({ answer: 'Fertig', turnId: 't1', reason: 'completed', durationMs: 5000, isAborted: false } as never)

  test('kurz vor Auto-Compact steht der Abstand da, ein Klick verdichtet', de, async ($, on) => {
    const seen = engine(on)
    filling(on)
    let compacted = 0
    on('session.compact', () => {
      compacted += 1
      return { messages: [{ role: 'user', text: 'Zusammenfassung', toolUses: [] }], tokensBefore: 150_000, tokensAfter: 21_000 } as never
    })
    await oneAgent($)
    await $.session.measure(fullContext)
    const busy = await $.ui.mount(pane(110))
    expect(await screen(busy)).toMatch(/Auto-Compact in 17/)
    expect(await busy.find({ key: 'compact:now' })).toBeUndefined()
    await busy.unmount()
    await rest($)
    const ui = await $.ui.mount(pane(110))
    await ui.press({ key: 'compact:now' })
    await settled(ui)
    expect(compacted).toBe(1)
    expect(await screen(ui)).toMatch(/Kontext 41.*21 %/)
    expect(await screen(ui)).not.toMatch(/Auto-Compact in/)
    expect(seen.toasts.some(t => /Verdichtet: 150.* → 41/.test(t))).toBe(true)
    await ui.unmount()
  })

  test('lehnt Claude Code das Verdichten ab, steht der Grund da', de, async ($, on) => {
    const seen = engine(on)
    filling(on)
    on('session.compact', () => ({ skip: 'zu kurz' }) as never)
    await oneAgent($)
    await $.session.measure(fullContext)
    await rest($)
    const ui = await $.ui.mount({ ...pane(90), surface: 'desktop' })
    expect(await screen(ui)).toMatch(/Auto-Compact in 17/)
    await ui.press({ key: 'compact:now' })
    await settled(ui)
    expect(seen.toasts.some(t => t.includes('Nicht verdichtet (zu kurz)'))).toBe(true)
    await ui.unmount()
  })

  test('ohne Auto-Compact und unter der Schwelle bleibt die Zeile weg', de, async ($, on) => {
    engine(on)
    filling(on, { isAutoCompactEnabled: false, autoCompactThreshold: undefined })
    await oneAgent($)
    await $.session.measure(fullContext)
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).not.toMatch(/Auto-Compact/)
    await ui.unmount()
  })

  test('auch in niedrigen und schmalen Leisten bleiben Abstand und Taste c sichtbar', de, async ($, on) => {
    engine(on)
    filling(on)
    await oneAgent($)
    await $.session.measure(fullContext)
    await rest($)
    for (const [columns, rows] of [[90, 30], [60, 50], [45, 50], [45, 30]] as const) {
      const ui = await $.ui.mount(pane(columns, rows))
      const lines = (await screen(ui)).split('\n')
      expect(lines.filter(l => /Auto-Compact/.test(l) && /verdichten/.test(l)).length).toBe(1)
      expect(await ui.find({ key: 'compact:now' })).toBeDefined()
      await ui.unmount()
    }
  })

  test('im Reiter Kosten passen Runde und Schwelle in jede Breite', de, async ($, on) => {
    engine(on)
    filling(on)
    await oneAgent($)
    await $.session.measure(fullContext)
    await rest($)
    for (const columns of [66, 110]) {
      const ui = await $.ui.mount(pane(columns))
      await ui.press({ key: 'tab:usage' })
      await settled(ui)
      const text = await screen(ui)
      expect(text).toMatch(/Runde 1/)
      expect(text).toMatch(/Auto-Compact ab 167/)
      expect(/Runde 1 · (?:[^·]+· )?Auto-Compact ab/.test(text)).toBe(columns === 110)
      await ui.unmount()
    }
  })

  test('nach dem Verdichten hält der Prompt-Cache nur noch den neuen Kontext', de, async ($, on) => {
    engine(on)
    filling(on)
    on('session.compact', () => ({ messages: [{ role: 'user', text: 'Zusammenfassung', toolUses: [] }], tokensBefore: 150_000, tokensAfter: 21_000 }) as never)
    await oneAgent($)
    await $.session.measure({ context: { window: 200_000, tokens: 150_000, percent: 75 }, rateLimits: [], promptCache: { ttl: '1h', isWarm: true, expiresAt: Date.now() + 3_000_000, recacheTokens: 150_000 }, changed: ['context', 'promptCache'] } as never)
    await rest($)
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).toMatch(/hält 150/)
    await ui.press({ key: 'compact:now' })
    await settled(ui)
    expect(await screen(ui)).toMatch(/hält 41/)
    await ui.unmount()
  })

  test('nach /agent-tree clear bleiben Kontext und Abstand stehen', de, async ($, on) => {
    engine(on)
    filling(on)
    await oneAgent($)
    await $.session.measure(fullContext)
    await rest($)
    await $.command.run({ command: 'agent-tree', args: 'clear', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } })
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).toMatch(/Auto-Compact in 17/)
    await ui.unmount()
  })

  test('wechselt das Kontextfenster, gilt sofort die neue Schwelle', de, async ($, on) => {
    engine(on)
    const facts = { autoCompactThreshold: 167_000 }
    on('session.usage', () => ({ value: { startedAt: 1, context: { window: 200_000, breakdown: { isAutoCompactEnabled: true, totalTokens: 41_000, ...facts } }, rateLimits: [] } }) as never)
    await oneAgent($)
    await $.session.measure(fullContext)
    await rest($)
    facts.autoCompactThreshold = 967_000
    await $.session.measure({ context: { window: 1_000_000, tokens: 150_000, percent: 15 }, rateLimits: [], changed: ['context'] } as never)
    const ui = await $.ui.mount(pane(110))
    expect(await screen(ui)).not.toMatch(/Auto-Compact in/)
    await ui.unmount()
  })

  test('eine Startzeit von einem anderen Tag nennt den Tag', de, async ($, on) => {
    const now = Date.now()
    const other = (id: string, since: number) => ({ id, folder: 'gleich', rootKey: id, running: 0, at: now, changed: [], notes: [], since })
    engine(on, [], {}, { 'peer:a': other('a', now), 'peer:b': other('b', now - 3 * 86_400_000) })
    await oneAgent($)
    const ui = await $.ui.mount(pane(100))
    await settled(ui)
    await ui.press({ key: 'tab:terminals' })
    await settled(ui)
    const text = await screen(ui)
    expect(text).toMatch(/gleich \(seit \d\d:\d\d\)/)
    expect(text).toMatch(/gleich \(seit \d{1,2}\. \S+, \d\d:\d\d\)/)
    await ui.unmount()
  })

  test('gleichnamige Terminals nennen ihre Startzeit, lange Angaben stehen darunter', de, async ($, on) => {
    const now = Date.now()
    const other = (id: string, folder: string, more: Record<string, unknown> = {}) => ({ id, folder, rootKey: id, running: 0, at: now, changed: [], notes: [], branch: 'ein-ziemlich-langer-zweigname', dirty: 12, costUsd: 3.4, ...more })
    engine(on, [], {}, { 'peer:a': other('a', 'gleich', { since: Date.parse('2026-12-22T09:12:00Z') }), 'peer:b': other('b', 'gleich', { since: Date.parse('2026-12-22T10:40:00Z') }), 'peer:c': other('c', 'einzeln', { since: now }) })
    await oneAgent($)
    const ui = await $.ui.mount(pane(60))
    await settled(ui)
    await ui.press({ key: 'tab:terminals' })
    await settled(ui)
    const text = await screen(ui)
    expect((text.match(/gleich \(seit [^)]*\d\d:\d\d\)/g) ?? []).length).toBe(2)
    expect(text).not.toMatch(/einzeln \(seit/)
    expect(text).toContain('ein-ziemlich-langer-zweigname')
    await ui.unmount()
  })

  test('24 Agenten stehen als Liste mit Übersicht, 64 passen in den Baum', { options: { language: 'de', intro: false, tips: false, maxAgents: 200 } }, async ($, on) => {
    engine(on)
    await agents($, 24)
    const ui = await $.ui.mount(pane(118, 70))
    const text = await screen(ui)
    expect(text).toMatch(/24 Agenten/)
    for (let i = 1; i <= 24; i++) expect(await ui.find({ key: `select:sub-${i}` })).toBeDefined()
    await ui.unmount()
    for (let i = 25; i <= 64; i++) await $.agent.spawn({ prompt: `P${i}`, description: `Agent ${i}`, subagentType: 'general-purpose' } as never)
    const wide = await $.ui.mount(pane(118, 70))
    expect((await screen(wide)).length).toBeLessThan(100_000)
    expect(await wide.find({ key: 'select:sub-64' })).toBeDefined()
    await wide.unmount()
  })

  test('die App nennt gestoppte Agenten und die Einzahl', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    const before = await $.ui.mount({ ...pane(90), surface: 'desktop' })
    expect(await screen(before)).toMatch(/1 Agent(?!en)/)
    await before.unmount()
    await $.turn.complete({ answer: '', turnId: 't2', reason: 'aborted', agentId: 'sub-1', durationMs: 5000, isAborted: true } as never)
    const ui = await $.ui.mount({ ...pane(90), surface: 'desktop' })
    expect(await screen(ui)).toMatch(/1 gestoppt/)
    expect(await screen(ui)).not.toMatch(/noch keine Unteragenten/)
    await ui.unmount()
  })

  test('eine breite Listenzeile nennt den laufenden Schritt, eine schmale nicht', { options: { language: 'de', intro: false, tips: false } }, async ($, on) => {
    engine(on)
    await agents($, 12)
    await $.tool.call({ tool: 'Read', file_path: '/x/auth.ts', agentId: 'sub-3' } as never)
    const wide = await $.ui.mount(pane(110, 60))
    expect(await screen(wide)).toMatch(/ · liest auth\.ts/)
    await wide.unmount()
    const slim = await $.ui.mount(pane(44, 60))
    expect(await screen(slim)).not.toMatch(/liest auth\.ts/)
    await slim.unmount()
  })

  test('Desktop, VS Code und Handy zeigen Lage und Cache', de, async ($, on) => {
    engine(on)
    await oneAgent($)
    await $.session.measure(cached(38 * 60_000))
    for (const surface of ['desktop', 'vscode', 'mobile'] as const) {
      const ui = await $.ui.mount({ ...pane(90), surface })
      expect(await screen(ui)).toMatch(/Prompt-Cache/)
      expect(await screen(ui)).toMatch(/Code lesen/)
      await ui.unmount()
    }
  })
})
