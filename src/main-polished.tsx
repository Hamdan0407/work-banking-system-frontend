import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth } from './firebase';
import BankingDemo from './BankingDemo.jsx';
import AuthenticatedBanking from './AuthenticatedBanking.jsx';
import './style.css';
import './auth-moment.css';

type AuthState = { loading: boolean; user: User | null; demo: boolean; error: string };
const provider = new GoogleAuthProvider();

function Brand({ inverse = false }: { inverse?: boolean }) {
  return <div className={`auth-brand ${inverse ? 'auth-brand-inverse' : ''}`}><span className="auth-mark">A</span><span><strong>AURUM</strong><small>Bank</small></span></div>;
}

function AuthMoment({ kind }: { kind: 'welcome' | 'signout' }) {
  return <div className={`aurum-moment aurum-moment-${kind}`} role="status" aria-live="polite">
    <div className="aurum-moment-panel aurum-moment-panel-left" aria-hidden="true" />
    <div className="aurum-moment-panel aurum-moment-panel-right" aria-hidden="true" />
    <div className="aurum-moment-content">
      <div className="aurum-moment-brand"><span className="aurum-moment-mark">A</span><strong>AURUM <small>Bank</small></strong></div>
      <p>{kind === 'welcome' ? 'Opening your workspace' : 'Signing you out'}</p>
    </div>
    <span className="aurum-moment-rule" aria-hidden="true" />
  </div>;
}

function AuthGate() {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, demo: false, error: '' });
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [register, setRegister] = useState(false); const [busy, setBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');
  const [transition, setTransition] = useState<'welcome' | 'signout' | null>(null);
  const seenAuth = useRef(false);
  const lastUid = useRef<string | null>(null);
  const transitionTimer = useRef<number | undefined>(undefined);
  const workspaceUser = useMemo(() => state.user ? { firebaseUser: state.user } : null, [state.user]);
  const showWelcome = useCallback(() => {
    window.clearTimeout(transitionTimer.current);
    setTransition('welcome');
    transitionTimer.current = window.setTimeout(() => setTransition(null), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 850);
  }, []);
  const exit = useCallback(async () => {
    if (transition === 'signout') return;
    window.clearTimeout(transitionTimer.current);
    setTransition('signout');
    await new Promise(resolve => window.setTimeout(resolve, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 650));
    try { await signOut(auth); }
    catch { setState(s => ({ ...s, error: 'Could not sign out. Please try again.' })); }
    finally { setTransition(null); }
  }, [transition]);
  const authFailure = useCallback(() => { void signOut(auth); }, []);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      const welcome = seenAuth.current && user?.emailVerified && lastUid.current !== user.uid;
      lastUid.current = user?.uid ?? null;
      seenAuth.current = true;
      setState({ loading: false, user, demo: false, error: '' });
      if (welcome) showWelcome();
    });
    return () => { unsubscribe(); window.clearTimeout(transitionTimer.current); };
  }, [showWelcome]);
  async function submit(event: React.FormEvent) { event.preventDefault(); setBusy(true); setState(s => ({ ...s, error: '' })); try { const result = register ? await createUserWithEmailAndPassword(auth, email, password) : await signInWithEmailAndPassword(auth, email, password); if (register && !result.user.emailVerified) await sendEmailVerification(result.user); } catch (error) { setState(s => ({ ...s, error: error instanceof Error ? error.message : 'Authentication failed.' })); } finally { setBusy(false); } }
  async function resetPassword() { if (!email) { setState(s => ({ ...s, error: 'Enter your email first.' })); return; } try { await sendPasswordResetEmail(auth, email); setState(s => ({ ...s, error: 'Password reset email sent.' })); } catch (error) { setState(s => ({ ...s, error: error instanceof Error ? error.message : 'Could not send reset email.' })); } }
  async function checkVerification() { if (!state.user) return; setBusy(true); try { await reload(state.user); await state.user.getIdToken(true); setVerificationMessage(state.user.emailVerified ? '' : 'Your email is not verified yet. Check your inbox and try again.'); setState(s => ({ ...s })); if (state.user.emailVerified) showWelcome(); } catch { setVerificationMessage('Could not check verification. Try again.'); } finally { setBusy(false); } }
  async function resendVerification() { if (!state.user) return; setBusy(true); try { await sendEmailVerification(state.user); setVerificationMessage('Verification email sent.'); } catch { setVerificationMessage('Could not send verification email. Try again later.'); } finally { setBusy(false); } }
  if (state.loading) return <main className="auth-loading" role="status">Checking your session…</main>;
  if (transition === 'signout') return <AuthMoment kind="signout" />;
  if (state.demo) return <BankingDemo />;
  if (state.user && !state.user.emailVerified) return <main className="auth-loading"><section className="auth-card"><Brand /><h1>Verify your email</h1><p>We sent a confirmation link to {state.user.email}. Open it, then return here.</p>{verificationMessage && <p role="status">{verificationMessage}</p>}<div className="auth-security-actions"><button className="auth-primary" disabled={busy} onClick={checkVerification}>I've verified my email</button><button className="auth-google" disabled={busy} onClick={resendVerification}>Resend email</button><button className="auth-demo" onClick={exit}>Sign out</button></div></section></main>;
  if (workspaceUser) return <><AuthenticatedBanking key={workspaceUser.firebaseUser.uid} user={workspaceUser} onExit={exit} onAuthFailure={authFailure} />{transition === 'welcome' && <AuthMoment kind="welcome" />}</>;
  return <div className="auth-page"><section className="auth-hero"><Brand inverse /><div className="auth-hero-copy"><p className="auth-eyebrow">PERSONAL BANKING, MADE CLEAR</p><h1>Move with confidence.</h1><p>One calm, secure place for your everyday money, future plans, and financial decisions.</p><div className="auth-points"><span><b>01</b> A private workspace for your finances</span><span><b>02</b> Clear tools that keep you in control</span></div></div><div className="auth-hero-footer">AURUM Bank <span>Secure by design</span></div></section><section className="auth-form-side"><div className="auth-mobile-brand"><Brand /></div><div className="auth-card"><div className="auth-card-heading"><p className="auth-eyebrow">{register ? 'JOIN AURUM BANK' : 'WELCOME BACK'}</p><h2>{register ? 'Create your account' : 'Sign in to your workspace'}</h2><p>{register ? 'Your private banking workspace starts here.' : 'Enter your details to continue securely.'}</p></div>{state.error && <p role="alert" className="auth-alert">{state.error}</p>}<form onSubmit={submit}><label>Email address<input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label><label>Password<input type="password" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required autoComplete={register ? 'new-password' : 'current-password'} /></label><div className="auth-form-meta">{!register && <button type="button" className="auth-link" onClick={resetPassword}>Forgot password?</button>}<span>{register ? 'Use at least 6 characters' : 'Protected with Firebase Auth'}</span></div><button className="auth-primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <span>→</span></button></form><div className="auth-divider"><span>or continue with</span></div><button type="button" className="auth-google" onClick={() => signInWithPopup(auth, provider)}><span className="google-g">G</span>Google</button><p className="auth-switch">{register ? 'Already have an account?' : 'New to AURUM?'} <button type="button" onClick={() => setRegister(!register)}>{register ? 'Sign in' : 'Create an account'}</button></p><button type="button" className="auth-demo" onClick={() => setState(s => ({ ...s, demo: true }))}>Explore sample experience</button></div><p className="auth-legal">By continuing, you agree to use AURUM as a simulated banking experience.</p></section></div>;
}
createRoot(document.getElementById('root')!).render(<AuthGate />);
