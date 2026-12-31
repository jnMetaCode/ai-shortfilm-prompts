# ai-shortfilm-prompts

**[中文](./README.zh.md) · [日本語版・導入ガイド](./README.ja.md) · [日本語でプロンプトを作る](https://prompts.aiolaola.com/ja/)**

> 🌐 **Browse the prompt library online → [prompts.aiolaola.com](https://prompts.aiolaola.com)** — view any template/case and copy it with one click, no install.
> 🎥 **Want the prompt rendered into a finished film?** → [OpenShorts](https://os.aiolaola.com/en/) (same author): story → 3-shot AI mini-drama, cost quoted per shot before you spend, $0 on-device draft tier.
> 🧩 **Or skip straight to the [prompt builder](https://prompts.aiolaola.com/en/build.html)** — pick one of 21 genres, fill a few blanks, get the full multi-shot prompt + negative prompt. No Claude Code needed.

> 📖 **免费配套学习** → [从零学会 AI 编程](https://aiolaola.com/?utm_source=github&utm_campaign=shortfilm)（182 节）＋ [从零构建 AI 智能体](https://aiolaola.com/course/ai-agent?utm_source=github&utm_campaign=shortfilm)（40 节）（站上共 13 门课、648 节，**全部 ¥0**——另有 AI 绘画 / 写小说 / 漫剧 / 量化 / DeepSeek / 深度专注 等）
> 🌍 Free companion courses in [English](https://aiolaola.com/en?utm_source=github&utm_campaign=shortfilm) · [日本語](https://aiolaola.com/ja?utm_source=github&utm_campaign=shortfilm) · [Español](https://aiolaola.com/es?utm_source=github&utm_campaign=shortfilm) · [한국어](https://aiolaola.com/ko?utm_source=github&utm_campaign=shortfilm) · [繁體中文](https://aiolaola.com/zh-Hant?utm_source=github&utm_campaign=shortfilm)
> 🎬 **New — before you use these templates** → [AI 漫剧实战·第一部：能不能做](https://aiolaola.com/course/ai-comic-drama?utm_source=github&utm_campaign=shortfilm) — a free 35-lesson course (Chinese) on the four gates you should clear *before* generating: platform compliance & registration tiers, what six tool ToS actually let you sell, real cost per usable second, and spec-first storyboarding. First 12 lessons need no login.

**Start with an idea, a script or a template.** The local idea worksheet drafts a nine-second sequence in three shots. Sync, approve cast details and review the selected shot. A revision to dialogue flags captions made from the original lines. In a storyboard ZIP, `prompt.txt` contains the shot prompts and `template.txt` keeps the separate editor draft. [Try a watch revision](./docs/en/build.html?g=product-commercial&study=product-commercial#versions) and log your own take and cost.

[Try The Old Ticket in two episodes](./docs/en/build.html?g=micro-drama&demo=episodes#screenplay) · Use ## followed by a title. Long scripts split at scene breaks when possible, with up to 64 shots per project. Load episode JSON files on Home to check continuity and review progress.

**Series handoff.** Check loaded episodes for missing shots, pending reviews, caption issues and continuity changes. Preview profile differences before choosing which episodes to update. Track spending and failed attempts by unit and estimate one more attempt per unapproved shot.

**Recover, compare and preview.** On Home, recover a local series, switch between its two latest snapshots, or preview stills and captions across episodes. Merge edits, choose “Package merged snapshots” and open the extracted `index.html` for prompts, references, subtitles and handoff checks.

[Try the three-shot watch board](./docs/en/build.html?g=product-commercial&demo=director#storyboard) · Attach local videos per shot or by number in the clip playlist. Search script lines and check speech length, repeated actions and entrances. Save named angles and outfit variants in the reference library.

[See the watch rough cut](./docs/en/watch.html#watch-cut-study) · Attach every clip and open Rough cut and cast review in the playlist. Confirm to include original files and metadata in a separate ZIP. Extract it and run the local renderer with Python 3.9+, FFmpeg and ffprobe for an MP4, retimed captions and three review frames per shot. Burn-in also requires pango-view. Step through A/B clips at the selected frame rate.

[Open the project dashboard](./docs/en/build.html) · Track five milestones and move between the script, cast, storyboard, prompt, review and comparison. Undo and redo stay separate for each genre. Local autosave is on by default when browser storage is available. Choose a recovery copy on the dashboard after reopening. Export JSON for a portable backup. Video files stay separate.

[Find six issues at the station](./docs/en/build.html?g=micro-drama&demo=preflight) · Open Preflight and check the coat, umbrella, camera motion, opening state, subtitle and placeholder in shot 02. Each finding opens its field. The project ZIP includes the same findings in `checks.txt`.

[Queue the three watch shots](./docs/en/build.html?g=product-commercial&demo=watch#home) · Log tasks locally, record provider IDs, costs and progress, then inspect each return and archive it as a take. Search the asset library by clothing or props and resolve name conflicts with a shot-specific copy. The editor does not submit jobs to external models.

**Costs and failures.** Keep the failed prompt, cost and reason before retrying with the current shot. Review recorded costs by shot, model and unit, or export CSV. In the [night shop exercise](./docs/en/watch.html#store), distinguish two published clips from a retry documented only in the review log.

[Try the watch review queue](./docs/en/build.html?g=product-commercial&demo=inspection) · Open shot 02 and choose Revise from a marker and queue. Check the crown at 1.250 s, edit the action or framing and preview the prompt. Submit and receive the clip manually. Archive the return to compare both takes, lock the playback offset and see cost differences in matching units.

Search the Lessons library on the storyboard. After marking a rework resolved, record what worked and what you observed. Add editing advice to a shot checklist. For rerendered prompts, preview and adapt the corresponding field. Import or export the library separately.

Open Lesson outcomes to see uses, success rates and estimated savings by lesson and actual model. Assess checklists and direct edits manually. Rework tasks created from a lesson track linked retry costs and the final issue decision. Sync project results to the local library only when you choose.

[Try suggestions for this shot](./docs/en/build.html?g=product-commercial&demo=inspection&recommend=demo). Compare the two methods for DEMO A, sort by mean cost in CNY, then switch to DEMO B. Back on your shot, a lesson needs at least three conclusive uses for the same issue and use type, with a majority of successes. Review the original evidence before applying it.

[Try the production review](./docs/en/build.html?g=product-commercial&demo=inspection&recap=demo). On the project home page, review failures by shot, rework and retry charges by model, and suggested checks for your next film. Expand shot history to trace charges. Export the review separately or find `quality.txt` in the project ZIP.

[Estimate your next film’s costs](./docs/en/build.html?portfolio=demo#home). In Compare projects, add same-language project JSON files or a snapshot of your current work. Filter by genre to compare task failures, review pass rates and cost per returned clip including failed attempts. Check recurring issues before the next shoot. The list lasts only for this page session.

Open Plan the next shoot in Compare projects. Read the current storyboard, inspect the trial order, and adjust each model and its estimated cost. Approved shots, existing tasks and pending reviews are listed separately. Exporting the plan creates no generation tasks.

[Find an issue in the footage](./docs/en/watch.html#problems) · Jump to unclear motion, misplaced props or a framing change. Practice manual review on a silent clip, or use the shot picker and half-speed controls on mobile. The project ZIP includes a summary of selected takes when take history exists.

**Keep up to 20 takes per shot.** Save prompts, timed review notes, settings and costs, then compare two takes or mark a pick. A changed reference flags linked approvals for review. Exchange three consecutive shots with OpenShorts using local JSON backups. Returned text becomes new takes. Store clips separately.

**Revisit markers.** In the watch exercise, open shot 02 and choose “Revisit markers” to inspect the crown at 1.25 s in the source clip. Reselect and confirm your own clips when reopening them. Editing the summary leaves the original markers intact. Recheck takes after reference, shot order or caption changes. The project ZIP lists selected markers in `markers.txt` and estimates timeline positions only for matching cuts and in-range markers.

[Open the storyboard](https://prompts.aiolaola.com/en/build.html#storyboard) · [Compare A/B takes](https://prompts.aiolaola.com/en/build.html#versions) · [Watch both night shop cuts](https://prompts.aiolaola.com/en/watch.html#store)

[Start with a script · The Old Ticket](https://prompts.aiolaola.com/en/build.html?g=micro-drama&demo=script#screenplay). Sync two scenes to three shots, edit a line and sync again. Keep the inserted IDs to preserve board edits and order. Save cast and locations in a local library for reuse across projects.

[Try the two-character drama](https://prompts.aiolaola.com/en/build.html?g=micro-drama&demo=cast#storyboard). Edit the shared wardrobe or props, drag cards to reorder shots and drag their right edges to change timing. Choose a Seedance, Kling or Veo writing layout. **Export project ZIP** includes a browsable shot list, thumbnails, review notes and editable JSON. Keep the original media separately.

[Preview transitions and captions](./docs/en/build.html?g=product-commercial&demo=director#storyboard) · Choose **Play from start** for a silent 4.5 s exercise using existing stills. Select a thumbnail to edit a shot and drag the caption sliders to set in and out points. Export SRT separately or with the project ZIP.

[Play the 4.5 s watch storyboard](https://prompts.aiolaola.com/en/build.html?g=product-commercial&demo=watch#storyboard). These stills from a previous shoot are retimed for practice. Attach opening and closing frames, reuse a previous ending and check cast and location references. Print the illustrated shot list. Drafts and JSON include resized images unless you choose **JSON without images**.

Fill a template, then import its beats. Check the cast, location and state at each cut. Untimed blocks start at four seconds. Capture a shot in A, revise it and capture B. Save the text with your project and keep the two clips separately.

**[▶ Six shot studies and two alternate takes](https://prompts.aiolaola.com/en/watch.html)**

<p>
  <a href="./docs/assets/demo/awakening.webm"><img src="./docs/assets/demo/awakening.jpg" width="62%" alt="Scavenger Awakening · 15 s"></a>
  <a href="./docs/assets/demo/companion.webm"><img src="./docs/assets/demo/companion.jpg" width="22.6%" alt="The One Who Stayed · 3 shots"></a>
</p>

[Scavenger Awakening · 15 s](./docs/assets/demo/awakening.webm) · [Prompt](./assets/demo-prompt.md)　/　[The One Who Stayed · 3 shots](./docs/assets/demo/companion.webm) · [Shot excerpts](./assets/companion-shots.md)

[Review your own take](https://prompts.aiolaola.com/en/build.html#review) · Choose a genre, open a local video and record the exact prompt. Pause to mark a moment, describe the result and write down one change to try. Save a draft or export JSON to revisit your notes. Keep the video separately.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/jnMetaCode/ai-shortfilm-prompts?style=social)](https://github.com/jnMetaCode/ai-shortfilm-prompts)
[![X Post](https://img.shields.io/badge/read_the_thread-@aibuzhiyu-1DA1F2?logo=x)](https://x.com/aibuzhiyu/status/2056426660577288645)
[![Plugin](https://img.shields.io/badge/Claude_Code-plugin_install-blueviolet)](#install-claude-code)

> **A Claude Code Skill that turns any idea into a cinematic, model-ready
> video prompt** — for Sora · Kling · Veo · Seedance. 21 genre templates,
> a 5-stage structure, eval-tested. Distilled from
> **[*Zombie Scavenger*](https://x.com/aibuzhiyu/status/2056426660577288645)**
> by Mx-Shell — the AI short Hollywood director PJ Ace called
> *"one of the best short films I've seen in years."*

> ⚡ **Quick start:** [one-page cheat sheet](./cheatsheet.md) ·
> [failure→fix gallery](./cases.md)

<p align="center">
  <a href="https://prompts.aiolaola.com/en/build.html">
    <img src="./assets/builder-preview.png" width="760" alt="No-install prompt builder — pick one of 21 genres, fill blanks, get the full multi-shot prompt + negative prompt">
  </a>
  <br><sub>🧩 The no-install <a href="https://prompts.aiolaola.com/en/build.html">prompt builder</a> — 21 genres · full multi-shot output · negative prompt included · save local drafts · export JSON or text</sub>
</p>

---

## 🎬 The tweet that started it all

> *"This is one of the best short films I've seen in years.*
> *Very soon, we'll stop calling it 'AI film' and just call it film."*
>
> *Film name: Zombie Scavenger by MX-Shell.*
>
> — **PJ Ace** ([@PJaccetturo](https://x.com/PJaccetturo)),
> [May 10, 2026](https://x.com/aibuzhiyu/status/2056426660577288645)

| 13.4M views | 82K likes | 7.4K reposts | 39K bookmarks | 2.3K replies |
|---|---|---|---|---|

<sub>Stats are from PJ Ace's original tweet ([@PJaccetturo](https://x.com/PJaccetturo), May 10, 2026), as of mid-May 2026.</sub>

This repository is **the complete workflow behind that film**, made
available because Mx-Shell himself published his prompt collection
documents and walked through his entire method on a public Douyin
livestream.

---

## ⚡ The single-line magic prompt (try it tonight)

Copy this into Sora / Seedance / Kling / Veo. Replace `{{...}}`:

```
Anamorphic widescreen cinematic. Simulated IMAX film camera +
Panavision C-series lens (35mm focal, f/4 aperture). Handheld
shot — extremely subtle, breath-like camera float throughout.
{{your scene description}}.
No score. Production audio only.
```

**Why this works**: real camera bodies + "breath-like float" anchor
the AI to actual film aesthetics — not the vague "cinematic feel"
keyword everyone else uses. Full breakdown in
[methodology.md](./methodology.md).

---

## ❌ vs ✅ — what the method actually changes

Same idea: *a female mech warrior raises an energy shield in a thunderstorm.*

**❌ The naive prompt** (what most people write):

```
Epic cinematic shot of a beautiful female mech warrior activating a
stunning energy shield in the rain. Highly detailed, 4K, photorealistic,
movie-quality, dramatic lighting.
```

Vague praise — *epic / stunning / 4K / movie-quality* — gives the model
nothing concrete to anchor to. You get generic game-CG output.

**✅ With the 5-stage method** (excerpt):

```
Core theme: gritty hard sci-fi mech | rainy dock | battle-damage aesthetic | energy shield | post-apocalyptic live-action
Atmosphere: simulated IMAX film camera + Panavision C-series (35mm, f/4). Low-saturation teal base, film grain.
Camera: handheld — extremely subtle, breath-like float throughout.
9–12s: hexagonal energy cells light up unevenly, some flicker as if faulty; rain bends around a 2m dome.
Ending: no dialogue, no light burst — just rain vaporizing on the shield, a lightning flash across the dock.
```

Real camera/lens names + physical reactions + battle damage + an empty
ending = visceral realism. Full sample with the 10-item self-check:
[examples/02-skill-output-sample.md](./skills/shortfilm-prompt/examples/02-skill-output-sample.md).

---

## The story

May 2026. A 29-year-old vocational-school graduate from rural Yunnan,
China — handle **Mx-Shell** — used **10 days** and ~20,000 RMB of
cloud credits to make a 3-minute AI short called *Zombie Scavenger*:
an atomic-punk robot wanders into a beachfront villa after a zombie
apocalypse, meets a confused ostrich, and starts dancing
1980s-style breakdance moves while kicking a zombie's head across
the floor.

> On the cost: the widely-quoted "3,000 RMB" figure came from Mx-Shell
> himself, but on livestream he later revised it to "tens of thousands /
> 20k+." The real spend was likely well above 3,000 — still far below a
> comparable live-action shoot.

Hollywood director **PJ Ace (@PJaccetturo)** retweeted the film,
calling it *"one of the best short films I've seen in years"* and started a
search for the author.

A few weeks later Mx-Shell went on a Douyin livestream and **gave
away his entire workflow** — the prompts, the camera language, the
failure modes, the reroll counts.

This repo is the result of digesting 130,000 characters of his
materials into a structured, reusable system.

---

## What's in here

```
ai-shortfilm-prompts/
├── README.md              You're here. English entry point.
├── README.zh.md           Chinese version.
├── cheatsheet.md          One-page cheat sheet (the whole method at a glance).
├── cheatsheet.zh.md       Chinese version.
├── cases.md               Failure→fix gallery: common bad output and the fix.
├── cases.zh.md            Chinese version.
├── methodology.md         The 5-stage prompt structure, explained.
├── methodology.zh.md      Chinese version.
├── faq.md                 Q&A: tools, failures, costs, edge cases.
├── faq.zh.md              Chinese version.
├── credits.md             Sources & attribution.
├── credits.zh.md          Chinese version.
├── showcase.md            Things people made with the method.
├── CONTRIBUTING.md        Submission template & rules for new prompts.
├── LICENSE                MIT (this work)
├── NOTICE                 Attribution + Mx-Shell ARR details (dual-licensing)
│
├── prompts/                Mx-Shell's complete original prompts.
│                           Body kept in Chinese (his authorial
│                           voice), with English header on each file.
│   ├── README.md           Index of all prompt archives
│   ├── index.json          Machine-readable index of every prompt
│   ├── zombie-scavenger.md             *Zombie Scavenger*
│   ├── kamen-rider-transformations.md   Kamen Rider transformation × 6 (5 riders + flight)
│   ├── kaisa-transformation.md       LoL Kai'Sa transformation × 3 versions
│   ├── pacific-rim-gundam.md         Pacific Rim + Gundam mech-drop
│   ├── cyber-wuxia.md                Shaw Brothers + steampunk wuxia template
│   └── metal-gear-charge-combat.md   Weapon-charge + combat composite
│
├── templates/              IP-stripped generalized templates (EN + .zh.md siblings).
│                           Authored by jnMetaCode based on Mx-Shell's structure.
│   ├── 15s-transformation.md         15-second transformation
│   ├── multi-shot-narrative.md       Multi-shot edited narrative
│   ├── atmosphere-prefabs.md         8 reusable atmosphere/look prefabs
│   ├── negative-prompts.md           Reusable negative-prompt prefab (per-model)
│   ├── genre-camera-sop.md           Camera-movement SOP for 5 film genres
│   ├── camera-move-library.md        50 camera moves in 5 technique modules
│   ├── pet-lifetime-narrative.md     Worked example: pet × family emotional narrative
│   ├── family-recipe-farewell.md     Worked example: a mother's recipe handed down
│   ├── elderly-cat-companion.md      Worked example: grandmother & cat, empty-nest
│   ├── product-commercial.md         Worked example: beat-driven product hero ad
│   ├── food-asmr.md                  Worked example: food ASMR / native synced audio
│   ├── animal-vlog.md                Worked example: talking-animal selfie vlog
│   ├── movie-trailer.md              Worked example: escalating teaser trailer
│   ├── cyberpunk-city.md             Worked example: atmospheric neon-city roam
│   ├── claymation.md                 Worked example: 12fps stop-motion / claymation
│   ├── nature-timelapse.md           Worked example: landscape timelapse, locked grade
│   ├── found-footage-horror.md       Worked example: CCTV / security-cam dread
│   ├── anime-to-real.md              Worked example: 2D character → live-action
│   ├── music-video.md                Worked example: beat-synced performance MV
│   ├── sports-slowmo.md              Worked example: high-speed slow-motion sports
│   ├── fashion-film.md               Worked example: editorial fashion film
│   ├── travel-vlog.md                Worked example: travel vlog, sense of place
│   ├── drone-fpv.md                  Worked example: FPV/aerial continuous flight
│   ├── micro-drama.md                Worked example: vertical short-drama (hook+cliffhanger)
│   ├── sci-fi-space.md               Worked example: hard sci-fi space / zero-G
│   ├── car-commercial.md             Worked example: automotive commercial
│   └── dance.md                      Worked example: continuous-motion dance film
│
├── assets/                 Diagrams + the README hero-demo prompt.
│   ├── demo-prompt.md       Copy-paste 15s prompt the Skill wrote (hero slot)
│   └── 5-stage-structure.svg  The structure diagram
│
├── skills/shortfilm-prompt/   Claude Code Skill
│   ├── SKILL.md            How Claude should generate prompts (7 hard rules + 11-item checklist)
│   ├── TESTING.md          How to run rigorous skill tests in another Claude window
│   └── examples/           4 test cases (5 files) with expected outputs
│
└── .claude-plugin/         Plugin metadata (plugin.json + marketplace.json)
```

---

## TL;DR — The 5-stage prompt structure

<p align="center">
  <img src="./assets/5-stage-structure.svg" alt="The 5-stage prompt structure" width="660">
</p>

Every Mx-Shell video prompt follows the same skeleton. The order matters:

```
1. Core theme            ← 3-6 style tags separated by |
2. Character & scene     ← Face / clothing / environment
3. Atmosphere & quality  ← Visual base / color tone / style core
4. Camera rules          ← Single-shot or multi-shot / angle / breathing
5. Storyboard            ← Per-second OR per-shot breakdown
```

### Three counter-intuitive rules

1. **Specify real camera + lens models.**
   Don't write *"cinematic feel"*. Write
   *"simulated IMAX film camera, Panavision C-series lens, 35mm focal,
   f/4 aperture."* AI training data binds those exact strings to real
   movie aesthetics.

2. **Describe imperfections.**
   *"Battle-damaged armor, paint worn off, oil in the joints, minor
   facial blemishes preserved."* Perfection looks fake. The visceral
   realism comes from the flaws.

3. **Leave the ending empty.**
   *"No dialogue. No explosion. No blinding light.
   Just a figure standing in the smoke, a meteor crossing the sky."*

Full methodology in [methodology.md](./methodology.md).

---

## Install (Claude Code)

### Option 1 — Plugin Marketplace ⭐ (one-line install)

```
/plugin marketplace add jnMetaCode/ai-shortfilm-prompts
/plugin install ai-shortfilm-prompts@ai-shortfilm-prompts
```

Then in Claude Code:

```
/ai-shortfilm-prompts:shortfilm-prompt  Help me write a 15-second prompt for a
                                        robot transformation, green color palette,
                                        energy core in the belt buckle,
                                        post-apocalyptic jungle background
```

### Option 2 — Try it inside this repo

```bash
git clone https://github.com/jnMetaCode/ai-shortfilm-prompts.git
cd ai-shortfilm-prompts
claude --plugin-dir .   # then: /ai-shortfilm-prompts:shortfilm-prompt
```

### Option 3 — Make it available globally (manual copy)

```bash
mkdir -p ~/.claude/skills
cp -r ai-shortfilm-prompts/skills/shortfilm-prompt \
      ~/.claude/skills/
```

### Option 4 — As a submodule in your own project

```bash
git submodule add https://github.com/jnMetaCode/ai-shortfilm-prompts.git \
                  vendor/ai-shortfilm-prompts
claude --plugin-dir vendor/ai-shortfilm-prompts   # loads the plugin + skill
```

The Skill walks through the 5-stage structure, runs an 11-item self-check,
and warns you about IP names that may be blocked by Seedance 2.0.

---

## Compatible video models

The 5-stage structure is **model-agnostic**. Here's how the major 2026
engines compare — single-shot ceiling, negative-prompt support, IP filter,
preferred prompt language, and the one gotcha that trips people up:

| Model | Max single shot | Negative prompt | IP filter | Lang | Notes / gotcha |
|---|---|---|---|---|---|
| **[Seedance 2.0](https://dreamina.onelink.me/yKT4/dw7oxbdd)** (Doubao / Jimeng / [Xiaoyunque](https://xiaoyunque.jianying.com/s/ufhQBHB9CHg/), ByteDance) — *Mx-Shell's primary engine* | ~10–15s — but the **Doubao app is locked to 5s/10s preset buttons**; the full 4–15s range only on Jimeng/Dreamina web + VolcEngine console | Partial — no reliable dedicated field in the consumer app; negate by describing what you *do* want | Strict — domestic platforms aggressively reject named celebrities + branded IP | Either (ZH native, EN works) | Duration depends entirely on the front-end. Don't promise 15s if the user is on the Doubao app. Native synced audio-video is its standout strength. |
| **[Veo 3 / 3.1](https://deepmind.google/models/veo/)** (Google) | 8s per clip (4/6/8s); Extend adds 7s hops up to ~148s, but quality degrades after 4–5 extensions | Yes — dedicated field. List unwanted elements as plain nouns (`extra limbs, glitch morphs`); **no `no`/`don't` command phrasing** | Strict — rejects public figures, brands, voice/likeness; scans prompt *and* frames | EN | The negative field wants descriptive phrases, not commands — `no rain` style instructions can backfire. Best-in-class native audio + realism. |
| **[Kling 2.x / 3.0](https://klingai-share.kuaishou.com/h5-app/invitation?code=6BCGZXWZRMA9)** (Kuaishou) | 2.5: 5–10s (Pro ~12s); **3.0: up to ~15s single-prompt** multi-shot | Yes — dedicated field. Use for stability artifacts (sliding feet, extra fingers, morphing), not generic "quality" words | Strict — a pre-gen banned-word filter rejects the **whole prompt** on one match; hypersensitive | Either (ZH native, EN strong; 3.0 multilingual dialogue) | The banned-word filter is notoriously over-sensitive — a benign body/contact word can block a clean prompt. Sanitize wording first. Excellent action/motion realism. |
| **[Hailuo / MiniMax](https://hailuoai.video/)** (02 / 2.3) | ~6–10s — 1080p caps ~6s, 768p extends ~10s | Yes — but vendor guidance says use sparingly, for specific artifacts not as a primary lever | Moderate — more permissive than Sora/Veo, still blocks named celebs + overt IP | Either (ZH native, EN solid) | Resolution and duration trade off — you can't get max of both. Pick the axis that matters per shot. Strong motion at low cost. |
| **[Wan 2.x](https://tongyi.aliyun.com/)** (Alibaba, open-source) | 2.2: ~3–8s @ 24–30fps; 2.5/2.6 extend ~10–15s by mode | Yes — robust field; defaults like `morphing, warping, face deformation, flickering` | Lenient — open-weights/self-hostable, so **no enforced filter when run locally** (hosted APIs may add their own) | Native ZH (both, but ZH-trained) | Leans Chinese — first/last-frame mode especially; EN-only prompts can underperform, add ZH for tricky shots. Self-hostable, full ComfyUI control, renders legible ZH/EN on-screen text. |
| **[Runway Gen-4 / 4.5](https://runwayml.com/)** | 5s or 10s per generation | **No — does NOT support negatives.** `avoid X / no X` can produce the opposite. Describe only what *should* appear | Strict — blocks celebs, real people, copyrighted characters/brands | EN | Negative prompts are actively harmful here — `no distorted hands` can summon distorted hands. The single biggest mistake when porting prompts. Director-grade camera control + mature pro pipeline. |
| **[Pika](https://pika.art/)** (2.2 / 2.5) | Standard + Pikascenes: 5s or 10s; **Pikaframes (keyframe) up to ~25s** | Partial — 2.5 supports negatives (`no morphing, no extra limbs`); 2.2 unclear, verify in-app | Moderate — blocks overt celebs/IP, generally more relaxed than Sora/Veo | EN | Only the Pikaframes keyframe path reaches ~25s — ordinary text/image-to-video is still 5s/10s. Fast, effects/transition-driven, great for stylized short-form. |
| **[Sora 2 / 2 Pro](https://sora.com/)** (OpenAI) | Up to ~25s continuous single-pass on Sora 2 Pro (standard tier shorter) | No dedicated field — negate in-prompt with guardrails like `original characters only, no logos or text` | Strict — triple-layer moderation; blocks named IP **and visual lookalikes** even without the name | EN | The filter catches *descriptions*, not just names — `a spiky-haired ninja in an orange jumpsuit` still trips it (matches Naruto). Avoid recognizable trait-bundles, not only proper nouns. Leading prompt comprehension + world coherence. |

<sub>Durations and negative-prompt mechanics for Veo 3.1, Runway Gen-4, Kling,
Wan, and Sora are consistent across multiple 2026 vendor/help-doc sources;
Seedance 2.0 and Hailuo figures lean on third-party guides (treat `~` as
approximate). "Veo ~148s", "Sora/Pika ~25s" come from extension/keyframe
features, **not** plain single-shot generation. IP-filter "strictness" labels
are qualitative.</sub>

<sub>Tool names link to their sign-up pages; Xiaoyunque / Jimeng / Kling are invite links (both sides get free credits).</sub>

> 🎥 **Prompt written — now want the film?** [OpenShorts](https://os.aiolaola.com/en/) (same author) turns a story into a
> 3-shot AI mini-drama with Seedance / MiniMax-H3 / Sora / Kling, quotes the cost per shot **before** spending, and has a
> $0 on-device draft tier (MiniMax-H3 GGUF via stable-diffusion.cpp):
>
> ```bash
> npx openshorts drama --plan -i story="<your story>"        # price every shot first
> npx openshorts drama        -i story="<your story>"        # then render
> ```
> Repo: https://github.com/jnMetaCode/openshorts

---

## Sister projects (by the same author)

This is the video-prompt sibling of the AI-coding ecosystem maintained
by [@jnMetaCode](https://github.com/jnMetaCode):

- [superpowers-zh](https://github.com/jnMetaCode/superpowers-zh) — Chinese-enhanced edition of `obra/superpowers` (TDD / debug / git workflow skills)
- [agency-agents-zh](https://github.com/jnMetaCode/agency-agents-zh) — 277 plug-and-play AI expert personas
- [agency-orchestrator](https://github.com/jnMetaCode/agency-orchestrator) — Multi-agent collaboration orchestrator
- [ai-coding-guide](https://github.com/jnMetaCode/ai-coding-guide) — 66 Claude Code tips
- [shellward](https://github.com/jnMetaCode/shellward) — AI Agent security middleware
- [openshorts](https://github.com/jnMetaCode/openshorts) — Local-first short-video pipeline: topic in, finished video out (first one costs $0, no API key)
- [ai-coding-trilogy](https://github.com/jnMetaCode/ai-coding-trilogy) — AI coding three-volume book
- [AI 漫剧实战·第一部](https://aiolaola.com/course/ai-comic-drama?utm_source=github&utm_campaign=shortfilm) — Free course (zh): compliance, tool ToS, real costs & spec-first storyboarding for AI short drama — the judgment layer these templates sit on top of

All projects share the same `SKILL.md` format. The video skill stacks
freely with any of them.

---

## Contributing

The roadmap is to collect more AI-shortfilm creators' methods, structured the
same way. New prompts, templates, fixes, and translations are welcome — see
[CONTRIBUTING.md](./CONTRIBUTING.md) for the submission template and rules
(public source required, credit the original creator).

Made something with the method? It goes on the [showcase](./showcase.md).

---

## Follow · 关注作者

<p>
  <img src="docs/assets/qr-wechat.jpg" width="168" alt="WeChat 公众号 AI 不止语">
  &nbsp;&nbsp;
  <img src="docs/assets/qr-douyin.jpg" width="168" alt="抖音 AI 不止语">
</p>

微信公众号「**AI 不止语**」 · 抖音 **@AI不止语**（AIBZY） · [X @jnMetaCode](https://x.com/jnMetaCode) · [aiOlaOla — 免费学 AI 编程](https://aiolaola.com/?utm_source=github&utm_campaign=shortfilm)

🌐 Live prompt library → **[prompts.aiolaola.com](https://prompts.aiolaola.com)**

---

## License

**[MIT License](./LICENSE)** for everything authored by jnMetaCode
(methodology, FAQ, templates, Skill, metadata). Free for any use
including commercial — just keep the copyright notice.

Mx-Shell's original prompts and document excerpts — sourced from his
fan-group documents and public Douyin livestream that he himself
distributed — remain **© Mx-Shell, all rights reserved**. Archived here
for educational reference; commercial use requires contacting Mx-Shell
directly. Full dual-licensing details: [NOTICE](./NOTICE) ·
attribution: [credits.md](./credits.md).

---

## A line worth remembering

> *"For creation, the equipment is not what matters.
> The idea is what matters."*
> — Mx-Shell, May 12, 2026 livestream
