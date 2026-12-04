import React,{useState,useEffect} from 'react';

export default function SimulationDesk({request,cardsOnly=false}){
 const [rows,setRows]=useState([]),[accounts,setAccounts]=useState([]),[people,setPeople]=useState([]),[kind,setKind]=useState('PAYMENT'),[op,setOp]=useState(null),[page,setPage]=useState(0),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[activity,setActivity]=useState([]);
 const api=(path,body)=>request('/api/v1/demo/'+path,body===undefined?{}:{method:'POST',body:JSON.stringify(body)});
 async function load(){
  if(cardsOnly){setRows(await api('cards'));return;}
  const [a,p,h]=await Promise.all([api('methods'),api('recipients'),api('operations?kind='+kind+'&page='+page)]);
  setAccounts(a);setPeople(p);setRows(h);
 }
 async function run(fn){setBusy(true);setMessage('');try{await fn();await load();}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 useEffect(()=>{setOp(null);run(async()=>{});},[kind,page,cardsOnly]);
 const form=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget));};
 function control(c,action,body={}){if(window.confirm('Confirm '+action+' on demo card ending '+c.last_four+'?'))run(async()=>{await api('cards/'+c.id,{action,confirmed:true,...body});setMessage('Card updated.');});}
 return <section className="bd-panel fm-workspace"><h2>{cardsOnly?'Demo cards':'Simulated payments and transfers'}</h2><p>Simulation · No real money moves.</p>
 {message&&<p role="status">{message} <button onClick={()=>run(async()=>{})}>Refresh</button></p>}
 <fieldset disabled={busy} style={{border:0,padding:0}}>{busy&&<p role="status">Loading…</p>}
 {cardsOnly?<>{rows.map(c=><article key={c.id}><h3>{c.brand} {c.kind} •••• {c.last_four}</h3><p>{c.status} · Expires {c.expiry.slice(0,7)} · Spending ₹{c.spending} · Limit ₹{c.spending_limit}</p>
 {(c.status==='ACTIVE'?['FREEZE','LOST','STOLEN']:c.status==='FROZEN'?['UNFREEZE','LOST','STOLEN']:['REPLACE']).map(a=><button key={a} onClick={()=>control(c,a)}>{a}</button>)}
 {['ACTIVE','FROZEN'].includes(c.status)&&<form className="fm-filters" onSubmit={e=>{const f=form(e);control(c,'CONTROLS',{limit:f.limit,online:!!f.online,international:!!f.international,contactless:!!f.contactless});}}><label>Limit ₹<input name="limit" type="number" min=".01" step=".01" defaultValue={c.spending_limit} required/></label>{['online','international','contactless'].map(k=><label key={k}><input name={k} type="checkbox" defaultChecked={c[k]}/>{k}</label>)}<button>Save controls</button></form>}
 <button onClick={()=>run(async()=>setActivity(await api('cards/'+c.id+'/activity')))}>View activity</button></article>)}{activity.map(e=><p key={e.occurred_at}>{e.action} · {e.occurred_at}</p>)}</>:<>
 <label>Operation <select value={kind} onChange={e=>{setKind(e.target.value);setPage(0);}}><option>PAYMENT</option><option>TRANSFER</option></select></label>
 {!accounts.length?<p>Connect a demo account to begin.</p>:<>
 <form className="fm-filters" onSubmit={e=>{const f=form(e);run(async()=>{await api('recipients',{label:f.label,destination:f.destination||null,receiveCode:f.code||null});setMessage('Recipient saved.');});}}>
 <label>Recipient name<input name="label" maxLength="80" required/></label>
 {kind==='TRANSFER'&&<><label>Receiving account<select name="destination"><option value="">Use a receive code</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.name}</option>)}</select></label><label>Receive code<input name="code"/></label></>}<button>Add recipient</button></form>
 {kind==='TRANSFER'&&accounts.map(a=><button key={a.id} onClick={()=>run(async()=>setMessage((await api('methods/'+a.id+'/receive-code',{})).code))}>Receive into {a.name}</button>)}
 <form className="fm-filters" onSubmit={e=>{const f=form(e);run(async()=>{const o=await api('operations',{...f,kind,currency:'INR',requestKey:crypto.randomUUID()});setOp(await api('operations/'+o.id));});}}>
 <label>Source account<select name="source">{accounts.map(a=><option value={a.id} key={a.id}>{a.name} · ₹{a.amount}</option>)}</select></label>
 <label>Pay to<select name="recipient" required>{people.filter(r=>r.transfer===(kind==='TRANSFER')).map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label>
 <label>Amount ₹<input required type="number" name="amount" min=".01" step=".01"/></label><label>Description<input name="note" maxLength="160"/></label><label>Demo outcome<select name="scenario">{['SUCCESS','PENDING','FAILURE','TIMEOUT','INVALID_RECIPIENT'].map(s=><option key={s}>{s}</option>)}</select></label><button>Review</button></form></>}
 {op&&<article><h3>{op.kind} · ₹{op.amount}</h3><p>{accounts.find(a=>a.id===op.source)?.name} → {people.find(r=>r.id===op.recipient)?.label} · {op.note} · {op.status}</p>
 {(op.status==='REVIEW'?['confirm','cancel']:op.status==='PENDING'?['cancel']:op.status==='SUCCESS'&&op.kind==='PAYMENT'?['refund']:[]).map(action=><button key={action} onClick={()=>run(async()=>{await api('operations/'+op.id+'/'+action,{});setOp(await api('operations/'+op.id));})}>{action}</button>)}
 {op.events.map(e=><p key={e.status}>{e.status} · {e.occurred_at}</p>)}</article>}
 <h3>History</h3>{!rows.length&&<p>No operations on this page.</p>}{rows.map(r=><button key={r.id} onClick={()=>run(async()=>setOp(await api('operations/'+r.id)))}>₹{r.amount} · {r.status} · {r.note}</button>)}<button disabled={!page} onClick={()=>setPage(page-1)}>Previous operations</button><button disabled={rows.length<20} onClick={()=>setPage(page+1)}>Next operations</button></>}</fieldset></section>;
}