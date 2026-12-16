/* ============================================================
   sup-catalog.js — the supplier's Your products page (Supplier Portal #tab=products), Dec 2026.
   Modelled on Platform Admin's product database (admin-products.js), read-only and without anything Admin-only
   (editing, archiving, Recommended range changes, bulk actions, fees).
     · Gallery and table views (remembered) · group by department · sort
     · Table: column picker, comfortable / compact, pages of 50 / 100 / 250
     · Filters: search (name or code), placement, department, data, feed problems, photo, Evermerch band
     · Data completeness per product: photo, price, description, branding, colours, sustainability information
     · Export the current view as CSV
     · A product opens MSSUPPROD.open() with previous / next through the current list
   Prefs: localStorage 'ms-sup-prodview' {view, group, density, hidden[], perPage}
   window.MSSUPCAT: html(sup, products) · wire(root, sup, products, redraw) · comp(p) · stats(sup, p)
   ============================================================ */
window.MSSUPCAT=window.MSSUPCAT||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const gbp=n=>'£'+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fD=d=>{ if(!d) return '—'; const x=new Date(d); return isNaN(x)?'—':x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const PK='ms-sup-prodview';
  const pref=()=>Object.assign({view:'gallery',group:'',density:'comfy',hidden:['methods','created'],perPage:100},J(PK,{}));
  const setPref=o=>{ try{ localStorage.setItem(PK,JSON.stringify(Object.assign(pref(),o))); }catch(e){} };
  let F={q:'',place:'',dept:'',comp:'',feed:'',img:'',eco:'',sort:'rank',dir:1}, page=1, collapsed=new Set();

  const code=p=>window.MSSUPPROD?MSSUPPROD.codeOf(p):(p.code||'');
  const storeOf=p=>(window.STORE&&STORE.products||[]).find(x=>x.supplier===p.supplier&&(x.id===p.id||x.name===p.name))||{};
  const imgOf=p=>p.image||storeOf(p).imgUrl||'';
  const deptImg=p=>'assets/products/'+String(p.dept||'lifestyle').toLowerCase().replace(/[^a-z]/g,'')+'.png';
  const susOf=p=>{ try{ return window.MSSUS?MSSUS.score(p):null; }catch(e){ return null; } };
  const SWATCH={Black:'#1d1d1f',White:'#f4f4f2',Natural:'#e8dcc4',Navy:'#1f2a44',Red:'#c0392b',Blue:'#2f6fb5',Green:'#3a7d44',Grey:'#8a8f98',Gray:'#8a8f98',Sand:'#d9c7a3',Charcoal:'#3a3d42',Yellow:'#e9c43b',Orange:'#e07b2d',Pink:'#e48fb0',Purple:'#6f4ea8',Brown:'#7a5536',Kraft:'#b98f5a',Bamboo:'#c9a86a',Silver:'#c0c4c9',Gold:'#c9a227'};
  const ML={screenprint:'Screen print',pad:'Pad print',transfer:'Transfer',dtf:'DTF',embroidery:'Embroidery',laser:'Laser'};

  // data completeness: the fields a supplier's feed is responsible for (Admin also scores sub-category, a store-layout job, so it's left out here)
  const COMP=[['image','Photo',p=>!!imgOf(p)],['price','Price',p=>!!p.priceFrom],['desc','Description',p=>!!(p.desc||p.blurb||p.description||storeOf(p).blurb)],
    ['branding','Branding methods',p=>!!((p.methods||[]).length)],['colours','Colours',p=>!!((p.colours||[]).length)],['sus','Sustainability information',p=>{ const s=susOf(p); return !!s&&s.completeness==='Complete'; }]];
  const comp=p=>{ const parts=COMP.map(([k,l,fn])=>({k,l,ok:!!fn(p)})); return {parts,n:parts.filter(x=>x.ok).length,of:COMP.length}; };
  const dots=p=>{ const c=comp(p); return `<span class="sc-dots ${c.n===c.of?'full':c.n<=2?'low':''}" title="${esc(c.parts.map(x=>(x.ok?'✓ ':'✗ ')+x.l).join(' · '))}">${c.parts.map(x=>`<i class="${x.ok?'on':''}"></i>`).join('')}<b>${c.n}/${c.of}</b></span>`; };

  // orders through Merchsmith for each product (by name, lines sent to this supplier)
  let ordMemo=null;
  function stats(sup,p){ if(!ordMemo){ ordMemo={}; const O=J('ms-orders',[]), X=J('ms-order-ops',{});
      O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return; (o.lines||[]).forEach((l,i)=>{ const L=x.lines[i]||{}; if((l.supOv||l.supplier)!==sup||!L.st||L.st==='received'||L.cancelled) return;
        const m=ordMemo[l.name]=ordMemo[l.name]||{orders:0,units:0,list:[]}; m.orders++; m.units+=+l.qty||0; m.list.push({id:o.id,ref:o.ref,i,qty:+l.qty||0,st:L.st,at:(L.t&&L.t.sent)||o.placed,dist:o.distributor||'Mojo Promotions'}); }); }); }
    return ordMemo[p.name]||{orders:0,units:0,list:[]}; }
  const failed=(sup,all)=>new Set(window.MSSUPPROD&&MSSUPPROD.failedIds?MSSUPPROD.failedIds(sup,all):[]);

  const place=p=>{ const c=p.curation; if(!c) return ['','Not in range','b-none']; if(c.approval==='pending') return ['pend','Awaiting you','b-pend']; if(c.approval==='declined') return ['out','Declined','b-dec']; return c.tier==='featured'?['feat','Featured','b-feat']:['rec','Recommended','b-rec']; };
  const ecoBand=p=>{ const s=susOf(p); const v=s?s.shown:null; return v==null?'':v>=60?'hi':v>=40?'mid':'lo'; };
  const rank=p=>{ const k=place(p)[0]; return k==='feat'?0:k==='rec'?1:k==='pend'?2:3; };

  const COLS=[
    {k:'code',l:'Code',s:'code',c:p=>`<span class="mono">${esc(code(p))}</span>`},
    {k:'dept',l:'Department',s:'dept',c:p=>esc(p.dept||'—')+(p.cat?`<div class="sc-sm">${esc(p.cat)}</div>`:'')},
    {k:'place',l:'Placement',s:'rank',c:p=>{ const x=place(p); return `<span class="badge ${x[2]}">${x[1]}</span>`; }},
    {k:'price',l:'From',s:'price',n:1,c:p=>p.priceFrom?`<b>${gbp(p.priceFrom)}</b>`:'<span class="sc-mu">No price</span>'},
    {k:'moq',l:'Min order',s:'moq',n:1,c:p=>p.moq?Number(p.moq).toLocaleString('en-GB'):'—'},
    {k:'lead',l:'Lead time',s:'lead',n:1,c:p=>p.lead?p.lead+' days':'—'},
    {k:'colours',l:'Colours',c:p=>`<span class="sc-sws">${(p.colours||[]).slice(0,6).map(c=>`<i title="${esc(c)}" style="background:${SWATCH[c]||'hsl('+([...String(c)].reduce((h,x)=>(h*31+x.charCodeAt(0))>>>0,7)%360)+' 35% 55%)'}"></i>`).join('')}${(p.colours||[]).length>6?`<em>+${p.colours.length-6}</em>`:''}</span>`},
    {k:'methods',l:'Branding',c:p=>(p.methods||[]).map(m=>ML[m]||m).join(', ')||'—'},
    {k:'eco',l:'Evermerch',s:'eco',n:1,c:p=>{ const s=susOf(p); return s?`<span class="sc-eco ${ecoBand(p)}">${s.shown}</span>`:'—'; }},
    {k:'data',l:'Data',s:'data',c:p=>dots(p)},
    {k:'orders',l:'Orders',s:'orders',n:1,c:p=>{ const o=stats(SUPN,p); return o.orders?`<b>${o.orders}</b><div class="sc-sm">${o.units.toLocaleString('en-GB')} units</div>`:'<span class="sc-mu">—</span>'; }},
    {k:'live',l:'Live since',s:'live',c:p=>p.curation&&p.curation.approval==='approved'?fD(p.curation.addedAt):'—'},
    {k:'created',l:'Added',s:'created',c:p=>fD(p.created)}];
  let SUPN='';
  const sortV=(p,k)=>k==='rank'?rank(p)*1e4+(imgOf(p)?0:1):k==='name'?p.name.toLowerCase():k==='code'?code(p):k==='dept'?String(p.dept||''):k==='price'?+p.priceFrom||9e9:k==='moq'?+p.moq||0:k==='lead'?+p.lead||0:
    k==='eco'?-((susOf(p)||{}).shown||0):k==='data'?comp(p).n:k==='orders'?-stats(SUPN,p).orders:k==='live'?-(+new Date((p.curation||{}).addedAt||0)):k==='created'?-(+new Date(p.created||0)):0;

  function filtered(sup,all){ const FL=failed(sup,all), q=F.q.trim().toLowerCase();
    let L=all.filter(p=>(!q||p.name.toLowerCase().includes(q)||code(p).toLowerCase().includes(q))&&(!F.place||place(p)[0]===(F.place==='none'?'':F.place)||(F.place==='rec+'&&['rec','feat'].includes(place(p)[0])))&&(!F.dept||p.dept===F.dept)
      &&(!F.comp||(F.comp==='complete'?comp(p).n===COMP.length:comp(p).n<COMP.length))&&(!F.feed||FL.has(p.id))&&(!F.img||(F.img==='yes'?!!imgOf(p):!imgOf(p)))&&(!F.eco||ecoBand(p)===F.eco));
    L.sort((a,b)=>{ const x=sortV(a,F.sort), y=sortV(b,F.sort); return (x<y?-1:x>y?1:a.name.localeCompare(b.name))*F.dir; }); return L; }

  function card(p,FL){ const x=place(p), im=imgOf(p), s=susOf(p);
    return `<button type="button" class="sc-card" data-pid="${esc(p.id)}"><span class="sc-img">${im?`<img src="${esc(im)}" alt="" loading="lazy">`:`<img class="dept" src="${esc(deptImg(p))}" alt="" loading="lazy" onerror="this.remove()"><em>No photo</em>`}
        <span class="badge ${x[2]} sc-pl">${x[1]}</span>${FL.has(p.id)?'<span class="sc-warn" title="Failed at the last feed sync">Feed problem</span>':''}</span>
      <span class="sc-cb"><span class="sc-code mono">${esc(code(p))}</span><b class="sc-nm">${esc(p.name)}</b>
        <span class="sc-facts"><span>${p.priceFrom?'From <b>'+gbp(p.priceFrom)+'</b>':'No price'}</span><span>Min ${Number(p.moq||0).toLocaleString('en-GB')}</span><span>${p.lead?p.lead+' days':'—'}</span></span>
        <span class="sc-foot">${dots(p)}${s?`<span class="sc-eco ${ecoBand(p)}" title="Evermerch score">${s.shown}</span>`:''}</span></span></button>`; }

  function html(sup,all){ SUPN=sup; ordMemo=null; const P=pref(), FL=failed(sup,all), L=filtered(sup,all), per=P.perPage, pages=Math.max(1,Math.ceil(L.length/per)); if(page>pages) page=pages;
    const shown=L.slice((page-1)*per,page*per), cnt=k=>all.filter(p=>place(p)[0]===k).length, need=all.filter(p=>comp(p).n<COMP.length).length;
    const depts=[...new Set(all.map(p=>p.dept).filter(Boolean))].sort();
    const groups=P.group?[...new Set(shown.map(p=>p.dept||'Other'))].sort().map(g=>({g,items:shown.filter(p=>(p.dept||'Other')===g)})):[{g:'',items:shown}];
    const vis=COLS.filter(c=>!P.hidden.includes(c.k));
    const sel=(k,lab,opts)=>`<select class="sc-sel${F[k]?' on':''}" data-scf="${k}" aria-label="${lab}"><option value="">${lab}</option>${opts.map(([v,t])=>`<option value="${esc(v)}"${F[k]===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
    const any=F.q||F.place||F.dept||F.comp||F.feed||F.img||F.eco;
    const ghd=g=>g.g?`<button type="button" class="sc-gh" data-scg="${esc(g.g)}"><span>${collapsed.has(g.g)?'▸':'▾'}</span>${esc(g.g)} <em>${g.items.length}</em></button>`:'';
    const body=P.view==='gallery'
      ?groups.map(g=>ghd(g)+(collapsed.has(g.g)?'':`<div class="sc-grid">${g.items.map(p=>card(p,FL)).join('')}</div>`)).join('')
      :`<div class="prodtbl-wrap" style="max-height:none"><table class="prodtbl sc-tbl ${P.density==='compact'?'compact':''}"><thead><tr><th class="sortable" data-scs="name">Product</th>${vis.map(c=>`<th class="${c.s?'sortable':''}${c.n?' num':''}" ${c.s?`data-scs="${c.s}"`:''}>${c.l}${F.sort===c.s?(F.dir>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead>
        <tbody>${groups.map(g=>(g.g?`<tr class="sc-gr"><td colspan="${vis.length+1}">${ghd(g)}</td></tr>`:'')+(collapsed.has(g.g)?'':g.items.map(p=>{ const im=imgOf(p); return `<tr data-pid="${esc(p.id)}"><td><span class="orgcell"><span class="prodthumb">${im?`<img src="${esc(im)}" alt="">`:`<img src="${esc(deptImg(p))}" alt="" onerror="this.parentNode.textContent='${esc(p.name.slice(0,1))}'">`}</span><span><span class="pname">${esc(p.name)}${FL.has(p.id)?' <span class="sc-warn in">Feed problem</span>':''}</span><span class="pmeta">${esc(p.brand||p.supplier)}</span></span></span></td>${vis.map(c=>`<td class="${c.n?'num':''}">${c.c(p)}</td>`).join('')}</tr>`; }).join(''))).join('')||`<tr><td colspan="${vis.length+1}"><div class="empty">Nothing matches these filters.</div></td></tr>`}</tbody></table></div>`;
    return `<div class="statbar">
        <button type="button" class="sb sc-sb" data-scq="place:"><b>${all.length}</b><span>Products</span></button>
        <button type="button" class="sb sc-sb${F.place==='rec+'?' on':''}" data-scq="place:rec+"><b>${cnt('rec')+cnt('feat')}</b><span>In the Recommended range</span></button>
        <button type="button" class="sb sc-sb${F.place==='pend'?' on':''}" data-scq="place:pend"><b>${cnt('pend')}</b><span>Awaiting you</span></button>
        <button type="button" class="sb sc-sb${F.comp==='needs'?' on':''}" data-scq="comp:needs"><b>${need}</b><span>Need data</span></button>
        <button type="button" class="sb sc-sb${F.feed?' on':''}" data-scq="feed:1"><b>${FL.size}</b><span>Feed problems</span></button>
        ${window.MSSUPPROD&&MSSUPPROD.lastSync?(()=>{ const ls=MSSUPPROD.lastSync(sup); return `<a class="sb sc-sb" href="#tab=feed" title="Open Product feed" style="text-decoration:none;color:inherit"><b style="white-space:nowrap">${new Date(ls.at).toDateString()===new Date().toDateString()?'Today':new Date(ls.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})} <small style="font-size:.55em">${new Date(ls.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</small></b><span>Last feed sync · ${ls.ok?'all read':ls.rows+' rows failed'}</span></a>`; })():''}</div>
      <div class="toolbar sc-tb">
        <div class="search"><svg class="icn"><use href="#s-search"/></svg><input id="scQ" placeholder="Search by name or code…" value="${esc(F.q)}"></div>
        <div class="fbtns">${[['','All',all.length],['rec','Recommended',cnt('rec')],['feat','Featured',cnt('feat')],['pend','Awaiting you',cnt('pend')],['none','Not in range',cnt('')]].map(([k,l,n])=>`<button class="fbtn ${F.place===k?'on':''}" data-scp="${k}">${l} · ${n}</button>`).join('')}</div>
        <span class="sc-sp"></span>
        <div class="sc-vt" role="group" aria-label="View"><button type="button" class="${P.view==='gallery'?'on':''}" data-scv="gallery" title="Gallery">▦ Gallery</button><button type="button" class="${P.view==='table'?'on':''}" data-scv="table" title="Table">☰ Table</button></div></div>
      <div class="toolbar sc-tb2">${sel('dept','All departments',depts.map(d=>[d,d]))}${sel('comp','All data',[['needs','Needs data'],['complete','Complete']])}${sel('feed','Feed: all',[['1','Feed problems']])}${sel('img','Photo: any',[['yes','Has a photo'],['no','No photo']])}${sel('eco','Evermerch: any',[['hi','60 and over'],['mid','40 to 59'],['lo','Under 40']])}
        ${any?'<button type="button" class="sc-clear" data-scclear>Clear filters</button>':''}<span class="sc-sp"></span>
        <select class="sc-sel" data-scgrp aria-label="Group"><option value="">Group: none</option><option value="dept"${P.group?' selected':''}>Group: department</option></select>
        ${P.view==='gallery'?`<select class="sc-sel" data-scsort aria-label="Sort">${[['rank','Sort: placement'],['name','Sort: name'],['price','Sort: price'],['lead','Sort: lead time'],['eco','Sort: Evermerch'],['data','Sort: data'],['orders','Sort: orders'],['created','Sort: newest']].map(([k,l])=>`<option value="${k}"${F.sort===k?' selected':''}>${l}</option>`).join('')}</select>`
          :`<button type="button" class="sc-sel" data-sccols>Columns ▾</button><button type="button" class="sc-sel" data-scden>${P.density==='compact'?'Comfortable':'Compact'}</button>`}
        <button type="button" class="sc-sel" data-sccsv>Export CSV</button></div>
      <p class="sc-count">${L.length===all.length?all.length+' products':L.length+' of '+all.length+' products'}</p>
      ${L.length?body:`<div class="card"><h3 style="margin:0 0 4px">Nothing matches these filters</h3><p class="ch" style="margin:0">Try clearing a filter.</p></div>`}
      ${pages>1||L.length>50?`<div class="sc-pg"><span>Show</span>${[50,100,250].map(n=>`<button type="button" class="${per===n?'on':''}" data-scper="${n}">${n}</button>`).join('')}<span class="sc-sp"></span>${pages>1?`<button type="button" data-scpage="${page-1}" ${page<=1?'disabled':''}>‹ Previous</button><span>Page ${page} of ${pages}</span><button type="button" data-scpage="${page+1}" ${page>=pages?'disabled':''}>Next ›</button>`:''}</div>`:''}`; }

  function csv(sup,all){ const L=filtered(sup,all), H=['Name','Code','Department','Category','Placement','From price','Min order','Lead time (days)','Colours','Branding','Evermerch','Data complete','Missing','Orders','Units'];
    const rows=L.map(p=>{ const c=comp(p), o=stats(sup,p), s=susOf(p); return [p.name,code(p),p.dept||'',p.cat||'',place(p)[1],p.priceFrom||'',p.moq||'',p.lead||'',(p.colours||[]).join('; '),(p.methods||[]).map(m=>ML[m]||m).join('; '),s?s.shown:'',c.n+'/'+c.of,c.parts.filter(x=>!x.ok).map(x=>x.l).join('; '),o.orders,o.units]; });
    const q=v=>{ v=String(v==null?'':v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
    const blob=new Blob([[H].concat(rows).map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}), a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=sup.replace(/\s+/g,' ')+' products '+new Date().toISOString().slice(0,10)+'.csv'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }

  function wire(root,sup,all,redraw){ const q=s=>root.querySelector(s), qa=s=>root.querySelectorAll(s), go=()=>{ page=1; redraw(); };
    const qi=q('#scQ'); if(qi) qi.oninput=()=>{ F.q=qi.value; const pos=qi.selectionStart; page=1; redraw(); const n=document.getElementById('scQ'); if(n){ n.focus(); n.setSelectionRange(pos,pos); } };
    qa('[data-scp]').forEach(b=>b.onclick=()=>{ F.place=b.dataset.scp; go(); });
    qa('[data-scq]').forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.scq.split(':'); const was=v&&F[k]===v; F.place='';F.comp='';F.feed=''; if(!was) F[k]=v; go(); });
    qa('[data-scf]').forEach(s=>s.onchange=()=>{ F[s.dataset.scf]=s.value; go(); });
    const cl=q('[data-scclear]'); if(cl) cl.onclick=()=>{ Object.assign(F,{q:'',place:'',dept:'',comp:'',feed:'',img:'',eco:''}); go(); };
    qa('[data-scv]').forEach(b=>b.onclick=()=>{ setPref({view:b.dataset.scv}); redraw(); });
    const gp=q('[data-scgrp]'); if(gp) gp.onchange=()=>{ setPref({group:gp.value}); redraw(); };
    const so=q('[data-scsort]'); if(so) so.onchange=()=>{ F.sort=so.value; F.dir=1; redraw(); };
    qa('[data-scs]').forEach(th=>th.onclick=()=>{ const k=th.dataset.scs; if(F.sort===k) F.dir=-F.dir; else { F.sort=k; F.dir=1; } redraw(); });
    qa('[data-scg]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const g=b.dataset.scg; collapsed.has(g)?collapsed.delete(g):collapsed.add(g); redraw(); });
    const dn=q('[data-scden]'); if(dn) dn.onclick=()=>{ setPref({density:pref().density==='compact'?'comfy':'compact'}); redraw(); };
    qa('[data-scper]').forEach(b=>b.onclick=()=>{ setPref({perPage:+b.dataset.scper}); page=1; redraw(); });
    qa('[data-scpage]').forEach(b=>b.onclick=()=>{ page=+b.dataset.scpage; redraw(); window.scrollTo(0,0); });
    const cv=q('[data-sccsv]'); if(cv) cv.onclick=()=>csv(sup,all);
    const cb=q('[data-sccols]'); if(cb) cb.onclick=e=>{ e.stopPropagation(); let m=document.getElementById('scCols'); if(m){ m.remove(); return; } m=document.createElement('div'); m.id='scCols'; m.className='sc-colmenu';
      const P=pref(); m.innerHTML='<b>Show columns</b>'+COLS.map(c=>`<label><input type="checkbox" data-sccol="${c.k}"${P.hidden.includes(c.k)?'':' checked'}> ${c.l}</label>`).join(''); const r=cb.getBoundingClientRect(); m.style.top=(r.bottom+window.scrollY+6)+'px'; m.style.left=Math.max(8,r.right-220)+'px'; document.body.appendChild(m);
      m.querySelectorAll('[data-sccol]').forEach(x=>x.onchange=()=>{ const h=new Set(pref().hidden); x.checked?h.delete(x.dataset.sccol):h.add(x.dataset.sccol); setPref({hidden:[...h]}); redraw(); });
      setTimeout(()=>document.addEventListener('click',function off(ev){ if(!m.contains(ev.target)){ m.remove(); document.removeEventListener('click',off); } }),0); };
    const ids=filtered(sup,all).map(p=>p.id);
    qa('[data-pid]').forEach(el=>el.onclick=()=>{ const p=all.find(x=>x.id===el.dataset.pid); if(p&&window.MSSUPPROD) MSSUPPROD.open(p,sup,{ids,get:id=>all.find(x=>x.id===id)}); }); }

  const css=document.createElement('style'); css.textContent=`
  .sc-sb{font:inherit;text-align:left;cursor:pointer;} .sc-sb.on{outline:2px solid var(--periwinkle-deep,#4b4fb8);outline-offset:-2px;}
  .sc-tb .sc-sp,.sc-tb2 .sc-sp,.sc-pg .sc-sp{flex:1;} .sc-tb2{gap:8px;}
  .sc-sel{font:inherit;font-size:12.5px;font-weight:700;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:10px;padding:7px 10px;background:#fff;color:var(--ink,#22233a);cursor:pointer;} .sc-sel.on{border-color:var(--periwinkle-deep,#4b4fb8);color:var(--periwinkle-deep,#4b4fb8);}
  .sc-tb2 select.sc-sel{padding:7px 24px 7px 10px;width:auto;max-width:none;} .sc-tb2{flex-wrap:wrap;}
  .sc-clear{font:inherit;font-size:12.5px;font-weight:800;border:0;background:none;color:var(--periwinkle-deep,#4b4fb8);cursor:pointer;}
  .sc-vt{display:inline-flex;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:11px;overflow:hidden;background:#fff;} .sc-vt button{font:inherit;font-size:12.5px;font-weight:700;border:0;background:none;padding:8px 13px;cursor:pointer;color:var(--ink-3,#475467);} .sc-vt button.on{background:var(--periwinkle-deep,#4b4fb8);color:#fff;}
  .sc-count{font-size:12.5px;color:var(--text-soft,#6a6a73);margin:2px 0 10px;}
  .sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-bottom:18px;}
  .sc-card{font:inherit;text-align:left;background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:16px;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;padding:0;transition:box-shadow .15s ease,transform .15s ease;}
  .sc-card:hover{box-shadow:0 10px 28px rgba(20,22,45,.1);transform:translateY(-2px);}
  .sc-img{position:relative;aspect-ratio:4/3;background:var(--paper,#f7f6f2);display:grid;place-items:center;overflow:hidden;} .sc-img img{width:100%;height:100%;object-fit:contain;} .sc-img img.dept{object-fit:cover;opacity:.35;filter:grayscale(.4);}
  .sc-img em{position:absolute;font-style:normal;font-size:11.5px;font-weight:800;color:var(--ink-3,#475467);background:rgba(255,255,255,.85);border-radius:999px;padding:3px 9px;}
  .sc-pl{position:absolute;top:10px;left:10px;} .sc-warn{position:absolute;top:10px;right:10px;font-size:10.5px;font-weight:800;border-radius:999px;padding:3px 8px;background:#fde8e5;color:#b42318;} .sc-warn.in{position:static;margin-left:6px;}
  .sc-cb{display:flex;flex-direction:column;gap:5px;padding:12px 14px 14px;} .sc-code{font-size:11.5px;color:var(--text-soft,#6a6a73);} .sc-nm{font-size:14.5px;line-height:1.3;}
  .sc-facts{display:flex;gap:10px;flex-wrap:wrap;font-size:12.5px;color:var(--ink-3,#475467);} .sc-foot{display:flex;justify-content:space-between;align-items:center;margin-top:4px;}
  .sc-dots{display:inline-flex;align-items:center;gap:3px;} .sc-dots i{width:7px;height:7px;border-radius:50%;background:#e4e7ec;} .sc-dots i.on{background:#7b85c5;} .sc-dots.full i.on{background:#2f8f5b;} .sc-dots.low i.on{background:#d9822b;} .sc-dots b{font-size:11.5px;margin-left:4px;color:var(--ink-3,#475467);}
  .sc-eco{display:inline-grid;place-items:center;min-width:30px;height:22px;border-radius:999px;font-size:12px;font-weight:800;padding:0 7px;background:#eef0f4;color:#475467;} .sc-eco.hi{background:#e3f4ec;color:#1d7c4d;} .sc-eco.mid{background:#fbeccd;color:#8a5a00;} .sc-eco.lo{background:#fde8e5;color:#b42318;}
  .sc-sws{display:inline-flex;gap:3px;align-items:center;} .sc-sws i{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);} .sc-sws em{font-style:normal;font-size:11.5px;color:var(--text-soft,#6a6a73);margin-left:3px;}
  .sc-sm{font-size:12px;color:var(--text-soft,#6a6a73);} .sc-mu{color:var(--text-soft,#6a6a73);}
  .sc-tbl tr[data-pid]{cursor:pointer;} .sc-tbl tr[data-pid]:hover td{background:var(--paper,#f7f6f2);} .sc-tbl.compact td{padding-top:5px;padding-bottom:5px;} .sc-tbl.compact .prodthumb{width:28px;height:28px;}
  .sc-tbl th.sortable{cursor:pointer;} .sc-tbl td .mono,.sc-tbl th{white-space:nowrap;} .sc-tbl td.num{white-space:nowrap;} .sc-tbl .prodthumb img{width:100%;height:100%;object-fit:cover;}
  .sc-gh{font:inherit;font-weight:800;font-size:14px;border:0;background:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 0;color:var(--ink,#22233a);} .sc-gh em{font-style:normal;font-size:12px;font-weight:800;background:var(--paper,#f7f6f2);border-radius:999px;padding:1px 8px;color:var(--ink-3,#475467);}
  .sc-gr td{background:var(--paper,#f7f6f2)!important;}
  .sc-pg{display:flex;align-items:center;gap:6px;margin:14px 0;font-size:12.5px;} .sc-pg button{font:inherit;font-size:12.5px;font-weight:700;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:9px;padding:5px 10px;background:#fff;cursor:pointer;} .sc-pg button.on{background:var(--ink,#22233a);color:#fff;border-color:var(--ink,#22233a);} .sc-pg button:disabled{opacity:.4;cursor:default;}
  .sc-colmenu{position:absolute;z-index:600;background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:12px;box-shadow:0 14px 40px rgba(20,22,45,.16);padding:10px 14px;display:flex;flex-direction:column;gap:6px;width:220px;font-size:13px;} .sc-colmenu label{display:flex;gap:8px;align-items:center;cursor:pointer;}`; document.head.appendChild(css);
  return {html,wire,comp,stats,COMP};
})();
