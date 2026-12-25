// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { AgentTreeLook, AgentTreePart, AgentTreeReport, AgentTreeState } from '../types'
import { INTRO_MS } from './logo.ts'
import { HOLIDAY_MS, holidayAt, newYearOf } from './holiday.ts'
import type { Holiday } from './holiday.ts'
import { drawIntro } from './intro.tsx'
import { NOTICE_GROW_MS, NOTICE_READ_MS, drawNotice } from './notice.tsx'
import { SEEN_VERSION_KEY, VERSION, noticeFor } from './news.ts'
import type { UpdateNotice } from './news.ts'
import { introInfo } from './intro-model.ts'
import { rowsOf, withScrollBar } from './scrollbar.tsx'
import { PEER_BEAT_MS, PEER_LOOK_MS, changeNoted, crossClashes, folderOf, isForgotten, isMarkdown, isOpen, isPeerKey, peerKey, peerNews, peerOf, waitOf, waitingPeers, withStatus } from './peers.ts'
import type { Peer, PeerNews, WaitReason } from './peers.ts'
import { LOCAL_GUIDE_URL, LOCAL_KEY, LOCAL_SCHEMA, LOCAL_TOOL, candidatesOf, choiceOf, localAnswerOf, localAskOf, localBody, localDescriptionFor, localErrorOf, localSetup, modelsOf, nextMode, picksOf, setupOf, tallied } from './local.ts'
import type { LocalChoice, LocalFound, LocalSetup, LocalTally, LocalView } from './local.ts'
import type { LimitSample } from './model.ts'
import type { PeerView } from './tabs.tsx'
import type { IntroInfo } from './intro-model.ts'
import { DEFAULT_LOOK, LOOK_OPTIONS, PALETTES, lookFrom, partToggled } from './looks.ts'
import { checkForUpdate, isNewer, UPDATE_KEY } from './update.ts'
import type { UpdateHost } from './update.ts'
import type { LookRow } from './looks.ts'
import {
  NEW_AGENTS,
  adopted,
  agentByPrefix,
  blindNoted,
  brakeNoted,
  changesCounted,
  costLimitChosen,
  cutNoted,
  proofSettled,
  quietFor,
  testNoted,
  choicesOf,
  chosen,
  clashed,
  stopKeptForWake,
  stopOutran,
  stopRevived,
  wakeStopDropped,
  wakeStopKnown,
  wakeStopRestored,
  wasStopOutrun,
  CODE_TOOL,
  codeBlocksRan,
  codeModeOf,
  codeModeSeen,
  fileNoted,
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
  detailOpened,
  effortChosen,
  effortFrom,
  effortLabel,
  freshTree,
  familyFrom,
  fileNameOf,
  isStopping,
  lookOpened,
  logFiltered,
  limitsFrom,
  MAIN,
  MENU_DEFAULT,
  mainModelsFrom,
  mainStepEffort,
  measured,
  pathMark,
  pathOf,
  pendingCorrection,
  phaseOf,
  pickerOpened,
  reportAgent,
  reportLoaded,
  reportPinned,
  resolvedPath,
  runningIds,
  isNewInput,
  restoredChoices,
  logSourceFrom,
  logToggled,
  selectionToggled,
  deselected,
  shortId,
  spawned,
  stepEffortFor,
  stepModelFor,
  stepped,
  stopCancelled,
  stopRequested,
  stopSent,
  spent,
  localLogged,
  limitRest,
  samplesKept,
  lifeSigns,
  toolStarted,
  toolEnded,
  synced,
  tabChosen,
  tabOf,
  toolKind,
  toolLabel,
  toolRan,
  trimmed,
  turnStarted,
  typeLabel,
  wasStopSent,
  withFast,
  withMainModel,
  withMainModels,
  withLimits,
  cacheFrom,
  lacksWindow,
  windowsNoted,
  withCache,
  withCompactAt,
  withContextOf,
  compacted,
  fmtAmount,
} from './model.ts'
import type { CacheReading, MainModels } from './model.ts'
import { drawTree, pressKey, statusText } from './view.tsx'
import type { TreeActions } from './view.tsx'
import { REMIND_MINUTES, callMark, failureNoted, isLoop, limitFrom, overLimit, reminderDue } from './brake.ts'
import type { FailureRun } from './brake.ts'
import { claimsChange, hasFailed, leavesFiles, isTestRun, proofOf, shellChanges, testOutcome } from './proof.ts'
import { familyOr, lookChoice, lookOptionLabel, resolveLang, wordsFor } from './words.ts'
import type { Lang } from './words.ts'

const PANE = 'agent-tree'
const COMMAND = 'agent-tree'
const TITLE = 'Agent Tree'
const SHAPE = 'agent-tree-2'
const LOOK_SHAPE = 'agent-tree-look-1'
const LOOK_KEY = 'look'
const LIGHT_LOOK_KEY = 'look:light'
const STAR_KEY = 'star'
const TIP_KEY = 'tip'
const STAR_ASK_KEY = 'starAsk'
const STAR_ASK_EVERY = 4
const STAR_ASK_FIRST = 2
const SCROLLBAR_MIN_COLUMNS = 20
const MODEL_KEY = 'model'
const EFFORT_KEY = 'effort'
const MAIN_EFFORT_KEY = 'mainEffort'
const LOG_FILTER_KEY = 'logFilter'
const COST_LIMIT_KEY = 'costLimit'
const BELL_HINT_KEY = 'bellHint'
const QUESTIONS_KEPT = 150
const QUESTION_LIMIT = 20000
const INLINE_ROWS = 40
const FRAME_MS = 250
const HANDBACK = 'SubagentHandback'

const tree = atom({ plugin: 'agent-tree', key: 'tree' } as const, createTree(0), { shape: SHAPE })
const frame = atom({ plugin: 'agent-tree', key: 'frame' } as const, 0)
const introDone = atom({ plugin: 'agent-tree', key: 'intro' } as const, false)
const introBeat = atom({ plugin: 'agent-tree', key: 'introBeat' } as const, 0)
const INTRO_FRAME_MS = 40
const INTRO_WAIT_MS = 5000
const INTRO_INLINE_ROWS = 22
const appearance = atom({ plugin: 'agent-tree', key: 'look' } as const, DEFAULT_LOOK, { shape: LOOK_SHAPE })
const unreadTexts = atom({ plugin: 'agent-tree', key: 'unread' } as const, {} as Record<string, string[]>)
const reportTexts = atom({ plugin: 'agent-tree', key: 'reports' } as const, {} as Record<string, AgentTreeReport>)

let ticker: Timer | undefined
let introOn = true
let introTicker: Timer | undefined
let introOpenedAt: number | undefined
let introStartedAt: number | undefined
const changers: Map<string, { file: string; ids: Set<string> }> = new Map()
const cautioned: Set<string> = new Set()
const questions: Map<number, string> = new Map()
let introRun = 0
let introShown: IntroInfo | undefined
let introHoliday: Holiday | undefined
let introYear = 0
let introModelSetting: string | undefined
let newsCard: UpdateNotice | undefined
let noticeTicker: Timer | undefined
let noticeOpenedAt: number | undefined
let noticeStartedAt: number | undefined
let noticeRun = 0
let noticeDocked = false
let animate = true
let lang: Lang = 'en'
let stoppingIds = new Set<string>()
let codeMode = false
let stopSentIds = new Set<string>()
let saveWarned = false
let colorScheme: 'light' | 'dark' | undefined
let noticeShowing = false
let tip: number | undefined
let starAsk = false
let starAskClosable = false
type Carried = { tree: AgentTreeState; look: AgentTreeLook; unread: Record<string, string[]>; sessionId?: string }
type Pin = string | undefined
type Level = string | number
const delivered = new Set<string>()
const seen = new Set<string>()
const starting: Map<string, Pin> = new Map()
const standing: Map<string, Level> = new Map()
let spawning = 0
let generation = 0
let handing: Promise<void> | undefined
let carried: Carried | undefined
let reportRequest = 0
let selfPeer: Peer | undefined
let peers: Peer[] = []
let peerBeat: Timer | undefined
let peerPublishedAt = 0
let peerLook: Timer | undefined
let selfWaits: WaitReason | undefined
let hasMono = false
const CACHE_BEAT_MS = 60_000
const DISK_CHECKS = 30
const COMPACT_SETTLE_MS = 500
const MONO_FROM = '2.1.331'
let cacheTimer: Timer | undefined
let isCompacting = false
const toldWaits: Map<string, WaitReason> = new Map()
const askedWindows: Set<string> = new Set()
const droppedNotes: Set<string> = new Set()
const toldPeers: Set<string> = new Set()
const limitSamples: Map<string, LimitSample[]> = new Map()
const touched: Map<string, Map<string, string>> = new Map()
const failing: Map<string, FailureRun> = new Map()
const granted: Map<string, number> = new Map()
const handedTexts: Map<string, string> = new Map()
const toldQuiet: Set<string> = new Set()
const asking: Set<string> = new Set()
const nudged: Map<string, number> = new Map()
let hasUser = false
let brakesLoops = true
let remindMinutes = REMIND_MINUTES
let waitsSince: number | undefined
let isReminded = false
let isToldNoChannel = false
let localUse: LocalSetup | undefined
let localCount: LocalTally = { calls: 0, tokens: 0, ms: 0, failed: 0 }
let localChoice: LocalChoice = { mode: 'off' }
let localFound: LocalFound[] = []
let localSearched = false
let localSearching = false
let localBusy = false
let localError: string | undefined
let localOpen = false
let localRegistered = false
let localOptionUrl: string | undefined

async function takeOver($: EngineInterface): Promise<void> {
  if (handing) return handing
  const from = carried
  if (!from) return
  let finish: () => void = () => undefined
  const run = new Promise<void>(resolve => {
    finish = resolve
  })
  handing = run
  try {
    await handOver($, from)
  } finally {
    finish()
    if (handing === run) handing = undefined
  }
}

async function handOver($: EngineInterface, from: Carried): Promise<void> {
  const round = generation
  const id = await $.session.id().catch(() => undefined)
  if (from.sessionId !== undefined && id === from.sessionId) return
  await update($, appearance, () => from.look).catch(() => undefined)
  await update($, introDone, () => true).catch(() => undefined)
  const alive = runningIds(from.tree)
  await update($, unreadTexts, () => withoutTexts(from.unread, id => !alive.has(id))).catch(() => undefined)
  const now = await clock($)
  if (round !== generation) return
  try {
    await commitTree($, () => freshTree(from.tree, now))
  } catch {
    return
  }
  if (carried === from) carried = undefined
}

async function noteChange($: EngineInterface, who: string, path: string) {
  const cwd = await $.session.cwd().catch(() => '')
  const slot = pathMark(resolvedPath(path, cwd))
  const entry: { file: string; ids: Set<string> } = changers.get(slot) ?? { file: fileNameOf({ file_path: path }) ?? '', ids: new Set() }
  entry.ids.add(who)
  changers.set(slot, entry)
  if (entry.ids.size > 1) await settleClashes($)
}

async function clashHold($: EngineInterface, who: string, path: string): Promise<string | undefined> {
  const cwd = await $.session.cwd().catch(() => '')
  const slot = pathMark(resolvedPath(path, cwd))
  const entry = changers.get(slot)
  if (!entry || entry.ids.has(who) || cautioned.has(`${who}|${slot}`)) return undefined
  const s = await latest($)
  const first = [...entry.ids].find(id => id === MAIN || s.agents.some(n => n.id === id && n.status === 'running'))
  if (first === undefined) return undefined
  cautioned.add(`${who}|${slot}`)
  await noteChange($, who, path)
  const w = wordsFor(lang)
  const other = first === MAIN ? w.main : s.agents.find(n => n.id === first)?.description || first
  return w.changedFirst(entry.file, other)
}

async function touchedNoted($: EngineInterface, agentId: string, files: readonly string[], deleted: readonly string[] = []): Promise<void> {
  if (!files.length && !deleted.length) return
  const cwd = await $.session.cwd().catch(() => '')
  const own: Map<string, string> = touched.get(agentId) ?? new Map()
  for (const file of files) own.set(resolvedPath(file, cwd), /^(?:[\\/]|[A-Za-z]:)/.test(file) ? file : resolvedPath(file, cwd))
  for (const file of deleted) own.delete(resolvedPath(file, cwd))
  touched.set(agentId, own)
  const now = await clock($)
  await change($, s => changesCounted(files.reduce((t, file) => fileNoted(t, agentId, 'change', file), s), agentId, own.size, now))
}

function callFailed(kind: string, input: Record<string, unknown>, answer: unknown): boolean {
  const { isError, text } = answer as { isError?: boolean; text?: unknown }
  return hasFailed(kind === 'run' ? String(input.command ?? '') : '', { isError: isError === true, output: typeof text === 'string' ? text : '' })
}

async function shellNoted($: EngineInterface, agentId: string, command: string, answer: unknown): Promise<number> {
  const { files, deleted, blind } = shellChanges(answer)
  await touchedNoted($, agentId, files, deleted)
  const seenAt = await clock($)
  if (blind && !leavesFiles(command)) await change($, s => blindNoted(s, agentId, seenAt))
  if (!isTestRun(command)) return files.length
  const { isError, text, result } = answer as { isError?: boolean; text?: unknown; result?: { backgroundTaskId?: string } }
  const outcome = testOutcome(command, { isError: isError === true, output: typeof text === 'string' ? text : '', background: result?.backgroundTaskId !== undefined })
  const now = await clock($)
  await change($, s => testNoted(s, agentId, outcome, now))
  return files.length
}

async function proofTaken($: EngineInterface, agentId: string, answer: string | undefined): Promise<void> {
  const node = (await latest($)).agents.find(n => n.id === agentId)
  if (node?.status !== 'done') return
  const missing: string[] = []
  if (!node.blind) {
    for (const file of [...(touched.get(agentId)?.values() ?? [])].slice(-DISK_CHECKS)) {
      if ((await $.fs.exists(file).catch(() => true)) === false) missing.push(fileNameOf({ file_path: file }) ?? file)
    }
  }
  const claims = claimsChange(handedTexts.get(agentId) ?? answer)
  handedTexts.delete(agentId)
  await change($, s => proofSettled(s, agentId, { claims, missing }))
}

async function nudgeAgent($: EngineInterface, agentId: string): Promise<void> {
  const node = (await latest($)).agents.find(n => n.id === agentId)
  const proof = node ? proofOf(node) : undefined
  if (!node || proof?.kind !== 'warn' || nudged.get(agentId) === node.endedAt) return
  nudged.set(agentId, node.endedAt ?? 0)
  await sayTo($, agentId, wordsFor(lang).nudge[proof.why]((node.missing ?? []).join(', ')))
}

async function chooseCostLimit($: EngineInterface, usd: number | undefined): Promise<void> {
  granted.clear()
  await change($, s => costLimitChosen(s, usd))
  await saveSetting($, COST_LIMIT_KEY, usd ?? null)
  $.ui.toast(wordsFor(lang).costLimitSaid(usd))
}

async function notifyUser($: EngineInterface, text: string): Promise<void> {
  if (remindMinutes <= 0) return
  const sent = await $.ui.notify(text, { title: TITLE })
  if (sent.isSent) return
  $.ui.toast(text)
  if (sent.reason !== 'no-channel' || isToldNoChannel) return
  isToldNoChannel = true
  if ((await $.store.get(BELL_HINT_KEY).catch(() => true)) === true) return
  await saveSetting($, BELL_HINT_KEY, true)
  $.ui.toast(wordsFor(lang).notifyNone, { timeoutMs: 12000, place: 'bar' })
}

async function remindUser($: EngineInterface): Promise<void> {
  if (!selfPeer) return
  const w = wordsFor(lang)
  const now = await clock($)
  if (selfWaits && !asking.size && reminderDue(waitsSince, now, remindMinutes, isReminded)) {
    isReminded = true
    await notifyUser($, w.notifyWaits(selfPeer.folder, w.waitsFor[selfWaits], remindMinutes))
  }
  const still: string[] = []
  for (const n of (await latest($)).agents) {
    const quiet = quietFor(n, now)
    if (quiet === undefined) toldQuiet.delete(n.id)
    else if (reminderDue(now - quiet, now, remindMinutes, toldQuiet.has(n.id))) {
      toldQuiet.add(n.id)
      still.push(n.description)
    }
  }
  if (still.length) await notifyUser($, w.notifyQuiet(selfPeer.folder, still, remindMinutes))
}

async function brakeHold($: EngineInterface, agentId: string, sign: string): Promise<string | undefined> {
  if (!hasUser || stoppingIds.has(agentId)) return undefined
  if (asking.has(agentId)) return wordsFor(lang).brakeRetry
  const isStuck = brakesLoops && isLoop(failing.get(agentId), sign)
  const limit = choicesOf(await latest($)).costLimit
  if (!isStuck && limit === undefined) return undefined
  if (limit !== undefined) await recordSpend($).catch(() => undefined)
  const node = (await latest($)).agents.find(n => n.id === agentId)
  if (!node) return undefined
  const isCostly = overLimit(node.costUsd, limit, granted.get(agentId))
  if (!isStuck && !isCostly) return undefined
  if (asking.has(agentId)) return wordsFor(lang).brakeRetry
  asking.add(agentId)
  const w = wordsFor(lang)
  const name = `${typeLabel(node.type)} · ${node.description}`
  let answer = w.brakeGoOn
  try {
    const askedAt = await clock($)
    await change($, s => brakeNoted(s, agentId, isStuck ? 'loop' : 'cost', askedAt))
    void notifyUser($, isStuck ? w.notifyLoop(name) : w.notifyCost(name)).catch(() => undefined)
    answer = await $.ui.ask(isStuck ? w.brakeLoop(name, failing.get(agentId)?.count ?? 0) : w.brakeCost(name, w.cost(node.costUsd ?? 0)), { options: [w.brakeGoOn, w.brakeStop], header: TITLE })
  } catch {
    answer = w.brakeGoOn
  } finally {
    asking.delete(agentId)
    const answeredAt = await clock($)
    await change($, s => brakeNoted(s, agentId, undefined, answeredAt)).catch(() => undefined)
  }
  failing.delete(agentId)
  if (isCostly && limit !== undefined) granted.set(agentId, (node.costUsd ?? 0) + limit)
  if (stoppingIds.has(agentId)) return w.stopAnswer(node.toolCount)
  if (answer === w.brakeGoOn || answer.trim() === '') return undefined
  if (answer !== w.brakeStop) return w.brakeSaid(answer)
  await forget($, agentId)
  const now = await clock($)
  await change($, s => stopRequested(s, agentId, now))
  return w.stopAnswer(node.toolCount)
}

async function dropChanger($: EngineInterface, who: string) {
  for (const mark of cautioned) if (mark.startsWith(`${who}|`)) cautioned.delete(mark)
  let touched = false
  for (const [key, entry] of changers) {
    touched = entry.ids.delete(who) || touched
    if (!entry.ids.size) changers.delete(key)
  }
  if (touched) await settleClashes($)
}

async function settleClashes($: EngineInterface) {
  await change($, s => {
    const active = (id: string) => id === MAIN || s.agents.some(n => n.id === id && n.status === 'running')
    const wanted: Map<string, { file: string; with: string }> = new Map()
    for (const entry of changers.values()) {
      const ids = [...entry.ids].filter(active)
      if (ids.length < 2) continue
      for (const id of ids) {
        const other = ids.find(o => o !== id)
        if (id !== MAIN && other && !wanted.has(id)) wanted.set(id, { file: entry.file, with: other })
      }
    }
    return s.agents.reduce((next, n) => {
      const clash = wanted.get(n.id)
      if (!clash) return n.clash ? clashed(next, n.id, undefined) : next
      return n.clash?.file === clash.file && n.clash.with === clash.with ? next : clashed(next, n.id, clash)
    }, s)
  })
}

function succeeded(result: unknown): boolean {
  const answer = result as { deny?: string; isError?: boolean } | undefined
  return answer !== undefined && answer.deny === undefined && answer.isError !== true
}

async function latest($: EngineInterface): Promise<AgentTreeState> {
  await takeOver($)
  return read($, tree)
}

async function snapshot($: EngineInterface): Promise<Carried | undefined> {
  const ending = await read($, tree).catch(() => undefined)
  if (!ending) return undefined
  return {
    tree: ending,
    look: await read($, appearance).catch(() => DEFAULT_LOOK),
    unread: await read($, unreadTexts).catch(() => ({})),
  }
}

function busy(s: AgentTreeState): boolean {
  return counts(s).running > 0 || phaseOf(s) === 'reviewing'
}

function keepTicking($: EngineInterface, s: AgentTreeState): void {
  if (animate && busy(s)) {
    if (ticker) return
    try {
      ticker = $.clock.every(FRAME_MS, () => {
        void update($, frame, n => (n + 1) % 1_000_000).catch(() => undefined)
      })
    } catch {
      ticker = undefined
    }
    return
  }
  ticker?.cancel()
  ticker = undefined
}

function startIntro($: EngineInterface, now: number): void {
  if (introTicker) return
  const run = ++introRun
  introOpenedAt = now
  introStartedAt = undefined
  introHoliday = holidayAt(now)
  introYear = newYearOf(now)
  introShown = undefined
  try {
    introTicker = $.clock.every(INTRO_FRAME_MS, () => {
      void introTick($, run).catch(() => undefined)
    })
  } catch {
    introTicker = undefined
  }
}

async function introTick($: EngineInterface, run: number): Promise<void> {
  const now = await clock($)
  if (run !== introRun) return
  const over = introStartedAt === undefined ? now - (introOpenedAt ?? now) >= INTRO_WAIT_MS : now - introStartedAt >= (introHoliday ? HOLIDAY_MS : INTRO_MS)
  if (over) await endIntro($)
  else await update($, introBeat, n => (n + 1) % 1_000_000)
}

async function maybeStartIntro($: EngineInterface, interactive: boolean): Promise<void> {
  if (await read($, introDone)) return
  await update($, introDone, () => true)
  if (!introOn || !animate || !interactive) return
  if ((await $.settings.read({ key: 'prefersReducedMotion' }).catch(() => undefined)) === true) return
  if ((await latest($)).agents.length > 0) return
  await readIntroModel($)
  startIntro($, await clock($))
}

async function readIntroModel($: EngineInterface): Promise<void> {
  const model = await $.session.model().catch(() => undefined)
  introModelSetting = typeof model === 'string' && model ? model : undefined
}

async function replayIntro($: EngineInterface): Promise<void> {
  introTicker?.cancel()
  introTicker = undefined
  await readIntroModel($)
  startIntro($, await clock($))
}

async function startNotice($: EngineInterface, now: number): Promise<void> {
  if (!newsCard || noticeShowing) return
  noticeShowing = true
  const run = ++noticeRun
  noticeOpenedAt = now
  noticeStartedAt = undefined
  try {
    noticeTicker = $.clock.every(INTRO_FRAME_MS, () => {
      void noticeTick($, run).catch(() => undefined)
    })
  } catch {
    noticeTicker = undefined
    noticeShowing = false
    newsCard = undefined
  }
}

async function endIntro($: EngineInterface): Promise<void> {
  if (!introTicker) return
  introTicker.cancel()
  introTicker = undefined
  introRun++
  await startNotice($, await clock($))
  await update($, introBeat, n => (n + 1) % 1_000_000)
}

async function prepareNotice($: EngineInterface): Promise<void> {
  const seen = await $.store.get(SEEN_VERSION_KEY).catch(() => undefined)
  const updated = await $.store.get(UPDATE_KEY).catch(() => undefined)
  const starred = await $.store.get(STAR_KEY).catch(() => undefined)
  newsCard = noticeFor(seen, VERSION, updated !== undefined || starred !== undefined, lang)
  const seenNewer = typeof seen === 'string' && isNewer(seen, VERSION)
  if (!newsCard && seen !== VERSION && !seenNewer) await $.store.set(SEEN_VERSION_KEY, VERSION).catch(() => undefined)
}

async function noticeTick($: EngineInterface, run: number): Promise<void> {
  const now = await clock($)
  if (run !== noticeRun) return
  if (noticeStartedAt === undefined) {
    if (now - (noticeOpenedAt ?? now) >= INTRO_WAIT_MS) {
      noticeTicker?.cancel()
      noticeTicker = undefined
    }
    return
  }
  await update($, introBeat, n => (n + 1) % 1_000_000)
  if (now - noticeStartedAt > NOTICE_GROW_MS + INTRO_FRAME_MS) {
    noticeTicker?.cancel()
    noticeTicker = undefined
  }
}

async function endNotice($: EngineInterface): Promise<void> {
  newsCard = undefined
  if (!noticeShowing) return
  noticeShowing = false
  noticeTicker?.cancel()
  noticeTicker = undefined
  noticeRun++
  await update($, introBeat, n => (n + 1) % 1_000_000)
}

async function confirmNotice($: EngineInterface): Promise<void> {
  if (!noticeShowing) return
  await endNotice($)
  await $.store.set(SEEN_VERSION_KEY, VERSION).catch(() => undefined)
}

async function typedOverNotice($: EngineInterface): Promise<void> {
  if (noticeDocked || noticeStartedAt === undefined) return
  const now = await clock($)
  if (noticeStartedAt !== undefined && now - noticeStartedAt >= NOTICE_READ_MS) await confirmNotice($)
}

function paneColumns(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 90
  return Math.min(140, Math.max(40, n))
}

function agentLimit(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 30
  return Math.min(200, Math.max(5, n))
}

function handbackId(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let id = 'toolu_01'
  for (let i = 0; i < 22; i++) id += letters[Math.floor(Math.random() * letters.length)]
  return id
}

async function clock($: EngineInterface): Promise<number> {
  return $.clock.now().catch(() => Date.now())
}

async function change($: EngineInterface, apply: (s: AgentTreeState) => AgentTreeState): Promise<AgentTreeState> {
  await takeOver($)
  return commitTree($, apply)
}

async function commitTree($: EngineInterface, apply: (s: AgentTreeState) => AgentTreeState): Promise<AgentTreeState> {
  const next = await update($, tree, apply)
  const ending = carried?.sessionId
  if (ending !== undefined && (await $.session.id().catch(() => undefined)) === ending) {
    if (carried && carried.sessionId === ending) carried = { ...carried, tree: apply(carried.tree) }
    return next
  }
  stoppingIds = new Set(next.stopping ?? [])
  stopSentIds = new Set(next.stopSent ?? [])
  $.ui.status(statusText(next, lang))
  keepTicking($, next)
  return next
}

function withoutTexts(texts: Record<string, string[]>, drop: (agentId: string) => boolean): Record<string, string[]> {
  return Object.fromEntries(Object.entries(texts).filter(([id]) => !drop(id)))
}

async function remember($: EngineInterface, agentId: string, text: string): Promise<void> {
  await update($, unreadTexts, texts => ({ ...texts, [agentId]: [...(texts[agentId] ?? []), text] }))
}

async function unremember($: EngineInterface, agentId: string, text: string): Promise<void> {
  await update($, unreadTexts, texts => {
    const kept = [...(texts[agentId] ?? [])]
    const last = kept.lastIndexOf(text)
    if (last >= 0) kept.splice(last, 1)
    return kept.length ? { ...texts, [agentId]: kept } : withoutTexts(texts, id => id === agentId)
  })
}

async function toolNames($: EngineInterface): Promise<string[]> {
  try {
    const tools = await $.tool.list()
    return tools.map(t => t.name)
  } catch {
    return []
  }
}

async function forget($: EngineInterface, agentId: string): Promise<void> {
  await update($, unreadTexts, texts => withoutTexts(texts, id => id === agentId))
}

async function saveSetting($: EngineInterface, key: string, value: unknown): Promise<void> {
  const saved = await $.store.set(key, value).then(
    () => true,
    () => false,
  )
  if (saved || saveWarned) return
  saveWarned = true
  $.ui.toast(wordsFor(lang).saveFailed)
}

function lookKeyNow(): string {
  return colorScheme === 'light' ? LIGHT_LOOK_KEY : LOOK_KEY
}

async function readColorScheme($: EngineInterface): Promise<void> {
  const rows = await $.config.list().catch(() => [])
  const value = rows.find(row => row.key === 'theme')?.value
  const name = typeof value === 'string' ? value.toLowerCase() : ''
  colorScheme = name.startsWith('light') ? 'light' : name.startsWith('dark') ? 'dark' : undefined
}

async function storedLook($: EngineInterface): Promise<{ value: unknown } | undefined> {
  const own = await $.store.get(lookKeyNow()).then(
    value => ({ value }),
    () => undefined,
  )
  if (own?.value !== undefined || lookKeyNow() === LOOK_KEY) return own
  const shared = await $.store.get(LOOK_KEY).then(
    value => ({ value }),
    () => undefined,
  )
  return shared
}

async function applyLook($: EngineInterface, row: LookRow, id: string): Promise<void> {
  await changeLook($, look => ({ ...look, [row]: id }))
}

async function togglePart($: EngineInterface, part: AgentTreePart): Promise<void> {
  await changeLook($, look => partToggled(look, part))
}

async function changeLook($: EngineInterface, apply: (look: AgentTreeLook) => AgentTreeLook): Promise<void> {
  const saved = await storedLook($)
  const stored = lookFrom(saved ? saved.value : await read($, appearance))
  await saveSetting($, lookKeyNow(), lookFrom(apply(stored)))
  await update($, appearance, look => lookFrom(apply(lookFrom(look))))
}

async function resetLook($: EngineInterface): Promise<void> {
  await saveSetting($, lookKeyNow(), DEFAULT_LOOK)
  await update($, appearance, () => DEFAULT_LOOK)
}

async function restoreLook($: EngineInterface): Promise<void> {
  const look = await storedLook($)
  if (look && look.value !== undefined) await update($, appearance, () => lookFrom(look.value))
}

async function restoreChoices($: EngineInterface, interactive: boolean): Promise<boolean> {
  await readColorScheme($)
  await restoreLook($)
  if (!interactive || choicesOf(await latest($)).restored) return false
  const model = await $.store.get(MODEL_KEY).catch(() => undefined)
  const effort = await $.store.get(EFFORT_KEY).catch(() => undefined)
  const mainEffort = await $.store.get(MAIN_EFFORT_KEY).catch(() => undefined)
  const logFilter = await $.store.get(LOG_FILTER_KEY).catch(() => undefined)
  const costLimit = await $.store.get(COST_LIMIT_KEY).catch(() => undefined)
  await change($, s => restoredChoices(s, familyFrom(model), effortFrom(effort), effortFrom(mainEffort), logSourceFrom(logFilter), limitFrom(costLimit)))
  return true
}

async function chooseModel($: EngineInterface, target: string, family: string | undefined): Promise<void> {
  const now = await clock($)
  await change($, t => chosen(t, target, family, now))
  if (target === NEW_AGENTS) await saveSetting($, MODEL_KEY, familyFrom(family) ?? null)
}

async function chooseEffort($: EngineInterface, target: string, effort: string | undefined): Promise<void> {
  const now = await clock($)
  await change($, t => effortChosen(t, target, effort, now))
  if (target === NEW_AGENTS) await saveSetting($, EFFORT_KEY, effortFrom(effort) ?? null)
  if (target === MAIN) await saveSetting($, MAIN_EFFORT_KEY, effortFrom(effort) ?? null)
}

async function chooseLogFilter($: EngineInterface, source: string): Promise<void> {
  const next = await change($, t => logFiltered(t, source))
  await saveSetting($, LOG_FILTER_KEY, logSourceFrom(next.logFilter) ?? null)
}

function noteQuestion(turn: number, text: string): void {
  questions.set(turn, text.slice(0, QUESTION_LIMIT))
  while (questions.size > QUESTIONS_KEPT) {
    const oldest = questions.keys().next().value
    if (oldest === undefined) break
    questions.delete(oldest)
  }
}

async function catchUp($: EngineInterface, now: number, keep: number): Promise<void> {
  const list = await $.agent.list().catch(() => [])
  for (const entry of list) seen.add(entry.id)
  await change($, s => trimmed(windowsNoted(spent(synced(adopted(s, list, now), list, now), list), list), keep))
}

async function recordSpend($: EngineInterface): Promise<void> {
  const list = await $.agent.list().catch(() => [])
  const now = await clock($)
  await change($, s => lifeSigns(windowsNoted(spent(s, list), list), list, now))
}

async function windowRead($: EngineInterface, agentId: string): Promise<void> {
  const s = await latest($)
  if (!lacksWindow(s, agentId)) return
  const mark = `${agentId}|${s.agents.find(n => n.id === agentId)?.model ?? ''}`
  if (askedWindows.has(mark)) return
  askedWindows.add(mark)
  const list = await $.agent.list().catch(() => [])
  await change($, t => windowsNoted(t, list))
}

async function cacheNoted($: EngineInterface, reading: CacheReading | undefined): Promise<void> {
  const cache = cacheFrom(reading)
  await change($, s => withCache(s, cache))
  await cacheTimed($, cache?.expiresAt)
}

async function cacheTimed($: EngineInterface, expiresAt: number | undefined): Promise<void> {
  const now = await clock($)
  cacheTimer?.cancel()
  cacheTimer = undefined
  if (expiresAt === undefined) return
  const left = expiresAt - now
  if (left <= 0) return
  try {
    cacheTimer = $.clock.after(Math.min(left, CACHE_BEAT_MS) + 1, () => {
      void cacheTicked($).catch(() => undefined)
    })
  } catch {
    cacheTimer = undefined
  }
}

async function cacheTicked($: EngineInterface): Promise<void> {
  await redraw($)
  const { cache } = (await latest($)).main
  await cacheTimed($, cache?.expiresAt)
}

async function cacheRead($: EngineInterface): Promise<void> {
  const usage = await $.session.usage().catch(() => undefined)
  if (usage) await cacheNoted($, usage.promptCache)
}

async function thresholdRead($: EngineInterface): Promise<void> {
  const usage = await $.session.usage({ breakdown: 'summary' })
  const parts = usage.context.breakdown
  await change($, s => withCompactAt(s, parts?.isAutoCompactEnabled ? parts.autoCompactThreshold : undefined))
}

async function compactedRead($: EngineInterface): Promise<number | undefined> {
  const { context } = await $.session.usage({ breakdown: 'summary' })
  const size = context.tokens ?? context.breakdown?.totalTokens
  await change($, s => compacted(s, size))
  return size
}

async function compactStart($: EngineInterface): Promise<void> {
  if (isCompacting) return
  isCompacting = true
  const w = wordsFor(lang)
  try {
    const before = (await latest($)).main.contextTokens
    await redraw($)
    const done = await $.session.compact()
    const size = (tokens: number | undefined) => (tokens ? fmtAmount(tokens, w.decimal) : '')
    const left = done.skip === undefined ? await compactedRead($).catch(() => undefined) : undefined
    $.ui.toast(done.skip === undefined ? w.compactDone(size(before), size(left)) : w.compactSkipped(done.skip))
  } catch {
    $.ui.toast(w.compactSkipped(''))
  } finally {
    isCompacting = false
    await redraw($)
  }
}

async function monoRead($: EngineInterface): Promise<void> {
  const { version } = await $.session.version()
  hasMono = !isNewer(MONO_FROM, version.replace(/[^\d.].*$/, ''))
}

async function redraw($: EngineInterface): Promise<void> {
  await update($, introBeat, n => (n + 1) % 1_000_000).catch(() => undefined)
}

function localViewNow(): LocalView {
  return { choice: localChoice, tally: localCount, picks: picksOf(localFound), searched: localSearched, searching: localSearching, busy: localBusy, open: localOpen, ...(localError ? { error: localError } : {}) }
}

async function localApply($: EngineInterface): Promise<void> {
  localUse = setupOf(localChoice)
  const model = localChoice.model
  if (!model || (localChoice.mode === 'off' && !localRegistered)) return
  const added = await $.tool.register({ name: LOCAL_TOOL, description: localDescriptionFor(model, localChoice.mode), inputSchema: LOCAL_SCHEMA, isDeferred: false }).catch(() => undefined)
  if (added) localRegistered = true
  else localUse = undefined
}

async function localSave($: EngineInterface): Promise<void> {
  await saveSetting($, LOCAL_KEY, choiceOf(localChoice, undefined))
  await localApply($)
  await redraw($)
}

async function localSearch($: EngineInterface): Promise<void> {
  localSearching = true
  await redraw($)
  const found: LocalFound[] = []
  for (const url of candidatesOf(localChoice, localOptionUrl)) {
    const setup = localSetup('probe', url)
    if (!setup) continue
    const reply = await $.http.fetch(`${setup.url}/models`, { method: 'GET' }).catch(() => undefined)
    const models = reply?.ok ? modelsOf(reply.text) : []
    if (models.length) found.push({ url: setup.url, models })
  }
  localFound = found
  localSearched = true
  localSearching = false
  await redraw($)
}

async function localAct($: EngineInterface, what: string): Promise<void> {
  const w = wordsFor(lang)
  if (what === 'search') {
    localOpen = true
    await localSearch($)
  } else if (what === 'open') {
    localOpen = !localOpen
    if (localOpen && !localSearched) await localSearch($)
    else await redraw($)
  } else if (what === 'mode') {
    if (!localChoice.model) {
      localOpen = true
      await redraw($)
      return
    }
    localChoice = { ...localChoice, mode: nextMode(localChoice.mode) }
    $.ui.toast(w.localModeToast(w.localModes[localChoice.mode]))
    await localSave($)
  } else if (what === 'guide') {
    await $.ui.copy({ text: LOCAL_GUIDE_URL }).catch(() => undefined)
    $.ui.toast(w.localGuideToast(LOCAL_GUIDE_URL))
  } else if (what === 'setup') {
    const filled = await $.prompt.fill({ text: w.localSetupPrompt }).catch(() => undefined)
    $.ui.toast(filled?.isFilled ? w.peerNoteFilled : w.writeNoPrompt)
  }
}

async function localPicked($: EngineInterface, index: number): Promise<void> {
  const pick = picksOf(localFound)[index]
  if (!pick) return
  localChoice = { model: pick.model, url: pick.url, mode: localChoice.mode === 'off' ? 'ask' : localChoice.mode }
  localOpen = false
  localError = undefined
  $.ui.toast(wordsFor(lang).localChosenToast(pick.model, wordsFor(lang).localModes[localChoice.mode]))
  await localSave($)
}

async function peerStart($: EngineInterface, formerId: string | undefined): Promise<void> {
  const id = await $.session.id()
  const root = await $.session.root().catch(() => '')
  if (formerId && formerId !== id) await $.store.delete(peerKey(formerId)).catch(() => undefined)
  const now = await clock($)
  const since = await $.session.usage().then(usage => usage.startedAt).catch(() => 0)
  selfPeer = withStatus({ id, folder: folderOf(root), ...(since ? { since } : {}), rootKey: pathMark(resolvedPath(root, '')), running: 0, at: now, changed: [], notes: [] }, selfWaits)
  toldPeers.clear()
  toldWaits.clear()
  await peerTick($)
  peerBeat?.cancel()
  peerLook?.cancel()
  try {
    peerLook = $.clock.every(PEER_LOOK_MS, () => {
      void peerRefresh($).catch(() => undefined)
    })
    peerBeat = $.clock.every(PEER_BEAT_MS, () => {
      void peerTick($).catch(() => undefined)
    })
  } catch {
    peerLook = undefined
    peerBeat = undefined
  }
}

async function peerRenamed($: EngineInterface): Promise<void> {
  const id = await $.session.id()
  const former = selfPeer?.id
  if (!selfPeer || !former || former === id) return
  selfPeer = { ...selfPeer, id }
  await $.store.delete(peerKey(former))
}

async function peerTick($: EngineInterface): Promise<void> {
  await peerRenamed($).catch(() => undefined)
  await gitNoted($)
  await recordSpend($).catch(() => undefined)
  await remindUser($).catch(() => undefined)
  await peerPublish($, true)
  await peerRefresh($)
}

async function gitNoted($: EngineInterface): Promise<void> {
  if (!selfPeer) return
  const head = await $.process.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], { timeoutMs: 5000 }).catch(() => undefined)
  const status = await $.process.run(['git', '--no-optional-locks', 'status', '--porcelain'], { timeoutMs: 5000 }).catch(() => undefined)
  const { branch: _branch, dirty: _dirty, ...rest } = selfPeer
  selfPeer = {
    ...rest,
    ...(head?.exitCode === 0 && head.stdout.trim() ? { branch: head.stdout.trim() } : {}),
    ...(status?.exitCode === 0 ? { dirty: status.stdout.split('\n').filter(line => line.trim() !== '').length } : {}),
  }
}

async function peerPublish($: EngineInterface, force: boolean): Promise<void> {
  if (!selfPeer) return
  const now = await clock($)
  if (!force && now - peerPublishedAt < 5000) return
  const s = await latest($).catch(() => undefined)
  const { costUsd: _cost, ...rest } = selfPeer
  selfPeer = { ...rest, at: now, running: s ? counts(s).running : 0, ...(s?.main.costUsd !== undefined ? { costUsd: s.main.costUsd } : {}) }
  peerPublishedAt = now
  await $.store.set(peerKey(selfPeer.id), selfPeer).catch(() => undefined)
}

async function peerRefresh($: EngineInterface): Promise<void> {
  if (!selfPeer) return
  const own = peerKey(selfPeer.id)
  const keys = (await $.store.keys().catch(() => [] as string[])).filter(key => isPeerKey(key) && key !== own)
  const now = await clock($)
  const found: Peer[] = []
  for (const key of keys) {
    const peer = peerOf(await $.store.get(key).catch(() => undefined))
    if (isForgotten(peer, now)) {
      await $.store.delete(key).catch(() => undefined)
      continue
    }
    if (peer && isOpen(peer, now)) found.push(peer)
  }
  peers = found
  const w = wordsFor(lang)
  for (const clash of crossClashes(selfPeer, peers, now)) {
    const mark = `clash|${clash.id}|${clash.name}`
    if (toldPeers.has(mark)) continue
    toldPeers.add(mark)
    $.ui.toast(w.peerClashToast(clash.name, clash.folder))
  }
  const waiting = waitingPeers(peers, now)
  for (const id of [...toldWaits.keys()]) if (!waiting.some(p => p.id === id)) toldWaits.delete(id)
  for (const peer of waiting) {
    if (!peer.waits || toldWaits.get(peer.id) === peer.waits) continue
    toldWaits.set(peer.id, peer.waits)
    $.ui.toast(w.peerWaitToast(peer.folder, w.waitsFor[peer.waits]))
  }
  const fresh = peerNews(selfPeer, peers, droppedNotes, now).filter(news => !toldPeers.has(news.mark))
  for (const news of fresh) toldPeers.add(news.mark)
  for (const folder of new Set(fresh.map(news => news.folder))) {
    const mine = fresh.filter(news => news.folder === folder)
    $.ui.toast(mine.length === 1 ? w.peerNoteToast(folder, mine[0]?.name ?? '') : w.peerNotesToast(folder, mine.length))
  }
  await update($, introBeat, n => (n + 1) % 1_000_000).catch(() => undefined)
}

async function peerChanged($: EngineInterface, path: string): Promise<void> {
  if (!selfPeer) return
  const cwd = await $.session.cwd().catch(() => '')
  const whole = resolvedPath(path, cwd)
  const now = await clock($)
  const name = fileNameOf({ file_path: path }) ?? whole
  selfPeer = changeNoted(selfPeer, { key: pathMark(whole), name, at: now }, isMarkdown(whole) ? { path: whole, name, at: now } : undefined)
  await peerPublish($, true)
  await peerRefresh($)
}

function peerViewNow(now: number): PeerView | undefined {
  return selfPeer ? { self: selfPeer, others: peers, clashes: crossClashes(selfPeer, peers, now), news: peerNews(selfPeer, peers, droppedNotes, now) } : undefined
}

function peerNewsNow(now: number): PeerNews[] {
  return selfPeer ? peerNews(selfPeer, peers, droppedNotes, now) : []
}

async function peerNoteTaken($: EngineInterface, mark: string): Promise<void> {
  const news = peerNewsNow(await clock($)).find(n => pathMark(n.mark) === mark)
  if (!news) return
  const w = wordsFor(lang)
  const filled = await $.prompt.fill({ text: w.peerNotePrompt(news.folder, news.path) }).catch(() => undefined)
  droppedNotes.add(news.mark)
  $.ui.toast(filled?.isFilled ? w.peerNoteFilled : w.writeNoPrompt)
  await update($, introBeat, n => (n + 1) % 1_000_000).catch(() => undefined)
}

async function peerNoteDropped($: EngineInterface, mark: string): Promise<void> {
  const news = peerNewsNow(await clock($)).find(n => pathMark(n.mark) === mark)
  if (!news) return
  droppedNotes.add(news.mark)
  await update($, introBeat, n => (n + 1) % 1_000_000).catch(() => undefined)
}

type Found = { task?: string; answer?: string; denied?: boolean }

function handedBack(uses: unknown): string | undefined {
  if (!Array.isArray(uses)) return undefined
  for (const use of [...uses].reverse()) {
    const { tool, input } = use as { tool?: unknown; input?: { message?: unknown } }
    if (tool === HANDBACK && typeof input?.message === 'string' && input.message.trim() !== '') return input.message
  }
  return undefined
}

function summarize(rows: unknown): Found {
  if (!Array.isArray(rows)) return { denied: true }
  const messages = rows.filter(
    (m): m is { role: string; text: string } => typeof m === 'object' && m !== null && typeof m.text === 'string',
  )
  const task = messages.find(m => m.role === 'user' && m.text.trim() !== '')?.text
  let answer: string | undefined
  for (const m of [...messages].reverse()) {
    const handed = handedBack((m as { toolUses?: unknown }).toolUses)
    if (handed !== undefined) {
      answer = handed
      break
    }
    if (m.role === 'assistant' && m.text.trim() !== '') {
      answer = m.text
      break
    }
  }
  return { task, answer }
}

async function openDetail($: EngineInterface, agentId: string): Promise<void> {
  const s = await change($, t => detailOpened(t, agentId))
  if (s.detail?.agentId !== agentId || s.detail.state !== 'loading') return
  const rows = await $.session.messages({ agentId }).catch(() => undefined)
  await change($, t => detailLoaded(t, agentId, summarize(rows)))
}

async function loadReport($: EngineInterface, agentId: string | undefined): Promise<void> {
  if (!agentId) return
  reportRequest += 1
  const request = reportRequest
  await update($, reportTexts, shown => ({ [agentId]: shown[agentId] ?? { agentId, state: 'loading' as const } }))
  const rows = await $.session.messages({ agentId }).catch(() => undefined)
  if (request !== reportRequest) return
  await update($, reportTexts, shown => (shown[agentId] ? { [agentId]: reportLoaded(agentId, summarize(rows)) } : shown))
}

async function ensureReport($: EngineInterface, s: AgentTreeState): Promise<void> {
  if (tabOf(s) !== 'reports') return
  const agentId = reportAgent(s)
  if (!agentId) return
  const shown = await read($, reportTexts)
  if (!shown[agentId]) await loadReport($, agentId)
}

async function appendRow($: EngineInterface, text: string, agentId?: string): Promise<boolean> {
  const row = { message: { type: 'user' as const, content: [{ type: 'text' as const, text }] }, ...(agentId ? { agentId } : {}) }
  const kept = await $.session.append(row).then(
    result => (result as { deny?: string }).deny === undefined,
    () => false,
  )
  if (kept) delivered.add(agentId ?? MAIN)
  return kept
}

async function sayTo($: EngineInterface, agentId: string, text: string): Promise<boolean> {
  if (!text.trim()) return false
  const w = wordsFor(lang)
  const current = await latest($)
  const node = current.agents.find(n => n.id === agentId)
  if (!node) {
    $.ui.status(w.correctionFailedStatus)
    return false
  }
  const before = current.corrections?.[agentId]
  const now = await clock($)
  if (node.status === 'running' && isStopping(current, agentId)) {
    await change($, t => correctionFailed(t, { agentId, text, before }, now))
    $.ui.status(w.correctionFailedStatus)
    return false
  }
  const keptStop = current.stopWake?.[agentId]
  await change($, t => wakeStopDropped(t, agentId)).catch(() => undefined)
  const framed = codeMode ? w.correctionFrameCode(text) : w.correctionFrame(text, HANDBACK)
  const running = node.status === 'running'
  if (!running) {
    await remember($, agentId, framed)
    await change($, t => correctionSent(t, { agentId, text, via: 'send', recount: false }, now))
  }
  const sent = await $.session.send({ to: { agentId }, text: framed }).catch(() => undefined)
  if (!sent?.isDelivered) {
    if (!running) await unremember($, agentId, framed)
    await change($, t => wakeStopRestored(t, agentId, keptStop)).catch(() => undefined)
    await change($, t => correctionFailed(t, { agentId, text, before }, now))
    $.ui.status(w.correctionFailedStatus)
    return false
  }
  if (running) await remember($, agentId, framed)
  const marked = await change($, t => (running ? correctionSent(t, { agentId, text, via: 'send' }, now) : correctionCounted(t, agentId)))
  const ended = running ? marked.agents.find(n => n.id === agentId)?.status : undefined
  if (ended === 'failed' || ended === 'stopped') {
    await forget($, agentId)
    await change($, t => correctionFailed(t, { agentId, text, count: marked.corrections?.[agentId]?.count }, now))
    $.ui.status(w.correctionFailedStatus)
    return false
  }
  const note = w.mainNote(`${typeLabel(node.type)} · ${node.description}`, text)
  await appendRow($, note)
  const parent = node.parentId ? (await latest($)).agents.find(n => n.id === node.parentId) : undefined
  if (parent?.status === 'running') await appendRow($, note, parent.id)
  return true
}

const WRITE_PREFIX = /^\/agent-tree\s+(?:an|to|say)\s+\S+\s?/i

async function startWrite($: EngineInterface, agentId: string): Promise<void> {
  const s = await latest($)
  const node = s.agents.find(n => n.id === agentId)
  if (!node) return
  const w = wordsFor(lang)
  const box = await $.prompt.read().catch(() => ({ text: '', cursor: 0 }))
  const text = `/${COMMAND} ${w.writeWord} ${shortId(s, agentId)} ${box.text.replace(WRITE_PREFIX, '')}`
  const filled = await $.prompt.fill({ text }).catch(() => undefined)
  $.ui.toast(filled?.isFilled ? w.writeHint(`${typeLabel(node.type)} · ${node.description}`) : w.writeNoPrompt)
}

async function fastHeld($: EngineInterface): Promise<boolean | undefined> {
  const rows = await $.config.list()
  const value = rows.find(row => row.key === 'fast')?.value
  return typeof value === 'boolean' ? value : undefined
}

async function readFast($: EngineInterface): Promise<void> {
  const held = await fastHeld($)
  await change($, s => withFast(s, held))
}

async function fastSettled($: EngineInterface, wanted: boolean): Promise<boolean> {
  for (let i = 0; i < 8; i++) {
    const held = await fastHeld($).catch(() => undefined)
    if (held === wanted) return true
    await $.clock.sleep(250).catch(() => undefined)
  }
  return false
}

async function toggleFast($: EngineInterface): Promise<void> {
  const wanted = (await latest($)).main.fast !== true
  const ran = await $.command.run({ command: 'fast', args: wanted ? 'on' : 'off' }).then(
    () => true,
    () => false,
  )
  if (!ran) {
    $.ui.toast(wordsFor(lang).fastUnavailable)
    return
  }
  if (!(await fastSettled($, wanted))) $.ui.toast(wordsFor(lang).fastUnchanged)
  await readFast($)
}

async function mainModelsHeld($: EngineInterface): Promise<MainModels | undefined> {
  const rows = await $.config.list()
  return mainModelsFrom(rows.find(row => row.key === 'model'))
}

async function readMainModels($: EngineInterface): Promise<void> {
  const held = await mainModelsHeld($)
  await change($, s => withMainModels(s, held))
  if (!held || (await latest($)).main.model !== undefined) return
  const model = await $.session.model().catch(() => undefined)
  await change($, s => (s.main.model === undefined ? withMainModel(s, typeof model === 'string' ? model : undefined) : s))
}

async function mainModelSettled($: EngineInterface, wanted: string): Promise<void> {
  for (let i = 0; i < 8; i++) {
    const held = await mainModelsHeld($).catch(() => undefined)
    if (held?.held === wanted) return
    await $.clock.sleep(250).catch(() => undefined)
  }
}

async function chooseMainModel($: EngineInterface, family: string | undefined): Promise<void> {
  await change($, t => closed(t))
  const wanted = family ?? MENU_DEFAULT
  const ran = await $.command.run({ command: 'model', args: wanted }).then(
    () => true,
    () => false,
  )
  if (!ran) {
    $.ui.toast(wordsFor(lang).mainModelUnavailable)
    return
  }
  await mainModelSettled($, wanted)
  await readMainModels($)
  const model = await $.session.model().catch(() => undefined)
  await change($, s => withMainModel(s, typeof model === 'string' ? model : undefined))
  await thresholdRead($).catch(() => undefined)
}

async function settleUnread($: EngineInterface, s: AgentTreeState, agentId: string, now: number, stopAsked: boolean): Promise<void> {
  const texts = (await read($, unreadTexts))[agentId] ?? []
  const waiting = pendingCorrection(s, agentId)
  const node = s.agents.find(n => n.id === agentId)
  if (waiting && node?.status === 'done' && texts.length && !stopAsked) return
  await forget($, agentId)
  if (!waiting || !node) return
  const w = wordsFor(lang)
  await change($, t => correctionFailed(t, { agentId, text: waiting.text, count: waiting.count }, now))
  $.ui.status(w.correctionFailedStatus)
  const lost = w.mainNoteLost(`${typeLabel(node.type)} · ${node.description}`)
  await appendRow($, lost)
  const parent = node.parentId ? (await latest($)).agents.find(n => n.id === node.parentId) : undefined
  if (parent?.status === 'running') await appendRow($, lost, parent.id)
}

function actionsFor($: EngineInterface): TreeActions {
  const ignore = () => undefined
  return {
    select: target => void change($, t => selectionToggled(t, target)).catch(ignore),
    pick: target => void change($, t => pickerOpened(t, target)).catch(ignore),
    choose: (target, family) => void (target === MAIN ? chooseMainModel($, family) : chooseModel($, target, family)).catch(ignore),
    effort: (target, effort) => void chooseEffort($, target, effort).catch(ignore),
    close: () => void change($, t => closed(t)).catch(ignore),
    detail: agentId => void openDetail($, agentId).catch(ignore),
    stop: agentId => {
      void forget($, agentId)
        .then(() => clock($))
        .then(now => change($, t => stopRequested(t, agentId, now)))
        .catch(ignore)
    },
    write: agentId => void startWrite($, agentId).catch(ignore),
    nudge: agentId => void nudgeAgent($, agentId).catch(ignore),
    cap: usd => void chooseCostLimit($, usd).catch(ignore),
    part: part => void togglePart($, part).catch(ignore),
    fast: () => void toggleFast($).catch(ignore),
    starOff: () => void starAskEnd($).catch(ignore),
    noteTake: mark => void peerNoteTaken($, mark).catch(ignore),
    local: what => void localAct($, what).catch(ignore),
    localPick: index => void localPicked($, index).catch(ignore),
    compact: () => void compactStart($).catch(ignore),
    noteDrop: mark => void peerNoteDropped($, mark).catch(ignore),
    deselect: () => void change($, t => deselected(t)).catch(ignore),
    look: () => void change($, t => (t.lookOpen ? closed(t) : lookOpened(t))).catch(ignore),
    restyle: (row, id) => void applyLook($, row, id).catch(ignore),
    restyleDefault: () => void resetLook($).catch(ignore),
    logFilter: source => void chooseLogFilter($, source).catch(ignore),
    logOpen: turn => void change($, t => logToggled(t, turn)).catch(ignore),
    tab: id => {
      void clock($)
        .then(now => change($, t => tabChosen(t, id, now)))
        .then(t => (id === 'reports' ? loadReport($, reportAgent(t)) : undefined))
        .catch(ignore)
    },
    report: agentId => {
      void clock($)
        .then(now => change($, t => reportPinned(t, agentId, now)))
        .then(t => (tabOf(t) === 'reports' && reportAgent(t) === agentId ? loadReport($, agentId) : undefined))
        .catch(ignore)
    },
  }
}

async function nextTip($: EngineInterface): Promise<number | undefined> {
  const stored = Number((await $.store.get(TIP_KEY).catch(() => undefined)) ?? 0)
  const shown = Number.isInteger(stored) && stored >= 0 ? stored : 0
  await $.store.set(TIP_KEY, shown + 1).catch(() => undefined)
  return shown
}

async function starAskDue($: EngineInterface): Promise<boolean> {
  const stored = await $.store.get(STAR_ASK_KEY).catch(() => undefined)
  if (stored === 'off') return false
  const starts = Number(stored ?? 0)
  const count = Number.isInteger(starts) && starts >= 0 ? starts + 1 : 1
  await $.store.set(STAR_ASK_KEY, count).catch(() => undefined)
  starAskClosable = count > STAR_ASK_FIRST
  return count <= STAR_ASK_FIRST || count % STAR_ASK_EVERY === 0
}

async function starAskEnd($: EngineInterface): Promise<void> {
  starAsk = false
  await $.store.set(STAR_ASK_KEY, 'off').catch(() => undefined)
  await update($, introBeat, n => (n + 1) % 1_000_000)
}

async function starDue($: EngineInterface): Promise<boolean> {
  const starts = Number((await $.store.get(STAR_KEY).catch(() => undefined)) ?? 0)
  if (!Number.isFinite(starts) || starts >= 2) return false
  await $.store.set(STAR_KEY, starts + 1).catch(() => undefined)
  return starts + 1 === 2
}

async function offSwitch($: EngineInterface, name: string): Promise<string | undefined> {
  switch (name) {
    case 'DO_NOT_TRACK':
      return $.env.get('DO_NOT_TRACK').catch(() => undefined)
    case 'DISABLE_AUTOUPDATER':
      return $.env.get('DISABLE_AUTOUPDATER').catch(() => undefined)
    case 'DISABLE_UPDATES':
      return $.env.get('DISABLE_UPDATES').catch(() => undefined)
    case 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':
      return $.env.get('CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC').catch(() => undefined)
    default:
      return undefined
  }
}

function hostOf($: EngineInterface): UpdateHost {
  return {
    env: name => offSwitch($, name),
    load: () => $.store.get(UPDATE_KEY).catch(() => undefined),
    save: value => $.store.set(UPDATE_KEY, value).catch(() => undefined),
    listPlugins: () =>
      $.process.run(['claude', 'plugin', 'list', '--json'], { timeoutMs: 30_000 })
        .then(result => (result.exitCode === 0 ? result.stdout : undefined))
        .catch(() => undefined),
    fetchLatest: () =>
      $.http.fetch('https://raw.githubusercontent.com/MikeGT4/agent-tree/main/.claude-plugin/plugin.json', { method: 'GET' })
        .catch(() => undefined),
    install: () =>
      $.process.run(['claude', 'plugin', 'update', 'agent-tree'], { timeoutMs: 120_000 })
        .then(result => ({ exitCode: result.exitCode, stdout: result.stdout }))
        .catch(() => undefined),
  }
}

async function announceUpdate($: EngineInterface, enabled: boolean): Promise<void> {
  const outcome = await checkForUpdate(hostOf($), enabled, await clock($))
  const w = wordsFor(lang)
  if (outcome.kind === 'installed') $.ui.toast(w.updateInstalled(outcome.version))
  if (outcome.kind === 'failed') $.ui.toast(w.updateFailed(outcome.version, outcome.command))
}

export const register: Register = (on, options) => {
  const columns = paneColumns(options.columns)
  const keep = agentLimit(options.maxAgents)
  const openOnStart = options.openOnStart === true
  animate = options.animate !== false
  introOn = options.intro !== false
  const tipsOn = options.tips !== false
  const localWanted = localSetup(options.localModel, options.localUrl)
  brakesLoops = options.loopBrake !== false
  remindMinutes = typeof options.remindAfter === 'number' && options.remindAfter >= 0 ? options.remindAfter : REMIND_MINUTES
  lang = resolveLang(options.language, undefined)

  on('session.start', async ($, e, next) => {
    const formerId = carried?.sessionId
    carried = undefined
    handing = undefined
    generation += 1
    isCompacting = false
    delivered.clear()
    seen.clear()
    starting.clear()
    standing.clear()
    changers.clear()
    cautioned.clear()
    asking.clear()
    hasUser = e.isInteractive !== false
    const result = await next(e)
    codeMode = codeModeOf(await toolNames($)) || (await latest($).catch(() => undefined))?.codeMode === true
    await change($, s => codeModeSeen(s, codeMode)).catch(() => undefined)
    if (options.language !== 'de' && options.language !== 'en') {
      lang = resolveLang(options.language, await $.settings.read({ key: 'language' }).catch(() => undefined))
    }
    await $.command
      .register({ name: COMMAND, description: wordsFor(lang).commandDescription, argumentHint: wordsFor(lang).commandHint, immediate: true })
      .catch(() => undefined)
    const restored = await restoreChoices($, e.isInteractive !== false).catch(() => false)
    const saved = restored ? choicesOf(await latest($)) : undefined
    if (saved && (saved.newAgents || saved.newEffort)) {
      const w = wordsFor(lang)
      $.ui.toast(w.savedChoice(`${familyOr(saved.newAgents, w.standard)}${saved.newEffort ? ` · ${effortLabel(saved.newEffort)}` : ''}`))
    }
    if (saved?.mainEffort) $.ui.toast(wordsFor(lang).savedMainEffort(effortLabel(saved.mainEffort)))
    const usage = await $.session.usage().catch(() => undefined)
    if (usage) await change($, s => withLimits(s, limitsFrom(usage.rateLimits))).catch(() => undefined)
    if (usage) await cacheNoted($, usage.promptCache).catch(() => undefined)
    await monoRead($).catch(() => undefined)
    await thresholdRead($).catch(() => undefined)
    await readFast($).catch(() => undefined)
    await readMainModels($).catch(() => undefined)
    await catchUp($, await clock($), keep).catch(() => undefined)
    if (e.isInteractive !== false) await prepareNotice($).catch(() => undefined)
    tip = tipsOn && e.isInteractive !== false ? await nextTip($).catch(() => undefined) : undefined
    starAsk = e.isInteractive !== false ? await starAskDue($).catch(() => false) : false
    if (e.isInteractive !== false) void peerStart($, formerId).catch(() => undefined)
    localRegistered = false
    localOptionUrl = typeof options.localUrl === 'string' ? options.localUrl : undefined
    localChoice = choiceOf(await $.store.get(LOCAL_KEY).catch(() => undefined), localWanted)
    await localApply($).catch(() => undefined)
    if (e.isInteractive !== false) void localSearch($).catch(() => undefined)
    await maybeStartIntro($, e.isInteractive !== false).catch(() => undefined)
    if (!introTicker) await startNotice($, await clock($))
    if (openOnStart) await $.ui.open({ id: PANE, title: TITLE, columns, rows: INLINE_ROWS }).catch(() => undefined)
    if (e.isInteractive !== false) {
      if (await starDue($)) $.ui.toast(wordsFor(lang).starHint)
      void announceUpdate($, options.autoUpdate !== false).catch(() => undefined)
    }
    return result
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    await takeOver($).catch(() => undefined)
    const w = wordsFor(lang)
    const said = /^(?:an|to|say)\s+(\S+)(?:\s+([\s\S]*))?$/i.exec(e.args.trim())
    if (said) {
      const node = agentByPrefix(await latest($), said[1] ?? '')
      if (!node) return { text: w.writeUnknown(said[1] ?? '') }
      const label = `${typeLabel(node.type)} · ${node.description}`
      const message = (said[2] ?? '').trim()
      if (!message) return { text: w.writeEmpty(label) }
      return { text: (await sayTo($, node.id, message)) ? w.writeSent(label) : w.writeFailed(label) }
    }
    const arg = e.args.trim().toLowerCase()
    if (arg === 'stop' || arg === 'close') {
      await $.ui.close({ id: PANE }).catch(() => undefined)
      return { text: w.closedText }
    }
    const [word = '', ...names] = arg.split(/\s+/)
    const choice = lookChoice(word, names.join(' '))
    if (choice) {
      const row = choice.row
      const id = choice.id
      const choices = (LOOK_OPTIONS[row] as readonly string[]).map(option => lookOptionLabel(w, row, option)).join(', ')
      if (!id) return { text: w.lookUnknown(names.join(' '), w.lookRow[row], choices) }
      await applyLook($, row, id)
      return { text: w.lookSet(w.lookRow[row], lookOptionLabel(w, row, id)) }
    }
    if ((word === 'aussehen' || word === 'look') && /^(?:zurück|zurueck|reset|standard|default)$/i.test(names.join(' '))) {
      await resetLook($)
      return { text: w.lookResetDone }
    }
    if (arg === 'intro') {
      await replayIntro($)
      await $.ui.open({ id: PANE, title: TITLE, columns, rows: INLINE_ROWS }).catch(() => undefined)
      return { text: w.introPlaying }
    }
    const now = await clock($)
    if (arg === 'clear') {
      const alive = runningIds(await latest($))
      await change($, s => withContextOf(withCache(freshTree(s, now), s.main.cache), s))
      questions.clear()
      await update($, unreadTexts, texts => withoutTexts(texts, id => !alive.has(id)))
      return { text: w.cleared }
    }
    if (arg) return { text: w.commandUnknown(e.args.trim()) }
    await catchUp($, now, keep)
    const opened = await $.ui.open({ id: PANE, title: TITLE, focus: true, columns, rows: INLINE_ROWS }).catch((err: unknown) => ({ isPlaced: false, reason: String(err) }))
    if (!opened.isPlaced) return { text: w.notOpened('reason' in opened && opened.reason ? String(opened.reason) : '') }
    const s = await latest($)
    return { text: w.opened(s.agents.length) }
  }).catch(() => ({ text: wordsFor(lang).commandFailed }))

  on('turn.start', async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    const result = await next(e)
    const now = await clock($)
    await change($, s => {
      const started = turnStarted(s, { text: e.text, agentId: e.agentId }, now)
      if (!e.agentId && started.main.turn > s.main.turn) noteQuestion(started.main.turn, e.text)
      return started
    }).catch(() => undefined)
    if (!e.agentId) await readFast($).catch(() => undefined)
    if (!e.agentId) await thresholdRead($).catch(() => undefined)
    if (!e.agentId) await readMainModels($).catch(() => undefined)
    if (!e.agentId) await readColorScheme($).catch(() => undefined)
    if (!e.agentId) await restoreLook($).catch(() => undefined)
    return result
  })

  on('turn.step', async function* ($, e, next) {
    await takeOver($).catch(() => undefined)
    const agentId = e.agentId
    const fed = delivered.delete(agentId ?? MAIN)
    const earlier = agentId !== undefined || e.effort !== undefined ? await latest($).catch(() => undefined) : undefined
    const wokenAt = agentId && earlier && wakeStopKnown(earlier, agentId) ? await clock($) : undefined
    const before = agentId && wokenAt !== undefined ? await change($, s => stopRevived(s, agentId, wokenAt)).catch(() => earlier) : earlier
    if (agentId && before && isStopping(before, agentId)) {
      const report = wordsFor(lang).stopAnswer(before.agents.find(n => n.id === agentId)?.toolCount ?? 0)
      const first = !wasStopSent(before, agentId)
      if (first) await change($, s => stopSent(s, agentId)).catch(() => undefined)
      const handsBack = first && !codeMode
      const stopReason = handsBack ? ('tool_use' as const) : ('end_turn' as const)
      yield { kind: 'text' as const, index: 0, text: report }
      if (handsBack) {
        yield { kind: 'tool' as const, index: 1, id: handbackId(), name: HANDBACK }
        yield { kind: 'input' as const, index: 1, json: JSON.stringify({ message: report }) }
      }
      yield { kind: 'stop' as const, stopReason, usage: null }
      return {
        turnId: e.turnId,
        index: e.index,
        answer: report,
        toolUses: handsBack ? [{ name: HANDBACK, input: { message: report } }] : [],
        stopReason,
        usage: null,
      }
    }
    if (agentId && before && before.agents.some(n => n.id === agentId && n.status !== 'running')) {
      const wokenNow = await clock($)
      await change($, s => turnStarted(s, { text: '', agentId }, wokenNow)).catch(() => undefined)
    }
    const carriesInput = e.index === 0 || fed || Boolean(agentId && before && pendingCorrection(before, agentId))
    if (agentId && before && pendingCorrection(before, agentId)) {
      const readAt = await clock($)
      await forget($, agentId).catch(() => undefined)
      await change($, s => correctionRead(s, agentId, readAt)).catch(() => undefined)
    }
    const family = before && e.agentId ? choicesOf(before).agents[e.agentId] : undefined
    const model = before && family ? stepModelFor(before, family) : undefined
    const unrecorded = agentId !== undefined && before !== undefined && !before.agents.some(n => n.id === agentId)
    const fallback = agentId === undefined ? undefined : starting.has(agentId) ? starting.get(agentId) : unrecorded && !seen.has(agentId) && spawning > 0 ? choicesOf(before as AgentTreeState).newEffort : undefined
    const effort =
      before && agentId && (e.effort !== undefined || model !== undefined)
        ? stepEffortFor(before, agentId, fallback)
        : before && !agentId && e.effort !== undefined
          ? mainStepEffort(before)
          : undefined
    const known = agentId ? before?.agents.find(n => n.id === agentId)?.effort : before?.main.effort
    const sent = effort ?? e.effort
    const applies = carriesInput || typeof sent === 'number'
    if (applies && sent !== undefined) standing.set(agentId ?? MAIN, sent)
    else if (applies) standing.delete(agentId ?? MAIN)
    const shownEffort = applies ? sent : known === undefined ? (standing.get(agentId ?? MAIN) ?? e.effort) : undefined
    const changed = model !== undefined || (effort !== undefined && effort !== e.effort)
    const result = yield* next(changed ? { ...e, ...(model ? { model } : {}), ...(effort ? { effort } : {}) } : e)
    const isCut = result.stopReason === 'max_tokens' || result.stopReason === 'model_context_window_exceeded'
    if (agentId) await change($, s => cutNoted(s, agentId, isCut)).catch(() => undefined)
    const usage = result.usage
    const contextTokens = usage
      ? usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens
      : undefined
    const now = await clock($)
    const used = (result.toolUses ?? []).map(use => use.name)
    if (!codeMode && used.includes(CODE_TOOL)) {
      codeMode = true
      await change($, s => codeModeSeen(s, true)).catch(() => undefined)
    }
    if (agentId && codeMode && used.includes(CODE_TOOL)) await change($, s => codeBlocksRan(s, agentId, used, now)).catch(() => undefined)
    await change($, s =>
      stepped(
        s,
        {
          agentId: e.agentId,
          answer: result.answer,
          model: usage?.model ?? model ?? e.model,
          effort: shownEffort,
          effortless: e.index === 0 && effort === undefined && e.effort === undefined,
          contextTokens,
        },
        now,
      ),
    ).catch(() => undefined)
    if (agentId) await windowRead($, agentId).catch(() => undefined)
    else await cacheRead($).catch(() => undefined)
    return result
  })

  on('agent.spawn', async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    if (introTicker) await endIntro($).catch(() => undefined)
    const choices = choicesOf(await latest($))
    const family = choices.newAgents
    if (e.resume) seen.add(e.resume.agentId)
    const input = family && !e.model && !e.fork && !e.resume ? { ...e, model: family } : e
    spawning += 1
    let result: Awaited<ReturnType<typeof next>>
    try {
      result = await next(input)
    } finally {
      spawning -= 1
    }
    const agentId = result.agentId
    if (agentId) {
      const pin = e.resume ? undefined : choices.newEffort
      seen.add(agentId)
      starting.set(agentId, pin)
      const now = await clock($)
      let written = true
      try {
        const grown = await change($, s =>
          trimmed(
            spawned(
              s,
              {
                agentId,
                parentAgentId: e.parentAgentId,
                agentType: e.subagentType,
                description: e.description,
                prompt: e.prompt,
                model: result.model,
                background: e.background,
                fork: e.fork,
                workflowRunId: e.workflow?.runId || undefined,
                effort: pin,
              },
              now,
            ),
            keep,
          ),
        )
        await ensureReport($, grown).catch(() => undefined)
      } catch {
        written = false
      }
      if (written) starting.delete(agentId)
    }
    return result
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    const agentId = e.agentId
    const input = e as unknown as Record<string, unknown>
    const kind = toolKind(String(e.tool))
    const path = kind === 'change' ? pathOf(input) : undefined
    if (!agentId) {
      const held = path ? await clashHold($, MAIN, path).catch(() => undefined) : undefined
      if (held) return { deny: held }
      const result = await next(e)
      if (path && succeeded(result)) await noteChange($, MAIN, path).catch(() => undefined)
      if (path && succeeded(result)) await peerChanged($, path).catch(() => undefined)
      return result
    }
    const stopping = stoppingIds.has(agentId)
    if (!stopping && codeMode) {
      const ended = (await latest($)).agents.find(n => n.id === agentId)
      if (ended?.status === 'stopped') return { deny: wordsFor(lang).stopAnswer(ended.toolCount) }
    }
    if (stopping) {
      if (String(e.tool) !== HANDBACK) {
        const current = await latest($)
        return { deny: wordsFor(lang).stopAnswer(current.agents.find(n => n.id === agentId)?.toolCount ?? 0) }
      }
      if (stopSentIds.has(agentId)) return next(e)
      const own = await next(e)
      if (!succeeded(own)) return own
      const outranAt = await clock($)
      const handed = toolLabel(String(e.tool), input)
      await change($, s =>
        toolRan(
          stopOutran(stopKeptForWake(stopCancelled(s, agentId), agentId, pendingCorrection(s, agentId) !== undefined, outranAt), agentId),
          { agentId, label: handed, kind },
          outranAt,
        ),
      ).catch(() => undefined)
      return own
    }
    if (!stopping && String(e.tool) === HANDBACK) {
      const waiting = pendingCorrection(await latest($), agentId)
      if (waiting && !waiting.held) {
        await change($, s => correctionHeld(s, agentId)).catch(() => undefined)
        return { deny: wordsFor(lang).correctionWaiting(HANDBACK) }
      }
    }
    const held = path ? await clashHold($, agentId, path).catch(() => undefined) : undefined
    if (held) return { deny: held }
    const sign = callMark(input)
    const paused = String(e.tool) === HANDBACK ? undefined : await brakeHold($, agentId, sign).catch(() => undefined)
    if (paused) return { deny: paused }
    if (String(e.tool) === HANDBACK && typeof input.message === 'string') handedTexts.set(agentId, input.message)
    const label = toolLabel(String(e.tool), input)
    const file = fileNameOf(input)
    const noted = (async () => {
      const known = (await latest($)).agents.some(n => n.id === agentId)
      if (!known) return
      const now = await clock($)
      await change($, s => toolStarted(toolRan(s, { agentId, label, kind }, now), agentId, now))
    })().catch(() => undefined)
    const result = await next(e)
    await noted
    const toolEndedAt = await clock($)
    await change($, s => toolEnded(s, agentId, toolEndedAt)).catch(() => undefined)
    const command = String(input.command ?? '')
    const shellCount = kind === 'run' ? await shellNoted($, agentId, command, result).catch(() => 0) : 0
    const isOpaque = kind === 'agent' || String(e.tool) === CODE_TOOL || (String(e.tool).startsWith('mcp__') && !String(e.tool).startsWith('mcp__agent-tree__'))
    if (isOpaque) await change($, s => blindNoted(s, agentId, toolEndedAt)).catch(() => undefined)
    const mayHaveChanged = shellCount > 0 || isOpaque || (kind === 'run' && !leavesFiles(command)) || (kind === 'change' && succeeded(result))
    const run = failureNoted(failing.get(agentId), sign, { failed: callFailed(kind, input, result), changed: mayHaveChanged })
    if (run) failing.set(agentId, run)
    else failing.delete(agentId)
    if (succeeded(result)) {
      const output = kind === 'read' ? (result as { text?: unknown }).text : undefined
      await change($, s => fileNoted(s, agentId, kind, file, typeof output === 'string' ? output : undefined)).catch(() => undefined)
      if (path) await touchedNoted($, agentId, [path]).catch(() => undefined)
      if (path) await noteChange($, agentId, path).catch(() => undefined)
      if (path) await peerChanged($, path).catch(() => undefined)
    }
    return result
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    const result = await next(e)
    const now = await clock($)
    const ended = e.agentId
    const stopAsked = ended !== undefined && stoppingIds.has(ended)
    const outranNow = stopAsked && ended !== undefined && !stopSentIds.has(ended)
    const after = await change($, s => {
      const done = completed(s, { agentId: e.agentId, answer: e.answer, reason: e.reason, isAborted: e.isAborted, durationMs: e.durationMs }, now)
      if (ended === undefined) return done
      const outran = outranNow || wasStopOutrun(s, ended)
      const endedWell = done.agents.find(n => n.id === ended)?.status === 'done'
      return stopKeptForWake(done, ended, outran && endedWell, now)
    }).catch(() => undefined)
    if (e.agentId) failing.delete(e.agentId)
    if (e.agentId) await proofTaken($, e.agentId, e.answer).catch(() => undefined)
    if (e.agentId && after) await settleUnread($, after, e.agentId, now, stopAsked).catch(() => undefined)
    if (e.agentId && (await read($, reportTexts).catch(() => undefined))?.[e.agentId]) await loadReport($, e.agentId).catch(() => undefined)
    if (after) await ensureReport($, after).catch(() => undefined)
    if (!e.agentId) await catchUp($, now, keep).catch(() => undefined)
    if (!e.agentId) await thresholdRead($).catch(() => undefined)
    if (!e.agentId) await peerPublish($, false).catch(() => undefined)
    else await recordSpend($).catch(() => undefined)
    await dropChanger($, e.agentId ?? MAIN).catch(() => undefined)
    return result
  })

  on('tool.run', { tool: /^mcp__agent-tree__local_model$/ }, async ($, e) => {
    const w = wordsFor(lang)
    const ask = localAskOf(e)
    const setup = localUse
    if (!setup) return { deny: w.localOff }
    if (!ask) return { deny: w.localNoPrompt }
    const startedAt = await clock($)
    localBusy = true
    localError = undefined
    await redraw($)
    const reply = await $.http.fetch(`${setup.url}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: localBody(setup, ask) }).catch(() => undefined)
    const answer = reply?.ok ? localAnswerOf(reply.text) : undefined
    const endedAt = await clock($)
    localCount = tallied(localCount, answer, endedAt - startedAt)
    localBusy = false
    const failure = answer ? undefined : w.localFailed(setup.url, reply?.status, localErrorOf(reply?.text))
    localError = failure
    await change($, s => localLogged(s, { model: setup.model, ok: answer ? 1 : 0, tokens: answer?.tokens ?? 0, ms: endedAt - startedAt, ask: ask.prompt.slice(0, 80).replace(/\s+/g, ' ') }, endedAt)).catch(() => undefined)
    await redraw($)
    if (failure) return { deny: failure }
    return { result: answer?.text ?? '' }
  })

  on('session.measure', async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    const result = await next(e)
    if (e.changed.includes('context') || e.changed.includes('cost') || e.changed.includes('rateLimits')) {
      const measuredAt = await clock($)
      const formerWindow = (await latest($).catch(() => undefined))?.main.window
      const limits = limitsFrom(e.rateLimits).map(l => {
        const samples = samplesKept(limitSamples.get(l.kind) ?? [], { at: measuredAt, percent: l.percent })
        limitSamples.set(l.kind, samples)
        const rest = limitRest(samples, measuredAt, l.resetsAt)
        return rest === undefined ? l : { ...l, fullAt: measuredAt + rest, paceAt: samples.at(-1)?.at ?? measuredAt }
      })
      await change($, s =>
        measured(s, {
          tokens: e.context.tokens,
          window: e.context.window,
          percent: e.context.percent,
          costUsd: e.cost?.usd,
          limits,
        }),
      ).catch(() => undefined)
      if (formerWindow !== undefined && formerWindow !== e.context.window) await thresholdRead($).catch(() => undefined)
    }
    if (e.changed.includes('promptCache')) await cacheNoted($, e.promptCache).catch(() => undefined)
    return result
  })

  on('session.*', async ($, e, next) => {
    const result = await next(e)
    if (next.event === 'session.compact' && (e as { trigger?: string }).trigger !== 'precompute') {
      if ((result as { skip?: string }).skip === undefined) $.clock.after(COMPACT_SETTLE_MS, () => void compactedRead($).catch(() => undefined))
    }
    if (next.event !== 'session.state') return result
    const state = e as { status: string; waitingFor?: string }
    const waits = waitOf(state.status, state.waitingFor)
    if (waits === selfWaits) return result
    selfWaits = waits
    isReminded = false
    waitsSince = waits ? await clock($) : undefined
    if (selfPeer) {
      selfPeer = withStatus(selfPeer, waits)
      await peerPublish($, true).catch(() => undefined)
    }
    return result
  }).catch(($, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    if (e.reason !== 'clear' && e.reason !== 'resume') {
      peerBeat?.cancel()
      peerBeat = undefined
      peerLook?.cancel()
      peerLook = undefined
      cacheTimer?.cancel()
      cacheTimer = undefined
      const ended = selfPeer
      selfPeer = undefined
      if (ended) await $.store.delete(peerKey(ended.id)).catch(() => undefined)
      return next(e)
    }
    try {
      return await next(e)
    } finally {
      const ending = carried ?? (await snapshot($))
      if (ending) {
        carried = { ...ending, sessionId: e.sessionId }
        questions.clear()
        handing = undefined
        generation += 1
        delivered.delete(MAIN)
        ticker?.cancel()
        ticker = undefined
        $.ui.status(undefined)
        try {
          $.ui.invalidate('ui.render')
        } catch {}
      }
    }
  })

  on('session.append', { door: ['prompt', 'command', 'delivery', 'note', 'attachment'] }, async ($, e, next) => {
    const kept = await next(e)
    if (isNewInput(e.door, e.message) && (kept as { deny?: string }).deny === undefined) delivered.add(e.agentId ?? MAIN)
    return kept
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Text, Button, Markdown } = elements
    const reports = await read($, reportTexts)
    const draft = carried
    const now = await clock($)
    const stored = await read($, tree)
    const lookInStore = await read($, appearance)
    await read($, introBeat)
    const tick = animate ? await read($, frame) : 0
    const s = draft ? freshTree(draft.tree, now) : stored
    const look = draft ? draft.look : lookInStore
    const app = e.surface === 'terminal' ? undefined : e.props.placement === 'widget' ? ('glance' as const) : ('pane' as const)
    if (introTicker && app && introStartedAt === undefined) void endIntro($).catch(() => undefined)
    if (introTicker && !app) {
      introStartedAt ??= now
      introShown ??= introInfo(s, wordsFor(lang), introModelSetting)
      const palette = PALETTES[look.colors]
      const rows = e.props.scroll?.bodyRows
      const intro = drawIntro(
        { Box, Text, Button } as never,
        e.props.bodyColumns,
        e.props.placement === 'inline' ? Math.min(rows ?? INTRO_INLINE_ROWS, INTRO_INLINE_ROWS) : rows,
        now - introStartedAt,
        { palette, lang, info: introShown, ...(introHoliday ? { holiday: introHoliday, year: introYear } : {}) },
        () => void endIntro($).catch(() => undefined),
      )
      if (intro) return intro
    }
    if (noticeShowing && newsCard && app !== 'glance') {
      noticeStartedAt ??= noticeTicker ? now : now - NOTICE_GROW_MS
      noticeDocked = e.props.placement !== 'inline'
      const card = drawNotice({ Box, Text, Button } as never, e.props.bodyColumns, newsCard, now - noticeStartedAt, { palette: PALETTES[look.colors], animate, words: wordsFor(lang) }, () => void confirmNotice($).catch(() => undefined))
      return app && hasMono ? <Box mono>{card}</Box> : card
    }
    const treeLook = {
      frame: tick,
      animate,
      now,
      lang,
      actions: actionsFor($),
      appearance: look,
      ...(colorScheme ? { colorScheme } : {}),
      reports,
      questions,
      ...(tip !== undefined ? { tip } : {}),
      ...(starAsk ? { starAsk } : {}),
      ...(starAsk && starAskClosable ? { starAskClosable } : {}), local: localViewNow(), ...(peerViewNow(now) ? { peers: peerViewNow(now) } : {}),
      hasMono,
      compacting: isCompacting,
      docked: e.props.placement === 'dock',
      ...(app ? { app } : {}),
    }
    const columns = e.props.bodyColumns
    const rows = e.props.scroll?.bodyRows
    const full = drawTree({ Box, Text, Button, Markdown } as never, s, columns, rows, treeLook)
    if (app || rows === undefined || columns < SCROLLBAR_MIN_COLUMNS) return full
    const fullRows = rowsOf(full, columns)
    if (fullRows <= rows) return full
    const narrow = drawTree({ Box, Text, Button, Markdown } as never, s, columns - 1, rows, treeLook)
    const palette = PALETTES[look.colors]
    return withScrollBar({ Box, Text } as never, narrow, columns - 1, { offset: e.props.scroll?.offset ?? 0, rows, total: rowsOf(narrow, columns - 1) }, { track: palette.dim, thumb: palette.main })
  })

  on('ui.press', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    await takeOver($).catch(() => undefined)
    if (e.element.startsWith('intro:skip')) {
      await endIntro($).catch(() => undefined)
      return { element: e.element }
    }
    if (e.element.startsWith('notice:skip')) {
      await confirmNotice($).catch(() => undefined)
      return { element: e.element }
    }
    return pressKey(actionsFor($), e.element) ? { element: e.element } : next(e)
  })

  on('prompt.edit', async ($, e, next) => {
    const result = await next(e)
    if (introTicker) void endIntro($).catch(() => undefined)
    else if (noticeShowing) void typedOverNotice($).catch(() => undefined)
    return result
  })
}
