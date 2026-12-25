// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, test } from 'claude-code/testing'

import type { AgentTreeLogEntry } from '../types'
import {
  compactDue,
  codeBlocksRan,
  codeModeOf,
  codeModeSeen,
  adopted,
  chosen,
  clashed,
  restoredChoices,
  effortChosen,
  effortFrom,
  familyFrom,
  freshTree,
  isNewInput,
  limitsFrom,
  stepEffortFor,
  withNewEffort,
  withNewAgents,
  clockTime,
  closed,
  completed,
  correctionFailed,
  correctionHeld,
  correctionRead,
  correctionCounted,
  correctionSent,
  counts,
  createTree,
  detailLoaded,
  localLogged,
  cacheCause,
  cacheFrom,
  cacheState,
  lacksWindow,
  windowsNoted,
  withCache,
  detailOpened,
  effortBar,
  excerpt,
  familyLabel,
  fmtShortDuration,
  fmtAmount,
  groups,
  isStopping,
  lookOpened,
  measured,
  MODEL_FAMILIES,
  modelLabel,
  pendingCorrection,
  phaseOf,
  pickerOpened,
  spawned,
  stepModelFor,
  stepped,
  stopCancelled,
  stopRequested,
  stopSent,
  synced,
  toolLabel,
  toolRan,
  toolKind,
  fileNameOf,
  FILES_KEPT,
  fileNoted,
  CONTEXT_ALERT,
  MAIN,
  NEW_AGENTS,
  selectedSet,
  deselected,
  selectionToggled,
  selectionOf,
  FEEDBACK_MS,
  feedbackFor,
  mainFeedback,
  CONTEXT_WARN,
  contextLevel,
  contextPercent,
  windowOf,
  trimmed,
  turnStarted,
  withFast,
  mainModelsFrom,
  withMainModel,
  withMainModels,
  typeLabel,
  wasStopSent,
} from '../hooks/model.ts'
import { AGENT_WIDTH, connector, drawTree, helpLine, limitSegments, litCells, lookLines, mainPickerLines, pickerLines, planRows, pressKey, runningMark, shimmer, statusText, statusWithMark, timelineBar } from '../hooks/view.tsx'
import { activityText, lookChoice, logLine, resolveLang, toolText, WORDS } from '../hooks/words.ts'
import { contrast, DEFAULT_LOOK, frameEdges, isLookChoice, lightColor, lookFrom, LOOK_OPTIONS, PALETTES, restyleLine, STYLES } from '../hooks/looks.ts'

const line = (entry: AgentTreeLogEntry | undefined) => (entry ? logLine(entry, 'de') : undefined)

const spawn = (agentId: string, extra: Record<string, unknown> = {}) => ({
  agentId,
  agentType: 'Explore',
  description: `Auftrag ${agentId}`,
  background: false,
  fork: false,
  ...extra,
})

const done = (agentId?: string, extra: Record<string, unknown> = {}) => ({
  agentId,
  answer: 'OK',
  reason: 'answer',
  isAborted: false,
  durationMs: 900,
  ...extra,
})

describe('Datenmodell', () => {
  test('ein Unteragent läuft und wird fertig', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    expect(counts(s)).toEqual({ running: 1, done: 0, failed: 0, stopped: 0 })
    s = completed(s, done('a1'), 2)
    expect(counts(s)).toEqual({ running: 0, done: 1, failed: 0, stopped: 0 })
    expect(s.agents[0]?.endedAt).toBe(2)
  })

  test('ein abgebrochener Unteragent gilt als gestoppt, ein abgelehnter als fehlgeschlagen', () => {
    let s = spawned(spawned(createTree(0), spawn('a1'), 1), spawn('a2'), 1)
    s = completed(s, done('a1', { reason: 'aborted', isAborted: true }), 2)
    s = completed(s, done('a2', { reason: 'refusal' }), 2)
    expect(counts(s)).toEqual({ running: 0, done: 0, failed: 1, stopped: 1 })
  })

  test('kürzen behält laufende und wirft die ältesten fertigen', () => {
    let s = createTree(0)
    for (const id of ['a', 'b', 'c', 'd']) s = spawned(s, spawn(id), 1)
    for (const [i, id] of ['a', 'b', 'c'].entries()) s = completed(s, done(id), 10 + i)
    s = trimmed(s, 1)
    expect(s.agents.map(n => n.id)).toEqual(['c', 'd'])
    expect(trimmed(spawned(s, spawn('e'), 20), 1).agents.map(n => n.id)).toEqual(['c', 'd', 'e'])
  })

  test('kürzen räumt die Korrekturen entfernter Agenten mit ab', () => {
    let s = createTree(0)
    for (const id of ['a', 'b', 'c']) s = spawned(s, spawn(id), 1)
    s = correctionSent(correctionSent(s, { agentId: 'a', text: 'A', via: 'append' }, 2), { agentId: 'c', text: 'C', via: 'append' }, 2)
    s = completed(completed(s, done('a'), 10), done('b'), 11)
    s = trimmed(s, 1)
    expect(Object.keys(s.corrections ?? {})).toEqual(['c'])
  })

  test('ein Workflow mit 25 Agenten ist ein Bündel, laufende stehen vorn', () => {
    let s = spawned(createTree(0), spawn('solo'), 0)
    s = completed(s, done('solo'), 1)
    for (let i = 1; i <= 25; i++) s = spawned(s, spawn(`w${i}`, { workflowRunId: 'wf_1' }), 1 + i)
    const g = groups(s)
    expect(g.map(x => x.kind)).toEqual(['workflow', 'agent'])
    const bundle = g[0]
    expect(bundle?.kind === 'workflow' ? [bundle.size, bundle.running, bundle.lastDescription] : []).toEqual([
      25,
      25,
      'Auftrag w25',
    ])
  })

  test('das Protokoll hält die neuesten 150 Einträge', () => {
    let s = createTree(0)
    for (let i = 0; i < 250; i++) s = spawned(s, spawn(`p${i}`), i)
    expect(s.log.length).toBe(150)
    expect(line(s.log.at(-1))).toContain('Auftrag p249')
  })

  test('Hauptsitzung: Phasen, Rückgaben, Kontext und gekürzter Prompt', () => {
    let s = turnStarted(createTree(0), { text: 'x'.repeat(500) }, 1)
    expect([phaseOf(s), s.main.turn, line(s.log.at(-1))?.length]).toEqual(['planning', 1, 69])
    s = spawned(s, spawn('a1'), 2)
    expect(phaseOf(s)).toBe('delegating')
    s = completed(s, done('a1', { answer: 'abcd'.repeat(100) }), 3)
    expect([phaseOf(s), s.main.returned, s.main.returnedTokens]).toEqual(['reviewing', 1, 100])
    s = measured(s, { tokens: 68000, window: 200000, percent: 34 })
    expect([s.main.contextTokens, s.main.window, s.main.percent]).toEqual([68000, 200000, 34])
    s = completed(s, done(undefined), 4)
    expect(phaseOf(s)).toBe('idle')
    s = turnStarted(s, { text: 'weiter' }, 5)
    expect([phaseOf(s), s.main.turn, s.main.returned]).toEqual(['planning', 2, 0])
  })

  test('eine Rückmeldung eines Unteragenten ist keine neue Nutzerrunde', () => {
    let s = turnStarted(createTree(0), { text: 'Prüf das Auth-Modul' }, 1)
    s = spawned(s, spawn('a1', { background: true }), 2)
    s = completed(s, done('a1'), 3)
    s = completed(s, done(undefined), 4)
    s = turnStarted(s, { text: '<agent-message from="a1"> [Unteragent hand-back] OK' }, 5)
    s = completed(s, done(undefined), 6)
    expect([s.main.turn, s.main.returned]).toEqual([1, 1])
    expect(s.log.map(e => line(e))).toEqual([
      'Runde 1: Prüf das Auth-Modul',
      'Explore gestartet: Auftrag a1',
      'Explore fertig nach 1 s · ↑ 1',
      'Hauptsitzung fertig nach 1 s',
    ])
  })

  test('das Protokoll steht in zeitlicher Reihenfolge, auch für späte Meldungen', () => {
    let s = turnStarted(createTree(0), { text: 'los' }, 100)
    s = spawned(s, spawn('a1'), 300)
    s = localLogged(s, { model: 'qwen', ok: 1, tokens: 5, ms: 50, ask: 'kurz' }, 200)
    expect(s.log.map(e => e.at)).toEqual([100, 200, 300])
    expect(s.log[1]?.source).toBe('local')
  })

  test('übernimmt Agenten aus der Agentenliste, die vor dem Laden gestartet wurden', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = adopted(
      s,
      [
        { id: 'a1', description: 'Auftrag a1', type: 'Explore', status: 'running' },
        { id: 'x1', description: 'Vorher gestartet', type: 'Plan', status: 'running' },
        { id: 'x2', description: 'Schon fertig', type: 'general-purpose', status: 'completed' },
        { id: 'x3', description: 'Abgebrochen', type: 'general-purpose', status: 'killed' },
      ],
      5,
    )
    expect(s.agents.map(n => [n.id, n.type, n.status])).toEqual([
      ['a1', 'Explore', 'running'],
      ['x1', 'Plan', 'running'],
    ])
    expect(line(s.log.at(-1))).toBe('1 Agent aus der Agentenliste übernommen')
    expect(adopted(s, [{ id: 'x1', description: 'Vorher gestartet', type: 'Plan', status: 'running' }], 6)).toBe(s)
  })

  test('Code Mode: erkannt an REPL, Kennzeichen nur bei Wechsel neu, Codeblöcke zählen ohne Poll', () => {
    expect([codeModeOf(['Bash', 'REPL']), codeModeOf(['Bash', 'Poll']), codeModeOf([])]).toEqual([true, false, false])
    const tree = createTree(0)
    expect(codeModeSeen(tree, false)).toBe(tree)
    const marked = codeModeSeen(tree, true)
    expect([marked.codeMode, codeModeSeen(marked, true)]).toEqual([true, marked])
    expect(codeModeSeen(marked, false).codeMode).toBeUndefined()
    expect([freshTree(marked, 2).codeMode, freshTree(tree, 2).codeMode]).toEqual([true, undefined])
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = codeBlocksRan(s, 'a1', ['REPL', 'Poll', 'REPL'], 2)
    expect([s.agents[0]?.toolCount, s.agents[0]?.lastTool]).toEqual([2, 'REPL'])
    expect(codeBlocksRan(s, 'fremd', ['REPL'], 3)).toBe(s)
    expect([toolText('REPL', 'de'), toolText('REPL', 'en')]).toEqual(['führt Code aus', 'runs code'])
    expect(WORDS.en.correctionFrameCode('Read only')).toBe('Message from the user via Agent Tree: Read only\n\nIt applies to your task from now on. Take it into account in your remaining work and in your final report.')
  })

  test('ein geweckter oder fortgesetzter Agent läuft wieder und behält seine Zahlen', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = toolRan(toolRan(s, { agentId: 'a1', label: 'Read a.ts' }, 2), { agentId: 'a1', label: 'Read b.ts' }, 3)
    s = completed(s, done('a1'), 4)
    s = turnStarted(s, { text: 'neue Nachricht', agentId: 'a1' }, 5)
    expect([s.agents[0]?.status, s.agents[0]?.endedAt]).toEqual(['running', undefined])
    s = completed(s, done('a1'), 6)
    s = spawned(s, spawn('a1'), 7)
    expect([s.agents.length, s.agents[0]?.status, s.agents[0]?.toolCount]).toEqual([1, 'running', 2])
    expect(line(s.log.at(-1))).toBe('Explore fortgesetzt: Auftrag a1')
  })

  test('verschachtelte Unteragenten zählen nicht als Rückgabe an die Hauptsitzung', () => {
    let s = turnStarted(createTree(0), { text: 'los' }, 1)
    s = spawned(s, spawn('p'), 2)
    s = spawned(s, spawn('c', { parentAgentId: 'p' }), 3)
    s = completed(s, done('c'), 4)
    expect(s.main.returned).toBe(0)
    s = completed(s, done('p'), 5)
    expect(s.main.returned).toBe(1)
  })

  test('ein Ende vor dem Eintrag des Starts geht nicht verloren', () => {
    let s = completed(createTree(0), done('ghost', { reason: 'error' }), 1)
    s = spawned(s, spawn('ghost'), 2)
    expect([s.agents[0]?.status, s.agents[0]?.endedAt]).toEqual(['failed', 1])
    let t = completed(createTree(0), done('early', { answer: 'Spätes Ergebnis' }), 5)
    t = spawned(t, spawn('early'), 7)
    const n = t.agents[0]
    expect([n?.answer, (n?.startedAt ?? 0) <= (n?.endedAt ?? 0), t.log.at(-1)?.kind, t.main.returned]).toEqual(['Spätes Ergebnis', true, 'agentEnded', 1])
  })

  test('ein Ende, das die Agentenliste zuerst meldet, behält Antwort, Rückweg und Protokoll', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = synced(s, [{ id: 'a1', status: 'completed' }], 2)
    s = completed(s, done('a1', { answer: 'Ergebnis' }), 3)
    expect([s.agents[0]?.status, s.agents[0]?.answer, s.main.returned, s.log.at(-1)?.kind]).toEqual(['done', 'Ergebnis', 1, 'agentEnded'])
    s = completed(s, done('a1', { answer: 'Ergebnis' }), 4)
    expect(s.main.returned).toBe(1)
  })

  test('beim Kürzen fallen auch die Modellwahlen der entfernten Agenten weg', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 2)
    s = chosen(s, 'a1', 'sonnet', 3)
    s = completed(completed(s, done('a1'), 4), done('a2'), 5)
    s = trimmed(s, 1)
    expect(Object.keys(s.choices?.agents ?? {})).toEqual([])
  })

  test('beim Kürzen fallen auch die Denkstufen der entfernten Agenten weg', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 2)
    s = effortChosen(s, 'a1', 'low', 3)
    s = completed(completed(s, done('a1'), 4), done('a2'), 5)
    s = trimmed(s, 1)
    expect(Object.keys(s.choices?.efforts ?? {})).toEqual([])
  })

  test('Limits: 5 h und Woche zuerst, Unbekanntes bleibt, Kaputtes fällt weg', () => {
    expect(
      limitsFrom([
        { kind: 'seven_day', percentUsed: 84, resetsAt: 'x' },
        { kind: 'spend_limit', percentUsed: 112.5 },
        { kind: 'five_hour', percentUsed: 13 },
        { kind: 3, percentUsed: 1 },
        { kind: 'five_hour', percentUsed: Number.NaN },
        null,
      ]),
    ).toEqual([
      { kind: 'five_hour', percent: 13 },
      { kind: 'seven_day', percent: 84, resetsAt: 'x' },
      { kind: 'spend_limit', percent: 112.5 },
    ])
    expect(limitsFrom(undefined)).toEqual([])
  })

  test('Limits als Zeile: Balken im Stil, Prozent, Reset als Uhrzeit, ohne Balken bei Platzmangel', () => {
    const at = (month: number, day: number, hour: number, minute: number) => new Date(2026, month, day, hour, minute).toISOString()
    const limits = [
      { kind: 'five_hour', percent: 13, resetsAt: at(9, 29, 1, 40) },
      { kind: 'seven_day', percent: 84, resetsAt: at(10, 2, 9, 0) },
      { kind: 'spend_limit', percent: 112.5 },
    ]
    const de = limitSegments(limits, WORDS.de, STYLES.braille, 120)
    expect(de[0]).toBe('5 h ⣿⣀⣀⣀⣀⣀⣀⣀ 13 % bis 01:40')
    expect(de[1]).toMatch(/^ · Woche ⣿⣿⣿⣿⣿⣿⣿⣀ 84 % bis Mo\.? 09:00$/)
    expect(de[2]).toBe(' · Budget ⣿⣿⣿⣿⣿⣿⣿⣿ 113 %')
    expect(limitSegments(limits.slice(0, 2), WORDS.de, STYLES.braille, 40).join('')).not.toMatch(/⣿/)
    const en = limitSegments(limits.slice(0, 2), WORDS.en, STYLES.line, 120)
    expect(en).toEqual(['5h █░░░░░░░ 13% resets 01:40', ' · week ███████░ 84% resets Mon 09:00'])
  })

  test('die Zeile mit den Limits kostet das Protokoll eine Zeile', () => {
    const wide = { wide: true, tight: false, asRows: false, perRow: 3, sideRows: 15, earlier: false, height: 40, total: 3 }
    expect(planRows({ ...wide, limitRows: 1 }).logRows).toBe(planRows(wide).logRows - 1)
  })

  test('eine Modellwahl gilt nur ihrem Ziel: die offene Auswahl eines anderen bleibt, ein entfernter Agent bekommt keine', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 2)
    s = pickerOpened(s, 'a2')
    s = chosen(s, 'a1', 'sonnet', 3)
    expect([s.choices?.agents, s.choices?.picker]).toEqual([{ a1: 'sonnet' }, 'a2'])
    s = chosen(s, 'a2', 'opus', 4)
    expect([s.choices?.agents, s.choices?.picker]).toEqual([{ a1: 'sonnet', a2: 'opus' }, undefined])
    expect(chosen(s, 'gone', 'haiku', 5)).toBe(s)
  })

  test('abgebrochene Hauptrunde und leerer Rundentext', () => {
    let s = turnStarted(createTree(0), { text: 'los' }, 1)
    s = completed(s, done(undefined, { reason: 'aborted', isAborted: true }), 2)
    expect(line(s.log.at(-1))).toBe('Hauptsitzung abgebrochen nach 1 s')
    s = turnStarted(s, { text: '   ' }, 3)
    expect([s.main.turn, line(s.log.at(-1))]).toEqual([1, 'Hauptsitzung abgebrochen nach 1 s'])
  })

  test('Schritte setzen Modell, Effort und Kontext je Loop', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = stepped(s, { model: 'claude-opus-5-5', effort: 'high', contextTokens: 50000 }, 2)
    s = stepped(s, { agentId: 'a1', model: 'claude-haiku-4-5-20251001', effort: 'medium', contextTokens: 9000 }, 3)
    expect([s.main.model, s.main.effort]).toEqual(['claude-opus-5-5', 'high'])
    expect([s.agents[0]?.model, s.agents[0]?.effort, s.agents[0]?.contextTokens]).toEqual([
      'claude-haiku-4-5-20251001',
      'medium',
      9000,
    ])
  })

  test('Knöpfe der Leiste wirken über ihren Schlüssel', () => {
    const calls: string[] = []
    const actions = {
      select: (target: string) => void calls.push(`select ${target}`),
      pick: (target: string) => void calls.push(`pick ${target}`),
      choose: (target: string, family: string | undefined) => void calls.push(`choose ${target} ${family ?? '-'}`),
      effort: (target: string, effort: string | undefined) => void calls.push(`effort ${target} ${effort ?? '-'}`),
      close: () => void calls.push('close'),
      detail: (agentId: string) => void calls.push(`detail ${agentId}`),
      stop: (agentId: string) => void calls.push(`stop ${agentId}`),
      part: () => undefined,
      fast: () => undefined,
      look: () => undefined,
      restyle: () => undefined,
      restyleDefault: () => undefined,
      tab: () => undefined,
      logFilter: () => undefined,
      logOpen: () => undefined,
      report: () => undefined,
      compact: () => undefined,
      starOff: () => undefined, nudge: () => undefined, cap: () => undefined, noteTake: () => undefined, noteDrop: () => undefined, local: () => undefined, localPick: () => undefined,
      deselect: () => void calls.push('deselect'),
      write: () => undefined,
    }
    const keys = ['pick:new', 'pick:a1', 'choose:new:default', 'choose:a1:sonnet', 'picker:close', 'detail:a1', 'detail:close', 'stop:a1', 'select:a1', 'choose:sonnet', 'choose:a1:', 'picker', 'pickX', 'fremd:x']
    expect(keys.map(key => pressKey(actions, key))).toEqual([true, true, true, true, true, true, true, true, true, false, false, false, false, false])
    expect(calls).toEqual(['pick new', 'pick a1', 'choose new -', 'choose a1 sonnet', 'close', 'detail a1', 'close', 'stop a1', 'select a1'])
  })

  test('Modellwahl: gesehene Kennung der Familie, sonst ihr Alias', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = stepped(s, { model: 'claude-opus-5-5' }, 2)
    s = stepped(s, { agentId: 'a1', model: 'claude-sonnet-5-5' }, 3)
    expect([stepModelFor(s, 'opus'), stepModelFor(s, 'sonnet'), stepModelFor(s, 'haiku'), stepModelFor(s, 'mythos')]).toEqual([
      'claude-opus-5-5',
      'claude-sonnet-5-5',
      'haiku',
      'mythos',
    ])
    expect([...MODEL_FAMILIES.map(familyLabel), familyLabel('mythos')]).toEqual(['Haiku', 'Sonnet', 'Opus', 'Fable', 'Mythos'])
  })

  test('Zeilenplan: Kästen, Zeilen und Protokoll teilen sich die Höhe', () => {
    const wide = { wide: true, tight: false, asRows: false, perRow: 3, sideRows: 15, earlier: false }
    expect(planRows({ ...wide, height: 41, total: 3 })).toEqual({ shown: 3, logRows: 4 })
    expect(planRows({ ...wide, height: 41, total: 6 })).toEqual({ shown: 6, perLine: 1, logRows: 6 })
    expect(planRows({ ...wide, height: 60, total: 6 })).toEqual({ shown: 6, logRows: 6 })
    expect(planRows({ ...wide, height: undefined, total: 12 })).toEqual({ shown: 12, perLine: 1, logRows: 6 })
    const tight = { wide: false, tight: true, asRows: true, perRow: 3, sideRows: 4, earlier: false }
    expect(planRows({ ...tight, height: 33, total: 6 })).toEqual({ shown: 6, perLine: 1, logRows: 0 })
    expect(planRows({ ...tight, height: 40, total: 40 }).shown).toBeGreaterThan(7)
    expect(planRows({ ...tight, height: 30, total: 0 })).toEqual({ shown: 0, logRows: 6 })
  })

  test('eine umbrochene Zeile „an Unteragenten“ kostet das Protokoll eine Zeile', () => {
    const wide = { wide: true, tight: false, asRows: false, perRow: 3, sideRows: 15, earlier: false, height: 40, total: 3 }
    const one = planRows(wide)
    const two = planRows({ ...wide, labelRows: 2 })
    expect([two.shown, two.logRows]).toEqual([one.shown, one.logRows - 1])
  })

  test('der Fast-Mode-Knopf zählt beim Umbruch der Zeile „an Unteragenten“ mit', () => {
    const ui = { Box: 'Box', Text: 'Text', Button: 'Button' } as never
    const noop = () => {}
    const actions = { select: noop, pick: noop, choose: noop, effort: noop, close: noop, detail: noop, stop: noop, part: noop, fast: noop, starOff: noop, nudge: () => undefined, cap: () => undefined, noteTake: noop, noteDrop: noop, local: noop, localPick: noop, compact: noop, look: noop, restyle: noop, restyleDefault: noop, deselect: noop, write: noop, tab: noop, logFilter: noop, logOpen: noop, report: noop }
    let s = createTree(0)
    for (let i = 0; i < 8; i++) s = turnStarted(s, { text: `Runde ${i}` }, 1000 + i)
    const logRows = (t: typeof s, height: number) => (JSON.stringify(drawTree(ui, t, 77, height, { frame: 0, animate: false, now: 5000, actions })).match(/"key":"log:\d+:/g) ?? []).length
    expect([logRows(s, 22), logRows(withFast(s, false), 22)]).toEqual([3, 2])
  })

  test('die Auswahlzeile zählt ihre Umbrüche', () => {
    expect([pickerLines('neue Unteragenten', 120), pickerLines('neue Unteragenten', 59), pickerLines('neue Unteragenten', 30)]).toEqual([2, 4, 7])
    expect(pickerLines('Explore · Code lesen', 120, 'de', true)).toBe(3)
  })

  test('Laufzeichen drehen sich je Takt, ohne Bewegung steht es still', () => {
    expect([0, 1, 2, 3, 4].map(f => runningMark(f, true))).toEqual(['◐', '◓', '◑', '◒', '◐'])
    expect(runningMark(3, false)).toBe('◐')
  })

  test('Werkzeuge und Abgleich mit der Agentenliste', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = toolRan(s, { agentId: 'a1', label: 'Read flow.ts' }, 2)
    expect([s.agents[0]?.toolCount, s.agents[0]?.lastTool]).toEqual([1, 'Read flow.ts'])
    s = synced(s, [{ id: 'a1', status: 'killed' }, { id: 'fremd', status: 'failed' }], 3)
    expect(s.agents.map(n => [n.id, n.status])).toEqual([['a1', 'stopped']])
  })

  test('Formatierer', () => {
    expect([fmtAmount(950), fmtAmount(12345), fmtAmount(250000), fmtAmount(1200000), fmtAmount(undefined)]).toEqual([
      '950',
      '12,3k',
      '250k',
      '1,2M',
      '',
    ])
    expect([effortBar('low'), effortBar('high'), effortBar('max'), effortBar(undefined)]).toEqual([
      '▮▯▯▯▯',
      '▮▮▮▯▯',
      '▮▮▮▮▮',
      '',
    ])
    expect(clockTime(Date.UTC(2026, 9, 22, 9, 48, 3))).toMatch(/^\d\d:\d\d:\d\d$/)
    expect([modelLabel('claude-opus-5-5'), modelLabel('claude-haiku-4-5-20251001'), modelLabel('opus'), modelLabel(undefined)]).toEqual([
      'Opus 5.5',
      'Haiku 4.5',
      'Opus',
      '',
    ])
    expect(toolLabel('Bash', { command: 'git   status' })).toBe('Bash git')
    expect(toolLabel('Read', { file_path: '/home/x/hooks/model.ts' })).toBe('Read model.ts')
    expect(toolLabel('Agent', { description: 'Prüfung', prompt: 'lang' })).toBe('Agent Prüfung')
    expect([toolText(toolLabel('SubagentHandback', { message: 'OK' }), 'de'), toolText('SubagentHandback', 'en')]).toEqual(['Antwort übergeben', 'answer handed back'])
  })

  test('kurze Dauer, Rundung, Modellkennungen und Typen mit Namensraum', () => {
    expect([fmtShortDuration(45_000), fmtShortDuration(65_000), fmtShortDuration(754_000), fmtShortDuration(3_900_000)]).toEqual([
      '45 s',
      '1:05',
      '12:34',
      '1 h 5',
    ])
    expect([fmtAmount(999_600), fmtAmount(99_960)]).toEqual(['1M', '100k'])
    expect([
      modelLabel('eu.cloud.claude-sonnet-4-5-20250929-v1:0'),
      modelLabel('claude-opus-4-1@20250805'),
      modelLabel('sonnet[1m]'),
      modelLabel('claude-3-5-sonnet-20241022'),
      modelLabel('claude-opus-5-20260101'),
    ]).toEqual(['Sonnet 4.5', 'Opus 4.1', 'Sonnet', 'Sonnet 3.5', 'Opus 5'])
    expect([typeLabel('plugin:code-review'), typeLabel('Explore')]).toEqual(['code-review', 'Explore'])
  })

  test('Etiketten und Texte zeigen keine Befehlsargumente, Muster oder Geheimnisse', () => {
    expect(toolLabel('Bash', { command: 'curl -s --data vertraulich https://x' })).toBe('Bash curl')
    expect(toolLabel('Bash', { command: '/usr/bin/git status' })).toBe('Bash git')
    expect(toolLabel('Bash', { command: 'git status', description: 'Zeige Status' })).toBe('Bash Zeige Status')
    expect(toolLabel('Grep', { pattern: 'ghp_abcdef123456' })).toBe('Grep')
    expect(toolLabel('WebSearch', { query: 'vertraulich' })).toBe('WebSearch')
    expect(toolLabel('Bash', { description: 'Push mit ghp_abcdefghijklmnop' })).toBe('Bash Push mit •••')
    expect(toolLabel('Agent', { description: 'x'.repeat(100) }).length).toBe(40)
    const s = turnStarted(createTree(0), { text: 'a\u001b[31mb\u202ec token=geheim123 ' + 'y'.repeat(100) }, 1)
    expect(line(s.log.at(-1))).toBe(`Runde 1: ${`a b c ••• ${'y'.repeat(100)}`.slice(0, 60)}`)
    const t = spawned(createTree(0), spawn('a1', { description: 'z'.repeat(120) }), 1)
    expect(t.agents[0]?.description.length).toBe(80)
  })

  test('Sprache: Einstellung, Vorgabe und Protokollzeilen in beiden Sprachen', () => {
    expect([
      resolveLang('auto', 'German'),
      resolveLang('auto', 'Deutsch'),
      resolveLang('auto', 'english'),
      resolveLang('auto', undefined),
      resolveLang('de', 'english'),
      resolveLang('en', 'German'),
    ]).toEqual(['de', 'de', 'en', 'en', 'de', 'en'])
    let s = turnStarted(createTree(0), { text: 'Prüf das' }, 1)
    s = spawned(s, spawn('a1'), 2)
    s = completed(s, { agentId: 'a1', answer: 'x'.repeat(400), reason: 'answer', isAborted: false, durationMs: 65000 }, 3)
    expect(s.log.map(e => logLine(e, 'en'))).toEqual(['Round 1: Prüf das', 'Explore started: Auftrag a1', 'Explore done after 1:05 min · ↑ 100'])
    expect(logLine({ at: 1, source: 'session', text: 'alter Eintrag' }, 'en')).toBe('alter Eintrag')
  })

  test('Zeitleiste: Balken je Kasten auf der Spanne der Runde', () => {
    expect(timelineBar(0, 10, 0, 10, 10)).toBe('██████████')
    expect(timelineBar(5, 10, 0, 10, 10)).toBe('░░░░░█████')
    expect(timelineBar(0, 1, 0, 100, 10)).toBe('█░░░░░░░░░')
    expect(timelineBar(100, 100, 0, 100, 10)).toBe('░░░░░░░░░█')
    expect(timelineBar(3, 3, 3, 3, 5)).toBe('█████')
    expect([shimmer('████', 1), shimmer('░░██', 4), shimmer('░░██', -1), shimmer('', 3)]).toEqual(['█▓██', '▒░██', '░░█▓', ''])
  })

  test('Details: öffnen, laden, schließen, abgelehnt', () => {
    let s = spawned(createTree(0), { ...spawn('a1'), prompt: 'Lies den Code und nenne token=geheim123 nicht.' }, 1)
    s = spawned(s, spawn('a2'), 2)
    s = detailOpened(s, 'a1')
    expect([s.detail, s.agents[0]?.task]).toEqual([{ agentId: 'a1', state: 'ready' }, 'Lies den Code und nenne ••• nicht.'])
    s = pickerOpened(s, 'new')
    expect([s.detail, s.choices?.picker]).toEqual([undefined, 'new'])
    s = detailOpened(s, 'a2')
    expect([s.detail, s.choices?.picker]).toEqual([{ agentId: 'a2', state: 'loading' }, undefined])
    s = detailLoaded(s, 'a2', { task: 'Früher Auftrag', answer: 'Zwischenstand' })
    expect([s.detail?.state, s.agents[1]?.task, s.agents[1]?.answer]).toEqual(['ready', 'Früher Auftrag', 'Zwischenstand'])
    s = detailOpened(s, 'a2')
    expect(s.detail).toBeUndefined()
    s = detailLoaded(detailOpened(spawned(s, spawn('a3'), 3), 'a3'), 'a3', { denied: true })
    expect(s.detail).toEqual({ agentId: 'a3', state: 'denied' })
    expect(closed(s).detail).toBeUndefined()
    s = stepped(s, { agentId: 'a1', answer: 'Halbzeit', model: 'claude-haiku-5-5' }, 4)
    expect(s.agents[0]?.answer).toBe('Halbzeit')
    expect(excerpt('a'.repeat(500)).length).toBe(160)
  })

  test('Stopp: nur für laufende Agenten, das Ende zählt als gestoppt', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 1)
    s = stopRequested(s, 'a1', 2)
    s = stopRequested(s, 'a1', 3)
    expect([isStopping(s, 'a1'), isStopping(s, 'a2'), s.stopping, line(s.log.at(-1))]).toEqual([
      true,
      false,
      ['a1'],
      'Stopp für Explore angefordert',
    ])
    s = stopSent(stopSent(s, 'a1'), 'a1')
    expect([wasStopSent(s, 'a1'), s.stopSent]).toEqual([true, ['a1']])
    s = completed(s, { agentId: 'a1', answer: 'Gestoppt.', reason: 'answer', isAborted: false, durationMs: 1000 }, 4)
    expect([s.agents[0]?.status, s.stopping, s.stopSent, line(s.log.at(-1))]).toEqual(['stopped', [], [], 'Explore gestoppt'])
    expect(stopRequested(s, 'a1', 5)).toBe(s)
    s = stopRequested(s, 'a2', 6)
    s = synced(s, [{ id: 'a2', status: 'completed' }], 7)
    expect([s.agents[1]?.status, s.stopping]).toEqual(['done', []])
  })

  test('Stopp zählt nur, wenn der Stoppbericht wirklich hinausging', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 1)
    s = spawned(s, spawn('a3'), 1)
    s = stopRequested(stopRequested(stopRequested(s, 'a1', 2), 'a2', 2), 'a3', 2)
    s = completed(s, { agentId: 'a1', answer: 'Bericht', reason: 'answer', isAborted: false, durationMs: 1 }, 3)
    s = completed(s, { agentId: 'a2', answer: '', reason: 'error', isAborted: false, durationMs: 1 }, 3)
    s = stopCancelled(s, 'a3')
    expect([s.agents.map(n => n.status), isStopping(s, 'a3'), s.stopping]).toEqual([['done', 'failed', 'running'], false, []])
    s = synced(stopSent(stopRequested(s, 'a3', 4), 'a3'), [{ id: 'a3', status: 'completed' }], 5)
    expect(s.agents[2]?.status).toBe('stopped')
  })

  test('Maskierung: Schlüssel in Variablen, JSON und Google-Form', () => {
    for (const secret of [
      'DB_PASSWORD=hunter2',
      'AWS_SECRET_ACCESS_KEY=beispielwert',
      'PGPASSWORD=s3cr3t',
      '{"password": "hunter2"}',
      'key AIzaSyA1234567890abcdefghijklmnopqr',
      '\u001b[31mghp_abcdefghijklmnop\u001b[0m',
      '\u001b[32mBearer geheim123',
      'password="mein geheimes wort"',
      "token: 'zwei worte'",
      'https://nutzer:kennwort123@example.org/pfad',
      'Authorization: Basic dXNlcjpwYXNzd29yZA==',
      'DB_PASS=hunter3 psql',
      'MYSQL_PWD=hunter4',
    ]) {
      expect(excerpt(secret)).not.toMatch(/hunter2|beispielwert|s3cr3t|AIzaSy|ghp_|geheim123|geheimes|worte|kennwort123|dXNlcjpw|hunter3|hunter4/)
    }
    expect(excerpt('Lies den Code und prüfe die Tests')).toBe('Lies den Code und prüfe die Tests')
    expect(excerpt('SK-Kontenrahmen 03, Basic configuration, Kompass: Norden')).toBe('SK-Kontenrahmen 03, Basic configuration, Kompass: Norden')
    expect(toolLabel('Bash', { command: 'DB_PASS=hunter3 psql -h x' })).toBe('Bash psql')
  })

  test('leerer Auftrag zählt als unbekannt, gekürzte Agenten nehmen ihr Detail mit', () => {
    let s = spawned(createTree(0), { ...spawn('a1'), prompt: '' }, 1)
    expect([s.agents[0]?.task, detailOpened(s, 'a1').detail?.state]).toEqual([undefined, 'loading'])
    s = detailOpened(s, 'a1')
    s = completed(s, done('a1'), 2)
    for (let i = 2; i <= 6; i++) s = completed(spawned(s, spawn(`a${i}`), i + 1), done(`a${i}`), i + 2)
    s = trimmed(s, 5)
    expect([s.agents.some(n => n.id === 'a1'), s.detail]).toEqual([false, undefined])
  })

  test('Verbinder: Punkte laufen beim Verteilen nach außen und beim Zurückgeben nach innen', () => {
    expect(connector(21, [2, 10, 18], 10, 'split')).toBe('  ┌───────┼───────┐  ')
    expect(connector(21, [2, 10, 18], 10, 'split', 0)).toBe('  ┌──────•┼•──────┐  ')
    expect(connector(21, [2, 10, 18], 10, 'split', 2)).toBe('  ┌────•·─┼─·•────┐  ')
    expect(connector(21, [2, 10, 18], 10, 'merge', 0)).toBe('  └•──────┼──────•┘  ')
    expect(connector(21, [2, 10, 18], 10, 'merge', 2)).toBe('  └─·•────┼────•·─┘  ')
    expect(connector(21, [2, 10, 18], 10, 'split', 7)).toBe(connector(21, [2, 10, 18], 10, 'split', 0))
  })

  test('Kosten stehen in der Statuszeile, in beiden Sprachen', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = measured(s, { tokens: 1000, window: 200000, percent: 1, costUsd: 0.4234 })
    expect([statusText(s, 'de'), statusText(s, 'en')]).toEqual([
      'Unteragenten [1/1] · Kontext [1 %] · 0,42 $',
      'Sub-agents [1/1] · context [1%] · $0.42',
    ])
    expect([fmtAmount(12345, '.'), fmtAmount(12345)]).toEqual(['12.3k', '12,3k'])
  })
})

describe('Korrekturen', () => {
  const one = () => spawned(createTree(0), spawn('sub-1'), 1)

  test('eine Korrektur wird als geschickt vermerkt, gezählt und maskiert protokolliert', () => {
    const s = correctionSent(one(), { agentId: 'sub-1', text: 'Nimm token=abc123 raus', via: 'append' }, 1000)
    const c = s.corrections?.['sub-1']
    expect([c?.state, c?.count, c?.via, c?.at]).toEqual(['sent', 1, 'append', 1000])
    expect(c?.text).toContain('•••')
    expect(c?.text).not.toContain('abc123')
    expect(line(s.log.at(-1))).toBe('Korrektur an Explore: Nimm ••• raus')
  })

  test('eine zweite Korrektur zählt weiter', () => {
    let s = correctionSent(one(), { agentId: 'sub-1', text: 'A', via: 'append' }, 2)
    s = correctionSent(s, { agentId: 'sub-1', text: 'B', via: 'send' }, 3)
    const c = s.corrections?.['sub-1']
    expect([c?.count, c?.via, c?.text, c?.state]).toEqual([2, 'send', 'B', 'sent'])
  })

  test('der nächste Schritt setzt gelesen, nur aus geschickt', () => {
    const fresh = one()
    expect(correctionRead(fresh, 'sub-1', 5)).toBe(fresh)
    let s = correctionSent(fresh, { agentId: 'sub-1', text: 'A', via: 'append' }, 2)
    s = correctionRead(s, 'sub-1', 2000)
    expect([s.corrections?.['sub-1']?.state, s.corrections?.['sub-1']?.readAt]).toEqual(['read', 2000])
    expect(correctionRead(s, 'sub-1', 3000)).toBe(s)
  })

  test('eine gescheiterte Korrektur lässt eine offene stehen und nennt ihren eigenen Text', () => {
    let s = correctionSent(one(), { agentId: 'sub-1', text: 'A', via: 'append' }, 2)
    const before = s.corrections?.['sub-1']
    s = correctionFailed(s, { agentId: 'sub-1', text: 'B', before }, 3)
    expect(s.corrections?.['sub-1']).toEqual(before)
    expect(line(s.log.at(-1))).toBe('Korrektur an Explore nicht zugestellt: B')
    const t = correctionFailed(one(), { agentId: 'sub-1', text: 'Nur B', before: undefined }, 3)
    expect([t.corrections?.['sub-1']?.state, t.corrections?.['sub-1']?.text, t.corrections?.['sub-1']?.count]).toEqual(['failed', 'Nur B', 0])
  })

  test('correctionSent ohne Neuzählung behält den Zähler, correctionCounted zählt weiter', () => {
    let s = correctionSent(one(), { agentId: 'sub-1', text: 'A', via: 'send', recount: false }, 2)
    expect([s.corrections?.['sub-1']?.state, s.corrections?.['sub-1']?.count]).toEqual(['sent', 0])
    s = correctionCounted(s, 'sub-1')
    expect([s.corrections?.['sub-1']?.state, s.corrections?.['sub-1']?.count]).toEqual(['sent', 1])
    const kept = correctionFailed(s, { agentId: 'sub-1', text: 'A', count: 7 }, 3)
    expect([kept.corrections?.['sub-1']?.state, kept.corrections?.['sub-1']?.count]).toEqual(['failed', 7])
  })

  test('pendingCorrection kennt nur geschickte', () => {
    const fresh = one()
    expect(pendingCorrection(fresh, 'sub-1')).toBeUndefined()
    const s = correctionSent(fresh, { agentId: 'sub-1', text: 'A', via: 'append' }, 2)
    expect(pendingCorrection(s, 'sub-1')?.count).toBe(1)
    expect(pendingCorrection(correctionRead(s, 'sub-1', 3), 'sub-1')).toBeUndefined()
    expect(pendingCorrection(correctionFailed(fresh, { agentId: 'sub-1', text: 'B', before: undefined }, 3), 'sub-1')).toBeUndefined()
    expect(pendingCorrection(s, undefined)).toBeUndefined()
  })

  test('correctionHeld merkt sich das Anhalten der Rückgabe einmal', () => {
    const s = correctionSent(one(), { agentId: 'sub-1', text: 'A', via: 'append' }, 2)
    const held = correctionHeld(s, 'sub-1')
    expect(held.corrections?.['sub-1']?.held).toBe(true)
    expect(correctionHeld(one(), 'sub-1').corrections).toBeUndefined()
  })

  test('ein langer Text wird gekürzt vermerkt', () => {
    const s = correctionSent(one(), { agentId: 'sub-1', text: 'x'.repeat(5000), via: 'append' }, 2)
    expect(s.corrections?.['sub-1']?.text.length ?? 0).toBeLessThanOrEqual(160)
    expect(String(s.log.at(-1)?.data?.text ?? '').length).toBeLessThanOrEqual(60)
  })

  test('Aussehen und Modellwahl schließen einander', () => {
    let s = pickerOpened(one(), 'sub-1')
    s = lookOpened(s)
    expect([s.lookOpen, s.choices?.picker]).toEqual([true, undefined])
    s = pickerOpened(s, 'sub-1')
    expect([s.lookOpen, s.choices?.picker]).toEqual([undefined, 'sub-1'])
    s = closed(lookOpened(s))
    expect([s.lookOpen, s.choices?.picker]).toEqual([undefined, undefined])
  })

  test('der Hinweis beim Anhalten verlangt eine neue Abgabe über das genannte Werkzeug', () => {
    expect(WORDS.de.correctionWaiting('SubagentHandback')).toMatch(/SubagentHandback erneut/)
    expect(WORDS.en.correctionWaiting('SubagentHandback')).toMatch(/SubagentHandback again/)
    expect(WORDS.en.correctionFrame('Use b.ts', 'SubagentHandback')).toMatch(/Use b\.ts[\s\S]*report via SubagentHandback/)
  })

  test('Aussehen und Detailkasten schließen einander', () => {
    let s = detailOpened(one(), 'sub-1')
    s = lookOpened(s)
    expect([s.lookOpen, s.detail]).toEqual([true, undefined])
    s = detailOpened(s, 'sub-1')
    expect([s.lookOpen, s.detail?.agentId]).toEqual([undefined, 'sub-1'])
  })
})

describe('Stopp am Kasten', () => {
  test('pressKey kennt halt', () => {
    const stopped: string[] = []
    const actions = { select: () => {}, pick: () => {}, choose: () => {}, effort: () => {}, close: () => {}, detail: () => {}, stop: (id: string) => void stopped.push(id), part: () => {}, fast: () => {}, starOff: () => {}, nudge: () => undefined, cap: () => undefined, noteTake: () => {}, noteDrop: () => {}, local: () => {}, localPick: () => {}, compact: () => {}, look: () => {}, restyle: () => {}, restyleDefault: () => {}, deselect: () => {}, write: () => {}, tab: () => {}, logFilter: () => {}, logOpen: () => {}, report: () => {} }
    expect(pressKey(actions, 'halt:sub-1')).toBe(true)
    expect(stopped).toEqual(['sub-1'])
  })
})

describe('Auto-Compact', () => {
  const tree = (main: Record<string, unknown>) => ({ ...createTree(0), main: { ...createTree(0).main, active: false, ...main } }) as never
  const cache = (left: number) => ({ ttl: '1h', expiresAt: 1_000_000 + left })

  test('meldet sich erst kurz vor der Schwelle', () => {
    expect(compactDue(tree({ compactAt: 160_000, contextTokens: 120_000 }), 1_000_000)).toBeUndefined()
    expect(compactDue(tree({ compactAt: 160_000, contextTokens: 128_000 }), 1_000_000)).toMatchObject({ reason: 'near', left: 32_000 })
    expect(compactDue(tree({ compactAt: 160_000, contextTokens: 170_000 }), 1_000_000)).toMatchObject({ reason: 'near', left: 0 })
  })

  test('ist Auto-Compact aus, meldet es sich nie', () => {
    expect(compactDue(tree({ contextTokens: 999_000, cache: cache(60_000) }), 1_000_000)).toBeUndefined()
  })

  test('nennt den ablaufenden Cache nur bei großem Kontext und in der Pause', () => {
    const big = { compactAt: 967_000, contextTokens: 412_000 }
    expect(compactDue(tree({ ...big, cache: cache(5 * 60_000) }), 1_000_000)).toMatchObject({ reason: 'cooling', minutes: 5, tokens: 412_000 })
    expect(compactDue(tree({ ...big, active: true, cache: cache(5 * 60_000) }), 1_000_000)).toBeUndefined()
    expect(compactDue(tree({ ...big, cache: cache(50 * 60_000) }), 1_000_000)).toBeUndefined()
    expect(compactDue(tree({ ...big, cache: cache(-1) }), 1_000_000)).toBeUndefined()
    expect(compactDue(tree({ ...big, contextTokens: 60_000, cache: cache(5 * 60_000) }), 1_000_000)).toBeUndefined()
  })
})

describe('Aussehen', () => {
  const hex = (value: string) => /^#[0-9A-F]{6}$/i.test(value)

  test('contrast rechnet nach WCAG', () => {
    const round = (n: number) => Math.round(n * 100) / 100
    expect(round(contrast('#FFFFFF', '#000000'))).toBe(21)
    expect(round(contrast('#7BE396', '#FFFFFF'))).toBe(1.58)
  })

  test('Hell erreicht auf Weiß 4,5 zu 1, die dunklen Schemata auf #1C1C26', () => {
    for (const value of Object.values(PALETTES.light).filter(hex)) expect(contrast(value, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    for (const name of ['original', 'retro', 'mono'] as const) {
      for (const value of Object.values(PALETTES[name]).filter(hex)) expect(contrast(value, '#1C1C26')).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('Original entspricht den ursprünglichen Farben', () => {
    expect(PALETTES.original).toEqual({ main: '#E6845D', agent: '#7CAAE8', cache: '#B1A7E6', done: '#7BE396', dim: '#8E8E9A', failed: 'error', warn: 'warning' })
  })

  test('lookFrom übernimmt gültige Felder und füllt den Rest mit Standard', () => {
    expect(lookFrom({ style: 'braille', colors: 'zickzack' })).toEqual({ ...DEFAULT_LOOK, style: 'braille' })
    expect(lookFrom({ style: 'hud', colors: 'retro', light: 'gold' })).toEqual({ style: 'hud', colors: 'retro', light: 'gold' })
    expect(lookFrom(null)).toEqual(DEFAULT_LOOK)
    expect(lookFrom(7)).toEqual(DEFAULT_LOOK)
  })

  test('restyleLine setzt Äste in die Zeichen des Stils um', () => {
    expect(restyleLine('┌──┼──┐', STYLES.braille)).toBe('⡖⠒⠒⡗⠒⠒⡆')
    expect(restyleLine('┌─•·┼─┐', STYLES.ascii)).toBe('+-*.+-+')
    expect(restyleLine('└─┴─┘ ▼', STYLES.pixel)).toBe('┗━┻━┛ ▼')
    expect(restyleLine('┌─•·┼─┐', STYLES.line)).toBe('┌─•·┼─┐')
  })

  test('jeder Stil ist vollständig', () => {
    expect(Object.keys(STYLES).sort()).toEqual([...LOOK_OPTIONS.style].sort())
    for (const glyphs of Object.values(STYLES)) {
      expect(Object.keys(glyphs.lines).sort()).toEqual(['·', '┌', '┐', '└', '┘', '├', '┤', '┬', '┴', '┼', '─', '│', '•', '▼'].sort())
      expect(glyphs.spinner.length).toBeGreaterThanOrEqual(4)
      expect([glyphs.frame.tl, glyphs.frame.t, glyphs.frame.tr, glyphs.frame.l, glyphs.frame.r, glyphs.frame.bl, glyphs.frame.b, glyphs.frame.br].every(c => [...c].length === 1)).toBe(true)
    }
    expect([STYLES.line.border, STYLES.ascii.border]).toEqual(['single', undefined])
    expect(frameEdges(STYLES.ascii, 5)).toEqual({ top: '+---+', bottom: '+---+' })
  })

  test('frameEdges zeichnet Kanten in voller Breite, HUD mit Strichen an den Ecken', () => {
    expect(frameEdges(STYLES.pixel, 6)).toEqual({ top: '▗▄▄▄▄▖', bottom: '▝▀▀▀▀▘' })
    expect(frameEdges(STYLES.hud, 8)).toEqual({ top: '┌╴    ╶┐', bottom: '└╴    ╶┘' })
    expect(frameEdges(STYLES.hud, 3)).toEqual({ top: '┌ ┐', bottom: '└ ┘' })
    expect(frameEdges(STYLES.braille, 1)).toEqual({ top: '⡏', bottom: '⣇' })
    expect(frameEdges(STYLES.round, 6)).toEqual({ top: '╭────╮', bottom: '╰────╯' })
    expect(frameEdges(STYLES.double, 6)).toEqual({ top: '╔════╗', bottom: '╚════╝' })
    expect(frameEdges(STYLES.shadow, 6)).toEqual({ top: '┌────╖', bottom: '╘════╝' })
  })

  test('isLookChoice kennt nur Zeilen und Möglichkeiten der Auswahl', () => {
    expect([isLookChoice('style', 'hud'), isLookChoice('colors', 'hud'), isLookChoice('toString', 'hud'), isLookChoice('light', 'gold')]).toEqual([true, false, false, true])
  })

  test('lookChoice versteht Befehle auf Deutsch und Englisch', () => {
    expect(lookChoice('stil', 'braille')).toEqual({ row: 'style', id: 'braille' })
    expect(lookChoice('style', 'linie')).toEqual({ row: 'style', id: 'line' })
    expect([lookChoice('stil', 'rund'), lookChoice('stil', 'doppelt'), lookChoice('style', 'shadow')]).toEqual([{ row: 'style', id: 'round' }, { row: 'style', id: 'double' }, { row: 'style', id: 'shadow' }])
    expect(lookChoice('farben', 'hell')).toEqual({ row: 'colors', id: 'light' })
    expect(lookChoice('colors', 'light')).toEqual({ row: 'colors', id: 'light' })
    expect(lookChoice('licht', 'weiss')).toEqual({ row: 'light', id: 'white' })
    expect(lookChoice('licht', 'weiß')).toEqual({ row: 'light', id: 'white' })
    expect(lookChoice('licht', 'zickzack')).toEqual({ row: 'light' })
    expect([lookChoice('stil', 'standard'), lookChoice('farben', 'default'), lookChoice('licht', 'standard')]).toEqual([{ row: 'style', id: 'line' }, { row: 'colors', id: 'original' }, { row: 'light', id: 'standard' }])
    expect([lookChoice('glow', 'gold'), WORDS.en.lookRow.light]).toEqual([{ row: 'light', id: 'gold' }, 'Glow'])
    expect(lookChoice('clear', '')).toBeUndefined()
  })

  test('litCells legt drei Zellen hinter den Kopf des Lichts, auch über den Rand', () => {
    expect([litCells(15, 5), litCells(15, 0), litCells(15, 16), litCells(2, 1), litCells(0, 3)]).toEqual([[3, 4, 5], [0, 13, 14], [0, 1, 14], [0, 1], []])
  })

  test('das Zeichen der Korrektur steht hinter dem Statuswort und bleibt im Kasten sichtbar', () => {
    const width = AGENT_WIDTH - 2
    const at = (text: string, mark: string) => [...text].indexOf(mark)
    expect(statusWithMark('◐ running', '✉', ' · 12.3k', width)).toBe('◐ running ✉ · 12.3k')
    expect(at(statusWithMark('● fertig', '✓', ' · 12:34', width), '✓')).toBeLessThan(width)
    expect(statusWithMark('✗ fehlgeschlagen', '✓', '', width)).toBe('✗ fehlgeschlagen✓')
    expect(statusWithMark('◐ läuft', '', ' · 70,9k', width)).toBe('◐ läuft · 70,9k')
    expect([...statusWithMark('◐ ein sehr langes Statuswort', '✉', '', width)].length).toBeLessThanOrEqual(width)
    expect(at(statusWithMark('◐ ein sehr langes Statuswort', '✉', '', width), '✉')).toBe(width - 1)
  })

  test('ein unbekanntes Aussehen zeichnet wie der Standard', () => {
    const ui = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input' } as never
    const draw = (appearance?: unknown) =>
      JSON.stringify(drawTree(ui, spawned(createTree(0), spawn('sub-1'), 1), 90, 60, { frame: 0, animate: false, now: 5000, ...(appearance ? { appearance: appearance as never } : {}) }))
    expect(draw({ style: 'zickzack', colors: 'neon', light: 'blitz' })).toBe(draw())
  })

  test('im Schema Hell sind alle Lichtfarben auf Weiß sichtbar, sonst gelten die hellen', () => {
    for (const light of LOOK_OPTIONS.light) {
      const color = lightColor({ ...DEFAULT_LOOK, colors: 'light', light })
      if (color) expect(contrast(color, '#FFFFFF')).toBeGreaterThanOrEqual(3)
    }
    expect([lightColor({ ...DEFAULT_LOOK, light: 'white' }), lightColor(DEFAULT_LOOK)]).toEqual(['#FFFFFF', undefined])
  })

  test('die Hilfezeile zeigt nur ganze Einträge, die wichtigsten zuerst', () => {
    expect(helpLine(WORDS.de.help, 77)).toBe('ctrl+x tab: Leiste · Kasten: wählen · s: stoppen · e: Denkstufe · m: Modell')
    expect(helpLine(WORDS.en.help, 77)).toBe('ctrl+x tab: pane · box: select · s: stop · e: effort · m: model · a: look')
    expect(helpLine(WORDS.de.help, 30)).toBe('ctrl+x tab: Leiste')
    expect(helpLine(WORDS.de.help, 10)).toBe('ctrl+x tab: Leiste')
  })

  test('die Auswahl zählt die Licht-Vorschau mit', () => {
    expect([lookLines(60, 'de'), lookLines(90, 'de')]).toEqual([9, 7])
  })

  test('ohne Input zeichnet der Detailkasten kein Textfeld und stürzt nicht ab', () => {
    const ui = { Box: 'Box', Text: 'Text', Button: 'Button' } as never
    const s = detailOpened(spawned(createTree(0), spawn('sub-1'), 1), 'sub-1')
    const noop = () => {}
    const actions = { select: noop, pick: noop, choose: noop, effort: noop, close: noop, detail: noop, stop: noop, part: noop, fast: noop, starOff: noop, nudge: () => undefined, cap: () => undefined, noteTake: noop, noteDrop: noop, local: noop, localPick: noop, compact: noop, look: noop, restyle: noop, restyleDefault: noop, deselect: noop, write: noop, tab: noop, logFilter: noop, logOpen: noop, report: noop }
    const text = JSON.stringify(drawTree(ui, s, 90, 60, { frame: 0, animate: false, now: 5000, actions }))
    expect(text).not.toMatch(/say:sub-1/)
  })

  test('der Spinner folgt dem Stil', () => {
    expect(runningMark(1, true, STYLES.braille.spinner)).toBe('⠙')
    expect(runningMark(5, false, STYLES.braille.spinner)).toBe('⠋')
    expect(runningMark(2, true)).toBe('◑')
  })

  test('nur bekannte Modellfamilien kommen aus dem Speicher', () => {
    expect(familyFrom('haiku')).toBe('haiku')
    expect(familyFrom('fable')).toBe('fable')
    expect(familyFrom('gpt-9')).toBeUndefined()
    expect(familyFrom(null)).toBeUndefined()
    expect(familyFrom(42)).toBeUndefined()
  })

  test('die gespeicherte Modellwahl setzt neue Unteragenten ohne Protokollzeile', () => {
    const s = createTree(0)
    const restored = withNewAgents(s, 'opus')
    expect(restored.choices?.newAgents).toBe('opus')
    expect(restored.log).toEqual(s.log)
    expect(withNewAgents(restored, 'opus')).toBe(restored)
  })

  test('nur bekannte Denkstufen kommen aus dem Speicher', () => {
    for (const level of ['low', 'medium', 'high', 'xhigh', 'max']) expect(effortFrom(level)).toBe(level)
    expect(effortFrom('turbo')).toBeUndefined()
    expect(effortFrom(null)).toBeUndefined()
    expect(effortFrom(3)).toBeUndefined()
  })

  test('die Stufe für neue Unteragenten gilt ab ihrem Start, die eigene Wahl eines Agenten geht vor', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    expect(stepEffortFor(s, 'a1')).toBeUndefined()
    s = withNewEffort(s, 'low')
    expect(stepEffortFor(s, 'a1')).toBeUndefined()
    expect(stepEffortFor(s, 'a2', 'low')).toBe('low')
    s = spawned(s, { ...spawn('a2'), effort: 'low' }, 2)
    s = withNewEffort(s, 'high')
    expect(stepEffortFor(s, 'a2')).toBe('low')
    s = effortChosen(s, 'a1', 'max', 2)
    expect(stepEffortFor(s, 'a1')).toBe('max')
    s = effortChosen(s, 'a1', undefined, 3)
    expect(stepEffortFor(s, 'a1')).toBeUndefined()
    expect(s.log.at(-1)?.kind).toBe('effort')
  })
})

describe('Kürzen, Maskierung und Zähler', () => {
  test('sehr lange Texte ohne Leerzeichen werden schnell gekürzt', () => {
    for (const text of ['a'.repeat(120_000), 'a.'.repeat(60_000), 'KEY'.repeat(40_000), 'token'.repeat(24_000), '0123456789abcdef'.repeat(7_500), 'sk-'.repeat(40_000), 'a='.repeat(60_000), 'A='.repeat(60_000), 'a-'.repeat(60_000), 'token="'.repeat(15_000), 'x://'.repeat(30_000)]) {
      const started = Date.now()
      const out = excerpt(text)
      expect(Date.now() - started).toBeLessThan(1500)
      expect(out.length).toBeLessThanOrEqual(160)
    }
  })

  test('Kürzen trennt kein Zeichen außerhalb der Grundebene', () => {
    const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/
    expect(lone.test(excerpt('a'.repeat(79) + '🐛', 80))).toBe(false)
    const tree = createTree(0)
    const s = spawned(tree, { agentId: 'x', agentType: 'Plan', description: 'a'.repeat(79) + '🐛🐛', prompt: 'p' } as never, 1)
    expect(lone.test(s.agents[0]?.description ?? '')).toBe(false)
  })

  test('Einzahl in den Zählern', () => {
    expect(WORDS.de.more(1, 1)).toBe('+1 weiterer, 1 davon läuft')
    expect(WORDS.de.more(1, 0)).toBe('+1 weiterer beendet')
    expect(WORDS.de.more(3, 2)).toBe('+3 weitere, 2 davon laufen')
    expect(WORDS.de.lines.workflowDone({ size: 1 })).toBe('Workflow fertig: 1 Agent')
    expect(WORDS.en.lines.workflowDone({ size: 1 })).toBe('Workflow done: 1 agent')
    expect(WORDS.en.lines.workflowDone({ size: 2 })).toBe('Workflow done: 2 agents')
  })
})

describe('Maskierung, Kürzen nach Zeichenfolgen und neuer Baum', () => {
  test('Geheimnisse hinter langen Namen, in Kopfzeilen und hinter Zuweisungen bleiben maskiert', () => {
    for (const secret of [
      'export ' + 'A'.repeat(70) + '_KEY=hunter2',
      'DB_PASSWORD_' + 'X'.repeat(70) + '=hunter2',
      'x'.repeat(40) + 'http://user:hunter2@host',
      'x-api-key: hunter2',
      'foo=token=hunter2',
      '--password=hunter2',
    ]) {
      expect(excerpt(secret, 500)).not.toMatch(/hunter2/)
    }
    expect(excerpt('Kompass: Norden, Seite=3, Weg: links')).toBe('Kompass: Norden, Seite=3, Weg: links')
  })

  test('Kürzen trennt keine Zeichenfolgen', () => {
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
    expect(excerpt('x' + family + 'y', 4)).toBe('x')
    expect(excerpt('\u{1F1E9}\u{1F1EA}\u{1F1EB}\u{1F1F7}', 6)).toBe('\u{1F1E9}\u{1F1EA}')
    expect(excerpt('e\u0301abc', 1)).toBe('')
    expect(excerpt('abcdef', -1)).toBe('')
  })

  test('ein neuer Baum nimmt die Wahlen aller Agenten mit, die Knoten nur von laufenden', () => {
    let s = spawned(createTree(0), { ...spawn('a1'), effort: 'low' }, 1)
    s = spawned(s, { ...spawn('a2'), effort: 'high' }, 2)
    s = chosen(s, 'a1', 'opus', 3)
    s = completed(s, { agentId: 'a2', answer: 'fertig', reason: 'done', isAborted: false, durationMs: 1 }, 4)
    const fresh = freshTree(s, 5)
    expect(fresh.agents.map(n => n.id)).toEqual(['a1'])
    expect(fresh.choices?.efforts).toEqual({ a1: 'low', a2: 'high' })
    expect(fresh.choices?.agents).toEqual({ a1: 'opus' })
    expect(freshTree(fresh, 6).choices?.efforts).toEqual({ a1: 'low', a2: 'high' })
    const ended = freshTree(completed(fresh, { agentId: 'a1', answer: 'fertig', reason: 'done', isAborted: false, durationMs: 1 }, 7), 8)
    expect([ended.agents, ended.choices?.efforts, ended.choices?.agents]).toEqual([[], { a1: 'low', a2: 'high' }, { a1: 'opus' }])
  })

  test('ein neuer Baum nimmt angeforderte Stopps und Korrekturen laufender Agenten mit', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, spawn('a2'), 1)
    s = stopRequested(s, 'a1', 2)
    s = correctionSent(s, { agentId: 'a1', text: 'Nimm das raus', via: 'append' }, 3)
    s = completed(s, { agentId: 'a2', answer: 'fertig', reason: 'done', isAborted: false, durationMs: 1 }, 4)
    const fresh = freshTree(s, 5)
    expect(isStopping(fresh, 'a1')).toBe(true)
    expect(pendingCorrection(fresh, 'a1')?.text).toBe('Nimm das raus')
  })

  test('ein beim Fortsetzen schon bekannter Agent bekommt die Stufe nur ohne eigene', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = spawned(s, { ...spawn('a1'), effort: 'low' }, 2)
    expect(stepEffortFor(s, 'a1')).toBe('low')
    s = effortChosen(s, 'a1', 'max', 3)
    s = spawned(s, { ...spawn('a1'), effort: 'low' }, 4)
    expect(stepEffortFor(s, 'a1')).toBe('max')
  })
})

describe('Eingaben für die Denkstufe', () => {
  test('nur Zeilen, die eine Anfrage als Nutzerzeile trägt, und Zwischeneingaben zählen', () => {
    expect(isNewInput('prompt', { role: 'user' })).toBe(true)
    expect(isNewInput('delivery', { role: 'user' })).toBe(true)
    expect(isNewInput('note', { role: 'user' })).toBe(true)
    expect(isNewInput('note', {})).toBe(false)
    expect(isNewInput('command', { name: 'local_command' })).toBe(false)
    expect(isNewInput('attachment', { role: 'user', name: 'queued_command' })).toBe(true)
    expect(isNewInput('attachment', { role: 'user', name: 'nested_memory' })).toBe(false)
  })
})

describe('Namen mit Bindestrich und Pfade', () => {
  test('harmlose Namen mit Bindestrich bleiben lesbar, Schlüssel am Ende werden maskiert', () => {
    expect(excerpt('fix secret-detection: false positives')).toBe('fix secret-detection: false positives')
    expect(excerpt('Add token-count: field to schema')).toBe('Add token-count: field to schema')
    expect(excerpt('password-reset: on')).toBe('password-reset: on')
    expect(excerpt('my-token=hunter2 x')).not.toMatch(/hunter2/)
    expect(excerpt('x-api-key: hunter2')).not.toMatch(/hunter2/)
  })

  test('Windows-Pfade werden im Werkzeugtext auf den Dateinamen gekürzt', () => {
    expect(toolLabel('Read', { file_path: 'C:\\Users\\name\\projects\\agent-tree\\hooks\\register.tsx' })).toBe('Read register.tsx')
  })
})


describe('Dateien und Tätigkeit je Agent', () => {
  test('toolKind ordnet die Werkzeuge zu', () => {
    expect(toolKind('Read')).toBe('read')
    for (const t of ['Edit', 'Write', 'NotebookEdit']) expect(toolKind(t)).toBe('change')
    for (const t of ['Grep', 'Glob']) expect(toolKind(t)).toBe('search')
    expect(toolKind('Bash')).toBe('run')
    for (const t of ['WebFetch', 'WebSearch']) expect(toolKind(t)).toBe('web')
    for (const t of ['Agent', 'Task']) expect(toolKind(t)).toBe('agent')
    expect(toolKind('TodoWrite')).toBe('other')
  })

  test('fileNameOf nimmt nur den Namen', () => {
    expect(fileNameOf({ file_path: '/a/b/auth.ts' })).toBe('auth.ts')
    expect(fileNameOf({ notebook_path: 'C:\\x\\n.ipynb' })).toBe('n.ipynb')
    expect(fileNameOf({})).toBeUndefined()
  })

  test('toolRan führt gelesene Dateien ohne Doppel, der jüngste Name steht hinten', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = toolRan(s, { agentId: 'a1', label: 'Read auth.ts', kind: 'read', file: 'auth.ts' }, 2)
    s = toolRan(s, { agentId: 'a1', label: 'Read api.ts', kind: 'read', file: 'api.ts' }, 3)
    s = toolRan(s, { agentId: 'a1', label: 'Read auth.ts', kind: 'read', file: 'auth.ts' }, 4)
    expect(s.agents[0]?.read).toEqual(['api.ts', 'auth.ts'])
    expect(s.agents[0]?.changed).toBeUndefined()
  })

  test('toolRan behält höchstens FILES_KEPT geänderte Dateien', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    for (let i = 0; i <= FILES_KEPT; i++) s = toolRan(s, { agentId: 'a1', label: `Edit f${i}.ts`, kind: 'change', file: `f${i}.ts` }, 2 + i)
    expect(s.agents[0]?.changed?.length).toBe(FILES_KEPT)
    expect(s.agents[0]?.changed?.[0]).toBe('f1.ts')
  })

  test('fileNoted schätzt die Tokens einer gelesenen Datei aus dem Ergebnistext und zählt jedes Lesen dazu', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = fileNoted(s, 'a1', 'read', 'package-lock.json', 'x'.repeat(4000))
    s = fileNoted(s, 'a1', 'read', 'api.ts', 'x'.repeat(40))
    s = fileNoted(s, 'a1', 'read', 'package-lock.json', 'x'.repeat(400))
    expect(s.agents[0]?.readTokens).toEqual({ 'package-lock.json': 1100, 'api.ts': 10 })
  })

  test('fileNoted schätzt nichts für geänderte Dateien und nichts ohne Ergebnistext', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = fileNoted(s, 'a1', 'change', 'api.ts', 'x'.repeat(400))
    s = fileNoted(s, 'a1', 'read', 'b.ts')
    expect(s.agents[0]?.readTokens).toBeUndefined()
    expect(s.agents[0]?.read).toEqual(['b.ts'])
  })

  test('fileNoted vergisst die Schätzung einer Datei, die aus der Liste fällt', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    for (let i = 0; i <= FILES_KEPT; i++) s = fileNoted(s, 'a1', 'read', `f${i}.ts`, 'abcd')
    expect(Object.keys(s.agents[0]?.readTokens ?? {}).length).toBe(FILES_KEPT)
    expect(s.agents[0]?.readTokens?.['f0.ts']).toBeUndefined()
  })

  test('toolRan speichert keinen Pfad', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = toolRan(s, { agentId: 'a1', label: 'Edit api.ts', kind: 'change', file: '/home/x/src/api.ts' }, 2)
    s = toolRan(s, { agentId: 'a1', label: 'Read b.ts', kind: 'read', file: 'C:\\y\\b.ts' }, 3)
    const names = [...(s.agents[0]?.read ?? []), ...(s.agents[0]?.changed ?? [])]
    expect(names).toEqual(['b.ts', 'api.ts'])
    expect(names.some(n => n.includes('/') || n.includes('\\'))).toBe(false)
  })
})

describe('Kontext je Agent', () => {
  test('contextPercent rechnet ganze Prozent und begrenzt auf 100', () => {
    expect(contextPercent(140_000, 200_000)).toBe(70)
    expect(contextPercent(250_000, 200_000)).toBe(100)
    expect(contextPercent(undefined, 200_000)).toBeUndefined()
    expect(contextPercent(10, undefined)).toBeUndefined()
  })

  test('contextLevel setzt die Schwellen 70 und 85', () => {
    expect(contextLevel(69)).toBe('ok')
    expect(contextLevel(CONTEXT_WARN)).toBe('warn')
    expect(contextLevel(84)).toBe('warn')
    expect(contextLevel(CONTEXT_ALERT)).toBe('alert')
    expect(contextLevel(undefined)).toBe('ok')
  })

  test('windowOf gibt nur bei gleicher Kennung wie die Hauptsitzung ein Fenster', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = measured(s, { tokens: 100_000, window: 1_000_000, percent: 10 })
    s = stepped(s, { model: 'claude-opus-5-5' }, 2)
    s = stepped(s, { agentId: 'a1', model: 'claude-opus-5-5', contextTokens: 75_000 }, 3)
    expect(windowOf(s, s.agents[0]!)).toBe(1_000_000)
    s = stepped(s, { agentId: 'a1', model: 'claude-haiku-5-5', contextTokens: 75_000 }, 4)
    expect(windowOf(s, s.agents[0]!)).toBeUndefined()
  })
})

describe('Tätigkeit in Worten', () => {
  test('activityText macht aus dem Werkzeug eine Tätigkeit', () => {
    expect(activityText('Read auth.ts', 'de')).toBe('liest auth.ts')
    expect(activityText('Edit api.ts', 'en')).toBe('edits api.ts')
    expect(activityText('Bash npm', 'de')).toBe('führt npm aus')
    expect(activityText('Bash Wait 4 seconds', 'de')).toBe('Wait 4 seconds')
    expect(activityText('Grep', 'de')).toBe('sucht im Code')
    expect(activityText('WebFetch docs.x.com', 'de')).toBe('liest im Netz docs.x.com')
    expect(activityText('Agent', 'en')).toBe('starts an agent')
    expect(activityText('TodoWrite', 'de')).toBe(toolText('TodoWrite', 'de'))
    expect(activityText(undefined, 'de')).toBeUndefined()
  })
})

describe('Auswahl', () => {
  test('ein laufender Agent ist wählbar', () => {
    const sel = selectionOf(selectedSet(spawned(createTree(0), spawn('a1'), 1), 'a1'))
    expect(sel?.kind).toBe('agent')
    expect(sel?.kind === 'agent' ? sel.node.id : undefined).toBe('a1')
  })

  test('Hauptsitzung und Verteiler sind wählbar', () => {
    expect(selectionOf(selectedSet(createTree(0), MAIN))).toEqual({ kind: 'main' })
    expect(selectionOf(selectedSet(createTree(0), NEW_AGENTS))).toEqual({ kind: 'new' })
  })

  test('ein Workflow ist wählbar', () => {
    const s = spawned(createTree(0), spawn('a1', { workflowRunId: 'r1' }), 1)
    expect(selectionOf(selectedSet(s, 'wf:r1'))).toEqual({ kind: 'workflow', runId: 'r1' })
  })

  test('ohne Auswahl, nach Abwahl und bei unbekanntem Ziel gibt es keine', () => {
    expect(selectionOf(createTree(0))).toBeUndefined()
    expect(selectionOf(selectedSet(selectedSet(createTree(0), MAIN), undefined))).toBeUndefined()
    expect(selectionOf(selectedSet(createTree(0), 'gibt-es-nicht'))).toBeUndefined()
  })

  test('ein gekürzter Agent fällt aus der Auswahl', () => {
    let s = spawned(spawned(createTree(0), spawn('a1'), 1), spawn('a2'), 2)
    s = completed(completed(s, done('a1'), 3), done('a2'), 4)
    s = trimmed(selectedSet(s, 'a1'), 1)
    expect(s.selected).toBeUndefined()
    expect(selectionOf(s)).toBeUndefined()
  })

  test('nach /clear bleibt nur eine Auswahl auf laufende Agenten', () => {
    let s = spawned(spawned(createTree(0), spawn('a1'), 1), spawn('a2'), 2)
    s = completed(s, done('a1'), 3)
    expect(freshTree(selectedSet(s, 'a1'), 4).selected).toBeUndefined()
    expect(freshTree(selectedSet(s, 'a2'), 4).selected).toBe('a2')
    expect(freshTree(selectedSet(s, MAIN), 4).selected).toBe(MAIN)
  })
})

describe('Rückmeldung', () => {
  const running = () => stepped(spawned(createTree(0), spawn('a1'), 1), { agentId: 'a1', model: 'claude-haiku-5-5', effort: 'medium' }, 2)

  test('Modell gewählt: wartet, nach dem nächsten Schritt bestätigt, danach still', () => {
    let s = chosen(running(), 'a1', 'opus', 3)
    expect(feedbackFor(s, 'a1', 4)).toEqual({ kind: 'model', phase: 'pending', value: 'opus' })
    s = stepped(s, { agentId: 'a1', model: 'claude-opus-5-5', effort: 'medium' }, 10)
    expect(feedbackFor(s, 'a1', 11)).toEqual({ kind: 'model', phase: 'done', value: 'opus' })
    expect(feedbackFor(s, 'a1', 10 + FEEDBACK_MS)).toBeUndefined()
  })

  test('Denkstufe gewählt: wartet, nach dem nächsten Schritt bestätigt', () => {
    let s = effortChosen(running(), 'a1', 'high', 3)
    expect(feedbackFor(s, 'a1', 4)).toEqual({ kind: 'effort', phase: 'pending', value: 'high' })
    s = stepped(s, { agentId: 'a1', model: 'claude-haiku-5-5', effort: 'high' }, 10)
    expect(feedbackFor(s, 'a1', 11)).toEqual({ kind: 'effort', phase: 'done', value: 'high' })
  })

  test('Nachricht: angekommen, gelesen, nicht angekommen', () => {
    let s = correctionSent(running(), { agentId: 'a1', text: 'Halt', via: 'append' }, 3)
    expect(feedbackFor(s, 'a1', 4)).toEqual({ kind: 'write', phase: 'pending' })
    s = correctionRead(s, 'a1', 6)
    expect(feedbackFor(s, 'a1', 7)).toEqual({ kind: 'write', phase: 'done' })
    expect(feedbackFor(s, 'a1', 6 + FEEDBACK_MS)).toBeUndefined()
    const failed = correctionFailed(running(), { agentId: 'a1', text: 'Halt' }, 3)
    expect(feedbackFor(failed, 'a1', 4)).toEqual({ kind: 'write', phase: 'failed' })
  })

  test('Stopp geht vor Modell', () => {
    const s = stopRequested(chosen(running(), 'a1', 'opus', 3), 'a1', 4)
    expect(feedbackFor(s, 'a1', 5)).toEqual({ kind: 'stop', phase: 'pending' })
  })

  test('gestoppt: bestätigt, danach still', () => {
    let s = stopRequested(running(), 'a1', 3)
    s = completed(s, { agentId: 'a1', answer: '', reason: 'aborted', isAborted: true, durationMs: 5 }, 8)
    expect(feedbackFor(s, 'a1', 9)).toEqual({ kind: 'stop', phase: 'done' })
    expect(feedbackFor(s, 'a1', 8 + FEEDBACK_MS)).toBeUndefined()
  })

  test('Denkstufe der Hauptsitzung gewählt: wartet auf die nächste Nachricht', () => {
    let s = stepped(createTree(0), { model: 'claude-opus-5-5', effort: 'high' }, 1)
    expect(mainFeedback(s, 2)).toBeUndefined()
    s = effortChosen(s, MAIN, 'max', 2)
    expect(mainFeedback(s, 3)).toEqual({ kind: 'effort', phase: 'pending', value: 'max' })
  })
})

describe('Hinweis der Aktionszeile', () => {
  test('passt in eine schmale Leiste', () => {
    expect([...WORDS.de.actionHint].length).toBeLessThanOrEqual(56)
    expect([...WORDS.en.actionHint].length).toBeLessThanOrEqual(56)
  })
})

describe('Rückmeldung nur nach einer Wahl', () => {
  const running = () => stepped(spawned(createTree(0), spawn('a1'), 1), { agentId: 'a1', model: 'claude-haiku-5-5', effort: 'medium' }, 2)
  const late = 2 + FEEDBACK_MS

  test('Standard gewählt: Rückmeldung mit Standard, danach still', () => {
    const s = chosen(chosen(running(), 'a1', 'opus', late), 'a1', undefined, late + 1)
    expect(feedbackFor(s, 'a1', late + 2)).toEqual({ kind: 'model', phase: 'pending', value: undefined })
    expect(feedbackFor(s, 'a1', late + 1 + FEEDBACK_MS)).toBeUndefined()
  })

  test('dasselbe Modell gewählt: sofort bestätigt', () => {
    const s = chosen(running(), 'a1', 'haiku', late)
    expect(feedbackFor(s, 'a1', late + 1)).toEqual({ kind: 'model', phase: 'done', value: 'haiku' })
  })

  test('Denkstufe Standard oder dieselbe Stufe: Rückmeldung', () => {
    expect(feedbackFor(effortChosen(running(), 'a1', undefined, late), 'a1', late + 1)).toEqual({ kind: 'effort', phase: 'pending', value: undefined })
    expect(feedbackFor(effortChosen(running(), 'a1', 'medium', late), 'a1', late + 1)).toEqual({ kind: 'effort', phase: 'done', value: 'medium' })
  })

  test('ohne Wahl an diesem Agenten keine Rückmeldung, auch nicht mit der Stufe für neue Agenten', () => {
    let s = spawned(createTree(0), spawn('a1', { effort: 'low' }), 1)
    s = stepped(s, { agentId: 'a1', model: 'claude-haiku-5-5', effort: 'low' }, 2)
    expect(feedbackFor(s, 'a1', 3)).toBeUndefined()
  })

  test('Hauptsitzung: gespeicherte Stufe ohne Wahl in dieser Sitzung meldet nichts', () => {
    expect(mainFeedback(restoredChoices(createTree(0), undefined, undefined, 'high'), 1)).toBeUndefined()
  })

  test('Hauptsitzung: Standard gewählt meldet sich', () => {
    let s = stepped(createTree(0), { model: 'claude-opus-5-5', effort: 'high' }, 1)
    s = effortChosen(s, MAIN, undefined, 2)
    expect(mainFeedback(s, 3)).toEqual({ kind: 'effort', phase: 'pending', value: undefined })
  })
})

describe('Warnzeichen bei gleicher Datei', () => {
  test('stoppt das Gegenüber, verschwindet das Warnzeichen', () => {
    let s = spawned(spawned(createTree(0), spawn('a1'), 1), spawn('a2'), 1)
    s = stepped(stepped(s, { agentId: 'a1', model: 'claude-haiku-5-5' }, 2), { agentId: 'a2', model: 'claude-haiku-5-5' }, 2)
    s = clashed(clashed(s, 'a1', { file: 'api.ts', with: 'a2' }), 'a2', { file: 'api.ts', with: 'a1' })
    const ui = { Box: 'Box', Text: 'Text', Button: 'Button' } as never
    const draw = (t: typeof s) => JSON.stringify(drawTree(ui, t, 90, 60, { frame: 0, animate: false, now: 5000 }))
    expect(draw(s)).toContain('⚠')
    s = completed(s, { agentId: 'a2', answer: '', reason: 'aborted', isAborted: true, durationMs: 5 }, 8)
    expect(draw(s).includes('⚠')).toBe(false)
  })
})

describe('Statuszeile im Kasten', () => {
  test('mit Warnzeichen oder langem Wort bleibt die Prozentzahl sichtbar', () => {
    expect(statusWithMark('◐ läuft', '⚠', ' ░░░ 16 %', AGENT_WIDTH - 2, ' 16 %')).toBe('◐ läuft ⚠ 16 %')
    expect(statusWithMark('◐ running', '', ' ███ 100%', AGENT_WIDTH - 2, ' 100%')).toBe('◐ running 100%')
    expect(statusWithMark('◐ läuft', '⚠', ' ░░░ 8 %', AGENT_WIDTH - 2, ' 8 %')).toBe('◐ läuft ⚠ ░░░ 8 %')
  })
})

describe('Zeilenplan bei wenig Höhe', () => {
  const narrow = { wide: false, tight: false, asRows: false, perRow: 3, sideRows: 4, earlier: false, total: 3, actionRows: 5, helpRows: 1, limitRows: 1 }

  test('passt nichts, bleibt die erste Reihe ganz und das Protokoll weicht', () => {
    expect(planRows({ ...narrow, height: 47 })).toEqual({ shown: 3, logRows: 0 })
  })

  test('ein geöffneter Lokal-Kasten bleibt mit dem Cache stehen, auch wenn es eng wird', () => {
    expect(planRows({ ...narrow, height: 40, sideRows: 12 }).side).toBe(false)
    expect(planRows({ ...narrow, height: 40, sideRows: 12, sideHeld: true })).toEqual({ shown: 3, logRows: 0 })
  })

  test('Details stehen anstelle des Protokolls', () => {
    expect(planRows({ ...narrow, height: 60, detailRows: 11 })).toEqual({ shown: 3, logRows: 0 })
  })

  test('mit offenen Details zählen Limits und Hilfezeile nicht', () => {
    expect(planRows({ ...narrow, height: 49, detailRows: 7 })).toEqual({ shown: 3, logRows: 0 })
  })

  test('reicht es dann noch nicht, weicht der Seitenkasten', () => {
    expect(planRows({ ...narrow, height: 50, detailRows: 11 })).toEqual({ shown: 3, logRows: 0, side: false })
  })
})

describe('Aktionszeile schließen', () => {
  test('deselected hebt Auswahl, Wahl und Details auf', () => {
    let s = spawned(createTree(0), spawn('a1'), 1)
    s = pickerOpened(selectedSet(detailOpened(s, 'a1'), 'a1'), 'a1')
    const t = deselected(s)
    expect([t.selected, t.detail, t.choices?.picker]).toEqual([undefined, undefined, undefined])
  })

  test('pressKey kennt das Schließen der Aktionszeile', () => {
    const calls: string[] = []
    const noop = () => {}
    const actions = { select: noop, pick: noop, choose: noop, effort: noop, close: noop, detail: noop, stop: noop, part: noop, fast: noop, starOff: noop, nudge: () => undefined, cap: () => undefined, noteTake: noop, noteDrop: noop, local: noop, localPick: noop, compact: noop, look: noop, restyle: noop, restyleDefault: noop, write: noop, tab: noop, logFilter: noop, logOpen: noop, report: noop, deselect: () => void calls.push('deselect') }
    expect(pressKey(actions, 'actions:close')).toBe(true)
    expect(calls).toEqual(['deselect'])
  })
})

describe('Dateinamen, Auswahlwechsel und offene Wahl', () => {
  const running = () => stepped(spawned(createTree(0), spawn('a1'), 1), { agentId: 'a1', model: 'claude-haiku-5-5', effort: 'medium' }, 2)

  test('Dateinamen tragen keine Steuerzeichen', () => {
    const name = fileNameOf({ file_path: '/p/a\u001b[31mb\u0007c.ts' }) ?? ''
    expect(/[\u0000-\u001f\u007f-\u009f]/.test(name)).toBe(false)
    expect(name.endsWith('c.ts')).toBe(true)
    const s = toolRan(running(), { agentId: 'a1', label: 'Edit x', kind: 'change', file: '/p/x\u0000y.ts' }, 3)
    expect(/[\u0000-\u001f]/.test(s.agents[0]?.changed?.[0] ?? '')).toBe(false)
  })

  test('Auswahlwechsel schließt Details und Wahl des alten Agenten, zweiter Klick schließt alles', () => {
    let s = spawned(running(), spawn('a2'), 3)
    s = detailOpened(selectionToggled(s, 'a1'), 'a1')
    s = selectionToggled(s, 'a2')
    expect([s.selected, s.detail, s.choices?.picker]).toEqual(['a2', undefined, undefined])
    s = pickerOpened(s, 'a2')
    s = selectionToggled(s, 'a2')
    expect([s.selected, s.detail, s.choices?.picker]).toEqual([undefined, undefined, undefined])
  })

  test('beendeter Agent: keine Rückmeldung zur Modellwahl mehr', () => {
    let s = chosen(running(), 'a1', 'opus', 3)
    s = completed(s, { agentId: 'a1', answer: 'fertig', reason: 'answer', isAborted: false, durationMs: 5 }, 5)
    expect(feedbackFor(s, 'a1', 6)).toBeUndefined()
  })

  test('Denkstufe für ein Modell ohne Denkstufe hängt nicht', () => {
    let s = stepped(spawned(createTree(0), spawn('a1'), 1), { agentId: 'a1', model: 'claude-haiku-5-5', effortless: true }, 2)
    s = effortChosen(s, 'a1', 'high', 3)
    expect(feedbackFor(s, 'a1', 4)?.phase).toBe('pending')
    expect(feedbackFor(s, 'a1', 4 + FEEDBACK_MS)).toBeUndefined()
    let m = stepped(createTree(0), { model: 'claude-haiku-5-5', effortless: true }, 1)
    m = effortChosen(m, MAIN, 'high', 2)
    expect(mainFeedback(m, 3)?.phase).toBe('pending')
    expect(mainFeedback(m, 3 + FEEDBACK_MS)).toBeUndefined()
  })

  test('die Hinweiszeile der Wahl zählt ihre Umbrüche', () => {
    expect(pickerLines('x', 60, 'de', true) - pickerLines('x', 60, 'de', false)).toBe(2)
    expect(pickerLines('x', 200, 'de', true) - pickerLines('x', 200, 'de', false)).toBe(1)
  })
})

describe('Modell der Hauptsitzung', () => {
  const row = (value: string, extra: Record<string, unknown> = {}) => ({ kind: 'choice', value, options: ['default', 'sonnet', 'opus', 'haiku', 'fable', 'best', 'fable[1m]'], isLocked: false, ...extra })

  test('die Menüzeile ergibt die angebotenen Familien in fester Reihenfolge und den gehaltenen Stand', () => {
    const offer = ['haiku', 'sonnet', 'opus', 'fable', 'fable[1m]']
    expect(mainModelsFrom(row('Default (recommended)'))).toEqual({ offer, held: 'default' })
    expect(mainModelsFrom(row('sonnet'))).toEqual({ offer, held: 'sonnet' })
    expect(mainModelsFrom(row('fable[1m]'))).toEqual({ offer, held: 'fable[1m]' })
    expect(mainModelsFrom(row('best'))).toEqual({ offer, held: undefined })
  })

  test('die Fassung mit großem Kontextfenster heißt 1M', () => {
    expect(familyLabel('opus[1m]')).toBe('Opus 1M')
    expect(familyLabel('opus')).toBe('Opus')
  })

  test('gesperrt, ohne Wahlliste oder ohne bekannte Familie gibt es kein Angebot', () => {
    expect(mainModelsFrom(undefined)).toBeUndefined()
    expect(mainModelsFrom(row('sonnet', { isLocked: true }))).toBeUndefined()
    expect(mainModelsFrom(row('sonnet', { kind: 'text' }))).toBeUndefined()
    expect(mainModelsFrom(row('sonnet', { options: undefined }))).toBeUndefined()
    expect(mainModelsFrom(row('x', { options: ['default', 'best'] }))).toBeUndefined()
  })

  test('Angebot und Stand überstehen einen Neuaufbau des Baums', () => {
    const s = withMainModel(withMainModels(createTree(0), { offer: ['sonnet', 'opus'], held: 'opus' }), 'claude-opus-5-5')
    const fresh = freshTree(s, 5)
    expect([fresh.main.modelOffer, fresh.main.modelHeld, fresh.main.model]).toEqual([['sonnet', 'opus'], 'opus', 'claude-opus-5-5'])
    expect(freshTree(withMainModel(createTree(0), 'claude-opus-5-5'), 5).main.model).toBeUndefined()
    const gone = withMainModels(s, undefined)
    expect([gone.main.modelOffer, gone.main.modelHeld]).toEqual([undefined, undefined])
  })

  test('die Modellzeile zählt in der Höhe der Auswahl mit', () => {
    const offer = ['haiku', 'sonnet', 'opus', 'fable']
    expect(mainPickerLines(200, 'de', offer) - mainPickerLines(200, 'de')).toBe(2)
    expect(mainPickerLines(40, 'de', offer)).toBeGreaterThan(mainPickerLines(40, 'de') + 2)
    expect(mainPickerLines(200, 'de', [])).toBe(mainPickerLines(200, 'de'))
  })
})

describe('Prompt-Cache', () => {
  test('nur bekannte Laufzeiten zählen, Kaputtes fällt weg', () => {
    expect(cacheFrom(undefined)).toBeUndefined()
    expect(cacheFrom({ ttl: '2h', expiresAt: 5 })).toBeUndefined()
    expect(cacheFrom({ ttl: '1h', expiresAt: 'x', recacheTokens: 0, lastMissCauses: [1, 'tools_changed'] })).toEqual({ ttl: '1h', causes: ['tools_changed'] })
  })

  test('warm, bald abgelaufen, abgelaufen und unbekannt', () => {
    const hour = { ttl: '1h' as const, expiresAt: 3_600_000 }
    expect(cacheState(hour, 0)).toEqual({ kind: 'warm', leftMs: 3_600_000, percent: 100 })
    expect(cacheState(hour, 2_880_000).kind).toBe('soon')
    expect(cacheState(hour, 2_879_000).kind).toBe('warm')
    expect(cacheState(hour, 3_600_000)).toEqual({ kind: 'cold', leftMs: 0, percent: 0 })
    expect(cacheState({ ttl: '5m', expiresAt: 150_000 }, 0).percent).toBe(50)
    expect(cacheState({ ttl: '1h' }, 0).kind).toBe('none')
  })

  test('die erste bekannte Ursache wird genannt', () => {
    expect(cacheCause({ ttl: '1h', causes: ['etwas_neues', 'model_changed'] })).toBe('model')
    expect(cacheCause({ ttl: '1h', causes: ['etwas_neues'] })).toBeUndefined()
  })

  test('ohne neue Angabe verschwindet der alte Stand', () => {
    const s = withCache(createTree(0), { ttl: '1h', expiresAt: 9 })
    expect(s.main.cache?.expiresAt).toBe(9)
    expect('cache' in withCache(s, undefined).main).toBe(false)
  })
})

describe('Kontextfenster je Agent', () => {
  const running = () => stepped(spawned(createTree(0), spawn('a1'), 1), { agentId: 'a1', model: 'claude-haiku-5-5', contextTokens: 50_000 }, 2)

  test('das gemeldete Fenster ergibt den Prozentwert', () => {
    const s = running()
    expect(lacksWindow(s, 'a1')).toBe(true)
    const known = windowsNoted(s, [{ id: 'a1', contextWindowSize: 200_000 }, { id: 'fremd', contextWindowSize: 1 }])
    const node = known.agents[0]!
    expect(contextPercent(node.contextTokens, windowOf(known, node))).toBe(25)
    expect(lacksWindow(known, 'a1')).toBe(false)
  })

  test('ein Fenster einer anderen Modellfamilie gilt nicht, ein Modellwechsel verwirft es', () => {
    const s = running()
    expect(windowsNoted(s, [{ id: 'a1', model: 'claude-opus-5-5', contextWindowSize: 1_000_000 }])).toBe(s)
    const known = windowsNoted(s, [{ id: 'a1', model: 'claude-haiku-5-5', contextWindowSize: 200_000 }])
    const moved = stepped(known, { agentId: 'a1', model: 'claude-sonnet-5-5' }, 3)
    expect(windowOf(moved, moved.agents[0]!)).toBeUndefined()
  })
})

describe('Viele Agenten', () => {
  const room = { wide: true, tight: false, asRows: false, perRow: 4, sideRows: 21, earlier: false }

  test('ab zehn Agenten eine Liste, zwei Spalten erst bei Platzmangel', () => {
    expect(planRows({ ...room, height: undefined, total: 9 }).perLine).toBeUndefined()
    expect(planRows({ ...room, height: undefined, total: 10 }).perLine).toBe(1)
    expect(planRows({ ...room, height: 70, total: 24, twoLists: true })).toEqual({ shown: 24, perLine: 1, logRows: 6 })
    expect(planRows({ ...room, height: 50, total: 40, twoLists: true })).toMatchObject({ shown: 40, perLine: 2 })
  })

  test('64 Agenten passen in den Baum, mehr werden gezählt', () => {
    expect(planRows({ ...room, height: undefined, total: 80, twoLists: true }).shown).toBe(64)
  })
})
