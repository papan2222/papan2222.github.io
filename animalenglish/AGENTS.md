# どうぶつ英単語の一括登録

最新の main をチェックアウトし、リポジトリ直下で実行する。既存の本文・画像・デザインを維持し、対象番号と生成差分だけを確認する。

## 入力

リポジトリ外の ../batch/ に画像（PNG、JPEG、WebP の静止画）と UTF-8 の batch.json を置く。配列に通常5件、1件から登録可能。以下は書式例で、実際の登録には提供された内容を使う。

```json
[
  {
    "number": 185, "word": "daughter", "image": "daughter.png",
    "pos": "名詞", "ipa": "ˈdɔːtər", "meaning": "娘",
    "en": "The bear hugs her daughter.", "ja": "クマが娘を抱きしめます。"
  },
  {
    "number": 188, "word": "decide", "image": "decide.png",
    "pos": "動詞", "ipa": "dɪˈsaɪd", "meaning": "決める",
    "en": "The owls decide to rest.", "ja": "フクロウたちは休むことにします。",
    "verb": {
      "type": "規則動詞",
      "forms": ["decided", "decided", "deciding", "decides"],
      "examples": [
        ["They decided to rest.", "彼らは休むことにしました。"],
        ["They have decided to stay.", "彼らは残ることにしました。"],
        ["They are deciding where to go.", "彼らは行き先を決めているところです。"],
        ["She decides to fly.", "彼女は飛ぶことにします。"]
      ]
    }
  }
]
```

number と word は master.tsv に合わせる。ipa は角括弧なし。品詞は「名詞・動詞」のように区切る。動詞のみ verb を必須とし、type は「規則動詞」か「不規則動詞」。forms と examples は過去形、過去分詞（現在完了）、ing形（進行形）、三単現の順。例文は英語と和訳の組で入力する。枝番や同じ単語の追加は対象外。

## 実行

1. Python 3.10 以上、Git、Pillow を用意する。初回は必要に応じて `python -m pip install Pillow` を実行する。animalenglish 内に未コミットの変更がある場合は先に確認し、破棄しない。

   ```sh
   python -B scripts/register_animal.py ../batch/batch.json --dry-run
   python -B scripts/register_animal.py ../batch/batch.json
   git status --short -- animalenglish
   git diff --stat -- animalenglish
   ```

2. 事前確認は一時領域だけで変換・生成する。本実行は ../batch/X/ に投稿用JPEG、animalenglish/images/ にWebPを保存し、lessons.json に追記する。build_animalenglish.py が一覧・個別ページ・前後リンクを生成する。活用別例文は verb_examples として保存され、再生成でも保持される。番号、単語、ID、出力先の重複や既存ページの生成差分があれば停止する。エラー時は入力や作業状態を確認し、上書きで回避しない。新規画像・ページも含めて差分を確認し、公開依頼の範囲でサイト用ファイルだけをコミットする。登録コマンドは自動で push しない。
3. main 反映後、GitHub Actions の audio.yml と seo.yml の完了を確認する。前者は Windows で scripts/generate_animal_audio.py を使って不足音声を生成する。後者は画像プレビュー・構造化データ・サイトマップを更新し seo_validate.py で検証する。競合や未反映時は最新の main で必要なワークフローを再実行する。
4. 最新の main を取得し、Pages 公開後に次を実行する。185 は開始番号に、出力先は今回専用のリポジトリ外フォルダに置き換える。Python 3、FFmpeg、ImageMagick が必要。

   python scripts/check_animal_batch.py 185 ../X-185 --live

   --live を省くとローカルのみを検査する。連番各1件を前提とし、枝番があれば別途確認する。公開差分はデプロイ状況を先に確認する。検査成功後に出力されたJPEG 5枚とZIPを利用者に渡す。出力物はコミットしない。
