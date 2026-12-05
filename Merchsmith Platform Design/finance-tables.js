/* finance-tables.js — Billing & payments → Customer invoices / Supplier invoices tables (Oct 2026).
   Same look and behaviour as the Orders table: KPI tiles (click to filter), filter chip rows, search,
   dropdowns, issued-date range, sortable columns, row selection with bulk actions, CSV export.
   Reads: ms-orders, ms-order-ops, ms-two-lane (+ MSFIN registers). Writes:
     ms-fin-paid  {invoiceNo: {at,by,method,ref}}           customer payments recorded here
     ms-fin-rem   {invoiceNo: [{at,by}]}                     reminders sent
     ms-fin-sup   {poNo: {approved:{at,by}, paid:{at,by,ref}, due}}   supplier invoice approval / payment
     ms-fin-tbl   table state (filters, sort) per table
   window.MSFINT: cust(el) · sup(el) */
window.MSFINT=window.MSFINT||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const gbp=n=>(n<0?'−':'')+'£'+Math.abs(Math.round((+n||0)*100)/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const DAY=864e5, today=()=>{ const d=new Date(); d.setHours(0,0,0,0); return d; };
  const fD=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const iso=d=>{ const x=new Date(d); return isNaN(x)?'':x.toISOString().slice(0,10); };
  const who=()=>{ try{ return (window.MSChat&&MSChat.me&&MSChat.me().name)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const toast=m=>{ if(window.MStoast) return MStoast(m); const t=document.createElement('div'); t.textContent=m; t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#101828;color:#fff;font:600 13.5px Mulish,sans-serif;padding:11px 18px;border-radius:11px;z-index:3000'; document.body.appendChild(t); setTimeout(()=>t.remove(),2400); };
  const I={recv:'<path d="M4 13.5h4l1.5 2.5h5l1.5-2.5h4"/><path d="M4 13.5 6.3 7H9M15 7h2.7L20 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M12 3v8M9 8l3 3 3-3"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',check:'<path d="m5 12 5 5 9-10"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'};
  const ic=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||15}" height="${s||15}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  const hue=n=>[...String(n||'?')].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360, ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const logo=(n,sz)=>{ sz=sz||28; if(window.MSLOGOS&&MSLOGOS.has&&MSLOGOS.has(n)) return `<span class="fx-logo" style="width:${sz}px;height:${sz}px">${MSLOGOS.svg(n,sz)}</span>`; return `<span class="fx-logo ini" style="width:${sz}px;height:${sz}px;background:hsl(${hue(n)} 45% 42%)">${esc(ini(n))}</span>`; };
  const av=(n,sz)=>{ sz=sz||22; if(window.MSPEOPLE&&MSPEOPLE.avHTML){ try{ return `<span class="fx-av" style="width:${sz}px;height:${sz}px">${MSPEOPLE.avHTML({n},sz)}</span>`; }catch(e){} } return `<span class="fx-av ini" style="width:${sz}px;height:${sz}px;background:hsl(${hue(n)} 40% 48%)">${esc(ini(n))}</span>`; };
  const custId=r=>r.o.customer||r.cust;
  const AMS0=['Jess Doyle','Cara Lyon','Ben Shaw','Tom Reed'];
  const handler=o=>{ if(o.handledBy) return o.handledBy; const id=o.customer||o.customerName||'citrix'; try{ if(window.MSAM&&MSAM.get){ const u=MSAM.get(id); if(u&&u.n) return u.n; } }catch(e){}
    const T=((window.ORG_DATA&&ORG_DATA.mojoTeams)||[]).flatMap(t=>t.users||[]).filter(u=>/account/i.test(u.role||'')&&u.status!=='deactivated').map(u=>u.n), A=T.length?T:AMS0;
    return A[[...String(id)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%A.length]; };
  const L_org=(id,name,sz)=>`<span class="fx-ent"><span class="fx-lk2" data-ocust="${esc(id)}" role="button" tabindex="0" title="View ${esc(name)}">${logo(name,sz)}<b>${esc(name)}</b></span></span>`;
  const L_sup=(name,sz)=>`<span class="fx-ent"><span class="fx-lk2" data-osupp="${esc(name)}" role="button" tabindex="0" title="View ${esc(name)}">${logo(name,sz)}<b>${esc(name)}</b></span></span>`;
  const L_per=(name,org,sz)=>name?`<span class="fx-lk2 fx-per" data-operson="${esc(name)}" data-oporg="${esc(org||'')}" role="button" tabindex="0" title="View ${esc(name)}">${av(name,sz)}<span>${esc(name)}</span></span>`:'';
  const projHref=p=>/autumn giveaways/i.test(p||'')?'Merchsmith Project - Autumn Giveaways.html':'Merchsmith Distributor Projects.html#q='+encodeURIComponent(p||'');
  // bulk emails use the Orders table composer (bulk-mail.js · MSBULK), loaded here if the page doesn't have it
  const withBulk=fn=>{ if(window.MSBULK) return fn(MSBULK); let s=document.querySelector('script[src*="bulk-mail.js"]'); if(!s){ s=document.createElement('script'); s.src='bulk-mail.js?v=3'; document.body.appendChild(s); } s.addEventListener('load',()=>window.MSBULK?fn(MSBULK):toast('Email isn’t available on this page')); };
  const dueTxt=r=>r.st==='overdue'?'overdue since '+fD(r.due)+' ('+r.odays+' day'+(r.odays===1?'':'s')+')':r.due?'due '+fD(r.due):'due now';
  /* ---------- remittance advice (Dec 2026) ----------
     Made when a supplier payment is recorded (here, or brought back from the accounting app): one per supplier per payment,
     numbered REM-<SUP>-<yymmdd>[-n]. Store ms-remits [{no,sup,at,method,ref,source,by,createdAt,items:[{po,inv,invAt,details,orderId,li,amount}],total,sent}].
     ms-fin-sup[po].paid.rem = its number. Sent with the shared bulk composer (bulk-mail.js); View opens the remittance preview. */
  const REMS=()=>J('ms-remits',[]);
  const remOf=no=>REMS().find(x=>x.no===no)||null;
  function makeRemit(sp,rows,at,ref,by,source){ const L=REMS(), base='REM-'+String(sp).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()+'-'+String(at).slice(0,10).replace(/-/g,'').slice(2); let no=base, n=1; while(L.some(x=>x.no===no)) no=base+'-'+(++n);
    const items=rows.map(r=>{ const a=nvt(+(r.inv&&r.inv.amount)||0,r); return {po:r.po,inv:(r.inv&&r.inv.no)||r.po,invAt:r.inv&&r.inv.at||'',details:(r.items||[]).join(', '),orderId:r.o&&r.o.id,oref:r.o&&r.o.ref,li:r.li,item:(r.items||[])[0]||'',net:a.net,vat:a.vat,amount:a.gross}; });
    const rec={no,sup:sp,at,method:'Bank transfer (BACS)',ref:ref||'',source:source||'',by,createdAt:new Date().toISOString(),items,total:Math.round(items.reduce((a,i)=>a+i.amount,0)*100)/100,sent:null};
    L.unshift(rec); P('ms-remits',L); const S=J('ms-fin-sup',{}); rows.forEach(r=>{ if(S[r.po]&&S[r.po].paid) S[r.po].paid.rem=no; }); P('ms-fin-sup',S); return rec; }
  const remDoc=R=>({no:R.no,date:fD(R.at),method:R.method,payRef:R.ref||R.no,supplier:R.sup,ledger:R.items.map(i=>({date:i.invAt?fD(i.invAt):'',type:'Invoice',no:i.inv,details:i.details+(i.oref?' · order '+i.oref:''),po:i.po,amount:i.amount,deduct:0,paid:i.amount}))});
  function viewRemit(no){ const R=remOf(no); if(!R) return toast('Remittance advice not found'); try{ localStorage.setItem('ms-rem-doc',JSON.stringify(remDoc(R))); }catch(e){} window.open('Merchsmith Remittance Advice Preview.html','_blank'); }
  const markSent=(no,sent)=>{ const L=REMS(), R=L.find(x=>x.no===no); if(R){ R.sent=sent; (R.log=R.log||[]).push(sent); P('ms-remits',L); } };
  // email (or chat) one remittance per supplier through the Orders-table composer
  function sendRemits(recs,after){ recs=recs.filter(Boolean); if(!recs.length) return; withBulk(B=>{ const by=B.meN();
    B.compose({title:'Send remittance advice',from:B.meP(),intro:'One message per supplier, with their remittance advice attached. Check and edit before sending.',empty:'',skipped:[],
      groups:recs.map(R=>{ const to=[...new Map(R.items.map(i=>B.supTo(i.item,R.sup)).filter(Boolean).map(c=>[c.email,c])).values()];
        return {R,sp:R.sup,title:R.sup,sub:R.no+' · '+gbp(R.total)+' · '+R.items.length+' invoice'+(R.items.length>1?'s':''),attach:[R.no+'.pdf'],
          em:{to,cc:[],sug:B.supList(R.sup).filter(c=>!to.some(t=>t.email===c.email)).map(c=>({n:c.n,email:c.email,why:c.role||''})),subject:'Remittance advice '+R.no+' · '+gbp(R.total)},
          ctx:{first:B.firstN((to[0]||{}).n),company:R.sup,project:'',neededBy:''},
          text:`Hi ${R.sup} team,\n\nWe’ve paid ${gbp(R.total)} by bank transfer on ${fD(R.at)}${R.ref?' (reference '+R.ref+')':''}. It covers:\n\n${R.items.map(i=>`• Invoice ${i.inv} · ${i.po}${i.oref?' · order '+i.oref:''} · ${gbp(i.amount)}`).join('\n')}\n\nThe remittance advice ${R.no} is attached.\n\nThanks,\n${by}`}; }),
      send:(Gs,via)=>{ Gs.forEach(g=>{ markSent(g.R.no,{at:new Date().toISOString(),by,via,to:B.emailsIn(g.to).join(', ')});
          [...new Set(g.R.items.map(i=>i.orderId).filter(Boolean))].forEach(id=>{ const o=(J('ms-orders',[]).find(z=>z.id===id)); if(!o) return; if(via==='chat') B.postCmt(id,'supplier:'+g.R.sup,g.text,by); B.logOrder(o,'Remittance advice '+g.R.no+' ('+gbp(g.R.total)+') sent to '+g.R.sup+' by '+B.viaLog(g,via),by); });
          if(via==='chat') B.notify('supplier','Remittance advice '+g.R.no+' · '+gbp(g.R.total),g.text,'Merchsmith Supplier Portal.html'); }); if(after) after(); },
      done:(Gs,via)=>'Remittance advice sent to '+Gs.length+' supplier'+(Gs.length>1?'s':'')+' by '+B.viaTxt(via)}); }); }
  // customer documents: the order page renders the real document in a new tab (#dl=doc:<key>), ready to print or save as PDF; this page stays put
  // customer documents open in a viewer over Finance (no navigation): the order page renders the real document in a hidden frame,
  // its print hook (__docCapture) hands the finished HTML back, and it's shown here with Print / Save as PDF
  function openDoc(r){ const w=document.createElement('div'); w.className='fx-cw'; const T=r.kind+' '+r.no;
    w.innerHTML=`<div class="fx-cwm fx-docv" role="dialog" aria-modal="true" aria-label="${esc(T)}"><div class="fx-cwh"><div><b>${esc(T)}</b><span>${esc(r.cust)} · order ${esc(r.o.ref)} · ${gbp(r.gross)}</span></div><span style="display:flex;gap:8px;align-items:center"><button type="button" class="fx-btn" data-dvp disabled>Print / Save as PDF</button><button type="button" class="fx-x" data-dvx aria-label="Close">${ic('x',18)}</button></span></div><div class="fx-dvb"><div class="fx-cwnone" data-dvl><b>Opening ${esc(T)}…</b></div></div></div>`;
    document.body.appendChild(w); const fr=document.createElement('iframe'); fr.setAttribute('aria-hidden','true'); fr.style.cssText='position:fixed;left:-10000px;top:0;width:1200px;height:900px;border:0;visibility:hidden';
    const close=()=>{ w.remove(); fr.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.querySelector('[data-dvx]').onclick=close;
    const fail=()=>{ const l=w.querySelector('[data-dvl]'); if(l) l.innerHTML='<b>This document couldn’t be opened here.</b><span>Open it from the order’s Documents panel instead.</span>'; fr.remove(); };
    const show=html=>{ const b=w.querySelector('.fx-dvb'); b.innerHTML='<iframe class="fx-dvf" title="'+esc(T)+'"></iframe>'; const v=b.querySelector('iframe'); v.srcdoc=html; const pb=w.querySelector('[data-dvp]'); pb.disabled=false; pb.onclick=()=>{ try{ if(window.MSDOCNAME) MSDOCNAME.print(v.contentWindow,v.contentDocument.title||T); else { v.contentWindow.focus(); v.contentWindow.print(); } }catch(e){ toast('Use your browser’s print to save as PDF'); } }; setTimeout(()=>fr.remove(),50); };
    document.body.appendChild(fr); fr.src='Merchsmith Orders.html#order='+encodeURIComponent(r.o.id);
    let n=0; const iv=setInterval(()=>{ let cw=null, el=null; try{ cw=fr.contentWindow; el=cw&&cw.document&&cw.document.querySelector('[data-doc="'+r.dk.replace(/"/g,'')+'"]'); }catch(e){ clearInterval(iv); return fail(); }
      if(el){ clearInterval(iv); cw.__docCapture=html=>{ show(html); }; try{ el.click(); }catch(e){ fail(); } return; }
      if(++n>120){ clearInterval(iv); fail(); } },100); }
  // supplier PO and invoice amounts are entered ex VAT; VAT at the order's rate (20% unless set)
  const sVR=r=>r.o&&r.o.vatRate!=null?+r.o.vatRate:0.2, r2s=n=>Math.round((+n||0)*100)/100;
  const nvt=(net,r)=>{ const v=r2s(net*sVR(r)); return {net:r2s(net),vat:v,gross:r2s(net+v)}; };
  const nvtHTML=(net,r)=>{ const a=nvt(net,r); return `<span class="fx-nvt"><small>Net ${gbp(a.net)}</small><small>VAT ${gbp(a.vat)}</small><b>${gbp(a.gross)}</b></span>`; };
  const nvtSum=(L,f)=>{ const a=L.reduce((t,r)=>{ const v=f(r); if(v==null) return t; const z=nvt(v,r); return {net:t.net+z.net,vat:t.vat+z.vat,gross:t.gross+z.gross}; },{net:0,vat:0,gross:0}); return `<span class="fx-nvt"><small>Net ${gbp(a.net)}</small><small>VAT ${gbp(a.vat)}</small><b>${gbp(a.gross)}</b></span>`; };
  /* ---------- customer statements (Dec 2026) ----------
     Statement of account per customer, from the same rows as the Customer invoices table (rendered by proforma-doc.js kind:'soa'
     via Merchsmith Statement of Account Preview.html, live data in ms-soa-doc). Sent with the shared composer, or on a schedule.
     Store ms-stmt {auto,freq:'monthly'|'fortnightly'|'weekly',day,wd,overdueOnly,ccAM,skip:[cid],since,lastRun,log:[{cid,no,at,by,via,to,auto,bal}]} */
  const STK='ms-stmt', STD={rcpt:{},auto:false,freq:'monthly',day:1,wd:1,overdueOnly:false,ccAM:true,skip:[],per:{},runs:{},since:'',lastRun:'',log:[]};
  const stGet=()=>Object.assign({},STD,J(STK,{})), stSet=v=>P(STK,v);
  const custOf=cid=>((window.ORG_DATA&&ORG_DATA.customers)||[]).find(c=>c.id===cid)||{id:cid,name:cid};
  // open balance per customer (invoices and pro formas not paid; credit notes listed but not owed)
  function owing(){ const M={}; custRows().forEach(r=>{ const cid=r.o.customer||'citrix', m=M[cid]=M[cid]||{cid,name:r.cust,rows:[],open:0,over:0,n:0};
      m.rows.push(r); if(r.kind!=='Credit note'&&!r.paid){ const b=r.bal!=null?+r.bal:+r.gross||0; m.open+=b; m.n++; if(r.st==='overdue') m.over+=b; } });
    return Object.values(M).map(m=>Object.assign(m,{open:r2s(m.open),over:r2s(m.over)})).filter(m=>m.open>0.004).sort((a,b)=>b.over-a.over||b.open-a.open); }
  function soaDoc(cid){ const C=custOf(cid), R=custRows().filter(r=>(r.o.customer||'citrix')===cid).sort((x,y)=>(x.issued||0)-(y.issued||0)), t0=new Date(), d=x=>x?fD(x):'';
    const L=[], ag={current:0,d30:0,d60:0,d90:0,d90p:0}; R.forEach(r=>{ const cr=r.kind==='Credit note', g=Math.abs(+r.gross||0), open=cr?0:r.paid?0:(r.bal!=null?+r.bal:g);
      L.push({date:d(r.issued),type:r.kind==='Invoice'?'VAT invoice':r.kind,no:r.no,details:[r.what,r.proj].filter(Boolean).join(' · '),due:cr?'':r.paid?'Paid':d(r.due),debit:cr?0:g,credit:cr?g:0,note:r.st==='overdue'?'Overdue '+r.odays+' day'+(r.odays===1?'':'s'):r.st==='part'?'Part paid':'',tone:r.st==='overdue'?'r':r.st==='part'?'a':''});
      const pa=r.paid?g:(+r.paidAmt||0); if(!cr&&pa>0.004) L.push({date:d(r.paid&&r.paid.at||r.issued),type:'Payment',no:(r.paid&&r.paid.ref)||'Payment',details:(r.paid&&r.paid.method)||'Payment received',credit:pa});
      if(open>0.004){ const od=r.due?Math.floor((t0-r.due)/DAY):0; ag[od<=0?'current':od<=30?'d30':od<=60?'d60':od<=90?'d90':'d90p']+=open; } });
    Object.keys(ag).forEach(k=>ag[k]=r2s(ag[k])); let acct={}; try{ acct=(J('ms-cust-account',{})[cid])||{}; }catch(x){}
    const fin=window.MSBULK?MSBULK.custUsers(cid,C.name).find(u=>/financ|account/i.test((u.role||'')+' '+(u.title||''))):null;
    return {kind:'soa',no:'SOA-'+String(cid).toUpperCase()+'-'+t0.toISOString().slice(2,10).replace(/-/g,''),date:d(t0),period:'All open items and recent activity',accountNo:acct.accountNo||String(cid).toUpperCase()+'-0042',terms:acct.terms||C.paymentTerms||'30 days from invoice',creditLimit:+acct.creditLimit||+(String(C.creditLimit||'').replace(/[^\d.]/g,''))||0,
      customer:{name:C.name||(R[0]&&R[0].cust)||cid,lines:[C.addr1,C.addr2,C.city,C.postcode].filter(Boolean),fao:acct.invoiceTo||(fin?fin.n+', Accounts':'')},contactName:(R[0]&&R[0].am)||who(),contactEmail:'',payLink:window.MSPAY?'pay.mojopromotions.co.uk':'',ageing:ag,ledger:L}; }
  function soaView(cid){ const D=soaDoc(cid); try{ localStorage.setItem('ms-soa-doc',JSON.stringify(D)); }catch(e){}
    const w=document.createElement('div'); w.className='fx-cw'; w.style.zIndex=1750; w.innerHTML=`<div class="fx-cwm fx-docv" role="dialog" aria-modal="true" aria-label="Statement ${esc(D.no)}"><div class="fx-cwh"><div><b>Statement · ${esc(D.customer.name)}</b><span>${esc(D.no)} · ${esc(D.date)}</span></div><span style="display:flex;gap:8px;align-items:center"><button type="button" class="fx-btn" data-dvp>Print / Save as PDF</button><button type="button" class="fx-x" data-dvx aria-label="Close">${ic('x',18)}</button></span></div><div class="fx-dvb"><iframe class="fx-dvf" title="Statement ${esc(D.no)}" src="Merchsmith Statement of Account Preview.html?embed=1"></iframe></div></div>`;
    document.body.appendChild(w); const close=()=>{ w.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.querySelector('[data-dvx]').onclick=close;
    w.querySelector('[data-dvp]').onclick=()=>{ try{ const f=w.querySelector('iframe').contentWindow; if(window.MSDOCNAME&&window.MSPRO&&MSPRO.fileName) MSDOCNAME.print(f,MSPRO.fileName(D)); else { f.focus(); f.print(); } }catch(e){ toast('Use your browser’s print to save as PDF'); } }; }
  const stLog=(e)=>{ const S=stGet(); S.log=[e].concat(S.log||[]).slice(0,300); stSet(S); };
  const stLast=cid=>(stGet().log||[]).find(e=>e.cid===cid)||null;
  // who gets a customer's statement: chosen people at that organisation (S.rcpt[cid]=[{n,email}]), else their accounts / finance people, else the main contact
  const orgUsers=cid=>{ const C=custOf(cid), U=(C.teams||[]).flatMap(t=>(t.users||[]).map(u=>({n:u.n,email:u.email,title:u.title||u.role||'',team:t.name||'',status:u.status}))).filter(u=>u.email&&u.status!=='deactivated');
    if(C.contactEmail&&!U.some(u=>u.email===C.contactEmail)) U.unshift({n:C.contactName||C.name,email:C.contactEmail,title:'Main contact',team:''}); return U; };
  const stRcpt=(S,cid)=>{ const R=(S.rcpt||{})[cid]; if(R&&R.length) return R; const U=orgUsers(cid), fin=U.filter(u=>/financ|account/i.test(u.title+' '+u.team)); const C=custOf(cid);
    return (fin.length?fin:C.contactEmail?[{n:C.contactName||'',email:C.contactEmail}]:U.slice(0,1)).map(u=>({n:u.n,email:u.email})); };
  // send now: one message per customer through the Orders-table composer, statement attached, finance people as the recipients
  function sendStatements(list,after){ if(!list.length) return; withBulk(B=>{ const by=B.meN(), S=stGet();
    B.compose({title:'Send statements',from:B.meP(),intro:'One statement per customer, sent to their accounts contact with the statement attached and a link to pay. Check and edit before sending.',empty:'',skipped:[],
      groups:list.map(m=>{ const C=custOf(m.cid), U=B.custUsers(m.cid,m.name), fin=U.filter(u=>/financ|account/i.test((u.role||'')+' '+(u.title||''))), main=C.contactEmail?{n:C.contactName||'',email:C.contactEmail}:null;
        const to=stRcpt(S,m.cid), D=soaDoc(m.cid), am=S.ccAM?B.amSug(m.cid):[];
        const hiN=(to[0]&&to[0].n&&to[0].n!==m.name&&to[0].n!==C.name)?B.firstN(to[0].n):'there', ag=D.ageing, agl=[['Not yet due',ag.current],['1–30 days overdue',ag.d30],['31–60 days',ag.d60],['61–90 days',ag.d90],['Over 90 days',ag.d90p]].filter(x=>x[1]>0.004);
        return {m,D,title:m.name,sub:gbp(m.open)+' outstanding'+(m.over>0.004?' · '+gbp(m.over)+' overdue':'')+' · '+m.n+' document'+(m.n>1?'s':''),attach:[D.no+'.pdf'],
          em:{to,cc:am.map(a=>({n:a.n,email:a.email})),sug:U.filter(u=>!to.some(t=>t.email===u.email)).slice(0,4).map(u=>({n:u.n,email:u.email,why:u.title||u.role||''})),subject:'Statement of account · '+m.name+' · '+gbp(m.open)+' outstanding'},
          ctx:{first:hiN,company:m.name,project:'',neededBy:''},
          text:`Hi ${hiN},\n\nPlease find attached your statement of account (${D.no}). The balance outstanding is ${gbp(m.open)}${m.over>0.004?', of which '+gbp(m.over)+' is overdue':''}:\n\n${agl.map(x=>'• '+x[0]+': '+gbp(x[1])).join('\n')}\n\n${window.MSPAY?'You can pay any or all of it online here: '+new URL(MSPAY.payUrl(m.cid,'',true),location.href).href+'\n\n':''}If anything doesn’t match your records, just reply to this email.\n\nThanks,\n${by}`}; }),
      send:(Gs,via)=>{ Gs.forEach(g=>stLog({cid:g.m.cid,no:g.D.no,at:new Date().toISOString(),by,via,to:B.emailsIn(g.to).join(', '),bal:g.m.open,auto:false})); if(via==='chat') Gs.forEach(g=>B.notify('customer','Statement of account · '+gbp(g.m.open),g.text,'Merchsmith Customer Finance.html#tab=invoices')); if(after) after(); },
      done:(Gs,via)=>'Statement sent to '+Gs.length+' customer'+(Gs.length>1?'s':'')+' by '+B.viaTxt(via)}); }); }
  // schedule: a default for every customer still owing (on/off), plus each customer's own setting: default · custom schedule · off.
  // S.per[cid]={mode:'custom'|'off',freq,day,wd,overdueOnly,since}; S.runs[cid]=last scheduled send
  const WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const ord=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
  const freqTxt=c=>c.freq==='monthly'?'Monthly on the '+ord(+c.day||1):(c.freq==='weekly'?'Every ':'Every other ')+WD[+c.wd||1];
  function nextRun(c,last,since){ const base=new Date(last||since||Date.now()); let d=new Date(base); d.setHours(9,0,0,0);
    if(c.freq==='monthly'){ const day=Math.min(+c.day||1,28); d=new Date(base.getFullYear(),base.getMonth(),day,9); if(d<=base) d=new Date(base.getFullYear(),base.getMonth()+1,day,9); }
    else { d.setDate(d.getDate()+1); while(d.getDay()!==(+c.wd||1)) d.setDate(d.getDate()+1); if(c.freq==='fortnightly'&&last) d.setDate(d.getDate()+7); }
    return d; }
  const stNorm=S=>{ S.per=S.per||{}; S.runs=S.runs||{}; (S.skip||[]).forEach(cid=>{ if(!S.per[cid]) S.per[cid]={mode:'off'}; }); S.skip=[]; return S; };
  // what applies to a customer: {on, c (schedule), src:'default'|'custom'|'off'}
  const stFor=(S,cid)=>{ const p=S.per[cid]; if(p&&p.mode==='off') return {on:false,src:'off'}; if(p&&p.mode==='custom') return {on:true,src:'custom',c:p,since:p.since}; return S.auto?{on:true,src:'default',c:S,since:S.since}:{on:false,src:'default'}; };
  const stNext=(S,cid)=>{ const f=stFor(S,cid); return f.on?nextRun(f.c,S.runs[cid],f.since):null; };
  function runSchedule(){ const S=stNorm(stGet()), now=new Date(), at=now.toISOString(); let n=0;
    owing().forEach(m=>{ const f=stFor(S,m.cid); if(!f.on) return; if(f.c.overdueOnly&&!(m.over>0.004)) return; const nx=nextRun(f.c,S.runs[m.cid],f.since); if(nx>now) return;
      const C=custOf(m.cid), D=soaDoc(m.cid); S.runs[m.cid]=at; n++;
      S.log=[{cid:m.cid,no:D.no,at,by:'Scheduled',via:'email',to:stRcpt(S,m.cid).map(r=>r.email).join(', '),bal:m.open,auto:true,src:f.src}].concat(S.log||[]).slice(0,300);
      try{ if(window.MSNOTIF) MSNOTIF.push('customer',{ev:'invoice_overdue',title:'Statement of account · '+gbp(m.open),body:m.name+' · '+D.no,href:'Merchsmith Customer Finance.html#tab=invoices'}); }catch(e){} });
    S.lastRun=at; stSet(S); if(n) toast('Scheduled statements sent to '+n+' customer'+(n>1?'s':'')); return n; }
  function stmtPanel(redraw){ const w=document.createElement('div'); w.className='fx-cw'; document.body.appendChild(w); const sel={}; let edit=null, pq='', pshow=25, redit=null;
    const close=()=>{ w.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape'&&!document.querySelector('.fx-scrim,.ox-cscrim,.fx-docv')) close(); };
    document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
    const ro=window.MSFINACC&&MSFINACC.viewOnly(), dis=ro?' disabled':'';
    const schedFields=(c,k)=>`<label class="fx-f"><span>How often</span><select data-${k}f${dis}>${[['monthly','Monthly'],['fortnightly','Every two weeks'],['weekly','Weekly']].map(([v,l])=>`<option value="${v}"${c.freq===v?' selected':''}>${l}</option>`).join('')}</select></label>
      ${c.freq==='monthly'?`<label class="fx-f"><span>On day</span><select data-${k}d${dis}>${Array.from({length:28},(_,i)=>i+1).map(d=>`<option${(+c.day||1)===d?' selected':''}>${d}</option>`).join('')}</select></label>`:`<label class="fx-f"><span>On</span><select data-${k}w${dis}>${WD.map((d,i)=>i&&i<6?`<option value="${i}"${(+c.wd||1)===i?' selected':''}>${d}</option>`:'').join('')}</select></label>`}
      <label class="fx-chk2"><input type="checkbox" data-${k}o${c.overdueOnly?' checked':''}${dis}> Only when something is overdue</label>`;
    const wireFields=(k,get,save)=>{ const q1=s2=>w.querySelector(s2); const f=q1('[data-'+k+'f]'), d=q1('[data-'+k+'d]'), wd=q1('[data-'+k+'w]'), o=q1('[data-'+k+'o]');
      if(f) f.onchange=()=>save(c=>{ c.freq=f.value; }); if(d) d.onchange=()=>save(c=>{ c.day=+d.value; }); if(wd) wd.onchange=()=>save(c=>{ c.wd=+wd.value; }); if(o) o.onchange=()=>save(c=>{ c.overdueOnly=o.checked; }); };
    function draw(){ const S=stNorm(stGet()), O=owing(), CU=((window.ORG_DATA&&ORG_DATA.customers)||[]);
      O.forEach(m=>{ if(sel[m.cid]==null) sel[m.cid]=true; }); const n=O.filter(m=>sel[m.cid]).length;
      const schedCell=cid=>{ const p=S.per[cid], mode=p?p.mode:'default', f=stFor(S,cid), nx=stNext(S,cid);
        return `<select class="fx-stsel" data-stm="${esc(cid)}"${dis}><option value="default"${mode==='default'?' selected':''}>Default${S.auto?'':' (off)'}</option><option value="custom"${mode==='custom'?' selected':''}>Own schedule</option><option value="off"${mode==='off'?' selected':''}>Off</option></select>
          <small>${f.on?esc(freqTxt(f.c))+(f.c.overdueOnly?' · if overdue':'')+' · next '+fD(nx):mode==='off'?'No scheduled statements':'Default schedule is off'}${mode==='custom'&&!ro?` · <button type="button" class="fx-link" data-ste="${esc(cid)}">${edit===cid?'Done':'Change'}</button>`:''}</small>`; };
      const rcCell=cid=>{ const R=stRcpt(S,cid), set=!!((S.rcpt||{})[cid]||[]).length; return `<b class="fx-strc" title="${esc(R.map(r=>r.n+' <'+r.email+'>').join(', '))}">${esc((R[0]&&(R[0].n||R[0].email))||'—')}${R.length>1?' +'+(R.length-1):''}</b><small>${set?'Chosen':'Accounts contact'}${ro?'':` · <button type="button" class="fx-link" data-str="${esc(cid)}">${redit===cid?'Done':'Change'}</button>`}</small>`; };
      const rcRow=(cid,span)=>{ if(redit!==cid) return ''; const R=stRcpt(S,cid), U=orgUsers(cid); return `<tr class="fx-stedit"><td></td><td colspan="${span-1}"><div class="fx-strp"><b>Send ${esc(custOf(cid).name)}’s statements to</b><span class="fx-sm">Tick everyone who should get them. The first ticked is addressed by name; your account manager copy-in still applies.</span><div class="fx-strl">${U.map(u=>`<label class="fx-stru${R.some(r=>r.email===u.email)?' on':''}"><input type="checkbox" data-stru="${esc(u.email)}" data-strn="${esc(u.n)}"${R.some(r=>r.email===u.email)?' checked':''}><span><b>${esc(u.n)}</b><small>${esc(u.title||'')}${u.team?' · '+esc(u.team):''}</small><small>${esc(u.email)}</small></span></label>`).join('')||'<span class="fx-sm">No people on this organisation yet. Add them in Organisations.</span>'}</div>${((S.rcpt||{})[cid]||[]).length?'<button type="button" class="fx-link" data-strr>Use their accounts contact instead</button>':''}</div></td></tr>`; };
      const editRow=cid=>edit===cid&&S.per[cid]&&S.per[cid].mode==='custom'?`<tr class="fx-stedit"><td></td><td colspan="7"><div class="fx-stg">${schedFields(S.per[cid],'pc')}</div></td></tr>`:'';
      // customers with their own setting who owe nothing right now (set up ahead)
      const extra=Object.keys(S.per).filter(cid=>!O.some(m=>m.cid===cid));
      w.innerHTML=`<div class="fx-cwm fx-stm" role="dialog" aria-modal="true" aria-label="Customer statements"><div class="fx-cwh"><div><b>Customer statements</b><span>A statement of account lists each customer’s invoices, payments and credit notes, what’s overdue, and a link to pay.</span></div><button type="button" class="fx-x" data-stx aria-label="Close">${ic('x',18)}</button></div>
        <div class="fx-stb">
          <section class="fx-sts"><div class="fx-sth"><h5>Customers with outstanding invoices · ${O.length}</h5>${O.length?`<label class="fx-stall"><input type="checkbox" data-stall${n===O.length?' checked':''}> Select all</label>`:''}</div>
            ${O.length?`<table class="fx-dt fx-stt"><thead><tr><th></th><th>Customer</th><th class="num">Outstanding</th><th class="num">Overdue</th><th>Send to</th><th>Last statement</th><th>Schedule</th><th></th></tr></thead><tbody>${O.map(m=>{ const l=stLast(m.cid);
              return `<tr><td><input type="checkbox" data-sts="${esc(m.cid)}"${sel[m.cid]?' checked':''}></td><td><b>${esc(m.name)}</b><small>${m.n} document${m.n>1?'s':''}</small></td><td class="num">${gbp(m.open)}</td><td class="num${m.over>0.004?' fx-over':''}">${m.over>0.004?gbp(m.over):'—'}</td><td class="fx-stc">${rcCell(m.cid)}</td><td>${l?fD(l.at)+'<small>'+(l.auto?'Scheduled':esc(l.by))+'</small>':'<span class="fx-mute">Never</span>'}</td><td class="fx-stc">${schedCell(m.cid)}</td><td><button type="button" class="fx-btn" data-stv="${esc(m.cid)}">View</button></td></tr>${rcRow(m.cid,8)}${editRow(m.cid)}`; }).join('')}</tbody></table>`:'<div class="fx-cwnone"><b>Nobody owes anything</b><span>Statements only go to customers with outstanding invoices.</span></div>'}
            ${ro?'':`<div class="fx-stact"><button type="button" class="fx-btn pri" data-stsend${n?'':' disabled'}>${ic('mail')}Send statements to ${n} customer${n===1?'':'s'} now</button></div>`}</section>
          <section class="fx-sts"><h5>Default schedule</h5>
            <label class="fx-sw big"><input type="checkbox" data-sta${S.auto?' checked':''}${dis}><span>${S.auto?'On · every customer with outstanding invoices gets one, unless set to Off':'Off · only customers with their own schedule get them'}</span></label>
            <p class="fx-sm">Sent to the customer’s accounts contact from ${esc((window.MSORGD&&MSORGD.get('distributor').email)||'your accounts address')}, with the statement attached and a link to pay. Customers who owe nothing get nothing. Set a customer to <b>Own schedule</b> or <b>Off</b> in the list above.</p>
            <div class="fx-stg${S.auto?'':' off'}">${schedFields(S,'df')}
              <label class="fx-chk2"><input type="checkbox" data-stc${S.ccAM?' checked':''}${dis}> Copy in the customer’s account manager</label></div></section>
          <section class="fx-sts"><div class="fx-sth"><h5>Customers with their own setting · ${Object.keys(S.per).length}</h5>${Object.keys(S.per).length>8?`<label class="fx-search sm">${ic('search',14)}<input data-stpq value="${esc(pq)}" placeholder="Find in this list"></label>`:''}</div>
            ${ro?'':`<div class="fx-stadd"><div class="fx-stfind"><label class="fx-search">${ic('search',15)}<input data-stfq autocomplete="off" placeholder="Set up a customer: search by name" role="combobox" aria-expanded="false"></label><div class="fx-stfl" hidden></div></div><select data-stadm><option value="custom">Own schedule</option><option value="off">Off</option></select></div>`}
            ${(()=>{ const all=Object.entries(S.per).sort((a,b)=>(custOf(a[0]).name||'').localeCompare(custOf(b[0]).name||'')), L=all.filter(([cid])=>!pq||(custOf(cid).name||cid).toLowerCase().includes(pq.toLowerCase())); return L.length?`<table class="fx-dt fx-stt"><tbody>${L.slice(0,pshow).map(([cid,p])=>{ const nx=stNext(S,cid), owe=O.find(m=>m.cid===cid);
              return `<tr><td><b>${esc(custOf(cid).name||cid)}</b><small>${owe?gbp(owe.open)+' outstanding':'Nothing outstanding · nothing is sent until they owe something'}</small></td><td class="fx-stc">${owe?'<small>Send to: see above</small>':rcCell(cid)}</td><td>${p.mode==='off'?'Off':esc(freqTxt(p))+(p.overdueOnly?' · if overdue':'')}${p.mode==='custom'&&nx?'<small>Next '+fD(nx)+'</small>':''}</td><td class="num">${ro?'':`${p.mode==='custom'&&!owe?`<button type="button" class="fx-link" data-ste="${esc(cid)}">${edit===cid?'Done':'Change'}</button> · `:''}<button type="button" class="fx-link" data-strm="${esc(cid)}">Use default</button>`}</td></tr>${!owe?rcRow(cid,4).replace('<td></td><td colspan="3">','<td colspan="4">'):''}${!owe&&edit===cid&&p.mode==='custom'?`<tr class="fx-stedit"><td colspan="4"><div class="fx-stg">${schedFields(p,'pc')}</div></td></tr>`:''}`; }).join('')}</tbody></table>${L.length>pshow?`<button type="button" class="fx-link" data-stmore>${L.length-pshow>25?'Show 25 more of '+(L.length-pshow):'Show the other '+(L.length-pshow)}</button>`:''}`:all.length?'<p class="fx-sm">No one in this list matches.</p>':'<p class="fx-sm">None yet. Everyone follows the default schedule.</p>'; })()}</section>
        </div></div>`;
      const q=s2=>w.querySelectorAll(s2), q1=s2=>w.querySelector(s2), sv=fn=>{ const S2=stNorm(stGet()); fn(S2); stSet(S2); draw(); };
      q1('[data-stx]').onclick=close;
      q('[data-sts]').forEach(c=>c.onchange=()=>{ sel[c.dataset.sts]=c.checked; draw(); });
      const al=q1('[data-stall]'); if(al) al.onchange=()=>{ O.forEach(m=>sel[m.cid]=al.checked); draw(); };
      q('[data-stv]').forEach(b=>b.onclick=()=>soaView(b.dataset.stv));
      q('[data-stm]').forEach(x=>x.onchange=()=>{ const cid=x.dataset.stm, v=x.value; sv(S2=>{ if(v==='default') delete S2.per[cid]; else S2.per[cid]=Object.assign({freq:S2.freq,day:S2.day,wd:S2.wd,overdueOnly:S2.overdueOnly},S2.per[cid]&&S2.per[cid].mode==='custom'?S2.per[cid]:{},{mode:v,since:new Date().toISOString()}); edit=v==='custom'?cid:null; }); });
      q('[data-str]').forEach(b=>b.onclick=()=>{ redit=redit===b.dataset.str?null:b.dataset.str; draw(); });
      q('[data-stru]').forEach(x=>x.onchange=()=>{ const cid=redit; const box=[...w.querySelectorAll('[data-stru]')].filter(c=>c.checked).map(c=>({n:c.dataset.strn,email:c.dataset.stru}));
        if(!box.length){ x.checked=true; return toast('Keep at least one person'); } sv(S2=>{ S2.rcpt=S2.rcpt||{}; S2.rcpt[cid]=box; }); });
      const rr=q1('[data-strr]'); if(rr) rr.onclick=()=>sv(S2=>{ if(S2.rcpt) delete S2.rcpt[redit]; });
      q('[data-ste]').forEach(b=>b.onclick=()=>{ edit=edit===b.dataset.ste?null:b.dataset.ste; draw(); });
      q('[data-strm]').forEach(b=>b.onclick=()=>sv(S2=>{ delete S2.per[b.dataset.strm]; }));
      if(edit) wireFields('pc',null,fn=>sv(S2=>{ const p=S2.per[edit]; if(p) fn(p); }));
      wireFields('df',null,fn=>sv(S2=>fn(S2)));
      const pqi=q1('[data-stpq]'); if(pqi){ pqi.oninput=()=>{ pq=pqi.value; pshow=25; draw(); const n2=w.querySelector('[data-stpq]'); n2.focus(); n2.setSelectionRange(pq.length,pq.length); }; }
      const mr=q1('[data-stmore]'); if(mr) mr.onclick=()=>{ pshow+=25; draw(); };
      // set up a customer: type-ahead over every customer (name or legal name), 8 results, arrow keys + Enter
      const fq=q1('[data-stfq]'), fl=q1('.fx-stfl'); if(fq){ let R=[], hi=0;
        const add=c=>{ const md=q1('[data-stadm]').value; sv(S2=>{ S2.per[c.id]=md==='off'?{mode:'off'}:{mode:'custom',freq:S2.freq,day:S2.day,wd:S2.wd,overdueOnly:S2.overdueOnly,since:new Date().toISOString()}; edit=md==='custom'?c.id:null; }); toast(c.name+(md==='off'?' set to Off':' set up with its own schedule')); };
        const show=()=>{ const t=fq.value.trim().toLowerCase(); if(!t){ fl.hidden=true; fq.setAttribute('aria-expanded','false'); return; }
          R=CU.filter(c=>!S.per[c.id]&&((c.name||'').toLowerCase().includes(t)||(c.legalName||'').toLowerCase().includes(t))).sort((a,b)=>((b.name||'').toLowerCase().startsWith(t))-((a.name||'').toLowerCase().startsWith(t))||a.name.localeCompare(b.name)).slice(0,8); hi=0;
          fl.innerHTML=R.length?R.map((c,i)=>{ const o=owing().find(m=>m.cid===c.id); return `<div class="fx-stfo${i===hi?' on':''}" data-i="${i}"><b>${esc(c.name)}</b><small>${o?gbp(o.open)+' outstanding':'Nothing outstanding'}${c.legalName&&c.legalName!==c.name?' · '+esc(c.legalName):''}</small></div>`; }).join(''):`<div class="fx-stfo none">No customer matches “${esc(fq.value.trim())}”, or they’re already set up.</div>`;
          fl.hidden=false; fq.setAttribute('aria-expanded','true'); fl.querySelectorAll('[data-i]').forEach(o=>o.onmousedown=e=>{ e.preventDefault(); add(R[+o.dataset.i]); }); };
        const mark=i=>{ hi=i; fl.querySelectorAll('[data-i]').forEach(o=>o.classList.toggle('on',+o.dataset.i===i)); };
        fq.oninput=show; fq.onblur=()=>setTimeout(()=>{ fl.hidden=true; },120);
        fq.onkeydown=e=>{ if(e.key==='ArrowDown'){ e.preventDefault(); mark(Math.min(R.length-1,hi+1)); } else if(e.key==='ArrowUp'){ e.preventDefault(); mark(Math.max(0,hi-1)); } else if(e.key==='Enter'&&R[hi]){ e.preventDefault(); add(R[hi]); } else if(e.key==='Escape'){ fl.hidden=true; } }; }
      const sd=q1('[data-stsend]'); if(sd) sd.onclick=()=>sendStatements(O.filter(m=>sel[m.cid]),()=>{ draw(); redraw&&redraw(); });
      const a=q1('[data-sta]'); if(a) a.onchange=()=>sv(S2=>{ S2.auto=a.checked; if(a.checked){ S2.since=new Date().toISOString(); } toast(a.checked?'Default schedule on':'Default schedule off'); });
      const c=q1('[data-stc]'); if(c) c.onchange=()=>sv(S2=>{ S2.ccAM=c.checked; }); }
    draw(); }
  const canAp=r=>!window.MSFINACC||(r.pend?MSFINACC.fullApprover():MSFINACC.rule(0)!=='no');
  const ordHref=r=>'Merchsmith Orders.html#order='+encodeURIComponent(r.o.id)+(r.li!=null?'&item='+r.li:'');
  const termDays=o=>{ const m=String(o.terms||o.payment||'').match(/(\d+)\s*days?/i); return m?+m[1]:30; };
  const method=o=>/card/i.test(o.payment||'')?'card':o.onAccount||/account|days/i.test(o.payment||'')?'account':'bacs';
  const METH={card:'Card',account:'On account',bacs:'Bank transfer'};
  const costOf=l=>l.cost!=null?l.cost:Math.round((l.unit||0)/1.42*100)/100;

  /* ---------- customer invoices ---------- */
  function custRows(){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}), PD=J('ms-fin-paid',{}), RM=J('ms-fin-rem',{}), rows=[], t0=today();
    O.forEach(o=>{ const x=X[o.id]||{}, VR=o.vatRate==null?0.2:o.vatRate, m=method(o), td=termDays(o);
      const mk=(r)=>{ const issued=r.at?new Date(r.at):null, due=r.kind==='Credit note'||r.kind==='Pro forma'||!issued?null:m==='account'?new Date(+issued+td*DAY):issued;
        const P=window.MSPAY, lnPaid=r.kind==='Invoice'&&((x.lines||[])[r.li]||{}).invPaid, pAmt=P&&r.kind!=='Credit note'?P.paidOn(r.no):0;
        const rec=PD[r.no], paid=r.kind==='Credit note'?null:(r.paidRec||rec||(lnPaid?(p0=>({at:((x.lines||[])[r.li]||{}).invPaidAt||r.at,method:!p0.method||p0.method==='card'?'Card':p0.method,ref:p0.ref||'',auto:true}))((P&&(P.paymentsFor(r.no).find(z=>z.method!=='Write-off')||P.paymentsFor(r.no)[0]))||{}):null)||(P&&pAmt>=Math.abs(r.gross)-0.004&&pAmt>0?(p0=>({at:p0.at||r.at,method:!p0.method||p0.method==='card'?'Card':p0.method,ref:p0.ref||'',auto:true}))((P.paymentsFor(r.no).find(z=>z.method!=='Write-off')||P.paymentsFor(r.no)[0]||{})):null)||(m==='card'?{at:r.at,method:'Card',auto:true}:null)||((x.paid||(x.bacs&&x.bacs.paid))&&m==='bacs'?{at:(x.bacs&&x.bacs.at)||r.at,method:'Bank transfer',auto:true}:null));
        r.disc=window.MSRECV?MSRECV.discFor(r.no):null;
        let st=r.kind==='Credit note'?'credit':paid?'paid':due&&due<t0?'overdue':pAmt>0.004?'part':r.kind==='Pro forma'?'await':due&&(due-t0)<=7*DAY?'soon':'notdue';
        if(!paid&&pAmt>0.004){ r.paidAmt=Math.round(pAmt*100)/100; r.bal=Math.round((r.gross-pAmt)*100)/100; }
        const odays=st==='overdue'?Math.round((t0-due)/DAY):0;
        rows.push(Object.assign(r,{sy:window.MSINT?MSINT.sync('inv',r.no,issued):null,o,m,issued,due,paid,st,odays,rem:RM[r.no]||[],cust:o.customerName||'Citrix',contact:o.placedBy||'',am:handler(o),proj:r.proj||o.project||'',vat:r.gross-r.net})); };
      (o.lines||[]).forEach((l,i)=>{ const L=(x.lines||[])[i]||{}; if(!L.tracking||L.cancelled) return; const net=Math.round((l.unit||0)*(l.qty||0)*100)/100;
        const no=String(o.ref).replace('MS-','INV-')+'-'+String(i+1).padStart(2,'0'), mv=window.MSPAY?(MSPAY.orderMoney(o).inv.find(v=>v.doc===no)||null):null, g=mv?mv.gross:Math.round(net*(1+VR)*100)/100;
        mk({no,kind:'Invoice',dk:'vi:'+i,li:i,what:l.name,sample:l.kind==='sample'?(/unbranded/i.test(l.branding||'')?'Unbranded sample':'Branded sample'):'',proj:l.project,net:Math.round(g/(1+VR)*100)/100,gross:g,at:L.t&&L.t.dispatch||L.tracking.at}); });
      if(window.MSPAY) MSPAY.all().filter(p=>p.status==='paid'&&p.fee&&p.items[0]&&p.items[0].orderId===o.id).forEach(p=>mk({no:p.fee.no,kind:'Card fee invoice',dk:'fee:'+p.id,what:'Card payment fee · '+p.fee.pct+'% of '+gbp(p.total)+' ('+p.items.map(i=>i.doc).join(', ')+')',net:p.fee.net,gross:p.fee.gross,at:p.at,paidRec:{at:p.at,method:'Card',auto:true},feeId:p.id}));
      const isPF=v=>v&&(v.type==='proforma'||/^PF-/.test(String(v.no||'')));
      // main order pro forma (orders paid up front): shown for reference; the VAT invoices raised on dispatch carry the balance, so it is left out of the totals
      if(window.MSPAY&&!o.onAccount&&!/\d+\s*days/i.test(o.payment||'')&&!o.noCharge){ const M=MSPAY.orderMoney(o), pno=MSPAY.pfNo(o), pd=x.paid||(x.bacs&&x.bacs.paid)||(m==='card'?o.placedAt||o.placed:null);
        mk({no:pno,kind:'Pro forma',dk:'pfi',cover:1,what:'Whole order'+(o.status==='cancelled'?' · cancelled':''),net:Math.round(M.oGross/(1+VR)*100)/100,gross:M.oGross,at:o.placedAt||o.placed,paidRec:pd?{at:typeof pd==='string'?pd:(x.bacs&&x.bacs.at)||o.placedAt||o.placed,method:x.paidBy||(m==='card'?'Card':'Bank transfer'),auto:true}:null}); }
      (x.invX||[]).forEach(v=>{ const pf=isPF(v); mk({no:v.no,kind:pf?'Pro forma':'Extra invoice',dk:'ai:'+v.id,li:v.line,what:(pf?'Additional pro forma · ':'')+(v.desc||v.reason||'Additional charge'),net:+v.net||0,gross:+v.gross||0,at:v.at,paidRec:v.status==='paid'?{at:v.paidAt||v.at,method:v.paidBy||'Bank transfer',auto:true}:null});
        if(pf&&v.vatInv) mk({no:v.vatInv.no,kind:'Extra invoice',dk:'aiv:'+v.id,li:v.line,what:(v.desc||v.reason||'Additional charge')+' · paid on '+v.no,net:+v.net||0,gross:+v.gross||0,at:v.vatInv.at,paidRec:{at:v.paidAt||v.vatInv.at,method:v.paidBy||'Bank transfer',auto:true}}); });
      // cancellation charge invoices (a cancelled item, or charges kept when the whole order is cancelled)
      (o.lines||[]).forEach((l,i)=>{ const L=(x.lines||[])[i]||{}, ci=L.cancelled&&L.cancelled.inv; if(!ci) return; mk({no:ci.no,kind:'Cancellation invoice',li:i,what:'Cancellation charge · '+l.name,net:Math.round((+ci.gross||0)/(1+VR)*100)/100,gross:+ci.gross||0,at:ci.at,paidRec:L.invPaid?{at:L.invPaidAt||ci.at,method:'Bank transfer',auto:true}:null}); });
      if(x.cxOrder&&x.cxOrder.inv){ const ci=x.cxOrder.inv; mk({no:ci.no,kind:'Cancellation invoice',what:'Charges kept after cancellation',net:Math.round((+ci.gross||0)/(1+VR)*100)/100,gross:+ci.gross||0,at:ci.at,paidRec:x.cxOrder.invPaid?{at:x.cxOrder.invPaidAt||ci.at,method:'Bank transfer',auto:true}:null}); }
      // amendment balances still owed with no invoice of their own (payable as AMD-<order>-<n>)
      (x.balance||[]).forEach((b,k)=>{ if(b.type!=='due'||b.inv) return; mk({no:b.no||('AMD-'+String(o.ref).replace(/\D/g,'')+'-'+(k+1)),kind:'Amendment balance',what:'Amendment · '+(b.name||''),net:Math.round((+b.amount||0)/(1+VR)*100)/100,gross:+b.amount||0,at:b.at,paidRec:b.status==='paid'?{at:b.paidAt||b.at,method:b.method||'Bank transfer',auto:true}:null}); });
      (x.credits||[]).forEach(c=>mk({no:c.no||'Credit note',kind:'Credit note',dk:'cn:'+c.id,pfc:isPF(c)?1:0,li:c.line,what:(isPF(c)?'Pro forma credit · ':'')+(c.desc||c.reason||'Credit'),net:-(+c.net||0),gross:-(+c.gross||+c.amount||0),at:c.at})); });
    return rows; }
  const CST={await:['Awaiting payment','a'],part:['Part paid','a'],paid:['Paid','g'],overdue:['Overdue','r'],soon:['Due soon','a'],notdue:['Not yet due','p'],credit:['Credit note','v']};

  /* ---------- supplier invoices ---------- */
  const SUPMAP={'Recycled Cotton Tote':'BagWorks UK','Tech Travel Bag':'Veloce Print','Xoopar Pokket Wireless Mouse':'Lumen Goods','Prodir Ds8 True Biotic Pen':'Lumen Goods','RPET Document Pouch':'Veloce Print','Ceramic Mug 11oz':'PrintHouse','Heavy Weight T-Shirt':'Greenstock'};
  const supOf=l=>{ const t=l.twoOv===false?null:(l.twoOv||(window.MSTWO&&MSTWO.get?MSTWO.get(l.name):null)); if(!t&&l.supOv) return l.supOv; if(t) return l.kind==='sample'&&/unbranded/i.test(l.branding||'')?t.blank:t.brand; return (l.supplier&&l.supplier!=='Lumen Supplies'?l.supplier:null)||SUPMAP[l.name]||l.supplier||'Lumen Supplies'; };
  function supRows(){ const O=J('ms-orders',[]), X=J('ms-order-ops',{}), T=J('ms-two-lane',{}), S=J('ms-fin-sup',{}), rows=[], t0=today();
    O.forEach(o=>{ const x=X[o.id]||{};
      const forSup=s=>(o.lines||[]).map((l,i)=>({l,i,L:(x.lines||[])[i]||{}})).filter(z=>supOf(z.l)===s&&!z.L.cancelled);
      const add=(r)=>{ const s=S[r.po]||{}, inv=r.inv, exp=Math.round((r.exp||0)*100)/100, diff=inv&&r.exp!=null?Math.round(((+inv.amount||0)-exp)*100)/100:(inv&&inv.diff!=null?+inv.diff:null);
        const recv=inv&&inv.at?new Date(inv.at):null, due=s.due?new Date(s.due):recv?new Date(+recv+30*DAY):null;
        const st=r.kind==='cxpo'?(inv?'review':'cxd'):r.kind==='scredit'?(s.paid?'applied':'credit'):!inv?'await':s.paid?'paid':s.pending&&!s.approved?'admin':diff!=null&&Math.abs(diff)>0.5&&!s.approved?'differs':s.approved?(due&&due<t0?'overdue':'approved'):'review';
        rows.push(Object.assign(r,{sy:window.MSINT&&inv&&s.approved?MSINT.sync('bill',r.po,inv.at):null,o,inv,exp,diff,recv,due,st,ap:s.approved||null,pend:!s.approved&&s.pending||null,pd:s.paid||null,cust:o.customerName||'Citrix'})); };
      // one product per PO: x.lpo[line] when present (order-detail.js converts older supplier POs)
      if(x.lpo) Object.entries(x.lpo).forEach(([li,p])=>{ if(!p) return; const z=(o.lines||[])[+li], L=(x.lines||[])[+li]||{}; if(!z||L.cancelled&&!p.invoice) return; const sent=p.sentAt||(L.t&&L.t.sent?+new Date(L.t.sent):null); if(!sent&&!p.invoice) return; add({sup:supOf(z),po:p.no,kind:'po',items:[z.name+(z.kind==='sample'?' (sample)':'')],li:+li,exp:costOf(z)*(z.qty||0),sent:sent||null,inv:p.invoice||null}); });
      else Object.entries(x.pos||{}).forEach(([s,p])=>{ if(!p) return; const ls=forSup(s), sent=p.sentAt||Math.min(...ls.map(z=>z.L.t&&z.L.t.sent?+new Date(z.L.t.sent):Infinity));
        if(!isFinite(sent)&&!p.invoice&&!(p.cx&&p.sentAt)) return; if(!ls.length&&p.cx){ add({sup:s,po:p.no,kind:'cxpo',items:['Cancelled · supplier changed'],li:p.cx[0].line,exp:0,sent:p.sentAt,inv:p.invoice||null}); return; } add({sup:s,po:p.no,kind:'po',items:ls.map(z=>z.l.name+(z.l.kind==='sample'?' (sample)':'')),li:ls.length?ls[0].i:null,exp:ls.reduce((a,z)=>a+costOf(z.l)*(z.l.qty||0),0),sent:isFinite(sent)?sent:null,inv:p.invoice||null}); });
      (x.supX||[]).forEach(c=>{ const l=c.line!=null?(o.lines||[])[c.line]:null;
        if(c.kind==='po') add({sup:c.sup,po:c.no,kind:'extra',items:[(l?l.name:'Whole order')+' · '+c.desc],li:c.line,exp:c.net,sent:c.sent?c.at:null,inv:c.invoice||null,reason:c.reason,aq:c.qty,au:c.unit});
        else add({sup:c.sup,po:c.no,kind:'scredit',items:[(l?l.name:'Whole order')+' · '+c.desc],li:c.line,exp:-c.net,sent:c.at,inv:{no:c.ref||c.no,amount:-c.net,at:c.at},reason:c.reason,aq:c.qty,au:-c.unit}); });
      Object.entries(T[o.id]||{}).forEach(([li,t])=>{ if(!t||t.st==='todo') return; const l=(o.lines||[])[+li]||{}, tw=window.MSTWO&&MSTWO.get?MSTWO.get(l.name):null;
        add({sup:t.blank||(tw&&tw.blank)||'Blank supplier',po:String(o.ref).replace('MS-','PO-')+'-'+(+li+1)+'-B',kind:'blank',items:[l.name+' (blank stock)'],li:+li,exp:t.inv&&t.inv.diff!=null?(+t.inv.amount||0)-(+t.inv.diff||0):null,sent:t.sentAt,inv:t.inv||null}); }); });
    return rows; }
  const SST={cxd:['PO cancelled','p'],credit:['Credit to use','v'],applied:['Credit used','g'],await:['Awaiting invoice','p'],review:['To approve','a'],differs:['Differs','r'],admin:['Awaiting Admin','a'],approved:['Approved · to pay','b'],overdue:['Payment overdue','r'],paid:['Paid','g']};

  /* ---------- shared table engine ---------- */
  function table(root,cfg){ if(!cfg._ro){ cfg._ro=1; const a0=cfg.act; cfg.act=(k,rs,d)=>window.MSFINACC&&MSFINACC.viewOnly()?toast('You have view-only access to Finance'):a0(k,rs,d); }
    const SK='ms-fin-tbl', ALL=J(SK,{}), S=Object.assign({kpi:'',chip:cfg.chip0||'all',cx:{},f:{},q:'',from:'',to:'',sort:cfg.sort0,dir:-1,sel:[]},ALL[cfg.id]||{}); S.sel=[]; S.cx=S.cx||{};
    // chip rows combine: one choice from the first row (status) plus at most one from each other row (type, accounts)
    const rowOf=id=>{ const k=cfg.chipRows.findIndex(([,ids])=>ids.includes(id)); return k<0?0:k; }, chipFn=id=>(cfg.chips.find(z=>z[0]===id)||cfg.chips[0])[2];
    if(rowOf(S.chip)>0){ S.cx[cfg.chipRows[rowOf(S.chip)][0]]=S.chip; S.chip=cfg.chip0||'all'; }
    Object.keys(S.cx).forEach(k=>{ if(!S.cx[k]||!cfg.chipRows.some(([lb,ids])=>lb===k&&ids.includes(S.cx[k]))) delete S.cx[k]; });
    const chipOK=(r,skip)=>(skip===0||chipFn(S.chip)(r))&&cfg.chipRows.every(([lb],k)=>k===0||k===skip||!S.cx[lb]||chipFn(S.cx[lb])(r));
    const save=()=>{ const A=J(SK,{}); A[cfg.id]=Object.assign({},S,{sel:[]}); P(SK,A); };
    function rowsF(){ const all=cfg.rows(), q=S.q.trim().toLowerCase(), k=cfg.kpis.find(z=>z[0]===S.kpi), c=[0,0,r=>chipOK(r)];
      const sp=cfg.strip&&S.strip?cfg.strip.find(z=>z[0]===S.strip):null;
      let L=all.filter(r=>(!k||k[2](r))&&(!sp||sp[2](r))&&c[2](r)&&Object.entries(S.f).every(([f,v])=>!v||cfg.dd.find(d=>d[0]===f)[2](r)===v)
        &&(!S.from||(cfg.dateOf(r)&&iso(cfg.dateOf(r))>=S.from))&&(!S.to||(cfg.dateOf(r)&&iso(cfg.dateOf(r))<=S.to))&&(!q||cfg.text(r).toLowerCase().includes(q)));
      const col=cfg.cols.find(z=>z[0]===S.sort)||cfg.cols[1]; if(col&&col[3]) L.sort((a,b)=>{ const A=col[3](a), B=col[3](b); return (typeof A==='number'||typeof B==='number'?(+A||0)-(+B||0):String(A||'').localeCompare(String(B||'')))*S.dir; });
      return {all,L}; }
    function draw(){ const {all,L}=rowsF(), sel=new Set(S.sel), allSel=L.length&&L.every(r=>sel.has(cfg.key(r)));
      const dd=cfg.dd.map(([f,lb,get])=>{ const vs=[...new Set(all.map(get).filter(Boolean))].sort(); return vs.length>1||S.f[f]?`<select class="fx-sel" data-fxdd="${f}" aria-label="${esc(lb)}"><option value="">${esc(lb)}: all</option>${vs.map(v=>`<option${S.f[f]===v?' selected':''}>${esc(v)}</option>`).join('')}</select>`:''; }).join('');
      const active=S.strip||S.kpi||S.chip!==(cfg.chip0||'all')||Object.values(S.cx).some(Boolean)||S.q||S.from||S.to||Object.values(S.f).some(Boolean);
      root.innerHTML=`<div class="fx" data-fxroot data-oxroot>
        <div class="fx-kpis" style="grid-template-columns:repeat(${cfg.kpis.length},minmax(0,1fr))">${cfg.kpis.map(k=>{ const rs=all.filter(k[2]), v=k[4]?k[4](rs):rs.length; return `<button type="button" class="fx-kpi${S.kpi===k[0]?' on':''}${k[3]&&rs.length?' warn':''}" data-fxkpi="${k[0]}"><b>${v}</b><span>${esc(k[1])}</span></button>`; }).join('')}</div>
        ${cfg.strip?`<div class="fx-age"><span class="fx-agel">${esc(cfg.stripLbl||'Ageing')}</span>${cfg.strip.map(([id,lb,fn,cls])=>{ const rs=all.filter(fn), v=rs.reduce((a,r)=>a+(r.gross||0),0); return `<button type="button" class="fx-ageb${S.strip===id?' on':''}${cls?' '+cls:''}${rs.length?'':' zero'}" data-fxstrip="${id}"><span>${esc(lb)}</span><b>${gbp(v)}</b><em>${rs.length} invoice${rs.length===1?'':'s'}</em></button>`; }).join('')}</div>`:''}
        <div class="fx-chips">${cfg.chipRows.map(([lb,ids],ri)=>`<div class="fx-frow"><span class="fx-grp">${esc(lb)}</span>${ids.map(id=>{ const c=cfg.chips.find(z=>z[0]===id); const n=all.filter(r=>c[2](r)&&chipOK(r,ri)).length, on=ri===0?S.chip===id:S.cx[lb]===id; return `<button type="button" class="fx-chip${on?' on':''}${c[3]&&n?' urg':''}${n||id==='all'?'':' zero'}" data-fxchip="${id}">${esc(c[1])}${id==='all'?'':` <span class="n">${n}</span>`}</button>`; }).join('')}</div>`).join('')}</div>
        <div class="fx-tools"><label class="fx-search">${ic('search',16)}<input data-fxq value="${esc(S.q)}" placeholder="${esc(cfg.ph)}" aria-label="Search"></label>${dd}
          <span class="fx-dr"><label>${esc(cfg.dateLbl)} from <input type="date" class="fx-sel fx-din" data-fxfrom value="${esc(S.from)}"></label><label>to <input type="date" class="fx-sel fx-din" data-fxto value="${esc(S.to)}"></label></span>
          ${active?'<button type="button" class="fx-link" data-fxclear>Clear filters</button>':''}<span class="fx-sp"></span>${cfg.tools?cfg.tools():''}<button type="button" class="fx-btn" data-fxcsv>${ic('dl')}Export CSV</button></div>
        ${sel.size?`<div class="fx-bulk"><b>${sel.size} selected</b><span class="fx-bulka">${cfg.bulk.filter(([k])=>!(cfg.id==='cust'&&k==='paid'&&window.MSINT&&MSINT.provider&&MSINT.provider())&&(!cfg.bulkOk||cfg.bulkOk(k))&&!(window.MSFINACC&&MSFINACC.viewOnly())).map(([k,lb,ik])=>`<button type="button" data-fxbulk="${k}">${ik?ic(ik):''}${esc(lb)}</button>`).join('')}<button type="button" data-fxbulk="csv">${ic('dl')}Export</button></span><button type="button" class="fx-bulkx" data-fxbulk="clear">Clear selection</button></div>`:''}
        <div class="fx-wrap"><table class="fx-tbl" style="min-width:${cfg.minW}px"><thead><tr><th class="fx-selc"><span class="fx-chk${allSel?' on':''}" data-fxall role="checkbox" aria-checked="${allSel?'true':'false'}" tabindex="0">${ic('check',12)}</span></th>${cfg.cols.slice(1).map(c=>`<th class="${c[3]?'sortable':''}${S.sort===c[0]?' on':''}${c[4]?' num':''}" ${c[3]?`data-fxsort="${c[0]}"`:''}>${esc(c[1])}${S.sort===c[0]?`<span class="dir">${S.dir>0?'▲':'▼'}</span>`:''}</th>`).join('')}</tr></thead>
          <tbody>${L.length?L.map(r=>{ const k=cfg.key(r); return `<tr class="fx-tr${sel.has(k)?' sel':''}${cfg.rowCls?' '+cfg.rowCls(r):''}" data-fxrow="${esc(k)}"><td class="fx-selc"><span class="fx-chk${sel.has(k)?' on':''}" data-fxsel="${esc(k)}" role="checkbox" aria-checked="${sel.has(k)}" tabindex="0">${ic('check',12)}</span></td>${cfg.cols.slice(1).map(c=>`<td class="${c[4]?'num':''}">${c[2](r)}</td>`).join('')}</tr>`; }).join('')
            :`<tr><td colspan="${cfg.cols.length}"><div class="fx-empty">${all.length?'Nothing matches these filters.':esc(cfg.empty)}</div></td></tr>`}</tbody>
          ${L.length?`<tfoot><tr><td></td>${cfg.cols.slice(1).map(c=>`<td class="${c[4]?'num':''}">${c[5]?c[5](L):''}</td>`).join('')}</tr></tfoot>`:''}</table></div>
        <p class="fx-count">${L.length} of ${all.length} ${esc(cfg.noun)}</p></div>`;
      const q=s=>root.querySelectorAll(s);
      q('[data-fxkpi]').forEach(b=>b.onclick=()=>{ S.kpi=S.kpi===b.dataset.fxkpi?'':b.dataset.fxkpi; save(); draw(); });
      q('[data-fxstrip]').forEach(b=>b.onclick=()=>{ S.strip=S.strip===b.dataset.fxstrip?'':b.dataset.fxstrip; save(); draw(); });
      q('[data-fxchip]').forEach(b=>b.onclick=()=>{ const id=b.dataset.fxchip, ri=rowOf(id); if(ri===0) S.chip=id; else { const lb=cfg.chipRows[ri][0]; S.cx[lb]=S.cx[lb]===id?'':id; } S.kpi=''; save(); draw(); });
      q('[data-fxdd]').forEach(s=>s.onchange=()=>{ S.f[s.dataset.fxdd]=s.value; save(); draw(); });
      const qi=root.querySelector('[data-fxq]'); qi.oninput=()=>{ S.q=qi.value; save(); const p=qi.selectionStart; draw(); const n=root.querySelector('[data-fxq]'); n.focus(); n.setSelectionRange(p,p); };
      root.querySelector('[data-fxfrom]').onchange=e=>{ S.from=e.target.value; save(); draw(); }; root.querySelector('[data-fxto]').onchange=e=>{ S.to=e.target.value; save(); draw(); };
      const cl=root.querySelector('[data-fxclear]'); if(cl) cl.onclick=()=>{ Object.assign(S,{kpi:'',strip:'',chip:cfg.chip0||'all',cx:{},f:{},q:'',from:'',to:''}); save(); draw(); };
      q('[data-fxsort]').forEach(h=>h.onclick=()=>{ const k=h.dataset.fxsort; if(S.sort===k) S.dir=-S.dir; else { S.sort=k; S.dir=1; } save(); draw(); });
      const tg=k=>{ const i=S.sel.indexOf(k); if(i>=0) S.sel.splice(i,1); else S.sel.push(k); draw(); };
      q('[data-fxsel]').forEach(c=>{ c.onclick=e=>{ e.stopPropagation(); tg(c.dataset.fxsel); }; c.onkeydown=e=>{ if(e.key===' '||e.key==='Enter'){ e.preventDefault(); tg(c.dataset.fxsel); } }; });
      const ah=root.querySelector('[data-fxall]'); ah.onclick=()=>{ S.sel=allSel?[]:L.map(cfg.key); draw(); };
      q('[data-fxrow]').forEach(tr=>tr.onclick=e=>{ if(e.target.closest('a,button:not([data-fxopen]),[data-fxsel],[data-ocust],[data-osupp],[data-operson]')) return; const r=L.find(z=>cfg.key(z)===tr.dataset.fxrow); if(r&&cfg.panel) cfg.panel(r,draw); });
      q('[data-fxcmp]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=L.find(z=>cfg.key(z)===b.dataset.fxcmp); if(r&&cfg.cmp) cfg.cmp(r,draw); });
      q('[data-fxdoc]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=L.find(z=>cfg.key(z)===b.dataset.fxdoc); if(r&&r.dk) openDoc(r); });
      q('[data-fxopen]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=L.find(z=>cfg.key(z)===b.dataset.fxopen); if(r&&cfg.panel) cfg.panel(r,draw); });
      q('[data-fxact]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=L.find(z=>cfg.key(z)===b.dataset.fxk); if(r) cfg.act(b.dataset.fxact,[r],draw); });
      const csv=rs=>{ const H=cfg.csv[0], body=rs.map(cfg.csv[1]); const s=[H,...body].map(a=>a.map(v=>{ v=v==null?'':String(v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }).join(',')).join('\n');
        const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/csv'})); a.download=cfg.id+'-'+iso(new Date())+'.csv'; document.body.appendChild(a); a.click(); a.remove(); toast(rs.length+' row'+(rs.length===1?'':'s')+' exported'); };
      root.querySelector('[data-fxcsv]').onclick=()=>csv(L);
      root.querySelectorAll('[data-fxtool]').forEach(b=>b.onclick=()=>cfg.tool&&cfg.tool(b.dataset.fxtool,draw));
      q('[data-fxbulk]').forEach(b=>b.onclick=()=>{ const k=b.dataset.fxbulk, rs=L.filter(r=>sel.has(cfg.key(r))); if(k==='clear'){ S.sel=[]; draw(); return; } if(k==='csv') return csv(rs); cfg.act(k,rs,()=>{ S.sel=[]; draw(); }); });
    }
    draw(); return {draw}; }

  /* ---------- small modal ---------- */
  function modal(title,body,ok,okLbl){ const w=document.createElement('div'); w.className='fx-scrim'; w.innerHTML=`<div class="fx-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="fx-mh"><b>${esc(title)}</b><button type="button" class="fx-x" data-x aria-label="Close">${ic('x',18)}</button></div><div class="fx-mb">${body}<p class="fx-err" hidden></p></div><div class="fx-mf"><button type="button" class="fx-btn" data-x>Cancel</button><button type="button" class="fx-btn pri" data-ok>${esc(okLbl||'Save')}</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelectorAll('[data-x]').forEach(b=>b.onclick=close); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
    w.querySelector('[data-ok]').onclick=()=>{ const r=ok(w); if(typeof r==='string'){ const e=w.querySelector('.fx-err'); e.textContent=r; e.hidden=false; return; } close(); };
    const f=w.querySelector('input,select,textarea'); if(f) f.focus(); return w; }

  /* ---------- side panel ---------- */
  function drawer(html,onWire){ let d=document.getElementById('fxDrawer'); if(!d){ d=document.createElement('div'); d.id='fxDrawer'; d.innerHTML='<div class="fx-dsc" data-fxdx></div><aside class="fx-dr2" role="dialog" aria-modal="true" aria-label="Details"><div class="fx-drb"></div></aside>'; document.body.appendChild(d);
      d.querySelector('[data-fxdx]').onclick=closeDr; addEventListener('keydown',e=>{ if(e.key==='Escape'&&d.classList.contains('on')&&!document.querySelector('.fx-scrim')) closeDr(); }); }
    d.dataset.oxroot=''; const b=d.querySelector('.fx-drb'); b.innerHTML=html; b.querySelectorAll('[data-fxdx]').forEach(x=>x.onclick=closeDr); if(onWire) onWire(b);
    const nh=b.querySelector('[data-fxnotes]'); if(nh&&OPEN&&window.MSNOTES) MSNOTES.wire(nh,OPEN.key,()=>{ try{ OPEN.redraw(); }catch(e){} },OPEN.popts); requestAnimationFrame(()=>d.classList.add('on')); document.body.style.overflow='hidden'; }
  function closeDr(){ const d=document.getElementById('fxDrawer'); if(d){ d.classList.remove('on'); document.body.style.overflow=''; } }
  const kv=(k,v)=>v?`<div class="fx-kv"><span>${k}</span><b>${v}</b></div>`:'';
  const tl=ev=>`<ol class="fx-tl">${ev.filter(e=>e&&e.at).sort((a,b)=>new Date(a.at)-new Date(b.at)).map(e=>`<li class="${e.c||''}"><i></i><div><b>${e.t}</b><span>${fD(e.at)}${e.by?' · '+e.by:''}</span></div></li>`).join('')}</ol>`;

  /* ---------- notes, comments & history (internal: your team only) ----------
     The same Notes / Comments / History panel as organisations, people and products (product-notes.js, MSNOTES):
     tabs, Only me / My team / Whole organisation, @mentions with notifications. Keys 'inv:'+invoiceNo | 'po:'+poNo
     in ms-product-notes. History merges the invoice's own timeline with note / comment events.
     The row bubble opens the side panel on the Comments tab. */
  const NT=()=>window.MSNOTES&&MSNOTES.panelHTML?MSNOTES:null;
  const cKey=r=>r.po!=null&&r.no==null?'po:'+r.po:'inv:'+r.no, cLbl=r=>r.po!=null&&r.no==null?'PO '+r.po:r.kind+' '+r.no;
  const cmtCell=r=>{ const N=NT(); if(!N) return ''; const n=N.count(cKey(r));
    return `<button type="button" class="os-cbtn sm${n?' has':''}" data-fxcmt="${esc(cKey(r))}" title="${n?n+' note'+(n>1?'s':'')+' and comments':'Add a comment'}" aria-label="Comments on ${esc(cLbl(r))}${n?', '+n:''}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/></svg>${n?`<b>${n}</b>`:''}</button>`; };
  const cmtText=r=>{ const N=NT(); if(!N) return ''; const k=cKey(r); return N.notes(k).concat(N.comments(k)).map(c=>c.text).join(' '); };
  const plain=h=>{ const d=document.createElement('div'); d.innerHTML=String(h==null?'':h); return d.textContent; };
  let PNTAB='notes', OPEN=null;
  // replaces the panel's own History: invoice events + note / comment events in one feed
  function notesSec(r,ev){ const N=NT(); if(!N) return `<section class="fx-ds"><h5>History</h5>${tl(ev)}</section>`;
    const popts={subj:r.po!=null&&r.no==null?'this PO':'this '+String(r.kind||'invoice').toLowerCase(),events:ev.filter(e=>e&&e.at).map(e=>({at:e.at,type:'fin',text:plain(e.t),who:e.by?plain(e.by):''}))};
    OPEN.popts=popts; OPEN.key=cKey(r); const tab=PNTAB; PNTAB='notes';
    return `<section class="fx-ds" data-fxnotes>${N.panelHTML(cKey(r),Object.assign({tab},popts))}</section>`; }
  // move comments saved by earlier versions (ms-fin-notes, then internal order comments under inv: / po:) into the panel's store
  function migrate(){ try{ const PN=J('ms-product-notes',{}), add=(k,c)=>{ const R=PN[k]=PN[k]||{notes:[],comments:[]}; (R.comments=R.comments||[]).push({at:c.at,text:c.text,org:'distributor',who:c.who,role:'',vis:'org',team:''}); }; let n=0;
      const F=J('ms-fin-notes',null); if(F){ const rows=[...custRows(),...supRows()]; Object.entries(F).forEach(([k,L])=>{ const r=k[0]==='c'?rows.find(x=>x.no===k.slice(2)):rows.find(x=>x.po===k.slice(2)&&x.no==null); if(r) L.forEach(c=>{ add(cKey(r),{at:c.at,text:c.t,who:c.by}); n++; }); }); localStorage.removeItem('ms-fin-notes'); }
      const A=J('ms-order-comments',null); if(A){ let ch=0; Object.values(A).forEach(T=>Object.keys(T).forEach(k=>{ if(!/^(inv|po):/.test(k)) return; (T[k]||[]).forEach(c=>{ add(k,c); n++; }); delete T[k]; ch=1; })); if(ch) P('ms-order-comments',A); }
      if(n) P('ms-product-notes',PN); }catch(e){} }
  const CFG={};
  // bubble in a row: the same right-hand Comments & activity drawer as Orders (order-social.js), Internal only,
  // showing this invoice's / PO's comments (the side panel's Comments tab) and its timeline as Activity
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-fxcmt]'); if(!b) return; e.preventDefault(); e.stopPropagation();
    const k=b.dataset.fxcmt, C=CFG[k.indexOf('po:')===0?'sup':'cust'], N=NT(), r=C&&C.rows().find(z=>cKey(z)===k); if(!r||!N) return;
    if(!window.MSOSOC||!MSOSOC.openComments){ const tr=b.closest('[data-fxrow]'); if(tr){ PNTAB='comments'; tr.click(); } return; }
    MSOSOC.openComments(r.o.id,k,cLbl(r),[],'',{intOnly:1,href:location.pathname.split('/').pop()+location.hash,
      after:()=>document.querySelectorAll(`[data-fxcmt="${CSS.escape(k)}"]`).forEach(x=>{ x.outerHTML=cmtCell(r); }),
      src:{list:()=>N.comments(k).map(c=>({at:c.at,who:c.who,text:c.text})),add:t=>N.addComment(k,t,'org'),team:N.team(),
        activity:()=>C.ev(r).filter(x=>x&&x.at).map(x=>({at:x.at,t:plain(x.t),who:x.by?plain(x.by):''})).concat(N.history(k).map(h=>({at:h.at,t:h.text,who:h.who}))).sort((p,q)=>new Date(q.at)-new Date(p.at))}}); },true);

  /* ---------- Customer invoices ---------- */
  function cust(el){ if(!el) return; migrate();
    const sumG=rs=>gbp(rs.reduce((a,r)=>a+(r.bal!=null?r.bal:r.gross),0)), unpaid=r=>r.kind!=='Credit note'&&!r.paid, owe=r=>unpaid(r)&&!r.cover;
    runSchedule();
    const cfg=CFG.cust={id:'cust',ev:r=>{ const o=r.o, l=r.li!=null?(o.lines||[])[r.li]:null, X=J('ms-order-ops',{})[o.id]||{}, L=l?((X.lines||[])[r.li]||{}):{}; return [{t:'Order placed',at:new Date(o.placed),by:esc(o.placedBy||'')},L.t&&L.t.dispatch&&r.kind==='Invoice'?{t:'Dispatched'+(L.tracking?' · '+esc(L.tracking.courier||'')+(L.tracking.no?' '+esc(L.tracking.no):''):''),at:L.t.dispatch}:null,
          {t:r.kind==='Credit note'?'Credit note issued':'Invoice issued',at:r.issued,c:r.kind==='Credit note'?'cr':''},...r.rem.map(m=>({t:'Reminder sent',at:m.at,by:esc(m.by),c:'warn'})),r.paid?{t:'Paid'+(r.paid.method?' · '+esc(r.paid.method):'')+(r.paid.ref?' · '+esc(r.paid.ref):''),at:r.paid.at,by:r.paid.by?esc(r.paid.by):'',c:'ok'}:null,
          r.st==='overdue'?{t:r.odays+' day'+(r.odays===1?'':'s')+' overdue',at:new Date(),c:'bad'}:null]; },tools:()=>`<button type="button" class="fx-btn" data-fxtool="stmt">${ic('mail')}Statements</button>`,tool:(k,redraw)=>{ if(k==='stmt') stmtPanel(redraw); },noun:'invoices and credit notes',minW:1380,ph:'Search invoice, order, customer, product or PO',dateLbl:'Issued',sort0:'issued',chip0:'all',
      rows:custRows,key:r=>r.no,dateOf:r=>r.issued,text:r=>[r.no,r.o.ref,r.o.po,r.cust,r.contact,r.am,r.proj,r.what,r.kind,cmtText(r)].join(' '),
      empty:'No invoices yet. A VAT invoice is raised for each product when it’s dispatched.',
      kpis:[['out','Outstanding',owe,0,sumG],['over','Overdue',r=>r.st==='overdue',1,sumG],['soon','Due in 7 days',r=>r.st==='soon',0,sumG],['paid30','Paid · last 30 days',r=>r.paid&&r.paid.at&&(today()-new Date(r.paid.at))<=30*DAY,0,sumG],['cr','Credit notes',r=>r.kind==='Credit note',0,rs=>gbp(rs.reduce((a,r)=>a+r.gross,0))]],
      chips:[['all','All',()=>true],['unpaid','Unpaid',unpaid],['overdue','Overdue',r=>r.st==='overdue',1],['soon','Due soon',r=>r.st==='soon'],['notdue','Not yet due',r=>r.st==='notdue'],['part','Part paid',r=>r.st==='part'],['paid','Paid',r=>!!r.paid],['disc','Discrepancies',r=>!!r.disc,1],
        ['tinv','Invoices',r=>r.kind==='Invoice'],['tpf','Pro formas',r=>r.kind==='Pro forma'],['textra','Extra invoices',r=>r.kind==='Extra invoice'],['tcx','Cancellation charges',r=>r.kind==='Cancellation invoice'],['tamd','Amendment balances',r=>r.kind==='Amendment balance'],['tcred','Credit notes',r=>r.kind==='Credit note'],['tpfc','Pro forma credits',r=>!!r.pfc],['tfee','Card fee invoices',r=>r.kind==='Card fee invoice'],['tsmp','Samples',r=>!!r.sample],['ysync','In accounts',r=>r.sy&&r.sy.st==='synced'],['ywait','Waiting to send',r=>r.sy&&r.sy.st==='pending'],['yerr','Not sent · error',r=>r.sy&&r.sy.st==='error',1]],
      chipRows:[['Status',['all','unpaid','overdue','part','soon','notdue','paid','disc']],['Type',['tinv','tpf','textra','tcx','tamd','tcred','tpfc','tfee','tsmp']],...(window.MSINT&&MSINT.provider()?[['Accounts',['ysync','ywait','yerr']]]:[])],
      dd:[['cust','Customer',r=>r.cust],['am','Handled by',r=>r.am],['proj','Project',r=>r.proj],['meth','Payment',r=>METH[r.m]]],
      rowCls:r=>r.st==='overdue'?'fl-red':r.st==='soon'?'fl-amber':'',
      stripLbl:'Ageing (unpaid)',
      strip:[['cur','Current',r=>owe(r)&&r.st!=='overdue'],['a30','1–30 days',r=>owe(r)&&r.st==='overdue'&&r.odays<=30,'w1'],['a60','31–60 days',r=>owe(r)&&r.st==='overdue'&&r.odays>30&&r.odays<=60,'w2'],['a90','61–90 days',r=>owe(r)&&r.st==='overdue'&&r.odays>60&&r.odays<=90,'w3'],['a90p','90+ days',r=>owe(r)&&r.st==='overdue'&&r.odays>90,'w3']],
      panel:(r,redraw)=>{ OPEN={cfg,r,redraw}; const o=r.o, l=r.li!=null?(o.lines||[])[r.li]:null, X=J('ms-order-ops',{})[o.id]||{}, L=l?((X.lines||[])[r.li]||{}):{};
        const cols=l?(l.grid&&typeof l.grid==='object'?Object.entries(l.grid).map(([c,s])=>c+' '+Object.entries(s).filter(([,q])=>+q>0).map(([a,q])=>a+' '+q).join(', ')).join(' · '):(l.colours||[]).map(c=>c.c+(c.qty?' '+c.qty:'')).join(' · ')):'';
        const lineRows=r.kind==='Invoice'&&l?`<tr><td><a class="fx-plk" href="${esc(ordHref(r))}">${esc(l.name)}</a>${r.sample?'<small>'+esc(r.sample)+'</small>':''}${cols?'<small>'+esc(cols)+'</small>':''}${l.branding&&!/unbranded/i.test(l.branding)?'<small>'+esc(l.branding)+'</small>':''}</td><td class="num">${(l.qty||0).toLocaleString('en-GB')}</td><td class="num">${gbp(l.unit)}</td><td class="num">${gbp(r.net)}</td></tr>`
          :`<tr><td>${esc(r.what)}</td><td class="num">1</td><td class="num">${gbp(r.net)}</td><td class="num">${gbp(r.net)}</td></tr>`;
        const ev=CFG.cust.ev(r);
        const it=o.invoiceTo||{};
        drawer(`<div class="fx-dh"><div><span class="fx-dk">${esc(r.kind)}</span><h3>${esc(r.no)}</h3><span class="fx-pill ${CST[r.st][1]}">${CST[r.st][0]}</span></div><button type="button" class="fx-x" data-fxdx aria-label="Close">${ic('x',20)}</button></div>
          <div class="fx-dtot"><b>${gbp(r.gross)}</b><span>${r.paid?'Paid '+fD(r.paid.at):r.kind==='Credit note'?'Credit':r.due?'Due '+fD(r.due):''}</span></div>
          <section class="fx-ds"><h5>Customer</h5>${L_org(custId(r),r.cust,36)}<div class="fx-dpp">${L_per(r.contact,r.cust,24)}${it.name&&it.name!==r.contact?L_per(it.name,r.cust,24)+'<small>Invoice contact'+(it.email?' · '+esc(it.email):'')+'</small>':it.email?'<small>Invoices to '+esc(it.email)+'</small>':''}</div>${o.billing?'<p class="fx-dadr">'+esc(o.billing)+'</p>':''}</section>
          <section class="fx-ds fx-dg">${kv('Order','<a class="fx-lk" href="Merchsmith Orders.html#order='+esc(o.id)+'">'+esc(o.ref)+'</a>')}${kv('Handled by',L_per(r.am,'Mojo Promotions',20))}${kv('Customer PO',esc(o.po||'—'))}${kv('Project',r.proj?'<a class="fx-lk" href="'+esc(projHref(r.proj))+'">'+esc(r.proj)+'</a>'+(window.MSPREF&&MSPREF.of(r.proj)?' '+MSPREF.tag(r.proj):''):'')}${kv('Issued',fD(r.issued))}${kv('Due',r.due?fD(r.due):'—')}${kv('Payment',esc(METH[r.m])+(r.m==='account'?' · '+termDays(o)+' days':''))}</section>
          <section class="fx-ds"><h5>Lines</h5><table class="fx-dt"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Net</th></tr></thead><tbody>${lineRows}</tbody>
            <tfoot><tr><td colspan="3">Net</td><td class="num">${gbp(r.net)}</td></tr><tr><td colspan="3">VAT (${Math.round((o.vatRate==null?0.2:o.vatRate)*100)}%)</td><td class="num">${gbp(r.vat)}</td></tr><tr class="t"><td colspan="3">Total</td><td class="num">${gbp(r.gross)}</td></tr></tfoot></table></section>
          ${(()=>{ const pv=window.MSINT&&MSINT.provider(); if(!pv||!r.sy) return ''; const s=r.sy; return `<section class="fx-ds"><h5>Accounts · ${esc(pv[1])}</h5><div class="fx-acc">${MSINT.syncIcon(s)}<span>${s.st==='synced'?'In '+esc(pv[1])+(s.ref?' as <b>'+esc(s.ref)+'</b>':''):s.st==='pending'?'Waiting to send to '+esc(pv[1]):s.st==='error'?'<b class="fx-over">Not sent</b> · '+esc(s.err||''):'Before the sync start date, not sent'}</span>${s.st==='synced'?`<a class="fx-lk" href="#" onclick="return false">View in ${esc(pv[1])} ↗</a>`:s.st!=='skipped'?`<button type="button" class="fx-btn" data-dsync="${esc(r.no)}">${s.st==='error'?'Retry':'Send now'}</button>`:''}</div></section>`; })()}
          ${unpaid(r)&&window.MSINT&&MSINT.stripe().connected&&MSINT.stripe().links?`<section class="fx-ds"><h5>Pay by card</h5><div class="fx-acc"><code class="fx-code">${esc(MSINT.payLink(r.no))}</code><button type="button" class="fx-btn" data-dcopy="${esc(MSINT.payLink(r.no))}">Copy link</button></div><p class="fx-sm">Included in the invoice email and reminders.${MSINT.stripe().fee.mode==='pass'?' A '+MSINT.stripe().fee.uk+'% card fee is added for UK / European cards.':''}</p></section>`:''}
          ${notesSec(r,ev)}
          <div class="fx-dfa">${unpaid(r)?'<button type="button" class="fx-btn pri" data-dact="paid">'+ic('recv')+'Record payment</button><button type="button" class="fx-btn" data-dact="remind">'+ic('mail')+'Send reminder</button>':''}<a class="fx-btn" href="${esc(ordHref(r))}">${ic('ext')}Open in the order</a></div>`,
          b=>{ b.querySelectorAll('[data-dsync]').forEach(x=>x.onclick=()=>{ MSINT.retry(x.dataset.dsync); toast('Sent to '+MSINT.provider()[1]); redraw(); const nr=(cfg.id==='cust'?custRows():supRows()).find(z=>cfg.key(z)===x.dataset.dsync); if(nr) cfg.panel(nr,redraw); }); b.querySelectorAll('[data-dcopy]').forEach(x=>x.onclick=()=>{ try{ navigator.clipboard.writeText(x.dataset.dcopy); }catch(e){} toast('Payment link copied'); }); b.querySelectorAll('[data-dact]').forEach(x=>x.onclick=()=>cfg.act(x.dataset.dact,[r],()=>{ redraw(); const nr=custRows().find(z=>z.no===r.no); if(nr) cfg.panel(nr,redraw); })); });
      },
      cols:[['sel'],
        ['cust','Customer',r=>`${L_org(custId(r),r.cust)}${r.contact?`<small class="fx-sub">${L_per(r.contact,r.cust,20)}</small>`:''}`,r=>r.cust],
        ['no','Invoice',r=>`<button type="button" class="fx-nob" data-fxopen="${esc(r.no)}" title="View ${esc(r.no)}"><b class="fx-no">${esc(r.no)}</b></button><small>${esc(r.kind)}</small>`,r=>r.no],
        ['am','Handled by',r=>L_per(r.am,'Mojo Promotions',22),r=>r.am],
        ['order','Order',r=>`<a class="fx-lk" href="Merchsmith Orders.html#order=${esc(r.o.id)}">${esc(r.o.ref)}</a>${r.o.po?`<small>PO ${esc(r.o.po)}</small>`:''}`,r=>r.o.ref],
        ['what','For',r=>`<a class="fx-what fx-plk" href="${esc(ordHref(r))}">${esc(r.what)}</a>${r.sample?`<small>${esc(r.sample)}</small>`:''}${r.proj?`<small><a class="fx-plk2" href="${esc(projHref(r.proj))}">${esc(r.proj)}</a></small>`:''}`,r=>r.what],
        ['net','Net',r=>gbp(r.net),r=>r.net,1,L=>gbp(L.reduce((a,r)=>a+r.net,0))],
        ['vat','VAT',r=>gbp(r.vat),r=>r.vat,1,L=>gbp(L.reduce((a,r)=>a+r.vat,0))],
        ['gross','Total',r=>`<b>${gbp(r.gross)}</b>`,r=>r.gross,1,L=>`<b>${gbp(L.reduce((a,r)=>a+r.gross,0))}</b>`],
        ['issued','Issued',r=>fD(r.issued),r=>r.issued?+r.issued:0],
        ['due','Due',r=>r.due?`${fD(r.due)}${r.st==='overdue'?`<small class="fx-over">${r.odays} day${r.odays===1?'':'s'} overdue</small>`:''}`:'—',r=>r.due?+r.due:0],
        ['meth','Payment',r=>esc(METH[r.m])+(r.m==='account'?`<small>${termDays(r.o)} days</small>`:''),r=>r.m],
        ['st','Status',r=>`<span class="fx-stw"><span class="fx-pill ${CST[r.st][1]}">${CST[r.st][0]}</span>${r.disc?`<span class="fx-pill r" title="${esc((r.disc.note||'')+(r.disc.by?' · '+r.disc.by:''))}">${esc(MSRECV.discLabel(r.disc))}</span>`:''}${r.paidAmt?`<small>${gbp(r.paidAmt)} paid · ${gbp(r.bal)} left</small>`:''}${r.sy&&window.MSINT?MSINT.syncIcon(r.sy):''}</span>${r.paid?`<small>${r.paid.auto?esc(r.paid.method):'Paid '+fD(r.paid.at)}${r.paid.ref?' · '+esc(r.paid.ref):''}</small>`:r.rem.length?`<small>Reminder sent ${fD(r.rem[r.rem.length-1].at)}</small>`:''}`,r=>['overdue','soon','notdue','paid','credit'].indexOf(r.st)],
        ['act','',r=>`<span class="fx-acts">${unpaid(r)?`<button type="button" class="fx-ib" data-fxact="paid" data-fxk="${esc(r.no)}" title="Record payment" aria-label="Record payment for ${esc(r.no)}">${ic('recv')}</button><button type="button" class="fx-ib" data-fxact="remind" data-fxk="${esc(r.no)}" title="Send reminder" aria-label="Send a reminder for ${esc(r.no)}">${ic('mail')}</button>`:''}${r.dk?`<button type="button" class="fx-ib" data-fxdoc="${esc(r.no)}" title="Open ${esc(r.kind.toLowerCase())} ${esc(r.no)}" aria-label="Open ${esc(r.kind.toLowerCase())} ${esc(r.no)}">${ic('ext')}</button>`:''}${cmtCell(r)}</span>`]],
      bulk:[['paid','Record payment','recv'],...(window.MSPAY?[['card','Take card payment','']]:[]),['remind','Send reminders','mail']],
      csv:[['Invoice','Type','Customer','Contact','Handled by','Order','Customer PO','Project','For','Net','VAT','Total','Issued','Due','Payment','Status','Paid on'],r=>[r.no,r.kind,r.cust,r.contact,r.am,r.o.ref,r.o.po||'',window.MSPREF?MSPREF.withRef(r.proj||''):r.proj,r.what,r.net.toFixed(2),r.vat.toFixed(2),r.gross.toFixed(2),iso(r.issued),r.due?iso(r.due):'',METH[r.m],CST[r.st][0],r.paid&&r.paid.at?iso(r.paid.at):'']],
      open:r=>{ location.href='Merchsmith Orders.html#order='+r.o.id+(r.li!=null?'&item='+r.li:''); },
      act:(k,rs,done)=>{ const U=rs.filter(unpaid); if(!U.length) return toast('Nothing unpaid in the selection');
        // take a card payment: opens the pay page for that customer with the selected documents ticked
        if(k==='card'){ const cs=[...new Set(U.map(r=>r.o.customer||'citrix'))]; if(cs.length>1) return toast('Pick invoices for one customer at a time'); location.href='Merchsmith Finance.html#tab=billing&sub=recv&c='+encodeURIComponent(cs[0])+'&d='+encodeURIComponent(U.map(r=>r.no).join(','))+'&m=card'; return; }
        if(k==='paid'){ const cs=[...new Set(U.map(r=>r.o.customer||'citrix'))]; if(cs.length>1) return toast('Pick invoices for one customer at a time'); const h='#tab=billing&sub=recv&c='+encodeURIComponent(cs[0])+'&d='+encodeURIComponent(U.map(r=>r.no).join(',')); if(/Merchsmith%20Finance|Merchsmith Finance/.test(location.pathname)) location.hash=h; else location.href='Merchsmith Finance.html'+h; return; }
        if(k==='paid_old') return modal('Record payment'+(U.length>1?' · '+U.length+' invoices':' · '+U[0].no),`<p class="fx-sm">${U.length>1?'Total '+gbp(U.reduce((a,r)=>a+r.gross,0))+' from '+[...new Set(U.map(r=>r.cust))].join(', '):gbp(U[0].gross)+' from '+esc(U[0].cust)}.</p>
            <div class="fx-g2"><label class="fx-f"><span>Paid on</span><input type="date" data-pd value="${iso(new Date())}"></label><label class="fx-f"><span>Method</span><select data-pm><option>Bank transfer</option><option>Card</option><option>Cheque</option><option>Other</option></select></label></div>
            <label class="fx-f"><span>Reference (optional)</span><input data-pr placeholder="e.g. Remittance or bank reference"></label>`,w=>{ const d=w.querySelector('[data-pd]').value; if(!d) return 'Add the date it was paid.'; const PD=J('ms-fin-paid',{}); U.forEach(r=>PD[r.no]={at:d,by:who(),method:w.querySelector('[data-pm]').value,ref:w.querySelector('[data-pr]').value.trim()}); P('ms-fin-paid',PD); toast(U.length+' payment'+(U.length>1?'s':'')+' recorded'); done(); },'Record payment');
        if(k==='remind') return withBulk(B=>{ const who=B.meN(), G={}, skip=rs.filter(r=>!unpaid(r)).map(r=>r.no+' · '+(r.kind==='Credit note'?'credit note':'already paid'));
          U.forEach(r=>{ const cid=r.o.customer||'citrix', key=cid+'|'+(r.contact||''); (G[key]=G[key]||{cid,name:r.cust,to:r.contact||'',L:[]}).L.push(r); });
          const bal=r=>r.bal!=null?r.bal:r.gross, dl=r=>`• ${r.kind} ${r.no} · order ${r.o.ref} · ${gbp(bal(r))}${r.paidAmt?' (of '+gbp(r.gross)+')':''} · ${dueTxt(r)}`;
          B.compose({title:'Send payment reminders',from:B.meP(),intro:'One reminder per customer contact for the selected invoices and pro formas. Check and edit before sending.',empty:'Nothing unpaid in the selection.',skipped:skip,
            groups:Object.values(G).map(g=>{ const tot=g.L.reduce((a,r)=>a+bal(r),0), pp=B.custPerson(g.cid,g.name,g.to), Us=B.custUsers(g.cid,g.name).filter(u=>u.n!==g.to), fin=Us.filter(u=>/financ|account/i.test((u.role||'')+' '+(u.title||''))), late=g.L.some(r=>r.st==='overdue');
              return {title:(g.to?g.to+' · ':'')+g.name,g,sub:g.L.length+' document'+(g.L.length>1?'s':'')+' · '+gbp(tot)+(late?' · overdue':''),
                em:{to:[{n:pp.n,email:pp.email}],cc:fin.map(u=>({n:u.n,email:u.email})),sug:B.amSug(g.cid).concat(Us.filter(u=>!fin.includes(u)).slice(0,4).map(u=>({n:u.n,email:u.email,why:u.title||u.role||''}))),subject:'Payment reminder · '+(g.L.length<=2?g.L.map(r=>r.no).join(', '):g.name)},
                ctx:{first:B.firstN(g.to),company:g.name,project:g.L[0].proj||'',neededBy:''},
                text:`Hi ${B.firstN(g.to)},\n\nA friendly reminder that ${g.L.length>1?'these are':'this is'} ${late?'now overdue':'still to be paid'}:\n\n${g.L.map(dl).join('\n')}\n\n${g.L.length>1?'Total '+gbp(tot)+'\n\n':''}${window.MSPAY?'You can pay online here: '+new URL(MSPAY.payUrl(g.cid,g.L.map(r=>r.no).join(','),true),location.href).href+'\n\n':'Our bank details are on the invoice.\n\n'}Thanks,\n${who}`}; }),
            send:(Gs,via)=>{ const RM=J('ms-fin-rem',{}), at=new Date().toISOString();
              Gs.forEach(g=>{ g.g.L.forEach(r=>(RM[r.no]=RM[r.no]||[]).push({at,by:who,via}));
                [...new Set(g.g.L.map(r=>r.o.id))].forEach(id=>{ const R=g.g.L.filter(r=>r.o.id===id);
                  if(via==='chat'){ B.postCmt(id,'customer',g.text,who); B.notify('customer','Payment reminder from Mojo Promotions',g.text,'Merchsmith Orders.html#order='+id); }
                  B.logOrder(R[0].o,'Payment reminder sent to '+(g.g.to||g.g.name)+' by '+B.viaLog(g,via)+' · '+R.map(r=>r.no+' '+gbp(bal(r))).join(', '),who); }); });
              P('ms-fin-rem',RM); done(); },
            done:(Gs,via)=>'Payment reminder sent to '+Gs.length+' customer'+(Gs.length>1?'s':'')+' by '+B.viaTxt(via)}); });
      }};
    return table(el,cfg); }

  /* ---------- Supplier invoices ---------- */
  function sup(el){ if(!el) return; migrate();
    /* Invoice check: the supplier's uploaded invoice beside our PO, the difference, and what to do next (approve, query,
       pay, remittance), without leaving Finance. Opened from the row's last icon or the detail panel. */
    function cmpWin(r0,redraw){ let r=r0; const w=document.createElement('div'); w.className='fx-cw'; document.body.appendChild(w);
      const close=()=>{ w.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape'&&!document.querySelector('.fx-scrim,.ox-cscrim')) close(); };
      document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
      const after=()=>{ redraw&&redraw(); const nr=supRows().find(z=>z.po===r.po); if(nr){ r=nr; draw(); } else close(); };
      function draw(){ const o=r.o, X=J('ms-order-ops',{})[o.id]||{}, inv=r.inv, f=inv&&inv.file, src=f&&(f.data||f.img);
        const ls=(o.lines||[]).map((l,i)=>({l,i,L:(X.lines||[])[i]||{}})).filter(z=>r.li!=null?z.i===r.li:supOf(z.l)===r.sup&&!z.L.cancelled);
        const rows=r.aq!=null?`<tr><td>${esc(r.items[0])}<small>${esc(r.reason||'')}</small></td><td class="num">${r.aq}</td><td class="num">${gbp(r.au)}</td><td class="num">${gbp(r.exp)}</td></tr>`
          :ls.map(z=>`<tr><td>${esc(z.l.name)}${r.kind==='blank'?'<small>Blank stock</small>':''}${z.l.kind==='sample'?'<small>Sample</small>':''}${z.l.branding&&!/unbranded/i.test(z.l.branding)?'<small>'+esc(z.l.branding)+'</small>':''}</td><td class="num">${(z.l.qty||0).toLocaleString('en-GB')}</td><td class="num">${gbp(costOf(z.l))}</td><td class="num">${gbp(costOf(z.l)*(z.l.qty||0))}</td></tr>`).join('');
        const dif=r.diff!=null&&Math.abs(r.diff)>0.5, FA=window.MSFINACC, ro=FA&&FA.viewOnly(), R=r.pd&&r.pd.rem&&remOf(r.pd.rem);
        const fileHTML=!inv?`<div class="fx-cwnone">${ic('mail',22)}<b>No invoice from ${esc(r.sup)} yet</b><span>PO sent ${fD(r.sent)}. Chase them, or the supplier uploads it in their portal.</span></div>`
          :src?(/^data:image|\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(src)?`<img src="${esc(src)}" alt="Invoice ${esc(inv.no||'')}">`:`<iframe src="${esc(src)}" title="Invoice ${esc(inv.no||'')}"></iframe>`)
          :`<div class="fx-cwnone">${ic('ext',22)}<b>${esc(inv.kind==='proforma'?'Pro forma':'Invoice')} ${esc(inv.no||'')}</b><span>${gbp(inv.amount)} · received ${fD(inv.at)}</span><span class="fx-sm">Example invoice with no file attached. Uploaded PDFs show here.</span></div>`;
        const state=r.pd?`<span class="fx-pill g">Paid</span> ${fD(r.pd.at)}${r.pd.ref?' · '+esc(r.pd.ref):''}${R?' · remittance '+esc(R.no)+(R.sent?' sent '+fD(R.sent.at):' not sent'):''}`
          :r.ap?`<span class="fx-pill b">Approved</span> by ${esc(r.ap.by)} ${fD(r.ap.at)}${r.due?' · pay by '+fD(r.due):''}`
          :r.pend?`<span class="fx-pill a">Awaiting Admin</span> approved by ${esc(r.pend.by)} · ${esc(r.pend.why)}`
          :inv?`<span class="fx-pill ${dif?'r':'a'}">${dif?'Differs':'To approve'}</span>${r.due?' · pay by '+fD(r.due):''}`:`<span class="fx-pill p">Awaiting invoice</span>`;
        const B=(k,l,pri)=>`<button type="button" class="fx-btn${pri?' pri':''}" data-cwa="${k}">${l}</button>`;
        const acts=ro?'<span class="fx-sm">View only</span>':[
          !inv?B('chase',ic('mail')+'Chase invoice',1):'',
          inv&&!r.ap&&!r.pd&&canAp(r)?B('approve',ic('check')+(r.pend?'Confirm approval':'Approve for payment'),1):'',
          inv&&!r.ap&&!r.pd&&r.pend&&!canAp(r)?'<span class="fx-sm">Waiting for an Admin to confirm.</span>':'',
          inv&&!r.ap&&!r.pd&&!r.pend&&FA&&!FA.isApprover()?'<span class="fx-sm">You’re not an approver.</span>':'',
          dif&&!r.pd?B('chase',ic('mail')+'Query the difference'):'',
          r.ap&&!r.pd?B('paid','£ Record payment',1):'',
          r.pd&&R?B('rview','View remittance')+B('rsend',R.sent?'Resend remittance':'Send remittance',!R.sent):'',
          r.pd&&!R?B('rmake','Create remittance advice'):'',
          src?B('dl','Download invoice'):''].join('');
        w.innerHTML=`<div class="fx-cwm" role="dialog" aria-modal="true" aria-label="Invoice check ${esc(r.po)}">
          <div class="fx-cwh"><div><b>${inv?'Invoice check':'Purchase order'} · ${esc(r.po)}</b><span>${esc(r.sup)} · order ${esc(o.ref)} · ${esc(r.cust)}</span></div><button type="button" class="fx-x" data-cwx aria-label="Close">${ic('x',18)}</button></div>
          <div class="fx-cwsum"><div><span>Our PO</span><b>${r.exp!=null?gbp(r.exp):'—'}</b><small>${r.exp!=null?'Net · VAT '+gbp(nvt(r.exp,r).vat)+' · total '+gbp(nvt(r.exp,r).gross):''}</small><small>Sent ${fD(r.sent)}</small></div><div><span>Invoiced</span><b>${inv?gbp(inv.amount):'—'}</b><small>${inv?'Net · VAT '+gbp(nvt(+inv.amount||0,r).vat)+' · total '+gbp(nvt(+inv.amount||0,r).gross):''}</small><small>${inv?esc(inv.no||'')+' · '+fD(inv.at):'Not received'}</small></div><div class="${!inv?'':dif?'bad':'ok'}"><span>Difference</span><b>${!inv?'—':dif?(r.diff>0?'+':'')+gbp(r.diff):'Matches'}</b><small>${!inv?'':dif?(r.diff>0?'Charged more than the PO':'Charged less than the PO'):'Within 50p of the PO'}</small></div></div>
          <div class="fx-cwb"><section><h5>Supplier’s invoice${inv?' · '+esc(inv.no||''):''}</h5><div class="fx-cwf">${fileHTML}</div></section>
            <section><h5>Our purchase order · ${esc(r.po)}</h5><table class="fx-dt"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit cost</th><th class="num">Total</th></tr></thead><tbody>${rows||'<tr><td colspan="4">—</td></tr>'}</tbody>
              <tfoot><tr><td colspan="3">PO value</td><td class="num">${r.exp!=null?gbp(r.exp):'—'}</td></tr>${inv?`<tr><td colspan="3">Invoiced</td><td class="num">${gbp(inv.amount)}</td></tr><tr class="t"><td colspan="3">Difference</td><td class="num${dif?' fx-over':''}">${dif?(r.diff>0?'+':'')+gbp(r.diff):'£0.00'}</td></tr>`:''}</tfoot></table>
              <div class="fx-cwst">${state}</div></section></div>
          <div class="fx-cwf2"><span class="fx-cwacts">${acts}</span><button type="button" class="fx-btn" data-cwx>Close</button></div></div>`;
        w.querySelectorAll('[data-cwx]').forEach(b=>b.onclick=close);
        w.querySelectorAll('[data-cwa]').forEach(b=>b.onclick=()=>{ const k=b.dataset.cwa;
          if(k==='dl'){ const a=document.createElement('a'); a.href=src; a.download=f.name||('Invoice '+(inv.no||'')); document.body.appendChild(a); a.click(); a.remove(); return; }
          if(k==='rview') return viewRemit(R.no); if(k==='rsend') return sendRemits([R],after);
          if(k==='rmake'){ const R2=makeRemit(r.sup,[r],String(r.pd.at||iso(new Date())).slice(0,10),r.pd.ref||'',who(),''); toast('Remittance advice '+R2.no+' created'); return after(); }
          cfg.act(k,[r],after); }); }
      draw(); }
    const sumI=rs=>gbp(rs.reduce((a,r)=>a+(r.inv?nvt(+r.inv.amount||0,r).gross:0),0)), open=r=>r.inv&&!r.pd;
    const cfg=CFG.sup={id:'sup',ev:r=>{ const o=r.o, X=J('ms-order-ops',{})[o.id]||{}, ls=(o.lines||[]).map((l,i)=>({l,i,L:(X.lines||[])[i]||{}})).filter(z=>['blank','extra','scredit'].includes(r.kind)?z.i===r.li:supOf(z.l)===r.sup&&!z.L.cancelled); const oa=r.aq!=null?null:ls.map(z=>z.L.oa).find(Boolean), first=r.aq!=null?null:ls[0]&&ls[0].L; return [r.sent?{t:'PO sent',at:r.sent}:null,oa?{t:'Acknowledged'+(oa.ref?' · '+esc(oa.ref):''),at:oa.at}:null,first&&first.t&&first.t.dispatch?{t:'Dispatched',at:first.t.dispatch}:null,r.inv?{t:'Invoice received · '+esc(r.inv.no||''),at:r.inv.at}:null,
          r.ap?{t:'Approved for payment',at:r.ap.at,by:esc(r.ap.by),c:'ok'}:null,r.pd?{t:'Paid'+(r.pd.ref?' · '+esc(r.pd.ref):''),at:r.pd.at,by:r.pd.by?esc(r.pd.by):'',c:'ok'}:null,r.st==='overdue'?{t:'Payment overdue',at:new Date(),c:'bad'}:null]; },noun:'purchase orders',minW:1260,ph:'Search supplier, PO, order, invoice or product',dateLbl:'PO sent',sort0:'sent',chip0:'all',
      rows:supRows,key:r=>r.po,dateOf:r=>r.sent?new Date(r.sent):null,text:r=>[r.sup,r.po,r.o.ref,r.cust,(r.inv&&r.inv.no)||'',...r.items,cmtText(r)].join(' '),
      empty:'No purchase orders sent yet. They appear here once you Check & send an order to a supplier.',
      kpis:[['await','Awaiting invoice',r=>r.st==='await',0],['review','To approve',r=>r.st==='review'||r.st==='differs'||r.st==='admin',0],['diff','Differences',r=>r.st==='differs',1,rs=>gbp(rs.reduce((a,r)=>a+(r.diff||0),0))],['topay','To pay',r=>r.st==='approved'||r.st==='overdue',0,sumI],['paid30','Paid · last 30 days',r=>r.pd&&(today()-new Date(r.pd.at))<=30*DAY,0,sumI]],
      chips:[['all','All',()=>true],['await','Awaiting invoice',r=>r.st==='await'],['review','To approve',r=>r.st==='review'],['differs','Differs',r=>r.st==='differs',1],['admin','Awaiting Admin',r=>r.st==='admin'],['approved','To pay',r=>r.st==='approved'],['overdue','Payment overdue',r=>r.st==='overdue',1],['paid','Paid',r=>r.st==='paid'],
        ['kpo','Product POs',r=>r.kind==='po'],['kblank','Blank stock POs',r=>r.kind==='blank'],['kextra','Additional POs',r=>r.kind==='extra'],['kcred','Supplier credits',r=>r.kind==='scredit'],['kpf','Supplier pro formas',r=>!!(r.inv&&r.inv.kind==='proforma')],['kcx','Cancelled POs',r=>r.kind==='cxpo'],['ysync','Bill in accounts',r=>r.sy&&r.sy.st==='synced'],['ywait','Waiting to send',r=>r.sy&&r.sy.st==='pending'],['yerr','Not sent · error',r=>r.sy&&r.sy.st==='error',1]],
      chipRows:[['Status',['all','await','review','differs','admin','approved','overdue','paid']],['Type',['kpo','kblank','kextra','kcred','kpf','kcx']],...(window.MSINT&&MSINT.provider()?[['Accounts',['ysync','ywait','yerr']]]:[])],
      dd:[['sup','Supplier',r=>r.sup],['cust','Customer',r=>r.cust]],
      rowCls:r=>r.st==='differs'||r.st==='overdue'?'fl-red':r.st==='review'?'fl-amber':'',
      panel:(r,redraw)=>{ OPEN={cfg,r,redraw}; const o=r.o, X=J('ms-order-ops',{})[o.id]||{}, ls=(o.lines||[]).map((l,i)=>({l,i,L:(X.lines||[])[i]||{}})).filter(z=>['blank','extra','scredit'].includes(r.kind)?z.i===r.li:supOf(z.l)===r.sup&&!z.L.cancelled);
        let lr2=null; const lr=ls.map(z=>`<tr><td><a class="fx-plk" href="Merchsmith Orders.html#order=${esc(o.id)}&item=${z.i}">${esc(z.l.name)}</a>${r.kind==='blank'?'<small>Blank stock</small>':''}${z.l.kind==='sample'?'<small>Sample</small>':''}</td><td class="num">${(z.l.qty||0).toLocaleString('en-GB')}</td><td class="num">${gbp(costOf(z.l))}</td><td class="num">${gbp(costOf(z.l)*(z.l.qty||0))}</td></tr>`).join('');
        if(r.aq!=null) lr2=`<tr><td>${esc(r.items[0])}<small>${esc(r.reason||'')}</small></td><td class="num">${r.aq}</td><td class="num">${gbp(r.au)}</td><td class="num">${gbp(r.exp)}</td></tr>`;
        const oa=r.aq!=null?null:ls.map(z=>z.L.oa).find(Boolean), first=r.aq!=null?null:ls[0]&&ls[0].L;
        const ev=CFG.sup.ev(r);
        drawer(`<div class="fx-dh"><div><span class="fx-dk">${r.kind==='blank'?'Blank stock PO':r.kind==='extra'?'Additional PO':r.kind==='scredit'?'Supplier credit':'Purchase order'}</span><h3>${esc(r.po)}</h3><span class="fx-pill ${SST[r.st][1]}">${SST[r.st][0]}</span></div><button type="button" class="fx-x" data-fxdx aria-label="Close">${ic('x',20)}</button></div>
          <div class="fx-dtot"><b>${r.inv?gbp(r.inv.amount):r.exp!=null?gbp(r.exp):'—'}</b><span>${r.inv?'Invoiced':'PO value'}${r.diff!=null&&Math.abs(r.diff)>0.5?' · <em class="fx-over">'+(r.diff>0?'+':'')+gbp(r.diff)+' vs PO</em>':r.inv?' · matches the PO':''}</span></div>
          <section class="fx-ds"><h5>Supplier</h5>${L_sup(r.sup,36)}</section>
          <section class="fx-ds fx-dg">${kv('Order','<a class="fx-lk" href="Merchsmith Orders.html#order='+esc(o.id)+'">'+esc(o.ref)+'</a>')}${kv('Customer',L_org(custId(r),r.cust,20))}${kv('PO sent',fD(r.sent))}${kv('Invoice',r.inv?esc(r.inv.no||'—'):'Not received')}${kv('Invoice date',r.inv?fD(r.inv.at):'')}${kv('Pay by',r.due?fD(r.due):'')}</section>
          <section class="fx-ds"><h5>On this PO</h5><table class="fx-dt"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit cost</th><th class="num">Total</th></tr></thead><tbody>${lr2||lr||'<tr><td colspan="4">—</td></tr>'}</tbody>
            <tfoot><tr><td colspan="3">PO value</td><td class="num">${r.exp!=null?gbp(r.exp):'—'}</td></tr>${r.inv?'<tr><td colspan="3">Invoiced</td><td class="num">'+gbp(r.inv.amount)+'</td></tr><tr class="t"><td colspan="3">Difference</td><td class="num'+(r.diff&&Math.abs(r.diff)>0.5?' fx-over':'')+'">'+(r.diff==null?'—':(r.diff>0?'+':'')+gbp(r.diff))+'</td></tr>':''}</tfoot></table></section>
          ${(()=>{ const pv=window.MSINT&&MSINT.provider(); if(!pv||!r.sy) return ''; const s=r.sy; return `<section class="fx-ds"><h5>Accounts · ${esc(pv[1])}</h5><div class="fx-acc">${MSINT.syncIcon(s)}<span>${s.st==='synced'?'In '+esc(pv[1])+(s.ref?' as <b>'+esc(s.ref)+'</b>':''):s.st==='pending'?'Waiting to send to '+esc(pv[1]):s.st==='error'?'<b class="fx-over">Not sent</b> · '+esc(s.err||''):'Before the sync start date, not sent'}</span>${s.st==='synced'?`<a class="fx-lk" href="#" onclick="return false">View in ${esc(pv[1])} ↗</a>`:s.st!=='skipped'?`<button type="button" class="fx-btn" data-dsync="${esc(r.po)}">${s.st==='error'?'Retry':'Send now'}</button>`:''}</div></section>`; })()}
          ${r.pd&&r.kind!=='scredit'?(()=>{ const R=r.pd.rem&&remOf(r.pd.rem), ac=R&&R.source==='acct', st=R?R.sent?'Sent '+(R.sent.at?fD(R.sent.at):'')+(R.sent.to?' to '+esc(R.sent.to):'')+(R.sent.via==='chat'?' by chat':R.sent.via==='acct'?' by '+esc(R.sent.by):' by email'):ac?'Not sent':'Not sent yet':'';
            return `<section class="fx-ds"><h5>Remittance advice</h5>${R?`<div class="fx-acc"><span><b>${esc(R.no)}</b> · ${gbp(R.total)} · ${R.items.length} invoice${R.items.length>1?'s':''}<small class="fx-sub" style="display:block">${st}</small></span><button type="button" class="fx-btn" data-drem="view">View</button><button type="button" class="fx-btn" data-drem="send">${R.sent?'Resend':'Send'}</button></div>`:`<div class="fx-acc"><span class="fx-sm">No remittance advice for this payment.</span><button type="button" class="fx-btn" data-drem="make">Create remittance advice</button></div>`}</section>`; })():''}
          ${notesSec(r,ev)}
          <div class="fx-dfa">${r.inv&&!r.ap&&!r.pd&&canAp(r)?'<button type="button" class="fx-btn pri" data-dact="approve">'+ic('check')+(r.pend?'Confirm approval':'Approve for payment')+'</button>':''}${r.pend&&!canAp(r)?'<span class="fx-sm">Waiting for an Admin to confirm.</span>':''}${r.ap&&!r.pd?'<button type="button" class="fx-btn pri" data-dact="paid">Record payment</button>':''}${!r.inv?'<button type="button" class="fx-btn" data-dact="chase">'+ic('mail')+'Chase invoice</button>':''}${r.kind!=='scredit'?'<button type="button" class="fx-btn" data-dcmp>'+(r.inv?'Check against the PO':'View the PO')+'</button>':''}<a class="fx-btn" href="${esc(ordHref(r))}">${ic('ext')}Open in the order</a></div>`,
          b=>{ const reo=()=>{ redraw(); const nr=supRows().find(z=>z.po===r.po); if(nr) cfg.panel(nr,redraw); };
            b.querySelectorAll('[data-dcmp]').forEach(x=>x.onclick=()=>cmpWin(r,reo));
            b.querySelectorAll('[data-drem]').forEach(x=>x.onclick=()=>{ const a=x.dataset.drem, no=r.pd&&r.pd.rem; if(a==='view') return viewRemit(no); if(a==='send') return sendRemits([remOf(no)],reo);
              if(a==='make'){ const R=makeRemit(r.sup,[r],String(r.pd.at||iso(new Date())).slice(0,10),r.pd.ref||'',who(),''); toast('Remittance advice '+R.no+' created'); reo(); } });
            b.querySelectorAll('[data-dsync]').forEach(x=>x.onclick=()=>{ MSINT.retry(x.dataset.dsync); toast('Sent to '+MSINT.provider()[1]); redraw(); const nr=(cfg.id==='cust'?custRows():supRows()).find(z=>cfg.key(z)===x.dataset.dsync); if(nr) cfg.panel(nr,redraw); }); b.querySelectorAll('[data-dcopy]').forEach(x=>x.onclick=()=>{ try{ navigator.clipboard.writeText(x.dataset.dcopy); }catch(e){} toast('Payment link copied'); }); b.querySelectorAll('[data-dact]').forEach(x=>x.onclick=()=>cfg.act(x.dataset.dact,[r],()=>{ redraw(); const nr=supRows().find(z=>z.po===r.po); if(nr) cfg.panel(nr,redraw); })); });
      },
      cols:[['sel'],
        ['sup','Supplier',r=>`${L_sup(r.sup)}${r.kind==='cxpo'?'<small class="fx-sub">PO cancelled · supplier changed</small>':r.kind==='blank'?'<small class="fx-sub">Blank stock</small>':r.kind==='extra'?'<small class="fx-sub">Additional PO · '+esc(r.reason||'')+'</small>':r.kind==='scredit'?'<small class="fx-sub">Supplier credit · '+esc(r.reason||'')+'</small>':''}`,r=>r.sup],
        ['po','PO',r=>`<button type="button" class="fx-nob" data-fxopen="${esc(r.po)}" title="View ${esc(r.po)}"><b class="fx-no">${esc(r.po||'—')}</b></button><small>Sent ${fD(r.sent)}</small>`,r=>r.po],
        ['order','Order',r=>`<a class="fx-lk" href="Merchsmith Orders.html#order=${esc(r.o.id)}">${esc(r.o.ref)}</a><small class="fx-sub">${L_org(custId(r),r.cust,18)}</small>`,r=>r.o.ref],
        ['items','Items',r=>`<a class="fx-what fx-plk" href="${esc(ordHref(r))}">${esc(r.items[0]||'—')}</a>${r.items.length>1?`<small>+ ${r.items.length-1} more</small>`:''}`,r=>r.items[0]||''],
        ['exp','PO value',r=>r.exp!=null?nvtHTML(r.exp,r):'—',r=>r.exp||0,1,L=>nvtSum(L,r=>r.exp)],
        ['inv','Invoice',r=>r.inv?`<button type="button" class="fx-nob" data-fxopen="${esc(r.po)}" title="View invoice ${esc(r.inv.no||'')}"><b class="fx-no">${esc(r.inv.no||'—')}</b></button><small>${r.inv.kind==='proforma'?'Pro forma · ':''}Received ${fD(r.inv.at)}</small>`:'<span class="fx-mute">Not received</span>',r=>r.inv?r.inv.no||'':''],
        ['amt','Invoiced',r=>r.inv?nvtHTML(+r.inv.amount||0,r):'—',r=>r.inv?+r.inv.amount||0:0,1,L=>nvtSum(L,r=>r.inv?+r.inv.amount||0:null)],
        ['diff','Difference',r=>r.diff==null?'—':Math.abs(r.diff)<=0.5?'<span class="fx-ok">Matches</span>':`<b class="fx-over">${r.diff>0?'+':''}${gbp(r.diff)}</b>`,r=>r.diff||0,1],
        ['due','Pay by',r=>r.due?fD(r.due)+(r.st==='overdue'?'<small class="fx-over">Overdue</small>':''):'—',r=>r.due?+r.due:0],
        ['st','Status',r=>`<span class="fx-stw"><span class="fx-pill ${SST[r.st][1]}">${SST[r.st][0]}</span>${r.sy&&window.MSINT?MSINT.syncIcon(r.sy):''}</span>${r.pd?`<small>Paid ${fD(r.pd.at)}${r.pd.ref?' · '+esc(r.pd.ref):''}</small>`:r.ap?`<small class="fx-sub">Approved by ${L_per(r.ap.by,'Mojo Promotions',18)}</small>`:r.pend?`<small class="fx-sub">Approved by ${esc(r.pend.by)} · needs an Admin (${esc(r.pend.why)})</small>`:''}`,r=>['differs','admin','review','overdue','approved','await','paid'].indexOf(r.st)],
        ['act','',r=>`<span class="fx-acts">${r.kind==='scredit'&&!r.pd?`<button type="button" class="fx-ib" data-fxact="paid" data-fxk="${esc(r.po)}" title="Mark credit as used" aria-label="Mark ${esc(r.po)} as used">${ic('check')}</button>`:''}${r.kind!=='scredit'&&r.inv&&!r.ap&&!r.pd&&canAp(r)?`<button type="button" class="fx-ib" data-fxact="approve" data-fxk="${esc(r.po)}" title="Approve for payment" aria-label="Approve ${esc(r.po)} for payment">${ic('check')}</button>`:''}${r.ap&&!r.pd?`<button type="button" class="fx-ib" data-fxact="paid" data-fxk="${esc(r.po)}" title="Record payment" aria-label="Record payment for ${esc(r.po)}">£</button>`:''}${!r.inv?`<button type="button" class="fx-ib" data-fxact="chase" data-fxk="${esc(r.po)}" title="Chase invoice" aria-label="Chase the invoice for ${esc(r.po)}">${ic('mail')}</button>`:''}${r.kind!=='scredit'?`<button type="button" class="fx-ib" data-fxcmp="${esc(r.po)}" title="${r.inv?'Check the invoice against the PO':'View the PO'}" aria-label="${r.inv?'Check invoice '+esc(r.inv.no||'')+' against '+esc(r.po):'View '+esc(r.po)}">${ic('ext')}</button>`:''}${cmtCell(r)}</span>`]],
      bulk:[['approve','Approve','check'],['paid','Record payment',''],['chase','Chase invoices','mail']],
      bulkOk:k=>k!=='approve'||!window.MSFINACC||MSFINACC.isApprover(),
      cmp:(r,redraw)=>cmpWin(r,redraw),
      csv:[['Supplier','PO','Type','Order','Customer','Items','PO sent','PO net','PO VAT','PO total','Invoice','Invoice date','Invoice net','Invoice VAT','Invoice total','Difference (net)','Pay by','Status','Paid on'],r=>[r.sup,r.po,r.kind==='blank'?'Blank stock':'Product',r.o.ref,r.cust,r.items.join('; '),r.sent?iso(r.sent):'',...(r.exp!=null?(a=>[a.net,a.vat,a.gross].map(n=>n.toFixed(2)))(nvt(r.exp,r)):['','','']),r.inv?r.inv.no||'':'',r.inv&&r.inv.at?iso(r.inv.at):'',...(r.inv?(a=>[a.net,a.vat,a.gross].map(n=>n.toFixed(2)))(nvt(+r.inv.amount||0,r)):['','','']),r.diff!=null?r.diff.toFixed(2):'',r.due?iso(r.due):'',SST[r.st][0],r.pd?iso(r.pd.at):'']],
      open:r=>{ location.href='Merchsmith Orders.html#order='+r.o.id+(r.li!=null?'&item='+r.li:''); },
      act:(k,rs,done)=>{ const S=J('ms-fin-sup',{});
        if(k==='approve'){ const FA=window.MSFINACC, adm=!FA||FA.fullApprover(), by0=FA?FA.me():who();
          if(FA&&FA.viewOnly()) return toast('You have view-only access to Finance');
          if(FA&&!FA.isApprover()) return toast('You’re not an approver for supplier invoices. Admins choose approvers in Finance › Access.');
          const A=rs.filter(r=>r.inv&&!r.ap&&!r.pd&&r.kind!=='scredit'&&(adm||!r.pend)); if(!A.length) return toast(rs.some(r=>r.pend)?'Already sent to an Admin to confirm':'Nothing to approve in the selection');
          const dif=r=>r.diff!=null&&Math.abs(r.diff)>0.5, D=A.filter(dif), amt=r=>+r.inv.amount||0;
          // approvers: up to the limit and matching the PO is approved now; anything else goes to an Admin to confirm
          const lim=FA?FA.get().limit:0, why=r=>dif(r)?'differs from the PO':'over the '+gbp(lim)+' limit', E=adm?[]:A.filter(r=>FA.rule(amt(r),dif(r))==='admin'), OK=A.filter(r=>!E.includes(r));
          return modal('Approve for payment',`<p class="fx-sm">${A.length} invoice${A.length>1?'s':''} · ${gbp(A.reduce((a,r)=>a+amt(r),0))}.</p>${D.length?`<div class="fx-warn"><b>${D.length} differ${D.length===1?'s':''} from the PO</b>${D.map(r=>`<span>${esc(r.po)} · ${esc(r.sup)}: ${r.diff>0?'+':''}${gbp(r.diff)}</span>`).join('')}</div>`:''}${A.some(r=>r.pend)?`<div class="fx-warn"><b>Approved by an approver, waiting for you to confirm</b>${A.filter(r=>r.pend).map(r=>`<span>${esc(r.po)} · ${esc(r.sup)} · ${gbp(amt(r))} · ${esc(r.pend.by)}, ${esc(r.pend.why)}</span>`).join('')}</div>`:''}${E.length?`<div class="fx-warn"><b>${E.length===A.length?'These go':E.length+' go'} to an Admin to confirm</b>${E.map(r=>`<span>${esc(r.po)} · ${esc(r.sup)} · ${gbp(amt(r))} · ${why(r)}</span>`).join('')}<span>${OK.length?OK.length+' other'+(OK.length>1?'s are':' is')+' approved now.':'They show as Awaiting Admin until then.'}</span></div>`:''}<label class="fx-f"><span>Pay by</span><input type="date" data-due value="${iso(A[0].due||new Date(Date.now()+30*DAY))}"></label>${D.length?'<label class="fx-chk2"><input type="checkbox" data-ackd> I’ve checked the differences and they’re agreed with the supplier</label>':''}`,
            w=>{ if(D.length&&!w.querySelector('[data-ackd]').checked) return 'Tick to confirm the differences are agreed.'; const due=w.querySelector('[data-due]').value, at=new Date().toISOString();
              OK.forEach(r=>{ const x=S[r.po]=Object.assign(S[r.po]||{},{approved:{at,by:by0,first:r.pend?{by:r.pend.by,at:r.pend.at}:null},due:due||(r.pend&&r.pend.due)||null}); delete x.pending; });
              E.forEach(r=>{ S[r.po]=Object.assign(S[r.po]||{},{pending:{at,by:by0,why:why(r),due:due||null}}); });
              P('ms-fin-sup',S);
              if(E.length) try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'invoice_approval',title:'Supplier invoice'+(E.length>1?'s':'')+' to confirm · '+gbp(E.reduce((a,r)=>a+amt(r),0)),body:by0+' approved '+E.map(r=>r.po+' ('+r.sup+')').join(', ')+' · needs an Admin',href:'Merchsmith Finance.html#tab=billing&sub=sup'}); }catch(e){}
              toast([OK.length?OK.length+' approved for payment':'',E.length?E.length+' sent to an Admin to confirm':''].filter(Boolean).join(' · ')); done(); },E.length===A.length?'Send to Admin':'Approve'); }
        if(k==='paid'){ const C2=rs.filter(r=>r.kind==='scredit'&&!r.pd); if(C2.length&&C2.length===rs.length){ C2.forEach(r=>{ S[r.po]=Object.assign(S[r.po]||{},{paid:{at:new Date().toISOString().slice(0,10),by:who(),ref:'Used against a payment'}}); }); P('ms-fin-sup',S); toast(C2.length+' credit'+(C2.length>1?'s':'')+' marked as used'); return done(); }
          const A=rs.filter(r=>r.ap&&!r.pd); if(!A.length) return toast('Approve the invoices first');
          const SPS=[...new Set(A.map(r=>r.sup))];
          return modal('Record supplier payment',`<p class="fx-sm">${A.length} invoice${A.length>1?'s':''} · ${gbp(A.reduce((a,r)=>a+nvt(+r.inv.amount||0,r).gross,0))} inc. VAT to ${SPS.join(', ')}.</p><div class="fx-g2"><label class="fx-f"><span>Paid on</span><input type="date" data-pd value="${iso(new Date())}"></label><label class="fx-f"><span>Reference (optional)</span><input data-pr placeholder="e.g. BACS run 14 Oct"></label></div>
            <div class="fx-remo"><b>Remittance advice</b><span>${SPS.length>1?SPS.length+' are made, one per supplier':'One is made for '+esc(SPS[0])}, listing the invoices paid.</span><label><input type="radio" name="fxrem" value="send" checked> Email it to ${SPS.length>1?'each supplier':'the supplier'} now</label><label><input type="radio" name="fxrem" value="later"> Don’t send now · you can send it later from the invoice</label></div>`,
            w=>{ const d=w.querySelector('[data-pd]').value; if(!d) return 'Add the date it was paid.'; const ref=w.querySelector('[data-pr]').value.trim(), by=who();
              A.forEach(r=>{ S[r.po]=Object.assign(S[r.po]||{},{paid:{at:d,by,ref}}); }); P('ms-fin-sup',S);
              const recs=SPS.map(sp=>makeRemit(sp,A.filter(r=>r.sup===sp),d,ref,by,''));
              toast(A.length+' payment'+(A.length>1?'s':'')+' recorded · remittance '+recs.map(x=>x.no).join(', ')); done();
              if((w.querySelector('input[name="fxrem"]:checked')||{}).value==='send') setTimeout(()=>sendRemits(recs,done),150); },'Record payment'); }
        if(k==='chase') return withBulk(B=>{ const who=B.meN(), G={}, skip=[];
          // what to ask each supplier: an invoice for POs without one, or a corrected invoice / credit where it differs from the PO
          const ask=r=>!r.inv&&r.kind!=='scredit'?'need':r.st==='differs'?'diff':null;
          rs.forEach(r=>{ const a=ask(r); if(!a){ skip.push(r.po+' · '+r.sup+' · '+(r.pd?'paid':r.kind==='scredit'?'credit':'invoice received')); return; } (G[r.sup]=G[r.sup]||[]).push({r,a}); });
          const line=z=>z.a==='need'?`• ${z.r.po} · ${z.r.items.join(', ')} · order ${z.r.o.ref}${z.r.exp?' · '+gbp(z.r.exp)+' + VAT':''} · please send your invoice`
            :`• ${z.r.po} · your invoice ${z.r.inv.no||''} is ${gbp(z.r.inv.amount)}, our PO was ${gbp(z.r.exp)} (${z.r.diff>0?'+':''}${gbp(z.r.diff)}) · please send a corrected invoice or a credit note`;
          B.compose({title:'Chase supplier invoices',from:B.meP(),intro:'One message per supplier for the selected POs: invoices still to come, and invoices that don’t match the PO. Check and edit before sending.',empty:'Nothing to chase in the selection: every PO has an invoice that matches.',skipped:skip,
            groups:Object.entries(G).map(([sp,L])=>{ const to=[...new Map(L.map(z=>B.supTo((z.r.items[0]||'').replace(/ \(sample\)$/,''),sp)).filter(Boolean).map(c=>[c.email,c])).values()], nd=L.filter(z=>z.a==='need').length, df=L.length-nd;
              // invoices that differ: our PO and their invoice go with the message
              const att=L.filter(z=>z.a==='diff').flatMap(z=>[{name:z.r.po+'.pdf'},Object.assign({name:(z.r.inv.no||'Invoice '+z.r.po)+'.pdf'},z.r.inv.file&&z.r.inv.file.name?{name:z.r.inv.file.name,file:z.r.inv.file}:{})]);
              return {sp,title:sp,L,attach:att,sub:[nd?nd+' invoice'+(nd>1?'s':'')+' to come':'',df?df+' not matching the PO':''].filter(Boolean).join(' · ')+' · '+[...new Set(L.map(z=>z.r.o.ref))].join(', '),
                em:{to,cc:[],sug:B.supList(sp).filter(c=>!to.some(t=>t.email===c.email)).map(c=>({n:c.n,email:c.email,why:c.role||''})),subject:(df&&!nd?'Invoice query · ':'Invoice needed · ')+(L.length<=2?L.map(z=>z.r.po).join(', '):L.length+' purchase orders')},
                ctx:{first:B.firstN((to[0]||{}).n),company:sp,project:L[0].r.o.project||'',neededBy:''},
                text:`Hi ${sp} team,\n\n${nd&&df?'Could you help with the following?':nd?'We’re still waiting for your invoice'+(nd>1?'s':'')+' for:':'The invoice'+(df>1?'s':'')+' below '+(df>1?'don’t':'doesn’t')+' match our purchase order'+(df>1?'s':'')+':'}\n\n${L.map(line).join('\n')}${df?'\n\nOur PO and your invoice are attached.':''}\n\nThanks,\n${who}`}; }),
            send:(Gs,via)=>{ Gs.forEach(g=>{ [...new Set(g.L.map(z=>z.r.o.id))].forEach(id=>{ const Z=g.L.filter(z=>z.r.o.id===id);
                  if(via==='chat') B.postCmt(id,'supplier:'+g.sp,g.text,who);
                  B.logOrder(Z[0].r.o,'Chased '+g.sp+' about invoice'+(Z.length>1?'s':'')+' for '+Z.map(z=>z.r.po).join(', ')+' by '+B.viaLog(g,via),who,Z.map(z=>z.r.li).filter(x=>x!=null)); });
                if(via==='chat') B.notify('supplier','Mojo Promotions chased '+g.L.length+' invoice'+(g.L.length>1?'s':''),g.text,'Merchsmith Orders.html#order='+g.L[0].r.o.id); }); done(); },
            done:(Gs,via)=>'Chased '+Gs.length+' supplier'+(Gs.length>1?'s':'')+' by '+B.viaTxt(via)}); });
      }};
    return table(el,cfg); }

  const css=`
  .fx-kpis{display:grid;gap:12px;margin:4px 0 20px;} @media(max-width:1100px){.fx-kpis{grid-template-columns:repeat(3,minmax(0,1fr))!important;}} @media(max-width:620px){.fx-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important;}}
  .fx-kpi{border:1.5px solid var(--line-soft,#e4e7ec);background:#fff;border-radius:14px;padding:15px 18px;text-align:left;cursor:pointer;font-family:inherit;transition:border-color .14s,box-shadow .14s,transform .14s;min-width:0;}
  .fx-kpi:hover{border-color:var(--periwinkle,#8b8fe0);transform:translateY(-1px);box-shadow:0 4px 12px rgba(20,22,45,.06);} .fx-kpi.on{border-color:var(--periwinkle-deep);background:var(--tint-peri,#eceef9);box-shadow:0 0 0 1px var(--periwinkle-deep);}
  .fx-kpi b{display:block;font-family:var(--serif);font-weight:500;font-size:28px;line-height:1.05;color:var(--ink,#1e2033);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;} .fx-kpi span{display:block;margin-top:4px;font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--muted,#667085);} .fx-kpi.warn b{color:#c0392b;}
  .fx-chips{display:flex;flex-direction:column;gap:8px;margin:0 0 14px;} .fx-frow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  .fx-grp{min-width:66px;font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);}
  .fx-chip{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);background:#fff;border:1px solid var(--line-soft);border-radius:999px;padding:6px 12px;cursor:pointer;transition:border-color .15s,color .15s;}
  .fx-chip .n{font-size:11px;color:var(--muted);} .fx-chip:hover{border-color:var(--blossom,#f0569f);color:var(--ink);} .fx-chip.on{background:var(--blossom,#f0569f);border-color:var(--blossom,#f0569f);color:#fff;} .fx-chip.on .n{color:#fff;} .fx-chip.urg.on{background:var(--flare,#e8552f);border-color:var(--flare,#e8552f);} .fx-chip.zero{opacity:.55;}
  .fx-tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;} .fx-sp{flex:1;}
  .fx-search{flex:1;min-width:240px;display:flex;align-items:center;gap:9px;border:1.5px solid var(--line-soft);border-radius:11px;padding:9px 13px;background:#fff;color:var(--muted);} .fx-search:focus-within{border-color:var(--periwinkle-deep);}
  .fx-search input,html.ui-polish .fx-search input{border:0!important;outline:0!important;box-shadow:none!important;padding:0!important;background:none!important;font:inherit;font-size:13.5px;width:100%;color:var(--ink);}
  .fx-sel{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line-soft);border-radius:11px;padding:9px 12px;background:#fff;color:var(--ink);cursor:pointer;max-width:220px;} .fx-sel:hover{border-color:var(--periwinkle);} .fx-sel:focus{outline:0;border-color:var(--periwinkle-deep);}
  .fx-dr{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;} .fx-dr label{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--muted);} .fx-din{padding:8px 9px;}
  .fx-link{font:inherit;font-size:12.5px;font-weight:700;color:var(--muted);background:none;border:0;text-decoration:underline;cursor:pointer;}
  .fx-btn{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--line-soft);border-radius:10px;padding:8px 13px;background:#fff;color:var(--ink);cursor:pointer;white-space:nowrap;} .fx-btn:hover{border-color:var(--periwinkle);color:var(--periwinkle-deep);} .fx-btn.pri{background:var(--periwinkle-deep);border-color:var(--periwinkle-deep);color:#fff;} .fx-btn.pri:hover{filter:brightness(1.06);color:#fff;}
  .fx-cw{position:fixed;inset:0;background:rgba(22,24,28,.45);z-index:1700;display:grid;place-items:center;padding:16px;}
  .fx-cwm{background:#fff;border-radius:16px;width:min(1080px,100%);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(20,22,45,.3);overflow:hidden;}
  .fx-cwh{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px 20px 10px;} .fx-cwh b{display:block;font-size:17px;} .fx-cwh span{font-size:13px;color:var(--muted,#667085);}
  .fx-cwsum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 20px 12px;} .fx-cwsum>div{border:1.5px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;}
  .fx-cwsum span{font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);} .fx-cwsum b{font-size:20px;} .fx-cwsum small{font-size:12px;color:var(--muted,#667085);}
  .fx-cwsum .ok{border-color:#a6e3bf;background:#f1fbf5;} .fx-cwsum .ok b{color:#16794a;} .fx-cwsum .bad{border-color:#f5b5ae;background:#fff5f4;} .fx-cwsum .bad b{color:#b42318;}
  .fx-cwb{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px;padding:0 20px 14px;overflow:auto;min-height:0;} .fx-cwb h5{margin:0 0 8px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);}
  .fx-cwf{border:1.5px solid var(--line-soft,#e4e7ec);border-radius:12px;background:#f6f7fb;height:min(56vh,520px);display:flex;overflow:hidden;} .fx-cwf img{max-width:100%;max-height:100%;margin:auto;object-fit:contain;} .fx-cwf iframe{border:0;width:100%;height:100%;background:#fff;}
  .fx-cwnone{margin:auto;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:24px;max-width:340px;color:var(--muted,#667085);font-size:13px;} .fx-cwnone b{color:var(--ink,#1e2033);font-size:15px;}
  .fx-cwst{margin-top:12px;font-size:13px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
  .fx-cwf2{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 20px 16px;border-top:1px solid var(--line-soft,#e4e7ec);flex-wrap:wrap;} .fx-cwacts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  @media(max-width:820px){ .fx-cwb{grid-template-columns:1fr;} .fx-cwsum{grid-template-columns:1fr;} .fx-cwf{height:320px;} }
  .fx-docv{width:min(900px,100%);height:92vh;} .fx-dvb{flex:1;min-height:0;display:flex;background:#eef0f4;border-top:1px solid var(--line-soft,#e4e7ec);} .fx-dvf{border:0;width:100%;height:100%;background:#fff;}
  .fx-nvt{display:inline-flex;flex-direction:column;align-items:flex-end;line-height:1.3;} .fx-nvt b{font-weight:800;color:var(--ink);} .fx-tbl td .fx-nvt small{margin-top:0;white-space:nowrap;}
  .fx-stm{width:min(1000px,100%);} .fx-stb{overflow:auto;padding:0 20px 18px;display:flex;flex-direction:column;gap:16px;}
  .fx-sts{border:1.5px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:14px;} .fx-sts h5{margin:0 0 10px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);}
  .fx-sth{display:flex;justify-content:space-between;align-items:center;} .fx-stall{font-size:13px;display:flex;gap:6px;align-items:center;cursor:pointer;}
  .fx-stt td{vertical-align:middle;} .fx-stt td small{display:block;font-size:11.5px;color:var(--muted,#667085);} .fx-stact{display:flex;justify-content:flex-end;margin-top:12px;}
  .fx-sw{display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;} .fx-sw.big{font-size:14px;font-weight:700;}
  .fx-strc{font-weight:700;} .fx-strp{display:flex;flex-direction:column;gap:6px;} .fx-strl{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px;} .fx-stru{display:flex;gap:8px;align-items:flex-start;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:7px 9px;background:#fff;cursor:pointer;font-size:12.5px;} .fx-stru.on{border-color:var(--periwinkle-deep,#4b50c0);} .fx-stru small{display:block;font-size:11.5px;color:var(--muted,#667085);} .fx-stru input{margin-top:2px;}
  .fx-stc .fx-stsel{font:inherit;font-size:12.5px;padding:4px 8px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:8px;} .fx-stc small{display:block;font-size:11.5px;color:var(--muted,#667085);margin-top:3px;} .fx-stedit td{background:var(--tint-peri,#eceef9);} .fx-stadd{display:flex;gap:8px;margin:0 0 10px;flex-wrap:wrap;align-items:center;} .fx-stfind{position:relative;flex:1;min-width:260px;} .fx-stfind .fx-search{width:100%;} .fx-stfl{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 4px);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;box-shadow:0 12px 32px rgba(16,24,40,.14);padding:6px;max-height:320px;overflow:auto;} .fx-stfo{padding:8px 10px;border-radius:8px;cursor:pointer;font-size:13px;} .fx-stfo.on{background:#eef0fa;} .fx-stfo b{display:block;} .fx-stfo small{display:block;font-size:12px;color:var(--muted,#667085);} .fx-stfo.none{cursor:default;color:var(--muted,#667085);} .fx-search.sm{flex:0 1 220px;min-width:180px;padding:5px 10px;} .fx-search.sm input{font-size:12.5px;} .fx-stadd select{font:inherit;font-size:13px;padding:6px 10px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;}
  .fx-stg{display:grid;grid-template-columns:repeat(2,minmax(0,220px)) 1fr;gap:10px 14px;align-items:end;margin-top:8px;} .fx-stg.off{opacity:.5;} .fx-stg .fx-chk2{grid-column:1/-1;margin:0;}
  .fx-stnx{grid-column:1/-1;display:flex;flex-direction:column;gap:2px;font-size:13px;background:var(--tint-peri,#eceef9);border-radius:10px;padding:10px 12px;} .fx-stnx span{color:var(--muted,#667085);}
  .fx-remo{display:flex;flex-direction:column;gap:6px;margin-top:12px;padding:10px 12px;background:var(--tint-peri,#eceef9);border-radius:10px;font-size:13px;} .fx-remo>span{color:var(--muted,#667085);font-size:12.5px;} .fx-remo label{display:flex;gap:8px;align-items:center;cursor:pointer;}
  .fx-bulk{display:flex;align-items:center;gap:14px;background:var(--periwinkle-deep);color:#fff;border-radius:12px;padding:10px 16px;margin:0 0 14px;font-size:14px;flex-wrap:wrap;} .fx-bulka{display:flex;gap:8px;flex-wrap:wrap;}
  .fx-bulk button{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:800;border-radius:8px;padding:7px 13px;cursor:pointer;border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff;} .fx-bulk button:hover{background:rgba(255,255,255,.14);} .fx-bulk .fx-bulkx{margin-left:auto;border:0;text-decoration:underline;}
  .fx-wrap{border:1px solid var(--line-soft);border-radius:14px;background:#fff;overflow-x:auto;}
  .fx-tbl{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;}
  .fx-tbl th{background:var(--paper,#f6f5f2);text-align:left;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);padding:11px 12px;box-shadow:0 1px 0 var(--line-soft);white-space:nowrap;}
  .fx-tbl th.sortable{cursor:pointer;user-select:none;} .fx-tbl th.sortable:hover,.fx-tbl th.on{color:var(--periwinkle-deep);} .fx-tbl th .dir{font-size:9px;margin-left:4px;} .fx-tbl .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
  .fx-tbl td{padding:12px;border-bottom:1px solid var(--paper-2,#f2f1ec);vertical-align:middle;color:var(--ink-2);} .fx-tbl td small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px;white-space:nowrap;font-weight:500;}
  .fx-tbl tfoot td{background:var(--paper,#f6f5f2);border-bottom:0;font-size:13px;}
  .fx-tr{cursor:pointer;transition:background .12s;} .fx-tr:hover td{background:color-mix(in srgb,var(--periwinkle-deep) 4%,#fff);} .fx-tr.sel td{background:#f5f5ff;}
  .fx-tr.fl-red td:first-child{box-shadow:inset 3px 0 0 var(--flare,#e8552f);} .fx-tr.fl-amber td:first-child{box-shadow:inset 3px 0 0 #e0a526;}
  .fx-selc{width:36px;padding-right:0!important;} .fx-chk{width:18px;height:18px;border-radius:5px;border:1.5px solid var(--g300,#d0d5dd);display:inline-grid;place-items:center;color:transparent;cursor:pointer;background:#fff;} .fx-chk.on{background:var(--periwinkle-deep);border-color:var(--periwinkle-deep);color:#fff;}
  .fx-no{font-variant-numeric:tabular-nums;white-space:nowrap;} .fx-what{display:block;max-width:240px;white-space:normal;line-height:1.35;} .fx-lk{font-weight:700;color:var(--periwinkle-deep);text-decoration:none;} .fx-lk:hover{text-decoration:underline;}
  .fx-over{color:#b42318!important;} .fx-ok{color:#067647;font-weight:700;} .fx-mute{color:var(--muted);}
  .fx-pill{display:inline-block;font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap;} .fx-pill.g{background:#ecfdf3;color:#067647;} .fx-pill.a{background:#fffaeb;color:#b54708;} .fx-pill.r{background:#fef3f2;color:#b42318;} .fx-pill.p{background:var(--g100,#f2f4f7);color:var(--g700,#344054);} .fx-pill.v{background:#f4f3ff;color:#5925dc;} .fx-pill.b{background:#eff8ff;color:#175cd3;}
  .fx-acts{display:inline-flex;gap:6px;} td .fx-acts{display:flex;width:100%;} .fx-acts .os-cbtn{margin-left:auto;} .fx-ib{width:30px;height:30px;border-radius:9px;border:1px solid var(--line-soft);background:#fff;display:inline-grid;place-items:center;color:var(--ink-3);cursor:pointer;font:700 13px var(--sans);text-decoration:none;transition:border-color .15s,color .15s,transform .15s;} .fx-ib:hover{border-color:var(--periwinkle);color:var(--periwinkle-deep);transform:translateY(-1px);}
  .fx-empty{padding:30px;text-align:center;color:var(--muted);font-size:13.5px;} .fx-count{margin:10px 2px 0;font-size:12.5px;color:var(--muted);}
  .fx-scrim{position:fixed;inset:0;background:rgba(22,24,28,.45);z-index:2000;display:grid;place-items:center;padding:16px;}
  .fx-modal{background:#fff;border-radius:16px;width:min(520px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(16,24,40,.3);}
  .fx-mh{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--line-soft);} .fx-mh b{font-size:17px;} .fx-x{border:0;background:none;color:var(--muted);cursor:pointer;}
  .fx-mb{padding:16px 20px;overflow:auto;display:flex;flex-direction:column;gap:12px;} .fx-mf{display:flex;justify-content:flex-end;gap:8px;padding:14px 20px;border-top:1px solid var(--line-soft);}
  .fx-sm{margin:0;font-size:13.5px;color:var(--ink-2);} .fx-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;} .fx-f{display:flex;flex-direction:column;gap:5px;} .fx-f span{font-size:12.5px;font-weight:700;color:var(--ink-2);}
  .fx-f input,.fx-f select,.fx-f textarea{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;background:#fff;resize:vertical;}
  .fx-warn{display:flex;flex-direction:column;gap:3px;background:#fef3f2;border:1px solid #fecdca;border-radius:10px;padding:10px 12px;font-size:13px;color:#7a271a;} .fx-chk2{display:flex;gap:8px;align-items:flex-start;font-size:13px;}
  .fx-err{margin:0;color:#b42318;font-size:13px;font-weight:600;} .fx-err[hidden]{display:none;}
  .fx-logo{display:inline-grid;place-items:center;border-radius:7px;overflow:hidden;flex:none;background:#fff;border:1px solid var(--line-soft);} .fx-logo svg{width:100%;height:100%;} .fx-logo.ini{border:0;color:#fff;font-size:10.5px;font-weight:800;}
  .fx-av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;flex:none;} .fx-av>*{width:100%;height:100%;} .fx-av img{width:100%;height:100%;object-fit:cover;} .fx-av.ini{color:#fff;font-size:9.5px;font-weight:800;}
  .fx-ent{display:inline-flex;} .fx-lk2{display:inline-flex;align-items:center;gap:8px;cursor:pointer;color:inherit;border-radius:6px;} .fx-lk2:hover b,.fx-lk2:hover>span:last-child{color:var(--periwinkle-deep);text-decoration:underline;text-underline-offset:2px;} .fx-lk2:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:2px;}
  .fx-lk2 b{color:var(--ink);white-space:nowrap;} .fx-per{gap:6px;font-size:12px;color:var(--ink-2);} .fx-tbl td small.fx-sub{margin-top:5px;}
  .fx-nob{border:0;background:none;padding:0;font:inherit;cursor:pointer;color:var(--ink);} .fx-nob:hover .fx-no{color:var(--periwinkle-deep);text-decoration:underline;}
  .fx-plk{color:var(--ink-2);text-decoration:none;} .fx-plk:hover,.fx-plk2:hover{color:var(--periwinkle-deep);text-decoration:underline;} .fx-plk2{color:inherit;text-decoration:none;}
  .fx-age{display:grid;grid-template-columns:auto repeat(5,minmax(0,1fr));gap:8px;align-items:stretch;margin:-6px 0 18px;} @media(max-width:900px){.fx-age{grid-template-columns:repeat(3,minmax(0,1fr));} .fx-agel{grid-column:1/-1;}}
  .fx-agel{align-self:center;font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);padding-right:6px;}
  .fx-ageb{display:flex;flex-direction:column;gap:2px;text-align:left;border:1.5px solid var(--line-soft);background:#fff;border-radius:12px;padding:9px 12px;cursor:pointer;font:inherit;border-top:3px solid var(--g300,#d0d5dd);}
  .fx-ageb span{font-size:11.5px;font-weight:700;color:var(--muted);} .fx-ageb b{font-size:15px;color:var(--ink);font-variant-numeric:tabular-nums;} .fx-ageb em{font-style:normal;font-size:11px;color:var(--muted);}
  .fx-ageb.w1{border-top-color:#f5b041;} .fx-ageb.w2{border-top-color:#e8552f;} .fx-ageb.w3{border-top-color:#b42318;} .fx-ageb.zero{opacity:.55;} .fx-ageb:hover{border-color:var(--periwinkle);} .fx-ageb.on{background:var(--tint-peri,#eceef9);border-color:var(--periwinkle-deep);}
  #fxDrawer .fx-dsc{position:fixed;inset:0;background:rgba(22,24,28,.45);z-index:1490;opacity:0;pointer-events:none;transition:opacity .2s;} #fxDrawer .fx-dr2{position:fixed;top:0;right:0;height:100vh;width:min(520px,100%);background:var(--paper,#f6f5f2);z-index:1500;transform:translateX(100%);transition:transform .28s cubic-bezier(.22,.61,.36,1);box-shadow:-20px 0 60px rgba(20,22,45,.25);overflow-y:auto;}
  #fxDrawer.on .fx-dsc{opacity:1;pointer-events:auto;} #fxDrawer.on .fx-dr2{transform:none;}
  .fx-drb{padding:20px 22px 28px;display:flex;flex-direction:column;gap:14px;font-size:13.5px;color:var(--ink-2);}
  .fx-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;} .fx-dh h3{font-family:var(--serif);font-weight:500;font-size:28px;margin:2px 0 6px;color:var(--ink);} .fx-dk{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);}
  .fx-dtot{background:#fff;border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;} .fx-dtot b{font-family:var(--serif);font-weight:500;font-size:28px;color:var(--ink);font-variant-numeric:tabular-nums;} .fx-dtot span{font-size:12.5px;color:var(--muted);} .fx-dtot em{font-style:normal;font-weight:700;}
  .fx-ds{background:#fff;border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;} .fx-ds h5{margin:0;font-size:10.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);}
  .fx-ds .fx-lk2 b{font-size:15px;} .fx-dpp{display:flex;flex-direction:column;gap:6px;} .fx-dpp small{font-size:11.5px;color:var(--muted);margin:-3px 0 0 30px;} .fx-dadr{margin:0;font-size:12.5px;color:var(--muted);}
  .fx-dg{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;} .fx-kv{display:flex;flex-direction:column;gap:2px;min-width:0;} .fx-kv span{font-size:11.5px;color:var(--muted);} .fx-kv b{font-size:13.5px;color:var(--ink);font-weight:600;}
  .fx-dt{width:100%;border-collapse:collapse;font-size:13px;} .fx-dt th{text-align:left;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);padding:6px 4px;border-bottom:1px solid var(--line-soft);} .fx-dt td{padding:8px 4px;border-bottom:1px solid var(--paper-2,#f2f1ec);vertical-align:top;} .fx-dt td small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px;}
  .fx-dt .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;} .fx-dt tfoot td{border-bottom:0;color:var(--muted);padding:5px 4px;} .fx-dt tfoot tr.t td{color:var(--ink);font-weight:800;border-top:1px solid var(--line-soft);padding-top:8px;}
  .fx-tl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;} .fx-tl li{display:flex;gap:10px;position:relative;padding:0 0 12px;} .fx-tl li:not(:last-child)::before{content:"";position:absolute;left:5px;top:14px;bottom:0;width:1.5px;background:var(--line-soft);}
  .fx-tl i{width:12px;height:12px;border-radius:50%;background:var(--g300,#d0d5dd);flex:none;margin-top:3px;} .fx-tl li.ok i{background:#12b76a;} .fx-tl li.warn i{background:#f5b041;} .fx-tl li.bad i{background:#d92d20;} .fx-tl li.cr i{background:#7a5af8;}
  .fx-tl b{display:block;font-size:13px;color:var(--ink);font-weight:600;} .fx-tl span{font-size:12px;color:var(--muted);}
  .fx-dfa{display:flex;gap:8px;flex-wrap:wrap;}
  .fx-nhd{display:flex;align-items:center;justify-content:space-between;gap:10px;} .fx-nhd h5{margin:0;} .fx-notes .fx-nhd+*{margin-top:8px;}
  .fx-nlast{background:#fff8e6;border:1px solid #f5e2b3;border-radius:10px;padding:9px 11px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:12.5px;} .fx-nlast>span:not(.fx-per){font-size:11.5px;color:var(--muted);} .fx-nlast p{flex-basis:100%;margin:2px 0 0;font-size:13px;color:var(--ink);line-height:1.45;overflow-wrap:anywhere;}
  .fx-notes .fx-sm{margin:6px 0 0;} .fx-nob+.os-cbtn{margin-left:6px;}
  .fx-stw{display:inline-flex;align-items:center;gap:6px;} .fx-acc{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;} .fx-acc>span{flex:1;min-width:0;} .fx-code{flex:1;min-width:0;font-size:12px;background:var(--paper);border-radius:7px;padding:6px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  return {cust,sup,custRows,supRows,makeRemit,sendRemits,viewRemit,remOf,remits:REMS,markSent,soaDoc,soaView,owing,runSchedule,stmtPanel};
})();
