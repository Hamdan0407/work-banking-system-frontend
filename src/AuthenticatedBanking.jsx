import React, { useEffect, useState } from 'react';
import './banking-demo.css';
import './authenticated.css';

const pages = ['Home', 'Accounts', 'Cards', 'Transactions & payments', 'Insights', 'Security & settings'];
const api = import.meta.env.VITE_API_URL || 'http://localhost:18081';

export default function AuthenticatedBanking({ user, onExit }) {
  const [page, setPage] = useState('Home');
  const [workspace, setWorkspace] = useState(null);
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [menu, setMenu] = useState(false);
  async function request(path, options = {}) {
    const response = await fetch(api + path, { ...options, headers: { Authorization: 'Bearer ' + user.access_token, 'Content-Type': 'application/json', ...options.headers } });
    if (response.status === 401) throw new Error('Your session has expired. Please sign in again.');
    if (!response.ok) throw new Error('We could not load your workspace. Please try again.');
    return response.json();
  }
  async function load() {
    setError('');
    try {
      const [w, p, prefs] = await Promise.all([request('/api/v1/workspace'), request('/api/v1/profile'), request('/api/v1/preferences')]);
      setWorkspace(w); setProfile(p); setName(p.displayName); setPreferences(prefs);
    } catch (cause) { setError(cause.message); }
  }
  useEffect(() => { load(); }, [user.access_token]);
  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setError('');
    try { const updated = await request('/api/v1/profile', { method: 'PATCH', body: JSON.stringify({ displayName: name }) }); setProfile(updated); }
    catch (cause) { setError(cause.message); } finally { setSaving(false); }
  }
  async function changeNotifications(event) {
    setSaving(true); setError('');
    try { setPreferences(await request('/api/v1/preferences', { method: 'PATCH', body: JSON.stringify({ emailNotifications: event.target.checked }) })); }
    catch (cause) { setError(cause.message); } finally { setSaving(false); }
  }
  return <div className="bd-shell"><aside className={'bd-sidebar' + (menu ? ' bd-open' : '')}><div className="bd-brand"><span className="bd-mark">A</span>AURUM <small>Bank</small></div><nav aria-label="Main navigation">{pages.map((entry, index) => <button key={entry} className={page === entry ? 'bd-active' : ''} onClick={() => { setPage(entry); setMenu(false); }}><span aria-hidden="true">{['⌂', '▤', '▣', '⇄', '▥', '⚿'][index]}</span>{entry}</button>)}</nav><div className="bd-sidebar-foot"><span>{workspace?.mode?.toUpperCase() || 'PERSONAL'} WORKSPACE</span><small>No accounts connected</small></div></aside>{menu && <button className="bd-mobile-scrim" aria-label="Close menu" onClick={() => setMenu(false)}/>}<div className="bd-main"><header className="bd-topbar"><button className="bd-menu-button" aria-label="Open menu" onClick={() => setMenu(true)}>☰</button><strong>AURUM Bank</strong><button className="bd-button bd-secondary" onClick={onExit}>Sign out</button></header><main className="bd-content">{error && <div role="alert" className="bd-error">{error} <button onClick={load}>Retry</button></div>}{!workspace && !error ? <div role="status" className="bd-panel">Preparing your workspace…</div> : workspace && <><div className="bd-page-header"><div><h1>{page === 'Home' ? `Welcome, ${profile?.displayName || 'customer'}` : page}</h1><p>Your private AURUM workspace</p></div></div>{page === 'Home' && <><section className="bd-panel"><h2>Get started</h2><p className="bd-muted">Your workspace is ready. Bank connections will become available in a later phase.</p><p className="bd-muted">No accounts, cards, balances, or transactions have been added.</p></section><section className="bd-panel"><h2>Your workspace</h2><p className="bd-muted">Created {new Date(workspace.createdAt).toLocaleDateString('en-IN')} · {workspace.mode} mode</p></section></>}{page === 'Accounts' && <section className="bd-panel"><h2>Connected accounts</h2><div className="bd-empty"><strong>No accounts connected</strong><p>Bank connection is not available yet. Your workspace contains no financial data.</p></div></section>}{page === 'Cards' && <section className="bd-panel"><h2>Your cards</h2><div className="bd-empty"><strong>No cards added</strong><p>Card enrollment and controls are not available yet.</p></div></section>}{page === 'Transactions & payments' && <section className="bd-panel"><h2>Activity</h2><div className="bd-empty"><strong>No transactions</strong><p>Payments and transfers are not available yet.</p></div></section>}{page === 'Insights' && <section className="bd-panel"><h2>Your insights</h2><div className="bd-empty"><strong>No insights yet</strong><p>Insights require connected financial data.</p></div></section>}{page === 'Security & settings' && <><section className="bd-panel"><h2>Profile</h2><form className="bd-form" onSubmit={saveProfile}><label>Display name<input value={name} onChange={event => setName(event.target.value)} maxLength={100} required/></label><p className="bd-muted">Your sign-in email and password are managed by the identity provider.</p><button className="bd-button" disabled={saving || !name.trim()}>Save profile</button></form></section><section className="bd-panel"><h2>Preferences</h2><label className="bd-preference"><input type="checkbox" checked={preferences?.emailNotifications ?? false} onChange={changeNotifications} disabled={saving}/> Email notifications</label></section><section className="bd-panel"><h2>Account security</h2><p className="bd-muted">Sign out to end this browser session. Password recovery and MFA are managed by Keycloak.</p></section></>}</>}<footer>AURUM Bank is a simulated banking project. No real financial services are provided.</footer></main></div></div>;
}
