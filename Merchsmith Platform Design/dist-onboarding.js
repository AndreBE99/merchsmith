/* ============================================================
   dist-onboarding.js v7 — Distributor onboarding (Merchsmith Distributor Onboarding.html), Dec 2026
   Matches the customer onboarding: shown inside the distributor's own platform window (header + left menu,
   faded and locked), in the brand Merchsmith prepared when inviting them (logo + colourway from the invite),
   with a named stepper, animated steps, a celebration and the distributor tour at the end (platform-tour.js).

   Owner (from the invitation email): Welcome · Your details · Notifications · Company & billing ·
     Plan & payment (incl. the one-off onboarding fee from the invite) · Brand (check what Merchsmith set up,
     change anything) · Store address · Team · Email sending domain → Live.
   Team members (?u=<email>, once the platform is live): Welcome · Your details · Notifications → tour.
   People added by Merchsmith or during setup wait (status 'waiting') and get their invitations when the
   platform goes live, so nobody lands on an unfinished platform.
   Store stays offline until the required steps are done (MSDINV.REQ).
   Store: 'ms-donb' {distId:{steps:{k:{by,at,skipped}},started,finished,reminders,payment,domain,terms,brandChanged,
                             users:{email:{steps,prefs,at}}}}
   URL: ?d=<distributorId>[&u=<email>] (defaults to the newest invited distributor)
   ============================================================ */
(function(){
  const A=window.ADMIN||{distributors:[],team:[]}, KEY='ms-donb', X=window.MSOBX, esc=X.esc, fld=X.fld, tog=X.tog;
  const all=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){ return {}; } };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){ alert('Couldn’t save: browser storage is full.'); } };
  const q=new URLSearchParams(location.search);
  const d=(q.get('d')==='mojo'?A.distributors.find(x=>/mojo promotions/i.test(x.name||'')):null)||A.distributors.find(x=>x.id===q.get('d'))||A.distributors.find(x=>x.id===localStorage.getItem('ms-donb-latest'))||A.distributors.find(x=>x.status==='invited');
  const root=document.getElementById('obRoot');
  if(!d){ root.innerHTML='<main class="ob-main"><section class="ob-card"><h2>No invitation found</h2><p class="ob-lede">Open this page from a distributor invitation link. In the prototype, invite a distributor from Platform Admin → Distributors first.</p><div class="ob-row"><a class="ob-btn" href="Merchsmith Admin.html#nav=distributors">Go to Distributors</a></div></section></main>'; return; }
  const W0=d._wiz||{}, AD=window.MSADDR, N=window.MSNAME, REQ=(window.MSDINV&&MSDINV.REQ)||['you','company','plan','brand','domain'];
  const contact=Object.assign({n:'Merchsmith'},(A.team||[]).find(u=>u.n===d.onboardingOwner)||(A.team||[])[0]||{});
  const FEE=(A.onboardingFee||{}).txt||'£750';
  const brand=Object.assign({primary:'#4E5BA6',secondary:'#E8EAF6',accent:'#FF6A4D',ink:'#1E2033'},(d.brand&&d.brand.colours)||{});
  const logoFull=()=>(d.brand||{}).logoFull||d.logo||'', logoSq=()=>d.logoSq||(d.brand||{}).logoSq||'';
  const logoTone=k=>(((d.brand||{}).logoTone)||{})[k]||'original', WHITE={};   // tone: Original / Mono white / Mono black (as in Settings › Branding)
  const o0=all(); o0[d.id]=o0[d.id]||{steps:{}}; o0[d.id].users=o0[d.id].users||{}; if(!o0[d.id].started) o0[d.id].started=new Date().toISOString(); put(o0);
  const S=()=>all()[d.id], setS=(k,v)=>{ const o=all(); o[d.id][k]=v; put(o); };
  const live=()=>!!S().finished||d.status==='active';
  // who is setting up: the owner, or a team member once the platform is live
  // an existing distributor (Mojo Promotions) keeps its people in ORG_DATA.mojoTeams via people.js; invited people join in member mode
  const legacyOrg=/mojo promotions/i.test(d.name||'')&&!d._wiz, P=window.MSPEOPLE, OD=window.ORG_DATA||{};
  const team=legacyOrg&&P&&OD.mojoTeams?P.hydrate('mojo',JSON.parse(JSON.stringify(OD.mojoTeams))).flatMap(t=>(t.users||[]).map(u=>Object.assign(u,{team:t.name}))):(d.team||[]);
  const uq=String(q.get('u')||'').toLowerCase(), member=uq&&(legacyOrg||uq!==String(d.ownerEmail||'').toLowerCase())?team.find(u=>String(u.email||'').toLowerCase()===uq||(P&&P.ukey?P.ukey(u):'')===uq):null;
  // prototype: Start again resets this example only (the owner's whole setup, or just this team member)
  X.resetButton(member?'this team member’s setup':d.name+'’s setup',()=>{ const o=all(), mk=String(member?member.email:'').toLowerCase();
    if(member){ if(o[d.id]&&o[d.id].users) delete o[d.id].users[mk]; put(o); if(legacyOrg) X.dropPeople('mojo',[mk]);
      else { const x=JSON.parse(localStorage.getItem('ms-dist-new')||'{}'), r=(x.items||[]).find(y=>y.id===d.id), t=r&&(r.team||[]).find(y=>String(y.email).toLowerCase()===mk); if(t){ t.status='invited'; localStorage.setItem('ms-dist-new',JSON.stringify(x)); } } return; }
    delete o[d.id]; put(o); const x=JSON.parse(localStorage.getItem('ms-dist-new')||'{}');
    if(d._seed||d.id==='mega-merchandise') x.items=(x.items||[]).filter(y=>y.id!==d.id);
    else (x.items||[]).filter(y=>y.id===d.id).forEach(r=>{ r.status='invited'; (r.team||[]).forEach(t=>{ if(t.status!=='active') t.status='waiting'; }); });
    localStorage.setItem('ms-dist-new',JSON.stringify(x)); try{ localStorage.setItem('ms-donb-latest',d.id); }catch(e){} });
  if((uq&&!member&&uq!==String(d.ownerEmail||'').toLowerCase())||(legacyOrg&&!member)||(member&&legacyOrg&&member.status!=='invited'&&!((all()[d.id]||{}).users||{})[String(member.email||'').toLowerCase()])){ root.innerHTML='<main class="ob-main"><section class="ob-card"><h2>This invitation isn’t valid</h2><p class="ob-lede">'+(member&&member.status==='active'?'It has already been accepted. Sign in instead.':'The link may be incomplete, or the invitation was withdrawn. Ask whoever invited you to send a new one.')+'</p></section></main>'; return; }
  const owner={n:d.owner||[W0.first,W0.last].filter(Boolean).join(' '),email:d.ownerEmail||W0.email||'',tel:d.ownerTel||W0.tel||'',title:d.ownerTitle||'',photo:d.ownerPhoto||''};
  const me=member?Object.assign({n:'',title:member.role},member):owner, ukey=String(me.email||'owner').toLowerCase();
  const U=()=>{ const s=S(); return (s.users||{})[ukey]||{steps:{}}; }, setU=(k,v)=>{ const o=all(); const u=o[d.id].users[ukey]=o[d.id].users[ukey]||{steps:{}}; u[k]=v; put(o); };
  // from the plan data (admin-data.js): [price, included seats, rate per extra seat]
  const PLANS={}; (A.plans||[]).forEach(p=>{ PLANS[p.name]=[p.price,p.seats,p.overage]; }); if(!PLANS.Growth) PLANS.Growth=['£750',8,100];
  const slug=String(d.name||'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').replace(/-?(ltd|limited|uk)$/,'');
  // [key, label, org step, required]
  const STEPS=member?[['welcome','Welcome',0,0],['you','Your details',0,1],['notify','Notifications',0,0],['finish','Done',0,0]]
    :[['welcome','Welcome',0,0],['you','Your details',0,1],['notify','Notifications',0,0],['company','Company & billing',1,1],['plan','Plan & payment',1,1],['brand','Brand',1,1],['domain','Store address',1,1],['team','Your team',1,0],['email','Email sending domain',1,0],['finish','Done',0,0]];
  const SHORT={you:'Your details',notify:'Notifications',company:'Company',plan:'Plan',brand:'Brand',domain:'Store address',team:'Team',email:'Email domain'};
  const W={pay:(S().payment||{}).method||'card',sub:(S().domain||{}).sub||slug,own:(S().domain||{}).own||'',plan:d.plan||'Growth',brandEdit:false,ir:'Account Manager'};
  const f=(k,l,v,o)=>fld(k,l,v,o);
  // what each role can and can’t do (people.js PERMS), shown as ticks like the customer onboarding
  const ROLES=[['Admin','Runs the account: billing, settings, team',['Invite people, change roles and teams','Company details, brand and store settings','Change the product range','See costs, margin and invoices','Assign leads'],['Plan changes and closing the account are for the Owner']],
    ['Sales Manager','An Account Manager who also sees the team’s sales and profit',['Everything an Account Manager can do','See the team’s sales and profit'],['Can’t change the product range','Can’t manage people or settings']],
    ['Account Manager','Looks after customers, quotes and orders',['Customers, quotes, projects and orders','Approve quotes and orders','See costs and margin on their orders','Ask Finance to change credit terms'],['Can’t see the team’s sales and profit','Can’t change the product range or settings']],
    ['Studio / Designer','Artwork and proofs',['Artwork, visuals and proofs','Ask for range changes (an Admin approves)'],['Can’t see costs, margin or invoices','Can’t manage people or settings']],
    ['Production Manager','Suppliers, production and delivery',['Purchase orders, production and delivery','See costs and margin on orders'],['Can’t see invoices or change credit terms','Can’t manage people or settings']],
    ['Finance User','Invoices, payments and credit terms sign-off',['Invoices, payments and statements','Change credit limits and payment terms','See costs, margin and the team’s sales'],['Can’t approve quotes and orders','Can’t manage people or settings']]];
  const isFin=/finance|admin|owner/i.test(me.role||'Admin')||!member, isSales=/account|sales|admin|owner/i.test(me.role||'Admin')||!member;
  const poss=n=>String(n||'')+(/s$/i.test(String(n||''))?'’':'’s');
  const done=k=>{ const st=STEPS.find(s=>s[0]===k); if(!st) return false; if(k==='you'&&!member&&S().steps.you) return true; return !!(st[2]?S().steps[k]:U().steps[k]); };
  const mark=(k,sk)=>{ const st=STEPS.find(s=>s[0]===k), o=all(), at={by:me.n,at:new Date().toISOString(),skipped:!!sk};
    if(st&&st[2]) o[d.id].steps[k]=at; else { const u=o[d.id].users[ukey]=o[d.id].users[ukey]||{steps:{}}; u.steps[k]=at; } if(k==='you'&&!member) o[d.id].steps.you=at; put(o); };
  const notifyAdmin=(title,body)=>{ try{ if(window.MSNOTIF) MSNOTIF.push('admin',{ev:'dist_new',title,body,href:'Merchsmith Admin.html#nav=distributors'}); }catch(e){} };
  const people=()=>(d.team||[]).filter(u=>String(u.email||'').toLowerCase()!==String(owner.email).toLowerCase());
  const hasBrand=()=>!!(logoFull()||logoSq()||(d.brand&&d.brand.colours));

  function pv(){ const L=logoFull()||logoSq(); return `<div class="pvh" style="background:${esc(brand.primary)}">${L?`<img src="${esc(L)}" alt="">`:`<b>${esc(d.name)}</b>`}<i></i><i></i></div><div class="pvb" style="background:${esc(brand.secondary)};color:${esc(brand.ink)}"><span class="pvbd" style="background:${esc(brand.accent)}">New</span><h5 style="color:${esc(brand.ink)}">Branded merch, sorted.</h5><p>${esc(d.name)} store</p><span class="pvbt" style="background:${esc(brand.primary)}">Shop products</span></div>`; }
  function body(k){ const s=S();
    if(k==='welcome'){ if(member) return `<div class="ob-hero"><span class="ob-kick">Welcome to ${esc(d.name)}</span><h1>Hi ${esc(N?N.greet(me):String(me.n||'there').split(' ')[0])}, you’re joining ${esc(d.name)}.</h1>
        <p>${live()?esc(owner.n)+' has invited you to '+esc(poss(d.name))+' merchandise platform as <b>'+esc(member.role)+'</b>. Add your details and choose how you’d like to hear about things. It takes about 2 minutes.':esc(poss(d.name))+' platform isn’t live yet. '+esc(owner.n)+' is still setting it up; you’ll get an email as soon as it’s ready.'}</p></div>`;
      return `<div class="ob-hero"><span class="ob-kick">Welcome to Merchsmith</span><h1>Hi ${esc(N?N.greet(owner):String(owner.n).split(' ')[0])}, let’s get ${esc(d.name)} live.</h1><p>This is your own branded merchandise platform: your store, your customers and your suppliers in one place. We’ve already set it up in your brand. Setup takes about 15 minutes, and your store goes live once your details, plan and payment, brand and store address are done.</p>
      <div class="ob-note">${X.contactCard(contact,'your Merchsmith contact')}<p>“Welcome! I’ll help you get set up. You’ll find my details at the end if you’d like a call.”</p></div></div>`; }
    if(k==='you') return X.youHTML(me,!done('you'),member?'Shown to your colleagues, your customers and your suppliers.':'You’re the owner and first Admin for '+esc(d.name)+'. Customers and suppliers see your name and photo.');
    if(k==='notify'){ const p=U().prefs||{}, on=(x,def)=>p[x]===undefined?def:p[x];
      return `<h2>How should we keep you posted?</h2><p class="ob-lede">You can change these any time in your profile.</p><div class="ob-togs">
        ${isSales?tog('n_lead','New enquiries and leads','Someone asks for a quote or fills in your contact form',on('n_lead',1)):''}
        ${isSales?tog('n_cust','Customer orders and approvals','Orders placed, proofs approved or sent back',on('n_cust',1)):''}
        ${tog('n_sup','Supplier updates','Proofs uploaded, dispatch, delays',on('n_sup',1))}
        ${isFin?tog('n_inv','Supplier invoices to approve','Including any that don’t match the purchase order',on('n_inv',!member||/finance/i.test(me.role||''))):''}
        ${isSales?tog('n_onb','Customers finishing setup','When a customer you invited is ready to order',on('n_onb',1)):''}
        ${tog('n_chat','Messages','Chat and @mentions',on('n_chat',1))}${tog('n_digest','One daily summary email instead of individual emails','',on('n_digest',0))}</div>`; }
    if(k==='company') return `<h2>Company & billing</h2><p class="ob-lede">Shown on your invoices to customers and on Merchsmith’s invoices to you.</p><div class="ob-grid">${f('cname','Company name',d.name,{req:1})}${f('legal','Legal name',d.legalName||'',{ph:'e.g. Brightside Promo Ltd'})}${f('cno','Company number',d.companyNo||'')}${f('vat','VAT number',d.vat||'')}</div><div class="ob-sub">Billing address</div><div data-addr>${AD?AD.fieldsHTML(AD.of(W0.addr&&AD.has(W0.addr)?W0.addr:d)):''}</div>`;
    if(k==='plan'){ const [pr,seats]=PLANS[W.plan]||PLANS.Growth, tr=+d.trialDays||0;
      return `<h2>Plan & payment</h2><p class="ob-lede">Merchsmith set you up on the ${esc(d.plan||'Growth')} plan. You can change it here or later.</p>
      <div class="ob-plans">${Object.entries(PLANS).map(([p,[x,n]])=>`<button type="button" class="ob-plan${W.plan===p?' on':''}" data-plan="${p}"><b>${p}</b><span>${x} / month</span><small>${n} seats included · then £${PLANS[p][2]} per extra seat</small></button>`).join('')}</div>
      <p class="ob-sm">Your first month (${pr}) and the one-off onboarding fee (${esc(FEE)} + VAT where it applies, non-refundable) are charged today, when you set up payment. After that you’re charged ${pr} monthly in advance on the ${new Date().getDate()}${['th','st','nd','rd'][((new Date().getDate()%100-20)%10+10)%10<4&&!(new Date().getDate()>10&&new Date().getDate()<14)?(new Date().getDate()%10):0]||'th'} of each month. 1 month minimum.</p>
      <div class="ob-sub">Payment method</div><div class="ob-seg"><button type="button" class="${W.pay==='card'?'on':''}" data-pay="card">Card</button><button type="button" class="${W.pay==='dd'?'on':''}" data-pay="dd">Direct Debit</button></div>
      ${W.pay==='card'?`<div class="ob-stripe"><div class="ob-grid">${f('cn','Card number','',{req:1,ph:'1234 1234 1234 1234',w:1})}${f('ce','Expiry','',{req:1,ph:'MM / YY'})}${f('cc','CVC','',{req:1,ph:'123'})}</div><small>Secured by Stripe · prototype, no card is charged</small></div>`
        :`<div class="ob-stripe"><div class="ob-grid">${f('an','Account holder','',{req:1,w:1})}${f('sc','Sort code','',{req:1,ph:'00-00-00'})}${f('ac','Account number','',{req:1,ph:'8 digits'})}</div><label class="ob-tog"><input type="checkbox" data-o="ddok"><span><b>I’m the account holder and can authorise Direct Debits on my own</b><small>Protected by the Direct Debit Guarantee · prototype, no mandate is created</small></span></label></div>`}
      ${window.MSPTERMS?MSPTERMS.checkbox('distributor',d.name,!!S().terms):`<label class="ob-tog"><input type="checkbox" data-o="tcs"${S().terms?' checked':''}><span><b>I agree to the Merchsmith Distributor Agreement</b></span></label>`}<p class="ob-sm" style="margin:4px 0 0">Minimum term of 1 month, charged from setup on day 1. Then charged 1 month in advance every month until cancelled.</p>`; }

    if(k==='brand'){ const ready=hasBrand(); if(ready&&!W.brandEdit) return `<h2>Your brand</h2><p class="ob-lede">${esc(contact.n.split(' ')[0])} at Merchsmith set this up from your website. It styles your whole platform: your store, your customers’ view and your emails. Check it looks right.</p>
        <div class="ob-brand"><div><div class="ob-sub">Logos</div><div class="dob-logos">${[['Square logo',logoSq(),'sq'],['Full logo',logoFull(),'']].map(([l,v,c])=>`<div><small class="ob-sm">${l}</small><div class="ob-drop ${c}${logoTone(c?'logoSq':'logoFull')==='white'?' tone-white':''}" style="cursor:default">${v?`<img src="${esc(v)}" alt="" style="${X.toneCss(logoTone(c?'logoSq':'logoFull'))}">`:'<span>Not added yet</span>'}</div></div>`).join('')}</div>
          <div class="ob-sub" style="margin-top:14px">Colourway</div><div class="ob-cols">${[['primary','Primary'],['secondary','Secondary'],['accent','Accent'],['ink','Text']].map(([c,l])=>`<div class="ob-col"><span class="sw" style="background:${esc(brand[c])}"></span><b>${l}</b><code>${esc(brand[c].toUpperCase())}</code></div>`).join('')}</div>
          <button class="ob-btn ghost" data-bedit style="margin-top:14px;align-self:flex-start">Change something</button></div>
          <div><div class="ob-sub">How your store looks</div><div class="ob-pv" data-pv>${pv()}</div><p class="ob-sm" style="margin-top:8px">The platform around this page is already wearing it.</p></div></div>`;
      return `<h2>Your brand</h2><p class="ob-lede">${ready?'Change anything that isn’t right. '+esc(contact.n.split(' ')[0])+' will be told.':'Add your logo and colours. This styles your store, your customers’ view and your emails.'}</p>
      <div class="ob-brand"><div><div class="dob-logos">${[['logoSq','Square logo','Lists, chat, avatars','sq'],['logoFull','Full logo','Header, store, PDFs','']].map(([key,l,h,c])=>X.logoHTML({key,label:l,hint:h,cls:c,src:key==='logoSq'?logoSq():logoFull(),tone:logoTone(key),white:WHITE[key]})).join('')}</div>
        <div class="ob-sub" style="margin-top:14px">Colourway</div><div class="ob-cols">${[['primary','Primary'],['secondary','Secondary'],['accent','Accent'],['ink','Text']].map(([c,l])=>`<label class="ob-col"><span class="sw" style="background:${esc(brand[c])}"><input type="color" data-bc="${c}" value="${esc(brand[c])}"></span><b>${l}</b><code>${esc(brand[c].toUpperCase())}</code></label>`).join('')}</div></div>
        <div><div class="ob-sub">Preview</div><div class="ob-pv" data-pv>${pv()}</div></div></div>`; }
    if(k==='domain') return `<h2>Your store address</h2><p class="ob-lede">Your customers will use this to reach your store. You can add your own domain now or later.</p>
      <label class="ob-f"><span>Merchsmith address <em>*</em></span><div class="ob-dom"><input data-o="sub" value="${esc(W.sub)}"><span>.merchsmith.shop</span></div></label><p class="ob-sm" data-subok></p>
      <div class="ob-sub">Your own domain <small>optional</small></div>${f('own','Domain',W.own,{ph:'hub.megamerchandise.co.uk'})}<p class="ob-sm">We’ll show you the DNS record to add. Your Merchsmith address keeps working until it’s connected.</p>`;

    if(k==='team'){ const P=people(), [,seats]=PLANS[W.plan]||PLANS.Growth;
      return `<h2>Your team</h2><p class="ob-lede">Each person is a seat on your plan (${seats} included). Invitations go out as soon as ${esc(d.name)} is live, so nobody lands on a half-built platform.</p>
      ${P.length?`<div class="ob-addrs">${P.map(u=>`<div class="ob-addr"><b>${esc(u.email)}</b><span>${esc(u.role)} · ${u.status==='active'?'joined':u.status==='invited'?'invited':'invited when you go live'}${u.by==='merchsmith'||u._fromInvite?' · added by Merchsmith':''}</span></div>`).join('')}</div>`:''}
      ${P.some(u=>/finance/i.test(u.role))?'':'<div class="ob-info"><b>Add a Finance user</b> so supplier invoices and customer credit terms can be signed off.</div>'}
      <div class="ob-grid ob-inv">${f('ie','Email','',{type:'email'})}<label class="ob-f"><span>Role</span><select data-o="ir">${ROLES.map(([r])=>`<option${r===W.ir?' selected':''}>${r}</option>`).join('')}</select></label><button class="ob-btn ghost" data-invite>Add</button></div><p class="ob-err" data-ierr hidden></p>
      <div class="ob-roles">${ROLES.map(([r,x,can,cant])=>`<div class="ob-role${W.ir===r?' on':''}" data-rpick="${esc(r)}"><b>${r}</b><small>${x}</small><ul>${can.map(y=>`<li>${y}</li>`).join('')}${cant.map(y=>`<li class="no">${y}</li>`).join('')}</ul></div>`).join('')}</div>`; }
    if(k==='email'){ const dm=(d.domain||slug+'.co.uk').replace(/^shop\./,''); return `<h2>Email sending domain</h2><p class="ob-lede">Send order, proof and invoice emails from your own address instead of Merchsmith’s. You can skip this and do it later in Emails.</p>
      <div class="ob-dns">${[['TXT','@','v=spf1 include:spf.merchsmith-mail.com ~all'],['CNAME','ms1._domainkey','ms1.dkim.merchsmith-mail.com'],['CNAME','ms2._domainkey','ms2.dkim.merchsmith-mail.com'],['TXT','_dmarc','v=DMARC1; p=none']].map(([t,h,v])=>`<div><span>${t}</span><b>${h}</b><code>${v}</code></div>`).join('')}</div><p class="ob-sm">Add these where you manage ${esc(dm)}, then continue. We’ll check them in the background.</p>`; }

    // finish
    const ready=REQ.every(x=>s.steps[x]);
    if(member) return `<div class="ob-hero">${X.DONE_IC}<span class="ob-kick">All set</span><h1>You’re in, ${esc(N?N.greet(me):String(me.n).split(' ')[0])}.</h1><p>Welcome to ${esc(d.name)}. Your account is ready.</p>
      ${X.tourCTA('your dashboard, leads, store, projects, orders, customers and suppliers, chat and finance',d.name)}</div>`;
    return `<div class="ob-hero">${ready?X.DONE_IC:''}<span class="ob-kick">${ready?'You’re live':'Nearly there'}</span><h1>${ready?esc(d.name)+' is live.':'A few steps left before you go live.'}</h1>
      <p>${ready?'Your store is live at <b>'+esc(W.sub)+'.merchsmith.shop</b>'+(W.own?' (and '+esc(W.own)+' once DNS is connected)':'')+'.'+(people().length?' '+people().length+' '+(people().length===1?'person has':'people have')+' been sent their invitation.':''):'Your store stays offline until your details, company, plan and payment, brand and store address are done.'}</p>
      <ul class="ob-sum">${STEPS.filter(x=>!['welcome','finish'].includes(x[0])).map(([x,l])=>{ const v=x==='notify'?U().steps.notify:s.steps[x]; return `<li class="${v&&!v.skipped?'ok':''}"><i>${v&&!v.skipped?'✓':''}</i>${l}${v&&v.skipped?' <small>skipped</small>':''}</li>`; }).join('')}</ul>
      ${ready?X.tourCTA('your dashboard, leads, store, projects, orders, customers and suppliers, chat, finance and settings',d.name)+`
      <div class="ob-next"><span class="ob-kick">What to do first</span>${[['Merchsmith Organisations.html#tab=suppliers','Connect your suppliers','Order from them and get their products in your range'],['Merchsmith Distributor Settings.html#tab=storerange','Build your product range','Choose the products your customers see'],['Merchsmith Distributor Settings.html#tab=storehome','Set up your store home','Banners, featured products and collections'],['Merchsmith Distributor Settings.html#tab=footer','Your footer & pages','Contact details, About us, terms and privacy'],['Merchsmith Distributor Settings.html#tab=markup','Your mark-ups','How your prices are worked out from supplier costs'],['Merchsmith Finance.html#tab=billing&sub=int','Your integrations','Accounts software and card payments'],['Merchsmith Organisations.html#tab=customers','Invite your first customer','They get a store in your brand']].map(([h,b,x])=>`<a href="${h}"><b>${b}</b><small>${x}</small></a>`).join('')}</div>`:`<div class="ob-row"><button class="ob-btn" data-firstmissing>Finish setting up</button></div>`}
      <div class="ob-note big"><span class="ob-kick">Meet your Merchsmith contact</span>${X.contactCard(contact,'Merchsmith')}<p>“Book a call and I’ll walk you through building your range and inviting customers.”</p>
        <div class="ob-row"><a class="ob-btn" href="Merchsmith Calendar.html#tab=cal">Book a call</a>${contact.email?`<a class="ob-btn ghost" href="mailto:${esc(contact.email)}">Email ${esc(contact.n.split(' ')[0])}</a>`:''}</div></div></div>`; }

  const g=k=>{ const e=root.querySelector(`[data-o="${k}"]`); return e?(e.type==='checkbox'?e.checked:e.value.trim()):''; };
  const E=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function val(k){ if(k==='welcome'&&member&&!live()) return 'You can carry on once '+d.name+' is live.';
    if(k==='you') return X.youValid(root,!done('you'));
    if(k==='company'){ if(!g('cname')) return 'Add your company name.'; if(AD){ const e=AD.validate(AD.read(root.querySelector('[data-addr]')),'Billing address'); if(e.length) return e[0].charAt(0).toUpperCase()+e[0].slice(1); } }
    if(k==='plan'){ if(!g('tcs')) return 'Please agree to the Distributor Agreement to continue.'; if(W.pay==='card'){ if(g('cn').replace(/\D/g,'').length<15) return 'Enter the card number.'; if(!/^\d{2}\s*\/\s*\d{2}$/.test(g('ce'))) return 'Enter the expiry as MM / YY.'; if(!/^\d{3,4}$/.test(g('cc'))) return 'Enter the CVC.'; } else { if(!g('an')) return 'Add the account holder.'; if(g('sc').replace(/\D/g,'').length!==6) return 'The sort code should be 6 digits.'; if(g('ac').replace(/\D/g,'').length!==8) return 'The account number should be 8 digits.'; if(!g('ddok')) return 'Confirm you can authorise the Direct Debit.'; } }
    if(k==='domain'){ if(!/^[a-z0-9](?:[a-z0-9-]{1,40}[a-z0-9])$/.test(W.sub)) return 'Use 3–42 lowercase letters, numbers or hyphens for your address.'; if(A.distributors.some(x=>x.id!==d.id&&String(x.domain||'').startsWith(W.sub+'.'))) return W.sub+' is taken. Try another.'; if(W.own&&!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(W.own)) return 'That domain doesn’t look right.'; }
    if(k==='brand'&&!(logoFull()||logoSq())) return 'Add your logo. It goes on your store, your customers’ platform and your PDFs.';
    return ''; }
  function saveDist(){ try{ const s=JSON.parse(localStorage.getItem('ms-dist-new')||'{}'); const r=(s.items||[]).find(x=>x.id===d.id); if(r){ Object.assign(r,d); localStorage.setItem('ms-dist-new',JSON.stringify(s)); } }catch(e){} }
  function saveStep(k){
    if(k==='you'){ X.youRead(root,me); if(member){ if(legacyOrg&&P){ const f={n:me.n,title:me.title,tel:me.tel,email:me.email}; if(me.firstName) Object.assign(f,{firstName:me.firstName,lastName:me.lastName}); if(me.photo) f.photo=me.photo; P.saveUser('mojo',member,f); if(member.status==='invited') P.setStatus('mojo',member,'active'); } Object.assign(member,me,{status:'active'}); } else { d.owner=me.n; d.ownerEmail=me.email; d.ownerTitle=me.title; d.ownerTel=me.tel; if(me.photo) d.ownerPhoto=me.photo; } }
    if(k==='notify') setU('prefs',{lead:g('n_lead'),cust:g('n_cust'),sup:g('n_sup'),inv:g('n_inv'),onb:g('n_onb'),chat:g('n_chat'),digest:g('n_digest')});
    if(k==='company'){ Object.assign(d,{name:g('cname'),legalName:g('legal'),companyNo:g('cno'),vat:g('vat')},AD?Object.assign(AD.read(root.querySelector('[data-addr]')),{address:AD.text(AD.read(root.querySelector('[data-addr]')))}):{}); }
    if(k==='plan'){ d.plan=W.plan; setS('terms',{accepted:true,by:owner.n,at:new Date().toISOString(),version:window.MSPTERMS?MSPTERMS.version('distributor'):'1.0',doc:'Distributor Agreement',minMonths:1,billing:'monthly in advance from day 1'}); if(window.MSPTERMS) MSPTERMS.accept('distributor',d.name,{n:owner.n,title:d.ownerTitle}); setS('payment',W.pay==='card'?{method:'card',last4:g('cn').replace(/\D/g,'').slice(-4),at:new Date().toISOString()}:{method:'dd',last4:g('ac').slice(-4),at:new Date().toISOString()}); }
    if(k==='brand'){ d.brand=Object.assign({},d.brand||{},{colours:Object.assign({},brand)}); if(W.brandDirty){ setS('brandChanged',{by:me.n,at:new Date().toISOString()}); notifyAdmin(d.name+' changed their brand',me.n+' changed the logo or colours Merchsmith set up.'); W.brandDirty=false; } }
    if(k==='domain'){ setS('domain',{sub:W.sub,own:W.own}); }
    saveDist(); }
  function finish(){ const o=all(), s=o[d.id];
    if(member){ return; }
    if(REQ.every(x=>s.steps[x])&&!s.finished){ s.finished=new Date().toISOString(); put(o); d.status='active';
      (d.team||[]).forEach(u=>{ if(u.status==='waiting'){ u.status='invited'; u.invitedAt=new Date().toISOString(); } });
      try{ const x=JSON.parse(localStorage.getItem('ms-dist-new')||'{}'); const r=(x.items||[]).find(y=>y.id===d.id); if(r){ r.status='active'; r.team=d.team; r.domain=W.sub+'.merchsmith.shop'; localStorage.setItem('ms-dist-new',JSON.stringify(x)); } }catch(e){}
      notifyAdmin(d.name+' is live','Onboarding finished by '+owner.n+'. Plan: '+d.plan+'. Onboarding owner: '+contact.n+'.'+(people().length?' '+people().length+' team invitation(s) sent.':'')); } }
  function nextLabel(k){ if(k==='welcome') return member?'Get started':(done('you')?'Continue':'Accept invitation'); if(k==='plan') return W.pay==='card'?'Save card':'Set up Direct Debit'; if(k==='brand') return hasBrand()&&!W.brandEdit?'Looks right':'Continue'; if(k==='email') return 'I’ve added these'; return 'Continue'; }
  function wire(k,api){ const $=s=>root.querySelector(s); if(AD) AD.wire(root);
    if(k==='you') X.youWire(root,me,api.err);
    root.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{ W.plan=b.dataset.plan; api.draw(); });
    root.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{ W.pay=b.dataset.pay; api.draw(); });
    const sb=$('[data-o="sub"]'); if(sb){ const chk=()=>{ W.sub=sb.value.toLowerCase().replace(/[^a-z0-9-]/g,''); const ok=$('[data-subok]'); ok.textContent=W.sub?'Your store: '+W.sub+'.merchsmith.shop':''; }; sb.oninput=chk; chk(); }
    const ow=$('[data-o="own"]'); if(ow) ow.oninput=()=>W.own=ow.value.trim().toLowerCase();
    const be=$('[data-bedit]'); if(be) be.onclick=()=>{ W.brandEdit=true; api.draw(); };
    const setLogo=(key,url)=>{ d.brand=Object.assign({},d.brand||{},{[key]:url}); if(key==='logoSq') d.logoSq=url; d.logo=d.brand.logoFull||d.brand.logoSq||url; W.brandDirty=true; saveDist(); applyChrome(); };
    X.wireLogos(root,{src:k=>k==='logoSq'?logoSq():logoFull(),set:setLogo,label:k=>k==='logoSq'?'Square logo':'Full logo',white:(k,v)=>{ WHITE[k]=v; },
      tone:(k,t)=>{ d.brand=Object.assign({},d.brand||{},{logoTone:Object.assign({},(d.brand||{}).logoTone||{},{[k]:t})}); W.brandDirty=true; saveDist(); },redraw:()=>api.draw()},api.err);
    root.querySelectorAll('[data-bc]').forEach(inp=>inp.oninput=()=>{ brand[inp.dataset.bc]=inp.value; inp.parentElement.style.background=inp.value; inp.closest('.ob-col').querySelector('code').textContent=inp.value.toUpperCase(); $('[data-pv]').innerHTML=pv(); W.brandDirty=true; X.setColours(brand); });
    root.querySelectorAll('[data-rpick]').forEach(b=>b.onclick=()=>{ W.ir=b.dataset.rpick; const s=$('[data-o="ir"]'); if(s) s.value=W.ir; root.querySelectorAll('[data-rpick]').forEach(x=>x.classList.toggle('on',x===b)); });
    const irs=$('[data-o="ir"]'); if(irs) irs.onchange=()=>{ W.ir=irs.value; root.querySelectorAll('[data-rpick]').forEach(x=>x.classList.toggle('on',x.dataset.rpick===irs.value)); };
    const iv=$('[data-invite]'); if(iv) iv.onclick=()=>{ const e=g('ie'), ie=$('[data-ierr]'); if(!E.test(e)){ ie.hidden=false; ie.textContent='Enter a valid email.'; return; }
      if(people().some(u=>String(u.email).toLowerCase()===e.toLowerCase())||e.toLowerCase()===String(owner.email).toLowerCase()){ ie.hidden=false; ie.textContent=e+' is already on your team.'; return; }
      d.team=(d.team||[]).concat([{n:e.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,x=>x.toUpperCase()),email:e,role:W.ir,status:live()?'invited':'waiting'}]); saveDist(); api.draw(); };
    const fm=$('[data-firstmissing]'); if(fm) fm.onclick=()=>{ const n=STEPS.findIndex(s=>REQ.includes(s[0])&&!S().steps[s[0]]); if(n>0){ api.go(n-api.index()); } };
    if(k==='finish') X.wireTour(root,'distributor',d.id,d.name,me.n); }
  function applyChrome(){ if(legacyOrg){ const av=document.getElementById('hav'); if(av) av.textContent=X.ini(me.n); return; } X.setColours(brand); const L=logoFull()||logoSq(); X.setLockup(`<span class="msid-lock"><span class="msid-logo">${L?`<img class="msid-logoimg" src="${esc(L)}" alt="${esc(d.name)}" style="height:28px;width:auto;display:block;filter:brightness(0) invert(1)">`:`<span class="msid-mojo">${esc(d.name)}</span>`}</span></span>`);
    const av=document.getElementById('hav'); if(av) av.textContent=X.ini(me.n); }
  applyChrome(); window.addEventListener('ms-identity-change',()=>setTimeout(()=>{ if(!legacyOrg) X.setColours(brand); },60));
  X.start({root,steps:STEPS,short:SHORT,colours:brand,minutes:member?2:15,lockText:'Dashboard, leads, store, projects, orders, customers and suppliers unlock as soon as you’ve finished setting up.',
    kick:(f,l)=>l?(member?'You’re in':'Setup complete'):(member?'Joining '+d.name:'Setting up '+d.name), tag:()=>'For '+d.name, body, validate:val, save:saveStep, done, mark, nextLabel, hold:k=>k==='welcome'&&member&&!live(), onFinish:finish, wire});
})();
