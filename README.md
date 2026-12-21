# 一口气送到

竖屏双摇杆潜水射击游戏。第一章「青屿港邮路」从旧港邮局出发，穿过五段水下航道，赶在氧气耗尽前点亮三号航标塔。

[在线试玩](https://seizedays233.github.io/mini_game_seacargo/) · [手机操作和关卡说明](文档/手机试玩说明.md)

## 试玩与发布

- 手机竖屏操作，电脑可用 WASD 移动、鼠标拖动右摇杆射击、左 Shift 冲刺、Esc 暂停。
- 下载仓库并解压，直接用浏览器打开根目录的 index.html 即可离线玩。页面已内嵌游戏所需的代码、图像和声音。
- 在 [Settings → Pages](https://github.com/Seizedays233/mini_game_seacargo/settings/pages) 选择 Deploy from a branch，再选择 main 和 / (root)，保存后在 [Actions](https://github.com/Seizedays233/mini_game_seacargo/actions) 查看部署结果。
- 更新游戏源码后，在根目录运行 `node tools/build.cjs`，将源码和生成的 index.html 一起提交并推送到 main。Pages 会沿用原网址。
- 需要直接测试后续关卡时，可在网址后附加 `?preview=3` 进入第三关。该入口使用临时存档，刷新后清除。普通入口会保存本机进度。

Windows 上也可安装 Node.js 后运行“启动手机试玩.cmd”，让同一 Wi-Fi 下的手机扫描程序在“试玩”目录生成的二维码。GitHub Pages、局域网、离线文件和微信客户端分别存档，进度不会自动互通。

## 第一章 · 青屿港邮路

[试打礁甲钳王](https://seizedays233.github.io/mini_game_seacargo/?boss=3) · [试打深渊灯母](https://seizedays233.github.io/mini_game_seacargo/?boss=5)

两个试打入口用临时存档，拖动左摇杆后开始战斗。普通入口从上次保存的补给站出发。通过分拣桥后进入珊瑚窄峡，击退礁甲钳王才能乘潜艇去沉船船坞。乘船坞升降舱上行后，前往三号航标塔迎战深渊灯母。上一段水道在关闭的闸门后仍可见。

守卫会从场地两侧持续增援。普通气泡补氧 2%，首领战守卫气泡补氧 12%。持枪敌人被击败时还会留下对应武器，靠近即可补弹，不会强制切枪。灯母在 60% 和 20% 生命时切换攻击方式，第三阶段会发射旋转弹幕。

## 名称和美术

游戏名取自潜水员的氧气和一口气送达的挑战。橙盔邮差、白信封和气泡是主要标志。第一次进入即可在封面选择是否开启教学。已有进度的玩家直接返回关卡，暂停时可看到游戏名。

- [微信头像](美术/一口气送到/一口气送到_头像.jpg) 为 512 × 512 JPG，另有[高清图标](美术/一口气送到/一口气送到_图标.png)、[透明字标](美术/一口气送到/一口气送到_透明字标.png) 和[首屏原画](美术/一口气送到/一口气送到_首屏原画.png)。
- minigame/brand.js 负责封面、标题和邮差头像。minigame/art 下仅放运行用的压缩版本。tools/build.cjs 将全部资源内嵌到离线试玩页，扫码不需要额外下载图片。

## 工程

- minigame 为微信小游戏导入目录。game.js 适配微信触摸、音频和生命周期，voyage.js 定义五关布置与剧情，channels.js 定义支路、主路和舱门碰撞，core.js 处理战斗与存档，port.js 处理界面和输入。collection.js 定义 12 件藏品、旧信件迁移与完成度算法，collection-view.js 绘制藏品和结算界面。pilot.js 绘制导航和首遇提示，guidance.js 绘制分步手势，sprites.js、reef.js、seascape.js 和 cabin.js 绘制角色和场景。
- exploration.js 按水道分段记录探索，seascape.js 控制捷径视野，sonic.js 定义声爆炮爆炸半径和伤害衰减。改线后第二至五关独立记录最佳时间，沿用已有解锁、邮戳和收集记录。
- tools 存放离线页生成器、音频制作脚本和验证程序。试玩目录包含打包好的 HTML 文件和三个手机入口。手机扫码试玩.png 使用本机存档，新手教学扫码.png 重练第一关，分拣桥试玩.png 使用独立的临时进度，方便测试后四关。
- 文档、原型、美术保留早期设计和首版试玩，早期武器与数值以本次实装和手机操作说明为准。
- 测试为开发验证截图和日志，均在小游戏上传目录之外。当前未接入生产 AppID、真实广告位、登录或在线服务。
- reward.js 为微信激励视频适配。unitId 默认为空。实际使用时应填写本游戏的激励视频广告单元 ID。仅在 onClose 事件中 isEnded 为 true 时发放真实视频奖励。未配置时，网页和微信开发版模拟，正式版隐藏入口。
- tools/score.cjs 合成 40 秒探索曲、24 秒首领战循环曲及 24 个音效，构建时同时生成微信 WAV 和浏览器离线音频。

minigame/transit.js 负责水闸和潜艇动画。boss.js 管理战斗场地、召唤、弹幕和阶段切换，boss-art.js 与 boss-view.js 分别绘制首领和场地。armed.js 管理持枪敌人的预警和射击，拾取、弹药与伤害结算在 core.js。

## 连射与支路布防

channels.js 的 spurs 和 shortcuts 分别定义每条支路与捷径的敌人，按沿路距离、类型、横向偏移和可选掩体配置。voyage.js 的 posts 定义主路上的连珠乌贼。带乌贼的支路和捷径只加宽交火段，拦网和入口宽度保持不变。core.js 的 squidStep 控制预警、固定方向连射和停火，弹道受货箱、岩壁和拦网阻挡。guards-check.cjs 逐一验证点位，volley-check.cjs 验证连发时序、中断与躲避。

## 渲染与性能

第二关起只缓存当前关的海床和水道地面，第三关另存一小块珊瑚。切换关卡复用画布。捷径可见区域、水雾、鱼群和螺旋桨仍实时绘制。浏览器使用独立画布，微信优先使用离屏画布，无法使用时仍可直接绘制。

perf-check.cjs 按相同轨迹在第三关普通水道、螺旋桨运行和停机区域、第五关逆流区分别采样。paints 是采样帧主画布的绘制次数，gap95 是浏览器动画回调间隔的第 95 百分位数（毫秒），over25 是超过 25 毫秒的帧数。性能受设备和系统负载影响。

## 本地复测

在项目根目录用 Node.js 运行以下命令。最后四项还需要 Playwright 和 Chrome。压力模拟按主路、搜集支路和捷径分别运行两档瞄准失误和停顿，每组 20 局，使用固定随机种子 42，关内不复活。

```text
node tools/build.cjs
node tools/verify.cjs
node tools/onboarding.cjs
node tools/balance.cjs
node tools/collection-check.cjs
node tools/combat-check.cjs
node tools/volley-check.cjs
node tools/guards-check.cjs
node tools/pierce-check.cjs
node tools/exploration-check.cjs
node tools/sight-check.cjs
node tools/armed-check.cjs
node tools/boss-check.cjs
node tools/pressure-check.cjs 20 42 all
node tools/pressure-check.cjs 20 42 boss
node tools/survey-view.cjs
node tools/route-check.cjs
node tools/mobile-check.cjs
node tools/perf-check.cjs
```
