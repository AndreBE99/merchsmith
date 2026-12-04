/* finance-access.js · MSFINACC — who can do what in Finance (Finance › Access, Admins edit)
   Store ms-fin-access {approvers:[names], limit:£, viewOnly:[names]}
   - Approvers: the distributor users who can approve supplier invoices. Only the Owner is always on (or, with no Owner,
     the first Admin); every other Admin and user is ticked by choice. Admin approvers approve any amount.
   - Approval limit: other approvers approve invoices up to this amount (inc. VAT). Above it, or where the invoice
     differs from the PO, their approval goes to an Admin approver to confirm (status "Awaiting Admin").
   - View only: users who can see the whole Finance area but can't record, approve, pay, send or change settings.
   API: get() set(v) users() me() isAdmin() isApprover() viewOnly() rule(amount,differs) -> 'ok'|'admin'|'no' · tab(el) · applyRO(root,sub) */
window.MSFINACC=window.MSFINACC||(function(){
  const KEY='ms-fin-access';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>'£'+(+n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const toast=m=>{ if(window.MStoast) return MStoast(m); const t=document.createElement('div'); t.textContent=m; t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1e2033;color:#fff;padding:10px 16px;border-radius:10px;font-size:13.5px;font-weight:600;z-index:3000'; document.body.appendChild(t); setTimeout(()=>t.remove(),2400); };
  // distributor users (Organisation › Team)
  const users=()=>((window.ORG_DATA&&ORG_DATA.mojoTeams)||[]).flatMap(t=>(t.users||[]).map(u=>({n:u.n,owner:!!u.owner,role:u.role||'',title:u.title||'',email:u.email||'',team:t.name,status:u.status||'active'}))).filter(u=>u.status!=='deactivated');
  const admins=()=>users().filter(u=>/admin|owner/i.test(u.role)).map(u=>u.n);
  // always an approver: the Owner, or the first Admin if the organisation has no Owner
  const locked=()=>{ const U=users(), o=U.find(u=>u.owner)||U.find(u=>/admin|owner/i.test(u.role)); return o?o.n:''; };
  const get=()=>{ const v=J(KEY,{}); return {approvers:Array.isArray(v.approvers)?v.approvers:[locked()].filter(Boolean),limit:v.limit==null?1000:+v.limit,viewOnly:Array.isArray(v.viewOnly)?v.viewOnly:[]}; };
  const set=v=>{ try{ localStorage.setItem(KEY,JSON.stringify(v)); }catch(e){} };
  const me=()=>{ try{ return (window.MSID&&MSID.get&&MSID.get().who)||(window.MSChat&&MSChat.me&&MSChat.me().name)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const isAdmin=()=>{ try{ if(window.MS_SCOPE==='platform') return true; if(window.MSPEOPLE&&MSPEOPLE.viewerRoles){ const R=MSPEOPLE.viewerRoles(); if(R.some(r=>/admin|owner/i.test(r))) return true; } }catch(e){} return admins().includes(me()); };
  const isApprover=()=>!viewOnly()&&(me()===locked()||get().approvers.includes(me()));
  const fullApprover=()=>isApprover()&&isAdmin();   // Admin approvers: any amount, and they confirm escalations
  const viewOnly=()=>!isAdmin()&&get().viewOnly.includes(me());
  const rule=(amount,differs)=>viewOnly()?'no':!isApprover()?'no':fullApprover()?'ok':(differs||+amount>get().limit+0.004)?'admin':'ok';

  // read-only Finance: html.fin-ro hides every action (the tables' detail drawer sits outside the page root)
  function applyRO(root,sub){ const ro=viewOnly(); document.documentElement.classList.toggle('fin-ro',ro); if(!ro||!root) return;
    if(!root.querySelector('.fa-robar')){ const b=document.createElement('div'); b.className='fa-robar'; b.innerHTML='<b>View only</b><span>You can see Finance but can’t record, approve, pay, send or change settings. Ask an Admin if you need more access.</span>'; root.insertBefore(b,root.firstChild); }
    if(/^(bank|int|plan|access)$/.test(sub||'')) root.querySelectorAll('.fi-body input,.fi-body select,.fi-body textarea,.fi-body button').forEach(x=>{ x.disabled=true; }); }

  function tab(el){ if(!el) return; const adm=isAdmin(), A=get(), U=users(), AD=admins(), LK=locked(), teams=[...new Set(U.map(u=>u.team))];
    const row=(u,kind)=>{ const isA=AD.includes(u.n), isL=u.n===LK, on=kind==='ap'?(isL||A.approvers.includes(u.n)):A.viewOnly.includes(u.n), lock=(kind==='ap'?isL:isA)||!adm;
      const tag=kind==='ap'?(isL?(u.owner?'Owner · always':'Admin · always'):isA&&on?'Any amount':on?'Up to '+gbp(A.limit):''):isA?'Admin · full access':'';
      return `<label class="fa-u${on?' on':''}${lock?' adm':''}"><input type="checkbox" data-fa="${kind}" value="${esc(u.n)}"${on?' checked':''}${lock?' disabled':''}><span class="fa-av">${esc(u.n.split(' ').map(w=>w[0]).join('').slice(0,2))}</span><span><b>${esc(u.n)}</b><small>${esc(u.title||u.role)}${isA&&!u.owner?' · Admin':''}${u.status==='invited'?' · invited':''}</small></span>${tag?`<em>${tag}</em>`:''}</label>`; };
    const list=kind=>teams.map(t=>`<div class="fa-team"><span class="fa-tn">${esc(t)}</span><div class="fa-us">${U.filter(u=>u.team===t).map(u=>row(u,kind)).join('')}</div></div>`).join('');
    el.innerHTML=`<section class="card fa">
        <div class="fa-hd"><div><h2>Supplier invoice approval</h2><p class="lede">Who can approve supplier invoices for payment. The Owner always can. Admins you tick can approve any amount; everyone else you tick can approve up to the limit. Above it, or when an invoice differs from the PO, their approval goes to an Admin approver to confirm.</p></div>
          <label class="fa-lim"><span>Approvers can approve up to</span><span class="fa-in">£<input type="number" min="0" step="50" data-falim value="${A.limit}"${adm?'':' disabled'}></span><small>inc. VAT · per invoice</small></label></div>
        <div class="fa-cnt">${U.filter(u=>u.n===LK||A.approvers.includes(u.n)).length} of ${U.length} can approve</div>
        ${list('ap')}
      </section>
      <section class="card fa">
        <div class="fa-hd"><div><h2>View only</h2><p class="lede">People who can see the whole Finance area (dashboard, invoices, bank details, integrations, subscription) but can’t record payments, approve, pay, send reminders or change settings. Receive payment is hidden for them.</p></div></div>
        <div class="fa-cnt">${A.viewOnly.length?A.viewOnly.length+' view only':'Nobody is view only'}</div>
        ${list('vo')}
      </section>
      ${adm?'':'<p class="fa-note">Only Admins can change Finance access.</p>'}`;
    if(!adm) return;
    const save=(msg)=>{ set(A); toast(msg); tab(el); };
    el.querySelectorAll('[data-fa]').forEach(c=>c.onchange=()=>{ const k=c.dataset.fa==='ap'?'approvers':'viewOnly', n=c.value;
      A[k]=c.checked?[...new Set(A[k].concat(n))]:A[k].filter(x=>x!==n);
      // can't be both: an approver made view only stops approving, and the reverse
      if(c.checked){ const o=k==='approvers'?'viewOnly':'approvers'; if(A[o].includes(n)){ A[o]=A[o].filter(x=>x!==n); } }
      save(c.checked?(k==='approvers'?n+' can now approve':n+' is now view only'):(k==='approvers'?n+' can no longer approve':n+' now has normal Finance access')); });
    const li=el.querySelector('[data-falim]'); li.onchange=()=>{ A.limit=Math.max(0,Math.round((parseFloat(li.value)||0)*100)/100); save('Approval limit set to '+gbp(A.limit)); };
  }

  const css=`
  .fa{margin:0 0 16px;} .fa-hd{display:flex;justify-content:space-between;gap:18px;align-items:flex-start;flex-wrap:wrap;} .fa-hd h2{margin:0 0 4px;} .fa-hd .lede{max-width:640px;}
  .fa-lim{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:var(--ink-2,#475467);} .fa-lim small{font-weight:500;color:var(--muted,#667085);}
  .fa-in{display:inline-flex;align-items:center;gap:6px;font-size:15px;} .fa-in input{width:120px;font:inherit;font-size:14px;padding:7px 10px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;}
  .fa-cnt{font-size:12.5px;color:var(--muted,#667085);margin:12px 0 4px;}
  .fa-team{margin-top:12px;} .fa-tn{display:block;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);margin-bottom:6px;}
  .fa-us{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;}
  .fa-u{display:flex;align-items:center;gap:10px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:8px 10px;cursor:pointer;font-size:13px;background:#fff;} .fa-u.on{border-color:var(--periwinkle-deep,#4b50c0);background:var(--tint-peri,#eceef9);}
  .fa-u.adm{cursor:default;} .fa-u input{margin:0;} .fa-u b{display:block;font-size:13px;} .fa-u small{display:block;color:var(--muted,#667085);font-size:12px;} .fa-u em{margin-left:auto;font-style:normal;font-size:11px;font-weight:700;color:var(--periwinkle-deep,#4b50c0);white-space:nowrap;}
  .fa-av{width:28px;height:28px;border-radius:50%;background:#e4e7f6;color:#3b3e8f;display:grid;place-items:center;font-size:11px;font-weight:800;flex:none;}
  .fa-note{font-size:13px;color:var(--muted,#667085);}
  .fa-robar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fffaeb;color:#7a4d00;border-radius:10px;padding:9px 14px;margin:0 0 12px;font-size:13px;} .fa-robar b{font-weight:800;}
  html.fin-ro [data-fxbulk]:not([data-fxbulk="csv"]):not([data-fxbulk="clear"]),html.fin-ro .fx-acts,html.fin-ro [data-dact],html.fin-ro [data-dsync],html.fin-ro [data-fisub="recv"]{display:none!important;}`;
  if(!document.getElementById('msfinacc-css')){ const st=document.createElement('style'); st.id='msfinacc-css'; st.textContent=css; document.head.appendChild(st); }
  return {get,set,users,admins,locked,me,isAdmin,isApprover,fullApprover,viewOnly,rule,tab,applyRO};
})();
