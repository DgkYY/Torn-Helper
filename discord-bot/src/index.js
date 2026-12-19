// MyM Discord Bot — Cloudflare Worker
// Faction bank balances, Discord <-> Torn verification, OC tracking and inactivity alerts
// for Meet Your Makers [MyM]. Author: DgkYY

const TORN = 'https://api.torn.com/v2';
const DISCORD = 'https://discord.com/api/v10';
const DAY = 86400;

// ---------- Small helpers ----------

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

const money = (n) => '$' + Number(n || 0).toLocaleString('en-US');
const num = (n) => Number(n || 0).toLocaleString('en-US');
const profile = (id) => `https://www.torn.com/profiles.php?XID=${id}`;
const nowSec = () => Math.floor(Date.now() / 1000);
const cfg = (env) => ({
  factionId: String(env.FACTION_ID || ''),
  inactiveDays: Number(env.INACTIVE_DAYS || 3),
  minCpr: Number(env.MIN_CPR || 70),
});

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function relTime(ts) {
  const s = ts - nowSec();
  const a = Math.abs(s);
  const t = a >= DAY ? `${Math.floor(a / DAY)}d ${Math.floor((a % DAY) / 3600)}h`
    : a >= 3600 ? `${Math.floor(a / 3600)}h ${Math.floor((a % 3600) / 60)}m`
    : `${Math.floor(a / 60)}m`;
  return s >= 0 ? `in ${t}` : `${t} ago`;
}

// Discord messages are limited to 2000 characters; split long text on line breaks.
function chunks(text, max = 1900) {
  const out = [];
  let cur = '';
  for (const line of text.split('\n')) {
    if ((cur + '\n' + line).length > max) { if (cur) out.push(cur); cur = line; }
    else cur = cur ? cur + '\n' + line : line;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

// ---------- Torn API ----------

async function torn(env, path, params = {}) {
  const url = new URL(TORN + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('comment', 'MyMBot');
  const res = await fetch(url, { headers: { Authorization: `ApiKey ${env.TORN_API_KEY}` } });
  const data = await res.json();
  if (data && data.error) {
    const e = new Error(`Torn API error ${data.error.code}: ${data.error.error}`);
    e.tornCode = data.error.code;
    throw e;
  }
  return data;
}

const getMembers = async (env) => (await torn(env, '/faction/members', { striptags: 'true' })).members || [];
const getBalance = async (env) => (await torn(env, '/faction/balance')).balance;
const getCrimes = async (env) => (await torn(env, '/faction/crimes', { cat: 'available', limit: '100' })).crimes || [];

// ---------- Discord REST ----------

async function discord(env, method, path, body) {
  const res = await fetch(DISCORD + path, {
    method,
    headers: {
      Authorization: `Bot ${env.DISCORD_TOKEN}`,
      'content-type': 'application/json',
      'X-Audit-Log-Reason': 'MyM Bot',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && res.status !== 204) {
    const t = await res.text();
    throw new Error(`Discord ${method} ${path} -> ${res.status} ${t.slice(0, 200)}`);
  }
  return res.status === 204 ? null : res.json().catch(() => null);
}

async function sendToChannel(env, channelId, text) {
  for (const c of chunks(text)) {
    await discord(env, 'POST', `/channels/${channelId}/messages`, { content: c, allowed_mentions: { parse: [] } });
  }
}

// Replace the "thinking..." placeholder of a deferred interaction with the real answer.
async function editReply(env, interaction, text) {
  const parts = chunks(text);
  const base = `/webhooks/${env.DISCORD_APP_ID}/${interaction.token}`;
  await discord(env, 'PATCH', `${base}/messages/@original`, { content: parts[0], allowed_mentions: { parse: [] } });
  for (const p of parts.slice(1)) {
    await discord(env, 'POST', base, { content: p, flags: interaction._ephemeral ? 64 : 0, allowed_mentions: { parse: [] } });
  }
}

// ---------- Signature check (required by Discord) ----------

async function verifyDiscordRequest(request, env) {
  const sig = request.headers.get('x-signature-ed25519');
  const ts = request.headers.get('x-signature-timestamp');
  const body = await request.text();
  if (!sig || !ts) return { ok: false };
  try {
    const key = await crypto.subtle.importKey('raw', hexToBytes(env.DISCORD_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    const ok = await crypto.subtle.verify('Ed25519', key, hexToBytes(sig), new TextEncoder().encode(ts + body));
    return { ok, body };
  } catch {
    return { ok: false };
  }
}

// ---------- Permissions ----------

const isCouncil = (env, interaction) => {
  const roles = interaction.member?.roles || [];
  const perms = BigInt(interaction.member?.permissions || '0');
  const ADMIN = 1n << 3n;
  return (env.COUNCIL_ROLE_ID && roles.includes(env.COUNCIL_ROLE_ID)) || (perms & ADMIN) === ADMIN;
};

const discordUserId = (interaction) => interaction.member?.user?.id || interaction.user?.id;

// ---------- Report builders ----------

function inactiveReport(env, members) {
  const { inactiveDays } = cfg(env);
  const limit = nowSec() - inactiveDays * DAY;
  const list = members
    .filter((m) => m.last_action && m.last_action.timestamp <= limit && m.status?.state !== 'Fallen')
    .sort((a, b) => a.last_action.timestamp - b.last_action.timestamp);
  if (!list.length) return `✅ No members inactive for ${inactiveDays}+ days.`;
  const lines = list.map((m) => `• **${m.name}** [${m.id}] — last action ${m.last_action.relative} (${m.position})`);
  return `⏰ **Inactive for ${inactiveDays}+ days (${list.length})** — rule: removed after ${inactiveDays} days\n` + lines.join('\n');
}

function notInOcReport(members) {
  const list = members.filter((m) => m.is_in_oc === false && m.status?.state !== 'Fallen');
  if (!list.length) return '✅ Every member is in an OC.';
  return `🕵️ **Not in an OC (${list.length}):** ` + list.map((m) => m.name).join(', ');
}

// Finds every problem in the faction's open OCs. Each issue has a stable key for de-duplication.
function ocIssues(env, crimes, members) {
  const { minCpr } = cfg(env);
  const byId = new Map(members.map((m) => [m.id, m]));
  const t = nowSec();
  const issues = [];
  for (const c of crimes) {
    const label = `**${c.name}** (lvl ${c.difficulty}, #${c.id})`;
    const empty = c.slots.filter((s) => !s.user);
    if (c.status === 'Recruiting' && empty.length && c.expired_at - t < DAY) {
      issues.push({ key: `exp:${c.id}`, text: `⌛ ${label} expires ${relTime(c.expired_at)} with ${empty.length} empty slot(s): ${empty.map((s) => s.position).join(', ')}` });
    }
    for (const s of c.slots) {
      if (!s.user) continue;
      const who = byId.get(s.user.id)?.name || s.user.name || `#${s.user.id}`;
      if (s.checkpoint_pass_rate < minCpr) {
        issues.push({ key: `cpr:${c.id}:${s.user.id}:${s.position}`, text: `📉 ${who} is in ${s.position} of ${label} with **${s.checkpoint_pass_rate}% CPR** (minimum ${minCpr}%)` });
      }
      if (s.item_requirement && s.item_requirement.is_available === false) {
        issues.push({ key: `item:${c.id}:${s.user.id}:${s.item_requirement.id}`, text: `🧰 ${who} is missing the required item for ${s.position} in ${label} — [item ${s.item_requirement.id}](https://www.torn.com/page.php?sid=ItemMarket#/market/view=search&itemID=${s.item_requirement.id})` });
      }
      const m = byId.get(s.user.id);
      const soon = c.status === 'Planning' && c.ready_at && c.ready_at - t < 3600;
      if (soon && m && ['Hospital', 'Traveling', 'Abroad', 'Jail', 'Federal'].includes(m.status?.state)) {
        issues.push({ key: `away:${c.id}:${s.user.id}:${m.status.state}`, text: `🚨 ${label} is ready ${relTime(c.ready_at)} but **${who}** is ${m.status.state.toLowerCase()} (${m.status.description})` });
      }
    }
  }
  return issues;
}

function ocSummary(env, crimes, members) {
  if (!crimes.length) return '🕵️ No open OCs right now.';
  const lines = ['🕵️ **Open OCs**'];
  for (const c of [...crimes].sort((a, b) => (a.ready_at || a.expired_at) - (b.ready_at || b.expired_at))) {
    const filled = c.slots.filter((s) => s.user).length;
    const when = c.status === 'Planning' && c.ready_at ? `ready ${relTime(c.ready_at)}` : `expires ${relTime(c.expired_at)}`;
    lines.push(`\n**${c.name}** (lvl ${c.difficulty}) — ${c.status}, ${filled}/${c.slots.length} filled, ${when}`);
    for (const s of c.slots) {
      lines.push(s.user
        ? `  • ${s.position}: ${s.user.name || s.user.id} — ${s.checkpoint_pass_rate}% CPR${s.item_requirement && s.item_requirement.is_available === false ? ' — ⚠️ missing item' : ''}`
        : `  • ${s.position}: _empty_`);
    }
  }
  const issues = ocIssues(env, crimes, members);
  if (issues.length) lines.push('\n⚠️ **Problems**\n' + issues.map((i) => i.text).join('\n'));
  return lines.join('\n');
}

// ---------- Slash command handlers (run after the deferred reply) ----------

async function cmdBalance(env, interaction) {
  const opt = (interaction.data.options || []).find((o) => o.name === 'member');
  const council = isCouncil(env, interaction);
  const bal = await getBalance(env);

  if (opt && opt.value === 'all') {
    if (!council) return 'Only the Council can see everyone\'s balance.';
    const rows = [...bal.members].sort((a, b) => b.money - a.money)
      .map((m) => `• **${m.username}** [${m.id}] — ${money(m.money)} · ${num(m.points)} pts`);
    return `🏦 **Faction balances**\nFaction: ${money(bal.faction.money)} · ${num(bal.faction.points)} pts\n\n` + rows.join('\n');
  }

  let tornId;
  if (opt) {
    if (!council) return 'Only the Council can check other members. Use `/balance` without a name to see your own.';
    const q = String(opt.value).toLowerCase();
    const hit = bal.members.find((m) => String(m.id) === q || m.username.toLowerCase() === q);
    if (!hit) return `No faction member called "${opt.value}".`;
    tornId = hit.id;
  } else {
    tornId = await env.LINKS.get(`d:${discordUserId(interaction)}`);
    if (!tornId) return 'Your Discord isn\'t linked yet. Run `/verify` first.';
  }
  const me = bal.members.find((m) => String(m.id) === String(tornId));
  if (!me) return 'That player has no balance in MyM (not in the faction?).';
  return `🏦 **${me.username}** [${me.id}]\nMoney: **${money(me.money)}**\nPoints: **${num(me.points)}**`;
}

async function cmdVerify(env, interaction) {
  const did = discordUserId(interaction);
  let tornId;
  try {
    const r = await torn(env, `/user/${did}/discord`);
    tornId = r.discord?.user_id;
  } catch (e) {
    if (e.tornCode === 6 || e.tornCode === 7) tornId = null; else throw e;
  }
  if (!tornId) {
    return 'I couldn\'t find a Torn account linked to your Discord. Link your Discord in Torn first (join the official Torn Discord server and verify there), then run `/verify` again.';
  }
  const members = await getMembers(env);
  const me = members.find((m) => m.id === tornId);
  await env.LINKS.put(`d:${did}`, String(tornId));
  await env.LINKS.put(`t:${tornId}`, did);
  if (!me) return `Linked to Torn ID ${tornId}, but you're not in MyM, so no member role was given. Apply here: https://www.torn.com/factions.php?step=profile&ID=${cfg(env).factionId}`;

  const notes = [];
  if (env.MEMBER_ROLE_ID) {
    try { await discord(env, 'PUT', `/guilds/${env.GUILD_ID}/members/${did}/roles/${env.MEMBER_ROLE_ID}`); }
    catch { notes.push('(I couldn\'t give the member role — check my role is above it.)'); }
  }
  if (env.SET_NICKNAMES !== 'false') {
    try { await discord(env, 'PATCH', `/guilds/${env.GUILD_ID}/members/${did}`, { nick: `${me.name} [${me.id}]`.slice(0, 32) }); }
    catch { /* server owner / higher role: ignore */ }
  }
  return `✅ Verified as **${me.name}** [${me.id}] — welcome to MyM! 🔥 ${notes.join(' ')}`.trim();
}

async function cmdOc(env) {
  const [crimes, members] = await Promise.all([getCrimes(env), getMembers(env)]);
  return ocSummary(env, crimes, members);
}

async function cmdInactive(env, interaction) {
  if (!isCouncil(env, interaction)) return 'Only the Council can use this.';
  const members = await getMembers(env);
  return inactiveReport(env, members) + '\n\n' + notInOcReport(members);
}

// Slash command definitions. The bot registers these itself (see registerCommands).
const COMMAND_DEFS = [
  { name: 'verify', description: 'Link your Discord to your Torn account and get the MyM role' },
  {
    name: 'balance',
    description: 'Show your faction bank balance (Council: anyone, or "all")',
    options: [{ type: 3, name: 'member', description: 'Torn name or ID, or "all" (Council only)', required: false }],
  },
  { name: 'oc', description: 'Show open Organized Crimes and any problems' },
  { name: 'inactive', description: 'Council: inactive members and members not in an OC' },
  {
    name: 'withdraw',
    description: 'Ask the Council to pay out money from your faction balance',
    options: [{ type: 3, name: 'amount', description: 'e.g. 50m, 1.5b, 250000 or all', required: true }],
  },
];
const COMMANDS_VERSION = 'v2';

async function registerCommands(env) {
  await discord(env, 'PUT', `/applications/${env.DISCORD_APP_ID}/guilds/${env.GUILD_ID}/commands`, COMMAND_DEFS);
  await env.STATE.put('commands', COMMANDS_VERSION);
}

async function ensureCommands(env) {
  if ((await env.STATE.get('commands')) !== COMMANDS_VERSION) await registerCommands(env);
}

// ---------- Withdrawal requests ----------
// Torn's API is read-only, so the bot never moves money. It checks the balance, posts the request
// for the Council, and the Council pays it in Torn by hand and clicks a button.

function parseAmount(raw, max) {
  const t = String(raw).trim().toLowerCase().replace(/[$,\s]/g, '');
  if (t === 'all') return max;
  const m = t.match(/^(\d+(?:\.\d+)?)([kmb])?$/);
  if (!m) return NaN;
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1;
  return Math.round(Number(m[1]) * mult);
}

const GIVE_URL = 'https://www.torn.com/factions.php?step=your#/tab=controls&option=give-to-user';

function withdrawCard(req, extra = '') {
  return [
    `💸 **Withdrawal request #${req.id}**`,
    `Member: **${req.name}** [${req.tornId}] (<@${req.discordId}>)`,
    `Amount: **${money(req.amount)}**`,
    `Balance at request: ${money(req.balance)}`,
    extra,
  ].filter(Boolean).join('\n');
}

function withdrawButtons(id) {
  return [{ type: 1, components: [
    { type: 2, style: 3, label: 'Paid', emoji: { name: '✅' }, custom_id: `wd:paid:${id}` },
    { type: 2, style: 4, label: 'Deny', emoji: { name: '❌' }, custom_id: `wd:deny:${id}` },
    { type: 2, style: 5, label: 'Open faction controls', url: GIVE_URL },
  ] }];
}

async function cmdWithdraw(env, interaction) {
  const did = discordUserId(interaction);
  const tornId = await env.LINKS.get(`d:${did}`);
  if (!tornId) return 'Your Discord isn\'t linked yet. Run `/verify` first.';
  if (await env.STATE.get(`wdopen:${did}`)) return 'You already have a pending withdrawal request. Wait for the Council to handle it.';

  const bal = await getBalance(env);
  const me = bal.members.find((m) => String(m.id) === String(tornId));
  if (!me) return 'You have no balance in MyM.';
  const raw = (interaction.data.options || []).find((o) => o.name === 'amount')?.value;
  const amount = parseAmount(raw, me.money);
  if (!Number.isFinite(amount) || amount <= 0) return 'Write the amount like `50m`, `1.5b`, `250000` or `all`.';
  if (amount > me.money) return `You only have ${money(me.money)} in the faction bank.`;

  const id = String(Date.now()).slice(-6) + Math.floor(Math.random() * 10);
  const req = { id, discordId: did, tornId: String(tornId), name: me.username, amount, balance: me.money, status: 'pending', at: nowSec() };
  const channel = env.WITHDRAW_CHANNEL_ID || env.ALERT_CHANNEL_ID;
  const ping = env.COUNCIL_ROLE_ID ? `<@&${env.COUNCIL_ROLE_ID}> ` : '';
  const msg = await discord(env, 'POST', `/channels/${channel}/messages`, {
    content: ping + withdrawCard(req),
    components: withdrawButtons(id),
    allowed_mentions: { roles: env.COUNCIL_ROLE_ID ? [env.COUNCIL_ROLE_ID] : [] },
  });
  req.messageId = msg?.id;
  await env.STATE.put(`wd:${id}`, JSON.stringify(req), { expirationTtl: 30 * DAY });
  await env.STATE.put(`wdopen:${did}`, id, { expirationTtl: 7 * DAY });
  return `📨 Request sent: **${money(amount)}**. The Council will pay it in Torn and you'll get a DM when it's done.`;
}

async function dmUser(env, userId, text) {
  try {
    const ch = await discord(env, 'POST', '/users/@me/channels', { recipient_id: userId });
    await discord(env, 'POST', `/channels/${ch.id}/messages`, { content: text });
  } catch { /* DMs closed */ }
}

// Button click on a withdrawal card. Must answer within 3 s, so the DM goes in the background.
async function handleWithdrawButton(env, interaction, ctx) {
  const [, action, id] = interaction.data.custom_id.split(':');
  if (!isCouncil(env, interaction)) {
    return json({ type: 4, data: { content: 'Only the Council can handle withdrawals.', flags: 64 } });
  }
  const raw = await env.STATE.get(`wd:${id}`);
  if (!raw) return json({ type: 7, data: { content: '💸 This request has expired or was not found.', components: [] } });
  const req = JSON.parse(raw);
  if (req.status !== 'pending') {
    return json({ type: 4, data: { content: `Already ${req.status} by ${req.by}.`, flags: 64 } });
  }
  const by = interaction.member?.nick || interaction.member?.user?.global_name || interaction.member?.user?.username || 'Council';
  req.status = action === 'paid' ? 'paid' : 'denied';
  req.by = by;
  req.handledAt = nowSec();
  await env.STATE.put(`wd:${id}`, JSON.stringify(req), { expirationTtl: 30 * DAY });
  await env.STATE.delete(`wdopen:${req.discordId}`);

  const line = req.status === 'paid' ? `✅ **Paid** by ${by}` : `❌ **Denied** by ${by}`;
  const dm = req.status === 'paid'
    ? `✅ Your MyM withdrawal of **${money(req.amount)}** has been paid. Check your Torn wallet!`
    : `❌ Your MyM withdrawal of **${money(req.amount)}** was denied. Ask the Council if you have questions.`;
  ctx.waitUntil(dmUser(env, req.discordId, dm));
  return json({ type: 7, data: { content: withdrawCard(req, line), components: [], allowed_mentions: { parse: [] } } });
}

const COMMANDS = { balance: cmdBalance, verify: cmdVerify, oc: cmdOc, inactive: cmdInactive, withdraw: cmdWithdraw };
const EPHEMERAL = new Set(['balance', 'verify', 'inactive', 'withdraw']);

async function runCommand(env, interaction) {
  const name = interaction.data.name;
  let text;
  try {
    text = await COMMANDS[name](env, interaction);
  } catch (e) {
    console.error(name, e);
    text = `Something went wrong: ${e.message}`;
  }
  await editReply(env, interaction, text);
}

// ---------- Scheduled jobs ----------

// Posts OC problems to the alert channel, at most once every 12 h per problem.
async function ocAlerts(env) {
  const [crimes, members] = await Promise.all([getCrimes(env), getMembers(env)]);
  const fresh = [];
  for (const i of ocIssues(env, crimes, members)) {
    const k = `alert:${i.key}`;
    if (await env.STATE.get(k)) continue;
    fresh.push(i.text);
    await env.STATE.put(k, '1', { expirationTtl: 12 * 3600 });
  }
  if (fresh.length) await sendToChannel(env, env.OC_CHANNEL_ID || env.ALERT_CHANNEL_ID, '⚠️ **OC alerts**\n' + fresh.join('\n'));
  return fresh.length;
}

// Daily: inactive members + members not in an OC, and removes the member role from people who left.
async function dailyReport(env) {
  const members = await getMembers(env);
  if (env.GENERAL_CHANNEL_ID) {
    // Members see only the OC reminder; the inactive list stays with the Council.
    await sendToChannel(env, env.INACTIVE_CHANNEL_ID || env.ALERT_CHANNEL_ID, '📋 **Daily MyM report**\n' + inactiveReport(env, members));
    const notIn = members.filter((m) => m.is_in_oc === false && m.status?.state !== 'Fallen');
    if (notIn.length) {
      await sendToChannel(env, env.GENERAL_CHANNEL_ID,
        `🕵️ **Daily OC reminder**\nThese members aren't in an OC yet: ${notIn.map((m) => m.name).join(', ')}\n` +
        'Join one in the faction Crimes tab (70%+ CPR). Every OC pays! 🔥');
    }
  } else {
    await sendToChannel(env, env.ALERT_CHANNEL_ID, '📋 **Daily MyM report**\n' + inactiveReport(env, members) + '\n\n' + notInOcReport(members));
  }

  if (!env.MEMBER_ROLE_ID) return;
  const inFaction = new Set(members.map((m) => String(m.id)));
  let cursor;
  do {
    const page = await env.LINKS.list({ prefix: 'd:', cursor });
    for (const k of page.keys) {
      const tornId = await env.LINKS.get(k.name);
      if (tornId && !inFaction.has(String(tornId))) {
        const did = k.name.slice(2);
        try { await discord(env, 'DELETE', `/guilds/${env.GUILD_ID}/members/${did}/roles/${env.MEMBER_ROLE_ID}`); } catch { /* left the server */ }
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}

// ---------- Worker entry ----------

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'GET') {
      if (new URL(request.url).pathname === '/setup') {
        try { await registerCommands(env); return new Response('Slash commands registered ✅ Go try /verify in Discord.'); }
        catch (e) { return new Response('Setup failed: ' + e.message, { status: 500 }); }
      }
      return new Response('MyM Bot is running 🔥');
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    const { ok, body } = await verifyDiscordRequest(request, env);
    if (!ok) return new Response('Bad request signature', { status: 401 });
    const interaction = JSON.parse(body);

    if (interaction.type === 1) return json({ type: 1 }); // PING

    if (interaction.type === 2 && COMMANDS[interaction.data.name]) {
      interaction._ephemeral = EPHEMERAL.has(interaction.data.name);
      ctx.waitUntil(runCommand(env, interaction));
      return json({ type: 5, data: { flags: interaction._ephemeral ? 64 : 0 } }); // "thinking..."
    }
    if (interaction.type === 3 && String(interaction.data?.custom_id || '').startsWith('wd:')) {
      return handleWithdrawButton(env, interaction, ctx);
    }
    return json({ type: 4, data: { content: 'Unknown command.', flags: 64 } });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(ensureCommands(env).catch((e) => console.error('commands', e)));
    if (event.cron === env.DAILY_CRON) ctx.waitUntil(dailyReport(env));
    else ctx.waitUntil(ocAlerts(env));
  },
};

// Exported for tests
export const _test = { parseAmount, COMMAND_DEFS, ocIssues, ocSummary, inactiveReport, notInOcReport, chunks, ocAlerts, dailyReport };
