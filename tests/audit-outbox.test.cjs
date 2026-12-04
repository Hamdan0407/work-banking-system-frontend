const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AuditOutbox } = require('./audit-outbox.cjs');

test('retries failed insert with stable id and accepts duplicate delivery', async () => {
  const delivered = new Set();
  let calls = 0;
  const box = new AuditOutbox(async (id, event) => {
    calls++;
    if (calls === 1) throw Error('database down');
    delivered.add(id + ':' + event.type);
  }, { retryMs: 1 });
  assert.equal(box.enqueue({ type: 'FAILED_SIGN_IN' }), true);
  await box.flush();
  assert.equal(box.pending.length, 1);
  await box.flush();
  assert.equal(box.pending.length, 0);
  assert.equal(delivered.size, 1);
  assert.equal(calls, 2);
  await box.close();
});

test('bounded queue reports overflow and retry exhaustion', async () => {
  const box = new AuditOutbox(async () => { throw Error('database down'); },
    { capacity: 1, maximumRetries: 2, retryMs: 1000 });
  assert.equal(box.enqueue({ type: 'PASSWORD_RESET_REQUEST' }), true);
  assert.equal(box.enqueue({ type: 'EMAIL_VERIFICATION_REQUEST' }), false);
  await box.flush();
  assert.equal(box.pending.length, 1);
  await box.flush();
  assert.equal(box.pending.length, 0);
  await box.close();
});

test('shutdown drains an in-flight audit retry after database recovery', async () => {
  let attempts = 0;
  const saved = [];
  const box = new AuditOutbox(async (id, event) => {
    if (++attempts === 1) throw Error('temporary outage');
    saved.push({ id, type: event.type });
  }, { retryMs: 1 });
  box.enqueue({ type: 'EMAIL_VERIFICATION_REQUEST' });
  await box.close();
  assert.equal(attempts, 2);
  assert.equal(saved.length, 1);
  assert.equal(box.pending.length, 0);
});
