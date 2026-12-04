// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
export type AgentTreeStatus = 'running' | 'done' | 'failed' | 'stopped'

export type AgentTreePhase = 'idle' | 'planning' | 'delegating' | 'reviewing'

export type AgentTreeNode = {
  id: string
  parentId?: string
  type: string
  description: string
  model?: string
  effort?: string
  effortless?: boolean
  background: boolean
  fork: boolean
  workflowRunId?: string
  status: AgentTreeStatus
  startedAt: number
  endedAt?: number
  contextTokens?: number
  toolCount: number
  lastTool?: string
  tools?: string[]
  read?: string[]
  readTokens?: Record<string, number>
  changed?: string[]
  clash?: { file: string; with: string }
  modelSince?: number
  effortSince?: number
  task?: string
  answer?: string
  answerTokens?: number
  spentTokens?: number
  costUsd?: number
  activeAt?: number
  toolSince?: number
  lastTokenCount?: number
  waiting?: boolean
}

export type AgentTreeStyle = 'line' | 'pixel' | 'braille' | 'hud' | 'ascii'

export type AgentTreeColors = 'original' | 'light' | 'retro' | 'mono'

export type AgentTreeLight = 'standard' | 'white' | 'gold' | 'cyan' | 'magenta'

export type AgentTreePart = 'advisor' | 'local' | 'log' | 'limits'

export type AgentTreeLook = { style: AgentTreeStyle; colors: AgentTreeColors; light: AgentTreeLight; hidden?: AgentTreePart[] }

export type AgentTreeCorrectionState = 'sent' | 'read' | 'failed'

export type AgentTreeCorrection = {
  at: number
  text: string
  via?: 'append' | 'send'
  state: AgentTreeCorrectionState
  readAt?: number
  count: number
  held?: boolean
}

export type AgentTreeAdvisorCall = {
  id: string
  at: number
  durationMs?: number
  agentId?: string
}

export type AgentTreeAdvisor = {
  model?: string
  pending?: string
  total: number
  fromMain: number
  fromAgents: number
  calls: AgentTreeAdvisorCall[]
}

export type AgentTreeLogSource = 'session' | 'main' | 'agent' | 'advisor' | 'local'

export type AgentTreeLogEntry = {
  at: number
  source: AgentTreeLogSource
  kind?: string
  data?: Record<string, string | number>
  text?: string
}

export type AgentTreeMain = {
  active: boolean
  resumed?: boolean
  turn: number
  turnStartedAt?: number
  roundStartedAt?: number
  model?: string
  effort?: string
  effortless?: boolean
  contextTokens?: number
  window?: number
  percent?: number
  returned: number
  returnedTokens: number
  costUsd?: number
  limits?: AgentTreeLimit[]
  fast?: boolean
  modelOffer?: string[]
  modelHeld?: string
}

export type AgentTreeLimit = {
  kind: string
  percent: number
  resetsAt?: string
  fullAt?: number
  paceAt?: number
}

export type AgentTreeOrphanEnd = {
  status: AgentTreeStatus
  at: number
  answerTokens: number
  answer?: string
  durationMs?: number
}

export type AgentTreeChoices = {
  newAgents?: string
  newEffort?: string
  mainEffort?: string
  agents: Record<string, string>
  efforts?: Record<string, string>
  restored?: boolean
  picker?: string
  chosenAt?: Record<string, { kind: 'model' | 'effort'; at: number }>
}

export type AgentTreeDetail = {
  agentId: string
  state: 'loading' | 'ready' | 'denied'
}

export type AgentTreeReport = {
  agentId: string
  state: 'loading' | 'ready' | 'denied'
  task?: string
  answer?: string
}

export type AgentTreeTab = 'tree' | 'reports' | 'files' | 'log' | 'usage' | 'terminals' | 'help'

export type AgentTreeState = {
  startedAt: number
  tab?: AgentTreeTab
  reportsSeen?: number
  reportOf?: string
  logFilter?: AgentTreeLogSource
  logOpen?: number
  choices?: AgentTreeChoices
  detail?: AgentTreeDetail
  stopping?: string[]
  stopSent?: string[]
  stopWake?: Record<string, number>
  stopOutrun?: string[]
  corrections?: Record<string, AgentTreeCorrection>
  lookOpen?: boolean
  selected?: string
  orphans?: Record<string, AgentTreeOrphanEnd>
  codeMode?: boolean
  main: AgentTreeMain
  agents: AgentTreeNode[]
  advisor: AgentTreeAdvisor
  log: AgentTreeLogEntry[]
}

export type AgentTreeCounts = {
  running: number
  done: number
  failed: number
  stopped: number
}

export type AgentTreeGroup =
  | { kind: 'agent'; node: AgentTreeNode }
  | {
      kind: 'workflow'
      runId: string
      size: number
      running: number
      done: number
      failed: number
      stopped: number
      startedAt: number
      lastDescription: string
    }

declare module 'claude-code' {
  interface PluginState {
    'agent-tree': { tree: Shaped<AgentTreeState>; frame: number; look: Shaped<AgentTreeLook>; unread: Record<string, string[]>; reports: Record<string, AgentTreeReport>; intro: boolean; introBeat: number }
  }
}
