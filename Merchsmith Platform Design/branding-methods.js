/* ============================================================
   branding-methods.js — the distributor's Branding methods (Nov 2026)
   Store settings › Manage › Branding methods. The list of ways the distributor
   brands products and how each is priced. Read by Add product manually › Prices
   (dist-manual-product.js), and planned for Branding-only suppliers.

   Pricing types:
     colour  Per print colour: a 1-colour price × colours, up to Max colours; setup can be per colour
     full    Full colour: no colour limit (e.g. a photograph); one price, flat setup
     single  Single price: one price, no colours (e.g. laser engraving, deboss)
     stitch  By stitches: base price up to N stitches + a charge per extra 1,000 (embroidery)

   Built-in ids match the price-table keys (screenprint, pad, laser, embroidery, dtf, transfer, …);
   a method the distributor adds gets a slug of its name. Built-ins can be renamed and hidden,
   not deleted; added ones can be deleted.
   Store: localStorage 'ms-dist-branding-methods' [{id,name,type,maxCol,setupPerColour,stitchBase,active,builtIn}]
   window.MSBMETHODS: list({all}) · get(id) · save(list) · TYPES · panel(mount) · defaults()
   ============================================================ */
window.MSBMETHODS=(function(){
  const KEY='ms-dist-branding-methods';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const TYPES=[['colour','Per print colour'],['full','Full colour'],['single','Single price'],['stitch','By stitches']];
  const TYPE_HELP={colour:'Price for 1 colour × the number of colours, up to a maximum.',full:'No limit on colours, like a photograph. One price.',
    single:'One price, no print colours.',stitch:'Base price up to a number of stitches, plus a charge per extra 1,000.'};
  const DEFAULTS=[
    {id:'screenprint',name:'Screen print',type:'colour',maxCol:4,setupPerColour:true},
    {id:'pad',name:'Pad print',type:'colour',maxCol:2,setupPerColour:true},
    {id:'digital',name:'Digital print',type:'full'},
    {id:'dtf',name:'DTF transfer',type:'full'},
    {id:'transfer',name:'Transfer',type:'full'},
    {id:'sublimation',name:'Sublimation',type:'full'},
    {id:'embroidery',name:'Embroidery',type:'stitch',stitchBase:5000},
    {id:'laser',name:'Laser engraving',type:'single'},
    {id:'deboss',name:'Deboss',type:'single'}
  ].map(m=>Object.assign({maxCol:1,setupPerColour:false,stitchBase:5000,active:true,builtIn:true},m));
  const slug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function load(){ let l=null; try{ l=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
    if(!Array.isArray(l)) return DEFAULTS.map(m=>Object.assign({},m));
    DEFAULTS.forEach(d=>{ if(!l.some(m=>m.id===d.id)) l.push(Object.assign({},d)); });   // new built-ins appear
    return l; }
  function save(l){ try{ localStorage.setItem(KEY,JSON.stringify(l)); }catch(e){} }
  function list(o){ const l=load(); return o&&o.all?l:l.filter(m=>m.active!==false); }
  function get(id){ return load().find(m=>m.id===id)||null; }

  /* ---------- settings panel ---------- */
  let mount=null, adding=false;
  const toast=m=>{ let el=document.getElementById('toast'); if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast'; document.body.appendChild(el);} el.textContent=m; el.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('on'),2200); };
  function panel(el){ if(el) mount=el; if(!mount) return; draw(); }
  function draw(){
    const l=load();
    mount.innerHTML=`<div class="card bm-card">
      <div class="card-h"><h2>Branding methods</h2><span class="tag">${l.filter(m=>m.active!==false).length} in use</span></div>
      <p class="lede">The ways you brand products and how each one is priced. These are the methods you choose from when you add a product by hand (Product range › Add product manually), and they’ll be used for branding-only suppliers. Changes apply to new products; products you’ve already set up keep their prices.</p>
      <div class="bm-wrap"><table class="bm-tbl"><thead><tr><th>Method</th><th>Pricing</th><th>Max colours</th><th>Setup</th><th>Base stitches</th><th>Show</th><th></th></tr></thead><tbody>
      ${l.map((m,i)=>`<tr class="${m.active===false?'off':''}">
        <td><input class="bm-in" data-bm="${i}.name" value="${esc(m.name)}" aria-label="Method name">${m.builtIn?'':'<span class="bm-own">Yours</span>'}</td>
        <td><select data-bm="${i}.type" aria-label="Pricing for ${esc(m.name)}">${TYPES.map(([v,t])=>`<option value="${v}" ${m.type===v?'selected':''}>${t}</option>`).join('')}</select><small>${TYPE_HELP[m.type]||''}</small></td>
        <td>${m.type==='colour'?`<input class="bm-num" type="number" min="1" max="20" data-bm="${i}.maxCol" value="${esc(m.maxCol)}" aria-label="Max colours">`:`<span class="bm-na">${m.type==='full'?'No limit':'—'}</span>`}</td>
        <td>${m.type==='colour'?`<label class="bm-chk"><input type="checkbox" data-bm="${i}.setupPerColour" ${m.setupPerColour?'checked':''}> Per colour</label>`:'<span class="bm-na">Flat</span>'}</td>
        <td>${m.type==='stitch'?`<input class="bm-num" type="number" min="0" step="500" data-bm="${i}.stitchBase" value="${esc(m.stitchBase)}" aria-label="Base stitches">`:'<span class="bm-na">—</span>'}</td>
        <td><label class="bm-chk"><input type="checkbox" data-bm="${i}.active" ${m.active!==false?'checked':''} aria-label="Show ${esc(m.name)} in lists"></label></td>
        <td>${m.builtIn?'':`<button type="button" class="bm-x" data-bmdel="${i}" title="Delete ${esc(m.name)}" aria-label="Delete ${esc(m.name)}">×</button>`}</td></tr>`).join('')}
      </tbody></table></div>
      ${adding?`<div class="bm-add"><input id="bmNewName" placeholder="Method name, e.g. Foil blocking" aria-label="New method name"><select id="bmNewType" aria-label="Pricing">${TYPES.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>
        <button type="button" class="btn sm" id="bmNewOk">Add</button><button type="button" class="btn ghost sm" id="bmNewNo">Cancel</button><b class="bm-err" id="bmNewErr"></b></div>`
        :'<button type="button" class="bm-addbtn" id="bmAdd">＋ Add branding method</button>'}
      <p class="bm-note">Untick <b>Show</b> to hide a method you don’t offer. Built-in methods can be renamed or hidden but not deleted.</p>
    </div>`;
    mount.querySelectorAll('[data-bm]').forEach(el=>{
      const [i,k]=el.dataset.bm.split('.');
      el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'||el.type==='number'?'change':'input',()=>{
        const l2=load(), m=l2[+i]; if(!m) return;
        if(k==='name'){ m.name=el.value; save(l2); return; }
        if(k==='active'||k==='setupPerColour') m[k]=el.checked;
        else if(k==='maxCol') m.maxCol=Math.max(1,Math.min(20,parseInt(el.value,10)||1));
        else if(k==='stitchBase') m.stitchBase=Math.max(0,parseInt(el.value,10)||0);
        else if(k==='type'){ m.type=el.value; if(m.type==='colour'&&!(m.maxCol>1)) m.maxCol=4; if(m.type!=='colour') m.setupPerColour=false; }
        save(l2); draw(); toast('Branding methods saved'); });
      if(k==='name') el.addEventListener('change',()=>{ if(!el.value.trim()){ const l2=load(); l2[+i].name=(DEFAULTS.find(d=>d.id===l2[+i].id)||{name:'Method'}).name; save(l2); draw(); } else toast('Branding methods saved'); });
    });
    mount.querySelectorAll('[data-bmdel]').forEach(b=>b.onclick=()=>{ const l2=load(), m=l2[+b.dataset.bmdel];
      if(!m||!confirm('Delete “'+m.name+'”?\n\nProducts already priced with it keep their prices.')) return; l2.splice(+b.dataset.bmdel,1); save(l2); draw(); toast('“'+m.name+'” deleted'); });
    const a=mount.querySelector('#bmAdd'); if(a) a.onclick=()=>{ adding=true; draw(); const n=mount.querySelector('#bmNewName'); if(n) n.focus(); };
    const no=mount.querySelector('#bmNewNo'); if(no) no.onclick=()=>{ adding=false; draw(); };
    const ok=mount.querySelector('#bmNewOk');
    if(ok){ const n=mount.querySelector('#bmNewName');
      const go=()=>{ const name=n.value.trim(), id=slug(name), er=mount.querySelector('#bmNewErr'), l2=load();
        if(!name){ er.textContent='Give the method a name'; n.focus(); return; }
        if(l2.some(m=>m.id===id||m.name.trim().toLowerCase()===name.toLowerCase())){ er.textContent='You already have a method with that name'; n.focus(); return; }
        const type=mount.querySelector('#bmNewType').value;
        l2.push({id,name,type,maxCol:type==='colour'?4:1,setupPerColour:type==='colour',stitchBase:5000,active:true,builtIn:false});
        save(l2); adding=false; draw(); toast('“'+name+'” added'); };
      ok.onclick=go; n.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }); }
  }
  (function(){ const st=document.createElement('style'); st.textContent=`
    .bm-wrap{overflow-x:auto;border:1px solid var(--line-soft);border-radius:12px;margin-top:12px;}
    .bm-tbl{width:100%;border-collapse:collapse;font-size:13.5px;min-width:720px;}
    .bm-tbl th{font-size:11.5px;font-weight:800;color:var(--ink-3);text-align:left;padding:9px 10px;background:var(--paper,#f4f3ef);}
    .bm-tbl td{padding:8px 10px;border-top:1px solid var(--line-soft);vertical-align:top;}
    .bm-tbl tr.off td{opacity:.55;}
    .bm-tbl input,.bm-tbl select,.bm-add input,.bm-add select{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:6px 9px;background:#fff;color:var(--ink);}
    .bm-tbl input:focus,.bm-tbl select:focus,.bm-add input:focus{outline:0;border-color:var(--periwinkle);}
    .bm-in{width:170px;} .bm-num{width:76px;}
    .bm-tbl small{display:block;font-size:11.5px;color:var(--ink-3);margin-top:4px;max-width:230px;line-height:1.4;}
    .bm-own{display:inline-block;margin-left:6px;font-size:10.5px;font-weight:800;background:var(--tint-green,#e3f4ec);color:#14664a;border-radius:6px;padding:2px 7px;}
    .bm-na{color:var(--ink-3);font-size:13px;line-height:32px;}
    .bm-chk{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:32px;cursor:pointer;}
    .bm-tbl .bm-chk input{width:auto;padding:0;}
    .bm-x{width:30px;height:30px;border:1.5px solid var(--line-soft);background:#fff;border-radius:8px;color:var(--ink-3);font-size:17px;cursor:pointer;}
    .bm-x:hover{border-color:#e8b4ae;color:#b3261e;}
    .bm-addbtn{margin-top:14px;font:inherit;font-size:13.5px;font-weight:700;color:var(--periwinkle-deep);background:none;border:0;padding:0;cursor:pointer;}
    .bm-add{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px;} .bm-add input{width:240px;}
    .bm-err{font-size:12.5px;color:#b3261e;}
    .bm-note{font-size:12.5px;color:var(--ink-3);margin:14px 0 0;}
  `; document.head.appendChild(st); })();
  // Merchsmith's standard set, for places that aren't one distributor's (Platform Admin's decorator price lists)
  const defaults=()=>DEFAULTS.map(m=>Object.assign({},m));
  return { list, get, save, TYPES, panel, defaults };
})();
