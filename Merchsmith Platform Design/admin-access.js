/* ============================================================
   admin-access.js — never locked out of an organisation (Nov 2026)
   1) Prevent:  warnHTML(org,teams) — "only one Admin" / "Admin hasn't signed in for 60+ days"
                (Team page for the organisation's own people; customer panel in Organisations)
   2) Recover:  the account manager restores Admin access to a customer whose only Admin has left:
                choose an existing user or invite someone new on the company's own email domain ·
                record how the request was confirmed · a second person at the distributor approves ·
                the current Admin is notified and has 48 hours to object · then the new Admin is made
                and the old Admin deactivated (never deleted). Every step goes in the audit log.
                The new Admin still sets their own password from their invitation.
   Store: localStorage 'ms-admin-recovery' {custId: request}
   window.MSADMINACC: admins(teams) · health(teams) · warnHTML(org,teams,opts) · blockHTML(c) · recover(c,onDone) · wire(root,c,onDone)
   ============================================================ */
window.MSADMINACC=window.MSADMINACC||(function(){
  const KEY='ms-admin-recovery', P=()=>window.MSPEOPLE, D=()=>window.ORG_DATA||{customers:[],mojoTeams:[]};
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const role=u=>P()&&P().normRole?P().normRole(u.role):(u.role||'');
  const users=teams=>(teams||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign(u,{_team:t.name})));
  const admins=teams=>users(teams).filter(u=>/admin|owner/i.test(role(u))&&u.status!=='deactivated');
  // days since last sign-in from the "last seen" text ("2h ago", "Yesterday", "3w ago", "12 Aug 2026" …)
  function daysAgo(v){ v=String(v||'').toLowerCase(); if(!v||/online|now|today|just/.test(v)) return 0; if(/yesterday/.test(v)) return 1;
    const m=v.match(/(\d+)\s*(m|h|d|w|mo|y)/); if(m){ const n=+m[1]; return ({m:0,h:0,d:n,w:n*7,mo:n*30,y:n*365})[m[2]]; }
    const d=new Date(v); return isNaN(d)?0:Math.floor((Date.now()-d)/864e5); }
  const INACTIVE=60;
  function health(teams){ const A=admins(teams), idle=A.filter(u=>u.status!=='invited'&&daysAgo(u.last)>=INACTIVE);
    return {admins:A, count:A.length, single:A.length===1, none:A.length===0, allIdle:A.length>0&&idle.length===A.length, idle}; }
  const fmt=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

  // 1) the warning, for an organisation's own Team page (opts.self) or the distributor's customer panel
  function warnHTML(org,teams,opts){ opts=opts||{}; const h=health(teams); if(!h.none&&!h.single&&!h.allIdle) return '';
    const who=opts.self?'You':esc(org&&org.name||'This organisation');
    const msg=h.none?`${who} ${opts.self?'have':'has'} no active Admin, so nobody can add people or change roles.`
      :h.allIdle?`${opts.self?'Your':esc(org.name)+'’s'} only Admin${h.count>1?'s haven’t':' hasn’t'} signed in for over ${INACTIVE} days (${esc(h.admins.map(u=>u.n).join(', '))}).`
      :`${who} only ${opts.self?'have':'has'} one Admin (${esc(h.admins[0].n)}). ${opts.self?'Add a second so you’re never locked out if they leave.':'If they leave, nobody at the company can add people or change roles.'}`;
    return `<div class="aa-warn${h.none||h.allIdle?' bad':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg><div><b>${h.none?'No active Admin':h.allIdle?'Admin inactive':'Only one Admin'}</b><span>${msg}</span></div>${opts.action||''}</div>`; }

  // the customer panel's "Admin access" section (Organisations › customer)
  function blockHTML(c){ const h=health(c.teams), r=J()[c.id], open=r&&!['done','cancelled','blocked'].includes(r.status);
    const rows=h.admins.map(u=>`<div class="aa-adm"><b>${esc(u.n)}</b><span>${esc(u.email||'')}</span><em class="${u.status!=='invited'&&daysAgo(u.last)>=INACTIVE?'idle':''}">${u.status==='invited'?'Invited, not joined yet':esc(u.last||'—')}</em></div>`).join('')||'<p class="aa-none">No active Admin.</p>';
    return `<div class="dwr-sec" data-aablock="${esc(c.id)}"><div class="sec-hd"><h4>Admin access</h4>${open?'':`<button class="editbtn" data-aarecover="${esc(c.id)}">Recover admin access</button>`}</div>
      ${warnHTML(c,c.teams)}<div class="aa-adms">${rows}</div>${r?statusHTML(c,r):''}</div>`; }

  function statusHTML(c,r){ const step=r.status, nm=esc(r.newUser.n);
    const line=(on,t,s)=>`<li class="${on}"><b>${t}</b>${s?`<span>${s}</span>`:''}</li>`;
    const done=k=>['approved','done'].includes(step)&&k!=='done'?'ok':step==='done'?'ok':'';
    const L=`<ol class="aa-steps">
      ${line('ok','Requested by '+esc(r.by),fmt(r.at)+' · confirmed by '+esc(r.verified.how.toLowerCase())+' with '+esc(r.verified.who))}
      ${line(step==='awaiting'?'now':(step==='cancelled'?'':'ok'),step==='awaiting'?'Waiting for '+esc(r.approver)+' to approve':'Approved by '+esc(r.approver),r.approvedAt?fmt(r.approvedAt):'')}
      ${line(step==='approved'?'now':step==='done'?'ok':step==='blocked'?'bad':'', step==='blocked'?'Objected to by the current Admin':'Current Admin notified · 48 hours to object', r.until?(step==='approved'?'Goes ahead '+fmt(r.until)+' unless they object':''):'')}
      ${line(step==='done'?'ok':'', step==='done'?nm+' is now Admin':'New Admin: '+nm, step==='done'?(r.newUser.isNew?'Invitation sent · they set their own password':'Role changed to Admin')+(r.retired&&r.retired.length?' · '+esc(r.retired.join(', '))+' deactivated':''):'')}
    </ol>`;
    const acts=step==='awaiting'?`<button class="editbtn" data-aaapprove="${esc(c.id)}">Approve as ${esc(r.approver)}</button><button class="editbtn ghost" data-aacancel="${esc(c.id)}">Cancel request</button>`
      :step==='approved'?`<button class="editbtn" data-aacomplete="${esc(c.id)}">Prototype: 48 hours pass, no objection</button><button class="editbtn ghost" data-aaobject="${esc(c.id)}">Prototype: current Admin objects</button>`:'';
    const head=step==='done'?'Admin access recovered':step==='cancelled'?'Recovery request cancelled':step==='blocked'?'Recovery stopped':'Admin access recovery in progress';
    return `<div class="aa-req ${step}"><div class="aa-rh">${head}</div>${L}${acts?`<div class="aa-acts">${acts}</div>`:''}</div>`; }

  // 2) the request form
  function recover(c,onDone){ const p=P(); if(!p) return;
    const dom=String(c.domain||'').toLowerCase().replace(/^www\./,'');
    const cand=users(c.teams).filter(u=>u.status!=='deactivated'&&!/admin|owner/i.test(role(u)));
    const me=(p.viewer&&p.viewer().name)||'Jess Doyle';
    const approvers=(D().mojoTeams||[]).flatMap(t=>t.users||[]).filter(u=>u.status!=='deactivated'&&u.n!==me&&/admin|account/i.test(role(u)));
    const w=document.createElement('div'); w.className='aa-scrim';
    w.innerHTML=`<div class="aa-modal" role="dialog" aria-modal="true" aria-label="Recover admin access"><div class="aa-mh"><b>Recover admin access · ${esc(c.name)}</b><button class="aa-x" data-aax aria-label="Close">×</button></div>
      <p class="aa-sub">Use this when ${esc(c.name)}’s Admin has left and nobody there can add people or change roles. A second person here approves it, and the current Admin has 48 hours to object.</p>
      <div class="aa-f"><span>New Admin</span>
        ${cand.length?`<label class="aa-r"><input type="radio" name="aawho" value="existing" checked> Someone already at ${esc(c.name)}</label><select data-aaexist>${cand.map((u,i)=>`<option value="${i}">${esc(u.n)} · ${esc(role(u))}${u.email?' · '+esc(u.email):''}</option>`).join('')}</select>`:''}
        <label class="aa-r"><input type="radio" name="aawho" value="new"${cand.length?'':' checked'}> Invite someone new</label>
        <div class="aa-new"${cand.length?' hidden':''}><input data-aan placeholder="Full name"><input data-aae placeholder="name@${esc(dom||'company.com')}" type="email"></div>
        <small>Must be on ${esc(c.name)}’s own email domain${dom?' (@'+esc(dom)+')':''}.</small></div>
      <div class="aa-f"><span>How was the request confirmed?</span><select data-aahow><option value="Phone call">Phone call to the company’s number on file</option><option value="Email from a director">Email from a director or senior manager</option><option value="In person">In person</option><option value="Other">Other (say how in the note)</option></select></div>
      <div class="aa-f"><span>Who confirmed it</span><input data-aawho placeholder="Name and job title, e.g. Claire Dunn, Marketing Director"></div>
      <div class="aa-f"><span>Note (optional)</span><textarea data-aanote rows="2" placeholder="e.g. Sara Kemp left in October; Claire called from the switchboard number on file"></textarea></div>
      <div class="aa-f"><span>Second approver at Mojo Promotions</span><select data-aaappr>${approvers.map(u=>`<option>${esc(u.n)}</option>`).join('')}</select></div>
      <p class="aa-err" data-aaerr></p>
      <div class="aa-foot"><button class="aa-btn ghost" data-aax>Cancel</button><button class="aa-btn" data-aago>Send for approval</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); const $=s=>w.querySelector(s);
    w.onclick=e=>{ if(e.target===w||e.target.closest('[data-aax]')) close(); };
    w.querySelectorAll('input[name="aawho"]').forEach(r=>r.onchange=()=>{ const nw=$('input[name="aawho"]:checked').value==='new'; $('.aa-new').hidden=!nw; const ex=$('[data-aaexist]'); if(ex) ex.disabled=nw; });
    $('[data-aago]').onclick=()=>{ const err=$('[data-aaerr]'), nw=$('input[name="aawho"]:checked').value==='new';
      let nu; if(nw){ const n=$('[data-aan]').value.trim(), e=$('[data-aae]').value.trim().toLowerCase(); if(!n||!e){ err.textContent='Enter the new Admin’s name and work email.'; return; }
        const ed=(e.split('@')[1]||''); if(dom&&!(ed===dom||ed.endsWith('.'+dom))){ err.textContent=`The email must be on ${c.name}’s domain (@${dom}). Personal or other addresses can’t be made Admin this way.`; return; }
        nu={n,email:e,isNew:true}; }
      else { const u=cand[+$('[data-aaexist]').value]; const ed=String(u.email||'').split('@')[1]||''; if(dom&&ed&&!(ed===dom||ed.endsWith('.'+dom))){ err.textContent=`${u.n}’s email isn’t on @${dom}, so they can’t be made Admin this way.`; return; }
        nu={n:u.n,email:u.email||'',key:(u.email||u.n).toLowerCase(),isNew:false}; }
      const who=$('[data-aawho]').value.trim(); if(!who){ err.textContent='Say who confirmed the request.'; return; }
      if(!approvers.length){ err.textContent='A second person at Mojo Promotions has to approve this, but nobody else can.'; return; }
      const r={custId:c.id,newUser:nu,verified:{how:$('[data-aahow]').value,who,note:$('[data-aanote]').value.trim()},by:me,approver:$('[data-aaappr]').value,at:new Date().toISOString(),status:'awaiting',formerAdmins:health(c.teams).admins.map(u=>u.n)};
      const o=J(); o[c.id]=r; put(o); p.log(c.id,{n:nu.n,email:nu.email},'Admin access recovery requested','confirmed by '+r.verified.how.toLowerCase()+' with '+who+' · approver '+r.approver);
      close(); if(onDone) onDone(); }; }

  function act(c,what,onDone){ const p=P(), o=J(), r=o[c.id]; if(!r) return;
    if(what==='approve'){ r.status='approved'; r.approvedAt=new Date().toISOString(); r.until=new Date(Date.now()+48*36e5).toISOString();
      p.log(c.id,{n:r.newUser.n,email:r.newUser.email},'Admin access recovery approved','by '+r.approver+' · current Admin'+(r.formerAdmins.length>1?'s':'')+' notified ('+(r.formerAdmins.join(', ')||'none')+'), 48 hours to object'); }
    if(what==='cancel'){ r.status='cancelled'; p.log(c.id,{n:r.newUser.n,email:r.newUser.email},'Admin access recovery cancelled',''); }
    if(what==='object'){ r.status='blocked'; p.log(c.id,{n:r.newUser.n,email:r.newUser.email},'Admin access recovery stopped','the current Admin objected'); }
    if(what==='complete'){ const retire=health(c.teams).admins; let nu;
      if(r.newUser.isNew){ const t=c.teams[0]; nu=p.addUser(c.id,t.name,{n:r.newUser.n,email:r.newUser.email,role:'Admin',title:'Admin'}); t.users.push(nu); }
      else { nu=users(c.teams).find(u=>(u.email||u.n).toLowerCase()===r.newUser.key); if(nu) p.saveUser(c.id,nu,{role:'Admin'}); }
      retire.forEach(u=>{ if(!nu||u!==nu) p.setStatus(c.id,u,'deactivated'); });
      r.retired=retire.map(u=>u.n); r.status='done'; r.doneAt=new Date().toISOString();
      p.log(c.id,{n:r.newUser.n,email:r.newUser.email},'Admin access recovered',(r.newUser.isNew?'invited as Admin':'made Admin')+(r.retired.length?' · '+r.retired.join(', ')+' deactivated':'')); }
    put(o); if(onDone) onDone(); }

  // wire a container (the customer panel) — delegated, so re-rendering is fine
  function wire(root,getCust,onDone){ if(!root||root._aa) return; root._aa=1;
    root.addEventListener('click',e=>{ const b=e.target.closest('[data-aarecover],[data-aaapprove],[data-aacancel],[data-aacomplete],[data-aaobject]'); if(!b) return; e.preventDefault(); e.stopPropagation();
      const id=b.dataset.aarecover||b.dataset.aaapprove||b.dataset.aacancel||b.dataset.aacomplete||b.dataset.aaobject, c=getCust(id); if(!c) return;
      if(b.dataset.aarecover) recover(c,()=>onDone(c));
      else act(c,b.dataset.aaapprove?'approve':b.dataset.aacancel?'cancel':b.dataset.aacomplete?'complete':'object',()=>onDone(c)); },true); }

  const css=`.aa-warn{display:flex;align-items:flex-start;gap:11px;background:#fbeccd;border:1px solid #f1d39a;border-radius:12px;padding:12px 14px;margin:0 0 12px;}
  .aa-warn.bad{background:var(--tint-red,#fde8e6);border-color:#f3b8b2;} .aa-warn svg{width:20px;height:20px;flex:none;fill:none;stroke:#9a6b1f;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;margin-top:1px;} .aa-warn.bad svg{stroke:var(--flare,#d2453a);}
  .aa-warn>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;} .aa-warn b{font-size:13.5px;} .aa-warn span{font-size:13px;color:var(--ink-2);line-height:1.45;}
  .aa-warn .btn,.aa-warn button{flex:none;align-self:center;}
  .aa-adms{display:flex;flex-direction:column;} .aa-adm{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:8px 0;border-bottom:1px solid var(--paper-2);} .aa-adm b{font-size:13.5px;} .aa-adm span{grid-column:1;font-size:12px;color:var(--muted);} .aa-adm em{grid-row:1/3;grid-column:2;align-self:center;font-style:normal;font-size:12px;color:var(--ink-3);} .aa-adm em.idle{color:var(--flare,#d2453a);font-weight:700;}
  .aa-flag{display:inline-block;margin-top:4px;font-size:11.5px;font-weight:700;color:#b3261e;background:var(--tint-red,#fde8e6);border-radius:999px;padding:2px 9px;}
  .aa-none{font-size:13px;color:var(--muted);margin:4px 0;}
  .aa-req{margin-top:12px;border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;background:#fff;} .aa-req.done{border-color:#bfe3cc;background:var(--tint-green,#e7f5ec);} .aa-req.blocked,.aa-req.cancelled{background:var(--paper);}
  .aa-rh{font-size:13px;font-weight:800;margin-bottom:8px;} .aa-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px;}
  .aa-steps li{position:relative;padding-left:20px;font-size:12.5px;color:var(--muted);} .aa-steps li::before{content:"";position:absolute;left:2px;top:4px;width:9px;height:9px;border-radius:50%;border:2px solid var(--line-soft);background:#fff;}
  .aa-steps li.ok{color:var(--ink-2);} .aa-steps li.ok::before{background:var(--green-deep,#1d7c4d);border-color:var(--green-deep,#1d7c4d);} .aa-steps li.now{color:var(--ink);} .aa-steps li.now::before{border-color:var(--periwinkle-deep);box-shadow:0 0 0 3px var(--tint-peri);} .aa-steps li.bad::before{background:var(--flare,#d2453a);border-color:var(--flare,#d2453a);}
  .aa-steps b{display:block;font-weight:700;color:inherit;} .aa-steps span{display:block;font-size:11.5px;color:var(--muted);}
  .aa-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;} .aa-acts .ghost{background:#fff;color:var(--ink-2);}
  .aa-scrim{position:fixed;inset:0;background:rgba(20,22,45,.35);z-index:1800;display:grid;place-items:start center;padding:7vh 16px;overflow:auto;}
  .aa-modal{background:#fff;border-radius:16px;width:min(500px,100%);padding:18px 22px;box-shadow:0 24px 60px rgba(20,22,45,.3);display:flex;flex-direction:column;gap:12px;font-family:var(--sans);}
  .aa-mh{display:flex;justify-content:space-between;align-items:center;gap:10px;} .aa-mh b{font-family:var(--serif);font-weight:500;font-size:21px;} .aa-x{border:0;background:none;font-size:24px;color:var(--muted);cursor:pointer;line-height:1;}
  .aa-sub{margin:0;font-size:13px;color:var(--text-soft);line-height:1.5;}
  .aa-f{display:flex;flex-direction:column;gap:6px;} .aa-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .aa-f small{font-size:11.5px;color:var(--muted);}
  .aa-f input:not([type=radio]),.aa-f select,.aa-f textarea{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink);width:100%;}
  .aa-r{display:flex;align-items:center;gap:8px;font-size:13.5px;} .aa-new{display:grid;grid-template-columns:1fr 1fr;gap:8px;} .aa-new[hidden]{display:none;}
  .aa-err{margin:0;min-height:1em;font-size:12.5px;font-weight:700;color:#b3261e;}
  .aa-foot{display:flex;justify-content:flex-end;gap:8px;} .aa-btn{font:inherit;font-size:13.5px;font-weight:700;border:0;border-radius:10px;padding:9px 16px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;} .aa-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);}`;
  const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st);
  return {admins,health,warnHTML,blockHTML,recover,act,wire,daysAgo};
})();
