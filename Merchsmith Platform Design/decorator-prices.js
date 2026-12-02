/* ============================================================
   decorator-prices.js — branding-only suppliers' price lists (Nov 2026)
   Platform Admin › Suppliers › a Branding-only supplier › Branding prices.
   Only Platform Admin adds suppliers, so only Platform Admin edits these lists.
   Distributors will see them read-only, pair a decorator's services with a product
   (prices pre-fill; their tweaks are saved per distributor + product + decorator),
   and use them for customer-supplied goods. Built on the shared price table (price-table.js).

   A list: { currency, breaks:[q], services:[S], deliveryRules:[R],
             handling:{perUnit, perDelivery}, minCharge, leadDays, notes,   (colour change is per service: S.colourChange)
             updatedAt, by, log:[{at,by,t}] }      S and bands: see price-table.js
   Store: localStorage 'ms-decorator-prices' { [supplierId]: list }
   Delivery to the customer depends on the product it's paired with, so it's a RULE per country, not a fixed price:
     R: { country, mode, first, extra, cap, perCarton, pallet:{on,from,per,rate}, v:[] }
       carton  — cartons = qty ÷ units per carton (from the paired product's carton quantity; perCarton is the
                 fallback when the product has none). Cost = first carton + each extra carton, optionally capped.
                 Optional pallet: from N cartons, ship as pallets of P cartons at £ per pallet.
       product — use the paired product's own delivery costs (the blank supplier's), so there are two of the same.
       qty     — a fixed price per quantity column (as before).
       foc     — free of charge.
   There are always two deliveries on a decorated line — blank supplier → decorator (the product's delivery)
   and decorator → customer (this rule) — unless one is free.
   window.MSDECOR: get(id) · all() · save(id,list) · open(supplier) · drawerSection(supplier) · view(mount,id)
                   deliveryCost(id|list, country, qty, product) → {cost, cartons, pallets, basis} | null
   ============================================================ */
window.MSDECOR=window.MSDECOR||(function(){
  const KEY='ms-decorator-prices', SEEDK='ms-decorator-prices-seed2';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  const num=v=>v===''||v==null||isNaN(v)?null:+v;
  // a distributor's own supplier is priced with their own Branding methods; Merchsmith's with the standard set
  const own=s=>!!(s&&window.MSSUPOWN&&MSSUPOWN.isOwn(s));
  let forOwn=false;
  const methods=()=>forOwn&&window.MSBMETHODS?MSBMETHODS.list():window.MSBMETHODS&&MSBMETHODS.defaults?MSBMETHODS.defaults():[
    {id:'screenprint',name:'Screen print',type:'colour',maxCol:4,setupPerColour:true},{id:'pad',name:'Pad print',type:'colour',maxCol:2,setupPerColour:true},
    {id:'digital',name:'Digital print',type:'full'},{id:'dtf',name:'DTF transfer',type:'full'},{id:'transfer',name:'Transfer',type:'full'},
    {id:'sublimation',name:'Sublimation',type:'full'},{id:'embroidery',name:'Embroidery',type:'stitch',stitchBase:5000},{id:'laser',name:'Laser engraving',type:'single'},{id:'deboss',name:'Deboss',type:'single'}];
  const me=()=>{ try{ const s=JSON.parse(localStorage.getItem('ms-admin-session')||'null'); return (s&&(s.name||s.who))||'Merchsmith admin'; }catch(e){ return 'Merchsmith admin'; } };
  const newRule=c=>({country:c||'',mode:'carton',first:'',extra:'',cap:'',perCarton:'',pallet:{on:false,from:'',per:'',rate:''},v:[]});
  const blankList=()=>({currency:'GBP',breaks:[50,100,250,500,1000,2500],services:[],deliveryRules:[newRule('United Kingdom')],
    handling:{perUnit:'',perDelivery:''},minCharge:'',leadDays:'',notes:'',log:[]});

  // demo: PrintHouse Studio's list — screen print in two area bands, embroidery by stitches, DTF full colour
  (function seed(){ try{ if(localStorage.getItem(SEEDK)) return; const o=J(KEY,{});
    if(!o.printhouse||!o.printhouse.deliveryRules) o.printhouse={currency:'GBP',breaks:[50,100,250,500,1000,2500],
      services:[
        {id:'svc-ph-sp',method:'screenprint',name:'Textiles & bags',customName:'',perColour:true,fullColour:false,maxCol:4,stitchBase:5000,setup:'25',setupPerColour:true,
          bands:[{w:'100',h:'100',per:[0.85,0.62,0.45,0.36,0.30,0.27],stitchExtra:[]},{w:'280',h:'350',per:[1.10,0.82,0.60,0.48,0.40,0.36],stitchExtra:[]}]},
        {id:'svc-ph-em',method:'embroidery',name:'Left chest / caps',customName:'',perColour:true,fullColour:false,maxCol:1,stitchBase:5000,setup:'35',setupPerColour:false,
          bands:[{w:'100',h:'100',per:[2.60,2.20,1.95,1.75,1.60,1.50],stitchExtra:[0.30,0.26,0.24,0.22,0.20,0.19]}]},
        {id:'svc-ph-dtf',method:'dtf',name:'',customName:'',perColour:true,fullColour:false,maxCol:1,stitchBase:5000,setup:'15',setupPerColour:false,
          bands:[{w:'100',h:'100',per:[1.40,1.15,0.98,0.90,0.85,0.82],stitchExtra:[]},{w:'300',h:'400',per:[2.60,2.20,1.90,1.75,1.65,1.60],stitchExtra:[]}]}],
      deliveryRules:[{country:'United Kingdom',mode:'carton',first:'8.95',extra:'5',cap:'',perCarton:'25',pallet:{on:true,from:'12',per:'30',rate:'65'},v:[]},
        {country:'Ireland',mode:'product',first:'',extra:'',cap:'',perCarton:'',pallet:{on:false,from:'',per:'',rate:''},v:[]}],handling:{perUnit:'0.05',perDelivery:'8'},minCharge:'45',colourChange:'15',leadDays:'5',
      notes:'Goods in Mon–Fri. Overs of 3% recommended on textiles.',updatedAt:'2026-11-20T10:00:00Z',by:'Merchsmith admin',
      log:[{at:'2026-11-20T10:00:00Z',by:'Merchsmith admin',t:'Price list added'}]};
    P(KEY,o); localStorage.setItem(SEEDK,'1'); }catch(e){} })();

  const all=()=>J(KEY,{});
  // older lists held a fixed price per quantity column: keep them as 'qty' rules
  function migrate(L){
    if(L&&L.colourChange!=null&&L.colourChange!==''&&window.MSPTABLE){ (L.services||[]).forEach(S=>{ if(MSPTABLE.kindOf(S,methods())==='colour'&&(S.colourChange==null||S.colourChange==='')) S.colourChange=L.colourChange; }); }
    if(L) delete L.colourChange;
    if(L&&!L.deliveryRules){ L.deliveryRules=(L.delivery||[]).map(r=>Object.assign(newRule(r.country),{mode:'qty',v:(r.v||[]).slice()})); delete L.delivery; } return L; }
  const get=id=>migrate(all()[id]||null);
  const MODES=[['carton','Per carton'],['product','Same as the product’s delivery'],['qty','Fixed price by quantity'],['foc','Free of charge']];
  // the carton quantity on a product record (manual products: cartonQty; feeds may use other names)
  const unitsPerCarton=p=>{ if(!p) return null; const v=num(p.cartonQty!=null?p.cartonQty:p.carton!=null?p.carton:p.carton_qty!=null?p.carton_qty:p.unitsPerCarton!=null?p.unitsPerCarton:(p.logistics&&p.logistics.cartonQty)); return v>0?v:null; };
  function ruleCost(R,qty,product,breaks,productCost){
    qty=Math.max(1,+qty||1);
    if(R.mode==='foc') return {cost:0,basis:'Free of charge'};
    if(R.mode==='product'){ const c=typeof productCost==='function'?productCost(R.country,qty):null; return c==null?{cost:null,basis:'Same as the product’s delivery (not set on the product)'}:{cost:c,basis:'Same as the product’s delivery'}; }
    if(R.mode==='qty'){ let out=null,first=null; (breaks||[]).forEach((b,i)=>{ const x=num((R.v||[])[i]); if(x==null) return; if(first==null) first=x; if(qty>=b) out=x; }); const c=out!=null?out:first; return {cost:c,basis:'Fixed price for the quantity'}; }
    const upc=unitsPerCarton(product)||num(R.perCarton); if(!upc) return {cost:null,basis:'Units per carton unknown'};
    const cartons=Math.ceil(qty/upc), P=R.pallet||{};
    if(P.on&&num(P.from)&&num(P.per)&&num(P.rate)!=null&&cartons>=num(P.from)){ const pallets=Math.ceil(cartons/num(P.per)); return {cost:pallets*num(P.rate),cartons,pallets,upc,basis:`${cartons} cartons on ${pallets} pallet${pallets>1?'s':''}`}; }
    let c=(num(R.first)||0)+Math.max(0,cartons-1)*(num(R.extra)||0); const cap=num(R.cap); if(cap!=null&&c>cap) c=cap;
    return {cost:c,cartons,upc,basis:`${cartons} carton${cartons>1?'s':''} of ${upc}`};
  }
  function deliveryCost(idOrList,country,qty,product,productCost){ const L=typeof idOrList==='string'?get(idOrList):migrate(idOrList); if(!L) return null;
    const R=(L.deliveryRules||[]).find(r=>r.country===country); if(!R) return null; /* no rule for that country: the caller falls back */ return Object.assign({country:R.country},ruleCost(R,qty,product,L.breaks,productCost)); }
  function save(id,list){ const o=all(); o[id]=list; return P(KEY,o); }
  function ruleLine(R,cur){ const m=v=>money(v,cur);
    if(R.mode==='foc') return 'Free of charge'; if(R.mode==='product') return 'Same as the product’s delivery'; if(R.mode==='qty') return 'Fixed price by quantity';
    return [num(R.first)!=null?m(R.first)+' first carton':'', num(R.extra)!=null?'+ '+m(R.extra)+' each extra':'', num(R.cap)!=null?'max '+m(R.cap):'', R.pallet&&R.pallet.on&&num(R.pallet.from)?'pallet from '+R.pallet.from+' cartons at '+m(R.pallet.rate):''].filter(Boolean).join(' ')||'Per carton'; }
  const fmt=s=>{ const d=new Date(s); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const money=(n,c)=>window.MSPTABLE?MSPTABLE.money(n,c):'£'+(+n||0).toFixed(2);
  // lowest unit price in the service's first band at its largest quantity
  function fromPrice(S){ const v=((S.bands||[])[0]||{}).per||[]; const f=v.map(num).filter(x=>x!=null); return f.length?Math.min(...f):null; }

  /* ---------- drawer section (Platform Admin supplier record) ---------- */
  function drawerSection(s){
    if(!s||!(s.kind==='branding'||own(s)&&s.kind!=='product')) return '';
    forOwn=own(s); const L=get(s.id), M=methods();
    if(!L||!L.services.length) return `<details class="dwr-sec sd-subfold" open><summary><h4>Branding prices</h4><span class="sd-chev" aria-hidden="true"></span></summary>
      <p class="supnote" style="margin:0 0 10px">No branding prices yet. Add the services ${esc(s.name)} offers, with prices by quantity and print area. ${forOwn?'Your team pairs these with products. Only your team sees them.':'Distributors pair these with products.'}</p>
      <button class="btn sm" data-decoropen="${esc(s.id)}">Add branding prices</button></details>`;
    const rows=L.services.map(S=>{ const nm=MSPTABLE?MSPTABLE.nameOf(S,M):S.method, f=fromPrice(S), nb=(S.bands||[]).length;
      return `<div class="dp-svc"><div><b>${esc(nm)}${S.name?' · '+esc(S.name):''}</b><span>${nb>1?nb+' area bands':'1 area band'}${S.bands&&S.bands[nb-1]&&S.bands[nb-1].w?' · up to '+esc(S.bands[nb-1].w)+' × '+esc(S.bands[nb-1].h)+' mm':''}</span></div><b>${f!=null?'from '+money(f,L.currency):'—'}</b></div>`; }).join('');
    return `<details class="dwr-sec sd-subfold" open><summary><h4>Branding prices · ${L.services.length} service${L.services.length===1?'':'s'}</h4><span class="sd-chev" aria-hidden="true"></span></summary>
      <div class="dp-svcs">${rows}</div>
      <div class="kv" style="margin-top:10px">
        ${num(L.leadDays)!=null?`<span class="k">Lead time</span><span class="v">${esc(L.leadDays)} working days</span>`:''}
        ${num(L.handling&&L.handling.perUnit)!=null||num(L.handling&&L.handling.perDelivery)!=null?`<span class="k">Receiving blanks</span><span class="v">${[num(L.handling.perUnit)!=null?money(L.handling.perUnit,L.currency)+' per unit':'',num(L.handling.perDelivery)!=null?money(L.handling.perDelivery,L.currency)+' per delivery in':''].filter(Boolean).join(' + ')}</span>`:''}
        ${(L.deliveryRules||[]).length?`<span class="k">Delivery</span><span class="v">${L.deliveryRules.map(R=>esc(R.country)+': '+esc(ruleLine(R,L.currency))).join('<br>')}</span>`:''}
        ${num(L.minCharge)!=null?`<span class="k">Minimum job</span><span class="v">${money(L.minCharge,L.currency)}</span>`:''}
        ${L.updatedAt?`<span class="k">Last updated</span><span class="v">${fmt(L.updatedAt)}${L.by?' by '+esc(L.by):''}</span>`:''}
      </div>
      <button class="btn ghost sm" data-decoropen="${esc(s.id)}" style="margin-top:10px">Edit branding prices</button></details>`;
  }

  /* ---------- editor (full-screen modal) ---------- */
  let root=null, W=null, sup=null, dirty=false, T=null;
  function open(s){
    if(!window.MSPTABLE){ alert('Price table not loaded'); return; }
    sup=s; forOwn=own(s); const L=get(s.id); W=JSON.parse(JSON.stringify(L||blankList())); W.deliveryRules=W.deliveryRules||[]; W.handling=W.handling||{perUnit:'',perDelivery:''}; dirty=false;
    root=document.getElementById('decorModal'); if(!root){ root=document.createElement('div'); root.id='decorModal'; root.className='dcm-scrim'; document.body.appendChild(root); }
    const F=(k,label,o={})=>`<label class="dcm-f"><span>${label}</span><span class="dcm-in">${o.pre?`<em>${o.pre}</em>`:''}<input data-dk="${k}" inputmode="decimal" value="${esc(k.split('.').reduce((a,x)=>a==null?'':a[x],W))}" placeholder="${esc(o.ph||'')}">${o.suf?`<em>${o.suf}</em>`:''}</span>${o.hint?`<small>${o.hint}</small>`:''}</label>`;
    root.innerHTML=`<div class="dcm" role="dialog" aria-modal="true" aria-labelledby="dcmT">
      <div class="dcm-hd"><div><h2 id="dcmT">Branding prices · ${esc(s.name)}</h2>
        <p>The services ${esc(s.name)} offers and what they charge, by quantity and print area. ${forOwn?'This is your own supplier, so you keep this list and only your team sees it. Pair a service with a product and the prices pre-fill; change them for that product if you need to.':'Only Merchsmith edits this list. Distributors see it and pair a service with a product (prices pre-fill and they can adjust them for that product).'}</p></div>
        <button class="dcm-x" data-dcmclose aria-label="Close">×</button></div>
      <div class="dcm-body">
        <section class="dcm-card"><h3>Job charges</h3>
          <div class="dcm-grid">
            <label class="dcm-f"><span>Currency</span><select data-dk="currency">${['GBP','EUR','USD'].map(c=>`<option ${W.currency===c?'selected':''}>${c}</option>`).join('')}</select></label>
            ${F('leadDays','Lead time',{suf:'working days',hint:'From blanks received to dispatch'})}
            ${F('handling.perUnit','Receiving blanks, per unit',{pre:W.currency,hint:'Counting in and checking stock sent by the blank supplier'})}
            ${F('handling.perDelivery','Receiving blanks, per delivery',{pre:W.currency})}
            ${F('minCharge','Minimum job charge',{pre:W.currency,hint:'The least a job costs, whatever the quantity'})}
          </div>
          <label class="dcm-f"><span>Notes for distributors</span><input data-dk="notes" value="${esc(W.notes)}" placeholder="e.g. Goods in Mon–Fri; 3% overs recommended on textiles"></label>
        </section>
        <section class="dcm-card"><h3>Services and prices</h3><p class="dcm-sub">One service per way they brand. Add area bands where a bigger print costs more; at pairing, a position’s print area picks its band. For per-colour methods, enter the 1-colour price: more colours are worked out.</p>
          <div id="dcmTable"></div></section>
        <section class="dcm-card"><h3>Delivery to the customer</h3><p class="dcm-sub">What ${esc(s.name)} charges to send the finished goods on. It depends on the product they’re branding, so set a rule per country. Per carton uses the paired product’s units per carton (from its product data), so 100 hoodies at 25 a carton is 4 cartons. Getting the blanks to ${esc(s.name)} is the product’s own delivery, so a branded line always has two deliveries unless one is free.</p>
          <div id="dcmDel"></div></section>
        ${W.log&&W.log.length?`<section class="dcm-card"><h3>History</h3>${W.log.slice().reverse().slice(0,8).map(l=>`<div class="dcm-log"><b>${esc(l.t)}</b><span>${fmt(l.at)} · ${esc(l.by)}</span></div>`).join('')}</section>`:''}
      </div>
      <div class="dcm-ft"><span class="dcm-msg" id="dcmMsg"></span><button class="btn ghost" data-dcmclose>Cancel</button><button class="btn" data-dcmsave>Save price list</button></div>
    </div>`;
    T=MSPTABLE.create({mount:root.querySelector('#dcmTable'),state:W,methods:methods(),opts:{item:false,delivery:false,bands:true},onChange:()=>{ dirty=true; drawDel(); }});
    drawDel();
    root.querySelectorAll('[data-dk]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{ const ks=el.dataset.dk.split('.'); let o=W; ks.slice(0,-1).forEach(x=>o=o[x]); o[ks[ks.length-1]]=el.value; dirty=true;
      if(el.dataset.dk==='currency'){ T.draw(); drawDel(); root.querySelectorAll('.dcm-in em:first-child').forEach(e=>{ if(/^(GBP|EUR|USD)$/.test(e.textContent)) e.textContent=W.currency; }); } }));
    root.querySelectorAll('[data-dcmclose]').forEach(b=>b.onclick=()=>close());
    root.querySelector('[data-dcmsave]').onclick=doSave;
    root.onclick=e=>{ if(e.target===root) close(); };
    document.addEventListener('keydown',onKey);
    requestAnimationFrame(()=>root&&root.classList.add('open'));
  }
  let exUpc=25;
  // a per-carton rule's worked example; until the first-carton charge is in, show cartons only
  function exCells(R){ const ready=num(R.first)!=null;
    return (ready?'':'<p class="dl-exhint">Add the first-carton charge to see the costs.</p>')+W.breaks.map(q=>{ const r=ruleCost(R,q,{cartonQty:exUpc},W.breaks);
      return `<div class="dl-exc"><b>${(+q).toLocaleString('en-GB')}</b><span>${ready&&r.cost!=null?money(r.cost,W.currency):'—'}</span><small>${r.pallets?r.pallets+' pallet'+(r.pallets>1?'s':''):(r.cartons||'—')+' ctn'}</small></div>`; }).join(''); }
  function drawDel(){
    const host=root&&root.querySelector('#dcmDel'); if(!host) return;
    const cur=W.currency, used=W.deliveryRules.map(r=>r.country);
    const inp=(ri,k,v,o={})=>`<label class="dl-f"><span>${o.label}</span><span class="dcm-in">${o.pre?`<em>${esc(o.pre)}</em>`:''}<input data-dl="${ri}.${k}" inputmode="decimal" value="${esc(v==null?'':v)}" placeholder="${esc(o.ph||'')}">${o.suf?`<em>${esc(o.suf)}</em>`:''}</span></label>`;
    host.innerHTML=W.deliveryRules.map((R,ri)=>{ R.pallet=R.pallet||{on:false,from:'',per:'',rate:''};
      const ex=R.mode==='carton'?exCells(R):'';
      return `<div class="dl-rule">
        <div class="dl-top"><label class="dl-f"><span>Country</span><select data-dl="${ri}.country"><option value="">Choose a country…</option>${MSPTABLE.COUNTRIES.map(c=>`<option ${R.country===c?'selected':''} ${R.country!==c&&used.indexOf(c)>-1?'disabled':''}>${esc(c)}</option>`).join('')}</select></label>
          <label class="dl-f"><span>Charged</span><select data-dl="${ri}.mode">${MODES.map(([v,t])=>`<option value="${v}" ${R.mode===v?'selected':''}>${t}</option>`).join('')}</select></label>
          <button type="button" class="pt-x" data-dlrm="${ri}" title="Remove this country" aria-label="Remove ${esc(R.country||'this')} delivery">×</button></div>
        ${R.mode==='carton'?`<div class="dl-grid">
            ${inp(ri,'first',R.first,{label:'First carton',pre:cur})}${inp(ri,'extra',R.extra,{label:'Each extra carton',pre:cur})}
            ${inp(ri,'cap',R.cap,{label:'Most per delivery (optional)',pre:cur})}${inp(ri,'perCarton',R.perCarton,{label:'Units per carton if the product has none',suf:'units'})}</div>
          <label class="pt-chk dl-pal"><input type="checkbox" data-dl="${ri}.pallet.on" ${R.pallet.on?'checked':''}> Switch to pallets for big orders</label>
          ${R.pallet.on?`<div class="dl-grid">${inp(ri,'pallet.from',R.pallet.from,{label:'From',suf:'cartons'})}${inp(ri,'pallet.per',R.pallet.per,{label:'Cartons per pallet',suf:'cartons'})}${inp(ri,'pallet.rate',R.pallet.rate,{label:'Per pallet',pre:cur})}</div>`:''}
          <div class="dl-ex"><span class="dl-exl">Example at <input data-dlex value="${exUpc}" inputmode="numeric" aria-label="Example units per carton"> units per carton</span><div class="dl-exr">${ex}</div></div>`
        :R.mode==='qty'?`<div class="dl-qty">${W.breaks.map((q,i)=>`<label class="dl-f"><span>${(+q).toLocaleString('en-GB')}+</span><span class="dcm-in"><em>${esc(cur)}</em><input data-dlv="${ri}.${i}" inputmode="decimal" value="${esc(num((R.v||[])[i])==null?'':(+R.v[i]).toFixed(2))}" placeholder="—"></span></label>`).join('')}</div><p class="dl-note">The same whatever the product. Use Per carton if the size of the product matters.</p>`
        :R.mode==='product'?'<p class="dl-note">Uses the paired product’s own delivery costs for this country, so the customer pays the same delivery twice: blanks in, finished goods out.</p>'
        :'<p class="dl-note">No charge for delivery to this country.</p>'}
      </div>`; }).join('')+`<button type="button" class="pt-link" data-dladd>＋ Add delivery country</button>`;
    host.querySelectorAll('[data-dl]').forEach(el=>{ const ps=el.dataset.dl.split('.'), R=W.deliveryRules[+ps[0]], k=ps.slice(1);
      const structural=el.tagName==='SELECT'||el.type==='checkbox';
      el.addEventListener(structural?'change':'input',()=>{ let o=R; k.slice(0,-1).forEach(x=>o=o[x]); o[k[k.length-1]]=el.type==='checkbox'?el.checked:(structural?el.value:el.value.replace(/[^0-9.]/g,'')); dirty=true;
        if(structural) drawDel(); else upEx(+ps[0]); }); });
    host.querySelectorAll('[data-dlv]').forEach(el=>el.addEventListener('input',()=>{ const [ri,i]=el.dataset.dlv.split('.'); const R=W.deliveryRules[+ri]; R.v=R.v||[]; R.v[+i]=el.value.replace(/[^0-9.]/g,''); dirty=true; }));
    host.querySelectorAll('[data-dlrm]').forEach(b=>b.onclick=()=>{ W.deliveryRules.splice(+b.dataset.dlrm,1); dirty=true; drawDel(); });
    host.querySelectorAll('[data-dlex]').forEach(el=>el.addEventListener('change',()=>{ exUpc=Math.max(1,parseInt(el.value,10)||25); drawDel(); }));
    const add=host.querySelector('[data-dladd]'); if(add) add.onclick=()=>{ W.deliveryRules.push(newRule('')); dirty=true; drawDel(); };
  }
  // refresh one rule's worked example without redrawing (keeps focus)
  function upEx(ri){ const host=root&&root.querySelector('#dcmDel'); if(!host) return; const R=W.deliveryRules[ri]; if(!R||R.mode!=='carton') return;
    const row=host.querySelectorAll('.dl-rule')[ri]; const box=row&&row.querySelector('.dl-exr'); if(!box) return;
    box.innerHTML=exCells(R); }
  function onKey(e){ if(e.key==='Escape'&&!(e.target&&e.target.id==='ptQtyNew')) close(); }
  function close(force){ if(!root) return; if(!force&&dirty&&!confirm('Close without saving your changes?')) return;
    const r=root; root=null; r.classList.remove('open'); setTimeout(()=>r.remove(),180); document.removeEventListener('keydown',onKey); }
  function doSave(){
    const msg=t=>{ const m=root.querySelector('#dcmMsg'); m.textContent=t; };
    const qs=W.breaks.map(Number);
    if(qs.some(q=>!(q>0))) return msg('Every quantity column needs a quantity');
    if(new Set(qs).size!==qs.length) return msg('Two quantity columns have the same quantity');
    if(W.services.some(S=>S.method==='custom'&&!String(S.customName||'').trim())) return msg('Give each custom method a name');
    if(W.deliveryRules.some(r=>!r.country)) return msg('Choose a country for each delivery rule');
    if(W.deliveryRules.some(r=>r.mode==='carton'&&num(r.first)==null)) return msg('Add the first-carton charge for each per-carton rule');
    if(W.deliveryRules.some(r=>r.mode==='carton'&&r.pallet&&r.pallet.on&&!(num(r.pallet.from)&&num(r.pallet.per)&&num(r.pallet.rate)!=null))) return msg('Fill in from, cartons per pallet and price per pallet, or switch pallets off');
    const tidy=a=>W.breaks.map((b,i)=>num((a||[])[i]));
    W.breaks=qs; W.services.forEach(S=>{ S.bands=(S.bands||[]).map(b=>({w:num(b.w),h:num(b.h),per:tidy(b.per),stitchExtra:tidy(b.stitchExtra)}))
      .sort((a,c)=>((a.w||Infinity)*(a.h||Infinity))-((c.w||Infinity)*(c.h||Infinity))); });
    W.deliveryRules=W.deliveryRules.map(r=>Object.assign({},r,{v:tidy(r.v)}));
    const at=new Date().toISOString(), by=me(), had=!!get(sup.id);
    W.updatedAt=at; W.by=by; W.log=(W.log||[]).concat([{at,by,t:had?'Price list updated':'Price list added'}]).slice(-50);
    if(!save(sup.id,W)) return msg('Couldn’t save: browser storage is full');
    const s=sup; close(true);
    const t=document.getElementById('toast'); if(t){ t.textContent='Branding prices saved for '+s.name; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2400); }
    if(window.__openSupplier) window.__openSupplier(s.id); else document.dispatchEvent(new CustomEvent('msdecor-saved',{detail:{id:s.id}}));
  }

  /* ---------- read-only view (for distributors) ---------- */
  function view(mount,id){ const L=get(id); if(!mount) return;
    if(!L||!L.services.length){ mount.innerHTML='<p class="supnote">No branding prices yet.</p>'; return; }
    const t=document.createElement('div'); mount.innerHTML=''; mount.appendChild(t);
    MSPTABLE.create({mount:t,state:JSON.parse(JSON.stringify(L)),methods:methods(),opts:{readonly:true,delivery:false,bands:true}});
    if((L.deliveryRules||[]).length){ const d=document.createElement('div'); d.className='dl-ro'; d.innerHTML='<h4>Delivery to the customer</h4>'+L.deliveryRules.map(R=>`<div><b>${esc(R.country)}</b><span>${esc(ruleLine(R,L.currency))}</span></div>`).join(''); mount.appendChild(d); } }

  document.addEventListener('click',e=>{ const b=e.target.closest('[data-decoropen]'); if(!b) return; e.preventDefault(); e.stopPropagation();
    const id=b.dataset.decoropen, s=(window.__supplierById&&__supplierById(id))||((window.ORG_DATA||{}).suppliers||[]).find(x=>x.id===id)||{id,name:id,kind:'branding'}; open(s); },true);

  (function(){ const st=document.createElement('style'); st.textContent=`
    .dp-svcs{display:grid;gap:6px;}
    .dp-svc{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border:1px solid var(--line-soft);border-radius:10px;background:#fff;font-size:13px;}
    .dp-svc span{display:block;font-size:11.5px;color:var(--muted,#777);margin-top:2px;}
    .dcm-scrim{position:fixed;inset:0;background:rgba(22,24,28,.5);backdrop-filter:blur(3px);z-index:400;opacity:0;transition:opacity .18s;}
    .dcm-scrim.open{opacity:1;}
    .dcm{position:fixed;inset:24px;max-width:1240px;margin:0 auto;background:var(--paper,#f7f6f2);border-radius:18px;box-shadow:0 26px 70px rgba(20,22,45,.32);display:flex;flex-direction:column;overflow:hidden;}
    .dcm-hd{display:flex;gap:16px;align-items:flex-start;padding:20px 26px 16px;background:#fff;border-bottom:1px solid var(--line-soft);}
    .dcm-hd h2{font-family:var(--serif);font-weight:500;font-size:23px;margin:0 0 4px;}
    .dcm-hd p{margin:0;font-size:13px;color:var(--ink-2,#555);line-height:1.5;max-width:820px;}
    .dcm-x{margin-left:auto;width:32px;height:32px;border:0;background:none;font-size:24px;line-height:1;color:var(--ink-3,#888);cursor:pointer;}
    .dcm-body{flex:1;overflow-y:auto;padding:18px 26px 28px;}
    .dcm-card{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:16px 18px;margin-bottom:14px;}
    .dcm-card h3{font-size:14.5px;font-weight:800;margin:0 0 10px;}
    .dcm-sub{font-size:12.5px;color:var(--ink-3,#888);margin:-4px 0 12px;line-height:1.5;}
    .dcm-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
    .dcm-f{display:block;margin-bottom:10px;}
    .dcm-f>span:first-child{display:block;font-size:12.5px;font-weight:700;color:var(--ink-2,#555);margin-bottom:5px;}
    .dcm-f small{display:block;font-size:11.5px;color:var(--ink-3,#888);margin-top:4px;}
    .dcm-f input,.dcm-f select{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:8px 10px;background:#fff;}
    .dcm-in{display:flex;align-items:center;border:1.5px solid var(--line-soft);border-radius:10px;background:#fff;overflow:hidden;}
    .dcm-in input{border:0!important;border-radius:0;} .dcm-in em{font-style:normal;font-size:12px;font-weight:700;color:var(--ink-3,#888);padding:0 10px;white-space:nowrap;}
    .dcm-f input:focus,.dcm-f select:focus{outline:0;border-color:var(--periwinkle);} .dcm-in:focus-within{border-color:var(--periwinkle);}
    .dcm-log{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:5px 0;border-top:1px solid var(--line-soft);} .dcm-log span{color:var(--ink-3,#888);}
    .dcm-ft{display:flex;align-items:center;gap:10px;padding:14px 26px;background:#fff;border-top:1px solid var(--line-soft);}
    .dcm-msg{margin-right:auto;font-size:12.5px;font-weight:700;color:#b3261e;}
    .dl-rule{border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;margin-bottom:10px;background:#fcfcfe;}
    .dl-top{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;}
    .dl-top select{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:7px 9px;background:#fff;min-width:200px;}
    .dl-top .pt-x{margin-left:auto;}
    .dl-f{display:block;} .dl-f>span:first-child{display:block;font-size:11.5px;font-weight:700;color:var(--ink-3,#888);margin-bottom:4px;}
    .dl-f input{font:inherit;font-size:13.5px;padding:7px 9px;width:100%;box-sizing:border-box;}
    .dl-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px;}
    .dl-pal{margin-top:12px;}
    .dl-qty{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:12px;}
    .dl-note{font-size:12.5px;color:var(--ink-3,#888);margin:10px 0 0;}
    .dl-ex{margin-top:12px;background:#fff;border:1px dashed var(--line-soft);border-radius:10px;padding:9px 11px;}
    .dl-exl{font-size:12px;color:var(--ink-3,#888);} .dl-exl input{width:52px;font:inherit;font-size:12px;padding:3px 6px;border:1.5px solid var(--line-soft);border-radius:7px;margin:0 4px;}
    .dl-exr{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;}
    .dl-exhint{width:100%;margin:0;font-size:12px;color:#8a5a00;}
    .dl-exc{min-width:84px;border:1px solid var(--line-soft);border-radius:8px;padding:5px 8px;font-size:12px;}
    .dl-exc b{display:block;font-size:11px;color:var(--ink-3,#888);} .dl-exc span{display:block;font-weight:800;color:var(--ink);} .dl-exc small{color:var(--ink-3,#888);}
    .dl-ro{margin-top:12px;font-size:13px;} .dl-ro h4{margin:0 0 6px;font-size:13px;} .dl-ro div{display:flex;gap:10px;padding:4px 0;} .dl-ro span{color:var(--ink-2,#555);}
    @media (max-width:900px){ .dl-grid{grid-template-columns:1fr 1fr;} .dcm{inset:0;border-radius:0;} .dcm-grid{grid-template-columns:1fr;} }
  `; document.head.appendChild(st); })();

  return { get, all, save, open, drawerSection, view, deliveryCost, MODES };
})();
