/* ============================================================
   proj-state.js — Draft → Live project lifecycle (Nov 2026)

   Every project starts as a DRAFT. Mojo can work on every area (design,
   price, sample, stock); the CUSTOMER can only add ideas and order samples
   until it goes live (their Design/Price/Stock areas are locked).
   While a project is a draft nobody is notified, except someone it is
   shared with, who gets one "shared a draft with you" notification.
     · A customer's draft is private to the customer until they share it
       with someone at Mojo (then it shows in the distributor's Projects).
     · A draft made by Mojo (new project, from a lead) is private to Mojo
       until it is shared with someone at the customer.
     · Account managers make a draft LIVE. Everyone on the project is
       notified, and visuals, proofs and prices open up. Live is one-way;
       after that the status follows the products (In Progress … Delivered).
   A project with no saved record counts as a draft while every product
   is still an idea (design, price and stock untouched; samples allowed).

   Store: localStorage 'ms-proj-state' = { [projectId]: {state:'draft'|'live',
     by:'cust'|'dist', owner, created, shared:[{n,org:'mojo'|'cust',title,at,by}],
     liveAt, liveBy} }

   window.MSPSTATE:
     state(p)            'draft' | 'live'        (p = project or id)
     visible(p, side)    can this side ('cust'|'dist') see it in lists
     can(p, area, side)  may this side work on this area (customer: samples only while a draft)
     created(id, side, who)   mark a brand-new project as a draft
     add(p, people, side)     share / add collaborators (people: [{n,org,title}])
     goLive(p)           make it live and notify everyone on it
     people(p)           everyone on the project [{n,org,title}]
     directory(p)        who can be added: {mojo:[…], cust:[…]}
     mountProject({pid, side, embed})   status chip, draft bar, locked areas
   ============================================================ */
window.MSPSTATE=window.MSPSTATE||(function(){
  const KEY='ms-proj-state';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // a customer's own draft in the demo data: not shared yet, so Mojo can't see it
  const SEED={ 'c-winter':{state:'draft',by:'cust',owner:'Sara Kemp',created:Date.now()-3*864e5,shared:[{n:'Leo Tran',org:'cust',title:'Marketing Coordinator',at:Date.now()-2*864e5,by:'Sara Kemp'}]} };
  const load=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } };
  const save=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const rec=id=>Object.assign({shared:[]},JSON.parse(JSON.stringify(SEED[id]||{})),load()[id]||{});
  function put(id,patch){ const o=load(); o[id]=Object.assign(rec(id),patch); save(o); }
  const proj=p=>typeof p==='string'?((window.DPROJ&&(DPROJ.raw||DPROJ.all)().find(x=>x.id===p))||null):p;   // unknown id → not a platform project (treated as live)

  const quiet=i=>i.areas?(i.areas.design==='dash'&&i.areas.price==='dash'&&i.areas.stock==='dash'):i.st==='idea';
  function state(p){ p=proj(p); if(!p||!p.id) return 'live'; const r=rec(p.id); if(r.state) return r.state;
    // no record yet: a draft while nothing has been started. Saved the first time, so Mojo working on
    // design or price in the draft doesn't turn it live by itself.
    const d=(p.items||[]).every(quiet)?'draft':'live'; if(d==='draft') put(p.id,{state:'draft'}); return d; }
  const isDraft=p=>state(p)==='draft';
  function visible(p,side){ p=proj(p); if(!p||!isDraft(p)) return true; const r=rec(p.id), by=r.by||'dist';
    return side===by||(r.shared||[]).some(s=>s.org===(side==='dist'?'mojo':'cust')); }
  const can=(p,area,side)=>side!=='cust'||!isDraft(p)||area==='sample';   // only the customer is limited in a draft
  const me=side=>{ const g=(window.MSID&&MSID.get&&MSID.get())||{}; return g.who||(side==='cust'?'Sara Kemp':'Jess Doyle'); };
  function created(id,side,who){ if(!id) return; const r=load()[id]; if(r&&r.state) return; put(id,{state:'draft',by:side,owner:who||me(side),created:Date.now()}); }

  /* ---------- people ---------- */
  const MOJO_FB=[['Jess Doyle','Managing Director'],['Cara Lyon','Senior Account Manager'],['Ben Shaw','Account Manager'],['Sara Malik','Account Manager'],
    ['Alex Stone','Artworker · Studio'],['Raf Price','Senior Designer · Studio'],['Nia Patel','Junior Designer · Studio'],['Dan Hughes','Production Manager']];
  const CUST_FB={Citrix:[['Sara Kemp','Head of Brand'],['Leo Tran','Marketing Coordinator'],['Amy Frost','Social Media Exec'],['Priya Nair','People Ops Lead'],['Marcus Webb','Events Manager'],['Nina Holt','Finance Manager'],['Amira Patel','Procurement'],['Douglas Reed','Operations']]};
  function directory(p){ p=proj(p)||{}; const D=window.ORG_DATA||{};
    let mojo=(D.mojoTeams||[]).flatMap(t=>(t.users||[]).map(u=>({n:u.n,org:'mojo',title:(u.title||u.role||'')+(t.name==='Studio'?' · Studio':'')})));
    if(!mojo.length) mojo=MOJO_FB.map(([n,title])=>({n,org:'mojo',title}));
    if(p.am&&!mojo.some(x=>x.n===p.am)) mojo.unshift({n:p.am,org:'mojo',title:'Account Manager'});
    const c=(D.customers||[]).find(x=>x.name===p.customer);
    let cust=c?(c.teams||[]).flatMap(t=>(t.users||[]).map(u=>({n:u.n,org:'cust',title:u.title||u.role||''}))):[];
    if(!cust.length) cust=(CUST_FB[p.customer]||[]).map(([n,title])=>({n,org:'cust',title}));
    if(p.client&&!cust.some(x=>x.n===p.client)) cust.unshift({n:p.client,org:'cust',title:'Client contact'});
    return {mojo,cust}; }
  function people(p){ p=proj(p); if(!p) return []; const r=rec(p.id), out=[], add=x=>{ if(x&&x.n&&!out.some(y=>y.n===x.n)) out.push(x); };
    if(r.owner) add({n:r.owner,org:(r.by||'dist')==='cust'?'cust':'mojo',title:'Created the project'});
    if((r.by||'dist')==='dist'||!isDraft(p)) add({n:p.am,org:'mojo',title:'Account Manager'});
    (r.shared||[]).forEach(add); return out; }

  /* ---------- notifications ---------- */
  function notify(role,n){ const go=()=>{ try{ MSNOTIF.push(role,Object.assign({group:'proj:'+(n.pid||'')},n)); }catch(e){} };
    if(window.MSNOTIF) return go();
    let s=document.querySelector('script[data-psx-notif]'); if(!s){ s=document.createElement('script'); s.src='notifications.js?v=16'; s.setAttribute('data-psx-notif',''); document.body.appendChild(s); }
    s.addEventListener('load',go); }
  const url=id=>'Merchsmith Project - Autumn Giveaways.html'+(id&&id!=='autumn'?'#pid='+encodeURIComponent(id):'');
  const roleOf=org=>org==='mojo'?'distributor':'customer';
  const names=l=>l.length<3?l.join(' and '):l.slice(0,-1).join(', ')+' and '+l[l.length-1];

  function add(p,list,side){ p=proj(p); if(!p) return []; const r=rec(p.id), who=me(side);
    const fresh=(list||[]).filter(x=>x&&x.n&&!(r.shared||[]).some(s=>s.n===x.n));
    if(!fresh.length) return [];
    put(p.id,{shared:(r.shared||[]).concat(fresh.map(x=>({n:x.n,org:x.org,title:x.title||'',at:Date.now(),by:who})))});
    const draft=isDraft(p);
    // drafts are quiet: only a customer sharing their draft tells the people it's shared with.
    // Mojo adding people to a draft is silent; they hear when it goes live.
    if(draft&&side==='dist') return fresh;
    ['mojo','cust'].forEach(org=>{ const g=fresh.filter(x=>x.org===org); if(!g.length) return;
      notify(roleOf(org),draft
        ? {ev:'draft_shared',pid:p.id,title:who+' shared a draft project with you',body:p.name+(p.customer?' · '+p.customer:'')+' · shared with '+names(g.map(x=>x.n)),href:url(p.id)}
        : {ev:'proj_added',pid:p.id,title:who+' added you to '+p.name,body:(p.customer?p.customer+' · ':'')+'added '+names(g.map(x=>x.n)),href:url(p.id)}); });
    return fresh; }

  function goLive(p){ p=proj(p); if(!p||!isDraft(p)) return; const who=me('dist');
    put(p.id,{state:'live',liveAt:Date.now(),liveBy:who});
    const ppl=people(p).filter(x=>x.n!==who);
    ['mojo','cust'].forEach(org=>{ const g=ppl.filter(x=>x.org===org); if(!g.length) return;
      notify(roleOf(org),{ev:'proj_live',pid:p.id,title:p.name+' is now live',body:who+' made it live. Visuals, proofs and prices can now be added.',href:url(p.id)}); });
    try{ sessionStorage.setItem('psx-live-'+p.id,String(ppl.length)); }catch(e){}
    window.dispatchEvent(new CustomEvent('ms-proj-state',{detail:{id:p.id,state:'live'}})); return ppl; }

  /* ---------- UI ---------- */
  const CSS=`
  .psx-chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#8a5a00;background:#fff4d6;border:1px solid #f3d27a;border-radius:999px;padding:3px 10px;vertical-align:middle;white-space:nowrap;}
  .psx-chip.live{color:var(--green-deep,#1c7a5e);background:var(--tint-green,#e3f3ea);border-color:#b9e0c9;}
  .ptwrap .psx-chip{margin-left:0;align-self:flex-start;}   /* under the title, lined up with its left edge */
  .psx-bar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:#fffaeb;border:1.5px solid #f3d27a;border-radius:16px;padding:14px 18px;margin:14px 0 4px;}
  .psx-bar.live{background:var(--tint-green,#e3f3ea);border-color:#b9e0c9;}
  /* compact draft bar in the title toolbar, left of Activity (Dec 2026) */
  .titletools #psxBar{display:contents;}
  html.pm-isopen .titletools #psxBar .psx-cbar{display:none!important;}   /* the product window has its own header */
  .titletools{flex-wrap:wrap;justify-content:flex-end;}
  .psx-cbar{position:relative;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 5px 0 12px;background:#fffaeb;border:1.5px solid #f3d27a;border-radius:12px;white-space:nowrap;}
  .psx-cbar.live{background:var(--tint-green,#e3f3ea);border-color:#b9e0c9;}
  .psx-ctag{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:800;color:#8a5a00;}
  .psx-cbar.live .psx-ctag{color:#14664a;}
  .psx-ctag i{width:8px;height:8px;border-radius:50%;background:#e0a100;}
  .psx-cbar.live .psx-ctag i{background:#2f9e64;}
  .psx-info{width:20px;height:20px;border-radius:50%;border:1.5px solid #e0b860;background:#fff;color:#8a5a00;font:800 11px/1 Georgia,serif;font-style:italic;cursor:pointer;display:grid;place-items:center;padding:0;}
  .psx-cbar.live .psx-info{border-color:#9fd1b4;color:#14664a;}
  .psx-cbar .psx-btn{padding:7px 12px;font-size:12.5px;border-radius:9px;}
  .psx-cbar .psx-x{font-size:16px;padding:2px 6px;}
  .psx-pop{position:absolute;top:calc(100% + 8px);right:0;z-index:40;width:340px;white-space:normal;background:#fff;border:1px solid var(--line-soft,#e3e4ee);border-radius:12px;box-shadow:0 14px 36px rgba(20,22,45,.16);padding:12px 14px;font-size:13px;line-height:1.5;color:var(--ink-2,#4a4d63);}
  .psx-pop b{display:block;color:var(--ink,#1e2033);font-size:13.5px;margin-bottom:3px;}
  .psx-pop[hidden]{display:none;}
  .psx-tx{flex:1;min-width:240px;display:flex;flex-direction:column;gap:3px;}
  .psx-tx b{font-size:14.5px;color:var(--ink,#1e2033);}
  .psx-tx span{font-size:13px;color:var(--ink-2,#4a4d63);line-height:1.5;}
  .psx-who{display:flex;align-items:center;}
  .psx-av{width:30px;height:30px;border-radius:50%;background:var(--periwinkle,#7b85c5);color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;border:2px solid #fff;margin-left:-8px;overflow:hidden;}
  .psx-av:first-child{margin-left:0;} .psx-av.cust{background:#51768c;} .psx-av img{width:100%;height:100%;object-fit:cover;}
  .psx-acts{display:flex;gap:8px;flex-wrap:wrap;}
  .psx-btn{font:inherit;font-size:13px;font-weight:800;border-radius:10px;padding:9px 15px;cursor:pointer;border:1.5px solid var(--line-soft,#e3e4ee);background:#fff;color:var(--ink,#1e2033);}
  .psx-btn:hover{border-color:var(--periwinkle,#7b85c5);}
  .psx-btn.go{background:var(--periwinkle-deep,#3C4279);border-color:var(--periwinkle-deep,#3C4279);color:#fff;}
  .psx-x{font:inherit;font-size:18px;line-height:1;background:none;border:0;color:var(--ink-3,#7a7d93);cursor:pointer;padding:4px;}
  html.ms-draft #pmsec-design .pm-info,html.ms-draft #pmsec-price .pm-info,html.ms-draft #pmsec-stock .pm-info,
  html.ms-draft #pmsec-design .pm-secact,html.ms-draft #pmsec-price .pm-secact,html.ms-draft #pmsec-stock .pm-secact{opacity:.45;pointer-events:none;filter:grayscale(.4);}
  html.ms-draft #pmsec-design::before,html.ms-draft #pmsec-price::before,html.ms-draft #pmsec-stock::before{content:"Draft project: this opens once Mojo makes the project live. You can order samples now.";display:block;font-size:12.5px;font-weight:700;color:#8a5a00;background:#fffaeb;border:1px solid #f3d27a;border-radius:10px;padding:9px 12px;margin:0 0 12px;}
  .psx-scrim{position:fixed;inset:0;background:rgba(20,22,45,.45);z-index:1000;display:grid;place-items:center;padding:16px;}
  .psx-dlg{background:#fff;border-radius:18px;width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(20,22,45,.3);}
  .psx-dh{padding:20px 22px 10px;} .psx-dh h3{font-family:var(--serif,Georgia);font-weight:500;font-size:22px;margin:0 0 4px;} .psx-dh p{margin:0;font-size:13px;color:var(--ink-2,#4a4d63);line-height:1.5;}
  .psx-db{padding:6px 22px;overflow:auto;}
  .psx-db input[type=search]{width:100%;font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft,#e3e4ee);border-radius:10px;padding:9px 12px;margin:4px 0 8px;}
  .psx-g{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3,#7a7d93);margin:12px 0 4px;}
  .psx-p{display:flex;align-items:center;gap:10px;padding:7px 4px;border-top:1px solid var(--paper-2,#f1f1f6);font-size:13.5px;cursor:pointer;}
  .psx-p input{width:17px;height:17px;accent-color:var(--periwinkle-deep,#3C4279);} .psx-p small{color:var(--ink-3,#7a7d93);margin-left:auto;font-size:12px;text-align:right;}
  .psx-p.on{opacity:.6;cursor:default;}
  .psx-df{display:flex;gap:8px;justify-content:flex-end;align-items:center;padding:14px 22px 18px;border-top:1px solid var(--paper-2,#f1f1f6);}
  .psx-df .psx-note{margin-right:auto;font-size:12px;color:var(--ink-3,#7a7d93);}
  .psx-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#1e2033;color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:12px;z-index:1100;box-shadow:0 10px 30px rgba(0,0,0,.25);}`;
  function style(){ if(document.getElementById('psxCss')) return; const s=document.createElement('style'); s.id='psxCss'; s.textContent=CSS; document.head.appendChild(s); }
  function toast(m){ const t=document.createElement('div'); t.className='psx-toast'; t.textContent=m; document.body.appendChild(t); setTimeout(()=>t.remove(),3200); }
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const avs=l=>l.slice(0,5).map(x=>{ const u=window.MSAvatar&&MSAvatar.url&&MSAvatar.url(x.n); return `<span class="psx-av ${x.org==='cust'?'cust':''}" title="${esc(x.n)}${x.title?' · '+esc(x.title):''}">${u?`<img src="${u}" alt="">`:ini(x.n)}</span>`; }).join('')+(l.length>5?`<span class="psx-av" title="${esc(l.slice(5).map(x=>x.n).join(', '))}">+${l.length-5}</span>`:'');
  const chip=p=>isDraft(p)?'<span class="psx-chip" title="Draft: only samples can be ordered until it goes live">Draft</span>':'';

  // pick people to share with / add. side decides the wording and who is notified.
  function pick(p,side,done){ p=proj(p); style(); const D=directory(p), on=new Set(people(p).map(x=>x.n)), draft=isDraft(p);
    const custName=p.customer||'Your organisation';
    const groups=side==='cust'?[['At Mojo Promotions',D.mojo],['Your team at '+custName,D.cust]]:[['Mojo Promotions team (account managers, studio, production)',D.mojo],[custName,D.cust]];
    const title=side==='cust'&&draft?'Share your draft':'Add collaborators';
    const note=draft?(side==='cust'?'Only the people you pick are told. Nobody else is notified while it’s a draft.':'Nobody is notified while it’s a draft. Everyone on the project is told when you make it live.'):'The people you add are notified straight away.';
    const M=document.createElement('div'); M.className='psx-scrim';
    M.innerHTML=`<div class="psx-dlg" role="dialog" aria-label="${esc(title)}"><div class="psx-dh"><h3>${esc(title)}</h3><p>${esc(p.name)}${draft?' is a draft. ':'. '}${esc(note)}</p></div>
      <div class="psx-db"><input type="search" placeholder="Search people" aria-label="Search people">${groups.map(([h,l])=>`<div class="psx-gw"><div class="psx-g">${esc(h)}</div>${l.map(x=>`<label class="psx-p ${on.has(x.n)?'on':''}" data-n="${esc(x.n.toLowerCase())}"><input type="checkbox" value="${esc(x.n)}" data-org="${x.org}" data-title="${esc(x.title)}" ${on.has(x.n)?'checked disabled':''}><span>${esc(x.n)}</span><small>${on.has(x.n)?'On this project':esc(x.title)}</small></label>`).join('')}</div>`).join('')}</div>
      <div class="psx-df"><span class="psx-note" id="psxN">Nobody picked yet</span><button class="psx-btn" data-c>Cancel</button><button class="psx-btn go" data-ok disabled>${side==='cust'&&draft?'Share draft':'Add'}</button></div></div>`;
    document.body.appendChild(M);
    const boxes=[...M.querySelectorAll('input[type=checkbox]:not([disabled])')], ok=M.querySelector('[data-ok]');
    const sel=()=>boxes.filter(b=>b.checked);
    const upd=()=>{ const n=sel().length; ok.disabled=!n; M.querySelector('#psxN').textContent=n?n+' picked':'Nobody picked yet'; };
    boxes.forEach(b=>b.onchange=upd);
    const q=M.querySelector('input[type=search]'); q.oninput=()=>{ const v=q.value.trim().toLowerCase(); M.querySelectorAll('.psx-p').forEach(l=>l.hidden=!!v&&!l.dataset.n.includes(v)); };
    const close=()=>{ M.remove(); document.removeEventListener('keydown',esc_); }; const esc_=e=>{ if(e.key==='Escape') close(); }; document.addEventListener('keydown',esc_);
    M.onclick=e=>{ if(e.target===M||e.target.closest('[data-c]')) close(); };
    ok.onclick=()=>{ const l=sel().map(b=>({n:b.value,org:b.dataset.org,title:b.dataset.title})); const f=add(p,l,side); close();
      toast(f.length?(draft&&side==='dist'?'Added '+names(f.map(x=>x.n))+'. They’ll be told when the project goes live.':(draft?'Shared with ':'Added and notified ')+names(f.map(x=>x.n))+'.'):'Nothing changed.'); if(done) done(); };
    setTimeout(()=>q.focus(),30); }

  function confirmLive(p,done){ p=proj(p); style(); const ppl=people(p).filter(x=>x.n!==me('dist'));
    const M=document.createElement('div'); M.className='psx-scrim';
    M.innerHTML=`<div class="psx-dlg" role="dialog" aria-label="Make the project live"><div class="psx-dh"><h3>Make “${esc(p.name)}” live?</h3>
      <p>The customer can then see and approve visuals, proofs and prices, and ${ppl.length?'these people are notified: <b>'+esc(names(ppl.map(x=>x.n)))+'</b>.':'nobody else is on the project yet, so nobody is notified. You can add collaborators first.'} A live project can’t go back to draft.</p></div>
      <div class="psx-df"><button class="psx-btn" data-add>Add collaborators first</button><span style="flex:1"></span><button class="psx-btn" data-c>Cancel</button><button class="psx-btn go" data-ok>Make live</button></div></div>`;
    document.body.appendChild(M); const close=()=>M.remove();
    M.onclick=e=>{ if(e.target===M||e.target.closest('[data-c]')) return close(); if(e.target.closest('[data-add]')){ close(); pick(p,'dist',()=>confirmLive(p,done)); return; }
      if(e.target.closest('[data-ok]')){ close(); const l=goLive(p)||[]; toast(p.name+' is live.'+(l.length?' '+l.length+' '+(l.length===1?'person was':'people were')+' notified.':'')); if(done) done(); } }; }

  function barHTML(p,side){ const r=rec(p.id), ppl=people(p);
    if(!isDraft(p)){ let n=null; try{ n=sessionStorage.getItem('psx-live-'+p.id); }catch(e){} if(n==null) return '';
      return `<div class="psx-bar live"><div class="psx-tx"><b>This project is live</b><span>${+n?n+' '+(+n===1?'person was':'people were')+' notified. ':''}Visuals, proofs and prices can now be added.</span></div><div class="psx-who">${avs(ppl)}</div><button class="psx-x" data-psx-x aria-label="Dismiss">×</button></div>`; }
    const sh=(r.shared||[]).filter(s=>s.org==='mojo'), by=r.by||'dist';
    if(side==='cust') return `<div class="psx-bar"><div class="psx-tx"><b>Draft project${by==='cust'?': only you and the people you share it with can see it':''}</b><span>Add product ideas and order samples now. ${sh.length?'Shared with '+esc(names(sh.map(s=>s.n)))+' at Mojo Promotions, who can make it live to start visuals, proofs and prices.':'Share it with Mojo Promotions when you’re ready for visuals, proofs and prices.'} Nobody is notified while it’s a draft, except the people you share it with.</span></div>
      <div class="psx-who">${avs(ppl)}</div><div class="psx-acts"><button class="psx-btn go" data-psx-share>Share your draft / Add collaborators</button></div></div>`;
    const from=by==='cust'?(r.shared||[]).find(s=>s.org==='mojo'):null;
    return `<div class="psx-bar"><div class="psx-tx"><b>Draft project${from?' shared by '+esc(from.by||r.owner||'the customer')+' on '+new Date(from.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''}</b><span>You can work on every area now. The customer can only add ideas and order samples until you make it live; everyone on the project is told then. No notifications are sent while it’s a draft.</span></div>
      <div class="psx-who">${avs(ppl)}</div><div class="psx-acts"><button class="psx-btn" data-psx-share>Add collaborators</button><button class="psx-btn go" data-psx-live>Make live</button></div></div>`; }

  // the same bar, compact, for the project title toolbar: status + (i) for the explanation + the actions
  function compactHTML(p,side){ const full=barHTML(p,side); if(!full) return ''; const d=document.createElement('div'); d.innerHTML=full; const bar=d.firstElementChild;
    const live=bar.classList.contains('live'), b=bar.querySelector('.psx-tx b'), sp=bar.querySelector('.psx-tx span');
    const head=live?'Live':'Draft', tip=(b?b.textContent:'')+'. '+(sp?sp.textContent:'');
    const acts=[...bar.querySelectorAll('.psx-acts .psx-btn')].map(x=>{ if(x.hasAttribute('data-psx-share')&&side==='cust') x.textContent='Share draft'; return x.outerHTML; }).join('');
    const x=bar.querySelector('[data-psx-x]');
    return `<div class="psx-cbar${live?' live':''}"><span class="psx-ctag"><i></i>${head}</span><button type="button" class="psx-info" data-psx-info aria-label="About this ${live?'project':'draft'}" title="${esc(tip)}">i</button>${acts}${x?x.outerHTML:''}
      <div class="psx-pop" hidden role="note"><b>${b?b.innerHTML:''}</b>${sp?sp.innerHTML:''}</div></div>`; }
  function mountProject(o){ style(); const p=proj(o.pid||'autumn'); if(!p||!p.id) return; const side=o.side==='cust'?'cust':'dist';
    const draw=()=>{ document.documentElement.classList.toggle('ms-draft',side==='cust'&&isDraft(p));   // the lock is the customer's only
      const tw=document.querySelector('.ptwrap'); if(tw){ const old=tw.querySelector('.psx-chip'); if(old) old.remove(); if(isDraft(p)) tw.insertAdjacentHTML('beforeend',chip(p)); }
      if(o.embed) return;
      const tt=document.querySelector('.titlerow .titletools');
      let host=document.getElementById('psxBar'); if(!host){ host=document.createElement('div'); host.id='psxBar'; if(tt) tt.prepend(host); else { const mb=document.getElementById('metabar'); if(mb) mb.after(host); else (document.querySelector('main')||document.body).prepend(host); } }
      host.innerHTML=tt?compactHTML(p,side):barHTML(p,side);
      const ib=host.querySelector('[data-psx-info]'), pop=host.querySelector('.psx-pop');
      if(ib&&pop){ ib.removeAttribute('title'); ib.onclick=e=>{ e.stopPropagation(); pop.hidden=!pop.hidden; }; document.addEventListener('click',e=>{ if(!host.contains(e.target)) pop.hidden=true; }); }
      const s=host.querySelector('[data-psx-share]'); if(s) s.onclick=()=>pick(p,side,draw);
      const l=host.querySelector('[data-psx-live]'); if(l) l.onclick=()=>confirmLive(p,draw);
      const x=host.querySelector('[data-psx-x]'); if(x) x.onclick=()=>{ try{ sessionStorage.removeItem('psx-live-'+p.id); }catch(e){} draw(); }; };
    draw(); window.addEventListener('ms-proj-state',e=>{ if(e.detail&&e.detail.id===p.id) draw(); }); }

  try{ if(document.head) style(); else document.addEventListener('DOMContentLoaded',style); }catch(e){}
  return {state,isDraft,visible,can,created,add,goLive,people,directory,pick,confirmLive,chip,mountProject,rec,url};
})();
