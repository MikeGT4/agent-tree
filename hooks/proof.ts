// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { AgentTreeNode } from '../types'

export type ProofWarning = 'missing' | 'red' | 'empty' | 'cut'
export type Proof = { kind: 'ok'; files: number; tests?: 'ok'; isShell?: boolean } | { kind: 'warn'; why: ProofWarning; files: number }

const WRAPPERS = /^(?:(?:[A-Z_][A-Z0-9_]*=\S*|env|time|nice|command|npx|bunx|timeout(?:\s+-\S+)*\s+\S+|(?:uv|poetry|pdm|pipenv|hatch)\s+run|(?:pnpm|yarn|bundle)\s+exec|pnpm\s+dlx|npx\s+--yes|npx\s+-y)\s+)+/
const RUNNERS = [
  /^(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:test|t)(?:[:\s-]|$)/,
  /^(?:vitest|jest|mocha|ava|tap|pytest|tox|nox|rspec|ctest|phpunit|pest|nextest)(?:\s|$)/,
  /^(?:playwright\s+test|cypress\s+run)(?:\s|$)/,
  /^python[\d.]*\s+-m\s+(?:pytest|unittest)(?:\s|$)/,
  /^(?:go|dotnet|swift|flutter|dart|deno|mix|rails|rake)\s+test(?:[:\s]|$)/,
  /^cargo\s+(?:test|nextest)(?:\s|$)/,
  /^(?:mvn|mvnw|gradle|gradlew)\s+(?:\S+\s+)*(?:test|check|verify)(?:\s|$)/,
  /^make\s+(?:\S+\s+)*(?:test|check)(?:\s|$)/,
  /^xcodebuild\s+(?:.*\s)?test(?:\s|$)/,
  /^claude\s+plugin\s+test(?:\s|$)/,
  /^node\s+(?:--\S+\s+)*--test(?:\s|=|$)/,
  /^(?:(?:bash|sh|zsh)\s+)?(?:\S*\/)?(?:run[-_]?)?tests?\.(?:sh|bash|py)(?:\s|$)/,
]

function partsOf(command: string): string[] {
  const bare = command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""')
  return bare.split(/&&|\|\||[;|\n]/).map(part => part.trim().replace(/^\(+\s*/, '').replace(WRAPPERS, '').replace(/^(?:\S*\/)(?=[\w-]+(?:\s|$))/, ''))
}

export function isTestRun(command: string): boolean {
  return partsOf(command).some(isRunner)
}

const READERS = /^(?:ls|cat|head|tail|grep|rg|wc|pwd|cd|echo|printf|which|stat|tree|file|du|df|diff|sort|uniq|cut|jq|date|true|test|sleep|exit|\[|\w+=\$\?|sed\s+-n|git\s+(?:status|diff|log|show|branch|rev-parse|ls-files|blame|remote\s+-v))(?:\s|$)/
const HARMLESS_REDIRECT = /\d?>&\d|&?\d?>\s*\/dev\/null/g

const isReader = (part: string): boolean => part === '' || READERS.test(part) || (/^find\s/.test(part) && !/\s-(?:delete|exec|ok|fprint)/.test(part))
const isRunner = (part: string): boolean => RUNNERS.some(runner => runner.test(part))

function writesNothing(command: string, isHarmless: (part: string) => boolean): boolean {
  const plain = command.replace(HARMLESS_REDIRECT, '')
  const bare = plain.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""')
  return !/>|\$\(|`/.test(bare) && partsOf(plain).every(isHarmless)
}

export function isReading(command: string): boolean {
  return writesNothing(command, isReader)
}

export function leavesFiles(command: string): boolean {
  return writesNothing(command, part => isReader(part) || isRunner(part))
}

export function isPolling(command: string): boolean {
  return isReading(command) || /\b(?:sleep|until|while)\s/.test(command)
}

const ECHOED = /(?:echo|printf)\s+(?:-\w+\s+)?["']?([^"'$|;&\n]*)\$\{?(\?|\w+(?:\[\d\])?)\}?/g

export function shownExit(command: string, output: string): number | undefined {
  const holders = new Set(['?', 'PIPESTATUS[0]', ...[...command.matchAll(/\b(\w+)=\$\?/g)].map(found => found[1] ?? '')])
  const label = [...command.matchAll(ECHOED)].filter(found => holders.has(found[2] ?? '')).at(-1)?.[1]
  if (label === undefined) return undefined
  const lead = label.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const last = [...output.matchAll(new RegExp(`^.*?${lead}\\s*(\\d{1,3})\\s*$`, 'gm'))].at(-1)?.[1]
  return last === undefined ? undefined : Number(last)
}

export function hasFailed(command: string, run: { isError: boolean; output: string }): boolean {
  if (isPolling(command)) return false
  return run.isError || (shownExit(command, run.output) ?? 0) > 0
}

const PASSED_LINE = /^\s*(?:[✓✔√]|PASS\b|\(pass\)|ok\s+\d+\s+-).*$/gm
const FAILURES = [
  /\b[1-9]\d*\s+(?:failed|failing|failures?|fail)\b(?=\s*(?:$|[,|().;:/]|in\b|\d))/im,
  /\b(?:failures?|errors)\s*[:=]\s*[1-9]/i,
  /^\s*(?:FAILED\b|FAIL\b|--- FAIL|not ok\b|BUILD FAIL)/m,
  /^\s*[#ℹ]\s*fail\s+[1-9]/m,
  /\bBUILD FAILURE\b/,
]
const PASSES = [
  /\b[1-9]\d*\s+(?:passed|passing|pass)\b/i,
  /^\s*[#ℹ]\s*pass\s+[1-9]/m,
  /^OK(?:\s*\(.*\))?\s*$/m,
  /^ok\s+(?:\d+\b|\S+\s+(?:[\d.]+s|\(cached\)))/m,
  /\bTests run: [1-9]\d*, Failures: 0, Errors: 0/,
  /\bBUILD SUCCESS/,
]

function readOutcome(output: string): 'ok' | 'failed' | undefined {
  const rest = output.replace(PASSED_LINE, '')
  if (FAILURES.some(sign => sign.test(rest))) return 'failed'
  return PASSES.some(sign => sign.test(output)) ? 'ok' : undefined
}

export function testOutcome(command: string, run: { isError: boolean; output: string; background?: boolean }): 'ok' | 'failed' | undefined {
  if (run.background) return undefined
  const parts = partsOf(command)
  const last = parts.findLastIndex(isRunner)
  const isAlone = parts.slice(0, last).every(isReader) && last === parts.length - 1
  if (isAlone) return run.isError ? 'failed' : 'ok'
  const isPiped = /[^|]\|[^|]/.test(command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""'))
  const isPlainExit = !isPiped && parts.slice(last + 1).every(isReader)
  const shown = isPlainExit || command.includes('PIPESTATUS') ? shownExit(command, run.output) : undefined
  if (shown !== undefined) return shown === 0 ? 'ok' : 'failed'
  return readOutcome(run.output)
}

export type ShellChanges = { files: string[]; deleted: string[]; blind: boolean }

const names = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [])

export function shellChanges(answer: unknown): ShellChanges {
  const { isReadOnly, result } = (answer ?? {}) as { isReadOnly?: boolean; result?: unknown }
  if (isReadOnly === true) return { files: [], deleted: [], blind: false }
  const diff = (typeof result === 'object' && result !== null ? (result as { bashEditDiff?: Record<string, unknown> }).bashEditDiff : undefined) ?? undefined
  if (!diff || diff.shared === true || diff.unavailable === true || diff.skipped === true) return { files: [], deleted: [], blind: true }
  const deleted = names(diff.deletedFiles)
  return { files: names(diff.changedFiles).filter(file => !deleted.includes(file)), deleted, blind: false }
}

const REFUSED = /\b(?:do not|don't|without|never)\s+(?:\w+\s+){0,2}(?:chang|modif|edit|writ|touch|fix)|\bno\s+(?:\w+\s+)?(?:edits?|changes|modifications)\b|\b(?:read|report)[- ]only\b|(?<!\p{L})änder\w*\s+nichts\b|\bnichts\s+(?:ändern|verändern|schreiben)\b|\bohne\s+(?:etwas\s+)?zu\s+(?:ändern|schreiben)\b|\bkeine\s+änderungen\b|\bnur\s+(?:lesen|prüfen|berichten)\b/iu
const EXAMINES = /^\W*(?:please\s+|bitte\s+)?(?:review|check|analy[sz]e|audit|inspect|investigate|verify|explain|summari[sz]e|research|find|look|read|list|prüfe?|analysiere?|untersuche?|erkläre?|lies|suche?|recherchiere?|sieh|fasse?)(?!\p{L})/iu
const ORDERS = /\b(?:fix|implement|create|write|add|update|refactor|edit|rename|remove|delete|migrate|replace|convert)\b|(?<!\p{L})(?:behebe?|repariere?|implementiere?|erstelle?|schreibe?|ergänze?|füge|ändere?|passe|entferne?|lösche?|ersetze?|baue?|benenne)(?!\p{L})/iu
const REPORTING = /\b(?:write|create|add)\s+(?:up\s+)?(?:(?:a|an|the|your)\s+)?(?:\w+\s+){0,2}(?:reports?|summary|summaries|reviews?|analysis|overview|findings|answer|list)\b|(?<!\p{L})(?:schreibe?|erstelle?)\s+(?:mir\s+)?(?:(?:eine[nm]?|deine[n]?|die|den)\s+)?(?:\p{L}+\s+){0,2}(?:bericht|zusammenfassung|übersicht|liste|analyse|antwort)(?!\p{L})/giu

export function asksForChange(task: string | undefined): boolean {
  return task !== undefined && !EXAMINES.test(task) && !REFUSED.test(task) && ORDERS.test(task.replace(REPORTING, ' '))
}

const DENIED = /\b(?:nothing|no files?|not|never|couldn't|could not|unable)\b[^.\n]{0,40}\b(?:changed|modified|created|written|edited|change|modify|write)\b|\b(?:nichts|keine\s+dateien?|nicht)\b[^.\n]{0,40}\b(?:geändert|erstellt|geschrieben|angepasst)\b/i
const CLAIMS = /\bI(?:'ve|’ve|\s+have)?\s+(?:(?:also|now|just|successfully)\s+){0,2}(?:created|updated|fixed|implemented|modified|changed|added|wrote|written|refactored|edited|removed|renamed|replaced|patched)\b|\b(?:ich\s+habe|habe\s+ich)(?!\p{L})(?:[^.!?\n]|\.(?=\S)){0,120}(?<!\p{L})(?:erstellt|geändert|angepasst|ergänzt|behoben|implementiert|umgesetzt|geschrieben|hinzugefügt|entfernt|umbenannt|ersetzt|repariert)(?!\p{L})/iu
const FILE = /[\w-]+\.[a-z][a-z0-9]{0,5}\b/i

export function claimsChange(answer: string | undefined): boolean {
  return answer !== undefined && CLAIMS.test(answer) && FILE.test(answer) && !DENIED.test(answer)
}

export function proofOf(n: AgentTreeNode): Proof | undefined {
  if (n.status !== 'done') return undefined
  const files = n.changedCount ?? 0
  if (n.missing?.length) return { kind: 'warn', why: 'missing', files }
  if (n.isCut) return { kind: 'warn', why: 'cut', files }
  if ((files > 0 || n.blind) && n.tested === 'failed') return { kind: 'warn', why: 'red', files }
  const isFresh = n.tested === 'ok' && (n.testedAt ?? 0) >= (n.changedAt ?? 0)
  if (files === 0) {
    if (n.blind) return n.wantsChange && isFresh ? { kind: 'ok', files, tests: 'ok', isShell: true } : undefined
    if (!n.wantsChange) return undefined
    return n.claims ? { kind: 'warn', why: 'empty', files } : { kind: 'ok', files }
  }
  return { kind: 'ok', files, ...(isFresh ? { tests: 'ok' as const } : {}) }
}
