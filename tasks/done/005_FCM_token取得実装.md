# 005 FCM token取得実装

## 現状の動作

- Firebase SDK導入済み。
- 匿名ログイン実装済み。
- 通知設定画面実装済み。
- FCM token取得処理と通知許可ボタンは未実装。

## 期待する動作

- 設定画面から通知許可を要求できる。
- Firebase Messaging対応ブラウザではFCM tokenを取得できる。
- 取得したFCM tokenを `notification_settings/{uid}` に保存できる。
- Firebase未設定、VAPID key未設定、未ログイン、ブラウザ未対応、通知拒否時に理由を表示する。

## 操作フロー

1. `.env` にFirebase設定値と `VITE_FIREBASE_VAPID_KEY` を入れる。
2. Firebase Authenticationの匿名ログインとFCMを有効化する。
3. 設定画面を開く。
4. 「通知を許可する」を押す。
5. ブラウザの通知許可に同意する。
6. FCM tokenが `notification_settings/{uid}.fcmToken` に保存される。

## UI参考（既存画面）

- `docs/repebell-design.md` の「11.2 設定画面」

## 技術方針

- FCM token取得は `src/features/reminder/hooks/useFcmToken.ts` に置く。
- token保存は `notificationSettingsRepository.ts` に関数を追加する。
- Firebase MessagingのService Worker登録と `getToken()` は `src/firebase/firebaseMessaging.ts` に置く。
- UIは `NotificationSettingsForm.tsx` に通知許可ボタンと状態表示を追加する。
- iPhone PWAでの実通知確認は後続の動作確認タスクで扱う。

## 対象ファイル（推定）

- `src/firebase/firebaseMessaging.ts`
- `src/features/reminder/hooks/useFcmToken.ts`
- `src/features/reminder/repositories/notificationSettingsRepository.ts`
- `src/features/reminder/components/NotificationSettingsForm.tsx`
- `src/pages/SettingsPage.tsx`
- `public/firebase-messaging-sw.js`
- `src/styles/global.css`
- `docs/残タスク一覧.md`

## 完了条件

- 通知許可ボタンが表示される。
- FCM token取得処理が実装されている。
- token保存処理が `notification_settings/{uid}` に対して実装されている。
- 未設定・未対応時にクラッシュせず理由を表示する。
- `npm run typecheck` が通る。
- `npm run build` が通る。

## レビュー指摘

- なし

## 備考

- 実機iPhoneでの通知到達確認は、Cloud Functions/FCM送信実装後に行う。
- `npm run typecheck` と `npm run build` は成功済み。
- Firebase SDK追加後のchunk size警告は継続。ビルドは成功している。
