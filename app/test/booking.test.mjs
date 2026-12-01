import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSkillSwapServer } from '../server.mjs';

const initialTime = Date.parse('2030-02-01T08:00:00Z');
const iso = (hour, minute = 0) => new Date(Date.UTC(2030, 1, 1, hour, minute)).toISOString();
const request = (listingId, startAt = iso(12), endAt = iso(13)) => ({ listingId, startAt, endAt,
  meetingDetails: 'Campus library', message: 'Could you show me the basics?' });

async function openServer(t, options) {
  const server = createSkillSwapServer(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  async function call(expected, path, { actor, method = 'GET', body } = {}) {
    const headers = actor ? { 'X-Demo-Student': String(actor) } : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, { method, headers,
      body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json();
    if (Array.isArray(expected)) assert.ok(expected.includes(response.status), JSON.stringify(data));
    else assert.equal(response.status, expected, JSON.stringify(data));
    return data;
  }
  const close = () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  t.after(() => server.listening ? close() : undefined);
  return { call, close };
}

test('demo students can teach and learn; only the right participant may act', async t => {
  let now = initialTime;
  const { call } = await openServer(t, { now: () => now });
  const demo = await call(200, '/demo');
  assert.deepEqual(demo.students.map(s => s.name), ['Arta', 'Dren', 'Nora']);
  await call(400, '/dashboard');
  const [offer] = await call(200, '/listings?q=javascript&category=Technology', { actor: 1 });
  assert.equal(offer.ownerId, 2);
  await call(409, '/requests', { actor: 2, method: 'POST', body: request(offer.id) });
  await call(400, '/requests', { actor: 1, method: 'POST', body: request(offer.id, iso(5), iso(6)) });
  const booking = await call(201, '/requests', { actor: 1, method: 'POST', body: request(offer.id) });
  assert.equal(booking.status, 'PENDING');
  assert.deepEqual((await call(200, '/dashboard', { actor: 1 })).summary,
    { pending: 1, accepted: 0, completed: 0, incomingPending: 0 });
  assert.deepEqual((await call(200, '/dashboard', { actor: 2 })).summary,
    { pending: 1, accepted: 0, completed: 0, incomingPending: 1 });
  assert.deepEqual((await call(200, '/dashboard', { actor: 3 })).summary,
    { pending: 0, accepted: 0, completed: 0, incomingPending: 0 });
  const path = `/requests/${booking.id}`;
  await call(404, `${path}/accept`, { actor: 3, method: 'POST' });
  await call(409, `${path}/accept`, { actor: 1, method: 'POST' });
  assert.equal((await call(200, `${path}/accept`, { actor: 2, method: 'POST' })).status, 'ACCEPTED');
  await call(409, `${path}/accept`, { actor: 2, method: 'POST' });
  await call(409, `${path}/complete`, { actor: 2, method: 'POST' });
  for (const actor of [1, 2]) {
    const dashboard = await call(200, '/dashboard', { actor });
    assert.equal(dashboard.sessions[0].status, 'ACCEPTED');
    assert.deepEqual(dashboard.summary, { pending: 0, accepted: 1, completed: 0, incomingPending: 0 });
  }
  now = Date.parse(iso(12));
  await call(409, `${path}/cancel`, { actor: 1, method: 'POST' });
  now = Date.parse(iso(13));
  await call(409, `${path}/complete`, { actor: 1, method: 'POST' });
  assert.equal((await call(200, `${path}/complete`, { actor: 2, method: 'POST' })).status, 'COMPLETED');
  assert.deepEqual((await call(200, '/dashboard', { actor: 2 })).summary,
    { pending: 0, accepted: 0, completed: 1, incomingPending: 0 });
  await call(409, `${path}/cancel`, { actor: 2, method: 'POST' });
});

test('simultaneous acceptances cannot double book a tutor or a learner; back-to-back is allowed', async t => {
  const { call } = await openServer(t, { now: () => initialTime });
  const add = (actor, listing, start, end) => call(201, '/requests', { actor, method: 'POST', body: request(listing, start, end) });
  const [first, second] = await Promise.all([add(1, 2), add(3, 2, iso(12, 30), iso(13, 30))]);
  const [dateOne, dateTwo] = await Promise.all([first.id, second.id].map(id => call([200, 409], `/requests/${id}/accept`, { actor: 2, method: 'POST' })));
  const accepted = dateOne.status === 'ACCEPTED' ? first : second;
  const rejected = accepted === first ? dateTwo : dateOne;
  assert.match(rejected.error, /already has an accepted session/);
  const sharedStudent = accepted === first ? 1 : 3;
  const crossingRoles = sharedStudent === 1 ? await add(3, 1) : await add(1, 3);
  await call(409, `/requests/${crossingRoles.id}/accept`, { actor: sharedStudent, method: 'POST' });
  const end = accepted === first ? iso(13) : iso(13, 30);
  const next = await add(1, 2, end, iso(14));
  await call(200, `/requests/${next.id}/accept`, { actor: 2, method: 'POST' });
  const dashboard = await call(200, '/dashboard', { actor: 2 });
  assert.equal(dashboard.sessions.filter(s => s.status === 'ACCEPTED').length, 2);
  const waiting = accepted === first ? second : first;
  assert.equal(dashboard.sessions.find(s => s.id === waiting.id).status, 'PENDING');
  assert.equal((await call(200, `/requests/${accepted.id}/cancel`, { actor: 2, method: 'POST' })).status, 'CANCELLED');
  assert.deepEqual((await call(200, '/dashboard', { actor: 2 })).summary,
    { pending: 1, accepted: 1, completed: 0, incomingPending: 1 });
});

test('search timing adds a measurement without changing the search contract', async t => {
  const timings = [];
  const plain = await openServer(t);
  const timed = await openServer(t, { onSearchTimed: duration => timings.push(duration) });
  const path = '/listings?q=javascript&category=Technology';
  const expected = await plain.call(200, path, { actor: 1 });
  assert.equal(expected.length, 1);
  assert.deepEqual(await timed.call(200, path, { actor: 1 }), expected);
  assert.equal(timings.length, 1);
  assert.ok(Number.isFinite(timings[0]) && timings[0] >= 0);
  const invalid = '/listings?category=NotValid';
  assert.deepEqual(await timed.call(400, invalid, { actor: 1 }), await plain.call(400, invalid, { actor: 1 }));
});

test('publish, edit, archive, and profile changes survive a server restart', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'skillswap-test-'));
  const filename = join(dir, 'demo.db');
  const first = await openServer(t, { filename, now: () => initialTime });
  const { call } = first;
  const listing = { title: 'Practice SQL', category: 'Technology', description: 'Try joins together.', availabilityNote: 'After class' };
  const { id } = await call(201, '/listings', { actor: 1, method: 'POST', body: listing });
  await call(404, `/listings/${id}`, { actor: 2, method: 'PUT', body: listing });
  await call(200, `/listings/${id}`, { actor: 1, method: 'PUT', body: { ...listing, title: 'Learn SQL' } });
  assert.equal((await call(200, '/listings?q=sql&category=Technology', { actor: 2 }))[0].title, 'Learn SQL');
  const { id: requestId } = await call(201, '/requests', { actor: 2, method: 'POST', body: request(id) });
  await call(404, `/listings/${id}/archive`, { actor: 2, method: 'POST' });
  await call(200, `/listings/${id}/archive`, { actor: 1, method: 'POST' });
  await call(404, '/requests', { actor: 3, method: 'POST', body: request(id) });
  await call(200, '/profile', { actor: 2, method: 'PUT', body: { name: 'Dren', learningInterests: 'SQL' } });
  await first.close();

  const second = await openServer(t, { filename, now: () => initialTime });
  try {
    assert.deepEqual(await second.call(200, '/listings?q=sql', { actor: 2 }), []);
    const dashboard = await second.call(200, '/dashboard', { actor: 2 });
    assert.equal(dashboard.student.learningInterests, 'SQL');
    assert.equal(dashboard.sessions.find(s => s.id === requestId).status, 'PENDING');
    assert.equal((await second.call(200, `/requests/${requestId}/decline`, { actor: 1, method: 'POST' })).status, 'DECLINED');
  } finally {
    await second.close();
    rmSync(filename);
    rmdirSync(dir);
  }
});
