/* ============================================================
   admin-dist-suppliers.js — Platform Admin view of distributors' own suppliers (Nov 2026, step 4)
   Platform Admin › Suppliers, under the Merchsmith suppliers table: "Distributor suppliers" — every supplier a
   distributor added for itself (supplier-owner.js, 'ms-own-suppliers'). Read-only, for support: details,
   contacts, the distributor's account details, their hand-added products with prices, and branding prices.
   "Onboard to Merchsmith" makes it a Merchsmith supplier: it joins the Suppliers table (status Invited) and is
   recorded in 'ms-ms-onboarded', so the distributor is offered "Switch over" on their own record.
   The supplier drawer of a Merchsmith supplier also shows each distributor's own layer (their account details
   and the contacts they added), for support.
   window.MSADMDS: render() · open(dist,id) · layerSection(supplier)
   ============================================================ */
window.MSADMDS=window.MSADMDS||(function(){
  const A=window.ADMIN; if(!A) return null;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const av=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const KIND={product:'Products',branding:'Branding only',both:'Products + branding'};
  const DISTS={mojo:{name:'Mojo Promotions',short:'Mojo',adminId:'acme'}};
  const distName=k=>(DISTS[k]||{}).name||k, distShort=k=>(DISTS[k]||{}).short||k;
  const fmt=s=>{ const d=new Date(s); return isNaN(d)?'—':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const gbp=n=>n==null||isNaN(n)?'—':'£'+(+n).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const slug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const toast=m=>{ const el=document.getElementById('toast'); if(!el) return; el.textContent=m; el.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('on'),2600); };

  const onboarded=()=>J('ms-ms-onboarded',[]);
  const switchedAll=()=>J('ms-sup-switched',{});
  const accounts=()=>J('ms-sup-account',{});
  // contacts a distributor added through the people store (MSPEOPLE 'ms-people'.added[orgKey])
  const addedContacts=id=>((J('ms-people',{}).added||{})[id]||[]);
  function rows(){ const out=[], all=J('ms-own-suppliers',{}), SW=switchedAll();
    Object.keys(all).forEach(dist=>(all[dist]||[]).forEach(s=>{ const sw=(SW[dist]||{})[s.id], ob=onboarded().find(x=>x.from&&x.from.dist===dist&&x.from.id===s.id);
      out.push({dist,s,sw,ob,contacts:(s.contacts||[]).concat(addedContacts(s.id)),products:ownProducts(s.name),branding:window.MSDECOR?MSDECOR.get(s.id):null}); }));
    return out.sort((a,b)=>String(b.s.addedAt||'').localeCompare(String(a.s.addedAt||''))); }
  function ownProducts(name){ return window.MSCAT&&MSCAT.ownProducts?MSCAT.ownProducts().filter(p=>p.supplier===name):[]; }
  // a Merchsmith supplier with the same website or name
  const normN=n=>String(n||'').toLowerCase().replace(/\b(ltd|limited|uk|co|inc|plc|llp|the|company)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
  const normD=d=>String(d||'').toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/.*$/,'').trim();
  const msMatch=s=>A.suppliers.find(x=>(normD(s.domain)&&normD(s.domain)!=='—'&&normD(x.domain)===normD(s.domain))||normN(x.name)===normN(s.name));

  // onboarded suppliers stay in the Merchsmith table after a reload
  (function restore(){ onboarded().forEach(o=>{ if(!A.suppliers.some(x=>x.id===o.id||x.name===o.name))
    A.suppliers.push({id:o.id,name:o.name,initials:av(o.name),kind:o.kind||'product',domain:o.domain||'',feed:'Manual · onboarding',products:0,status:'invited',region:o.region||'UK',usedBy:1,lead:'—',since:String(new Date(o.at).getFullYear()),contacts:[]}); }); })();

  function render(){
    const panel=document.getElementById('panel-suppliers'); if(!panel) return;
    let host=document.getElementById('admDistSup'); if(!host){ host=document.createElement('section'); host.id='admDistSup'; host.className='ads'; const t=panel.querySelector('.tblscroll'); (t?t.parentNode:panel).insertBefore(host,t?t.nextSibling:null); }
    const R=rows();
    host.innerHTML=`<div class="ads-hd"><div><h2>Distributor suppliers <span class="ads-ct">${R.length}</span></h2>
        <p>Suppliers distributors added for themselves. Only that distributor sees them; Merchsmith can see everything here for support. Onboard a supplier to make it a Merchsmith supplier for every distributor: the distributor who added it is asked to switch over.</p></div></div>
      ${R.length?`<div class="tblscroll"><table class="dirtable dtbl ads-t"><thead><tr><th>Supplier</th><th>Added by</th><th>Type</th><th>Contacts</th><th>Products</th><th>Branding prices</th><th>Added</th><th>Merchsmith</th><th></th></tr></thead><tbody>
        ${R.map(r=>{ const m=!r.ob&&!r.sw&&msMatch(r.s);
          const st=r.sw?`<span class="ads-pill ok">Switched ${fmt(r.sw.at)}</span>`:r.ob?`<span class="ads-pill on">Onboarded · waiting for ${esc(distShort(r.dist))}</span>`:m?`<span class="ads-pill warn" title="Same website or name as ${esc(m.name)}">Matches ${esc(m.name)}</span>`:'<span class="ads-mut">Not on Merchsmith</span>';
          return `<tr><td><div class="ads-org"><span class="ads-logo">${r.s.logo?`<img src="${esc(r.s.logo)}" alt="">`:esc(r.s.initials||av(r.s.name))}</span><span><b>${esc(r.s.name)}</b><em>${esc(r.s.domain&&r.s.domain!=='—'?r.s.domain:'no website')}</em></span></div></td>
            <td>${esc(distName(r.dist))}<em class="ads-sub">${esc(r.s.addedBy||'')}</em></td><td>${esc(KIND[r.s.kind]||r.s.kind)}</td><td>${r.contacts.length}</td><td>${r.products.length}</td>
            <td>${r.branding&&r.branding.services&&r.branding.services.length?r.branding.services.length+' service'+(r.branding.services.length===1?'':'s'):(r.s.kind==='product'?'—':'<span class="ads-mut">None yet</span>')}</td>
            <td>${fmt(r.s.addedAt)}</td><td>${st}</td>
            <td class="ads-acts"><button class="iconbtn" data-adsview="${esc(r.dist)}|${esc(r.s.id)}">View</button>${r.ob||r.sw||m?'':`<button class="iconbtn" data-adsonb="${esc(r.dist)}|${esc(r.s.id)}">Onboard to Merchsmith</button>`}</td></tr>`; }).join('')}
      </tbody></table></div>`:'<p class="ads-empty">No distributor has added a supplier of its own yet.</p>'}`;
  }

  function onboard(dist,id){ const r=rows().find(x=>x.dist===dist&&x.s.id===id); if(!r) return;
    if(!confirm('Onboard '+r.s.name+' as a Merchsmith supplier?\n\nThey join the Suppliers table as Invited, for every distributor to connect to. '+distName(dist)+' is asked to switch over from their own record; their contacts and prices stay theirs.')) return;
    const o={id:slug(r.s.name)||'sup-'+Date.now(),name:r.s.name,domain:r.s.domain&&r.s.domain!=='—'?r.s.domain:'',kind:r.s.kind,region:r.s.region||'UK',at:new Date().toISOString(),by:'Merchsmith admin',from:{dist,id}};
    const l=onboarded(); if(!l.some(x=>x.id===o.id)) l.push(o); P('ms-ms-onboarded',l);
    if(!A.suppliers.some(x=>x.id===o.id)) A.suppliers.push({id:o.id,name:o.name,initials:av(o.name),kind:o.kind,domain:o.domain,feed:'Manual · onboarding',products:0,status:'invited',region:o.region,usedBy:1,lead:'—',since:String(new Date().getFullYear()),contacts:[]});
    if(window.__adminRender) try{ window.__adminRender(); }catch(e){} render(); toast(o.name+' is now a Merchsmith supplier (invited). '+distShort(dist)+' will be asked to switch over.'); }

  /* ---------- read-only detail (support) ---------- */
  let root=null;
  function open(dist,id){ const r=rows().find(x=>x.dist===dist&&x.s.id===id); if(!r) return; const s=r.s, acct=((accounts()[dist]||{})[id])||{};
    root=document.getElementById('adsModal'); if(!root){ root=document.createElement('div'); root.id='adsModal'; root.className='ads-scrim'; document.body.appendChild(root); }
    const kv=(k,v)=>`<span class="k">${esc(k)}</span><span class="v">${v?esc(v):'<i class="ads-mut">Not set</i>'}</span>`;
    const book=(s.addresses||[]).map(a=>[a.title,[a.line1||a.addr1,a.line2||a.addr2,a.city,a.postcode,a.country].filter(Boolean).join(', ')].filter(Boolean).join(': ')).filter(Boolean);
    const pref=acct.preferred?r.contacts.find(c=>String(c.email||c.n||'').toLowerCase()===acct.preferred):null;
    root.innerHTML=`<div class="ads-m" role="dialog" aria-modal="true" aria-labelledby="adsT">
      <div class="ads-mh"><span class="ads-logo lg">${s.logo?`<img src="${esc(s.logo)}" alt="">`:esc(s.initials||av(s.name))}</span>
        <div><h2 id="adsT">${esc(s.name)}</h2><p>${esc(distName(dist))}${/s$/.test(distName(dist))?'’':'’s'} own supplier · added ${fmt(s.addedAt)}${s.addedBy?' by '+esc(s.addedBy):''} · read-only for support</p></div>
        <button class="ads-x" data-adsx aria-label="Close">×</button></div>
      <div class="ads-mb">
        ${r.sw?`<div class="ads-note ok">${esc(distShort(dist))} switched to the Merchsmith supplier on ${fmt(r.sw.at)}. This record is retired.</div>`:r.ob?`<div class="ads-note">Onboarded ${fmt(r.ob.at)}: waiting for ${esc(distShort(dist))} to switch over.</div>`:''}
        <section><h3>Details</h3><div class="ads-kv">
          ${kv('Type',KIND[s.kind]||s.kind)}${kv('Website',s.website||(s.domain&&s.domain!=='—'?s.domain:''))}${kv('Legal name',s.legalName)}${kv('Company number',s.companyNo)}${kv('VAT number',s.vat)}
          ${kv('Phone',s.phone)}${kv('Email',s.email||s.contactEmail)}${kv('Region',s.region)}${kv('Their payment terms',s.paymentTerms&&s.paymentTerms!=='—'?s.paymentTerms:'')}
          <span class="k">Addresses</span><span class="v">${book.length?book.map(esc).join('<br>'):(s.address&&s.address!=='—'?esc(s.address):'<i class="ads-mut">None</i>')}</span></div></section>
        <section><h3>${esc(distShort(dist))}’s account details</h3><div class="ads-kv">${kv('Account number',acct.accountNo)}${kv('Payment terms',acct.terms)}${kv('Notes',acct.notes)}${kv('Preferred contact',pref?pref.n:'')}</div></section>
        <section><h3>Contacts · ${r.contacts.length}</h3>${r.contacts.length?r.contacts.map(c=>`<div class="ads-ct-row"><span class="ads-av">${esc(av(c.n))}</span><div><b>${esc(c.n)}</b><span>${esc([c.title,c.email,c.tel].filter(Boolean).join(' · '))}</span></div></div>`).join(''):'<p class="ads-mut">None</p>'}</section>
        <section><h3>Products added by hand · ${r.products.length}</h3>${r.products.length?`<table class="ads-pt"><thead><tr><th>Product</th><th>SKU</th><th>Status</th><th>Cost from</th><th>MOQ</th><th>Branding</th></tr></thead><tbody>${r.products.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.code||'')}</td><td>${esc(p.status==='draft'?'Draft':'Active')}</td><td>${gbp(p.priceFrom)}</td><td>${esc(p.moq||'—')}</td><td>${esc(p.brandBy==='decorator'?'By '+(p.decorator||'a supplier'):(p.services||[]).map(x=>x.label||x.method).join(', ')||'—')}</td></tr>`).join('')}</tbody></table>`:'<p class="ads-mut">None in this browser’s data</p>'}</section>
        ${s.kind!=='product'?`<section><h3>Branding prices</h3><div id="adsBrand"></div></section>`:''}
      </div></div>`;
    const b=root.querySelector('#adsBrand'); if(b&&window.MSDECOR) MSDECOR.view(b,id);
    root.querySelectorAll('[data-adsx]').forEach(x=>x.onclick=close); root.onclick=e=>{ if(e.target===root) close(); };
    document.addEventListener('keydown',onKey); requestAnimationFrame(()=>root&&root.classList.add('open')); }
  function onKey(e){ if(e.key==='Escape') close(); }
  function close(){ if(!root) return; const r=root; root=null; r.classList.remove('open'); setTimeout(()=>r.remove(),180); document.removeEventListener('keydown',onKey); }

  // the distributors' own layer on a Merchsmith supplier (account details and contacts they added), for support
  function layerSection(s){ if(!s) return ''; const acc=accounts(), out=[];
    Object.keys(acc).forEach(dist=>{ const a=(acc[dist]||{})[s.id]; const cs=addedContacts(s.id).filter(c=>c.owner===dist).concat(Object.values((switchedAll()[dist])||{}).filter(w=>w.to&&(w.to.id===s.id||w.to.name===s.name)).flatMap(w=>w.contacts||[]));
      if(a||cs.length) out.push({dist,a:a||{},cs}); });
    if(!out.length) return '';
    return `<details class="dwr-sec sd-subfold"><summary><h4>Distributors’ own details · ${out.length}</h4><span class="sd-chev" aria-hidden="true"></span></summary>
      <p class="supnote" style="margin:0 0 8px">What each distributor added for themselves: only they see it. Shown here for support.</p>
      ${out.map(o=>`<div class="ads-layer"><b>${esc(distName(o.dist))}</b><span>${[o.a.accountNo?'Account '+esc(o.a.accountNo):'',o.a.terms?esc(o.a.terms):'',o.a.notes?esc(o.a.notes):''].filter(Boolean).join(' · ')||'No account details'}</span>
        ${o.cs.length?`<span>Their contacts: ${o.cs.map(c=>esc(c.n)+(c.email?' ('+esc(c.email)+')':'')).join(', ')}</span>`:''}</div>`).join('')}</details>`; }

  document.addEventListener('click',e=>{ const v=e.target.closest('[data-adsview]'); if(v){ const [d,i]=v.dataset.adsview.split('|'); open(d,i); return; }
    const o=e.target.closest('[data-adsonb]'); if(o){ const [d,i]=o.dataset.adsonb.split('|'); onboard(d,i); } });

  (function(){ const st=document.createElement('style'); st.textContent=`
    .ads{margin-top:26px;} .ads-hd h2{font-family:var(--serif);font-weight:500;font-size:22px;margin:0 0 4px;} .ads-hd p{margin:0 0 12px;font-size:13px;color:var(--muted,#667085);max-width:90ch;line-height:1.5;}
    .ads-ct{font-family:inherit;font-size:12px;font-weight:800;background:#fdeaf4;color:#9d0f5f;border-radius:20px;padding:2px 9px;vertical-align:middle;}
    .ads-org{display:flex;align-items:center;gap:10px;} .ads-org b{display:block;} .ads-org em,.ads-sub{display:block;font-style:normal;font-size:11.5px;color:var(--muted,#667085);}
    .ads-logo{width:34px;height:34px;border-radius:9px;background:#fdeaf4;color:#9d0f5f;display:grid;place-items:center;font-weight:800;font-size:12px;overflow:hidden;flex:none;}
    .ads-logo img{width:100%;height:100%;object-fit:contain;} .ads-logo.lg{width:52px;height:52px;font-size:16px;}
    .ads-pill{font-size:11px;font-weight:800;border-radius:6px;padding:2px 8px;white-space:nowrap;} .ads-pill.ok{background:#e6f6ee;color:#14664a;} .ads-pill.on{background:var(--tint-peri,#eceef9);color:#3C4279;} .ads-pill.warn{background:#fbeccd;color:#8a5a00;}
    .ads-mut{color:var(--muted,#667085);font-size:12.5px;} .ads-acts{white-space:nowrap;text-align:right;} .ads-acts .iconbtn{margin-left:6px;}
    .ads-empty{font-size:13px;color:var(--muted,#667085);padding:16px;border:1px dashed var(--line-soft,#e4e7ec);border-radius:12px;}
    .ads-scrim{position:fixed;inset:0;background:rgba(22,24,28,.5);backdrop-filter:blur(3px);z-index:420;opacity:0;transition:opacity .18s;} .ads-scrim.open{opacity:1;}
    .ads-m{position:fixed;inset:28px;max-width:980px;margin:0 auto;background:var(--paper,#f7f6f2);border-radius:18px;box-shadow:0 26px 70px rgba(20,22,45,.32);display:flex;flex-direction:column;overflow:hidden;}
    .ads-mh{display:flex;gap:14px;align-items:center;padding:18px 24px;background:#fff;border-bottom:1px solid var(--line-soft,#e4e7ec);} .ads-mh h2{font-family:var(--serif);font-weight:500;font-size:22px;margin:0 0 2px;} .ads-mh p{margin:0;font-size:12.5px;color:var(--muted,#667085);}
    .ads-x{margin-left:auto;width:32px;height:32px;border:0;background:none;font-size:24px;cursor:pointer;color:var(--muted,#667085);}
    .ads-mb{flex:1;overflow-y:auto;padding:16px 24px 26px;} .ads-mb section{background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:14px;padding:14px 16px;margin-bottom:12px;} .ads-mb h3{font-size:14px;font-weight:800;margin:0 0 10px;}
    .ads-kv{display:grid;grid-template-columns:180px 1fr;gap:6px 14px;font-size:13px;} .ads-kv .k{color:var(--muted,#667085);}
    .ads-note{font-size:13px;background:var(--tint-peri,#eceef9);border-radius:10px;padding:10px 12px;margin-bottom:12px;} .ads-note.ok{background:#e6f6ee;}
    .ads-ct-row{display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line-soft,#e4e7ec);} .ads-ct-row:first-of-type{border-top:0;} .ads-ct-row b{display:block;font-size:13px;} .ads-ct-row span{font-size:12px;color:var(--muted,#667085);}
    .ads-av{width:30px;height:30px;border-radius:50%;background:var(--paper-2,#f2f1ed);display:grid;place-items:center;font-size:11px;font-weight:800;}
    .ads-pt{width:100%;border-collapse:collapse;font-size:12.5px;} .ads-pt th,.ads-pt td{text-align:left;padding:6px;border-bottom:1px solid var(--line-soft,#e4e7ec);} .ads-pt th{font-size:11px;color:var(--muted,#667085);}
    .ads-layer{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--line-soft,#e4e7ec);border-radius:10px;margin-bottom:6px;font-size:12.5px;} .ads-layer span{color:var(--muted,#667085);}
  `; document.head.appendChild(st); })();

  return { render, open, layerSection };
})();
