import { useRef } from 'react';
import { openDemo } from '../demo/demoStore';

export type Tone = 'dark' | 'light' | 'photo';
/** The drawn status bar from the design. Holding it for a moment opens the demo panel. */
export function StatusBar({ tone = 'dark' }: { tone?: Tone }) {
  const timer = useRef(0);
  const stop = () => clearTimeout(timer.current);
  return (
    <div className={'statusbar ' + tone} aria-hidden="true" data-testid="statusbar" style={{ color: tone === 'dark' ? 'var(--text)' : 'var(--surface)' }}
      onPointerDown={() => { stop(); timer.current = window.setTimeout(openDemo, 600); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>
      <svg width="390" height="44" viewBox="0 0 390 44" fill="currentColor">
        <path d="M37.85 28.16Q36.82 28.16 36.02 27.75Q35.22 27.34 34.72 26.63Q34.23 25.93 34.1 25.02H36.05Q36.2 25.66 36.66 26.05Q37.12 26.45 37.85 26.45Q38.62 26.45 39.15 26Q39.68 25.55 39.96 24.71Q40.24 23.87 40.24 22.69H40.16Q39.9 23.16 39.48 23.5Q39.06 23.84 38.54 24.03Q38.02 24.21 37.42 24.21Q36.46 24.21 35.68 23.75Q34.9 23.29 34.45 22.48Q34 21.67 34 20.63Q34 19.55 34.5 18.68Q35 17.82 35.9 17.32Q36.79 16.83 37.98 16.84Q38.76 16.84 39.5 17.12Q40.25 17.39 40.84 18Q41.44 18.62 41.8 19.64Q42.15 20.66 42.15 22.18Q42.15 23.59 41.85 24.7Q41.55 25.81 40.99 26.58Q40.42 27.35 39.63 27.75Q38.84 28.16 37.85 28.16ZM37.94 22.7Q38.39 22.7 38.77 22.53Q39.15 22.36 39.43 22.06Q39.71 21.77 39.87 21.39Q40.02 21 40.02 20.57Q40.02 20 39.76 19.52Q39.49 19.04 39.03 18.75Q38.57 18.45 37.97 18.45Q37.39 18.45 36.93 18.74Q36.47 19.02 36.19 19.51Q35.92 19.99 35.92 20.59Q35.92 21.18 36.19 21.66Q36.45 22.14 36.91 22.42Q37.36 22.7 37.94 22.7ZM45.32 28.13Q44.82 28.13 44.48 27.79Q44.14 27.45 44.14 26.94Q44.14 26.45 44.48 26.11Q44.82 25.77 45.32 25.77Q45.82 25.77 46.16 26.11Q46.51 26.45 46.51 26.94Q46.51 27.45 46.16 27.79Q45.82 28.13 45.32 28.13ZM45.32 22.49Q44.82 22.49 44.48 22.15Q44.14 21.81 44.14 21.3Q44.14 20.81 44.48 20.47Q44.82 20.13 45.32 20.13Q45.82 20.13 46.16 20.47Q46.51 20.81 46.51 21.3Q46.51 21.81 46.16 22.15Q45.82 22.49 45.32 22.49ZM48.52 25.96V24.38L53.19 17H54.49V19.24H53.7L50.54 24.24V24.33H57.06V25.96ZM53.76 28V25.48L53.79 24.77V17H55.65V28ZM63.09 17V28H61.14V18.76H61.06L58.5 20.6V18.73L60.91 17Z" />
        <rect x="303" y="23.5" width="3" height="4.5" rx="0.75" /><rect x="307.5" y="22" width="3" height="6" rx="0.75" /><rect x="312" y="20" width="3" height="8" rx="0.75" /><rect x="316.5" y="18" width="3" height="10" rx="0.75" />
        <path d="M331.06 25.91A3.1 3.1 0 0 1 335.44 25.91L333.25 28.10ZM328.65 23.50A6.5 6.5 0 0 1 337.85 23.50L336.36 24.99A4.4 4.4 0 0 0 330.14 24.99ZM326.11 20.96A10.1 10.1 0 0 1 340.39 20.96L338.84 22.51A7.9 7.9 0 0 0 327.66 22.51Z" stroke="currentColor" strokeWidth="0.4" strokeLinejoin="round" />
        <rect x="345.5" y="17.5" width="22" height="11" rx="2.6" fill="none" stroke="currentColor" /><rect x="347" y="19" width="12" height="8" rx="1" /><path d="M369 21v4a2.2 2.2 0 0 0 1-2 2.2 2.2 0 0 0-1-2Z" />
        </svg>
    </div>
  );
}
