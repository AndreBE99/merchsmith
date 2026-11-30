/* ============================================================
   account-owner.js — the account Owner, plan changes and closing the account (Nov 2026).
   Each distributor has one Owner (people.js: u.owner): the person whose company holds the
   contract with Merchsmith. Only they change the plan or payment method, hand over ownership
   (from their profile in Your team) or close the account, which takes 30 days' notice
   (Distributor Agreement cl. 5). Everyone else sees who the Owner is and why the buttons are off.
   Renders into #ownBox (Distributor Settings › Subscription).
   Store: localStorage 'ms-closure-v1' {mojo:{status:'notice'|'withdrawn', by, at, effective}}
   window.MSOWNER: render(el) · closure()
   ============================================================ */
window.MSOWNER=window.MSOWNER||(function(){
  const KEY='ms-closure-v1', ORG='mojo', NOTICE=30, DAY=864e5;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const db=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{}; }catch(e){ return {}; } };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const fd=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  const me=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||'';
  const closure=()=>{ const c=db()[ORG]; return c&&c.status==='notice'?c:null; };
  function owner(){ const D=window.ORG_DATA||{}; let u=(D.mojoTeams||[]).flatMap(t=>t.users||[]).find(x=>x.owner);
    try{ const s=JSON.parse(localStorage.getItem('ms-people')||'null'); const P=(s&&s.users&&s.users.mojo)||{};
      const all=(D.mojoTeams||[]).flatMap(t=>t.users||[]).map(x=>Object.assign({},x,P[String(x.email||x.n).toLowerCase()]||{})); u=all.find(x=>x.owner)||u; }catch(e){}
    return u||null; }
  function render(el){ if(!el) return; style(); const o=owner(), can=k=>!window.MSPEOPLE||!MSPEOPLE.can||MSPEOPLE.can(k), c=closure(), isOwner=can('closeAccount');
    el.innerHTML=`<div class="ow-who"><span class="ow-av">${esc(o?o.n.split(' ').map(w=>w[0]).join('').slice(0,2):'?')}</span><div><b>${esc(o?o.n:'No Owner set')}</b><span>${esc(o&&o.title||'')}${o&&o.n===me()?' · that’s you':''}</span></div></div>
      <p class="ow-p">The Owner holds Mojo Promotions’ contract with Merchsmith. Only they can change the plan and payment method, hand over ownership (from their profile in <b>Your team</b>) or close the account.</p>
      ${c?`<div class="ow-notice"><b>Notice to close given by ${esc(c.by)} on ${esc(fd(c.at))}.</b><span>The account closes on ${esc(fd(c.effective))}. Until then everything works as normal and you can export your data. Every user has been told.</span>${isOwner?'<button type="button" data-owwd>Withdraw notice</button>':''}</div>`:''}
      <div class="ow-acts"><button type="button" class="ow-btn" data-owplan ${can('changePlan')?'':'disabled'}>Change plan</button>${c?'':`<button type="button" class="ow-btn warn" data-owclose ${isOwner?'':'disabled'}>Close the account</button>`}${isOwner?'':'<span class="ow-off">Only the Owner can do these.</span>'}</div>`;
    const q=s=>el.querySelector(s);
    if(q('[data-owplan]')) q('[data-owplan]').onclick=()=>{ if(!can('changePlan')) return; toast('Plan changes go through Merchsmith in the prototype'); };
    if(q('[data-owwd]')) q('[data-owwd]').onclick=()=>{ const d=db(); d[ORG]=Object.assign({},d[ORG],{status:'withdrawn',withdrawnAt:new Date().toISOString(),withdrawnBy:me()}); put(d); render(el); toast('Notice withdrawn. The account stays open.'); };
    if(q('[data-owclose]')) q('[data-owclose]').onclick=()=>{ if(!isOwner) return; ask(el); }; }
  function ask(el){ const eff=new Date(Date.now()+NOTICE*DAY), w=document.createElement('div'); w.className='ow-scrim';
    w.innerHTML=`<div class="ow-m" role="dialog" aria-modal="true" aria-label="Close the account"><h3>Close the Mojo Promotions account</h3>
      <p>This gives Merchsmith ${NOTICE} days’ notice. The account closes on <b>${esc(fd(eff))}</b>. Until then your store, orders and team work as normal, and you can export your data. Every user is told. You can withdraw the notice before then.</p>
      <label><input type="checkbox" data-owok><span>I’m the Owner and I want to give notice to close the account.</span></label>
      <div class="ow-a"><button type="button" data-owx>Cancel</button><button type="button" class="go" data-owgo>Give ${NOTICE} days’ notice</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelector('[data-owx]').onclick=close; w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
    w.querySelector('[data-owgo]').onclick=()=>{ if(!w.querySelector('[data-owok]').checked){ w.querySelector('label').style.outline='2px solid #d92d20'; return; }
      const d=db(); d[ORG]={status:'notice',by:me(),at:new Date().toISOString(),effective:eff.toISOString()}; put(d); close(); render(el); toast('Notice given. The account closes on '+fd(eff)+'.'); }; }
  function toast(t){ let el=document.querySelector('.ow-toast'); if(!el){ el=document.createElement('div'); el.className='ow-toast'; document.body.appendChild(el); } el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2800); }
  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  .ow-who{display:flex;align-items:center;gap:12px;margin:2px 0 10px;} .ow-av{width:40px;height:40px;border-radius:50%;background:var(--periwinkle-deep);color:#fff;display:grid;place-items:center;font-weight:800;font-size:13px;flex:none;}
  .ow-who div{display:flex;flex-direction:column;} .ow-who b{font-size:15px;} .ow-who span{font-size:12.5px;color:var(--muted);}
  .ow-p{font-size:13.5px;color:var(--ink-2);line-height:1.55;margin:0 0 12px;} .ow-p a{color:var(--periwinkle-deep);font-weight:700;}
  .ow-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;} .ow-btn{font:inherit;font-weight:800;font-size:13.5px;border-radius:10px;padding:9px 16px;cursor:pointer;border:1.5px solid var(--line-soft);background:#fff;color:var(--ink);} .ow-btn.warn{color:#b42318;} .ow-btn:disabled{opacity:.45;cursor:default;} .ow-off{font-size:12.5px;color:var(--muted);}
  .ow-notice{display:flex;flex-direction:column;gap:4px;background:#fdecec;color:#7a1f16;border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:13px;line-height:1.5;} .ow-notice button{align-self:flex-start;font:inherit;font-weight:800;font-size:12.5px;border:0;border-radius:8px;padding:6px 12px;background:#7a1f16;color:#fff;cursor:pointer;margin-top:4px;}
  .ow-scrim{position:fixed;inset:0;background:rgba(20,22,45,.38);display:grid;place-items:center;z-index:1900;padding:16px;}
  .ow-m{background:#fff;border-radius:18px;max-width:520px;width:100%;padding:22px 24px;box-shadow:0 30px 80px rgba(20,22,45,.25);display:flex;flex-direction:column;gap:12px;font-size:14px;line-height:1.55;} .ow-m h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:0;} .ow-m p{margin:0;}
  .ow-m label{display:flex;gap:10px;align-items:flex-start;background:var(--paper,#f7f6f2);border-radius:12px;padding:12px 14px;cursor:pointer;font-weight:700;font-size:13.5px;} .ow-m label input{margin-top:3px;}
  .ow-a{display:flex;justify-content:flex-end;gap:8px;} .ow-a button{font:inherit;font-weight:800;font-size:13.5px;border-radius:10px;padding:9px 16px;cursor:pointer;border:1.5px solid var(--line-soft);background:#fff;} .ow-a .go{background:#b42318;color:#fff;border-color:transparent;}
  .ow-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2100;pointer-events:none;} .ow-toast.on{opacity:1;transform:translateX(-50%);}`; document.head.appendChild(s); }
  return {render,closure,owner};
})();
