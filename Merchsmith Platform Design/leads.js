/* ============================================================
   leads.js — Leads: every enquiry logged so none is overlooked (Nov 2026)
   A lead is an enquiry from a NEW company (a prospect) or an EXISTING customer (new work).
   Stages: New → In Discussion → Project Created → Gone quiet → Won / Lost, plus Closed (spam, duplicates, not real work:
   off the board and out of the figures; this is the archive). Nothing is deleted: a person's details are
   removed only by an erasure request (erasure.js), raised by an Admin and carried out by Merchsmith (Nov 2026).
   Owner: any Account Manager can pick up an unassigned lead; only an Admin (MSPEOPLE.can('assignLeads')) assigns or reassigns.
     · New: logged, nobody has replied yet. Flagged when older than the reply target (Settings, default 24h).
     · In Discussion: replied to / talking. · Project Created: project shared (new company) or added to a project (existing).
   Sources: added by hand (+ New lead) · website enquiry form (Merchsmith Page.html contact page) ·
            from an email (Log as lead on emails in a customer's Activity; leads@ forwarding address).
   New company → Share project & invite (creates the customer as a lead and hands over to cust-lead.js:
            sign-up, terms, Check your details). Existing customer → Add to project (existing or new).
   Dec 2026: Share project & invite is labelled Quick sign-up. Existing customer + project → Send project link: the person gets a
   'Welcome back' email; they sign in on Merchsmith Customer Welcome Back.html (welcome-back.js) and land in the project.
   Stored on the lead as welcome:{to,email,project,msg,from,at}. New-company leads are checked against your customers
   (name, website, email) with MSCUSTADD.check when it's loaded. Only this distributor's own customers and team are checked:
   each distributor is its own environment, and the same email can have a separate login at another distributor.
   Visibility: distributor team only. Everyone sees all leads; the page opens on Mine (+ unassigned).
   Store: localStorage 'ms-leads-v1' {seq, items:[lead], settings}
   window.MSLEADS: mount(el) · all() · get(id) · create(d) · fromWeb(f) · fromEmail(e,s) · fromCustomer(c)
                   needReply(me) · overdue(l) · custSectionHTML(c) · wire(root) · quickAdd(prefill) · open(id)
   ============================================================ */
window.MSLEADS=window.MSLEADS||(function(){
  const KEY='ms-leads-v1', PAGE='Merchsmith Leads.html', PROJ_PAGE='Merchsmith Project - Autumn Giveaways.html', H=36e5, DAY=864e5;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  const D=()=>window.ORG_DATA||{customers:[],mojoTeams:[]};
  const DIST=()=>{ try{ return (window.MSORG&&MSORG.name&&MSORG.name('distributor'))||'Mojo Promotions'; }catch(e){ return 'Mojo Promotions'; } };
  const me=()=>{ try{ return (window.MSID&&MSID.get&&MSID.get().who)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const gbp=n=>n?'£'+Math.round(+n).toLocaleString('en-GB'):'';
  const ago=t=>{ const m=Math.round((Date.now()-new Date(t))/6e4); return m<60?Math.max(1,m)+' min ago':m<1440?Math.round(m/60)+'h ago':m<2880?'Yesterday':Math.round(m/1440)+' days ago'; };
  const fd=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';
  const fdt=t=>t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
  const iso=t=>new Date(t).toISOString();
  /* Needed by (Nov 2026): a date, or ASAP; a date can be marked No-fail (can't move, like an event).
     Stored as needBy (ISO or ''), needAsap, needCrit. Carried into Create project (Delivery date: No-fail / Approximate / ASAP). */
  const needHTML=(l,k)=>{ l=l||{}; const a=!!l.needAsap; return `<div class="lx-need"><input type="date" data-${k} value="${!a&&l.needBy?String(l.needBy).slice(0,10):''}"${a?' disabled':''} aria-label="Needed by date">
    <label class="lx-nchk"><input type="checkbox" data-${k}asap${a?' checked':''}>ASAP</label>
    <label class="lx-nchk${a?' off':''}"><input type="checkbox" data-${k}crit${l.needCrit&&!a?' checked':''}${a?' disabled':''}>No-fail date</label></div>`; };
  /* Calls (Nov 2026): Log a call links a call from Calls (calls.js), so the lead keeps its summary and the
     transcript stays one click away. Lead stores calls:[{callId,note,by,at,snap:{name,org,number,start,dur,dir,outcome,summary}}];
     the transcript is read live from Calls (it goes when Calls' retention deletes it). */
  function callLog(){ try{ if(window.MSCALLS&&MSCALLS.calls) return MSCALLS.calls()||[]; }catch(e){}
    const o=J('ms-calls-v1',{}); return Object.values(o.log||{}).flat(); }
  const callById=id=>callLog().find(e=>e.id===id)||null;
  const mmss=s=>{ s=Math.max(0,Math.round(+s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  const callMatch=(e,l)=>{ const n=String((l.contact&&l.contact.n)||'').toLowerCase(), co=String(l.company||'').toLowerCase(), ph=String((l.contact&&l.contact.phone)||'').replace(/\s/g,'');
    return !!((n&&String(e.name||'').toLowerCase()===n)||(co&&String(e.org||'').toLowerCase()===co)||(ph&&String(e.number||'').replace(/\s/g,'')===ph)); };
  const callLbl=e=>(e.dir==='in'?'Incoming':'Outgoing')+' · '+(e.name||e.number||'Unknown')+(e.org?' ('+e.org+')':'')+' · '+fdt(e.start)+(e.dur?' · '+mmss(e.dur):'')+(e.outcome&&e.outcome!=='answered'?' · '+e.outcome:'');
  const needTxt=l=>l.needAsap?'as soon as possible':l.needBy?fd(l.needBy)+(l.needCrit?' (no-fail)':''):'';
  // the date / ASAP / critical trio stay consistent: ASAP clears the date and critical; a date clears ASAP
  function needWire(root,k,cb){ const d=root.querySelector('[data-'+k+']'), a=root.querySelector('[data-'+k+'asap]'), c=root.querySelector('[data-'+k+'crit]'); if(!d||!a||!c) return ()=>({});
    const val=()=>({needBy:a.checked||!d.value?'':iso(d.value),needAsap:a.checked,needCrit:!a.checked&&c.checked});
    const sync=()=>{ d.disabled=a.checked; c.disabled=a.checked; c.closest('label').classList.toggle('off',a.checked); if(a.checked){ d.value=''; c.checked=false; } };
    a.onchange=()=>{ sync(); cb&&cb(val()); }; d.onchange=()=>{ if(d.value&&a.checked){ a.checked=false; sync(); } cb&&cb(val()); }; c.onchange=()=>cb&&cb(val());
    return val; }
  const localDT=t=>{ const d=new Date(t||Date.now()), p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes()); };
  // leads that arrived by themselves (website form, leads@ inbox) keep the time they arrived
  const autoTime=l=>!!(l&&(l.auto||(l.source==='web'&&(l.log||[]).some(x=>x.by==='Website form'))));
  const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const STAGES=[['new','New'],['contacted','In Discussion'],['proposal','Project Created'],['quiet','Gone quiet'],['won','Won'],['lost','Lost'],['closed','Closed']];
  const BOARD=STAGES, DONE=['won','lost','closed'], OPEN_STAGES=['new','contacted','proposal','quiet'], DEF_STAGES=OPEN_STAGES.concat('won');
  const DATES=[['','Any time'],['today','Today'],['7','Last 7 days'],['30','Last 30 days'],['month','This month'],['90','Last 90 days'],['custom','Custom dates']];
  function dateRange(S){ const n=new Date(), d0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(); if(!S.date) return null;
    if(S.date==='today') return [d0,Infinity]; if(S.date==='month') return [new Date(n.getFullYear(),n.getMonth(),1).getTime(),Infinity];
    if(S.date==='custom'){ const a=S.dFrom?new Date(S.dFrom+'T00:00').getTime():-Infinity, b=S.dTo?new Date(S.dTo+'T23:59:59').getTime():Infinity; return [a,b]; }
    return [d0-(+S.date-1)*DAY,Infinity]; }
  const RATINGS=[['poor','Poor','#b42318','#fdecec'],['fair','Fair','#8a5a12','#fbeccd'],['good','Good','#0a6aa1','#e3f1fb'],['excellent','Excellent','#1d7c4d','#dcf3e6']];
  const rateTag=l=>{ const r=RATINGS.find(x=>x[0]===l.rating); return r?`<span class="lx-tag" style="background:${r[3]};color:${r[2]}">${r[1]}</span>`:''; };
  const FI={urgent:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',spec:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>'};
  const flagIc=(k,sz)=>`<svg viewBox="0 0 24 24" width="${sz||14}" height="${sz||14}" fill="${k==='urgent'?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='urgent'?0:1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FI[k]}</svg>`;
  const flags=l=>(l.urgent?`<span class="lx-flag u" title="Very urgent">${flagIc('urgent')}<span>Very urgent</span></span>`:'')+(l.spec?`<span class="lx-flag fs" title="Speculative">${flagIc('spec')}<span>Speculative</span></span>`:'');
  const flagIcons=l=>(l.urgent?`<span class="lx-fi u" title="Very urgent">${flagIc('urgent',15)}</span>`:'')+(l.spec?`<span class="lx-fi fs" title="Speculative">${flagIc('spec',15)}</span>`:'');
  const SL=k=>(STAGES.find(s=>s[0]===k)||['',k])[1];
  const SOURCES=[['web','Website form'],['email','Email'],['phone','Phone call'],['manual','Added by hand'],['event','Event or show'],['referral','Referral']];
  const SRC=k=>(SOURCES.find(s=>s[0]===k)||['',k])[1];
  const DEFSET={replyHours:24,boardDays:14,quietDays:14,chase1Hours:24,chase2Days:5,closeReasons:['Spam','Duplicate','Not a real enquiry','Cancelled by them','Test','Other'],route:'unassigned',lostReasons:['Price','Timing','Went with someone else','No reply','Not a fit','Duplicate'],autoReply:true,
    autoText:'Thanks for getting in touch. We’ve got your enquiry and someone from the team will come back to you within one working day.'};

  /* ---------- store ---------- */
  const db=()=>{ const o=J(KEY,null)||{seq:1000,items:[]}; o.settings=Object.assign({},DEFSET,o.settings||{}); o.items=o.items||[]; return o; };
  const save=o=>P(KEY,o);
  const settings=()=>db().settings;
  const team=()=>(D().mojoTeams||[]).flatMap(t=>t.users||[]).filter(u=>u.status!=='deactivated');
  const ams=()=>{ const t=team().filter(u=>/account/i.test(u.role||'')); return t.length?t:team(); };
  const customers=()=>(D().customers||[]).filter(c=>c.status!=='draft');
  const cust=id=>(D().customers||[]).find(c=>c.id===id)||null;
  const people=c=>(c&&c.teams||[]).flatMap(t=>t.users||[]);
  const domainOf=e=>String(e||'').toLowerCase().split('@')[1]||'';
  const FREE=/^(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|aol|btinternet|sky|proton|protonmail)\./;
  function custByEmail(email){ const e=String(email||'').toLowerCase(), d=domainOf(e); if(!e) return null;
    const byPerson=customers().find(c=>people(c).some(u=>String(u.email||'').toLowerCase()===e)); if(byPerson) return byPerson;
    if(!d||FREE.test(d)) return null; return customers().find(c=>String(c.domain||'').toLowerCase().replace(/^www\./,'')===d)||null; }
  const amFor=c=>{ try{ const a=window.MSAM&&MSAM.get&&MSAM.get(c.id); if(a&&a.n) return a.n; }catch(e){} return ''; };
  function route(c){ const s=settings(); if(s.route==='am') return c?amFor(c):''; if(s.route==='round'){ const L=ams(), o=db(); o.rr=((o.rr||0)+1)%Math.max(1,L.length); save(o); return (L[o.rr]||{}).n||''; }
    if(s.route&&s.route!=='unassigned') return s.route; return ''; }

  /* ---------- seed (prototype) ---------- */
  function seed2(){ try{ if(localStorage.getItem('ms-leads-seeded2')) return; localStorage.setItem('ms-leads-seeded2','1'); }catch(e){ return; }
    const o=db(), n=Date.now(); if(o.items.some(l=>l.company==='Pinewood Hotels')) return; o.seq=(o.seq||1000)+1;
    o.items.push({id:'L-'+o.seq,type:'new',company:'Pinewood Hotels',website:'pinewoodhotels.co.uk',contact:{n:'Grace Allen',email:'grace.allen@pinewoodhotels.co.uk',title:'Events Manager'},source:'email',at:iso(n-26*DAY),owner:'Jess Doyle',stage:'quiet',repliedAt:iso(n-26*DAY+3*H),
      subject:'Branded robes and amenity kits',message:'Looking at branded robes and amenity kits for 4 hotels. Could you send ideas and rough prices?',value:8400,quietAt:iso(n-9*DAY),chases:1,chaseDue:iso(n-2*DAY),next:null,project:null,
      log:[{by:'Jess Doyle',at:iso(n-9*DAY),t:'Moved from Project Created to Gone quiet.',k:'stage'},{by:'Jess Doyle',at:iso(n-16*DAY),t:'Sent ideas and prices for robes and kits.',k:'email'},{by:'Jess Doyle',at:iso(n-26*DAY),t:'Logged from an email from Grace Allen.',k:'email'}]});
    save(o); }
  function seed3(){ try{ if(localStorage.getItem('ms-leads-seeded3')) return; localStorage.setItem('ms-leads-seeded3','1'); }catch(e){ return; }
    const o=db(), set=(co,p)=>{ const l=o.items.find(x=>x.company===co); if(l) Object.keys(p).forEach(k=>{ if(l[k]==null||l[k]==='') l[k]=p[k]; }); };
    set('Volt Studios',{rating:'good',urgent:true,products:3}); set('Northgate Physio',{rating:'excellent',products:2}); set('Citrix',{rating:'good',urgent:true,products:5});
    set('Greenway Cycles',{rating:'fair',spec:true,products:3}); set('Lumio Tech',{rating:'excellent',products:3}); set('Pinewood Hotels',{rating:'fair',products:2}); set('Harbour Coffee Co',{rating:'good',products:2}); set('Kestrel Legal',{rating:'poor',products:2});
    save(o); }
  function seed4(){ try{ if(localStorage.getItem('ms-leads-seeded4')) return; localStorage.setItem('ms-leads-seeded4','1'); }catch(e){ return; }
    const o=db(), l=o.items.find(x=>x.custId==='citrix'&&x.subject==='Christmas thank-you gifts for 120 staff'); if(!l||projs(l).length) return;
    const now=new Date().toISOString(); l.projects=[{name:'Staff Gifts',isNew:false,at:now},{name:'VIP Gifts',isNew:false,at:now}]; if(l.stage==='new'){ l.stage='proposal'; l.repliedAt=l.repliedAt||now; }
    l.log.unshift({by:'Jess Doyle',at:now,t:'Added to the projects: Staff Gifts, VIP Gifts.',k:'proj'}); save(o); }
  function seed(){ try{ if(localStorage.getItem('ms-leads-seeded')) return; localStorage.setItem('ms-leads-seeded','1'); }catch(e){ return; }
    const o=db(); if(o.items.length) return; const n=Date.now(), L=[];
    const mk=(x)=>{ o.seq++; L.push(Object.assign({id:'L-'+o.seq,log:[],next:null,project:null},x)); };
    const lg=(by,at,t,k)=>({by,at:iso(at),t,k:k||'note'});
    mk({type:'new',company:'Northgate Physio',website:'northgatephysio.co.uk',contact:{n:'Priya Shah',email:'priya@northgatephysio.co.uk',phone:'0113 496 0871',title:'Practice Manager'},source:'web',at:iso(n-2*H),owner:'',stage:'new',
      subject:'Water bottles and gym towels for 6 clinics',message:'Hi, we’re looking for branded water bottles and gym towels for our six clinics, about 300 of each, ideally by the end of January. Could you send some options and prices?\n\nPriya',value:4500,needBy:iso(n+70*DAY),log:[lg('Website form',n-2*H,'Enquiry received through the contact form on your website.','in')]});
    mk({type:'existing',custId:'citrix',company:'Citrix',contact:{n:'Nina Holt',email:'nina.holt@citrix.com'},source:'email',at:iso(n-5*H),owner:'Jess Doyle',stage:'new',
      subject:'Christmas thank-you gifts for 120 staff',message:'Hi Jess,\n\nWe’d like to send a small thank-you gift to about 120 staff before Christmas. Budget around £25 a head, delivered to the London office by 12 December. Could you suggest a few ideas?\n\nThanks,\nNina',value:3000,needBy:iso(n+23*DAY),log:[lg('Jess Doyle',n-5*H,'Logged from an email from Nina Holt.','email')]});
    mk({type:'existing',custId:'volt',company:'Volt Studios',contact:{n:'Mia Bell',email:'mia@voltstudios.io'},source:'phone',at:iso(n-30*H),owner:'Jess Doyle',stage:'new',
      subject:'Product launch merch in February',message:'Mia called: launching a new app in February and wants hoodies, stickers and something for the launch party. Around 200 people. Wants ideas this week.',value:5200,log:[lg('Jess Doyle',n-30*H,'Logged from a phone call.','call')]});
    mk({type:'new',custId:'harbour-coffee-co',company:'Harbour Coffee Co',website:'harbourcoffee.co.uk',contact:{n:'Amy Walsh',email:'amy.walsh@harbourcoffee.co.uk',title:'Marketing Manager'},source:'web',at:iso(n-3*DAY),owner:'Cara Lyon',stage:'contacted',repliedAt:iso(n-3*DAY+3*H),
      subject:'Cups and totes for a new café',message:'Looking for branded reusable cups and tote bags for our second café opening in March, around 500 of each.',value:3800,needBy:iso(n+100*DAY),
      next:{t:'Share the café opening project with Amy',due:iso(n+DAY)},log:[lg('Website form',n-3*DAY,'Enquiry received through the contact form on your website.','in'),lg('Cara Lyon',n-3*DAY+3*H,'Replied: asked about colours and the opening date.','email')]});
    mk({type:'existing',custId:'oakhill',company:'Oakhill School',contact:{n:'Tom Friar',email:'tfriar@oakhill.sch.uk'},source:'email',at:iso(n-4*DAY),owner:'Ben Shaw',stage:'proposal',repliedAt:iso(n-4*DAY+2*H),
      subject:'Sports Day 2027 kit',message:'Hi Ben, we’d like caps and water bottles for Sports Day again, 600 pupils. Same colours as last year.',value:2800,needBy:iso(n+190*DAY),project:{name:'Sports Day 2027',isNew:true,at:iso(n-3*DAY)},
      next:{t:'Chase Tom for the logo files',due:iso(n+2*DAY)},log:[lg('Ben Shaw',n-4*DAY,'Logged from an email from Tom Friar.','email'),lg('Ben Shaw',n-3*DAY,'Added to a new project: Sports Day 2027.','proj')]});
    mk({type:'new',company:'Greenway Cycles',website:'greenwaycycles.com',contact:{n:'Leo Marsh',email:'leo@greenwaycycles.com',phone:'07700 900412'},source:'referral',at:iso(n-9*DAY),owner:'Cara Lyon',stage:'contacted',repliedAt:iso(n-9*DAY+5*H),
      subject:'Event giveaways for a cycling sportive',message:'Referred by Fernlea Foods. Wants water bottles, musettes and lights for 1,500 riders in May.',value:9600,needBy:iso(n+170*DAY),
      next:{t:'Send rough prices for bottles and musettes',due:iso(n-DAY)},log:[lg('Cara Lyon',n-9*DAY,'Added by hand: referral from Fernlea Foods.','note'),lg('Cara Lyon',n-9*DAY+5*H,'Call with Leo: 1,500 riders, budget about £6 a head.','call')]});
    mk({type:'existing',custId:'lumio',company:'Lumio Tech',contact:{n:'Erin Shaw',email:'erin@lumio.tech'},source:'email',at:iso(n-2*DAY),owner:'Jess Doyle',stage:'contacted',repliedAt:iso(n-2*DAY+H),
      subject:'Welcome packs for new starters',message:'We hire about 15 people a month and want a welcome pack: notebook, bottle, tote. Can it be stored and sent out monthly?',value:7200,log:[lg('Jess Doyle',n-2*DAY,'Logged from an email from Erin Shaw.','email'),lg('Jess Doyle',n-2*DAY+H,'Replied with storage and kitting options.','email')]});
    mk({type:'existing',custId:'fernlea',company:'Fernlea Foods',contact:{n:'Hannah Ross',email:'hannah.ross@fernleafoods.co.uk'},source:'email',at:iso(n-26*DAY),owner:'Cara Lyon',stage:'won',repliedAt:iso(n-26*DAY+2*H),wonAt:iso(n-12*DAY),
      subject:'Summer fair stand',message:'Banners, aprons and sample cups for the summer food fair.',value:6200,project:{name:'Summer Fair Stand',isNew:true,at:iso(n-20*DAY)},log:[lg('Cara Lyon',n-12*DAY,'Marked as won: order placed.','won')]});
    mk({type:'new',company:'Kestrel Legal',website:'kestrellegal.co.uk',contact:{n:'Dan Price',email:'dan.price@kestrellegal.co.uk'},source:'web',at:iso(n-34*DAY),owner:'Ben Shaw',stage:'lost',repliedAt:iso(n-34*DAY+20*H),lostReason:'Price',closedAt:iso(n-20*DAY),
      subject:'Branded pens and notebooks',message:'2,000 pens and 500 notebooks for client events.',value:2400,log:[lg('Ben Shaw',n-20*DAY,'Marked as lost: Price. Went with a cheaper online supplier.','lost')]});
    o.items=L.concat(o.items); save(o); }

  /* ---------- queries ---------- */
  /* A new company is a Prospect in Organisations from the moment its lead is added (status 'lead', shown as Prospect),
     with the contact as their Admin, Not invited (status 'draft'). Until the invite goes, the contact follows the lead's
     contact details. A company already in Organisations under the same name is linked instead. */
  function prospect(l){ if(!l||l.type!=='new'||!l.company) return null; const Dc=D().customers||[];
    let c=l.custId?cust(l.custId):null;
    if(!c){ c=Dc.find(x=>String(x.name||'').toLowerCase()===String(l.company).toLowerCase())||null;
      if(!c){ const o=J('ms-cust-new',{seq:1040,items:[]}); o.seq=(o.seq||1040)+1; const no='CUS-'+o.seq, cid=String(l.company).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+o.seq;
        c={id:cid,customerNo:no,name:l.company,initials:ini(l.company),domain:l.website||'',website:l.website||'',address:'—',status:'lead',since:new Date().toLocaleDateString('en-GB',{month:'short',year:'numeric'}),createdAt:new Date().toISOString(),createdBy:l.owner||me(),fromLead:l.id,
          projects:0,openApprovals:0,totalSpend:'£0',spend12:'£0',lastOrder:'—',discountGroup:'Standard (0%)',standingDiscount:'0%',creditLimit:'',paymentTerms:'Payment on order',vat:true,vatApplicable:true,poLevel:'number',delivery:[],addresses:[],
          brand:{logoSq:'',logoFull:'',mono:'auto',logoMono:'',colours:{primary:'#4E5BA6',secondary:'#E8EAF6',accent:'#FF6A4D',ink:'#1E2033'}},
          teams:[{name:'Team',users:[{n:'Main contact',firstName:'',lastName:'',pref:'',email:'',role:'Admin',title:'',tel:'',last:'Not invited',status:'draft',main:true}]}]};
        o.items=[c].concat(o.items||[]); P('ms-cust-new',o); Dc.unshift(c);
        if(window.MSLEAD&&!MSLEAD.get(c.id)) MSLEAD.create(c.id,{source:SRC(l.source),enquiry:l.message||l.subject,project:(projs(l)[0]||{}).name||l.subject}); }
      l.custId=c.id; log(l,'Added '+l.company+' to Organisations as a prospect.','note'); }
    // the draft contact keeps up with the lead's contact until they're invited
    const u=c.status==='lead'&&(c.teams||[]).flatMap(t=>t.users||[]).find(x=>x.main&&x.status==='draft'), k=l.contact||{};
    if(u){ const nm=k.n||'Main contact', s=nm.split(/\s+/), want={n:nm,firstName:k.n?s[0]:'',lastName:k.n?s.slice(1).join(' '):'',email:k.email||'',title:k.title||'',tel:k.phone||''};
      if(Object.keys(want).some(f=>(u[f]||'')!==want[f])){ Object.assign(u,want); const o=J('ms-cust-new',{seq:1040,items:[]}), i=(o.items||[]).findIndex(x=>x.id===c.id); if(i>=0){ o.items[i]=c; P('ms-cust-new',o); } } }
    return c; }
  function sync(L){ // new-company leads that were shared through cust-lead.js move to Proposal on their own
    let ch=false;
    L.forEach(l=>{ if(l.type==='new'&&!['lost','closed'].includes(l.stage)&&(!l.custId||(cust(l.custId)||{}).status==='lead')){ const had=l.custId; if(prospect(l)&&!had) ch=true; } }); L.forEach(l=>{ if(l.type==='new'&&l.custId&&window.MSLEAD&&MSLEAD.get(l.custId)){ const r=MSLEAD.get(l.custId);
      if(r.invitedAt&&(l.stage==='new'||l.stage==='contacted')){ l.stage='proposal'; l.repliedAt=l.repliedAt||r.invitedAt; if(!projs(l).some(p=>p.name===r.project)) l.projects=projs(l).concat({name:r.project,isNew:true,at:r.invitedAt,shared:true}); l.log.unshift({by:r.invitedBy||'',at:r.invitedAt,t:'Shared '+(r.project||'a project')+' and invited '+((r.admin||{}).n||'them')+' to sign up.',k:'proj'});
        // a next step about sharing / inviting is done once the invite has gone
        if(l.next&&/shar|invit/i.test(l.next.t||'')){ l.log.unshift({by:r.invitedBy||'',at:r.invitedAt,t:'Done: '+l.next.t+'.',k:'note'}); l.next=null; } ch=true; } } });
    // projects started from a lead exist in Projects too (made once; pid links them)
    L.forEach(l=>projs(l).forEach(p=>{ if(typeof p!=='object'||p.pid||!p.isNew||!window.DPROJ||!DPROJ.create) return; const c=l.custId?cust(l.custId):null;
      const pid=DPROJ.create({customer:c?c.name:l.company,client:(l.contact&&l.contact.n)||'',name:p.name,am:l.owner||me(),deadline:l.needBy?+new Date(l.needBy):undefined,lead:l.id}); if(pid){ p.pid=pid; if(!l.projects) l.projects=[p]; ch=true; } }));
    return ch; }
  // where Open › goes: Autumn Giveaways has its own page; any other project opens in Projects, filtered to it
  // Create project, filled in from the lead (what they need, message, value, needed by / ASAP / critical)
  const setupUrl=(l,n)=>'Merchsmith Create Project.html#lead='+encodeURIComponent(l.id)+'&proj='+encodeURIComponent(n||'');
  const projUrl=n=>/^autumn giveaways$/i.test(String(n||'').trim())?PROJ_PAGE:'Merchsmith Distributor Projects.html#q='+encodeURIComponent(n||'');
  function all(){ const o=db(); let ch=sync(o.items);
    // leads archived before Closed existed become Closed
    // erasure requests Merchsmith has carried out (erasure.js): keep the lead, clear the person's details
    try{ const E=(JSON.parse(localStorage.getItem('ms-erasure-v1')||'null')||{}).items||[];
      E.filter(e=>e.kind==='lead'&&e.status==='done').forEach(e=>{ const l=o.items.find(x=>x.id===e.ukey); if(l&&!l.erased){ l.erased=true; l.contact={n:'Erased person',email:''}; l.message='[Erased at the person’s request]'; l.website=l.website||''; (l.log||[]).forEach(x=>{ if(x.k==='email'||x.k==='reply') x.t='[Erased]'; }); l.log=[{at:e.doneAt,by:'Merchsmith',t:'Personal details erased at the person’s request.',k:'note'}].concat(l.log||[]); ch=true; } }); }catch(e){}
    o.items.forEach(l=>{ if(l.archived){ l.stage='closed'; l.closeReason=l.closeReason||'Archived'; l.closedAt=l.closedAt||l.archivedAt||new Date().toISOString(); delete l.archived; delete l.archivedAt; ch=true; } });
    if(ch) save(o); return o.items; }
  const lastAct=l=>Math.max(new Date(l.at).getTime(),...(l.log||[]).map(x=>new Date(x.at).getTime()||0));
  const projs=l=>l.projects&&l.projects.length?l.projects:(l.project?[l.project]:[]);
  const ITEM=[['idea','Ideas'],['quote','Quoting'],['proof','Proofs'],['ordered','Ready to order'],['prod','Ordered'],['delivered','Delivered']], DONEITEM=['ordered','prod','delivered'];
  function projStat(name,l){ let P=null; try{ const c=l.custId?cust(l.custId):null; P=(window.DPROJ?DPROJ.all():[]).find(p=>p.name===name&&(!c||p.customer===c.name)); }catch(e){}
    const it=P&&P.items||[]; return {found:!!P,total:it.length,done:it.filter(i=>DONEITEM.includes(i.st)).length,by:ITEM.map(([k,t])=>[t,it.filter(i=>i.st===k).length]).filter(x=>x[1]),items:it}; }
  function projChip(p,l){ const st=projStat(p.name,l), pc=st.total?Math.round(st.done/st.total*100):0;
    const tip=st.total?`<b>${esc(p.name)}</b><span>${st.done} of ${st.total} products complete</span>${st.by.map(([t,n])=>`<em><i>${n}</i>${esc(t)}</em>`).join('')}<small>Complete = ready to order, ordered or delivered.</small>`:`<b>${esc(p.name)}</b><span>No products added yet</span>`;
    return `<span class="lx-pj" tabindex="0" aria-label="${esc(p.name)}: ${st.total?st.done+' of '+st.total+' products complete':'no products yet'}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z"/></svg><span class="nm">${esc(p.name)}</span>${st.total?`<span class="pc"><span class="br"><i style="width:${pc}%"></i></span>${st.done}/${st.total}</span>`:'<span class="pc">0</span>'}<span class="lx-tip" role="tooltip">${tip}</span></span>`; }
  const staleProposal=l=>l.stage==='proposal'&&Date.now()-lastAct(l)>settings().quietDays*DAY;
  const chaseLate=l=>l.stage==='quiet'&&l.chaseDue&&new Date(l.chaseDue)<=Date.now();
  const get=id=>all().find(l=>l.id===id)||null;
  function upd(id,fn){ const o=db(), l=o.items.find(x=>x.id===id); if(!l) return null; fn(l); save(o); return l; }
  // reply clock for New leads: a quiet countdown until the reply target, then a red "Over Nh, no reply"
  const hrs=n=>n%24===0&&n>=48?(n/24)+' days':n+'h';
  function replyTag(l,panel){ if(l.stage!=='new'||l.repliedAt) return ''; const tgt=settings().replyHours, age=(Date.now()-new Date(l.at))/H;
    if(age>tgt) return `<span class="lx-tag late" title="Came in ${esc(fdt(l.at))}">Over ${hrs(tgt)}, no reply${panel?' · waiting '+(age<48?Math.floor(age)+'h':Math.floor(age/24)+' days'):''}</span>`;
    const left=tgt-age; return `<span class="lx-tag" title="Reply target ${hrs(tgt)}">Reply within ${left<1?Math.max(1,Math.round(left*60))+'m':Math.floor(left)+'h'}</span>`; }
  // the new customer's sign-up progress (cust-lead.js), worded so it isn't confused with the lead's own stage
  const SETUP={lead:'Not invited yet',invited:'Invited, not signed up',signed:'Signed up',details:'Details checked',active:'Ordering'};
  const setupLabel=id=>{ try{ return SETUP[MSLEAD.stage(id)]||MSLEAD.stageLabel(id); }catch(e){ return ''; } };
  const overdue=l=>l.stage==='new'&&!l.repliedAt&&(Date.now()-new Date(l.at))>settings().replyHours*H;
  const nextLate=l=>l.next&&l.next.due&&!DONE.includes(l.stage)&&new Date(l.next.due)<Date.now()-DAY/2;
  const mine=(l,m)=>l.owner===m||!l.owner;
  const live=()=>all().filter(l=>l.stage!=='closed');
  const needReply=m=>live().filter(l=>l.stage==='new'&&!l.repliedAt&&mine(l,m||me()));
  const isAdmin=()=>team().some(u=>u.n===me()&&/admin/i.test(u.role||''));
  // Nov 2026 (Merchsmith User Roles.html): nothing is deleted. Close keeps the record (archive); a person's
  // details are removed only through an erasure request (erasure.js), raised by an Admin.
  const canErase=()=>window.MSPEOPLE&&MSPEOPLE.can?MSPEOPLE.can('erasure'):isAdmin();
  // any Account Manager can pick up an unassigned lead; only an Admin assigns or reassigns
  const canNote=n=>!!n&&(n.by===me()||canAssign());   // the author, or an Admin, can edit or delete a note
  const canAssign=()=>window.MSPEOPLE&&MSPEOPLE.can?MSPEOPLE.can('assignLeads'):isAdmin();
  function log(l,t,k,by){ l.log=l.log||[]; l.log.unshift({by:by||me(),at:new Date().toISOString(),t,k:k||'note'}); }
  function notify(title,body,href){ try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'lead_new',title,body,href:href||PAGE}); }catch(e){} }

  function create(d){ const o=db(); o.seq=(o.seq||1000)+1; const l=Object.assign({id:'L-'+o.seq,at:new Date().toISOString(),stage:'new',owner:me(),source:'manual',log:[],next:null,project:null,value:0},d);
    if(!l.log.length) log(l,(d.source==='web'?'Enquiry received through the contact form on your website.':d.source==='email'?'Logged from an email'+(l.contact&&l.contact.n?' from '+l.contact.n:'')+'.':'Logged by '+me()+'.'),d.source==='web'?'in':d.source==='email'?'email':'note',d.source==='web'?'Website form':me());
    if(!l.auto&&l.log[0]&&new Date(l.at)<Date.now()-5*6e4) l.log[0].t+=' It came in '+fdt(l.at)+'.';
    o.items.unshift(l); save(o); return l; }
  // website contact form → lead (or added to the open lead from the same person)
  function fromWeb(f){ const email=String(f.email||'').trim(), c=custByEmail(email), o=db();
    const open=o.items.find(l=>!DONE.includes(l.stage)&&l.contact&&String(l.contact.email||'').toLowerCase()===email.toLowerCase());
    if(open){ open.message=(open.message?open.message+'\n\n— Follow-up '+fdt(Date.now())+' —\n':'')+(f.message||''); log(open,'Sent another enquiry through the website form.','in','Website form'); save(o); notify('Follow-up from '+(f.name||email),(f.company||'')+': '+String(f.message||'').slice(0,90),PAGE+'#lead='+open.id); return open; }
    const l=create({auto:true,type:c?'existing':'new',custId:c?c.id:'',company:c?c.name:(f.company||f.name||'Unknown company'),website:c?c.domain:(domainOf(email)&&!FREE.test(domainOf(email))?domainOf(email):''),
      contact:{n:f.name||'',email,phone:f.phone||''},source:'web',owner:route(c),subject:f.topic||'Website enquiry',message:f.message||''});
    if(settings().autoReply&&email){ upd(l.id,x=>log(x,'Automatic reply sent to '+email+': “'+settings().autoText.slice(0,80)+(settings().autoText.length>80?'…':'')+'”','email','Merchsmith')); }
    notify('New website enquiry from '+(f.name||email),(l.company)+': '+String(f.message||'').slice(0,90),PAGE+'#lead='+l.id); return l; }
  // an email in a customer's Activity timeline → lead
  function fromEmail(e,s){ const c=s&&s.key?cust(s.key):null, u=c&&people(c).find(p=>p.n===e.who);
    const l=create({type:c?'existing':'new',custId:c?c.id:'',company:c?c.name:(s&&s.name)||'',contact:{n:e.who,email:u?u.email:''},source:'email',owner:me(),
      subject:String(e.subj||'').replace(/^re:\s*/i,'')||'Email enquiry',message:e.body||'',at:e.at?iso(e.at):new Date().toISOString()});
    return l; }
  // Add customer → Save as lead
  function fromCustomer(c){ if(!c) return null; if(all().some(l=>l.custId===c.id&&!DONE.includes(l.stage))) return null; const m=people(c).find(u=>u.main)||people(c)[0]||{};
    return create({type:'new',custId:c.id,company:c.name,website:c.domain||'',contact:{n:m.n||'',email:m.email||'',title:m.title||''},source:'manual',subject:'New customer enquiry',message:''}); }

  /* ---------- styles ---------- */
  const css=`
  .lx-top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px;}
  .lx-top h1{font-family:var(--serif);font-weight:500;font-size:36px;margin:0;line-height:1;} .lx-top p{margin:8px 0 0;font-size:14px;color:var(--text-soft);max-width:66ch;}
  .lx-btn{font:inherit;font-size:13.5px;font-weight:700;border:0;border-radius:10px;padding:10px 15px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;display:inline-flex;align-items:center;gap:7px;text-decoration:none;white-space:nowrap;}
  .lx-btn.ghost{background:#fff;color:var(--periwinkle-deep);border:1.5px solid var(--line-soft);} .lx-btn.sm{padding:7px 11px;font-size:12.5px;border-radius:9px;} .lx-btn.warn{background:#fff;color:#b42318;border:1.5px solid #f3c1bc;}
  .lx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:18px;}
  .lx-kpi{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;cursor:pointer;text-align:left;font:inherit;color:inherit;}
  .lx-kpi:hover{border-color:var(--periwinkle);} .lx-kpi span{display:block;font-size:12.5px;color:var(--text-soft);font-weight:600;} .lx-kpi b{display:block;font-family:var(--serif);font-weight:500;font-size:28px;line-height:1.1;margin:4px 0 2px;} .lx-kpi small{font-size:12px;color:var(--muted);}
  .lx-kpi.hot{border-color:#f3c1bc;background:#fff8f7;} .lx-kpi.hot small{color:#b42318;font-weight:700;}
  .lx-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px;}
  .lx-seg{display:inline-flex;gap:2px;background:#fff;border:1.5px solid var(--line-soft);border-radius:11px;padding:3px;}
  .lx-seg button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 11px;border-radius:8px;cursor:pointer;white-space:nowrap;} .lx-seg button.on{background:var(--periwinkle-deep);color:#fff;}
  .lx-bar select,.lx-bar input{font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:10px;padding:8px 10px;background:#fff;color:var(--ink);} .lx-bar input{min-width:200px;flex:1;max-width:320px;}
  .lx-sp{flex:1;}
  .lx-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:12px;overflow-x:auto;padding-bottom:8px;align-items:start;}
  .lx-col{background:var(--paper-2,#eef0f3);border-radius:14px;padding:10px;min-height:200px;display:flex;flex-direction:column;gap:8px;transition:background .15s;}
  .lx-col.over{background:var(--tint-peri);outline:2px dashed var(--periwinkle);}
  .lx-ch{display:flex;align-items:baseline;gap:8px;padding:2px 4px 4px;} .lx-ch b{font-size:13px;font-weight:800;} .lx-ch span{font-size:12px;color:var(--muted);font-weight:700;} .lx-ch em{margin-left:auto;font-style:normal;font-size:12px;color:var(--ink-3);font-weight:700;}
  .lx-card{background:#fff;border:1px solid var(--line-soft);border-radius:12px;padding:11px 12px;cursor:pointer;display:flex;flex-direction:column;gap:6px;box-shadow:0 2px 6px rgba(40,44,80,.04);text-align:left;font:inherit;color:inherit;width:100%;}
  .lx-card:hover{border-color:var(--periwinkle);} .lx-card.drag{opacity:.5;} .lx-card.lx-before{box-shadow:0 -3px 0 0 var(--periwinkle-deep);} .lx-card.lx-after{box-shadow:0 3px 0 0 var(--periwinkle-deep);}
  .lx-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px;} @media(max-width:560px){.lx-cards{grid-template-columns:1fr;}}
  .lx-cc{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:13px 14px;display:flex;flex-direction:column;gap:9px;min-width:0;}
  .lx-cch{display:flex;gap:10px;align-items:center;min-width:0;} .lx-cch b{display:block;font-size:14.5px;line-height:1.25;} .lx-cch small{display:block;font-size:12px;color:var(--muted);} .lx-cch>div{min-width:0;}
  .lx-logo{width:40px;height:40px;border-radius:10px;background:var(--tint-peri);color:var(--periwinkle-deep);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none;overflow:hidden;} .lx-logo.round{border-radius:50%;background:var(--periwinkle);color:#fff;} .lx-logo img{width:100%;height:100%;object-fit:contain;padding:4px;background:#fff;}
  .lx-ccl{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--ink-2);min-width:0;} .lx-ccl a{color:var(--periwinkle-deep);font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .lx-cc>a.lx-btn{align-self:flex-start;}
  .lx-rate{display:flex;gap:5px;flex-wrap:wrap;} .lx-rate button{font:inherit;font-size:12px;font-weight:700;border:1.5px solid var(--line-soft);background:#fff;color:var(--ink-3);border-radius:999px;padding:4px 10px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;}
  .lx-rate button.on{background:var(--bg);color:var(--fg);border-color:var(--fg);} .lx-rate .fl-urgent.on{background:#fdecec;color:#b42318;border-color:#b42318;} .lx-rate .fl-spec.on{background:#f2f0fa;color:#5b3fa8;border-color:#5b3fa8;}
  .lx-flag{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;border-radius:999px;padding:2px 8px;} .lx-flag.u{background:#fdecec;color:#b42318;} .lx-flag.fs{background:#f2f0fa;color:#5b3fa8;}
  .lx-fi{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;flex:none;} .lx-fi.u{background:#fdecec;color:#d92d20;} .lx-fi.fs{background:#f2f0fa;color:#5b3fa8;}
  .lx-chs{display:grid;grid-template-columns:1fr 1fr;gap:8px;} .lx-ch1{display:flex;gap:9px;align-items:center;background:var(--paper);border-radius:10px;padding:9px 10px;} .lx-ch1 i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:12px;background:#fff;border:1.5px solid var(--line-soft);color:var(--muted);flex:none;}
  .lx-ch1.done i{background:var(--tint-green);color:var(--green-deep);border-color:transparent;} .lx-ch1.now i{border-color:var(--periwinkle-deep);color:var(--periwinkle-deep);} .lx-ch1 b{display:block;font-size:13px;} .lx-ch1 small{font-size:11.5px;color:var(--muted);}
  .lx-fpop{position:absolute;z-index:60;margin-top:6px;background:#fff;border:1px solid var(--line-soft);border-radius:14px;box-shadow:0 18px 44px rgba(20,22,45,.16);padding:14px;width:min(420px,calc(100vw - 32px));display:flex;flex-direction:column;gap:12px;}
  .lx-fpop h4{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);margin:0 0 6px;} .lx-fopts{display:flex;flex-wrap:wrap;gap:6px;}
  .lx-fopts label{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;font-weight:700;border:1.5px solid var(--line-soft);border-radius:999px;padding:5px 10px;cursor:pointer;} .lx-fopts label:has(input:checked){border-color:var(--periwinkle-deep);background:var(--tint-peri);color:var(--periwinkle-deep);} .lx-fopts input{margin:0;accent-color:var(--periwinkle-deep);}
  .lx-fbtn{position:relative;} @media(max-width:600px){.lx-fpop{position:fixed;left:16px;right:16px;top:90px;width:auto;max-height:75vh;overflow-y:auto;}} .lx-fbtn i{font-style:normal;background:var(--periwinkle-deep);color:#fff;border-radius:999px;font-size:11px;padding:1px 7px;margin-left:2px;}
  .lx-more{font:inherit;font-size:12px;font-weight:700;color:var(--periwinkle-deep);background:none;border:1.5px dashed var(--line);border-radius:10px;padding:7px;cursor:pointer;}
  .lx-chips{display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 12px;} .lx-chips button{font:inherit;font-size:12px;font-weight:700;border:0;background:var(--tint-peri);color:var(--periwinkle-deep);border-radius:999px;padding:4px 10px;cursor:pointer;}
  .lx-arch{background:#fbeccd;color:#6f4a10;border-radius:12px;padding:10px 12px;font-size:13px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;} .lx-arch b{flex:1;}
  .lx-danger{display:flex;gap:8px;flex-wrap:wrap;align-items:center;} .lx-ownro{display:flex;flex-direction:column;gap:2px;font-size:13.5px;font-weight:700;} .lx-ownro small{font-size:11.5px;font-weight:600;color:var(--muted);} .lx-ownro .lx-btn{align-self:flex-start;margin-top:2px;} .lx-danger .er-st{flex-basis:100%;} .lx-danger small{flex:1;font-size:12px;color:var(--muted);line-height:1.45;min-width:200px;} .lx-card.late{border-left:4px solid #d92d20;}
  .lx-card .t{display:flex;gap:8px;align-items:flex-start;} .lx-card .t b{font-size:13.5px;flex:1;line-height:1.3;} .lx-card .s{font-size:12.5px;color:var(--ink-2);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
  .lx-card .m{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--muted);} .lx-card .m .v{margin-left:auto;font-weight:800;color:var(--ink);}
  .lx-av{width:22px;height:22px;border-radius:50%;background:var(--periwinkle);color:#fff;display:inline-grid;place-items:center;font-size:9.5px;font-weight:800;flex:none;} .lx-av.none{background:#fff;color:var(--muted);border:1.5px dashed var(--line);}
  .lx-tag{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;border-radius:999px;padding:2px 8px;white-space:nowrap;background:var(--paper-2);color:var(--ink-3);}
  .lx-tag.new{background:#efe9fb;color:#5b3fa8;} .lx-tag.ex{background:#e3f1fb;color:#0a6aa1;} .lx-tag.late{background:#fdecec;color:#b42318;} .lx-tag.ok{background:var(--tint-green);color:var(--green-deep);} .lx-tag.warn{background:#fbeccd;color:#8a5a12;}
  .lx-empty{font-size:12.5px;color:var(--muted);text-align:center;padding:16px 6px;}
  .lx-tbl{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line-soft);border-radius:14px;overflow:hidden;font-size:13.5px;}
  .lx-tbl th{text-align:left;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);font-weight:700;padding:11px 14px;border-bottom:1px solid var(--line-soft);white-space:nowrap;}
  .lx-tbl td{padding:12px 14px;border-bottom:1px solid var(--paper-2);vertical-align:middle;} .lx-tbl tr[data-lxopen]{cursor:pointer;} .lx-tbl tr[data-lxopen]:hover td{background:var(--paper);} .lx-tbl small{display:block;color:var(--muted);font-size:11.5px;margin-top:2px;}
  .lx-wrap{overflow-x:auto;}
  .lx-pjs{display:flex;flex-wrap:wrap;gap:5px;} .lx-pjrow{display:flex;align-items:center;gap:10px;}
  .lx-pjlist{display:flex;flex-direction:column;} .lx-pjlist .lx-pjrow{padding:10px 0;border-top:1px solid var(--paper-2);} .lx-pjlist .lx-pjrow:first-child{border-top:0;padding-top:2px;} .lx-pjrow .sp{flex:1;} .lx-pjsec .lx-pj{font-size:12.5px;padding:5px 9px;} .lx-pjsec .lx-pj .nm{max-width:240px;} .lx-pjsec .lx-pj .br{width:40px;} .lx-pjrow a{font-size:12px;font-weight:700;color:var(--periwinkle-deep);} .lx-x.sm{font-size:18px;padding:0 4px;}
  .lx-pj{position:relative;display:inline-flex;align-items:center;gap:5px;max-width:100%;font-size:11.5px;font-weight:700;color:var(--ink-2);background:var(--tint-peri);border-radius:8px;padding:3px 7px;cursor:default;}
  .lx-pj .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:150px;} .lx-pj .pc{display:inline-flex;align-items:center;gap:4px;color:var(--periwinkle-deep);font-weight:800;}
  .lx-pj .br{width:28px;height:5px;border-radius:5px;background:#fff;overflow:hidden;display:inline-block;} .lx-pj .br i{display:block;height:100%;background:var(--periwinkle-deep);}
  .lx-tip{position:absolute;left:0;bottom:calc(100% + 6px);z-index:30;background:var(--ink,#23231f);color:#fff;border-radius:10px;padding:9px 11px;width:max-content;max-width:240px;font-size:12px;font-weight:600;line-height:1.4;display:none;flex-direction:column;gap:3px;box-shadow:0 10px 26px rgba(0,0,0,.25);white-space:normal;}
  .lx-tip b{font-size:12.5px;} .lx-tip span{opacity:.9;} .lx-tip em{font-style:normal;display:flex;gap:6px;opacity:.9;} .lx-tip em i{font-style:normal;font-weight:800;min-width:14px;} .lx-tip small{opacity:.65;font-size:11px;margin-top:2px;}
  .lx-tipf{position:fixed;left:0;top:0;bottom:auto;display:flex;pointer-events:none;z-index:2000;}
  .lx-sort{font:inherit;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);font-weight:700;background:none;border:0;padding:0;cursor:pointer;display:inline-flex;gap:4px;align-items:center;white-space:nowrap;} .lx-sort i{font-style:normal;font-size:9px;opacity:.6;} .lx-sort.on{color:var(--periwinkle-deep);} .lx-sort.on i{opacity:1;} .lx-sort:hover{color:var(--ink);}
  .lx-tbl th.lx-hcol,.lx-tbl td.lx-hcol{width:22px;padding-left:8px;padding-right:0;} .lx-grip{color:var(--line);cursor:grab;font-weight:800;letter-spacing:-2px;user-select:none;} tr[data-lxrow]:hover .lx-grip{color:var(--muted);}
  .lx-tbl tr.drag td{opacity:.45;} .lx-tbl tr.lx-before td{box-shadow:inset 0 3px 0 var(--periwinkle-deep);} .lx-tbl tr.lx-after td{box-shadow:inset 0 -3px 0 var(--periwinkle-deep);}
  .lx-tbl tr.lx-grp td{background:var(--paper-2);padding:9px 14px;font-size:13px;border-bottom:1px solid var(--line-soft);} .lx-tbl tr.lx-grp td>*{vertical-align:middle;} .lx-tbl tr.lx-grp span:not(.lx-av){margin-left:10px;font-size:12px;color:var(--muted);} .lx-tbl tr.lx-grp em{font-style:normal;color:#b42318;font-weight:700;}
  /* drawer */
  .lx-scrim{position:fixed;inset:0;background:rgba(22,24,28,.4);z-index:1200;opacity:0;pointer-events:none;transition:opacity .2s;} .lx-scrim.on{opacity:1;pointer-events:auto;}
  .lx-dr{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:var(--paper,#f7f7f9);z-index:1201;transform:translateX(100%);transition:transform .22s cubic-bezier(.2,.7,.3,1);display:flex;flex-direction:column;box-shadow:-20px 0 60px rgba(20,22,45,.18);}
  .lx-dr.on{transform:none;}
  .lx-dh{background:#fff;padding:18px 20px 14px;border-bottom:1px solid var(--line-soft);display:flex;flex-direction:column;gap:8px;}
  .lx-dh .r1{display:flex;gap:10px;align-items:flex-start;} .lx-dh h2{font-family:var(--serif);font-weight:500;font-size:24px;margin:0;flex:1;line-height:1.15;} .lx-dh small{font-size:12.5px;color:var(--muted);}
  .lx-x{border:0;background:none;font-size:26px;line-height:1;color:var(--muted);cursor:pointer;}
  .lx-db{padding:16px 20px 40px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;}
  .lx-sec{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;}
  .lx-sec h3{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);margin:0;display:flex;align-items:center;gap:8px;} .lx-sec h3 a{margin-left:auto;text-transform:none;letter-spacing:0;font-size:12.5px;color:var(--periwinkle-deep);}
  .lx-msg{font-size:13.5px;line-height:1.6;color:var(--ink-2);white-space:pre-wrap;background:var(--paper);border-radius:10px;padding:11px 13px;}
  .lx-kv{display:grid;grid-template-columns:120px minmax(0,1fr);gap:8px 12px;font-size:13px;align-items:center;} .lx-kv>span{color:var(--muted);}
  .lx-kv input,.lx-kv select,.lx-f input,.lx-f select,.lx-f textarea{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 9px;background:#fff;color:var(--ink);min-width:0;width:100%;}
  .lx-acts{display:flex;gap:8px;flex-wrap:wrap;}
  .lx-nl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;} .lx-nl li{background:#fffbea;border:1px solid #f3e6b3;border-radius:10px;padding:9px 12px;font-size:13.5px;line-height:1.5;} .lx-nl li div{white-space:pre-wrap;} .lx-nl small{display:block;margin-top:4px;font-size:11.5px;color:var(--muted);}
  .lx-log{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;} .lx-log li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px;padding:8px 0;border-top:1px solid var(--paper-2);font-size:13px;line-height:1.45;} .lx-log li:first-child{border-top:0;}
  .lx-log i{width:8px;height:8px;border-radius:50%;background:var(--periwinkle);margin:6px 0 0 5px;} .lx-log li.k-won i{background:#12b76a;} .lx-log li.k-lost i{background:#d92d20;} .lx-log li.k-email i,.lx-log li.k-in i{background:#0a84c6;} .lx-log small{display:block;color:var(--muted);font-size:11.5px;}
  .lx-onb{display:flex;gap:5px;} .lx-onb span{flex:1;height:5px;border-radius:5px;background:var(--line-soft);} .lx-onb span.on{background:var(--periwinkle-deep);}
  .lx-note{font-size:12.5px;color:var(--ink-2);background:var(--tint-peri);border-radius:10px;padding:9px 11px;line-height:1.5;}
  .lx-hint{font-size:12.5px;background:#fbeccd;color:#6f4a10;border-radius:10px;padding:9px 11px;line-height:1.5;} .lx-hint button{font:inherit;font-weight:800;color:#6f4a10;background:none;border:0;text-decoration:underline;cursor:pointer;padding:0;}
  /* modal */
  .lx-ms{position:fixed;inset:0;background:rgba(22,24,28,.5);display:grid;place-items:start center;z-index:1400;overflow-y:auto;padding:5vh 16px;}
  .lx-m{background:var(--paper,#f7f7f9);width:min(640px,100%);border-radius:18px;box-shadow:0 30px 80px rgba(20,22,45,.35);overflow:hidden;}
  .lx-mh{display:flex;align-items:flex-start;gap:12px;padding:18px 22px 8px;} .lx-mh h3{font-family:var(--serif);font-weight:500;font-size:23px;margin:0;flex:1;} .lx-mh small{display:block;font-family:var(--sans);font-size:12.5px;color:var(--muted);margin-top:3px;}
  .lx-mb{padding:8px 22px 18px;display:flex;flex-direction:column;gap:12px;max-height:70vh;overflow-y:auto;}
  .lx-mf{display:flex;gap:10px;justify-content:flex-end;align-items:center;padding:13px 22px;border-top:1px solid var(--line-soft);background:#fff;flex-wrap:wrap;} .lx-mf .sp{flex:1;font-size:12px;color:var(--muted);}
  .lx-f{display:flex;flex-direction:column;gap:5px;min-width:0;} .lx-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .lx-f small{font-size:11.5px;color:var(--muted);} .lx-f textarea{resize:vertical;min-height:90px;line-height:1.5;}
  .lx-nact{margin-left:6px;} .lx-nact button{font:inherit;font-size:12px;font-weight:700;color:var(--periwinkle-deep);background:none;border:0;padding:0 4px;cursor:pointer;} .lx-nact button:hover{text-decoration:underline;}
  .lx-nl li.ed textarea{width:100%;font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:8px 10px;margin-bottom:6px;background:#fff;} .lx-nl li.del{background:#fdecec;border-color:#f5c2c0;}
  .lx-callpv{background:var(--paper,#f6f6fa);border-radius:10px;padding:9px 12px;font-size:13px;line-height:1.5;} .lx-callpv p{margin:2px 0 4px;} .lx-callpv small{color:var(--muted);font-size:12px;}
  .lx-cl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;} .lx-cl li{border:1px solid var(--line-soft);border-radius:10px;padding:10px 12px;font-size:13.5px;line-height:1.5;}
  .lx-clh{display:flex;align-items:center;gap:10px;} .lx-clh span{margin-left:auto;font-size:12px;color:var(--muted);} .lx-cl p{margin:6px 0 0;} .lx-cln{color:var(--ink-2);font-style:italic;}
  .lx-clf{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:12.5px;} .lx-clf small{color:var(--muted);} .lx-clf a{font-weight:700;}
  .lx-clf details{flex-basis:100%;} .lx-clf summary{cursor:pointer;font-weight:700;color:var(--periwinkle-deep);} .lx-tr{max-height:220px;overflow:auto;background:var(--paper,#f6f6fa);border-radius:8px;padding:8px 10px;margin-top:6px;display:flex;flex-direction:column;gap:5px;}
  .lx-need{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;} .lx-need input[type=date]{max-width:170px;} .lx-need input[type=date]:disabled{opacity:.45;}
  .lx-nchk{display:inline-flex!important;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--ink);cursor:pointer;white-space:nowrap;} .lx-need .lx-nchk input{width:16px;height:16px;padding:0;margin:0;flex:none;accent-color:var(--periwinkle-deep);} .lx-nchk.off{opacity:.45;cursor:default;}
  .lx-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;} .lx-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;} @media(max-width:560px){.lx-g2,.lx-g3{grid-template-columns:1fr;} .lx-kv{grid-template-columns:1fr;gap:3px;} .lx-kv>span{margin-top:6px;}}
  .lx-err{color:#b42318;font-size:12.5px;font-weight:700;min-height:1em;}
  .lx-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%);background:var(--ink,#23231f);color:#fff;font:600 13.5px var(--sans);padding:12px 20px;border-radius:12px;z-index:1900;display:flex;gap:12px;align-items:center;} .lx-toast a{color:#fff;font-weight:800;}
  .lx-csec .lx-li{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--paper-2);font-size:13px;text-decoration:none;color:inherit;} .lx-csec .lx-li:first-of-type{border-top:0;} .lx-csec .lx-li b{flex:1;font-weight:600;} .lx-csec .lx-li:hover b{color:var(--periwinkle-deep);}
  @media(max-width:700px){.lx-top h1{font-size:30px;} .lx-bar input{max-width:none;min-width:0;}}
  `;
  function style(){ if(document.getElementById('lx-css')) return; const s=document.createElement('style'); s.id='lx-css'; s.textContent=css; (document.head||document.documentElement).appendChild(s);
    // project status tooltip: drawn at page level so the board's scrolling columns don't clip it
    let tip=null; const show=pj=>{ const src=pj.querySelector('.lx-tip'); if(!src) return; if(!tip){ tip=document.createElement('div'); tip.className='lx-tip lx-tipf'; tip.setAttribute('role','tooltip'); document.body.appendChild(tip); }
        tip.innerHTML=src.innerHTML; tip.style.display='flex'; const r=pj.getBoundingClientRect(), w=tip.offsetWidth, h=tip.offsetHeight; let x=Math.min(Math.max(8,r.left),innerWidth-w-8), y=r.top-h-6; if(y<8) y=r.bottom+6; tip.style.left=x+'px'; tip.style.top=y+'px'; };
    const hide=()=>{ if(tip) tip.style.display='none'; };
    document.addEventListener('mouseover',e=>{ const pj=e.target.closest&&e.target.closest('.lx-pj'); pj?show(pj):hide(); });
    document.addEventListener('focusin',e=>{ const pj=e.target.closest&&e.target.closest('.lx-pj'); pj?show(pj):hide(); });
    document.addEventListener('scroll',hide,true); }
  function toast(m,link){ style(); const t=document.createElement('div'); t.className='lx-toast'; t.innerHTML=esc(m)+(link?` <a href="${esc(link[1])}">${esc(link[0])}</a>`:''); document.body.appendChild(t); setTimeout(()=>t.remove(),3600); }
  function modal(title,sub,body,foot){ style(); const w=document.createElement('div'); w.className='lx-ms';
    w.innerHTML=`<div class="lx-m" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="lx-mh"><h3>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h3><button class="lx-x" data-lxmx aria-label="Close">×</button></div><div class="lx-mb">${body}</div><div class="lx-mf">${foot||''}</div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelectorAll('[data-lxmx]').forEach(b=>b.onclick=close); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
    const f=w.querySelector('input,select,textarea'); if(f) setTimeout(()=>f.focus(),30); return {w,close,q:s=>w.querySelector(s),qa:s=>[...w.querySelectorAll(s)]}; }
  const ownerOpts=(sel,blank)=>(blank?`<option value=""${!sel?' selected':''}>Unassigned</option>`:'')+team().map(u=>`<option${u.n===sel?' selected':''}>${esc(u.n)}</option>`).join('');
  const av=n=>n?`<span class="lx-av" title="${esc(n)}">${esc(ini(n))}</span>`:'<span class="lx-av none" title="Unassigned">?</span>';
  const typeTag=l=>l.type==='new'?'<span class="lx-tag new">New company</span>':'<span class="lx-tag ex">Customer</span>';

  /* ---------- + New lead (quick add) ---------- */
  // edit=true: the same form, filled in from an existing lead (pre = the lead); every change is written to its history
  function quickAdd(pre,onDone,edit){ pre=JSON.parse(JSON.stringify(pre||{})); style(); const lockNew=edit&&pre.type==='new'&&pre.custId&&cust(pre.custId); if(pre.custId&&!cust(pre.custId)) pre.custId='';
    let type=edit?(pre.type==='existing'&&pre.custId?'existing':'new'):(pre.custId?'existing':(pre.type||'new'));
    const CL=customers();
    const M=modal(edit?'Edit lead':'Log a lead',edit?pre.id+' · changes are recorded in the lead’s history':'Get it down quickly so it isn’t missed. You can fill in the rest later.',`
      ${lockNew?`<p class="lx-note" style="margin:0">${esc(pre.company)} has been added to Organisations, so their company details are edited there. You can still change the contact and the enquiry here.</p>`:''}
      <div class="lx-seg" role="group" aria-label="Who is it from?" style="align-self:flex-start"${lockNew?' hidden':''}>${[['new','New company'],['existing','Existing customer']].map(([k,l])=>`<button type="button" data-lxtype="${k}" class="${type===k?'on':''}">${l}</button>`).join('')}</div>
      <div data-lxwho></div>
      <label class="lx-f" style="max-width:260px"><span>Received</span><input type="datetime-local" data-lxwhen value="${esc(localDT(edit?pre.at:Date.now()))}" max="${esc(localDT(Date.now()+5*6e4))}"${edit&&autoTime(pre)?' readonly title="Arrived through the website form: the time can’t be changed"':''}><small>${edit&&autoTime(pre)?'Arrived through the website form, so this is the exact time.':'Change it if you’re logging a call or email from earlier.'}</small></label>
      <label class="lx-f"><span>What do they need?</span><input data-lxsubj value="${esc(pre.subject||'')}" placeholder="e.g. Christmas gifts for 120 staff"></label>
      <label class="lx-f"><span>Their message or your notes</span><textarea data-lxmsg rows="5" placeholder="Paste the email, or note what was said on the call">${esc(pre.message||'')}</textarea></label>
      ${edit?`<label class="lx-f" style="max-width:240px"><span>Came in by</span><select data-lxsrc>${SOURCES.map(([k,l])=>`<option value="${k}"${(pre.source||'email')===k?' selected':''}>${l}</option>`).join('')}</select></label>`:`<div class="lx-g3"><label class="lx-f"><span>Came in by</span><select data-lxsrc>${SOURCES.map(([k,l])=>`<option value="${k}"${(pre.source||'email')===k?' selected':''}>${l}</option>`).join('')}</select></label>
        <label class="lx-f"><span>Rough value</span><input data-lxval inputmode="numeric" placeholder="£" value="${esc(pre.value||'')}"></label>
        <div class="lx-f"><span>Needed by</span>${needHTML(pre,'lxneed')}</div></div>
      <div class="lx-g2"><label class="lx-f"><span>Owner</span><select data-lxowner>${ownerOpts(pre.owner===undefined?me():pre.owner,true)}</select></label>
        <label class="lx-f"><span>Next step</span><input data-lxnext placeholder="e.g. Reply with ideas" value="Reply"></label></div>
      <div class="lx-g2"><label class="lx-f"><span>Approx. products</span><input type="number" min="0" data-lxprod placeholder="e.g. 4"></label>
        <div class="lx-f"><span>Rating</span><div class="lx-rate">${RATINGS.map(([k,t,fg,bg])=>`<button type="button" data-lxqr="${k}" style="--fg:${fg};--bg:${bg}">${t}</button>`).join('')}</div></div></div>
      <div class="lx-rate">${[['urgent','Very urgent'],['spec','Speculative']].map(([k,t])=>`<button type="button" data-lxqf="${k}" class="fl-${k}">${flagIc(k)} ${t}</button>`).join('')}</div>`}
      <p class="lx-err" data-lxerr></p>`,
      `<span class="sp">${edit?'Stage, owner, value, dates and next step are changed in the lead panel.':'Logged leads appear in Leads › New until someone replies.'}</span><button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-lxsave>${edit?'Save changes':'Log lead'}</button>`);
    const who=M.q('[data-lxwho]');
    const drawWho=()=>{ M.qa('[data-lxtype]').forEach(b=>b.classList.toggle('on',b.dataset.lxtype===type));
      if(type==='existing'){ const cid=pre.custId||'';
        who.innerHTML=`<div class="lx-g2"><label class="lx-f"><span>Customer</span><select data-lxcust><option value="">Choose a customer</option>${CL.map(c=>`<option value="${esc(c.id)}"${c.id===cid?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="lx-f"><span>Contact</span><select data-lxcon></select></label></div>
          <div class="lx-g3" data-lxother hidden><label class="lx-f"><span>Contact name</span><input data-lxon value="${esc((pre.contact||{}).n||'')}"></label><label class="lx-f"><span>Email</span><input data-lxoe type="email" value="${esc((pre.contact||{}).email||'')}"></label><label class="lx-f"><span>Phone</span><input data-lxop value="${esc((pre.contact||{}).phone||'')}"></label></div>`;
        const cs=M.q('[data-lxcust]'), cn=M.q('[data-lxcon]'), oth=M.q('[data-lxother]');
        const fill=()=>{ const c=cust(cs.value), L=c?people(c).filter(u=>u.status!=='deactivated'):[], pc=pre.contact||{}, hit=L.find(u=>u.n===pc.n||(pc.email&&u.email===pc.email));
          cn.innerHTML=L.map(u=>`<option value="${esc(u.email||u.n)}"${hit===u?' selected':''}>${esc(u.n)}${u.title?' · '+esc(u.title):''}</option>`).join('')+`<option value=""${pc.n&&!hit?' selected':''}>Someone else</option>`; oth.hidden=cn.value!==''; };
        cs.onchange=fill; cn.onchange=()=>{ oth.hidden=cn.value!==''; }; fill(); }
      else { const c=pre.contact||{};
        who.innerHTML=`<div class="lx-g2"><label class="lx-f"><span>Company</span><input data-lxco value="${esc(pre.company||'')}"${lockNew?' readonly':''}></label><label class="lx-f"><span>Website</span><input data-lxweb value="${esc(pre.website||'')}" placeholder="company.com"${lockNew?' readonly':''}></label></div>
          <div class="lx-g3"><label class="lx-f"><span>Contact name</span><input data-lxcn value="${esc(c.n||'')}"></label><label class="lx-f"><span>Email</span><input data-lxce type="email" value="${esc(c.email||'')}"></label><label class="lx-f"><span>Phone</span><input data-lxcp value="${esc(c.phone||'')}"></label></div>
          <div data-lxdup></div>`;
        const ce=M.q('[data-lxce]'), web=M.q('[data-lxweb]'), dup=M.q('[data-lxdup]');
        const chk=()=>{ const m=custByEmail(ce.value)||(web.value?customers().find(x=>String(x.domain||'').toLowerCase()===web.value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/.*$/,'')):null);
          const R0=!m&&window.MSCUSTADD&&MSCUSTADD.check?MSCUSTADD.check({name:M.q('[data-lxco]').value,domain:web.value,emails:ce.value?[ce.value]:[]}):null, sim=R0&&R0.orgs[0];
          dup.innerHTML=m?`<div class="lx-hint">This looks like <b>${esc(m.name)}</b>, an existing customer. <button type="button" data-lxuse="${esc(m.id)}">Log it against ${esc(m.name)}</button></div>`
            :sim?`<div class="lx-hint">${sim.level==='exact'?'This may be':'Similar to'} <b>${esc(sim.c.name)}</b> (${esc(sim.why)}). <button type="button" data-lxuse="${esc(sim.c.id)}">Log it against ${esc(sim.c.name)}</button></div>`
            :R0&&R0.people[0]?`<div class="lx-hint">${esc(R0.people[0].text)}.</div>`:'';
          const u=dup.querySelector('[data-lxuse]'); if(u) u.onclick=()=>{ pre.custId=u.dataset.lxuse; pre.contact={n:M.q('[data-lxcn]').value}; type='existing'; drawWho(); }; };
        ce.oninput=chk; web.oninput=chk; const co0=M.q('[data-lxco]'); if(co0) co0.addEventListener('input',chk); if(!lockNew) chk(); } };
    M.qa('[data-lxtype]').forEach(b=>b.onclick=()=>{ type=b.dataset.lxtype; drawWho(); }); drawWho();
    let qRate='', qFl={}; M.qa('[data-lxqr]').forEach(b=>b.onclick=()=>{ qRate=qRate===b.dataset.lxqr?'':b.dataset.lxqr; M.qa('[data-lxqr]').forEach(x=>x.classList.toggle('on',x.dataset.lxqr===qRate)); });
    M.qa('[data-lxqf]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxqf; qFl[k]=!qFl[k]; b.classList.toggle('on',qFl[k]); });
    if(M.q('[data-lxval]')) M.q('[data-lxval]').oninput=e=>{ const v=e.target.value.replace(/\D/g,''); e.target.value=v?'£'+(+v).toLocaleString('en-GB'):''; };
    const needVal=needWire(M.w,'lxneed');
    M.q('[data-lxsave]').onclick=()=>{ const err=M.q('[data-lxerr]'), subj=M.q('[data-lxsubj]').value.trim(), msg=M.q('[data-lxmsg]').value.trim();
      const wv=M.q('[data-lxwhen]').value, wt=wv?new Date(wv).getTime():NaN; if(!wv||isNaN(wt)) return err.textContent='Add when it came in.'; if(wt>Date.now()+5*6e4) return err.textContent='The received time can’t be in the future.';
      let d={type,source:M.q('[data-lxsrc]').value,subject:subj||'Enquiry',message:msg};
      if(!(edit&&autoTime(pre))&&(!edit||localDT(pre.at)!==wv)) d.at=iso(wt);
      if(!edit){ d.rating=qRate; d.urgent=!!qFl.urgent; d.spec=!!qFl.spec; d.products=parseInt((M.q('[data-lxprod]')||{}).value,10)||0; d.owner=M.q('[data-lxowner]').value; d.value=+M.q('[data-lxval]').value.replace(/\D/g,'')||0; Object.assign(d,needVal()); }
      if(type==='existing'){ const c=cust(M.q('[data-lxcust]').value); if(!c) return err.textContent='Choose the customer.'; const cv=M.q('[data-lxcon]').value, u=people(c).find(x=>(x.email||x.n)===cv);
        const on=(M.q('[data-lxon]')||{}).value||'', oe=((M.q('[data-lxoe]')||{}).value||'').trim(); if(!u&&oe&&!EMAIL.test(oe)) return err.textContent='That email address doesn’t look right.';
        Object.assign(d,{custId:c.id,company:c.name,contact:u?{n:u.n,email:u.email||'',title:u.title||'',phone:u.tel||''}:{n:on.trim(),email:oe,phone:((M.q('[data-lxop]')||{}).value||'').trim()}}); }
      else { const co=M.q('[data-lxco]').value.trim(), cn=M.q('[data-lxcn]').value.trim(), ce=M.q('[data-lxce]').value.trim();
        if(!co&&!cn) return err.textContent='Add the company or the person’s name.'; if(ce&&!EMAIL.test(ce)) return err.textContent='That email address doesn’t look right.';
        Object.assign(d,{custId:lockNew?pre.custId:'',company:co||cn,website:M.q('[data-lxweb]').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,''),contact:{n:cn,email:ce,phone:M.q('[data-lxcp]').value.trim()}}); }
      if(!subj&&!msg) return err.textContent='Say briefly what they need.';
      if(edit){ const old=get(pre.id), ch=[], cmp=(a,b)=>String(a||'')!==String(b||'');
        if(old.type!==d.type) ch.push(d.type==='existing'?'now an existing customer':'now a new company'); if(cmp(old.company,d.company)) ch.push('company'); if(cmp(old.website,d.website)) ch.push('website');
        const oc=old.contact||{}, nc=d.contact||{}; if(cmp(oc.n,nc.n)) ch.push('contact'); if(cmp(oc.email,nc.email)) ch.push('email'); if(cmp(oc.phone,nc.phone)) ch.push('phone');
        if(cmp(old.subject,d.subject)) ch.push('what they need'); if(cmp(old.message,d.message)) ch.push('enquiry text'); if(cmp(old.source,d.source)) ch.push('source'); if(d.at&&d.at!==old.at) ch.push('received time (was '+fdt(old.at)+')');
        if(!ch.length){ M.close(); return toast('No changes'); }
        const l=upd(pre.id,x=>{ const keepTitle=x.contact&&x.contact.n===d.contact.n&&!d.contact.title?x.contact.title:d.contact.title; Object.assign(x,d,{contact:Object.assign({},d.contact,{title:keepTitle||''})}); if(d.type==='new'&&!lockNew) x.custId=''; log(x,'Edited: '+ch.join(', ')+'.','note'); });
        M.close(); onDone?onDone(l):toast('Lead updated'); return; }
      const nx=M.q('[data-lxnext]').value.trim(); if(nx) d.next={t:nx,due:iso(Date.now()+DAY)};
      const l=create(d); if(d.owner&&d.owner!==me()) notify('Lead assigned to you: '+l.company,me()+' logged “'+l.subject+'” for you.',PAGE+'#lead='+l.id);
      M.close(); onDone?onDone(l):toast('Lead logged',['Open lead',PAGE+'#lead='+l.id]); }; }

  /* ---------- moves ---------- */
  function lostAsk(id,done){ const s=settings(); const M=modal('Mark as lost','Recording why helps you spot patterns.',`
      <label class="lx-f"><span>Why was it lost?</span><select data-lxr>${s.lostReasons.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>
      <label class="lx-f"><span>Note (optional)</span><input data-lxrn placeholder="e.g. Went with a cheaper online supplier"></label>`,`<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn warn" data-lxok>Mark as lost</button>`);
    M.q('[data-lxok]').onclick=()=>{ const r=M.q('[data-lxr]').value, n=M.q('[data-lxrn]').value.trim(); upd(id,l=>{ l.stage='lost'; l.lostReason=r; l.closedAt=new Date().toISOString(); log(l,'Marked as lost: '+r+(n?'. '+n:'.'),'lost'); }); M.close(); done&&done(); }; }
  function wonAsk(id,done){ const l=get(id); const M=modal('Mark as won',l.company,`<p style="margin:0;font-size:14px;line-height:1.55">Great news. ${l.type==='new'&&!l.custId?'They aren’t set up as a customer yet. Use <b>Share project &amp; invite</b> so they can sign up and order.':'This closes the lead. The work carries on in '+(projs(l).length?projs(l).map(p=>'<b>'+esc(p.name)+'</b>').join(', '):'their project')+'.'}</p>
      <label class="lx-f"><span>Order value (optional)</span><input data-lxwv inputmode="numeric" value="${l.value?'£'+Math.round(l.value).toLocaleString('en-GB'):''}"></label>`,`<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-lxok>Mark as won</button>`);
    M.q('[data-lxok]').onclick=()=>{ const v=+M.q('[data-lxwv]').value.replace(/\D/g,''); upd(id,x=>{ x.stage='won'; x.wonAt=x.closedAt=new Date().toISOString(); if(v) x.value=v; log(x,'Marked as won'+(v?' ('+gbp(v)+')':'')+'.','won'); }); M.close(); done&&done(); }; }
  function closeAsk(id,done){ const s=settings(); const M=modal('Close this lead','For enquiries that aren’t real work: spam, duplicates, tests, or cancelled before anything happened.',`
      <label class="lx-f"><span>Why?</span><select data-lxcr>${s.closeReasons.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>
      <label class="lx-f"><span>Note (optional)</span><input data-lxcn2 placeholder="e.g. Same enquiry as L-1012"></label>
      <p class="lx-note" style="margin:0">Closed leads leave the board and the figures (so they don’t count as lost), but keep their history. Find them in List › Closed, and reopen them any time.</p>`,`<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-lxok>Close lead</button>`);
    M.q('[data-lxok]').onclick=()=>{ const r=M.q('[data-lxcr]').value, n=M.q('[data-lxcn2]').value.trim(); upd(id,l=>{ l.stage='closed'; l.closeReason=r; l.closedAt=new Date().toISOString(); log(l,'Closed: '+r+(n?'. '+n:'.'),'lost'); }); M.close(); done&&done(); }; }
  // Gone quiet: chase 1 (default 24h after going quiet), chase 2 (default 5 days after going quiet), then suggest Lost. Dates can be changed per lead.
  function chased(id){ upd(id,l=>{ l.chases=(l.chases||0)+1; const s=settings(), q0=new Date(l.quietAt||Date.now()).getTime();
    l.chaseDue=l.chases===1?iso(Math.max(q0+s.chase2Days*DAY,Date.now()+DAY)):null; log(l,'Chase '+l.chases+' done. No reply yet.','call'); }); }
  const chaseLabel=l=>(l.chases||0)>=2?'':'Chase '+((l.chases||0)+1);
  function move(id,stage,done){ const l=get(id); if(!l||l.stage===stage) return;
    if(stage==='lost') return lostAsk(id,done); if(stage==='won') return wonAsk(id,done); if(stage==='closed') return closeAsk(id,done);
    upd(id,x=>{ const was=x.stage; x.stage=stage; if(stage!=='new'&&!x.repliedAt) x.repliedAt=new Date().toISOString(); if(DONE.includes(was)){ x.closedAt=null; x.lostReason=''; x.closeReason=''; } if(stage==='quiet'){ x.quietFrom=was; x.quietAt=new Date().toISOString(); x.chases=0; x.chaseDue=iso(Date.now()+settings().chase1Hours*H); } log(x,'Moved from '+SL(was)+' to '+SL(stage)+'.','stage'); }); done&&done(); }

  /* ---------- existing customer: add to a project ---------- */
  function projectsFor(c){ try{ return (window.DPROJ?DPROJ.all():[]).filter(p=>p.customer===c.name&&!p.closed); }catch(e){ return []; } }
  function addToProject(id,done){ const l=get(id), c=cust(l.custId); const PL=c?projectsFor(c):[]; let mode=PL.length?'existing':'new';
    const NEWCO=l.type!=='existing';
    const M=modal(NEWCO?'Start a project':'Add to a project',l.company+' · '+l.subject,`${NEWCO&&!PL.length?'':`<div class="lx-seg" style="align-self:flex-start">${[['existing','An existing project'],['new','A new project']].map(([k,t])=>`<button type="button" data-lxpm="${k}" class="${mode===k?'on':''}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div>`}<div data-lxpb></div>
      <p class="lx-note" style="margin:0">${NEWCO?'Build it up with product ideas before you invite them. It stays a draft that only Mojo can see; Share project &amp; invite then shares it with them, ready for when they sign up.':'The enquiry is copied into the project so the whole team sees it, and the lead moves to Project Created.'}</p>`,
      `<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-lxok>${NEWCO?'Start project':'Add to project'}</button>`);
    // both options always switch; with no open projects, "An existing project" says so instead of doing nothing
    const draw=()=>{ M.qa('[data-lxpm]').forEach(b=>{ b.classList.toggle('on',b.dataset.lxpm===mode); b.setAttribute('aria-pressed',b.dataset.lxpm===mode); });
      const ok=M.q('[data-lxok]'); if(ok) ok.disabled=mode==='existing'&&!PL.length;
      M.q('[data-lxpb]').innerHTML=mode==='existing'&&!PL.length?`<p class="lx-note" style="margin:0">${esc(l.company)} has no open projects yet. Start a new one instead.</p>`:mode==='existing'?`<label class="lx-f"><span>Project</span><select data-lxp>${PL.map(p=>`<option>${esc(p.name)}</option>`).join('')}</select></label>`
        :`<label class="lx-f"><span>Project name</span><input data-lxpn value="${esc(l.subject)}"></label>`; };
    M.qa('[data-lxpm]').forEach(b=>b.onclick=()=>{ mode=b.dataset.lxpm; draw(); }); draw();
    M.q('[data-lxok]').onclick=()=>{ if(mode==='existing'&&!PL.length) return; const name=mode==='existing'?M.q('[data-lxp]').value:M.q('[data-lxpn]').value.trim(); if(!name) return;
      if(projs(get(id)).some(p=>String(p.name).toLowerCase()===name.toLowerCase())){ M.close(); return toast('Already added to '+name,['Open project',projUrl(name)]); }
      let pid=''; if(mode==='new'&&window.DPROJ&&DPROJ.create){ pid=DPROJ.create({customer:c?c.name:l.company,client:(l.contact&&l.contact.n)||'',name,am:l.owner||me(),deadline:l.needBy?+new Date(l.needBy):undefined,lead:l.id})||''; }
      else if(mode==='existing'){ const ex=PL.find(p=>p.name===name); pid=ex?ex.id:''; }
      upd(id,x=>{ const now=new Date().toISOString(); if(!projs(x).some(p=>p.name===name)) x.projects=projs(x).concat({name,isNew:mode==='new',at:now,pid}); delete x.project; if(['new','contacted'].includes(x.stage)) x.stage='proposal'; if(!x.repliedAt) x.repliedAt=now; log(x,(mode==='new'?'Added to a new project: ':'Added to the project: ')+name+'.','proj'); });
      M.close(); toast((mode==='new'?'Project created: ':'Added to ')+name,mode==='new'?['Set up project',setupUrl(get(id),name)]:['Open project',projUrl(name)]); done&&done(); }; }

  /* ---------- existing customer: send a project link (they sign in on the Welcome back page) ---------- */
  const WB_PAGE='Merchsmith Customer Welcome Back.html';
  function welcomeBack(id,done){ const l=get(id), c=l&&cust(l.custId); if(!c) return toast('Link this lead to a customer first');
    const L=people(c).filter(u=>u.status!=='deactivated'), pc=l.contact||{}, hit=L.find(u=>pc.email&&String(u.email||'').toLowerCase()===String(pc.email).toLowerCase())||L.find(u=>pc.n&&u.n===pc.n);
    const P=projs(l); if(!P.length) return toast('Add it to a project first');
    let to=hit||L.find(u=>u.status==='active')||L[0]||{}, custom=false;
    const W=window.MSWELCOME, msgDef=(u,p)=>W&&W.cwel?W.fillT(W.cwel().body,W.tvars(c,u,l.owner||me(),p)):`Hi ${first(u.n)||'there'},\n\nThanks for getting in touch. I’ve added your request to ${p}. Have a look at the ideas, comment on anything you like, and we can take it from there.\n\n${first(l.owner||me())}`;
    const M=modal('Send project link','For someone who already has a login: they sign in and go straight to the project.',`
      ${pc.n&&!hit?`<div class="lx-hint"><b>${esc(pc.n)}</b> isn’t on ${esc(c.name)}’s account yet, so they can’t sign in. Add them in <a href="Merchsmith Organisations.html#tab=customers">Organisations › ${esc(c.name)} › People</a> (they get a full invitation), or send the link to someone who is.</div>`:''}
      <label class="lx-f"><span>Send to</span><select data-wbto>${L.map(u=>`<option value="${esc(u.email||u.n)}"${u===to?' selected':''}>${esc(u.n)}${u.title?' · '+esc(u.title):''}${u.status==='active'?'':' · '+(u.status==='invited'?'invited, not joined yet':'no login yet')}</option>`).join('')}</select></label>
      <div data-wbnote></div>
      <label class="lx-f"><span>Project</span><select data-wbp>${P.map(p=>`<option>${esc(p.name||p)}</option>`).join('')}</select></label>
      <label class="lx-f"><span>Your message</span><textarea data-wbmsg rows="6">${esc(msgDef(to,(P[0].name||P[0])))}</textarea></label>
      ${W&&W.emailHTML?`<div class="lx-f"><span>What they’ll get</span><div data-wbprev></div></div>`:''}
      <p class="lx-note" style="margin:0">The email comes from ${esc(l.owner||me())} at ${esc(DIST())}. Its button signs them in (no password), works once and expires after ${W&&W.EXP_DAYS||7} days. No new account is made.</p>`,
      `<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-wbgo>Send link</button>`);
    const pick=()=>L.find(u=>(u.email||u.n)===M.q('[data-wbto]').value)||{};
    const note=()=>{ const u=pick(), n=M.q('[data-wbnote]'), go=M.q('[data-wbgo]');
      n.innerHTML=u.status==='active'?`<p class="lx-note" style="margin:0">${esc(first(u.n))} signs in with ${esc(u.email)} and lands in the project.</p>`
        :u.status==='invited'?`<div class="lx-hint">${esc(first(u.n))} hasn’t accepted their invitation yet. The link takes them to it first, then to the project.</div>`
        :`<div class="lx-hint">${esc(first(u.n)||'This person')} has no login yet. Invite them to ${esc(c.name)} first.</div>`;
      go.disabled=!(u.status==='active'||u.status==='invited')||!u.email; };
    const prev=()=>{ const b=M.q('[data-wbprev]'); if(!b) return; b.innerHTML=W.emailHTML(c,{u:pick(),from:l.owner||me(),msg:M.q('[data-wbmsg]').value,project:M.q('[data-wbp]').value,subject:l.subject}); };
    const re=()=>{ if(!custom) M.q('[data-wbmsg]').value=msgDef(pick(),M.q('[data-wbp]').value); prev(); };
    M.q('[data-wbto]').onchange=()=>{ note(); re(); }; M.q('[data-wbp]').onchange=re; M.q('[data-wbmsg]').oninput=()=>{ custom=true; prev(); }; note(); prev();
    M.q('[data-wbgo]').onclick=()=>{ const u=pick(); if(!u.email) return; const p=M.q('[data-wbp]').value, now=new Date().toISOString();
      upd(id,x=>{ x.welcome={to:u.n,email:u.email,project:p,msg:M.q('[data-wbmsg]').value,from:l.owner||me(),at:now}; if(['new','contacted'].includes(x.stage)) x.stage='proposal'; if(!x.repliedAt) x.repliedAt=now; log(x,'Sent '+u.n+' a link to '+p+'. They sign in and go straight to it.','email'); });
      M.close(); toast('Project link sent to '+u.email,['Customer view',WB_PAGE+'#lead='+encodeURIComponent(id)]); done&&done(); }; }

  /* ---------- new company: create the customer and share a project ---------- */
  function shareInvite(id,done){ const l=get(id); if(!window.MSLEAD) return toast('Open this lead in Leads to share a project');
    let c=prospect(l)||(l.custId&&cust(l.custId));   // the prospect made when the lead came in (older leads: made now)
    if(c&&l.custId!==c.id) upd(id,x=>{ x.custId=c.id; });
    if(c){ const u=(c.teams||[]).flatMap(t=>t.users||[]).find(x=>x.main)||{}; if(c.status==='lead'&&!u.email) return toast('Add the contact’s email first'); }
    if(!c){ const o=J('ms-cust-new',{seq:1040,items:[]}); o.seq=(o.seq||1040)+1; const no='CUS-'+o.seq, cid=(l.company||'customer').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+o.seq;
      const nm=(l.contact&&l.contact.n)||'', s=nm.split(/\s+/);
      c={id:cid,customerNo:no,name:l.company,initials:ini(l.company),domain:l.website||'',website:l.website||'',address:'—',status:'lead',since:new Date().toLocaleDateString('en-GB',{month:'short',year:'numeric'}),createdAt:new Date().toISOString(),createdBy:me(),
        projects:0,openApprovals:0,totalSpend:'£0',spend12:'£0',lastOrder:'—',discountGroup:'Standard (0%)',standingDiscount:'0%',creditLimit:'',paymentTerms:'Payment on order',vat:true,vatApplicable:true,poLevel:'number',delivery:[],addresses:[],
        brand:{logoSq:'',logoFull:'',mono:'auto',logoMono:'',colours:{primary:'#4E5BA6',secondary:'#E8EAF6',accent:'#FF6A4D',ink:'#1E2033'}},
        teams:[{name:'Team',users:[{n:nm||'Main contact',firstName:s[0]||'',lastName:s.slice(1).join(' '),pref:'',email:(l.contact&&l.contact.email)||'',role:'Admin',title:(l.contact&&l.contact.title)||'',tel:(l.contact&&l.contact.phone)||'',last:'Not invited',status:'draft',main:true}]}]};
      if(!c.teams[0].users[0].email) return toast('Add the contact’s email first');
      o.items=[c].concat(o.items||[]); P('ms-cust-new',o); (D().customers||[]).unshift(c);
      MSLEAD.create(c.id,{source:SRC(l.source),enquiry:l.message||l.subject,project:(projs(l)[0]||{}).name||l.subject});
      upd(id,x=>{ x.custId=c.id; log(x,'Added '+l.company+' to Organisations as a lead customer.','note'); }); }
    MSLEAD.invite(c,()=>{ all(); done&&done(); },{from:get(id).owner||me(),project:(projs(get(id))[0]||{}).name||get(id).subject||''}); }

  /* ---------- reply / call / note ---------- */
  // saved replies (saved-replies.js): team list with the lead drafts first, then the person's own
  const replyCtx=l=>({first:first(l.contact&&l.contact.n),company:l.company,need:l.subject,project:(projs(l)[0]||{}).name||l.subject,neededBy:needTxt(l)});
  const replyList=()=>{ if(!window.MSREPLIES) return []; const A=MSREPLIES.all(); return A.filter(x=>x.scope==='team'&&x.cat==='leads').concat(A.filter(x=>x.scope==='team'&&x.cat!=='leads'),A.filter(x=>x.scope==='mine')); };
  function replyBox(l,pick){ const to=(l.contact&&l.contact.email)||'', L=replyList(), P=pick&&L.find(x=>x.id===pick), o=x=>`<option value="${esc(x.scope)}:${esc(x.id)}"${P===x?' selected':''}>${esc(x.name)}</option>`;
    const body=P?MSREPLIES.fill(P.body,replyCtx(l)):`Hi ${first(l.contact&&l.contact.n)||'there'},\n\nThanks for getting in touch. \n\n${first(me())}`;
    return `<div class="lx-sec" data-lxreply><h3>${P&&/^lead-chase/.test(P.id)?'Chase '+esc((l.contact&&l.contact.n)||l.company):'Reply to '+esc((l.contact&&l.contact.n)||l.company)}</h3>
      <div class="lx-kv"><span>To</span><input data-lxto value="${esc(to)}"><span>Subject</span><input data-lxrs value="Re: ${esc(l.subject)}">${L.length?`<span>Saved reply</span><div style="display:flex;gap:8px;align-items:center"><select data-lxsr style="flex:1"><option value="">Use a saved reply…</option><optgroup label="Team replies">${L.filter(x=>x.scope==='team').map(o).join('')}</optgroup>${L.some(x=>x.scope==='mine')?`<optgroup label="My saved replies">${L.filter(x=>x.scope==='mine').map(o).join('')}</optgroup>`:''}</select><a href="Merchsmith Emails.html#tab=snips" style="font-size:12px;white-space:nowrap">Manage</a></div>`:''}</div>
      <textarea data-lxrb rows="${P?10:6}" style="font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:10px 12px;resize:vertical">${esc(body)}</textarea>
      ${/\[[^\]]+\]/.test(body)?'<small class="lx-srhint" style="font-size:12px;color:#8a5a00">Check anything in [brackets] before sending: we couldn’t fill it from this lead.</small>':''}
      <div class="lx-acts"><span style="flex:1;font-size:12px;color:var(--muted)">${(()=>{ const mb=J('ms-mailbox-v1',{}); const k=Object.keys(mb.conn||{})[0]; return k?'Sends from your connected mailbox.':'Sends through Merchsmith from your company domain.'; })()}</span><button class="lx-btn ghost sm" data-lxrc>Cancel</button><button class="lx-btn sm" data-lxrsend>Send reply</button></div></div>`; }

  /* ---------- the lead panel ---------- */
  function companyCard(l,c,R){ const am=c?amFor(c):'', P=c&&window.DPROJ?(()=>{ try{ return DPROJ.all().filter(p=>p.customer===c.name&&!p.closed).length; }catch(e){ return 0; } })():null;
    const logo=c&&c.brand&&(c.brand.logoSq||c.brand.logoFull);
    return `<div class="lx-cc"><div class="lx-cch"><span class="lx-logo">${logo?`<img src="${esc(logo)}" alt="">`:esc(ini(l.company))}</span><div><b>${esc(l.company)}</b><small>${l.type==='existing'?'Customer'+(c&&c.since?' since '+esc(c.since):''):'New company'}</small></div></div>
      <div class="lx-ccl">${(l.website||c&&c.domain)?`<a href="https://${esc((l.website||c.domain).replace(/^https?:\/\//,''))}" target="_blank" rel="noopener">${esc((l.website||c.domain).replace(/^https?:\/\//,''))}</a>`:'<span>No website</span>'}
        ${c&&l.type==='existing'?`<span>Account manager: ${esc(am||'—')}</span>${P!=null?`<span>${P} open project${P===1?'':'s'}</span>`:''}`:''}
        ${c&&c.address&&c.address!=='—'?`<span>${esc(c.address)}</span>`:''}</div>
      ${c?`<a class="lx-btn ghost sm" href="Merchsmith Organisations.html">Open in Organisations</a>`:''}</div>`; }
  function contactCard(l){ const k=l.contact||{};
    return `<div class="lx-cc"><div class="lx-cch"><span class="lx-logo round">${esc(ini(k.n||'?'))}</span><div><b>${esc(k.n||'No contact name')}</b><small>${esc(k.title||'Contact')}</small></div></div>
      <div class="lx-ccl">${k.email?`<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>`:'<span>No email</span>'}${k.phone?`<a href="tel:${esc(String(k.phone).replace(/\s/g,''))}">${esc(k.phone)}</a>`:'<span>No phone</span>'}</div>
      <div class="lx-acts">${k.email?'<button class="lx-btn ghost sm" data-lxmail>Email</button>':''}${k.phone?`<a class="lx-btn ghost sm" href="tel:${esc(String(k.phone).replace(/\s/g,''))}">Call</a>`:''}<button class="lx-btn ghost sm" data-lxedit>Edit</button></div></div>`; }
  let drawer=null, scrim=null, onChange=null;
  function open(id){ style(); const l=get(id); if(!l) return;
    if(!drawer){ scrim=document.createElement('div'); scrim.className='lx-scrim'; drawer=document.createElement('aside'); drawer.className='lx-dr'; drawer.setAttribute('role','dialog'); document.body.appendChild(scrim); document.body.appendChild(drawer); scrim.onclick=close; document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&drawer.classList.contains('on')&&!document.querySelector('.lx-ms,.ld-scrim')) close(); }); }
    let st={reply:false,note:false,pick:'',chase:0}, busy=false, pend=false;
    const draw=()=>{ const l=get(id), c=l.custId?cust(l.custId):null, R=c&&window.MSLEAD?MSLEAD.get(c.id):null, closed=DONE.includes(l.stage);
      drawer.setAttribute('aria-label',l.company);
      drawer.innerHTML=`<div class="lx-dh"><div class="r1"><div style="flex:1"><small>${esc(l.id)} · ${esc(SRC(l.source))} · ${esc(fdt(l.at))}</small><h2>${esc(l.company)}</h2></div><button class="lx-x" data-lxdx aria-label="Close">×</button></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${typeTag(l)}<span class="lx-tag ${l.stage==='won'?'ok':l.stage==='lost'?'late':l.stage==='quiet'?'warn':''}">${esc(SL(l.stage))}${l.stage==='lost'&&l.lostReason?' · '+esc(l.lostReason):''}${l.stage==='closed'&&l.closeReason?' · '+esc(l.closeReason):''}</span>${replyTag(l,true)}${rateTag(l)}${flags(l)}</div>
          <div class="lx-acts">${closed?`<button class="lx-btn ghost sm" data-lxreopen>Reopen</button><button class="lx-btn ghost sm" data-lxedit>Edit</button>`:`
            <button class="lx-btn sm" data-lxr>Reply</button><button class="lx-btn ghost sm" data-lxedit>Edit</button><button class="lx-btn ghost sm" data-lxcall>Log a call</button><button class="lx-btn ghost sm" data-lxnote>Add a note</button>
            ${l.type==='existing'?`<button class="lx-btn ghost sm" data-lxproj>${projs(l).length?'Add another project':'Add to a project'}</button>${projs(l).length?`<button class="lx-btn ghost sm" data-lxwb title="They sign in from the email and go straight to the project">${l.welcome?'Send project link again':'Send project link'}</button>`:''}`:`${projs(l).length?'':'<button class="lx-btn ghost sm" data-lxproj>Start a project</button>'}<button class="lx-btn ghost sm" data-lxshare title="Quick sign-up: they create a login and go straight to the project">${R&&R.invitedAt?'Change invite':'Share project &amp; invite · quick sign-up'}</button>`}
            ${['contacted','proposal'].includes(l.stage)?'<button class="lx-btn ghost sm" data-lxquiet>Gone quiet</button>':''}<button class="lx-btn ghost sm" data-lxwon>Won</button><button class="lx-btn ghost sm" data-lxlost style="color:#b42318">Lost</button><button class="lx-btn ghost sm" data-lxclose>Close</button>`}</div></div>
        <div class="lx-db">
          ${(()=>{ const er=window.MSERASE?MSERASE.forKey('mojo',l.id):null; return er?'<div class="lx-sec">'+MSERASE.statusHTML(er)+'</div>':''; })()}
          ${l.stage==='closed'?`<div class="lx-arch"><b>Closed ${esc(fd(l.closedAt))}${l.closeReason?': '+esc(l.closeReason):''}. It’s off the board and out of the figures.</b><button class="lx-btn ghost sm" data-lxreopen2>Reopen</button></div>`:''}
          ${l.stage==='quiet'?`<div class="lx-sec"><h3>Gone quiet ${chaseLate(l)?'<span class="lx-tag late">'+esc(chaseLabel(l))+' due</span>':''}</h3>
            <div class="lx-chs">${[1,2].map(n=>{ const done=(l.chases||0)>=n, now=(l.chases||0)===n-1; return `<div class="lx-ch1${done?' done':now?' now':''}"><i>${done?'✓':n}</i><span><b>Chase ${n}</b><small>${done?'Done':now?(l.chaseDue?'Due '+esc(fdt(l.chaseDue)):'No date set'):'After chase 1'}</small></span></div>`; }).join('')}</div>
            ${(l.chases||0)<2?`<div class="lx-kv"><span>${esc(chaseLabel(l))} date</span><input type="datetime-local" data-lxcdue value="${l.chaseDue?esc(localDT(l.chaseDue)):''}"></div>`:''}
            ${(l.chases||0)>=2?`<div class="lx-hint">Chased twice with no reply. <button type="button" data-lxlost2>Mark as lost (No reply)</button></div>`:''}
            <div class="lx-acts">${(l.chases||0)<2?`${window.MSREPLIES?`<button class="lx-btn sm" data-lxchmail>Send ${esc(chaseLabel(l).toLowerCase())} email</button>`:''}<button class="lx-btn ${window.MSREPLIES?'ghost ':''}sm" data-lxchase title="Chased another way, such as a call">${esc(chaseLabel(l))} done</button>`:''}<button class="lx-btn ghost sm" data-lxback>They replied</button><button class="lx-btn ghost sm" data-lxunquiet title="Put it back where it was, as if it hadn’t gone quiet">Undo gone quiet</button></div>
            <small style="font-size:12px;color:var(--muted)">Quiet since ${esc(fd(l.quietAt||lastAct(l)))}.</small></div>`:''}
          ${staleProposal(l)?`<div class="lx-hint">Nothing has happened for ${Math.round((Date.now()-lastAct(l))/DAY)} days. <button type="button" data-lxquiet2>Move to Gone quiet</button> so it gets chased.</div>`:''}
          ${st.reply?replyBox(l,st.pick):''}
          ${st.note==='call'?(()=>{ const L=callLog().filter(e=>!(l.calls||[]).some(c=>c.callId===e.id)).sort((x,y)=>new Date(y.start)-new Date(x.start)), M=L.filter(e=>callMatch(e,l)), R=L.filter(e=>!callMatch(e,l)).slice(0,25);
            if(st.callPick===undefined) st.callPick=M[0]?M[0].id:''; const pk=st.callPick&&L.find(e=>e.id===st.callPick);
            const opt=e=>`<option value="${esc(e.id)}"${st.callPick===e.id?' selected':''}>${esc(callLbl(e))}</option>`;
            return `<div class="lx-sec"><h3>Log a call</h3>
            <label class="lx-f"><span>Which call?</span><select data-lxcl><option value="">Not in Calls (for example a mobile call)</option>${M.length?`<optgroup label="Calls with ${esc(l.contact&&l.contact.n||l.company)}">${M.map(opt).join('')}</optgroup>`:''}${R.length?`<optgroup label="Other recent calls">${R.map(opt).join('')}</optgroup>`:''}</select></label>
            ${pk?`<div class="lx-callpv">${pk.summary?`<b>Summary</b><p>${esc(pk.summary)}</p>`:''}<small>${pk.transcript&&pk.transcript.length?'The transcript stays linked to this lead.':'No transcript for this call.'}</small></div>`:''}
            <textarea data-lxnt rows="3" style="font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:10px 12px" placeholder="${pk?'Anything to add? (optional)':'What was said?'}"></textarea><div class="lx-acts" style="justify-content:flex-end"><button class="lx-btn ghost sm" data-lxnc>Cancel</button><button class="lx-btn sm" data-lxns>Save</button></div></div>`; })():''}
          <div class="lx-cards">${companyCard(l,c,R)}${contactCard(l)}</div>
          <div class="lx-sec"><h3>The enquiry</h3><b style="font-size:15px">${esc(l.subject)}</b>${l.message?`<div class="lx-msg">${esc(l.message)}</div>`:''}</div>
          <div class="lx-sec"><h3>Details</h3><div class="lx-kv">
            <span>Rating</span><div class="lx-rate" role="group" aria-label="Rating">${RATINGS.map(([k,t,fg,bg])=>`<button type="button" data-lxrate="${k}" class="${l.rating===k?'on':''}" style="--fg:${fg};--bg:${bg}" aria-pressed="${l.rating===k}">${t}</button>`).join('')}</div>
            <span>Flags</span><div class="lx-rate">${[['urgent','Very urgent'],['spec','Speculative']].map(([k,t])=>`<button type="button" data-lxflag="${k}" class="fl-${k}${l[k]?' on':''}" aria-pressed="${!!l[k]}">${flagIc(k)} ${t}</button>`).join('')}</div>
            <span>Approx. products</span><input data-lxpq type="number" min="0" step="1" value="${l.products||''}" placeholder="How many different products?">
            <span>Stage</span><select data-lxst>${STAGES.map(([k,t])=>`<option value="${k}"${l.stage===k?' selected':''}>${t}</option>`).join('')}</select>
            <span>Owner</span>${canAssign()?`<select data-lxow>${ownerOpts(l.owner,true)}</select>`:l.owner?`<span class="lx-ownro">${esc(l.owner)}${l.owner===me()?' (you)':''}<small>Only an Admin can reassign it.</small></span>`:`<span class="lx-ownro">Unassigned <button type="button" class="lx-btn ghost sm" data-lxpick>Pick it up</button></span>`}
            <span>Rough value</span><input data-lxv inputmode="numeric" value="${l.value?'£'+Math.round(l.value).toLocaleString('en-GB'):''}" placeholder="£">
            <span>Needed by</span>${needHTML(l,'lxnb')}
            <span>Next step</span><div style="display:flex;gap:6px"><input data-lxnx value="${esc(l.next?l.next.t:'')}" placeholder="What happens next?"><input type="date" data-lxnd value="${l.next&&l.next.due?String(l.next.due).slice(0,10):''}" style="max-width:150px"></div>
          </div></div>
          <div class="lx-sec lx-notes"><h3>Notes${(l.notes||[]).length?' · '+l.notes.length:''}</h3>
            ${st.note==='note'?`<div style="display:flex;flex-direction:column;gap:8px"><textarea data-lxnt rows="3" style="font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:10px 12px" placeholder="${st.note==='call'?'What was said?':'Note for the team'}"></textarea><div class="lx-acts" style="justify-content:flex-end"><button class="lx-btn ghost sm" data-lxnc>Cancel</button><button class="lx-btn sm" data-lxns>Save</button></div></div>`:''}
            ${(l.notes||[]).length?`<ul class="lx-nl">${l.notes.map((n,i)=>st.ne===i?`<li class="ed"><textarea data-lxne rows="3">${esc(n.t)}</textarea><div class="lx-acts" style="justify-content:flex-end"><button class="lx-btn ghost sm" data-lxnec>Cancel</button><button class="lx-btn sm" data-lxnes="${i}">Save</button></div></li>`
              :st.nd===i?`<li class="del"><div>Delete this note? This can’t be undone.</div><div class="lx-acts" style="justify-content:flex-end"><button class="lx-btn ghost sm" data-lxnec>Keep it</button><button class="lx-btn sm" data-lxndy="${i}" style="background:#b42318;border-color:#b42318">Delete note</button></div></li>`
              :`<li><div>${esc(n.t)}</div><small>${esc(n.by)} · ${esc(fdt(n.at))}${n.edited?' · edited':''}${canNote(n)&&!closed?` <span class="lx-nact"><button type="button" data-lxned="${i}">Edit</button><button type="button" data-lxndl="${i}">Delete</button></span>`:''}</small></li>`).join('')}</ul>`:st.note==='note'?'':'<p style="margin:0;font-size:13px;color:var(--muted)">No notes yet.</p>'}
            ${st.note==='note'||closed?'':'<button type="button" class="lx-btn ghost sm" data-lxnote style="align-self:flex-start">+ Add a note</button>'}</div>
          ${(l.calls||[]).length?`<div class="lx-sec"><h3>Calls · ${l.calls.length}</h3><ul class="lx-cl">${l.calls.map((c,i)=>{ const e=callById(c.callId), x=e||c.snap||{}, tr=e&&e.transcript||[];
            return `<li><div class="lx-clh"><b>${esc((x.dir==='in'?'Incoming':'Outgoing')+' call · '+(x.name||x.number||''))}</b><span>${esc(fdt(x.start))}${x.dur?' · '+mmss(x.dur):''}</span>${!closed?`<button type="button" class="lx-x sm" data-lxclrm="${i}" aria-label="Unlink this call" title="Unlink this call">×</button>`:''}</div>
              ${x.summary?`<p>${esc(x.summary)}</p>`:''}${c.note?`<p class="lx-cln">${esc(c.note)}</p>`:''}
              <div class="lx-clf">${tr.length?`<details><summary>Transcript</summary><div class="lx-tr">${tr.map(t=>`<div><b>${esc(t.who==='sys'?'Announcement':t.who==='me'?(c.by||'Us'):(x.name||'Them'))}</b> ${esc(t.text)}</div>`).join('')}</div></details>`:`<small>${e?'No transcript for this call.':'This call is no longer in Calls.'}</small>`}
              ${e?`<a href="Merchsmith Calls.html#tab=history&call=${encodeURIComponent(c.callId)}">Open in Calls ›</a>`:''}<small>Linked by ${esc(c.by)} · ${esc(fd(c.at))}</small></div></li>`; }).join('')}</ul></div>`:''}
          ${l.next&&!closed?`<div class="lx-sec"><h3>Next step ${nextLate(l)?'<span class="lx-tag late">Overdue</span>':''}</h3><div style="display:flex;gap:10px;align-items:center"><b style="flex:1;font-size:14px">${esc(l.next.t)}</b><span style="font-size:12.5px;color:var(--muted)">${l.next.due?'By '+esc(fd(l.next.due)):''}</span><button class="lx-btn ghost sm" data-lxdone>Done</button></div></div>`:''}
          ${`<div class="lx-sec lx-pjsec"><h3>Projects${projs(l).length?' · '+projs(l).length:''}</h3>
            ${projs(l).length?`<div class="lx-pjlist">${projs(l).map((p,i)=>`<div class="lx-pjrow">${projChip(p,l)}<span class="sp"></span>${p.isNew||p.pid?`<a href="${esc(setupUrl(l,p.name))}" title="Open the project setup with this lead’s details filled in">Set up ›</a>`:''}<a href="${esc(p.pid&&p.pid!=='autumn'?PROJ_PAGE+'#pid='+encodeURIComponent(p.pid):projUrl(p.name))}">Open ›</a>${l.type==='existing'?`<button type="button" class="lx-x sm" data-lxpjrm="${i}" aria-label="Remove ${esc(p.name)} from this lead" title="Remove from this lead">×</button>`:''}</div>`).join('')}</div>`
              :`<p style="margin:0;font-size:13px;color:var(--muted)">${l.type==='existing'?'Not added to a project yet. Add it to one of their projects, or start a new one.':'No project yet. Start one and fill it with ideas before you invite them: it stays a draft only Mojo can see, and it’s the project they open when they sign up.'}</p>`}
            ${!closed?`<button type="button" class="lx-btn ghost sm" data-lxproj style="align-self:flex-start">+ ${l.type==='existing'?(projs(l).length?'Add another project':'Add to a project'):(projs(l).length?'Start another project':'Start a project')}</button>`:''}</div>`}
          ${/* Getting them set up section removed (Nov 2026); sign-up progress lives in Organisations */''}
          <div class="lx-sec"><h3>History</h3><ul class="lx-log">${(l.log||[]).map(x=>`<li class="k-${esc(x.k)}"><i></i><div>${esc(x.t)}<small>${esc(x.by)} · ${esc(fdt(x.at))}</small></div></li>`).join('')}</ul></div>
        </div>`;
      const q=s=>drawer.querySelector(s), on=(s,f)=>{ drawer.querySelectorAll(s).forEach(b=>b.onclick=f); };
      const after=()=>{ draw(); onChange&&onChange(); };
      // a field saved on blur because the user clicked something else: redraw after that click, not under the pointer
      const soft=()=>{ onChange&&onChange(); if(busy) pend=true; else draw(); };
      if(!drawer._lxp){ drawer._lxp=1; drawer.addEventListener('pointerdown',()=>{ busy=true; },true); document.addEventListener('pointerup',()=>setTimeout(()=>{ busy=false; if(pend&&drawer.classList.contains('on')){ pend=false; drawer._redraw&&drawer._redraw(); } },0),true); }
      drawer._redraw=draw;
      on('[data-lxdx]',close);
      drawer.querySelectorAll('[data-lxpjrm]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.lxpjrm; upd(id,x=>{ const L=projs(x).slice(), p=L.splice(i,1)[0]; x.projects=L; delete x.project; log(x,'Removed the project '+(p?p.name:'')+' from this lead (the project itself is unchanged).','proj'); }); after(); });
      drawer.querySelectorAll('[data-lxrate]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxrate; upd(id,x=>{ x.rating=x.rating===k?'':k; log(x,x.rating?'Rated '+(RATINGS.find(r=>r[0]===k)||[])[1]+'.':'Rating removed.','note'); }); after(); });
      drawer.querySelectorAll('[data-lxflag]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxflag; upd(id,x=>{ x[k]=!x[k]; log(x,(x[k]?'Flagged ':'Removed flag: ')+(k==='urgent'?'Very urgent':'Speculative')+'.','note'); }); after(); });
      const pq=q('[data-lxpq]'); if(pq) pq.onchange=()=>{ upd(id,x=>{ x.products=Math.max(0,parseInt(pq.value,10)||0); }); soft(); };
      /* Reply / Email / Chase open the platform email composer (emails.js) when it has From, Cc/Bcc and signatures
         (compose.full>=2); the inline reply box is the fallback on pages where only an older composer loaded */
      const fullMail=()=>!!(window.MSEMAIL&&MSEMAIL.compose&&MSEMAIL.compose.full>=2);
      function mail(pick,chase){ const l=get(id), k=l.contact||{}, P=pick&&replyList().find(x=>x.id===pick);
        const body=P?MSREPLIES.fill(P.body,replyCtx(l)):`Hi ${first(k.n)||'there'},\n\nThanks for getting in touch. `;
        const TEAM=(D().mojoTeams||[]).flatMap(t=>t.users||[]), ow=l.owner&&l.owner!==me()?TEAM.find(u=>u.n===l.owner):null;
        MSEMAIL.compose({title:(chase?'Chase ':'Email ')+(k.n||l.company),context:l.company+' · lead '+l.id,to:k.email?[{name:k.n||'',email:k.email,org:l.company}]:[],
          subject:(P&&P.subject?MSREPLIES.fill(P.subject,replyCtx(l)):'Re: '+l.subject),body,link:{type:'lead',label:l.company+' · lead',href:PAGE+'#lead='+id},
          fromExtra:ow&&ow.email?[{name:ow.n,email:ow.email,note:'owns this lead'}]:[],
          onSent:v=>{ const b=String(v.text||'').trim(), to=(v.to[0]||{}).email||'';
            upd(id,x=>{ if(!x.repliedAt) x.repliedAt=new Date().toISOString(); if(x.stage==='new') x.stage='contacted'; if(!x.contact.email&&to) x.contact.email=to;
              log(x,(chase?'Sent chase '+chase+' email':'Emailed')+' from '+((v.fromAddr||{}).email||'')+(v.cc&&v.cc.length?', cc '+v.cc.map(c=>c.name||c.email).join(', '):'')+': “'+b.replace(/\s+/g,' ').slice(0,120)+(b.length>120?'…':'')+'”','email'); });
            if(chase&&get(id).stage==='quiet'&&(get(id).chases||0)===chase-1) chased(id); after(); } }); }
      on('[data-lxmail]',()=>{ if(fullMail()) return mail('',0); st.reply=true; st.note=false; st.pick=''; st.chase=0; draw(); const t=q('[data-lxrb]'); if(t) t.focus(); });
      on('[data-lxclose]',()=>closeAsk(id,()=>{ close(); onChange&&onChange(); toast('Lead closed'); }));
      on('[data-lxreopen2]',()=>move(id,'contacted',after));
      on('[data-lxquiet]',()=>move(id,'quiet',after)); on('[data-lxquiet2]',()=>move(id,'quiet',after));
      on('[data-lxchmail]',()=>{ const n=(get(id).chases||0)+1; if(fullMail()) return mail('lead-chase'+n,n); st.reply=true; st.note=false; st.pick='lead-chase'+n; st.chase=n; draw(); const t=q('[data-lxrb]'); if(t){ t.focus(); t.setSelectionRange(0,0); t.scrollIntoView({block:'center'}); } });
      const srs=q('[data-lxsr]'), rb=q('[data-lxrb]'); if(rb) rb.dataset.orig=rb.value;
      if(srs) srs.onchange=()=>{ const v=srs.value, x=replyList().find(y=>y.scope+':'+y.id===v); if(!x) return; const txt=MSREPLIES.fill(x.body,replyCtx(get(id)));
        // untouched (or empty): swap the whole text; edited: drop it in where the cursor is
        if(!rb.value.trim()||rb.value===rb.dataset.orig){ rb.value=txt; rb.dataset.orig=txt; } else { const a=rb.selectionStart, b=rb.selectionEnd; rb.value=rb.value.slice(0,a)+txt+rb.value.slice(b); }
        rb.rows=10; st.pick=x.id; const h=drawer.querySelector('.lx-srhint'); if(h) h.style.display=/\[[^\]]+\]/.test(rb.value)?'':'none'; rb.focus(); };
      on('[data-lxchase]',()=>{ chased(id); after(); const x=get(id); toast(x.chaseDue?'Chase logged. Chase 2 due '+fdt(x.chaseDue):'Chase 2 logged'); });
      const cdu=q('[data-lxcdue]'); if(cdu) cdu.onchange=()=>{ if(!cdu.value) return; upd(id,x=>{ x.chaseDue=iso(new Date(cdu.value)); log(x,chaseLabel(x)+' date set to '+fdt(x.chaseDue)+'.','note'); }); after(); };
      on('[data-lxback]',()=>{ upd(id,x=>{ x.stage='contacted'; x.chaseDue=null; log(x,'They replied after going quiet.','email'); }); after(); });
      on('[data-lxlost2]',()=>{ upd(id,x=>{ x.stage='lost'; x.lostReason='No reply'; x.closedAt=new Date().toISOString(); log(x,'Marked as lost: No reply after 2 chases.','lost'); }); after(); });
      on('[data-lxarch]',()=>closeAsk(id,()=>{ close(); onChange&&onChange(); toast('Lead closed and archived'); }));
      on('[data-lxerase]',()=>{ const l0=get(id); MSERASE.request({kind:'lead',org:'mojo',orgName:'Mojo Promotions',ukey:l0.id,n:(l0.contact&&l0.contact.n)||l0.company,email:(l0.contact&&l0.contact.email)||''},()=>{ upd(id,x=>log(x,'Erasure of '+((x.contact&&x.contact.n)||'the contact')+'’s details requested. Merchsmith carries it out after the hold.','note')); after(); }); });
      on('[data-lxedit]',()=>quickAdd(get(id),()=>{ toast('Lead updated'); after(); },true));
      on('[data-lxr]',()=>{ if(fullMail()) return mail('',0); st.reply=true; st.note=false; st.pick=''; st.chase=0; draw(); const t=q('[data-lxrb]'); if(t){ t.focus(); const p=t.value.indexOf('getting in touch. ')+18; t.setSelectionRange(p,p); } });
      on('[data-lxcall]',()=>{ st.note='call'; st.reply=false; st.callPick=undefined; draw(); q('[data-lxnt]').focus(); });
      on('[data-lxnote]',()=>{ st.note='note'; st.reply=false; draw(); q('[data-lxnt]').focus(); });
      on('[data-lxrc]',()=>{ st.reply=false; draw(); }); on('[data-lxnc]',()=>{ st.note=false; draw(); });
      on('[data-lxrsend]',()=>{ const to=q('[data-lxto]').value.trim(), b=q('[data-lxrb]').value.trim(); if(!EMAIL.test(to)) return toast('Add a valid email address'); if(!b) return;
        upd(id,x=>{ if(!x.repliedAt) x.repliedAt=new Date().toISOString(); if(x.stage==='new') x.stage='contacted'; if(!x.contact.email) x.contact.email=to; log(x,(st.chase?'Sent chase '+st.chase+' email: “':'Replied: “')+b.replace(/\s+/g,' ').slice(0,120)+(b.length>120?'…':'')+'”','email'); });
        const ch=st.chase&&get(id).stage==='quiet'&&(get(id).chases||0)===st.chase-1; st.reply=false; st.pick=''; st.chase=0;
        if(ch){ chased(id); const x=get(id); toast('Chase sent to '+to+(x.chaseDue?'. Chase 2 due '+fdt(x.chaseDue):'')); } else toast('Reply sent to '+to); after(); });
      on('[data-lxns]',()=>{ const t=q('[data-lxnt]').value.trim(), call=st.note==='call', cs=q('[data-lxcl]'), cid=call&&cs?cs.value:'', e=cid?callById(cid):null; if(!t&&!e) return;
        upd(id,x=>{ const now=new Date().toISOString(); if(call){ if(!x.repliedAt) x.repliedAt=now; if(x.stage==='new') x.stage='contacted'; }
          if(e){ x.calls=x.calls||[]; x.calls.unshift({callId:e.id,note:t,by:me(),at:now,snap:{name:e.name||'',org:e.org||'',number:e.number||'',start:e.start,dur:e.dur||0,dir:e.dir,outcome:e.outcome,summary:e.summary||''}});
            log(x,'Call linked: '+callLbl(e)+(t?'. '+t:''),'call'); }
          else log(x,(call?'Call: ':'Note: ')+t,call?'call':'note');
          if(!call){ x.notes=x.notes||[]; x.notes.unshift({t,by:me(),at:now}); } }); st.note=false; st.callPick=undefined; after(); });
      const cl=q('[data-lxcl]'); if(cl) cl.onchange=()=>{ const t=q('[data-lxnt]').value; st.callPick=cl.value; draw(); const n=q('[data-lxnt]'); if(n){ n.value=t; n.focus(); } };
      on('[data-lxclrm]',e=>{ const i=+e.currentTarget.dataset.lxclrm; upd(id,x=>{ const c=(x.calls||[])[i]; if(!c) return; x.calls.splice(i,1); log(x,'Call unlinked: '+((c.snap&&c.snap.name)||'call')+' on '+fd(c.snap&&c.snap.start)+'.','call'); }); after(); });
      on('[data-lxned]',e=>{ st.ne=+e.currentTarget.dataset.lxned; st.nd=undefined; draw(); const t=q('[data-lxne]'); if(t){ t.focus(); t.setSelectionRange(t.value.length,t.value.length); } });
      on('[data-lxndl]',e=>{ st.nd=+e.currentTarget.dataset.lxndl; st.ne=undefined; draw(); });
      on('[data-lxnec]',()=>{ st.ne=st.nd=undefined; draw(); });
      on('[data-lxnes]',e=>{ const i=+e.currentTarget.dataset.lxnes, t=q('[data-lxne]').value.trim(); if(!t) return; upd(id,x=>{ const n=(x.notes||[])[i]; if(!n||n.t===t) return; n.t=t; n.edited=new Date().toISOString(); log(x,'Note edited: '+t,'note'); }); st.ne=undefined; after(); });
      on('[data-lxndy]',e=>{ const i=+e.currentTarget.dataset.lxndy; upd(id,x=>{ const n=(x.notes||[])[i]; if(!n) return; x.notes.splice(i,1); log(x,'Note deleted (by '+me()+').','note'); }); st.nd=undefined; after(); });
      on('[data-lxunquiet]',()=>{ upd(id,x=>{ const to=x.quietFrom&&x.quietFrom!=='quiet'?x.quietFrom:'contacted'; x.stage=to; x.chaseDue=null; x.chases=0; log(x,'Undid Gone quiet: back to '+SL(to)+'.','stage'); }); after(); });
      on('[data-lxdone]',()=>{ upd(id,x=>{ log(x,'Done: '+x.next.t+'.','note'); x.next=null; }); after(); });
      on('[data-lxproj]',()=>addToProject(id,after)); on('[data-lxshare]',()=>shareInvite(id,after)); on('[data-lxwb]',()=>welcomeBack(id,after));
      on('[data-lxwon]',()=>wonAsk(id,after)); on('[data-lxlost]',()=>lostAsk(id,after));
      on('[data-lxreopen]',()=>move(id,'contacted',after));
      const stS=q('[data-lxst]'); stS.onchange=()=>{ const v=stS.value; stS.value=get(id).stage; move(id,v,after); };
      on('[data-lxpick]',()=>{ upd(id,x=>{ if(x.owner) return; x.owner=me(); log(x,me()+' picked up this lead.','note'); }); toast('It’s yours'); after(); });
      const ow=q('[data-lxow]'); if(ow) ow.onchange=()=>{ const v=ow.value; upd(id,x=>{ x.owner=v; log(x,v?'Assigned to '+v+'.':'Unassigned.','note'); }); if(v&&v!==me()) notify('Lead assigned to you: '+get(id).company,me()+' gave you “'+get(id).subject+'”.',PAGE+'#lead='+id); after(); };
      const vv=q('[data-lxv]'); vv.onchange=()=>{ const v=+vv.value.replace(/\D/g,'')||0; upd(id,x=>{ x.value=v; }); soft(); };
      needWire(drawer,'lxnb',v=>{ upd(id,x=>Object.assign(x,v)); onChange&&onChange(); });
      const nx=q('[data-lxnx]'), nd=q('[data-lxnd]'), sn=()=>{ const t=nx.value.trim(), d=nd.value?iso(nd.value):''; upd(id,x=>{ const was=x.next&&x.next.t; x.next=t||d?{t:t||'Follow up',due:d}:null; if(t&&t!==was) log(x,'Next step: '+t+(d?' (by '+fd(d)+')':'')+'.','note'); }); soft(); };
      nx.onchange=sn; nd.onchange=sn; nx.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); nx.blur(); } };
    };
    draw(); scrim.classList.add('on'); drawer.classList.add('on'); try{ history.replaceState(null,'',location.pathname.endsWith(PAGE)||/Leads\.html/.test(decodeURIComponent(location.pathname))?'#lead='+id:location.hash); }catch(e){} }
  function close(){ if(!drawer) return; drawer.classList.remove('on'); scrim.classList.remove('on'); try{ if(/#lead=/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search); }catch(e){} }

  /* ---------- the Leads page ---------- */
  function mount(el){ if(!el) return; style(); seed(); seed2(); seed3(); seed4();
    const S=Object.assign({scope:'mine',view:'board',type:'',src:'',owner:'',q:'',stages:DEF_STAGES.slice(),ratings:[],flags:[],date:'',dFrom:'',dTo:''},J('ms-leads-view',{})); let fOpen=false;
    if(!Array.isArray(S.stages)||!S.stages.length) S.stages=DEF_STAGES.slice();
    const fromHash=()=>{ const h=location.hash; if(/view=list/.test(h)) S.view='list'; if(/view=board/.test(h)){ S.view='board'; S.stages=DEF_STAGES.slice(); } const sm=h.match(/stage=(\w+)/); if(sm){ S.stages=[sm[1]]; } }; fromHash();
    const persist=()=>P('ms-leads-view',{scope:S.scope,view:S.view,type:S.type,src:S.src,owner:S.owner,stages:S.stages,ratings:S.ratings,flags:S.flags,group:S.group,sort:S.sort,order:S.order,date:S.date,dFrom:S.dFrom,dTo:S.dTo});
    const COLS=[['company','Lead'],['rating','Rating'],['type','Type'],['source','Source'],['at','Received'],['stage','Stage'],['owner','Owner'],['value','Value'],['next','Next step']];
    if(!S.sort||!S.sort.key) S.sort={key:'at',dir:'desc'}; if(!Array.isArray(S.order)) S.order=[];
    const RK={excellent:4,good:3,fair:2,poor:1}, SK=Object.fromEntries(STAGES.map((x,i)=>[x[0],i]));
    const val=(l,k)=>k==='company'?String(l.company||'').toLowerCase():k==='rating'?(RK[l.rating]||0):k==='type'?l.type:k==='source'?SRC(l.source):k==='at'?new Date(l.at).getTime():k==='stage'?SK[l.stage]:k==='owner'?(l.owner||'~').toLowerCase():k==='value'?(+l.value||0):k==='next'?(l.next&&l.next.due?new Date(l.next.due).getTime():l.next?9e15:1e16):0;
    function sortList(L){ const A=L.slice(); if(S.sort.key==='custom'){ const pos=Object.fromEntries(S.order.map((id,i)=>[id,i])); return A.sort((a,b)=>{ const pa=pos[a.id], pb=pos[b.id]; if(pa==null&&pb==null) return new Date(b.at)-new Date(a.at); if(pa==null) return -1; if(pb==null) return 1; return pa-pb; }); }
      const d=S.sort.dir==='asc'?1:-1; return A.sort((a,b)=>{ const x=val(a,S.sort.key), y=val(b,S.sort.key); return (x<y?-1:x>y?1:0)*d||new Date(b.at)-new Date(a.at); }); }
    const isDef=()=>S.stages.length===DEF_STAGES.length&&DEF_STAGES.every(k=>S.stages.includes(k));
    const nF=()=>(isDef()?0:1)+S.ratings.length+S.flags.length+(S.type?1:0)+(S.src?1:0)+(S.date?1:0)+(S.owner?1:0);
    const reset=()=>{ S.stages=DEF_STAGES.slice(); S.ratings=[]; S.flags=[]; S.type=''; S.src=''; S.date=''; S.dFrom=''; S.dTo=''; S.owner=''; };
    const filt=()=>{ const m=me(); return all().filter(l=>S.stages.includes(l.stage)&&(()=>{ const R=dateRange(S); if(!R) return true; const t=new Date(l.at).getTime(); return t>=R[0]&&t<=R[1]; })()&&(!S.ratings.length||S.ratings.includes(l.rating||'none'))&&(!S.flags.length||S.flags.every(f=>f==='none'?!l.urgent&&!l.spec:l[f]))&&(S.scope==='team'||mine(l,m))&&(!S.owner||l.owner===S.owner||(S.owner==='-'&&!l.owner))&&(!S.type||l.type===S.type)&&(!S.src||l.source===S.src)
      &&(!S.q||[l.company,l.subject,l.message,l.contact&&l.contact.n,l.contact&&l.contact.email,l.id].join(' ').toLowerCase().includes(S.q.toLowerCase()))); };
    const card=l=>`<div role="button" tabindex="0" class="lx-card${overdue(l)||nextLate(l)||chaseLate(l)?' late':''}" draggable="true" data-lxopen="${esc(l.id)}" data-lxid="${esc(l.id)}">
        <span class="t"><b>${esc(l.company)}</b>${flagIcons(l)}${av(l.owner)}</span>
        <span class="s">${esc(l.subject)}</span>
        ${projs(l).length?`<span class="lx-pjs">${projs(l).map(p=>projChip(p,l)).join('')}</span>`:''}
        <span class="m">${rateTag(l)}${typeTag(l)}${replyTag(l)}${nextLate(l)?'<span class="lx-tag late">Next step overdue</span>':''}${chaseLate(l)?'<span class="lx-tag late">'+esc(chaseLabel(l))+' due</span>':l.stage==='quiet'&&l.chaseDue?'<span class="lx-tag warn">'+esc(chaseLabel(l))+' '+esc(fd(l.chaseDue))+'</span>':l.stage==='quiet'&&(l.chases||0)>=2?'<span class="lx-tag late">Chased twice</span>':''}${staleProposal(l)?'<span class="lx-tag warn">No activity '+Math.round((Date.now()-lastAct(l))/DAY)+' days</span>':''}${l.type==='new'&&l.custId&&window.MSLEAD&&MSLEAD.get(l.custId)&&MSLEAD.stage(l.custId)!=='lead'?'<span class="lx-tag warn" title="Their customer account set-up">Set-up: '+esc(setupLabel(l.custId))+'</span>':''}</span>
        <span class="m">${esc(SRC(l.source))} · ${esc(ago(l.at))}${l.products?' · ~'+l.products+' products':''}${l.value?`<span class="v">${gbp(l.value)}</span>`:''}</span></div>`;
    const filterPop=()=>`<div class="lx-fpop" role="dialog" aria-label="Filters">
        <div><h4>Show stages</h4><div class="lx-fopts">${STAGES.map(([k,t])=>`<label><input type="checkbox" data-fs value="${k}"${S.stages.includes(k)?' checked':''}>${t}</label>`).join('')}</div>
          <div class="lx-fopts" style="margin-top:6px"><button type="button" class="lx-btn ghost sm" data-fpre="open">Default</button><button type="button" class="lx-btn ghost sm" data-fpre="won,lost">Won and lost</button><button type="button" class="lx-btn ghost sm" data-fpre="closed">Closed</button><button type="button" class="lx-btn ghost sm" data-fpre="all">Everything</button></div></div>
        <div><h4>Received</h4><div class="lx-g2"><label class="lx-f"><span>When it came in</span><select data-fpd>${DATES.map(([k,t])=>`<option value="${k}"${S.date===k?' selected':''}>${t}</option>`).join('')}</select></label>${S.date==='custom'?`<div class="lx-g2" style="gap:6px"><label class="lx-f"><span>From</span><input type="date" data-fpdf value="${esc(S.dFrom)}"></label><label class="lx-f"><span>To</span><input type="date" data-fpdt value="${esc(S.dTo)}"></label></div>`:''}</div></div>
        <div><h4>Rating</h4><div class="lx-fopts">${RATINGS.map(([k,t])=>`<label><input type="checkbox" data-fr value="${k}"${S.ratings.includes(k)?' checked':''}>${t}</label>`).join('')}<label><input type="checkbox" data-fr value="none"${S.ratings.includes('none')?' checked':''}>Not rated</label></div></div>
        <div><h4>Flags</h4><div class="lx-fopts">${[['urgent','Very urgent'],['spec','Speculative'],['none','No flags']].map(([k,t])=>`<label><input type="checkbox" data-ff value="${k}"${S.flags.includes(k)?' checked':''}>${t}</label>`).join('')}</div></div>
        <div><h4>Assigned to</h4><select data-fpo style="font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:9px;padding:7px 9px;width:100%"><option value="">Anyone${S.scope==='mine'?' (Mine: you and unassigned)':''}</option><option value="-"${S.owner==='-'?' selected':''}>Unassigned</option>${team().map(u=>`<option${S.owner===u.n?' selected':''}>${esc(u.n)}</option>`).join('')}</select></div>
        <div class="lx-g2"><label class="lx-f"><span>Type</span><select data-fpt><option value="">All types</option><option value="new"${S.type==='new'?' selected':''}>New companies</option><option value="existing"${S.type==='existing'?' selected':''}>Existing customers</option></select></label>
          <label class="lx-f"><span>Source</span><select data-fps><option value="">All sources</option>${SOURCES.map(([k,t])=>`<option value="${k}"${S.src===k?' selected':''}>${t}</option>`).join('')}</select></label></div>
        <div style="display:flex;gap:8px;justify-content:space-between"><button type="button" class="lx-btn ghost sm" data-fclear>Clear filters</button><button type="button" class="lx-btn sm" data-fdone>Done</button></div></div>`;
    document.addEventListener('click',()=>{ if(fOpen){ fOpen=false; draw(); } });
    const draw=()=>{ const L=filt(), A=live(), m=me(), need=A.filter(l=>l.stage==='new'&&!l.repliedAt&&(S.scope==='team'||mine(l,m))), late=need.filter(overdue);
      const quietL=A.filter(l=>l.stage==='quiet'&&(S.scope==='team'||mine(l,m))), chase=quietL.filter(chaseLate), quietN=quietL.length;
      const openL=A.filter(l=>!DONE.includes(l.stage)&&(S.scope==='team'||mine(l,m))), d90=Date.now()-90*DAY, closed=A.filter(l=>['won','lost'].includes(l.stage)&&new Date(l.closedAt||l.wonAt||l.at)>d90&&(S.scope==='team'||l.owner===m)), won=closed.filter(l=>l.stage==='won');
      const rep=A.filter(l=>l.repliedAt&&new Date(l.at)>d90&&(S.scope==='team'||l.owner===m)), avgH=rep.length?rep.reduce((s,l)=>s+(new Date(l.repliedAt)-new Date(l.at))/H,0)/rep.length:null;
      el.innerHTML=`<div class="lx-top"><div><h1>Leads</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="lx-btn ghost" data-lxset>Settings</button><button class="lx-btn" data-lxnew>+ New lead</button></div></div>
        <div class="lx-kpis">
          <button class="lx-kpi${late.length?' hot':''}" data-lxk="new"><span>To reply to</span><b>${need.length}</b><small>${late.length?late.length+' waiting over '+settings().replyHours+'h':'All within '+settings().replyHours+'h'}</small></button>
          <button class="lx-kpi${chase.length?' hot':''}" data-lxk="quiet"><span>To chase</span><b>${chase.length}</b><small>${quietN} gone quiet</small></button>
          <button class="lx-kpi" data-lxk="open"><span>Open leads</span><b>${openL.length}</b><small>${gbp(openL.reduce((s,l)=>s+(+l.value||0),0))||'£0'} rough value</small></button>
          <button class="lx-kpi" data-lxk="won"><span>Won · 90 days</span><b>${won.length}</b><small>${gbp(won.reduce((s,l)=>s+(+l.value||0),0))||'£0'}</small></button>
          <div class="lx-kpi" style="cursor:default"><span>Win rate · 90 days</span><b>${closed.length?Math.round(won.length/closed.length*100)+'%':'—'}</b><small>${closed.length} won or lost</small></div>
          <div class="lx-kpi" style="cursor:default"><span>First reply · average</span><b>${avgH==null?'—':avgH<1?Math.max(1,Math.round(avgH*60))+'m':Math.round(avgH)+'h'}</b><small>Target ${settings().replyHours}h</small></div></div>
        <div class="lx-bar">
          <div class="lx-seg" role="group" aria-label="Whose leads">${[['mine','Mine'],['team','Team']].map(([k,t])=>`<button type="button" data-lxsc="${k}" class="${S.scope===k?'on':''}" aria-pressed="${S.scope===k}">${t}</button>`).join('')}</div>
          <div class="lx-seg" role="group" aria-label="View">${[['board','Board'],['list','List']].map(([k,t])=>`<button type="button" data-lxvw="${k}" class="${S.view===k?'on':''}" aria-pressed="${S.view===k}">${t}</button>`).join('')}</div>
          ${S.view==='list'?`<label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--ink-3)">Group by <select data-lxgrp aria-label="Group by"><option value="">None</option><option value="owner"${S.group==='owner'?' selected':''}>Assigned to</option></select></label>${S.sort.key==='custom'?'<span class="lx-tag ex">Your own order</span>':S.order.length?'<button type="button" class="lx-btn ghost sm" data-lxmyorder>Back to your order</button>':''}`:''}
          <input type="search" data-lxq placeholder="Search leads" value="${esc(S.q)}" aria-label="Search leads">
          <span class="lx-fbtn"><button type="button" class="lx-btn ghost sm" data-lxfb aria-expanded="${fOpen}">Filters${nF()?`<i>${nF()}</i>`:''}</button>${fOpen?filterPop():''}</span>
          <select data-lxft aria-label="Type" hidden><option value="">All types</option><option value="new"${S.type==='new'?' selected':''}>New companies</option><option value="existing"${S.type==='existing'?' selected':''}>Existing customers</option></select>
          <select data-lxfs aria-label="Source" hidden><option value="">All sources</option>${SOURCES.map(([k,t])=>`<option value="${k}"${S.src===k?' selected':''}>${t}</option>`).join('')}</select>
          <span class="lx-sp"></span><span style="font-size:12.5px;color:var(--muted)">${S.scope==='mine'?'Yours and unassigned':'Whole team'} · ${L.length} lead${L.length===1?'':'s'}</span></div>
        ${nF()?`<div class="lx-chips">${isDef()?'':`<button data-lxchip="stages">Showing: ${esc(S.stages.map(SL).join(', '))} ×</button>`}${S.ratings.map(r=>`<button data-lxchip="r:${r}">Rating: ${esc(r==='none'?'Not rated':(RATINGS.find(x=>x[0]===r)||[])[1])} ×</button>`).join('')}${S.flags.map(f=>`<button data-lxchip="f:${f}">${f==='urgent'?'Very urgent':f==='spec'?'Speculative':'No flags'} ×</button>`).join('')}${S.owner?`<button data-lxchip="owner">Assigned to: ${esc(S.owner==='-'?'Unassigned':S.owner)} ×</button>`:''}${S.date?`<button data-lxchip="date">Received: ${esc(S.date==='custom'?[S.dFrom&&fd(S.dFrom),S.dTo&&fd(S.dTo)].filter(Boolean).join(' – ')||'Custom':(DATES.find(x=>x[0]===S.date)||[])[1])} ×</button>`:''}${S.type?`<button data-lxchip="type">${S.type==='new'?'New companies':'Existing customers'} ×</button>`:''}${S.src?`<button data-lxchip="src">${esc(SRC(S.src))} ×</button>`:''}<button data-lxchip="all" style="background:none;text-decoration:underline">Clear filters</button></div>`:''}
        ${S.view==='board'?`<div class="lx-board">${BOARD.filter(([k])=>S.stages.includes(k)).map(([k,t])=>{ let C=L.filter(l=>l.stage===k); const lim=DONE.includes(k)&&!S.date, all0=C.length; if(lim) C=C.filter(l=>new Date(l.closedAt||l.wonAt||l.at)>Date.now()-settings().boardDays*DAY);
            C.sort((a,b)=>{ const ra=a.rank==null?1e9:a.rank, rb=b.rank==null?1e9:b.rank; if(ra!==rb) return ra-rb; return k==='new'?new Date(a.at)-new Date(b.at):new Date(b.at)-new Date(a.at); }); const v=C.reduce((s,l)=>s+(+l.value||0),0);
            return `<div class="lx-col" data-lxcol="${k}"><div class="lx-ch"><b>${t}</b><span>${C.length}</span>${v?`<em>${gbp(v)}</em>`:''}</div>${C.map(card).join('')}${lim&&all0>C.length?`<button type="button" class="lx-more" data-lxmore="${k}">${all0-C.length} older · see all in List</button>`:''}${C.length?'':`<p class="lx-empty">${k==='new'?'Nothing waiting for a reply.':DONE.includes(k)?'None in the last '+settings().boardDays+' days.':k==='quiet'?'No one has gone quiet.':'Drag a lead here.'}</p>`}</div>`; }).join('')}</div>`
          :`<div class="lx-wrap"><table class="lx-tbl"><thead><tr><th class="lx-hcol" aria-label="Drag to reorder"></th>${COLS.map(([k,t])=>{ const on=S.sort.key===k; return `<th aria-sort="${on?(S.sort.dir==='asc'?'ascending':'descending'):'none'}"><button type="button" class="lx-sort${on?' on':''}" data-lxsort="${k}">${t}<i>${on?(S.sort.dir==='asc'?'▲':'▼'):'↕'}</i></button></th>`; }).join('')}</tr></thead><tbody>
            ${(()=>{ const row=l=>`<tr data-lxopen="${esc(l.id)}" data-lxrow="${esc(l.id)}" draggable="true"><td class="lx-hcol"><span class="lx-grip" title="Drag to reorder" aria-hidden="true">⋮⋮</span></td><td><b>${esc(l.company)}</b> ${flagIcons(l)}<small>${esc(l.subject)}${l.products?' · ~'+l.products+' products':''}</small>${projs(l).length?`<span class="lx-pjs" style="margin-top:5px">${projs(l).map(p=>projChip(p,l)).join('')}</span>`:''}</td><td>${rateTag(l)||'<span style="color:var(--muted)">—</span>'}</td><td>${typeTag(l)}</td><td>${esc(SRC(l.source))}</td><td>${esc(fd(l.at))}<small>${esc(ago(l.at))}</small></td>
              <td><span class="lx-tag ${l.stage==='won'?'ok':l.stage==='lost'?'late':l.stage==='quiet'?'warn':''}">${esc(SL(l.stage))}</span>${replyTag(l)?' '+replyTag(l):''}</td><td>${l.owner?esc(l.owner):'<span style="color:var(--muted)">Unassigned</span>'}</td><td>${gbp(l.value)||'—'}</td><td>${l.next?esc(l.next.t)+'<small'+(nextLate(l)?' style="color:#b42318;font-weight:700"':'')+'>'+(l.next.due?'By '+esc(fd(l.next.due)):'')+'</small>':'—'}</td></tr>`; const Ls=sortList(L); if(!Ls.length) return '<tr><td colspan="10" class="lx-empty">No leads match.</td></tr>';
              if(S.group!=='owner') return Ls.map(row).join('');
              const names=[...new Set(Ls.map(l=>l.owner||''))].sort((a,b)=>!a?1:!b?-1:a.localeCompare(b));
              return names.map(n=>{ const G=Ls.filter(l=>(l.owner||'')===n), v=G.reduce((t,l)=>t+(+l.value||0),0), late=G.filter(l=>overdue(l)||nextLate(l)||chaseLate(l)).length;
                return `<tr class="lx-grp"><td colspan="10">${n?av(n)+' <b>'+esc(n)+'</b>':'<span class="lx-av none">?</span> <b>Unassigned</b>'}<span>${G.length} lead${G.length===1?'':'s'}${v?' · '+gbp(v):''}${late?' · <em>'+late+' need'+(late===1?'s':'')+' attention</em>':''}</span></td></tr>`+G.map(row).join(''); }).join(''); })()}
            </tbody></table></div>`}`;
      const q=s=>el.querySelector(s);
      el.querySelectorAll('[data-lxsc]').forEach(b=>b.onclick=()=>{ S.scope=b.dataset.lxsc; S.owner=''; persist(); draw(); });
      el.querySelectorAll('[data-lxvw]').forEach(b=>b.onclick=()=>{ S.view=b.dataset.lxvw; persist(); draw(); });
      const qi=q('[data-lxq]'); qi.oninput=()=>{ S.q=qi.value; const p=qi.selectionStart; draw(); const n=q('[data-lxq]'); n.focus(); n.setSelectionRange(p,p); };
      q('[data-lxft]').onchange=e=>{ S.type=e.target.value; persist(); draw(); }; q('[data-lxfs]').onchange=e=>{ S.src=e.target.value; persist(); draw(); };

      el.querySelectorAll('[data-lxsort]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxsort, go=()=>{ S.sort={key:k,dir:S.sort.key===k?(S.sort.dir==='asc'?'desc':'asc'):(['company','owner','type','source','next'].includes(k)?'asc':'desc')}; persist(); draw(); };
        if(S.sort.key!=='custom') return go();
        const M=modal('Sort the list?','The list is in your own order',`<p style="margin:0;font-size:14px;line-height:1.55">Sorting by <b>${esc((COLS.find(c=>c[0]===k)||[])[1])}</b> changes the order you’ve set by dragging. Your order is saved, so you can go back to it with <b>Back to your order</b>.</p>`,`<button class="lx-btn ghost" data-lxmx>Keep my order</button><button class="lx-btn" data-lxok>Sort by ${esc((COLS.find(c=>c[0]===k)||[])[1])}</button>`);
        M.q('[data-lxok]').onclick=()=>{ M.close(); go(); }; });
      const mo=q('[data-lxmyorder]'); if(mo) mo.onclick=()=>{ S.sort={key:'custom'}; persist(); draw(); };
      // list rows: drag to set your own order
      const rows=[...el.querySelectorAll('[data-lxrow]')], clr=()=>rows.forEach(x=>x.classList.remove('lx-before','lx-after'));
      rows.forEach(tr=>{ tr.addEventListener('dragstart',e=>{ e.dataTransfer.setData('text/plain',tr.dataset.lxrow); e.dataTransfer.effectAllowed='move'; tr.classList.add('drag'); });
        tr.addEventListener('dragend',()=>{ tr.classList.remove('drag'); clr(); });
        tr.addEventListener('dragover',e=>{ e.preventDefault(); clr(); const r=tr.getBoundingClientRect(); tr.classList.add(e.clientY<r.top+r.height/2?'lx-before':'lx-after'); });
        tr.addEventListener('drop',e=>{ e.preventDefault(); const id=e.dataTransfer.getData('text/plain'); const before=tr.classList.contains('lx-before'); clr(); if(!id||id===tr.dataset.lxrow) return;
          const shown=sortList(filt()).map(l=>l.id).filter(x=>x!==id); let at=shown.indexOf(tr.dataset.lxrow); if(!before) at++; shown.splice(at,0,id);
          const rest=S.order.filter(x=>!shown.includes(x)); S.order=shown.concat(rest); S.sort={key:'custom'}; persist(); draw(); toast('Your order is saved'); }); });
      const gp=q('[data-lxgrp]'); if(gp) gp.onchange=()=>{ S.group=gp.value; persist(); draw(); };
      q('[data-lxfb]').onclick=e=>{ e.stopPropagation(); fOpen=!fOpen; draw(); };
      const pop=q('.lx-fpop'); if(pop){ pop.onclick=e=>e.stopPropagation();
        pop.querySelectorAll('input[data-fs]').forEach(i=>i.onchange=()=>{ const v=[...pop.querySelectorAll('input[data-fs]:checked')].map(x=>x.value); S.stages=v.length?v:OPEN_STAGES.slice(); persist(); draw(); });
        pop.querySelectorAll('input[data-fr]').forEach(i=>i.onchange=()=>{ S.ratings=[...pop.querySelectorAll('input[data-fr]:checked')].map(x=>x.value); persist(); draw(); });
        pop.querySelectorAll('input[data-ff]').forEach(i=>i.onchange=()=>{ S.flags=[...pop.querySelectorAll('input[data-ff]:checked')].map(x=>x.value); persist(); draw(); });
        pop.querySelector('[data-fpo]').onchange=e=>{ S.owner=e.target.value; if(S.owner) S.scope='team'; persist(); draw(); };
        pop.querySelector('[data-fpt]').onchange=e=>{ S.type=e.target.value; persist(); draw(); }; pop.querySelector('[data-fps]').onchange=e=>{ S.src=e.target.value; persist(); draw(); };
        pop.querySelectorAll('[data-fpre]').forEach(b=>b.onclick=()=>{ S.stages=b.dataset.fpre==='all'?STAGES.map(x=>x[0]):b.dataset.fpre==='open'?DEF_STAGES.slice():b.dataset.fpre.split(','); persist(); draw(); });
        pop.querySelector('[data-fclear]').onclick=()=>{ reset(); persist(); draw(); };
        pop.querySelector('[data-fpd]').onchange=e=>{ S.date=e.target.value; persist(); draw(); };
        pop.querySelectorAll('[data-fpdf],[data-fpdt]').forEach(i=>i.onchange=()=>{ S.dFrom=(pop.querySelector('[data-fpdf]')||{}).value||''; S.dTo=(pop.querySelector('[data-fpdt]')||{}).value||''; persist(); draw(); });
        pop.querySelector('[data-fdone]').onclick=()=>{ fOpen=false; draw(); }; }
      el.querySelectorAll('[data-lxchip]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxchip; if(k==='all') reset(); else if(k==='stages') S.stages=DEF_STAGES.slice(); else if(k==='date'){ S.date=''; S.dFrom=''; S.dTo=''; } else if(k==='type') S.type=''; else if(k==='owner') S.owner=''; else if(k==='src') S.src=''; else if(k[0]==='r') S.ratings=S.ratings.filter(x=>x!==k.slice(2)); else S.flags=S.flags.filter(x=>x!==k.slice(2)); persist(); draw(); });
      el.querySelectorAll('[data-lxmore]').forEach(b=>b.onclick=()=>{ S.view='list'; S.stages=[b.dataset.lxmore]; persist(); draw(); });
      el.querySelectorAll('[data-lxk]').forEach(b=>b.onclick=()=>{ const k=b.dataset.lxk; S.stages=k==='open'?OPEN_STAGES.slice():[k]; persist(); draw(); });
      q('[data-lxnew]').onclick=()=>quickAdd({},l=>{ draw(); open(l.id); });
      q('[data-lxset]').onclick=()=>settingsModal(draw);
      el.querySelectorAll('[data-lxopen]').forEach(b=>{ b.addEventListener('click',()=>open(b.dataset.lxopen)); b.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(b.dataset.lxopen); } }); });
      // drag and drop between columns
      // drag a card within its column to reorder it, or onto another column to move it (dropped where you let go)
      const clear=()=>el.querySelectorAll('.lx-before,.lx-after').forEach(x=>x.classList.remove('lx-before','lx-after'));
      el.querySelectorAll('[data-lxid]').forEach(c=>{ c.addEventListener('dragstart',e=>{ e.dataTransfer.setData('text/plain',c.dataset.lxid); e.dataTransfer.effectAllowed='move'; c.classList.add('drag'); }); c.addEventListener('dragend',()=>{ c.classList.remove('drag'); clear(); }); });
      const target=(col,e)=>{ const cards=[...col.querySelectorAll('[data-lxid]')].filter(x=>!x.classList.contains('drag')); return cards.find(x=>{ const r=x.getBoundingClientRect(); return e.clientY<r.top+r.height/2; })||null; };
      el.querySelectorAll('[data-lxcol]').forEach(col=>{ col.addEventListener('dragover',e=>{ e.preventDefault(); col.classList.add('over'); clear(); const t=target(col,e); if(t) t.classList.add('lx-before'); else { const L2=[...col.querySelectorAll('[data-lxid]')].filter(x=>!x.classList.contains('drag')); if(L2.length) L2[L2.length-1].classList.add('lx-after'); } });
        col.addEventListener('dragleave',e=>{ if(!col.contains(e.relatedTarget)){ col.classList.remove('over'); clear(); } });
        col.addEventListener('drop',e=>{ e.preventDefault(); col.classList.remove('over'); const id=e.dataTransfer.getData('text/plain'); if(!id) return; const t=target(col,e); clear();
          const ids=[...col.querySelectorAll('[data-lxid]')].map(x=>x.dataset.lxid).filter(x=>x!==id), at=t?ids.indexOf(t.dataset.lxid):ids.length; ids.splice(at<0?ids.length:at,0,id);
          const rerank=()=>{ const o=db(); ids.forEach((x,i)=>{ const l=o.items.find(y=>y.id===x); if(l) l.rank=i; }); save(o); draw(); };
          const k=col.dataset.lxcol; if(get(id).stage===k) rerank(); else move(id,k,()=>{ if(get(id).stage===k) rerank(); else draw(); }); }); });
    };
    onChange=draw; draw();
    const hl=location.hash.match(/lead=(L-\d+)/); if(hl) open(hl[1]); if(/[#&]new\b/.test(location.hash)) quickAdd({},l=>{ draw(); open(l.id); });
    window.addEventListener('hashchange',()=>{ const m=location.hash.match(/lead=(L-\d+)/); if(m) return open(m[1]); if(/[#&]new\b/.test(location.hash)) return quickAdd({},l=>{ draw(); open(l.id); }); fromHash(); draw(); });
    window.addEventListener('storage',e=>{ if(e.key===KEY) draw(); }); }

  /* ---------- settings ---------- */
  function settingsModal(done){ const s=settings(), inbox='leads@'+DIST().toLowerCase().replace(/[^a-z0-9]+/g,'')+'.merchsmith.com';
    const M=modal('Lead settings','For everyone at '+DIST(),`
      <div class="lx-g2"><label class="lx-f"><span>Reply within</span><select data-lxsh>${[[4,'4 hours'],[8,'8 hours'],[24,'1 day'],[48,'2 days']].map(([v,t])=>`<option value="${v}"${+s.replyHours===v?' selected':''}>${t}</option>`).join('')}</select><small>New leads older than this are flagged and shown on the Dashboard.</small></label>
        <label class="lx-f"><span>Website enquiries go to</span><select data-lxsr><option value="unassigned"${s.route==='unassigned'?' selected':''}>Unassigned (anyone can pick up)</option><option value="am"${s.route==='am'?' selected':''}>The customer’s account manager, if known</option><option value="round"${s.route==='round'?' selected':''}>Account managers in turn</option>${team().map(u=>`<option${s.route===u.n?' selected':''}>${esc(u.n)}</option>`).join('')}</select></label></div>
      <div class="lx-f"><span>Forward enquiries by email</span><div class="lx-note" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><code style="font-size:13px;font-weight:700">${esc(inbox)}</code><button type="button" class="lx-btn ghost sm" data-lxcopy>Copy</button></div><small>Forward any enquiry email here, or set your website’s sales@ address to forward a copy, and it becomes a lead. The sender is matched to a customer when we recognise them.</small></div>
      <label class="lx-f" style="flex-direction:row;gap:10px;align-items:center"><input type="checkbox" data-lxar${s.autoReply?' checked':''} style="width:auto"> <span>Send an automatic reply to website enquiries</span></label>
      <label class="lx-f"><span>Automatic reply</span><textarea data-lxat rows="3">${esc(s.autoText)}</textarea></label>
      <div class="lx-g3"><label class="lx-f"><span>Suggest Gone quiet after</span><select data-lxqd>${[7,10,14,21,30].map(v=>`<option value="${v}"${+s.quietDays===v?' selected':''}>${v} days</option>`).join('')}</select><small>With no activity on a Project Created lead.</small></label>
        <label class="lx-f"><span>Won on the board</span><select data-lxbd>${[7,14,30,60].map(v=>`<option value="${v}"${+s.boardDays===v?' selected':''}>Last ${v} days</option>`).join('')}</select><small>Older ones are in List.</small></label>
        <label class="lx-f"><span>Chase 1</span><select data-lxc1>${[[4,'4 hours'],[8,'8 hours'],[24,'24 hours'],[48,'2 days']].map(([v,t])=>`<option value="${v}"${+s.chase1Hours===v?' selected':''}>${t} after</option>`).join('')}</select><small>After the lead goes quiet.</small></label>
        <label class="lx-f"><span>Chase 2</span><select data-lxc2>${[3,5,7,10].map(v=>`<option value="${v}"${+s.chase2Days===v?' selected':''}>${v} days after</option>`).join('')}</select><small>Then it suggests Lost.</small></label></div>
      <label class="lx-f"><span>Reasons for closing a lead</span><textarea data-lxcrs rows="3">${esc(s.closeReasons.join('\n'))}</textarea><small>One per line. Closed leads aren’t counted as won or lost.</small></label>
      <label class="lx-f"><span>Reasons for losing a lead</span><textarea data-lxlr rows="3">${esc(s.lostReasons.join('\n'))}</textarea><small>One per line.</small></label>`,
      `<button class="lx-btn ghost" data-lxmx>Cancel</button><button class="lx-btn" data-lxok>Save settings</button>`);
    M.q('[data-lxcopy]').onclick=()=>{ try{ navigator.clipboard.writeText(inbox); }catch(e){} toast('Address copied'); };
    M.q('[data-lxok]').onclick=()=>{ const o=db(); o.settings=Object.assign({},o.settings,{replyHours:+M.q('[data-lxsh]').value,route:M.q('[data-lxsr]').value,autoReply:M.q('[data-lxar]').checked,autoText:M.q('[data-lxat]').value.trim(),
      lostReasons:M.q('[data-lxlr]').value.split('\n').map(x=>x.trim()).filter(Boolean),quietDays:+M.q('[data-lxqd]').value,boardDays:+M.q('[data-lxbd]').value,chase1Hours:+M.q('[data-lxc1]').value,chase2Days:+M.q('[data-lxc2]').value,
      closeReasons:M.q('[data-lxcrs]').value.split('\n').map(x=>x.trim()).filter(Boolean)}); if(!o.settings.closeReasons.length) o.settings.closeReasons=DEFSET.closeReasons.slice(); if(!o.settings.lostReasons.length) o.settings.lostReasons=DEFSET.lostReasons.slice(); save(o); M.close(); toast('Settings saved'); done&&done(); }; }

  /* ---------- Organisations: a customer's leads ---------- */
  function custSectionHTML(c){ if(!c) return ''; style(); seed(); const L=live().filter(l=>l.custId===c.id), open=L.filter(l=>!DONE.includes(l.stage));
    return `<div class="dwr-sec lx-csec" data-lxcsec="${esc(c.id)}"><div class="sec-hd"><h4>Leads${open.length?' · '+open.length+' open':''}</h4><button class="editbtn" data-lxlog="${esc(c.id)}">Log a lead</button></div>
      ${L.length?L.slice(0,5).map(l=>`<a class="lx-li" href="${PAGE}#lead=${esc(l.id)}">${av(l.owner)}<b>${esc(l.subject)}</b><span class="lx-tag ${l.stage==='won'?'ok':l.stage==='lost'?'late':''}">${esc(SL(l.stage))}</span></a>`).join('')
        :'<p style="font-size:12.5px;color:var(--muted);margin:2px 0 0">No enquiries logged. When they email or call about new work, log it here so it isn’t missed.</p>'}</div>`; }
  function wire(root){ if(!root) return; root.querySelectorAll('[data-lxlog]').forEach(b=>b.onclick=()=>{ const c=cust(b.dataset.lxlog);
    quickAdd({custId:c.id,type:'existing'},l=>{ const s=root.querySelector(`[data-lxcsec="${CSS.escape(c.id)}"]`); if(s){ const t=document.createElement('div'); t.innerHTML=custSectionHTML(c); s.replaceWith(t.firstElementChild); wire(root); } toast('Lead logged',['Open lead',PAGE+'#lead='+l.id]); }); }); }

  try{ seed(); seed2(); seed3(); seed4(); }catch(e){}
  return {welcomeBack,mount,all,live,get,create,fromWeb,fromEmail,fromCustomer,needReply,overdue,custSectionHTML,wire,quickAdd,open,STAGES,settings};
})();
