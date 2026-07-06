# Firebase Setup

## 前提

Firebase CLIは利用可能。現在のログイン候補は以下。

- `attendanceappmeta@gmail.com`
- `xscout.manager.owner@gmail.com`

新規Firebaseプロジェクトは外部アカウント資産になるため、作成前に利用アカウントとProject IDを確定する。

## 推奨Project ID

```text
repebell
repebell-prod
repebell-YYYYMMDD
```

Project IDは全Firebase/Google Cloudで一意である必要がある。

## 作成手順

### 1. 利用アカウント確認

```bash
firebase login:list
firebase login:use <account>
```

### 2. Firebaseプロジェクト作成

```bash
firebase projects:create <project-id> --display-name "リピベル"
```

既存プロジェクトを使う場合は作成せず、次へ進む。

### 3. ローカル紐付け

```bash
cp .firebaserc.example .firebaserc
```

`.firebaserc` の `YOUR_FIREBASE_PROJECT_ID` を実Project IDへ置き換える。

### 4. Firestore有効化

Firebase Consoleで以下を行う。

- Firestore Databaseを作成
- Production modeで開始
- ロケーションを選択

個人利用MVPでは、主利用地域に近いロケーションを選ぶ。

### 5. Authentication有効化

Firebase Consoleで以下を行う。

- Authenticationを有効化
- Sign-in methodでAnonymousを有効化

### 6. Cloud Messaging確認

Firebase Consoleで以下を確認する。

- Cloud Messagingが利用可能であること
- Web Push certificatesのVAPID keyを作成または確認する

### 7. Web App設定

Firebase ConsoleでWeb Appを追加し、設定値を `.env` に入れる。

```bash
cp .env.example .env
```

`.env` に以下を入力する。

```text
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_FIREBASE_VAPID_KEY=
```

## デプロイ

```bash
npm run build
firebase deploy --only hosting,firestore
```

## 現在のローカル設定

- Hosting public directory: `dist`
- Firestore rules: `firestore.rules`
- Firestore indexes: `firestore.indexes.json`
- SPA rewrite: `** -> /index.html`

## 現在のプロジェクト状態

- Project ID: `repebell`
- Firebase CLI account: `playeriloverugby@gmail.com`
- Web App: `リピベル Web`
- Hosting URL: `https://repebell.web.app`
- Firestore location: `asia-northeast1`
- Firestore rules/indexes: deployed
- Hosting: deployed
- `.env`: Firebase Web App設定反映済み
- `VITE_FIREBASE_VAPID_KEY`: configured
- Anonymous Authentication: connectivity checked
- Firestore authenticated write/read: checked

## Console確認

Firebase Consoleで以下を確認済み。

- Authenticationが有効であること
- Sign-in methodでAnonymousが有効であること
- Cloud MessagingのWeb Push certificatesでVAPID keyを作成し、`.env` の `VITE_FIREBASE_VAPID_KEY` に設定すること
