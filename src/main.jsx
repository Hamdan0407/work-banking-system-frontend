import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const nav = [
  ['Overview', '◫'], ['Accounts', '▣'], ['Transactions', '⇄'],
  ['Cards', '▤'], ['Insights', '▥'], ['Settings', '⚙'],
];
const transactions = [
  { name: 'Northline Studio', type: 'Card payment', date: 'Today, 10:42 AM', category: 'Shopping', amount: -148, icon: 'N', color: 'lavender' },
  { name: 'Monthly salary', type: 'Bank transfer', date: 'Yesterday', category: 'Income', amount: 4820, icon: '↙', color: 'mint' },
  { name: 'Morrow Coffee', type: 'Card payment', date: 'Nov 25', category: 'Food & drink', amount: -18.50, icon: 'M', color: 'peach' },
  { name: 'Rent payment', type: 'Bank transfer', date: 'Nov 23', category: 'Housing', amount: -1250, icon: '⌂', color: 'blue' },
  { name: 'Grocery Market', type: 'Card payment', date: 'Nov 21', category: 'Groceries', amount: -76.24, icon: 'G', color: 'mint' },
];
const money = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

function Transactions({ entries }) {
  return <div className="transactions">{entries.length ? entries.map((entry) => <div className="transaction" key={entry.name}>
    <span className={'merchant ' + entry.color}>{entry.icon}</span>
    <div className="transaction-name"><strong>{entry.name}</strong><span>{entry.type} · {entry.date}</span></div>
    <span className="category">{entry.category}</span>
    <strong className={'amount ' + (entry.amount > 0 ? 'positive' : '')}>{entry.amount > 0 ? '+' : '−'}{money(Math.abs(entry.amount))}</strong>
  </div>) : <div className="empty-result">No transactions found.</div>}</div>;
}

function App() {
  const [page, setPage] = useState('Overview');
  const [menu, setMenu] = useState(false);
  const [visible, setVisible] = useState(true);
  const [modal, setModal] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [dark, setDark] = useState(false);
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 4200); };
  const accounts = <div className="accounts-list">
    <div className="account-row"><span className="account-icon">A</span><div><strong>Everyday Account</strong><small>Checking · •••• 4829</small></div><strong>$18,450.50</strong></div>
    <div className="account-row"><span className="account-icon secondary">◈</span><div><strong>Future Savings</strong><small>Savings · •••• 9012</small></div><strong>$6,230.00</strong></div>
  </div>;
  return <div className={'app ' + (dark ? 'dark' : '')}>
    <aside className={'sidebar ' + (menu ? 'open' : '')}>
      <div className="brand"><span className="brand-symbol">A</span><span className="brand-name">AURUM<small>PRIVATE BANKING</small></span></div>
      <span className="nav-caption">WORKSPACE</span>
      <nav aria-label="Main navigation">{nav.map(([name, icon]) => <button key={name} className={'nav-link ' + (page === name ? 'selected' : '')} onClick={() => { setPage(name); setMenu(false); }}><span>{icon}</span>{name}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-box"><span className="sparkle">✧</span><strong>Here to help, always.</strong><p>Questions about your account? Our team is one message away.</p><button onClick={() => notify('Support will be available when the service is connected.')}>Contact support ↗</button></div><small>AURUM Bank · Simulated banking demo</small></div>
    </aside>
    {menu && <button className="menu-scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Open menu">☰</button><span>Personal banking</span><span className="slash">/</span><strong>{page}</strong></div><div className="header-right"><span className="secure"><i /> Secure session</span><button className="bell" aria-label="Notifications" onClick={() => notify('You’re all caught up.')}>♧</button><button className="avatar" aria-label="Open settings" onClick={() => setPage('Settings')}>JD</button></div></header>
      <main><div className="heading"><div><span className="eyebrow">SATURDAY, 28 NOVEMBER 2026</span><h1>{page === 'Overview' ? 'Good morning, Jordan.' : page}</h1><p>{page === 'Overview' ? 'Here’s a clear view of your money today.' : page === 'Transactions' ? 'Every money movement, in one place.' : page === 'Settings' ? 'Make this space yours.' : 'A clear view of what matters.'}</p></div><button className="button outline statement" onClick={() => notify('Statements will be available when the banking API is connected.')}>↓ <span>Download statement</span></button></div>
      {page === 'Overview' ? <>
        <div className="summary"><section className="balance-card"><div className="balance-top"><span>YOUR TOTAL BALANCE</span><button onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide balance' : 'Show balance'}>{visible ? '◉' : '◎'}</button></div><strong>{visible ? '$24,680' : '••••••'}<span>{visible ? '.50' : ''}</span></strong><div className="balance-foot"><span className="growth">↗ 8.2%</span> vs. last month</div><span className="watermark">A</span></section><section className="stat-card"><span className="stat-icon income">↙</span><span>Income this month</span><strong>$6,420.00</strong><small><b>↗ 12.5%</b> from last month</small></section><section className="stat-card"><span className="stat-icon spent">↗</span><span>Spent this month</span><strong>$2,845.20</strong><small><b className="down">↗ 4.1%</b> from last month</small></section></div>
        <div className="quick-actions"><button className="button primary" onClick={() => setModal('Send money')}>↗ <span>Send money</span></button><button className="button outline" onClick={() => setModal('Add money')}>＋ <span>Add money</span></button><button className="button outline" onClick={() => setPage('Accounts')}>▣ <span>View accounts</span></button></div>
        <div className="content-grid"><section className="panel activity"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest money movements</p></div><button className="text-link" onClick={() => setPage('Transactions')}>View all →</button></div><Transactions entries={transactions.slice(0, 4)} /></section><section className="panel spending"><div className="panel-heading"><div><h2>Spending overview</h2><p>How your money moves</p></div><span className="period">This year ⌄</span></div><div className="chart-number">$2,845<span>.20</span></div><span className="chart-label">Total spent this month</span><div className="chart" aria-label="Monthly spending visualization">{[34, 49, 41, 67, 50, 81, 61, 73, 48, 89, 56, 70].map((height, index) => <span key={index} className={index === 9 ? 'current' : ''} style={{height: height + '%'}} />)}</div><div className="axis"><span>JAN</span><span>MAR</span><span>MAY</span><span>JUL</span><span>SEP</span><span>NOV</span></div></section></div>
        <div className="lower-grid"><section className="panel"><div className="panel-heading"><div><h2>Your accounts</h2><p>Everything in one place</p></div><button className="text-link" onClick={() => setPage('Accounts')}>Manage →</button></div>{accounts}</section><section className="insight"><span>✦</span><div><small>SMART INSIGHT</small><h2>A little more room to grow.</h2><p>You saved 18% more this month than last. Keep up the momentum.</p><button onClick={() => setPage('Insights')}>Explore insights →</button></div></section></div>
      </> : page === 'Transactions' ? <section className="panel wide"><div className="panel-heading"><div><h2>All transactions</h2><p>Search your recent activity</p></div><input placeholder="Search transactions" aria-label="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} /></div><Transactions entries={transactions.filter((entry) => (entry.name + entry.category).toLowerCase().includes(search.toLowerCase()))} /></section> : page === 'Accounts' ? <section className="panel wide"><div className="panel-heading"><div><h2>Your accounts</h2><p>Balances across your accounts</p></div></div>{accounts}</section> : page === 'Settings' ? <section className="panel wide settings"><h2>Appearance</h2><p>Choose how AURUM looks on this device.</p><button className="button outline" onClick={() => setDark(!dark)}>Switch to {dark ? 'light' : 'dark'} mode</button><p className="disclaimer">This is a simulated banking interface. No real accounts or money are connected.</p></section> : <section className="panel wide coming"><span>✧</span><h2>{page} is coming into focus.</h2><p>This area will connect to the AURUM banking services as they are built. No live financial actions are available in this demo.</p><button className="button outline" onClick={() => setPage('Overview')}>Return to overview</button></section>}
      </main>
    </div>
    {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}
    {modal && <div className="modal-backdrop" onClick={() => setModal('')}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(event) => event.stopPropagation()}><button className="close" aria-label="Close" onClick={() => setModal('')}>×</button><span className="modal-icon">↗</span><h2 id="modal-title">{modal}</h2><p>Secure transfers and deposits will be available after the banking API is connected. This demo does not move real money.</p><button className="button primary" onClick={() => setModal('')}>Got it</button></div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);

