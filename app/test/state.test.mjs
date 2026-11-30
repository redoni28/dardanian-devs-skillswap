import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SessionRequest } from '../session-request.mjs';

const oldSource = readFileSync(new URL('./fixtures/SessionRequest.before-state.mjs.txt', import.meta.url), 'utf8');
const errorModule = new URL('../errors.mjs', import.meta.url).href;
const baselineModule = `import { AppError } from '${errorModule}';\n${oldSource}`;
const { SessionRequest: BeforeState } = await import(`data:text/javascript;base64,${Buffer.from(baselineModule).toString('base64')}`);
const row = { id: 1, learnerId: 10, tutorId: 20, startAt: 1000, endAt: 2000 };

test('State preserves the real before-version rules for all statuses, roles, time boundaries and actions', () => {
  const statuses = ['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'COMPLETED'];
  for (const status of statuses) {
    for (const actorId of [10, 20, 30]) {
      for (const now of [999, 1000, 1500, 2000, 2001]) {
        const input = { ...row, status };
        assert.deepEqual(new SessionRequest(input).allowedActions(actorId, now),
          new BeforeState(input).allowedActions(actorId, now));
        for (const action of ['accept', 'decline', 'cancel', 'complete', 'unknown']) {
          const previous = new BeforeState(input);
          const current = new SessionRequest(input);
          let rejection;
          try { previous.changeStatus(action, actorId, now); }
          catch (error) { rejection = error; }
          if (rejection) {
            assert.throws(() => current.changeStatus(action, actorId, now), error =>
              error.status === rejection.status && error.message === rejection.message);
          } else current.changeStatus(action, actorId, now);
          assert.equal(current.status, previous.status, `${status}: ${actorId}, ${now}, ${action}`);
        }
      }
    }
  }
});

test('one request changes behavior as its state changes, and a saved status restores the same phase', () => {
  const request = new SessionRequest(row);
  assert.equal(request.status, 'PENDING');
  request.changeStatus('accept', 20, 999);
  assert.equal(request.status, 'ACCEPTED');
  assert.deepEqual(request.allowedActions(20, 999), ['cancel']);
  const restored = new SessionRequest({ ...row, status: request.status });
  assert.deepEqual(restored.allowedActions(20, 2000), ['complete']);
  restored.changeStatus('complete', 20, 2000);
  assert.equal(restored.status, 'COMPLETED');
  assert.deepEqual(restored.allowedActions(20, 2001), []);
  assert.throws(() => restored.changeStatus('complete', 20, 2001), { status: 409 });
  assert.throws(() => new SessionRequest({ ...row, status: 'UNKNOWN' }), /Unknown saved session status/);
});
