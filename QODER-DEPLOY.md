# Qoder Sites 源码交接

本说明用于 `scripts/prepare-release.mjs` 生成的整理版 `ink-clinic-release`。它是可直接托管的静态网页游戏，正式入口为 `dist/index.html`；`dist/` 中的 JavaScript 是未压缩、可继续编辑的源码。无数据库、Server Functions、远程模型调用或密钥要求。

## 从此源码发布

1. 将整理后的仓库导入或打开到 Qoder 中，保留目录和相对资源路径。
2. 可运行 `npm run build` 生成 `site/`，也可直接选择现成的 `dist/` 目录。
3. 在 Qoder 的 Sites 任务中说明：“基于这个已有游戏项目发布静态站点，入口是 site/index.html（或 dist/index.html），保留现有玩法、美术和音频，不重新生成页面或重写游戏。”
4. 发布根目录应直接包含 `index.html`、ES 模块、CSS 和 `assets/`，不要只上传单个 HTML，也不要把外层项目文件夹当作站点根目录。
5. 浏览器存档保存在当前来源的 localStorage；换域名、浏览器或清理站点数据会使用不同的本地存档。可在游戏冷藏配件仓库导出/恢复备份。

游戏使用浏览器音频，需要访问者首次按键或点击才能启用声音。不要将音频预览文件、开发报告或本地源曲加入站点输出。

本交接仅准备源码和静态资源，不声称已经在 Qoder 完成发布、配置公开访问或提交赛事。若赛事要求公开链接或作品帖，发布站点后仍需在对应赛事页面完成指定步骤。

## 官方说明

- [Qoder Sites 站点构建与托管](https://docs.qoder.com/zh/cli/sites)：支持从现有项目准备发布，可在会话中要求发布 `dist`。
- [Qoder CN 站点](https://docs.qoder.cn/qoder/sites)：个人 Free 版支持静态网页部署；浏览器本地存储数据不会随站点发布自动同步给其他用户。

项目本身不需要后端能力，因此适合静态部署方式。账号可用额度、访问设置和发布流程以实际 Qoder 账号与官方界面为准。
