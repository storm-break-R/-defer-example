import { EMPTY_STATS_STATE, StatsState } from '../core/chunk-stats.reducer';

export interface ControlsState {
  delayMs: number;
  broken: readonly string[];
  stats: StatsState;
}

/**
 * Reset: clears statistics and the broken set, keeps the delay.
 */
export function resetControls(state: ControlsState): ControlsState {
  return { delayMs: state.delayMs, broken: [], stats: EMPTY_STATS_STATE };
}
