import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Card, SectionLabel, KPITile, Ring, Donut, StackBar, HeatGrid, Avatar, Badge, SkeletonCard, Empty } from '../components/ui/index.jsx';
import { VISIT_TYPES, typeColor, EVENT_TYPE_COLORS } from '../lib/visitTypes.js';

const REVISIT_THRESHOLD = 21; // 久未拜访阈值（天）

export default function Dashboard() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];
  const ym = today.slice(0, 7);
  const [d, setD] = useState(null);

  const weekday = ['周日','周一','周二','周三','周四','周五','周六'][new Date().getDay()];
  const dateStr = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });

  useEffect(() => {
    Promise.all([
      api.visits({ date: today }).catch(() => []),
      api.visits().catch(() => []),
      api.actionItems().catch(() => []),
      api.channels().catch(() => []),
      api.pendingCaptures().catch(() => []),
      api.events().catch(() => []),
      api.productHoldings('511800').catch(() => null),
    ]).then(([todayV, all, todos, channels, pending, events, holdings]) =>
      setD({ todayV, all, todos: todos.filter(t => t.status !== 'done'), channels, pending, events, holdings }));
  }, [today]);

  const agg = useMemo(() => {
    if (!d) return null;
    const { all, channels } = d;
    // 本月"已发生"拜访（本月内、日期不晚于今天）——口径与覆盖率/类型分布一致
    const monthVisits = all.filter(v => (v.date || '').startsWith(ym) && v.date <= today);
    const completed = all.filter(v => v.status === 'completed');
    const visitedChannels = new Set(completed.map(v => v.channel_id));
    const coverage = channels.length ? Math.round((visitedChannels.size / channels.length) * 100) : 0;
    const revisit = channels.filter(c => (c.last_visit_days ?? 999) >= REVISIT_THRESHOLD)
      .sort((a, b) => (b.last_visit_days ?? 0) - (a.last_visit_days ?? 0));
    // 近 14 天趋势
    const trend = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(Date.now() - (13 - i) * 86400000).toISOString().split('T')[0];
      return all.filter(v => v.date === day).length;
    });
    // 类型分布（已完成拜访的构成，与覆盖率同口径）
    const typeDist = VISIT_TYPES.map(t => ({ label: t, value: completed.filter(v => v.type === t).length, color: typeColor(t) }))
      .filter(s => s.value > 0);
    // 本周计划
    const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const weekPlan = all.filter(v => v.status === 'planned' && v.date > today && v.date <= weekEnd)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return { monthVisits, coverage, visitedCount: visitedChannels.size, revisit, trend, typeDist, weekPlan };
  }, [d, ym, today]);

  if (!d || !agg) return <DashSkeleton />;

  const { todayV, todos, channels, pending, events, holdings } = d;
  const overdue = todos.filter(t => t.status === 'overdue');
  const heat = channels.map(c => ({ label: c.canonical_name.split('·')[0], level: c.importance === 'S' ? 4 : c.importance === 'A' ? 3 : c.importance === 'B' ? 2 : 1 }));

  return (
    <div className="pb-nav dash-rows">
      {/* 手机概览条 */}
      <div className="mobile-only" style={{ background: 'var(--brand-grad)', borderRadius: 16, padding: '14px 16px', color: '#fff', boxShadow: 'var(--sh-brand)' }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>早上好，Tony</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,.85)', marginTop: 2 }}>{dateStr} {weekday} · 今天 {todayV.length} 场拜访</div>
      </div>

      {/* 行1 · KPI */}
      <div className="grid-kpi">
        <KPITile variant="hero" label="本月拜访" value={agg.monthVisits.length} unit="场" sub="较上月 +12%" spark={agg.trend} />
        <Clickable onClick={() => navigate('/visits')}>
          <KPITile label="待回访" value={agg.revisit.length} unit="家" ring={channels.length ? Math.round((1 - agg.revisit.length / channels.length) * 100) : 100} sub={`≥${REVISIT_THRESHOLD}天未访`} trend={agg.revisit.length > 3 ? 'down' : 'up'} />
        </Clickable>
        <KPITile label="渠道覆盖" value={agg.coverage} unit="%" ring={agg.coverage} sub={`已触达 ${agg.visitedCount}/${channels.length}`} />
        <Clickable onClick={() => navigate('/insights')}>
          <KPITile label="待确认录入" value={pending.length} unit="条" sub={pending.length ? '点击去确认' : '已全部归档'} />
        </Clickable>
      </div>

      {/* 行2 · 今日拜访(8) | 本周计划+待回访(4) */}
      <div className="grid-8-4">
        <div>
          <SectionLabel extra={todayV.length > 0 && <span className="tnum" style={{ fontSize: 12, color: 'var(--text-3)' }}>{todayV.length} 场</span>}>今日拜访</SectionLabel>
          {todayV.length === 0 ? <Card><Empty icon="📅" text="今天暂无计划拜访" action="去安排" onAction={() => navigate('/visits')} /></Card>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {todayV.map(v => <TodayVisitRow key={v.id} visit={v} onClick={() => navigate(`/visits/${v.id}/brief`)} />)}
              </div>}
        </div>
        <div>
          <SectionLabel>本周计划 / 待回访</SectionLabel>
          <Card style={{ marginBottom: 10 }}>
            <Label>本周计划（{agg.weekPlan.length}）</Label>
            {agg.weekPlan.length === 0 ? <Empty text="本周暂无新计划" />
              : agg.weekPlan.slice(0, 4).map(v => (
                <Row key={v.id} onClick={() => navigate(`/visits/${v.id}`)}>
                  <span className="tnum" style={{ fontSize: 12, color: 'var(--brand)', minWidth: 64 }}>{v.date.slice(5)} {v.time}</span>
                  <span style={{ flex: 1, fontSize: 13 }}>{v.channel_name?.split('·')[0]}</span>
                  <TypeTag type={v.type} />
                </Row>
              ))}
          </Card>
          <Card>
            <Label>久未回访（{agg.revisit.length}）</Label>
            {agg.revisit.slice(0, 4).map(c => (
              <Row key={c.id} onClick={() => navigate('/visits')}>
                <span style={{ flex: 1, fontSize: 13 }}>{c.canonical_name.split('·')[0]}</span>
                <span className="tnum overdue" style={{ fontSize: 12 }}>{c.last_visit_days}天</span>
              </Row>
            ))}
          </Card>
        </div>
      </div>

      {/* 行3 · 趋势 | 类型分布 | 覆盖热力 */}
      <div className="grid-3">
        <div>
          <SectionLabel>本月拜访趋势</SectionLabel>
          <Card><TrendChart data={agg.trend} /></Card>
        </div>
        <div>
          <SectionLabel>拜访类型分布</SectionLabel>
          <Card><TypeDist segments={agg.typeDist} /></Card>
        </div>
        <div>
          <SectionLabel>覆盖度热力</SectionLabel>
          <Card>
            <HeatGrid items={heat} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
              <span style={{ fontSize: 12, color: 'var(--text-2)' }}>整体覆盖率</span>
              <Ring value={agg.coverage} size={46} stroke={6} label={`${agg.coverage}%`} />
            </div>
          </Card>
        </div>
      </div>

      {/* 行4 · 保有概览 | 进行中首发持营 | 待跟进/录入 */}
      <div className="grid-3">
        <div>
          <SectionLabel>保有概览 · 科创债ETF</SectionLabel>
          <Card><HoldingsOverview holdings={holdings} /></Card>
        </div>
        <div>
          <SectionLabel>进行中 · 首发 / 持营</SectionLabel>
          {events.length === 0 ? <Card><Empty text="暂无进行中活动" /></Card>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {events.map(e => <CountdownCard key={e.id} ev={e} />)}
              </div>}
        </div>
        <div>
          <SectionLabel extra={overdue.length > 0 && <span className="tag tag-overdue tnum">{overdue.length} 逾期</span>}>待跟进</SectionLabel>
          {todos.length === 0 ? <Card><Empty text="暂无待跟进" /></Card>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[...overdue, ...todos.filter(t => t.status !== 'overdue')].slice(0, 5).map(t => <TodoRow key={t.id} todo={t} />)}
              </div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- 子组件 ---------- */
function Clickable({ children, onClick }) {
  return <div onClick={onClick} style={{ cursor: 'pointer' }}>{children}</div>;
}
function Label({ children }) {
  return <div style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600, marginBottom: 8 }}>{children}</div>;
}
function Row({ children, onClick }) {
  return <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderTop: '1px solid var(--line)', cursor: onClick ? 'pointer' : 'default' }}>{children}</div>;
}
function TypeTag({ type }) {
  return <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 999, background: typeColor(type) + '22', color: typeColor(type), fontWeight: 600 }}>{type}</span>;
}

function TodayVisitRow({ visit, onClick }) {
  const c = (visit.contacts || [])[0];
  return (
    <Card hover style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={onClick}>
      <div style={{ textAlign: 'center', minWidth: 46 }}>
        <div className="tnum" style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand)' }}>{visit.time || '--:--'}</div>
        <TypeTag type={visit.type} />
      </div>
      <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--line)' }} />
      <Avatar name={c?.name || '客'} brand />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{visit.channel_name}</div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
          {c?.name} · {c?.title} {c?.line && <Badge>{c.line}</Badge>}
        </div>
      </div>
      <span style={{ color: 'var(--brand)', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>进简报 ›</span>
    </Card>
  );
}

function TrendChart({ data }) {
  const total = data.reduce((s, x) => s + x, 0);
  const max = Math.max(...data, 1);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
        <span className="tnum" style={{ fontSize: 24, fontWeight: 800 }}>{total}</span>
        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>近 14 天拜访</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 64 }}>
        {data.map((v, i) => (
          <div key={i} title={`${v} 场`} style={{ flex: 1, height: `${(v / max) * 100}%`, minHeight: 3,
            background: i === data.length - 1 ? 'var(--brand-grad)' : '#F0D2D0', borderRadius: 3 }} />
        ))}
      </div>
    </div>
  );
}

function TypeDist({ segments }) {
  if (!segments.length) return <Empty text="暂无数据" />;
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Donut segments={segments} size={92} stroke={16} centerLabel={total} centerSub="场" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
        {segments.slice(0, 5).map(s => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
            <span style={{ flex: 1, color: 'var(--text-2)' }}>{s.label}</span>
            <span className="tnum" style={{ fontWeight: 600 }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HoldingsOverview({ holdings }) {
  if (!holdings) return <Empty text="暂无保有数据" />;
  const top = (holdings.byChannel || []).slice(0, 4);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 12 }}>
        <span className="tnum" style={{ fontSize: 24, fontWeight: 800 }}>{holdings.totalAum}</span>
        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>亿 · 零售 {holdings.retail} / 机构 {holdings.institution}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {top.map((c, i) => (
          <div key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
              <span style={{ color: 'var(--text-2)' }}>{c.channel}</span>
              <span className="tnum" style={{ fontWeight: 600 }}>{(c.retail + c.institution).toFixed(1)} 亿</span>
            </div>
            <StackBar segments={[{ value: c.retail, color: '#C00000', label: '零售' }, { value: c.institution, color: '#E0A100', label: '机构' }]} height={8} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CountdownCard({ ev }) {
  const color = EVENT_TYPE_COLORS[ev.type] || '#C00000';
  const urgent = ev.daysLeft <= 3;
  return (
    <Card style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ minWidth: 54, textAlign: 'center', background: color + '14', borderRadius: 10, padding: '8px 4px' }}>
        <div className="tnum" style={{ fontSize: 18, fontWeight: 800, color }}>D-{Math.max(0, ev.daysLeft)}</div>
        <div style={{ fontSize: 10, color: 'var(--text-3)' }}>剩{Math.max(0, ev.daysLeft)}天</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{ev.title}</div>
        <div className="tnum" style={{ fontSize: 11, color: 'var(--text-3)' }}>{ev.start_date} ~ {ev.end_date}</div>
      </div>
      <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: color + '18', color, fontWeight: 600 }}>{ev.type}</span>
    </Card>
  );
}

function TodoRow({ todo }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  const overdue = todo.status === 'overdue';
  return (
    <Card style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
      <span style={{ fontSize: 15, color: overdue ? 'var(--brand)' : 'var(--text-3)' }}>{overdue ? '⚠' : '○'}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className={overdue ? 'overdue' : ''} style={{ fontSize: 14 }}>{todo.content}</div>
        <div className="tnum" style={{ fontSize: 11, color: overdue ? 'var(--brand)' : 'var(--text-3)', marginTop: 1 }}>
          {todo.channel_name ? `${todo.channel_name.split('·')[0]} · ` : ''}{overdue ? `${todo.due_date} 已逾期` : (todo.due_date || '无期限')}
        </div>
      </div>
      <button onClick={() => api.doneActionItem(todo.id).then(() => setDone(true))} className="btn-ghost" style={{ fontSize: 12, padding: '4px 12px' }}>完成</button>
    </Card>
  );
}

function DashSkeleton() {
  return (
    <div className="dash-rows">
      <div className="grid-kpi">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 92, borderRadius: 12 }} />)}</div>
      <div className="grid-8-4"><SkeletonCard /><SkeletonCard /></div>
      <div className="grid-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
    </div>
  );
}
