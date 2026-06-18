import db from './schema.js';
import { v4 as uuidv4 } from 'uuid';

const REGISTRY = [
  { canonical: '国泰海通', aliases: ['国君', '国泰君安', '海通', '君弘', '国泰君安证券', '海通证券'] },
  { canonical: '申万宏源', aliases: ['申万', '申宏', '宏源', '申万宏源证券'] },
  { canonical: '兴业证券', aliases: ['兴业', '兴证', '兴业证券股份'] },
  { canonical: '长江证券', aliases: ['长江', '长证', '长江证券股份'] },
  { canonical: '华安证券', aliases: ['华安'] },
  { canonical: '天风证券', aliases: ['天风'] },
  { canonical: '中信证券', aliases: ['中信', 'CITIC', '中信证券股份'] },
  { canonical: '中信建投', aliases: ['建投', '中建投', '中信建投证券'] },
  { canonical: '华泰证券', aliases: ['华泰', '涨乐', '华泰证券股份'] },
  { canonical: '银河证券', aliases: ['银河', '中国银河', '中国银河证券'] },
  { canonical: '招商证券', aliases: ['招商', '招证'] },
  { canonical: '广发证券', aliases: ['广发'] },
  { canonical: '东方证券', aliases: ['东证', '东方'] },
  { canonical: '国信证券', aliases: ['国信'] },
  { canonical: '平安证券', aliases: ['平安'] },
];

export function seedRegistry() {
  const insert = db.prepare(`
    INSERT OR REPLACE INTO channel_registry (id, canonical_name, aliases, short_names)
    VALUES (?, ?, ?, ?)
  `);
  for (const r of REGISTRY) {
    insert.run(uuidv4(), r.canonical, JSON.stringify(r.aliases), JSON.stringify([]));
  }
}

// 确定性伪随机（LCG），保证每次重启数据一致
function makeRng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().split('T')[0];
const daysFromNow = (n) => new Date(Date.now() + n * 86400000).toISOString().split('T')[0];

// 渠道：分公司 + 营业部 两层，带 重要度/规模
const CHANNELS = [
  { id: 'ch-gte-sh', name: '国泰海通·上海分公司', parent: null, imp: 'S', aum: 38.5 },
  { id: 'ch-gte-lujiazui', name: '国泰海通·陆家嘴营业部', parent: 'ch-gte-sh', imp: 'A', aum: 11.2 },
  { id: 'ch-swy-sz', name: '申万宏源·深圳分公司', parent: null, imp: 'A', aum: 22.1 },
  { id: 'ch-xy-hq', name: '兴业证券·总部', parent: null, imp: 'A', aum: 18.7 },
  { id: 'ch-cj-sh', name: '长江证券·上海分公司', parent: null, imp: 'B', aum: 9.3 },
  { id: 'ch-zx-bj', name: '中信证券·北京分公司', parent: null, imp: 'S', aum: 41.2 },
  { id: 'ch-zx-jrj', name: '中信证券·金融街营业部', parent: 'ch-zx-bj', imp: 'A', aum: 14.5 },
  { id: 'ch-ht-nj', name: '华泰证券·南京分公司', parent: null, imp: 'A', aum: 26.4 },
  { id: 'ch-zs-sz', name: '招商证券·深圳分公司', parent: null, imp: 'B', aum: 12.8 },
  { id: 'ch-gf-gz', name: '广发证券·广州分公司', parent: null, imp: 'B', aum: 7.6 },
  { id: 'ch-yh-bj', name: '银河证券·北京分公司', parent: null, imp: 'C', aum: 4.2 },
  { id: 'ch-jt-bj', name: '中信建投·北京分公司', parent: null, imp: 'B', aum: 6.9 },
];

// 联系人：每渠道 2-3 人，phone 或 wechat 之一
const CONTACTS = [
  { id: 'ct-zhangwei', ch: 'ch-gte-sh', name: '张伟', title: '投资经理', line: '自营', heat: 3, phone: '13800010001' },
  { id: 'ct-liufang', ch: 'ch-gte-sh', name: '刘芳', title: '产品总监', line: '财富', heat: 4, wechat: 'liufang_gte' },
  { id: 'ct-zhaoming', ch: 'ch-gte-lujiazui', name: '赵明', title: '渠道经理', line: '经纪', heat: 2, phone: '13800010003' },
  { id: 'ct-limingyuan', ch: 'ch-swy-sz', name: '李明远', title: '总经理', line: '资管', heat: 4, phone: '13800020001' },
  { id: 'ct-sunlei', ch: 'ch-swy-sz', name: '孙磊', title: '投资经理', line: '自营', heat: 3, wechat: 'sunlei_swy' },
  { id: 'ct-wangzong', ch: 'ch-xy-hq', name: '王总', title: '负责人', line: '财富', heat: 5, phone: '13800030001' },
  { id: 'ct-zhouting', ch: 'ch-xy-hq', name: '周婷', title: '产品经理', line: '财富', heat: 3, wechat: 'zhouting_xy' },
  { id: 'ct-chenhao', ch: 'ch-cj-sh', name: '陈浩', title: '研究员', line: '自营', heat: 2, phone: '13800040001' },
  { id: 'ct-wulin', ch: 'ch-cj-sh', name: '吴琳', title: '渠道主管', line: '经纪', heat: 3, wechat: 'wulin_cj' },
  { id: 'ct-zhengqiang', ch: 'ch-zx-bj', name: '郑强', title: '机构总监', line: '资管', heat: 5, phone: '13800050001' },
  { id: 'ct-maxiao', ch: 'ch-zx-bj', name: '马晓', title: '投资经理', line: '自营', heat: 4, wechat: 'maxiao_zx' },
  { id: 'ct-fenglei', ch: 'ch-zx-jrj', name: '冯雷', title: '产品负责人', line: '财富', heat: 3, phone: '13800050002' },
  { id: 'ct-xujing', ch: 'ch-ht-nj', name: '许静', title: '总经理', line: '财富', heat: 4, phone: '13800060001' },
  { id: 'ct-gaoxiang', ch: 'ch-ht-nj', name: '高翔', title: '投资经理', line: '自营', heat: 3, wechat: 'gaoxiang_ht' },
  { id: 'ct-lintao', ch: 'ch-zs-sz', name: '林涛', title: '渠道经理', line: '经纪', heat: 2, phone: '13800070001' },
  { id: 'ct-hemin', ch: 'ch-zs-sz', name: '何敏', title: '产品经理', line: '财富', heat: 3, wechat: 'hemin_zs' },
  { id: 'ct-luoyong', ch: 'ch-gf-gz', name: '罗勇', title: '投资总监', line: '资管', heat: 3, phone: '13800080001' },
  { id: 'ct-xiedan', ch: 'ch-gf-gz', name: '谢丹', title: '渠道主管', line: '经纪', heat: 2, wechat: 'xiedan_gf' },
  { id: 'ct-yuanbo', ch: 'ch-yh-bj', name: '袁波', title: '投资经理', line: '自营', heat: 2, phone: '13800090001' },
  { id: 'ct-denghua', ch: 'ch-jt-bj', name: '邓华', title: '机构总监', line: '资管', heat: 4, phone: '13800100001' },
  { id: 'ct-wanqing', ch: 'ch-jt-bj', name: '万青', title: '产品经理', line: '财富', heat: 3, wechat: 'wanqing_jt' },
];

const PRODUCTS = [
  { id: 'p-kczdetf', code: '511800', name: '科创债ETF', aliases: ['科创债', '科创债ETF天弘'], type: 'bond_etf' },
  { id: 'p-xyzetf', code: '511010', name: '信用债ETF', aliases: ['信用债'], type: 'bond_etf' },
  { id: 'p-ziyouetf', code: '159532', name: '自由现金流ETF', aliases: ['自由现金流', '自由现金流ETF天弘'], type: 'equity_etf' },
  { id: 'p-nongyeetf', code: '512620', name: '农业ETF', aliases: ['农业', '天弘农业'], type: 'equity_etf' },
  { id: 'p-yousetf', code: '159157', name: '有色金属ETF', aliases: ['有色', '有色金属'], type: 'equity_etf' },
];

const VISIT_TYPES = ['拜访', '路演', '交流', '餐叙', '培训', '出差', '会议'];
const PURPOSES = ['季度例行拜访', '新产品路演', '费率方案沟通', '保有数据跟进', '科创债ETF近况交流', '自由现金流ETF推介', '年度策略会', '客户答谢餐叙'];
const FEEDBACKS = ['对费率方案认可', '希望补充近三月业绩', '关注红利策略方向', '反馈申购费偏高', '暂无明确意向', '有意加大持营力度'];

export function seedDemoData() {
  const existingUser = db.prepare('SELECT id FROM users WHERE id = ?').get('user-tony');
  if (existingUser) return;

  db.prepare('INSERT INTO users (id, name, role) VALUES (?, ?, ?)').run('user-tony', 'Tony', 'specialist');

  // 渠道
  const chInsert = db.prepare(`INSERT OR IGNORE INTO channels (id, canonical_name, parent_id, owner_id, importance, aum_scale) VALUES (?, ?, ?, 'user-tony', ?, ?)`);
  CHANNELS.forEach(c => chInsert.run(c.id, c.name, c.parent, c.imp, c.aum));

  // 联系人
  const ctInsert = db.prepare(`INSERT OR IGNORE INTO contacts (id, channel_id, name, title, line, phone, wechat, heat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  CONTACTS.forEach(c => ctInsert.run(c.id, c.ch, c.name, c.title, c.line, c.phone || null, c.wechat || null, c.heat));
  const contactsByChannel = {};
  CONTACTS.forEach(c => { (contactsByChannel[c.ch] = contactsByChannel[c.ch] || []).push(c.id); });

  const today = new Date().toISOString().split('T')[0];

  // 今日拜访（计划）
  const todayVisits = [
    { id: 'v-001', channel_id: 'ch-gte-sh', contact_ids: ['ct-zhangwei'], time: '10:00', type: '拜访', purpose: '回应费率问题，推新品自由现金流ETF' },
    { id: 'v-002', channel_id: 'ch-swy-sz', contact_ids: ['ct-limingyuan'], time: '14:00', type: '交流', purpose: '季度例行拜访，介绍科创债ETF近况' },
    { id: 'v-003', channel_id: 'ch-xy-hq', contact_ids: ['ct-wangzong'], time: '16:30', type: '路演', purpose: '新产品路演' },
  ];
  const vInsert = db.prepare(`INSERT OR IGNORE INTO visits (id, owner_id, channel_id, contact_ids, date, time, type, status, purpose, summary, feedback) VALUES (?, 'user-tony', ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  todayVisits.forEach(v => vInsert.run(v.id, v.channel_id, JSON.stringify(v.contact_ids), today, v.time, v.type, 'planned', v.purpose, null, null));

  // 历史拜访按渠道重要度生成：S/A 频次高且近、B/C 频次低且远 —— 近况/趋势/待回访分布更真实
  const rngV = makeRng(990617);
  let count = 0, typeIdx = 0;
  const times = ['09:30', '10:00', '11:00', '14:00', '15:30', '16:30'];
  // [拜访次数, 最近一次距今天数] by 重要度
  const TIER = { S: [7, 2], A: [5, 6], B: [3, 24], C: [2, 38] };
  CHANNELS.forEach((c, ci) => {
    const [nVisits, recentMin0] = TIER[c.imp] || [2, 30];
    const recentMin = recentMin0 + (ci % 3) * 2; // 同档位错开
    const cts = contactsByChannel[c.id] || [];
    for (let k = 0; k < nVisits; k++) {
      // 第 0 次最近，之后逐渐变老到 ~58 天
      const dayOffset = Math.round(recentMin + k * ((58 - recentMin) / Math.max(1, nVisits - 1)));
      const date = daysAgo(dayOffset);
      if (date === today) continue;
      const ct = cts.length ? [pick(rngV, cts)] : [];
      const type = VISIT_TYPES[typeIdx++ % VISIT_TYPES.length];
      vInsert.run(`vh-${count}`, c.id, JSON.stringify(ct), date, pick(rngV, times), type, 'completed', pick(rngV, PURPOSES), `${pick(rngV, PURPOSES)}，沟通顺畅`, pick(rngV, FEEDBACKS));
      count++;
    }
  });
  // 本周计划（未来 1-5 天，给"本周计划"看板）
  const planned = [
    { ch: 'ch-zx-bj', off: 1, time: '10:30', type: '路演' },
    { ch: 'ch-ht-nj', off: 2, time: '14:00', type: '交流' },
    { ch: 'ch-cj-sh', off: 4, time: '15:30', type: '拜访' },
    { ch: 'ch-zs-sz', off: 5, time: '11:00', type: '培训' },
  ];
  planned.forEach((p, i) => {
    const cts = contactsByChannel[p.ch] || [];
    vInsert.run(`vp-${i}`, p.ch, JSON.stringify(cts.length ? [pick(rngV, cts)] : []), daysFromNow(p.off), p.time, p.type, 'planned', pick(rngV, PURPOSES), null, null);
  });

  // 回填 channels.last_visit_days（最近一次 completed 拜访距今天数）
  const lastVisitStmt = db.prepare(`SELECT MIN(julianday('now') - julianday(date)) AS d FROM visits WHERE channel_id=? AND status='completed'`);
  const setDays = db.prepare('UPDATE channels SET last_visit_days=? WHERE id=?');
  const rngD = makeRng(20210618);
  CHANNELS.forEach(c => {
    const r = lastVisitStmt.get(c.id);
    const days = r && r.d != null ? Math.round(r.d) : 30 + Math.floor(rngD() * 60);
    setDays.run(days, c.id);
  });

  // 待办
  const todos = [
    { id: 'ai-001', visit_id: 'v-001', channel_id: 'ch-gte-sh', content: '给张伟发近三月表现', due_date: daysAgo(1), status: 'overdue' },
    { id: 'ai-002', visit_id: 'v-002', channel_id: 'ch-swy-sz', content: '给李总寄折页', due_date: today, status: 'pending' },
    { id: 'ai-003', visit_id: null, channel_id: 'ch-cj-sh', content: '长江证券跟进保有数据', due_date: daysFromNow(3), status: 'pending' },
    { id: 'ai-004', visit_id: null, channel_id: 'ch-zx-bj', content: '中信北京补发自由现金流ETF资料', due_date: daysAgo(2), status: 'overdue' },
    { id: 'ai-005', visit_id: null, channel_id: 'ch-ht-nj', content: '华泰南京约下季度策略会', due_date: daysFromNow(5), status: 'pending' },
    { id: 'ai-006', visit_id: null, channel_id: 'ch-gf-gz', content: '广发广州回访久未联系', due_date: daysFromNow(1), status: 'pending' },
  ];
  const aiInsert = db.prepare(`INSERT OR IGNORE INTO action_items (id, visit_id, channel_id, content, due_date, status) VALUES (?, ?, ?, ?, ?, ?)`);
  todos.forEach(t => aiInsert.run(t.id, t.visit_id, t.channel_id, t.content, t.due_date, t.status));

  // 产品
  const pInsert = db.prepare(`INSERT OR IGNORE INTO products (id, code, name, aliases, type) VALUES (?, ?, ?, ?, ?)`);
  PRODUCTS.forEach(p => pInsert.run(p.id, p.code, p.name, JSON.stringify(p.aliases), p.type));

  // 费率（科创债 + 自由现金流 各 A/C）
  const fees = [
    { id: 'f-511800-a', code: '511800', share_class: 'A', sub_fees: [{ threshold: 0, rate: 0.012 }, { threshold: 100000, rate: 0.006 }, { threshold: 500000, rate: 0.001 }], red_fees: [{ days: 7, rate: 0.015 }, { days: 30, rate: 0.005 }, { days: 365, rate: 0 }], mgmt: 0.0015, custody: 0.0005, sales: 0.0025, min_sub: 1000, arrival: 'T+1' },
    { id: 'f-511800-c', code: '511800', share_class: 'C', sub_fees: [], red_fees: [{ days: 7, rate: 0.015 }, { days: 30, rate: 0 }], mgmt: 0.0015, custody: 0.0005, sales: 0.004, min_sub: 1000, arrival: 'T+1' },
    { id: 'f-159532-a', code: '159532', share_class: 'A', sub_fees: [{ threshold: 0, rate: 0.01 }, { threshold: 500000, rate: 0.005 }], red_fees: [{ days: 7, rate: 0.015 }, { days: 30, rate: 0.0075 }, { days: 365, rate: 0 }], mgmt: 0.005, custody: 0.001, sales: 0, min_sub: 100, arrival: 'T+1' },
    { id: 'f-159532-c', code: '159532', share_class: 'C', sub_fees: [], red_fees: [{ days: 7, rate: 0.015 }, { days: 30, rate: 0 }], mgmt: 0.005, custody: 0.001, sales: 0.006, min_sub: 100, arrival: 'T+1' },
  ];
  const fInsert = db.prepare(`INSERT OR IGNORE INTO fee_schedules (id, product_code, share_class, subscription_fees, redemption_fees, mgmt_fee, custody_fee, sales_service_fee, min_subscription, redemption_arrival) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  fees.forEach(f => fInsert.run(f.id, f.code, f.share_class, JSON.stringify(f.sub_fees), JSON.stringify(f.red_fees), f.mgmt, f.custody, f.sales, f.min_sub, f.arrival));

  // 材料
  const materials = [
    { id: 'm-001', code: '511800', title: '科创债ETF月报', category: 'monthly_report', file_type: 'pdf', url: '/mock/materials/kczdetf_monthly.pdf' },
    { id: 'm-002', code: '511800', title: '科创债ETF路演PPT', category: 'roadshow', file_type: 'pptx', url: '/mock/materials/kczdetf_roadshow.pptx' },
    { id: 'm-003', code: '511800', title: '科创债ETF投资手册', category: 'handbook', file_type: 'pdf', url: '/mock/materials/kczdetf_handbook.pdf' },
    { id: 'm-004', code: '159532', title: '自由现金流ETF产品折页', category: 'brochure', file_type: 'pdf', url: '/mock/materials/ziyou_brochure.pdf' },
    { id: 'm-005', code: '159532', title: '自由现金流ETF路演PPT', category: 'roadshow', file_type: 'pptx', url: '/mock/materials/ziyou_roadshow.pptx' },
    { id: 'm-006', code: '512620', title: '农业ETF月报', category: 'monthly_report', file_type: 'pdf', url: '/mock/materials/nongye_monthly.pdf' },
  ];
  const mInsert = db.prepare(`INSERT OR IGNORE INTO materials (id, product_code, title, category, file_type, url) VALUES (?, ?, ?, ?, ?, ?)`);
  materials.forEach(m => mInsert.run(m.id, m.code, m.title, m.category, m.file_type, m.url));

  // 保有 byChannel
  const HOLDINGS = {
    '511800': [['国泰海通', 3.2, 2.1], ['中信证券', 2.8, 3.4], ['申万宏源', 1.6, 0.9], ['华泰证券', 1.1, 1.3], ['兴业证券', 0.8, 0.4]],
    '511010': [['中信证券', 2.1, 2.6], ['国泰海通', 1.8, 1.2], ['招商证券', 0.9, 0.6], ['广发证券', 0.5, 0.3]],
    '159532': [['国泰海通', 1.4, 0.6], ['兴业证券', 1.1, 0.4], ['华泰证券', 0.8, 0.5], ['中信建投', 0.4, 0.2]],
    '512620': [['申万宏源', 0.9, 0.3], ['长江证券', 0.6, 0.2], ['广发证券', 0.4, 0.1]],
    '159157': [['中信证券', 1.2, 0.8], ['国泰海通', 0.9, 0.4], ['银河证券', 0.3, 0.1]],
  };
  const hInsert = db.prepare(`INSERT OR IGNORE INTO product_holdings (id, product_code, channel_name, retail, institution) VALUES (?, ?, ?, ?, ?)`);
  Object.entries(HOLDINGS).forEach(([code, rows]) => {
    rows.forEach(([ch, retail, inst], i) => hInsert.run(`h-${code}-${i}`, code, ch, retail, inst));
  });

  // 多日事件（首发 / 持营）
  const events = [
    { id: 'ev-1', title: '自由现金流ETF 首发', type: '首发', code: '159532', start: daysAgo(2), end: daysFromNow(5), status: 'ongoing' },
    { id: 'ev-2', title: '科创债ETF 持营冲量', type: '持营', code: '511800', start: daysAgo(10), end: daysFromNow(20), status: 'ongoing' },
    { id: 'ev-3', title: '农业ETF 持营', type: '持营', code: '512620', start: daysAgo(5), end: daysFromNow(10), status: 'ongoing' },
  ];
  const evInsert = db.prepare(`INSERT OR IGNORE INTO events (id, title, type, product_code, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  events.forEach(e => evInsert.run(e.id, e.title, e.type, e.code, e.start, e.end, e.status));

  console.log(`✅ 演示数据已写入（渠道 ${CHANNELS.length} · 联系人 ${CONTACTS.length} · 拜访 ${count + 3} · 事件 ${events.length}）`);
}
