import db from '../db/schema.js';

export function resolveChannel(name) {
  if (!name) return null;
  const all = db.prepare('SELECT * FROM channel_registry').all();
  const lower = name.toLowerCase().replace(/\s/g, '');

  for (const row of all) {
    const aliases = JSON.parse(row.aliases || '[]');
    const candidates = [row.canonical_name, ...aliases];
    for (const c of candidates) {
      if (c.toLowerCase().replace(/\s/g, '') === lower) {
        return { canonicalName: row.canonical_name, matched: true, score: 1.0 };
      }
    }
  }
  // 模糊匹配：包含关系
  for (const row of all) {
    const aliases = JSON.parse(row.aliases || '[]');
    const candidates = [row.canonical_name, ...aliases];
    for (const c of candidates) {
      const cl = c.toLowerCase().replace(/\s/g, '');
      if (cl.includes(lower) || lower.includes(cl)) {
        return { canonicalName: row.canonical_name, matched: true, score: 0.8 };
      }
    }
  }
  return { canonicalName: name, matched: false, score: 0 };
}
