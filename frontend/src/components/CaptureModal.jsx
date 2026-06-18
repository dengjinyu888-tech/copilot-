import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useEscape } from '../lib/useEscape.js';
import { compressImage } from '../lib/image.js';

const TH = 0.75; // 低置信度阈值

const EXAMPLES = [
  '今天见了国泰海通张伟，投资经理，自营条线，聊了科创债ETF券结合作，他反馈申购费偏高，下周发近三月表现给他',
  '申万宏源深圳李明远总，资管，电话13800020001，微信sunlei，聊了信用债ETF，6月25日前寄折页',
  '兴业证券总部王总，财富线，推荐自由现金流ETF，感兴趣，下周三跟进',
];

const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function CaptureModal({ onClose }) {
  const [tab, setTab] = useState('text');     // text | voice | image
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);    // [{dataUrl, base64}]
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [fields, setFields] = useState(null);
  const [captureId, setCaptureId] = useState(null);
  const [aiFallback, setAiFallback] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // 语音
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recRef = useRef(null);
  const finalRef = useRef('');

  useEscape(onClose);
  useEffect(() => () => { try { recRef.current?.stop(); } catch { /* noop */ } }, []);

  const toFields = (p) => ({
    券商: { ...(p['券商'] || { value: '', confidence: 0 }) },
    分公司: { ...(p['分公司'] || { value: '', confidence: 0 }) },
    营业部: { ...(p['营业部'] || { value: '', confidence: 0 }) },
    联系人: (p['联系人']?.length ? p['联系人'] : [{ 姓名: '', 职位: '', 条线: '', 电话: '', 微信: '', confidence: 0 }])
      .map(c => ({ 姓名: c['姓名'] || '', 职位: c['职位'] || '', 条线: c['条线'] || '', 电话: c['电话'] || '', 微信: c['微信'] || '', confidence: c.confidence ?? 0 })),
    纪要: { ...(p['纪要'] || { value: '', confidence: 0 }) },
    待办: (p['待办'] || []).map(t => ({ content: t.content || '', dueDate: t.dueDate || '', confidence: t.confidence ?? 0 })),
  });

  const parse = async () => {
    if (!text.trim() && images.length === 0) { setError('请输入文字、说话或上传图片'); return; }
    setError(''); setParsing(true);
    try {
      const res = await api.capture({ type: images.length ? 'image' : (tab === 'voice' ? 'voice' : 'text'), text, images: images.map(i => i.base64) });
      setCaptureId(res.captureId);
      setParsed(res.parsed);
      setFields(toFields(res.parsed));
      setAiFallback(!!res.aiFallback);
    } catch (e) {
      setError(e.message || 'AI 解析失败，请检查后端 ANTHROPIC_API_KEY 或网络');
    } finally {
      setParsing(false);
    }
  };

  const confirm = async () => {
    setSaving(true); setError('');
    try {
      await api.confirmCapture(captureId, {
        fields: {
          券商: fields.券商.value, 分公司: fields.分公司.value, 营业部: fields.营业部.value,
          联系人: fields.联系人.filter(c => c.姓名.trim()),
          纪要: fields.纪要.value,
          待办: fields.待办.filter(t => t.content.trim()),
        },
      });
      setSaved(true);
      setTimeout(onClose, 850);
    } catch (e) {
      setError(e.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 语音录入
  const toggleVoice = () => {
    if (!SpeechRec) return;
    if (listening) { recRef.current?.stop(); return; }
    const rec = new SpeechRec();
    rec.lang = 'zh-CN'; rec.interimResults = true; rec.continuous = true;
    finalRef.current = text ? text + ' ' : '';
    rec.onresult = (e) => {
      let interimT = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalRef.current += t; else interimT += t;
      }
      setText(finalRef.current);
      setInterim(interimT);
    };
    rec.onerror = () => { setListening(false); setInterim(''); };
    rec.onend = () => {
      setListening(false); setInterim('');
      if (finalRef.current.trim()) setTimeout(() => parse(), 150);
    };
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const img = await compressImage(file);
      setImages([img]); setError('');
    } catch { setError('图片读取失败，请换一张'); }
  };

  const updF = (key, value) => setFields(f => ({ ...f, [key]: { ...f[key], value } }));
  const updContact = (i, k, v) => setFields(f => { const arr = [...f.联系人]; arr[i] = { ...arr[i], [k]: v }; return { ...f, 联系人: arr }; });
  const addContact = () => setFields(f => ({ ...f, 联系人: [...f.联系人, { 姓名: '', 职位: '', 条线: '', 电话: '', 微信: '', confidence: 1 }] }));
  const rmContact = (i) => setFields(f => ({ ...f, 联系人: f.联系人.filter((_, j) => j !== i) }));
  const updTodo = (i, k, v) => setFields(f => { const arr = [...f.待办]; arr[i] = { ...arr[i], [k]: v }; return { ...f, 待办: arr }; });
  const addTodo = () => setFields(f => ({ ...f, 待办: [...f.待办, { content: '', dueDate: '', confidence: 1 }] }));

  const low = (c) => (c ?? 0) < TH;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()} style={{ maxWidth: 600, margin: '0 auto', borderRadius: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="section-label"><span>{parsed ? '确认归档' : '录入信息'}</span></span>
          <button onClick={onClose} style={{ fontSize: 22, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
        </div>

        {!parsed ? (
          <>
            <div style={{ display: 'flex', gap: 3, marginBottom: 12, background: '#F1F3F6', borderRadius: 10, padding: 3 }}>
              {[['text', '⌨️ 写'], ['voice', '🎤 说'], ['image', '📷 拍']].map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} style={{
                  flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font)',
                  background: tab === k ? '#fff' : 'transparent', color: tab === k ? 'var(--brand)' : 'var(--text-2)', boxShadow: tab === k ? 'var(--sh)' : 'none',
                }}>{l}</button>
              ))}
            </div>

            {tab === 'text' && (
              <>
                <textarea className="input-field" value={text} onChange={e => setText(e.target.value)}
                  placeholder="随便说——「见了国泰海通张伟，投资经理，聊了科创债ETF，下周发月报给他」" rows={4} style={{ resize: 'none', marginBottom: 8 }} autoFocus />
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 4 }}>示例：</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {EXAMPLES.map((ex, i) => (
                    <button key={i} onClick={() => setText(ex)} style={{ textAlign: 'left', padding: '6px 10px', background: '#FAFBFC', border: '1px solid var(--line-2)', borderRadius: 6, fontSize: 12, color: 'var(--text-2)', cursor: 'pointer', lineHeight: 1.5 }}>{ex}</button>
                  ))}
                </div>
              </>
            )}

            {tab === 'voice' && (
              <div style={{ textAlign: 'center', padding: '18px 0' }}>
                {!SpeechRec ? (
                  <div style={{ color: 'var(--text-2)', fontSize: 14 }}>
                    <div style={{ fontSize: 40, marginBottom: 8 }}>🎤</div>
                    当前浏览器不支持语音识别，请改用「写」输入。
                  </div>
                ) : (
                  <>
                    <button onClick={toggleVoice} style={{
                      width: 84, height: 84, borderRadius: '50%', border: 'none', cursor: 'pointer', color: '#fff', fontSize: 32,
                      background: listening ? 'var(--brand-grad)' : '#fff', boxShadow: listening ? '0 0 0 8px rgba(192,0,0,.15), var(--sh-brand)' : 'var(--sh)',
                      animation: listening ? 'pulse 1.2s ease-in-out infinite' : 'none',
                    }}>{listening ? '⏹' : '🎤'}</button>
                    <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 12 }}>{listening ? '正在聆听… 再次点击结束' : '点击开始说话（普通话）'}</div>
                    {(text || interim) && (
                      <div className="input-field" style={{ marginTop: 12, textAlign: 'left', minHeight: 60, fontSize: 14 }}>
                        {text}<span style={{ color: 'var(--text-3)' }}>{interim}</span>
                      </div>
                    )}
                    <style>{`@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}`}</style>
                  </>
                )}
              </div>
            )}

            {tab === 'image' && (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                {images.length === 0 ? (
                  <label style={{ display: 'block', border: '2px dashed var(--line-2)', borderRadius: 12, padding: '32px 16px', cursor: 'pointer', color: 'var(--text-2)' }}>
                    <div style={{ fontSize: 40, marginBottom: 8 }}>📷</div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>拍照 / 选择名片或截图</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>名片自动识别 姓名/电话/微信/公司/职位</div>
                    <input type="file" accept="image/*" capture="environment" onChange={pickImage} style={{ display: 'none' }} />
                  </label>
                ) : (
                  <div>
                    <img src={images[0].dataUrl} alt="预览" style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 12, boxShadow: 'var(--sh)' }} />
                    <div><button onClick={() => setImages([])} style={{ marginTop: 8, fontSize: 12, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>重新选择</button></div>
                  </div>
                )}
              </div>
            )}

            {error && <div style={{ color: 'var(--brand)', fontSize: 13, margin: '8px 0', padding: '6px 10px', background: 'var(--brand-soft)', borderRadius: 6 }}>{error}</div>}

            <button className="btn-primary" style={{ width: '100%', marginTop: 12 }} onClick={parse}
              disabled={parsing || listening || (tab === 'voice' && !text)}>
              {parsing ? <><span className="spinner" /> AI 识别中…</> : '✨ AI 识别归档'}
            </button>
          </>
        ) : (
          <>
            <div style={{ marginBottom: 10, fontSize: 12, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              请核对并修改后入库
              {aiFallback && <span className="low-confidence" style={{ padding: '2px 8px', borderRadius: 6, fontSize: 11 }}>⚠ AI 未启用，已存原文到纪要，请手工补全</span>}
              {!aiFallback && Object.values(fields).some(v => Array.isArray(v) ? v.some(x => low(x.confidence)) : low(v.confidence)) &&
                <span style={{ background: 'var(--warn-bg)', color: 'var(--warn-text)', padding: '2px 8px', borderRadius: 6, fontSize: 11 }}>⚠ 黄色字段置信度偏低</span>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
              <Field label="🏢 券商" lowc={low(fields.券商.confidence)} value={fields.券商.value} onChange={v => updF('券商', v)}
                hint={parsed?.['券商']?.normalized && `已归一：${parsed['券商'].raw} → ${fields.券商.value}`} />
              <div style={{ display: 'flex', gap: 10 }}>
                <Field style={{ flex: 1 }} label="📍 分公司" lowc={low(fields.分公司.confidence)} value={fields.分公司.value} onChange={v => updF('分公司', v)} />
                <Field style={{ flex: 1 }} label="🏬 营业部" lowc={low(fields.营业部.confidence)} value={fields.营业部.value} onChange={v => updF('营业部', v)} />
              </div>

              {/* 联系人（可多位）*/}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-2)' }}>👤 联系人</span>
                  <button onClick={addContact} style={{ fontSize: 12, color: 'var(--brand)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>+ 添加</button>
                </div>
                {fields.联系人.map((c, i) => (
                  <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 10, marginBottom: 8, background: '#FAFBFC' }}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                      <input className={`input-field${low(c.confidence) ? ' low-confidence' : ''}`} placeholder="姓名" value={c.姓名} onChange={e => updContact(i, '姓名', e.target.value)} style={{ flex: 1, fontSize: 13 }} />
                      <input className="input-field" placeholder="职位" value={c.职位} onChange={e => updContact(i, '职位', e.target.value)} style={{ flex: 1, fontSize: 13 }} />
                      {fields.联系人.length > 1 && <button onClick={() => rmContact(i)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 18 }}>×</button>}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input className="input-field" placeholder="条线" value={c.条线} onChange={e => updContact(i, '条线', e.target.value)} style={{ flex: 1, fontSize: 13 }} />
                      <input className="input-field" placeholder="电话" value={c.电话} onChange={e => updContact(i, '电话', e.target.value)} style={{ flex: 1, fontSize: 13 }} />
                      <input className="input-field" placeholder="微信" value={c.微信} onChange={e => updContact(i, '微信', e.target.value)} style={{ flex: 1, fontSize: 13 }} />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div style={{ fontSize: 12, color: low(fields.纪要.confidence) ? 'var(--warn-text)' : 'var(--text-2)', marginBottom: 4 }}>📝 纪要</div>
                <textarea className={`input-field${low(fields.纪要.confidence) ? ' low-confidence' : ''}`} value={fields.纪要.value} onChange={e => updF('纪要', e.target.value)} rows={2} style={{ resize: 'vertical', fontSize: 13 }} />
              </div>

              {/* 待办 */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-2)' }}>☑ 待办</span>
                  <button onClick={addTodo} style={{ fontSize: 12, color: 'var(--brand)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>+ 添加</button>
                </div>
                {fields.待办.map((t, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                    <input className="input-field" placeholder="待办内容" value={t.content} onChange={e => updTodo(i, 'content', e.target.value)} style={{ flex: 1, fontSize: 12 }} />
                    <input className="input-field" type="date" value={t.dueDate || ''} onChange={e => updTodo(i, 'dueDate', e.target.value)} style={{ width: 140, fontSize: 12 }} />
                  </div>
                ))}
              </div>
            </div>

            {error && <div style={{ color: 'var(--brand)', fontSize: 13, marginBottom: 8 }}>{error}</div>}

            {saved ? (
              <div style={{ textAlign: 'center', color: 'var(--success)', padding: 12, fontWeight: 700, fontSize: 15 }}>✓ 已保存到档案</div>
            ) : (
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-ghost" style={{ flex: 1 }} onClick={() => { setParsed(null); setFields(null); setCaptureId(null); setError(''); }}>重来</button>
                <button className="btn-primary" style={{ flex: 2 }} onClick={confirm} disabled={saving}>{saving ? <><span className="spinner" /> 保存中…</> : '保存到档案'}</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, lowc, hint, style }) {
  return (
    <div style={style}>
      <div style={{ fontSize: 12, color: lowc ? 'var(--warn-text)' : 'var(--text-2)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
        {label}{lowc && <span style={{ fontSize: 10, background: 'var(--warn-bg)', color: 'var(--warn-text)', padding: '0 4px', borderRadius: 3 }}>低置信</span>}
      </div>
      <input className={`input-field${lowc ? ' low-confidence' : ''}`} value={value} onChange={e => onChange(e.target.value)} style={{ fontSize: 13 }} />
      {hint && <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{hint}</div>}
    </div>
  );
}
