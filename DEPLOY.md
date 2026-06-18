# 渠道拜访副驾 · 部署上线清单

> 前端 = Vercel（静态）；后端 = Render（Node Web Service）。
> 配置/产物我已备齐；**凡需登录或点 Deploy 的步骤都标了 ⏸ 停 —— 由你操作**。

---

## 0. 前置：推到 GitHub（Vercel/Render 从仓库拉代码）
项目当前不是 git 仓库。先建库（`.gitignore` 已备好，会排除 `node_modules / .env / data / dist`）：
```
cd "D:\天弘基金\AI材料\渠道拜访副驾"
git init && git add . && git commit -m "init: 渠道拜访副驾"
```
⏸ **停**：在 GitHub 新建一个空仓库 → 把它设为 remote 并 push（需要你的 GitHub 账号）：
```
git remote add origin https://github.com/<你的账号>/cvc.git
git branch -M main && git push -u origin main
```

---

## 1. 后端 → Render
⏸ **停**：登录 https://render.com → New → **Blueprint**（自动读取根目录 `render.yaml`）
或 New → **Web Service** 手动填：
- Root Directory：`backend`
- Build：`npm install`　Start：`node server.js`
- Health Check Path：`/health`
- 环境变量（见下方清单）——其中 `ANTHROPIC_API_KEY` 填**公司 key**
- 点 **Create / Deploy**（这一下你来点）

部署完拿到后端域名，例：`https://cvc-backend.onrender.com`
自检：浏览器打开 `https://cvc-backend.onrender.com/health` 应返回 `{"ok":true,"ai":{"enabled":true,...}}`

---

## 2. 前端 → Vercel
⏸ **停**：登录 https://vercel.com → Add New Project → 选同一个 GitHub 仓库
- Root Directory：`frontend`（其余 Vite 预设自动识别，已带 `vercel.json`）
- 环境变量：`VITE_API_BASE = https://cvc-backend.onrender.com/api`（**结尾带 /api**，换成你第 1 步的真实后端域名）
- 点 **Deploy**（这一下你来点）

部署完拿到前端域名，例：`https://cvc.vercel.app` —— **这就是发评委的固定链接**。

---

## 3. 环境变量清单（复制用）
**Render（后端）**
| 变量 | 值 |
|---|---|
| `ANTHROPIC_API_KEY` | 公司真实 key（机密，仅填控制台，勿入库） |
| `ANTHROPIC_BASE_URL` | `https://api.anthropic.com`（公司代理网关则改这里） |
| `CLAUDE_MODEL` | `claude-sonnet-4-6` |
| `NODE_VERSION` | `20` |

**Vercel（前端）**
| 变量 | 值 |
|---|---|
| `VITE_API_BASE` | `https://<后端域名>/api` |

---

## 4. 注意事项
- **CORS**：后端已 `app.use(cors())` 放开全部来源，Vercel 域名直接可用；如需收紧，把允许域名做成环境变量再过滤。
- **SQLite**：Render 免费层重启会重置磁盘，启动时 `seed` 自动重建演示数据 —— demo 无影响。
- **冷启动**：Render 免费层闲置会休眠，首访冷启动约 30–60s。**demo 前先用手机点一下前端链接预热**，并确认 `/health` 正常。
- **改 key/网关**：上线后只需在 Render 控制台改 `ANTHROPIC_*` 环境变量并 redeploy，代码不动。

---

## 备选：临时链接（你自己马上能跑，无需任何账号）
后端(3001)+前端(5174)在跑时，新开 PowerShell：
```
cloudflared tunnel --url http://localhost:5174
```
打印的 `https://xxx.trycloudflare.com` 即任意网络可访问（窗口别关、电脑别息屏；重启会换网址）。
> 注意：此方式会把含渠道/联系人数据的本地服务公开到公网，仅在你确认无敏感数据顾虑时使用。
