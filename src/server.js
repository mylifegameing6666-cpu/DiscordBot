require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const db = require('./db');
const { startBot, getClient, sendMessage } = require('./bot');
const { startScheduler } = require('./scheduler');
const app = express();
const port = Number(process.env.PORT || 3000);
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(uploadDir, { recursive: true });
db.exec(`CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, path TEXT NOT NULL, original_name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use(express.json({ limit: '1mb' }));
app.use(session({ store: new SQLiteStore({ db: 'sessions.sqlite', dir: path.resolve('./data') }), secret: process.env.SESSION_SECRET || 'development-only-change-me', resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 } }));
const storage = multer.diskStorage({ destination: uploadDir, filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()) });
const upload = multer({ storage, limits: { fileSize: (Number(process.env.MAX_UPLOAD_MB) || 20) * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
 const allowed = /^(image\/(png|jpeg|gif|webp)|video\/(mp4|webm)|application\/pdf)$/;
 cb(allowed.test(file.mimetype) ? null : new Error('Unsupported file type.'), allowed.test(file.mimetype));
} });
const oauthConfig = () => ['DISCORD_CLIENT_ID','DISCORD_CLIENT_SECRET','DISCORD_REDIRECT_URI'].every(k => process.env[k]);
function auth(req,res,next) { if (!req.session.user) return res.status(401).json({ error: 'login_required' }); next(); }
function csrf(req,res,next) { if (['GET','HEAD','OPTIONS'].includes(req.method)) return next(); if (!req.session.csrf || req.get('x-csrf-token') !== req.session.csrf) return res.status(403).json({error:'csrf_failed'}); next(); }
function canManage(g) { const p = BigInt(g.permissions || '0'); return g.owner || (p & 0x20n) === 0x20n || (p & 0x8n) === 0x8n; }
app.use('/api', (req,res,next) => { if (req.method === 'GET' && req.path === '/me') return next(); auth(req,res,()=>csrf(req,res,next)); });
app.get('/auth/discord', (req,res) => {
 if (!oauthConfig()) return res.status(503).send('Discord OAuth is not configured. Set DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET and DISCORD_REDIRECT_URI.');
 const state = crypto.randomBytes(24).toString('hex'); req.session.oauthState = state;
 const params = new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID, redirect_uri: process.env.DISCORD_REDIRECT_URI, response_type: 'code', scope: 'identify guilds', state });
 res.redirect('https://discord.com/oauth2/authorize?' + params);
});
app.get('/auth/discord/callback', async (req,res) => {
 try {
  if (!req.query.code || !req.query.state || req.query.state !== req.session.oauthState) return res.status(400).send('Invalid OAuth state.');
  const body = new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID, client_secret: process.env.DISCORD_CLIENT_SECRET, grant_type: 'authorization_code', code: req.query.code, redirect_uri: process.env.DISCORD_REDIRECT_URI });
  const tokenRes = await fetch('https://discord.com/api/oauth2/token', { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body });
  if (!tokenRes.ok) throw new Error('Discord token exchange failed.');
  const token = await tokenRes.json();
  const userRes = await fetch('https://discord.com/api/users/@me', { headers:{Authorization: token.token_type + ' ' + token.access_token} });
  if (!userRes.ok) throw new Error('Discord user lookup failed.');
  req.session.user = await userRes.json(); req.session.accessToken = token.access_token; req.session.csrf = crypto.randomBytes(24).toString('hex'); delete req.session.oauthState;
  res.redirect('/');
 } catch (e) { console.error(e); res.status(500).send('Discord login failed. Please try again.'); }
});
app.post('/auth/logout', auth, csrf, (req,res) => req.session.destroy(() => res.json({ok:true})));
app.get('/api/me', (req,res) => res.json({ user: req.session.user || null, csrf: req.session.csrf || null, language: req.session.language || process.env.DEFAULT_LANGUAGE || 'ja' }));
app.post('/api/language', (req,res) => { const lang = req.body.language; if (!['ja','en'].includes(lang)) return res.status(400).json({error:'invalid_language'}); req.session.language = lang; res.json({ok:true}); });
app.get('/api/guilds', async (req,res) => {
 try {
  const r = await fetch('https://discord.com/api/users/@me/guilds', {headers:{Authorization:'Bearer '+req.session.accessToken}});
  if (!r.ok) return res.status(502).json({error:'discord_api_error'});
  res.json((await r.json()).filter(canManage).map(g => ({id:g.id,name:g.name})));
 } catch { res.status(502).json({error:'discord_api_error'}); }
});
app.get('/api/guilds/:guildId/channels', auth, async (req,res) => {
 try {
  const r = await fetch('https://discord.com/api/users/@me/guilds', {headers:{Authorization:'Bearer '+req.session.accessToken}});
  const gs = await r.json(); const g = gs.find(x=>x.id===req.params.guildId && canManage(x));
  if (!g) return res.status(403).json({error:'forbidden'});
  const client = getClient(); if (!client?.isReady()) return res.status(503).json({error:'bot_offline'});
  const guild = await client.guilds.fetch(g.id); const channels = await guild.channels.fetch();
  res.json([...channels.values()].filter(c=>c?.isTextBased() && c.send).map(c=>({id:c.id,name:c.name})));
 } catch(e) { res.status(500).json({error:e.message}); }
});
app.post('/api/upload', auth, csrf, upload.single('file'), (req,res) => {
 if (!req.file) return res.status(400).json({error:'file_required'});
 const id=crypto.randomUUID(); db.prepare('INSERT INTO uploads(id,user_id,path,original_name) VALUES(?,?,?,?)').run(id,req.session.user.id,req.file.path,req.file.originalname);
 res.json({uploadId:id,name:req.file.originalname});
});
function ownsGuild(req,guildId) { return fetch('https://discord.com/api/users/@me/guilds',{headers:{Authorization:'Bearer '+req.session.accessToken}}).then(r=>r.json()).then(gs=>gs.some(g=>g.id===guildId && canManage(g))); }
app.get('/api/schedules', async (req,res) => {
 const guildId=String(req.query.guildId||''); if (!guildId || !await ownsGuild(req,guildId)) return res.status(403).json({error:'forbidden'});
 res.json(db.prepare('SELECT id,guild_id,channel_id,content,run_at,recurrence,status,last_error,created_at FROM schedules WHERE user_id=? AND guild_id=? ORDER BY run_at DESC LIMIT 200').all(req.session.user.id,guildId));
});
app.post('/api/send', async (req,res) => {
 try { const {guildId,channelId,content,uploadId}=req.body; if (!await ownsGuild(req,guildId)) return res.status(403).json({error:'forbidden'});
  const file=uploadId ? db.prepare('SELECT path FROM uploads WHERE id=? AND user_id=?').get(uploadId,req.session.user.id) : null;
  if (uploadId && !file) return res.status(404).json({error:'upload_not_found'});
  const result=await sendMessage({guildId,channelId,content,attachmentPath:file?.path}); res.json({ok:true,messageId:result.id});
 } catch(e) { res.status(400).json({error:e.message}); }
});
app.post('/api/schedules', async (req,res) => {
 try {
  const {guildId,channelId,content,runAt,recurrence='once',uploadId}=req.body;
  if (!await ownsGuild(req,guildId)) return res.status(403).json({error:'forbidden'});
  const date=new Date(runAt); if (!Number.isFinite(date.getTime()) || date.getTime()<=Date.now()) return res.status(400).json({error:'invalid_run_at'});
  if (!['once','daily','weekly','monthly'].includes(recurrence)) return res.status(400).json({error:'invalid_recurrence'});
  const file=uploadId ? db.prepare('SELECT path FROM uploads WHERE id=? AND user_id=?').get(uploadId,req.session.user.id) : null;
  if (uploadId && !file) return res.status(404).json({error:'upload_not_found'});
  const info=db.prepare('INSERT INTO schedules(user_id,guild_id,channel_id,content,attachment_path,run_at,recurrence) VALUES(?,?,?,?,?,?,?)').run(req.session.user.id,guildId,channelId,String(content||''),file?.path||null,date.toISOString(),recurrence);
  res.json({ok:true,id:info.lastInsertRowid});
 } catch(e) { res.status(400).json({error:e.message}); }
});
app.delete('/api/schedules/:id', async (req,res) => {
 const job=db.prepare('SELECT * FROM schedules WHERE id=? AND user_id=?').get(req.params.id,req.session.user.id);
 if (!job || !await ownsGuild(req,job.guild_id)) return res.status(404).json({error:'not_found'});
 db.prepare("UPDATE schedules SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('pending','failed')").run(job.id);
 res.json({ok:true});
});
app.post('/api/schedules/:id/retry', async (req,res) => {
 const job=db.prepare('SELECT * FROM schedules WHERE id=? AND user_id=?').get(req.params.id,req.session.user.id);
 if (!job || !await ownsGuild(req,job.guild_id)) return res.status(404).json({error:'not_found'});
 const r=db.prepare("UPDATE schedules SET status='pending',run_at=?,last_error=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='failed'").run(new Date(Date.now()+5000).toISOString(),job.id);
 res.json({ok:!!r.changes});
});
app.get('/api/health', (_req,res) => res.json({ok:true,botReady:!!getClient()?.isReady(),time:new Date().toISOString()}));
app.use(express.static(path.resolve('public')));
app.use((err,_req,res,_next)=>{ console.error(err); res.status(400).json({error:err.message||'request_failed'}); });
async function boot() { await startBot(); startScheduler(); app.listen(port,()=>console.log('Dashboard listening on '+port)); }
boot().catch(err=>{console.error(err);process.exit(1);});
