// Local test: mocks Torn + Discord + KV and drives the worker end to end.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import worker, { _test } from '../src/index.js';

const now = Math.floor(Date.now() / 1000);
const DAY = 86400;

// --- Ed25519 keypair to sign fake Discord requests ---
const kp = await webcrypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const pubHex = Buffer.from(await webcrypto.subtle.exportKey('raw', kp.publicKey)).toString('hex');
async function signed(body) {
  const ts = String(now);
  const sig = Buffer.from(await webcrypto.subtle.sign('Ed25519', kp.privateKey, new TextEncoder().encode(ts + body))).toString('hex');
  return new Request('https://bot.example/', { method: 'POST', body, headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': ts } });
}

// --- Fake data ---
const members = [
  { id: 1, name: 'Alice', position: 'Leader', level: 40, is_in_oc: true, last_action: { timestamp: now - 600, relative: '10 minutes ago' }, status: { state: 'Okay', description: 'Okay' } },
  { id: 2, name: 'Bob', position: 'Member', level: 12, is_in_oc: false, last_action: { timestamp: now - 4 * DAY, relative: '4 days ago' }, status: { state: 'Okay', description: 'Okay' } },
  { id: 3, name: 'Cara', position: 'Member', level: 20, is_in_oc: true, last_action: { timestamp: now - 3600, relative: '1 hour ago' }, status: { state: 'Traveling', description: 'Traveling to Japan' } },
  { id: 4, name: 'Dan', position: 'Recruit', level: 14, is_in_oc: true, last_action: { timestamp: now - 7200, relative: '2 hours ago' }, status: { state: 'Okay', description: 'Okay' } },
];
const crimes = [
  { id: 100, name: 'Mob Mentality', difficulty: 1, status: 'Recruiting', expired_at: now + 5 * 3600, ready_at: null,
    slots: [
      { position: 'Looter #1', checkpoint_pass_rate: 80, item_requirement: null, user: { id: 1, name: 'Alice' } },
      { position: 'Looter #2', checkpoint_pass_rate: 55, item_requirement: null, user: { id: 4, name: 'Dan' } },
      { position: 'Muscle', checkpoint_pass_rate: 0, item_requirement: null, user: null },
    ] },
  { id: 101, name: 'Pet Project', difficulty: 2, status: 'Planning', expired_at: now + 6 * DAY, ready_at: now + 1800,
    slots: [
      { position: 'Kidnapper', checkpoint_pass_rate: 75, item_requirement: { id: 568, is_reusable: true, is_available: false }, user: { id: 3, name: 'Cara' } },
    ] },
];
const balance = { faction: { money: 5_000_000_000, points: 1200, scope: 40 },
  members: [ { id: 1, username: 'Alice', money: 250_000_000, points: 50 }, { id: 4, username: 'Dan', money: 12_000_000, points: 0 } ] };

// --- Mocks ---
const fake = { contrib: {}, chain: { id: 1, current: 0, max: 10, timeout: 0, modifier: 1, cooldown: 0, start: 0, end: 0 }, war: null, news: {} };
const discordCalls = [];
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url ?? input);
  if (url.host === 'api.torn.com') {
    assert.equal(init.headers.Authorization, 'ApiKey TESTKEY');
    const p = url.pathname;
    let body;
    if (p === '/v2/faction/members') body = { members };
    else if (p === '/v2/faction/balance') body = { balance };
    else if (p === '/v2/faction/crimes') { assert.equal(url.searchParams.get('cat'), 'available'); body = { crimes }; }
    else if (p === '/v2/user/999/discord') { assert.ok(url.searchParams.get('timestamp')); body = { discord: { discord_id: '999', user_id: 4 } }; }
    else if (p === '/v2/user/555/discord') body = { error: { code: 6, error: 'Incorrect ID' } };
    else if (p === '/v2/faction/chain') body = { chain: fake.chain };
    else if (p === '/v2/faction/wars') body = { wars: { ranked: fake.war, raids: [], territory: [] }, pacts: [] };
    else if (p === '/v2/faction/news') body = { news: (fake.news[url.searchParams.get('cat')] || []).filter((n) => n.timestamp >= Number(url.searchParams.get('from') || 0)) };
    else if (p === '/v2/user/2/profile') body = { profile: { id: 2, name: 'Bob', level: 12, rank: 'Average Punk', age: 40, faction_id: 56879, status: { state: 'Hospital', description: 'In hospital for 20 mins' }, last_action: { status: 'Offline', relative: '4 days ago' }, life: { current: 100, maximum: 500 } } };
    else if (/^\/v2\/faction\/\d+\/basic$/.test(p)) body = { basic: { id: 56879, name: 'Meet Your Makers', tag: 'MyM', respect: 123456, members: 4, capacity: 30, days_old: 900, best_chain: 250, rank: { name: 'Silver', division: 2 } } };
    else if (/^\/v2\/faction\/\d+\/members$/.test(p)) body = { members };
    else if (p === '/v2/faction/contributors') body = { contributors: fake.contrib[url.searchParams.get('stat')] || [] };
    else throw new Error('unexpected torn ' + p);
    return new Response(JSON.stringify(body));
  }
  if (url.host === 'discord.com') {
    discordCalls.push({ method: init.method, path: url.pathname, body: init.body ? JSON.parse(init.body) : null });
    return new Response(init.method === 'PUT' || init.method === 'DELETE' ? null : JSON.stringify({ id: url.pathname.includes('@me/channels') ? 'DM1' : 'MSG1' }), { status: init.method === 'PUT' || init.method === 'DELETE' ? 204 : 200 });
  }
  throw new Error('unexpected fetch ' + url);
};
class KV { constructor() { this.m = new Map(); }
  async get(k) { return this.m.get(k) ?? null; } async put(k, v) { this.m.set(k, v); } async delete(k) { this.m.delete(k); }
  async list({ prefix }) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; } }
const env = { TORN_API_KEY: 'TESTKEY', DISCORD_TOKEN: 'T', DISCORD_PUBLIC_KEY: pubHex, DISCORD_APP_ID: 'APP', GUILD_ID: 'G',
  ALERT_CHANNEL_ID: 'CH', COUNCIL_ROLE_ID: 'COUNCIL', MEMBER_ROLE_ID: 'MYM', FACTION_ID: '56879', INACTIVE_DAYS: '3', MIN_CPR: '70',
  DAILY_CRON: '7 17 * * *', LINKS: new KV(), STATE: new KV() };
function ctx() { const p = []; return { waitUntil: (x) => p.push(x), done: () => Promise.all(p) }; }
async function interact(name, opts, { user = '999', roles = [] } = {}) {
  discordCalls.length = 0;
  const c = ctx();
  const body = JSON.stringify({ type: 2, token: 'TOK', data: { name, options: opts }, member: { user: { id: user }, roles, permissions: '0' } });
  const res = await worker.fetch(await signed(body), env, c);
  await c.done();
  const reply = discordCalls.find((d) => d.method === 'PATCH' && d.path.endsWith('@original'));
  return { res: await res.json(), reply: reply?.body.content, calls: [...discordCalls] };
}

// 1. Signature checks
{
  const bad = new Request('https://bot.example/', { method: 'POST', body: '{"type":1}', headers: { 'x-signature-ed25519': '00'.repeat(64), 'x-signature-timestamp': '1' } });
  assert.equal((await worker.fetch(bad, env, ctx())).status, 401);
  const ping = await worker.fetch(await signed('{"type":1}'), env, ctx());
  assert.deepEqual(await ping.json(), { type: 1 });
  console.log('✓ signature + ping');
}

// 2. /balance before verify
{
  const r = await interact('balance');
  assert.equal(r.res.type, 5); assert.equal(r.res.data.flags, 64);
  assert.match(r.reply, /Run `\/verify`/);
  console.log('✓ balance asks to verify');
}

// 3. /verify (Dan, discord 999) gives role + nickname
{
  const r = await interact('verify');
  assert.match(r.reply, /Verified as \*\*Dan\*\* \[4\]/);
  assert.ok(r.calls.some((c) => c.method === 'PUT' && c.path === '/api/v10/guilds/G/members/999/roles/MYM'));
  assert.ok(r.calls.some((c) => c.method === 'PATCH' && c.path === '/api/v10/guilds/G/members/999' && c.body.nick === 'Dan [4]'));
  assert.equal(await env.LINKS.get('d:999'), '4');
  console.log('✓ verify links + role + nick');
}

// 4. /verify with no Torn link
{
  const r = await interact('verify', undefined, { user: '555' });
  assert.match(r.reply, /couldn't find a Torn account/);
  console.log('✓ verify without Torn link');
}

// 5. /balance own, others (denied), others + all (council)
{
  let r = await interact('balance');
  assert.match(r.reply, /Dan.*\n.*\$12,000,000/);
  r = await interact('balance', [{ name: 'member', value: 'Alice' }]);
  assert.match(r.reply, /Only the Council/);
  r = await interact('balance', [{ name: 'member', value: 'alice' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /\$250,000,000/);
  r = await interact('balance', [{ name: 'member', value: 'all' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /Faction: \$5,000,000,000/); assert.ok(r.reply.indexOf('Alice') < r.reply.indexOf('Dan'));
  console.log('✓ balance own / denied / council / all');
}

// 6. /oc summary + problems
{
  const r = await interact('oc');
  assert.equal(r.res.data.flags, 0);
  assert.match(r.reply, /Mob Mentality.*Recruiting, 2\/3 filled/);
  assert.match(r.reply, /Muscle: _empty_/);
  assert.match(r.reply, /Dan is in Looter #2.*55% CPR/);
  assert.match(r.reply, /expires in (5h|4h 59m)/);
  assert.match(r.reply, /Cara.*missing the required item/);
  assert.match(r.reply, /ready in (30m|29m) but \*\*Cara\*\* is traveling/);
  assert.doesNotMatch(r.reply, /Alice is in/);
  console.log('✓ oc summary + issues');
}

// 7. /inactive council only
{
  let r = await interact('inactive');
  assert.match(r.reply, /Only the Council/);
  r = await interact('inactive', undefined, { roles: ['COUNCIL'] });
  assert.match(r.reply, /Bob\*\* \[2\] — last action 4 days ago/);
  assert.doesNotMatch(r.reply, /Alice\*\*/);
  assert.match(r.reply, /Not in an OC \(1\):\*\* Bob/);
  console.log('✓ inactive report');
}

// 8. Cron OC alerts dedupe
{
  discordCalls.length = 0;
  let c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 10, 30) }, env, c); await c.done();
  const first = discordCalls.filter((d) => d.path === '/api/v10/channels/CH/messages');
  assert.equal(first.length, 1); assert.match(first[0].body.content, /OC alerts/);
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 10, 30) }, env, c); await c.done();
  assert.equal(discordCalls.length, 0);
  console.log('✓ oc alerts sent once');
}

// 9. Daily report + role removal for someone who left
{
  await env.LINKS.put('d:777', '42'); // linked user no longer in faction
  discordCalls.length = 0;
  const c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 17, 7) }, env, c); await c.done();
  assert.ok(discordCalls.some((d) => d.path === '/api/v10/channels/CH/messages' && /Daily MyM report/.test(d.body.content)));
  assert.ok(discordCalls.some((d) => d.method === 'DELETE' && d.path === '/api/v10/guilds/G/members/777/roles/MYM'));
  assert.ok(!discordCalls.some((d) => d.method === 'DELETE' && d.path.includes('/members/999/')));
  console.log('✓ daily report + role cleanup');
}

// 10. Long message splitting
{
  const parts = _test.chunks(Array.from({ length: 300 }, (_, i) => `line ${i} ` + 'x'.repeat(20)).join('\n'));
  assert.ok(parts.length > 1 && parts.every((p) => p.length <= 1900));
  console.log('✓ chunking');
}
console.log('\nAll tests passed');

// 11. /setup registers commands; cron registers once
{
  discordCalls.length = 0;
  const r = await worker.fetch(new Request('https://bot.example/setup'), env, ctx());
  assert.equal(r.status, 200);
  const put = discordCalls.find((d) => d.method === 'PUT' && d.path === '/api/v10/applications/APP/guilds/G/commands');
  assert.ok(put && put.body.length === 13);
  discordCalls.length = 0;
  await env.STATE.put('commands', 'old');
  let c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 10, 30) }, env, c); await c.done();
  assert.equal(discordCalls.filter((d) => d.path.endsWith('/commands')).length, 1);
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 10, 30) }, env, c); await c.done();
  assert.equal(discordCalls.filter((d) => d.path.endsWith('/commands')).length, 0);
  console.log('✓ command self-registration');
}

// 12. Withdrawals
{
  assert.equal(_test.parseAmount('50m', 0), 50_000_000);
  assert.equal(_test.parseAmount('1.5b', 0), 1_500_000_000);
  assert.equal(_test.parseAmount('$250,000', 0), 250000);
  assert.equal(_test.parseAmount('all', 123), 123);
  assert.ok(Number.isNaN(_test.parseAmount('lots', 0)));

  let r = await interact('withdraw', [{ name: 'amount', value: '50m' }]);
  assert.match(r.reply, /only have \$12,000,000/);
  r = await interact('withdraw', [{ name: 'amount', value: 'abc' }]);
  assert.match(r.reply, /Write the amount/);
  r = await interact('withdraw', [{ name: 'amount', value: '5m' }], { user: '555' });
  assert.match(r.reply, /Run `\/verify`/);

  r = await interact('withdraw', [{ name: 'amount', value: '10m' }]);
  assert.match(r.reply, /Request sent: \*\*\$10,000,000/);
  const card = r.calls.find((c) => c.method === 'POST' && c.path === '/api/v10/channels/CH/messages');
  assert.match(card.body.content, /<@&COUNCIL>.*Withdrawal request/s);
  assert.match(card.body.content, /Dan\*\* \[4\]/);
  assert.deepEqual(card.body.allowed_mentions, { roles: ['COUNCIL'] });
  const paidId = card.body.components[0].components[0].custom_id;
  assert.match(paidId, /^wd:paid:\d+$/);

  r = await interact('withdraw', [{ name: 'amount', value: '1m' }]);
  assert.match(r.reply, /already have a pending/);

  async function click(custom_id, roles) {
    discordCalls.length = 0;
    const c = ctx();
    const body = JSON.stringify({ type: 3, token: 'TOK', data: { custom_id }, member: { user: { id: '111', username: 'yinx' }, nick: 'YinxYang', roles, permissions: '0' } });
    const res = await worker.fetch(await signed(body), env, c);
    await c.done();
    return { res: await res.json(), calls: [...discordCalls] };
  }
  let b = await click(paidId, []);
  assert.equal(b.res.type, 4); assert.match(b.res.data.content, /Only the Council/);
  b = await click(paidId, ['COUNCIL']);
  assert.equal(b.res.type, 7);
  assert.match(b.res.data.content, /Paid\*\* by YinxYang/);
  assert.deepEqual(b.res.data.components, []);
  assert.ok(b.calls.some((c) => c.path === '/api/v10/channels/DM1/messages' && /has been paid/.test(c.body.content)));
  b = await click(paidId, ['COUNCIL']);
  assert.match(b.res.data.content, /Already paid by YinxYang/);

  r = await interact('withdraw', [{ name: 'amount', value: 'all' }]);
  assert.match(r.reply, /\$12,000,000/);
  const denyId = r.calls.find((c) => c.path === '/api/v10/channels/CH/messages').body.components[0].components[1].custom_id;
  b = await click(denyId, ['COUNCIL']);
  assert.match(b.res.data.content, /Denied\*\* by YinxYang/);
  assert.ok(b.calls.some((c) => /was denied/.test(c.body?.content || '')));
  console.log('✓ withdrawals');
}

// 13. Channel split: OC alerts -> OC channel, reminder -> general, inactive -> alert channel
{
  env.OC_CHANNEL_ID = 'OCCH'; env.GENERAL_CHANNEL_ID = 'GEN'; env.INACTIVE_CHANNEL_ID = 'INACT';
  for (const k of [...env.STATE.m.keys()]) if (k.startsWith('alert:')) env.STATE.m.delete(k);
  discordCalls.length = 0;
  let c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 10, 30) }, env, c); await c.done();
  assert.ok(discordCalls.some((d) => d.path === '/api/v10/channels/OCCH/messages' && /OC alerts/.test(d.body.content)));
  assert.ok(!discordCalls.some((d) => d.path === '/api/v10/channels/CH/messages'));
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 19, 17, 7) }, env, c); await c.done();
  const gen = discordCalls.find((d) => d.path === '/api/v10/channels/GEN/messages');
  assert.match(gen.body.content, /Daily OC reminder.*Bob/s);
  assert.doesNotMatch(gen.body.content, /inactive/i);
  const council = discordCalls.find((d) => d.path === '/api/v10/channels/INACT/messages');
  assert.match(council.body.content, /Inactive for 3\+ days.*Bob/s);
  assert.doesNotMatch(council.body.content, /Not in an OC/);
  console.log('✓ channel split');
}

const at = (h, m) => Date.UTC(2026, 11, 20, h, m);
async function run(when) { discordCalls.length = 0; const c = ctx(); await worker.scheduled({ scheduledTime: when }, env, c); await c.done(); return [...discordCalls]; }
const posts = (calls, ch) => calls.filter((d) => d.method === 'POST' && d.path === `/api/v10/channels/${ch}/messages`);

// 14. Chain watch: low timer + bonus hold, each once
{
  env.CHAIN_CHANNEL_ID = 'CHAIN';
  // not armed -> no alerts even with a low timer
  fake.chain = { id: 8, current: 50, max: 100, timeout: 20, modifier: 1, cooldown: 0, start: now - 100, end: 0 };
  assert.equal(posts(await run(at(9, 1)), 'CHAIN').length, 0);
  await env.STATE.put('chainwatch:until', String(now + 3600));
  fake.chain = { id: 9, current: 97, max: 100, timeout: 45, modifier: 1, cooldown: 0, start: now - 3600, end: 0 };
  let calls = await run(at(10, 1));
  const ch = posts(calls, 'CHAIN');
  assert.equal(ch.length, 2);
  assert.match(ch[0].body.content, /<@&MYM>.*Chain at 97 — only 45s left/);
  assert.deepEqual(ch[0].body.allowed_mentions, { roles: ['MYM'] });
  assert.match(ch[1].body.content, /97\/100 — HOLD/);
  calls = await run(at(10, 2));
  assert.equal(posts(calls, 'CHAIN').length, 0);
  fake.chain = { ...fake.chain, current: 98, timeout: 300 };
  calls = await run(at(10, 3));
  assert.equal(posts(calls, 'CHAIN').length, 0);
  await env.STATE.delete('chainwatch:until');
  console.log('✓ chain watch');
}

// 15. War watch: matched, 1h reminder, start, hourly score, result
{
  env.WAR_CHANNEL_ID = 'WAR';
  fake.chain = { id: 1, current: 0, max: 0, timeout: 0, modifier: 1, cooldown: 0, start: 0, end: 0 };
  fake.war = { war_id: 77, start: now + 2 * DAY, end: null, target: 3000, winner: null,
    factions: [{ id: 56879, name: 'Meet Your Makers', score: 0, chain: 0 }, { id: 111, name: 'Bad Guys', score: 0, chain: 0 }] };
  let w = posts(await run(at(10, 5)), 'WAR');
  assert.equal(w.length, 1); assert.match(w[0].body.content, /Ranked war matched.*Bad Guys/s); assert.match(w[0].body.content, /<t:\d+:F>/);
  fake.war.start = now + 1800;
  w = posts(await run(at(10, 10)), 'WAR');
  assert.equal(w.length, 1); assert.match(w[0].body.content, /War starts <t:/);
  fake.war.start = now - 2 * 3600 - 60; fake.war.factions[0].score = 900; fake.war.factions[1].score = 300;
  w = posts(await run(at(10, 15)), 'WAR');
  assert.equal(w.length, 2); assert.match(w[0].body.content, /HAS STARTED/); assert.match(w[1].body.content, /hour 2.*Lead: \*\*\+600\*\*.*20%/s);
  w = posts(await run(at(10, 20)), 'WAR'); assert.equal(w.length, 0);
  fake.war.winner = 56879; fake.war.end = now - 10;
  w = posts(await run(at(10, 25)), 'WAR');
  assert.equal(w.length, 1); assert.match(w[0].body.content, /WE WON.*900/s);
  assert.equal(posts(await run(at(10, 35)), 'WAR').length, 0);
  fake.war = null; await env.STATE.delete('war:active'); // real KV expires it after 15 min
  console.log('✓ war watch');
}

// 16. News: armory log + Xanax rule alert outside war/chain + chain results
{
  // first run already happened during earlier ticks -> timestamps stored. Add new news after them.
  const t0 = now + 100;
  fake.news = {
    armoryAction: [{ id: 'a', timestamp: t0, text: '<a href="x">Bob</a> used one of the faction\'s Xanax items' }],
    armoryDeposit: [{ id: 'b', timestamp: t0 + 1, text: 'Alice deposited 5 x Blood Bag : A+' }],
    chain: [{ id: 'c', timestamp: t0 + 2, text: 'Meet Your Makers completed a chain of 250 hits' }],
  };
  for (const cat of ['armoryAction', 'armoryDeposit', 'chain']) await env.STATE.put(`news:last:${cat}`, String(now));
  const calls = await run(at(10, 40));
  const log = posts(calls, 'CH').find((d) => /Armory log/.test(d.body.content));
  assert.match(log.body.content, /Bob used one of the faction's Xanax items/); assert.doesNotMatch(log.body.content, /<a href/);
  assert.match(log.body.content, /Alice deposited 5 x Blood Bag/);
  const rule = posts(calls, 'INACT').find((d) => /Armory rule check/.test(d.body.content));
  assert.ok(rule); assert.match(rule.body.content, /<@&COUNCIL>/);
  assert.match(posts(calls, 'CHAIN')[0].body.content, /chain of 250 hits/);
  const again = await run(at(10, 45));
  assert.ok(!posts(again, 'CH').some((d) => /Armory log/.test(d.body.content)));
  // Xanax during an active chain -> no rule alert
  fake.news.armoryAction = [{ id: 'd', timestamp: t0 + 10, text: 'Dan used one of the faction\'s Xanax items' }];
  fake.chain = { id: 3, current: 40, max: 50, timeout: 200, modifier: 1, cooldown: 0, start: now - 600, end: 0 };
  const c2 = await run(at(10, 50));
  assert.ok(posts(c2, 'CH').some((d) => /Dan used/.test(d.body.content)));
  assert.ok(!posts(c2, 'INACT').some((d) => /Armory rule check/.test(d.body.content)));
  fake.chain = { id: 1, current: 0, max: 0, timeout: 0, modifier: 1, cooldown: 0, start: 0, end: 0 };
  fake.news = {};
  console.log('✓ news / armory log');
}

// 17. Members: join, leave, welcome DM, level 15
{
  await env.LINKS.put('t:5', '888');
  members.push({ id: 5, name: 'Eve', position: 'Recruit', level: 3, is_in_oc: false, last_action: { timestamp: now, relative: 'now' }, status: { state: 'Okay', description: 'Okay' } });
  const bob = members.find((m) => m.id === 2); const bobIdx = members.indexOf(bob); members.splice(bobIdx, 1);
  members.find((m) => m.id === 4).level = 15;
  await env.STATE.put('members:snapshot', JSON.stringify({ 1: ['Alice', 40], 2: ['Bob', 12], 3: ['Cara', 20], 4: ['Dan', 14] }));
  const calls = await run(at(11, 0));
  const council = posts(calls, 'INACT').map((d) => d.body.content).join('\n');
  assert.match(council, /Eve\*\* \[5\] joined/); assert.match(council, /Bob\*\* \[2\] left/);
  assert.ok(posts(calls, 'GEN').some((d) => /Dan\*\* just hit \*\*level 15/.test(d.body.content)));
  assert.ok(calls.some((d) => d.path === '/api/v10/users/@me/channels' && d.body.recipient_id === '888'));
  assert.ok(posts(calls, 'DM1').some((d) => /Welcome to Meet Your Makers, Eve/.test(d.body.content)));
  const again = await run(at(11, 5));
  assert.ok(!posts(again, 'INACT').some((d) => /joined|left/.test(d.body.content)));
  members.splice(bobIdx, 0, bob); members.pop(); members.find((m) => m.id === 4).level = 14;
  console.log('✓ member watch');
}

// 18. /request with Council buttons
{
  let r = await interact('request', [{ name: 'item', value: 'Xanax' }, { name: 'amount', value: 2 }, { name: 'reason', value: 'war' }]);
  assert.match(r.reply, /Request sent: \*\*2× Xanax/);
  const card = r.calls.find((c) => c.path === '/api/v10/channels/CH/messages');
  assert.match(card.body.content, /<@&COUNCIL>.*Armory request.*Dan.*2× Xanax.*Reason: war/s);
  const okId = card.body.components[0].components[0].custom_id;
  discordCalls.length = 0;
  const c = ctx();
  const body = JSON.stringify({ type: 3, token: 'TOK', data: { custom_id: okId }, member: { user: { id: '111', username: 'yinx' }, nick: 'YinxYang', roles: ['COUNCIL'], permissions: '0' } });
  const res = await (await worker.fetch(await signed(body), env, c)).json(); await c.done();
  assert.equal(res.type, 7); assert.match(res.data.content, /Given\*\* by YinxYang/);
  assert.ok(discordCalls.some((d) => /armory request.*approved/i.test(d.body?.content || '')));
  r = await interact('request', [{ name: 'item', value: 'Xanax' }], { user: '555' });
  assert.match(r.reply, /Run `\/verify`/);
  console.log('✓ armory requests');
}

// 19. /player and /faction
{
  let r = await interact('player', [{ name: 'player', value: 'bob' }]);
  assert.match(r.reply, /\*\*Bob\*\* \[2\]/); assert.match(r.reply, /Level \*\*12\*\*/); assert.match(r.reply, /🏥 In hospital/); assert.match(r.reply, /Meet Your Makers \[MyM\]/);
  r = await interact('player', [{ name: 'player', value: 'Stranger' }]);
  assert.match(r.reply, /Use a Torn \*\*ID\*\*/);
  r = await interact('faction');
  assert.match(r.reply, /Meet Your Makers\*\* \[MyM\]/); assert.match(r.reply, /Members: \*\*4\/30/); assert.match(r.reply, /🟢 Online 0 · 🟡 Idle 0 · ⚫ Offline 0/);
  assert.match(r.reply, /🏥 Hospital 0 · ✈️ Flying\/abroad 1/);
  r = await interact('faction', [{ name: 'id', value: 'abc' }]);
  assert.match(r.reply, /faction \*\*ID\*\*/);
  console.log('✓ lookups');
}

// 20. Welcome DM on first /verify only
{
  await env.STATE.delete('welcomed:4');
  let r = await interact('verify');
  assert.ok(r.calls.some((d) => /Welcome to Meet Your Makers, Dan/.test(d.body?.content || '')));
  r = await interact('verify');
  assert.ok(!r.calls.some((d) => /Welcome to Meet Your Makers/.test(d.body?.content || '')));
  console.log('✓ welcome on verify');
}

// 21. Weekly levelling / gym boards
{
  env.LEVELLING_CHANNEL_ID = 'LVL'; env.GYM_CHANNEL_ID = 'GYM';
  const mk = (rows) => rows.map(([id, username, value]) => ({ id, username, value, in_faction: true }));
  // levels: Alice 40, Bob 12, Cara 20, Dan 14
  fake.contrib = { gymenergy: mk([[1, 'Alice', 1000], [3, 'Cara', 5000]]), attackswon: mk([[1, 'Alice', 50], [2, 'Bob', 5], [4, 'Dan', 10]]),
    attacksleave: mk([[2, 'Bob', 4], [4, 'Dan', 8]]), organisedcrimesuccess: mk([[4, 'Dan', 3]]), revives: [] };
  let r = await interact('gym'); assert.match(r.reply, /first weekly snapshot/);
  let calls = await run(Date.UTC(2026, 11, 21, 17, 12)); // Monday: snapshot only
  assert.equal(posts(calls, 'LVL').length + posts(calls, 'GYM').length, 0);
  fake.contrib.gymenergy = mk([[1, 'Alice', 4000], [3, 'Cara', 5000]]);
  fake.contrib.attackswon = mk([[1, 'Alice', 90], [2, 'Bob', 5], [4, 'Dan', 45]]);
  fake.contrib.attacksleave = mk([[2, 'Bob', 4], [4, 'Dan', 40]]);
  fake.contrib.organisedcrimesuccess = mk([[4, 'Dan', 5]]);
  members.find((m) => m.id === 4).level = 15; // Dan levelled 14 -> 15 this week
  r = await interact('levelling');
  assert.match(r.reply, /1\. \*\*Bob\*\* \(lvl 12\) — 0 attacks won, 0 leaves ⚠️/);
  assert.doesNotMatch(r.reply, /Dan|Alice|Cara/);
  r = await interact('gym');
  assert.match(r.reply, /🥇 \*\*Alice\*\* — 3,000 E\n🥈 \*\*Cara\*\* — 0 E ⚠️\n🥉 \*\*Dan\*\* — 0 E ⚠️/);
  members.find((m) => m.id === 4).level = 14; // back under 15 to test levelling numbers
  r = await interact('levelling');
  assert.match(r.reply, /1\. \*\*Dan\*\* \(lvl 14\) — 35 attacks won, 32 leaves\n2\. \*\*Bob\*\*/);
  members.find((m) => m.id === 4).level = 16;
  calls = await run(Date.UTC(2026, 11, 28, 17, 12));
  const lvl = posts(calls, 'LVL')[0].body.content, gym = posts(calls, 'GYM')[0].body.content;
  assert.match(lvl, /Levelling Report/); assert.match(lvl, /Bob/); assert.doesNotMatch(lvl, /Dan/);
  assert.match(gym, /Gym Report/); assert.match(gym, /Dan\*\* — 0 E/);
  assert.ok(!posts(calls, 'GEN').some((d) => /Weekly MVPs/.test(d.body.content)));
  // level gain shows on the next week's board
  members.find((m) => m.id === 2).level = 14; // Bob 12 -> 14
  r = await interact('levelling'); assert.match(r.reply, /Bob\*\* \(lvl 14, \+2 🔼\)/);
  members.find((m) => m.id === 2).level = 12; members.find((m) => m.id === 4).level = 14;
  console.log('✓ weekly levelling + gym boards');
}

// 22. /help
{
  let r = await interact('help');
  assert.equal(r.res.data.flags, 64);
  assert.match(r.reply, /\/withdraw/); assert.match(r.reply, /\/levelling/); assert.doesNotMatch(r.reply, /Council only/);
  r = await interact('help', undefined, { roles: ['COUNCIL'] });
  assert.match(r.reply, /Council only.*\/inactive/s);
  console.log('✓ help');
}

// 23. /link (Council manual link)
{
  let r = await interact('link', [{ name: 'member', value: '4444' }, { name: 'torn_id', value: '3' }]);
  assert.match(r.reply, /Only the Council/);
  r = await interact('link', [{ name: 'member', value: '4444' }, { name: 'torn_id', value: 'cara' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /Torn \*\*ID\*\*/);
  r = await interact('link', [{ name: 'member', value: '4444' }, { name: 'torn_id', value: '3' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /Linked <@4444> to \*\*Cara\*\* \[3\]/);
  assert.equal(await env.LINKS.get('d:4444'), '3'); assert.equal(await env.LINKS.get('t:3'), '4444');
  assert.ok(r.calls.some((c) => c.method === 'PUT' && c.path === '/api/v10/guilds/G/members/4444/roles/MYM'));
  assert.ok(r.calls.some((c) => c.method === 'PATCH' && c.path === '/api/v10/guilds/G/members/4444' && c.body.nick === 'Cara [3]'));
  r = await interact('link', [{ name: 'member', value: '4445' }, { name: 'torn_id', value: '999999' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /they're not in MyM/);
  console.log('✓ council /link');
}

// 24. /chainwatch on/off + auto-on during ranked war
{
  fake.chain = { id: 20, current: 30, max: 50, timeout: 30, modifier: 1, cooldown: 0, start: now - 500, end: 0 };
  assert.equal(posts(await run(at(12, 1)), 'CHAIN').length, 0);
  let r = await interact('chainwatch', [{ name: 'action', value: 'on' }]);
  assert.match(r.reply, /Only the Council/);
  r = await interact('chainwatch', [{ name: 'action', value: 'on' }, { name: 'hours', value: 2 }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /on for 2h/);
  const ann = r.calls.find((c) => c.path === '/api/v10/channels/CHAIN/messages');
  assert.match(ann.body.content, /<@&MYM>.*CHAIN TIME/s);
  let calls = await run(at(12, 2));
  assert.ok(posts(calls, 'CHAIN').some((d) => /Chain at 30 — only 30s left/.test(d.body.content)));
  r = await interact('chainwatch', [{ name: 'action', value: 'off' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /Chain alerts are off\.$/);
  fake.chain = { ...fake.chain, current: 31 };
  assert.equal(posts(await run(at(12, 3)), 'CHAIN').length, 0);
  // ranked war running -> armed automatically
  fake.war = { war_id: 88, start: now - 600, end: null, target: 1000, winner: null,
    factions: [{ id: 56879, name: 'Meet Your Makers', score: 10, chain: 0 }, { id: 222, name: 'Foes', score: 5, chain: 0 }] };
  await run(at(12, 5)); // war watch marks war active
  assert.ok(await env.STATE.get('war:active'));
  fake.chain = { ...fake.chain, current: 32 };
  calls = await run(at(12, 6));
  assert.ok(posts(calls, 'CHAIN').some((d) => /Chain at 32/.test(d.body.content)));
  r = await interact('chainwatch', [{ name: 'action', value: 'off' }], { roles: ['COUNCIL'] });
  assert.match(r.reply, /stay on while the ranked war/);
  fake.war = null; await env.STATE.delete('war:active');
  r = await interact('help', undefined, { roles: ['COUNCIL'] });
  assert.match(r.reply, /\/chainwatch/);
  console.log('✓ chainwatch');
}
console.log('\nALL TESTS PASSED');
