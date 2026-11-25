/* ============================================================
   ghost-access.js — permission step for ghost mode (Nov 2026).
   Merchsmith support can only view a distributor's account ("ghost") after the distributor's
   admin approves a request in Merchsmith. Calls and emails (recordings, transcripts, summaries,
   call notes, logged email content) stay HIDDEN during the session unless the admin also ticks
   "let them see calls and emails". Access is time-limited, can be ended by either side, and every
   request, decision, session start and end goes in the audit log.
   Flow: Platform Admin › distributor › Ghost → request (reason, note, how long, ask for calls &
   emails) → distributor admin sees an approval card (on any page that loads this file) and gets a
   notification → Approve (optionally with calls & emails) / Decline → support starts the session
   → ghost bar on the distributor pages (Exit) · distributor sees "support can view until …" (End access).
   PROTOTYPE: one browser plays both sides; the distributor side is Mojo Promotions (id 'acme').
   Store: localStorage 'ms-ghost-v1' {req:{distId:request}, log:[event]}; 'ms-ghost' = distributor
   name while a session runs (as before).
   window.MSGHOST: request(d,onStart) · grant(distId) · ghosting() · contentHidden() · log()
   ============================================================ */
window.MSGHOST=window.MSGHOST||(function(){
  const KEY='ms-ghost-v1', ME_DIST='acme';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const role=()=>(window.MSID&&MSID.current?MSID.current():'distributor');
  const fT=d=>new Date(d).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const fDT=d=>new Date(d).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const HOURS=[[1,'1 hour'],[4,'4 hours'],[8,'Until the end of the working day']];
  function db(){ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.req=o.req||{}; o.log=o.log||[]; return o; }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} paint(); }
  function logEv(o,r,what){ o.log.unshift({at:new Date().toISOString(),dist:r.distName,what,reason:r.reason,content:!!r.content,by:r.by}); o.log=o.log.slice(0,40); }
  function toast(t){ let el=document.querySelector('.gh-toast'); if(!el){ el=document.createElement('div'); el.className='gh-toast'; document.body.appendChild(el); }
    el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2800); }
  const notify=(r,n)=>{ try{ if(window.MSNOTIF&&MSNOTIF.push) MSNOTIF.push(r,n); }catch(e){} };
  // the live grant for a distributor (approved and not expired / ended)
  function grant(id){ const r=db().req[id]; if(!r||r.status!=='approved') return null; if(r.until&&new Date(r.until)<new Date()) return null; return r; }
  const ghosting=()=>{ try{ return !!localStorage.getItem('ms-ghost')&&role()==='distributor'; }catch(e){ return false; } };
  // calls & emails content is hidden in a ghost session unless the admin allowed it
  const contentHidden=()=>{ if(!ghosting()) return false; const g=grant(ME_DIST); return !(g&&g.content); };
  function mine(){ const id=window.MSID&&MSID.get?MSID.get():null; return (id&&id.who)||'Morgan Slade'; }

  /* ---------- Platform Admin: request / status / start ---------- */
  function request(d,onStart){ const o=db(), r=o.req[d.id], g=grant(d.id);
    let ov=document.getElementById('ghReq'); if(!ov){ ov=document.createElement('div'); ov.id='ghReq'; ov.className='gh-scrim'; document.body.appendChild(ov); }
    const close=()=>ov.remove();
    const hist=o.log.filter(e=>e.dist===d.name).slice(0,6);
    const histHTML=hist.length?`<details class="gh-hist"><summary>Audit log · ${esc(d.name)}</summary><ul>${hist.map(e=>`<li><b>${esc(e.what)}</b><span>${fDT(e.at)} · ${esc(e.by)} · ${esc(e.reason||'')}${e.content?' · calls & emails allowed':''}</span></li>`).join('')}</ul></details>`:'';
    let body;
    if(g){ body=`<div class="gh-ok"><b>Access approved by ${esc(g.decidedBy)}</b><span>Until ${fT(g.until)} · ${g.content?'calls and emails visible':'calls and emails hidden'}</span></div>
        <p class="gh-sm">Everything you do in the session is recorded in ${esc(d.name)}’s audit log. Either side can end access at any time.</p>
        <div class="gh-foot"><button class="gh-btn ghost" data-ghend>End access</button><button class="gh-btn" data-ghgo>Enter ghost mode</button></div>`; }
    else if(r&&r.status==='pending'){ body=`<div class="gh-wait"><b>Waiting for ${esc(d.name)} to approve</b><span>Sent ${fDT(r.at)} to ${esc(d.owner||'their admin')} · ${esc(r.reason)} · ${HOURS.find(h=>h[0]===r.hours)[1].toLowerCase()}${r.askContent?' · asked to see calls and emails':''}</span></div>
        <p class="gh-sm">They get a notification and an approval card in Merchsmith. You’ll be notified when they decide.</p>
        <div class="gh-proto"><span>Prototype: answer as ${esc(d.name)}’s admin</span><button class="gh-btn sm" data-ghapprove>Approve</button>${r.askContent?'<button class="gh-btn sm" data-ghapprovec>Approve with calls &amp; emails</button>':''}<button class="gh-btn sm ghost" data-ghdecline>Decline</button></div>
        <div class="gh-foot"><button class="gh-btn ghost" data-ghcancel>Cancel request</button><button class="gh-btn ghost" data-ghx>Close</button></div>`; }
    else { body=`${r&&r.status==='declined'?`<div class="gh-no"><b>${esc(d.name)} declined the last request</b><span>${fDT(r.decidedAt)} · ${esc(r.decidedBy||'')}</span></div>`:''}
        <p class="gh-sm">Ghosting lets you see the platform <b>as ${esc(d.name)}</b>. Their admin has to approve it first. Calls and emails stay hidden unless you ask and they agree.</p>
        <label class="gh-f"><span>Reason</span><select data-ghreason><option>Support request</option><option>Troubleshooting an issue</option><option>Billing / subscription assistance</option><option>Onboarding / training</option></select></label>
        <label class="gh-f"><span>What you need to look at (they’ll see this)</span><textarea data-ghnote rows="2" placeholder="e.g. Jess reported the Autumn Giveaways quote total looks wrong"></textarea></label>
        <label class="gh-f"><span>For how long</span><select data-ghhours>${HOURS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>
        <label class="gh-chk"><input type="checkbox" data-ghcontent> Ask to see calls and emails too <small>Only if the problem is with calls or emails. Otherwise recordings, transcripts and logged emails stay hidden.</small></label>
        <div class="gh-foot"><button class="gh-btn ghost" data-ghx>Cancel</button><button class="gh-btn" data-ghsend>Send request</button></div>`; }
    ov.innerHTML=`<div class="gh-modal" role="dialog" aria-modal="true" aria-label="Ghost ${esc(d.name)}"><div class="gh-mh"><b>Ghost ${esc(d.name)}</b><button class="gh-x" data-ghx aria-label="Close">×</button></div>${body}${histHTML}</div>`;
    const q=s=>ov.querySelector(s), re=()=>request(d,onStart);
    ov.onclick=e=>{ if(e.target===ov||e.target.closest('[data-ghx]')) close(); };
    const send=q('[data-ghsend]'); if(send) send.onclick=()=>{ const x=db();
      x.req[d.id]={id:'g'+Date.now().toString(36),dist:d.id,distName:d.name,owner:d.owner||'',by:mine(),reason:q('[data-ghreason]').value,note:q('[data-ghnote]').value.trim(),hours:+q('[data-ghhours]').value,askContent:q('[data-ghcontent]').checked,at:new Date().toISOString(),status:'pending'};
      logEv(x,x.req[d.id],'Access requested'); save(x);
      notify('distributor',{ev:'ghost_req',title:'Merchsmith support asks to view your account',body:x.req[d.id].reason+(x.req[d.id].note?' · '+x.req[d.id].note:''),href:'Merchsmith Home.html'});
      toast('Request sent to '+d.name); re(); };
    const dec=(ok,content)=>{ decide(d.id,ok,content,(d.owner||'Their admin')+' (prototype)'); re(); };
    const a1=q('[data-ghapprove]'); if(a1) a1.onclick=()=>dec(true,false);
    const a2=q('[data-ghapprovec]'); if(a2) a2.onclick=()=>dec(true,true);
    const a3=q('[data-ghdecline]'); if(a3) a3.onclick=()=>dec(false);
    const c=q('[data-ghcancel]'); if(c) c.onclick=()=>{ const x=db(); logEv(x,x.req[d.id],'Request cancelled'); delete x.req[d.id]; save(x); toast('Request cancelled'); re(); };
    const en=q('[data-ghend]'); if(en) en.onclick=()=>{ end(d.id,mine()); re(); };
    const go=q('[data-ghgo]'); if(go) go.onclick=()=>{ const x=db(); logEv(x,x.req[d.id],'Ghost session started'); save(x); close(); if(onStart) onStart(d); }; }

  function decide(id,ok,content,who){ const x=db(), r=x.req[id]; if(!r) return;
    r.status=ok?'approved':'declined'; r.decidedBy=who; r.decidedAt=new Date().toISOString(); r.content=!!(ok&&content);
    if(ok){ const h=r.hours===8?Math.max(1,18-new Date().getHours()):r.hours; r.until=new Date(Date.now()+h*36e5).toISOString(); }
    logEv(x,r,ok?(r.content?'Approved, including calls and emails':'Approved, calls and emails hidden'):'Declined'); save(x);
    notify('admin',{ev:'ghost_ok',title:r.distName+(ok?' approved your request to view their account':' declined your request to view their account'),body:ok?'Until '+fT(r.until)+(r.content?' · calls and emails visible':' · calls and emails hidden'):r.reason,href:'Merchsmith Admin.html#nav=distributors'}); }
  function end(id,who){ const x=db(), r=x.req[id]; if(!r) return; r.status='ended'; r.endedAt=new Date().toISOString(); logEv(x,Object.assign({},r,{by:who}),'Access ended'); save(x);
    try{ if(localStorage.getItem('ms-ghost')===r.distName) localStorage.removeItem('ms-ghost'); }catch(e){} toast('Access ended'); }

  /* ---------- distributor side + ghost bar (any page that loads this file) ---------- */
  function paint(){ if(!document.body) return; document.querySelectorAll('.gh-card,.gh-bar').forEach(n=>n.remove());
    const o=db(), r=o.req[ME_DIST], g=grant(ME_DIST);
    if(ghosting()){ const bar=document.createElement('div'); bar.className='gh-bar';
      bar.innerHTML=`<span><b>Ghost mode</b> · viewing ${esc(r?r.distName:'Mojo Promotions')} as Merchsmith support${g?' · until '+fT(g.until):''} · calls and emails ${g&&g.content?'visible':'hidden'} · recorded in their audit log</span><button data-ghexit>Exit</button>`;
      document.body.prepend(bar);
      bar.querySelector('[data-ghexit]').onclick=()=>{ const x=db(); if(x.req[ME_DIST]) logEv(x,x.req[ME_DIST],'Ghost session ended'); save(x);
        try{ localStorage.removeItem('ms-ghost'); localStorage.setItem('ms-identity','admin'); }catch(e){} location.href='Merchsmith Admin.html'; };
      if(!g){ try{ localStorage.removeItem('ms-ghost'); }catch(e){} }
      return; }
    if(role()!=='distributor') return;
    if(r&&r.status==='pending'){ const c=document.createElement('div'); c.className='gh-card'; c.setAttribute('role','dialog'); c.setAttribute('aria-label','Merchsmith support access request');
      c.innerHTML=`<b>Merchsmith support asks to view your account</b>
        <p>${esc(r.by)} · ${esc(r.reason)}${r.note?`<br>“${esc(r.note)}”`:''}</p>
        <p class="gh-sm">For ${HOURS.find(h=>h[0]===r.hours)[1].toLowerCase()}. They’ll see Merchsmith as you do. Everything they do is recorded, and you can end access at any time.</p>
        <label class="gh-chk"><input type="checkbox" data-ghc> Also let them see calls and emails <small>${r.askContent?'They asked for this. ':''}Recordings, transcripts, call notes and logged emails. Leave unticked to keep them hidden.</small></label>
        <div class="gh-foot"><button class="gh-btn ghost sm" data-ghd>Decline</button><button class="gh-btn sm" data-gha>Approve</button></div>`;
      document.body.appendChild(c);
      const me=(window.MSID&&MSID.get?MSID.get().who:'Jess Doyle');
      c.querySelector('[data-gha]').onclick=()=>{ decide(ME_DIST,true,c.querySelector('[data-ghc]').checked,me); toast('Approved. Merchsmith support can view your account until '+fT(db().req[ME_DIST].until)); };
      c.querySelector('[data-ghd]').onclick=()=>{ decide(ME_DIST,false,false,me); toast('Request declined'); };
      return; }
    if(g){ const c=document.createElement('div'); c.className='gh-card on';
      c.innerHTML=`<b>Merchsmith support can view your account</b><p class="gh-sm">Until ${fT(g.until)} · approved by ${esc(g.decidedBy)} · calls and emails ${g.content?'visible':'hidden'}</p><div class="gh-foot"><button class="gh-btn ghost sm" data-ghend>End access now</button></div>`;
      document.body.appendChild(c); c.querySelector('[data-ghend]').onclick=()=>end(ME_DIST,(window.MSID&&MSID.get?MSID.get().who:'Jess Doyle')); } }

  const css=`
  .gh-scrim{position:fixed;inset:0;background:rgba(20,22,45,.4);z-index:1900;display:grid;place-items:safe center;padding:16px;overflow:auto;font-family:var(--sans);}
  .gh-modal{background:#fff;border-radius:16px;width:min(500px,100%);padding:18px 22px;box-shadow:0 24px 60px rgba(20,22,45,.3);display:flex;flex-direction:column;gap:12px;}
  .gh-mh{display:flex;justify-content:space-between;align-items:center;} .gh-mh b{font-family:var(--serif);font-weight:500;font-size:22px;} .gh-x{border:0;background:none;font-size:24px;color:var(--muted);cursor:pointer;}
  .gh-sm{margin:0;font-size:12.5px;color:var(--text-soft,#5a5f70);line-height:1.5;}
  .gh-f{display:flex;flex-direction:column;gap:5px;} .gh-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .gh-f select,.gh-f textarea{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;background:#fff;}
  .gh-chk{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;font-size:13.5px;color:var(--ink-2);align-items:start;} .gh-chk small{grid-column:2;font-size:12px;color:var(--muted);line-height:1.45;}
  .gh-foot{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;}
  .gh-btn{font:inherit;font-size:13.5px;font-weight:700;border:0;border-radius:10px;padding:9px 16px;cursor:pointer;background:var(--periwinkle-deep,#4a4ac2);color:#fff;} .gh-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);} .gh-btn.sm{padding:7px 12px;font-size:12.5px;}
  .gh-ok,.gh-wait,.gh-no{border-radius:12px;padding:11px 13px;display:flex;flex-direction:column;gap:2px;} .gh-ok{background:var(--tint-green,#e7f5ec);} .gh-wait{background:#fdf3dc;} .gh-no{background:var(--tint-red,#fdecec);} .gh-ok b,.gh-wait b,.gh-no b{font-size:14px;} .gh-ok span,.gh-wait span,.gh-no span{font-size:12.5px;color:var(--ink-2);}
  .gh-proto{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border:1.5px dashed var(--line-soft);border-radius:12px;padding:10px 12px;} .gh-proto span{font-size:12px;font-weight:700;color:var(--muted);flex-basis:100%;}
  .gh-hist summary{cursor:pointer;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);} .gh-hist ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px;} .gh-hist b{display:block;font-size:13px;} .gh-hist span{font-size:12px;color:var(--muted);}
  .gh-card{position:fixed;right:20px;bottom:80px;z-index:1600;width:min(380px,calc(100vw - 32px));background:#fff;border:1px solid var(--line-soft);border-left:4px solid var(--flare,#e4572e);border-radius:14px;padding:14px 16px;box-shadow:0 18px 44px rgba(20,22,45,.2);display:flex;flex-direction:column;gap:8px;font-family:var(--sans);}
  .gh-card.on{border-left-color:var(--periwinkle-deep,#4a4ac2);} .gh-card>b{font-size:14.5px;} .gh-card p{margin:0;font-size:13px;color:var(--ink-2);line-height:1.5;}
  .gh-bar{position:sticky;top:0;z-index:1700;display:flex;align-items:center;gap:12px;background:var(--flare,#e4572e);color:#fff;padding:9px 20px;font-size:13px;font-family:var(--sans);} .gh-bar span{flex:1;min-width:0;} .gh-bar button{background:#fff;color:var(--flare,#e4572e);border:0;border-radius:8px;padding:6px 13px;font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;}
  .gh-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2000;pointer-events:none;font-family:var(--sans);} .gh-toast.on{opacity:1;transform:translateX(-50%);}`;
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paint); else paint();
  window.addEventListener('storage',e=>{ if(e.key===KEY) paint(); });
  return {request,grant,ghosting,contentHidden,decide,end,log:()=>db().log};
})();
