import { Router } from 'express';
import db from '../db/schema.js';

const router = Router();

router.get('/', (req, res) => {
  const { q, type } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (q) { sql += ' AND (name LIKE ? OR code LIKE ? OR aliases LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (type) { sql += ' AND type=?'; params.push(type); }
  sql += ' ORDER BY name';
  res.json(db.prepare(sql).all(...params));
});

router.get('/:code/fees', (req, res) => {
  const { code } = req.params;
  const product = db.prepare('SELECT * FROM products WHERE code=?').get(code);
  if (!product) return res.status(404).json({ error: 'Not found' });
  const fees = db.prepare('SELECT * FROM fee_schedules WHERE product_code=?').all(code);
  const materials = db.prepare('SELECT * FROM materials WHERE product_code=?').all(code);
  res.json({ ...product, shareClasses: fees.map(f => ({ ...f, subscription_fees: JSON.parse(f.subscription_fees || '[]'), redemption_fees: JSON.parse(f.redemption_fees || '[]') })), materials });
});

router.get('/:code/materials', (req, res) => {
  const rows = db.prepare('SELECT * FROM materials WHERE product_code=? ORDER BY category, title').all(req.params.code);
  res.json(rows);
});

// 保有 byChannel（零售/机构拆分）
router.get('/:code/holdings', (req, res) => {
  const rows = db.prepare('SELECT channel_name, retail, institution FROM product_holdings WHERE product_code=? ORDER BY (retail+institution) DESC').all(req.params.code);
  const retail = rows.reduce((s, r) => s + r.retail, 0);
  const institution = rows.reduce((s, r) => s + r.institution, 0);
  res.json({
    productCode: req.params.code,
    totalAum: +(retail + institution).toFixed(2),
    retail: +retail.toFixed(2),
    institution: +institution.toFixed(2),
    byChannel: rows.map(r => ({ channel: r.channel_name, retail: r.retail, institution: r.institution })),
  });
});

export default router;
