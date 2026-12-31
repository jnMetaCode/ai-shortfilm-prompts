# Showcase · 作品展示墙

Films and shots made with the 5-stage method. This wall grows with the
library — **made something with it? [Submit it](./CONTRIBUTING.md).**

> 用 5 段式方法做出来的片子和镜头。这面墙会随库一起长大 ——
> **你用它做了东西？[来投稿](./CONTRIBUTING.md)。**

---

## Watch the results · 看成片 · 生成映像を比較

[中文](https://prompts.aiolaola.com/watch.html) · [English](https://prompts.aiolaola.com/en/watch.html) · [日本語](https://prompts.aiolaola.com/ja/watch.html)

| Film · 作品 | Input · 原稿 | Look for · 留意 |
|---|---|---|
| [Scavenger Awakening · 拾荒者苏醒](./docs/assets/demo/awakening.webm) | [15 s prompt](./assets/demo-prompt.md) | At 8.5 s the lens is already green. 镜片比原稿早亮。 |
| [The One Who Stayed · 留下来的那个](./docs/assets/demo/companion.webm) | [3 shot excerpts](./assets/companion-shots.md) · [7 shot template](./templates/elderly-cat-companion.md) | At 3.8 s the face leaves the frame. 奶奶起身时头部出了画。 |
| [Mechanical watch · 腕表广告](./docs/assets/demo/product-commercial.webm) | [4 beats](./templates/product-commercial.md) | Finger reaches the crown, rotation unclear. 表冠上链看不清。 |
| [Canyon · 旅行航拍](./docs/assets/demo/drone-fpv.webm) | [FPV](./templates/drone-fpv.md) | The river appears early. 河道过早露出。 |
| [Growing up · 萌宠成长](./docs/assets/demo/pet-lifetime-narrative.webm) | [7 shots](./templates/pet-lifetime-narrative.md) | A brief grey muzzle makes identity hard to check. 跨年龄的项圈细节难核对。 |
| [Resignation · 办公室短剧](./docs/assets/demo/micro-drama.webm) | [3 beats](./templates/micro-drama.md) | Missing reaction. 有反打，没切回女子的表情。 |
| Night shop · 便利店 [A](./docs/assets/demo/store-local-draft-q2.webm) / [B](./docs/assets/demo/store-cloud-agnes.webm) | [OpenShorts](https://github.com/jnMetaCode/openshorts/tree/e940fc320396e7a171138844ddb0767a2e2946a7/docs/cases/drama-convenience-store) | Compare both at 85%. A omits the older man. 模型、时长和画幅不同，无法单独判断改词效果。 |

The four MiniMax-H3 clips come from [agency-orchestrator](https://github.com/jnMetaCode/agency-orchestrator/tree/18607c87c857f9ccb9ad404d21d657f59fa1c124/website/public/video-previews). The [Chinese inputs](./assets/h3-preview-inputs.json) were reconstructed using the archived templates and [generation script](https://github.com/jnMetaCode/agency-orchestrator/blob/18607c87c857f9ccb9ad404d21d657f59fa1c124/scripts/gen-video-previews.mjs). These are four-second requests at 768P, 16:9. The previews run for 4.46 seconds.

四条 MiniMax-H3 预览均为历史生成。中文示例按归档脚本填入变量，还原文本与实际请求可能有出入。三镜练习与改写建议尚未实测。

Silent, compressed previews of existing AI footage. The first clip comes from jnMetaCode’s demo. The second comes from the [OpenShorts production record](https://github.com/jnMetaCode/openshorts/tree/0aac1fa8141c1df7e764d0ab57f7f97a3fc414ac/docs/cases/drama-grandma-cat).
视频与封面截帧用于展示现有生成结果，未重新生成。原素材与所用服务的条款仍适用。

---

## ⭐ The one that started it all · 起点之作

### Zombie Scavenger · 丧尸清道夫 — by Mx-Shell

An atom-punk robot wanders into a beachfront villa after a zombie
apocalypse, meets a confused ostrich, and breakdances 1980s-style while
kicking a zombie's head across the floor. 3 minutes, ~10 days of work.
Hollywood director PJ Ace called it *"one of the best short films I've
seen in years."*

> 原子朋克机器人在末日丧尸危机后闯进滨海别墅，遇到一只呆鸵鸟，跳着
> 1980 年代霹雳舞、把丧尸头颅踢飞过地板。3 分钟，约 10 天完成。好莱坞
> 导演 PJ Ace 评为"近年来最佳短片之一"。

- Prompt breakdown · 提示词拆解: [prompts/zombie-scavenger.md](./prompts/zombie-scavenger.md)
- The tweet · 推文: [x.com/aibuzhiyu](https://x.com/aibuzhiyu/status/2056426660577288645)

---

## 📂 Documented method breakdowns · 已收录的方法拆解

These are full prompt archives in this repo — study them, remix them.

> 以下是仓库里完整的提示词归档 —— 拿来学、拿来改。

| Work · 作品 | Type · 类型 | Breakdown · 拆解 |
|---|---|---|
| Kamen Rider transformations · 假面骑士变身 | Transformation × 6 variants | [prompts/kamen-rider-transformations.md](./prompts/kamen-rider-transformations.md) |
| Kai'Sa transformation · 卡莎变身 | Transformation × 3 versions | [prompts/kaisa-transformation.md](./prompts/kaisa-transformation.md) |
| Pacific Rim + Gundam · 环太平洋 + 高达 | Mech-drop + FPV | [prompts/pacific-rim-gundam.md](./prompts/pacific-rim-gundam.md) |
| Cyber-wuxia · 赛博江湖 | Shaw Bros + steampunk | [prompts/cyber-wuxia.md](./prompts/cyber-wuxia.md) |
| Weapon-charge + combat · 武器充能与打斗 | Multi-shot action | [prompts/metal-gear-charge-combat.md](./prompts/metal-gear-charge-combat.md) |

---

## 🙌 Add yours · 把你的加进来

Made a transformation / narrative short / combat shot with this method?
Open a [prompt submission](./CONTRIBUTING.md) with a link and a one-line
description. We feature community work here.

> 用这套方法做了变身 / 叙事短片 / 打斗镜头？按 [投稿指南](./CONTRIBUTING.md)
> 提一条，附链接 + 一句话说明。我们会把社区作品展示在这里。
