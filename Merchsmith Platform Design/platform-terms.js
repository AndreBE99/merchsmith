/* ============================================================
   platform-terms.js — accepting Merchsmith's own terms (Nov 2026)
   Distributors accept the Distributor Agreement (with the Data Processing Schedule and the AI
   principles); suppliers accept the Supplier Terms (with the AI principles). Wording: Merchsmith
   platform pages in site-content.js (Merchsmith Page.html#p=<slug>).
   Clickwrap at onboarding (dist-onboarding.js "Plan & payment", sup-onboarding.js "Terms").
   VERSIONS below is the current version of each. Raising one asks every distributor / supplier
   to accept again (Settings › Subscription, Supplier Portal banner).
   Store 'ms-legal-acc' {'distributor:<org>': [records], 'supplier:<org>': [records]}
   record {version, at, n, title, company, authorised:true}
   window.MSPTERMS: DOCS · version(kind) · current(kind,org) · needs(kind,org) · accept(kind,org,person)
                    checkbox(kind,org,checked) · status(el,kind,org,onDone)
   Build: store server-side with IP, user agent and a copy of the accepted text; Platform Admin can
   publish a new version with an effective date and notice period (Distributor Agreement cl. 13).
   ============================================================ */
window.MSPTERMS=window.MSPTERMS||(function(){
  const KEY='ms-legal-acc', VERSIONS={distributor:'1.0',supplier:'1.0'};
  const L=s=>'Merchsmith Page.html#p='+s;
  const DOCS={distributor:{title:'Distributor Agreement',slug:'merchsmith-distributor-agreement',also:[['Data Processing Schedule','merchsmith-data-processing'],['How Merchsmith uses AI','merchsmith-ai']]},
              supplier:{title:'Supplier Terms',slug:'merchsmith-supplier-terms',also:[['How Merchsmith uses AI','merchsmith-ai']]}};
  const J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{}; }catch(e){ return {}; } };
  const P=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fd=d=>{ try{ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }catch(e){ return ''; } };
  const version=k=>VERSIONS[k];
  const current=(k,org)=>{ const L=J()[k+':'+org]||[]; return L[L.length-1]||null; };
  const needs=(k,org)=>{ const c=current(k,org); return !c||c.version!==version(k); };
  function accept(k,org,p){ const o=J(), key=k+':'+org; p=p||{}; const who=p.n||((window.MSID&&MSID.get&&MSID.get())||{}).who||'';
    o[key]=(o[key]||[]).concat({version:version(k),at:new Date().toISOString(),n:who,title:p.title||'',company:org,authorised:true}); P(o); return current(k,org); }
  const links=k=>{ const d=DOCS[k]; return `<a href="${L(d.slug)}" target="_blank">${d.title}</a>`+(d.also.length?', including the '+d.also.map(([t,s])=>`<a href="${L(s)}" target="_blank">${t}</a>`).join(' and '):''); };
  // the onboarding tick box: same wording everywhere
  const checkbox=(k,org,checked,attr)=>`<label class="ob-tog"><input type="checkbox" ${attr||'data-o="tcs"'}${checked?' checked':''}><span><b>I agree to Merchsmith’s ${links(k)}, on behalf of ${esc(org)}, and I’m authorised to do so.</b><small>Version ${version(k)}. We keep a record of who agreed, the version and when.</small></span></label>`;
  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  .pt-st{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;border-radius:12px;padding:10px 13px;margin:12px 0 0;line-height:1.5;}
  .pt-st.ok{background:var(--tint-green,#e6f4ea);color:var(--green-deep,#1e6b3a);} .pt-st.no{background:#fbeccd;color:#6f4a10;}
  .pt-st a{color:inherit;font-weight:800;} .pt-st button{font:inherit;font-size:12.5px;font-weight:800;border:0;border-radius:8px;padding:6px 12px;background:#6f4a10;color:#fff;cursor:pointer;margin-left:auto;}
  .pt-scrim{position:fixed;inset:0;background:rgba(20,22,45,.38);display:grid;place-items:center;z-index:400;padding:16px;}
  .pt-m{background:#fff;border-radius:18px;max-width:520px;width:100%;padding:22px 24px;box-shadow:0 30px 80px rgba(20,22,45,.25);display:flex;flex-direction:column;gap:12px;font-size:14px;line-height:1.55;}
  .pt-m h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:0;} .pt-m a{color:var(--periwinkle-deep,#4b4fb8);font-weight:700;}
  .pt-m label{display:flex;gap:10px;align-items:flex-start;background:var(--paper,#f7f6f2);border-radius:12px;padding:12px 14px;cursor:pointer;font-weight:700;font-size:13.5px;} .pt-m label input{margin-top:3px;width:16px;height:16px;flex:none;}
  .pt-m .pt-a{display:flex;justify-content:flex-end;gap:8px;} .pt-m .pt-a button{font:inherit;font-weight:800;font-size:13.5px;border-radius:10px;padding:9px 16px;cursor:pointer;border:1.5px solid var(--line-soft,#ddd);background:#fff;} .pt-m .pt-a .go{background:var(--periwinkle-deep,#4b4fb8);color:#fff;border-color:transparent;}`; document.head.appendChild(s); }
  function ask(k,org,onDone){ style(); const c=current(k,org), d=DOCS[k], w=document.createElement('div'); w.className='pt-scrim';
    w.innerHTML=`<div class="pt-m" role="dialog" aria-modal="true" aria-label="Accept the ${esc(d.title)}"><h3>${c?'Merchsmith has updated its '+esc(d.title):'Accept Merchsmith’s '+esc(d.title)}</h3>
      <p style="margin:0">${c?'Version '+version(k)+' replaces version '+esc(c.version)+', which you accepted on '+esc(fd(c.at))+'. Please read it and accept to keep using the platform.':'Your account doesn’t have a record of accepting version '+version(k)+'. Please read it and accept.'}</p>
      <label><input type="checkbox" data-ptok><span>I agree to Merchsmith’s ${links(k)}, on behalf of ${esc(org)}, and I’m authorised to do so.</span></label>
      <div class="pt-a"><button type="button" data-ptx>Not now</button><button type="button" class="go" data-ptgo>Accept</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelector('[data-ptx]').onclick=close; w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
    w.querySelector('[data-ptgo]').onclick=()=>{ if(!w.querySelector('[data-ptok]').checked){ w.querySelector('label').style.outline='2px solid #d92d20'; return; } accept(k,org); close(); onDone&&onDone(); }; }
  // a status line (Settings › Subscription, Supplier Portal): accepted, or an Accept button
  function status(el,k,org,onDone){ if(!el) return; style(); const draw=()=>{ const c=current(k,org), d=DOCS[k], n=needs(k,org);
      el.innerHTML=`<div class="pt-st ${n?'no':'ok'}">${n?`<span><b>${c?'Updated '+esc(d.title)+' to accept':esc(d.title)+' not yet accepted'}.</b> Version ${version(k)}${c?' replaces version '+esc(c.version):''}. <a href="${L(d.slug)}">Read it ›</a></span><button type="button" data-ptask>Review and accept</button>`
        :`<span><b>${esc(d.title)} version ${esc(c.version)}</b> accepted by ${esc(c.n)} on ${esc(fd(c.at))}. <a href="${L(d.slug)}">Read it ›</a></span>`}</div>`;
      const b=el.querySelector('[data-ptask]'); if(b) b.onclick=()=>ask(k,org,()=>{ draw(); onDone&&onDone(); }); };
    draw(); }
  return {DOCS,VERSIONS,version,current,needs,accept,checkbox,status,ask};
})();
