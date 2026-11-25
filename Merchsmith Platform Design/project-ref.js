/* ============================================================
   project-ref.js — unique project reference numbers (Nov 2026)
   Every project gets one reference (PRJ-10263) when it is created. Numbers come from a
   single platform counter that only ever goes up, so a number is never issued twice and
   never reused, even if a project is archived, deleted or duplicated (a copy gets its own).
   Seed projects carry fixed numbers so every page agrees on them.
   Store: localStorage 'ms-project-refs' = { next, map:{projectId:ref}, log:[{ref,id,name,at}] }
   window.MSPREF:
     of(idOrName)      → ref for a project id or name ('' if it isn't a project); issues one for a new id
     issue(id,name)    → issue a brand-new ref for a newly created project
     find(ref)         → project id for a ref
     withRef(name)     → "Autumn Giveaways · PRJ-10263" (plain text, for documents/CSV)
     tag(idOrName)     → <span class="pref">PRJ-10263</span> ('' if not a project)
     matches(p,q)      → true if the search text q contains this project's ref
   ============================================================ */
window.MSPREF=window.MSPREF||(function(){
  const KEY='ms-project-refs', PFX='PRJ-';
  // seed projects, oldest first (customer + distributor sample data) — fixed numbers
  const SEED=[['nh-conf','MedTech Conference'],['ac-team','Team Away Day'],['vip','VIP Gifts'],['staff','Staff Gifts'],['expo','2026 Charity Expo'],
    ['autumn','Autumn Giveaways'],['summer','Summer Event 2026'],['welcome','New Starter Welcome Packs'],['fs-fest','Festival Season Merch'],
    ['bb-launch','Store Launch Kit'],['kf-agm','AGM Delegate Packs'],['nh-onboard','New Starter Packs'],['ac-retail','Retail Counter Merch'],
    ['fs-taproom','Taproom Refresh'],['kf-client','Client Gifting Q3'],['bb-xmas','Christmas Hampers']];
  const SEED_REF={}, SEED_NAME={}; SEED.forEach(([id,n],i)=>{ SEED_REF[id]=PFX+(10201+i*4); SEED_NAME[id]=n; });
  const FIRST_FREE=10301;
  function load(){ let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} s=s||{}; s.map=s.map||{}; s.log=s.log||[]; if(!(s.next>=FIRST_FREE)) s.next=FIRST_FREE; return s; }
  function save(s){ try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch(e){} }
  const used=(s,ref)=>Object.values(SEED_REF).includes(ref)||Object.values(s.map).includes(ref);
  function issue(id,name){ const s=load(); if(id&&(SEED_REF[id]||s.map[id])) return SEED_REF[id]||s.map[id];
    let ref; do{ ref=PFX+(s.next++); }while(used(s,ref));
    if(id) s.map[id]=ref; s.log.push({ref,id:id||'',name:name||'',at:new Date().toISOString()}); save(s); return ref; }
  // every project id + name the page knows about
  function known(){ const out=Object.keys(SEED_NAME).map(id=>({id,name:SEED_NAME[id]}));
    try{ (window.PROJECTS||[]).forEach(p=>out.push({id:p.id,name:p.name})); }catch(e){}
    try{ if(window.DPROJ) DPROJ.all().forEach(p=>out.push({id:p.id,name:p.name})); }catch(e){}
    const s=load(); s.log.forEach(l=>{ if(l.id&&l.name) out.push({id:l.id,name:l.name}); });
    return out; }
  const norm=v=>String(v||'').toLowerCase().replace(/\s+/g,' ').trim();
  function idOf(v){ if(!v) return ''; const k=norm(v), K=known();
    const byId=K.find(p=>p.id===v); if(byId) return byId.id;
    const exact=K.find(p=>norm(p.name)===k); if(exact) return exact.id;
    const part=K.find(p=>{ const n=norm(p.name); return n.length>3&&k.length>3&&(n.startsWith(k)||k.startsWith(n)); }); return part?part.id:''; }
  function of(v){ const id=idOf(v); if(!id) return '';
    if(SEED_REF[id]) return SEED_REF[id]; const s=load(); if(s.map[id]) return s.map[id];
    const nm=(known().find(p=>p.id===id)||{}).name||''; return issue(id,nm); }
  function find(ref){ ref=String(ref||'').toUpperCase().trim(); const sid=Object.keys(SEED_REF).find(id=>SEED_REF[id]===ref); if(sid) return sid;
    const s=load(); return Object.keys(s.map).find(id=>s.map[id]===ref)||''; }
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function withRef(name){ const r=of(name); return name?(r?name+' · '+r:name):''; }
  function tag(v,cls){ const r=of(v); return r?`<span class="pref${cls?' '+cls:''}" title="Project reference">${esc(r)}</span>`:''; }
  function matches(v,q){ const r=of(v); return !!(r&&q&&norm(r).includes(norm(q).replace(/^prj(?!-)/,'prj-'))); }
  const css='.pref{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.03em;color:var(--muted,#8a8fa3);font-variant-numeric:tabular-nums;white-space:nowrap;}';
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  return {of,issue,find,withRef,tag,matches,idOf};
})();
