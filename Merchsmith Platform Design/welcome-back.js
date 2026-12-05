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
   Prototype: any password of 8+ characters signs in. With no #lead it shows the newest lead that had a link sent,
   else Citrix’s enquiry from Nina Holt.
   ============================================================ */
window.MSWELCOME=window.MSWELCOME||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
  const PROJ_PAGE='Merchsmith Project - Autumn Giveaways.html';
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
    const msg=W.msg||('Hi '+first(u.n)+',\n\nThanks for getting in touch. I’ve added your request to '+project+'. Sign in to see the ideas, and we can take it from there.\n\n'+first(from));
    const C=(c.brand&&c.brand.colours)||{}, logo=c.brand&&(c.brand.logoFull||c.brand.logoSq);
    const side=`<section class="su-side"><div class="su-am"><span class="su-av">${esc(ini(from))}</span><div><b>${esc(from)}</b><small>${esc(DIST())}</small></div></div>
        <p class="su-msg">${esc(msg).replace(/\n/g,'<br>')}</p>
        <div class="su-proj" style="--c1:${esc(C.primary||'var(--periwinkle-deep)')}"><small>Your project</small><b>${esc(project)}</b><span>${esc(l.subject||'Your enquiry')} · added for ${esc(c.name)}. It opens as soon as you sign in.</span></div></section>`;
    let other=false, forgot=false;
    const draw=()=>{ let card;
      if(u.status==='invited') card=`<section class="su-card"><h1>Hi ${esc(first(u.n))}, you’re nearly in</h1><p class="su-lede">You were invited to ${esc(c.name)}’s account but haven’t set up your login yet. Do that first (about 2 minutes), then you’ll go straight to ${esc(project)}.</p>
          <a class="su-btn" href="Merchsmith Customer Onboarding.html?org=${encodeURIComponent(c.id)}&u=${encodeURIComponent(u.email)}">Set up my login</a></section>`;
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
      const go=q('[data-wbgo]'); if(go) go.onclick=()=>{ const e=q('[data-wbe]').value.trim().toLowerCase(), pw=q('[data-wbp]').value, err=q('[data-wberr]');
        const who=P.find(x=>String(x.email||'').toLowerCase()===e);
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return err.textContent='Enter your email address.';
        if(!who) return err.textContent='We can’t find a '+c.name+' login for that email.';
        if(who.status==='invited') return err.textContent='You haven’t set up your login yet. Use the link in your invitation email.';
        if(who.status!=='active') return err.textContent='That login isn’t active. Ask an Admin at '+c.name+' to reactivate it.';
        if(pw.length<8) return err.textContent='That password isn’t right. Try again, or reset it.';
        try{ const o=J('ms-leads-v1',{items:[]}), x=(o.items||[]).find(y=>y.id===l.id); if(x){ (x.log=x.log||[]).unshift({by:who.n,at:new Date().toISOString(),t:who.n+' signed in from the project link and opened '+project+'.',k:'in'}); localStorage.setItem('ms-leads-v1',JSON.stringify(o)); }
          localStorage.setItem('ms-cust-current',c.id); localStorage.setItem('ms-cust-user',who.n); if(window.MSID&&MSID.set) MSID.set('customer'); }catch(x){}
        document.documentElement.classList.add('ob-unlock'); setTimeout(()=>{ location.href=PROJ_PAGE; },350); };
      const pw=q('[data-wbp]'); if(pw) pw.onkeydown=e=>{ if(e.key==='Enter'&&go) go.click(); }; };
    draw(); return {lead:l,customer:c,user:u}; }
  return {page};
})();
