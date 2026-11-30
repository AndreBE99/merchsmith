/* ============================================================
   cust-brand.js — a customer's brand, read anywhere (Nov 2026)
   The brand set is edited in Organisations › customer › Brand (org-page.js) and saved to
   the customer's record: ms-cust-new (customers added on the platform) and the people
   store's org record (ms-people orgs[id], every customer). This reads it back on pages
   that don't load the full organisation data (project pages, Brand Assets).
   window.MSCBRAND:
     find(idOrName)   the customer record {id,name,initials,brand,logo,teams,...} or null
     of(idOrName)     {id,name,initials,logoSq,logoFull,logoMono,mono,colours,files} (defaults filled)
     mark(idOrName,px) HTML: the square logo, else initials, in a rounded tile
   ============================================================ */
window.MSCBRAND=window.MSCBRAND||(function(){
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const norm=s=>String(s||'').trim().toLowerCase();
  function list(){ const out=[], seen={};
    const add=c=>{ if(!c||!c.id) return; if(seen[c.id]) Object.assign(seen[c.id],c); else { seen[c.id]=Object.assign({},c); out.push(seen[c.id]); } };
    ((window.ORG_DATA||{}).customers||[]).forEach(add);
    (J('ms-cust-new',{}).items||[]).forEach(add);
    const po=J('ms-people',{}).orgs||{}; out.forEach(c=>{ const o=po[c.id]; if(o){ ['name','logo','brand','initials','domain'].forEach(k=>{ if(o[k]!=null&&o[k]!=='') c[k]=o[k]; }); } });
    return out; }
  function find(v){ if(!v) return null; const L=list(); return L.find(c=>c.id===v)||L.find(c=>norm(c.name)===norm(v))||null; }
  function of(v){ const c=find(v)||{name:String(v||'')}; const b=c.brand||{};
    return {id:c.id||'',name:c.name||'',initials:c.initials||String(c.name||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase(),
      logoSq:b.logoSq||c.logo||'',logoFull:b.logoFull||b.logoSq||c.logo||'',logoMono:b.logoMono||'',mono:b.mono||'auto',
      colours:Object.assign({},b.colours||{}),files:(b.files||[]).slice(),hasBrand:!!(b.logoSq||b.logoFull||c.logo||(b.colours&&b.colours.primary))}; }
  function mark(v,px){ const b=of(v), s=px||28;
    // no uploaded logo yet: the demo artwork for known customers (logos.js), as Organisations shows it
    if(!b.logoSq&&window.MSLOGOS&&MSLOGOS.has&&(MSLOGOS.has(b.name)||MSLOGOS.has(String(b.name).toLowerCase()))) return `<span class="cb-mark" style="display:inline-flex;align-items:center;height:${s}px;flex:none">${MSLOGOS.svg(MSLOGOS.has(b.name)?b.name:String(b.name).toLowerCase(),s)}</span>`;
    return `<span class="cb-mark" style="width:${s}px;height:${s}px;border-radius:${Math.round(s/4)}px;${b.logoSq?'background:#fff;':'background:'+esc(b.colours.primary||'var(--periwinkle,#7b85c5)')+';color:#fff;'}display:inline-grid;place-items:center;overflow:hidden;flex:none;font-size:${Math.round(s*.38)}px;font-weight:800;border:1px solid rgba(0,0,0,.08)">${b.logoSq?`<img src="${esc(b.logoSq)}" alt="" style="width:100%;height:100%;object-fit:contain">`:esc(b.initials)}</span>`; }
  return {find,of,mark,list};
})();
