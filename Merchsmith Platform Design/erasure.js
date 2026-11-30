/* ============================================================
   erasure.js — erasure requests (UK GDPR right to erasure), Nov 2026.
   Nobody on the platform has a delete button for people. When someone asks for their personal
   data to be removed, an Admin raises an erasure request; Merchsmith carries it out after a
   7-day hold (time to spot a mistake or a malicious request); every step is logged.
   Carrying it out keeps the record (so orders, invoices and history still add up) but replaces
   the person's details: people.js shows them as "Erased person" (deactivated), leads.js clears
   the lead's contact details and message.
   Raised from: Your team (a person's profile), Organisations (a customer user), Leads (a lead).
   Carried out: Merchsmith Admin › Erasure requests.
   Store: localStorage 'ms-erasure-v1' {items:[{id, kind:'team'|'customer'|'lead', org, orgName,
          ukey, n, email, reason, note, by, at, due, status:'held'|'done'|'cancelled', doneBy, doneAt, log:[]}]}
   window.MSERASE: all() · forKey(org,ukey) · request(opts,onDone) · statusHTML(item) ·
                   panelHTML() · wirePanel(root) · act(id,what) · HOLD_DAYS
   ============================================================ */
window.MSERASE=window.MSERASE||(function(){
  const KEY='ms-erasure-v1', HOLD_DAYS=7, DAY=864e5;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const db=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.items=o.items||[]; return o; };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const me=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||'Someone';
  const fd=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const all=()=>db().items.slice().sort((a,b)=>new Date(b.at)-new Date(a.at));
  const forKey=(org,ukey)=>all().find(e=>e.org===org&&e.ukey===ukey&&e.status!=='cancelled')||null;
  const REASONS=['They asked us to erase their personal data','They have left and asked to be removed','Their details were added by mistake','Other (say why in the note)'];
  const toast=t=>{ let el=document.querySelector('.er-toast'); if(!el){ el=document.createElement('div'); el.className='er-toast'; document.body.appendChild(el); }
    el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2800); };

  // the request form. opts {kind, org, orgName, ukey, n, email}
  function request(opts,onDone){ style(); const ex=forKey(opts.org,opts.ukey); if(ex){ toast('An erasure request for '+opts.n+' is already '+(ex.status==='done'?'done':'waiting')); return; }
    const w=document.createElement('div'); w.className='er-scrim';
    w.innerHTML=`<div class="er-m" role="dialog" aria-modal="true" aria-label="Request erasure"><h3>Request erasure of ${esc(opts.n)}’s personal data</h3>
      <p>Merchsmith erases their name, email, phone, photo and any notes about them after a ${HOLD_DAYS}-day hold. Orders, invoices and history stay, shown as “Erased person”. This can’t be undone once it’s carried out.</p>
      <label class="er-f"><span>Why</span><select data-erw>${REASONS.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>
      <label class="er-f"><span>Note (optional)</span><textarea data-ern rows="2" placeholder="e.g. Email from them on 18 Nov asking us to remove their details"></textarea></label>
      <label class="er-ok"><input type="checkbox" data-erc><span>I’ve checked this is the right person and the request is genuine.</span></label>
      <div class="er-a"><button type="button" data-erx>Cancel</button><button type="button" class="go" data-ergo>Send to Merchsmith</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); const q=s=>w.querySelector(s);
    w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); q('[data-erx]').onclick=close;
    q('[data-ergo]').onclick=()=>{ if(!q('[data-erc]').checked){ q('.er-ok').style.outline='2px solid #d92d20'; return; }
      const now=new Date(), it=Object.assign({},opts,{id:'er'+now.getTime().toString(36),reason:q('[data-erw]').value,note:q('[data-ern]').value.trim(),by:me(),at:now.toISOString(),due:new Date(+now+HOLD_DAYS*DAY).toISOString(),status:'held',log:[{at:now.toISOString(),by:me(),t:'Requested'}]});
      const o=db(); o.items.push(it); put(o);
      if(window.MSPEOPLE&&MSPEOPLE.log&&opts.kind!=='lead') MSPEOPLE.log(opts.org,{n:opts.n,email:opts.email},'erasureRequested',it.reason);
      close(); toast('Erasure request sent to Merchsmith'); onDone&&onDone(it); }; }

  // a status line for a profile or lead
  function statusHTML(it){ if(!it) return ''; style();
    return `<div class="er-st ${it.status}"><b>${it.status==='done'?'Personal data erased':it.status==='cancelled'?'Erasure request cancelled':'Erasure requested'}</b><span>${it.status==='done'?'Carried out by Merchsmith on '+esc(fd(it.doneAt)):'By '+esc(it.by)+' on '+esc(fd(it.at))+'. Merchsmith carries it out from '+esc(fd(it.due))+'.'}</span></div>`; }

  function act(id,what){ const o=db(), it=o.items.find(x=>x.id===id); if(!it) return; const now=new Date().toISOString();
    if(what==='cancel'){ it.status='cancelled'; it.log.push({at:now,by:me(),t:'Cancelled'}); }
    if(what==='skip'){ it.due=new Date(Date.now()-1000).toISOString(); it.log.push({at:now,by:me(),t:'Prototype: hold period passed'}); }
    if(what==='do'){ if(new Date(it.due)>new Date()) return; it.status='done'; it.doneBy=me(); it.doneAt=now; it.log.push({at:now,by:me(),t:'Carried out'});
      // what's left is the bare minimum to prove it was done: no name or email
      it.n='Erased person'; it.email=''; it.note=''; }
    put(o); }

  // Merchsmith Admin › Erasure requests
  function panelHTML(){ style(); const L=all(), open=L.filter(x=>x.status==='held');
    const row=e=>{ const ready=new Date(e.due)<=new Date();
      return `<tr><td><b>${esc(e.n)}</b><small>${esc(e.kind==='lead'?'Lead contact':e.kind==='customer'?'Customer user':'Team member')} · ${esc(e.orgName||e.org)}</small></td>
        <td>${esc(e.reason)}${e.note?`<small>${esc(e.note)}</small>`:''}</td><td>${esc(e.by)}<small>${esc(fd(e.at))}</small></td>
        <td>${e.status==='held'?(ready?'<span class="er-pill ok">Ready</span>':'<span class="er-pill">On hold until '+esc(fd(e.due))+'</span>'):e.status==='done'?'<span class="er-pill done">Done '+esc(fd(e.doneAt))+'</span>':'<span class="er-pill">Cancelled</span>'}</td>
        <td class="er-acts">${e.status==='held'?(ready?`<button class="go" data-erdo="${esc(e.id)}">Carry out erasure</button>`:`<button data-erskip="${esc(e.id)}" title="Prototype only">Prototype: ${HOLD_DAYS} days pass</button>`)+`<button data-ercan="${esc(e.id)}">Cancel</button>`:''}</td></tr>`; };
    return `<div class="er-panel"><p class="er-lede">Distributors raise these when someone asks for their personal data to be erased. Each waits ${HOLD_DAYS} days so a mistake or a malicious request can be caught, then Merchsmith carries it out. Records stay so orders and invoices still add up; the person’s details are replaced with “Erased person”.</p>
      ${L.length?`<table class="er-t"><thead><tr><th>Person</th><th>Why</th><th>Requested by</th><th>Status</th><th></th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>`:'<p class="er-none">No erasure requests yet.</p>'}
      <p class="er-note">${open.length} waiting. Build: carried out server-side across every table that holds the person’s details (users, contacts, leads, notes, emails, call logs), with the request kept as proof.</p></div>`; }
  function wirePanel(root,redraw){ if(!root||root._er) return; root._er=1;
    root.addEventListener('click',e=>{ const b=e.target.closest('[data-erdo],[data-erskip],[data-ercan]'); if(!b) return;
      if(b.dataset.erdo){ act(b.dataset.erdo,'do'); toast('Personal data erased'); }
      else if(b.dataset.erskip) act(b.dataset.erskip,'skip');
      else { act(b.dataset.ercan,'cancel'); toast('Erasure request cancelled'); }
      redraw&&redraw(); }); }

  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  .er-scrim{position:fixed;inset:0;background:rgba(20,22,45,.38);display:grid;place-items:center;z-index:1900;padding:16px;}
  .er-m{background:#fff;border-radius:18px;max-width:520px;width:100%;padding:22px 24px;box-shadow:0 30px 80px rgba(20,22,45,.25);display:flex;flex-direction:column;gap:12px;font-family:var(--sans);font-size:14px;line-height:1.55;}
  .er-m h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:0;line-height:1.25;} .er-m p{margin:0;color:var(--ink-2);}
  .er-f{display:flex;flex-direction:column;gap:5px;} .er-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2);}
  .er-f select,.er-f textarea{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink);}
  .er-ok{display:flex;gap:10px;align-items:flex-start;background:var(--paper,#f7f6f2);border-radius:12px;padding:12px 14px;cursor:pointer;font-weight:700;font-size:13.5px;} .er-ok input{margin-top:3px;}
  .er-a{display:flex;justify-content:flex-end;gap:8px;} .er-a button,.er-acts button{font:inherit;font-weight:800;font-size:13px;border-radius:10px;padding:8px 14px;cursor:pointer;border:1.5px solid var(--line-soft);background:#fff;color:var(--ink);}
  .er-a .go,.er-acts .go{background:#b42318;color:#fff;border-color:transparent;}
  .er-st{border-radius:12px;padding:10px 13px;font-size:13px;display:flex;flex-direction:column;gap:2px;background:#fbeccd;color:#6f4a10;margin:8px 0;} .er-st.done{background:var(--paper-2,#efeee9);color:var(--ink-2);} .er-st.cancelled{background:var(--paper,#f7f6f2);color:var(--ink-3);}
  .er-lede,.er-note{font-size:13.5px;color:var(--ink-2);line-height:1.55;margin:0 0 14px;} .er-note{font-size:12.5px;color:var(--muted);margin:12px 0 0;} .er-none{font-size:14px;color:var(--muted);}
  .er-t{width:100%;border-collapse:collapse;font-size:13.5px;} .er-t th{text-align:left;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);padding:8px 10px;border-bottom:1px solid var(--line-soft);}
  .er-t td{padding:11px 10px;border-bottom:1px solid var(--paper-2,#efeee9);vertical-align:top;} .er-t small{display:block;font-size:12px;color:var(--muted);margin-top:2px;}
  .er-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;}
  .er-pill{font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 9px;background:var(--paper-2,#efeee9);color:var(--ink-3);white-space:nowrap;} .er-pill.ok{background:#fdecec;color:#b42318;} .er-pill.done{background:var(--tint-green,#e6f4ea);color:var(--green-deep,#1e6b3a);}
  .er-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2100;pointer-events:none;} .er-toast.on{opacity:1;transform:translateX(-50%);}`;
  document.head.appendChild(s); }
  return {all,forKey,request,statusHTML,panelHTML,wirePanel,act,HOLD_DAYS};
})();
