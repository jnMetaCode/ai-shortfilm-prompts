# Contributing · 投稿指南 · 投稿ガイド

[English](#english) · [中文](#中文) · [日本語](#日本語)

[Submit an example · 提交案例 · 作例を投稿](https://github.com/jnMetaCode/ai-shortfilm-prompts/issues/new?template=prompt-submission.md) · [Showcase · 作品展示 · 作品集](./showcase.md)

## English

We welcome original reusable prompts, documented methods, generated examples, failed takes, translations and fixes. Write in any one of the three languages. Maintainers can help with the other versions.

1. **Issue or PR.** Use an issue for a link, a failed take or an idea. For a PR, use an ASCII filename and put reusable templates in `templates/`. Japanese genre exercises go in `templates/ja/<genre-id>.md`. Keep a correction in its existing file.
2. **Separate the source and your changes.** Credit the creator, link to the public original or mark it as your own work, and describe your changes. Follow the [five stages](./methodology.md) for new prompts. Include a generic version if a named character or franchise is involved.
3. **Report what happened.** Choose “generated”, “adapted” or “untested”. A generated example needs a public result link, exact input or clearly marked excerpts, model/version if known, duration, aspect ratio, reference inputs and edits. Identify one time when the result matched or missed the brief. Label untested rewrites separately. For comparisons, identify the input used for each take.
4. **Keep the rights clear.** Only submit material you may share. Link to third-party media and archived prompts. Do not commit raw footage, private reference photos, credentials or signed URLs. The project's original templates use MIT. Third-party material retains its own terms. Tell us whether we may embed the preview or only link to it.
5. **Check the change.** Preview Markdown links. For template changes run the commands below and include regenerated files. For a typo, the corrected text is enough.

## 中文

欢迎原创模板、有公开出处的创作方法、实测成片、失败案例、翻译和纠错。任选中文、英文或日文投稿即可，维护者可协助补齐其他语言。

1. **选入口。** 分享作品链接、失败案例或想法可以直接开 Issue。提交 PR 请使用 ASCII 文件名。通用模板放在 `templates/`，日文题材练习放在 `templates/ja/<genre-id>.md`。纠错直接改原文件。
2. **说明来源和改动。** 写明作者，附可公开引用的原始链接，原创请注明。请按[五段式结构](./methodology.zh.md)写新模板，涉及具体 IP 时附上通用版本。
3. **区分实测、改编和未测试。** 实测请给出公开成片链接、实际输入或明确标注的节选、模型版本、时长、画幅、参考图用法及后期改动。未知参数写“未知”。指出一个符合预期或偏离预期的时间点。改写后没跑过的内容单独标注。多组对照请逐条对应原稿与结果。
4. **说明授权。** 仅分享有权公开的内容。第三方资料和原始提示词请给出处链接。不要提交原始录像、私人照片、密钥或带临时签名的地址。项目原创模板采用 MIT，第三方材料保留原有条款。注明允许嵌入预览还是仅可链接。
5. **提交前检查。** 预览 Markdown 链接。改模板后运行下方命令并一并提交生成文件。只改错字无需填写案例信息。

## 日本語

オリジナルのテンプレート、公開された制作手法、生成映像、失敗例、翻訳、誤記の修正を歓迎します。日本語だけで投稿できます。他の言語への展開はメンテナーが手伝います。

1. **投稿先を選びます。** 作品のリンクや失敗例、提案は Issue で共有できます。PR のファイル名には半角英数字とハイフンなどを使い、汎用テンプレートは `templates/`、日本語のジャンル別作例は `templates/ja/<genre-id>.md` に置きます。修正は該当ファイルに直接加えます。
2. **出典と変更点を書きます。** 作者と公開元を示し、自作ならその旨を明記します。新しいプロンプトには[5段階の構成](./methodology.ja.md)を使います。既存の作品名やキャラクター名に依存する場合は、汎用版も添えてください。
3. **生成済み、改作、未検証を区別します。** 生成済みなら公開映像、実際の入力文または抜粋、モデル、秒数、画角、参照画像の使い方、編集内容を記載します。不明な値は「不明」で構いません。指示と一致した点や違った点を時刻とともに書きます。試していない修正案は分けてください。
4. **公開できる範囲を示します。** 公開の許可があるものだけを共有します。第三者の素材は出典へのリンクを使い、元の録画、個人の写真、認証情報、署名付きURLは含めません。プロジェクトの独自テンプレートは MIT、第三者の資料には元の条件が適用されます。埋め込み可能かリンクのみかも明記します。
5. **提出前に確認します。** リンクを開いて確認し、テンプレートを変更した場合は下のコマンドで生成したファイルも含めます。誤字の修正だけなら事例の記入は不要です。

## Example · 填写示例 · 記入例

| Field · 字段 · 項目 | Example · 示例 · 例 |
|---|---|
| Title / creator · 作品与作者 · 題名と作者 | The One Who Stayed · jnMetaCode / OpenShorts |
| Status · 状态 · 状態 | Generated · 实测 · 生成済み |
| Source · 出处 · 出典 | [Production record](https://github.com/jnMetaCode/openshorts/tree/0aac1fa8141c1df7e764d0ab57f7f97a3fc414ac/docs/cases/drama-grandma-cat) |
| Input / output · 输入与结果 · 入力と映像 | [Excerpts](./assets/companion-shots.md) → [Video](./docs/assets/demo/companion.webm) |
| Settings · 参数 · 設定 | Agnes Video 2.5 Flash · 3 × 4 s → 13.4 s · 704 × 1088 |
| Observation · 观察 · 観察 | 3.8 s · Grandma leaves the top of frame · 奶奶头部出画 · 祖母の顔が画面から外れる |
| Proposed change · 建议改法 · 修正案 | Keep her crouched · 保持蹲姿 · しゃがんだまま（未検証） |
| Rights · 授权 · 公開範囲 | [Source terms](https://github.com/jnMetaCode/openshorts/tree/0aac1fa8141c1df7e764d0ab57f7f97a3fc414ac/docs/cases/drama-grandma-cat) |

## Checks · 自检 · 確認

```bash
python3 scripts/generate_pages.py
python3 scripts/gen_index.py
python3 evals/test_japanese.py
git diff --check
```

[Editor tests · 编辑器测试 · 編集画面のテスト](./evals/README.md)
