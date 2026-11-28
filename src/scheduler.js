const db = require('./db');
const { sendMessage } = require('./bot');
let timer;
function nextRun(runAt, recurrence) {
 const d = new Date(runAt);
 if (recurrence === 'daily') d.setDate(d.getDate() + 1);
 else if (recurrence === 'weekly') d.setDate(d.getDate() + 7);
 else if (recurrence === 'monthly') d.setMonth(d.getMonth() + 1);
 else return null;
 return d.toISOString();
}
async function tick() {
 const now = new Date().toISOString();
 const jobs = db.prepare("SELECT * FROM schedules WHERE status='pending' AND run_at<=? ORDER BY run_at LIMIT 25").all(now);
 for (const job of jobs) {
  const claimed = db.prepare("UPDATE schedules SET status='sending', updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").run(job.id);
  if (!claimed.changes) continue;
  try {
   await sendMessage({ guildId: job.guild_id, channelId: job.channel_id, content: job.content, embed: job.embed_json ? JSON.parse(job.embed_json) : undefined, attachmentPath: job.attachment_path || undefined });
   const following = nextRun(job.run_at, job.recurrence);
   if (following) db.prepare("UPDATE schedules SET status='pending', run_at=?, last_error=NULL, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(following, job.id);
   else db.prepare("UPDATE schedules SET status='sent', last_error=NULL, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(job.id);
  } catch (err) {
   db.prepare("UPDATE schedules SET status='failed', last_error=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(String(err.message).slice(0, 1000), job.id);
   console.error('Scheduled message failed:', job.id, err);
  }
 }
}
function startScheduler() {
 if (timer) return;
 timer = setInterval(() => tick().catch(console.error), 15000);
 timer.unref?.();
 tick().catch(console.error);
}
module.exports = { startScheduler, tick };
