// 拜访类型 → 配色（红系 + 辅助色），首页/拜访日历/洞察统一引用
export const VISIT_TYPE_COLORS = {
  '拜访': '#C00000',
  '路演': '#E0A100',
  '交流': '#4D9FFF',
  '餐叙': '#B07CFF',
  '培训': '#2DD4BF',
  '出差': '#64748B',
  '会议': '#1F8B4C',
};
export const VISIT_TYPES = Object.keys(VISIT_TYPE_COLORS);
export const typeColor = (t) => VISIT_TYPE_COLORS[t] || '#9AA3AF';

// 事件类型 → 配色
export const EVENT_TYPE_COLORS = { '首发': '#C00000', '持营': '#E0A100' };
