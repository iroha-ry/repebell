# 016 初期表示権限エラー・FCM token再同期・UI調整

## 現状の動作

- メールログイン後、未作成の当日 `dose_records/{uid_yyyyMMdd}` を読むとFirestore Rulesで拒否され、未服用バッジ下に `Missing or insufficient permissions.` が表示される。
- FCM tokenは通知許可ボタン押下時だけ保存される。
- 通知時刻の入力ボックスが他のフォーム入力と見た目上揃っていない。
- UI全体にもう少し磨き込み余地がある。

## 期待する動作

- 未作成の日別記録を読んでも権限エラーにならず、未服用状態として表示できる。
- 通知許可済み端末では、ログイン後または設定画面表示時にFCM tokenを再取得して保存できる。
- 通知時刻、数値入力、テキスト入力の見た目が揃う。
- 既存の操作性を変えずに、画面全体の見た目を少し整える。

## 操作フロー

1. メールログインする。
2. ホーム画面で未服用バッジ下に権限エラーが出ない。
3. 設定画面を開く。
4. 通知許可済みの場合はFCM tokenが再保存される。
5. 通知時刻などの入力UIが揃っている。

## UI参考（既存画面）

- `src/pages/HomePage.tsx`
- `src/pages/SettingsPage.tsx`
- `src/features/reminder/components/NotificationSettingsForm.tsx`
- `src/styles/global.css`

## 技術方針

- Firestore Rulesの `dose_records` は `get` と `list` を分け、未作成docの単体取得はdoc IDがログインuidに紐づく場合に許可する。
- FCM tokenは一時値ではないがローテーションされ得るため、通知許可済みなら `getToken` を再実行してFirestoreへ保存する。
- 通知許可を新たに求める操作と、許可済みtokenの同期処理を分ける。
- UI調整はCSS中心に留め、画面構成は変えない。

## 対象ファイル（推定）

- `firestore.rules`
- `src/firebase/firebaseMessaging.ts`
- `src/features/reminder/hooks/useFcmToken.ts`
- `src/styles/global.css`
- `docs/残タスク一覧.md`

## 完了条件

- `npm run build` が通る。
- `firebase deploy --only firestore:rules --project repebell` が通る。
- `firebase deploy --only hosting --project repebell` が通る。
- 公開URLがHTTP 200で返る。
- FCM tokenの扱いについて回答に明記する。

## レビュー指摘

- なし

## 備考

- FCM tokenは永続IDとして扱えるが、ブラウザ/端末/権限状態/Service Worker/VAPID key変更などで変わる可能性がある。
- `npm run build` 成功。
- `firebase deploy --only firestore:rules --project repebell` 成功。
- `firebase deploy --only hosting --project repebell` 成功。
- `https://repebell.web.app` がHTTP 200で返ることを確認。
