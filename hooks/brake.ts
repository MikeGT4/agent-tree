// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
export const LOOP_TRIES = 3
export const COST_LIMITS = [1, 2, 5, 10] as const
export const REMIND_MINUTES = 5

export type FailureRun = { mark: string; count: number }

const PER_CALL = new Set(['tool_use_id', 'toolUseId', 'agentId', 'description', 'origin', 'turnId'])

export function callMark(input: Record<string, unknown>): string {
  const own = Object.entries(input).filter(([name, value]) => !PER_CALL.has(name) && value !== undefined)
  return JSON.stringify(own.sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function failureNoted(run: FailureRun | undefined, mark: string, outcome: { failed: boolean; changed: boolean }): FailureRun | undefined {
  if (outcome.failed) return { mark, count: run?.mark === mark ? run.count + 1 : 1 }
  return outcome.changed || run?.mark === mark ? undefined : run
}

export function isLoop(run: FailureRun | undefined, mark: string): boolean {
  return run !== undefined && run.mark === mark && run.count >= LOOP_TRIES
}

export function limitFrom(value: unknown): number | undefined {
  return COST_LIMITS.find(limit => limit === value)
}

export function overLimit(usd: number | undefined, limit: number | undefined, granted: number | undefined): boolean {
  return usd !== undefined && limit !== undefined && usd >= (granted ?? limit)
}

export function reminderDue(since: number | undefined, now: number, minutes: number, isTold: boolean): boolean {
  return since !== undefined && !isTold && minutes > 0 && now - since >= minutes * 60_000
}
