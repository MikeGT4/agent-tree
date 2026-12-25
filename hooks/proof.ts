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
]

function partsOf(command: string): string[] {
  const bare = command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""')
  return bare.split(/&&|\|\||[;|\n]/).map(part => part.trim().replace(/^\(+\s*/, '').replace(WRAPPERS, '').replace(/^(?:\S*\/)(?=[\w-]+(?:\s|$))/, ''))
}

export function isTestRun(command: string): boolean {
  return partsOf(command).some(part => RUNNERS.some(runner => runner.test(part)))
}

const READERS = /^(?:ls|cat|head|tail|grep|rg|wc|pwd|cd|echo|printf|which|stat|tree|file|du|df|diff|sort|uniq|cut|jq|date|true|test|\[|sed\s+-n|git\s+(?:status|diff|log|show|branch|rev-parse|ls-files|blame|remote\s+-v))(?:\s|$)/

export function isReading(command: string): boolean {
  const bare = command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""').replace(/\d?>&\d|\d?>\s*\/dev\/null/g, '')
  if (/>|\$\(|`/.test(bare)) return false
  return partsOf(command.replace(/\d?>&\d|\d?>\s*\/dev\/null/g, '')).every(part => part === '' || READERS.test(part) || (/^find\s/.test(part) && !/\s-(?:delete|exec|ok|fprint)/.test(part)))
}

const SHOWN_EXIT = /\b(?:exit|rc|ret|status|returncode)[\s_]*(?:code|status)?["']?\s*[=:]?\s*(\d{1,3})\b/gi

export function shownExit(command: string, output: string): number | undefined {
  if (!command.includes('$?') && !/PIPESTATUS/.test(command)) return undefined
  const last = [...output.matchAll(SHOWN_EXIT)].at(-1)?.[1]
  return last === undefined ? undefined : Number(last)
}

export function hasFailed(command: string, run: { isError: boolean; output: string }): boolean {
  return run.isError || (shownExit(command, run.output) ?? 0) > 0
}

function isMasked(command: string): boolean {
  const parts = partsOf(command)
  const last = parts.findLastIndex(part => RUNNERS.some(runner => runner.test(part)))
  return parts.slice(last + 1).some(part => part !== '')
}
const FAILURES = /\b([1-9]\d*)\s+(?:failed|failing|failures?|fail)\b|\b(?:failures?|errors)\s*[:=]\s*[1-9]|^FAILED\b/im
const PASSES = /\b[1-9]\d*\s+(?:passed|passing|pass)\b|^ok\b/im

export function testOutcome(command: string, run: { isError: boolean; output: string; background?: boolean }): 'ok' | 'failed' | undefined {
  if (run.background) return undefined
  if (hasFailed(command, run) || FAILURES.test(run.output)) return 'failed'
  if (isMasked(command)) return shownExit(command, run.output) === 0 || PASSES.test(run.output) ? 'ok' : undefined
  return 'ok'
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

const REFUSED = /\b(?:do not|don't|without|never)\s+(?:\w+\s+){0,2}(?:chang|modif|edit|writ|touch)|\bread[- ]only\b|(?<!\p{L})änder\w*\s+nichts\b|\bnichts\s+(?:ändern|verändern|schreiben)\b|\bohne\s+(?:etwas\s+)?zu\s+(?:ändern|schreiben)\b|\bnur\s+(?:lesen|prüfen)\b/iu
const ORDERS = /\b(?:fix|implement|create|write|add|update|refactor|edit|rename|remove|delete|migrate|replace|convert)\b|(?<!\p{L})(?:behebe?|repariere?|implementiere?|erstelle?|schreibe?|ergänze?|füge|ändere?|passe|entferne?|lösche?|ersetze?|baue?|benenne)(?!\p{L})/iu

export function asksForChange(task: string | undefined): boolean {
  return task !== undefined && ORDERS.test(task) && !REFUSED.test(task)
}

const DENIED = /\b(?:nothing|no files?|not|never|couldn't|could not|unable)\b[^.\n]{0,40}\b(?:changed|modified|created|written|edited|change|modify|write)\b|\b(?:nichts|keine\s+dateien?|nicht)\b[^.\n]{0,40}\b(?:geändert|erstellt|geschrieben|angepasst)\b/i
const CLAIMS = /\b(?:created|updated|fixed|implemented|modified|added|wrote|written|refactored|edited|removed|renamed|replaced|patched)\b|\b(?:erstellt|geändert|angepasst|ergänzt|behoben|implementiert|umgesetzt|geschrieben|hinzugefügt|entfernt|umbenannt|ersetzt|repariert)\b/i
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
  if (files === 0) {
    if (n.blind) return n.wantsChange && n.tested === 'ok' ? { kind: 'ok', files, tests: 'ok', isShell: true } : undefined
    if (!n.wantsChange) return undefined
    return n.claims ? { kind: 'warn', why: 'empty', files } : { kind: 'ok', files }
  }
  const isFresh = n.tested === 'ok' && (n.testedAt ?? 0) >= (n.changedAt ?? 0)
  return { kind: 'ok', files, ...(isFresh ? { tests: 'ok' as const } : {}) }
}
