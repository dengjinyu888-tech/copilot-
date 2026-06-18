import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Card, SectionLabel, Button, HeatDots, Skeleton } from '../components/ui/index.jsx';

export default function Brief() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState(null);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.visit(id), api.visitBrief(id)]).then(([v, b]) => {
      setVisit(v); setBrief(b); setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <BriefSkeleton />;
  if (!visit) return <Card><div style={{ padding: 12, color: 'var(--text-2)' }}>拜访不存在</div></Card>;

  const c = (visit.contacts || [])[0];

  return (
    <div className="pb-nav" style={{ maxWidth: 720, margin: '0 auto' }}>
      <button onClick={() => navigate(-1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: 13, marginBottom: 10, padding: 0 }}>‹ 返回</button>

      {/* Hero 头卡 */}
      <div style={{ background: 'var(--brand-grad)', borderRadius: 'var(--r-card)', padding: '16px 18px', color: '#fff', boxShadow: 'var(--sh-brand)', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,.85)' }}>拜访简报</span>
          <span className="tnum" style={{ fontSize: 13, fontWeight: 600 }}>{visit.time} · 今天</span>
        </div>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{visit.channel_name}</div>
        {c && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, fontSize: 13, color: 'rgba(255,255,255,.9)' }}>
            <span>{c.name} · {c.title} · {c.line}</span>
            <HeatDots heat={c.heat} onLight="#fff" off="rgba(255,255,255,.35)" size={6} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {brief?.cooperation && (
          <Section title="当前合作 / 近况">
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: 'var(--ink)' }}>{brief.cooperation}</p>
          </Section>
        )}

        {brief?.lastVisit && (
          <Section title={`上次拜访 ${brief.lastVisit.date && brief.lastVisit.date !== '--' ? '（' + brief.lastVisit.date + '）' : ''}`}>
            <p style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.7, color: 'var(--ink)' }}>{brief.lastVisit.summary}</p>
            {brief.lastVisit.pending && brief.lastVisit.pending !== '无' && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: 'var(--brand-soft)', borderRadius: 8, padding: '8px 10px' }}>
                <span style={{ color: 'var(--brand)' }}>⚠</span>
                <span style={{ fontSize: 13, color: 'var(--brand)', fontWeight: 500 }}>未结：{brief.lastVisit.pending}</span>
              </div>
            )}
          </Section>
        )}

        {brief?.suggestedTopics?.length > 0 && (
          <Section title="本次建议议题">
            {brief.suggestedTopics.map((t, i) => <TopicRow key={i} index={i + 1} {...t} />)}
          </Section>
        )}

        {brief?.materials?.length > 0 && (
          <Section title="随身材料">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {brief.materials.map((m, i) => <MaterialChip key={i} name={m} />)}
            </div>
          </Section>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <Button style={{ flex: 1 }} onClick={() => navigate(`/visits/${id}`)}>开始拜访</Button>
          <Button variant="ghost" style={{ flex: 1 }} onClick={() => navigate(`/visits/${id}`)}>快速记录</Button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <SectionLabel>{title}</SectionLabel>
      <Card>{children}</Card>
    </div>
  );
}

function TopicRow({ index, title, reason }) {
  const [adopted, setAdopted] = useState(false);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
      <span className="tnum" style={{ background: 'var(--brand-soft)', color: 'var(--brand)', borderRadius: 6, padding: '2px 8px', fontSize: 12, fontWeight: 700, minWidth: 24, textAlign: 'center' }}>{index}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2, lineHeight: 1.5 }}>{reason}</div>
      </div>
      <button onClick={() => setAdopted(a => !a)} style={{
        fontSize: 11, padding: '3px 10px', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font)',
        background: adopted ? 'var(--brand-grad)' : 'transparent', color: adopted ? '#fff' : 'var(--brand)',
        border: adopted ? 'none' : '1px solid var(--brand)', whiteSpace: 'nowrap',
      }}>{adopted ? '✓ 已采纳' : '采纳'}</button>
    </div>
  );
}

function MaterialChip({ name }) {
  const ext = name.includes('PPT') || name.includes('路演') ? '📊' : '📄';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#FAFBFC', border: '1px solid var(--line-2)', borderRadius: 8, padding: '6px 12px', fontSize: 13, cursor: 'pointer', color: 'var(--ink)' }}>
      <span>{ext}</span><span>{name}</span>
    </div>
  );
}

function BriefSkeleton() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <Skeleton h={120} style={{ borderRadius: 14, marginBottom: 16 }} />
      <Skeleton h={90} style={{ borderRadius: 14, marginBottom: 12 }} />
      <Skeleton h={90} style={{ borderRadius: 14 }} />
    </div>
  );
}
