# actions-create-release

対象コミットに関連するPRのラベルから次のバージョンを決め、リリースノートを自動生成してGitHub Releasesに公開します。

## バージョンの決め方

[バージョン計算](src/increment_version.ts)の基準は、GitHubが最新リリースとして返すタグです。
タグには`v1.2.3`のようにメジャー、マイナー、パッチの3要素が必要です。

| 関連するPRのラベル | `v1.2.3`の次 |
| ------------------ | ------------ |
| `major release`    | `v2.0.0`     |
| `minor release`    | `v1.3.0`     |
| どちらもない       | `v1.2.4`     |

`github.sha`に関連するすべてのPRを調べ、表の上から順に判定します。該当するPRがない場合もパッチ版を上げます。

最新リリースの取得時に404が返った場合は、`v0.0.0`を基準に同じルールで採番します。
たとえば、初回のリリースで関連するPRがなければ`v0.0.1`です。
403など、それ以外のエラーでは処理を中止します。

採番したタグがすでに存在する場合は、リリースを作成せずに処理を中止します。
GitHubは既存のタグがあると`target_commitish`を無視し、タグが指すコミットを公開対象にするためです。

## 使い方

[リリース一覧](https://github.com/dev-hato/actions-create-release/releases)で使うバージョンを選びます。
`COMMIT_SHA`にはタグが指す40桁のコミットSHAを、`vX.Y.Z`にはタグ名を指定してください。
この例では`main`へのプッシュごとに公開します。
特定のファイルを変更したときだけ公開する場合は、[このリポジトリの例](.github/workflows/create-release.yml)のように`paths`を指定します。

```yaml
on:
  push:
    branches: [main]

permissions:
  contents: write
  pull-requests: read

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: dev-hato/actions-create-release@COMMIT_SHA # vX.Y.Z
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

[リリース作成](src/create_release.ts)では`GITHUB_REF`を`target_commitish`に渡します。
同じブランチで複数の実行が重なると、同じバージョンを計算することがあります。

デフォルトブランチと比べて対象コミットに`.github/workflows/`配下のファイルの追加や変更がある場合は、[ワークフローの変更権限](https://docs.github.com/en/rest/releases/releases#create-a-release)が必要です。
`GITHUB_TOKEN`にはこの権限を付与できません。
たとえば、Workflowsの書き込み権限も持つGitHub Appのインストールトークンを使ってください。

## 開発

[アクション定義](action.yml)は`dist/`のコードを実行します。
TypeScriptを変更したら、[ビルドスクリプト](scripts/update_dist/update_dist/build.sh)で配布ファイルを再生成してください。

ビルド後に`node --test`を実行すると、配布ファイルのラベル判定と採番、APIエラー時の挙動を検証できます。
