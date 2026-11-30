/* ============================================================
   ai-prefs.js — where AI is used, and customers' AI choices (Nov 2026)
   Today Merchsmith runs no AI on customer data; visuals, mock-ups and proofs are made by graphic designers.
   FEATURES: own (the distributor declares tools its team uses: AI assistants such as Claude in Chrome;
   call summaries from its phone system) and planned (Merchsmith features not built yet: shown, not switchable).
   1) Distributor Settings › AI features: Admins declare their own AI tools; planned features listed.
   2) Customer Settings › AI in your service: explains where and how AI is used (encouraging, on by default);
      main switch for the company (customer Admins), a switch per use, and "just me" (also in My profile).
      Switching off stops use from then on and asks for AI output already made to be deleted within 30 days.
   Store: 'ms-ai-v1' {features:{id:bool}, cust:{<org>:{org, off:{id}, users:{name}}}, log:[]}
   window.MSAI: FEATURES · on · set · orgOut · featOff · setFeat · userOut · setOrg · setUser · allowed · reason
                optOuts · badge · settingsPanel · custPanel · profileCard
   Build: a browser assistant can't be blocked technically, so honouring choices for 'assistants' is the
   distributor's duty (Distributor Agreement 8.7): show the AI off badge wherever staff see that customer.
   Planned Merchsmith features must check allowed() server-side before any data leaves.
   ============================================================ */
window.MSAI=window.MSAI||(function(){
  const KEY='ms-ai-v1', AI_PAGE='Merchsmith Page.html#p=merchsmith-ai';
  // Today Merchsmith itself runs no AI on customer data, and visuals, mock-ups and proofs are always made by a
  // graphic designer. AI comes in only through tools a distributor chooses to use (declared here), plus
  // features Merchsmith may add later (planned: shown, never switchable until built).
  const FEATURES=[
    {id:'assistants', name:'AI assistants your team uses', desc:'Browser assistants such as Claude in Chrome that help your team draft messages, summarise threads and research products while working in Merchsmith.', data:'Whatever is on screen when it’s used', check:'Your team checks everything before it reaches a customer', def:false, own:true,
      cwhere:'Behind the scenes, when your account team works on your account and projects (for example with Claude in Chrome).', chow:'Faster replies, clear summaries of long email threads, and quicker product research for your briefs.', cdata:'What’s on your account manager’s screen when they use it, such as your messages and project details.', ccheck:'Your account manager checks and edits everything before it reaches you. Nothing is sent automatically.'},
    {id:'summaries', name:'Call summaries from your phone system', desc:'Your phone provider summarises recorded calls in Calls.', data:'Call recordings and transcripts', check:'Notes for your team only; nothing is sent automatically', def:true, own:true,
      cwhere:'In your account manager’s notes after a recorded call.', chow:'Nothing you ask for on a call gets missed, and anyone covering for your account manager is up to speed straight away.', cdata:'Recordings and transcripts of your calls with the team (you’re always told when a call is recorded).', ccheck:'Notes for the team only. They’re never sent to you or anyone else automatically.'},
    {id:'suggest', name:'Product suggestions and search', desc:'Suggests products for a brief or enquiry.', data:'Brief text; names removed where possible', check:'Your team chooses what to propose', planned:true},
    {id:'drafts', name:'Reply drafts', desc:'Drafts replies to enquiries.', data:'Contact name, company, enquiry text', check:'Every draft is edited or approved before sending', planned:true},
    {id:'productdata', name:'Product data checks', desc:'Flags missing or inconsistent supplier data.', data:'No customer data', check:'Merchsmith reviews before publishing', planned:true, merchsmith:true}];
  const J=()=>{ try{ return Object.assign({features:{},cust:{},log:[]},JSON.parse(localStorage.getItem(KEY)||'null')||{}); }catch(e){ return {features:{},cust:{},log:[]}; } };
  const P=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const me=()=>{ try{ return (window.MSID&&MSID.get&&MSID.get())||{who:'Jess Doyle',role:'Account Admin'}; }catch(e){ return {who:'Jess Doyle',role:'Account Admin'}; } };
  const role=()=>(window.MSID&&MSID.current?MSID.current():'distributor');
  const isAdmin=()=>role()==='admin'||/admin|owner/i.test(me().role||'');
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fd=d=>{ try{ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }catch(e){ return ''; } };
  const log=(o,t)=>{ o.log=[{at:new Date().toISOString(),by:me().who,t}].concat(o.log||[]).slice(0,100); };
  const F=id=>FEATURES.find(f=>f.id===id);
  const on=id=>{ const f=F(id); if(!f||f.planned) return false; const v=J().features[id]; return v==null?f.def:!!v; };
  function set(id,v){ const o=J(), f=F(id); if(!f||f.planned) return; o.features[id]=!!v; log(o,(v?'Switched on: ':'Switched off: ')+f.name+'.'); P(o); }
  const rec=(o,org)=>(o.cust[org]=o.cust[org]||{org:null,users:{}});
  const orgOut=org=>{ const r=J().cust[org]; return r&&r.org?r.org:null; };
  const featOff=(org,id)=>{ const r=J().cust[org]; return r&&r.off&&r.off[id]?r.off[id]:null; };
  function setFeat(org,id,offv){ const o=J(), r=rec(o,org); r.off=r.off||{}; if(offv) r.off[id]={at:new Date().toISOString(),by:me().who}; else delete r.off[id]; log(o,org+(offv?': switched off ':': switched on ')+(F(id)||{}).name+'.'); P(o); }
  const userOut=(org,name)=>{ const r=J().cust[org]; return r&&r.users&&r.users[name]?r.users[name]:null; };
  function setOrg(org,v){ const o=J(), r=rec(o,org); r.org=v?{at:new Date().toISOString(),by:me().who,purgeBy:new Date(Date.now()+30*864e5).toISOString()}:null; log(o,org+(v?': company opted out of AI.':': company opted back in to AI.')); P(o); }
  function setUser(org,name,v){ const o=J(), r=rec(o,org); if(v) r.users[name]={at:new Date().toISOString(),purgeBy:new Date(Date.now()+30*864e5).toISOString()}; else delete r.users[name]; log(o,name+' ('+org+')'+(v?' opted out of AI.':' opted back in to AI.')); P(o); }
  // may this feature use data about this company / person?
  const allowed=(id,ctx)=>{ ctx=ctx||{}; if(!on(id)) return false; if(ctx.org&&orgOut(ctx.org)) return false; if(ctx.org&&featOff(ctx.org,id)) return false; if(ctx.org&&ctx.person&&userOut(ctx.org,ctx.person)) return false; return true; };
  const reason=(id,ctx)=>{ ctx=ctx||{}; if(!on(id)) return (F(id)||{}).name+' is switched off in Settings › AI features.'; if(ctx.org&&orgOut(ctx.org)) return ctx.org+' has opted out of AI, so their data isn’t used.'; if(ctx.org&&featOff(ctx.org,id)) return ctx.org+' has switched off '+(F(id)||{}).name.toLowerCase()+'.'; if(ctx.org&&ctx.person&&userOut(ctx.org,ctx.person)) return ctx.person+' has opted out of AI, so their data isn’t used.'; return ''; };
  const optOuts=()=>{ const o=J(), L=[]; Object.entries(o.cust||{}).forEach(([org,r])=>{ if(r.org) L.push({org,who:'Whole company',at:r.org.at,by:r.org.by}); else Object.entries(r.off||{}).forEach(([id,x])=>L.push({org,who:'Switched off: '+((F(id)||{}).name||id),at:x.at,by:x.by})); Object.entries(r.users||{}).forEach(([n,u])=>L.push({org,who:n,at:u.at})); }); return L.sort((a,b)=>new Date(b.at)-new Date(a.at)); };
  const badge=org=>{ const r=J().cust[org]; if(!r) return ''; if(r.org) return '<span class="ai-badge" title="This customer has switched AI off: don’t use AI tools with their data">AI off</span>'; const f=Object.keys(r.off||{}).length; if(f) return `<span class="ai-badge" title="${f} AI feature${f===1?'':'s'} switched off by the customer">AI: ${f} feature${f===1?'':'s'} off</span>`; const n=Object.keys(r.users||{}).length; return n?`<span class="ai-badge" title="${n} ${n===1?'person has':'people have'} opted out of AI">AI: ${n} opted out</span>`:''; };

  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  .ai-badge{display:inline-flex;align-items:center;font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;background:#efe9fb;color:#5b3fa8;border-radius:999px;padding:2px 9px;white-space:nowrap;}
  .ai-card{background:#fff;border:1px solid var(--line-soft);border-radius:16px;padding:22px 24px;margin-top:16px;}
  .ai-card h2{font-family:var(--serif);font-weight:500;font-size:21px;margin:0 0 4px;} .ai-card .ai-sub{font-size:13.5px;color:var(--ink-2);line-height:1.6;margin:0 0 14px;max-width:78ch;}
  .ai-row{display:flex;align-items:flex-start;gap:14px;padding:13px 0;border-top:1px solid var(--paper-2,#f0efe9);} .ai-row:first-of-type{border-top:0;}
  .ai-row>div{flex:1;min-width:0;} .ai-row b{display:block;font-size:14px;} .ai-row span{display:block;font-size:12.5px;color:var(--ink-3,#6b6b72);line-height:1.5;margin-top:2px;}
  .ai-row small{display:block;font-size:12px;color:var(--muted,#8a8a90);margin-top:3px;}
  .ai-sw{position:relative;width:40px;height:23px;border-radius:999px;background:var(--line-soft,#ddd);border:0;cursor:pointer;flex:none;margin-top:2px;}
  .ai-sw::after{content:"";position:absolute;top:3px;left:3px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:left .15s;}
  .ai-sw[aria-checked="true"]{background:var(--periwinkle-deep,#4b4fb8);} .ai-sw[aria-checked="true"]::after{left:20px;} .ai-sw:disabled{opacity:.5;cursor:not-allowed;}
  .ai-tag{font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:var(--muted,#8a8a90);background:var(--paper,#f7f6f2);border-radius:999px;padding:3px 9px;white-space:nowrap;margin-top:2px;}
  .ai-note{font-size:12.5px;color:var(--ink-3,#6b6b72);background:var(--paper,#f7f6f2);border-radius:12px;padding:10px 13px;margin:12px 0 0;line-height:1.55;}
  .ai-out{background:#efe9fb;color:#3f2a80;} .ai-tbl{width:100%;border-collapse:collapse;font-size:13px;} .ai-tbl th{text-align:left;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#8a8a90);padding:8px 10px;border-bottom:1px solid var(--line-soft,#ddd);} .ai-tbl td{padding:9px 10px;border-bottom:1px solid var(--paper-2,#f0efe9);}
  .ai-card a{color:var(--periwinkle-deep,#4b4fb8);font-weight:700;}
  .ai-pr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 6px;} @media(max-width:760px){.ai-pr{grid-template-columns:1fr;}}
  .ai-pr>div{background:var(--paper,#f7f6f2);border-radius:12px;padding:12px 14px;} .ai-pr b{display:block;font-size:13.5px;margin-bottom:3px;} .ai-pr span{font-size:12.5px;color:var(--ink-3,#6b6b72);line-height:1.5;}
  .ai-main{border:1.5px solid var(--line-soft,#ddd);border-radius:14px;padding:14px 16px;margin:12px 0 4px;} .ai-main b{font-size:15px;}
  .ai-h3{font-family:var(--serif);font-weight:500;font-size:18px;margin:20px 0 8px;}
  .ai-feat{border:1px solid var(--line-soft,#ddd);border-radius:14px;padding:14px 16px;margin-top:10px;} .ai-feat.off{background:var(--paper,#f7f6f2);} .ai-feat.off dl{opacity:.75;}
  .ai-fh{display:flex;align-items:center;justify-content:space-between;gap:12px;} .ai-fh b{font-size:14.5px;}
  .ai-feat dl{display:grid;grid-template-columns:150px minmax(0,1fr);gap:5px 14px;margin:10px 0 0;font-size:13px;line-height:1.5;} @media(max-width:620px){.ai-feat dl{grid-template-columns:1fr;gap:2px;}.ai-feat dd{margin-bottom:6px;}}
  .ai-feat dt{color:var(--muted,#8a8a90);font-weight:700;} .ai-feat dd{margin:0;color:var(--ink-2);} .ai-feat small{display:block;font-size:12px;color:var(--muted);margin-top:8px;}`; document.head.appendChild(s); }
  const toast=t=>{ try{ if(window.MSPEOPLE&&MSPEOPLE.toast) return MSPEOPLE.toast(t); }catch(e){} const el=document.getElementById('toast'); if(el){ el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),1400); } };
  const sw=(attr,v,dis,label)=>`<button type="button" class="ai-sw" role="switch" ${attr} aria-checked="${!!v}" aria-label="${esc(label)}"${dis?' disabled':''}></button>`;

  /* Distributor Settings › AI features */
  function settingsPanel(el){ if(!el) return; style(); const adm=isAdmin();
    const draw=()=>{ const L=optOuts(), A=on('assistants');
      el.innerHTML=`<div class="ai-card" style="margin-top:0"><h2>AI features</h2>
        <p class="ai-sub">Merchsmith doesn’t run AI on your customers’ data today, and visuals, mock-ups and proofs are made by your designers. Tell your customers here about AI tools your own team uses, so their settings explain exactly where and how AI helps them. <a href="${AI_PAGE}">How Merchsmith uses AI ›</a>${adm?'':'<br><b>Only Admins can change these.</b>'}</p>
        <h3 class="ai-h3" style="margin-top:6px">AI tools your team uses</h3>
        ${FEATURES.filter(f=>f.own).map(f=>`<div class="ai-row"><div><b>${esc(f.name)}</b><span>${esc(f.desc)}</span><small>Uses: ${esc(f.data)} · ${esc(f.check)}</small></div>${sw('data-aif="'+f.id+'"',on(f.id),!adm,f.name)}</div>`).join('')}
        ${A?`<div class="ai-note"><b>Using AI assistants such as Claude in Chrome</b> (Distributor Agreement, clause 8.7). They’re your tools, so: use a business plan whose terms stop your data being used to train AI; mention them in your Privacy notice; check everything before it reaches a customer; and don’t use them with the data of customers who have switched AI off. Those customers are marked <span class="ai-badge">AI off</span> in Organisations and on their calls.</div>`:''}
        <h3 class="ai-h3">Planned Merchsmith features</h3>
        ${FEATURES.filter(f=>f.planned).map(f=>`<div class="ai-row"><div><b>${esc(f.name)}</b><span>${esc(f.desc)}</span><small>Uses: ${esc(f.data)} · ${esc(f.check)}</small></div><span class="ai-tag">Planned</span></div>`).join('')}
        <p class="ai-note">Each planned feature will start switched off, with notice before it’s available. Customers can switch AI off in their settings, for single uses, their whole company or just themselves.</p></div>
      <div class="ai-card"><h2>Customers who have switched AI off</h2>${L.length?`<table class="ai-tbl"><thead><tr><th>Customer</th><th>Who</th><th>Since</th></tr></thead><tbody>${L.map(x=>`<tr><td><b>${esc(x.org)}</b></td><td>${esc(x.who)}${x.by&&x.who==='Whole company'?' <small style="color:var(--muted)">(by '+esc(x.by)+')</small>':''}</td><td>${esc(fd(x.at))}</td></tr>`).join('')}</tbody></table>`:'<p class="ai-sub" style="margin:0">Every customer is happy for AI to be used.</p>'}</div>`;
      el.querySelectorAll('[data-aif]').forEach(b=>b.onclick=()=>{ if(!adm) return; const v=b.getAttribute('aria-checked')!=='true'; set(b.dataset.aif,v); toast(); draw(); }); };
    draw(); }

  /* Customer Settings › AI in your service: explains where and how AI is used, with the switches.
     Written to encourage use: AI is on by default, every use is explained, and the customer stays in control. */
  function custPanel(el,opt){ if(!el) return; style(); const org=(opt&&opt.org)||'Citrix', dist=(opt&&opt.dist)||'Mojo Promotions', isCust=role()==='customer', adm=isCust&&isAdmin(), name=me().who;
    const draw=()=>{ const o=orgOut(org), u=userOut(org,name), aiOn=!o;
      el.innerHTML=`<div class="ai-card"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 style="margin:0">AI in your service</h2><span class="ai-badge" style="background:${aiOn?'var(--tint-green,#e6f4ea)':'var(--paper,#f7f6f2)'};color:${aiOn?'var(--green-deep,#1e6b3a)':'var(--muted)'}">${aiOn?'On':'Off'}</span></div>
        <p class="ai-sub" style="margin-top:8px">${esc(dist)} can use AI to get you answers, summaries and product ideas faster. Below is exactly where it’s used and how. Your visuals, mock-ups and proofs are always made by a graphic designer, not AI, and Merchsmith doesn’t run AI on your data. Three promises apply to all of it:</p>
        <div class="ai-pr">${[['A person checks everything','Nothing AI makes reaches you, or changes a price, proof or delivery date, without your account manager checking it.'],['Your data stays yours','Your artwork, messages and details are never used to train AI models. The AI providers can’t keep or reuse them.'],['You’re in control','Switch any feature off here, or AI as a whole, at any time. Your orders and service carry on as normal.']].map(([h,t])=>`<div><b>${h}</b><span>${t}</span></div>`).join('')}</div>
        <div class="ai-row ai-main"><div><b>Use AI for ${esc(org)}</b><span>Recommended. Covers everyone at ${esc(org)}. ${aiOn?'':'While it’s off, your account team does these tasks by hand, so replies and research can take a little longer.'}</span>${o?`<small>Switched off ${esc(fd(o.at))} by ${esc(o.by)}. AI output already made from your data is deleted by ${esc(fd(o.purgeBy))}.</small>`:''}${adm?'':'<small><b>'+(isCust?'Only an Admin at '+esc(org)+' can change the company settings.':'Only '+esc(org)+' can change these, in their own settings.')+'</b></small>'}</div>${sw('data-aiorg',aiOn,!adm,'Use AI for '+org)}</div>
        <h3 class="ai-h3">Where AI is used, and how it helps you</h3>
        ${FEATURES.filter(f=>f.own).map(f=>{ const offered=on(f.id), fo=featOff(org,f.id), live=offered&&aiOn&&!fo;
          return `<div class="ai-feat${live?'':' off'}"><div class="ai-fh"><b>${esc(f.name)}</b>${offered?sw('data-aifeat="'+f.id+'"',aiOn&&!fo,!adm||!aiOn,f.name):'<span class="ai-tag">Not used by '+esc(dist)+'</span>'}</div>
            <dl><dt>Where you’ll see it</dt><dd>${esc(f.cwhere)}</dd><dt>How it helps you</dt><dd>${esc(f.chow)}</dd><dt>What it uses</dt><dd>${esc(f.cdata)}</dd><dt>Who checks it</dt><dd>${esc(f.ccheck)}</dd></dl>${fo&&aiOn?`<small>Switched off ${esc(fd(fo.at))} by ${esc(fo.by)}.</small>`:''}</div>`; }).join('')}
        <h3 class="ai-h3">Coming later</h3>
        <p class="ai-sub" style="margin:0 0 4px">Merchsmith plans to add product suggestions and reply drafts. We’ll explain each one here, and tell you, before it starts.</p>
        <h3 class="ai-h3">Just for you</h3>
        <div class="ai-row"><div><b>Use AI with my own data</b><span>Your own messages, calls and details. Leave this on to get the full benefit; switch it off if you’d rather your own data wasn’t used. You can also change this in My profile.</span>${u&&aiOn?`<small>Switched off ${esc(fd(u.at))}.</small>`:''}</div>${sw('data-aime',aiOn&&!u,!aiOn||!isCust,'Use AI with my own data')}</div>
        <p class="ai-note">Merchsmith may later use AI to check suppliers’ product details and sustainability evidence. That would use no data about you. <a href="${AI_PAGE}">Read how Merchsmith uses AI ›</a></p></div>`;
      const a=el.querySelector('[data-aiorg]'); if(a) a.onclick=()=>{ if(!adm) return; setOrg(org,a.getAttribute('aria-checked')==='true'); toast(); draw(); };
      el.querySelectorAll('[data-aifeat]').forEach(b=>b.onclick=()=>{ if(!adm||orgOut(org)) return; setFeat(org,b.dataset.aifeat,b.getAttribute('aria-checked')==='true'); toast(); draw(); });
      const b=el.querySelector('[data-aime]'); if(b) b.onclick=()=>{ if(orgOut(org)||!isCust) return; setUser(org,name,b.getAttribute('aria-checked')==='true'); toast(); draw(); }; };
    draw(); }

  /* My profile › AI in your service (just me) */
  function profileCard(el,opt){ if(!el) return; style(); const org=(opt&&opt.org)||'Citrix', name=me().who;
    const draw=()=>{ const o=orgOut(org), u=userOut(org,name);
      el.innerHTML=`<div class="ai-card" style="margin-top:16px"><h2>AI in your service</h2>
        <p class="ai-sub">AI helps your account team get you answers and product ideas faster. A person always checks the result, and your data is never used to train AI models. <a href="Merchsmith Customer Settings.html#tab=ai">See where and how it’s used ›</a></p>
        <div class="ai-row"><div><b>Use AI with my own data</b><span>Recommended. Your messages, calls and details help us serve you faster. If you switch it off, AI output already made from them is deleted within 30 days.</span>${o?`<small><b>${esc(org)} has switched AI off for everyone</b>, so it’s off for you too.</small>`:u?`<small>Switched off ${esc(fd(u.at))}.</small>`:''}</div>${sw('data-aime',!o&&!u,!!o,'Use AI with my own data')}</div></div>`;
      const b=el.querySelector('[data-aime]'); if(b) b.onclick=()=>{ if(orgOut(org)) return; setUser(org,name,b.getAttribute('aria-checked')==='true'); toast(); draw(); }; };
    draw(); }

  return {FEATURES,on,set,orgOut,featOff,setFeat,userOut,setOrg,setUser,allowed,reason,optOuts,badge,settingsPanel,custPanel,profileCard,AI_PAGE};
})();
