/* ============================================================
   receive-payment.js — Finance → Receive payment (Dec 2026).
   Record money received (bank transfer, cheque, cash) against a customer's open documents,
   allocate it, and deal with any difference; or hand the ticked documents to the card page.
   · Allocated must equal received before recording. A shortfall is either left owing on one
     document (part paid) or written off with a reason. Write-offs above the limit need an Admin:
     they wait as "pending" (the document stays part paid) until approved.
   · Overpayment / money we can't match: hold as credit, refund due, or keep unallocated on the
     customer's account to allocate later.
   Stores: ms-payments (via MSPAY.receive) · ms-pay-disc [discrepancy] · ms-pay-unalloc [money on account]
           ms-writeoff-limit (number, £; Admin only, default 0) · ms-cust-credit {cust:£}
   window.MSRECV: mount(el,{c,d}) · discFor(doc) · openDisc() · limit()
   ============================================================ */
window.MSRECV=window.MSRECV||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const r2=n=>Math.round((+n||0)*100)/100;
  const gbp=n=>(n<0?'−':'')+'£'+Math.abs(r2(n)).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fD=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const iso=d=>new Date(d).toISOString().slice(0,10);
  const who=()=>{ try{ return (window.MSChat&&MSChat.me&&MSChat.me().name)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const isAdmin=()=>{ try{ return !!(window.MSPEOPLE&&MSPEOPLE.viewerRoles&&MSPEOPLE.viewerRoles().includes('Admin')); }catch(e){ return false; } };
  const limit=()=>{ const v=J('ms-writeoff-limit',0); return Math.max(0,+v||0); };
  const custs=()=>((window.ORG_DATA&&ORG_DATA.customers)||[]).map(c=>({id:c.id,name:c.name}));
  const cName=id=>id?(custs().find(c=>c.id===id)||{name:id}).name:'';
  const toast=m=>{ if(window.MStoast) return MStoast(m); const t=document.createElement('div'); t.textContent=m; t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#101828;color:#fff;font:600 13.5px Mulish,sans-serif;padding:11px 18px;border-radius:11px;z-index:3000'; document.body.appendChild(t); setTimeout(()=>t.remove(),2600); };
  const notify=(r,title,body)=>{ try{ if(window.MSNOTIF) MSNOTIF.push(r,{ev:'invoice_paid',title,body,href:'Merchsmith Finance.html#tab=billing&sub=recv'}); }catch(e){} };
  const DISC=()=>J('ms-pay-disc',[]), UNAL=()=>J('ms-pay-unalloc',[]);
  const addDisc=d=>{ const A=DISC(); A.unshift(Object.assign({id:'dc'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:new Date().toISOString(),by:who()},d)); P('ms-pay-disc',A); };
  const KL={pf:'Pro forma',vat:'VAT invoice',ai:'Additional invoice',bal:'Amendment balance'};
  const SHORT_R=['Bank charges','Short payment','Discount agreed','Disputed','Other'];
  // a short left owing closes itself once the document is paid in full
  function tidy(){ const A=DISC(); let ch=false; A.forEach(d=>{ if(d.status==='open'&&d.type==='short'&&d.doc&&window.MSPAY){ const still=(MSPAY.outstanding(d.cust)||[]).some(x=>x.doc===d.doc); if(!still){ d.status='resolved'; d.resolvedAt=new Date().toISOString(); d.how='Paid in full'; ch=true; } } }); if(ch) P('ms-pay-disc',A); }
  const discFor=doc=>DISC().find(d=>(d.status==='open'||d.status==='pending')&&(d.doc===doc||(d.docs||[]).includes(doc)))||null;
  const discLabel=d=>!d?'':d.type==='short'?'Short '+gbp(d.amount)+(d.reason?' · '+d.reason.toLowerCase():''):d.type==='writeoff'?(d.status==='pending'?'Write-off '+gbp(d.amount)+' awaiting Admin':'Written off '+gbp(d.amount)):d.type==='over'?(d.how==='refund'?'Refund due '+gbp(d.amount):'Overpaid '+gbp(d.amount)):d.type==='unalloc'?'Unallocated '+gbp(d.amount):'';
  const openDisc=()=>{ tidy(); return DISC().filter(d=>d.status==='open'||d.status==='pending'); };

  const S={c:'',sel:{},amt:{},rcv:'',meth:'Bank transfer',date:'',ref:'',note:'',fix:'',sRsn:'Short payment',sDoc:'',oHow:'credit',recId:'',region:'uk',cn:'',ce:'',cnm:'',pn:'',pl:'',pe:'',err:'',link:'',done:null};

  function mount(el,pre){ if(!el) return; tidy(); pre=pre||{};
    if(pre.c&&pre.c!==S.c){ Object.assign(S,{c:pre.c,sel:{},amt:{},rcv:'',ref:'',note:'',fix:'',recId:''}); }
    if(pre.m==='card') S.meth='Card';
    if(pre.c||pre.d) S.done=null;
    if(pre.d){ String(pre.d).split(',').filter(Boolean).forEach(d=>S.sel[d]=true); }
    if(!S.date) S.date=iso(new Date());
    draw(el); }

  const acctPv=()=>{ try{ const A=window.MSINT&&MSINT.acct&&MSINT.acct(); return A&&A.provider&&MSINT.provider?MSINT.provider():null; }catch(e){ return null; } };
  const daysOf=d=>{ if(!d.due) return null; const a=new Date(); a.setHours(0,0,0,0); const b=new Date(d.due); b.setHours(0,0,0,0); return Math.round((a-b)/864e5); };
  const SORTF={doc:d=>d.doc,ord:d=>d.ref||'',due:d=>d.due?+new Date(d.due):9e15,days:d=>{ const n=daysOf(d); return n==null?-9e9:n; },status:d=>({overdue:0,part:1,due:2})[d.status]??3,bal:d=>d.balance};
  const sorted=L=>{ if(!S.sort) return L; const f=SORTF[S.sort.k]; return L.slice().sort((a,b)=>{ const x=f(a), y=f(b); return (x<y?-1:x>y?1:0)*S.sort.d; }); };
  function draw(el){ const docs=sorted(window.MSPAY&&S.c?MSPAY.outstanding(S.c):[]), adm=isAdmin(), lim=limit(), XP=acctPv(), CARD=!!XP||S.meth==='Card';
    Object.keys(S.sel).forEach(k=>{ if(!docs.some(d=>d.doc===k)) delete S.sel[k]; });
    const alloc=d=>S.amt[d.doc]!=null&&S.amt[d.doc]!==''?Math.min(r2(S.amt[d.doc]),d.balance):r2(d.balance);
    const T=docs.filter(d=>S.sel[d.doc]), B=r2(T.reduce((a,d)=>a+alloc(d),0)), A=r2(S.rcv), diff=r2(A-B);
    const un=UNAL().filter(u=>u.cust===S.c&&u.status==='open');
    const short=!CARD&&diff<-0.004&&T.length, over=!CARD&&diff>0.004, wo=S.fix==='writeoff', needAdm=short&&wo&&-diff>lim+0.004&&!adm;
    if(short&&!S.sDoc||short&&!T.some(d=>d.doc===S.sDoc)) S.sDoc=(T[T.length-1]||{}).doc||'';
    const ready=A>0&&(Math.abs(diff)<0.005||(short&&S.fix)||(over&&S.oHow));
    const dueChip=d=>d.status==='overdue'?'<span class="rp-chip over">Overdue</span>':d.status==='part'||d.paid>0?`<span class="rp-chip part">Part paid · ${gbp(d.paid)}</span>`:'<span class="rp-chip no">Unpaid</span>';
    const dl=discFor, METHODS=['Card','Bank transfer','Cheque','Cash','Other'];
    // card: fee by region, card limit (Finance › Integrations), Stripe connected
    const st=window.MSINT&&MSINT.stripe?MSINT.stripe():{connected:true}, pct=window.MSPAY?MSPAY.feePct(S.region):1.5, fee=window.MSPAY&&B>0?MSPAY.feeFor(B,S.region):0, G=r2(B+fee);
    const capOK=!window.MSINT||!MSINT.cardOnInvoices||MSINT.cardOnInvoices(B), mx=window.MSINT&&MSINT.maxCard?MSINT.maxCard():0;
    el.innerHTML=`<section class="card rp">
      <div class="rp-hd"><div><h2>Receive payment</h2><p class="lede">${XP?'Take a card payment against a customer’s documents, send them a secure pay link, and keep track of anything that needs attention.':'Record money that has arrived (bank transfer, cheque, cash) or take a card payment against a customer’s documents. For money received, what you allocate must match what arrived; any difference is recorded with a reason.'}</p></div>
        ${XP||CARD?'':`<div class="rp-lim">Write-offs without Admin approval: <b>${lim?'up to '+gbp(lim):'none (£0)'}</b>${adm?' <button type="button" class="rp-lk" data-rplim>Change</button>':' <span class="rp-mute">· set by an Admin</span>'}</div>`}</div>
      ${XP?`<div class="rp-int"><b>Bank transfers and cheques are recorded in ${esc(XP[1])}.</b> Reconcile them there against your bank feed; they come back here automatically and mark invoices paid (see Recently recorded). <a href="Merchsmith Finance.html#tab=billing&sub=int">Integrations</a></div>`:''}
      ${S.done?doneHTML(S.done):`
      <div class="rp-g4">
        <div class="rp-f${XP?' w4':' w2'}"><span>Customer</span><div class="rp-cb"><input data-rpq role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" value="${esc(cName(S.c))}" placeholder="Search customer, order, invoice or amount" title="Type a customer name, an order (MS-1044), an invoice or pro forma (INV-1037-01, PF-1044), or an amount (45.60)"><svg class="rp-cbi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>${S.c?'<button type="button" class="rp-cbx" data-rpclr aria-label="Clear customer" title="Clear customer">×</button>':''}<div class="rp-cbl" role="listbox" hidden></div></div></div>
        ${XP?'':`<label class="rp-f"><span>How it was paid</span><select data-rpm>${METHODS.map(m=>`<option${m===S.meth?' selected':''}>${m}</option>`).join('')}</select></label>`}
        ${CARD?'':`<label class="rp-f"><span>Date received</span><input type="date" data-rpd value="${esc(S.date)}" max="${iso(new Date())}"></label>
        <label class="rp-f"><span>Amount received (£)</span><input type="number" step="0.01" min="0" data-rpa value="${esc(S.rcv)}" placeholder="0.00"></label>
        <label class="rp-f"><span>Reference</span><input data-rpr value="${esc(S.ref)}" placeholder="e.g. bank reference"></label>
        <label class="rp-f w2"><span>Remittance advice (optional)</span><input type="file" data-rpf accept=".pdf,image/*"></label>`}
      </div>
      ${!S.c?`<div class="rp-noc"><b>Find the customer</b><span>Search by customer name, or type an order number, an invoice or pro forma number, or the amount from the remittance.</span></div>`:`
      ${un.length&&!CARD?`<div class="rp-un">${un.map(u=>`<span>Unallocated on account: <b>${gbp(u.amount)}</b> · ${esc(u.method)} ${fD(u.at)}${u.ref?' · '+esc(u.ref):''}</span><button type="button" class="rp-lk" data-rpuse="${esc(u.id)}">${S.recId===u.id?'Using this':'Use this'}</button>`).join('')}</div>`:''}
      <div class="rp-docs"><div class="rp-dh"><span></span>${[['doc','Document',''],['ord','Order',''],['due','Due',''],['days','Days over / under',''],['status','Status',''],['bal','Outstanding','r']].map(([k,l,c])=>`<span class="rp-sort${c?' '+c:''}${S.sort&&S.sort.k===k?' on':''}" data-rpsort="${k}" role="button" tabindex="0">${l}<i>${S.sort&&S.sort.k===k?(S.sort.d>0?'▲':'▼'):'↕'}</i></span>`).join('')}<span class="r">${CARD?'Pay now':'Allocate'}</span></div>
        ${docs.length?docs.map(d=>{ const on=!!S.sel[d.doc], ds=dl(d.doc); return `<label class="rp-dr${on?' on':''}"><input type="checkbox" data-rps="${esc(d.doc)}"${on?' checked':''}><span><b>${esc(d.doc)}</b><small>${esc(d.kind==='bal'?(d.name||KL.bal):KL[d.kind]||'Invoice')}${d.issued?' · '+fD(d.issued):''}${ds?` · <em class="rp-dsc">${esc(discLabel(ds))}</em>`:''}</small></span><span>${esc(d.ref||'')}</span><span>${d.due?fD(d.due):'Before production'}</span><span>${(n=>n==null?'<span class="rp-mute">—</span>':n>0?`<b class="rp-over">${n} day${n===1?'':'s'} over</b>`:n===0?'<b class="rp-soon">Due today</b>':`<span class="rp-mute">${-n} day${n===-1?'':'s'} to go</span>`)(daysOf(d))}</span><span>${dueChip(d)}</span><span class="r">${gbp(d.balance)}</span><span class="r">${on?`<input type="number" step="0.01" min="0" max="${d.balance}" data-rpx="${esc(d.doc)}" value="${alloc(d).toFixed(2)}">`:'—'}</span></label>`; }).join(''):'<p class="rp-mute rp-none">Nothing outstanding for this customer.'+(CARD?'':' Money received can still be held on their account below.')+'</p>'}
      </div>
      ${CARD?cardHTML({B,fee,G,pct,st,capOK,mx,T}):`<div class="rp-tot ${A>0?(Math.abs(diff)<0.005?'ok':short?'short':'over'):''}"><span>Received <b>${gbp(A)}</b></span><span>Allocated <b>${gbp(B)}</b></span><span>Difference <b>${Math.abs(diff)<0.005?'None':diff>0?'+'+gbp(diff)+' over':gbp(-diff)+' short'}</b></span></div>
      ${short&&A>0?`<div class="rp-fix"><b>The customer paid ${gbp(-diff)} less than the documents ticked. What should happen to it?</b>
        <label class="rp-opt"><input type="radio" name="rpfix" value="owe"${S.fix==='owe'?' checked':''}> Leave ${gbp(-diff)} owing on <select data-rpsd>${T.map(d=>`<option${d.doc===S.sDoc?' selected':''}>${esc(d.doc)}</option>`).join('')}</select> <span class="rp-mute">(shows as part paid)</span></label>
        <label class="rp-opt"><input type="radio" name="rpfix" value="writeoff"${wo?' checked':''}> Write off ${gbp(-diff)} on ${esc(S.sDoc)}</label>
        <div class="rp-g2"><label class="rp-f"><span>Reason</span><select data-rpsr>${SHORT_R.map(r=>`<option${r===S.sRsn?' selected':''}>${r}</option>`).join('')}</select></label><label class="rp-f"><span>Note (optional)</span><input data-rpn value="${esc(S.note)}"></label></div>
        ${needAdm?`<p class="rp-warn">This is over your ${gbp(lim)} write-off limit, so it goes to an Admin to approve. Until then ${esc(S.sDoc)} shows as part paid.</p>`:''}</div>`:''}
      ${over?`<div class="rp-fix"><b>${T.length?'The customer paid '+gbp(diff)+' more than the documents ticked.':'This money isn’t matched to any document yet.'} What should happen to ${gbp(diff)}?</b>
        ${[['credit','Hold as credit on '+cName(S.c)+'’s account'],['refund','Refund it to the customer (logged as refund due)'],['unalloc','Keep it unallocated on the account to match later']].map(([k,l])=>`<label class="rp-opt"><input type="radio" name="rpover" value="${k}"${S.oHow===k?' checked':''}> ${l}</label>`).join('')}
        <label class="rp-f"><span>Note (optional)</span><input data-rpn value="${esc(S.note)}"></label></div>`:''}
      <div class="rp-acts"><button type="button" class="btn" data-rprec${ready?'':' disabled'}>${needAdm?'Record and send write-off for approval':'Record payment'}</button>
        ${A>0&&!ready?`<span class="rp-mute">${short?'Choose what happens to the shortfall.':over?'Choose what happens to the extra.':''}</span>`:''}</div>`}`}`}
    </section>
    ${listHTML(adm)}`;
    wire(el); }

  // card payment panel (was the separate card page): region and fee, card limit, card details, receipt contact, or send the customer their secure pay link
  function cardHTML(o){ const {B,fee,G,pct,st,capOK,mx,T}=o, off=!st.connected;
    return `<div class="rp-card"><div class="rp-cl">
        <div class="rp-seg">${[['uk','Business card · UK / EU'],['noneu','Business card · outside Europe']].map(([r,l])=>`<button type="button" class="${S.region===r?'on':''}" data-rpreg="${r}"><b>${l}</b><small>${window.MSPAY?MSPAY.feePct(r):''}% card fee</small></button>`).join('')}</div>
        <div class="rp-stripe"><span class="rp-pw"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Secure card payment · powered by <b>stripe</b></span><span class="rp-cards"><img src="assets/pay-visa.png" alt="Visa" style="height:12px"><img src="assets/pay-mastercard.png" alt="Mastercard" style="height:18px"><img src="assets/pay-amex.png" alt="American Express" style="height:18px"></span></div>
        <div class="rp-cfs"><label class="rp-f w2"><span>Card number</span><input data-rpcn inputmode="numeric" autocomplete="off" placeholder="1234 5678 9012 3456" value="${esc(S.cn||'')}"></label><label class="rp-f"><span>Expiry</span><input data-rpce placeholder="MM / YY" value="${esc(S.ce||'')}"></label><label class="rp-f"><span>Security code</span><input data-rpcv inputmode="numeric" placeholder="123" value=""></label><label class="rp-f w2"><span>Name on card</span><input data-rpcnm placeholder="As shown on the card" value="${esc(S.cnm||'')}"></label></div>
        <div class="rp-cfs"><label class="rp-f"><span>Receipt to · first name</span><input data-rppn value="${esc(S.pn||'')}"></label><label class="rp-f"><span>Last name</span><input data-rppl value="${esc(S.pl||'')}"></label><label class="rp-f w2"><span>Email</span><input type="email" data-rppe value="${esc(S.pe||'')}" placeholder="name@company.com"></label></div>
        <p class="rp-mute">${esc((window.MSPRO&&MSPRO.dist?MSPRO.dist().name:'')||'We')} accept business (commercial) cards only; personal cards are declined. The card fee is invoiced on its own VAT invoice.</p>
      </div>
      <div class="rp-cs"><div class="rp-cr"><span>Selected (${T.length})</span><b>${gbp(B)}</b></div><div class="rp-cr"><span>Card payment fee (${pct}%, inc. VAT)</span><b>${gbp(fee)}</b></div><div class="rp-cr g"><span>Total to pay</span><b>${gbp(G)}</b></div>
        ${off?'<p class="rp-warn">Card payments aren’t switched on. Connect Stripe in Finance › Integrations.</p>':!capOK?`<p class="rp-warn">Card payments are limited to ${gbp(mx)}. Untick or reduce documents to bring the total within the limit.</p>`:''}
        ${S.err?`<p class="rp-err">${esc(S.err)}</p>`:''}
        <button type="button" class="btn" data-rptake${B>0&&capOK&&!off?'':' disabled'}>Take payment · ${gbp(G)}</button>
      </div></div>
      <div class="rp-pl${T.length?'':' off'}"><span class="rp-pli" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg></span>
        <div class="rp-plt"><b>Or send the customer a secure pay link</b><small>${T.length?`They pay ${T.length===1?esc(T[0].doc):T.length+' documents'} (${gbp(B)}) online by business card or bank transfer. The link works for 30 days.`:'Tick the documents you want them to pay first.'}</small></div>
        <div class="rp-plb"><button type="button" class="btn ghost" data-rpmail${T.length?'':' disabled'}>Email pay link</button><button type="button" class="btn ghost" data-rpcopy${T.length?'':' disabled'}>Copy link</button></div>
      </div>`; }
  // the customer's contacts, for the To line (chat contacts at that organisation)
  // customer finder: one search box for thousands of customers. Matches customer name / legal name, order number,
  // invoice or pro forma number and amount; picking a document picks its customer and ticks it. Empty box = recent, then who owes most.
  const RECENT='ms-recv-recent';
  const norm=t=>String(t||'').toLowerCase().replace(/[\s\-_/]/g,'');
  function finder(inp,pick){ const box=inp.parentNode.querySelector('.rp-cbl'); let R=[], hi=0, IDX=null;
    const idx=()=>IDX||(IDX=((window.ORG_DATA&&ORG_DATA.customers)||[]).map(c=>{ const D=window.MSPAY?MSPAY.outstanding(c.id):[]; return {id:c.id,name:c.name,legal:c.legalName||'',D,owed:r2(D.reduce((a,d)=>a+d.balance,0)),over:D.filter(d=>d.status==='overdue').length}; }));
    const meta=c=>c.owed>0?`${gbp(c.owed)} owed · ${c.D.length} open${c.over?` · <em class="rp-over">${c.over} overdue</em>`:''}`:'<span class="rp-mute">Nothing owed</span>';
    const hl=(t,q)=>{ const i=String(t).toLowerCase().indexOf(q.toLowerCase()); return i<0||!q?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length)); };
    function search(q){ const X=idx(); q=q.trim(); const out=[];
      if(!q){ const rec=J(RECENT,[]).map(id=>X.find(c=>c.id===id)).filter(Boolean).slice(0,3);
        rec.forEach(c=>out.push({g:'Recent',c}));
        X.filter(c=>c.owed>0&&!rec.includes(c)).sort((a,b)=>b.over-a.over||b.owed-a.owed).slice(0,8-rec.length).forEach(c=>out.push({g:'Owes money',c})); return out; }
      const n=norm(q), lq=q.toLowerCase(), amt=/^£?\s*\d[\d,]*(\.\d{1,2})?$/.test(q)?r2(parseFloat(q.replace(/[£,\s]/g,''))):null;
      const cs=X.map(c=>{ const nm=c.name.toLowerCase(), lg=c.legal.toLowerCase(); const sc=nm.startsWith(lq)?3:nm.split(/\s+/).some(w=>w.startsWith(lq))?2:nm.includes(lq)||lg.includes(lq)?1:0; return {c,sc}; }).filter(x=>x.sc).sort((a,b)=>b.sc-a.sc||b.c.owed-a.c.owed||a.c.name.localeCompare(b.c.name));
      cs.slice(0,6).forEach(x=>out.push({g:'Customers',c:x.c}));
      if(n.length>=2) X.forEach(c=>c.D.forEach(d=>{ if(out.length<12&&(norm(d.doc).includes(n)||norm(d.ref).includes(n))) out.push({g:'Documents',c,d,by:norm(d.doc).includes(n)?'doc':'ref'}); }));
      if(amt!=null) X.forEach(c=>{ c.D.forEach(d=>{ if(out.length<12&&Math.abs(d.balance-amt)<0.005&&!out.some(o=>o.d===d)) out.push({g:'Amount '+gbp(amt),c,d,by:'amt'}); }); if(out.length<12&&c.D.length>1&&Math.abs(c.owed-amt)<0.005) out.push({g:'Amount '+gbp(amt),c,all:true}); });
      return out; }
    function show(){ R=search(inp.value===cName(S.c)&&document.activeElement===inp&&inp.dataset.typed!=='1'?'':inp.value); hi=0; let g='';
      box.innerHTML=R.length?R.map((r,i)=>{ const head=r.g!==g?(g=r.g,`<div class="rp-cbg">${esc(r.g)}</div>`):'', q=inp.dataset.typed==='1'?inp.value.trim():'';
        const body=r.d?`<b>${r.by==='doc'?hl(r.d.doc,q):esc(r.d.doc)}</b><small>${esc(r.c.name)} · ${r.by==='ref'?'order '+hl(r.d.ref,q):r.d.ref?'order '+esc(r.d.ref):''} · ${gbp(r.d.balance)}${r.d.status==='overdue'?' · <em class="rp-over">overdue</em>':''}</small>`
          :r.all?`<b>${esc(r.c.name)}</b><small>Everything owed · ${r.c.D.length} documents · ${gbp(r.c.owed)}</small>`
          :`<b>${hl(r.c.name,q)}</b><small>${r.c.legal&&q&&!r.c.name.toLowerCase().includes(q.toLowerCase())?hl(r.c.legal,q)+' · ':''}${meta(r.c)}</small>`;
        return head+`<div class="rp-cbo${i===hi?' on':''}" role="option" data-i="${i}">${body}</div>`; }).join(''):`<div class="rp-cbn">No customer, order, invoice or amount matches “${esc(inp.value.trim())}”.</div>`;
      box.hidden=false; inp.setAttribute('aria-expanded','true');
      box.querySelectorAll('[data-i]').forEach(o=>{ o.onmousedown=e=>{ e.preventDefault(); choose(+o.dataset.i); }; o.onmousemove=()=>mark(+o.dataset.i); }); }
    const mark=i=>{ hi=i; box.querySelectorAll('[data-i]').forEach(o=>o.classList.toggle('on',+o.dataset.i===i)); const o=box.querySelector('.rp-cbo.on'); if(o) o.scrollIntoView({block:'nearest'}); };
    function choose(i){ const r=R[i]; if(!r) return; P(RECENT,[r.c.id].concat(J(RECENT,[]).filter(x=>x!==r.c.id)).slice(0,10)); close();
      if(r.all){ Object.assign(S,{c:r.c.id,sel:{},amt:{},fix:'',recId:'',done:null}); r.c.D.forEach(d=>S.sel[d.doc]=true); return pick(r.c.id); }
      if(r.d&&r.c.id===S.c){ S.sel[r.d.doc]=true; return draw(inp.closest('.rp').parentNode); }
      pick(r.c.id,r.d&&r.d.doc); }
    const close=()=>{ box.hidden=true; inp.setAttribute('aria-expanded','false'); };
    inp.onfocus=()=>{ inp.dataset.typed=''; inp.select(); show(); };
    inp.oninput=()=>{ inp.dataset.typed='1'; show(); };
    inp.onblur=()=>setTimeout(()=>{ close(); if(!inp.value.trim()&&S.c&&inp.dataset.typed==='1'){ Object.assign(S,{c:'',sel:{},amt:{},fix:'',recId:'',done:null}); return draw(inp.closest('.rp').parentNode); } inp.value=cName(S.c); },120);
    inp.onkeydown=e=>{ if(box.hidden&&e.key==='ArrowDown'){ show(); return; }
      if(e.key==='ArrowDown'){ e.preventDefault(); mark(Math.min(R.length-1,hi+1)); } else if(e.key==='ArrowUp'){ e.preventDefault(); mark(Math.max(0,hi-1)); }
      else if(e.key==='Enter'){ e.preventDefault(); choose(hi); } else if(e.key==='Escape'){ close(); inp.value=cName(S.c); inp.blur(); } }; }

  // who the pay link goes to: the customer's accounts / billing contact if set, otherwise their main contact
  function contactsOf(id){ const c=((window.ORG_DATA&&ORG_DATA.customers)||[]).find(x=>x.id===id)||{}, L=[];
    const add=(n,e)=>{ if(e&&/@/.test(e)&&!L.some(x=>x.email===e)) L.push({name:n||'',email:e,org:c.name||cName(id)}); };
    add(c.billingName||c.accountsName,c.billingEmail||c.accountsEmail); add(c.contactName,c.contactEmail); return L; }
  function mailLink(){ const docs=MSPAY.outstanding(S.c).filter(d=>S.sel[d.doc]); if(!docs.length) return;
    const amt=d=>S.amt[d.doc]!=null&&S.amt[d.doc]!==''?Math.min(r2(S.amt[d.doc]),d.balance):r2(d.balance), tot=r2(docs.reduce((a,d)=>a+amt(d),0));
    const url=new URL(MSPAY.payUrl(S.c,docs.map(d=>d.doc).join(','),true),location.href).href, dist=(window.MSORGD&&MSORGD.get('distributor').tradingName)||(window.MSPRO&&MSPRO.dist?MSPRO.dist().name:'')||'us';
    const to=S.pe&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.pe)?[{name:((S.pn||'')+' '+(S.pl||'')).trim(),email:S.pe,org:cName(S.c)}]:contactsOf(S.c).slice(0,1);
    const first=to[0]&&to[0].name?to[0].name.split(' ')[0]:'there', exp=fD(new Date(Date.now()+30*864e5));
    const rows=docs.map(d=>`<li><b>${esc(d.doc)}</b>${d.ref?' · order '+esc(d.ref):''}${d.due?' · due '+fD(d.due):''} · ${gbp(amt(d))}</li>`).join('');
    const html=`<p>Hi ${esc(first)},</p><p>Here is a secure link to pay ${docs.length===1?'the following document':'the following documents'}:</p><ul>${rows}</ul><p><b>Total: ${gbp(tot)}</b></p><p><a href="${esc(url)}">Pay securely online</a></p><p>You can pay by business card or by bank transfer. Card payments carry a small processing fee, shown before you pay. The link works until ${exp}.</p><p>If you have any questions, just reply to this email.</p>`;
    const go=()=>MSEMAIL.compose({title:'Email pay link',context:cName(S.c)+' · '+docs.map(d=>d.doc).join(', '),to,subject:'Payment link from '+dist+' · '+(docs.length===1?docs[0].doc:docs.length+' documents')+' · '+gbp(tot),html,
      link:{type:'org',label:cName(S.c),href:'Merchsmith Organisations.html'},onSent:v=>{ notify('customer','Payment link · '+cName(S.c),'A secure link to pay '+docs.map(d=>d.doc).join(', ')); }});
    if(window.MSEMAIL&&MSEMAIL.compose) return go();
    const sc=document.createElement('script'); sc.src='emails.js?v=7'; sc.onload=()=>{ if(window.MSEMAIL&&MSEMAIL.compose) go(); else toast('Email isn’t available on this page'); }; document.body.appendChild(sc); }
  function doneHTML(p){ return `<div class="rp-done"><div class="rp-ok">✓</div><h3>Payment received</h3><p>${gbp(p.total+(p.fee?p.fee.gross:0))} paid by card on ${fD(p.at)}${p.email?' · receipt sent to '+esc(p.email):''}.</p>
      <div class="rp-tbl">${p.items.map(i=>`<div class="rp-tr"><span><b>${esc(i.doc)}</b></span><span>${+i.amount<+i.balance-0.004?'<span class="rp-chip part">Part paid</span>':'<span class="rp-chip ok">Paid</span>'}</span><span></span><span class="r">${gbp(i.amount)}</span></div>`).join('')}${p.fee?`<div class="rp-tr"><span>Card payment fee</span><span>VAT invoice <b>${esc(p.fee.no)}</b></span><span></span><span class="r">${gbp(p.fee.gross)}</span></div>`:''}</div>
      <div class="rp-acts"><button type="button" class="btn" data-rpagain>Take another payment</button></div></div>`; }

  function listHTML(adm){ const L=openDisc();
    const recent=(window.MSPAY?MSPAY.all():[]).filter(p=>p.manual).slice(0,8);   // includes payments brought back from the accounting app
    return `<section class="card rp"><div class="card-h"><h2>Needs attention</h2><span class="rp-mute">${L.length} open</span></div>
      ${L.length?`<div class="rp-tbl">${L.map(d=>`<div class="rp-tr"><span><b>${esc(cName(d.cust))}</b><small>${fD(d.at)} · ${esc(d.by||'')}</small></span><span><span class="rp-chip ${d.type==='short'||d.status==='pending'?'over':d.type==='over'?'part':'na'}">${esc(discLabel(d))}</span>${d.reason?`<small>${esc(d.reason)}${d.note?' · '+esc(d.note):''}</small>`:d.note?`<small>${esc(d.note)}</small>`:''}</span><span>${esc(d.doc||(d.docs||[]).join(', ')||'—')}</span><span class="r">${
        d.status==='pending'?(adm?`<button type="button" class="rp-lk" data-rpok="${esc(d.id)}">Approve</button> · <button type="button" class="rp-lk" data-rpno="${esc(d.id)}">Reject</button>`:'<span class="rp-mute">Awaiting Admin</span>')
        :d.type==='unalloc'?`<button type="button" class="rp-lk" data-rpall="${esc(d.unId)}" data-rpcu="${esc(d.cust)}">Allocate</button>`
        :d.type==='over'&&d.how==='refund'?`<button type="button" class="rp-lk" data-rpdone="${esc(d.id)}" data-rphow="Refunded">Mark refunded</button>`
        :`<button type="button" class="rp-lk" data-rpdone="${esc(d.id)}" data-rphow="Resolved">Mark resolved</button>`}</span></div>`).join('')}</div>`:'<p class="rp-mute">Nothing needs attention. Short payments, write-offs awaiting approval, refunds due and unallocated money show here.</p>'}
    </section>
    ${recent.length?`<section class="card rp"><div class="card-h"><h2>Recently recorded</h2></div><div class="rp-tbl">${recent.map(p=>`<div class="rp-tr"><span><b>${esc(cName(p.cust))}</b><small>${fD(p.at)} · ${esc(p.by||'')}</small></span><span>${esc(p.method)}${p.source==='acct'?' · from '+esc((window.MSINT&&MSINT.provider&&MSINT.provider()||[0,'accounts'])[1]):''}${p.ref?`<small>${esc(p.ref)}</small>`:''}</span><span>${esc((p.items||[]).map(i=>i.doc).join(', '))}</span><span class="r"><b>${gbp(p.total)}</b></span></div>`).join('')}</div></section>`:''}`; }

  function record(el){ const docs=MSPAY.outstanding(S.c), A=r2(S.rcv), at=new Date(S.date+'T12:00:00').toISOString(), by=who(), adm=isAdmin(), lim=limit();
    const T=docs.filter(d=>S.sel[d.doc]).map(d=>({doc:d.doc,orderId:d.orderId,kind:d.kind,bi:d.bi,balance:d.balance,amount:r2(S.amt[d.doc]!=null&&S.amt[d.doc]!==''?S.amt[d.doc]:d.balance)}));
    const B=r2(T.reduce((a,i)=>a+i.amount,0)), diff=r2(A-B);
    if(T.some(i=>i.amount>i.balance+0.004)) return toast('An allocation is more than that document’s outstanding amount');
    let items=T.map(i=>Object.assign({},i)), sd=null;
    if(diff<-0.004){ sd=items.find(i=>i.doc===S.sDoc)||items[items.length-1]; sd.amount=r2(sd.amount+diff); if(sd.amount<-0.004) return toast('The shortfall is bigger than '+sd.doc+'’s allocation; untick it or lower another'); }
    const fileIn=el.querySelector('[data-rpf]'), fl=fileIn&&fileIn.files&&fileIn.files[0];
    const p=MSPAY.receive({cust:S.c,items:items.filter(i=>i.amount>0.004),method:S.meth,at,ref:S.ref,by,note:S.note,recId:S.recId,remit:fl?{name:fl.name}:null});
    const docsTxt=items.filter(i=>i.amount>0.004).map(i=>i.doc).join(', ');
    if(diff<-0.004){ const S0=r2(-diff), w=Object.assign({},sd,{amount:S0});
      if(S.fix==='writeoff'){ if(S0<=lim+0.004||adm){ MSPAY.receive({cust:S.c,items:[w],at,by,writeOff:{reason:S.sRsn},note:S.note}); addDisc({cust:S.c,type:'writeoff',status:'resolved',amount:S0,doc:sd.doc,reason:S.sRsn,note:S.note,how:adm&&S0>lim?'Written off by Admin':'Written off within limit',payId:p&&p.id}); }
        else { addDisc({cust:S.c,type:'writeoff',status:'pending',amount:S0,doc:sd.doc,item:w,reason:S.sRsn,note:S.note,payId:p&&p.id}); notify('distributor','Write-off needs approval · '+gbp(S0),cName(S.c)+' · '+sd.doc+' · '+S.sRsn); } }
      else addDisc({cust:S.c,type:'short',status:'open',amount:S0,doc:sd.doc,reason:S.sRsn,note:S.note,payId:p&&p.id}); }
    if(diff>0.004){ const O=diff;
      if(S.oHow==='credit'){ const C=J('ms-cust-credit',{}); C[S.c]=r2((+C[S.c]||0)+O); P('ms-cust-credit',C); addDisc({cust:S.c,type:'over',how:'credit',status:'resolved',amount:O,docs:items.map(i=>i.doc),note:S.note,payId:p&&p.id}); }
      else if(S.oHow==='refund') addDisc({cust:S.c,type:'over',how:'refund',status:'open',amount:O,docs:items.map(i=>i.doc),note:S.note,payId:p&&p.id});
      else { const U=UNAL(), id='un'+Date.now().toString(36); U.unshift({id,cust:S.c,at,amount:O,method:S.meth,ref:S.ref,by,status:'open'}); P('ms-pay-unalloc',U); addDisc({cust:S.c,type:'unalloc',status:'open',amount:O,unId:id,note:S.note}); } }
    // money taken from an unallocated balance: reduce it, close it when used up
    if(S.recId){ const U=UNAL(), u=U.find(z=>z.id===S.recId); if(u){ u.amount=r2(u.amount-A); if(u.amount<=0.004){ u.status='allocated'; const D=DISC(); D.forEach(d=>{ if(d.unId===u.id&&d.status==='open'){ d.status='resolved'; d.how='Allocated'; d.resolvedAt=new Date().toISOString(); } }); P('ms-pay-disc',D); } P('ms-pay-unalloc',U); } }
    if(docsTxt) notify('customer','Payment received · '+gbp(A),docsTxt);
    toast('Payment of '+gbp(A)+' recorded'+(docsTxt?' against '+docsTxt:''));
    Object.assign(S,{sel:{},amt:{},rcv:'',ref:'',note:'',fix:'',recId:''}); draw(el); }

  function wire(el){ const q=s=>el.querySelectorAll(s), one=s=>el.querySelector(s);
    const re=()=>draw(el);
    const clr=()=>{ Object.assign(S,{c:'',sel:{},amt:{},fix:'',recId:'',done:null,rcv:''}); re(); setTimeout(()=>{ const i=one('[data-rpq]'); if(i) i.focus(); },0); };
    const cx=one('[data-rpclr]'); if(cx){ cx.onmousedown=e=>e.preventDefault(); cx.onclick=clr; }
    const rq=one('[data-rpq]'); if(rq) finder(rq,(c,doc)=>{ Object.assign(S,{c,sel:{},amt:{},fix:'',recId:'',done:null}); if(doc) S.sel[doc]=true; re(); });
    const rm=one('[data-rpm]'); if(rm) rm.onchange=e=>{ S.meth=e.target.value; S.err=''; re(); };
    const rd=one('[data-rpd]'); if(rd) rd.onchange=e=>{ S.date=e.target.value||iso(new Date()); };
    const rr=one('[data-rpr]'); if(rr) rr.oninput=e=>{ S.ref=e.target.value; };
    const ra=one('[data-rpa]'); if(ra) ra.onchange=e=>{ S.rcv=e.target.value; S.recId=''; re(); };
    q('[data-rps]').forEach(c=>c.onchange=()=>{ const k=c.dataset.rps; if(c.checked) S.sel[k]=true; else { delete S.sel[k]; delete S.amt[k]; } if(!S.rcv&&c.checked&&Object.keys(S.sel).length===1){} re(); });
    q('[data-rpx]').forEach(i=>{ i.onclick=e=>e.stopPropagation(); i.onchange=()=>{ S.amt[i.dataset.rpx]=i.value; re(); }; });
    q('input[name="rpfix"]').forEach(r=>r.onchange=()=>{ S.fix=r.value; re(); });
    q('input[name="rpover"]').forEach(r=>r.onchange=()=>{ S.oHow=r.value; re(); });
    const sd=one('[data-rpsd]'); if(sd){ sd.onclick=e=>e.stopPropagation(); sd.onchange=()=>{ S.sDoc=sd.value; re(); }; }
    const sr=one('[data-rpsr]'); if(sr) sr.onchange=()=>{ S.sRsn=sr.value; };
    q('[data-rpn]').forEach(n=>n.oninput=()=>{ S.note=n.value; });
    q('[data-rpuse]').forEach(b=>b.onclick=()=>{ const u=UNAL().find(z=>z.id===b.dataset.rpuse); if(!u) return; S.recId=u.id; S.rcv=String(u.amount); S.meth=u.method||S.meth; S.ref=u.ref||''; S.date=iso(u.at); re(); });
    q('[data-rpsort]').forEach(h=>{ const go=()=>{ const k=h.dataset.rpsort; S.sort=S.sort&&S.sort.k===k?(S.sort.d>0?{k,d:-1}:null):{k,d:1}; re(); }; h.onclick=go; h.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } }; });
    const rc=one('[data-rprec]'); if(rc) rc.onclick=()=>record(el);
    // card panel
    const bind=(a,k)=>{ const i=one(a); if(i) i.oninput=()=>{ S[k]=i.value; }; };
    bind('[data-rpcn]','cn'); bind('[data-rpce]','ce'); bind('[data-rpcnm]','cnm'); bind('[data-rppn]','pn'); bind('[data-rppl]','pl'); bind('[data-rppe]','pe');
    q('[data-rpreg]').forEach(b=>b.onclick=()=>{ S.region=b.dataset.rpreg; re(); });
    const tk=one('[data-rptake]'); if(tk) tk.onclick=()=>{ const docs=MSPAY.outstanding(S.c), cn=(S.cn||'').replace(/\D/g,''), cv=((one('[data-rpcv]')||{}).value||'').replace(/\D/g,'');
      S.err=cn.length<12?'Enter the card number.':/^4000/.test(cn)?'This looks like a personal card. Only business (commercial) cards are accepted.':!/^\d{2}\s*\/\s*\d{2}$/.test(S.ce||'')?'Enter the expiry as MM / YY.':cv.length<3?'Enter the security code.':!(S.cnm||'').trim()?'Enter the name on the card.':!(S.pn||'').trim()||!(S.pl||'').trim()?'Enter the first and last name of the person paying, for the receipt.':!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.pe||'')?'Enter a valid email for the receipt.':'';
      if(S.err) return re();
      const items=docs.filter(d=>S.sel[d.doc]).map(d=>{ const v=S.amt[d.doc]!=null&&S.amt[d.doc]!==''?Math.min(r2(S.amt[d.doc]),d.balance):r2(d.balance); return {doc:d.doc,kind:d.kind,orderId:d.orderId,bi:d.bi,amount:v,balance:d.balance}; }).filter(i=>i.amount>0);
      const p=MSPAY.pay({items,method:'card',region:S.region,cust:S.c,by:(S.pn+' '+S.pl).trim(),email:S.pe,takenBy:who()}); if(!p){ S.err='Nothing to pay.'; return re(); }
      notify('customer','Card payment received · '+gbp(p.total+(p.fee?p.fee.gross:0)),items.map(i=>i.doc).join(', '));
      Object.assign(S,{done:p,sel:{},amt:{},cn:'',ce:'',cnm:'',err:''}); re(); };
    // pay link: opens the platform email window with a ready-to-send draft (emails.js MSEMAIL.compose)
    const linkFor=()=>new URL(MSPAY.payUrl(S.c,Object.keys(S.sel).join(','),true),location.href).href;
    const cp=one('[data-rpcopy]'); if(cp) cp.onclick=()=>{ try{ navigator.clipboard.writeText(linkFor()); }catch(e){} toast('Pay link copied'); };
    const ml=one('[data-rpmail]'); if(ml) ml.onclick=()=>mailLink();
    const ag=one('[data-rpagain]'); if(ag) ag.onclick=()=>{ S.done=null; re(); };
    const lm=one('[data-rplim]'); if(lm) lm.onclick=()=>{ const v=prompt('Write-offs anyone can make without Admin approval, up to (£):',String(limit())); if(v==null) return; const n=Math.max(0,parseFloat(v)||0); P('ms-writeoff-limit',r2(n)); toast('Write-off limit set to '+gbp(n)); re(); };
    q('[data-rpok]').forEach(b=>b.onclick=()=>{ const D=DISC(), d=D.find(z=>z.id===b.dataset.rpok); if(!d) return; if(window.MSPAY&&d.item) MSPAY.receive({cust:d.cust,items:[d.item],at:new Date().toISOString(),by:who(),writeOff:{reason:d.reason}}); d.status='resolved'; d.how='Approved by '+who(); d.resolvedAt=new Date().toISOString(); P('ms-pay-disc',D); toast('Write-off approved'); re(); });
    q('[data-rpno]').forEach(b=>b.onclick=()=>{ const D=DISC(), d=D.find(z=>z.id===b.dataset.rpno); if(!d) return; d.status='open'; d.type='short'; d.how='Write-off rejected by '+who(); P('ms-pay-disc',D); toast('Write-off rejected · the amount stays owing'); re(); });
    q('[data-rpdone]').forEach(b=>b.onclick=()=>{ const D=DISC(), d=D.find(z=>z.id===b.dataset.rpdone); if(!d) return; d.status='resolved'; d.how=b.dataset.rphow+' by '+who(); d.resolvedAt=new Date().toISOString(); P('ms-pay-disc',D); toast(b.dataset.rphow); re(); });
    q('[data-rpall]').forEach(b=>b.onclick=()=>{ const u=UNAL().find(z=>z.id===b.dataset.rpall); if(!u) return; Object.assign(S,{c:u.cust,sel:{},amt:{},fix:'',recId:u.id,rcv:String(u.amount),meth:u.method||'Bank transfer',ref:u.ref||'',date:iso(u.at)}); re(); el.scrollIntoView({behavior:'smooth',block:'start'}); });
  }

  const css=`
  .rp{margin:0;} .rp-hd{display:flex;gap:18px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;} .rp-hd h2{margin:0 0 4px;} .rp-hd .lede{max-width:640px;}
  .rp-lim{font-size:12.5px;color:var(--ink-2,#475467);background:var(--paper,#f6f5f2);border-radius:10px;padding:8px 12px;}
  .rp-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:14px 0;} .rp-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:8px;}
  .rp-f.w4{grid-column:1/-1;} .rp-f{display:flex;flex-direction:column;gap:5px;min-width:0;} .rp-f.w2{grid-column:span 2;} .rp-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2,#475467);}
  .rp-f input,.rp-f select{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid #d0d5dd;border-radius:9px;background:#fff;min-width:0;}
  .rp-int{margin:12px 0 0;background:#eef6fd;border:1px solid #cfe6f8;border-radius:10px;padding:10px 12px;font-size:13px;color:#1d3f5e;line-height:1.45;} .rp-int a{font-weight:700;color:var(--periwinkle-deep,#4b50c0);}
  .rp-un{display:flex;flex-direction:column;gap:6px;background:#eef0fa;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:13px;} .rp-un>*{display:flex;gap:10px;align-items:center;}
  .rp-docs{border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;overflow:hidden;}
  .rp-dh,.rp-dr{display:grid;grid-template-columns:28px minmax(0,1.5fr) 90px 110px 120px 150px 110px 130px;gap:10px;align-items:center;padding:9px 12px;}
  .rp-dh{background:var(--paper,#f6f5f2);font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#667085);}
  .rp-dr{border-top:1px solid var(--line-soft,#eef0f4);font-size:13px;cursor:pointer;} .rp-dr.on{background:color-mix(in srgb,var(--periwinkle-deep,#4b50c0) 4%,#fff);}
  .rp-dr small{display:block;color:var(--muted,#667085);font-size:12px;} .rp-dr .r,.rp-dh .r,.rp-tr .r{text-align:right;} .rp-dr input[type=number]{width:110px;font:inherit;font-size:13px;padding:5px 8px;border:1px solid #d0d5dd;border-radius:8px;text-align:right;}
  .rp-sort{cursor:pointer;user-select:none;} .rp-sort i{font-style:normal;margin-left:4px;opacity:.5;} .rp-sort.on i,.rp-sort:hover i{opacity:1;} .rp-over{color:#b42318;font-size:12.5px;} .rp-soon{color:#b54708;font-size:12.5px;}
  .rp-dsc{font-style:normal;color:#b42318;font-weight:700;}
  .rp-chip{display:inline-block;font-size:11.5px;font-weight:700;border-radius:999px;padding:2px 9px;white-space:nowrap;} .rp-chip.no{background:#fef3f2;color:#b42318;} .rp-chip.over{background:#fee4e2;color:#912018;} .rp-chip.part{background:#eef0fa;color:#3f4a8f;} .rp-chip.na{background:#f2f4f7;color:#475467;}
  .rp-none{padding:14px;margin:0;}
  .rp-tot{display:flex;gap:26px;justify-content:flex-end;margin:12px 0 0;padding:10px 14px;border-radius:10px;background:var(--paper,#f6f5f2);font-size:13.5px;} .rp-tot b{margin-left:6px;font-variant-numeric:tabular-nums;}
  .rp-tot.ok{background:#ecf7f0;color:#1d7c4d;} .rp-tot.short{background:#fef3f2;color:#b42318;} .rp-tot.over{background:#fffaeb;color:#9a6200;}
  .rp-fix{margin-top:12px;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:13.5px;}
  .rp-opt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;} .rp-opt select{font:inherit;font-size:13px;padding:4px 8px;border:1px solid #d0d5dd;border-radius:8px;}
  .rp-warn{margin:4px 0 0;color:#9a6200;background:#fffaeb;border-radius:9px;padding:8px 10px;font-size:12.5px;}
  .rp-acts{display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap;} .rp-acts .btn[disabled],.rp-acts .fsel[disabled]{opacity:.45;cursor:not-allowed;}
  .rp-lk{border:0;background:none;padding:0;font:inherit;font-weight:700;color:var(--periwinkle-deep,#4b50c0);cursor:pointer;} .rp-lk:hover{text-decoration:underline;}
  .rp-mute{color:var(--muted,#667085);font-size:12.5px;}
  .rp-tbl{display:flex;flex-direction:column;} .rp-tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) minmax(0,1fr) 170px;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line-soft,#eef0f4);font-size:13px;} .rp-tr small{display:block;color:var(--muted,#667085);font-size:12px;margin-top:2px;}
  .rp-card{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:18px;margin-top:14px;align-items:start;}
  .rp-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;} .rp-seg button{text-align:left;border:1px solid #dfe2ec;background:#fff;border-radius:10px;padding:9px 12px;cursor:pointer;font:inherit;} .rp-seg button.on{border-color:#4f5bd5;box-shadow:0 0 0 2px rgba(79,91,213,.15);} .rp-seg b{display:block;font-size:13px;} .rp-seg small{color:#6b7083;font-size:12px;}
  .rp-stripe{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:-2px 0 12px;padding:8px 12px;background:#f6f7fb;border-radius:10px;} .rp-pw{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#667085;white-space:nowrap;} .rp-pw b{font-size:15px;letter-spacing:-.02em;color:#635bff;font-weight:800;} .rp-cards{display:inline-flex;align-items:center;gap:8px;} .rp-cards img{filter:grayscale(1) brightness(1.15) contrast(.55);opacity:.85;}
  .rp-cfs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px;}
  .rp-cs{background:#f6f7fb;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;} .rp-cr{display:flex;justify-content:space-between;font-size:13px;} .rp-cr.g{border-top:1px solid #dfe2ec;padding-top:8px;font-size:15px;} .rp-cs .btn,.rp-cs .fsel{width:100%;justify-content:center;}
  .rp-link{display:flex;flex-direction:column;gap:6px;} .rp-link input{width:100%;font-size:12px;padding:6px 8px;border:1px solid #dfe2ec;border-radius:8px;}
  .rp-pl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;margin-top:14px;padding:14px 16px;border:1.5px dashed var(--line-soft,#dfe2ec);border-radius:12px;background:#fff;}
  .rp-pl.off{opacity:.6;} .rp-pli{width:38px;height:38px;border-radius:10px;background:#eef0fa;color:var(--periwinkle-deep,#4b50c0);display:grid;place-items:center;} .rp-pli svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
  .rp-plt b{display:block;font-size:14px;} .rp-plt small{display:block;color:var(--muted,#667085);font-size:12.5px;margin-top:2px;} .rp-plb{display:flex;gap:8px;} .rp-plb .btn[disabled]{opacity:.45;cursor:not-allowed;}
  @media(max-width:700px){ .rp-pl{grid-template-columns:auto minmax(0,1fr);} .rp-plb{grid-column:1/-1;} }
  .rp-cb{position:relative;} .rp-cb input{width:100%;padding-left:34px;} .rp-cbi{position:absolute;left:11px;top:50%;transform:translateY(-50%);width:16px;height:16px;fill:none;stroke:var(--muted,#667085);stroke-width:2;stroke-linecap:round;pointer-events:none;}
  .rp-cbl{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 4px);min-width:340px;max-height:380px;overflow:auto;background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;box-shadow:0 12px 32px rgba(16,24,40,.14);padding:6px;}
  .rp-cbg{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);padding:8px 10px 4px;}
  .rp-cbo{padding:8px 10px;border-radius:8px;cursor:pointer;} .rp-cbo.on{background:#eef0fa;} .rp-cbo b{display:block;font-size:13.5px;} .rp-cbo small{display:block;font-size:12px;color:var(--muted,#667085);margin-top:1px;} .rp-cbo mark{background:#fff1b8;color:inherit;border-radius:2px;} .rp-cbo em{font-style:normal;}
  .rp-cbx{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:24px;height:24px;border:0;border-radius:50%;background:#f2f4f7;color:#475467;font-size:16px;line-height:1;cursor:pointer;} .rp-cbx:hover{background:#e4e7ec;} .rp-cb input{padding-right:36px;}
  .rp-noc{display:flex;flex-direction:column;gap:4px;padding:22px 18px;border:1.5px dashed var(--line-soft,#dfe2ec);border-radius:12px;text-align:center;color:var(--muted,#667085);font-size:13px;margin-top:6px;} .rp-noc b{color:var(--ink,#101828);font-size:14px;}
  .rp-cbn{padding:12px 10px;font-size:13px;color:var(--muted,#667085);}
  .rp-err{margin:0;color:#b42318;background:#fef3f2;border-radius:9px;padding:8px 10px;font-size:12.5px;}
  .rp-done{text-align:center;padding:10px 0 4px;} .rp-done .rp-tbl{text-align:left;max-width:560px;margin:12px auto;} .rp-done .rp-acts{justify-content:center;} .rp-ok{width:44px;height:44px;border-radius:50%;background:#e7f6ec;color:#16794a;display:grid;place-items:center;font-size:22px;margin:0 auto 6px;}
  .rp-chip.ok{background:#e7f6ec;color:#16794a;}
  @media(max-width:900px){ .rp-g4,.rp-cfs{grid-template-columns:repeat(2,minmax(0,1fr));} .rp-card{grid-template-columns:1fr;} }`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  return {mount,discFor,discLabel,openDisc,limit};
})();
