# 012 Cloud Scheduler連携用Cloud Functions実装

## 現状の動作

- `functions/` 配下は空に近い状態。
- Cloud Schedulerから1分おきに通知判定するFunctionは未実装。
- Firestore上の `notification_settings`、`notification_runs`、`dose_records` を使った通知判定処理は未実装。

## 期待する動作

- Cloud Schedulerで1分おきに起動するFunctionをexportできる。
- `notification_settings` の有効ユーザーを走査できる。
- 初回通知、再通知、最大再通知回数到達の判定処理を持つ。
- 処理本体は `functions/src/index.ts` に直接書かず、責務別ファイルに分ける。

## 操作フロー

1. Cloud Schedulerが1分おきにFunctionを起動する。
2. FunctionがFirestoreの通知設定と実行状態を確認する。
3. 通知すべきユーザーを判定する。
4. 通知送信処理を呼び出す。
5. `notification_runs` と `dose_records` を更新する。

## UI参考（既存画面）

- UI変更なし。

## 技術方針

- Firebase Functions v2 Schedulerを使用する。
- Admin SDKでFirestoreへアクセスする。
- `functions/src/index.ts` はexport集約にする。
- 通知判定は `functions/src/notifications/notificationLogic.ts` に置く。
- scheduled functionは `functions/src/notifications/scheduledNotification.ts` に置く。
- FCM送信本体は次タスクで拡張しやすいよう `sendPushNotification.ts` に分離する。
- FCM送信処理と最大再通知回数到達時の飲み忘れ判定は本タスク内で実装する。

## 対象ファイル（推定）

- `firebase.json`
- `functions/package.json`
- `functions/tsconfig.json`
- `functions/src/index.ts`
- `functions/src/notifications/scheduledNotification.ts`
- `functions/src/notifications/notificationLogic.ts`
- `functions/src/notifications/sendPushNotification.ts`
- `functions/src/shared/firebaseAdmin.ts`
- `functions/src/shared/time.ts`
- `docs/残タスク一覧.md`

## 完了条件

- `functions` TypeScriptがbuildできる。
- Scheduler Functionがexportされる。
- 通知判定ロジックが責務別ファイルに実装される。
- `npm --prefix functions run build` が通る。
- `npm --prefix functions run lint` が通る。
- `firebase deploy --only functions --project repebell` でCloud FunctionsとCloud Scheduler Jobが作成される。

## レビュー指摘

- なし

## 備考

- `npm --prefix functions run build` は成功済み。
- `npm --prefix functions run lint` は成功済み。
- `firebase deploy --only functions --project repebell` は成功済み。
- Cloud Functions v2 `scheduledNotification` は `asia-northeast1` に作成済み。
- Cloud Scheduler Job `firebase-schedule-scheduledNotification-asia-northeast1` は1分おき、タイムゾーン `Asia/Tokyo` で作成済み。
- Artifact Registry cleanup policyは `firebase functions:artifacts:setpolicy --location asia-northeast1 --project repebell --force` で設定済み。
- デプロイ時にNode.js 20ランタイムの非推奨警告が出ているため、別タスクでNode.js 22以降への更新を検討する。
