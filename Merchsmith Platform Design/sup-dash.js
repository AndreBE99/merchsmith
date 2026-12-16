/* ============================================================
   sup-dash.js — the supplier dashboard, by role and by menu section (Dec 2026)
   Same pattern and look as the distributor dashboard (dist-dash.js, MSDDASH): under the greeting, period picker and
   Today strip (home-page.js), one section per supplier menu area, in menu order:
     Enquiries · Products · Orders · Distributors · Finance · Sustainability · Notifications · Chats · Meetings
   Each section: 2–4 headline figures (each links to its page), a short "to do" list, a link to the full page.
   ROLE (supplier roles, people.js) decides which sections show, their order and which start open:
     Admin — everything · Product Range — Products, Sustainability first · Contact — Enquiries, Orders, Distributors, Finance first
   Each person can collapse, reorder and hide sections (Customise), saved per person.
   Admins: "View as" a role (its default layout) or a person (their layout), read-only, with a bar and every view logged.
   Store: 'ms-sdash-v1' {layouts:{<person>:{order,hidden,closed}}, viewAs:{role,person}, log:[]}
   Data: MSSUPENQ (enquiries), MSSUPWORK.summary (order steps), MSCAT + MSSUPPROD + MSSUPCAT (products, feed, data),
   ms-orders / ms-order-ops (orders, distributors), MSSUPACC.rows (invoices and payments), 'ms-notif-v1' (supplier),
   'ms-chat-v2' (person 'tomr' etc.), MSCAL events. Supplier pages load lazily (sup-products, sup-catalog, sup-account).
   Styling: MSDDASH.style() (dist-dash.js), so both dashboards stay identical.
   window.MSSDASH: SECTIONS · ROLE_LAYOUT · today(ctx) · html(ctx) · wire(root,ctx,rerender) · team() · ready(cb)
   ============================================================ */
window.MSSDASH=window.MSSDASH||(function(){
  const KEY='ms-sdash-v1', DAY=864e5, now=()=>Date.now();
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  const fdt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const ftime=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  let vOpen={}, justOpened=null;
  const db=()=>Object.assign({layouts:{},viewAs:null,log:[]},J(KEY,{}));
  const SP='Merchsmith Supplier Portal.html', SPE=SP+'#tab=enquiries', ORD='Merchsmith Orders.html', ACT=ORD+'#ms-do='+encodeURIComponent('[data-chip="act"]');
  const SECTIONS=[
    {k:'enq',t:'Enquiries',href:SPE},{k:'prod',t:'Products',href:SP+'#tab=products'},{k:'orders',t:'Orders',href:ORD},
    {k:'dists',t:'Distributors',href:SP+'#tab=distributors'},{k:'finance',t:'Finance',href:SP+'#tab=invoices'},
    {k:'sus',t:'Sustainability',href:'Merchsmith Sustainability.html'},{k:'notif',t:'Notifications',href:'Merchsmith Notifications.html'},
    {k:'chats',t:'Chats',href:'Merchsmith Chats.html'},{k:'meetings',t:'Meetings',href:'Merchsmith Calendar.html'}];
  // icons: copied from the left menu at run time (sidebar.js data-k on the supplier rail)
  const RAIL={enq:'enq',prod:'prod',orders:'ord',dists:'dists',finance:'fin',sus:'sus',chats:'chat',meetings:'cal'};
  function syncIcons(root){ root.querySelectorAll('.dd-ic[data-sdic]').forEach(el=>{ const k=el.dataset.sdic, src=k==='notif'?document.querySelector('.nt-bell svg'):document.querySelector('.ms-rbtn[data-k="'+RAIL[k]+'"] svg'); if(!src) return; const g=src.innerHTML; if(el._g===g) return; el._g=g;
      el.innerHTML=`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g}</svg>`; }); }
  const ROLES=['Admin','Product Range','Contact'];
  const ROLE_LAYOUT={
    'Admin':SECTIONS.map((s,i)=>[s.k,i<5]),
    'Product Range':[['prod',1],['sus',1],['dists',0],['notif',1],['chats',1],['meetings',0]],
    'Contact':[['enq',1],['orders',1],['dists',1],['finance',1],['chats',1],['meetings',1],['notif',0],['prod',0]]};
  const normRole=r=>{ r=String(r||''); if(/admin|owner/i.test(r)) return 'Admin'; if(/range|product/i.test(r)) return 'Product Range'; return 'Contact'; };
  const me=()=>{ try{ return (window.MSID&&MSID.SUPPLIER&&MSID.SUPPLIER.name)||'BagWorks UK'; }catch(e){ return 'BagWorks UK'; } };
  // the supplier's people (Settings › Your team): org-data.js contacts with any edits from people.js
  function team(){ const D=window.ORG_DATA||{}, rec=(D.suppliers||[]).find(s=>s.id==='bagworks')||{}, T=[{name:'Contacts',users:JSON.parse(JSON.stringify(rec.contacts||[]))}];
    try{ if(window.MSPEOPLE&&MSPEOPLE.hydrate) MSPEOPLE.hydrate('bagworks',T); }catch(e){}
    return T[0].users.filter(u=>u&&u.n&&u.status!=='deactivated'&&u.status!=='removed'); }
  const personRoles=p=>{ if(!p) return ['Admin']; const R=(p.roles&&p.roles.length?p.roles:[p.role]).map(normRole); return [...new Set(R)]; };
  function roleLayout(roles){ const out=[], seen={}; roles.forEach(r=>(ROLE_LAYOUT[r]||ROLE_LAYOUT.Admin).forEach(([k,o])=>{ if(seen[k]==null){ seen[k]=out.length; out.push([k,!!o]); } else if(o) out[seen[k]][1]=true; })); return out; }
  function layoutFor(person,roles,useSaved){ const base=roleLayout(roles), keys=base.map(x=>x[0]), L=useSaved&&person?db().layouts[person]:null;
    if(!L) return base.map(([k,o])=>({k,open:o,hidden:false}));
    const order=(L.order||[]).filter(k=>keys.includes(k)).concat(keys.filter(k=>!(L.order||[]).includes(k)));
    return order.map(k=>({k,open:L.closed&&k in L.closed?!L.closed[k]:!!(base.find(x=>x[0]===k)||[])[1],hidden:!!(L.hidden||{})[k]})); }
  function saveLayout(person,list){ const o=db(); o.layouts[person]={order:list.map(x=>x.k),hidden:Object.fromEntries(list.filter(x=>x.hidden).map(x=>[x.k,true])),closed:Object.fromEntries(list.map(x=>[x.k,!x.open]))}; P(KEY,o); }

  /* ---------- the supplier pages this dashboard reads, loaded on demand ---------- */
  const NEED=[['MSSUPPROD','sup-products.js?v=6'],['MSSUPCAT','sup-catalog.js?v=3'],['MSSUPACC','sup-account.js?v=4']];
  let loading=null;
  function ready(cb){ if(NEED.every(([g])=>window[g])) return cb&&cb();
    if(!loading) loading=Promise.all(NEED.filter(([g])=>!window[g]).map(([,src])=>new Promise(res=>{ const s=document.createElement('script'); s.src=src; s.onload=s.onerror=res; document.head.appendChild(s); })));
    loading.then(()=>cb&&cb()); }

  /* ---------- figures (ctx from home-page.js: R period {from,to,pf,pt,sub}, who, roles, realRole) ---------- */
  const inP=(c,t)=>t&&+new Date(t)>=+c.R.from&&+new Date(t)<+c.R.to;
  const inPrev=(c,t)=>t&&+new Date(t)>=+c.R.pf&&+new Date(t)<+c.R.pt;
  const fig=(label,value,href,o)=>Object.assign({label,value,href},o||{});
  const todo=(t,s,href,o)=>Object.assign({t,s,href},o||{});
  const enqs=()=>{ try{ return window.MSSUPENQ?MSSUPENQ.list({supplier:me()}):[]; }catch(e){ return []; } };
  const work=()=>{ try{ return window.MSSUPWORK?MSSUPWORK.summary(me()):null; }catch(e){ return null; } };
  const prods=()=>{ try{ return window.MSCAT?MSCAT.all().filter(p=>p.supplier===me()):[]; }catch(e){ return []; } };
  // every line sent to this supplier, from all distributors
  function lines(){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}), out=[];
    O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return; (o.lines||[]).forEach((l,i)=>{ if((l.supOv||l.supplier)!==me()) return; const L=x.lines[i]||{}; if(!L.st||L.st==='received'||L.cancelled) return;
      out.push({o,l,L,i,st:L.st,cost:(+l.cost||0)*(+l.qty||0),dist:o.distributor||'Mojo Promotions',sent:(L.t&&L.t.sent)||o.placedAt||o.placed,disp:(L.tracking&&L.tracking.at)||(L.t&&L.t.dispatch)||null,href:ORD+'#order='+o.id+'&item='+i}); }); });
    return out; }
  const hrs=L=>{ const A=L.map(e=>(new Date(e.reply.at)-new Date(e.at))/36e5).filter(h=>h>=0); return A.length?A.reduce((a,b)=>a+b,0)/A.length:null; };
  const fH=h=>h==null?'—':h<1?'Under 1h':h<48?Math.round(h)+'h':Math.round(h/24)+' days';
  const due=e=>new Date(e.due||e.at);
  const TY={stock:'Stock check',delivery:'Delivery date',quote:'Quote request'};
  const STG=[['To acknowledge',['sent'],'#98a2b3'],['Proof',['ack'],'#f5b041'],['Approved',['confirmed'],'#8b8fe0'],['In production',['prod'],'#4b50c0'],['Dispatched',['dispatch'],'#12b76a']];

  const BUILD={
    enq(c){ const E=enqs(), open=E.filter(e=>e.status==='open'&&!(MSSUPENQ.expired&&MSSUPENQ.expired(e))), late=open.filter(e=>due(e)<new Date()), asked=E.filter(e=>e.status==='asked');
      const ans=E.filter(e=>e.status==='answered'&&e.reply&&inP(c,e.reply.at)), pans=E.filter(e=>e.status==='answered'&&e.reply&&inPrev(c,e.reply.at));
      return {figs:[fig('To answer',open.length,SPE,{warn:late.length>0,sub:late.length?late.length+' overdue':'none overdue'}),fig('Answered',ans.length,SPE,{sub:c.R.sub}),fig('Average response',fH(hrs(ans)),SPE,{sub:pans.length?'was '+fH(hrs(pans)):c.R.sub}),fig('Waiting on distributors',asked.length,SPE,{sub:'You asked a question'})],
        todo:open.sort((a,b)=>due(a)-due(b)).slice(0,5).map(e=>todo(TY[e.type]+' · '+e.product,(e.from||'Mojo Promotions')+(e.qty?' · '+Number(e.qty).toLocaleString('en-GB'):'')+' · answer by '+fdt(due(e))+' '+ftime(due(e)),SPE,{warn:due(e)<new Date(Date.now()+6*36e5)}))}; },
    prod(c){ const A=prods(), fail=window.MSSUPPROD&&MSSUPPROD.failedIds?MSSUPPROD.failedIds(me(),A):[], comp=p=>window.MSSUPCAT&&MSSUPCAT.comp?MSSUPCAT.comp(p):{n:6,of:6};
      const need=A.filter(p=>{ const x=comp(p); return x.n<x.of; }), inR=A.filter(p=>p.curation&&p.curation.approval!=='pending'&&p.curation.approval!=='declined'), pend=A.filter(p=>p.curation&&p.curation.approval==='pending');
      const ls=window.MSSUPPROD&&MSSUPPROD.lastSync?MSSUPPROD.lastSync(me()):null;
      return {figs:[fig('Products in your feed',A.length,SP+'#tab=products',{sub:ls?'Last sync '+fdt(ls.at)+' '+ftime(ls.at):''}),fig('Feed problems',fail.length,SP+'#tab=feed',{warn:fail.length>0,sub:fail.length?'Rows that failed at the last sync':'Everything was read'}),
          fig('Need data',need.length,SP+'#tab=products',{warn:need.length>0,sub:'Missing photo, price, description…'}),fig('In the Recommended range',inR.length,SP+'#tab=products&f=rec',{sub:pend.length?pend.length+' awaiting you':''})],
        todo:pend.slice(0,2).map(p=>todo(p.name,'Proposed for the Recommended range · accept or decline',SP+'#tab=approvals',{warn:1}))
          .concat(fail.length?[todo(fail.length+' rows failed at the last sync','Fix them in your feed to keep prices current',SP+'#tab=feed',{warn:1})]:[])
          .concat(need.slice(0,3).map(p=>{ const x=comp(p); return todo(p.name,'Missing '+x.parts.filter(z=>!z.ok).map(z=>z.l.toLowerCase()).join(', '),SP+'#tab=products&pid='+encodeURIComponent(p.id)); }))}; },
    orders(c){ const W=work(), L=lines(), act=W?W.act:{}, done=L.filter(z=>z.disp&&inP(c,z.disp)), pdone=L.filter(z=>z.disp&&inPrev(c,z.disp));
      const open=L.filter(z=>!['dispatch','delivered'].includes(z.st)), n=STG.map(g=>({g,c:open.filter(z=>g[1].includes(z.st)).length+(g[0]==='Dispatched'?L.filter(z=>z.st==='dispatch').length:0)})), tot=n.reduce((s,x)=>s+x.c,0);
      const panel=tot?`<div class="hd-pipe" role="img" aria-label="${n.map(x=>x.c+' '+x.g[0]).join(', ')}">${n.filter(x=>x.c).map(x=>`<a href="${ORD}" style="flex:${x.c};background:${x.g[2]}" title="${x.c} ${esc(x.g[0])}"></a>`).join('')}</div>
        <div class="hd-pleg">${n.map(x=>`<a href="${ORD}"><i style="background:${x.g[2]}"></i><b>${x.c}</b><span>${esc(x.g[0])}</span></a>`).join('')}</div>`:'';
      const dl=W?W.deadlines:[];
      return {panel,figs:[fig('Needing action',W?W.needs+(act.reply||0):0,ACT,{warn:W&&W.overdue>0,sub:W&&W.overdue?W.overdue+' overdue':'none overdue'}),fig('Open orders',W?W.open:open.length,ORD,{sub:W?gbp(W.openValue)+' at cost':''}),
          fig('Dispatched',done.length,ORD,{sub:c.R.sub+(pdone.length?' · was '+pdone.length:'')}),fig('On time',W&&W.onTime!=null?W.onTime+'%':'—',SP+'#tab=performance',{sub:'Dispatched by the agreed date'})],
        todo:dl.slice(0,5).map(x=>todo(x.t,(x.ref?x.ref+' · ':'')+(new Date(x.due)<new Date()?'Overdue':'Due '+fdt(x.due)),x.href,{warn:new Date(x.due)<new Date(Date.now()+DAY)}))}; },
    dists(c){ const L=lines(), E=enqs(), D={};
      const g=n=>D[n]=D[n]||{n,orders:new Set(),val:0,pval:0,open:0,enq:0};
      L.forEach(z=>{ const d=g(z.dist); if(inP(c,z.sent)){ d.orders.add(z.o.id); d.val+=z.cost; } if(inPrev(c,z.sent)) d.pval+=z.cost; if(!['dispatch','delivered'].includes(z.st)) d.open++; });
      E.filter(e=>e.status==='open').forEach(e=>g(e.from||'Mojo Promotions').enq++);
      const A=Object.values(D).sort((a,b)=>b.val-a.val), top=A[0], tot=sum(A,d=>d.val), ptot=sum(A,d=>d.pval), url=n=>SP+'#tab=distributors&d='+encodeURIComponent(n);
      return {figs:[fig('Distributors',A.length,SP+'#tab=distributors',{sub:'Ordering from you'}),fig('Orders value',gbp(tot),ORD,{sub:c.R.sub+(ptot?' · was '+gbp(ptot):'')}),fig('Biggest',top&&top.val?top.n:'—',top?url(top.n):SP+'#tab=distributors',{sub:top&&top.val?gbp(top.val)+' · '+top.orders.size+' order'+(top.orders.size===1?'':'s'):'No orders in this period'})],
        todo:A.filter(d=>d.enq||d.open).slice(0,4).map(d=>todo(d.n,[d.enq?d.enq+' enquir'+(d.enq===1?'y':'ies')+' to answer':'',d.open?d.open+' open order line'+(d.open===1?'':'s'):''].filter(Boolean).join(' · '),url(d.n),{warn:d.enq>0}))}; },
    finance(c){ let R=[]; try{ if(window.MSSUPACC&&MSSUPACC.rows){ const DF=window.MSSUPDIST?MSSUPDIST.get():''; if(DF) MSSUPDIST.set(''); R=MSSUPACC.rows(me()); if(DF) MSSUPDIST.set(DF); } }catch(e){}
      const amt=r=>+(r.inv&&r.inv.amount)||r.exp||0, ready=R.filter(r=>r.st==='ready'), owed=R.filter(r=>['sent','approved','overdue','differs'].includes(r.st)), od=R.filter(r=>r.st==='overdue'), dif=R.filter(r=>r.st==='differs');
      const paid=R.filter(r=>r.st==='paid'&&inP(c,r.f&&(r.f.paidAt||r.f.paid)));
      return {figs:[fig('Owed to you',gbp(sum(owed,amt)),SP+'#tab=invoices',{sub:owed.length+' invoice'+(owed.length===1?'':'s')}),fig('Payment overdue',gbp(sum(od,amt)),SP+'#tab=invoices',{warn:od.length>0,sub:od.length+' past their due date'}),
          fig('Ready to invoice',ready.length,SP+'#tab=invoices',{warn:ready.length>0,sub:gbp(sum(ready,r=>r.exp))+' shipped, not invoiced'}),fig('Paid',gbp(sum(paid,amt)),SP+'#tab=payments',{sub:c.R.sub})],
        todo:od.slice(0,2).map(r=>todo(r.no+' · '+r.dist,gbp(amt(r))+' overdue since '+(r.due?fdt(r.due):''),SP+'#tab=invoices',{warn:1}))
          .concat(dif.slice(0,2).map(r=>todo(r.no+' · '+r.dist,'Your invoice differs from the PO · check with them',SP+'#tab=invoices',{warn:1})))
          .concat(ready.slice(0,3).map(r=>todo(r.no+' · '+r.dist,'Shipped · send your invoice for '+gbp(r.exp),SP+'#tab=invoices')))}; },
    sus(){ return {figs:[],todo:[],anchor:true}; },
    notif(){ const NL=((J('ms-notif-v1',{}).items||{}).supplier||[]).filter(x=>!x.read&&!x.snoozeUntil).sort((a,b)=>(b.imp?1:0)-(a.imp?1:0)||new Date(b.at)-new Date(a.at));
      return {figs:[fig('Unread',NL.length,'Merchsmith Notifications.html'),fig('Important',NL.filter(x=>x.imp).length,'Merchsmith Notifications.html',{warn:NL.some(x=>x.imp)})],
        todo:NL.slice(0,4).map(x=>todo(x.title,x.body||'',x.href||'Merchsmith Notifications.html',{warn:!!x.imp}))}; },
    chats(c){ const S=J('ms-chat-v2',null), id=chatId(c.who); if(!S||!S.convs) return {figs:[fig('Unread chats',0,'Merchsmith Chats.html')],todo:[]};
      const mute=(S.mutes||{})[id]||[], rd=cid=>((S.reads||{})[id]||{})[cid]||'1970-01-01';
      const C=Object.values(S.convs).filter(x=>(x.members||[]).includes(id)&&!mute.includes(x.id)).map(x=>{ const M=((S.msgs||{})[x.id]||[]).filter(m=>!m.sys), last=M[M.length-1], un=M.filter(m=>m.from!==id&&m.at>rd(x.id));
        return {x,last,un:un.length,name:x.title||x.name||(x.members||[]).filter(m=>m!==id).map(chatName).join(', ')}; });
      const unread=C.filter(x=>x.un&&x.last), old=unread.filter(x=>+new Date(x.last.at)<now()-DAY);
      return {figs:[fig('Unread chats',unread.length,'Merchsmith Chats.html',{sub:sum(unread,x=>x.un)+' messages'}),fig('Waiting over 24h',old.length,'Merchsmith Chats.html',{warn:old.length>0})],
        todo:unread.sort((a,b)=>new Date(a.last.at)-new Date(b.last.at)).slice(0,4).map(x=>todo(x.name,'“'+String(x.last.t||'').slice(0,70)+'” · '+ftime(x.last.at),'Merchsmith Chats.html',{warn:+new Date(x.last.at)<now()-DAY}))}; },
    meetings(c){ let E=[]; try{ E=window.MSCAL&&MSCAL.events?MSCAL.events():(J('ms-cal-v1',{}).events||[]); }catch(e){ E=J('ms-cal-v1',{}).events||[]; }
      const id=chatId(c.who), mine=E.filter(e=>e&&e.start&&(e.organiser===id||(e.attendees||[]).some(a=>a.id===id&&a.status!=='declined')));
      const today=mine.filter(e=>new Date(e.start).toDateString()===new Date().toDateString()).sort((a,b)=>new Date(a.start)-new Date(b.start));
      const inv=mine.filter(e=>(e.attendees||[]).some(a=>a.id===id&&(!a.status||a.status==='pending'||a.status==='invited'))&&+new Date(e.start)>now());
      const next=mine.filter(e=>+new Date(e.start)>now()).sort((a,b)=>new Date(a.start)-new Date(b.start))[0];
      return {figs:[fig('Meetings today',today.length,'Merchsmith Calendar.html',{sub:next?'Next: '+ftime(next.start)+(new Date(next.start).toDateString()===new Date().toDateString()?'':' '+fdt(next.start)):'Nothing booked'}),fig('Invitations',inv.length,'Merchsmith Calendar.html#tab=invites',{warn:inv.length>0,sub:'To accept or decline'})],
        todo:inv.slice(0,2).map(e=>todo(e.title,'Invitation · '+fdt(e.start)+' '+ftime(e.start),'Merchsmith Calendar.html#tab=invites',{warn:1})).concat(today.filter(e=>+new Date(e.start)>now()).slice(0,3).map(e=>todo(e.title,'Today '+ftime(e.start),'Merchsmith Calendar.html')))}; }};
  // chat and calendar people ids ('tomr', 'eve' …)
  function chatId(n){ try{ const L=window.MSChat&&MSChat.people; const A=Array.isArray(L)?L:L?Object.values(L):[]; const p=A.find(x=>(x.name||x.n)===n); if(p) return p.id; }catch(e){} return n==='Tom Reed'?'tomr':String(n||'').split(/\s+/)[0].toLowerCase(); }
  function chatName(id){ try{ const L=window.MSChat&&MSChat.people; const A=Array.isArray(L)?L:L?Object.values(L):[]; const p=A.find(x=>x.id===id); if(p) return p.name||p.n; }catch(e){} return id.charAt(0).toUpperCase()+id.slice(1); }

  /* ---------- Today strip items (home-page.js draws them) ---------- */
  function today(c){ const W=work(), E=enqs().filter(e=>e.status==='open'), late=E.filter(e=>due(e)<new Date()), a=W?W.act:{};
    let od=[], ready=[]; try{ if(window.MSSUPACC){ const DF=window.MSSUPDIST?MSSUPDIST.get():''; if(DF) MSSUPDIST.set(''); const R=MSSUPACC.rows(me()); if(DF) MSSUPDIST.set(DF); od=R.filter(r=>r.st==='overdue'); ready=R.filter(r=>r.st==='ready'); } }catch(e){}
    const fail=window.MSSUPPROD&&MSSUPPROD.failedIds?MSSUPPROD.failedIds(me(),prods()).length:0;
    return [{n:E.length,t:'Enquiries to answer',s:late.length?late.length+' overdue':'Stock, delivery and quote checks',href:SPE,ic:'lead',lvl:late.length?'hot':''},
      {n:a.ack||0,t:'Orders to acknowledge',s:'New purchase orders',href:ACT,ic:'send',lvl:a.ack?'hot':''},
      {n:a.proof||0,t:'Proofs to upload',s:'Acknowledged, waiting for your proof',href:ACT,ic:'proof'},
      {n:(a.start||0)+(a.ship||0),t:'To start or dispatch',s:(a.start||0)+' to start · '+(a.ship||0)+' to dispatch',href:ACT,ic:'truck'},
      {n:a.reply||0,t:'Problems & update requests',s:'Distributors waiting for your reply',href:ORD,ic:'late',lvl:'hot'},
      {n:a.sample||0,t:'Samples to confirm',s:'Unbranded samples',href:ORD+'#ms-do='+encodeURIComponent('[data-chip="smp"]'),ic:'appr'},
      {n:fail,t:'Feed problems',s:'Rows that failed at the last sync',href:SP+'#tab=feed',ic:'inv'},
      {n:ready.length,t:'Ready to invoice',s:'Shipped, invoice not sent',href:SP+'#tab=invoices',ic:'inv'},
      {n:od.length,t:'Payments overdue',s:'Owed to you past the due date',href:SP+'#tab=invoices',ic:'inv',lvl:'hot'}]; }

  /* ---------- render (same markup and classes as dist-dash.js) ---------- */
  function html(c){ if(window.MSDDASH&&MSDDASH.style) MSDDASH.style(); const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null;
    const viewing=va&&(va.person||va.role), vp=va&&va.person?team().find(u=>u.n===va.person):null;
    const roles=vp?personRoles(vp):va&&va.role?[va.role]:c.roles, who=vp?vp.n:va&&va.role?null:c.who;
    const lay=layoutFor(who,roles,!(va&&va.role&&!va.person)).filter(x=>!x.hidden);
    const cx=Object.assign({},c,{roles,who:who||c.who});
    const T=team();
    const bar=adm?`<div class="dd-va"><span>Dashboard</span><select data-sdrole aria-label="View a role’s dashboard"><option value="">My dashboard</option>${ROLES.map(r=>`<option value="${esc(r)}"${va&&va.role===r&&!va.person?' selected':''}>${esc(r)} dashboard</option>`).join('')}</select>
        <select data-sdperson aria-label="View a person’s dashboard"><option value="">View as a person…</option>${T.filter(u=>u.n!==c.who).map(u=>`<option value="${esc(u.n)}"${va&&va.person===u.n?' selected':''}>${esc(u.n)} · ${esc(personRoles(u).join(' + '))}</option>`).join('')}</select>
        ${viewing?'':`<button type="button" class="dd-cust" data-sdcust>Customise</button>`}</div>`:`<div class="dd-va"><span>Your dashboard · ${esc(roles.join(' + '))}</span><button type="button" class="dd-cust" data-sdcust>Customise</button></div>`;
    const banner=viewing?`<div class="dd-vb"><b>${vp?'Viewing as '+esc(vp.n)+' · '+esc(roles.join(' + ')):'Viewing the '+esc(va.role)+' dashboard'}</b><span>${vp?'Their layout and their chats and meetings. Read-only; this view is logged.':'The default layout for this role. Read-only.'}</span><button type="button" data-sdback>Back to my dashboard</button></div>`:'';
    const secs=lay.map(x=>{ const S=SECTIONS.find(s=>s.k===x.k); if(!S) return ''; let d={figs:[],todo:[]}; try{ d=BUILD[x.k](cx); }catch(e){ console.error(e); }
      const open=viewing&&x.k in vOpen?vOpen[x.k]:x.open, nT=d.todo.length, hot=d.todo.some(t=>t.warn);
      return `<section class="dd-sec${open?' open':''}${justOpened===x.k?' dd-anim':''}" data-ddsec="${x.k}" data-fx-card><header><button type="button" class="dd-tg" data-sdtg="${x.k}" aria-expanded="${open}"><span class="dd-ic" data-sdic="${x.k}"></span><h2>${esc(S.t)}</h2>${nT?`<span class="dd-cnt${hot?' hot':''}" title="${nT} to do">${nT>5?'5+':nT}</span>`:''}${!open&&d.figs[0]?`<span class="dd-peek">${esc(d.figs[0].label)}: <b>${esc(d.figs[0].value)}</b></span>`:''}<i class="dd-chev" aria-hidden="true"></i></button><a href="${esc(S.href)}">Open ${esc(S.t)} ›</a></header>
        ${open?`<div class="dd-body">${d.panel?`<div class="dd-panel">${d.panel}</div>`:''}${d.anchor?'<div class="kpis dd-susanchor"></div>':''}${d.figs.length?`<div class="dd-figs">${d.figs.map(f=>`<a class="dd-fig${f.warn?' warn':''}" href="${esc(f.href||S.href)}"><span>${esc(f.label)}</span><b data-fx-num>${esc(f.value)}</b>${f.sub?`<small>${esc(f.sub)}</small>`:''}</a>`).join('')}</div>`:''}
          ${d.todo.length?`<div class="dd-todo"><h3>To do</h3>${d.todo.slice(0,5).map((t,n)=>`<a href="${esc(t.href||S.href)}" style="--n:${n}"><i class="${t.warn?'w':''}"></i><span><b>${esc(t.t)}</b><small>${esc(t.s||'')}</small></span><em aria-hidden="true">›</em></a>`).join('')}</div>`:d.anchor?'':`<p class="dd-none dd-clear"><span>✓</span>All clear here.</p>`}</div>`:''}</section>`; }).join('');
    justOpened=null;
    return `<div class="dd" data-sd>${bar}${banner}<div class="dd-secs${viewing?' ro':''}">${secs||'<p class="dd-none">No sections are shown. Use Customise to bring them back.</p>'}</div></div>`; }

  function wire(root,c,rerender){ const el=root.querySelector('[data-sd]'); if(!el) return; const o=db(), adm=c.realRole==='Admin', va=adm?o.viewAs:null, viewing=va&&(va.person||va.role);
    const setVA=v=>{ vOpen={}; const x=db(); x.viewAs=v; if(v) x.log=[{at:new Date().toISOString(),by:c.who,viewed:v.person||v.role+' dashboard'}].concat(x.log||[]).slice(0,200); P(KEY,x); rerender(); };
    const r=el.querySelector('[data-sdrole]'); if(r) r.onchange=()=>setVA(r.value?{role:r.value}:null);
    const p=el.querySelector('[data-sdperson]'); if(p) p.onchange=()=>setVA(p.value?{person:p.value}:null);
    const b=el.querySelector('[data-sdback]'); if(b) b.onclick=()=>setVA(null);
    el.querySelectorAll('[data-sdtg]').forEach(t=>t.onclick=()=>{ const opening=t.getAttribute('aria-expanded')!=='true'; justOpened=opening?t.dataset.sdtg:null; if(viewing){ vOpen[t.dataset.sdtg]=opening; return rerender(); } const L=layoutFor(c.who,c.roles,true), x=L.find(y=>y.k===t.dataset.sdtg); if(x) x.open=!x.open; saveLayout(c.who,L); rerender(); });
    const cu=el.querySelector('[data-sdcust]'); if(cu) cu.onclick=()=>customise(c,rerender);
    syncIcons(el); setTimeout(()=>syncIcons(el),400); if(document.readyState!=='complete') window.addEventListener('load',()=>syncIcons(el),{once:true}); }

  function customise(c,rerender){ let L=layoutFor(c.who,c.roles,true); const w=document.createElement('div'); w.className='dd-scrim';
    const draw=()=>{ w.innerHTML=`<div class="dd-m" role="dialog" aria-modal="true" aria-label="Customise your dashboard"><h3>Customise your dashboard</h3><p>Show, hide and reorder sections. Your role sets the starting layout; this only changes yours.</p>
      <ol>${L.map((x,i)=>{ const S=SECTIONS.find(s=>s.k===x.k); return `<li><label><input type="checkbox" data-sdshow="${i}"${x.hidden?'':' checked'}> ${esc(S.t)}</label><span><button type="button" data-sdup="${i}" aria-label="Move ${esc(S.t)} up"${i?'':' disabled'}>↑</button><button type="button" data-sddn="${i}" aria-label="Move ${esc(S.t)} down"${i<L.length-1?'':' disabled'}>↓</button></span></li>`; }).join('')}</ol>
      <div class="dd-ma"><button type="button" data-ddreset>Reset to my role’s layout</button><span></span><button type="button" data-sdx>Cancel</button><button type="button" class="go" data-sdok>Save</button></div></div>`;
      w.querySelectorAll('[data-sdshow]').forEach(i=>i.onchange=()=>{ L[+i.dataset.sdshow].hidden=!i.checked; });
      w.querySelectorAll('[data-sdup]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.sdup; [L[i-1],L[i]]=[L[i],L[i-1]]; draw(); });
      w.querySelectorAll('[data-sddn]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.sddn; [L[i+1],L[i]]=[L[i],L[i+1]]; draw(); });
      w.querySelector('[data-ddreset]').onclick=()=>{ L=layoutFor(c.who,c.roles,false); draw(); };
      w.querySelector('[data-sdx]').onclick=()=>w.remove();
      w.querySelector('[data-sdok]').onclick=()=>{ saveLayout(c.who,L); w.remove(); rerender(); }; };
    draw(); document.body.appendChild(w); w.addEventListener('mousedown',e=>{ if(e.target===w) w.remove(); }); }

  return {SECTIONS,ROLE_LAYOUT,ROLES,normRole,personRoles,team,layoutFor,today,html,wire,ready};
})();
