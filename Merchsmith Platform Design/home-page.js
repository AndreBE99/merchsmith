/* home-page.js — role-based home dashboards (v3, Nov 2026)
   Distributor and customer views are now built from the real orders (MSDASH.lines() over ms-orders /
   ms-order-ops, the same data as the Orders and Finance dashboards), not fixed sample numbers:
   · Today strip: the few things that need you now (leads to reply to, orders to send, proofs waiting, deliveries this
     week, late or at risk, overdue invoices, missed calls), each opening the place to deal with it.
   · Figures with a 12-week trend line and a change against the previous period; good/bad colour
     depends on the figure (down is good for "late").
   · Period picker (this month so far / 30 days / 90 days / 12 months / pick a past month) and Mine / My team (by account manager) — distributor.
   · Orders in progress as one bar split by stage; top customers with change; recent activity from orders.
   · Everything links through. Motion from dash-fx.js (once per session; none with reduced motion).
   Platform Admin and team-user views keep their sample data (home-data.js) with the same look.
   · Supplier (Dec 2026): period picker, Today strip and sections by role from sup-dash.js (MSSDASH); the previous layout stays as supplierOld.
   · Customer (Nov 2026): by role from cust-dash.js (MSCDASH.build); the previous layout stays as customerOld.
   Store: localStorage 'ms-home-v1' {per, scope}. */
(function(){
  const H = window.HOME;
  const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const av = n => String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const main = document.getElementById('main');
  const DAY=864e5, now=()=>Date.now();
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const S=Object.assign({per:'90',scope:'mine'},J('ms-home-v1',{}));
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const ago=t=>{ const m=Math.round((now()-t)/60000); return m<60?Math.max(1,m)+' min ago':m<1440?Math.round(m/60)+' h ago':m<2880?'Yesterday':new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}); };
  const ORD='Merchsmith Orders.html', FIN='Merchsmith Finance.html', ORGS='Merchsmith Organisations.html', PROJ='Merchsmith Project - Autumn Giveaways.html';
  const IC={lead:'<path d="M4 13l2.5-7.5A2 2 0 0 1 8.4 4h7.2a2 2 0 0 1 1.9 1.5L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h4.5l1.5 2.5h4l1.5-2.5H20"/>',send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',proof:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',truck:'<path d="M14 18V6H2v12h2M14 9h4l4 4v5h-2M8 18h8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    late:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',inv:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    ok:'<path d="M20 6 9 17l-5-5"/>',appr:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'};
  const ic=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||18}" height="${s||18}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

  /* ---------- data ---------- */
  // periods: this month so far (mtd), rolling 30 / 90 / 365 days, or a whole past month ('m:YYYY-MM')
  const PER={'mtd':['This month',0],'30':['30 days',30],'90':['90 days',90],'365':['12 months',365]};
  const MON=d=>d.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  function range(){ const n=new Date(), p=String(S.per||'90');
    if(p==='mtd'){ const from=+new Date(n.getFullYear(),n.getMonth(),1), to=now()+DAY, pf=+new Date(n.getFullYear(),n.getMonth()-1,1), pt=Math.min(pf+(to-from),from);
      return {from,to,pf,pt,label:'This month so far',sub:'this month so far'}; }
    const m=p.match(/^m:(\d{4})-(\d{2})$/); if(m){ const y=+m[1], mo=+m[2]-1, from=+new Date(y,mo,1), to=+new Date(y,mo+1,1), pf=+new Date(y,mo-1,1);
      return {from,to,pf,pt:from,label:MON(new Date(from)),sub:MON(new Date(from))}; }
    const d=(PER[p]||PER['90'])[1], to=now()+DAY, from=to-d*DAY; return {from,to,pf:from-d*DAY,pt:from,label:'Last '+(PER[p]||PER['90'])[0],sub:'last '+(PER[p]||PER['90'])[0]}; }
  const months=()=>{ const n=new Date(), out=[]; for(let i=1;i<=12;i++){ const d=new Date(n.getFullYear(),n.getMonth()-i,1); out.push(['m:'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),MON(d)]); } return out; };
  const inR=(t,a,b)=>t&&+t>=a&&+t<b;
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  function allLines(){ try{ return window.MSDASH&&MSDASH.lines?MSDASH.lines():[]; }catch(e){ return []; } }
  const amOf=z=>{ try{ return MSDASH.amOf?MSDASH.amOf(z):''; }catch(e){ return ''; } };
  const me=()=>(window.MSID&&MSID.get?MSID.get().who:'Jess Doyle');
  const weekly=(L,f,n)=>{ n=n||12; const end=now()+DAY, out=[]; for(let k=n-1;k>=0;k--){ const b=end-k*7*DAY, a=b-7*DAY; out.push(f(L.filter(z=>inR(z.placed,a,b)))); } return out; };
  const active=z=>z.st!=='cancelled'&&z.st!=='delivered';
  const ordersOf=L=>[...new Set(L.map(z=>z.o.id))];
  // invoices on account that are past due and not marked paid (delivery + 30 days)
  function overdue(L){ const paid=J('ms-fin-paid',{}), out=[];
    L.filter(z=>z.o.onAccount&&z.st==='delivered'&&!(z.x&&z.x.paid)).forEach(z=>{ const N=String(z.o.ref||'').replace('MS-',''), key='INV-'+N+'-0'+(z.i+1); const d=z.del||z.due; if(paid[key]||!d) return; if(+d+30*DAY<now()) out.push({z,amt:z.sell*1.2,key}); }); return out; }
  function missedCalls(){ const o=J('ms-calls-v1',null); if(!o||!o.log) return 0; return Object.values(o.log).flat().filter(e=>e&&(e.outcome==='missed'||e.outcome==='voicemail')&&!e.seen).length; }

  /* ---------- pieces ---------- */
  function spark(vals,col){ if(!vals||vals.length<2||!vals.some(v=>v)) return ''; const w=110,h=30,mx=Math.max(...vals),mn=Math.min(...vals,0),st=w/(vals.length-1);
    const pts=vals.map((v,i)=>[i*st,h-3-((v-mn)/(mx-mn||1))*(h-6)]), d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    return `<svg class="hd-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true" data-fx-line><path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  // k: {label,value(str),num,prev,lowGood,href,spark,foot,warn}
  function kpi(k){ const d=k.prev!=null&&k.prev!==0&&k.num!=null?((k.num-k.prev)/Math.abs(k.prev))*100:null, good=d==null?null:(k.lowGood?d<=0:d>=0), flat=d!=null&&Math.abs(d)<0.5;
    const col=k.warn?'#d92d20':'var(--periwinkle-deep,#4b50c0)';
    return `<a class="kpi hd-kpi${k.warn?' warn':''}" href="${esc(k.href||'#')}" data-fx-card><div class="lab">${esc(k.label)}</div><div class="val" data-fx-num>${esc(k.value)}</div>
      <div class="hd-kf">${d!=null&&isFinite(d)?`<span class="delta ${flat?'down':good?'up':'bad'}">${flat?'':d>=0?'▲ ':'▼ '}${flat?'No change':Math.abs(Math.round(d))+'%'}</span><small>vs previous</small>`:k.foot?`<span class="delta ${k.warn?'warn':'down'}">${esc(k.foot)}</span>`:''}</div>
      ${k.spark?spark(k.spark,col):''}</a>`; }
  function kpis(arr){ return `<div class="kpis">${arr.map(kpi).join('')}</div>`; }
  function today(items){ const it=items.filter(x=>x&&x.n>0);
    return `<section class="hd-today" data-fx-card aria-label="Today"><div class="hd-th"><b>Today</b><span>${it.length?it.length+' thing'+(it.length===1?'':'s')+' need'+(it.length===1?'s':'')+' you':'All clear'}</span></div>
      ${it.length?`<div class="hd-ti">${it.map(x=>`<a href="${esc(x.href)}" class="${x.lvl||''}"><span class="hd-tic">${ic(x.ic,18)}</span><b data-fx-num>${x.n}</b><span><span>${esc(x.t)}</span>${x.s?`<small>${esc(x.s)}</small>`:''}</span></a>`).join('')}</div>`
        :`<p class="hd-clear">${ic('ok',18)} Nothing needs you right now.</p>`}</section>`; }
  function ranks(arr){ const mx=Math.max(1,...arr.map(r=>r.num||0));
    return arr.length?`<div class="rank">${arr.map(r=>`<a class="r" href="${esc(r.href||ORGS)}"><span class="n">${esc(r.n)}</span><span class="v">${esc(r.v)}${r.d!=null&&isFinite(r.d)?` <em class="${r.d>=0?'up':'dn'}">${r.d>=0?'▲':'▼'} ${Math.abs(Math.round(r.d))}%</em>`:r.isNew?' <em class="up">New</em>':''}</span><span class="track"><i data-fx-x style="width:${Math.round((r.num||0)/mx*100)}%"></i></span></a>`).join('')}</div>`:'<p class="hd-empty">No orders in this period.</p>'; }
  function tlist(arr,href){ return `<div class="list">${arr.map(t=>`<a class="lrow" href="${esc(t.href||href||'#')}"><span class="dot ${t.warn?'warn':''}"></span><span class="lt">${esc(t.t)}</span><span class="tag ${t.warn?'warn':''}">${esc(t.tag)}</span></a>`).join('')}</div>`; }
  function alist(arr){ return arr.length?`<div class="list">${arr.map(a=>`<a class="lrow" href="${esc(a.href||'#')}"><span class="av">${av(a.who)}</span><span class="lt"><b>${esc(a.who)}</b> ${esc(a.t)}<small>${esc(a.w)}</small></span></a>`).join('')}</div>`:'<p class="hd-empty">No activity yet.</p>'; }
  function progs(arr){ return arr.map(p=>`<a class="prow" href="${esc(p.href||PROJ)}"><div class="ph"><b>${esc(p.n)}${window.MSPREF&&MSPREF.of(p.n)?' '+MSPREF.tag(p.n):''}</b><span class="st">${esc(p.stage||p.note||'')} ${p.d?'· '+esc(p.d):''}</span></div><div class="tk"><i data-fx-x style="width:${p.pct!=null?p.pct:100}%"></i></div></a>`).join(''); }
  // orders in progress as one bar split by stage
  const GROUPS=[['To send',['received'],'#98a2b3'],['With supplier',['sent','ack'],'#8b8fe0'],['Proof',['proof','confirmed'],'#f5b041'],['In production',['prod'],'#4b50c0'],['Dispatched',['dispatch'],'#12b76a']];
  function pipeline(L){ const A=L.filter(active), n=GROUPS.map(g=>({g,c:ordersOf(A.filter(z=>g[1].includes(z.st))).length})), t=n.reduce((s,x)=>s+x.c,0);
    if(!t) return '<p class="hd-empty">No orders in progress.</p>';
    return `<div class="hd-pipe" role="img" aria-label="${n.map(x=>x.c+' '+x.g[0]).join(', ')}">${n.filter(x=>x.c).map(x=>`<a href="${ORD}" style="flex:${x.c};background:${x.g[2]}" title="${x.c} ${esc(x.g[0])}" data-fx-x></a>`).join('')}</div>
      <div class="hd-pleg">${n.map(x=>`<a href="${ORD}"><i style="background:${x.g[2]}"></i><b data-fx-num>${x.c}</b><span>${esc(x.g[0])}</span></a>`).join('')}</div>`; }
  function activity(L,limit){ const out=[], seen=new Set();
    L.forEach(z=>{ if(seen.has(z.o.id)) return; seen.add(z.o.id); const o=z.o, x=z.x||{};
      out.push({at:+z.placed,who:o.customerName||'Customer',t:'placed '+o.ref+(o.project?' · '+o.project:''),href:ORD+'#order='+o.id});
      (x.activity||[]).slice(-3).forEach(a=>{ if(a&&a.at&&!/^Order placed/.test(a.text||'')) out.push({at:+new Date(a.at),who:a.by||'Someone',t:String(a.text||'').charAt(0).toLowerCase()+String(a.text||'').slice(1),href:ORD+'#order='+o.id}); });
      (x.lines||[]).forEach((Ln,i)=>{ const t=Ln&&Ln.t||{}; if(t.delivered) out.push({at:+new Date(t.delivered),who:o.customerName,t:'received '+((o.lines[i]||{}).name||'their order'),href:ORD+'#order='+o.id}); else if(t.dispatch) out.push({at:+new Date(t.dispatch),who:(o.lines[i]||{}).supplier||'Supplier',t:'dispatched '+((o.lines[i]||{}).name||'an item')+' for '+o.customerName,href:ORD+'#order='+o.id}); }); });
    return out.filter(a=>a.at&&a.at<=now()).sort((a,b)=>b.at-a.at).slice(0,limit||5).map(a=>Object.assign(a,{w:ago(a.at)})); }

  function btn(icon,label,href,primary){ return `<a class="btn ${primary?'':'ghost'}" href="${href}"><svg class="icn"><use href="#${icon}"/></svg>${esc(label)}</a>`; }
  function greet(d,actions,ctl){ const hr=new Date().getHours(); const g=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
    return `<div class="greet"><div><h1>${g}, ${esc(String(d.who).split(' ')[0])}</h1><div class="sub">${esc(d.role)} · ${esc(d.org)}</div></div>
      <div class="actions">${ctl||''}${actions.join('')}</div></div>`; }
  function controls(scope){ return `<div class="hd-ctl">${scope?`<div class="hd-seg" role="group" aria-label="Whose work">${[['mine','Mine'],['team','My team']].map(([k,l])=>`<button type="button" class="${S.scope===k?'on':''}" data-hscope="${k}" aria-pressed="${S.scope===k}">${l}</button>`).join('')}</div>`:''}
      <div class="hd-seg" role="group" aria-label="Period">${Object.entries(PER).map(([k,v])=>`<button type="button" class="${S.per===k?'on':''}" data-hper="${k}" aria-pressed="${S.per===k}">${v[0]}</button>`).join('')}
        <select class="hd-mon${/^m:/.test(S.per)?' on':''}" data-hmon aria-label="Pick a month"><option value="">Pick a month</option>${months().map(([k,l])=>`<option value="${k}"${S.per===k?' selected':''}>${l}</option>`).join('')}</select></div></div>`; }

  /* ---------- views ---------- */
  const VIEWS = {
    distributor(d){ const Lall=allLines(); if(!Lall.length) return VIEWS.distributorSample(d);
      const mine=Lall.filter(z=>amOf(z)===me()), L=S.scope==='mine'&&mine.length?mine:Lall, R=range();
      const cur=L.filter(z=>z.st!=='cancelled'&&inR(z.placed,R.from,R.to)), prv=L.filter(z=>z.st!=='cancelled'&&inR(z.placed,R.pf,R.pt));
      const sales=sum(cur,z=>z.sell), pSales=sum(prv,z=>z.sell), prof=sum(cur,z=>z.profit), pProf=sum(prv,z=>z.profit);
      const mg=sales?prof/sales*100:0, pmg=pSales?pProf/pSales*100:null;
      const lateL=L.filter(z=>active(z)&&(z.late||z.risk)), openO=ordersOf(L.filter(active));
      const toSend=ordersOf(L.filter(z=>z.st==='received')), proofs=L.filter(z=>z.st==='proof'), week=L.filter(z=>active(z)&&z.due&&+z.due>=now()-DAY&&+z.due<now()+7*DAY), od=overdue(L), mc=missedCalls();
      const cust={}, pcust={}; cur.forEach(z=>{ cust[z.cust]=(cust[z.cust]||0)+z.sell; }); prv.forEach(z=>{ pcust[z.cust]=(pcust[z.cust]||0)+z.sell; });
      const top=Object.entries(cust).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,v])=>({n,num:v,v:gbp(v),d:pcust[n]?(v-pcust[n])/pcust[n]*100:null,isNew:!pcust[n]}));
      const who=S.scope==='mine'&&mine.length?'Your customers':'Your team';
      // Nov 2026: the sections below the Today strip come from dist-dash.js (by role and menu section)
      const DD=window.MSDDASH, myRec=DD?DD.team().find(u=>u.n===me()):null, ddc=DD?{L:Lall,R,amOf,overdue,missedCalls,who:me(),roles:DD.personRoles(myRec||{role:(window.MSID&&MSID.get?MSID.get().role:'Admin')}),realRole:DD.normRole(myRec?myRec.role:(window.MSID&&MSID.get?MSID.get().role:'Admin'))}:null;
      const oldDist=()=>`
      ${kpis([
        {label:'Sales',value:gbp(sales),num:sales,prev:pSales,href:ORD,spark:weekly(L,X=>sum(X.filter(z=>z.st!=='cancelled'),z=>z.sell))},
        {label:'Gross margin',value:(Math.round(mg*10)/10)+'%',num:mg,prev:pmg,href:FIN,spark:weekly(L,X=>{ const s=sum(X,z=>z.sell); return s?sum(X,z=>z.profit)/s*100:0; })},
        {label:'Orders in progress',value:String(openO.length),href:ORD,foot:ordersOf(cur).length+' placed in this period',spark:weekly(L,X=>ordersOf(X).length)},
        {label:'Late or at risk',value:String(lateL.length),num:lateL.length,href:ORD,warn:lateL.length>0,foot:lateL.length?'Needs attention':'All on track'}])}
      <div class="cols"><div>
        <div class="card" data-fx-card><div class="card-h"><h3>Orders in progress</h3><a href="${ORD}">Orders ›</a></div>${pipeline(L)}</div>
        <div class="card" data-fx-card><div class="card-h"><h3>Top customers</h3><a href="${ORGS}">Organisations ›</a></div><p class="ch-sub">${esc(who)} · sales, ${esc(R.sub)}</p>${ranks(top)}</div>
      </div><div>
        <div class="card" data-fx-card><div class="card-h"><h3>Your tasks</h3><a href="${PROJ}">Projects ›</a></div>${tlist(d.tasks,PROJ)}</div>
        <div class="card" data-fx-card><div class="card-h"><h3>Recent activity</h3><a href="${ORD}">Orders ›</a></div>${alist(activity(L,5))}</div>
      </div></div>`;
      if(DD) window.__ddctx=ddc;
      return `
      ${greet(d,[btn('h-grid','Open project view',PROJ),btn('h-store','Browse store','Merchsmith Store.html',1)],controls(true))}
      ${today([
        {n:toSend.length,t:'Orders to send to suppliers',s:'Purchase orders not sent yet',href:ORD,ic:'send',lvl:toSend.length?'hot':''},
        {n:proofs.length,t:'Proofs to check',s:'Waiting on a supplier proof or your approval',href:ORD,ic:'proof'},
        {n:lateL.length,t:'Late or at risk',s:'Due soon and not in production, or past due',href:ORD,ic:'late',lvl:'hot'},
        {n:week.length,t:'Deliveries due this week',s:'Check they’re on track',href:ORD,ic:'truck'},
        {n:od.length,t:'Overdue invoices',s:gbp(sum(od,x=>x.amt))+' to chase',href:FIN,ic:'inv',lvl:'hot'},
        {n:mc,t:'Missed calls',s:'Including voicemails',href:'Merchsmith Calls.html',ic:'call'},
        (()=>{ const L=window.MSLEADS?MSLEADS.needReply(me()):[], late=L.filter(l=>MSLEADS.overdue(l)).length; return {n:L.length,t:'Leads to reply to',s:late?late+' waiting over '+MSLEADS.settings().replyHours+'h':'Yours and unassigned',href:'Merchsmith Leads.html',ic:'lead',lvl:late?'hot':''}; })()])}
      ${DD?DD.html(ddc):oldDist()}`; },
    distributorSample(d){ return `${greet(d,[btn('h-grid','Open project view',PROJ),btn('h-store','Browse store','Merchsmith Store.html',1)])}
      ${kpis(d.kpis.map(k=>({label:k.label,value:k.value,foot:k.delta,warn:k.warn,href:ORD})))}
      <div class="cols"><div><div class="card" data-fx-card><h3>Your tasks</h3>${tlist(d.tasks,PROJ)}</div></div><div><div class="card" data-fx-card><h3>Recent activity</h3>${alist(d.activity)}</div></div></div>`; },
    customer(d){ const CD=window.MSCDASH; if(CD){ try{ const R=range(), o=CD.build({L:allLines(),R,d}), org=(window.MSORG&&MSORG.name&&MSORG.name('customer'))||'Citrix';
        return `${greet(Object.assign({},d,{org,role:o.roleLbl}),o.actions.map(a=>btn(a[0],a[1],a[2],a[3])),controls(false))}${o.top}${today(o.today)}${kpis(o.kpis)}${o.body}`; }catch(e){ console.error(e); } }
      return VIEWS.customerOld(d); },
    customerOld(d){ const CU='citrix', Lall=allLines().filter(z=>z.custId===CU); const R=range();
      const cur=Lall.filter(z=>z.st!=='cancelled'&&inR(z.placed,R.from,R.to)), prv=Lall.filter(z=>z.st!=='cancelled'&&inR(z.placed,R.pf,R.pt));
      const spend=sum(cur,z=>z.sell), pSpend=sum(prv,z=>z.sell), openO=ordersOf(Lall.filter(active)), soon=Lall.filter(z=>active(z)&&z.due&&+z.due<now()+30*DAY).sort((a,b)=>a.due-b.due);
      const week=soon.filter(z=>+z.due<now()+7*DAY), od=overdue(Lall), org=(window.MSORG&&MSORG.name&&MSORG.name('customer'))||'Citrix';
      const dl=soon.slice(0,4).map(z=>({n:z.l.name,d:new Date(z.due).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}),note:z.late?'Late':z.risk?'At risk':'On track',pct:Math.round(((({received:0,sent:1,ack:2,proof:3,confirmed:4,prod:5,dispatch:6,delivered:7})[z.st]||0)/7)*100),href:ORD+'#order='+z.o.id}));
      return `
      ${greet(Object.assign({},d,{org}),[btn('h-store','Browse store','Merchsmith Store.html'),btn('h-grid','My projects',PROJ,1)],controls(false))}
      ${today([
        {n:d.approvals.length,t:'Waiting for your approval',s:'Proofs and prices',href:PROJ,ic:'appr',lvl:'hot'},
        {n:week.length,t:'Deliveries this week',s:week[0]?'Next: '+week[0].l.name:'',href:ORD,ic:'truck'},
        {n:od.length,t:'Invoices overdue',s:gbp(sum(od,x=>x.amt)),href:'Merchsmith Customer Finance.html',ic:'inv',lvl:'hot'}])}
      ${kpis([
        {label:'Spend',value:gbp(spend),num:spend,prev:pSpend,href:ORD,spark:weekly(Lall,X=>sum(X.filter(z=>z.st!=='cancelled'),z=>z.sell))},
        {label:'Orders in progress',value:String(openO.length),href:ORD,foot:ordersOf(cur).length+' placed in this period'},
        {label:'Awaiting your approval',value:String(d.approvals.length),href:PROJ,warn:d.approvals.length>0,foot:d.approvals.length?'Action needed':'Nothing waiting'},
        {label:'Deliveries next 30 days',value:String(soon.length),href:ORD,foot:soon.filter(z=>z.late||z.risk).length?soon.filter(z=>z.late||z.risk).length+' at risk':'On track'}])}
      <div class="cols"><div>
        <div class="card" data-fx-card><h3>Awaiting your approval</h3><p class="ch-sub">These need a decision to keep moving</p>${tlist(d.approvals,PROJ)}</div>
        <div class="card" data-fx-card><div class="card-h"><h3>My projects</h3><a href="${PROJ}">Open ›</a></div>${progs(d.projects)}</div>
        <div class="card" data-fx-card><h3>Reorder favourites</h3><p class="ch-sub">Quick add to a new project</p><div class="chips">${d.reorder.map(r=>`<a class="c" href="Merchsmith Store.html">${esc(r)} +</a>`).join('')}</div></div>
      </div><div>
        <div class="card" data-fx-card><div class="card-h"><h3>Upcoming deliveries</h3><a href="${ORD}">Orders ›</a></div>${dl.length?progs(dl):'<p class="hd-empty">Nothing due in the next 30 days.</p>'}</div>
      </div></div>`; },
    admin(d){ return `
      ${greet(d,[btn('h-grid','Open admin console','Merchsmith Admin.html'),btn('h-up','Revenue report','Merchsmith Admin.html',1)])}
      ${kpis(d.kpis.map(k=>({label:k.label,value:k.value,foot:k.delta,href:'Merchsmith Admin.html',spark:k.label==='Platform MRR'?d.trend:null})))}
      <div class="cols"><div>
        <div class="card" data-fx-card><div class="card-h"><h3>Platform revenue</h3><a href="Merchsmith Admin.html">Last 12 months ›</a></div>
          <div class="trend">${d.trend.map(v=>`<span class="bar" data-fx-y style="height:${v}%"></span>`).join('')}</div></div>
        <div class="card" data-fx-card><div class="card-h"><h3>Top distributors by GMV</h3><a href="Merchsmith Admin.html">View all ›</a></div>${ranks(d.leaderboard.map(r=>({n:r.n,v:r.v,num:r.pct,href:'Merchsmith Admin.html'})))}</div>
      </div><div>
        <div class="card" data-fx-card><h3>Needs attention</h3><p class="ch-sub">Billing, risk &amp; onboarding</p>${tlist(d.tasks,'Merchsmith Admin.html')}</div>
        <div class="card" data-fx-card><h3>System health</h3><div class="health">${d.health.map(h=>`<div class="hrow"><span>${esc(h.k)}</span><b>${esc(h.v)}</b></div>`).join('')}</div></div>
        <div class="card" data-fx-card><h3>Recent activity</h3>${alist(d.activity.map(a=>Object.assign({href:'Merchsmith Admin.html'},a)))}</div>
      </div></div>`; },
    // Dec 2026 (supplier audit S3): live figures from the supplier's orders and enquiries (sup-work.js); the seed data is only a fallback
    // Dec 2026: the supplier dashboard matches the distributor's — period picker, Today strip and one section per menu area
    // by role, with Customise and View as (sup-dash.js, MSSDASH). supplierOld stays as the fallback.
    supplier(d){ const SD=window.MSSDASH; if(!SD) return VIEWS.supplierOld(d);
      SD.ready(()=>{ if(!window.__sdReady){ window.__sdReady=1; if(role==='supplier') render(); } });
      if(!window.__sdLoad){ window.__sdLoad=1; if(document.readyState!=='complete') window.addEventListener('load',()=>setTimeout(()=>{ if(role==='supplier') render(); },300),{once:true}); }   // chats and calendar seed their data late
      const g=(window.MSID&&MSID.get?MSID.get():{})||{}, who=g.who||d.who, rec=SD.team().find(u=>u.n===who), roles=SD.personRoles(rec||{role:g.role}), R=range();
      const sdc={R,who,roles,realRole:SD.normRole(rec?rec.role:g.role)}; window.__sdctx=sdc;
      const SPE='Merchsmith Supplier Portal.html#tab=enquiries';
      return `${greet(Object.assign({},d,{who,role:roles.join(' + ')}),[btn('h-bell','Open enquiries',SPE),btn('h-grid','My orders',ORD,1)],controls(false))}
      ${today(SD.today(sdc))}
      ${SD.html(sdc)}`; },
    supplierOld(d){ const SPE='Merchsmith Supplier Portal.html#tab=enquiries', ACT=ORD+'#ms-do='+encodeURIComponent('[data-chip="act"]'), W=window.MSSUPWORK?MSSUPWORK.summary():null;
      if(W){ const now=Date.now(), day=t=>{ const x=new Date(t), dd=Math.round((new Date(x).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5); return dd<0?'Overdue':dd===0?'Today':dd===1?'Tomorrow':x.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); };
        const TY={stock:'Stock',delivery:'Delivery',quote:'Quote'}, lateE=W.enquiries.filter(e=>new Date(e.due||e.at)<now).length;
        d=Object.assign({},d,{
          kpis:[{label:'Enquiries to answer',value:String(W.enquiries.length),delta:lateE?lateE+' overdue':'none overdue',warn:!!lateE,href:SPE},
            {label:'Orders needing action',value:String(W.needs),delta:W.open+' open'+(W.samples?' · '+W.samples+' sample'+(W.samples>1?'s':''):'')+(W.act.reply?' · '+W.act.reply+' to reply to':''),warn:W.overdue>0,href:ACT},
            {label:'Proofs to upload',value:String(W.act.proof),delta:W.act.ack?W.act.ack+' to acknowledge':'none to acknowledge',warn:W.act.proof>0,href:ACT},
            {label:'On-time rate',value:W.onTime==null?'—':W.onTime+'%',delta:'dispatched orders',href:ORD}],
          enquiries:W.enquiries.slice(0,5).map(e=>({t:TY[e.type]+' — '+e.product+(e.variant?' ('+e.variant+')':'')+(e.qty?', qty '+Number(e.qty).toLocaleString('en-GB'):''),tag:TY[e.type],warn:new Date(e.due||e.at)<now,href:SPE})),
          orders:W.inProd.map(o=>({n:o.name+' ×'+o.qty.toLocaleString('en-GB'),stage:o.st,pct:o.pct,href:o.href})),
          deadlines:W.deadlines.slice(0,6).map(x=>({t:x.t,d:day(x.due),warn:new Date(x.due)<now+864e5,href:x.href})) }); }
      return `
      ${greet(d,[btn('h-bell','Open enquiries',SPE),btn('h-grid','My orders',ORD,1)])}
      ${kpis(d.kpis.map(k=>({label:k.label,value:k.value,foot:k.delta,warn:k.warn,href:k.href||ORD})))}
      <div class="cols"><div>
        <div class="card" data-fx-card><div class="card-h"><h3>Enquiries to respond to</h3><a href="${SPE}">Enquiries ›</a></div><p class="ch-sub">Stock, delivery &amp; quote checks</p>${d.enquiries.length?tlist(d.enquiries,SPE):'<p class="ch-sub">Nothing to answer.</p>'}</div>
        <div class="card" data-fx-card><div class="card-h"><h3>Orders in production</h3><a href="${ORD}">Orders ›</a></div>${d.orders.length?progs(d.orders.map(o=>Object.assign({href:ORD},o))):'<p class="ch-sub">Nothing in production.</p>'}</div>
      </div><div>
        <div class="card" data-fx-card><h3>Deadlines</h3>${d.deadlines.length?tlist(d.deadlines.map(x=>({t:x.t,tag:x.d,warn:x.warn,href:x.href})),ORD):'<p class="ch-sub">Nothing due.</p>'}</div>
      </div></div>`; },
    user(d){ return `
      ${greet(d,[btn('h-grid','My projects',PROJ),btn('h-store','Browse store','Merchsmith Store.html',1)])}
      ${kpis(d.kpis.map(k=>({label:k.label,value:k.value,foot:k.delta,warn:k.warn,href:PROJ})))}
      <div class="cols"><div>
        <div class="card" data-fx-card><h3>My tasks</h3><p class="ch-sub">Assigned to you</p>${tlist(d.tasks,PROJ)}</div>
        <div class="card" data-fx-card><div class="card-h"><h3>My projects</h3><a href="${PROJ}">Open ›</a></div>${progs(d.projects)}</div>
      </div><div>
        <div class="card" data-fx-card><h3>My recent activity</h3>${alist(d.activity)}</div>
      </div></div>`; }
  };

  const css=`
  .hd-ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  .hd-seg{display:inline-flex;gap:2px;background:#fff;border:1.5px solid var(--line-soft);border-radius:11px;padding:3px;}
  .hd-seg button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 11px;border-radius:8px;cursor:pointer;white-space:nowrap;}
  .hd-seg button.on{background:var(--periwinkle-deep);color:#fff;}
  .hd-mon{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 8px;border-radius:8px;cursor:pointer;max-width:150px;}
  .hd-mon.on{background:var(--periwinkle-deep);color:#fff;}
  .hd-today{background:linear-gradient(135deg,var(--periwinkle-deep,#5860A6) 0%,var(--periwinkle,#7B85C5) 100%);color:#fff;border-radius:18px;padding:16px 18px;margin:22px 0 0;box-shadow:0 10px 30px color-mix(in srgb,var(--periwinkle-deep,#5860A6) 22%,transparent);}
  .hd-th{display:flex;align-items:baseline;gap:10px;margin:0 2px 12px;} .hd-th b{font-family:var(--serif);font-weight:500;font-size:22px;} .hd-th span{font-size:13px;opacity:.85;}
  .hd-ti{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;}
  .hd-ti a{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:10px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);border-radius:13px;padding:11px 13px;color:#fff;}
  .hd-ti a:hover{background:rgba(255,255,255,.2);} .hd-ti a.hot{background:#fff;color:var(--ink);border-color:#fff;} .hd-ti a.hot .hd-tic{background:#fdecec;color:#d92d20;}
  .hd-tic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);}
  .hd-ti b{font-family:var(--serif);font-weight:500;font-size:28px;line-height:1;} .hd-ti a>span:last-child{display:flex;flex-direction:column;min-width:0;} .hd-ti a>span>span{font-size:13px;font-weight:700;line-height:1.3;} .hd-ti small{font-size:11.5px;opacity:.8;line-height:1.35;}
  .hd-clear{display:flex;align-items:center;gap:8px;margin:0 2px 2px;font-size:14px;}
  .hd-kpi{display:flex;flex-direction:column;position:relative;overflow:hidden;color:inherit;}
  .hd-kpi.warn{border-color:#f3b8b2;} .hd-kpi.warn .val{color:#b42318;}
  .hd-kf{display:flex;align-items:center;gap:6px;min-height:22px;} .hd-kf small{font-size:11.5px;color:var(--muted);}
  .kpi .delta.bad{color:#b42318;background:#fdecec;}
  .hd-spark{position:absolute;right:14px;bottom:14px;width:110px;height:30px;opacity:.9;}
  .hd-pipe{display:flex;gap:3px;height:18px;border-radius:9px;overflow:hidden;margin:6px 0 14px;} .hd-pipe a{display:block;min-width:6px;transform-origin:left;}
  .hd-pipe a:hover{filter:brightness(1.1);}
  .hd-pleg{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;} .hd-pleg a{display:grid;grid-template-columns:10px 1fr;gap:2px 8px;align-items:center;background:var(--paper);border-radius:10px;padding:9px 11px;} .hd-pleg a:hover{background:var(--tint-peri);}
  .hd-pleg i{width:10px;height:10px;border-radius:3px;grid-row:span 2;} .hd-pleg b{font-family:var(--serif);font-weight:500;font-size:22px;line-height:1;} .hd-pleg span{font-size:11.5px;color:var(--muted);font-weight:600;grid-column:2;}
  .rank a.r{color:inherit;} .rank a.r:hover .n{color:var(--periwinkle-deep);} .rank .r em{font-style:normal;font-size:11px;font-weight:800;margin-left:4px;} .rank .r em.up{color:var(--green-deep,#1d7c4d);} .rank .r em.dn{color:#b42318;}
  a.lrow{color:inherit;} a.lrow:hover .lt{color:var(--periwinkle-deep);} a.prow{display:block;color:inherit;} a.prow:hover b{color:var(--periwinkle-deep);}
  .hd-empty{font-size:13px;color:var(--muted);margin:4px 0;}
  .hd-note{font-size:12.5px;color:var(--muted);margin:12px 2px -8px;text-align:right;}
  .card-h a,.hd-ti a,.hd-pleg a{text-decoration:none;}
  @media(max-width:700px){.hd-spark{display:none;} .greet .actions{width:100%;} .hd-ctl{width:100%;} .hd-seg{flex-wrap:wrap;max-width:100%;}}`;
  try{ const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st); }catch(e){}

  let role = (window.MSID ? MSID.current() : 'distributor');
  function render(){
    const d=H[role]; if(!d) return;
    const hv=document.getElementById('hav'); if(hv) hv.textContent=av(d.who);
    main.innerHTML=VIEWS[role](d);
    main.querySelectorAll('[data-hper]').forEach(b=>b.onclick=()=>{ S.per=b.dataset.hper; P('ms-home-v1',S); render(); });
    const mo=main.querySelector('[data-hmon]'); if(mo) mo.onchange=()=>{ if(!mo.value) return; S.per=mo.value; P('ms-home-v1',S); render(); };
    main.querySelectorAll('[data-hscope]').forEach(b=>b.onclick=()=>{ S.scope=b.dataset.hscope; P('ms-home-v1',S); render(); });
    if(role==='distributor'&&window.MSDDASH&&window.__ddctx) MSDDASH.wire(main,window.__ddctx,render);
    if(role==='customer'&&window.MSCDASH) MSCDASH.wire(main,render);
    if(role==='supplier'&&window.MSSDASH&&window.__sdctx) MSSDASH.wire(main,window.__sdctx,render);
    if(window.MSFX) MSFX.run(main,'home-'+role);
  }
  window.addEventListener('ms-identity-change', ()=>{ role = MSID.current(); render(); });
  render();
  // later scripts (cust-lead.js, sustainability) feed the distributor sections: draw once more when they're in
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{ if(role==='distributor'&&window.MSDDASH) render(); });
})();
