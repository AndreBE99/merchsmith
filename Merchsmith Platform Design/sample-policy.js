/* ============================================================
   sample-policy.js — are samples part of the project workflow? (Nov 2026)
   Three layers, each overriding the one above:
     1) Company default   — Distributor Settings › Operations › Samples
     2) Customer override — same tab, per customer (or "Company default")
     3) Project           — the project brief's Project defaults › Sample
                            (starts from the customer's setting until someone changes it)
   …and every product can still be changed on its Sample stage ("Sample not required").
   A product nobody has touched follows the project; once changed by hand it keeps its own choice.
   Store: localStorage 'ms-sample-policy' {company:'required'|'notneeded', customers:{id:value}}
   window.MSSAMPLE: company() · setCompany(v) · customer(id) · override(id) · setOverride(id,v|'')
                    project() → {required, from} · cfg(p) → the product's sampleCfg, defaults applied
   ============================================================ */
window.MSSAMPLE=window.MSSAMPLE||(function(){
  const KEY='ms-sample-policy';
  const PROJECT_CUSTOMER={autumn:'citrix'};   // the worked-example project belongs to Citrix
  const db=()=>{ try{ return Object.assign({company:'required',customers:{}},JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){ return {company:'required',customers:{}}; } };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} try{ window.dispatchEvent(new CustomEvent('ms-sample-policy')); }catch(e){} };
  const company=()=>db().company==='notneeded'?'notneeded':'required';
  const setCompany=v=>{ const o=db(); o.company=v==='notneeded'?'notneeded':'required'; put(o); };
  const override=id=>{ const v=db().customers[id]; return v==='required'||v==='notneeded'?v:''; };
  const setOverride=(id,v)=>{ const o=db(); if(v==='required'||v==='notneeded') o.customers[id]=v; else delete o.customers[id]; put(o); };
  const customer=id=>override(id)||company();
  // the project's setting: the brief's own choice once someone has made one, otherwise the customer's
  function project(){ const B=window.MSBrief&&MSBrief.get?MSBrief.get():null, s=B&&B.defaults&&B.defaults.sample;
    if(s&&s._set) return {required:!!s.required,type:s.type||'branded',from:'project'};
    const c=customer(PROJECT_CUSTOMER.autumn); return {required:c==='required',type:(s&&s.type)||'branded',from:override(PROJECT_CUSTOMER.autumn)?'customer':'company'}; }
  // a product's sample settings: untouched products follow the project; a hand-made choice (_user) is kept
  function cfg(p){ if(!p) return {}; p.design=p.design||{}; const c=p.design.sampleCfg=p.design.sampleCfg||{};
    const untouched=!c._user&&(c._auto||(c.notRequired===undefined&&c.mode===undefined));
    // a sample setting on the product's own brief item (Create Project / View brief › item) comes before the project's
    let iv=null; try{ const X=window.MSBRIEFX, e=X&&X.eff(X.pid(),p.name); if(e&&e.sample&&e.sample.src==='item') iv=e.sample.v; }catch(e){}
    if(untouched){ const req=iv&&iv.required!=null?!!iv.required:project().required; c._auto=true; c.notRequired=!req; if(!req){ c.mode='none'; c.includeBranded=false; } else if(c.mode==='none') delete c.mode; }
    return c; }
  return {company,setCompany,override,setOverride,customer,project,cfg};
})();
