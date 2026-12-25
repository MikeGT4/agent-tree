// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { describe, expect, test } from 'claude-code/testing'

import { asksForChange, claimsChange, hasFailed, isReading, isTestRun, leavesFiles, proofOf, shellChanges, shownExit, testOutcome } from '../hooks/proof.ts'
import type { AgentTreeNode } from '../types'

const node = (over: Partial<AgentTreeNode> = {}): AgentTreeNode => ({
  id: 'a', type: 'general-purpose', description: 'Fix login', background: false, fork: false, status: 'done', startedAt: 0, toolCount: 1, ...over,
})

describe('Testläufe erkennen', () => {
  const runs = ['npm test', 'npm run test:unit', 'pnpm test -- --run', 'yarn test', 'bun test', 'npx vitest run', 'cd app && npx jest', 'CI=1 pytest -q', 'python3 -m pytest tests', 'uv run pytest', 'timeout 60 go test ./...', 'cargo nextest run', 'dotnet test', './gradlew test', 'mvn -q test', 'vendor/bin/phpunit', 'bundle exec rspec', 'make check', 'npx playwright test', 'claude plugin test .', 'npm test 2>&1 | tail -20']
  for (const command of runs) test(`${command}`, () => expect(isTestRun(command)).toBe(true))
  const others = ['echo "npm test"', 'grep -rn pytest .', 'git commit -m "npm test green"', 'cat jest.config.js', 'npm install', 'ls tests', 'npm run build', 'which vitest']
  for (const command of others) test(`kein Testlauf: ${command}`, () => expect(isTestRun(command)).toBe(false))
})

describe('Ausgang eines Testlaufs', () => {
  test('Fehlercode heißt rot', () => expect(testOutcome('npm test', { isError: true, output: 'Exit code 1' })).toBe('failed'))
  test('sauberer Lauf heißt grün', () => expect(testOutcome('npm test', { isError: false, output: 'ok' })).toBe('ok'))
  test('hinter einer Pipe zählt die Ausgabe, nicht der Code', () => {
    expect(testOutcome('npm test | tail', { isError: false, output: 'Tests: 2 failed, 40 passed' })).toBe('failed')
    expect(testOutcome('npm test | tail', { isError: false, output: '48 passed (3.1s)' })).toBe('ok')
    expect(testOutcome('npm test | tail', { isError: false, output: 'done' })).toBe(undefined)
    expect(testOutcome('npm test || true', { isError: false, output: '' })).toBe(undefined)
  })
  test('0 failed ist kein Fehler', () => expect(testOutcome('pytest', { isError: false, output: '12 passed, 0 failed' })).toBe('ok'))
  test('der selbst ausgegebene Fehlercode zählt', () => {
    expect(testOutcome('python3 -m unittest 2>&1; echo "EXIT=$?"', { isError: false, output: 'FAILED (failures=2)\nEXIT=1' })).toBe('failed')
    expect(testOutcome('python3 -m unittest 2>&1; echo "EXIT=$?"', { isError: false, output: 'Ran 3 tests\n\nOK\nEXIT=0' })).toBe('ok')
    expect(testOutcome('npm test; ls', { isError: false, output: 'a.ts' })).toBe(undefined)
    expect(hasFailed('python3 migrate.py; echo "exit code: $?"', { isError: false, output: "can't open file\nexit code: 2" })).toBe(true)
    expect(hasFailed('cat notes.txt', { isError: false, output: 'exit code: 2' })).toBe(false)
  })
  test('im Hintergrund ist der Ausgang offen', () => expect(testOutcome('npm test', { isError: false, output: '', background: true })).toBe(undefined))
})

describe('Lesende Befehle', () => {
  for (const command of ['ls -la tests 2>&1; git status --short', 'cat a.py | head -20', 'find . -name "*.py" | sort', 'cd app && git diff', 'grep -rn "a > b" src']) test(command, () => expect(isReading(command)).toBe(true))
  for (const command of ['echo hi > a.txt', 'sed -i s/a/b/ a.ts', 'cat a >> b', 'find . -delete', 'python3 build.py', 'git commit -m x', 'ls $(rm a)']) test(`nicht: ${command}`, () => expect(isReading(command)).toBe(false))
})

describe('Shell-Änderungen', () => {
  test('nennt die Dateien, die der Befehl geändert hat', () =>
    expect(shellChanges({ result: { bashEditDiff: { files: [], moreFiles: 0, changedFiles: ['/p/a.ts', '/p/b.ts'] } } })).toEqual({ files: ['/p/a.ts', '/p/b.ts'], deleted: [], blind: false }))
  test('ein lesender Befehl ändert nichts', () => expect(shellChanges({ isReadOnly: true, result: {} })).toEqual({ files: [], deleted: [], blind: false }))
  test('ohne Angabe bleibt es offen', () => expect(shellChanges({ result: { stdout: '' } }).blind).toBe(true))
  test('eine unvollständige Angabe bleibt offen', () => expect(shellChanges({ result: { bashEditDiff: { files: [], moreFiles: 0, unavailable: true } } }).blind).toBe(true))
  test('eine geteilte Angabe zählt nicht für diesen Agenten', () =>
    expect(shellChanges({ result: { bashEditDiff: { files: [], moreFiles: 0, shared: true, changedFiles: ['/p/a.ts'] } } })).toEqual({ files: [], deleted: [], blind: true }))
})

describe('Auftrag und Behauptung', () => {
  test('Auftrag zum Ändern', () => {
    expect(asksForChange('Fix the login redirect in auth.ts')).toBe(true)
    expect(asksForChange('Schreibe Tests für den Parser')).toBe(true)
    expect(asksForChange('Find out why the build is slow')).toBe(false)
    expect(asksForChange('Review the diff and report problems. Do not change any files.')).toBe(false)
    expect(asksForChange('Prüfe den Code, ändere nichts')).toBe(false)
  })
  test('Behauptung einer Änderung', () => {
    expect(claimsChange('I created `src/parser.test.ts` with 12 tests.')).toBe(true)
    expect(claimsChange('Ich habe auth.ts angepasst.')).toBe(true)
    expect(claimsChange('The bug is in auth.ts, line 12.')).toBe(false)
    expect(claimsChange('I could not change auth.ts, nothing was modified.')).toBe(false)
  })
})

describe('Beleg', () => {
  test('laufende Agenten haben noch keinen', () => expect(proofOf(node({ status: 'running', changedCount: 2 }))).toBe(undefined))
  test('reine Recherche bleibt ohne Beleg', () => expect(proofOf(node({ task: 'Find the bug' }))).toBe(undefined))
  test('Dateien und grüne Tests', () => expect(proofOf(node({ changedCount: 2, changedAt: 5, tested: 'ok', testedAt: 9 }))).toEqual({ kind: 'ok', files: 2, tests: 'ok' }))
  test('Tests vor der letzten Änderung zählen nicht', () => expect(proofOf(node({ changedCount: 2, changedAt: 9, tested: 'ok', testedAt: 5 }))).toEqual({ kind: 'ok', files: 2 }))
  test('letzter Testlauf rot', () => expect(proofOf(node({ changedCount: 2, changedAt: 5, tested: 'failed', testedAt: 9 }))).toEqual({ kind: 'warn', why: 'red', files: 2 }))
  test('rot bleibt eine Warnung, auch wenn danach noch geändert wurde', () => expect(proofOf(node({ changedCount: 2, changedAt: 12, tested: 'failed', testedAt: 9 }))?.kind).toBe('warn'))
  test('fertig gemeldet, nichts geändert', () => expect(proofOf(node({ wantsChange: true, claims: true }))).toEqual({ kind: 'warn', why: 'empty', files: 0 }))
  test('keine Warnung, wenn ein Shell-Befehl etwas geändert haben kann', () => expect(proofOf(node({ wantsChange: true, claims: true, blind: true }))).toBe(undefined))
  test('ohne Behauptung steht nur die Null da', () => expect(proofOf(node({ wantsChange: true }))).toEqual({ kind: 'ok', files: 0 }))
  test('nach Änderungen über die Shell zählt der Testlauf', () => {
    expect(proofOf(node({ wantsChange: true, blind: true, tested: 'ok', testedAt: 3 }))).toEqual({ kind: 'ok', files: 0, tests: 'ok', isShell: true })
    expect(proofOf(node({ blind: true, tested: 'failed', testedAt: 3 }))).toEqual({ kind: 'warn', why: 'red', files: 0 })
  })
  test('Datei fehlt auf der Platte', () => expect(proofOf(node({ changedCount: 2, missing: ['a.ts'] }))).toEqual({ kind: 'warn', why: 'missing', files: 2 }))
  test('abgeschnittene Antwort', () => expect(proofOf(node({ changedCount: 1, isCut: true }))).toEqual({ kind: 'warn', why: 'cut', files: 1 }))
  test('gestoppte Agenten bekommen keine Warnung', () => expect(proofOf(node({ status: 'stopped', isCut: true }))).toBe(undefined))
})

describe('Fehlalarme aus der Gegenprüfung', () => {
  test('Prüfaufträge verlangen keine Änderung', () => {
    for (const task of ['Review the fix in auth.ts for bugs.', 'Prüfe die Änderung in auth.ts und schreibe einen Bericht.', 'Go through the imports and list what to remove. No edits.', 'Write a summary of auth.ts.', 'Erstelle eine Übersicht der Module.']) expect(asksForChange(task)).toBe(false)
    for (const task of ['Fix the login in auth.ts', 'Write tests/login.test.ts with 4 tests.', 'Behebe den Fehler in auth.ts', 'Schreibe einen Test für auth.ts']) expect(asksForChange(task)).toBe(true)
  })
  test('nur was der Agent von sich selbst sagt, ist eine Behauptung', () => {
    for (const answer of ['The fix in auth.ts is implemented correctly.', 'In auth.ts wurde die Prüfung entfernt.', 'auth.ts was updated last week.']) expect(claimsChange(answer)).toBe(false)
    for (const answer of ['I fixed auth.ts.', 'I have also updated auth.ts.', 'Ich habe die Prüfung in auth.ts angepasst.', 'In auth.ts habe ich die Prüfung ergänzt.']) expect(claimsChange(answer)).toBe(true)
  })
  test('Ändern und Testen in einem Befehl hinterlässt Dateien', () => {
    expect(leavesFiles('sed -i s/a/b/ auth.ts && npm test')).toBe(false)
    expect(leavesFiles('npm test -- tmp.test.ts; rm tmp.test.ts')).toBe(false)
    expect(leavesFiles('Set-Content auth.ts "x"')).toBe(false)
    expect(leavesFiles('cd app && npm test 2>&1 | tail -5; echo "EXIT=$?"')).toBe(true)
  })
  test('ohne Pipe entscheidet der Exit-Code, nicht der Text', () => {
    const run = (command: string, output: string, isError = false) => testOutcome(command, { isError, output })
    expect(run('npm test', '✓ locks the account after 3 failed attempts\n12 passed')).toBe('ok')
    expect(run('npm test', 'Failed to load source map x.map')).toBe('ok')
    expect(run('npm test', '1 failed', true)).toBe('failed')
    expect(run('npm test && npm run lint', '12 passed\nlint: 3 problems', true)).toBe('ok')
    expect(run('npm ci && npm test', 'npm ERR! network', true)).toBe(undefined)
  })
  test('hinter einer Pipe zählt die Zusammenfassung', () => {
    const run = (output: string, command = 'npm test 2>&1 | tail -5') => testOutcome(command, { isError: false, output })
    expect(run('# pass 12\n# fail 0')).toBe('ok')
    expect(run('# pass 11\n# fail 1')).toBe('failed')
    expect(run('✓ locks the account after 3 failed attempts\n12 passed')).toBe('ok')
    expect(run('Tests:       1 failed, 4 passed, 5 total')).toBe('failed')
    expect(run('[INFO] Tests run: 5, Failures: 0, Errors: 0, Skipped: 0\n[INFO] BUILD SUCCESS', 'mvn test | tail -4')).toBe('ok')
    expect(run('[ERROR] Tests run: 5, Failures: 1, Errors: 0', 'mvn test | tail -4')).toBe('failed')
    expect(run('BUILD SUCCESSFUL in 3s', './gradlew test | tail -3')).toBe('ok')
    expect(run('5 tests completed, 1 failed\nBUILD FAILED in 3s', './gradlew test | tail -3')).toBe('failed')
    expect(run('Ran 3 tests in 0.001s\n\nOK', 'python3 -m unittest 2>&1 | tail -3')).toBe('ok')
    expect(run('FAILED (failures=1)', 'python3 -m unittest 2>&1 | tail -3')).toBe('failed')
    expect(run('irgendwas')).toBe(undefined)
    expect(run('# fail 1\nEXIT=0', 'npm test 2>&1 | tail -5; echo "EXIT=$?"')).toBe('failed')
  })
  test('weitere Testläufe werden erkannt', () => {
    for (const command of ['node --test', 'node --experimental-strip-types --test tests/', './run_tests.sh', 'bash scripts/test.sh']) expect(isTestRun(command)).toBe(true)
    expect(isTestRun('node server.js')).toBe(false)
  })
  test('nur der selbst ausgegebene Exit-Code zählt, Warten ist kein Scheitern', () => {
    expect(hasFailed('curl -s -w "status: %{http_code}\\n" localhost; echo $?', { isError: false, output: 'status: 200\n0' })).toBe(false)
    expect(hasFailed('python3 migrate.py; echo "EXIT=$?"', { isError: false, output: 'boom\nEXIT=1' })).toBe(true)
    expect(hasFailed('make build; rc=$?; echo "rc $rc"', { isError: false, output: 'rc 2' })).toBe(true)
    expect(hasFailed('grep -q ready server.log; echo "EXIT=$?"', { isError: false, output: 'EXIT=1' })).toBe(false)
    expect(hasFailed('sleep 5; curl -sf localhost:3000', { isError: true, output: '' })).toBe(false)
  })
})
