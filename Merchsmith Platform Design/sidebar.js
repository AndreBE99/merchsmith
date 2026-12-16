/* ============================================================
   Merchsmith — shared left navigation: permanent icon rail
   with hover flyouts (replaces the collapsible sidebar).

   The rail never changes width, so page content never reflows.
   Every section opens a panel on hover/focus — including
   single-destination ones — so the interaction never varies.
   Clicking the icon itself goes straight to the section's main page.

   Include on any page:  <script src="sidebar.js"></script>
   ============================================================ */
/* ms-nav-carry: the design editor drops the #… (and ?…) part of a link when it opens another page, so a menu link like
   "Distributor Settings.html#tab=markup" landed on the default tab. The menu stores the link's hash/query as it is
   clicked; the page it opens puts them back here, before the page's own scripts read them. */
(function(){ const K='ms-nav-carry', file=decodeURIComponent(location.pathname.split('/').pop());
  let c=null; try{ c=JSON.parse(localStorage.getItem(K)||'null'); }catch(e){}
  if(!c) return; if(Date.now()-c.at>20000){ try{ localStorage.removeItem(K); }catch(e){} return; }
  if(c.file!==file) return;
  try{ localStorage.removeItem(K); }catch(e){}
  const q=location.search||c.search||'';
  // a page that already set its own hash on load (e.g. Finance adds #tab=billing) keeps it, with the link's part added
  const had=!!location.hash, h=!c.hash||location.hash.includes(c.hash)?location.hash:(had?location.hash+'&'+c.hash:'#'+c.hash);
  if(q!==location.search||h!==location.hash){ history.replaceState(null,'',location.pathname+q+h);
    if(had) window.addEventListener('load',()=>{ try{ window.dispatchEvent(new HashChangeEvent('hashchange')); }catch(e){} }); } })();
(function(){
  if(window.__msSidebar) return; window.__msSidebar = true;

  // ---- icons ----
  const I = {
    dash:'<path d="M4 20h16M7 20v-6M12 20V9M17 20v-10"/>',
    tree:'<g transform="translate(1.5 1.5) scale(.1167) translate(-75 -75)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M170.8 253.0C175.6 250.0 176.3 247.2 175.3 234.8L174.5 224.0L192.0 224.0C204.0 223.9 210.7 223.5 213.3 222.6C222.9 219.1 228.6 210.9 228.4 200.5C228.4 195.1 226.2 189.1 207.1 141.5C195.4 112.3 184.8 86.8 183.5 84.8C182.1 82.8 178.9 79.8 176.3 78.3C172.3 76.0 170.4 75.5 165.0 75.5C160.8 75.6 157.4 76.2 155.3 77.3C147.3 81.6 146.6 82.9 123.5 140.2C103.7 189.3 101.6 195.1 101.6 200.5C101.5 210.9 107.1 219.1 116.7 222.6C119.3 223.5 126.1 223.9 138.3 224.0C154.8 224.0 156.1 224.1 155.6 225.8C155.4 226.7 154.8 231.6 154.5 236.6C153.9 244.0 154.1 246.3 155.4 248.8C158.5 254.7 165.0 256.5 170.8 253.0ZM119.6 204.8C118.7 203.6 118.0 201.7 118.0 200.7C118.0 197.6 159.9 94.6 161.7 93.2C164.4 91.3 167.8 91.8 169.5 94.4C171.8 97.8 212.0 198.6 212.0 200.8C212.0 201.8 211.3 203.6 210.4 204.8C208.9 206.9 208.4 207.0 191.0 207.0L173.1 207.0L172.6 203.8C172.3 202.0 171.3 193.3 170.5 184.5C168.7 167.2 166.2 148.9 165.5 148.1C165.2 147.9 164.8 147.9 164.6 148.1C163.9 148.8 161.2 168.5 159.5 186.0C158.6 195.1 157.6 203.5 157.4 204.8C157.0 207.0 156.8 207.0 139.0 207.0C121.6 207.0 121.1 206.9 119.6 204.8Z"/></g>',   // Evermerch symbol
    merch:'<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9"/>',
    store:'<path d="M4 9.5 5.5 5h13L20 9.5M4 9.5h16M4 9.5v10.5h16V9.5M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M9 20v-5h4v5"/>',
    brand:'<path d="M14.5 5.5l4 4M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/>',
    gear:'<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    doc:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 16.5h6"/>',
    org:'<path d="M4 21V6l6-2.5V21M10 21V8.5L20 6v15M4 21h17M8 8H6m4 0H8m-2 3.5H6m4 0H8M6 15h2m6-4.5h2m-2 4h2"/>',
    tag:'<path d="M3 12.8V4h8.8l8.7 8.7a1.9 1.9 0 0 1 0 2.7l-6.1 6.1a1.9 1.9 0 0 1-2.7 0zM7.5 7.5v.01"/>',
    orders:'<path d="M7 3h10l1 4H6zM6 7h12v13H6zM9.5 11h5M9.5 15h3"/>',
    chat:'<path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 6a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/>',
    truck:'<path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7M7 18.5a1.5 1.5 0 1 0 0-.01M17 18.5a1.5 1.5 0 1 0 0-.01"/>',
    user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    layout:'<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M9 9v11"/>',
    card:'<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    lead:'<path d="M4 13l2.5-7.5A2 2 0 0 1 8.4 4h7.2a2 2 0 0 1 1.9 1.5L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h4.5l1.5 2.5h4l1.5-2.5H20"/>',
    cal:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2"/>'
  };

  const path = decodeURIComponent(location.pathname);
  const P = re => re.test(path);
  const ROLE = (window.MSID ? MSID.current() : 'distributor');

  // Projects flyout: up to 6 most recently active projects (live project data when the page has it loaded)
  const PROJ_PAGE='Merchsmith Project - Autumn Giveaways.html';
  function recentProjects(role){
    let list=null;
    try{
      if(role==='distributor'&&window.DPROJ) list=DPROJ.all().filter(DPROJ.open).sort((a,b)=>b.last-a.last).map(p=>p.name);
      else if(role==='customer'&&Array.isArray(window.PROJECTS)) list=PROJECTS.filter(p=>!p.delivered).sort((a,b)=>b.ts-a.ts).map(p=>p.name);
    }catch(e){ list=null; }
    if(!list||!list.length) list=role==='distributor'
      ? ['Festival Season Merch','Client Gifting Q3','Autumn Giveaways','Store Launch Kit','Summer Event 2026','AGM Delegate Packs']
      : ['Summer Event 2026','Autumn Giveaways','2026 Charity Expo','Staff Gifts','VIP Gifts'];
    return list.slice(0,6).map(n=>[n,n==='Autumn Giveaways'?PROJ_PAGE:PROJ_PAGE+'?project='+encodeURIComponent(n)]);
  }

  const CAL_ME={admin:'morgan',distributor:'jess',customer:'sara',supplier:'tomr'}[ROLE]||'jess';
  const J=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
  const enc=encodeURIComponent;
  const DO=sel=>'ms-do='+enc(sel);   // deep link: click/focus an element once the page has drawn it (handled at the bottom of this file)
  const wk=d=>d.toLocaleDateString('en-GB',{weekday:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const ago=d=>{ const m=Math.round((Date.now()-d)/6e4); return m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':m<2880?'Yesterday':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}); };

  function calPending(){ try{ const o=J('ms-cal-v1'); if(!o) return 0; const now=new Date();
    return o.events.filter(e=>!e.cancelled&&new Date(e.end)>now&&((e.attendees||[]).some(a=>a.id===CAL_ME&&a.status==='pending')||(e.organiser===CAL_ME&&(e.attendees||[]).some(a=>a.status==='proposed')))).length; }catch(e){ return 0; } }
  function callsLog(){ const o=J('ms-calls-v1'); return (o&&o.log&&o.log[CAL_ME])||[]; }
  function callsUnseen(){ return callsLog().filter(e=>!e.seen&&(e.outcome==='missed'||e.outcome==='voicemail')).length; }
  function chatUnread(){ try{ return window.MSChat?MSChat.unread():0; }catch(e){ return 0; } }

  // ---- live lists for the panels (worked out each time a panel opens) ----
  // Chats: up to 6 conversations, unread first, then most recent
  function recentChats(q){ const f='Merchsmith Chats.html'+(q||''); try{ const M=window.MSChat; if(!M) return [];
    return M.convs().map(c=>({c,u:M.unreadOf(c)||0,t:M.lastAt(c)||0})).sort((a,b)=>(b.u>0)-(a.u>0)||b.t-a.t).slice(0,6)
      .map(x=>[M.titleOf(x.c),f+'#conv='+x.c.id,x.u||'',x.t?M.when(x.t):'']); }catch(e){ return []; } }
  // Calendar: my next 3 meetings
  function nextEvents(f){ const o=J('ms-cal-v1'); if(!o||!o.events) return []; const now=new Date();
    return o.events.filter(e=>!e.cancelled&&!e.repeat&&new Date(e.start)>now&&(e.organiser===CAL_ME||(e.attendees||[]).some(a=>a.id===CAL_ME&&a.status!=='declined')))
      .sort((a,b)=>new Date(a.start)-new Date(b.start)).slice(0,3).map(e=>[e.title,f+'#tab=cal','',wk(new Date(e.start))]); }
  // Calls: up to 5, missed / voicemail not yet seen first
  function recentCalls(f){ const OUT={missed:'Missed',voicemail:'Voicemail'};
    return callsLog().slice().sort((a,b)=>(!b.seen&&!!OUT[b.outcome])-(!a.seen&&!!OUT[a.outcome])||new Date(b.start)-new Date(a.start)).slice(0,5)
      .map(e=>[e.name||e.number,f+(e.outcome==='voicemail'?'#tab=voicemail':'#tab=history'),!e.seen&&OUT[e.outcome]||'',ago(new Date(e.start))]); }
  // Orders: up to 6 most recently placed (a customer sees only their own)
  function ordersList(){ const O=J('ms-orders'); if(!Array.isArray(O)) return [];
    const mine=ROLE==='customer'?O.filter(o=>o.customer==='citrix'||o.customerName==='Citrix'):O;
    return mine.filter(o=>o.status!=='cancelled').map(o=>({o,t:Date.parse(o.placed)||0})).sort((a,b)=>b.t-a.t).map(x=>x.o); }
  const recentOrders=()=>ordersList().slice(0,6).map(o=>[o.ref||o.id,'Merchsmith Orders.html#order='+o.id,'',ROLE==='customer'?(o.project||''):(o.customerName||'')]);
  // Organisations: the customers who ordered most recently
  function recentCustomers(){ const seen=[]; ordersList().forEach(o=>{ if(o.customerName&&!seen.includes(o.customerName)) seen.push(o.customerName); });
    if(!seen.length) seen.push('Northwind Ltd','Volt Studios','Fernlea Farm Foods','Brightpath Learning','Meridian Capital','Citrix');
    return seen.slice(0,5).map(n=>[n,'Merchsmith Organisations.html#tab=customers']); }
  // Orders quick filters: the Orders page's own filter chips
  const ORD='Merchsmith Orders.html';
  // Orders page tabs (order-page.js; "All Orders →" already leads the panel): Stats for everyone, plus the two targets tabs for distributors
  const orderViews=dist=>()=>[['Stats',ORD+'#stats']].concat(dist?[['Company targets',ORD+'#company'],['Team targets',ORD+'#targets']]:[]);
  // Organisations › Stats: only for the roles org-stats.js lets in (not Studio)
  const statsOK=()=>{ try{ const R=window.MSPEOPLE&&MSPEOPLE.viewerRoles?MSPEOPLE.viewerRoles():null; return !R||R.some(r=>/^(Admin|Finance|Sales Manager|Account Manager|Production Manager)$/.test(r)); }catch(e){ return true; } };
  const orderFilters=()=>[['Needs action',ORD+'#'+DO('[data-chip="act"]')],['In production',ORD+'#'+DO('[data-chip="prod"]')],['Dispatched',ORD+'#'+DO('[data-chip="disp"]')]];

  // Calendar / Calls / Emails, shared by every role that has them (q = '?scope=platform' for Platform Admin)
  const calItem=q=>{ const f='Merchsmith Calendar.html'+(q||'');
    return {k:'cal',ic:I.cal,t:'Calendar',go:f,on:P(/Calendar\.html/i),head:'Coming up',links:()=>nextEvents(f),empty:'Nothing booked',
      groups:[{links:()=>[['Invitations',f+'#tab=invites',calPending()||'']]},{h:'Setup',links:[['Working hours & availability',f+'#tab=avail'],['Booking link',f+'#tab=booking'],['Connected calendars',f+'#tab=connect']]}],
      acts:[['New meeting',f+'#tab=cal&'+DO('[data-cnew]')]],all:['Open Calendar',f+'#tab=cal']}; };
  const callItem=q=>{ const f='Merchsmith Calls.html'+(q||'');
    return {k:'calls',ic:I.phone,t:'Calls',go:f,on:P(/Calls\.html/i),head:'Recent calls',links:()=>recentCalls(f),empty:'No calls yet',
      groups:[{links:()=>[['History',f+'#tab=history'],['Voicemail',f+'#tab=voicemail',callsLog().filter(e=>e.outcome==='voicemail'&&!e.seen).length||''],['Call settings',f+'#tab=settings'],['Integrations',f+'#tab=integrations']]}],
      acts:[['Make a call',f+'#tab=history&'+DO('[data-dq]')]],all:['All calls',f+'#tab=history']}; };
  const emailItem=q=>{ const f='Merchsmith Emails.html'+(q||'');
    return {k:'email',ic:I.mail,t:'Emails',go:f,on:P(/Emails\.html/i),links:[['My emails',f+'#tab=mine'],['Mailbox',f+'#tab=mailbox'],['Sent',f+'#tab=sent'],['Drafts',f+'#tab=drafts']],
      groups:[{h:'Setup',links:[['Templates',f+'#tab=templates'],['Saved replies',f+'#tab=snips'],['Sending domain',f+'#tab=domain'],['Reply by email',f+'#tab=reply']]}],
      acts:[['New email',f+'#tab=sent&compose']]}; };
  const chatItem=q=>{ const f='Merchsmith Chats.html'+(q||'');
    return {k:'chat',ic:I.chat,t:'Chats',go:f,on:P(/Chats\.html/i),head:'Recent conversations',links:()=>recentChats(q),empty:'No conversations yet',
      groups:[{links:[['Messages',f+'#'+DO('[data-t="overview"]')],['Comments & mentions',f+'#'+DO('[data-t="comments"]')],['Chat settings',f+'#'+DO('[data-t="settings"]')]]}],
      acts:[['New conversation',f+'#new']],all:['All Chats',f]}; };
  // Calls is for Platform Admin and distributors only
  const CALLS_OK=ROLE==='admin'||ROLE==='distributor';
  // emails.js too, so Email buttons can open the composer on any page
  if(CALLS_OK) document.addEventListener('DOMContentLoaded',()=>{ if(window.MSEMAIL||document.querySelector('script[src*="emails.js"]')) return; const s=document.createElement('script'); s.src='emails.js?v=7'; document.body.appendChild(s); });
  // suppliers: sup-work.js on every page, so the rail and Dashboard counts are live (Dec 2026)
  if(ROLE==='supplier') document.addEventListener('DOMContentLoaded',()=>{ if(window.MSSUPWORK||document.querySelector('script[src*="sup-work.js"]')) return; const s=document.createElement('script'); s.src='sup-work.js?v=5'; document.head.appendChild(s); });
  // calls.js on every page so the call bar + incoming ring work anywhere
  if(CALLS_OK) document.addEventListener('DOMContentLoaded',()=>{ if(window.MSCALLS||document.querySelector('script[src*="calls.js"]')) return; const s=document.createElement('script'); s.src='calls.js?v=6'; document.body.appendChild(s); });

  // ---- nav model: one entry per rail icon, each with its own panel ----
  // Every panel follows one pattern: the things you'd open (head + links), optional sub-groups,
  // then a divider with actions (acts, shown with +) and an "All …" link (all), else "Go to …".
  // links / group links are [label, href, count?, note?] — or a function returning them, run when the panel opens.
  // A section with a single destination (one link = its own page) opens a compact one-line panel.
  function model(){
    const onStoreSettings = (P(/Distributor Settings/i) && /storerange|brandmethods|storehome|searchins|tab=markup|tab=discounts|tab=appearance|tab=footer|tab=pages|tab=branding|tab=bar\b/i.test(location.hash)) || (P(/Notifications\.html/i)&&/tab=bar/.test(location.hash));
    const onBilling = P(/Merchsmith Finance/i) || (P(/Distributor Settings/i) && /tab=billing/i.test(location.hash));
    // Platform Admin pages that live outside Merchsmith Admin.html (Calendar, Chats) keep the full admin rail
    if(ROLE==='admin'&&(/[?&]scope=platform\b/.test(location.search)||P(/Calendar\.html|Calls\.html|Emails\.html|Notifications\.html|Sustainability\.html/i))){ const A='Merchsmith Admin.html#nav=';
      const n=(k,ic,t,links)=>({k,ic,t,go:A+k,on:false,links:links||[[t,A+k]]});
      const SU='Merchsmith Sustainability.html';
      return [
        n('overview',I.dash,'Dashboard',[['Platform overview',A+'overview']]),
        n('distributors',I.org,'Distributors',[['All distributors',A+'distributors']]),
        n('suppliers',I.truck,'Suppliers',[['All suppliers',A+'suppliers']]),
        n('users',I.user,'Users',[['All users',A+'users']]),
        n('products',I.tag,'Products',[['Product database',A+'products'],['Default store','Merchsmith Store.html?store=merchsmith'],['Store settings','Merchsmith Distributor Settings.html?store=merchsmith#tab=storehome']]),
        n('curated',I.star,'Recommended range',[['Recommended range',A+'curated']]),
        n('storestructure',I.layout,'Store layout',[['Store layout',A+'storestructure']]),
        n('subscriptions',I.card,'Subscriptions',[['Subscriptions',A+'subscriptions']]),
        n('team',I.people,'Team',[['All team members',A+'team']]),
        {k:'sus',ic:I.tree,t:'Sustainability',go:SU+'?scope=platform',on:P(/Sustainability\.html/i),
         links:[['Platform overview',SU+'?scope=platform#tab=overview'],['Progress over time',SU+'?scope=platform#tab=progress'],['Products',SU+'?scope=platform#tab=products'],['Review',SU+'?scope=platform#tab=review'],['Data quality',SU+'?scope=platform#tab=quality'],['Scoring rules',SU+'?scope=platform#tab=rules'],['Certifications',SU+'?scope=platform#tab=certs'],['Rules page',SU+'?scope=platform#tab=rulespage'],['Default design',SU+'?scope=platform#tab=design']],
         all:['Go to Sustainability',SU+'?scope=platform']},
        chatItem('?scope=platform'),
        calItem('?scope=platform'),
        callItem('?scope=platform'),
        emailItem('?scope=platform'),
        n('settings',I.gear,'Settings',[['Platform settings',A+'settings']])
      ]; }
    if(ROLE==='admin'){ const A='Merchsmith Admin.html#nav=';
      return [
      {k:'dash',ic:I.dash,t:'Platform Admin',go:A+'overview',on:false,links:[['Back to Platform Admin',A+'overview']]},
      {k:'store',ic:I.store,t:'Default store',go:'Merchsmith Store.html?store=merchsmith',on:P(/Store\.html/i)&&!P(/Chats/i)&&!/storehome|footer|tab=pages/.test(location.hash),
       links:[['Browse default store','Merchsmith Store.html?store=merchsmith']]},
      {k:'set',ic:I.gear,t:'Store settings',go:'Merchsmith Distributor Settings.html?store=merchsmith#tab=storehome',on:P(/Distributor Settings/i),
       head:'Storefront',links:[['Homepage','Merchsmith Distributor Settings.html?store=merchsmith#tab=storehome'],['Pages','Merchsmith Distributor Settings.html?store=merchsmith#tab=pages'],['Footer','Merchsmith Distributor Settings.html?store=merchsmith#tab=footer']],
       groups:[{h:'Layout',links:[['Store layout',A+'storestructure']]}]},
      chatItem('?scope=platform'),
      calItem('?scope=platform'),
      callItem('?scope=platform'),
      emailItem('?scope=platform')
    ]; }
    // the supplier's live work (sup-work.js): enquiries to answer and order steps waiting on them
    const SPE='Merchsmith Supplier Portal.html#tab=enquiries', supW=()=>{ try{ return window.MSSUPWORK?MSSUPWORK.summary():null; }catch(e){ return null; } };
    if(ROLE==='supplier') return [
      {k:'dash',ic:I.dash,t:'Dashboard',go:'Merchsmith Home.html',on:P(/Home/i),head:'Needs attention',
       links:()=>{ const W=supW(); return [['Enquiries to answer',SPE,W?W.enquiries.length||'':''],['Orders needing action',ORD+'#'+DO('[data-chip="act"]'),W?W.needs||'':''],['Proofs to upload',ORD+'#'+DO('[data-chip="act"]'),W?W.act.proof||'':''],['Problems & update requests',ORD,W?W.act.reply||'':''],['Samples',ORD+'#'+DO('[data-chip="smp"]'),W?W.samples||'':''],['Unread chats','Merchsmith Chats.html',chatUnread()||''],['Invitations','Merchsmith Calendar.html#tab=invites',calPending()||'']]; },
       all:['Go to Dashboard','Merchsmith Home.html']},
      {k:'enq',ic:I.lead||I.chat,t:'Enquiries',go:SPE,on:P(/Supplier Portal/i)&&/tab=(enquiries|reservations|replies)/.test(location.hash)&&!/[#&]s=set\b/.test(location.hash),acts:[['Stock reservations','Merchsmith Supplier Portal.html#tab=reservations'],['Saved replies','Merchsmith Supplier Portal.html#tab=replies']],head:'To answer',
       links:()=>{ const E=window.MSSUPENQ; return E?E.list({supplier:E.me(),status:'open'}).slice(0,6).map(e=>[({stock:'Stock',delivery:'Delivery date',quote:'Quote'}[e.type])+' · '+e.product,SPE]):[]; },empty:'Nothing to answer',all:['All enquiries',SPE]},
      {k:'prod',ic:I.tag,t:'Products',go:'Merchsmith Supplier Portal.html',on:P(/Supplier Portal/i)&&!/billing|profile|team|enquiries|replies|invoices|payments|statements|account|contacts|bank|performance|closures|reservations|distributors/i.test(location.hash),
       links:[['Your products','Merchsmith Supplier Portal.html#tab=products'],
              ['In the Recommended range','Merchsmith Supplier Portal.html#tab=products&f=rec'],
              ['Approvals','Merchsmith Supplier Portal.html#tab=approvals'],
              ['Placement history','Merchsmith Supplier Portal.html#tab=history'],
              ['Product feed','Merchsmith Supplier Portal.html#tab=feed']]},
      {k:'ord',ic:I.orders,t:'Orders',go:ORD,on:P(/Orders\.html/i)||(P(/Supplier Portal/i)&&/tab=performance/.test(location.hash)),head:'Show',links:()=>orderFilters().concat([['Samples',ORD+'#'+DO('[data-chip="smp"]')],['Performance','Merchsmith Supplier Portal.html#tab=performance']]),all:['All Orders',ORD]},
      // Distributors (Dec 2026): everyone who orders from this supplier, each with their company and people (sup-extras.js)
      {k:'dists',ic:I.people||I.team,t:'Distributors',go:'Merchsmith Supplier Portal.html#tab=distributors',on:P(/Supplier Portal/i)&&/tab=distributors/.test(location.hash),head:'Distributors',
       links:()=>(window.MSSUPDIST?MSSUPDIST.list():['Mojo Promotions']).map(n=>[n,'Merchsmith Supplier Portal.html#tab=distributors&d='+encodeURIComponent(n)]),all:['All distributors','Merchsmith Supplier Portal.html#tab=distributors']},
      chatItem(),
      calItem(),
      {k:'fin',ic:I.doc,t:'Finance',go:'Merchsmith Supplier Portal.html#tab=invoices',on:P(/Supplier Portal/i)&&/tab=(invoices|payments|statements)/.test(location.hash),
       links:[['Invoices','Merchsmith Supplier Portal.html#tab=invoices'],['Payments','Merchsmith Supplier Portal.html#tab=payments'],['Statements','Merchsmith Supplier Portal.html#tab=statements']]},
      {k:'sus',ic:I.tree,t:'Sustainability',go:'Merchsmith Sustainability.html',on:P(/Sustainability\.html/i),
       links:[['Overview','Merchsmith Sustainability.html#tab=overview'],['Progress over time','Merchsmith Sustainability.html#tab=progress'],['Your products','Merchsmith Sustainability.html#tab=products'],['Certifications','Merchsmith Sustainability.html#tab=mycerts']],
       all:['Go to Sustainability','Merchsmith Sustainability.html']},
      {k:'set',ic:I.gear,t:'Settings',go:'Merchsmith Supplier Portal.html#tab=profile',on:(P(/Supplier Portal/i)&&(/tab=(profile|team|account|contacts|bank|closures)/.test(location.hash)||/tab=replies&s=set/.test(location.hash)))||P(/Team\.html/i),
       head:'Organisation',links:[['Organisation profile','Merchsmith Supplier Portal.html#tab=profile'],['Your team','Merchsmith Supplier Portal.html#tab=team'],['Account','Merchsmith Supplier Portal.html#tab=account'],['Bank details','Merchsmith Supplier Portal.html#tab=bank']],
       groups:[{h:'Operations',links:[['Order contacts','Merchsmith Supplier Portal.html#tab=contacts'],['Closures & holidays','Merchsmith Supplier Portal.html#tab=closures'],['Saved replies','Merchsmith Supplier Portal.html#tab=replies&s=set']]}]}
    ];
    if(ROLE==='customer') return [
      {k:'dash',ic:I.dash,t:'Dashboard',go:'Merchsmith Home.html',on:P(/Home/i),head:'Needs attention',
       links:()=>[['Awaiting your approval','Merchsmith Projects.html','3'],['Invoices to pay','Merchsmith Pay.html'],['Unread chats','Merchsmith Chats.html',chatUnread()||''],['Invitations','Merchsmith Calendar.html#tab=invites',calPending()||'']],
       all:['Go to Dashboard','Merchsmith Home.html']},
      {k:'store',ic:I.store,t:'Store',go:'Merchsmith Store.html',on:P(/Store\.html|Basket\.html/i)||P(/Merchsmith Page/i),
       head:'Quick links',links:()=>{ const ST='Merchsmith Store.html'; let n=0; try{ n=(JSON.parse(localStorage.getItem('ms-basket4')||'[]')||[]).length; }catch(e){}
         return [['All products',ST+'#all'],['Best sellers',ST+'#all&sort=best'],['New in',ST+'#all&sort=new'],['Eco picks',ST+'#all&sort=eco'],['Fastest delivery',ST+'#all&sort=lead'],['Shop by category',ST+'#section=essentials'],['Basket','Merchsmith Basket.html',n||'']]; },
       all:['Go to Store','Merchsmith Store.html']},
      {k:'proj',ic:I.merch,t:'Projects',go:'Merchsmith Projects.html',on:P(/Projects\.html|Project - |Gallery/i),
       head:'Recent Projects',links:()=>recentProjects('customer'),acts:[['Create Project','Merchsmith Create Project.html']],all:['All Projects','Merchsmith Projects.html']},
      {k:'ord',ic:I.orders,t:'Orders',go:ORD,on:P(/Orders\.html/i),head:'Recent orders',links:recentOrders,empty:'No orders yet',
       groups:[{h:'Orders',links:orderViews(false)},{h:'Show',links:orderFilters}],all:['All Orders',ORD]},
      {k:'ba',ic:I.brand,t:'Brand Assets',go:'Merchsmith Brand Assets.html',on:P(/Brand Assets/i),
       links:[['Brand Guidelines','Merchsmith Brand Assets.html#cat=guidelines'],['Logo Types','Merchsmith Brand Assets.html#cat=logos'],['Colours','Merchsmith Brand Assets.html#cat=colours'],['Fonts','Merchsmith Brand Assets.html#cat=fonts'],['Images','Merchsmith Brand Assets.html#cat=images'],['Product Artwork','Merchsmith Brand Assets.html#cat=artwork']]},
      chatItem(),
      calItem(),
      {k:'fin',ic:I.doc,t:'Finance',go:'Merchsmith Customer Finance.html',on:P(/Customer Finance|Merchsmith Pay/i),
       links:[['Overview','Merchsmith Customer Finance.html#tab=overview'],['Invoices','Merchsmith Customer Finance.html#tab=invoices'],['Terms & invoicing','Merchsmith Customer Finance.html#tab=terms']],
       acts:[['Make a payment','Merchsmith Pay.html']]},
      ...(()=>{ let on=true; try{ on=(JSON.parse(localStorage.getItem('ms-sus-dist')||'{}')||{}).show!==false; }catch(e){} const SP='Merchsmith Sustainability.html';
        return on?[{k:'sus',ic:I.tree,t:'Sustainability',go:SP,on:P(/Sustainability\.html/i),
          links:[['Overview',SP+'#tab=overview'],['Progress over time',SP+'#tab=progress'],['What you buy',SP+'#tab=products']],all:['Go to Sustainability',SP]}]:[]; })(),
      {k:'set',ic:I.gear,t:'Settings',go:'Merchsmith Customer Settings.html',on:P(/Customer Settings|Team\.html/i),
       links:[['Organisation profile','Merchsmith Customer Settings.html#tab=profile'],['Platform logos','Merchsmith Customer Settings.html#tab=logos'],['Account','Merchsmith Customer Settings.html#tab=account'],['Your team','Merchsmith Customer Settings.html#tab=team'],['Discounts','Merchsmith Customer Settings.html#tab=discounts'],['AI in your service','Merchsmith Customer Settings.html#tab=ai']]}
    ];
    const DS='Merchsmith Distributor Settings.html', LP='Merchsmith Leads.html';
    // Leads (leads.js): enquiries nobody has replied to yet, yours or unassigned
    const leadsNeed=()=>{ try{ const o=JSON.parse(localStorage.getItem('ms-leads-v1')||'null'); if(!o) return []; const m=(window.MSID&&MSID.get&&MSID.get().who)||'Jess Doyle'; return (o.items||[]).filter(l=>!l.archived&&l.stage==='new'&&!l.repliedAt&&(!l.owner||l.owner===m)).sort((a,b)=>new Date(a.at)-new Date(b.at)); }catch(e){ return []; } };
    return [
      {k:'dash',ic:I.dash,t:'Dashboard',go:'Merchsmith Home.html',on:P(/Home/i),head:'Needs attention',
       links:()=>[['Awaiting approval','Merchsmith Distributor Projects.html','5'],['Orders needing action',ORD+'#'+DO('[data-chip="act"]')],['Customer invoices','Merchsmith Finance.html#sub=cust'],['Leads to reply to',LP,leadsNeed().length||''],['Unread chats','Merchsmith Chats.html',chatUnread()||''],['Missed calls & voicemail','Merchsmith Calls.html#tab=history',callsUnseen()||''],['Invitations','Merchsmith Calendar.html#tab=invites',calPending()||'']],
       all:['Go to Dashboard','Merchsmith Home.html']},
      {k:'leads',ic:I.lead,t:'Leads',go:LP,on:P(/Leads\.html/i),head:'To reply to',links:()=>leadsNeed().slice(0,6).map(l=>[l.company+' · '+String(l.subject||'').slice(0,26),LP+'#lead='+l.id]),empty:'Nothing waiting for a reply',
       groups:[{h:'Show',links:[['New',LP+'#stage=new'],['In Discussion',LP+'#stage=contacted'],['Project Created',LP+'#stage=proposal'],['Gone quiet',LP+'#stage=quiet'],['Won',LP+'#stage=won'],['Lost',LP+'#stage=lost']]}],
       acts:[['New lead',LP+'#new']],all:['All leads',LP]},
      {k:'store',ic:I.store,t:'Store',go:'Merchsmith Store.html',on:P(/Store\.html/i)||P(/Merchsmith Page/i)||onStoreSettings,
       links:[],
       groups:[{h:'Manage',links:[['Product range',DS+'#tab=storerange'],['Branding methods',DS+'#tab=brandmethods'],['Markup & pricing',DS+'#tab=markup'],['Discounts',DS+'#tab=discounts'],['Search insights',DS+'#tab=searchins']]},
               {h:'Storefront',links:[['Appearance',DS+'#tab=appearance'],['Homepage',DS+'#tab=storehome'],['Pages',DS+'#tab=pages'],['Footer',DS+'#tab=footer'],['Branding',DS+'#tab=branding'],['Announcement bar',DS+'#tab=bar']]}],
       acts:[['Add products',DS+'#tab=storerange']],all:['Go to Store','Merchsmith Store.html']},
      {k:'proj',ic:I.merch,t:'Projects',go:'Merchsmith Distributor Projects.html',on:P(/Projects\.html|Project - |Gallery/i),
       head:'Recent Projects',links:()=>recentProjects('distributor'),acts:[['Create Project','Merchsmith Create Project.html']],all:['All Projects','Merchsmith Distributor Projects.html']},
      {k:'ord',ic:I.orders,t:'Orders',go:ORD,on:P(/Orders\.html|Basket\.html/i),head:'Recent orders',links:recentOrders,empty:'No orders yet',
       groups:[{h:'Orders',links:orderViews(true)},{h:'Show',links:orderFilters}],all:['All Orders',ORD]},
      {k:'orgs',ic:I.org,t:'Organisations',go:'Merchsmith Organisations.html',on:P(/Organisations|Users\.html/i),head:'Recent customers',links:recentCustomers,
       groups:[{h:'Organisations',links:()=>[['Customers','Merchsmith Organisations.html#tab=customers'],['Suppliers','Merchsmith Organisations.html#tab=suppliers'],['Users','Merchsmith Organisations.html#tab=users']].concat(statsOK()?[['Stats','Merchsmith Organisations.html#tab=stats']]:[])}],
       acts:[['Add customer','Merchsmith Organisations.html#tab=customers&'+DO('Add customer')],['Add supplier','Merchsmith Organisations.html#tab=suppliers&'+DO('Invite supplier')]],
       all:['All Organisations','Merchsmith Organisations.html']},
      chatItem(),
      calItem(),
      callItem(),
      emailItem(),
      {k:'fin',ic:I.doc,t:'Finance',go:'Merchsmith Finance.html#sub=dash',on:onBilling||/finance|invoices|credit/i.test(location.hash)||P(/Merchsmith Pay/i),
       links:[['Dashboard','Merchsmith Finance.html#sub=dash'],['Customer invoices','Merchsmith Finance.html#sub=cust'],['Receive payment','Merchsmith Finance.html#sub=recv'],['Supplier invoices','Merchsmith Finance.html#sub=sup'],['Bank details','Merchsmith Finance.html#sub=bank'],['Integrations','Merchsmith Finance.html#sub=int'],['Access','Merchsmith Finance.html#sub=access'],['Subscription','Merchsmith Finance.html#sub=plan']],
       acts:[['Receive payment','Merchsmith Finance.html#sub=recv']]},
      {k:'sus',ic:I.tree,t:'Sustainability',go:'Merchsmith Sustainability.html',on:P(/Sustainability\.html/i),
       links:[['Overview','Merchsmith Sustainability.html#tab=overview'],['Progress over time','Merchsmith Sustainability.html#tab=progress'],['Your range','Merchsmith Sustainability.html#tab=range'],['Projects & orders','Merchsmith Sustainability.html#tab=activity'],['Pillars','Merchsmith Sustainability.html#tab=pillars'],['Settings','Merchsmith Sustainability.html#tab=settings']],
       all:['Go to Sustainability','Merchsmith Sustainability.html']},
      {k:'set',ic:I.gear,t:'Settings',go:DS,
       on:(P(/Distributor Settings|Team\.html/i)&&!onStoreSettings&&!onBilling),
       links:[],
       groups:[{h:'Organisation',links:[['Organisation profile',DS+'#tab=orgprofile'],['Domain',DS+'#tab=domain'],['Subscription',DS+'#tab=subscription'],['Bank details',DS+'#tab=bank'],['Your team',DS+'#tab=team']]},
               {h:'Operations',links:[['Lead times',DS+'#tab=leadtimes'],['Samples',DS+'#tab=samples'],['Customer defaults',DS+'#tab=custdefaults'],['Purchasing terms',DS+'#tab=poterms'],['Sales literature',DS+'#tab=saleslit'],['Warning drafts',DS+'#tab=warndrafts'],['AI features',DS+'#tab=aifeatures']]}]}
    ];
  }

  const css = `
  :root{--sb-w:68px;}
  body{margin:0;}
  .ms-layout{display:flex;align-items:stretch;min-height:100vh;}
  /* --ms-headh is measured from the page's own sticky header at build time, so the rail
     parks beneath it instead of scrolling over it. z-index stays under the header's. */
  .ms-side{flex:none;width:var(--sb-w);background:#fff;border-right:1px solid var(--line-soft,rgba(34,34,34,.07));
    position:sticky;top:var(--ms-headh,0px);height:calc(100vh - var(--ms-headh,0px));
    display:flex;flex-direction:column;padding:14px 0 12px;z-index:40;overflow-y:auto;}
  .ms-content{flex:1;min-width:0;display:flex;flex-direction:column;}
  .ms-content > .ms-footer{margin-top:auto;}
  .ms-nav{display:flex;flex-direction:column;gap:4px;padding:0 12px;flex:1;}
  /* communication icons (Chats, Calendar, Calls, Emails): grouped at the bottom of the menu on the platform colourway's Tint */
  .ms-comms{margin-top:auto;display:flex;flex-direction:column;gap:4px;padding:6px 0;margin-left:-4px;margin-right:-4px;align-items:center;
    background:var(--tint-peri,#ECEEF9);border-radius:14px;}
  .ms-comms .ms-rbtn:hover,.ms-comms .ms-rbtn.hot{background:#fff;}
  .ms-comms .ms-rbtn.active{background:#fff;}
  .ms-rbtn{position:relative;width:44px;height:44px;border:0;background:none;border-radius:12px;cursor:pointer;
    display:grid;place-items:center;color:var(--ink-3,#6b6b76);text-decoration:none;transition:background .14s,color .14s;}
  .ms-rbtn .sbi{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}
  .ms-rbtn:hover,.ms-rbtn.hot{background:var(--paper,#F4F5F8);color:var(--periwinkle-deep,#5860A6);}
  .ms-rbtn.active{color:var(--periwinkle-deep,#5860A6);background:var(--tint-peri,#eceefb);}
  /* marker on the rail edge: the only way to read location when labels are hidden */
  .ms-rbtn.active::before{content:"";position:absolute;left:-12px;top:11px;bottom:11px;width:3px;
    border-radius:0 3px 3px 0;background:var(--periwinkle-deep,#5860A6);}
  .ms-fly{position:fixed;left:var(--sb-w);z-index:55;min-width:222px;background:#fff;
    border:1px solid var(--line-soft,rgba(34,34,34,.07));border-radius:14px;box-shadow:0 18px 46px rgba(20,22,45,.17);
    padding:12px;opacity:0;transform:translateX(-6px);pointer-events:none;transition:opacity .15s,transform .15s;}
  .ms-fly.on{opacity:1;transform:none;pointer-events:auto;}
  /* invisible bridge over the gap so a diagonal pointer path keeps the panel open */
  .ms-fly::before{content:"";position:absolute;left:-14px;top:0;width:14px;height:100%;}
  .ms-fly h4{font-family:'Mulish',system-ui,sans-serif;font-size:10.5px;font-weight:800;letter-spacing:.1em;
    text-transform:uppercase;color:var(--muted,#8b8b96);margin:2px 0 8px;padding:0 10px;}
  .ms-fly .ms-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 10px;
    border-radius:9px;font-family:'Mulish',system-ui,sans-serif;font-size:14px;font-weight:600;
    color:var(--ink-2,#3b3b44);text-decoration:none;white-space:nowrap;}
  .ms-fly .ms-item:hover{background:var(--paper,#F4F5F8);color:var(--periwinkle-deep,#5860A6);}
  .ms-fly .ms-item.active{background:var(--paper,#F4F5F8);color:var(--periwinkle-deep,#5860A6);font-weight:700;}
  .ms-fly .sep{height:1px;background:var(--line-soft,rgba(34,34,34,.07));margin:7px 10px;}
  .ms-fly .ms-go{display:block;font-family:'Mulish',system-ui,sans-serif;font-size:14px;font-weight:700;
    color:var(--periwinkle-deep,#5860A6);padding:9px 10px;border-radius:9px;text-decoration:none;}
  .ms-fly .ms-go:hover{background:var(--paper,#F4F5F8);}
  .ms-fly .ms-go:hover{text-decoration:underline;}
  .ms-fly h4.sub{margin:4px 0 4px;}
  /* group headings (Manage, Storefront, Setup…): quieter label, items indented under it with a faint guide line */
  .ms-fly h4.grp{font-size:9.5px;letter-spacing:.12em;font-weight:800;color:var(--muted,#8b8b96);opacity:.8;margin:10px 0 3px;}
  .ms-fly h4.grp:first-child{margin-top:4px;}
  .ms-fly .ms-grp{margin-left:10px;padding-left:6px;border-left:1.5px solid var(--line-soft,rgba(34,34,34,.09));}
  .ms-fly .ms-lab{display:flex;flex-direction:column;min-width:0;overflow:hidden;text-overflow:ellipsis;}
  .ms-fly .ms-lab small{font-size:11.5px;font-weight:600;color:var(--muted,#8b8b96);margin-top:1px;overflow:hidden;text-overflow:ellipsis;}
  .ms-fly .ms-item{max-width:300px;}
  .ms-fly .cnt{flex:none;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--periwinkle-deep,#5860A6);color:#fff;font-size:11px;font-weight:800;display:inline-grid;place-items:center;}
  .ms-fly .cnt.txt{background:var(--tint-red,#fde8e6);color:var(--flare,#d2453a);}
  .ms-fly .ms-empty{font-family:'Mulish',system-ui,sans-serif;font-size:13px;color:var(--muted,#8b8b96);padding:6px 10px 8px;}
  .ms-fly .ms-solo{min-width:0;font-weight:700;}
  .ms-fly .ms-solo .ms-arr{color:var(--periwinkle-deep,#5860A6);}
  .ms-fly .ms-item.ms-act{justify-content:flex-start;gap:9px;color:var(--periwinkle-deep,#5860A6);font-weight:700;}
  .ms-fly .ms-plus{width:22px;height:22px;border-radius:7px;background:var(--periwinkle-deep,#5860A6);color:#fff;display:grid;place-items:center;flex:none;}
  .ms-fly .ms-plus svg{width:14px;height:14px;}
  @media print{.ms-side,.ms-fly{display:none!important;}}
  `;
  const style=document.createElement('style'); style.textContent=css; document.head.appendChild(style);

  const NAV=model();
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const side=document.createElement('aside'); side.className='ms-side';
  const nav=document.createElement('nav'); nav.className='ms-nav';
  const COMMS=['chat','cal','calls','email'];
  let comms=null; if(NAV.some(s=>COMMS.includes(s.k))){ comms=document.createElement('div'); comms.className='ms-comms'; comms.setAttribute('role','group'); comms.setAttribute('aria-label','Communication'); }
  NAV.forEach(s=>{
    const a=document.createElement('a');
    a.className='ms-rbtn'+(s.on?' active':''); a.href=s.go; a.dataset.k=s.k;
    a.setAttribute('aria-label',s.t); a.title=s.t;
    a.innerHTML=`<svg class="sbi" viewBox="0 0 24 24">${s.ic}</svg>`;
    (comms&&COMMS.includes(s.k)?comms:nav).appendChild(a);
  });
  if(comms) nav.appendChild(comms);
  side.appendChild(nav);
  const fly=document.createElement('div'); fly.className='ms-fly'; fly.setAttribute('role','menu');
  side.appendChild(fly);   // inside .ms-side so embed/print rules that hide the rail hide this too

  // a link is current when its page matches and, where it carries a hash, the hash matches too
  function isHere(href){
    if(!href||href==='#') return false;
    const [file,hash]=href.split('#');
    if(file && !path.endsWith(file)) return false;
    if(!file && !hash) return false;
    if(hash) return location.hash.replace(/^#/,'')===hash;
    return !location.hash;
  }

  let openK=null,tOpen=null,tShut=null;
  const PLUS='<span class="ms-plus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>';
  const val=v=>{ try{ return typeof v==='function'?(v()||[]):(v||[]); }catch(e){ return []; } };
  const row=([l,h,c,note])=>`<a class="ms-item${isHere(h)?' active':''}" href="${esc(h)}" role="menuitem"><span class="ms-lab">${esc(l)}${note?`<small>${esc(note)}</small>`:''}</span>${c!==''&&c!=null?`<span class="cnt${/^\d+$/.test(String(c))?'':' txt'}">${esc(c)}</span>`:''}</a>`;
  function panel(s,btn){
    const items=val(s.links), groups=(s.groups||[]).map(g=>({h:g.h,l:val(g.links)})).filter(g=>g.l.length);
    // a single destination that is the section's own page: one compact line, no repeated "Go to"
    const solo=!s.head&&!groups.length&&!s.acts&&!s.all&&items.length<=1;
    let html;
    if(solo){ const it=items[0]||[s.t,s.go]; html=`<a class="ms-item ms-solo${isHere(it[1])?' active':''}" href="${esc(it[1])}" role="menuitem"><span class="ms-lab">${esc(s.t)}</span><span class="ms-arr">→</span></a>`; }
    else {
      const top=items.length||s.empty||!groups.length;   // no top list: start straight at the first group
      html=(top?`<h4>${esc(s.head||s.t)}</h4>`+(items.length?items.map(row).join(''):`<div class="ms-empty">${esc(s.empty||'Nothing yet')}</div>`):'')
        +groups.map((g,gi)=>`${top||gi?'<div class="sep"></div>':''}${g.h?`<h4 class="grp${top||gi?' sub':''}">${esc(g.h)}</h4><div class="ms-grp">${g.l.map(row).join('')}</div>`:g.l.map(row).join('')}`).join('');
      // the section's own page link ("All Projects →" / "Go to Store →") leads the panel; + actions stay at the bottom
      const goL=s.all?[s.all[0],s.all[1]]:(s.go&&s.go!=='#'?['Go to '+s.t,s.go]:null);
      if(goL) html=`<a class="ms-go ms-gotop" href="${esc(goL[1])}" role="menuitem">${esc(goL[0])} →</a><div class="sep"></div>`+html;
      if(s.acts) html+=`<div class="sep"></div>`+s.acts.map(([l,u])=>`<a class="ms-item ms-act" href="${esc(u)}" role="menuitem">${PLUS}${esc(l)}</a>`).join('');
    }
    fly.innerHTML=html;
    const r=btn.getBoundingClientRect();
    fly.style.top='0px'; fly.classList.add('on');
    const h=fly.getBoundingClientRect().height;
    const floor=(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--ms-headh'))||0)+8;
    fly.style.top=Math.round(Math.max(floor,Math.min(r.top-6,window.innerHeight-h-14)))+'px';
    openK=s.k;
    nav.querySelectorAll('.ms-rbtn').forEach(x=>x.classList.toggle('hot',x.dataset.k===s.k));
  }
  function show(k,btn){
    clearTimeout(tShut);
    const s=NAV.find(x=>x.k===k); if(!s) return;
    if(openK===k){ fly.classList.add('on'); return; }
    clearTimeout(tOpen);
    tOpen=setTimeout(()=>panel(s,btn), openK?40:150);   // deliberate first open, instant thereafter
  }
  function hide(){
    clearTimeout(tOpen);
    tShut=setTimeout(()=>{ fly.classList.remove('on'); openK=null;
      nav.querySelectorAll('.ms-rbtn').forEach(x=>x.classList.remove('hot')); },180);
  }
  nav.addEventListener('mouseover',e=>{ const b=e.target.closest('.ms-rbtn'); if(b) show(b.dataset.k,b); });
  nav.addEventListener('mouseleave',hide);
  fly.addEventListener('mouseenter',()=>clearTimeout(tShut));
  fly.addEventListener('mouseleave',hide);
  // Menu links, made to work inside the design editor too:
  //  · a link to ANOTHER page: remember its #… / ?… so the opened page can restore them (the editor drops them) — see ms-nav-carry above
  //  · a link to THIS page (e.g. on Distributor Settings, Store › Markup & pricing): the editor treats "#tab=markup" as a
  //    scroll-to-section and does nothing, so the menu switches the hash itself and tells the page (hashchange).
  // Acts on mouseup (the editor claims the click itself) and on click for the keyboard, once per press.
  let lastAct=0;
  const follow=(e,a)=>{ const h=a.getAttribute('href')||''; const m=h.match(/^([^?#]*)(\?[^#]*)?(?:#(.*))?$/); if(!m) return;
    const file=decodeURIComponent(m[1]||''), here=decodeURIComponent(location.pathname.split('/').pop());
    if(!file||file===here){ if(m[3]==null) return; e.preventDefault(); if(Date.now()-lastAct<600) return; lastAct=Date.now();
      const q=m[2]||location.search, nh='#'+m[3];
      if(location.search!==q||location.hash!==nh){ history.replaceState(null,'',location.pathname+q+nh); try{ window.dispatchEvent(new HashChangeEvent('hashchange')); }catch(err){} }
      fly.classList.remove('on'); openK=null; if(window.__msRunDo) window.__msRunDo(); return; }
    if(!m[2]&&!m[3]) return;
    try{ localStorage.setItem('ms-nav-carry',JSON.stringify({file,search:m[2]||'',hash:m[3]||'',at:Date.now()})); }catch(err){} };
  fly.addEventListener('mouseup',e=>{ if(e.button!==0) return; const a=e.target.closest('a[href]'); if(a) follow(e,a); });
  fly.addEventListener('click',e=>{ const a=e.target.closest('a[href]'); if(a) follow(e,a); });
  nav.addEventListener('focusin',e=>{ const b=e.target.closest('.ms-rbtn');
    if(b){ clearTimeout(tOpen); panel(NAV.find(x=>x.k===b.dataset.k),b); } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ clearTimeout(tOpen); fly.classList.remove('on'); openK=null; } });
  window.addEventListener('resize',()=>{ fly.classList.remove('on'); openK=null; });
  // same-page hash moves (e.g. Settings ↔ Finance → Billing) re-evaluate which section is active
  window.addEventListener('hashchange',()=>{ try{ const M=model(); nav.querySelectorAll('.ms-rbtn').forEach(b=>{ const s=M.find(x=>x.k===b.dataset.k); if(s) b.classList.toggle('active',!!s.on); }); }catch(e){} });

  // touch has no hover: first tap opens the panel, the link inside navigates
  if(matchMedia('(hover:none)').matches){
    nav.addEventListener('click',e=>{ const b=e.target.closest('.ms-rbtn'); if(!b) return;
      if(openK!==b.dataset.k){ e.preventDefault(); clearTimeout(tOpen); panel(NAV.find(x=>x.k===b.dataset.k),b); } });
    document.addEventListener('click',e=>{ if(!e.target.closest('.ms-rbtn')&&!e.target.closest('.ms-fly')){ fly.classList.remove('on'); openK=null; } });
  }

  // ---- wrap page content (everything after .header) into the layout ----
  function measureHead(header){
    const st=header?getComputedStyle(header):null;
    // only offset for a header that actually stays put; a static one scrolls away
    const hh=(st&&(st.position==='sticky'||st.position==='fixed'))?Math.round(header.getBoundingClientRect().height):0;
    document.documentElement.style.setProperty('--ms-headh',hh+'px');
  }
  function build(){
    const header=document.querySelector('.header');
    if(!header){ document.body.prepend(side); return; }
    measureHead(header);
    window.addEventListener('resize',()=>measureHead(header));
    if(window.ResizeObserver) new ResizeObserver(()=>measureHead(header)).observe(header);
    else window.addEventListener('load',()=>measureHead(header));
    const layout=document.createElement('div'); layout.className='ms-layout';
    const content=document.createElement('div'); content.className='ms-content';
    let n=header.nextSibling; const toMove=[];
    while(n){ toMove.push(n); n=n.nextSibling; }
    toMove.forEach(node=>content.appendChild(node));
    layout.appendChild(side); layout.appendChild(content);
    header.after(layout);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
  // customers whose organisation isn't set up yet: only their project, details, profile, chat and the store stay open (cust-gate.js, Dec 2026)
  if(ROLE==='customer'&&!window.MSGATE&&!document.querySelector('script[src*="cust-gate.js"]')){ const gs=document.createElement('script'); gs.src='cust-gate.js?v=2'; (document.head||document.documentElement).appendChild(gs); }

  // suppliers work in Merchsmith's colourway: the same lighter --periwinkle header as Platform Admin (Dec 2026)
  if(ROLE==='supplier'){ const st=document.createElement('style'); st.textContent='body .header{background:var(--periwinkle)!important;}'; (document.head||document.documentElement).appendChild(st); }
  // Platform Admin pages outside Admin.html (Calendar, Calls, Chats): wear the admin console's
  // header (Merchsmith wordmark on periwinkle) and slim footer bar, not the store chrome
  if(ROLE==='admin'&&(/[?&]scope=platform\b/.test(location.search)||P(/Calendar\.html|Calls\.html|Emails\.html|Notifications\.html|Sustainability\.html/i))){
    const st=document.createElement('style'); st.textContent=`
      body .header{background:var(--periwinkle)!important;}
      .adm-wm{display:flex;align-items:center;} .adm-wm img{height:22px;width:auto;display:block;}
      .crumbband{display:none!important;}
      .adm-bar{position:fixed;left:68px;right:0;bottom:0;z-index:38;height:51px;display:flex;align-items:center;background:var(--blossom,#FFA2A5);color:#fff;font-size:12px;}
      .adm-bar-in{width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px 26px;flex-wrap:wrap;padding:0 var(--page-gutter);}
      .adm-bar-g{display:flex;align-items:center;gap:8px 22px;flex-wrap:wrap;} .adm-bar a{color:#fff;text-decoration:none;font-weight:700;} .adm-bar a:hover{text-decoration:underline;} .adm-bar-b{font-weight:700;}
      body:has(.adm-bar) .main{padding-bottom:110px;}
      body:has(.adm-bar) .msid-switch{bottom:65px;} body:has(.adm-bar) .chat-fab{bottom:69px;} body:has(.adm-bar) .cll-bar{bottom:69px;}
      @media print{.adm-bar{display:none;}}`; document.head.appendChild(st);
    const BAR='<footer class="adm-bar"><div class="adm-bar-in"><div class="adm-bar-g"><span>Merchsmith Ltd · Company no. 14827391</span><span>© 2026 Merchsmith</span></div><div class="adm-bar-g"><a href="Merchsmith Page.html#p=merchsmith-distributor-agreement">Distributor Agreement</a><a href="Merchsmith Page.html#p=merchsmith-supplier-terms">Supplier Terms</a><a href="Merchsmith Page.html#p=merchsmith-ai">AI principles</a><a href="Merchsmith Page.html?p=privacy">Operator privacy</a><a href="mailto:ops@merchsmith.com">Support</a><span class="adm-bar-b">Build 2026.09.21</span></div></div></footer>';
    const sync=()=>{ const b=document.querySelector('.header [data-identity-lockup]')||document.querySelector('.header .brand');
      if(b&&!b.querySelector('.adm-wm')) b.innerHTML='<a class="adm-wm" href="Merchsmith Admin.html#nav=overview" aria-label="Platform Admin home"><img src="assets/merchsmith-wordmark-white.png" alt="Merchsmith"></a>';
      document.querySelectorAll('.crumbband').forEach(f=>f.remove()); };   /* Dec 2026: Merchsmith's full footer (chrome.js) replaces the slim bar here too */
    const go=()=>{ sync(); new MutationObserver(sync).observe(document.body,{childList:true,subtree:true}); };
    document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go();
  }
})();

/* ms-dl-deeplink: #…&dl=<key> opens a page and starts its download (used by the PDF documents audit page).
   keys: sheet · detailed · print · pfdl · bkdoc · doc:<order doc key> */
(function(){ if(window.__msDL) return; window.__msDL=1; const m=location.hash.match(/[#&]dl=([^&]+)/); if(!m) return; const k=decodeURIComponent(m[1]); if(k==='pfdl') window.__wantPfdl=true;
  const sel=k==='sheet'?'#ttDownload':k==='detailed'?'#ttDownloadDetail':k==='print'?'[data-dprint]':k==='pfdl'?'[data-pfdl]':k==='bkdoc'?'[data-dl]':k.startsWith('doc:')?'[data-doc="'+k.slice(4).replace(/"/g,'')+'"]':null; if(!sel) return;
  let n=0; const iv=setInterval(()=>{ const el=document.querySelector(sel); if(el||++n>60){ clearInterval(iv); if(el){ history.replaceState(null,'',location.href.replace(/&?dl=[^&]+/,'').replace(/#$/,'')); window.__dlAuto=1; if(k.startsWith('doc:')) window.__docCapture=function(html){ document.open(); document.write(html.replace('</body>','<script>window.addEventListener("load",function(){ (document.fonts&&document.fonts.ready||Promise.resolve()).then(function(){ setTimeout(function(){ window.print(); },window.__pfBuild?1600:500); }); });<\/script></body>')); document.close(); }; el.click(); } } },300); })();
/* ms-do deep link (left-hand menu actions): #…&ms-do=<selector or button text> waits for the page to draw,
   then clicks that element (or focuses it, for a text box) and removes itself from the address. */
(function(){ if(window.__msDo) return; window.__msDo=1; const run=window.__msRunDo=function(){ const m=location.hash.match(/[#&]ms-do=([^&]+)/); if(!m) return; const k=decodeURIComponent(m[1]);
  const find=()=>{ if(/^[\[.#]/.test(k)){ try{ return document.querySelector(k); }catch(e){ return null; } }
    return [...document.querySelectorAll('button,a,[role="button"]')].find(b=>b.offsetParent!==null&&b.textContent.trim().replace(/^\+\s*/,'')===k)||null; };
  let n=0; const iv=setInterval(()=>{ const el=find(); if(el||++n>80){ clearInterval(iv);
    history.replaceState(null,'',location.href.replace(/&?ms-do=[^&]+/,'').replace(/#&/,'#').replace(/#$/,''));
    if(el){ if(/^(INPUT|TEXTAREA)$/.test(el.tagName)) el.focus(); else el.click(); } } },100); }; run(); })();
