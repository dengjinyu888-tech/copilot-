import Anthropic from '@anthropic-ai/sdk';
import { resolveChannel } from './channelResolver.js';

// AI 配置全部走环境变量（backend/.env），换公司 key/网关只改 .env，代码不动
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-6';
const BASE_URL = process.env.ANTHROPIC_BASE_URL || undefined; // 公司代理网关，未设则用官方默认

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'missing',
  ...(BASE_URL ? { baseURL: BASE_URL } : {}),
});

// 是否已配置可用的 key（排除空值/占位符），未启用则全链路降级
export function isAiEnabled() {
  const k = process.env.ANTHROPIC_API_KEY || '';
  return k.startsWith('sk-ant-') && !/xxx|请替换|占位|your[-_]?key/i.test(k);
}

export function aiStatus() {
  return { enabled: isAiEnabled(), model: MODEL, baseURL: BASE_URL || 'https://api.anthropic.com' };
}

const CAPTURE_SYSTEM = `你是"渠道拜访副驾"的录入解析引擎。
解析中文自由口述/文字描述/名片或截图中的券商渠道拜访信息，顺序不限、可口语化、可夹待办、可多位联系人。

规则：
- 券商：规范化全称，常见别名归一（国君/国泰君安/海通→国泰海通；申万/申宏/宏源→申万宏源；兴业/兴证→兴业证券；长江/长证→长江证券；中信/CITIC→中信证券；建投/中建投→中信建投；华泰/涨乐→华泰证券；银河/中国银河→银河证券；招商/招证→招商证券；广发→广发证券）
- 分公司：如"上海分公司"；仅城市名+券商时按分公司处理
- 营业部：如"陆家嘴营业部"，无则空
- 联系人：数组，可多位。每位含 姓名（仅"张总"时填"张总"）、职位（投资经理/总经理/负责人/研究员等）、条线（自营/资管/财富/经纪/机构/零售/其他，按语义推断）、电话、微信
- 纪要：本次沟通要点/聊了什么/反馈（一两句），无则空
- 待办：content + dueDate(YYYY-MM-DD，相对时间按今日估算，估不出填null)
- 每字段/每联系人给 confidence(0~1)，未提到给空值/空数组 + 0
- 名片图片：重点抽 姓名/职位/电话/微信/公司(→券商)/部门(→分公司或营业部)

只输出JSON，无解释、无markdown代码块。`;

export async function parseCapture(text, images = []) {
  if (!isAiEnabled()) throw new Error('AI 未启用（缺 ANTHROPIC_API_KEY）');
  const today = new Date().toISOString().split('T')[0];
  const messages = [
    {
      role: 'user',
      content: images.length > 0
        ? [
            ...images.map(b64 => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } })),
            { type: 'text', text: `今天是${today}。请解析以下内容（如有图片/名片请一并识别）：\n\n${text || '请从图片中提取信息'}` }
          ]
        : `今天是${today}。请解析：\n\n${text}`
    }
  ];

  const schema = `{
  "券商":   {"value":"", "raw":"", "confidence":0},
  "分公司": {"value":"", "confidence":0},
  "营业部": {"value":"", "confidence":0},
  "联系人": [{"姓名":"", "职位":"", "条线":"", "电话":"", "微信":"", "confidence":0}],
  "纪要":   {"value":"", "confidence":0},
  "待办":   [{"content":"", "dueDate":null, "confidence":0}]
}`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1536,
    system: CAPTURE_SYSTEM + `\n\n输出Schema：${schema}`,
    messages,
  });

  const raw = response.content[0].text.trim();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    parsed = match ? JSON.parse(match[0]) : null;
  }
  if (!parsed) throw new Error('AI 解析结果不是有效 JSON');

  // 渠道归一
  const channelVal = parsed['券商']?.value;
  if (channelVal) {
    const resolved = resolveChannel(channelVal);
    if (resolved.matched && resolved.canonicalName !== channelVal) {
      parsed['券商'].raw = channelVal;
      parsed['券商'].value = resolved.canonicalName;
      parsed['券商'].normalized = true;
    }
  }
  return parsed;
}

const BRIEF_SYSTEM = `你是渠道拜访副驾。根据提供的渠道/联系人信息、历史拜访、未结待办，生成简洁的拜访前简报。
输出格式JSON：
{
  "cooperation": "当前合作近况（1-2句）",
  "lastVisit": { "date": "", "summary": "上次拜访要点", "pending": "未结事项" },
  "suggestedTopics": [{"title": "议题标题", "reason": "原因"}],
  "materials": ["推荐携带材料"]
}
只输出JSON，无解释。`;

export async function generateBrief(context) {
  if (!isAiEnabled()) throw new Error('AI 未启用（缺 ANTHROPIC_API_KEY）');
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: BRIEF_SYSTEM,
    messages: [{ role: 'user', content: JSON.stringify(context, null, 2) }],
  });

  const raw = response.content[0].text.trim();
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : { error: '简报生成失败' };
  }
}
