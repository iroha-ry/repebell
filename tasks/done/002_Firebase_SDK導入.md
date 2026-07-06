# 002 Firebase SDK導入

## 現状の動作

- React + Vite + TypeScriptのPWA土台は作成済み。
- Firebase SDKは未導入。
- Firebase初期化、Auth、Firestore、Messagingの接続口は未作成。
- Firebaseプロジェクト固有の設定値は未確定。

## 期待する動作

- `firebase` パッケージが導入される。
- Vite環境変数からFirebase設定を読み込める。
- Firebase未設定時には明示的なエラーを返せる。
- Auth、Firestore、Messagingを扱うためのSDKラッパーが配置される。
- FCM用Service WorkerにもFirebase設定を渡せる下地ができる。

## 操作フロー

1. `.env.example` を参考に `.env` を作成する。
2. FirebaseプロジェクトのWebアプリ設定値を `.env` に入力する。
3. アプリを起動する。
4. 後続タスクで匿名ログイン、Firestore、FCM token取得を実装する。

## UI参考（既存画面）

- UI変更は原則なし。
- Firebase設定未完了時の表示は後続の匿名ログイン実装時に扱う。

## 技術方針

- Firebase SDK v10系またはv11系のmodular APIを使用する。
- `src/firebase/firebaseApp.ts` で初期化と設定検証を担当する。
- `src/firebase/firebaseAuth.ts`、`firebaseFirestore.ts`、`firebaseMessaging.ts` では各サービスのインスタンス取得口を提供する。
- `firebaseMessaging.ts` はブラウザ対応状況を確認し、未対応環境では安全に `null` を返せるようにする。
- 秘密情報はリポジトリへ含めない。
- `.env.example` には値名のみを記載する。

## 対象ファイル（推定）

- `package.json`
- `package-lock.json`
- `.env.example`
- `src/firebase/firebaseApp.ts`
- `src/firebase/firebaseAuth.ts`
- `src/firebase/firebaseFirestore.ts`
- `src/firebase/firebaseMessaging.ts`
- `src/vite-env.d.ts`
- `public/firebase-messaging-sw.js`

## 完了条件

- `npm install` が完了している。
- `npm run typecheck` が通る。
- `npm run build` が通る。
- Firebase設定未入力でも、import時点でアプリ全体が即クラッシュしない設計になっている。

## レビュー指摘

- なし

## 備考

- 匿名ログイン、Firestoreへのユーザー作成、FCM token取得は後続タスクで実装する。
- `npm run typecheck` と `npm run build` は成功済み。
- Firebase実プロジェクト値は未設定のため、`.env.example` をもとに後続で `.env` を作成する。
