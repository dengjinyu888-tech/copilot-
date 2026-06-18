import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema.js';

const router = Router();

router.get('/', (req, res) => {
  const { channelId, q } = req.query;
  let sql = 'SELECT c.*, ch.canonical_name as channel_name FROM contacts c LEFT JOIN channels ch ON c.channel_id=ch.id';
  const params = [];
  if (channelId) { sql += ' WHERE c.channel_id=?'; params.push(channelId); }
  else if (q) { sql += ' WHERE c.name LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY c.heat DESC, c.name';
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const contact = db.prepare(`
    SELECT c.*, ch.canonical_name as channel_name
    FROM contacts c LEFT JOIN channels ch ON c.channel_id=ch.id
    WHERE c.id=?
  `).get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Not found' });
  const visits = db.prepare(`
    SELECT v.* FROM visits v, json_each(v.contact_ids) je
    WHERE je.value=?
    ORDER BY v.date DESC LIMIT 20
  `).all(req.params.id);
  res.json({ ...contact, visitHistory: visits });
});

router.post('/', (req, res) => {
  const { channel_id, name, title, line, phone, heat = 0 } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO contacts (id, channel_id, name, title, line, phone, heat) VALUES (?,?,?,?,?,?,?)').run(id, channel_id, name, title || '', line || '', phone || '', heat);
  res.json({ id, name });
});

router.put('/:id', (req, res) => {
  const { name, title, line, phone, heat, relation_note } = req.body;
  db.prepare(`
    UPDATE contacts SET name=COALESCE(?,name), title=COALESCE(?,title), line=COALESCE(?,line),
    phone=COALESCE(?,phone), heat=COALESCE(?,heat), relation_note=COALESCE(?,relation_note),
    last_updated_at=datetime('now') WHERE id=?
  `).run(name, title, line, phone, heat, relation_note, req.params.id);
  res.json({ success: true });
});

export default router;
