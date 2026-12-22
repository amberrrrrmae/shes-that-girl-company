import React from "react";

export type TileTone = "powder" | "blush" | "butter" | "sage";

interface HeroRevenueTileProps {
  totalRevenue: number;
  deltaText?: string;
  subtitle?: string;
  series?: { label: string; revenue: number }[];
}

const DEFAULT_LINE_PATH =
  "M0 96 C 40 60, 90 34, 140 34 S 220 76, 268 88 S 380 96, 430 94 S 520 100, 560 112";

function buildSmoothWave(series?: { label: string; revenue: number }[]) {
  if (!series || series.length < 2) {
    return {
      line: DEFAULT_LINE_PATH,
      area: `${DEFAULT_LINE_PATH} L560 170 L0 170 Z`,
    };
  }
  const values = series.map((s) => Math.max(0, s.revenue));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, idx) => {
    const x = Math.round((idx / (values.length - 1)) * 560);
    // Map higher values near y=32, lower values near y=104 so curve never hugs bottom edge
    const y = Math.round(104 - ((v - min) / span) * 72);
    return { x, y };
  });

  let line = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = Math.round((p0.x + p1.x) / 2);
    line += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return {
    line,
    area: `${line} L560 170 L0 170 Z`,
  };
}

export const HeroRevenueTile: React.FC<HeroRevenueTileProps> = ({
  totalRevenue,
  deltaText,
  subtitle = "vs previous period",
  series,
}) => {
  const whole = Math.round(totalRevenue).toLocaleString();
  const wave = buildSmoothWave(series);

  return (
    <div className="tile hero">
      <div className="row">
        <span className="lbl">Total revenue</span>
        <span className="live">
          <i />
          Live
        </span>
      </div>
      <div className="big num">
        <small>₱</small>
        {whole}
        <small>.00</small>
      </div>
      <div className="sub">
        {deltaText && <span className="delta num">{deltaText}</span>}
        {subtitle}
      </div>
      <svg viewBox="0 0 560 170" aria-label="Revenue trend" role="img">
        <defs>
          <linearGradient id="hf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FBF3E6" stopOpacity=".28" />
            <stop offset="1" stopColor="#FBF3E6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={wave.area} fill="url(#hf)" />
        <path
          d={wave.line}
          fill="none"
          stroke="#FBF3E6"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface BentoTileProps {
  tone: TileTone;
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  delta?: { text: string; direction: "up" | "down" } | null;
}

export const BentoTile: React.FC<BentoTileProps> = ({
  tone,
  icon,
  label,
  value,
  meta,
  delta,
}) => {
  return (
    <div className={`tile t-${tone}`}>
      <div className="row">
        <span className="chip">{icon}</span>
        {delta && <span className={`delta ${delta.direction} num`}>{delta.text}</span>}
      </div>
      <div className="lbl">{label}</div>
      <div className="val num">{value}</div>
      {meta && <div className="meta num">{meta}</div>}
    </div>
  );
};
