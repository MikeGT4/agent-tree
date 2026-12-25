// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, test } from 'claude-code/testing'

import { LOOP_TRIES, callMark, failureNoted, isLoop, limitFrom, overLimit, reminderDue } from '../hooks/brake.ts'

const call = { tool: 'Bash', command: 'npm test', agentId: 'a', tool_use_id: 'x1' }

describe('Wiederholung desselben Fehlers', () => {
  test('dieselbe Eingabe hat dasselbe Zeichen, egal unter welcher Aufrufnummer', () => {
    expect(callMark(call)).toBe(callMark({ ...call, tool_use_id: 'x2' }))
    expect(callMark(call)).not.toBe(callMark({ ...call, command: 'npm test -- --bail' }))
  })
  test('nach drei gleichen Fehlern gilt der nächste Versuch als Schleife', () => {
    let run = undefined as ReturnType<typeof failureNoted>
    const mark = callMark(call)
    for (let i = 0; i < LOOP_TRIES; i++) {
      expect(isLoop(run, mark)).toBe(false)
      run = failureNoted(run, mark, { failed: true, changed: false })
    }
    expect(isLoop(run, mark)).toBe(true)
    expect(isLoop(run, 'anders')).toBe(false)
  })
  test('eine Änderung dazwischen setzt zurück, Lesen nicht', () => {
    const mark = callMark(call)
    const two = failureNoted(failureNoted(undefined, mark, { failed: true, changed: false }), mark, { failed: true, changed: false })
    expect(failureNoted(two, 'lesen', { failed: false, changed: false })).toEqual(two)
    expect(failureNoted(two, 'edit', { failed: false, changed: true })).toBe(undefined)
    expect(failureNoted(two, mark, { failed: false, changed: false })).toBe(undefined)
  })
  test('ein anderer Fehler beginnt neu zu zählen', () => {
    const one = failureNoted(undefined, 'a', { failed: true, changed: false })
    expect(failureNoted(one, 'b', { failed: true, changed: false })).toEqual({ mark: 'b', count: 1 })
  })
})

describe('Kostengrenze', () => {
  test('nur die angebotenen Werte gelten', () => {
    expect(limitFrom(2)).toBe(2)
    expect(limitFrom('2')).toBe(undefined)
    expect(limitFrom(3)).toBe(undefined)
    expect(limitFrom(0)).toBe(undefined)
  })
  test('greift ab der Grenze, nach „Weiter“ erst eine Grenze später', () => {
    expect(overLimit(1.99, 2, undefined)).toBe(false)
    expect(overLimit(2, 2, undefined)).toBe(true)
    expect(overLimit(2.5, 2, 4.1)).toBe(false)
    expect(overLimit(4.2, 2, 4.1)).toBe(true)
    expect(overLimit(50, undefined, undefined)).toBe(false)
    expect(overLimit(undefined, 2, undefined)).toBe(false)
  })
})

describe('Erinnerung', () => {
  test('einmal nach der eingestellten Zeit', () => {
    expect(reminderDue(0, 299_000, 5, false)).toBe(false)
    expect(reminderDue(0, 300_000, 5, false)).toBe(true)
    expect(reminderDue(0, 900_000, 5, true)).toBe(false)
    expect(reminderDue(undefined, 900_000, 5, false)).toBe(false)
    expect(reminderDue(0, 900_000, 0, false)).toBe(false)
  })
})
