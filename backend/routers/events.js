import { Router } from 'express';
import db from '../db/schema.js';

const router = Router();

// 多日事件（首发 / 持营）+ 倒计时
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM events ORDER BY end_date').all();
  const today = new Date().toISOString().split('T')[0];
  const enriched = rows.map(e => {
    const end = new Date(e.end_date);
    const daysLeft = Math.ceil((end - new Date(today)) / 86400000);
    return { ...e, daysLeft };
  });
  res.json(enriched);
});

export default router;
