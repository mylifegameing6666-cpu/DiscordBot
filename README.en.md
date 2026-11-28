# DiscordBot (English)

A responsive Node.js Discord bot and web dashboard for sending messages and managing scheduled posts.

## Features
- Discord OAuth2 sign-in and server selection for users with management permission
- Send text and image/video/PDF attachments
- One-time, daily, weekly, and monthly jobs stored in SQLite
- View failed jobs, retry failures, and cancel pending jobs
- Japanese/English UI
- Session cookies, CSRF checks, rate limiting, and upload restrictions

## Setup
1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env`.
3. Create a Discord application and bot in the Discord Developer Portal.
4. Register `https://YOUR_DOMAIN/auth/discord/callback` as an OAuth2 redirect URL.
5. Set `SESSION_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and `DISCORD_REDIRECT_URI` in `.env`.
6. Invite the bot with View Channel, Send Messages, and Attach Files permissions.
7. Run `npm start` and open the dashboard.

Never commit secrets. The app process and bot must stay online for scheduled jobs to execute.

## Guides
- End users: [日本語](docs/USER.ja.md) / [English](docs/USER.en.md)
- Server owners: [日本語](docs/ADMIN.ja.md) / [English](docs/ADMIN.en.md)
- [Japanese README](README.md)

## Operations and limitations
Persist and back up `data/` and `uploads/`. Do not run multiple instances against the same SQLite files. Use HTTPS and a strong session secret in production. Recurrence is calculated from UTC ISO timestamps. Timezone/DST-aware recurrence, rich embed editing, scheduled-time editing, multiple bot management, and audit-log UI are not implemented. Discord bot and OAuth credentials are required.
