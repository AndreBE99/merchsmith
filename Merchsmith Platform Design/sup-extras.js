/* ============================================================
   sup-extras.js — supplier improvements (Dec 2026, supplier audit Phase 3)
     #tab=performance   I2 scorecard: on-time dispatch, acknowledgement speed, proof turnaround, problem rate, enquiry response
     #tab=closures      I3 closures and holidays: the shared work calendar (work-calendar.js, owner 'sup:<name>'), so
                        distributors' lead times and delivery-date checks skip the supplier's closures automatically
     #tab=reservations  I6 stock reservations from stock replies (MSSUPENQ.reservations): active, expired, released early
     #tab=distributors  I1 the distributors this supplier works with: their orders, money owed, payment and purchasing terms
   Reads ms-orders, ms-order-ops, MSSUPENQ, MSSUPACC, MSPOTERMS, MSCAL, ORG_DATA.
   window.MSSUPX: TABS · html(tab,sup) · wire(tab,root,sup,redraw,toast) · scorecard(sup)
   ============================================================ */
window.MSSUPX=window.MSSUPX||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const gbp=n=>'£'+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fD=d=>{ if(!d) return '—'; const x=new Date(d); return isNaN(x)?'—':x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const fDT=d=>new Date(d).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const H=36e5, DAY=864e5, DIST='Mojo Promotions';
  const TABS={performance:'Performance',closures:'Closures & holidays',reservations:'Stock reservations',distributors:'Distributors'};
  const SUBS={performance:'How you’re doing on the orders and enquiries distributors send you through Merchsmith.',closures:'Days you can’t produce or dispatch. Distributors’ lead times and delivery-date checks skip them automatically, so fewer dates need asking.',
    reservations:'Stock you’ve held for distributors when answering a stock check. Reservations end on their date, or release them early.',distributors:'Everyone who orders from you through Merchsmith. Open one to see the company, its people and the terms they work to.'};
  const supOf=l=>l.supOv||l.supplier||'';

  /* ---------- I2 scorecard ---------- */
  function scorecard(sup){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}); const ack=[], proof=[]; let shipped=0, onTime=0, delivered=0, problems=0;
    O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return; (o.lines||[]).forEach((l,i)=>{ if(supOf(l)!==sup) return; const L=x.lines[i]||{}, t=L.t||{}; if(!L.st||L.st==='received'||L.cancelled) return;
        if(t.sent&&t.ack) ack.push((new Date(t.ack)-new Date(t.sent))/H);
        if(t.ack&&t.proof) proof.push((new Date(t.proof)-new Date(t.ack))/DAY);
        if(['dispatch','delivered'].includes(L.st)){ shipped++; const disp=L.oa&&L.oa.dispatch?new Date(L.oa.dispatch):null, sh=L.tracking&&L.tracking.at?new Date(L.tracking.at):null; if(!disp||!sh||sh<=new Date(+disp+DAY)) onTime++; }
        if(L.st==='delivered') delivered++; });
      problems+=(x.supPrb||[]).filter(z=>z.sup===sup).length; });
    const E=window.MSSUPENQ?MSSUPENQ.list({supplier:sup}).filter(e=>e.reply&&e.reply.at):[], resp=E.map(e=>(new Date(e.reply.at)-new Date(e.at))/H).filter(v=>v>=0);
    const r=(v,d)=>v==null?null:Math.round(v*(d||1))/(d||1);
    return [
      {k:'ontime',t:'On-time dispatch',v:shipped?Math.round(onTime/shipped*100):null,u:'%',goal:95,hi:true,n:shipped+' shipped',why:'Shipped by the dispatch date on your acknowledgement. The Recommended range checks lead times against this.'},
      {k:'ack',t:'Acknowledgement time',v:r(avg(ack),10),u:' hrs',goal:24,hi:false,n:ack.length+' orders',why:'From the purchase order being sent to your acknowledgement.'},
      {k:'proof',t:'Proof turnaround',v:r(avg(proof),10),u:' days',goal:3,hi:false,n:proof.length+' proofs',why:'From your acknowledgement to your proof.'},
      {k:'prob',t:'Problem rate',v:delivered?Math.round(problems/delivered*1000)/10:null,u:'%',goal:2,hi:false,few:delivered<10,n:problems+' of '+delivered+' delivered'+(delivered<10?' · too few to judge yet':''),why:'Orders a distributor reported a problem with.'},
      {k:'enq',t:'Enquiry response',v:r(avg(resp),10),u:' hrs',goal:4,hi:false,n:resp.length+' answered',why:'From a stock, delivery or quote enquiry to your answer.'}]; }
  function performanceHTML(sup){ const S=scorecard(sup), ok=m=>m.v==null||m.few?null:(m.hi?m.v>=m.goal:m.v<=m.goal);
    return `<div class="sx-score">${S.map(m=>`<div class="sx-m ${ok(m)==null?'':ok(m)?'ok':'bad'}"><span>${m.t}</span><b>${m.v==null?'—':m.v+m.u}</b><small>Target ${m.hi?'at least ':'under '}${m.goal}${m.u} · ${esc(m.n)}</small><p>${esc(m.why)}</p></div>`).join('')}</div>
      <div class="card" style="margin-top:16px"><h2>Who sees this</h2><p class="ch" style="margin:0">You and Merchsmith. Distributors see a summary on your supplier record (on-time delivery and response speed), and Merchsmith uses it when reviewing products for the Recommended range. Figures cover orders placed through Merchsmith only.</p></div>`; }

  /* ---------- I3 closures ---------- */
  function closuresHTML(sup){ if(!window.MSCAL) return '<div class="card">The work calendar isn’t available on this page.</div>';
    return `<div class="card sx-cal">${MSCAL.section('sup:'+sup,{editable:true,note:'Add your Christmas shutdown, factory holidays and any days you can’t dispatch. Distributors see the effect in lead times straight away.'})}</div>`; }

  /* ---------- I6 reservations ---------- */
  let resF='active';
  function reservationsHTML(sup){ const R=window.MSSUPENQ?MSSUPENQ.reservations(sup):[], A=R.filter(r=>r.st==='active'), shown=resF==='active'?A:R.filter(r=>r.st!=='active');
    const ST={active:['Reserved','b-rec'],expired:['Ended','b-none'],released:['Released early','b-pend']};
    return `<div class="sa-segs">${[['active','Reserved',A.length],['ended','Ended',R.length-A.length]].map(([k,l,n])=>`<button class="sa-seg${resF===k?' on':''}" data-sxres="${k}">${l} · ${n}</button>`).join('')}</div>
      ${shown.length?`<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl" style="min-width:860px"><thead><tr><th>Product</th><th>Quantity</th><th>For</th><th>Until</th><th>Status</th><th></th></tr></thead><tbody>
        ${shown.map(({e,until,st})=>`<tr><td><b>${esc(e.product)}</b>${e.variant?`<div class="sa-sm">${esc(e.variant)}</div>`:''}</td><td>${e.qty?Number(e.qty).toLocaleString('en-GB'):'—'}</td><td><div style="display:flex;gap:9px;align-items:flex-start">${(window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(e.from,26):'')}<div>${esc(e.from)}<div class="sa-sm">${esc(e.by||'')}${e.project?' · '+esc(e.project):''}</div></div></div></td>
          <td>${until?fDT(until):esc(e.reply.reservedUntilDisplay)}</td><td><span class="badge ${ST[st][1]}">${ST[st][0]}</span>${e.reply.released?`<div class="sa-sm">${fD(e.reply.released.at)}</div>`:''}</td>
          <td style="text-align:right">${st==='active'?`<button class="sa-btn sm gh" data-sxrel="${esc(e.id)}">Release</button>`:''}</td></tr>`).join('')}</tbody></table></div>`
        :`<div class="card"><h3 style="margin:0 0 4px">${resF==='active'?'No stock reserved':'Nothing has ended yet'}</h3><p class="ch" style="margin:0">When you answer a stock check and hold stock until a date, it shows here. The distributor sees the same reservation on their project.</p></div>`}`; }

  /* ---------- I1 distributors ---------- */
  function dists(sup){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}), D={}; const g=n=>D[n]=D[n]||{name:n,orders:new Set(),open:0,openVal:0,last:null,people:new Set()};
    O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return; (o.lines||[]).forEach((l,i)=>{ const L=x.lines[i]||{}; if(supOf(l)!==sup||!L.st||L.st==='received'||L.cancelled) return; const d=g(o.distributor||DIST); d.orders.add(o.id);
        if(!d._am){ d._am=1; } if((o.distributor||DIST)===DIST){ try{ const a=window.MSAM&&MSAM.get?MSAM.get(o.customer||'citrix'):null; if(a&&a.n) d.people.add(a.n); }catch(e){} } if(!['dispatch','delivered'].includes(L.st)){ d.open++; d.openVal+=(+l.cost||0)*(+l.qty||0); } const at=L.t&&L.t.sent; if(at&&(!d.last||at>d.last)) d.last=at; });
      ['supPrb','supChase'].forEach(f=>(x[f]||[]).forEach(z=>{ if(z.sup===sup&&z.by) g(o.distributor||DIST).people.add(z.by); })); });
    (window.MSSUPENQ?MSSUPENQ.list({supplier:sup}):[]).forEach(e=>{ const d=g(e.from||DIST); if(e.by) d.people.add(e.by); });
    const DF0=window.MSSUPDIST?MSSUPDIST.get():''; if(DF0) MSSUPDIST.set(''); const inv=window.MSSUPACC?MSSUPACC.rows(sup):[]; if(DF0) MSSUPDIST.set(DF0); Object.values(D).forEach(d=>{ const mine=inv.filter(r=>r.dist===d.name&&r.inv&&r.st!=='paid'); d.owed=mine.reduce((a,r)=>a+(+r.inv.amount||0)*1.2,0); d.overdue=mine.filter(r=>r.st==='overdue').length; });
    return Object.values(D); }
  // company and people for each distributor. Mojo Promotions comes from its own profile (MSORG / MSORGD) and team (ORG_DATA.mojoTeams,
  // with edits from people.js); Northgate Merch is a fictional second demo distributor (Dec 2026).
  const NG={name:'Northgate Merch',legalName:'Northgate Merch Ltd',companyNo:'11482903',vat:'GB 318 5521 07',address:'Unit 7, Calls Landing\n36 The Calls\nLeeds LS2 7EW',website:'northgatemerch.co.uk',phone:'0113 360 2281',email:'orders@northgatemerch.co.uk',about:'Branded merchandise for events, universities and the public sector across the North.',since:'2025',
    teams:[{name:'Leadership',users:[{n:'Ruth Okafor',title:'Managing Director',role:'Admin',email:'ruth@northgatemerch.co.uk',tel:'+44 7700 900310',status:'active'}]},{name:'Accounts',users:[{n:'Hannah Lowe',title:'Account Manager',role:'Account Manager',email:'hannah@northgatemerch.co.uk',tel:'+44 7700 900322',status:'active'},{n:'Dev Patel',title:'Purchasing',role:'Production Manager',email:'dev@northgatemerch.co.uk',tel:'+44 7700 900335',status:'active'}]}]};
  function company(name){ if(name==='Northgate Merch') return NG;
    let c={}; try{ c=(window.MSORG&&MSORG.get?MSORG.get('distributor'):null)||(window.MSORGD&&MSORGD.get?MSORGD.get('distributor'):null)||{}; }catch(e){}
    const a=(c.addresses||[]).find(x=>x.isDefault)||(c.addresses||[])[0], addr=c.address||(a?[a.addr1,a.addr2,[a.city,a.postcode].filter(Boolean).join(' ')].filter(Boolean).join('\n'):'LCB Depot, Rutland Street\nLeicester LE1 1RE');
    let teams=JSON.parse(JSON.stringify((window.ORG_DATA&&ORG_DATA.mojoTeams)||[])); try{ if(window.MSPEOPLE&&MSPEOPLE.hydrate) MSPEOPLE.hydrate('mojo',teams); }catch(e){}
    return {name:c.tradingName||c.name||'Mojo Promotions',legalName:c.legalName||'Mojo Promotions Ltd',companyNo:c.companyNo||'07190296',vat:c.vat||'GB986749539',address:addr,website:c.website||'mojopromotions.co.uk',phone:c.phone||'0116 410 5544',email:c.contactEmail||'sales@mojopromotions.co.uk',about:c.about||'Sustainable promotional merchandise, branded in-house and delivered on time.',logo:c.logoSq||c.logo||'',since:'2022',teams}; }
  const people=C=>(C.teams||[]).flatMap(t=>(t.users||[]).filter(u=>u&&u.n&&u.status!=='deactivated'&&u.status!=='removed').map(u=>Object.assign({team:t.name},u)));
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const hue=n=>[...String(n)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360;
  const mark=(C,sz)=>!C.logo&&window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(C.name,sz):C.logo?`<span class="sx-lg" style="width:${sz}px;height:${sz}px"><img src="${esc(C.logo)}" alt=""></span>`:(window.MSLOGOS&&MSLOGOS.has&&MSLOGOS.has(C.name)?`<span class="sx-lg" style="width:${sz}px;height:${sz}px">${MSLOGOS.svg(C.name,sz)}</span>`:`<span class="sx-lg ini" style="width:${sz}px;height:${sz}px;background:hsl(${hue(C.name)} 45% 42%)">${esc(ini(C.name))}</span>`);
  const face=u=>{ let src=''; try{ src=(window.MSPEOPLE&&MSPEOPLE.photo?MSPEOPLE.photo(u):'')||''; }catch(e){} return src?`<span class="sx-av" style="background:hsl(${hue(u.n)} 40% 45%)"><img src="${esc(src)}" alt="" onerror="this.parentNode.classList.add('ini');this.parentNode.textContent='${esc(ini(u.n))}'"></span>`:`<span class="sx-av ini" style="background:hsl(${hue(u.n)} 40% 45%)">${esc(ini(u.n))}</span>`; };
  const hashD=()=>{ const m=location.hash.match(/[#&]d=([^&]+)/); return m?decodeURIComponent(m[1]):''; };
  const city=a=>String(a||'').split(/\n|,/).map(x=>x.trim()).filter(Boolean).pop().replace(/\s*[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/,'');
  function distributorsHTML(sup){ const L=dists(sup), one=hashD(); if(one){ const d=L.find(x=>x.name===one); if(d) return distHTML(sup,d); }
    if(!L.length) return `<div class="card"><h3 style="margin:0 0 4px">No distributors yet</h3><p class="ch" style="margin:0">When a distributor sends you a purchase order or an enquiry, they appear here.</p></div>`;
    return `<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl sx-dt" style="min-width:980px"><thead><tr><th>Distributor</th><th>Location</th><th>Your contacts there</th><th>Orders</th><th>Open items</th><th>Owed to you</th><th>Last order</th><th></th></tr></thead><tbody>
      ${L.map(d=>{ const C=company(d.name); return `<tr data-sxd="${esc(d.name)}" title="Open ${esc(d.name)}"><td><span class="sx-cn">${mark(C,32)}<span><b>${esc(C.name)}</b><small>${esc(C.website)}</small></span></span></td><td>${esc(city(C.address))}</td>
        <td>${d.people.size?[...d.people].slice(0,3).map(esc).join(', ')+(d.people.size>3?' +'+(d.people.size-3):''):'<span class="sa-sm">—</span>'}</td><td>${d.orders.size}</td><td>${d.open}${d.open?`<div class="sa-sm">${gbp(d.openVal)} at cost</div>`:''}</td>
        <td>${gbp(d.owed)}${d.overdue?`<div class="sa-sm" style="color:#b42318">${d.overdue} overdue</div>`:''}</td><td>${d.last?fD(d.last):'—'}</td><td style="text-align:right"><span class="sx-chev">›</span></td></tr>`; }).join('')}</tbody></table></div>`; }
  function distHTML(sup,d){ const C=company(d.name), U=people(C), O=(window.ORG_DATA&&ORG_DATA.suppliers||[]).find(s=>s.name===sup)||{}, T=window.MSPOTERMS?MSPOTERMS.get():[];
    return `<a class="sx-back" href="Merchsmith Supplier Portal.html#tab=distributors">‹ All distributors</a>
      <div class="sx-hero">${mark(C,56)}<div><h2>${esc(C.name)}</h2><p class="ch" style="margin:0">${esc(C.about||'')}</p></div>
        <div class="sx-dl">${[["Orders","Merchsmith Orders.html"],["Enquiries","Merchsmith Supplier Portal.html#tab=enquiries"],["Invoices","Merchsmith Supplier Portal.html#tab=invoices"],["Statement","Merchsmith Supplier Portal.html#tab=statements"]].map(([t,h])=>`<a href="${h}" data-sxdist="${esc(d.name)}">${t}</a>`).join('')}</div></div>
      <div class="sa-kpis sm">${[['Orders',d.orders.size,d.last?'last '+fD(d.last):'none yet'],['Open items',d.open,gbp(d.openVal)+' at cost'],['Owed to you',gbp(d.owed),d.overdue?d.overdue+' overdue':'none overdue'],['Payment terms',esc(O.paymentTerms||'30 days from invoice'),'from invoice date']].map(([l,v,s])=>`<div class="sa-kpi${l==='Owed to you'&&d.overdue?' warn':''}"><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join('')}</div>
      <div class="sx-two"><div class="card"><h2>Company</h2><div class="kv"><span class="k">Trading name</span><span class="v">${esc(C.name)}</span><span class="k">Legal name</span><span class="v">${esc(C.legalName)}</span><span class="k">Company number</span><span class="v">${esc(C.companyNo)}</span><span class="k">VAT number</span><span class="v">${esc(C.vat)}</span>
          <span class="k">Address</span><span class="v">${esc(C.address).replace(/\n/g,'<br>')}</span><span class="k">Phone</span><span class="v"><a href="tel:${esc(String(C.phone).replace(/\s/g,''))}">${esc(C.phone)}</a></span><span class="k">Email</span><span class="v"><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></span><span class="k">Website</span><span class="v"><a href="https://${esc(C.website)}" target="_blank" rel="noopener">${esc(C.website)}</a></span></div>
          </div>
        <div class="card"><h2>People <span class="sx-n">${U.length}</span></h2><p class="ch" style="margin:0 0 10px">Everyone at ${esc(C.name)} on Merchsmith. People who’ve sent you orders or enquiries are marked.</p>
          <div class="sx-ppl">${U.sort((a,b)=>(d.people.has(b.n)?1:0)-(d.people.has(a.n)?1:0)||a.n.localeCompare(b.n)).map(u=>`<div class="sx-p">${face(u)}<div class="sx-pi"><b>${esc(u.n)}${d.people.has(u.n)?' <span class="sx-tag">Works with you</span>':''}${u.status==='invited'?' <span class="sx-tag mu">Invited</span>':''}</b><small>${esc(u.title||u.role||'')}${u.team?' · '+esc(u.team):''}</small></div>
            <div class="sx-pc">${u.email?`<a href="mailto:${esc(u.email)}">${esc(u.email)}</a>`:''}${u.tel?`<a href="tel:${esc(String(u.tel).replace(/\s/g,''))}">${esc(u.tel)}</a>`:''}</div><a class="sx-msg" href="Merchsmith Chats.html" title="Message ${esc(u.n)}">Message</a></div>`).join('')}</div></div></div>`; }

  function html(tab,sup){ return `<p class="psub" style="margin:-6px 0 16px">${SUBS[tab]||''}</p>`+(tab==='performance'?performanceHTML(sup):tab==='closures'?closuresHTML(sup):tab==='reservations'?reservationsHTML(sup):distributorsHTML(sup)); }
  function wire(tab,root,sup,redraw,toast){ toast=toast||(()=>{});
    root.querySelectorAll('tr[data-sxd]').forEach(tr=>tr.onclick=()=>{ location.hash='tab=distributors&d='+encodeURIComponent(tr.dataset.sxd); });
    root.querySelectorAll('[data-sxdist]').forEach(a=>a.onclick=()=>{ if(window.MSSUPDIST) MSSUPDIST.set(a.dataset.sxdist); });   /* opens that page filtered to this distributor */
    root.querySelectorAll('[data-sxres]').forEach(b=>b.onclick=()=>{ resF=b.dataset.sxres; redraw(); });
    root.querySelectorAll('[data-sxrel]').forEach(b=>b.onclick=()=>{ if(!confirm('Release this reservation?\n\nThe stock goes back on general sale and the distributor is told.')) return; const e=MSSUPENQ.release(b.dataset.sxrel); toast('Released · '+(e?e.from:'the distributor')+' has been told'); redraw(); }); }

  const css=document.createElement('style'); css.textContent=`
  .sx-score{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;}
  .sx-m{background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;} .sx-m>span{font-size:12.5px;font-weight:700;color:var(--text-soft,#6a6a73);}
  .sx-m b{font-family:var(--serif,Georgia);font-weight:500;font-size:30px;} .sx-m.ok b{color:#1e6b3a;} .sx-m.bad b{color:#b42318;} .sx-m small{font-size:12px;color:var(--text-soft,#6a6a73);} .sx-m p{font-size:12.5px;margin:6px 0 0;line-height:1.45;}
  .sx-d{margin-bottom:16px;} .sx-dh{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;} .sx-dh h2{margin:0 0 2px;} .sx-dl{display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start;}
  .sx-dl a{font-size:12.5px;font-weight:800;text-decoration:none;color:var(--ink,#22233a);border:1.5px solid var(--line-soft,#e6e4dc);border-radius:9px;padding:6px 11px;}
  .sx-dt tr[data-sxd]{cursor:pointer;} .sx-dt tr[data-sxd]:hover td{background:var(--paper,#f7f6f2);} .sx-cn{display:flex;gap:10px;align-items:center;} .sx-cn>span:last-child{display:flex;flex-direction:column;} .sx-cn small{font-size:12px;color:var(--text-soft,#6a6a73);} .sx-chev{font-size:20px;color:var(--text-soft,#6a6a73);}
  .sx-lg{display:inline-grid;place-items:center;border-radius:10px;overflow:hidden;flex:none;background:#fff;border:1px solid var(--line-soft,#e6e4dc);} .sx-lg img{width:100%;height:100%;object-fit:contain;} .sx-lg.ini{color:#fff;font-weight:800;font-size:12px;border:0;}
  .sx-back{display:inline-block;font-weight:800;font-size:13px;color:var(--periwinkle-deep,#4b4fb8);text-decoration:none;margin:0 0 12px;}
  .sx-hero{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:0 0 6px;} .sx-hero>div:nth-child(2){flex:1;min-width:260px;} .sx-hero h2{margin:0 0 2px;font-family:var(--serif,Georgia);font-weight:500;font-size:28px;}
  .sx-two{display:grid;grid-template-columns:minmax(300px,1fr) minmax(380px,1.4fr);gap:16px;align-items:start;} .sx-two .card a{color:var(--periwinkle-deep,#4b4fb8);font-weight:700;text-decoration:none;}
  .sx-n{font-family:Mulish,sans-serif;font-size:13px;font-weight:800;background:var(--paper,#f7f6f2);border-radius:999px;padding:2px 9px;vertical-align:middle;}
  .sx-ppl{display:flex;flex-direction:column;} .sx-p{display:grid;grid-template-columns:36px 1fr auto auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line-soft,#e6e4dc);}
  .sx-av{width:36px;height:36px;border-radius:50%;overflow:hidden;display:grid;place-items:center;} .sx-av img{width:100%;height:100%;object-fit:cover;} .sx-av.ini{color:#fff;font-weight:800;font-size:12px;}
  .sx-pi{display:flex;flex-direction:column;min-width:0;} .sx-pi b{font-size:14px;} .sx-pi small{font-size:12.5px;color:var(--text-soft,#6a6a73);} .sx-pc{display:flex;flex-direction:column;align-items:flex-end;font-size:12.5px;}
  .sx-tag{font-size:11px;font-weight:800;border-radius:999px;padding:2px 8px;background:#e3f4ec;color:#1d7c4d;margin-left:4px;} .sx-tag.mu{background:#eef0f4;color:#475467;}
  .sx-msg{font-size:12.5px;font-weight:800;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:9px;padding:6px 11px;color:var(--ink,#22233a)!important;}
  @media(max-width:1100px){ .sx-two{grid-template-columns:1fr;} }
  .sx-terms summary{cursor:pointer;font-weight:700;font-size:13px;} .sx-terms ol{font-size:13px;line-height:1.5;margin:8px 0 0;padding-left:20px;} .sx-cal{max-width:760px;}`; document.head.appendChild(css);
  return {TABS,html,wire,scorecard,company,people,face,mark};
})();
