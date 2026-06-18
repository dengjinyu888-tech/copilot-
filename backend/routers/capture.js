import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema.js';
import { parseCapture } from '../services/claudeService.js';
import { resolveChannel } from '../services/channelResolver.js';

const router = Router();

// POST /api/capture — 核心：AI 解析录入（文本/语音转写文本/图片）
router.post('/', async (req, res) => {
  const { type = 'text', text, images = [] } = req.body;
  const captureId = uuidv4();
  let parsed, aiFallback = false;

  try {
    parsed = await parseCapture(text || '', images);
  } catch (err) {
    // 录入永不失败：AI 不可用（无 key/网络/解析失败）时降级——把原文落到纪要，确认卡照常出现，人工补全
    console.error('Capture AI error, falling back:', err.message);
    aiFallback = true;
    parsed = {
      券商: { value: '', raw: '', confidence: 0 },
      分公司: { value: '', confidence: 0 },
      营业部: { value: '', confidence: 0 },
      联系人: [{ 姓名: '', 职位: '', 条线: '', 电话: '', 微信: '', confidence: 0 }],
      纪要: { value: text || '', confidence: 0.2 },
      待办: [],
    };
  }

  try {
    db.prepare(`INSERT INTO captures (id, owner_id, type, raw_content, transcript, status, produced_refs) VALUES (?, 'user-tony', ?, ?, ?, 'pending', '[]')`)
      .run(captureId, type, text || (images.length ? '[图片]' : ''), text || '');
  } catch (e) { console.error('store capture failed:', e.message); }

  res.json({ captureId, parsed, candidates: buildCandidates(parsed), aiFallback });
});

// POST /api/capture/:id/confirm — 确认入库（新 schema）
router.post('/:id/confirm', (req, res) => {
  const { id } = req.params;
  const { fields = {} } = req.body;
  const refs = [];

  try {
    const today = new Date().toISOString().split('T')[0];
    const broker = (fields['券商'] || '').trim();
    const branch = (fields['分公司'] || '').trim();
    const dept = (fields['营业部'] || '').trim();
    const contacts = Array.isArray(fields['联系人']) ? fields['联系人'] : [];
    const summary = fields['纪要'] || '';
    const todos = Array.isArray(fields['待办']) ? fields['待办'] : [];

    // 渠道：优先用已有，否则按 券商·(营业部|分公司|总部) 查找或内联新建（永不失败）
    let channelId = fields.existingChannelId || null;
    if (!channelId) {
      const canonical = broker ? `${broker}·${dept || branch || '总部'}` : (summary ? '未归类渠道' : '未归类渠道');
      const existing = db.prepare('SELECT id FROM channels WHERE canonical_name = ?').get(canonical);
      if (existing) {
        channelId = existing.id;
      } else {
        channelId = uuidv4();
        db.prepare(`INSERT INTO channels (id, canonical_name, owner_id, importance, last_updated_at) VALUES (?, ?, 'user-tony', 'B', datetime('now'))`)
          .run(channelId, canonical);
        refs.push({ type: 'channel', id: channelId });
      }
    }

    // 联系人（可多位）
    const contactIds = [];
    for (const c of contacts) {
      const name = (c['姓名'] || c.name || '').trim();
      if (!name) continue;
      const cid = uuidv4();
      db.prepare(`INSERT INTO contacts (id, channel_id, name, title, line, phone, wechat, confidence, source, last_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
        .run(cid, channelId, name, c['职位'] || '', c['条线'] || '', c['电话'] || null, c['微信'] || null, c.confidence ?? 0.9, `capture:${id}`);
      contactIds.push(cid);
      refs.push({ type: 'contact', id: cid });
    }

    // 拜访记录（纪要 → summary）
    const visitId = uuidv4();
    db.prepare(`INSERT INTO visits (id, owner_id, channel_id, contact_ids, date, type, status, summary, source) VALUES (?, 'user-tony', ?, ?, ?, '拜访', 'completed', ?, ?)`)
      .run(visitId, channelId, JSON.stringify(contactIds), today, summary, `capture:${id}`);
    refs.push({ type: 'visit', id: visitId });

    // 待办
    for (const t of todos) {
      const content = (t.content || '').trim();
      if (!content) continue;
      const tid = uuidv4();
      db.prepare(`INSERT INTO action_items (id, visit_id, channel_id, content, due_date, status) VALUES (?, ?, ?, ?, ?, 'pending')`)
        .run(tid, visitId, channelId, content, t.dueDate || null);
      refs.push({ type: 'actionItem', id: tid });
    }

    db.prepare(`UPDATE captures SET status='confirmed', produced_refs=? WHERE id=?`).run(JSON.stringify(refs), id);
    res.json({ success: true, refs, channelId });
  } catch (err) {
    console.error('Confirm error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/capture/pending — 待确认列表
router.get('/pending', (req, res) => {
  res.json(db.prepare(`SELECT * FROM captures WHERE status='pending' ORDER BY created_at DESC`).all());
});

function lowConf(v) {
  if (Array.isArray(v)) return v.some(i => (i.confidence ?? 0) < 0.75);
  return v && typeof v === 'object' && (v.confidence ?? 0) < 0.75;
}

function buildCandidates(parsed) {
  const needsReview = Object.values(parsed).some(lowConf);
  return [{ recordType: 'visit', fields: parsed, confidence: parsed['券商']?.confidence || 0, needsReview }];
}

export default router;
