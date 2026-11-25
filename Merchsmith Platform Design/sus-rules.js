/* ============================================================
   sus-rules.js — "How products are scored": the public Evermerch scoring rules page (Nov 2026)
   Shown at Merchsmith Page.html?p=evermerch-scoring on every distributor's store (store chrome),
   linked from the panel's (i) text and, if the distributor switches it on, from their
   Environmental footprint page. Only Platform Admin can edit it (Sustainability › Rules page).
   Text comes from the Evermerch scoring handover, rewritten for buyers. Figures (weights, labels,
   tier-C cap, rules version, EPI edition, the worked example) are live from MSSUS.rules(), so the
   page always matches the rules actually in use.
   Store: localStorage 'ms-sus-rulespage' (admin edits) · window.MSSUSRULES: get() · save(o) · reset()
          · html() · editorHTML() · readEditor(root) · URL
   Body text: blank line = new paragraph · lines starting "- " = bullets · {cap} {version} {epi} {updated} are filled in.
   ============================================================ */
window.MSSUSRULES=window.MSSUSRULES||(function(){
  const KEY='ms-sus-rulespage', URL='Merchsmith Page.html?p=evermerch-scoring';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const clone=o=>JSON.parse(JSON.stringify(o));
  const DEFAULT={
    title:'How products are scored',
    standfirst:'Every product in our store carries an Evermerch sustainability score out of 100. This page explains exactly how that score is worked out, what counts as evidence, and what happens when information is missing.',
    sections:[
      {id:'about',h:'What the score is',body:'The score gives one consistent, evidence-led view of every product, whatever it is — a pen, a tote or a power bank are all assessed the same way.\n\nIt describes the product itself: where it is made, what it is made from, how long it lasts, how it is packed and what happens to it at the end of its life. It is not a rating of the general reputation of the company that makes it.'},
      {id:'principles',h:'Our principles',body:'- Every product is assessed against the same five pillars, on the same 0–5 scale, with the same weights.\n- Facts we can verify are kept separate from claims, certifications and company initiatives.\n- Missing information is never treated as a good sign. A pillar with no information scores 0.\n- Every score can be traced back to the facts, the evidence and the version of the rules behind it.'},
      {id:'calc',h:'How the score is worked out',body:'Each pillar is scored from 0 to 5 against the fixed descriptions further down this page. That score is then turned into points: the pillar score ÷ 5 × the pillar’s weight. The points from all five pillars add up to the overall score out of 100.\n\nThe score is not a percentage of recycled content or a measure of carbon emissions.'},
      {id:'labels',h:'What the labels mean',body:'Each score also has a label, so you can compare products at a glance. The number always tells you more than the label.'},
      {id:'pillars',h:'The five pillars',body:'These descriptions are used for every product. A 0 means there is no information we can verify for that pillar, or a documented worst case.'},
      {id:'evidence',h:'Evidence and missing information',body:'We record where each fact comes from and how strong the evidence is:\n- Tier A: an independent certificate, audit or test that covers this product, its material or the site that makes it.\n- Tier B: a detailed, attributable declaration from the manufacturer with measurable specifics.\n- Tier C: an unsupported claim or vague sustainability wording.\n\nA pillar backed only by tier C evidence can’t score more than {cap} out of 5. Where sources contradict each other, the favourable one is not picked automatically — the product is flagged for review.\n\nIf a whole pillar has no information, it shows as “Data NA” and scores 0. Its weight still counts, so a product with gaps can’t score as well as one that is fully documented. Each product also shows how complete its evidence is: Complete, Partial or Insufficient.'},
      {id:'certs',h:'Certifications and manufacturer initiatives',body:'Certifications are listed on every product, split into product certifications (covering the product or its material) and manufacturer certifications (covering the company or a production site). They are shown, but they don’t add points on their own — the facts they prove are already counted in the pillars, and adding a bonus would count them twice.\n\nA company-level certification such as B Corp is never described as a product certification. Carbon-neutral or offset-based claims are explained with their scope, not treated as proof of anything about the product itself.'},
      {id:'current',h:'Keeping scores up to date',body:'A product is reassessed when it changes, when new evidence arrives, when a certification expires, or when the rules or the country data are updated. Every score records the rules version it was made with, so a published score never changes silently.\n\nThese rules: version {version}, last updated {updated}. Country environmental performance: {epi}.'}],
    pillars:{
      origin:{purpose:'Uses the environmental performance of the country where the product is finally made, plus how open the manufacturer is about the factory. It looks at where the product is actually made — not the warehouse it ships from or the brand’s home country.',levels:['High country performance, verified manufacturing site(s) and strong transparency.','High country performance, or unusually good transparency about the factory.','Mid-range country performance and limited factory detail.','Low country performance and limited factory transparency.','Very low country performance and poor transparency.','The country of manufacture can’t be verified.']},
      materials:{purpose:'Looks at what the product is made from by weight: recycled and renewable content, how it is sourced, finishes and chemicals, and traceability. “Recycled” and “recyclable” are never treated as the same thing.',levels:['Mostly verified recycled or renewable materials, with credible sourcing controls and traceability.','A substantial share of preferable materials, with some supporting evidence.','A mix of conventional and preferable materials, with no major concerns.','Mostly virgin or high-impact materials, or the evidence is materially incomplete.','High-impact materials and/or a verified chemistry concern, with little transparency.','Material composition unknown.']},
      longevity:{purpose:'How long the product will realistically last for what it is for, judged on warranty, testing, replaceable parts and repair — not on price.',levels:['Long service life with strong durability evidence, a good warranty and practical repair support.','Durable design with some repair support.','Typical life for its use, with limited repairability.','Short expected life, or weak repair support.','Disposable or fragile by design.','Not enough evidence to judge durability.']},
      packaging:{purpose:'The packaging of the unit you receive: materials, recycled content, how easily it separates and is recycled, and whether it is more than the product needs.',levels:['Right-sized, minimal, verified preferable materials with a widely available recycling or reuse route.','Mainly recycled or recyclable, with little unnecessary plastic.','Conventional packaging that is only partly recyclable.','Excess or plastic-heavy packaging, or gaps in the information.','Mostly hard-to-recycle or mixed-material packaging.','No verifiable packaging information.']},
      endOfLife:{purpose:'What realistically happens to the product when it is finished with, where it is sold — reuse, repair, take-back or recycling that actually exists, not theoretical recyclability.',levels:['A practical, documented reuse, repair or take-back route, easy to take apart and established recovery.','Main materials separate easily and are commonly recycled, with disposal guidance.','Some recovery is possible, but mixed materials get in the way.','Hard to separate, with few established routes locally.','Likely to end up in general waste with no practical alternative.','No verifiable end-of-life information.']}}};
  const get=()=>{ let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} if(!s) return clone(DEFAULT);
    const d=clone(DEFAULT); return Object.assign(d,s,{pillars:Object.assign(d.pillars,s.pillars||{})}); };
  const save=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(Object.assign({},o,{editedAt:new Date().toISOString()}))); }catch(e){} };
  const reset=()=>{ try{ localStorage.removeItem(KEY); }catch(e){} };
  const isEdited=()=>{ try{ return !!localStorage.getItem(KEY); }catch(e){ return false; } };

  // text → paragraphs + bullet lists, with live tokens
  function fmt(t,R){ t=String(t||'').replace(/\{cap\}/g,R.tierCCap).replace(/\{version\}/g,R.version).replace(/\{epi\}/g,R.epiEdition).replace(/\{updated\}/g,new Date(R.updated+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));
    return t.split(/\n\s*\n/).map(block=>{ const L=block.split('\n'); if(L.every(l=>/^\s*-\s+/.test(l))) return `<ul>${L.map(l=>`<li>${esc(l.replace(/^\s*-\s+/,''))}</li>`).join('')}</ul>`;
      return L.map(l=>/^\s*-\s+/.test(l)?`<ul><li>${esc(l.replace(/^\s*-\s+/,''))}</li></ul>`:`<p>${esc(l)}</p>`).join(''); }).join(''); }

  // live blocks after certain sections
  function live(id,R,P){ const M=window.MSSUS; if(!M) return '';
    if(id==='calc'){ const W=R.weights, ex=[2,4,5,4,4], pts=M.PILLARS.map((p,i)=>ex[i]/5*W[p.k]), tot=pts.reduce((a,b)=>a+b,0);
      return `<table class="sr-tbl"><thead><tr><th>Pillar</th><th>Weight</th><th>Score range</th></tr></thead><tbody>${M.PILLARS.map(p=>`<tr><td>${esc(p.t)}</td><td>${W[p.k]} points</td><td>0–5</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${M.PILLARS.reduce((a,p)=>a+(+W[p.k]),0)} points</td><td>0–100</td></tr></tbody></table>
        <div class="sr-ex"><b>Worked example</b><p>A reusable bottle scored 2/5 for origin, 4/5 for raw materials, 5/5 for longevity, 4/5 for packaging and 4/5 for end of life.</p>
        <div class="sr-exrow">${M.PILLARS.map((p,i)=>`<span><small>${esc(p.t.replace(' (EPI)',''))}</small><b>${ex[i]}/5 → ${Math.round(pts[i]*10)/10}</b><i>of ${W[p.k]}</i></span>`).join('')}<span class="t"><small>Total</small><b>${Math.round(tot)}/100</b><i>${esc(M.labelFor(Math.round(tot),R))}</i></span></div></div>`; }
    if(id==='labels'){ const L=R.labels.slice().sort((a,b)=>b[0]-a[0]); const COL=['#1d7c4d','#6aa84f','#d9a441','#e3846f','#c0392b'];
      return `<div class="sr-labels">${L.map(([min,l],i)=>`<span><i style="background:${COL[i]||'#999'}"></i><b>${esc(l)}</b><small>${min}${i?'–'+(L[i-1][0]-1):'–100'}</small></span>`).join('')}</div>`; }
    if(id==='pillars') return `<div class="sr-pills">${M.PILLARS.map(p=>{ const D=P.pillars[p.k]||{levels:[]}; return `<details class="sr-pill" open><summary><b>${esc(p.t)}</b><span>${R.weights[p.k]} points</span></summary>
        <p>${esc(D.purpose)}</p><ol class="sr-anch">${(D.levels||[]).map((l,i)=>`<li><b>${5-i}</b><span>${esc(l)}</span></li>`).join('')}</ol></details>`; }).join('')}</div>`;
    return ''; }

  function html(){ const P=get(), R=window.MSSUS?MSSUS.rules():{tierCCap:2,version:'1.0',epiEdition:'',updated:new Date().toISOString().slice(0,10),weights:{},labels:[]};
    const S=P.sections||[];
    return `<div class="phero"><div class="wrap"><div class="pkick">Sustainability · Evermerch</div><h1>${esc(P.title)}</h1><p class="pstand">${esc(P.standfirst)}</p></div></div>
      <div class="wrap"><div class="plegal sr">
        <nav class="ptoc"><h4>On this page</h4>${S.map(s=>`<a href="#sr-${esc(s.id)}">${esc(s.h)}</a>`).join('')}</nav>
        <div>${S.map((s,i)=>`<section class="pclause sr-sec" id="sr-${esc(s.id)}"><h2><i>${i+1}.</i>${esc(s.h)}</h2><div class="sr-body">${fmt(s.body,R)}</div>${live(s.id,R,P)}</section>`).join('')}</div>
      </div></div>`; }

  const css=`.sr .sr-body p{font-size:14.5px;line-height:1.7;color:var(--ink-2);margin:0 0 10px;max-width:70ch;} .sr .sr-body ul{margin:0 0 10px;padding-left:20px;font-size:14.5px;line-height:1.7;color:var(--ink-2);max-width:70ch;}
  .sr-tbl{border-collapse:collapse;width:100%;max-width:560px;font-size:14px;margin:6px 0 16px;} .sr-tbl th{text-align:left;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);padding:8px 10px;border-bottom:1.5px solid var(--line-soft);} .sr-tbl td{padding:9px 10px;border-bottom:1px solid var(--paper-2);} .sr-tbl tr.tot td{font-weight:800;border-bottom:0;}
  .sr-ex{background:var(--paper);border-radius:14px;padding:16px 18px;max-width:760px;} .sr-ex>b{font-size:13px;} .sr-ex p{font-size:13.5px;color:var(--ink-2);margin:4px 0 10px;}
  .sr-exrow{display:flex;flex-wrap:wrap;gap:8px;} .sr-exrow span{background:#fff;border:1px solid var(--line-soft);border-radius:10px;padding:8px 11px;display:flex;flex-direction:column;min-width:96px;} .sr-exrow small{font-size:11px;color:var(--muted);font-weight:700;} .sr-exrow b{font-size:14px;} .sr-exrow i{font-style:normal;font-size:11.5px;color:var(--muted);} .sr-exrow .t{background:var(--periwinkle-deep);border-color:var(--periwinkle-deep);color:#fff;} .sr-exrow .t small,.sr-exrow .t i{color:rgba(255,255,255,.8);}
  .sr-labels{display:flex;flex-wrap:wrap;gap:8px;} .sr-labels span{display:flex;align-items:center;gap:8px;border:1px solid var(--line-soft);border-radius:999px;padding:6px 14px 6px 8px;font-size:13.5px;} .sr-labels i{width:12px;height:12px;border-radius:50%;} .sr-labels small{color:var(--muted);font-size:12px;}
  .sr-pills{display:flex;flex-direction:column;gap:10px;max-width:820px;} .sr-pill{border:1px solid var(--line-soft);border-radius:14px;padding:4px 18px;background:#fff;}
  .sr-pill summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;padding:12px 0;} .sr-pill summary::-webkit-details-marker{display:none;} .sr-pill summary b{font-family:var(--serif);font-weight:500;font-size:19px;} .sr-pill summary span{font-size:12px;font-weight:800;color:var(--green-deep,#1d7c4d);}
  .sr-pill>p{font-size:14px;line-height:1.65;color:var(--ink-2);margin:0 0 10px;} .sr-anch{list-style:none;margin:0 0 14px;padding:0;} .sr-anch li{display:grid;grid-template-columns:34px 1fr;gap:10px;padding:7px 0;border-top:1px solid var(--paper-2);font-size:13.5px;color:var(--ink-2);}
  .sr-anch li b{width:26px;height:26px;border-radius:50%;background:var(--paper);display:grid;place-items:center;font-size:13px;color:var(--ink);}
  .sr-cta{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;background:var(--tint-green,#e7f5ec);border-radius:16px;padding:24px 26px;margin:34px 0;} .sr-cta h3{font-family:var(--serif);font-weight:500;font-size:24px;margin:0 0 4px;} .sr-cta p{margin:0;font-size:14px;color:var(--ink-2);max-width:60ch;}`;
  const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st);

  // ---- Platform Admin editor ----
  function editorHTML(){ const P=get(), M=window.MSSUS;
    const ta=(k,v,r)=>`<textarea data-rp="${k}" rows="${r||4}">${esc(v)}</textarea>`;
    return `<div class="su-card"><div class="su-rh"><h3>Rules page <small>${isEdited()?'Edited':'Default wording'}</small></h3><a class="su-glink" href="${URL}" target="_blank" rel="noopener">View the page ↗</a></div>
        <p class="su-note">Shown on every distributor’s store and linked from the (i) on each product panel. Only Platform Admin can change it. Weights, labels, the tier C cap, the worked example and the rules version are filled in from the Scoring rules automatically. In body text, a blank line starts a new paragraph and lines starting “- ” become bullets. You can use {cap}, {version}, {epi} and {updated}.</p>
        <label class="su-ff">Title<input data-rp="title" value="${esc(P.title)}"></label>
        <label class="su-ff">Standfirst${ta('standfirst',P.standfirst,3)}</label></div>
      ${P.sections.map((s,i)=>`<div class="su-card"><label class="su-ff">Section ${i+1} heading<input data-rp="sections.${i}.h" value="${esc(s.h)}"></label><label class="su-ff">Body${ta('sections.'+i+'.body',s.body,s.body.length>500?9:5)}</label>
        ${s.id==='calc'?'<p class="su-note">Followed by the weights table and a worked example, both from the current rules.</p>':s.id==='labels'?'<p class="su-note">Followed by the label bands from the current rules.</p>':''}
        ${s.id==='pillars'&&M?M.PILLARS.map(p=>{ const D=P.pillars[p.k]; return `<div class="su-rpp"><b>${esc(p.t)}</b><label class="su-ff">What it looks at${ta('pillars.'+p.k+'.purpose',D.purpose,3)}</label>
          ${D.levels.map((l,j)=>`<label class="su-ffl"><span>${5-j}</span><input data-rp="pillars.${p.k}.levels.${j}" value="${esc(l)}"></label>`).join('')}</div>`; }).join(''):''}</div>`).join('')}
      <div class="su-actions sticky"><button class="su-btn ghost" data-rpreset>Reset to default wording</button><a class="su-btn ghost" href="${URL}" target="_blank" rel="noopener">View page</a><button class="su-btn" data-rpsave>Save rules page</button></div>`; }
  function readEditor(root){ const P=get();
    root.querySelectorAll('[data-rp]').forEach(el=>{ const ks=el.dataset.rp.split('.'), last=ks.pop(); const t=ks.reduce((o,k)=>o[k],P); t[last]=el.value; });
    return P; }
  return {get,save,reset,isEdited,html,editorHTML,readEditor,URL,DEFAULT};
})();
