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
    const r = await torn(env, `/user/${did}/discord`, { timestamp: String(nowSec()) }); // bypass Torn's cache
    tornId = r.discord?.user_id;
  } catch (e) {
    if (e.tornCode === 6 || e.tornCode === 7) tornId = null; else throw e;
  }
  if (!tornId) {
    return 'I couldn\'t find a Torn account linked to your Discord yet. Do this first:\n1. Join **Torn\'s official Discord server** and type `/verify` **there**.\n2. Open the link the Torn bot gives you and **confirm on torn.com**.\n3. Come back here and run `/verify` again (if it still fails, wait a few minutes).';
  }
  return finishLink(env, did, tornId, true);
}

// Saves the Discord <-> Torn link, gives the role and nickname. Used by /verify and the Council's /link.
async function finishLink(env, did, tornId, selfVerify) {
  const members = await getMembers(env);
  const me = members.find((m) => m.id === Number(tornId));
  await env.LINKS.put(`d:${did}`, String(tornId));
  await env.LINKS.put(`t:${tornId}`, did);
  if (!me) return `Linked to Torn ID ${tornId}, but ${selfVerify ? 'you\'re' : 'they\'re'} not in MyM, so no member role was given. Apply here: https://www.torn.com/factions.php?step=profile&ID=${cfg(env).factionId}`;

  const notes = [];
  if (env.MEMBER_ROLE_ID) {
    try { await discord(env, 'PUT', `/guilds/${env.GUILD_ID}/members/${did}/roles/${env.MEMBER_ROLE_ID}`); }
    catch { notes.push('(I couldn\'t give the member role — check my role is above it.)'); }
  }
  if (env.SET_NICKNAMES !== 'false') {
    try { await discord(env, 'PATCH', `/guilds/${env.GUILD_ID}/members/${did}`, { nick: `${me.name} [${me.id}]`.slice(0, 32) }); }
    catch { /* server owner / higher role: ignore */ }
  }
  if (await once(env, `welcomed:${me.id}`)) await dmUser(env, did, welcomeText(me.name));
  return (selfVerify ? `✅ Verified as **${me.name}** [${me.id}] — welcome to MyM! 🔥 ` : `✅ Linked <@${did}> to **${me.name}** [${me.id}]. `) + notes.join(' ');
}

async function cmdChainwatch(env, interaction) {
  if (!isCouncil(env, interaction)) return 'Only the Council can turn chain alerts on or off.';
  const o = Object.fromEntries((interaction.data.options || []).map((x) => [x.name, x.value]));
  if (o.action === 'off') {
    await env.STATE.delete('chainwatch:until');
    if (env.CHAIN_CHANNEL_ID) await sendToChannel(env, env.CHAIN_CHANNEL_ID, '⛓️ **Chain alerts OFF.** Thanks for chaining, everyone! 🔥');
    return '✅ Chain alerts are off.' + ((await env.STATE.get('war:active')) ? ' (They stay on while the ranked war is running.)' : '');
  }
  const hours = Math.max(1, Math.min(72, Number(o.hours || 6)));
  const until = nowSec() + hours * 3600;
  await env.STATE.put('chainwatch:until', String(until));
  await postPing(env, env.CHAIN_CHANNEL_ID, env.CHAIN_PING_ROLE_ID || env.MEMBER_ROLE_ID,
    `⛓️ **CHAIN TIME!** Chain alerts are ON until ${ts(until, 't')} (${ts(until)}). Hit anyone outside MyM, keep the timer alive, and leave bonus hits to the Council's pick! 🔥`);
  return `✅ Chain alerts are on for ${hours}h (until ${ts(until, 't')}).`;
}

async function cmdLink(env, interaction) {
  if (!isCouncil(env, interaction)) return 'Only the Council can link accounts. Use `/verify` to link yourself.';
  const o = Object.fromEntries((interaction.data.options || []).map((x) => [x.name, x.value]));
  if (!/^\d+$/.test(String(o.torn_id || ''))) return 'Give the member\'s Torn **ID** (the number in their profile link).';
  return finishLink(env, String(o.member), String(o.torn_id), false);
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
  {
    name: 'request',
    description: 'Ask the Council for an armory item',
    options: [
      { type: 3, name: 'item', description: 'Item name, e.g. Xanax, Blood Bag, First Aid Kit', required: true },
      { type: 4, name: 'amount', description: 'How many (default 1)', required: false, min_value: 1, max_value: 100 },
      { type: 3, name: 'reason', description: 'e.g. war, chain, OC', required: false },
    ],
  },
  { name: 'player', description: 'Look up a Torn player', options: [{ type: 3, name: 'player', description: 'Torn ID (or name of a MyM member)', required: true }] },
  { name: 'faction', description: 'Look up a faction (default: MyM)', options: [{ type: 3, name: 'id', description: 'Faction ID', required: false }] },
  { name: 'levelling', description: 'Under level 15: attacks this week' },
  { name: 'gym', description: 'Level 15+: gym energy this week' },
  { name: 'help', description: 'List all MyM Bot commands' },
  {
    name: 'chainwatch',
    description: 'Council: turn chain timer alerts on or off',
    options: [
      { type: 3, name: 'action', description: 'on or off', required: true, choices: [{ name: 'on', value: 'on' }, { name: 'off', value: 'off' }] },
      { type: 4, name: 'hours', description: 'How long to keep alerts on (default 6)', required: false, min_value: 1, max_value: 72 },
    ],
  },
  {
    name: 'link',
    description: 'Council: link a member\'s Discord to their Torn ID by hand',
    options: [
      { type: 6, name: 'member', description: 'The Discord member', required: true },
      { type: 3, name: 'torn_id', description: 'Their Torn ID', required: true },
    ],
  },
];
const COMMANDS_VERSION = 'v9';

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

const COMMANDS = { balance: cmdBalance, verify: cmdVerify, oc: cmdOc, inactive: cmdInactive, withdraw: cmdWithdraw,
  request: (env, i) => cmdRequest(env, i), player: (env, i) => cmdPlayer(env, i), faction: (env, i) => cmdFaction(env, i), levelling: (env) => cmdBoard(env, 'levelling'), gym: (env) => cmdBoard(env, 'gym'), help: (env, i) => cmdHelp(env, i), link: (env, i) => cmdLink(env, i), chainwatch: (env, i) => cmdChainwatch(env, i) };
const EPHEMERAL = new Set(['balance', 'verify', 'inactive', 'withdraw', 'request', 'help', 'link', 'chainwatch']);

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

// ---------- Faction feeds: war room, chain, armory log, members ----------

const ts = (t, style = 'R') => `<t:${t}:${style}>`;
const BONUS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const once = async (env, key, ttl) => {
  if (await env.STATE.get(key)) return false;
  await env.STATE.put(key, '1', ttl ? { expirationTtl: ttl } : undefined);
  return true;
};
const rolePing = (id) => (id ? `<@&${id}> ` : '');
const pingAllowed = (id) => ({ roles: id ? [id] : [] });

async function postPing(env, channelId, roleId, text) {
  if (!channelId) return;
  await discord(env, 'POST', `/channels/${channelId}/messages`, { content: rolePing(roleId) + text, allowed_mentions: pingAllowed(roleId) });
}

// Seconds left on the chain timer (the API may give seconds or a timestamp).
const chainLeft = (c) => (c.timeout > 1e9 ? c.timeout - nowSec() : c.timeout);

// Every minute: warn when the chain timer is low, and before bonus hits.
// Chain alerts are only on while the Council has turned them on (/chainwatch) or a ranked war is running.
async function chainArmed(env) {
  const until = Number(await env.STATE.get('chainwatch:until')) || 0;
  return until > nowSec() || !!(await env.STATE.get('war:active'));
}

async function chainWatch(env) {
  if (!env.CHAIN_CHANNEL_ID) return null;
  if (!(await chainArmed(env))) return null;
  const { chain } = await torn(env, '/faction/chain');
  if (!chain || chain.current < 10 || chain.timeout <= 0) return chain;
  const left = chainLeft(chain);
  const warnAt = Number(env.CHAIN_WARN_SECONDS || 90);
  if (left > 0 && left <= warnAt && await once(env, `chain:low:${chain.start}:${chain.current}`, 600)) {
    await postPing(env, env.CHAIN_CHANNEL_ID, env.CHAIN_PING_ROLE_ID || env.MEMBER_ROLE_ID,
      `🚨 **Chain at ${num(chain.current)} — only ${left}s left!** Someone hit now to keep it alive!`);
  }
  const next = BONUS.find((b) => b > chain.current);
  if (next && next - chain.current <= 5 && await once(env, `chain:bonus:${chain.start}:${next}`, 6 * 3600)) {
    await postPing(env, env.CHAIN_CHANNEL_ID, null,
      `🛑 **Chain at ${num(chain.current)}/${num(next)} — HOLD!** Hit #${num(next)} is a bonus hit. Only the member the Council picks takes it.`);
  }
  return chain;
}

// Every 5 minutes: ranked war announcements, reminder, start, hourly score and result.
async function warWatch(env) {
  if (!env.WAR_CHANNEL_ID) return;
  const { wars } = await torn(env, '/faction/wars');
  const w = wars?.ranked;
  if (!w) return;
  const fid = Number(cfg(env).factionId);
  const us = w.factions.find((f) => f.id === fid) || w.factions[0];
  const them = w.factions.find((f) => f.id !== us.id) || {};
  const t = nowSec();
  const ping = env.WAR_PING_ROLE_ID || env.MEMBER_ROLE_ID;
  const vs = `**${them.name}** [${them.id}]`;

  if (w.winner || (w.end && w.end <= t)) {
    if (await once(env, `war:end:${w.war_id}`)) {
      const won = w.winner === us.id;
      await postPing(env, env.WAR_CHANNEL_ID, null,
        `${won ? '🏆 **WE WON!**' : '💀 **War lost.**'} vs ${vs}\nFinal score: **${num(us.score)}** – ${num(them.score)}\n${won ? 'Great job everyone, rewards are coming! 🔥' : 'Heads up, we go again next week. 🔥'}`);
    }
    return;
  }
  if (await once(env, `war:new:${w.war_id}`)) {
    await postPing(env, env.WAR_CHANNEL_ID, ping,
      `⚔️ **Ranked war matched!** We fight ${vs}\nStarts ${ts(w.start, 'F')} (${ts(w.start)})\nStart stacking energy and check the War Guide! 🔥`);
  }
  if (w.start > t && w.start - t <= 3600 && await once(env, `war:soon:${w.war_id}`)) {
    await postPing(env, env.WAR_CHANNEL_ID, ping, `⏰ **War starts ${ts(w.start)}!** vs ${vs}\nGet online, gear up, full energy. Don't be flying when it starts!`);
  }
  if (w.start <= t) {
    if (!(await env.STATE.get('war:active'))) await env.STATE.put('war:active', String(w.war_id), { expirationTtl: 900 });
    if (await once(env, `war:start:${w.war_id}`)) {
      await postPing(env, env.WAR_CHANNEL_ID, ping, `🔥 **THE WAR HAS STARTED!** vs ${vs}\nTarget: **${num(w.target)}** lead. Hit hard, hospitalize, never mug!`);
    }
    const hour = Math.floor((t - w.start) / 3600);
    if (hour >= 1 && await once(env, `war:hour:${w.war_id}:${hour}`, 2 * DAY)) {
      const lead = us.score - them.score;
      await postPing(env, env.WAR_CHANNEL_ID, null,
        `📊 **War score — hour ${hour}**\nMyM **${num(us.score)}** – ${num(them.score)} ${them.name}\nLead: **${lead >= 0 ? '+' : ''}${num(lead)}** / target ${num(w.target)} (${Math.max(0, Math.round((lead / w.target) * 100))}%)`);
    }
  }
}

const stripHtml = (s) => String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// Every 5 minutes: armory actions + chain results from faction news.
async function newsWatch(env, chainActive) {
  const logs = [];
  for (const cat of ['armoryAction', 'armoryDeposit', 'chain']) {
    const key = `news:last:${cat}`;
    const last = Number(await env.STATE.get(key)) || 0;
    if (!last) { await env.STATE.put(key, String(nowSec())); continue; } // first run: start from now
    const { news = [] } = await torn(env, '/faction/news', { cat, from: String(last + 1), sort: 'ASC', striptags: 'true', limit: '100' });
    if (!news.length) continue;
    for (const n of news) logs.push({ cat, ...n, text: stripHtml(n.text) });
    await env.STATE.put(key, String(Math.max(...news.map((n) => n.timestamp))));
  }
  const armory = logs.filter((l) => l.cat !== 'chain');
  if (armory.length && env.ALERT_CHANNEL_ID) {
    await sendToChannel(env, env.ALERT_CHANNEL_ID, '📦 **Armory log**\n' + armory.map((l) => `${ts(l.timestamp, 't')} ${l.text}`).join('\n'));
  }
  const xan = armory.filter((l) => l.cat === 'armoryAction' && /xanax/i.test(l.text) && /\b(used|took|loaned|filled)\b/i.test(l.text));
  if (xan.length && !chainActive) {
    await postPing(env, env.INACTIVE_CHANNEL_ID || env.ALERT_CHANNEL_ID, env.COUNCIL_ROLE_ID,
      '⚠️ **Armory rule check:** Xanax was taken while there is no war or chain:\n' + xan.map((l) => `• ${l.text}`).join('\n'));
  }
  const chains = logs.filter((l) => l.cat === 'chain');
  if (chains.length && env.CHAIN_CHANNEL_ID) {
    await sendToChannel(env, env.CHAIN_CHANNEL_ID, chains.map((l) => `⛓️ ${l.text}`).join('\n'));
  }
  return logs.length;
}

async function warOrChainActive(env, chain) {
  if (!chain) { try { chain = (await torn(env, '/faction/chain')).chain; } catch { chain = null; } } // alerts may be off
  if (chain && chain.current >= 10 && chain.timeout > 0) return true;
  try {
    const w = (await torn(env, '/faction/wars')).wars?.ranked;
    const t = nowSec();
    return !!(w && w.start <= t && !w.winner && !(w.end && w.end <= t));
  } catch { return false; }
}

const GUIDE_LINKS = [
  'Level 1→15: https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/MyM_level_1-15_guide.png',
  'Faction rules: https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/MyM_faction_rules.png',
  'OCs: https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/MyM_oc_guide.png',
  'Chains: https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/MyM_chain_guide.png',
  'Ranked wars: https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/MyM_war_guide.png',
];
const welcomeText = (name) =>
  `🔥 **Welcome to Meet Your Makers, ${name}!**\n\nHere are our guides, have a look when you have time:\n${GUIDE_LINKS.map((l) => '• ' + l).join('\n')}\n\nQuick start: log in every day, join an OC (70%+ CPR), and if you're under level 15, rush to 15 to unlock travel. Questions? Ask in #general or the Council. 🔥`;

// Every 5 minutes: joins/leaves, welcome DMs and level-15 congratulations.
async function memberWatch(env, members) {
  const prevRaw = await env.STATE.get('members:snapshot');
  const snap = Object.fromEntries(members.map((m) => [m.id, [m.name, m.level]]));
  const changed = !prevRaw || JSON.stringify(snap) !== prevRaw;
  if (!prevRaw) { await env.STATE.put('members:snapshot', JSON.stringify(snap)); return { joined: [], left: [], hit15: [] }; }
  const prev = JSON.parse(prevRaw);
  const joined = members.filter((m) => !prev[m.id]);
  const left = Object.entries(prev).filter(([id]) => !snap[id]).map(([id, [name]]) => ({ id: Number(id), name }));
  const hit15 = members.filter((m) => prev[m.id] && prev[m.id][1] < 15 && m.level >= 15);
  const council = env.INACTIVE_CHANNEL_ID || env.ALERT_CHANNEL_ID;
  const lines = [
    ...joined.map((m) => `📥 **${m.name}** [${m.id}] joined MyM (level ${m.level})`),
    ...left.map((m) => `📤 **${m.name}** [${m.id}] left MyM`),
  ];
  if (lines.length && council) await sendToChannel(env, council, lines.join('\n'));
  for (const m of joined) {
    const did = await env.LINKS.get(`t:${m.id}`);
    if (did) await dmUser(env, did, welcomeText(m.name));
  }
  if (hit15.length && env.GENERAL_CHANNEL_ID) {
    await sendToChannel(env, env.GENERAL_CHANNEL_ID, hit15.map((m) =>
      `🎉 **${m.name}** just hit **level 15!** Travel is unlocked: time to fly and make money! ✈️🔥`).join('\n'));
  }
  if (changed) await env.STATE.put('members:snapshot', JSON.stringify(snap));
  return { joined, left, hit15 };
}

// ---------- Armory item requests ----------

function requestCard(r, extra = '') {
  return [
    `📦 **Armory request #${r.id}**`,
    `Member: **${r.name}** [${r.tornId}] (<@${r.discordId}>)`,
    `Item: **${r.amount}× ${r.item}**`,
    r.reason ? `Reason: ${r.reason}` : '',
    extra,
  ].filter(Boolean).join('\n');
}

async function cmdRequest(env, interaction) {
  const did = discordUserId(interaction);
  const tornId = await env.LINKS.get(`d:${did}`);
  if (!tornId) return 'Your Discord isn\'t linked yet. Run `/verify` first.';
  const o = Object.fromEntries((interaction.data.options || []).map((x) => [x.name, x.value]));
  const amount = Math.max(1, Math.min(100, Number(o.amount || 1)));
  const item = String(o.item || '').slice(0, 60).trim();
  if (!item) return 'Tell me which item you need.';
  const members = await getMembers(env);
  const me = members.find((m) => String(m.id) === String(tornId));
  if (!me) return 'Only MyM members can request armory items.';
  const id = String(Date.now()).slice(-6) + Math.floor(Math.random() * 10);
  const r = { id, discordId: did, tornId: String(tornId), name: me.name, item, amount, reason: String(o.reason || '').slice(0, 200), status: 'pending' };
  await discord(env, 'POST', `/channels/${env.ALERT_CHANNEL_ID}/messages`, {
    content: rolePing(env.COUNCIL_ROLE_ID) + requestCard(r),
    components: [{ type: 1, components: [
      { type: 2, style: 3, label: 'Given', emoji: { name: '✅' }, custom_id: `rq:ok:${id}` },
      { type: 2, style: 4, label: 'Deny', emoji: { name: '❌' }, custom_id: `rq:no:${id}` },
    ] }],
    allowed_mentions: pingAllowed(env.COUNCIL_ROLE_ID),
  });
  await env.STATE.put(`rq:${id}`, JSON.stringify(r), { expirationTtl: 30 * DAY });
  return `📨 Request sent: **${amount}× ${item}**. You'll get a DM when the Council handles it.`;
}

async function handleRequestButton(env, interaction, ctx) {
  const [, action, id] = interaction.data.custom_id.split(':');
  if (!isCouncil(env, interaction)) return json({ type: 4, data: { content: 'Only the Council can handle armory requests.', flags: 64 } });
  const raw = await env.STATE.get(`rq:${id}`);
  if (!raw) return json({ type: 7, data: { content: '📦 This request has expired or was not found.', components: [] } });
  const r = JSON.parse(raw);
  if (r.status !== 'pending') return json({ type: 4, data: { content: `Already ${r.status} by ${r.by}.`, flags: 64 } });
  r.by = interaction.member?.nick || interaction.member?.user?.global_name || interaction.member?.user?.username || 'Council';
  r.status = action === 'ok' ? 'given' : 'denied';
  await env.STATE.put(`rq:${id}`, JSON.stringify(r), { expirationTtl: 30 * DAY });
  ctx.waitUntil(dmUser(env, r.discordId, r.status === 'given'
    ? `✅ Your armory request (**${r.amount}× ${r.item}**) was approved by ${r.by}. Check your Torn inventory / faction armory loans!`
    : `❌ Your armory request (**${r.amount}× ${r.item}**) was denied by ${r.by}. Ask the Council if you have questions.`));
  return json({ type: 7, data: { content: requestCard(r, r.status === 'given' ? `✅ **Given** by ${r.by}` : `❌ **Denied** by ${r.by}`), components: [], allowed_mentions: { parse: [] } } });
}

// ---------- Lookup commands ----------

const STATE_ICON = { Okay: '🟢', Hospital: '🏥', Jail: '🚔', Federal: '⛓️', Traveling: '✈️', Abroad: '🌍', Fallen: '🪦' };

async function cmdPlayer(env, interaction) {
  const q = String((interaction.data.options || []).find((o) => o.name === 'player')?.value || '').trim();
  let id = /^\d+$/.test(q) ? q : null;
  if (!id) {
    const hit = (await getMembers(env)).find((m) => m.name.toLowerCase() === q.toLowerCase());
    if (!hit) return 'Use a Torn **ID** (names only work for MyM members).';
    id = String(hit.id);
  }
  const { profile: p } = await torn(env, `/user/${id}/profile`, { striptags: 'true' });
  let fac = 'none';
  if (p.faction_id) {
    try { const { basic } = await torn(env, `/faction/${p.faction_id}/basic`); fac = `${basic.name} [${basic.tag}]`; } catch { fac = `#${p.faction_id}`; }
  }
  return [
    `👤 **${p.name}** [${p.id}] — ${profile(p.id)}`,
    `Level **${p.level}** · ${p.rank} · ${num(p.age)} days old`,
    `Faction: ${fac}`,
    `Status: ${STATE_ICON[p.status?.state] || '•'} ${p.status?.description || p.status?.state}`,
    `Last action: ${p.last_action?.relative} (${p.last_action?.status})`,
    `Life: ${num(p.life?.current)}/${num(p.life?.maximum)}`,
  ].join('\n');
}

async function cmdFaction(env, interaction) {
  const q = String((interaction.data.options || []).find((o) => o.name === 'id')?.value || cfg(env).factionId).trim();
  if (!/^\d+$/.test(q)) return 'Use a faction **ID** (the number in the faction link).';
  const [{ basic: b }, { members = [] }] = await Promise.all([
    torn(env, `/faction/${q}/basic`),
    torn(env, `/faction/${q}/members`, { striptags: 'true' }),
  ]);
  const count = (fn) => members.filter(fn).length;
  return [
    `🏴 **${b.name}** [${b.tag}] — https://www.torn.com/factions.php?step=profile&ID=${b.id}`,
    `Rank: **${b.rank?.name} ${b.rank?.division || ''}** · Respect: ${num(b.respect)} · Best chain: ${num(b.best_chain)}`,
    `Members: **${b.members}/${b.capacity}** · ${b.days_old} days old`,
    `🟢 Online ${count((m) => m.last_action?.status === 'Online')} · 🟡 Idle ${count((m) => m.last_action?.status === 'Idle')} · ⚫ Offline ${count((m) => m.last_action?.status === 'Offline')}`,
    `🏥 Hospital ${count((m) => m.status?.state === 'Hospital')} · ✈️ Flying/abroad ${count((m) => ['Traveling', 'Abroad'].includes(m.status?.state))} · 🚔 Jail ${count((m) => ['Jail', 'Federal'].includes(m.status?.state))}`,
  ].join('\n');
}

// ---------- Weekly boards: levelling (under 15) and gym (15+) ----------
// Torn gives running totals per member; the weekly number is the difference from last week's snapshot.

// Only what the two weekly boards need.
const BOARD_STATS = ['gymenergy', 'attackswon', 'attacksleave'];

async function contributorTotals(env) {
  const out = {};
  for (const stat of BOARD_STATS) {
    const { contributors = [] } = await torn(env, '/faction/contributors', { stat, cat: 'current' });
    out[stat] = Object.fromEntries(contributors.filter((c) => c.in_faction !== false).map((c) => [c.id, [c.username, c.value]]));
  }
  return out;
}


const diffOf = (now, prev, stat, id) => {
  const cur = now[stat]?.[id]; if (!cur) return 0;
  const old = prev?.[stat]?.[id];
  return cur[1] - (old ? old[1] : cur[1]);
};

// Under level 15: everyone's attacks this week, so we can see who is levelling.
function levellingBoard(members, now, prev) {
  const rows = members.filter((m) => m.level < 15).map((m) => ({
    m, wins: diffOf(now, prev, 'attackswon', m.id), leaves: diffOf(now, prev, 'attacksleave', m.id),
    gained: prev?.levels?.[m.id] ? m.level - prev.levels[m.id] : 0,
  })).sort((a, b) => b.wins - a.wins || b.m.level - a.m.level);
  if (!rows.length) return '🎉 Nobody in MyM is under level 15!';
  return rows.map((r, i) => `${i + 1}. **${r.m.name}** (lvl ${r.m.level}${r.gained > 0 ? `, +${r.gained} 🔼` : ''}) — ${num(r.wins)} attacks won, ${num(r.leaves)} leaves${r.wins === 0 ? ' ⚠️' : ''}`).join('\n');
}

// Level 15+: everyone's gym energy this week.
function gymBoard(members, now, prev) {
  const rows = members.filter((m) => m.level >= 15).map((m) => ({ m, e: diffOf(now, prev, 'gymenergy', m.id) }))
    .sort((a, b) => b.e - a.e);
  if (!rows.length) return 'No members at level 15+ yet.';
  const medals = ['🥇', '🥈', '🥉'];
  return rows.map((r, i) => `${medals[i] || `${i + 1}.`} **${r.m.name}** — ${num(r.e)} E${r.e === 0 ? ' ⚠️' : ''}`).join('\n');
}

async function postBoards(env, members, now, prev) {
  const since = `since ${ts(prev.at, 'D')}`;
  if (env.LEVELLING_CHANNEL_ID) {
    await sendToChannel(env, env.LEVELLING_CHANNEL_ID,
      `# 📈 Levelling Report (under level 15)\n_${since}_ · Attack & **leave** for the most XP!\n\n${levellingBoard(members, now, prev)}\n\n⚠️ = no attacks this week. Goal: level 15 ASAP! 🔥`);
  }
  if (env.GYM_CHANNEL_ID) {
    await sendToChannel(env, env.GYM_CHANNEL_ID,
      `# 💪 Gym Report (level 15+)\n_${since}_ · Energy spent in the gym\n\n${gymBoard(members, now, prev)}\n\n⚠️ = no gym this week. Stats win wars! 🔥`);
  }
}

async function weeklyMvp(env) {
  const [now, members] = await Promise.all([contributorTotals(env), getMembers(env)]);
  const prevRaw = await env.STATE.get('mvp:snapshot');
  const levels = Object.fromEntries(members.map((m) => [m.id, m.level]));
  await env.STATE.put('mvp:snapshot', JSON.stringify({ at: nowSec(), levels, ...now }));
  if (!prevRaw) return 0;
  const prev = JSON.parse(prevRaw);
  await postBoards(env, members, now, prev);
  return 2;
}

function cmdHelp(env, interaction) {
  const lines = [
    '🤖 **MyM Bot commands**',
    '',
    '**Account**',
    '`/verify` — link your Discord to Torn, get the MyM role and `Name [ID]` nickname',
    '',
    '**Money & armory**',
    '`/balance` — your faction bank balance',
    '`/withdraw amount:50m` — ask the Council to pay out money (`50m`, `1.5b`, `all`...)',
    '`/request item:Xanax amount:2 reason:war` — ask the Council for an armory item',
    '',
    '**Faction**',
    '`/oc` — open OCs, empty slots and problems',
    '`/levelling` — under level 15: attacks this week',
    '`/gym` — level 15+: gym energy this week',
    '',
    '**Lookups**',
    '`/player player:<ID>` — look up any Torn player',
    '`/faction id:<ID>` — look up a faction (empty = MyM)',
  ];
  if (isCouncil(env, interaction)) {
    lines.push('', '**Council only**',
      '`/balance member:<name|ID|all>` — anyone\'s balance',
      '`/inactive` — inactive members and members not in an OC',
      '`/link member:@user torn_id:<ID>` — link someone by hand if `/verify` fails',
      '`/chainwatch action:on hours:6` — turn chain timer alerts on (or `off`). Always on during ranked wars');
  }
  return lines.join('\n');
}

async function cmdBoard(env, which) {
  const prevRaw = await env.STATE.get('mvp:snapshot');
  if (!prevRaw) return 'The first weekly snapshot hasn\'t been taken yet. Stats start counting from next Monday.';
  const prev = JSON.parse(prevRaw);
  const [now, members] = await Promise.all([contributorTotals(env), getMembers(env)]);
  return which === 'gym'
    ? `💪 **Gym this week (level 15+)** — since ${ts(prev.at, 'f')}\n\n${gymBoard(members, now, prev)}`
    : `📈 **Levelling this week (under 15)** — since ${ts(prev.at, 'f')}\n\n${levellingBoard(members, now, prev)}`;
}


// ---------- Scheduler (one cron, every minute) ----------

async function tick(env, when) {
  const d = new Date(when);
  const min = d.getUTCMinutes();
  const hour = d.getUTCHours();
  const safe = (name, p) => p.catch((e) => console.error(name, e));
  const chain = await safe('chain', chainWatch(env));
  const jobs = [safe('commands', ensureCommands(env))];
  if (min % 5 === 0) {
    jobs.push(safe('war', warWatch(env)));
    jobs.push(safe('news', (async () => newsWatch(env, await warOrChainActive(env, chain)))()));
    jobs.push(safe('members', (async () => memberWatch(env, await getMembers(env)))()));
  }
  if (min % 30 === 0) jobs.push(safe('oc', ocAlerts(env)));
  const [dh, dm] = String(env.DAILY_AT || '17:07').split(':').map(Number);
  if (hour === dh && min === dm) jobs.push(safe('daily', dailyReport(env)));
  const [wd, wh, wm] = String(env.MVP_AT || '1 17:12').split(/[ :]/).map(Number); // weekday (0=Sun) hour:min UTC
  if (d.getUTCDay() === wd && hour === wh && min === wm) jobs.push(safe('mvp', weeklyMvp(env)));
  await Promise.all(jobs);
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
    if (interaction.type === 3 && String(interaction.data?.custom_id || '').startsWith('rq:')) {
      return handleRequestButton(env, interaction, ctx);
    }
    return json({ type: 4, data: { content: 'Unknown command.', flags: 64 } });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env, event.scheduledTime || Date.now()));
  },
};

// Exported for tests
export const _test = { levellingBoard, gymBoard, weeklyMvp, tick, chainWatch, warWatch, newsWatch, memberWatch, BONUS, parseAmount, COMMAND_DEFS, ocIssues, ocSummary, inactiveReport, notInOcReport, chunks, ocAlerts, dailyReport };
