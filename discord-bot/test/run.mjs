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
  { id: 1, name: 'Alice', position: 'Leader', is_in_oc: true, last_action: { timestamp: now - 600, relative: '10 minutes ago' }, status: { state: 'Okay', description: 'Okay' } },
  { id: 2, name: 'Bob', position: 'Member', is_in_oc: false, last_action: { timestamp: now - 4 * DAY, relative: '4 days ago' }, status: { state: 'Okay', description: 'Okay' } },
  { id: 3, name: 'Cara', position: 'Member', is_in_oc: true, last_action: { timestamp: now - 3600, relative: '1 hour ago' }, status: { state: 'Traveling', description: 'Traveling to Japan' } },
  { id: 4, name: 'Dan', position: 'Recruit', is_in_oc: true, last_action: { timestamp: now - 7200, relative: '2 hours ago' }, status: { state: 'Okay', description: 'Okay' } },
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
    else if (p === '/v2/user/999/discord') body = { discord: { discord_id: '999', user_id: 4 } };
    else if (p === '/v2/user/555/discord') body = { error: { code: 6, error: 'Incorrect ID' } };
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
  assert.match(r.reply, /expires in 5h/);
  assert.match(r.reply, /Cara.*missing the required item/);
  assert.match(r.reply, /ready in 30m but \*\*Cara\*\* is traveling/);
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
  let c = ctx(); await worker.scheduled({ cron: '*/30 * * * *' }, env, c); await c.done();
  const first = discordCalls.filter((d) => d.path === '/api/v10/channels/CH/messages');
  assert.equal(first.length, 1); assert.match(first[0].body.content, /OC alerts/);
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ cron: '*/30 * * * *' }, env, c); await c.done();
  assert.equal(discordCalls.length, 0);
  console.log('✓ oc alerts sent once');
}

// 9. Daily report + role removal for someone who left
{
  await env.LINKS.put('d:777', '42'); // linked user no longer in faction
  discordCalls.length = 0;
  const c = ctx(); await worker.scheduled({ cron: '7 17 * * *' }, env, c); await c.done();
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
  assert.ok(put && put.body.length === 5);
  discordCalls.length = 0;
  await env.STATE.put('commands', 'old');
  let c = ctx(); await worker.scheduled({ cron: '*/30 * * * *' }, env, c); await c.done();
  assert.equal(discordCalls.filter((d) => d.path.endsWith('/commands')).length, 1);
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ cron: '*/30 * * * *' }, env, c); await c.done();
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
  let c = ctx(); await worker.scheduled({ cron: '*/30 * * * *' }, env, c); await c.done();
  assert.ok(discordCalls.some((d) => d.path === '/api/v10/channels/OCCH/messages' && /OC alerts/.test(d.body.content)));
  assert.ok(!discordCalls.some((d) => d.path === '/api/v10/channels/CH/messages'));
  discordCalls.length = 0;
  c = ctx(); await worker.scheduled({ cron: '7 17 * * *' }, env, c); await c.done();
  const gen = discordCalls.find((d) => d.path === '/api/v10/channels/GEN/messages');
  assert.match(gen.body.content, /Daily OC reminder.*Bob/s);
  assert.doesNotMatch(gen.body.content, /inactive/i);
  const council = discordCalls.find((d) => d.path === '/api/v10/channels/INACT/messages');
  assert.match(council.body.content, /Inactive for 3\+ days.*Bob/s);
  assert.doesNotMatch(council.body.content, /Not in an OC/);
  console.log('✓ channel split');
}
console.log('All tests passed (incl. setup + withdrawals + channels)');
