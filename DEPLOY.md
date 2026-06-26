# 基金板块资金流入面板 · 部署指引

把本项目变成公网可访问的网站，任何人打开链接即可使用。

## 前置准备（只需做一次）

### 1. 注册 GitHub 账号
- 打开 https://github.com/signup
- 用邮箱注册（免费）

### 2. 注册 Vercel 账号
- 打开 https://vercel.com/signup
- **用 GitHub 账号登录**（推荐，可一键关联）

## 部署步骤

### 第一步：创建 GitHub 仓库并上传代码

1. 打开 https://github.com/new
2. Repository name 填：`fund-flow-board`
3. 选择 **Private**（私有）或 Public 都行
4. **不要**勾选 "Add a README"、".gitignore"、"license"（保持空仓库）
5. 点 **Create repository**

创建后，GitHub 会显示推送命令。在本项目目录（`Desktop/fund-flow-board`）打开终端，执行：

```bash
# 注意：把 YOUR_USERNAME 换成你的 GitHub 用户名
git remote add origin https://github.com/YOUR_USERNAME/fund-flow-board.git
git branch -M main
git push -u origin main
```

推送时会弹出登录验证，按提示用浏览器授权即可。

### 第二步：在 Vercel 导入项目

1. 打开 https://vercel.com/new
2. 左侧找到刚推送的 `fund-flow-board` 仓库，点 **Import**
3. 配置页面保持默认即可（Vercel 会自动识别 Next.js）：
   - Framework Preset: Next.js（自动）
   - Root Directory: `./`（默认）
   - 不用改任何环境变量
4. 点 **Deploy**

等待 1~2 分钟，部署完成后会显示：

```
🎉 Congratulations! Your project is now live.
```

页面上会出现一个网址，形如：
```
https://fund-flow-board-xxxxx.vercel.app
```

**这个网址就是你的公网地址**，任何人打开都能用。把这个链接发给别人即可。

## 后续更新

以后每次改完代码，只需：

```bash
git add -A
git commit -m "修改说明"
git push
```

推送到 GitHub 后，Vercel 会**自动重新部署**，1~2 分钟后线上就是最新版本。

## 本地开发

```bash
npm install        # 首次安装依赖
npm run dev        # 启动开发服务器，访问 http://localhost:3000
npm run build      # 生产构建
```

## 常见问题

**Q: 部署后访问报错 / 数据加载失败？**
A: 东方财富接口偶发不稳定，刷新页面即可；若持续失败，检查 Vercel 的 Functions 日志（Dashboard → 项目 → Logs）。

**Q: 免费额度够用吗？**
A: Vercel 免费版每月 10 万次 Serverless 调用 + 100GB 流量。本面板每次刷新 1 次调用，60 秒一次，单用户一天约 1440 次，10 个常驻用户也才 1.4 万次/月，完全够用。

**Q: 想绑定自己的域名？**
A: Vercel 项目设置 → Domains → 添加域名，按提示配置 DNS 即可。

**Q: 数据多久更新一次？**
A: 每 60 秒自动刷新。交易时间（工作日 9:30–15:00）数据持续变化；非交易时间显示最近一个交易日收盘数据。
