# Skill evals · Skill 自动评测

Automated quality check for the [`shortfilm-prompt`](../skills/shortfilm-prompt/SKILL.md)
skill. For each case in [`cases.json`](./cases.json) it generates a prompt, then has
an LLM judge score the output against the same 11-item self-check baked into the
skill. If any case scores below the threshold the run fails — so a careless edit to
`SKILL.md` can't silently regress prompt quality.

Complements the manual cross-window harness in
[`../skills/shortfilm-prompt/TESTING.md`](../skills/shortfilm-prompt/TESTING.md):
that one is a human spot-check, this one is scriptable.

> 这是 `shortfilm-prompt` 的自动质量检查：对每个用例生成提示词，再让 LLM 评审按
> 11 条自检打分，低于阈值就失败。改 `SKILL.md` 时若把质量改回退了会被拦住。

## Two backends · 两种后端

| Backend | How | Key? |
|---|---|---|
| **`cli`** (default) | Shells out to your local **`claude` CLI** and invokes the **real** skill headless: `claude -p --plugin-dir <repo> "/ai-shortfilm-prompts:shortfilm-prompt …"`. Tests the actual installed skill end-to-end. | **No** — uses the CLI's own auth |
| `api` | `anthropic` Python SDK with `SKILL.md` as the system prompt (approximation). | Needs `ANTHROPIC_API_KEY` |

Selection is automatic: `claude` on PATH → `cli`; else `ANTHROPIC_API_KEY` set → `api`;
else **skip** (exit 0, so fork PRs don't hard-fail). Force with `EVAL_BACKEND=cli|api`.

> 默认用本地 `claude` CLI 跑**真 skill**，不需要 API key。CI 里没有 CLI 登录态时，
> 设了 `ANTHROPIC_API_KEY` secret 就走 API，否则自动跳过。

## Run locally · 本地运行

```bash
python evals/run_evals.py        # uses your local claude CLI — no key needed
```

The CLI backend invokes the real agent per case, so the full set takes **several
minutes**. Env knobs: `EVAL_BACKEND` (`cli`/`api`/`auto`), `GEN_MODEL`,
`JUDGE_MODEL` (default `claude-sonnet-4-6`), `EVAL_THRESHOLD` (default `8`),
`EVAL_CALL_TIMEOUT` (default `300`s).

## CI

[`.github/workflows/evals.yml`](../.github/workflows/evals.yml) runs on changes to
`skills/**` or `evals/**`, plus manual dispatch. GitHub runners have no `claude`
login, so CI uses the `api` backend **only if** the `ANTHROPIC_API_KEY` repo secret
is set (Settings → Secrets and variables → Actions); without it the run skips with a
notice instead of failing. Day-to-day, run the `cli` backend locally before pushing.

## Add a case · 加用例

Append `{ "id": "...", "input": "<a natural user request>" }` to `cases.json`.
For exact language requirements, add an optional `required_text` array. Each
string must occur in the answer before it goes to the judge. Use `forbidden_text` to catch conflicting directions. The Japanese cases cover
language choice, quoted dialogue and fixed camera movement.
Keep the count small — each case is two model calls.

## Japanese editor · 日文生成器

These checks run without a model or an API key. The Python checks use the
standard library. The interaction tests use Node 22 and jsdom 26.1.0 as
a test-only dependency. If jsdom is already available, skip the install.

```bash
python3 evals/test_japanese.py
python3 evals/test_site.py
test_dir="$(mktemp -d)"
npm install --prefix "$test_dir" --no-save --no-package-lock --ignore-scripts jsdom@26.1.0
NODE_PATH="$test_dir/node_modules" node --test evals/test_*.cjs
```

For an optional integration test, set OPENSHORTS_DIR to a trusted local OpenShorts checkout with its dependencies installed before running the Node command. The test loads its Drama input, storyboard and review modules, checks all three editors, edits one shot and returns the backup to the original project. It needs no model or running server.

若本机已有可信且安装好依赖的 OpenShorts 仓库，可在执行上述 Node 命令前将 OPENSHORTS_DIR 设为该仓库根目录。附加测试会用实际解析器校验三语导出，修改一镜后回传并逐镜比对，无需启动服务或调用模型。

[CI](../.github/workflows/japanese.yml) regenerates the editor data, static
examples and JSON catalogue before checking for differences. The DOM tests
cover all 21 genres at 5, 8, 10 and 15 seconds, language links, draft recovery
when switching genres, and the manual clipboard fallback.

Run `python3 evals/test_cut.py` with FFmpeg, ffprobe and pango-view to exercise local rendering, caption burn-in, mixed audio, and the bundled edits. The phone timing check samples a 12 × 12 pixel patch in the 528 × 816 companion preview at 24 fps. If the source edit or framing changes, inspect the frames again before updating the case study and test.

The site checks follow generated links and fragments and reject inconsistent judge scores. Gallery tests verify separated clipboard content and simulated HTTP errors. The project tests trace each variable through 42 exported ZIPs and check profile approval, dialogue edits, study links and the three entry paths.

The project tests cover each language, including local draft storage, restoration, invalid imports, offline export, 24 video cues and the source text copied from each case. They also check template imports across all 63 genre and language combinations, continuity checks, prompt diffs, draft isolation and media cleanup. Storyboard tests cover image-free export, reference deletion, size limits, stale imports, timing and print content. The tests exercise profile reindexing, time edits, cancelled drags, three writing formats and reimport from a ZIP. Python’s standard zipfile reader checks the contents and CRCs. Media, canvas, pointer geometry, animation frames and print dialogs are simulated. Check layout, decoding, playback and print pagination separately in a browser.

The same suite verifies per-genre review notes, local media detachment, timestamp validation, cross-tab changes, exact copying and placeholder substitution. All interactions use a simulated DOM. The sample frames are checked for matching filenames and links. Use FFmpeg to decode a preview separately when replacing video files.

Script tests cover all three languages, sentence splitting, repeated sync, hand edits, reordering, invalid IDs, capacity failure and genre isolation. Library tests cover local copies, JSON transfer, thumbnail validation and duplicate handling.

Workspace tests exercise progress, deep links, genre-local undo and redo, shot selection, media retention, debounced recovery, separate tab copies, unavailable storage, quota failures and invalid input.

Director tests cover the three localized watch exercises, frame opacity at transitions, subtitle boundaries, shot trimming and reordering, independent copies, invalid imports, and matching SRT contents in the ZIP and standalone export.

The inspection tests follow all six problem cards in each language into the local reviewer, check the cue, original text and blank assessment, and verify that approval counts change after reference edits. Video metadata and playback are simulated in the DOM tests. Use FFmpeg separately to verify the media files.

### 首页、工作台和样片馆的浏览器检查

安装 Playwright 和 Chromium 的环境可在仓库根目录运行 `node evals/check_footer_layout.cjs`。脚本直接加载本地三语首页，拦截外部网络请求，在 320 至 1480 像素的八种视口宽度下检查二维码、标题对齐、横向溢出、键盘打开和退出后焦点恢复。该检查独立于 jsdom 测试。手机相机扫码仍需真机验证。

运行 `node evals/check_catalogue_layout.cjs`，可在 17 种视口宽度下检查三语导航、首页入口、卡片操作和工作台标签。测试会从桌面切换到手机宽度，核对搜索内容、完整目录、双栏与单栏切换、首页样片播放以及切换后对应的逐镜对照和套用链接。窄屏测试还会打开预览、进入样片馆、逐个跳转 6 部样片的 24 个时间点，核对镜头说明，并验证浏览器返回后保留搜索和分类。默认使用 Chromium，安装其他 Playwright 浏览器后可在命令末尾加 `webkit` 或 `firefox`。请在支持 WebM 的环境中分别运行。
