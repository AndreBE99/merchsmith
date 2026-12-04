/* ============================================================
   cust-dash.js — the customer dashboard, by role (Nov 2026)
   Home (customer). home-page.js draws the greeting, the Today strip and the four figures from what this
   returns, then this file's body below them. Sustainability (sus-dash.js) still slots in after the figures.
   ROLES (Customer roles: Admin · Buyer · Approver · Finance · Viewer; a person may hold several, u.roles):
     Admin    — everything: approvals, projects, orders and deliveries, spend (by month, project, team),
                account (credit, invoices), team, reorder.
     Buyer    — their own projects and orders: approvals on them, deliveries, their spend, reorder.
     Approver — proofs and prices to approve first, then projects and deliveries. No money beyond prices.
     Finance  — invoices (overdue, due soon), credit and terms, spend by month and project. No approvals.
     Viewer   — projects and order tracking only. No money.
   Admins can view the dashboard as a role (whole organisation's work) or as a person (their work),
   read-only, with a bar across the top. Store: 'ms-cdash-v1' {viewAs:{role,person}}.
   Data: projects DPROJ (Citrix, visible to the customer; Drafts only once shared) · approvals = items at
   proof (design awaiting) or quote (price awaiting) · orders MSDASH.lines · invoices = delivered on account,
   due 30 days after delivery, unpaid (ms-fin-paid) · credit MSCUSTACCT · account manager MSAM · team ORG_DATA.
   window.MSCDASH: ROLES · build(ctx) → {role,roleLbl,actions,today,kpis,body} · wire(root,rerender)
   ============================================================ */
window.MSCDASH=window.MSCDASH||(function(){
  const KEY='ms-cdash-v1', DAY=864e5, now=()=>Date.now(), CU='citrix', CNAME='Citrix';
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>{ n=+n||0; const a=Math.abs(n); return (n<0?'−':'')+'£'+(a>=100000?Math.round(a/1000).toLocaleString('en-GB')+'k':Math.round(a).toLocaleString('en-GB')); };
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
  const dShort=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const ORD='Merchsmith Orders.html', PROJS='Merchsmith Projects.html', FIN='Merchsmith Customer Finance.html', PAY='Merchsmith Pay.html',
    TEAM='Merchsmith Customer Settings.html#tab=team', STORE='Merchsmith Store.html', NEWP='Merchsmith Create Project.html';
  const projHref=(p,item)=>'Merchsmith Project - Autumn Giveaways.html#pid='+encodeURIComponent(p.id)+(item?'&product='+encodeURIComponent(item):'');
  const ROLES=['Admin','Buyer','Approver','Finance','Viewer'];
  const RMAP={'Brand Admin':'Admin','Account Admin':'Admin','Finance User':'Finance'};
  const norm=r=>RMAP[r]||r||'Viewer';
  const db=()=>Object.assign({viewAs:null},J(KEY,{}));

  /* ---------- who ---------- */
  const org=()=>((window.ORG_DATA||{}).customers||[]).find(c=>c.id===CU)||{teams:[]};
  const people=()=>(org().teams||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign({team:t.name},u)));
  const rolesOf=u=>{ if(!u) return ['Admin']; const R=(u.roles&&u.roles.length?u.roles:[u.role]).map(norm).filter(r=>ROLES.includes(r)); return R.length?[...new Set(R)]:['Viewer']; };
  function meRec(){ const g=(window.MSID&&MSID.get&&MSID.get())||{}; return people().find(u=>u.n===g.who)||{n:g.who||'Sara Kemp',role:norm(g.role)}; }
  // what this view shows: a role (whole organisation) or a person (their own work); Admins only
  function view(){ const me=meRec(), real=rolesOf(me), adm=real.includes('Admin'), va=adm?db().viewAs:null;
    const vp=va&&va.person?people().find(u=>u.n===va.person):null;
    const roles=vp?rolesOf(vp):va&&va.role?[va.role]:real, who=vp?vp.n:va&&va.role?null:me.n;
    return {me,adm,va:va&&(va.person||va.role)?va:null,vp,roles,who,has:r=>roles.includes(r)}; }

  /* ---------- data ---------- */
  function projects(){ try{ return (window.DPROJ?DPROJ.all():[]).filter(p=>p.customer===CNAME&&!p.closed); }catch(e){ return []; } }
  const isDraft=p=>{ try{ return !!(window.MSPSTATE&&MSPSTATE.isDraft(p)); }catch(e){ return false; } };
  const peopleOn=p=>{ try{ return window.MSPSTATE?MSPSTATE.people(p).map(x=>x.n):[]; }catch(e){ return []; } };
  // a person's own projects: they're the client, on the project, or ordered for it
  function minePj(P,L,who){ if(!who) return P; const ordered=new Set(L.filter(z=>z.o.placedBy===who).map(z=>String(z.proj||'').toLowerCase()));
    return P.filter(p=>p.client===who||peopleOn(p).includes(who)||ordered.has(String(p.name).toLowerCase())||[...ordered].some(n=>n&&String(p.name).toLowerCase().startsWith(n))); }
  function approvals(P){ const out=[]; P.forEach(p=>{ if(isDraft(p)) return; (p.items||[]).forEach(i=>{ if(i.archived) return; const a=i.areas||{};
      if(i.st==='proof'&&a.design!=='approved') out.push({p,i,k:'Proof',t:'Approve the proof'});
      else if(i.st==='quote'&&a.price==='awaiting') out.push({p,i,k:'Price',t:'Approve the price'}); }); });
    return out.sort((a,b)=>(a.p.deadline||9e15)-(b.p.deadline||9e15)); }
  const active=z=>z.st!=='cancelled'&&z.st!=='delivered';
  const ordersOf=L=>[...new Set(L.map(z=>z.o.id))];
  function invoices(L){ const paid=J('ms-fin-paid',{}), out=[];
    L.filter(z=>z.o.onAccount&&z.st==='delivered'&&!(z.x&&z.x.paid)).forEach(z=>{ const N=String(z.o.ref||'').replace('MS-',''), key='INV-'+N+'-0'+(z.i+1), d=z.del||z.due; if(paid[key]||!d) return;
      const due=+d+30*DAY; out.push({z,key,amt:z.sell*1.2,due,late:due<now(),soon:due>=now()&&due<now()+14*DAY}); }); return out.sort((a,b)=>a.due-b.due); }
  function credit(){ try{ if(window.MSCUSTACCT){ const a=MSCUSTACCT.get(CU); return {limit:+a.creditLimit||0,used:+a.creditUsed||0,terms:a.terms}; } }catch(e){}
    const n=s=>parseFloat(String(s||'').replace(/[^\d.]/g,''))||0, o=org(); return {limit:n(o.creditLimit),used:n(o.creditUsed),terms:o.paymentTerms||''}; }
  function am(){ try{ return window.MSAM&&MSAM.getUser?MSAM.getUser(CU,meRec()):null; }catch(e){ return null; } }

  /* ---------- pieces ---------- */
  const STG=[['idea','Ideas','#c9cdea'],['quote','In progress','#8b8fe0'],['proof','To approve','#f5b041'],['ordered','Ready to order','#4b50c0'],['prod','Ordered','#2e90fa'],['delivered','Delivered','#12b76a']];
  /* ---------- Brand Assets prompt (Dec 2026) ----------
     Admins are asked to fill in and keep their Brand Assets current: guidelines, logo files, print colours (Pantone + CMYK),
     fonts and images. Reads the library the Brand Assets page keeps (ms-brand-assets, or ms-brand-assets::<id>); the Citrix demo
     falls back to that page's seed. Shows while anything is missing; when complete, asks them to confirm every 6 months.
     ms-ba-check {<id>:{ok:at, snooze:until}} */
  const BA_DEMO={guidelines:[{fmts:['.pdf']},{kind:'page'}],logos:[{fmts:['.eps','.svg','.png']},{fmts:['.eps','.svg','.png']},{fmts:['.eps','.png']}],
    colours:[{name:'Black',pantone:'Pantone Black 6 C',cmyk:'0 / 0 / 0 / 100'},{name:'Sea Blue',pantone:'Pantone 2132 C',cmyk:'88 / 62 / 0 / 9'},{name:'Summer Green',pantone:'Pantone 570 C',cmyk:'53 / 0 / 28 / 0'},{name:'White',hex:'#FFFFFF',pantone:'—',cmyk:'0 / 0 / 0 / 0'},{name:'Relaxed Pink',pantone:'Pantone 4995 C',cmyk:'0 / 35 / 18 / 0',status:'draft'}],
    fonts:[{},{}],images:[{},{},{status:'draft'}]};
  function baLib(id){ const own=J(id===CU?'ms-brand-assets':'ms-brand-assets::'+id,{}), B=id!==CU&&window.MSCBRAND?MSCBRAND.of(id):null, F=k=>B?(B.files||[]).filter(f=>f.kind===k).map(f=>({fmts:[(String(f.name).match(/\.[a-z0-9]+$/i)||[''])[0].toLowerCase()]})):[];
    const base=id===CU?BA_DEMO:{guidelines:F('guidelines'),logos:(B&&B.logoFull?[{fmts:['.png']}]:[]).concat(F('logo')),colours:B?Object.entries(B.colours||{}).map(([k,h])=>({name:k,hex:h,pantone:'—',cmyk:''})):[],fonts:F('font'),images:F('image')};
    const g=k=>(Array.isArray(own[k])?own[k]:base[k]||[]).filter(x=>x&&x.status!=='archived'); return {guidelines:g('guidelines'),logos:g('logos'),colours:g('colours'),fonts:g('fonts'),images:g('images')}; }
  function baCheck(id){ const L=baLib(id), vec=l=>(l.fmts||[]).some(f=>/\.(eps|svg|ai|pdf)$/i.test(f)), white=c=>/^#?f{6}$/i.test(String(c.hex||'').replace('#',''))||/^white$/i.test(c.name||'');
    const pc=L.colours.filter(c=>!white(c)), pcOk=pc.filter(c=>c.pantone&&c.pantone!=='—'&&c.cmyk&&c.cmyk!=='—');
    return [
      {k:'guidelines',l:'Brand guidelines',ok:L.guidelines.length>0,d:L.guidelines.length?L.guidelines.length+' document'+(L.guidelines.length>1?'s':''):'Upload your guidelines so everyone follows the same rules'},
      {k:'logos',l:'Logo files',ok:L.logos.some(vec),d:L.logos.some(vec)?L.logos.filter(vec).length+' print-ready (vector) logo'+(L.logos.filter(vec).length>1?'s':''):L.logos.length?'Add vector versions (.eps, .svg, .ai or .pdf) so logos print sharp at any size':'Add your logos, ideally vector (.eps, .svg, .ai or .pdf)'},
      {k:'colours',l:'Print colours',ok:pc.length>0&&pcOk.length===pc.length,d:!pc.length?'Add your brand colours with Pantone and CMYK references':pcOk.length===pc.length?pc.length+' colour'+(pc.length>1?'s':'')+' with Pantone and CMYK':(pc.length-pcOk.length)+' colour'+(pc.length-pcOk.length>1?'s need':' needs')+' a Pantone or CMYK reference so prints match'},
      {k:'fonts',l:'Fonts',ok:L.fonts.length>0,d:L.fonts.length?L.fonts.length+' font file'+(L.fonts.length>1?'s':''):'Add your brand fonts for text on products'},
      {k:'images',l:'Images',ok:L.images.length>0,d:L.images.length?L.images.length+' image'+(L.images.length>1?'s':''):'Add photos and patterns we can use on packaging and print'}]; }
  function baPrompt(id){ const C=baCheck(id), done=C.filter(x=>x.ok).length, all=done===C.length, st=(J('ms-ba-check',{})[id])||{}, t=Date.now();
    if(st.snooze&&t<+new Date(st.snooze)) return ''; if(all&&st.ok&&t-new Date(st.ok)<182*DAY) return '';
    const pct=Math.round(done/C.length*100), BA='Merchsmith Brand Assets.html', r=26, cf=2*Math.PI*r;
    return `<section class="card cd-ba${all?' ok':''}" data-fx-card><div class="cd-bah"><div class="cd-baring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}"/><circle class="v" cx="32" cy="32" r="${r}" style="stroke-dasharray:${cf};--off:${cf*(1-pct/100)};--cf:${cf}"/></svg><b>${done}/${C.length}</b></div>
        <div><h3>${all?'Are your Brand Assets up to date?':'Complete your Brand Assets'}</h3><p>${all?'Everything’s there. Have a quick look that nothing has changed: we use exactly these on every proof and product.':'We use these on every proof and product, so the more complete they are, the faster proofs come back right first time.'}</p></div></div>
      <ul class="cd-bal">${C.map((x,n)=>`<li class="${x.ok?'ok':''}" style="--n:${n}"><i>${x.ok?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>':''}</i><span><b>${x.l}</b><small>${esc(x.d)}</small></span>${x.ok?'':`<a href="${BA}#cat=${x.k}">Add</a>`}</li>`).join('')}</ul>
      <div class="cd-baf"><a class="btn" href="${BA}#cat=${(C.find(x=>!x.ok)||C[0]).k}">${all?'Review Brand Assets':'Complete Brand Assets'}</a>${all?'<button type="button" class="btn ghost" data-baok>Everything’s up to date</button>':'<button type="button" class="cd-lk" data-basnooze>Remind me next week</button>'}</div></section>`; }
  const card=(t,link,body,o)=>`<section class="card cd-card${o&&o.cls?' '+o.cls:''}" data-fx-card><div class="card-h"><h3>${t}</h3>${link?`<a href="${esc(link[1])}">${esc(link[0])} ›</a>`:''}</div>${o&&o.sub?`<p class="ch-sub">${o.sub}</p>`:''}${body}</section>`;
  const empty=t=>`<p class="hd-empty">${esc(t)}</p>`;
  function apList(A,lim){ if(!A.length) return `<p class="cd-clear"><span>✓</span> Nothing waiting for a decision.</p>`;
    return `<div class="cd-aps">${A.slice(0,lim||6).map(x=>`<a class="cd-ap" href="${esc(projHref(x.p,x.i.n))}"><span class="cd-apk ${x.k==='Proof'?'pf':'pr'}">${x.k}</span>
      <span class="cd-apt"><b>${esc(x.i.n)}</b><small>${esc(x.p.name)}${x.i.qty?' · '+Number(x.i.qty).toLocaleString('en-GB')+' units':''}${x.p.deadline?' · needed by '+dShort(x.p.deadline):''}</small></span><span class="cd-go">Review ›</span></a>`).join('')}
      ${A.length>(lim||6)?`<a class="cd-more" href="${PROJS}">${A.length-(lim||6)} more to review ›</a>`:''}</div>`; }
  function pjList(P,showVal){ if(!P.length) return empty('No projects yet.');
    return `<div class="cd-pjs">${P.map(p=>{ const I=(p.items||[]).filter(i=>!i.archived), n=I.length||1, c={}; I.forEach(i=>c[i.st]=(c[i.st]||0)+1);
      const dr=isDraft(p), st=window.DPROJ?DPROJ.label(DPROJ.status(p)):'', val=sum(I,i=>i.val);
      const lead=STG.filter(s=>c[s[0]]).map(s=>c[s[0]]+' '+(c[s[0]]===1&&s[0]==='idea'?'idea':s[1].toLowerCase())).slice(0,3).join(' · ');
      return `<a class="cd-pj" href="${esc(projHref(p))}"><div class="cd-pjh"><b>${esc(p.name)}</b>${dr?'<span class="cd-tag dr">Draft</span>':approvals([p]).length?'<span class="cd-tag ap">Needs approval</span>':`<span class="cd-tag">${esc(st)}</span>`}<span class="cd-pjd">${p.deadline?'Needed by '+dShort(p.deadline):''}${showVal&&val?' · '+gbp(val):''}</span></div>
        <div class="cd-seg" role="img" aria-label="${esc(lead)}">${STG.map(s=>c[s[0]]?`<i data-fx-x style="flex:${c[s[0]]};background:${s[2]}" title="${c[s[0]]} ${esc(s[1])}"></i>`:'').join('')}</div>
        <small class="cd-pjl">${I.length} product${I.length===1?'':'s'}${lead?' · '+esc(lead):''}</small></a>`; }).join('')}</div>
      <div class="cd-leg">${STG.map(s=>`<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join('')}</div>`; }
  const GROUPS=[['Order placed',['received'],'#98a2b3'],['With production',['sent','ack','proof','confirmed','revision'],'#8b8fe0'],['In production',['prod','tous','atus'],'#4b50c0'],['On its way',['dispatch'],'#12b76a']];   // customer words: never “supplier”
  function pipe(L){ const A=L.filter(active), n=GROUPS.map(g=>({g,c:ordersOf(A.filter(z=>g[1].includes(z.st))).length})), t=n.reduce((s,x)=>s+x.c,0);
    if(!t) return empty('No orders in progress.');
    return `<div class="hd-pipe">${n.filter(x=>x.c).map(x=>`<a href="${ORD}" style="flex:${x.c};background:${x.g[2]}" title="${x.c} ${esc(x.g[0])}" data-fx-x></a>`).join('')}</div>
      <div class="hd-pleg">${n.map(x=>`<a href="${ORD}"><i style="background:${x.g[2]}"></i><b data-fx-num>${x.c}</b><span>${esc(x.g[0])}</span></a>`).join('')}</div>`; }
  function dlList(L){ const D=L.filter(z=>active(z)&&z.due).sort((a,b)=>a.due-b.due).slice(0,5);
    if(!D.length) return empty('No deliveries due.');
    return `<div class="cd-dls">${D.map(z=>{ const d=new Date(z.due), lbl=z.late?['Late','bad']:z.risk?['At risk','warn']:z.st==='dispatch'?['On its way','ok']:['On track','']; return `<a class="cd-dl" href="${ORD}#order=${esc(z.o.id)}"><span class="cd-day"><b>${d.getDate()}</b>${d.toLocaleDateString('en-GB',{month:'short'})}</span>
      <span class="cd-apt"><b>${esc(z.l.name||'Item')}</b><small>${esc(z.o.ref||'')}${z.proj?' · '+esc(z.proj):''}${z.l.qty?' · '+Number(z.l.qty).toLocaleString('en-GB')+' units':''}</small></span><span class="cd-pill ${lbl[1]}">${lbl[0]}</span></a>`; }).join('')}</div>`; }
  function months12(L){ const n=new Date(), out=[]; for(let k=11;k>=0;k--){ const a=+new Date(n.getFullYear(),n.getMonth()-k,1), b=+new Date(n.getFullYear(),n.getMonth()-k+1,1);
      out.push({m:new Date(a).toLocaleDateString('en-GB',{month:'short'}),v:sum(L.filter(z=>z.st!=='cancelled'&&+z.placed>=a&&+z.placed<b),z=>z.sell)}); } return out; }
  function spendChart(L){ const M=months12(L), mx=Math.max(1,...M.map(x=>x.v)), tot=sum(M,x=>x.v);
    return `<div class="cd-sp"><div class="cd-spt"><b>${gbp(tot)}</b><span>last 12 months · ex VAT</span></div>
      <div class="cd-bars">${M.map((x,i)=>`<span class="cd-bar${i===11?' now':''}" title="${esc(x.m)}: ${gbp(x.v)}"><i data-fx-y style="height:${Math.max(x.v?4:0,Math.round(x.v/mx*100))}%"></i><em>${esc(x.m[0])}</em></span>`).join('')}</div></div>`; }
  function ranks(arr,emptyT){ if(!arr.length) return empty(emptyT||'Nothing in this period.'); const mx=Math.max(1,...arr.map(r=>r.v));
    return `<div class="rank">${arr.map(r=>`<a class="r" href="${esc(r.href||ORD)}"><span class="n">${esc(r.n)}</span><span class="v">${gbp(r.v)}</span><span class="track"><i data-fx-x style="width:${Math.round(r.v/mx*100)}%"></i></span></a>`).join('')}</div>`; }
  function byKey(L,f){ const m={}; L.forEach(z=>{ const k=f(z)||'Not set'; m[k]=(m[k]||0)+z.sell; }); return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,v])=>({n,v})); }
  function invList(I){ if(!I.length) return `<p class="cd-clear"><span>✓</span> No invoices to pay.</p>`;
    return `<div class="cd-dls">${I.slice(0,4).map(v=>`<a class="cd-dl" href="${FIN}#tab=invoices"><span class="cd-apt"><b>${esc(v.key)}</b><small>${esc(v.z.l.name||'')} · ${v.late?'was due ':'due '}${dShort(v.due)}</small></span><span class="cd-amt">${gbp(v.amt)}</span><span class="cd-pill ${v.late?'bad':v.soon?'warn':''}">${v.late?'Overdue':v.soon?'Due soon':'Not yet due'}</span></a>`).join('')}</div>`; }
  function creditCard(C,I){ const pct=C.limit?Math.min(100,C.used/C.limit*100):0, avail=Math.max(0,C.limit-C.used), out=sum(I,v=>v.amt), od=sum(I.filter(v=>v.late),v=>v.amt);
    return `<div class="cd-cr"><div class="cd-crh"><span>Credit available</span><b>${gbp(avail)}</b></div>
      <div class="cd-crb${pct>80?' hi':''}"><i data-fx-x style="width:${pct.toFixed(1)}%"></i></div><small>${gbp(C.used)} used of ${gbp(C.limit)} limit</small>
      <div class="cd-kv"><span>Outstanding</span><b>${gbp(out)}</b></div><div class="cd-kv"><span>Overdue</span><b class="${od?'bad':''}">${gbp(od)}</b></div><div class="cd-kv"><span>Payment terms</span><b>${esc(C.terms||'—')}</b></div>
      <div class="cd-acts">${od?`<a class="btn sm" href="${PAY}">Pay invoices</a>`:''}<a class="btn ghost sm" href="${FIN}#tab=terms">Terms &amp; invoicing</a></div></div>`; }
  function amCard(){ const u=am(); if(!u) return ''; const ini=String(u.n).split(' ').map(w=>w[0]).join('').slice(0,2);
    return `<section class="card cd-card cd-am" data-fx-card><span class="cd-lbl">Your account manager</span>
      <div class="cd-amb"><span class="cd-av">${u.photo?`<img src="${esc(u.photo)}" alt="">`:esc(ini)}</span><div><b>${esc(u.n)}</b><small>${esc(u.title||'Account Manager')} · Mojo Promotions</small></div></div>
      <div class="cd-acts"><a class="btn sm" href="Merchsmith Chats.html">Message</a><a class="btn ghost sm" href="Merchsmith Calendar.html#tab=cal">Book a meeting</a>${u.tel?`<a class="btn ghost sm" href="tel:${esc(String(u.tel).replace(/\s/g,''))}">Call</a>`:''}</div></section>`; }
  function reorder(L,d){ const seen={}, R=[]; L.filter(z=>z.st==='delivered'&&!z.sample).sort((a,b)=>b.placed-a.placed).forEach(z=>{ const k=z.l.name; if(!k||seen[k]) return; seen[k]=1; R.push(z); });
    if(!R.length) return empty('Nothing delivered yet. Products you’ve had delivered show here to order again.');
    return `<div class="cd-dls">${R.slice(0,4).map(z=>`<a class="cd-dl" href="${ORD}#order=${esc(z.o.id)}"><span class="cd-apt"><b>${esc(z.l.name)}</b><small>Last ordered ${dShort(z.placed)} · ${Number(z.l.qty||0).toLocaleString('en-GB')} at £${(+z.l.unit||0).toFixed(2)}</small></span><span class="cd-go">Reorder ›</span></a>`).join('')}</div>`; }
  function teamCard(){ const U=people().filter(u=>u.status!=='deactivated'), inv=U.filter(u=>u.status==='invited'), c={}; U.forEach(u=>rolesOf(u).forEach(r=>c[r]=(c[r]||0)+1));
    return `<div class="cd-tm">${ROLES.filter(r=>c[r]).map(r=>`<span><b>${c[r]}</b>${r}${c[r]===1?'':'s'}</span>`).join('')}</div>
      ${inv.length?`<a class="cd-dl" href="${TEAM}"><span class="cd-apt"><b>${inv.length} invited, not joined yet</b><small>${esc(inv.map(u=>u.n).join(', '))}</small></span><span class="cd-go">Remind ›</span></a>`:''}`; }

  /* ---------- build ---------- */
  function build(c){ const V=view(), has=V.has, who=V.who, Lorg=(c.L||[]).filter(z=>z.custId===CU), Porg=projects();
    // Buyers and Viewers work from their own projects and orders; a role view (no person) shows the whole organisation
    const own=who&&!has('Admin')&&!has('Finance')&&!has('Approver');
    const L=own?Lorg.filter(z=>z.o.placedBy===who):Lorg, Pj=own?minePj(Porg,Lorg,who):Porg;
    const R=c.R, cur=L.filter(z=>z.st!=='cancelled'&&+z.placed>=R.from&&+z.placed<R.to), prv=L.filter(z=>z.st!=='cancelled'&&+z.placed>=R.pf&&+z.placed<R.pt);
    const canAp=has('Admin')||has('Buyer')||has('Approver'), money=has('Admin')||has('Finance')||has('Buyer'), fin=has('Admin')||has('Finance');
    const A=canAp?approvals(Pj):[], openO=ordersOf(L.filter(active)), soon=L.filter(z=>active(z)&&z.due&&+z.due<now()+30*DAY), week=soon.filter(z=>+z.due<now()+7*DAY);
    const I=fin?invoices(Lorg):[], od=I.filter(v=>v.late), due=I.filter(v=>v.soon), C=credit(), drafts=Pj.filter(isDraft);
    const lateN=soon.filter(z=>z.late||z.risk).length, dlv=cur.filter(z=>z.st==='delivered');
    const spark=f=>{ const out=[]; for(let k=11;k>=0;k--){ const b=now()+DAY-k*7*DAY, a=b-7*DAY; out.push(f(L.filter(z=>+z.placed>=a&&+z.placed<b))); } return out; };
    const roleLbl=V.roles.join(' + ');

    const today=[
      canAp&&{n:A.length,t:has('Approver')&&!has('Admin')?'Waiting for your sign-off':'Waiting for your approval',s:A.length?A.filter(x=>x.k==='Proof').length+' proofs · '+A.filter(x=>x.k==='Price').length+' prices':'',href:A[0]?projHref(A[0].p,A[0].i.n):PROJS,ic:'appr',lvl:'hot'},
      (has('Admin')||has('Buyer'))&&{n:drafts.length,t:'Drafts not shared yet',s:'Share to bring Mojo in',href:drafts[0]?projHref(drafts[0]):PROJS,ic:'send'},
      !(has('Finance')&&V.roles.length===1)&&{n:week.length,t:'Deliveries this week',s:week[0]?'Next: '+week[0].l.name:'',href:ORD,ic:'truck'},
      !(has('Finance')&&V.roles.length===1)&&{n:lateN,t:'Deliveries at risk',s:'Due soon and not yet in production, or late',href:ORD,ic:'late',lvl:'hot'},
      fin&&{n:od.length,t:'Invoices overdue',s:gbp(sum(od,v=>v.amt))+' to pay',href:PAY,ic:'inv',lvl:'hot'},
      has('Finance')&&{n:due.length,t:'Invoices due in 14 days',s:gbp(sum(due,v=>v.amt)),href:FIN+'#tab=invoices',ic:'inv'},
      has('Admin')&&{n:people().filter(u=>u.status==='invited').length,t:'People invited, not joined',s:'Remind them from Your team',href:TEAM,ic:'appr'}].filter(Boolean);

    const kSpend={label:own?'Your spend':'Spend',value:gbp(sum(cur,z=>z.sell)),num:sum(cur,z=>z.sell),prev:sum(prv,z=>z.sell),href:ORD,spark:spark(X=>sum(X.filter(z=>z.st!=='cancelled'),z=>z.sell))};
    const kOpen={label:own?'Your orders in progress':'Orders in progress',value:String(openO.length),href:ORD,foot:ordersOf(cur).length+' placed in this period'};
    const kAp={label:'Awaiting approval',value:String(A.length),href:A[0]?projHref(A[0].p,A[0].i.n):PROJS,warn:A.length>0,foot:A.length?'Action needed':'Nothing waiting'};
    const kDl={label:'Deliveries next 30 days',value:String(soon.length),href:ORD,warn:lateN>0,foot:lateN?lateN+' at risk':'On track'};
    const kCr={label:'Credit available',value:gbp(Math.max(0,C.limit-C.used)),href:FIN+'#tab=terms',warn:C.limit&&C.used/C.limit>.8,foot:C.limit?Math.round(C.used/C.limit*100)+'% of '+gbp(C.limit)+' used':'No credit limit'};
    const kOut={label:'Outstanding',value:gbp(sum(I,v=>v.amt)),href:FIN+'#tab=invoices',foot:I.length+' invoice'+(I.length===1?'':'s')+' unpaid'};
    const kOd={label:'Overdue',value:gbp(sum(od,v=>v.amt)),href:PAY,warn:od.length>0,foot:od.length?od.length+' to pay now':'Nothing overdue'};
    const kPj={label:'Projects in progress',value:String(Pj.filter(p=>!isDraft(p)&&(window.DPROJ?DPROJ.status(p)!=='delivered':true)).length),href:PROJS,foot:drafts.length?drafts.length+' draft'+(drafts.length===1?'':'s'):'All live'};
    const kDel={label:'Delivered',value:String(ordersOf(dlv).length),href:ORD,foot:'Orders, '+c.R.sub};
    const kpis=has('Admin')?[kSpend,kOpen,kAp,kCr]:has('Finance')&&!canAp?[kSpend,kOut,kOd,kCr]:has('Buyer')?[kSpend,kOpen,kAp,kDl]:has('Approver')?[kAp,kPj,kOpen,kDl]:[kPj,kOpen,kDl,kDel];

    const L1=[], R1=[];
    if(canAp) L1.push(card(has('Approver')&&!has('Admin')?'Waiting for your sign-off':'Waiting for your approval',['All projects',PROJS],apList(A,has('Approver')?8:5),{cls:'cd-hero',sub:'Proofs and prices that need a decision to keep moving'}));
    if(fin&&!canAp) L1.push(card('Invoices',['All invoices',FIN+'#tab=invoices'],invList(I),{sub:'On account · due 30 days after delivery'}));
    if(!(has('Finance')&&V.roles.length===1)) L1.push(card(own?'Your projects':'Projects',['All projects',PROJS],pjList(Pj.slice(0,6),money),{sub:own?'Projects you’re on or have ordered for':'Every live project, and drafts once they’re shared'}));
    if(!(has('Finance')&&V.roles.length===1)) L1.push(card(own?'Your orders':'Orders in progress',['Orders',ORD],pipe(L)+`<h4 class="cd-h4">Next deliveries</h4>`+dlList(L)));
    if(money) L1.push(card(own?'Your spend':'Spend',['Orders',ORD],spendChart(L)+`<div class="cd-2"><div><h4 class="cd-h4">By project · ${esc(c.R.sub)}</h4>${ranks(byKey(cur,z=>z.proj).map(r=>Object.assign(r,{href:PROJS})))}</div>${has('Admin')||has('Finance')?`<div><h4 class="cd-h4">By team · ${esc(c.R.sub)}</h4>${ranks(byKey(cur,z=>{ const u=people().find(x=>x.n===z.o.placedBy); return u?u.team:'Not in a team'; }).map(r=>Object.assign(r,{href:TEAM})))}</div>`:''}</div>`));
    R1.push(amCard());
    if(fin) R1.push(card('Your account',['Finance',FIN],creditCard(C,I)));
    if(fin&&canAp) R1.push(card('Invoices',['All invoices',FIN+'#tab=invoices'],invList(I)));
    if(has('Admin')||has('Buyer')) R1.push(card('Order again',[ 'Store',STORE],reorder(L,c.d),{sub:'Recently delivered products'}));
    if(has('Admin')) R1.push(card('Your team',['Manage',TEAM],teamCard()));
    const bar=V.adm?`<div class="dd-va cd-va"><span>Dashboard</span><select data-cdrole aria-label="View a role’s dashboard"><option value="">My dashboard</option>${ROLES.map(r=>`<option value="${r}"${V.va&&V.va.role===r&&!V.va.person?' selected':''}>${r} dashboard</option>`).join('')}</select>
        <select data-cdperson aria-label="View a person’s dashboard"><option value="">View as a person…</option>${people().filter(u=>u.n!==V.me.n&&u.status!=='deactivated').map(u=>`<option value="${esc(u.n)}"${V.va&&V.va.person===u.n?' selected':''}>${esc(u.n)} · ${esc(rolesOf(u).join(' + '))}</option>`).join('')}</select></div>`:'';
    const banner=V.va?`<div class="dd-vb"><b>${V.vp?'Viewing as '+esc(V.vp.n)+' · '+esc(roleLbl):'Viewing the '+esc(roleLbl)+' dashboard'}</b><span>${V.vp?'What they see, with their own projects and orders. Read-only.':'This role’s layout with the whole organisation’s work. Read-only.'}</span><button type="button" data-cdback>Back to my dashboard</button></div>`:'';
    const actions=has('Finance')&&!canAp?[['h-up','Pay invoices',PAY,1],['h-grid','Invoices',FIN+'#tab=invoices']]:has('Admin')||has('Buyer')?[['h-plus','Create project',NEWP,1],['h-store','Browse store',STORE]]:[['h-grid','Projects',PROJS,1],['h-store','Browse store',STORE]];
    return {role:V.roles[0],roleLbl,actions,today,kpis,top:bar+banner+(has('Admin')&&!V.va?baPrompt(CU):''),body:`<div class="cd-grid"><div>${L1.join('')}</div><div>${R1.join('')}</div></div>`}; }

  function wire(root,rerender){ const s=root.querySelector('[data-cdrole]'), p=root.querySelector('[data-cdperson]'), b=root.querySelector('[data-cdback]');
    const set=va=>{ const o=db(); o.viewAs=va; P(KEY,o); rerender(); };
    const bo=root.querySelector('[data-baok]'), bs=root.querySelector('[data-basnooze]'), baset=v=>{ const o=J('ms-ba-check',{}); o[CU]=Object.assign(o[CU]||{},v); P('ms-ba-check',o); const c=root.querySelector('.cd-ba'); if(c){ c.classList.add('out'); setTimeout(()=>rerender(),320); } else rerender(); };
    if(bo) bo.onclick=()=>baset({ok:new Date().toISOString(),snooze:null}); if(bs) bs.onclick=()=>baset({snooze:new Date(Date.now()+7*DAY).toISOString()});
    if(s) s.onchange=()=>set(s.value?{role:s.value}:null); if(p) p.onchange=()=>set(p.value?{person:p.value}:null); if(b) b.onclick=()=>set(null); }

  const css=`
  /* view-as bar and banner: these live in dist-dash.js too, but its styles only load with the distributor dashboard, so the customer view carries its own copy */
  .cd-ba{margin:16px 0 0;padding:20px 22px;border:1.5px solid color-mix(in srgb,var(--periwinkle-deep,#5860A6) 22%,#fff);background:linear-gradient(135deg,color-mix(in srgb,var(--periwinkle-deep,#5860A6) 7%,#fff),#fff 60%);animation:cdBaIn .5s cubic-bezier(.22,.61,.36,1) both;transition:opacity .3s,transform .3s;}
  .cd-ba.out{opacity:0;transform:translateY(-6px);} .cd-bah{display:flex;gap:16px;align-items:center;} .cd-bah h3{margin:0 0 4px;font-family:var(--serif);font-weight:500;font-size:24px;} .cd-bah p{margin:0;font-size:14px;color:var(--ink-2);line-height:1.5;max-width:720px;}
  .cd-baring{position:relative;width:64px;height:64px;flex:0 0 64px;} .cd-bah>div:not(.cd-baring){flex:1 1 auto;min-width:0;text-align:left;} .cd-baring svg{width:64px;height:64px;transform:rotate(-90deg);} .cd-baring circle{fill:none;stroke:color-mix(in srgb,var(--periwinkle-deep,#5860A6) 14%,#fff);stroke-width:7;} .cd-baring circle.v{stroke:var(--periwinkle-deep,#5860A6);stroke-linecap:round;stroke-dashoffset:var(--cf);animation:cdBaRing 1s .2s cubic-bezier(.22,.61,.36,1) forwards;}
  .cd-baring b{position:absolute;inset:0;display:grid;place-items:center;font-size:14px;font-weight:800;color:var(--ink);}
  .cd-bal{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;}
  .cd-bal li{display:flex;align-items:flex-start;gap:10px;background:#fff;border:1px solid var(--line-soft);border-radius:12px;padding:10px 12px;animation:cdBaIn .4s cubic-bezier(.22,.61,.36,1) both;animation-delay:calc(var(--n)*60ms + .15s);}
  .cd-bal i{width:22px;height:22px;border-radius:50%;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 2px var(--line);margin-top:1px;} .cd-bal li.ok i{background:var(--green-deep,#1d7c4d);box-shadow:none;} .cd-bal i svg{width:13px;height:13px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;}
  .cd-bal span{flex:1;min-width:0;} .cd-bal b{display:block;font-size:13.5px;} .cd-bal small{display:block;font-size:12px;color:var(--muted);line-height:1.4;margin-top:1px;} .cd-bal li:not(.ok){border-color:color-mix(in srgb,var(--flare,#FF6A4D) 35%,#fff);}
  .cd-bal a{font-size:12.5px;font-weight:800;color:var(--periwinkle-deep);text-decoration:none;white-space:nowrap;} .cd-bal a:hover{text-decoration:underline;}
  .cd-baf{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px;} .cd-lk{border:0;background:none;font:inherit;font-size:13px;font-weight:700;color:var(--ink-3);cursor:pointer;} .cd-lk:hover{color:var(--ink);}
  @keyframes cdBaIn{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}} @keyframes cdBaRing{to{stroke-dashoffset:var(--off);}}
  @media(prefers-reduced-motion:reduce){ .cd-ba,.cd-bal li{animation:none;} .cd-baring circle.v{animation:none;stroke-dashoffset:var(--off);} }
  .dd-va{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
  .dd-va>span{font-size:12.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-right:4px;}
  .dd-va select{font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--line-soft);border-radius:10px;padding:7px 10px;background:#fff;color:var(--ink);max-width:260px;}
  .dd-vb{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--ink,#23231f);color:#fff;border-radius:14px;padding:11px 15px;font-size:13px;}
  .dd-vb b{font-size:14px;} .dd-vb span{opacity:.8;flex:1;min-width:200px;}
  .dd-vb button{font:inherit;font-size:12.5px;font-weight:800;border:0;border-radius:9px;padding:7px 12px;background:#fff;color:var(--ink,#23231f);cursor:pointer;}

  .cd-va{margin:14px 0 0;} .cd-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;align-items:start;margin-top:4px;}
  @media(max-width:1000px){.cd-grid{grid-template-columns:minmax(0,1fr);}}
  .cd-card{margin-bottom:16px;} .cd-hero{border-color:#f6d9a6;box-shadow:0 6px 20px rgba(245,176,65,.12);}
  .cd-h4{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);margin:18px 0 8px;}
  .cd-clear{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--text-soft);margin:4px 0;} .cd-clear span{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--tint-green);color:var(--green-deep);font-weight:800;font-size:12px;}
  .cd-aps,.cd-dls,.cd-pjs{display:flex;flex-direction:column;}
  .cd-ap,.cd-dl{display:flex;align-items:center;gap:12px;padding:11px 2px;border-top:1px solid var(--paper-2);color:inherit;text-decoration:none;}
  .cd-ap:first-child,.cd-dl:first-child{border-top:0;} .cd-ap:hover b,.cd-dl:hover b,.cd-pj:hover b{color:var(--periwinkle-deep);}
  .cd-apk{flex:none;font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;border-radius:999px;padding:4px 9px;min-width:52px;text-align:center;}
  .cd-apk.pf{color:#9a6b1f;background:#fbeccd;} .cd-apk.pr{color:var(--periwinkle-deep);background:var(--tint-peri);}
  .cd-apt{flex:1;min-width:0;display:flex;flex-direction:column;} .cd-apt b{font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .cd-apt small{font-size:11.5px;color:var(--muted);margin-top:2px;}
  .cd-go{flex:none;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);white-space:nowrap;} .cd-amt{flex:none;font-weight:800;font-size:13.5px;}
  .cd-more{display:block;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);padding:10px 2px 0;border-top:1px solid var(--paper-2);text-decoration:none;}
  .cd-pj{display:block;padding:12px 2px;border-top:1px solid var(--paper-2);color:inherit;text-decoration:none;} .cd-pj:first-child{border-top:0;}
  .cd-pjh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px;} .cd-pjh b{font-size:14px;font-weight:700;} .cd-pjd{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600;}
  .cd-tag{font-size:10.5px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;color:var(--periwinkle-deep);background:var(--tint-peri);border-radius:999px;padding:3px 8px;} .cd-tag.dr{color:#9a6b1f;background:#fbeccd;} .cd-tag.ap{color:#b42318;background:#fdecec;}
  .cd-seg{display:flex;gap:2px;height:9px;border-radius:5px;overflow:hidden;background:var(--paper-2);} .cd-seg i{display:block;min-width:4px;transform-origin:left;}
  .cd-pjl{display:block;font-size:11.5px;color:var(--muted);margin-top:6px;}
  .cd-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:12px;padding-top:10px;border-top:1px solid var(--paper-2);} .cd-leg span{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--muted);font-weight:600;} .cd-leg i{width:9px;height:9px;border-radius:3px;}
  .cd-day{flex:none;width:44px;height:46px;border-radius:10px;background:var(--paper);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;line-height:1.1;} .cd-day b{font-family:var(--serif);font-weight:500;font-size:20px;color:var(--ink);}
  .cd-pill{flex:none;font-size:11px;font-weight:800;border-radius:999px;padding:4px 10px;color:var(--periwinkle-deep);background:var(--tint-peri);white-space:nowrap;}
  .cd-pill.ok{color:var(--green-deep);background:var(--tint-green);} .cd-pill.warn{color:#9a6b1f;background:#fbeccd;} .cd-pill.bad{color:#b42318;background:#fdecec;}
  .cd-sp{margin-bottom:4px;} .cd-spt{display:flex;align-items:baseline;gap:10px;margin-bottom:12px;} .cd-spt b{font-family:var(--serif);font-weight:500;font-size:28px;line-height:1;} .cd-spt span{font-size:12.5px;color:var(--muted);}
  .cd-bars{display:flex;align-items:flex-end;gap:6px;height:120px;} .cd-bar{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:5px;}
  .cd-bar i{display:block;width:100%;background:var(--periwinkle);border-radius:5px 5px 0 0;opacity:.85;transform-origin:bottom;} .cd-bar.now i{background:var(--periwinkle-deep);opacity:1;} .cd-bar em{font-style:normal;font-size:10.5px;color:var(--muted);font-weight:700;}
  .cd-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 24px;}
  .cd-lbl{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);}
  .cd-amb{display:flex;align-items:center;gap:13px;margin:12px 0 14px;} .cd-amb b{display:block;font-family:var(--serif);font-weight:500;font-size:20px;} .cd-amb small{font-size:12.5px;color:var(--text-soft);}
  .cd-av{width:52px;height:52px;border-radius:50%;background:var(--periwinkle);color:#fff;display:grid;place-items:center;font-weight:800;overflow:hidden;flex:none;} .cd-av img{width:100%;height:100%;object-fit:cover;}
  .cd-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;} .cd-acts .btn.sm{padding:8px 13px;font-size:13px;border-radius:9px;}
  .cd-crh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;} .cd-crh span{font-size:12.5px;color:var(--text-soft);font-weight:600;} .cd-crh b{font-family:var(--serif);font-weight:500;font-size:26px;}
  .cd-crb{height:9px;border-radius:5px;background:var(--paper-2);overflow:hidden;} .cd-crb i{display:block;height:100%;background:var(--periwinkle-deep);border-radius:5px;transform-origin:left;} .cd-crb.hi i{background:#d92d20;}
  .cd-cr>small{display:block;font-size:11.5px;color:var(--muted);margin:6px 0 10px;}
  .cd-kv{display:flex;justify-content:space-between;gap:12px;font-size:13px;padding:8px 0;border-top:1px solid var(--paper-2);} .cd-kv span{color:var(--text-soft);} .cd-kv b{text-align:right;} .cd-kv b.bad{color:#b42318;}
  .cd-tm{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:8px;margin-bottom:6px;} .cd-tm span{background:var(--paper);border-radius:10px;padding:9px 11px;font-size:11.5px;color:var(--muted);font-weight:600;} .cd-tm b{display:block;font-family:var(--serif);font-weight:500;font-size:22px;color:var(--ink);line-height:1.1;}`;
  try{ const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st); }catch(e){}
  return {ROLES,build,wire,view};
})();
