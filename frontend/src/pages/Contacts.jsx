import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Card, Badge, Avatar, HeatDots, SkeletonCard, Empty, Button } from '../components/ui/index.jsx';
import { IconSearch } from '../components/layout/icons.jsx';
import { useIsDesktop } from '../lib/useMediaQuery.js';
import { useEscape } from '../lib/useEscape.js';

export default function Contacts() {
  const isDesktop = useIsDesktop();
  const [channels, setChannels] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([api.channels().catch(() => []), api.contacts({ q }).catch(() => [])])
      .then(([ch, ct]) => { setChannels(ch); setContacts(ct); setLoading(false); });
  }, [q]);

  const contactsByChannel = useMemo(() => {
    const m = {};
    contacts.forEach(c => { (m[c.channel_id] = m[c.channel_id] || []).push(c); });
    return m;
  }, [contacts]);

  // 层级：分公司(parent=null) → 营业部(children)
  const tree = useMemo(() => {
    const parents = channels.filter(c => !c.parent_id);
    const childrenOf = {};
    channels.forEach(c => { if (c.parent_id) (childrenOf[c.parent_id] = childrenOf[c.parent_id] || []).push(c); });
    return { parents, childrenOf };
  }, [channels]);

  return (
    <div className="pb-nav">
      <div style={{ position: 'relative', marginBottom: 16, maxWidth: 480 }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--text-3)' }}><IconSearch /></span>
        <input className="input-field" placeholder="搜索联系人姓名" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 40 }} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><SkeletonCard /><SkeletonCard /></div>
      ) : contacts.length === 0 ? (
        <Card><Empty icon="👥" text="暂无联系人，通过录入添加" /></Card>
      ) : isDesktop ? (
        <div className="master-detail">
          {/* 左：渠道树 */}
          <Card style={{ padding: 8, maxHeight: 'calc(100dvh - 130px)', overflowY: 'auto' }}>
            {tree.parents.map(p => (
              <ChannelTreeNode key={p.id} channel={p} children={tree.childrenOf[p.id] || []}
                contactsByChannel={contactsByChannel} selected={selected} onSelect={setSelected} />
            ))}
          </Card>
          {/* 右：详情面板 */}
          <div style={{ position: 'sticky', top: 76 }}>
            {selected ? <ContactPanel contact={selected} /> : (
              <Card><Empty icon="👈" text="从左侧选择一位联系人查看详情" /></Card>
            )}
          </div>
        </div>
      ) : (
        <MobileGrouped contactsByChannel={contactsByChannel} channels={channels} onSelect={setSelected} />
      )}

      {!isDesktop && selected && <ContactModal contact={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

/* 桌面树节点 */
function ChannelTreeNode({ channel, children, contactsByChannel, selected, onSelect, depth = 0 }) {
  const cts = contactsByChannel[channel.id] || [];
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px', marginLeft: depth * 10 }}>
        {channel.importance && <span className="badge" style={{ background: 'var(--brand-soft)', color: 'var(--brand)', minWidth: 18, justifyContent: 'center', padding: '0 5px' }}>{channel.importance}</span>}
        <span style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>{channel.canonical_name}</span>
        {channel.aum_scale ? <span className="tnum" style={{ fontSize: 11, color: 'var(--text-3)' }}>{channel.aum_scale}亿</span> : null}
      </div>
      {cts.map(c => (
        <button key={c.id} onClick={() => onSelect(c)} style={{
          display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left',
          padding: '7px 8px', marginLeft: depth * 10 + 8, border: 'none', cursor: 'pointer', borderRadius: 8, fontFamily: 'var(--font)',
          background: selected?.id === c.id ? 'var(--brand-soft)' : 'transparent',
        }}>
          <Avatar name={c.name} size={26} brand={selected?.id === c.id} />
          <span style={{ flex: 1, fontSize: 13, fontWeight: selected?.id === c.id ? 600 : 400, color: selected?.id === c.id ? 'var(--brand)' : 'var(--ink)' }}>{c.name}</span>
          {c.line && <Badge>{c.line}</Badge>}
        </button>
      ))}
      {children.map(ch => (
        <ChannelTreeNode key={ch.id} channel={ch} children={[]} contactsByChannel={contactsByChannel} selected={selected} onSelect={onSelect} depth={depth + 1} />
      ))}
    </div>
  );
}

/* 桌面右栏详情 */
function ContactPanel({ contact }) {
  return (
    <Card>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
        <Avatar name={contact.name} size={56} brand />
        <div>
          <div style={{ fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
            {contact.name} {contact.line && <Badge>{contact.line}</Badge>}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{contact.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{contact.channel_name}</div>
        </div>
      </div>
      <ContactInfo contact={contact} />
      <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
        {contact.phone && <a href={`tel:${contact.phone}`} className="btn-ghost" style={{ flex: 1, textDecoration: 'none' }}>📞 拨打</a>}
        <Button style={{ flex: 1 }}>去拜访</Button>
      </div>
    </Card>
  );
}

function ContactInfo({ contact }) {
  return (
    <div>
      <InfoRow label="热度" value={<HeatDots heat={contact.heat} />} />
      {contact.phone && <InfoRow label="电话" value={<span className="tnum">{contact.phone}</span>} />}
      {contact.wechat && <InfoRow label="微信" value={contact.wechat} />}
      {contact.relation_note && <InfoRow label="备注" value={contact.relation_note} />}
    </div>
  );
}

/* 手机：分组卡 + 弹窗 */
function MobileGrouped({ contactsByChannel, channels, onSelect }) {
  const byName = {};
  channels.forEach(ch => { byName[ch.id] = ch.canonical_name; });
  const groups = Object.entries(contactsByChannel).filter(([, cts]) => cts.length);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {groups.map(([chId, cts]) => (
        <Card key={chId} style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ background: 'var(--brand-grad)', color: '#fff', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{byName[chId] || cts[0].channel_name}</span>
            <span className="tnum" style={{ fontSize: 12, color: 'rgba(255,255,255,.85)' }}>{cts.length} 人</span>
          </div>
          {cts.map((c, i) => (
            <div key={c.id} onClick={() => onSelect(c)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', cursor: 'pointer', borderTop: i ? '1px solid var(--line)' : 'none' }}>
              <Avatar name={c.name} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>{c.name} {c.line && <Badge>{c.line}</Badge>}</div>
                <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{c.title}</div>
              </div>
              <HeatDots heat={c.heat} />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}

function ContactModal({ contact, onClose }) {
  useEscape(onClose);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()} style={{ maxWidth: 480, margin: '0 auto', borderRadius: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Avatar name={contact.name} size={48} brand />
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, display: 'flex', alignItems: 'center', gap: 6 }}>{contact.name} {contact.line && <Badge>{contact.line}</Badge>}</div>
              <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{contact.title}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ fontSize: 22, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 14 }}>{contact.channel_name}</div>
        <ContactInfo contact={contact} />
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          {contact.phone && <a href={`tel:${contact.phone}`} className="btn-ghost" style={{ flex: 1, textDecoration: 'none' }}>📞 拨打</a>}
          <Button style={{ flex: 1 }}>去拜访</Button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', gap: 12, padding: '9px 0', borderBottom: '1px solid var(--line)', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: 'var(--text-3)', width: 44, flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 14 }}>{value}</span>
    </div>
  );
}
