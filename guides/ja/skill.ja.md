# Claude Code で短編の指示を書く

日本語で使うための手引き。実行されるルールの原文は[英語版の Skill](https://github.com/jnMetaCode/ai-shortfilm-prompts/blob/main/skills/shortfilm-prompt/SKILL.md)にある。

## 初回の準備

Claude Code で次のコマンドを上から一つずつ実行する。

```text
/plugin marketplace add jnMetaCode/ai-shortfilm-prompts
```

```text
/plugin install ai-shortfilm-prompts@ai-shortfilm-prompts
```

## 依頼の例

```text
/ai-shortfilm-prompts:shortfilm-prompt 雨の夜、閉店後のパン屋で店主が最後の明かりを消す。8秒、横長。せりふなし。雨音とスイッチの音だけ。日本語で書いてください。
```

## 出力を確認する

1. テーマに主人公と出来事があるか。
2. 人物、服装、場所、道具の位置が最後までそろっているか。
3. 光の向きと時間帯が合っているか。
4. カメラの動きと音の指示が矛盾していないか。
5. 各動作に時間が割り当てられ、合計が指定した長さになるか。

生成された文章を読み、残っている変数を埋めてから動画生成ツールに渡す。
