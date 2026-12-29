# 语音资源

弹窗、提示条和行为提示的朗读顺序是：

1. `src/audio/<语言>/<key>.mp3` 里录好的台词；
2. 设备自带、不需要联网的语音（`src/locale.js` 里的语言链）；
3. 两声提示音，保证没有语音的设备也有反馈。

录音优先，是因为它决定了孩子听到的是谁的声音。设备语音在各家平板上差别很大，
同一句话在 iPad 上温柔、在某些安卓平板上生硬，而且不少设备默认音色是成年男声。
随包录音让岛上的旁白始终是同一个人。

## 目录

```
src/audio/zh-CN/<key>.mp3   中文（默认）
src/audio/en/<key>.mp3      英文（预留）
```

`<语言>` 与 `src/locale.js` 中的语言 id 一致，新增语言时只要加目录和
`src/locale.js` 里的一条语音匹配规则，游戏逻辑不用改。缺少某条录音时，
该语言会先回退到中文录音，再回退到设备语音，所以可以分批录制。

## key 怎么来

`src/clips.js` 的 `clipKey(台词)` 把整句台词算成 8 位十六进制名，例如
`clipKey('要开始答题吗？')`。文件名就是这个名字，好处是改动别的台词不会
让已有录音串位，代价是改一个字的台词要重新录一条。

`npm test`（`test/narration.test.js`）会校验 key 稳定、缺少录音时不会发起
失败的网络请求。

## 运行时拼出来的句子

算术题的题干是运行时拼的（“十二加上七，等于几？”），不可能为每一种组合预先
录好整句。`src/clips.js` 的 `cutLine()` 用动态规划把这类句子切成最少的几段
已有录音，`playClips()` 再把这几段首尾相接播出来，所以孩子听到的仍是一句
连贯的话，而不是退回设备语音。

切分有一条硬规则：**切出来的每一段都必须有录音**。宁可整句退回设备语音，
也不要播到一半突然没声。

## 点读词卡

点一下蛤蜊听到“一只蛤蜊”，是游戏里最频繁的一句台词，但它走的是
`speakSeq()` 而不是 `say()`，所以早期的旁白审计没有把它算进去——结果是
最常听到的一句话，恰恰是唯一还在用设备语音读的。

`tools/bake_voice.py` 现在会通过 Node 读取 `src/lexicon.js` 的 `wordSay()`
把 75 个中文词条的**发音形式**一并烘焙。读词库而不是解析源码，是因为发音
形式不等于写法：`一条小鱼` 带量词，`clamshell` 要读成两个词，只有词库自己
知道怎么还原。

英文词条暂不烘焙。它需要一条英文童声（`en-US-AnaNeural`），而英文词表目前
是预留功能，加第二个音色应该是产品决定，不该由烘焙脚本顺手做掉。

带玩家名字的句子（“小爪，欢迎来我的树屋图书馆！”）也无法预录：名字是孩子
自己输入的。这类句子仍然回落设备语音，属于设计上的边界，不是漏录。

## 音色

录音由 `tools/bake_voice.py` 离线生成，使用微软 Edge TTS 的神经网络音色
`zh-CN-XiaoyiNeural`，参数是 `rate=-4%`、`pitch=-15Hz`。

这两个数字不是随手调的。`zh-CN-XiaoyiNeural` 的原始基频约为 340 Hz，比
5–7 岁儿童常见的 250–320 Hz 高一截；早期版本还额外加了 `+18Hz`，把中位
音高推到 352 Hz，听感就变得尖细、发紧——这正是“机械音”的来源。降到
`-15Hz` 后，415 条录音的中位基频是 286 Hz，95% 落在童声区间。

`tools/measure_pitch.py` 用来客观核对这件事，它按谐波求和（HPS）估计基频，
对倍频误判不敏感：

```sh
python tools/measure_pitch.py src/audio/zh-CN
```

改动音色参数后，重新烘焙并复测，确认中位基频仍落在 250–320 Hz，再提交。

## 重新烘焙

```sh
python -m pip install edge-tts
python tools/bake_voice.py --dry              # 看看缺哪些
python tools/bake_voice.py                    # 只补缺失的
python tools/bake_voice.py --force --jobs 5   # 全部重录
```

脚本会裁掉每条录音首尾的静音，415 条合计约 5.7 MB。裁剪走管道而不是临时文件：
一次烘焙要处理几百条，逐个建临时目录会在结束时触发批量删除保护，让整批任务
半途中断。

## 换成豆包音色

默认音色免费、离线，不需要任何账号。如果更想要豆包的童声，脚本留了一个通道：

```sh
set DOUBAO_APPID=你的appid
set DOUBAO_TOKEN=你的token
python tools/bake_voice.py --provider doubao --voice doubao-girl --force
```

可选音色是 `doubao-girl`（`zh_female_xiaoxue_uranus_bigtts`，儿童绘本）和
`doubao-boy`（`zh_male_tiancaitongsheng_uranus_bigtts`，天才童声）。

密钥只在本机环境变量里，不进仓库、不进前端包。豆包是云端合成，所以录音仍然
在构建前生成好随包发布，游戏运行时不会发出任何语音请求——孩子拿到的是一个
不需要联网、也不会因为接口欠费而突然失声的游戏。

换音色后请跑一次 `npm test` 和 `python tools/measure_pitch.py`，确认新录音
覆盖了全部台词、音高仍在童声区间。