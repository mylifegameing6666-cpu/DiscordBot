# DiscordBot（日本語）

Discordサーバーへメッセージを送信し、ブラウザから予約送信を管理するNode.jsアプリです。スマートフォン・PCに対応します。

## 主な機能
- Discord OAuth2ログインと管理権限のあるサーバー選択
- テキスト、画像、動画、PDFの送信
- 1回・毎日・毎週・毎月の予約送信（SQLite保存）
- 失敗予約の確認・再試行、未実行予約のキャンセル
- 日本語・英語の画面切り替え
- セッション、CSRFチェック、レート制限、アップロード制限

## セットアップ
1. Node.js 20以上を用意し `npm install`。
2. `.env.example` を `.env` にコピー。
3. Discord Developer PortalでBotとOAuth2を設定。
4. OAuth2 Redirect URLに `https://あなたのドメイン/auth/discord/callback` を登録。
5. `.env` に `SESSION_SECRET`、`DISCORD_BOT_TOKEN`、`DISCORD_CLIENT_ID`、`DISCORD_CLIENT_SECRET`、`DISCORD_REDIRECT_URI` を設定。
6. Botをサーバーに招待し、対象チャンネルの閲覧・メッセージ送信・添付ファイル送信権限を付与。
7. `npm start` を実行し、ブラウザでアクセス。

秘密情報をGitHubへコミットしないでください。予約はサーバー側で実行されるため、アプリプロセスとBotを常時稼働させてください。

## ガイド
- 一般ユーザー: [日本語](docs/USER.ja.md) / [English](docs/USER.en.md)
- サーバーオーナー: [日本語](docs/ADMIN.ja.md) / [English](docs/ADMIN.en.md)
- [English README](README.en.md)

## 運用上の注意・制限
`data/` と `uploads/` を永続化・バックアップしてください。同じSQLite DBで複数インスタンスを起動しないでください。本番ではHTTPS、強い `SESSION_SECRET`、`NODE_ENV=production` を使用してください。繰り返しはUTCのISO日時を基準に計算します。タイムゾーン/DST対応、Embed編集、予約日時変更、複数Bot管理、監査ログ画面は未実装です。Bot TokenとOAuth設定が必要です。
