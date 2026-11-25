/* ============================================================
   sus-page.js — Merchsmith Sustainability.html (prototype, Nov 2026)
   Distributor:   Overview · Your range · Projects & orders · Pillars · Settings (show scores, colourway)
   Platform Admin (?scope=platform): Overview · Data quality · Scoring rules · Default design
   Deep links: #tab=<id>
   Scores come from MSSUS (sus-score.js) over the product data in MSSUSDATA (sus-data.js).
   ============================================================ */
(function(){
  const M=window.MSSUS, root=document.getElementById('susRoot'); if(!M||!root) return;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ROLE=(window.MSID&&MSID.current&&MSID.current())||'distributor';
  const ADMIN=ROLE==='admin', SUPV=ROLE==='supplier', CUSTV=ROLE==='customer', DISTV=!ADMIN&&!SUPV&&!CUSTV;
  const WHO=ADMIN?'admin':SUPV?'supplier':CUSTV?'customer':'distributor';
  const H=window.MSSUSHIST, E=window.MSSUSED, SD=window.MSSUSDATA;
  const CUST='citrix', CUSTNAME='Citrix';
  // the signed-in supplier: same rule as the Supplier Portal (falls back to the largest feed supplier when the demo one is thin)
  const SUP=(()=>{ try{ const subs=MSCAT.suppliers(), pref=(window.MSID&&MSID.SUPPLIER&&MSID.SUPPLIER.name)||'BagWorks UK', hit=subs.find(s=>s.name===pref);
    if(hit&&hit.count>=10) return hit.name; return (subs.slice().sort((a,b)=>b.count-a.count)[0]||{name:pref}).name; }catch(e){ return 'BagWorks UK'; } })();
  const ORG=ADMIN?'Merchsmith':SUPV?SUP:CUSTV?CUSTNAME:'Mojo Promotions';
  document.querySelectorAll('.crumb-org').forEach(e=>{ e.textContent=ORG; });
  const gbp=n=>'£'+Math.round(n).toLocaleString('en-GB');
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
  const wavg=(a,w)=>{ const W=a.reduce((s,x)=>s+w(x),0); return W?a.reduce((s,x)=>s+x.s.total*w(x),0)/W:0; };
  const toast=m=>{ const t=document.getElementById('toast'); if(!t) return; t.textContent=m; t.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('on'),2200); };
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const PUT=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const BANDCOL=['#1d7c4d','#6aa84f','#d9a441','#e3846f','#c0392b'];

  // the products each audience looks at
  function products(){ let L=[]; try{
      if(ADMIN) L=MSCAT.all();
      else if(SUPV) L=MSCAT.all().filter(p=>p.supplier===SUP);
      else if(CUSTV){ const ids=new Set(H?H.rows({cust:CUST}).map(r=>r.pid):[]); L=MSCAT.all().filter(p=>ids.has(p.id)); }
      else { L=MSCAT.distRange?MSCAT.distRange():[]; if(!L.length) L=MSCAT.all(); } }catch(e){}
    return L.map(p=>({p,s:M.score(p),u:p.usage||{projects:0,orders:0,units:0}})); }
  // their sales (or, for a customer, their purchases) over time
  const histRows=()=>!H?[]:ADMIN?H.rows():SUPV?H.rows({supplier:SUP}):CUSTV?H.rows({cust:CUST}):H.rows({pids:new Set(products().map(r=>r.p.id))});
  const bands=()=>M.rules().labels.slice().sort((a,b)=>b[0]-a[0]);
  const pendingN=()=>SD&&SD.pending?SD.pending().length:0;

  const TABS=ADMIN?[['overview','Platform overview'],['progress','Progress over time'],['products','Products'],['review','Review'+(pendingN()?' ('+pendingN()+')':'')],['quality','Data quality'],['rules','Scoring rules'],['certs','Certifications'],['rulespage','Rules page'],['design','Default design']]
    :SUPV?[['overview','Overview'],['progress','Progress over time'],['products','Your products'],['mycerts','Certifications']]
    :CUSTV?[['overview','Overview'],['progress','Progress over time'],['products','What you buy']]
    :[['overview','Overview'],['progress','Progress over time'],['range','Your range'],['activity','Projects & orders'],['pillars','Pillars'],['settings','Settings']];
  document.getElementById('susSub').textContent=ADMIN
    ?'Sustainability across every product on Merchsmith: the data behind each score, supplier changes to review, the rules that score them and the default look of the Evermerch panel.'
    :SUPV?'How your products score, what data is missing, and how your sales of more sustainable products are changing. Changes you make are reviewed by Merchsmith before scores update.'
    :CUSTV?'The sustainability of what '+CUSTNAME+' buys, how it is changing over time, greener swaps, and a report for your own sustainability reporting.'
    :'How sustainable your store range is, how much of it your customers choose, and how the Evermerch score shows in your store.';
  let TAB=(location.hash.match(/tab=(\w+)/)||[])[1]; if(!TABS.find(t=>t[0]===TAB)) TAB=TABS[0][0];

  function render(){
    if(CUSTV&&!M.dist().show){ root.innerHTML='<div class="su-card" style="margin-top:22px"><h3>Sustainability isn’t switched on</h3><p class="su-note">Mojo Promotions hasn’t turned on sustainability scores for your store yet.</p></div>'; return; }
    root.innerHTML=`<div class="su-tabs">${TABS.map(([k,t])=>`<button class="su-tab${k===TAB?' on':''}" data-sutab="${k}">${t}</button>`).join('')}</div><div class="su-body">${(VIEWS[TAB]||VIEWS.overview)()}</div>`;
    (WIRE[TAB]||(()=>{}))(); }
  root.addEventListener('click',e=>{ const t=e.target.closest('[data-sutab]'); if(t){ TAB=t.dataset.sutab; history.replaceState(null,'','#tab='+TAB); render(); } });
  window.addEventListener('hashchange',()=>{ const t=(location.hash.match(/tab=(\w+)/)||[])[1]; if(t&&t!==TAB&&TABS.find(x=>x[0]===t)){ TAB=t; render(); } });
  window.addEventListener('ms-sus-change',()=>{ M.recalc(); });

  // ---------- building blocks ----------
  const kpi=(v,l,sub)=>`<div class="su-kpi"><b>${v}</b><span>${l}</span>${sub?`<small>${sub}</small>`:''}</div>`;
  function bandBar(rows,weight){ weight=weight||(()=>1); const B=bands(), tot=rows.reduce((s,r)=>s+weight(r),0)||1;
    const seg=B.map(([min,lab],i)=>{ const hi=i?B[i-1][0]:101, v=rows.filter(r=>r.s.shown>=min&&r.s.shown<hi).reduce((s,r)=>s+weight(r),0); return {lab,min,hi,v,pc:v/tot*100,c:BANDCOL[i]||'#999'}; });
    return `<div class="su-stack">${seg.filter(x=>x.v).map(x=>`<i style="width:${x.pc}%;background:${x.c}" title="${esc(x.lab)}: ${Math.round(x.pc)}%"></i>`).join('')}</div>
      <div class="su-leg">${seg.map(x=>`<span><i style="background:${x.c}"></i>${esc(x.lab)} <em>${x.min}${x.hi>100?'+':'–'+(x.hi-1)}</em> <b>${Math.round(x.pc)}%</b></span>`).join('')}</div>`; }
  function pillarBars(rows){ const T=M.theme(ADMIN?'admin':'dist');
    return `<div class="su-pbars">${M.PILLARS.map((P,i)=>{ const xs=rows.map(r=>r.s.pillars[i]), a=avg(xs.map(x=>x.score)), na=xs.filter(x=>x.na).length;
      return `<div class="su-pl">${esc(P.t)}</div><div class="su-pt"><i style="width:${a/5*100}%;background:${T.bars[i]}"></i></div><div class="su-pv"><b>${a.toFixed(1)}</b>/5${na?` <em>${na} Data NA</em>`:''}</div>`; }).join('')}</div>`; }
  const scoreChip=s=>`<span class="su-chip" style="--c:${BANDCOL[bands().findIndex(b=>s.shown>=b[0])]||'#999'}">${s.shown}<small>${esc(s.label)}</small></span>`;
  const dots=s=>`<span class="su-dots">${s.pillars.map(x=>`<i class="${x.na?'na':''}" title="${esc(x.t)}: ${x.na?'Data NA':x.score+'/5'}" style="--h:${x.na?0:x.score/5*100}%"></i>`).join('')}</span>`;
  const evid=s=>`<span class="su-ev ${s.completeness.toLowerCase()}">${s.completeness}</span>`;
  function table(rows,opts){ opts=opts||{};
    return `<div class="su-tbl"><div class="su-tr su-th"><span>Product</span><span>Score</span><span>Pillars</span><span>Evidence</span>${opts.value?'<span>Ordered value</span>':''}</div>
      ${rows.map(r=>`<div class="su-tr" data-supid="${esc(r.p.id)}"><span><b>${esc(r.p.name)}</b><small>${esc(r.p.supplier||'')} · ${esc(r.p.dept||'')}</small></span><span>${scoreChip(r.s)}</span><span>${dots(r.s)}</span><span>${evid(r.s)}</span>${opts.value?`<span>${gbp(r.u.units*(r.p.priceFrom||0))}</span>`:''}</div>`).join('')||'<div class="su-empty">No products.</div>'}</div>`; }
  function openProduct(id){ const r=products().find(x=>x.p.id===id)||(MSCAT.get&&MSCAT.get(id)?{p:MSCAT.get(id)}:null); if(!r) return;
    const w=document.createElement('div'); w.className='su-scrim'; w.innerHTML=`<div class="su-modal"><button class="su-x" aria-label="Close">×</button>${M.panelHTML(r.p,{forWho:ADMIN?'admin':'dist',compact:true,open:true})}
      <div class="su-mfoot"><p class="su-mnote">${r.s&&r.s.generated?'Generated sample data. ':''}Scores come from the product’s sustainability data; a missing group shows as Data NA and scores 0.</p>${ADMIN||SUPV&&r.p.supplier===SUP?`<button class="su-btn sm" data-sedit="${esc(r.p.id)}">${ADMIN?'Edit sustainability data':'Update data'}</button>`:''}</div></div>`;
    document.body.appendChild(w); w.onclick=e=>{ if(e.target===w||e.target.closest('.su-x')) w.remove(); const ed=e.target.closest('[data-sedit]'); if(ed){ w.remove(); editProduct(ed.dataset.sedit); } }; }
  root.addEventListener('click',e=>{ const r=e.target.closest('[data-supid]'); if(r) openProduct(r.dataset.supid); });

  // ---------- views ----------
  const VIEWS={}, WIRE={};
  VIEWS.overview=()=>{ if(CUSTV) return custOverview(); if(SUPV) return supOverview();
    const R=products(), S=R.map(r=>r.s), top=bands()[1]?bands()[1][0]:60;
    const good=R.filter(r=>r.s.shown>=top).length, comp=R.filter(r=>r.s.completeness==='Complete').length, na=R.filter(r=>r.s.pillars.some(x=>x.na)).length;
    const used=R.filter(r=>r.u.orders>0), val=used.reduce((s,r)=>s+r.u.units*(r.p.priceFrom||0),0);
    const best=R.slice().sort((a,b)=>b.s.total-a.s.total).slice(0,5), worst=R.slice().sort((a,b)=>a.s.total-b.s.total).slice(0,5);
    const sup=ADMIN?bySupplier(R):'';
    return `<div class="su-kpis">
        ${kpi(Math.round(avg(S.map(s=>s.total))),'Average score','out of 100 · '+esc(M.labelFor(Math.round(avg(S.map(s=>s.total))))))}
        ${kpi(R.length,ADMIN?'Products on the platform':'Products in your range')}
        ${kpi(Math.round(good/(R.length||1)*100)+'%','Scored '+esc(bands()[1]?bands()[1][1]:'Good')+' or better',good+' products')}
        ${kpi(Math.round(comp/(R.length||1)*100)+'%','Complete evidence',na+' with Data NA')}
        ${kpi(Math.round(wavg(used,r=>r.u.units*(r.p.priceFrom||0))),'Order-value score','weighted by '+gbp(val)+' ordered')}
      </div>
      ${ADMIN&&pendingN()?`<div class="su-alert"><b>${pendingN()} supplier change${pendingN()===1?'':'s'} waiting for review.</b> Scores don’t change until you approve them. <a href="#tab=review" data-sugo="review">Review now →</a></div>`:''}
      ${goalsHTML()}
      <div class="su-grid2">
        <div class="su-card"><h3>Score bands</h3><p class="su-note">Share of ${ADMIN?'all products':'your range'} in each band.</p>${bandBar(R)}</div>
        <div class="su-card"><h3>Pillar averages</h3><p class="su-note">Average 0–5 score per pillar. Data NA counts as 0.</p>${pillarBars(R)}</div>
      </div>
      <div class="su-grid2">
        <div class="su-card"><h3>Highest scoring</h3>${table(best)}</div>
        <div class="su-card"><h3>Lowest scoring</h3>${table(worst)}</div>
      </div>
      ${sup}`; };

  // ---- customer overview: what they buy ----
  function greener(r,pool){ const lim=(bands()[1]||[60])[0]; return pool.filter(x=>x.p.dept===r.p.dept&&x.p.id!==r.p.id&&x.s.shown>=Math.max(lim,r.s.shown+15)).sort((a,b)=>b.s.total-a.s.total)[0]; }
  function custOverview(){ const R=products(), HR=histRows(), Y=H.periodRange('ytd').cur, st=H.stats(HR,Y), top=bands()[1]||[60,'Good'];
    const spend={}; HR.filter(r=>r.m>=Y[0]&&r.m<=Y[1]).forEach(r=>{ spend[r.pid]=(spend[r.pid]||0)+r.value; });
    let range=[]; try{ range=(MSCAT.distRange?MSCAT.distRange():MSCAT.all()).map(p=>({p,s:M.score(p)})); }catch(e){}
    const swaps=R.filter(r=>r.s.shown<top[0]&&spend[r.p.id]).sort((a,b)=>(spend[b.p.id]||0)-(spend[a.p.id]||0)).map(r=>({r,alt:greener(r,range)})).filter(x=>x.alt).slice(0,5);
    return `<div class="su-kpis">
        ${kpi(Math.round(st.score),'Average score of what you buy','spend-weighted · '+esc(H.periodRange('ytd').label.cur))}
        ${kpi(Math.round(st.goodShare*100)+'%','Spend on '+esc(top[1])+' or better',gbp(st.goodValue)+' of '+gbp(st.value))}
        ${kpi(gbp(st.value),'Spend this year')}
        ${kpi(R.length,'Products bought','scored by Evermerch')}
      </div>
      ${goalsHTML()}
      <div class="su-card"><h3>Greener swaps <small>from your store</small></h3><p class="su-note">Products you buy that score below ${top[0]}, with a higher-scoring alternative in the same category.</p>
        ${swaps.length?`<div class="su-swaps">${swaps.map(({r,alt})=>`<div class="su-swap"><div data-supid="${esc(r.p.id)}"><b>${esc(r.p.name)}</b>${scoreChip(r.s)}<small>${gbp(spend[r.p.id])} this year</small></div><i>→</i><div data-supid="${esc(alt.p.id)}"><b>${esc(alt.p.name)}</b>${scoreChip(alt.s)}<small>+${alt.s.shown-r.s.shown} points</small></div><a class="su-glink" href="Merchsmith Store.html#product=${esc(alt.p.id)}">View in store →</a></div>`).join('')}</div>`:'<p class="su-none">Nothing to swap — everything you buy already scores '+top[0]+'+ or has no better match.</p>'}</div>
      <div class="su-grid2">
        <div class="su-card"><h3>Spend by score band</h3><p class="su-note">${esc(H.periodRange('ytd').label.cur)}.</p>${bandBar(R,r=>spend[r.p.id]||0)}</div>
        <div class="su-card"><h3>Pillar averages</h3><p class="su-note">Across the products you buy.</p>${pillarBars(R)}</div>
      </div>`; }

  // ---- supplier overview: their products ----
  function supOverview(){ const R=products(), all=MSCAT.all().map(p=>M.score(p)), mine=avg(R.map(r=>r.s.total)), plat=avg(all.map(s=>s.total));
    const comp=R.filter(r=>r.s.completeness==='Complete').length, pend=SD.pending(r=>r.supplier===SUP).length, HR=histRows(), st=H.stats(HR,H.periodRange('ytd').cur);
    const fix=R.filter(r=>r.s.pillars.some(x=>x.na)||r.s.pillars.some(x=>/tier C/.test(x.reason))).sort((a,b)=>a.s.known-b.s.known||a.s.total-b.s.total).slice(0,8);
    return `<div class="su-kpis">
        ${kpi(Math.round(mine),'Your average score','platform average '+Math.round(plat))}
        ${kpi(R.length,'Your products')}
        ${kpi(Math.round(comp/(R.length||1)*100)+'%','Complete evidence',(R.length-comp)+' need more data')}
        ${kpi(pend,'Changes in review','Merchsmith reviews within 2 working days')}
        ${kpi(Math.round(st.score),'Sales-weighted score',esc(H.periodRange('ytd').label.cur))}
      </div>
      ${goalsHTML()}
      <div class="su-card"><h3>Quickest wins</h3><p class="su-note">Missing data scores 0 and unsupported claims are capped at ${M.rules().tierCCap}/5. Updating these would lift their scores fastest.</p>
        <div class="su-tbl"><div class="su-tr su-th s5"><span>Product</span><span>Score</span><span>Pillars</span><span>Missing</span><span></span></div>
        ${fix.map(r=>`<div class="su-tr s5"><span data-supid="${esc(r.p.id)}"><b>${esc(r.p.name)}</b><small>${esc(r.p.dept||'')}</small></span><span>${scoreChip(r.s)}</span><span>${dots(r.s)}</span><span>${r.s.pillars.filter(x=>x.na).map(x=>esc(x.t.replace(' (EPI)',''))).join(', ')||'Evidence'}</span><span><button class="su-btn sm" data-sedit="${esc(r.p.id)}">Update data</button></span></div>`).join('')||'<div class="su-empty">All your products have complete data.</div>'}</div></div>
      <div class="su-grid2">
        <div class="su-card"><h3>Score bands</h3>${bandBar(R)}</div>
        <div class="su-card"><h3>Pillar averages</h3>${pillarBars(R)}</div>
      </div>`; }

  // ---- Goals: suggestions from the data + goals the user tracks ----
  const ADVICE={origin:'Favour products made in higher-EPI countries, or ask suppliers to name the factory.',
    materials:'Add recycled or renewable alternatives, and ask for evidence of recycled content.',
    longevity:'Prefer products with a warranty and repair support; avoid single-use items.',
    packaging:'Ask suppliers for plastic-free, recyclable packaging with less excess.',
    endOfLife:'Favour products with take-back schemes or parts that separate for recycling.'};
  if(SUPV){ ADVICE.origin='Name the factory and attach evidence of where the product is made.'; ADVICE.materials='Give the recycled / renewable % and attach certificates for it.'; ADVICE.longevity='Add expected life, warranty and repair details.'; ADVICE.packaging='Switch to plastic-free, recyclable packaging and record it.'; ADVICE.endOfLife='Give disposal guidance, or offer a take-back route.'; }
  const pname=k=>M.PILLARS.find(P=>P.k===k).t.replace(' (EPI)','');
  const last3=()=>H?H.periodRange('q').cur:null;
  // every measurable goal; c = {R, HR}
  function METRICS(){ const top=bands()[1]||[60,'Good'], spend=CUSTV?'spend':'sales', m={};
    if(!CUSTV){
      m.avg={t:'Average score of '+(SUPV?'your products':ADMIN?'all products':'your range'),u:'',up:true,get:c=>avg(c.R.map(r=>r.s.total))};
      m.goodpct={t:'% of '+(SUPV?'your products':ADMIN?'products':'your range')+' rated '+top[1]+' or better',u:'%',up:true,get:c=>c.R.filter(r=>r.s.shown>=top[0]).length/(c.R.length||1)*100};
      m.complete={t:'% with complete evidence',u:'%',up:true,get:c=>c.R.filter(r=>r.s.completeness==='Complete').length/(c.R.length||1)*100};
      m.capped={t:'Products with unsupported claims',u:'',up:false,get:c=>c.R.filter(r=>r.s.pillars.some(x=>/tier C/.test(x.reason))).length};
      M.PILLARS.forEach((P,i)=>{ m['na_'+P.k]={t:'Products missing '+pname(P.k)+' data',u:'',up:false,get:c=>c.R.filter(r=>r.s.pillars[i].na).length};
        m['pil_'+P.k]={t:pname(P.k)+' average (0–5)',u:'/5',up:true,dec:1,get:c=>avg(c.R.map(r=>r.s.pillars[i].score))}; }); }
    else m.avg={t:'Average score of the products you buy',u:'',up:true,get:c=>avg(c.R.map(r=>r.s.total))};
    if(ADMIN){ const sups=c=>{ const g={}; c.R.forEach(r=>{ (g[r.p.supplier]=g[r.p.supplier]||[]).push(r); }); return Object.values(g); };
      m.pending={t:'Supplier changes waiting for review',u:'',up:false,get:()=>SD.pending().length};
      m.supcomplete={t:'% of suppliers with 80%+ complete evidence',u:'%',up:true,get:c=>{ const S=sups(c); return S.filter(L=>L.filter(r=>r.s.completeness==='Complete').length/L.length>=.8).length/(S.length||1)*100; }};
      m.supgood={t:'% of suppliers averaging '+top[1]+' or better',u:'%',up:true,get:c=>{ const S=sups(c); return S.filter(L=>avg(L.map(r=>r.s.total))>=top[0]).length/(S.length||1)*100; }};
      m.nologo={t:'Certifications in the data without a logo',u:'',up:false,get:()=>{ const n=new Set(); try{ MSCAT.all().forEach(p=>(M.score(p).certs||[]).forEach(x=>{ const k=M.matchCert(x.name); if(!k||!(M.certLogo(k.id)||{}).img) n.add(x.name); })); }catch(e){} return n.size; }}; }
    if(H){ m.sgood={t:'Share of '+spend+' rated '+top[1]+' or better (last 3 months)',u:'%',up:true,get:c=>H.stats(c.HR,last3()).goodShare*100};
      m.sscore={t:'Average score of '+(CUSTV?'purchases':'sales')+' (last 3 months)',u:'',up:true,get:c=>H.stats(c.HR,last3()).score}; }
    return m; }
  const fmtM=(k,v)=>{ const d=METRICS()[k]; if(!d||v==null||isNaN(v)) return '—'; return (d.dec?(+v).toFixed(1):Math.round(v))+(d.u==='/5'?'/5':d.u); };
  const GKEY='ms-sus-goals-'+WHO;
  const goals=()=>J(GKEY,[]), putGoals=g=>PUT(GKEY,g);
  const ctx=()=>({R:products(),HR:histRows()});
  function progress(g,c){ const d=METRICS()[g.metric]; if(!d) return {cur:null,p:0,done:false};
    const cur=d.get(c), span=g.target-g.baseline; let p=span?(cur-g.baseline)/span:(d.up?cur>=g.target:cur<=g.target)?1:0;
    const done=d.up?cur>=g.target:cur<=g.target; return {cur,p:Math.max(0,Math.min(1,done?1:p)),done}; }
  // tick off goals that have been reached
  function syncGoals(c){ const G=goals(); let ch=false; G.forEach(g=>{ if(g.status!=='active') return; const pr=progress(g,c); if(pr.done){ g.status='achieved'; g.achievedAt=new Date().toISOString(); g.final=pr.cur; ch=true; } }); if(ch) putGoals(G); return G; }
  function suggestions(c){ const R=c.R, G=[], who=ADMIN?'across the platform':SUPV?'of your products':CUSTV?'you buy':'in your range', link=(lab,tab,f)=>`<a class="su-glink" href="#tab=${tab}" data-sugo="${tab}"${f?` data-suf="${f}"`:''}>${lab} →</a>`, mt=METRICS();
    if(!R.length) return G;
    if(!CUSTV){
      const gaps=M.PILLARS.map((P,i)=>({P,i,n:R.filter(r=>r.s.pillars[i].na).length})).sort((a,b)=>b.n-a.n);
      if(gaps[0].n) G.push({metric:'na_'+gaps[0].P.k,target:0,t:`Fill the ${pname(gaps[0].P.k)} data gap`,
        why:`${gaps[0].n} products ${who} have no ${pname(gaps[0].P.k).toLowerCase()} data, so they score 0 for ${R[0].s.pillars[gaps[0].i].weight} points. ${SUPV?'Adding it is the quickest way to lift your scores.':'Asking suppliers for it is the quickest way to lift scores.'}`,
        act:ADMIN?link('See missing data','quality'):SUPV?link('Your products','products','__na'):link('See these products','range','__na')});
      const weak=M.PILLARS.map((P,i)=>{ const k=R.map(r=>r.s.pillars[i]).filter(x=>!x.na); return {P,a:k.length?avg(k.map(x=>x.score)):5}; }).sort((a,b)=>a.a-b.a)[0];
      G.push({metric:'pil_'+weak.P.k,target:Math.min(5,Math.ceil(weak.a+.6)),t:`Improve ${pname(weak.P.k)}`,why:`The weakest pillar where data exists. ${ADVICE[weak.P.k]}`,act:link('Pillar breakdown',DISTV?'pillars':'overview')}); }
    if(H&&!SUPV){ const cur=mt.sgood.get(c), lim=(bands()[2]||[40])[0];
      const low=R.filter(r=>(CUSTV||r.u.orders>0)&&r.s.shown<lim);
      G.push({metric:'sgood',target:Math.min(100,Math.round(cur+10)),t:CUSTV?'Buy more products rated '+(bands()[1]||[0,'Good'])[1]+' or better':'Shift sales towards greener products',
        why:(CUSTV?`${Math.round(cur)}% of your spend in the last 3 months went on products rated ${(bands()[1]||[0,'Good'])[1]} or better. The greener swaps below are the quickest way to raise it.`
          :`${Math.round(cur)}% of sales in the last 3 months were ${(bands()[1]||[0,'Good'])[1]} or better. ${low.length} products scoring under ${lim} are still ordered — offer the higher-scoring alternatives when quoting.`),
        act:CUSTV?'':link(ADMIN?'Progress over time':'Projects & orders',ADMIN?'progress':'activity')}); }
    if(!CUSTV){ const top=bands()[1]||[60,'Good'], g=mt.goodpct.get(c);
      G.push({metric:'goodpct',target:Math.min(100,Math.round(g+10)),t:`More products rated ${top[1]} or better`,why:`${Math.round(g)}% of products ${who} score ${top[0]}+.`,act:link('Lowest scoring',ADMIN?'quality':SUPV?'products':'range','low')});
      const capped=mt.capped.get(c); if(capped) G.push({metric:'capped',target:0,t:'Back up claims with evidence',why:`${capped} products have a pillar capped at ${M.rules().tierCCap}/5 because the claim isn’t supported. A certificate or detailed declaration removes the cap.`,act:ADMIN?link('Data quality','quality'):''}); }
    if(ADMIN){ const mt2=METRICS(), pend=mt2.pending.get(c), sc=mt2.supcomplete.get(c), nl=mt2.nologo.get(c);
      if(pend) G.unshift({metric:'pending',target:0,t:'Clear the review queue',why:`${pend} supplier change${pend===1?' is':'s are'} waiting. Scores don’t update until you decide, so suppliers can’t see the benefit of their work.`,act:link('Review','review')});
      G.splice(pend?2:1,0,{metric:'supcomplete',target:Math.min(100,Math.round(sc+15)),t:'Get suppliers to complete their data',why:`${Math.round(sc)}% of suppliers have complete evidence on 80% or more of their products. Chase the ones with the most Data NA first.`,act:link('Data quality','quality')});
      if(nl) G.splice(pend?3:2,0,{metric:'nologo',target:0,t:'Upload the missing certification logos',why:`${nl} certification name${nl===1?'':'s'} in product and supplier data ${nl===1?'has':'have'} no logo, so ${nl===1?'it shows':'they show'} as text on the panel.`,act:link('Certifications','certs')}); }
    if(CUSTV&&H) G.push({metric:'sscore',target:Math.round(mt.sscore.get(c)+5),t:'Raise the average score of what you buy',why:`Spend-weighted, the products you bought in the last 3 months average ${Math.round(mt.sscore.get(c))}/100.`,act:''});
    return G; }
  function goalsHTML(){ const c=ctx(), G=syncGoals(c), act=G.filter(g=>g.status==='active'), done=G.filter(g=>g.status==='achieved'), arch=G.filter(g=>g.status==='archived');
    const sug=suggestions(c).filter(s=>!act.some(g=>g.metric===s.metric)).slice(0,ADMIN?6:4), today=new Date().toISOString().slice(0,10);
    return `<div class="su-card su-goals"><div class="su-gh"><h3>Goals</h3><span class="su-note">Suggestions refresh as the data changes. Adopt one to track it, or add your own.</span><button class="su-btn sm" data-gadd>+ Add goal</button></div>
      ${act.length?`<div class="su-gtrack">${act.map(g=>{ const pr=progress(g,c), late=g.deadline&&g.deadline<today; return `<div class="su-gt" data-gid="${g.id}">
        <div class="su-gtt"><b>${esc(g.title)}</b><span>${esc((METRICS()[g.metric]||{}).t||'')}</span></div>
        <div class="su-gtm"><span>Start <strong>${fmtM(g.metric,g.baseline)}</strong></span><span>Now <strong>${fmtM(g.metric,pr.cur)}</strong></span><span>Target <strong>${fmtM(g.metric,g.target)}</strong></span><span class="${late?'late':''}">${g.deadline?(late?'Overdue · ':'By ')+new Date(g.deadline+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'No deadline'}</span></div>
        <div class="su-gbar"><i style="width:${Math.round(pr.p*100)}%"></i></div><div class="su-gact"><span>${Math.round(pr.p*100)}% of the way</span><button data-gedit="${g.id}">Edit</button><button data-garch="${g.id}">Archive</button></div></div>`; }).join('')}</div>`:'<p class="su-none">No goals yet. Adopt a suggestion below or add your own.</p>'}
      ${sug.length?`<div class="su-gsh">Suggested from your data</div><div class="su-gl">${sug.map((g,i)=>`<div class="su-g"><span class="su-gn">${i+1}</span><div><b>${g.t}</b><div class="su-gm"><span>Now <strong>${fmtM(g.metric,METRICS()[g.metric].get(c))}</strong></span><span>Suggested target <strong>${fmtM(g.metric,g.target)}</strong></span></div><p>${g.why}</p><div class="su-gsa"><button class="su-btn sm" data-gadopt="${esc(JSON.stringify({metric:g.metric,target:g.target,t:g.t}))}">Adopt goal</button>${g.act||''}</div></div></div>`).join('')}</div>`:''}
      ${done.length||arch.length?`<details class="su-gdone"><summary>Achieved (${done.length})${arch.length?' · archived ('+arch.length+')':''}</summary>${done.concat(arch).map(g=>`<div class="su-gdr"><b>${esc(g.title)}</b><span>${g.status==='achieved'?'Achieved '+new Date(g.achievedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+' · '+fmtM(g.metric,g.final):'Archived'}</span>${g.status==='archived'?`<button data-grest="${g.id}">Restore</button>`:''}<button data-gdel="${g.id}">Delete</button></div>`).join('')}</details>`:''}</div>`; }
  function goalForm(g){ const mt=METRICS(), c=ctx(), isNew=!g.id, def=new Date(); def.setMonth(def.getMonth()+6);
    g=Object.assign({title:'',metric:Object.keys(mt)[0],target:'',deadline:def.toISOString().slice(0,10),note:''},g);
    const w=document.createElement('div'); w.className='su-scrim'; w.innerHTML=`<div class="su-modal su-gform"><button class="su-x" aria-label="Close">×</button><h3>${isNew?'Add a goal':'Edit goal'}</h3>
      <label class="su-ff">Goal<input data-gt value="${esc(g.title)}" placeholder="e.g. Half of our sales rated Good or better"></label>
      <label class="su-ff">Measure<select data-gm>${Object.entries(mt).map(([k,d])=>`<option value="${k}"${k===g.metric?' selected':''}>${esc(d.t)}</option>`).join('')}</select></label>
      <div class="su-ffrow"><label class="su-ff">Now<input data-gnow disabled></label><label class="su-ff">Target<input type="number" step="0.1" data-gtar value="${g.target}"></label><label class="su-ff">Deadline<input type="date" data-gdl value="${g.deadline||''}"></label></div>
      <label class="su-ff">Note (optional)<textarea data-gn rows="2">${esc(g.note||'')}</textarea></label><p class="su-err" data-gerr></p>
      <div class="su-actions"><button class="su-btn ghost" data-gx>Cancel</button><button class="su-btn" data-gok>${isNew?'Add goal':'Save'}</button></div></div>`;
    document.body.appendChild(w); const $=s=>w.querySelector(s), now=()=>{ const k=$('[data-gm]').value; $('[data-gnow]').value=fmtM(k,mt[k].get(c)); }; now(); $('[data-gm]').onchange=now;
    w.onclick=e=>{ if(e.target===w||e.target.closest('.su-x,[data-gx]')) w.remove(); };
    $('[data-gok]').onclick=()=>{ const k=$('[data-gm]').value, t=$('[data-gtar]').value, title=$('[data-gt]').value.trim()||mt[k].t; if(t===''){ $('[data-gerr]').textContent='Set a target.'; return; }
      const G=goals(), base=mt[k].get(c);
      if(isNew) G.unshift({id:'g'+Date.now().toString(36),title,metric:k,baseline:Math.round(base*10)/10,target:+t,deadline:$('[data-gdl]').value,note:$('[data-gn]').value.trim(),created:new Date().toISOString(),status:'active',source:g.source||'custom'});
      else { const x=G.find(z=>z.id===g.id); Object.assign(x,{title,target:+t,deadline:$('[data-gdl]').value,note:$('[data-gn]').value.trim()}); if(x.metric!==k){ x.metric=k; x.baseline=Math.round(base*10)/10; } }
      putGoals(G); w.remove(); render(); toast(isNew?'Goal added':'Goal saved'); }; }
  root.addEventListener('click',e=>{
    if(e.target.closest('[data-gadd]')){ goalForm({}); return; }
    const ad=e.target.closest('[data-gadopt]'); if(ad){ const s=JSON.parse(ad.dataset.gadopt); goalForm({title:s.t,metric:s.metric,target:s.target,source:'suggested'}); return; }
    const ed=e.target.closest('[data-gedit]'); if(ed){ goalForm(goals().find(g=>g.id===ed.dataset.gedit)); return; }
    const ar=e.target.closest('[data-garch]'); if(ar){ const G=goals(); G.find(g=>g.id===ar.dataset.garch).status='archived'; putGoals(G); render(); toast('Goal archived'); return; }
    const rs=e.target.closest('[data-grest]'); if(rs){ const G=goals(); G.find(g=>g.id===rs.dataset.grest).status='active'; putGoals(G); render(); return; }
    const dl=e.target.closest('[data-gdel]'); if(dl){ putGoals(goals().filter(g=>g.id!==dl.dataset.gdel)); render(); return; }
    const se=e.target.closest('[data-sedit]'); if(se){ e.stopPropagation(); editProduct(se.dataset.sedit); return; } });
  function editProduct(id){ const p=MSCAT.get(id); if(!p||!E) return;
    E.open(p,{mode:ADMIN?'admin':SUPV?'supplier':'view',who:ADMIN?'Platform Admin':SUPV?'Supplier · '+SUP:'',supplier:SUP,onDone:k=>{ render(); toast(k==='submitted'?'Sent to Merchsmith for review':k==='reverted'?'Reverted to the supplier feed':'Saved · score updated'); }}); }
  root.addEventListener('click',e=>{ const a=e.target.closest('[data-sugo]'); if(!a) return; e.preventDefault(); if(a.dataset.suf==='__na'){ RB='__na'; RS='score'; PF='__na'; } else if(a.dataset.suf==='low'){ RB=''; RS='low'; PF='low'; } TAB=a.dataset.sugo; history.replaceState(null,'','#tab='+TAB); render(); window.scrollTo(0,0); });

  // ---------- progress over time + printable report ----------
  // period, custom dates and show/hide £ figures are remembered per user type
  const PKEY='ms-sus-prog-'+WHO;
  const pst=()=>Object.assign({per:'12m',from:'',to:'',money:true},J(PKEY,{})), setP=o=>PUT(PKEY,Object.assign(pst(),o));
  const perOf=st=>st.per==='custom'?{key:'custom',from:st.from,to:st.to}:st.per;
  VIEWS.progress=()=>{ if(!H) return '<p class="su-none">History isn’t available on this page.</p>';
    const st=pst(), per=perOf(st), HR=histRows(), c=H.compare(HR,per), R=c.range, money=st.money, who=CUSTV?'customer':SUPV?'supplier':'dist';
    const L=H.statementList(c,{who,money}), months=H.MONTHS.filter(m=>(m>=R.prev[0]&&m<=R.prev[1])||(m>=R.cur[0]&&m<=R.cur[1]));
    return `<div class="su-toolbar su-ptool">
        <label class="su-pl2">Compare<select data-per>${H.PERIODS.map(([k,l])=>`<option value="${k}"${k===st.per?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
        ${st.per==='custom'?`<label class="su-pl2">From<input type="month" data-pfrom min="${H.MIN_FROM()}" max="${H.END}" value="${esc(R.cur[0])}"></label><label class="su-pl2">To<input type="month" data-pto min="${H.MIN_FROM()}" max="${H.END}" value="${esc(R.cur[1])}"></label><span class="su-pvs">vs ${esc(R.label.prev)}</span>`:''}
        <span style="flex:1"></span>
        <label class="su-tog sm"><input type="checkbox" data-money${money?' checked':''}><span></span><div><b>Show £ figures</b></div></label>
        <button class="su-btn" data-report>Create printable report</button></div>
      <p class="su-note su-pnote">${esc(R.label.cur)} compared with ${esc(R.label.prev)} · complete months to the end of ${esc(H.MLONG(H.END))}${money?'':' · percentages only'}</p>
      ${H.cardsHTML(c,{who:CUSTV?'customer':'dist',money})}
      <div class="su-card"><h3>What you can say <small>updates itself every month</small></h3>
        <p class="su-note">Written from your ${CUSTV?'purchases':'sales'} each time you open this page, so it rolls forward as each month completes. A line only appears when both periods have at least ${H.MIN_LINES} order lines to compare. ▲ lines are improvements you can advertise; ▼ lines are worth knowing. ${money?'':'£ amounts are left out while figures are hidden.'}</p>
        <ul class="su-stl">${L.map(x=>`<li class="${x.dir}">${x.dir==='up'?'<i>▲</i>':x.dir==='down'?'<i>▼</i>':''}${esc(x.t)}</li>`).join('')}</ul></div>
      <div class="su-card"><h3>Month by month <small>${money?(CUSTV?'your spend':'sales')+' by score band':'share of '+(CUSTV?'spend':'sales')+' by score band'}</small></h3>${H.chartSVG(HR,{months,money,split:R.cur[0]})}<p class="su-note" style="margin-top:8px">Left of the dotted line: ${esc(R.label.prev)}. Right: ${esc(R.label.cur)}.</p></div>
      <p class="su-mnote">Prototype: sample ${CUSTV?'purchase':'sales'} history built from product usage, valued at today’s scores. In production every order line is kept with the score the product had when it was sold, so published figures never change when rules or data change.</p>`; };
  WIRE.progress=()=>{ const q=s=>root.querySelector(s);
    const s=q('[data-per]'); if(s) s.onchange=()=>{ const o={per:s.value}; if(s.value==='custom'&&!pst().from){ o.from=H.addM(H.END,-5); o.to=H.END; } setP(o); render(); };
    [['[data-pfrom]','from'],['[data-pto]','to']].forEach(([sel,k])=>{ const i=q(sel); if(i) i.onchange=()=>{ if(i.value){ setP({[k]:i.value}); render(); } }; });
    const m=q('[data-money]'); if(m) m.onchange=()=>{ setP({money:m.checked}); render(); };
    const b=q('[data-report]'); if(b) b.onclick=()=>{ const c=ctx(), act=goals().filter(g=>g.status!=='archived'), st=pst();
      const gh=act.length?`<section><h2>Goals</h2>${act.map(g=>{ const pr=progress(g,c); return `<div class="sh-tp"><span>${esc(g.title)}</span><b>${g.status==='achieved'?'Achieved':Math.round(pr.p*100)+'%'}</b><small>${esc((METRICS()[g.metric]||{}).t||'')} · start ${fmtM(g.metric,g.baseline)} · now ${fmtM(g.metric,pr.cur)} · target ${fmtM(g.metric,g.target)}</small></div>`; }).join('')}</section>`:'';
      H.report({title:CUSTV?'Sustainability of our merchandise':SUPV?'Product sustainability report':'Sustainability report',org:ORG,who:CUSTV?'customer':SUPV?'supplier':ADMIN?'admin':'dist',rows:histRows(),period:perOf(st),money:st.money,extraHTML:gh}); }; };

  function bySupplier(R){ const g={}; R.forEach(r=>{ const k=r.p.supplier||'—'; (g[k]=g[k]||[]).push(r); });
    const rows=Object.entries(g).map(([k,L])=>({k,n:L.length,a:avg(L.map(r=>r.s.total)),c:L.filter(r=>r.s.completeness==='Complete').length/L.length})).sort((a,b)=>b.a-a.a);
    return `<div class="su-card"><h3>By supplier</h3><div class="su-tbl"><div class="su-tr su-th s4"><span>Supplier</span><span>Products</span><span>Average score</span><span>Complete evidence</span></div>
      ${rows.map(r=>`<div class="su-tr s4"><span><b>${esc(r.k)}</b></span><span>${r.n}</span><span>${Math.round(r.a)} <small>${esc(M.labelFor(Math.round(r.a)))}</small></span><span>${Math.round(r.c*100)}%</span></div>`).join('')}</div></div>`; }

  let RQ='', RB='', RS='score';
  VIEWS.range=()=>`<div class="su-toolbar"><div class="su-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input data-suq placeholder="Search products…" value="${esc(RQ)}"></div>
      <select data-sub><option value="">All scores</option>${bands().map(b=>`<option${RB===b[1]?' selected':''}>${esc(b[1])}</option>`).join('')}<option value="__na"${RB==='__na'?' selected':''}>Has Data NA</option></select>
      <select data-sus><option value="score"${RS==='score'?' selected':''}>Highest score</option><option value="low"${RS==='low'?' selected':''}>Lowest score</option><option value="name"${RS==='name'?' selected':''}>Name A–Z</option></select></div>
    <div class="su-card" id="suRange">${rangeTable()}</div>`;
  function rangeTable(){ let R=products(); const q=RQ.toLowerCase();
    if(q) R=R.filter(r=>(r.p.name+' '+r.p.supplier).toLowerCase().includes(q));
    if(RB==='__na') R=R.filter(r=>r.s.pillars.some(x=>x.na)); else if(RB) R=R.filter(r=>r.s.label===RB);
    R.sort(RS==='low'?(a,b)=>a.s.total-b.s.total:RS==='name'?(a,b)=>a.p.name.localeCompare(b.p.name):(a,b)=>b.s.total-a.s.total);
    return `<p class="su-note">${R.length} product${R.length===1?'':'s'}. Click one to see its panel.</p>${table(R)}`; }
  WIRE.range=()=>{ const q=root.querySelector('[data-suq]'), up=()=>{ document.getElementById('suRange').innerHTML=rangeTable(); };
    q.oninput=()=>{ RQ=q.value; up(); }; root.querySelector('[data-sub]').onchange=e=>{ RB=e.target.value; up(); }; root.querySelector('[data-sus]').onchange=e=>{ RS=e.target.value; up(); }; };

  VIEWS.activity=()=>{ const R=products(), inP=R.filter(r=>r.u.projects>0), inO=R.filter(r=>r.u.orders>0), val=r=>r.u.units*(r.p.priceFrom||0), V=inO.reduce((s,r)=>s+val(r),0);
    const topV=inO.slice().sort((a,b)=>val(b)-val(a)).slice(0,8);
    return `<div class="su-kpis">
        ${kpi(Math.round(avg(R.map(r=>r.s.total))),'Range average','every product in your store')}
        ${kpi(Math.round(wavg(inP,r=>r.u.projects)),'Added to projects',inP.length+' products · '+inP.reduce((s,r)=>s+r.u.projects,0)+' project adds')}
        ${kpi(Math.round(wavg(inO,r=>r.u.orders)),'Ordered',inO.length+' products · '+inO.reduce((s,r)=>s+r.u.orders,0)+' orders')}
        ${kpi(Math.round(wavg(inO,val)),'By order value',gbp(V)+' ordered')}
      </div>
      <p class="su-note">Each score is the average sustainability score, weighted by how often products were added to projects, ordered, or by order value. A higher number than the range average means customers are choosing the more sustainable products.</p>
      <div class="su-grid2">
        <div class="su-card"><h3>Order value by score band</h3>${bandBar(inO,val)}</div>
        <div class="su-card"><h3>Project adds by score band</h3>${bandBar(inP,r=>r.u.projects)}</div>
      </div>
      <div class="su-card"><h3>Biggest sellers by value</h3>${table(topV,{value:true})}</div>`; };

  VIEWS.pillars=()=>{ const R=products();
    return `<div class="su-card"><h3>Pillar averages</h3>${pillarBars(R)}</div>
      <div class="su-pgrid">${M.PILLARS.map((P,i)=>{ const xs=R.map(r=>r.s.pillars[i]), counts=[5,4,3,2,1,0].map(n=>({n,c:xs.filter(x=>!x.na&&x.score===n).length})), na=xs.filter(x=>x.na).length, mx=Math.max(1,...counts.map(x=>x.c),na), w=xs[0]?xs[0].weight:0;
        return `<div class="su-card"><h3>${esc(P.t)} <small>${w} pts</small></h3>
          <div class="su-hist">${counts.map(x=>`<span>${x.n}/5</span><i style="width:${x.c/mx*100}%"></i><b>${x.c}</b>`).join('')}<span>Data NA</span><i class="na" style="width:${na/mx*100}%"></i><b>${na}</b></div></div>`; }).join('')}</div>`; };

  // ---------- design (distributor settings + admin default) ----------
  function themePicker(cur,custom,withDefault){ const D=M.design(), def=M.THEMES[D.theme]||M.THEMES.slate;
    const opt=(k,T,lab)=>`<label class="su-thm${cur===k?' on':''}"><input type="radio" name="suTheme" value="${k}"${cur===k?' checked':''}><span class="su-sw" style="background:${T.bg}">${T.bars.map(c=>`<i style="background:${c}"></i>`).join('')}</span><b>${esc(lab||T.name)}</b></label>`;
    const C=Object.assign({},M.THEMES.slate,custom||{});
    return `<div class="su-themes">${withDefault?opt('default',D.theme==='custom'&&D.custom?Object.assign({},M.THEMES.slate,D.custom):def,'Platform default ('+(D.theme==='custom'?'Custom':def.name)+')'):''}
      ${Object.entries(M.THEMES).map(([k,T])=>opt(k,T)).join('')}${opt('custom',C,'Custom')}</div>
      <div class="su-custom"${cur==='custom'?'':' hidden'}>
        <label>Background<input type="color" data-suc="bg" value="${C.bg}"></label><label>Text<input type="color" data-suc="text" value="${/^#/.test(C.text)?C.text:'#ffffff'}"></label>
        ${M.PILLARS.map((P,i)=>`<label>${esc(P.t.replace(' (EPI)',''))}<input type="color" data-sucb="${i}" value="${C.bars[i]}"></label>`).join('')}</div>`; }
  function readTheme(){ const k=(root.querySelector('input[name="suTheme"]:checked')||{}).value||'slate'; let custom=null;
    if(k==='custom'){ const g=s=>root.querySelector(s).value; const tx=g('[data-suc="text"]'); custom={bg:g('[data-suc="bg"]'),text:tx,muted:tx,rule:tx+'99',bars:M.PILLARS.map((_,i)=>g('[data-sucb="'+i+'"]'))}; }
    return {k,custom}; }
  const sample=()=>(MSCAT.get&&MSCAT.get('xp-mouse'))||MSCAT.all()[0];
  function preview(T){ const el=document.getElementById('suPrev'); if(el) el.innerHTML=M.panelHTML(sample(),{theme:T,open:true}); }
  const themeOf=({k,custom})=>k==='default'?M.theme('admin'):k==='custom'?Object.assign({},M.THEMES.slate,custom,{name:'Custom'}):M.THEMES[k];

  VIEWS.settings=()=>{ const d=M.dist();
    return `<div class="su-card"><h3>Show sustainability scores</h3>
        <label class="su-tog"><input type="checkbox" data-sushow${d.show?' checked':''}><span></span><div><b>Show the Evermerch panel and score badges in your store</b><small>Turn off to hide scores from customers. You still see them here and in the product’s distributor view.</small></div></label></div>
      <div class="su-card"><h3>Panel colourway</h3><p class="su-note">Choose how the panel looks on your product pages. “Platform default” follows Merchsmith’s design.</p>
        ${themePicker(d.theme,d.custom,true)}
        <div class="su-actions"><button class="su-btn" data-susave>Save colourway</button></div></div>
      <div class="su-prevwrap"><div class="su-prevh">Preview · ${esc(sample().name)}</div><div id="suPrev"></div></div>`; };
  WIRE.settings=()=>{ const d=M.dist(); preview(M.theme('dist'));
    root.querySelector('[data-sushow]').onchange=e=>{ M.setDist(Object.assign(M.dist(),{show:e.target.checked})); toast(e.target.checked?'Scores shown in your store':'Scores hidden from your store'); };
    wireTheme(); root.querySelector('[data-susave]').onclick=()=>{ const t=readTheme(); M.setDist(Object.assign(M.dist(),{theme:t.k,custom:t.custom})); toast('Colourway saved'); }; };
  function wireTheme(){ root.querySelectorAll('input[name="suTheme"]').forEach(r=>r.onchange=()=>{ root.querySelectorAll('.su-thm').forEach(l=>l.classList.toggle('on',l.contains(r)&&r.checked)); root.querySelector('.su-custom').hidden=r.value!=='custom'; preview(themeOf(readTheme())); });
    root.querySelectorAll('.su-custom input').forEach(i=>i.oninput=()=>preview(themeOf(readTheme()))); }

  VIEWS.design=()=>{ const D=M.design();
    return `<div class="su-card"><h3>Default colourway</h3><p class="su-note">Used on every distributor store unless the distributor picks their own in Sustainability › Settings.</p>
        ${themePicker(D.theme,D.custom,false)}
        <label class="su-tog" style="margin-top:14px"><input type="checkbox" data-sulogo${D.showLogo!==false?' checked':''}><span></span><div><b>Show the Evermerch logo on the panel</b></div></label>
        <div class="su-actions"><button class="su-btn" data-susave>Save default design</button></div></div>
      <div class="su-prevwrap"><div class="su-prevh">Preview · ${esc(sample().name)}</div><div id="suPrev"></div></div>`; };
  WIRE.design=()=>{ preview(M.theme('admin')); wireTheme();
    root.querySelector('[data-susave]').onclick=()=>{ const t=readTheme(); M.setDesign({theme:t.k,custom:t.custom,showLogo:root.querySelector('[data-sulogo]').checked}); preview(M.theme('admin')); toast('Default design saved'); }; };

  // ---------- admin: certification logos + manufacturer certifications ----------
  const TONES=[['original','Original'],['white','Mono White'],['black','Mono Black']];
  function allCertTexts(){ const out={}; try{ MSCAT.all().forEach(p=>{ (M.score(p).certs||[]).forEach(c=>{ const k=c.name; (out[k]=out[k]||{name:k,kind:'Product',n:0}).n++; }); }); }catch(e){}
    const sups=new Set((MSCAT.all?MSCAT.all():[]).map(p=>p.supplier).concat(window.MSSUSDATA?MSSUSDATA.suppliersWithCerts():[]));
    sups.forEach(s=>(MSSUSDATA.supplierCerts(s)||[]).forEach(c=>{ const k=c.name+'¦m'; (out[k]=out[k]||{name:c.name,kind:'Manufacturer',n:0}).n++; }));
    return Object.values(out).sort((a,b)=>b.n-a.n); }
  VIEWS.certs=()=>{ const L=M.certLib(), texts=allCertTexts(), sups=[...new Set((MSCAT.all?MSCAT.all():[]).map(p=>p.supplier))].sort();
    const logo=c=>{ const g=M.certLogo(c.id); return g&&g.img?`<img src="${g.img}" alt="" style="${M.toneCss(g.tone||'white',false)}">`:'<span class="su-nologo">No logo yet</span>'; };
    return `<div class="su-card"><h3>Certification logos</h3><p class="su-note">Upload each logo once. Certifications in product and supplier data are matched to these by name or any of the “matches” words, and shown as logos on the panel. Mono White is the default; on light panel colourways it switches to Mono Black automatically.</p>
        <div class="su-clib">${L.map(c=>{ const g=M.certLogo(c.id)||{}; return `<div class="su-cl" data-cid="${esc(c.id)}">
          <div class="su-clprev${(g.tone||'white')==='white'?' dark':''}">${logo(c)}</div>
          <div class="su-clf"><input class="su-cln" data-cname value="${esc(c.name)}"><select data-ckind><option value="product"${c.kind==='product'?' selected':''}>Product certification</option><option value="manufacturer"${c.kind==='manufacturer'?' selected':''}>Manufacturer certification</option></select>
            <label class="su-clm">Matches<input data-cmatch value="${esc((c.match||[]).join(', '))}" placeholder="other names, comma separated"></label>
            <div class="su-cltone">${TONES.map(([k,l])=>`<button type="button" class="${(g.tone||'white')===k?'on':''}" data-ctone="${k}">${l}</button>`).join('')}</div>
            <div class="su-clact"><label class="su-btn sm ghost">${g.img?'Replace':'Upload'}<input type="file" accept="image/*" data-cup hidden></label>${g.img?'<button class="su-btn sm ghost" data-ccrop>Crop</button><button class="su-btn sm ghost" data-crm>Remove logo</button>':''}<button class="su-btn sm ghost danger" data-cdel title="Remove from the library">Delete</button></div></div></div>`; }).join('')}
          <button class="su-cladd" data-cadd>+ Add certification</button></div>
        <div class="su-actions"><button class="su-btn" data-csave>Save names &amp; matches</button></div></div>
      <div class="su-card"><h3>Matching <small>${texts.length} certification names found in the data</small></h3><p class="su-note">How each certification name in the product and supplier data is matched.</p>
        <div class="su-tbl">${texts.map(t=>{ const m=M.matchCert(t.name), g=m&&M.certLogo(m.id); return `<div class="su-tr s4"><span><b>${esc(t.name)}</b></span><span>${t.kind} · ${t.n}</span><span>${m?'→ '+esc(m.name):'<em class="su-bad">No match</em>'}</span><span>${g&&g.img?'<span class="su-ok">Logo ready</span>':m?'<span class="su-warn">Needs a logo</span>':'<span class="su-warn">Add to library</span>'}</span></div>`; }).join('')}</div></div>
      <div class="su-card"><h3>Manufacturer certifications <small>saved against the supplier</small></h3><p class="su-note">Company or production-site certifications. They show on every product from that supplier. Product certifications come with each product’s data.</p>
        <div class="su-sups">${sups.map(s=>{ const C=MSSUSDATA.supplierCerts(s); return `<div class="su-sup" data-sup="${esc(s)}"><b>${esc(s)}</b><div class="su-supc">${C.map((c,i)=>`<span class="su-chipx">${esc(c.name)} <small>${c.scope==='site'?'site':'company'}</small><button data-csrm="${i}" aria-label="Remove">×</button></span>`).join('')||'<span class="su-none">None</span>'}</div>
          <div class="su-supadd"><select data-csnew><option value="">Add certification…</option>${L.filter(c=>c.kind==='manufacturer').concat(L.filter(c=>c.kind!=='manufacturer')).map(c=>`<option>${esc(c.name)}</option>`).join('')}</select><select data-csscope><option value="company">Company</option><option value="site">Production site</option></select><button class="su-btn sm" data-csadd>Add</button></div></div>`; }).join('')}</div></div>`; };
  WIRE.certs=()=>{ const lib=()=>M.certLib(); const card=el=>el.closest('[data-cid]'), id=el=>card(el).dataset.cid;
    root.querySelectorAll('[data-cup]').forEach(inp=>inp.onchange=()=>{ const f=inp.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ const cur=M.certLogo(id(inp))||{}; M.setCertLogo(id(inp),{img:r.result,tone:cur.tone||'white'}); render(); toast('Logo uploaded'); }; r.readAsDataURL(f); });
    root.querySelectorAll('[data-ctone]').forEach(b=>b.onclick=()=>{ const cur=M.certLogo(id(b))||{}; M.setCertLogo(id(b),Object.assign({},cur,{tone:b.dataset.ctone,img:cur.img||''})); render(); });
    root.querySelectorAll('[data-crm]').forEach(b=>b.onclick=()=>{ const cur=M.certLogo(id(b))||{}; M.setCertLogo(id(b),{tone:cur.tone||'white',img:''}); render(); });
    root.querySelectorAll('[data-ccrop]').forEach(b=>b.onclick=()=>{ const cur=M.certLogo(id(b)); if(cur&&cur.img) crop(cur.img,url=>{ M.setCertLogo(id(b),Object.assign({},cur,{img:url})); render(); toast('Crop applied'); }); });
    root.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=()=>{ const k=id(b); M.setCertLib(lib().filter(c=>c.id!==k)); M.setCertLogo(k,null); render(); toast('Removed from the library'); });
    root.querySelector('[data-cadd]').onclick=()=>{ const L=lib(); L.push({id:'c'+Date.now().toString(36),name:'New certification',match:[],kind:'product'}); M.setCertLib(L); render(); };
    root.querySelector('[data-csave]').onclick=()=>{ const L=lib(); root.querySelectorAll('[data-cid]').forEach(el=>{ const c=L.find(x=>x.id===el.dataset.cid); if(!c) return; c.name=el.querySelector('[data-cname]').value.trim()||c.name; c.kind=el.querySelector('[data-ckind]').value; c.match=el.querySelector('[data-cmatch]').value.split(',').map(x=>x.trim()).filter(Boolean); }); M.setCertLib(L); render(); toast('Certification library saved'); };
    root.querySelectorAll('[data-sup]').forEach(row=>{ const s=row.dataset.sup;
      row.querySelectorAll('[data-csrm]').forEach(b=>b.onclick=()=>{ const C=MSSUSDATA.supplierCerts(s).slice(); C.splice(+b.dataset.csrm,1); MSSUSDATA.setSupplierCerts(s,C); render(); });
      row.querySelector('[data-csadd]').onclick=()=>{ const n=row.querySelector('[data-csnew]').value; if(!n) return; const C=MSSUSDATA.supplierCerts(s).slice(); C.push({name:n,scope:row.querySelector('[data-csscope]').value}); MSSUSDATA.setSupplierCerts(s,C); render(); toast(n+' added to '+s); }; }); };
  // simple crop: drag to move, slider to zoom, saves the framed area
  function crop(src,done){ const w=document.createElement('div'); w.className='su-scrim'; w.innerHTML=`<div class="su-modal su-crop"><button class="su-x" aria-label="Close">×</button><h3>Crop logo</h3>
      <div class="su-cvp"><img src="${src}" draggable="false"></div><label class="su-cz">Zoom<input type="range" min="0.5" max="4" step="0.01" value="1"></label>
      <div class="su-actions"><button class="su-btn ghost" data-cx>Cancel</button><button class="su-btn" data-cok>Apply crop</button></div></div>`;
    document.body.appendChild(w); const vp=w.querySelector('.su-cvp'), img=vp.querySelector('img'), z=w.querySelector('input'); let s=1,tx=0,ty=0;
    const draw=()=>{ img.style.transform=`translate(${tx}px,${ty}px) scale(${s})`; };
    img.onload=()=>{ const r=Math.min(vp.clientWidth/img.naturalWidth,vp.clientHeight/img.naturalHeight); img.style.width=img.naturalWidth*r+'px'; tx=(vp.clientWidth-img.naturalWidth*r)/2; ty=(vp.clientHeight-img.naturalHeight*r)/2; draw(); };
    if(img.complete) img.onload();
    z.oninput=()=>{ s=+z.value; draw(); };
    vp.onpointerdown=e=>{ const sx=e.clientX-tx, sy=e.clientY-ty; vp.setPointerCapture(e.pointerId); vp.onpointermove=ev=>{ tx=ev.clientX-sx; ty=ev.clientY-sy; draw(); }; vp.onpointerup=()=>{ vp.onpointermove=null; }; };
    const close=()=>w.remove(); w.onclick=e=>{ if(e.target===w||e.target.closest('.su-x,[data-cx]')) close(); };
    w.querySelector('[data-cok]').onclick=()=>{ const k=2, c=document.createElement('canvas'); c.width=vp.clientWidth*k; c.height=vp.clientHeight*k; const x=c.getContext('2d');
      const dw=img.getBoundingClientRect().width, dh=img.getBoundingClientRect().height, vr=vp.getBoundingClientRect(), ir=img.getBoundingClientRect();
      x.drawImage(img,(ir.left-vr.left)*k,(ir.top-vr.top)*k,dw*k,dh*k); done(c.toDataURL('image/png')); close(); }; }

  // ---------- Products: admin edits · supplier submits · customer sees what they buy ----------
  let PQ='', PF='';
  const srcLabel=id=>{ const s=SD.source(id); return s.via==='admin'?'Admin edit':s.via==='supplier'?'Supplier (approved)':s.via==='feed'?'Supplier feed':'Sample data'; };
  const lastReq=id=>(SD.requests().find(r=>r.pid===id&&r.status!=='replaced')||null);
  VIEWS.products=()=>{ if(CUSTV) return custProducts();
    const opts=ADMIN?[['','All products'],['edited','Edited by admin'],['pending','Waiting for review'],['__na','Has Data NA'],['low','Lowest scoring']]:[['','All your products'],['pending','In review'],['__na','Has Data NA'],['low','Lowest scoring']];
    return `<div class="su-toolbar"><div class="su-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input data-pq placeholder="Search products…" value="${esc(PQ)}"></div>
      <select data-pf>${opts.map(([k,l])=>`<option value="${k}"${k===PF?' selected':''}>${l}</option>`).join('')}</select></div>
      ${SUPV?'<div class="su-alert">Changes you submit are checked by Merchsmith before the score updates. Missing data scores 0, so filling gaps is the quickest way to improve.</div>':''}
      <div class="su-card" id="suProds">${prodTable()}</div>`; };
  function prodTable(){ let R=products(); const q=PQ.toLowerCase();
    if(q) R=R.filter(r=>(r.p.name+' '+r.p.supplier+' '+r.p.id).toLowerCase().includes(q));
    if(PF==='edited') R=R.filter(r=>SD.source(r.p.id).via==='admin');
    if(PF==='pending') R=R.filter(r=>SD.pending(x=>x.pid===r.p.id).length);
    if(PF==='__na') R=R.filter(r=>r.s.pillars.some(x=>x.na));
    R.sort(PF==='low'?(a,b)=>a.s.total-b.s.total:(a,b)=>a.p.name.localeCompare(b.p.name));
    const shown=R.slice(0,120);
    return `<p class="su-note">${R.length} product${R.length===1?'':'s'}${R.length>120?' · showing the first 120':''}. ${ADMIN?'Edits save straight away and the score updates everywhere.':'Click a product to see how it shows in the store.'}</p>
      <div class="su-tbl"><div class="su-tr su-th s6"><span>Product</span><span>Score</span><span>Pillars</span><span>Evidence</span><span>${ADMIN?'Data from':'Status'}</span><span></span></div>
      ${shown.map(r=>{ const lr=lastReq(r.p.id), pend=lr&&lr.status==='pending';
        const status=ADMIN?`${srcLabel(r.p.id)}${pend?'<br><em class="su-pend">Change in review</em>':''}`:(lr?`<em class="su-st ${lr.status}">${lr.status==='pending'?'In review':lr.status==='approved'?'Approved':'Not approved'}</em>${lr.status==='rejected'&&lr.reason?`<small>${esc(lr.reason)}</small>`:''}`:'<small>From your feed</small>');
        return `<div class="su-tr s6"><span data-supid="${esc(r.p.id)}"><b>${esc(r.p.name)}</b><small>${esc(r.p.supplier||'')} · ${esc(String(r.p.id).toUpperCase())}</small></span><span>${scoreChip(r.s)}</span><span>${dots(r.s)}</span><span>${evid(r.s)}</span><span class="su-src">${status}</span><span><button class="su-btn sm${ADMIN?'':' ghost'}" data-sedit="${esc(r.p.id)}">${ADMIN?'Edit data':'Update data'}</button></span></div>`; }).join('')||'<div class="su-empty">No products match.</div>'}</div>`; }
  WIRE.products=()=>{ if(CUSTV) return; const q=root.querySelector('[data-pq]'), up=()=>{ document.getElementById('suProds').innerHTML=prodTable(); };
    q.oninput=()=>{ PQ=q.value; up(); }; root.querySelector('[data-pf]').onchange=e=>{ PF=e.target.value; up(); }; };
  // sortable, and each field goes somewhere useful
  let CS={k:'spend',d:-1};
  const DEPTID=d=>String(d||'').toLowerCase();
  function custProducts(){ const R=products(), HR=histRows(), Y=H.periodRange('ytd').cur, sp={}, ln={};
    HR.filter(r=>r.m>=Y[0]&&r.m<=Y[1]).forEach(r=>{ sp[r.p.id]=(sp[r.p.id]||0)+r.value; });
    let range=[]; try{ range=(MSCAT.distRange?MSCAT.distRange():MSCAT.all()).map(p=>({p,s:M.score(p)})); }catch(e){}
    // products that appear on real orders → the spend links to those orders
    let onOrders=new Set(); try{ (J('ms-orders',[])||[]).filter(o=>!o.customer||o.customer===CUST).forEach(o=>(o.lines||[]).forEach(l=>onOrders.add(String(l.name||'').toLowerCase()))); }catch(e){}
    const top=(bands()[1]||[60])[0], X=R.map(r=>({r,spend:sp[r.p.id]||0,alt:r.s.shown<top?greener(r,range):null}));
    const KEY={name:x=>x.r.p.name.toLowerCase(),dept:x=>String(x.r.p.dept||''),score:x=>x.r.s.total,ev:x=>x.r.s.known,spend:x=>x.spend,alt:x=>x.alt?x.alt.s.shown-x.r.s.shown:-1};
    X.sort((a,b)=>{ const A=KEY[CS.k](a), B=KEY[CS.k](b); return (A<B?-1:A>B?1:0)*CS.d; });
    const th=(k,l)=>`<button class="su-sort${CS.k===k?' on':''}" data-csort="${k}">${l}${CS.k===k?(CS.d>0?' ▲':' ▼'):''}</button>`;
    return `<div class="su-card"><p class="su-note">Everything ${CUSTNAME} has ordered this year, with its Evermerch score. Click a column heading to sort. Product names open the store, scores and pillars open the full assessment, spend opens your orders, and alternatives open the greener product.</p>
      <div class="su-tbl su-ctbl"><div class="su-tr su-th s6c"><span>${th('name','Product')}</span><span>${th('dept','Category')}</span><span>${th('score','Score')}</span><span>${th('ev','Pillars')}</span><span>${th('spend','Spend this year')}</span><span>${th('alt','Greener alternative')}</span></div>
      ${X.map(({r,spend,alt})=>{ const nm=r.p.name, ord=onOrders.has(nm.toLowerCase());
        return `<div class="su-tr s6c"><span><a class="su-lnk" href="Merchsmith Store.html#product=${esc(r.p.id)}" title="Open in the store"><b>${esc(nm)}</b></a></span>
          <span><a class="su-lnk sm" href="Merchsmith Store.html#dept=${esc(DEPTID(r.p.dept))}" title="Browse this category">${esc(r.p.dept||'—')}</a></span>
          <span><button class="su-lb" data-supid="${esc(r.p.id)}" title="See the full assessment">${scoreChip(r.s)}</button></span>
          <span><button class="su-lb" data-supid="${esc(r.p.id)}" title="See the full assessment">${dots(r.s)}</button></span>
          <span>${ord?`<a class="su-lnk" href="Merchsmith Orders.html#q=${encodeURIComponent(nm)}" title="See the orders">${gbp(spend)}</a>`:`<a class="su-lnk" href="#tab=progress" data-sugo="progress" title="See spend over time">${gbp(spend)}</a>`}</span>
          <span>${alt?`<a class="su-lnk" href="Merchsmith Store.html#product=${esc(alt.p.id)}" title="Open the greener product"><b>${esc(alt.p.name)}</b></a><small>${alt.s.shown} · ${esc(alt.s.label)} · +${alt.s.shown-r.s.shown} points <button class="su-lb su-cmp" data-supid="${esc(alt.p.id)}">See assessment</button></small>`:'<small>—</small>'}</span></div>`; }).join('')}</div></div>`; }
  root.addEventListener('click',e=>{ const b=e.target.closest('[data-csort]'); if(!b) return; const k=b.dataset.csort; CS=CS.k===k?{k,d:-CS.d}:{k,d:k==='name'||k==='dept'?1:-1}; render(); });

  // ---------- Review: supplier changes waiting for Platform Admin ----------
  VIEWS.review=()=>{ const P=SD.pending(), done=SD.requests().filter(r=>r.status==='approved'||r.status==='rejected').slice(0,10);
    return `${P.length?P.map(r=>{ const p=r.type==='product'?MSCAT.get(r.pid):null;
      return `<div class="su-card su-rv" data-rid="${r.id}"><div class="su-rvh"><div><b>${r.type==='product'?esc(p?p.name:r.pid):'Manufacturer certification · '+esc(r.cert.name)}</b><span>${esc(r.supplier)} · submitted by ${esc(r.by||'')} · ${new Date(r.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span></div>${p?`<button class="su-btn sm ghost" data-sedit="${esc(r.pid)}">Open current data</button>`:''}</div>
        ${r.note?`<p class="su-rvn"><b>Note:</b> ${esc(r.note)}</p>`:''}${r.evidence?`<p class="su-rvn"><b>Evidence:</b> ${esc(r.evidence)}</p>`:'<p class="su-rvn su-warn">No evidence attached.</p>'}
        ${r.type==='product'&&E?E.diffHTML(r.before,r.rec,p):`<p class="su-rvn">${esc(r.cert.name)} · ${r.cert.scope==='site'?'production site':'company'}${r.cert.issuer?' · '+esc(r.cert.issuer):''}</p>`}
        <div class="su-rva"><input data-rreason placeholder="Reason (shown to the supplier if not approved)"><button class="su-btn ghost" data-rno="${r.id}">Don’t approve</button><button class="su-btn" data-rok="${r.id}">Approve${r.type==='product'?' · update score':''}</button></div></div>`; }).join('')
      :'<div class="su-card"><h3>Nothing to review</h3><p class="su-note">When a supplier updates the sustainability data for a product, or adds a manufacturer certification, it waits here. Scores only change once you approve.</p></div>'}
      ${done.length?`<div class="su-card"><h3>Recent decisions</h3><div class="su-tbl">${done.map(r=>`<div class="su-tr s4"><span><b>${esc(r.type==='product'?((MSCAT.get(r.pid)||{}).name||r.pid):r.cert.name)}</b><small>${esc(r.supplier)}</small></span><span><em class="su-st ${r.status}">${r.status==='approved'?'Approved':'Not approved'}</em></span><span>${esc(r.decidedBy||'')}</span><span>${new Date(r.decidedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}${r.reason?' · '+esc(r.reason):''}</span></div>`).join('')}</div></div>`:''}`; };
  WIRE.review=()=>{ root.querySelectorAll('[data-rok],[data-rno]').forEach(b=>b.onclick=()=>{ const ok=!!b.dataset.rok, id=b.dataset.rok||b.dataset.rno, why=b.closest('.su-rv').querySelector('[data-rreason]').value.trim();
    if(!ok&&!why){ toast('Give the supplier a reason'); return; } SD.decide(id,ok,'Platform Admin',why); const i=TABS.findIndex(t=>t[0]==='review'); if(i>-1) TABS[i][1]='Review'+(pendingN()?' ('+pendingN()+')':''); render(); toast(ok?'Approved · score updated':'Sent back to the supplier'); }); };

  // ---------- supplier: manufacturer certifications ----------
  VIEWS.mycerts=()=>{ const C=SD.supplierCerts(SUP), P=SD.requests().filter(r=>r.type==='supplier'&&r.supplier===SUP).slice(0,10), L=M.certLib();
    return `<div class="su-card"><h3>${esc(SUP)} · manufacturer certifications</h3><p class="su-note">Company or production-site certifications show on every one of your products. Product certifications are added to each product’s data.</p>
        <div class="su-supc">${C.map(c=>{ const m=M.matchCert(c.name), g=m&&M.certLogo(m.id); return `<span class="su-chipx">${g&&g.img?`<img src="${g.img}" alt="" style="height:18px;${M.toneCss(g.tone==='white'?'black':g.tone,true)}">`:''}${esc(c.name)} <small>${c.scope==='site'?'site':'company'}</small></span>`; }).join('')||'<span class="su-none">None recorded yet.</span>'}</div></div>
      <div class="su-card"><h3>Add a certification</h3><p class="su-note">Merchsmith checks the certificate before it appears on your products.</p>
        <div class="su-form su-certreq"><label>Certification<select data-qc>${L.map(c=>`<option>${esc(c.name)}</option>`).join('')}<option value="__other">Other…</option></select></label>
          <label>Other name<input data-qo placeholder="Only if not in the list"></label>
          <label>Covers<select data-qs><option value="company">The whole company</option><option value="site">A production site</option></select></label>
          <label>Issuer<input data-qi placeholder="e.g. B Lab"></label>
          <label>Certificate number or link<input data-qe placeholder="Required"></label></div>
        <div class="su-actions"><button class="su-btn" data-qsend>Send for review</button></div></div>
      ${P.length?`<div class="su-card"><h3>Your requests</h3><div class="su-tbl">${P.map(r=>`<div class="su-tr s4"><span><b>${esc(r.cert.name)}</b><small>${r.cert.scope==='site'?'Production site':'Company'}</small></span><span><em class="su-st ${r.status}">${r.status==='pending'?'In review':r.status==='approved'?'Approved':'Not approved'}</em></span><span>${new Date(r.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span><span><small>${esc(r.reason||'')}</small></span></div>`).join('')}</div></div>`:''}`; };
  WIRE.mycerts=()=>{ const b=root.querySelector('[data-qsend]'); if(!b) return; b.onclick=()=>{ const $=s=>root.querySelector(s); let n=$('[data-qc]').value; if(n==='__other') n=$('[data-qo]').value.trim();
    const ev=$('[data-qe]').value.trim(); if(!n||!ev){ toast('Add the certification and its number or link'); return; }
    SD.submitSupplierCert(SUP,{name:n,scope:$('[data-qs]').value,issuer:$('[data-qi]').value.trim()},{by:'Supplier · '+SUP,evidence:ev}); render(); toast('Sent to Merchsmith for review'); }; };

  // ---------- admin: the public “How products are scored” page ----------
  VIEWS.rulespage=()=>window.MSSUSRULES?MSSUSRULES.editorHTML():'<p class="su-none">Rules page editor not loaded.</p>';
  WIRE.rulespage=()=>{ const R=window.MSSUSRULES; if(!R) return;
    root.querySelector('[data-rpsave]').onclick=()=>{ R.save(R.readEditor(root)); render(); toast('Rules page saved · live on every store'); };
    root.querySelector('[data-rpreset]').onclick=()=>{ R.reset(); render(); toast('Rules page reset to the default wording'); }; };

  // ---------- admin: data quality ----------
  VIEWS.quality=()=>{ const R=products(), C={Complete:0,Partial:0,Insufficient:0}; R.forEach(r=>C[r.s.completeness]++);
    const worst=R.filter(r=>r.s.completeness!=='Complete').sort((a,b)=>a.s.known-b.s.known);
    return `<div class="su-kpis">${kpi(C.Complete,'Complete','all five pillars have data')}${kpi(C.Partial,'Partial','3–4 pillars')}${kpi(C.Insufficient,'Insufficient','2 or fewer — mark provisional')}</div>
      <div class="su-card"><h3>Missing data by pillar</h3><div class="su-pbars">${M.PILLARS.map((P,i)=>{ const n=R.filter(r=>r.s.pillars[i].na).length; return `<div class="su-pl">${esc(P.t)}</div><div class="su-pt"><i style="width:${n/(R.length||1)*100}%;background:#e3846f"></i></div><div class="su-pv"><b>${n}</b> Data NA</div>`; }).join('')}</div></div>
      <div class="su-card"><h3>Products missing data</h3><p class="su-note">Ask the supplier for these fields. Missing pillars score 0 until the data arrives.</p>${table(worst.slice(0,40))}</div>`; };

  // ---------- admin: scoring rules ----------
  VIEWS.rules=()=>{ const R=M.rules(), num=(k,v,step)=>`<input type="number" data-sur="${k}" value="${v}" step="${step||1}">`;
    const tot=Object.values(R.weights).reduce((a,b)=>a+(+b),0);
    return `<div class="su-card"><div class="su-rh"><h3>Rules v${esc(R.version)}</h3><span class="su-note">Last changed ${esc(R.updated)} · ${esc(R.epiEdition)}</span></div>
        <p class="su-note">Saving creates a new rules version and rescores every product. In production, published scores would keep the version they were made with.</p></div>
      <div class="su-grid2">
        <div class="su-card"><h3>Pillar weights <small id="suWt" class="${tot===100?'':'bad'}">Total ${tot}/100</small></h3><p class="su-note">The only numbers that must add up to 100. Each pillar’s 0–5 score is turned into points: score ÷ 5 × weight.</p>
          <div class="su-form">${M.PILLARS.map(P=>`<label>${esc(P.t)}${num('w.'+P.k,R.weights[P.k])}</label>`).join('')}</div></div>
        <div class="su-card"><h3>Score labels</h3><p class="su-note">The lowest score for each label.</p>
          <div class="su-form">${R.labels.map((l,i)=>`<label><input data-sul="${i}" value="${esc(l[1])}">${num('l.'+i,l[0])}</label>`).join('')}</div></div>
      </div>
      <div class="su-sect"><b>Scoring thresholds</b><span>What a product needs for each score in a pillar. These don’t add up to anything.</span></div>
      <div class="su-grid2">
        <div class="su-card"><h3>Origin (EPI) bands</h3><p class="su-note">Country EPI score at or above each figure.</p>
          <div class="su-form"><label>High EPI ${num('e.high',R.epiBands.high)}</label><label>Mid EPI ${num('e.mid',R.epiBands.mid)}</label><label>Low EPI ${num('e.low',R.epiBands.low)}</label><label>EPI edition<input data-sured value="${esc(R.epiEdition)}"></label></div></div>
        <div class="su-card"><h3>Raw Materials thresholds</h3><p class="su-note">Not weights: the minimum % of recycled + renewable content a product needs for each score. 5/5 also needs independent evidence and traceability.</p>
          <div class="su-form"><label>For 5/5 (%) ${num('m.t5',R.materials.t5)}</label><label>For 4/5 (%) ${num('m.t4',R.materials.t4)}</label><label>For 3/5 (%) ${num('m.t3',R.materials.t3)}</label></div></div>
      </div>
      <div class="su-grid2">
        <div class="su-card"><h3>Longevity thresholds</h3><p class="su-note">5/5 also needs the product to be repairable.</p>
          <div class="su-form"><label>5/5 life (years) ${num('g.life5',R.longevity.life5,.5)}</label><label>5/5 warranty (years) ${num('g.warranty5',R.longevity.warranty5,.5)}</label><label>4/5 life (years) ${num('g.life4',R.longevity.life4,.5)}</label><label>3/5 life (years) ${num('g.life3',R.longevity.life3,.5)}</label></div></div>
        <div class="su-card"><h3>Packaging &amp; evidence</h3>
          <div class="su-form"><label>Packaging recycled content for 5/5 (%) ${num('p.recycled5',R.packaging.recycled5)}</label><label>Highest score from an unsupported claim (tier C) ${num('tierCCap',R.tierCCap)}</label><label>Pillars with data for “Complete” ${num('c.complete',R.completeness.complete)}</label><label>…for “Partial” ${num('c.partial',R.completeness.partial)}</label></div></div>
      </div>
      <div class="su-card"><h3>EPI country table <small>${Object.keys(R.epi).length} countries</small></h3><p class="su-note">Prototype values. Load the official EPI edition before go-live.</p>
        <div class="su-epi">${Object.entries(R.epi).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<label><span>${esc(c)}</span><input type="number" step=".1" data-suepi="${esc(c)}" value="${v}"></label>`).join('')}
          <label class="add"><input data-suepinew placeholder="Add country"><input type="number" step=".1" data-suepinewv placeholder="EPI"></label></div></div>
      <div class="su-actions sticky"><span class="su-err" data-suerr></span><button class="su-btn ghost" data-sureset>Reset to handover defaults</button><button class="su-btn" data-surules>Save rules</button></div>`; };
  WIRE.rules=()=>{ const wt=()=>{ const t=M.PILLARS.reduce((s,P)=>s+(+root.querySelector(`[data-sur="w.${P.k}"]`).value||0),0); const el=document.getElementById('suWt'); el.textContent='Total '+t+'/100'; el.className=t===100?'':'bad'; return t; };
    M.PILLARS.forEach(P=>root.querySelector(`[data-sur="w.${P.k}"]`).oninput=wt);
    root.querySelector('[data-sureset]').onclick=()=>{ M.resetRules(); render(); toast('Rules reset to the handover defaults'); };
    root.querySelector('[data-surules]').onclick=()=>{ const err=root.querySelector('[data-suerr]'); if(wt()!==100){ err.textContent='Weights must add up to 100.'; return; }
      const R=M.rules(), v=k=>+root.querySelector(`[data-sur="${k}"]`).value;
      M.PILLARS.forEach(P=>R.weights[P.k]=v('w.'+P.k));
      R.labels=R.labels.map((l,i)=>[v('l.'+i),root.querySelector(`[data-sul="${i}"]`).value.trim()||l[1]]);
      R.epiBands={high:v('e.high'),mid:v('e.mid'),low:v('e.low')}; R.epiEdition=root.querySelector('[data-sured]').value.trim()||R.epiEdition;
      R.materials={t5:v('m.t5'),t4:v('m.t4'),t3:v('m.t3')}; R.longevity={life5:v('g.life5'),warranty5:v('g.warranty5'),life4:v('g.life4'),life3:v('g.life3')};
      R.packaging={recycled5:v('p.recycled5')}; R.tierCCap=v('tierCCap'); R.completeness={complete:v('c.complete'),partial:v('c.partial')};
      root.querySelectorAll('[data-suepi]').forEach(i=>{ R.epi[i.dataset.suepi]=+i.value; });
      const nc=root.querySelector('[data-suepinew]').value.trim(), nv=root.querySelector('[data-suepinewv]').value; if(nc&&nv!=='') R.epi[nc]=+nv;
      const [a,b]=String(R.version).split('.'); R.version=a+'.'+((+b||0)+1); R.updated=new Date().toISOString().slice(0,10);
      M.setRules(R); render(); toast('Rules v'+R.version+' saved · every product rescored'); }; };

  const css=`.su-tabs{display:flex;gap:4px;margin-top:22px;border-bottom:1px solid var(--line-soft);overflow-x:auto;scrollbar-width:none;}
  .su-tab{white-space:nowrap;cursor:pointer;border:0;background:none;font:inherit;font-size:14.5px;font-weight:700;padding:11px 16px;border-bottom:2.5px solid transparent;margin-bottom:-1px;color:var(--ink-2);}
  .su-tab.on{color:var(--periwinkle-deep);border-bottom-color:var(--periwinkle-deep);}
  .su-body{padding-top:22px;display:flex;flex-direction:column;gap:18px;}
  .su-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;}
  .su-kpi{background:#fff;border:1px solid var(--line-soft);border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:3px;}
  .su-kpi b{font-family:var(--serif);font-weight:500;font-size:32px;line-height:1.1;} .su-kpi span{font-size:13px;font-weight:700;color:var(--ink-2);} .su-kpi small{font-size:12px;color:var(--muted);}
  .su-grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px;} @media(max-width:900px){.su-grid2{grid-template-columns:1fr;}}
  .su-card{background:#fff;border:1px solid var(--line-soft);border-radius:16px;padding:18px 20px;min-width:0;}
  .su-card h3{font-family:var(--serif);font-weight:500;font-size:21px;margin:0 0 8px;display:flex;align-items:baseline;gap:10px;} .su-card h3 small{font-family:var(--sans);font-size:12px;font-weight:700;color:var(--muted);} .su-card h3 small.bad{color:#b3261e;}
  .su-note{font-size:13px;color:var(--text-soft);margin:0 0 12px;line-height:1.5;}
  .su-stack{display:flex;height:16px;border-radius:999px;overflow:hidden;background:var(--paper-2);} .su-stack i{display:block;height:100%;}
  .su-leg{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:12px;font-size:12.5px;color:var(--ink-2);} .su-leg span{display:flex;align-items:center;gap:6px;} .su-leg i{width:10px;height:10px;border-radius:3px;} .su-leg em{font-style:normal;color:var(--muted);}
  .su-pbars{display:grid;grid-template-columns:auto 1fr auto;gap:10px 14px;align-items:center;}
  .su-pl{font-size:13.5px;font-weight:600;} .su-pt{height:10px;border-radius:999px;background:var(--paper-2);overflow:hidden;} .su-pt i{display:block;height:100%;border-radius:999px;}
  .su-pv{font-size:12.5px;color:var(--muted);white-space:nowrap;} .su-pv b{font-size:14px;color:var(--ink);} .su-pv em{font-style:normal;color:#b3261e;font-weight:700;margin-left:4px;}
  .su-tbl{display:flex;flex-direction:column;}
  .su-tr{display:grid;grid-template-columns:minmax(0,2.2fr) 110px 120px 100px;gap:12px;align-items:center;padding:10px 4px;border-top:1px solid var(--paper-2);font-size:13.5px;cursor:pointer;}
  .su-tr:has(span:nth-child(5)){grid-template-columns:minmax(0,2.2fr) 110px 120px 100px 110px;} .su-tr.s4{grid-template-columns:minmax(0,2fr) 1fr 1fr 1fr;cursor:default;}
  .su-tr:not(.su-th):hover{background:var(--paper);} .su-th{border-top:0;cursor:default;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);}
  .su-tr b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .su-tr small{font-size:12px;color:var(--muted);}
  .su-chip{display:inline-flex;align-items:baseline;gap:6px;font-weight:800;font-size:15px;color:var(--c);} .su-chip small{font-size:11.5px;font-weight:700;color:var(--ink-2);}
  .su-dots{display:flex;gap:4px;align-items:flex-end;height:22px;} .su-dots i{width:12px;height:22px;border-radius:3px;background:var(--paper-2);position:relative;overflow:hidden;}
  .su-dots i::after{content:"";position:absolute;left:0;right:0;bottom:0;height:var(--h);background:var(--periwinkle-deep);} .su-dots i.na{background:repeating-linear-gradient(45deg,#f3c6bf 0 3px,#fff 3px 6px);}
  .su-ev{font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 9px;} .su-ev.complete{background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);} .su-ev.partial{background:#fbeccd;color:#9a6b1f;} .su-ev.insufficient{background:#fde8e6;color:#b3261e;}
  .su-empty{padding:14px;color:var(--muted);font-size:13px;}
  .su-toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
  .su-search{flex:1;min-width:220px;display:flex;align-items:center;gap:9px;background:#fff;border:1px solid var(--line-soft);border-radius:11px;padding:9px 13px;} .su-search svg{width:17px;height:17px;fill:none;stroke:var(--muted);stroke-width:1.8;} .su-search input{border:0;outline:0;font:inherit;font-size:14px;width:100%;}
  .su-toolbar select{font:inherit;font-size:13.5px;border:1px solid var(--line-soft);border-radius:11px;padding:9px 12px;background:#fff;}
  .su-pgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;}
  .su-hist{display:grid;grid-template-columns:62px 1fr 30px;gap:7px 10px;align-items:center;font-size:12.5px;} .su-hist i{display:block;height:10px;border-radius:999px;background:var(--periwinkle-deep);min-width:2px;} .su-hist i.na{background:#e3846f;} .su-hist b{text-align:right;}
  .su-themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;}
  .su-thm{display:flex;flex-direction:column;gap:8px;border:1.5px solid var(--line-soft);border-radius:12px;padding:10px;cursor:pointer;font-size:13px;} .su-thm.on{border-color:var(--periwinkle-deep);box-shadow:0 0 0 3px var(--tint-peri);} .su-thm input{display:none;}
  .su-sw{height:46px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);display:flex;align-items:flex-end;gap:4px;padding:8px;} .su-sw i{flex:1;height:6px;border-radius:2px;}
  .su-custom{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-top:14px;} .su-custom[hidden]{display:none;}
  .su-custom label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;border:1px solid var(--line-soft);border-radius:10px;padding:6px 10px;} .su-custom input{width:34px;height:26px;border:0;padding:0;background:none;}
  .su-tog{display:flex;gap:12px;align-items:flex-start;cursor:pointer;} .su-tog input{display:none;} .su-tog>span{flex:none;width:40px;height:23px;border-radius:999px;background:var(--line-soft);position:relative;transition:.15s;margin-top:1px;}
  .su-tog>span::after{content:"";position:absolute;top:3px;left:3px;width:17px;height:17px;border-radius:50%;background:#fff;transition:.15s;box-shadow:0 1px 3px rgba(0,0,0,.2);} .su-tog input:checked+span{background:var(--periwinkle-deep);} .su-tog input:checked+span::after{left:20px;}
  .su-tog b{display:block;font-size:14px;} .su-tog small{font-size:12.5px;color:var(--muted);}
  .su-actions{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:14px;} .su-actions.sticky{position:sticky;bottom:0;background:var(--paper);padding:12px 0;margin:0;}
  .su-err{flex:1;font-size:13px;font-weight:700;color:#b3261e;}
  .su-btn{font:inherit;font-size:14px;font-weight:700;border:0;border-radius:11px;padding:10px 18px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;} .su-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);}
  .su-prevwrap{} .su-prevh{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);} .su-prevwrap .sus-panel{margin-top:10px;}
  .su-rh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;}
  .su-form{display:flex;flex-direction:column;gap:9px;} .su-form label{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13.5px;font-weight:600;}
  .su-form input{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 10px;width:110px;} .su-form label input:not([type=number]){width:auto;flex:1;}
  .su-epi{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px 18px;} .su-epi label{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;}
  .su-epi input{font:inherit;font-size:13px;border:1px solid var(--line-soft);border-radius:8px;padding:5px 8px;width:76px;} .su-epi .add input:first-child{flex:1;width:auto;}
  .su-scrim{position:fixed;inset:0;background:rgba(20,22,45,.45);z-index:1800;display:grid;place-items:start center;padding:5vh 16px;overflow:auto;}
  .su-modal{background:var(--paper);border-radius:20px;width:min(1080px,100%);padding:14px 18px 18px;position:relative;} .su-modal .sus-panel{margin:16px 0 8px;}
  .su-x{position:absolute;top:8px;right:14px;border:0;background:none;font-size:26px;color:var(--muted);cursor:pointer;} .su-mnote{font-size:12.5px;color:var(--muted);margin:0 4px;}
  .su-sect{display:flex;flex-direction:column;gap:2px;margin-top:6px;} .su-sect b{font-family:var(--serif);font-weight:500;font-size:22px;} .su-sect span{font-size:13px;color:var(--text-soft);}
  .su-gl{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;} .su-g{display:flex;gap:12px;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;background:var(--paper);}
  .su-gn{flex:none;width:26px;height:26px;border-radius:50%;background:var(--green-deep,#1d7c4d);color:#fff;font-weight:800;font-size:13px;display:grid;place-items:center;}
  .su-g b{display:block;font-size:14.5px;} .su-g p{margin:6px 0 8px;font-size:13px;line-height:1.5;color:var(--ink-2);}
  .su-gm{display:flex;gap:14px;margin-top:4px;font-size:12px;color:var(--muted);} .su-gm strong{color:var(--ink);font-size:13.5px;}
  .su-glink{font-size:13px;font-weight:700;color:var(--periwinkle-deep);}
  .su-clib{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;}
  .su-cl{display:flex;gap:12px;border:1px solid var(--line-soft);border-radius:14px;padding:12px;}
  .su-clprev{flex:none;width:96px;height:96px;border-radius:10px;background:var(--paper);display:grid;place-items:center;overflow:hidden;} .su-clprev.dark{background:#527489;}
  .su-clprev img{max-width:84px;max-height:84px;object-fit:contain;} .su-nologo{font-size:11px;color:var(--muted);text-align:center;padding:6px;} .su-clprev.dark .su-nologo{color:#fff;}
  .su-clf{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;} .su-clf input,.su-clf select{font:inherit;font-size:13px;border:1px solid var(--line-soft);border-radius:8px;padding:5px 8px;width:100%;}
  .su-cln{font-weight:700!important;} .su-clm{display:flex;flex-direction:column;gap:2px;font-size:11px;font-weight:700;color:var(--muted);}
  .su-cltone{display:flex;border:1px solid var(--line-soft);border-radius:8px;overflow:hidden;} .su-cltone button{flex:1;font:inherit;font-size:11.5px;font-weight:700;border:0;background:#fff;padding:5px 4px;cursor:pointer;color:var(--ink-2);} .su-cltone button.on{background:var(--periwinkle-deep);color:#fff;}
  .su-clact{display:flex;gap:6px;flex-wrap:wrap;} .su-btn.sm{font-size:12px;padding:6px 10px;border-radius:8px;} .su-btn.danger{color:#b3261e;}
  .su-cladd{border:1.5px dashed var(--line-soft);border-radius:14px;background:none;font:inherit;font-weight:700;color:var(--periwinkle-deep);cursor:pointer;min-height:120px;}
  .su-ok{font-size:12px;font-weight:800;color:var(--green-deep,#1d7c4d);} .su-warn{font-size:12px;font-weight:800;color:#9a6b1f;} .su-bad{font-style:normal;color:#b3261e;font-weight:700;}
  .su-sups{display:flex;flex-direction:column;} .su-sup{display:grid;grid-template-columns:180px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--paper-2);font-size:13.5px;}
  .su-supc{display:flex;flex-wrap:wrap;gap:6px;} .su-chipx{display:inline-flex;align-items:center;gap:5px;background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);font-weight:700;font-size:12.5px;border-radius:999px;padding:3px 6px 3px 10px;} .su-chipx small{font-weight:600;opacity:.8;}
  .su-chipx button{border:0;background:none;cursor:pointer;color:inherit;font-size:15px;line-height:1;} .su-none{color:var(--muted);font-size:12.5px;}
  .su-supadd{display:flex;gap:6px;} .su-supadd select{font:inherit;font-size:12.5px;border:1px solid var(--line-soft);border-radius:8px;padding:5px 8px;}
  @media(max-width:900px){.su-sup{grid-template-columns:1fr;}}
  .su-crop{width:min(520px,100%);} .su-crop h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:6px 0 12px;}
  .su-cvp{width:100%;height:240px;border-radius:12px;overflow:hidden;position:relative;cursor:grab;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px;} .su-cvp img{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;}
  .su-cz{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;margin-top:10px;} .su-cz input{flex:1;}
  .su-search input{border:0!important;box-shadow:none!important;padding:0!important;min-height:0!important;outline:0;}
  .su-ptool{align-items:flex-end;} .su-pl2{display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:var(--muted);}
  .su-pl2 select,.su-pl2 input{font:inherit;font-size:13.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink);border:1px solid var(--line-soft);border-radius:11px;padding:8px 11px;background:#fff;}
  .su-pvs{font-size:13px;color:var(--muted);padding-bottom:9px;} .su-tog.sm{align-items:center;padding-bottom:6px;} .su-tog.sm b{font-size:13.5px;}
  .su-pnote{margin:-6px 0 0;} .su-stl li{list-style:none;margin-left:-20px;} .su-stl li i{font-style:normal;font-size:11px;margin-right:8px;} .su-stl li.up i{color:var(--green-deep,#1d7c4d);} .su-stl li.down{color:var(--ink-2);} .su-stl li.down i{color:#b3261e;} .su-stl li.info{color:var(--muted);}
  .su-tr.su-tr.s6c{grid-template-columns:minmax(0,1.8fr) 110px 110px 120px 120px minmax(0,1.6fr);cursor:default;}
  .su-sort{border:0;background:none;font:inherit;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);cursor:pointer;padding:0;text-align:left;} .su-sort:hover,.su-sort.on{color:var(--periwinkle-deep);}
  .su-lnk{color:inherit;text-decoration:none;} .su-lnk:hover{color:var(--periwinkle-deep);text-decoration:underline;} .su-lnk.sm{font-size:13px;color:var(--ink-2);}
  .su-lb{border:0;background:none;padding:0;font:inherit;cursor:pointer;text-align:left;} .su-lb:hover{opacity:.75;} .su-cmp{font-size:11.5px;font-weight:700;color:var(--periwinkle-deep);margin-left:6px;}
  .su-ctbl .su-tr small{display:block;}
  .su-rpp{border-top:1px solid var(--paper-2);padding-top:10px;margin-top:10px;} .su-rpp>b{font-family:var(--serif);font-weight:500;font-size:17px;display:block;margin-bottom:6px;}
  .su-ffl{display:grid;grid-template-columns:26px 1fr;gap:8px;align-items:center;margin-bottom:6px;} .su-ffl span{width:24px;height:24px;border-radius:50%;background:var(--paper);display:grid;place-items:center;font-size:12px;font-weight:800;} .su-ffl input{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 10px;}
  .su-alert{background:#fbeccd;color:#6f4d13;border-radius:12px;padding:11px 15px;font-size:13.5px;} .su-alert a{font-weight:800;color:#6f4d13;}
  .su-gh{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:10px;} .su-gh h3{margin:0;} .su-gh .su-note{flex:1;margin:0;}
  .su-gtrack{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-bottom:14px;}
  .su-gt{border:1.5px solid var(--green-deep,#1d7c4d);border-radius:14px;padding:14px 16px;background:#fff;} .su-gtt b{display:block;font-size:15px;} .su-gtt span{font-size:12px;color:var(--muted);}
  .su-gtm{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0;font-size:12px;color:var(--muted);} .su-gtm strong{color:var(--ink);font-size:13.5px;} .su-gtm .late{color:#b3261e;font-weight:800;}
  .su-gbar{height:9px;border-radius:999px;background:var(--paper-2);overflow:hidden;} .su-gbar i{display:block;height:100%;background:var(--green-deep,#1d7c4d);border-radius:999px;}
  .su-gact{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:12px;color:var(--ink-2);} .su-gact span{flex:1;font-weight:700;} .su-gact button,.su-gdr button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);cursor:pointer;}
  .su-gsh{font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin:6px 0 8px;}
  .su-gsa{display:flex;align-items:center;gap:12px;}
  .su-gdone{margin-top:12px;font-size:13px;} .su-gdone summary{cursor:pointer;font-weight:700;color:var(--ink-2);} .su-gdr{display:flex;gap:12px;align-items:center;padding:7px 0;border-top:1px solid var(--paper-2);} .su-gdr b{flex:1;} .su-gdr span{color:var(--muted);}
  .su-gform{width:min(560px,100%);padding:18px 22px;} .su-gform h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:4px 0 12px;}
  .su-ff{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:var(--ink-2);margin-bottom:10px;} .su-ff input,.su-ff select,.su-ff textarea{font:inherit;font-size:14px;font-weight:500;border:1.5px solid var(--line-soft);border-radius:9px;padding:8px 10px;background:#fff;}
  .su-ffrow{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:10px;}
  .su-stl{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:14.5px;line-height:1.5;}
  .su-swaps{display:flex;flex-direction:column;} .su-swap{display:grid;grid-template-columns:1fr 24px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--paper-2);}
  .su-swap>div{cursor:pointer;display:flex;flex-direction:column;gap:2px;} .su-swap b{font-size:13.5px;} .su-swap small{font-size:12px;color:var(--muted);} .su-swap i{font-style:normal;color:var(--muted);text-align:center;}
  .su-tr.su-tr.s5.s5{grid-template-columns:minmax(0,2fr) 110px 120px 1fr 1.2fr;} .su-tr.su-tr.s6.s6{grid-template-columns:minmax(0,2fr) 110px 120px 100px 1fr 120px;cursor:default;}
  .su-tr.s5>span[data-supid],.su-tr.s6>span[data-supid]{cursor:pointer;}
  .su-src{font-size:12.5px;} .su-pend{font-style:normal;font-size:11.5px;font-weight:800;color:#9a6b1f;}
  .su-st{font-style:normal;font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 9px;} .su-st.pending{background:#fbeccd;color:#9a6b1f;} .su-st.approved{background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);} .su-st.rejected{background:#fde8e6;color:#b3261e;}
  .su-rv{display:flex;flex-direction:column;gap:8px;} .su-rvh{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;} .su-rvh b{display:block;font-size:15.5px;} .su-rvh span{font-size:12.5px;color:var(--muted);}
  .su-rvn{margin:0;font-size:13px;} .su-rva{display:flex;gap:8px;align-items:center;margin-top:6px;} .su-rva input{flex:1;font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:9px;padding:8px 10px;}
  .su-mfoot{display:flex;align-items:center;gap:12px;} .su-mfoot .su-mnote{flex:1;}
  .su-certreq{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;} .su-certreq label{flex-direction:column;align-items:stretch!important;} .su-certreq input,.su-certreq select{width:100%!important;font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 10px;}
  .su-chipx img{display:inline-block;vertical-align:middle;}
  .toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink);color:#fff;font-size:13.5px;font-weight:600;padding:12px 20px;border-radius:12px;z-index:2000;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;} .toast.on{opacity:1;transform:translateX(-50%);}`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  render();
})();
