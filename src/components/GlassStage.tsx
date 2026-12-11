import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { motion } from 'motion/react';
import type { TimerState } from '../lib/i18n';

export type GlassPhase = 'idle' | 'protected' | 'open' | 'warning' | 'overtime';

export function toGlassPhase(state: TimerState, isPoo: boolean): GlassPhase {
  if (isPoo || state === 'over') return 'overtime';
  if (state === 'ready') return 'idle';
  if (state === 'prot' || state === 'rep') return 'protected';
  if (state === 'final' || state === 'repFinal' || state === 'grace') return 'warning';
  return 'open';
}

export function triggerThemeTransition(
  event: MouseEvent<HTMLElement>,
  applyTheme: () => void,
): void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
  };

  if (!doc.startViewTransition || prefersReduced) {
    applyTheme();
    return;
  }

  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.round(rect.left + rect.width / 2);
  const y = Math.round(rect.top + rect.height / 2);
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  // Solid core of feathered SVG radial gradient ends at 54% (radius = 0.27 * size)
  const finalSize = Math.ceil(maxRadius / 0.27) + 60;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--vt-x', `${x}px`);
  rootStyle.setProperty('--vt-y', `${y}px`);
  rootStyle.setProperty('--vt-size', `${finalSize}px`);
  rootStyle.setProperty('--vt-half', `${Math.round(finalSize / 2)}px`);

  document.documentElement.classList.add('theme-transitioning');

  const transition = doc.startViewTransition(() => {
    flushSync(() => {
      applyTheme();
    });
  });

  transition.finished.finally(() => {
    document.documentElement.classList.remove('theme-transitioning');
  });
}

export const PHASE_BEAM: Record<
  GlassPhase,
  { from: string; to: string; glow: string; accent: string; lightAccent: string; hueRotate: number; duration: number }
> = {
  idle: {
    from: '#B8A58B',
    to: '#800020',
    glow: 'rgba(128, 0, 32, 0.28)',
    accent: '#D4AF37',
    lightAccent: '#800020',
    hueRotate: 148,
    duration: 9,
  },
  protected: {
    from: '#E5C996',
    to: '#800020',
    glow: 'rgba(180, 134, 82, 0.36)',
    accent: '#E5C996',
    lightAccent: '#7A4B24',
    hueRotate: 148,
    duration: 7.5,
  },
  open: {
    from: '#D4AF37',
    to: '#800020',
    glow: 'rgba(128, 0, 32, 0.42)',
    accent: '#D4AF37',
    lightAccent: '#800020',
    hueRotate: 145,
    duration: 5.5,
  },
  warning: {
    from: '#F59E0B',
    to: '#800020',
    glow: 'rgba(217, 119, 6, 0.42)',
    accent: '#F59E0B',
    lightAccent: '#B45309',
    hueRotate: 192,
    duration: 3.2,
  },
  overtime: {
    from: '#E11D48',
    to: '#800020',
    glow: 'rgba(225, 29, 72, 0.56)',
    accent: '#FB7185',
    lightAccent: '#800020',
    hueRotate: 152,
    duration: 1.8,
  },
};

export function DebateStageBackdrop({ phase, dark = true }: { phase: GlassPhase; dark?: boolean }) {
  // Full-viewport, vertically centered Bolt-scale aura + continuous 360° Rive-style conic sweep:
  // Dark Mode: Balanced #800020 Burgundy + Warm Creamy Champagne + Rich Espresso Brown
  // Light Mode: Darker Warm Cream (#EAE0D0) + Visible #800020 Burgundy sweep + Warm Caramel Cream
  const tones = {
    idle: {
      darkConic:
        'conic-gradient(from 0deg at 50% 50%, #800020 0deg, #A30E35 55deg, #4E2216 115deg, #F0D9B5 178deg, #7A482B 238deg, #96082C 302deg, #800020 360deg)',
      darkCounter:
        'conic-gradient(from 140deg at 50% 50%, rgba(246, 226, 190, 0.55) 0deg, rgba(128, 0, 32, 0.75) 95deg, rgba(64, 28, 18, 0.65) 185deg, rgba(164, 16, 52, 0.72) 275deg, rgba(246, 226, 190, 0.55) 360deg)',
      darkHorizon:
        'radial-gradient(ellipse 88% 54% at 50% 52%, rgba(245, 224, 188, 0.34) 0%, rgba(128, 0, 32, 0.44) 42%, rgba(82, 38, 22, 0.28) 72%, transparent 94%)',
      lightConic:
        'conic-gradient(from 0deg at 50% 50%, rgba(128, 0, 32, 0.34) 0deg, rgba(188, 144, 102, 0.42) 72deg, rgba(250, 240, 224, 0.65) 148deg, rgba(128, 0, 32, 0.28) 225deg, rgba(168, 126, 88, 0.38) 300deg, rgba(128, 0, 32, 0.34) 360deg)',
      lightCounter:
        'conic-gradient(from 160deg at 50% 50%, rgba(255, 246, 232, 0.52) 0deg, rgba(128, 0, 32, 0.26) 110deg, rgba(182, 138, 96, 0.34) 220deg, rgba(255, 246, 232, 0.52) 360deg)',
      lightHorizon:
        'radial-gradient(ellipse 90% 58% at 50% 52%, rgba(128, 0, 32, 0.18) 0%, rgba(186, 144, 104, 0.28) 46%, transparent 86%)',
    },
    open: {
      darkConic:
        'conic-gradient(from 0deg at 50% 50%, #8C0426 0deg, #B5103B 58deg, #562618 118deg, #F5E0BC 180deg, #864F2E 240deg, #A30A32 302deg, #8C0426 360deg)',
      darkCounter:
        'conic-gradient(from 140deg at 50% 50%, rgba(250, 230, 194, 0.58) 0deg, rgba(142, 6, 38, 0.80) 95deg, rgba(70, 30, 18, 0.65) 185deg, rgba(176, 18, 56, 0.76) 275deg, rgba(250, 230, 194, 0.58) 360deg)',
      darkHorizon:
        'radial-gradient(ellipse 88% 54% at 50% 52%, rgba(248, 228, 192, 0.36) 0%, rgba(140, 6, 38, 0.48) 42%, rgba(88, 40, 22, 0.28) 72%, transparent 94%)',
      lightConic:
        'conic-gradient(from 0deg at 50% 50%, rgba(128, 0, 32, 0.38) 0deg, rgba(190, 146, 102, 0.42) 72deg, rgba(250, 240, 224, 0.65) 148deg, rgba(128, 0, 32, 0.32) 225deg, rgba(172, 128, 88, 0.38) 300deg, rgba(128, 0, 32, 0.38) 360deg)',
      lightCounter:
        'conic-gradient(from 160deg at 50% 50%, rgba(255, 246, 232, 0.52) 0deg, rgba(128, 0, 32, 0.30) 110deg, rgba(186, 140, 98, 0.34) 220deg, rgba(255, 246, 232, 0.52) 360deg)',
      lightHorizon:
        'radial-gradient(ellipse 90% 58% at 50% 52%, rgba(128, 0, 32, 0.22) 0%, rgba(188, 146, 104, 0.28) 46%, transparent 86%)',
    },
    protected: {
      darkConic:
        'conic-gradient(from 0deg at 50% 50%, #78001E 0deg, #990C30 58deg, #5A311D 118deg, #F4DFBC 180deg, #8B5733 242deg, #8A0628 302deg, #78001E 360deg)',
      darkCounter:
        'conic-gradient(from 140deg at 50% 50%, rgba(248, 228, 192, 0.56) 0deg, rgba(128, 0, 32, 0.72) 98deg, rgba(84, 42, 24, 0.64) 190deg, rgba(154, 14, 48, 0.68) 278deg, rgba(248, 228, 192, 0.56) 360deg)',
      darkHorizon:
        'radial-gradient(ellipse 88% 54% at 50% 52%, rgba(246, 226, 190, 0.38) 0%, rgba(128, 0, 32, 0.40) 44%, rgba(92, 48, 26, 0.30) 74%, transparent 94%)',
      lightConic:
        'conic-gradient(from 0deg at 50% 50%, rgba(128, 0, 32, 0.30) 0deg, rgba(186, 140, 94, 0.46) 76deg, rgba(252, 242, 226, 0.68) 154deg, rgba(128, 0, 32, 0.26) 230deg, rgba(168, 124, 84, 0.40) 304deg, rgba(128, 0, 32, 0.30) 360deg)',
      lightCounter:
        'conic-gradient(from 160deg at 50% 50%, rgba(255, 246, 232, 0.54) 0deg, rgba(128, 0, 32, 0.24) 112deg, rgba(182, 136, 92, 0.38) 224deg, rgba(255, 246, 232, 0.54) 360deg)',
      lightHorizon:
        'radial-gradient(ellipse 90% 58% at 50% 52%, rgba(128, 0, 32, 0.16) 0%, rgba(186, 142, 98, 0.30) 46%, transparent 86%)',
    },
    warning: {
      darkConic:
        'conic-gradient(from 0deg at 50% 50%, #9E2A14 0deg, #D97706 60deg, #800020 130deg, #FCE0A8 190deg, #B45309 255deg, #800020 315deg, #9E2A14 360deg)',
      darkCounter:
        'conic-gradient(from 140deg at 50% 50%, rgba(252, 224, 168, 0.52) 0deg, rgba(180, 83, 9, 0.72) 115deg, rgba(128, 0, 32, 0.65) 235deg, rgba(252, 224, 168, 0.52) 360deg)',
      darkHorizon:
        'radial-gradient(ellipse 88% 54% at 50% 52%, rgba(252, 214, 140, 0.34) 0%, rgba(180, 83, 9, 0.42) 44%, rgba(128, 0, 32, 0.32) 74%, transparent 94%)',
      lightConic:
        'conic-gradient(from 0deg at 50% 50%, rgba(180, 83, 9, 0.32) 0deg, rgba(212, 154, 72, 0.38) 90deg, rgba(255, 244, 224, 0.62) 180deg, rgba(128, 0, 32, 0.26) 270deg, rgba(180, 83, 9, 0.32) 360deg)',
      lightCounter:
        'conic-gradient(from 160deg at 50% 50%, rgba(255, 244, 224, 0.50) 0deg, rgba(180, 83, 9, 0.24) 140deg, rgba(128, 0, 32, 0.22) 260deg, rgba(255, 244, 224, 0.50) 360deg)',
      lightHorizon:
        'radial-gradient(ellipse 90% 58% at 50% 52%, rgba(180, 83, 9, 0.20) 0%, rgba(212, 154, 72, 0.24) 46%, transparent 86%)',
    },
    overtime: {
      darkConic:
        'conic-gradient(from 0deg at 50% 50%, #A8082E 0deg, #E11D48 65deg, #68001A 135deg, #FAD4DC 195deg, #800020 265deg, #C81038 320deg, #A8082E 360deg)',
      darkCounter:
        'conic-gradient(from 140deg at 50% 50%, rgba(250, 212, 220, 0.48) 0deg, rgba(200, 16, 56, 0.80) 110deg, rgba(128, 0, 32, 0.78) 230deg, rgba(250, 212, 220, 0.48) 360deg)',
      darkHorizon:
        'radial-gradient(ellipse 88% 54% at 50% 52%, rgba(250, 204, 214, 0.30) 0%, rgba(190, 12, 52, 0.52) 44%, transparent 92%)',
      lightConic:
        'conic-gradient(from 0deg at 50% 50%, rgba(156, 0, 38, 0.38) 0deg, rgba(196, 108, 122, 0.36) 90deg, rgba(255, 240, 242, 0.60) 180deg, rgba(128, 0, 32, 0.34) 270deg, rgba(156, 0, 38, 0.38) 360deg)',
      lightCounter:
        'conic-gradient(from 160deg at 50% 50%, rgba(255, 240, 242, 0.50) 0deg, rgba(156, 0, 38, 0.30) 140deg, rgba(128, 0, 32, 0.26) 260deg, rgba(255, 240, 242, 0.50) 360deg)',
      lightHorizon:
        'radial-gradient(ellipse 90% 58% at 50% 52%, rgba(156, 0, 38, 0.24) 0%, rgba(196, 108, 122, 0.24) 46%, transparent 86%)',
    },
  }[phase];

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: 'var(--gd-bg)', contain: 'strict', transform: 'translateZ(0)' }}
    >
      {/* 1. Full-bleed vertically centered rotating Conic Sweep (Rive hover-and-glow style, 20s seamless 360°) */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          maskImage:
            'radial-gradient(ellipse 86% 74% at 50% 52%, black 22%, rgba(0,0,0,0.62) 58%, transparent 92%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 86% 74% at 50% 52%, black 22%, rgba(0,0,0,0.62) 58%, transparent 92%)',
        }}
      >
        <div
          className="gd-aura-spin rounded-full"
          style={{
            width: '125vmax',
            height: '125vmax',
            background: dark ? tones.darkConic : tones.lightConic,
            opacity: dark ? 0.72 : 0.85,
          }}
        />
      </div>

      {/* 2. Counter-rotating secondary conic layer for liquid color interplay (28s seamless 360°) */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          maskImage:
            'radial-gradient(ellipse 76% 62% at 50% 50%, black 18%, rgba(0,0,0,0.45) 54%, transparent 88%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 76% 62% at 50% 50%, black 18%, rgba(0,0,0,0.45) 54%, transparent 88%)',
        }}
      >
        <div
          className="gd-aura-counter rounded-full"
          style={{
            width: '115vmax',
            height: '115vmax',
            background: dark ? tones.darkCounter : tones.lightCounter,
            opacity: dark ? 0.56 : 0.72,
          }}
        />
      </div>

      {/* 3. Wide Bolt-scale vertically centered horizon bloom spanning edge-to-edge */}
      <div
        className="gd-horizon-breathe absolute inset-0"
        style={{
          background: dark ? tones.darkHorizon : tones.lightHorizon,
        }}
      />

      {/* 4. Subtle Bolt-style top-masked dot texture */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: dark
            ? 'radial-gradient(circle, rgba(245,230,208,0.07) 1px, transparent 1px)'
            : 'radial-gradient(circle, rgba(94,58,40,0.09) 1px, transparent 1px)',
          backgroundSize: '13px 13px',
          maskImage: 'linear-gradient(to bottom, black 0%, black 46%, transparent 88%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 46%, transparent 88%)',
        }}
      />

      {/* 5. Anti-banding micro film grain */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        }}
      />
    </div>
  );
}

export function DebateGlassCard({
  phase,
  flash = false,
  dark = true,
  children,
  className = '',
}: {
  phase: GlassPhase;
  flash?: boolean;
  dark?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { from, to, glow, duration } = PHASE_BEAM[phase];

  return (
    <div
      className={`gd-glass-panel gd-glass-rim relative overflow-hidden rounded-[28px] transition-shadow duration-500 ${className}`}
      style={{
        boxShadow: flash
          ? `inset 0 1px 0 rgba(255,255,255,0.45), 0 0 0 3px #D4AF37, 0 0 70px rgba(212,175,55,0.55)`
          : dark
            ? `inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -12px 28px -12px rgba(0,0,0,0.55), 0 32px 80px rgba(0,0,0,0.68)`
            : `inset 0 1.5px 0 rgba(255,255,255,0.95), 0 28px 70px rgba(34,8,16,0.16), 0 0 36px -10px ${glow}`,
      }}
    >
      {/* Signature translucent-window.riv top frosted pill handle */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-3 left-1/2 z-20 h-1 w-12 -translate-x-1/2 rounded-full bg-black/15 dark:bg-white/35"
      />

      {/* Traveling luminous border beam */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] border-[1.5px] border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
        style={{
          maskImage: 'linear-gradient(transparent,transparent),linear-gradient(#000,#000)',
          WebkitMaskImage: 'linear-gradient(transparent,transparent),linear-gradient(#000,#000)',
        }}
      >
        <motion.div
          className="absolute aspect-square w-40"
          style={
            {
              offsetPath: 'rect(0 auto auto 0 round 160px)',
              background: `linear-gradient(to left, ${from}, ${to}, transparent)`,
            } as CSSProperties
          }
          animate={{ offsetDistance: ['0%', '100%'] }}
          transition={{ repeat: Infinity, ease: 'linear', duration }}
        />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function GlassPillButton({
  active = false,
  danger = false,
  disabled = false,
  children,
  onClick,
  title,
  className = '',
}: {
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  title?: string;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { y: -1.5, scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-bold tracking-wide backdrop-blur-xl transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${
        active || danger ? 'text-[#F5EFE6]' : 'text-[var(--gd-ink)]'
      } ${className}`}
      style={{
        background: danger
          ? 'linear-gradient(135deg, rgba(190,24,48,0.94) 0%, rgba(128,0,32,0.96) 100%)'
          : active
            ? 'linear-gradient(135deg, rgba(128,0,32,0.94) 0%, rgba(96,0,24,0.92) 100%)'
            : 'var(--gd-surface-card)',
        border: danger
          ? '1px solid rgba(252,165,165,0.65)'
          : active
            ? '1px solid rgba(212, 175, 55, 0.58)'
            : '1px solid var(--gd-border)',
        boxShadow: danger
          ? 'inset 0 1px 0 rgba(255,255,255,0.3), 0 0 24px rgba(190,24,48,0.45)'
          : active
            ? 'inset 0 1px 0 rgba(255,255,255,0.28), 0 10px 26px -6px rgba(128,0,32,0.52), 0 0 18px -6px rgba(212,175,55,0.38)'
            : 'inset 0 1px 0 rgba(255,255,255,0.22), 0 8px 20px -10px rgba(0,0,0,0.25)',
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
