/* ============================================================
   welcome-back.js · MSWELCOME — "Welcome back" sign-in for an existing customer user (Dec 2026)
   When someone who already has a login enquires outside the platform (email, phone, website form), the
   distributor adds the enquiry to a project and uses Send project link on the lead (leads.js welcomeBack).
   Their email opens Merchsmith Customer Welcome Back.html#lead=<leadId>: the same layout as the quick sign-up,
   but a sign-in form instead of creating an account, then straight into the project.
     · active user → Welcome back + sign in (password, keep me signed in, forgot password, not you?)
     · invited, not joined → sent to their invitation (Customer Onboarding) first
     · not on the account → told who to ask; nothing is created
   Reads 'ms-leads-v1' (lead.welcome {to,email,project,msg,from,at}), ORG_DATA customers + 'ms-cust-new', people.js.
   Dec 2026: same process as the quick sign-up. The email (emailHTML, wording from Settings › Emails › Project link
   (existing customer), 'cwelcome') has one button, Open <project>: a private sign-in link (single use, 7 days) that
   confirms their email, so an active user lands on Welcome back, signed in, and presses Open <project> (never on page
   load, as company mail scanners open links). Not them, or the link failed → Sign in another way (the password form).
   No #via=email → the page shows the email (prototype). Expired → Email me a new link.
   Prototype: any password of 8+ characters signs in. With no #lead it shows the newest lead that had a link sent,
   else Citrix’s enquiry from Nina Holt.
   ============================================================ */
window.MSWELCOME=window.MSWELCOME||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
  const PROJ_PAGE='Merchsmith Project - Autumn Giveaways.html', EXP_DAYS=7;
  // wording from Settings › Emails › Project link (existing customer) (emails.js 'cwelcome'; keep CWEL in step with it)
  const CWEL={subject:'{{sender.first}} has added your request to {{project.name}}',body:'Hi {{recipient.first}},\n\nThanks for getting in touch. I’ve added your request to {{project.name}}. Have a look at the ideas, comment on anything you like, and we can take it from there.\n\n{{sender.first}}',cta:'Open {{project.name}}'};
  function cwel(){ const T=(J('ms-email-v1',{})||{}).tpl||{}, x=Object.assign({},CWEL); [(T.merchsmith||{}).cwelcome,(T.mojo||{}).cwelcome].forEach(o=>{ if(o) Object.keys(CWEL).forEach(k=>{ if(o[k]) x[k]=o[k]; }); }); return x; }
  const fillT=(str,v)=>String(str||'').replace(/\{\{\s*([\w.]+)\s*\}\}/g,(m,k)=>v[k]!=null?v[k]:m);
  const tvars=(c,u,from,project)=>({'recipient.first':first(u&&u.n)||'there','recipient.name':(u&&u.n)||'','recipient.org':c?c.name:'','sender.first':first(from),'sender.name':from||'','sender.org':DIST(),'project.name':project||'your project'});
  const fdate=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  /* the email as they receive it · o {u,from (name),title,msg,project,leadId,subject (enquiry),live} */
  function emailHTML(c,o){ o=o||{}; css(); const u=o.u||{}, T=cwel(), V=tvars(c,u,o.from,o.project), C=(c.brand&&c.brand.colours)||{}, logo=c.brand&&(c.brand.logoFull||c.brand.logoSq);
    const cta=esc(fillT(T.cta,V)), href=`Merchsmith Customer Welcome Back.html#lead=${encodeURIComponent(o.leadId||'')}&via=email`;
    return `<div class="ie">
      <div class="ie-hd"><div class="ie-row"><span>From</span><b>${esc(o.from||'')} · ${esc(DIST())}</b></div><div class="ie-row"><span>To</span><b>${esc(u.n||'')}${u.email?' &lt;'+esc(u.email)+'&gt;':''}</b></div><div class="ie-row"><span>Subject</span><b>${esc(fillT(T.subject,V))}</b></div></div>
      <div class="ie-body">
        <div class="ie-brand"><span class="ie-dist">${esc(DIST())}</span>${logo?`<span class="ie-x">×</span><img src="${esc(logo)}" alt="${esc(c.name)}">`:''}</div>
        <p class="ie-msg">${esc(o.msg||'').replace(/\n/g,'<br>')}</p>
        <div class="ie-proj" style="--c1:${esc(C.primary||'var(--periwinkle-deep)')}"><small>Your project</small><b>${esc(o.project||'Your project')}</b><span>${esc(o.subject||'Your enquiry')} · added for ${esc(c.name)}.</span></div>
        <div class="ie-btns">${o.live?`<a class="ie-b pri" href="${href}">${cta}</a>`:`<span class="ie-b pri">${cta}</span>`}</div>
        <div class="ie-am"><span class="ie-av">${esc(ini(o.from))}</span><div><b>${esc(o.from||'')}</b><small>${esc(o.title||'Account Manager')} · ${esc(DIST())}</small></div></div>
      </div></div>`; }
  function css(){ if(document.getElementById('wb-ie-css')) return; const st=document.createElement('style'); st.id='wb-ie-css';
    st.textContent=`.ie{border:1px solid var(--line-soft,#e4e7ec);border-radius:16px;overflow:hidden;background:#fff;font-size:14px;}
    .ie-hd{background:var(--paper,#f6f5f1);padding:10px 16px;display:flex;flex-direction:column;gap:3px;border-bottom:1px solid var(--line-soft,#e4e7ec);}
    .ie-row{display:grid;grid-template-columns:64px 1fr;gap:8px;font-size:12.5px;} .ie-row span{color:var(--muted);} .ie-row b{font-weight:700;color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .ie-body{padding:22px 24px;display:flex;flex-direction:column;gap:16px;max-width:560px;margin:0 auto;}
    .ie-brand{display:flex;align-items:center;gap:10px;font-family:var(--serif);font-size:20px;} .ie-dist{color:var(--periwinkle-deep);} .ie-x{color:var(--muted);font-size:15px;} .ie-brand img{height:26px;width:auto;display:block;}
    .ie-msg{margin:0;line-height:1.6;color:var(--ink-2,#3d3d45);}
    .ie-proj{border:1px solid var(--line-soft,#e4e7ec);border-top:5px solid var(--c1);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;}
    .ie-proj small{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);} .ie-proj b{font-family:var(--serif);font-weight:500;font-size:20px;} .ie-proj span{font-size:13px;color:var(--text-soft);}
    .ie-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
    .ie-b{display:inline-block;text-decoration:none;font-weight:800;font-size:14px;border-radius:10px;padding:11px 18px;} .ie-b.pri{background:var(--periwinkle-deep);color:#fff;} a.ie-b:hover{filter:brightness(1.08);}
    .ie-am{display:flex;align-items:center;gap:10px;} .ie-av{width:36px;height:36px;border-radius:50%;background:var(--periwinkle);color:#fff;display:grid;place-items:center;font-weight:800;font-size:12.5px;} .ie-am b{display:block;font-size:13.5px;} .ie-am small{font-size:12px;color:var(--muted);}
    .su-proto+.ie{max-width:720px;margin:12px auto 0;box-shadow:0 18px 50px rgba(20,22,45,.07);}
    .su-card>.su-keep{font-size:13.5px;} .su-in{display:flex;gap:10px;align-items:flex-start;background:#e9f6ee;border-radius:12px;padding:10px 12px;font-size:13.5px;} .su-in svg{width:18px;height:18px;flex:none;color:var(--green-deep,#1f7a4a);margin-top:1px;} .su-in small{display:block;font-size:12px;color:var(--muted);margin-top:1px;}`;
    (document.head||document.documentElement).appendChild(st); }
  const DIST=()=>{ try{ return (window.MSORG&&MSORG.name&&MSORG.name('distributor'))||'Mojo Promotions'; }catch(e){ return 'Mojo Promotions'; } };
  const customers=()=>{ const D=(window.ORG_DATA||{}).customers||[], extra=(J('ms-cust-new',{items:[]}).items||[]).filter(x=>!D.some(c=>c.id===x.id)); return D.concat(extra); };
  function people(c){ let T=JSON.parse(JSON.stringify(c.teams||[])); try{ if(window.MSPEOPLE&&MSPEOPLE.hydrate) T=MSPEOPLE.hydrate(c.id,T); }catch(e){} return T.flatMap(t=>t.users||[]); }
  const mask=e=>{ const [a,b]=String(e||'').split('@'); return a&&b?a[0]+'•••@'+b:e; };

  function pickLead(){ const L=(J('ms-leads-v1',{items:[]}).items||[]), m=location.hash.match(/[#&]lead=([^&]+)/);
    if(m){ const l=L.find(x=>x.id===decodeURIComponent(m[1])); if(l) return l; }
    return L.filter(x=>x.welcome).sort((a,b)=>new Date(b.welcome.at)-new Date(a.welcome.at))[0]||L.find(x=>x.type==='existing'&&x.custId==='citrix')||L.find(x=>x.type==='existing')||DEMO; }
  // before Leads has been opened in this browser: Citrix’s enquiry from Nina Holt
  const DEMO={id:'demo',type:'existing',custId:'citrix',contact:{n:'Nina Holt',email:'nina.holt@citrix.com'},owner:'Jess Doyle',subject:'Hoodies for the January kick-off',projects:[{name:'Autumn Giveaways'}]};

  function page(el){ const l=pickLead(), c=l&&customers().find(x=>x.id===l.custId);
    if(!l||!c){ el.innerHTML='<div class="su-card"><h1>This link isn’t valid</h1><p class="su-lede">Ask whoever sent it to send a new one.</p></div>'; return null; }
    const W=l.welcome||{}, P=people(c), email=W.email||(l.contact||{}).email||'', u=P.find(x=>String(x.email||'').toLowerCase()===String(email).toLowerCase())||{n:(l.contact||{}).n||'',email};
    const project=W.project||((l.projects||[])[0]||{}).name||'Autumn Giveaways', from=W.from||l.owner||'Your account manager';
    const msg=W.msg||fillT(cwel().body,tvars(c,u,from,project));
    css(); if(!window.__wbHash){ window.__wbHash=1; window.addEventListener('hashchange',()=>{ page(el); window.scrollTo(0,0); }); }
    const via=/[#&]via=email/.test(location.hash), sent=W.at?new Date(W.at):new Date(), expired=Date.now()>+sent+EXP_DAYS*864e5;
    if(!via){ el.innerHTML=`<p class="su-proto">Prototype: the email ${esc(u.n||'they')} receive${u.n?'s':''}. Press the button to follow the link.</p>${emailHTML(c,{u,from,msg,project,leadId:l.id,subject:l.subject,live:true})}`; return {lead:l,customer:c,user:u}; }
    const C=(c.brand&&c.brand.colours)||{}, logo=c.brand&&(c.brand.logoFull||c.brand.logoSq);
    const side=`<section class="su-side"><div class="su-am"><span class="su-av">${esc(ini(from))}</span><div><b>${esc(from)}</b><small>${esc(DIST())}</small></div></div>
        <p class="su-msg">${esc(msg).replace(/\n/g,'<br>')}</p>
        <div class="su-proj" style="--c1:${esc(C.primary||'var(--periwinkle-deep)')}"><small>Your project</small><b>${esc(project)}</b><span>${esc(l.subject||'Your enquiry')} · added for ${esc(c.name)}. It opens as soon as you sign in.</span></div></section>`;
    let other=false, forgot=false;
    const enterAs=(who,how)=>{ try{ const o=J('ms-leads-v1',{items:[]}), x=(o.items||[]).find(y=>y.id===l.id); if(x){ (x.log=x.log||[]).unshift({by:who.n,at:new Date().toISOString(),t:who.n+' '+how+' and opened '+project+'.',k:'in'}); localStorage.setItem('ms-leads-v1',JSON.stringify(o)); }
        localStorage.setItem('ms-cust-current',c.id); localStorage.setItem('ms-cust-user',who.n); if(window.MSID&&MSID.set) MSID.set('customer'); }catch(x){}
      document.documentElement.classList.add('ob-unlock'); setTimeout(()=>{ location.href=PROJ_PAGE; },350); };
    const draw=()=>{ let card;
      if(u.status==='invited') card=`<section class="su-card"><h1>Hi ${esc(first(u.n))}, you’re nearly in</h1><p class="su-lede">You were invited to ${esc(c.name)}’s account but haven’t set up your login yet. Do that first (about 2 minutes), then you’ll go straight to ${esc(project)}.</p>
          <a class="su-btn" href="Merchsmith Customer Onboarding.html?org=${encodeURIComponent(c.id)}&u=${encodeURIComponent(u.email)}">Set up my login</a></section>`;
      else if(expired&&!other) card=`<section class="su-card"><h1>This link has expired</h1><p class="su-lede">Sign-in links work for ${EXP_DAYS} days. We can email a new one to ${esc(mask(u.email))}.</p><button class="su-btn" data-wbnew>Email me a new link</button>
          <p class="su-small"><a href="#" data-wbother>Sign in another way</a></p></section>`;
      else if(u.status==='active'&&!other) card=`<section class="su-card">
          <h1>Welcome back, ${esc(first(u.n))}</h1>
          <div class="su-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Signed in as <b>${esc(u.email)}</b><small>Confirmed by the link in your email. No password needed.</small></span></div>
          <p class="su-lede" style="margin:0">${esc(project)} is ready for you in ${esc(c.name)}’s account.</p>
          <label class="su-keep"><input type="checkbox" data-wbk checked> Keep me signed in on this device</label>
          <button class="su-btn" data-wblink>Open ${esc(project)}</button>
          <p class="su-small">Not ${esc(first(u.n))}? <a href="#" data-wbother>Sign in another way</a></p></section>`;
      else if(u.status!=='active'&&!other) card=`<section class="su-card"><h1>We can’t find your login</h1><p class="su-lede">${esc(email)} isn’t on ${esc(c.name)}’s account. Ask ${esc(first(from))} at ${esc(DIST())}, or an Admin at ${esc(c.name)}, to add you.</p><button class="su-btn" data-wbother>Sign in with a different email</button></section>`;
      else card=`<section class="su-card">
          <h1>${other?'Sign in':'Welcome back, '+esc(first(u.n))}</h1><p class="su-lede">Sign in to ${esc(c.name)}’s account to see ${esc(project)}.</p>
          ${forgot?`<div class="su-ok"><b>Check your email</b>We’ve sent a link to reset your password to ${esc(mask(other?'':u.email)||'your email')}. It expires in 1 hour.</div>`:''}
          <label class="su-f"><span>Email</span><input type="email" data-wbe value="${esc(other?'':u.email)}"${other?'':' readonly'} autocomplete="username"></label>
          <label class="su-f"><span>Password</span><input type="password" data-wbp autocomplete="current-password"></label>
          <div class="su-row"><label class="su-keep"><input type="checkbox" data-wbk checked> Keep me signed in</label><a href="#" data-wbforgot>Forgot your password?</a></div>
          <p class="su-err" data-wberr></p>
          <button class="su-btn" data-wbgo>Sign in and see your project</button>
          ${other?'':`<p class="su-small">Not ${esc(first(u.n))}? <a href="#" data-wbother>Sign in with a different email</a></p>`}
        </section>`;
      el.innerHTML=`<div class="su-top"><span class="su-dist">${esc(DIST())}</span><span class="su-x">×</span><span class="su-cust">${logo?`<img src="${esc(logo)}" alt="${esc(c.name)}">`:esc(c.name)}</span></div><div class="su-grid">${side}${card}</div>`;
      const q=s=>el.querySelector(s);
      el.querySelectorAll('[data-wbother]').forEach(b=>b.onclick=e=>{ e.preventDefault(); other=true; forgot=false; draw(); const i=q('[data-wbe]'); if(i) i.focus(); });
      const fg=q('[data-wbforgot]'); if(fg) fg.onclick=e=>{ e.preventDefault(); forgot=true; draw(); };
      const nw=q('[data-wbnew]'); if(nw) nw.onclick=()=>{ try{ const o=J('ms-leads-v1',{items:[]}), x=(o.items||[]).find(y=>y.id===l.id); if(x&&x.welcome){ x.welcome.at=new Date().toISOString(); (x.log=x.log||[]).unshift({by:u.n,at:x.welcome.at,t:u.n+' asked for a new project link.',k:'email'}); localStorage.setItem('ms-leads-v1',JSON.stringify(o)); } }catch(x){} location.hash='lead='+encodeURIComponent(l.id); };
      const lk=q('[data-wblink]'); if(lk) lk.onclick=()=>enterAs(u,'signed in from the project link (email confirmed)');
      const go=q('[data-wbgo]'); if(go) go.onclick=()=>{ const e=q('[data-wbe]').value.trim().toLowerCase(), pw=q('[data-wbp]').value, err=q('[data-wberr]');
        const who=P.find(x=>String(x.email||'').toLowerCase()===e);
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return err.textContent='Enter your email address.';
        if(!who) return err.textContent='We can’t find a '+c.name+' login for that email.';
        if(who.status==='invited') return err.textContent='You haven’t set up your login yet. Use the link in your invitation email.';
        if(who.status!=='active') return err.textContent='That login isn’t active. Ask an Admin at '+c.name+' to reactivate it.';
        if(pw.length<8) return err.textContent='That password isn’t right. Try again, or reset it.';
        enterAs(who,'signed in with their password'); };
      const pw=q('[data-wbp]'); if(pw) pw.onkeydown=e=>{ if(e.key==='Enter'&&go) go.click(); }; };
    draw(); return {lead:l,customer:c,user:u}; }
  return {page,emailHTML,cwel,fillT,tvars,EXP_DAYS};
})();
