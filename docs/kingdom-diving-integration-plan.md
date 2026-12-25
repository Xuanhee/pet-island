# 精灵王国与潜水捕鱼 · 接入方案

> 目标：把上游 `sync/upstream-lf` 里的「精灵王国」与「潜水捕鱼」两块内容，按模块吸收进当前 `main`，不破坏现有页面、交互、业务逻辑与中英双语。
>
> 结论先行：两块内容**都可以接入**，但必须走「按模块吸收 + 独立状态命名空间」的路子，不能整体 merge。
>
> 规模上：潜水约 2250 行、精灵王国约 6250 行、星光时间银行约 7710 行。建议**先潜水、后王国**；星光银行与精灵王国可以并行，但星光银行要先补 `playLimit` 的兑换接口（见第五节）。

---

## 一、现状盘点

### 1.1 本地已经具备的部分

上一轮合并（`4f83045`）后，本地已经吸收了不少上游文件，且**部分文件与上游逐字节一致**：

| 文件 | 状态 |
| --- | --- |
| `src/reefView.js` | 完全一致 |
| `src/reefPuzzles.js` | 完全一致 |
| `src/starlight.js` | 完全一致 |
| `src/leafelf.js` | 完全一致 |
| `src/sail.js` | 完全一致 |
| `src/fish.js` | 完全一致 |
| `src/fishingRod.js` | 完全一致 |
| `src/seaside.js` | 有差异（本地 398 行 / 上游 349 行，本地多了赶海相关） |
| `src/farWorld.js` | 仅差 7 行（缺 `kingdomWorld` 分支与 `quest` 参数） |

这意味着：**海底世界（reef）框架、精灵（leafelf）、星光（starlight）贴图基础都已就位**，缺的是「玩法层」。

### 1.2 缺口清单

**精灵王国（24 个 JS + 7 个 CSS，约 5307 行 JS / 917 行 CSS）**

```
kingdomWorld 817   starPalace 538    fairyLogic 460   fairyNature 424
fairyWords 418     court 379         meadowPaint 216  wildGarden 198
leafelf 196(已有)  cloudSea 186      bloomPuzzle 186  queenQuiz 185
courtView 156      fairyLessons 152  butterflies 130  kingdomRainbow 109
meadowMotion 103   meadowBunny 100   kingdomView 88   realm 75
gardenRoutes 73    realmActors 67    meadowWildlife 51
CSS: kingdom 51 / court 67 / fairyLessons 165 / fairyLogic 152
     fairyNature 175 / fairyWords 208 / queenQuiz 99
```

**潜水捕鱼（10 个 JS + 1 个 CSS，约 2129 行 JS / 118 行 CSS）**

```
diveReef 620   diveAnimals 411  diveScene 268  divePlay 198
diveIcons 171  diveVisit 163    diveGuide 125  diving 81
diveWords 67   diveLines 25
CSS: dive 118
```

**上游测试用例（可直接搬）**

| 模块 | 用例数 |
| --- | --- |
| `diving` | 6 |
| `diveWords` | 3 |
| `kingdom` | 8 |
| `kingdomSky` | 3 |
| `fairyLogic` | 5 |
| `fairyMenu` | 2 |
| `fairyProgress` | 8 |
| `fairyNature` | 10 |
| `fairyWords` | 5 |
| `queenQuiz` | 4 |
| `realm` | 6 |
| `reefPuzzles` | 5 |

合计 65 项，本地当前基线是 **466 项全通过**。

---

## 二、依赖分析（决定接入顺序的关键）

### 2.1 零依赖纯逻辑模块（可直接搬，风险最低）

- `src/diving.js` — 氧气、渔网、鱼类表、烹饪配方，**零 import**
- `src/diveWords.js` — 150 个英语单词题库，**零 import**
- `src/reefPuzzles.js` — 本地已有且一致
- `src/fairyLogic.js` — 精灵小游戏判定，纯函数
- `src/fairyNature.js` / `src/fairyWords.js` — 题库

这些模块没有 DOM、没有 `three`、没有存档依赖，搬进来即可跑测试。

### 2.2 场景层（依赖 `three` + `shapes.js`）

- 潜水：`diveScene` → `diveReef` / `diveAnimals` / `characters`，`diveGuide` → `shapes`
- 王国：`kingdomWorld` / `starPalace` / `meadowPaint` / `butterflies` / `cloudSea` / `wildGarden`

本地 `shapes.js` 与上游导出**完全对齐**，因此这一层不需要改依赖。

**但 `characters.js` 不一致**：本地 1002 行 / 上游 1136 行，差 146 行。上游新增了彩虹独角兽模型（`createUnicorn` / `unicornHead` / 马鬃 `hairLock` / 彩虹配色）以及 `id==='unicorn'` 的分支。本地 `createPet` 里没有这个分支，`createUnicorn` 也不存在。

潜水**用不到**独角兽，所以潜水阶段不受影响；但精灵王国的「集齐 50 个精灵秘宝兑换彩虹独角兽」依赖它。处理方式见 4.3。

### 2.3 视图层（依赖 `views.js` + `sound.js` + `confirm.js`）

- 潜水：`diveVisit` → `views` / `confirm` / `sound` / `game`
- 王国：`courtView` / `kingdomView` / `fairyLessons` / `queenQuiz` → `views` / `icons` / `game`

本地 `views.js` 的导出是上游的**超集**（`makePanel` 等都在），这一层同样不需要改签名。唯一要注意的是 `makeFarWorld` 的第五个参数 `quest`（见 3.3）。

### 2.4 存档层（唯一的真实耦合点）

上游 `game.js` 的 `newGame()` 相比本地新增三个字段：

```js
kingdom: newKingdom(),        // {stars, blooms, lessons[7], keptPearls, relics, day, answered, summoned}
diving: freshDive(),          // {gear, tanks, word, hits}
starBank: createStarBank()    // 星光银行（另议）
```

`newKingdom()` 与 `freshDive()` 都是**自包含的小工厂**，`validate()` 里对应的校验也是**独立段落**，可以整块插入而不碰本地逻辑。这一层改动量约 60 行。

### 2.5 图标层

把上游新模块（王国 4 个视图 + 潜水 10 个模块 + 星光银行 4 个视图）里所有 `i('xxx')` / `ib('xxx')` 调用收集起来，共 **30 个图标名**。用运行时判定（`icon(k)` 返回 `i-paw` 即为回退到默认爪印，说明缺失）核实，本地**缺 17 个**：

```
bank clock closeCourt dHome dSpeak diveGuide exit goggles
lessonBack lessonListen medal owl oxygen queen relic say unicorn
```

已存在的 13 个：`back` `basket` `book` `check` `coin` `fish` `flower` `heart` `lock` `map` `next` `speak` `star`。

> 注意：`fish` 与 `basket` 是通过 `PICTURE` 别名表命中的（`fishAction→fish`、`harvest→basket`），直接 grep `artwork.` 会误判为缺失。**统计图标缺口必须走 `icon()` 运行时判定，不能靠文本匹配。**

这 17 个图标全部是 `shapes.js` 原语（`p` / `r` / `e` / `dot` / `line` / `rot`）的组合，从上游 `icons.js` 对应条目搬运即可，无需新增画法。

---

## 三、潜水捕鱼接入方案

### 3.1 分四步走

**Step 1 — 纯逻辑（0 风险，先落地）**

```
新增 src/diving.js、src/diveWords.js、src/diveLines.js
新增 test/diving.test.js、test/diveWords.test.js
```

此步不改任何现有文件，测试直接跑通 9 项用例。

**Step 2 — 存档字段**

在 `src/game.js` 三处插入：

1. `newGame()` 里加 `diving:freshDive()`，并 `import {freshDive,validDive} from './diving.js'`
2. `validate()` 里加「旧存档补字段 + 新存档校验」两段：
   ```js
   if(!Object.hasOwn(state,'diving'))state.diving=freshDive()
   if(!validDive(state.diving))throw Error('潜水记录不完整')
   ```
3. 不需要动 `dailyCaps()`——潜水卖鱼**不进三个每日金币计数器**（`diving.js` 顶部注释已明确），这是设计上刻意隔离的，保持原样即可。

**Step 3 — 场景与视图**

```
新增 src/diveReef.js、diveAnimals.js、diveScene.js、diveGuide.js
新增 src/divePlay.js、diveVisit.js、diveIcons.js、dive.css
```

接线点三处：

- `src/world.js`：`import {makeDiver,diveKit} from './diveGuide.js'`，在 `startFar` 同级加 `setDive` / `setOutfitting` 两个方法，`draw()` 里加 `if(dive){dive.draw(...);return}`
- `src/main.js`：新增 `case 'dave'`（找戴夫领装备）与 `case 'diving'` 页面渲染，`show('diving')` 走 `diveVisit`
- `src/main.js`：`import './dive.css'`

**Step 4 — 多语言**

潜水侧去重中文串 **252 条**，全部补进 `src/en/scenes.js`（场景/对话）与 `src/en/panels.js`（按钮/标签）。

### 3.2 关键取舍

- **不动 `seaside.js`**。本地 `seaside.js` 比上游多 49 行赶海逻辑，上游的潜水入口（`outfittingSite` 坐标）改用 `diving.js` 导出常量，不依赖 `seaside.js`，因此**保持本地版本**。
- **潜水入口挂在沙滩**（`case 'dave'`），不新增页面层级，`page` 仍是 `'diving'` 一页，返回走 `show()`，与现有 `'reef'` / `'ocean'` 的层级一致。
- **卖鱼收益不进每日上限**，避免破坏现有家长控制的经济平衡。

### 3.3 风险点

`makeFarWorld` 的 `onStar` 回调签名从 `(count)` 变成 `(count,i)`。潜水**不涉及**这个回调，但王国**需要**。建议在潜水阶段先不改 `farWorld.js`，留到王国阶段一并处理。

---

## 四、精灵王国接入方案

### 4.1 分五步走

**Step 1 — 纯逻辑与题库**

```
新增 src/fairyLogic.js、fairyNature.js、fairyWords.js、realm.js、gardenRoutes.js
新增 test/fairyLogic.test.js、fairyNature.test.js、fairyWords.test.js、realm.test.js
```

23 项用例，零依赖，先跑通。

**Step 2 — 存档字段**

`newKingdom()` + `validate()` 里的 kingdom 段（含 `restoreLessons()` 旧存档迁移），约 40 行。同时补：

```js
export const unicornCost = 50
export const lessonCount = 10
export const allLessons = (1<<lessonCount)-1
export const bloomChapters = [[0,1,2],[3,4,5],[6,7,8,9]]
```

以及 11 个导出函数：`canVisitKingdom` / `startStarHunt` / `lightStar` / `lessonMask` / `finishLesson` / `hasPearl` / `pearlCount` / `queenProgress` / `solveQueenQuestion` / `redeemUnicorn` / `summonGem`。

**Step 3 — 场景层**

```
新增 src/kingdomWorld.js、starPalace.js、kingdomRainbow.js、realmActors.js
新增 src/meadowPaint.js、meadowMotion.js、meadowBunny.js、meadowWildlife.js
新增 src/butterflies.js、cloudSea.js、wildGarden.js、bloomPuzzle.js
```

关键改动：`src/farWorld.js` 加 3 行

```js
import {makeKingdomWorld} from './kingdomWorld.js'
export {terrain} from './kingdomWorld.js'
// 在 makeFarWorld 开头：
if(kind==='kingdom')return makeKingdomWorld(onStar,petId,outfit,quest)
```

并给 `makeFarWorld` 加第五参数 `quest={}`，回调改 `onStar?.(count,i)`。同时 `src/world.js` 的 `startFar` 加 `quest` 透传，`palace` 分支接 `makeStarPalace`。

**Step 4 — 视图层**

```
新增 src/kingdomView.js、courtView.js、court.js、queenQuiz.js
新增 src/fairyLessons.js、kingdom.css、court.css、fairyLessons.css
新增 fairyLogic.css、fairyNature.css、fairyWords.css、queenQuiz.css
```

**Step 5 — 多语言**

王国侧去重中文串 **758 条**，是潜水的 3 倍。建议拆成两个文件：

- `src/en/kingdom.js`（场景与对话，约 500 条）
- 补充 `src/en/panels.js`（按钮与标签，约 258 条）

并在 `src/i18n.js` 的表合并处加一行 `import kingdom from './en/kingdom.js'`。

### 4.2 关键取舍

- **入口条件保持上游语义**：20 级 + 蘑菇邀请函，与本地 `src/main.js:980` 现有判定一致，无需改。
- **`starPalace` 依赖 `s.kingdom.blooms`**，必须在 Step 2 之后才能接，不能在 Step 3 提前。
- **彩虹独角兽**需要 `characters.js` 有 `unicorn` 模型，本地**缺失**（见 4.3）。

### 4.3 `characters.js` 的独角兽模型怎么补

本地 `characters.js` 与上游有 146 行差异，其中大部分是**本地对上游的重构**（`weld(head,hat)` 替代 `return hat`、`root.userData.suitJoints` 的 `hat:face.hat` 等），这些**不能回退**，否则会破坏本地现有的换装逻辑。

需要吸收的只有独角兽相关的**新增部分**：

1. `createUnicorn(outfit,colors)` 函数（约 60 行）
2. `unicornHead(head,fur,ears)` 函数（约 55 行）
3. `hairLock()` 与 `rainbow` 配色常量（约 20 行）
4. `createPet` 里的分支：`if(id==='unicorn')return createUnicorn(outfit,colors)`
5. `dressPet(...)` 调用处的 `'unicorn'` 参数
6. `star(body,0,.614,-.448,.105,.85)` 这个独角兽专属的星光装饰分支

**做法**：用 `git show sync/upstream-lf:src/characters.js` 取上游版本，只摘取上述 6 段，手工插入本地对应位置；**不要**整体替换文件。插入后必须验证现有 6 种宠物（狗 `dog`、猫 `cat`、兔 `bunny`、狐 `fox`、鹦鹉 `parrot`、企鹅 `penguin`）外观无变化。

同时 `game.js` 要补三处：

- `animals` 表新增 `unicorn:{species:'彩虹独角兽',name:'彩虹',fav:'apple',voice:'flutter',heartY:2.37}`
- `skills` 表新增 `unicorn:{icon:'diamond',title:'宝石召唤',help:'每天 1 次，50% 机会召唤一颗宝石'}`
- 技能冷却表 `*Can` 新增 `unicornCan:12`

否则 `validate()` 里 `has(animals,state.active)` 与 `adopt()` 都会拒绝。

**家园席位注意**：本地 `homeLimit=6`（上游是 5），本地现有 6 种宠物刚好占满。加独角兽后变成 7 种，`adopt()` 的 `residents.length<homeLimit` 会走 else 分支，把当前伙伴的位置换掉——这是本地已有设计（"Calling a sixth friend swaps the current companion's place"），行为正确，不会丢进度。但**不要**把 `homeLimit` 调大，否则会破坏现有玩家已满的席位。

这是王国阶段**风险最高的一步**，建议单独一个提交，方便回滚。

---

## 五、星光时间银行与精灵王国能否并行？

### 结论：**能并行，但必须做单向依赖**

### 5.1 事实依据

我逐文件核对了交叉引用，结果是**完全解耦**：

| 模块 | 是否引用 kingdom / court / fairy / dive |
| --- | --- |
| `starBank.js` | 无 |
| `starBankView.js` | 无 |
| `starBankSettings.js` | 无 |
| `starBankScene.js` | 无 |
| `starBankInterior.js` | 无 |

反向：

| 模块 | 是否引用 starBank / playLimit |
| --- | --- |
| `kingdomView.js` | 无 |
| `courtView.js` | 无 |
| `fairyLessons.js` | 无 |
| `queenQuiz.js` | 无 |

两组代码在**源码层面零交叉**，这是可以并行的根本前提。

### 5.2 真正的共享点只有两处

**共享点 1：`game.js` 的 `newGame()` / `validate()`**

两边都要加字段。这是**同一文件的同一函数**，如果两人各改一份必然冲突。

**解法**：先在 `main` 上一次性落一个「存档字段预留」提交，把 `kingdom` / `diving` / `starBank` 三个字段的**创建与校验骨架**同时加进去（校验先写宽松版，字段缺失时补默认值），之后两条线各改各的模块文件，`game.js` 不再互相触碰。

**共享点 2：`playLimit.js` 的兑换接口**

星光银行需要 `playLimit` 提供 `redeemStatus` / `addBonus` / `redeemBonus` / `hold` / `release` / `clearHolds` 六个方法，以及 `snapshot()` 里的 `bonusMs` / `allowStarBonus` / `redeemedToday` / `redeemReason` 字段。

本地 `playLimit.js` 目前**只有** `snapshot` / `verify` / `configure`，缺这六个方法和四个字段。上游 `playLimit.js` 已经实现完整（`/tmp/up_pl.js:366` 的 `redeemBonus` 支持 `charge`/`refund` 事务回滚）。

**解法**：`playLimit.js` 的扩展是**星光银行的前置依赖，与精灵王国无关**。因此：

> 并行不是「星光银行 ∥ 精灵王国」，而是「**playLimit 扩展 → 星光银行**」串行，这条串行链与「**潜水 → 精灵王国**」这条链**并行**。

### 5.3 推荐排期

```
主线 A（星光）：  playLimit 扩展  →  starBank 纯逻辑  →  starBank 视图/场景  →  i18n(605 条)
主线 B（玩法）：  潜水 Step1-4    →  王国 Step1-5                          →  i18n(252+758 条)

共享前置（必须先做，一次性）：
  ① game.js 存档字段骨架（kingdom / diving / starBank 三字段同时落地）
  ② icons.js 补 17 个图标（两组共用，一次补完）
```

### 5.4 为什么这样排

1. **共享前置只有两处，且都很小**（约 80 行 + 17 个图标），先做完就能彻底解耦。
2. **两条主线的文件集不重叠**：A 线只碰 `starBank*` / `playLimit` / `starlight`，B 线只碰 `dive*` / `kingdom*` / `fairy*` / `farWorld` / `world` / `terrain`。
3. **`main.js` 是唯一会撞车的文件**。建议 A 线只改 `show()` 里的 `starBank` 分支和 `case 'starRedeem'`，B 线只改 `case 'dave'` / `case 'diving'` / `case 'upstairs'`，物理位置相距很远，冲突可手解。
4. **i18n 必须最后做**，且按线分开提交，避免 `src/en/panels.js` 同一个文件被两条线同时追加（这个文件是**最大冲突源**）。

### 5.5 不建议的做法

- ❌ 两人同时改 `src/en/panels.js` —— 必然冲突，且冲突在数组中间，手解极易漏行。
- ❌ 一人做星光银行、一人做精灵王国，但都不动 `playLimit` —— 星光银行会卡在兑换功能上。
- ❌ 先做精灵王国再做潜水 —— 王国 758 条翻译会拖很久，潜水 252 条能更快形成可玩闭环，先做潜水能更早验证整条链路。

---

## 六、验证方案

每步都要过的门禁：

| 检查项 | 命令 / 方法 | 通过标准 |
| --- | --- | --- |
| 单元测试 | `node --test` | 全通过，且总数 = 466 + 新增 |
| 构建 | `npx vite build` | 无报错，无新增 warning |
| 中文渲染 | 本地 `vite --port 5173` 打开 | 页面与改动前逐像素对比无回归 |
| 英文渲染 | 切 `locale='en'` | 无残留中文（`hasChinese()` 应为 false） |
| 存档兼容 | 用改动前的存档 JSON 导入 | `validate()` 不抛错，字段自动补齐 |
| 存档往返 | 导出 → 导入 | 数据一致 |
| 键盘/触屏 | 桌面 + 移动视口 | 新页面可操作、可返回 |

**存档兼容是硬门禁**：现有玩家的存档里没有 `kingdom` / `diving` / `starBank`，`validate()` 必须先补默认值再校验，不能直接 `throw`。

---

## 七、工作量估算

| 阶段 | 新增文件 | 改动文件 | 代码量 | 翻译条目 |
| --- | --- | --- | --- | --- |
| 共享前置 | 0 | 2（`game.js`、`icons.js`） | ~110 行 | 0 |
| 潜水 | 12 | 4（`world.js`、`main.js`、`game.js`、`i18n`） | ~2250 行 | 252 |
| 精灵王国 | 31 | 5（`farWorld.js`、`world.js`、`main.js`、`game.js`、`i18n`） | ~6250 行 | 758 |
| 星光银行 | 11 | 3（`playLimit.js`、`main.js`、`i18n`） | ~7710 行 | 605 |

星光银行的明细（比预期大得多，是三条线里最大的单体）：

```
starBankSettings.js 2245    starBankInterior.js 1465    starBank.js 1105
starBankView.js 722         starBankScene.js 381        starBankDefaults.js 37
CSS: starBankSettings 1180 / starBank 527 / starExchange 49
```

其中 `starBankSettings.js`（2245 行）是家长后台的任务/成就编辑器，`starBankInterior.js`（1465 行）是银行内部 3D 场景（含猫头鹰模型）。这两块占了星光银行近一半代码量。

翻译条目按每条约 1.5 行英文计，英文侧新增约 2400 行。

---

## 八、下一步建议

1. **先落「共享前置」**：`game.js` 三字段骨架 + `icons.js` 17 个图标，一个提交，之后两条线彻底解耦。
2. **潜水优先**：4 步走完，形成第一个可玩闭环，验证整条接线链路（存档 → 场景 → 视图 → 双语）。
3. **星光银行与精灵王国并行**：按 5.3 的两条主线推进，`playLimit.js` 扩展作为星光线的起点。
4. **i18n 按线分开提交**，`src/en/panels.js` 严格串行修改。

需要我直接开始执行第 1 步（共享前置）吗？