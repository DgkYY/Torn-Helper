// Registers the bot's slash commands in your Discord server.
// Run once (and again after changing commands):
//   DISCORD_TOKEN=xxx DISCORD_APP_ID=xxx GUILD_ID=xxx node register-commands.mjs

const { DISCORD_TOKEN, DISCORD_APP_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !DISCORD_APP_ID || !GUILD_ID) {
  console.error('Set DISCORD_TOKEN, DISCORD_APP_ID and GUILD_ID first.');
  process.exit(1);
}

const commands = [
  { name: 'verify', description: 'Link your Discord to your Torn account and get the MyM role' },
  {
    name: 'balance',
    description: 'Show your faction bank balance (Council: anyone, or "all")',
    options: [{ type: 3, name: 'member', description: 'Torn name or ID, or "all" (Council only)', required: false }],
  },
  { name: 'oc', description: 'Show open Organized Crimes and any problems' },
  { name: 'inactive', description: 'Council: inactive members and members not in an OC' },
];

const res = await fetch(`https://discord.com/api/v10/applications/${DISCORD_APP_ID}/guilds/${GUILD_ID}/commands`, {
  method: 'PUT',
  headers: { Authorization: `Bot ${DISCORD_TOKEN}`, 'content-type': 'application/json' },
  body: JSON.stringify(commands),
});
console.log(res.status, res.ok ? 'Commands registered ✅' : await res.text());
