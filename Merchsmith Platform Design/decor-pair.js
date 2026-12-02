/* ============================================================
   decor-pair.js — pairing a decorator's branding prices with a product (Nov 2026, step 2)
   Store › product (distributor view) › Suppliers box › Branding prices.
   A two-supplier product (MSTWO: blank supplier → decorator) takes its branding prices from the
   decorator's list, which Merchsmith keeps (decorator-prices.js, MSDECOR). For each branded position
   the distributor picks one of the decorator's services, names the position and its print area; the
   area picks the price band (smallest band it fits; can be set by hand). List prices pre-fill. Any
   1-colour / single / stitch price or the setup can be changed for this product: changes are kept as
   overrides against the list, so the list's later updates still flow through to cells left alone.
   Units per carton for delivery come from the product data, with a per-product override.

   Saved per distributor + product + decorator, so switching decorator keeps each one's set-up.
   Store: localStorage 'ms-decor-pair' { [dist]: { [product name]: { [decorator id]:
            { positions:[{id,svc,position,w,h,band:'auto'|n, ov:{per:{[qty]:v}, stitchExtra:{[qty]:v}, setup}}], upc, at, by } } } }
   window.MSPAIR: decoId(name) · get(product,decorator) · open(product,decorator,onDone) · summary(product,decorator) · info(product,decorator)
                  price(product,decorator,{qty,pos,colours,stitches}) → {run,setup,svc,band,overridden} | null
                  delivery(product,decorator,country,qty,productCost) → MSDECOR.deliveryCost result
   ============================================================ */
window.MSPAIR=window.MSPAIR||(function(){
  const KEY='ms-decor-pair';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  const num=v=>v===''||v==null||isNaN(v)?null:+v;
  const DIST=()=>'mojo';
  const who=()=>(((window.MSID&&MSID.get&&MSID.get())||{}).who)||'Jess Doyle';
  // Merchsmith's standard methods plus any the distributor added (their own suppliers may use those)
  const methods=()=>{ if(!window.MSBMETHODS) return []; const d=MSBMETHODS.defaults(); MSBMETHODS.list({all:true}).forEach(m=>{ if(!d.some(x=>x.id===m.id)) d.push(m); }); return d; };
  const ownDeco=deco=>!!(window.MSSUPOWN&&MSSUPOWN.isOwn(deco));
  const money=(v,c)=>window.MSPTABLE?MSPTABLE.money(v,c):'£'+(+v||0).toFixed(2);
  const pname=p=>typeof p==='string'?p:(p&&p.name)||'';
  function decoId(name){ const D=window.ORG_DATA||{}; const s=(D.suppliers||[]).find(x=>x.name===name); if(s) return s.id;
    return String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
  const all=()=>J(KEY,{});
  function get(prod,deco){ return ((all()[DIST()]||{})[pname(prod)]||{})[decoId(deco)]||null; }
  function put(prod,deco,v){ const o=all(), d=o[DIST()]=o[DIST()]||{}, p=d[pname(prod)]=d[pname(prod)]||{}; p[decoId(deco)]=v; return P(KEY,o); }

  /* ---------- prices ---------- */
  const svcOf=(L,pos)=>L&&(L.services||[]).find(S=>S.id===pos.svc)||null;
  function bandIdx(S,pos){ if(pos.band!=='auto'&&pos.band!=null&&S.bands[+pos.band]) return +pos.band;
    return window.MSPTABLE?MSPTABLE.bandFor(S,pos.w,pos.h):0; }
  // the price at a quantity: the break at or below it (the first filled break for smaller quantities)
  function pick(breaks,arrOrMap,q,isMap){ let out=null,first=null; breaks.forEach((b,i)=>{ const x=num(isMap?arrOrMap[b]:(arrOrMap||[])[i]); if(x==null) return; if(first==null) first=x; if(q>=b) out=x; }); return out!=null?out:first; }
  function effRow(L,S,bi,pos,row,q){ const ov=(pos.ov&&pos.ov[row])||{}; const band=S.bands[bi]||{};
    // an override wins at the breaks it covers; otherwise the list
    const merged={}; L.breaks.forEach((b,i)=>{ const o=num(ov[b]); merged[b]=o!=null?o:num((band[row]||[])[i]); });
    return pick(L.breaks,merged,q,true); }
  function price(prod,deco,o){ const L=window.MSDECOR&&MSDECOR.get(decoId(deco)), A=get(prod,deco); if(!L||!A) return null;
    const pos=A.positions[o&&o.pos||0]; if(!pos) return null; const S=svcOf(L,pos); if(!S) return null;
    const q=Math.max(1,+(o&&o.qty)||1), bi=bandIdx(S,pos), M=methods(), kind=MSPTABLE.kindOf(S,M);
    let run=effRow(L,S,bi,pos,'per',q); if(run==null) return null;
    const c=Math.max(1,Math.min(+S.maxCol||1,+(o&&o.colours)||1));
    if(kind==='colour') run=run*c;
    if(kind==='stitch'){ const n=+(o&&o.stitches)||0, ex=effRow(L,S,bi,pos,'stitchExtra',q)||0; if(n>(+S.stitchBase||0)) run+=Math.ceil((n-(+S.stitchBase||0))/1000)*ex; }
    const su=num(pos.ov&&pos.ov.setup)!=null?num(pos.ov.setup):num(S.setup); const setup=su==null?0:(S.setupPerColour&&kind==='colour'?su*c:su);
    return {run,setup,svc:MSPTABLE.nameOf(S,M),band:bi,overridden:overrideCount(pos)>0}; }
  function overrideCount(pos){ const ov=pos.ov||{}; return Object.values(ov.per||{}).filter(v=>num(v)!=null).length+Object.values(ov.stitchExtra||{}).filter(v=>num(v)!=null).length+(num(ov.setup)!=null?1:0); }
  function delivery(prod,deco,country,qty,productCost){ const A=get(prod,deco)||{}, p=typeof prod==='object'?prod:{};
    const upc=num(A.upc)||num(p.carton)||num(p.cartonQty); return window.MSDECOR?MSDECOR.deliveryCost(decoId(deco),country,qty,upc?{cartonQty:upc}:null,productCost):null; }
  // the paired positions, with what the branding builder needs to know about each service
  function info(prod,deco){ const L=window.MSDECOR&&MSDECOR.get(decoId(deco)), A=get(prod,deco); if(!L||!A||!window.MSPTABLE) return [];
    const M=methods(), slug=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    return A.positions.map((pos,idx)=>{ const S=svcOf(L,pos); if(!S) return null; const kind=MSPTABLE.kindOf(S,M), bi=bandIdx(S,pos);
      const first=((S.bands[bi]||{}).per||[]).map(num).filter(v=>v!=null);
      return {idx,id:pos.id,position:pos.position,w:pos.w,h:pos.h,key:S.method==='custom'?slug(S.customName)||'custom':S.method,label:MSPTABLE.nameOf(S,M),kind,full:MSPTABLE.isFull(S,M),
        maxCol:kind==='colour'?Math.max(1,+S.maxCol||1):1,setup:num(S.setup)||0,from:first.length?Math.min(...first):0,lead:num(L.leadDays)||5,band:bi}; }).filter(Boolean); }
  function summary(prod,deco){ const A=get(prod,deco), L=window.MSDECOR&&MSDECOR.get(decoId(deco));
    if(!L||!L.services||!L.services.length) return {state:'nolist',text:deco+' has no branding prices yet. '+(ownDeco(deco)?'Add them in Organisations › '+deco+'.':'Merchsmith adds these.')};
    if(!A||!A.positions.length) return {state:'none',text:'Not set up yet: choose which of '+deco+'’s services brand this product.'};
    const n=A.positions.length, ov=A.positions.reduce((t,p)=>t+overrideCount(p),0);
    return {state:'set',text:n+' branded position'+(n===1?'':'s')+' priced from '+deco+'’s list'+(ov?' · '+ov+' price'+(ov===1?'':'s')+' changed for this product':'')}; }

  /* ---------- editor ---------- */
  let root=null, W=null, L=null, prod=null, deco=null, done=null, dirty=false;
  function open(p,decorator,onDone){
    prod=p; deco=decorator; done=onDone; dirty=false;
    L=window.MSDECOR?MSDECOR.get(decoId(deco)):null;
    W=JSON.parse(JSON.stringify(get(p,deco)||{positions:[],upc:''}));
    root=document.getElementById('pairModal'); if(!root){ root=document.createElement('div'); root.id='pairModal'; root.className='pr-scrim'; document.body.appendChild(root); }
    draw(); requestAnimationFrame(()=>root&&root.classList.add('open'));
    document.addEventListener('keydown',onKey); root.onclick=e=>{ if(e.target===root) close(); };
  }
  function onKey(e){ if(e.key==='Escape') close(); }
  function close(force){ if(!root) return; if(!force&&dirty&&!confirm('Close without saving your changes?')) return; const r=root; root=null; r.classList.remove('open'); setTimeout(()=>r.remove(),180); document.removeEventListener('keydown',onKey); }
  const newPos=()=>({id:'pp-'+Date.now().toString(36),svc:(L.services[0]||{}).id,position:'',w:'',h:'',band:'auto',ov:{per:{},stitchExtra:{},setup:''}});

  function posHTML(pos,pi){
    const M=methods(), S=svcOf(L,pos)||L.services[0]; if(!S) return ''; pos.svc=S.id; pos.ov=pos.ov||{per:{},stitchExtra:{},setup:''};
    const kind=MSPTABLE.kindOf(S,M), full=MSPTABLE.isFull(S,M), bi=bandIdx(S,pos), band=S.bands[bi]||{}, max=Math.max(1,+S.maxCol||1), cur=L.currency;
    const bandLbl=b=>b&&b.w?'up to '+b.w+' × '+b.h+' mm':'any size';
    const fits=!(pos.w||pos.h)||(+pos.w||0)<=(+band.w||Infinity)&&(+pos.h||0)<=(+band.h||Infinity);
    const cellRow=(row,label,sub)=>`<tr><th>${label}${sub?`<small>${sub}</small>`:''}</th>${L.breaks.map((b,i)=>{ const lv=num((band[row]||[])[i]), ov=num(pos.ov[row]&&pos.ov[row][b]);
        return `<td><input class="pr-in${ov!=null?' ov':''}" inputmode="decimal" data-ov="${pi}.${row}.${b}" value="${ov!=null?ov.toFixed(2):''}" placeholder="${lv!=null?lv.toFixed(2):'—'}" aria-label="${esc(label)} at ${b}+"><small class="pr-lv">${ov!=null&&lv!=null?'list '+money(lv,cur):''}</small></td>`; }).join('')}</tr>`;
    const calc=c=>`<tr class="calc"><th>${c} colours<small>1 colour × ${c}</small></th>${L.breaks.map(b=>{ const v=effRow(L,S,bi,pos,'per',b); return `<td><span class="pr-calc" data-prc="${pi}.${c}.${b}">${v==null?'—':money(v*c,cur)}</span></td>`; }).join('')}</tr>`;
    let rows='';
    if(kind==='stitch') rows=cellRow('per','Base price','Up to '+(+S.stitchBase||0).toLocaleString('en-GB')+' stitches')+cellRow('stitchExtra','Each extra 1,000 stitches','');
    else if(kind==='colour'){ rows=cellRow('per','1 colour',max>1?'More colours are worked out':''); for(let c=2;c<=max;c++) rows+=calc(c); }
    else rows=cellRow('per',MSPTABLE.nameOf(S,M),full?'Full colour, one price':'');
    const lsu=num(S.setup), osu=num(pos.ov.setup), n=overrideCount(pos);
    return `<div class="pr-pos">
      <div class="pr-bar">
        <label><span>Service</span><select data-pk="${pi}.svc">${L.services.map(x=>`<option value="${esc(x.id)}" ${x.id===S.id?'selected':''}>${esc(MSPTABLE.nameOf(x,M))}${x.name?' · '+esc(x.name):''}</option>`).join('')}</select></label>
        <label><span>Position</span><input data-pk="${pi}.position" value="${esc(pos.position)}" placeholder="e.g. Left chest"></label>
        <label><span>Print area (mm)</span><span class="pr-area"><input data-pk="${pi}.w" data-bi="${bi}" data-fit="${fits}" inputmode="decimal" value="${esc(pos.w)}" placeholder="W"><em>×</em><input data-pk="${pi}.h" data-bi="${bi}" data-fit="${fits}" inputmode="decimal" value="${esc(pos.h)}" placeholder="H"></span></label>
        <label><span>Price band</span><select data-pk="${pi}.band"><option value="auto" ${pos.band==='auto'?'selected':''}>Auto: ${esc(bandLbl(S.bands[MSPTABLE.bandFor(S,pos.w,pos.h)]))}</option>${S.bands.length>1?S.bands.map((b,i)=>`<option value="${i}" ${String(pos.band)===String(i)?'selected':''}>${esc(bandLbl(b))}</option>`).join(''):''}</select></label>
        <button type="button" class="pt-x" data-prm="${pi}" title="Remove this position" aria-label="Remove this position">×</button>
      </div>
      ${fits?'':`<p class="pr-warn">This print area is bigger than ${esc(deco)}’s largest band (${esc(bandLbl(band))}). Check the price with them.</p>`}
      <div class="pr-tw"><table class="pr-t"><thead><tr><th>Quantity</th>${L.breaks.map(b=>`<th>${(+b).toLocaleString('en-GB')}+</th>`).join('')}</tr></thead><tbody>${rows}
        <tr class="setup"><th>Setup<small>Per design${S.setupPerColour&&kind==='colour'?', per colour':''}</small></th><td colspan="${L.breaks.length}"><span class="pr-su"><em>${esc(cur)}</em><input class="pr-in${osu!=null?' ov':''}" inputmode="decimal" data-ovsu="${pi}" value="${osu!=null?osu.toFixed(2):''}" placeholder="${lsu!=null?lsu.toFixed(2):'0.00'}" aria-label="Setup"></span><small class="pr-lv" style="display:inline;margin-left:8px">${osu!=null&&lsu!=null?'list '+money(lsu,cur):''}</small></td></tr>
      </tbody></table></div>
      <div class="pr-foot">${n?`<span class="pr-yours">${n} price${n===1?'':'s'} changed for this product</span><button type="button" class="pt-link sm" data-preset="${pi}">Reset to list prices</button>`:`<span class="pr-list">Using ${esc(deco)}’s list prices. Type over any price to change it for this product.</span>`}</div>
    </div>`;
  }
  function delHTML(){
    const rules=(L.deliveryRules||[]), fromProd=num(prod&&(prod.carton||prod.cartonQty)), upc=num(W.upc)||fromProd;
    const R=rules.find(r=>r.mode==='carton');
    return `<section class="pr-card"><h3>Delivery to the customer</h3>
      <p class="pr-sub">${esc(deco)} charges ${rules.length?rules.map(r=>`<b>${esc(r.country)}</b>: ${esc(r.mode==='carton'?'per carton':r.mode==='product'?'the same as the product’s delivery':r.mode==='qty'?'a fixed price by quantity':'nothing')}`).join(' · '):'nothing set yet'}. Getting the blanks to ${esc(deco)} is the product’s own delivery, so this line has two deliveries.</p>
      ${R?`<label class="pr-upc"><span>Units per carton for this product</span><input data-upc inputmode="numeric" value="${esc(W.upc)}" placeholder="${fromProd?fromProd+' (product data)':(num(R.perCarton)?R.perCarton+' ('+esc(deco)+' default)':'Not known')}"></label>
        <div class="pr-dex" id="prDex">${dexHTML(R,upc||num(R.perCarton))}</div>`:''}</section>`;
  }
  function dexHTML(R,upc){ if(!upc) return '<span class="pr-list">Add the units per carton to see delivery costs.</span>';
    return `<span class="pr-dexl">${esc(R.country)}, at ${upc} per carton:</span>`+L.breaks.map(q=>{ const r=MSDECOR.deliveryCost(L,R.country,q,{cartonQty:upc}); return `<span class="pr-dexc"><b>${(+q).toLocaleString('en-GB')}</b>${r&&r.cost!=null?money(r.cost,L.currency):'—'}<small>${r&&r.pallets?r.pallets+' pallet'+(r.pallets>1?'s':''):(r&&r.cartons||'—')+' ctn'}</small></span>`; }).join(''); }

  let drawing=false;
  function draw(){ if(drawing||!root) return;
    // commit the focused field first, so its change doesn't fire mid-rebuild
    // remember the focused field so it can be focused again after the rebuild
    const ae=document.activeElement, keyOf=e=>e&&e.dataset?['pk','ov','ovsu'].map(k=>e.dataset[k]!=null?'[data-'+k+'="'+e.dataset[k]+'"]':'').find(Boolean)||(e.hasAttribute&&e.hasAttribute('data-upc')?'[data-upc]':''):'';
    const sel=ae&&root.contains(ae)?keyOf(ae):'';
    drawing=true; try{ if(sel&&ae.blur) ae.blur(); } finally{ drawing=false; }
    drawing=true; try{ drawInner(); } finally{ drawing=false; }
    if(sel){ const n=root.querySelector(sel); if(n){ n.focus(); if(n.select&&n.tagName==='INPUT') try{ n.select(); }catch(e){} } } }
  function drawInner(){
    const head=`<div class="pr-hd"><div><h2>Branding prices · ${esc(pname(prod))}</h2><p>Branded by <b>${esc(deco)}</b>. Prices come from ${esc(deco)}’s list, ${ownDeco(deco)?'which your team keeps (Organisations › '+esc(deco)+')':'which Merchsmith keeps up to date'}. Change any price for this product and it’s saved for this product only; prices you leave alone follow the list.</p></div><button class="pr-x" data-prclose aria-label="Close">×</button></div>`;
    if(!L||!(L.services||[]).length){ root.innerHTML=`<div class="pr-m">${head}<div class="pr-body"><section class="pr-card"><p>${esc(deco)} has no branding prices yet. ${ownDeco(deco)?'Add them in Organisations › '+esc(deco)+' › Branding prices.':'Merchsmith adds a decorator’s prices; until then, enter branding costs in Store › product › Your prices.'}</p></section></div><div class="pr-ft"><button class="btn" data-prclose>Close</button></div></div>`;
      root.querySelectorAll('[data-prclose]').forEach(b=>b.onclick=()=>close(true)); return; }
    if(!W.positions.length) W.positions.push(newPos());
    root.innerHTML=`<div class="pr-m" role="dialog" aria-modal="true">${head}
      <div class="pr-body"><section class="pr-card"><h3>Branded positions</h3><p class="pr-sub">One for each place this product is branded. The print area picks ${esc(deco)}’s price band.</p>
        ${W.positions.map(posHTML).join('')}<button type="button" class="pt-link" data-padd>＋ Add branded position</button></section>
        ${delHTML()}</div>
      <div class="pr-ft"><span class="pr-msg" id="prMsg"></span><button class="btn ghost" data-prclose>Cancel</button><button class="btn" data-prsave>Save</button></div></div>`;
    wire();
  }
  function recalc(pi){ const pos=W.positions[pi], S=svcOf(L,pos); if(!S) return; const bi=bandIdx(S,pos);
    root.querySelectorAll(`[data-prc^="${pi}."]`).forEach(el=>{ const [,c,b]=el.dataset.prc.split('.'); const v=effRow(L,S,bi,pos,'per',+b); el.textContent=v==null?'—':money(v*(+c),L.currency); }); }
  function wire(){
    root.querySelectorAll('[data-prclose]').forEach(b=>b.onclick=()=>close());
    root.querySelectorAll('[data-pk]').forEach(el=>{ const [pi,k]=el.dataset.pk.split('.'), pos=W.positions[+pi];
      const structural=el.tagName==='SELECT';
      el.addEventListener(structural?'change':'input',()=>{ pos[k]=structural?el.value:(k==='position'?el.value:el.value.replace(/[^0-9.]/g,'')); dirty=true;
        if(k==='svc'){ pos.ov={per:{},stitchExtra:{},setup:''}; pos.band='auto'; }
        if(structural) draw(); });
      // redraw for the band once the print area is left, not between W and H (keeps Tab working)
      // the band follows the print area: rebuild only if it changes (focus is restored)
      if(k==='w'||k==='h') el.addEventListener('change',()=>setTimeout(()=>{ const S=svcOf(L,pos); if(!S) return; const was=+el.dataset.bi;
        const now=bandIdx(S,pos), b=S.bands[now]||{}, fit=!(pos.w||pos.h)||(+pos.w||0)<=(+b.w||Infinity)&&(+pos.h||0)<=(+b.h||Infinity);
        if(now!==was||String(fit)!==el.dataset.fit) draw(); },0)); });
    root.querySelectorAll('[data-ov]').forEach(el=>el.addEventListener('input',()=>{ const [pi,row,b]=el.dataset.ov.split('.'), pos=W.positions[+pi];
      pos.ov[row]=pos.ov[row]||{}; const v=el.value.replace(/[^0-9.]/g,''); if(v==='') delete pos.ov[row][b]; else pos.ov[row][b]=v; el.classList.toggle('ov',v!==''); dirty=true; recalc(+pi); }));
    // after an edit, refresh the "list £" note and the changed count in place (no redraw, so Tab moves on)
    root.querySelectorAll('[data-ov],[data-ovsu]').forEach(el=>el.addEventListener('change',()=>{ const pi=+(el.dataset.ov||el.dataset.ovsu).split('.')[0], pos=W.positions[pi];
      const v=num(el.value.replace(/[^0-9.]/g,'')); if(v!=null) el.value=v.toFixed(2); el.classList.toggle('ov',v!=null);
      const lv=el.parentNode.querySelector('.pr-lv')||el.closest('td').querySelector('.pr-lv'); if(lv) lv.textContent=v!=null&&el.placeholder&&el.placeholder!=='—'?'list '+money(+el.placeholder,L.currency):'';
      const n=overrideCount(pos), ft=root.querySelectorAll('.pr-pos')[pi]&&root.querySelectorAll('.pr-pos')[pi].querySelector('.pr-foot');
      if(ft){ ft.innerHTML=n?`<span class="pr-yours">${n} price${n===1?'':'s'} changed for this product</span><button type="button" class="pt-link sm" data-preset="${pi}">Reset to list prices</button>`:`<span class="pr-list">Using ${esc(deco)}’s list prices. Type over any price to change it for this product.</span>`;
        const rb=ft.querySelector('[data-preset]'); if(rb) rb.onclick=()=>{ W.positions[pi].ov={per:{},stitchExtra:{},setup:''}; dirty=true; draw(); }; } }));
    root.querySelectorAll('[data-ovsu]').forEach(el=>el.addEventListener('input',()=>{ W.positions[+el.dataset.ovsu].ov.setup=el.value.replace(/[^0-9.]/g,''); dirty=true; }));
    root.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{ W.positions[+b.dataset.preset].ov={per:{},stitchExtra:{},setup:''}; dirty=true; draw(); });
    root.querySelectorAll('[data-prm]').forEach(b=>b.onclick=()=>{ W.positions.splice(+b.dataset.prm,1); dirty=true; draw(); });
    const add=root.querySelector('[data-padd]'); if(add) add.onclick=()=>{ W.positions.push(newPos()); dirty=true; draw(); };
    const u=root.querySelector('[data-upc]'); if(u) u.addEventListener('input',()=>{ W.upc=u.value.replace(/[^0-9]/g,''); dirty=true; const R=(L.deliveryRules||[]).find(r=>r.mode==='carton'); const d=root.querySelector('#prDex'); if(d&&R) d.innerHTML=dexHTML(R,num(W.upc)||num(prod&&(prod.carton||prod.cartonQty))||num(R.perCarton)); });
    const sv=root.querySelector('[data-prsave]'); if(sv) sv.onclick=()=>{
      if(W.positions.some(p=>!String(p.position||'').trim())){ root.querySelector('#prMsg').textContent='Name each position, e.g. Front'; return; }
      W.positions.forEach(p=>{ ['per','stitchExtra'].forEach(r=>{ const o=p.ov[r]||{}; Object.keys(o).forEach(k=>{ if(num(o[k])==null) delete o[k]; else o[k]=+o[k]; }); }); p.ov.setup=num(p.ov.setup)==null?'':+p.ov.setup; });
      W.at=new Date().toISOString(); W.by=who();
      if(!put(prod,deco,W)){ root.querySelector('#prMsg').textContent='Couldn’t save: browser storage is full'; return; }
      close(true); const t=document.getElementById('toast'); if(t){ t.textContent='Branding prices saved for '+pname(prod); t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2400); }
      if(done) done(); };
  }

  (function(){ const st=document.createElement('style'); st.textContent=`
    .pr-scrim{position:fixed;inset:0;background:rgba(22,24,28,.5);backdrop-filter:blur(3px);z-index:1450;opacity:0;transition:opacity .18s;} .pr-scrim.open{opacity:1;}
    .pr-m{position:fixed;inset:24px;max-width:1120px;margin:0 auto;background:var(--paper,#f7f6f2);border-radius:18px;box-shadow:0 26px 70px rgba(20,22,45,.32);display:flex;flex-direction:column;overflow:hidden;}
    .pr-hd{display:flex;gap:16px;align-items:flex-start;padding:20px 26px 16px;background:#fff;border-bottom:1px solid var(--line-soft,#e4e7ec);}
    .pr-hd h2{font-family:var(--serif);font-weight:500;font-size:23px;margin:0 0 4px;} .pr-hd p{margin:0;font-size:13px;color:var(--ink-2,#555);line-height:1.5;max-width:780px;}
    .pr-x{margin-left:auto;width:32px;height:32px;border:0;background:none;font-size:24px;line-height:1;color:var(--ink-3,#888);cursor:pointer;}
    .pr-body{flex:1;overflow-y:auto;padding:18px 26px 28px;}
    .pr-card{background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:14px;padding:16px 18px;margin-bottom:14px;} .pr-card h3{font-size:14.5px;font-weight:800;margin:0 0 6px;}
    .pr-sub{font-size:12.5px;color:var(--ink-3,#888);margin:0 0 12px;line-height:1.5;}
    .pr-pos{border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:#fcfcfe;}
    .pr-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;}
    .pr-bar label>span{display:block;font-size:11px;font-weight:700;color:var(--ink-3,#888);margin-bottom:3px;}
    .pr-bar input,.pr-bar select,.pr-upc input{font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:6px 8px;background:#fff;}
    .pr-bar select{min-width:170px;} .pr-bar input{width:140px;} .pr-area{display:inline-flex;align-items:center;gap:4px;} .pr-area input{width:60px!important;} .pr-area em{font-style:normal;color:var(--ink-3,#888);}
    .pr-bar .pt-x{margin-left:auto;}
    .pr-warn{margin:10px 0 0;font-size:12.5px;color:#8a5a00;background:#fbeccd;border-radius:8px;padding:7px 10px;}
    .pr-tw{overflow-x:auto;margin-top:10px;border:1px solid var(--line-soft,#e4e7ec);border-radius:10px;background:#fff;}
    .pr-t{border-collapse:collapse;width:100%;min-width:620px;font-size:13px;} .pr-t th,.pr-t td{padding:6px;border-bottom:1px solid var(--line-soft,#e4e7ec);text-align:left;vertical-align:top;}
    .pr-t thead th{background:var(--paper,#f4f3ef);font-size:11.5px;color:var(--ink-3,#888);font-weight:800;text-align:right;} .pr-t thead th:first-child{text-align:left;}
    .pr-t tbody th{min-width:150px;font-weight:700;} .pr-t th small{display:block;font-size:11px;font-weight:500;color:var(--ink-3,#888);}
    .pr-in{width:74px;text-align:right;font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:8px;padding:5px 7px;font-variant-numeric:tabular-nums;}
    .pr-in::placeholder{color:#8a8f99;} .pr-in.ov{border-color:var(--periwinkle,#8c96d8);background:#f3f4ff;font-weight:700;}
    .pr-lv{display:block;font-size:10.5px;color:var(--ink-3,#888);text-align:right;width:74px;margin-top:2px;}
    .pr-calc{display:block;width:74px;text-align:right;padding:6px 8px;color:var(--ink-3,#888);box-sizing:border-box;}
    .pr-su{display:inline-flex;align-items:center;gap:6px;} .pr-su em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--ink-3,#888);}
    .pr-foot{display:flex;align-items:center;gap:12px;margin-top:8px;font-size:12.5px;} .pr-yours{font-weight:700;color:var(--periwinkle-deep,#4E5BA6);} .pr-list{color:var(--ink-3,#888);}
    .pr-upc{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--ink-2,#555);} .pr-upc input{width:200px;}
    .pr-dex{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;font-size:12px;}
    .pr-dexl{color:var(--ink-3,#888);width:100%;} .pr-dexc{min-width:84px;border:1px solid var(--line-soft,#e4e7ec);border-radius:8px;padding:5px 8px;font-weight:800;}
    .pr-dexc b{display:block;font-size:11px;color:var(--ink-3,#888);font-weight:700;} .pr-dexc small{display:block;font-weight:500;color:var(--ink-3,#888);}
    .pr-ft{display:flex;align-items:center;gap:10px;padding:14px 26px;background:#fff;border-top:1px solid var(--line-soft,#e4e7ec);} .pr-msg{margin-right:auto;font-size:12.5px;font-weight:700;color:#b3261e;}
    .pp-twosup>.pp-pair{flex:1 1 100%;display:flex;flex-direction:row;align-items:center;gap:14px;border-top:1px solid var(--g200,#e4e7ec);padding-top:10px;min-width:0;}
    .pp-pair>div{flex:1;min-width:220px;display:flex;flex-direction:column;gap:2px;}
    .pp-pair-none b,.pp-pair-nolist b{font-weight:500;color:var(--g600,#475467);}
    @media (max-width:900px){ .pr-m{inset:0;border-radius:0;} }
  `; document.head.appendChild(st); })();

  return { decoId, get, open, summary, price, delivery, info };
})();
