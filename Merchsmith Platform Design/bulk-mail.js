/* bulk-mail.js · MSBULK — the bulk message composer from the Orders table, shared so Finance (Customer / Supplier invoices)
   uses the same flow: one editable message per recipient, Send by Email (From, To, Cc with suggestions, Subject, saved replies,
   Save as a saved reply, Send me a copy) or Platform chat (posted in each order's customer / supplier comments).
   API: MSBULK.compose(c) · c = {title,intro,empty,skipped,from,groups:[{title,sub,text,em:{to,cc,sug,subject},ctx}],send(G,via,copy),done(G,via)}
        helpers: logOrder, postCmt, notify, toast, meN, meP, firstN, custPerson, custUsers, amSug, supList, supTo, viaLog, viaTxt, addr, emailsIn
   Orders table (orders-table.js) uses MSBULK.compose when this file is loaded. */
window.MSBULK=window.MSBULK||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  if(!window.MSREPLIES&&!document.querySelector('script[src*="saved-replies.js"]')){ const s=document.createElement('script'); s.src='saved-replies.js?v=1'; document.head.appendChild(s); }
  const nowISO=()=>new Date().toISOString();
  function logOrder(o,t,who,lineIdx){ const A=J('ms-order-ops',{}), x=A[o.id]=A[o.id]||{};
    if(!x.activity){ x.activity=[]; if(x.v!==2) x.activity.push({at:o.placedAt||o.placed,who:o.placedBy||'Customer',t:'Order placed',role:'customer'}); }
    x.activity.unshift({at:nowISO(),who,t,role:'dist'}); (lineIdx||[]).forEach(i=>{ if(x.lines&&x.lines[i]) x.lines[i].contacted=nowISO(); });
    try{ localStorage.setItem('ms-order-ops',JSON.stringify(A)); }catch(e){} }
  function postCmt(oid,aud,text,who){ const A=J('ms-order-comments',{}); A[oid]=A[oid]||{}; (A[oid].order=A[oid].order||[]).push({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:nowISO(),who,role:'distributor',aud,text});
    try{ localStorage.setItem('ms-order-comments',JSON.stringify(A)); }catch(e){} }
  const notify=(to,title,body,href)=>{ try{ if(window.MSNOTIF&&MSNOTIF.push) MSNOTIF.push(to,{ev:'chat',title,body:String(body||'').slice(0,140),href}); }catch(e){} };
  function oxToast(msg,undo){ let t=document.querySelector('.ox-toast'); if(!t){ t=document.createElement('div'); t.className='ox-toast'; document.body.appendChild(t); }
    t.innerHTML=esc(msg)+(undo?' <button type="button">Undo</button>':''); if(undo) t.querySelector('button').onclick=()=>{ undo(); t.classList.remove('on'); };
    t.classList.add('on'); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'),undo?5000:2800); }
  /* message composer: one editable message per recipient. Email: From, To, Cc (with suggestions), Subject, saved replies,
     Save as a saved reply, Send me a copy. Platform chat: the message is posted in each order's supplier / customer comments.
     Group: {title,sub,text,em:{to:[{n,email}],cc:[{n,email}],sug:[{n,email,why}],subject},ctx:{first,company,project,neededBy}} */
  const addr=p=>p.n&&p.n!==p.email?p.n+' <'+p.email+'>':p.email;
  const emailsIn=v=>(String(v||'').match(/[^\s<>,;"]+@[^\s<>,;"]+\.[a-z]{2,}/gi)||[]);
  const CLIP='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>';
  function compose(c){ const w=document.createElement('div'); w.className='ox-cscrim'; const me0=c.from||{}, R=window.MSREPLIES;
    const replies=()=>R?R.all():[];
    const repSel=i=>R?`<select class="ox-crep" data-crep="${i}" aria-label="Insert a saved reply"><option value="">Saved replies…</option>${['team','mine'].map(sc=>{ const L=replies().filter(x=>x.scope===sc); return L.length?`<optgroup label="${sc==='team'?'Team replies':'Your replies'}">${L.map(x=>`<option value="${esc(x.scope+':'+x.id)}">${esc(x.name)}</option>`).join('')}</optgroup>`:''; }).join('')}</select>`:'';
    w.innerHTML=`<div class="ox-cm wide" role="dialog" aria-modal="true" aria-label="${esc(c.title)}"><div class="ox-cmh"><b>${esc(c.title)}</b><button type="button" class="ox-cmx" data-cx aria-label="Close">×</button></div>
      <div class="ox-cmb">${c.groups.length?`<p class="ox-cmi">${esc(c.intro)}</p><div class="ox-cmrow"><label class="ox-cmv"><span>Send by</span><select data-cvia><option value="email">Email</option><option value="chat">Platform chat · shows in each order’s comments</option></select></label>
        <span class="ox-emo ox-from">From <b>${esc(addr(me0))}</b></span><label class="ox-emo ox-cmc sm"><input type="checkbox" data-cme><span>Send me a copy</span></label></div>`:`<p class="ox-cmi">${esc(c.empty)}</p>`}
      ${c.groups.map((g,i)=>`<section class="ox-cg" data-gi="${i}"><label class="ox-cgh"><input type="checkbox" data-cg="${i}" checked><span><b>${esc(g.title)}</b><small>${esc(g.sub||'')}</small></span></label>
        <div class="ox-emo ox-ef"><label><span>To</span><input type="text" data-cto value="${esc((g.em.to||[]).map(addr).join(', '))}" placeholder="name@company.com"></label>
          <label><span>Cc</span><input type="text" data-ccc value="${esc((g.em.cc||[]).map(addr).join(', '))}" placeholder="Add people to copy in"></label>
          ${(g.em.sug||[]).length?`<div class="ox-csug"><span>Add to Cc:</span>${g.em.sug.map((p,k)=>`<button type="button" data-csug="${k}" title="${esc(p.email)}">+ ${esc(p.n)}${p.why&&!String(p.n).toLowerCase().includes(String(p.why).toLowerCase())?` <em>${esc(p.why)}</em>`:''}</button>`).join('')}</div>`:''}
          <label><span>Subject</span><input type="text" data-csub value="${esc(g.em.subject||'')}"></label></div>
        <textarea rows="${Math.min(14,g.text.split('\n').length+1)}" data-ct="${i}" aria-label="Message to ${esc(g.title)}">${esc(g.text)}</textarea><div class="ox-catt ox-emo" data-catt="${i}"></div>
        <div class="ox-ctools"><label class="ox-lkb ox-cattb ox-emo">${CLIP}Attach file<input type="file" multiple hidden data-cfile="${i}"></label>${repSel(i)}<button type="button" class="ox-lkb" data-csave="${i}">Save as a saved reply</button><span class="ox-cerr" data-cerr></span></div></section>`).join('')}
      ${c.skipped&&c.skipped.length?`<div class="ox-cskip"><b>Not included</b>${c.skipped.map(z=>`<span>${esc(z)}</span>`).join('')}</div>`:''}</div>
      <div class="ox-cmf"><button type="button" class="ox-cb" data-cx>${c.groups.length?'Cancel':'Close'}</button>${c.groups.length?`<button type="button" class="ox-cb go" data-csend>Send ${c.groups.length} message${c.groups.length>1?'s':''}</button>`:''}</div></div>`;
    document.body.appendChild(w); const close=()=>{ w.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.querySelectorAll('[data-cx]').forEach(b=>b.onclick=close);
    const sb=w.querySelector('[data-csend]'), via=()=>{ const v=w.querySelector('[data-cvia]'); return v?v.value:'email'; };
    const mode=()=>{ w.classList.toggle('chat',via()==='chat'); }; const vs=w.querySelector('[data-cvia]'); if(vs) vs.onchange=mode; mode();
    const sec=i=>w.querySelector('[data-gi="'+i+'"]');
    // attachments per message: pre-attached by the caller (g.attach: names or {name,file}) plus any added here; removable
    const ATT=c.groups.map(g=>(g.attach||[]).map(a=>typeof a==='string'?{name:a}:a));
    const drawAtt=i=>{ const box=w.querySelector('[data-catt="'+i+'"]'); if(!box) return; box.innerHTML=ATT[i].map((a,k)=>`<span>${CLIP}${esc(a.name)}${a.size?' <em>'+(a.size>1048576?(a.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(a.size/1024))+' KB')+'</em>':''}<button type="button" data-catrm="${k}" aria-label="Remove ${esc(a.name)}">×</button></span>`).join('');
      box.querySelectorAll('[data-catrm]').forEach(b=>b.onclick=()=>{ ATT[i].splice(+b.dataset.catrm,1); drawAtt(i); }); };
    c.groups.forEach((g,i)=>drawAtt(i));
    w.querySelectorAll('[data-cfile]').forEach(inp=>inp.onchange=()=>{ const i=+inp.dataset.cfile; [...inp.files].forEach(f=>{ if(f.size>20*1048576){ const er=sec(i).querySelector('[data-cerr]'); if(er) er.textContent=f.name+' is over 20 MB'; return; } if(!ATT[i].some(a=>a.name===f.name)) ATT[i].push({name:f.name,size:f.size}); }); inp.value=''; drawAtt(i); });
    w.querySelectorAll('[data-cg]').forEach(x=>x.onchange=()=>{ x.closest('.ox-cg').classList.toggle('off',!x.checked); const n=w.querySelectorAll('[data-cg]:checked').length; sb.disabled=!n; sb.textContent=n?'Send '+n+' message'+(n>1?'s':''):'Nothing selected'; });
    w.querySelectorAll('[data-csug]').forEach(b=>b.onclick=()=>{ const g=c.groups[+b.closest('[data-gi]').dataset.gi], p=g.em.sug[+b.dataset.csug], cc=b.closest('.ox-ef').querySelector('[data-ccc]');
      if(!emailsIn(cc.value).map(e=>e.toLowerCase()).includes(p.email.toLowerCase())) cc.value=(cc.value.trim()?cc.value.trim().replace(/,\s*$/,'')+', ':'')+addr(p); b.remove(); });
    // saved replies: filled with this message's details and inserted where the cursor is; a reply with a subject also sets the subject
    const onRep=s0=>{ s0.onchange=()=>{ if(!s0.value) return; const k=s0.value.indexOf(':'), sc=s0.value.slice(0,k), id=s0.value.slice(k+1), rp=replies().find(x=>x.scope===sc&&String(x.id)===id); s0.value=''; if(!rp) return;
      const i=+s0.dataset.crep, g=c.groups[i], ta=w.querySelector('[data-ct="'+i+'"]'), a=ta.selectionStart==null?ta.value.length:ta.selectionStart, b2=ta.selectionEnd==null?a:ta.selectionEnd;
      // keep the inserted reply on its own lines
      const pre=ta.value.slice(0,a), post=ta.value.slice(b2), txt=(pre&&!/\n\n$/.test(pre)?(/\n$/.test(pre)?'\n':'\n\n'):'')+R.fill(rp.body,g.ctx||{})+(post&&!/^\n/.test(post)?'\n\n':'');
      ta.value=ta.value.slice(0,a)+txt+ta.value.slice(b2); ta.focus(); ta.setSelectionRange(a+txt.length,a+txt.length); ta.rows=Math.min(18,ta.value.split('\n').length+1);
      if(rp.subject){ const su=sec(i).querySelector('[data-csub]'); if(su) su.value=R.fill(rp.subject,g.ctx||{}); } }; };
    w.querySelectorAll('[data-crep]').forEach(onRep);
    w.querySelectorAll('[data-csave]').forEach(b=>b.onclick=()=>{ if(!R) return; const i=+b.dataset.csave, ta=w.querySelector('[data-ct="'+i+'"]'), su=sec(i).querySelector('[data-csub]'), t=b.parentNode;
      if(t.querySelector('.ox-csv')) return; const f=document.createElement('span'); f.className='ox-csv'; f.innerHTML='<input type="text" placeholder="Name this reply" maxlength="50" aria-label="Name this reply"><button type="button" class="ox-vbtn go">Save</button><button type="button" class="ox-lkb">Cancel</button>'; t.appendChild(f);
      const inp=f.querySelector('input'); inp.value=su&&su.value?su.value:''; inp.focus(); inp.select();
      const ok=()=>{ const n=inp.value.trim(); if(!n){ inp.focus(); return; } R.saveMine(R.mine().concat({id:'r'+Date.now().toString(36),name:n,body:ta.value,subject:su?su.value:''})); f.remove();
        w.querySelectorAll('[data-crep]').forEach(x=>{ const d=document.createElement('div'); d.innerHTML=repSel(+x.dataset.crep); const nx=d.firstElementChild; x.replaceWith(nx); onRep(nx); }); oxToast('Saved to your replies'); };
      f.querySelector('.go').onclick=ok; f.querySelector('.ox-lkb').onclick=()=>f.remove(); inp.onkeydown=e=>{ if(e.key==='Enter') ok(); }; });
    if(sb) sb.onclick=()=>{ const v=via(); let bad=false;
      const G=c.groups.map((g,i)=>{ const S0=sec(i), on=S0.querySelector('[data-cg]').checked, text=S0.querySelector('[data-ct="'+i+'"]').value.trim();
        const to=S0.querySelector('[data-cto]').value.trim(), cc=S0.querySelector('[data-ccc]').value.trim(), subject=S0.querySelector('[data-csub]').value.trim(), er=S0.querySelector('[data-cerr]'); er.textContent='';
        if(on&&v==='email'&&!emailsIn(to).length){ er.textContent='Add an email address to send to'; S0.querySelector('[data-cto]').classList.add('bad'); bad=true; }
        if(on&&!text){ er.textContent='Write a message'; bad=true; }
        return Object.assign({},g,{on,text,to,cc,subject,attach:ATT[i]}); }).filter(g=>g.on&&g.text);
      if(bad||!G.length) return; const copy=!!(w.querySelector('[data-cme]')||{}).checked; c.send(G,v,copy); close(); oxToast(c.done(G,v)+(v==='email'&&copy?' · a copy is in your inbox':'')); };
    const f=w.querySelector('textarea,select'); if(f) setTimeout(()=>f.focus(),30); }
  const meN=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||(()=>{ try{ return (window.MSChat&&MSChat.me&&MSChat.me().name)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } })();
    const viaTxt=v=>v==='chat'?'chat':'email', firstN=n=>String(n||'').trim().split(/\s+/)[0]||'there';
    // who the emails go to: suppliers as on the order page (assigned contact per product, else the supplier's order contact); customers from their organisation
    const D0=()=>window.ORG_DATA||{}, slugE=n=>String(n||'').toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/\s+/g,'.');
    const meP=()=>{ const n=meN(), u=(D0().mojoTeams||[]).flatMap(t=>t.users||[]).find(x=>x.n===n); return {n,email:(u&&u.email)||slugE(n)+'@mojopromotions.co.uk'}; };
    function supList(sp){ const a=J('ms-sup-contacts',{}); if(a&&a[sp]&&a[sp].length) return a[sp];
      const slug=String(sp||'supplier').toLowerCase().replace(/[^a-z0-9]+/g,''), dm=slug+'.co.uk', O=(D0().suppliers||[]).find(q=>q.name===sp), main=O&&O.contactName;
      const first=['Tom','Priya','Sam','Aisha','Ben','Hannah'][slug.length%6], last=['Reed','Shah','Carter','Khan','Walsh','Moore'][slug.charCodeAt(0)%6];
      return [{n:main||first+' '+last,role:'Account manager',email:(O&&O.contactEmail)||first.toLowerCase()+'@'+dm},{n:'Samples desk',role:'Samples',email:'samples@'+dm},{n:'Sales team',role:'Sales',email:'sales@'+dm}]; }
    const supTo=(name,sp)=>{ const A=(J('ms-pm-supcontact',{})[name]||{})[sp]; if(A&&A.email) return A; const m=J('ms-sup-order-default',{}), L=supList(sp); return L.find(c=>c.email===m[sp])||L.find(c=>/account|sales/i.test(c.role||''))||L[0]; };
    const custOrg=(cid,name)=>(D0().customers||[]).find(c=>c.id===cid)||(D0().customers||[]).find(c=>c.name===name)||null;
    const custUsers=(cid,name)=>{ const c=custOrg(cid,name); return c?(c.teams||[]).flatMap(t=>t.users||[]).filter(u=>u.email&&u.status!=='deactivated'):[]; };
    const custPerson=(cid,cname,n)=>{ const U=custUsers(cid,cname), u=U.find(x=>x.n===n), dom=(U.find(x=>/@/.test(x.email))||{email:'@'+String(cname||cid||'customer').toLowerCase().replace(/[^a-z0-9]+/g,'')+'.co.uk'}).email.split('@')[1];
      return {n:n||cname,email:(u&&u.email)||slugE(n||'accounts')+'@'+dom,u}; };
    const amSug=cid=>{ const a=window.MSAM&&MSAM.get?MSAM.get(cid):null; return a&&a.email&&a.n!==meN()?[{n:a.n,email:a.email,why:'Account manager'}]:[]; };
    const viaLog=(g,v)=>v==='chat'?'chat':'email to '+emailsIn(g.to).join(', ')+(emailsIn(g.cc).length?' (cc '+emailsIn(g.cc).join(', ')+')':'')+((g.attach||[]).length?' with '+g.attach.map(a=>a.name).join(', '):'');
  const css=`
  .ox-catt{display:flex;flex-wrap:wrap;gap:6px;} .ox-catt:empty{display:none;} .ox-catt em{font-style:normal;font-weight:600;color:var(--muted,#667085);} .ox-catt button{border:0;background:none;font-size:15px;line-height:1;cursor:pointer;color:var(--muted,#667085);padding:0 0 0 2px;} .ox-catt button:hover{color:#b42318;} .ox-cattb{display:inline-flex;align-items:center;gap:5px;cursor:pointer;} .ox-catt span{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;background:#f2f4f7;border:1px solid var(--line-soft,#e4e7ec);border-radius:8px;padding:4px 9px;color:var(--ink-2,#3b3e55);}
  .ox-vacts{display:inline-flex;gap:6px;flex-wrap:wrap;margin-left:auto;} .ox-vbtn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-2,#3b3e55);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:8px;padding:6px 11px;cursor:pointer;white-space:nowrap;}
  .ox-vbtn:hover{border-color:var(--periwinkle,#8b8fe0);color:var(--ink,#1e2033);} .ox-vbtn.go{background:var(--periwinkle-deep,#4b50c0);border-color:transparent;color:#fff;}
  .ox-cscrim{position:fixed;inset:0;background:rgba(20,22,45,.38);z-index:1800;display:grid;place-items:center;padding:16px;}
  .ox-cm{background:#fff;border-radius:16px;width:min(640px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(20,22,45,.3);} .ox-cm.sm{width:min(440px,100%);}
  .ox-cmh{display:flex;justify-content:space-between;align-items:center;padding:16px 20px 8px;} .ox-cmh b{font-family:var(--serif);font-weight:500;font-size:22px;} .ox-cmx{border:0;background:none;font-size:24px;line-height:1;color:var(--muted,#667085);cursor:pointer;}
  .ox-cmb{padding:4px 20px 14px;overflow:auto;display:flex;flex-direction:column;gap:12px;} .ox-cmi{margin:0;font-size:13.5px;color:var(--ink-2,#3b3e55);line-height:1.5;}
  .ox-cmv{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--ink-2,#3b3e55);} .ox-cmv.col{flex-direction:column;align-items:stretch;gap:6px;}
  .ox-cmv select,.ox-cmv input{font:inherit;font-size:14px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink,#1e2033);} .ox-cmv input.bad{border-color:#c0392b;}
  .ox-cmc{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;font-weight:700;cursor:pointer;} .ox-cmc input{margin-top:3px;} .ox-cmc small{display:block;font-weight:500;font-size:12.5px;color:var(--muted,#667085);margin-top:2px;}
  .ox-cg{border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;} .ox-cg.off{opacity:.5;} .ox-cg.off textarea{pointer-events:none;}
  .ox-cgh{display:flex;gap:10px;align-items:flex-start;cursor:pointer;} .ox-cgh input{margin-top:3px;} .ox-cgh span{display:flex;flex-direction:column;} .ox-cgh b{font-size:14px;} .ox-cgh small{font-size:12px;color:var(--muted,#667085);}
  .ox-cg textarea{font:inherit;font-size:13.5px;line-height:1.5;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:10px 12px;resize:vertical;width:100%;box-sizing:border-box;color:var(--ink,#1e2033);} .ox-cg textarea:focus{outline:0;border-color:var(--periwinkle-deep,#4b50c0);}
  .ox-cskip{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--muted,#667085);background:var(--paper,#f6f5f2);border-radius:10px;padding:10px 12px;} .ox-cskip b{color:var(--ink-2,#3b3e55);font-size:12.5px;}
  .ox-cmf{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:1px solid var(--line-soft,#e4e7ec);}
  .ox-cb{font:inherit;font-size:13.5px;font-weight:800;border-radius:10px;padding:9px 16px;cursor:pointer;border:1.5px solid var(--line-soft,#e4e7ec);background:#fff;color:var(--ink,#1e2033);} .ox-cb.go{background:var(--periwinkle-deep,#4b50c0);border-color:transparent;color:#fff;} .ox-cb:disabled{opacity:.5;cursor:default;}
  .ox-cm.wide{width:min(760px,100%);} .ox-cscrim.chat .ox-emo{display:none!important;}
  .ox-cmrow{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;} .ox-from{font-size:13px;color:var(--ink-2,#3b3e55);} .ox-from b{font-weight:700;} .ox-cmc.sm{font-size:13px;font-weight:600;align-items:center;margin-left:auto;} .ox-cmc.sm input{margin:0;}
  .ox-ef{display:flex;flex-direction:column;gap:6px;} .ox-ef label{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--ink-3,#5b5f77);}
  .ox-ef input{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:8px 10px;background:#fff;color:var(--ink,#1e2033);min-width:0;} .ox-ef input:focus{outline:0;border-color:var(--periwinkle-deep,#4b50c0);} .ox-ef input.bad{border-color:#c0392b;}
  .ox-csug{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:72px;font-size:12px;color:var(--muted,#667085);} .ox-csug button{font:inherit;font-size:12px;font-weight:700;border:1px dashed var(--line-soft,#d0d5dd);background:#fff;border-radius:999px;padding:3px 10px;cursor:pointer;color:var(--ink-2,#3b3e55);} .ox-csug button:hover{border-color:var(--periwinkle-deep,#4b50c0);color:var(--periwinkle-deep,#4b50c0);} .ox-csug em{font-style:normal;font-weight:500;color:var(--muted,#667085);}
  .ox-ctools{display:flex;align-items:center;gap:12px;flex-wrap:wrap;} .ox-crep{font:inherit;font-size:12.5px;font-weight:700;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:6px 9px;background:#fff;color:var(--ink-2,#3b3e55);cursor:pointer;max-width:240px;}
  .ox-lkb{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep,#4b50c0);cursor:pointer;padding:0;} .ox-cerr{font-size:12.5px;font-weight:700;color:#c0392b;margin-left:auto;}
  .ox-csv{display:inline-flex;align-items:center;gap:8px;} .ox-csv input{font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:6px 9px;width:200px;}
  .ox-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2100;pointer-events:none;display:flex;gap:12px;align-items:center;}
  .ox-toast.on{opacity:1;transform:translateX(-50%);pointer-events:auto;} .ox-toast button{border:0;background:none;color:#fff;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer;padding:0;}`;
  if(!document.getElementById('msbulk-css')){ const st=document.createElement('style'); st.id='msbulk-css'; st.textContent=css; document.head.appendChild(st); }
  return {compose,logOrder,postCmt,notify,toast:oxToast,meN,meP,firstN,custOrg,custPerson,custUsers,amSug,supList,supTo,viaLog,viaTxt,addr,emailsIn,esc};
})();
