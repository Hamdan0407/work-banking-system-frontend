import React,{useEffect,useState} from 'react';

const questions=['How much did I spend this month?','What category increased the most?','How close am I to my food budget?','How much did I save this month?','What recurring payments are due soon?','Why did my spending increase?','Summarize my finances for this month.'];
export default function GuidancePanel({request,security=false}){
 const [question,setQuestion]=useState(questions[0]),[answer,setAnswer]=useState(null);
 const [items,setItems]=useState([]),[events,setEvents]=useState([]),[session,setSession]=useState(null);
 const [page,setPage]=useState(0),[filter,setFilter]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const call=(path,data)=>request('/api/v1/guidance/'+path,data===undefined?{}:{method:'POST',body:JSON.stringify(data)});
 async function read(){
    const list=await call(security?'risks':'insights');
    setItems(list);
    if(security){const [s,e]=await Promise.all([call('security'),call('events?page='+page+(filter?'&action='+encodeURIComponent(filter):''))]);setSession(s);setEvents(e);}
 }
 async function run(fn){setBusy(true);setError('');try{await fn();}catch(e){if(e.name!=='AbortError')setError(e.message);}finally{setBusy(false);}}
 useEffect(()=>{run(read);},[security,page,filter,request]);
 async function ask(e){
   e.preventDefault();setAnswer(null);
   await run(async()=>setAnswer(await call('assistant',{question})));
 }
 function review(id,status){run(async()=>{
   await call(security?'risks/'+id+'/review':'insights/'+id+'/dismiss',{status});await read();
 });}
 return <section className="bd-panel fm-workspace" aria-label={security?'Security review':'Financial assistant'}>
 <h2>{security?'Security review':'Financial assistant'}</h2>
 {busy&&<p role="status">Loading…</p>}{error&&<p role="alert">{error} <button onClick={()=>run(read)}>Retry</button></p>}
 {!security&&<><p>Local rules · Demo INR data</p><form className="fm-filters" onSubmit={ask}>
 <label>Financial question<input list="guidance-questions" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={120} required/></label>
 <datalist id="guidance-questions">{questions.map(q=><option key={q} value={q}/>)}</datalist><button disabled={busy}>Ask assistant</button></form>
 {answer&&<article aria-label="Assistant response"><strong>{answer.explanation}</strong><p>{answer.from} – {answer.to} · {answer.currency} · {answer.source}</p><small>{answer.certainty.replaceAll('_',' ')} · Covers local records only</small></article>}</>}
 {security&&session&&<p>{session.mfa} · {session.emailVerified?'Email verified':'Email verification pending'} · Signed in {new Date(session.authenticatedAt).toLocaleString()}</p>}
 <h3>{security?'Risk indicators':'Financial observations'}</h3>
 {security&&<p>These indicators are for your review. Reviewing an item does not change your accounts or cards.</p>}
 {!items.length&&!busy&&<p>{security?'No risk indicators to review.':'No financial observations for this workspace.'}</p>}
 {items.map(i=><article key={i.id} className="bc-account"><div><strong>{i.rule.replaceAll('_',' ')}</strong>
 <p>{i.explanation}</p><small>{i.severity} · {i.period_start} – {i.period_end} · {i.status.replaceAll('_',' ')} {i.score!=null?'· Score '+i.score:''}</small>
 <p>{Object.entries(JSON.parse(i.evidence)).map(([k,v])=>k+': '+v).join(' · ')}</p>
 <div className="bc-actions">{security&&<><button disabled={busy} onClick={()=>review(i.id,'REVIEWED')}>Recognized</button><button disabled={busy} onClick={()=>review(i.id,'CONFIRMED_BY_USER')}>Mark suspicious</button></>}
 <button disabled={busy} onClick={()=>review(i.id,'DISMISSED')}>Dismiss</button></div></div></article>)}
 {security&&<><h3>Security events</h3><label>Filter events<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="">All actions</option>{['LOGIN','WORKSPACE_CREATED','PAYMENT_SUCCESS','TRANSFER_SUCCESS','CARD_FREEZE','RISK_NEW','RISK_REVIEWED','FAILED_SIGN_IN','PASSWORD_RESET_REQUEST','EMAIL_VERIFICATION_REQUEST'].map(x=><option key={x}>{x}</option>)}</select></label>
 {events.map((e,i)=><p key={i}>{e.event_type.replaceAll('_',' ')} · {e.outcome}{e.actor_kind === 'LOCAL_AUTH_EMULATOR' && ' · Local Auth Emulator'} · {new Date(e.occurred_at).toLocaleString()}</p>)}
 {!events.length&&<p>No matching security events.</p>}<button disabled={busy||!page} onClick={()=>setPage(page-1)}>Previous events</button><button disabled={busy||events.length<20} onClick={()=>setPage(page+1)}>Next events</button></>}
 </section>;
}
