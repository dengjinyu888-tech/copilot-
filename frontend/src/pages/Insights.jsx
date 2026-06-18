import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Card, SectionLabel, KPITile, Ring, Donut, Bar, StackBar, Sparkline, HeatGrid } from '../components/ui/index.jsx';
import { VISIT_TYPES, typeColor, EVENT_TYPE_COLORS } from '../lib/visitTypes.js';

export default function Insights() {
  const [d, setD] = useState(null);

  useEffect(() => {
    Promise.all([
      api.channels().catch(() => []),
      api.visits().catch(() => []),
      api.events().catch(() => []),
      api.productHoldings('511800').catch(() => null),
    ]).then(([channels, visits, events, holdings]) => setD({ channels, visits, events, holdings }));
  }, []);

  const agg = useMemo(() => {
    if (!d) return null;
    const { channels, visits } = d;
    const visited = new Set(visits.filter(v => v.status === 'completed').map(v => v.channel_id));
    const coverage = channels.length ? Math.round((visited.size / channels.length) * 100) : 0;
    const typeDist = VISIT_TYPES.map(t => ({ label: t, value: visits.filter(v => v.type === t).length, color: typeColor(t) })).filter(s => s.value > 0);
    const heat = channels.map(c => ({ label: c.canonical_name.split('·')[0], level: c.importance === 'S' ? 4 : c.importance === 'A' ? 3 : c.importance === 'B' ? 2 : 1 }));
    return { coverage, visitedCount: visited.size, typeDist, heat };
  }, [d]);

  if (!d || !agg) return <div className="ins-grid">{Array.from({length:4}).map((_,i)=><div key={i} className="skeleton" style={{height:140,borderRadius:14}}/>)}</div>;

  const { channels, events, holdings } = d;
  const feedback = [
    { product: '科创债ETF', count: 5, issue: '申购费偏高', tone: 'down' },
    { product: '信用债ETF', count: 3, issue: '久期偏长', tone: 'down' },
    { product: '自由现金流ETF', count: 4, issue: '策略受认可', tone: 'up' },
    { product: '有色金属ETF', count: 2, issue: '波动关注', tone: 'mid' },
  ];
  const maxFb = Math.max(...feedback.map(f => f.count));
  const objections = [
    { label: '费率', value: 8, color: '#C00000' }, { label: '业绩', value: 5, color: '#E0A100' },
    { label: '流动性', value: 3, color: '#4D9FFF' }, { label: '其他', value: 2, color: '#64748B' },
  ];

  return (
    <div className="pb-nav">
      <div className="grid-kpi" style={{ marginBottom: 16 }}>
        <KPITile variant="hero" label="覆盖渠道" value={channels.length} unit="家" sub="本季新增 3 家" />
        <KPITile label="整体覆盖率" value={agg.coverage} unit="%" ring={agg.coverage} sub={`已触达 ${agg.visitedCount}/${channels.length}`} trend="up" />
        <KPITile label="反馈条数" value={14} unit="条" spark={[3,5,4,7,6,9,11,14]} sub="近 30 天" />
        <KPITile label="进行中活动" value={events.length} unit="个" sub="首发/持营" />
      </div>

      <div className="ins-grid">
        <Section title="产品反馈聚合" extra="一键导 Excel">
          {feedback.map((f, i) => (
            <div key={i} style={{ padding: '9px 0', borderBottom: i < feedback.length - 1 ? '1px solid var(--line)' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{f.product}</span>
                <span style={{ fontSize: 12, color: f.tone === 'up' ? 'var(--c-green)' : f.tone === 'down' ? 'var(--brand)' : 'var(--text-2)' }}>
                  {f.tone === 'up' ? '👍' : f.tone === 'down' ? '⚠' : '•'} {f.issue}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1 }}><Bar value={(f.count / maxFb) * 100} showGrad={f.tone !== 'up'} color={f.tone === 'up' ? '#1F8B4C' : '#C00000'} /></div>
                <span className="tnum" style={{ fontSize: 12, color: 'var(--text-2)', minWidth: 40 }}>{f.count} 家</span>
              </div>
            </div>
          ))}
        </Section>

        <Section title="拜访类型分布">
          {agg.typeDist.length === 0 ? <div style={{ color: 'var(--text-3)', fontSize: 13 }}>暂无数据</div> : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Donut segments={agg.typeDist} size={104} stroke={18} centerLabel={agg.typeDist.reduce((s,x)=>s+x.value,0)} centerSub="场" />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {agg.typeDist.map(s => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
                    <span style={{ flex: 1, color: 'var(--text-2)' }}>{s.label}</span>
                    <span className="tnum" style={{ fontWeight: 600 }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>

        <Section title="异议聚类">
          <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>本季渠道异议分布</div>
          <StackBar segments={objections} height={12} />
        </Section>

        <Section title="覆盖度热力">
          <HeatGrid items={agg.heat} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>覆盖率</span>
            <Ring value={agg.coverage} size={52} stroke={6} label={`${agg.coverage}%`} />
          </div>
        </Section>

        <Section title="全产品保有趋势">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
            <div>
              <div className="tnum" style={{ fontSize: 24, fontWeight: 800 }}>52.6 <span style={{ fontSize: 13, color: 'var(--text-3)' }}>亿</span></div>
              <div style={{ fontSize: 12, color: 'var(--c-green)' }}>▲ 近 8 月 +18%</div>
            </div>
            <Sparkline data={[38, 40, 39, 43, 45, 48, 50, 52.6]} width={150} height={44} />
          </div>
          {holdings && (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 6 }}>科创债ETF 零售/机构（{holdings.totalAum} 亿）</div>
              <StackBar segments={[{ value: holdings.retail, color: '#C00000', label: '零售' }, { value: holdings.institution, color: '#E0A100', label: '机构' }]} />
            </div>
          )}
        </Section>

        <Section title="进行中 · 首发 / 持营">
          {events.map((e, i) => (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < events.length - 1 ? '1px solid var(--line)' : 'none' }}>
              <span style={{ minWidth: 44, textAlign: 'center', fontSize: 13, fontWeight: 800, color: EVENT_TYPE_COLORS[e.type] || '#C00000' }} className="tnum">D-{Math.max(0, e.daysLeft)}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{e.title}</div>
                <div className="tnum" style={{ fontSize: 11, color: 'var(--text-3)' }}>{e.start_date} ~ {e.end_date}</div>
              </div>
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: (EVENT_TYPE_COLORS[e.type]||'#C00000') + '18', color: EVENT_TYPE_COLORS[e.type] || '#C00000', fontWeight: 600 }}>{e.type}</span>
            </div>
          ))}
        </Section>
      </div>

      <style>{`.ins-grid{display:grid;grid-template-columns:1fr;gap:16px}@media(min-width:768px){.ins-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1024px){.ins-grid{grid-template-columns:repeat(3,1fr)}}.ins-grid>div{align-self:start}`}</style>
    </div>
  );
}

function Section({ title, extra, children }) {
  return (
    <div>
      <SectionLabel extra={extra && <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{extra}</span>}>{title}</SectionLabel>
      <Card>{children}</Card>
    </div>
  );
}
