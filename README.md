# 爪爪岛

**公开版 v1.0.0 · 亲子编程学习示例**

本项目分享源码的目的仅为学习、研究与技术交流。当前版本只提供源代码，不提供成品游戏、在线试玩或运营服务。使用者需自行搭建开发环境、安装依赖并从源码编译运行。根目录的 `index.html` 是 Vite 开发入口，双击无法直接运行游戏。

《爪爪岛》用 JavaScript 和 Three.js 构建了一个 3D 海岛。家长和孩子可以一起看看钓鱼时的算术题是怎样生成的，再试着调整题目难度，用测试验证修改。

## 项目声明

- **原创内容与商业授权**　本项目的原创代码和美术素材（包括角色造型与图标）采用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) 非商业许可，相关权利归各自权利人所有。未经授权，禁止商业使用。如需商业合作，请事先联系相关权利人取得单独授权。
- **社区参与**　欢迎 Fork 项目，在许可范围内进行非商业二次开发，也欢迎通过 Issue 反馈问题、通过 Pull Request 提交改进。
- **版本标识**　发布修改版时，请清楚标明“非官方版本”及维护者。不得冒充《爪爪岛》官方发布，也不得利用项目名称、角色或图标暗示已获得官方认可或背书。
- **使用责任**　本项目按现状提供。在适用法律允许的范围内，使用者自行承担因 Fork、修改、编译、部署、传播或其他二次使用而产生的风险及相应责任。

## 源码导读

可以先从 [算术出题逻辑](./src/math.js) 和 [对应测试](./test/math.test.js) 入手，再看 [游戏状态与奖励](./src/game.js) 如何处理答题结果。

| 学习主题 | 相关文件 |
| --- | --- |
| 场景渲染与交互 | [world.js](./src/world.js)、[main.js](./src/main.js) |
| 昵称与标题 | [profile.js](./src/profile.js)、[title.js](./src/title.js) |
| 角色外观与模型 | [avatar.js](./src/avatar.js)、[avatarEditor.js](./src/avatarEditor.js)、[characters.js](./src/characters.js) |
| 家长设置与每日计时 | [parents.js](./src/parents.js)、[playLimit.js](./src/playLimit.js) |
| 顶部时钟与剩余游玩时间 | [clock.js](./src/clock.js)、[playClock.js](./src/playClock.js)、[playClockRules.js](./src/playClockRules.js) |
| 语音朗读与童声录音 | [sound.js](./src/sound.js)、[clips.js](./src/clips.js)、[语音资源说明](./src/audio/README.md) |
| 图标与应用清单 | [public 目录](./public/) |

## 本地开发与测试

使用 Node.js 22.12+ 和 npm。在含有 `package.json` 的目录安装依赖并运行测试。

```sh
npm ci
npm test
```

调试场景或界面时，可用 `npm run dev` 启动本地开发服务器。进度、家长设置和计时数据保存在浏览器本地。请使用测试数据，分享代码或反馈问题时请勿附带个人存档、密码或密钥。

## 语音录音

岛上的旁白是随包发布的童声录音（`src/audio/zh-CN/`，340 条，约 5 MB），运行时不联网、不调用任何语音接口。录音由 `tools/bake_voice.py` 离线生成，音色参数和重新烘焙的方法见 [语音资源说明](./src/audio/README.md)。

句子在运行时也会拼：算术题的题干由数字词组合而成，`src/clips.js` 会把这类句子切成最少的几段已有录音再依次播放，所以孩子听到的始终是一个声音。

## 顶部时钟与游玩倒计时

左上角头像下方有一个卡通表盘，指针随设备真实时间转动，表盘右侧显示今天还剩多少游玩时间。

- 点击表盘用中文或英文朗读当前时间（跟随界面语言，不读秒）。
- 剩余 5 分钟、3 分钟、1 分钟时各提醒一次；最后 10 秒气泡逐秒倒数，进入休息时提示音与气泡同时出现。
- 家长开启「允许用星光加时」时，表盘右侧出现 ＋ 按钮，点击打开兑换窗口。
- 时钟只读取 `playLimit.snapshot()` 的结果，与岛上的昼夜光照互不影响；界面语言切换后文案即时更新。

相关实现见 [clock.js](./src/clock.js)（表盘 SVG、指针角度、时间朗读文本）、[playClock.js](./src/playClock.js)（DOM 与提醒节奏）、[playClockRules.js](./src/playClockRules.js)（纯规则，可被 `node --test` 覆盖）。

## 贡献者

- [@Ray512512](https://github.com/Ray512512)：在 [PR #3](https://github.com/spw945-netizen/Tangmao-lab/pull/3) 中贡献指针时钟与点击报时。本版吸收了时钟与报时，并按本项目结构补齐中英双语文案与提醒音。

## 许可与再分发

上述说明用于介绍项目，具体授权范围以 [许可原文](https://polyformproject.org/licenses/noncommercial/1.0.0) 为准。再分发源码或修改版时，请附上许可原文或链接，并保留 [LICENSE](./LICENSE) 中的 `Required Notice` 和适用的第三方许可声明。

第三方组件遵循各自的许可。Three.js 采用 MIT 许可，详见 [THIRD_PARTY_NOTICES](./THIRD_PARTY_NOTICES)。
