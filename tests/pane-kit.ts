// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { createTree } from '../hooks/model.ts'
import type { AgentTreeState } from '../types'

export const usage = { input_tokens: 2000, output_tokens: 40, cache_read_input_tokens: 30000, cache_creation_input_tokens: 0 }

export const answering = (model: string) => ({ sonnet: 'claude-sonnet-5-5' } as Record<string, string>)[model] ?? model

export type Appended = { agentId?: string; message: { type: string; content: { type: string; text: string }[] } }

export function engine(on: On, listed: unknown[] = [], refuse: { engine?: string; send?: boolean; command?: boolean; lag?: boolean; storeGet?: boolean; onSend?: () => Promise<unknown>; clearResets?: boolean; fillFails?: boolean; denyEdit?: boolean; failEdit?: boolean; denyHandback?: boolean; fast?: boolean; fastFails?: boolean; model?: string; modelOptions?: string[]; modelFails?: boolean; modelLocked?: boolean; codeMode?: boolean; stepTools?: string[]; mainStepTools?: string[]; theme?: string; storeSet?: boolean; answers?: (e: Record<string, unknown>) => unknown; asked?: (question: string) => string | Promise<string>; gone?: string[]; stopReason?: string } = {}, saved: Record<string, unknown> = {}) {
  const status: string[] = []
  const stored: Record<string, unknown> = { ...saved }
  const storeSets: { key: string; value: unknown }[] = []
  const stepEfforts: unknown[] = []
  let storeBroken = false
  on('store.get', (_, e) => {
    if (refuse.storeGet || storeBroken) throw new Error('store')
    return { value: stored[(e as { key: string }).key] } as never
  })
  on('store.set', (_, e) => {
    if (refuse.storeSet) throw new Error('store')
    const { key, value } = e as { key: string; value: unknown }
    stored[key] = value
    storeSets.push({ key, value })
    return { value: undefined } as never
  })
  on('store.keys', () => ({ value: Object.keys(stored) }) as never)
  on('store.delete', (_, e) => {
    delete stored[(e as { key: string }).key]
    return { value: undefined } as never
  })
  on('process.run', (_, e) => {
    const argv = (e as { argv: string[] }).argv
    if (argv[0] !== 'git') throw new Error('nicht erlaubt')
    return { value: { exitCode: 0, stdout: argv[1] === 'rev-parse' ? 'main\n' : ' M a.md\n', stderr: '' } } as never
  })
  const settings: Record<string, unknown> = {}
  const commands: { command: string; args: string }[] = []
  const fills: string[] = []
  const toasts: string[] = []
  on('ui.toast', (_, e) => {
    toasts.push((e as { text: string }).text)
    return { value: undefined } as never
  })
  if (refuse.codeMode !== undefined) {
    const names = refuse.codeMode ? ['Bash', 'Read', 'REPL', 'Poll'] : ['Bash', 'Read']
    on('tool.list', () => ({ value: names.map(name => ({ name, description: name, isMcp: false })) }) as never)
  }
  on('command.list', () =>
    ({ value: [] }) as never,
  )
  const rows: { key: string; label: string; kind: string; value: unknown; options?: string[]; provider: { plugin: string; tier: string }; isLocked: boolean }[] =
    refuse.fast === undefined
      ? []
      : [{ key: 'fast', label: 'Fast mode (Opus 5.5)', kind: 'boolean', value: refuse.fast, provider: { plugin: 'engine', tier: 'core' }, isLocked: false }]
  if (refuse.theme !== undefined) rows.push({ key: 'theme', label: 'Theme', kind: 'choice', value: refuse.theme, options: ['dark', 'light'], provider: { plugin: 'engine', tier: 'core' }, isLocked: false })
  const menuDefault = 'Default (recommended)'
  const modelIds: Record<string, string> = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5', fable: 'claude-fable-5-2' }
  if (refuse.model !== undefined) {
    rows.push({
      key: 'model',
      label: 'Model',
      kind: 'choice',
      value: refuse.model === 'default' ? menuDefault : refuse.model,
      options: refuse.modelOptions ?? ['default', 'sonnet', 'opus', 'haiku', 'fable', 'best', 'sonnet[1m]', 'opus[1m]', 'fable[1m]', 'opusplan'],
      provider: { plugin: 'engine', tier: 'core' },
      isLocked: refuse.modelLocked === true,
    })
    on('session.model', () => {
      const held = String(rows.find(r => r.key === 'model')?.value)
      return { value: modelIds[held] ?? 'claude-opus-5-5' } as never
    })
  }
  on('config.list', () => ({ value: rows.map(row => ({ ...row })) }) as never)
  const focused: string[] = []
  on('ui.focus', (_, e) => {
    focused.push(JSON.stringify(e))
    return {} as never
  })
  let deferred: (() => void) | undefined
  on('settings.read', () => {
    const value = { ...settings }
    const later = deferred
    deferred = undefined
    later?.()
    return { value } as never
  })
  on('command.run', (_, e) => {
    if (refuse.command) throw new Error('refused')
    commands.push({ command: e.command, args: e.args })
    if (e.command === 'fast') {
      const row = rows.find(r => r.key === 'fast')
      if (row && !refuse.fastFails) row.value = e.args === 'on'
      return {} as never
    }
    if (e.command === 'model') {
      const row = rows.find(r => r.key === 'model')
      if (row && !refuse.modelFails) row.value = e.args === 'default' ? menuDefault : e.args
      return {} as never
    }
    const apply = () => {
    }
    if (refuse.lag) deferred = apply
    else apply()
    return { text: 'ok' } as never
  })
  on('prompt.fill', (_, e) => {
    if (refuse.fillFails) throw new Error('kein Feld')
    fills.push((e as { text: string }).text)
    return { isFilled: true } as never
  })
  const appended: Appended[] = []
  const sent: { to: unknown; text: string }[] = []
  on('session.append', async (_, e, next) => {
    const row = e as unknown as Appended
    appended.push(row)
    return next(e)
  })
  on('session.send', async (_, e) => {
    if (refuse.send) return { isDelivered: false, reason: 'gone' } as never
    sent.push(e as never)
    await refuse.onSend?.()
    return { isDelivered: true } as never
  })
  const spawnModels: (string | undefined)[] = []
  const stepModels: string[] = []
  let spawnCount = 0
  on('command.register', () => ({ value: { command: 'agent-tree' } }) as never)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.close', () => ({ value: undefined }) as never)
  on('ui.invalidate', (_, e, next) => next(e))
  on('ui.log', () => ({ value: undefined }) as never)
  on('ui.status', (_, e) => {
    status.push(e.text ?? '')
    return { value: undefined } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  let newSession = false
  const written = new Set<string>()
  const ownKey = (e: unknown) => ((e as { plugin?: string }).plugin === 'agent-tree' ? (e as { key?: string }).key : undefined)
  on('state.get', async (_, e, next) => {
    const key = ownKey(e)
    const real = await next(e)
    return refuse.clearResets && newSession && key && !written.has(key) ? ({ value: { value: undefined, version: 0 } } as never) : real
  })
  let lastTree = createTree(0)
  on('state.set', async (_, e, next) => {
    const key = ownKey(e)
    if (key && newSession) written.add(key)
    const held = (e as { value?: { shape?: string; value?: AgentTreeState } }).value
    if (key === 'tree' && held?.value) lastTree = held.shape !== undefined ? held.value : (held as AgentTreeState)
    return next(e)
  })
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))
  on('fs.exists', (_, e) => ({ value: !(refuse.gone ?? []).includes((e as { path: string }).path) }) as never)
  const notices: string[] = []
  on('ui.notify', (_, e) => {
    notices.push((e as { text: string }).text)
    return { value: { isSent: true, channel: 'terminal_bell' } } as never
  })
  const questionsAsked: string[] = []
  let sessionNumber = 1
  on('session.id', () => ({ value: `s${sessionNumber}` }) as never)
  const sessionReplaced = () => {
    newSession = true
    written.clear()
    sessionNumber += 1
  }
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('agent.list', () => ({ value: listed }) as never)
  on('agent.spawn', async (_, e) => {
    spawnModels.push(e.model)
    spawnCount += 1
    const resumed = (e as { resume?: { agentId: string } }).resume?.agentId
    return { model: 'claude-haiku-4-5-20251001', agentId: resumed ?? `sub-${spawnCount}` }
  })
  on('turn.start', async (_, e) => ({ turnId: e.turnId }))
  on('session.version', () => ({ value: { version: refuse.engine ?? '2.1.355', base: '2.1.355', builtAt: '' } }) as never)
  on('session.*', async (_, e, next) => (next.event === 'session.state' ? { status: (e as { status: string }).status } : next(e)) as never)
  on('turn.complete', async (_, e) => ({ text: e.answer }) as never)
  on('tool.call', async (_, e) => {
    if ((e as { tool?: string }).tool === 'AskUserQuestion') {
      const question = (e as unknown as { questions: { question: string }[] }).questions[0]?.question ?? ''
      questionsAsked.push(question)
      if (!refuse.asked) throw new Error('dismissed')
      const answer = await refuse.asked(question)
      return { result: { questions: [], answers: { [question]: answer } } } as never
    }
    const own = refuse.answers?.(e as never)
    if (own !== undefined) return own as never
    const edit = (e as { tool?: string }).tool === 'Edit'
    if (edit && refuse.denyEdit) return { deny: 'User rejected' } as never
    if (refuse.denyHandback && (e as { tool?: string }).tool === 'SubagentHandback') return { deny: 'Regel' } as never
    if (edit && refuse.failEdit) return { result: 'String to replace not found', isError: true } as never
    return { result: 'ok', text: 'ok' } as never
  })
  on('turn.step', async function* (_, e) {
    stepModels.push(e.model)
    stepEfforts.push(e.effort)
    return {
      turnId: e.turnId,
      index: e.index,
      answer: '',
      toolUses: (e.agentId ? (refuse.stepTools ?? []) : (refuse.mainStepTools ?? [])).map(name => ({ name, input: {} })),
      stopReason: (refuse.stopReason ?? 'end_turn') as 'end_turn',
      usage: { ...usage, model: answering(e.model) },
    }
  })
  const storeGetFails = () => {
    storeBroken = true
  }
  return { notices, questionsAsked, status, spawnModels, stepModels, stepEfforts, appended, sent, storeSets, settings, commands, fills, focused, stored, toasts, rows, storeGetFails, sessionReplaced, tree: () => lastTree }
}

export async function step($: Engine, options: { agentId?: string; chunks?: unknown[]; noEffort?: boolean; model?: string } = {}) {
  const stream = $.turn.step({
    turnId: 't1',
    index: 0,
    model: options.model ?? (options.agentId ? 'claude-haiku-4-5-20251001' : 'claude-opus-5-5'),
    ...(options.noEffort ? {} : { effort: options.agentId ? ('medium' as const) : ('high' as const) }),
    messageCount: 3,
    ...(options.agentId ? { agentId: options.agentId } : {}),
  })
  let read = await stream.next()
  while (!read.done) {
    options.chunks?.push(read.value)
    read = await stream.next()
  }
  return read.value
}

export const pane = (bodyColumns: number, bodyRows = 60) =>
  ({
    plugin: 'agent-tree',
    surface: 'terminal',
    component: 'Pane',
    requestId: 'agent-tree',
    props: {
      title: 'Agent Tree',
      isFocused: false,
      bodyColumns,
      placement: 'dock',
      scroll: { offset: 0, bodyRows },
      view: {},
    },
  }) as const

export const de = { options: { language: 'de', intro: false, tips: false } }

export async function screen(ui: { drawn: () => Promise<unknown> }): Promise<string> {
  return JSON.stringify(await ui.drawn())
}

export type Pressable = { press: (target: { key: string }) => Promise<unknown>; drawn: () => Promise<unknown> }

export async function steer(ui: Pressable, label: string) {
  const target = label.slice(label.indexOf(':') + 1)
  const drawn = JSON.stringify(await ui.drawn())
  if (!drawn.includes(`"key":"${label}"`) && drawn.includes(`"key":"select:${target}"`)) await ui.press({ key: `select:${target}` })
  return ui.press({ key: label })
}

export async function sayCommand($: Engine, text: string, agentId = 'sub-1') {
  return $.command.run({ command: 'agent-tree', args: `an ${agentId} ${text}`, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 200 } } as never)
}

export async function startSession($: Engine) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

export async function oneAgent($: Engine) {
  await startSession($)
  await $.turn.start({ text: 'Prüf das Auth-Modul', turnId: 't1' })
  await step($)
  await $.agent.spawn({ prompt: 'Lies den Code.', description: 'Code lesen', subagentType: 'Explore' } as never)
  await step($, { agentId: 'sub-1' })
  await $.tool.call({ tool: 'Read', file_path: '/x/auth.ts', agentId: 'sub-1' } as never)
}

export async function twoAgents($: Engine) {
  await startSession($)
  await $.turn.start({ text: 'Bau das', turnId: 't1' })
  await step($)
  await $.agent.spawn({ prompt: 'A', description: 'Agent A', subagentType: 'general-purpose' } as never)
  await $.agent.spawn({ prompt: 'B', description: 'Agent B', subagentType: 'general-purpose' } as never)
  await step($, { agentId: 'sub-1' })
  await step($, { agentId: 'sub-2' })
}

export const clashOf = (s: AgentTreeState, id: string) => s.agents.find(n => n.id === id)?.clash

export async function agentWithModel($: Engine, model: string) {
  await startSession($)
  await $.turn.start({ text: 'Bau das', turnId: 't1' })
  await step($)
  await $.session.measure({ context: { window: 200000, tokens: 50000, percent: 25 }, rateLimits: [], cost: { usd: 1.5 }, changed: ['context'] } as never)
  await $.agent.spawn({ prompt: 'A', description: 'Agent A', subagentType: 'general-purpose' } as never)
  await step($, { agentId: 'sub-1', model })
}

export const en = { options: { language: 'en', intro: false, tips: false } }

export const has = (text: string, label: string) => text.includes(`"key":"${label}"`)

export async function agents($: Engine, count: number) {
  await startSession($)
  await $.turn.start({ text: 'Bau das', turnId: 't1' })
  await step($)
  for (let i = 1; i <= count; i++) await $.agent.spawn({ prompt: `P${i}`, description: `Agent ${i}`, subagentType: 'general-purpose' } as never)
  for (let i = 1; i <= count; i++) await step($, { agentId: `sub-${i}` })
}

export async function settled(ui: { redraw: () => Promise<unknown> }) {
  for (let i = 0; i < 4; i++) await ui.redraw()
}
