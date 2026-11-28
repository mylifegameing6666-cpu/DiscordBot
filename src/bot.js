const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
let client;
async function startBot() {
 if (!process.env.DISCORD_BOT_TOKEN) {
  console.warn('DISCORD_BOT_TOKEN is not configured; bot login skipped.');
  return null;
 }
 client = new Client({ intents: [GatewayIntentBits.Guilds] });
 client.once('ready', () => console.log(`Discord bot ready: ${client.user.tag}`));
 client.on('error', err => console.error('Discord client error:', err));
 await client.login(process.env.DISCORD_BOT_TOKEN);
 return client;
}
function getClient() { return client; }
async function sendMessage({ guildId, channelId, content = '', embed, attachmentPath }) {
 if (!client?.isReady()) throw new Error('Discord bot is not connected.');
 const guild = await client.guilds.fetch(guildId);
 const channel = await guild.channels.fetch(channelId);
 if (!channel?.isTextBased() || !channel.send) throw new Error('Selected channel cannot receive messages.');
 const payload = { content: String(content).slice(0, 2000) || undefined };
 if (embed) payload.embeds = [new EmbedBuilder(embed).setDescription(embed.description || '').toJSON()];
 if (attachmentPath) payload.files = [attachmentPath];
 if (!payload.content && !payload.embeds?.length && !payload.files?.length) throw new Error('Message is empty.');
 return channel.send(payload);
}
module.exports = { startBot, getClient, sendMessage };
