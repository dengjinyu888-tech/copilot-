import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IconHome, IconVisit, IconProduct, IconContact, IconInsight, IconSearch, IconPlus } from './icons.jsx';
import CaptureModal from '../CaptureModal.jsx';
import { api } from '../../api.js';

const NAV = [
  { key: '/', label: '面板', icon: IconHome },
  { key: '/visits', label: '拜访', icon: IconVisit },
  { key: '/products', label: '产品', icon: IconProduct },
  { key: '/contacts', label: '档案', icon: IconContact },
  { key: '/insights', label: '洞察', icon: IconInsight },
];
const MOBILE_NAV = NAV.filter(n => n.key !== '/insights');
const TITLES = { '/': '作战面板', '/visits': '拜访', '/products': '产品速查', '/contacts': '渠道档案', '/insights': '跨渠道洞察' };

function isActive(path, key) {
  return key === '/' ? path === '/' : path.startsWith(key);
}

function Sidebar() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="mark">弘</span>
        <span>渠道拜访副驾</span>
      </div>
      <nav style={{ flex: 1, paddingTop: 6 }}>
        {NAV.map(({ key, label, icon: Icon }) => (
          <button key={key} className={`side-item ${isActive(pathname, key) ? 'active' : ''}`} onClick={() => nav(key)}>
            <Icon /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div style={{ padding: 14, borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--brand-soft)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>T</div>
        <div style={{ fontSize: 13 }}>
          <div style={{ fontWeight: 600 }}>Tony</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>渠道专员</div>
        </div>
      </div>
    </aside>
  );
}

function BottomNav() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const renderItem = ({ key, label, icon: Icon }) => (
    <button key={key} className={`nav-item ${isActive(pathname, key) ? 'active' : ''}`} onClick={() => nav(key)}>
      <Icon /><span>{label}</span>
    </button>
  );
  return (
    <nav className="bottom-nav-bar">
      {MOBILE_NAV.slice(0, 2).map(renderItem)}
      <div style={{ flex: 1 }} />
      {MOBILE_NAV.slice(2, 4).map(renderItem)}
    </nav>
  );
}

/* 全局搜索（结构化：渠道 / 联系人 / 产品）*/
function GlobalSearch({ variant = 'desktop' }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const boxRef = useRef(null);

  useEffect(() => {
    if (open && !data) {
      Promise.all([api.channels().catch(() => []), api.contacts().catch(() => []), api.products().catch(() => [])])
        .then(([ch, ct, pr]) => setData({ ch, ct, pr }));
    }
  }, [open, data]);

  useEffect(() => {
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const results = useMemo(() => {
    if (!data || !q.trim()) return null;
    const kw = q.trim().toLowerCase();
    const has = (s) => (s || '').toLowerCase().includes(kw);
    return {
      channels: data.ch.filter(c => has(c.canonical_name)).slice(0, 5),
      contacts: data.ct.filter(c => has(c.name) || has(c.title)).slice(0, 5),
      products: data.pr.filter(p => has(p.name) || has(p.code) || has(p.aliases)).slice(0, 5),
    };
  }, [data, q]);

  const go = (path) => { setQ(''); setOpen(false); nav(path); };
  const empty = results && !results.channels.length && !results.contacts.length && !results.products.length;

  return (
    <div ref={boxRef} style={{ position: 'relative', flex: variant === 'desktop' ? 1 : 'unset', maxWidth: variant === 'desktop' ? 420 : '100%', width: variant === 'mobile' ? '100%' : undefined }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid var(--line-2)', borderRadius: 999, padding: '7px 14px' }}>
        <span style={{ width: 15, height: 15, color: 'var(--text-3)', display: 'inline-flex' }}><IconSearch /></span>
        <input value={q} onChange={e => setQ(e.target.value)} onFocus={() => setOpen(true)}
          placeholder='搜索渠道 / 联系人 / 产品'
          style={{ border: 'none', outline: 'none', flex: 1, fontSize: 13, fontFamily: 'var(--font)', background: 'transparent', color: 'var(--ink)' }} />
      </div>
      {open && q.trim() && (
        <div style={{ position: 'absolute', top: '110%', left: 0, right: 0, background: '#fff', borderRadius: 12, boxShadow: 'var(--sh2)', padding: 8, zIndex: 60, maxHeight: 380, overflowY: 'auto' }}>
          {!results ? <div style={{ padding: 12, fontSize: 13, color: 'var(--text-3)' }}>搜索中…</div>
            : empty ? <div style={{ padding: 12, fontSize: 13, color: 'var(--text-3)' }}>无匹配结果</div>
            : <>
                <ResGroup title="渠道" items={results.channels} render={c => c.canonical_name} onPick={() => go('/contacts')} />
                <ResGroup title="联系人" items={results.contacts} render={c => `${c.name} · ${c.title || ''}`} sub={c => c.channel_name} onPick={() => go('/contacts')} />
                <ResGroup title="产品" items={results.products} render={p => `${p.name}`} sub={p => p.code} onPick={() => go('/products')} />
              </>}
        </div>
      )}
    </div>
  );
}

function ResGroup({ title, items, render, sub, onPick }) {
  if (!items.length) return null;
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, padding: '4px 8px' }}>{title}</div>
      {items.map((it, i) => (
        <button key={i} onClick={() => onPick(it)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', textAlign: 'left', padding: '7px 8px', border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 8, fontFamily: 'var(--font)' }}
          onMouseEnter={e => e.currentTarget.style.background = '#F5F6F8'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <span style={{ fontSize: 13, color: 'var(--ink)' }}>{render(it)}</span>
          {sub && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{sub(it)}</span>}
        </button>
      ))}
    </div>
  );
}

function TopBar({ onCapture, title }) {
  const nav = useNavigate();
  const [mSearch, setMSearch] = useState(false);
  return (
    <header className="topbar">
      {/* 桌面：面包屑 + 搜索 + 录入 */}
      <div className="topbar-desktop">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-3)', fontSize: 13, whiteSpace: 'nowrap' }}>
          <span style={{ color: 'var(--brand)', fontWeight: 700 }}>副驾</span>
          <span>/</span>
          <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{title}</span>
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}><GlobalSearch /></div>
        <button className="btn-primary" style={{ padding: '8px 16px' }} onClick={onCapture}>
          <span style={{ width: 16, height: 16, display: 'inline-flex' }}><IconPlus /></span>录入 <kbd style={{ fontSize: 10, opacity: .8, marginLeft: 4, border: '1px solid rgba(255,255,255,.5)', borderRadius: 4, padding: '0 4px' }}>N</kbd>
        </button>
      </div>

      {/* 手机：标题 + 搜索 + 洞察 */}
      <div className="topbar-mobile">
        <div style={{ fontWeight: 700, fontSize: 17, flex: 1 }}>{title}</div>
        <button onClick={() => setMSearch(true)} aria-label="搜索" style={iconBtn}>
          <span style={{ width: 18, height: 18, display: 'inline-flex' }}><IconSearch /></span>
        </button>
        <button onClick={() => nav('/insights')} aria-label="洞察" style={iconBtn}>
          <span style={{ width: 18, height: 18, display: 'inline-flex' }}><IconInsight /></span>
        </button>
      </div>

      {mSearch && (
        <div className="modal-overlay" style={{ alignItems: 'flex-start' }} onClick={() => setMSearch(false)}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#fff', width: '100%', padding: '14px 16px', borderRadius: '0 0 16px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1 }}><GlobalSearch variant="mobile" /></div>
              <button onClick={() => setMSearch(false)} style={{ background: 'none', border: 'none', fontSize: 14, color: 'var(--brand)', cursor: 'pointer' }}>取消</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

const iconBtn = { background: '#fff', border: '1px solid var(--line-2)', borderRadius: 999, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)', cursor: 'pointer' };

export default function AppShell({ children }) {
  const [captureOpen, setCaptureOpen] = useState(false);
  const { pathname } = useLocation();
  const title = TITLES[pathname] || Object.entries(TITLES).find(([k]) => k !== '/' && pathname.startsWith(k))?.[1] || '渠道拜访副驾';

  // 快捷键 N 打开录入（输入框聚焦时忽略）
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === 'n') { e.preventDefault(); setCaptureOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <TopBar onCapture={() => setCaptureOpen(true)} title={title} />
        <main className="app-content">
          <div className="content-wrap">{children}</div>
        </main>
      </div>
      <BottomNav />
      <button className="fab" onClick={() => setCaptureOpen(true)} aria-label="录入"><IconPlus /></button>
      {captureOpen && <CaptureModal onClose={() => setCaptureOpen(false)} />}
    </div>
  );
}
