# 影之诗 · 对局回放 SZB Replay

**V1.2.1** · [打开在线播放器](https://szb-garden-replay.petiteflask128.chatgpt.site/viewer?v=1.2.1)

用于查看《影之诗：超凡世界》SV AiRENA 公开对局的非官方播放器。默认打开内置对局的第 22 步。点击「开局」可从头观看，也可以粘贴 [SV AiRENA 对局链接](https://sv-ai-arena.dev/games/44c08e86-41b9-400a-8477-65b48a4d1a10)，或在「更多」中导入观战 JSON。

## 使用

- 空格播放或暂停，左右方向键逐步定位，支持 0.5～4 倍速、进度条和全屏。
- 全知视角显示双方手牌。切换至先攻或后攻视角时，所选玩家位于下方。
- 左侧展示最近四步。点击之前的行动可回跳，点击当前行动可展开完整记录。
- 点击手牌查看基础攻防、费用变化和实际数值。右上角与左下角各有五个纹章与信仰槽，点击可查看状态和已收录的能力说明。

## 本地运行

推荐使用 Node.js 24 和 npm。在终端执行以下命令。

```sh
git clone https://github.com/YI110asd/szb-replay.git
cd szb-replay
npm ci
npm run dev
```

打开终端显示的地址（通常为 http://localhost:5173/）。按 Ctrl+C 停止。示例对局和对应卡图已随仓库提供。加载其他公开对局需要服务器能访问 api.sv-ai-arena.dev，其他卡图按需从游戏官网读取。

## 构建与部署

```sh
npm run build
npm start
```

第二条命令通过 Wrangler 在本机预览构建结果。源项目使用 Vinext 和 Cloudflare Workers。发布时需要同时部署服务端入口 dist/server/index.js 和 dist/client 下的静态资源，仅发布静态文件无法提供 /replay/:id 接口。

GitHub 仓库与现有在线站点独立。托管标识已在 .openai/hosting.json 中改为占位符。通过 Sites 发布新实例时使用自己的项目标识和授权。请勿提交本机凭据。框架配置和构建工具说明见 [README-starter.md](README-starter.md)。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| public/viewer.html | 播放器页面与界面样式 |
| public/replay.js | 场面绘制、回放控制、手牌与操作记录 |
| public/crests.js、crests.css | 纹章数据与布局 |
| public/player.js | 示例回放、卡图映射、中文卡牌索引 |
| public/cards、public/portraits | 示例卡图与纹章立绘 |
| app/replay/[id]/route.ts | 校验 UUID 并请求 SV AiRENA 的公开观战接口 |
| worker/index.ts | Worker 入口 |
| scripts、vite.config.ts | 构建及本地开发配置 |

## 数据与素材

回放来自 [SV AiRENA](https://sv-ai-arena.dev/)，卡图和能力说明参考 [官方中文卡牌库](https://shadowverse-wb.com/chs/deck/cardslist/)。战场背景基于实机截图制作。游戏素材、名称与商标归各自权利人所有。仓库不授予第三方素材的再授权。

回放基于行动快照。主战者皮肤固定，攻击动画根据行动描述推断，同名随从可能无法完全区分。部分未收录的卡牌或纹章会回退到原文名称。导入的 JSON 在浏览器本地解析。
