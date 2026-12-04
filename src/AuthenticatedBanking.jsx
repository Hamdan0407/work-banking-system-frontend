import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';
import BankConnections from './BankConnections';
import GuidancePanel from './GuidancePanel';
import SimulationDesk from './SimulationDesk';
import FinancialWorkspace from './FinancialWorkspace';
import './banking-demo.css';
import './authenticated.css';

const pages = ['Home', 'Accounts', 'Cards', 'Transactions & payments', 'Insights', 'Security & settings'];
const api = import.meta.env.VITE_API_URL || 'http://localhost:18081';

function EmptyState({ title, children }) {
  return <div className="bd-empty"><strong>{title}</strong><p>{children}</p></div>;
}

function Panel({ title, children }) {
  return <section className="bd-panel"><h2>{title}</h2>{children}</section>;
}

export default function AuthenticatedBanking({ user, onExit, onAuthFailure }) {
  const pageStorageKey = `aurum.workspace.page.${user.firebaseUser?.uid || 'guest'}`;
  const [page, setPage] = useState(() => {
    const saved = window.sessionStorage.getItem(pageStorageKey);
    return pages.includes(saved) ? saved : 'Home';
  });
  const [workspace, setWorkspace] = useState(null);
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [menu, setMenu] = useState(false);
  const requestControllers = useRef(new Set());
  const loggedOut = useRef(false);
  const firebaseUser = user.firebaseUser;
  async function sendReset() {
    if (!firebaseUser?.email) return;
    setError(''); setSuccess('');
    try { await sendPasswordResetEmail(auth, firebaseUser.email); setSuccess('Password reset email sent.'); void request('/api/v1/guidance/session-events',{method:'POST',body:JSON.stringify({action:'PASSWORD_RESET_REQUEST'})}).catch(()=>{}); }
    catch { setError('Could not send the password reset email. Please try again.'); }
  }
  async function resendVerification() {
    if (!firebaseUser) return;
    setError(''); setSuccess('');
    try { await sendEmailVerification(firebaseUser); setSuccess('Verification email sent.'); }
    catch { setError('Could not send the verification email. Please try again.'); }
  }

  const request = useCallback(async (path, options = {}) => {
    if (loggedOut.current || !auth.currentUser || auth.currentUser.uid !== firebaseUser.uid) {
      throw new DOMException('Authentication ended.', 'AbortError');
    }
    const token = await auth.currentUser.getIdToken();
    if (loggedOut.current) throw new DOMException('Authentication ended.', 'AbortError');
    const controller = new AbortController();
    requestControllers.current.add(controller);
    let response;
    try {
      response = await fetch(api + path, {
        ...options,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...options.headers },
      });
    } finally {
      requestControllers.current.delete(controller);
    }
    if (response.status === 401) {
      loggedOut.current = true;
      requestControllers.current.forEach(active => active.abort());
      onAuthFailure();
      throw new Error('Your session has expired. Sign in again.');
    }
    if(response.status===422) throw new Error('Unsupported financial question. Choose a suggested question.');
    if(response.status===429) throw new Error('Question limit reached. Try again next minute.');
    if(response.status===403 && (await response.clone().json().catch(()=>({}))).code==='RECENT_SIGN_IN_REQUIRED') throw new Error('Sign out and sign in again to confirm this sensitive change.');
    if (response.status === 403) throw new Error('Your account cannot access this workspace.'); // throw new Error('Your account cannot access this workspace.');
    if (!response.ok) throw new Error('The request failed. Please try again.');
    return response.json();
  }, [firebaseUser.uid, onAuthFailure]);

  const load = useCallback(async () => {
    setError('');
    try {
      const w = await request('/api/v1/workspace').catch(cause => {
        if (cause.name !== 'TimeoutError') throw cause;
        return request('/api/v1/workspace');
      });
      const [p, prefs, security] = await Promise.all([
        request('/api/v1/profile'), request('/api/v1/preferences'), request('/api/v1/security/activity'),
      ]);
      setWorkspace(w);
      setProfile(p);
      setName(p.displayName);
      setPreferences(prefs);
      setActivity(security.events || []);
    } catch (cause) {
      if (cause.name === 'AbortError') return;
      setError(cause.name === 'TimeoutError' ? 'The workspace server did not respond. Please try again shortly.' : cause.message);
    }
  }, [request]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => () => { loggedOut.current = true; requestControllers.current.forEach(active => active.abort()); }, []);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    try {
      const updated = await request('/api/v1/profile', { method: 'PATCH', body: JSON.stringify({ displayName: name.trim() }) });
      setProfile(updated);
      setSuccess('Profile saved.');
      setActivity((await request('/api/v1/security/activity')).events || []);
    } catch (cause) { setError(cause.message); }
    finally { setSaving(false); }
  }

  async function changeNotifications(event) {
    const checked = event.target.checked;
    setSaving(true); setError(''); setSuccess('');
    try {
      setPreferences(await request('/api/v1/preferences', { method: 'PATCH', body: JSON.stringify({ emailNotifications: checked }) }));
      setSuccess('Notification preference saved.');
      setActivity((await request('/api/v1/security/activity')).events || []);
    } catch (cause) { setError(cause.message); }
    finally { setSaving(false); }
  }

  const choose = entry => {
    window.sessionStorage.setItem(pageStorageKey, entry);
    setPage(entry);
    setMenu(false);
    setSuccess('');
  };

  return <div className="bd-shell">
    <aside className={'bd-sidebar' + (menu ? ' bd-open' : '')}>
      <div className="bd-brand"><span className="bd-mark">A</span>AURUM <small>Bank</small></div>
      <nav aria-label="Main navigation">{pages.map((entry, index) => <button key={entry} className={page === entry ? 'bd-active' : ''} onClick={() => choose(entry)}><span aria-hidden="true">{['⌂', '▤', '▣', '⇄', '▥', '⚿'][index]}</span>{entry}</button>)}</nav>
      <div className="bd-sidebar-foot"><span>{workspace?.mode?.toUpperCase() || 'PERSONAL'} WORKSPACE</span><small>No accounts connected</small></div>
    </aside>
    {menu && <button className="bd-mobile-scrim" aria-label="Close menu" onClick={() => setMenu(false)}/>}
    <div className="bd-main">
      <header className="bd-topbar"><button className="bd-menu-button" aria-label="Open menu" onClick={() => setMenu(true)}>☰</button><strong>AURUM Bank</strong><button className="bd-button bd-secondary" onClick={async()=>{try{await request('/api/v1/guidance/session-events',{method:'POST',body:JSON.stringify({action:'LOGOUT_REQUEST'})});}catch{} finally{onExit();}}}>Sign out</button></header>
      <main className="bd-content">
        {error && <div role="alert" className="bd-error">{error} <button onClick={load}>Retry</button></div>}
        {success && <div role="status" className="bd-success">{success}</div>}
        {!workspace && !error && <div role="status" className="bd-panel">Preparing your workspace…</div>}
        {workspace && <>
          <div className="bd-page-header"><div><h1>{page === 'Home' ? `Welcome, ${profile?.displayName || 'customer'}` : page}</h1><p>Your private AURUM workspace</p></div></div>
          {page === 'Home' && <><Panel title="Get started"><p className="bd-muted">Your workspace is ready. Bank connections will become available in a later phase.</p><p className="bd-muted">No accounts, cards, balances, or transactions have been added.</p></Panel><Panel title="Your workspace"><p className="bd-muted">Created {new Date(workspace.createdAt).toLocaleDateString('en-IN')} · {workspace.mode} mode</p></Panel></>}
          {page === 'Accounts' && <BankConnections view="accounts" />}
          {page === 'Cards' && <SimulationDesk request={request} cardsOnly/>}
          {page === 'Transactions & payments' && <><SimulationDesk request={request}/><BankConnections view="transactions" /><FinancialWorkspace initial="transactions" /></>}
          {page === 'Insights' && <><FinancialWorkspace initial="summary" /><GuidancePanel request={request}/></>}
          {page === 'Security & settings' && <><GuidancePanel request={request} security/>
            <Panel title="Profile"><form className="bd-form" onSubmit={saveProfile}><label>Display name<input value={name} onChange={event => setName(event.target.value)} maxLength={100} required/></label><button className="bd-button" disabled={saving || !name.trim()}>Save profile</button></form></Panel>
            <Panel title="Preferences"><label className="bd-preference"><input type="checkbox" checked={preferences?.emailNotifications ?? false} onChange={changeNotifications} disabled={saving}/> Email notifications</label></Panel>
            <Panel title="Account security"><p className="bd-muted">Signed in with {firebaseUser?.providerData?.some(provider => provider.providerId === 'google.com') ? 'Google' : 'email and password'}.</p><p className="bd-muted">Email: {firebaseUser?.email || 'Not available'} · {firebaseUser?.emailVerified ? 'Verified' : 'Verification pending'}</p><div className="bd-security-actions">{firebaseUser?.providerData?.some(provider => provider.providerId === 'password') && <button className="bd-button bd-secondary" onClick={sendReset}>Send password reset email</button>}{firebaseUser && !firebaseUser.emailVerified && <button className="bd-button bd-secondary" onClick={resendVerification}>Resend verification email</button>}</div><p className="bd-muted">Authenticator app setup is unavailable in this version.</p></Panel>
            <Panel title="Workspace activity">{activity.length ? <ul className="bd-activity-list">{activity.map((event, index) => <li key={event.eventType + event.occurredAt + index}><span>{event.eventType.replaceAll('_', ' ').toLowerCase()}</span><time dateTime={event.occurredAt}>{new Date(event.occurredAt).toLocaleString('en-IN')}</time></li>)}</ul> : <EmptyState title="No activity yet">Workspace changes will appear here.</EmptyState>}</Panel>
          </>}
        </>}
        <footer>AURUM Bank is a simulated banking project. No real financial services are provided.</footer>
      </main>
    </div>
  </div>;
}
