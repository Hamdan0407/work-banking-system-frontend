import React, { useCallback, useEffect, useState } from 'react';
import { auth } from './firebase';

const base = import.meta.env.VITE_API_URL || 'http://localhost:18081';
const money = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

export default function BankConnections({ view }) {
  const [institutions, setInstitutions] = useState([]);
  const [connections, setConnections] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selected, setSelected] = useState('');
  const [step, setStep] = useState('list');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const call = useCallback(async (path, options = {}) => {
    const current = auth.currentUser;
    if (!current) throw new Error('Sign in again to continue.');
    const token = await current.getIdToken();
    if (auth.currentUser?.uid !== current.uid) throw new Error('Session ended.');
    const response = await fetch(base + '/api/v1/bank' + path, {
      ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(response.status === 409 ? 'Connection expired. Reconnect to continue.' : 'Bank request failed. Please retry.');
    return response.status === 204 ? null : response.json();
  }, []);
  const load = useCallback(async () => {
    setError(''); setBusy(true);
    try {
      const [i, c, a, t] = await Promise.all([call('/institutions'), call('/connections'), call('/accounts'), call('/transactions')]);
      if (!auth.currentUser) return;
      setInstitutions(i); setConnections(c); setAccounts(a); setTransactions(t);
    } catch (failure) { if (auth.currentUser) setError(failure.message); }
    finally { setBusy(false); }
  }, [call]);
  useEffect(() => { load(); }, [load]);
  async function act(action) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); await load(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  function connect() {
    act(async () => {
      const session = await call('/sessions', { method: 'POST', body: JSON.stringify({ institutionId: selected }) });
      await call(`/sessions/${session.sessionId}/complete`, { method: 'POST' });
      setStep('list'); setNotice('Sample account connected. No real bank was contacted.');
    });
  }
  return <section className="bd-panel" aria-label="Bank connections">
    <div className="bc-heading"><div><h2>{view === 'transactions' ? 'Transactions' : 'Connected accounts'}</h2><p className="bd-muted">Local sample bank data · INR · no real account access</p></div>{view !== 'transactions' && <button className="bd-button" onClick={() => setStep('select')}>Connect account</button>}</div>
    {busy && <p role="status">Loading bank data…</p>}
    {error && <p role="alert" className="bd-error">{error} <button onClick={load}>Retry</button></p>}
    {notice && <p role="status" className="bd-success">{notice}</p>}
    {step === 'select' && <div className="bc-flow"><h3>Choose a sample institution</h3><label>Institution <select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choose one</option>{institutions.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label><p>By continuing, you consent to AURUM displaying simulated balances and transactions for this institution. This local mock does not access a bank. Consent expires after 30 days in the sample flow.</p><button className="bd-button" disabled={!selected || busy} onClick={connect}>Consent and connect</button><button className="bd-button bd-secondary" onClick={() => setStep('list')}>Cancel</button></div>}
    {step === 'list' && view !== 'transactions' && <>
      {!connections.length && !busy && <p className="bd-muted">No sample accounts connected yet.</p>}
      {connections.map(connection => <div className="bc-connection" key={connection.id}><div><strong>{connection.institutionName}</strong><p>{connection.status} · Sync: {connection.syncStatus}</p></div><div className="bc-actions">{connection.status === 'ACTIVE' && <button className="bd-button bd-secondary" disabled={busy} onClick={() => act(async () => { await call(`/connections/${connection.id}/sync`, { method: 'POST' }); setNotice('Sync finished.'); })}>Sync</button>}{connection.status !== 'ACTIVE' && <button className="bd-button bd-secondary" onClick={() => { setSelected(connection.institutionId); setStep('select'); }}>Reconnect</button>}<button className="bd-button bd-secondary" disabled={busy || connection.status === 'DISCONNECTED'} onClick={() => act(async () => { await call(`/connections/${connection.id}`, { method: 'DELETE' }); setNotice('Disconnected.'); })}>Disconnect</button></div></div>)}
      {accounts.map(account => <div className="bc-account" key={account.id}><span><strong>{account.name}</strong><small>{account.type} · •••• {account.mask}</small></span><strong>{money(account.balance)}</strong></div>)}
    </>}
    {view === 'transactions' && <>{!transactions.length && !busy && <p className="bd-muted">No transactions yet. Connect a sample account to see activity.</p>}{transactions.map(tx => <div className="bc-account" key={tx.id}><span><strong>{tx.merchant}</strong><small>{tx.description} · {tx.date} · {tx.pending ? 'Pending' : tx.category}</small></span><strong>{tx.direction === 'DEBIT' ? '−' : '+'}{money(tx.amount)}</strong></div>)}</>}
  </section>;
}
