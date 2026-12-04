// Preloaded only by tests/start-local.mjs in the Firebase CLI process.
const { createHash } = require('node:crypto');
const { Pool } = require('pg');
const { EmulatorLogger } = require('firebase-tools/lib/emulator/emulatorLogger');
const { authOperations } = require('firebase-tools/lib/emulator/auth/operations');
const { AuditOutbox } = require('./audit-outbox.cjs');

const project = process.env.AURUM_AUDIT_PROJECT;
const password = process.env.AURUM_AUDIT_WRITER_PASSWORD;
if (!project || !password || process.env.NODE_ENV === 'production' ||
    process.env.VITE_AUTH_EMULATOR_URL !== 'http://127.0.0.1:9099') {
  throw new Error('Local emulator audit configuration required');
}
const pool = new Pool({
  host: '127.0.0.1', port: Number(process.env.AURUM_AUDIT_DB_PORT || 15432),
  user: 'aurum_emulator_writer', database: 'aurum_simulation', password, max: 2,
  connectionTimeoutMillis: 3000, application_name: 'aurum_local_auth_emulator',
});
pool.on('error', () => console.error('Local audit database connection interrupted'));

// Firebase CLI normally prints development OOB URLs and some raw auth errors.
const originalLog = EmulatorLogger.prototype.log;
EmulatorLogger.prototype.log = function (...args) {
  if (this.name !== 'auth') return originalLog.apply(this, args);
};

/** @type {import('./trusted-auth-event-source').TrustedAuthEventSource} */
const emulatorSource = {
  subscribe(record) {
    const accounts = authOperations.identitytoolkit.accounts;
    for (const operation of ['signInWithPassword', 'sendOobCode']) {
      const handle = accounts[operation];
      if (typeof handle !== 'function') throw new Error('Unsupported emulator version');
      accounts[operation] = async function (state, body, ...rest) {
        let response;
        let succeeded = false;
        try {
          response = await handle.call(this, state, body, ...rest);
          succeeded = true;
          return response;
        } finally {
          if (state.projectId === project && !state.tenantId) {
            let type;
            if (operation === 'signInWithPassword' && !succeeded) type = 'FAILED_SIGN_IN';
            if (operation === 'sendOobCode' && body.requestType === 'PASSWORD_RESET') type = 'PASSWORD_RESET_REQUEST';
            if (operation === 'sendOobCode' && body.requestType === 'VERIFY_EMAIL') type = 'EMAIL_VERIFICATION_REQUEST';
            if (type) {
              // For verification, only the emulator's resolved target is authoritative.
              const target = type === 'EMAIL_VERIFICATION_REQUEST' ? response?.email : body.email;
              const uid = typeof target === 'string' && state.getUserByEmail(target.trim().toLowerCase())?.localId;
              const digest = uid ? createHash('sha256').update('https://securetoken.google.com/' + project + '/' + uid).digest() : null;
              await record({ type, digest, outcome: succeeded ? 'REQUESTED' : 'REJECTED' });
            }
          }
        }
      };
    }
  },
};

const outbox = new AuditOutbox(async (id, { type, digest, outcome }) => {
  try {
    await pool.query('insert into emulator_auth_event(id,event_type,target_hash,outcome) values ($1,$2,$3,$4)',
      [id, type, digest, outcome]);
  } catch (failure) {
    if (failure.code !== '23505') throw failure;
  }
});
emulatorSource.subscribe(async event => { outbox.enqueue(event); });
process.once('SIGTERM', () => { void outbox.close().finally(() => pool.end()); });
