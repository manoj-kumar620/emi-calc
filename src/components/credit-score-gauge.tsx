"use client";

import { ScoreBand } from "@/lib/credit-score";

const BAND_COLOR: Record<ScoreBand, string> = {
  Poor: "#ef4444",
  Fair: "#f59e0b",
  Good: "#eab308",
  "Very Good": "#22c55e",
  Excellent: "#16a34a",
};

const SIZE = 240;
const STROKE = 18;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R = CX - STROKE / 2;

// Map a value on the 300-900 scale to a point on the top semicircle (180° → 0°).
function point(value: number) {
  const fraction = Math.min(Math.max((value - 300) / 600, 0), 1);
  const angle = Math.PI - fraction * Math.PI; // radians, left → right
  return {
    fraction,
    x: CX + R * Math.cos(angle),
    y: CY - R * Math.sin(angle),
  };
}

const TRACK = point(900);

export function CreditScoreGauge({ score, band }: { score: number; band: ScoreBand }) {
  const tip = point(score);
  const color = BAND_COLOR[band];
  // Length of the full semicircular track, used to drive the dash offset.
  const arcLength = Math.PI * R;

  return (
    <div className="relative flex flex-col items-center">
      <svg width={SIZE} height={CY + STROKE} viewBox={`0 0 ${SIZE} ${CY + STROKE}`} role="img" aria-label={`Credit score ${score}, ${band}`}>
        {/* Background track */}
        <path
          d={`M ${STROKE / 2} ${CY} A ${R} ${R} 0 0 1 ${TRACK.x} ${TRACK.y}`}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
        {/* Colored progress */}
        <path
          d={`M ${STROKE / 2} ${CY} A ${R} ${R} 0 0 1 ${TRACK.x} ${TRACK.y}`}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={arcLength * (1 - tip.fraction)}
          style={{ transition: "stroke-dashoffset 900ms ease, stroke 400ms ease" }}
        />
        {/* Tip marker */}
        <circle cx={tip.x} cy={tip.y} r={STROKE / 2 + 1} fill="var(--surface)" stroke={color} strokeWidth={3} />
      </svg>

      <div className="-mt-20 flex flex-col items-center">
        <span className="text-5xl font-bold tracking-tight" style={{ color }}>
          {score}
        </span>
        <span className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">out of 900</span>
        <span
          className="mt-2 rounded-full px-3 py-1 text-sm font-semibold"
          style={{ backgroundColor: `${color}1a`, color }}
        >
          {band}
        </span>
      </div>

      <div className="mt-1 flex w-full max-w-[240px] justify-between text-[10px] text-[var(--foreground-muted)]">
        <span>300</span>
        <span>900</span>
      </div>
    </div>
  );
}
