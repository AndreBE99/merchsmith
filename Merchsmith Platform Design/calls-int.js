/* ============================================================
   calls-int.js — Calls › Integrations (Nov 2026). Bring-your-own phone provider, every plan.
   Each distributor signs up with a phone provider themselves (they pay it directly) and links
   that account to Merchsmith. Merchsmith never carries audio: it reads call events, recordings and
   transcripts from the provider, and starts calls through the provider (click-to-call / embedded dialler).
   Distributor view: pick a provider → sign in at the provider (OAuth) → match users → options → status.
   Platform Admin view: provider catalogue (availability), every distributor's connection, policy,
   and developer notes. See HANDOVER.md "Calls integrations".
   PROTOTYPE: no OAuth, no webhooks. The sign-in is simulated.
   Store: localStorage 'ms-calls-int' = { prov:{id:status}, policy:{}, conn:{distId:{...}} }
   window.MSCALLINT: render(el) · connection(distId) · banner()
   ============================================================ */
window.MSCALLINT=window.MSCALLINT||(function(){
  const KEY='ms-calls-int', ME_DIST='acme';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const isAdmin=()=>!!(window.MSID&&MSID.current&&MSID.current()==='admin');
  const fD=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const ago=d=>{ const m=Math.round((Date.now()-new Date(d))/60000); return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago'; };
  const toast=t=>{ let el=document.querySelector('.cli-toast'); if(!el){ el=document.createElement('div'); el.className='cli-toast'; document.body.appendChild(el); } el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2600); };

  // ---- provider catalogue (generic letter tiles, not the providers' logos) ----
  // Launch: RingCentral (built first: Mojo uses it) + Aircall offered; logos from each provider (assets/providers/).
  // Merchsmith itself links its own provider the same way (conn key 'merchsmith'). Calls is in every plan.
  // Launch: Aircall + RingCentral offered; the rest Hidden until built (see Merchsmith Calls Plan.dc.html). Platform Admin can change each.
  const CAPS={log:'Call log',c2c:'Click-to-call',dialler:'Dialler inside Merchsmith',rec:'Recordings',tr:'Transcripts',sum:'AI summaries',sms:'SMS'};
  const PROVIDERS=[
    {id:'ringcentral',name:'RingCentral',ini:'RC',col:'#f27d00',def:'live',first:true,logo:'assets/providers/ringcentral.png',lh:.72,caps:['log','c2c','dialler','rec','tr','sms'],
      blurb:'Large business phone platform with a mature developer programme.',
      dev:'BUILD FIRST: Mojo Promotions (first distributor) and the pilot run on RingCentral. OAuth app on the RingCentral developer portal; the app must pass production review before it can be used on customer accounts. Webhook subscriptions expire and must be renewed. Embeddable dialler widget can sit inside our pages. Transcripts depend on the customer\'s plan.'},
    {id:'aircall',name:'Aircall',ini:'Ai',col:'#00a37a',def:'live',logo:'assets/providers/aircall.png',lh:1,caps:['log','c2c','dialler','rec','tr','sum'],
      blurb:'Cloud phone system popular with UK sales and account teams. Built for integrations.',
      dev:'Second connector, after RingCentral. OAuth public app. Must be submitted to Aircall for review (Technology Partner programme) before other companies can connect; until approved it works only on our own test account. Webhooks for call.created / answered / ended / voicemail_left, recording and transcript URLs on the call object. Embeddable dialler available (Aircall Everywhere / Workspace SDK).'},
    {id:'dialpad',name:'Dialpad',ini:'Dp',col:'#6c4ce0',def:'off',caps:['log','c2c','rec','tr','sum','sms'],
      blurb:'Phone system with strong built-in AI transcription and call summaries.',
      dev:'OAuth app needs to be approved by Dialpad for use outside our own company. Call events via webhooks / event subscriptions; transcripts and AI summaries available on the call. Click-to-call through the API or the Dialpad app (no dialler embedded in our page).'},
    {id:'zoom',name:'Zoom Phone',ini:'Zm',col:'#1f6fe5',def:'off',caps:['log','c2c','rec','tr'],
      blurb:'Zoom\'s business phone system, common where Zoom is already used for meetings.',
      dev:'Zoom Marketplace OAuth app; publishing for other accounts needs Zoom\'s app review. Phone call logs, recordings and webhooks via the Phone API. Click-to-call opens the Zoom app on the user\'s device.'},
    {id:'8x8',name:'8x8',ini:'8x8',col:'#d81b3c',def:'off',caps:['log','c2c','rec'],
      blurb:'Business phone and contact centre platform used by many UK companies.',
      dev:'API keys / OAuth vary by 8x8 product (Work vs Contact Centre). Confirm which product distributors use before building. Call detail records and recordings available; check webhook coverage.'},
    {id:'teams',name:'Microsoft Teams Phone',ini:'Te',col:'#5b5fc7',def:'off',caps:['log','c2c'],
      blurb:'Calls through Microsoft Teams. Common for companies on Microsoft 365.',
      dev:'Hardest to integrate. Needs a Microsoft Entra app with admin consent; call records via Microsoft Graph are limited, and recordings normally need a certified compliance-recording partner. Plan as a later phase.'}];
  const UNSUPPORTED='BT Cloud Voice, Gamma Horizon and other carrier or reseller systems, and on-premise phone systems (PBX)';
  const STATUS={live:'Available',beta:'Beta',later:'Coming later',off:'Hidden'};

  const DEMO={ brightside:{provider:'aircall',account:'Brightside Promo',by:'Marcus Webb',at:'2026-10-02T10:14:00Z',state:'ok',last:Date.now()-14*60000,users:[7,9],calls:412},
    northstar:{provider:'ringcentral',account:'NorthStar Brand Co',by:'Lena Frost',at:'2026-09-11T15:40:00Z',state:'reauth',last:Date.now()-3*86400000,users:[15,18],calls:188},
    verde:{provider:'ringcentral',account:'Verde Eco Promo',by:'Priya Shah',at:'2026-11-03T09:05:00Z',state:'ok',last:Date.now()-2*3600000,users:[4,6],calls:57} };
  const DISTS=[['acme','Mojo Promotions'],['brightside','Brightside Promo'],['northstar','NorthStar Brand Co'],['kober','Köber Werbung'],['limelight','Limelight Gifts'],['pinnacle','Pinnacle Swag'],['verde','Verde Eco Promo'],['tartan','Tartan Trade Gifts'],['cobalt','Cobalt Brand Studio']];

  function db(){ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.prov=o.prov||{}; o.conn=o.conn||{};
    if(o.launchSet!==1){ o.prov={}; o.launchSet=1; }   // 18 Nov: launch line-up (Aircall + RingCentral only) replaces any earlier per-provider choices
    o.policy=Object.assign({requireRec:true,unmatched:'ask',keepMeta:2190,backfill:30},o.policy||{}); return o; }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} try{ window.dispatchEvent(new CustomEvent('ms-calls-change')); }catch(e){} }
  const pStatus=(o,p)=>o.prov[p.id]||p.def;
  const prov=id=>PROVIDERS.find(p=>p.id===id);
  const meKey=()=>isAdmin()?'merchsmith':ME_DIST, meName=k=>k==='merchsmith'?'Merchsmith':'Mojo Promotions', meDom=k=>k==='merchsmith'?'merchsmith.com':'mojopromotions.com';
  const connection=d=>{ const o=db(); return o.conn[d||meKey()]||null; };
  // logo in a white box when we have the provider's logo, else a letter tile
  const tile=(p,s)=>p.logo?`<span class="cli-lgbox" style="height:${s}px;padding:0 ${Math.round(s*.25)}px"><img src="${p.logo}" alt="${esc(p.name)}" style="height:${Math.round(s*.5*(p.lh||1))}px"></span>`:tileL(p,s);
  // logo standing in for logo + name (cards, tables); falls back to tile + bold name
  const nameMark=(p,h,s)=>p.logo?`<img class="cli-lg" src="${p.logo}" alt="${esc(p.name)}" style="height:${Math.round(h*(p.lh||1))}px">`:`${tileL(p,s)}<b>${esc(p.name)}</b>`;
  const tileL=(p,s)=>`<span class="cli-tile" style="background:${p.col};width:${s}px;height:${s}px;font-size:${Math.round(s*(p.ini.length>2?.3:.38))}px">${esc(p.ini)}</span>`;

  // colleagues in this distributor (Merchsmith users) for user matching
  function team(){ const M=window.MSChat; const me=M&&M.me?M.me():null; const cs=M&&M.contacts?M.contacts():[];
    const list=[me].concat(cs.filter(c=>me&&c.org===me.org&&c.id!==me.id)).filter(Boolean);
    return list.length?list:[{id:'u1',name:'Jess Doyle'},{id:'u2',name:'Sam Patel'},{id:'u3',name:'Amira Khan'}]; }
  const emailOf=(p,k)=>(p.email||(p.name.toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/\s+/,'.').replace(/\s+/g,'')+'@'+meDom(k||meKey())));
  const extOf=i=>200+i+1;

  // ================= DISTRIBUTOR =================
  function drawDist(el,who){ who=who||ME_DIST; const o=db(), c=o.conn[who];
    const avail=PROVIDERS.filter(p=>pStatus(o,p)!=='off');
    if(!c){ el.innerHTML=`<div class="cli">
      <div class="cli-hero"><div><h3>Connect your phone system</h3>
        <p>Merchsmith works with the phone provider you already use, or one you sign up to. Your provider carries the calls and bills you directly. Once linked, calls are logged against the right person, organisation and project, and you can call anyone from Merchsmith.</p></div>
        <ol class="cli-steps"><li><b>Choose your provider</b><span>Sign up with them first if you don’t have an account.</span></li><li><b>Sign in and approve</b><span>A phone system admin signs in at the provider and approves Merchsmith.</span></li><li><b>Match your team</b><span>We match people on your phone system to Merchsmith users by email.</span></li></ol></div>
      <div class="cli-grid">${avail.map(p=>{ const st=pStatus(o,p); return `<div class="cli-pv${st==='later'?' later':''}">
        <div class="cli-pvh">${nameMark(p,30,40)}<div>${st==='beta'?'<span class="cli-tag">Beta</span>':''}${st==='later'?'<span class="cli-tag">Coming later</span>':''}</div></div>
        <p>${esc(p.blurb)}</p><div class="cli-caps">${p.caps.map(k=>`<span>${CAPS[k]}</span>`).join('')}</div>
        ${st==='later'?'<button class="pp-btn ghost sm" data-notify="'+p.id+'">Tell me when it’s ready</button>':`<button class="pp-btn sm" data-connect="${p.id}">Connect ${esc(p.name)}</button>`}</div>`; }).join('')}</div>
      <p class="cll-sm">Not listed: ${UNSUPPORTED}. These don’t offer the access Merchsmith needs. You can keep using them for calls, but they won’t link to Merchsmith.</p></div>`;
      el.querySelectorAll('[data-connect]').forEach(b=>b.onclick=()=>connectFlow(prov(b.dataset.connect),()=>drawDist(el,who),false,who));
      el.querySelectorAll('[data-notify]').forEach(b=>b.onclick=()=>toast('We’ll let you know when '+prov(b.dataset.notify).name+' is available'));
      return; }
    const p=prov(c.provider), T=team();
    const okRow=c.state==='ok';
    el.innerHTML=`<div class="cli">
      <div class="cli-conn ${okRow?'ok':'bad'}">${tile(p,48)}<div class="cli-cm"><b>${esc(p.name)} · ${esc(c.account)}</b>
        <span>${okRow?'Connected':'Needs reconnecting'} · linked by ${esc(c.by)} on ${fD(c.at)} · last call event ${ago(c.last||c.at)}</span></div>
        <div class="cli-ca">${okRow?'':'<button class="pp-btn sm" data-reauth>Reconnect</button>'}<button class="pp-btn ghost sm" data-test>Send a test event</button><button class="pp-btn ghost sm" data-disc>Disconnect</button></div></div>
      ${okRow?'<button class="pp-link cli-proto" data-break>Prototype: simulate a broken connection</button>':''}
      ${okRow?'':`<div class="cli-warn"><b>Calls aren’t being logged.</b> ${esc(p.name)} stopped accepting Merchsmith’s access, usually because the admin who connected it left or changed their password. A phone system admin needs to reconnect.</div>`}
      <div class="cll-set">
        <div class="cll-panel"><h3>Your team</h3><p class="cll-sm" style="margin:0">Matched by email. Calls are logged to the matched Merchsmith user; unmatched people’s calls go to the shared log.</p>
          <table class="cli-tb"><thead><tr><th>Merchsmith user</th><th>${esc(p.name)} user</th></tr></thead><tbody>${T.map((u,i)=>{ const m=c.map&&c.map[u.id]!=null?c.map[u.id]:''; return `<tr><td>${esc(u.name)}</td><td><select data-map="${esc(u.id)}"><option value="">Not on the phone system</option>${T.map((v,j)=>`<option value="${esc(emailOf(v,who))}"${m===emailOf(v,who)?' selected':''}>${esc(emailOf(v,who))} · ext ${extOf(j)}</option>`).join('')}</select></td></tr>`; }).join('')}</tbody></table></div>
        <div class="cll-panel"><h3>Options</h3>
          <label class="cll-f"><span>Calls from numbers we don’t recognise</span><select data-opt="unmatched">${[['ask','Log them and offer to create a contact'],['log','Log them as unknown callers'],['skip','Don’t log them']].map(([v,l])=>`<option value="${v}"${(c.opts.unmatched||o.policy.unmatched)===v?' selected':''}>${l}</option>`).join('')}</select></label>
          ${p.caps.includes('dialler')?`<label class="cll-f"><span>When someone clicks Call</span><select data-opt="c2c"><option value="embed"${c.opts.c2c!=='app'?' selected':''}>Use the ${esc(p.name)} dialler inside Merchsmith</option><option value="app"${c.opts.c2c==='app'?' selected':''}>Open the ${esc(p.name)} app</option></select></label>`:`<div class="cll-kv"><span>Click to call</span><b>Opens the ${esc(p.name)} app</b></div>`}
          <label class="cll-chk"><input type="checkbox" data-optc="rec"${c.opts.rec!==false?' checked':''}> Show recordings in Merchsmith</label>
          ${p.caps.includes('tr')?`<label class="cll-chk"><input type="checkbox" data-optc="tr"${c.opts.tr!==false?' checked':''}> Show ${esc(p.name)}’s transcripts${p.caps.includes('sum')?' and summaries':''}</label>`:''}
          <p class="cll-sm" style="margin:0">Recordings stay in your ${esc(p.name)} account; Merchsmith fetches them when someone plays one, so your ${esc(p.name)} retention settings apply.</p></div>
        <div class="cll-panel"><h3>Call recording</h3>
          ${o.policy.requireRec?`<div class="cli-req"><b>Recording is required on Merchsmith</b> Turn on recording for all calls in your ${esc(p.name)} account.</div>`:''}
          <label class="cll-chk"><input type="checkbox" data-ack${c.ack?' checked':''}> We play a message telling callers that calls are recorded, set up in our ${esc(p.name)} account</label>
          <p class="cll-sm" style="margin:0">${c.ack?'Confirmed by '+esc(c.ackBy||c.by)+'.':'Required under UK GDPR. The announcement is played by your provider, not Merchsmith.'}</p></div>
        <div class="cll-panel"><h3>Recent activity</h3><div class="cli-log">${[['Call ended','Sam Patel → Citrix · 6:12',8],['Recording ready','Jess Doyle ← Northwind Ltd',22],['Missed call','Unknown number 0117 496 0321',51],['Users synced',T.length+' people matched',180]].map(([a,b,m])=>`<div><b>${a}</b><span>${esc(b)}</span><em>${m<60?m+' min':Math.round(m/60)+' h'} ago</em></div>`).join('')}</div>
          <p class="cll-sm" style="margin:0">Only phone system admins in your company can connect or disconnect.</p></div></div>
      ${who==='merchsmith'?'':`<div class="cli-priv"><b>Private to your team</b> Your calls, recordings and transcripts are only visible to your own team. Merchsmith staff can’t see them. The only exception is if you ask us for help and your admin gives us permission to view your account (ghost mode). That access is logged and ends when the help is finished.</div>`}</div>`;
    const re=()=>drawDist(el,who);
    const put=f=>{ const x=db(); f(x.conn[who]); save(x); };
    el.querySelector('[data-disc]').onclick=()=>ask('Disconnect '+p.name+'?','New calls stop being logged. Calls already in Merchsmith stay.','Disconnect',()=>{ const x=db(); delete x.conn[who]; save(x); toast(p.name+' disconnected'); re(); });
    el.querySelector('[data-test]').onclick=()=>{ put(k=>k.last=Date.now()); toast('Test event received from '+p.name); re(); };
    // a broken link: status, banner (calls.js) and a notification to the people affected
    const bk=el.querySelector('[data-break]'); if(bk) bk.onclick=()=>{ put(k=>k.state='reauth'); try{ if(window.MSNOTIF) MSNOTIF.push(isAdmin()?'admin':'distributor',{ev:'reconnect',title:p.name+' needs reconnecting',body:'Calls aren’t being logged until a phone system admin reconnects.',href:'Merchsmith Calls.html'+(isAdmin()?'?scope=platform':'')+'#tab=integrations'}); }catch(x){} toast(p.name+' stopped accepting Merchsmith’s access'); re(); };
    const ra=el.querySelector('[data-reauth]'); if(ra) ra.onclick=()=>connectFlow(p,re,true,who);
    el.querySelectorAll('[data-map]').forEach(s=>s.onchange=()=>{ put(k=>{ k.map=k.map||{}; k.map[s.dataset.map]=s.value; }); toast('Saved'); });
    el.querySelectorAll('[data-opt]').forEach(s=>s.onchange=()=>{ put(k=>k.opts[s.dataset.opt]=s.value); toast('Saved'); });
    el.querySelectorAll('[data-optc]').forEach(s=>s.onchange=()=>{ put(k=>k.opts[s.dataset.optc]=s.checked); toast('Saved'); });
    el.querySelector('[data-ack]').onchange=e=>{ const me=window.MSChat&&MSChat.me?MSChat.me():null; put(k=>{ k.ack=e.target.checked; k.ackBy=me?me.name:'You'; }); re(); };
  }

  // in-page confirm (the design viewer blocks the browser's confirm() box)
  function ask(title,msg,yes,fn){ const w=document.createElement('div'); w.className='cli-modal'; w.innerHTML=`<div class="cli-dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}"><b>${esc(title)}</b><p class="cll-sm" style="margin:0">${esc(msg)}</p><div class="cll-row"><button class="pp-btn ghost sm" data-no>Cancel</button><button class="pp-btn sm" data-yes>${esc(yes)}</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.onclick=e=>{ if(e.target===w) close(); }; w.querySelector('[data-no]').onclick=close; w.querySelector('[data-yes]').onclick=()=>{ close(); fn(); }; w.querySelector('[data-yes]').focus(); }
  // simulated OAuth hand-off
  function connectFlow(p,done,re,who){ who=who||ME_DIST; const m=document.createElement('div'); m.className='cli-modal';
    const step1=`<div class="cli-dlg"><div class="cli-pvh">${tile(p,40)}<div><b>${re?'Reconnect':'Connect'} ${esc(p.name)}</b><span class="cll-sm">You’ll sign in at ${esc(p.name)}, then come back here.</span></div></div>
      <h5>Merchsmith will be able to</h5><ul class="cli-perm">
        <li><b>See your users and phone numbers</b><span>So each call is logged against the right person, and your number shows in Calls.</span></li>
        <li><b>Read your call history${p.caps.includes('rec')?', recordings':''}${p.caps.includes('tr')?' and transcripts':''}</b><span>To fill your call log (including recent calls when you connect)${p.caps.includes('rec')?' and play recordings in the call details. Recordings stay in '+esc(p.name)+' and are only fetched when someone presses play':''}.</span></li>
        <li><b>Get told about calls as they happen</b><span>So calls appear on the right contact and project straight away, and you get missed call and voicemail notifications.</span></li>
        <li><b>Start calls when someone clicks Call in Merchsmith</b><span>So Call on a contact, organisation, project or order dials through your ${esc(p.name)} line.</span></li></ul>
      ${who==='merchsmith'?'':`<div class="cli-priv"><b>Private to your team</b> Your calls, recordings and transcripts are only visible to your own team. Merchsmith staff can’t see them. The only exception is if you ask us for help and your admin gives us permission to view your account (ghost mode). That access is logged and ends when the help is finished.</div>`}
      <p class="cll-sm">It can’t change your ${esc(p.name)} settings, numbers or billing. You can remove access at any time, here or in ${esc(p.name)}.</p>
      <p class="cll-sm"><b>You need to be an admin on your ${esc(p.name)} account.</b> Don’t have one yet? Sign up with ${esc(p.name)} first.</p>
      <div class="cll-row"><button class="pp-btn sm" data-go>Continue to ${esc(p.name)}</button><button class="pp-btn ghost sm" data-x>Cancel</button></div></div>`;
    m.innerHTML=step1; document.body.appendChild(m);
    const close=()=>m.remove(); m.querySelector('[data-x]').onclick=close; m.onclick=e=>{ if(e.target===m) close(); };
    m.querySelector('[data-go]').onclick=()=>{ m.innerHTML=`<div class="cli-dlg cli-ext"><div class="cli-extbar">${tile(p,22)} ${esc(p.name)} · sign in <em>prototype stand-in for ${esc(p.name)}’s own page</em></div>
      <p><b>Merchsmith</b> wants access to your ${esc(p.name)} account <b>${esc(meName(who))}</b>.</p>
      <div class="cll-row"><button class="pp-btn sm" data-allow>Allow</button><button class="pp-btn ghost sm" data-x>Deny</button></div></div>`;
      m.querySelector('[data-x]').onclick=()=>{ close(); toast('Not connected: access was denied at '+p.name); };
      m.querySelector('[data-allow]').onclick=()=>{ const me=window.MSChat&&MSChat.me?MSChat.me():null; const x=db(), prev=x.conn[who], T=team(), map={}; T.forEach((u,i)=>map[u.id]=i<T.length-1?emailOf(u,who):'');
        x.conn[who]=Object.assign({opts:{},map,ack:false},prev||{},{provider:p.id,account:meName(who),by:me?me.name:'Jess Doyle',at:new Date().toISOString(),state:'ok',last:Date.now()});
        save(x); close(); toast(p.name+' connected. Importing the last '+x.policy.backfill+' days of calls.'); done(); }; }; }

  // ================= PLATFORM ADMIN =================
  function drawAdmin(el){ const o=db(), pol=o.policy;
    const rows=DISTS.map(([id,name])=>{ const c=o.conn[id]||DEMO[id]; return {id,name,c}; });
    const nOk=rows.filter(r=>r.c&&r.c.state==='ok').length, nBad=rows.filter(r=>r.c&&r.c.state!=='ok').length;
    el.innerHTML=`<div class="cli">
      <div class="cli-own"><div class="cli-ownh"><h3>Merchsmith’s own phone system</h3><p class="cll-sm" style="margin:0">Merchsmith uses a provider too, linked the same way, for calls with distributors and suppliers.</p></div><div data-own></div></div>
      <h3 class="cli-sech">Distributors</h3>
      <div class="cli-stats"><div><b>${nOk}</b><span>Connected</span></div><div><b>${nBad}</b><span>Need reconnecting</span></div><div><b>${rows.length-nOk-nBad}</b><span>Not connected</span></div><div><b>${PROVIDERS.filter(p=>pStatus(o,p)==='live'||pStatus(o,p)==='beta').length}</b><span>Providers offered</span></div></div>
      <div class="cll-panel"><h3>Providers</h3><p class="cll-sm" style="margin:0">What distributors can pick. “Beta” shows with a label; “Hidden” isn’t offered. Distributors already connected to a hidden provider stay connected.</p>
        <table class="cli-tb"><thead><tr><th>Provider</th><th>Offer to distributors</th><th>Features</th><th>Distributors</th></tr></thead><tbody>${PROVIDERS.map(p=>`<tr><td><span class="cli-pn">${nameMark(p,20,28)}</span></td>
          <td><select data-pst="${p.id}">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}"${pStatus(o,p)===k?' selected':''}>${l}</option>`).join('')}</select></td>
          <td class="cli-capc">${p.caps.map(k=>CAPS[k]).join(' · ')}</td><td>${rows.filter(r=>r.c&&r.c.provider===p.id).length}</td></tr>
          <tr class="cli-dev"><td colspan="4"><details><summary>Developer notes</summary><p>${esc(p.dev)}</p></details></td></tr>`).join('')}</tbody></table>
        <p class="cll-sm" style="margin:0">Not supported: ${UNSUPPORTED}.</p></div>
      <div class="cll-panel" style="margin-top:16px"><h3>Distributor connections</h3>
        <table class="cli-tb"><thead><tr><th>Distributor</th><th>Provider</th><th>Status</th><th>Users matched</th><th>Last call event</th><th>Calls (30 days)</th></tr></thead><tbody>${rows.map(({id,name,c})=>{ const p=c&&prov(c.provider);
          return `<tr><td><b>${esc(name)}</b></td><td>${p?`<span class="cli-pn">${nameMark(p,16,22)}</span>`:'<span class="cli-mu">None</span>'}</td>
          <td>${!c?'<span class="cli-st">Not connected</span>':c.state==='ok'?'<span class="cli-st ok">Connected</span>':'<span class="cli-st bad">Needs reconnecting</span>'}</td>
          <td>${c?(c.users?c.users[0]+' of '+c.users[1]:Object.values(c.map||{}).filter(Boolean).length+' of '+Object.keys(c.map||{}).length):'–'}</td><td>${c?ago(c.last||c.at):'–'}</td><td>${c?(c.calls!=null?c.calls:0):'–'}</td></tr>`; }).join('')}</tbody></table>
        <p class="cll-sm" style="margin:0">Merchsmith staff can see connection health but can’t connect or disconnect for a distributor. Their phone system admin does that.</p>
        <p class="cll-sm" style="margin:0"><b>Call content is private to each distributor.</b> Merchsmith staff can’t see a distributor’s calls, recordings or transcripts unless the distributor asks for help and their admin gives permission to ghost into their account. Ghost access is logged and ends when the help is finished.</p></div>
      <div class="cll-set" style="margin-top:16px">
        <div class="cll-panel"><h3>Platform rules</h3>
          <label class="cll-chk"><input type="checkbox" data-pol="requireRec"${pol.requireRec?' checked':''}> Distributors must record calls and confirm callers hear a recording announcement</label>
          <label class="cll-f"><span>Default for numbers we don’t recognise</span><select data-pols="unmatched">${[['ask','Log and offer to create a contact'],['log','Log as unknown caller'],['skip','Don’t log']].map(([v,l])=>`<option value="${v}"${pol.unmatched===v?' selected':''}>${l}</option>`).join('')}</select></label>
          <label class="cll-f"><span>Import past calls when a distributor connects</span><select data-pols="backfill">${[[0,'None'],[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days']].map(([v,l])=>`<option value="${v}"${+pol.backfill===v?' selected':''}>${l}</option>`).join('')}</select></label>
          <label class="cll-f"><span>Keep call records (who, when, how long)</span><select data-pols="keepMeta">${[[365,'1 year'],[730,'2 years'],[2190,'6 years']].map(([v,l])=>`<option value="${v}"${+pol.keepMeta===v?' selected':''}>${l}</option>`).join('')}</select></label>
          <p class="cll-sm" style="margin:0">Recordings and transcripts follow each distributor’s own provider retention, because they stay in the provider’s account.</p></div>
        <div class="cll-panel"><h3>For developers</h3><div class="cli-devn">
          <p><b>One phone layer, one adapter per provider.</b> Each adapter implements: <code>authorise</code> / <code>refreshToken</code> / <code>revoke</code>, <code>listUsers</code>, <code>listNumbers</code>, <code>subscribe</code> (webhooks, renewed where they expire), <code>normaliseEvent</code> → our call record, <code>startCall</code>, <code>getRecording</code>, <code>getTranscript</code>, <code>backfill(days)</code>. Same pattern as the product feed adapters.</p>
          <p><b>Tokens</b> encrypted per distributor, refreshed in the background; a failed refresh sets the connection to “Needs reconnecting” and notifies the distributor’s admins.</p>
          <p><b>Webhooks</b>: verify the provider’s signature, store the raw event, process idempotently (providers resend), and handle events out of order. Handle the provider’s “app uninstalled / access revoked” event.</p>
          <p><b>Matching</b>: normalise every number to E.164 (+44…); match to contacts and organisations, then link the call to the person’s open project where there’s exactly one.</p>
          <p><b>Recordings</b>: don’t copy audio by default. Fetch through our server on play with a short-lived link, and only for people allowed to hear it.</p>
          <p><b>Order</b>: RingCentral first (Mojo Promotions, the first distributor, uses it and is the pilot; Merchsmith’s own line is linked at the same time), then Aircall. Calls is in every plan.</p>
          <p><b>Before go-live</b>: developer and sandbox accounts with each provider, app review/approval for each public app (allow weeks), a data processing agreement update (Merchsmith becomes a processor of call data), and rate-limit handling for backfills.</p>
          <p><b>Option</b>: a unified calls API (e.g. Unified.to, Nango) can cover many providers through one integration, at a monthly cost and with less depth per provider.</p></div></div></div></div>`;
    drawDist(el.querySelector('[data-own]'),'merchsmith');
    el.querySelectorAll('[data-pst]').forEach(s=>s.onchange=()=>{ const x=db(); x.prov[s.dataset.pst]=s.value; save(x); toast(prov(s.dataset.pst).name+': '+STATUS[s.value]); });
    el.querySelectorAll('[data-pol]').forEach(c=>c.onchange=()=>{ const x=db(); x.policy[c.dataset.pol]=c.checked; save(x); toast('Saved for the whole platform'); });
    el.querySelectorAll('[data-pols]').forEach(s=>s.onchange=()=>{ const x=db(); x.policy[s.dataset.pols]=/^\d+$/.test(s.value)?+s.value:s.value; save(x); toast('Saved for the whole platform'); });
  }

  // Calls › Settings once providers are in: the line, forwarding and voicemail live in the provider
  function line(){ const c=connection(); return c?{c,p:prov(c.provider)}:null; }
  function renderSettings(el,num){ const adm=isAdmin(), L=line(), c=L&&L.c, p=L&&L.p, pol=db().policy;
    const yrs=d=>d>=365?(d/365)+' year'+(d>365?'s':''):d+' days';
    el.innerHTML=`<div class="cll-set">
      <div class="cll-panel"><h3>Your line</h3>${p?`<div class="cli-pvh">${tile(p,40)}<div class="cli-cm"><b>${esc(c.account)}</b><span>${c.state==='ok'?'Connected':'Needs reconnecting'}</span></div></div>
        <div class="cll-kv"><span>Number</span><b>${esc(num)}</b></div>
        <p class="cll-sm" style="margin:0">Call forwarding, voicemail, your greeting and working hours are set in ${esc(p.name)}, so there’s one place to change them. Merchsmith follows whatever you set there.</p>
        <div class="cll-row"><button class="pp-btn ghost sm" data-openprov>Open ${esc(p.name)}</button><a class="pp-btn ghost sm" href="#tab=integrations">Connection settings</a></div>`
        :`<p class="cll-sm" style="margin:0">${adm?'Merchsmith’s':'Your'} phone system isn’t connected yet. Once it is, your number, forwarding and voicemail come from it.</p><div class="cll-row"><a class="pp-btn sm" href="#tab=integrations">Connect your phone system</a></div>`}</div>
      <div class="cll-panel"><h3>Call recording</h3>
        ${pol.requireRec?`<div class="cli-req"><b>Every call is recorded</b> A Merchsmith rule on every plan. Recording runs in ${p?esc(p.name):'your phone provider'}.</div>`:''}
        <div class="cll-kv"><span>Announcement</span><b>${p?(c.ack?'Played by '+esc(p.name)+' (confirmed)':'Not confirmed yet'):'Set up in your provider'}</b></div>
        <div class="cll-kv"><span>Recordings kept</span><b>As set in ${p?esc(p.name):'your provider'}</b></div>
        <div class="cll-kv"><span>Call records kept</span><b>${yrs(pol.keepMeta)}</b></div>
        <div class="cll-kv"><span>Who can play them</span><b>People on the call, and their organisation’s admins</b></div>
        ${adm?'<p class="cll-sm" style="margin:0">Platform rules are in <a href="#tab=integrations">Integrations</a>.</p>':''}</div></div>`;
    const op=el.querySelector('[data-openprov]'); if(op) op.onclick=()=>toast('Prototype: this opens '+p.name+' in a new tab.'); }

  function render(el){ (isAdmin()?drawAdmin:drawDist)(el); }
  // banner for the Calls page when the distributor has nothing linked (or it has broken)
  // shown above every Calls tab, Integrations included, until a provider is connected (onTab: no link, the providers are right below)
  function banner(onTab){ const adm=isAdmin(), c=connection(); if(c&&c.state==='ok') return '';
    return `<div class="cli-ban"><span>${c?(adm?'Merchsmith’s':'Your')+' phone provider needs reconnecting, so calls aren’t being logged.':adm?'Merchsmith’s own phone system isn’t connected yet. Calls here are examples until it is.':'No phone provider is connected yet. Calls here are examples until you link one.'}</span>${onTab?'':`<a href="#tab=integrations" data-ctab-go="integrations">${c?'Reconnect':'Connect your phone system'}</a>`}</div>`; }

  const css=`
  .cli{display:flex;flex-direction:column;gap:16px;} .cli .cll-set{grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));} .cli .cll-panel{min-width:0;}
  .cli-hero{display:grid;grid-template-columns:1.2fr 1fr;gap:24px;background:var(--paper);border-radius:14px;padding:20px 22px;} .cli-hero h3{font-family:var(--serif);font-weight:500;font-size:24px;margin:0 0 8px;} .cli-hero p{margin:0;font-size:14px;line-height:1.55;color:var(--ink-2);}
  .cli-steps{margin:0;padding:0;list-style:none;counter-reset:s;display:flex;flex-direction:column;gap:10px;} .cli-steps li{counter-increment:s;display:grid;grid-template-columns:26px 1fr;gap:0 10px;font-size:13.5px;} .cli-steps li::before{content:counter(s);grid-row:span 2;width:24px;height:24px;border-radius:50%;background:var(--periwinkle-deep);color:#fff;font-weight:800;font-size:12px;display:grid;place-items:center;} .cli-steps span{color:var(--text-soft);font-size:12.5px;}
  .cli-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;}
  .cli-pv{border:1px solid var(--line-soft);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px;background:#fff;} .cli-pv.later{opacity:.7;} .cli-pv p{margin:0;font-size:13px;line-height:1.5;color:var(--ink-2);flex:1;} .cli-pv .pp-btn{align-self:flex-start;}
  .cli-pvh{display:flex;align-items:center;gap:12px;} .cli-pvh b{font-size:15.5px;margin-right:6px;}
  .cli-lgbox{flex:none;display:inline-flex;align-items:center;justify-content:center;background:#fff;border:1px solid var(--line-soft);border-radius:10px;} .cli-lgbox img,.cli-lg{display:block;width:auto;max-width:160px;}
  .cli-proto{align-self:flex-start;font-size:12px;color:var(--muted);}
  .cli-own{border:1px solid var(--line-soft);border-radius:14px;padding:18px 20px;display:flex;flex-direction:column;gap:14px;background:var(--paper);} .cli-own h3{font-family:var(--serif);font-weight:500;font-size:21px;margin:0 0 4px;} .cli-own .cli-hero{background:#fff;}
  .cli-sech{font-family:var(--serif);font-weight:500;font-size:24px;margin:10px 0 0;}
  .cli-tile{flex:none;border-radius:10px;color:#fff;font-weight:800;display:grid;place-items:center;letter-spacing:-.02em;}
  .cli-tag{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1px solid var(--line);color:var(--ink-3);border-radius:5px;padding:1px 6px;margin-right:4px;} .cli-tag.rec{background:var(--tint-green,#e7f5ec);border-color:transparent;color:var(--green-deep,#1d7c4d);}
  .cli-caps{display:flex;flex-wrap:wrap;gap:5px;} .cli-caps span{font-size:11.5px;font-weight:700;background:var(--paper);border-radius:6px;padding:3px 7px;color:var(--ink-2);}
  .cli-conn{display:flex;align-items:center;gap:14px;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;flex-wrap:wrap;} .cli-conn.ok{border-left:4px solid #2f9e62;} .cli-conn.bad{border-left:4px solid #d2434d;}
  .cli-cm{flex:1;min-width:220px;display:flex;flex-direction:column;gap:2px;} .cli-cm b{font-size:15.5px;} .cli-cm span{font-size:12.5px;color:var(--text-soft);} .cli-ca{display:flex;gap:6px;flex-wrap:wrap;}
  .cli-warn{background:var(--tint-red,#fdecec);color:#8f1d24;border-radius:12px;padding:11px 14px;font-size:13.5px;line-height:1.5;}
  .cli-tb{width:100%;border-collapse:collapse;font-size:13.5px;} .cli-tb th{text-align:left;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);padding:6px 8px;border-bottom:1px solid var(--line-soft);} .cli-tb td{padding:8px;border-bottom:1px solid var(--paper-2,#f1f0ec);vertical-align:middle;} .cli-tb select{font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:8px;padding:5px 8px;max-width:100%;background:#fff;}
  .cli-tb tr.cli-dev td{padding-top:0;} .cli-dev summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--periwinkle-deep);} .cli-dev p{margin:6px 0 4px;font-size:12.5px;line-height:1.55;color:var(--ink-2);}
  .cli-pn{display:inline-flex;align-items:center;gap:8px;} .cli-capc{font-size:12px;color:var(--text-soft);} .cli-mu{color:var(--muted);}
  .cli-st{font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;background:var(--paper);color:var(--ink-3);white-space:nowrap;} .cli-st.ok{background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);} .cli-st.bad{background:var(--tint-red,#fdecec);color:#b4232c;}
  .cli-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;} .cli-stats div{border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;} .cli-stats b{display:block;font-family:var(--serif);font-weight:500;font-size:28px;line-height:1.1;} .cli-stats span{font-size:12px;font-weight:700;color:var(--ink-3);}
  .cli-log{display:flex;flex-direction:column;} .cli-log div{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:7px 0;border-bottom:1px solid var(--paper-2,#f1f0ec);font-size:13px;} .cli-log b{font-size:13px;} .cli-log span{grid-column:1;color:var(--text-soft);font-size:12.5px;} .cli-log em{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;font-size:12px;color:var(--muted);}
  .cli-devn p{margin:0 0 8px;font-size:12.5px;line-height:1.55;color:var(--ink-2);} .cli-devn code{font-size:11.5px;background:var(--paper);border-radius:4px;padding:0 4px;}
.cli-req{background:var(--tint-red,#fdecec);color:var(--ink-2);border-radius:12px;padding:11px 13px;font-size:13px;line-height:1.5;} .cli-req b{display:block;color:#b4232c;font-size:14px;}
  .cli-ban{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 24px;background:var(--tint-amber,#fdf3dc);color:#7a5410;border-radius:12px;padding:15px 20px;font-size:13.5px;line-height:1.5;margin:18px 0 8px;} .cli-ban a{font-weight:800;color:inherit;white-space:nowrap;}
  .cli-modal{position:fixed;inset:0;background:rgba(20,22,45,.45);display:grid;place-items:safe center;z-index:1700;padding:16px;overflow:auto;}
  .cli-dlg{background:#fff;border-radius:16px;max-width:460px;width:100%;padding:20px 22px;display:flex;flex-direction:column;gap:10px;box-shadow:0 24px 60px rgba(20,22,45,.3);} .cli-dlg h5{margin:6px 0 0;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3);} .cli-dlg .cll-sm{margin:0;}
  .cli-perm{margin:0;padding-left:18px;font-size:13.5px;line-height:1.45;display:flex;flex-direction:column;gap:7px;} .cli-perm b{display:block;font-weight:700;} .cli-perm span{display:block;font-size:12.5px;color:var(--text-soft);}
  .cli-priv{background:var(--tint-peri,#eef0fb);border-radius:12px;padding:11px 14px;font-size:13px;line-height:1.5;color:var(--ink-2);} .cli-priv b{display:block;color:var(--ink);font-size:13.5px;margin-bottom:2px;}
  .cli-extbar{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;background:var(--paper);border-radius:10px;padding:8px 10px;} .cli-extbar em{margin-left:auto;font-style:normal;font-weight:600;color:var(--muted);font-size:11px;} .cli-ext p{margin:4px 0;font-size:14px;}
  .cli-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:1800;pointer-events:none;} .cli-toast.on{opacity:1;transform:translateX(-50%);}
  @media(max-width:760px){.cli-hero{grid-template-columns:1fr;} .cli-tb{display:block;overflow-x:auto;}}`;
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  return {render,connection,banner,line,renderSettings,PROVIDERS};
})();
