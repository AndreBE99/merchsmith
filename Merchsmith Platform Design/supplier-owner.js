/* ============================================================
   supplier-owner.js — Merchsmith suppliers vs the distributor's own suppliers (Nov 2026, step 1)
   Merchsmith suppliers are added and kept up to date by Merchsmith (Platform Admin); a distributor
   connects to them. A distributor can also add a supplier Merchsmith doesn't have: it's theirs alone
   ("Mojo supplier" — the distributor's short name), with no live feed (products added by hand).
   Contacts follow the same split in step 3 (Merchsmith contacts / Mojo's contacts).

   Every supplier record carries owner: 'merchsmith' or the distributor's key ('mojo').
   The distributor's own suppliers persist in localStorage 'ms-own-suppliers' { [dist]: [supplier] } and are
   merged into ORG_DATA.suppliers on load, so every page that reads ORG_DATA lists them; their names are
   also added to the distributor's supplier list for the Product range (MSCAT distSuppliers).
   window.MSSUPOWN: DIST · short() · owner(s|name) · isOwn(s|name) · label(s|name) · badge(s|name, size) · list() · add(rec) · update(id,patch)
                    account(id) · setAccount(id,patch)   (the distributor's account no, terms, notes, preferred contact)
   ============================================================ */
window.MSSUPOWN=window.MSSUPOWN||(function(){
  const KEY='ms-own-suppliers', SEEDK='ms-own-suppliers-seed', DIST='mojo';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  const av=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  // the distributor's short name: their profile's short name, else the first word of their trading name
  function short(){ try{ const o=window.MSORG&&MSORG.get('distributor'); if(o){ if(o.shortName) return o.shortName; const t=String(o.tradingName||o.name||'').trim(); if(t) return t.split(/\s+/)[0]; } }catch(e){}
    return 'Mojo'; }
  const store=()=>J(KEY,{});
  function list(){ return (store()[DIST]||[]).slice(); }
  function saveList(l){ const o=store(); o[DIST]=l; return P(KEY,o); }
  function blankRec(r){ const name=String(r.name||'').trim();
    return Object.assign({id:'own-'+Date.now().toString(36),name,initials:av(name),kind:'product',domain:'',status:'active',owner:DIST,
      addedAt:new Date().toISOString(),addedBy:(((window.MSID&&MSID.get&&MSID.get())||{}).who)||'Jess Doyle',
      lead:'—',feed:'Manual catalogue',products:0,since:String(new Date().getFullYear()),address:'—',totalOrders:0,lastOrder:'—',totalSpend:'£0',
      paymentTerms:'—',flag:null,service:null,productList:[],contacts:[],comments:[]},r,{name,owner:DIST}); }

  // demo: two suppliers Mojo added itself
  (function seed(){ try{ if(localStorage.getItem(SEEDK)) return; const l=list();
    if(!l.some(s=>s.id==='own-northern')) l.push(blankRec({id:'own-northern',name:'Northern Threads',kind:'product',domain:'northernthreads.co.uk',region:'UK',
      address:'Unit 3, Mill Lane, Bradford BD1 4AA',paymentTerms:'30 days from invoice',since:'2025',addedAt:'2025-09-14T10:00:00Z',addedBy:'Jess Doyle',
      contacts:[{n:'Priya Malik',firstName:'Priya',lastName:'Malik',role:'Contact',title:'Sales',email:'priya@northernthreads.co.uk',tel:'01274 555 210',last:'1w ago',status:'active'}]}));
    if(!l.some(s=>s.id==='own-halden')) l.push(blankRec({id:'own-halden',name:'Halden Print Ltd',kind:'branding',domain:'haldenprint.co.uk',region:'UK',
      address:'4 Canal Wharf, Leeds LS11 5PS',paymentTerms:'14 days from invoice',since:'2026',addedAt:'2026-03-02T10:00:00Z',addedBy:'Dan Hughes',
      contacts:[{n:'Rob Halden',firstName:'Rob',lastName:'Halden',role:'Contact',title:'Owner',email:'rob@haldenprint.co.uk',tel:'0113 555 0182',last:'3d ago',status:'active'}]}));
    saveList(l); localStorage.setItem(SEEDK,'1'); }catch(e){} })();
  (function seedOnb(){ try{ if(localStorage.getItem('ms-ms-onboarded-seed')) return; const l=J('ms-ms-onboarded',[]);
    if(!l.some(x=>x.id==='northernthreads')) l.push({id:'northernthreads',name:'Northern Threads',domain:'northernthreads.co.uk',kind:'product',region:'UK',at:'2026-11-28T09:30:00Z',by:'Merchsmith admin',from:{dist:'mojo',id:'own-northern'}});
    P('ms-ms-onboarded',l); localStorage.setItem('ms-ms-onboarded-seed','1'); }catch(e){} })();
  (function seedAcct(){ try{ if(localStorage.getItem('ms-sup-account-seed')) return; const o=J('ms-sup-account',{}); o[DIST]=o[DIST]||{};
    if(!o[DIST].bagworks) o[DIST].bagworks={accountNo:'MOJ-00418',terms:'45 days from invoice',notes:'Ask for Eve for rush jobs. Free UK delivery over £250.',preferred:'eve@bagworks.co.uk'};
    P('ms-sup-account',o); localStorage.setItem('ms-sup-account-seed','1'); }catch(e){} })();

  // merge into ORG_DATA so every page that lists suppliers shows them; Merchsmith's are marked as such
  // Platform Admin loads this for its seeds and helpers only (window.MSSUPOWN_NOHYDRATE): its supplier lists are Merchsmith's
  function hydrate(){ const D=window.ORG_DATA; if(window.MSSUPOWN_NOHYDRATE||!D||!Array.isArray(D.suppliers)) return;
    D.suppliers.forEach(s=>{ if(!s.owner) s.owner='merchsmith'; });
    const SW=switched();
    list().forEach(r=>{ if(SW[r.id]) return; const i=D.suppliers.findIndex(s=>s.id===r.id); if(i>=0) Object.assign(D.suppliers[i],r); else D.suppliers.push(Object.assign({},r)); });
    Object.keys(SW).forEach(oid=>{ const w=SW[oid]; D.suppliers=D.suppliers.filter(s=>s.id!==oid);
      let ms=D.suppliers.find(s=>s.id===w.to.id||s.name===w.to.name);
      if(!ms){ ms=Object.assign({initials:av(w.to.name),status:'active',lead:'—',feed:'Manual',products:0,since:String(new Date(w.at).getFullYear()),address:'—',totalOrders:0,lastOrder:'—',totalSpend:'£0',paymentTerms:'—',flag:null,service:null,productList:[],contacts:[],comments:[]},w.to,{owner:'merchsmith'}); D.suppliers.push(ms); }
      ms.contacts=ms.contacts||[]; (w.contacts||[]).forEach(c=>{ if(!ms.contacts.some(x=>(x.email||x.n)===(c.email||c.n))) ms.contacts.push(Object.assign({},c,{owner:DIST})); }); });
    // demo: a contact Mojo added itself at BagWorks UK (a Merchsmith supplier)
    const bw=D.suppliers.find(s=>s.id==='bagworks'); if(bw){ bw.contacts=bw.contacts||[]; if(!bw.contacts.some(c=>c.email==='sam.carter@bagworks.co.uk'))
      bw.contacts.push({n:'Sam Carter',firstName:'Sam',lastName:'Carter',role:'Contact',title:'Warehouse lead',email:'sam.carter@bagworks.co.uk',tel:'01772 830 452',last:'2d ago',status:'active',owner:DIST}); } }
  // a distributor's own suppliers are always on their supplier list for the Product range and manual products
  function ensureRange(){ if(window.MSSUPOWN_NOHYDRATE||!window.MSCAT||!MSCAT.distSuppliers||!MSCAT.setDistSuppliers) return; const have=MSCAT.distSuppliers(), add=list().map(s=>s.name).filter(n=>have.indexOf(n)<0);
    if(add.length) MSCAT.setDistSuppliers(have.concat(add)); }

  function find(x){ if(x&&typeof x==='object') return x; const D=window.ORG_DATA||{}; return (D.suppliers||[]).find(s=>s.name===x||s.id===x)||list().find(s=>s.name===x||s.id===x)||null; }
  function owner(x){ const s=find(x); if(!s) return typeof x==='string'&&list().some(r=>r.name===x)?DIST:'merchsmith'; return s.owner||(list().some(r=>r.id===s.id||r.name===s.name)?DIST:'merchsmith'); }
  const isOwn=x=>owner(x)!=='merchsmith';
  const label=x=>isOwn(x)?short()+' supplier':'Merchsmith supplier';
  function badge(x,size){ const own=isOwn(x), t=size==='sm'?(own?short():'Merchsmith'):label(x);
    const m=own&&matchFor(x);
    return `<span class="sup-own ${own?'own':'ms'}${size==='sm'?' sm':''}" title="${esc(own?'Added by '+short()+': only your team sees this supplier':'Added and kept up to date by Merchsmith')}">${esc(t)}</span>`
      +(m?`<span class="sup-own now${size==='sm'?' sm':''}" title="Merchsmith now has this supplier: open it to switch over">Now on Merchsmith</span>`:''); }
  function add(r){ const rec=blankRec(r), l=list(); l.unshift(rec); saveList(l); const D=window.ORG_DATA; if(D&&D.suppliers&&!D.suppliers.some(s=>s.id===rec.id)) D.suppliers.unshift(Object.assign({},rec)); ensureRange(); return rec; }
  /* the distributor's own layer on any supplier (Merchsmith's or theirs): account number, their payment terms,
     notes for their team and the preferred contact (a contact's lower-cased email or name). localStorage 'ms-sup-account' */
  const AKEY='ms-sup-account';
  function account(id){ return Object.assign({accountNo:'',terms:'',notes:'',preferred:''},((J(AKEY,{})[DIST]||{})[id])||{}); }
  function setAccount(id,patch){ const o=J(AKEY,{}); o[DIST]=o[DIST]||{}; o[DIST][id]=Object.assign(account(id),patch,{at:new Date().toISOString()}); return P(AKEY,o); }
  /* ---------- Merchsmith onboarding a supplier a distributor already has (step 4) ----------
     Platform Admin records each supplier it onboards in 'ms-ms-onboarded' [{id,name,domain,kind,at,from:{dist,id}}].
     A distributor's own supplier that matches one (the one it came from, or the same website or name) gets a
     "Now on Merchsmith" prompt. Switching over ('ms-sup-switched' {dist:{ownId:{to,at,contacts}}}): the own supplier is
     hidden, the Merchsmith supplier joins their list, their contacts carry over as Mojo's contacts, their account
     details move across, and their hand-added products move to the Merchsmith supplier (still theirs). */
  const OKEY='ms-ms-onboarded', SWKEY='ms-sup-switched', DISMK='ms-sup-switch-later';
  const onboarded=()=>J(OKEY,[]);
  const switched=()=>(J(SWKEY,{})[DIST]||{});
  const normN=n=>String(n||'').toLowerCase().replace(/\b(ltd|limited|uk|co|inc|plc|llp|the|company)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
  const normD=d=>String(d||'').toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/.*$/,'').trim();
  function matchFor(own){ const o=find(own); if(!o||!isOwn(o)) return null; if(switched()[o.id]) return null;
    return onboarded().find(x=>(x.from&&x.from.dist===DIST&&x.from.id===o.id)||(normD(o.domain)&&normD(o.domain)!=='—'&&normD(x.domain)===normD(o.domain))||(normN(x.name)&&normN(x.name)===normN(o.name)))||null; }
  const later=id=>!!(J(DISMK,{})[DIST]||{})[id];
  function notNow(id){ const o=J(DISMK,{}); o[DIST]=o[DIST]||{}; o[DIST][id]=new Date().toISOString(); P(DISMK,o); }
  function switchOver(ownId){ const own=list().find(s=>s.id===ownId), m=own&&matchFor(own); if(!m) return null;
    const D=window.ORG_DATA||{}; const live=(D.suppliers||[]).find(s=>s.id===ownId)||own;
    const contacts=(live.contacts||own.contacts||[]).map(c=>Object.assign({},c,{owner:DIST}));
    const o=J(SWKEY,{}); o[DIST]=o[DIST]||{}; o[DIST][ownId]={at:new Date().toISOString(),contacts,
      to:{id:m.id,name:m.name,domain:m.domain,kind:m.kind,region:m.region||own.region||'UK'},fromName:own.name}; P(SWKEY,o);
    // account details move across (theirs win where the Merchsmith supplier has none yet)
    const a=account(ownId), b=account(m.id); setAccount(m.id,{accountNo:b.accountNo||a.accountNo,terms:b.terms||a.terms||(own.paymentTerms&&own.paymentTerms!=='—'?own.paymentTerms:''),notes:b.notes||a.notes,preferred:b.preferred||a.preferred});
    // their hand-added products now sit under the Merchsmith supplier (still private to them)
    if(window.MSCAT&&MSCAT.ownProducts&&own.name!==m.name) MSCAT.ownProducts().filter(p=>p.supplier===own.name).forEach(p=>MSCAT.saveOwnProduct(Object.assign({},p,{supplier:m.name})));
    if(window.MSCAT&&MSCAT.distSuppliers&&MSCAT.setDistSuppliers){ const l=MSCAT.distSuppliers().filter(n=>n!==own.name); if(l.indexOf(m.name)<0) l.push(m.name); MSCAT.setDistSuppliers(l); }
    hydrate(); return m; }
  function update(id,patch){ const l=list(), i=l.findIndex(s=>s.id===id); if(i<0) return null; Object.assign(l[i],patch); saveList(l); hydrate(); return l[i]; }

  (function(){ const st=document.createElement('style'); st.textContent=`
    .sup-own{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:800;letter-spacing:.02em;border-radius:6px;padding:2px 7px;white-space:nowrap;vertical-align:middle;}
    .sup-own.ms{background:var(--tint-peri,#eceef9);color:var(--periwinkle-ink,#3C4279);}
    .sup-own.own{background:#fdeaf4;color:#9d0f5f;}
    .sup-own.now{background:#e6f6ee;color:#14664a;margin-left:4px;}
    .sup-own.sm{font-size:10px;padding:1px 6px;margin-left:6px;}
  `; document.head.appendChild(st); })();

  hydrate(); ensureRange();
  document.addEventListener('DOMContentLoaded',()=>{ hydrate(); ensureRange(); });
  return { DIST, short, owner, isOwn, label, badge, list, add, update, hydrate, account, setAccount, onboarded, matchFor, switchOver, notNow, later, switched };
})();
