// 数据可视化三件套 —— 环形 / 迷你折线 / 堆叠条·进度条，统一红系配色
const BRAND = '#C00000';
const BRAND_BRIGHT = '#E2231A';

let _gradSeq = 0;
function uid(p) { return `${p}-${(_gradSeq++).toString(36)}`; }

/* 环形进度 */
export function Ring({ value = 0, size = 64, stroke = 7, color = BRAND, track = '#F0E3E3', label, sub }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (pct / 100) * c;
  const gid = uid('ring');

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={BRAND_BRIGHT} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {dash > 0 && (
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={`url(#${gid})`}
            strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={`${dash} ${c - dash}`} />
        )}
      </svg>
      {(label !== undefined) && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
          <span className="tnum" style={{ fontSize: size * 0.26, fontWeight: 700, color: 'var(--ink)' }}>{label}</span>
          {sub && <span style={{ fontSize: size * 0.14, color: 'var(--text-3)', marginTop: 2 }}>{sub}</span>}
        </div>
      )}
    </div>
  );
}

/* 迷你折线 */
export function Sparkline({ data = [], width = 96, height = 32, color = BRAND, fill = true }) {
  if (!data.length) return null;
  const max = Math.max(...data), min = Math.min(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1 || 1);
  const pts = data.map((d, i) => [i * step, height - ((d - min) / range) * (height - 4) - 2]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const gid = uid('spark');

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${gid})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length-1][0]} cy={pts[pts.length-1][1]} r="2.6" fill={color} />
    </svg>
  );
}

/* 多段环形（类型分布等）—— segments: [{value,color,label}] */
export function Donut({ segments = [], size = 96, stroke = 14, centerLabel, centerSub }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#EEF0F3" strokeWidth={stroke} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle key={i} cx={size/2} cy={size/2} r={r} fill="none" stroke={s.color}
              strokeWidth={stroke} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
          );
          offset += len;
          return el;
        })}
      </svg>
      {centerLabel !== undefined && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.1 }}>
          <span className="tnum" style={{ fontSize: size * 0.22, fontWeight: 800, color: 'var(--ink)' }}>{centerLabel}</span>
          {centerSub && <span style={{ fontSize: size * 0.12, color: 'var(--text-3)' }}>{centerSub}</span>}
        </div>
      )}
    </div>
  );
}

/* 进度条 */
export function Bar({ value = 0, color = BRAND, height = 8, track = '#EEF0F3', showGrad = true }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div style={{ background: track, borderRadius: 999, height, overflow: 'hidden', width: '100%' }}>
      <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999,
        background: showGrad ? 'var(--brand-grad)' : color, transition: 'width .4s ease' }} />
    </div>
  );
}

/* 堆叠条 —— segments: [{value, color, label}] */
export function StackBar({ segments = [], height = 10 }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div>
      <div style={{ display: 'flex', height, borderRadius: 999, overflow: 'hidden', background: '#EEF0F3' }}>
        {segments.map((s, i) => (
          <div key={i} title={s.label} style={{ width: `${(s.value/total)*100}%`, background: s.color, transition: 'width .4s ease' }} />
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 8 }}>
        {segments.map((s, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-2)' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
            {s.label} <span className="tnum" style={{ color: 'var(--ink)', fontWeight: 600 }}>{s.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* 覆盖度热力格 —— items: [{label, level 0-4}] */
export function HeatGrid({ items = [] }) {
  const colors = ['#F1F3F6', '#FAD9D6', '#F2A39C', '#DB5A50', '#C00000'];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(54px, 1fr))', gap: 6 }}>
      {items.map((it, i) => (
        <div key={i} title={`${it.label} · 活跃度${it.level}`}
          style={{ background: colors[it.level] || colors[0], borderRadius: 8, padding: '8px 6px',
            textAlign: 'center', color: it.level >= 3 ? '#fff' : 'var(--text-2)' }}>
          <div style={{ fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.label}</div>
        </div>
      ))}
    </div>
  );
}
