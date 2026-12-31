# ai-shortfilm-prompts 日本語ガイド

[English](./README.md) · [中文](./README.zh.md) · **日本語**

「閉店後のパン屋で、明かりがひとつ消える」。この一行から、どこにカメラを置き、何秒目に何を見せ、どんな音を残すかを決めます。Kling、Seedance、Veo などに渡す動画生成プロンプトを作るためのテンプレート集と Claude Code 用スキルです。

[日本語の素材集](./docs/ja/templates.html)から21ジャンルの作例、撮影の手引き6本、解説・事例4本、原文資料6本を検索できます。作例は8秒の練習用で、手引きは日本語でまとめた実践版です。Mx-Shell 氏の資料は中国語の原文を掲載しています。

**[日本語で試す → 21 ジャンルのプロンプト作成ツール](https://prompts.aiolaola.com/ja/)**

[作例集を読む](https://prompts.aiolaola.com/ja/library.html) · [書き方とよくある失敗](./cheatsheet.ja.md) · [ブラウザ版のソース](./docs/ja/index.html)

[5段階の書き方](./methodology.ja.md) · [よくある質問](./faq.ja.md) · [複数カットの撮影計画表](./templates/project-planner.ja.md)

ブラウザ版はインストール不要です。動画の生成には、お使いの動画生成サービスをご利用ください。

**アイデア、脚本、テンプレートから開始。** 一文の動きから端末内で9秒・3カットを下書きできます。同期後に人物設定や台詞の変更を確認し、選択カットを試写に使えます。絵コンテを含むZIPでは `prompt.txt` に各カットの入力文、`template.txt` に元のテンプレートを保存します。[腕時計の改稿例](./docs/ja/index.html?g=product-commercial&study=product-commercial#versions)で結果と実費を記録できます。

[「古い切符」全2話を試す](./docs/ja/index.html?g=micro-drama&demo=episodes#screenplay) · ## の後に話名を記入します。長い脚本では場面の切れ目を優先し、各話を最大64カットに分けます。ホームで各話のJSONを読み込み、つながりと確認状況をチェックできます。

**シリーズの納品確認。** 話やカットの不足、試写、字幕、各話のつながりを確認できます。人物設定の差分を見て反映先を選べます。単位別に費用と失敗分を集計し、未合格の各カットをもう1回試す費用を見積もれます。

**復元・比較・プレビュー。** ホームでシリーズの端末内コピーを復元し、直近2版を切り替えられます。静止画と字幕を各話続けて確認できます。編集を反映後に「反映済みの納品資料を保存」を選び、展開した `index.html` から入力文・人物設定・字幕・納品確認を開けます。

[腕時計の3カットで試す](./docs/ja/index.html?g=product-commercial&demo=director#storyboard) · ローカル動画をカット別または番号で選んで連続再生できます。脚本の検索や台詞の長さ、動作の重複、人物の登場を確認し、素材集で角度別・衣装別の画像を管理できます。

[腕時計のラフカットを見る](./docs/ja/watch.html#watch-cut-study) · 全カットに動画を選び、連続再生欄の「ラフカットと人物確認」を開きます。確認後、元動画とメタデータを含む専用ZIPが保存されます。解凍し、Python 3.9以上、FFmpeg、ffprobe でMP4、実尺に合わせた字幕、各カット3枚の確認画像を生成します。字幕の焼き込みには pango-view も必要です。A/B比較では指定したフレームレートでコマ送りできます。

[プロジェクト画面](./docs/ja/index.html)では、5項目の進捗を確認し、脚本・人物と場所・絵コンテ・プロンプト・試写・比較を切り替えられます。元に戻す操作とやり直しはジャンルごとに独立しています。ブラウザに保存できる場合、自動保存は初期設定でオンです。次回は「復元用コピー」から選んでください。動画は別に保管してください。

1. 「プロンプト」を開いてジャンルを選び、動画の長さを 5・8・10・15 秒から選びます。3 区間の時間配分が変わります。対応する長さは、生成ツールの設定で確認してください。
2. 被写体と場所を入力し、カメラの動き、音、各区間の動作を調整します。秒数を変えても書き込んだ動作は残ります。
3. 「コピーする内容を確認」で全文を読み、5 項目をまとめてコピーします。「下書きを保存」で現在のジャンルをブラウザに保存できます。別の端末で続きを書く場合はJSONを書き出し、日本語版で読み込みます。

オフラインで使う場合はリポジトリをダウンロードして展開し、`docs/ja/index.html` を開きます。`docs/ja/guide.html` でガイド、`docs/ja/watch.html` で映像を確認できます。`docs/ja/library.html` なら JavaScript が無効でも全作例を読めます。

[駅の場面で6つの問題を探す](./docs/ja/index.html?g=micro-drama&demo=preflight) · 生成前チェックでカット 02 のコート、傘、カメラ、開始状態、字幕、未入力の変数を確認します。項目を選ぶと該当欄に移動します。ZIP の `checks.txt` にも確認事項が入ります。

[腕時計の3カットでタスクを作成](./docs/ja/index.html?g=product-commercial&demo=watch#home) · ホームで一括登録し、外部ID・費用・進捗を手動で記録します。届いた動画は該当タスクから確認し、IDと一緒に試写を保存できます。素材集では衣装や小道具で検索し、同名の設定は選択カットだけに別名で使用できます。外部モデルへの送信は行いません。

**費用と失敗の振り返り。** 元の入力文・費用・失敗理由を保存してから、現在のカットで再試行できます。ホームでカット・モデル・単位別に集計し、CSV に出力できます。[コンビニの第3カット](./docs/ja/watch.html#store)では公開映像2本と記録のみの再試行を比較します。

[腕時計の確認一覧を試す](./docs/ja/index.html?g=product-commercial&demo=inspection) · カット02で「時刻メモから修正して登録」を開き、元動画の1.250秒の竜頭を確認します。動作やカメラを修正し、入力文を確認して手動で送信します。受領した動画の試写を保存すると、修正前後の比較、再生時差の固定、同じ単位での費用差の確認ができます。

絵コンテの「制作ノウハウ」で問題別に検索できます。解決済みの修正版から対処方法と確認結果を保存します。編集のヒントはカットの確認メモに追加できます。修正した入力文で再生成した場合は該当項目を確認して書き換えられます。ライブラリは別途読み込み・書き出しできます。

「ノウハウの効果」で項目と実際のモデルごとに使用数・有効率・推定削減額を確認できます。メモや項目変更は手動で判定します。記録から作成した修正タスクでは再試行の費用と受領版の判定を反映します。必要なときに端末のライブラリに同期できます。

[このカットへの提案を試す](./docs/ja/index.html?g=product-commercial&demo=inspection&recommend=demo)。模擬データで DEMO A の二つの方法を比べ、平均費用（CNY）の安い順に並べてから DEMO B に切り替えます。実際のカットでは、同じ問題・使い方で判定済みが3件以上あり、有効が過半数の方法が候補です。元の記録を確認してから適用できます。

[制作の振り返りを試す](./docs/ja/index.html?g=product-commercial&demo=inspection&recap=demo)。ホームでカット別の失敗回数、モデル別の修正・再試行費用、次作の優先確認事項を表示します。履歴から元の費用に戻れます。振り返りは単独で書き出せるほか、作品 ZIP の `quality.txt` にも保存されます。

[次作の受領予算を試算する](./docs/ja/index.html?portfolio=demo#home)。ホームの「複数作品の振り返り」で同じ言語の作品JSONを複数選ぶか、現在の作品を追加します。ジャンルで絞り、モデル別の生成失敗率、確認合格率、失敗分を含む受領費用と、作品をまたぐ課題を比較できます。一覧はこのページでのみ保持されます。

「複数作品の振り返り」で「次作の制作計画」を開き、絵コンテから試写順と予算を確認します。モデルはカットごとに変更可能です。合格済み・タスクあり・確認待ちは別に表示され、書き出してもタスクは作成されません。

[問題から映像を探す](./docs/ja/watch.html#problems) · 動作や構図の問題が見える時刻から、無音の映像で目視確認を練習できます。スマートフォンではカットを選び、半速再生ができます。試写の履歴がある場合、プロジェクト ZIP に採用版の確認表が入ります。

**各カットに試写を20件まで保存できます。** 入力文・時刻メモ・設定・費用を記録して、A/B 比較や採用マークを使えます。人物の参考画像を変更すると関連カットに再確認を促します。OpenShorts とは連続3カットを JSON で受け渡し、戻した文章は新しい版に追加します。動画は別に保管してください。

**保存時のメモを開く。** 腕時計の練習でカット 02 を開き、「保存時のメモを開く」から元映像の 1.25 秒で竜頭の動きを確認できます。自分の動画は選び直し、同じ映像か確認してください。要約を編集しても元メモは残ります。参考画像・順序・字幕を変えたら再確認してください。ZIP の `markers.txt` には採用版のメモが入り、編集内容が一致しカット内に収まる場合のみ予定時刻を表示します。

[絵コンテを開く](https://prompts.aiolaola.com/ja/index.html#storyboard) · [プロンプトと映像の比較](https://prompts.aiolaola.com/ja/index.html#versions) · [コンビニの2案を見る](https://prompts.aiolaola.com/ja/watch.html#store)

[脚本から始める「古い切符」](https://prompts.aiolaola.com/ja/index.html?g=micro-drama&demo=script#screenplay)。「絵コンテに同期」で2場面を3カットに分けます。番号を残してセリフを書き直すと、絵コンテ側の手直しと順序を保ったまま再同期できます。人物と場所を素材集に登録し、別の作品でも使えます。

[2人の短編ドラマで人物設定を試す](https://prompts.aiolaola.com/ja/index.html?g=micro-drama&demo=cast#storyboard)。共通の衣装や小道具を編集し、カードの移動で順番を、右端のドラッグで尺を調整します。Seedance、Kling、Veo向けに文章の並びを選べます。「ZIPで一括出力」で絵コンテ、縮小画像、試写メモ、再編集用JSONをまとめます。元画像と動画は別に保管してください。

[画面の切り替えと字幕を試す](./docs/ja/index.html?g=product-commercial&demo=director#storyboard)。「全編プレビュー」で既存の静止画を使った4.5秒の無音プレビューを再生します。サムネイルからカットを選び、スライダーで字幕の表示時間を調整できます。SRTは単独でも、プロジェクトのZIPに含めて書き出すこともできます。

[腕時計の絵コンテを4.5秒で再生](https://prompts.aiolaola.com/ja/index.html?g=product-commercial&demo=watch#storyboard)。過去の試写から抜き出した静止画を練習用に再構成しました。開始・終了画像や人物・場所の参考画像を追加し、前のカットの終了画像を次の冒頭に使えます。画像付きで印刷できます。下書きとJSONは縮小画像を含むため、共有時は必要に応じて「画像なしJSON」を選びます。

「本文から取り込む」で編集中の3区間を絵コンテに移し、人物・場所・前後の状態を確認します。修正前のカットをAに、修正後をBに記録します。下書きとJSONには文章が保存されます。動画は別に保管してください。

**[▶ 6つの作例と同じ物語の2つの映像を見比べる](https://prompts.aiolaola.com/ja/watch.html)**

<p>
  <a href="./docs/assets/demo/awakening.webm"><img src="./docs/assets/demo/awakening.jpg" width="62%" alt="廃墟のロボット、再起動 · 15秒"></a>
  <a href="./docs/assets/demo/companion.webm"><img src="./docs/assets/demo/companion.jpg" width="22.6%" alt="そばに残った猫 · 3カット"></a>
</p>

[廃墟のロボット、再起動 · 15秒](./docs/assets/demo/awakening.webm) · [中国語の原稿](./assets/demo-prompt.md)　/　[そばに残った猫 · 3カット](./docs/assets/demo/companion.webm) · [実際の指示の抜粋](./assets/companion-shots.md)

[手元の動画で試写メモを作る](https://prompts.aiolaola.com/ja/index.html#review)　ジャンルを選び、動画と実際に使った入力文を用意します。気になる場面で一時停止し、時刻、結果、次に変える点を記録します。下書きかJSONでメモを保存し、動画は別に保管してください。

## Claude Code に入れる

Claude Code を開き、次のコマンドを **1 行ずつ** 実行します。

1. マーケットプレイスを追加します。

   ```text
   /plugin marketplace add jnMetaCode/ai-shortfilm-prompts
   ```

2. プラグインをインストールします。

   ```text
   /plugin install ai-shortfilm-prompts@ai-shortfilm-prompts
   ```

3. スキルを呼び出します。候補に表示されない場合は `/reload-plugins` を実行してください。

   ```text
   /ai-shortfilm-prompts:shortfilm-prompt Kling 向けに、閉店後のパン屋で店主が最後の照明を消す場面を、8秒のワンカットで。雨の夜、実写風。日本語で書いてください。
   ```

英語で生成したい場合は「プロンプトは英語、解説は日本語で」と指定できます。修正するときは「最後の 2 秒だけ、窓の反射にピントを移して」のように伝えてください。

## そのまま試せる作例

```text
1 · テーマ
閉店後のパン屋 | 雨の夜 | 実写 | 8秒のワンカット

2 · 被写体と場面
白い前掛けの店主が、空の陳列棚と窓の間に立っている。
窓の外には雨に濡れた路地。カウンターの下に小さなスイッチがある。

3 · 光と質感
Sony VENICE、Canon K-35 35mm、絞り F4。
店内の電球は琥珀色。窓から青い街灯の光が差す。
ガラスに残る指の跡と、木のカウンターの浅い傷が光を拾う。

4 · カメラと音
店主の肩越しにゆっくり前進。手持ちで、呼吸に合わせたごくわずかな揺れを残す。
音楽は入れず、現場音のみ。雨音、布の擦れる音、スイッチの小さなクリック音。

5 · カット割りと時間配分
0〜3秒　店主がパンくずを布で集める。手元に寄る。
3〜6秒　手がカウンターの下へ伸び、カチッと音がして電球が消える。
6〜8秒　カメラは止まり、青い光の中で窓を流れる雨粒にピントが移る。
```

**調整のコツ**　暗転して窓まで見えなくなるときは、消す照明と残す光源を別々に書きます。ズームに見えるときは、手前の棚が画面の端へ流れ、奥の窓はわずかに大きくなる、と距離の違いを指定します。

## カメラ練習 · ドアを抜けてから上を向く

[@yygmind さんの提案（#6）](https://github.com/jnMetaCode/ai-shortfilm-prompts/pull/6) をもとにした練習です。手がかりは、左右の戸枠が両方とも画面から消える瞬間。4 秒より少し遅れても、戸枠が見えている間はカメラを水平に保ちます。

```text
1 · テーマ
時計修理店 | 音の出どころを探す | 8秒のワンカット

2 · 被写体と場面
廊下から左右の戸枠を入れて撮り始める。奥の壁際に作業台がある。
その上に掛かった丸い時計は、最初は画面の外にある。

3 · 光と質感
Sony VENICE、Canon K-35 35mm、絞り F4。
横からの光が、戸枠のはげた塗装と作業台の細かい傷を照らす。

4 · カメラと音
焦点距離は固定。手持ちで、呼吸に合わせたごくわずかな揺れを残す。
音楽は入れず、現場音のみ。入り口で足音が止まり、時計の音だけが続く。

5 · カット割りと時間配分
0〜4秒　目の高さで前進。左右の戸枠が素早く外へ流れ、奥の作業台は少しだけ大きくなる。
4〜7秒　戸枠が完全に消えたら前進を止め、その場で時計が中央に来るまでカメラを上に振る。
7〜8秒　構図を保ち、秒針がひと目盛り進むのを見せる。
```

[Rapidata のカメラワーク比較データ](https://huggingface.co/datasets/Rapidata/image-to-video-relative-camera-movement-human-feedback-benchmark) は元の指示で生成されたものです。上の時計修理店の設定と秒数は練習用に書き起こしたもので、生成結果は未検証です。

## ジャンル別の作例

日本語版は各ジャンルを 8 秒にまとめた練習用の作例です。各ファイルから英語版・中国語版の詳しいテンプレートにも移れます。

| 作例 1 | 作例 2 | 作例 3 |
| --- | --- | --- |
| [ペットの一生](./templates/ja/pet-lifetime-narrative.md) | [家族の味](./templates/ja/family-recipe-farewell.md) | [祖母と猫](./templates/ja/elderly-cat-companion.md) |
| [動物の自撮り](./templates/ja/animal-vlog.md) | [料理のASMR](./templates/ja/food-asmr.md) | [商品CM](./templates/ja/product-commercial.md) |
| [自動車CM](./templates/ja/car-commercial.md) | [近未来都市](./templates/ja/cyberpunk-city.md) | [宇宙SF](./templates/ja/sci-fi-space.md) |
| [縦型ドラマ](./templates/ja/micro-drama.md) | [映画予告編](./templates/ja/movie-trailer.md) | [ミュージックビデオ](./templates/ja/music-video.md) |
| [ダンス](./templates/ja/dance.md) | [スポーツ](./templates/ja/sports-slowmo.md) | [ファッション](./templates/ja/fashion-film.md) |
| [旅の記録](./templates/ja/travel-vlog.md) | [ドローン飛行](./templates/ja/drone-fpv.md) | [自然の移ろい](./templates/ja/nature-timelapse.md) |
| [イラストの実写化](./templates/ja/anime-to-real.md) | [クレイアニメ](./templates/ja/claymation.md) | [監視カメラの怪談](./templates/ja/found-footage-horror.md) |

ネガティブプロンプトは専用の入力欄がある場合だけ別に貼り付けます。欄がない場合は「足が滑らない」を「着地した足裏が床の同じ位置に留まる」のように、見せたい動きに書き換えます。

## 出典とライセンス

5 段階の構成は Mx-Shell 氏の短編『Zombie Scavenger』の制作手法をもとにしています。[出典一覧](./credits.md) · [制作手法の解説（英語）](./methodology.md)

本プロジェクトの独自テンプレートとスキルには [MIT ライセンス](./LICENSE) が適用されます。[原作者の資料](./prompts/README.md) の権利は Mx-Shell 氏に帰属します。詳しくは [NOTICE](./NOTICE) をご覧ください。

[改善案・作例を投稿する](https://github.com/jnMetaCode/ai-shortfilm-prompts/issues) · [投稿ガイド](./CONTRIBUTING.md#日本語)
