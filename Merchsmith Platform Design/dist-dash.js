/* ============================================================
   dist-dash.js — the distributor dashboard, by role and by menu section (Nov 2026)
   Home (distributor): Today strip (home-page.js), then one section per menu area, in menu order:
   Leads · Projects · Orders · Organisations · Store · Finance · Sustainability · Notifications ·
   Chats · Meetings · Calls · Emails. Each section: 2–3 headline figures (each links to its page),
   a short "to do" list, and a link to the full page.
   ROLE decides which sections show, their order, which start open and which figures lead:
     Admin — everything · Account Manager — Orders (gross profit v target, products sold) first ·
     Sales Manager — as Account Manager, plus Finance showing the team's sales, gross profit, margin and each AM v target ·
     Production — Orders (delivered, on time) + Chats + Emails · Studio — Projects (visuals, proofs) ·
     Finance — Finance (overdue sales / supplier invoices).
   A person holding several roles (user.roles) gets the sections of all of them.
   Each person can collapse, reorder and hide sections (Customise); saved per person.
   Admins: "View as" a role (its default layout) or a person (their layout and their work), read-only,
   with a bar across the top and every view logged.
   Store: 'ms-ddash-v1' {layouts:{<person>:{order:[],hidden:{},closed:{}}}, viewAs:{role,person}, log:[]}
   window.MSDDASH: SECTIONS · ROLE_LAYOUT · html(ctx) · wire(root,rerender) · layoutFor(person,role)
   Data: Leads (MSLEADS), Projects (DPROJ items: idea = visual needed; past idea = visual done; past quote =
   proof done; changes = 'proof_changes' notifications), Orders (MSDASH.lines), Organisations (MSLEAD, ORG_DATA),
   Store (MSCAT range + added dates), Finance (overdue sales from orders; supplier invoices via MSFINT.supRows:
   'overdue' and 'differs'), Notifications ('ms-notif-v1'), Chats ('ms-chat-v2' unread per person), Meetings
   (MSCAL.events: today, and past 14 days with no notes), Calls ('ms-calls-v1'), Emails ('ms-email-v1').
   ============================================================ */
window.MSDDASH=window.MSDDASH||(function(){
  const KEY='ms-ddash-v1', DAY=864e5, now=()=>Date.now();
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  let vOpen={}, justOpened=null; // section open/closed while viewing as someone (not saved)
  const db=()=>Object.assign({layouts:{},viewAs:null,log:[]},J(KEY,{}));
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  const ORD='Merchsmith Orders.html', FIN='Merchsmith Finance.html', ORGS='Merchsmith Organisations.html', LEADS='Merchsmith Leads.html', PROJ='Merchsmith Distributor Projects.html', PROJ1='Merchsmith Project - Autumn Giveaways.html';
  const SECTIONS=[
    {k:'leads',t:'Leads',href:LEADS},{k:'projects',t:'Projects',href:PROJ},{k:'orders',t:'Orders',href:ORD},
    {k:'orgs',t:'Organisations',href:ORGS},{k:'store',t:'Store',href:'Merchsmith Store.html'},{k:'finance',t:'Finance',href:FIN},
    {k:'sus',t:'Sustainability',href:'Merchsmith Sustainability.html'},{k:'notif',t:'Notifications',href:'Merchsmith Notifications.html'},
    {k:'chats',t:'Chats',href:'Merchsmith Chats.html'},{k:'meetings',t:'Meetings',href:'Merchsmith Calendar.html'},
    {k:'calls',t:'Calls',href:'Merchsmith Calls.html'},{k:'emails',t:'Emails',href:'Merchsmith Emails.html'}];
  // icons: the same drawings as the left menu (sidebar.js I map); keep in step if those change
  const IC={lead:'<path d="M4 13l2.5-7.5A2 2 0 0 1 8.4 4h7.2a2 2 0 0 1 1.9 1.5L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h4.5l1.5 2.5h4l1.5-2.5H20"/>',
    merch:'<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9"/>', orders:'<path d="M7 3h10l1 4H6zM6 7h12v13H6zM9.5 11h5M9.5 15h3"/>',
    org:'<path d="M4 21V6l6-2.5V21M10 21V8.5L20 6v15M4 21h17M8 8H6m4 0H8m-2 3.5H6m4 0H8M6 15h2m6-4.5h2m-2 4h2"/>',
    store:'<path d="M4 9.5 5.5 5h13L20 9.5M4 9.5h16M4 9.5v10.5h16V9.5M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M9 20v-5h4v5"/>',
    doc:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 16.5h6"/>',
    tree:'<g transform="translate(1.5 1.5) scale(.1167) translate(-75 -75)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M170.8 253.0C175.6 250.0 176.3 247.2 175.3 234.8L174.5 224.0L192.0 224.0C204.0 223.9 210.7 223.5 213.3 222.6C222.9 219.1 228.6 210.9 228.4 200.5C228.4 195.1 226.2 189.1 207.1 141.5C195.4 112.3 184.8 86.8 183.5 84.8C182.1 82.8 178.9 79.8 176.3 78.3C172.3 76.0 170.4 75.5 165.0 75.5C160.8 75.6 157.4 76.2 155.3 77.3C147.3 81.6 146.6 82.9 123.5 140.2C103.7 189.3 101.6 195.1 101.6 200.5C101.5 210.9 107.1 219.1 116.7 222.6C119.3 223.5 126.1 223.9 138.3 224.0C154.8 224.0 156.1 224.1 155.6 225.8C155.4 226.7 154.8 231.6 154.5 236.6C153.9 244.0 154.1 246.3 155.4 248.8C158.5 254.7 165.0 256.5 170.8 253.0ZM119.6 204.8C118.7 203.6 118.0 201.7 118.0 200.7C118.0 197.6 159.9 94.6 161.7 93.2C164.4 91.3 167.8 91.8 169.5 94.4C171.8 97.8 212.0 198.6 212.0 200.8C212.0 201.8 211.3 203.6 210.4 204.8C208.9 206.9 208.4 207.0 191.0 207.0L173.1 207.0L172.6 203.8C172.3 202.0 171.3 193.3 170.5 184.5C168.7 167.2 166.2 148.9 165.5 148.1C165.2 147.9 164.8 147.9 164.6 148.1C163.9 148.8 161.2 168.5 159.5 186.0C158.6 195.1 157.6 203.5 157.4 204.8C157.0 207.0 156.8 207.0 139.0 207.0C121.6 207.0 121.1 206.9 119.6 204.8Z"/></g>',
    bell:'<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0"/>', chat:'<path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/>',
    cal:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2"/>',
    phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'};
  const SIC={leads:'lead',projects:'merch',orders:'orders',orgs:'org',store:'store',finance:'doc',sus:'tree',notif:'bell',chats:'chat',meetings:'cal',calls:'phone',emails:'mail'};
  const icon=k=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[SIC[k]]||''}</svg>`;
  // use exactly the drawing the left menu shows (it may be swapped for the Lucide set by ui-polish-icons.js)
  const RAIL={leads:'leads',projects:'proj',orders:'ord',orgs:'orgs',store:'store',finance:'fin',sus:'sus',chats:'chat',meetings:'cal',calls:'calls',emails:'email'};
  function syncIcons(root){ (root||document).querySelectorAll('.dd-ic[data-ddic]').forEach(el=>{ const k=el.dataset.ddic, src=k==='notif'?document.querySelector('.nt-bell svg'):document.querySelector('.ms-rbtn[data-k="'+RAIL[k]+'"] svg'); if(!src) return; const g=src.innerHTML; if(el._g===g) return; el._g=g;
      el.innerHTML=`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g}</svg>`; }); }
  const ROLES=['Admin','Sales Manager','Account Manager','Production Manager','Studio','Finance'];
  // [section, starts open]; sections not listed are hidden for that role
  const ROLE_LAYOUT={
    'Admin':SECTIONS.map((s,i)=>[s.k,i<6]),
    // Sales Manager: an Account Manager who also sees the team's sales and profit (Finance section, team figures)
    'Sales Manager':[['orders',1],['finance',1],['leads',1],['projects',1],['orgs',1],['chats',1],['meetings',1],['calls',0],['emails',0],['notif',0],['store',0],['sus',0]],
    'Account Manager':[['orders',1],['leads',1],['projects',1],['orgs',1],['chats',1],['meetings',1],['calls',0],['emails',0],['notif',0],['store',0],['sus',0]],
    'Production Manager':[['orders',1],['chats',1],['emails',1],['calls',1],['notif',0]],
    'Studio':[['projects',1],['orgs',1],['store',1],['sus',0],['chats',1],['notif',0],['emails',0],['meetings',0]],
    'Finance':[['finance',1],['orders',1],['emails',1],['orgs',0],['notif',0],['chats',0],['calls',0]]};
  const normRole=r=>{ r=String(r||''); if(/admin|owner|director/i.test(r)) return 'Admin'; if(/sales/i.test(r)) return 'Sales Manager'; if(/account/i.test(r)) return 'Account Manager'; if(/production/i.test(r)) return 'Production Manager'; if(/studio|design/i.test(r)) return 'Studio'; if(/finance/i.test(r)) return 'Finance'; return 'Admin'; };
  function team(){ const D=window.ORG_DATA||{}; return (D.mojoTeams||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign({team:t.name},u))).filter(u=>u.status!=='deactivated'); }
  const personRoles=p=>{ if(!p) return ['Admin']; const R=(p.roles&&p.roles.length?p.roles:[p.role]).map(normRole); return [...new Set(R)]; };
  // role default: one role, or several merged (first role's order, then the others' extras)
  function roleLayout(roles){ const out=[], seen={}; roles.forEach(r=>(ROLE_LAYOUT[r]||ROLE_LAYOUT.Admin).forEach(([k,o])=>{ if(seen[k]==null){ seen[k]=out.length; out.push([k,!!o]); } else if(o) out[seen[k]][1]=true; })); return out; }
  function layoutFor(person,roles,useSaved){ const base=roleLayout(roles), keys=base.map(x=>x[0]), L=useSaved&&person?db().layouts[person]:null;
    if(!L) return base.map(([k,o])=>({k,open:o,hidden:false}));
    const order=(L.order||[]).filter(k=>keys.includes(k)).concat(keys.filter(k=>!(L.order||[]).includes(k)));
    return order.map(k=>({k,open:L.closed&&k in L.closed?!L.closed[k]:!!(base.find(x=>x[0]===k)||[])[1],hidden:!!(L.hidden||{})[k]})); }
  function saveLayout(person,list){ const o=db(); o.layouts[person]={order:list.map(x=>x.k),hidden:Object.fromEntries(list.filter(x=>x.hidden).map(x=>[x.k,true])),closed:Object.fromEntries(list.map(x=>[x.k,!x.open]))}; P(KEY,o); }

  /* ---------- figures per section (ctx from home-page.js: L, mine, me, amOf, overdue, missedCalls, range) ---------- */
  const active=z=>z.st!=='cancelled'&&z.st!=='delivered';
  const ordersOf=L=>[...new Set(L.map(z=>z.o.id))];
  const monthStart=()=>{ const d=new Date(); return new Date(d.getFullYear(),d.getMonth(),1).getTime(); };
  const inMonth=t=>t&&+t>=monthStart();
  // figures follow the Home period picker (ctx.R: from, to, sub)
  const inP=(c,t)=>t&&(c.R?+t>=+c.R.from&&+t<+c.R.to:inMonth(t)); const perSub=c=>c.R&&c.R.sub?c.R.sub:'This month';
  const perMonths=c=>c.R?Math.max(.25,(+c.R.to-+c.R.from)/(30*DAY)):1;
  const fig=(label,value,href,o)=>Object.assign({label,value,href},o||{});
  const todo=(t,s,href,o)=>Object.assign({t,s,href},o||{});
  // people ids used by Chats and Calendar ('jess', 'cara' …): first name, lower case
  const pid=n=>String(n||'').trim().split(/\s+/)[0].toLowerCase();
  const fdt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const ftime=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const nameOf=id=>{ try{ const P=window.MSChat&&MSChat.people; const p=P&&(Array.isArray(P)?P.find(x=>x.id===id):P[id]); if(p&&(p.n||p.name)) return p.n||p.name; }catch(e){} const u=team().find(x=>pid(x.n)===id); return u?u.n:id.charAt(0).toUpperCase()+id.slice(1); };
  const STG=['idea','quote','proof','ordered','prod','delivered'], stIdx=s=>STG.indexOf(s);
  // Sales Manager: the whole team's sales, gross profit and margin, and each Account Manager against target
  function teamFin(c){ const T=J('ms-dash-targets',{revenue:15000,margin:28,ontime:95}), m=perMonths(c), mon=c.L.filter(z=>z.st!=='cancelled'&&inP(c,z.placed));
    const sales=sum(mon,z=>z.sell), gp=sum(mon,z=>z.profit), mg=sales?gp/sales*100:0, ams=team().filter(u=>/account|sales/i.test(u.role||'')).map(u=>u.n);
    const tgt=n=>Math.round(((T.am&&T.am[n])||T.amProfit||Math.round(T.revenue*T.margin/100))*m), G=window.MSTGT, mk=G&&G.ym?G.ym(new Date().getFullYear(),new Date().getMonth()):'', teamT=G&&G.companyPeriod&&c.R?Math.round(G.companyPeriod('profit',c.R.from,c.R.to)):T.profit!=null?Math.round(T.profit*m):(ams.reduce((a,n)=>a+tgt(n),0)||Math.round(T.revenue*T.margin/100*m)); // company gross profit target (Orders › Company targets)
    if(G&&G.companyT) T.margin=G.companyT('margin',mk);
    const rows=ams.map(n=>{ const g=sum(mon.filter(z=>c.amOf(z)===n),z=>z.profit), t=tgt(n); return {n,g,t}; }).sort((a,b)=>a.g/Math.max(1,a.t)-b.g/Math.max(1,b.t));
    return {figs:[fig('Team gross profit',gbp(gp),FIN,{sub:Math.round(gp/Math.max(1,teamT)*100)+'% of '+gbp(teamT)+' target · '+perSub(c),warn:gp<teamT,prog:gp/Math.max(1,teamT)}),fig('Team sales',gbp(sales),FIN,{sub:perSub(c)}),fig('Gross margin',(Math.round(mg*10)/10)+'%',FIN,{warn:mg<(T.margin||28),sub:'Target '+(T.margin||28)+'%'})],
      todo:rows.slice(0,5).map(r=>todo(r.n,gbp(r.g)+' gross profit · '+Math.round(r.g/Math.max(1,r.t)*100)+'% of '+gbp(r.t)+' target',FIN,{warn:r.g<r.t}))}; }
  const BUILD={
    leads(c){ const M=window.MSLEADS; if(!M) return {figs:[],todo:[]}; const A=M.all().filter(l=>!l.archived), need=c.who?M.needReply(c.who):A.filter(l=>l.stage==='new'&&!l.repliedAt), late=need.filter(l=>M.overdue(l)),
        quiet=A.filter(l=>l.stage==='quiet'&&(!c.who||!l.owner||l.owner===c.who||c.role==='Admin')), chase=quiet.filter(l=>l.chaseDue&&new Date(l.chaseDue)<=new Date()), won=A.filter(l=>l.stage==='won'&&inP(c,new Date(l.closedAt||l.at)));
      return {figs:[fig('To reply to',need.length,LEADS+'#stage=new',{warn:late.length>0,sub:late.length?late.length+' overdue':'All within time'}),fig('To chase',chase.length,LEADS+'#stage=quiet',{sub:quiet.length+' gone quiet'}),fig('Won',won.length,LEADS+'#stage=won',{sub:perSub(c)})],
        todo:late.slice(0,3).map(l=>todo(l.company,'Waiting for a reply · '+l.subject,LEADS+'#lead='+l.id,{warn:1})).concat(chase.slice(0,2).map(l=>todo(l.company,'Chase due',LEADS+'#lead='+l.id)))}; },
    projects(c){ const P=window.DPROJ, A=P?P.all().filter(p=>!p.closed&&P.open(p)):[], proofs=c.L.filter(z=>z.st==='proof'), mineP=c.role==='Admin'||c.role==='Studio'||!c.who?A:A.filter(p=>!p.am||p.am===c.who);
      const waiting=mineP.filter(p=>/proof|quote/.test(P.status(p))), its=mineP.flatMap(p=>p.items.map(i=>({p,i})));
      const needVis=its.filter(x=>x.i.st==='idea'), visDone=its.filter(x=>stIdx(x.i.st)>=1), proofDone=its.filter(x=>stIdx(x.i.st)>=2);
      // changes asked for on a proof: the customer's "asked for changes" notifications
      const N=((J('ms-notif-v1',{}).items||{}).distributor||[]).filter(n=>n.ev==='proof_changes'&&!n.done);
      const visTd=Object.values(needVis.reduce((a,x)=>{ (a[x.p.id]=a[x.p.id]||{p:x.p,n:0}).n++; return a; },{})).map(g=>todo(g.p.name,'Visual needed for '+g.n+' product'+(g.n===1?'':'s')+' · '+(g.p.client||g.p.customer||''),PROJ1,{warn:1}));
      const chTd=N.slice(0,3).map(n=>todo((n.ctxLabel||'Project')+' · '+n.title,n.body||'Proof changes requested',n.href||PROJ1,{warn:1}));
      if(c.role==='Studio') return {figs:[fig('Visuals needed',needVis.length,PROJ,{warn:needVis.length>0,sub:'Products waiting for a first visual'}),fig('Visuals uploaded',visDone.length,PROJ,{sub:'Across open projects'}),fig('Proofs uploaded',proofDone.length,PROJ,{sub:'Across open projects'})],
        todo:chTd.concat(visTd).slice(0,5)};
      return {figs:[fig('Live projects',mineP.length,PROJ),fig('Waiting on the customer',waiting.length,PROJ),fig('Proofs awaiting approval',proofs.length,ORD,{warn:proofs.length>0})],
        todo:chTd.slice(0,2).concat(proofs.slice(0,3).map(z=>todo(z.l.name,'Proof awaiting approval · '+z.cust,ORD+'#order='+z.o.id)))}; },
    // gross profit v target at the top of Orders: the whole team (Admin, Sales Manager), or your own in detail (Account Manager)
    orders(c){ const d=BUILD.ordersBase(c), D=window.MSDASH; if(!D||!D.homeTeam) return d;
      const roles=c.roles||[c.role], team=roles.some(r=>r==='Admin'||r==='Sales Manager'), am=roles.includes('Account Manager');
      let name=c.who; if(am&&!team&&!name){ const M=window.MSTGT&&MSTGT.members(); name=M&&M[0]&&M[0].name; }   // the role's dashboard: show the first person with a target
      try{ d.panel=team?D.homeTeam():am&&name?D.homeMine(name):''; }catch(e){ d.panel=''; } return d; },
    ordersBase(c){ const L=c.mineL, act=L.filter(active), toSend=ordersOf(L.filter(z=>z.st==='received')), prod=ordersOf(L.filter(z=>z.st==='prod')), late=L.filter(z=>active(z)&&(z.late||z.risk));
      const del=L.filter(z=>z.st==='delivered'&&z.del&&inP(c,z.del)), onTime=del.filter(z=>!z.due||+z.del<=+z.due+DAY), pct=del.length?Math.round(onTime.length/del.length*100):100;
      const T=J('ms-dash-targets',{revenue:15000,margin:28,ontime:95}), gpT=Math.round(((c.who&&T.am&&T.am[c.who])||T.amProfit||Math.round(T.revenue*T.margin/100))*perMonths(c)), mon=L.filter(z=>z.st!=='cancelled'&&inP(c,z.placed)), gp=sum(mon,z=>z.profit), units=sum(mon,z=>z.l.qty);
      const td=late.slice(0,3).map(z=>todo(z.l.name,(z.late?'Late':'At risk')+' · '+z.cust,ORD+'#order='+z.o.id,{warn:1}));
      if(c.role==='Production Manager') return {figs:[fig('Delivered',ordersOf(del).length,ORD,{sub:'Orders processed to delivery · '+perSub(c)}),fig('On time',pct+'%',ORD,{warn:pct<(T.ontime||95),sub:'Target '+(T.ontime||95)+'% · '+perSub(c),prog:pct/100}),fig('In production',prod.length,ORD)],
        todo:td.concat(L.filter(z=>active(z)&&z.due&&+z.due<now()+7*DAY).slice(0,2).map(z=>todo(z.l.name,'Due '+new Date(z.due).toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' · '+z.cust,ORD+'#order='+z.o.id)))};
      if(c.role==='Account Manager'||c.role==='Sales Manager') return {figs:[fig('Gross profit',gbp(gp),FIN,{sub:Math.round(gp/Math.max(1,gpT)*100)+'% of '+gbp(gpT)+' target · '+perSub(c),warn:gp<gpT,prog:gp/Math.max(1,gpT)}),fig('Products sold',units.toLocaleString('en-GB'),ORD,{sub:perSub(c)}),fig('To Check & Send',toSend.length,ORD,{warn:toSend.length>0})],
        todo:toSend.slice(0,3).map(id=>{ const z=L.find(x=>x.o.id===id); return todo('Order '+(z.o.ref||id),'Check & Send · '+z.cust,ORD+'#order='+id,{warn:1}); }).concat(td)};
      const sendTd=toSend.slice(0,3).map(id=>{ const z=L.find(x=>x.o.id===id); return todo('Order '+(z.o.ref||id),'Check & Send · '+z.cust,ORD+'#order='+id,{warn:1}); });
      return {figs:[fig('To Check & Send',toSend.length,ORD,{warn:toSend.length>0}),fig('In production',prod.length,ORD),fig('On time',pct+'%',ORD,{warn:pct<(T.ontime||95),sub:'Delivered on time · '+perSub(c),prog:pct/100})],todo:sendTd.concat(td)}; },
    orgs(c){ const D=window.ORG_DATA||{}, C=(D.customers||[]), M=window.MSLEAD; const setting=M?C.filter(x=>{ const s=M.stage(x.id); return s&&s!=='active'; }):[], invited=M?C.filter(x=>M.stage(x.id)==='invited'):[];
      const incomplete=C.filter(x=>!(x.brand&&(x.brand.logoFull||x.brand.logoSq)));
      if(c.role==='Studio') return {figs:[fig('Brand assets incomplete',incomplete.length,'Merchsmith Brand Assets.html',{warn:incomplete.length>0}),fig('Customers',C.length,ORGS)],todo:incomplete.slice(0,4).map(x=>todo(x.name,'Add logo and colours','Merchsmith Brand Assets.html'))};
      return {figs:[fig('Customers setting up',setting.length,ORGS),fig('Invites not accepted',invited.length,ORGS,{warn:invited.length>0}),fig('Brand assets incomplete',incomplete.length,'Merchsmith Brand Assets.html')],
        todo:invited.slice(0,3).map(x=>todo(x.name,'Invitation not accepted yet',ORGS)).concat(incomplete.slice(0,2).map(x=>todo(x.name,'Brand assets incomplete','Merchsmith Brand Assets.html')))}; },
    store(c){ const st=window.MSCAT&&MSCAT.distStats?MSCAT.distStats():null, cnt=st?st.count:0;
      const R=window.MSCAT&&MSCAT.distRange?MSCAT.distRange():[], add=R.map(p=>({p,at:MSCAT.distAddedOn?MSCAT.distAddedOn(p.id):null})).filter(x=>x.at&&+new Date(x.at)>now()-30*DAY).sort((a,b)=>new Date(b.at)-new Date(a.at));
      return {figs:[fig('Products in range',cnt||'—','Merchsmith Store.html'),fig('Added in the last 30 days',add.length,'Merchsmith Store.html'),fig('Bespoke products',st?st.bespoke:'—','Merchsmith Store.html')],
        todo:add.slice(0,4).map(x=>todo(x.p.name,'Added '+fdt(x.at)+' · check imagery and description','Merchsmith Store.html'))}; },
    finance(c){ if(c.role==='Sales Manager') return teamFin(c); const od=c.overdue(c.L); let S=[]; try{ S=window.MSFINT&&MSFINT.supRows?MSFINT.supRows():[]; }catch(e){}
      const sod=S.filter(r=>r.st==='overdue'), dif=S.filter(r=>r.st==='differs'), FS=FIN+'#sub=sup';
      return {figs:[fig('Overdue sales invoices',gbp(sum(od,x=>x.amt)),FIN,{warn:od.length>0,sub:od.length+' invoice'+(od.length===1?'':'s')}),fig('Overdue supplier invoices',gbp(sum(sod,r=>r.inv&&r.inv.amount)),FS,{warn:sod.length>0,sub:sod.length+' approved and past due'}),fig('PO and invoice mismatches',dif.length,FS,{warn:dif.length>0,sub:'Supplier invoice differs from the PO'})],
        todo:od.slice(0,2).map(x=>todo(x.z.cust,gbp(x.amt)+' overdue · '+x.key,FIN,{warn:1})).concat(dif.slice(0,3).map(r=>todo(r.sup+' · '+r.po,'Invoice '+(r.diff>0?gbp(r.diff)+' more':gbp(-r.diff)+' less')+' than the PO · '+r.cust,FS,{warn:1})))}; },
    sus(c){ return {figs:[],todo:[],anchor:true}; },
    notif(c){ let n=0; try{ const u=window.MSNOTIF&&MSNOTIF.unread?MSNOTIF.unread('distributor'):0; n=Array.isArray(u)?u.length:(+u||0); }catch(e){}
      const NL=((J('ms-notif-v1',{}).items||{}).distributor||[]).filter(x=>!x.read&&!x.snoozeUntil).sort((a,b)=>(b.imp?1:0)-(a.imp?1:0)||new Date(b.at)-new Date(a.at));
      return {figs:[fig('Unread',n||NL.length,'Merchsmith Notifications.html'),fig('Important',NL.filter(x=>x.imp).length,'Merchsmith Notifications.html',{warn:NL.some(x=>x.imp)})],
        todo:NL.slice(0,4).map(x=>todo(x.title,x.body||x.ctxLabel||'',x.href||'Merchsmith Notifications.html',{warn:x.imp||/approv|changes/.test(x.ev||'')}))}; },
    chats(c){ const S=J('ms-chat-v2',null), me=pid(c.who||c.me||'Jess Doyle'); if(!S||!S.convs) return {figs:[fig('Unread chats',0,'Merchsmith Chats.html')],todo:[]};
      const mute=(S.mutes||{})[me]||[], rd=cid=>((S.reads||{})[me]||{})[cid]||'1970-01-01';
      const C=Object.values(S.convs).filter(x=>x.members.includes(me)&&!mute.includes(x.id)).map(x=>{ const M=(S.msgs[x.id]||[]).filter(m=>!m.sys), last=M[M.length-1]; const un=M.filter(m=>m.from!==me&&m.at>rd(x.id));
        return {x,last,un:un.length,name:x.title||x.name||x.members.filter(m=>m!==me).map(nameOf).join(', ')}; });
      const unread=C.filter(x=>x.un), old=unread.filter(x=>x.last&&x.last.from!==me&&+new Date(x.last.at)<now()-DAY);
      return {figs:[fig('Unread chats',unread.length,'Merchsmith Chats.html',{sub:sum(unread,x=>x.un)+' messages'}),fig('Waiting over 24h',old.length,'Merchsmith Chats.html',{warn:old.length>0})],
        todo:unread.sort((a,b)=>new Date(a.last.at)-new Date(b.last.at)).slice(0,4).map(x=>todo(x.name,'“'+String(x.last.t||'').slice(0,70)+'” · '+ftime(x.last.at),'Merchsmith Chats.html',{warn:+new Date(x.last.at)<now()-DAY}))}; },
    meetings(c){ let E=[]; try{ E=window.MSCAL&&MSCAL.events?MSCAL.events():(J('ms-cal-v1',{}).events||[]); }catch(e){ E=J('ms-cal-v1',{}).events||[]; }
      const me=pid(c.who||c.me||'Jess Doyle'), mine=E.filter(e=>e&&e.start&&(e.organiser===me||(e.attendees||[]).some(a=>a.id===me&&a.status!=='declined')));
      const today=mine.filter(e=>new Date(e.start).toDateString()===new Date().toDateString()).sort((a,b)=>new Date(a.start)-new Date(b.start));
      const noNotes=mine.filter(e=>+new Date(e.end||e.start)<now()&&+new Date(e.end||e.start)>now()-14*DAY&&!String(e.notes||'').trim()).sort((a,b)=>new Date(b.start)-new Date(a.start));
      const next=mine.filter(e=>+new Date(e.start)>now()).sort((a,b)=>new Date(a.start)-new Date(b.start))[0];
      return {figs:[fig('Meetings today',today.length,'Merchsmith Calendar.html',{sub:next?'Next: '+ftime(next.start)+(new Date(next.start).toDateString()===new Date().toDateString()?'':' '+fdt(next.start)):'Nothing booked'}),fig('Without notes',noNotes.length,'Merchsmith Calendar.html',{warn:noNotes.length>0,sub:'Last 14 days'})],
        todo:today.filter(e=>+new Date(e.start)>now()).slice(0,2).map(e=>todo(e.title,'Today '+ftime(e.start),'Merchsmith Calendar.html')).concat(noNotes.slice(0,3).map(e=>todo(e.title,'Add notes · '+fdt(e.start),'Merchsmith Calendar.html',{warn:1})))}; },
    calls(c){ const mc=c.missedCalls(); return {figs:[fig('Missed calls',mc,'Merchsmith Calls.html',{warn:mc>0,sub:'Including voicemails'})],todo:mc?[todo('Return calls',mc+' missed or voicemail','Merchsmith Calls.html',{warn:1})]:[]}; },
    emails(c){ const o=J('ms-email-v1',{}), S=((o.sent||{}).mojo)||[], b=S.filter(e=>e.status==='bounced'), r=S.reduce((n,e)=>n+(e.replies||[]).filter(x=>!x.seen).length,0);
      return {figs:[fig('Replies waiting',r,'Merchsmith Emails.html'),fig('Bounced',b.length,'Merchsmith Emails.html',{warn:b.length>0})],todo:b.slice(0,3).map(e=>todo(e.to||e.subject||'Email','Bounced: check the address','Merchsmith Emails.html',{warn:1}))}; }};

  /* ---------- render ---------- */
  function html(c){ style(); const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null;
    const viewing=va&&(va.person||va.role), vp=va&&va.person?team().find(u=>u.n===va.person):null;
    const roles=vp?personRoles(vp):va&&va.role?[va.role]:c.roles, who=vp?vp.n:va&&va.role?null:c.who;
    const lay=layoutFor(who,roles,!(va&&va.role&&!va.person)).filter(x=>!x.hidden), role=roles[0];
    const cx=Object.assign({},c,{me:c.who,role,roles,who:who,mineL:who?(c.L.filter(z=>c.amOf(z)===who).length?c.L.filter(z=>c.amOf(z)===who):c.L):c.L});
    const T=team(), roleLbl=r=>r==='Production Manager'?'Production':r;
    const bar=adm?`<div class="dd-va"><span>Dashboard</span><select data-ddrole aria-label="View a role’s dashboard"><option value="">My dashboard</option>${ROLES.map(r=>`<option value="${esc(r)}"${va&&va.role===r&&!va.person?' selected':''}>${esc(roleLbl(r))} dashboard</option>`).join('')}</select>
        <select data-ddperson aria-label="View a person’s dashboard"><option value="">View as a person…</option>${T.filter(u=>u.n!==c.who).map(u=>`<option value="${esc(u.n)}"${va&&va.person===u.n?' selected':''}>${esc(u.n)} · ${esc(roleLbl(normRole(u.role)))}</option>`).join('')}</select>
        ${viewing?'':`<button type="button" class="dd-cust" data-ddcust>Customise</button>`}</div>`:`<div class="dd-va"><span>Your dashboard · ${esc(roles.map(roleLbl).join(' + '))}</span><button type="button" class="dd-cust" data-ddcust>Customise</button></div>`;
    const banner=viewing?`<div class="dd-vb"><b>${vp?'Viewing as '+esc(vp.n)+' · '+esc(roles.map(roleLbl).join(' + ')):'Viewing the '+esc(roleLbl(va.role))+' dashboard'}</b><span>${vp?'Exactly what they see, with their own work. Read-only; this view is logged.':'The default layout for this role, with the whole team’s work. Read-only.'}</span><button type="button" data-ddback>Back to my dashboard</button></div>`:'';
    const secs=lay.map(x=>{ const S=SECTIONS.find(s=>s.k===x.k); if(!S) return ''; let d={figs:[],todo:[]}; try{ d=BUILD[x.k](cx); }catch(e){}
      const open=viewing&&x.k in vOpen?vOpen[x.k]:x.open, nT=d.todo.length, hot=d.todo.some(t=>t.warn);
      return `<section class="dd-sec${open?' open':''}${justOpened===x.k?' dd-anim':''}" data-ddsec="${x.k}" data-fx-card><header><button type="button" class="dd-tg" data-ddtg="${x.k}" aria-expanded="${open}"><span class="dd-ic" data-ddic="${x.k}">${icon(x.k)}</span><h2>${esc(S.t)}</h2>${nT?`<span class="dd-cnt${hot?' hot':''}" title="${nT} to do">${nT>5?'5+':nT}</span>`:''}${!open&&d.figs[0]?`<span class="dd-peek">${esc(d.figs[0].label)}: <b>${esc(d.figs[0].value)}</b></span>`:''}<i class="dd-chev" aria-hidden="true"></i></button><a href="${esc(S.href)}">Open ${esc(S.t)} ›</a></header>
        ${open?`<div class="dd-body">${d.panel?`<div class="dd-panel">${d.panel}</div>`:''}${d.anchor?'<div class="kpis dd-susanchor"></div>':''}${d.figs.length?`<div class="dd-figs">${d.figs.map(f=>`<a class="dd-fig${f.warn?' warn':''}" href="${esc(f.href||S.href)}"><span>${esc(f.label)}</span><b data-fx-num>${esc(f.value)}</b>${f.prog!=null?`<em class="dd-bar"><i data-fx-x style="width:${Math.max(2,Math.min(100,Math.round(f.prog*100)))}%"></i></em>`:''}${f.sub?`<small>${esc(f.sub)}</small>`:''}</a>`).join('')}</div>`:''}
          ${d.todo.length?`<div class="dd-todo"><h3>To do</h3>${d.todo.slice(0,5).map((t,n)=>`<a href="${esc(t.href||S.href)}" style="--n:${n}"><i class="${t.warn?'w':''}"></i><span><b>${esc(t.t)}</b><small>${esc(t.s||'')}</small></span><em aria-hidden="true">›</em></a>`).join('')}</div>`:d.anchor?'':`<p class="dd-none dd-clear"><span>✓</span>All clear here.</p>`}</div>`:''}</section>`; }).join('');
    justOpened=null;
    return `<div class="dd" data-dd>${bar}${banner}<div class="dd-secs${viewing?' ro':''}">${secs||'<p class="dd-none">No sections are shown. Use Customise to bring them back.</p>'}</div></div>`; }

  function wire(root,c,rerender){ const el=root.querySelector('[data-dd]'); if(!el) return; const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null, viewing=va&&(va.person||va.role);
    const setVA=v=>{ vOpen={}; const x=db(); x.viewAs=v; if(v) x.log=[{at:new Date().toISOString(),by:c.who,viewed:v.person||v.role+' dashboard'}].concat(x.log||[]).slice(0,200); P(KEY,x); rerender(); };
    const r=el.querySelector('[data-ddrole]'); if(r) r.onchange=()=>setVA(r.value?{role:r.value}:null);
    const p=el.querySelector('[data-ddperson]'); if(p) p.onchange=()=>setVA(p.value?{person:p.value}:null);
    const b=el.querySelector('[data-ddback]'); if(b) b.onclick=()=>setVA(null);
    el.querySelectorAll('[data-ddtg]').forEach(t=>t.onclick=()=>{ const opening=t.getAttribute('aria-expanded')!=='true'; justOpened=opening?t.dataset.ddtg:null; if(viewing){ vOpen[t.dataset.ddtg]=opening; return rerender(); } const L=layoutFor(c.who,c.roles,true), x=L.find(y=>y.k===t.dataset.ddtg); if(x) x.open=!x.open; saveLayout(c.who,L); rerender(); });
    const cu=el.querySelector('[data-ddcust]'); if(cu) cu.onclick=()=>customise(c,rerender);
    if(window.MSDASH&&MSDASH.wireHome) MSDASH.wireHome(el,rerender);   // working-day controls on the targets panel
    syncIcons(el); setTimeout(()=>syncIcons(el),400); if(document.readyState!=='complete') window.addEventListener('load',()=>syncIcons(el),{once:true}); }

  function customise(c,rerender){ let L=layoutFor(c.who,c.roles,true); const w=document.createElement('div'); w.className='dd-scrim';
    const draw=()=>{ w.innerHTML=`<div class="dd-m" role="dialog" aria-modal="true" aria-label="Customise your dashboard"><h3>Customise your dashboard</h3><p>Show, hide and reorder sections. Your role sets the starting layout; this only changes yours.</p>
      <ol>${L.map((x,i)=>{ const S=SECTIONS.find(s=>s.k===x.k); return `<li><label><input type="checkbox" data-ddshow="${i}"${x.hidden?'':' checked'}> ${esc(S.t)}</label><span><button type="button" data-ddup="${i}" aria-label="Move ${esc(S.t)} up"${i?'':' disabled'}>↑</button><button type="button" data-dddn="${i}" aria-label="Move ${esc(S.t)} down"${i<L.length-1?'':' disabled'}>↓</button></span></li>`; }).join('')}</ol>
      <div class="dd-ma"><button type="button" data-ddreset>Reset to my role’s layout</button><span></span><button type="button" data-ddx>Cancel</button><button type="button" class="go" data-ddok>Save</button></div></div>`;
      w.querySelectorAll('[data-ddshow]').forEach(i=>i.onchange=()=>{ L[+i.dataset.ddshow].hidden=!i.checked; });
      w.querySelectorAll('[data-ddup]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.ddup; [L[i-1],L[i]]=[L[i],L[i-1]]; draw(); });
      w.querySelectorAll('[data-dddn]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.dddn; [L[i+1],L[i]]=[L[i],L[i+1]]; draw(); });
      w.querySelector('[data-ddreset]').onclick=()=>{ L=layoutFor(c.who,c.roles,false); draw(); };
      w.querySelector('[data-ddx]').onclick=()=>w.remove();
      w.querySelector('[data-ddok]').onclick=()=>{ saveLayout(c.who,L); w.remove(); rerender(); }; };
    draw(); document.body.appendChild(w); w.addEventListener('mousedown',e=>{ if(e.target===w) w.remove(); }); }

  let styled=false; function style(){ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=`
  .dd{margin-top:22px;display:flex;flex-direction:column;gap:12px;}
  .dd-va{display:flex;align-items:center;gap:8px;flex-wrap:wrap;} .dd-va>span{font-size:12.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-right:4px;}
  .dd-va select{font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--line-soft);border-radius:10px;padding:7px 10px;background:#fff;color:var(--ink);max-width:260px;}
  .dd-cust{margin-left:auto;font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--line-soft);border-radius:10px;padding:7px 12px;background:#fff;color:var(--periwinkle-deep);cursor:pointer;}
  .dd-vb{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--ink,#23231f);color:#fff;border-radius:14px;padding:11px 15px;font-size:13px;} .dd-vb b{font-size:14px;} .dd-vb span{opacity:.8;flex:1;min-width:200px;} .dd-vb button{font:inherit;font-size:12.5px;font-weight:800;border:0;border-radius:9px;padding:7px 12px;background:#fff;color:var(--ink,#23231f);cursor:pointer;}
  .dd-secs{display:flex;flex-direction:column;gap:10px;}
  .dd-sec{background:#fff;border:1px solid var(--line-soft);border-radius:16px;overflow:hidden;transition:box-shadow .2s ease;} .dd-sec:hover{box-shadow:0 6px 18px rgba(40,44,80,.06);}
  .dd-sec header{display:flex;align-items:center;gap:10px;padding:12px 16px;} .dd-sec header>a{font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);white-space:nowrap;text-decoration:none;}
  .dd-tg{flex:1;display:flex;align-items:center;gap:10px;border:0;background:none;font:inherit;cursor:pointer;text-align:left;padding:0;min-width:0;color:inherit;}
  .dd-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--tint-peri,#eceef8);color:var(--periwinkle-deep);transition:transform .2s ease,background .2s ease,color .2s ease;} .dd-ic svg{width:21px;height:21px;}
  .dd-sec:hover .dd-ic{transform:scale(1.05);background:var(--periwinkle-deep);color:#fff;}
  .dd-cnt{font-size:11.5px;font-weight:800;min-width:22px;height:22px;border-radius:999px;display:grid;place-items:center;padding:0 7px;background:var(--paper-2,#f0efe9);color:var(--ink-3);} .dd-cnt.hot{background:#fdecec;color:#b42318;animation:ddPulse 2.4s ease-in-out 1;}
  .dd-chev{margin-left:auto;width:9px;height:9px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .2s ease;flex:none;} .dd-sec.open .dd-chev{transform:rotate(45deg);}
  .dd-bar{display:block;height:5px;border-radius:3px;background:rgba(0,0,0,.07);overflow:hidden;margin:3px 0 1px;} .dd-bar i{display:block;height:100%;border-radius:3px;background:var(--periwinkle-deep);} .dd-fig.warn .dd-bar i{background:#d92d20;}
  .dd-todo a em{font-style:normal;margin-left:auto;color:var(--periwinkle-deep);font-weight:800;opacity:0;transform:translateX(-4px);transition:opacity .15s ease,transform .15s ease;align-self:center;} .dd-todo a:hover em{opacity:1;transform:none;}
  .dd-fig{transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;} .dd-fig:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(40,44,80,.08);}
  .dd-clear{display:flex;align-items:center;gap:8px;} .dd-clear span{width:22px;height:22px;border-radius:50%;background:#e8f4ee;color:#1d7c4d;display:grid;place-items:center;font-size:12px;font-weight:800;}
  .dd-anim .dd-body{animation:ddOpen .28s ease both;} .dd-panel{grid-column:1/-1;min-width:0;} .dd-panel .db-card{margin:0 0 4px;} .dd-anim .dd-todo a{animation:ddRow .3s ease both;animation-delay:calc(var(--n,0)*45ms + 80ms);}
  @keyframes ddOpen{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:none;}} @keyframes ddRow{from{opacity:0;transform:translateX(-8px);}to{opacity:1;transform:none;}}
  @keyframes ddPulse{0%,100%{box-shadow:0 0 0 0 rgba(217,45,32,0);}40%{box-shadow:0 0 0 6px rgba(217,45,32,.15);}}
  @media (prefers-reduced-motion: reduce){.dd-anim .dd-body,.dd-anim .dd-todo a,.dd-cnt.hot{animation:none;} .dd-fig,.dd-ic,.dd-chev{transition:none;} .dd-fig:hover{transform:none;}}
  .dd-tg h2{font-family:var(--serif);font-weight:500;font-size:20px;margin:0;} .dd-peek{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;} .dd-peek b{color:var(--ink);}
  .dd-body{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;padding:0 16px 16px;} @media(max-width:860px){.dd-body{grid-template-columns:1fr;}}
  .dd-body>.dd-susanchor{display:none;} .dd-body>#susDash{grid-column:1/-1;margin:0;}
  .dd-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-content:start;}
  .dd-fig{display:flex;flex-direction:column;gap:3px;background:var(--paper);border-radius:12px;padding:12px 14px;text-decoration:none;color:inherit;border:1.5px solid transparent;} .dd-fig:hover{border-color:var(--periwinkle);}
  .dd-fig span{font-size:12px;font-weight:700;color:var(--ink-3);} .dd-fig b{font-family:var(--serif);font-weight:500;font-size:28px;line-height:1.05;} .dd-fig small{font-size:11.5px;color:var(--muted);}
  .dd-fig.warn b{color:#b42318;} .dd-fig.warn{background:#fdf1ef;}
  .dd-todo h3{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin:2px 0 6px;}
  .dd-todo a{display:flex;gap:10px;align-items:flex-start;padding:8px 2px;border-top:1px solid var(--paper-2,#f0efe9);text-decoration:none;color:inherit;} .dd-todo a:first-of-type{border-top:0;} .dd-todo a:hover b{color:var(--periwinkle-deep);}
  .dd-todo i{width:8px;height:8px;border-radius:50%;background:var(--periwinkle);margin-top:6px;flex:none;} .dd-todo i.w{background:#d92d20;}
  .dd-todo span{display:flex;flex-direction:column;min-width:0;} .dd-todo b{font-size:13.5px;} .dd-todo small{font-size:12px;color:var(--muted);}
  .dd-none{font-size:13px;color:var(--muted);margin:0;}
  .dd-scrim{position:fixed;inset:0;background:rgba(20,22,45,.38);display:grid;place-items:center;z-index:400;padding:16px;}
  .dd-m{background:#fff;border-radius:18px;max-width:440px;width:100%;padding:20px 22px;box-shadow:0 30px 80px rgba(20,22,45,.25);} .dd-m h3{font-family:var(--serif);font-weight:500;font-size:22px;margin:0 0 4px;} .dd-m p{font-size:13px;color:var(--ink-3);margin:0 0 12px;}
  .dd-m ol{list-style:none;margin:0;padding:0;max-height:52vh;overflow:auto;} .dd-m li{display:flex;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid var(--paper-2,#f0efe9);} .dd-m li label{flex:1;font-size:14px;font-weight:700;display:flex;gap:9px;align-items:center;cursor:pointer;}
  .dd-m li button{font:inherit;border:1.5px solid var(--line-soft);background:#fff;border-radius:8px;width:30px;height:28px;cursor:pointer;margin-left:4px;} .dd-m li button:disabled{opacity:.35;cursor:default;}
  .dd-ma{display:flex;gap:8px;align-items:center;margin-top:14px;} .dd-ma span{flex:1;} .dd-ma button{font:inherit;font-size:13px;font-weight:800;border:1.5px solid var(--line-soft);background:#fff;border-radius:10px;padding:8px 13px;cursor:pointer;} .dd-ma [data-ddreset]{border:0;padding-left:0;color:var(--periwinkle-deep);} .dd-ma .go{background:var(--periwinkle-deep);color:#fff;border-color:transparent;}`; document.head.appendChild(s); }

  return {SECTIONS,ROLE_LAYOUT,ROLES,normRole,personRoles,team,layoutFor,html,wire,style};   // style: shared with the supplier dashboard (sup-dash.js)
})();
