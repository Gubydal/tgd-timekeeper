import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gavel,
  Hand,
  Home,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  SkipForward,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { I18N, type FormatId, type Lang, type TeamId, type TimerState } from './lib/i18n';
import {
  DEFAULT_CONFIG,
  GRACE_SECONDS,
  REPLY_WARN_SECONDS,
  buildQueue,
  fmtTime,
  getBellSchedule,
  getTimerState,
  parseTime,
  type DebateConfig,
  type SpeechLog,
} from './lib/debate';
import {
  playNextSpeakerSfx,
  playPoiTapSfx,
  playTimerToggleSfx,
  ringCue,
  unlockAudio,
  type BellVoice,
} from './lib/audio';
import {
  DebateGlassCard,
  DebateStageBackdrop,
  GlassPillButton,
  PHASE_BEAM,
  toGlassPhase,
  triggerThemeTransition,
} from './components/GlassStage';
import { LandingPage } from './components/LandingPage';

const STORAGE_KEY = 'tgd_timekeeper_v4';
const SYNC_CHANNEL = 'tgd_timekeeper_sync';

interface PersistedState {
  lang: Lang;
  dark: boolean;
  fmt: FormatId;
  muted: boolean;
  bellVoice: BellVoice;
  uiSfx: boolean;
  cfg: DebateConfig;
  title: string;
  names: Record<string, string>;
  customLen: Record<number, number>;
  idx: number;
  elapsedMs: number;
  logs: SpeechLog[];
  poisAcc: Record<number, number>;
  poisRef: Record<number, number>;
}

interface ProjectorSnapshot {
  lang: Lang;
  dark: boolean;
  fmt: FormatId;
  speakerName: string;
  teamName: string;
  teamId: TeamId | null;
  idx: number;
  total: number;
  elapsedSec: number;
  limitSec: number;
  state: TimerState;
  isPoo: boolean;
  poiPhase: 'poi' | 'cool' | null;
  poiMs: number;
  poiDuration: number;
  isDone: boolean;
  flash: boolean;
  protStart: number;
  protEnd: number;
  isReply: boolean;
}

function loadSaved(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedState>) : {};
  } catch {
    return {};
  }
}

function TimeInput({
  value,
  onChange,
  min = 0,
  max = 5999,
  className = '',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  className?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const parsed = parseTime(draft);
      if (parsed !== null) onChange(Math.min(max, Math.max(min, parsed)));
    }
    setDraft(null);
  };
  return (
    <input
      dir="ltr"
      inputMode="numeric"
      value={draft ?? fmtTime(value)}
      onFocus={(e) => {
        setDraft(fmtTime(value));
        e.target.select();
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      style={{
        borderColor: 'var(--gd-border)',
        backgroundColor: 'var(--gd-surface-chip)',
        color: 'var(--gd-ink)',
      }}
      className={`clock-digits rounded-lg border px-2 py-1 text-center text-sm focus:border-[var(--gd-gold)] focus:outline-none ${className}`}
    />
  );
}

function Stepper({
  label,
  value,
  onChange,
  step = 15,
  min = 0,
  max = 5999,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold tracking-wider text-[var(--gd-muted)] uppercase">{label}</span>
      <div className="flex items-center gap-1.5" dir="ltr">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - step))}
          style={{ borderColor: 'var(--gd-border)', backgroundColor: 'var(--gd-surface-chip)' }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border text-[var(--gd-ink)] hover:border-[var(--gd-gold)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <TimeInput value={value} onChange={onChange} min={min} max={max} className="w-16" />
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + step))}
          style={{ borderColor: 'var(--gd-border)', backgroundColor: 'var(--gd-surface-chip)' }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border text-[var(--gd-ink)] hover:border-[var(--gd-gold)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function EditableText({
  value,
  onChange,
  hint,
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  hint: string;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          onChange(draft.trim());
          setEditing(false);
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        style={{
          borderColor: 'var(--gd-gold)',
          backgroundColor: 'var(--gd-surface-card)',
          color: 'var(--gd-ink)',
        }}
        className={`rounded-lg border px-2.5 py-0.5 focus:outline-none ${className}`}
      />
    );
  }
  return (
    <button
      type="button"
      title={hint}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={`text-start decoration-[var(--gd-gold)] decoration-dotted underline-offset-4 hover:underline ${className}`}
    >
      {value}
    </button>
  );
}

function TeamDot({ team }: { team: TeamId }) {
  const isGov = team === 'og' || team === 'cg' || team === 'gov';
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
        isGov ? 'bg-[#D4AF37] shadow-[0_0_8px_rgba(212,175,55,0.65)]' : 'bg-[#6D120D] ring-1 ring-[#B3A389]'
      }`}
    />
  );
}

function ProjectorView() {
  const [snap, setSnap] = useState<ProjectorSnapshot | null>(null);
  const initialDark = useMemo(() => {
    const t = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('theme') : null;
    if (t === 'light') return false;
    if (t === 'dark') return true;
    return loadSaved().dark ?? true;
  }, []);

  useEffect(() => {
    const ch = new BroadcastChannel(SYNC_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === 'SNAPSHOT') setSnap(e.data.payload);
    };
    ch.postMessage({ type: 'REQUEST_SNAPSHOT' });
    return () => ch.close();
  }, []);

  useEffect(() => {
    const isDark = snap ? snap.dark : initialDark;
    document.documentElement.classList.toggle('dark', isDark);
    if (snap) {
      document.documentElement.dir = snap.lang === 'ar' ? 'rtl' : 'ltr';
    }
  }, [snap, initialDark]);

  if (!snap) {
    return (
      <div className="relative isolate flex min-h-screen flex-col items-center justify-center p-8 text-center">
        <DebateStageBackdrop phase="idle" dark={initialDark} />
        <img src="/logos/wordmark.png" alt="The Great Debaters ENCGT" className="gd-logo-adaptive mb-6 w-72 opacity-80" />
        <p className="text-sm font-bold tracking-widest text-[var(--gd-muted)] uppercase">
          Waiting for Timekeeper Controller…
        </p>
      </div>
    );
  }

  const T = I18N[snap.lang];
  const phase = toGlassPhase(snap.state, snap.isPoo);
  const beam = PHASE_BEAM[phase];
  const accentColor = snap.dark ? beam.accent : beam.lightAccent;
  const pct = snap.limitSec > 0 ? Math.min(100, (snap.elapsedSec / snap.limitSec) * 100) : 100;

  return (
    <div dir={snap.lang === 'ar' ? 'rtl' : 'ltr'} className="relative isolate flex min-h-screen flex-col items-center justify-center p-6 sm:p-10">
      <DebateStageBackdrop phase={phase} dark={snap.dark} />
      <DebateGlassCard phase={phase} flash={snap.flash} dark={snap.dark} className="w-full max-w-5xl p-8 text-center sm:p-14">
        <div className="mb-4 flex items-center justify-between text-sm font-bold text-[var(--gd-muted)]">
          <span className="flex items-center gap-2">
            {snap.teamId && <TeamDot team={snap.teamId} />}
            {snap.teamName} · {snap.idx + 1}/{snap.total}
          </span>
          <span className="tracking-widest uppercase">{T.fmtsFull[snap.fmt]}</span>
        </div>
        <h1 className="font-display text-4xl font-black text-[var(--gd-ink)] sm:text-6xl">{snap.speakerName}</h1>
        <div className="mt-5 flex justify-center">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-5 py-1.5 text-sm font-bold tracking-widest uppercase"
            style={{
              borderColor: `${accentColor}70`,
              backgroundColor: `${accentColor}1E`,
              color: accentColor,
            }}
          >
            {snap.isPoo
              ? T.ui.poo
              : snap.poiPhase === 'cool'
                ? `${T.ui.cool} · ${Math.ceil(snap.poiMs / 1000)}s`
                : T.st[snap.state]}
          </span>
        </div>

        <div
          dir="ltr"
          className="clock-digits my-6 font-extrabold"
          style={{
            fontSize: 'clamp(6.5rem, 22vw, 15rem)',
            color: snap.state === 'over' || snap.isPoo ? '#DC2626' : 'var(--gd-ink)',
          }}
        >
          {fmtTime(snap.elapsedSec)}
        </div>
        <div className="mx-auto w-full max-w-3xl" dir="ltr">
          <div className="relative h-3.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--gd-track)' }}>
            <div className="h-full transition-all duration-100" style={{ width: `${pct}%`, backgroundColor: accentColor }} />
            {!snap.isReply &&
              snap.limitSec > snap.protStart + snap.protEnd &&
              [snap.protStart, snap.limitSec - snap.protEnd].map((m) => (
                <span
                  key={m}
                  className="absolute top-0 h-full w-0.5 bg-white/80"
                  style={{ left: `${(m / snap.limitSec) * 100}%` }}
                />
              ))}
          </div>
        </div>
      </DebateGlassCard>

      {/* Synced POI Overlay on Projector */}
      {snap.poiPhase === 'poi' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-md">
          <DebateGlassCard phase="protected" dark={snap.dark} className="w-full max-w-lg p-10 text-center">
            <div className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: 'var(--gd-slate)' }}>
              {T.ui.poiActiveTitle}
            </div>
            <div dir="ltr" className="clock-digits my-4 text-8xl font-extrabold text-[var(--gd-ink)]">
              {fmtTime(Math.ceil(snap.poiMs / 1000))}
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--gd-track)' }}>
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.min(100, (snap.poiMs / (snap.poiDuration * 1000)) * 100)}%`,
                  backgroundColor: 'var(--gd-slate)',
                }}
              />
            </div>
          </DebateGlassCard>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isProjector = params?.get('view') === 'projector';
  const startInApp = params?.get('view') === 'timer';

  const themeParam = params?.get('theme');
  const [view, setView] = useState<'landing' | 'timer'>(startInApp ? 'timer' : 'landing');
  const [lang, setLang] = useState<Lang>(() => loadSaved().lang ?? 'en');
  const [dark, setDark] = useState<boolean>(() => {
    if (themeParam === 'light') return false;
    if (themeParam === 'dark') return true;
    return loadSaved().dark ?? true;
  });

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const handleToggleTheme = useCallback((e: MouseEvent<HTMLElement>) => {
    triggerThemeTransition(e, () => {
      setDark((prev) => !prev);
    });
  }, []);

  if (isProjector) return <ProjectorView />;

  if (view === 'landing') {
    return (
      <LandingPage
        lang={lang}
        setLang={setLang}
        dark={dark}
        onToggleTheme={handleToggleTheme}
        onLaunch={() => {
          unlockAudio();
          setView('timer');
        }}
      />
    );
  }

  return (
    <ControllerApp
      lang={lang}
      setLang={setLang}
      dark={dark}
      onToggleTheme={handleToggleTheme}
      onBackHome={() => setView('landing')}
    />
  );
}

function ControllerApp({
  lang,
  setLang,
  dark,
  onToggleTheme,
  onBackHome,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  onToggleTheme: (e: MouseEvent<HTMLElement>) => void;
  onBackHome: () => void;
}) {
  const saved = useMemo(() => loadSaved(), []);

  const [fmt, setFmt] = useState<FormatId>(saved.fmt ?? 'bp');
  const [muted, setMuted] = useState<boolean>(saved.muted ?? false);
  const [bellVoice, setBellVoice] = useState<BellVoice>(saved.bellVoice ?? 'bell');
  const [uiSfx, setUiSfx] = useState<boolean>(saved.uiSfx ?? true);
  const [cfg, setCfg] = useState<DebateConfig>({ ...DEFAULT_CONFIG, ...saved.cfg });
  const [title, setTitle] = useState<string>(saved.title ?? '');
  const [names, setNames] = useState<Record<string, string>>(saved.names ?? {});
  const [customLen, setCustomLen] = useState<Record<number, number>>(saved.customLen ?? {});
  const [idx, setIdx] = useState<number>(saved.idx ?? 0);
  const [elapsedMs, setElapsedMs] = useState<number>(saved.elapsedMs ?? 0);
  const [running, setRunning] = useState<boolean>(false);
  const [logs, setLogs] = useState<SpeechLog[]>(saved.logs ?? []);
  const [poisAcc, setPoisAcc] = useState<Record<number, number>>(saved.poisAcc ?? {});
  const [poisRef, setPoisRef] = useState<Record<number, number>>(saved.poisRef ?? {});
  const [isPoo, setIsPoo] = useState<boolean>(false);
  const [flash, setFlash] = useState<boolean>(false);
  const [poiPhase, setPoiPhase] = useState<'poi' | 'cool' | null>(null);
  const [poiMs, setPoiMs] = useState<number>(0);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showQueue, setShowQueue] = useState<boolean>(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [confirmRestart, setConfirmRestart] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const T = I18N[lang];
  const isRtl = lang === 'ar';

  const elapsedRef = useRef(elapsedMs);
  const lastCheckedRef = useRef(elapsedMs);
  const poiRef = useRef<{ ph: 'poi' | 'cool' | null; ms: number }>({ ph: null, ms: 0 });
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const baseQueue = useMemo(() => buildQueue(fmt, cfg), [fmt, cfg]);
  const queue = useMemo(
    () => baseQueue.map((slot, i) => (slot.int || customLen[i] == null ? slot : { ...slot, L: customLen[i] })),
    [baseQueue, customLen],
  );
  const current = queue[idx];
  const isDone = !current;

  const teamUsedSec = useCallback(
    (team: TeamId) => logs.filter((l) => queue[l.i]?.team === team).reduce((sum, l) => sum + l.secs, 0),
    [logs, queue],
  );

  const limitSec = current ? (current.int ? Math.max(0, cfg.pool - teamUsedSec(current.team)) : current.L ?? cfg.bp) : 0;
  const elapsedSec = elapsedMs / 1000;
  const isReply = Boolean(current?.reply);
  const timerState: TimerState =
    isDone || (!running && elapsedMs === 0) ? 'ready' : getTimerState(elapsedSec, limitSec, isReply, cfg.ps, cfg.pe);
  const glassPhase = toGlassPhase(timerState, isPoo);
  const beam = PHASE_BEAM[glassPhase];
  const accentColor = dark ? beam.accent : beam.lightAccent;

  const speakerName = (slot: (typeof queue)[number], i: number) =>
    names[`${fmt}_${i}`] || (slot.reply ? T.reply(slot.team) : T.spk(slot.n ?? 1, slot.team));

  const setElapsedSync = useCallback((ms: number) => {
    elapsedRef.current = ms;
    lastCheckedRef.current = ms;
    setElapsedMs(ms);
  }, []);

  const setPoiSync = useCallback((ph: 'poi' | 'cool' | null, ms: number) => {
    poiRef.current = { ph, ms };
    setPoiPhase(ph);
    setPoiMs(ms);
  }, []);

  const triggerBell = useCallback(
    (strikes: number) => {
      setFlash(true);
      window.setTimeout(() => setFlash(false), 650);
      ringCue(strikes, muted, bellVoice);
    },
    [muted, bellVoice],
  );

  const endPoi = useCallback(
    (autoExpired: boolean) => {
      if (poiRef.current.ph !== 'poi') return;
      setElapsedSync(Math.max(0, elapsedRef.current - 500));
      setPoiSync(cfg.cd > 0 ? 'cool' : null, cfg.cd * 1000);
      if (autoExpired) triggerBell(0);
      else playPoiTapSfx(uiSfx && !muted);
    },
    [cfg.cd, setElapsedSync, setPoiSync, triggerBell, uiSfx, muted],
  );

  useEffect(() => {
    const payload: PersistedState = {
      lang,
      dark,
      fmt,
      muted,
      bellVoice,
      uiSfx,
      cfg,
      title,
      names,
      customLen,
      idx,
      elapsedMs,
      logs,
      poisAcc,
      poisRef,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [lang, dark, fmt, muted, bellVoice, uiSfx, cfg, title, names, customLen, idx, elapsedMs, logs, poisAcc, poisRef]);

  useEffect(() => {
    if (!running) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [running]);

  useEffect(() => {
    const acquire = async () => {
      if (!running || !('wakeLock' in navigator)) return;
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // ignore
      }
    };
    const release = () => {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
    if (running) acquire();
    else release();

    const onVis = () => {
      if (document.visibilityState === 'visible' && running) acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      release();
    };
  }, [running]);

  useEffect(() => {
    if (!running || isPoo) return;
    let lastTick = performance.now();
    lastCheckedRef.current = elapsedRef.current;

    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastTick;
      lastTick = now;

      const nextElapsed = elapsedRef.current + (poiRef.current.ph === 'poi' ? 0 : delta);
      const schedule = getBellSchedule(limitSec, isReply, cfg.ps, cfg.pe);
      for (const [targetSec, strikes] of schedule) {
        if (lastCheckedRef.current / 1000 < targetSec && nextElapsed / 1000 >= targetSec) {
          triggerBell(strikes);
        }
      }
      lastCheckedRef.current = nextElapsed;
      elapsedRef.current = nextElapsed;
      setElapsedMs(nextElapsed);

      const p = poiRef.current;
      if (p.ph) {
        p.ms -= delta;
        if (p.ms <= 0) {
          if (p.ph === 'poi') endPoi(true);
          else setPoiSync(null, 0);
        } else {
          setPoiMs(p.ms);
        }
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [running, isPoo, limitSec, isReply, cfg.ps, cfg.pe, triggerBell, endPoi, setPoiSync]);

  const snapshot: ProjectorSnapshot = useMemo(
    () => ({
      lang,
      dark,
      fmt,
      speakerName: current ? speakerName(current, idx) : T.ui.done,
      teamName: current ? T.teams[current.team] : T.fmtsFull[fmt],
      teamId: current?.team ?? null,
      idx,
      total: queue.length,
      elapsedSec,
      limitSec,
      state: timerState,
      isPoo,
      poiPhase,
      poiMs,
      poiDuration: cfg.pd,
      isDone,
      flash,
      protStart: cfg.ps,
      protEnd: cfg.pe,
      isReply,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, dark, fmt, idx, queue.length, elapsedSec, limitSec, timerState, isPoo, poiPhase, poiMs, cfg.pd, isDone, flash, cfg.ps, cfg.pe, isReply, names],
  );

  useEffect(() => {
    const ch = new BroadcastChannel(SYNC_CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (e) => {
      if (e.data?.type === 'REQUEST_SNAPSHOT') {
        ch.postMessage({ type: 'SNAPSHOT', payload: snapshot });
      }
    };
    return () => ch.close();
  }, [snapshot]);

  useEffect(() => {
    channelRef.current?.postMessage({ type: 'SNAPSHOT', payload: snapshot });
  }, [snapshot]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleRun = useCallback(() => {
    if (isDone || isPoo) return;
    unlockAudio();
    setRunning((r) => {
      playTimerToggleSfx(!r, uiSfx && !muted);
      return !r;
    });
  }, [isDone, isPoo, uiSfx, muted]);

  const resetCurrent = useCallback(() => {
    if (elapsedRef.current > 0 && !confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    setRunning(false);
    setIsPoo(false);
    setElapsedSync(0);
    setPoiSync(null, 0);
  }, [confirmReset, setElapsedSync, setPoiSync]);

  const nextSpeaker = useCallback(() => {
    if (isDone) return;
    const secs = Math.round(elapsedRef.current / 1000);
    setLogs((prev) => [...prev.filter((l) => l.i !== idx), { i: idx, secs, L: limitSec }]);
    setIdx((n) => n + 1);
    setRunning(false);
    setIsPoo(false);
    setElapsedSync(0);
    setPoiSync(null, 0);
    playNextSpeakerSfx(uiSfx && !muted);
  }, [isDone, idx, limitSec, setElapsedSync, setPoiSync, uiSfx, muted]);

  const prevSpeaker = useCallback(() => {
    if (idx <= 0) return;
    setRunning(false);
    setIsPoo(false);
    setIdx((n) => n - 1);
    setElapsedSync(0);
    setPoiSync(null, 0);
  }, [idx, setElapsedSync, setPoiSync]);

  const restartRound = useCallback(
    (nextFmt: FormatId = fmt, skipConfirm = false) => {
      if (!skipConfirm && (logs.length > 0 || elapsedRef.current > 0) && !confirmRestart) {
        setConfirmRestart(true);
        window.setTimeout(() => setConfirmRestart(false), 3000);
        return;
      }
      setConfirmRestart(false);
      setFmt(nextFmt);
      setIdx(0);
      setLogs([]);
      setPoisAcc({});
      setPoisRef({});
      setCustomLen({});
      setRunning(false);
      setIsPoo(false);
      setElapsedSync(0);
      setPoiSync(null, 0);
    },
    [fmt, logs.length, confirmRestart, setElapsedSync, setPoiSync],
  );

  const canPoi = running && !isDone && !isReply && timerState === 'open' && !poiPhase && !isPoo;

  const acceptPoi = useCallback(() => {
    if (isPoo) return;
    if (poiRef.current.ph === 'poi') {
      endPoi(false);
      return;
    }
    if (canPoi) {
      playPoiTapSfx(uiSfx && !muted);
      setPoiSync('poi', cfg.pd * 1000);
      setPoisAcc((p) => ({ ...p, [idx]: (p[idx] ?? 0) + 1 }));
    }
  }, [isPoo, endPoi, canPoi, cfg.pd, setPoiSync, idx, uiSfx, muted]);

  const refusePoi = useCallback(() => {
    if (!canPoi) return;
    playPoiTapSfx(uiSfx && !muted);
    setElapsedSync(Math.max(0, elapsedRef.current - 300));
    setPoisRef((p) => ({ ...p, [idx]: (p[idx] ?? 0) + 1 }));
    if (cfg.cd > 0) setPoiSync('cool', cfg.cd * 1000);
  }, [canPoi, cfg.cd, idx, setElapsedSync, setPoiSync, uiSfx, muted]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape') {
        if (poiRef.current.ph === 'poi') endPoi(false);
        else setShowQueue(false);
      } else if (e.code === 'Space') {
        e.preventDefault();
        toggleRun();
      } else if (k === 'p') acceptPoi();
      else if (k === 'd') refusePoi();
      else if (k === 'b') triggerBell(1);
      else if (k === 'n') nextSpeaker();
      else if (k === 'o') setIsPoo((v) => !v);
      else if (k === 'q') setShowQueue((v) => !v);
      else if (k === 'r') resetCurrent();
      else if (k === 'f') toggleFullscreen();
      else if (k === 'm') setMuted((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleRun, acceptPoi, refusePoi, endPoi, triggerBell, nextSpeaker, resetCurrent, toggleFullscreen]);

  const copyRoundLog = () => {
    const lines = [
      `# ${title || T.title} · ${T.fmtsFull[fmt]}`,
      ...logs.map((l) => {
        const slot = queue[l.i];
        const ot = l.secs > l.L ? ` (+${fmtTime(l.secs - l.L)} OT)` : '';
        return `- ${slot ? speakerName(slot, l.i) : `#${l.i + 1}`}: ${fmtTime(l.secs)} / ${fmtTime(l.L)}${ot} · POIs: ${poisAcc[l.i] ?? 0} acc / ${poisRef[l.i] ?? 0} ref`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  const progressPct = limitSec > 0 ? Math.min(100, (elapsedSec / limitSec) * 100) : 100;
  const poolLeft = (team: TeamId) => cfg.pool - teamUsedSec(team) - (current && current.team === team ? elapsedSec : 0);
  const totalPoisAcc = Object.values(poisAcc).reduce((s, n) => s + n, 0);
  const totalPoisRef = Object.values(poisRef).reduce((s, n) => s + n, 0);

  return (
    <div className="relative min-h-screen px-3 py-4 sm:px-6 sm:py-5">
      <DebateStageBackdrop phase={glassPhase} dark={dark} />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:gap-4">
        {/* Compact Glass Header — Mobile-Optimized */}
        <header className="gd-glass-subtle flex w-full flex-col gap-2.5 rounded-2xl p-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-4 sm:py-2.5">
          {/* Top Row on Mobile: Brand + Quick Icon Actions */}
          <div className="flex w-full min-w-0 items-center justify-between gap-2 sm:w-auto sm:flex-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onBackHome}
                title={T.ui.home}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#800020] p-1.5 shadow-[0_0_16px_rgba(128,0,32,0.45)] transition-transform hover:scale-105 sm:h-10 sm:w-10"
              >
                <img src="/logos/submark.png" alt="TGD ENCGT" className="h-full w-auto object-contain brightness-0 invert" />
              </button>
              <div className="min-w-0">
                <EditableText
                  value={title || T.title}
                  onChange={setTitle}
                  hint={T.ui.rename}
                  className="font-display block truncate text-base font-extrabold leading-none text-[var(--gd-ink)] sm:text-lg"
                />
                <span className="mt-1 block truncate text-[9px] font-bold tracking-widest text-[var(--gd-gold)] uppercase sm:text-[10px]">
                  {T.club}
                </span>
              </div>
            </div>

            {/* Mobile-only compact quick icons */}
            <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
              <GlassPillButton onClick={onToggleTheme} className="!h-9 !w-9 !p-0" title={dark ? 'Light Mode' : 'Dark Mode'}>
                {dark ? <Sun className="h-4 w-4 text-[#D4AF37]" /> : <Moon className="h-4 w-4 text-[#800020]" />}
              </GlassPillButton>
              <GlassPillButton onClick={() => setMuted((m) => !m)} className="!h-9 !w-9 !p-0" title={muted ? T.ui.muted : T.ui.sound}>
                {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
              </GlassPillButton>
              <GlassPillButton onClick={onBackHome} className="!h-9 !w-9 !p-0" title={T.ui.home}>
                <Home className="h-4 w-4" />
              </GlassPillButton>
            </div>
          </div>

          {/* Format Pills — Full-width 3-col on Mobile */}
          <nav
            className="grid w-full grid-cols-3 gap-1 rounded-full border p-1 sm:flex sm:w-auto"
            style={{ borderColor: 'var(--gd-border)', backgroundColor: 'var(--gd-surface-chip)' }}
          >
            {(Object.keys(T.fmts) as FormatId[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => f !== fmt && restartRound(f, true)}
                className={`rounded-full px-2 py-1.5 text-center text-xs font-bold transition-all sm:px-3 sm:py-1 ${
                  fmt === f
                    ? 'bg-gradient-to-r from-[#800020] to-[#9E0B30] text-white shadow-[0_0_14px_rgba(212,175,55,0.3)] ring-1 ring-[#D4AF37]/60'
                    : 'text-[var(--gd-muted)] hover:text-[var(--gd-ink)]'
                }`}
              >
                {T.fmts[f]}
              </button>
            ))}
          </nav>

          {/* Bottom Row on Mobile / Inline on Desktop: Lang + Queue + Rules + Desktop Icons */}
          <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto">
            {/* Language Switcher */}
            <div
              className="flex shrink-0 gap-0.5 rounded-full border p-1"
              style={{ borderColor: 'var(--gd-border)', backgroundColor: 'var(--gd-surface-chip)' }}
            >
              {(
                [
                  ['en', 'EN'],
                  ['fr', 'FR'],
                  ['ar', 'ع'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-full px-2 py-1 text-[11px] font-bold transition-all sm:px-2.5 sm:text-xs ${
                    lang === code ? 'bg-[#800020] text-white' : 'text-[var(--gd-muted)] hover:text-[var(--gd-ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <GlassPillButton onClick={() => setShowQueue((s) => !s)} active={showQueue} className="!px-3 !py-2 !text-xs sm:!px-3.5">
                <ListOrdered className="h-4 w-4 text-[var(--gd-gold)]" />
                <span>
                  {T.ui.queueBtn} ({Math.min(idx + 1, queue.length)}/{queue.length})
                </span>
              </GlassPillButton>

              <GlassPillButton
                onClick={() => setShowSettings((s) => !s)}
                active={showSettings}
                className="!px-2.5 !py-2 !text-xs sm:!px-3"
                title={T.ui.settings}
              >
                <Settings2 className="h-4 w-4" />
                <span className="hidden md:inline">{T.ui.settings}</span>
              </GlassPillButton>

              <GlassPillButton
                onClick={onToggleTheme}
                className="!hidden sm:!inline-flex !px-3 !py-2 !text-xs"
                title={dark ? 'Light Mode' : 'Dark Mode'}
              >
                {dark ? <Sun className="h-4 w-4 text-[#D4AF37]" /> : <Moon className="h-4 w-4 text-[#800020]" />}
              </GlassPillButton>

              <GlassPillButton
                onClick={() => window.open(`${window.location.pathname}?view=projector`, 'tgd-projector', 'width=1280,height=720')}
                className="!hidden sm:!inline-flex !px-3 !py-2 !text-xs"
                title={T.ui.projector}
              >
                <Monitor className="h-4 w-4 text-[var(--gd-gold)]" />
              </GlassPillButton>

              <GlassPillButton onClick={() => setMuted((m) => !m)} className="!hidden sm:!inline-flex !px-3 !py-2 !text-xs" title={muted ? T.ui.muted : T.ui.sound}>
                {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
              </GlassPillButton>

              <GlassPillButton onClick={toggleFullscreen} className="!hidden sm:!inline-flex !px-3 !py-2 !text-xs" title={T.ui.fullscreen}>
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </GlassPillButton>

              <GlassPillButton onClick={onBackHome} className="!hidden sm:!inline-flex !px-3 !py-2 !text-xs" title={T.ui.home}>
                <Home className="h-4 w-4" />
              </GlassPillButton>
            </div>
          </div>
        </header>

        {/* Collapsible Rules, Timing & Sound Drawer */}
        <AnimatePresence>
          {showSettings && (
            <motion.section
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              className="overflow-hidden"
            >
              <div className="gd-glass-subtle flex flex-wrap items-end gap-x-6 gap-y-4 rounded-2xl px-5 py-4">
                {fmt === 'bp' && <Stepper label={T.ui.tT} value={cfg.bp} onChange={(v) => setCfg((c) => ({ ...c, bp: v }))} min={30} />}
                {fmt === 'wsdc' && (
                  <>
                    <Stepper label={T.ui.tT} value={cfg.wT} onChange={(v) => setCfg((c) => ({ ...c, wT: v }))} min={30} />
                    <Stepper label={T.ui.tR} value={cfg.wR} onChange={(v) => setCfg((c) => ({ ...c, wR: v }))} min={30} />
                  </>
                )}
                {fmt === 'int' && (
                  <>
                    <Stepper label={T.ui.tPool} value={cfg.pool} onChange={(v) => setCfg((c) => ({ ...c, pool: v }))} min={30} />
                    <GlassPillButton active={cfg.rep} onClick={() => setCfg((c) => ({ ...c, rep: !c.rep }))} className="!py-2 !text-xs">
                      {cfg.rep && <Check className="h-3.5 w-3.5" />}
                      {T.ui.tRep}
                    </GlassPillButton>
                  </>
                )}
                <Stepper label={T.ui.pD} value={cfg.pd} onChange={(v) => setCfg((c) => ({ ...c, pd: v }))} step={5} min={5} max={120} />
                <Stepper label={T.ui.pC} value={cfg.cd} onChange={(v) => setCfg((c) => ({ ...c, cd: v }))} step={5} max={120} />
                <Stepper label={T.ui.pS} value={cfg.ps} onChange={(v) => setCfg((c) => ({ ...c, ps: v }))} max={300} />
                <Stepper label={T.ui.pE} value={cfg.pe} onChange={(v) => setCfg((c) => ({ ...c, pe: v }))} max={300} />

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold tracking-wider text-[var(--gd-muted)] uppercase">{T.ui.bellVoice}</span>
                  <div className="flex items-center gap-1.5">
                    <GlassPillButton
                      active={bellVoice === 'bell'}
                      onClick={() => {
                        setBellVoice('bell');
                        ringCue(1, false, 'bell');
                      }}
                      className="!px-3 !py-1.5 !text-xs"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      {T.ui.brassBell}
                    </GlassPillButton>
                    <GlassPillButton
                      active={bellVoice === 'gavel'}
                      onClick={() => {
                        setBellVoice('gavel');
                        ringCue(1, false, 'gavel');
                      }}
                      className="!px-3 !py-1.5 !text-xs"
                    >
                      <Gavel className="h-3.5 w-3.5" />
                      {T.ui.woodGavel}
                    </GlassPillButton>
                    <GlassPillButton active={uiSfx} onClick={() => setUiSfx((v) => !v)} className="!px-3 !py-1.5 !text-xs">
                      {uiSfx && <Check className="h-3.5 w-3.5" />}
                      {T.ui.uiSfx}
                    </GlassPillButton>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="ms-auto rounded-full p-2 text-[var(--gd-muted)] hover:bg-black/10 hover:text-[var(--gd-ink)] dark:hover:bg-white/10"
                  aria-label="Close settings"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Centered Full-Focus Stage Glass Card */}
        <main className="mx-auto w-full max-w-4xl">
          <DebateGlassCard phase={glassPhase} flash={flash} dark={dark} className="flex w-full flex-col items-center p-5 text-center sm:p-10 md:p-12">
            {isDone ? (
              <div className="flex w-full max-w-2xl flex-col items-center gap-4 py-6">
                <img src="/logos/wordmark.png" alt={T.club} className="gd-logo-adaptive w-48 opacity-90 sm:w-56" />
                <div className="h-0.5 w-16 bg-gradient-to-r from-transparent via-[var(--gd-gold)] to-transparent" />
                <h2 className="font-display text-3xl font-black text-[var(--gd-ink)] sm:text-4xl">{T.ui.done}</h2>
                <p className="text-sm font-semibold text-[var(--gd-muted)]">{T.fmtsFull[fmt]}</p>
                <dl className="my-3 grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    [T.ui.sp, String(logs.length)],
                    [T.ui.tt, fmtTime(logs.reduce((s, l) => s + l.secs, 0))],
                    [T.ui.poisAcc, String(totalPoisAcc)],
                    [T.ui.poisRef, String(totalPoisRef)],
                    [T.ui.ot, String(logs.filter((l) => l.secs > l.L).length)],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-xl border p-3"
                      style={{ borderColor: 'var(--gd-border)', backgroundColor: 'var(--gd-surface-chip)' }}
                    >
                      <dt className="text-[10px] font-bold text-[var(--gd-muted)] uppercase">{label}</dt>
                      <dd className="clock-digits mt-1 text-2xl font-bold text-[var(--gd-ink)]">{val}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap justify-center gap-3">
                  <GlassPillButton active onClick={() => restartRound(fmt, true)}>
                    <RefreshCw className="h-4 w-4" />
                    {T.ui.restart}
                  </GlassPillButton>
                  <GlassPillButton onClick={copyRoundLog}>
                    {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    {copied ? T.ui.copied : T.ui.copyLog}
                  </GlassPillButton>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-[var(--gd-muted)] uppercase sm:text-xs">
                  <TeamDot team={current.team} />
                  <span>{T.teams[current.team]}</span>
                  <span>·</span>
                  <span>
                    {idx + 1} / {queue.length}
                  </span>
                </div>

                <h2 className="mt-2 max-w-full">
                  <EditableText
                    value={speakerName(current, idx)}
                    onChange={(v) => setNames((n) => ({ ...n, [`${fmt}_${idx}`]: v }))}
                    hint={T.ui.rename}
                    className="font-display !text-center text-3xl font-black text-[var(--gd-ink)] sm:text-5xl md:text-6xl"
                  />
                </h2>

                {/* State & Cooldown Status Pill */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-4">
                  <span
                    role="status"
                    className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[11px] font-bold tracking-widest uppercase transition-colors sm:text-xs"
                    style={{
                      borderColor: poiPhase === 'cool' ? 'var(--gd-slate-border)' : `${accentColor}70`,
                      backgroundColor: poiPhase === 'cool' ? 'var(--gd-slate-soft)' : `${accentColor}1E`,
                      color: poiPhase === 'cool' ? 'var(--gd-slate)' : accentColor,
                    }}
                  >
                    {isPoo
                      ? T.ui.poo
                      : poiPhase === 'cool'
                        ? `${T.ui.cool} · ${Math.ceil(poiMs / 1000)}s`
                        : T.st[timerState]}
                  </span>
                </div>

                {/* Giant Clock */}
                <div
                  dir="ltr"
                  className="clock-digits my-4 font-extrabold transition-colors duration-300 sm:my-5"
                  style={{
                    fontSize: 'clamp(4.4rem, 22vw, 12.2rem)',
                    color:
                      timerState === 'over' || isPoo
                        ? '#DC2626'
                        : timerState === 'grace'
                          ? dark
                            ? '#FBBF24'
                            : '#B45309'
                          : 'var(--gd-ink)',
                  }}
                >
                  {fmtTime(elapsedSec)}
                </div>

                {/* Progress Bar + Markers */}
                <div className="w-full max-w-2xl" dir="ltr">
                  <div className="relative h-2.5 overflow-hidden rounded-full sm:h-3" style={{ backgroundColor: 'var(--gd-track)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{ width: `${progressPct}%`, backgroundColor: accentColor }}
                    />
                    {!isReply &&
                      limitSec > cfg.ps + cfg.pe &&
                      [cfg.ps, limitSec - cfg.pe].map((m) => (
                        <span
                          key={m}
                          className="absolute top-0 h-full w-0.5 bg-white/80 dark:bg-white/75"
                          style={{ left: `${(m / limitSec) * 100}%` }}
                        />
                      ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs font-bold text-[var(--gd-muted)]">
                    <span>0:00</span>
                    <span className={elapsedSec > limitSec ? 'font-bold text-rose-500' : ''}>
                      {elapsedSec > limitSec ? '+' : ''}
                      {fmtTime(elapsedSec > limitSec ? elapsedSec - limitSec : limitSec - elapsedSec)}{' '}
                      {elapsedSec > limitSec ? T.ui.over : T.ui.left}
                    </span>
                    <TimeInput
                      value={limitSec}
                      onChange={(v) =>
                        current.int
                          ? setCfg((c) => ({ ...c, pool: teamUsedSec(current.team) + v }))
                          : setCustomLen((cl) => ({ ...cl, [idx]: v }))
                      }
                      min={current.int ? 0 : 10}
                      className="w-16 !py-0.5 !text-xs"
                    />
                  </div>
                </div>

                {/* Interactif Shared Team Pools */}
                {current.int && (
                  <div className="mt-4 grid w-full max-w-2xl grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3">
                    {(['gov', 'opp'] as const).map((tm) => {
                      const rem = poolLeft(tm);
                      const isActiveTeam = current.team === tm;
                      return (
                        <div
                          key={tm}
                          className={`rounded-2xl border p-3 transition-all sm:p-3.5 ${isActiveTeam ? '' : 'opacity-65'}`}
                          style={{
                            borderColor: isActiveTeam ? 'var(--gd-border-strong)' : 'var(--gd-border)',
                            backgroundColor: isActiveTeam ? 'rgba(128, 0, 32, 0.14)' : 'var(--gd-surface-chip)',
                          }}
                        >
                          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--gd-muted)]">
                            <TeamDot team={tm} />
                            {T.teams[tm]}
                          </div>
                          <div
                            dir="ltr"
                            className={`clock-digits mt-1 text-2xl font-bold sm:text-3xl ${
                              rem < 0 ? 'text-rose-500' : rem <= cfg.pe ? 'text-amber-500' : 'text-[var(--gd-ink)]'
                            }`}
                          >
                            {rem < 0 ? '-' : ''}
                            {fmtTime(rem)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Primary Controls — Thumb-friendly 2-col Grid on Mobile, Flex Row on Desktop */}
                <div className="mt-6 grid w-full grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:w-auto sm:flex-wrap sm:justify-center">
                  <GlassPillButton active onClick={toggleRun} className="col-span-2 w-full !px-6 !py-3.5 !text-base sm:w-auto sm:!px-8">
                    {running ? <Pause className="h-5 w-5" /> : <Play className="rtl-flip h-5 w-5" />}
                    {running ? T.ui.pause : elapsedMs > 0 ? T.ui.resume : T.ui.start}
                  </GlassPillButton>

                  <GlassPillButton onClick={acceptPoi} disabled={!canPoi} className="w-full !px-3 !py-3 !text-xs sm:w-auto sm:!px-5 sm:!py-3.5 sm:!text-sm">
                    <Hand className="h-4 w-4 shrink-0" style={{ color: 'var(--gd-slate)' }} />
                    <span className="truncate">{T.ui.acc}</span>
                  </GlassPillButton>

                  <GlassPillButton disabled={!canPoi} onClick={refusePoi} className="w-full !px-3 !py-3 !text-xs sm:w-auto sm:!px-5 sm:!py-3.5 sm:!text-sm">
                    <Hand className="h-4 w-4 shrink-0 text-[var(--gd-muted)]" />
                    <span className="truncate">{T.ui.den}</span>
                  </GlassPillButton>

                  <GlassPillButton
                    danger={isPoo}
                    onClick={() => setIsPoo((v) => !v)}
                    className={`col-span-2 w-full !px-4 !py-3 !text-xs sm:w-auto sm:!px-5 sm:!py-3.5 sm:!text-sm ${isPoo ? 'animate-pulse' : ''}`}
                  >
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{T.ui.poo}</span>
                  </GlassPillButton>
                </div>

                {/* Secondary Action Row — 4-col compact bar on Mobile */}
                <div className="mt-2.5 grid w-full grid-cols-4 gap-1.5 sm:mt-3 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-2">
                  <GlassPillButton onClick={prevSpeaker} disabled={idx === 0} className="w-full !px-2 !py-2.5 !text-[11px] sm:w-auto sm:!px-3.5 sm:!py-2 sm:!text-xs">
                    <ChevronLeft className="rtl-flip h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span className="truncate">{T.ui.prev}</span>
                  </GlassPillButton>

                  <GlassPillButton onClick={resetCurrent} danger={confirmReset} className="w-full !px-2 !py-2.5 !text-[11px] sm:w-auto sm:!px-3.5 sm:!py-2 sm:!text-xs">
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{confirmReset ? T.ui.confirmReset : T.ui.reset}</span>
                  </GlassPillButton>

                  <GlassPillButton onClick={() => triggerBell(1)} className="w-full !px-2 !py-2.5 !text-[11px] sm:w-auto sm:!px-3.5 sm:!py-2 sm:!text-xs">
                    {bellVoice === 'gavel' ? (
                      <Gavel className="h-3.5 w-3.5 shrink-0 text-[var(--gd-gold)]" />
                    ) : (
                      <Bell className="h-3.5 w-3.5 shrink-0 text-[var(--gd-gold)]" />
                    )}
                    <span className="truncate">{T.ui.knock}</span>
                  </GlassPillButton>

                  <GlassPillButton onClick={nextSpeaker} className="w-full !px-2 !py-2.5 !text-[11px] sm:w-auto sm:!px-4 sm:!py-2 sm:!text-xs">
                    <span className="truncate">{idx === queue.length - 1 ? T.ui.finish : T.ui.next}</span>
                    <SkipForward className="rtl-flip h-3.5 w-3.5 shrink-0" />
                  </GlassPillButton>
                </div>

                {/* Rule & Shortcut Footer */}
                <p className="mt-4 text-[11px] font-semibold text-[var(--gd-muted)] sm:mt-5 sm:text-xs">
                  {isReply
                    ? T.ruleR(fmtTime(Math.max(0, limitSec - REPLY_WARN_SECONDS)), fmtTime(limitSec + GRACE_SECONDS))
                    : limitSec <= cfg.ps + cfg.pe
                      ? T.ruleAll(fmtTime(limitSec + GRACE_SECONDS))
                      : T.ruleP(fmtTime(cfg.ps), fmtTime(limitSec - cfg.pe), fmtTime(limitSec + GRACE_SECONDS))}
                </p>
                <p className="mt-1.5 text-[11px] text-[var(--gd-muted)] opacity-80">
                  {T.notes[fmt]}
                  <span className="hidden sm:inline">
                    {' '}·{' '}
                    {['Space', 'P', 'D', 'O', 'Q', 'B', 'N'].map((key) => (
                      <kbd
                        key={key}
                        className="mx-0.5 rounded px-1.5 py-0.5 font-mono"
                        style={{ backgroundColor: 'var(--gd-surface-chip)' }}
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </p>
              </>
            )}
          </DebateGlassCard>
        </main>
      </div>

      {/* Dedicated Liquid Glass POI Modal (Harmonious Prussian Slate) */}
      <AnimatePresence>
        {poiPhase === 'poi' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 10 }}
              className="w-full max-w-md"
            >
              <DebateGlassCard phase="protected" dark={dark} className="p-8 text-center">
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-bold tracking-[0.18em] uppercase"
                  style={{
                    borderColor: 'var(--gd-slate-border)',
                    backgroundColor: 'var(--gd-slate-soft)',
                    color: 'var(--gd-slate)',
                  }}
                >
                  <Hand className="h-3.5 w-3.5" />
                  {T.ui.poiActiveTitle}
                </span>
                <p className="mt-2 text-xs font-semibold tracking-widest text-[var(--gd-muted)] uppercase">
                  {T.ui.poiActiveSub}
                </p>
                <div dir="ltr" className="clock-digits my-5 text-8xl font-extrabold text-[var(--gd-ink)]">
                  {fmtTime(Math.ceil(poiMs / 1000))}
                </div>
                <div className="mb-6 h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--gd-track)' }} dir="ltr">
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{
                      width: `${Math.min(100, (poiMs / (cfg.pd * 1000)) * 100)}%`,
                      backgroundColor: 'var(--gd-slate)',
                    }}
                  />
                </div>
                <GlassPillButton active onClick={() => endPoi(false)} className="!w-full !py-3.5 !text-base">
                  <Check className="h-5 w-5" />
                  {T.ui.endPoi}
                </GlassPillButton>
              </DebateGlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Speaker Queue Drawer */}
      <AnimatePresence>
        {showQueue && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQueue(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: isRtl ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '-100%' : '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className={`gd-glass-panel fixed top-0 bottom-0 z-50 flex w-full max-w-sm flex-col p-5 ${
                isRtl ? 'left-0 rounded-r-3xl' : 'right-0 rounded-l-3xl'
              }`}
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-black text-[var(--gd-ink)]">{T.ui.queue}</h3>
                <div className="flex items-center gap-1.5">
                  <GlassPillButton
                    danger={confirmRestart}
                    onClick={() => restartRound(fmt)}
                    className="!px-3 !py-1.5 !text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {confirmRestart ? T.ui.confirmRestart : T.ui.restart}
                  </GlassPillButton>
                  <button
                    type="button"
                    onClick={() => setShowQueue(false)}
                    className="rounded-full p-2 text-[var(--gd-muted)] hover:bg-black/10 hover:text-[var(--gd-ink)] dark:hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <ol className="flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
                {queue.map((slot, i) => {
                  const log = logs.find((l) => l.i === i);
                  const isActive = i === idx;
                  const slotLimit = log ? (slot.int ? log.L : slot.L ?? cfg.bp) : slot.L ?? cfg.bp;
                  const isOver = Boolean(log && log.secs > slotLimit);

                  return (
                    <li
                      key={i}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all ${
                        !log && !isActive ? 'opacity-65' : ''
                      }`}
                      style={{
                        borderColor: isActive ? 'var(--gd-border-strong)' : 'var(--gd-border)',
                        backgroundColor: isActive ? 'rgba(109, 18, 13, 0.16)' : 'var(--gd-surface-chip)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setRunning(false);
                          setIdx(i);
                          setElapsedSync(0);
                        }}
                        title="Jump to speaker"
                        className="flex items-center"
                      >
                        <TeamDot team={slot.team} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <EditableText
                          value={speakerName(slot, i)}
                          onChange={(v) => setNames((n) => ({ ...n, [`${fmt}_${i}`]: v }))}
                          hint={T.ui.rename}
                          className="block max-w-full truncate font-bold text-[var(--gd-ink)]"
                        />
                        <div className="truncate text-[11px] text-[var(--gd-muted)]">{T.teams[slot.team]}</div>
                      </div>
                      {((poisAcc[i] ?? 0) > 0 || (poisRef[i] ?? 0) > 0) && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: 'var(--gd-slate-soft)', color: 'var(--gd-slate)' }}
                        >
                          <Hand className="h-3 w-3" />
                          {poisAcc[i] ?? 0}/{poisRef[i] ?? 0}
                        </span>
                      )}
                      <div className="flex flex-col items-end text-end" dir="ltr">
                        {(log || isActive) && (
                          <span className={`clock-digits text-sm font-bold ${isActive ? 'text-[var(--gd-gold)]' : 'text-[var(--gd-ink)]'}`}>
                            {fmtTime(log ? log.secs : elapsedSec)}
                          </span>
                        )}
                        {!slot.int && <span className="clock-digits text-[11px] text-[var(--gd-muted)]">{fmtTime(slotLimit)}</span>}
                        {isOver && log && (
                          <span className="clock-digits text-[11px] font-bold text-rose-500">
                            +{fmtTime(log.secs - slotLimit)}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div
                className="mt-4 flex items-center justify-between border-t pt-3 opacity-80"
                style={{ borderColor: 'var(--gd-border)' }}
              >
                <span className="text-[11px] font-semibold text-[var(--gd-muted)]">
                  <ChevronRight className="inline h-3 w-3 text-[var(--gd-gold)]" /> {T.ui.wakeOn}
                </span>
                <img src="/logos/secondary.png" alt={T.club} className="gd-logo-adaptive h-6 w-auto" />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
