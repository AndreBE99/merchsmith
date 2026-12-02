/* ============================================================
   dist-manual-product.js — "Add product manually" for the distributor's
   Product range (Store settings → Product range).

   A distributor can add a product that isn't in any supplier feed. It is
   private: only their store sees it, it is not shared with other
   distributors and it never enters the Merchsmith Recommended range.
   An Active product goes straight into their range; a Draft is saved but
   kept out of the store. The same form edits it later (from the preview
   pane), and the distributor can delete it.

   Data: MSCAT.saveOwnProduct / removeOwnProduct (localStorage 'ms-dist-own-products').
   Opened by: #srAddManual in dist-storerange.js → MSManualProduct.open(id?)
   ============================================================ */
window.MSManualProduct=(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=(n,cur)=>{ const sym={GBP:'£',EUR:'€',USD:'$'}[cur||'GBP']||''; return sym+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}); };
  const toast=m=>{ let el=document.getElementById('toast'); if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast'; document.body.appendChild(el);} el.textContent=m; el.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('on'),2600); };
  const METHOD_LBL={screenprint:'Screen print',pad:'Pad print',transfer:'Transfer',dtf:'DTF',embroidery:'Embroidery',laser:'Laser engraving',digital:'Digital print',deboss:'Deboss'};
  // the distributor's Branding methods setting (branding-methods.js) decides each method's name and pricing type
  const BM=id=>window.MSBMETHODS?MSBMETHODS.get(id):null;
  const mLbl=m=>{ const x=BM(m); return x?x.name:(METHOD_LBL[m]||m); };
  // a print method has colours; these brand in one go, so they have a single row
  const NOCOLOUR=['laser','embroidery','deboss','digital','dtf','transfer'];
  // how a method is priced: 'colour' (1-colour price × colours) · 'stitch' (embroidery: base + per extra 1,000 stitches) · 'single' (one row)
  const kindOf=d=>{ const m=typeof d==='string'?{method:d}:d;
    if(m.method==='custom') return m.fullColour?'single':(m.perColour?'colour':'single');
    const x=BM(m.method); if(x) return x.type==='stitch'?'stitch':x.type==='colour'?'colour':'single';
    if(m.method==='embroidery') return 'stitch';
    return NOCOLOUR.indexOf(m.method)<0?'colour':'single'; };
  // Full colour: no limit on colours (like a photograph), one price — set per method in Branding methods, or on a custom method
  const isFull=d=>d.method==='custom'?!!d.fullColour:!!(BM(d.method)&&BM(d.method).type==='full');
  const hasColours=d=>kindOf(d)==='colour';
  const decoName=d=>d.method==='custom'?(String(d.customName||'').trim()||'Custom method'):mLbl(d.method);
  const MAXCOL=20;
  const BREAKS=[50,100,250,500,1000,2500];
  const COUNTRIES=['United Kingdom','Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia','Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei','Bulgaria','Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo','Costa Rica','Côte d’Ivoire','Croatia','Cuba','Cyprus','Czechia','Democratic Republic of the Congo','Denmark','Djibouti','Dominica','Dominican Republic','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia','Fiji','Finland','France','Gabon','Gambia','Georgia','Germany','Ghana','Gibraltar','Greece','Grenada','Guatemala','Guernsey','Guinea','Guinea-Bissau','Guyana','Haiti','Honduras','Hong Kong','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Isle of Man','Israel','Italy','Jamaica','Japan','Jersey','Jordan','Kazakhstan','Kenya','Kiribati','Kosovo','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein','Lithuania','Luxembourg','Macao','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar','Namibia','Nauru','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway','Oman','Pakistan','Palau','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal','Puerto Rico','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia','Saint Vincent and the Grenadines','Samoa','San Marino','São Tomé and Príncipe','Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria','Taiwan','Tajikistan','Tanzania','Thailand','Timor-Leste','Togo','Tonga','Trinidad and Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu','Uganda','Ukraine','United Arab Emirates','United States','Uruguay','Uzbekistan','Vanuatu','Vatican City','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe'];
  const newDeco=m=>{ m=m||'screenprint'; const x=BM(m)||{};
    return {method:m,customName:'',perColour:true,fullColour:false,position:'',areaW:'',areaH:'',maxCol:hasColours(m)?(x.maxCol||4):1,per:[],
      stitchBase:x.stitchBase!=null?x.stitchBase:5000,stitchExtra:[],setup:'',setupPerColour:!!(hasColours(m)&&x.setupPerColour)}; };
  // a branding method as the shared price table holds it: area bands instead of one print area, plus a service name
  const toSvc=d=>({id:'svc-'+Math.random().toString(36).slice(2,9),method:d.method,customName:d.customName||'',name:d.svcName||'',perColour:d.perColour!==false,fullColour:!!d.fullColour,
    maxCol:+d.maxCol||1,stitchBase:d.stitchBase==null?5000:d.stitchBase,setup:d.setup==null?'':d.setup,setupPerColour:!!d.setupPerColour,position:d.position||'',
    bands:[{w:d.areaW==null?'':d.areaW,h:d.areaH==null?'':d.areaH,per:(d.per||[]).slice(),stitchExtra:(d.stitchExtra||[]).slice()}]});
  // the distributor's Branding methods, plus any hidden one already used on this product
  function distMethods(){ const l=window.MSBMETHODS?MSBMETHODS.list():[]; (F.services||[]).forEach(S=>{ if(S.method!=='custom'&&!l.some(m=>m.id===S.method)){ const x=window.MSBMETHODS&&MSBMETHODS.get(S.method); l.push(x||{id:S.method,name:mLbl(S.method),type:kindOf({method:S.method})==='colour'?'colour':kindOf({method:S.method})==='stitch'?'stitch':'single',maxCol:4}); } }); return l; }
  // branding-only suppliers (decorators) a distributor can pick; those without a price list are shown but can't be chosen
  function decorators(){ const D=window.ORG_DATA||{}; return (D.suppliers||[]).filter(s=>s.kind==='branding'||(window.MSSUPOWN&&MSSUPOWN.isOwn(s)&&s.kind==='both')).map(s=>({id:s.id,name:s.name,has:!!(window.MSDECOR&&MSDECOR.get(s.id)&&MSDECOR.get(s.id).services.length)})); }
  const blank=()=>({ supplier:'', status:'active', name:'', code:'', brand:'', blurb:'', images:[],
    ean:'', manufacturer:'', hs:'', desc:'', dept:'', cat:'', variants:[], material:'', weightGr:'',
    dim:{l:'',w:'',h:'',d:'',unit:'cm'}, currency:'GBP', moq:'',
    breaks:BREAKS.slice(), item:[], services:[], delivery:[{country:'United Kingdom',v:[]}], brandBy:'own', decorator:'', stock:'', lead:'', cartonQty:'', origin:'', certifications:'', eco:'', custom:[] });

  let F=null, editId=null, root=null;

  /* ---------- open / close ---------- */
  function open(id){
    editId=id||null;
    const p=id&&MSCAT.get(id);
    F=p?fromProduct(p):blank();
    if(!p){ const s=MSCAT.distSuppliers(); if(s.length===1) F.supplier=s[0]; }
    root=document.getElementById('mpModal');
    if(!root){ root=document.createElement('div'); root.id='mpModal'; root.className='mp-scrim'; document.body.appendChild(root); }
    draw();
    requestAnimationFrame(()=>root.classList.add('open'));
    document.addEventListener('keydown',onKey);
    root.onclick=e=>{ if(e.target===root) close(); };
  }
  function close(){ if(!root) return; root.classList.remove('open'); const r=root; root=null; setTimeout(()=>r.remove(),200); document.removeEventListener('keydown',onKey); }
  function onKey(e){ if(e.key==='Escape'&&!(e.target&&e.target.id==='ptQtyNew')&&!document.getElementById('pairModal')) close(); }

  function fromProduct(p){
    const f=blank();
    Object.keys(f).forEach(k=>{ if(p[k]!=null&&typeof f[k]!=='object') f[k]=p[k]; });
    f.images=(p.images||(p.image?[p.image]:[])).slice();
    f.variants=(p.variants||[]).map(v=>Object.assign({},v));
    f.dim=Object.assign(f.dim,p.dim||{});
    if(p.breaks&&p.breaks.length){ f.breaks=p.breaks.slice(); f.item=(p.item||[]).slice();
      f.services=p.services?JSON.parse(JSON.stringify(p.services)):(p.deco||[]).map(d=>toSvc(Object.assign(newDeco(d.method),d)));
      f.delivery=(p.delivery||[]).map(d=>({country:d.country,v:(d.v||[]).slice()})); }
    else {   // products saved before the price table: one unit cost per break, one run cost per method
      const pb=(p.priceBreaks||[]).slice().sort((a,b)=>a.qty-b.qty);
      if(pb.length){ f.breaks=pb.map(b=>+b.qty); f.item=pb.map(b=>+b.unit); }
      f.services=(p.deco||[]).map(d=>toSvc(Object.assign(newDeco(d.method),{setup:d.setup,per:f.breaks.map(()=>d.run===''||d.run==null?'':+d.run)}))); }
    f.brandBy=p.brandBy==='decorator'?'decorator':'own'; f.decorator=p.decorator||''; f._pairName=p.name;
    f.custom=(p.custom||[]).map(c=>Object.assign({},c));
    f.certifications=(p.certifications||[]).join(', ');
    f.status=p.status||'active';
    return f;
  }

  /* ---------- form ---------- */
  const inp=(k,label,o={})=>`<label class="mp-f ${o.cls||''}"><span>${label}${o.req?' <i>*</i>':''}</span>
      ${o.area?`<textarea data-k="${k}" rows="${o.rows||3}" placeholder="${esc(o.ph||'')}">${esc(get(k))}</textarea>`
      :`<span class="mp-in">${o.pre?`<em>${o.pre}</em>`:''}<input data-k="${k}" type="${o.type||'text'}" ${o.type==='number'?'min="0" step="any"':''} value="${esc(get(k))}" placeholder="${esc(o.ph||'')}">${o.suf?`<em>${o.suf}</em>`:''}</span>`}
      ${o.hint?`<small>${o.hint}</small>`:''}<b class="mp-err" data-err="${k}"></b></label>`;
  function get(k){ return k.split('.').reduce((o,x)=>o==null?'':o[x],F); }
  function set(k,v){ const ks=k.split('.'); let o=F; ks.slice(0,-1).forEach(x=>o=o[x]); o[ks[ks.length-1]]=v; }
  const sec=(title,body,o={})=>o.opt
    ? `<details class="mp-sec" ${o.openIf?'open':''}><summary><h3>${title}</h3><span class="mp-opt">Optional</span></summary>${o.sub?`<p class="mp-sub">${o.sub}</p>`:''}${body}</details>`
    : `<section class="mp-sec"><h3>${title}</h3>${o.sub?`<p class="mp-sub">${o.sub}</p>`:''}${body}</section>`;

  function formHTML(){
    const sups=MSCAT.distSuppliers();
    const cur=F.currency;
    return `
      <div class="mp-row2">
        <label class="mp-f"><span>Supplier <i>*</i></span>
          <select data-k="supplier"><option value="">Choose a supplier…</option>${(function(){ const o=x=>`<option ${F.supplier===x?'selected':''}>${esc(x)}</option>`, OWN=window.MSSUPOWN;
            if(!OWN) return sups.map(o).join(''); const a=sups.filter(x=>!OWN.isOwn(x)), b=sups.filter(x=>OWN.isOwn(x));
            return `<optgroup label="Merchsmith suppliers">${a.map(o).join('')}</optgroup>`+(b.length?`<optgroup label="${esc(OWN.short())} suppliers">${b.map(o).join('')}</optgroup>`:''); })()}</select>
          <small>The product will belong to this supplier. Only your approved suppliers are listed.</small><b class="mp-err" data-err="supplier"></b></label>
        <label class="mp-f"><span>Status</span>
          <select data-k="status"><option value="active" ${F.status==='active'?'selected':''}>Active</option><option value="draft" ${F.status==='draft'?'selected':''}>Draft</option></select>
          <small>Drafts aren’t visible in your store.</small></label>
      </div>

      ${sec('Basic details',`
        <div class="mp-row2">${inp('name','Product name',{req:1})}${inp('code','SKU',{req:1,ph:'e.g. TOTE-001'})}</div>
        ${inp('brand','Brand',{ph:'Brand shown under the product name'})}
        ${inp('blurb','Short description',{area:1,rows:2,ph:'One or two lines shown on the product card'})}`)}

      ${sec('Images & media',`
        <div class="mp-imgs">${F.images.map((src,i)=>`<div class="mp-img ${i===0?'main':''}"><img src="${esc(src)}" alt="" onerror="this.style.opacity=.2">
            ${i===0?'<span class="mp-main">Main</span>':`<button type="button" class="mp-mk" data-imain="${i}" title="Make main image">★</button>`}
            <button type="button" class="mp-x" data-irm="${i}" title="Remove image">×</button></div>`).join('')}
          <label class="mp-drop" id="mpDrop"><input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden id="mpFile">
            <b>Upload images</b><span>or drop them here</span></label></div>
        <div class="mp-link"><input id="mpImgLink" type="text" placeholder="https://… paste an image link"><button type="button" class="btn ghost sm" id="mpImgAdd">Add</button></div>`,
        {sub:'The first image is the main one. JPG, PNG or WebP, up to 15 MB, or paste image links.'})}

      ${sec('Categorisation',`
        <div class="mp-row2">
          <label class="mp-f"><span>Department</span><select data-k="dept"><option value="">Choose…</option>${MSCAT.depts().map(d=>`<option ${F.dept===d?'selected':''}>${esc(d)}</option>`).join('')}</select></label>
          ${inp('cat','Category',{ph:'e.g. Tote Bags'})}</div>`,
        {sub:'Where the product sits in your store’s navigation.'})}

      ${sec('Colours & sizes',`
        <div class="mp-tbl">${F.variants.length?`<div class="mp-th"><span>Colour</span><span>SKU</span><span>Stock</span><span></span></div>`:''}
          ${F.variants.map((v,i)=>`<div class="mp-tr">
            <input data-arr="variants.${i}.name" value="${esc(v.name)}" placeholder="e.g. Navy">
            <input data-arr="variants.${i}.sku" value="${esc(v.sku)}" placeholder="${esc((F.code||'SKU')+'-'+(v.name||'COLOUR').toUpperCase().replace(/\s+/g,''))}">
            <input data-arr="variants.${i}.stock" value="${esc(v.stock)}" type="number" min="0" placeholder="0">
            <button type="button" class="mp-x2" data-rm="variants.${i}" title="Remove colour">×</button></div>`).join('')}</div>
        <button type="button" class="mp-addrow" data-add="variants">＋ Add colour</button>`,
        {sub:'Each colour becomes its own variant, with its own SKU and stock. Leave the SKU empty to use &lt;product SKU&gt;-&lt;COLOUR&gt;.'})}

      ${sec('Material & physical',`
        <div class="mp-row2">${inp('material','Material',{ph:'e.g. rPET'})}${inp('weightGr','Weight',{type:'number',suf:'g'})}</div>
        <div class="mp-f"><span>Dimensions</span><small style="margin:0 0 6px">Length × width × height, or a diameter for round items.</small>
          <div class="mp-dims">${['l','w','h','d'].map(x=>`<span class="mp-in"><input data-k="dim.${x}" type="number" min="0" step="any" value="${esc(F.dim[x])}" placeholder="${{l:'Length',w:'Width',h:'Height',d:'Diameter'}[x]}"></span>`).join('')}
            <select data-k="dim.unit">${['mm','cm','m','in'].map(u=>`<option ${F.dim.unit===u?'selected':''}>${u}</option>`).join('')}</select></div></div>`)}

      ${sec('Prices',`
        <div class="mp-row2"><label class="mp-f"><span>Currency</span><select data-k="currency">${['GBP','EUR','USD'].map(c=>`<option ${cur===c?'selected':''}>${c}</option>`).join('')}</select></label>
          ${inp('moq','Minimum order quantity',{type:'number',hint:'Left blank, the first quantity column is used.'})}</div>
        <div class="mp-f"><span>Who brands this product?</span><div class="mp-seg" role="radiogroup" aria-label="Who brands this product">
          <label class="${F.brandBy==='own'?'on':''}"><input type="radio" name="mpBrandBy" value="own" ${F.brandBy==='own'?'checked':''}> We price the branding ourselves</label>
          <label class="${F.brandBy==='decorator'?'on':''}"><input type="radio" name="mpBrandBy" value="decorator" ${F.brandBy==='decorator'?'checked':''}> A branding-only supplier</label></div></div>
        ${F.brandBy==='decorator'?decoPanelHTML():''}
        <div id="mpPtable"></div>
        <b class="mp-err" data-err="prices"></b>
        ${window.MSBMETHODS&&F.brandBy==='own'?'<a class="mp-addrow quiet" href="#tab=brandmethods" data-bmlink>Edit branding methods</a>':''}`,
        {sub:F.brandBy==='decorator'?'Your cost of the plain product and its delivery, by quantity. The branding and its delivery come from the branding-only supplier. Your markup rules (Markup &amp; pricing) set the sell price customers see.':'Your cost prices per unit, by quantity. Your markup rules (Markup &amp; pricing) set the sell price customers see. For each branding service, add area bands where a bigger print costs more, and enter the 1-colour price: rows for more colours are worked out for you.'})}

      ${sec('Stock & availability',`<div class="mp-row2">${inp('stock','Stock on hand',{type:'number',hint:'Total across colours, if you don’t track stock per colour.'})}${inp('lead','Lead time',{type:'number',suf:'days'})}</div>`)}

      ${sec('Identity & codes',`<div class="mp-row2">${inp('ean','EAN / barcode')}${inp('manufacturer','Manufacturer')}</div>${inp('hs','HS code',{ph:'Commodity code for shipping'})}`,{opt:1,openIf:F.ean||F.manufacturer||F.hs})}
      ${sec('Description',inp('desc','Full description',{area:1,rows:5,ph:'Marketing copy shown on the product page'}),{opt:1,openIf:F.desc})}
      ${sec('Logistics & packaging',`<div class="mp-row2">${inp('cartonQty','Carton quantity',{type:'number'})}${inp('origin','Country of origin')}</div>`,{opt:1,openIf:F.cartonQty||F.origin})}
      ${sec('Sustainability & compliance',`${inp('certifications','Certifications',{ph:'e.g. GRS, OEKO-TEX, FSC — separate with commas'})}${inp('eco','Eco credentials',{area:1,rows:2})}`,{opt:1,openIf:F.certifications||F.eco})}

      ${sec('Custom fields',`
        <div class="mp-tbl cf">${F.custom.map((c,i)=>`<div class="mp-tr">
            <input data-arr="custom.${i}.label" value="${esc(c.label)}" placeholder="Field name">
            <input data-arr="custom.${i}.value" value="${esc(c.value)}" placeholder="Value">
            <button type="button" class="mp-x2" data-rm="custom.${i}" title="Remove field">×</button></div>`).join('')}</div>
        <button type="button" class="mp-addrow" data-add="custom">＋ Add custom field</button>`,
        {sub:'Anything else about this product. Saved as product attributes.'})}`;
  }

  const num=v=>v===''||v==null||isNaN(v)?null:+v;
  /* ---------- branding by a branding-only supplier ---------- */
  function decoPanelHTML(){ const D=decorators(), cur=D.find(x=>x.name===F.decorator);
    const sm=cur&&window.MSPAIR&&F.name.trim()?MSPAIR.summary(F._pairName||F.name.trim(),cur.name):null;
    return `<div class="mp-deco">
      <label class="mp-f"><span>Branding-only supplier</span><select data-k="decorator"><option value="">Choose a supplier…</option>${(function(){ const o=x=>`<option value="${esc(x.name)}" ${F.decorator===x.name?'selected':''} ${x.has?'':'disabled'}>${esc(x.name)}${x.has?'':' (no branding prices yet)'}</option>`, OWN=window.MSSUPOWN;
            if(!OWN) return D.map(o).join(''); const a=D.filter(x=>!OWN.isOwn(x.name)), b=D.filter(x=>OWN.isOwn(x.name));
            return `<optgroup label="Merchsmith suppliers">${a.map(o).join('')}</optgroup>`+(b.length?`<optgroup label="${esc(OWN.short())} suppliers">${b.map(o).join('')}</optgroup>`:''); })()}</select>
        <small>Their branding prices are kept by Merchsmith. Pair one or more of their services with this product, then change any price for this product if you need to.</small></label>
      ${cur?`<div class="mp-decosum"><span>${esc(sm?sm.text:'Name the product first, then set up its branding prices.')}</span>
        <button type="button" class="btn ${sm&&sm.state==='set'?'ghost ':''}sm" data-pair ${F.name.trim()?'':'disabled'}>${sm&&sm.state==='set'?'Edit branding prices':'Set up branding prices'}</button></div>`:''}
    </div>`; }
  function openPair(){ const nm=String(F.name).trim(); if(!nm||!F.decorator||!window.MSPAIR) return;
    if(F._pairName&&F._pairName!==nm) movePair(F._pairName,nm);
    F._pairName=nm; MSPAIR.open({name:nm,carton:num(F.cartonQty)},F.decorator,()=>draw()); }
  // keep a pairing (and the two-supplier link) with the product when it's renamed
  function movePair(from,to){ if(!from||!to||from===to) return;
    [['ms-decor-pair',o=>o.mojo],['ms-two-prod',o=>o]].forEach(([k,sub])=>{ try{ const o=JSON.parse(localStorage.getItem(k)||'null'); if(!o) return; const t=sub(o); if(!t||!t[from]) return; t[to]=t[from]; delete t[from]; localStorage.setItem(k,JSON.stringify(o)); }catch(e){} }); }

  /* ---------- live preview ---------- */
  function previewHTML(){
    const pb=cleanBreaks(), from=pb.length?Math.min(...pb.map(b=>b.unit)):0;
    const deco=F.brandBy==='decorator'?(window.MSPAIR&&F.decorator&&F.name.trim()?MSPAIR.info(F._pairName||F.name.trim(),F.decorator).map(x=>esc(x.label)+(x.position?' ('+esc(x.position)+')':'')+' · '+esc(F.decorator)):[])
      :(F.services||[]).map(S=>esc(window.MSPTABLE?MSPTABLE.nameOf(S,distMethods()):S.method)+(S.name?' · '+esc(S.name):'')+(S.position?' ('+esc(S.position)+')':''));
    const cols=F.variants.map(v=>v.name).filter(Boolean);
    const dims=dimStr();
    const row=(k,v)=>`<div class="mp-pkv"><span>${k}</span><b>${v||'<i>Not supplied</i>'}</b></div>`;
    return `<div class="mp-plbl">Preview · product page</div>
      <div class="mp-pimg">${F.images[0]?`<img src="${esc(F.images[0])}" alt="">`:'<span>No image yet</span>'}</div>
      ${F.images.length>1?`<div class="mp-pthumbs">${F.images.slice(1,5).map(s=>`<img src="${esc(s)}" alt="">`).join('')}</div>`:''}
      ${F.brand?`<div class="mp-pbrand">${esc(F.brand)}</div>`:''}
      <h3 class="mp-pname">${esc(F.name)||'Product name'}</h3>
      <div class="mp-psku">SKU: ${esc(F.code)||'Not supplied'}${F.status==='draft'?' · <span class="mp-draft">Draft</span>':''}</div>
      ${F.blurb?`<p class="mp-pblurb">${esc(F.blurb)}</p>`:''}
      <div class="mp-pgrp"><h4>Product info</h4>
        ${row('Colours',cols.length?cols.map(c=>`<span class="mp-chip">${esc(c)}</span>`).join(' '):'')}
        ${row('Dimensions',esc(dims))}${row('Material',esc(F.material))}</div>
      <div class="mp-pgrp"><h4>Branding</h4>${row('Methods',deco.join(', '))}</div>
      <div class="mp-pgrp"><h4>Price &amp; lead time</h4>
        ${row('Cost from',from?gbp(from,F.currency)+' / unit':'')}
        ${row('Minimum order',F.moq?Number(F.moq).toLocaleString():(pb[0]?pb[0].qty.toLocaleString():''))}
        ${row('Lead time',F.lead?F.lead+' days':'')}</div>
      <p class="mp-pnote">Only your store sees this product. It isn’t shared with other distributors.</p>`;
  }
  const dimStr=()=>{ const d=F.dim; if(d.d) return `Ø ${d.d}${d.h?' × '+d.h:''} ${d.unit}`;
    const p=[d.l,d.w,d.h].filter(Boolean); return p.length?p.join(' × ')+' '+d.unit:''; };
  const cleanBreaks=()=>F.breaks.map((q,i)=>({qty:+q,unit:num(F.item[i])})).filter(b=>b.qty>0&&b.unit!=null).sort((a,b)=>a.qty-b.qty);

  /* ---------- draw + wire ---------- */
  let drawing=false;
  function draw(){
    if(drawing||!root) return;
    // commit the focused field first: replacing it mid-edit would fire its change during the rebuild
    drawing=true; try{ const ae=document.activeElement; if(ae&&root.contains(ae)&&ae.blur) ae.blur(); } finally{ drawing=false; }
    drawing=true; try{ drawInner(); } finally{ drawing=false; }
  }
  function drawInner(){
    const scroll=root.querySelector('.mp-form')?root.querySelector('.mp-form').scrollTop:0;
    const p=editId&&MSCAT.get(editId);
    root.innerHTML=`<div class="mp-modal" role="dialog" aria-modal="true" aria-labelledby="mpTitle">
      <div class="mp-hd"><div><h2 id="mpTitle">${editId?'Edit your product':'Add a product manually'}</h2>
        <p>Only your store sees this product. It isn’t shared with other distributors. ${F.status==='draft'?'As a Draft, it stays out of your store until you make it Active.':'It goes straight into your product range.'}</p></div>
        <button class="mp-close" data-close title="Close">×</button></div>
      <div class="mp-body"><div class="mp-form">${formHTML()}</div><aside class="mp-prev" id="mpPrev">${previewHTML()}</aside></div>
      <div class="mp-ft">${editId?'<button class="btn ghost danger" data-del>Delete product</button>':''}<span class="mp-ftmsg" id="mpMsg"></span>
        <button class="btn ghost" data-close>Cancel</button><button class="btn" data-save>${editId?'Save changes':(F.status==='draft'?'Save draft':'Create product')}</button></div>
    </div>`;
    const fm=root.querySelector('.mp-form'); fm.scrollTop=scroll;
    root.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    // simple fields
    root.querySelectorAll('[data-k]').forEach(el=>{
      const ev=el.tagName==='SELECT'?'change':'input';
      el.addEventListener(ev,()=>{ set(el.dataset.k,el.value); clearErr(el.dataset.k);
        if(el.dataset.k==='status'||el.dataset.k==='currency'||el.dataset.k==='decorator') return draw();
        upPrev(); });
    });
    // repeating rows
    root.querySelectorAll('[data-arr]').forEach(el=>{
      el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{ const [a,i,k]=el.dataset.arr.split('.'); F[a][+i][k]=el.value; clearErr(a); upPrev(); });
    });
    { const bl=root.querySelector('[data-bmlink]'); if(bl) bl.addEventListener('click',()=>close()); }
    root.querySelectorAll('input[name="mpBrandBy"]').forEach(r=>r.addEventListener('change',()=>{ F.brandBy=r.value; clearErr('prices'); draw(); }));
    { const pb=root.querySelector('[data-pair]'); if(pb) pb.onclick=openPair; }
    // the shared price table (price-table.js): Unbranded, branding services with area bands (when we price it ourselves), delivery
    { const host=root.querySelector('#mpPtable'); if(host&&window.MSPTABLE) MSPTABLE.create({mount:host,state:F,methods:distMethods(),
        opts:{item:true,delivery:true,bands:true,position:true,services:F.brandBy!=='decorator'},onChange:()=>{ clearErr('prices'); upPrev(); }}); }
    root.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ const a=b.dataset.add;
      F[a].push(a==='variants'?{name:'',sku:'',stock:''}:{label:'',value:''});
      draw(); const rows=root.querySelectorAll(`[data-arr^="${a}.${F[a].length-1}."]`); if(rows[0]) rows[0].focus(); });
    root.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ const [a,i]=b.dataset.rm.split('.'); F[a].splice(+i,1); draw(); });
    // images
    root.querySelectorAll('[data-irm]').forEach(b=>b.onclick=()=>{ F.images.splice(+b.dataset.irm,1); draw(); });
    root.querySelectorAll('[data-imain]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.imain; F.images.unshift(F.images.splice(i,1)[0]); draw(); });
    const file=root.querySelector('#mpFile'), drop=root.querySelector('#mpDrop');
    file.onchange=()=>addFiles(file.files);
    drop.addEventListener('dragover',e=>{ e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
    drop.addEventListener('drop',e=>{ e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); });
    const link=root.querySelector('#mpImgLink');
    const addLink=()=>{ const v=link.value.trim(); if(!/^https?:\/\/\S+$/i.test(v)){ msg('Paste a full image link starting https://'); return; } F.images.push(v); draw(); };
    root.querySelector('#mpImgAdd').onclick=addLink;
    link.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); addLink(); } });
    // footer
    root.querySelector('[data-save]').onclick=save;
    const del=root.querySelector('[data-del]'); if(del) del.onclick=()=>{
      if(!confirm(`Delete “${p?p.name:'this product'}”?\n\nIt is removed from your range and your store straight away. This cannot be undone.`)) return;
      if(MSCAT.distInRange(editId)) MSCAT.distToggle(editId);
      MSCAT.removeOwnProduct(editId); if(p) dropPrices(p.name); close(); refreshRange(); toast(`“${p?p.name:'Product'}” deleted`); };
  }
  function upPrev(){ const pv=root&&root.querySelector('#mpPrev'); if(pv) pv.innerHTML=previewHTML(); }
  function msg(t){ const m=root&&root.querySelector('#mpMsg'); if(m){ m.textContent=t; clearTimeout(msg._t); msg._t=setTimeout(()=>{ if(m) m.textContent=''; },4000); } }
  function clearErr(k){ const e=root&&root.querySelector(`[data-err="${k}"]`); if(e) e.textContent=''; }

  // uploads are downscaled to 1000px JPEG so they fit in the prototype's browser storage
  function addFiles(list){
    const files=[...(list||[])].filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type));
    const big=files.filter(f=>f.size>15*1024*1024); if(big.length) msg(`${big.length} image${big.length===1?' is':'s are'} over 15 MB and ${big.length===1?'was':'were'} skipped`);
    const ok=files.filter(f=>f.size<=15*1024*1024); if(!ok.length) return;
    let left=ok.length;
    ok.forEach(f=>{ const r=new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{
        const s=Math.min(1,1000/Math.max(im.width,im.height)); const c=document.createElement('canvas');
        c.width=Math.round(im.width*s); c.height=Math.round(im.height*s);
        const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
        F.images.push(c.toDataURL('image/jpeg',.82)); if(--left===0&&root) draw(); };
      im.onerror=()=>{ if(--left===0&&root) draw(); }; im.src=r.result; }; r.readAsDataURL(f); });
  }

  /* ---------- save ---------- */
  function validate(){
    const err={};
    if(!F.supplier) err.supplier='Choose the supplier';
    if(!String(F.name).trim()) err.name='Give the product a name';
    const sku=String(F.code).trim();
    if(!sku) err.code='Add a SKU';
    else if(MSCAT.all().concat(MSCAT.ownProducts()).some(p=>p.id!==editId&&String(p.code||'').toLowerCase()===sku.toLowerCase())) err.code='Another product already uses this SKU';
    const qs=F.breaks.map(Number);
    if(qs.some(q=>!(q>0))) err.prices='Every quantity column needs a quantity';
    else if(new Set(qs).size!==qs.length) err.prices='Two quantity columns have the same quantity';
    else if(F.delivery.some(r=>!String(r.country).trim()&&r.v.some(v=>num(v)!=null))) err.prices='Give each delivery row a country';
    else if(F.brandBy==='own'&&F.services.some(S=>S.method==='custom'&&!String(S.customName||'').trim())) err.prices='Give each custom branding method a name';
    else if(F.brandBy==='decorator'&&!F.decorator) err.prices='Choose the branding-only supplier, or price the branding yourselves';
    root.querySelectorAll('[data-err]').forEach(e=>e.textContent=err[e.dataset.err]||'');
    const first=Object.keys(err)[0];
    if(first){ const el=root.querySelector(`[data-k="${first}"]`)||root.querySelector(`[data-err="${first}"]`); if(el) el.scrollIntoView({block:'center',behavior:'smooth'}); }
    return !first;
  }
  function toProduct(){
    const pb=cleanBreaks(), code=String(F.code).trim();
    const variants=F.variants.filter(v=>String(v.name).trim()).map(v=>({ name:String(v.name).trim(),
      sku:String(v.sku||'').trim()||code+'-'+String(v.name).trim().toUpperCase().replace(/\s+/g,''), stock:v.stock===''?'':+v.stock }));
    const stockTotal=F.stock!==''?+F.stock:(variants.some(v=>v.stock!=='')?variants.reduce((n,v)=>n+(+v.stock||0),0):'');
    return { id:editId||('own-'+Date.now().toString(36)), own:true, status:F.status,
      supplier:F.supplier, name:String(F.name).trim(), code, brand:String(F.brand).trim(), blurb:String(F.blurb).trim(), desc:String(F.desc).trim(),
      images:F.images.slice(), image:F.images[0]||'',
      dept:F.dept||'Lifestyle', cat:String(F.cat).trim(),
      variants, colours:variants.map(v=>v.name),
      material:String(F.material).trim(), weightGr:F.weightGr===''?'':+F.weightGr, dim:Object.assign({},F.dim), dimensions:dimStr(),
      currency:F.currency, breaks:F.breaks.map(Number), item:F.breaks.map((b,i)=>num(F.item[i])),
      priceBreaks:pb, priceFrom:pb.length?Math.min(...pb.map(b=>b.unit)):0, moq:F.moq===''?(+F.breaks[0]||''):+F.moq,
      brandBy:F.brandBy, decorator:F.brandBy==='decorator'?F.decorator:'',
      services:F.brandBy==='own'?F.services.map(S=>{ const M=distMethods(), kind=MSPTABLE.kindOf(S,M), full=MSPTABLE.isFull(S,M);
        return Object.assign(JSON.parse(JSON.stringify(S)),{label:MSPTABLE.nameOf(S,M),pricing:kind,fullColour:full,
          maxCol:kind==='stitch'||full?1:Math.max(1,Math.min(MAXCOL,+S.maxCol||1)),setup:num(S.setup),setupPerColour:!!(kind==='colour'&&S.setupPerColour),
          bands:(S.bands||[]).map(b=>({w:num(b.w),h:num(b.h),per:F.breaks.map((q,i)=>num((b.per||[])[i])),stitchExtra:F.breaks.map((q,i)=>num((b.stitchExtra||[])[i]))}))
            .sort((a,c)=>((a.w||Infinity)*(a.h||Infinity))-((c.w||Infinity)*(c.h||Infinity)))}); }):[],
      methods:F.brandBy==='own'?F.services.map(S=>S.method==='custom'?mk(S.customName):S.method).filter((m,i,a)=>m&&a.indexOf(m)===i)
        :(window.MSPAIR&&F.decorator?MSPAIR.info(String(F.name).trim(),F.decorator).map(x=>x.key).filter((m,i,a)=>a.indexOf(m)===i):[]),
      delivery:F.delivery.filter(r=>String(r.country).trim()).map(r=>({country:String(r.country).trim(),v:F.breaks.map((b,i)=>num(r.v[i]))})),
      stock:stockTotal, lead:F.lead===''?'':+F.lead,
      ean:String(F.ean).trim(), manufacturer:String(F.manufacturer).trim(), hs:String(F.hs).trim(),
      cartonQty:F.cartonQty===''?'':+F.cartonQty, origin:String(F.origin).trim(),
      certifications:String(F.certifications).split(',').map(s=>s.trim()).filter(Boolean), eco:String(F.eco).trim(),
      custom:F.custom.filter(c=>String(c.label).trim()).map(c=>({label:String(c.label).trim(),value:String(c.value).trim()})) };
  }
  function save(){
    if(!validate()) return;
    const oldName=editId&&MSCAT.get(editId)?MSCAT.get(editId).name:'', nm=String(F.name).trim();
    if(F._pairName&&F._pairName!==nm) movePair(F._pairName,nm); else if(oldName&&oldName!==nm) movePair(oldName,nm);
    const rec=MSCAT.saveOwnProduct(toProduct());
    if(!rec){ msg('Couldn’t save. Browser storage is full; try fewer or smaller images.'); return; }
    syncPrices(rec,oldName);
    // branded by a branding-only supplier: link it as a two-supplier product (blank from its supplier, branding from the decorator)
    if(window.MSTWO&&MSTWO.setProd){ if(rec.brandBy==='decorator'){ const L=window.MSDECOR&&MSDECOR.get(window.MSPAIR?MSPAIR.decoId(rec.decorator):'');
        MSTWO.setProd(rec.name,{blank:rec.supplier,brand:rec.decorator,overs:0,transit:1,blankLead:+rec.lead||1});   /* decorator lead comes from the decorator (MSTWO.decoLead) */ }
      else if(MSTWO.get(rec.name,'__store__')) MSTWO.setProd(rec.name,{off:true}); }
    // an Active product sits in the range; a Draft stays out of the store
    const inR=MSCAT.distInRange(rec.id);
    if(rec.status==='active'&&!inR){ if(MSCAT.distConfig().mode==='curated') MSCAT.setDistMode('edited'); MSCAT.distToggle(rec.id); }
    if(rec.status==='draft'&&inR) MSCAT.distToggle(rec.id);
    if(window.MSNOTES) try{ MSNOTES.log(rec.id,'dist',editId?'edited your product':'added it manually'); }catch(e){}
    const was=editId; close(); refreshRange();
    toast(was?`“${rec.name}” saved`:rec.status==='draft'?`“${rec.name}” saved as a draft (not in your store yet)`:`“${rec.name}” added to your range`);
  }
  /* Shared with the product page: the same table as Store › product › Price matrix › Your prices
     (dist-prices.js, 'ms-dist-prices', keyed by product name). A hand-added product has no import,
     so every row is Mine. Setup per colour is kept on the row as perColour. */
  const PKEY='ms-dist-prices';
  const pAll=()=>{ try{ return JSON.parse(localStorage.getItem(PKEY)||'{}')||{}; }catch(e){ return {}; } };
  const pPut=o=>{ try{ localStorage.setItem(PKEY,JSON.stringify(o)); }catch(e){} };
  // same keys as MSDPRICE.mkey (dist-prices.js isn't loaded on this page)
  const mk=m=>{ if(window.MSDPRICE&&MSDPRICE.mkey) return MSDPRICE.mkey(m); let s=String(m||'').toLowerCase();
    if(/screen/.test(s)) return 'screenprint'; if(/pad/.test(s)) return 'pad'; if(/laser|engrav/.test(s)) return 'laser'; if(/embroid/.test(s)) return 'embroidery';
    if(/dtf/.test(s)) return 'dtf'; if(/transfer/.test(s)) return 'transfer'; return s.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); };
  function syncPrices(rec,oldName){
    const o=pAll(), k=String(rec.name).trim().toLowerCase();
    if(oldName&&oldName.trim().toLowerCase()!==k) delete o[oldName.trim().toLowerCase()];
    const rows={}, mine=v=>({v,use:'mine'});
    rows.item=mine(rec.item);
    // the product page's table has no area bands: it takes each service's first (smallest) band
    (rec.services||[]).forEach(S=>{ const key=mk(S.method==='custom'?S.customName:S.method), times=S.pricing==='colour'?S.maxCol:1, b=(S.bands||[])[0]||{per:[],stitchExtra:[]}, d={per:b.per,stitchExtra:b.stitchExtra,setup:S.setup,setupPerColour:S.setupPerColour};
      for(let c=1;c<=times;c++) rows['deco|'+key+'|'+c]=mine(d.per.map(v=>v==null?null:Math.round(v*c*100)/100));
      if(S.pricing==='single'&&S.maxCol>1) for(let c=2;c<=S.maxCol;c++) rows['deco|'+key+'|'+c]=mine(d.per.slice());   // one price, any colours
      if(S.pricing==='stitch') rows['stitch|'+key]=Object.assign(mine(d.stitchExtra),{base:S.stitchBase});
      if(d.setup!=null) rows['setup|'+key]=Object.assign(mine(rec.breaks.map(()=>d.setup)),{perColour:d.setupPerColour}); });
    rec.delivery.forEach(r=>{ rows['del|'+r.country]=mine(r.v); });
    const at=new Date().toISOString(), by=(((window.MSID&&MSID.get&&MSID.get())||{}).who)||'Jess Doyle', prev=o[k]||{};
    o[k]={name:rec.name,breaks:rec.breaks.slice(),rows,src:Object.assign({supplier:rec.supplier,contact:'',given:at.slice(0,10)},prev.src||{},{supplier:rec.supplier}),
      by,at,manual:true,log:(prev.log||[]).concat([{by,at,t:(prev.at?'Updated':'Added')+' prices on the product (added by hand)'}]).slice(-30)};
    pPut(o);
  }
  function dropPrices(name){ const o=pAll(); delete o[String(name||'').trim().toLowerCase()]; pPut(o); }
  function refreshRange(){ if(window.MSDistRange&&MSDistRange.render) MSDistRange.render(); }

  /* ---------- styles ---------- */
  (function(){ const st=document.createElement('style'); st.textContent=`
    .mp-scrim{position:fixed;inset:0;background:rgba(22,24,28,.5);backdrop-filter:blur(3px);z-index:220;opacity:0;transition:opacity .2s;}
    .mp-scrim.open{opacity:1;}
    .mp-modal{position:fixed;top:50%;left:50%;transform:translate(-50%,-48%);width:min(1120px,calc(100vw - 32px));height:min(880px,calc(100vh - 40px));
      background:var(--paper,#f7f6f2);border-radius:18px;box-shadow:0 26px 70px rgba(20,22,45,.32);display:flex;flex-direction:column;overflow:hidden;transition:transform .2s;}
    .mp-scrim.open .mp-modal{transform:translate(-50%,-50%);}
    .mp-hd{display:flex;gap:16px;align-items:flex-start;padding:20px 26px 16px;background:#fff;border-bottom:1px solid var(--line-soft);}
    .mp-hd h2{font-family:var(--serif);font-weight:500;font-size:23px;margin:0 0 4px;}
    .mp-hd p{margin:0;font-size:13px;color:var(--ink-2);line-height:1.5;max-width:720px;}
    .mp-close{margin-left:auto;width:32px;height:32px;border:0;background:none;font-size:24px;line-height:1;color:var(--ink-3);cursor:pointer;}
    .mp-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 330px;}
    .mp-form{overflow-y:auto;padding:20px 26px 30px;}
    .mp-prev{overflow-y:auto;padding:20px 22px;background:#fff;border-left:1px solid var(--line-soft);}
    .mp-ft{display:flex;align-items:center;gap:10px;padding:14px 26px;background:#fff;border-top:1px solid var(--line-soft);}
    .mp-ft .btn.danger{color:#b3261e;border-color:#f0c9c5;}
    .mp-ftmsg{margin-right:auto;font-size:12.5px;font-weight:700;color:#b3261e;}
    .mp-sec{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:16px 18px;margin-top:14px;}
    .mp-sec h3{font-size:14.5px;font-weight:800;margin:0 0 10px;color:var(--ink);display:inline;}
    section.mp-sec h3{display:block;}
    details.mp-sec>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;}
    details.mp-sec>summary::-webkit-details-marker{display:none;}
    details.mp-sec>summary::before{content:'▸';color:var(--ink-3);font-size:12px;transition:transform .15s;}
    details.mp-sec[open]>summary{margin-bottom:10px;} details.mp-sec[open]>summary::before{transform:rotate(90deg);}
    details.mp-sec h3{margin:0;}
    .mp-opt{font-size:11px;font-weight:700;color:var(--ink-3);background:var(--paper,#f4f3ef);border-radius:20px;padding:2px 8px;}
    .mp-sub{font-size:12.5px;color:var(--ink-3);margin:-4px 0 12px;line-height:1.5;}
    .mp-row2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
    .mp-f{display:block;margin-bottom:12px;}
    .mp-f>span:first-child{display:block;font-size:12.5px;font-weight:700;color:var(--ink-2);margin-bottom:5px;}
    .mp-f i{color:#b3261e;font-style:normal;}
    .mp-f small{display:block;font-size:11.5px;color:var(--ink-3);margin-top:5px;line-height:1.4;}
    .mp-err{display:block;font-size:12px;color:#b3261e;margin-top:4px;}
    .mp-err:empty{display:none;}
    .mp-form input,.mp-form select,.mp-form textarea{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;color:var(--ink);background:#fff;
      border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;}
    .mp-form textarea{resize:vertical;line-height:1.5;}
    .mp-form input:focus,.mp-form select:focus,.mp-form textarea:focus{outline:0;border-color:var(--periwinkle);}
    .mp-in{display:flex;align-items:center;border:1.5px solid var(--line-soft);border-radius:10px;background:#fff;overflow:hidden;}
    .mp-in:focus-within{border-color:var(--periwinkle);}
    .mp-in input{border:0!important;border-radius:0;min-width:0;}
    .mp-in em{font-style:normal;font-size:12px;font-weight:700;color:var(--ink-3);padding:0 10px;}
    .mp-dims{display:grid;grid-template-columns:repeat(4,1fr) 80px;gap:8px;}
    .mp-imgs{display:flex;flex-wrap:wrap;gap:10px;}
    .mp-img{position:relative;width:96px;height:96px;border-radius:11px;border:1px solid var(--line-soft);background:var(--paper,#f4f3ef);overflow:hidden;}
    .mp-img.main{border:2px solid var(--periwinkle);}
    .mp-img img{width:100%;height:100%;object-fit:contain;}
    .mp-main{position:absolute;left:5px;bottom:5px;font-size:10px;font-weight:800;background:var(--periwinkle-deep);color:#fff;border-radius:6px;padding:2px 6px;}
    .mp-x,.mp-mk{position:absolute;top:5px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(20,22,45,.7);color:#fff;font-size:14px;line-height:1;cursor:pointer;}
    .mp-x{right:5px;} .mp-mk{left:5px;font-size:11px;}
    .mp-drop{width:96px;height:96px;border:1.5px dashed var(--line-soft);border-radius:11px;display:flex;flex-direction:column;align-items:center;justify-content:center;
      text-align:center;cursor:pointer;gap:3px;padding:6px;box-sizing:border-box;}
    .mp-drop b{font-size:12px;color:var(--periwinkle-deep);} .mp-drop span{font-size:11px;color:var(--ink-3);}
    .mp-drop.over,.mp-drop:hover{border-color:var(--periwinkle);background:#f3f4ff;}
    .mp-link{display:flex;gap:8px;margin-top:12px;} .mp-link input{flex:1;}
    .mp-tbl{display:grid;gap:8px;}
    .mp-th,.mp-tr{display:grid;grid-template-columns:1.3fr 1.3fr .8fr 32px;gap:8px;align-items:center;}
    .mp-tbl.pb .mp-th,.mp-tbl.pb .mp-tr{grid-template-columns:1fr 1fr 32px;}
    .mp-tbl.dc .mp-th,.mp-tbl.dc .mp-tr{grid-template-columns:1.3fr 1fr 1fr 32px;}
    .mp-tbl.cf .mp-tr{grid-template-columns:1fr 1.5fr 32px;}
    .mp-th span{font-size:11.5px;font-weight:700;color:var(--ink-3);}
    .mp-x2{width:30px;height:30px;border:1.5px solid var(--line-soft);background:#fff;border-radius:8px;color:var(--ink-3);font-size:17px;cursor:pointer;}
    .mp-x2:hover:not(:disabled){border-color:#e8b4ae;color:#b3261e;} .mp-x2:disabled{opacity:.35;cursor:default;}
    .mp-addrow{margin-top:10px;font:inherit;font-size:13px;font-weight:700;color:var(--periwinkle-deep);background:none;border:0;padding:0;cursor:pointer;}
    .mp-addrow:hover{color:var(--flare);}
    .mp-plbl{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin-bottom:10px;}
    .mp-pimg{aspect-ratio:1;border-radius:12px;background:var(--paper,#f4f3ef);display:grid;place-items:center;overflow:hidden;}
    .mp-pimg img{width:100%;height:100%;object-fit:contain;} .mp-pimg span{font-size:12.5px;color:var(--ink-3);}
    .mp-pthumbs{display:flex;gap:6px;margin-top:6px;} .mp-pthumbs img{width:48px;height:48px;object-fit:contain;border-radius:8px;background:var(--paper,#f4f3ef);}
    .mp-pbrand{margin-top:12px;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--periwinkle-deep);}
    .mp-pname{font-family:var(--serif);font-weight:500;font-size:20px;margin:4px 0 3px;line-height:1.2;}
    .mp-psku{font-size:12px;color:var(--ink-3);font-weight:700;}
    .mp-draft{color:#8a5a00;background:#fbeccd;border-radius:6px;padding:1px 6px;}
    .mp-pblurb{font-size:13px;color:var(--ink-2);line-height:1.5;margin:8px 0 0;}
    .mp-pgrp{margin-top:14px;border-top:1px solid var(--line-soft);padding-top:10px;}
    .mp-pgrp h4{font-size:12.5px;font-weight:800;margin:0 0 6px;}
    .mp-pkv{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:3px 0;}
    .mp-pkv span{color:var(--ink-3);} .mp-pkv b{text-align:right;font-weight:700;} .mp-pkv i{font-weight:500;color:var(--ink-3);}
    .mp-chip{display:inline-block;font-size:11px;background:var(--paper,#f4f3ef);border-radius:6px;padding:1px 6px;margin:1px 0;}
    .mp-pnote{margin-top:16px;font-size:11.5px;color:var(--ink-3);line-height:1.5;background:var(--paper,#f4f3ef);border-radius:10px;padding:9px 11px;}
    .mp-ptbl-wrap{overflow-x:auto;border:1px solid var(--line-soft);border-radius:12px;margin-top:4px;}
    .mp-ptbl{border-collapse:collapse;width:100%;min-width:640px;font-size:13px;}
    .mp-ptbl th,.mp-ptbl td{padding:6px 6px;border-bottom:1px solid var(--line-soft);text-align:left;vertical-align:middle;}
    .mp-ptbl thead th{background:var(--paper,#f4f3ef);font-size:11.5px;color:var(--ink-3);font-weight:800;}
    .mp-plab{min-width:150px;font-weight:700;color:var(--ink);position:sticky;left:0;background:#fff;z-index:1;}
    thead .mp-plab{background:var(--paper,#f4f3ef);}
    .mp-plab small{display:block;font-size:11px;font-weight:500;color:var(--ink-3);margin-top:1px;}
    .mp-qh{display:flex;align-items:center;gap:2px;}
    .mp-form .mp-qin{width:62px;padding:5px 6px;font-weight:800;font-size:12.5px;text-align:right;}
    .mp-qx{border:0;background:none;color:var(--ink-3);font-size:15px;cursor:pointer;padding:0 2px;line-height:1;}
    .mp-qx:hover{color:#b3261e;}
    .mp-form .mp-pin{width:72px;padding:6px 7px;text-align:right;font-variant-numeric:tabular-nums;}
    .mp-calc{display:block;width:72px;text-align:right;padding:6px 7px;color:var(--ink-3);font-variant-numeric:tabular-nums;box-sizing:border-box;}
    .mp-prow.calc .mp-plab{font-weight:600;color:var(--ink-2);}
    .mp-grp td{background:var(--paper,#f4f3ef);font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);padding:7px 10px;}
    .mp-mhead td{background:#f6f7ff;border-top:2px solid var(--line-soft);}
    .mp-mbar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;}
    .mp-mbar label>span{display:block;font-size:11px;font-weight:700;color:var(--ink-3);margin-bottom:3px;}
    .mp-form .mp-mbar select,.mp-form .mp-mbar input{padding:6px 8px;font-size:13px;width:auto;}
    .mp-mbar label:first-child select{min-width:150px;}
    .mp-mbar label input[data-dk$=".position"]{width:130px;}
    .mp-area{display:flex;align-items:center;gap:4px;} .mp-form .mp-area input{width:58px;} .mp-area em{font-style:normal;color:var(--ink-3);}
    .mp-form .mp-mbar .cols input{width:64px;}
    .mp-mbar .mp-x2{align-self:flex-end;margin-bottom:2px;}
    .mp-msum{font-size:11.5px;color:var(--ink-3);margin-top:6px;}
    .mp-setup{display:flex;align-items:center;gap:12px;flex-wrap:wrap;}
    .mp-setup .mp-in{width:130px;}
    .mp-chk{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--ink-2);cursor:pointer;}
    .mp-form .mp-chk input{width:auto;}
    .mp-setn{font-size:11.5px;color:var(--ink-3);}
    .mp-delc{display:flex;align-items:center;gap:6px;white-space:nowrap;}
    .mp-form .mp-delc select{width:170px;padding:5px 7px;font-size:12.5px;}
    .mp-pacts{display:flex;gap:18px;flex-wrap:wrap;align-items:center;}
    .mp-qadd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
    .mp-form .mp-qadd input{width:170px;padding:6px 9px;}
    .mp-qadd .mp-err{margin:0;}
    .mp-colact th{background:#fff;padding:4px 6px 8px;}
    .mp-addrow.sm{font-size:12px;margin:0 14px 0 0;}
    .mp-addrow.quiet{color:var(--ink-3);}
    .mp-addrow:disabled{opacity:.4;cursor:default;}
    .mp-chk.bar{align-self:center;margin-top:14px;}
    .mp-seg{display:inline-flex;border:1.5px solid var(--line-soft);border-radius:10px;overflow:hidden;background:#fff;flex-wrap:wrap;}
    .mp-seg label{display:flex;align-items:center;gap:7px;padding:8px 13px;font-size:13px;font-weight:600;color:var(--ink-2);cursor:pointer;}
    .mp-seg label.on{background:#f3f4ff;color:var(--periwinkle-deep);} .mp-seg input{accent-color:var(--periwinkle-deep);}
    .mp-deco{border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:#fcfcfe;}
    .mp-decosum{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--ink-2);}
    .mp-decosum span{flex:1;min-width:220px;}
    @media (max-width:860px){ .mp-body{grid-template-columns:1fr;} .mp-prev{display:none;} .mp-row2{grid-template-columns:1fr;} }
  `; document.head.appendChild(st); })();

  return { open, close };
})();
