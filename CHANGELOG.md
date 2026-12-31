# Changelog

All notable changes to this project. This repo is a multilingual methodology
+ prompt library + Claude Code Skill for cinematic AI-video prompts.

## Unreleased

- Redesign the offline practice hub and searchable three-language template catalogues with local video previews. Add per-shot trial planning from the current storyboard and historical model results.

- Compare independent project snapshots locally. Filter by genre, exclude colliding task and provider IDs, distinguish returns from reviewed takes, estimate per-model budgets and export recurring issues by project and shot.

- Add a production review with per-shot failure counts, model-specific rework and retry spending, and next-project checks ranked by affected shots. Include a read-only exercise and a text report in project archives.

- Suggest up to three local lessons from preflight and selected take findings. Filter by actual model and use type, compare complete costs by unit, show exclusions and try a read-only simulation in three languages.

- Track confirmed lesson uses by shot and model. Report conclusive outcomes and estimated cost differences, include failed retries, and optionally sync deduplicated results to the local lessons library.

- Save resolved reworks in a searchable local lessons library. Separate editing evidence from regenerated prompt changes, preview a field on a new shot, and carry a checklist into review without changing model prompts.

- Revise one shot field from a saved marker and queue the change locally. Carry the source marker through failure, retry and receipt, record a separate issue decision, and compare the two takes with timed seeks, playback offset lock and same-unit cost differences.

- Export an opt-in local rough cut kit with original clips, synchronized subtitles, optional burn-in, and a cast review page with three frames per shot. Add timed A/B stepping and a three-language watch case study based on the rendered cut.

- Add searchable script notes on pacing, repeated actions, dialogue length and cast entrances. Keep named reference views with optional wardrobe overrides in the library. Play local shot videos in board or episode order, with proportional captions and an explicit distinction between planned and actual duration.

- Keep the latest two series snapshots in local recovery storage, compare changes and switch versions without replacing the open editor. Add a continuous silent storyboard preview and a delivery ZIP with an offline index, shot prompts, references and episode and combined subtitles.

- Preview character profile changes across episodes and selectively apply them in one download. Include delivery findings, per-episode costs, cross-episode duplicate checks and an optional retry estimate in series exports.

- Split long scripts into numbered episode projects, preserve cast and scene context, and check continuity and review progress across imported snapshots in all three languages.

- Preserve failed attempts on retry. Summarize costs by unit, shot and model, separate failed generations from review findings, and export cost CSV and failure notes. Add a trilingual night shop exercise grounded in the published retry log.

- Track local generation tasks per shot, export queued prompts with reference paths and archive received tasks with takes. Compare same-name assets before copying or replacing them. Preserve exercise query parameters on web entry.

- Link preflight findings to editable fields and include them in checks.txt. Review explicit color conflicts, camera phases, missing variables and caption edits in a trilingual station exercise.

- Bind reviews to a shot and its edit. Confirm reattached footage, revisit archived markers and export selected marker times with the project ZIP.

- Filter shots by review status, revisit a selected take, start a fresh inspection and export selected prompts and outstanding work in timeline order. Includes an annotated watch exercise.

- Inspect clips with a five-item manual checklist, optional duration and aspect checks, and a per-shot report in the project ZIP. Use mobile shot navigation and half-speed review, or open six timestamped practice clips from the problem index. Document the separate Night shop retry.

- Save up to 20 takes per shot, compare versions, flag changed references and include take history in the project ZIP. Exchange three-shot text backups with OpenShorts Drama and preview edits before appending them.

- Start with an idea, script or template. Keep shared directions in exported shots, approve cast details, review a selected shot and update linked captions without changing their timing.
- A storyboard ZIP now stores the shot prompts in `prompt.txt` and the independent editor text in `template.txt`. Editor-only exports keep their existing names.
- Compare six recorded cases with unrendered rewrites and log costs. Separate prompt and negative copying across both galleries. Verify static links and generated assets before deployment.

- Preview the whole storyboard with a thumbnail grid, cuts, dissolves and dips to black. Edit timed captions, fill empty shots from dialogue and export SRT separately or in the project ZIP. Includes a silent watch exercise in three languages.

- Add a project dashboard and six workspaces in Chinese, English and Japanese. Track progress, undo or redo per genre, and recover edits from separate local copies without replacing named drafts.

- Draft a screenplay, split action paragraphs and sync dialogue, sound and scene cues to shots. Stable IDs preserve manual edits and shot order across revisions.
- Reuse cast and location references through a local library with JSON transfer. Check changes in story time, lighting and prop state across cuts. Project ZIPs now include the script and a continuity report when available.

- Share appearance, wardrobe, props and images across shots. Try the two-character drama, reorder cards and drag their edges to retime the board.
- Choose a Seedance, Kling or Veo writing layout for shot prompts. Export a local ZIP with an offline gallery, editable project, prompts, thumbnail files and available review and comparison notes.

- Play a timed storyboard with local cast and location references, opening and closing stills and a built-in watch example. Capture frames from Take review, print an illustrated shot list or export a project without thumbnails.

- Review a local clip alongside the prompt used to generate it. Save timecoded observations and suggested changes with the draft or export a separate report.
- Build a storyboard from any editor template, reuse cast and location details, flag mismatched cuts and export a timed shot list.
- Compare two prompt snapshots, settings, notes and local videos. Save the text with the project and export a comparison report.
- Added unsaved draft reminders and protection against overwriting a different tab's edits.
- Chinese and English editors can fill blank fields from examples and flag unresolved placeholders. Prompt copying now includes the site credit only when selected.
- Fixed the unused time progression field in both landscape timelapse templates.

- Six case studies with 24 seekable frames and two alternate takes of a night shop scene. Commentary in Chinese, English and Japanese covers successes and missed directions.
- Save named drafts in the browser, reopen JSON projects and export text from all three editors.
- Japanese methodology, FAQ and multi-shot planning worksheet. Trilingual contribution guide, issue and PR templates.
- Japanese [setup guide](./README.ja.md), Japanese Skill instructions and
  a browser editor with 21 exercises, four duration presets and an offline
  [Japanese library](./docs/ja/library.html). The Japanese examples
  live under `templates/ja/` and use the same genre IDs as the English and
  Chinese builders. The machine-readable catalogue includes the exercises
  with `lang` set to `ja` and a separate `negative` field.
- Added a doorway camera exercise inspired by @yygmind’s proposal in #6.
  Fixed camera guidance now covers locked shots and stop motion.

## v0.5.0 — 2026-07-18

Library → product round: 21 genres, a real prompt builder, and a
consistency planner for multi-shot projects.

### Added
- **4 new genres** (bilingual, 5-stage worked examples) — library now at
  **21 genres**: vertical micro-drama, hard sci-fi space, car commercial,
  dance film.
- **`templates/project-planner.md`** (+`.zh`) — subject registry +
  atmosphere lock + shot list. The Skill now walks users through it before
  writing shot 1 of any 3+ shot piece (the biggest predictor of whether a
  multi-shot film drifts by shot 3–4). Wired into `SKILL.md`/`SKILL.zh.md`,
  cheat sheets, and eval cases.
- **Prompt builder v2** (`docs/build.html` + `/en/build.html`):
  - All **21 genres**, data extracted from `templates/` at build time
    (`docs/assets/builder-data.js` via `generate_pages.py`) — single source
    of truth, no more hand-written genre data.
  - Outputs the **full multi-shot prompt** (same content as the template
    library), not a skeleton; unfilled variables keep `{{...}}` placeholders.
  - Dedicated **negative-prompt box** with its own copy button.
  - **`?g=<slug>` deep links** — share a genre directly.
  - Copy appends a site attribution line.
- README (EN/中文): builder screenshot + updated pitch (21 genres, full
  multi-shot output).

### Fixed
- Unified the negative-prompt heading in `family-recipe-farewell.zh.md` /
  `elderly-cat-companion.zh.md`(「反向提示词」→「负面提示词」) so extraction
  and library terminology are consistent.
- `SKILL.zh.md` caught up with the project-planner rules added to `SKILL.md`.

## v0.4.0 — 2026-06-24

Big content + web round: from a few genres to a broad, searchable library.

### Added
- **14 new cinematic video-prompt genres** (bilingual EN/中文, 5-stage worked
  examples) — bringing the library to **17 genres**:
  product commercial, food ASMR, talking-animal vlog, movie trailer,
  cyberpunk city, claymation / stop-motion, nature timelapse,
  found-footage / CCTV horror, anime → live-action, music video,
  sports slow-motion, fashion film, travel vlog, drone / FPV.
- **Web showcase upgrade** (`docs/`, live at prompts.aiolaola.com):
  - Left-sidebar category layout (replaces top tabs).
  - **English mirror site** at `/en/` with bilingual `hreflang`.
  - **Static per-prompt pages (SSG)** via `scripts/generate_pages.py` —
    each prompt now renders into crawlable HTML with its own
    title/description/canonical/JSON-LD + copy button (62 pages).
  - `sitemap.xml` (65 URLs), `robots.txt`, JSON-LD (WebSite + HowTo),
    Open Graph cover image (`docs/assets/og-cover.png`).
  - Ecosystem nav links (aiOlaOla / AO / SP) with UTM attribution.
- Each genre teaches one distinct camera/technique lesson; SKILL template
  table and README kept in sync (EN + 中文).

### Fixed
- Viral-tab crash in the gallery (`render()` now handles non-section cats).
- Canonical / sitemap URLs aligned to Cloudflare's extensionless serving.
- `travel-vlog` intro montage-structure typo (`food` → `move`).

### Quality
- Multi-agent quality audit across all 17 genres (34 files): 7 hard rules,
  5-stage structure, EN/中文 parity, internal links, and IP-safety all pass.

## v0.3.1

- Skill files moved to `skills/shortfilm-prompt/` (plugin root) with a
  `.claude/skills/` symlink, fixing an empty marketplace install.

## v0.3.0

- Research-grounded upgrade: model table, machine-readable index, cheat
  sheet, negative-prompt prefab, failure-case gallery, dead-link CI.

## v0.2.0 · v0.1.0

- Initial methodology + prompt library + Claude Code Skill, built from
  Mx-Shell's *Zombie Scavenger* method.
