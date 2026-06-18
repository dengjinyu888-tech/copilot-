import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'data', 'copilot.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'specialist',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS channel_registry (
  id TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL UNIQUE,
  aliases TEXT NOT NULL DEFAULT '[]',
  short_names TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL,
  type TEXT DEFAULT 'broker',
  parent_id TEXT,
  aliases TEXT DEFAULT '[]',
  merged_from TEXT DEFAULT '[]',
  owner_id TEXT,
  importance TEXT DEFAULT 'B',          -- S/A/B/C 重要度
  last_visit_days INTEGER DEFAULT 999,  -- 距上次拜访天数
  aum_scale REAL DEFAULT 0,             -- 保有规模（亿）
  last_updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL,
  name TEXT NOT NULL,
  title TEXT,
  line TEXT,
  phone TEXT,
  wechat TEXT,
  preferences TEXT DEFAULT '[]',
  relation_note TEXT,
  heat INTEGER DEFAULT 0,
  aliases TEXT DEFAULT '[]',
  confidence REAL DEFAULT 1.0,
  source TEXT,
  history TEXT DEFAULT '[]',
  last_updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (channel_id) REFERENCES channels(id)
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  aliases TEXT DEFAULT '[]',
  type TEXT,
  share_classes TEXT DEFAULT '[]',
  distributing_channel_ids TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  channel_id TEXT,
  contact_ids TEXT DEFAULT '[]',
  date TEXT,
  time TEXT,
  location TEXT,
  purpose TEXT,
  tags TEXT DEFAULT '[]',
  summary TEXT,
  feedback TEXT,
  attitude TEXT,
  next_step TEXT,
  source TEXT,
  status TEXT DEFAULT 'planned',
  type TEXT DEFAULT '拜访',             -- 拜访/路演/交流/餐叙/培训/出差/会议
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id),
  FOREIGN KEY (channel_id) REFERENCES channels(id)
);

CREATE TABLE IF NOT EXISTS action_items (
  id TEXT PRIMARY KEY,
  visit_id TEXT,
  channel_id TEXT,
  content TEXT NOT NULL,
  owner TEXT,
  due_date TEXT,
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (visit_id) REFERENCES visits(id)
);

CREATE TABLE IF NOT EXISTS captures (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  type TEXT NOT NULL,
  raw_content TEXT,
  transcript TEXT,
  status TEXT DEFAULT 'pending',
  produced_refs TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  product_code TEXT,
  title TEXT NOT NULL,
  category TEXT,
  file_type TEXT,
  url TEXT,
  thumbnail_url TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fee_schedules (
  id TEXT PRIMARY KEY,
  product_code TEXT NOT NULL,
  share_class TEXT,
  subscription_fees TEXT DEFAULT '[]',
  redemption_fees TEXT DEFAULT '[]',
  mgmt_fee REAL,
  custody_fee REAL,
  sales_service_fee REAL,
  min_subscription REAL,
  redemption_arrival TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_holdings (
  id TEXT PRIMARY KEY,
  product_code TEXT NOT NULL,
  channel_name TEXT,
  retail REAL DEFAULT 0,        -- 零售保有（亿）
  institution REAL DEFAULT 0    -- 机构保有（亿）
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT,                    -- 首发 / 持营
  product_code TEXT,
  start_date TEXT,
  end_date TEXT,
  status TEXT DEFAULT 'ongoing'
);
`);

// 对已存在的旧库做安全迁移（新增列）。列已存在会抛错，吞掉即可。
function safeAddColumn(table, columnDef) {
  try { db.prepare(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`).run(); }
  catch { /* 列已存在，忽略 */ }
}
safeAddColumn('channels', "importance TEXT DEFAULT 'B'");
safeAddColumn('channels', 'last_visit_days INTEGER DEFAULT 999');
safeAddColumn('channels', 'aum_scale REAL DEFAULT 0');
safeAddColumn('visits', "type TEXT DEFAULT '拜访'");
safeAddColumn('contacts', 'wechat TEXT');

export default db;
