/* ============================================================
   admin-dash.js — the Platform Admin dashboard (Merchsmith Admin.html #nav=overview), Dec 2026.
   Same pattern and look as the distributor dashboard (dist-dash.js) and the supplier dashboard (sup-dash.js):
     greeting with role · period picker (this month / 30 / 90 days / 12 months / a past month) · Today strip ·
     one section per Platform Admin menu area, in menu order, each with headline figures (each links to its page),
     a short "to do" list and a link to the full page:
       Distributors · Orders (platform orders) · Suppliers · Users · Products · Recommended range · Subscriptions · Team ·
       Sustainability · Notifications · Chats · Meetings · Calls · Emails · Activity
   The existing pieces keep their ids and owners and are moved into sections (not copied): #mrrSpark card and #planMix
   (admin-home.js) → Subscriptions, #admDash (dashboards.js finance) → Subscriptions, #admDashO (dashboards.js orders) → Orders,
   #actFeed → Activity. #statbar and the old grids are hidden; while a section is closed its pieces wait in a hidden holder.
   ROLE (Merchsmith team, admin-data.js A.team: Owner, Admin, Support, Billing) sets which sections show, their order, which open.
   Customise (show / hide / reorder, per person) · Owner and Admin: View as a role or a person (read-only, logged).
   Store: 'ms-adash-v1' {per, layouts:{<person>:{order,hidden,closed}}, viewAs:{role,person}, log:[]}
   Styling: MSDDASH.style() (dist-dash.js) plus the Today strip and period picker styles from home-page.js (copied below).
   window.MSADASH: SECTIONS · ROLE_LAYOUT · render()
   ============================================================ */
window.MSADASH=window.MSADASH||(function(){
  const KEY='ms-adash-v1', DAY=864e5, now=()=>Date.now();
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=1e6?(a/1e6).toFixed(1)+'M':a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  const fdt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const ftime=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const db=()=>Object.assign({per:'90',layouts:{},viewAs:null,log:[]},J(KEY,{}));
  const A=()=>window.ADMIN||{distributors:[],suppliers:[],team:[],activity:[],plans:[],stats:{}};
  let vOpen={}, justOpened=null;
  const NAV=k=>'#nav='+k, SUS='Merchsmith Sustainability.html?scope=platform';
  const SECTIONS=[
    {k:'distributors',t:'Distributors',nav:'distributors'},{k:'orders',t:'Orders',nav:'distributors',href:'Merchsmith Orders.html'},{k:'suppliers',t:'Suppliers',nav:'suppliers'},
    {k:'users',t:'Users',nav:'users'},{k:'products',t:'Products',nav:'products'},{k:'curated',t:'Recommended range',nav:'curated'},
    {k:'subscriptions',t:'Subscriptions',nav:'subscriptions'},{k:'team',t:'Team',nav:'team'},{k:'sus',t:'Sustainability',href:SUS},
    {k:'notif',t:'Notifications',href:'Merchsmith Notifications.html?scope=platform'},{k:'chats',t:'Chats',href:'Merchsmith Chats.html?scope=platform'},
    {k:'meetings',t:'Meetings',href:'Merchsmith Calendar.html?scope=platform'},{k:'calls',t:'Calls',href:'Merchsmith Calls.html?scope=platform'},
    {k:'emails',t:'Emails',href:'Merchsmith Emails.html?scope=platform'},{k:'activity',t:'Activity',nav:'overview'}];
  const hrefOf=S=>S.href||NAV(S.nav);
  // icons: copied from the Platform Admin rail at run time
  const RAIL={distributors:'[data-nav="distributors"]',orders:'[data-nav="subscriptions"]',suppliers:'[data-nav="suppliers"]',users:'[data-nav="users"]',products:'[data-nav="products"]',curated:'[data-nav="curated"]',
    subscriptions:'[data-nav="subscriptions"]',team:'[data-nav="team"]',sus:'[data-fly="sustainability"]',chats:'[data-fly="chats"]',meetings:'[data-fly="calendar"]',calls:'[data-fly="calls"]',emails:'[data-fly="emails"]',activity:'[data-nav="overview"]'};
  const OWN={orders:'<path d="M7 3h10l1 4H6zM6 7h12v13H6zM9.5 11h5M9.5 15h3"/>',notif:'<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0"/>'};
  function syncIcons(root){ root.querySelectorAll('.dd-ic[data-adic]').forEach(el=>{ const k=el.dataset.adic; let g=OWN[k]||'';
      if(!g){ const b=document.querySelector('#asideNav .anav'+RAIL[k]+' svg'); if(b){ const u=b.querySelector('use'); g=u?b.innerHTML:b.innerHTML; } }
      if(!g||el._g===g) return; el._g=g; el.innerHTML=`<svg class="icn" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g}</svg>`; }); }
  const ROLES=['Admin','Support','Billing'];
  const ROLE_LAYOUT={
    'Admin':SECTIONS.map((s,i)=>[s.k,i<4||s.k==='subscriptions']),
    'Support':[['distributors',1],['suppliers',1],['users',1],['products',1],['curated',0],['sus',1],['chats',1],['meetings',1],['calls',0],['emails',0],['notif',0],['activity',0]],
    'Billing':[['subscriptions',1],['distributors',1],['orders',1],['emails',1],['notif',0],['chats',0],['activity',0]]};
  const normRole=r=>{ r=String(r||''); if(/support|onboard|success/i.test(r)) return 'Support'; if(/billing|finance/i.test(r)) return 'Billing'; return 'Admin'; };
  const team=()=>(A().team||[]).filter(u=>u.status!=='deactivated');
  const personRoles=p=>{ if(!p) return ['Admin']; return [...new Set((p.roles&&p.roles.length?p.roles:[p.role]).map(normRole))]; };
  const roleLbl=(p,roles)=>p&&p.role==='Owner'?'Owner':roles.join(' + ');
  function roleLayout(roles){ const out=[], seen={}; roles.forEach(r=>(ROLE_LAYOUT[r]||ROLE_LAYOUT.Admin).forEach(([k,o])=>{ if(seen[k]==null){ seen[k]=out.length; out.push([k,!!o]); } else if(o) out[seen[k]][1]=true; })); return out; }
  function layoutFor(person,roles,useSaved){ const base=roleLayout(roles), keys=base.map(x=>x[0]), L=useSaved&&person?db().layouts[person]:null;
    if(!L) return base.map(([k,o])=>({k,open:o,hidden:false}));
    const order=(L.order||[]).filter(k=>keys.includes(k)).concat(keys.filter(k=>!(L.order||[]).includes(k)));
    return order.map(k=>({k,open:L.closed&&k in L.closed?!L.closed[k]:!!(base.find(x=>x[0]===k)||[])[1],hidden:!!(L.hidden||{})[k]})); }
  function saveLayout(person,list){ const o=db(); o.layouts[person]={order:list.map(x=>x.k),hidden:Object.fromEntries(list.filter(x=>x.hidden).map(x=>[x.k,true])),closed:Object.fromEntries(list.map(x=>[x.k,!x.open]))}; P(KEY,o); }

  /* ---------- period (as home-page.js) ---------- */
  const PER={'mtd':['This month',0],'30':['30 days',30],'90':['90 days',90],'365':['12 months',365]};
  const MON=d=>d.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  function range(){ const n=new Date(), p=String(db().per||'90');
    if(p==='mtd'){ const from=+new Date(n.getFullYear(),n.getMonth(),1), to=now()+DAY, pf=+new Date(n.getFullYear(),n.getMonth()-1,1); return {from,to,pf,pt:Math.min(pf+(to-from),from),sub:'this month so far'}; }
    const m=p.match(/^m:(\d{4})-(\d{2})$/); if(m){ const y=+m[1], mo=+m[2]-1, from=+new Date(y,mo,1), to=+new Date(y,mo+1,1); return {from,to,pf:+new Date(y,mo-1,1),pt:from,sub:MON(new Date(from))}; }
    const d=(PER[p]||PER['90'])[1], to=now()+DAY, from=to-d*DAY; return {from,to,pf:from-d*DAY,pt:from,sub:'last '+(PER[p]||PER['90'])[0]}; }
  const months=()=>{ const n=new Date(), out=[]; for(let i=1;i<=12;i++){ const d=new Date(n.getFullYear(),n.getMonth()-i,1); out.push(['m:'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),MON(d)]); } return out; };
  const inR=(t,a,b)=>t&&+t>=a&&+t<b;

  /* ---------- figures ---------- */
  const fig=(label,value,href,o)=>Object.assign({label,value,href},o||{});
  const todo=(t,s,href,o)=>Object.assign({t,s,href},o||{});
  const money=s=>{ const n=parseFloat(String(s||'').replace(/[^0-9.]/g,''))||0; return /M/.test(s)?n*1e6:/k/i.test(s)?n*1e3:n; };
  const sinceT=s=>{ const d=new Date('1 '+String(s||'')); return isNaN(d)?null:+d; };
  const lines=()=>{ try{ return window.MSDASH&&MSDASH.lines?MSDASH.lines():[]; }catch(e){ return []; } };
  const susPend=()=>{ try{ return window.MSSUSDATA&&MSSUSDATA.pending?MSSUSDATA.pending():J('ms-sus-pending',[]).filter(r=>r.status==='pending'); }catch(e){ return []; } };
  const curPend=()=>{ try{ return window.MSCAT&&MSCAT.pendingCurated?MSCAT.pendingCurated():[]; }catch(e){ return []; } };
  function missedCalls(){ const o=J('ms-calls-v1',null); if(!o||!o.log) return 0; const L=o.log.morgan||o.log.admin||[]; return (Array.isArray(L)?L:[]).filter(e=>e&&(e.outcome==='missed'||e.outcome==='voicemail')&&!e.seen).length; }
  const BUILD={
    distributors(c){ const D=A().distributors||[], act=D.filter(d=>d.status==='active'), pd=D.filter(d=>d.status==='past_due'), inv=D.filter(d=>d.status==='invited'||d.status==='pending'), nw=D.filter(d=>inR(sinceT(d.since),c.R.from,c.R.to));
      return {figs:[fig('Active distributors',act.length,NAV('distributors'),{sub:D.length+' in total'+(nw.length?' · '+nw.length+' new':'')}),fig('Past due',pd.length,NAV('distributors'),{warn:pd.length>0,sub:'Payment failed'}),
          fig('Customers',sum(D,d=>d.customers).toLocaleString('en-GB'),NAV('distributors'),{sub:'Across every store'}),fig('Invites not accepted',inv.length,NAV('distributors'),{warn:inv.length>0})],
        todo:D.filter(d=>d.flag).sort((a,b)=>({red:0,amber:1,grey:2}[a.flag.level]||3)-({red:0,amber:1,grey:2}[b.flag.level]||3)).slice(0,4).map(d=>todo(d.name,d.flag.note,NAV('distributors'),{warn:d.flag.level!=='grey',view:d.id}))
          .concat(inv.slice(0,2).map(d=>todo(d.name,'Invited · not accepted yet',NAV('distributors'))))}; },
    orders(c){ const L=lines(), cur=L.filter(z=>z.st!=='cancelled'&&inR(z.placed,c.R.from,c.R.to)), prv=L.filter(z=>z.st!=='cancelled'&&inR(z.placed,c.R.pf,c.R.pt)), late=L.filter(z=>z.st!=='cancelled'&&z.st!=='delivered'&&(z.late||z.risk));
      const ord=new Set(cur.map(z=>z.o.id)).size, gmv=sum(cur,z=>z.sell), pg=sum(prv,z=>z.sell);
      if(!L.length) return {panel:'admDashO',figs:[],todo:[],noEmpty:true};   // no live orders in this browser: the platform dashboard (estimates) says it all
      return {panel:'admDashO',figs:[fig('Orders placed',ord,'Merchsmith Orders.html',{sub:c.R.sub}),fig('Order value',gbp(gmv),'Merchsmith Orders.html',{sub:pg?'was '+gbp(pg):c.R.sub}),fig('Late or at risk',late.length,'Merchsmith Orders.html',{warn:late.length>0,sub:'Product lines'})],
        todo:late.slice(0,4).map(z=>todo((z.o.ref||'Order')+' · '+z.l.name,(z.o.distributor||'Mojo Promotions')+' · '+z.cust+(z.late?' · late':' · at risk'),'Merchsmith Orders.html#order='+z.o.id+'&item='+z.i,{warn:!!z.late}))}; },
    suppliers(){ const S=A().suppliers||[], act=S.filter(s=>s.status==='active'), pend=S.filter(s=>s.status!=='active');
      return {figs:[fig('Active suppliers',act.length,NAV('suppliers'),{sub:S.length+' in total'}),fig('Awaiting setup',pend.length,NAV('suppliers'),{warn:pend.length>0,sub:'Invited or pending'}),fig('Products from feeds',sum(S,s=>s.products).toLocaleString('en-GB'),NAV('products'))],
        todo:pend.slice(0,4).map(s=>todo(s.name,(s.status==='pending'?'Setup pending':'Invited')+' · '+(s.feed||''),NAV('suppliers'),{warn:1}))}; },
    users(){ const D=A().distributors||[], T=A().team||[], inv=T.filter(u=>u.status==='invited');
      return {figs:[fig('Distributor users',sum(D,d=>d.users),NAV('users'),{sub:'Seats in use'}),fig('Merchsmith team',T.filter(u=>u.status==='active').length,NAV('team')),fig('Team invites pending',inv.length,NAV('team'),{warn:inv.length>0})],
        todo:inv.map(u=>todo(u.n,'Invited to the Merchsmith team · '+u.role,NAV('team')))}; },
    products(){ const st=window.MSCAT&&MSCAT.stats?MSCAT.stats():{products:0,suppliers:0,curated:0,promoted:0};
      return {figs:[fig('Products',Number(st.products||0).toLocaleString('en-GB'),NAV('products'),{sub:'In the product database'}),fig('Suppliers with products',st.suppliers||0,NAV('suppliers')),fig('In the Recommended range',st.curated||0,NAV('curated'))],todo:[]}; },
    curated(){ const st=window.MSCAT&&MSCAT.stats?MSCAT.stats():{curated:0,promoted:0}, pend=curPend();
      return {figs:[fig('Recommended',st.curated||0,NAV('curated')),fig('Featured',st.promoted||0,NAV('curated')),fig('Awaiting the supplier',pend.length,NAV('curated'),{sub:'Proposed, not accepted yet'})],
        todo:pend.slice(0,4).map(p=>todo(p.name,'Waiting for '+p.supplier+' to accept',NAV('curated')))}; },
    subscriptions(){ const D=A().distributors||[], st=A().stats||{}, ser=A().mrrSeries||[], g=ser.length>1&&ser[0]?Math.round((ser[ser.length-1]-ser[0])/ser[0]*100):null, pd=D.filter(d=>d.status==='past_due');
      return {panel:'subs',figs:[fig('Platform MRR',st.mrr||'—',NAV('subscriptions'),{sub:g!=null?(g>=0?'▲ ':'▼ ')+Math.abs(g)+'% over 12 months':''}),fig('GMV (12 months)',st.gmv||'—',NAV('subscriptions')),fig('Past due',gbp(sum(pd,d=>money(d.mrr))),NAV('subscriptions'),{warn:pd.length>0,sub:pd.length+' distributor'+(pd.length===1?'':'s')})],
        todo:pd.map(d=>todo(d.name,(d.flag&&d.flag.note)||'Payment failed',NAV('subscriptions'),{warn:1}))}; },
    team(){ const T=A().team||[], inv=T.filter(u=>u.status==='invited');
      return {figs:[fig('Team members',T.filter(u=>u.status==='active').length,NAV('team')),fig('Invited',inv.length,NAV('team'),{warn:inv.length>0})],todo:inv.map(u=>todo(u.n,'Invited · '+u.role+' · not accepted yet',NAV('team')))}; },
    sus(){ const R=susPend();
      return {panel:'sus',figs:[fig('Changes to review',R.length,SUS+'#tab=review',{warn:R.length>0,sub:'Submitted by suppliers'})],
        todo:R.slice(0,4).map(r=>todo((r.supplier||'Supplier')+' · '+(r.type==='supplier'?'certification':(r.rec&&r.rec.name)||r.pid||'product'),'Submitted '+fdt(r.at)+(r.evidence?' · with evidence':''),SUS+'#tab=review',{warn:+new Date(r.at)<now()-3*DAY}))}; },
    notif(){ const NL=((J('ms-notif-v1',{}).items||{}).admin||[]).filter(x=>!x.read&&!x.snoozeUntil).sort((a,b)=>(b.imp?1:0)-(a.imp?1:0)||new Date(b.at)-new Date(a.at));
      return {figs:[fig('Unread',NL.length,'Merchsmith Notifications.html?scope=platform'),fig('Important',NL.filter(x=>x.imp).length,'Merchsmith Notifications.html?scope=platform',{warn:NL.some(x=>x.imp)})],
        todo:NL.slice(0,4).map(x=>todo(x.title,x.body||'',x.href||'Merchsmith Notifications.html?scope=platform',{warn:!!x.imp}))}; },
    chats(c){ const S=J('ms-chat-v2',null), id=chatId(c.who), H='Merchsmith Chats.html?scope=platform'; if(!S||!S.convs) return {figs:[fig('Unread chats',0,H)],todo:[]};
      const mute=(S.mutes||{})[id]||[], rd=cid=>((S.reads||{})[id]||{})[cid]||'1970-01-01';
      const C=Object.values(S.convs).filter(x=>(x.members||[]).includes(id)&&!mute.includes(x.id)).map(x=>{ const M=((S.msgs||{})[x.id]||[]).filter(m=>!m.sys), last=M[M.length-1]; return {x,last,un:M.filter(m=>m.from!==id&&m.at>rd(x.id)).length,name:x.title||x.name||(x.members||[]).filter(m=>m!==id).join(', ')}; });
      const unread=C.filter(x=>x.un&&x.last), old=unread.filter(x=>+new Date(x.last.at)<now()-DAY);
      return {figs:[fig('Unread chats',unread.length,H,{sub:sum(unread,x=>x.un)+' messages'}),fig('Waiting over 24h',old.length,H,{warn:old.length>0})],
        todo:unread.slice(0,4).map(x=>todo(chatName(x.name),'“'+String(x.last.t||'').slice(0,70)+'” · '+ftime(x.last.at),H,{warn:+new Date(x.last.at)<now()-DAY}))}; },
    meetings(c){ let E=[]; try{ E=window.MSCAL&&MSCAL.events?MSCAL.events():(J('ms-cal-v1',{}).events||[]); }catch(e){ E=J('ms-cal-v1',{}).events||[]; } const H='Merchsmith Calendar.html?scope=platform';
      const id=chatId(c.who), mine=E.filter(e=>e&&e.start&&(e.organiser===id||(e.attendees||[]).some(a=>a.id===id&&a.status!=='declined')));
      const today=mine.filter(e=>new Date(e.start).toDateString()===new Date().toDateString()), next=mine.filter(e=>+new Date(e.start)>now()).sort((a,b)=>new Date(a.start)-new Date(b.start))[0];
      return {figs:[fig('Meetings today',today.length,H,{sub:next?'Next: '+ftime(next.start)+(new Date(next.start).toDateString()===new Date().toDateString()?'':' '+fdt(next.start)):'Nothing booked'})],
        todo:today.filter(e=>+new Date(e.start)>now()).slice(0,3).map(e=>todo(e.title,'Today '+ftime(e.start),H))}; },
    calls(){ const mc=missedCalls(), H='Merchsmith Calls.html?scope=platform'; return {figs:[fig('Missed calls',mc,H,{warn:mc>0,sub:'Including voicemails'})],todo:mc?[todo('Return calls',mc+' missed or voicemail',H,{warn:1})]:[]}; },
    emails(){ const o=J('ms-email-v1',{}), S=((o.sent||{}).merchsmith)||[], b=S.filter(e=>e.status==='bounced'), r=S.reduce((n,e)=>n+(e.replies||[]).filter(x=>!x.seen).length,0), H='Merchsmith Emails.html?scope=platform';
      return {figs:[fig('Replies waiting',r,H),fig('Bounced',b.length,H,{warn:b.length>0})],todo:b.slice(0,3).map(e=>todo(e.to||e.subject||'Email','Bounced: check the address',H,{warn:1}))}; },
    activity(){ return {panel:'activity',figs:[],todo:[],noEmpty:true}; }};
  function chatId(n){ try{ const L=window.MSChat&&MSChat.people; const X=Array.isArray(L)?L:L?Object.values(L):[]; const p=X.find(x=>(x.name||x.n)===n); if(p) return p.id; }catch(e){} return String(n||'').split(/\s+/)[0].toLowerCase(); }
  function chatName(s){ try{ const L=window.MSChat&&MSChat.people; const X=Array.isArray(L)?L:L?Object.values(L):[]; return String(s).split(', ').map(id=>{ const p=X.find(x=>x.id===id); return p?(p.name||p.n):id; }).join(', '); }catch(e){ return s; } }

  function today(c){ const D=A().distributors||[], S=A().suppliers||[], T=A().team||[], pd=D.filter(d=>d.status==='past_due'), red=D.filter(d=>d.flag&&d.flag.level==='red');
    const inv=D.filter(d=>d.status==='invited'||d.status==='pending').length+S.filter(s=>s.status!=='active').length+T.filter(u=>u.status==='invited').length;
    let un=0; try{ un=BUILD.chats(c).figs[0].value||0; }catch(e){}
    const L=lines().filter(z=>z.st!=='cancelled'&&z.st!=='delivered'&&z.late);
    return [{n:pd.length,t:'Payments failed',s:'Distributors past due',href:NAV('subscriptions'),ic:'inv',lvl:pd.length?'hot':''},
      {n:red.length,t:'Accounts under review',s:'Suspended or flagged red',href:NAV('distributors'),ic:'late',lvl:'hot'},
      {n:susPend().length,t:'Sustainability changes to review',s:'Submitted by suppliers',href:SUS+'#tab=review',ic:'appr'},
      {n:inv,t:'Invites not accepted',s:'Distributors, suppliers and team',href:NAV('distributors'),ic:'send'},
      {n:L.length,t:'Late orders',s:'Across every distributor',href:'Merchsmith Orders.html',ic:'truck'},
      {n:un,t:'Unread chats',s:'Messages waiting for you',href:'Merchsmith Chats.html?scope=platform',ic:'chat'},
      {n:missedCalls(),t:'Missed calls',s:'Including voicemails',href:'Merchsmith Calls.html?scope=platform',ic:'call'}]; }
  const TIC={inv:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',late:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',appr:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',truck:'<path d="M14 18V6H2v12h2M14 9h4l4 4v5h-2M8 18h8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',chat:'<path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/>',call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',ok:'<path d="M20 6 9 17l-5-5"/>'};
  const tic=k=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TIC[k]||''}</svg>`;
  function todayHTML(items){ const it=items.filter(x=>x&&x.n>0);
    return `<section class="hd-today" aria-label="Today"><div class="hd-th"><b>Today</b><span>${it.length?it.length+' thing'+(it.length===1?'':'s')+' need'+(it.length===1?'s':'')+' you':'All clear'}</span></div>
      ${it.length?`<div class="hd-ti">${it.map(x=>`<a href="${esc(x.href)}" class="${x.lvl||''}"${/^#nav=/.test(x.href)?` data-adgo="${esc(x.href.slice(5))}"`:''}><span class="hd-tic">${tic(x.ic)}</span><b>${x.n}</b><span><span>${esc(x.t)}</span>${x.s?`<small>${esc(x.s)}</small>`:''}</span></a>`).join('')}</div>`:`<p class="hd-clear">${tic('ok')} Nothing needs you right now.</p>`}</section>`; }

  /* ---------- render ---------- */
  function me(){ const g=(window.MSID&&MSID.get?MSID.get():{})||{}, who=g.who||'Morgan Slade', rec=team().find(u=>u.n===who); return {who,rec,roles:personRoles(rec||{role:g.role}),real:normRole(rec?rec.role:g.role)}; }
  function sectionsHTML(c){ const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null;
    const viewing=va&&(va.person||va.role), vp=va&&va.person?team().find(u=>u.n===va.person):null;
    const roles=vp?personRoles(vp):va&&va.role?[va.role]:c.roles, who=vp?vp.n:va&&va.role?null:c.who;
    const lay=layoutFor(who,roles,!(va&&va.role&&!va.person)).filter(x=>!x.hidden), cx=Object.assign({},c,{roles,who:who||c.who}), T=team();
    const bar=adm?`<div class="dd-va"><span>Dashboard</span><select data-adrole aria-label="View a role’s dashboard"><option value="">My dashboard</option>${ROLES.map(r=>`<option value="${esc(r)}"${va&&va.role===r&&!va.person?' selected':''}>${esc(r)} dashboard</option>`).join('')}</select>
        <select data-adperson aria-label="View a person’s dashboard"><option value="">View as a person…</option>${T.filter(u=>u.n!==c.who).map(u=>`<option value="${esc(u.n)}"${va&&va.person===u.n?' selected':''}>${esc(u.n)} · ${esc(u.role)}</option>`).join('')}</select>
        ${viewing?'':`<button type="button" class="dd-cust" data-adcust>Customise</button>`}</div>`:`<div class="dd-va"><span>Your dashboard · ${esc(roles.join(' + '))}</span><button type="button" class="dd-cust" data-adcust>Customise</button></div>`;
    const banner=viewing?`<div class="dd-vb"><b>${vp?'Viewing as '+esc(vp.n)+' · '+esc(vp.role):'Viewing the '+esc(va.role)+' dashboard'}</b><span>${vp?'Their layout, chats and meetings. Read-only; this view is logged.':'The default layout for this role. Read-only.'}</span><button type="button" data-adback>Back to my dashboard</button></div>`:'';
    const secs=lay.map(x=>{ const S=SECTIONS.find(s=>s.k===x.k); if(!S) return ''; let d={figs:[],todo:[]}; try{ d=BUILD[x.k](cx); }catch(e){ console.error(e); }
      const open=viewing&&x.k in vOpen?vOpen[x.k]:x.open, nT=d.todo.length, hot=d.todo.some(t=>t.warn), H=hrefOf(S), go=h=>/^#nav=/.test(h)?` data-adgo="${esc(h.slice(5))}"`:'';
      return `<section class="dd-sec${open?' open':''}${justOpened===x.k?' dd-anim':''}" data-ddsec="${x.k}"><header><button type="button" class="dd-tg" data-adtg="${x.k}" aria-expanded="${open}"><span class="dd-ic" data-adic="${x.k}"></span><h2>${esc(S.t)}</h2>${nT?`<span class="dd-cnt${hot?' hot':''}" title="${nT} to do">${nT>5?'5+':nT}</span>`:''}${!open&&d.figs[0]?`<span class="dd-peek">${esc(d.figs[0].label)}: <b>${esc(d.figs[0].value)}</b></span>`:''}<i class="dd-chev" aria-hidden="true"></i></button><a href="${esc(H)}"${go(H)}>Open ${esc(S.t)} ›</a></header>
        ${open?`<div class="dd-body">${d.panel?`<div class="dd-panel" data-adpanel="${d.panel}"></div>`:''}${d.figs.length?`<div class="dd-figs">${d.figs.map(f=>`<a class="dd-fig${f.warn?' warn':''}" href="${esc(f.href||H)}"${go(f.href||H)}><span>${esc(f.label)}</span><b>${esc(f.value)}</b>${f.sub?`<small>${esc(f.sub)}</small>`:''}</a>`).join('')}</div>`:''}
          ${d.todo.length?`<div class="dd-todo"><h3>To do</h3>${d.todo.slice(0,5).map((t,n)=>`<a href="${esc(t.href||H)}"${go(t.href||H)}${t.view?` data-adview="${esc(t.view)}"`:''} style="--n:${n}"><i class="${t.warn?'w':''}"></i><span><b>${esc(t.t)}</b><small>${esc(t.s||'')}</small></span><em aria-hidden="true">›</em></a>`).join('')}</div>`:d.panel||d.noEmpty?'':`<p class="dd-none dd-clear"><span>✓</span>All clear here.</p>`}</div>`:''}</section>`; }).join('');
    justOpened=null;
    return `${bar}${banner}<div class="dd-secs${viewing?' ro':''}">${secs||'<p class="dd-none">No sections are shown. Use Customise to bring them back.</p>'}</div>`; }

  // the existing pieces (kept alive, moved between the hidden holder and their section)
  const PIECES={admDashO:()=>[document.getElementById('admDashO')],subs:()=>[document.querySelector('#panel-overview .ovchart'),document.getElementById('admPlanCard'),document.getElementById('admDash')],activity:()=>[document.getElementById('admActCard')],sus:()=>[document.getElementById('susDash')]};
  function holder(){ let h=document.getElementById('adHold'); if(!h){ h=document.createElement('div'); h.id='adHold'; h.style.display='none'; document.getElementById('panel-overview').appendChild(h); } return h; }
  function park(){ const h=holder(); Object.values(PIECES).forEach(f=>f().forEach(n=>{ if(n&&n.parentNode!==h) h.appendChild(n); })); }
  function place(root){ root.querySelectorAll('[data-adpanel]').forEach(el=>{ const k=el.dataset.adpanel; (PIECES[k]?PIECES[k]():[]).forEach(n=>{ if(n) el.appendChild(n); }); }); }

  let booted=false;
  function boot(){ const ov=document.getElementById('panel-overview'); if(!ov||!window.ADMIN) return false; if(booted) return true; booted=true;
    if(window.MSDDASH&&MSDDASH.style) MSDDASH.style(); style();
    // keep the existing cards (their ids and the code that fills them) and wrap plan mix and activity so they can move
    const pm=document.getElementById('planMix'), af=document.getElementById('actFeed');
    if(pm&&!document.getElementById('admPlanCard')){ const card=pm.closest('.ovcard'); if(card) card.id='admPlanCard'; }
    if(af&&!document.getElementById('admActCard')){ const card=af.closest('.ovcard'); if(card) card.id='admActCard'; }
    const hd=ov.querySelector('.phead'); if(hd&&!hd.querySelector('[data-adctl]')){ const t=hd.querySelector('.ptitle'); const w=document.createElement('div'); w.className='ad-hl'; t.parentNode.insertBefore(w,t); w.appendChild(t);
      const sub=document.createElement('div'); sub.className='ad-sub'; sub.dataset.adsub=''; w.appendChild(sub);
      const ctl=document.createElement('div'); ctl.className='hd-ctl'; ctl.dataset.adctl=''; const btn=hd.querySelector('#qInvite'); hd.insertBefore(ctl,btn); }
    park();
    const m=document.createElement('div'); m.id='adMain'; m.className='dd'; const sb=document.getElementById('statbar'); ov.insertBefore(m,sb);
    // their own CSS sets display, so hide with an inline style rather than the hidden attribute
    const off=e=>{ if(e) e.style.display='none'; };
    off(document.getElementById('statbar')); ov.querySelectorAll('.ovgrid,.ovgrid2').forEach(off);
    [...ov.querySelectorAll('h2.ptitle')].forEach(h=>{ if(/Orders across the platform|Subscription finance/.test(h.textContent)) off(h); });
    return true; }

  function render(){ if(!boot()) return; const ov=document.getElementById('panel-overview'), m=document.getElementById('adMain'), o=db(), u=me(), R=range();
    const hr=new Date().getHours(); const t=ov.querySelector('.phead .ptitle'); if(t) t.textContent=(hr<12?'Good morning':hr<18?'Good afternoon':'Good evening')+', '+u.who.split(' ')[0];
    const sub=ov.querySelector('[data-adsub]'); if(sub) sub.textContent=roleLbl(u.rec,u.roles)+' · Merchsmith';
    const ctl=ov.querySelector('[data-adctl]'); if(ctl) ctl.innerHTML=`<div class="hd-seg" role="group" aria-label="Period">${Object.entries(PER).map(([k,v])=>`<button type="button" class="${o.per===k?'on':''}" data-adper="${k}" aria-pressed="${o.per===k}">${v[0]}</button>`).join('')}
        <select class="hd-mon${/^m:/.test(o.per)?' on':''}" data-admon aria-label="Pick a month"><option value="">Pick a month</option>${months().map(([k,l])=>`<option value="${k}"${o.per===k?' selected':''}>${l}</option>`).join('')}</select></div>`;
    const c={R,who:u.who,roles:u.roles,realRole:u.real};
    park(); m.innerHTML=todayHTML(today(c))+sectionsHTML(c); place(m); wire(m,c); syncIcons(m);
    ctl&&ctl.querySelectorAll('[data-adper]').forEach(b=>b.onclick=()=>{ const x=db(); x.per=b.dataset.adper; P(KEY,x); render(); });
    const mo=ctl&&ctl.querySelector('[data-admon]'); if(mo) mo.onchange=()=>{ if(!mo.value) return; const x=db(); x.per=mo.value; P(KEY,x); render(); }; }

  function wire(el,c){ const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null, viewing=va&&(va.person||va.role);
    const setVA=v=>{ vOpen={}; const x=db(); x.viewAs=v; if(v) x.log=[{at:new Date().toISOString(),by:c.who,viewed:v.person||v.role+' dashboard'}].concat(x.log||[]).slice(0,200); P(KEY,x); render(); };
    const r=el.querySelector('[data-adrole]'); if(r) r.onchange=()=>setVA(r.value?{role:r.value}:null);
    const p=el.querySelector('[data-adperson]'); if(p) p.onchange=()=>setVA(p.value?{person:p.value}:null);
    const b=el.querySelector('[data-adback]'); if(b) b.onclick=()=>setVA(null);
    el.querySelectorAll('[data-adtg]').forEach(t=>t.onclick=()=>{ const opening=t.getAttribute('aria-expanded')!=='true'; justOpened=opening?t.dataset.adtg:null; if(viewing){ vOpen[t.dataset.adtg]=opening; return render(); } const L=layoutFor(c.who,c.roles,true), x=L.find(y=>y.k===t.dataset.adtg); if(x) x.open=!x.open; saveLayout(c.who,L); render(); });
    const cu=el.querySelector('[data-adcust]'); if(cu) cu.onclick=()=>customise(c);
    // in-page links (#nav=…): switch panel the way the rail does; a flagged distributor opens its drawer
    el.querySelectorAll('[data-adgo]').forEach(a=>a.onclick=e=>{ e.preventDefault(); const v=a.dataset.adview; if(v){ const row=document.querySelector('[data-view="'+v+'"]'); if(row){ row.click(); return; } } const n=document.querySelector('#asideNav .anav[data-nav="'+a.dataset.adgo+'"]'); if(n) n.click(); }); }

  function customise(c){ let L=layoutFor(c.who,c.roles,true); const w=document.createElement('div'); w.className='dd-scrim';
    const draw=()=>{ w.innerHTML=`<div class="dd-m" role="dialog" aria-modal="true" aria-label="Customise your dashboard"><h3>Customise your dashboard</h3><p>Show, hide and reorder sections. Your role sets the starting layout; this only changes yours.</p>
      <ol>${L.map((x,i)=>{ const S=SECTIONS.find(s=>s.k===x.k); return `<li><label><input type="checkbox" data-adshow="${i}"${x.hidden?'':' checked'}> ${esc(S.t)}</label><span><button type="button" data-adup="${i}" aria-label="Move ${esc(S.t)} up"${i?'':' disabled'}>↑</button><button type="button" data-addn="${i}" aria-label="Move ${esc(S.t)} down"${i<L.length-1?'':' disabled'}>↓</button></span></li>`; }).join('')}</ol>
      <div class="dd-ma"><button type="button" data-ddreset>Reset to my role’s layout</button><span></span><button type="button" data-adx>Cancel</button><button type="button" class="go" data-adok>Save</button></div></div>`;
      w.querySelectorAll('[data-adshow]').forEach(i=>i.onchange=()=>{ L[+i.dataset.adshow].hidden=!i.checked; });
      w.querySelectorAll('[data-adup]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.adup; [L[i-1],L[i]]=[L[i],L[i-1]]; draw(); });
      w.querySelectorAll('[data-addn]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.addn; [L[i+1],L[i]]=[L[i],L[i+1]]; draw(); });
      w.querySelector('[data-ddreset]').onclick=()=>{ L=layoutFor(c.who,c.roles,false); draw(); };
      w.querySelector('[data-adx]').onclick=()=>w.remove();
      w.querySelector('[data-adok]').onclick=()=>{ saveLayout(c.who,L); w.remove(); render(); }; };
    draw(); document.body.appendChild(w); w.addEventListener('mousedown',e=>{ if(e.target===w) w.remove(); }); }

  // Today strip and period picker: the same rules as home-page.js (copied, Admin doesn't load it)
  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  #panel-overview .phead{align-items:center;gap:12px;flex-wrap:wrap;} .ad-hl{display:flex;flex-direction:column;margin-right:auto;} .ad-sub{font-size:13.5px;color:var(--ink-3);margin-top:2px;}
  .hd-ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  .hd-seg{display:inline-flex;gap:2px;background:#fff;border:1.5px solid var(--line-soft);border-radius:11px;padding:3px;}
  .hd-seg button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 11px;border-radius:8px;cursor:pointer;white-space:nowrap;} .hd-seg button.on{background:var(--periwinkle-deep);color:#fff;}
  .hd-mon{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 8px;border-radius:8px;cursor:pointer;max-width:150px;} .hd-mon.on{background:var(--periwinkle-deep);color:#fff;}
  .hd-today{background:linear-gradient(135deg,var(--periwinkle-deep,#5860A6) 0%,var(--periwinkle,#7B85C5) 100%);color:#fff;border-radius:18px;padding:16px 18px;margin:8px 0 0;box-shadow:0 10px 30px color-mix(in srgb,var(--periwinkle-deep,#5860A6) 22%,transparent);}
  .hd-th{display:flex;align-items:baseline;gap:10px;margin:0 2px 12px;} .hd-th b{font-family:var(--serif);font-weight:500;font-size:22px;} .hd-th span{font-size:13px;opacity:.85;}
  .hd-ti{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;}
  .hd-ti a{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:10px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);border-radius:13px;padding:11px 13px;color:#fff;text-decoration:none;}
  .hd-ti a:hover{background:rgba(255,255,255,.2);} .hd-ti a.hot{background:#fff;color:var(--ink);border-color:#fff;} .hd-ti a.hot .hd-tic{background:#fdecec;color:#d92d20;}
  .hd-tic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);}
  .hd-ti b{font-family:var(--serif);font-weight:500;font-size:28px;line-height:1;} .hd-ti a>span:last-child{display:flex;flex-direction:column;min-width:0;} .hd-ti a>span>span{font-size:13px;font-weight:700;line-height:1.3;} .hd-ti small{font-size:11.5px;opacity:.8;line-height:1.35;}
  .hd-clear{display:flex;align-items:center;gap:8px;margin:0 2px 2px;font-size:14px;}
  #adMain{margin-top:14px;} #adMain .dd-panel{display:flex;flex-direction:column;gap:12px;} #adMain .dd-panel .ovcard{margin:0;box-shadow:none;border:1px solid var(--line-soft);}
  #adMain .dd-ic .icn{width:21px;height:21px;}`; document.head.appendChild(s); }

  // draw once the admin console is shown (admin-page.js signs in first), and again when late data arrives
  function start(){ const app=document.getElementById('app'); const go=()=>{ if(document.getElementById('panel-overview')) render(); };
    if(app&&window.MutationObserver){ new MutationObserver(()=>{ if(app.classList.contains('on')) go(); }).observe(app,{attributes:true,attributeFilter:['class']}); }
    go(); window.addEventListener('load',()=>setTimeout(go,400),{once:true}); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
  return {SECTIONS,ROLE_LAYOUT,render};
})();
