# PROJECT_STRUCTURE.md

## 基本方針

リピベルは、React + Vite + TypeScriptによるPWAフロントエンドと、Firebase Hosting、Authentication、Firestore、FCM、Cloud Functions、Cloud Schedulerで構成する。

実装時は `docs/repebell-design.md` を正とし、以下の責務分離を守る。

- UIは `src/pages/` と `src/features/*/components/` に置く。
- 状態取得、購読、画面用の集約処理は `src/features/*/hooks/` に置く。
- FirestoreやCloud Functionsとの通信は `src/features/*/repositories/` または `src/firebase/` に置く。
- 型定義は `src/features/*/types/` に置く。
- Firebase初期化、Auth、Messaging、FirestoreのSDKラッパーは `src/firebase/` に置く。
- Cloud Functionsの処理本体は `functions/src/{domain}/` または `functions/src/shared/` に置く。
- `functions/src/index.ts` はexport集約を主目的にする。

## 推奨ディレクトリ構成

```text
リピベル/
  AGENTS.md
  docs/
    repebell-design.md
    PROJECT_STRUCTURE.md
    残タスク一覧.md

  tasks/
    active/
    done/

  task-review/

  public/
    icons/
      icon-192.png
      icon-512.png
    manifest.json
    firebase-messaging-sw.js

  src/
    main.tsx
    App.tsx

    firebase/
      firebaseApp.ts
      firebaseAuth.ts
      firebaseMessaging.ts
      firebaseFirestore.ts

    features/
      reminder/
        components/
          TodayDoseCard.tsx
          DoseCalendar.tsx
          DoseCalendarDay.tsx
          TakenButton.tsx
          SnoozeButton.tsx
          NotificationSettingsForm.tsx

        hooks/
          useDoseRecord.ts
          useDoseCalendar.ts
          useNotificationSettings.ts
          useNotificationRun.ts
          useFcmToken.ts
          useStreak.ts

        repositories/
          doseRecordRepository.ts
          notificationRepository.ts

        types/
          doseTypes.ts
          notificationTypes.ts

    pages/
      HomePage.tsx
      SettingsPage.tsx
      RecordDetailPage.tsx
      SetupPage.tsx

  functions/
    src/
      index.ts
      notifications/
        scheduledNotification.ts
        sendPushNotification.ts
        notificationLogic.ts
      shared/
        firestore.ts
        time.ts

  firebase.json
  firestore.rules
  package.json
  vite.config.ts
```

## フロントエンド責務

### `src/pages/`

ルーティング単位の画面を置く。ページはUIの組み立てに集中し、Firestoreの直接操作や通知ロジックを持たない。

### `src/features/reminder/components/`

リマインダー機能の表示部品を置く。ボタン、カード、カレンダー、設定フォームなど、画面内で再利用されるUIを配置する。

### `src/features/reminder/hooks/`

画面から使う状態取得と操作をまとめる。Repositoryを呼び出し、コンポーネントが扱いやすい形へ整える。

### `src/features/reminder/repositories/`

Firestore、Firebase Messaging、Cloud Functionsとの通信を置く。データ保存・取得・更新の正本はここに集約する。

### `src/features/reminder/types/`

服用記録、通知設定、通知実行状態、カレンダー状態などの型を置く。

### `src/firebase/`

Firebase SDKの初期化とサービス別の接続口を置く。環境変数の読み込み、SDKインスタンス生成、共通設定を担当する。

## Cloud Functions責務

### `functions/src/index.ts`

外部公開するscheduled function、callable function、HTTP functionのexportを集約する。通知判定やFirestore更新の本体は置かない。

### `functions/src/notifications/`

通知関連のドメイン処理を置く。

- 初回通知判定
- 再通知判定
- 最大再通知回数到達時の飲み忘れ判定
- FCM送信
- `notification_runs` と `dose_records` の更新

### `functions/src/shared/`

Firestore Admin SDK、日時処理、入力検証、共通型など、複数ドメインで使う処理を置く。

## データ構造方針

Firestoreの正本は `docs/repebell-design.md` のデータ設計に従う。

```text
users/{uid}
notification_settings/{uid}
notification_runs/{uid}
dose_records/{uid_yyyyMMdd}
```

`dose_records` はカレンダー表示、服用済み判定、飲み忘れ判定の正本として扱う。

## 命名方針

- ファイル名はReactコンポーネントを `PascalCase.tsx`、hooksを `useXxx.ts`、それ以外を `camelCase.ts` にする。
- Firestore上の状態値は設計書の `pending / notifying / taken / missed / skipped` を使用する。
- 通知停止理由は設計書の `taken / max_retry_reached / notification_disabled` を使用する。
- アプリ内文言は日本語を基本にする。

## 実装順序方針

初期実装は `docs/repebell-design.md` の「実装ステップ」を基準に進める。

1. Firebaseプロジェクト作成
2. PWAフロント作成
3. 匿名ログイン実装
4. 設定画面実装
5. FCM token取得
6. ホーム画面実装
7. Cloud Functions実装
8. 記録詳細画面実装
9. 動作確認

実装時は、UIだけで完結する仮実装とFirebase連携済み実装を混在させる場合、仮実装であることと置き換え条件を明記する。
