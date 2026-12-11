import type { FormatId, TeamId, TimerState } from './i18n';

export const GRACE_SECONDS = 15;
export const REPLY_WARN_SECONDS = 60;

export interface DebateConfig {
  bp: number;
  wT: number;
  wR: number;
  pool: number;
  rep: boolean;
  pd: number; // POI duration
  cd: number; // POI cooldown
  ps: number; // Protected start
  pe: number; // Protected end
}

export const DEFAULT_CONFIG: DebateConfig = {
  bp: 420,
  wT: 480,
  wR: 240,
  pool: 420,
  rep: false,
  pd: 15,
  cd: 15,
  ps: 60,
  pe: 60,
};

export interface SpeakerSlot {
  team: TeamId;
  n?: number;
  reply?: boolean;
  int?: boolean;
  L?: number;
}

export interface SpeechLog {
  i: number;
  secs: number;
  L: number;
}

export function fmtTime(secs: number): string {
  const s = Math.floor(Math.abs(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function parseTime(input: string): number | null {
  const m = input.trim().match(/^(\d+)(?::(\d{1,2}))?$/);
  if (!m) return null;
  return m[2] !== undefined ? Number(m[1]) * 60 + Math.min(59, Number(m[2])) : Number(m[1]) * 60;
}

export function buildQueue(fmt: FormatId, cfg: DebateConfig): SpeakerSlot[] {
  if (fmt === 'bp') {
    return (['og1', 'oo1', 'og2', 'oo2', 'cg1', 'co1', 'cg2', 'co2'] as const).map((code) => ({
      team: code.slice(0, 2) as TeamId,
      n: Number(code[2]),
      L: cfg.bp,
    }));
  }
  if (fmt === 'wsdc') {
    return [
      ...[1, 2, 3].flatMap((n) => [
        { team: 'gov' as TeamId, n, L: cfg.wT },
        { team: 'opp' as TeamId, n, L: cfg.wT },
      ]),
      { team: 'opp', reply: true, L: cfg.wR },
      { team: 'gov', reply: true, L: cfg.wR },
    ];
  }
  const base: SpeakerSlot[] = [1, 2, 3].flatMap((n) => [
    { team: 'gov' as TeamId, n, int: true },
    { team: 'opp' as TeamId, n, int: true },
  ]);
  return cfg.rep ? [...base, { team: 'opp', reply: true, int: true }, { team: 'gov', reply: true, int: true }] : base;
}

export function getTimerState(
  elapsedSec: number,
  limitSec: number,
  isReply: boolean,
  protStart: number,
  protEnd: number,
): TimerState {
  if (elapsedSec >= limitSec + GRACE_SECONDS) return 'over';
  if (elapsedSec >= limitSec) return 'grace';
  if (isReply) return elapsedSec >= limitSec - REPLY_WARN_SECONDS ? 'repFinal' : 'rep';
  if (limitSec <= protStart + protEnd || elapsedSec < protStart) return 'prot';
  if (elapsedSec >= limitSec - protEnd) return 'final';
  return 'open';
}

export function getBellSchedule(
  limitSec: number,
  isReply: boolean,
  protStart: number,
  protEnd: number,
): Array<[number, number]> {
  const middle: Array<[number, number]> = isReply
    ? [[limitSec - REPLY_WARN_SECONDS, 1]]
    : limitSec <= protStart + protEnd
      ? []
      : [
          [protStart, 1],
          [limitSec - protEnd, 1],
        ];
  return [...middle, [limitSec, 2], [limitSec + GRACE_SECONDS, 3]].filter(([sec]) => sec > 0) as Array<[number, number]>;
}
