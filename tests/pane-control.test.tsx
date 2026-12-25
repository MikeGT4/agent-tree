// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { de, en, engine, pane, screen, startSession, steer } from './pane-kit.ts'

async function worker($: Engine, prompt = 'Fix the login in auth.ts') {
  await $.agent.spawn({ description: 'Login reparieren', prompt, subagentType: 'general-purpose', background: false, fork: false } as never)
}
const finish = ($: Engine, answer: string) => $.turn.complete({ agentId: 'sub-1', answer, reason: 'answer', durationMs: 1000, isAborted: false, turnId: 't' } as never)
const edit = ($: Engine, file = '/p/auth.ts') => $.tool.call({ tool: 'Edit', file_path: file, agentId: 'sub-1' } as never)
const shell = ($: Engine, command: string) => $.tool.call({ tool: 'Bash', command, agentId: 'sub-1' } as never) as Promise<{ deny?: string }>
const failed = { result: 'Exit code 1', text: 'Exit code 1\n1 failed', isError: true }
const spending = (usd: () => number) => [{ id: 'sub-1', type: 'general-purpose', description: 'Login reparieren', status: 'running', get cost() { return { usd: usd() } } }]

describe('Beleg am Agenten', () => {
  test('Dateien und grüne Tests stehen im Kasten', de, async ($, on) => {
    engine(on)
    await startSession($)
    await worker($)
    await edit($)
    await edit($, '/p/login.ts')
    await shell($, 'npm test')
    await finish($, 'I fixed auth.ts.')
    const ui = await $.ui.mount(pane(80) as never)
    expect((await screen(ui as never)).includes('2 Dateien ✓ Tests')).toBe(true)
  })

  test('fertig gemeldet, nichts geändert: Warnung und Nachhaken', de, async ($, on) => {
    const { sent, tree } = engine(on)
    await startSession($)
    await worker($)
    await finish($, 'I fixed the redirect in auth.ts.')
    const ui = await $.ui.mount(pane(80) as never)
    expect((await screen(ui as never)).includes('⚠ nichts geändert')).toBe(true)
    await ui.press({ key: 'select:sub-1' } as never)
    await steer(ui as never, 'nudge:sub-1')
    expect(sent.length).toBe(1)
    expect(sent[0]?.text.includes('keine Datei geändert')).toBe(true)
    expect(tree().agents[0]?.wantsChange).toBe(true)
  })

  test('Recherche bekommt weder Beleg noch Warnung', en, async ($, on) => {
    engine(on)
    await startSession($)
    await worker($, 'Find out why the login is slow')
    await finish($, 'auth.ts was updated last week, that is the cause.')
    const text = await screen((await $.ui.mount(pane(80) as never)) as never)
    expect(text.includes('nothing changed')).toBe(false)
  })

  test('ein Shell-Befehl zählt mit den Dateien, die er geändert hat', en, async ($, on) => {
    const { tree } = engine(on, [], { answers: e => (e.tool === 'Bash' ? { result: { stdout: '', bashEditDiff: { files: [], moreFiles: 0, changedFiles: ['/p/a.ts', '/p/b.ts'] } }, text: '' } : undefined) })
    await startSession($)
    await worker($)
    await shell($, 'sed -i s/a/b/ a.ts b.ts')
    await finish($, 'I updated a.ts.')
    expect(tree().agents[0]?.changedCount).toBe(2)
  })

  test('roter letzter Testlauf warnt, ein grüner danach nimmt die Warnung zurück', en, async ($, on) => {
    let isRed = true
    engine(on, [], { answers: e => (e.tool === 'Bash' && isRed ? failed : undefined) })
    await startSession($)
    await worker($)
    await edit($)
    await shell($, 'npm test')
    await finish($, 'Fixed auth.ts.')
    const ui = await $.ui.mount(pane(80) as never)
    expect((await screen(ui as never)).includes('⚠ tests failed')).toBe(true)
    isRed = false
    await $.turn.start({ turnId: 't2', text: 'weiter', agentId: 'sub-1' } as never)
    await shell($, 'npm test')
    await finish($, 'Fixed auth.ts.')
    expect((await screen(ui as never)).includes('1 file ✓ tests')).toBe(true)
  })

  test('eine gemeldete Datei, die nicht auf der Platte liegt', en, async ($, on) => {
    engine(on, [], { gone: ['/p/auth.ts'] })
    await startSession($)
    await worker($)
    await edit($)
    await finish($, 'Created auth.ts.')
    expect((await screen((await $.ui.mount(pane(80) as never)) as never)).includes('⚠ file missing')).toBe(true)
  })
})

describe('Bremse', () => {
  test('nach drei gleichen Fehlern fragt der vierte Versuch', de, async ($, on) => {
    const { questionsAsked, notices } = engine(on, [], { answers: e => (e.tool === 'Bash' ? failed : undefined), asked: () => 'Weiter' })
    await startSession($)
    await worker($)
    for (let i = 0; i < 3; i++) await shell($, 'npm test')
    expect(questionsAsked.length).toBe(0)
    await shell($, 'npm test')
    expect(questionsAsked.length).toBe(1)
    expect(questionsAsked[0]?.includes('3-mal')).toBe(true)
    expect(notices.length).toBe(1)
    await shell($, 'npm test')
    expect(questionsAsked.length).toBe(1)
  })

  test('eine Änderung zwischen den Versuchen ist keine Schleife', de, async ($, on) => {
    const { questionsAsked } = engine(on, [], { answers: e => (e.tool === 'Bash' ? failed : undefined), asked: () => 'Weiter' })
    await startSession($)
    await worker($)
    for (let i = 0; i < 6; i++) {
      await shell($, 'npm test')
      await edit($)
    }
    expect(questionsAsked.length).toBe(0)
  })

  test('Stoppen hält den Agenten an, Text geht an ihn', de, async ($, on) => {
    let reply = 'Stoppen'
    const { tree } = engine(on, [], { answers: e => (e.tool === 'Bash' ? failed : undefined), asked: () => reply })
    await startSession($)
    await worker($)
    for (let i = 0; i < 3; i++) await shell($, 'npm test')
    expect((await shell($, 'npm test')).deny).toBeTruthy()
    expect(tree().stopping).toEqual(['sub-1'])
    reply = 'Nimm yarn'
  })

  test('freier Text wird dem Agenten gesagt', de, async ($, on) => {
    engine(on, [], { answers: e => (e.tool === 'Bash' ? failed : undefined), asked: () => 'Nimm yarn' })
    await startSession($)
    await worker($)
    for (let i = 0; i < 3; i++) await shell($, 'npm test')
    expect((await shell($, 'npm test')).deny?.includes('Nimm yarn')).toBe(true)
  })

  test('weggeklickt heißt weiter', de, async ($, on) => {
    const { questionsAsked } = engine(on, [], { answers: e => (e.tool === 'Bash' ? failed : undefined) })
    await startSession($)
    await worker($)
    for (let i = 0; i < 3; i++) await shell($, 'npm test')
    expect((await shell($, 'npm test')).deny).toBe(undefined)
    expect(questionsAsked.length).toBe(1)
  })

  test('Kostengrenze: gespeichert, fragt an der Grenze, dann erst eine Grenze später', de, async ($, on) => {
    let usd = 1
    const { questionsAsked, stored } = engine(on, spending(() => usd), { asked: () => 'Weiter' })
    await startSession($)
    await worker($)
    const ui = await $.ui.mount(pane(100) as never)
    await ui.press({ key: 'pick:new' } as never)
    await ui.press({ key: 'cap:2' } as never)
    expect(stored.costLimit).toBe(2)
    await shell($, 'ls')
    expect(questionsAsked.length).toBe(0)
    usd = 2.1
    await shell($, 'ls -a')
    expect(questionsAsked.length).toBe(1)
    expect(questionsAsked[0]?.includes('2,10 $')).toBe(true)
    usd = 4
    await shell($, 'ls -l')
    expect(questionsAsked.length).toBe(1)
    usd = 4.2
    await shell($, 'ls -la')
    expect(questionsAsked.length).toBe(2)
  })

  test('die Grenze gilt in der nächsten Sitzung weiter', de, async ($, on) => {
    const { questionsAsked } = engine(on, spending(() => 9), { asked: () => 'Weiter' }, { costLimit: 5 })
    await startSession($)
    await worker($)
    await shell($, 'ls')
    expect(questionsAsked.length).toBe(1)
  })

  test('ohne Bedienung wird nie gefragt', de, async ($, on) => {
    const { questionsAsked } = engine(on, spending(() => 9), { asked: () => 'Weiter' }, { costLimit: 5 })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
    await worker($)
    await shell($, 'ls')
    expect(questionsAsked.length).toBe(0)
  })
})

describe('Gegenprüfung 0.9', () => {
  const spawn = ($: Engine, description: string) => $.agent.spawn({ description, prompt: 'Fix auth.ts', subagentType: 'general-purpose', background: false, fork: false } as never)
  const call = ($: Engine, agentId: string, input: Record<string, unknown>) => $.tool.call({ agentId, ...input } as never) as Promise<{ deny?: string }>

  test('der fertige Bericht wird an der Kostengrenze nicht aufgehalten', de, async ($, on) => {
    const { questionsAsked } = engine(on, spending(() => 9), { asked: () => 'Stoppen' }, { costLimit: 5 })
    await startSession($)
    await worker($)
    expect((await call($, 'sub-1', { tool: 'SubagentHandback', message: 'fertig' })).deny).toBe(undefined)
    expect(questionsAsked.length).toBe(0)
  })

  test('eine offene Frage bremst auch die übrigen Agenten, jeden mit eigener Frage', de, async ($, on) => {
    const replies: ((answer: string) => void)[] = []
    const costly = ['sub-1', 'sub-2'].map(id => ({ id, type: 'general-purpose', description: id, status: 'running', cost: { usd: 50 } }))
    const { questionsAsked, tree } = engine(on, costly, { asked: () => new Promise<string>(resolve => replies.push(resolve)) }, { costLimit: 1 })
    await startSession($)
    await spawn($, 'eins')
    await spawn($, 'zwei')
    const ids = tree().agents.map(n => n.id)
    expect(ids.length).toBe(2)
    const first = call($, ids[0] ?? '', { tool: 'Bash', command: 'ls' })
    while (replies.length < 1) await Promise.resolve()
    expect((await call($, ids[0] ?? '', { tool: 'Bash', command: 'ls -a' })).deny?.includes('fragt gerade')).toBe(true)
    const second = call($, ids[1] ?? '', { tool: 'Bash', command: 'ls' })
    while (replies.length < 2) await Promise.resolve()
    for (const reply of replies) reply('Weiter')
    expect((await first).deny).toBe(undefined)
    expect((await second).deny).toBe(undefined)
    expect(questionsAsked.length).toBe(2)
  })

  test('Reparieren über die Shell zwischen den Testläufen ist keine Schleife', de, async ($, on) => {
    const { questionsAsked } = engine(on, [], { answers: e => (e.tool === 'Bash' && String(e.command) === 'npm test' ? failed : undefined), asked: () => 'Weiter' })
    await startSession($)
    await worker($)
    for (let i = 0; i < 5; i++) {
      await shell($, 'npm test')
      await shell($, `sed -i s/a/b${i}/ auth.ts`)
    }
    expect(questionsAsked.length).toBe(0)
  })

  test('Dateien und Zusage überstehen /clear', de, async ($, on) => {
    const { questionsAsked, tree } = engine(on, spending(() => 2.1), { asked: () => 'Weiter' }, { costLimit: 2 })
    await startSession($)
    await worker($)
    for (const file of ['/p/a.ts', '/p/b.ts', '/p/c.ts']) await edit($, file)
    expect(questionsAsked.length).toBe(1)
    await startSession($)
    await worker($)
    await edit($, '/p/d.ts')
    expect(questionsAsked.length).toBe(1)
    expect(tree().agents[0]?.changedCount).toBe(4)
  })

  test('Nachhaken schickt bei doppeltem Klick nur eine Nachricht', de, async ($, on) => {
    const { sent } = engine(on)
    await startSession($)
    await worker($)
    await finish($, 'I fixed the redirect in auth.ts.')
    const ui = await $.ui.mount(pane(80) as never)
    await ui.press({ key: 'select:sub-1' } as never)
    await steer(ui as never, 'nudge:sub-1')
    await ui.press({ key: 'nudge:sub-1' } as never).catch(() => undefined)
    expect(sent.length).toBe(1)
  })

  test('ein unklarer Testlauf nimmt altes Rot zurück', de, async ($, on) => {
    const { tree } = engine(on, [], { answers: e => (e.tool === 'Bash' && String(e.command) === 'npm test' ? failed : undefined) })
    await startSession($)
    await worker($)
    await shell($, 'npm test')
    expect(tree().agents[0]?.tested).toBe('failed')
    await edit($)
    await shell($, 'npm test 2>&1 | tail -5')
    expect(tree().agents[0]?.tested).toBe(undefined)
  })
})

describe('Systemmeldung', () => {
  test('meldet einmal, wenn die Sitzung fünf Minuten auf dich wartet', de, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const { notices } = engine(on)
    await startSession($)
    await clock.advance(1000)
    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' } as never)
    await clock.advance(4 * 60_000)
    expect(notices.length).toBe(0)
    await clock.advance(2 * 60_000)
    expect(notices.length).toBe(1)
    expect(notices[0]?.includes('wartet auf deine Freigabe')).toBe(true)
    await clock.advance(20 * 60_000)
    expect(notices.length).toBe(1)
  })

  test('0 Minuten schaltet alle Meldungen ab', { options: { language: 'de', intro: false, tips: false, remindAfter: 0 } }, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    const { notices } = engine(on)
    await startSession($)
    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' } as never)
    await clock.advance(20 * 60_000)
    expect(notices.length).toBe(0)
  })
})
