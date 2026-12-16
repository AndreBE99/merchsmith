/* ============================================================
   sup-account.js — the supplier's Settings and Finance tabs in the Supplier Portal (Dec 2026, supplier audit S5 + S6).
   Settings: Account (Supplier Terms accepted, plan) · Order contacts · Bank details  (Your team is Merchsmith Team.html)
   Finance:  Invoices · Payments · Statements  (placement billing is Platform Admin only, not shown to suppliers)
   Reads  ms-orders, ms-order-ops, ms-fin-sup, ms-remits, MSPTERMS, ORG_DATA.
   Writes ms-sup-settings {<supplier>:{contacts:{po,enq,prb}, bank:{name,sort,acct,at,by}}}
          invoices on the purchase order itself (ms-order-ops[order].lpo[line].invoice, else .pos[supplier].invoice), the same
          record Upload invoice on the order writes, so they arrive in the distributor's Finance › Supplier invoices.
   order-detail.js reads contacts.po / contacts.prb as the supplier's default contact; sup-work.js reads contacts.enq.
   Build: invoices raised here should be generated with the shared document design (supplier audit I5) and bank-detail
   changes confirmed by email to the supplier's Admins before distributors see them.
   window.MSSUPACC: TABS · html(tab,sup) · wire(tab,root,sup,redraw) · rows(sup)
   ============================================================ */
window.MSSUPACC=window.MSSUPACC||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const gbp=n=>'£'+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fD=d=>{ if(!d) return '—'; const x=new Date(d); return isNaN(x)?'—':x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const iso=d=>new Date(d).toISOString().slice(0,10);
  const r2=n=>Math.round((+n||0)*100)/100, VR=0.2, DAY=864e5;
  const who=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||'Tom Reed';
  const DIST='Mojo Promotions';
  const TABS={account:'Account',contacts:'Order contacts',bank:'Bank details',invoices:'Invoices',payments:'Payments',statements:'Statements'};
  const SUBS={account:'Your agreement with Merchsmith and your plan.',contacts:'Who at your company receives purchase orders, enquiries and problem reports. Distributors see these as your default contacts.',
    bank:'Where distributors pay your invoices. Shown on their payment run and on remittance advice.',invoices:'Invoice each purchase order once it has shipped. Your invoice goes straight to the distributor’s accounts team.',
    payments:'Every payment distributors have made to you, with the remittance advice for each.',statements:'What each distributor owes you, invoice by invoice.'};

  /* ---------- settings store ---------- */
  const SK='ms-sup-settings';
  const settings=sup=>Object.assign({contacts:{},bank:null},J(SK,{})[sup]||{});
  const putSet=(sup,f)=>{ const A=J(SK,{}); A[sup]=Object.assign({contacts:{},bank:null},A[sup]||{}); f(A[sup]); P(SK,A); };
  const team=sup=>{ const O=(window.ORG_DATA&&ORG_DATA.suppliers||[]).find(q=>q.name===sup)||{}; return (O.contacts||[]).filter(c=>c.status!=='removed'); };

  /* ---------- purchase orders for this supplier ---------- */
  const costOf=l=>l.cost!=null?+l.cost:Math.round((l.unit||0)/1.42*100)/100;
  const supOf=l=>l.supOv||l.supplier||'';
  function rows(sup){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}), F=J('ms-fin-sup',{}), out=[];
    O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return;
      const lineOk=i=>{ const l=(o.lines||[])[i], L=x.lines[i]||{}; return l&&supOf(l)===sup&&!L.cancelled&&L.st&&L.st!=='received'; };
      const shipped=is=>is.length&&is.every(i=>['dispatch','delivered'].includes((x.lines[i]||{}).st));
      const add=(po,is,ref)=>{ if(!po||!po.no) return; const ls=is.map(i=>o.lines[i]), exp=r2(ls.reduce((a,l)=>a+costOf(l)*(+l.qty||0),0)), f=F[po.no]||{}, inv=po.invoice||null;
        const due=f.due?new Date(f.due):inv&&inv.at?new Date(+new Date(inv.at)+30*DAY):null;
        const st=!inv?(shipped(is)?'ready':'notyet'):f.paid?'paid':f.approved?(due&&due<new Date()?'overdue':'approved'):(Math.abs((+inv.amount||0)-exp)>0.5?'differs':'sent');
        out.push({sup,o,x,po,ref,is,no:po.no,items:ls.map(l=>l.name+(l.kind==='sample'?' (sample)':'')),exp,inv,f,due,st,dist:window.MSSUPDIST?MSSUPDIST.of(o):(o.distributor||DIST),sentAt:po.sentAt||null}); };
      if(x.lpo) Object.entries(x.lpo).forEach(([li,p])=>{ if(lineOk(+li)) add(p,[+li],{t:'lpo',k:li}); });
      else Object.entries(x.pos||{}).forEach(([s,p])=>{ if(s!==sup) return; const is=(o.lines||[]).map((l,i)=>i).filter(lineOk); if(is.length) add(p,is,{t:'pos',k:s}); }); });
    const DF=window.MSSUPDIST?MSSUPDIST.get():'';   /* distributor filter (shared with Orders and Enquiries) */
    return out.filter(r=>!DF||r.dist===DF).sort((a,b)=>new Date(b.sentAt||b.o.placed||0)-new Date(a.sentAt||a.o.placed||0)); }
  const ST={notyet:['In progress','b-none'],ready:['Ready to invoice','b-pend'],sent:['With '+DIST,'b-rec'],differs:['Differs from PO','b-dec'],approved:['Approved · to be paid','b-feat'],overdue:['Payment overdue','b-dec'],paid:['Paid','b-rec']};
  const gross=n=>r2(n*(1+VR));

  /* ---------- small modal ---------- */
  function modal(title,body,ok,label){ const w=document.createElement('div'); w.className='sa-scrim';
    w.innerHTML=`<div class="sa-m" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sa-mh"><b>${esc(title)}</b><button class="sa-x" data-x aria-label="Close">×</button></div><div class="sa-mb">${body}</div><p class="sa-err" hidden></p><div class="sa-mf"><button class="sa-btn gh" data-x>Cancel</button>${ok?`<button class="sa-btn" data-ok>${esc(label||'Save')}</button>`:''}</div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelectorAll('[data-x]').forEach(b=>b.onclick=close); w.onclick=e=>{ if(e.target===w) close(); };
    const okB=w.querySelector('[data-ok]'); if(okB) okB.onclick=async()=>{ const r=await ok(w); if(typeof r==='string'){ const e=w.querySelector('.sa-err'); e.textContent=r; e.hidden=false; return; } close(); };
    return w; }
  const readFile=f=>new Promise(res=>{ if(!f) return res(null); const rd=new FileReader(); rd.onload=()=>res({name:f.name,type:f.type,size:f.size,data:f.size<1.5e6?rd.result:null}); rd.onerror=()=>res({name:f.name}); rd.readAsDataURL(f); });
  const notify=(t,b)=>{ try{ if(window.MSNOTIF&&MSNOTIF.push) MSNOTIF.push('distributor',{ev:'invoice_received',title:t,body:b,href:'Merchsmith Finance.html#sub=sup'}); }catch(e){} };

  /* ---------- Account ---------- */
  function accountHTML(sup){ const T=window.MSPTERMS, c=T?T.current('supplier',sup):null, need=T?T.needs('supplier',sup):false, d=T?T.DOCS.supplier:{title:'Supplier Terms',slug:'merchsmith-supplier-terms'};
    return `<div class="sa-grid"><div class="card"><h2>Supplier Terms</h2>
        ${c?`<div class="kv"><span class="k">Version accepted</span><span class="v">${esc(c.version)}${need?' · <b style="color:#b42318">a newer version needs accepting</b>':' · current'}</span><span class="k">Accepted by</span><span class="v">${esc(c.n||'—')}${c.title?' · '+esc(c.title):''}</span><span class="k">On</span><span class="v">${fD(c.at)}</span><span class="k">For</span><span class="v">${esc(c.company||sup)}</span></div>`
          :`<p class="ch">Nobody at ${esc(sup)} has accepted the ${esc(d.title)} yet. Distributors can’t place your products in their stores until you do.</p>`}
        <div class="sa-row"><a class="sa-btn gh" href="Merchsmith Page.html#p=${esc(d.slug)}" target="_blank">Read the ${esc(d.title)}</a>${!c||need?'<button class="sa-btn" data-saterms>Accept now</button>':''}</div></div>
      <div class="card"><h2>Your plan</h2><div class="kv"><span class="k">Plan</span><span class="v">Supplier · free</span><span class="k">Listing your products</span><span class="v">Free</span><span class="k">Distributors</span><span class="v">Every distributor on Merchsmith can order from you</span></div></div></div>`; }

  /* ---------- Order contacts ---------- */
  function contactsHTML(sup){ const S=settings(sup).contacts, T=team(sup), def=T[0]&&T[0].email;
    const sel=(k,l,h)=>`<label class="sa-f"><span>${l}</span><select data-sac="${k}">${T.map(c=>`<option value="${esc(c.email)}"${(S[k]||def)===c.email?' selected':''}>${esc(c.n)}${c.title?' · '+esc(c.title):''} · ${esc(c.email)}</option>`).join('')}</select><small>${h}</small></label>`;
    return `<div class="card sa-narrow"><h2>Default contacts</h2><p class="ch">Each distributor can still choose someone else for a particular product. Add people in <a href="Merchsmith Team.html">Your team</a>.</p>
      ${T.length?sel('po','Purchase orders','Receives new purchase orders, amendments and cancellations.')+sel('enq','Enquiries','Stock checks, delivery dates and quote requests.')+sel('prb','Problem reports and chasers','Problems a customer reports, and requests for an update.')+'<div class="sa-row"><button class="sa-btn" data-sacsave>Save contacts</button></div>'
        :'<p class="ch">Add your team first.</p>'}</div>`; }

  /* ---------- Bank details ---------- */
  function bankHTML(sup,edit){ const b=settings(sup).bank;
    if(b&&!edit) return `<div class="card sa-narrow"><h2>Bank account</h2><div class="kv"><span class="k">Account name</span><span class="v">${esc(b.name)}</span><span class="k">Sort code</span><span class="v">${esc(b.sort)}</span><span class="k">Account number</span><span class="v">•••• ${esc(String(b.acct).slice(-4))}</span><span class="k">Updated</span><span class="v">${fD(b.at)} by ${esc(b.by)}</span></div>
      <p class="ch" style="margin-top:12px">When you change these, your Admins get an email to confirm it, and distributors are asked to check the change with you before their next payment.</p><div class="sa-row"><button class="sa-btn gh" data-sabedit>Change bank details</button></div></div>`;
    return `<div class="card sa-narrow"><h2>${b?'Change bank details':'Add your bank account'}</h2><p class="ch">Distributors pay your invoices into this account by bank transfer.</p>
      <label class="sa-f"><span>Account name</span><input data-sab="name" value="${esc(b?b.name:(sup+' Ltd'))}"></label>
      <div class="sa-g2"><label class="sa-f"><span>Sort code</span><input data-sab="sort" placeholder="00-00-00" inputmode="numeric" value=""></label><label class="sa-f"><span>Account number</span><input data-sab="acct" placeholder="8 digits" inputmode="numeric" value=""></label></div>
      <div class="sa-row"><button class="sa-btn" data-sabsave>Save bank details</button>${b?'<button class="sa-btn gh" data-sabcancel>Cancel</button>':''}</div></div>`; }

  /* ---------- Invoices ---------- */
  let invF='todo';
  function invoicesHTML(sup){ const R=rows(sup), ready=R.filter(r=>r.st==='ready'), wait=R.filter(r=>['sent','differs','approved','overdue'].includes(r.st)), paid=R.filter(r=>r.st==='paid'), od=R.filter(r=>r.st==='overdue');
    const shown=invF==='todo'?ready:invF==='open'?wait:invF==='paid'?paid:R;
    const act=r=>r.st==='ready'?`<button class="sa-btn sm" data-sainv="new:${esc(r.no)}">Create invoice</button><button class="sa-btn sm gh" data-sainv="up:${esc(r.no)}">Upload</button>`:r.inv?`<button class="sa-btn sm gh" data-sainv="view:${esc(r.no)}">View</button>${['sent','differs'].includes(r.st)?`<button class="sa-btn sm gh" data-sainv="up:${esc(r.no)}">Replace</button>`:''}`:'';
    return `<div class="sa-kpis">${[['Ready to invoice',ready.length,gbp(ready.reduce((a,r)=>a+r.exp,0))+' ex VAT','todo'],['Awaiting payment',wait.length,gbp(wait.reduce((a,r)=>a+gross(+r.inv.amount||0),0))+' inc VAT','open'],['Overdue',od.length,od.length?gbp(od.reduce((a,r)=>a+gross(+r.inv.amount||0),0)):'none','open'],['Paid',paid.length,gbp(paid.reduce((a,r)=>a+gross(+r.inv.amount||0),0))+' inc VAT','paid']].map(([l,n,s,f])=>`<button class="sa-kpi${od.length&&l==='Overdue'?' warn':''}" data-saf="${f}"><span>${l}</span><b>${n}</b><small>${s}</small></button>`).join('')}</div>
      <div class="sa-segs">${[['todo','Ready to invoice',ready.length],['open','Awaiting payment',wait.length],['paid','Paid',paid.length],['all','All purchase orders',R.length]].map(([k,l,n])=>`<button class="sa-seg${invF===k?' on':''}" data-saf="${k}">${l} · ${n}</button>`).join('')}</div>
      ${shown.length?`<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl" style="min-width:920px"><thead><tr><th>Purchase order</th><th>Products</th><th>From</th><th>PO value</th><th>Your invoice</th><th>Status</th><th></th></tr></thead><tbody>
        ${shown.map(r=>`<tr><td><b>${esc(r.no)}</b><div class="sa-sm"><a href="Merchsmith Orders.html#order=${esc(r.o.id)}&item=${r.is[0]}">Order ${esc(r.o.ref)}</a> · sent ${fD(r.sentAt)}</div></td><td>${r.items.map(esc).join('<br>')}</td><td><span class="sa-org">${(window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(r.dist,22):'')}${esc(r.dist)}</span></td><td>${gbp(r.exp)}<div class="sa-sm">ex VAT</div></td>
          <td>${r.inv?`<b>${esc(r.inv.no)}</b><div class="sa-sm">${gbp(r.inv.amount)} ex VAT · ${fD(r.inv.at)}</div>`:'<span class="sa-sm">Not invoiced</span>'}</td>
          <td><span class="badge ${ST[r.st][1]}">${ST[r.st][0]}</span>${r.st==='paid'?`<div class="sa-sm">${fD(r.f.paid.at)}</div>`:r.due&&r.inv?`<div class="sa-sm">due ${fD(r.due)}</div>`:''}</td><td style="text-align:right;white-space:nowrap">${act(r)}</td></tr>`).join('')}</tbody></table></div>`
        :`<div class="card"><h3 style="margin:0 0 4px">${invF==='todo'?'Nothing to invoice':'Nothing here'}</h3><p class="ch" style="margin:0">${invF==='todo'?'Purchase orders appear here to invoice once everything on them has shipped.':'Invoices you send move through these stages as the distributor approves and pays them.'}</p></div>`}`; }
  function saveInv(r,inv,txt){ const X=J('ms-order-ops',{}), x=X[r.o.id]; if(!x) return; const p=r.ref.t==='lpo'?x.lpo[r.ref.k]:x.pos[r.ref.k]; if(!p) return; p.invMode='po'; p.invoice=inv;
    (x.activity=x.activity||[]).unshift({at:new Date().toISOString(),who:who(),t:txt,role:'supplier'}); P('ms-order-ops',X); notify('Supplier invoice · '+r.no,inv.no+' from '+r.sup+' · '+gbp(inv.amount)+' ex VAT · '+r.items.join(', ')); }
  function invDoc(sup,r){ const inv=r.inv, b=settings(sup).bank, O=(window.ORG_DATA&&ORG_DATA.suppliers||[]).find(q=>q.name===sup)||{};
    return `<div class="sa-doc"><div class="sa-dh"><div><b>${esc(O.legalName||sup)}</b><span>${esc(O.address||'')}</span>${O.vat?`<span>VAT ${esc(O.vat)}</span>`:''}</div><div class="sa-dt"><h3>Invoice</h3><span>${esc(inv.no)}</span><span>${fD(inv.at)}</span></div></div>
      <div class="sa-dto"><small>To</small><b>${esc(r.dist)}</b><span>Your PO ${esc(r.no)} · order ${esc(r.o.ref)}</span></div>
      <table class="sa-dl"><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Amount</th></tr></thead><tbody>${r.is.map(i=>{ const l=r.o.lines[i]; return `<tr><td>${esc(l.name)}${l.kind==='sample'?' (sample)':''}</td><td>${(+l.qty||0).toLocaleString('en-GB')}</td><td>${gbp(costOf(l))}</td><td>${gbp(costOf(l)*(+l.qty||0))}</td></tr>`; }).join('')}
        ${Math.abs((+inv.amount||0)-r.exp)>0.5?`<tr><td colspan="3">Adjustment</td><td>${gbp((+inv.amount||0)-r.exp)}</td></tr>`:''}</tbody></table>
      <div class="sa-dtot"><span>Net</span><b>${gbp(inv.amount)}</b><span>VAT 20%</span><b>${gbp(r2(inv.amount*VR))}</b><span class="t">Total</span><b class="t">${gbp(gross(inv.amount))}</b></div>
      ${inv.note?`<p class="sa-sm">${esc(inv.note)}</p>`:''}<p class="sa-sm">Payment due ${r.due?fD(r.due):'30 days from invoice'}${b?' · '+esc(b.name)+' · sort code '+esc(b.sort)+' · account ending '+esc(String(b.acct).slice(-4)):''}</p></div>`; }

  /* ---------- Payments ---------- */
  function payRows(sup){ return rows(sup).filter(r=>r.st==='paid'); }
  function payGroups(sup){ const G={}; payRows(sup).forEach(r=>{ const k=(r.f.paid.rem)||(String(r.f.paid.at).slice(0,10)+'|'+(r.f.paid.ref||'')); (G[k]=G[k]||{k,at:r.f.paid.at,ref:r.f.paid.ref||'',rem:r.f.paid.rem||null,dist:r.dist,rs:[]}).rs.push(r); });
    return Object.values(G).sort((a,b)=>new Date(b.at)-new Date(a.at)); }
  function paymentsHTML(sup){ const G=payGroups(sup);
    return G.length?`<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl" style="min-width:820px"><thead><tr><th>Paid on</th><th>From</th><th>Invoices</th><th>Reference</th><th>Amount</th><th></th></tr></thead><tbody>
      ${G.map((g,i)=>`<tr><td><b>${fD(g.at)}</b></td><td><span class="sa-org">${(window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(g.dist,22):'')}${esc(g.dist)}</span></td><td>${g.rs.map(r=>esc(r.inv.no)+' <span class="sa-sm">· '+esc(r.no)+'</span>').join('<br>')}</td><td>${esc(g.ref||'—')}</td><td><b>${gbp(g.rs.reduce((a,r)=>a+gross(+r.inv.amount||0),0))}</b></td>
        <td style="text-align:right"><button class="sa-btn sm gh" data-sarem="${i}">Remittance advice</button></td></tr>`).join('')}</tbody></table></div>`
      :`<div class="card"><h3 style="margin:0 0 4px">No payments yet</h3><p class="ch" style="margin:0">When a distributor pays one of your invoices, it shows here with the remittance advice.</p></div>`; }
  function openRemit(sup,g){ const L=J('ms-remits',[]), R=g.rem&&L.find(x=>x.no===g.rem);
    const doc=R?{no:R.no,date:fD(R.at),method:R.method,payRef:R.ref||R.no,supplier:R.sup,ledger:R.items.map(i=>({date:i.invAt?fD(i.invAt):'',type:'Invoice',no:i.inv,details:i.details+(i.oref?' · order '+i.oref:''),po:i.po,amount:i.amount,deduct:0,paid:i.amount}))}
      :{no:'REM-'+sup.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()+'-'+String(g.at).slice(0,10).replace(/-/g,'').slice(2),date:fD(g.at),method:'Bank transfer (BACS)',payRef:g.ref||'',supplier:sup,
        ledger:g.rs.map(r=>({date:fD(r.inv.at),type:'Invoice',no:r.inv.no,details:r.items.join(', ')+' · order '+r.o.ref,po:r.no,amount:gross(+r.inv.amount||0),deduct:0,paid:gross(+r.inv.amount||0)}))};
    P('ms-rem-doc',doc); window.open('Merchsmith Remittance Advice Preview.html','_blank'); }

  /* ---------- Statements ---------- */
  function statementsHTML(sup){ const R=rows(sup).filter(r=>r.inv), by={}; R.forEach(r=>(by[r.dist]=by[r.dist]||[]).push(r));
    const D=Object.keys(by); if(!D.length) return `<div class="card"><h3 style="margin:0 0 4px">No invoices yet</h3><p class="ch" style="margin:0">Once you invoice a distributor, their statement shows here.</p></div>`;
    const terms=(()=>{ try{ return (ORG_DATA.suppliers.find(q=>q.name===sup)||{}).paymentTerms||'30 days from invoice'; }catch(e){ return '30 days from invoice'; } })();
    return D.map((d,i)=>{ const L=by[d], open=L.filter(r=>r.st!=='paid'), od=open.filter(r=>r.st==='overdue'), inv=L.reduce((a,r)=>a+gross(+r.inv.amount||0),0), pd=L.filter(r=>r.st==='paid').reduce((a,r)=>a+gross(+r.inv.amount||0),0);
      return `<div class="card sa-st"><div class="sa-sth"><div class="sa-org">${(window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(d,36):'')}<div><h2>${esc(d)}</h2><p class="ch" style="margin:0">Terms: ${esc(terms)}</p></div></div><button class="sa-btn gh" data-sastmt="${i}">Print statement</button></div>
        <div class="sa-kpis sm">${[['Invoiced',gbp(inv)],['Paid',gbp(pd)],['Outstanding',gbp(inv-pd)],['Overdue',od.length?gbp(od.reduce((a,r)=>a+gross(+r.inv.amount||0),0)):'none']].map(([l,v])=>`<div class="sa-kpi${l==='Overdue'&&od.length?' warn':''}"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
        ${open.length?`<table class="prodtbl sa-stt"><thead><tr><th>Invoice</th><th>Date</th><th>Purchase order</th><th>Due</th><th>Status</th><th style="text-align:right">Amount</th></tr></thead><tbody>${open.map(r=>`<tr><td><b>${esc(r.inv.no)}</b></td><td>${fD(r.inv.at)}</td><td>${esc(r.no)}</td><td>${fD(r.due)}</td><td><span class="badge ${ST[r.st][1]}">${ST[r.st][0]}</span></td><td style="text-align:right">${gbp(gross(+r.inv.amount||0))}</td></tr>`).join('')}</tbody></table>`:'<p class="ch">Nothing outstanding. Everything you’ve invoiced has been paid.</p>'}</div>`; }).join(''); }
  function printStmt(sup,i){ const R=rows(sup).filter(r=>r.inv), by={}; R.forEach(r=>(by[r.dist]=by[r.dist]||[]).push(r)); const d=Object.keys(by)[i]; if(!d) return; const L=by[d].slice().sort((a,b)=>new Date(a.inv.at)-new Date(b.inv.at)); let bal=0;
    const w=window.open('','_blank'); if(!w) return; const O=(ORG_DATA.suppliers||[]).find(q=>q.name===sup)||{};
    w.document.write(`<!DOCTYPE html><html><head><title>Statement · ${esc(d)}</title><style>body{font:14px/1.5 Mulish,system-ui,sans-serif;color:#22233a;margin:40px}h1{font:500 28px 'EB Garamond',Georgia,serif;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:8px;border-bottom:1px solid #e6e4dc}th{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6a6a73}td.n,th.n{text-align:right}.top{display:flex;justify-content:space-between}.t td{font-weight:800}</style></head><body>
      <div class="top"><div><h1>Statement of account</h1><div>${esc(O.legalName||sup)}</div><div>${esc(O.address||'')}</div></div><div style="text-align:right"><b>${esc(d)}</b><div>${fD(new Date())}</div></div></div>
      <table><thead><tr><th>Date</th><th>Details</th><th class="n">Invoiced</th><th class="n">Paid</th><th class="n">Balance</th></tr></thead><tbody>
      ${L.map(r=>{ const g=gross(+r.inv.amount||0); bal+=g; let s=`<tr><td>${fD(r.inv.at)}</td><td>Invoice ${esc(r.inv.no)} · ${esc(r.no)}</td><td class="n">${gbp(g)}</td><td class="n"></td><td class="n">${gbp(bal)}</td></tr>`; if(r.st==='paid'){ bal-=g; s+=`<tr><td>${fD(r.f.paid.at)}</td><td>Payment received${r.f.paid.ref?' · '+esc(r.f.paid.ref):''}</td><td class="n"></td><td class="n">${gbp(g)}</td><td class="n">${gbp(bal)}</td></tr>`; } return s; }).join('')}
      <tr class="t"><td></td><td>Balance owed</td><td></td><td></td><td class="n">${gbp(bal)}</td></tr></tbody></table><script>setTimeout(()=>print(),300)<\/script></body></html>`); w.document.close(); }

  /* ---------- render + wire ---------- */
  const DSEL=(tab,sup)=>['invoices','payments','statements'].includes(tab)&&window.MSSUPDIST?`<div class="sa-dsel">${MSSUPDIST.select(sup,'sa-seg sa-dsl')}</div>`:'';
  function html(tab,sup){ return `<p class="psub" style="margin:-6px 0 16px">${SUBS[tab]||''}</p>`+DSEL(tab,sup)+(tab==='account'?accountHTML(sup):tab==='contacts'?contactsHTML(sup):tab==='bank'?bankHTML(sup,false):tab==='invoices'?invoicesHTML(sup):tab==='payments'?paymentsHTML(sup):statementsHTML(sup)); }
  function wire(tab,root,sup,redraw,toast){ const q=s=>root.querySelector(s), qa=s=>root.querySelectorAll(s); toast=toast||(()=>{}); if(window.MSSUPDIST) MSSUPDIST.wire(root,redraw);
    const t=q('[data-saterms]'); if(t) t.onclick=()=>{ if(!window.MSPTERMS) return; MSPTERMS.accept('supplier',sup,{n:who(),title:((MSID.get&&MSID.get())||{}).role||''}); toast('Supplier Terms accepted'); redraw(); };
    const cs=q('[data-sacsave]'); if(cs) cs.onclick=()=>{ putSet(sup,s=>{ s.contacts={}; qa('[data-sac]').forEach(e=>s.contacts[e.dataset.sac]=e.value); }); toast('Contacts saved · distributors will use them from now on'); redraw(); };
    const be=q('[data-sabedit]'); if(be) be.onclick=()=>{ root.querySelector('.card.sa-narrow').outerHTML=bankHTML(sup,true); wire(tab,root,sup,redraw,toast); };
    const bc=q('[data-sabcancel]'); if(bc) bc.onclick=redraw;
    const bs=q('[data-sabsave]'); if(bs) bs.onclick=()=>{ const v=k=>q('[data-sab="'+k+'"]').value.trim(), sort=v('sort').replace(/\D/g,''), acct=v('acct').replace(/\D/g,'');
      if(!v('name')) return toast('Add the account name'); if(sort.length!==6) return toast('A sort code has 6 digits'); if(acct.length!==8) return toast('An account number has 8 digits');
      putSet(sup,s=>{ s.bank={name:v('name'),sort:sort.replace(/(\d\d)(\d\d)(\d\d)/,'$1-$2-$3'),acct,at:new Date().toISOString(),by:who()}; }); toast('Bank details saved · your Admins have been emailed to confirm'); redraw(); };
    qa('[data-saf]').forEach(b=>b.onclick=()=>{ invF=b.dataset.saf; redraw(); });
    qa('[data-sainv]').forEach(b=>b.onclick=()=>{ const [k,no]=b.dataset.sainv.split(':'), r=rows(sup).find(z=>z.no===no); if(!r) return;
      if(k==='view') return modal('Invoice '+r.inv.no,r.inv.made?invDoc(sup,r):`<p class="ch">Uploaded ${fD(r.inv.at)}${r.inv.file?': <b>'+esc(r.inv.file.name)+'</b>':''}.</p>${r.inv.file&&r.inv.file.data?`<p><a class="sa-btn gh" href="${esc(r.inv.file.data)}" download="${esc(r.inv.file.name)}">Download</a></p>`:''}<div class="kv"><span class="k">Amount</span><span class="v">${gbp(r.inv.amount)} ex VAT</span><span class="k">Purchase order</span><span class="v">${esc(r.no)} · ${gbp(r.exp)} ex VAT</span></div>`);
      const N=String(r.o.ref).replace(/\D/g,''), pre='SI-'+sup.replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase()+'-'+N+(r.ref.t==='lpo'?'-'+(+r.ref.k+1):'');
      const head=`<div class="sa-po"><b>${esc(r.no)}</b><span>${r.items.map(esc).join(', ')} · order ${esc(r.o.ref)} · ${esc(r.dist)}</span><span>PO value ${gbp(r.exp)} ex VAT</span></div>`;
      if(k==='new') return modal('Create invoice · '+r.no,`${head}<div class="sa-g2"><label class="sa-f"><span>Invoice number</span><input data-ivn value="${esc(pre)}"></label><label class="sa-f"><span>Invoice date</span><input type="date" data-ivd value="${iso(new Date())}"></label></div>
        <label class="sa-f"><span>Amount ex VAT (£)</span><input type="number" step="0.01" min="0" data-iva value="${r.exp.toFixed(2)}"><small data-ivs></small></label><label class="sa-f"><span>Note on the invoice (optional)</span><input data-ivx placeholder="e.g. includes carriage"></label>
        ${settings(sup).bank?'':'<p class="sa-warn">Add your <a href="Merchsmith Supplier Portal.html#tab=bank">bank details</a> so they show on the invoice.</p>'}`,w=>{ const no2=w.querySelector('[data-ivn]').value.trim(), a=r2(+w.querySelector('[data-iva]').value||0), d=w.querySelector('[data-ivd]').value;
          if(!no2) return 'Add an invoice number.'; if(!(a>0)) return 'Enter the amount.'; const inv={no:no2,kind:'inv',amount:a,at:new Date(d+'T12:00:00').toISOString(),file:{name:no2+' '+sup+'.pdf'},by:who(),made:true,note:w.querySelector('[data-ivx]').value.trim()};
          saveInv(r,inv,'Invoice '+no2+' created on Merchsmith · '+gbp(a)+' ex VAT'+(Math.abs(a-r.exp)>0.5?' · differs from PO by '+gbp(a-r.exp):' · matches PO')); toast('Invoice '+no2+' sent to '+r.dist); redraw(); },'Create & send');
      if(k==='up'){ const w=modal((r.inv?'Replace invoice · ':'Upload invoice · ')+r.no,`${head}<div class="sa-g2"><label class="sa-f"><span>Invoice number</span><input data-ivn value="${esc(r.inv?r.inv.no:pre)}"></label><label class="sa-f"><span>Amount ex VAT (£)</span><input type="number" step="0.01" min="0" data-iva value="${(r.inv?+r.inv.amount:r.exp).toFixed(2)}"></label></div>
        <label class="sa-f"><span>Invoice PDF</span><input type="file" accept=".pdf,image/*" data-ivf></label>`,async w2=>{ const no2=w2.querySelector('[data-ivn]').value.trim(), a=r2(+w2.querySelector('[data-iva]').value||0), f=w2.querySelector('[data-ivf]').files[0];
          if(!no2) return 'Add the invoice number.'; if(!(a>0)) return 'Enter the amount.'; if(!f&&!(r.inv&&r.inv.file)) return 'Choose the invoice PDF.';
          const inv={no:no2,kind:'inv',amount:a,at:new Date().toISOString(),file:f?await readFile(f):r.inv.file,by:who()};
          saveInv(r,inv,'Invoice '+no2+' uploaded · '+gbp(a)+' ex VAT'+(Math.abs(a-r.exp)>0.5?' · differs from PO by '+gbp(a-r.exp):' · matches PO')); toast('Invoice '+no2+' sent to '+r.dist); redraw(); },r.inv?'Replace':'Upload & send'); } });
    qa('[data-sarem]').forEach(b=>b.onclick=()=>{ const g=payGroups(sup)[+b.dataset.sarem]; if(g) openRemit(sup,g); });
    qa('[data-sastmt]').forEach(b=>b.onclick=()=>printStmt(sup,+b.dataset.sastmt)); }

  const css=document.createElement('style'); css.textContent=`
  .sa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;} .sa-narrow{max-width:640px;}
  .sa-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;}
  .sa-btn{font:inherit;font-weight:800;font-size:13px;border:0;border-radius:10px;padding:9px 15px;cursor:pointer;background:var(--periwinkle-deep,#4b4fb8);color:#fff;text-decoration:none;display:inline-flex;align-items:center;}
  .sa-btn.gh{background:#fff;color:var(--ink,#22233a);border:1.5px solid var(--line-soft,#e6e4dc);} .sa-btn.sm{font-size:12.5px;padding:7px 12px;margin-left:6px;}
  .sa-f{display:flex;flex-direction:column;gap:5px;margin:0 0 12px;font-size:13px;} .sa-f>span{font-weight:700;} .sa-f small{color:var(--text-soft,#6a6a73);font-size:12px;}
  .sa-f input,.sa-f select{font:inherit;font-size:14px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:10px;padding:9px 11px;background:#fff;}
  .sa-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;} .sa-sm{font-size:12px;color:var(--text-soft,#6a6a73);} .sa-sm a{color:inherit;font-weight:700;}
  .sa-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 16px;} .sa-kpis.sm{margin:14px 0;}
  .sa-kpi{font:inherit;text-align:left;background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:14px;padding:13px 15px;display:flex;flex-direction:column;gap:2px;cursor:pointer;} div.sa-kpi{cursor:default;}
  .sa-kpi span{font-size:12.5px;font-weight:700;color:var(--text-soft,#6a6a73);} .sa-kpi b{font-family:var(--serif,Georgia);font-weight:500;font-size:26px;} .sa-kpi small{font-size:12px;color:var(--text-soft,#6a6a73);} .sa-kpi.warn b{color:#b42318;}
  .sa-segs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;} .sa-seg{font:inherit;font-weight:700;font-size:13px;border-radius:999px;padding:7px 14px;cursor:pointer;border:1.5px solid var(--line-soft,#e6e4dc);background:#fff;color:var(--ink,#22233a);} .sa-seg.on{background:var(--ink,#22233a);border-color:var(--ink,#22233a);color:#fff;}
  .sa-dsel{margin:0 0 14px;} .sa-dsl{appearance:auto;padding-right:10px;}
  .sa-org{display:flex;align-items:center;gap:9px;}
  .sa-st{margin-bottom:16px;} .sa-sth{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;} .sa-sth h2{margin:0 0 2px;} .sa-stt{width:100%;}
  .sa-scrim{position:fixed;inset:0;background:rgba(20,22,45,.38);display:grid;place-items:center;z-index:500;padding:16px;}
  .sa-m{background:#fff;border-radius:18px;max-width:600px;width:100%;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(20,22,45,.25);}
  .sa-mh{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line-soft,#e6e4dc);} .sa-mh b{font-size:16px;} .sa-x{font-size:22px;border:0;background:none;cursor:pointer;line-height:1;}
  .sa-mb{padding:18px 20px;overflow:auto;} .sa-mf{display:flex;justify-content:flex-end;gap:8px;padding:14px 20px;border-top:1px solid var(--line-soft,#e6e4dc);} .sa-err{color:#b42318;font-weight:700;font-size:13px;margin:0 20px;}
  .sa-po{background:var(--paper,#f7f6f2);border-radius:12px;padding:11px 14px;display:flex;flex-direction:column;gap:2px;font-size:13px;margin:0 0 14px;} .sa-warn{background:#fbeccd;color:#6f4a10;border-radius:10px;padding:9px 12px;font-size:13px;} .sa-warn a{color:inherit;font-weight:800;}
  .sa-doc{font-size:13px;display:flex;flex-direction:column;gap:14px;} .sa-dh{display:flex;justify-content:space-between;gap:16px;} .sa-dh>div{display:flex;flex-direction:column;} .sa-dt{text-align:right;} .sa-dt h3{font-family:var(--serif,Georgia);font-weight:500;font-size:24px;margin:0;}
  .sa-dto{display:flex;flex-direction:column;} .sa-dto small{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-soft,#6a6a73);}
  .sa-dl{width:100%;border-collapse:collapse;} .sa-dl th,.sa-dl td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--line-soft,#e6e4dc);} .sa-dl th:not(:first-child),.sa-dl td:not(:first-child){text-align:right;}
  .sa-dtot{display:grid;grid-template-columns:1fr auto;gap:4px 18px;margin-left:auto;min-width:220px;} .sa-dtot .t{font-size:15px;font-weight:800;}
  @media(max-width:760px){ .sa-kpis{grid-template-columns:1fr 1fr;} .sa-g2{grid-template-columns:1fr;} }`; document.head.appendChild(css);
  return {TABS,html,wire,rows,settings};
})();
