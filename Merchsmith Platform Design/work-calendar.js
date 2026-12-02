/* ============================================================
   work-calendar.js — working days that know about bank holidays and company closures (Nov 2026)

   window.MSCAL
     REGIONS                      {code:{name}}
     holidays(code)               {iso:name}   built-in list + Platform Admin edits (ms-bank-holidays)
     regionOf(owner) / setRegion(owner, code)                        (ms-cal-region)
     closures(owner) / addClosure(owner,{name,from,to}) / removeClosure(owner,id)   (ms-closures)
     closedWhy(date, owner)       '' if a working day, else the reason ('Weekend' / 'Boxing Day (bank holiday)' / 'Christmas closure (Veloce Print)')
     isWorking(date, owner)
     add(date,n,owner) / sub(date,n,owner)   → {date, skipped:[{iso,why}]}   (weekends are skipped silently)
     addWD / subWD                → Date only
     explain(skipped)             → '+3 days: Christmas closure (Veloce Print), Boxing Day (bank holiday)' or ''
     section(owner,{editable,label,note})   calendar block (region, closures, coming bank holidays) — self-wiring
     adminPanel(mount)            Platform Admin › Bank holidays editor

   owner: 'dist' (the distributor) · 'sup:<supplier name>' · {region:'EW'} (bank holidays only — e.g. transit / carriers)
   Each part of a lead time counts on its own calendar: supplier lead on the supplier's, transit on bank holidays,
   days in lieu on the distributor's. Edits fire a 'mscal-changed' event.
   ============================================================ */
window.MSCAL = (function(){
  const KH='ms-bank-holidays', KC='ms-closures', KR='ms-cal-region', KO='ms-cal-opts';
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } };
  const W=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} window.dispatchEvent(new CustomEvent('mscal-changed')); };
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  // built-in public holidays 2025–2027 (Platform Admin can add / remove dates)
  const L=(o)=>o;
  const BUILT={
    EW:{name:'England & Wales',dates:L({
      '2025-01-01':'New Year’s Day','2025-04-18':'Good Friday','2025-04-21':'Easter Monday','2025-05-05':'Early May bank holiday','2025-05-26':'Spring bank holiday','2025-08-25':'Summer bank holiday','2025-12-25':'Christmas Day','2025-12-26':'Boxing Day',
      '2026-01-01':'New Year’s Day','2026-04-03':'Good Friday','2026-04-06':'Easter Monday','2026-05-04':'Early May bank holiday','2026-05-25':'Spring bank holiday','2026-08-31':'Summer bank holiday','2026-12-25':'Christmas Day','2026-12-28':'Boxing Day (substitute day)',
      '2027-01-01':'New Year’s Day','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-05-03':'Early May bank holiday','2027-05-31':'Spring bank holiday','2027-08-30':'Summer bank holiday','2027-12-27':'Christmas Day (substitute day)','2027-12-28':'Boxing Day (substitute day)'})},
    SCT:{name:'Scotland',dates:L({
      '2025-01-01':'New Year’s Day','2025-01-02':'2nd January','2025-04-18':'Good Friday','2025-05-05':'Early May bank holiday','2025-05-26':'Spring bank holiday','2025-08-04':'Summer bank holiday','2025-12-01':'St Andrew’s Day (substitute day)','2025-12-25':'Christmas Day','2025-12-26':'Boxing Day',
      '2026-01-01':'New Year’s Day','2026-01-02':'2nd January','2026-04-03':'Good Friday','2026-05-04':'Early May bank holiday','2026-05-25':'Spring bank holiday','2026-08-03':'Summer bank holiday','2026-11-30':'St Andrew’s Day','2026-12-25':'Christmas Day','2026-12-28':'Boxing Day (substitute day)',
      '2027-01-01':'New Year’s Day','2027-01-04':'2nd January (substitute day)','2027-03-26':'Good Friday','2027-05-03':'Early May bank holiday','2027-05-31':'Spring bank holiday','2027-08-02':'Summer bank holiday','2027-11-30':'St Andrew’s Day','2027-12-27':'Christmas Day (substitute day)','2027-12-28':'Boxing Day (substitute day)'})},
    NI:{name:'Northern Ireland',dates:L({
      '2025-01-01':'New Year’s Day','2025-03-17':'St Patrick’s Day','2025-04-18':'Good Friday','2025-04-21':'Easter Monday','2025-05-05':'Early May bank holiday','2025-05-26':'Spring bank holiday','2025-07-14':'Battle of the Boyne (substitute day)','2025-08-25':'Summer bank holiday','2025-12-25':'Christmas Day','2025-12-26':'Boxing Day',
      '2026-01-01':'New Year’s Day','2026-03-17':'St Patrick’s Day','2026-04-03':'Good Friday','2026-04-06':'Easter Monday','2026-05-04':'Early May bank holiday','2026-05-25':'Spring bank holiday','2026-07-13':'Battle of the Boyne (substitute day)','2026-08-31':'Summer bank holiday','2026-12-25':'Christmas Day','2026-12-28':'Boxing Day (substitute day)',
      '2027-01-01':'New Year’s Day','2027-03-17':'St Patrick’s Day','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-05-03':'Early May bank holiday','2027-05-31':'Spring bank holiday','2027-07-12':'Battle of the Boyne','2027-08-30':'Summer bank holiday','2027-12-27':'Christmas Day (substitute day)','2027-12-28':'Boxing Day (substitute day)'})},
    IE:{name:'Ireland',dates:L({
      '2025-01-01':'New Year’s Day','2025-02-03':'St Brigid’s Day','2025-03-17':'St Patrick’s Day','2025-04-21':'Easter Monday','2025-05-05':'May bank holiday','2025-06-02':'June bank holiday','2025-08-04':'August bank holiday','2025-10-27':'October bank holiday','2025-12-25':'Christmas Day','2025-12-26':'St Stephen’s Day',
      '2026-01-01':'New Year’s Day','2026-02-02':'St Brigid’s Day','2026-03-17':'St Patrick’s Day','2026-04-06':'Easter Monday','2026-05-04':'May bank holiday','2026-06-01':'June bank holiday','2026-08-03':'August bank holiday','2026-10-26':'October bank holiday','2026-12-25':'Christmas Day','2026-12-28':'St Stephen’s Day (day off)',
      '2027-01-01':'New Year’s Day','2027-02-01':'St Brigid’s Day','2027-03-17':'St Patrick’s Day','2027-03-29':'Easter Monday','2027-05-03':'May bank holiday','2027-06-07':'June bank holiday','2027-08-02':'August bank holiday','2027-10-25':'October bank holiday','2027-12-27':'Christmas Day (day off)','2027-12-28':'St Stephen’s Day (day off)'})},
    DE:{name:'Germany (national)',dates:L({
      '2025-01-01':'New Year’s Day','2025-04-18':'Good Friday','2025-04-21':'Easter Monday','2025-05-01':'Labour Day','2025-05-29':'Ascension Day','2025-06-09':'Whit Monday','2025-10-03':'German Unity Day','2025-12-25':'Christmas Day','2025-12-26':'Boxing Day',
      '2026-01-01':'New Year’s Day','2026-04-03':'Good Friday','2026-04-06':'Easter Monday','2026-05-01':'Labour Day','2026-05-14':'Ascension Day','2026-05-25':'Whit Monday','2026-10-03':'German Unity Day','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day',
      '2027-01-01':'New Year’s Day','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-05-01':'Labour Day','2027-05-06':'Ascension Day','2027-05-17':'Whit Monday','2027-10-03':'German Unity Day','2027-12-25':'Christmas Day','2027-12-26':'Boxing Day'})},
    IT:{name:'Italy',dates:L({
      '2025-01-01':'New Year’s Day','2025-01-06':'Epiphany','2025-04-21':'Easter Monday','2025-04-25':'Liberation Day','2025-05-01':'Labour Day','2025-06-02':'Republic Day','2025-08-15':'Ferragosto (Assumption)','2025-11-01':'All Saints’ Day','2025-12-08':'Immaculate Conception','2025-12-25':'Christmas Day','2025-12-26':'St Stephen’s Day',
      '2026-01-01':'New Year’s Day','2026-01-06':'Epiphany','2026-04-06':'Easter Monday','2026-04-25':'Liberation Day','2026-05-01':'Labour Day','2026-06-02':'Republic Day','2026-08-15':'Ferragosto (Assumption)','2026-11-01':'All Saints’ Day','2026-12-08':'Immaculate Conception','2026-12-25':'Christmas Day','2026-12-26':'St Stephen’s Day',
      '2027-01-01':'New Year’s Day','2027-01-06':'Epiphany','2027-03-29':'Easter Monday','2027-04-25':'Liberation Day','2027-05-01':'Labour Day','2027-06-02':'Republic Day','2027-08-15':'Ferragosto (Assumption)','2027-11-01':'All Saints’ Day','2027-12-08':'Immaculate Conception','2027-12-25':'Christmas Day','2027-12-26':'St Stephen’s Day'})}
  };
  const REGIONS=Object.fromEntries(Object.entries(BUILT).map(([k,v])=>[k,{name:v.name}]));
  // demo defaults: the distributor and most suppliers are in England & Wales
  const DEF_REGION={'sup:Veloce Print':'IT','sup:GreenStock':'DE'};
  const SEED_CLOSURES={
    dist:[{id:'c-xmas26',name:'Christmas closure',from:'2026-12-24',to:'2027-01-01'}],
    'sup:Veloce Print':[{id:'c-vp-xmas26',name:'Christmas shutdown',from:'2026-12-23',to:'2027-01-06'}]
  };

  const iso=d=>{ d=new Date(d); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const keyOf=o=>typeof o==='string'?o:(o&&o.region?'region:'+o.region:'dist');
  const labelOf=o=>{ const k=keyOf(o); return k==='dist'?'you':k.startsWith('sup:')?k.slice(4):''; };

  function holidays(code){ const b=(BUILT[code]||BUILT.EW).dates, ed=J(KH,{})[code]||{};
    const out=Object.assign({},b,ed.add||{}); (ed.remove||[]).forEach(x=>delete out[x]); return out; }
  function regionOf(o){ if(o&&typeof o==='object') return o.region||'EW'; const r=J(KR,{}); return r[o]||DEF_REGION[o]||'EW'; }
  function setRegion(o,code){ const r=J(KR,{}); r[keyOf(o)]=code; W(KR,r); }
  function closures(o){ if(o&&typeof o==='object') return []; const c=J(KC,null); const all=c||SEED_CLOSURES; return (all[o]||[]).slice().sort((a,b)=>a.from<b.from?-1:1); }
  function saveClosures(o,list){ const all=J(KC,null)||JSON.parse(JSON.stringify(SEED_CLOSURES)); if(list.length) all[o]=list; else delete all[o]; W(KC,all); }
  function addClosure(o,c){ const list=closures(o); list.push({id:'c'+Date.now().toString(36),name:(c.name||'Closure').trim(),from:c.from,to:c.to&&c.to>=c.from?c.to:c.from,holdsSup:o==='dist'&&!!c.holdsSup}); saveClosures(o,list); }
  function removeClosure(o,id){ saveClosures(o,closures(o).filter(c=>c.id!==id)); }

  function closedWhy(d,o){ d=new Date(d); const w=d.getDay(); if(w===0||w===6) return 'Weekend';
    const i=iso(d), rc=regionOf(o), h=holidays(rc)[i]; if(h) return h+(rc!==regionOf('dist')&&REGIONS[rc]?' ('+REGIONS[rc].name.replace(/ \(national\)/,'')+' bank holiday)':' (bank holiday)');
    const c=closures(o).find(c=>i>=c.from&&i<=c.to); if(c){ const lb=labelOf(o); return c.name+(lb&&lb!=='you'?' ('+lb+')':lb==='you'?' (yours)':''); }
    if(typeof o==='string'&&o.startsWith('sup:')){ const dc=closures('dist').find(c=>c.holdsSup&&i>=c.from&&i<=c.to); if(dc) return dc.name+' (yours)'; }
    return ''; }
  // per closure (distributor's only): c.holdsSup — this closure also holds up suppliers' lead times (default off)
  function setHoldsSup(id,on){ const list=closures('dist'); const c=list.find(x=>x.id===id); if(c){ c.holdsSup=!!on; saveClosures('dist',list); } }
  (function migrate(){ const o=J(KO,null); if(o&&o.distClosuresOnSup){ const list=closures('dist'); list.forEach(c=>c.holdsSup=true); saveClosures('dist',list); delete o.distClosuresOnSup; W(KO,o); } })(); // old all-or-nothing option → every existing closure
  const isWorking=(d,o)=>!closedWhy(d,o);
  function step(d,n,o,dir){ d=new Date(d); const skipped=[]; let c=0, guard=0;
    while(c<n && guard++<800){ d.setDate(d.getDate()+dir); const why=closedWhy(d,o); if(!why) c++; else if(why!=='Weekend') skipped.push({iso:iso(d),why}); }
    return {date:d, skipped}; }
  const add=(d,n,o)=>step(d,Math.max(0,n|0),o||'dist',1), sub=(d,n,o)=>step(d,Math.max(0,n|0),o||'dist',-1);
  const addWD=(d,n,o)=>add(d,n,o).date, subWD=(d,n,o)=>sub(d,n,o).date;
  function explain(sk){ if(!sk||!sk.length) return ''; const g={}; sk.forEach(s=>{ g[s.why]=(g[s.why]||0)+1; });
    return '+'+sk.length+' day'+(sk.length===1?'':'s')+': '+Object.entries(g).map(([w,n])=>w+(n>1?' ×'+n:'')).join(', '); }

  // ---------- UI ----------
  const fmt=i=>{ const d=new Date(i+'T00:00'); return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); };
  const fmtS=i=>{ const d=new Date(i+'T00:00'); return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); };
  function upcoming(code,n){ const t=iso(new Date()); return Object.entries(holidays(code)).filter(([i])=>i>=t).sort().slice(0,n); }
  function sectionInner(o,opt){ const ed=!!opt.editable, code=regionOf(o), cl=closures(o), t=iso(new Date());
    const live=cl.filter(c=>c.to>=t), past=cl.length-live.length;
    return `${opt.note?`<p class="cal-note">${opt.note}</p>`:''}
      <div class="cal-row"><span class="cal-k">Bank holidays</span><span class="cal-v">${ed?`<select data-calreg>${Object.entries(REGIONS).map(([k,r])=>`<option value="${k}"${k===code?' selected':''}>${esc(r.name)}</option>`).join('')}</select>`:esc(REGIONS[code]?REGIONS[code].name:code)}
        <small class="cal-up">Next: ${upcoming(code,3).map(([i,nm])=>esc(nm)+' '+fmtS(i)).join(' · ')||'none listed'}</small></span></div>
      <div class="cal-row"><span class="cal-k">Closures</span><span class="cal-v">
        ${live.length?live.map(c=>`<span class="cal-clw"><span class="cal-cl"><b>${esc(c.name)}</b> ${fmt(c.from)}${c.to!==c.from?' – '+fmt(c.to):''}${ed?`<button type="button" data-caldel="${esc(c.id)}" title="Remove">×</button>`:''}</span>${o==='dist'?`<label class="cal-opt"><input type="checkbox" data-calhold="${esc(c.id)}"${c.holdsSup?' checked':''}${ed?'':' disabled'}> Also holds up suppliers’ lead times</label>`:''}</span>`).join(''):'<i class="cal-none">None</i>'}
        ${past?`<small class="cal-up">${past} past closure${past===1?'':'s'} hidden</small>`:''}
        ${ed?`<span class="cal-add"><input type="text" data-caln placeholder="e.g. Christmas closure"><input type="date" data-calf><span>to</span><input type="date" data-calt>${o==='dist'?'<label class="cal-opt"><input type="checkbox" data-calnh> Holds up suppliers too</label>':''}<button type="button" class="cal-btn" data-caladd>Add closure</button></span>`:''}
      </span></div>`; }
  function section(o,opt){ opt=opt||{}; const k=keyOf(o);
    return `<div class="calsec" data-calowner="${esc(k)}" data-caled="${opt.editable?1:''}" data-calnote="${esc(opt.note||'')}">${sectionInner(k,opt)}</div>`; }
  function redraw(el){ el.innerHTML=sectionInner(el.dataset.calowner,{editable:!!el.dataset.caled,note:el.dataset.calnote}); }
  document.addEventListener('change',e=>{ const el=e.target.closest('.calsec[data-caled="1"]'); if(!el) return;
    if(e.target.matches('[data-calreg]')){ setRegion(el.dataset.calowner,e.target.value); redraw(el); }
    if(e.target.matches('[data-calhold]')){ setHoldsSup(e.target.dataset.calhold,e.target.checked); redraw(el); } });
  document.addEventListener('click',e=>{ const el=e.target.closest('.calsec[data-caled="1"]'); if(!el) return; const o=el.dataset.calowner;
    const d=e.target.closest('[data-caldel]'); if(d){ e.preventDefault(); removeClosure(o,d.dataset.caldel); redraw(el); return; }
    if(e.target.closest('[data-caladd]')){ e.preventDefault(); const f=el.querySelector('[data-calf]').value, t=el.querySelector('[data-calt]').value, n=el.querySelector('[data-caln]').value;
      if(!f){ el.querySelector('[data-calf]').focus(); return; } addClosure(o,{name:n||'Closure',from:f,to:t||f,holdsSup:!!(el.querySelector('[data-calnh]')||{}).checked}); redraw(el); } });

  function adminPanel(mount){ if(!mount) return; let cur=mount.dataset.reg||'EW';
    const draw=()=>{ const ed=J(KH,{})[cur]||{}, all=holidays(cur), yrs={}; const y0=String(new Date().getFullYear()); Object.keys(all).sort().filter(i=>i.slice(0,4)>=y0).forEach(i=>{ (yrs[i.slice(0,4)]=yrs[i.slice(0,4)]||[]).push(i); });
      const builtin=BUILT[cur].dates, removed=(ed.remove||[]).filter(i=>builtin[i]);
      mount.innerHTML=`<div class="cal-adm">
        <div class="cal-adm-tabs">${Object.entries(REGIONS).map(([k,r])=>`<button type="button" class="${k===cur?'on':''}" data-admreg="${k}">${esc(r.name)}</button>`).join('')}</div>
        ${Object.entries(yrs).map(([y,list])=>`<div class="cal-adm-y"><h5>${y}</h5>${list.map(i=>`<div class="cal-adm-d"><span>${fmt(i)}</span><b>${esc(all[i])}</b>${builtin[i]?'':'<em>added</em>'}<button type="button" data-admdel="${i}" title="Remove">×</button></div>`).join('')}</div>`).join('')}
        ${removed.length?`<p class="cal-note">Removed from the built-in list: ${removed.map(i=>fmt(i)+` <button type="button" class="cal-link" data-admundo="${i}">restore</button>`).join(' · ')}</p>`:''}
        <div class="cal-add"><input type="date" data-admd><input type="text" data-admn placeholder="Holiday name"><button type="button" class="cal-btn" data-admadd>Add date</button></div>
      </div>`;
      mount.querySelectorAll('[data-admreg]').forEach(b=>b.onclick=()=>{ cur=b.dataset.admreg; mount.dataset.reg=cur; draw(); });
      const upd=fn=>{ const all=J(KH,{}); const r=all[cur]=all[cur]||{add:{},remove:[]}; r.add=r.add||{}; r.remove=r.remove||[]; fn(r); W(KH,all); draw(); };
      mount.querySelectorAll('[data-admdel]').forEach(b=>b.onclick=()=>upd(r=>{ const i=b.dataset.admdel; if(r.add[i]) delete r.add[i]; else if(!r.remove.includes(i)) r.remove.push(i); }));
      mount.querySelectorAll('[data-admundo]').forEach(b=>b.onclick=()=>upd(r=>{ r.remove=r.remove.filter(x=>x!==b.dataset.admundo); }));
      mount.querySelector('[data-admadd]').onclick=()=>{ const d=mount.querySelector('[data-admd]').value, n=mount.querySelector('[data-admn]').value.trim(); if(!d||!n) return; upd(r=>{ r.add[d]=n; r.remove=r.remove.filter(x=>x!==d); }); };
    }; draw(); }

  const css=document.createElement('style'); css.textContent=`
  .calsec{font-size:13px;}
  .calsec .cal-note{font-size:12px;color:var(--muted,#6b7080);margin:0 0 10px;line-height:1.45;}
  .calsec .cal-row{display:grid;grid-template-columns:120px 1fr;gap:12px;align-items:start;padding:8px 0;border-top:1px solid var(--line-soft,#eceef3);}
  .calsec .cal-row:first-of-type{border-top:0;}
  .calsec .cal-k{font-size:12px;font-weight:700;color:var(--muted,#6b7080);padding-top:4px;}
  .calsec .cal-v{display:flex;flex-direction:column;gap:6px;align-items:flex-start;}
  .calsec select,.calsec input,.cal-adm input{font:600 12.5px var(--sans,inherit);border:1.5px solid var(--line-soft,#e3e5ec);border-radius:8px;padding:6px 8px;background:#fff;color:var(--ink,#101828);}
  .calsec .cal-up{font-size:11.5px;color:var(--muted,#6b7080);font-weight:500;}
  .calsec .cal-cl{display:inline-flex;align-items:center;gap:6px;background:var(--tint-peri,#eceef9);border-radius:8px;padding:5px 6px 5px 10px;font-size:12.5px;}
  .calsec .cal-cl b{font-weight:700;}
  .calsec .cal-cl button,.cal-adm-d button{border:0;background:none;color:var(--muted,#6b7080);font-size:15px;line-height:1;cursor:pointer;padding:0 4px;}
  .calsec .cal-none{color:var(--muted,#6b7080);}
  .calsec .cal-clw{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;}
  .calsec .cal-opt{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;cursor:pointer;color:var(--ink,#101828);} .calsec .cal-opt input{width:15px;height:15px;padding:0;}
  .cal-add{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:2px;} .cal-add span{font-size:12px;color:var(--muted,#6b7080);}
  .cal-btn{font:700 12px var(--sans,inherit);border:0;border-radius:8px;padding:7px 12px;background:var(--periwinkle-deep,#4E5BA6);color:#fff;cursor:pointer;}
  .cal-link{border:0;background:none;color:var(--periwinkle-deep,#4E5BA6);font:700 12px var(--sans,inherit);cursor:pointer;text-decoration:underline;padding:0;}
  .cal-adm{max-width:640px;} .cal-adm-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px;}
  .cal-adm-tabs button{font:700 12px var(--sans,inherit);border:1.5px solid var(--line-soft,#e3e5ec);background:#fff;border-radius:999px;padding:6px 12px;cursor:pointer;}
  .cal-adm-tabs button.on{background:var(--periwinkle-deep,#4E5BA6);border-color:var(--periwinkle-deep,#4E5BA6);color:#fff;}
  .cal-adm-y h5{font-size:12px;font-weight:800;margin:12px 0 4px;color:var(--muted,#6b7080);}
  .cal-adm-d{display:grid;grid-template-columns:150px 1fr auto auto;gap:10px;align-items:center;font-size:13px;padding:5px 0;border-bottom:1px solid var(--line-soft,#eceef3);}
  .cal-adm-d em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--periwinkle-deep,#4E5BA6);background:var(--tint-peri,#eceef9);border-radius:5px;padding:1px 6px;}
  .cal-adm .cal-add{margin-top:12px;} .cal-adm .cal-note{font-size:12px;color:var(--muted,#6b7080);margin:10px 0 0;}`;
  document.head.appendChild(css);

  return { REGIONS, holidays, regionOf, setRegion, closures, addClosure, removeClosure, closedWhy, isWorking, setHoldsSup, add, sub, addWD, subWD, explain, section, adminPanel, iso };
})();
