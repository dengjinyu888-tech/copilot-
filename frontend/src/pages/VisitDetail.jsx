import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Card, SectionLabel, Button, Badge, Avatar, Skeleton, Empty } from '../components/ui/index.jsx';

export default function VisitDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(false);
    api.visit(id)
      .then(v => { setVisit(v); setSummary(v.summary || ''); setFeedback(v.feedback || ''); })
      .catch(() => setError(true));
  }, [id]);

  const save = async () => {
    setSaving(true);
    await api.updateVisit(id, { summary, feedback, status: 'completed' });
    setSaving(false); setEditing(false);
    setVisit(v => ({ ...v, summary, feedback, status: 'completed' }));
  };

  if (error) return <div style={{ maxWidth: 720, margin: '0 auto' }}><Card><Empty icon="⚠️" text="拜访详情加载失败" action="重试" onAction={() => { setError(false); api.visit(id).then(v => { setVisit(v); setSummary(v.summary || ''); setFeedback(v.feedback || ''); }).catch(() => setError(true)); }} /></Card></div>;
  if (!visit) return <div style={{ maxWidth: 720, margin: '0 auto' }}><Skeleton h={80} style={{ borderRadius: 14, marginBottom: 12 }} /><Skeleton h={120} style={{ borderRadius: 14 }} /></div>;

  return (
    <div className="pb-nav" style={{ maxWidth: 720, margin: '0 auto' }}>
      <button onClick={() => navigate(-1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: 13, marginBottom: 10, padding: 0 }}>‹ 返回</button>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 17, color: 'var(--ink)' }}>{visit.channel_name}</span>
          <span className={`tag ${visit.status === 'completed' ? 'tag-completed' : 'tag-planned'}`}>{visit.status === 'completed' ? '已完成' : '计划中'}</span>
        </div>
        <div className="tnum" style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>{visit.date} {visit.time}</div>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {visit.contacts?.length > 0 && (
          <div>
            <SectionLabel>参与人</SectionLabel>
            <Card>
              {visit.contacts.map(c => (
                <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '4px 0' }}>
                  <Avatar name={c.name} brand />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{c.title}</div>
                  </div>
                  {c.line && <Badge>{c.line}</Badge>}
                </div>
              ))}
            </Card>
          </div>
        )}

        {visit.purpose && (
          <div>
            <SectionLabel>拜访目的</SectionLabel>
            <Card><p style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>{visit.purpose}</p></Card>
          </div>
        )}

        <div>
          <SectionLabel extra={<button onClick={() => setEditing(e => !e)} style={{ fontSize: 12, color: 'var(--brand)', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 600 }}>{editing ? '取消' : '编辑'}</button>}>拜访纪要</SectionLabel>
          <Card>
            {editing ? (
              <textarea className="input-field" value={summary} onChange={e => setSummary(e.target.value)} placeholder="记录本次拜访的主要内容…" rows={4} style={{ resize: 'vertical' }} />
            ) : (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: summary ? 'var(--ink)' : 'var(--text-3)' }}>{summary || '暂无纪要，点击编辑补充'}</p>
            )}
          </Card>
        </div>

        <div>
          <SectionLabel>渠道反馈</SectionLabel>
          <Card>
            {editing ? (
              <textarea className="input-field" value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="记录渠道对产品/服务的反馈…" rows={3} style={{ resize: 'vertical' }} />
            ) : (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: feedback ? 'var(--ink)' : 'var(--text-3)' }}>{feedback || '暂无反馈'}</p>
            )}
          </Card>
        </div>

        {visit.todos?.length > 0 && (
          <div>
            <SectionLabel>跟进待办</SectionLabel>
            <Card>
              {visit.todos.map(t => (
                <div key={t.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '4px 0' }}>
                  <span style={{ color: t.status === 'overdue' ? 'var(--brand)' : 'var(--text-3)' }}>•</span>
                  <span style={{ flex: 1, fontSize: 14 }}>{t.content}</span>
                  {t.due_date && <span className="tnum" style={{ fontSize: 12, color: 'var(--text-3)' }}>{t.due_date}</span>}
                </div>
              ))}
            </Card>
          </div>
        )}

        {editing && <Button style={{ width: '100%' }} loading={saving} onClick={save}>保存并完成拜访</Button>}
      </div>
    </div>
  );
}
