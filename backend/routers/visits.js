import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema.js';
import { generateBrief, isAiEnabled } from '../services/claudeService.js';

const router = Router();

router.get('/', (req, res) => {
  const { date, status, channelId } = req.query;
  let sql = `
    SELECT v.*, ch.canonical_name as channel_name
    FROM visits v LEFT JOIN channels ch ON v.channel_id=ch.id
    WHERE v.owner_id='user-tony'
  `;
  const params = [];
  if (date) { sql += ' AND v.date=?'; params.push(date); }
  if (status) { sql += ' AND v.status=?'; params.push(status); }
  if (channelId) { sql += ' AND v.channel_id=?'; params.push(channelId); }
  sql += ' ORDER BY v.date DESC, v.time';
  const rows = db.prepare(sql).all(...params);
  // 附加联系人名称
  const enriched = rows.map(v => {
    const ids = JSON.parse(v.contact_ids || '[]');
    const contacts = ids.map(id => db.prepare('SELECT id, name, title FROM contacts WHERE id=?').get(id)).filter(Boolean);
    return { ...v, contacts };
  });
  res.json(enriched);
});

router.get('/:id', (req, res) => {
  const visit = db.prepare(`
    SELECT v.*, ch.canonical_name as channel_name
    FROM visits v LEFT JOIN channels ch ON v.channel_id=ch.id
    WHERE v.id=?
  `).get(req.params.id);
  if (!visit) return res.status(404).json({ error: 'Not found' });
  const ids = JSON.parse(visit.contact_ids || '[]');
  const contacts = ids.map(id => db.prepare('SELECT * FROM contacts WHERE id=?').get(id)).filter(Boolean);
  const todos = db.prepare("SELECT * FROM action_items WHERE visit_id=?").all(req.params.id);
  res.json({ ...visit, contacts, todos });
});

// 生成拜访前简报
router.get('/:id/brief', async (req, res) => {
  const visit = db.prepare(`SELECT v.*, ch.canonical_name as channel_name FROM visits v LEFT JOIN channels ch ON v.channel_id=ch.id WHERE v.id=?`).get(req.params.id);
  if (!visit) return res.status(404).json({ error: 'Not found' });

  const ids = JSON.parse(visit.contact_ids || '[]');
  const contacts = ids.map(id => db.prepare('SELECT * FROM contacts WHERE id=?').get(id)).filter(Boolean);
  const recentVisits = db.prepare(`SELECT * FROM visits WHERE channel_id=? AND id!=? ORDER BY date DESC LIMIT 5`).all(visit.channel_id, visit.id);
  const openTodos = db.prepare(`SELECT * FROM action_items WHERE channel_id=? AND status!='done'`).all(visit.channel_id);
  const materials = db.prepare(`
    SELECT m.* FROM materials m
    JOIN products p ON m.product_code=p.code
    WHERE p.id IN (SELECT DISTINCT value FROM json_each(?))
  `).all('[]');

  const context = {
    visit: { date: visit.date, time: visit.time, purpose: visit.purpose },
    channel: visit.channel_name,
    contacts: contacts.map(c => ({ name: c.name, title: c.title, line: c.line, heat: c.heat, preferences: JSON.parse(c.preferences || '[]') })),
    recentVisits: recentVisits.map(v => ({ date: v.date, summary: v.summary, feedback: v.feedback })),
    openTodos: openTodos.map(t => ({ content: t.content, dueDate: t.due_date, status: t.status })),
    today: new Date().toISOString().split('T')[0],
  };

  try {
    if (!isAiEnabled()) return res.json(mockBrief(context));
    const brief = await generateBrief(context);
    res.json(brief);
  } catch (err) {
    console.error('Brief error:', err);
    res.json(mockBrief(context));
  }
});

function mockBrief(ctx) {
  return {
    cooperation: `当前在 ${ctx.channel} 在售：科创债ETF、信用债ETF，保有约12.3亿，近月+8%。`,
    lastVisit: {
      date: ctx.recentVisits[0]?.date || '--',
      summary: ctx.recentVisits[0]?.summary || '暂无历史记录',
      pending: ctx.openTodos.filter(t => t.status !== 'done').map(t => t.content).join('；') || '无'
    },
    suggestedTopics: [
      { title: '回应费率问题', reason: '对方上次反馈申购费偏高，A/C 份额方案已备好' },
      { title: '推荐自由现金流ETF新品', reason: '符合对方关注的红利策略方向' },
    ],
    materials: ['科创债ETF月报', '自由现金流ETF折页']
  };
}

router.post('/', (req, res) => {
  const { channel_id, contact_ids = [], date, time, purpose, status = 'planned' } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO visits (id, owner_id, channel_id, contact_ids, date, time, purpose, status) VALUES (?,?,?,?,?,?,?,?)').run(id, 'user-tony', channel_id, JSON.stringify(contact_ids), date, time || '', purpose || '', status);
  res.json({ id });
});

router.put('/:id', (req, res) => {
  const { summary, feedback, attitude, next_step, status } = req.body;
  db.prepare(`UPDATE visits SET summary=COALESCE(?,summary), feedback=COALESCE(?,feedback), attitude=COALESCE(?,attitude), next_step=COALESCE(?,next_step), status=COALESCE(?,status) WHERE id=?`).run(summary, feedback, attitude, next_step, status, req.params.id);
  res.json({ success: true });
});

export default router;
