// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { Elements, RenderChildren } from 'claude-code'

import type { AgentTreeNode, AgentTreeState, AgentTreeStatus } from '../types'
import type { Palette } from './looks.ts'
import { cacheCause, cacheState, contextLevel, contextPercent, counts, fmtShortDuration, fmtAmount, modelLabel, quietFor, typeLabel, windowOf } from './model.ts'
import type { Peer } from './peers.ts'
import type { TabName } from './tabs.tsx'
import type { Words } from './words.ts'
import type { AgentTreeTab } from '../types'

type Ui = Pick<Elements['terminal'], 'Box' | 'Text' | 'Button'>

export const APP_AGENTS = 40
export const APP_ROOMY = 8
export const GLANCE_AGENTS = 3
const LEVEL_HEIGHT = 0.3
const CARD_BORDER = 'promptBorder'

export const APP_PALETTE: Palette = {
  main: 'claude',
  agent: 'suggestion',
  cache: 'suggestion',
  done: 'success',
  dim: 'inactive',
  failed: 'error',
  warn: 'warning',
}

export type AppInput = {
  s: AgentTreeState
  nodes: readonly AgentTreeNode[]
  now: number
  w: Words
  palette: Palette
  phase: string
  showCache: boolean
  limits: readonly { key: string; label: string; percent: number; color: string }[]
  waiting: readonly Peer[]
  compactNote?: string
  compact?: () => void
  about: (n: AgentTreeNode) => { parent?: string; mark: string; isStopping: boolean; step?: string; proof?: { text: string; isWarning: boolean } }
  select?: (id: string) => void
  pickMain?: () => void
  controls: readonly RenderChildren[]
}

function toneOf(palette: Palette, status: AgentTreeStatus): string {
  return status === 'running' ? palette.agent : status === 'done' ? palette.done : status === 'failed' ? palette.failed : palette.dim
}

function shareTone(palette: Palette, percent: number | undefined): string {
  const level = contextLevel(percent)
  return level === 'alert' ? palette.failed : level === 'warn' ? palette.warn : palette.agent
}

function level(ui: Ui, slot: string, percent: number, color: string) {
  const { Box } = ui
  const filled = Math.round(Math.min(100, Math.max(0, percent)))
  return (
    <Box key={slot} width="100%" height={LEVEL_HEIGHT} backgroundColor={CARD_BORDER}>
      {filled > 0 ? <Box key={`${slot}:fill`} width={`${filled}%`} height={LEVEL_HEIGHT} backgroundColor={color} /> : null}
    </Box>
  )
}

function measure(ui: Ui, slot: string, label: string, value: string, percent: number, color: string, note = '') {
  const { Box, Text } = ui
  return (
    <Box key={slot} flexDirection="column" width="100%">
      <Box key={`${slot}:head`} flexDirection="row" justifyContent="space-between" columnGap={1}>
        <Text size="footnote" color="inactive">{label}</Text>
        <Text size="footnote" tabular color={color}>{value}</Text>
      </Box>
      {level(ui, `${slot}:level`, percent, color)}
      {note ? <Text key={`${slot}:note`} size="footnote" color="inactive" wrap="truncate-end">{note}</Text> : null}
    </Box>
  )
}

export function cacheFacts(s: AgentTreeState, now: number, w: Words): { kind: 'none' | 'warm' | 'soon' | 'cold'; percent: number; words: string; size: string; reason: string } {
  const cache = s.main.cache
  const state = cacheState(cache, now)
  const words = state.kind === 'none' ? w.cacheNone : state.kind === 'cold' ? w.cacheCold : w.cacheWarm(Math.max(1, Math.ceil(state.leftMs / 60_000)))
  const tokens = cache?.recacheTokens ? fmtAmount(cache.recacheTokens, w.decimal) : ''
  const cause = cacheCause(cache)
  return {
    kind: state.kind,
    percent: state.percent,
    words,
    size: tokens ? (state.kind === 'cold' ? w.cacheAgain(tokens) : w.cacheHolds(tokens)) : '',
    reason: cause && cause !== 'expired' ? w.cacheWhy(w.cacheCause[cause]) : '',
  }
}

export function cacheTone(kind: 'none' | 'warm' | 'soon' | 'cold', palette: Palette): string {
  return kind === 'warm' ? palette.done : kind === 'soon' ? palette.warn : palette.dim
}

function cacheMeasure(ui: Ui, o: AppInput) {
  const facts = cacheFacts(o.s, o.now, o.w)
  const tone = facts.kind === 'cold' ? o.palette.warn : cacheTone(facts.kind, o.palette)
  return measure(ui, 'app-cache', o.w.cache, facts.words, facts.percent, tone, [facts.size, facts.reason].filter(Boolean).join(' · '))
}

function countLine(ui: Ui, o: AppInput) {
  const { Text } = ui
  const c = counts({ ...o.s, agents: [...o.nodes] })
  const parts = [
    { key: 'running', text: o.w.running(c.running), color: o.palette.agent, n: c.running },
    { key: 'failed', text: o.w.failedCount(c.failed), color: o.palette.failed, n: c.failed },
    { key: 'done', text: `${c.done} ${o.w.done}`, color: o.palette.done, n: c.done },
    { key: 'stopped', text: `${c.stopped} ${o.w.status.stopped}`, color: o.palette.dim, n: c.stopped },
  ].filter(p => p.n > 0)
  return (
    <Text key="app-counts" size="footnote" tabular wrap="truncate-end">
      {parts.length === 0 ? <Text color={o.palette.dim}>{o.w.noAgents}</Text> : null}
      {parts.map((p, i) => (
        <Text key={`app-count:${p.key}`} color={p.color}>{`${i ? ' · ' : ''}${p.text}`}</Text>
      ))}
    </Text>
  )
}

function agentCard(ui: Ui, o: AppInput, n: AgentTreeNode, roomy: boolean) {
  const { Box, Text, Button } = ui
  const running = n.status === 'running'
  const chosen = o.s.selected === n.id
  const share = running ? contextPercent(n.contextTokens, windowOf(o.s, n)) : undefined
  const tone = toneOf(o.palette, n.status)
  const quiet = quietFor(n, o.now) !== undefined
  const select = o.select
  const { parent, mark, isStopping, step, proof } = o.about(n)
  const state = isStopping ? o.w.stopping : o.w.status[n.status]
  const notes = [isStopping ? o.w.stopping : '', parent ? `↳ ${o.w.under} ${parent}` : '', running ? modelLabel(n.model) : '', running && step ? step : ''].filter(Boolean).join(' · ')
  const title = (
    <Text key="app-agent-title" wrap="truncate-end">
      <Text color={tone}>{'● '}</Text>
      <Text bold={running || chosen} color={chosen ? o.palette.main : undefined}>{typeLabel(n.type)}</Text>
      <Text color="inactive">{`  ${mark ? `${mark} ` : ''}${n.description}`}</Text>
    </Text>
  )
  return (
    <Box key={`ag:${n.id}`} flexDirection="column" width="100%">
      <Box key={`app-row:${n.id}`} flexDirection="row" justifyContent="space-between" columnGap={1} width="100%">
        <Box key={`app-name:${n.id}`} flexGrow={1} flexShrink={1}>
          {select ? (
            <Button key={`select:${n.id}`} plain label={`${state}${mark ? ` ${mark}` : ''} · ${typeLabel(n.type)} · ${n.description}`} onPress={() => select(n.id)}>
              {title}
            </Button>
          ) : (
            title
          )}
        </Box>
        <Box key={`app-figures:${n.id}`} flexDirection="row" columnGap={1} flexShrink={0}>
          {share !== undefined ? <Text size="footnote" tabular color={shareTone(o.palette, share)}>{o.w.percent(share)}</Text> : null}
          <Text size="footnote" tabular color={quiet ? o.palette.warn : 'inactive'}>{fmtShortDuration((n.endedAt ?? o.now) - n.startedAt)}</Text>
        </Box>
      </Box>
      {roomy && running && share !== undefined ? level(ui, `app-level:${n.id}`, share, shareTone(o.palette, share)) : null}
      {proof && (roomy || proof.isWarning) ? <Text key={`app-proof:${n.id}`} size="footnote" color={proof.isWarning ? o.palette.warn : 'inactive'} wrap="truncate-end">{proof.text}</Text> : null}
      {(roomy || isStopping) && notes ? <Text key={`app-notes:${n.id}`} size="footnote" color="inactive" wrap="truncate-end">{notes}</Text> : null}
    </Box>
  )
}

function ordered(nodes: readonly AgentTreeNode[]): AgentTreeNode[] {
  const rank = (n: AgentTreeNode) => (n.status === 'running' ? 0 : n.status === 'failed' ? 1 : 2)
  return [...nodes].sort((a, b) => rank(a) - rank(b) || (a.endedAt !== undefined && b.endedAt !== undefined ? b.endedAt - a.endedAt : a.startedAt - b.startedAt))
}

export function drawAppTree(ui: Ui, o: AppInput) {
  const { Box, Text, Button } = ui
  const { s, w, palette } = o
  const all = ordered(o.nodes)
  const kept = all.slice(0, APP_AGENTS)
  const chosen = all.find(n => n.id === s.selected)
  const shown = chosen && !kept.includes(chosen) ? [...kept.slice(0, -1), chosen] : kept
  const hidden = all.filter(n => !shown.includes(n))
  const title = [modelLabel(s.main.model), s.main.effort].filter(Boolean).join(' · ') || w.main
  const used = s.main.contextTokens !== undefined && s.main.window ? `${fmtAmount(s.main.contextTokens, w.decimal)} / ${fmtAmount(s.main.window, w.decimal)}${s.main.compactAt ? ` · ${w.compactAt(fmtAmount(s.main.compactAt, w.decimal))}` : ''}` : ''
  return (
    <Box key="app-tree" flexDirection="column" rowGap={1} width="100%">
      {o.waiting.map(p => (
        <Text key={`app-wait:${p.id}`} bold color={palette.warn} wrap="truncate-end">
          {`${p.folder} ${w.waitsFor[p.waits ?? 'other']}`}
        </Text>
      ))}
      <Box key="app-main" flexDirection="column" rowGap={1} width="100%" borderStyle="round" borderColor={CARD_BORDER} paddingX={1}>
        <Box key="app-main-head" flexDirection="row" justifyContent="space-between" columnGap={1} width="100%">
          <Box key="app-main-name" flexDirection="column" flexShrink={1}>
            <Text bold size="heading" color={palette.main} wrap="truncate-end">{title}</Text>
            <Text size="footnote" color="inactive" wrap="truncate-end">{[o.phase, s.main.costUsd !== undefined ? w.cost(s.main.costUsd) : ''].filter(Boolean).join(' · ')}</Text>
          </Box>
          {o.pickMain ? <Button key="pick:main" label={w.model} onPress={o.pickMain} /> : null}
        </Box>
        {s.main.percent !== undefined ? measure(ui, 'app-context', w.context, w.percent(s.main.percent), s.main.percent, shareTone(palette, s.main.percent), used) : null}
        {o.showCache ? cacheMeasure(ui, o) : null}
        {o.compactNote ? (
          <Box key="app-compact" flexDirection="row" justifyContent="space-between" columnGap={1} width="100%">
            <Text size="footnote" color={palette.warn}>{o.compactNote}</Text>
            {o.compact ? <Button key="compact:now" label={w.compactNow} onPress={o.compact} /> : null}
          </Box>
        ) : null}
      </Box>
      <Box key="app-agents-head" flexDirection="row" justifyContent="space-between" columnGap={1} width="100%">
        <Text bold>{o.nodes.length ? w.usageAgents(o.nodes.length) : w.agents}</Text>
        {countLine(ui, o)}
      </Box>
      {shown.length ? (
        <Box key="app-agents" flexDirection="column" rowGap={shown.length <= APP_ROOMY ? 1 : 0} width="100%">
          {shown.map(n => agentCard(ui, o, n, shown.length <= APP_ROOMY))}
        </Box>
      ) : null}
      {hidden.length ? <Text key="hidden" size="footnote" color="inactive">{w.more(hidden.length, hidden.filter(n => n.status === 'running').length)}</Text> : null}
      {o.controls.length ? (
        <Box key="app-controls" flexDirection="row" flexWrap="wrap" columnGap={2}>
          {o.controls}
        </Box>
      ) : null}
      {o.limits.length ? (
        <Box key="app-limits" flexDirection="column" width="100%">
          {o.limits.map(l => measure(ui, `app-limit:${l.key}`, l.label, w.percent(Math.round(l.percent)), l.percent, l.color))}
        </Box>
      ) : null}
    </Box>
  )
}

export function drawGlance(ui: Ui, o: AppInput) {
  const { Box, Text } = ui
  const running = ordered(o.nodes).filter(n => n.status === 'running')
  const facts = cacheFacts(o.s, o.now, o.w)
  const waits = o.waiting[0]
  return (
    <Box key="glance" flexDirection="column" width="100%">
      {waits ? <Text key="glance-wait" bold color={o.palette.warn} wrap="truncate-end">{`${waits.folder} ${o.w.waitsFor[waits.waits ?? 'other']}`}</Text> : null}
      <Text key="glance-phase" bold wrap="truncate-end">{o.phase}</Text>
      {countLine(ui, o)}
      {running.slice(0, GLANCE_AGENTS).map(n => (
        <Text key={`glance:${n.id}`} size="footnote" wrap="truncate-end">
          <Text color={o.palette.agent}>{'● '}</Text>
          {n.description || typeLabel(n.type)}
        </Text>
      ))}
      {o.showCache && facts.kind !== 'none' ? (
        <Text key="glance-cache" size="footnote" color={facts.kind === 'cold' ? o.palette.warn : cacheTone(facts.kind, o.palette)} wrap="truncate-end">
          {`${o.w.cache}: ${facts.words}`}
        </Text>
      ) : null}
    </Box>
  )
}

export function drawAppTabs(ui: Ui, names: readonly TabName[], tab: AgentTreeTab, palette: Palette, press?: (id: AgentTreeTab) => void) {
  const { Box, Text, Button } = ui
  return (
    <Box key="tabs" flexDirection="row" flexWrap="wrap" columnGap={2}>
      {names.map(t => {
        const shown = (
          <Text bold={t.id === tab} underline={t.id === tab} color={t.id === tab ? palette.main : 'inactive'}>
            {t.name}
          </Text>
        )
        return press ? (
          <Button key={`tab:${t.id}`} plain label={t.name} onPress={() => press(t.id)}>
            {shown}
          </Button>
        ) : (
          <Box key={`tab:${t.id}`}>{shown}</Box>
        )
      })}
    </Box>
  )
}
