import type { MouseEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { I18N, type Lang } from '../lib/i18n';
import { DebateStageBackdrop, GlassPillButton } from './GlassStage';
import { HeraldicPodiumIcon, PrecisionDialIcon } from './CustomIcons';

export function LandingPage({
  lang,
  setLang,
  dark,
  onToggleTheme,
  onLaunch,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  onToggleTheme: (e: MouseEvent<HTMLElement>) => void;
  onLaunch: () => void;
}) {
  const T = I18N[lang];
  const L = T.landing;

  return (
    <div className="relative flex min-h-screen w-full max-w-full flex-col justify-between overflow-x-hidden px-3.5 py-4 sm:px-6 sm:py-5">
      <DebateStageBackdrop phase="open" dark={dark} />

      {/* Crisp Floating Pill Navbar */}
      <header className="mx-auto w-full max-w-5xl">
        <div className="gd-glass-subtle flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#800020] p-1.5 shadow-[0_0_16px_rgba(128,0,32,0.4)] sm:h-9 sm:w-9">
              <img src="/logos/submark.png" alt={T.club} className="h-full w-auto object-contain brightness-0 invert" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-display truncate text-sm font-bold text-[var(--gd-ink)] sm:text-base">The Great Debaters</div>
              <div className="truncate text-[9px] font-semibold tracking-[0.14em] text-[var(--gd-gold)] uppercase sm:text-[10px]">ENCG Tanger</div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              className="flex gap-0.5 rounded-full border p-0.5 sm:p-1"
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
                  className={`rounded-full px-2 py-1 text-[11px] font-semibold transition-all sm:px-2.5 sm:text-xs ${
                    lang === code ? 'bg-[#800020] text-white' : 'text-[var(--gd-muted)] hover:text-[var(--gd-ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <GlassPillButton onClick={onToggleTheme} className="!px-2.5 !py-2 !text-xs sm:!px-3" title={dark ? 'Light Mode' : 'Dark Mode'}>
              {dark ? <Sun className="h-4 w-4 text-[#D4AF37]" /> : <Moon className="h-4 w-4 text-[#800020]" />}
            </GlassPillButton>

            <GlassPillButton active onClick={onLaunch} className="!hidden sm:!inline-flex sm:!px-5 sm:!py-2 !text-xs">
              <span>{L.launchCta}</span>
              <ArrowUpRight className="rtl-flip h-4 w-4" />
            </GlassPillButton>
          </div>
        </div>
      </header>

      {/* Bold Editorial Hero + 2 Translucent Glass Cards */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-8 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full flex-col items-center px-1 text-center"
        >
          <h1
            className="font-display max-w-4xl font-semibold leading-[1.04] text-[var(--gd-ink)]"
            style={{ fontSize: 'clamp(2.2rem, 9.2vw, 5.4rem)' }}
          >
            {L.heroPre}{' '}
            <span
              className="inline-block"
              style={{
                backgroundImage: dark
                  ? 'linear-gradient(90deg, #FAF4EB 0%, #E5C996 52%, #B99262 100%)'
                  : 'linear-gradient(90deg, #800020 0%, #5E0018 55%, #7A4B24 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                color: dark ? '#E5C996' : '#800020',
              }}
            >
              {L.heroAccent}
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-[var(--gd-muted)] sm:mt-5 sm:text-lg">
            {L.heroSub}
          </p>

          <div className="mt-7 w-full max-w-xs sm:mt-8 sm:w-auto sm:max-w-none">
            <GlassPillButton active onClick={onLaunch} className="w-full !px-7 !py-3.5 !text-sm sm:w-auto sm:!px-9 sm:!py-4 sm:!text-base">
              <span>{L.launchCta}</span>
              <ArrowUpRight className="rtl-flip h-5 w-5 text-[#D4AF37]" />
            </GlassPillButton>
          </div>
        </motion.div>

        {/* 2 Clean Translucent Glass Cards */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="mt-9 grid w-full gap-4 sm:mt-12 sm:gap-5 md:grid-cols-2"
        >
          {/* Card 1: The Club */}
          <div className="gd-glass-panel gd-glass-rim relative flex flex-col justify-between overflow-hidden rounded-[24px] p-6 text-start transition-transform duration-300 hover:-translate-y-1 sm:rounded-[26px] sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute top-3 left-1/2 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-black/15 dark:bg-white/30"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className="rounded-full px-3 py-1 text-[10px] font-semibold tracking-wider uppercase sm:px-3.5 sm:text-[11px]"
                style={{
                  backgroundColor: dark ? 'rgba(128, 0, 32, 0.38)' : 'rgba(128, 0, 32, 0.12)',
                  color: dark ? '#F8C6D2' : '#800020',
                }}
              >
                01 · {T.club}
              </span>
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12"
                style={{
                  backgroundColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(128, 0, 32, 0.08)',
                  color: dark ? '#D4AF37' : '#800020',
                }}
              >
                <HeraldicPodiumIcon className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
            </div>
            <div className="relative z-10 mt-5 sm:mt-7">
              <h2 className="font-display text-2xl font-semibold leading-tight text-[var(--gd-ink)] sm:text-3xl">{L.cards[0].t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--gd-muted)] sm:mt-2.5">{L.cards[0].d}</p>
            </div>
            <div className="relative z-10 mt-6 flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--gd-muted)] sm:mt-8">
              <span className="rounded-full border px-3 py-1" style={{ borderColor: 'var(--gd-border)' }}>
                EN · FR · العربية
              </span>
              <span className="rounded-full border px-3 py-1" style={{ borderColor: 'var(--gd-border)' }}>
                ENCG Tanger
              </span>
            </div>
          </div>

          {/* Card 2: The Timekeeper */}
          <button
            type="button"
            onClick={onLaunch}
            className="gd-glass-panel gd-glass-rim group relative flex flex-col justify-between overflow-hidden rounded-[24px] p-6 text-start transition-transform duration-300 hover:-translate-y-1 sm:rounded-[26px] sm:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute top-3 left-1/2 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-black/15 dark:bg-white/30"
            />
            <div className="relative z-10 flex items-center justify-between">
              <span
                className="rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-wider uppercase"
                style={{
                  backgroundColor: dark ? 'rgba(212, 175, 55, 0.22)' : 'rgba(128, 0, 32, 0.12)',
                  color: dark ? '#E5C35A' : '#800020',
                }}
              >
                02 · {T.title}
              </span>
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(128, 0, 32, 0.08)',
                  color: dark ? '#D4AF37' : '#800020',
                }}
              >
                <PrecisionDialIcon className="h-7 w-7" />
              </div>
            </div>
            <div className="relative z-10 mt-7">
              <h2 className="font-display flex items-center gap-2 text-3xl font-semibold leading-tight text-[var(--gd-ink)]">
                <span>{L.cards[3].t}</span>
                <ArrowUpRight className="rtl-flip h-6 w-6 text-[#800020] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-[#D4AF37]" />
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--gd-muted)]">{L.cards[2].d}</p>
            </div>
            <div className="relative z-10 mt-8 flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--gd-muted)]">
              <span className="rounded-full border px-3 py-1" style={{ borderColor: 'var(--gd-border)' }}>
                Brass Bell &amp; Gavel
              </span>
              <span className="rounded-full border px-3 py-1" style={{ borderColor: 'var(--gd-border)' }}>
                Projector Sync
              </span>
            </div>
          </button>
        </motion.div>
      </main>

      {/* Hairline Footer */}
      <footer
        className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t pt-4 text-[11px] font-medium text-[var(--gd-muted)]"
        style={{ borderColor: 'var(--gd-border)' }}
      >
        <span>© {new Date().getFullYear()} The Great Debaters · ENCG Tanger</span>
        <span className="font-mono">35.7595° N, 5.8340° W · Tanger</span>
      </footer>
    </div>
  );
}
