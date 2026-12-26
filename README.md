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
最新リリースの取得時に404を`RequestError`として検出すると、`v0.0.0`を基準にします。

## 使い方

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
      - uses: dev-hato/actions-create-release@c133eca28656c865095cec86897ae96238a4bbfb # v0.0.60
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

[リリース作成](src/create_release.ts)では`GITHUB_REF`を`target_commitish`に渡します。
同じブランチで複数の実行が重なると、同じバージョンを計算することがあります。
ワークフローファイルを変更したコミットにタグを作成する場合は、[GitHubの権限要件](https://docs.github.com/en/rest/releases/releases#create-a-release)に従い、Workflowsの書き込み権限も持つトークンを用意してください。

## 開発

[アクション定義](action.yml)は`dist/`のコードを実行します。
TypeScriptを変更したら、[ビルドスクリプト](scripts/update_dist/update_dist/build.sh)で配布ファイルを再生成してください。

`node --test`で配布ファイルのラベル判定と採番を検証できます。
