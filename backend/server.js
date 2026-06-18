import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { seedRegistry, seedDemoData } from './db/seed.js';
import { aiStatus } from './services/claudeService.js';

import captureRouter from './routers/capture.js';
import channelsRouter from './routers/channels.js';
import contactsRouter from './routers/contacts.js';
import visitsRouter from './routers/visits.js';
import productsRouter from './routers/products.js';
import actionItemsRouter from './routers/actionItems.js';
import eventsRouter from './routers/events.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());  // 内部演示工具：放开跨域（前端走 vite proxy 同源，隧道亦通）
app.use(express.json({ limit: '10mb' }));

// 初始化数据库 & 种子
seedRegistry();
seedDemoData();

app.use('/api/capture', captureRouter);
app.use('/api/channels', channelsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/visits', visitsRouter);
app.use('/api/products', productsRouter);
app.use('/api/action-items', actionItemsRouter);
app.use('/api/events', eventsRouter);

app.get('/health', (_, res) => res.json({ ok: true, ai: aiStatus(), time: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`渠道拜访副驾后端运行于 http://localhost:${PORT}`);
  const ai = aiStatus();
  if (ai.enabled) console.log(`AI 已启用（model=${ai.model}，endpoint=${ai.baseURL}）`);
  else console.log('AI 未启用（缺 ANTHROPIC_API_KEY）——录入将降级为人工补全，简报用兜底模板');
});
