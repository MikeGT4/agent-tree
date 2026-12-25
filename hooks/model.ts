// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type {
  AgentTreeCache,
  AgentTreeChoices,
  AgentTreeCorrection,
  AgentTreeCounts,
  AgentTreeDetail,
  AgentTreeGroup,
  AgentTreeLimit,
  AgentTreeLogEntry,
  AgentTreeLogSource,
  AgentTreeNode,
  AgentTreePhase,
  AgentTreeReport,
  AgentTreeState,
  AgentTreeStatus,
  AgentTreeTab,
} from '../types'
import { asksForChange } from './proof.ts'

export const LOG_LIMIT = 150
export const LOG_EXCERPT = 60
export const DESCRIPTION_LIMIT = 80
export const LABEL_LIMIT = 40
export const TOOLS_KEPT = 5
export const FILES_KEPT = 50
export const CONTEXT_WARN = 70
export const CONTEXT_ALERT = 85
export const FEEDBACK_MS = 15000
export const DETAIL_LIMIT = 160

export type StepInput = {
  agentId?: string
  answer?: string
  model: string
  effort?: string | number
  effortless?: boolean
  contextTokens?: number
}

const READ_ONLY_TYPES = /explore|plan|review|audit|research|search|explain|analy|check|guide|leser|reader/i

function unproven(n: AgentTreeNode): AgentTreeNode {
  const { claims: _claims, missing: _missing, isCut: _isCut, braked: _braked, toolSince: _since, openCalls: _open, ...rest } = n
  return rest
}

export function costLimitChosen(s: AgentTreeState, usd: number | undefined): AgentTreeState {
  return { ...s, choices: { ...choicesOf(s), costLimit: usd } }
}

export function changesCounted(s: AgentTreeState, agentId: string, count: number, now: number): AgentTreeState {
  return withAgent(s, agentId, n => ({ ...n, changedCount: count, changedAt: now }))
}

export function testNoted(s: AgentTreeState, agentId: string, outcome: 'ok' | 'failed' | undefined, now: number): AgentTreeState {
  return withAgent(s, agentId, n => ({ ...n, tested: outcome, testedAt: now }))
}

export function blindNoted(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  return withAgent(s, agentId, n => ({ ...n, blind: true, changedAt: now }))
}

export function cutNoted(s: AgentTreeState, agentId: string, isCut: boolean): AgentTreeState {
  return (findAgent(s, agentId)?.isCut === true) === isCut ? s : withAgent(s, agentId, n => ({ ...n, isCut }))
}

export function brakeNoted(s: AgentTreeState, agentId: string, why: 'cost' | 'loop' | undefined, now: number): AgentTreeState {
  return withAgent(s, agentId, n => ({ ...n, braked: why, activeAt: now }))
}

export function proofSettled(s: AgentTreeState, agentId: string, found: { claims: boolean; missing: string[] }): AgentTreeState {
  return withAgent(s, agentId, n => ({ ...n, claims: found.claims, missing: found.missing }))
}

export type SpawnInput = {
  agentId: string
  parentAgentId?: string
  agentType: string
  description: string
  prompt?: string
  model?: string
  effort?: string
  background: boolean
  fork: boolean
  workflowRunId?: string
}

export type CompleteInput = {
  agentId?: string
  answer: string
  reason: string
  isAborted: boolean
  durationMs: number
}

type WorkflowGroup = Extract<AgentTreeGroup, { kind: 'workflow' }>

const ENGINE_STATUS: Record<string, AgentTreeStatus> = {
  completed: 'done',
  failed: 'failed',
  killed: 'stopped',
}

export const MODEL_FAMILIES = ['haiku', 'sonnet', 'opus', 'fable'] as const

export const NEW_AGENTS = 'new'

export const MAIN = 'main'

export function familyFrom(value: unknown): string | undefined {
  return typeof value === 'string' && (MODEL_FAMILIES as readonly string[]).includes(value) ? value : undefined
}

export function familyOf(model: string | undefined): string | undefined {
  return model === undefined ? undefined : MODEL_FAMILIES.find(family => model.includes(family))
}

export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const

export type EffortLevel = (typeof EFFORT_LEVELS)[number]

export function effortFrom(value: unknown): EffortLevel | undefined {
  return typeof value === 'string' && (EFFORT_LEVELS as readonly string[]).includes(value) ? (value as EffortLevel) : undefined
}

export function effortLabel(effort: string): string {
  return effort === 'xhigh' ? 'XHigh' : effort.charAt(0).toUpperCase() + effort.slice(1)
}

export function choicesOf(s: AgentTreeState): AgentTreeChoices {
  return s.choices ?? { agents: {} }
}

export const LONG_CONTEXT = '[1m]'

export function familyLabel(family: string | undefined): string {
  if (!family) return 'Standard'
  const long = family.endsWith(LONG_CONTEXT)
  const name = long ? family.slice(0, -LONG_CONTEXT.length) : family
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}${long ? ' 1M' : ''}`
}

export function pickerOpened(s: AgentTreeState, target: string | undefined): AgentTreeState {
  return {
    ...s,
    detail: target === undefined ? s.detail : undefined,
    lookOpen: target === undefined ? s.lookOpen : undefined,
    choices: { ...choicesOf(s), picker: target },
  }
}

export function lookOpened(s: AgentTreeState): AgentTreeState {
  return { ...s, lookOpen: true, detail: undefined, choices: { ...choicesOf(s), picker: undefined } }
}

export function closed(s: AgentTreeState): AgentTreeState {
  return { ...s, detail: undefined, lookOpen: undefined, choices: { ...choicesOf(s), picker: undefined } }
}

export const TABS: readonly AgentTreeTab[] = ['tree', 'reports', 'files', 'log', 'usage', 'terminals', 'help']

export function tabOf(s: AgentTreeState): AgentTreeTab {
  return s.tab ?? 'tree'
}

export function tabChosen(s: AgentTreeState, tab: string, now = 0): AgentTreeState {
  const known = TABS.find(t => t === tab)
  if (!known) return s
  const seen = known === 'reports' || tabOf(s) === 'reports' ? { reportsSeen: now } : {}
  const pin = known === 'reports' ? { reportOf: tabOf(s) === 'reports' ? reportAgent(s) : latestReportAgent(s) } : {}
  return { ...closed(s), tab: known, ...seen, ...pin }
}

export function reportPinned(s: AgentTreeState, agentId: string, now = 0): AgentTreeState {
  if (!s.agents.some(n => n.id === agentId)) return s
  return { ...tabChosen(s, 'reports', now), reportOf: agentId }
}

export const LOG_SOURCES: readonly AgentTreeLogSource[] = ['session', 'main', 'agent', 'local']

export function logFiltered(s: AgentTreeState, source: string): AgentTreeState {
  if (source === 'all') return { ...s, logFilter: undefined }
  const known = LOG_SOURCES.find(x => x === source)
  return known ? { ...s, logFilter: known } : s
}

export function logSourceFrom(value: unknown): AgentTreeLogSource | undefined {
  return LOG_SOURCES.find(x => x === value)
}

export function logToggled(s: AgentTreeState, turn: number): AgentTreeState {
  return { ...s, logOpen: s.logOpen === turn ? undefined : turn }
}

export function logTarget(s: AgentTreeState, entry: AgentTreeLogEntry): string | undefined {
  const id = entry.source === 'agent' ? entry.data?.agentId : undefined
  return typeof id === 'string' && s.agents.some(n => n.id === id) ? id : undefined
}

export function hasNewReport(s: AgentTreeState): boolean {
  return tabOf(s) !== 'reports' && s.agents.some(n => n.endedAt !== undefined && n.endedAt > (s.reportsSeen ?? 0))
}

export function correctionSent(
  s: AgentTreeState,
  input: { agentId: string; text: string; via: 'append' | 'send'; recount?: boolean },
  now: number,
): AgentTreeState {
  const node = findAgent(s, input.agentId)
  if (!node) return s
  const count = (s.corrections?.[input.agentId]?.count ?? 0) + (input.recount === false ? 0 : 1)
  const correction: AgentTreeCorrection = { at: now, text: excerpt(input.text), via: input.via, state: 'sent', count }
  const next = { ...s, corrections: { ...s.corrections, [input.agentId]: correction } }
  return logged(next, 'agent', 'correction', { type: node.type, text: cut(oneLine(input.text), LOG_EXCERPT) }, now)
}

export function correctionFailed(
  s: AgentTreeState,
  input: { agentId: string; text: string; before?: AgentTreeCorrection; count?: number },
  now: number,
): AgentTreeState {
  const node = findAgent(s, input.agentId)
  if (!node) return s
  const kept: AgentTreeCorrection =
    input.before?.state === 'sent'
      ? input.before
      : { at: now, text: excerpt(input.text), state: 'failed', count: input.count ?? input.before?.count ?? 0 }
  const next = { ...s, corrections: { ...s.corrections, [input.agentId]: kept } }
  return logged(next, 'agent', 'correctionFailed', { type: node.type, text: cut(oneLine(input.text), LOG_EXCERPT) }, now)
}

export function correctionCounted(s: AgentTreeState, agentId: string): AgentTreeState {
  const current = s.corrections?.[agentId]
  if (!current) return s
  return { ...s, corrections: { ...s.corrections, [agentId]: { ...current, count: current.count + 1 } } }
}

export function correctionRead(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  const pending = pendingCorrection(s, agentId)
  if (!pending) return s
  return { ...s, corrections: { ...s.corrections, [agentId]: { ...pending, state: 'read', readAt: now } } }
}

export function correctionHeld(s: AgentTreeState, agentId: string): AgentTreeState {
  const pending = pendingCorrection(s, agentId)
  if (!pending) return s
  return { ...s, corrections: { ...s.corrections, [agentId]: { ...pending, held: true } } }
}

export function pendingCorrection(s: AgentTreeState, agentId: string | undefined): AgentTreeCorrection | undefined {
  const correction = agentId === undefined ? undefined : s.corrections?.[agentId]
  return correction?.state === 'sent' ? correction : undefined
}

export function detailOpened(s: AgentTreeState, agentId: string): AgentTreeState {
  const node = findAgent(s, agentId)
  if (!node || s.detail?.agentId === agentId) return { ...s, detail: undefined }
  const detail: AgentTreeDetail = { agentId, state: node.task ? 'ready' : 'loading' }
  return { ...s, detail, lookOpen: undefined, choices: { ...choicesOf(s), picker: undefined } }
}

export function detailLoaded(
  s: AgentTreeState,
  agentId: string,
  found: { task?: string; answer?: string; denied?: boolean },
): AgentTreeState {
  const next = withAgent(s, agentId, n => ({
    ...n,
    task: n.task || (found.task ? excerpt(found.task) : undefined),
    answer: n.answer || (found.answer ? excerpt(found.answer) : undefined),
  }))
  if (next.detail?.agentId !== agentId) return next
  return { ...next, detail: { agentId, state: found.denied ? 'denied' : 'ready' } }
}

export function stopRequested(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  const node = findAgent(s, agentId)
  if (!node || node.status !== 'running' || isStopping(s, agentId)) return s
  return logged({ ...s, stopping: [...(s.stopping ?? []), agentId] }, 'session', 'stopRequested', { type: node.type }, now)
}

export function isStopping(s: AgentTreeState, agentId: string | undefined): boolean {
  return agentId !== undefined && (s.stopping ?? []).includes(agentId)
}

export function stopSent(s: AgentTreeState, agentId: string): AgentTreeState {
  if (wasStopSent(s, agentId)) return s
  return { ...s, stopSent: [...(s.stopSent ?? []), agentId] }
}

export function wasStopSent(s: AgentTreeState, agentId: string | undefined): boolean {
  return agentId !== undefined && (s.stopSent ?? []).includes(agentId)
}

export const WAKE_STOP_MS = 60_000

export function stopOutran(s: AgentTreeState, agentId: string): AgentTreeState {
  return (s.stopOutrun ?? []).includes(agentId) ? s : { ...s, stopOutrun: [...(s.stopOutrun ?? []), agentId] }
}

export function wasStopOutrun(s: AgentTreeState, agentId: string): boolean {
  return (s.stopOutrun ?? []).includes(agentId)
}

export function stopKeptForWake(s: AgentTreeState, agentId: string, keep: boolean, now: number): AgentTreeState {
  const stopOutrun = (s.stopOutrun ?? []).filter(id => id !== agentId)
  const others = Object.fromEntries(Object.entries(s.stopWake ?? {}).filter(([id, at]) => id !== agentId && now - at <= WAKE_STOP_MS))
  const stopWake = keep ? { ...others, [agentId]: now } : others
  if (!s.stopOutrun && !s.stopWake && !keep) return s
  return { ...s, stopOutrun, stopWake }
}

export function wakeStopKnown(s: AgentTreeState, agentId: string | undefined): boolean {
  return agentId !== undefined && s.stopWake?.[agentId] !== undefined
}

export function stopRevived(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  const at = s.stopWake?.[agentId]
  if (at === undefined) return s
  const stopWake = Object.fromEntries(Object.entries(s.stopWake ?? {}).filter(([id]) => id !== agentId))
  if (now - at > WAKE_STOP_MS) return { ...s, stopWake }
  return { ...s, stopWake, stopping: isStopping(s, agentId) ? s.stopping : [...(s.stopping ?? []), agentId] }
}

export function wakeStopRestored(s: AgentTreeState, agentId: string, at: number | undefined): AgentTreeState {
  return at === undefined ? s : { ...s, stopWake: { ...(s.stopWake ?? {}), [agentId]: at } }
}

export function wakeStopDropped(s: AgentTreeState, agentId: string): AgentTreeState {
  const idle = findAgent(s, agentId)?.status !== 'running'
  const stuck = idle && (isStopping(s, agentId) || wasStopSent(s, agentId))
  if (!wakeStopKnown(s, agentId) && !wasStopOutrun(s, agentId) && !stuck) return s
  return {
    ...(stuck ? withoutStop(s, agentId) : s),
    stopOutrun: (s.stopOutrun ?? []).filter(id => id !== agentId),
    stopWake: Object.fromEntries(Object.entries(s.stopWake ?? {}).filter(([id]) => id !== agentId)),
  }
}

export function stopCancelled(s: AgentTreeState, agentId: string): AgentTreeState {
  return isStopping(s, agentId) || wasStopSent(s, agentId) ? withoutStop(s, agentId) : s
}

function withoutStop(s: AgentTreeState, agentId: string): AgentTreeState {
  return {
    ...s,
    stopping: (s.stopping ?? []).filter(id => id !== agentId),
    stopSent: (s.stopSent ?? []).filter(id => id !== agentId),
  }
}

export function withNewAgents(s: AgentTreeState, family: string | undefined): AgentTreeState {
  const current = choicesOf(s)
  return current.newAgents === family ? s : { ...s, choices: { ...current, newAgents: family } }
}

export function withNewEffort(s: AgentTreeState, effort: string | undefined): AgentTreeState {
  const current = choicesOf(s)
  return current.newEffort === effort ? s : { ...s, choices: { ...current, newEffort: effort } }
}

export function restoredChoices(
  s: AgentTreeState,
  family: string | undefined,
  effort: string | undefined,
  mainEffort?: string,
  logFilter?: AgentTreeLogSource,
  costLimit?: number,
): AgentTreeState {
  return { ...s, logFilter, choices: { ...choicesOf(s), newAgents: family, newEffort: effort, mainEffort, costLimit, restored: true } }
}

export function carriedChoices(from: AgentTreeState, to: AgentTreeState): AgentTreeState {
  const { newAgents, newEffort, mainEffort, costLimit, restored } = choicesOf(from)
  return { ...to, logFilter: from.logFilter, choices: { ...choicesOf(to), newAgents, newEffort, mainEffort, costLimit, restored } }
}

export function effortChosen(s: AgentTreeState, target: string, effort: string | undefined, now: number): AgentTreeState {
  const current = choicesOf(s)
  const efforts = { ...(current.efforts ?? {}) }
  let choices: AgentTreeChoices
  let who = ''
  if (target === MAIN) {
    const picker = current.picker === MAIN ? undefined : current.picker
    const chosenAt = { ...(current.chosenAt ?? {}), [MAIN]: { kind: 'effort' as const, at: now } }
    return logged({ ...s, choices: { ...current, mainEffort: effort, picker, chosenAt } }, 'session', 'effort', { who, main: 1, effort: effort ?? '' }, now)
  }
  if (target === NEW_AGENTS) {
    choices = { ...current, newEffort: effort, efforts }
  } else {
    const node = findAgent(s, target)
    if (!node) return s
    if (effort === undefined) delete efforts[target]
    else efforts[target] = effort
    choices = { ...current, efforts, chosenAt: { ...(current.chosenAt ?? {}), [target]: { kind: 'effort', at: now } } }
    who = node.type
  }
  return logged({ ...s, choices }, 'session', 'effort', { who, effort: effort ?? '' }, now)
}

export function shortId(s: AgentTreeState, agentId: string): string {
  for (let n = 8; n < agentId.length; n++) {
    const head = agentId.slice(0, n)
    if (s.agents.every(a => a.id === agentId || !a.id.startsWith(head))) return head
  }
  return agentId
}

export function agentByPrefix(s: AgentTreeState, prefix: string): AgentTreeNode | undefined {
  const exact = s.agents.find(a => a.id === prefix)
  if (exact) return exact
  const hits = s.agents.filter(a => a.id.startsWith(prefix))
  return hits.length === 1 ? hits[0] : undefined
}

export function mainStepEffort(s: AgentTreeState): EffortLevel | undefined {
  return effortFrom(choicesOf(s).mainEffort)
}

export function stepEffortFor(s: AgentTreeState, agentId: string, fallback?: string): EffortLevel | undefined {
  const current = choicesOf(s)
  if (current.efforts && agentId in current.efforts) return effortFrom(current.efforts[agentId])
  return effortFrom(fallback)
}

function pinned(s: AgentTreeState, agentId: string, effort: string | undefined): AgentTreeState {
  const current = choicesOf(s)
  if (!effort || (current.efforts && agentId in current.efforts)) return s
  return { ...s, choices: { ...current, efforts: { ...(current.efforts ?? {}), [agentId]: effort } } }
}

function without<T>(map: Record<string, T>, drop: (id: string) => boolean): Record<string, T> {
  return Object.fromEntries(Object.entries(map).filter(([id]) => !drop(id)))
}

export function isNewInput(door: string, message: { role?: string; name?: string }): boolean {
  return door === 'attachment' ? message.name === 'queued_command' : message.role === 'user'
}

export function runningIds(s: AgentTreeState): Set<string> {
  return new Set(s.agents.filter(n => n.status === 'running').map(n => n.id))
}

export function chosen(s: AgentTreeState, target: string, family: string | undefined, now: number): AgentTreeState {
  const current = choicesOf(s)
  const picker = current.picker === target ? undefined : current.picker
  const agents = { ...current.agents }
  let choices: AgentTreeChoices
  let who = ''
  if (target === NEW_AGENTS) {
    choices = { ...current, newAgents: family, agents, picker }
  } else {
    const node = findAgent(s, target)
    if (!node) return s
    if (family === undefined) delete agents[target]
    else agents[target] = family
    choices = { ...current, agents, picker, chosenAt: { ...(current.chosenAt ?? {}), [target]: { kind: 'model', at: now } } }
    who = node.type
  }
  return logged({ ...s, choices }, 'session', 'choice', { who, family: family ?? '' }, now)
}

export function stepModelFor(s: AgentTreeState, family: string): string {
  const seen = [s.main.model, ...s.agents.map(n => n.model)]
  return seen.find(model => model !== undefined && new RegExp(`claude-${family}-\\d`).test(model)) ?? family
}

export function createTree(now: number): AgentTreeState {
  return {
    startedAt: now,
    main: { active: false, turn: 0, returned: 0, returnedTokens: 0 },
    agents: [],
    log: [],
  }
}

const AGENT_MESSAGE = /^\s*<(agent-message|task-notification)\b/

function logged(
  s: AgentTreeState,
  source: AgentTreeLogSource,
  kind: string,
  data: Record<string, string | number>,
  at: number,
): AgentTreeState {
  const log = [...s.log]
  let place = log.length
  while (place > 0 && (log[place - 1]?.at ?? 0) > at) place -= 1
  log.splice(place, 0, { at, source, kind, data })
  return { ...s, log: log.slice(-LOG_LIMIT) }
}

export function localLogged(s: AgentTreeState, data: Record<string, string | number>, at: number): AgentTreeState {
  return logged(s, 'local', 'local', data, at)
}

function findAgent(s: AgentTreeState, id: string | undefined): AgentTreeNode | undefined {
  return id === undefined ? undefined : s.agents.find(n => n.id === id)
}

function withAgent(s: AgentTreeState, id: string, change: (n: AgentTreeNode) => AgentTreeNode): AgentTreeState {
  return { ...s, agents: s.agents.map(n => (n.id === id ? change(n) : n)) }
}

const ANSI = /\u001b\[[0-9;?]*[ -\/]*[@-~]|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)?/g

const CONTROL = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g

const TOKEN =
  /\b(?:ghp_|gho_|ghu_|ghs_|github_pat_|sk-|xox[abprs]-|AKIA|AIza|eyJ)[A-Za-z0-9_\-.]{6,}|\bBasic\s+(?=[A-Za-z0-9+\/]*[0-9+\/=])[A-Za-z0-9+\/]{8,}={0,2}/g

const BEARER = /\bBearer\s+\S+/gi

const URL_CREDENTIALS = /:\/\/[^\s\/:@]+:[^\s\/@]+@/g

const ASSIGNMENT = /(?<![\w-])([\w-]+)(["']?\s*[=:]\s*)/g

const ASSIGNED_VALUE = /"[^"]*"|'[^']*'|["']?[^\s"',;]+/y

const SECRET_NAME = /password|passwort|passwd|token|secret|api[_-]?key|access[_-]?key/i

const ENV_ASSIGNMENT = /\b([A-Z][A-Z0-9_]*)(=)/g

const ENV_VALUE = /\S+/y

const ENV_SECRET_NAME = /PASS|PWD|KEY|CREDENTIALS?/

function secretName(name: string): boolean {
  return SECRET_NAME.test(name.slice(name.lastIndexOf('-') + 1)) || /(?:api|access)-key$/i.test(name)
}

function masked(text: string, scan: RegExp, value: RegExp, secret: (name: string) => boolean): string {
  let out = ''
  let from = 0
  scan.lastIndex = 0
  for (let found = scan.exec(text); found; found = scan.exec(text)) {
    if (!secret(found[1] ?? '')) continue
    const end = found.index + found[0].length
    value.lastIndex = end
    const tail = value.exec(text)
    if (!tail) continue
    out += `${text.slice(from, found.index)}•••`
    from = end + tail[0].length
    scan.lastIndex = from
  }
  return out + text.slice(from)
}

function maskedText(text: string): string {
  const plain = text
    .replace(ANSI, ' ')
    .replace(CONTROL, ' ')
    .replace(TOKEN, '•••')
    .replace(BEARER, '•••')
    .replace(URL_CREDENTIALS, '://•••@')
  return masked(masked(plain, ASSIGNMENT, ASSIGNED_VALUE, secretName), ENV_ASSIGNMENT, ENV_VALUE, name => ENV_SECRET_NAME.test(name))
}

function oneLine(text: string): string {
  return maskedText(text).replace(/\s+/g, ' ').trim()
}

export const REPORT_LIMIT = 20000

const MASK = '•••'

function sharedEnd(a: string, b: string): number {
  let shared = 0
  while (shared < a.length && shared < b.length && a[a.length - 1 - shared] === b[b.length - 1 - shared]) shared += 1
  return shared
}

function maskedAfter(before: string | undefined, line: string): string {
  const own = maskedText(line)
  if (before === undefined) return own
  const together = maskedText(`${before} ${line}`)
  if (together === `${maskedText(before)} ${own}`) return own
  const kept = sharedEnd(together, own)
  return kept >= own.length ? own : `${MASK}${own.slice(own.length - kept)}`
}

export function fullText(text: string | undefined, limit = REPORT_LIMIT): string {
  const raw = (text ?? '').slice(0, limit + 2000).replace(/\t/g, '    ').split(/\r?\n/)
  const lines: string[] = []
  let before: string | undefined
  for (const line of raw) {
    lines.push(maskedAfter(before, line).replace(/ +$/, ''))
    if (line.trim() !== '') before = line
  }
  const whole = lines.join('\n').trim()
  return whole.length > limit ? `${cut(whole, limit - 1)}…` : whole
}

export function reportLoaded(agentId: string, found: { task?: string; answer?: string; denied?: boolean }): AgentTreeReport {
  if (found.denied) return { agentId, state: 'denied' }
  const task = fullText(found.task)
  const answer = fullText(found.answer)
  return { agentId, state: 'ready', ...(task ? { task } : {}), ...(answer ? { answer } : {}) }
}

function latestReportAgent(s: AgentTreeState): string | undefined {
  if (s.selected !== undefined && s.agents.some(n => n.id === s.selected)) return s.selected
  const ended = s.agents.filter(n => n.endedAt !== undefined).sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))[0]
  return (ended ?? s.agents.at(-1))?.id
}

export function reportAgent(s: AgentTreeState): string | undefined {
  return s.reportOf !== undefined && s.agents.some(n => n.id === s.reportOf) ? s.reportOf : latestReportAgent(s)
}

const GRAPHEMES = 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined

export function cut(text: string, limit: number): string {
  if (limit <= 0) return ''
  if (text.length <= limit) return text
  if (GRAPHEMES) {
    let end = 0
    for (const part of GRAPHEMES.segment(text.slice(0, limit + 32))) {
      const next = part.index + part.segment.length
      if (next > limit) break
      end = next
    }
    return text.slice(0, end)
  }
  return text.slice(0, /[\uD800-\uDBFF]/.test(text.charAt(limit - 1)) ? limit - 1 : limit)
}

export function excerpt(text: string | undefined, limit = DETAIL_LIMIT): string {
  return cut(oneLine(text ?? ''), limit)
}

export function counts(s: AgentTreeState): AgentTreeCounts {
  const tally: AgentTreeCounts = { running: 0, done: 0, failed: 0, stopped: 0 }
  for (const n of s.agents) tally[n.status] += 1
  return tally
}

export function phaseOf(s: AgentTreeState): AgentTreePhase {
  if (s.agents.some(n => n.status === 'running')) return 'delegating'
  if (!s.main.active) return 'idle'
  return s.main.returned > 0 ? 'reviewing' : 'planning'
}

export type MainModels = { offer: string[]; held: string | undefined }

export type ModelMenuRow = { kind?: unknown; value?: unknown; options?: readonly string[]; isLocked?: unknown }

export const MENU_DEFAULT = 'default'

export function mainModelsFrom(row: ModelMenuRow | undefined): MainModels | undefined {
  if (!row || row.isLocked === true || row.kind !== 'choice' || !row.options) return undefined
  const options = row.options
  if (!MODEL_FAMILIES.some(family => options.includes(family))) return undefined
  const offer = MODEL_FAMILIES.flatMap(family => [family, `${family}${LONG_CONTEXT}`]).filter(name => options.includes(name))
  const value = typeof row.value === 'string' ? row.value : ''
  const held = options.includes(value) ? offer.find(name => value === name) : MENU_DEFAULT
  return { offer, held }
}

export function withMainModels(s: AgentTreeState, models: MainModels | undefined): AgentTreeState {
  const main = { ...s.main }
  delete main.modelOffer
  delete main.modelHeld
  if (models) main.modelOffer = models.offer
  if (models?.held !== undefined) main.modelHeld = models.held
  return { ...s, main }
}

export function withMainModel(s: AgentTreeState, model: string | undefined): AgentTreeState {
  return model && model !== s.main.model ? { ...s, main: { ...s.main, model } } : s
}

export function withFast(s: AgentTreeState, fast: boolean | undefined): AgentTreeState {
  if (s.main.fast === fast) return s
  const main = { ...s.main }
  if (fast === undefined) delete main.fast
  else main.fast = fast
  return { ...s, main }
}

export function turnStarted(s: AgentTreeState, input: { text: string; agentId?: string }, now: number): AgentTreeState {
  if (input.agentId !== undefined) {
    const node = findAgent(s, input.agentId)
    if (!node || node.status === 'running') return s
    const reopened = withAgent(s, node.id, n => ({ ...unproven(n), status: 'running', endedAt: undefined, startedAt: now }))
    return logged(reopened, 'agent', 'resumed', { type: node.type, description: node.description, agentId: node.id }, now)
  }
  if (AGENT_MESSAGE.test(input.text) || input.text.trim() === '') {
    return { ...s, main: { ...s.main, active: true, resumed: true, turnStartedAt: now } }
  }
  const turn = s.main.turn + 1
  const excerpt = cut(oneLine(input.text), LOG_EXCERPT)
  const next: AgentTreeState = {
    ...s,
    startedAt: s.startedAt || now,
    main: { ...s.main, active: true, resumed: false, turn, turnStartedAt: now, roundStartedAt: now, returned: 0, returnedTokens: 0 },
  }
  return logged(next, 'main', 'turn', { turn, excerpt }, now)
}

export function stepped(s: AgentTreeState, input: StepInput, now: number): AgentTreeState {
  const effort = input.effort === undefined ? undefined : String(input.effort)
  let next = s
  if (input.agentId === undefined) {
    next = {
      ...next,
      main: {
        ...next.main,
        model: input.model,
        effort: input.effortless ? undefined : (effort ?? next.main.effort),
        effortless: input.effortless ? true : effort !== undefined ? false : next.main.effortless,
        contextTokens: input.contextTokens ?? next.main.contextTokens,
      },
    }
  } else if (findAgent(next, input.agentId)) {
    next = withAgent(next, input.agentId, n => {
      const nextEffort = input.effortless ? undefined : (effort ?? n.effort)
      return {
        ...n,
        model: input.model,
        effort: nextEffort,
        effortless: input.effortless ? true : effort !== undefined ? false : n.effortless,
        contextTokens: input.contextTokens ?? n.contextTokens,
        answer: input.answer ? excerpt(input.answer) : n.answer,
        activeAt: now,
        ...(input.model !== n.model ? { modelSince: now } : {}),
        ...(nextEffort !== n.effort ? { effortSince: now } : {}),
      }
    })
  }
  return next
}

export const ORPHANS_KEPT = 20

function returnedTo(s: AgentTreeState, node: AgentTreeNode, answerTokens: number): AgentTreeState {
  if (node.parentId !== undefined) return s
  return {
    ...s,
    main: { ...s.main, returned: s.main.returned + 1, returnedTokens: s.main.returnedTokens + answerTokens },
  }
}

export function spawned(s: AgentTreeState, input: SpawnInput, now: number): AgentTreeState {
  const existing = findAgent(s, input.agentId)
  if (existing) {
    const resumed = withAgent(s, existing.id, n => ({
      ...unproven(n),
      parentId: input.parentAgentId ?? n.parentId,
      model: input.model ?? n.model,
      status: 'running',
      startedAt: now,
      endedAt: undefined,
    }))
    return logged(pinned(resumed, existing.id, input.effort), 'agent', 'resumed', { type: existing.type, description: existing.description, agentId: existing.id }, now)
  }
  const orphan = s.orphans?.[input.agentId]
  const node: AgentTreeNode = {
    id: input.agentId,
    parentId: input.parentAgentId,
    type: input.fork ? 'Fork' : input.agentType,
    description: cut(oneLine(input.description), DESCRIPTION_LIMIT),
    task: input.prompt ? excerpt(input.prompt) || undefined : undefined,
    model: input.model,
    background: input.background,
    fork: input.fork,
    workflowRunId: input.workflowRunId,
    status: orphan?.status ?? 'running',
    startedAt: orphan ? Math.min(now, orphan.at) : now,
    endedAt: orphan?.at,
    ...(!READ_ONLY_TYPES.test(input.agentType) && asksForChange(input.prompt) ? { wantsChange: true } : {}),
    answerTokens: orphan?.answerTokens,
    answer: orphan?.answer,
    toolCount: 0,
  }
  const runSeen = node.workflowRunId !== undefined && s.agents.some(n => n.workflowRunId === node.workflowRunId)
  const orphans = { ...s.orphans }
  delete orphans[node.id]
  let next: AgentTreeState = {
    ...s,
    startedAt: s.startedAt || now,
    orphans,
    agents: [...s.agents, node],
  }
  next = pinned(next, node.id, input.effort)
  if (orphan) next = returnedTo(next, node, orphan.answerTokens)
  if (runSeen) return next
  if (node.workflowRunId !== undefined) return logged(next, 'agent', 'workflowStarted', { description: node.description }, node.startedAt)
  next = logged(next, 'agent', 'agentStarted', { type: node.type, description: node.description, agentId: node.id }, node.startedAt)
  if (!orphan) return next
  const ended = { type: node.type, status: orphan.status, durationMs: orphan.durationMs ?? 0, tokens: orphan.answerTokens, agentId: node.id }
  return logged(next, 'agent', 'agentEnded', ended, orphan.at)
}

export const CODE_TOOL = 'REPL'

export type ToolKind = 'read' | 'change' | 'search' | 'run' | 'web' | 'agent' | 'other'

const TOOL_KINDS: Record<string, ToolKind> = {
  Read: 'read',
  Edit: 'change',
  Write: 'change',
  NotebookEdit: 'change',
  Grep: 'search',
  Glob: 'search',
  Bash: 'run',
  PowerShell: 'run',
  WebFetch: 'web',
  WebSearch: 'web',
  Agent: 'agent',
  Task: 'agent',
}

export function toolKind(tool: string): ToolKind {
  return TOOL_KINDS[tool] ?? 'other'
}

function lastSegment(path: string): string {
  return oneLine(path).split(/[\\/]/).filter(Boolean).at(-1)?.trim() ?? ''
}

export type Selection = { kind: 'agent'; node: AgentTreeNode } | { kind: 'main' } | { kind: 'new' } | { kind: 'workflow'; runId: string }

export const WORKFLOW_PREFIX = 'wf:'

export function deselected(s: AgentTreeState): AgentTreeState {
  return selectedSet(closed(s), undefined)
}

export function selectionToggled(s: AgentTreeState, target: string): AgentTreeState {
  return s.selected === target ? deselected(s) : selectedSet(closed(s), target)
}

export function selectedSet(s: AgentTreeState, target: string | undefined): AgentTreeState {
  const next = { ...s }
  if (target === undefined) delete next.selected
  else next.selected = target
  return next
}

export function selectionOf(s: AgentTreeState): Selection | undefined {
  const target = s.selected
  if (target === undefined) return undefined
  if (target === MAIN) return { kind: 'main' }
  if (target === NEW_AGENTS) return { kind: 'new' }
  if (target.startsWith(WORKFLOW_PREFIX)) {
    const runId = target.slice(WORKFLOW_PREFIX.length)
    return s.agents.some(n => n.workflowRunId === runId) ? { kind: 'workflow', runId } : undefined
  }
  const node = findAgent(s, target)
  return node ? { kind: 'agent', node } : undefined
}

export type Feedback = { kind: 'stop' | 'write' | 'model' | 'effort'; phase: 'pending' | 'done' | 'failed'; value?: string }

function recent(since: number | undefined, now: number): boolean {
  return since !== undefined && now - since < FEEDBACK_MS
}

export function feedbackFor(s: AgentTreeState, agentId: string, now: number): Feedback | undefined {
  const node = findAgent(s, agentId)
  if (!node) return undefined
  if (node.status === 'stopped') return recent(node.endedAt, now) ? { kind: 'stop', phase: 'done' } : undefined
  if (isStopping(s, agentId)) return { kind: 'stop', phase: 'pending' }
  const correction = s.corrections?.[agentId]
  if (correction?.state === 'sent') return { kind: 'write', phase: 'pending' }
  if (correction?.state === 'read' && recent(correction.readAt, now)) return { kind: 'write', phase: 'done' }
  if (correction?.state === 'failed' && recent(correction.at, now)) return { kind: 'write', phase: 'failed' }
  const chosenAt = s.choices?.chosenAt?.[agentId]
  if (!chosenAt || node.status !== 'running') return undefined
  const fresh = recent(chosenAt.at, now)
  const family = s.choices?.agents[agentId]
  if (family !== undefined && family !== familyOf(node.model)) return { kind: 'model', phase: 'pending', value: family }
  const effort = s.choices?.efforts?.[agentId]
  if (effort !== undefined && effort !== node.effort && (!node.effortless || fresh)) return { kind: 'effort', phase: 'pending', value: effort }
  if (chosenAt.kind === 'model') {
    if (family === undefined) return fresh ? { kind: 'model', phase: 'pending', value: undefined } : undefined
    return fresh || confirmed(node.modelSince, chosenAt.at, now) ? { kind: 'model', phase: 'done', value: family } : undefined
  }
  if (effort === undefined) return fresh ? { kind: 'effort', phase: 'pending', value: undefined } : undefined
  return fresh || confirmed(node.effortSince, chosenAt.at, now) ? { kind: 'effort', phase: 'done', value: effort } : undefined
}

function confirmed(since: number | undefined, chosen: number, now: number): boolean {
  return since !== undefined && since >= chosen && recent(since, now)
}

export function mainFeedback(s: AgentTreeState, now: number): Feedback | undefined {
  const chosenAt = s.choices?.chosenAt?.[MAIN]
  if (!chosenAt) return undefined
  const effort = s.choices?.mainEffort
  const fresh = recent(chosenAt.at, now)
  if (effort !== undefined && effort !== s.main.effort && (!s.main.effortless || fresh)) return { kind: 'effort', phase: 'pending', value: effort }
  return fresh ? { kind: 'effort', phase: 'pending', value: effort } : undefined
}

export function windowOf(s: AgentTreeState, node: AgentTreeNode): number | undefined {
  if (node.window !== undefined && node.windowModel === node.model) return node.window
  return node.model !== undefined && node.model === s.main.model ? s.main.window : undefined
}

export function lacksWindow(s: AgentTreeState, agentId: string): boolean {
  const node = findAgent(s, agentId)
  return node !== undefined && node.status === 'running' && windowOf(s, node) === undefined
}

export function windowsNoted(s: AgentTreeState, list: readonly { id: string; model?: string; contextWindowSize?: number }[]): AgentTreeState {
  let next = s
  for (const entry of list) {
    const size = entry.contextWindowSize
    const node = findAgent(next, entry.id)
    if (!node || typeof size !== 'number' || !(size > 0)) continue
    if (entry.model && node.model && familyOf(entry.model) !== familyOf(node.model)) continue
    if (node.window === size && node.windowModel === node.model) continue
    next = withAgent(next, entry.id, n => ({ ...n, window: size, ...(n.model === undefined ? {} : { windowModel: n.model }) }))
  }
  return next
}

export type CacheReading = { isWarm?: unknown; expiresAt?: unknown; ttl?: unknown; lastMissCauses?: unknown; recacheTokens?: unknown }

export function cacheFrom(reading: CacheReading | undefined): AgentTreeCache | undefined {
  if (!reading || (reading.ttl !== '5m' && reading.ttl !== '1h')) return undefined
  const causes = Array.isArray(reading.lastMissCauses) ? reading.lastMissCauses.filter((c): c is string => typeof c === 'string') : []
  return {
    ttl: reading.ttl,
    ...(typeof reading.expiresAt === 'number' ? { expiresAt: reading.expiresAt } : {}),
    ...(typeof reading.recacheTokens === 'number' && reading.recacheTokens > 0 ? { recacheTokens: reading.recacheTokens } : {}),
    ...(causes.length ? { causes } : {}),
  }
}

export function withCache(s: AgentTreeState, cache: AgentTreeCache | undefined): AgentTreeState {
  const main = { ...s.main }
  delete main.cache
  if (cache) main.cache = cache
  return { ...s, main }
}

const CACHE_MS = { '5m': 5 * 60_000, '1h': 60 * 60_000 } as const
export const CACHE_SOON = 20

export type CacheState = { kind: 'none' | 'warm' | 'soon' | 'cold'; leftMs: number; percent: number }

export function cacheState(cache: AgentTreeCache | undefined, now: number): CacheState {
  if (cache?.expiresAt === undefined) return { kind: 'none', leftMs: 0, percent: 0 }
  const leftMs = cache.expiresAt - now
  if (leftMs <= 0) return { kind: 'cold', leftMs: 0, percent: 0 }
  const percent = Math.min(100, (leftMs / CACHE_MS[cache.ttl]) * 100)
  return { kind: percent <= CACHE_SOON ? 'soon' : 'warm', leftMs, percent }
}

export const COMPACT_NEAR = 0.8
export const COMPACT_WORTH = 100_000

export type CompactDue = { reason: 'near' | 'cooling'; left: number; tokens: number; minutes: number }

export function compactDue(s: AgentTreeState, now: number): CompactDue | undefined {
  const { compactAt, contextTokens: tokens, cache, active } = s.main
  if (!compactAt || tokens === undefined) return undefined
  const state = cacheState(cache, now)
  const facts = { left: Math.max(0, compactAt - tokens), tokens, minutes: Math.max(1, Math.ceil(state.leftMs / 60_000)) }
  if (tokens >= compactAt * COMPACT_NEAR) return { reason: 'near', ...facts }
  return !active && state.kind === 'soon' && tokens >= COMPACT_WORTH ? { reason: 'cooling', ...facts } : undefined
}

export function compacted(s: AgentTreeState, tokens: number | undefined): AgentTreeState {
  if (tokens === undefined) return s
  const { window, cache } = s.main
  const held = cache?.recacheTokens !== undefined && cache.recacheTokens > tokens ? { cache: { ...cache, recacheTokens: tokens } } : {}
  return { ...s, main: { ...s.main, ...held, contextTokens: tokens, ...(window ? { percent: Math.round((tokens / window) * 100) } : {}) } }
}

export function withCompactAt(s: AgentTreeState, tokens: number | undefined): AgentTreeState {
  if (s.main.compactAt === tokens) return s
  const { compactAt: _former, ...main } = s.main
  return { ...s, main: tokens === undefined ? main : { ...main, compactAt: tokens } }
}

export function withContextOf(s: AgentTreeState, from: AgentTreeState): AgentTreeState {
  const { contextTokens, window, percent, compactAt } = from.main
  return {
    ...s,
    main: {
      ...s.main,
      ...(contextTokens === undefined ? {} : { contextTokens }),
      ...(window === undefined ? {} : { window }),
      ...(percent === undefined ? {} : { percent }),
      ...(compactAt === undefined ? {} : { compactAt }),
    },
  }
}

export type CacheCause = 'model' | 'effort' | 'tools' | 'system' | 'history' | 'settings' | 'expired' | 'server'

const CACHE_CAUSES: Record<string, CacheCause> = {
  model_changed: 'model',
  effort_changed: 'effort',
  thinking_mode_changed: 'effort',
  tools_changed: 'tools',
  defer_loading_changed: 'tools',
  system_prompt_changed: 'system',
  messages_rewritten: 'history',
  fast_mode_changed: 'settings',
  cache_scope_or_ttl_changed: 'settings',
  betas_changed: 'settings',
  thinking_display_changed: 'settings',
  auto_mode_changed: 'settings',
  overage_changed: 'settings',
  extra_body_changed: 'settings',
  ttl_expired_5m: 'expired',
  ttl_expired_1h: 'expired',
  likely_server_side: 'server',
}

export function cacheCause(cache: AgentTreeCache | undefined): CacheCause | undefined {
  for (const name of cache?.causes ?? []) if (CACHE_CAUSES[name]) return CACHE_CAUSES[name]
  return undefined
}

export function contextPercent(tokens: number | undefined, window: number | undefined): number | undefined {
  if (tokens === undefined || !window) return undefined
  return Math.min(100, Math.max(0, Math.round((tokens / window) * 100)))
}

export function contextLevel(percent: number | undefined): 'ok' | 'warn' | 'alert' {
  if (percent === undefined || percent < CONTEXT_WARN) return 'ok'
  return percent < CONTEXT_ALERT ? 'warn' : 'alert'
}

export function pathOf(input: Record<string, unknown>): string | undefined {
  const path = typeof input.file_path === 'string' ? input.file_path : typeof input.notebook_path === 'string' ? input.notebook_path : ''
  return path || undefined
}

export function fileNameOf(input: Record<string, unknown>): string | undefined {
  return lastSegment(pathOf(input) ?? '') || undefined
}

export function resolvedPath(path: string, cwd: string): string {
  const absolute = /^(?:[\\/]|[A-Za-z]:[\\/])/.test(path)
  const whole = absolute || !cwd ? path : `${cwd}/${path}`
  const drive = /^[A-Za-z]:/.test(whole)
  const parts: string[] = []
  for (const part of whole.split(/[\\/]+/)) {
    if (part === '' || part === '.') continue
    if (part !== '..') parts.push(part)
    else if (parts.length > (drive ? 1 : 0)) parts.pop()
  }
  return drive ? parts.join('/').toLowerCase() : `/${parts.join('/')}`
}

export function pathMark(path: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < path.length; i++) {
    hash ^= path.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16)
}

export function clashed(s: AgentTreeState, agentId: string, clash: { file: string; with: string } | undefined): AgentTreeState {
  if (!findAgent(s, agentId)) return s
  return withAgent(s, agentId, n => {
    const next = { ...n }
    if (clash) next.clash = clash
    else delete next.clash
    return next
  })
}

export function hasClash(s: AgentTreeState): boolean {
  return s.agents.some(n => clashShown(s, n.id) !== undefined)
}

export function clashShown(s: AgentTreeState, agentId: string): AgentTreeNode['clash'] {
  const node = findAgent(s, agentId)
  const clash = node?.clash
  if (!node || !clash || node.status !== 'running') return undefined
  if (clash.with === MAIN) return clash
  return s.agents.some(n => n.id === clash.with && n.status === 'running') ? clash : undefined
}

export function clashesCleared(s: AgentTreeState, who: string): AgentTreeState {
  return s.agents
    .filter(n => n.clash && (n.id === who || n.clash.with === who))
    .reduce((acc, n) => clashed(acc, n.id, undefined), s)
}

function remembered(list: readonly string[] | undefined, name: string): string[] {
  return [...(list ?? []).filter(n => n !== name), name].slice(-FILES_KEPT)
}

export function codeModeOf(toolNames: readonly string[]): boolean {
  return toolNames.includes(CODE_TOOL)
}

export function codeModeSeen(s: AgentTreeState, active: boolean): AgentTreeState {
  return Boolean(s.codeMode) === active ? s : { ...s, codeMode: active ? true : undefined }
}

export function codeBlocksRan(s: AgentTreeState, agentId: string, toolNames: readonly string[], now: number): AgentTreeState {
  return toolNames.filter(name => name === CODE_TOOL).reduce((next: AgentTreeState) => toolRan(next, { agentId, label: CODE_TOOL }, now), s)
}

export function toolRan(s: AgentTreeState, input: { agentId?: string; label: string; kind?: ToolKind; file?: string }, now: number): AgentTreeState {
  if (input.agentId === undefined || !findAgent(s, input.agentId)) return s
  const counted = withAgent(s, input.agentId, n => ({
    ...n,
    toolCount: n.toolCount + 1,
    lastTool: input.label,
    tools: [...(n.tools ?? []), input.label].slice(-TOOLS_KEPT),
  }))
  return fileNoted(counted, input.agentId, input.kind, input.file)
}

export function fileNoted(s: AgentTreeState, agentId: string, kind: ToolKind | undefined, file: string | undefined, output?: string): AgentTreeState {
  const name = file === undefined ? '' : lastSegment(file)
  if (!name || (kind !== 'read' && kind !== 'change') || !findAgent(s, agentId)) return s
  if (kind === 'change') return withAgent(s, agentId, n => ({ ...n, changed: remembered(n.changed, name) }))
  return withAgent(s, agentId, n => {
    const names = remembered(n.read, name)
    if (output === undefined && !n.readTokens) return { ...n, read: names }
    return { ...n, read: names, readTokens: tokensKept(n.readTokens, names, name, output) }
  })
}

function tokensKept(before: Record<string, number> | undefined, kept: readonly string[], name: string, output: string | undefined): Record<string, number> | undefined {
  const after: Record<string, number> = {}
  for (const file of kept) {
    const known = before?.[file]
    if (known !== undefined) after[file] = known
  }
  if (output !== undefined) after[name] = (after[name] ?? 0) + estimateTokens(output)
  return Object.keys(after).length ? after : undefined
}

function statusOf(input: CompleteInput): AgentTreeStatus {
  if (input.isAborted || input.reason === 'aborted') return 'stopped'
  if (input.reason === 'refusal' || input.reason === 'error') return 'failed'
  return 'done'
}

export function completed(s: AgentTreeState, input: CompleteInput, now: number): AgentTreeState {
  const status = statusOf(input)
  if (input.agentId === undefined) {
    const next: AgentTreeState = { ...s, main: { ...s.main, active: false } }
    if (s.main.resumed) return next
    return logged(next, 'main', 'mainDone', { status, durationMs: input.durationMs }, now)
  }
  const answerTokens = estimateTokens(input.answer)
  const node = findAgent(s, input.agentId)
  if (!node) {
    const answer = input.answer ? excerpt(input.answer) : undefined
    const kept = Object.entries({ ...s.orphans, [input.agentId]: { status, at: now, answerTokens, answer, durationMs: input.durationMs } }).slice(
      -ORPHANS_KEPT,
    )
    return { ...withoutStop(s, input.agentId), orphans: Object.fromEntries(kept) }
  }
  if (node.status !== 'running' && node.answerTokens !== undefined) {
    if (!wasStopSent(s, node.id)) return s
    const halted = withAgent(withoutStop(s, node.id), node.id, n => ({ ...n, status: 'stopped' }))
    return logged(halted, 'agent', 'agentEnded', { type: node.type, status: 'stopped', durationMs: input.durationMs, tokens: answerTokens, agentId: node.id }, now)
  }
  const final = node.status === 'stopped' || wasStopSent(s, node.id) ? 'stopped' : status
  let next = withAgent(withoutStop(s, node.id), node.id, n => ({
    ...n,
    status: final,
    endedAt: n.status === 'running' ? now : n.endedAt ?? now,
    answerTokens,
    answer: input.answer ? excerpt(input.answer) : n.answer,
  }))
  next = returnedTo(next, node, answerTokens)
  if (node.workflowRunId !== undefined) {
    const stillRunning = next.agents.some(n => n.workflowRunId === node.workflowRunId && n.status === 'running')
    if (stillRunning) return next
    const size = next.agents.filter(n => n.workflowRunId === node.workflowRunId).length
    return logged(next, 'agent', 'workflowDone', { size }, now)
  }
  return logged(next, 'agent', 'agentEnded', { type: node.type, status: final, durationMs: input.durationMs, tokens: answerTokens, agentId: node.id }, now)
}

export function measured(
  s: AgentTreeState,
  input: { tokens?: number; window: number; percent?: number; costUsd?: number; limits?: AgentTreeLimit[] },
): AgentTreeState {
  return {
    ...s,
    main: {
      ...s.main,
      contextTokens: input.tokens ?? s.main.contextTokens,
      window: input.window,
      percent: input.percent ?? s.main.percent,
      costUsd: input.costUsd ?? s.main.costUsd,
      limits: input.limits ?? s.main.limits,
    },
  }
}

export const LIMIT_ORDER = ['five_hour', 'seven_day']

export const RATE_MIN_SPAN_MS = 10 * 60_000
export const RATE_WINDOW_MS = 30 * 60_000
export const RATE_MIN_RISE = 2

export type LimitSample = { at: number; percent: number }

export function samplesKept(samples: readonly LimitSample[], sample: LimitSample): LimitSample[] {
  const last = samples.at(-1)
  if (last && sample.percent < last.percent) return [sample]
  const kept = samples.filter(x => sample.at - x.at <= RATE_WINDOW_MS)
  return last && last.percent === sample.percent && kept.length > 1 ? kept : [...kept, sample]
}

export function limitRest(samples: readonly LimitSample[], now: number, resetsAt?: string): number | undefined {
  const recent = samples.filter(x => now - x.at <= RATE_WINDOW_MS)
  const first = recent[0]
  const last = recent.at(-1)
  if (!first || !last || last.at - first.at < RATE_MIN_SPAN_MS) return undefined
  const rise = last.percent - first.percent
  if (rise < RATE_MIN_RISE) return undefined
  const rest = Math.max(0, ((100 - last.percent) / rise) * (last.at - first.at) - (now - last.at))
  const reset = resetsAt ? Date.parse(resetsAt) : Number.NaN
  return Number.isFinite(reset) && now + rest >= reset ? undefined : rest
}

export function restOf(l: AgentTreeLimit, now: number): number | undefined {
  if (l.fullAt === undefined || l.paceAt === undefined || now - l.paceAt > RATE_WINDOW_MS || l.fullAt <= now) return undefined
  return l.fullAt - now
}

export function limitsFrom(value: unknown): AgentTreeLimit[] {
  if (!Array.isArray(value)) return []
  const rank = (kind: string) => (LIMIT_ORDER.includes(kind) ? LIMIT_ORDER.indexOf(kind) : LIMIT_ORDER.length)
  return value
    .flatMap(entry => {
      if (!entry || typeof entry !== 'object') return []
      const { kind, percentUsed, resetsAt } = entry as Record<string, unknown>
      if (typeof kind !== 'string' || typeof percentUsed !== 'number' || !Number.isFinite(percentUsed)) return []
      return [{ kind, percent: percentUsed, ...(typeof resetsAt === 'string' ? { resetsAt } : {}) }]
    })
    .sort((a, b) => rank(a.kind) - rank(b.kind))
}

export function withLimits(s: AgentTreeState, limits: AgentTreeLimit[]): AgentTreeState {
  return { ...s, main: { ...s.main, limits } }
}

export function freshTree(from: AgentTreeState, now: number): AgentTreeState {
  const base = carriedChoices(from, createTree(now))
  const running = from.agents.filter(n => n.status === 'running')
  const alive = runningIds(from)
  const gone = (id: string) => !alive.has(id)
  const old = choicesOf(from)
  const fresh: AgentTreeState = {
    ...base,
    agents: running,
    choices: { ...choicesOf(base), agents: { ...old.agents }, efforts: { ...(old.efforts ?? {}) }, ...(old.chosenAt ? { chosenAt: { ...old.chosenAt } } : {}) },
    ...(from.stopping ? { stopping: from.stopping.filter(id => alive.has(id)) } : {}),
    ...(from.stopSent ? { stopSent: from.stopSent.filter(id => alive.has(id)) } : {}),
    ...(from.stopWake ? { stopWake: from.stopWake } : {}),
    ...(from.stopOutrun ? { stopOutrun: from.stopOutrun } : {}),
    ...(from.corrections ? { corrections: without(from.corrections, gone) } : {}),
    ...(from.codeMode ? { codeMode: true } : {}),
    ...(from.selected === MAIN || from.selected === NEW_AGENTS || (from.selected !== undefined && alive.has(from.selected)) ? { selected: from.selected } : {}),
  }
  const kept = withFast(from.main.limits ? withLimits(fresh, from.main.limits) : fresh, from.main.fast)
  return from.main.modelOffer ? withMainModel(withMainModels(kept, { offer: from.main.modelOffer, held: from.main.modelHeld }), from.main.model) : kept
}

export function resetTime(kind: string, iso: string | undefined, locale: string): string | undefined {
  const at = iso === undefined ? Number.NaN : Date.parse(iso)
  if (!Number.isFinite(at)) return undefined
  try {
    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at)
    return kind === 'five_hour' ? time : `${new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(at)} ${time}`
  } catch {
    return undefined
  }
}

export function synced(s: AgentTreeState, list: readonly { id: string; status: string }[], now: number): AgentTreeState {
  let next = s
  for (const entry of list) {
    const status = ENGINE_STATUS[entry.status]
    const node = findAgent(next, entry.id)
    if (!status || !node || node.status !== 'running') continue
    const final = status === 'done' && wasStopSent(next, entry.id) ? 'stopped' : status
    next = withAgent(withoutStop(next, entry.id), entry.id, n => ({ ...n, status: final, endedAt: n.endedAt ?? now }))
  }
  return next
}

export type ListedAgent = { id: string; description: string; type: string; status: string; parentId?: string }

export type SpentAgent = { id: string; usage?: readonly { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number }[]; cost?: { usd: number } }

export const QUIET_MS = 120_000

export function lifeSigns(s: AgentTreeState, list: readonly { id: string; tokenCount?: number; status?: string }[], now: number): AgentTreeState {
  let next = s
  for (const entry of list) {
    const node = findAgent(next, entry.id)
    if (!node || node.status !== 'running') continue
    const waiting = entry.status === 'idle'
    if (waiting !== (node.waiting === true)) {
      next = withAgent(next, entry.id, n => {
        if (waiting) return { ...n, waiting: true }
        const { waiting: _was, ...rest } = n
        return { ...rest, activeAt: now }
      })
    }
    if (typeof entry.tokenCount !== 'number' || entry.tokenCount === node.lastTokenCount) continue
    next = withAgent(next, entry.id, n => ({ ...n, lastTokenCount: entry.tokenCount, ...(n.lastTokenCount !== undefined ? { activeAt: now } : {}) }))
  }
  return next
}

export function toolStarted(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  return findAgent(s, agentId) ? withAgent(s, agentId, n => ({ ...n, activeAt: now, toolSince: n.toolSince ?? now, openCalls: (n.openCalls ?? 0) + 1 })) : s
}

export function toolEnded(s: AgentTreeState, agentId: string, now: number): AgentTreeState {
  if (!findAgent(s, agentId)) return s
  return withAgent(s, agentId, n => {
    if ((n.openCalls ?? 0) > 1) return { ...n, activeAt: now, openCalls: (n.openCalls ?? 0) - 1 }
    const { toolSince: _since, openCalls: _open, ...rest } = n
    return { ...rest, activeAt: now }
  })
}

export function quietFor(n: AgentTreeNode, now: number): number | undefined {
  if (n.status !== 'running' || n.toolSince !== undefined) return undefined
  if (n.waiting || n.braked) return undefined
  const quiet = now - (n.activeAt ?? n.startedAt)
  return quiet >= QUIET_MS ? quiet : undefined
}

export function spent(s: AgentTreeState, list: readonly SpentAgent[]): AgentTreeState {
  let next = s
  for (const entry of list) {
    if (!entry.usage && !entry.cost) continue
    if (!findAgent(next, entry.id)) continue
    const tokens = entry.usage?.reduce((sum, u) => sum + u.input_tokens + u.output_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens, 0)
    const usd = entry.cost?.usd
    next = withAgent(next, entry.id, n =>
      n.spentTokens === tokens && n.costUsd === usd ? n : { ...n, ...(tokens !== undefined ? { spentTokens: tokens } : {}), ...(usd !== undefined ? { costUsd: usd } : {}) },
    )
  }
  return next
}

const LISTED_STATUS: Record<string, AgentTreeStatus> = {
  pending: 'running',
  running: 'running',
  waiting: 'running',
  idle: 'running',
  completed: 'done',
  failed: 'failed',
  killed: 'stopped',
}

export function adopted(s: AgentTreeState, list: readonly ListedAgent[], now: number): AgentTreeState {
  const known = new Set(s.agents.map(n => n.id))
  const fresh: AgentTreeNode[] = []
  for (const entry of list) {
    const status = LISTED_STATUS[entry.status]
    if (status !== 'running' || known.has(entry.id)) continue
    known.add(entry.id)
    fresh.push({
      id: entry.id,
      parentId: entry.parentId,
      type: entry.type,
      description: cut(oneLine(entry.description), DESCRIPTION_LIMIT),
      background: false,
      fork: false,
      status,
      startedAt: now,
      endedAt: status === 'running' ? undefined : now,
      toolCount: 0,
    })
  }
  if (fresh.length === 0) return s
  const next: AgentTreeState = { ...s, startedAt: s.startedAt || now, agents: [...s.agents, ...fresh] }
  return logged(next, 'agent', 'adopted', { count: fresh.length }, now)
}

export function trimmed(s: AgentTreeState, maxAgents: number): AgentTreeState {
  const limit = Math.max(1, Math.floor(maxAgents))
  const finished = s.agents
    .filter(n => n.status !== 'running')
    .sort((a, b) => (a.endedAt ?? a.startedAt) - (b.endedAt ?? b.startedAt))
  if (finished.length <= limit) return s
  const dropped = new Set(finished.slice(0, finished.length - limit).map(n => n.id))
  const gone = (id: string) => dropped.has(id)
  const choices = s.choices && {
    ...s.choices,
    agents: without(s.choices.agents, gone),
    ...(s.choices.efforts ? { efforts: without(s.choices.efforts, gone) } : {}),
    ...(s.choices.chosenAt ? { chosenAt: without(s.choices.chosenAt, gone) } : {}),
    picker: s.choices.picker && dropped.has(s.choices.picker) ? undefined : s.choices.picker,
  }
  const next: AgentTreeState = {
    ...s,
    choices,
    detail: s.detail && dropped.has(s.detail.agentId) ? undefined : s.detail,
    corrections: s.corrections && without(s.corrections, gone),
    agents: s.agents.filter(n => !dropped.has(n.id)),
  }
  if (next.selected !== undefined && dropped.has(next.selected)) delete next.selected
  return next
}

export function groups(s: AgentTreeState): AgentTreeGroup[] {
  const all: AgentTreeGroup[] = []
  const runs = new Map<string, WorkflowGroup>()
  for (const node of s.agents) {
    if (node.workflowRunId === undefined) {
      all.push({ kind: 'agent', node })
      continue
    }
    let run = runs.get(node.workflowRunId)
    if (!run) {
      run = {
        kind: 'workflow',
        runId: node.workflowRunId,
        size: 0,
        running: 0,
        done: 0,
        failed: 0,
        stopped: 0,
        startedAt: node.startedAt,
        lastDescription: '',
      }
      runs.set(node.workflowRunId, run)
      all.push(run)
    }
    run.size += 1
    run[node.status] += 1
    run.lastDescription = node.description
  }
  const isRunning = (g: AgentTreeGroup) => (g.kind === 'agent' ? g.node.status === 'running' : g.running > 0)
  const recency = (g: AgentTreeGroup) => (g.kind === 'agent' ? g.node.endedAt ?? g.node.startedAt : g.startedAt)
  return [...all.filter(isRunning), ...all.filter(g => !isRunning(g)).sort((a, b) => recency(b) - recency(a))]
}

function decimal(value: number, digits: number, separator: string): string {
  return value.toFixed(digits).replace(/\.0$/, '').replace('.', separator)
}

export function fmtAmount(n: number | undefined, separator = ','): string {
  if (n === undefined || !Number.isFinite(n)) return ''
  if (n < 1000) return String(Math.round(n))
  const thousands = n / 1000
  const thousandDigits = thousands < 100 ? 1 : 0
  if (Number(thousands.toFixed(thousandDigits)) < 1000) return `${decimal(thousands, thousandDigits, separator)}k`
  const millions = n / 1_000_000
  return `${decimal(millions, millions < 100 ? 1 : 0, separator)}M`
}

export function fmtShortDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
  return `${Math.floor(minutes / 60)} h ${minutes % 60}`
}

export function typeLabel(type: string): string {
  return type.split(':').at(-1) || type
}

export function fmtDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}:${String(seconds % 60).padStart(2, '0')} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

export function effortBar(effort: string | number | undefined): string {
  const level = (EFFORT_LEVELS as readonly string[]).indexOf(String(effort ?? '')) + 1
  if (level === 0) return ''
  return '▮'.repeat(level) + '▯'.repeat(EFFORT_LEVELS.length - level)
}

let clockFormat: Intl.DateTimeFormat | undefined

export function clockTime(ms: number): string {
  try {
    clockFormat ??= new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    return clockFormat.format(ms)
  } catch {
    return new Date(ms).toISOString().slice(11, 19)
  }
}

export function estimateTokens(text: string | undefined): number {
  return Math.ceil((text ?? '').length / 4)
}

export function modelLabel(model: string | undefined): string {
  if (!model) return ''
  const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
  const plain = model.replace(/\[[^\]]*\]$/, '')
  const modern = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(plain)
  if (modern) return `${capital(modern[1] ?? '')} ${modern[2]}${modern[3] ? `.${modern[3]}` : ''}`
  const legacy = /claude-(\d+)(?:-(\d+))?-([a-z]+)/.exec(plain)
  if (legacy) return `${capital(legacy[3] ?? '')} ${legacy[1]}${legacy[2] ? `.${legacy[2]}` : ''}`
  if (/^[a-z]+$/.test(plain)) return capital(plain)
  return model
}

const BARE_TOOLS = new Set(['Grep', 'Glob', 'WebSearch', 'ToolSearch', 'SubagentHandback'])

export function toolLabel(tool: string, input: Record<string, unknown>): string {
  const text = (value: unknown) => (typeof value === 'string' ? oneLine(value) : '')
  const fileName = (value: unknown) => text(value).split(/[\\/]/).filter(Boolean).at(-1) ?? ''
  const program = (value: unknown) =>
    fileName(text(typeof value === 'string' ? value.trimStart().replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)+/, '') : value).split(' ')[0])
  const host = (value: unknown) => {
    try {
      return new URL(text(value)).host
    } catch {
      return ''
    }
  }
  const detail = BARE_TOOLS.has(tool)
    ? ''
    : text(input.description) ||
      fileName(input.file_path) ||
      fileName(input.notebook_path) ||
      program(input.command) ||
      text(input.skill) ||
      host(input.url)
  return cut(detail ? `${tool} ${detail}` : tool, LABEL_LIMIT)
}
