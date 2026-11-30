/* ============================================================
   org-stats.js (v5) — customer and supplier stats (Organisations, Nov 2026).
   1) Organisations › Stats tab: Customers, Customer users and Suppliers, each with headline figures and a table
      that sorts (click a heading), searches, filters and pages (25/50/100). Period: last 90 days or 12 months,
      this or last financial year, a financial quarter or month, all time, or a date range; each compares with the
      same length of time just before it. Account manager filter at the top applies to everything.
   2) A Stats section in each customer's and supplier's profile: their own trend over the last 12 months,
      their share of the business and how they compare with the average.
   Who sees what: customer stats for Admin, Sales Manager, Account Manager and Finance; supplier stats for
   Admin, Production Manager and Finance. Costs, gross profit and margin follow MSPEOPLE.can('margin').
   Data: order lines from dashboards.js (MSDASH.lines: ms-orders + ms-order-ops), MSCUSTACCT (credit),
   MSLEAD (setup stage), MSCAT + MSSUS (sustainability), step times on each line (L.t.sent/ack/proof).
   Store: 'ms-orgstats-v1' {per, from, to, view, am, t:{cust|user|sup:{sort,dir,page,size,q,f}}} (the viewer's last choices).
   window.MSORGSTATS: allowed(kind) · mount(el) · custHTML(c) · supHTML(s)
   ============================================================ */
window.MSORGSTATS=window.MSORGSTATS||(function(){
  const KEY='ms-orgstats-v1', DAY=864e5, H=36e5;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{}; }catch(e){ return {}; } };
  const P=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const pc=n=>n==null||!isFinite(n)?'—':(Math.round(n*10)/10)+'%';
  const fD=d=>d?new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const now=()=>new Date(), sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  const D=()=>window.ORG_DATA||{customers:[],suppliers:[]};

  // who can see what (Merchsmith User Roles.html)
  const roles=()=>window.MSPEOPLE&&MSPEOPLE.viewerRoles?MSPEOPLE.viewerRoles():['Admin'];
  const isPlat=()=>window.MSID&&MSID.current&&MSID.current()==='admin';
  function allowed(kind){ if(isPlat()) return true; const R=roles(); if(R.includes('Admin')||R.includes('Finance')) return true;
    return kind==='cust'?R.some(r=>r==='Sales Manager'||r==='Account Manager'):R.includes('Production Manager'); }
  const margin=()=>isPlat()||!window.MSPEOPLE||!MSPEOPLE.can||MSPEOPLE.can('margin');

  // supplier names on order lines don't always match the organisation's name ("PrintHouse" / "PrintHouse Studio")
  const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,'').split(' ')[0];
  const supMatch=(org,name)=>!!name&&(name===org.name||norm(name)===norm(org.name));
  const lines=()=>window.MSDASH&&MSDASH.lines?MSDASH.lines():[];

  // periods: rolling, financial year (from Orders › Team targets, ms-targets-v2.fy, default April), its quarters
  // and months, all time, or a date range. Each compares with the same length of time just before it.
  const fyStart=()=>{ try{ const v=(JSON.parse(localStorage.getItem('ms-targets-v2')||'null')||{}).fy; return v!=null&&v>=0&&v<12?+v:3; }catch(e){ return 3; } };
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fyY=()=>{ const n=now(), fs=fyStart(); return n.getMonth()>=fs?n.getFullYear():n.getFullYear()-1; };
  const fyName=y=>fyStart()===0?String(y):y+'/'+String((y+1)%100).padStart(2,'0');
  function periods(){ const fs=fyStart(), y=fyY();
    return [['Rolling',[['d90','Last 90 days'],['d365','Last 12 months']]],
      ['Financial year',[['fy','This financial year (FY '+fyName(y)+')'],['lfy','Last financial year (FY '+fyName(y-1)+')']].concat([0,1,2,3].map(q=>['q'+q,'Q'+(q+1)+' · '+MON[(fs+q*3)%12]+'–'+MON[(fs+q*3+2)%12]]))],
      ['Financial year months',Array.from({length:12},(_,i)=>{ const d=new Date(y,fs+i,1); return ['m'+i,d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})]; })],
      ['Other',[['all','All time'],['custom','Date range…']]]]; }
  const isoDay=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  function range(k,S){ const n=now(), fs=fyStart(), y=fyY(); let from, to=new Date(+n+DAY); k=String(k).replace(/^(\d+)$/,'d$1');
    if(k==='fy'){ from=new Date(y,fs,1); } else if(k==='lfy'){ from=new Date(y-1,fs,1); to=new Date(y,fs,1); }
    else if(/^q\d$/.test(k)){ const q=+k[1]; from=new Date(y,fs+q*3,1); to=new Date(y,fs+q*3+3,1); }
    else if(/^m\d+$/.test(k)){ const i=+k.slice(1); from=new Date(y,fs+i,1); to=new Date(y,fs+i+1,1); }
    else if(k==='custom'&&S&&S.from&&S.to){ from=new Date(S.from); to=new Date(+new Date(S.to)+DAY); }
    else if(k==='all') from=new Date(2000,0,1); else from=new Date(+n-(+(k.slice(1))||365)*DAY);
    // calendar periods compare with the one before (month, quarter, the same part of last year); others with the same length just before
    const back=(d,m)=>new Date(d.getFullYear(),d.getMonth()-m,d.getDate(),d.getHours(),d.getMinutes());
    const mo=/^m\d+$/.test(k)?1:/^q\d$/.test(k)?3:k==='fy'||k==='lfy'?12:0, len=to-from;
    return {from,to,prev:k==='all'?null:mo?{from:back(from,mo),to:back(to,mo)}:{from:new Date(+from-len),to:from}}; }
  const inR=(d,R)=>d&&+d>=+R.from&&+d<+R.to;
  const live=L=>L.filter(z=>z.st!=='cancelled');
  const hrs=(a,b)=>a&&b?(new Date(b)-new Date(a))/H:null;
  const avg=a=>{ a=a.filter(x=>x!=null&&isFinite(x)&&x>=0); return a.length?a.reduce((s,x)=>s+x,0)/a.length:null; };
  const dur=h=>h==null?'—':h<48?Math.round(h)+' h':(Math.round(h/24*10)/10)+' days';
  const chg=(a,b)=>b?((a-b)/Math.abs(b)*100):null;
  const chgHTML=(a,b,inv)=>{ const c=chg(a,b); if(c==null) return ''; const up=c>=0, good=inv?!up:up; return `<span class="os-chg ${good?'up':'down'}">${up?'▲':'▼'} ${Math.abs(Math.round(c))}%</span>`; };
  // "▲ 12% vs previous period", or nothing when there's nothing to compare with
  const vs=(a,b,lbl,inv)=>{ const h=chgHTML(a,b,inv); return h?h+' '+lbl:''; };
  const ordersOf=L=>new Set(L.map(z=>z.o.id)).size;
  // account managers: a customer's, and the one behind each order line
  const amCust=id=>{ try{ const a=window.MSAM&&MSAM.get?MSAM.get(id):null; return a&&a.n||''; }catch(e){ return ''; } };
  const amLine=z=>window.MSDASH&&MSDASH.amOf?MSDASH.amOf(z):amCust(z.custId);
  const amList=()=>{ const T=((D().mojoTeams)||[]).flatMap(t=>t.users||[]).filter(u=>u.status!=='deactivated'&&/account|sales/i.test(u.role||'')).map(u=>u.n); return [...new Set(T.concat((D().customers||[]).map(c=>amCust(c.id)).filter(Boolean)))].sort(); };

  // invoices (finance-tables.js MSFINT): customers' overdue invoices, supplier invoices that differ from the PO
  const fin=k=>{ try{ return window.MSFINT&&MSFINT[k]?MSFINT[k]():[]; }catch(e){ return []; } };
  const overdueOf=id=>{ const I=fin('custRows').filter(r=>r.st==='overdue'&&r.o&&(r.o.customer||'citrix')===id); return {n:I.length,amt:sum(I,r=>r.gross),days:I.length?Math.max(...I.map(r=>r.odays||0)):0}; };
  const differsOf=org=>{ const I=fin('supRows').filter(r=>r.st==='differs'&&supMatch(org,r.sup)); return {n:I.length,amt:sum(I,r=>Math.abs(r.diff||0))}; };

  /* ---------- customers ---------- */
  function custRows(R,am){ const L=live(lines()), C=(D().customers||[]).filter(c=>!am||amCust(c.id)===am);
    return C.map(c=>{ const mine=L.filter(z=>z.custId===c.id), inP=mine.filter(z=>inR(z.placed,R)), prev=R.prev?mine.filter(z=>inR(z.placed,R.prev)):[];
      const value=sum(inP,z=>z.sell), profit=sum(inP,z=>z.profit), first=mine.length?new Date(Math.min(...mine.map(z=>+z.placed))):null, last=mine.length?new Date(Math.max(...mine.map(z=>+z.placed))):null;
      const a=window.MSCUSTACCT?MSCUSTACCT.get(c.id):null, stage=window.MSLEAD&&MSLEAD.get(c.id)?(MSLEAD.stageLabel?MSLEAD.stageLabel(c.id):'Setting up'):'Active';
      return {c,am:amCust(c.id),od:overdueOf(c.id),value,profit,orders:ordersOf(inP),prevValue:sum(prev,z=>z.sell),first,last,credit:a?{limit:+a.creditLimit||0,used:+a.creditUsed||0}:null,stage,quiet:last&&now()-last>90*DAY}; }); }
  function custView(R,S,tb){ const rows=custRows(R,S.am), act=rows.filter(r=>r.orders), M=margin();
    const value=sum(rows,r=>r.value), profit=sum(rows,r=>r.profit), orders=sum(rows,r=>r.orders), pv=sum(rows,r=>r.prevValue);
    const isNew=rows.filter(r=>r.first&&inR(r.first,R)), quiet=rows.filter(r=>r.quiet), od=rows.filter(r=>r.od.n), overCredit=rows.filter(r=>r.credit&&r.credit.limit&&r.credit.used/r.credit.limit>=.9);
    const top=act.slice().sort((a,b)=>b.value-a.value), grow=act.filter(r=>r.prevValue).map(r=>Object.assign({g:chg(r.value,r.prevValue)},r)).sort((a,b)=>b.g-a.g);
    const cols=[{k:'name',l:'Customer',v:r=>r.c.name,h:r=>`<b>${esc(r.c.name)}</b>`},{k:'orders',l:'Orders',n:1,v:r=>r.orders},{k:'value',l:'Order value',n:1,v:r=>r.value,h:r=>gbp(r.value)}]
      .concat(M?[{k:'profit',l:'Gross profit',n:1,v:r=>r.profit,h:r=>gbp(r.profit)},{k:'margin',l:'Margin',n:1,v:r=>r.value?r.profit/r.value*100:-1,h:r=>pc(r.value?r.profit/r.value*100:null)}]:[])
      .concat([{k:'chg',l:'Change',n:1,v:r=>chg(r.value,r.prevValue)==null?-1e9:chg(r.value,r.prevValue),h:r=>chgHTML(r.value,r.prevValue)||'—'},{k:'last',l:'Last order',n:1,v:r=>+r.last||0,h:r=>r.last?fD(r.last):'No orders'},
        {k:'od',l:'Overdue',n:1,v:r=>r.od.amt,h:r=>r.od.n?`<span class="os-bad">${gbp(r.od.amt)}</span><small>${r.od.n} invoice${r.od.n===1?'':'s'} · up to ${r.od.days} days</small>`:'—'},
        {k:'credit',l:'Credit used',n:1,v:r=>r.credit&&r.credit.limit?r.credit.used/r.credit.limit:-1,h:r=>r.credit&&r.credit.limit?bar(r.credit.used,r.credit.limit):'No credit'},{k:'stage',l:'Status',v:r=>r.quiet?'Gone quiet':r.stage,h:r=>`<span class="ot-st${r.stage==='Active'&&!r.quiet?'':' s-onboarding'}">${esc(r.quiet?'Gone quiet':r.stage)}</span>`}]);
    const filters=[{k:'status',l:'Status',o:[['','Status: all'],['active','Active'],['ordered','Ordered in this period'],['none','No orders in this period'],['quiet','Gone quiet'],['setup','Setting up']],t:(r,v)=>v==='active'?r.stage==='Active'&&!r.quiet:v==='ordered'?r.orders>0:v==='none'?!r.orders:v==='quiet'?r.quiet:v==='setup'?r.stage!=='Active':true},
      {k:'credit',l:'Credit',o:[['','Credit: all'],['high','90% or more used'],['overdue','Has overdue invoices'],['nocredit','No credit']],t:(r,v)=>v==='overdue'?r.od.n>0:v==='high'?r.credit&&r.credit.limit&&r.credit.used/r.credit.limit>=.9:v==='nocredit'?!(r.credit&&r.credit.limit):true}];
    return `<div class="os-kpis">${kpi('Order value',gbp(value),vs(value,pv,'vs previous period'))}${M?kpi('Gross profit',gbp(profit),'Margin '+pc(value?profit/value*100:null)):''}${kpi('Active customers',act.length+' of '+rows.length,'Ordered in this period')}${kpi('New customers',isNew.length,'First order in this period')}${kpi('Average order',gbp(orders?value/orders:0),orders+' orders')}${kpi('Gone quiet',quiet.length,'No order for 90 days',quiet.length>0)}${kpi('Overdue',gbp(sum(od,r=>r.od.amt)),od.length+' customer'+(od.length===1?'':'s')+' · '+sum(od,r=>r.od.n)+' invoices',od.length>0)}</div>
      <div class="os-grid">
        <section class="os-main"><h3 class="os-h">Customers</h3>${tb('cust',cols,rows,{search:r=>r.c.name,ph:'Search customers',filters,id:r=>'cust:'+r.c.id,def:'value'})}</section>
        <section class="os-card"><h3>Top customers</h3>${rank(top.slice(0,6).map(r=>[r.c.name,r.value,M?pc(r.value?r.profit/r.value*100:null)+' margin':r.orders+' orders',r.c.id]),'cust')}</section>
        <section class="os-card"><h3>Growing fastest</h3>${grow.length?rank(grow.slice(0,6).map(r=>[r.c.name,r.value,'▲ '+Math.round(r.g)+'% on the previous period',r.c.id]),'cust'):'<p class="os-none">Nothing to compare with yet.</p>'}</section>
        <section class="os-card"><h3>Need attention</h3>${list(od.slice().sort((a,b)=>b.od.amt-a.od.amt).slice(0,8).map(r=>[r.c.name,gbp(r.od.amt)+' overdue · up to '+r.od.days+' days',r.c.id]).concat(quiet.slice(0,8).map(r=>[r.c.name,'No order since '+fD(r.last),r.c.id])).concat(overCredit.slice(0,8).map(r=>[r.c.name,'Credit '+Math.round(r.credit.used/r.credit.limit*100)+'% used',r.c.id])),'cust','Nothing needs attention.')}</section>
      </div>`; }

  /* ---------- customer users: who orders ---------- */
  function userRows(R,am){ const L=live(lines()), out=[];
    (D().customers||[]).forEach(c=>{ const mine=L.filter(z=>z.custId===c.id), U=(c.teams||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign({team:t.name},u))).filter(u=>u.status!=='deactivated'&&!u.erased);
      [...new Set(mine.map(z=>z.o.placedBy).filter(Boolean))].forEach(n=>{ if(!U.some(u=>u.n===n)) U.push({n,team:'',role:''}); });
      U.forEach(u=>{ let a=''; try{ const x=window.MSAM&&MSAM.getUser?MSAM.getUser(c.id,u):null; a=x&&x.n||amCust(c.id); }catch(e){ a=amCust(c.id); } if(am&&a!==am) return;
        const own=mine.filter(z=>z.o.placedBy===u.n), inP=own.filter(z=>inR(z.placed,R)), prev=R.prev?own.filter(z=>inR(z.placed,R.prev)):[], last=own.length?new Date(Math.max(...own.map(z=>+z.placed))):null;
        out.push({u,c,am:a,orders:ordersOf(inP),value:sum(inP,z=>z.sell),profit:sum(inP,z=>z.profit),prevValue:sum(prev,z=>z.sell),last,role:u.role||''}); }); });
    return out; }
  function userView(R,S,tb){ const rows=userRows(R,S.am), act=rows.filter(r=>r.orders), M=margin(), value=sum(rows,r=>r.value), orders=sum(rows,r=>r.orders), cs=(D().customers||[]).filter(c=>rows.some(r=>r.c===c));
    const cols=[{k:'name',l:'Person',v:r=>r.u.n,h:r=>`<b>${esc(r.u.n)}</b>${r.u.title||r.role?`<small>${esc(r.u.title||r.role)}</small>`:''}`},{k:'cust',l:'Customer',v:r=>r.c.name,h:r=>esc(r.c.name)},{k:'am',l:'Account manager',v:r=>r.am,h:r=>esc(r.am||'—')},
      {k:'orders',l:'Orders',n:1,v:r=>r.orders},{k:'value',l:'Order value',n:1,v:r=>r.value,h:r=>gbp(r.value)}].concat(M?[{k:'profit',l:'Gross profit',n:1,v:r=>r.profit,h:r=>gbp(r.profit)}]:[])
      .concat([{k:'chg',l:'Change',n:1,v:r=>chg(r.value,r.prevValue)==null?-1e9:chg(r.value,r.prevValue),h:r=>chgHTML(r.value,r.prevValue)||'—'},{k:'last',l:'Last order',n:1,v:r=>+r.last||0,h:r=>r.last?fD(r.last):'Never'}]);
    const filters=[{k:'cust',l:'Customer',o:[['','Customer: all']].concat(cs.map(c=>[c.id,c.name])),t:(r,v)=>!v||r.c.id===v},
      {k:'status',l:'Ordering',o:[['','Ordering: all'],['ordered','Ordered in this period'],['none','Not in this period'],['never','Never ordered']],t:(r,v)=>v==='ordered'?r.orders>0:v==='none'?!r.orders:v==='never'?!r.last:true}];
    return `<div class="os-kpis">${kpi('People ordering',act.length+' of '+rows.length,'Ordered in this period')}${kpi('Order value',gbp(value),vs(value,sum(rows,r=>r.prevValue),'vs previous period'))}${kpi('Average per person',gbp(act.length?value/act.length:0),'Of those ordering')}${kpi('Orders',orders,'Average '+gbp(orders?value/orders:0))}${kpi('Never ordered',rows.filter(r=>!r.last).length,'Invite them to the store?')}</div>
      <div class="os-grid"><section class="os-main"><h3 class="os-h">Customer users</h3>${tb('user',cols,rows,{search:r=>r.u.n+' '+(r.u.email||'')+' '+r.c.name+' '+r.am,ph:'Search people, customers or account managers',filters,id:r=>'cust:'+r.c.id,def:'value'})}</section>
        <section class="os-card"><h3>Top people</h3>${rank(act.slice().sort((a,b)=>b.value-a.value).slice(0,6).map(r=>[r.u.n+' · '+r.c.name,r.value,r.orders+' orders',r.c.id]),'cust')}</section></div>`; }

  /* ---------- suppliers ---------- */
  function supStat(L){ const sent=L.filter(z=>z.L&&z.L.t&&z.L.t.sent), del=L.filter(z=>z.del), on=del.filter(z=>!z.due||+z.del<=+z.due+DAY);
    return {spend:sum(L,z=>z.cost),items:L.length,pos:ordersOf(L),ack:avg(sent.map(z=>hrs(z.L.t.sent,z.L.t.ack))),proof:avg(L.map(z=>z.L&&z.L.t?hrs(z.L.t.ack||z.L.t.sent,z.L.t.proof):null)),
      ontime:del.length?on.length/del.length*100:null,delivered:del.length,late:L.filter(z=>z.late).length,problems:L.reduce((a,z)=>a+((z.x&&z.x.problems)||[]).filter(p=>p.line===z.i).length,0)}; }
  const susMemo={}; function susOf(org){ if(org.id in susMemo) return susMemo[org.id]; if(!window.MSCAT||!window.MSSUS) return null; let v=null; try{ const P=MSCAT.all().filter(p=>supMatch(org,p.supplier)); if(P.length) v=avg(P.map(p=>MSSUS.score(p).total)); }catch(e){} return susMemo[org.id]=v; }
  function supRows(R,am){ const L=live(lines()).filter(z=>!am||amLine(z)===am), S=D().suppliers||[];
    const named=[...new Set(L.map(z=>z.sup).filter(Boolean))], orgs=S.map(s=>({s,name:s.name,id:s.id}));
    named.forEach(n=>{ if(!orgs.some(o=>supMatch(o,n))) orgs.push({name:n,id:null}); });
    return orgs.map(o=>{ const mine=L.filter(z=>supMatch(o,z.sup)), inP=mine.filter(z=>inR(z.placed,R)), prev=R.prev?mine.filter(z=>inR(z.placed,R.prev)):[];
      return Object.assign({o,prevSpend:sum(prev,z=>z.cost),sus:o.s?susOf(o.s):null,dif:differsOf(o)},supStat(inP)); }); }
  function supView(R,S,tb){ const rows=supRows(R,S.am), act=rows.filter(r=>r.items), M=margin(), all=supStat(live(lines()).filter(z=>inR(z.placed,R)&&(!S.am||amLine(z)===S.am)));
    const worst=act.filter(r=>r.ontime!=null).sort((a,b)=>a.ontime-b.ontime);
    const cols=[{k:'name',l:'Supplier',v:r=>r.o.name,h:r=>`<b>${esc(r.o.name)}</b>${r.o.id?'':'<small>Not connected</small>'}`}].concat(M?[{k:'spend',l:'Spend',n:1,v:r=>r.spend,h:r=>gbp(r.spend)},{k:'chg',l:'Change',n:1,v:r=>chg(r.spend,r.prevSpend)==null?-1e9:chg(r.spend,r.prevSpend),h:r=>chgHTML(r.spend,r.prevSpend,true)||'—'}]:[])
      .concat([{k:'pos',l:'POs',n:1,v:r=>r.pos},{k:'items',l:'Products',n:1,v:r=>r.items},{k:'ontime',l:'On time',n:1,v:r=>r.ontime==null?-1:r.ontime,h:r=>`<span class="${r.ontime!=null&&r.ontime<95?'os-bad':''}">${pc(r.ontime)}</span>`},
        {k:'ack',l:'Acknowledged in',n:1,v:r=>r.ack==null?1e9:r.ack,h:r=>dur(r.ack)},{k:'proof',l:'Proof turnaround',n:1,v:r=>r.proof==null?1e9:r.proof,h:r=>dur(r.proof)},{k:'dif',l:'Invoices differ',n:1,v:r=>r.dif.n,h:r=>r.dif.n?`<span class="os-bad">${r.dif.n}</span>${M?`<small>${gbp(r.dif.amt)} difference</small>`:''}`:'0'},{k:'problems',l:'Problems',n:1,v:r=>r.problems,h:r=>r.problems?`<span class="os-bad">${r.problems}</span>`:'0'},{k:'sus',l:'Sustainability',n:1,v:r=>r.sus==null?-1:r.sus,h:r=>r.sus!=null?Math.round(r.sus)+'/100':'—'}]);
    const filters=[{k:'conn',l:'Connection',o:[['','Connection: all'],['yes','Connected'],['no','Not connected']],t:(r,v)=>v==='yes'?!!r.o.id:v==='no'?!r.o.id:true},
      {k:'perf',l:'Performance',o:[['','Performance: all'],['used','Used in this period'],['late','Below 95% on time'],['prob','With problems'],['dif','Invoices differ from the PO']],t:(r,v)=>v==='dif'?r.dif.n>0:v==='used'?r.items>0:v==='late'?r.ontime!=null&&r.ontime<95:v==='prob'?r.problems>0:true}];
    return `<div class="os-kpis">${M?kpi('Spend with suppliers',gbp(all.spend),vs(all.spend,sum(rows,r=>r.prevSpend),'vs previous period',true)):''}${kpi('Purchase orders',all.pos,all.items+' products')}${kpi('Delivered on time',pc(all.ontime),all.delivered+' delivered',all.ontime!=null&&all.ontime<95)}${kpi('Acknowledged in',dur(all.ack),'Average from PO sent')}${kpi('Proof turnaround',dur(all.proof),'Average from acknowledgement')}${kpi('Problems raised',all.problems,'On these orders',all.problems>0)}${(()=>{ const d=rows.filter(r=>r.dif.n); return kpi('Invoices differ from the PO',sum(d,r=>r.dif.n),d.length?d.length+' supplier'+(d.length===1?'':'s')+(M?' · '+gbp(sum(d,r=>r.dif.amt))+' difference':''):'Every invoice matches its PO',d.length>0); })()}</div>
      <div class="os-grid">
        <section class="os-main"><h3 class="os-h">Suppliers</h3>${tb('sup',cols,rows,{search:r=>r.o.name,ph:'Search suppliers',filters,id:r=>r.o.id?'sup:'+r.o.id:'',def:M?'spend':'items'})}</section>
        <section class="os-card"><h3>Most used</h3>${rank(act.slice().sort((a,b)=>b.items-a.items).slice(0,6).map(r=>[r.o.name,M?r.spend:r.items,r.pos+' POs · '+pc(r.ontime)+' on time',r.o.id]),'sup',!M)}</section>
        <section class="os-card"><h3>Delivery and problems</h3>${list(worst.filter(r=>r.ontime<95).slice(0,8).map(r=>[r.o.name,pc(r.ontime)+' on time · '+r.late+' late',r.o.id]).concat(act.filter(r=>r.problems).slice(0,8).map(r=>[r.o.name,r.problems+' problem'+(r.problems===1?'':'s')+' raised',r.o.id])).concat(rows.filter(r=>r.dif.n).slice(0,8).map(r=>[r.o.name,r.dif.n+' invoice'+(r.dif.n===1?'':'s')+' differ from the PO',r.o.id])),'sup','Every supplier is on time with no problems.')}</section>
      </div>`; }

  /* ---------- building blocks ---------- */
  const kpi=(l,v,sub,warn)=>`<div class="os-k${warn?' warn':''}"><span>${l}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  const bar=(u,l)=>{ const p=Math.min(100,Math.round(u/l*100)); return `<span class="os-bar${p>=90?' hot':''}"><i style="width:${p}%"></i></span><small>${gbp(u)} of ${gbp(l)}</small>`; };
  const rank=(L,kind,count)=>{ const mx=Math.max(1,...L.map(x=>x[1])); return L.length?`<div class="os-rank">${L.map(([n,v,s,id])=>`<button type="button" class="os-r"${id?` data-osopen="${kind}:${esc(id)}"`:''}><span class="os-rn"><b>${esc(n)}</b><em>${count?v:gbp(v)}</em></span><span class="os-rb"><i style="width:${Math.round(v/mx*100)}%"></i></span><small>${esc(s)}</small></button>`).join('')}</div>`:'<p class="os-none">No orders in this period.</p>'; };
  const list=(L,kind,empty)=>L.length?`<ul class="os-l">${L.map(([n,s,id])=>`<li${id?` data-osopen="${kind}:${esc(id)}"`:''}><b>${esc(n)}</b><span>${esc(s)}</span></li>`).join('')}</ul>`:`<p class="os-none">${empty}</p>`;
  // a table that sorts (click a heading), filters, searches and pages — built for thousands of rows
  const SIZES=[25,50,100];
  function tableFor(S){ return (id,cols,rows,o)=>{ const T=S.t[id]=Object.assign({sort:o.def,dir:-1,page:0,size:25,q:'',f:{}},S.t[id]||{});
      let R=rows; const q=T.q.trim().toLowerCase(); if(q) R=R.filter(r=>o.search(r).toLowerCase().includes(q));
      (o.filters||[]).forEach(f=>{ const v=T.f[f.k]; if(v) R=R.filter(r=>f.t(r,v)); });
      const c=cols.find(x=>x.k===T.sort)||cols[0], sv=r=>c.v(r); R=R.slice().sort((a,b)=>{ const x=sv(a), y=sv(b); return (typeof x==='string'||typeof y==='string'?String(x||'').localeCompare(String(y||'')):(x||0)-(y||0))*T.dir; });
      const pages=Math.max(1,Math.ceil(R.length/T.size)); if(T.page>=pages) T.page=pages-1; const vis=R.slice(T.page*T.size,(T.page+1)*T.size), nF=(o.filters||[]).filter(f=>T.f[f.k]).length+(q?1:0);
      return `<div class="os-tb" data-ostb="${id}"><div class="toolbar os-tf"><label class="search os-q"><svg class="icn" aria-hidden="true"><use href="#i-search"/></svg><input type="search" data-osq value="${esc(T.q)}" placeholder="${esc(o.ph)}" aria-label="${esc(o.ph)}"></label></div>
          <div class="ot-filters">${(o.filters||[]).map(f=>`<select data-osf="${f.k}" aria-label="${esc(f.l)}"${T.f[f.k]?' class="on"':''}>${f.o.map(([v,l])=>`<option value="${esc(v)}"${T.f[f.k]===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`).join('')}
          ${nF?'<button type="button" class="ot-clear" data-osclr>Clear filters</button>':''}</div>
        <div class="ot-wrap os-tw"><table class="ot-tbl os-t"><thead><tr>${cols.map(x=>`<th class="${x.n?'r':''}" aria-sort="${x.k===T.sort?(T.dir>0?'ascending':'descending'):'none'}"><button type="button" data-ossort="${x.k}">${esc(x.l)}${x.k===T.sort?`<span class="ot-arr" aria-hidden="true">${T.dir>0?'↑':'↓'}</span>`:''}</button></th>`).join('')}</tr></thead>
          <tbody>${vis.map(r=>{ const oid=o.id(r); return `<tr${oid?` data-osopen="${esc(oid)}" tabindex="0"`:''}>${cols.map(x=>`<td class="${x.n?'r':''}">${x.h?x.h(r):esc(x.v(r))}</td>`).join('')}</tr>`; }).join('')||`<tr><td colspan="${cols.length}" class="os-none">Nothing matches.</td></tr>`}</tbody></table></div>
        <div class="os-pg"><span class="ot-count">${R.length.toLocaleString('en-GB')} of ${rows.length.toLocaleString('en-GB')}</span><label>Show <select data-ossize>${SIZES.map(n=>`<option${n===T.size?' selected':''}>${n}</option>`).join('')}</select></label>
          <span>${R.length>T.size?(T.page*T.size+1)+'–'+Math.min(R.length,(T.page+1)*T.size):''}</span>
          <button type="button" data-ospg="-1"${T.page?'':' disabled'} aria-label="Previous page">‹</button><b>Page ${T.page+1} of ${pages}</b><button type="button" data-ospg="1"${T.page<pages-1?'':' disabled'} aria-label="Next page">›</button></div></div>`; }; }

  /* ---------- the Stats tab ---------- */
  function mount(el){ if(!el) return; style(); const S=Object.assign({per:'d365',view:allowed('cust')?'cust':'sup',am:'',t:{}},J()); S.per=String(S.per).replace(/^(\d+)$/,'d$1'); S.t=S.t||{};
    const save=()=>P(S);
    const draw=()=>{ const can={cust:allowed('cust'),user:allowed('cust'),sup:allowed('sup')}; if(!can[S.view]) S.view=can.cust?'cust':'sup';
      if(!can.cust&&!can.sup){ el.innerHTML='<p class="os-none">Customer and supplier stats aren’t part of your role.</p>'; return; }
      const R=range(S.per,S), tb=tableFor(S), V=[['cust','Customers'],['user','Customer users'],['sup','Suppliers']].filter(([k])=>can[k]), AMS=amList();
      const focus=document.activeElement&&el.contains(document.activeElement)?(document.activeElement.matches('[data-osq]')?{q:document.activeElement.closest('[data-ostb]').dataset.ostb,p:document.activeElement.selectionStart}:null):null;
      el.innerHTML=`<div class="os"><div class="os-hd">${V.length>1?`<div class="ot-view os-vw" role="group" aria-label="Show">${V.map(([k,l])=>`<button type="button" class="${S.view===k?'on':''}" data-osv="${k}" aria-pressed="${S.view===k}">${l}</button>`).join('')}</div>`:`<b class="os-only">${V[0][1]}</b>`}
        <div class="os-ctl"><select data-osam aria-label="Account manager"><option value="">Account manager: all</option>${AMS.map(n=>`<option${S.am===n?' selected':''}>${esc(n)}</option>`).join('')}</select>
          <select data-osper aria-label="Period">${periods().map(([g,o])=>`<optgroup label="${esc(g)}">${o.map(([k,l])=>`<option value="${k}"${S.per===k?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`).join('')}</select>
          ${S.per==='custom'?`<label class="os-lbl"><span>From</span> <input type="date" data-osfrom value="${esc(S.from||isoDay(new Date(+now()-90*DAY)))}"></label><label class="os-lbl"><span>To</span> <input type="date" data-osto value="${esc(S.to||isoDay(now()))}"></label>`:''}</div></div>
        <p class="os-rng">${fD(R.from)} to ${fD(new Date(+R.to-DAY))}${R.prev?' · compared with '+fD(R.prev.from)+' to '+fD(new Date(+R.prev.to-DAY)):''}${S.am?' · '+esc(S.am)+'’s customers':''}</p>
        ${S.view==='cust'?custView(R,S,tb):S.view==='user'?userView(R,S,tb):supView(R,S,tb)}</div>`;
      if(focus){ const i=el.querySelector('[data-ostb="'+focus.q+'"] [data-osq]'); if(i){ i.focus(); try{ i.setSelectionRange(focus.p,focus.p); }catch(e){} } } };
    if(!el._os){ el._os=1;
      el.addEventListener('click',e=>{ const t=e.target.closest('button,[data-osopen]'); if(!t||!el.contains(t)) return; const tb=t.closest('[data-ostb]'), T=tb?S.t[tb.dataset.ostb]:null;
        if(t.dataset.osv){ S.view=t.dataset.osv; save(); return draw(); }
        if(t.dataset.ossort&&T){ if(T.sort===t.dataset.ossort) T.dir=-T.dir; else { T.sort=t.dataset.ossort; T.dir=['name','am','cust','stage'].includes(T.sort)?1:-1; } T.page=0; save(); return draw(); }
        if(t.dataset.ospg&&T){ T.page=Math.max(0,T.page+(+t.dataset.ospg)); save(); draw(); const top=el.querySelector('[data-ostb="'+tb.dataset.ostb+'"]'); if(top) top.scrollIntoView({block:'nearest'}); return; }
        if(t.hasAttribute('data-osclr')&&T){ T.q=''; T.f={}; T.page=0; save(); return draw(); }
        const o=e.target.closest('[data-osopen]'); if(o&&o.dataset.osopen){ const [k,id]=o.dataset.osopen.split(':'); if(window.MSORGOPEN) MSORGOPEN(k,id); } });
      el.addEventListener('change',e=>{ const t=e.target, tb=t.closest('[data-ostb]'), T=tb?S.t[tb.dataset.ostb]:null;
        if(t.matches('[data-osper]')){ S.per=t.value; if(S.per==='custom'&&!S.from){ S.from=isoDay(new Date(+now()-90*DAY)); S.to=isoDay(now()); } save(); return draw(); }
        if(t.matches('[data-osfrom]')){ S.from=t.value; if(S.to&&S.from>S.to) S.to=S.from; save(); return draw(); }
        if(t.matches('[data-osto]')){ S.to=t.value; if(S.from&&S.to<S.from) S.from=S.to; save(); return draw(); }
        if(t.matches('[data-osam]')){ S.am=t.value; Object.values(S.t).forEach(x=>x.page=0); save(); return draw(); }
        if(T&&t.matches('[data-osf]')){ T.f[t.dataset.osf]=t.value; T.page=0; save(); return draw(); }
        if(T&&t.matches('[data-ossize]')){ T.size=+t.value; T.page=0; save(); return draw(); } });
      let qt; el.addEventListener('input',e=>{ const t=e.target; if(!t.matches('[data-osq]')) return; const T=S.t[t.closest('[data-ostb]').dataset.ostb]; T.q=t.value; T.page=0; clearTimeout(qt); qt=setTimeout(()=>{ save(); draw(); },200); });
      el.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.matches('tr[data-osopen]')) e.target.click(); }); }
    draw(); }

  /* ---------- a customer's or supplier's own Stats section ---------- */
  function months12(){ const n=now(); return Array.from({length:12},(_,i)=>{ const d=new Date(n.getFullYear(),n.getMonth()-11+i,1); return {from:d,to:new Date(d.getFullYear(),d.getMonth()+1,1),lb:d.toLocaleDateString('en-GB',{month:'short'})}; }); }
  // a 12-month bar chart with a caption saying what it shows, the total and the best month
  function spark(M,vals,fmt,what){ const mx=Math.max(1,...vals), tot=vals.reduce((a,b)=>a+b,0), bi=vals.indexOf(Math.max(...vals));
    const cap=`<p class="os-spc"><b>${esc(what)}</b> by month, ${esc(M[0].from.toLocaleDateString('en-GB',{month:'short',year:'numeric'}))} to ${esc(M[11].from.toLocaleDateString('en-GB',{month:'short',year:'numeric'}))} · <span>${esc(fmt(tot))} in total${tot?' · highest '+esc(M[bi].from.toLocaleDateString('en-GB',{month:'long'}))+' ('+esc(fmt(vals[bi]))+')':''}</span></p>`;
    return cap+`<div class="os-sp" role="img" aria-label="${esc(what)} by month for the last 12 months, ${esc(fmt(tot))} in total">${M.map((m,i)=>`<span title="${esc(m.lb)}: ${esc(fmt(vals[i]))}"><i style="height:${Math.max(2,Math.round(vals[i]/mx*100))}%"></i><em>${esc(m.lb[0])}</em></span>`).join('')}</div>`; }
  function custHTML(c){ if(!allowed('cust')) return ''; style(); const R=range('365'), rows=custRows(R), r=rows.find(x=>x.c.id===c.id); if(!r) return '';
    const M=margin(), L=live(lines()).filter(z=>z.custId===c.id), mo=months12(), vals=mo.map(m=>sum(L.filter(z=>inR(z.placed,m)),z=>z.sell));
    const tot=sum(rows,x=>x.value), act=rows.filter(x=>x.orders), avgV=act.length?tot/act.length:0, share=tot?r.value/tot*100:0, rank=rows.slice().sort((a,b)=>b.value-a.value).findIndex(x=>x===r)+1;
    const k=(l,v,s)=>`<div><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
    return `<div class="dwr-sec os-pr"><div class="sec-hd"><h4>Stats · last 12 months</h4><a class="os-more" href="#tab=stats" data-x>All customer stats ›</a></div>
      ${spark(mo,vals,gbp,'Order value')}
      <div class="os-pk">${k('Order value',gbp(r.value),vs(r.value,r.prevValue,'on the year before'))}${M?k('Gross profit',gbp(r.profit),'Margin '+pc(r.value?r.profit/r.value*100:null)):''}${k('Orders',r.orders,'Average '+gbp(r.orders?r.value/r.orders:0))}${k('Share of your sales',pc(share),r.value?'#'+rank+' of '+rows.length+' customers':'')}${k('Compared with average',avgV?Math.round(r.value/avgV*100)+'%':'—','Average customer '+gbp(avgV))}${k('Last order',r.last?fD(r.last):'None',r.quiet?'<span class="os-bad">Gone quiet</span>':'')}${k('Overdue',r.od.n?'<span class="os-bad">'+gbp(r.od.amt)+'</span>':'£0',r.od.n?r.od.n+' invoice'+(r.od.n===1?'':'s')+' · up to '+r.od.days+' days':'Nothing overdue')}${k('Credit used',r.credit&&r.credit.limit?pc(r.credit.used/r.credit.limit*100):'No credit',r.credit&&r.credit.limit?gbp(r.credit.used)+' of '+gbp(r.credit.limit):'')}${k('Setup',esc(r.stage),'')}</div></div>`; }
  function supHTML(s){ if(!allowed('sup')) return ''; style(); const R=range('365'), rows=supRows(R), r=rows.find(x=>x.o.id===s.id); if(!r) return '';
    const M=margin(), L=live(lines()).filter(z=>supMatch(s,z.sup)), mo=months12(), vals=mo.map(m=>{ const X=L.filter(z=>inR(z.placed,m)); return M?sum(X,z=>z.cost):X.length; });
    const act=rows.filter(x=>x.items), avgOn=avg(act.map(x=>x.ontime)), avgAck=avg(act.map(x=>x.ack)), tot=sum(rows,x=>x.spend);
    const k=(l,v,s2)=>`<div><b>${v}</b><span>${l}</span>${s2?`<small>${s2}</small>`:''}</div>`;
    return `<div class="dwr-sec os-pr"><div class="sec-hd"><h4>Stats · last 12 months</h4><a class="os-more" href="#tab=stats" data-x>All supplier stats ›</a></div>
      ${spark(mo,vals,M?gbp:v=>v+' product'+(v===1?'':'s'),M?'Spend with '+s.name:'Products ordered from '+s.name)}
      <div class="os-pk">${M?k('Spend',gbp(r.spend),[vs(r.spend,r.prevSpend,'on the year before',true),pc(tot?r.spend/tot*100:0)+' of all spend'].filter(Boolean).join(' · ')):''}${k('Purchase orders',r.pos,r.items+' products')}${k('Delivered on time',pc(r.ontime),'Average supplier '+pc(avgOn))}${k('Acknowledged in',dur(r.ack),'Average supplier '+dur(avgAck))}${k('Proof turnaround',dur(r.proof),'From acknowledgement')}${k('Problems raised',r.problems,r.late?r.late+' late':'')}${k('Invoices differ from the PO',r.dif.n,r.dif.n?(M?gbp(r.dif.amt)+' difference':'Check them in Finance'):'All match')}${r.sus!=null?k('Sustainability',Math.round(r.sus)+'/100','Average of their products'):''}</div></div>`; }

  let styled=false; function style(){ if(styled) return; styled=true; const st=document.createElement('style'); st.textContent=`
  .os{display:flex;flex-direction:column;gap:16px;margin-top:22px;} .os-hd{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;} .os-only{font-size:15px;}
  .os-hd .ot-view{margin-left:0;} .os-only{font-weight:700;}
  .os-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;} .os-k{background:#fff;border:1px solid var(--g200,var(--line-soft));border-radius:var(--card-r,12px);box-shadow:var(--sh-sm,none);padding:14px 16px;display:flex;flex-direction:column;gap:4px;} .os-k span{font-size:12px;font-weight:700;color:var(--text-soft);} .os-k b{font-family:var(--serif);font-weight:500;font-size:26px;line-height:1.1;} .os-k small{font-size:12px;color:var(--muted);} .os-k.warn b{color:#b42318;}
  .os-chg{font-weight:800;font-size:12px;} .os-chg.up{color:#067647;} .os-chg.down{color:#b42318;} .os-bad{color:#b42318;font-weight:800;}
  .os-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;} .os-card{background:#fff;border:1px solid var(--g200,var(--line-soft));border-radius:var(--card-r,12px);box-shadow:var(--sh-sm,none);padding:16px 18px;min-width:0;} .os-main{grid-column:1/-1;min-width:0;} .os-h{font-family:var(--serif);font-weight:500;font-size:20px;margin:6px 0 0;} .os-card.w2{grid-column:1/-1;} .os-card h3{font-family:var(--serif);font-weight:500;font-size:18px;margin:0 0 12px;}
  @media(max-width:980px){.os-grid{grid-template-columns:1fr;}}
  .os-t.ot-tbl{min-width:860px;} .os-t th{text-align:left;} .os-t td{font-variant-numeric:tabular-nums;} .os-t .r{text-align:right;} .os-t td small{display:block;font-size:11.5px;color:var(--muted);}
  .os-t tr[data-osopen]{cursor:pointer;} .os-t tr[data-osopen]:hover td{background:var(--paper,#f7f6f2);} .os-t tr[data-osopen]:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:-2px;}
  .os-bar{display:inline-block;width:80px;height:6px;border-radius:4px;background:var(--paper-2,#efeee9);overflow:hidden;vertical-align:middle;} .os-bar i{display:block;height:100%;background:var(--periwinkle-deep);} .os-bar.hot i{background:#b42318;}
  .os-st{font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;background:#fbeccd;color:#6f4a10;white-space:nowrap;} .os-st.ok{background:var(--tint-green,#e6f4ea);color:var(--green-deep,#1e6b3a);}
  .os-rank{display:flex;flex-direction:column;gap:10px;} .os-r{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:4px;border-radius:8px;} .os-r:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:3px;} .os-rn{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;} .os-rn em{font-style:normal;font-weight:800;} .os-rb{height:6px;border-radius:4px;background:var(--paper-2,#efeee9);overflow:hidden;} .os-rb i{display:block;height:100%;background:var(--periwinkle);} .os-r small{font-size:12px;color:var(--muted);} .os-r:hover b{color:var(--periwinkle-deep);}
  .os-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;} .os-l li{display:flex;flex-direction:column;gap:2px;padding:9px 0;border-top:1px solid var(--paper-2,#efeee9);cursor:pointer;font-size:13.5px;} .os-l li:first-child{border-top:0;} .os-l li span{font-size:12.5px;color:#b42318;} .os-l li:hover b{color:var(--periwinkle-deep);}
  .os-none{font-size:13px;color:var(--muted);margin:0;}
  .os-ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;} .os-lbl{display:flex;align-items:center;gap:6px;} .os-lbl span{font-size:13.5px;font-weight:500;color:var(--g700,var(--ink-2));}
  .os-ctl select{width:auto;min-width:170px;max-width:240px;} .os-ctl select,.os-lbl input{font:inherit;min-height:36px;box-sizing:border-box;padding:0 32px 0 12px;font-size:13.5px;font-weight:500;color:var(--g700,var(--ink-2));border:1px solid var(--g300,var(--line-soft));border-radius:var(--ctl-r,8px);background-color:#fff;} .os-lbl input{padding:0 10px;}
  .os-pg select{font:inherit;font-size:13px;border:1px solid var(--g300,var(--line-soft));border-radius:var(--ctl-r,8px);padding:5px 8px;background:#fff;}
  .os-rng{margin:-4px 0 0;font-size:12.5px;color:var(--muted);}
  .os-tb .toolbar{margin:12px 0;} .os-q{flex:1;min-width:220px;} .os-q input{width:100%;box-sizing:border-box;} .os-tb .ot-filters select{cursor:pointer;}
    .os-t th button{all:unset;cursor:pointer;display:inline-flex;align-items:center;white-space:nowrap;} .os-t th button:hover{color:var(--g900,var(--ink));}
  .os-t th button:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:2px;border-radius:4px;} .os-t th.r button{justify-content:flex-end;}
  .os-pg{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px;font-size:13px;color:var(--g600,var(--muted));} .os-pg .ot-count{margin:0 auto 0 2px;} .os-pg b{font-size:12.5px;color:var(--ink-2);}
  .os-pg button{width:32px;height:32px;border-radius:var(--ctl-r,8px);border:1px solid var(--g300,var(--line-soft));background:#fff;font-size:15px;cursor:pointer;} .os-pg button:disabled{opacity:.4;cursor:default;} .os-pg label{display:flex;gap:6px;align-items:center;}
  .os-pr .sec-hd{display:flex;justify-content:space-between;align-items:baseline;} .os-more{font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);text-decoration:none;}
  .os-spc{margin:4px 0 0;font-size:12.5px;color:var(--ink-2);line-height:1.45;} .os-spc span{color:var(--muted);} .os-sp{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;height:64px;align-items:end;margin:6px 0 12px;} .os-sp span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px;} .os-sp i{display:block;width:100%;background:var(--periwinkle);border-radius:3px 3px 0 0;} .os-sp span:last-child i{background:var(--periwinkle-deep);} .os-sp em{font-style:normal;font-size:10px;color:var(--muted);}
  .os-pk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;} .os-pk>div{background:var(--paper,#f7f6f2);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0;} .os-pk b{font-size:16px;} .os-pk span{font-size:12px;font-weight:700;color:var(--ink-3);} .os-pk small{font-size:11.5px;color:var(--muted);}
  @media(max-width:560px){.os-pk{grid-template-columns:repeat(2,minmax(0,1fr));}}`; document.head.appendChild(st); }
  return {allowed,mount,custHTML,supHTML};
})();
