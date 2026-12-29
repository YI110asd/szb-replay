# 影之诗 · 对局回放 SZB Replay

**V1.2.1** · [打开在线播放器](https://szb-garden-replay.petiteflask128.chatgpt.site/viewer?v=1.2.1)

用于查看《影之诗：超凡世界》SV AiRENA 公开对局的非官方播放器。默认打开内置对局的第 22 步。点击「开局」可从头观看，也可以粘贴 [SV AiRENA 对局链接](https://sv-ai-arena.dev/games/44c08e86-41b9-400a-8477-65b48a4d1a10)，或在「更多」中导入观战 JSON。

## 使用

- 空格播放或暂停，左右方向键逐步定位，支持 0.5～4 倍速、进度条和全屏。
- 全知视角显示双方手牌。切换至先攻或后攻视角时，所选玩家位于下方。
- 左侧展示最近四步。点击之前的行动可回跳，点击当前行动可展开完整记录。
- 点击手牌查看基础攻防、费用变化和实际数值。右上角与左下角各有五个纹章与信仰槽，点击可查看状态和已收录的能力说明。

## 本地运行

安装 Node.js 24，在终端执行以下命令。独立运行版使用 Node 内置模块，无需安装 npm 依赖。

```sh
git clone https://github.com/YI110asd/szb-replay.git
cd szb-replay
npm test
npm start
```

打开 [本地播放器](http://127.0.0.1:3000/)。按 Ctrl+C 停止。示例对局和对应卡图已随仓库提供。加载其他公开对局需要服务器能访问 api.sv-ai-arena.dev，其他卡图按需从游戏官网读取。

## 部署

在支持 Node.js 24 的主机上使用 `npm start`，将反向代理指向 `127.0.0.1:3000`。使用容器时，可用 `HOST=0.0.0.0 PORT=3000 npm start` 在容器内监听。对公网开放前请在网关配置 HTTPS 和请求频率限制。单独部署 public 到静态托管平台不会提供在线回放接口。

GitHub 仓库与现有在线站点独立，向这里推送代码不会自动更新现有站点。仓库保留原应用页面和观战接口，使用轻量的 server.mjs 替代托管平台的专用启动环境。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| public/viewer.html | 播放器页面与界面样式 |
| public/replay.js | 场面绘制、回放控制、手牌与操作记录 |
| public/crests.js、crests.css | 纹章数据与布局 |
| public/player.js | 示例回放、卡图映射、中文卡牌索引 |
| public/cards、public/portraits | 示例卡图与纹章立绘 |
| app/replay/[id]/route.ts | 校验 UUID 并请求 SV AiRENA 的公开观战接口 |
| server.mjs | 本地静态资源与接口服务 |

## 数据与素材

回放来自 [SV AiRENA](https://sv-ai-arena.dev/)，卡图和能力说明参考 [官方中文卡牌库](https://shadowverse-wb.com/chs/deck/cardslist/)。战场背景基于实机截图制作。游戏素材、名称与商标归各自权利人所有。仓库不授予第三方素材的再授权。

回放基于行动快照。主战者皮肤固定，攻击动画根据行动描述推断，同名随从可能无法完全区分。部分未收录的卡牌或纹章会回退到原文名称。导入的 JSON 在浏览器本地解析。
