import { Ring, Sparkline } from './Viz.jsx';
export { Ring, Sparkline, Bar, StackBar, HeatGrid, Donut } from './Viz.jsx';

/* 卡片 */
export function Card({ children, hover, style, className = '', ...rest }) {
  return (
    <div className={`card ${hover ? 'card-hover' : ''} ${className}`} style={style} {...rest}>
      {children}
    </div>
  );
}

/* 平行四边形分区标题 */
export function SectionLabel({ children, extra }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <span className="section-label"><span>{children}</span></span>
      {extra}
    </div>
  );
}

/* 分级 / 条线 Badge */
const BADGE_MAP = {
  自营: 'badge-line', 资管: 'badge-blue', 财富: 'badge-gold', 经纪: 'badge-slate', 其他: 'badge-slate',
  S: 'badge-line', A: 'badge-gold', B: 'badge-blue', C: 'badge-slate',
};
export function Badge({ children, variant }) {
  const cls = BADGE_MAP[children] || BADGE_MAP[variant] || 'badge-slate';
  return <span className={`badge ${cls}`}>{children}</span>;
}

/* 按钮 */
export function Button({ children, variant = 'primary', loading, disabled, style, ...rest }) {
  return (
    <button className={variant === 'primary' ? 'btn-primary' : 'btn-ghost'}
      disabled={disabled || loading} style={style} {...rest}>
      {loading && <span className="spinner" />}
      {children}
    </button>
  );
}

/* KPI 瓦片 —— variant: default(白卡) | hero(红渐变) */
export function KPITile({ label, value, unit, sub, trend, ring, spark, variant = 'default', icon }) {
  const isHero = variant === 'hero';
  return (
    <div className="tile" style={isHero ? {
      background: 'var(--brand-grad)', color: '#fff', boxShadow: 'var(--sh-brand)',
    } : {}}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, color: isHero ? 'rgba(255,255,255,.85)' : 'var(--text-2)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
            {icon}{label}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span className="tnum" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, color: isHero ? '#fff' : 'var(--ink)' }}>{value}</span>
            {unit && <span style={{ fontSize: 12, color: isHero ? 'rgba(255,255,255,.8)' : 'var(--text-3)' }}>{unit}</span>}
          </div>
          {sub && (
            <div style={{ fontSize: 11, marginTop: 6, color: isHero ? 'rgba(255,255,255,.85)' : (trend === 'up' ? 'var(--c-green)' : trend === 'down' ? 'var(--brand)' : 'var(--text-3)') }}>
              {trend === 'up' ? '▲ ' : trend === 'down' ? '▼ ' : ''}{sub}
            </div>
          )}
        </div>
        {ring !== undefined && <Ring value={ring} size={52} stroke={6} label={`${ring}%`} color={isHero ? '#fff' : undefined} track={isHero ? 'rgba(255,255,255,.25)' : undefined} />}
      </div>
      {spark && <div style={{ marginTop: 10 }}><Sparkline data={spark} width={140} height={30} color={isHero ? '#fff' : '#C00000'} fill={!isHero} /></div>}
    </div>
  );
}

/* 热度点 */
export function HeatDots({ heat = 0, onLight = '#C00000', off = '#E2E5EA', size = 7 }) {
  return (
    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} className="heat-dot" style={{ width: size, height: size, background: i <= heat ? onLight : off }} />
      ))}
    </span>
  );
}

/* 头像 */
export function Avatar({ name = '', size = 36, brand }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: brand ? 'var(--brand-soft)' : '#F1F3F6',
      color: brand ? 'var(--brand)' : '#5B6470',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.42, fontWeight: 700,
    }}>
      {name[0] || '?'}
    </div>
  );
}

/* 骨架行 */
export function Skeleton({ h = 14, w = '100%', style }) {
  return <div className="skeleton" style={{ height: h, width: w, ...style }} />;
}
export function SkeletonCard() {
  return (
    <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <Skeleton h={40} w={40} style={{ borderRadius: 10, flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <Skeleton h={13} w="60%" style={{ marginBottom: 8 }} />
        <Skeleton h={11} w="40%" />
      </div>
    </div>
  );
}

/* 空状态 */
export function Empty({ icon = '📭', text, action, onAction }) {
  return (
    <div style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 13, padding: '28px 0' }}>
      <div style={{ fontSize: 32, marginBottom: 8, opacity: .5 }}>{icon}</div>
      <div>{text}</div>
      {action && <button onClick={onAction} className="btn-ghost" style={{ marginTop: 12, fontSize: 13, padding: '6px 16px' }}>{action}</button>}
    </div>
  );
}
