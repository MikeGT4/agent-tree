// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { Elements } from 'claude-code'

import type { AgentTreeLogEntry, AgentTreeLogSource, AgentTreeNode, AgentTreeReport, AgentTreeState, AgentTreeTab } from '../types'
import { frameEdges, restyleLine, statusColor } from './looks.ts'
import { cacheFacts, cacheTone } from './app.tsx'
import type { Glyphs, Palette } from './looks.ts'
import type { Peer, PeerClash, PeerNews } from './peers.ts'
import { isWaiting, sharesName } from './peers.ts'
import type { LocalView } from './local.ts'
import { EFFORT_LEVELS, pathMark, quietFor, LOG_SOURCES, MAIN, TABS, clashShown, effortLabel, logTarget, clockTime, contextLevel, contextPercent, cut, fmtShortDuration, fmtAmount, modelLabel, resetTime, typeLabel, windowOf } from './model.ts'
import { helpItems, logLine } from './words.ts'
import type { Lang, Words } from './words.ts'
import { VERSION, newsBetween } from './news.ts'

type Ui = Pick<Elements['terminal'], 'Box' | 'Text' | 'Button'> & Partial<Pick<Elements['terminal'], 'Markdown'>>

export type TabName = { id: AgentTreeTab; name: string }

export function tabNames(labels: Record<AgentTreeTab, string>, marks: Partial<Record<AgentTreeTab, string>>): TabName[] {
  return TABS.map(id => ({ id, name: marks[id] ? `${labels[id]} ${marks[id]}` : labels[id] }))
}

export function reiterPad(names: readonly TabName[], width: number): number | undefined {
  return [1, 0].find(pad => 1 + names.reduce((sum, t) => sum + [...t.name].length + 2 * pad + 2, 0) <= width)
}

export function stripLines(names: readonly TabName[], width: number): number {
  let lines = 1
  let used = 0
  for (const t of names) {
    const cell = [...t.name].length + 2
    if (used > 0 && used + 1 + cell > width) {
      lines += 1
      used = cell
    } else {
      used += (used > 0 ? 1 : 0) + cell
    }
  }
  return lines
}

export function tabRows(names: readonly TabName[], width: number, tight: boolean): number {
  return reiterPad(names, width) === undefined ? stripLines(names, width) + (tight ? 0 : 1) : 3
}

export type TabBarInput = {
  names: readonly TabName[]
  tab: AgentTreeTab
  width: number
  tight: boolean
  palette: Palette
  glyphs: Glyphs
  press?: (id: AgentTreeTab) => void
}

export function drawTabBar(ui: Ui, o: TabBarInput) {
  const { Box, Text, Button } = ui
  const press = o.press
  const tint = (active: boolean) => (active ? o.palette.main : o.palette.dim)
  const label = (id: AgentTreeTab, text: string, active: boolean, filled: boolean) => {
    const shown = (
      <Text bold={active} inverse={filled && active} color={tint(active)}>
        {text}
      </Text>
    )
    return press ? (
      <Button key={`tab:${id}`} plain onPress={() => press(id)}>
        {shown}
      </Button>
    ) : (
      <Box key={`tab:${id}`}>{shown}</Box>
    )
  }
  const rule = restyleLine('─', o.glyphs)
  const pad = reiterPad(o.names, o.width)
  if (pad === undefined) {
    return (
      <Box key="tabs" flexDirection="column" width={o.width}>
        <Box key="tab-strip" flexDirection="row" flexWrap="wrap" columnGap={1} width={o.width}>
          {o.names.map(t => label(t.id, ` ${t.name} `, t.id === o.tab, true))}
        </Box>
        {o.tight ? null : <Text color={o.palette.dim}>{rule.repeat(Math.max(1, o.width - 2))}</Text>}
      </Box>
    )
  }
  const cells = o.names.map(t => ({ id: t.id, active: t.id === o.tab, text: `${' '.repeat(pad)}${t.name}${' '.repeat(pad)}` }))
  const used = 1 + cells.reduce((sum, c) => sum + [...c.text].length + 2, 0)
  return (
    <Box key="tabs" flexDirection="column" width={o.width}>
      <Box key="tab-tops" flexDirection="row" width={o.width}>
        <Text wrap="truncate-end">
          {' '}
          {cells.map(c => (
            <Text key={`tab-top:${c.id}`} color={tint(c.active)}>
              {frameEdges(o.glyphs, [...c.text].length + 2).top}
            </Text>
          ))}
        </Text>
      </Box>
      <Box key="tab-labels" flexDirection="row" width={o.width}>
        <Text>{' '}</Text>
        {cells.map(c => (
          <Box key={`tab-cell:${c.id}`} flexDirection="row" flexShrink={0}>
            <Text color={tint(c.active)}>{o.glyphs.frame.l}</Text>
            {label(c.id, c.text, c.active, false)}
            <Text color={tint(c.active)}>{o.glyphs.frame.r}</Text>
          </Box>
        ))}
      </Box>
      <Box key="tab-base" flexDirection="row" width={o.width}>
        <Text wrap="truncate-end" color={o.palette.dim}>
          {rule}
          {cells.map(c =>
            c.active ? (
              <Text key={`tab-open:${c.id}`} color={o.palette.main}>
                {`${restyleLine('┘', o.glyphs)}${' '.repeat([...c.text].length)}${restyleLine('└', o.glyphs)}`}
              </Text>
            ) : (
              `${restyleLine('┴', o.glyphs)}${rule.repeat([...c.text].length)}${restyleLine('┴', o.glyphs)}`
            ),
          )}
          {rule.repeat(Math.max(0, o.width - used))}
        </Text>
      </Box>
    </Box>
  )
}

export type ViewInput = {
  s: AgentTreeState
  width: number
  palette: Palette
  glyphs: Glyphs
  w: Words
  lang: Lang
  docked?: boolean
}

export type HelpInput = ViewInput & { starAsk?: boolean; starOff?: () => void }

export const TAB_AGENTS = 40
export const FILES_BUDGET = 16000
export const FILE_NAME_LIMIT = 48
export const CLASHES_SHOWN = 10

function moreLine(ui: Ui, o: ViewInput, hidden: readonly AgentTreeNode[]) {
  const { Text } = ui
  if (hidden.length === 0) return null
  return <Text color={o.palette.dim}>{o.w.more(hidden.length, hidden.filter(n => n.status === 'running').length)}</Text>
}

export const QUESTION_SHOWN = 1500
export const LOG_QUESTION_INDENT = 17
export const LOG_LINKS = 20
export const LOG_ROW_PREFIX = 19
export const LOG_ROW_ROOM = 30

export type LogInput = ViewInput & {
  filter?: (source: string) => void
  open?: (turn: number) => void
  jump?: (agentId: string) => void
  questions?: ReadonlyMap<number, string>
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function questionTurn(row: AgentTreeLogEntry): number | undefined {
  const turn = row.data?.turn
  return row.source === 'main' && row.kind === 'turn' && typeof turn === 'number' ? turn : undefined
}

function drawLogFilters(ui: Ui, o: LogInput) {
  const { Box, Text, Button } = ui
  const filter = o.filter
  const active = o.s.logFilter
  const cells = [
    { id: 'all', text: capital(o.w.logAll), chosen: !active },
    ...LOG_SOURCES.map(source => ({ id: source, text: capital(o.w.source[source]), chosen: active === source })),
  ]
  const chip = (cell: { id: string; text: string; chosen: boolean }) => {
    const shown = (
      <Text bold={cell.chosen} inverse={cell.chosen} color={cell.chosen ? o.palette.main : o.palette.dim}>
        {` ${cell.text} `}
      </Text>
    )
    return filter ? (
      <Button key={`logfilter:${cell.id}`} plain onPress={() => filter(cell.id)}>
        {shown}
      </Button>
    ) : (
      <Box key={`logfilter:${cell.id}`}>{shown}</Box>
    )
  }
  const inner = cells.reduce((sum, c) => sum + [...c.text].length + 2, 0) + cells.length - 1
  if (inner + 2 > o.width) {
    return (
      <Box key="log-filters" flexDirection="row" flexWrap="wrap" columnGap={1} width={o.width}>
        {cells.map(chip)}
      </Box>
    )
  }
  const edges = frameEdges(o.glyphs, inner + 2)
  const divider = restyleLine('│', o.glyphs)
  return (
    <Box key="log-filters" flexDirection="column" width={o.width}>
      <Box key="log-filter-top">
        <Text color={o.palette.dim}>{edges.top}</Text>
      </Box>
      <Box key="log-filter-row" flexDirection="row">
        <Text color={o.palette.dim}>{o.glyphs.frame.l}</Text>
        {cells.map((cell, i) => (
          <Box key={`log-filter-cell:${cell.id}`} flexDirection="row" flexShrink={0}>
            {i ? <Text color={o.palette.dim}>{divider}</Text> : null}
            {chip(cell)}
          </Box>
        ))}
        <Text color={o.palette.dim}>{o.glyphs.frame.r}</Text>
      </Box>
      <Box key="log-filter-bottom">
        <Text color={o.palette.dim}>{edges.bottom}</Text>
      </Box>
    </Box>
  )
}

function drawQuestion(ui: Ui, o: LogInput, question: string) {
  const { Box, Text } = ui
  const indent = o.width >= LOG_QUESTION_INDENT + 24 ? LOG_QUESTION_INDENT : 0
  const boxWidth = Math.max(8, o.width - indent)
  const total = [...question].length
  const shown = total > QUESTION_SHOWN ? `${cut(question, QUESTION_SHOWN - 1)}…` : question
  const body = [
    <Text key="log-question-text" wrap="wrap">
      {shown}
    </Text>,
    total > QUESTION_SHOWN ? (
      <Text key="log-question-size" color={o.palette.dim}>
        {o.w.logQuestionSize(total)}
      </Text>
    ) : null,
  ]
  if (o.glyphs.border) {
    return (
      <Box key="log-question" marginLeft={indent} width={boxWidth} flexDirection="column" borderStyle={o.glyphs.border} borderColor={o.palette.main} paddingX={1}>
        {body}
      </Box>
    )
  }
  const edges = frameEdges(o.glyphs, boxWidth)
  return (
    <Box key="log-question" marginLeft={indent} width={boxWidth} flexDirection="column">
      <Text color={o.palette.main}>{edges.top}</Text>
      <Box key="log-question-body" flexDirection="column" paddingX={1}>
        {body}
      </Box>
      <Text color={o.palette.main}>{edges.bottom}</Text>
    </Box>
  )
}

export function drawLog(ui: Ui, o: LogInput) {
  const { Box, Text, Button } = ui
  const active = o.s.logFilter
  const rows = [...o.s.log].reverse().filter(row => !active || row.source === active)
  const sourceColor = (source: AgentTreeLogSource) => (source === 'session' ? o.palette.dim : source === 'local' ? o.palette.done : o.palette[source])
  let links = 0
  const drawRow = (row: AgentTreeLogEntry, i: number) => {
    const linked = links < LOG_LINKS
    const turn = questionTurn(row)
    const question = turn === undefined || !o.open || !linked ? undefined : o.questions?.get(turn)
    const target = o.jump && linked && question === undefined ? logTarget(o.s, row) : undefined
    if (question !== undefined || target !== undefined) links += 1
    const isOpen = question !== undefined && o.s.logOpen === turn
    const marker = question !== undefined ? (isOpen ? '  ⌄' : '  ›') : target !== undefined ? '  ›' : ''
    const said = logLine(row, o.lang)
    const room = o.width - LOG_ROW_PREFIX - [...marker].length
    const text = marker && room >= LOG_ROW_ROOM && [...said].length > room ? `${cut(said, room - 1)}…` : said
    const line = (
      <Text key={`log-row:${i}`} wrap="wrap">
        <Text color={o.palette.dim}>{`${clockTime(row.at)}  `}</Text>
        <Text bold color={sourceColor(row.source)}>
          {o.w.source[row.source].padEnd(9)}
        </Text>
        {text}
        {isOpen ? (
          <Text bold color={o.palette.main}>
            {marker}
          </Text>
        ) : (
          marker
        )}
      </Text>
    )
    if (question !== undefined && turn !== undefined && o.open) {
      const open = o.open
      return [
        <Button key={`logopen:${turn}`} plain onPress={() => open(turn)}>
          {line}
        </Button>,
        isOpen ? drawQuestion(ui, o, question) : null,
      ]
    }
    if (target !== undefined && o.jump) {
      const jump = o.jump
      return [
        <Button key={`logjump:${target}:${i}`} plain onPress={() => jump(target)}>
          {line}
        </Button>,
      ]
    }
    return [line]
  }
  const drawn = rows.flatMap(drawRow)
  return (
    <Box key="log-view" flexDirection="column" width={o.width} marginTop={1}>
      {drawLogFilters(ui, o)}
      <Text key="log-head" color={o.palette.dim} wrap="truncate-end">
        {`${o.w.log} · ${o.w.logEntries(rows.length)} · ${o.w.logOrder}`}
      </Text>
      {links > 0 ? (
        <Text key="log-hint" color={o.palette.dim} wrap="wrap">
          {o.w.logHint}
        </Text>
      ) : null}
      {rows.length === 0 ? (active ? null : <Text color={o.palette.dim}>{o.w.logEmpty}</Text>) : drawn}
    </Box>
  )
}

function shortName(name: string): string {
  return [...name].length > FILE_NAME_LIMIT ? `${cut(name, FILE_NAME_LIMIT - 1)}…` : name
}

export function drawFiles(ui: Ui, o: ViewInput) {
  const { Box, Text } = ui
  const nameOf = (id: string) => (id === MAIN ? o.w.main : (o.s.agents.find(n => n.id === id)?.description ?? id))
  const seen = new Set<string>()
  const clashes: string[] = []
  for (const n of o.s.agents) {
    const clash = clashShown(o.s, n.id)
    if (!clash) continue
    const pair = [n.id, clash.with].sort().join('|')
    const key = `${clash.file}|${pair}`
    if (seen.has(key)) continue
    seen.add(key)
    const [first = n.id, second = clash.with] = pair.split('|')
    clashes.push(`${shortName(clash.file)} · ${nameOf(first)} + ${nameOf(second)}`)
  }
  const everyone = o.s.agents.filter(n => n.changed?.length || n.read?.length)
  const withFiles = everyone.slice(-TAB_AGENTS)
  let budget = FILES_BUDGET
  const fitted = (names: readonly string[] | undefined, tokens?: Record<string, number>): string[] => {
    const kept: string[] = []
    const order = tokens ? [...(names ?? [])].sort((x, y) => (tokens[x] ?? 0) - (tokens[y] ?? 0)) : [...(names ?? [])]
    for (const name of order.reverse()) {
      const estimate = tokens?.[name]
      const text = estimate === undefined ? shortName(name) : `${shortName(name)} ~${fmtAmount(estimate, o.w.decimal)}`
      if (budget < text.length + 3) break
      budget -= text.length + 3
      kept.push(text)
    }
    return kept
  }
  const newestFirst = [...withFiles].reverse()
  const changedOf = new Map(newestFirst.map(n => [n.id, fitted(n.changed)]))
  const readOf = new Map(newestFirst.map(n => [n.id, fitted(n.read, n.readTokens)]))
  const list = (label: string, names: readonly string[] | undefined, kept: readonly string[], tokens?: Record<string, number>) => {
    const total = names?.length ?? 0
    const rest = total - kept.length
    const shown = [...kept, ...(rest > 0 ? [`+${rest}`] : [])]
    const sum = tokens ? Object.values(tokens).reduce((a, b) => a + b, 0) : 0
    return `${label} (${total}${sum ? `, ~${fmtAmount(sum, o.w.decimal)}` : ''})${shown.length ? `: ${shown.join(' · ')}` : ''}`
  }
  return (
    <Box key="files-view" flexDirection="column" width={o.width} marginTop={1}>
      {clashes.length ? (
        <Box key="files-clash" flexDirection="column" width={o.width}>
          <Text bold color={o.palette.warn}>{`⚠ ${o.w.filesClash}`}</Text>
          {clashes.slice(0, CLASHES_SHOWN).map((line, i) => (
            <Text key={`clash:${i}`} color={o.palette.warn} wrap="wrap">
              {line}
            </Text>
          ))}
          {clashes.length > CLASHES_SHOWN ? <Text color={o.palette.warn}>{`+${clashes.length - CLASHES_SHOWN}`}</Text> : null}
        </Box>
      ) : null}
      {withFiles.length === 0 ? (
        <Text color={o.palette.dim}>{o.w.filesNone}</Text>
      ) : (
        withFiles.map((n, i) => (
          <Box key={`files:${n.id}`} flexDirection="column" width={o.width} marginTop={i > 0 || clashes.length ? 1 : 0}>
            <Text bold color={o.palette.agent} wrap="truncate-end">
              {`${typeLabel(n.type)} · ${n.description}`}
            </Text>
            <Text wrap="wrap">{list(o.w.changedFiles, n.changed, changedOf.get(n.id) ?? [])}</Text>
            <Text color={o.palette.dim} wrap="wrap">
              {list(o.w.readFiles, n.read, readOf.get(n.id) ?? [], n.readTokens)}
            </Text>
          </Box>
        ))
      )}
      {moreLine(ui, o, everyone.slice(0, everyone.length - withFiles.length))}
    </Box>
  )
}

export const USAGE_BAR = 5
export const USAGE_INDENT = 1

export function fit(text: string, width: number): string {
  const chars = [...text]
  return chars.length > width ? `${chars.slice(0, width - 1).join('')}…` : text + ' '.repeat(width - chars.length)
}

export function usageRows(s: AgentTreeState): AgentTreeNode[] {
  return [...s.agents].sort((a, b) => (b.contextTokens ?? -1) - (a.contextTokens ?? -1))
}

export type UsageInput = ViewInput & {
  now: number
  limits: readonly { text: string; color: string }[]
  mainLine: string
  compactLine?: string
  local?: LocalView
}

export type UsageGroup = { effort?: string; agents: number; tokens: number; usd?: number; ms: number }

export function usageGroups(s: AgentTreeState, now: number): UsageGroup[] {
  const groups = new Map<string, UsageGroup>()
  for (const n of s.agents) {
    const key = n.effort ?? ''
    const g = groups.get(key) ?? { ...(n.effort ? { effort: n.effort } : {}), agents: 0, tokens: 0, ms: 0 }
    g.agents += 1
    g.tokens += n.spentTokens ?? 0
    if (n.costUsd !== undefined) g.usd = (g.usd ?? 0) + n.costUsd
    g.ms += Math.max(0, (n.endedAt ?? now) - n.startedAt)
    groups.set(key, g)
  }
  const rank = (g: UsageGroup) => (g.effort ? (EFFORT_LEVELS as readonly string[]).indexOf(g.effort) : -1)
  return [...groups.values()].sort((a, b) => rank(b) - rank(a))
}

export function drawUsage(ui: Ui, o: UsageInput) {
  const { Box, Text } = ui
  const sorted = usageRows(o.s)
  const rows = sorted.slice(0, TAB_AGENTS)
  const levelColor = (percent: number | undefined) => {
    const level = percent === undefined ? 'ok' : contextLevel(percent)
    return level === 'alert' ? o.palette.failed : level === 'warn' ? o.palette.warn : o.palette.agent
  }
  const bar = (percent: number) => {
    const filled = Math.max(0, Math.min(USAGE_BAR, Math.round((percent / 100) * USAGE_BAR)))
    return `${o.glyphs.bar.full.repeat(filled)}${o.glyphs.bar.empty.repeat(USAGE_BAR - filled)}`
  }
  const cacheNow = cacheFacts(o.s, o.now, o.w)
  const groups = usageGroups(o.s, o.now)
  const total = groups.reduce<UsageGroup>(
    (sum, g) => ({ agents: sum.agents + g.agents, tokens: sum.tokens + g.tokens, ms: sum.ms + g.ms, ...(g.usd !== undefined || sum.usd !== undefined ? { usd: (sum.usd ?? 0) + (g.usd ?? 0) } : {}) }),
    { agents: 0, tokens: 0, ms: 0 },
  )
  const groupLine = (g: UsageGroup) =>
    [o.w.usageAgents(g.agents), ...(g.tokens > 0 ? [`${fmtAmount(g.tokens, o.w.decimal)} Tokens`] : []), ...(g.usd !== undefined ? [o.w.cost(g.usd)] : []), fmtShortDuration(g.ms)].join(' · ')
  const compactFits = [...`${o.w.main} · ${o.mainLine} · ${o.compactLine ?? ''}`].length <= o.width
  return (
    <Box key="usage-view" flexDirection="column" width={o.width} marginTop={1}>
      {rows.length === 0 ? (
        <Box key="usage-none" marginTop={1}>
          <Text color={o.palette.dim}>{o.w.noAgents}</Text>
        </Box>
      ) : (
        <Box key="usage-table" flexDirection="column" width={o.width} marginTop={1}>
          <Text key="usage-head" color={o.palette.dim} wrap="truncate-end">
            {`${' '.repeat(USAGE_INDENT)}${fit(o.w.model, 11)} ${fit(o.w.usageEffort, 6)} ${fit(o.w.context, 12)} ${fit(o.w.usageTokens, 7)} ${fit(o.w.tools, 9)} ${o.w.duration}`}
          </Text>
          {rows.map(n => {
            const percent = contextPercent(n.contextTokens, windowOf(o.s, n))
            const context =
              percent !== undefined
                ? `${bar(percent)} ${o.w.percent(Math.round(percent))}`
                : n.contextTokens !== undefined
                  ? fmtAmount(n.contextTokens, o.w.decimal)
                  : '·'
            const mark = n.status === 'running' ? (o.glyphs.spinner[0] ?? '·') : o.glyphs.marks[n.status]
            return (
              <Box key={`usage:${n.id}`} flexDirection="column" width={o.width}>
                <Text wrap="truncate-end">
                  <Text color={statusColor(o.palette, n.status)}>{mark}</Text>
                  {` ${n.description} · ${typeLabel(n.type)}`}
                </Text>
                <Text key={`usage-values:${n.id}`} wrap="truncate-end">
                  {`${' '.repeat(USAGE_INDENT)}${fit(modelLabel(n.model) || '·', 11)} ${fit(n.effort ? effortLabel(n.effort) : '·', 6)} `}
                  <Text color={levelColor(percent)}>{fit(context, 12)}</Text>
                  {` ${fit(n.spentTokens ? fmtAmount(n.spentTokens, o.w.decimal) : '·', 7)} ${fit(String(n.toolCount), 9)} `}
                  <Text color={quietFor(n, o.now) !== undefined ? o.palette.warn : undefined}>{fmtShortDuration((n.endedAt ?? o.now) - n.startedAt)}</Text>
                </Text>
              </Box>
            )
          })}
          {moreLine(ui, o, sorted.slice(TAB_AGENTS))}
        </Box>
      )}
      <Box key="usage-summary" flexDirection="column" width={o.width} marginTop={1}>
        <Text bold color={o.palette.main}>
          {o.w.usageSummary}
        </Text>
        {groups.map(g => (
          <Text key={`usage-group:${g.effort ?? '-'}`} wrap="truncate-end">
            <Text bold>{g.effort ? effortLabel(g.effort) : o.w.effortNone}</Text>
            {` · ${groupLine(g)}`}
          </Text>
        ))}
        {groups.length > 1 ? (
          <Text key="usage-group:total" wrap="truncate-end">
            <Text bold>{o.w.usageTotal}</Text>
            {` · ${groupLine(total)}`}
          </Text>
        ) : null}
        <Text key="usage-main" wrap="truncate-end">
          <Text bold color={o.palette.main}>
            {o.w.main}
          </Text>
          {` · ${o.mainLine}${o.compactLine && compactFits ? ` · ${o.compactLine}` : ''}`}
        </Text>
        {o.compactLine && !compactFits ? <Text key="usage-compact" color={o.palette.dim} wrap="truncate-end">{`  ${o.compactLine}`}</Text> : null}
        {o.s.main.cache ? (
          <Text key="usage-cache" wrap="truncate-end">
            <Text bold color={o.palette.cache}>
              {o.w.cache}
            </Text>
            <Text color={cacheTone(cacheNow.kind, o.palette)}>{` · ${cacheNow.words}`}</Text>
            {[cacheNow.size, cacheNow.reason].filter(Boolean).map(part => ` · ${part}`).join('')}
          </Text>
        ) : null}
        {o.limits.map((l, i) => (
          <Text key={`usage-limit:${i}`} color={l.color} wrap="truncate-end">
            {l.text}
          </Text>
        ))}
        {o.local?.choice.model && o.local.choice.mode !== 'off' ? (
          <Text key="usage-local" wrap="truncate-end">
            <Text bold color={o.palette.main}>
              {o.w.localName}
            </Text>
            {` · ${[o.local.choice.model, o.w.localModes[o.local.choice.mode], o.w.localCalls(o.local.tally.calls), ...(o.local.tally.tokens ? [`${fmtAmount(o.local.tally.tokens, o.w.decimal)} Tokens`] : []), ...(o.local.tally.calls ? [fmtShortDuration(o.local.tally.ms)] : []), ...(o.local.tally.failed ? [o.w.localFails(o.local.tally.failed)] : [])].join(' · ')}`}
          </Text>
        ) : (
          <Text key="usage-local" color={o.palette.dim} wrap="wrap">
            {o.w.localHint}
          </Text>
        )}
      </Box>
    </Box>
  )
}

export type PeerView = { self: Peer; others: readonly Peer[]; clashes: readonly PeerClash[]; news: readonly PeerNews[] }

export type TerminalsInput = ViewInput & {
  now: number
  peers?: PeerView
  take?: (mark: string) => void
  drop?: (mark: string) => void
}

function openedAt(since: number, now: number, locale: string): string {
  const time = resetTime('five_hour', new Date(since).toISOString(), locale) ?? clockTime(since)
  if (new Date(since).toDateString() === new Date(now).toDateString()) return time
  try {
    return `${new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(since)}, ${time}`
  } catch {
    return time
  }
}

export function drawTerminals(ui: Ui, o: TerminalsInput) {
  const { Box, Text, Button } = ui
  const view = o.peers
  const line = (p: Peer, here: boolean) => {
    const waits = !here && p.waits && isWaiting(p, o.now) ? o.w.waitsFor[p.waits] : ''
    const open = view ? [view.self, ...view.others] : []
    const name = p.since && sharesName(p, open) ? o.w.peerSince(p.folder, openedAt(p.since, o.now, o.w.locale)) : p.folder
    const parts = [
      ...(p.branch ? [p.branch] : []),
      ...(p.dirty ? [o.w.peerDirty(p.dirty)] : []),
      ...(p.running ? [o.w.peerAgents(p.running)] : []),
      ...(p.costUsd !== undefined ? [o.w.cost(p.costUsd)] : []),
      ...(here ? [] : [o.w.peerAgo(fmtShortDuration(Math.max(0, o.now - p.at)))]),
    ]
    const details = parts.join(' · ')
    const isSplit = [...name, ...waits, ...details].length + (waits ? 6 : 3) > o.width
    return (
      <Box key={`peer:${p.id}`} flexDirection="column" width={o.width}>
        <Text wrap="truncate-end">
          <Text bold color={here ? o.palette.main : o.palette.agent}>
            {name}
          </Text>
          {waits ? <Text bold color={o.palette.warn}>{` · ${waits}`}</Text> : null}
          {details && !isSplit ? ` · ${details}` : ''}
        </Text>
        {details && isSplit ? <Text color={o.palette.dim} wrap="truncate-end">{`  ${details}`}</Text> : null}
      </Box>
    )
  }
  if (!view) {
    return (
      <Box key="terminals-view" flexDirection="column" width={o.width} marginTop={1}>
        <Text color={o.palette.dim}>{o.w.peerNone}</Text>
      </Box>
    )
  }
  return (
    <Box key="terminals-view" flexDirection="column" width={o.width} marginTop={1}>
      <Text bold color={o.palette.main}>
        {o.w.peerHere}
      </Text>
      {line(view.self, true)}
      <Box key="peer-others" flexDirection="column" width={o.width} marginTop={1}>
        <Text bold color={o.palette.main}>
          {o.w.peerOthers}
        </Text>
        {view.others.length === 0 ? <Text color={o.palette.dim}>{o.w.peerNone}</Text> : [...view.others].sort((a, b) => Number(isWaiting(b, o.now)) - Number(isWaiting(a, o.now)) || b.at - a.at).map(p => line(p, false))}
      </Box>
      {view.clashes.length ? (
        <Box key="peer-clashes" flexDirection="column" width={o.width} marginTop={1}>
          <Text bold color={o.palette.warn}>{`⚠ ${o.w.peerClashTitle}`}</Text>
          {view.clashes.map((c, i) => (
            <Text key={`peer-clash:${i}`} color={o.palette.warn} wrap="truncate-end">
              {o.w.peerClashLine(c.name, c.folder)}
            </Text>
          ))}
        </Box>
      ) : null}
      {view.news.length ? (
        <Box key="peer-notes" flexDirection="column" width={o.width} marginTop={1}>
          <Text bold color={o.palette.main}>
            {o.w.peerNotesTitle}
          </Text>
          {view.news.map(n => (
            <Box key={`peer-note:${pathMark(n.mark)}`} flexDirection="row" columnGap={1} width={o.width}>
              <Box key={`peer-note-text:${pathMark(n.mark)}`} flexGrow={1} flexShrink={1}>
                <Text wrap="truncate-end">{`${n.folder} · ${n.name} · ${o.w.peerAgo(fmtShortDuration(Math.max(0, o.now - n.at)))}`}</Text>
              </Box>
              {o.take ? <Button key={`notetake:${pathMark(n.mark)}`} label={o.w.peerTake} onPress={() => o.take?.(pathMark(n.mark))} /> : null}
              {o.drop ? <Button key={`notedrop:${pathMark(n.mark)}`} plain label="×" onPress={() => o.drop?.(pathMark(n.mark))} /> : null}
            </Box>
          ))}
        </Box>
      ) : null}
    </Box>
  )
}

export function drawHelp(ui: Ui, o: HelpInput) {
  const { Box, Text, Button } = ui
  const section = (slot: string, title: string, lines: readonly (string | { text: string; color: string })[]) => (
    <Box key={slot} flexDirection="column" width={o.width} marginTop={1}>
      <Text bold color={o.palette.main}>
        {title}
      </Text>
      {lines.map((line, i) =>
        typeof line === 'string' ? (
          <Text key={`${slot}:${i}`} wrap="wrap">
            {line}
          </Text>
        ) : (
          <Text key={`${slot}:${i}`} wrap="wrap" color={line.color}>
            {line.text}
          </Text>
        ),
      )}
    </Box>
  )
  const glyphLines = [
    { text: `${o.glyphs.spinner[0] ?? ''} ${o.w.status.running}`, color: statusColor(o.palette, 'running') },
    { text: `${o.glyphs.marks.done} ${o.w.status.done}`, color: statusColor(o.palette, 'done') },
    { text: `${o.glyphs.marks.failed} ${o.w.status.failed}`, color: statusColor(o.palette, 'failed') },
    { text: `${o.glyphs.marks.stopped} ${o.w.status.stopped}`, color: statusColor(o.palette, 'stopped') },
    { text: `⚠ ${o.w.filesClash}`, color: o.palette.warn },
  ]
  return (
    <Box key="help-view" flexDirection="column" width={o.width}>
      {section('help-keys', o.w.helpKeys, [...helpItems(o.w, o.s.main.fast !== undefined), o.w.helpCompact])}
      {section('help-control', o.w.helpControl, o.w.helpControlLines)}
      {o.docked ? section('help-size', o.w.helpSize, o.w.helpSizeLines) : null}
      {section('help-version', `${o.w.helpVersion} ${VERSION}`, [...newsBetween(undefined, VERSION, o.lang), o.w.helpCodeMode])}
      {section('help-glyphs', o.w.helpGlyphs, glyphLines)}
      {section('help-commands', o.w.helpCommands, [`/agent-tree ${o.w.commandHint}`])}
      {section('help-guide', o.w.helpGuide, [o.w.guideUrl])}
      {o.starAsk ? (
        <Box key="help-star" flexDirection="column" width={o.width} marginTop={1}>
          <Text key="help-star:text" wrap="wrap" bold color={o.palette.warn}>
            {o.w.starAsk}
          </Text>
          <Text key="help-star:url" wrap="truncate-end" color={o.palette.warn}>
            {o.w.starUrl}
          </Text>
          {o.starOff ? <Button key="star:off" plain label={`× ${o.w.starAskOff}`} onPress={o.starOff} /> : null}
        </Box>
      ) : null}
    </Box>
  )
}

export type ReportsInput = ViewInput & {
  now: number
  agentId?: string
  report?: AgentTreeReport
  pick?: (agentId: string) => void
}

export function drawReports(ui: Ui, o: ReportsInput) {
  const { Box, Text, Button, Markdown } = ui
  const pick = o.pick
  const node = o.s.agents.find(n => n.id === o.agentId)
  if (!node) {
    return (
      <Box key="reports-view" flexDirection="column" width={o.width} marginTop={1}>
        <Text color={o.palette.dim}>{o.w.noAgents}</Text>
      </Box>
    )
  }
  const mark = (n: AgentTreeNode) => (n.status === 'running' ? (o.glyphs.spinner[0] ?? '') : o.glyphs.marks[n.status])
  const recent = o.s.agents.slice(-TAB_AGENTS)
  const chips = recent.some(n => n.id === node.id) ? recent : [node, ...recent.slice(1)]
  const chip = (n: AgentTreeNode) => {
    const chosen = n.id === node.id
    const shown = (
      <Text bold={chosen} inverse={chosen} color={chosen ? o.palette.main : o.palette.dim}>
        {` ${mark(n)} ${[...n.description].slice(0, 24).join('')} `}
      </Text>
    )
    return pick ? (
      <Button key={`report:${n.id}`} plain onPress={() => pick(n.id)}>
        {shown}
      </Button>
    ) : (
      <Box key={`report:${n.id}`}>{shown}</Box>
    )
  }
  const report = o.report?.agentId === node.id ? o.report : undefined
  const task = report?.task ?? node.task
  const answer = report?.answer ?? node.answer
  const note = report?.state === 'denied' ? o.w.noAccess : report?.state === 'ready' ? undefined : o.w.loading
  return (
    <Box key="reports-view" flexDirection="column" width={o.width} marginTop={1}>
      <Box key="report-agents" flexDirection="row" flexWrap="wrap" columnGap={1} width={o.width}>
        {chips.map(chip)}
      </Box>
      {moreLine(ui, o, o.s.agents.filter(n => !chips.includes(n)))}
      <Box key="report-body" flexDirection="column" width={o.width} marginTop={1}>
        <Text bold color={o.palette.agent} wrap="truncate-end">
          {`${typeLabel(node.type)} · ${node.description} · ${modelLabel(node.model) || o.w.model} · ${o.w.status[node.status]} · ${fmtShortDuration((node.endedAt ?? o.now) - node.startedAt)}`}
        </Text>
        {note ? <Text color={o.palette.dim}>{note}</Text> : null}
        <Text color={o.palette.dim}>{o.w.task}</Text>
        <Text wrap="wrap">{task || '?'}</Text>
        <Text color={o.palette.dim}>{node.status === 'running' ? o.w.latest : o.w.reply}</Text>
        {!answer ? <Text color={o.palette.dim}>{o.w.noReply}</Text> : Markdown ? <Markdown key="report-answer" text={answer} /> : <Text wrap="wrap">{answer}</Text>}
      </Box>
    </Box>
  )
}
