import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { UserManager, WebStorageStateStore } from 'oidc-client-ts';
import { AccountBalanceOutlined, Add, ArrowBack, ArrowDownward, ArrowForward, ArrowOutward, BarChartOutlined, ChevronRight, Close, CreditCardOutlined, HelpOutlined as HelpOutline, HomeOutlined, LockOutlined, Logout, Menu, NotificationsNone, ReceiptLongOutlined, Search, SettingsOutlined, ShieldOutlined, Visibility, VisibilityOff, WalletOutlined } from '@mui/icons-material';
import './style.css';
import BankingDemo from './BankingDemo.jsx';
import AuthenticatedBanking from './AuthenticatedBanking.jsx';

const rupees = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
const transactions = [
  { name: 'Salary credited', detail: 'Today · 09:42 AM', kind: 'Income', amount: 85000, icon: ArrowDownward },
  { name: 'Green Basket', detail: 'Yesterday · 06:18 PM', kind: 'Shopping', amount: -2480, icon: CreditCardOutlined },
  { name: 'Electricity bill', detail: '25 Nov · 11:30 AM', kind: 'Bills', amount: -1840, icon: ReceiptLongOutlined },
  { name: 'Transfer to Priya', detail: '23 Nov · 02:14 PM', kind: 'Transfer', amount: -5000, icon: ArrowOutward },
  { name: 'Metro Coffee', detail: '21 Nov · 10:02 AM', kind: 'Food & drink', amount: -320, icon: CreditCardOutlined },
];
const accounts = [{ name: 'Everyday account', type: 'Savings account', last: '4829', balance: 128450.50 }, { name: 'Future fund', type: 'Savings account', last: '9012', balance: 76230 }];
const navigation = [
  { label: 'Home', icon: HomeOutlined },
  { label: 'Accounts', icon: AccountBalanceOutlined },
  { label: 'Transactions', icon: ReceiptLongOutlined },
  { label: 'Cards', icon: CreditCardOutlined },
  { label: 'Insights', icon: BarChartOutlined },
  { label: 'Settings', icon: SettingsOutlined },
];

function Logo({ light = false }) { return <div className="flex items-center gap-3"><div className={'flex h-9 w-9 items-center justify-center rounded-lg text-xl font-semibold ' + (light ? 'bg-white text-[#173d30]' : 'bg-[#173d30] text-white')} style={{fontFamily:'Georgia,serif'}}>A</div><div><strong className={'heading-font block text-[17px] tracking-[.12em] ' + (light ? 'text-white' : 'text-[#173d30]')}>AURUM</strong><span className={'block text-[9px] font-semibold tracking-[.18em] ' + (light ? 'text-[#bdd5c6]' : 'text-[#819488]')}>BANKING MADE CLEAR</span></div></div>; }
function Button({ children, onClick, variant = 'primary', className = '', type = 'button' }) { return <button type={type} onClick={onClick} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors ${variant === 'primary' ? 'bg-[#17603e] text-white hover:bg-[#104b31]' : 'border border-[#dce5dc] bg-white text-[#214335] hover:bg-[#f3f7f2]'} ${className}`}>{children}</button>; }

function SignIn({ onEnter }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  function submit(e) { e.preventDefault(); if (!email.includes('@') || !password) { setError('Enter an email address and password to continue.'); return; } setError('Secure sign-in is being connected. Choose “Explore demo” to see the banking experience.'); }
  return <div className="min-h-screen bg-[#f7f8f4] lg:grid lg:grid-cols-[1fr_1fr]">
    <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-20"><Logo /><div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-14"><div className="mb-7 inline-flex w-fit items-center gap-2 rounded-full bg-[#edf3eb] px-3 py-1.5 text-xs font-semibold text-[#356347]"><ShieldOutlined fontSize="small" /> Digital banking, made simple</div><h1 className="heading-font text-[36px] font-bold leading-[1.13] text-[#183d2e] sm:text-[43px]">Welcome back.</h1><p className="mt-3 text-[15px] leading-7 text-[#718077]">See your balance, follow your spending and manage your money in one clear place.</p><form className="mt-9" onSubmit={submit}><label className="mb-2 block text-sm font-semibold" htmlFor="email">Email address</label><input id="email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-lg border border-[#d9e2d9] bg-white px-4 text-sm outline-none" /><div className="mt-5 flex justify-between"><label className="text-sm font-semibold" htmlFor="password">Password</label><button type="button" onClick={()=>setError('Password reset will be available with secure sign-in.')} className="text-xs font-semibold text-[#17603e]">Forgot password?</button></div><div className="relative mt-2"><input id="password" type={show?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-lg border border-[#d9e2d9] bg-white px-4 pr-12 text-sm outline-none" /><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)} className="absolute right-3 top-3 text-[#789082]">{show?<VisibilityOff fontSize="small"/>:<Visibility fontSize="small"/>}</button></div>{error && <p role="alert" className="mt-3 text-sm text-[#9c4c36]">{error}</p>}<Button type="submit" className="mt-6 w-full">Sign in <ArrowForward fontSize="small"/></Button></form><div className="my-6 flex items-center gap-3 text-xs text-[#9aa79d]"><span className="h-px flex-1 bg-[#dfe6dc]"/><span>OR</span><span className="h-px flex-1 bg-[#dfe6dc]"/></div><Button variant="outline" onClick={onEnter} className="w-full">Explore demo account <ArrowForward fontSize="small"/></Button><p className="mt-4 text-center text-xs leading-5 text-[#7b8b80]">Demo uses sample data. No real money or account access.</p></div><div className="flex justify-between gap-4 text-xs text-[#98a59a]"><span>© 2026 AURUM Bank · Portfolio prototype</span><span>Privacy · Help</span></div></div>
    <div className="hero-pattern relative hidden overflow-hidden p-14 text-white lg:flex lg:flex-col lg:justify-between"><div className="hero-line -right-36 top-14 h-[600px] w-[600px]"/><div className="hero-line -right-14 top-32 h-[420px] w-[420px]"/><div className="relative z-10 flex items-center gap-2 text-xs text-[#c6dccb]"><LockOutlined fontSize="small"/> A thoughtful way to bank</div><div className="relative z-10 max-w-[540px]"><p className="mb-5 text-xs font-bold tracking-[.2em] text-[#b9d5c2]">MORE CLARITY. MORE CONTROL.</p><h2 className="heading-font text-[46px] font-semibold leading-[1.16]">Your money deserves a clearer picture.</h2><p className="mt-5 max-w-[430px] text-[16px] leading-7 text-[#c6d9cb]">Every balance, payment and account in one calm, easy-to-understand experience.</p><div className="mt-10 rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm"><div className="flex items-center justify-between text-sm text-[#d5e4d9]"><span>Total balance</span><AccountBalanceOutlined/></div><strong className="heading-font mt-5 block text-4xl money">₹2,04,680.50</strong><div className="mt-5 border-t border-white/20 pt-4 text-xs text-[#d1e1d4]">Two accounts · One clear view</div></div></div><div className="relative z-10 text-xs text-[#b1cdbc]">Designed for everyday confidence.</div></div>
  </div>;
}

function App() {
  const [signedIn, setSignedIn] = useState(true);
  const [page, setPage] = useState('Home');
  const [menu, setMenu] = useState(false);
  const [showMoney, setShowMoney] = useState(true);
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState('');
  if (!signedIn) return <div className="min-h-screen bg-[#f6f7f3] p-8"><Logo/><div className="mx-auto mt-24 max-w-md text-center"><h1 className="heading-font text-2xl font-bold">You left the demo</h1><p className="muted mt-3 text-sm">Your sample session has ended.</p><Button onClick={() => window.location.reload()} className="mt-6">Return to sign in</Button></div></div>;
  const balance = accounts.reduce((sum,a)=>sum+a.balance,0);
  const filtered = transactions.filter(t=>(t.name+' '+t.kind).toLowerCase().includes(query.toLowerCase()));
  const changePage = p => { setPage(p); setMenu(false); setQuery(''); };
  const menuItems = <><div className="mb-9 px-4"><Logo /></div><div className="mb-3 px-4 table-label">Your banking</div><nav aria-label="Main navigation" className="space-y-1">{navigation.map(({label,icon:Icon})=><button key={label} onClick={()=>changePage(label)} className={`sidebar-link flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-semibold ${page===label?'nav-selected':'text-[#667b6e]'}`}><Icon fontSize="small"/>{label}</button>)}</nav><div className="mt-auto border-t border-[#e8eee5] pt-5"><button onClick={()=>setDialog('help')} className="flex w-full items-center gap-3 px-4 py-2 text-sm font-medium text-[#65796c]"><HelpOutline fontSize="small"/> Help & support</button><button onClick={()=>{setSignedIn(false);setPage('Home');setMenu(false)}} className="flex w-full items-center gap-3 px-4 py-2 text-sm font-medium text-[#65796c]"><Logout fontSize="small"/> Leave demo</button></div></>;
  return <div className="app-shell bg-[#f6f7f3] text-[#19352c]"><aside className="desktop-sidebar fixed inset-y-0 left-0 z-20 flex w-[248px] flex-col border-r border-[#e6ece4] bg-white px-4 py-7">{menuItems}</aside>{menu&&<div className="fixed inset-0 z-40 lg:hidden"><button className="overlay absolute inset-0 w-full" aria-label="Close menu" onClick={()=>setMenu(false)}/><aside className="absolute inset-y-0 left-0 flex w-[270px] flex-col bg-white px-4 py-7 shadow-xl">{menuItems}</aside></div>}<div className="lg:ml-[248px]"><header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-[#e7ede6] bg-white px-5 sm:px-8 lg:px-10"><div className="flex items-center gap-3"><button onClick={()=>setMenu(true)} aria-label="Open menu" className="mobile-top mr-1 text-[#31523f]"><Menu/></button><span className="hidden text-sm text-[#829184] sm:inline">Personal banking</span><ChevronRight className="hidden text-[#bec8bf] sm:inline" fontSize="small"/><strong className="text-sm">{page}</strong></div><div className="flex items-center gap-3 sm:gap-5"><span className="demo-tag hide-mobile rounded-full px-3 py-1.5 text-[11px] font-bold">DEMO ACCOUNT</span><button aria-label="Notifications" onClick={()=>setDialog('notifications')} className="text-[#54725f]"><NotificationsNone/></button><button onClick={()=>changePage('Settings')} aria-label="Open settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6ede5] text-xs font-bold text-[#31543b]">JD</button></div></header>
    <main className="mx-auto max-w-[1350px] px-5 pb-16 pt-8 sm:px-8 lg:px-10"><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="table-label mb-2">YOUR BANKING SPACE</p><h1 className="heading-font text-[30px] font-bold sm:text-[34px]">{page==='Home'?'Good morning, Jordan':page}</h1><p className="muted mt-2 text-sm">{page==='Home'?'Here is where your money stands today.':page==='Transactions'?'A record of your recent money movements.':page==='Accounts'?'See the money in each account.':page==='Settings'?'Your preferences and demo account information.':'This area is being built for your banking experience.'}</p></div><span className="rounded-md border border-[#dde8dc] bg-white px-3 py-2 text-xs text-[#5a765e]">Sample data · INR</span></div>
    {page==='Home' ? <><div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]"><section className="hero-pattern relative overflow-hidden rounded-2xl p-6 text-white shadow-soft sm:p-8"><div className="hero-line -right-20 -bottom-52 h-[430px] w-[430px]"/><div className="relative z-[1] flex items-center justify-between text-sm text-[#c5d9c8]"><span>Total money across your accounts</span><button aria-label={showMoney?'Hide balance':'Show balance'} onClick={()=>setShowMoney(!showMoney)}>{showMoney?<VisibilityOff fontSize="small"/>:<Visibility fontSize="small"/>}</button></div><strong className="heading-font relative z-[1] my-5 block text-[34px] font-semibold money sm:text-[43px]">{showMoney?rupees(balance):'₹ ••••••'}</strong><div className="relative z-[1] flex items-center gap-2 border-t border-white/20 pt-5 text-xs text-[#c8ddcb]"><AccountBalanceOutlined fontSize="small"/> Across 2 accounts</div></section><section className="surface flex flex-col justify-between p-6 sm:p-8"><div><p className="table-label">Quick actions</p><h2 className="heading-font mt-3 text-xl font-bold">What would you like to do?</h2></div><div className="mt-6 grid grid-cols-2 gap-3"><button onClick={()=>setDialog('transfer')} className="flex items-center gap-3 rounded-xl border border-[#e2eae0] p-4 text-left text-sm font-semibold hover:bg-[#f4f8f2]"><span className="rounded-lg bg-[#eaf4ec] p-2 text-[#22754b]"><ArrowOutward/></span> Send money</button><button onClick={()=>setDialog('add')} className="flex items-center gap-3 rounded-xl border border-[#e2eae0] p-4 text-left text-sm font-semibold hover:bg-[#f4f8f2]"><span className="rounded-lg bg-[#eaf4ec] p-2 text-[#22754b]"><Add/></span> Add money</button></div><p className="muted mt-4 text-xs">Money actions are disabled in this demo.</p></section></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]"><section className="surface p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><h2 className="heading-font text-lg font-bold">Recent transactions</h2><p className="muted mt-1 text-xs">Your latest activity</p></div><button onClick={()=>changePage('Transactions')} className="flex items-center gap-1 text-xs font-bold text-[#17603e]">View all <ArrowForward fontSize="small"/></button></div><TransactionList items={transactions.slice(0,4)} /></section><section className="surface p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><h2 className="heading-font text-lg font-bold">Your accounts</h2><p className="muted mt-1 text-xs">Where your money is kept</p></div><button onClick={()=>changePage('Accounts')} className="text-xs font-bold text-[#17603e]">See accounts</button></div><AccountList showMoney={showMoney}/><div className="mt-6 rounded-xl bg-[#f0f5ee] p-4"><p className="text-xs font-bold text-[#315f41]">A clearer view of your money</p><p className="muted mt-1 text-xs leading-5">Review account balances and transactions in one place.</p></div></section></div>
    <section className="surface mt-5 p-5 sm:p-7"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="heading-font text-lg font-bold">Your spending this month</h2><p className="muted mt-1 text-xs">A simple look at where money went</p></div><strong className="heading-font text-xl money">{rupees(15840)}</strong></div><div className="mt-7 flex h-32 items-end gap-2" aria-label="Sample weekly spending chart">{[45,62,51,83,38,72,56,94,64,78,59,70].map((h,i)=><div key={i} className={'chart-bar '+(i===7?'active':'')} style={{height:h+'%'}}/>)}</div><div className="muted mt-2 flex justify-between text-[10px]"><span>START OF MONTH</span><span>TODAY</span></div></section></> :
    page==='Accounts' ? <section className="surface max-w-4xl p-5 sm:p-7"><div className="mb-6"><h2 className="heading-font text-lg font-bold">Your accounts</h2><p className="muted mt-1 text-xs">Account balances shown in Indian rupees</p></div><AccountList showMoney={showMoney}/></section> :
    page==='Transactions' ? <section className="surface max-w-5xl p-5 sm:p-7"><div className="mb-6 flex flex-wrap justify-between gap-4"><div><h2 className="heading-font text-lg font-bold">All transactions</h2><p className="muted mt-1 text-xs">Search payments, transfers and income</p></div><div className="flex items-center gap-2 rounded-lg border border-[#dae4d9] px-3"><Search className="text-[#799082]" fontSize="small"/><input aria-label="Search transactions" placeholder="Search transactions" value={query} onChange={e=>setQuery(e.target.value)} className="h-10 w-52 border-0 bg-transparent text-sm outline-none"/></div></div><TransactionList items={filtered}/></section> :
    page==='Settings' ? <section className="surface max-w-3xl p-6 sm:p-8"><h2 className="heading-font text-lg font-bold">Demo account</h2><p className="muted mt-2 text-sm">You are exploring AURUM as Jordan Davis. This session uses sample information and does not create a real account.</p><Button variant="outline" onClick={()=>{setSignedIn(false);setPage('Home')}} className="mt-6"><Logout fontSize="small"/> Leave demo</Button></section> :
    <section className="surface max-w-3xl p-8 sm:p-12"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf4eb] text-[#20714a]">{page==='Cards'?<CreditCardOutlined/>:<BarChartOutlined/>}</div><h2 className="heading-font text-xl font-bold">{page} is being built</h2><p className="muted mt-3 max-w-lg text-sm leading-6">This part of your banking experience will be available when the connected services are ready. Your account overview and transactions are available to explore now.</p><Button variant="outline" onClick={()=>changePage('Home')} className="mt-6"><ArrowBack fontSize="small"/> Back to home</Button></section>}
    <footer className="muted mt-10 border-t border-[#e3e9e1] pt-5 text-xs">AURUM Bank is a simulated banking project. No real financial services are provided.</footer></main></div>
    {dialog && <div className="overlay fixed inset-0 z-50 flex items-center justify-center p-4" onClick={()=>setDialog('')}><div role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl" onClick={e=>e.stopPropagation()}><div className="flex justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf5ee] text-[#277b4e]">{dialog==='notifications'?<NotificationsNone/>:dialog==='help'?<HelpOutline/>:<LockOutlined/>}</span><button aria-label="Close dialog" onClick={()=>setDialog('')}><Close/></button></div><h2 id="dialog-title" className="heading-font mt-5 text-xl font-bold">{dialog==='transfer'?'Send money':dialog==='add'?'Add money':dialog==='help'?'Help & support':'Notifications'}</h2><p className="muted mt-3 text-sm leading-6">{dialog==='notifications'?'There are no new notifications.':dialog==='help'?'Support will be available when this project connects to its services.': 'This action will be available after secure banking services are connected. The demo cannot move real or simulated funds.'}</p><Button onClick={()=>setDialog('')} className="mt-7 w-full">Got it</Button></div></div>}
  </div>;
}
function AccountList({showMoney}) { return <div className="space-y-3">{accounts.map((a,i)=><div key={a.last} className="flex items-center gap-4 rounded-xl border border-[#e7ece5] p-4"><span className={'flex h-11 w-11 items-center justify-center rounded-lg '+(i?'bg-[#edf2e8] text-[#4e7756]':'bg-[#e6f1e9] text-[#1f6b43]')}><WalletOutlined fontSize="small"/></span><div className="min-w-0 flex-1"><strong className="block text-sm">{a.name}</strong><span className="muted text-xs">{a.type} · Ends in {a.last}</span></div><strong className="money text-right text-sm sm:text-base">{showMoney?rupees(a.balance):'••••••'}</strong></div>)}</div>; }
function TransactionList({items}) { return <div>{items.length?items.map(t=>{const Icon=t.icon;return <div className="transaction-row flex items-center gap-3 py-4" key={t.name}><span className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg '+(t.amount>0?'bg-[#e6f2e8] text-[#28774b]':'bg-[#f0f1eb] text-[#5c7061]')}><Icon fontSize="small"/></span><div className="min-w-0 flex-1"><strong className="block truncate text-sm">{t.name}</strong><span className="muted text-xs">{t.detail}</span></div><span className="muted hide-mobile text-xs">{t.kind}</span><strong className={'money min-w-[105px] text-right text-sm '+(t.amount>0?'text-[#26774a]':'')}>{t.amount>0?'+':'−'}{rupees(Math.abs(t.amount))}</strong></div>}) : <p className="muted py-8 text-center text-sm">No transactions match your search.</p>}</div>; }
const manager = new UserManager({
  authority: import.meta.env.VITE_OIDC_ISSUER || 'http://localhost:18080/realms/aurum',
  client_id: 'aurum-web',
  redirect_uri: window.location.origin + '/',
  post_logout_redirect_uri: window.location.origin + '/',
  response_type: 'code',
  scope: 'openid profile email',
  automaticSilentRenew: true,
  accessTokenExpiringNotificationTimeInSeconds: 60,
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
});

function AuthenticatedWorkspace({ user, onExit }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const api = import.meta.env.VITE_API_URL || 'http://localhost:18081';
        const statusResponse = await fetch(api + '/api/v1/system');
        if (!statusResponse.ok) throw new Error('The API is unavailable.');
        const status = await statusResponse.json();
        const response = await fetch(api + '/api/v1/me', { headers: { Authorization: 'Bearer ' + user.access_token } });
        if (response.status === 404) { if (active) setMode(status.mode); return; }
        if (!response.ok) throw new Error('Your session could not be verified.');
        if (active) { setMode(status.mode); setProfile(await response.json()); }
      } catch (e) { if (active) setError(e.message); }
    }
    load();
    return () => { active = false; };
  }, [user]);
  async function create() {
    try {
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:18081') + '/api/v1/me', { method: 'POST', headers: { Authorization: 'Bearer ' + user.access_token } });
      if (!response.ok) throw new Error('Could not create your workspace.');
      setProfile(await response.json());
    } catch (e) { setError(e.message); }
  }
  return <div className="min-h-screen bg-[#f6f7f3]"><header className="flex items-center justify-between border-b bg-white px-6 py-5"><Logo/><button onClick={onExit} className="text-sm font-semibold text-[#17603e]">Sign out</button></header><main className="mx-auto max-w-3xl px-6 py-16"><span className="demo-tag rounded-full px-3 py-2 text-xs font-bold">{mode ? mode.toUpperCase() : 'CONNECTING'} MODE</span><h1 className="heading-font mt-8 text-3xl font-bold">Welcome, {profile?.displayName || user.profile.name || 'customer'}.</h1><p className="muted mt-3 text-sm">Your secure workspace is ready for the next phase of AURUM.</p>{error && <p role="alert" className="mt-6 rounded-lg bg-[#fff1eb] p-4 text-sm text-[#994a32]">{error}</p>}{!profile && !error && mode && <section className="surface mt-8 p-7"><h2 className="heading-font text-lg font-bold">Create your workspace</h2><p className="muted mt-2 text-sm">This creates an empty workspace for your account in {mode} mode. No bank data is connected.</p><Button onClick={create} className="mt-5">Create workspace</Button></section>}{profile && <section className="surface mt-8 p-7"><h2 className="heading-font text-lg font-bold">Your workspace</h2><p className="muted mt-2 text-sm">No financial accounts or transactions have been added yet.</p><p className="muted mt-5 text-xs">Workspace ID: {profile.workspaceId}</p></section>}</main></div>;
}

function AuthGate() {
  const [state, setState] = useState({ loading: true, user: null, demo: false, error: '' });
  useEffect(() => {
    const channel = new BroadcastChannel('aurum-auth');
    const onLoaded = user => setState(previous => ({ ...previous, loading: false, user, demo: false, error: '' }));
    const onExpired = () => setState(previous => ({ ...previous, user: null, demo: false, error: 'Your session has expired. Please sign in again.' }));
    const onRemoteLogout = event => { if (event.data === 'logout') { manager.removeUser(); setState(previous => ({ ...previous, user: null, demo: false, error: '' })); } };
    channel.addEventListener('message', onRemoteLogout);
    manager.events.addUserLoaded(onLoaded);
    manager.events.addAccessTokenExpired(onExpired);
    return () => { channel.close(); manager.events.removeUserLoaded(onLoaded); manager.events.removeAccessTokenExpired(onExpired); };
  }, []);
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const user = window.location.search.includes('code=') && window.location.search.includes('state=')
          ? await manager.signinRedirectCallback()
          : await manager.getUser();
        if (window.location.search) window.history.replaceState({}, '', '/');
        if (active) setState({ loading: false, user: user?.expired ? null : user, demo: false, error: '' });
      } catch (e) { if (active) setState({ loading: false, user: null, demo: false, error: e.message }); }
    }
    restore();
    return () => { active = false; };
  }, []);
  if (state.loading) return <div className="p-10 text-sm">Checking session…</div>;
  if (state.demo) return <BankingDemo />;
  if (state.user) return <AuthenticatedBanking user={state.user} onExit={() => { const channel = new BroadcastChannel('aurum-auth'); channel.postMessage('logout'); channel.close(); manager.signoutRedirect(); }} />;
  return <div className="min-h-screen bg-[#f6f7f3]"><header className="border-b bg-white px-6 py-5"><Logo/></header><main className="mx-auto max-w-lg px-6 py-20"><p className="table-label">AURUM BANK</p><h1 className="heading-font mt-4 text-4xl font-bold">Banking starts with clarity.</h1><p className="muted mt-4 text-sm leading-7">Sign in to your empty, private workspace or explore a sample banking experience.</p>{state.error && <p role="alert" className="mt-5 text-sm text-[#994a32]">{state.error}</p>}<div className="mt-8 flex flex-wrap gap-3"><Button onClick={() => manager.signinRedirect()}>Sign in or create account <ArrowForward fontSize="small"/></Button><Button variant="outline" onClick={() => setState({ ...state, demo: true })}>Explore demo</Button></div><p className="muted mt-5 text-xs">Local sign-in uses Keycloak. The demo has sample INR data and no account access.</p></main></div>;
}

createRoot(document.getElementById('root')).render(<AuthGate />);
