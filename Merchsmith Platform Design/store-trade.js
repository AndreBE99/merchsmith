/* ============================================================
   store-trade.js — Trade view of the Store for Platform Admin and Distributors (Nov 2026)
   Adds information customers never see:
     • product cards: one quiet line — supplier · stock · how added · last updated
     • product page:  a "Trade info" box — supplier, stock (+ next delivery), how added,
                      last updated, and range status (Recommended / Featured / added by you)
   A "Customer view" switch in the store band hides all of it, AND the distributor panels at
   the bottom of the product page, so the store looks exactly as a customer sees it.
   Customers never see the switch or the trade info.

   Data: supplier from the product · stock from the feed (p._cat.stock.total, and p._cat.stock.byColour
   [{c,q,po,due}] when the feed gives stock per colour) when an import supplied it — the card dot turns
   amber if any colour is low or out; clicking a colour swatch on the product page shows that colour —
   otherwise a stable placeholder until the live stock feed is connected ·
   how added: imported feeds from the import log (CSV file → CSV, JSON feed → API), other
   suppliers by how they connect · range status from MSCAT (curation / distAddedOn).
   Store: localStorage 'ms-store-custview' ('1' = customer view on)
   window.MSTRADE: canSee() · customerView() · on() · set(bool) · info(p) · cardHTML(p) · panelHTML(p) · mount()
   ============================================================ */
window.MSTRADE=window.MSTRADE||(function(){
  const KEY='ms-store-custview';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const role=()=>{ try{ return window.MSID&&MSID.current?MSID.current():'distributor'; }catch(e){ return 'distributor'; } };
  const canSee=()=>role()==='distributor'||role()==='admin';
  const customerView=()=>{ if(!canSee()) return false; try{ return localStorage.getItem(KEY)==='1'; }catch(e){ return false; } };
  const on=()=>canSee()&&!customerView();
  function set(v){ try{ localStorage.setItem(KEY,v?'1':'0'); }catch(e){} paintToggle(); window.dispatchEvent(new HashChangeEvent('hashchange')); }

  // ---- helpers ----
  function rng(seed){ let h=2166136261; for(let i=0;i<seed.length;i++){ h^=seed.charCodeAt(i); h=Math.imul(h,16777619);} return ()=>{ h+=0x6D2B79F5; let t=Math.imul(h^h>>>15,1|h); t^=t+Math.imul(t^t>>>7,61|t); return ((t^t>>>14)>>>0)/4294967296; }; }
  const DAY=86400000;
  const fmtDate=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  function rel(d){ const ms=Date.now()-d.getTime(), h=Math.floor(ms/3600000), days=Math.floor(ms/DAY);
    if(h<1) return 'just now'; if(h<24) return h+'h ago'; if(days<14) return days+'d ago'; if(days<60) return Math.floor(days/7)+'w ago'; return Math.floor(days/30)+'mo ago'; }
  const num=n=>Number(n).toLocaleString('en-GB');
  const short=n=>n>=10000?Math.round(n/1000)+'k':num(n);

  // how each supplier connects (until each supplier's connection is stored on the supplier record)
  const HOW={'XD Connects':'API','PF Concept':'API','Mid Ocean Brands':'API','Senator':'API','Lumen Supplies':'API','BagWorks UK':'CSV','PrintHouse Studio':'CSV','GreenStock':'Manual'};

  function info(p,withRange){
    const c=p._cat||{}, sup=p.supplier||c.supplier||'Unknown supplier', r=rng('trade-'+p.id);
    // ---- how added + last updated ----
    let kind, detail, upd;
    if(c.ingested){
      const log=(window.MSCAT&&MSCAT.importLog)?(MSCAT.importLog(sup)[0]||null):null;
      const src=log&&log.source?String(log.source):'';
      kind=/\.csv\b/i.test(src)||/csv/i.test(src)?'CSV':'API';
      detail=kind==='CSV'?(src?'Price list upload · '+src:'Price list upload (CSV)'):(src?'Supplier feed · '+src:'Supplier feed');
      upd=new Date(log&&log.at?log.at:(c.imported?c.imported+'T09:00:00':Date.now()-3*DAY));
    } else {
      kind=HOW[sup]||'CSV';
      if(kind==='API'){ detail=sup+' API · stock and prices sync daily'; upd=new Date(Date.now()-(1+Math.floor(r()*20))*3600000); }
      else if(kind==='CSV'){ detail='Price list upload (CSV)'; upd=new Date(Date.now()-(3+Math.floor(r()*42))*DAY); }
      else { detail='Added by hand by Merchsmith'; upd=new Date(Date.now()-(20+Math.floor(r()*160))*DAY); }
    }
    // ---- stock (by colour where the feed gives it) ----
    const moq=p.moq||50, dueOf=d=>d?new Date(d):null; let total=null, locs=[], next=null, byC=null;
    if(c.stock&&typeof c.stock.total==='number'){ total=c.stock.total; locs=(c.stock.locations||[]).map(String);
      if(Array.isArray(c.stock.byColour)&&c.stock.byColour.length>1) byC=c.stock.byColour.map(x=>({c:x.c,q:x.q||0,po:x.po||0,due:dueOf(x.due)})); }
    else if(kind!=='Manual'){
      const cols=(p.colours||[]).filter(x=>x&&x!=='One colour'), one=()=>{ const x=r(); return x<.06?0:x<.14?Math.round((moq*.3+r()*moq*1.5)/10)*10:Math.round((300+r()*9000)/50)*50; };
      if(cols.length>1){ byC=cols.map(col=>{ const q=one(); const po=(kind==='API'&&q<moq*2)?Math.round((1000+r()*6000)/100)*100:0;
          return {c:col,q,po,due:po?new Date(Date.now()+(7+Math.floor(r()*28))*DAY):null}; }); total=byC.reduce((t,x)=>t+x.q,0); }
      else { const x=r(); total=x<.08?0:x<.24?Math.round((moq*.4+r()*moq*1.6)/10)*10:Math.round((1000+r()*24000)/50)*50;
        if(kind==='API'&&total<moq*2) next={qty:Math.round((2000+r()*8000)/100)*100,date:new Date(Date.now()+(7+Math.floor(r()*28))*DAY)}; }
      locs=[r()>.5?'UK':'EU']; }
    const lev=q=>q<=0?'out':q<moq*2?'low':'ok';
    const outN=byC?byC.filter(x=>x.q<=0).length:0, lowN=byC?byC.filter(x=>x.q>0&&x.q<moq*2).length:0;
    if(byC&&!next&&total!=null&&total<moq*2){ const d=byC.filter(x=>x.po&&x.due).sort((x,y)=>x.due-y.due)[0]; if(d) next={qty:d.po,date:d.due}; }
    // any colour out or low → amber, so gaps show while browsing
    const status=total==null?'na':total<=0?'out':(total<moq*2||outN||lowN)?'low':'ok';
    const stockShort=total==null?'—':total<=0?'Out':short(total);
    const stockLong=total==null?'Not supplied by '+sup:total<=0?'Out of stock':num(total)+' in stock'+(byC?' across '+byC.length+' colours':'')+(outN?' · '+outN+' out':'')+(!byC&&total<moq*2?' (low)':'');
    // ---- range status ----
    let range='', rangeSub='';
    if(withRange){
    const cat=(window.MSCAT&&MSCAT.get)?MSCAT.get(p.id):null, cu=cat&&cat.curation;
    const featured=cu&&cu.tier==='featured';
    if(role()==='admin'){
      if(cat&&cat.curated){ range='Merchsmith Recommended'+(featured?' · Featured':''); rangeSub=cu&&cu.addedAt?'since '+fmtDate(new Date(cu.addedAt)):''; }
      else range='Not in the Recommended range';
    } else if(window.MSCAT&&MSCAT.distInRange){
      const inR=MSCAT.distInRange(p.id), own=MSCAT.distAddedOn?MSCAT.distAddedOn(p.id):null;
      if(!inR) range='Not in your range';
      else if(own){ range='Added by you'; rangeSub=fmtDate(new Date(own)); }
      else { range='Merchsmith Recommended'+(p._tier==='featured'||featured?' · Featured':''); rangeSub=cu&&cu.addedAt?'since '+fmtDate(new Date(cu.addedAt)):''; }
    }
    }
    return {supplier:sup, kind, detail, updated:upd, updRel:rel(upd), total, status, stockShort, stockLong, locs, next, byC, lev, range, rangeSub};
  }

  // ---- product card: one quiet line ----
  function cardHTML(p){ if(!on()) return ''; const t=info(p);
    const gaps=t.byC?t.byC.filter(x=>x.q<=0).map(x=>x.c):[]; const tip=`${t.supplier} · ${t.stockLong}${gaps.length?' ('+gaps.join(', ')+')':''} · Added via ${t.kind} · Updated ${fmtDate(t.updated)}`;
    return `<div class="ptr" title="${esc(tip)}"><span class="ptr-sup">${esc(t.supplier)}</span><span class="ptr-stk"><i class="ptr-dot ${t.status}"></i>${esc(t.stockShort)}</span><span class="ptr-src">${t.kind} · ${esc(t.updRel)}</span></div>`; }

  // ---- product page: Trade info box ----
  const dueTxt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  let LAST=null; // the product page's stock, for swatch clicks
  function allLine(t){ const next=t.next?` · ${num(t.next.qty)} due ${dueTxt(t.next.date)}`:'';
    const locs=t.locs.length&&t.total!=null?` · ${esc(t.locs.join(', '))}`:'';
    return `<i class="ptr-dot ${t.status}"></i>${esc(t.stockLong)}${locs}${next}`; }
  function colourLine(t,name){ const x=t.byC&&t.byC.find(y=>y.c===name); if(!x) return allLine(t);
    return `<i class="ptr-dot ${t.lev(x.q)}"></i>${esc(x.c)}: ${x.q<=0?'out of stock':num(x.q)+' in stock'}${x.po&&x.due?` · ${num(x.po)} due ${dueTxt(x.due)}`:''} <a class="ptr-all" data-ptrall>all colours</a>`; }
  function panelHTML(p){ if(!on()) return ''; const t=info(p,true); LAST=t;
    return `<div class="spec ptr-box"><h4>Trade info</h4>
      <div class="kv">
        <span class="k">Supplier</span><span class="v">${esc(t.supplier)}</span>
        <span class="k">Stock</span><span class="v" data-ptrstock>${allLine(t)}</span>
        <span class="k">Added via</span><span class="v">${t.kind} <span class="ptr-muted">· updated ${fmtDate(t.updated)}</span></span>
        ${t.range?`<span class="k">Range</span><span class="v ptr-range">${esc(t.range)}${t.rangeSub?` <span class="ptr-muted">· ${esc(t.rangeSub)}</span>`:''}${window.__rangeCtl?window.__rangeCtl(p):''}</span>`:''}
      </div></div>`; }
  // product-page colour swatches → that colour's stock (store-page.js sets .swname on click first)
  document.addEventListener('click',e=>{ const el=document.querySelector('[data-ptrstock]'); if(!el||!LAST) return;
    if(e.target.closest('[data-ptrall]')){ e.preventDefault(); el.innerHTML=allLine(LAST); document.querySelectorAll('.pp-info .swrow .sw.on,.pp-info .swrow .sw2.on').forEach(x=>x.classList.remove('on')); const nm=document.querySelector('.pp-info .swrow .swname'); if(nm) nm.textContent=''; return; }
    if(!LAST.byC||!e.target.closest('.pp-info .swrow .sw, .pp-info .swrow .sw2')) return;
    const nm=document.querySelector('.pp-info .swrow .swname'); el.innerHTML=colourLine(LAST,nm?nm.textContent.trim():''); });

  // ---- Customer view switch in the store band ----
  function paintToggle(){ const w=document.querySelector('.trtog'); if(w) w.hidden=!canSee(); const b=document.querySelector('.trtog button'); if(!b) return; const cv=customerView();
    b.setAttribute('aria-checked',cv?'true':'false'); b.classList.toggle('on',cv);
    const s=document.querySelector('.trtog small'); if(s) s.textContent=cv?'As your customers see it':'Trade info shown'; }
  function mount(){ const band=document.querySelector('.storeband'); if(!band||band.querySelector('.trtog')) return;
    const w=document.createElement('div'); w.className='trtog';
    w.innerHTML='<span><b>Store View</b><small></small></span><button type="button" role="switch" aria-label="Store View"></button>';
    band.appendChild(w); w.querySelector('button').onclick=()=>set(!customerView()); paintToggle(); }

  const css=`.storeband .storecats{margin-left:auto;}
  .trtog{display:flex;align-items:center;gap:10px;color:#fff;padding-left:18px;border-left:1px solid rgba(255,255,255,.28);}
  .trtog span{display:flex;flex-direction:column;line-height:1.15;text-align:right;} .trtog b{font-size:13px;font-weight:700;} .trtog small{font-size:10.5px;opacity:.75;font-weight:600;}
  .trtog button{width:38px;height:22px;border-radius:999px;border:0;background:rgba(255,255,255,.3);position:relative;cursor:pointer;flex:none;transition:background .18s;}
  .trtog button::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .18s;box-shadow:0 1px 3px rgba(0,0,0,.25);}
  .trtog button.on{background:var(--spearmint,#5fb98a);} .trtog button.on::after{transform:translateX(16px);}
  html.embed .trtog,.trtog[hidden]{display:none;}
  .ptr{display:flex;align-items:center;gap:8px;margin-top:9px;padding-top:8px;border-top:1px solid var(--paper-2,#eef0f5);font-size:11px;color:var(--muted);font-weight:600;line-height:1.3;min-width:0;}
  .ptr-sup{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .ptr-stk,.ptr-src{flex:none;white-space:nowrap;display:inline-flex;align-items:center;gap:4px;}
  .ptr-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#b9bcc8;flex:none;margin-right:5px;vertical-align:1px;} .ptr .ptr-dot{margin-right:0;}
  .ptr-dot.ok{background:#3a9d6b;} .ptr-dot.low{background:#d9a441;} .ptr-dot.out{background:#d2453a;}
  .hm-pc .ptr{margin-top:6px;}
  .ptr-box{margin-top:18px;}
  .ptr-rctl{display:inline-flex;align-items:center;gap:6px;margin-left:8px;vertical-align:1px;flex-wrap:wrap} .ptr-rbtn{font:700 11.5px var(--sans);border:1.5px solid var(--accent,var(--periwinkle-deep,#4b4fb8));background:var(--accent,var(--periwinkle-deep,#4b4fb8));color:#fff;border-radius:999px;padding:3px 10px;cursor:pointer;line-height:1.3} .ptr-rbtn.ghost{background:#fff;color:var(--accent,var(--periwinkle-deep,#4b4fb8))} .ptr-rbtn:hover{filter:brightness(.95)} .ptr-rsel{font:600 11.5px var(--sans);border:1px solid var(--line-soft,#e4e6ef);border-radius:8px;padding:2px 6px} .ptr-rlink{font-size:11.5px;font-weight:700;color:var(--accent,var(--periwinkle-deep));text-decoration:underline}
  .ptr-muted{color:var(--muted);font-weight:500;} .ptr-all{color:var(--muted);font-weight:500;text-decoration:underline;cursor:pointer;margin-left:2px;}`;
  const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
  window.addEventListener('ms-identity-change',paintToggle);
  return {canSee,customerView,on,set,info,cardHTML,panelHTML,mount};
})();
