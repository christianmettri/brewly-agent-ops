import { buildScript } from './script'
import type { ScriptInput, ScriptStep } from './types'

/**
 * Agent backend contract.
 *
 * The demo always uses `scriptedBackend`, which is deterministic and offline.
 * To plug in a model later, implement `AgentBackend` so `build` returns the
 * same step list (including the `merge` gate, the `publish` effect, and the
 * `reply` gate). Read any credential from the environment at runtime.
 * This file does not contain a key and does not call a network.
 */
export interface AgentBackend {
  readonly id: string
  build(input: ScriptInput): ScriptStep[]
}

export const scriptedBackend: AgentBackend = {
  id: 'scripted',
  build: buildScript,
}

export function createBackend(): AgentBackend {
  return scriptedBackend
}
