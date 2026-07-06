# 018 プッシュ通知未着調査とService Worker自己完結化

## 現状の動作

- iPhone PWAでプッシュ通知が届かない。
- `firebase-messaging-sw.js` はページ側からFirebase設定を `postMessage` で受け取った後にFirebase Messagingを初期化している。
- PWAが閉じている、またはService Worker単独で起動するケースでは、ページ側からの設定受け渡しが保証されない。

## 期待する動作

- Service Worker単独起動時にもFirebase Messagingを初期化できる。
- バックグラウンド通知をService Workerで受けられる。
- Firebase設定値は秘密情報として扱わず、クライアント公開可能なWeb設定のみをビルド成果物へ含める。

## 操作フロー

1. 設定画面で通知を許可する。
2. 通知設定をONにして時刻を設定する。
3. PWAをバックグラウンドまたは閉じた状態にする。
4. Cloud Scheduler/Functionsから通知が送信される。
5. iPhoneのロック画面または通知センターに通知が表示される。

## UI参考（既存画面）

- `src/pages/SettingsPage.tsx`
- `src/features/reminder/components/NotificationSettingsForm.tsx`

## 技術方針

- `public/firebase-messaging-sw.js` を自己初期化できるテンプレートにする。
- `npm run build` 後に `.env` のFirebase Web設定を `dist/firebase-messaging-sw.js` に埋め込む。
- `getToken` 側は同じService Workerを登録するが、ページから設定を送る処理は廃止する。
- Functionsの通知判定ロジックは変更しない。

## 対象ファイル（推定）

- `public/firebase-messaging-sw.js`
- `scripts/buildMessagingSw.mjs`
- `src/firebase/firebaseMessaging.ts`
- `package.json`
- `docs/残タスク一覧.md`

## 完了条件

- `npm run build` が通る。
- `dist/firebase-messaging-sw.js` にプレースホルダーが残らない。
- Hostingへ反映できる。
- バックグラウンド通知の前提条件を回答に明記する。

## レビュー指摘

- なし

## 備考

- iOS/iPadOS 16.4以降のホーム画面追加PWAはWeb Pushの対象。
- `npm run build` 成功。
- `firebase deploy --only hosting --project repebell` 成功。
- `https://repebell.web.app` がHTTP 200で返ることを確認。
- 配信中の `/firebase-messaging-sw.js` にFirebase設定が埋め込まれ、Service Worker単独で初期化できる状態を確認。
