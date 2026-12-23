# どうぶつ英単語を5作品ずつ追加する手順

リポジトリ直下で実行する。既存作品の本文・画像・デザインを維持し、対象番号と生成差分に調査を絞る。

1. master.tsv で連続5番号の単語を照合し、lessons.json の番号・id の重複を確認する。登録済みなら再追加しない。新規分は提供素材を images/ に置き、直前の同種カードに合わせて number（文字列）、id、html を追加する。単語と例文のボタンには data-word と data-audio（audio/{id}-1.mp3、audio/{id}-2.mp3）を設定する。
2. 新規追加時は python scripts/build_animalenglish.py を実行する。生成された一覧・個別ページ・前後リンクの差分を確認し、対象外の変更を混ぜない。生成HTMLを直接編集しない。
3. main 反映後、GitHub Actions の audio.yml と seo.yml の完了を確認する。前者は Windows で scripts/generate_animal_audio.py を使って不足音声を生成する。後者は画像プレビュー・構造化データ・サイトマップを更新し seo_validate.py で検証する。競合や未反映時は最新の main で必要なワークフローを再実行する。
4. 最新の main を取得し、Pages 公開後に次を実行する。185 は開始番号に、出力先は今回専用のリポジトリ外フォルダに置き換える。Python 3、FFmpeg、ImageMagick が必要。

   python scripts/check_animal_batch.py 185 ../X-185 --live

   --live を省くとローカルのみを検査する。連番各1件を前提とし、枝番があれば別途確認する。公開差分はデプロイ状況を先に確認する。検査成功後に出力されたJPEG 5枚とZIPを利用者に渡す。出力物はコミットしない。
