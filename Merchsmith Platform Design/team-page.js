/* team-page.js — own Team page (role-aware: customer org OR distributor org) */
(function(){
  const av = n => n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const avphoto = u => (window.MSPEOPLE ? MSPEOPLE.photo(u) : (u.photo || (window.MSAvatar ? MSAvatar.url(u.n) : null)));
  const esc = s => (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const ROLEID = (window.MSID && MSID.current && MSID.current()) || 'customer';
  const IS_DIST = ROLEID==='distributor';
  const IS_SUP = ROLEID==='supplier';

  // ---- distributor's own internal team (Mojo Promotions) ----
  const DIST_ORG = { name:'Mojo Promotions', initials:'MP', since:'2019', standingDiscount:null };
  const DIST_PERMS = {
    Admin:['Manage team &amp; settings','Approve quotes &amp; orders','Set markup &amp; discounts','Manage suppliers &amp; customers','Full financial visibility'],
    'Sales Manager':['Everything an Account Manager can do','See the team’s sales, gross profit and margin','See each Account Manager against target'],
    'Account Manager':['Own customer accounts','Build &amp; quote projects','Approve proofs','Place orders','Manage own customers'],
    Studio:['Create &amp; edit designs','Upload visuals &amp; proofs','Manage Brand Assets','Comment on projects','Ask for range changes (an Admin approves)'],
    'Production Manager':['See costs, sell prices &amp; margin on orders','Track orders &amp; production','Confirm delivery dates with suppliers','Manage stock &amp; sample requests','Chase proofs &amp; approvals'],
    Owner:['Everything an Admin can do','Change the plan &amp; payment method','Hand over ownership','Close the account (30 days’ notice)'],
    Finance:['Invoices &amp; payments','Credit limits &amp; terms (the only role that changes them)','Full financial visibility','Export billing reports']
  };
  const DIST_SHORTPERM = { Owner:['Account'], Admin:['Manage all','Approve','Finance'], 'Sales Manager':['Quote','Order','Team profit'], 'Account Manager':['Quote','Order','Accounts'], Studio:['Design','Proof'], 'Production Manager':['Production','Delivery'], Finance:['Invoices','Credit'] };


  const CUST_ORG = { name:'Citrix', initials:'CX', distributor:'mojo', since:'Mar 2024', standingDiscount:'7.5%' };
  const CUST_PERMS = {
    Admin:['Manage team &amp; members','Approve designs &amp; prices','Place orders','View all projects','Manage addresses &amp; budgets'],
    Buyer:['Approve designs &amp; prices','Place orders','View own team projects'],
    Viewer:['View projects &amp; status','Comment on proofs']
  };
  const CUST_SHORTPERM = { Admin:['Manage team','Approve','Order'], Buyer:['Approve','Order'], Viewer:['View only'] };


  // ONE source of people: seeds live in org-data.js (shared with Organisations + Admin)
  const OD = window.ORG_DATA || {customers:[],suppliers:[]};
  const DIST_TEAMS = OD.mojoTeams || [];
  const CUST_TEAMS = ((OD.customers||[]).find(c=>c.id==='citrix')||{teams:[]}).teams;
  // supplier's own people (their contact list, one group) — same seed the distributor sees
  const SUP_REC = (OD.suppliers||[]).find(x=>x.id==='bagworks') || {name:'BagWorks UK',initials:'BW',since:'2022',contacts:[]};
  const SUP_ORG = { name:SUP_REC.name, initials:SUP_REC.initials, since:SUP_REC.since };
  // supplier roles (Dec 2026): the same three roles and wording as supplier onboarding (sup-onboarding.js) and people.js
  const SUP_PERMS = { Admin:['Company profile, address and logo','Invite people and change their roles','Your product feed and product range','Everything a Contact does'],
    'Product Range':['Your product feed (API or CSV) and imports','Add and edit products, prices, stock and images','See which distributors carry your products'],
    Contact:['Enquiries and quote requests','Purchase orders, dispatch and delivery','Artwork and proofs','Invoices and remittances'] };
  const SUP_SHORTPERM = { Admin:['Manage all'], 'Product Range':['Products','Feed'], Contact:['Enquiries','Orders'] };
  const SUP_TEAMS = [{ name:'Contacts', users:(SUP_REC.contacts=SUP_REC.contacts||[]) }];
  // active dataset by viewer role
  const ORG = IS_DIST ? DIST_ORG : IS_SUP ? SUP_ORG : CUST_ORG;
  const PERMS = IS_DIST ? DIST_PERMS : IS_SUP ? SUP_PERMS : CUST_PERMS;
  const SHORTPERM = IS_DIST ? DIST_SHORTPERM : IS_SUP ? SUP_SHORTPERM : CUST_SHORTPERM;
  const ORGKEY = IS_DIST ? 'mojo' : IS_SUP ? 'bagworks' : 'citrix';
  const TEAMS = IS_DIST ? DIST_TEAMS : IS_SUP ? SUP_TEAMS : CUST_TEAMS;
  const ORGTYPE = IS_DIST ? 'distributor' : IS_SUP ? 'supplier' : 'customer';
  if(window.MSPEOPLE){ MSPEOPLE.hydrate(ORGKEY,TEAMS); MSPEOPLE.hydrateOrg(ORGKEY,ORG); }
  // suppliers (Dec 2026): approvals and spend are customer measures, so a supplier's people show the work they do for distributors
  const STATKEYS = IS_DIST ? [['accounts','Accounts'],['projects','Projects'],['quotes','Quotes'],['won','Won']] : IS_SUP ? [['enq','Enquiries answered'],['resp','Avg response'],['proofs','Proofs uploaded'],['shipped','Orders dispatched']] : [['projects','Projects'],['approvals','Approvals'],['orders','Orders'],['spend','Spend']];
  // supplier figures: enquiries and response time from their answers (sup-work.js); proofs and dispatches are demo figures until order steps record the person
  function supStats(u){ const h=[...String(u.n||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7), out={proofs:4+h%14,shipped:6+(h>>4)%22};
    let A=[]; try{ A=window.MSSUPENQ?MSSUPENQ.list({supplier:MSSUPENQ.me()}).filter(e=>e.reply&&e.reply.by===u.n&&!e.reply.declined):[]; }catch(e){}
    const hrs=A.map(e=>(new Date(e.reply.at)-new Date(e.at))/36e5).filter(x=>x>=0);
    out.enq=A.length||3+h%9; const avg=hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:2+h%20; out.resp=avg<1?'<1h':avg<48?Math.round(avg)+'h':Math.round(avg/24)+'d';
    return out; }
  const ROLE_OPTS = window.MSPEOPLE ? MSPEOPLE.ROLES[ORGTYPE] : ['Admin'];

  const allUsers = ()=>TEAMS.flatMap(t=>t.users);
  // every role someone holds (the Owner flag counts as Owner + Admin) — people.js rolesOf
  const rolesOf = u => window.MSPEOPLE&&MSPEOPLE.rolesOf ? MSPEOPLE.rolesOf(u) : [u.role];
  const roleLabel = u => rolesOf(u).filter(r=>!(r==='Admin'&&u.owner&&!(u.roles||[u.role]).includes('Admin'))).join(' + ');
  const permsOf = (u,M) => [...new Set(rolesOf(u).flatMap(r=>M[r]||[]))];
  const toast=(()=>{ const el=document.getElementById('toast'); let t; return m=>{ el.textContent=m; el.classList.add('on'); clearTimeout(t); t=setTimeout(()=>el.classList.remove('on'),2200); }; })();

  function stats(){
    document.getElementById('stMembers').textContent=allUsers().length;
    document.getElementById('stTeams').textContent=TEAMS.length;
    document.getElementById('stPending').textContent=allUsers().filter(u=>u.status==='invited').length;
    document.getElementById('orgInit').textContent=ORG.initials;
    document.getElementById('orgName').innerHTML=esc(ORG.name);
    // only customers are housed under a distributor; suppliers and distributors are their own organisations
    { const h=document.getElementById('orgHouse'); if(h) h.hidden=IS_DIST||IS_SUP; }
    document.getElementById('orgMeta').textContent=`${ORGTYPE.charAt(0).toUpperCase()+ORGTYPE.slice(1)} since ${ORG.since} · ${allUsers().filter(u=>u.status!=='deactivated').length} active · ${allUsers().length} total`;
    var title=document.querySelector('h1.ptitle'); if(title) title.textContent = IS_DIST ? 'Your Team' : 'Your Team';
    var crumb=document.querySelector('.crumbband .crumb-org'); if(crumb) crumb.textContent=ORG.name;
    var ps=document.querySelector('.psub'); if(ps && IS_DIST) ps.textContent='Manage your colleagues — account managers, studio designers and admins — and the teams they work in.';
  }

  function urow(u,ti){
    const _ph=avphoto(u); const avi = _ph?`<img src="${_ph}" alt="${esc(u.n)}">`:av(u.n);
    const perms=permsOf(u,SHORTPERM).slice(0,4).map(p=>`<span class="permchip">${p}</span>`).join('');
    return `<div class="urow ${u.status==='deactivated'?'u-deact':''}" data-t="${ti}" data-n="${esc(u.n)}"><span class="av">${avi}</span>
      <div class="ui"><b>${esc(u.n)}</b><span>${esc(u.title)} · ${u.email?esc(u.email):'no email'}</span></div>
      <span class="rolechip">${esc(roleLabel(u))}</span>
      <div class="perm">${perms}</div>
      <span class="um ${u.status==='invited'?'inv':''}">${u.status==='deactivated'?'<span class="st-deact">Deactivated</span>':u.status==='invited'?'Invited':esc(u.last)}</span></div>`;
  }
  let FR='', FS='';
  function render(filter){
    if(filter!==undefined) render._q=filter;
    const f=(render._q||'').toLowerCase();
    const pass=u=>(!FR||rolesOf(u).includes(FR))&&(!FS||(FS==='active'?(u.status!=='invited'&&u.status!=='deactivated'):u.status===FS));
    const aaw=window.MSADMINACC&&!IS_DIST&&!IS_SUP?MSADMINACC.warnHTML(ORG,TEAMS,{self:true,action:canManageTeam()?'<button class="btn ghost sm" data-addadmin>Add a second Admin</button>':''}):'';
    document.getElementById('teams').innerHTML = aaw + TEAMS.map((t,ti)=>{
      const users=t.users.filter(u=>pass(u)&&(!f || u.n.toLowerCase().includes(f) || (u.title||'').toLowerCase().includes(f) || (u.email||'').toLowerCase().includes(f)));
      if((f||FR||FS) && !users.length) return '';
      return `<div class="teamblock">
        <div class="tb-head"><span class="tname">${esc(t.name)}</span><span class="tcount">${t.users.length} ${t.users.length===1?'member':'members'}</span>
          <span class="right"><button class="btn ghost sm" data-addto="${ti}"><svg class="icn" style="width:14px;height:14px"><use href="#t-plus"/></svg>Add</button></span></div>
        ${users.length?users.map(u=>urow(u,ti)).join(''):`<div class="tm-empty">No one in ${esc(t.name)} yet${canManageTeam()?' — use Add to invite someone':''}.</div>`}
      </div>`;
    }).join('') || '<div class="teams-none">No one matches those filters.</div>';
    stats();
    if(IS_DIST&&window.MSPEOPLE) MSPEOPLE.recordSeats(ORGKEY,TEAMS);
  }

  /* drawer */
  const scrim=document.getElementById('scrim'), drawer=document.getElementById('drawer');
  function close(){ scrim.classList.remove('open'); drawer.classList.remove('open'); document.body.style.overflow=''; }
  scrim.onclick=close;
  const when=iso=>{ const d=new Date(iso), m=(Date.now()-d)/60000; return m<1?'Just now':m<60?Math.round(m)+'m ago':m<1440?Math.round(m/60)+'h ago':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  // recorded history only — no invented activity
  function fakeActivity(u){
    const L=window.MSPEOPLE?MSPEOPLE.activity(ORGKEY,u):[];
    const out=L.map(e=>({t:(MSPEOPLE.LBL[e.action]||e.action)+(e.detail?' — '+e.detail:''),d:when(e.at)+' · by '+e.actor}));
    if(u.joined&&u.joined!=='—') out.push({t:'Joined '+ORG.name,d:u.joined});
    return out.length?out:[{t:'No recorded activity yet',d:'Changes made from now on appear here'}];
  }
  function openProfile(ti,name){
    const u=TEAMS[ti].users.find(x=>x.n===name); if(!u) return;
    const avi=avphoto(u)?`<img src="${avphoto(u)}" alt="${esc(u.n)}">`:av(u.n);
    const perms=permsOf(u,PERMS).map(p=>`<li>${p}</li>`).join('');
    const acts=fakeActivity(u).map(a=>`<div class="actrowp"><div class="dot"></div><div><b>${a.t}</b><span>${a.d}</span></div></div>`).join('');
    const st=IS_SUP?Object.assign(supStats(u),u.stats||{}):(u.stats||{});
    const dot=on=>`<span class="secdot ${on?'on':'off'}">${on?'On':'Off'}</span>`;
    const statsStrip = u.status==='invited' ? '' : `<div class="prof-stats">
        ${STATKEYS.map(([k,l])=>`<div class="ps"><b>${esc(String(st[k]!=null?st[k]:'—'))}</b><span>${l}</span></div>`).join('')}
      </div>`;
    drawer.innerHTML=`<div class="dwr-head"><span class="av">${avi}</span>
      <div><h2 style="font-family:var(--serif);font-weight:500;font-size:22px;margin:0">${esc(u.n)}</h2>
      <div style="font-size:13px;color:var(--text-soft)">${esc(u.title)} · <span class="rolechip" style="vertical-align:1px">${esc(roleLabel(u))}</span></div></div>
      <button class="dwr-x" data-x>×</button></div>
      <div class="dwr-body">
        <div class="prof-status ${u.status==='invited'?'inv':'act'}">${u.status==='invited'?'Invitation pending':'Active · last seen '+esc(u.last)}</div>
        ${statsStrip}
        <div class="dwr-sec"><h4>Contact</h4><div class="kv">
          <span class="k">Team</span><span class="v">${esc(TEAMS[ti].name)}</span>
          <span class="k">Site</span><span class="v">${esc(u.site||'—')}</span>
          <span class="k">Member since</span><span class="v">${esc(u.joined||'—')}</span>
          <span class="k">Email</span><span class="v">${u.email?`<a href="mailto:${esc(u.email)}" style="color:var(--periwinkle-deep);font-weight:600">${esc(u.email)}</a>`:'—'}</span>
          <span class="k">Telephone</span><span class="v">${u.tel?esc(u.tel):'—'}</span>
        </div></div>
        <div class="dwr-sec"><h4>Permissions · ${esc(roleLabel(u))}</h4><ul class="permlist">${perms}</ul></div>
        ${IS_DIST?ownerSec(u):''}
        ${IS_DIST&&window.MSERASE?eraseSec(u):''}
        <div class="dwr-sec"><h4>Access &amp; security</h4><div class="kv">
          <span class="k">Two-factor auth</span><span class="v">${dot(u.twofa)}</span>
          <span class="k">Single sign-on</span><span class="v">${dot(u.sso)}</span>
          <span class="k">Status</span><span class="v">${u.status==='invited'?'Invited — not yet accepted':'Verified'}</span>
        </div></div>
        ${IS_DIST||IS_SUP?'':`<div class="dwr-sec"><h4>Ordering defaults</h4><div class="kv">
          <span class="k">Cost centre</span><span class="v">${esc(u.costCentre||'—')}</span>
          <span class="k">Default delivery</span><span class="v">${esc(u.defaultAddress||'—')}</span>
        </div></div>`}
        <div class="dwr-sec"><h4>Notifications</h4><div class="notif-row">
          <span class="notifchip ${u.notify&&u.notify.email?'on':''}">Email</span>
          <span class="notifchip ${u.notify&&u.notify.sms?'on':''}">SMS</span>
          <span class="notifchip ${u.notify&&u.notify.weekly?'on':''}">Weekly digest</span>
        </div></div>
        ${window.MSNOTES?`<div class="dwr-sec" data-entkey="user:${esc(ORGKEY)}:${esc((String(u.email||'').trim().toLowerCase()||String(u.n||'').trim().toLowerCase()))}">${MSNOTES.panelHTML('user:'+ORGKEY+':'+(String(u.email||'').trim().toLowerCase()||String(u.n||'').trim().toLowerCase()))}</div>`:`<div class="dwr-sec"><h4>Recent activity</h4><div class="acts">${acts}</div></div>`}
        <div class="prof-foot">
          ${canEditU(u)?'<button class="btn ghost sm" data-edit>Edit member</button>':''}
          ${canEditU(u)&&!isSelf(u)?(u.status==='invited'?'<button class="btn ghost sm" data-resend>Resend invite</button>'
            :u.status==='deactivated'?'<button class="btn ghost sm" data-react>Reactivate</button>'
            :'<button class="btn ghost sm danger" data-deact>Deactivate</button>'):''}
          ${IS_DIST&&window.MSID&&MSID.signInAs&&!u.erased&&u.status!=='deactivated'&&!isSelf(u)?`<button class="btn ghost sm" data-signas title="Prototype: see the platform as this person, with their roles">Prototype: sign in as ${esc(u.n.split(' ')[0])}</button>`:''}
        </div>
      </div>`;
    if(window.MSNOTES) drawer.querySelectorAll('[data-entkey]').forEach(h=>MSNOTES.wire(h,h.dataset.entkey));
    drawer.querySelectorAll('[data-x]').forEach(b=>b.onclick=close);
    const ed=drawer.querySelector('[data-edit]'); if(ed) ed.onclick=()=>editMember(ti,u);
    const sa=drawer.querySelector('[data-signas]'); if(sa) sa.onclick=()=>{ MSID.signInAs(u.n===MSID.all.distributor.who?null:Object.assign({},u,{roles:rolesOf(Object.assign({},u,{owner:false}))})); location.href='Merchsmith Home.html'; };
    wireOwner(drawer,ti,u);
    const er=drawer.querySelector('[data-erase]'); if(er) er.onclick=()=>MSERASE.request({kind:'team',org:ORGKEY,orgName:ORG.name,ukey:MSPEOPLE.ukey(u),n:u.n,email:u.email||''},()=>openProfile(ti,u.n));
    const de=drawer.querySelector('[data-deact]'); if(de) de.onclick=()=>{ if(!guardLastAdmin(u)) return; if(u.owner){ toast('Hand over ownership before deactivating the Owner'); return; }
      if(!confirm('Deactivate '+u.n+'?\n\nTheir history is kept and the seat is freed. You can reactivate them later.')) return;
      MSPEOPLE.setStatus(ORGKEY,u,'deactivated'); close(); render(); toast(u.n+' deactivated'); };
    const re=drawer.querySelector('[data-react]'); if(re) re.onclick=()=>{ MSPEOPLE.setStatus(ORGKEY,u,'active'); openProfile(ti,u.n); render(); toast(u.n+' reactivated'); };
    const rs=drawer.querySelector('[data-resend]'); if(rs) rs.onclick=()=>toast('Invite resent to '+(u.email||u.n));
    scrim.classList.add('open'); drawer.classList.add('open'); document.body.style.overflow='hidden';
  }

  /* Owner: one per organisation; hand-over needs the new Owner to accept (Nov 2026) */
  const OKEY='ms-owner-v1';
  const ownDb=()=>{ try{ return JSON.parse(localStorage.getItem(OKEY)||'null')||{}; }catch(e){ return {}; } };
  const ownPut=o=>{ try{ localStorage.setItem(OKEY,JSON.stringify(o)); }catch(e){} };
  const fdate=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const ownerNow=()=>allUsers().find(x=>x.owner&&x.status!=='deactivated');
  function ownerSec(u){ const H=ownDb()[ORGKEY], owner=ownerNow(), viewerOwner=window.MSPEOPLE&&MSPEOPLE.can('handOver');
    if(u.owner) return `<div class="dwr-sec"><h4>Owner</h4><p class="own-p">${esc(u.n.split(' ')[0])} holds ${esc(ORG.name)}’s contract with Merchsmith. Only the Owner can change the plan and payment method, hand over ownership or close the account.</p>${H&&H.status==='pending'?`<p class="own-p">Handing over to <b>${esc(H.to)}</b>: waiting for them to accept (asked ${esc(fdate(H.at))}). ${viewerOwner?'<button class="btn ghost sm" data-owncancel>Cancel hand-over</button>':''}</p>`:''}</div>`;
    if(H&&H.status==='pending'&&H.to===u.n) return `<div class="dwr-sec"><h4>Ownership</h4><p class="own-p">${esc(H.by)} has asked ${esc(u.n.split(' ')[0])} to become the Owner. Nothing changes until they accept.</p><div class="own-a">${isSelf(u)?'<button class="btn sm" data-ownaccept>Accept ownership</button>':'<button class="btn ghost sm" data-ownaccept title="Prototype only">Prototype: accept as '+esc(u.n.split(' ')[0])+'</button>'}${viewerOwner?'<button class="btn ghost sm" data-owncancel>Cancel hand-over</button>':''}</div></div>`;
    if(viewerOwner&&owner&&u!==owner&&u.status==='active'&&rolesOf(u).includes('Admin')&&!(H&&H.status==='pending')) return `<div class="dwr-sec"><h4>Ownership</h4><p class="own-p">You can hand ownership of ${esc(ORG.name)} to ${esc(u.n.split(' ')[0])}. They have to accept, and you stay an Admin.</p><button class="btn ghost sm" data-ownhand>Hand over ownership</button></div>`;
    return ''; }
  function wireOwner(dr,ti,u){ const o=ownDb();
    const h=dr.querySelector('[data-ownhand]'); if(h) h.onclick=()=>{ o[ORGKEY]={to:u.n,by:(ownerNow()||{}).n||'',at:new Date().toISOString(),status:'pending'}; ownPut(o); MSPEOPLE.log(ORGKEY,u,'ownerAsked','by '+o[ORGKEY].by); openProfile(ti,u.n); toast('Sent to '+u.n+' to accept'); };
    const c=dr.querySelector('[data-owncancel]'); if(c) c.onclick=()=>{ const H=o[ORGKEY]; if(!H) return; H.status='cancelled'; ownPut(o); openProfile(ti,u.n); toast('Hand-over cancelled'); };
    const a=dr.querySelector('[data-ownaccept]'); if(a) a.onclick=()=>{ const H=o[ORGKEY], old=ownerNow(); if(!H) return;
      if(old){ MSPEOPLE.saveUser(ORGKEY,old,{owner:false,roles:rolesOf(Object.assign({},old,{owner:false})).includes('Admin')?rolesOf(Object.assign({},old,{owner:false})):['Admin'].concat(rolesOf(Object.assign({},old,{owner:false})))}); }
      MSPEOPLE.saveUser(ORGKEY,u,{owner:true}); H.status='done'; H.doneAt=new Date().toISOString(); ownPut(o);
      MSPEOPLE.log(ORGKEY,u,'ownerChanged',(old?old.n+' → ':'')+u.n); openProfile(ti,u.n); render(); toast(u.n+' is now the Owner'); }; }
  function eraseSec(u){ const it=MSERASE.forKey(ORGKEY,MSPEOPLE.ukey(u)); if(it) return `<div class="dwr-sec"><h4>Personal data</h4>${MSERASE.statusHTML(it)}</div>`;
    if(isSelf(u)||u.owner||!(window.MSPEOPLE&&MSPEOPLE.can('erasure'))) return '';
    return `<div class="dwr-sec"><h4>Personal data</h4><p class="own-p">If ${esc(u.n.split(' ')[0])} asks for their personal data to be erased, raise a request. Merchsmith carries it out after a ${MSERASE.HOLD_DAYS}-day hold; their work stays, shown as “Erased person”.</p><button class="btn ghost sm" data-erase>Request erasure</button></div>`; }
  { const st=document.createElement('style'); st.textContent='.own-p{font-size:13px;color:var(--ink-2);line-height:1.5;margin:0 0 8px;} .own-a{display:flex;gap:8px;flex-wrap:wrap;}'; document.head.appendChild(st); }

  /* permissions + editing (shared store / editors in people.js) */
  const KIND = 'team';
  const isSelf = u => window.MSPEOPLE && MSPEOPLE.viewer().name && u.n.toLowerCase()===MSPEOPLE.viewer().name.toLowerCase();
  const canEditU = u => !window.MSPEOPLE || MSPEOPLE.canEdit(KIND,u);
  const canManageTeam = () => !window.MSPEOPLE || MSPEOPLE.canManage(KIND);
  // never leave an organisation without an active admin
  function guardLastAdmin(u){ if(!rolesOf(u).includes('Admin')) return true;
    const admins=allUsers().filter(x=>rolesOf(x).includes('Admin')&&x.status!=='deactivated');
    if(admins.length<=1){ toast('Make someone else an Admin first — every organisation needs one'); return false; } return true; }
  function editMember(ti,u){
    const self=isSelf(u), adminEditing=MSPEOPLE.canManage(KIND);
    MSPEOPLE.userForm({ title:self?'Edit your details':'Edit '+u.n, user:u, kind:KIND, orgType:ORGTYPE, orgKey:ORGKEY,
      teamNames:TEAMS.map(t=>t.name), team:TEAMS[ti].name, peers:allUsers(), lockRole:self&&!adminEditing, self,
      onSave:f=>{ if(f.roles&&!f.roles.includes('Admin')&&rolesOf(Object.assign({},u,{owner:false})).includes('Admin')&&!u.owner&&!guardLastAdmin(u)){ delete f.roles; delete f.role; }
        else if(f.role&&!f.roles&&f.role!=='Admin'&&u.role==='Admin'&&!guardLastAdmin(u)) delete f.role;
        const from=TEAMS[ti]; MSPEOPLE.saveUser(ORGKEY,u,f);
        if(f.team&&f.team!==from.name){ MSPEOPLE.log(ORGKEY,u,'team',from.name+' → '+f.team); from.users.splice(from.users.indexOf(u),1); TEAMS.find(t=>t.name===f.team).users.push(u); }
        close(); render(); },
      onStatus:to=>{ if(to==='deactivated'&&u.owner){ toast('Hand over ownership before deactivating the Owner'); return; } if(to==='deactivated'&&!guardLastAdmin(u)) return; MSPEOPLE.setStatus(ORGKEY,u,to); close(); render(); },
      onResend:()=>{} });
  }

  /* invite form */
  function inviteForm(ti){
    if(!canManageTeam()){ toast('Only an Admin can invite people'); return; }
    const seats=IS_DIST&&window.MSPEOPLE?MSPEOPLE.seatsUsed(TEAMS):null;
    MSPEOPLE.userForm({ title:'Invite team member', kind:KIND, orgType:ORGTYPE,
      teamNames:TEAMS.map(t=>t.name), team:TEAMS[ti||0].name, peers:allUsers(),
      seatNote:seats!=null?'You are using '+seats+' seat'+(seats===1?'':'s')+' today.':'',
      onSave:f=>{ const t=TEAMS.find(x=>x.name===f.team)||TEAMS[0];
        t.users.push(MSPEOPLE.addUser(ORGKEY,t.name,Object.assign({title:f.title||f.role},f))); render(); } });
  }

  document.getElementById('teams').addEventListener('click',e=>{
    const add=e.target.closest('[data-addto]'); if(add){ inviteForm(+add.dataset.addto); return; }
    if(e.target.closest('[data-addadmin]')){ inviteForm(0); return; }
    const row=e.target.closest('.urow'); if(row){ if(e.target.closest('a')) return; openProfile(+row.dataset.t, row.dataset.n); }
  });
  document.getElementById('inviteBtn').onclick=()=>inviteForm(0);
  document.getElementById('addTeamBtn').onclick=()=>{ if(!canManageTeam()){ toast('Only an Admin can manage teams'); return; }
    MSPEOPLE.manageTeams(ORGKEY,TEAMS,render,'Team'); };
  { const b=document.getElementById('addTeamBtn'); if(b&&/Add team/i.test(b.textContent)) b.lastChild.textContent=' Manage teams'; }
  if(!canManageTeam()){ ['inviteBtn','addTeamBtn'].forEach(id=>{ const b=document.getElementById(id); if(b) b.hidden=true; }); }
  document.getElementById('search').addEventListener('input',e=>render(e.target.value));
  // role + status filters beside the search
  { const tb=document.getElementById('search').closest('.toolbar')||document.getElementById('search').parentNode.parentNode;
    const mk=(id,opts)=>{ const sel=document.createElement('select'); sel.id=id; sel.className='tm-filter';
      sel.innerHTML=opts.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join(''); return sel; };
    const r=mk('fRole',[['','All roles'],...ROLE_OPTS.map(x=>[x,x])]);
    const st=mk('fStatus',[['','All statuses'],['active','Active'],['invited','Invited'],['deactivated','Deactivated']]);
    const anchorEl=document.getElementById('addTeamBtn'); tb.insertBefore(r,anchorEl); tb.insertBefore(st,anchorEl);
    r.onchange=()=>{ FR=r.value; render(); }; st.onchange=()=>{ FS=st.value; render(); };
    const nm=document.getElementById('teams');
    const css=document.createElement('style'); css.textContent='.tm-filter{font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);background:#fff;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 12px;cursor:pointer;}.tm-filter:focus{outline:0;border-color:var(--periwinkle);}.tm-empty{font-size:13px;color:var(--ink-3);padding:14px 18px;}.teams-none{font-size:14px;color:var(--ink-3);padding:26px;text-align:center;background:#fff;border:1px dashed var(--line-soft);border-radius:14px;}';
    document.head.appendChild(css); }

  render();
})();
