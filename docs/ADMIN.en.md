# Server owner setup guide (English)

## 1. Create the Discord app
Create an application in the Discord Developer Portal and add a bot. Keep the bot token secret; never commit it or share it publicly.

## 2. Invite the bot
Invite it to your server. Grant only View Channel, Send Messages, and Attach Files in the target channels. Avoid Administrator unless required.

## 3. Configure OAuth2
Register the deployed callback URL ending in `/auth/discord/callback`. Set `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and `DISCORD_REDIRECT_URI` in `.env`. Scopes are `identify` and `guilds`.

## 4. Deploy
Install Node.js 20+, run `npm install`, copy `.env.example` to `.env`, and set a long random `SESSION_SECRET`. Run behind HTTPS with `NODE_ENV=production`, then execute `npm start`.

## 5. Security and operations
Keep `.env` out of version control. Persist and back up `data/` and `uploads/`. Do not run multiple instances against the same SQLite database. Scheduled messages run only while the app and bot are online. Configure upload size with `MAX_UPLOAD_MB`.

Current scope: text and one attachment, schedule creation/list/cancel/retry, and Japanese/English UI. Rich embed editing, scheduled-time editing, timezone/DST-aware recurrence, multiple bot management, and audit-log UI are not implemented.
