import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Card, StackBar, Skeleton, Empty } from '../components/ui/index.jsx';
import { IconSearch } from '../components/layout/icons.jsx';
import { useIsDesktop } from '../lib/useMediaQuery.js';
import { useEscape } from '../lib/useEscape.js';

const TYPE_LABELS = { bond_etf: '债券ETF', equity_etf: '股票ETF', mixed_etf: '混合ETF' };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);    // {fees, holdings}

  useEffect(() => {
    api.products({ q }).then(p => { setProducts(p); setLoading(false); });
  }, [q]);

  const open = (p) => {
    setDetail({ loading: true });
    Promise.all([api.productFees(p.code), api.productHoldings(p.code).catch(() => null)])
      .then(([fees, holdings]) => setDetail({ fees, holdings }));
  };

  return (
    <div className="pb-nav">
      <div style={{ position: 'relative', marginBottom: 16, maxWidth: 480 }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--text-3)' }}><IconSearch /></span>
        <input className="input-field" placeholder="搜索代码 / 名称 / 拼音首字母" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 40 }} />
      </div>

      {loading ? (
        <div className="prod-grid"><Skeleton h={70} style={{ borderRadius: 14 }} /><Skeleton h={70} style={{ borderRadius: 14 }} /></div>
      ) : products.length === 0 ? (
        <Card><Empty icon="🔍" text="没有匹配的产品" /></Card>
      ) : (
        <div className="prod-grid">
          {products.map(p => <ProductCard key={p.id} p={p} onClick={() => open(p)} />)}
        </div>
      )}

      {detail && <ProductDetail detail={detail} onClose={() => setDetail(null)} />}
      <style>{`.prod-grid{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:768px){.prod-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1024px){.prod-grid{grid-template-columns:repeat(3,1fr)}}`}</style>
    </div>
  );
}

function ProductCard({ p, onClick }) {
  const isBond = p.type === 'bond_etf';
  return (
    <Card hover style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }} onClick={onClick}>
      <div style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0,
        background: isBond ? 'linear-gradient(135deg,#E8F1FF,#D5E6FF)' : 'linear-gradient(135deg,#E7F6EE,#D3EFDF)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700,
        color: isBond ? '#2E6FD4' : '#1F8B4C' }}>{isBond ? '债' : '股'}ETF</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
        <div className="tnum" style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.code} · {TYPE_LABELS[p.type] || p.type}</div>
      </div>
      <span style={{ color: 'var(--brand)', fontSize: 20 }}>›</span>
    </Card>
  );
}

function ProductDetail({ detail, onClose }) {
  const isDesktop = useIsDesktop();
  const [tab, setTab] = useState('fees');
  useEscape(onClose);
  const loading = detail.loading;
  const d = detail.fees;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()} style={{ maxWidth: isDesktop ? 860 : 560, margin: '0 auto', borderRadius: 18 }}>
        {loading ? <Skeleton h={200} /> : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 18 }}>{d.name}</div>
                <div className="tnum" style={{ fontSize: 12, color: 'var(--text-3)' }}>{d.code} · {TYPE_LABELS[d.type]}</div>
              </div>
              <button onClick={onClose} style={{ fontSize: 22, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
            </div>

            {isDesktop ? (
              <>
                <div className="prod-detail-cols">
                  <div>
                    <div className="section-label" style={{ marginBottom: 10 }}><span>费率</span></div>
                    <FeeTable shareClasses={d.shareClasses || []} />
                  </div>
                  <div>
                    <div className="section-label" style={{ marginBottom: 10 }}><span>保有</span></div>
                    <HoldingsPanel holdings={detail.holdings} />
                  </div>
                </div>
                <div style={{ marginTop: 18 }}>
                  <div className="section-label" style={{ marginBottom: 10 }}><span>材料</span></div>
                  <MaterialList materials={d.materials || []} />
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 3, marginBottom: 16, background: '#F1F3F6', borderRadius: 10, padding: 3 }}>
                  {[['fees','费率'], ['holdings','保有'], ['materials','材料']].map(([k, l]) => (
                    <button key={k} onClick={() => setTab(k)} style={{
                      flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font)',
                      background: tab === k ? '#fff' : 'transparent', color: tab === k ? 'var(--brand)' : 'var(--text-2)', boxShadow: tab === k ? 'var(--sh)' : 'none',
                    }}>{l}</button>
                  ))}
                </div>
                {tab === 'fees' && <FeeTable shareClasses={d.shareClasses || []} />}
                {tab === 'holdings' && <HoldingsPanel holdings={detail.holdings} />}
                {tab === 'materials' && <MaterialList materials={d.materials || []} />}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function HoldingsPanel({ holdings }) {
  if (!holdings) return <Empty text="暂无保有数据" />;
  const total = holdings.totalAum || 1;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 8 }}>
          <span className="tnum" style={{ fontSize: 22, fontWeight: 800 }}>{holdings.totalAum}</span>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>亿（零售/机构拆分）</span>
        </div>
        <StackBar segments={[{ value: holdings.retail, color: '#C00000', label: '零售' }, { value: holdings.institution, color: '#E0A100', label: '机构' }]} height={12} />
      </div>
      <div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600, marginBottom: 8 }}>分渠道保有</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(holdings.byChannel || []).map((c, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                <span style={{ color: 'var(--text-2)' }}>{c.channel}</span>
                <span className="tnum" style={{ fontWeight: 600 }}>{(c.retail + c.institution).toFixed(1)} 亿</span>
              </div>
              <StackBar segments={[{ value: c.retail, color: '#C00000', label: '零售' }, { value: c.institution, color: '#E0A100', label: '机构' }]} height={7} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FeeTable({ shareClasses }) {
  if (!shareClasses.length) return <Empty text="暂无费率数据" />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {shareClasses.map((sc, i) => (
        <div key={i}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span className="badge badge-line">{sc.share_class} 份额</span>
          </div>
          <table className="zebra">
            <tbody>
              <FeeRow label="管理费" value={`${((sc.mgmt_fee||0)*100).toFixed(2)}%/年`} />
              <FeeRow label="托管费" value={`${((sc.custody_fee||0)*100).toFixed(2)}%/年`} />
              <FeeRow label="销售服务费" value={`${((sc.sales_service_fee||0)*100).toFixed(2)}%/年`} />
              <FeeRow label="起点金额" value={`${sc.min_subscription?.toLocaleString()||'--'} 元`} />
              <FeeRow label="到账时间" value={sc.redemption_arrival || 'T+1'} />
            </tbody>
          </table>
          {sc.subscription_fees?.length > 0 && (
            <table className="zebra" style={{ marginTop: 8 }}>
              <thead><tr><th>申购门槛</th><th style={{ textAlign: 'right' }}>费率</th></tr></thead>
              <tbody>
                {sc.subscription_fees.map((f, j) => (
                  <tr key={j}>
                    <td className="tnum">{f.threshold > 0 ? `≥${f.threshold.toLocaleString()}元` : '0元起'}</td>
                    <td className="tnum" style={{ textAlign: 'right' }}>{(f.rate*100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
      <div style={{ fontSize: 12, color: 'var(--text-3)' }}>💡 场内 ETF 交易按券商佣金，无申赎费</div>
    </div>
  );
}
function FeeRow({ label, value }) {
  return <tr><td style={{ color: 'var(--text-2)' }}>{label}</td><td className="tnum" style={{ textAlign: 'right', fontWeight: 600 }}>{value}</td></tr>;
}

function MaterialList({ materials }) {
  if (!materials.length) return <Empty text="暂无材料" />;
  const icons = { pdf: '📄', pptx: '📊', xlsx: '📋', mp4: '🎥' };
  const catLabels = { monthly_report: '月报', roadshow: '路演PPT', handbook: '投资手册', brochure: '折页' };
  return (
    <div className="mat-grid">
      {materials.map(m => (
        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 10 }}>
          <span style={{ fontSize: 24 }}>{icons[m.file_type] || '📄'}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{m.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{catLabels[m.category] || m.category} · {m.file_type?.toUpperCase()}</div>
          </div>
          <button className="btn-ghost" style={{ fontSize: 12, padding: '5px 14px' }}>打开</button>
        </div>
      ))}
      <style>{`.mat-grid{display:grid;grid-template-columns:1fr;gap:8px}@media(min-width:1024px){.mat-grid{grid-template-columns:repeat(2,1fr)}}`}</style>
    </div>
  );
}
