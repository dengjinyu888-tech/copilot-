// 线上部署时设 VITE_API_BASE=https://<后端域名>/api；本地不设则走 vite 代理的 /api
const BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '');

async function req(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(BASE + path, opts);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export const api = {
  // Capture
  capture: (data) => req('POST', '/capture', data),
  confirmCapture: (id, fields) => req('POST', `/capture/${id}/confirm`, fields),
  pendingCaptures: () => req('GET', '/capture/pending'),

  // Visits
  visits: (params = {}) => req('GET', '/visits?' + new URLSearchParams(params)),
  visit: (id) => req('GET', `/visits/${id}`),
  visitBrief: (id) => req('GET', `/visits/${id}/brief`),
  createVisit: (data) => req('POST', '/visits', data),
  updateVisit: (id, data) => req('PUT', `/visits/${id}`, data),

  // Channels
  channels: () => req('GET', '/channels'),
  channel: (id) => req('GET', `/channels/${id}`),
  resolveChannel: (name) => req('GET', `/channels/resolve?name=${encodeURIComponent(name)}`),

  // Contacts
  contacts: (params = {}) => req('GET', '/contacts?' + new URLSearchParams(params)),
  contact: (id) => req('GET', `/contacts/${id}`),

  // Products
  products: (params = {}) => req('GET', '/products?' + new URLSearchParams(params)),
  productFees: (code) => req('GET', `/products/${code}/fees`),
  productMaterials: (code) => req('GET', `/products/${code}/materials`),
  productHoldings: (code) => req('GET', `/products/${code}/holdings`),

  // Events（多日首发/持营）
  events: () => req('GET', '/events'),

  // Action Items
  actionItems: (params = {}) => req('GET', '/action-items?' + new URLSearchParams(params)),
  createActionItem: (data) => req('POST', '/action-items', data),
  doneActionItem: (id) => req('PUT', `/action-items/${id}/done`),
};
