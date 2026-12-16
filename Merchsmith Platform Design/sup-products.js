/* ============================================================
   sup-products.js — the supplier's product data (Dec 2026, supplier audit S7).
   Supplier Portal › Products › Product feed  (#tab=feed): last sync, rows that failed and how to fix them, sync history.
   Supplier Portal › Your products: a product's details open in a side panel (prices and breaks, lead time, stock, colours,
   branding methods and setup, Evermerch score). Everything here comes from the supplier's feed and is read-only:
   the feed is the source of truth, so a supplier changes it there and it updates on the next sync.
   Demo data: the failed rows match the "Your product feed failed" notification (12 rows missing prices). Check again
   clears them (ms-sup-feed {[supplier]:{fixedAt}}).
   Build: feed health comes from the ingest log (MSCAT.importLog) per supplier; stock and print prices from the feed's
   Stock and PrintPrices files where the supplier sends them.
   window.MSSUPPROD: codeOf(p) · feedHTML(sup,mine) · wireFeed(root,sup,redraw,toast) · open(p,sup) · failedCount(sup)
   ============================================================ */
window.MSSUPPROD=window.MSSUPPROD||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const gbp=n=>'£'+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fDT=d=>new Date(d).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const hash=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
  const ML={screenprint:'Screen print',pad:'Pad print',transfer:'Transfer',dtf:'DTF transfer',embroidery:'Embroidery',laser:'Laser engrave',deboss:'Deboss',digital:'Digital print'};
  const SETUP={screenprint:'£25.00 per colour',pad:'£22.00 per colour',transfer:'£25.00',dtf:'£20.00',embroidery:'£34.78 digitising',laser:'£30.00'};

  // product code: the feed's own code, else the one on the supplier record, else made from the id (BW-TOTE-01)
  function codeOf(p){ if(p.code) return p.code; const O=(window.ORG_DATA&&ORG_DATA.suppliers||[]).find(s=>s.name===p.supplier)||{};
    const hit=(O.productList||[]).find(x=>x.name===p.name); if(hit&&hit.sku) return hit.sku;
    const pre=(O.initials||String(p.supplier||'SP').replace(/[^A-Z]/g,'').slice(0,2)||'SP').toUpperCase();
    if(/^[a-z]+-[a-z0-9]+-\d+$/i.test(p.id)&&!/^cat-/.test(p.id)) return p.id.toUpperCase();
    const w=String(p.name).replace(/[^A-Za-z ]/g,'').split(/\s+/).filter(Boolean), stem=(w[w.length-1]||'ITEM').slice(0,4).toUpperCase();
    return pre+'-'+stem+'-'+String(hash(p.id)%90+10); }

  /* ---------- feed health ---------- */
  const fixed=sup=>!!(J('ms-sup-feed',{})[sup]||{}).fixedAt;
  function syncs(sup){ const now=new Date(), at=h=>{ const d=new Date(now); d.setHours(h,0,0,0); return d; }; const L=[]; let d=at(9); if(d>now) d.setDate(d.getDate()-1);
    for(let i=0;i<7;i++){ const x=new Date(d); x.setDate(x.getDate()-i); L.push({at:x.toISOString(),ok:i>0||fixed(sup),rows:i===0&&!fixed(sup)?12:0}); } return L; }
  function failed(sup,mine){ if(fixed(sup)) return []; const L=mine.slice().sort((a,b)=>hash(a.id)-hash(b.id)).slice(0,12);
    return L.map((p,i)=>({id:p.id,row:120+hash(p.id)%900,code:codeOf(p),name:p.name,problem:i%4===3?'Price break quantity missing':'No price for this product',fix:i%4===3?'Add a quantity to each price, e.g. 250 at £2.40.':'Add at least one price (the price at your minimum quantity).'})); }
  const failedCount=(sup,mine)=>failed(sup,mine).length;
  function feedHTML(sup,mine){ const O=(window.ORG_DATA&&ORG_DATA.suppliers||[]).find(s=>s.name===sup)||{}, S=syncs(sup), F=failed(sup,mine), last=S[0];
    const how=String(O.feed||'API feed').split('·')[0].trim();
    return `<p class="psub" style="margin:-6px 0 16px">How your products reach Merchsmith. Your feed is the source of truth: change a product there and it updates here on the next sync.</p>
      <div class="statbar"><div class="sb"><b>${F.length?'Needs fixing':'Healthy'}</b><span>Feed status</span></div><div class="sb"><b>${fDT(last.at).replace(/^\w+ /,'')}</b><span>Last sync · daily at 09:00</span></div>
        <div class="sb"><b>${mine.length.toLocaleString()}</b><span>Products from your feed</span></div><div class="sb"><b>${F.length}</b><span>Rows that failed</span></div></div>
      ${F.length?`<div class="card spf-bad"><h2>${F.length} rows couldn’t be read at the last sync</h2><p class="ch">These products stay on sale at their last good prices, and drop out after 7 days if they’re still failing. Fix them in your feed, then check again or wait for tomorrow’s sync.</p>
        <div class="prodtbl-wrap" style="max-height:none;margin-top:12px"><table class="prodtbl"><thead><tr><th>Row</th><th>Code</th><th>Product</th><th>Problem</th><th>How to fix it</th></tr></thead><tbody>
        ${F.map(r=>`<tr><td class="mono">${r.row}</td><td class="mono">${esc(r.code)}</td><td>${esc(r.name)}</td><td><b style="color:#b42318">${esc(r.problem)}</b></td><td>${esc(r.fix)}</td></tr>`).join('')}</tbody></table></div>
        <div style="display:flex;gap:8px;margin-top:14px"><button class="spf-btn" data-spfchk>I’ve fixed my feed · check again</button></div></div>`
        :`<div class="card"><h2>Everything was read at the last sync</h2><p class="ch" style="margin:0">All ${mine.length} products have prices, codes and colours.</p></div>`}
      <div class="sa-grid" style="margin-top:16px"><div class="card"><h2>Your feed</h2><div class="kv"><span class="k">Connection</span><span class="v">${esc(how)}</span><span class="k">Schedule</span><span class="v">Every day at 09:00</span><span class="k">What it sends</span><span class="v">Products, prices, colours, branding methods</span><span class="k">Not sent yet</span><span class="v">Stock levels and print prices. Add them to your feed and distributors see live stock and your own branding costs.</span></div>
        </div>
        <div class="card"><h2>Recent syncs</h2>${S.map(s=>`<div class="spf-sync"><span>${fDT(s.at)}</span><b class="${s.ok?'ok':'bad'}">${s.ok?'All rows read':s.rows+' rows failed'}</b></div>`).join('')}</div></div>`; }
  function wireFeed(root,sup,redraw,toast){ const b=root.querySelector('[data-spfchk]'); if(b) b.onclick=()=>{ b.disabled=true; b.textContent='Checking your feed…';
    setTimeout(()=>{ const A=J('ms-sup-feed',{}); A[sup]={fixedAt:new Date().toISOString()}; P('ms-sup-feed',A); (toast||(()=>{}))('Feed checked · every row read'); redraw(); },900); }; }

  /* ---------- product side panel (Dec 2026: tabs, previous / next) ----------
     open(p, sup, {ids, get}) — ids is the current list on Your products, so ‹ › and ↑ ↓ step through it. */
  const fD=d=>{ if(!d) return '—'; const x=new Date(d); return isNaN(x)?'—':x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const ST={sent:'To acknowledge',ack:'Acknowledged',proof:'Proof sent',confirmed:'Proof approved',prod:'In production',dispatch:'Dispatched',delivered:'Delivered'};
  let TAB='overview';
  function body(p,sup,S,tab){ const br=(S.priceBreaks&&S.priceBreaks.length?S.priceBreaks:[{q:p.moq||100,unit:p.priceFrom||0}]).slice().sort((a,b)=>a.q-b.q), meth=(S.printMethods||p.methods||[]);
    const sus=window.MSSUS?(()=>{ try{ return MSSUS.score(p); }catch(e){ return null; } })():null, img=p.image||S.imgUrl||'', desc=p.desc||p.blurb||S.blurb||'';
    const C=window.MSSUPCAT?MSSUPCAT.comp(p):null, O=window.MSSUPCAT?MSSUPCAT.stats(sup,p):{orders:0,units:0,list:[]};
    if(tab==='prices') return `<section><h3>Prices</h3><table class="spd-t"><thead><tr><th>Quantity</th><th>Unit price</th></tr></thead><tbody>${br.map(b=>`<tr><td>${Number(b.q).toLocaleString('en-GB')}+</td><td>${gbp(b.unit)}</td></tr>`).join('')}</tbody></table>
        ${br.length===1?'<p class="spd-sm">Your feed sends one price for this product. Add price breaks so distributors can quote bigger quantities.</p>':''}</section>
      <section class="spd-g"><div><span>Minimum order</span><b>${Number(p.moq||S.moq||0).toLocaleString('en-GB')}</b></div><div><span>Lead time</span><b>${p.lead||S.lead||'—'} days</b></div><div><span>Stock</span><b>Not in your feed</b></div></section>
      <section><h3>Branding methods</h3><table class="spd-t"><thead><tr><th>Method</th><th>Setup</th></tr></thead><tbody>${meth.map(m=>`<tr><td>${esc(ML[m]||m)}</td><td>${esc(SETUP[m]||'£25.00')}</td></tr>`).join('')||'<tr><td colspan="2">Unbranded only</td></tr>'}</tbody></table>
        <p class="spd-sm">Setup prices are Merchsmith’s standard book until your feed sends your own print prices.</p></section>`;
    if(tab==='sus') return sus?`<section><div class="spd-sus"><b>${sus.shown}</b><span>${esc(sus.label)} · ${esc(sus.completeness)} information</span></div><p class="spd-sm" style="margin-top:8px">${esc(sus.summary||'')}</p></section>
        <section><h3>Pillars</h3><table class="spd-t"><tbody>${sus.pillars.map(x=>`<tr><td>${esc(x.t)}${x.na?'<div class="spd-sm" style="margin:0">No information yet</div>':''}</td><td>${x.na?'—':x.score+'/5'}</td></tr>`).join('')}</tbody></table></section>
        <section><a class="spd-lk" href="Merchsmith Sustainability.html#tab=products">Add sustainability information →</a><br><a class="spd-lk" href="Merchsmith Page.html?store=merchsmith&p=evermerch-scoring" target="_blank" rel="noopener">How the scores are calculated →</a></section>`:'<section><p class="spd-sm">No Evermerch score yet.</p><a class="spd-lk" href="Merchsmith Page.html?store=merchsmith&p=evermerch-scoring" target="_blank" rel="noopener">How the scores are calculated →</a></section>';
    if(tab==='feed'){ const fail=failedIds(sup,(window.MSCAT?MSCAT.all().filter(x=>x.supplier===sup):[])).includes(p.id);
      const R=[['Code',codeOf(p)],['Name',p.name],['Department',p.dept],['Category',p.cat],['Description',desc?desc.slice(0,80)+(desc.length>80?'…':''):''],['Photo',img?'Yes':''],['Price',p.priceFrom?gbp(p.priceFrom)+' at '+(p.moq||'—'):''],['Price breaks',br.length>1?br.length+' breaks':''],['Minimum order',p.moq],['Lead time',p.lead?p.lead+' days':''],['Colours',(p.colours||[]).join(', ')],['Branding methods',meth.map(m=>ML[m]||m).join(', ')],['Stock',''],['Print prices','']];
      return `${fail?'<p class="spd-bad">This product failed at the last sync. <a href="Merchsmith Supplier Portal.html#tab=feed">See the problem →</a></p>':''}<section><h3>From your feed</h3><table class="spd-t spd-f"><tbody>${R.map(([k,v])=>`<tr><td>${k}</td><td>${v!=null&&v!==''?esc(v):'<span class="spd-miss">Missing</span>'}</td></tr>`).join('')}</tbody></table>
        <p class="spd-sm">Last sync ${fDT(syncs(sup)[0].at)}. Change anything here in your feed and it updates on the next sync.</p></section>`; }
    if(tab==='orders') return O.list.length?`<section><div class="spd-g"><div><span>Orders</span><b>${O.orders}</b></div><div><span>Units</span><b>${O.units.toLocaleString('en-GB')}</b></div><div><span>Open</span><b>${O.list.filter(x=>!['dispatch','delivered'].includes(x.st)).length}</b></div></div></section>
        <section><h3>Recent purchase orders</h3><table class="spd-t"><tbody>${O.list.slice().sort((a,b)=>new Date(b.at)-new Date(a.at)).slice(0,8).map(x=>`<tr><td><a class="spd-lk" href="Merchsmith Orders.html#order=${esc(x.id)}&item=${x.i}">${esc(x.ref)}</a><div class="spd-sm" style="margin:0">${esc(x.dist)} · ${fD(x.at)}</div></td><td>${x.qty.toLocaleString('en-GB')} · ${ST[x.st]||esc(x.st)}</td></tr>`).join('')}</tbody></table></section>`
      :'<section><p class="spd-sm">No orders through Merchsmith yet.</p></section>';
    if(tab==='place'){ const c=p.curation, H=(window.MSCAT?MSCAT.curLog():[]).filter(e=>e.id===p.id||e.name===p.name), A={proposed:'Proposed',approved:'Went live',declined:'Declined',tier:'Moved tier',removed:'Withdrawn'};
      const st=!c?'Not in the Recommended range':c.approval==='pending'?'Proposed by Merchsmith · waiting for you':c.approval==='approved'?(c.tier==='featured'?'Featured':'Recommended')+' since '+fD(c.addedAt):'Declined';
      return `<section><h3>Placement</h3><p style="margin:0;font-weight:700">${st}</p>${c&&c.approval==='pending'?'<p class="spd-sm"><a class="spd-lk" href="Merchsmith Supplier Portal.html#tab=approvals">Review it in Placement approvals →</a></p>':''}</section>
        <section><h3>History</h3>${H.length||(c&&c.history)?`<table class="spd-t"><tbody>${(H.length?H:c.history).map(e=>`<tr><td>${A[e.act]||esc(e.act)}${e.tier?' · '+(e.tier==='featured'?'Featured':'Recommended'):''}</td><td>${fD(e.at)}</td></tr>`).join('')}</tbody></table>`:'<p class="spd-sm">No placement changes yet.</p>'}</section>`; }
    // overview
    return `<section class="spd-hero">${img?`<img src="${esc(img)}" alt="">`:`<div class="spd-noimg">No photo in your feed</div>`}</section>
      ${desc?`<section><p style="margin:0;line-height:1.55">${esc(desc)}</p></section>`:''}
      <section class="spd-g"><div><span>From</span><b>${p.priceFrom?gbp(p.priceFrom):'No price'}</b></div><div><span>Minimum order</span><b>${Number(p.moq||0).toLocaleString('en-GB')}</b></div><div><span>Lead time</span><b>${p.lead||'—'} days</b></div></section>
      <section><h3>Colours</h3><div class="spd-chips">${(S.colours||p.colours||[]).map(x=>`<span>${esc(typeof x==='string'?x:x.name)}</span>`).join('')||'<span>One colour</span>'}</div>${(S.sizes||[]).length?`<h3 style="margin-top:12px">Sizes</h3><div class="spd-chips">${S.sizes.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}</section>
      ${C?`<section><h3>Data completeness · ${C.n}/${C.of}</h3><div class="spd-chk">${C.parts.map(x=>`<span class="${x.ok?'ok':''}">${x.ok?'✓':'✗'} ${esc(x.l)}</span>`).join('')}</div>${C.n<C.of?'<p class="spd-sm">Add the missing information to your feed to complete this product.</p>':''}</section>`:''}`; }
  function open(p,sup,nav){ nav=nav||{}; const old=document.querySelector('.spd-scrim'); if(old) old.remove();
    const S=(window.STORE&&STORE.products||[]).find(x=>x.supplier===p.supplier&&(x.id===p.id||x.name===p.name))||{};
    const c=p.curation, place=!c?'Not in the Recommended range':c.approval==='pending'?'Placement waiting for you':c.approval==='approved'?(c.tier==='featured'?'Featured':'Recommended'):'Placement declined';
    const ids=nav.ids||[], ix=ids.indexOf(p.id), prev=ix>0?ids[ix-1]:null, next=ix>=0&&ix<ids.length-1?ids[ix+1]:null;
    const TABS=[['overview','Overview'],['prices','Prices'],['sus','Sustainability'],['feed','Feed'],['orders','Orders'],['place','Placement']];
    const w=document.createElement('div'); w.className='spd-scrim';
    w.innerHTML=`<aside class="spd" role="dialog" aria-modal="true" aria-label="${esc(p.name)}"><div class="spd-top"><div class="spd-h"><div><span class="spd-code">${esc(codeOf(p))}</span><h2>${esc(p.name)}</h2><span class="spd-sub">${esc(p.dept||'')}${p.cat?' · '+esc(p.cat):''} · ${place}</span></div>
        <div class="spd-nav">${ids.length>1?`<button class="spd-nb" data-nv="${esc(prev||'')}" ${prev?'':'disabled'} aria-label="Previous product" title="Previous (↑)">‹</button><span>${ix+1} of ${ids.length}</span><button class="spd-nb" data-nv="${esc(next||'')}" ${next?'':'disabled'} aria-label="Next product" title="Next (↓)">›</button>`:''}<button class="spd-x" aria-label="Close">×</button></div></div>
        <div class="spd-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" data-tb="${k}" class="${TAB===k?'on':''}">${l}</button>`).join('')}</div></div>
      <div class="spd-b"><p class="spd-note">From your feed · read-only. Change it in your feed and it updates on the next sync.</p><div data-tbody>${body(p,sup,S,TAB)}</div></div></aside>`;
    document.body.appendChild(w); const close=()=>{ w.remove(); document.removeEventListener('keydown',key); };
    const go=id=>{ const q=id&&nav.get?nav.get(id):null; if(q){ document.removeEventListener('keydown',key); open(q,sup,nav); } };
    function key(e){ if(e.key==='Escape') close(); else if((e.key==='ArrowDown'||e.key==='ArrowRight')&&next){ e.preventDefault(); go(next); } else if((e.key==='ArrowUp'||e.key==='ArrowLeft')&&prev){ e.preventDefault(); go(prev); } }
    document.addEventListener('keydown',key);
    w.querySelector('.spd-x').onclick=close; w.onclick=e=>{ if(e.target===w) close(); };
    w.querySelectorAll('[data-nv]').forEach(b=>b.onclick=()=>go(b.dataset.nv));
    w.querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{ TAB=b.dataset.tb; w.querySelectorAll('[data-tb]').forEach(x=>x.classList.toggle('on',x===b)); w.querySelector('[data-tbody]').innerHTML=body(p,sup,S,TAB); w.querySelector('.spd-b').scrollTop=0; }); }
  const failedIds=(sup,mine)=>failed(sup,mine).map(r=>r.id);

  const css=document.createElement('style'); css.textContent=`
  .spf-bad{border-color:#e9b8b0;background:#fdf6f4;} .spf-btn{font:inherit;font-weight:800;font-size:13px;border:0;border-radius:10px;padding:9px 15px;cursor:pointer;background:var(--periwinkle-deep,#4b4fb8);color:#fff;} .spf-btn:disabled{opacity:.6;}
  .spf-sync{display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-bottom:1px solid var(--line-soft,#e6e4dc);} .spf-sync:last-child{border:0;} .spf-sync b.ok{color:#1e6b3a;} .spf-sync b.bad{color:#b42318;}
  .sa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;}
  .prodtbl tr[data-pid]{cursor:pointer;} .prodtbl tr[data-pid]:hover td{background:var(--paper,#f7f6f2);}
  .spd-scrim{position:fixed;inset:0;background:rgba(20,22,45,.3);z-index:500;display:flex;justify-content:flex-end;}
  .spd{background:#fff;width:min(480px,100%);height:100%;overflow:auto;box-shadow:-20px 0 60px rgba(20,22,45,.18);display:flex;flex-direction:column;}
  .spd-h{display:flex;justify-content:space-between;gap:12px;padding:20px 22px 14px;border-bottom:1px solid var(--line-soft,#e6e4dc);position:sticky;top:0;background:#fff;} .spd-h h2{font-family:var(--serif,Georgia);font-weight:500;font-size:24px;margin:2px 0;}
  .spd-code{font-family:ui-monospace,monospace;font-size:12px;color:var(--text-soft,#6a6a73);} .spd-sub{font-size:13px;color:var(--text-soft,#6a6a73);} .spd-x{font-size:24px;border:0;background:none;cursor:pointer;line-height:1;align-self:flex-start;}
  .spd-b{padding:16px 22px 28px;display:flex;flex-direction:column;gap:18px;} .spd-b h3{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-soft,#6a6a73);margin:0 0 8px;}
  .spd-note{background:var(--paper,#f7f6f2);border-radius:10px;padding:9px 12px;font-size:12.5px;margin:0;} .spd-sm{font-size:12.5px;color:var(--text-soft,#6a6a73);margin:6px 0 0;} .spd-sm a{color:var(--periwinkle-deep,#4b4fb8);font-weight:700;}
  .spd-t{width:100%;border-collapse:collapse;font-size:13.5px;} .spd-t th,.spd-t td{text-align:left;padding:6px 0;border-bottom:1px solid var(--line-soft,#e6e4dc);} .spd-t th:last-child,.spd-t td:last-child{text-align:right;}
  .spd-g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;} .spd-g div{background:var(--paper,#f7f6f2);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;} .spd-g span{font-size:12px;color:var(--text-soft,#6a6a73);} .spd-g b{font-size:14px;}
  .spd-chips{display:flex;flex-wrap:wrap;gap:6px;} .spd-chips span{font-size:12.5px;font-weight:700;border:1px solid var(--line-soft,#e6e4dc);border-radius:999px;padding:4px 10px;}
  .spd-top{position:sticky;top:0;background:#fff;z-index:2;border-bottom:1px solid var(--line-soft,#e6e4dc);} .spd-top .spd-h{position:static;border:0;padding-bottom:8px;}
  .spd-nav span{white-space:nowrap;} .spd-nav{flex:none;display:flex;align-items:center;gap:6px;align-self:flex-start;font-size:12px;color:var(--text-soft,#6a6a73);} .spd-nb{font:inherit;font-size:18px;line-height:1;width:30px;height:30px;border-radius:9px;border:1.5px solid var(--line-soft,#e6e4dc);background:#fff;cursor:pointer;} .spd-nb:disabled{opacity:.35;cursor:default;}
  .spd-tabs{display:flex;gap:2px;padding:0 16px;overflow-x:auto;} .spd-tabs button{font:inherit;font-size:13px;font-weight:700;border:0;background:none;padding:9px 10px;cursor:pointer;color:var(--ink-3,#475467);border-bottom:2.5px solid transparent;white-space:nowrap;} .spd-tabs button.on{color:var(--periwinkle-deep,#4b4fb8);border-bottom-color:var(--periwinkle-deep,#4b4fb8);}
  .spd-hero{aspect-ratio:4/3;background:var(--paper,#f7f6f2);border-radius:14px;display:grid;place-items:center;overflow:hidden;} .spd-hero img{width:100%;height:100%;object-fit:contain;} .spd-noimg{font-size:13px;font-weight:700;color:var(--text-soft,#6a6a73);}
  .spd-chk{display:flex;flex-wrap:wrap;gap:6px;} .spd-chk span{font-size:12.5px;font-weight:700;border-radius:999px;padding:4px 10px;background:#fde8e5;color:#b42318;} .spd-chk span.ok{background:#e3f4ec;color:#1d7c4d;}
  .spd-miss{color:#b42318;font-weight:700;} .spd-f td:first-child{color:var(--text-soft,#6a6a73);} .spd-f td:last-child{text-align:right;max-width:240px;}
  .spd-bad{background:#fde8e5;color:#b42318;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:700;margin:0;} .spd-bad a,.spd-lk{color:var(--periwinkle-deep,#4b4fb8);font-weight:800;text-decoration:none;} .spd-bad a{color:inherit;text-decoration:underline;}
  .spd-sus{display:flex;align-items:baseline;gap:10px;} .spd-sus b{font-family:var(--serif,Georgia);font-weight:500;font-size:34px;color:#1e6b3a;} .spd-sus span{font-size:13px;}`; document.head.appendChild(css);
  return {codeOf,feedHTML,wireFeed,open,failedCount,failedIds,lastSync:sup=>syncs(sup)[0],fDT};
})();
