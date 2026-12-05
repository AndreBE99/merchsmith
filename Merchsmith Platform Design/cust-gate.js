/* ============================================================
   cust-gate.js · MSGATE — an incomplete customer account sees only what it needs (Dec 2026)
   Loaded by sidebar.js for the customer view. While the customer's organisation hasn't finished setting up:
     · quick sign-up: details not all checked in Check your details (or terms not agreed)  ('ms-cust-lead')
     · full onboarding: organisation steps not all done                                    ('ms-onboard-v2')
   OPEN   their project(s), Check your details, profile, chat with their account manager, the store (browse,
          and Add to project still works: it tells the account manager what they like)
   LOCKED dashboard, orders, basket and checkout, brand assets, sustainability, finance, settings, calendar
          (menu items faded with a padlock; opening a locked page shows why and the way to unlock it).
   Ordering is blocked everywhere: addProductToBasket is stopped with an explanation.
   A slim banner on open pages shows progress: "3 of 5 details checked · Finish checking".
   Everyone at the customer gets the same lock; colleagues are told who needs to finish.
   Which customer: 'ms-cust-current', the customer last signed in to in this browser (set by the sign-up, Check your details,
   Welcome back and Customer Onboarding pages), else 'ms-lead-current'. With neither, the demo customer (Citrix), which is set up.
   API: MSGATE.state() → {id,name,ready,done,total,kind,who} · MSGATE.ready()
   ============================================================ */
window.MSGATE=window.MSGATE||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const role=()=>{ try{ return (window.MSRoleNow&&MSRoleNow())||(window.MSID&&MSID.current&&MSID.current())||'distributor'; }catch(e){ return 'distributor'; } };
  const CHECKS=['company','brand','delivery','billing','team'], ORG_STEPS=['org','brand','delivery','billing','terms','team'];
  const custs=()=>{ const D=((window.ORG_DATA||{}).customers)||[], X=(J('ms-cust-new',{items:[]}).items||[]); return X.concat(D.filter(c=>!X.some(x=>x.id===c.id))); };
  const DETAILS='Merchsmith Check Details.html', PROJ='Merchsmith Project - Autumn Giveaways.html';

  function state(){ const id=localStorage.getItem('ms-cust-current')||localStorage.getItem('ms-lead-current')||''; if(!id) return {ready:true};
    const c=custs().find(x=>x.id===id); if(!c) return {ready:true};
    const L=J('ms-cust-lead',{})[id];
    if(L){ const done=CHECKS.filter(k=>(L.checks||{})[k]).length, terms=!!(L.terms&&L.terms.at);
      return {id,name:c.name,kind:'quick',ready:!!L.firstOrder||(!!L.signup&&terms&&done===CHECKS.length),done,total:CHECKS.length,who:(L.signup&&L.signup.n)||(L.admin&&L.admin.n)||'',whoEmail:(L.signup&&L.signup.email)||(L.admin&&L.admin.email)||'',href:'Merchsmith Customer Onboarding.html?org='+encodeURIComponent(id)+((L.signup&&L.signup.email)?'&u='+encodeURIComponent(L.signup.email):''),cta:'Finish setting up'}; }
    if(c._wiz&&(c.status==='invited'||c.status==='onboarding')){ const st=((J('ms-onboard-v2',{orgs:{}}).orgs||{})[id]||{}).steps||{}, done=ORG_STEPS.filter(k=>st[k]).length;
      const main=(c.teams||[]).flatMap(t=>t.users||[]).find(u=>u.main)||{};
      return {id,name:c.name,kind:'full',ready:done===ORG_STEPS.length,done,total:ORG_STEPS.length,who:main.n||'',whoEmail:main.email||'',href:'Merchsmith Customer Onboarding.html?org='+encodeURIComponent(id),cta:'Finish setting up'}; }
    return {ready:true}; }

  const OPEN_K=['proj','store','chat'];
  const OPEN_PAGE=/Project|Projects\.html|Create Project|Check Details|Profile|Chats|Store\.html|Onboarding|Sign Up|Welcome Back|Notifications|Page\.html/i;
  const page=()=>decodeURIComponent(location.pathname.split('/').pop()||'');

  let S=null;
  function boot(){ if(role()!=='customer') return; S=state(); if(S.ready) return;
    // who is looking: the person who last signed in as this customer here ('ms-cust-user', name or email); unknown → assume it's them
    const cu=String(localStorage.getItem('ms-cust-user')||'').toLowerCase(), mine=!S.who||!cu||cu===String(S.who).toLowerCase()||cu===String(S.whoEmail||'').toLowerCase();
    const unlock=`Unlocks when ${esc(S.name)} is set up · ${S.done} of ${S.total} done`;
    style();
    // menu: lock everything but the project, store and chat
    const lockRail=()=>{ const items=document.querySelectorAll('.ms-side [data-k]'); if(!items.length) return false;
      items.forEach(a=>{ if(OPEN_K.includes(a.dataset.k)||a.classList.contains('gt-lock')) return; a.classList.add('gt-lock'); a.setAttribute('aria-disabled','true'); a.title=a.getAttribute('aria-label')+' · '+unlock.replace(/&rsquo;|’/g,'’');
        const ic=document.createElement('span'); ic.className='gt-pad'; ic.innerHTML='<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'; a.appendChild(ic); });
      return true; };
    if(!lockRail()){ let n=0; const iv=setInterval(()=>{ if(lockRail()||++n>50) clearInterval(iv); },100); }
    // locked items: no flyout, a short explanation instead
    const tip=document.createElement('div'); tip.className='gt-tip'; tip.hidden=true; document.body.appendChild(tip);
    const showTip=a=>{ const r=a.getBoundingClientRect(); tip.innerHTML=`<b>${esc(a.getAttribute('aria-label'))}</b><span>${unlock}</span>${mine?`<a href="${esc(S.href)}">${S.cta} ›</a>`:`<span>${esc(S.who)} needs to finish.</span>`}`; tip.style.top=Math.max(12,r.top-4)+'px'; tip.style.left=(r.right+12)+'px'; tip.hidden=false; };
    ['mouseover','mouseenter','focusin'].forEach(ev=>document.addEventListener(ev,e=>{ const a=e.target.closest&&e.target.closest('.ms-side .gt-lock'); if(!a) return; e.stopImmediatePropagation(); try{ const f=document.querySelector('.ms-fly'); if(f) f.classList.remove('open','on','show'); }catch(x){} showTip(a); },true));
    document.addEventListener('mouseout',e=>{ const a=e.target.closest&&e.target.closest('.ms-side .gt-lock'); if(a&&!(e.relatedTarget&&tip.contains(e.relatedTarget))) setTimeout(()=>{ if(!tip.matches(':hover')) tip.hidden=true; },150); },true);
    tip.addEventListener('mouseleave',()=>{ tip.hidden=true; });
    document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('.ms-side .gt-lock'); if(!a) return; e.preventDefault(); e.stopImmediatePropagation(); showTip(a); },true);
    // ordering is blocked everywhere (the project's sample and order buttons included)
    const stopBasket=()=>{ const f=window.addProductToBasket; if(typeof f==='function'&&!f._gated){ const g=function(){ notice(); return false; }; g._gated=true; window.addProductToBasket=g; } };
    stopBasket(); let k=0; const iv2=setInterval(()=>{ stopBasket(); if(++k>40) clearInterval(iv2); },250);
    const pg=page(), onDetails=/Check Details/i.test(pg), onSetup=/Onboarding|Sign Up|Welcome Back/i.test(pg);
    const main=()=>document.querySelector('.ms-content .main, .ms-content #main, .ms-content main, #main, .main, #orderRoot')||[...document.querySelectorAll('.ms-content > *')].find(x=>!/crumbband|ms-footer|msid|header/.test(x.className||'')&&x.tagName!=='SCRIPT'&&x.tagName!=='svg'&&x.tagName!=='STYLE');
    if(!OPEN_PAGE.test(pg)||/Basket/i.test(pg)){ // a locked page opened directly
      const put=()=>{ const m=main(); if(!m) return false; m.classList.add('gt-blur'); const o=document.createElement('div'); o.className='gt-over';
        o.innerHTML=`<div class="gt-card"><span class="gt-ic"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><h2>This opens once ${esc(S.name)} is set up</h2>
          <p>${esc(S.name)}’s setup isn’t finished yet: company, brand, delivery, invoices and team. ${S.done} of ${S.total} done.${mine?'':' '+esc(S.who)+' needs to finish.'}</p>
          <div class="gt-row">${mine?`<a class="gt-btn" href="${esc(S.href)}">${S.cta}</a>`:''}<a class="gt-btn ghost" href="${PROJ}">Go to your project</a></div></div>`;
        (m.parentNode||document.body).insertBefore(o,m); return true; };
      if(!put()){ let n=0; const iv=setInterval(()=>{ if(put()||++n>40) clearInterval(iv); },100); } }
    else if(!onDetails&&!onSetup&&!(S.kind==='quick'&&window.MSLEAD&&MSLEAD.get&&MSLEAD.get(S.id))){ // open pages: a slim progress banner (quick sign-up pages with cust-lead.js already show its Finish setting up card)
      const put=()=>{ const m=main(); if(!m||document.querySelector('.gt-bar')) return !!m; const b=document.createElement('div'); b.className='gt-bar';
        b.innerHTML=`<span class="gt-ic sm"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><span><b>${S.done} of ${S.total} setup steps done</b> · Ordering and the rest of the platform open once ${esc(S.name)} is set up.${mine?'':' '+esc(S.who)+' needs to finish.'}</span>${mine?`<a href="${esc(S.href)}">${S.cta} ›</a>`:''}<i style="--p:${Math.round(S.done/S.total*100)}%"></i>`;
        m.prepend(b); return true; };
      if(!put()){ let n=0; const iv=setInterval(()=>{ if(put()||++n>40) clearInterval(iv); },100); } } }
  function notice(){ let t=document.querySelector('.gt-toast'); if(t) t.remove(); t=document.createElement('div'); t.className='gt-toast';
    t.innerHTML=`Ordering opens once ${esc(S.name)} is set up. <a href="${esc(S.href)}">${S.cta} ›</a>`; document.body.appendChild(t); setTimeout(()=>t.remove(),4200); }
  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
    .ms-side .gt-lock{opacity:.38;position:relative;cursor:not-allowed;filter:grayscale(.5);} .ms-side .gt-lock:hover{background:none!important;}
    .gt-pad{position:absolute;right:6px;bottom:6px;width:14px;height:14px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.2);} .gt-pad svg{width:9px;height:9px;fill:none;stroke:var(--ink,#23232a);stroke-width:2.4;stroke-linecap:round;}
    .gt-tip{position:fixed;z-index:120;width:250px;background:#1e2033;color:#fff;border-radius:12px;padding:11px 13px;font:500 12.5px/1.45 var(--sans);box-shadow:0 10px 30px rgba(0,0,0,.22);display:flex;flex-direction:column;gap:4px;}
    .gt-tip b{font-size:13.5px;} .gt-tip a{color:#fff;font-weight:800;text-decoration:underline;}
    .gt-bar{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--tint-peri,#eef0fa);border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:13.5px;color:var(--ink-2,#55555f);}
    .gt-bar a{margin-left:auto;font-weight:800;color:var(--periwinkle-deep,#5860a6);text-decoration:none;white-space:nowrap;} .gt-bar b{color:var(--ink,#23232a);}
    .gt-bar i{position:absolute;left:0;bottom:0;height:3px;width:var(--p);background:var(--periwinkle-deep,#5860a6);}
    .gt-ic{width:44px;height:44px;border-radius:14px;background:var(--tint-peri,#eef0fa);color:var(--periwinkle-deep,#5860a6);display:grid;place-items:center;flex:none;} .gt-ic.sm{width:26px;height:26px;border-radius:8px;}
    .gt-ic svg{width:55%;height:55%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}
    .gt-blur{filter:blur(3px) grayscale(.4);opacity:.45;pointer-events:none;user-select:none;max-height:calc(100vh - 140px);overflow:hidden;}
    .gt-over{position:sticky;top:calc(var(--ms-headh,64px) + 40px);z-index:20;height:0;display:flex;justify-content:center;}
    .gt-card{width:min(460px,calc(100% - 32px));background:#fff;border-radius:18px;padding:24px;box-shadow:0 24px 60px rgba(20,22,45,.18);display:flex;flex-direction:column;gap:10px;align-self:flex-start;}
    .gt-card h2{margin:0;font-family:var(--serif);font-weight:500;font-size:24px;line-height:1.2;} .gt-card p{margin:0;font-size:14px;line-height:1.55;color:var(--ink-2,#55555f);}
    .gt-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;} .gt-btn{font:800 14px var(--sans);border-radius:999px;padding:10px 18px;background:var(--periwinkle-deep,#5860a6);color:#fff;text-decoration:none;} .gt-btn.ghost{background:#fff;color:var(--ink,#23232a);border:1.5px solid var(--line-soft,#e4e7ec);}
    .gt-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:4000;background:#1e2033;color:#fff;border-radius:12px;padding:11px 16px;font:600 13.5px var(--sans);box-shadow:0 10px 30px rgba(0,0,0,.25);} .gt-toast a{color:#fff;text-decoration:underline;margin-left:6px;}`;
    document.head.appendChild(s); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0)); else setTimeout(boot,0);
  return {state,ready:()=>state().ready};
})();
