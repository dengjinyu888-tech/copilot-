import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema.js';
import { resolveChannel } from '../services/channelResolver.js';

const router = Router();

router.get('/', (req, res) => {
  const rows = db.prepare(`SELECT * FROM channels ORDER BY canonical_name`).all();
  // 实时计算距上次完成拜访的天数（避免 seed 时固化导致随库龄过期）
  const lvd = db.prepare(`SELECT CAST(ROUND(MIN(julianday('now') - julianday(date))) AS INTEGER) d FROM visits WHERE channel_id=? AND status='completed'`);
  rows.forEach(r => { const x = lvd.get(r.id); if (x && x.d != null) r.last_visit_days = x.d; });
  res.json(rows);
});

router.get('/resolve', (req, res) => {
  const { name } = req.query;
  const result = resolveChannel(name);
  res.json(result);
});

router.get('/:id', (req, res) => {
  const channel = db.prepare('SELECT * FROM channels WHERE id=?').get(req.params.id);
  if (!channel) return res.status(404).json({ error: 'Not found' });
  const contacts = db.prepare('SELECT * FROM contacts WHERE channel_id=?').all(req.params.id);
  const visits = db.prepare('SELECT * FROM visits WHERE channel_id=? ORDER BY date DESC LIMIT 10').all(req.params.id);
  const todos = db.prepare("SELECT * FROM action_items WHERE channel_id=? AND status!='done' ORDER BY due_date").all(req.params.id);
  res.json({ ...channel, contacts, recentVisits: visits, openTodos: todos });
});

router.post('/', (req, res) => {
  const { canonical_name, type = 'broker', parent_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO channels (id, canonical_name, type, parent_id, owner_id) VALUES (?, ?, ?, ?, ?)').run(id, canonical_name, type, parent_id || null, 'user-tony');
  res.json({ id, canonical_name });
});

export default router;
