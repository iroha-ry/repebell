# リピベル / RepeBell 設計書

## 1. 概要

本アプリは、毎日決められた時間にiPhoneへ通知を行い、ユーザーが「飲んだ」操作を行うまで、設定した間隔で再通知を続けるPWAアプリである。

用途はピルの飲み忘れ防止を想定する。

ただし、iPhoneのホーム画面上では用途が直接分かりにくいように、アプリ名はピル感を出さない名称にする。

## 2. アプリ名

### 表示名

```text
リピベル
```

### 英語名

```text
RepeBell
```

### 命名意図

```text
Repeat + Bell
繰り返し知らせるベル
```

ホーム画面上では、ピルや薬を直接連想しにくい名称にする。

## 3. アイコン方針

アイコンはユーザー指定の画像を使用する。

本設計書ではアイコン画像の内容は固定しない。

### 方針

- ホーム画面用アイコンは別途設定
- ピルや薬を直接連想する画像にするかどうかはユーザー判断
- PWAの `manifest.json` で指定する

### 想定ファイル

```text
public/icons/icon-192.png
public/icons/icon-512.png
```

## 4. アプリ内の方針

ホーム画面上の名称は汎用的にするが、アプリを開いた後のUIはピル服用管理として分かりやすくする。

### 方針

```text
ホーム画面名
→ リピベル

アプリ内
→ ピル服用リマインダー
```

アプリ内では以下のような文言を使用してよい。

- 今日のピル
- 飲んだ
- あとで通知
- 服用済み
- 飲み忘れ
- 連続服用日数

## 5. 目的

ユーザーが毎日決まった時間にピルを飲めるように通知する。

通知後、ユーザーが「飲んだ」ボタンを押すまで、設定した間隔で再通知を行う。

また、カレンダー上に服用記録をスタンプ表示し、日々の服用状況を確認できるようにする。

## 6. 対象環境

### 6.1 主対象

- iPhone

### 6.2 実行形態

- PWA
- Safariからホーム画面に追加して利用
- Firebase Hostingで配信

### 6.3 対応想定

- iPhone
- iPad
- PCブラウザ

ただし、主な動作確認対象はiPhoneとする。

## 7. 重要な前提

### 7.1 PWA単体では通知タイマーを安定実行しない

iPhone上のPWAは、バックグラウンドでJavaScriptを常時実行できない。

そのため、通知タイミングの管理は端末側ではなく、Firebase側で行う。

### 7.2 通知はサーバー側からPush通知する

通知の送信は以下の構成で行う。

```text
Cloud Scheduler
↓
Cloud Functions
↓
Firestore確認
↓
Firebase Cloud Messaging
↓
iPhone PWA通知
```

### 7.3 Schedulerは通知そのものではなく判定処理

Cloud Schedulerは1分おきに起動する。

ただし、1分おきに通知を送るわけではない。

Cloud Functions側でFirestoreの設定と状態を確認し、通知すべきタイミングの場合だけ通知を送信する。

### 例

```text
通知時刻: 21:00
再通知間隔: 10分

21:00 初回通知
21:10 再通知
21:20 再通知
21:30 再通知
ユーザーが「飲んだ」を押したら停止
翌日21:00に再び初回通知
```

## 8. 採用機能

本アプリでは以下の機能を採用する。

### 8.1 毎日決まった時刻に通知

ユーザーが設定した時刻に、毎日1回通知を行う。

### 例

```text
毎日 21:00 に通知
```

### 8.2 飲むまでX分おきに再通知

初回通知後、ユーザーが「飲んだ」を押すまで、設定した間隔で再通知する。

### 例

```text
10分おき
15分おき
30分おき
```

### 8.3 「飲んだ」ボタン

ユーザーがピルを飲んだ後に押すボタン。

押下時に以下を行う。

- 今日の服用記録を「服用済み」にする
- 飲んだ時刻を記録する
- 今日の再通知を停止する
- カレンダーにスタンプを表示する

### 8.4 「あとで通知」ボタン

今すぐ飲めない場合に使うボタン。

押下時に、次回通知予定時刻を現在時刻から設定間隔後に更新する。

### 例

```text
再通知間隔: 10分

21:00 通知
21:03 あとで通知
21:13 再通知
```

### 8.5 飲み忘れ判定

一定回数または一定時間の再通知後も「飲んだ」が押されない場合、その日は「飲み忘れ」として記録する。

ただし、医療的な判断や指示はアプリ側では行わない。

### 8.6 今日の状態を大きく表示

ホーム画面上部に、今日の服用状態を分かりやすく表示する。

### 状態例

```text
未服用
通知中
服用済み
飲み忘れ
```

### 8.7 飲んだ時刻の記録

「飲んだ」ボタンを押した時刻を記録する。

### 表示例

```text
予定時刻: 21:00
服用時刻: 21:07
```

### 8.8 連続服用日数

連続して服用済みになっている日数を表示する。

### 表示例

```text
連続服用: 12日
```

### 8.9 カレンダー表示

ホーム画面に月間カレンダーを表示し、日ごとの状態をスタンプで表示する。

### 表示例

```text
2026年7月

日 月 火 水 木 金 土
      1  2  3  4
      💊 💊 💊 ⏰
5  6  7  8  9 10 11
💊 💊 ⚠️ -  -  -  -
```

## 9. MVP仕様

初期リリースでは以下を実装する。

```text
- PWA対応
- Firebase Hosting
- 匿名ログイン
- 毎日指定時刻に通知
- 飲むまでX分おきに再通知
- 通知ON/OFF
- 通知時刻設定
- 再通知間隔設定
- 最大再通知回数設定
- 今日のピル状態表示
- 飲んだボタン
- あとで通知ボタン
- 飲んだ時刻の記録
- カレンダー表示
- スタンプ表示
- 飲み忘れ判定
- 連続服用日数
```

## 10. MVPでは実装しないもの

初期実装では以下は対象外とする。

```text
- 複数リマインダー
- 複数種類の薬管理
- 休薬日管理
- 偽薬日管理
- 曜日指定
- 祝日除外
- Googleログイン
- 複数端末同期
- 通知から直接「飲んだ」を押す機能
- 医療的な飲み忘れ時の対応案内
- 服薬アドバイス
```

## 11. 画面設計

### 11.1 ホーム画面

ホーム画面では、今日の状態と月間カレンダーを表示する。

### 表示内容

- 今日のピル状態
- 次回通知予定
- 飲んだボタン
- あとで通知ボタン
- 連続服用日数
- 月間カレンダー
- 日別スタンプ

### 未服用状態

```text
今日のピル

まだ記録されていません
通知予定: 21:00

[飲んだ]
```

### 通知中状態

```text
今日のピル

まだ飲んだ記録がありません
次回通知: 21:10

[飲んだ]
[あとで通知]
```

### 服用済み状態

```text
今日のピル

服用済み 💊
服用時刻: 21:03

連続服用: 12日
```

### 飲み忘れ状態

```text
今日のピル

飲み忘れとして記録されています
```

### 11.2 設定画面

通知や再通知に関する設定を行う。

### 項目

- 通知ON/OFF
- 通知時刻
- 再通知間隔
- 最大再通知回数
- 通知メッセージ
- 通知許可ボタン
- 保存ボタン

### UI例

```text
通知設定

通知
[ON / OFF]

通知時刻
[21:00]

再通知間隔
[10] 分おき

最大再通知回数
[24] 回

通知メッセージ
[ピルを飲む時間です]

[通知を許可する]
[保存する]
```

### 11.3 記録詳細画面

カレンダーの日付をタップした場合に、その日の詳細を表示する。

### 表示内容

- 日付
- 状態
- 予定時刻
- 服用時刻
- 通知回数
- メモ

### UI例

```text
2026年7月3日

状態: 服用済み
予定時刻: 21:00
服用時刻: 21:07
通知回数: 2回
```

## 12. スタンプ設計

カレンダーには状態ごとにスタンプを表示する。

| 状態 | 表示 | 説明 |
|---|---|---|
| pending | 空白 | まだ通知前 |
| notifying | ⏰ | 通知中 |
| taken | 💊 | 服用済み |
| missed | ⚠️ | 飲み忘れ |
| skipped | - | 対象外 |

MVPでは以下を使用する。

```text
服用済み: 💊
通知中: ⏰
飲み忘れ: ⚠️
対象外: -
```

## 13. 通知設計

### 13.1 初回通知

毎日、設定した時刻になったら1回通知する。

### 通知文言

```text
ピルを飲む時間です
飲んだらアプリで記録してください
```

### 13.2 再通知

「飲んだ」が押されるまで、設定間隔で再通知する。

### 通知文言

```text
まだ飲んだ記録がありません
飲んだらアプリで記録してください
```

### 13.3 通知を止める条件

以下のいずれかで通知を止める。

```text
- ユーザーが「飲んだ」を押す
- 最大再通知回数に到達する
- 通知設定がOFFになる
```

## 14. 最大再通知回数

### 14.1 デフォルト

```text
24回
```

### 例

```text
再通知間隔: 10分
最大再通知回数: 24回

最大で約4時間通知する
```

### 14.2 上限

```text
288回
```

### 例

```text
再通知間隔: 5分
最大再通知回数: 288回

最大で約24時間通知する
```

ただし、実運用では24回程度を推奨する。

### 14.3 理由

無料枠だけで考えると、個人利用なら再通知回数はかなり余裕がある。

ただし、ユーザー体験や通知疲れを考えると、無制限に通知し続けるより、最大回数を設定した方が安全。

## 15. 技術構成

### 15.1 フロントエンド

```text
Vite
React
TypeScript
Firebase JavaScript SDK
Service Worker
PWA manifest
```

### 15.2 バックエンド / インフラ

```text
Firebase Hosting
Firebase Authentication
Firestore
Firebase Cloud Messaging
Cloud Functions for Firebase
Cloud Scheduler
```

### 15.3 推奨理由

このアプリは画面数が少なく、PWA、Service Worker、FCM通知が中心になる。

そのため、Flutter WebよりもReact + Viteの方がシンプルに実装しやすい。

## 16. Firebase構成

```text
PWA
  ├─ Firebase Hosting
  ├─ Firebase Authentication
  │   └─ Anonymous Authentication
  ├─ Firestore
  │   ├─ users
  │   ├─ notification_settings
  │   ├─ notification_runs
  │   └─ dose_records
  ├─ Firebase Cloud Messaging
  ├─ Cloud Functions
  └─ Cloud Scheduler
```

## 17. データ設計

### 17.1 users

ユーザー情報を保持する。

```text
users/{uid}
```

| フィールド | 型 | 説明 |
|---|---|---|
| createdAt | Timestamp | 作成日時 |
| updatedAt | Timestamp | 更新日時 |
| lastSeenAt | Timestamp | 最終アクセス日時 |

### 17.2 notification_settings

通知設定を保持する。

```text
notification_settings/{uid}
```

| フィールド | 型 | 説明 |
|---|---|---|
| enabled | boolean | 通知ON/OFF |
| hour | number | 通知時 |
| minute | number | 通知分 |
| intervalMinutes | number | 再通知間隔 |
| maxRetryCount | number | 最大再通知回数 |
| message | string | 通知本文 |
| timezone | string | タイムゾーン |
| fcmToken | string | FCMトークン |
| createdAt | Timestamp | 作成日時 |
| updatedAt | Timestamp | 更新日時 |

### 例

```json
{
  "enabled": true,
  "hour": 21,
  "minute": 0,
  "intervalMinutes": 10,
  "maxRetryCount": 24,
  "message": "ピルを飲む時間です",
  "timezone": "Asia/Tokyo",
  "fcmToken": "xxxxx"
}
```

### 17.3 notification_runs

その日の通知状態を保持する。

```text
notification_runs/{uid}
```

| フィールド | 型 | 説明 |
|---|---|---|
| active | boolean | 再通知中か |
| runDate | string | 対象日 yyyy-MM-dd |
| startedAt | Timestamp | 初回通知日時 |
| lastNotifiedAt | Timestamp | 最終通知日時 |
| nextNotifyAt | Timestamp | 次回通知予定日時 |
| retryCount | number | 再通知回数 |
| stoppedAt | Timestamp | 停止日時 |
| stopReason | string | 停止理由 |

### stopReason

```text
taken
max_retry_reached
notification_disabled
```

### 17.4 dose_records

服用記録を保持する。

```text
dose_records/{uid_yyyyMMdd}
```

| フィールド | 型 | 説明 |
|---|---|---|
| uid | string | ユーザーID |
| dateKey | string | yyyyMMdd |
| yearMonth | string | yyyy-MM |
| scheduledAt | Timestamp | 予定時刻 |
| takenAt | Timestamp | 服用時刻 |
| status | string | 状態 |
| stamp | string | カレンダー表示用 |
| createdAt | Timestamp | 作成日時 |
| updatedAt | Timestamp | 更新日時 |

### status

```text
pending
notifying
taken
missed
skipped
```

### 例

```json
{
  "uid": "xxxxx",
  "dateKey": "20260703",
  "yearMonth": "2026-07",
  "scheduledAt": "...",
  "takenAt": "...",
  "status": "taken",
  "stamp": "💊"
}
```

## 18. 通知ロジック

### 18.1 Scheduler

Cloud Schedulerを1分おきに実行する。

```text
* * * * *
```

### 18.2 初回通知判定

以下を満たす場合に初回通知を送信する。

```text
enabled = true
かつ
今日の通知がまだ開始されていない
かつ
現在時刻 >= 今日の設定時刻
```

送信後、以下を作成または更新する。

```text
notification_runs/{uid}
  active = true
  runDate = 今日
  startedAt = 現在時刻
  lastNotifiedAt = 現在時刻
  nextNotifyAt = 現在時刻 + intervalMinutes
  retryCount = 0
```

```text
dose_records/{uid_yyyyMMdd}
  status = notifying
  scheduledAt = 設定時刻
  stamp = ⏰
```

### 18.3 再通知判定

以下を満たす場合に再通知を送信する。

```text
enabled = true
かつ
notification_runs.active = true
かつ
notification_runs.runDate = 今日
かつ
現在時刻 >= nextNotifyAt
かつ
retryCount < maxRetryCount
```

送信後、以下を更新する。

```text
lastNotifiedAt = 現在時刻
nextNotifyAt = 現在時刻 + intervalMinutes
retryCount = retryCount + 1
```

### 18.4 飲んだ判定

ユーザーが「飲んだ」を押した場合、以下を更新する。

```text
notification_runs/{uid}
  active = false
  stoppedAt = 現在時刻
  stopReason = taken
```

```text
dose_records/{uid_yyyyMMdd}
  status = taken
  takenAt = 現在時刻
  stamp = 💊
```

### 18.5 あとで通知

ユーザーが「あとで通知」を押した場合、以下を更新する。

```text
notification_runs/{uid}
  nextNotifyAt = 現在時刻 + intervalMinutes
```

状態は通知中のままにする。

### 18.6 最大再通知到達

最大再通知回数に到達した場合、以下を更新する。

```text
notification_runs/{uid}
  active = false
  stoppedAt = 現在時刻
  stopReason = max_retry_reached
```

```text
dose_records/{uid_yyyyMMdd}
  status = missed
  stamp = ⚠️
```

## 19. Firestore Security Rules方針

ユーザーは自分のデータのみ読み書きできるようにする。

対象コレクションは以下。

```text
users/{uid}
notification_settings/{uid}
notification_runs/{uid}
dose_records/{uid_yyyyMMdd}
```

基本条件は以下。

```text
request.auth != null
request.auth.uid == uid
```

`dose_records` はドキュメントIDが `{uid_yyyyMMdd}` になるため、ドキュメント内の `uid` と `request.auth.uid` の一致を確認する。

Cloud FunctionsはAdmin SDKで実行する。

## 20. ディレクトリ構成案

```text
repebell/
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
      scheduledNotification.ts
      sendPushNotification.ts
      notificationLogic.ts

  firebase.json
  firestore.rules
  package.json
  vite.config.ts
```

## 21. 実装ステップ

### 21.1 Step 1: Firebaseプロジェクト作成

- Firebaseプロジェクト作成
- Firebase Hosting有効化
- Firestore有効化
- Firebase Authentication有効化
- Anonymous Authentication有効化
- Firebase Cloud Messaging設定

### 21.2 Step 2: PWAフロント作成

- Vite + React + TypeScript作成
- manifest.json作成
- Service Worker作成
- Firebase SDK導入
- Firebase Hostingへデプロイ

### 21.3 Step 3: 匿名ログイン実装

- アプリ起動時に匿名ログイン
- uid取得
- users/{uid} 作成

### 21.4 Step 4: 設定画面実装

- 通知ON/OFF
- 通知時刻
- 再通知間隔
- 最大再通知回数
- 通知メッセージ
- Firestore保存

### 21.5 Step 5: FCM token取得

- 通知許可ボタン実装
- FCM token取得
- Firestoreへ保存
- iPhone実機で確認

### 21.6 Step 6: ホーム画面実装

- 今日のピル状態カード
- 飲んだボタン
- あとで通知ボタン
- カレンダー表示
- スタンプ表示
- 連続服用日数表示

### 21.7 Step 7: Cloud Functions実装

- Scheduler関数作成
- 通知対象取得
- 初回通知判定
- 再通知判定
- 最大再通知判定
- FCM送信
- notification_runs更新
- dose_records更新

### 21.8 Step 8: 記録詳細画面実装

- 日別記録表示
- 予定時刻表示
- 服用時刻表示
- 通知回数表示

### 21.9 Step 9: 動作確認

- iPhoneでホーム画面追加
- 通知許可
- 指定時刻通知
- 再通知
- あとで通知
- 飲んだボタン
- カレンダー反映
- 翌日再通知
- 最大再通知到達時の飲み忘れ判定

## 22. 注意事項

### 22.1 医療判断はしない

本アプリは服用記録と通知を行うだけのアプリとする。

以下のような医療的な判断は行わない。

```text
- 飲み忘れ時に何錠飲むべきか
- 避妊効果があるかどうか
- 追加避妊が必要かどうか
- 体調に応じた服用指示
```

必要に応じて、以下のような案内文のみ表示する。

```text
飲み忘れ時の対応は、薬の説明書または医師・薬剤師の指示を確認してください。
```

### 22.2 ホーム画面名とアプリ内用途を分ける

ホーム画面上の名称は「リピベル」とし、ピル用途を直接出さない。

アプリ内では、ピル服用管理として分かりやすく表示する。

## 23. 将来的な拡張案

初期実装後、必要に応じて以下を検討する。

```text
- 休薬日管理
- 偽薬日管理
- 21錠/28錠タイプ対応
- 曜日指定
- 複数リマインダー
- 服用メモ
- 通知履歴
- 月別レポート
- Googleログイン
- 複数端末同期
- 通知から直接記録する機能
```

## 24. 採用方針まとめ

```text
アプリ名:
リピベル / RepeBell

ホーム画面:
ピル感を出さない名称
アイコンはユーザー指定

アプリ内:
ピル服用リマインダーとして明確に表示

通知:
毎日決まった時間に1回
飲むまでX分おきに再通知
飲んだら停止

ホーム:
今日のピル状態カード
飲んだボタン
あとで通知ボタン
カレンダー
スタンプ
連続服用日数

記録:
服用時刻
日別状態
飲み忘れ
```

## 25. 最終構成

```text
iPhoneホーム画面
  表示名: リピベル
  アイコン: ユーザー指定

PWAアプリ
  ホーム:
    今日のピル
    飲んだ
    あとで通知
    カレンダー
    スタンプ
    連続服用日数

Firebase
  Hosting:
    PWA配信

  Auth:
    匿名ログイン

  Firestore:
    users
    notification_settings
    notification_runs
    dose_records

  Cloud Scheduler:
    1分おきに通知判定を起動

  Cloud Functions:
    初回通知判定
    再通知判定
    飲み忘れ判定
    FCM送信

  FCM:
    iPhone PWAへPush通知
```
