/* ============================================================
   brief-resolve.js — what a project's products inherit from its brief (Dec 2026)

   Create Project (create-project.js) and View brief (project-brief.js) save the brief in
   localStorage 'ms-project-brief' { [projectId]: brief }. A project's products inherit it:
     the product's own choice  >  the brief item's override ("This item")  >  the brief's project defaults.
   A brief item is matched to a product by the product sourced for it (item.added / fulfilledBy /
   item.prod) or, for products made from the brief's items, by its name (item.type).

   window.MSBRIEFX:
     pid()                       this page's project id ('autumn' when none)
     brief(pid)                  the saved brief, or null
     item(pid, name)             the brief item for a product, or null
     eff(pid, name)              {qty, delivery, country, productColours, brandMode, brandColours, positions,
                                  logos, artwork, sample, notes, brandNotes, unit}  each {v, src:'item'|'project'}
     colour(name, brief)         {name, hex, pantone} for a brand colour name
     LOGOS · BRAND_COLOURS · COUNTRIES
   ============================================================ */
window.MSBRIEFX=window.MSBRIEFX||(function(){
  const KEY='ms-project-brief';
  const COUNTRIES=['United Kingdom','Ireland (ROI)','France'];
  const BRAND_COLOURS=[
    {name:'Black',hex:'#1A1A1E',pantone:'Pantone Black 6 C'},{name:'Sea Blue',hex:'#2F5CA8',pantone:'Pantone 2132 C'},
    {name:'Summer Green',hex:'#6FC5A6',pantone:'Pantone 570 C'},{name:'White',hex:'#FFFFFF',pantone:'Pantone 11-0601 TCX'},
    {name:'Relaxed Pink',hex:'#E2A9AC',pantone:'Pantone 4995 C'}];
  const LOGOS=[{id:'l-black',name:'Logo — black on white',bg:'#ffffff',fg:'#1a1a1e'},{id:'l-white',name:'Logo — white on black',bg:'#1a1a1e',fg:'#ffffff'},{id:'l-blue',name:'Logo — white on blue',bg:'#2f5ca8',fg:'#ffffff'}];
  const J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } };
  function pid(){ try{ const m=(location.search+'&'+location.hash).match(/[?#&]pid=([^&]+)/); return m?decodeURIComponent(m[1]):'autumn'; }catch(e){ return 'autumn'; } }
  function brief(id){ id=id||pid(); const all=J(); const b=all[id]; if(b&&typeof b==='object') return b;
    // not saved yet: the brief the page shows (project-brief.js), e.g. the worked example's starting brief
    try{ if(window.MSBrief&&MSBrief.get&&id===pid()) return MSBrief.get(); }catch(e){} return null; }
  const lc=s=>String(s||'').trim().toLowerCase();
  function item(id,name){ const b=brief(id); if(!b||!Array.isArray(b.items)) return null; const n=lc(name);
    return b.items.find(it=>(it.added||[]).some(a=>lc(a.name)===n))||b.items.find(it=>lc(it.fulfilledBy)===n||(it.prod&&lc(it.prod.name)===n))||b.items.find(it=>lc(it.type)===n)||null; }
  function colour(name,b){ const c=((b&&b.defaults&&b.defaults.customColours)||[]).find(x=>lc(x.name)===lc(name))||BRAND_COLOURS.find(x=>lc(x.name)===lc(name));
    return c?{name:c.name,hex:c.hex||'#888888',pantone:c.pantone||c.pms||''}:{name:String(name),hex:'#888888',pantone:''}; }
  // effective settings for one product: item override first, then the project default (null when neither is set)
  function eff(id,name){ const b=brief(id); if(!b) return null; const d=b.defaults||{}, it=item(id,name), ov=(it&&it.over)||{};
    const pick=(iv,dv)=>iv!=null&&iv!==''&&!(Array.isArray(iv)&&!iv.length)?{v:iv,src:'item'}:(dv!=null&&dv!==''&&!(Array.isArray(dv)&&!dv.length)?{v:dv,src:'project'}:null);
    const del=d.delivery||{};
    const delivery=ov.deliveryISO?{v:{iso:ov.deliveryISO,mode:del.mode==='asap'?'approx':(del.mode||'approx')},src:'item'}:((del.iso||del.mode==='asap')?{v:{iso:del.mode==='asap'?'':del.iso,mode:del.mode||'approx'},src:'project'}:null);
    const bm=pick(ov.brandMode,d.brandMode);
    const bcol=(bm&&bm.v==='spot')?pick(ov.brandColours,d.brandColours):null;
    const artIds=(it&&it.artwork)||[];
    return { item:it,
      qty:pick(it&&+it.qty?+it.qty:null,d.expectedQty?+d.expectedQty:null),
      unit:pick(it&&+it.unit?+it.unit:null,null),
      delivery,
      country:pick(ov.country!=null?COUNTRIES[ov.country]:null,d.country!=null?COUNTRIES[d.country]:null),
      productColours:pick(ov.colour?[ov.colour]:null,d.productColours),
      brandMode:bm,
      brandColours:bcol?{v:bcol.v.map(n=>colour(n,b)),src:bcol.src}:(bm&&bm.v==='mono'?{v:[colour('Black',b)],src:bm.src}:null),
      positions:pick(ov.positions,d.positions),
      logos:pick(ov.logos,d.logos),
      artwork:artIds.length?{v:artIds,src:'item'}:null,
      sample:pick(ov.sample,d.sample&&(d.sample._set||d.sample.required!=null)?d.sample:null),
      notes:pick(it&&it.notes,null),
      brandNotes:pick(null,d.brandNotes) }; }
  return {pid,brief,item,eff,colour,LOGOS,BRAND_COLOURS,COUNTRIES};
})();
