# 011 Firebase初期セットアップ

## 現状の動作

- フロントエンドはFirebase SDKを使う実装になっている。
- `.env.example` は作成済み。
- Firebase Hosting、Firestore Rules、Firestore Indexesのローカル設定ファイルは未作成。
- 実FirebaseプロジェクトIDは未確定。

## 期待する動作

- Firebase Hostingで `dist/` を配信する設定がある。
- Firestore Security Rulesが定義されている。
- `dose_records` の月間取得に必要なFirestore Indexが定義されている。
- 実プロジェクト作成・有効化に必要な手順が明文化されている。

## 操作フロー

1. FirebaseプロジェクトIDを決める。
2. Firebase CLIでプロジェクトを作成または既存プロジェクトを紐付ける。
3. Firebase ConsoleでAuthentication、Anonymous、Firestore、Cloud Messagingを有効化する。
4. Firebase Web App設定値を `.env` に入れる。
5. `npm run build` 後にHostingへデプロイする。

## UI参考（既存画面）

- UI変更なし。

## 技術方針

- `firebase.json` はViteの `dist/` をHosting配信対象にする。
- SPAとして全パスを `/index.html` にrewriteする。
- `firestore.rules` はログイン済みユーザーが自分のデータのみ読める/書ける方針にする。
- `firestore.indexes.json` に `dose_records` の `uid + yearMonth` 複合indexを定義する。
- 実プロジェクト作成はアカウント資産に関わるため、プロジェクトID確認後に実行する。

## 対象ファイル（推定）

- `firebase.json`
- `firestore.rules`
- `firestore.indexes.json`
- `.firebaserc.example`
- `docs/FIREBASE_SETUP.md`
- `docs/残タスク一覧.md`

## 完了条件

- Firebase Hosting/Firestore用のローカル設定が作成されている。
- 実Firebaseセットアップ手順が作成されている。
- `npm run build` が通る。

## レビュー指摘

- なし

## 備考

- 実Firebaseプロジェクト作成とConsole上の有効化は、プロジェクトIDと利用アカウントの確認後に実行する。
- Firebase CLI確認済み: `15.17.0`
- 現在のFirebase CLIログイン: `playeriloverugby@gmail.com`
- 他の利用可能アカウント: `xscout.manager.owner@gmail.com`
- 対象Firebaseプロジェクト: `repebell`
- Web App: `リピベル Web` / `1:994699891683:web:ec3106af587fbc80bfc6d6`
- Hosting URL: `https://repebell.web.app`
- Firestore: `(default)` / `asia-northeast1`
- ローカル設定ファイル作成済み: `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebaserc.example`, `docs/FIREBASE_SETUP.md`
- `.firebaserc` 作成済み。
- `.env` はWeb App SDK設定を反映済み。`VITE_FIREBASE_VAPID_KEY` のみ未設定。
- JSON妥当性確認済み。
- `npm run build` は成功済み。
- `firebase deploy --only firestore --project repebell` 成功済み。
- `firebase deploy --only hosting --project repebell` 成功済み。
- 公開URLのHTTP 200確認済み。
- `.env` 必須キー設定確認済み。
- Anonymous Authentication疎通確認済み。
- Firestore Rules越しの `users/{uid}` write/read疎通確認済み。
- `VITE_FIREBASE_VAPID_KEY` 設定確認済み。
- 疎通確認で匿名ユーザーと `users/{uid}` のテストドキュメントを1件作成済み。uid prefix: `QenE3i`
