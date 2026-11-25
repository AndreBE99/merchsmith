/* ============================================================
   sus-data.js — the sustainability fields behind each product (prototype, Nov 2026)
   In production these arrive with the product data (supplier feeds / imports / admin edits).
   Here: hand-entered SAMPLE data for the live store-feed products, and generated sample data
   (with deliberate gaps) for the synthesised catalogue, so "Data NA" cases can be seen.
   A group left out entirely = no data for that pillar → shown as "Data NA" and scored 0.

   Record shape (window.MSSUSDATA.get(id)):
     origin:     {country, factory:bool (named/verified factory), evidence:'A'|'B'|'C'}
     materials:  {composition, recycledPct, renewablePct, traceable:bool, chemistryConcern:bool, evidence}
     longevity:  {lifeYears, warrantyYears, repairable:bool, disposable:bool, evidence}
     packaging:  {materials, recycledPct, plasticFree:bool, recyclable:bool, minimal:bool, hardToRecycle:bool, evidence}
     endOfLife:  {route:'takeback'|'kerbside'|'specialist'|'general', separable:bool, guidance:bool, text, evidence}
     certifications: [{name, scope:'product'|'material', issuer}]   ← PRODUCT certifications (saved against the product)
   MANUFACTURER certifications (company / production site) are saved against the supplier:
     window.MSSUSDATA.supplierCerts(name) → [{name, scope:'company'|'site', issuer}] · setSupplierCerts(name, list)
     localStorage 'ms-sus-supcerts' (Platform Admin › Sustainability › Certifications)
     initiatives:    [{t, verified:bool}]
     extra: string
   EDITING (Nov 2026) — the feed is only the starting point:
     • Platform Admin edits save straight away ('ms-sus-edits'), with a history ('ms-sus-hist').
     • Suppliers submit changes for review ('ms-sus-pending'); nothing changes until Platform Admin approves.
     get(id) → the admin/approved edit if there is one, otherwise the feed/sample record. source(id) says which.
     saveProduct(id,rec,who) · submitProduct(id,rec,{by,supplier,note,evidence}) · submitSupplierCert(supplier,cert,{by,note})
     pending(filter) · decide(reqId, approve, who, reason) · history(id) · requests()
   Evidence tiers (handover §6): A independent certificate/test · B detailed supplier declaration · C unsubstantiated claim
   ============================================================ */
window.MSSUSDATA=window.MSSUSDATA||(function(){
  const O=(country,factory,evidence)=>({country,factory,evidence});
  const SAMPLE={
    'xp-mouse':{ origin:O('China',false,'B'),
      materials:{composition:'Recycled ABS shell (100%), electronics',recycledPct:100,renewablePct:0,traceable:false,evidence:'B'},
      longevity:{lifeYears:2,warrantyYears:1,repairable:false,evidence:'B'},
      packaging:{materials:'Recycled card box, no plastic',recycledPct:70,plasticFree:true,recyclable:true,minimal:false,evidence:'B'},
      endOfLife:{route:'specialist',separable:false,guidance:true,text:'Electrical item: take to a WEEE / small electricals recycling point. Do not put in kerbside recycling.',evidence:'B'},
      certifications:[], initiatives:[{t:'Supplier states a recycled-plastic programme across its tech range',verified:false}],
      extra:'Uses recycled ABS for the shell instead of virgin plastic.' },
    'mp34576':{ origin:O('China',true,'B'),
      materials:{composition:'Wheat-straw / PP blend (30% straw), copper core',recycledPct:0,renewablePct:30,traceable:false,evidence:'C'},
      longevity:{lifeYears:2,warrantyYears:1,repairable:false,evidence:'B'},
      packaging:{materials:'Kraft card sleeve',recycledPct:60,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'specialist',separable:false,guidance:true,text:'Small electricals recycling point.',evidence:'B'},
      certifications:[], initiatives:[] },
    'lm-pen-03':{ origin:O('Belgium',true,'A'),
      materials:{composition:'Antimicrobial biopolymer (bio-based)',recycledPct:0,renewablePct:60,traceable:true,evidence:'B'},
      longevity:{lifeYears:3,warrantyYears:2,repairable:true,evidence:'B'},
      packaging:{materials:'Bulk packed in recycled card',recycledPct:80,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'takeback',separable:true,guidance:true,text:'Refillable; the manufacturer runs a pen take-back scheme.',evidence:'B'},
      certifications:[], initiatives:[{t:'Manufacturer reports climate-neutral production (offset based)',verified:false}],
      extra:'Refillable design extends use beyond the first ink cartridge.' },
    'bw-tote-01':{ origin:O('Bangladesh',true,'A'),
      materials:{composition:'100% recycled cotton',recycledPct:100,renewablePct:0,traceable:true,evidence:'A'},
      longevity:{lifeYears:4,warrantyYears:0,repairable:true,evidence:'B'},
      packaging:{materials:'Paper band, bulk cartons',recycledPct:100,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Not kerbside recyclable but will biodegrade; donate to a charity shop or textiles bank.',evidence:'B'},
      certifications:[{name:'Global Recycled Standard (GRS)',scope:'material',issuer:'Textile Exchange'}], initiatives:[],
      extra:'Around 765,000 litres of water can be saved per tonne of cotton recycled (supplier figure).' },
    'gs-seed-02':{ origin:O('United Kingdom',true,'A'),
      materials:{composition:'FSC cedar, graphite, seed capsule',recycledPct:0,renewablePct:95,traceable:true,evidence:'A'},
      longevity:{lifeYears:1,warrantyYears:0,repairable:false,evidence:'B'},
      packaging:{materials:'Recycled card box',recycledPct:100,plasticFree:true,recyclable:true,minimal:true,evidence:'A'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Plant the stub — the capsule grows herbs or flowers.',evidence:'B'},
      certifications:[{name:'FSC',scope:'material',issuer:'Forest Stewardship Council'}], initiatives:[] },
    'lm-cork-05':{ origin:O('Portugal',true,'B'),
      materials:{composition:'Cork cover, 100% recycled paper',recycledPct:70,renewablePct:30,traceable:true,evidence:'B'},
      longevity:{lifeYears:2,warrantyYears:0,repairable:false,evidence:'B'},
      packaging:{materials:'Paper band',recycledPct:100,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:false,text:'Remove the cover; pages go in paper recycling.',evidence:'B'},
      certifications:[{name:'FSC Recycled',scope:'material',issuer:'Forest Stewardship Council'}], initiatives:[] },
    'gs-garden-01':{ origin:O('Italy',false,'B'),
      materials:{composition:'Recycled terracotta, peat-free compost, seeds',recycledPct:60,renewablePct:30,traceable:false,evidence:'B'},
      longevity:{lifeYears:5,warrantyYears:0,repairable:false,evidence:'C'},
      packaging:{materials:'Card box with paper fill',recycledPct:80,plasticFree:true,recyclable:true,minimal:false,evidence:'B'} ,
      certifications:[], initiatives:[] },
    'tech-bag':{ origin:O('China',false,'C'),
      materials:{composition:'rPET outer (claimed), polyester lining',recycledPct:60,renewablePct:0,traceable:false,evidence:'C'},
      longevity:{lifeYears:4,warrantyYears:1,repairable:false,evidence:'B'},
      packaging:{materials:'Polybag',recycledPct:0,plasticFree:false,recyclable:false,minimal:true,evidence:'B'},
      endOfLife:{route:'general',separable:false,guidance:false,text:'',evidence:'B'},
      certifications:[], initiatives:[] },
    'rpet-pouch':{ origin:O('Vietnam',true,'B'),
      materials:{composition:'rPET (from ~8 bottles)',recycledPct:90,renewablePct:0,traceable:true,evidence:'A'},
      longevity:{lifeYears:3,warrantyYears:0,repairable:false,evidence:'B'},
      packaging:{materials:'Recycled polybag',recycledPct:100,plasticFree:false,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'specialist',separable:false,guidance:true,text:'Textile recycling bank.',evidence:'B'},
      certifications:[{name:'Global Recycled Standard (GRS)',scope:'material',issuer:'Textile Exchange'}], initiatives:[] },
    'hoton-a5':{ origin:O('China',true,'B'),
      materials:{composition:'Kraft board, recycled paper',recycledPct:80,renewablePct:20,traceable:false,evidence:'B'},
      longevity:{lifeYears:1,warrantyYears:0,repairable:false,evidence:'B'},
      packaging:{materials:'Bulk carton',recycledPct:100,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Paper recycling.',evidence:'B'},
      certifications:[{name:'FSC Recycled',scope:'material',issuer:'Forest Stewardship Council'}], initiatives:[] },
    'hw-tee':{ origin:O('Bangladesh',true,'A'),
      materials:{composition:'240gsm organic cotton',recycledPct:0,renewablePct:100,traceable:true,evidence:'A'},
      longevity:{lifeYears:3,warrantyYears:0,repairable:true,evidence:'B'},
      packaging:{materials:'Individual polybag',recycledPct:0,plasticFree:false,recyclable:false,minimal:false,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Donate or use a textiles bank.',evidence:'B'},
      certifications:[{name:'GOTS',scope:'product',issuer:'Global Organic Textile Standard'}], initiatives:[] },
    'yeti-cup':{ origin:O('China',false,'B'),
      materials:{composition:'18/8 stainless steel (virgin), PP lid',recycledPct:0,renewablePct:0,traceable:false,evidence:'B'},
      longevity:{lifeYears:8,warrantyYears:5,repairable:true,evidence:'A'},
      packaging:{materials:'Printed card box',recycledPct:30,plasticFree:true,recyclable:true,minimal:false,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Steel body is widely recyclable; remove the lid.',evidence:'B'},
      certifications:[], initiatives:[] },
    'bamboo-brush':{ origin:O('China',true,'B'),
      materials:{composition:'Bamboo handle, nylon bristles',recycledPct:0,renewablePct:85,traceable:false,evidence:'B'},
      longevity:{lifeYears:0.25,warrantyYears:0,repairable:false,disposable:true,evidence:'B'},
      packaging:{materials:'Kraft card',recycledPct:100,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'kerbside',separable:true,guidance:true,text:'Pull out the bristles (general waste); the handle can be composted.',evidence:'B'},
      certifications:[{name:'FSC',scope:'material',issuer:'Forest Stewardship Council'}], initiatives:[] },
    'lanyard':{ origin:O('China',false,'B'),
      materials:{composition:'rPET strap, metal clip',recycledPct:80,renewablePct:0,traceable:false,evidence:'B'},
      longevity:{lifeYears:1,warrantyYears:0,repairable:false,evidence:'B'},
      endOfLife:{route:'general',separable:false,guidance:false,text:'',evidence:'B'},
      certifications:[], initiatives:[] },
    'umbrella':{ origin:O('China',true,'B'),
      materials:{composition:'rPET canopy, fibreglass frame',recycledPct:50,renewablePct:0,traceable:false,evidence:'B'},
      longevity:{lifeYears:5,warrantyYears:2,repairable:true,evidence:'B'},
      packaging:{materials:'Paper sleeve',recycledPct:80,plasticFree:true,recyclable:true,minimal:true,evidence:'B'},
      endOfLife:{route:'specialist',separable:true,guidance:true,text:'Separate canopy and frame; the manufacturer offers repairs.',evidence:'B'},
      certifications:[{name:'Global Recycled Standard (GRS)',scope:'material',issuer:'Textile Exchange'}], initiatives:[] }
  };
  // ---- generated sample data for the synthesised catalogue (deterministic, with gaps) ----
  function rng(s){ let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; }
  const COUNTRIES=['China','China','China','India','Vietnam','Bangladesh','Portugal','Poland','Turkey','United Kingdom','Germany','Taiwan'];
  function gen(p){ const r=rng('sus-'+p.id), n=String(p.name||'').toLowerCase(), pick=a=>a[Math.floor(r()*a.length)], tier=()=>pick(['A','B','B','B','C']);
    const rec=/recycl|rpet/.test(n), ren=/bamboo|cork|organic|jute|wheat|wood|seed|canvas/.test(n), steel=/steel/.test(n), tech=/earbud|charg|cable|mouse|speaker|tech/.test(n);
    const d={};
    if(r()>.08) d.origin=O(pick(COUNTRIES),r()>.55,tier());
    if(r()>.1) d.materials={composition:rec?'Recycled '+(/rpet/.test(n)?'PET':'material')+' (supplier stated)':ren?'Plant-based / renewable material':steel?'Stainless steel':'Conventional plastic / mixed',
      recycledPct:rec?Math.round(40+r()*60):Math.round(r()*15),renewablePct:ren?Math.round(40+r()*55):0,traceable:r()>.6,chemistryConcern:!rec&&!ren&&r()>.8,evidence:tier()};
    if(r()>.25) d.longevity={lifeYears:steel?5+Math.round(r()*5):tech?1+Math.round(r()*3):Math.round(r()*40)/10+.5,warrantyYears:steel?Math.round(r()*5):tech?1:0,repairable:r()>.7,disposable:r()>.92,evidence:tier()};
    if(r()>.35) d.packaging={materials:pick(['Recycled card box','Kraft sleeve','Polybag','Card box with plastic window','Bulk carton']),recycledPct:Math.round(r()*100),plasticFree:r()>.4,recyclable:r()>.3,minimal:r()>.5,hardToRecycle:r()>.88,evidence:tier()};
    if(r()>.3) d.endOfLife={route:tech?'specialist':pick(['kerbside','kerbside','specialist','general','takeback']),separable:r()>.45,guidance:r()>.4,text:'',evidence:tier()};
    d.certifications=r()>.7?[pick([{name:'FSC',scope:'material',issuer:'Forest Stewardship Council'},{name:'Global Recycled Standard (GRS)',scope:'material',issuer:'Textile Exchange'},{name:'OEKO-TEX Standard 100',scope:'product',issuer:'OEKO-TEX'}])]:[];
    d.initiatives=[]; d._generated=true; return d; }
  const cache={};
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const changed=()=>{ try{ window.dispatchEvent(new CustomEvent('ms-sus-change')); }catch(e){} };
  const clone=o=>JSON.parse(JSON.stringify(o||{}));
  function feed(id,p){ if(SAMPLE[id]) return SAMPLE[id]; if(cache[id]) return cache[id]; return cache[id]=gen(p||{id,name:id}); }
  function get(id,p){ const e=J('ms-sus-edits',{})[id]; return e&&e.rec?e.rec:feed(id,p); }
  function source(id){ const e=J('ms-sus-edits',{})[id]; return e?{via:e.via,by:e.by,at:e.at}:{via:SAMPLE[id]?'feed':'generated'}; }
  function log(id,entry){ const H=J('ms-sus-hist',{}); (H[id]=H[id]||[]).unshift(Object.assign({at:new Date().toISOString()},entry)); P('ms-sus-hist',H); }
  const history=id=>J('ms-sus-hist',{})[id]||[];
  function saveProduct(id,rec,who,via){ const E=J('ms-sus-edits',{}); rec=clone(rec); delete rec._generated; E[id]={rec,by:who||'Platform Admin',at:new Date().toISOString(),via:via||'admin'}; P('ms-sus-edits',E);
    log(id,{by:who||'Platform Admin',what:via==='supplier'?'Supplier change approved':'Edited by Platform Admin'}); changed(); }
  function revert(id,who){ const E=J('ms-sus-edits',{}); delete E[id]; P('ms-sus-edits',E); log(id,{by:who||'Platform Admin',what:'Reverted to the supplier feed'}); changed(); }
  // supplier submissions — wait for Platform Admin
  const requests=()=>J('ms-sus-pending',[]);
  const pending=f=>requests().filter(r=>r.status==='pending'&&(!f||f(r)));
  function submitProduct(id,rec,o){ const L=requests(); L.filter(r=>r.pid===id&&r.status==='pending').forEach(r=>{ r.status='replaced'; });
    rec=clone(rec); delete rec._generated;
    L.unshift({id:'sr'+Date.now().toString(36),type:'product',pid:id,rec,before:clone(get(id)),by:o.by,supplier:o.supplier,note:o.note||'',evidence:o.evidence||'',at:new Date().toISOString(),status:'pending'}); P('ms-sus-pending',L);
    log(id,{by:o.by,what:'Change submitted by '+o.supplier+' for review'}); changed(); }
  function submitSupplierCert(supplier,cert,o){ const L=requests(); L.unshift({id:'sr'+Date.now().toString(36),type:'supplier',supplier,cert,by:o.by,note:o.note||'',evidence:o.evidence||'',at:new Date().toISOString(),status:'pending'}); P('ms-sus-pending',L); changed(); }
  function decide(reqId,approve,who,reason){ const L=requests(), r=L.find(x=>x.id===reqId); if(!r) return;
    r.status=approve?'approved':'rejected'; r.decidedBy=who||'Platform Admin'; r.decidedAt=new Date().toISOString(); r.reason=reason||'';
    if(approve&&r.type==='product') saveProduct(r.pid,r.rec,(who||'Platform Admin'),'supplier');
    if(approve&&r.type==='supplier'){ const C=supplierCerts(r.supplier).slice(); C.push(r.cert); setSupplierCerts(r.supplier,C); }
    if(!approve&&r.type==='product') log(r.pid,{by:who||'Platform Admin',what:'Supplier change rejected'+(reason?': '+reason:'')});
    P('ms-sus-pending',L); changed(); }
  // ---- manufacturer certifications, saved against the supplier (sample defaults; admin can edit) ----
  const SUP_DEFAULT={
    'Lumen Supplies':[{name:'ISO 14001',scope:'site',issuer:'Accredited certification body'}],
    'BagWorks UK':[{name:'Fair Wear',scope:'company',issuer:'Fair Wear Foundation'}],
    'GreenStock':[{name:'B Corp',scope:'company',issuer:'B Lab'}],
    'PrintHouse Studio':[{name:'Fair Wear',scope:'company',issuer:'Fair Wear Foundation'},{name:'Sedex SMETA',scope:'site',issuer:'Sedex'}]};
  const supAll=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem('ms-sus-supcerts')||'null'); }catch(e){} return o||JSON.parse(JSON.stringify(SUP_DEFAULT)); };
  const supplierCerts=name=>supAll()[name]||[];
  function setSupplierCerts(name,list){ const o=supAll(); o[name]=list; try{ localStorage.setItem('ms-sus-supcerts',JSON.stringify(o)); }catch(e){} try{ window.dispatchEvent(new CustomEvent('ms-sus-change')); }catch(e){} }
  return {get, feed, source, SAMPLE, supplierCerts, setSupplierCerts, suppliersWithCerts:()=>Object.keys(supAll()),
    saveProduct, revert, history, requests, pending, submitProduct, submitSupplierCert, decide};
})();
