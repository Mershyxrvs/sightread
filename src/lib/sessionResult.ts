import type { SessionStats } from './session';
import type { Settings } from './settings';

export interface SessionResult {
  stats: SessionStats;
  settings: Settings;
  totalMs: number;
}
