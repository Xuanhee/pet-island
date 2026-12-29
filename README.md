# 爪爪岛

**公开版 v0.12.0 · 亲子编程学习示例**

本项目分享源码的目的仅为学习、研究与技术交流。当前版本只提供源代码，不提供成品游戏、在线试玩或运营服务。使用者需自行搭建开发环境、安装依赖并从源码编译运行。根目录的 `index.html` 是 Vite 开发入口，双击无法直接运行游戏。

《爪爪岛》用 JavaScript 和 Three.js 构建了一个 3D 海岛。家长和孩子可以一起看看钓鱼时的算术题是怎样生成的，再试着调整题目难度，用测试验证修改。

## 项目声明

- **原创内容与商业授权**　本项目的原创代码和美术素材（包括角色造型与图标）采用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) 非商业许可，相关权利归各自权利人所有。未经授权，禁止商业使用。如需商业合作，请事先联系相关权利人取得单独授权。
- **社区参与**　欢迎 Fork 项目，在许可范围内进行非商业二次开发，也欢迎通过 Issue 反馈问题、通过 Pull Request 提交改进。
- **版本标识**　发布修改版时，请清楚标明“非官方版本”及维护者。不得冒充《爪爪岛》官方发布，也不得利用项目名称、角色或图标暗示已获得官方认可或背书。
- **使用责任**　本项目按现状提供。在适用法律允许的范围内，使用者自行承担因 Fork、修改、编译、部署、传播或其他二次使用而产生的风险及相应责任。

## 纸艺工坊、伙伴对战与海岛探索

- **纸艺工坊**　收集卡纸和贴纸，边折纸边答题，依次解锁纸兔兔、纸狐狸、纸熊猫、纸鲸鱼和纸恐龙。折好的伙伴可以跟着你散步或参加对战。每天最多捡到 6 份材料，缺少的材料可以在工坊补买。
- **伙伴对战与装扮**　在野外遇见小动物时，靠近后点「PK」，选择宠物或纸伙伴答题对战。每天前 5 场胜利可以获得奖励，输了不会扣除物品。商店新增 18 件装扮，保留原有伙伴的造型、昵称和进度。
- **深海秘境**　达到 30 级并在美人鱼处解开至少一个海底谜题后，从地图前往海沟。听故事、回答问题，收集 13 种海洋生物的图鉴。每天最多成功捕捉 5 次。
- **观光与主题**　在喷泉附近找小丑免费放飞气球，或在热气球站花 12 枚金币绕岛飞行 45 秒。可以在设置中切换圣诞主题，默认使用普通主题。
- **奖励与进度**　折纸、对战和深海答题与原有小游戏共用每天 50 枚金币的额度。登录和日常答题的额度各为 50 枚。读取 v0.11.0 进度时会自动补齐新记录，建议升级前先导出备份。

## 精灵王国与潜水捕鱼

- **精灵王国**　达到 20 级，用 10 张蘑菇邀请券向绿树叶换取邀请函，再从树屋图书馆的旋转楼梯进入。寻找三颗星星，探访星辉城堡，挑战 7 位精灵的 70 关小游戏。每天答对女王的 3 道题能得到 1 个精灵秘宝，集齐 50 个可兑换彩虹独角兽。
- **潜水捕鱼**　白天到沙滩找潜水员戴夫领取装备和首瓶氧气。每次潜水最多 5 分钟，可带回 5 只海洋生物。10 种收获可以出售或做成料理。听词选图共 150 个英语单词，每答对 3 题补充 1 瓶氧气。朗读依赖设备本地语音，建议安装英语语音包。未启用朗读时可以看单词选图。
- **进度兼容**　读取 v0.10.0 进度时会自动补充王国与潜水记录。升级前建议先备份。

## 家庭任务与游玩时间

- 每天展示 3 项家庭任务。家长可以在「设置 → 家长后台 → 星光时间银行设置」调整任务、成就和奖励。完成后由家长输入密码确认，星光与游戏金币分别记录。
- 家长可以设置每日时长和可选的截止时间。升级后沿用原有密码与时长设置，默认不开启星光加时，也不额外设置截止时间。
- 只有家长开启「允许用星光加时」后，每天才能兑换一次。5、10 或 15 颗星光分别换取相同分钟数。家长暂停游玩或截止前不足以完整加时时，不能兑换。
- 家长输入密码后，还可单独为今天增加 5、10 或 15 分钟，允许多次操作。需要时可勾选一并顺延今天的截止时间，最晚到当天结束。临时加时不消耗星光，不占兑换次数，也不改变以后的每日设置。家长可随时清除，跨日自动失效。
- 星光时间银行、家庭任务和成就提供朗读按钮，使用设备上的本地中文语音。
- 可读取 v0.9.0 进度，建议升级前先导出备份。进度文件上限为 2 MiB，包含任务、成就和星光记录。导入会替换当前进度，已设密码时需家长确认。家长密码和当日计时不会随进度文件转移。
- 计时和设置仅在当前浏览器的同一来源生效。更换设备、浏览器或端口会使用不同的本地数据。请家长按需要在各处分别设置。

## 源码导读

可以先从 [算术出题逻辑](./src/math.js) 和 [对应测试](./test/math.test.js) 入手，再看 [游戏状态与奖励](./src/game.js) 如何处理答题结果。

| 学习主题 | 相关文件 |
| --- | --- |
| 场景渲染与交互 | [world.js](./src/world.js)、[main.js](./src/main.js) |
| 昵称与标题 | [profile.js](./src/profile.js)、[title.js](./src/title.js) |
| 角色外观与模型 | [avatar.js](./src/avatar.js)、[avatarEditor.js](./src/avatarEditor.js)、[characters.js](./src/characters.js) |
| 家长设置与每日计时 | [parents.js](./src/parents.js)、[playLimit.js](./src/playLimit.js) |
| 家庭任务、星光记录和进度备份 | [starBank.js](./src/starBank.js)、[starBankDefaults.js](./src/starBankDefaults.js)、[progress.js](./src/progress.js) |
| 折纸、伙伴对战和深海答题 | [paper.js](./src/paper.js)、[brawl.js](./src/brawl.js)、[deepSea.js](./src/deepSea.js) |
| 每日奖励与跨玩法测试 | [gameRewards.js](./src/gameRewards.js)、[publicExpansion.test.js](./test/publicExpansion.test.js) |
| 图标与应用清单 | [public 目录](./public/) |

## 本地开发与测试

使用 Node.js 22.12+ 和 npm。在含有 `package.json` 的目录安装依赖并运行测试。

```sh
npm ci
npm test
```

调试场景或界面时，可用 `npm run dev` 启动本地开发服务器。进度、家长设置和计时数据保存在浏览器本地。请使用测试数据，分享代码或反馈问题时请勿附带个人存档、密码或密钥。

## 贡献者

- [@ball-17](https://github.com/ball-17)：修复 iPad 横屏后游戏画面可能变形的问题（[PR #1](https://github.com/spw945-netizen/Tangmao-lab/pull/1)，已合入原版）。
- [@snowdream1985](https://github.com/snowdream1985)：贡献小学一至六年级分学期题库（[PR #2](https://github.com/spw945-netizen/Tangmao-lab/pull/2)，收录至独立 Mod，未合入原版）。
- [@Ray512512](https://github.com/Ray512512) 在 [PR #3](https://github.com/spw945-netizen/Tangmao-lab/pull/3) 中贡献指针时钟、点击报时和小帆船玩法。主线采用了时钟和报时，小帆船作为独立 Mod 提供。
- [@dreamerls](https://github.com/dreamerls) 在 [PR #4](https://github.com/spw945-netizen/Tangmao-lab/pull/4) 中贡献星光时间银行、家庭任务、游玩倒计时和截止时间等功能。本版调整了家长确认、加时条件和存档处理。
- [@dreamerls](https://github.com/dreamerls) 在 [PR #5](https://github.com/spw945-netizen/Tangmao-lab/pull/5) 中贡献家长临时加时、银行和任务朗读、时钟布局改进。主线保留家长密码确认，补充了跨日和清除临时加时的处理。
- [@jiangxiaobin1011](https://github.com/jiangxiaobin1011) 在 [PR #6](https://github.com/spw945-netizen/Tangmao-lab/pull/6) 中贡献纸艺工坊、伙伴对战、宠物装扮、深海秘境、气球和圣诞主题。主线让原有宠物使用新装备，并沿用原有奖励上限。

## 社区 Mod

两个 Mod 都基于 v0.9.0，分别提供完整源码，需自行编译。它们与主线各自保存进度、家长密码和每日计时，首次使用时请分别设置游玩限制。

- [年级题库 Mod](https://github.com/spw945-netizen/Tangmao-lab/blob/mod/grade-question-bank/MOD.md) 提供小学一至六年级上下学期共 12 档题库，保留原版奖励和次数限制。
- [小帆船自由航行 Mod](https://github.com/spw945-netizen/Tangmao-lab/blob/mod/sailing/MOD.md) 可以从码头出海，点击海面转向，带宠物一起航行，随时返航。

## 许可与再分发

上述说明用于介绍项目，具体授权范围以 [许可原文](https://polyformproject.org/licenses/noncommercial/1.0.0) 为准。再分发源码或修改版时，请附上许可原文或链接，并保留 [LICENSE](./LICENSE) 中的 `Required Notice` 和适用的第三方许可声明。

第三方组件遵循各自的许可。Three.js 采用 MIT 许可，详见 [THIRD_PARTY_NOTICES](./THIRD_PARTY_NOTICES)。
