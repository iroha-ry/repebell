# 014 Cloud Functions Node.js 22更新

## 現状の動作

- Cloud Functions `scheduledNotification` はNode.js 20ランタイムでデプロイされている。
- Firebase CLIのデプロイ時にNode.js 20の非推奨警告が出ている。

## 期待する動作

- Cloud Functionsの実行ランタイムをNode.js 22へ更新する。
- `scheduledNotification` がNode.js 22で再デプロイされ、Cloud Schedulerから引き続き起動する。

## 操作フロー

1. FunctionsのNode.jsランタイム設定を更新する。
2. Functionsのbuild/lintを実行する。
3. Cloud Functionsへ再デプロイする。
4. デプロイ済みFunctionのruntimeと直近ログを確認する。

## UI参考（既存画面）

- UI変更なし。

## 技術方針

- Firebase公式ドキュメントのNode.jsランタイム設定方針に従い、`functions/package.json` の `engines.node` を `22` に更新する。
- `firebase.json` にはruntimeを重複指定しない。既存どおり `functions/package.json` を正とする。
- `functions/src/index.ts` や通知判定ロジックは変更しない。

## 対象ファイル（推定）

- `functions/package.json`
- `functions/package-lock.json`
- `docs/残タスク一覧.md`

## 完了条件

- `npm --prefix functions run build` が通る。
- `npm --prefix functions run lint` が通る。
- `firebase deploy --only functions --project repebell` が通る。
- `firebase functions:list --project repebell` で `scheduledNotification` のruntimeがNode.js 22相当で確認できる。
- 直近ログでCloud Scheduler起動が正常終了している。

## レビュー指摘

- なし

## 備考

- Firebase公式ドキュメントではCloud Functions for Firebaseの対応Node.jsランタイムとしてNode.js 22が記載されている。
- `functions/package.json` と `functions/package-lock.json` の `engines.node` を `22` に更新済み。
- `npm --prefix functions run build` は成功済み。
- `npm --prefix functions run lint` は成功済み。
- `firebase deploy --only functions --project repebell` は成功済み。
- `firebase functions:list --project repebell` で `scheduledNotification` のruntimeが `nodejs22` になっていることを確認済み。
- `firebase functions:log --only scheduledNotification --project repebell -n 20` でNode.js 22 revision `schedulednotification-00002-gez` のScheduler起動がHTTP 200、`errors: 0` で完了していることを確認済み。
- デプロイ時に `firebase-functions` の旧バージョン警告が出ているため、別タスクで依存更新を検討する。
- デプロイ時にCompute Engine API未有効の警告が出るが、既存の `994699891683-compute@developer.gserviceaccount.com` へfallbackしてデプロイとScheduler実行は成功している。
