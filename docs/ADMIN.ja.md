# サーバーオーナー向け導入ガイド（日本語）

## 1. Discordアプリ作成
Discord Developer Portalでアプリを作成し、Botを追加します。Bot Tokenは秘密情報です。GitHubや公開チャットに貼らないでください。

## 2. Bot招待
Botを対象サーバーに招待します。対象チャンネルで必要な権限は閲覧、メッセージ送信、添付ファイル送信です。Administrator権限を安易に付与しないでください。

## 3. OAuth2
OAuth2 Redirect URLに公開URLの `/auth/discord/callback` を登録し、`.env` の `DISCORD_CLIENT_ID`、`DISCORD_CLIENT_SECRET`、`DISCORD_REDIRECT_URI` を設定します。スコープは `identify` と `guilds` です。

## 4. 起動
Node.js 20以上を用意し `npm install`。`.env.example` を `.env` にコピーし、`SESSION_SECRET` を長いランダム文字列に変更します。HTTPSのリバースプロキシ配下で `NODE_ENV=production` にして `npm start`。

## 5. 運用とセキュリティ
`.env` をGit管理しないでください。`data/` と `uploads/` を永続化・バックアップしてください。同じSQLite DBを複数インスタンスで共有しないでください。Botとアプリが停止中は予約送信されません。アップロード上限は `MAX_UPLOAD_MB` で設定します。

現在はテキストと1ファイル送信、予約作成・一覧・キャンセル・再試行、日本語/英語UIに対応。Embed編集、予約日時変更、タイムゾーン/DST対応、複数Bot管理、監査ログ画面は未実装です。
