import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Card, Badge, Avatar, Ring, SkeletonCard, Empty } from '../components/ui/index.jsx';
import { useIsDesktop } from '../lib/useMediaQuery.js';
import { VISIT_TYPES, typeColor, EVENT_TYPE_COLORS } from '../lib/visitTypes.js';

const STATUS_LABELS = { planned: '计划中', completed: '已完成', overdue: '已逾期' };
const STATUS_CLASS = { planned: 'tag-planned', completed: 'tag-completed', overdue: 'tag-overdue' };

export default function Visits() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [visits, setVisits] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  const [filter, setFilter] = useState('all');
  const [selectedDay, setSelectedDay] = useState(null);
  const [typeFilter, setTypeFilter] = useState([]); // 空=全部

  useEffect(() => {
    Promise.all([api.visits().catch(() => []), api.events().catch(() => [])])
      .then(([v, e]) => { setVisits(v); setEvents(e); setLoading(false); });
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const shown = useMemo(() => {
    let list = visits;
    if (selectedDay) list = list.filter(v => v.date === selectedDay);
    else if (filter === 'today') list = list.filter(v => v.date === today);
    else if (filter !== 'all') list = list.filter(v => v.status === filter);
    if (typeFilter.length) list = list.filter(v => typeFilter.includes(v.type));
    return [...list].sort((a, b) => (b.date + (b.time||'')).localeCompare(a.date + (a.time||'')));
  }, [visits, filter, selectedDay, typeFilter, today]);

  return (
    <div className="pb-nav">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', background: '#fff', borderRadius: 999, padding: 3, boxShadow: 'var(--sh)' }}>
          {[['list','列表'],['calendar','日历']].map(([k, l]) => (
            <button key={k} onClick={() => { setView(k); setSelectedDay(null); }} style={{
              padding: '6px 18px', borderRadius: 999, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font)',
              background: view === k ? 'var(--brand-grad)' : 'transparent', color: view === k ? '#fff' : 'var(--text-2)',
              boxShadow: view === k ? 'var(--sh-brand)' : 'none',
            }}>{l}</button>
          ))}
        </div>
        {view === 'list' && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
            {[['all','全部'],['today','今天'],['planned','计划中'],['completed','已完成']].map(([k, l]) => (
              <FilterChip key={k} active={filter === k && !selectedDay} onClick={() => { setFilter(k); setSelectedDay(null); }}>{l}</FilterChip>
            ))}
          </div>
        )}
      </div>

      {view === 'calendar' && (isDesktop
        ? <DesktopCalendar visits={visits} events={events} typeFilter={typeFilter} setTypeFilter={setTypeFilter} onPickVisit={id => navigate(`/visits/${id}`)} onPickDay={setSelectedDay} />
        : <MobileCalendar visits={visits} selectedDay={selectedDay} onSelectDay={setSelectedDay} />)}

      {(view === 'list' || (selectedDay && !isDesktop)) && (
        <>
          {selectedDay && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '14px 0 10px' }}>
              <span className="section-label"><span>{selectedDay} 的拜访</span></span>
              <button onClick={() => setSelectedDay(null)} style={{ fontSize: 12, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>清除</button>
            </div>
          )}
          {loading ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><SkeletonCard /><SkeletonCard /></div>
            : shown.length === 0 ? <Card><Empty icon="🗓️" text="该筛选下暂无拜访记录" /></Card>
            : <div className="visit-list">
                {shown.map(v => <VisitCard key={v.id} visit={v} onClick={() => navigate(`/visits/${v.id}`)} onBrief={() => navigate(`/visits/${v.id}/brief`)} />)}
              </div>}
        </>
      )}
      <style>{`.visit-list{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:1024px){.visit-list{grid-template-columns:repeat(2,1fr)}}`}</style>
    </div>
  );
}

function FilterChip({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding: '5px 14px', borderRadius: 999, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'var(--font)',
      background: active ? 'var(--brand-soft)' : '#fff', color: active ? 'var(--brand)' : 'var(--text-2)',
      border: '1px solid ' + (active ? 'transparent' : 'var(--line-2)'), fontWeight: active ? 600 : 400,
    }}>{children}</button>
  );
}

function VisitCard({ visit, onClick, onBrief }) {
  const contacts = visit.contacts || [];
  return (
    <Card hover style={{ cursor: 'pointer' }} onClick={onClick}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>{visit.channel_name || '未知渠道'}</span>
          <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 999, background: typeColor(visit.type) + '22', color: typeColor(visit.type), fontWeight: 600 }}>{visit.type}</span>
          <span className={`tag ${STATUS_CLASS[visit.status] || 'tag-pending'}`}>{STATUS_LABELS[visit.status] || visit.status}</span>
        </div>
        <span className="tnum" style={{ fontSize: 12, color: 'var(--text-3)' }}>{visit.date} {visit.time}</span>
      </div>
      {contacts.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          {contacts.map(c => (
            <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-2)' }}>
              <Avatar name={c.name} size={22} />{c.name}·{c.title}
            </span>
          ))}
        </div>
      )}
      {visit.purpose && <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>{visit.purpose}</div>}
      {visit.status === 'planned' && (
        <button onClick={e => { e.stopPropagation(); onBrief(); }} style={{ marginTop: 10, fontSize: 12, color: 'var(--brand)', border: '1px solid var(--brand)', background: 'none', borderRadius: 8, padding: '4px 12px', cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font)' }}>
          查看简报 ›
        </button>
      )}
    </Card>
  );
}

/* ===== 月历工具 ===== */
function useMonthGrid(initial) {
  const [ym, setYm] = useState(initial);
  const first = new Date(ym.y, ym.m, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);
  const fmt = (day) => `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const shift = (delta) => setYm(({ y, m }) => { const nm = m + delta; return { y: y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 }; });
  return { ym, cells, fmt, shift };
}

/* ===== 桌面宽屏日历大面板 ===== */
function DesktopCalendar({ visits, events, typeFilter, setTypeFilter, onPickVisit, onPickDay }) {
  const now = new Date();
  const { ym, cells, fmt, shift } = useMonthGrid({ y: now.getFullYear(), m: now.getMonth() });
  const todayStr = now.toISOString().split('T')[0];
  const monthPrefix = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`;

  const filteredVisits = typeFilter.length ? visits.filter(v => typeFilter.includes(v.type)) : visits;
  const byDay = useMemo(() => {
    const map = {};
    filteredVisits.forEach(v => { (map[v.date] = map[v.date] || []).push(v); });
    return map;
  }, [filteredVisits]);

  const monthVisits = filteredVisits.filter(v => (v.date || '').startsWith(monthPrefix));
  const toggleType = (t) => setTypeFilter(f => f.includes(t) ? f.filter(x => x !== t) : [...f, t]);
  const inEvent = (ds, ev) => ds >= ev.start_date && ds <= ev.end_date;

  return (
    <div className="cal-wide">
      {/* 左 rail */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card style={{ textAlign: 'center' }}>
          <Ring value={Math.min(100, monthVisits.length * 5)} size={84} stroke={9} label={monthVisits.length} sub="本月" />
          <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 8 }}>计划 {monthVisits.filter(v=>v.status==='planned').length} · 完成 {monthVisits.filter(v=>v.status==='completed').length}</div>
        </Card>
        <Card>
          <div style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600, marginBottom: 8 }}>按类型筛选</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {VISIT_TYPES.map(t => {
              const on = typeFilter.includes(t);
              return (
                <button key={t} onClick={() => toggleType(t)} style={{
                  fontSize: 11, padding: '3px 9px', borderRadius: 999, cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 600,
                  border: `1px solid ${typeColor(t)}`, background: on ? typeColor(t) : typeColor(t) + '14', color: on ? '#fff' : typeColor(t),
                }}>{t}</button>
              );
            })}
          </div>
          {typeFilter.length > 0 && <button onClick={() => setTypeFilter([])} style={{ marginTop: 10, fontSize: 11, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>清除筛选</button>}
        </Card>
        <Card>
          <div style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600, marginBottom: 8 }}>进行中活动</div>
          {events.map(e => (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '4px 0' }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: EVENT_TYPE_COLORS[e.type] || '#C00000' }} />
              <span style={{ flex: 1 }}>{e.title}</span>
              <span className="tnum overdue" style={{ fontSize: 11 }}>D-{Math.max(0, e.daysLeft)}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* 右 整月网格 */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <button onClick={() => shift(-1)} style={navBtn}>‹</button>
          <div className="tnum" style={{ fontWeight: 700, fontSize: 16 }}>{ym.y} 年 {ym.m + 1} 月</div>
          <button onClick={() => shift(1)} style={navBtn}>›</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {['日','一','二','三','四','五','六'].map(w => (
            <div key={w} style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-3)', fontWeight: 600, paddingBottom: 4 }}>{w}</div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const ds = fmt(day);
            const dayVisits = byDay[ds] || [];
            const dayEvents = events.filter(e => inEvent(ds, e));
            const isToday = ds === todayStr;
            return (
              <div key={i} onClick={() => dayVisits.length && onPickDay(ds)} style={{
                minHeight: 92, borderRadius: 10, padding: 6, background: '#FAFBFC', border: '1px solid var(--line)',
                cursor: dayVisits.length ? 'pointer' : 'default', position: 'relative', overflow: 'hidden',
                boxShadow: isToday ? 'inset 0 0 0 2px var(--brand)' : 'none',
              }}>
                <div className="tnum" style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, color: isToday ? 'var(--brand)' : 'var(--text-2)', marginBottom: 3 }}>{day}</div>
                {/* 多日事件条 */}
                {dayEvents.map(e => (
                  <div key={e.id} title={e.title} style={{ height: 4, borderRadius: 999, background: EVENT_TYPE_COLORS[e.type] || '#C00000', margin: '2px 0', opacity: .85 }} />
                ))}
                {/* 当日拜访 chip */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
                  {dayVisits.slice(0, 3).map(v => (
                    <div key={v.id} onClick={ev => { ev.stopPropagation(); onPickVisit(v.id); }} title={`${v.channel_name} ${v.type}`} style={{
                      fontSize: 10, padding: '1px 5px', borderRadius: 4, color: '#fff', background: typeColor(v.type),
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer',
                    }}>{v.time?.slice(0,5)} {v.channel_name?.split('·')[0]}</div>
                  ))}
                  {dayVisits.length > 3 && <div style={{ fontSize: 10, color: 'var(--text-3)' }}>+{dayVisits.length - 3}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ===== 手机点阵月历（维持现状）===== */
function MobileCalendar({ visits, selectedDay, onSelectDay }) {
  const now = new Date();
  const { ym, cells, fmt, shift } = useMonthGrid({ y: now.getFullYear(), m: now.getMonth() });
  const todayStr = now.toISOString().split('T')[0];
  const byDay = useMemo(() => { const m = {}; visits.forEach(v => { (m[v.date] = m[v.date] || []).push(v); }); return m; }, [visits]);
  const monthPrefix = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`;
  const monthVisits = Object.entries(byDay).filter(([dt]) => dt.startsWith(monthPrefix)).reduce((s, [, v]) => s + v.length, 0);

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button onClick={() => shift(-1)} style={navBtn}>‹</button>
        <div style={{ textAlign: 'center' }}>
          <div className="tnum" style={{ fontWeight: 700, fontSize: 16 }}>{ym.y} 年 {ym.m + 1} 月</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>本月 <span className="tnum" style={{ color: 'var(--brand)', fontWeight: 600 }}>{monthVisits}</span> 场拜访</div>
        </div>
        <button onClick={() => shift(1)} style={navBtn}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {['日','一','二','三','四','五','六'].map(w => <div key={w} style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-3)', padding: '4px 0', fontWeight: 600 }}>{w}</div>)}
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const ds = fmt(day);
          const dayVisits = byDay[ds] || [];
          const isToday = ds === todayStr;
          const isSel = ds === selectedDay;
          const density = Math.min(dayVisits.length, 3);
          return (
            <button key={i} onClick={() => onSelectDay(dayVisits.length ? ds : null)} style={{
              aspectRatio: '1', border: 'none', cursor: dayVisits.length ? 'pointer' : 'default', borderRadius: 10, padding: 2, fontFamily: 'var(--font)',
              background: isSel ? 'var(--brand-grad)' : density ? ['#fff','#FCEDEC','#F7D6D3','#F2BFBA'][density] : '#fff',
              color: isSel ? '#fff' : 'var(--ink)', boxShadow: isToday && !isSel ? 'inset 0 0 0 2px var(--brand)' : 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
            }}>
              <span className="tnum" style={{ fontSize: 13, fontWeight: isToday ? 700 : 500 }}>{day}</span>
              {dayVisits.length > 0 && <span style={{ display: 'flex', gap: 2 }}>{dayVisits.slice(0, 3).map((v, j) => <span key={j} style={{ width: 4, height: 4, borderRadius: '50%', background: isSel ? '#fff' : typeColor(v.type) }} />)}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 12, display: 'flex', gap: 14 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, boxShadow: 'inset 0 0 0 2px var(--brand)' }} />今天</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#F7D6D3' }} />有拜访（深浅=密度）</span>
      </div>
    </Card>
  );
}

const navBtn = { width: 32, height: 32, borderRadius: 8, border: '1px solid var(--line-2)', background: '#fff', cursor: 'pointer', fontSize: 18, color: 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' };
