/* ============================================================
   sup-onboarding.js v5 — Supplier onboarding (Merchsmith Supplier Onboarding.html), Dec 2026
   Matches the customer onboarding: shown inside the supplier platform window (header + left menu, faded and
   locked), with a named stepper, animated steps, a celebration and the supplier tour at the end (platform-tour.js).
   Suppliers always see Merchsmith’s branding, never a distributor’s: one supplier account works with several
   distributors. So no colour palette is asked for; only their logo, which distributors see on orders and profiles.

   Signed in from the invitation email’s single-use link (no password, Dec 2026).
   Owner (from the invitation email): Welcome · Your details · Notifications · Company & logo · Type & specialisms ·
     Product feed (API / CSV / manual) · Team · Supplier Terms → "Ready for review", then the tour.
   Team members (?u=<email>): Welcome · Your details · Notifications → tour.
   Contacts added when inviting, or during setup, wait (status 'waiting') and get their invitations when the
   owner finishes setup. Merchsmith approves before products are visible (sup-invite.js).
   Store 'ms-sonb' {supId:{steps,started,finished,reminders,feed,terms,users:{email:{steps,prefs}}}}
   URL ?s=<supplierId>[&u=<email>] (defaults to the newest invited supplier) · &ghost=1 for Merchsmith ghost mode
   ============================================================ */
(function(){
  const KEY='ms-sonb', A=window.ADMIN||{suppliers:[],team:[]}, X=window.MSOBX, esc=X.esc, tog=X.tog;
  const all=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){ return {}; } };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){ alert('Couldn’t save: browser storage is full.'); } };
  let items=[]; try{ items=JSON.parse(localStorage.getItem('ms-sup-new')||'{}').items||[]; }catch(e){}
  // sample invited supplier (asked for by Mojo Promotions), so the onboarding has something to show in the prototype
  if(!items.some(x=>x.id==='eco-bags-direct')&&!items.some(x=>x.status==='invited')){ const now=new Date().toISOString();
    items.unshift({id:'eco-bags-direct',name:'Eco Bags Direct',initials:'EB',domain:'ecobagsdirect.co.uk',kind:'both',specialisms:['Bags','Eco & sustainable'],status:'invited',products:0,usedBy:0,feed:'Not connected',
      contact:'Tom Reid',contactEmail:'tom@ecobagsdirect.co.uk',contacts:[{n:'Tom Reid',email:'tom@ecobagsdirect.co.uk',tel:'0161 555 0192',role:'Admin',status:'invited'},{n:'Orders',email:'orders@ecobagsdirect.co.uk',role:'Contact',status:'waiting'}],
      logo:'',logoSq:'',onboardingOwner:((window.ADMIN&&ADMIN.team)||[{}])[0].n,requestedBy:'Mojo Promotions',requestNote:'We use them for cotton and jute bags',createdAt:now,since:'Dec 2026',_seed:true,
      addr1:'Unit 4, Mill Lane',city:'Manchester',postcode:'M4 6BE',country:'United Kingdom'});
    try{ const x=JSON.parse(localStorage.getItem('ms-sup-new')||'{}'); x.items=items; localStorage.setItem('ms-sup-new',JSON.stringify(x)); }catch(e){} }
  const q=new URLSearchParams(location.search), root=document.getElementById('obRoot');
  // suppliers already on the platform (ORG_DATA.suppliers) keep their contacts in people.js; their invited contacts join in member mode
  const OD=window.ORG_DATA||{}, P=window.MSPEOPLE, legacyRec=!items.some(x=>x.id===q.get('s'))&&(OD.suppliers||[]).find(x=>x.id===q.get('s'));
  if(legacyRec&&P&&P.hydrateContacts) P.hydrateContacts(legacyRec.id,legacyRec.contacts=legacyRec.contacts||[]);
  const s=legacyRec||items.find(x=>x.id===q.get('s'))||items.find(x=>x.id===localStorage.getItem('ms-sonb-latest'))||items.find(x=>x.status==='invited');
  if(!s){ root.innerHTML='<main class="ob-main"><section class="ob-card"><h2>No invitation found</h2><p class="ob-lede">Open this page from a supplier invitation link. In the prototype, invite a supplier from Platform Admin → Suppliers first.</p><div class="ob-row"><a class="ob-btn" href="Merchsmith Admin.html#nav=suppliers">Go to Suppliers</a></div></section></main>'; return; }
  const AD=window.MSADDR, N=window.MSNAME, REQ=['you','company','type','feed','terms'];
  const contact=Object.assign({n:s.onboardingOwner||'Merchsmith'},(A.team||[]).find(u=>u.n===s.onboardingOwner)||(A.team||[])[0]||{});
  const o0=all(); o0[s.id]=o0[s.id]||{steps:{}}; o0[s.id].users=o0[s.id].users||{}; if(!o0[s.id].started) o0[s.id].started=new Date().toISOString(); put(o0);
  const S=()=>all()[s.id], setS=(k,v)=>{ const o=all(); o[s.id][k]=v; put(o); };
  const saveRec=()=>{ try{ const x=JSON.parse(localStorage.getItem('ms-sup-new')||'{}'); const i=(x.items||[]).findIndex(y=>y.id===s.id); if(i>=0){ x.items[i]=s; localStorage.setItem('ms-sup-new',JSON.stringify(x)); } }catch(e){} };
  const owner=(s.contacts||[])[0]||{n:s.contact,email:s.contactEmail,role:'Admin'};
  const uq=String(q.get('u')||'').toLowerCase(), member=uq&&(legacyRec||uq!==String(owner.email||'').toLowerCase())?(s.contacts||[]).find(u=>String(u.email||'').toLowerCase()===uq||(P&&P.ukey?P.ukey(u):'')===uq):null;
  // prototype: Start again resets this example only (the owner's whole setup, or just this team member)
  X.resetButton(member?'this team member’s setup':s.name+'’s setup',()=>{ const o=all(), mk=String(member?member.email:'').toLowerCase();
    if(member){ if(o[s.id]&&o[s.id].users) delete o[s.id].users[mk]; put(o); if(legacyRec) X.dropPeople(s.id,[mk]);
      else { const x=JSON.parse(localStorage.getItem('ms-sup-new')||'{}'), r=(x.items||[]).find(y=>y.id===s.id), t=r&&(r.contacts||[]).find(y=>String(y.email).toLowerCase()===mk); if(t){ t.status='invited'; localStorage.setItem('ms-sup-new',JSON.stringify(x)); } } return; }
    delete o[s.id]; put(o); const x=JSON.parse(localStorage.getItem('ms-sup-new')||'{}');
    (x.items||[]).filter(y=>y.id===s.id).forEach(r=>{ r.status='invited'; (r.contacts||[]).forEach((t,i)=>{ if(i===0) t.status='invited'; else if(t.status!=='active') t.status='waiting'; }); });
    localStorage.setItem('ms-sup-new',JSON.stringify(x)); try{ localStorage.setItem('ms-sonb-latest',s.id); }catch(e){} });
  if((uq&&!member&&uq!==String(owner.email||'').toLowerCase())||(legacyRec&&(!member||(member.status!=='invited'&&!((all()[s.id]||{}).users||{})[String(member.email||'').toLowerCase()])))){ root.innerHTML='<main class="ob-main"><section class="ob-card"><h2>This invitation isn’t valid</h2><p class="ob-lede">'+(member&&member.status==='active'?'It has already been accepted. Sign in instead.':'The link may be incomplete, or the invitation was withdrawn. Ask whoever invited you to send a new one.')+'</p></section></main>'; return; }
  const me=member||owner, ukey=String(me.email||'owner').toLowerCase();
  // Dec 2026 (supplier audit S4): suppliers arrive from the invitation email's private sign-in link (single use, 7 days), which
  // confirms their email, so set-up has no password. Next time they sign in with Microsoft / Google or a one-time email code.
  const SIGNED=`<div class="ob-note" style="display:flex;gap:10px;align-items:flex-start;background:#e9f6ee;border:0;margin:0 0 14px"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1f7a4a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex:none;margin-top:2px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Signed in as <b>${esc(me.email||'')}</b><br><small style="color:#667085">Confirmed by the link in your invitation email, so there’s no password to set. Next time, sign in with Microsoft or Google, or with a one-time code we email you.</small></span></div>`;
  const live=()=>!!S().finished||s.status==='review'||s.status==='active';
  const U=()=>(S().users||{})[ukey]||{steps:{}}, setU=(k,v)=>{ const o=all(); const u=o[s.id].users[ukey]=o[s.id].users[ukey]||{steps:{}}; u[k]=v; put(o); };
  const SPECS=(window.MSPEOPLE&&MSPEOPLE.specList?MSPEOPLE.specList():['Generalist','Pens & writing','Notebooks & stationery','Drinkware','Bags','Apparel','Tech & gadgets','Eco & sustainable']);
  const STEPS=member?[['welcome','Welcome',0,0],['you','Your details',0,1],['notify','Notifications',0,0],['finish','Done',0,0]]
    :[['welcome','Welcome',0,0],['you','Your details',0,1],['notify','Notifications',0,0],['company','Company & logo',1,1],['type','Type & specialisms',1,1],['feed','Product feed',1,1],['team','Your team',1,0],['terms','Supplier Terms',1,1],['finish','Done',0,0]];
  const SHORT={you:'Your details',notify:'Notifications',company:'Company',type:'What you supply',feed:'Products',team:'Team',terms:'Terms'};
  const WHITE={};   // logos found to have a white background (offer to remove it)
  const W={kind:s.kind||'both',specs:(s.specialisms||[]).slice(),feed:(S().feed||{}).mode||'api',regions:['UK'],ir:'Contact'};
  const f=(k,l,v,o)=>X.fld(k,l,v,o);
  const g=k=>{ const e=root.querySelector(`[data-o="${k}"]`); return e?(e.type==='checkbox'?e.checked:e.value.trim()):''; };
  if(!W.att) W.att=((S().feed||{}).att||[]).slice();
  const fmtSz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  const attHTML=()=>`<div class="sob-att">${W.att.map((a,j)=>`<div class="sob-af"><span>${esc(a.name)}</span><small>${fmtSz(a.size)}</small><button type="button" data-attrm="${j}" aria-label="Remove ${esc(a.name)}">×</button></div>`).join('')}<label class="ob-btn ghost sob-attadd">+ Add files<input type="file" multiple data-att hidden></label></div>`;
  // the supplier roles (people.js): Admin, Product Range and Contact, with what each can and can’t do
  const ROLES=[['Admin','Runs your supplier account',['Company profile, address and logo','Invite people and change their roles','Your product feed and product range','Everything a Contact does'],[]],
    ['Product Range','Looks after your products',['Your product feed (API or CSV) and imports','Add and edit products, prices, stock and images','See which distributors carry your products'],['Can’t handle orders, proofs or invoices','Can’t manage people or the company profile']],
    ['Contact','Works with distributors day to day',['Enquiries and quote requests','Purchase orders, dispatch and delivery','Artwork and proofs','Invoices and remittances'],['Can’t change products or the product feed','Can’t manage people or the company profile']]];
  const dayToDay=!member||/admin|contact|orders|sales|studio|accounts/i.test(me.role||''), isOrders=dayToDay, isArt=dayToDay, isAcc=dayToDay, isSales=dayToDay;
  const done=k=>{ if(k==='you'&&!member&&S().steps.you) return true; const st=STEPS.find(x=>x[0]===k); if(!st) return false; return !!(st[2]?S().steps[k]:U().steps[k]); };
  const mark=(k,sk)=>{ const st=STEPS.find(x=>x[0]===k), o=all(), at={by:me.n,at:new Date().toISOString(),skipped:!!sk};
    if(st&&st[2]) o[s.id].steps[k]=at; else { const u=o[s.id].users[ukey]=o[s.id].users[ukey]||{steps:{}}; u.steps[k]=at; } if(k==='you'&&!member) o[s.id].steps.you=at; put(o); };
  const others=()=>(s.contacts||[]).slice(1);
  const viaDist=s.requestedBy&&s.requestedBy!=='Merchsmith';
  function body(k){ const x=S();
    if(k==='welcome'){ if(member) return `<div class="ob-hero"><span class="ob-kick">Welcome to Merchsmith</span><h1>Hi ${esc(N?N.greet(me):String(me.n||'there').split(' ')[0])}, you’re joining ${esc(s.name)}.</h1>
        <p>${member===owner?'You’ve been invited to '+esc(s.name)+(/s$/i.test(s.name)?'’':'’s')+' supplier account on Merchsmith':esc(owner.n||'Your colleague')+' has added you to '+esc(s.name)+(/s$/i.test(s.name)?'’':'’s')+' supplier account'} as <b>${esc(member.role||'a team member')}</b>. Add your details and choose what you’d like to hear about. It takes about 2 minutes.</p></div>`;
      return `<div class="ob-hero"><span class="ob-kick">Welcome to Merchsmith</span><h1>Hi ${esc(N?N.greet(owner):String(owner.n||'there').split(' ')[0])}, let’s get ${esc(s.name)} set up.</h1>
      <p>${viaDist?esc(s.requestedBy)+' asked Merchsmith to invite you. ':''}Merchsmith is where promotional merchandise distributors find products and order from suppliers. One ${esc(s.name)} account works with every distributor on Merchsmith: their orders, proof requests and enquiries all come to you here. Setup takes about 15 minutes, then we review your account before your products go live.</p>
      <div class="ob-note">${X.contactCard(contact,'your Merchsmith contact')}<p>“Welcome! I’ll review your setup when you’re done and help you get your products live.”</p></div></div>`; }
    if(k==='you') return SIGNED+X.youHTML(me,false,member?'Shown to your colleagues and to the distributors you work with.':'You’ll be the main contact and first Admin for '+esc(s.name)+'. Distributors see your name and photo on orders and in chat.');
    if(k==='notify'){ const p=U().prefs||{}, on=(y,def)=>p[y]===undefined?def:p[y];
      return `<h2>What would you like to hear about?</h2><p class="ob-lede">From every distributor you work with. You can change these any time in your profile.</p><div class="ob-togs">
        ${isOrders?tog('n_po','New orders','A distributor sends you a purchase order',on('n_po',1)):''}
        ${isArt?tog('n_art','Artwork and proofs','Artwork to proof, and proofs approved or sent back',on('n_art',1)):''}
        ${isSales?tog('n_enq','Enquiries and quote requests','Distributors asking about stock, prices or samples',on('n_enq',1)):''}
        ${isAcc?tog('n_rem','Remittances and payments','A distributor pays one of your invoices',on('n_rem',1)):''}
        ${!member||/admin|product/i.test(me.role||'')?tog('n_prod','Product approvals and feed','Merchsmith approves your products, or a feed import needs attention',on('n_prod',1)):''}
        ${tog('n_chat','Messages','Chat and @mentions',on('n_chat',1))}${tog('n_digest','One daily summary email instead of individual emails','',on('n_digest',0))}</div>`; }
    if(k==='company') return `<h2>Company & logo</h2><p class="ob-lede">${viaDist?esc(s.requestedBy):'Merchsmith'} filled in what we know. Check it’s right.</p><div class="ob-grid">${f('cname','Company name',s.name,{req:1})}${f('legal','Legal name',s.legalName||'')}${f('cno','Company number',s.companyNo||'')}${f('vat','VAT number',s.vat||'')}</div>
      <div class="ob-sub">Address <small>where your products ship from</small></div><div data-addr>${AD?AD.fieldsHTML(AD.of(s)):''}</div>
      <div class="ob-sub">Logo <small>distributors see it on orders and your supplier profile</small></div><div class="dob-logos">${[['logoSq','Square logo','sq'],['logo','Full logo','']].map(([key,l,c])=>X.logoHTML({key,label:l,cls:c,src:s[key]||'',tone:(s.logoTone||{})[key]||'original',white:WHITE[key]})).join('')}</div>
      <p class="ob-sm">Your platform uses Merchsmith’s colours, so there’s no colour palette to set: you may work with several distributors, each with their own brand.</p>`;
    if(k==='type') return `<h2>What do you supply?</h2><div class="ob-plans">${[['product','Product','Blank products'],['branding','Branding','Decoration only'],['both','Product + branding','Supply and decorate']].map(([v,l,d])=>`<button type="button" class="ob-plan${W.kind===v?' on':''}" data-kind="${v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>
      <div class="ob-sub">Specialisms <small>distributors use these to find you</small></div><div class="sob-tags">${SPECS.map(t=>`<button type="button" class="${W.specs.includes(t)?'on':''}" data-spec="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    if(k==='feed') return `<h2>Your products</h2><p class="ob-lede">How should Merchsmith get your product data? You can change this later.</p>
      <div class="ob-seg">${[['api','API feed'],['csv','CSV file'],['manual','Add manually'],['later','Set up later']].map(([v,l])=>`<button type="button" class="${W.feed===v?'on':''}" data-feed="${v}">${l}</button>`).join('')}</div>
      ${W.feed==='api'?`<div class="ob-stripe"><label class="ob-f w"><span>API details <em>*</em></span><textarea data-o="apiinfo" rows="6" placeholder="Endpoint URL, how to get access or a key, sync frequency, who to contact for technical questions…">${esc((x.feed||{}).info||'')}</textarea></label>
          <div class="ob-sub">Attachments <small>API guides, field lists, sample files</small></div>${attHTML()}<small>Merchsmith will set up the connection with you after review. Don’t paste passwords here; we’ll ask for keys securely.</small></div>`
       :W.feed==='csv'?`<div class="ob-stripe"><label class="ob-drop" style="height:80px"><span data-csvname>${esc((x.feed||{}).file||'Upload a CSV or Excel file')}</span><input type="file" accept=".csv,.xlsx,.xls" data-csv hidden></label><small>Download the <a href="#">Merchsmith product template</a> for the columns we need.</small>
          <label class="ob-f w"><span>Notes</span><textarea data-o="csvnotes" rows="4" placeholder="e.g. Prices exclude carriage, we update the file monthly, column H is stock">${esc((x.feed||{}).notes||'')}</textarea></label></div>`
       :W.feed==='later'?`<p class="ob-info">No problem. Set up your products any time from your supplier portal (Products). Distributors can’t see or order your products until they’re set up.</p>`
       :`<p class="ob-info">You’ll add products one by one from your supplier portal once you’re approved.</p>`}`;

    if(k==='team') return `<h2>Your team</h2><p class="ob-lede">Add colleagues who look after your products or work with distributors on orders, artwork and invoices. They get their invitation when you finish setup.</p>
      ${others().length?`<div class="ob-addrs">${others().map(u=>`<div class="ob-addr"><b>${esc(u.email)}</b><span>${esc(u.role)} · ${u.status==='active'?'joined':u.status==='invited'?'invited':'invited when you finish setup'}</span></div>`).join('')}</div>`:''}
      <div class="ob-grid ob-inv">${f('ie','Email','',{type:'email'})}<label class="ob-f"><span>Role</span><select data-o="ir">${ROLES.map(([r])=>`<option${r===W.ir?' selected':''}>${r}</option>`).join('')}</select></label><button class="ob-btn ghost" data-invite>Add</button></div><p class="ob-err" data-ierr hidden></p>
      <div class="ob-roles">${ROLES.map(([r,y,can,cant])=>`<div class="ob-role${W.ir===r?' on':''}" data-rpick="${r}"><b>${r}</b><small>${y}</small><ul>${can.map(z=>`<li>${z}</li>`).join('')}${cant.map(z=>`<li class="no">${z}</li>`).join('')}</ul></div>`).join('')}</div>`;
    if(k==='terms') return `<h2>Supplier Terms</h2><p class="ob-lede">The main points are below. Please read the full Supplier Terms and accept to finish.</p>
      <div class="ob-terms2"><p><b>Orders:</b> you fulfil orders placed by distributors at the prices and lead times you publish.</p><p><b>Product data:</b> you keep your prices, stock and product information accurate.</p><p><b>Payments:</b> distributors pay you on your payment terms.</p><p><b>Approval:</b> Merchsmith reviews new suppliers before products are visible.</p></div>
      ${window.MSPTERMS?MSPTERMS.checkbox('supplier',s.name,!!x.terms):`<label class="ob-tog"><input type="checkbox" data-o="tcs"${x.terms?' checked':''}><span><b>I agree to the Merchsmith Supplier Terms</b></span></label>`}`;

    if(member) return `<div class="ob-hero">${X.DONE_IC}<span class="ob-kick">All set</span><h1>You’re in, ${esc(N?N.greet(me):String(me.n).split(' ')[0])}.</h1><p>Welcome to ${esc(s.name)} on Merchsmith.</p>
      ${X.tourCTA('your dashboard, products, orders from distributors, chat and finance',s.name)}</div>`;
    const ok=REQ.every(y=>x.steps[y]);
    return `<div class="ob-hero">${ok?X.DONE_IC:''}<span class="ob-kick">${ok?'Ready for review':'Nearly there'}</span><h1>${ok?'Thanks, '+esc(N?N.greet({n:me.n}):me.n)+'. We’re reviewing '+esc(s.name)+'.':'A few steps left.'}</h1>
      <p>${ok?'Merchsmith will check your details, usually within 2 working days. Once approved, distributors can see your products. We’ll email you when you’re live.'+(others().length?' '+others().length+' colleague'+(others().length===1?' has':'s have')+' been sent their invitation.':''):'Finish the steps marked below so Merchsmith can review your account.'}</p>
      <ul class="ob-sum">${STEPS.filter(y=>!['welcome','finish'].includes(y[0])).map(([y,l])=>{ const v=y==='notify'?U().steps.notify:x.steps[y]; return `<li class="${v&&!v.skipped?'ok':''}"><i>${v&&!v.skipped?'✓':''}</i>${l}${v&&v.skipped?' <small>skipped</small>':''}</li>`; }).join('')}</ul>
      ${ok?`<div class="ob-next"><span class="ob-kick">What happens next</span><div><b>1 · We review your account</b><small>Usually within 2 working days</small></div>${W.feed==='later'?'<div><b>2 · Set up your products</b><small>From Products in your supplier portal, whenever you’re ready</small></div>':''}${W.feed==='later'?'':`<div><b>2 · We set up your product feed with you</b><small>${W.feed==='api'?'Connecting your API':W.feed==='csv'?'Mapping your product file':'You add products from your portal'}</small></div>`}<div><b>3 · Distributors can order from you</b><small>Orders, proof requests and enquiries arrive in one place</small></div></div>
      ${X.tourCTA('your dashboard, products, orders from distributors, chat, finance and settings',s.name)}`:`<div class="ob-row"><button class="ob-btn" data-firstmissing>Finish setting up</button></div>`}
      <div class="ob-note big"><span class="ob-kick">Meet your Merchsmith contact</span>${X.contactCard(contact,'Merchsmith')}<p>“Book a call and I’ll walk you through getting your products set up.”</p>
        <div class="ob-row"><a class="ob-btn" href="Merchsmith Calendar.html#tab=cal">Book a call</a>${contact.email?`<a class="ob-btn ghost" href="mailto:${esc(contact.email)}">Email ${esc(contact.n.split(' ')[0])}</a>`:''}</div></div></div>`; }
  const E=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function val(k){ if(k==='you') return X.youValid(root,false);
    if(k==='company'){ if(!g('cname')) return 'Add your company name.'; if(AD){ const e=AD.validate(AD.read(root.querySelector('[data-addr]')),'Address'); if(e.length) return e[0].charAt(0).toUpperCase()+e[0].slice(1); } }
    if(k==='type'&&!W.specs.length) return 'Choose at least one specialism.';
    if(k==='feed'){ if(W.feed==='api'&&g('apiinfo').length<10) return 'Tell us about your API, or choose another option.'; if(W.feed==='csv'&&!(S().feed||{}).file&&!W.csv) return 'Upload your product file, or choose another option.'; }
    if(k==='terms'&&!g('tcs')) return 'Please accept the Supplier Terms to finish.';
    return ''; }
  function saveStep(k){
    if(k==='you'){ const was=me.status; X.youRead(root,me); if(legacyRec&&P){ const f={n:me.n,title:me.title,tel:me.tel,email:me.email}; if(me.firstName) Object.assign(f,{firstName:me.firstName,lastName:me.lastName}); if(me.photo) f.photo=me.photo; P.saveUser(s.id,Object.assign({},me,{status:was}),f); if(was==='invited') P.setStatus(s.id,me,'active'); } me.status='active'; if(!member){ s.contact=me.n; s.contactEmail=me.email; } }
    if(k==='notify') setU('prefs',{po:g('n_po'),art:g('n_art'),enq:g('n_enq'),rem:g('n_rem'),prod:g('n_prod'),chat:g('n_chat'),digest:g('n_digest')});
    if(k==='company'){ const a=AD?AD.read(root.querySelector('[data-addr]')):{}; Object.assign(s,{name:g('cname'),legalName:g('legal'),companyNo:g('cno'),vat:g('vat')},a,AD?{address:AD.text(a)}:{}); if(s.brand&&s.brand.colours) delete s.brand.colours; }
    if(k==='type'){ s.kind=W.kind; s.specialisms=W.specs.slice(); }
    if(k==='feed'){ setS('feed',{mode:W.feed,info:g('apiinfo')||(S().feed||{}).info||'',att:W.att,notes:g('csvnotes')||(S().feed||{}).notes||'',file:W.csv||(S().feed||{}).file||''}); s.feed=W.feed==='api'?'API · awaiting mapping':W.feed==='csv'?'CSV · awaiting mapping':W.feed==='later'?'Not set up yet':'Manual'; }
    if(k==='terms'){ setS('terms',{accepted:true,by:me.n,at:new Date().toISOString(),version:window.MSPTERMS?MSPTERMS.version('supplier'):'1.0',doc:'Supplier Terms'}); if(window.MSPTERMS) MSPTERMS.accept('supplier',s.name,{n:me.n}); }
    saveRec(); }
  function finish(){ if(member) return; const x=S(); if(REQ.every(y=>x.steps[y])&&s.status==='invited'){ s.status='review';
      (s.contacts||[]).slice(1).forEach(u=>{ if(u.status==='waiting'){ u.status='invited'; u.invitedAt=new Date().toISOString(); } }); saveRec(); setS('finished',new Date().toISOString());
    try{ if(window.MSNOTIF) MSNOTIF.push('admin',{ev:'dist_new',title:s.name+' is ready to review',body:'Supplier onboarding finished by '+me.n+'. Onboarding owner: '+contact.n+'.',href:'Merchsmith Admin.html#nav=suppliers'}); }catch(e){} } }
  function nextLabel(k){ if(k==='welcome') return member?'Get started':(done('you')?'Continue':'Accept invitation'); if(k==='terms') return 'Accept and finish'; return 'Continue'; }
  function wire(k,api){ const $=y=>root.querySelector(y), draw=()=>api.draw(), err=t=>api.err(t); if(AD) AD.wire(root);
    if(k==='you') X.youWire(root,me,api.err);
    root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{ W.kind=b.dataset.kind; draw(); });
    root.querySelectorAll('[data-spec]').forEach(b=>b.onclick=()=>{ const t=b.dataset.spec; W.specs=W.specs.includes(t)?W.specs.filter(y=>y!==t):W.specs.concat([t]); b.classList.toggle('on'); });
    root.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{ const t=b.dataset.region; W.regions=W.regions.includes(t)?W.regions.filter(y=>y!==t):W.regions.concat([t]); b.classList.toggle('on'); });
    root.querySelectorAll('[data-feed]').forEach(b=>b.onclick=()=>{ W.feed=b.dataset.feed; draw(); });
    const at=$('[data-att]'); if(at) at.onchange=()=>{ const inf=$('[data-o="apiinfo"]'); W.apiDraft=inf?inf.value:''; [...at.files].forEach(fl=>{ if(fl.size>10*1048576) return err(fl.name+' is over 10 MB.'); W.att.push({name:fl.name,size:fl.size,type:fl.type}); }); draw(); const i2=$('[data-o="apiinfo"]'); if(i2&&W.apiDraft) i2.value=W.apiDraft; };
    root.querySelectorAll('[data-attrm]').forEach(b=>b.onclick=()=>{ const inf=$('[data-o="apiinfo"]'); const keep=inf?inf.value:''; W.att.splice(+b.dataset.attrm,1); draw(); const i2=$('[data-o="apiinfo"]'); if(i2) i2.value=keep; });
    const cv=$('[data-csv]'); if(cv) cv.onchange=()=>{ const fl=cv.files[0]; if(fl){ W.csv=fl.name; $('[data-csvname]').textContent=fl.name+' · ready'; } };
    // logos: Crop, Tone and Remove white background, as in Settings › Branding (org-onboard.js)
    X.wireLogos(root,{src:k=>s[k]||'',set:(k,url)=>{ s[k]=url; if(!s.logo) s.logo=url; saveRec(); applyChrome(); },label:k=>k==='logoSq'?'Square logo':'Full logo',
      white:(k,v)=>{ WHITE[k]=v; },tone:(k,t)=>{ s.logoTone=Object.assign({},s.logoTone||{},{[k]:t}); saveRec(); },redraw:()=>{ const F=()=>[...root.querySelectorAll('.ob-card input:not([type=file]):not([type=checkbox]),.ob-card textarea,.ob-card select')], keep=F().map(x=>x.value); draw(); const N2=F(); if(N2.length===keep.length) N2.forEach((x,i)=>{ x.value=keep[i]; }); }},err);   /* keep what they’ve typed */
    root.querySelectorAll('[data-rpick]').forEach(b=>b.onclick=()=>{ W.ir=b.dataset.rpick; const y=$('[data-o="ir"]'); if(y) y.value=W.ir; root.querySelectorAll('[data-rpick]').forEach(z=>z.classList.toggle('on',z===b)); });
    const irs=$('[data-o="ir"]'); if(irs) irs.onchange=()=>{ W.ir=irs.value; root.querySelectorAll('[data-rpick]').forEach(z=>z.classList.toggle('on',z.dataset.rpick===irs.value)); };
    const iv=$('[data-invite]'); if(iv) iv.onclick=()=>{ const e=g('ie'), ie=$('[data-ierr]'); if(!E.test(e)){ ie.hidden=false; ie.textContent='Enter a valid email.'; return; } if((s.contacts||[]).some(u=>String(u.email).toLowerCase()===e.toLowerCase())){ ie.hidden=false; ie.textContent=e+' is already on your team.'; return; }
      s.contacts=(s.contacts||[]).concat([{n:e.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,z=>z.toUpperCase()),email:e,role:W.ir,status:live()?'invited':'waiting'}]); saveRec(); draw(); };
    const fm=$('[data-firstmissing]'); if(fm) fm.onclick=()=>{ const n=STEPS.findIndex(y=>REQ.includes(y[0])&&!S().steps[y[0]]); if(n>0) api.go(n-api.index()); };
    if(k==='finish') X.wireTour(root,'supplier',s.id,s.name,me.n); }
  // Merchsmith × the supplier in the header: suppliers see Merchsmith’s branding, never a distributor’s
  function applyChrome(){ const L=s.logo||s.logoSq; X.setLockup(`<span class="msid-lock"><img class="msid-mslogo" src="assets/merchsmith-wordmark-white.png" alt="Merchsmith"><span class="msid-x">×</span><span class="msid-logo">${L?`<img class="msid-logoimg" src="${esc(L)}" alt="${esc(s.name)}" style="height:24px;width:auto;display:block;filter:brightness(0) invert(1)">`:`<span class="msid-custname">${esc(s.name)}</span>`}</span></span>`);
    const av=document.getElementById('hav'); if(av) av.textContent=X.ini(me.n); }
  applyChrome();
  if(q.get('ghost')){ const b=document.createElement('div'); b.className='sob-ghost'; b.textContent='Ghost mode: you’re viewing '+s.name+'’s setup as Merchsmith. Actions are logged.'; document.body.prepend(b); }
  const cs=getComputedStyle(document.documentElement);
  X.start({root,steps:STEPS,short:SHORT,colours:{primary:(cs.getPropertyValue('--periwinkle-deep')||'').trim()||'#5860A6',accent:(cs.getPropertyValue('--flare')||'').trim()||'#FF6A4D'},minutes:member?2:15,
    lockText:'Dashboard, products, orders, chat and finance unlock as soon as you’ve finished setting up.',
    kick:(fi,l)=>l?(member?'You’re in':'Setup complete'):(member?'Joining '+s.name:'Setting up '+s.name), tag:()=>'For '+s.name, body, validate:val, save:saveStep, done, mark, nextLabel, onFinish:finish, wire});
})();
