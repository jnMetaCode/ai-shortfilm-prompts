# ai-shortfilm-prompts · AI 短片提示词方法论

**[English](./README.md) · [日本語版・導入ガイド](./README.ja.md) · [日本語でプロンプトを作る](https://prompts.aiolaola.com/ja/)**

<!-- aiolaola:start -->
> 📖 **免费配套学习** · [aiOlaOla — 从零学会 AI 编程 →](https://aiolaola.com/?utm_source=github&utm_campaign=shortfilm)
> 🎬 **用模板之前,先过四道门** · [AI 漫剧实战·第一部：能不能做 →](https://aiolaola.com/course/ai-comic-drama?utm_source=github&utm_campaign=shortfilm)
> 免费 35 节：备案分档、六家工具协议逐条对照、真实成本(废片率/每成品分钟)、分镜级规格。前 12 节免登录。
> 模板解决"怎么写提示词",这门课解决"生成出来的东西能不能上线、能不能卖"。
> 182 节免费实操课 + 《AI 编程实战三卷书》在线读 + 实战社区 + AI 助教 · **永久免费,登录即学。**
>
> 🌟 **姐妹项目**:[agency-agents-zh ⭐22.9k](https://github.com/jnMetaCode/agency-agents-zh) · [superpowers-zh ⭐8.7k](https://github.com/jnMetaCode/superpowers-zh) · [agency-orchestrator ⭐2.5k](https://github.com/jnMetaCode/agency-orchestrator) · [ai-coding-trilogy](https://github.com/jnMetaCode/ai-coding-trilogy) · [ai-coding-guide ⭐568](https://github.com/jnMetaCode/ai-coding-guide) · [openshorts](https://github.com/jnMetaCode/openshorts)
<!-- aiolaola:end -->

> 🌐 **在线浏览提示词库 → [prompts.aiolaola.com](https://prompts.aiolaola.com)** —— 点开即看任意模板/案例,一键复制,免安装。
> 🎥 **提示词写好了，想直接出成片？** → 同作者的 [开片 OpenShorts](https://os.aiolaola.com)：一段故事 → 三镜 AI 短剧，花钱前逐镜报价，本机草稿档 0 元。
> 🧩 **或直接用 [提示词生成器](https://prompts.aiolaola.com/build.html)** —— 21 题材选一个、填几个空,现场生成完整多镜提示词 + 负面提示词,不用装 Claude Code。

**从创意、剧本或模板开始。** 输入一句动作，在本机起草 9 秒三镜剧本。同步后可确认角色档案、核对字幕变化、直接取用当前镜头试片。有故事板的 ZIP 用 `prompt.txt` 汇总分镜提示词，用 `template.txt` 保留模板原稿。[体验腕表改稿对比](./docs/build.html?g=product-commercial&study=product-commercial#versions)，可记录自己的复拍结果与实际花费。

[试做《旧车票》两集](./docs/build.html?g=micro-drama&demo=episodes#screenplay) · 剧本用 ## 加集名分集，长稿按场景拆成每集最多 64 镜的项目。项目首页可汇总各集 JSON，核对衔接和验收进度。

**系列交接。** 在项目首页检查缺集、缺镜、试片、字幕与跨集连续性。编辑某集人物档案后可预览差异，选择要同步的分集。按单位查看费用和失败成本，填写单镜单价可估算剩余开支。

**系列恢复、回退和预演。** 在项目首页恢复本机系列副本、对照上一版，或连续预演静帧与字幕。汇入修改后点「打包已汇入的交付资料」，解压并打开 `index.html`，查看逐镜提示词、人物档案、字幕和交付清单。

[腕表三镜练习](./docs/build.html?g=product-commercial&demo=director#storyboard) · 在「本地试片连播」逐镜选视频，或按 01.mp4、02.mp4 批量匹配。剧本区可搜索原文并定位对白超时、重复动作和出场变化。素材库可为同一人物或场景保存多张命名参考图。

[查看腕表粗剪实录](./docs/watch.html#watch-cut-study) · 选齐视频后，在「本地试片连播」展开「粗剪成片与角色回看」。单独确认后导出的 ZIP 包含原视频和元数据。解压后用 Python 3.9+、FFmpeg 和 ffprobe 在本机生成 MP4、按实长同步的字幕和每镜三张回看图。烧录字幕另需 pango-view。A/B 对比可按所选帧率步进。

[打开项目首页](./docs/build.html) · 查看五项进度，在剧本、角色与场景、故事板、提示词、试片和版本对比间切换。每个题材可分别撤销、重做。浏览器存储可用时默认自动保存，重新打开后可在首页选择恢复副本。跨设备请导出 JSON，视频需单独保管。

[找出站台短剧的六处问题](./docs/build.html?g=micro-drama&demo=preflight) · 点「生成前检查」，跟着提示核对第 02 镜的外套、雨伞、运镜、入镜状态、字幕和未填变量。点每条提示可直接修改。项目 ZIP 的 `checks.txt` 同步保留待核对内容。

[用腕表三镜练习建单](./docs/build.html?g=product-commercial&demo=watch#home) · 首页可批量登记生成任务。手工记录平台编号、费用和进度，收到视频后从对应任务开始验收。试片归档保留原始编号。素材库可按服装、道具搜索，同名资料可仅在本镜使用副本。工作台不会调用外部模型。

**费用与失败复盘。** 任务失败后，可保留原提示词、费用和失败原因，按当前分镜重新建单。首页按镜头、模型和单位汇总已登记费用，支持导出 CSV。打开[便利店第三镜复盘](./docs/watch.html#store)，区分两段实际样片与一次只有验收记录的重试。

[打开腕表验收练习](./docs/build.html?g=product-commercial&demo=inspection) · 第 02 镜打开「从问题标记改稿并建单」，核对原片 1.250 秒处的表冠，修改动作或运镜并预览提示词。提交和收片由你完成。回片归档后，可一键比较两版、锁定视频时差并查看同单位费用差额。

在故事板的「创作经验库」按问题查找做法。返工版标记为「已解决」后可收藏，需说明实际处理方式与复核结果。剪辑经验可加入本镜复核清单。按改稿重新生成的经验还可预览并调整对应字段。经验库单独导入和导出。

在「经验效果追踪」按经验和实际模型查看使用次数、有效率和预计节省。复核清单与直接替换的内容需手工判定。通过经验建单的返工会跟踪重试费用与回片判定。可选择将本项目的记录同步到本机经验库。

[试用本镜经验推荐](./docs/build.html?g=product-commercial&demo=inspection&recommend=demo)。在模拟练习中先看 DEMO A 的两种做法，改按 CNY 平均费用排序，再切换到 DEMO B。回到本镜后，只有同类问题、同一用法下至少有 3 次明确判定且有效过半的经验才会入选。查看原记录后，自己决定是否采用。

[打开成片质量复盘练习](./docs/build.html?g=product-commercial&demo=inspection&recap=demo)。在项目首页查看哪些镜头失败次数多、各模型重试和返工花了多少、下一部优先检查什么。展开逐镜记录可以回查任务和费用。实际复盘可单独导出，也随项目 ZIP 保存为 `quality.txt`。

[试算下一部的回片预算](./docs/build.html?portfolio=demo#home)。项目首页的「跨项目复盘」支持多选同语言项目 JSON，也可以加入当前项目快照。按题材筛选，比较不同模型的生成失败率、验收通过率和含失败支出的回片成本，查看多个项目反复出现的问题。列表只在当前页面保留。

在跨项目复盘里展开「下一部制片计划」，读取当前故事板，按镜头调整试片顺序所用的模型和预算。已验收、已有任务和需要先看试片的镜头会单独列出。此计划可导出，不会自动提交生成任务。

[按问题找样片](./docs/watch.html#problems) · 从动作不清、主体偏移或构图变化进入对应时间点。用无声样片练习人工验收，或在手机上按镜号跳转、半速查看自己的视频。项目 ZIP 会附上选用版本的逐镜验收表。

**每镜可保留 20 个试片版本。** 保存提示词、时间点笔记、模型设置和费用，放入 A/B 对比或标记选用。更换角色参考图会提醒关联镜头重新确认。可选连续三镜与 OpenShorts 交换 JSON 备份，回传文字追加为新版本。视频另存。

**回看原始标记。** 在腕表验收练习里点第 02 镜，选择「回看原始标记」，查看原片 1.25 秒的表冠动作。自己的视频需要重新选择并确认是原片。改写总结不会改动原标记。换参考图、调镜序或改字幕后需复核。项目 ZIP 的 `markers.txt` 保存选用版标记，只有剪辑仍匹配且时间在镜内时才估算计划时间。

[打开多镜头故事板](https://prompts.aiolaola.com/build.html#storyboard) · [提示词与成片对比](https://prompts.aiolaola.com/build.html#versions) · [看便利店双片对照](https://prompts.aiolaola.com/watch.html#store)

[从剧本开始 ·《旧车票》](https://prompts.aiolaola.com/build.html?g=micro-drama&demo=script#screenplay)。点击「同步到故事板」，将两场戏拆为 3 镜，再修改对白并重新同步。保留镜号即可匹配已编辑的镜头。角色和场景可收藏到本机素材库，跨项目复用。

[打开双人短剧练习](https://prompts.aiolaola.com/build.html?g=micro-drama&demo=cast#storyboard)。试着修改角色档案里的服装和道具，再拖动镜头卡片换序、拖右边调整时长。可选择 Seedance、可灵或 Veo 分镜提示词格式。点击「打包项目 ZIP」可保存图文分镜、缩略图、试片记录和可重新编辑的项目，原图和视频请另存。

[预演转场与字幕](./docs/build.html?g=product-commercial&demo=director#storyboard) · 点击「全片预演」查看 4.5 秒的无声静帧练习。点击缩略图编辑镜头，拖动滑块设置字幕出入点。可单独导出 SRT，也可以从项目 ZIP 中取出。

[播放 4.5 秒腕表图像分镜](https://prompts.aiolaola.com/build.html?g=product-commercial&demo=watch#storyboard)。示例用已有样片的截帧重新安排节奏。可以上传首尾帧、复用上一镜尾帧、核对人物和场景参考图，再打印图文分镜表。草稿和 JSON 默认含缩略图，分享时可选「导出无图 JSON」。

填好模板后，点击「从当前正文拆分」，逐镜核对人物、场景和前后状态。未标秒数的段落默认 4 秒。改写前把当前镜头存入 A，改完再取到 B。草稿和 JSON 保存文字，两段视频请单独保管。

**[▶ 六个逐段对照案例和两版实测短片](https://prompts.aiolaola.com/watch.html)**

<p>
  <a href="./docs/assets/demo/awakening.webm"><img src="./docs/assets/demo/awakening.jpg" width="62%" alt="拾荒者苏醒 · 15 秒"></a>
  <a href="./docs/assets/demo/companion.webm"><img src="./docs/assets/demo/companion.jpg" width="22.6%" alt="留下来的那个 · 三镜"></a>
</p>

[拾荒者苏醒 · 15 秒](./docs/assets/demo/awakening.webm) · [原始提示词](./assets/demo-prompt.md)　/　[留下来的那个 · 三镜](./docs/assets/demo/companion.webm) · [实际分镜节选](./assets/companion-shots.md)

[用自己的成片做对照](https://prompts.aiolaola.com/build.html#review)　选好题材，在「试片记录」中载入本地视频，填入实际使用的提示词。暂停并标记时间，写下偏差和下次要改的一处。保存草稿或导出 JSON 可继续编辑，视频需另行保管。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/jnMetaCode/ai-shortfilm-prompts?style=social)](https://github.com/jnMetaCode/ai-shortfilm-prompts)
[![X 推文](https://img.shields.io/badge/原文解析-@aibuzhiyu-1DA1F2?logo=x)](https://x.com/aibuzhiyu/status/2056426660577288645)
[![Plugin](https://img.shields.io/badge/Claude_Code-一键安装-blueviolet)](#安装claude-code-用户)

> **一个 Claude Code Skill:把任何创意变成可直接投喂 Sora / 可灵 / Veo /
> Seedance 的电影感提示词。** 21 个题材模板、5 段式结构、evals 质量把关。
> 方法论首发拆解自 Mx-Shell《丧尸清道夫》(Zombie Scavenger)——
> **好莱坞导演 PJ Ace 评为"近年来最佳短片之一"** 的作品。

> ⚡ **快速上手：** [一页速查表](./cheatsheet.zh.md) ·
> [翻车→修正案例集](./cases.zh.md)

<p align="center">
  <a href="https://prompts.aiolaola.com/build.html">
    <img src="./assets/builder-preview.png" width="760" alt="免装提示词生成器 — 21 题材选题填空,输出完整多镜提示词+负面提示词">
  </a>
  <br><sub>🧩 <a href="https://prompts.aiolaola.com/build.html">免装提示词生成器</a> — 21 题材 · 填空出完整多镜提示词 · 负面词一键复制 · 本地保存与导出</sub>
</p>

---

## 🎬 PJ Ace 那条引爆的推文

> *"这是我近年来看过最好的短片之一。"*
> *"很快，我们将不再称其为'AI 电影'，而直接称其为电影。"*
>
> *Film name: Zombie Scavenger by MX-Shell.*
>
> —— **PJ Ace** ([@PJaccetturo](https://x.com/PJaccetturo))
> [2026 年 5 月 10 日](https://x.com/aibuzhiyu/status/2056426660577288645)

| 1340 万 浏览 | 82K 点赞 | 7.4K 转发 | 39K 收藏 | 2.3K 评论 |
|---|---|---|---|---|

<sub>数据来自 PJ Ace 的原始推文（[@PJaccetturo](https://x.com/PJaccetturo)，2026 年 5 月 10 日），统计于 2026 年 5 月中旬。</sub>

本仓库是这部短片背后**完整的工作流** —— Mx-Shell 自己在粉丝群分享了提示词文档，又在抖音直播完整讲了他的方法论。我们做的是结构化整理。

---

## ⚡ 今晚就能抄的一句话

复制到 Sora / Seedance / 可灵 / 即梦 / Veo，替换 `{{...}}`：

```
变形宽荧幕电影质感。模拟 IMAX 胶片摄影机 + Panavision C 系列镜头
（焦段 35mm，光圈 f4）。手持拍摄，全程保持极其轻微的、如呼吸般的镜头浮动。
{{你的场景描述}}。
不需要配乐，仅保留同期声。
```

**为什么管用**：写具体摄影机型号 + "呼吸感"运镜，能把 AI 锚定到真电影美学；"电影感"这种空泛词没用。完整拆解见 [方法论](./methodology.zh.md)。

---

## 5 段式结构一览

<p align="center">
  <img src="./assets/5-stage-structure.zh.svg" alt="5 段式提示词结构" width="660">
</p>

每条 Mx-Shell 的视频提示词都是这套骨架，**顺序很重要**。完整讲解见 [方法论](./methodology.zh.md)。

---

## ❌ vs ✅ —— 这套方法到底改了什么

同一个想法：*女机甲战士在暴雨雷暴中开启能量护盾。*

**❌ 大多数人写的：**

```
史诗级电影感镜头，一个漂亮的女机甲战士在雨中开启震撼的能量护盾。
高细节，4K，照片级真实，电影质感，戏剧化灯光。
```

"史诗 / 震撼 / 4K / 电影质感"这种空泛词，AI 抓不到任何具体锚点 —— 产出的就是泛泛的游戏 CG 感。

**✅ 用 5 段式方法（节选）：**

```
核心主题：写实硬核机甲 | 雷雨码头 | 战损美学 | 能量护盾 | 末日真人演绎
氛围画质：模拟 IMAX 胶片摄影机 + Panavision C 系列（35mm，f/4）。低饱和青绿主调，胶片颗粒。
运镜：手持，全程极其轻微、如呼吸般的浮动。
9–12 秒：六边形能量单元逐格亮起、覆盖不均，部分如故障般闪烁；雨水沿 2 米伞状能量场绕开。
结尾：没有台词、没有炫光 —— 只有雨水打在护盾上汽化，远处一道闪电照亮码头。
```

真实摄影机/镜头型号 + 物理反馈 + 战损细节 + 留白结尾 = 那种"真"的质感。完整样本（含 10 条自检）见 [examples/02-skill-output-sample.md](./skills/shortfilm-prompt/examples/02-skill-output-sample.md)。

---

## 故事

2026 年 5 月，**Mx-Shell**（云南玉溪人，中专学历，29 岁，已成家，摄影副业）用 **10 天** 做出 3 分钟 AI 短片《丧尸清道夫》：原子朋克机器人在末日丧尸危机后的滨海别墅，与一只呆鸵鸟相遇，跳着 1980 年代标志性舞蹈风格的霹雳舞，踢飞丧尸头颅。

> 关于"3000 元成本"：网传的口径来自 Mx-Shell 本人，但他在直播里被追问时又改口为"几万 / 两万多块钱"。真实开销大概率比 3000 元高，但仍然远低于真人拍摄的同等时长短片。第一部 AI 作品是给姐姐家的云南玉溪新平希尔顿酒店做的（2026 年 1 月）。

短片被好莱坞导演 **PJ Ace** 评为"近年来最佳短片之一"并全网寻找原作者。
他事后开了两次直播，把自己写提示词的思路全部讲出来，还把当初的文档分享给了粉丝。

**这个仓库是把那些原始材料整理、归纳、结构化，让你能学到他写提示词的方法。**

不是教你复刻这部片子。是教你写出能做出**自己作品**的提示词。

---

## 这里有什么

```
ai-shortfilm-prompts/
├── README.md / README.zh.md         ← 你在看的这一份（中英双语）
├── cheatsheet.md / .zh.md           ← 一页速查表（整套方法一眼看完）
├── cases.md / .zh.md                ← 翻车→修正案例集（常见烂输出与改法）
├── methodology.md / .zh.md          ← Mx-Shell 的 5 段式提示词模板讲解 ⭐
├── faq.md / .zh.md                  ← 整合的 17 条 + 直播 Q&A
├── credits.md / .zh.md              ← 来源与致谢
├── showcase.md                      ← 用这套方法做出来的作品
├── CONTRIBUTING.md                  ← 投稿模板与规则
├── LICENSE                          ← MIT（本仓库整理内容）
├── NOTICE / NOTICE.zh               ← 署名 + Mx-Shell 原作版权说明（双授权）
│
├── prompts/                         ← Mx-Shell 公开过的完整原始提示词
│   ├── README.md                    ← 索引
│   ├── index.json                   ← 机器可读的提示词索引
│   ├── zombie-scavenger.md          ← 标志作《丧尸清道夫》
│   ├── kamen-rider-transformations.md  ← 假面骑士变身 × 6（5 骑士 + 飞行版）
│   ├── kaisa-transformation.md      ← LOL 卡莎变身 × 3 版本
│   ├── pacific-rim-gundam.md        ← 环太平洋 + 高达跳机
│   ├── cyber-wuxia.md               ← 邵氏 + 蒸汽朋克江湖模板
│   └── metal-gear-charge-combat.md  ← 武器充能 + 打斗复合段
│
├── templates/                       ← 去掉 IP 的通用骨架（中英双语）
│   ├── 15s-transformation.md        ← 15 秒变身
│   ├── multi-shot-narrative.md      ← 多分镜叙事
│   ├── atmosphere-prefabs.md        ← 8 个可复用氛围/画质骨架
│   ├── negative-prompts.md          ← 负向提示词预制件（按模型）
│   ├── genre-camera-sop.md          ← 五大类型片运镜 SOP
│   ├── camera-move-library.md       ← 五大技法模块 50 式运镜库
│   ├── pet-lifetime-narrative.md    ← 实战范例：萌宠亲情情感叙事
│   ├── family-recipe-farewell.md    ← 实战范例：妈妈的菜谱·传承
│   ├── elderly-cat-companion.md     ← 实战范例：奶奶与猫·留守陪伴
│   ├── product-commercial.md        ← 实战范例：分秒 beat 产品带货硬广
│   ├── food-asmr.md                 ← 实战范例：食物 ASMR·原生同步音效
│   ├── animal-vlog.md               ← 实战范例：拟人动物自拍 VLog
│   ├── movie-trailer.md             ← 实战范例：递进式电影预告片
│   ├── cyberpunk-city.md            ← 实战范例：赛博霓虹城市漫游氛围片
│   ├── claymation.md                ← 实战范例：12fps 定格 / 黏土动画
│   ├── nature-timelapse.md          ← 实战范例：风景延时·锁一档调色
│   ├── found-footage-horror.md      ← 实战范例：CCTV/伪纪录恐怖
│   ├── anime-to-real.md             ← 实战范例：动漫转真人写实
│   ├── music-video.md               ← 实战范例：卡点音乐 MV
│   ├── sports-slowmo.md             ← 实战范例：运动高速慢镜
│   ├── fashion-film.md              ← 实战范例：时尚大片
│   ├── travel-vlog.md               ← 实战范例：旅拍 Vlog
│   ├── drone-fpv.md                 ← 实战范例：无人机 / FPV 航拍
│   ├── micro-drama.md               ← 实战范例：竖屏短剧(钩子+悬念)
│   ├── sci-fi-space.md              ← 实战范例：科幻太空 / 失重
│   ├── car-commercial.md            ← 实战范例：汽车广告
│   └── dance.md                     ← 实战范例：舞蹈编舞
│
├── assets/                          ← 图示 + README 顶部 demo 提示词
│   ├── demo-prompt.md               ← Skill 写的可复制 15 秒提示词（成片对照）
│   └── 5-stage-structure.svg        ← 5 段式结构图
│
├── skills/shortfilm-prompt/ ← Claude Code Skill
│   ├── SKILL.md                     ← /shortfilm-prompt 调用后自动生成提示词
│   ├── TESTING.md                   ← 如何在另一个 Claude 窗口做严格测试
│   └── examples/                    ← 4 个测试用例（5 个文件）+ 期望输出
│
└── .claude-plugin/                  ← plugin 元数据（plugin.json + marketplace.json）
```

> 原始 docx、直播录像、视频截图等版权敏感素材未上传 GitHub（保留在本地），仓库只收录整理后的纯文档。

---

## 怎么读

**如果你只有 10 分钟** → 读 [方法论](./methodology.zh.md)。
那里讲了 Mx-Shell 反复使用的 5 段式结构，看完你大概就能开始自己写。

**如果你想自己做一部变身/丧尸/MV 短片**：
1. 先看 [方法论](./methodology.zh.md) 理解结构
2. 翻 [原始提示词](./prompts/) 找一个最接近你想做的作品
3. 翻 [模板](./templates/) 找一份去 IP 的骨架，填上自己的设定
4. 翻 [实战 FAQ](./faq.zh.md) 看遇到具体问题怎么处理

**如果你用 Claude Code**：
把 `skills/shortfilm-prompt/` 拷到你的工作目录（或 `~/.claude/skills/` 全局可用），然后输入 `/shortfilm-prompt` —— Skill 会问你几个问题然后帮你写提示词。

---

## 这套方法论是为谁写的

- **写过提示词，但效果一直不稳定**的人 —— 这里有结构化的写法。
- **想做 AI 短片，但不知道从哪开始**的人 —— 直接套用模板就行。
- **被"AI 生成视频质量差"劝退**过的人 —— 90% 的问题不是模型不行，是提示词没写对。

---

## 这套方法论**不是**

- 一键复制粘贴的咒语 —— Mx-Shell 自己也说"用同样的提示词生成两次都会差很多"。AI 是抽卡。
- 通用万灵药 —— 这套方法主要为 **Seedance 2.0 / 小云雀 沉浸式短片**优化。其他模型（Sora / 可灵 / 即梦）思路通用，具体词汇可能要调。
- 完整教程 —— 没讲剪辑、调色、配乐、后期。建议自学剪映 + 找 Artlist 等版权音乐网站。

---

## 安装（Claude Code 用户）

四种方式任选，推荐方式 1。

**方式 1：Plugin Marketplace** ⭐（一行装好，推荐）
```
/plugin marketplace add jnMetaCode/ai-shortfilm-prompts
/plugin install ai-shortfilm-prompts@ai-shortfilm-prompts
```
然后输入 `/ai-shortfilm-prompts:shortfilm-prompt` 即可调用 Skill。

**方式 2：项目内引用**（适合先试用）
```bash
git clone https://github.com/jnMetaCode/ai-shortfilm-prompts.git
cd ai-shortfilm-prompts
claude  # 进入 Claude Code 后输入 /shortfilm-prompt
```

**方式 3：全局可用**（手动复制）
```bash
mkdir -p ~/.claude/skills
cp -r ai-shortfilm-prompts/skills/shortfilm-prompt ~/.claude/skills/
# 在任意目录启动 Claude Code 都能用 /shortfilm-prompt
```

**方式 4：Git Submodule**（持续追更）
```bash
git submodule add https://github.com/jnMetaCode/ai-shortfilm-prompts.git .claude/skills/_shortfilm
# 更新：git submodule update --remote
```

---

## 姊妹项目（同作者的其他仓库）

本项目是 [@jnMetaCode](https://github.com/jnMetaCode) 系列的视频方向第一个项目。其他方向：

- [superpowers-zh](https://github.com/jnMetaCode/superpowers-zh) —— 编程方法论 skill 中文增强版
- [agency-agents-zh](https://github.com/jnMetaCode/agency-agents-zh) —— 277 个 AI 专家角色
- [agency-orchestrator](https://github.com/jnMetaCode/agency-orchestrator) —— 多角色协作编排
- [ai-coding-guide](https://github.com/jnMetaCode/ai-coding-guide) —— Claude Code 技巧速查
- [shellward](https://github.com/jnMetaCode/shellward) —— AI Agent 安全中间件
- [openshorts](https://github.com/jnMetaCode/openshorts) —— 开片：本地优先的短视频生产线，话题进成片出（免费路径 0 元 0 key；AI 短剧线接了本仓的这些模型）
- [ai-coding-trilogy](https://github.com/jnMetaCode/ai-coding-trilogy) —— AI 编程实战三卷书

---

## 兼容的视频模型

5 段式结构**与模型无关**。下面是 2026 年主流引擎的对比 —— 单镜头上限、负向提示词支持、IP 过滤、首选语言，以及最容易踩的那个坑：

| 模型 | 单镜头上限 | 负向提示词 | IP 过滤 | 语言 | 备注 / 坑 |
|---|---|---|---|---|---|
| **Seedance 2.0**（豆包 / [即梦](https://m.jimeng.jianying.com/s/YL5yewFHKwA/?t=0)-[小云雀](https://xiaoyunque.jianying.com/s/ufhQBHB9CHg/)，字节）—— *Mx-Shell 主力引擎* | ~10–15 秒 —— 但**豆包 App 被锁死在 5 秒/10 秒预设按钮**；完整 4–15 秒范围只在即梦/Dreamina 网页版 + 火山引擎控制台 | 部分 —— 消费端 App 无可靠的专用字段；靠"描述你想要什么"来反向规避 | 严格 —— 国内平台对指名艺人 + 品牌 IP 拒绝很激进 | 都行（中文母语，英文也行） | 时长完全取决于前端。用户在豆包 App 时别承诺 15 秒。原生同期音画是它的杀手锏。 |
| **[Veo 3 / 3.1](https://deepmind.google/models/veo/)**（谷歌） | 每条 8 秒（4/6/8 秒）；Extend 以 7 秒一跳叠到 ~148 秒，但 4–5 次扩展后画质明显下降 | 有 —— 专用字段。把不想要的元素列成名词短语（`extra limbs, glitch morphs`）；**不要写 `no`/`don't` 命令式** | 严格 —— 拒绝公众人物、品牌、声音/形象模仿；同时扫描提示词*和*画面 | 英文 | 负向字段要的是描述性短语，不是命令 —— `no rain` 这种写法会适得其反。原生音频 + 真实感一流。 |
| **[可灵 2.x / 3.0](https://klingai-share.kuaishou.com/h5-app/invitation?code=6BCGZXWZRMA9)**（快手） | 2.5：5–10 秒（Pro ~12 秒）；**3.0：单条提示词最长 ~15 秒**多分镜 | 有 —— 专用字段。用于稳定性瑕疵（滑步、多指、形变），别填空泛"画质"词 | 严格 —— 生成前的违禁词过滤命中一处就拒掉**整条提示词**；极其敏感 | 都行（中文母语，英文强；3.0 多语言对白） | 违禁词过滤臭名昭著地过敏 —— 一个无害的身体/接触词就能毙掉干净提示词。先清洗措辞。动作/运动真实感极佳。 |
| **[海螺 / MiniMax](https://hailuoai.video/)**（02 / 2.3） | ~6–10 秒 —— 1080p 上限 ~6 秒，768p 延到 ~10 秒 | 有 —— 但官方建议少用，用于具体瑕疵而非主控手段 | 中等 —— 比 Sora/Veo 宽松，仍拦指名艺人 + 明显 IP | 都行（中文母语，英文扎实） | 分辨率与时长此消彼长 —— 两者不可兼得，每个镜头取重要的那个轴。低成本下运动强。 |
| **[Wan 万相 2.x](https://tongyi.aliyun.com/)**（阿里，开源） | 2.2：~3–8 秒 @ 24–30fps；2.5/2.6 视模式延到 ~10–15 秒 | 有 —— 字段健全；默认词如 `morphing, warping, face deformation, flickering` | 宽松 —— 开源权重/可自托管，**本地运行无强制过滤**（托管 API 可能自加） | 中文母语（双语，但中文训练为主） | 偏中文 —— 尤其首尾帧模式；纯英文提示词可能掉链子，难镜头加中文。可自托管、ComfyUI 全控、能渲清晰中英屏内文字。 |
| **[Runway Gen-4 / 4.5](https://runwayml.com/)** | 每次生成 5 秒或 10 秒 | **无 —— 不支持负向。** `avoid X / no X` 可能产生相反结果。只描述*应该*出现的东西 | 严格 —— 拦艺人、真人、版权角色/品牌 | 英文 | 负向提示词在这里有害 —— `no distorted hands` 反而会召唤畸形手。从别的工具移植提示词时最大的坑。导演级运镜 + 成熟专业管线。 |
| **[Pika](https://pika.art/)**（2.2 / 2.5） | 标准 + Pikascenes：5 秒或 10 秒；**Pikaframes（关键帧）最长 ~25 秒** | 部分 —— 2.5 支持负向（`no morphing, no extra limbs`）；2.2 不明确，进 App 验证 | 中等 —— 拦明显艺人/IP，整体比 Sora/Veo 宽松 | 英文 | 只有 Pikaframes 关键帧路径能到 ~25 秒 —— 普通文/图生视频仍是 5 秒/10 秒。快、特效/转场驱动，适合风格化短视频。 |
| **[Sora 2 / 2 Pro](https://sora.com/)**（OpenAI） | Sora 2 Pro 单次最长 ~25 秒连续（标准档更短） | 无专用字段 —— 在提示词内用护栏句反向规避，如 `original characters only, no logos or text` | 严格 —— 三层审核；拦指名 IP **和视觉神似**，哪怕不写名字 | 英文 | 过滤抓的是*描述*不只是名字 —— `橙色连体服的尖发忍者` 照样被毙（视觉上匹配火影）。要避开可识别的特征组合，不止专有名词。提示词理解 + 世界一致性领先。 |

<sub>Veo 3.1、Runway Gen-4、可灵、Wan、Sora 的时长与负向机制在 2026 年多个厂商/帮助文档来源中一致；Seedance 2.0 与海螺的数字多来自第三方指南（`~` 视为近似）。"Veo ~148 秒""Sora/Pika ~25 秒"来自扩展/关键帧功能，**并非**普通单镜头生成。IP 过滤"严格度"为定性判断。</sub>

<sub>表中工具名即注册入口；小云雀 / 即梦 / 可灵 为邀请链接（注册双方各得免费积分）。</sub>

> 🎥 **提示词写好了，片子谁来出？** 同作者的 [开片 OpenShorts](https://os.aiolaola.com) 把一段故事变成三镜 AI 短剧
> （Seedance / MiniMax-H3 / Sora / 可灵），**花钱之前**逐镜报价，还有 0 元的本机草稿档（MiniMax-H3 GGUF，跑在 stable-diffusion.cpp 上）：
>
> ```bash
> npx openshorts drama --plan -i story="<你的故事>"        # 先逐镜看花费
> npx openshorts drama        -i story="<你的故事>"        # 再出片
> ```
> 仓库：https://github.com/jnMetaCode/openshorts

---

## 常用工具

Mx-Shell 自述他用的工具栈（数据来自直播 + 文档）：

| 用途 | 工具 |
|---|---|
| 视频生成 | 小云雀里的 **Seedance 2.0**（**不**用 Fast 版） |
| 图像生成 | **GPT Image**（占 80%）+ Midjourney + Krea |
| 材质优化 | **Flux Max**（金属、瓷砖、皮肤细节单独过一遍） |
| 三视图 | **Nanobanana** |
| 文案辅助 | **豆包** + ChatGPT（打斗戏让豆包写后自己改） |
| 剪辑 | **剪映** |
| 配乐 | **Artlist.io**（版权音乐） |

---

## 致谢

**Mx-Shell** —— 原始材料的作者。
他的话：
> 我把我的提示词分享给各位，按照我写的这些模版，
> 大家可以自己发挥自己的想象力去创作。
> 群里有好几个兄弟用我的模版自己编写出来的我看了真的非常不错，
> 大家也可以多交流，互相学习。

**PJ Ace（@PJaccetturo）** —— 好莱坞导演，最初点赞《丧尸清道夫》让它出圈。

详见 [来源与致谢](./credits.zh.md)。

---

## 投稿

路线图是收录更多 AI 短片创作者的方法，用同一套结构整理。欢迎投稿新提示词、模板、修正和翻译改进 —— 投稿模板与规则见 [CONTRIBUTING.md](./CONTRIBUTING.md)（须有公开来源、给原作者署名）。

用这套方法做了东西？会展示在 [作品墙](./showcase.md)。

---

## 关注作者

<p>
  <img src="docs/assets/qr-wechat.jpg" width="168" alt="微信公众号 AI 不止语">
  &nbsp;&nbsp;
  <img src="docs/assets/qr-douyin.jpg" width="168" alt="抖音 AI 不止语">
</p>

微信公众号「**AI 不止语**」 · 抖音 **@AI不止语**（AIBZY） · [X @jnMetaCode](https://x.com/jnMetaCode) · [aiOlaOla — 免费学 AI 编程](https://aiolaola.com/)

🌐 在线提示词库 → **[prompts.aiolaola.com](https://prompts.aiolaola.com)**

---

## License（双重许可）

- **jnMetaCode 原创工作**（方法论 / FAQ / 模板 / Skill / 元数据）—— **[MIT License](./LICENSE)**，免费使用包括商业用途，保留版权声明即可
- **Mx-Shell 原创内容**（原始提示词原文 / 直播 + 文档原文引用）—— **版权归 Mx-Shell 所有**，仅作学习参考归档，来源是他本人公开分享的粉丝群文档与抖音直播；商业使用须联系本人

完整许可见 [LICENSE](./LICENSE)（MIT 标准） + [NOTICE.zh](./NOTICE.zh)（双重许可细节）。归属说明见 [credits.zh.md](./credits.zh.md)。

---

## 一句话

> "我说白了，对于创作来说，设备不是重要的。想法才是最重要的。"
> —— Mx-Shell，2026 年 5 月直播
