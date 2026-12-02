/* ============================================================
   price-table.js — the shared branding price table (Nov 2026)
   One editor for branding prices wherever they're entered:
     · Platform Admin › branding-only supplier › Branding prices (decorator-prices.js) — now
     · Add product manually › Prices, and product ↔ decorator pairing — next (they move onto this)
   Quantity columns across the top (add with a pre-filled next break). Optional Unbranded row.
   Each branding service: a bar (method, name, colours / full colour / stitches, setup), then one
   or more AREA BANDS (up to W × H mm), each with its own price rows:
     per colour  → 1-colour price entered; 2+ colours = 1-colour × colours (rows can be added)
     full colour / single price → one row
     by stitches → base price up to N stitches + each extra 1,000 stitches
   Optional delivery rows by country. Read-only mode for viewers (e.g. distributors).

   window.MSPTABLE.create({ mount, state, methods, opts, onChange }) → { draw }
     state: { currency, breaks:[q], item:[v], services:[S], delivery:[{country,v:[]}] }   (edited in place)
     S: { id, method, customName, name, perColour, fullColour, maxCol, stitchBase, setup, setupPerColour, colourChange,
          bands:[{ w, h, per:[], stitchExtra:[] }] }
     methods: [{id,name,type:'colour'|'full'|'single'|'stitch',maxCol,setupPerColour,stitchBase}]
     opts: { item, delivery, bands, readonly, position, services }   (services:false hides the branding rows)
   MSPTABLE.kindOf(S,methods) · isFull(S,methods) · nameOf(S,methods) · bandFor(S,w,h) · newService(id,methods) · COUNTRIES
   ============================================================ */
window.MSPTABLE=window.MSPTABLE||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const SYM={GBP:'£',EUR:'€',USD:'$'};
  const money=(n,cur)=>(SYM[cur||'GBP']||'')+Number(n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const num=v=>v===''||v==null||isNaN(v)?null:+v;
  const fx=v=>v==null?'':(+v).toFixed(2);
  const MAXCOL=20;
  const COUNTRIES=['United Kingdom','Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia','Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei','Bulgaria','Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo','Costa Rica','Côte d’Ivoire','Croatia','Cuba','Cyprus','Czechia','Democratic Republic of the Congo','Denmark','Djibouti','Dominica','Dominican Republic','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia','Fiji','Finland','France','Gabon','Gambia','Georgia','Germany','Ghana','Gibraltar','Greece','Grenada','Guatemala','Guernsey','Guinea','Guinea-Bissau','Guyana','Haiti','Honduras','Hong Kong','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Isle of Man','Israel','Italy','Jamaica','Japan','Jersey','Jordan','Kazakhstan','Kenya','Kiribati','Kosovo','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein','Lithuania','Luxembourg','Macao','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar','Namibia','Nauru','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway','Oman','Pakistan','Palau','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal','Puerto Rico','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia','Saint Vincent and the Grenadines','Samoa','San Marino','São Tomé and Príncipe','Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria','Taiwan','Tajikistan','Tanzania','Thailand','Timor-Leste','Togo','Tonga','Trinidad and Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu','Uganda','Ukraine','United Arab Emirates','United States','Uruguay','Uzbekistan','Vanuatu','Vatican City','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe'];

  const M=(id,methods)=>(methods||[]).find(m=>m.id===id)||null;
  function kindOf(S,methods){ if(S.method==='custom') return S.fullColour?'single':(S.perColour?'colour':'single');
    const m=M(S.method,methods); if(m) return m.type==='stitch'?'stitch':m.type==='colour'?'colour':'single'; return 'single'; }
  function isFull(S,methods){ return S.method==='custom'?!!S.fullColour:!!(M(S.method,methods)&&M(S.method,methods).type==='full'); }
  function nameOf(S,methods){ return S.method==='custom'?(String(S.customName||'').trim()||'Custom method'):((M(S.method,methods)||{}).name||S.method); }
  function newService(id,methods){ const m=M(id,methods)||{}, S={id:'svc-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),method:id,customName:'',name:'',
      perColour:true,fullColour:false,maxCol:1,stitchBase:m.stitchBase!=null?m.stitchBase:5000,setup:'',setupPerColour:false,position:'',bands:[{w:'',h:'',per:[],stitchExtra:[]}]};
    if(kindOf(S,methods)==='colour'){ S.maxCol=m.maxCol||4; S.setupPerColour=!!m.setupPerColour; } return S; }
  // the band a print area falls in: the smallest band it fits, else the largest
  function bandFor(S,w,h){ const b=(S.bands||[]).map((x,i)=>({i,w:+x.w||Infinity,h:+x.h||Infinity})).sort((a,c)=>a.w*a.h-c.w*c.h);
    const fit=b.find(x=>(+w||0)<=x.w&&(+h||0)<=x.h); return (fit||b[b.length-1]||{i:0}).i; }
  function nextBreak(B){ const have=B.map(Number).filter(x=>x>0), top=have.length?Math.max(...have):0;
    const seq=[10,25,50]; for(let m=1;m<=1e6;m*=10) for(const b of [1,2.5,5]) seq.push(Math.round(b*100*m));
    return seq.sort((a,c)=>a-c).find(v=>v>top&&have.indexOf(v)<0)||top*2||50; }

  function create(cfg){
    const st=cfg.state, methods=cfg.methods||[], O=Object.assign({item:false,delivery:true,bands:true,readonly:false,position:false,services:true},cfg.opts||{});
    const root=cfg.mount, changed=()=>{ if(cfg.onChange) cfg.onChange(); };
    st.breaks=st.breaks&&st.breaks.length?st.breaks:[50,100,250,500,1000,2500]; st.item=st.item||[]; st.services=st.services||[]; st.delivery=st.delivery||[];
    let addingQty=false, drawing=false;
    const RO=O.readonly;
    const cell=(path,arr,i)=>{ const v=num((arr||[])[i]); return RO?`<td><span class="pt-ro">${v==null?'—':money(v,st.currency)}</span></td>`
      :`<td><input class="pt-in" inputmode="decimal" data-pv="${path}.${i}" value="${v==null?'':fx(v)}" placeholder="—" aria-label="${st.breaks[i]}+"></td>`; };
    const cells=(path,arr)=>st.breaks.map((b,i)=>cell(path,arr,i)).join('');
    const calcRow=(arr,c,key)=>st.breaks.map((b,i)=>{ const v=num((arr||[])[i]); return `<td><span class="pt-calc" data-calc="${key}.${c}.${i}">${v==null?'—':money(v*c,st.currency)}</span></td>`; }).join('');
    function setupNote(S){ const v=num(S.setup), max=Math.max(1,Math.min(MAXCOL,+S.maxCol||1)); if(v==null||!S.setupPerColour) return '';
      return Array.from({length:Math.min(max,4)},(_,i)=>`${i+1} col ${money(v*(i+1),st.currency)}`).join(' · ')+(max>4?' · …':''); }

    function html(){
      const B=st.breaks, n=B.length+1;
      const head=`<tr><th class="pt-lab">Quantity</th>${B.map((b,i)=>`<th>${RO?`<span class="pt-qro">${(+b).toLocaleString('en-GB')}+</span>`:`<span class="pt-qh"><input class="pt-qin" inputmode="numeric" data-brk="${i}" value="${esc(b)}" aria-label="Quantity column ${i+1}">${B.length>1?`<button type="button" class="pt-qx" data-brkrm="${i}" title="Remove this quantity" aria-label="Remove quantity ${b}">×</button>`:''}</span>`}</th>`).join('')}</tr>`;
      const item=O.item?`<tr class="pt-row"><th class="pt-lab">Unbranded<small>Price of the plain product</small></th>${cells('item',st.item)}</tr>`:'';
      const svcs=st.services.map((S,si)=>{
        const kind=kindOf(S,methods), col=kind==='colour', full=isFull(S,methods), max=Math.max(1,Math.min(MAXCOL,+S.maxCol||1));
        const nm=nameOf(S,methods), stb=(+S.stitchBase||0).toLocaleString('en-GB');
        const bandRows=(S.bands||[]).map((bd,bi)=>{
          const key=si+'.'+bi, p='services.'+si+'.bands.'+bi, rows=[];
          const area=[bd.w,bd.h].filter(x=>x!==''&&x!=null).join(' × ');
          if(O.bands&&(S.bands.length>1||!RO)) rows.push(`<tr class="pt-band"><td colspan="${n}"><span class="pt-bandl">Area band${S.bands.length>1?' '+(bi+1):''}</span>
            ${RO?`<b>${area?'Up to '+esc(area)+' mm':'Any size'}</b>`:`<span class="pt-area">Up to <input data-bk="${key}.w" inputmode="decimal" value="${esc(bd.w)}" placeholder="W" aria-label="Band width (mm)"><em>×</em><input data-bk="${key}.h" inputmode="decimal" value="${esc(bd.h)}" placeholder="H" aria-label="Band height (mm)"> mm</span>
            ${S.bands.length>1?`<button type="button" class="pt-link quiet" data-bandrm="${key}">Remove band</button>`:''}`}</td></tr>`);
          if(kind==='stitch'){
            rows.push(`<tr class="pt-row"><th class="pt-lab">Base price<small>Up to ${stb} stitches</small></th>${cells(p+'.per',bd.per)}</tr>`);
            rows.push(`<tr class="pt-row"><th class="pt-lab">Each extra 1,000 stitches<small>Per unit, above ${stb}</small></th>${cells(p+'.stitchExtra',bd.stitchExtra)}</tr>`);
          } else if(!col){
            rows.push(`<tr class="pt-row"><th class="pt-lab">${esc(nm)}${full?'<small>Full colour, one price</small>':S.method==='custom'&&max>1?`<small>Up to ${max} colours, one price</small>`:''}</th>${cells(p+'.per',bd.per)}</tr>`);
          } else {
            for(let c=1;c<=max;c++) rows.push(c===1
              ? `<tr class="pt-row"><th class="pt-lab">1 colour${max>1&&!RO?'<small>Enter the price for one colour</small>':''}</th>${cells(p+'.per',bd.per)}</tr>`
              : `<tr class="pt-row calc"><th class="pt-lab">${c} colours<small>1 colour × ${c}</small></th>${calcRow(bd.per,c,key)}</tr>`);
          }
          return rows.join('');
        }).join('');
        const colAct=col&&!RO?`<tr class="pt-act"><th class="pt-lab" colspan="${n}"><button type="button" class="pt-link sm" data-colpm="${si}.1" ${max>=MAXCOL?'disabled':''}>＋ Add ${max+1}-colour row</button>${max>1?`<button type="button" class="pt-link sm quiet" data-colpm="${si}.-1">Remove ${max}-colour row</button>`:''}</th></tr>`:'';
        const bandAct=O.bands&&!RO?`<tr class="pt-act"><th class="pt-lab" colspan="${n}"><button type="button" class="pt-link sm" data-bandadd="${si}">＋ Add area band</button></th></tr>`:'';
        const opts=methods.map(m=>`<option value="${esc(m.id)}" ${S.method===m.id?'selected':''}>${esc(m.name)}</option>`).join('')+`<option value="custom" ${S.method==='custom'?'selected':''}>Custom method…</option>`;
        const summary=[esc(nm),S.name?esc(S.name):'',O.position&&S.position?esc(S.position):'',kind==='stitch'?'base '+stb+' stitches':full?'full colour':max>1?'up to '+max+' colours'+(col?'':', one price'):'',
          (S.bands||[]).length>1?S.bands.length+' area bands':''].filter(Boolean).join(' · ');
        const bar=RO?`<div class="pt-msum ro"><b>${summary}</b>${num(S.setup)!=null?` · setup ${money(S.setup,st.currency)}${S.setupPerColour?' per colour':''} per design`:''}${col&&num(S.colourChange)!=null?` · colour change ${money(S.colourChange,st.currency)} per colour`:''}</div>`
          :`<div class="pt-mbar">
            <label><span>Method</span><select data-sk="${si}.method">${opts}</select></label>
            ${S.method==='custom'?`<label><span>Method name</span><input data-sk="${si}.customName" value="${esc(S.customName)}" placeholder="e.g. Foil blocking"></label>`:''}
            <label><span>Service name</span><input data-sk="${si}.name" value="${esc(S.name)}" placeholder="Optional, e.g. Textiles"></label>
            ${O.position?`<label><span>Position</span><input data-sk="${si}.position" value="${esc(S.position)}" placeholder="e.g. Front"></label>`:''}
            ${kind==='stitch'?`<label class="nar"><span>Base stitches</span><input data-sk="${si}.stitchBase" type="number" min="0" step="500" value="${esc(S.stitchBase)}"></label>`
              :S.method==='custom'?`<label class="nar"><span>Colours</span><select data-sk="${si}.colourMode"><option value="max" ${S.fullColour?'':'selected'}>Max colours</option><option value="full" ${S.fullColour?'selected':''}>Full colour</option></select></label>
                ${S.fullColour?'':`<label class="nar"><span>Max colours</span><input data-sk="${si}.maxCol" type="number" min="1" max="${MAXCOL}" value="${esc(max)}"></label>`}`
              :col?`<label class="nar"><span>Max colours</span><input data-sk="${si}.maxCol" type="number" min="1" max="${MAXCOL}" value="${esc(max)}"></label>`
              :full?'<label class="nar"><span>Colours</span><input value="Full colour" disabled style="width:100px"></label>'
              :'<label class="nar"><span>Max colours</span><input value="1" disabled title="This method has no print colours"></label>'}
            ${S.method==='custom'&&!S.fullColour?`<label class="pt-chk bar"><input type="checkbox" data-sk="${si}.perColour" ${S.perColour?'checked':''}> Priced per colour</label>`:''}
            <button type="button" class="pt-x" data-svcrm="${si}" title="Remove this service" aria-label="Remove ${esc(nm)}">×</button>
          </div><div class="pt-msum">${summary}</div>`;
        const setup=RO?'':`<tr class="pt-row setup"><th class="pt-lab">Setup<small>Per design, not per unit</small></th><td colspan="${B.length}"><div class="pt-setup">
            <span class="pt-inw"><em>${esc(st.currency||'GBP')}</em><input data-sk="${si}.setup" inputmode="decimal" value="${esc(S.setup)}" placeholder="0.00" aria-label="Setup cost"></span>
            ${col?`<label class="pt-chk"><input type="checkbox" data-sk="${si}.setupPerColour" ${S.setupPerColour?'checked':''}> Per print colour</label><span class="pt-setn" data-setn="${si}">${setupNote(S)}</span>`:''}</div></td></tr>
          ${col?`<tr class="pt-row setup"><th class="pt-lab">Colour change<small>Per colour, when a design is reprinted in new colours</small></th><td colspan="${B.length}"><div class="pt-setup">
            <span class="pt-inw"><em>${esc(st.currency||'GBP')}</em><input data-sk="${si}.colourChange" inputmode="decimal" value="${esc(S.colourChange==null?'':S.colourChange)}" placeholder="0.00" aria-label="Colour change charge"></span></div></td></tr>`:''}`;
        return `<tr class="pt-mhead"><td colspan="${n}">${bar}</td></tr>${bandRows}${colAct}${bandAct}${setup}`;
      }).join('');
      const del=O.delivery?st.delivery.map((r,di)=>`<tr class="pt-row"><th class="pt-lab">${RO?`Delivery to ${esc(r.country)}`:`<span class="pt-delc">Delivery to <select data-delc="${di}" aria-label="Delivery country"><option value="">Choose a country…</option>${COUNTRIES.map(c=>`<option ${r.country===c?'selected':''} ${r.country!==c&&st.delivery.some(x=>x.country===c)?'disabled':''}>${esc(c)}</option>`).join('')}</select><button type="button" class="pt-qx" data-delrm="${di}" title="Remove this country" aria-label="Remove delivery row">×</button></span>`}<small>Per order, at each quantity</small></th>${cells('delivery.'+di+'.v',r.v)}</tr>`).join(''):'';
      return `<div class="pt-wrap"><table class="pt-tbl"><thead>${head}</thead><tbody>${item}
        ${O.services&&st.services.length?`<tr class="pt-grp"><td colspan="${n}">Branding</td></tr>${svcs}`:''}
        ${O.delivery&&st.delivery.length?`<tr class="pt-grp"><td colspan="${n}">Delivery</td></tr>${del}`:''}</tbody></table></div>
        ${RO?'':`<div class="pt-acts">${O.services?'<button type="button" class="pt-link" data-padd="svc">＋ Add branding service</button>':''}
          ${O.delivery?'<button type="button" class="pt-link" data-padd="del">＋ Add delivery country</button>':''}
          ${addingQty?`<span class="pt-qadd"><input id="ptQtyNew" inputmode="numeric" value="${nextBreak(st.breaks)}" aria-label="New quantity"><button type="button" class="btn sm" id="ptQtyOk">Add</button><button type="button" class="btn ghost sm" id="ptQtyNo">Cancel</button><b class="pt-err" id="ptQtyErr"></b></span>`
            :'<button type="button" class="pt-link" data-padd="break">＋ Add quantity</button>'}</div>`}`;
    }

    // keep every row's values with its quantity column
    function allArrays(){ const a=[st.item]; st.services.forEach(S=>(S.bands||[]).forEach(b=>{ b.per=b.per||[]; b.stitchExtra=b.stitchExtra||[]; a.push(b.per,b.stitchExtra); })); st.delivery.forEach(r=>a.push(r.v=r.v||[])); return a; }
    function sortBreaks(){ const idx=st.breaks.map((b,i)=>i).sort((a,c)=>(+st.breaks[a]||Infinity)-(+st.breaks[c]||Infinity));
      const by=arr=>idx.map(i=>arr[i]); const arrs=allArrays(); const sorted=arrs.map(by); arrs.forEach((a,k)=>{ a.length=0; sorted[k].forEach(v=>a.push(v)); }); st.breaks=by(st.breaks); }
    function recalc(si){ const S=st.services[si]; if(!S) return;
      root.querySelectorAll(`[data-calc^="${si}."]`).forEach(el=>{ const [,bi,c,i]=el.dataset.calc.split('.'); const v=num(((S.bands[+bi]||{}).per||[])[+i]); el.textContent=v==null?'—':money(v*(+c),st.currency); });
      const sn=root.querySelector(`[data-setn="${si}"]`); if(sn) sn.textContent=setupNote(S); }

    function draw(){
      if(drawing) return;
      drawing=true; try{ const ae=document.activeElement; if(ae&&root.contains(ae)&&ae.blur) ae.blur(); } finally{ drawing=false; }
      drawing=true; try{ root.innerHTML=html(); wire(); } finally{ drawing=false; }
    }
    function wire(){
      if(RO) return;
      root.querySelectorAll('[data-pv]').forEach(el=>{
        el.addEventListener('input',()=>{ const ps=el.dataset.pv.split('.'), i=+ps.pop(); let o=st; ps.forEach(x=>o=o[x]);
          o[i]=el.value.trim()===''?'':el.value.replace(/[^0-9.]/g,''); if(ps[0]==='services') recalc(+ps[1]); changed(); });
        el.addEventListener('change',()=>{ const v=num(el.value.replace(/[^0-9.]/g,'')); if(v!=null) el.value=fx(v); });
      });
      root.querySelectorAll('[data-brk]').forEach(el=>el.addEventListener('change',()=>{ const v=parseInt(el.value,10); st.breaks[+el.dataset.brk]=v>0?v:''; sortBreaks(); draw(); changed(); }));
      root.querySelectorAll('[data-brkrm]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.brkrm; allArrays().concat([st.breaks]).forEach(a=>a.splice(i,1)); draw(); changed(); });
      root.querySelectorAll('[data-sk]').forEach(el=>{
        const [si,k]=el.dataset.sk.split('.'), S=st.services[+si];
        const structural=['method','maxCol','setupPerColour','perColour','stitchBase','colourMode'].indexOf(k)>-1;
        el.addEventListener(structural?'change':'input',()=>{
          S[k]=el.type==='checkbox'?el.checked:el.value;
          if(k==='method'&&S.method!=='custom'){ const m=M(S.method,methods)||{}; const col=kindOf(S,methods)==='colour'; S.maxCol=col?(m.maxCol||4):1; S.setupPerColour=!!(col&&m.setupPerColour); if(m.stitchBase!=null) S.stitchBase=m.stitchBase; }
          if(k==='maxCol') S.maxCol=Math.max(1,Math.min(MAXCOL,parseInt(el.value,10)||1));
          if(k==='stitchBase') S.stitchBase=Math.max(0,parseInt(el.value,10)||0);
          if(k==='colourMode'){ S.fullColour=el.value==='full'; delete S.colourMode; if(S.fullColour) S.setupPerColour=false; }
          if(structural) draw(); else recalc(+si); changed(); });
      });
      root.querySelectorAll('[data-bk]').forEach(el=>el.addEventListener('input',()=>{ const [si,bi,k]=el.dataset.bk.split('.'); st.services[+si].bands[+bi][k]=el.value.replace(/[^0-9.]/g,''); changed(); }));
      root.querySelectorAll('[data-bandadd]').forEach(b=>b.onclick=()=>{ const S=st.services[+b.dataset.bandadd]; S.bands.push({w:'',h:'',per:[],stitchExtra:[]}); draw(); changed(); });
      root.querySelectorAll('[data-bandrm]').forEach(b=>b.onclick=()=>{ const [si,bi]=b.dataset.bandrm.split('.'); st.services[+si].bands.splice(+bi,1); draw(); changed(); });
      root.querySelectorAll('[data-colpm]').forEach(b=>b.onclick=()=>{ const [si,dx]=b.dataset.colpm.split('.'); const S=st.services[+si]; S.maxCol=Math.max(1,Math.min(MAXCOL,(+S.maxCol||1)+(+dx))); draw(); changed(); });
      root.querySelectorAll('[data-svcrm]').forEach(b=>b.onclick=()=>{ const S=st.services[+b.dataset.svcrm]; if(!confirm('Remove “'+nameOf(S,methods)+'” and its prices?')) return; st.services.splice(+b.dataset.svcrm,1); draw(); changed(); });
      root.querySelectorAll('[data-delc]').forEach(el=>el.addEventListener('change',()=>{ st.delivery[+el.dataset.delc].country=el.value; draw(); changed(); }));
      root.querySelectorAll('[data-delrm]').forEach(b=>b.onclick=()=>{ st.delivery.splice(+b.dataset.delrm,1); draw(); changed(); });
      root.querySelectorAll('[data-padd]').forEach(b=>b.onclick=()=>{ const a=b.dataset.padd;
        if(a==='svc'){ const first=methods[0]?methods[0].id:'custom'; st.services.push(newService(first,methods)); }
        if(a==='del') st.delivery.push({country:'',v:[]});
        if(a==='break') addingQty=true;
        draw(); if(a!=='break') changed(); });
      const qi=root.querySelector('#ptQtyNew');
      if(qi){ qi.focus(); qi.select();
        const ok=()=>{ const v=parseInt(String(qi.value).replace(/[^0-9]/g,''),10), er=root.querySelector('#ptQtyErr');
          if(!(v>0)){ er.textContent='Enter a quantity'; qi.focus(); return; }
          if(st.breaks.map(Number).indexOf(v)>-1){ er.textContent=v.toLocaleString('en-GB')+' is already a column'; qi.focus(); return; }
          st.breaks.push(v); sortBreaks(); addingQty=false; draw(); changed(); };
        root.querySelector('#ptQtyOk').onclick=ok;
        root.querySelector('#ptQtyNo').onclick=()=>{ addingQty=false; draw(); };
        qi.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ok(); } else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); addingQty=false; draw(); } }); }
    }
    draw();
    return { draw };
  }

  (function(){ const s=document.createElement('style'); s.textContent=`
    .pt-wrap{overflow-x:auto;border:1px solid var(--line-soft);border-radius:12px;background:#fff;}
    .pt-tbl{border-collapse:collapse;width:100%;min-width:680px;font-size:13px;}
    .pt-tbl th,.pt-tbl td{padding:6px;border-bottom:1px solid var(--line-soft);text-align:left;vertical-align:middle;}
    .pt-tbl thead th{background:var(--paper,#f4f3ef);font-size:11.5px;color:var(--ink-3);font-weight:800;}
    .pt-lab{min-width:160px;font-weight:700;color:var(--ink);position:sticky;left:0;background:#fff;z-index:1;}
    thead .pt-lab{background:var(--paper,#f4f3ef);}
    .pt-lab small{display:block;font-size:11px;font-weight:500;color:var(--ink-3);margin-top:1px;}
    .pt-tbl input,.pt-tbl select,.pt-qadd input{font:inherit;font-size:13px;color:var(--ink);background:#fff;border:1.5px solid var(--line-soft);border-radius:9px;padding:6px 8px;box-sizing:border-box;}
    .pt-tbl input:focus,.pt-tbl select:focus,.pt-qadd input:focus{outline:0;border-color:var(--periwinkle);}
    .pt-qh{display:flex;align-items:center;gap:2px;}
    .pt-tbl .pt-qin{width:64px;padding:5px 6px;font-weight:800;font-size:12.5px;text-align:right;}
    .pt-qro{font-weight:800;color:var(--ink);font-size:12.5px;display:block;text-align:right;width:72px;}
    .pt-qx{border:0;background:none;color:var(--ink-3);font-size:15px;cursor:pointer;padding:0 2px;line-height:1;}
    .pt-qx:hover{color:#b3261e;}
    .pt-tbl .pt-in{width:74px;text-align:right;font-variant-numeric:tabular-nums;}
    .pt-calc,.pt-ro{display:block;width:74px;text-align:right;padding:6px 8px;font-variant-numeric:tabular-nums;box-sizing:border-box;}
    .pt-calc{color:var(--ink-3);}
    .pt-row.calc .pt-lab{font-weight:600;color:var(--ink-2);}
    .pt-grp td{background:var(--paper,#f4f3ef);font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);padding:7px 10px;}
    .pt-mhead td{background:#f6f7ff;border-top:2px solid var(--line-soft);}
    .pt-mbar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;}
    .pt-mbar label>span{display:block;font-size:11px;font-weight:700;color:var(--ink-3);margin-bottom:3px;}
    .pt-mbar select{min-width:150px;} .pt-mbar input{width:150px;} .pt-mbar .nar input{width:72px;} .pt-mbar .nar select{min-width:0;}
    .pt-msum{font-size:11.5px;color:var(--ink-3);margin-top:6px;} .pt-msum.ro{margin:0;font-size:12.5px;color:var(--ink-2);} .pt-msum.ro b{color:var(--ink);}
    .pt-band td{background:#fbfbfd;font-size:12px;color:var(--ink-2);padding:5px 10px;}
    .pt-bandl{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--periwinkle-deep);margin-right:10px;}
    .pt-area{display:inline-flex;align-items:center;gap:5px;} .pt-tbl .pt-area input{width:60px;padding:4px 7px;} .pt-area em{font-style:normal;color:var(--ink-3);}
    .pt-act th{background:#fff;padding:3px 6px 8px;border-bottom:1px solid var(--line-soft);}
    .pt-setup{display:flex;align-items:center;gap:12px;flex-wrap:wrap;}
    .pt-inw{display:inline-flex;align-items:center;border:1.5px solid var(--line-soft);border-radius:9px;overflow:hidden;width:130px;}
    .pt-inw em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--ink-3);padding:0 8px;}
    .pt-tbl .pt-inw input{border:0;border-radius:0;width:100%;}
    .pt-chk{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--ink-2);cursor:pointer;}
    .pt-tbl .pt-chk input{width:auto;padding:0;}
    .pt-chk.bar{align-self:center;margin-top:14px;}
    .pt-setn{font-size:11.5px;color:var(--ink-3);}
    .pt-delc{display:flex;align-items:center;gap:6px;white-space:nowrap;} .pt-tbl .pt-delc select{width:170px;padding:5px 7px;font-size:12.5px;}
    .pt-x{width:30px;height:30px;border:1.5px solid var(--line-soft);background:#fff;border-radius:8px;color:var(--ink-3);font-size:17px;cursor:pointer;align-self:flex-end;}
    .pt-x:hover{border-color:#e8b4ae;color:#b3261e;}
    .pt-link{font:inherit;font-size:13px;font-weight:700;color:var(--periwinkle-deep);background:none;border:0;padding:0;cursor:pointer;}
    .pt-link:hover{color:var(--flare);} .pt-link.sm{font-size:12px;margin-right:14px;} .pt-link.quiet{color:var(--ink-3);} .pt-link:disabled{opacity:.4;cursor:default;}
    .pt-acts{display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin-top:12px;}
    .pt-qadd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;} .pt-qadd input{width:150px;}
    .pt-err{font-size:12px;color:#b3261e;}
  `; document.head.appendChild(s); })();

  return { create, kindOf, isFull, nameOf, bandFor, newService, nextBreak, COUNTRIES, money };
})();
