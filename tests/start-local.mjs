import { spawn } from 'node:child_process';
import { loadEnv } from 'vite';

const env = { ...process.env, VITE_AUTH_EMULATOR_URL: 'http://127.0.0.1:9099' };
const projectId = loadEnv('development', process.cwd(), 'VITE_').VITE_FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('VITE_FIREBASE_PROJECT_ID is required for emulator tests');
// Only the emulator child receives the insert-only audit credential.
const auditPassword = env.AURUM_AUDIT_WRITER_PASSWORD;
delete env.AURUM_AUDIT_WRITER_PASSWORD;
delete env.DATABASE_PASSWORD;
delete env.POSTGRES_PASSWORD;
const emulatorEnv = { ...env, AURUM_AUDIT_PROJECT: projectId, AURUM_AUDIT_WRITER_PASSWORD: auditPassword };
const firebase = spawn(process.execPath, ['--require', './tests/emulator-audit.cjs', 'node_modules/firebase-tools/lib/bin/firebase.js', 'emulators:start', '--only', 'auth', '--project', projectId], { env: emulatorEnv, stdio: 'inherit' });
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], { env, stdio: 'inherit' });
const stop = () => { firebase.kill(); vite.kill(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
firebase.on('exit', code => { vite.kill(); process.exit(code ?? 1); });
vite.on('exit', code => { firebase.kill(); process.exit(code ?? 1); });
