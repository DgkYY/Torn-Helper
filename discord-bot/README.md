# MyM Discord Bot

Discord bot for **Meet Your Makers [MyM]**, running on Cloudflare Workers (free tier).

## Commands

| Command | Who | What |
|---|---|---|
| `/verify` | Everyone | Links your Discord to your Torn account, gives the MyM role and sets your nickname to `Name [ID]` |
| `/balance` | Everyone | Your own faction bank balance (money + points), only you can see it |
| `/balance member:<name or ID>` | Council | Any member's balance |
| `/balance member:all` | Council | Everyone's balance + the faction total |
| `/oc` | Everyone | Open OCs, filled/empty slots, CPR and problems |
| `/inactive` | Council | Members inactive 3+ days and members not in an OC |

## Automatic alerts (in the alert channel)

- **Every 30 minutes, OC problems** (each one posted at most once every 12 h):
  - A recruiting OC expiring within 24 h with empty slots
  - A member in a slot with CPR below 70%
  - A member missing the required item for their slot
  - An OC ready within 1 h while a member is in hospital, jail, traveling or abroad
- **Every day at 17:07 UTC, daily report:** inactive members (3+ days) and members not in an OC.
- **Role cleanup:** linked users who left the faction lose the MyM role.

## Setup

### 1. Discord bot
1. Go to https://discord.com/developers/applications → **New Application** → name it `MyM Bot`.
2. **General Information**: copy the **Application ID** and **Public Key**.
3. **Bot**: click **Reset Token** and copy the token (keep it secret).
4. **Installation / OAuth2**: scopes `bot` + `applications.commands`, permissions **Manage Roles**, **Manage Nicknames**, **Send Messages**, **View Channels**. Open the generated link and add the bot to your server.
5. In your server, drag the bot's role **above** the MyM member role (otherwise it can't give the role).

### 2. Torn API key
Create a key at Torn → Settings → API Keys with **Limited Access**, named `MyM Bot`. The key owner must have **faction API access** (the leader does).

### 3. IDs
Discord → Settings → Advanced → **Developer Mode** on. Then right-click and **Copy ID** for: the server, the alert channel (e.g. `#council`), the Council role and the MyM member role. Put them in `wrangler.toml` together with the Application ID.

### 4. Deploy to Cloudflare
```bash
cd discord-bot
npm install
npx wrangler login
npx wrangler kv namespace create LINKS     # paste the id into wrangler.toml
npx wrangler kv namespace create STATE     # paste the id into wrangler.toml
npx wrangler secret put DISCORD_TOKEN
npx wrangler secret put DISCORD_PUBLIC_KEY
npx wrangler secret put TORN_API_KEY
npx wrangler deploy
```
`deploy` prints a URL like `https://mym-bot.<you>.workers.dev`.

### 5. Connect Discord to the worker
1. Developer Portal → **General Information** → **Interactions Endpoint URL** → paste the worker URL → Save.
2. Register the slash commands:
```bash
DISCORD_TOKEN=xxx DISCORD_APP_ID=xxx GUILD_ID=xxx node register-commands.mjs
```

Done. Try `/verify` in your server.

## Notes
- `/verify` uses Torn's own Discord link. Members must have verified their Discord with Torn first (official Torn Discord server).
- The bot can only see the **faction** bank. Players' personal city bank / wallet can't be read with the faction key.
- Settings like `INACTIVE_DAYS` and `MIN_CPR` are in `wrangler.toml`. Change them and run `npx wrangler deploy` again.
- Tests: `npm test`
