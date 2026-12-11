/** Bespoke architectural SVG icons crafted for The Great Debaters ENCG Tanger */

export function HeraldicPodiumIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Architectural lectern & balanced scales */}
      <path
        d="M5 10.5L16 6L27 10.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 12H23.5L21.5 18.5H10.5L8.5 12Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M16 18.5V26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 26H21.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="9.2" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function PrecisionDialIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Chronograph bezel */}
      <circle cx="16" cy="17" r="10.5" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.35" />
      {/* Protected-time illuminated arc */}
      <path
        d="M16 6.5A10.5 10.5 0 0 1 26.2 19.6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Top crown & pushers */}
      <path d="M13.5 3.5H18.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 3.5V6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M23.5 8.5L25.5 6.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      {/* Precision needle */}
      <path d="M16 17L20.8 12.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="17" r="2" fill="currentColor" />
    </svg>
  );
}
