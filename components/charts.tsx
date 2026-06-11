"use client";

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** 环形饼图 */
export function DonutChart({ data, size = 200 }: { data: Slice[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2;
  const stroke = 26;
  let offset = 0;
  const circumference = 2 * Math.PI * r;

  if (total === 0) {
    return (
      <div className="flex items-center justify-center text-slate-500 text-sm" style={{ height: size }}>
        暂无数据
      </div>
    );
  }

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} className="-rotate-90 shrink-0">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#15203a" strokeWidth={stroke} />
        {data
          .filter((d) => d.value > 0)
          .map((d, i) => {
            const frac = d.value / total;
            const dash = frac * circumference;
            const seg = (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                style={{ transition: "stroke-dasharray 0.6s ease" }}
              />
            );
            offset += dash;
            return seg;
          })}
      </svg>
      <div className="flex flex-col gap-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: d.color }} />
            <span className="text-slate-300">{d.label}</span>
            <span className="mono text-slate-400 ml-auto pl-3">
              {d.value} ({total ? Math.round((d.value / total) * 100) : 0}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 水平柱状图 */
export function BarChart({ data }: { data: Slice[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex flex-col gap-3">
      {data.length === 0 && <div className="text-slate-500 text-sm">暂无数据</div>}
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 text-slate-300 truncate" title={d.label}>
            {d.label}
          </span>
          <div className="flex-1 h-5 bg-base-700/60 rounded overflow-hidden">
            <div
              className="h-full rounded flex items-center justify-end pr-2 text-[11px] font-semibold text-base-900"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: d.color, minWidth: d.value ? 22 : 0 }}
            >
              {d.value > 0 ? d.value : ""}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** 折线/面积趋势图 */
export function LineChart({
  points,
  height = 180,
  color = "#f43f5e",
}: {
  points: { label: string; value: number }[];
  height?: number;
  color?: string;
}) {
  const width = 520;
  const pad = 28;
  const max = Math.max(1, ...points.map((p) => p.value));
  const stepX = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;
  const scaleY = (v: number) => height - pad - (v / max) * (height - pad * 2);
  const coords = points.map((p, i) => [pad + i * stepX, scaleY(p.value)] as const);
  const line = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c[0]} ${c[1]}`).join(" ");
  const area = `${line} L ${pad + (points.length - 1) * stepX} ${height - pad} L ${pad} ${height - pad} Z`;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((g, i) => (
        <line
          key={i}
          x1={pad}
          x2={width - pad}
          y1={pad + g * (height - pad * 2)}
          y2={pad + g * (height - pad * 2)}
          stroke="#1e2a42"
          strokeDasharray="3 4"
        />
      ))}
      {points.length > 0 && <path d={area} fill="url(#trendFill)" />}
      {points.length > 0 && <path d={line} fill="none" stroke={color} strokeWidth={2.5} />}
      {coords.map((c, i) => (
        <g key={i}>
          <circle cx={c[0]} cy={c[1]} r={3.5} fill={color} />
          <text x={c[0]} y={height - 8} textAnchor="middle" className="fill-slate-500" fontSize={10}>
            {points[i].label}
          </text>
          {points[i].value > 0 && (
            <text x={c[0]} y={c[1] - 8} textAnchor="middle" className="fill-slate-300" fontSize={10}>
              {points[i].value}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
