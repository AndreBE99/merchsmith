/* ============================================================
   cust-lead.js — onboarding a customer who enquired (Nov 2026)
   Lead → Invited → Signed up (terms agreed) → Details confirmed → Ordering
   1) Distributor adds the company as a LEAD (Add customer → Save as lead) and fills in what they know.
   2) Share project & invite (customer panel in Organisations): who manages the account, which project,
      a personal message. Blocked until the distributor's Terms & conditions are ready (wording, required points and confirmation: Settings › Pages › Terms & conditions; Nov 2026: the separate Customer terms tab was removed).
   3) Light sign-up (Merchsmith Customer Sign Up.html), Dec 2026: the invitation email asks "Will you manage this account?"
      with two buttons (single-use sign-in links, 7 days). The link confirms their email, so the page has no email or
      password: name and job title (prefilled), the manage choice (or nominate someone), and the terms on behalf of the company.
      Then straight to the shared project.
   4) Check your details (Merchsmith Check Details.html): company, brand, delivery, invoices, team —
      each pre-filled by the distributor with Looks right / Edit; team members can be added here.
      Can be done at any time; required before the first order (MSONB.orgReady is wrapped for leads).
   Rule: the distributor's terms must include Merchsmith's required points (REQ) and be confirmed.
   Stores: 'ms-cust-lead' {custId: record} · 'ms-dist-terms' {text (copy of the page wording),version,clauses (required-point ticks),confirmedAt,...}; wording in 'ms-site-pages'.terms
           'ms-lead-current' (prototype: the lead org the customer view is signed in to)
   window.MSLEAD: get · set · create · stage · ready · checks · terms · termsReady · saveTerms · REQ · CLAUSE
                  drawerHTML(c) · wire(root) · invite(c,onDone) · cellHTML(id) · emailHTML(c,{u,from,msg,project,sentAt,live})
                  signupPage(el) · detailsPage(el) · banner()
   ============================================================ */
window.MSLEAD=window.MSLEAD||(function(){
  const KEY='ms-cust-lead', TKEY='ms-dist-terms', CUR='ms-lead-current', CNEW='ms-cust-new';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  const D=()=>window.ORG_DATA||{customers:[],mojoTeams:[]};
  const DIST=()=>{ try{ return (window.MSORG&&MSORG.name&&MSORG.name('distributor'))||'Mojo Promotions'; }catch(e){ return 'Mojo Promotions'; } };
  const me=()=>{ try{ return (window.MSID&&MSID.get&&MSID.get().who)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const fd=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
  const fdt=t=>t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
  const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const ROLES=[['Admin','Manages the account, team and settings'],['Buyer','Places orders and requests quotes'],['Approver','Approves proofs and orders'],['Viewer','Can see projects and orders only']];
  const PROJ_PAGE='Merchsmith Project - Autumn Giveaways.html';

  /* ---------- records ---------- */
  const db=()=>J(KEY,{});
  const get=id=>db()[id]||null;
  function set(id,patch){ const o=db(); o[id]=Object.assign({},o[id]||{},patch); P(KEY,o); return o[id]; }
  function create(id,extra){ if(get(id)) return get(id); return set(id,Object.assign({createdAt:new Date().toISOString(),createdBy:me(),source:'Website enquiry',checks:{}},extra||{})); }
  const cust=id=>(D().customers||[]).find(c=>c.id===id)||null;
  // persist a change to a customer saved through Add customer (ms-cust-new); seed customers update in memory only
  function saveCust(c){ const o=J(CNEW,{seq:1040,items:[]}); const i=(o.items||[]).findIndex(x=>x.id===c.id); if(i>=0){ o.items[i]=c; P(CNEW,o); } try{ window.dispatchEvent(new CustomEvent('ms-org-updated',{detail:{key:c.id}})); }catch(e){} }
  const people=c=>(c&&c.teams||[]).flatMap(t=>t.users||[]);
  const mainOf=c=>{ const L=people(c); return L.find(u=>u.main)||L.find(u=>/admin/i.test(u.role||''))||L[0]||null; };
  const amOf=c=>{ try{ const a=window.MSAM&&MSAM.get&&MSAM.get(c.id); if(a&&a.n) return a; }catch(e){} const L=(D().mojoTeams||[]).flatMap(t=>t.users||[]); return L.find(u=>/account/i.test(u.role||''))||{n:'Jess Doyle',title:'Account Manager'}; };
  function log(id,txt){ try{ if(window.MSNOTES&&MSNOTES.log) MSNOTES.log('org:'+id,'people',txt); }catch(e){} }

  const CHECKS=[['company','Company & billing address'],['brand','Brand'],['delivery','Delivery addresses'],['billing','Invoices & billing contact'],['team','Your team']];
  const checks=id=>{ const r=get(id)||{}, k=r.checks||{}; return CHECKS.map(([key,label])=>({key,label,done:!!k[key],rec:k[key]||null})); };
  const checksDone=id=>checks(id).filter(x=>x.done).length;
  const termsOK=id=>{ const r=get(id); return !!(r&&r.terms&&r.terms.at); };
  const termsCurrent=id=>{ const r=get(id), t=terms(); return !!(r&&r.terms&&(!t.version||!termsReady()||r.terms.version>=t.version)); };
  const ready=id=>{ const r=get(id); return !!(r&&r.signup&&termsOK(id)&&checksDone(id)===CHECKS.length); };
  const STAGES=[['lead','Not invited'],['invited','Invited'],['signed','Signed up'],['details','Details confirmed'],['active','Ordering']];
  function stage(id){ const r=get(id); if(!r) return null; if(r.firstOrder) return 'active'; if(r.signup&&checksDone(id)===CHECKS.length) return 'details'; if(r.signup) return 'signed'; if(r.invitedAt) return 'invited'; return 'lead'; }
  const stageLabel=id=>(STAGES.find(s=>s[0]===stage(id))||['',''])[1];

  /* ---------- the distributor's terms of sale + Merchsmith's required points ---------- */
  const REQ=[
    ['provider','Names Merchsmith as the software provider that runs the ordering platform for you'],
    ['party','Says Merchsmith is not a party to any sale, and is not liable for goods, delivery, payment or disputes'],
    ['data','Says Merchsmith processes customer data on your behalf, under your privacy notice'],
    ['asis','Says the platform is provided as available, with no guarantees from Merchsmith'],
    ['use','Says customers must not misuse the platform or share their login']];
  const CLAUSE=`Our online platform
[Placeholder wording: to be finalised by Merchsmith's solicitor.]
1. Our ordering platform is provided to us by Merchsmith Ltd ("Merchsmith") as our software provider.
2. Merchsmith is not a party to any contract between you and us. Merchsmith is not responsible for the goods, their delivery, payment or any dispute about them; those are matters between you and us.
3. Merchsmith processes the personal data you give through the platform on our behalf, as our data processor, in line with our privacy notice.
4. The platform is provided as available. Neither we nor Merchsmith guarantee it will always be available or free of errors.
5. You must keep your login details private, use the platform only for ordering from us, and not attempt to misuse, copy or disrupt it.`;
  const SAMPLE=()=>`${DIST()} Terms & conditions
[Prototype sample: replace with your own terms.]
1. Quotes are valid for 30 days. Prices exclude VAT and delivery unless stated.
2. Orders are confirmed once you approve the final proof and price.
3. Branded goods are made to order and cannot be returned unless faulty.
4. Delivery dates are estimates and depend on proof approval dates.
5. Payment is due on the terms shown on your account.

`+CLAUSE;
  /* The wording lives in ONE place: Distributor Settings › Pages › Terms & conditions ('ms-site-pages'.terms,
     the page the footer links to). 'ms-dist-terms' keeps the agreement side: version + history (a new version
     whenever the page wording changes), the required-point ticks (clauses), confirmation, and a copy of the
     current wording (text) so changes can be detected. Sections still reading TODO count as unfinished. */
  const SKEY='ms-site-pages', TODO='Replace this with your own wording.';
  const PAGES_LINK='Merchsmith Distributor Settings.html#tab=pages&p=terms', SETTINGS_LINK=PAGES_LINK;
  const pageTerms=()=>{ const p=J(SKEY,{}).terms; return p&&Array.isArray(p.clauses)?p:null; };
  const filled=c=>{ const b=String((c&&c.body)||'').trim(); return !!b&&b!==TODO; };
  const termsTodo=()=>{ const p=pageTerms(); return p?p.clauses.filter(c=>!filled(c)).length:0; };
  // the draft wording ships with [bracketed] details (company name, periods, caps) that must be filled in before it goes live
  const PH=/\[[^\]]+\]/, termsPH=()=>{ const p=pageTerms(); return p?p.clauses.filter(c=>filled(c)&&PH.test(window.MSORGD?MSORGD.fill(c.body):c.body)).length:0; };
  const AGREE_LINK='Merchsmith Page.html#p=merchsmith-distributor-agreement';
  const textOf=p=>p?p.clauses.filter(filled).map((c,i)=>(i+1)+'. '+String(c.h||'').trim()+'\n'+String(c.body).trim()).join('\n\n'):'';
  const CLAUSE_H='Our online platform', CLAUSE_BODY=CLAUSE.split('\n').slice(2).join('\n');
  // each required point has its own wording; ticking one in the Terms editor adds it to the "Our online platform" clause, unticking removes it
  const REQ_TEXT={provider:'The Platform is provided to us by Merchsmith Ltd ("Merchsmith") as our software provider.',
    party:'Merchsmith is not a party to any contract between you and us. Merchsmith isn’t responsible for the goods, their delivery, payment or any dispute about them. Those are between you and us.',
    data:'Merchsmith processes the personal data you give through the Platform on our behalf, as our data processor, in line with our Privacy notice.',
    asis:'The Platform is provided as available. Neither we nor Merchsmith guarantee it will always be available or free of errors.',
    use:'You must keep your login details private, use the Platform only to work with us, and not try to misuse, copy, scrape or disrupt it.'};
  const normP=t=>String(t||'').replace(/^\s*\d+(\.\d+)?\.?\s+/,'').toLowerCase().replace(/[‘’']/g,"'").replace(/[^a-z0-9]+/g,' ').trim();
  const paras=b=>String(b||'').split(/\n\s*\n|\n(?=\s*\d+(?:\.\d+)?\.?\s)/).map(x=>x.trim()).filter(Boolean);
  const isReqPara=(x,k)=>{ const a=normP(x), b=normP(REQ_TEXT[k]); return a===b||a.startsWith(b.slice(0,48)); };
  function reqPresent(clauses,k){ const c=(clauses||[]).find(c=>c.h===CLAUSE_H); return !!c&&paras(c.body).some(x=>isReqPara(x,k)); }
  function applyReq(clauses,k,on){ let L=(clauses||[]).map(c=>Object.assign({},c)); let i=L.findIndex(c=>c.h===CLAUSE_H);
    if(i<0){ if(!on) return L; const at=L.findIndex(c=>/^personal data|^changes to these terms|^general|^law/i.test(c.h||'')); L.splice(at<0?L.length:at,0,{h:CLAUSE_H,body:''}); i=at<0?L.length-1:at; }
    let P=paras(L[i].body), has=P.some(x=>isReqPara(x,k));
    if(on&&!has){ // keep the required points in their usual order
      const order=REQ.map(([x])=>x), after=order.slice(0,order.indexOf(k)).reverse().map(x=>P.findIndex(y=>isReqPara(y,x))).find(j=>j>=0);
      P.splice(after==null?0:after+1,0,REQ_TEXT[k]); }
    if(!on) P=P.filter(x=>!isReqPara(x,k));
    if(!P.length){ L.splice(i,1); return L; }
    const n=i+1; L[i].body=P.map((x,j)=>n+'.'+(j+1)+' '+x.replace(/^\s*\d+(\.\d+)?\.?\s+/,'')).join('\n\n'); return L; }
  const unbracket=t=>{ let s=String(t||''), p; do{ p=s; s=s.replace(/\[([^\[\]]*)\]/g,'$1'); }while(s!==p); return s; };
  const SAMPLE_CLAUSES=()=>window.MSSITE&&MSSITE.defaults('terms').clauses?MSSITE.defaults('terms').clauses.map(c=>({h:c.h,body:unbracket(c.body)})):[{h:'Quotes and prices',body:'[Prototype sample: replace with your own terms.]\nQuotes are valid for 30 days. Prices exclude VAT and delivery unless stated.'},
    {h:'Orders',body:'Orders are confirmed once you approve the final proof and price.'},{h:'Returns',body:'Branded goods are made to order and cannot be returned unless faulty.'},
    {h:'Delivery',body:'Delivery dates are estimates and depend on proof approval dates.'},{h:'Payment',body:'Payment is due on the terms shown on your account.'},{h:CLAUSE_H,body:CLAUSE_BODY}];
  let syncing=false;
  function terms(){ const t=Object.assign({text:'',version:0,updatedAt:null,by:'',clauses:{},confirmedAt:null,confirmedBy:'',log:[]},J(TKEY,{}));
    if(syncing) return t; syncing=true;
    try{ // one-off: wording pasted into the old Customer terms box moves into the page
      if(!pageTerms()&&String(t.text||'').trim()){ const all=J(SKEY,{}); all.terms=Object.assign({standfirst:'',reviewed:''},all.terms||{},{clauses:String(t.text).trim().split(/\n\s*\n/).map(b=>{ const L=b.split('\n'); return L.length>1?{h:L[0].replace(/^\d+\.\s*/,''),body:L.slice(1).join('\n')}:{h:'Terms',body:L[0]}; })}); P(SKEY,all); t.text=textOf(pageTerms()); P(TKEY,t); }
      const txt=textOf(pageTerms());
      if(txt.trim()!==String(t.text||'').trim()){ t.text=txt; t.version=(t.version||0)+1; t.updatedAt=new Date().toISOString(); t.by=me(); t.log=[{v:t.version,at:t.updatedAt,by:me()}].concat(t.log||[]).slice(0,30); t.confirmedAt=null; t.confirmedBy=''; P(TKEY,t); }
    } finally { syncing=false; }
    return t; }
  const termsIssues=()=>{ const t=terms(), out=[]; if(!t.text.trim()) out.push('add your wording'); const n=termsTodo(); if(n&&t.text.trim()) out.push(n+' section'+(n===1?' still needs':'s still need')+' your wording');
    { const b=termsPH(); if(b&&t.text.trim()) out.push('fill in the [bracketed] details in '+b+' section'+(b===1?'':'s')); }
    if(!REQ.every(([k])=>t.clauses[k])) out.push('cover Merchsmith’s required points'); if(!t.confirmedAt) out.push('confirm them'); return out; };
  const termsReady=()=>{ const t=terms(); return !!(t.text.trim()&&t.version>0&&!termsTodo()&&!termsPH()&&REQ.every(([k])=>t.clauses[k])&&t.confirmedAt); };
  function saveReq(cl){ const t=terms(); t.clauses=Object.assign({},cl); if(!REQ.every(([k])=>cl[k])){ t.confirmedAt=null; t.confirmedBy=''; } P(TKEY,t); }
  function confirmTerms(on){ const t=terms(); if(on){ t.confirmedAt=new Date().toISOString(); t.confirmedBy=me(); } else { t.confirmedAt=null; t.confirmedBy=''; } P(TKEY,t); }
  // kept for older callers: writes the wording into the page, then versions it
  function saveTerms(text,clauses,confirm){ const v0=terms().version; const all=J(SKEY,{}); all.terms=Object.assign({standfirst:'',reviewed:''},all.terms||{},{clauses:[{h:'Terms',body:String(text||'')}]}); P(SKEY,all);
    const t=terms(); if(clauses) saveReq(clauses); if(confirm) confirmTerms(true); return {changed:t.version!==v0,version:t.version}; }
  const termsHTML=()=>{ const p=pageTerms(); const L=p?p.clauses.filter(filled):[]; return L.length?L.map((c,i)=>`<div class="ld-tc"><b>${i+1}. ${esc(c.h||'')}</b><div>${esc(String(c.body).trim())}</div></div>`).join(''):'<p style="margin:0;color:var(--muted)">No terms have been added yet.</p>'; };

  /* ---------- demo lead (prototype): one company that enquired through the website ---------- */
  function seedDemo(){ try{ if(localStorage.getItem('ms-lead-seeded')) return; localStorage.setItem('ms-lead-seeded','1'); }catch(e){ return; }
    const id='harbour-coffee-co', o=J(CNEW,{seq:1040,items:[]}); if((o.items||[]).some(x=>x.id===id)||cust(id)) return;
    const am=amOf({id});
    const rec={id,customerNo:'CUS-1039',name:'Harbour Coffee Co',initials:'HC',domain:'harbourcoffee.co.uk',website:'harbourcoffee.co.uk',companyNo:'14782210',
      addr1:'12 Quayside',addr2:'',city:'Whitby',county:'North Yorkshire',postcode:'YO21 1DH',country:'United Kingdom',address:'12 Quayside, Whitby, YO21 1DH',
      status:'lead',since:new Date().toLocaleDateString('en-GB',{month:'short',year:'numeric'}),createdAt:new Date().toISOString(),createdBy:am.n,projects:1,openApprovals:0,totalSpend:'£0',spend12:'£0',lastOrder:'—',
      discountGroup:'Standard (0%)',standingDiscount:'0%',creditLimit:'',paymentTerms:'Payment on order',vat:true,vatApplicable:true,poLevel:'number',
      delivery:[{label:'Café',address:'12 Quayside, Whitby, YO21 1DH'}],addresses:[{id:'a1',title:'Café',isDefault:true,addr1:'12 Quayside',addr2:'',city:'Whitby',county:'North Yorkshire',postcode:'YO21 1DH',country:'United Kingdom'}],
      billingContact:'Amy Walsh',billingEmail:'amy.walsh@harbourcoffee.co.uk',
      brand:{logoSq:'',logoFull:'',mono:'auto',logoMono:'',colours:{primary:'#1F4E5F',secondary:'#E9F1F2',accent:'#E07A3F',ink:'#1B2A30'}},
      teams:[{name:'Team',users:[{n:'Amy Walsh',firstName:'Amy',lastName:'Walsh',pref:'',email:'amy.walsh@harbourcoffee.co.uk',role:'Admin',title:'Marketing Manager',tel:'',last:'Not invited',status:'draft',main:true}]}]};
    o.items=[rec].concat(o.items||[]); P(CNEW,o); if(D().customers) D().customers.unshift(rec);
    set(id,{createdAt:new Date().toISOString(),createdBy:am.n,source:'Website enquiry',enquiry:'Looking for branded reusable cups and tote bags for our second café opening in March, around 500 of each.',checks:{},project:'Cups and totes for a new café'}); }

  /* ---------- styles ---------- */
  const css=`
  .ld-seg{display:inline-flex;align-self:flex-start;gap:2px;background:#fff;border:1.5px solid var(--line-soft);border-radius:11px;padding:3px;margin-bottom:8px;} .ld-seg button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);padding:6px 11px;border-radius:8px;cursor:pointer;white-space:nowrap;} .ld-seg button.on{background:var(--periwinkle-deep);color:#fff;}
  div.ld-f>[data-ldpb]{display:flex;flex-direction:column;gap:5px;} .ld-none{font-size:13px!important;}
  .ldt-rqn{margin:2px 0 4px;font-size:12.5px;color:var(--muted);}
  .ldt-cbox{margin-top:12px;border-top:1px solid var(--line-soft);padding-top:12px;display:flex;flex-direction:column;gap:8px;} .ldt-cst{font-size:13px;line-height:1.5;color:#8a5a00;} .ldt-cbox.ok .ldt-cst{color:var(--green-deep);}
  .ldt-cbox .ldt-conf{display:flex;gap:9px;align-items:flex-start;font-size:13px;font-weight:600;color:var(--ink-2);cursor:pointer;margin:0;} .ldt-cbox .ldt-conf input{margin-top:3px;} .ldt-cbox .ldt-conf small{display:block;font-weight:500;color:var(--muted);font-size:12px;margin-top:2px;} .ldt-ver{margin:0;font-size:12px;color:var(--muted);}
  .ld-sec{border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;background:#fff;}
  .ld-track{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:10px 0 12px;}
  .ld-track span{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:var(--muted);line-height:1.2;}
  .ld-track span::before{content:"";height:5px;border-radius:5px;background:var(--line-soft);}
  .ld-track span.done{color:var(--ink-2);} .ld-track span.done::before{background:var(--periwinkle-deep);}
  .ld-track span.now{color:var(--periwinkle-deep);} .ld-track span.now::before{background:var(--periwinkle);}
  .ld-rows{display:flex;flex-direction:column;}
  .ld-r{display:grid;grid-template-columns:22px minmax(0,1fr);gap:4px 10px;padding:9px 0;border-top:1px solid var(--paper-2);font-size:13px;line-height:1.45;}
  .ld-r:first-child{border-top:0;} .ld-r i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;background:var(--paper-2);color:var(--muted);}
  .ld-r.ok i{background:var(--tint-green);color:var(--green-deep);} .ld-r b{font-weight:700;} .ld-r small{display:block;color:var(--muted);font-size:12px;}
  .ld-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;}
  .ld-btn{font:inherit;font-size:13px;font-weight:700;border:0;border-radius:10px;padding:9px 14px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;text-decoration:none;display:inline-flex;align-items:center;gap:6px;}
  .ld-btn.ghost{background:#fff;color:var(--periwinkle-deep);border:1.5px solid var(--line-soft);} .ld-btn:disabled{opacity:.45;cursor:not-allowed;}
  .ld-enq{background:var(--paper);border-radius:10px;padding:9px 11px;font-size:12.5px;color:var(--ink-2);margin-top:4px;}
  .ld-pill{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;border-radius:999px;padding:3px 9px;white-space:nowrap;background:#efe9fb;color:#5b3fa8;}
  .ld-pill.s-invited{background:#e3f1fb;color:#0a6aa1;} .ld-pill.s-signed{background:#fbeccd;color:#8a5a12;} .ld-pill.s-details,.ld-pill.s-active{background:var(--tint-green);color:var(--green-deep);}
  .ld-cell{display:flex;flex-direction:column;gap:4px;} .ld-cell small{font-size:11px;color:var(--muted);}
  .ld-scrim{position:fixed;inset:0;background:rgba(22,24,28,.5);display:grid;place-items:start center;z-index:1400;overflow-y:auto;padding:5vh 16px;}
  .ld-modal{background:var(--paper,#f7f7f9);width:min(620px,100%);border-radius:18px;box-shadow:0 30px 80px rgba(20,22,45,.35);overflow:hidden;}
  .ld-mh{display:flex;align-items:flex-start;gap:12px;padding:18px 22px 10px;} .ld-mh h3{font-family:var(--serif);font-weight:500;font-size:23px;margin:0;flex:1;} .ld-mh small{display:block;font-size:12.5px;color:var(--muted);font-family:var(--sans);margin-top:3px;}
  .ld-x{border:0;background:none;font-size:26px;line-height:1;color:var(--muted);cursor:pointer;}
  .ld-mb{padding:6px 22px 18px;display:flex;flex-direction:column;gap:13px;max-height:68vh;overflow-y:auto;}
  .ld-f{display:flex;flex-direction:column;gap:5px;min-width:0;} .ld-f>span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .ld-f small{font-size:11.5px;color:var(--muted);line-height:1.4;}
  .ld-f input,.ld-f select,.ld-f textarea{font:inherit;font-size:14px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink);min-width:0;width:100%;}
  .ld-f textarea{resize:vertical;min-height:96px;line-height:1.5;}
  .ld-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;} @media(max-width:560px){.ld-g2{grid-template-columns:1fr;}}
  .ld-mf{display:flex;gap:10px;justify-content:flex-end;align-items:center;padding:14px 22px;border-top:1px solid var(--line-soft);background:#fff;flex-wrap:wrap;}
  .ld-mf .ld-sp{flex:1;font-size:12px;color:var(--muted);}
  .ld-jt{display:flex;flex-direction:column;gap:3px;background:var(--tint-peri,#eef0fa);border-radius:12px;padding:11px 13px;font-size:13px;line-height:1.5;color:var(--ink-2);} .ld-jt b{color:var(--periwinkle-deep);font-size:13.5px;} .ld-jt a{color:var(--periwinkle-deep);font-weight:800;}
  .ld-dup{display:flex;flex-direction:column;gap:5px;border-radius:12px;padding:10px 13px;background:#fbeccd;font-size:13px;color:#6f4a10;} .ld-dup.s{background:#fdecec;color:#8c1d14;} .ld-dup b{font-size:13px;} .ld-dup label{display:flex;gap:8px;align-items:center;font-weight:700;cursor:pointer;}
  .cd-fin{display:flex;gap:16px;align-items:center;background:var(--tint-green,#e3f4ec);border-radius:16px;padding:14px 18px;margin-bottom:12px;} .cd-fin .ob-done-ic{width:56px;height:56px;margin:0;flex:none;} .cd-fin b{display:block;font-family:var(--serif);font-weight:500;font-size:22px;color:var(--ink);} .cd-fin span{font-size:14px;color:var(--ink-2);}
  .cd-back{margin:10px 0 16px;font-size:13.5px;} .cd-back a{color:var(--periwinkle-deep);font-weight:800;} #cdRoot .ob-tourcta{margin-bottom:4px;}
  .ld-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 2px;} .ld-chip{font-size:12.5px;font-weight:800;color:var(--periwinkle-deep);background:var(--tint-peri,#eef0fa);border:1px solid color-mix(in srgb,var(--periwinkle-deep) 20%,transparent);border-radius:999px;padding:4px 11px;text-decoration:none;} .ld-chip:hover{background:#fff;border-color:var(--periwinkle-deep);}
  .ld-chip.me{background:#fff;color:var(--ink-2);border-style:dashed;}
  .ld-jtag{font-size:11px;font-weight:800;color:var(--periwinkle-deep);letter-spacing:.02em;}
  .ld-warn{background:#fdecec;color:#8c1d14;border-radius:12px;padding:11px 13px;font-size:13px;line-height:1.5;} .ld-warn a{color:#8c1d14;font-weight:800;}
  .ld-note{background:var(--tint-peri);border-radius:12px;padding:11px 13px;font-size:13px;line-height:1.5;color:var(--ink-2);}
  .ld-mail{background:#fff;border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.55;color:var(--ink-2);white-space:pre-wrap;}
  .ld-mail b{display:block;color:var(--ink);margin-bottom:4px;white-space:normal;}
  .ld-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%);background:var(--ink,#23231f);color:#fff;font:600 13.5px var(--sans);padding:12px 20px;border-radius:12px;z-index:1900;}
  /* terms settings */
  .ldt-req{display:flex;flex-direction:column;gap:6px;margin:12px 0;} .ldt-req label{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.45;cursor:pointer;}
  .ldt-req input,.ldt-conf input{margin-top:3px;width:16px;height:16px;flex:none;accent-color:var(--periwinkle-deep);}
  .ldt-text{width:100%;min-height:300px;font:inherit;font-size:13.5px;line-height:1.55;border:1.5px solid var(--line-soft);border-radius:12px;padding:12px 14px;resize:vertical;background:#fff;}
  .ldt-conf{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;font-weight:700;margin:12px 0;cursor:pointer;}
  .ld-tcs{display:flex;flex-direction:column;gap:12px;font-size:13.5px;line-height:1.55;color:var(--ink-2);} .ld-tc b{display:block;color:var(--ink);margin-bottom:2px;} .ld-tc div{white-space:pre-wrap;}
  .ldt-pv{border:1px solid var(--line-soft);border-radius:12px;padding:4px 14px;margin:12px 0;background:#fff;} .ldt-pv summary{cursor:pointer;font-size:13px;font-weight:700;padding:8px 0;} .ldt-pv .ld-tcs{padding:4px 0 12px;max-height:360px;overflow:auto;}
  .ldt-rq{list-style:none;margin:10px 0;padding:0;display:flex;flex-direction:column;gap:5px;font-size:13px;} .ldt-rq li{display:flex;gap:8px;} .ldt-rq i{font-style:normal;font-weight:800;width:16px;flex:none;} .ldt-rq .y i{color:var(--green-deep);} .ldt-rq .n{color:var(--muted);} .ldt-rq .n i{color:#b42318;}
  .ldt-st{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;border-radius:12px;padding:10px 13px;margin:0 0 14px;}
  .ldt-st.ok{background:var(--tint-green);color:var(--green-deep);} .ldt-st.no{background:#fbeccd;color:#6f4a10;}
  .ldt-tbl{width:100%;border-collapse:collapse;font-size:13px;} .ldt-tbl th{text-align:left;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);padding:8px 10px;border-bottom:1px solid var(--line-soft);} .ldt-tbl td{padding:9px 10px;border-bottom:1px solid var(--paper-2);}
  /* customer banner / card */
  .ld-ban{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:#fff;border:1px solid var(--line-soft);border-left:5px solid var(--periwinkle-deep);border-radius:16px;padding:14px 18px;margin:16px 0;box-shadow:0 4px 16px rgba(40,44,80,.04);}
  .ld-ban>div{flex:1;min-width:220px;} .ld-ban b{font-family:var(--serif);font-weight:500;font-size:20px;display:block;} .ld-ban span{font-size:13px;color:var(--text-soft);}
  .ld-bar{height:6px;border-radius:6px;background:var(--paper-2);overflow:hidden;margin-top:8px;max-width:360px;} .ld-bar i{display:block;height:100%;background:var(--periwinkle-deep);border-radius:6px;}
  `;
  function style(){ if(document.getElementById('ld-css')) return; const s=document.createElement('style'); s.id='ld-css'; s.textContent=css+emailCSS; (document.head||document.documentElement).appendChild(s); }
  function toast(m){ const t=document.createElement('div'); t.className='ld-toast'; t.textContent=m; document.body.appendChild(t); setTimeout(()=>t.remove(),2800); }
  function modal(title,sub,body,foot){ style(); const w=document.createElement('div'); w.className='ld-scrim';
    w.innerHTML=`<div class="ld-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="ld-mh"><h3>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h3><button class="ld-x" data-ldx aria-label="Close">×</button></div><div class="ld-mb">${body}</div>${foot?`<div class="ld-mf">${foot}</div>`:''}</div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelector('[data-ldx]').onclick=close; w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); }); return {w,close,q:s=>w.querySelector(s),qa:s=>[...w.querySelectorAll(s)]}; }
  function showTerms(){ const t=terms(); modal(DIST()+' Terms & conditions',t.version?'Version '+t.version+(t.updatedAt?' · '+fd(t.updatedAt):''):'',`<div class="ld-tcs">${termsHTML()}</div>`,''); }

  /* ---------- distributor: Organisations ---------- */
  function cellHTML(id){ const s=stage(id); if(!s) return ''; const n=checksDone(id);
    return `<span class="ld-cell"><span class="ld-pill s-${s}">${esc(stageLabel(id))}</span><small class="ld-jtag">Quick sign-up</small>${s==='signed'?`<small>${n} of ${CHECKS.length} details checked</small>`:''}</span>`; }
  function drawerHTML(c){ if(!c) return ''; const r=get(c.id); if(!r&&c.status!=='lead') return ''; if(!r) create(c.id); style();
    const R=get(c.id), s=stage(c.id), si=STAGES.findIndex(x=>x[0]===s), adm=R.admin||{}, su=R.signup, T=R.terms, ck=checks(c.id);
    const row=(ok,title,sub)=>`<div class="ld-r${ok?' ok':''}"><i>${ok?'✓':''}</i><div><b>${title}</b>${sub?`<small>${sub}</small>`:''}</div></div>`;
    return `<div class="dwr-sec" data-ldsec="${esc(c.id)}"><div class="sec-hd"><h4>Quick sign-up · ${esc(stageLabel(c.id))}</h4></div>
      <div class="ld-track">${STAGES.map((x,i)=>`<span class="${i<si||s==='active'?'done':i===si?'now':''}">${esc(x[1])}</span>`).join('')}</div>
      ${R.enquiry?`<div class="ld-enq"><b>${esc(R.source||'Enquiry')}:</b> ${esc(R.enquiry)}</div>`:''}
      <div class="ld-rows">
        ${row(true,'Lead added',esc(fd(R.createdAt))+' by '+esc(R.createdBy||''))}
        ${row(!!R.invitedAt,R.invitedAt?'Invited '+esc(adm.n||'')+' to see '+esc(R.project||'their project'):'Not invited yet',R.invitedAt?esc(fdt(R.invitedAt))+' by '+esc(R.invitedBy||'')+(R.reminders?' · reminded '+R.reminders+'×':''):'Share a project to invite them in.')}
        ${row(!!su,su?esc(su.n)+' signed up':'Not signed up yet',su?esc(fdt(su.at))+(su.title?' · '+esc(su.title):'')+(R.manage==='other'&&R.nominee?' · asked for '+esc(R.nominee.n)+' to manage the account (invited as Admin; '+esc(first(su.n))+' stays Admin too)':' · will manage the account'):'')}
        ${row(!!T,T?'Agreed your terms (version '+esc(T.version)+')':'Terms not agreed yet',T?esc(T.n)+' for '+esc(T.company)+', '+esc(fdt(T.at))+', and confirmed they’re authorised'+(!termsCurrent(c.id)?' · <b style="color:#8a5a12">new version waiting</b>':''):'They agree when they sign up.')}
        ${row(ck.every(x=>x.done),'Details checked · '+ck.filter(x=>x.done).length+' of '+ck.length,ck.map(x=>(x.done?'✓ ':'· ')+esc(x.label)+(x.rec&&x.rec.edited?' (changed)':'')).join(' &nbsp; '))}
      </div>
      <p style="font-size:12px;color:var(--muted);margin:8px 0 0">They can browse and comment straight away. Ordering opens once their details are checked.</p>
      <div class="ld-acts">${!R.invitedAt?`<button class="ld-btn" data-ldinvite="${esc(c.id)}">Share project &amp; invite</button>`:!su?`<button class="ld-btn ghost" data-ldremind="${esc(c.id)}">Send a reminder</button><button class="ld-btn ghost" data-ldinvite="${esc(c.id)}">Change invite</button>`:''}
        ${R.invitedAt?`<a class="ld-btn ghost" href="Merchsmith Customer Sign Up.html#org=${encodeURIComponent(c.id)}" title="Prototype: see what the customer sees">${su?'Customer view':'Open their invitation'}</a>`:''}
        ${su?`<a class="ld-btn ghost" href="Merchsmith Customer Onboarding.html?org=${encodeURIComponent(c.id)}${R.signup&&R.signup.email?'&u='+encodeURIComponent(R.signup.email):''}" data-ldascust="${esc(c.id)}" title="Prototype: see their setup steps">Their setup steps</a>`:''}</div>
    </div>`; }
  function refresh(root,id){ const el=root.querySelector(`[data-ldsec="${CSS.escape(id)}"]`); if(el){ const t=document.createElement('div'); t.innerHTML=drawerHTML(cust(id)); el.replaceWith(t.firstElementChild); wire(root); } if(window.MSORGTABLE&&MSORGTABLE.redraw) MSORGTABLE.redraw(); }
  function wire(root){ if(!root) return;
    root.querySelectorAll('[data-ldinvite]').forEach(b=>b.onclick=()=>invite(cust(b.dataset.ldinvite),()=>refresh(root,b.dataset.ldinvite)));
    root.querySelectorAll('[data-ldremind]').forEach(b=>b.onclick=()=>{ const id=b.dataset.ldremind, r=get(id); set(id,{reminders:(r.reminders||0)+1,lastReminder:new Date().toISOString()}); log(id,me()+' sent '+((r.admin||{}).n||'the customer')+' a reminder to sign up.'); toast('Reminder sent to '+((r.admin||{}).email||'the customer')); refresh(root,id); });
    root.querySelectorAll('[data-ldascust]').forEach(a=>a.onclick=()=>{ try{ localStorage.setItem(CUR,a.dataset.ldascust); if(window.MSID) MSID.set('customer'); }catch(e){} }); }

  // opts.from: who the invite comes from (Leads passes the lead's owner); the customer's account manager is the other choice
  function invite(c,onDone,opts){ if(!c) return; opts=opts||{}; const r=get(c.id)||create(c.id), L=people(c).filter(u=>u.status!=='deactivated'), am=amOf(c), ready=termsReady(), t=terms();
    const pick=(r.admin&&L.find(u=>u.email===r.admin.email))||mainOf(c)||{};
    // project to share: one of the customer's open projects in Projects, or a new one (named from the enquiry)
    const PL=(()=>{ try{ return (window.DPROJ?DPROJ.all():[]).filter(p=>p.customer===c.name&&!p.closed); }catch(e){ return []; } })();
    const newName=(r.invitedAt&&r.project&&!PL.some(p=>p.name===r.project)?r.project:'')||opts.project||r.project||c.name+' ideas';
    let pmode=PL.length&&(!r.project||PL.some(p=>p.name===r.project))?'existing':'new';
    const proj=pmode==='existing'?((PL.find(p=>p.name===r.project)||PL[0]).name):newName;
    const projVal=()=>{ const s0=M.q('[data-ldpsel]'), i0=M.q('[data-ldproj]'); return (pmode==='existing'?(s0?s0.value:''):(i0?i0.value.trim():''))||newName; };
    const TEAM=(D().mojoTeams||[]).flatMap(x=>x.users||[]).filter(u=>u.status!=='deactivated'), byN=n=>TEAM.find(u=>u.n===n)||(n?{n}:null);
    const FROM=[byN(r.from),byN(opts.from),am,byN(me())].filter(Boolean).filter((u,i,a)=>a.findIndex(x=>x.n===u.n)===i);
    const why=u=>[u.n===opts.from?'owns this lead':'',u.n===am.n?'account manager':'',u.n===me()?'you':''].filter(Boolean).join(', ');
    let from=FROM[0]||am, custom=!!r.msg;
    const msgDef=(u,p)=>fillT(cinv().body,tvars(c,u,from,p));
    const M=modal('Share project & invite · Quick sign-up','They choose who manages the account, agree your terms and go straight to the project. No password needed.',`
      <div class="ld-jt"><b>Quick sign-up invitation</b><span>${esc(c.name)} confirms its company details, brand, delivery and invoices later, before its first order. Want them to set everything up first? <a href="#" data-ldfull>Send a full onboarding invitation instead</a></span></div>
      <div data-ldchk></div>
      ${ready?'':(()=>{ const iss=termsIssues(), cur=window.MSSITE&&MSSITE.page('terms'), unsaved=!terms().text.trim(),
          reqIn=cur&&cur.clauses?REQ.every(([k])=>reqPresent(cur.clauses,k)):true,   // the shipped wording already covers them
          conf=iss.every(x=>x==='confirm them'||x==='add your wording'||(x==='cover Merchsmith’s required points'&&unsaved&&reqIn));
        // the wording ships complete; what's usually missing is someone saving it with the confirmation ticked
        return conf?`<div class="ld-warn"><b>Confirm your terms &amp; conditions first.</b> The wording is in place, but nobody has confirmed it yet. Customers agree to it when they sign up, so invitations are paused until it’s confirmed. <a href="${PAGES_LINK}">Review and confirm ›</a></div>`
          :`<div class="ld-warn"><b>Finish your terms &amp; conditions first.</b> Customers agree to them when they sign up, so invitations are paused until they’re ready. Still to do: ${esc(iss.join(', '))}. <a href="${PAGES_LINK}">Set up your terms ›</a></div>`; })()}
      <label class="ld-f"><span>Who will manage ${esc(c.name)}’s account?</span><select data-ldwho>${L.map(u=>`<option value="${esc(u.email)}"${u.email===pick.email?' selected':''}>${esc(u.n)} · ${esc(u.title||u.role||'')}</option>`).join('')}</select><small>They become the Admin. If it should be someone else, they can say so when they sign up.</small></label>
      <div class="ld-f"><span>Project to share</span><div class="ld-seg" role="group" aria-label="Project to share">${[['existing','An existing project'],['new','A new project']].map(([k,t])=>`<button type="button" data-ldpm="${k}" class="${pmode===k?'on':''}" aria-pressed="${pmode===k}">${t}</button>`).join('')}</div><div data-ldpb></div></div>
      <label class="ld-f"><span>Your message</span><textarea data-ldmsg rows="7">${esc(r.msg||msgDef(pick,proj))}</textarea></label>
      <label class="ld-f"><span>Send from</span><select data-ldfrom>${FROM.map(u=>`<option value="${esc(u.n)}"${u.n===from.n?' selected':''}>${esc(u.n)}${why(u)?' · '+esc(why(u)):''}</option>`).join('')}</select><small${am.n===from.n?' hidden':''}>${esc(am.n)} stays their account manager.</small></label>
      <div class="ld-iep"><span>What they’ll get</span><div data-ldprev></div></div>
      <div class="ld-note">The email comes from <b data-ldfromn>${esc(from.n)}</b> at ${esc(DIST())}. Each button signs them in (no password), works once and expires after ${EXP_DAYS} days. ${ready?'On the next page they check their details and agree to your Terms & conditions (version '+t.version+').':''}</div>`,
      `<span class="ld-sp">${ready?'':'Paused until your terms are set up'}</span><button class="ld-btn ghost" data-ldx2>Cancel</button><button class="ld-btn" data-ldsend${ready?'':' disabled'}>${r.invitedAt?'Send again':'Send invitation'}</button>`);
    M.q('[data-ldx2]').onclick=M.close;
    let newTyped=newName;
    const pdraw=()=>{ M.qa('[data-ldpm]').forEach(b=>{ b.classList.toggle('on',b.dataset.ldpm===pmode); b.setAttribute('aria-pressed',b.dataset.ldpm===pmode); });
      M.q('[data-ldpb]').innerHTML=pmode==='existing'?(PL.length?`<select data-ldpsel aria-label="Project">${PL.map(p=>`<option${p.name===proj?' selected':''}>${esc(p.name)}</option>`).join('')}</select><small>Projects set up for ${esc(c.name)} in Projects.</small>`:`<small class="ld-none">${esc(c.name)} has no projects yet. Start a new one instead.</small>`)
        :`<input data-ldproj value="${esc(newTyped)}" aria-label="New project name"><small>Created in Projects when the invitation is sent. Add product ideas to it for them to see.</small>`;
      const sb=M.q('[data-ldsend]'); if(sb) sb.disabled=!ready||(pmode==='existing'&&!PL.length);
      const i0=M.q('[data-ldproj]'); if(i0) i0.oninput=()=>{ newTyped=i0.value; re(); }; const s0=M.q('[data-ldpsel]'); if(s0) s0.onchange=re; };
    M.qa('[data-ldpm]').forEach(b=>b.onclick=()=>{ pmode=b.dataset.ldpm; pdraw(); re(); });
    // the message follows the person, project and sender until you edit it yourself
    const prev=()=>{ const b=M.q('[data-ldprev]'); if(!b) return; const u=L.find(x=>x.email===M.q('[data-ldwho]').value)||{}; b.innerHTML=emailHTML(c,{u,from,msg:M.q('[data-ldmsg]').value,project:projVal()}); };
    const re=()=>{ if(!custom){ const u=L.find(x=>x.email===M.q('[data-ldwho]').value)||{}; M.q('[data-ldmsg]').value=msgDef(u,projVal()); } prev(); };
    M.q('[data-ldmsg]').oninput=()=>{ custom=true; prev(); };
    // safety checks: is this company already one of yours, and is this person already one of your customers' users? (only this distributor's environment: the same email can have a separate login at another distributor)
    let dupOk=false; const chk=()=>{ const box=M.q('[data-ldchk]'); if(!box||!window.MSCUSTADD||!MSCUSTADD.check) return true; const u=L.find(x=>x.email===M.q('[data-ldwho]').value)||{};
      const R0=MSCUSTADD.check({name:c.name,domain:c.website||c.domain,companyNo:c.companyNo,selfId:c.id,emails:u.email?[u.email]:[]}), ex=R0.orgs.filter(m=>m.level==='exact'), bl=R0.people.filter(p=>p.level==='block'||p.level==='exact');
      box.innerHTML=(R0.orgs.length?`<div class="ld-dup${ex.length?' s':''}"><b>${ex.length?'This company may already be one of your customers':'Similar customer'+(R0.orgs.length>1?'s':'')+' found'}</b>${R0.orgs.slice(0,3).map(m=>`<span>${esc(m.c.name)} · ${esc(m.why)}</span>`).join('')}${ex.length?`<label><input type="checkbox" data-lddupok${dupOk?' checked':''}> It’s a different company, carry on</label>`:''}</div>`:'')
        +(bl.length?`<div class="ld-dup s"><b>${esc(u.email)}</b><span>${esc(bl[0].text)}.</span></div>`:R0.people.length?`<div class="ld-dup"><span>${esc(R0.people[0].text)}</span></div>`:'');
      const d=box.querySelector('[data-lddupok]'); if(d) d.onchange=()=>{ dupOk=d.checked; chk(); };
      const ok=!(ex.length&&!dupOk)&&!bl.length; const sb=M.q('[data-ldsend]'); if(sb&&ready&&!(pmode==='existing'&&!PL.length)) sb.disabled=!ok; return ok; };
    M.q('[data-ldwho]').onchange=()=>{ re(); chk(); }; pdraw(); chk(); prev();
    const fl=M.q('[data-ldfull]'); if(fl) fl.onclick=e=>{ e.preventDefault(); M.close(); if(window.MSCUSTADD&&MSCUSTADD.open) MSCUSTADD.open(c.id,{join:'full'}); };
    M.q('[data-ldfrom]').onchange=()=>{ from=FROM.find(u=>u.n===M.q('[data-ldfrom]').value)||from; M.q('[data-ldfromn]').textContent=from.n; const sm=M.q('[data-ldfrom]').parentNode.querySelector('small'); if(sm) sm.hidden=from.n===am.n; re(); };
    M.q('[data-ldsend]').onclick=()=>{ if(!termsReady()||!projVal()||!chk()) return; const u=L.find(x=>x.email===M.q('[data-ldwho]').value); if(!u) return;
      L.forEach(x=>{ x.main=x===u; }); u.role='Admin'; u.status='invited'; u.last='Invited'; c.status='invited';
      saveCust(c);
      set(c.id,{invitedAt:new Date().toISOString(),invitedBy:me(),admin:{n:u.n,email:u.email,title:u.title||''},project:projVal(),msg:M.q('[data-ldmsg]').value,from:from.n});
      try{ if(window.DPROJ&&DPROJ.create){ const pid=DPROJ.create({customer:c.name,client:u.n,name:projVal(),am:from.n});
        // the invited person can see the (draft) project; drafts stay quiet, so the invite email is the only message
        if(pid&&window.MSPSTATE) MSPSTATE.add(pid,[{n:u.n,org:'cust',title:'Invited'}],'dist'); } }catch(e){}
      log(c.id,me()+' shared '+(projVal())+' and invited '+u.n+' to sign up.');
      M.close(); toast('Invitation sent to '+u.email); onDone&&onDone(); }; }

  /* the extra block shown above the clauses when editing Pages › Terms & conditions */
  function pageEditorBlock(P){ style(); const t=terms(), ok=termsReady(), on=k=>P&&P.clauses?reqPresent(P.clauses,k):!!t.clauses[k], iss=termsIssues().filter(x=>x!=='confirm them').map(x=>x==='add your wording'&&!pageTerms()?'save the wording below':x);
    return `<div class="pgsec" data-ldtblock><div class="pgsec-h"><span>Customer sign-up</span><span class="sp"></span><span style="font-size:12px;font-weight:700;color:${ok?'var(--green-deep)':'#8a5a00'}">${ok?'Live · version '+t.version:'Not live'}</span></div>
      <p class="lede" style="margin:0 0 8px">New customers read this page and agree to it for their company when they sign up. The date, version and person are recorded on their account in Organisations. Saving changed wording creates a new version; once you confirm it below, customers are asked to agree again.</p>
      <b style="font-size:13px">Merchsmith’s required points</b>
      <p class="ldt-rqn">Ticking a point adds its wording to your “${esc(CLAUSE_H)}” clause; unticking takes it out. You can still edit the wording in the clause below.</p>
      <div class="ldt-req">${REQ.map(([k,l])=>`<label><input type="checkbox" data-ldreq="${k}"${on(k)?' checked':''}><span>${esc(l)}</span></label>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" style="padding:6px 12px;font-size:12.5px" data-ldsample>Use sample terms (prototype)</button></div>
      <div class="ldt-cbox ${ok?'ok':''}"><div class="ldt-cst">${ok?`<b>Live for sign-up.</b> Version ${esc(t.version)}, confirmed ${esc(fd(t.confirmedAt))} by ${esc(t.confirmedBy)}.`:`<b>Not live yet.</b> Customer invitations are paused until you ${esc((iss.length?iss.concat('confirm below'):['confirm below']).join(', ').replace(/, ([^,]*)$/,' and $1'))}.`}</div>
        <label class="ldt-conf"><input type="checkbox" data-ldconf${ok?' checked':''}><span>I confirm our terms include every required point above, and I’m authorised to publish them for ${esc(DIST())}. <small>Applied when you save. Changing the wording unticks this.</small></span></label>
        ${(t.log||[]).length?`<p class="ldt-ver">Versions: ${t.log.slice(0,8).map(x=>'v'+esc(x.v)+' '+esc(fd(x.at))+(x.by?' ('+esc(x.by)+')':'')).join(' · ')}</p>`:''}</div></div>`; }
  function readEditorReq(root){ const cl={}; root.querySelectorAll('[data-ldreq]').forEach(c=>cl[c.dataset.ldreq]=c.checked); return cl; }

  /* ---------- the invitation email (Dec 2026): the email asks "Will you manage the account?" with two buttons.
     Each button is a private sign-in link: single use, expires 7 days after sending, and proves they own the email address,
     so the sign-up page needs no email or password. Opening the link never signs them up by itself (company mail scanners
     open links automatically): they still press the button on the page. live=true → real links (sign-up page), else inert (preview). */
  const EXP_DAYS=7;
  // wording from Settings › Emails › Customer invitation (project shared) (emails.js 'cinvite'): Merchsmith default ← platform override ← distributor's own
  const CINV={subject:'{{sender.first}} has shared {{project.name}} with you',body:'Hi {{recipient.first}},\n\nThanks for getting in touch. I’ve put together some ideas for {{project.name}} so you can see what we’d suggest. Have a look, leave comments on anything you like, and we can take it from there.\n\n{{sender.first}}',ask:'Will you manage {{recipient.org}}’s account with {{sender.org}}?',cta:'Yes, that’s me',cta2:'Someone else should'};
  function cinv(){ const T=(J('ms-email-v1',{})||{}).tpl||{}, x=Object.assign({},CINV); [(T.merchsmith||{}).cinvite,(T.mojo||{}).cinvite].forEach(o=>{ if(o) Object.keys(CINV).forEach(k=>{ if(o[k]) x[k]=o[k]; }); }); return x; }
  const fillT=(str,v)=>String(str||'').replace(/\{\{\s*([\w.]+)\s*\}\}/g,(m,k)=>v[k]!=null?v[k]:m);
  const tvars=(c,u,from,project)=>({'recipient.first':first(u&&u.n)||'there','recipient.name':(u&&u.n)||'','recipient.org':c?c.name:'','sender.first':first(from&&from.n),'sender.name':(from&&from.n)||'','sender.org':DIST(),'project.name':project||'your project'});
  function emailHTML(c,o){ o=o||{}; const u=o.u||{}, from=o.from||{}, live=!!o.live, C=(c.brand&&c.brand.colours)||{}, sent=o.sentAt?new Date(o.sentAt):new Date(), exp=new Date(+sent+EXP_DAYS*864e5);
    const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('');
    const T=cinv(), V=tvars(c,u,from,o.project);
    const href=mg=>`Merchsmith Customer Sign Up.html#org=${encodeURIComponent(c.id)}&via=email&mg=${mg}`;
    const btn=(mg,t,cls)=>live?`<a class="ie-b ${cls}" href="${href(mg)}" data-iemg="${mg}">${t}</a>`:`<span class="ie-b ${cls}">${t}</span>`;
    return `<div class="ie">
      <div class="ie-hd"><div class="ie-row"><span>From</span><b>${esc(from.n||'')} · ${esc(DIST())}</b></div><div class="ie-row"><span>To</span><b>${esc(u.n||'')}${u.email?' &lt;'+esc(u.email)+'&gt;':''}</b></div><div class="ie-row"><span>Subject</span><b>${esc(fillT(T.subject,V))}</b></div></div>
      <div class="ie-body">
        <div class="ie-brand"><span class="ie-dist">${esc(DIST())}</span>${c.brand&&(c.brand.logoFull||c.brand.logoSq)?`<span class="ie-x">×</span><img src="${esc(c.brand.logoFull||c.brand.logoSq)}" alt="${esc(c.name)}">`:''}</div>
        <p class="ie-msg">${esc(o.msg||'').replace(/\n/g,'<br>')}</p>
        <div class="ie-proj" style="--c1:${esc(C.primary||'var(--periwinkle-deep)')}"><small>Your project</small><b>${esc(o.project||'Your project')}</b><span>Product ideas picked for ${esc(c.name)}. Have a look, comment on anything you like.</span></div>
        <div class="ie-ask"><b>${esc(fillT(T.ask,V))}</b><span>Either way, you’ll go straight to the project.</span>
          <div class="ie-btns">${btn('me',esc(T.cta),'pri')}${btn('other',esc(T.cta2),'sec')}</div></div>
        <div class="ie-am"><span class="ie-av">${esc(ini(from.n))}</span><div><b>${esc(from.n||'')}</b><small>${esc(from.title||'Account Manager')} · ${esc(DIST())}</small></div></div>
      </div></div>`; }
  const emailCSS=`.ie{border:1px solid var(--line-soft,#e4e7ec);border-radius:16px;overflow:hidden;background:#fff;font-size:14px;}
    .ie-hd{background:var(--paper,#f6f5f1);padding:10px 16px;display:flex;flex-direction:column;gap:3px;border-bottom:1px solid var(--line-soft,#e4e7ec);}
    .ie-row{display:grid;grid-template-columns:64px 1fr;gap:8px;font-size:12.5px;} .ie-row span{color:var(--muted);} .ie-row b{font-weight:700;color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .ie-body{padding:22px 24px;display:flex;flex-direction:column;gap:16px;max-width:560px;margin:0 auto;}
    .ie-brand{display:flex;align-items:center;gap:10px;font-family:var(--serif);font-size:20px;} .ie-dist{color:var(--periwinkle-deep);} .ie-x{color:var(--muted);font-size:15px;} .ie-brand img{height:26px;width:auto;display:block;}
    .ie-msg{margin:0;line-height:1.6;color:var(--ink-2,#3d3d45);}
    .ie-proj{border:1px solid var(--line-soft,#e4e7ec);border-top:5px solid var(--c1);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;}
    .ie-proj small{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);} .ie-proj b{font-family:var(--serif);font-weight:500;font-size:20px;} .ie-proj span{font-size:13px;color:var(--text-soft);}
    .ie-ask{background:var(--paper,#f6f5f1);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:4px;text-align:center;} .ie-ask b{font-size:15px;} .ie-ask>span{font-size:12.5px;color:var(--muted);}
    .ie-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px;}
    .ie-b{display:inline-block;text-decoration:none;font-weight:800;font-size:14px;border-radius:10px;padding:11px 18px;} .ie-b.pri{background:var(--periwinkle-deep);color:#fff;} .ie-b.sec{background:#fff;color:var(--periwinkle-deep);border:1.5px solid var(--periwinkle-deep);}
    a.ie-b:hover{filter:brightness(1.08);}
    .ie-am{display:flex;align-items:center;gap:10px;} .ie-av{width:36px;height:36px;border-radius:50%;background:var(--periwinkle);color:#fff;display:grid;place-items:center;font-weight:800;font-size:12.5px;} .ie-am b{display:block;font-size:13.5px;} .ie-am small{font-size:12px;color:var(--muted);}
    .ie-foot{margin:0;font-size:11.5px;line-height:1.55;color:var(--muted);border-top:1px solid var(--line-soft,#e4e7ec);padding-top:12px;}
    .ld-iep{display:flex;flex-direction:column;gap:6px;} .ld-iep>span{font-size:12.5px;font-weight:800;} .ld-iep .ie{transform-origin:top left;}`;

  /* ---------- customer: light sign-up ---------- */
  const orgFromHash=()=>{ const m=location.hash.match(/[#&]org=([^&]+)/); return m?decodeURIComponent(m[1]):''; };
  function pickLead(){ const h=orgFromHash(); if(h&&get(h)) return h; const cur=localStorage.getItem(CUR); if(cur&&get(cur)) return cur;
    const L=Object.entries(db()).filter(([id])=>cust(id)).sort((a,b)=>new Date(b[1].invitedAt||0)-new Date(a[1].invitedAt||0)); return L.length?L[0][0]:''; }
  // Dec 2026: two steps. 1) the invitation email (no #via=email): what they receive, with the two buttons.
  // 2) the button's link (#via=email&mg=me|other): signed in, email confirmed, so no email or password fields; they check
  //    their name and job title, confirm who manages the account and agree the terms, then press Continue (never on page load).
  let suHash=false;
  function signupPage(el){ style(); seedDemo(); if(!suHash){ suHash=true; window.addEventListener('hashchange',()=>{ signupPage(el); window.scrollTo(0,0); }); }
    const id=pickLead(), c=cust(id), r=get(id);
    if(!c||!r){ el.innerHTML='<div class="su-card"><h1>This invitation isn’t valid</h1><p class="su-lede">Ask whoever invited you to send a new one.</p></div>'; return; }
    const adm=r.admin||{}, u=people(c).find(x=>x.email===adm.email)||mainOf(c)||{}, am=amOf(c), t=terms(), ok=termsReady();
    const H=new URLSearchParams(location.hash.slice(1)), via=H.get('via')==='email', mg0=H.get('mg')==='other'?'other':'me';
    const TEAM=(D().mojoTeams||[]).flatMap(x=>x.users||[]), from=TEAM.find(x=>x.n===r.from)||(r.from&&r.from!==am.n?{n:r.from}:am);
    if(r.signup&&termsCurrent(id)){ el.innerHTML=`<div class="su-card"><h1>You’ve already signed up</h1><p class="su-lede">Welcome back, ${esc(first(r.signup.n))}. This link has been used, so next time sign in with Microsoft or Google, or with a code we email you.</p><a class="su-btn" href="${PROJ_PAGE}" data-sugo>Open ${esc(r.project||'your project')}</a></div>`; el.querySelector('[data-sugo]').onclick=()=>enter(id); return; }
    const sent=r.invitedAt?new Date(r.invitedAt):new Date(), expired=Date.now()>+sent+EXP_DAYS*864e5;
    if(!via){ el.innerHTML=`<p class="su-proto">Prototype: the invitation email ${esc(u.n||'they')} receive${u.n?'s':''}. Press a button to follow the link.</p>${emailHTML(c,{u,from,msg:r.msg||('Hi '+first(u.n)+', I’ve put together some ideas for you.'),project:r.project,sentAt:r.invitedAt,live:true})}`; return; }
    if(expired){ el.innerHTML=`<div class="su-card"><h1>This link has expired</h1><p class="su-lede">Sign-in links work for ${EXP_DAYS} days. We can email a new one to ${esc(u.email||'you')}.</p><button class="su-btn" data-sunew>Email me a new link</button></div>`;
      el.querySelector('[data-sunew]').onclick=()=>{ set(id,{invitedAt:new Date().toISOString()}); log(id,(u.n||'They')+' asked for a new sign-up link.'); location.hash='org='+encodeURIComponent(id); }; return; }
    const C=(c.brand&&c.brand.colours)||{};
    el.innerHTML=`<div class="su-top"><span class="su-dist">${esc(DIST())}</span><span class="su-x">×</span><span class="su-cust">${c.brand&&(c.brand.logoFull||c.brand.logoSq)?`<img src="${esc(c.brand.logoFull||c.brand.logoSq)}" alt="${esc(c.name)}">`:esc(c.name)}</span></div>
      <div class="su-grid">
        <section class="su-side">
          <div class="su-am"><span class="su-av">${esc((from.n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</span><div><b>${esc(from.n)}</b><small>${esc(from.title||'Account Manager')} · ${esc(DIST())}</small></div></div>
          <p class="su-msg">${esc(r.msg||('Hi '+first(u.n)+', I’ve put together some ideas for you.')).replace(/\n/g,'<br>')}</p>
          <div class="su-proj" style="--c1:${esc(C.primary||'var(--periwinkle-deep)')}"><small>Your project</small><b>${esc(r.project||'Your project')}</b><span>Product ideas picked for ${esc(c.name)}. Open it straight after this step.</span></div>
        </section>
        <section class="su-card">
          <h1>Nearly there</h1>
          <div class="su-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Signed in as <b>${esc(u.email||'')}</b><small>Email confirmed by your link. No password needed.</small></span></div>
          <p class="su-lede" style="margin:0">Check your details and agree to the terms for ${esc(c.name)}.</p>
          <div class="ld-g2"><label class="ld-f"><span>First name</span><input data-sufn value="${esc(u.firstName||first(u.n))}" autocomplete="given-name"></label><label class="ld-f"><span>Last name</span><input data-suln value="${esc(u.lastName||String(u.n||'').split(/\s+/).slice(1).join(' '))}" autocomplete="family-name"></label></div>
          <label class="ld-f"><span>Job title</span><input data-suti value="${esc(u.title&&u.title!=='Admin'?u.title:'')}" autocomplete="organization-title"></label>
          <fieldset class="su-q"><legend>Will you manage the ${esc(DIST())} account for ${esc(c.name)}?</legend>
            <label><input type="radio" name="sumg" value="me"${mg0==='me'?' checked':''}> <span>Yes, that’s me<small>You’ll be the Admin: you can add your team and change your company’s details.</small></span></label>
            <label><input type="radio" name="sumg" value="other"${mg0==='other'?' checked':''}> <span>Someone else should<small>We’ll invite them as an Admin. You stay an Admin too, so the account always has someone who can manage it. They can change your role once they’ve joined.</small></span></label>
            <div class="ld-g2" data-sunom${mg0==='other'?'':' hidden'}><label class="ld-f"><span>Their name</span><input data-sunn></label><label class="ld-f"><span>Their work email</span><input data-sune type="email" placeholder="name@${esc(c.domain||'company.com')}"></label></div>
          </fieldset>
          ${ok?`<label class="su-terms"><input type="checkbox" data-suterms><span>I agree to ${esc(DIST())}’s <a href="#" data-suread>Terms & conditions</a> on behalf of ${esc(c.name)}, and I’m authorised to do so.</span></label>`
            :`<div class="ld-warn">${esc(DIST())} hasn’t published its terms yet, so sign-up isn’t open. (Prototype: add them in Settings › Pages › Terms &amp; conditions.)</div>`}
          <p class="su-err" data-suerr></p>
          <button class="su-btn" data-sugo${ok?'':' disabled'}>Continue to your project</button>
          <p class="su-small">Next time, sign in with Microsoft or Google, or with a one-time code we email you. You can set a password in your profile if you’d rather. ${esc(DIST())} uses Merchsmith to run its ordering platform; your details are handled under ${esc(DIST())}’s privacy notice.</p>
        </section>
      </div>`;
    const q=s=>el.querySelector(s);
    el.querySelectorAll('input[name="sumg"]').forEach(x=>x.onchange=()=>{ q('[data-sunom]').hidden=el.querySelector('input[name="sumg"]:checked').value!=='other'; });
    const rd=q('[data-suread]'); if(rd) rd.onclick=e=>{ e.preventDefault(); showTerms(); };
    q('[data-sugo]').onclick=()=>{ const err=q('[data-suerr]'), fn=q('[data-sufn]').value.trim(), ln=q('[data-suln]').value.trim(), ti=q('[data-suti]').value.trim(), mg=el.querySelector('input[name="sumg"]:checked').value;
      if(!fn||!ln) return err.textContent='Please add your first and last name.'; if(!ti) return err.textContent='Please add your job title.';
      let nom=null; if(mg==='other'){ const nn=q('[data-sunn]').value.trim(), ne=q('[data-sune]').value.trim(); if(!nn||!EMAIL.test(ne)) return err.textContent='Add the name and work email of the person who should manage the account.';
        if(ne.toLowerCase()===String(u.email||'').toLowerCase()) return err.textContent='That’s your own email. Choose “Yes, that’s me” instead.'; nom={n:nn,email:ne}; }
      if(!q('[data-suterms]')||!q('[data-suterms]').checked) return err.textContent='Please agree to the Terms & conditions to continue.';
      const n=fn+' '+ln, now=new Date().toISOString();
      Object.assign(u,{n,firstName:fn,lastName:ln,title:ti,status:'active',last:'Just now'});
      if(nom){ u.main=false; /* the person signing up stays Admin; the nominee joins as a second Admin and main contact */ const t0=(c.teams||[])[0]||(c.teams=[{name:'Team',users:[]}])[0]; const s=nom.n.split(/\s+/);
        t0.users.push({n:nom.n,firstName:s[0],lastName:s.slice(1).join(' '),pref:'',email:nom.email,role:'Admin',title:'',tel:'',last:'Invited',status:'invited',main:true}); }
      c.status='onboarding'; saveCust(c);
      set(id,{signup:{at:now,n,title:ti,email:u.email,via:'email-link',emailVerified:true},manage:nom?'other':'me',nominee:nom,terms:{version:t.version,at:now,n,email:u.email,company:c.name,authorised:true}});
      log(id,n+' signed up from the invitation link (email confirmed) and agreed to the Terms & conditions (version '+t.version+') on behalf of '+c.name+'.'+(nom?' Asked for '+nom.n+' to manage the account.':''));
      try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'cust_new',title:n+' from '+c.name+' signed up',body:'Agreed to your terms and opened '+(r.project||'their project')+'.'+(nom?' They’ve asked for '+nom.n+' to manage the account.':''),href:'Merchsmith Organisations.html'}); }catch(e){}
      enter(id); try{ localStorage.setItem('ms-cust-user',n); }catch(e){} location.href=PROJ_PAGE; }; }
  function enter(id){ try{ localStorage.setItem(CUR,id); localStorage.setItem('ms-cust-current',id); localStorage.setItem('ms-cust-onboard-latest',id); if(window.MSID) MSID.set('customer'); }catch(e){} }

  /* ---------- customer: Check your details ---------- */
  function addrText(a){ if(!a) return ''; if(window.MSADDR&&MSADDR.text) try{ return MSADDR.text(a); }catch(e){} return [a.addr1,a.addr2,a.city,a.county,a.postcode].filter(Boolean).join(', '); }
  function detailsPage(el){ style(); seedDemo(); const id=pickLead(), c=cust(id), r=get(id);
    if(!c||!r){ el.innerHTML='<div class="card"><h2>Nothing to check</h2><p>This page is for new customers who have been invited by their distributor.</p></div>'; return; }
    let open=null, prevN=null; const t=terms();
    const who=()=>(r.signup&&r.signup.n)||me();
    const tag=k=>{ const x=(get(id).checks||{})[k]; return x?`<span class="ld-pill s-details">${x.edited?'Changed':'Confirmed'} · ${esc(first(x.by))} · ${esc(fd(x.at))}</span>`:`<span class="ld-pill">Filled in by ${esc(DIST())}</span>`; };
    const kv=rows=>`<div class="cd-kv">${rows.map(([k,v])=>`<span>${esc(k)}</span><b>${v||'<em>Not given</em>'}</b>`).join('')}</div>`;
    const inp=(k,l,v,o)=>`<label class="ld-f"><span>${esc(l)}</span><input data-cdf="${k}" value="${esc(v||'')}"${o&&o.type?` type="${o.type}"`:''}${o&&o.ph?` placeholder="${esc(o.ph)}"`:''}></label>`;
    const VIEW={
      company:()=>kv([['Company name',esc(c.name)],['Company number',esc(c.companyNo||'')],['Website',esc(c.website||c.domain||'')],['Billing address',esc(addrText(c))]]),
      brand:()=>{ const b=c.brand||{}, C=b.colours||{}; return `<div class="cd-brand">${b.logoFull||b.logoSq?`<img src="${esc(b.logoFull||b.logoSq)}" alt="">`:'<span class="cd-nologo">No logo yet</span>'}<div class="cd-sw">${[['primary','Primary'],['secondary','Secondary'],['accent','Accent'],['ink','Text']].map(([k,l])=>`<span><i style="background:${esc(C[k]||'#ddd')}"></i>${l}<small>${esc((C[k]||'').toUpperCase())}</small></span>`).join('')}</div></div>`; },
      delivery:()=>`<div class="cd-list">${(c.addresses||[]).map(a=>`<div><b>${esc(a.title||'Delivery address')}${a.isDefault?' <span class="ld-pill s-invited">Default</span>':''}</b><span>${esc(addrText(a))}</span></div>`).join('')||'<em>None yet</em>'}</div>`,
      billing:()=>kv([['Billing contact',esc(c.billingContact||'')],['Invoice email',esc(c.billingEmail||'')],['PO number on orders',esc(c.poRequired==='yes'?'Required':c.poRequired==='no'?'Not needed':'Not set')],['Notes for invoices',esc(c.invoiceNotes||'')]]),
      team:()=>{ const L=people(c), adm=L.filter(u=>/admin/i.test(u.role||'')&&u.status!=='deactivated');
        return `<div class="cd-list">${L.map(u=>`<div><b>${esc(u.n)}</b><span>${esc([u.title,u.role].filter(Boolean).join(' · '))} · ${esc(u.status==='active'?'Signed up':u.status==='invited'?'Invited':'Not invited')}</span></div>`).join('')}</div>
          ${adm.length<2?`<p class="cd-tip"><b>Add a second Admin.</b> If ${adm[0]?esc(first(adm[0].n)):'your Admin'} is away or leaves, someone else can still manage your account.</p>`:''}`; }
    };
    const EDIT={
      company:()=>`<div class="ld-g2">${inp('name','Company name',c.name)}${inp('companyNo','Company number',c.companyNo)}</div>${inp('website','Website',c.website||c.domain)}
        <div class="ld-g2">${inp('addr1','Address line 1',c.addr1)}${inp('addr2','Address line 2',c.addr2)}</div><div class="ld-g2">${inp('city','Town or city',c.city)}${inp('postcode','Postcode',c.postcode)}</div>`,
      brand:()=>{ const C=(c.brand||{}).colours||{}; return `<label class="ld-f"><span>Logo</span><input type="file" accept="image/*" data-cdlogo><small>PNG or SVG with a transparent background works best.</small></label>
        <div class="cd-cols">${[['primary','Primary'],['secondary','Secondary'],['accent','Accent'],['ink','Text']].map(([k,l])=>`<label class="ld-f"><span>${l}</span><input type="color" data-cdcol="${k}" value="${esc(C[k]||'#4E5BA6')}"></label>`).join('')}</div>`; },
      delivery:()=>`${(c.addresses||[]).map((a,i)=>`<div class="cd-addr" data-cdaddr="${i}"><div class="ld-g2">${inp('title','Name',a.title)}${inp('addr1','Address line 1',a.addr1)}</div><div class="ld-g2">${inp('city','Town or city',a.city)}${inp('postcode','Postcode',a.postcode)}</div></div>`).join('')}
        <button class="ld-btn ghost" data-cdaddnew type="button">+ Add another address</button>`,
      billing:()=>`<div class="ld-g2">${inp('billingContact','Billing contact',c.billingContact,{ph:'e.g. Accounts team'})}${inp('billingEmail','Invoice email',c.billingEmail,{type:'email',ph:'accounts@'+(c.domain||'company.com')})}</div>
        <label class="ld-f"><span>PO number on orders</span><select data-cdf="poRequired"><option value="no"${c.poRequired==='no'?' selected':''}>Not needed</option><option value="yes"${c.poRequired==='yes'?' selected':''}>Required</option></select></label>${inp('invoiceNotes','Notes for invoices',c.invoiceNotes,{ph:'Optional'})}`,
      team:()=>`<p style="margin:0;font-size:13px;color:var(--ink-2)">Invite the people who’ll order, approve proofs or keep an eye on projects. They get an email to sign up.</p>
        <div class="cd-new"><div class="ld-g2">${inp('tfn','First name','')}${inp('tln','Last name','')}</div><div class="ld-g2">${inp('tem','Work email','',{type:'email',ph:'name@'+(c.domain||'company.com')})}<label class="ld-f"><span>Role</span><select data-cdf="trole">${ROLES.map(([k,d])=>`<option value="${k}"${k===(people(c).filter(u=>/admin/i.test(u.role||'')).length<2?'Admin':'Buyer')?' selected':''}>${k} · ${esc(d)}</option>`).join('')}</select></label></div>
        <button class="ld-btn ghost" type="button" data-cdinv>Invite</button><span class="cd-ok" data-cdinvok></span></div>`
    };
    const done=()=>checksDone(id), all=CHECKS.length;
    const draw=()=>{ const R=get(id), n=done(), needTerms=t.version&&termsReady()&&R.terms&&R.terms.version<t.version;
      el.innerHTML=`<div class="cd-head"><div><h1>Check your details</h1><p>${esc(DIST())} has filled in what they know about ${esc(c.name)}. Check each section is right, or change it. You can do this any time; it needs doing before your first order.</p></div>
        <div class="cd-prog"><b>${n} of ${all}</b><span>sections checked</span><div class="ld-bar"><i style="width:${Math.round(n/all*100)}%"></i></div></div></div>
        ${needTerms?`<div class="ld-warn" style="margin-bottom:14px"><b>${esc(DIST())} has updated its Terms & conditions (version ${t.version}).</b> <a href="#" data-cdread>Read them</a>. <label style="display:inline-flex;gap:8px;align-items:center;margin-left:6px"><input type="checkbox" data-cdagree> I agree on behalf of ${esc(c.name)}, and I’m authorised to</label> <button class="ld-btn" data-cdagreego style="margin-left:6px">Agree</button></div>`:''}
        ${n===all?(window.MSOBX?`<div class="cd-fin">${MSOBX.DONE_IC}<div><b>All checked. ${esc(c.name)} is ready to order.</b><span>Thanks, ${esc(first(who()))}. Everything ${esc(DIST())} filled in is confirmed.</span></div></div>${MSOBX.tourCTA('your dashboard, store, brand assets, projects, orders, chat and invoices',c.name)}<p class="cd-back"><a href="${PROJ_PAGE}">Back to ${esc(R.project||'your project')} ›</a></p>`
          :`<div class="cd-done"><b>All checked.</b> You’re ready to order. <a href="${PROJ_PAGE}">Back to ${esc(R.project||'your project')} ›</a></div>`):''}
        <div class="cd-cards">${CHECKS.map(([k,l])=>`<section class="cd-card${open===k?' open':''}" data-cdcard="${k}"><div class="cd-ch"><h2>${esc(l)}</h2>${tag(k)}</div>
          <div class="cd-body">${open===k?EDIT[k]():VIEW[k]()}</div>
          <div class="cd-acts">${open===k?`<button class="ld-btn ghost" data-cdcancel>Cancel</button><button class="ld-btn" data-cdsave="${k}">${k==='team'?'Done':'Save and confirm'}</button>`
            :`<button class="ld-btn" data-cdok="${k}">${(R.checks||{})[k]?'Confirmed ✓':'Looks right'}</button><button class="ld-btn ghost" data-cdedit="${k}">${k==='team'?'Add people':'Edit'}</button>`}</div></section>`).join('')}</div>`;
      const q=s=>el.querySelector(s);
      if(window.MSOBX&&n===all){ MSOBX.wireTour(el,'customer',c.id,c.name,who()); if(prevN!==null&&prevN<all){ const cs=getComputedStyle(document.documentElement), g=(v,d)=>(cs.getPropertyValue(v)||'').trim()||d; MSOBX.confetti([g('--periwinkle-deep','#5860A6'),g('--flare','#FF6A4D'),g('--periwinkle','#8b8fe0'),'#ffd166','#7ef0b0']); } } prevN=n;
      el.querySelectorAll('[data-cdok]').forEach(b=>b.onclick=()=>{ if(b.dataset.cdok==='company'&&!(c.addr1&&c.city&&c.postcode)){ open='company'; draw(); return toast('Please add your billing address'); } mark(b.dataset.cdok,false); });
      el.querySelectorAll('[data-cdedit]').forEach(b=>b.onclick=()=>{ open=b.dataset.cdedit; draw(); const f=el.querySelector('.cd-card.open input,.cd-card.open select'); if(f) f.focus(); });
      el.querySelectorAll('[data-cdcancel]').forEach(b=>b.onclick=()=>{ open=null; draw(); });
      const sv=q('[data-cdsave]'); if(sv) sv.onclick=()=>saveEdit(sv.dataset.cdsave);
      const an=q('[data-cdaddnew]'); if(an) an.onclick=()=>{ (c.addresses=c.addresses||[]).push({id:'a'+Date.now(),title:'Delivery address '+(c.addresses.length+1),addr1:'',city:'',postcode:'',country:'United Kingdom'}); draw(); };
      const lg=q('[data-cdlogo]'); if(lg) lg.onchange=()=>{ const f=lg.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ c.brand=c.brand||{}; c.brand.logoFull=rd.result; c.brand.logoSq=c.brand.logoSq||rd.result; c._logoNew=1; }; rd.readAsDataURL(f); };
      const iv=q('[data-cdinv]'); if(iv) iv.onclick=()=>{ const g=k=>(el.querySelector(`[data-cdf="${k}"]`)||{}).value||'', fn=g('tfn').trim(), ln=g('tln').trim(), em=g('tem').trim(), ro=g('trole');
        const ok=q('[data-cdinvok]'); if(!fn||!EMAIL.test(em)){ ok.textContent='Add a first name and a valid email.'; ok.style.color='#b3261e'; return; }
        if(people(c).some(u=>String(u.email||'').toLowerCase()===em.toLowerCase())){ ok.textContent=em+' is already on your team.'; ok.style.color='#b3261e'; return; }
        const t0=(c.teams||[])[0]||(c.teams=[{name:'Team',users:[]}])[0]; t0.users.push({n:(fn+' '+ln).trim(),firstName:fn,lastName:ln,pref:'',email:em,role:ro,title:'',tel:'',last:'Invited',status:'invited'}); saveCust(c);
        log(id,who()+' invited '+fn+' '+ln+' ('+ro+') to join.'); const R2=get(id); set(id,{checks:Object.assign({},R2.checks,{team:{at:new Date().toISOString(),by:who(),edited:true}})});
        draw(); const ok2=q('[data-cdinvok]'); if(ok2){ ok2.textContent='Invitation sent to '+em; ok2.style.color=''; } };
      const rdl=q('[data-cdread]'); if(rdl) rdl.onclick=e=>{ e.preventDefault(); showTerms(); };
      const ag=q('[data-cdagreego]'); if(ag) ag.onclick=()=>{ if(!q('[data-cdagree]').checked) return toast('Tick the box to agree'); const R2=get(id); set(id,{terms:Object.assign({},R2.terms,{version:t.version,at:new Date().toISOString(),n:who(),company:c.name,authorised:true})}); log(id,who()+' agreed to the Terms & conditions (version '+t.version+').'); draw(); };
    };
    function mark(k,edited,changes){ const R=get(id); const was=(R.checks||{})[k]; set(id,{checks:Object.assign({},R.checks,{[k]:{at:new Date().toISOString(),by:who(),edited:!!(edited||(was&&was.edited)),changes:changes||(was&&was.changes)||[]}})});
      log(id,who()+(edited?' changed and confirmed ':' confirmed ')+(CHECKS.find(x=>x[0]===k)||['',k])[1].toLowerCase()+(changes&&changes.length?': '+changes.join(', '):'')+'.');
      open=null; draw(); if(checksDone(id)===CHECKS.length){ if(c.status!=='active'){ c.status='active'; saveCust(c); }   /* details confirmed → an Active customer (Onboarding only covers sign-up → confirm) */
        try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'cust_new',title:c.name+' checked their details',body:who()+' confirmed every section. They can now order.',href:'Merchsmith Organisations.html'}); }catch(e){} } }
    function saveEdit(k){ const g=f=>{ const x=el.querySelector(`.cd-card.open [data-cdf="${f}"]`); return x?x.value.trim():undefined; }, ch=[];
      const put=(obj,f,label)=>{ const v=g(f); if(v===undefined) return; if(String(obj[f]||'')!==v){ ch.push(label); obj[f]=v; } };
      if(k==='company'){ put(c,'name','company name'); put(c,'companyNo','company number'); put(c,'website','website'); ['addr1','addr2','city','postcode'].forEach(f=>put(c,f,'billing address')); if(!c.name||!c.addr1||!c.city||!c.postcode) return toast('Add the company name and billing address (line 1, town and postcode)'); c.address=addrText(c); }
      if(k==='brand'){ c.brand=c.brand||{}; c.brand.colours=c.brand.colours||{}; el.querySelectorAll('[data-cdcol]').forEach(i=>{ if((c.brand.colours[i.dataset.cdcol]||'').toLowerCase()!==i.value.toLowerCase()){ c.brand.colours[i.dataset.cdcol]=i.value; ch.push(i.dataset.cdcol+' colour'); } }); if(c._logoNew){ ch.push('logo'); delete c._logoNew; } }
      if(k==='delivery'){ el.querySelectorAll('[data-cdaddr]').forEach(box=>{ const a=c.addresses[+box.dataset.cdaddr]; ['title','addr1','city','postcode'].forEach(f=>{ const x=box.querySelector(`[data-cdf="${f}"]`); if(x&&String(a[f]||'')!==x.value.trim()){ a[f]=x.value.trim(); ch.push('addresses'); } }); });
        c.addresses=(c.addresses||[]).filter(a=>a.addr1||a.postcode); c.delivery=c.addresses.map(a=>({label:a.title,address:addrText(a)})); }
      if(k==='billing'){ put(c,'billingContact','billing contact'); put(c,'billingEmail','invoice email'); put(c,'poRequired','PO setting'); put(c,'invoiceNotes','invoice notes'); if(c.billingEmail&&!EMAIL.test(c.billingEmail)) return toast('Add a valid invoice email'); }
      saveCust(c); mark(k,ch.length>0,[...new Set(ch)]); }
    draw(); }

  /* ---------- customer: banner on Home and the project ---------- */
  function banner(){ try{ if(!window.MSID||MSID.current()!=='customer'||/Check%20Details|Check Details/.test(location.pathname)) return; }catch(e){ return; }
    const id=localStorage.getItem(CUR), r=id&&get(id); if(!r||!r.signup) return; const n=checksDone(id); if(n===CHECKS.length&&termsCurrent(id)) return; style();
    const host=document.querySelector('#main')||document.querySelector('main.main')||document.querySelector('.main'); if(!host) return;
    // finishing setup happens in the onboarding steps (Customer Onboarding), with the tour at the end (Dec 2026)
    const c0=cust(id)||(J(CNEW,{items:[]}).items||[]).find(x=>x.id===id)||{}, su=r.signup||{}, setup='Merchsmith Customer Onboarding.html?org='+encodeURIComponent(id)+(su.email?'&u='+encodeURIComponent(su.email):'');
    // steps still to do, each a chip that opens that step (they can take them one at a time)
    const STEPK={company:['org','Organisation'],brand:['brand','Brand'],delivery:['delivery','Delivery'],billing:['billing','Billing'],team:['team','Team']};
    const left=checks(id).filter(x=>!x.done).map(x=>STEPK[x.key]).filter(Boolean);
    // their own details (photo, phone) from the onboarding steps: a separate, optional chip
    const meLeft=(()=>{ try{ const u=(J('ms-onboard-v2',{users:{}}).users||{})[id+'|'+String(su.email||'').toLowerCase()]; const x=u&&u.steps&&u.steps.you; return !(x&&!x.skipped&&!x.viaSignup); }catch(e){ return false; } })();
    const html=`<div><b>${termsCurrent(id)?`${left.length} step${left.length===1?'':'s'} left to finish setting up ${esc(c0.name||'your account')}`:'Updated Terms & conditions'}</b><span>${termsCurrent(id)?`Do them one at a time, whenever suits you. Ordering and the rest of the platform open when they’re done.`:esc(DIST())+' has updated its Terms & conditions. Please read and agree to the new version.'}</span>
      ${termsCurrent(id)?`<div class="ld-chips">${left.map(([k,l])=>`<a class="ld-chip" href="${setup}&step=${k}">${esc(l)}</a>`).join('')}${meLeft?`<a class="ld-chip me" href="${setup}&step=you" title="Just for you: doesn’t hold up ordering">+ Your photo and phone</a>`:''}</div>`:''}<div class="ld-bar"><i style="width:${Math.round(n/CHECKS.length*100)}%"></i></div></div><a class="ld-btn" href="${termsCurrent(id)?setup:'Merchsmith Check Details.html#org='+encodeURIComponent(id)}">${termsCurrent(id)?(n?'Continue':'Start'):'Read and agree'}</a>`;
    const put=()=>{ if(host.querySelector('.ld-ban')) return; const b=document.createElement('section'); b.className='ld-ban'; b.innerHTML=html; const g=host.querySelector('.greet'); g?g.after(b):host.prepend(b); };
    put(); try{ new MutationObserver(put).observe(host,{childList:true}); }catch(e){} }

  /* ---------- ordering gate: leads must have checked their details (and agreed the current terms) ---------- */
  function wrapGate(){ const M=window.MSONB; if(!M||M._ld) return; const o=M.orgReady; M.orgReady=id=>get(id)?(ready(id)&&termsCurrent(id)):o(id); M._ld=1; }
  wrapGate(); if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{ wrapGate(); banner(); }); else setTimeout(()=>{ wrapGate(); banner(); },0);
  try{ seedDemo(); }catch(e){}

  return {get,set,create,stage,stageLabel,ready,checks,CHECKS,STAGES,terms,termsReady,termsTodo,termsIssues,termsPH,saveTerms,saveReq,confirmTerms,pageEditorBlock,readEditorReq,applyReq,reqPresent,REQ_TEXT,CLAUSE_H,CLAUSE_BODY,SAMPLE_CLAUSES,PAGES_LINK,REQ,CLAUSE,drawerHTML,wire,invite,cellHTML,signupPage,emailHTML,detailsPage,banner,showTerms};
})();
