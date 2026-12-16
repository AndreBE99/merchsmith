/* ============================================================
   supplier-portal.js — the supplier's own area inside the app
   shell. Sections are hash-driven so the left rail can deep-link:
     #tab=products  (default) · #tab=approvals · #tab=history
     (#tab=billing redirects to Finance › Invoices: placement billing is Platform Admin only)
   Reads the shared catalogue (window.MSCAT) and writes approvals
   back through it, so platform admin sees the same record.
   The products table deliberately mirrors the admin product
   database (statbar → toolbar → .prodtbl) so the two read alike.
   ============================================================ */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp0=n=>'£'+Number(n||0).toLocaleString('en-GB',{maximumFractionDigits:0});
  const toast=(()=>{ const el=document.getElementById('toast'); let t; return m=>{ if(!el)return;
    el.textContent=m; el.classList.add('on'); clearTimeout(t); t=setTimeout(()=>el.classList.remove('on'),2600); }; })();
  const fmtD=iso=>{ if(!iso) return '—'; const d=new Date(iso); return isNaN(d)?'—':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const fmtS=iso=>{ const d=new Date(iso); return isNaN(d)?'—':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}); };

  // Which supplier is signed in. The demo identity (BagWorks UK) carries only a handful of
  // sample products, so when it is that thin we sign in as the largest real feed supplier
  // instead — otherwise the portal shows a design nobody can judge.
  function me(){
    const subs=MSCAT.suppliers();
    const pref=(window.MSID&&MSID.SUPPLIER&&MSID.SUPPLIER.name)||'BagWorks UK';
    const hit=subs.find(s=>s.name===pref);
    if(hit&&hit.count>=10) return hit.name;
    return (subs.slice().sort((a,b)=>b.count-a.count)[0]||{name:pref}).name;
  }
  let SUP='';
  const mine=()=>MSCAT.all().filter(p=>p.supplier===SUP);
  const myLog=()=>MSCAT.curLog().filter(e=>e.supplier===SUP);


  /* ---------- hash routing (the rail deep-links into these) ---------- */
  const TITLES={enquiries:'Enquiries',replies:'Saved replies',team:'Your team',feed:'Product feed',performance:'Performance',closures:'Closures & holidays',reservations:'Stock reservations',distributors:'Distributors',account:'Account',contacts:'Order contacts',bank:'Bank details',invoices:'Invoices',payments:'Payments',statements:'Statements',orders:'Purchase orders',products:'Your products',approvals:'Placement approvals',history:'Placement history',profile:'Organisation profile'};
  function route(){
    const h=location.hash.replace(/^#/,''), q={};
    h.split('&').forEach(kv=>{ const [k,v]=kv.split('='); if(k) q[k]=decodeURIComponent(v||''); });
    return {tab:TITLES[q.tab]?q.tab:'products', s:q.s||'', pid:q.pid||'', f:q.f||'', po:q.po||'', from:q.from||'', ref:q.ref||'', item:q.item||''};
  }
  // section headings (Dec 2026): each rail section that has several areas shows its name as the page title and its areas as tabs,
  // in the same groups, order and names as the left menu (sidebar.js), like Distributor Settings and Finance. Saved replies sits in
  // Enquiries and in Settings › Operations; '&s=set' keeps it under Settings when opened from there.
  const SECTS=[
    {k:'enq',t:'Enquiries',groups:[['',[['enquiries','Enquiries'],['reservations','Stock reservations'],['replies','Saved replies']]]]},
    {k:'prod',t:'Products',groups:[['',[['products','Your products'],['approvals','Approvals'],['history','Placement history'],['feed','Product feed']]]]},
    {k:'fin',t:'Finance',groups:[['',[['invoices','Invoices'],['payments','Payments'],['statements','Statements']]]]},
    {k:'set',t:'Settings',groups:[['Organisation',[['profile','Organisation profile'],['team','Your team'],['account','Account'],['bank','Bank details']]],['Operations',[['contacts','Order contacts'],['closures','Closures & holidays'],['replies','Saved replies']]]]}];
  const sectOf=(tab,s)=>tab==='replies'?SECTS.find(x=>x.k===(s==='set'?'set':'enq')):SECTS.find(x=>x.groups.some(g=>g[1].some(a=>a[0]===tab)));
  const sectTabs=(S,tab)=>`<nav class="settabs${S.groups.length>1?' settings-grouped':''}" aria-label="${S.t}">${S.groups.map(([g,L])=>{ const a=L.map(([k,l])=>`<a class="settab${k===tab?' active':''}" href="#tab=${k}${S.k==='set'&&k==='replies'?'&s=set':''}"${k===tab?' aria-current="page"':''}>${l}</a>`).join('');
    return g?`<div class="setgroup"><span class="setgrp">${g}</span><div class="setgroup-tabs">${a}</div></div>`:a; }).join('')}</nav>`;
  let filt='';

  const badge=p=>{
    const c=p.curation;
    if(!c) return '<span class="badge b-none">Not in range</span>';
    if(c.approval==='pending') return '<span class="badge b-pend">Awaiting you</span>';
    if(c.approval==='declined') return '<span class="badge b-dec">Declined</span>';
    return c.tier==='featured' ? '<span class="badge b-feat">Featured</span>'
                               : '<span class="badge b-rec">Recommended</span>';
  };
  const thumb=(p,cls)=>p.image
    ? `<span class="${cls}"><img src="${esc(p.image)}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.textContent='${esc(p.name.slice(0,1))}'"></span>`
    : `<span class="${cls}">${esc(p.name.slice(0,1))}</span>`;

  const NOTICE='';

  // the notice shows until the supplier closes it, except on Placement billing where it always shows (supplier audit S7)
  // placement charges are for Merchsmith Platform Admin only (Dec 2026): suppliers never see fees, billing or the notice about them
  const NOTE=()=>'';

  /* ---------- products ---------- */
  let q='';
  function productsHTML(){
    const all=mine();
    const live=all.filter(p=>p.curation&&p.curation.approval==='approved');
    const feat=live.filter(p=>p.curation.tier==='featured');
    const pend=all.filter(p=>p.curation&&p.curation.approval==='pending');
    const F={'':()=>true,
      rec:p=>p.curation&&p.curation.approval==='approved'&&p.curation.tier!=='featured',
      feat:p=>p.curation&&p.curation.approval==='approved'&&p.curation.tier==='featured',
      pend:p=>p.curation&&p.curation.approval==='pending',
      out:p=>!p.curated};
    let rows=all.filter(F[filt]||F['']);
    const CODE=p=>window.MSSUPPROD?MSSUPPROD.codeOf(p):(p.code||'');
    if(q){ const s=q.toLowerCase(); rows=rows.filter(p=>p.name.toLowerCase().includes(s)||String(CODE(p)).toLowerCase().includes(s)); }
    // Raw catalogue order buries everything a supplier cares about: on a 2,647-product
    // feed the placed and imaged records can all sit past index 2000, so a hard slice
    // shows 300 unplaced, image-less rows. Rank before slicing — Featured, then
    // Recommended, then anything with a photo, then alphabetical.
    const rank=p=>{ const c=p.curation;
      if(c&&c.approval==='approved') return c.tier==='featured'?0:1;
      if(c&&c.approval==='pending') return 2;
      return p.image?3:4; };
    rows=rows.slice().sort((a,b)=>(rank(a)-rank(b))||((b.image?1:0)-(a.image?1:0))||a.name.localeCompare(b.name));
    const shown=rows.slice(0,300);
    const CH=[['','All',all.length],['rec','Recommended',live.length-feat.length],['feat','Featured',feat.length],
      ['pend','Awaiting you',pend.length],['out','Not in range',all.filter(p=>!p.curated).length]];
    return `${NOTE()}
    <div class="statbar">
      <div class="sb"><b>${all.length.toLocaleString()}</b><span>Products ingested</span></div>
      <div class="sb"><b>${live.length.toLocaleString()}</b><span>In the range</span></div>
      <div class="sb"><b>${feat.length.toLocaleString()}</b><span>Featured</span></div>
      <div class="sb"><b>${pend.length.toLocaleString()}</b><span>Awaiting you</span></div>
    </div>
    <div class="toolbar">
      <div class="search"><svg class="icn"><use href="#s-search"/></svg><input id="supQ" placeholder="Search your products by name or code…" value="${esc(q)}"></div>
      <div class="fbtns">${CH.map(([k,l,n])=>`<button class="fbtn ${filt===k?'on':''}" data-f="${k}">${l} · ${n.toLocaleString()}</button>`).join('')}</div>
    </div>
    <div class="prodtbl-wrap"><table class="prodtbl">
      <thead><tr><th>Product</th><th>Code</th><th>Department</th><th>Placement</th><th>Live since</th></tr></thead>
      <tbody>${shown.length?shown.map(p=>{
        const c=p.curation, livep=c&&c.approval==='approved';
        return `<tr data-pid="${esc(p.id)}" title="See ${esc(p.name)}’s details">
        <td><span class="orgcell">${thumb(p,'prodthumb')}<span><span class="pname">${esc(p.name)}</span><span class="pmeta">${esc(p.brand||p.supplier)}</span></span></span></td>
        <td class="mono">${esc(CODE(p)||'—')}</td>
        <td>${esc(p.dept||'—')}</td>
        <td>${badge(p)}</td>
        <td>${livep?fmtD(c.addedAt):'—'}</td>
      </tr>`; }).join('')
      :`<tr><td colspan="5"><div class="empty">Nothing matches that filter.</div></td></tr>`}</tbody>
    </table></div>
    ${rows.length>300?`<p class="tblfoot">Showing the first 300 of ${rows.length.toLocaleString()}.</p>`:''}`;
  }

  /* ---------- approvals ---------- */
  function approvalsHTML(){
    const pend=mine().filter(p=>p.curation&&p.curation.approval==='pending');
    if(!pend.length) return `${NOTE()}<div class="card" style="margin-top:18px"><h2>Nothing waiting on you</h2>
      <div class="empty">No placements awaiting approval.</div></div>`;
    return `${NOTE()}<div class="card" style="margin-top:18px">
      <h2>${pend.length} placement${pend.length===1?'':'s'} awaiting your approval</h2>
      <p class="ch">Each of these has passed assessment. Accepting adds it to the Recommended range every distributor trades from. You can withdraw a product at any time.</p>
      <div class="appr">${pend.map(p=>{
        const t=p.curation.tier;
        return `<div class="apprrow">
          ${thumb(p,'apprthumb')}
          <div class="apprmain">
            <b>${esc(p.name)}</b>
            <span class="meta">${esc(p.code||'')}${p.code?' · ':''}${esc(p.dept||'')} · proposed ${fmtD(p.curation.requestedAt)}</span>
            <div class="apprterms">
              <span class="pill ${t==='featured'?'feat':''}">${t==='featured'?'Featured placement':'Recommended placement'}</span>
            </div>
          </div>
          <div class="apprbtns">
            <button class="btn2 go" data-appr="${p.id}">Accept placement</button>
            <button class="btn2 gh" data-decl="${p.id}">Decline</button>
          </div>
        </div>`; }).join('')}</div>
    </div>`;
  }

  /* ---------- history ---------- */
  function historyHTML(){
    const log=myLog().slice(0,80);
    const ACT={proposed:['','proposed for'],approved:['ok','went live in'],declined:['rm','declined for'],
      tier:['','moved tier in'],removed:['rm','withdrawn from']};
    return `<div class="card">
      <h2>Placement history</h2>
      ${log.length?`<div class="tl">${log.map(e=>{
        const a=ACT[e.act]||['',e.act]; const tierL=e.tier==='featured'?'Featured':'Recommended';
        return `<div class="tlrow">
          <div class="tldate">${fmtD(e.at)}</div>
          <div class="tlmark ${a[0]}"><i></i></div>
          <div class="tltx"><b>${esc(e.name)}</b> ${a[1]} the ${tierL} range</div>
        </div>`; }).join('')}</div>`
      :`<div class="empty">No placement changes recorded yet.</div>`}
    </div>`;
  }

  /* Placement billing (Phase 2 model, Direct Debit mandate) was removed from the supplier side in Dec 2026: it is for Merchsmith Platform Admin only. */

  /* ---------- render ---------- */
  // Enquiries (Dec 2026, supplier audit S1): stock checks, delivery dates and quote requests from distributors (sup-work.js, MSSUPENQ)
  let enqF='open';
  function enquiriesHTML(){ const E=window.MSSUPENQ; if(!E) return '<div class="card">Enquiries aren’t available on this page.</div>';
    const DF=window.MSSUPDIST?MSSUPDIST.get():'', L=E.list({supplier:SUP}).filter(e=>!DF||(e.from||'Mojo Promotions')===DF), open=L.filter(e=>e.status==='open'), shown=enqF==='open'?open:L.filter(e=>e.status==='answered');
    const TY={stock:['Stock check','b-rec'],delivery:['Delivery date','b-feat'],quote:['Quote request','b-pend']};
    const due=e=>{ const d=new Date(e.due||e.at), late=e.status==='open'&&d<new Date(); return `<span style="color:${late?'#b42318':'var(--text-soft)'};font-weight:${late?800:600}">${late?'Overdue · ':''}${d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}${d.getHours()?' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''}</span>`; };
    return `<p class="psub" style="margin:-6px 0 16px">Distributors ask you to confirm stock, delivery dates and prices here. Your answer goes straight back to them.</p>
      <div class="segs" style="display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap;align-items:center">${window.MSSUPDIST?MSSUPDIST.select(SUP,'sp-dsel'):''}${[['open','To answer',open.length],['answered','Answered',L.length-open.length]].map(([k,l,n])=>`<button class="pill${enqF===k?' on':''}" data-enqf="${k}" style="font:inherit;font-weight:700;font-size:13px;border-radius:999px;padding:7px 14px;cursor:pointer;border:1.5px solid ${enqF===k?'var(--ink)':'var(--line-soft)'};background:${enqF===k?'var(--ink)':'#fff'};color:${enqF===k?'#fff':'var(--ink)'}">${l} · ${n}</button>`).join('')}</div>
      ${shown.length?`<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl" style="min-width:900px"><thead><tr><th>Enquiry</th><th>Product</th><th>Quantity</th><th>From</th><th>${enqF==='open'?'Answer by':'Your answer'}</th><th></th></tr></thead><tbody>
        ${shown.map(e=>`<tr><td><span class="badge ${TY[e.type][1]}">${TY[e.type][0]}</span></td><td><b>${esc(e.product)}</b>${e.variant?`<div style="font-size:12px;color:var(--text-soft)">${esc(e.variant)}</div>`:''}${e.notes?`<div style="font-size:12px;color:var(--text-soft);max-width:340px">“${esc(e.notes)}”</div>`:''}</td>
          <td>${e.qty?Number(e.qty).toLocaleString('en-GB'):'—'}${e.type==='delivery'&&e.needBy?`<div style="font-size:12px;color:var(--text-soft)">by ${new Date(e.needBy).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</div>`:''}</td>
          <td><div style="display:flex;gap:9px;align-items:flex-start">${(window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(e.from,26):'')}<div>${esc(e.from)}<div style="font-size:12px;color:var(--text-soft)">${esc(e.by||'')}${e.project?' · '+esc(e.project):''}${e.to?'<br>Emailed to '+esc(e.to):''}</div></div></div></td>
          <td>${e.status==='open'?due(e):`<b>${esc(E.replyText(e))}</b><div style="font-size:12px;color:var(--text-soft)">${esc(e.reply&&e.reply.by||'')} · ${new Date(e.reply&&e.reply.at||e.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</div>`}</td>
          <td style="text-align:right">${e.status==='open'?`<button class="btn-p" data-enqr="${esc(e.id)}" style="font:inherit;font-weight:800;font-size:13px;border:0;border-radius:10px;padding:8px 14px;cursor:pointer;background:var(--periwinkle-deep);color:#fff">Reply</button>`:''}</td></tr>`).join('')}</tbody></table></div>`
        :`<div class="card"><h3 style="margin:0 0 4px">${enqF==='open'?'Nothing to answer':'No answered enquiries yet'}</h3><p style="margin:0;color:var(--text-soft)">${enqF==='open'?'When a distributor asks you to check stock, confirm a delivery date or quote, it shows here.':'Enquiries you answer move here.'}</p></div>`}`; }
  // old links from purchase-order emails (#tab=orders&po=…): open the order in Orders instead
  function poRedirect(po){ try{ const O=JSON.parse(localStorage.getItem('ms-orders')||'[]'), X=JSON.parse(localStorage.getItem('ms-order-ops')||'{}');
      for(const o of O){ const x=X[o.id]||{}; const n=String(po).replace(/^PO-/,'').split('-')[0];
        if(String(o.ref||'').replace('MS-','')===n){ location.replace('Merchsmith Orders.html#order='+o.id); return true; } } }catch(e){}
    location.replace('Merchsmith Orders.html'); return true; }
  function render(){
    const {tab,f,po,from,ref,item,pid,s:sq}=route();
    if(tab==='orders'){ poRedirect(po); return; }
    if(/[#&]tab=billing\b/.test(location.hash)){ location.replace('Merchsmith Supplier Portal.html#tab=invoices'); return; }   /* placement billing is Platform Admin only */
    if(f&&f!==filt) filt=f;
    const root=document.getElementById('supRoot'); if(!root) return;
    const SECT=sectOf(tab,sq);
    const pend=mine().filter(p=>p.curation&&p.curation.approval==='pending').length;
    const SUBS={products:'Every product we have ingested from your feed, and where each one stands in the Recommended range.',
      approvals:'Products Merchsmith has proposed for the Recommended range, waiting for you to accept.',
      history:'A dated record of every placement change affecting your products.',
};
    if(!document.getElementById('spDselCss')){ const c=document.createElement('style'); c.id='spDselCss'; c.textContent='.sp-dsel{font:inherit;font-weight:700;font-size:13px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:999px;padding:6px 12px;background:#fff;color:var(--ink);margin-right:4px;cursor:pointer}'; document.head.appendChild(c); }
    root.innerHTML=`<div class="phead"><div>
        <h1 class="ptitle">${SECT?SECT.t:TITLES[tab]}</h1>

      </div></div>
      ${SECT?sectTabs(SECT,tab):''}
      ${tab==='team'?'<iframe class="teamframe" src="Merchsmith Team.html?embed=1" title="Your team"></iframe>':window.MSSUPENQUI&&MSSUPENQUI.TABS[tab]?MSSUPENQUI.html(tab,SUP):tab==='feed'&&window.MSSUPPROD?MSSUPPROD.feedHTML(SUP,mine()):window.MSSUPX&&MSSUPX.TABS[tab]?MSSUPX.html(tab,SUP):window.MSSUPACC&&MSSUPACC.TABS[tab]?MSSUPACC.html(tab,SUP):tab==='enquiries'?enquiriesHTML():tab==='profile'?'<div id="orgProfileMount"></div>':tab==='products'?(window.MSSUPCAT?MSSUPCAT.html(SUP,mine()):productsHTML()):tab==='approvals'?approvalsHTML():tab==='history'?historyHTML():''}`;
    if(tab==='profile'&&window.MSORG){ const el=document.getElementById('orgProfileMount'); el.innerHTML=MSORG.panelHTML('supplier');   /* Carriage & delivery limits and Decorating & goods in removed from the supplier profile (Dec 2026 comments) */
      MSORG.wire(el,'supplier'); }
    const ch=document.getElementById('crumbHere'); if(ch) ch.textContent=TITLES[tab];
    const cs=document.getElementById('crumbSup'); if(cs) cs.textContent=SUP;
    document.title='Merchsmith — '+TITLES[tab];
    if(window.MSSUPACC&&MSSUPACC.TABS[tab]) MSSUPACC.wire(tab,root,SUP,render,toast);
    if(window.MSSUPX&&MSSUPX.TABS[tab]) MSSUPX.wire(tab,root,SUP,render,toast);
    if(window.MSSUPENQUI&&MSSUPENQUI.TABS[tab]) MSSUPENQUI.wire(tab,root,SUP,render,toast);   /* Enquiries page + Saved replies (sup-enquiries.js, Dec 2026) */   /* Performance · Closures · Reservations · Distributors (sup-extras.js, Phase 3) */
    if(tab==='feed'&&window.MSSUPPROD) MSSUPPROD.wireFeed(root,SUP,render,toast);
    if(window.MSSUPPROD) root.querySelectorAll('tr[data-pid]').forEach(tr=>tr.onclick=()=>{ const p=MSCAT.get(tr.dataset.pid); if(p) MSSUPPROD.open(p,SUP); });
    if(tab==='products'&&window.MSSUPCAT) MSSUPCAT.wire(root,SUP,mine(),render);   /* gallery / table, filters, preview with previous / next (sup-catalog.js) */
    { const nb=root.querySelector('.notice'); if(nb&&tab!=='billing'&&!nb.querySelector('.ntc-x')){ const x=document.createElement('button'); x.className='ntc-x'; x.type='button'; x.textContent='Got it'; x.style.cssText='margin-left:auto;align-self:center;font:inherit;font-weight:800;font-size:12.5px;border:1.5px solid currentColor;background:none;color:inherit;border-radius:9px;padding:6px 12px;cursor:pointer;flex:none'; x.onclick=()=>{ try{ localStorage.setItem('ms-sup-notice-x','1'); }catch(e){} render(); }; nb.appendChild(x); } }
    if(pid&&window.MSSUPPROD&&!document.querySelector('.spd-scrim')){ const p=MSCAT.get(pid); if(p) MSSUPPROD.open(p,SUP); history.replaceState(null,'',location.pathname+location.search+'#tab='+tab); }   /* Settings + Finance tabs (sup-account.js, supplier audit S5/S6) */
    if(window.MSSUPDIST&&!(window.MSSUPENQUI&&MSSUPENQUI.TABS[tab])) MSSUPDIST.wire(root,render);   /* distributor filter, shared with Orders and Finance */
    root.querySelectorAll('[data-enqf]').forEach(b=>b.onclick=()=>{ enqF=b.dataset.enqf; render(); });
    root.querySelectorAll('[data-enqr]').forEach(b=>b.onclick=()=>window.MSSUPENQ&&MSSUPENQ.reply(b.dataset.enqr,e=>{ toast('Sent to '+e.from+' · '+MSSUPENQ.replyText(e)); render(); }));

    const wrapEl=root.querySelector('.prodtbl-wrap'), theadEl=root.querySelector('.prodtbl thead');
    if(wrapEl&&theadEl) wrapEl.onscroll=()=>{ theadEl.style.transform='translateY('+wrapEl.scrollTop+'px)'; };
    root.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ filt=b.dataset.f; render(); });
    const qi=root.querySelector('#supQ');
    if(qi) qi.oninput=()=>{ q=qi.value; const p=qi.selectionStart; render();
      const n=document.getElementById('supQ'); if(n){ n.focus(); n.setSelectionRange(p,p); } };
    root.querySelectorAll('[data-appr]').forEach(b=>b.onclick=()=>{
      const p=MSCAT.get(b.dataset.appr); MSCAT.approveCurated(b.dataset.appr,SUP);
      toast(`“${p?p.name:'Product'}” is live in the Recommended range`); render(); });
    root.querySelectorAll('[data-decl]').forEach(b=>b.onclick=()=>{
      const p=MSCAT.get(b.dataset.decl);
      if(!confirm(`Decline the placement for “${p?p.name:'this product'}”?\n\nIt stays in the Merchsmith catalogue. Merchsmith may propose it again later.`)) return;
      MSCAT.declineCurated(b.dataset.decl,'Declined by supplier'); toast('Placement declined'); render(); });

    if(pend&&tab!=='approvals'){ /* the rail carries the count; nothing else to do here */ }
  }

  function boot(){
    if(!window.MSCAT||!MSCAT.all().length){ setTimeout(boot,120); return; }
    SUP=me();
    // sign the shell in as the supplier being shown, so the header lockup, breadcrumb and
    // page content cannot disagree (session-only — other pages keep the demo default)
    if(window.MSID&&MSID.setSupplier) MSID.setSupplier(SUP);
    render();
    window.addEventListener('hashchange',render);
    (function(){ let k=(location.hash.split('&')[0]||''); window.addEventListener('hashchange',()=>{
    const n=(location.hash.split('&')[0]||''); if(n!==k){ k=n; window.scrollTo(0,0); } }); })();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
