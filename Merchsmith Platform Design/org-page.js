/* org-page.js — renders the Organisations hub + detail drawer */
(function(){
  const D = window.ORG_DATA;
  const P = window.MSPEOPLE;
  Object.defineProperty(D,'team',{configurable:true,get(){ return (D.mojoTeams||[]).flatMap(t=>t.users); }});
  if(P){
    P.hydrate('mojo', D.mojoTeams);
    D.customers.forEach(c=>{ P.hydrate(c.id, c.teams); P.hydrateOrg(c.id, c); });
    D.suppliers.forEach(s=>{ P.hydrateContacts(s.id, s.contacts=s.contacts||[]); P.hydrateOrg(s.id, s); });
  }
  const av = n => { const u=window.MSPEOPLE?MSPEOPLE.photo({n}):(window.MSAvatar&&MSAvatar.url(n)); return u?`<img src="${u}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase(); };
  const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const chip = st => st==='lead' ? '<span class="statuschip sc-pending" style="background:#efe9fb;color:#5b3fa8">Prospect</span>' : st==='active'
    ? '<span class="statuschip sc-active">Active</span>'
    : '<span class="statuschip sc-pending">Pending</span>';
  const userCount = o => o.teams ? o.teams.reduce((a,t)=>a+t.users.length,0) : (o.contacts?o.contacts.length:0);
  const supKind = k => k==='branding'?'Branding':(k==='both'?'Product + Branding':'Product');
  const supLogo = k => k==='branding'?'l-brand':(k==='both'?'l-both':'l-prod');
  const orgMark = (name,init) => { const o=[...D.customers,...D.suppliers].find(x=>x.name===name);
    if(o&&o.logo) return `<img src="${o.logo}" alt="" style="width:100%;height:100%;object-fit:contain">`;
    return (window.MSLOGOS&&MSLOGOS.svg) ? MSLOGOS.svg(name,40) : esc(init||''); };
  const allUsers = o => o.teams ? o.teams.flatMap(t=>t.users) : (o.contacts||[]);

  // ---- user registry: stamp every user with a uid + org context so rows open a profile ----
  const UREG = {};
  let _uidN = 0;
  function reg(u, ctx){ if(!u._uid){ u._uid = 'u'+(++_uidN); } UREG[u._uid] = {u, ctx}; return u._uid; }
  function indexUsers(){
    D.team.forEach(u=>reg(u,{orgName:'Mojo Promotions', orgType:'Distributor (your team)', kind:'team', team:'Internal team'}));
    D.customers.forEach(c=>c.teams.forEach(t=>t.users.forEach(u=>reg(u,{orgName:c.name, orgType:'Customer', kind:'cust', org:c, team:t.name}))));
    D.suppliers.forEach(s=>s.contacts.forEach(u=>reg(u,{orgName:s.name, orgType:supKind(s.kind)+' supplier', kind:'sup', org:s, team:'Contacts'})));
  }
  indexUsers();

  // ---- tabs ----
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===t));
    document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active', p.id==='panel-'+t.dataset.tab));
  });
  // deep-link a tab via #tab=customers|suppliers|team
  function applyTabHash(){ const m=(location.hash.match(/tab=(\w+)/)||[])[1]; if(!m) return; const t=document.querySelector('.tab[data-tab="'+m+'"]'); if(t) t.onclick(); }
  window.addEventListener('hashchange', applyTabHash); applyTabHash();
  (function(){ let k=(location.hash.split('&')[0]||''); window.addEventListener('hashchange',()=>{
    const n=(location.hash.split('&')[0]||''); if(n!==k){ k=n; window.scrollTo(0,0); } }); })();

  // ---- customer cards ----
  // flag for the account manager: no active Admin, or the only Admin(s) inactive for 60+ days
  function aaFlag(c){ const M=window.MSADMINACC; if(!M||c.status==='draft') return ''; const h=M.health(c.teams); return h.none||h.allIdle?'<div class="aa-flag">'+(h.none?'No active Admin':'Admin inactive 60+ days')+'</div>':''; }
  function custCard(c){
    const us=allUsers(c).slice(0,4);
    return `<div class="ocard" data-kind="cust" data-id="${c.id}">
      <div class="ocard-top"><div class="ologo brandmark">${orgMark(c.name,c.initials)}</div>
        <div style="flex:1"><h3>${esc(c.name)}</h3><div class="otype">Customer · ${esc(c.domain)}</div>${aaFlag(c)}</div>${chip(c.status)}</div>
      <div class="obody">
        <div class="orow"><span class="k">Projects</span><span class="v">${c.projects}</span></div>
        <div class="orow"><span class="k">Open approvals</span><span class="v">${c.openApprovals||'—'}</span></div>
        <div class="orow"><span class="k">Standing discount</span><span class="v">${c.standingDiscount}</span></div>
        <div class="orow"><span class="k">Teams</span><span class="v">${c.teams.map(t=>t.name).join(', ')}</span></div>
      </div>
      <div class="oavs">${us.map(u=>`<span class="av">${av(u.n)}</span>`).join('')}<span class="more">${userCount(c)} ${userCount(c)===1?'user':'users'}</span></div>
    </div>`;
  }
  window.__custCard=custCard;
  document.getElementById('custGrid').innerHTML = D.customers.map(custCard).join('');

  // ---- supplier cards ----
  function supCard(s){
    return `<div class="ocard" data-kind="sup" data-id="${s.id}">
      <div class="ocard-top"><div class="ologo brandmark">${orgMark(s.name,s.initials)}</div>
        <div style="flex:1"><h3>${esc(s.name)}</h3><div class="otype">Supplier · ${supKind(s.kind)}${window.MSSUPOWN?MSSUPOWN.badge(s,'sm'):''}</div></div>${chip(s.status)}</div>
      <div class="obody">
        <div class="orow"><span class="k">Product feed</span><span class="v">${s.products?s.products.toLocaleString()+' declared':'Manual'}</span></div>
        <div class="orow"><span class="k">Contacts</span><span class="v">${s.contacts.length}</span></div>
      </div>
      <div class="oavs">${s.contacts.slice(0,4).map(u=>`<span class="av">${av(u.n)}</span>`).join('')}<span class="more">${s.contacts.length} ${s.contacts.length===1?'contact':'contacts'}</span></div>
    </div>`;
  }
  document.getElementById('supGrid').innerHTML = D.suppliers.map(supCard).join('');

  // ---- team ----
  const CTYPE={team:'distributor',cust:'customer',sup:'supplier'};
  function chatMeta(uid){ const r=UREG[uid]; if(!r) return null; return {name:r.u.n,title:r.u.title,photo:r.u.photo,orgName:r.ctx.orgName,orgType:CTYPE[r.ctx.kind]||'customer'}; }
  function chatBtn(u,uid){ if(!window.MSChat||u.status==='deactivated'||!uid) return '';
    const m=chatMeta(uid); if(!m||(MSChat.me()&&MSChat.me().name===u.n)) return '';
    const ok=MSChat.reachable(m);
    return `<span class="uchat${ok?'':' off'}" role="button" tabindex="0" data-uchat="${uid}" title="${ok?'Message '+esc(u.n.split(' ')[0]):'Not one of your contacts'}" aria-label="${ok?'Message '+esc(u.n):'Not one of your contacts'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/></svg></span>${u.email&&['admin','distributor'].includes(window.MSID&&MSID.current?MSID.current():'distributor')?`<span class="uchat" role="button" tabindex="0" data-email-to="${esc(JSON.stringify({name:u.n,email:u.email,org:m.orgName}))}" title="Email ${esc(u.n.split(' ')[0])}" aria-label="Email ${esc(u.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></span>`:''}`; }
  function urow(u, ctx){
    const uid = (ctx && typeof ctx==='object') ? reg(u, ctx) : (u._uid||'');
    return `<div class="urow urow-link ${u.status==='deactivated'?'u-deact':''}" data-uid="${uid}"><span class="av">${av(u.n)}</span>
      <div class="ui"><b>${esc(u.n)}</b><span>${esc(u.title)} · ${u.email?esc(u.email):'no email'}</span></div>
      ${chatBtn(u,uid)}
      <span class="rolechip">${esc(u.role)}</span>
      <span class="um">${u.status==='deactivated'?'<span class="st-deact">Deactivated</span>':u.status==='invited'?'Invited':esc(u.last)}</span></div>`;
  }
  // "Your team" lives in its own left-nav section (Merchsmith Team.html); the tab that
  // duplicated it here was removed, so this host may legitimately not exist.
  { const tw=document.getElementById('teamWrap'); if(tw) tw.innerHTML=teamWrapHTML(); }

  // ---- detail drawer ----
  const scrim=document.getElementById('scrim'), drawer=document.getElementById('drawer');
  function openDrawer(html){ drawer.innerHTML=html; scrim.classList.add('open'); drawer.classList.add('open'); document.body.style.overflow='hidden';
    drawer.querySelectorAll('[data-x]').forEach(b=>b.onclick=close);
    if(window.MSNOTES) drawer.querySelectorAll('[data-entkey]').forEach(h=>MSNOTES.wire(h,h.dataset.entkey));
    if(window.MSACT) MSACT.wire(drawer);
    if(window.MSLEAD) MSLEAD.wire(drawer);
    if(window.MSLEADS) MSLEADS.wire(drawer); }
  // Activity timeline (activity.js): logged emails, calls, chat and meetings for this record
  const actSec=(kind,key,name,people)=>window.MSACT?MSACT.sectionHTML({kind,key,name,people:(people||[]).filter(Boolean)}):'';
  // open a customer's or supplier's profile from elsewhere on the page (Organisations › Stats, org-stats.js)
  window.MSORGOPEN=(kind,id)=>{ if(kind==='cust'){ const c=D.customers.find(x=>x.id===id); if(c) openDrawer(custDrawer(c)); } else { const s=D.suppliers.find(x=>x.id===id); if(s) openDrawer(supDrawer(s)); } };
  function close(){ scrim.classList.remove('open'); drawer.classList.remove('open'); document.body.style.overflow=''; }
  scrim.onclick=close;

  // organisation totals — same six figures as a customer user's "At a glance"
  const numv=s=>+String(s==null?'':s).replace(/[^0-9.]/g,'')||0, gbpv=n=>'£'+Math.round(n).toLocaleString('en-GB');
  function custGlance(c){ const L=(c.teams||[]).flatMap(t=>t.users||[]), orders=+c.totalOrders||0, all=numv(c.totalSpend), y=numv(c.spend12);
    const rec=L.filter(u=>u.stats&&u.stats.approvals!=null), appr=c.approvalsGiven!=null?c.approvalsGiven:rec.length?rec.reduce((n,u)=>n+u.stats.approvals,0):Math.round((+c.projects||0)*2.5);
    const K=[['Projects',+c.projects||0],['Orders',orders],['All time spend',gbpv(all)],['12 month spend',c.spend12!=null&&c.spend12!==''&&c.spend12!=='—'?gbpv(y):'—'],['Approvals given',appr],['Average order',orders?gbpv(all/orders):'—']];
    if(!document.getElementById('ogKpiCss')){ const s=document.createElement('style'); s.id='ogKpiCss'; s.textContent='.og-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;} .og-kpis>a{display:block;text-decoration:none;color:var(--ink);border:1px solid var(--line-soft);border-radius:12px;padding:10px 12px;background:#fff;transition:border-color .15s,box-shadow .15s;} .og-kpis>a:hover{border-color:var(--periwinkle);box-shadow:0 4px 14px rgba(40,44,80,.08);} .og-kpis>a:hover span{color:var(--periwinkle-deep);}'+'.onb-fold>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;} .onb-fold>summary::-webkit-details-marker{display:none;} .onb-fold>summary h4{margin:0;flex:1;display:flex;align-items:center;gap:8px;} .onb-fold>summary h4::before{content:"";width:7px;height:7px;border-right:2px solid var(--ink-3);border-bottom:2px solid var(--ink-3);transform:rotate(-45deg);transition:transform .15s;} .onb-fold[open]>summary h4::before{transform:rotate(45deg);} .onb-fold[open]>summary{margin-bottom:8px;} '+'.onb-l{display:flex;flex-direction:column;gap:4px;} .onb-r{display:grid;grid-template-columns:22px 1fr auto;gap:10px;align-items:center;font-size:13.5px;padding:6px 0;border-top:1px solid var(--paper-2);} .onb-r:first-child{border-top:0;} .onb-r i{width:20px;height:20px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;color:#fff;} .onb-r.ok i{background:var(--green-deep,#1d7c4d);border-color:var(--green-deep,#1d7c4d);} .onb-r small{font-size:12px;color:var(--muted);white-space:nowrap;} .onb-r:not(.ok) span{color:var(--ink-3);} .onb-n{font-size:12.5px;color:var(--muted);margin:8px 0 0;line-height:1.5;}'+'.kc{display:flex;flex-direction:column;gap:6px;} .kc-row{display:flex;align-items:center;gap:11px;border:1px solid var(--line-soft);border-radius:12px;padding:9px 12px;background:#fff;} .kc-row[data-kcuser]{cursor:pointer;} .kc-row[data-kcuser]:hover{border-color:var(--periwinkle);} .kc-row .av{width:34px;height:34px;border-radius:50%;overflow:hidden;flex:none;display:grid;place-items:center;background:var(--paper-2);} .kc-t{flex:1;min-width:0;display:flex;flex-direction:column;} .kc-t b{font-size:14px;} .kc-t i{font-style:normal;font-size:12px;color:var(--muted);} .kc-row em{font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;border-radius:6px;padding:3px 8px;white-space:nowrap;background:var(--paper-2);color:var(--ink-3);} .kc-row.cust{border-color:color-mix(in srgb,var(--spearmint) 55%,#fff);background:color-mix(in srgb,var(--spearmint) 8%,#fff);} .kc-row.cust em{background:color-mix(in srgb,var(--spearmint) 30%,#fff);color:#1d6b58;} .kc-row.dist{border-color:var(--periwinkle);background:var(--tint-peri);} .kc-row.dist em{background:var(--periwinkle-deep);color:#fff;} .kc-h{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);margin:6px 0 0;}'+' .og-kpis b{display:block;font-family:var(--serif);font-weight:500;font-size:20px;line-height:1.2;} .og-kpis span{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-3);} @media(max-width:420px){.og-kpis{grid-template-columns:repeat(2,minmax(0,1fr));}}'; document.head.appendChild(s); }
    const P='Merchsmith Projects.html?customer='+encodeURIComponent(c.name), OR='Merchsmith Orders.html?customer='+encodeURIComponent(c.id), LK=[P,OR,OR,OR,P+'&status=approved',OR];
    return '<div class="dwr-sec"><div class="sec-hd"><h4>At a glance</h4></div><div class="og-kpis">'+K.map(([l,v],i)=>'<a href="'+esc(LK[i])+'"><b>'+esc(v)+'</b><span>'+esc(l)+' ›</span></a>').join('')+'</div></div>'+keyContacts(c); }
  // who's who: the customer's main contact, their main contact at Mojo, and every account manager looking after their people
  function keyContacts(c){ const L=(c.teams||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign({_team:t.name},u))).filter(u=>u.status!=='deactivated');
    const main=L.find(u=>u.n===c.contactName)||L.find(u=>u.main)||L.find(u=>u.role==='Admin')||L[0];
    const A=window.MSAM, org=A?A.get(c.id):null, per={}; if(A) L.forEach(u=>{ const a=A.getUser(c.id,u); if(a){ (per[a.n]=per[a.n]||{a,n:0}).n++; } });
    const row=(u,sub,tag,cls,uid)=>'<div class="kc-row'+(cls?' '+cls:'')+'"'+(uid?' data-kcuser="'+esc(uid)+'"':'')+'><span class="av">'+av(u.n)+'</span><span class="kc-t"><b>'+esc(u.n)+'</b><i>'+esc(sub)+'</i></span>'+(tag?'<em>'+esc(tag)+'</em>':'')+'</div>';
    const ams=Object.values(per).sort((x,y)=>y.n-x.n);
    return '<div class="dwr-sec"><div class="sec-hd"><h4>Key contacts</h4>'+(A?'<a class="seclink" href="#" data-kcam="'+esc(c.id)+'">Change main contact ›</a>':'')+'</div><div class="kc">'
      +(main?row(main,[main.title||main.role,c.name].filter(Boolean).join(' · '),'Customer main contact','cust',main.email||main.n):'')
      +(org?row(org,[org.title||'Account Manager','Mojo Promotions'].join(' · '),'Your main contact','dist'):'')
      +(ams.length?'<div class="kc-h">Account managers · '+ams.length+'</div>'+ams.map(x=>row(x.a,(x.a.title||'Account Manager')+' · looks after '+x.n+' '+(x.n===1?'person':'people'),org&&x.a.n===org.n?'Main':'','')).join(''):'')
      +'</div></div>'; }
  function onbBlock(c){ const M=window.MSONB; if(!M||M.legacy(c.id)||c.status==='draft'||(window.MSLEAD&&MSLEAD.get(c.id))) return ''; const s=M.state(c.id), p=M.progress(c.id), fd=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
    const last=(s.reminders||[]).slice(-1)[0];
    return '<details class="dwr-sec onb-fold"><summary class="sec-hd"><h4>Full onboarding · '+(p>=100?'complete':p+'%')+'</h4>'+(p<100?'<a class="seclink" href="#" data-onbrem="'+esc(c.id)+'">Send reminder ›</a>':'')+'</summary><div class="onb-l">'
      +M.ORG_STEPS.map(([k,l])=>{ const d=s.steps[k]; return '<div class="onb-r'+(d?(d.skipped?' sk':' ok'):'')+'"><i>'+(d&&!d.skipped?'✓':'')+'</i><span>'+esc(l)+'</span><small>'+(d?esc(d.by)+' · '+fd(d.at):'Not done')+'</small></div>'; }).join('')
      +'</div><p class="onb-n">'+(s.finished?'Finished '+fd(s.finished)+' by '+esc(s.finishedBy||''):s.started?'Started '+fd(s.started)+'. Ordering opens when every step is done.':'Not started yet. The main contact hasn’t opened their invitation.')+(last?' Last reminder sent '+fd(last.at)+(last.auto?' (automatic)':'')+'.':' Reminders go automatically after 3 and 7 days without progress.')+'</p></details>'; }
  /* ---------- Brand (Nov 2026) ----------
     The customer's brand set, editable here at any stage (a Prospect too): full + square logo, one-colour
     logo (made from the full logo, or uploaded), brand colours and brand files. Saved to c.brand, the same
     object the invite, sign-up page, Check your details, onboarding and projects read, so a prospect's
     project and invitation are branded before they arrive. The square logo is also c.logo (lists, cards). */
  const BCOL=[['primary','Primary'],['secondary','Secondary'],['accent','Accent'],['ink','Text']];
  const BKIND=[['guidelines','Brand guidelines'],['logo','Logo file'],['font','Font'],['image','Image'],['other','Other']];
  const bOf=c=>{ c.brand=Object.assign({logoSq:'',logoFull:'',mono:'auto',logoMono:'',colours:{},files:[]},c.brand||{}); c.brand.colours=Object.assign({primary:'#4E5BA6',secondary:'#E8EAF6',accent:'#FF6A4D',ink:'#1E2033'},c.brand.colours||{}); c.brand.files=c.brand.files||[]; return c.brand; };
  const kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  function brandSec(c){ const b=bOf(c), id=esc(c.id), pros=c.status==='lead';
    const lbox=(k,lbl,hint)=>`<div class="br-logo"><span class="br-lbl">${lbl}</span><div class="br-lb${k==='logoMono'?' dk':''}">${b[k]?`<img src="${esc(b[k])}" alt="">`:k==='logoMono'&&b.mono!=='upload'&&(b.logoFull||b.logoSq)?`<img src="${esc(b.logoFull||b.logoSq)}" alt="" style="filter:brightness(0) invert(1)">`:'<i>None yet</i>'}</div>
      <div class="br-lact">${k==='logoMono'&&b.mono!=='upload'?'':`<label class="editbtn">${b[k]?'Replace':'Upload'}<input type="file" accept="image/*" data-brup="${k}" data-bcid="${id}" hidden></label>`}${b[k]?`<button type="button" class="br-x" data-brrm="${k}" data-bcid="${id}">Remove</button>`:''}</div><small>${hint}</small></div>`;
    return `<div class="dwr-sec" data-brand="${id}"><div class="sec-hd"><h4>Brand</h4><span class="br-saved" data-brsaved hidden>Saved</span><a class="editbtn" href="Merchsmith Brand Assets.html#cust=${encodeURIComponent(c.id)}&cat=logos" style="margin-left:auto;text-decoration:none">Brand Assets ›</a></div>
      <p class="br-note">${pros?'Add their brand now and it shows on the sign-up page they reach from their invitation and on their set-up pages. They’re asked to confirm it when they sign up.':'Used on their sign-up, details and set-up pages.'}</p>
      <div class="br-logos">${lbox('logoFull','Full logo','The main logo, any shape.')}${lbox('logoSq','Square logo','For avatars, lists and cards. Uses the full logo if left empty.')}
        <div class="br-logo"><span class="br-lbl">One-colour logo</span><div class="br-lb dk">${b.mono==='upload'&&b.logoMono?`<img src="${esc(b.logoMono)}" alt="">`:b.mono!=='upload'&&(b.logoFull||b.logoSq)?`<img src="${esc(b.logoFull||b.logoSq)}" alt="" style="filter:brightness(0) invert(1)">`:'<i>None yet</i>'}</div>
          <div class="br-lact">${b.mono==='upload'?`<label class="editbtn">${b.logoMono?'Replace':'Upload'}<input type="file" accept="image/*" data-brup="logoMono" data-bcid="${id}" hidden></label>${b.logoMono?`<button type="button" class="br-x" data-brrm="logoMono" data-bcid="${id}">Remove</button>`:''}`:''}</div>
          <div class="br-seg"><button type="button" class="${b.mono!=='upload'?'on':''}" data-brmono="auto" data-bcid="${id}">Make from full logo</button><button type="button" class="${b.mono==='upload'?'on':''}" data-brmono="upload" data-bcid="${id}">Upload one</button></div></div></div>
      <div class="br-cols">${BCOL.map(([k,l])=>`<label class="br-col"><span class="br-sw" style="background:${esc(b.colours[k])}"><input type="color" value="${esc(b.colours[k])}" data-brcol="${k}" data-bcid="${id}"></span><span><b>${l}</b><input class="br-hex" value="${esc(String(b.colours[k]).toUpperCase())}" data-brhex="${k}" data-bcid="${id}" maxlength="7"></span></label>`).join('')}</div>
      <div class="br-files"><div class="br-fh"><span class="br-lbl">Brand files</span><select data-brkind="${id}">${BKIND.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><label class="editbtn">Add files<input type="file" multiple data-brfile data-bcid="${id}" hidden></label></div>
        ${b.files.length?`<ul class="br-fl">${b.files.map((f,i)=>`<li><span class="br-fk">${esc((BKIND.find(x=>x[0]===f.kind)||BKIND[4])[1])}</span><b>${esc(f.name)}</b><small>${kb(f.size||0)} · ${esc(f.by||'')} · ${esc(f.at?new Date(f.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'')}</small><button type="button" class="br-x" data-brfrm="${i}" data-bcid="${id}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join('')}</ul>`:'<p class="br-none">Guidelines, fonts, images and logo files (EPS, SVG, PDF) can go here.</p>'}</div></div>`; }
  function brandSave(c,msg){ const b=bOf(c); c.logo=b.logoSq||b.logoFull||'';
    if(P&&P.saveOrg) P.saveOrg(c.id,c,{brand:JSON.parse(JSON.stringify(b)),logo:c.logo});
    try{ const o=JSON.parse(localStorage.getItem('ms-cust-new')||'null'); const i=o&&(o.items||[]).findIndex(x=>x.id===c.id); if(o&&i>=0){ o.items[i].brand=b; o.items[i].logo=c.logo; localStorage.setItem('ms-cust-new',JSON.stringify(o)); } }catch(e){ toast('Couldn’t save: the files are too big for this browser. Try smaller images.'); }
    try{ window.dispatchEvent(new CustomEvent('ms-org-updated',{detail:{key:c.id}})); }catch(e){}
    // redraw after the current event (a focused colour box blurring mid-redraw would otherwise throw)
    setTimeout(()=>{ const sec=drawer.querySelector('[data-brand="'+c.id+'"]'); if(!sec) return; sec.outerHTML=brandSec(c); const sv=drawer.querySelector('[data-brand="'+c.id+'"] [data-brsaved]'); if(sv){ sv.hidden=false; sv.textContent=msg||'Saved'; setTimeout(()=>{ sv.hidden=true; },1800); } },0);
    const hd=drawer.querySelector('.dwr-head .ologo'); if(hd) hd.innerHTML=orgMark(c.name,c.initials); if(typeof refreshCustCards==='function') refreshCustCards(); }
  const bCust=el=>D.customers.find(x=>x.id===el.dataset.bcid);
  const readImg=f=>new Promise((res,rej)=>{ if(f.size>1.5*1024*1024) return rej(new Error('That image is over 1.5 MB. Try a smaller file.')); const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f); });
  document.addEventListener('change',async e=>{ const t=e.target; if(!t.dataset||!t.dataset.bcid) return; const c=bCust(t); if(!c) return; const b=bOf(c);
    if(t.dataset.brup){ const f=t.files&&t.files[0]; if(!f) return; try{ b[t.dataset.brup]=await readImg(f); if(t.dataset.brup==='logoMono') b.mono='upload'; brandSave(c,'Logo saved'); }catch(x){ toast(x.message); } return; }
    if(t.dataset.brcol){ b.colours[t.dataset.brcol]=t.value; brandSave(c,'Colour saved'); return; }
    if(t.dataset.brhex){ let v=t.value.trim(); if(!v.startsWith('#')) v='#'+v; if(/^#[0-9a-f]{6}$/i.test(v)){ b.colours[t.dataset.brhex]=v; brandSave(c,'Colour saved'); } else toast('Use a colour like #2F5CA8'); return; }
    if(t.hasAttribute('data-brfile')){ const kind=(drawer.querySelector('[data-brkind="'+c.id+'"]')||{}).value||'other', by=(window.MSID&&MSID.get&&MSID.get().who)||'Jess Doyle';
      [...(t.files||[])].forEach(f=>{ if(f.size>200*1024*1024) return toast(f.name+' is over 200 MB'); b.files.push({name:f.name,size:f.size,type:f.type||'',kind,by,at:new Date().toISOString()}); }); brandSave(c,'Files added'); } });
  document.addEventListener('click',e=>{ const t=e.target.closest('[data-bcid]'); if(!t||t.tagName==='INPUT'||t.tagName==='SELECT') return; const c=bCust(t); if(!c) return; const b=bOf(c);
    if(t.dataset.brrm){ b[t.dataset.brrm]=''; if(t.dataset.brrm==='logoMono') b.mono='auto'; brandSave(c,'Removed'); }
    else if(t.dataset.brmono){ b.mono=t.dataset.brmono; brandSave(c); }
    else if(t.dataset.brfrm!==undefined){ b.files.splice(+t.dataset.brfrm,1); brandSave(c,'Removed'); } });
  (function(){ const st=document.createElement('style'); st.textContent=`
    .br-note{font-size:12.5px;color:var(--text-soft);margin:0 0 12px;line-height:1.5;} .br-saved{font-size:12px;font-weight:800;color:var(--green-deep,#1c7a5e);}
    .br-logos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;} @media(max-width:640px){.br-logos{grid-template-columns:1fr;}}
    .br-logo{display:flex;flex-direction:column;gap:6px;min-width:0;} .br-lbl{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);}
    .br-lb{height:78px;border:1px solid var(--line-soft);border-radius:10px;display:grid;place-items:center;background:#fff;overflow:hidden;padding:8px;} .br-lb.dk{background:#23242f;} .br-lb img{max-width:100%;max-height:100%;object-fit:contain;} .br-lb i{font-size:12px;color:var(--muted);font-style:normal;} .br-lb.dk i{color:#aaa;}
    .br-lact{display:flex;gap:8px;align-items:center;} .br-logo small{font-size:11.5px;color:var(--muted);line-height:1.4;}
    .br-x{font:inherit;font-size:12px;font-weight:700;color:#b42318;background:none;border:0;cursor:pointer;padding:0;}
    .br-seg{display:flex;gap:4px;flex-wrap:wrap;} .br-seg button{font:inherit;font-size:11.5px;font-weight:700;border:1.5px solid var(--line-soft);background:#fff;border-radius:7px;padding:4px 8px;cursor:pointer;color:var(--ink-2);} .br-seg button.on{border-color:var(--periwinkle-deep);color:var(--periwinkle-deep);}
    .br-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0;} @media(max-width:640px){.br-cols{grid-template-columns:1fr 1fr;}}
    .br-col{display:flex;gap:8px;align-items:center;min-width:0;} .br-sw{width:34px;height:34px;border-radius:9px;border:1px solid rgba(0,0,0,.12);flex:none;position:relative;overflow:hidden;} .br-sw input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;}
    .br-col b{display:block;font-size:12px;} .br-hex{font:inherit;font-size:12px;width:78px;border:1px solid var(--line-soft);border-radius:6px;padding:2px 5px;text-transform:uppercase;}
    .br-fh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;} .br-fh .br-lbl{margin-right:auto;} .br-fh select{font:inherit;font-size:12.5px;border:1.5px solid var(--line-soft);border-radius:8px;padding:4px 8px;background:#fff;}
    .br-fl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;} .br-fl li{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--paper-2);font-size:13px;} .br-fl b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .br-fl small{color:var(--muted);font-size:11.5px;margin-left:auto;white-space:nowrap;}
    .br-fk{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--periwinkle-deep);background:var(--tint-peri,#eef0fa);border-radius:5px;padding:2px 6px;flex:none;} .br-none{font-size:12.5px;color:var(--muted);margin:0;}`; document.head.appendChild(st); })();

  function custDrawer(c){
    return `<div class="dwr-head"><div class="ologo brandmark">${orgMark(c.name,c.initials)}</div>
      <div><h2 style="font-family:var(--serif);font-weight:500;font-size:23px;margin:0">${esc(c.name)}</h2>
      <div style="font-size:13px;color:var(--text-soft);margin-top:2px">Customer organisation · since ${c.since}</div></div>
      <button class="dwr-x" data-x>×</button></div>
    <div class="dwr-body">
      ${custGlance(c)}
      ${window.MSORGSTATS?MSORGSTATS.custHTML(c):''}
      ${window.MSLEAD?MSLEAD.drawerHTML(c):''}
      ${window.MSLEADS?MSLEADS.custSectionHTML(c):''}
      ${onbBlock(c)}
      <div class="dwr-sec"><div class="sec-hd"><h4>Overview</h4><div style="display:flex;gap:8px"><button class="editbtn ghostbtn" data-ghost="${c.id}">Ghost customer</button><button class="editbtn" data-editorg="cust:${c.id}">Edit</button></div></div>${flagBanner(c)}<div class="kv">
        <span class="k">Domain</span><span class="v">${esc(c.domain)}</span>
        <span class="k">Address</span><span class="v">${esc(c.address||'—')}</span>
        <span class="k">Status</span><span class="v">${window.MSLEAD&&MSLEAD.get(c.id)?esc(MSLEAD.stageLabel(c.id)):c.status==='active'?'Active':'Pending invite'}</span>
        <span class="k">Projects</span><span class="v">${c.projects}</span>
        <span class="k">Standing discount</span><span class="v">${c.standingDiscount}</span>
        ${window.MSAI?`<span class="k">AI</span><span class="v">${MSAI.badge(c.name)||'Not opted out'}</span>`:''}
      </div></div>
      ${brandSec(c)}
      <div class="dwr-sec"><div class="sec-hd"><h4>Trading terms</h4>${c.status==='draft'?'':`<button class="editbtn" data-editterms="${esc(c.id)}">Edit terms</button>`}</div><div class="kv">
        <span class="k">Payment terms</span><span class="v">${esc(c.paymentTerms||'—')}${window.MSTERMS&&MSTERMS.pending(c.id)?` <button class="ot-terms" onclick="MSTERMS.open('${esc(MSTERMS.pending(c.id).id)}')">Terms to approve</button>`:''}</span>
        <span class="k">Credit limit</span><span class="v">${esc(c.creditLimit||'None')} ${c.creditUsed?`<small style="color:var(--muted)">(${esc(c.creditUsed)} used)</small>`:''}</span>
        <span class="k">VAT applicable</span><span class="v">${c.vatApplicable===false?'No':'Yes'}</span>
        <span class="k">VAT number</span><span class="v">${esc(((()=>{ try{ return window.MSCUSTACCT?MSCUSTACCT.get(c.id).vatNo:''; }catch(e){ return ''; } })())||'—')}</span>
      </div></div>
      <div class="dwr-sec"><h4>Delivery</h4><div class="kv">
        <span class="k">Delivery addresses</span><span class="v">${Array.isArray(c.addresses)?(c.addresses.length?c.addresses.map(a=>`<span style="display:block">${esc(a.title?a.title+': ':'')}${esc(window.MSADDR?MSADDR.text(a):(a.address||''))}</span>`).join(''):'—'):esc(c.addresses==null?'—':c.addresses)}</span>
        <span class="k">Last order</span><span class="v">${esc(c.lastOrder||'—')}</span>
      </div></div>
      ${serviceBlock(c)}
      ${window.MSADMINACC?MSADMINACC.blockHTML(c):''}
      <div class="dwr-sec"><h4>Teams &amp; users</h4>
        ${c.teams.map(t=>`<div class="teamblock"><div class="th"><b>${esc(t.name)}</b><span>${t.users.length} ${t.users.length===1?'user':'users'}</span></div>
          ${t.users.map(urow).join('')}
          <button class="addline"><svg class="icn" style="width:15px;height:15px"><use href="#i-plus"/></svg>Add user to ${esc(t.name)}</button></div>`).join('')}
        <button class="addline"><svg class="icn" style="width:15px;height:15px"><use href="#i-plus"/></svg>Manage teams</button>
      </div>
      ${actSec('org',c.id,c.name,c.teams.flatMap(t=>t.users).filter(u=>u.status!=='invited'&&u.status!=='deactivated').map(u=>u.n))}
      ${commentsBlock(c,'cust:'+c.id)}
    </div>`;
  }
  /* Supplier panel (distributor view). Reads the supplier's shared organisation record — the
     one BagWorks edits in its Organisation profile and Platform Admin edits — and the live
     catalogue for what this distributor actually stocks from them. */
  const SUPKINDS=[['product','Product (blanks)'],['branding','Branding only'],['both','Product + branding']];
  function supRangeStats(s){
    if(!window.MSCAT||!MSCAT.all) return null;
    const mine=MSCAT.all().filter(p=>p.supplier===s.name);
    const inRange=mine.filter(p=>MSCAT.distInRange(p.id)), rec=mine.filter(p=>p.curated);
    const log=(MSCAT.curLog?MSCAT.curLog():[]).filter(e=>e.supplier===s.name).slice(0,5);
    const imp=(MSCAT.importLog?MSCAT.importLog():[]).filter(e=>(e.supplier||e.name)===s.name)[0]||null;
    return {total:mine.length,inRange,rec,log,imp};
  }
  /* ---------- supplier contacts: Merchsmith contacts (read-only) and the distributor's own ----------
     On a Merchsmith supplier, the contacts Merchsmith adds are read-only to the distributor; the distributor
     adds its own (owner: 'mojo'), seen only by its team. On the distributor's own supplier every contact is theirs.
     One contact can be starred as the team's preferred contact (MSSUPOWN.account). */
  { const st=document.createElement('style'); st.textContent=`
      .sc-grp{margin-top:10px;} .sc-grp:first-of-type{margin-top:0;}
      .sc-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0;} .sc-hd b{font-size:13px;} .sc-hd span{font-size:12px;color:var(--ink-3);}
      .sc-row{position:relative;} .sc-row .urow{padding-right:44px;}
      .sc-star{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:30px;height:30px;border:0;background:none;font-size:18px;line-height:1;color:var(--ink-3);cursor:pointer;border-radius:8px;}
      .sc-star:hover{background:var(--paper-2,#f2f1ed);color:#b7791f;} .sc-star.on{color:#d69e2e;}
      .sc-row.pref .urow{background:#fffaeb;}
      .sw-ban{display:flex;gap:12px;flex-wrap:wrap;align-items:center;background:#e6f6ee;border:1px solid #a6dcc0;border-radius:12px;padding:12px 14px;margin-bottom:14px;}
      .sw-ban>div:first-child{flex:1;min-width:240px;} .sw-ban b{display:block;font-size:13.5px;margin-bottom:3px;} .sw-ban span{font-size:12.5px;color:var(--ink-2);line-height:1.5;}
      .sw-acts{display:flex;gap:8px;}
      .sd-keptby{font-size:11.5px;font-weight:700;color:var(--ink-3);margin-right:6px;}
      .sd-yours{font-size:10.5px;font-weight:800;background:#fdeaf4;color:#9d0f5f;border-radius:5px;padding:1px 6px;margin-left:4px;}
      .sd-std{font-size:11.5px;color:var(--ink-3);margin-left:6px;}`; document.head.appendChild(st); }
  const DISTK=()=>window.MSSUPOWN?MSSUPOWN.DIST:'mojo';
  const isMsContact=(s,u)=>!!(window.MSSUPOWN&&!MSSUPOWN.isOwn(s)&&u.owner!==DISTK());
  const ukeyOf=u=>String(u.email||u.n||'').trim().toLowerCase();
  function prefContact(s){ const A=window.MSSUPOWN&&MSSUPOWN.account?MSSUPOWN.account(s.id):{}; return A.preferred?(s.contacts||[]).find(u=>ukeyOf(u)===A.preferred)||null:null; }
  function contactsSec(s,live){ const OWNN=window.MSSUPOWN?MSSUPOWN.short():'Your', A=window.MSSUPOWN&&MSSUPOWN.account?MSSUPOWN.account(s.id):{};
    const row=u=>{ const k=ukeyOf(u), on=A.preferred===k;
      return `<div class="sc-row${on?' pref':''}">${urow(u)}<button class="sc-star${on?' on':''}" data-supprefer="${esc(s.id)}" data-ukey="${esc(k)}" title="${on?'Preferred contact: click to clear':'Make this your team’s preferred contact'}" aria-label="${on?'Clear preferred contact':'Make '+esc(u.n)+' the preferred contact'}" aria-pressed="${on}">${on?'★':'☆'}</button></div>`; };
    const ms=(s.contacts||[]).filter(u=>isMsContact(s,u)), own=(s.contacts||[]).filter(u=>!isMsContact(s,u));
    const msBlock=window.MSSUPOWN&&!MSSUPOWN.isOwn(s)?`<div class="sc-grp"><div class="sc-hd"><b>Merchsmith contacts · ${ms.length}</b><span>Added by Merchsmith and kept up to date for every distributor</span></div>
        <div class="teamblock">${ms.length?ms.map(row).join(''):'<p class="sd-none">None yet.</p>'}</div></div>`:'';
    return `<details class="dwr-sec sd-fold" open><summary><h4>People · ${live} active</h4><span class="sd-sumr"><button class="editbtn" data-supinvite="${s.id}">＋ Add ${esc(OWNN)} contact</button><span class="sd-chev"></span></span></summary>
      ${msBlock}
      <div class="sc-grp"><div class="sc-hd"><b>${esc(OWNN)}’s contacts · ${own.length}</b><span>Added by your team. Only your team sees them.</span></div>
        <div class="teamblock">${own.length?own.map(row).join(''):'<p class="sd-none">None yet. Add the people your team deals with.</p>'}</div></div>
    </details>`; }
  // Merchsmith has onboarded this supplier: offer to switch over (supplier-owner.js)
  function switchBanner(s){ const M=window.MSSUPOWN; if(!M||!M.isOwn(s)) return ''; const m=M.matchFor(s); if(!m) return '';
    const OWNN=M.short(), d=new Date(m.at), when=isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    return `<div class="sw-ban"><div><b>${esc(m.name)} is now a Merchsmith supplier</b><span>Merchsmith added them${when?' on '+when:''}. Switch over to get their details and Merchsmith’s contacts kept up to date for you${m.kind!=='branding'?', and their product feed when it’s connected':''}. Your contacts move across as ${esc(OWNN)}’s contacts, your account details come with you, and products you added by hand stay yours.</span></div>
      <div class="sw-acts"><button class="btn sm" data-supswitch="${esc(s.id)}">Switch over</button>${M.later(s.id)?'':`<button class="btn ghost sm" data-supnotnow="${esc(s.id)}">Not now</button>`}</div></div>`; }
  function supDrawer(s){
    if(P&&P.hydrateOrg) P.hydrateOrg(s.id,s);
    _curSupId=s.id;
    const R=supRangeStats(s), book=P&&P.addrBook?P.addrBook(s):[];
    const approved=window.MSCAT&&MSCAT.distSupplierOk?MSCAT.distSupplierOk(s.name):true;
    const live=s.contacts.filter(u=>u.status!=='deactivated').length;
    const fmtD=iso=>{ const d=new Date(iso); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
    const kv=(k,v)=>`<span class="k">${k}</span><span class="v">${v?esc(v):'<i class="sd-unset">Not set</i>'}</span>`;
    const ACT={proposed:'proposed for Recommended',approved:'became Recommended',declined:'declined for Recommended',tier:'moved tier',removed:'left Recommended'};
    return `<div class="sd-head">
        <div class="ologo brandmark sd-logo">${s.logo?`<img src="${esc(s.logo)}" alt="">`:orgMark(s.name,s.initials)}</div>
        <div class="sd-ht"><h2>${esc(s.name)}</h2>
          <div class="sd-meta"><span class="sd-pill ${s.status==='active'?'ok':''}">${s.status==='active'?'Active':'Pending invite'}</span><span>${supKind(s.kind)} supplier</span>${window.MSSUPOWN?MSSUPOWN.badge(s):''}${s.region?`<span>${esc(s.region)}</span>`:''}</div></div>
        <button class="dwr-x" data-x>×</button></div>
    <div class="dwr-body">
      ${flagBanner(s)}${switchBanner(s)}
      <div class="sd-stats">
        <a class="sd-stl" href="Merchsmith Store.html?supplier=${encodeURIComponent(s.name)}"><b>${R?R.total.toLocaleString():(s.products||0).toLocaleString()}</b><span>In the catalogue ›</span></a>
        <a class="sd-stl" href="Merchsmith Distributor Settings.html#tab=storerange&supplier=${encodeURIComponent(s.name)}"><b>${R?R.inRange.length.toLocaleString():'—'}</b><span>In your range ›</span></a>
        <a class="sd-stl" href="Merchsmith Store.html?supplier=${encodeURIComponent(s.name)}&rec=1"><b>${R?R.rec.length.toLocaleString():'—'}</b><span>Recommended ›</span></a>
        <a class="sd-stl" href="Merchsmith Orders.html?supplier=${encodeURIComponent(s.name)}"><b>${esc(String(s.since||'—'))}</b><span>Supplier since · orders ›</span></a>
      </div>
      ${window.MSORGSTATS?MSORGSTATS.supHTML(s):''}

      <details class="dwr-sec sd-fold" open><summary><h4>Details</h4><span class="sd-sumr">${!window.MSSUPOWN||MSSUPOWN.isOwn(s)?`<button class="editbtn" data-supedit="${s.id}">Edit organisation</button>`:'<span class="sd-keptby" title="Merchsmith adds this supplier and keeps its details up to date">Kept up to date by Merchsmith</span>'}<span class="sd-chev"></span></span></summary>
        <div class="kv">
          ${kv('Legal name',s.legalName)}${kv('Company number',s.companyNo)}${kv('VAT number',s.vat)}
          ${kv('Domain',s.domain&&s.domain!=='—'?s.domain:'')}${kv('Website',s.website)}${kv('Phone',s.phone)}
          ${kv('Main contact',[s.contactName,s.contactEmail].filter(Boolean).join(' · '))}
          <span class="k">Type</span><span class="v">${esc((SUPKINDS.find(k=>k[0]===s.kind)||[,''])[1])}</span>
          ${(s.specialisms||[]).length?`<span class="k">Specialisms</span><span class="v">${s.specialisms.map(t=>`<span class="sd-tag">${esc(t)}</span>`).join(' ')}</span>`:''}
        </div>
        ${s.about?`<p class="sd-about">${esc(s.about)}</p>`:''}
        <div class="sd-addrs"><div class="sd-sub">Addresses</div>
          ${book.length?book.map(a=>`<div class="sd-addr${a.isDefault?' def':''}"><b>${esc(a.title||'Address')}${a.isDefault?'<span>Default</span>':''}</b><em>${esc((P.lineText(a)||[]).join(', '))}</em></div>`).join('')
            :'<p class="sd-none">No addresses yet.</p>'}</div>
      </details>

      <details class="dwr-sec sd-fold" open><summary><h4>Your relationship</h4><span class="sd-chev"></span></summary>
        <div class="kv">
          <span class="k">Status</span><span class="v">${approved?'<span class="sd-ok">Approved supplier</span>':'<span class="sd-no">Not approved — products hidden from your store</span>'}</span>
          <span class="k">Working together since</span><span class="v">${esc(String(s.since||'—'))}</span>
          <span class="k">Product feed</span><span class="v">${s.products?'API feed · '+s.products.toLocaleString()+' products declared':'Manual — decoration only'}${R?' · '+R.total.toLocaleString()+' imported so far':''}${R&&R.imp&&R.imp.at?' · last import '+fmtD(R.imp.at):''}</span>
          ${(function(){ const A=window.MSSUPOWN&&MSSUPOWN.account?MSSUPOWN.account(s.id):{}, own=window.MSSUPOWN&&MSSUPOWN.isOwn(s), pref=prefContact(s);
            return `<span class="k">Your account number</span><span class="v">${A.accountNo?esc(A.accountNo):'<i class="sd-unset">Not set</i>'}</span>
              <span class="k">Payment terms</span><span class="v">${A.terms?esc(A.terms)+(own?'':' <small class="sd-yours">yours</small>'):esc(s.paymentTerms||'—')}${!own&&A.terms&&s.paymentTerms&&s.paymentTerms!=='—'?` <small class="sd-std">Merchsmith: ${esc(s.paymentTerms)}</small>`:''}</span>
              <span class="k">Preferred contact</span><span class="v">${pref?esc(pref.n)+(pref.email?' · '+esc(pref.email):''):'<i class="sd-unset">Not chosen: star a contact below</i>'}</span>
              ${A.notes?`<span class="k">Your notes</span><span class="v">${esc(A.notes)}</span>`:''}
              <span class="k"></span><span class="v"><button class="useoverride" data-supacct="${s.id}">Edit your account details</button></span>`; })()}
          <span class="k">Days in lieu</span><span class="v"><span class="lieuctl-row">
            <span class="mini-step" data-suplieu="${s.id}"><button data-d="-1">−</button><span class="v">${supLieuEff(s)}</span><button data-d="1">+</button></span>
            <span class="lieuwd">working days</span>${s.lieu==null?'<span class="lieudef">Default</span>':`<button class="useoverride" data-suplieudef="${s.id}">Use default</button>`}</span></span>
          ${[['unbranded','Unbranded sample lead time'],['branded','Branded sample lead time']].map(([t,lb])=>{ const ML=window.MSLead; if(!ML||!ML.supSampleLead) return ''; const v=ML.supSampleLead(s.name,t), def=ML.supSampleIsDefault(s.name,t);
            return `<span class="k">${lb}${def?' <small style="font-weight:600;color:var(--muted)">(default)</small>':''}</span><span class="v"><span class="lieuctl-row"><span class="mini-step smp-step" data-supsmp="${s.id}" data-smpt="${t}"><button data-d="-1">−</button><span class="v">${v}</span><button data-d="1">+</button></span><span class="lieuwd">working day${v===1?'':'s'}</span>${def?'<span class="lieudef">Default</span>':`<button class="useoverride" data-supsmpdef="${s.id}" data-smpt="${t}">Use default</button>`}</span></span>`; }).join('')}
        </div>
      </details>
      ${window.MSCAL?(own=>`<details class="dwr-sec sd-fold"><summary><h4>Bank holidays &amp; closures</h4><span class="sd-chev"></span></summary>${MSCAL.section('sup:'+s.name,{editable:own,note:own?'Your supplier: keep their bank holidays and closures up to date. Lead times from this supplier skip these days.':'Kept up to date by Merchsmith. Lead times from this supplier skip these days.'})}</details>`)(!!(window.MSSUPOWN&&MSSUPOWN.isOwn(s))):''}
      ${window.MSDECOR&&window.MSSUPOWN&&MSSUPOWN.isOwn(s)&&s.kind!=='product'?MSDECOR.drawerSection(s):''}

      ${contactsSec(s,live)}

      ${R?`<details class="dwr-sec sd-fold"><summary><h4>In your range · ${R.inRange.length.toLocaleString()}</h4><span class="sd-chev"></span></summary>
        ${R.inRange.length?`<div class="sd-prods">${R.inRange.slice(0,8).map(p=>`<a class="sd-prod" href="Merchsmith Store.html#product=${encodeURIComponent(p.id)}">
            <span class="sd-pimg">${p.image?`<img src="${esc(p.image)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span>
            <span><b>${esc(p.name)}</b><em>${p.curated?(p.promoted?'Featured':'Recommended'):'Added by you'}</em></span></a>`).join('')}</div>
          ${R.inRange.length>8?`<a class="seclink" href="Merchsmith Distributor Settings.html#tab=storerange">See all ${R.inRange.length.toLocaleString()} in Product range ›</a>`:''}`
          :'<p class="sd-none">None of this supplier\'s products are in your store yet.</p>'}
        ${R.log.length?`<div class="sd-sub" style="margin-top:14px">Recent Recommended changes</div>${R.log.map(e=>`<div class="sd-log"><span>${fmtD(e.at)}</span><b>${esc(e.name)}</b> ${ACT[e.act]||e.act}</div>`).join('')}`:''}
      </details>`:''}

      ${ordersBlock(s,'sup')}
      ${serviceBlock(s)}
      ${actSec('org',s.id,s.name,(s.contacts||[]).filter(u=>u.status!=='invited'&&u.status!=='deactivated').map(u=>u.n))}
      ${commentsBlock(s,'sup:'+s.id)}
    </div>`;
  }
  // one editor for the organisation, shared with its own profile and Platform Admin
  document.addEventListener('click',e=>{
    const ed=e.target.closest('[data-supedit]'); if(ed){ e.preventDefault(); e.stopPropagation();
      const s=D.suppliers.find(x=>x.id===ed.dataset.supedit); if(!s||!P) return;
      if(window.MSSUPOWN&&!MSSUPOWN.isOwn(s)){ toast('Merchsmith keeps '+s.name+'’s details up to date'); return; }
      P.editOrg(s.id,s,()=>{ syncOwn(s); openDrawer(supDrawer(s)); refreshSupCards(); window.dispatchEvent(new CustomEvent('ms-org-updated',{detail:{key:s.id}})); },
        [{k:'region',label:'Region'},{k:'paymentTerms',label:'Payment terms'}],{companyNo:true,specialisms:true,kinds:SUPKINDS,orgType:'supplier'}); return; }
    const inv=e.target.closest('[data-supinvite]'); if(inv){ e.preventDefault(); e.stopPropagation();
      const s=D.suppliers.find(x=>x.id===inv.dataset.supinvite); if(!s) return; _curSupId=s.id;
      addUserForm({scope:'supplier',title:'Add a contact at '+s.name,onAdd:u=>{ s.contacts.push(u); indexUsers&&indexUsers(); openDrawer(supDrawer(s)); refreshSupCards(); toast(u.n+' added to '+(window.MSSUPOWN?MSSUPOWN.short():'your')+'’s contacts'); }}); }
    const sw=e.target.closest('[data-supswitch]'); if(sw&&window.MSSUPOWN){ e.preventDefault(); e.stopPropagation();
      const own=D.suppliers.find(x=>x.id===sw.dataset.supswitch); if(!own) return; const m=MSSUPOWN.matchFor(own);
      if(!m||!confirm('Switch '+own.name+' over to the Merchsmith supplier?\n\nYour contacts become '+MSSUPOWN.short()+'’s contacts on it, your account details move across and your hand-added products stay yours. Your own supplier record is retired.')) return;
      MSSUPOWN.switchOver(own.id); const ms=D.suppliers.find(x=>x.id===m.id||x.name===m.name);
      if(ms&&P&&P.hydrateContacts){ P.hydrateContacts(ms.id,ms.contacts=ms.contacts||[]); }
      indexUsers&&indexUsers(); refreshSupCards(); if(window.MSORGTABLE&&MSORGTABLE.redraw) try{ MSORGTABLE.redraw(); }catch(e){}
      if(ms){ _curSupId=ms.id; openDrawer(supDrawer(ms)); } toast('Switched to Merchsmith’s '+m.name); return; }
    const nn=e.target.closest('[data-supnotnow]'); if(nn&&window.MSSUPOWN){ e.preventDefault(); e.stopPropagation(); MSSUPOWN.notNow(nn.dataset.supnotnow);
      const s=D.suppliers.find(x=>x.id===nn.dataset.supnotnow); if(s) openDrawer(supDrawer(s)); toast('We’ll keep showing it here until you switch'); return; }
    const pf=e.target.closest('[data-supprefer]'); if(pf&&window.MSSUPOWN){ e.preventDefault(); e.stopPropagation();
      const s=D.suppliers.find(x=>x.id===pf.dataset.supprefer); if(!s) return; const A=MSSUPOWN.account(s.id), k=pf.dataset.ukey;
      MSSUPOWN.setAccount(s.id,{preferred:A.preferred===k?'':k}); openDrawer(supDrawer(s)); toast(A.preferred===k?'Preferred contact cleared':'Preferred contact set'); return; }
    const ac=e.target.closest('[data-supacct]'); if(ac&&window.MSSUPOWN){ e.preventDefault(); e.stopPropagation(); const s=D.suppliers.find(x=>x.id===ac.dataset.supacct); if(s) editAccount(s); return; }
  },true);

  document.addEventListener('click', e=>{
    const card=e.target.closest('.ocard'); if(!card) return;
    if(card.dataset.kind==='cust'){ const c=D.customers.find(x=>x.id===card.dataset.id); if(c) openDrawer(custDrawer(c)); }
    else { const s=D.suppliers.find(x=>x.id===card.dataset.id); if(s) openDrawer(supDrawer(s)); }
  });

  /* ---------- forms (add org / add user / add contact) ---------- */
  const ROLES = { customer:['Admin','Buyer'], team:['Admin','Sales Manager','Account Manager','Studio'], supplier:['Contact'] };
  function modal(html){
    const wrap=document.createElement('div'); wrap.className='fm-scrim'; wrap.innerHTML=`<div class="fm-modal" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(wrap); document.body.style.overflow='hidden';
    requestAnimationFrame(()=>wrap.classList.add('open'));
    const shut=()=>{ wrap.classList.remove('open'); setTimeout(()=>{ wrap.remove(); if(!document.querySelector('.fm-scrim')&&!drawer.classList.contains('open')) document.body.style.overflow=''; },200); };
    wrap.addEventListener('click',e=>{ if(e.target===wrap||e.target.closest('[data-fx]')) shut(); });
    return { wrap, shut };
  }
  const field = (label,id,attrs='',hint='') => `<label class="fm-f"><span>${label}</span><input id="${id}" ${attrs}>${hint?`<small>${hint}</small>`:''}</label>`;
  const toast = msg => { const t=document.createElement('div'); t.className='fm-toast'; t.textContent=msg; document.body.appendChild(t); requestAnimationFrame(()=>t.classList.add('on')); setTimeout(()=>{ t.classList.remove('on'); setTimeout(()=>t.remove(),300); },2600); };

  function addOrgForm(){
    const m=modal(`<div class="fm-head"><h3>Add organisation</h3><button class="dwr-x" data-fx>×</button></div>
      <div class="fm-body">
        <div class="fm-seg" id="ftype">
          <button type="button" class="on" data-t="customer">Customer</button>
          <button type="button" data-t="supplier">Supplier</button>
        </div>
        ${field('Organisation name','foName','placeholder="e.g. Northwind Ltd"')}
        ${field('Domain','foDom','placeholder="northwind.com"')}
        <div id="fsupextra" style="display:none">
          <div class="fm-f"><span>Supplier type</span><div class="fm-seg sm" id="fskind"><button type="button" class="on" data-k="product">Product</button><button type="button" data-k="branding">Branding</button></div></div>
        </div>
        <div id="fcustextra">${field('Standing discount %','foDisc','type="number" value="5" min="0" max="100"','Optional — applied to this customer&rsquo;s prices')}</div>
        <div class="fm-head2">First user</div>
        ${field('Full name','foUserN','placeholder="Sara Kemp"')}
        ${field('Email','foUserE','type="email" placeholder="name@company.com"')}
        <label class="fm-f"><span>Role</span><select id="foUserR"></select></label>
      </div>
      <div class="fm-foot"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="foSave">Send invite</button></div>`);
    let type='customer', skind='product';
    const roleSel=m.wrap.querySelector('#foUserR');
    const fillRoles=()=>{ roleSel.innerHTML=ROLES[type].map(r=>`<option>${r}</option>`).join(''); };
    fillRoles();
    m.wrap.querySelectorAll('#ftype button').forEach(b=>b.onclick=()=>{ type=b.dataset.t; m.wrap.querySelectorAll('#ftype button').forEach(x=>x.classList.toggle('on',x===b)); m.wrap.querySelector('#fsupextra').style.display=type==='supplier'?'':'none'; m.wrap.querySelector('#fcustextra').style.display=type==='customer'?'':'none'; m.wrap.querySelector('#foSave').textContent=type==='supplier'?'Add supplier':'Send invite'; fillRoles(); });
    m.wrap.querySelectorAll('#fskind button').forEach(b=>b.onclick=()=>{ skind=b.dataset.k; m.wrap.querySelectorAll('#fskind button').forEach(x=>x.classList.toggle('on',x===b)); });
    m.wrap.querySelector('#foSave').onclick=()=>{
      const name=m.wrap.querySelector('#foName').value.trim(); if(!name){ m.wrap.querySelector('#foName').focus(); return; }
      const dom=m.wrap.querySelector('#foDom').value.trim()||'—';
      const uN=m.wrap.querySelector('#foUserN').value.trim()||'New user', uE=m.wrap.querySelector('#foUserE').value.trim(), uR=roleSel.value;
      const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
      const u={n:uN,role:uR,title:uR,email:uE,tel:'',last:'Invited',status:'invited'};
      if(type==='customer'){
        D.customers.unshift({id,name,initials:av(name),domain:dom,status:'pending',since:'Jun 2026',projects:0,openApprovals:0,standingDiscount:(m.wrap.querySelector('#foDisc').value||'0')+'%',addresses:0,teams:[{name:'General',users:[u]}]});
        document.getElementById('custGrid').innerHTML=D.customers.map(custCard).join('');
        document.querySelector('.tab[data-tab="customers"] .ct').textContent=D.customers.length;
      } else {
        D.suppliers.unshift({id,name,initials:av(name),kind:skind,domain:dom,status:'pending',feed:'Manual',products:0,since:'2026',contacts:[u]});
        document.getElementById('supGrid').innerHTML=D.suppliers.map(supCard).join('');
        document.querySelector('.tab[data-tab="suppliers"] .ct').textContent=D.suppliers.length;
      }
      m.shut(); toast((type==='customer'?'Customer':'Supplier')+' "'+name+'" added · invite sent to '+(uE||'user'));
    };
  }

  function addUserForm(opts){
    // opts: {scope:'customer'|'team'|'supplier', title, onAdd}
    if(!P) return;
    const cust=currentCust(), sup=currentSup();
    const orgKey = opts.scope==='team'?'mojo':opts.scope==='customer'?(cust&&cust.id):(sup&&sup.id);
    const orgType = opts.scope==='team'?'distributor':opts.scope;
    const team = opts.scope==='customer'?opts.title.replace('Add user to ','').trim():(opts.scope==='supplier'?'Contacts':'Internal team');
    const peers = opts.scope==='team'?D.team:opts.scope==='customer'?(cust?cust.teams.flatMap(t=>t.users):[]):(sup?sup.contacts:[]);
    P.userForm({ title:opts.title, kind:opts.scope==='customer'?'cust':opts.scope==='supplier'?'sup':'team', orgType, peers,
      onSave:f=>{ const extra=opts.scope==='supplier'?{owner:DISTK(),status:'active',last:'—'}:{};
        const u=P.addUser(orgKey,team,Object.assign({title:f.title||f.role},f,extra)); opts.onAdd(u); } });
  }

  // header + toolbar "add" buttons
  (document.getElementById('addOrgBtn')||{}).onclick=addOrgForm;
  document.querySelectorAll('.toolbar .btn.ghost').forEach(b=>{ if(/Add customer/.test(b.textContent)&&window.MSCUSTADD&&!MSCUSTADD.canAdd()){ b.disabled=true; b.title='Only admins and account managers can add customers'; }
    if(/Add customer|Add supplier|Invite team/.test(b.textContent)) b.onclick=e=>{ e.preventDefault();
    if(/customer/i.test(b.textContent)){ if(window.MSCUSTADD) MSCUSTADD.open(); else addOrgForm(); }
    else if(/team/i.test(b.textContent)) addUserForm({scope:'team',title:'Invite team member',onAdd:u=>{ D.team.push(u); {const tw=document.getElementById('teamWrap'); if(tw) tw.innerHTML=teamWrapHTML();} wireTeamAdds(); {const tc=document.querySelector('.tab[data-tab="team"] .ct'); if(tc) tc.textContent=D.team.length;} }});
  }; });

  // delegated: add-user / add-contact / add-team inside drawers + team panel
  document.addEventListener('click', e=>{
    const a=e.target.closest('.addline'); if(!a) return;
    const txt=a.textContent.trim();
    if(/Invite team member/.test(txt)){ addUserForm({scope:'team',title:'Invite team member',onAdd:u=>{ D.team.push(u); {const tw=document.getElementById('teamWrap'); if(tw) tw.innerHTML=teamWrapHTML();} wireTeamAdds(); {const tc=document.querySelector('.tab[data-tab="team"] .ct'); if(tc) tc.textContent=D.team.length;} }}); return; }
    const cust=currentCust();
    if(cust && /Add user to/.test(txt)){ const tname=txt.replace('Add user to ','').trim(); const team=cust.teams.find(t=>t.name===tname); addUserForm({scope:'customer',title:'Add user to '+tname,onAdd:u=>{ team.users.push(u); openDrawer(custDrawer(cust)); refreshCustCards(); }}); return; }
    if(cust && /Manage teams|Add team/.test(txt)){ if(P) P.manageTeams(cust.id,cust.teams,()=>{ openDrawer(custDrawer(cust)); refreshCustCards(); },'Team'); return; }
    const sup=currentSup();
    if(sup && /Add contact/.test(txt)){ addUserForm({scope:'supplier',title:'Add contact',onAdd:u=>{ sup.contacts.push(u); openDrawer(supDrawer(sup)); refreshSupCards(); }}); return; }
  });

  let _curCustId=null,_curSupId=null;
  function currentCust(){ return _curCustId?D.customers.find(c=>c.id===_curCustId):null; }
  function currentSup(){ return _curSupId?D.suppliers.find(s=>s.id===_curSupId):null; }

  /* ---------- user profile drawer ---------- */
  const PERMS = {
    Admin:['Manage organisation &amp; users','Approve designs &amp; prices','Place orders','View all projects','Manage addresses'],
    Buyer:['Approve designs &amp; prices','Place orders','View own team projects'],
    'Sales Manager':['Everything an Account Manager can do','See the team’s sales, gross profit and margin','See each Account Manager against target'],
    'Account Manager':['Manage customer accounts','Promote workflow stages','Confirm delivery dates','Request supplier quotes'],
    Studio:['Upload visuals &amp; proofs','Manage branding builds','Respond to design feedback'],
    Contact:['Reply to stock / delivery / quote enquiries','Receive orders','Upload proofs (branding)','Manage product feed']
  };
  function initials(n){ return av(n); }
  function uhash(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))&0x7fffffff; return h; }
  function userStatsBlock(u,ctx){
    if(u.status==='invited') return '';
    const h=uhash(u.n);
    if(ctx.kind==='sup'){
      const enq=4+h%18, proofs=2+h%9;
      return `<div class="dwr-sec"><h4>Activity summary</h4><div class="statgrid">
        <div class="stat"><b>${enq}</b><span>Enquiries handled</span></div>
        <div class="stat"><b>${proofs}</b><span>Proofs uploaded</span></div>
        <div class="stat"><b>${u.last==='Online'||/h ago|Today|Yesterday/.test(u.last)?'Active':esc(u.last)}</b><span>Last active</span></div>
      </div></div>`;
    }
    const orders=2+h%22, spend='£'+((3+h%48)*1000).toLocaleString(), appr=1+h%9;
    return `<div class="dwr-sec"><div class="sec-hd"><h4>Orders &amp; activity</h4><a class="seclink" href="#" data-orders="user:${u.n}">View orders ›</a></div><div class="statgrid">
      <div class="stat"><b>${orders}</b><span>Orders placed</span></div>
      <div class="stat"><b>${spend}</b><span>Spend influenced</span></div>
      <div class="stat"><b>${appr}</b><span>Approvals given</span></div>
    </div></div>`;
  }
  function userServiceBlock(u,ctx){
    if(u.status==='invited') return '';
    const h=uhash(u.n+'svc');
    const resp=['1h avg','2h avg','4h avg','same day','1d avg'][h%5];
    if(ctx.kind==='sup'){
      const onTime=82+h%17, acc=88+h%11;
      return `<div class="dwr-sec"><h4>Service performance</h4><div class="svc">
        <div class="svc-row"><span class="svc-k">Enquiries on time</span>${bar(onTime)}<span class="svc-v">${onTime}%</span></div>
        <div class="svc-row"><span class="svc-k">Proof accuracy</span>${bar(acc)}<span class="svc-v">${acc}%</span></div>
        <div class="svc-row"><span class="svc-k">Response speed</span><span class="svc-resp">${resp}</span></div>
      </div></div>`;
    }
    const turn=80+h%19;
    return `<div class="dwr-sec"><h4>Responsiveness</h4><div class="svc">
      <div class="svc-row"><span class="svc-k">Approvals turned around on time</span>${bar(turn)}<span class="svc-v">${turn}%</span></div>
      <div class="svc-row"><span class="svc-k">Avg. response to comments</span><span class="svc-resp">${resp}</span></div>
    </div></div>`;
  }
  function userProducts(u,ctx){
    if(u.status==='invited') return [];
    const org=ctx.org;
    const src = ctx.kind==='sup' ? (org&&org.productList) : (org&&org.products);
    if(!src||!src.length) return [];
    const h=uhash(u.n+'prod');
    // attribute a deterministic slice of the org's products to this user
    return src.slice(0, 1+(h%Math.min(3,src.length))).map(p=>({name:p.name, orders:1+((h+p.name.length)%6), qty:Math.round((p.qty||1000)/(2+h%3)), value:p.value}));
  }
  function userCommentsBlock(u,uid){
    if(window.MSNOTES&&UREG[uid]){ const k='user:'+orgKeyOf(UREG[uid])+':'+(String(u.email||'').trim().toLowerCase()||String(u.n||'').trim().toLowerCase()); return `<div class="dwr-sec" data-entkey="${esc(k)}">${MSNOTES.panelHTML(k)}</div>`; }
    u._comments=u._comments||[];
    const pinned=u._comments.filter(c=>c.pinned), rest=u._comments.filter(c=>!c.pinned);
    const row=c=>`<div class="cmt ${c.pinned?'pinned':''}"><div class="cmt-h"><span class="cmt-av">${av(c.who)}</span><b>${esc(c.who)}</b><span class="cmt-role">${esc(c.role||'')}</span><span class="cmt-when">${esc(c.when)}</span><button class="cmt-pin" data-upin="${uid}:${u._comments.indexOf(c)}" title="${c.pinned?'Unpin':'Pin'}">${c.pinned?'★':'☆'}</button></div><p>${esc(c.text)}</p></div>`;
    return `<div class="dwr-sec"><h4>Comments &amp; notes</h4>
      ${pinned.length?`<div class="cmt-pinhd">Pinned</div>${pinned.map(row).join('')}`:''}
      ${rest.map(row).join('')}
      ${u._comments.length?'':'<p style="font-size:13px;color:var(--muted);margin:0 0 12px">No notes on this user yet.</p>'}
      <div class="cmt-add"><input type="text" class="cmt-input" placeholder="Add a note about this user…" data-ucmtkey="${uid}"><button class="btn sm" data-ucmtsend="${uid}">Post</button></div></div>`;
  }
  function fakeActivity(u, ctx){
    if(P){ const key=ctx.kind==='team'?'mojo':(ctx.org&&ctx.org.id);
      const L=P.activity(key,u).map(e=>({t:(P.LBL[e.action]||e.action)+(e.detail?' — '+e.detail:''),
        d:new Date(e.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+' · by '+e.actor}));
      return L.length?L:[{t:'No recorded activity yet',d:'Changes made from now on appear here'}]; }
    if(u.status==='invited') return [{t:'Invitation sent',d:'Pending acceptance'}];
    if(ctx.kind==='sup') return [
      {t:'Replied to a stock enquiry — Eco Wheat-Straw Cable',d:'2 days ago'},
      {t:'Uploaded proof v2 — Recycled Cotton Tote',d:'1 week ago'},
      {t:'Updated product feed (480 lines)',d:'3 weeks ago'}];
    if(ctx.kind==='team') return [
      {t:'Promoted Tech Travel Bag to Ready to Order',d:'1 hour ago'},
      {t:'Confirmed delivery date with Lumen Supplies',d:'Yesterday'},
      {t:'Requested a quote — Prodir Pen',d:'3 days ago'}];
    return [
      {t:'Approved the design proof — Eco Wheat-Straw Cable',d:'4 hours ago'},
      {t:'Left feedback on a visual — Tote bag',d:'2 days ago'},
      {t:'Created project “Autumn Giveaways”',d:'2 weeks ago'}];
  }
  function profileDrawer(uid){
    const rec=UREG[uid]; if(!rec) return '';
    const {u,ctx}=rec;
    const perms=PERMS[u.role]||[];
    const acts=fakeActivity(u,ctx);
    const logoCls = ctx.kind==='cust'?'l-cust':(ctx.kind==='sup'?supLogo(rec.ctx.org&&rec.ctx.org.kind):'l-cust');
    return `<div class="dwr-head"><div class="ologo ${logoCls}" style="border-radius:50%;overflow:hidden">${av(u.n)}</div>
      <div><h2 style="font-family:var(--serif);font-weight:500;font-size:23px;margin:0">${esc(u.n)}</h2>
      <div style="font-size:13px;color:var(--text-soft);margin-top:2px">${esc(u.title)} · ${esc(u.role)}</div></div>
      <button class="dwr-x" data-x>×</button></div>
    <div class="dwr-body">
      <div class="prof-status ${u.status==='invited'?'inv':'act'}">${u.status==='deactivated'?'Deactivated — kept for history':u.status==='invited'?'Invitation pending':'Active · '+esc(u.last)}</div>
      <div class="dwr-sec"><h4>Organisation</h4><div class="kv">
        <span class="k">Organisation</span><span class="v">${esc(ctx.orgName)}</span>
        <span class="k">Type</span><span class="v">${esc(ctx.orgType)}</span>
        <span class="k">${ctx.kind==='sup'?'Group':'Team'}</span><span class="v">${esc(ctx.team)}</span>
        <span class="k">Role</span><span class="v">${esc(u.role)}</span>
      </div></div>
      <div class="dwr-sec"><h4>Contact</h4><div class="kv">
        <span class="k">Email</span><span class="v">${u.email?`<a href="mailto:${esc(u.email)}" class="proflink">${esc(u.email)}</a>`:'—'}</span>
        <span class="k">Telephone</span><span class="v">${u.tel?esc(u.tel):'—'}</span>
      </div>
      <div class="prof-actions">
        ${u.email?`<a class="btn ghost sm" href="mailto:${esc(u.email)}"><svg class="icn" style="width:15px;height:15px"><use href="#i-mail"/></svg>Email</a>`:''}
        ${u.tel?`<a class="btn ghost sm" href="tel:${esc(u.tel.replace(/\s/g,''))}"><svg class="icn" style="width:15px;height:15px"><use href="#i-phone"/></svg>Call</a>`:''}
      </div></div>
      <div class="dwr-sec"><h4>Permissions · ${esc(u.role)}</h4>
        <ul class="permlist">${perms.map(p=>`<li>${p}</li>`).join('')}</ul></div>
      ${userStatsBlock(u,ctx)}
      ${userServiceBlock(u,ctx)}
      ${productsBlock(userProducts(u,ctx), ctx.kind==='sup'?'Products handled':'Products ordered')}
      ${window.MSNOTES?'':`<div class="dwr-sec"><h4>Recent activity</h4>
        <div class="acts">${acts.map(a=>`<div class="actrowp"><div class="dot"></div><div><b>${a.t}</b><span>${a.d}</span></div></div>`).join('')}</div></div>`}
      ${ctx.kind==='team'?'':actSec('person',(ctx.org&&ctx.org.id||'')+':'+(u.email||u.n),u.n,[u.n])}
      ${userCommentsBlock(u,uid)}
      ${eraseBlock(u,ctx,uid)}
      <div class="dwr-sec prof-foot">
        ${canEditRec(rec)?`<button class="btn ghost sm" data-editu="${uid}">Edit user</button>`:''}
        ${!canEditRec(rec)?'':u.status==='invited'?`<button class="btn ghost sm" data-resend="${uid}">Resend invite</button>`
          :u.status==='deactivated'?`<button class="btn ghost sm" data-reactu="${uid}">Reactivate</button>`
          :`<button class="btn ghost sm danger" data-removeu="${uid}">Deactivate</button>`}
        <button class="btn ghost sm" data-backu="${uid}">‹ Back to ${esc(ctx.orgName)}</button>
      </div>
    </div>`;
  }
  // erasure requests (erasure.js): customer and supplier people, raised by a distributor Admin (Nov 2026)
  function eraseBlock(u,ctx,uid){ if(!window.MSERASE||ctx.kind==='team'||!ctx.org) return ''; const org=ctx.org.id, k=String(u.email||u.n||'').trim().toLowerCase(), it=MSERASE.forKey(org,k);
    if(it) return `<div class="dwr-sec"><h4>Personal data</h4>${MSERASE.statusHTML(it)}</div>`;
    if(!(window.MSPEOPLE&&MSPEOPLE.can&&MSPEOPLE.can('erasure'))) return '';
    return `<div class="dwr-sec"><h4>Personal data</h4><p style="font-size:13px;color:var(--ink-2);line-height:1.5;margin:0 0 8px">If ${esc(String(u.n).split(' ')[0])} asks for their personal data to be erased, raise a request. Merchsmith carries it out after a ${MSERASE.HOLD_DAYS}-day hold; their orders and history stay, shown as “Erased person”.</p><button class="btn ghost sm" data-eraseu="${uid}">Request erasure</button></div>`; }
  function openProfile(uid){
    openDrawer(profileDrawer(uid));
    { const eb=drawer.querySelector('[data-eraseu]'); if(eb) eb.onclick=()=>{ const r=UREG[uid]; MSERASE.request({kind:r.ctx.kind==='sup'?'supplier':'customer',org:r.ctx.org.id,orgName:r.ctx.orgName,ukey:String(r.u.email||r.u.n||'').trim().toLowerCase(),n:r.u.n,email:r.u.email||''},()=>openProfile(uid)); }; }
    const back=drawer.querySelector('[data-backu]'); if(back) back.onclick=()=>{ const rec=UREG[uid]; if(rec.ctx.kind==='cust') openDrawer(custDrawer(rec.ctx.org)); else if(rec.ctx.kind==='sup') openDrawer(supDrawer(rec.ctx.org)); else close(); };
    const rm=drawer.querySelector('[data-removeu]'); if(rm) rm.onclick=()=>{ const rec=UREG[uid]; if(!lastAdminOk(rec)) return;
      if(!confirm('Deactivate '+rec.u.n+'?\n\nTheir history is kept and they can no longer sign in. You can reactivate them later.')) return;
      P.setStatus(orgKeyOf(rec),rec.u,'deactivated'); afterPeopleChange(rec); openProfile(uid); toast(rec.u.n+' deactivated'); };
    const ra=drawer.querySelector('[data-reactu]'); if(ra) ra.onclick=()=>{ const rec=UREG[uid]; P.setStatus(orgKeyOf(rec),rec.u,'active'); afterPeopleChange(rec); openProfile(uid); toast(rec.u.n+' reactivated'); };
    const ed=drawer.querySelector('[data-editu]'); if(ed) ed.onclick=()=>editUser(uid);
    const rs=drawer.querySelector('[data-resend]'); if(rs) rs.onclick=()=>toast('Invite resent to '+UREG[uid].u.n);
  }
  const orgKeyOf = rec => rec.ctx.kind==='team'?'mojo':(rec.ctx.org&&rec.ctx.org.id);
  const orgTypeOf = rec => rec.ctx.kind==='team'?'distributor':rec.ctx.kind==='cust'?'customer':'supplier';
  const canEditRec = rec => !P || (!(rec.ctx.kind==='sup'&&rec.ctx.org&&isMsContact(rec.ctx.org,rec.u)) && P.canEdit(rec.ctx.kind, rec.u));
  function peersOf(rec){ const k=rec.ctx.kind; return k==='team'?D.team:k==='cust'?rec.ctx.org.teams.flatMap(t=>t.users):rec.ctx.org.contacts; }
  function lastAdminOk(rec){ if(rec.u.role!=='Admin') return true;
    const n=peersOf(rec).filter(x=>x.role==='Admin'&&x.status!=='deactivated').length;
    if(n<=1){ toast('Make someone else an Admin first — every organisation needs one'); return false; } return true; }
  function afterPeopleChange(rec){ const k=rec.ctx.kind;
    if(k==='cust'){ refreshCustCards(); } else if(k==='sup'){ refreshSupCards(); }
    else { const tw=document.getElementById('teamWrap'); if(tw) tw.innerHTML=teamWrapHTML(); } }
  function editUser(uid){ const rec=UREG[uid]; if(!rec||!P) return; const {u,ctx}=rec;
    const teams=ctx.kind==='cust'?ctx.org.teams:null;
    P.userForm({ title:'Edit '+u.n, user:u, kind:ctx.kind, orgType:orgTypeOf(rec), peers:peersOf(rec), orgKey:orgKeyOf(rec),
      teamNames:teams?teams.map(t=>t.name):[], team:ctx.team,
      onSave:f=>{ if(f.role&&f.role!=='Admin'&&u.role==='Admin'&&!lastAdminOk(rec)) delete f.role;
        P.saveUser(orgKeyOf(rec),u,f);
        if(teams&&f.team&&f.team!==ctx.team){ P.log(orgKeyOf(rec),u,'team',ctx.team+' → '+f.team); const from=teams.find(t=>t.name===ctx.team), to=teams.find(t=>t.name===f.team);
          if(from&&to){ from.users.splice(from.users.indexOf(u),1); to.users.push(u); ctx.team=f.team; } }
        afterPeopleChange(rec); openProfile(uid); },
      onStatus:to=>{ if(to==='deactivated'&&!lastAdminOk(rec)) return; P.setStatus(orgKeyOf(rec),u,to); afterPeopleChange(rec); openProfile(uid); } });
  }
  function removeUser(uid){
    const rec=UREG[uid]; if(!rec) return; const {ctx}=rec;
    if(ctx.kind==='team'){ const i=D.team.indexOf(rec.u); if(i>=0)D.team.splice(i,1); {const tw=document.getElementById('teamWrap'); if(tw) tw.innerHTML=teamWrapHTML();} {const tc=document.querySelector('.tab[data-tab="team"] .ct'); if(tc) tc.textContent=D.team.length;} close(); }
    else if(ctx.kind==='cust'){ const t=ctx.org.teams.find(t=>t.name===ctx.team); if(t){ const i=t.users.indexOf(rec.u); if(i>=0)t.users.splice(i,1);} refreshCustCards(); openDrawer(custDrawer(ctx.org)); }
    else { const i=ctx.org.contacts.indexOf(rec.u); if(i>=0)ctx.org.contacts.splice(i,1); refreshSupCards(); openDrawer(supDrawer(ctx.org)); }
    toast(rec.u.n+' removed');
  }
  // delegated row click → profile
  document.addEventListener('click', e=>{
    const upin=e.target.closest('[data-upin]'); if(upin){ const parts=upin.dataset.upin.split(':'); const idx=+parts.pop(); const uid=parts.join(':'); const rec=UREG[uid]; if(rec&&rec.u._comments&&rec.u._comments[idx]){ rec.u._comments[idx].pinned=!rec.u._comments[idx].pinned; openProfile(uid); } return; }
    const usend=e.target.closest('[data-ucmtsend]'); if(usend){ const uid=usend.dataset.ucmtsend; const inp=document.querySelector(`.cmt-input[data-ucmtkey="${uid}"]`); const v=inp&&inp.value.trim(); if(!v) return; const rec=UREG[uid]; if(rec){ rec.u._comments=rec.u._comments||[]; rec.u._comments.push({who:'Jess Doyle',role:'Admin',when:'Just now',text:v,pinned:false}); openProfile(uid); toast('Note added'); } return; }
    const uc=e.target.closest('[data-uchat]'); if(uc){ e.preventDefault(); e.stopPropagation(); if(!uc.classList.contains('off')){ const m=chatMeta(uc.dataset.uchat); if(m) MSChat.chatWith(m); } return; }
    const row=e.target.closest('.urow-link'); if(!row) return;
    if(e.target.closest('a')) return; // let mailto/tel links work
    if(row.dataset.uid) openProfile(row.dataset.uid);
  });

  /* ---------- enrichment render blocks ---------- */
  const FLAGTXT={amber:'Warning',red:'Action needed',grey:'Onboarding'};
  function flagBanner(o){ if(!o.flag) return ''; const lv=o.flag.level||'amber'; return `<div class="flagbar fb-${lv}"><svg class="icn"><use href="#i-flag"/></svg><div><b>${FLAGTXT[lv]||'Flag'}</b><span>${esc(o.flag.note||'')}</span></div></div>`; }
  function ordersBlock(o,kind){
    if(!o.totalOrders) return `<div class="dwr-sec"><h4>Orders</h4><p style="font-size:13px;color:var(--muted);margin:0">No orders yet.</p></div>`;
    return `<div class="dwr-sec"><div class="sec-hd"><h4>Orders &amp; spend</h4><a class="seclink" href="#" data-orders="${kind}:${o.id}">View all orders ›</a></div>
      <div class="statgrid">
        <div class="stat"><b>${o.totalOrders}</b><span>Total orders</span></div>
        <div class="stat"><b>${esc(o.totalSpend||'—')}</b><span>Total spend</span></div>
        <div class="stat"><b>${esc(o.lastOrder||'—')}</b><span>Last order</span></div>
      </div></div>`;
  }
  function bar(pct,good){ const col = good===false?'var(--flare)':(pct>=95?'var(--green-deep)':(pct>=88?'var(--periwinkle-deep)':'#c9882a')); return `<div class="svc-bar"><i style="width:${pct}%;background:${col}"></i></div>`; }
  function serviceBlock(o){
    if(!o.service) return '';
    const s=o.service;
    return `<div class="dwr-sec"><h4>Service performance</h4>
      <div class="svc">
        <div class="svc-row"><span class="svc-k">Delivery dates met</span>${bar(s.deliveryMet)}<span class="svc-v">${s.deliveryMet}%</span></div>
        <div class="svc-row"><span class="svc-k">Proof accuracy</span>${bar(s.proofAccuracy)}<span class="svc-v">${s.proofAccuracy}%</span></div>
        <div class="svc-row"><span class="svc-k">Order ack. accuracy</span>${bar(s.ackAccuracy)}<span class="svc-v">${s.ackAccuracy}%</span></div>
        <div class="svc-row"><span class="svc-k">Response speed</span><span class="svc-resp">${esc(s.responseSpeed)}</span></div>
      </div></div>`;
  }
  function productsBlock(list,title){
    if(!list||!list.length) return '';
    return `<div class="dwr-sec"><h4>${title}</h4>
      <table class="ptbl"><thead><tr><th>Product</th><th>Orders</th><th>Qty</th><th>Value</th></tr></thead>
      <tbody>${list.map(p=>`<tr><td>${esc(p.name)}</td><td>${p.orders}</td><td>${(p.qty||0).toLocaleString()}</td><td>${esc(p.value)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function supProductListBlock(s){
    if(!s.productList||!s.productList.length) return s.kind==='branding'?'':`<div class="dwr-sec"><h4>Product list</h4><p style="font-size:13px;color:var(--muted);margin:0">No products on feed yet.</p></div>`;
    return `<div class="dwr-sec"><div class="sec-hd"><h4>Product list</h4><a class="seclink" href="#">Open full feed ›</a></div>
      <table class="ptbl"><thead><tr><th>Product / SKU</th><th>Orders</th><th>Value</th><th>Store</th></tr></thead>
      <tbody>${s.productList.map((p,i)=>`<tr><td>${esc(p.name)}<small>${esc(p.sku)}</small></td><td>${p.orders}</td><td>${esc(p.value)}</td><td>${p.inStore?'<span class="instore">In store</span>':`<button class="addstore" data-addstore="${s.id}:${i}">+ Add to store</button>`}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function commentsBlock(o,key){
    if(window.MSNOTES){ const k='org:'+o.id; return `<div class="dwr-sec" data-entkey="${esc(k)}">${MSNOTES.panelHTML(k)}</div>`; }
    o.comments=o.comments||[];
    const pinned=o.comments.filter(c=>c.pinned), rest=o.comments.filter(c=>!c.pinned);
    const row=(c,idx)=>`<div class="cmt ${c.pinned?'pinned':''}"><div class="cmt-h"><span class="cmt-av">${av(c.who)}</span><b>${esc(c.who)}</b><span class="cmt-role">${esc(c.role||'')}</span><span class="cmt-when">${esc(c.when)}</span><button class="cmt-pin" data-pin="${key}:${o.comments.indexOf(c)}" title="${c.pinned?'Unpin':'Pin'}">${c.pinned?'★':'☆'}</button></div><p>${esc(c.text)}</p></div>`;
    return `<div class="dwr-sec"><h4>Comments &amp; activity</h4>
      ${pinned.length?`<div class="cmt-pinhd">Pinned</div>${pinned.map(row).join('')}`:''}
      ${rest.map(row).join('')}
      ${o.comments.length?'':'<p style="font-size:13px;color:var(--muted);margin:0 0 12px">No comments yet.</p>'}
      <div class="cmt-add"><input type="text" class="cmt-input" placeholder="Add a comment…" data-cmtkey="${key}"><button class="btn sm" data-cmtsend="${key}">Post</button></div></div>`;
  }
  function orgByKey(key){ const [k,id]=key.split(':'); return k==='cust'?D.customers.find(x=>x.id===id):D.suppliers.find(x=>x.id===id); }
  function reopen(o){ if(D.customers.includes(o)) openDrawer(custDrawer(o)); else openDrawer(supDrawer(o)); }
  if(window.MSADMINACC) MSADMINACC.wire(drawer,id=>D.customers.find(x=>x.id===id),c=>{ openDrawer(custDrawer(c)); refreshCustCards(); toast('Admin access updated for '+c.name); });
  document.addEventListener('click', e=>{
    const pin=e.target.closest('[data-pin]'); if(pin){ const parts=pin.dataset.pin.split(':'); const idx=+parts.pop(); const o=orgByKey(parts.join(':')); if(o&&o.comments[idx]){ o.comments[idx].pinned=!o.comments[idx].pinned; reopen(o); } return; }
    const send=e.target.closest('[data-cmtsend]'); if(send){ const key=send.dataset.cmtsend; const inp=document.querySelector(`.cmt-input[data-cmtkey="${key}"]`); const v=inp&&inp.value.trim(); if(!v) return; const o=orgByKey(key); if(o){ o.comments=o.comments||[]; o.comments.push({who:'Jess Doyle',role:'Admin',when:'Just now',text:v,pinned:false}); if(window.MSComments){ const isC=key.split(':')[0]==='cust'; MSComments.add({text:v, ctxType:'org', ctxLabel:o.name, deepLink:'Merchsmith Organisations.html#tab='+(isC?'customers':'suppliers')}); } reopen(o); toast('Comment added'); } return; }
    const ast=e.target.closest('[data-addstore]'); if(ast){ const [sid,i]=ast.dataset.addstore.split(':'); const s=D.suppliers.find(x=>x.id===sid); if(s&&s.productList[+i]){ s.productList[+i].inStore=true; openDrawer(supDrawer(s)); toast(s.productList[+i].name+' added to store'); } return; }
    const orm=e.target.closest('[data-onbrem]'); if(orm&&window.MSONB){ e.preventDefault(); const c=D.customers.find(x=>x.id===orm.dataset.onbrem); MSONB.remind(c.id,false); openDrawer(custDrawer(c)); toast('Reminder sent to '+c.name); return; }
    const kam=e.target.closest('[data-kcam]'); if(kam&&window.MSAM){ e.preventDefault(); const c=D.customers.find(x=>x.id===kam.dataset.kcam); MSAM.pick(c.id,()=>openDrawer(custDrawer(c))); return; }
    const kcu=e.target.closest('[data-kcuser]'); if(kcu){ const c=D.customers.find(x=>(x.teams||[]).some(t=>(t.users||[]).some(u=>(u.email||u.n)===kcu.dataset.kcuser))); const u=c&&c.teams.flatMap(t=>t.users).find(u=>(u.email||u.n)===kcu.dataset.kcuser);
      const q2={name:u&&u.n,email:u&&u.email,org:c&&c.name}; const go=()=>window.MSUSER&&MSUSER.open(q2); if(window.MSUSER) go(); else { const s=document.createElement('script'); s.src='dist-users.js?v=18'; s.onload=go; document.body.appendChild(s); } return; }
    const ords=e.target.closest('[data-orders]'); if(ords){ e.preventDefault(); toast('Orders list would open here'); return; }
  });

  /* ---------- supplier days-in-lieu ---------- */
  const globalLieu = ()=> (window.MSLead ? MSLead.globalLieu() : 3);
  function supLieuEff(s){ return s.lieu==null ? globalLieu() : s.lieu; }
  function supLieuLabel(s){ return s.lieu==null ? globalLieu()+' (default)' : s.lieu+' (override)'; }
  document.addEventListener('click', e=>{
    const sst=e.target.closest('.smp-step'); if(sst){ const s=currentSup(); const btn=e.target.closest('button'); if(!s||!btn||!window.MSLead) return; const t=sst.dataset.smpt; MSLead.setSupSampleLead(s.name,t,MSLead.supSampleLead(s.name,t)+(+btn.dataset.d)); openDrawer(supDrawer(s)); toast(s.name+' '+t+' sample lead: '+MSLead.supSampleLead(s.name,t)+' working days'); return; }
    const ssd=e.target.closest('[data-supsmpdef]'); if(ssd){ const s=currentSup(); if(s&&window.MSLead){ MSLead.setSupSampleLead(s.name,ssd.dataset.smpt,null); openDrawer(supDrawer(s)); toast(s.name+' uses the default '+ssd.dataset.smpt+' sample lead'); } return; }
    const step=e.target.closest('.mini-step'); 
    if(step){ const s=currentSup(); if(!s) return; const btn=e.target.closest('button'); if(!btn) return;
      const cur=supLieuEff(s); s.lieu=Math.max(0, cur + (+btn.dataset.d)); openDrawer(supDrawer(s)); refreshSupCards(); toast(s.name+' days in lieu: '+s.lieu); return; }
    const def=e.target.closest('[data-suplieudef]'); if(def){ const s=currentSup(); if(s){ s.lieu=null; openDrawer(supDrawer(s)); refreshSupCards(); toast(s.name+' uses default'); } return; }
  });

  /* ---------- edit organisation ---------- */
  document.addEventListener('click', e=>{
    const b=e.target.closest('[data-editorg]'); if(b){
      const [kind,id]=b.dataset.editorg.split(':');
      if(kind==='cust'){ const c=D.customers.find(x=>x.id===id); if(c) editCustForm(c); }
      else { const s=D.suppliers.find(x=>x.id===id); if(s) editSupForm(s); }
      return;
    }
    const et=e.target.closest('[data-editterms]'); if(et&&window.MSTERMS){ const c=D.customers.find(x=>x.id===et.dataset.editterms); if(c) MSTERMS.edit(c,()=>openDrawer(custDrawer(c))); return; }
    const g=e.target.closest('[data-ghost]'); if(g){ const c=D.customers.find(x=>x.id===g.dataset.ghost); if(c) ghostCustomerFlow(c); }
  });
  function ghostCustomerFlow(c){
    const m=modal(`<div class="fm-head"><h3>Ghost ${esc(c.name)}</h3><button class="dwr-x" data-fx>×</button></div>
      <div class="fm-body">
        <div class="ghost-note"><svg class="icn" style="width:18px;height:18px;color:var(--periwinkle-deep)"><use href="#i-eye"/></svg><p>Ghosting lets you view and act in the platform <b>as ${esc(c.name)}</b> — their projects, basket and approvals. This requires the customer's <b>permission</b> and every ghosted session is <b>logged</b>.</p></div>
        <label class="fm-f"><span>Reason for access</span><select id="gReason"><option>Assisting with an order</option><option>Troubleshooting an issue</option><option>Placing an order on their behalf</option><option>Training / onboarding</option></select></label>
        <label class="gchk"><input type="checkbox" id="gConsent"> I confirm <b>${esc(c.name)}</b> has granted permission for this ghosted session.</label>
        <p class="note" style="font-size:11.5px">A consent request can also be sent to the customer's admin to approve in-app.</p>
      </div>
      <div class="fm-foot"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="gStart" disabled>Enter ghost mode</button></div>`);
    const cb=m.wrap.querySelector('#gConsent'), btn=m.wrap.querySelector('#gStart');
    cb.onchange=()=>{ btn.disabled=!cb.checked; };
    btn.onclick=()=>{ try{ localStorage.setItem('ms-ghost-cust', c.name); localStorage.setItem('ms-identity','customer'); }catch(e){}
      m.shut(); toast('Entered ghost mode as '+c.name); setTimeout(()=>{ location.href='Merchsmith Project - Autumn Giveaways.html'; }, 700); };
  }
  function editCustForm(c){
    const m=modal(`<div class="fm-head"><h3>Edit customer</h3><button class="dwr-x" data-fx>×</button></div>
      <div class="fm-body">
        <div class="fm-f"><span>Logo</span><div class="pp-avf"><span class="pp-logo" data-logobox>${(c.brand&&c.brand.logoSq)||c.logo?'<img src="'+((c.brand&&c.brand.logoSq)||c.logo)+'" alt="">':esc(c.initials||'')}</span><div><div class="pp-avbtns"><label class="pp-btn ghost sm">Upload logo<input type="file" accept="image/*" data-logofile hidden></label><button type="button" class="pp-btn ghost sm" data-logoclr ${c.logo?'':'hidden'}>Remove</button></div><span class="pp-hint">PNG with a transparent background works best</span></div></div></div>
        ${field('Organisation name','ecN','value="'+esc(c.name)+'"')}
        ${field('Address','ecA','value="'+esc(c.address||'')+'"')}
        ${field('Domain','ecD','value="'+esc(c.domain)+'"')}
        ${field('Standing discount %','ecDisc','type="number" min="0" max="100" value="'+(parseFloat(c.standingDiscount)||0)+'"')}
        <label class="fm-f"><span>Status</span><select id="ecS"><option value="active"${c.status==='active'?' selected':''}>Active</option><option value="pending"${c.status==='pending'?' selected':''}>Pending invite</option>${['active','pending'].includes(c.status)?'':`<option value="${esc(c.status)}" selected>${esc({lead:'Prospect',invited:'Invited',onboarding:'Onboarding',draft:'Draft'}[c.status]||c.status)}</option>`}</select></label>
      </div>
      <div class="fm-foot"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="ecSave">Save changes</button></div>`);
    let _logo; { const box=m.wrap.querySelector('[data-logobox]'), clr=m.wrap.querySelector('[data-logoclr]');
      m.wrap.querySelector('[data-logofile]').onchange=async e=>{ try{ _logo=await P.readLogo(e.target.files[0]); box.innerHTML='<img src="'+_logo+'" alt="">'; clr.hidden=false; }catch(err){ toast(err.message); } };
      clr.onclick=()=>{ _logo=''; box.textContent=c.initials||''; clr.hidden=true; }; }
    m.wrap.querySelector('#ecSave').onclick=()=>{
      const nm=m.wrap.querySelector('#ecN').value.trim(); if(!nm){ m.wrap.querySelector('#ecN').focus(); return; }
      c.name=nm; c.initials=P?P.initials(nm):nm.slice(0,2).toUpperCase(); c.domain=m.wrap.querySelector('#ecD').value.trim()||'—';
      const d=m.wrap.querySelector('#ecDisc').value; c.standingDiscount=(d===''?'0':d)+'%'; c.status=m.wrap.querySelector('#ecS').value;
      c.address=m.wrap.querySelector('#ecA').value.trim();
      if(P){ const f={name:c.name,initials:c.initials,domain:c.domain,standingDiscount:c.standingDiscount,status:c.status,address:c.address};
        if(_logo!==undefined){ f.logo=_logo; bOf(c).logoSq=_logo; f.brand=JSON.parse(JSON.stringify(c.brand)); }   // one square logo: Edit and Brand share it
        P.saveOrg(c.id,c,f); if(_logo!==undefined) brandSave(c); }
      refreshCustCards(); openDrawer(custDrawer(c)); m.shut(); toast('Customer updated');
    };
  }
  function editSupForm(s){
    const m=modal(`<div class="fm-head"><h3>Edit supplier</h3><button class="dwr-x" data-fx>×</button></div>
      <div class="fm-body">
        <div class="fm-f"><span>Logo</span><div class="pp-avf"><span class="pp-logo" data-logobox>${s.logo?'<img src="'+s.logo+'" alt="">':esc(s.initials||'')}</span><div><div class="pp-avbtns"><label class="pp-btn ghost sm">Upload logo<input type="file" accept="image/*" data-logofile hidden></label><button type="button" class="pp-btn ghost sm" data-logoclr ${s.logo?'':'hidden'}>Remove</button></div><span class="pp-hint">PNG with a transparent background works best</span></div></div></div>
        ${field('Supplier name','esN','value="'+esc(s.name)+'"')}
        ${field('Domain','esD','value="'+esc(s.domain)+'"')}
        <div class="fm-f"><span>Supplier type</span><div class="fm-seg sm" id="esK"><button type="button" class="${s.kind==='product'?'on':''}" data-k="product">Product</button><button type="button" class="${s.kind==='branding'?'on':''}" data-k="branding">Branding</button></div></div>
        <label class="fm-f"><span>Status</span><select id="esS"><option value="active"${s.status==='active'?' selected':''}>Active</option><option value="pending"${s.status!=='active'?' selected':''}>Pending invite</option></select></label>
      </div>
      <div class="fm-foot"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="esSave">Save changes</button></div>`);
    let _logo; { const box=m.wrap.querySelector('[data-logobox]'), clr=m.wrap.querySelector('[data-logoclr]');
      m.wrap.querySelector('[data-logofile]').onchange=async e=>{ try{ _logo=await P.readLogo(e.target.files[0]); box.innerHTML='<img src="'+_logo+'" alt="">'; clr.hidden=false; }catch(err){ toast(err.message); } };
      clr.onclick=()=>{ _logo=''; box.textContent=s.initials||''; clr.hidden=true; }; }
    let kind=s.kind;
    m.wrap.querySelectorAll('#esK button').forEach(b=>b.onclick=()=>{ kind=b.dataset.k; m.wrap.querySelectorAll('#esK button').forEach(x=>x.classList.toggle('on',x===b)); });
    m.wrap.querySelector('#esSave').onclick=()=>{
      const nm=m.wrap.querySelector('#esN').value.trim(); if(!nm){ m.wrap.querySelector('#esN').focus(); return; }
      s.name=nm; s.initials=P?P.initials(nm):nm.slice(0,2).toUpperCase(); s.domain=m.wrap.querySelector('#esD').value.trim()||'—'; s.kind=kind;
      if(P){ const f={name:s.name,initials:s.initials,domain:s.domain,kind:s.kind}; if(_logo!==undefined) f.logo=_logo; P.saveOrg(s.id,s,f); }
      s.status=m.wrap.querySelector('#esS').value;
      refreshSupCards(); openDrawer(supDrawer(s)); m.shut(); toast('Supplier updated');
    };
  }


  function refreshCustCards(){ document.getElementById('custGrid').innerHTML=D.customers.map(custCard).join(''); }
  function refreshSupCards(){ document.getElementById('supGrid').innerHTML=D.suppliers.map(supCard).join(''); }
  function teamWrapHTML(){ return `<div class="teamblock"><div class="th"><b>Mojo Promotions · internal team</b><span>${D.team.length} members</span></div>${D.team.map(urow).join('')}<button class="addline"><svg class="icn" style="width:15px;height:15px"><use href="#i-plus"/></svg>Invite team member</button></div>`; }
  function wireTeamAdds(){}

  /* ---------- Connect a supplier (search · 80% name OR domain match · Path A/B) ---------- */
  // discoverable Merchsmith suppliers NOT yet connected to this distributor
  const DISCOVER=[
    {id:'d-veltex', name:'Veltex Textiles Ltd', domain:'veltex.co.uk', kind:'product', products:760},
    {id:'d-inkwell', name:'Inkwell Print Co', domain:'inkwellprint.com', kind:'branding', products:0},
    {id:'d-novapen', name:'NovaPen Manufacturing', domain:'novapen.de', kind:'product', products:1430},
    {id:'d-claritee', name:'ClariTee Apparel', domain:'claritee.co', kind:'both', products:540}
  ];
  function normName(s){ return (s||'').toLowerCase().replace(/\b(ltd|limited|uk|co|inc|gmbh|plc|llp|the|company|manufacturing|mfg)\b/g,' ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean); }
  function nameScore(q,name){ const a=normName(q),b=normName(name); if(!a.length||!b.length) return 0; const setB=new Set(b); let hit=0; a.forEach(w=>{ if(setB.has(w)) hit++; }); const inter=a.filter(w=>setB.has(w)).length; return Math.round(100*inter/Math.max(a.length,b.length)); }
  function domainHit(q,dom){ q=(q||'').toLowerCase().trim(); if(!dom) return false; if(q.includes('@')) q=q.split('@')[1]; return q.length>3 && (q===dom || dom.includes(q) || q.includes(dom)); }
  function matchSuppliers(q){ if(!q || q.trim().length<2) return []; return DISCOVER.map(s=>({s, score:nameScore(q,s.name), dom:domainHit(q,s.domain)})).filter(r=>r.score>=80||r.dom).sort((a,b)=>b.score-a.score); }
  // everything a new supplier could duplicate: Merchsmith suppliers (connected or not) and the distributor's own
  function matchAll(name,dom){ const OWN=window.MSSUPOWN, out=[], seen={};
    const test=(s,where)=>{ const sc=Math.max(name?nameScore(name,s.name):0,0), dh=(dom&&domainHit(dom,s.domain))||(name&&domainHit(name,s.domain));
      if((sc>=80||dh)&&!seen[s.name]){ seen[s.name]=1; out.push({s,score:sc,dom:!!dh,where}); } };
    DISCOVER.forEach(s=>test(s,'ms-new'));
    D.suppliers.forEach(s=>test(s,OWN&&OWN.isOwn(s)?'own':'ms-on'));
    return out.sort((a,b)=>(b.dom-a.dom)||(b.score-a.score)); }

  // deep link from Product range → "Connect a supplier"
  // the left menu's Supplier › Add supplier action asks for “Invite supplier” (ms-do): open Connect a supplier for it
  (function(){ if(/[#&?]ms-do=Invite(%20|\+| )supplier/i.test(location.hash)){ history.replaceState(null,'',location.href.replace(/&?ms-do=[^&]+/,'')); setTimeout(()=>{ try{ openConnect(); }catch(e){} },600); } })();
  (function(){ if(/[#&?]connect=1/.test(location.hash+location.search))
    setTimeout(()=>{ try{ openConnect(); }catch(e){} },600); })();
  function openConnect(){
    const m=modal(`<button class="fm-x" data-fx>&times;</button>
      <h3 class="fm-h">Connect a supplier</h3>
      <p class="fm-sub">Search for a supplier you already work with. They'll only appear if your query matches their registered name (≥80%) or email domain — this keeps other distributors' suppliers private.</p>
      <label class="fm-f"><span>Supplier name or email domain</span><input id="cnQ" placeholder="e.g. Veltex Textiles  ·  hello@veltex.co.uk" autocomplete="off"></label>
      <div class="cn-or"><span>or</span></div>
      <div class="cn-csv"><button class="btn ghost sm" id="cnCsvBtn"><svg class="icn"><use href="#i-plus"/></svg>Upload a supplier list (CSV)</button><small>Match every row against Merchsmith in one go.</small><input type="file" id="cnCsv" accept=".csv" hidden></div>
      <div id="cnResults" class="cn-results"></div>`);
    const q=m.wrap.querySelector('#cnQ'), res=m.wrap.querySelector('#cnResults');
    // CSV bulk match (simulated) — lists found (bulk request) + not-found (Path A/B)
    const csvBtn=m.wrap.querySelector('#cnCsvBtn'), csv=m.wrap.querySelector('#cnCsv');
    if(csvBtn&&csv){ csvBtn.onclick=()=>csv.click(); csv.onchange=()=>{ const f=csv.files&&csv.files[0]; drawCsv(f?f.name:'supplier-list.csv'); }; }
    function drawCsv(fname){
      q.value='';
      const foundRows=DISCOVER.slice(0,2), miss=[{name:'Acme Promo Co'},{name:'Halden Print Ltd'}];
      res.innerHTML=`<div class="cn-csvhd">Matched <b>${fname}</b> · ${foundRows.length} found, ${miss.length} not found</div>`
        +'<div class="cn-lbl ok">Found — connect in bulk</div>'
        +`<div class="cn-bulk"><span>${foundRows.length} suppliers matched</span><button class="btn sm" id="cnBulk">Request all</button></div>`
        +foundRows.map(s=>`<div class="cn-row"><span class="cn-logo ${s.kind}">${av(s.name)}</span><div class="cn-info"><b>${s.name}</b><span>${s.domain} · ${s.products?s.products+' products':'decoration only'}</span></div><button class="btn sm ghost" data-conn="${s.id}">Request</button></div>`).join('')
        +'<div class="cn-lbl no" style="margin-top:14px">Not found — add manually or request onboarding</div>'
        +miss.map(s=>`<div class="cn-row"><span class="cn-logo" style="background:var(--muted)">${av(s.name)}</span><div class="cn-info"><b>${s.name}</b><span>No Merchsmith match</span></div><button class="btn sm ghost" data-missself="${s.name}">Add myself</button><button class="btn sm" data-missonboard="${s.name}">Onboard</button></div>`).join('');
      res.querySelectorAll('[data-conn]').forEach(b=>b.onclick=()=>{ const s=DISCOVER.find(x=>x.id===b.dataset.conn); m.shut(); addPendingSupplier(s,'requested'); toast('Connection request sent to '+s.name); });
      const bulk=res.querySelector('#cnBulk'); if(bulk) bulk.onclick=()=>{ const n=foundRows.length; foundRows.forEach(s=>addPendingSupplier(s,'requested')); m.shut(); toast(n+' connection requests sent — awaiting supplier confirmation'); };
      res.querySelectorAll('[data-missself]').forEach(b=>b.onclick=()=>{ m.shut(); openAddOwn(b.dataset.missself); });
      res.querySelectorAll('[data-missonboard]').forEach(b=>b.onclick=()=>{ m.shut(); toast('Onboarding request sent to Merchsmith for "'+b.dataset.missonboard+'"'); });
    }
    function draw(){
      const v=q.value.trim();
      if(v.length<2){ res.innerHTML='<div class="cn-hint">Start typing a supplier name or email domain…</div>'; return; }
      const found=matchAll(v,v), OWNN=window.MSSUPOWN?MSSUPOWN.short():'your';
      const why=r=>[r.dom?'website '+r.s.domain+' ✓':'',r.score>=80?r.score+'% name match':''].filter(Boolean).join(' · ');
      if(found.length){
        res.innerHTML='<div class="cn-lbl ok">Already on Merchsmith or in your suppliers</div>'+found.map(r=>`<div class="cn-row"><span class="cn-logo ${r.s.kind}">${av(r.s.name)}</span><div class="cn-info"><b>${esc(r.s.name)}</b><span>${why(r)} · ${r.where==='own'?'a '+esc(OWNN)+' supplier you added':r.where==='ms-on'?'Merchsmith supplier · already connected':(r.s.products?r.s.products+' products':'decoration only')}</span></div>${r.where==='ms-new'?`<button class="btn sm" data-conn="${r.s.id}">Connect instead</button>`:`<button class="btn sm ghost" data-openorg="${esc(r.s.id)}">Open</button>`}</div>`).join('')
          +`<div class="cn-diff"><span>None of these?</span><button class="cn-difflink" data-addself>It’s a different company, add it as a ${esc(OWNN)} supplier</button></div>`;
      } else {
        res.innerHTML=`<div class="cn-lbl no">Not on Merchsmith</div>
          <div class="cn-notfound"><p>No supplier matches "<b>${v.replace(/</g,'&lt;')}</b>". Bring them on board:</p>
          <div class="cn-paths">
            <div class="cn-path"><b>Add as a ${esc(OWNN)} supplier</b><span>Only your team sees them. Add their products and branding prices yourselves; no live feed.</span><button class="btn sm" data-addself>Add supplier</button></div>
            <div class="cn-path b"><b>Ask Merchsmith to onboard them</b><span>Merchsmith sets them up with a feed for every distributor.</span><button class="btn ghost sm" data-reqonboard>Request onboarding</button></div>
          </div></div>`;
      }
      res.querySelectorAll('[data-openorg]').forEach(b=>b.onclick=()=>{ const s=D.suppliers.find(x=>x.id===b.dataset.openorg); m.shut(); if(s) openDrawer(supDrawer(s)); });
      res.querySelectorAll('[data-conn]').forEach(b=>b.onclick=()=>{ const s=DISCOVER.find(x=>x.id===b.dataset.conn); m.shut(); addPendingSupplier(s,'requested'); toast('Connection request sent to '+s.name+' — awaiting their confirmation'); });
      res.querySelector('[data-addself]') && (res.querySelector('[data-addself]').onclick=()=>{ m.shut(); openAddOwn(v); });
      res.querySelector('[data-reqonboard]') && (res.querySelector('[data-reqonboard]').onclick=()=>{ m.shut(); toast('Onboarding request sent to Merchsmith for "'+v+'" — we\u2019ll invite & verify them'); });
    }
    q.oninput=draw; draw(); setTimeout(()=>q.focus(),60);
  }
  function addPendingSupplier(s,status){
    D.suppliers.unshift({id:s.id,name:s.name,initials:av(s.name),kind:s.kind,domain:s.domain,status:'pending',lead:'—',feed:status==='requested'?'Awaiting supplier confirmation':'Manual',products:0,since:'2026',address:'—',totalOrders:0,lastOrder:'—',totalSpend:'£0',paymentTerms:'—',flag:{level:'grey',note:'Connection requested — awaiting supplier confirmation'},service:null,productList:[],contacts:[],comments:[]});
    refreshSupCards(); document.querySelector('.tab[data-tab="suppliers"] .ct').textContent=D.suppliers.length;
    const i=DISCOVER.findIndex(x=>x.id===s.id); if(i>=0) DISCOVER.splice(i,1);
  }
  /* ---------- add a supplier of your own (supplier-owner.js) ----------
     Name, website, type, region, terms, first contact. While typing, a Merchsmith match shows
     "Connect instead" first; they can still add their own. Branding-only / product + branding suppliers
     go straight on to their branding prices (decorator-prices.js), which the distributor keeps for them. */
  function editAccount(s){ const A=MSSUPOWN.account(s.id), own=MSSUPOWN.isOwn(s);
    const m=modal(`<button class="fm-x" data-fx>&times;</button>
      <h3 class="fm-h">Your account with ${esc(s.name)}</h3>
      <p class="fm-sub">${own?'Your account details for this supplier.':'Your own details with this Merchsmith supplier. Only your team sees them; Merchsmith’s details stay as they are.'}</p>
      <label class="fm-f"><span>Your account number</span><input id="acNo" value="${esc(A.accountNo||'')}" placeholder="e.g. MOJ-0042"></label>
      <label class="fm-f"><span>Your payment terms</span><input id="acTerms" value="${esc(A.terms||'')}" placeholder="${esc(own?'e.g. 30 days from invoice':(s.paymentTerms&&s.paymentTerms!=='—'?'Merchsmith: '+s.paymentTerms:'e.g. 30 days from invoice'))}"></label>
      <label class="fm-f"><span>Notes for your team</span><textarea id="acNotes" rows="3" placeholder="e.g. Ask for Priya for rush jobs; minimum order £150">${esc(A.notes||'')}</textarea></label>
      <div class="ao-acts"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="acSave">Save</button></div>`);
    m.wrap.querySelector('#acSave').onclick=()=>{ MSSUPOWN.setAccount(s.id,{accountNo:m.wrap.querySelector('#acNo').value.trim(),terms:m.wrap.querySelector('#acTerms').value.trim(),notes:m.wrap.querySelector('#acNotes').value.trim()});
      m.shut(); openDrawer(supDrawer(s)); toast('Account details saved'); }; }
  function syncOwn(s){ if(!window.MSSUPOWN||!MSSUPOWN.isOwn(s)) return;
    const keep=['name','initials','domain','kind','logo','legalName','companyNo','vat','website','phone','email','about','region','paymentTerms','specialisms','contactName','contactEmail','addresses','address'];
    const patch={}; keep.forEach(k=>{ if(s[k]!==undefined) patch[k]=s[k]; }); MSSUPOWN.update(s.id,patch); }
  function openAddOwn(name){
    if(!document.getElementById('aoCss')){ const st=document.createElement('style'); st.id='aoCss'; st.textContent=`
      .ao-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px;} .ao-g2 input{width:100%;box-sizing:border-box;}
      .ao-match{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;background:#fffaeb;border:1px solid #f5d48a;border-radius:12px;padding:11px 13px;margin-bottom:12px;}
      .ao-match b{flex:1 1 100%;font-size:13.5px;} .ao-match span{flex:1 1 100%;font-size:12.5px;color:var(--ink-2);} .ao-match small{font-size:12px;color:var(--ink-3);}
      .ao-err{color:#b3261e;font-size:12.5px;font-weight:700;min-height:1em;margin:4px 0;}
      .ao-acts{display:flex;justify-content:flex-end;gap:10px;margin-top:8px;}
      .cn-diff{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--line-soft);font-size:12.5px;color:var(--ink-3);}
      .cn-difflink{border:0;background:none;padding:0;font:inherit;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);cursor:pointer;} .cn-difflink:hover{text-decoration:underline;}`; document.head.appendChild(st); }
    const OWNN=window.MSSUPOWN?MSSUPOWN.short():'your';
    const m=modal(`<button class="fm-x" data-fx>&times;</button>
      <h3 class="fm-h">Add a ${esc(OWNN)} supplier</h3>
      <p class="fm-sub">A supplier Merchsmith doesn’t have. Only your team sees them, their contacts and their prices. You add their products by hand; there’s no live feed.</p>
      <div id="aoMatch"></div>
      <label class="fm-f"><span>Company name *</span><input id="aoName" value="${esc(name||'')}" placeholder="e.g. Halden Print Ltd" autocomplete="off"></label>
      <label class="fm-f"><span>Website or email domain</span><input id="aoDom" placeholder="e.g. haldenprint.co.uk" autocomplete="off"></label>
      <div class="fm-f"><span>What they do *</span><div class="fm-seg sm" id="aoKind">${[['product','Products (blanks)'],['branding','Branding only'],['both','Products and branding']].map(([v,l],i)=>`<button type="button" data-v="${v}" class="${i===0?'on':''}">${l}</button>`).join('')}</div></div>
      <p class="fm-sub" style="margin-top:4px">Next you’ll add the rest of their details: logo, legal name, company and VAT numbers, website, phone, addresses, region, payment terms and their main contact.</p>
      <p class="ao-err" id="aoErr"></p>
      <div class="ao-acts"><button class="btn ghost" data-fx>Cancel</button><button class="btn" id="aoSave">Continue</button></div>`);
    const W=m.wrap, $=id=>W.querySelector('#'+id); let kind='product';
    W.querySelectorAll('#aoKind button').forEach(b=>b.onclick=()=>{ kind=b.dataset.v; W.querySelectorAll('#aoKind button').forEach(x=>x.classList.toggle('on',x===b)); });
    const check=()=>{ const r=matchAll($('aoName').value.trim(),$('aoDom').value.trim()), box=$('aoMatch');
      box.innerHTML=r.length?`<div class="ao-match"><b>${r[0].where==='own'?'You’ve already added':'This looks like'} ${esc(r[0].s.name)}</b><span>${r[0].where==='own'?'A '+esc(OWNN)+' supplier.':r[0].where==='ms-on'?'A Merchsmith supplier you’re already connected to.':'A Merchsmith supplier: connect to them to get their products and contacts kept up to date for you.'}</span>
        ${r[0].where==='ms-new'?`<button class="btn sm" data-aoconn="${r[0].s.id}">Connect instead</button>`:`<button class="btn sm ghost" data-aoopen="${esc(r[0].s.id)}">Open ${esc(r[0].s.name)}</button>`}<small>Or carry on below if it’s a different company.</small></div>`:'';
      const c=box.querySelector('[data-aoconn]'); if(c) c.onclick=()=>{ const s=DISCOVER.find(x=>x.id===c.dataset.aoconn); m.shut(); addPendingSupplier(s,'requested'); toast('Connection request sent to '+s.name+' — awaiting their confirmation'); };
      const o=box.querySelector('[data-aoopen]'); if(o) o.onclick=()=>{ const s=D.suppliers.find(x=>x.id===o.dataset.aoopen); m.shut(); if(s) openDrawer(supDrawer(s)); }; };
    $('aoName').oninput=check; $('aoDom').oninput=check; check(); setTimeout(()=>$('aoName').focus(),60);
    $('aoSave').onclick=()=>{ const nm=$('aoName').value.trim(); if(!nm){ $('aoErr').textContent='Add the company name'; return; }
      const dom=$('aoDom').value.trim().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/^.*@/,'').replace(/\/.*$/,'');
      const rec=window.MSSUPOWN?MSSUPOWN.add({name:nm,domain:dom||'—',kind,region:'UK'}):null;
      if(rec&&!D.suppliers.some(x=>x.id===rec.id)) D.suppliers.unshift(rec);
      const s=rec&&D.suppliers.find(x=>x.id===rec.id);
      if(s&&P&&P.hydrateContacts) P.hydrateContacts(s.id,s.contacts=s.contacts||[]);
      m.shut(); refreshSupCards(); const ct=document.querySelector('.tab[data-tab="suppliers"] .ct'); if(ct) ct.textContent=D.suppliers.length;
      if(window.MSORGTABLE&&MSORGTABLE.redraw) try{ MSORGTABLE.redraw(); }catch(e){}
      toast('“'+nm+'” added as a '+OWNN+' supplier');
      if(!s) return; _curSupId=s.id;
      const after=()=>{ syncOwn(s); refreshSupCards(); if(window.MSORGTABLE&&MSORGTABLE.redraw) try{ MSORGTABLE.redraw(); }catch(e){} openDrawer(supDrawer(s)); if(s.kind!=='product'&&window.MSDECOR) setTimeout(()=>MSDECOR.open(s),250); };
      if(P&&P.editOrg) P.editOrg(s.id,s,after,[{k:'region',label:'Region'},{k:'paymentTerms',label:'Payment terms'}],{companyNo:true,specialisms:true,kinds:SUPKINDS,orgType:'supplier'});
      else after(); };

  }
  document.addEventListener('msdecor-saved',e=>{ const s=D.suppliers.find(x=>x.id===(e.detail||{}).id); if(s&&drawer.classList.contains('open')&&_curSupId===s.id) openDrawer(supDrawer(s)); });
  function addManualSupplier(name){
    // the distributor's own supplier: saved (supplier-owner.js) and seen only by their team
    if(window.MSSUPOWN){ const rec=MSSUPOWN.add({name,kind:'product',status:'active'}); if(!D.suppliers.some(x=>x.id===rec.id)) D.suppliers.unshift(rec); }
    else { const id='sup-'+Date.now();
    D.suppliers.unshift({id,name,initials:av(name),kind:'product',domain:'',status:'pending',lead:'—',feed:'Manual catalogue (self-added)',products:0,since:'2026',address:'—',totalOrders:0,lastOrder:'—',totalSpend:'£0',paymentTerms:'—',flag:{level:'grey',note:'Self-added — manual uploads only, no live feed'},service:null,productList:[],contacts:[],comments:[]}); }
    refreshSupCards(); document.querySelector('.tab[data-tab="suppliers"] .ct').textContent=D.suppliers.length;
    toast('Supplier "'+name+'" added — upload products manually to publish them');
  }
  { const cb=document.getElementById('connectSupBtn'); if(cb) cb.onclick=openConnect; }

  // track which org a drawer is showing
  const _openDrawer=openDrawer;
  document.addEventListener('click', e=>{ const card=e.target.closest('.ocard'); if(!card) return; if(card.dataset.kind==='cust'){_curCustId=card.dataset.id;_curSupId=null;} else {_curSupId=card.dataset.id;_curCustId=null;} });
})();
