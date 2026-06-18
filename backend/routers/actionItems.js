import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema.js';

const router = Router();

router.get('/', (req, res) => {
  const { status, channelId } = req.query;
  let sql = `
    SELECT ai.*, ch.canonical_name as channel_name
    FROM action_items ai LEFT JOIN channels ch ON ai.channel_id=ch.id
    WHERE 1=1
  `;
  const params = [];
  if (status) { sql += ' AND ai.status=?'; params.push(status); }
  if (channelId) { sql += ' AND ai.channel_id=?'; params.push(channelId); }
  sql += " ORDER BY CASE ai.status WHEN 'overdue' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, ai.due_date";

  const today = new Date().toISOString().split('T')[0];
  // 自动标逾期
  db.prepare(`UPDATE action_items SET status='overdue' WHERE status='pending' AND due_date IS NOT NULL AND due_date < ?`).run(today);

  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { channel_id, visit_id, content, due_date, owner } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO action_items (id, visit_id, channel_id, content, due_date, owner) VALUES (?,?,?,?,?,?)').run(id, visit_id || null, channel_id, content, due_date || null, owner || 'user-tony');
  res.json({ id });
});

router.put('/:id/done', (req, res) => {
  db.prepare("UPDATE action_items SET status='done' WHERE id=?").run(req.params.id);
  res.json({ success: true });
});

router.put('/:id', (req, res) => {
  const { content, due_date, status } = req.body;
  db.prepare('UPDATE action_items SET content=COALESCE(?,content), due_date=COALESCE(?,due_date), status=COALESCE(?,status) WHERE id=?').run(content, due_date, status, req.params.id);
  res.json({ success: true });
});

export default router;
