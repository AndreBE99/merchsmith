/* ============================================================
   dist-prices.js — a distributor's own cost table for a product (Nov 2026)
   Store › product (distributor view) › Price matrix › "Your prices". Applies store-wide: the Store's
   Full matrix and every project's Price matrix / quote use it (product-modal.js hooks).
   The table: quantity breaks across the top; rows for the unbranded item, each branding method by
   number of colours, each method's setup, and delivery by country. Every row has its own switch:
   Mine (this table) or Imported (the supplier feed). Rows left empty or set to Imported keep the import.
   Products added by hand have no import, so this table is their only source.
   Who gave the prices: supplier, contact, date given. Who entered them and when is saved automatically.
   On save, the imported figures for each row are kept as a snapshot. If the import later differs for a
   row that's using Mine, the product shows "Import has changed" with old and new, and one click
   switches the row back (or keeps Mine and accepts the new import as the comparison).
   Row keys: 'item' · 'deco|<method>|<colours>' · 'setup|<method>' · 'del|<country>'.
   Methods use a shared key (screenprint, pad, laser, embroidery, transfer, dtf, or a slug).
   Store: 'ms-dist-prices' {[name lower]:{name,breaks:[q],rows:{[key]:{v:[n|null],use}},src:{supplier,contact,given},by,at,imp:{[key]:[n]},log:[]}}
   window.MSDPRICE: mkey(name) · key(...) · entry(name) · val(name,key,q) · uses(name,key) · count(name)
                    changes(name,rows) · html(name,ctx) · wire(root,name,ctx,onChange)
   ============================================================ */
window.MSDPRICE=window.MSDPRICE||(function(){
  const KEY='ms-dist-prices', SEED='ms-dist-prices-seed';
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>n==null||n===''||isNaN(n)?'—':'£'+Number(n).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const nk=n=>String(n||'').trim().toLowerCase();
  const all=()=>J(KEY,{}), put=o=>P(KEY,o);
  const me=()=>(((window.MSID&&MSID.get&&MSID.get())||{}).who)||'Jess Doyle';
  function mkey(s){ s=String(s||'').toLowerCase(); if(/screen/.test(s)) return 'screenprint'; if(/pad/.test(s)) return 'pad'; if(/laser|engrav/.test(s)) return 'laser';
    if(/embroid/.test(s)) return 'embroidery'; if(/dtf/.test(s)) return 'dtf'; if(/transfer/.test(s)) return 'transfer'; if(/unbranded|no decoration|none/.test(s)) return 'none'; return s.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
  const key={item:()=>'item',deco:(m,c)=>'deco|'+mkey(m)+'|'+(+c||1),setup:m=>'setup|'+mkey(m),del:co=>'del|'+String(co||'United Kingdom')};

  // demo: Recycled Cotton Tote has Mojo's own item and UK delivery prices from BagWorks, and the import has moved since
  (function seed(){ try{ if(localStorage.getItem(SEED)) return; const o=all(); const k='recycled cotton tote';
    if(!o[k]) o[k]={name:'Recycled Cotton Tote',breaks:[100,250,500,1000,2500],
      rows:{item:{v:[2.95,2.25,1.85,1.52,1.3],use:'mine'},'del|United Kingdom':{v:[18,18,18,24,30],use:'mine'}},
      src:{supplier:'BagWorks UK',contact:'Eve Marsh',given:'2026-11-12'},by:'Jess Doyle',at:'2026-11-12T15:20:00Z',
      imp:{item:[3.2,2.5,2.05,1.7,1.45],'del|United Kingdom':[20,20,27,34,55]},log:[{by:'Jess Doyle',at:'2026-11-12T15:20:00Z',t:'Added prices from BagWorks UK (Eve Marsh)'}]};
    put(o); localStorage.setItem(SEED,'1'); }catch(e){} })();

  function entry(name){ return all()[nk(name)]||null; }
  const own=(e,k)=>{ const r=e&&e.rows&&e.rows[k]; return !!(r&&r.use==='mine'&&(r.v||[]).some(x=>x!=null&&x!=='')); };
  const pk=k=>{ const a=String(k).split('|'); return {t:a[0],m:a[1],c:+a[2]||1}; };
  // like the branding price table: a 2-, 3-, 4-colour row is the 1-colour price × colours, unless "Enter each" is chosen for that method
  const multOn=(e,m)=>!(e&&e.meta&&e.meta[m]&&e.meta[m].mult===false);
  const calcRow=(e,k)=>{ const x=pk(k); return x.t==='deco'&&x.c>1&&!own(e,k)&&multOn(e,x.m)&&own(e,'deco|'+x.m+'|1'); };
  function uses(name,k){ const e=entry(name); return own(e,k)||calcRow(e,k); }
  function setupPC(name,m,def){ const e=entry(name), mm=e&&e.meta&&e.meta[m]; return mm&&mm.setupPC!=null?!!mm.setupPC:!!def; }
  // the price for a quantity: the break at or below it (the first filled break for smaller quantities)
  function pick(breaks,v,q){ let out=null, first=null; breaks.forEach((b,i)=>{ const x=v[i]; if(x==null||x===''||isNaN(x)) return; if(first==null) first=+x; if(q>=b) out=+x; }); return out!=null?out:first; }
  function val(name,k,q){ const e=entry(name); if(!e||!uses(name,k)) return null; if(calcRow(e,k)){ const x=pk(k), v1=pick(e.breaks||[],e.rows['deco|'+x.m+'|1'].v||[],Math.max(1,+q||1)); return v1==null?null:v1*x.c; } return pick(e.breaks||[],e.rows[k].v||[],Math.max(1,+q||1)); }
  function count(name){ const e=entry(name); return e?Object.keys(e.rows||{}).filter(k=>own(e,k)).length:0; }
  const same=(a,b)=>Math.abs((+a||0)-(+b||0))<0.005;
  // rows using Mine whose import has moved since they were saved
  function changes(name,rows){ const e=entry(name); if(!e||!e.imp) return [];
    return rows.filter(r=>uses(name,r.key)&&e.imp[r.key]&&r.imp).map(r=>{ const now=e.breaks.map(b=>r.imp(b)), was=e.imp[r.key];
      const diff=e.breaks.map((b,i)=>({b,was:was[i],now:now[i]})).filter(x=>x.was!=null&&x.now!=null&&!same(x.was,x.now)); return diff.length?{r,diff}:null; }).filter(Boolean); }

  /* ---------- editor ---------- */
  const draft={};   // unsaved edits per product
  function work(name,ctx){ const k=nk(name); if(draft[k]) return draft[k]; const e=entry(name);
    const brks=e&&e.breaks&&e.breaks.length?e.breaks.slice():(ctx.breaks||[50,100,250,500,1000,2500]).slice();
    draft[k]={name,breaks:brks,rows:JSON.parse(JSON.stringify((e&&e.rows)||{})),src:Object.assign({supplier:ctx.supplier||'',contact:'',given:new Date().toISOString().slice(0,10)},(e&&e.src)||{}),meta:JSON.parse(JSON.stringify((e&&e.meta)||{})),extra:JSON.parse(JSON.stringify((e&&e.extra)||[])),countries:((e&&e.countries)||[]).slice(),currency:(e&&e.currency)||'GBP',dirty:false};
    return draft[k]; }
  const fmtDate=s=>{ if(!s) return ''; const d=new Date(/T/.test(s)?s:s+'T12:00:00'); return isNaN(d)?s:d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const fmtWhen=s=>{ const d=new Date(s); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); };

  const SYM={GBP:'£',EUR:'€',USD:'$'};
  const CTRY=['United Kingdom','Ireland (ROI)','France','Germany','Netherlands','Belgium','Spain','Italy','Sweden','Denmark','Poland','United States'];
  const BM=()=>(window.MSBMETHODS&&MSBMETHODS.list?MSBMETHODS.list():[{id:'screenprint',name:'Screen print',type:'colour',maxCol:4,setupPerColour:true},{id:'pad',name:'Pad print',type:'colour',maxCol:2,setupPerColour:true},{id:'digital',name:'Digital print',type:'full'},{id:'laser',name:'Laser engrave',type:'single'},{id:'embroidery',name:'Embroidery',type:'stitch'},{id:'transfer',name:'Transfer',type:'full'},{id:'dtf',name:'DTF transfer',type:'full'}]);
  // every row the editor shows: the product's rows plus colours, methods and countries the distributor added
  function allRows(W,ctx){ const out=(ctx.rows||[]).slice(), has=k=>out.some(r=>r.key===k);
    (W.extra||[]).forEach(x=>{ const col=x.type==='colour', g=x.name; const n=col?Math.max(1,+(W.meta[x.key]&&W.meta[x.key].maxCol)||1):1;
      for(let c=1;c<=n;c++){ const k='deco|'+x.key+'|'+c; if(!has(k)) out.push({key:k,label:col?c+' colour'+(c>1?'s':''):'Per unit',group:g,added:true}); }
      if(!has('setup|'+x.key)) out.push({key:'setup|'+x.key,label:'Setup',group:g,added:true}); });
    // more colours on an existing method
    const gm={}; out.forEach(r=>{ const x=pk(r.key); if(x.t==='deco'){ gm[x.m]=gm[x.m]||{g:r.group,max:0}; gm[x.m].max=Math.max(gm[x.m].max,x.c); } });
    Object.keys(gm).forEach(m=>{ const want=+(W.meta[m]&&W.meta[m].maxCol)||0; for(let c=gm[m].max+1;c<=want;c++){ const k='deco|'+m+'|'+c; if(!has(k)){ const at=out.map(r=>r.key).lastIndexOf('deco|'+m+'|'+(c-1)); out.splice(at+1,0,{key:k,label:c+' colours',group:gm[m].g,added:true}); } } });
    (W.countries||[]).forEach(co=>{ const k='del|'+co; if(!has(k)) out.push({key:k,label:co,note:'Delivery, per order',group:'Delivery',added:true,country:true}); });
    return out; }
  function html(name,ctx){ const W=work(name,ctx), e=entry(name), manual=!!ctx.manual, n=count(name), ch=changes(name,ctx.rows||[]);
    const CUR=SYM[W.currency]||'£', mny=v=>v==null||isNaN(v)?'—':CUR+Number(v).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
    const ROWS=allRows(W,ctx);
    const B=W.breaks, groups=[]; ROWS.forEach(r=>{ let g=groups.find(x=>x.t===r.group); if(!g){ g={t:r.group,rows:[]}; groups.push(g); } g.rows.push(r); });
    const sup=ctx.suppliers||[], cons=(ctx.contacts&&ctx.contacts(W.src.supplier))||[];
    const wOwn=k=>{ const R=W.rows[k]; return !!(R&&R.use==='mine'&&(R.v||[]).some(x=>x!=null&&x!=='')); };
    const wMult=m=>!(W.meta[m]&&W.meta[m].mult===false);
    const rowHTML=r=>{ const R=W.rows[r.key]||{v:[],use:'imported'}, mine=R.use==='mine', x=pk(r.key);
      // a multiplied colour row: 1-colour price × colours, shown read-only
      if(x.t==='deco'&&x.c>1&&wMult(x.m)&&!wOwn(r.key)){ const R1=W.rows['deco|'+x.m+'|1']||{v:[]}, on1=wOwn('deco|'+x.m+'|1');
        return `<tr class="dp-r dp-calcr${on1?' mine':''}" data-dprow="${esc(r.key)}"><td class="dp-lbl"><span>${esc(r.label)}</span><small>1-colour price × ${x.c}</small></td><td class="dp-use"><span class="dp-x">× ${x.c}</span></td>
          ${B.map((b,i)=>{ const v1=(R1.v||[])[i], imp=r.imp?r.imp(b):null; return `<td><span class="dp-cell"><b class="dp-calc">${on1&&v1!=null&&v1!==''?mny(+v1*x.c):(imp!=null?`<span class="dp-impc">${mny(imp)}</span>`:'—')}</b></span></td>`; }).join('')}</tr>`; }
      return `<tr class="dp-r${mine?' mine':''}" data-dprow="${esc(r.key)}"><td class="dp-lbl"><span>${esc(r.label)}</span>${r.note?`<small>${esc(r.note)}</small>`:''}</td>
        <td class="dp-use">${manual||r.added?'<span class="dp-only">Yours</span>':`<span class="dp-seg"><button type="button" class="${mine?'on':''}" data-dpuse="mine">Mine</button><button type="button" class="${mine?'':'on'}" data-dpuse="imported">Imported</button></span>`}</td>
        ${B.map((b,i)=>{ const v=(R.v||[])[i], imp=r.imp?r.imp(b):null; return `<td><span class="dp-cell"><input class="dp-in" inputmode="decimal" data-dpi="${i}" value="${v!=null&&v!==''&&!isNaN(v)?(+v).toFixed(2):''}" aria-label="${esc(r.label)} at ${b}+">${!manual&&imp!=null?`<i class="dp-imp" title="Imported">${gbp(imp)}</i>`:''}</span></td>`; }).join('')}${r.country?`<td><button type="button" class="dp-bx" data-dpdelco="${esc(r.label)}" title="Remove ${esc(r.label)}">×</button></td>`:''}</tr>`; };
    // a method's group heading: 2+ colours multiplied or entered, setup one-off or per colour, add / remove colours
    const ghead=g=>{ const dr=g.rows.map(r=>pk(r.key)).filter(x=>x.t==='deco'); if(!dr.length) return esc(g.t); const m=dr[0].m, maxc=Math.max(...dr.map(x=>x.c)), mm=W.meta[m]||{};
      const ex=(W.extra||[]).find(x=>x.key===m), colourish=dr.length>1||(ex?ex.type==='colour':/screen|pad|print|colour/i.test(g.t));
      const setPC=mm.setupPC!=null?!!mm.setupPC:/per colour/i.test((g.rows.find(r=>pk(r.key).t==='setup')||{}).note||'');
      const sg=(k,opts,cur)=>`<span class="dp-seg">${opts.map(([v,t])=>`<button type="button" data-dpmeta="${esc(m)}" data-dpk="${k}" data-dpv="${v}" class="${String(cur)===String(v)?'on':''}">${t}</button>`).join('')}</span>`;
      return `<span class="dp-gt">${esc(g.t)}</span><span class="dp-gctl">${colourish?`<span class="dp-gl">2+ colours</span>${sg('mult',[['true','× 1-colour price'],['false','Enter each']],wMult(m))}`:''}<span class="dp-gl">Setup</span>${sg('setupPC',[['false','One-off'],['true','Per colour']],setPC)}${colourish?`<button type="button" class="dp-btn sm ghost" data-dpcol="${esc(m)}" data-dpmax="${maxc}">+ Colour</button>${(+mm.maxCol||0)>=maxc&&maxc>1&&g.rows.some(r=>r.added&&pk(r.key).c===maxc)?`<button type="button" class="dp-btn sm ghost" data-dpcolx="${esc(m)}" data-dpmax="${maxc}">− Colour</button>`:''}`:''}${ex?`<button type="button" class="dp-btn sm ghost danger" data-dpmx="${esc(m)}">Remove method</button>`:''}</span>`; };
    const banner=ch.length?`<div class="dp-chg"><b>Import has changed</b><span>The supplier’s import is different from when these prices were saved. Your prices are still in use.</span>
        ${ch.map(c=>`<div class="dp-chr"><span class="dp-chn">${esc(c.r.label)}</span><span class="dp-chv">${c.diff.slice(0,3).map(x=>`${x.b.toLocaleString('en-GB')}+: ${gbp(x.was)} → <b>${gbp(x.now)}</b>`).join(' · ')}${c.diff.length>3?' · …':''}</span>
          <span class="dp-chm">Yours: ${gbp(pick(e.breaks,e.rows[c.r.key].v,c.diff[0].b))}</span><button type="button" class="dp-btn sm" data-dpimp="${esc(c.r.key)}">Use imported</button><button type="button" class="dp-btn sm ghost" data-dpack="${esc(c.r.key)}">Keep mine</button></div>`).join('')}</div>`:'';
    return `<div class="dp-wrap" data-dpname="${esc(name)}">
      ${banner}
      <p class="dp-note">${manual?'This product was added by hand, so there’s no import: these prices are its only source.':'Enter your own costs from the supplier. A row set to <b>Mine</b> replaces that row from the import everywhere this product is used: the Store, projects and quotes. Rows left empty or set to <b>Imported</b> keep the import. Imported figures show in grey under each cell.'}</p>
      <div class="dp-src">
        <label><span>Supplier</span><input data-dpsrc="supplier" list="dpSupList" value="${esc(W.src.supplier)}" placeholder="Who quoted"><datalist id="dpSupList">${sup.map(s=>`<option value="${esc(s)}">`).join('')}</datalist></label>
        <label><span>Contact</span><input data-dpsrc="contact" list="dpConList" value="${esc(W.src.contact)}" placeholder="Name of the person who quoted"><datalist id="dpConList">${cons.map(s=>`<option value="${esc(s)}">`).join('')}</datalist></label>
        <label><span>Date given</span><input type="date" data-dpsrc="given" value="${esc(W.src.given||'')}"></label>
        <div class="dp-by">${e&&e.at?`Entered by <b>${esc(e.by||'')}</b><br>${esc(fmtWhen(e.at))}`:'Not saved yet'}</div>
      </div>
      <div class="dp-tw"><table class="dp-t"><thead><tr><th>Cost / unit</th><th>Use</th>${B.map((b,i)=>`<th><span class="dp-bh"><input class="dp-bin" inputmode="numeric" data-dpb="${i}" value="${b}" aria-label="Quantity break">+${B.length>1?`<button type="button" class="dp-bx" data-dpbx="${i}" aria-label="Remove ${b}+ column">×</button>`:''}</span></th>`).join('')}<th class="dp-add"><button type="button" class="dp-btn sm ghost" data-dpbadd>+ Break</button></th></tr></thead>
        <tbody>${groups.map(g=>`<tr class="dp-g"><td colspan="${B.length+3}"><span class="dp-gh">${ghead(g)}</span></td></tr>${g.rows.map(rowHTML).join('')}`).join('')}</tbody></table></div>
      <div class="dp-adds"><label><span>Add a branding method</span><select data-dpaddm><option value="">Choose…</option>${BM().filter(m=>!ROWS.some(r=>pk(r.key).m===mkey(m.id)||pk(r.key).m===m.id)).map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></label>
        <label><span>Add a delivery country</span><select data-dpaddc><option value="">Choose…</option>${CTRY.filter(c=>!ROWS.some(r=>r.key==='del|'+c)).map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
        <label><span>Currency</span><select data-dpcur>${['GBP','EUR','USD'].map(c=>`<option${W.currency===c?' selected':''}>${c}</option>`).join('')}</select></label></div>
      <div class="dp-foot"><span class="dp-st">${W.dirty?'<b>Unsaved changes</b>':n?`${n} row${n===1?'':'s'} using your prices`:'No rows using your prices yet'}${e&&e.src&&e.src.supplier?` · from ${esc(e.src.supplier)}${e.src.contact?' ('+esc(e.src.contact)+')':''}${e.src.given?', '+esc(fmtDate(e.src.given)):''}`:''}</span>
        ${manual?'':W.filled&&W.filled.length?`<button type="button" class="dp-btn ghost" data-dpunfill>Clear filled cells</button>`:`<button type="button" class="dp-btn ghost" data-dpfill>Fill empty cells from import</button>`}${e?`<button type="button" class="dp-btn ghost danger" data-dpclear>Remove my prices</button>`:''}<button type="button" class="dp-btn" data-dpsave${W.dirty?'':' disabled'}>Save prices</button></div>
      ${e&&e.log&&e.log.length?`<details class="dp-log"><summary>History (${e.log.length})</summary>${e.log.slice().reverse().map(l=>`<div><b>${esc(l.by)}</b> · ${esc(fmtWhen(l.at))}<span>${esc(l.t)}</span></div>`).join('')}</details>`:''}
    </div>`; }

  function save(name,ctx){ const W=work(name,ctx), o=all(), k=nk(name), prev=o[k], at=new Date().toISOString(), by=me();
    const rows={}; Object.keys(W.rows).forEach(rk=>{ const R=W.rows[rk]; if((R.v||[]).some(x=>x!=null&&x!=='')) rows[rk]={v:R.v.slice(0,W.breaks.length).map(x=>x===''||x==null?null:+x),use:ctx.manual?'mine':R.use}; });
    // the import snapshot: a row whose own prices haven't changed keeps its old snapshot, so a pending "Import has changed" isn't cleared by saving another row
    const sameB=prev&&JSON.stringify(prev.breaks)===JSON.stringify(W.breaks), imp={};
    (ctx.rows||[]).forEach(r=>{ if(!r.imp) return; const old=sameB&&prev.imp&&prev.imp[r.key], pr=prev&&prev.rows&&prev.rows[r.key];
      if(old&&pr&&rows[r.key]&&JSON.stringify(pr.v)===JSON.stringify(rows[r.key].v)) imp[r.key]=old;
      else imp[r.key]=W.breaks.map(b=>{ const v=r.imp(b); return v==null?null:Math.round(v*10000)/10000; }); });
    const mineN=Object.values(rows).filter(r=>r.use==='mine').length;
    const t=(prev?'Updated':'Added')+' prices'+(W.src.supplier?' from '+W.src.supplier:'')+(W.src.contact?' ('+W.src.contact+')':'')+' · '+mineN+' row'+(mineN===1?'':'s')+' in use';
    o[k]={name,breaks:W.breaks.slice(),rows,src:Object.assign({},W.src),meta:W.meta,extra:W.extra,countries:W.countries,currency:W.currency,by,at,imp,log:((prev&&prev.log)||[]).concat([{by,at,t}]).slice(-30)}; put(o); delete draft[k]; }
  function act(name,f){ const o=all(), k=nk(name); if(!o[k]) return; f(o[k]); put(o); delete draft[k]; }

  function wire(root,name,ctx,onChange){ const el=root.querySelector('.dp-wrap'); if(!el) return; const W=work(name,ctx);
    const redraw=()=>{ el.outerHTML=html(name,ctx); wire(root,name,ctx,onChange); };
    const dirty=()=>{ W.dirty=true; const st=el.querySelector('.dp-st'), sv=el.querySelector('[data-dpsave]'); if(st) st.innerHTML='<b>Unsaved changes</b>'; if(sv) sv.disabled=false; };
    const row=rk=>W.rows[rk]=W.rows[rk]||{v:[],use:'imported'};
    el.querySelectorAll('.dp-in').forEach(inp=>inp.oninput=()=>{ const rk=inp.closest('[data-dprow]').dataset.dprow, i=+inp.dataset.dpi, R=row(rk), t=inp.value.replace(/[£,\s]/g,'');
      R.v[i]=t===''?null:(isNaN(+t)?R.v[i]:+t); if(t!==''&&R.use!=='mine'){ R.use='mine'; const tr=inp.closest('tr'); tr.classList.add('mine'); tr.querySelectorAll('[data-dpuse]').forEach(b=>b.classList.toggle('on',b.dataset.dpuse==='mine')); } dirty(); });
    el.querySelectorAll('[data-dpuse]').forEach(b=>b.onclick=()=>{ const tr=b.closest('[data-dprow]'), R=row(tr.dataset.dprow); R.use=b.dataset.dpuse; tr.classList.toggle('mine',R.use==='mine'); tr.querySelectorAll('[data-dpuse]').forEach(x=>x.classList.toggle('on',x===b)); dirty(); });
    el.querySelectorAll('[data-dpsrc]').forEach(inp=>inp.oninput=()=>{ W.src[inp.dataset.dpsrc]=inp.value; dirty();
      if(inp.dataset.dpsrc==='supplier'){ const dl=el.querySelector('#dpConList'); if(dl) dl.innerHTML=((ctx.contacts&&ctx.contacts(inp.value))||[]).map(s=>`<option value="${esc(s)}">`).join(''); } });
    el.querySelectorAll('[data-dpb]').forEach(inp=>inp.onchange=()=>{ const i=+inp.dataset.dpb, q=parseInt(inp.value.replace(/\D/g,''),10); if(!q||W.breaks.some((b,j)=>j!==i&&b===q)){ inp.value=W.breaks[i]; return; }
      const order=W.breaks.map((b,j)=>j===i?q:b).map((b,j)=>[b,j]).sort((a,b)=>a[0]-b[0]); W.breaks=order.map(x=>x[0]);
      Object.values(W.rows).forEach(R=>{ R.v=order.map(x=>(R.v||[])[x[1]]); }); W.dirty=true; redraw(); });
    el.querySelectorAll('[data-dpbx]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.dpbx; W.breaks.splice(i,1); Object.values(W.rows).forEach(R=>{ (R.v||[]).splice(i,1); }); W.dirty=true; redraw(); });
    const add=el.querySelector('[data-dpbadd]'); if(add) add.onclick=()=>{ const last=W.breaks[W.breaks.length-1]||50; W.breaks.push(last*2); W.dirty=true; redraw(); };
    const fill=el.querySelector('[data-dpfill]'); if(fill) fill.onclick=()=>{ W.filled=[]; (ctx.rows||[]).forEach(r=>{ if(!r.imp) return; const R=row(r.key); W.breaks.forEach((b,i)=>{ if(R.v[i]==null||R.v[i]===''){ const v=r.imp(b); if(v!=null){ R.v[i]=Math.round(v*100)/100; W.filled.push([r.key,b,R.v[i]]); } } }); }); W.dirty=true; redraw(); };
    // undo the fill: empties only the cells it filled that still hold the imported figure (anything typed over is kept)
    const unf=el.querySelector('[data-dpunfill]'); if(unf) unf.onclick=()=>{ (W.filled||[]).forEach(([k,b,v])=>{ const R=W.rows[k], i=W.breaks.indexOf(b); if(R&&i>=0&&R.v&&+R.v[i]===v) R.v[i]=null; }); W.filled=null; W.dirty=true; redraw(); };
    el.querySelectorAll('[data-dpmeta]').forEach(b=>b.onclick=()=>{ const m=b.dataset.dpmeta; W.meta[m]=Object.assign({},W.meta[m],{[b.dataset.dpk]:b.dataset.dpv==='true'}); W.dirty=true; redraw(); });
    el.querySelectorAll('[data-dpcol]').forEach(b=>b.onclick=()=>{ const m=b.dataset.dpcol, mx=+b.dataset.dpmax; W.meta[m]=Object.assign({},W.meta[m],{maxCol:Math.min(20,mx+1)}); W.dirty=true; redraw(); });
    el.querySelectorAll('[data-dpcolx]').forEach(b=>b.onclick=()=>{ const m=b.dataset.dpcolx, mx=+b.dataset.dpmax; delete W.rows['deco|'+m+'|'+mx]; W.meta[m]=Object.assign({},W.meta[m],{maxCol:mx-1}); W.dirty=true; redraw(); });
    el.querySelectorAll('[data-dpmx]').forEach(b=>b.onclick=()=>{ const m=b.dataset.dpmx; W.extra=W.extra.filter(x=>x.key!==m); Object.keys(W.rows).forEach(k=>{ if(pk(k).m===m) delete W.rows[k]; }); delete W.meta[m]; W.dirty=true; redraw(); });
    const am=el.querySelector('[data-dpaddm]'); if(am) am.onchange=()=>{ const d=BM().find(x=>x.id===am.value); if(!d) return; const k=mkey(d.id); W.extra.push({key:k,name:d.name,type:d.type==='colour'?'colour':'single'}); W.meta[k]=Object.assign({},W.meta[k],{maxCol:d.type==='colour'?1:1,setupPC:!!d.setupPerColour}); W.dirty=true; redraw(); };
    const ac=el.querySelector('[data-dpaddc]'); if(ac) ac.onchange=()=>{ if(!ac.value) return; W.countries.push(ac.value); W.dirty=true; redraw(); };
    el.querySelectorAll('[data-dpdelco]').forEach(b=>b.onclick=()=>{ const co=b.dataset.dpdelco; W.countries=W.countries.filter(x=>x!==co); delete W.rows['del|'+co]; W.dirty=true; redraw(); });
    const cu=el.querySelector('[data-dpcur]'); if(cu) cu.onchange=()=>{ W.currency=cu.value; W.dirty=true; redraw(); };
    const sv=el.querySelector('[data-dpsave]'); if(sv) sv.onclick=()=>{ save(name,ctx); redraw(); if(onChange) onChange('saved'); };
    const cl=el.querySelector('[data-dpclear]'); if(cl) cl.onclick=()=>{ if(cl.dataset.arm){ const o=all(); delete o[nk(name)]; put(o); delete draft[nk(name)]; redraw(); if(onChange) onChange('removed'); return; } cl.dataset.arm='1'; cl.textContent='Click again to remove'; };
    el.querySelectorAll('[data-dpimp]').forEach(b=>b.onclick=()=>{ const rk=b.dataset.dpimp; act(name,E=>{ E.rows[rk].use='imported'; E.log=(E.log||[]).concat([{by:me(),at:new Date().toISOString(),t:'Switched '+((ctx.rows||[]).find(r=>r.key===rk)||{label:rk}).label+' back to the import'}]); }); redraw(); if(onChange) onChange('imported'); });
    el.querySelectorAll('[data-dpack]').forEach(b=>b.onclick=()=>{ const rk=b.dataset.dpack, r=(ctx.rows||[]).find(x=>x.key===rk); act(name,E=>{ if(r&&r.imp) E.imp[rk]=E.breaks.map(q=>r.imp(q)); E.log=(E.log||[]).concat([{by:me(),at:new Date().toISOString(),t:'Kept own prices for '+(r?r.label:rk)+' after the import changed'}]); }); redraw(); if(onChange) onChange('kept'); });
  }

  const css=`
  .dp-wrap{display:flex;flex-direction:column;gap:12px;}
  .dp-note{font-size:12.5px;color:var(--text-soft,#555);line-height:1.5;margin:0;}
  .dp-src{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:10px;align-items:end;background:var(--paper,#f7f6f2);border-radius:12px;padding:12px;}
  @media(max-width:760px){.dp-src{grid-template-columns:1fr 1fr;}}
  .dp-src label{display:flex;flex-direction:column;gap:4px;min-width:0;} .dp-src label span{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3,#666);}
  .dp-src input{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft,#e4e2dc);border-radius:9px;padding:8px 10px;background:#fff;min-width:0;}
  .dp-by{font-size:11.5px;color:var(--muted,#888);line-height:1.4;} .dp-by b{color:var(--ink,#222);}
  .dp-tw{overflow-x:auto;border:1px solid var(--line-soft,#e4e2dc);border-radius:12px;}
  .dp-t{border-collapse:collapse;width:100%;font-size:13px;min-width:640px;}
  .dp-t th{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#888);text-align:left;padding:8px 6px;border-bottom:1px solid var(--line-soft,#e4e2dc);background:#fff;white-space:nowrap;}
  .dp-t td{padding:5px 6px;border-top:1px solid var(--paper-2,#f0efea);vertical-align:top;}
  .dp-g td{background:var(--paper,#f7f6f2);font-weight:800;font-size:11.5px;color:var(--ink-3,#555);padding:7px 8px;}
  .dp-lbl{min-width:150px;} .dp-lbl span{display:block;font-weight:700;} .dp-lbl small{display:block;font-size:11px;color:var(--muted,#888);}
  .dp-r.mine .dp-lbl span{color:var(--periwinkle-deep,#4b50c0);}
  .dp-seg{display:inline-flex;background:var(--paper-2,#efeee9);border-radius:8px;padding:2px;} .dp-seg button{border:0;background:none;font:inherit;font-size:11.5px;font-weight:700;color:var(--ink-3,#666);padding:4px 8px;border-radius:6px;cursor:pointer;}
  .dp-seg button.on{background:#fff;color:var(--periwinkle-deep,#4b50c0);box-shadow:0 1px 3px rgba(20,22,45,.12);}
  .dp-only{font-size:11px;font-weight:800;color:var(--periwinkle-deep,#4b50c0);}
  .dp-in{width:64px;font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e2dc);border-radius:7px;padding:5px 6px;text-align:right;background:#fff;}
  .dp-r:not(.mine) .dp-in{background:var(--paper,#f7f6f2);color:var(--ink-3,#666);}
  .dp-in::placeholder{color:#c4c2bc;} .dp-in:focus{outline:0;border-color:var(--periwinkle,#7b85c5);}
  .dp-cell{display:inline-flex;flex-direction:column;width:68px;} .dp-imp{display:block;font-style:normal;font-size:10.5px;color:var(--muted,#999);text-align:right;margin-top:2px;}
  .dp-bh{display:inline-flex;align-items:center;gap:2px;} .dp-bin{width:54px;font:inherit;font-size:11.5px;font-weight:800;border:1px solid transparent;border-radius:6px;padding:3px 4px;text-align:right;background:transparent;color:var(--ink,#222);}
  .dp-bin:hover,.dp-bin:focus{border-color:var(--line-soft,#e4e2dc);background:#fff;outline:0;} .dp-bx{border:0;background:none;color:var(--muted,#999);cursor:pointer;font-size:14px;padding:0 2px;} .dp-bx:hover{color:#b42318;}
  .dp-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;} .dp-st{flex:1;min-width:200px;font-size:12.5px;color:var(--text-soft,#555);}
  .dp-btn{font:inherit;font-size:13px;font-weight:700;border:0;border-radius:9px;padding:8px 14px;background:var(--periwinkle-deep,#4b50c0);color:#fff;cursor:pointer;white-space:nowrap;}
  .dp-btn.ghost{background:#fff;color:var(--ink,#222);border:1.5px solid var(--line-soft,#e4e2dc);} .dp-btn.danger{color:#b42318;} .dp-btn.sm{padding:5px 10px;font-size:12px;} .dp-btn[disabled]{opacity:.45;cursor:default;}
  .dp-chg{border:1.5px solid #f3c98b;background:#fff8ec;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;}
  .dp-chg>b{font-size:13.5px;color:#9a6b1f;} .dp-chg>span{font-size:12.5px;color:var(--ink-2,#444);}
  .dp-chr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-top:6px;border-top:1px solid #f6e2bf;font-size:12.5px;}
  .dp-chn{font-weight:800;min-width:140px;} .dp-chv{flex:1;min-width:200px;color:var(--ink-3,#555);} .dp-chm{font-weight:700;color:var(--periwinkle-deep,#4b50c0);}
  .dp-log summary{cursor:pointer;font-size:12.5px;font-weight:700;color:var(--ink-3,#555);} .dp-log div{font-size:12px;padding:6px 0;border-top:1px solid var(--paper-2,#f0efea);} .dp-log div span{display:block;color:var(--text-soft,#555);}
  .dp-gh{display:flex;align-items:center;gap:10px;flex-wrap:wrap} .dp-gt{margin-right:auto} .dp-gctl{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:600} .dp-gl{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#888);margin-left:6px}
  .dp-g .dp-seg{background:#fff} .dp-x{font-size:11px;font-weight:800;color:var(--muted,#888)} .dp-calc{display:block;text-align:right;font-size:13px;padding:5px 6px} .dp-calcr.mine .dp-calc{color:var(--periwinkle-deep,#4b50c0)} .dp-impc{color:var(--muted,#999);font-weight:500}
  .dp-adds{display:flex;gap:12px;flex-wrap:wrap} .dp-adds label{display:flex;flex-direction:column;gap:4px} .dp-adds span{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3,#666)} .dp-adds select{font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e2dc);border-radius:9px;padding:7px 9px;background:#fff}
  .dp-yours{display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--periwinkle-deep,#4b50c0);background:var(--tint-peri,#eceef9);border-radius:999px;padding:2px 7px;margin-left:6px;vertical-align:1px;}
  .dp-flag{display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#9a6b1f;background:#fbeccd;border-radius:999px;padding:2px 7px;margin-left:6px;}`;
  try{ const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st); }catch(e){}
  return {mkey,key,entry,val,uses,count,changes,html,wire,pick,setupPC};
})();
