/* ============================================================
   sus-editor.js — see and edit the sustainability data behind a product (Nov 2026)
   Platform Admin: saves straight away (MSSUSDATA.saveProduct), with history and "revert to feed".
   Supplier:       submits for review (MSSUSDATA.submitProduct); the score only changes once approved.
   Leaving a pillar switched off = no data → "Data NA", scored 0.
   The live score preview recalculates as you type, using the current scoring rules.
   window.MSSUSED: open(p,{mode:'admin'|'supplier'|'view', who, supplier, onDone}) · drawerSection(p)
                   diffHTML(before, after) · reviewOpen(request, onDone)
   ============================================================ */
window.MSSUSED=window.MSSUSED||(function(){
  const M=()=>window.MSSUS, D=()=>window.MSSUSDATA;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const TIERS=[['A','A · Independent certificate, audit or test'],['B','B · Detailed supplier declaration'],['C','C · Unsupported claim']];
  const ROUTES=[['takeback','Take-back or reuse scheme'],['kerbside','Common recycling collection'],['specialist','Specialist recycling point'],['general','General waste']];
  // field definitions per pillar: [key, label, type, opts]
  const F={
    origin:[['country','Country of final manufacture','country'],['factory','Factory named / verified','bool'],['evidence','Evidence','tier']],
    materials:[['composition','Composition','text','e.g. 100% recycled cotton'],['recycledPct','Recycled content %','num'],['renewablePct','Renewable content %','num'],['traceable','Traceable source','bool'],['chemistryConcern','Chemistry concern recorded','bool'],['evidence','Evidence','tier']],
    longevity:[['lifeYears','Expected life (years)','num'],['warrantyYears','Warranty (years)','num'],['repairable','Repairable / spare parts','bool'],['disposable','Disposable by design','bool'],['evidence','Evidence','tier']],
    packaging:[['materials','Packaging','text','e.g. Recycled card box'],['recycledPct','Recycled content %','num'],['plasticFree','Plastic-free','bool'],['recyclable','Widely recyclable','bool'],['minimal','Minimal / right-sized','bool'],['hardToRecycle','Hard to recycle (multi-material)','bool'],['evidence','Evidence','tier']],
    endOfLife:[['route','Route','route'],['separable','Parts separate easily','bool'],['guidance','Disposal guidance given','bool'],['text','What to tell the customer','text','e.g. Take to a textiles bank'],['evidence','Evidence','tier']]};
  const clone=o=>JSON.parse(JSON.stringify(o||{}));
  const fieldHTML=(pk,[k,l,t,ph],v)=>{ const n=`data-f="${pk}.${k}"`;
    if(t==='bool') return `<label class="se-chk"><input type="checkbox" ${n}${v?' checked':''}> ${l}</label>`;
    if(t==='tier') return `<label class="se-f"><span>${l}</span><select ${n}>${TIERS.map(([a,b])=>`<option value="${a}"${v===a?' selected':''}>${b}</option>`).join('')}</select></label>`;
    if(t==='route') return `<label class="se-f"><span>${l}</span><select ${n}>${ROUTES.map(([a,b])=>`<option value="${a}"${v===a?' selected':''}>${b}</option>`).join('')}</select></label>`;
    if(t==='country'){ const C=Object.keys(M().rules().epi).sort(); return `<label class="se-f"><span>${l}</span><input list="seCountries" ${n} value="${esc(v||'')}" placeholder="Start typing a country"><datalist id="seCountries">${C.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>`; }
    return `<label class="se-f"><span>${l}</span><input ${t==='num'?'type="number" step="0.1" min="0"':''} ${n} value="${esc(v==null?'':v)}" placeholder="${esc(ph||'')}"></label>`; };

  function formHTML(rec,ro){ const P=M().PILLARS;
    return P.map(Pi=>{ const d=rec[Pi.k], on=!!d;
      return `<section class="se-p${on?'':' off'}" data-p="${Pi.k}"><header><label class="se-tog"><input type="checkbox" data-on="${Pi.k}"${on?' checked':''}${ro?' disabled':''}><span></span></label><b>${esc(Pi.t)}</b><em data-ps="${Pi.k}"></em><small>${on?'':'No data · scores 0 (Data NA)'}</small></header>
        <div class="se-grid">${F[Pi.k].map(f=>fieldHTML(Pi.k,f,(d||{})[f[0]])).join('')}</div></section>`; }).join('')
      +`<section class="se-p" data-p="certs"><header><b>Product certifications</b><small>Listed, not scored. Manufacturer certifications are saved against the supplier.</small></header>
        <div class="se-certs">${(rec.certifications||[]).map((c,i)=>certRow(c,i)).join('')}</div>${ro?'':'<button type="button" class="se-add" data-addcert>+ Add certification</button>'}</section>
      <section class="se-p" data-p="more"><header><b>More information</b><small>Shown on the panel, not scored.</small></header>
        <div class="se-grid"><label class="se-f wide"><span>Extra information</span><textarea data-f="extra" rows="2">${esc(rec.extra||'')}</textarea></label>
        <label class="se-f wide"><span>Manufacturer initiatives (one per line; add “(verified)” if independently verified)</span><textarea data-f="initiatives" rows="2">${esc((rec.initiatives||[]).map(i=>i.t+(i.verified?' (verified)':'')).join('\n'))}</textarea></label></div></section>`; }
  const certRow=(c,i)=>{ const L=M().certLib?M().certLib():[]; return `<div class="se-cert" data-ci="${i}"><input list="seCertLib" data-cn value="${esc(c.name||'')}" placeholder="Certification"><datalist id="seCertLib">${L.map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist>
    <select data-cs><option value="product"${c.scope==='product'?' selected':''}>Product</option><option value="material"${c.scope==='material'?' selected':''}>Material</option></select><input data-ciss value="${esc(c.issuer||'')}" placeholder="Issuer"><button type="button" data-crm aria-label="Remove">×</button></div>`; };

  function read(root){ const rec={};
    M().PILLARS.forEach(P=>{ if(!root.querySelector(`[data-on="${P.k}"]`).checked) return; const o={};
      F[P.k].forEach(([k,,t])=>{ const el=root.querySelector(`[data-f="${P.k}.${k}"]`); if(!el) return;
        o[k]=t==='bool'?el.checked:t==='num'?(el.value===''?null:+el.value):el.value.trim(); });
      // a pillar switched on but without its key field is still "no data"
      const key={origin:'country',materials:'composition',longevity:'lifeYears',packaging:'materials',endOfLife:'route'}[P.k];
      if(o[key]!==''&&o[key]!=null) rec[P.k]=o; });
    rec.certifications=[...root.querySelectorAll('.se-cert')].map(r=>({name:r.querySelector('[data-cn]').value.trim(),scope:r.querySelector('[data-cs]').value,issuer:r.querySelector('[data-ciss]').value.trim()})).filter(c=>c.name);
    rec.extra=root.querySelector('[data-f="extra"]').value.trim();
    rec.initiatives=root.querySelector('[data-f="initiatives"]').value.split('\n').map(x=>x.trim()).filter(Boolean).map(t=>({t:t.replace(/\s*\(verified\)\s*$/i,''),verified:/\(verified\)\s*$/i.test(t)}));
    return rec; }
  // score a record without saving it
  let PREV=0;
  function scoreRec(p,rec){ const D0=D(), g=D0.get, id=p.id+'__prev'+(++PREV); D0.get=(x,q)=>x===id?rec:g(x,q); const s=M().score(Object.assign({},p,{id})); D0.get=g; return s; }

  function open(p,o){ o=o||{}; const mode=o.mode||'admin', ro=mode==='view'; const src=D().source(p.id), rec=clone(D().get(p.id,p));
    const pend=D().pending(r=>r.pid===p.id)[0];
    const w=document.createElement('div'); w.className='se-scrim';
    w.innerHTML=`<div class="se-modal" role="dialog" aria-label="Sustainability data"><div class="se-hd"><div><h2>${esc(p.name)}</h2><span>${esc(p.supplier||'')} · ${esc(String(p.id).toUpperCase())} · Data from ${src.via==='admin'?'Platform Admin edit'+(src.by?' ('+esc(src.by)+')':''):src.via==='supplier'?'supplier change, approved':src.via==='feed'?'the supplier feed':'sample data'}</span></div><button class="se-x" aria-label="Close">×</button></div>
      ${pend?`<div class="se-note">A change from ${esc(pend.supplier)} is waiting for review (${new Date(pend.at).toLocaleDateString('en-GB')}). ${mode==='supplier'?'Submitting again replaces it.':'Approve or reject it in Sustainability › Review.'}</div>`:''}
      ${mode==='supplier'?'<div class="se-note">Changes are reviewed by Merchsmith before the score updates. Attach or link evidence where you can — claims without evidence are capped at 2/5.</div>':''}
      <div class="se-body"><div class="se-form">${formHTML(rec,ro)}</div>
        <aside class="se-side"><div class="se-score" data-live></div>
          ${mode==='supplier'?`<label class="se-f wide"><span>Evidence (links or document names)</span><textarea data-ev rows="3" placeholder="e.g. GRS certificate TE-123456, test report link"></textarea></label><label class="se-f wide"><span>Note to Merchsmith</span><textarea data-nt rows="2"></textarea></label>`:''}
          ${mode==='admin'?`<div class="se-hist"><b>History</b>${(D().history(p.id).slice(0,6).map(h=>`<p>${new Date(h.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})} · ${esc(h.what)} <small>${esc(h.by||'')}</small></p>`).join(''))||'<p>No changes yet — showing the supplier feed.</p>'}</div>`:''}
        </aside></div>
      <div class="se-ft">${mode==='admin'&&src.via==='admin'?'<button class="se-btn ghost" data-revert>Revert to supplier feed</button>':''}<span></span><button class="se-btn ghost" data-close>${ro?'Close':'Cancel'}</button>${ro?'':`<button class="se-btn" data-save>${mode==='supplier'?'Submit for review':'Save changes'}</button>`}</div></div>`;
    document.body.appendChild(w); const $=s=>w.querySelector(s);
    const live=()=>{ const r=read(w), s=scoreRec(p,r); $('[data-live]').innerHTML=`<span>Score with these details</span><b>${s.shown}<small>/100</small></b><em>${esc(s.label)} · evidence ${esc(s.completeness.toLowerCase())}</em>
        <div class="se-pl">${s.pillars.map(x=>`<div><span>${esc(x.t.replace(' (EPI)',''))}</span><i><u style="width:${x.score/5*100}%"></u></i><b>${x.na?'NA':x.score}</b></div>`).join('')}</div>`;
      s.pillars.forEach(x=>{ const e=w.querySelector(`[data-ps="${x.k}"]`); if(e) e.textContent=x.na?'':x.score+'/5 · '+(Math.round(x.points*10)/10)+' of '+x.weight+' pts'; }); };
    if(ro) w.querySelectorAll('input,select,textarea').forEach(i=>i.disabled=true);
    w.addEventListener('input',live); w.addEventListener('change',e=>{ const t=e.target.closest('[data-on]'); if(t){ const s=t.closest('.se-p'); s.classList.toggle('off',!t.checked); s.querySelector('small').textContent=t.checked?'':'No data · scores 0 (Data NA)'; } live(); });
    w.addEventListener('click',e=>{
      if(e.target===w||e.target.closest('.se-x,[data-close]')){ w.remove(); return; }
      if(e.target.closest('[data-addcert]')){ const box=w.querySelector('.se-certs'); box.insertAdjacentHTML('beforeend',certRow({scope:'product'},box.children.length)); return; }
      const rm=e.target.closest('[data-crm]'); if(rm){ rm.closest('.se-cert').remove(); live(); return; }
      if(e.target.closest('[data-revert]')){ D().revert(p.id,o.who); w.remove(); if(o.onDone) o.onDone('reverted'); return; }
      if(e.target.closest('[data-save]')){ const r=read(w);
        if(mode==='supplier'){ D().submitProduct(p.id,r,{by:o.who||'Supplier',supplier:o.supplier||p.supplier,note:$('[data-nt]').value.trim(),evidence:$('[data-ev]').value.trim()}); w.remove(); if(o.onDone) o.onDone('submitted'); }
        else { D().saveProduct(p.id,r,o.who||'Platform Admin','admin'); w.remove(); if(o.onDone) o.onDone('saved'); } } });
    live(); }

  // what changed between two records, in words
  function diffHTML(a,b,p){ a=a||{}; b=b||{}; const rows=[];
    M().PILLARS.forEach(P=>{ const x=a[P.k], y=b[P.k];
      if(!x&&!y) return; if(!x){ rows.push([P.t,'No data','Added']); return; } if(!y){ rows.push([P.t,'Had data','Removed (Data NA)']); return; }
      F[P.k].forEach(([k,l])=>{ if(JSON.stringify(x[k])!==JSON.stringify(y[k])) rows.push([P.t+' · '+l,fmt(x[k]),fmt(y[k])]); }); });
    const cn=r=>(r.certifications||[]).map(c=>c.name).join(', ')||'—'; if(cn(a)!==cn(b)) rows.push(['Product certifications',cn(a),cn(b)]);
    if((a.extra||'')!==(b.extra||'')) rows.push(['Extra information',a.extra||'—',b.extra||'—']);
    const sa=p?scoreRec(p,a):null, sb=p?scoreRec(p,b):null;
    return `${sa?`<div class="se-dscore"><span>Score</span><b>${sa.shown}</b><i>→</i><b>${sb.shown}</b><em class="${sb.shown>=sa.shown?'up':'down'}">${sb.shown>=sa.shown?'+':''}${sb.shown-sa.shown}</em></div>`:''}
      <div class="se-diff">${rows.map(r=>`<div><span>${esc(r[0])}</span><s>${esc(r[1])}</s><b>${esc(r[2])}</b></div>`).join('')||'<p>No differences.</p>'}</div>`; }
  const fmt=v=>v===true?'Yes':v===false?'No':v==null||v===''?'—':String(v);

  // a "Sustainability" block for the admin product database drawer
  function drawerSection(p){ if(!M()) return ''; const s=M().score(p), src=D().source(p.id), pend=D().pending(r=>r.pid===p.id).length;
    return `<div class="dwr-sec se-dsec"><h4>Sustainability · Evermerch</h4><div class="se-dline"><b>${s.shown}<small>/100</small></b><span>${esc(s.label)} · evidence ${esc(s.completeness.toLowerCase())}<br><small>Data from ${src.via==='admin'?'Platform Admin edit':src.via==='supplier'?'approved supplier change':'supplier feed'}${pend?' · <b style="color:#9a6b1f">change waiting for review</b>':''}</small></span>
      <button class="btn sm" type="button" data-se-edit="${esc(p.id)}">Edit sustainability data</button></div>
      <div class="se-pl">${s.pillars.map(x=>`<div><span>${esc(x.t.replace(' (EPI)',''))}</span><i><u style="width:${x.score/5*100}%"></u></i><b>${x.na?'NA':x.score}</b></div>`).join('')}</div></div>`; }
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-se-edit]'); if(!b) return; const p=window.MSCAT&&MSCAT.get(b.dataset.seEdit); if(!p) return;
    open(p,{mode:'admin',who:'Platform Admin',onDone:()=>{ const sec=b.closest('.se-dsec'); if(sec) sec.outerHTML=drawerSection(p); }}); });

  const css=`.se-scrim{position:fixed;inset:0;background:rgba(20,22,45,.45);z-index:1900;display:grid;place-items:start center;padding:4vh 16px;overflow:auto;font-family:var(--sans);}
  .se-modal{background:var(--paper,#f4f5f8);border-radius:20px;width:min(1100px,100%);box-shadow:0 30px 80px rgba(20,22,45,.35);color:var(--ink);}
  .se-hd{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:20px 24px 12px;} .se-hd h2{font-family:var(--serif);font-weight:500;font-size:26px;margin:0;} .se-hd span{font-size:12.5px;color:var(--muted);}
  .se-x{border:0;background:none;font-size:28px;color:var(--muted);cursor:pointer;line-height:1;}
  .se-note{margin:0 24px 10px;background:#fbeccd;color:#6f4d13;border-radius:11px;padding:10px 14px;font-size:13px;}
  .se-body{display:grid;grid-template-columns:1fr 300px;gap:18px;padding:4px 24px 12px;align-items:start;} @media(max-width:900px){.se-body{grid-template-columns:1fr;}}
  .se-form{display:flex;flex-direction:column;gap:12px;}
  .se-p{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:12px 16px;} .se-p header{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;}
  .se-p header b{font-family:var(--serif);font-weight:500;font-size:18px;} .se-p header em{font-style:normal;font-size:12px;font-weight:800;color:var(--green-deep,#1d7c4d);} .se-p header small{font-size:12px;color:var(--muted);margin-left:auto;}
  .se-p.off .se-grid{opacity:.4;pointer-events:none;} .se-p.off header small{color:#b3261e;font-weight:700;}
  .se-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px 14px;}
  .se-f{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:var(--ink-2);} .se-f.wide{grid-column:1/-1;}
  .se-f input,.se-f select,.se-f textarea{font:inherit;font-size:13.5px;font-weight:500;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 10px;background:#fff;color:var(--ink);width:100%;}
  .se-chk{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;align-self:end;padding-bottom:8px;}
  .se-tog{position:relative;width:36px;height:21px;flex:none;} .se-tog input{display:none;} .se-tog span{position:absolute;inset:0;border-radius:999px;background:var(--line-soft);cursor:pointer;transition:.15s;}
  .se-tog span::after{content:"";position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;background:#fff;transition:.15s;} .se-tog input:checked+span{background:var(--green-deep,#1d7c4d);} .se-tog input:checked+span::after{left:18px;}
  .se-cert{display:grid;grid-template-columns:1.4fr 120px 1fr 30px;gap:8px;margin-bottom:6px;} .se-cert input,.se-cert select{font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:9px;padding:6px 9px;}
  .se-cert button{border:0;background:none;font-size:20px;color:var(--muted);cursor:pointer;} .se-add{border:0;background:none;font:inherit;font-weight:700;color:var(--periwinkle-deep);cursor:pointer;padding:4px 0;}
  .se-side{position:sticky;top:10px;display:flex;flex-direction:column;gap:12px;}
  .se-score{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;} .se-score>span{font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);}
  .se-score>b{display:block;font-family:var(--serif);font-weight:500;font-size:44px;line-height:1.05;} .se-score>b small{font-size:18px;color:var(--muted);} .se-score>em{font-style:normal;font-size:13px;font-weight:700;color:var(--ink-2);}
  .se-pl{display:flex;flex-direction:column;gap:6px;margin-top:10px;} .se-pl>div{display:grid;grid-template-columns:96px 1fr 26px;gap:8px;align-items:center;font-size:12px;}
  .se-pl i{height:8px;border-radius:999px;background:var(--paper-2);overflow:hidden;} .se-pl u{display:block;height:100%;background:var(--green-deep,#1d7c4d);border-radius:999px;} .se-pl b{text-align:right;}
  .se-hist{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:12px 14px;font-size:12.5px;} .se-hist p{margin:6px 0 0;color:var(--ink-2);} .se-hist small{color:var(--muted);}
  .se-ft{display:flex;align-items:center;gap:10px;padding:12px 24px 20px;} .se-ft span{flex:1;}
  .se-btn{font:inherit;font-size:14px;font-weight:700;border:0;border-radius:11px;padding:10px 18px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;} .se-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);}
  .se-dscore{display:flex;align-items:baseline;gap:10px;font-size:13px;margin-bottom:10px;} .se-dscore b{font-family:var(--serif);font-weight:500;font-size:26px;} .se-dscore em{font-style:normal;font-weight:800;} .se-dscore em.up{color:var(--green-deep,#1d7c4d);} .se-dscore em.down{color:#b3261e;}
  .se-diff>div{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;padding:7px 0;border-top:1px solid var(--paper-2);font-size:13px;} .se-diff span{font-weight:700;} .se-diff s{color:var(--muted);} .se-diff b{color:var(--green-deep,#1d7c4d);}
  .se-dline{display:flex;align-items:center;gap:14px;flex-wrap:wrap;} .se-dline>b{font-family:var(--serif);font-weight:500;font-size:32px;} .se-dline>b small{font-size:14px;color:var(--muted);} .se-dline>span{flex:1;font-size:13px;font-weight:700;} .se-dline small{font-weight:500;color:var(--muted);}`;
  const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st);
  return {open,drawerSection,diffHTML,scoreRec,FIELDS:F};
})();
