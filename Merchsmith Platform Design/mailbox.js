/* ============================================================
   mailbox.js — Emails › Mailbox (Nov 2026). Connect your own Gmail or Outlook.
   Two kinds of email on Merchsmith:
     1) Automatic emails (proofs, invoices, reminders…) keep going through the sending service
        (emails.js: Sending domain + Reply by email). Unchanged.
     2) Personal emails: each user can connect their own mailbox (Google Workspace / Gmail first,
        Microsoft 365 / Outlook next). Then emails they write in Merchsmith go from their mailbox
        (so they sit in their Sent folder), and emails with people ALREADY in Merchsmith are copied
        onto that contact / organisation / project. Nothing else is kept.
   Decided 18 Nov 2026: Google + Microsoft · logged emails visible to the user's team by default,
   any email or thread can be marked private (the person + their company's admins still see it) · only
   emails with known contacts are logged · never required by the company · kept while the contact is in
   Merchsmith · attachments opened from the mailbox, not copied · opens tracked on automatic AND personal emails.
   Opt-in per person. Merchsmith staff never see logged emails, except in ghost mode when the
   distributor asks for help and their admin gives permission (logged, ends when help ends).
   Every user also gets a Bcc logging address for when they'd rather not connect.
   PROTOTYPE: no OAuth, nothing is read or sent. Store: localStorage 'ms-mailbox-v1'.
   See Merchsmith Emails Plan.dc.html and HANDOVER.md "Emails › Mailbox".
   window.MSMAILBOX: render(el) · conn() · fromLabel()
   ============================================================ */
window.MSMAILBOX=window.MSMAILBOX||(function(){
  const KEY='ms-mailbox-v1';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const role=()=>(window.MSID&&MSID.current?MSID.current():'distributor');
  const isAdmin=()=>role()==='admin';
  const ORGK=()=>isAdmin()?'merchsmith':'mojo';
  const ORGN=()=>isAdmin()?'Merchsmith':'Mojo Promotions';
  const DOM=()=>isAdmin()?'merchsmith.com':'mojopromotions.co.uk';
  const hash=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
  const fD=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const ago=d=>{ const m=Math.round((Date.now()-new Date(d))/60000); return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)===1?'1 day ago':Math.round(m/1440)+' days ago'; };
  function toast(t){ let el=document.getElementById('emToast'); if(!el){ el=document.createElement('div'); el.id='emToast'; el.className='em-toast'; document.body.appendChild(el); }
    el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2800); }

  // generic letter tiles, not the providers' logos
  const PROV=[
    {id:'google',name:'Google Workspace',short:'Gmail',ini:'G',col:'#1a73e8',blurb:'Gmail on a company Google account.',
      dev:'Gmail API. Scopes: gmail.send (send as the user) + gmail.readonly (find and copy emails with known contacts). gmail.readonly is a RESTRICTED scope: the app needs Google’s OAuth verification and an independent security assessment before other companies can connect, renewed yearly. Allow weeks. New mail via users.watch → Cloud Pub/Sub (watch renewed at least every 7 days), then history.list to fetch changes. A company’s Google admin can block or pre-approve the app.'},
    {id:'microsoft',name:'Microsoft 365',short:'Outlook',ini:'M',col:'#0f6cbd',blurb:'Outlook on a company Microsoft 365 account.',
      dev:'Microsoft Graph. Delegated permissions Mail.Send + Mail.Read (+ offline_access). Many companies only let their Microsoft admin approve new apps, so the first person may see “Need admin approval”. Publisher verification for the app (Microsoft Partner Network). New mail via Graph change notifications; subscriptions expire within days and must be renewed. Delta queries for catch-up.'}];
  const prov=id=>PROV.find(p=>p.id===id);
  const tile=(p,s)=>`<span class="mb-tile" style="background:${p.col};width:${s}px;height:${s}px;font-size:${Math.round(s*.42)}px">${esc(p.ini)}</span>`;

  function db(){ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.users=o.users||{}; o.priv=o.priv||{};
    o.policy=Object.assign({backfill:30,keep:'contact',offer:{google:'live',microsoft:'live'}},o.policy||{}); return o; }
  let _el=null;   // the mounted tab, redrawn after every change
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} if(_el&&document.body.contains(_el)) render(_el); }
  const M=()=>window.MSChat;
  const me=()=>{ const m=M(); return m&&m.me?m.me():null; };
  const meId=()=>(me()||{id:'me'}).id;
  const emailOf=p=>p&&(p.email||(p.name||'you').toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/\s+/,'.').replace(/\s+/g,'')+'@'+DOM());
  const conn=()=>{ const o=db(); return ((o.users[ORGK()]||{})[meId()])||null; };
  // compose "From" when the user's mailbox is connected and sending through it is on
  // banner above the Emails tabs when the connection has broken (no link on the Mailbox tab itself)
  const banner=onTab=>{ const c=conn(); if(onTab||!c||c.state==='ok') return ''; const p=prov(c.provider);
    return `<div class="mb-ban"><span>Your ${esc(p.short)} needs reconnecting, so emails aren’t being logged or sent from it.</span>${onTab?'':'<button class="pp-link" data-etab="mailbox">Reconnect</button>'}</div>`; };
  const fromLabel=()=>{ const c=conn(); if(!c||c.state!=='ok'||c.opts.send===false) return ''; return `${(me()||{}).name||''} <${c.email}> · from your ${prov(c.provider).short}`; };
  const bccAddr=()=>'log+'+(hash(ORGK()+meId())%0xfffff).toString(36)+'@log.merchsmith.com';
  function team(){ const m=me(), cs=M()&&M().contacts?M().contacts():[]; return [m].concat(cs.filter(c=>m&&c.org===m.org&&c.id!==m.id)).filter(Boolean); }

  // a few logged emails so the connected view isn't empty (prototype)
  function seedLog(){ const now=Date.now(), H=36e5, adm=isAdmin();
    return (adm?[
      ['l1','in','Priya Shah','Northbound Merch','Re: Getting set up on Merchsmith','Distributor · Northbound Merch',2],
      ['l2','out','Marcus Webb','Brightside Promo','Your November invoice','Distributor · Brightside Promo',20],
      ['l3','in','Hannah Cole','BagWorks UK','Feed update for the Q1 range','Supplier · BagWorks UK',47]]
     :[['l1','in','Sara Kemp','Citrix','Re: Autumn Giveaways – mug artwork','Project · Autumn Giveaways',1],
      ['l2','out','Sara Kemp','Citrix','Revised proof attached','Project · Autumn Giveaways',5],
      ['l3','in','Hannah Cole','BagWorks UK','Stock on the recycled totes','Supplier · BagWorks UK',26],
      ['l4','out','Tom Reed','Northwind Ltd','Quote for the Christmas packs','Organisation · Northwind Ltd',50]])
     .map(([id,dir,n,org,subj,where,h])=>({id,dir,n,org,subj,where,at:new Date(now-h*H).toISOString()})); }

  // ================= user view (distributors and Platform Admin) =================
  function render(el){ _el=el; const o=db(), c=conn(), offered=PROV.filter(p=>(o.policy.offer[p.id]||'live')!=='off');
    const top=c?connectedHTML(o,c):`<div class="mb-hero"><div><h3>Connect your mailbox</h3>
        <p>Use your own Gmail or Outlook with Merchsmith. Emails you write here go from your mailbox, so they’re in your Sent folder and replies come back to your inbox. Emails with customers, suppliers and contacts already in Merchsmith are added to their record, so your team sees the whole conversation.</p>
        <p class="mb-sm">It’s your choice. Nobody else can connect your mailbox, and you can disconnect at any time.</p></div>
        <ol class="mb-steps"><li><b>Choose Google or Microsoft</b><span>Whichever your company email runs on.</span></li><li><b>Sign in and approve</b><span>At Google or Microsoft. Merchsmith never sees your password.</span></li><li><b>That’s it</b><span>We bring in the last ${o.policy.backfill} days of emails with your contacts.</span></li></ol></div>
      <div class="mb-grid">${offered.map(p=>`<div class="mb-pv"><div class="mb-pvh">${tile(p,40)}<div><b>${esc(p.name)}</b><span>${esc(p.short)}</span></div>${ORGK()==='mojo'&&p.id==='google'?'<em class="mb-tag">Mojo uses this</em>':''}</div><p>${esc(p.blurb)}</p><button class="pp-btn sm" data-mbconnect="${p.id}">Connect ${esc(p.short)}</button></div>`).join('')}</div>
      <p class="mb-sm">Using something else? Your Bcc address below works with any email account.</p>`;
    el.innerHTML=`<div class="mb">${top}
      <div class="mb-cols">
        <div class="em-panel mb-panel"><h3>Your Bcc address</h3><p class="mb-sm" style="margin:0">Add this to Bcc on any email and Merchsmith files it on the right contact, without connecting your mailbox.</p>
          <div class="mb-bcc"><code>${esc(bccAddr())}</code><button class="pp-btn ghost sm" data-mbcopy>Copy</button></div>
          <p class="mb-sm" style="margin:0">Only emails with people already in Merchsmith are kept. Anything else sent here is deleted.</p></div>
        <div class="em-panel mb-panel"><h3>Who can see your emails</h3>
          <ul class="mb-who"><li><b>Your team at ${esc(ORGN())}</b><span>Logged emails show on the contact, organisation and project, like notes and calls. Mark any email or thread private and only you and your company’s admins see what it says.</span></li>
          <li><b>Customers and suppliers</b><span>Never see your logged emails in Merchsmith.</span></li>
          ${isAdmin()?'':`<li><b>Merchsmith staff</b><span>Can’t see them. Only if you ask us for help and your admin gives permission to view your account (ghost mode). That access is logged and ends when the help is finished.</span></li>`}</ul></div>
      </div>
      ${teamHTML(o)}
      ${isAdmin()?adminHTML(o):''}</div>`;
    wire(el); }

  function connectedHTML(o,c){ const p=prov(c.provider), L=(o.log&&o.log[ORGK()+':'+meId()])||seedLog(), pv=o.priv[ORGK()+':'+meId()]||{};
    return `<div class="mb-conn ${c.state==='ok'?'ok':'bad'}">${tile(p,46)}<div class="mb-cm"><b>${esc(c.email)}</b><span>${esc(p.name)} · ${c.state==='ok'?'Connected':'Needs reconnecting'} since ${fD(c.at)} · checked ${ago(c.last||c.at)}</span></div>
        <div class="mb-ca">${c.state==='ok'?'<button class="pp-btn ghost sm" data-mbsync>Check now</button>':'<button class="pp-btn sm" data-mbre>Reconnect</button>'}<button class="pp-btn ghost sm" data-mbdisc>Disconnect</button></div></div>
      ${c.state==='ok'?'<button class="pp-link mb-proto" data-mbbreak>Prototype: simulate a broken connection</button>':`<div class="mb-warn"><b>Emails aren’t being logged or sent from your ${esc(p.short)}.</b> ${p.id==='google'?'Google':'Microsoft'} stopped accepting Merchsmith’s access, usually after a password change or when access is removed in your account settings. Reconnect to carry on; emails you write meanwhile go through Merchsmith’s sending service.</div>`}
      <div class="mb-cols">
        <div class="em-panel mb-panel"><h3>Settings</h3>
          <label class="em-chk"><input type="checkbox" data-mbo="send"${c.opts.send!==false?' checked':''}> Send emails I write in Merchsmith from my ${esc(p.short)}</label>
          <p class="mb-sm mb-in">${c.opts.send!==false?`They go from ${esc(c.email)}, sit in your Sent folder, and replies come to your inbox (and are logged here).`:'They go through Merchsmith’s sending service from your company domain instead.'} You’ll see when they’re opened, as with automatic emails.</p>
          <label class="em-chk"><input type="checkbox" data-mbo="log"${c.opts.log!==false?' checked':''}> Log emails with people in Merchsmith</label>
          <p class="mb-sm mb-in">Only emails to or from customers, suppliers and contacts already in Merchsmith. Merchsmith checks who each new email is from and to, and skips everything else without keeping it.</p>
          <div class="mb-ex"><span>Never log emails with</span><div class="mb-chips">${(c.exclude||[]).map((x,i)=>`<span>${esc(x)}<button data-mbxrm="${i}" aria-label="Remove ${esc(x)}">×</button></span>`).join('')||'<em>No one excluded</em>'}</div>
            <div class="mb-exadd"><input data-mbxin placeholder="name@company.com or @company.com" aria-label="Address or domain to exclude"><button class="pp-btn ghost sm" data-mbxadd>Add</button></div></div></div>
        <div class="em-panel mb-panel"><h3>Recently logged</h3><div class="mb-log">${L.map(e=>{ const prv=!!pv[e.id]; return `<div class="mb-li${prv?' prv':''}"><span class="mb-dir">${e.dir==='in'?'From':'To'}</span><div><b>${esc(e.n)} · ${esc(e.org)}</b><span>${window.MSGHOST&&MSGHOST.contentHidden()?'<i>Hidden during Merchsmith support session</i>':(prv?'<i>Private</i> · ':'')+esc(e.subj)}</span><em>Logged on ${esc(e.where)} · ${ago(e.at)}</em></div><button class="pp-link" data-mbprv="${e.id}">${prv?'Share with team':'Mark private'}</button></div>`; }).join('')}</div>
          <p class="mb-sm" style="margin:0">Private emails still show on the record as “Private email from ${esc((me()||{name:'you'}).name.split(' ')[0])}” with the date, so colleagues know you’ve been in touch.</p></div>
      </div>`; }

  function teamHTML(o){ const T=team(), U=o.users[ORGK()]||{};
    return `<div class="em-panel mb-panel"><h3>Your team</h3><p class="mb-sm" style="margin:0">Who at ${esc(ORGN())} has connected a mailbox. Each person connects their own; nobody can connect someone else’s.</p>
      <table class="mb-tb"><thead><tr><th>Person</th><th>Mailbox</th><th>Status</th></tr></thead><tbody>${T.map((u,i)=>{ const c=U[u.id]||(i===1?{provider:'google',email:emailOf(u),state:'ok',at:new Date(Date.now()-9*864e5).toISOString()}:null), p=c&&prov(c.provider);
        return `<tr><td><b>${esc(u.name)}</b>${u.id===meId()?' <em class="mb-you">You</em>':''}</td><td>${p?`<span class="mb-pn">${tile(p,20)}${esc(c.email)}</span>`:'<span class="mb-mu">Not connected · uses the Bcc address</span>'}</td><td>${!c?'<span class="mb-st">Not connected</span>':c.state==='ok'?'<span class="mb-st ok">Connected</span>':'<span class="mb-st bad">Needs reconnecting</span>'}</td></tr>`; }).join('')}</tbody></table></div>`; }

  // Platform Admin: Merchsmith's own team uses it too (the view above); plus the platform settings
  function adminHTML(o){ const pol=o.policy;
    const D=[['Mojo Promotions','google',4,5],['Brightside Promo','microsoft',6,9],['NorthStar Brand Co','microsoft',2,18],['Verde Eco Promo','google',3,6],['Köber Werbung',null,0,7]];
    return `<h3 class="mb-sech">Platform</h3>
      <div class="em-panel mb-panel"><h3>Mailbox providers</h3><table class="mb-tb"><thead><tr><th>Provider</th><th>Offer</th><th>Notes for developers</th></tr></thead><tbody>${PROV.map(p=>`<tr><td><span class="mb-pn">${tile(p,24)}<b>${esc(p.name)}</b></span></td>
        <td><select data-mbpol-offer="${p.id}">${[['live','Available'],['beta','Beta'],['off','Hidden']].map(([k,l])=>`<option value="${k}"${(pol.offer[p.id]||'live')===k?' selected':''}>${l}</option>`).join('')}</select></td><td class="mb-dev">${esc(p.dev)}</td></tr>`).join('')}</tbody></table>
        <p class="mb-sm" style="margin:0">Other mailboxes (IMAP, Exchange on site, personal Gmail) aren’t connected; those users use their Bcc address.</p></div>
      <div class="mb-cols">
        <div class="em-panel mb-panel"><h3>Distributors</h3><table class="mb-tb"><thead><tr><th>Distributor</th><th>Mostly on</th><th>People connected</th></tr></thead><tbody>${D.map(([n,pid,a,b])=>`<tr><td><b>${esc(n)}</b></td><td>${pid?`<span class="mb-pn">${tile(prov(pid),20)}${esc(prov(pid).short)}</span>`:'<span class="mb-mu">None yet</span>'}</td><td>${a} of ${b}</td></tr>`).join('')}</tbody></table>
          <p class="mb-sm" style="margin:0">Merchsmith staff see who has connected, never the emails.</p></div>
        <div class="em-panel mb-panel"><h3>Platform rules</h3>
          <div class="mb-lock"><b>Only emails with people already in Merchsmith are logged</b><span>Platform rule, can’t be changed by distributors.</span></div>
          <label class="em-f"><span>Bring in past emails when someone connects</span><select data-mbpol="backfill">${[[0,'None'],[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days']].map(([v,l])=>`<option value="${v}"${+pol.backfill===v?' selected':''}>${l}</option>`).join('')}</select></label>
          <div class="mb-lock"><b>Logged emails are kept while the contact is in Merchsmith</b><span>Deleted with the contact. Attachments are never copied; they open from the sender’s mailbox.</span></div>
          <div class="mb-lock"><b>Opens are tracked on all emails sent from Merchsmith</b><span>Automatic and personal. Covered in the privacy notice; opens are a guide, as some email apps hide them.</span></div>
          <p class="mb-sm" style="margin:0">When someone disconnects, emails already logged stay on the records; nothing new is added. When someone leaves a company, their logged emails stay with that company.</p></div></div>`; }

  // in-page confirm (the design viewer blocks the browser's confirm() box)
  function ask(title,msg,yes,fn){ const w=document.createElement('div'); w.className='mb-modal'; w.innerHTML=`<div class="mb-dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}"><b>${esc(title)}</b><p class="mb-sm" style="margin:0">${esc(msg)}</p><div class="em-row"><button class="pp-btn ghost sm" data-no>Cancel</button><button class="pp-btn sm" data-yes>${esc(yes)}</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.onclick=e=>{ if(e.target===w) close(); }; w.querySelector('[data-no]').onclick=close; w.querySelector('[data-yes]').onclick=()=>{ close(); fn(); }; w.querySelector('[data-yes]').focus(); }
  function connectFlow(p,re){ const m=document.createElement('div'); m.className='mb-modal';
    const who=me()||{name:'You'}, email=emailOf(who);
    m.innerHTML=`<div class="mb-dlg" role="dialog" aria-modal="true" aria-label="Connect ${esc(p.short)}"><div class="mb-pvh">${tile(p,40)}<div><b>${re?'Reconnect':'Connect'} ${esc(p.short)}</b><span class="mb-sm">You’ll sign in at ${p.id==='google'?'Google':'Microsoft'}, then come back here.</span></div></div>
      <h5>Merchsmith will be able to</h5><ul class="mb-perm">
        <li><b>Send email as you</b><span>So emails you write in Merchsmith go from your mailbox, sit in your Sent folder, and replies come back to you.</span></li>
        <li><b>Read your email</b><span>To find emails with customers, suppliers and contacts already in Merchsmith and add them to their record. Merchsmith only looks at who each email is from and to; it skips everything else and keeps nothing from it.</span></li>
        <li><b>Stay connected</b><span>So new emails are logged as they arrive, without you signing in again.</span></li></ul>
      <p class="mb-sm" style="margin:0">It can’t delete, move or change anything in your mailbox, or see your contacts or calendar.${p.id==='microsoft'?' Your company’s Microsoft admin may need to approve Merchsmith the first time.':''}</p>
      <div class="mb-priv"><b>Who sees what</b> Logged emails are visible to your team at ${esc(ORGN())}; mark any email private and only you and your company’s admins see it. ${isAdmin()?'':'Merchsmith staff can’t see them, except in ghost mode when you ask for help and your admin gives permission. That access is logged and ends when the help is finished.'}</div>
      <div class="em-row"><button class="pp-btn sm" data-mbgo>Continue to ${p.id==='google'?'Google':'Microsoft'}</button><button class="pp-btn ghost sm" data-mbx>Cancel</button></div></div>`;
    document.body.appendChild(m); const close=()=>m.remove();
    m.onclick=e=>{ if(e.target===m||e.target.closest('[data-mbx]')) close(); };
    m.querySelector('[data-mbgo]').onclick=()=>{ m.innerHTML=`<div class="mb-dlg"><div class="mb-extbar">${tile(p,22)} ${p.id==='google'?'Google':'Microsoft'} · sign in <em>prototype stand-in for ${p.id==='google'?'Google':'Microsoft'}’s own page</em></div>
        <p><b>${esc(email)}</b></p><p class="mb-sm" style="margin:0"><b>Merchsmith</b> wants to send email as you and read your email.</p>
        <div class="em-row"><button class="pp-btn sm" data-mballow>Allow</button><button class="pp-btn ghost sm" data-mbx>Cancel</button></div></div>`;
      m.querySelector('[data-mballow]').onclick=()=>{ const o=db(), k=ORGK(); o.users[k]=o.users[k]||{}; const prev=o.users[k][meId()];
        o.users[k][meId()]=Object.assign({opts:{},exclude:[]},prev||{},{provider:p.id,email,at:new Date().toISOString(),last:Date.now(),state:'ok'});
        save(o); close(); toast(p.short+' connected. Bringing in the last '+o.policy.backfill+' days of emails with your contacts.'); }; }; }

  function wire(el){ const q=s=>el.querySelector(s), put=f=>{ const o=db(); f(o.users[ORGK()][meId()],o); save(o); };
    el.querySelectorAll('[data-mbconnect]').forEach(b=>b.onclick=()=>connectFlow(prov(b.dataset.mbconnect)));
    const cp=q('[data-mbcopy]'); if(cp) cp.onclick=()=>{ try{ navigator.clipboard.writeText(bccAddr()); }catch(e){} toast('Bcc address copied'); };
    const c=conn(); if(c){ const p=prov(c.provider);
      const re=q('[data-mbre]'); if(re) re.onclick=()=>connectFlow(p,true);
      const sy=q('[data-mbsync]'); if(sy) sy.onclick=()=>{ put(x=>x.last=Date.now()); toast('Up to date'); };
      const bk=q('[data-mbbreak]'); if(bk) bk.onclick=()=>{ try{ if(window.MSNOTIF) MSNOTIF.push(isAdmin()?'admin':'distributor',{ev:'reconnect',title:'Your '+p.short+' needs reconnecting',body:'Emails aren’t being logged or sent from your mailbox until you reconnect.',href:'Merchsmith Emails.html'+(isAdmin()?'?scope=platform':'')+'#tab=mailbox'}); }catch(x){} put(x=>x.state='reauth'); toast(p.short+' stopped accepting Merchsmith’s access'); };
      q('[data-mbdisc]').onclick=()=>ask('Disconnect '+p.short+'?','New emails stop being logged and emails you write go through Merchsmith’s sending service. Emails already logged stay on the records.','Disconnect',()=>{ const o=db(); delete o.users[ORGK()][meId()]; save(o); toast(p.short+' disconnected'); });
      el.querySelectorAll('[data-mbo]').forEach(i=>i.onchange=()=>{ put(x=>x.opts[i.dataset.mbo]=i.checked); toast('Saved'); });
      const xi=q('[data-mbxin]'); q('[data-mbxadd]').onclick=()=>{ const v=xi.value.trim().toLowerCase(); if(!/^(@[\w.-]+\.\w+|[^@\s]+@[\w.-]+\.\w+)$/.test(v)) return toast('Enter an email address or @domain'); put(x=>{ x.exclude=x.exclude||[]; if(!x.exclude.includes(v)) x.exclude.push(v); }); toast('Emails with '+v+' won’t be logged'); };
      el.querySelectorAll('[data-mbxrm]').forEach(b=>b.onclick=()=>put(x=>x.exclude.splice(+b.dataset.mbxrm,1)));
      el.querySelectorAll('[data-mbprv]').forEach(b=>b.onclick=()=>{ const o=db(), k=ORGK()+':'+meId(); o.priv[k]=o.priv[k]||{}; o.priv[k][b.dataset.mbprv]=!o.priv[k][b.dataset.mbprv]; save(o); toast(o.priv[k][b.dataset.mbprv]?'Marked private: only you and your admins see what it says':'Shared with your team'); }); }
    el.querySelectorAll('[data-mbpol]').forEach(s=>s.onchange=()=>{ const o=db(); o.policy[s.dataset.mbpol]=/^\d+$/.test(s.value)?+s.value:s.value; save(o); toast('Saved for the whole platform'); });
    el.querySelectorAll('[data-mbpol-offer]').forEach(s=>s.onchange=()=>{ const o=db(); o.policy.offer[s.dataset.mbpolOffer]=s.value; save(o); toast('Saved for the whole platform'); }); }

  const css=`
  .mb{display:flex;flex-direction:column;gap:16px;}
  .mb-hero{display:grid;grid-template-columns:1.2fr 1fr;gap:24px;background:var(--paper);border-radius:14px;padding:20px 22px;} .mb-hero h3{font-family:var(--serif);font-weight:500;font-size:24px;margin:0 0 8px;} .mb-hero p{margin:0 0 8px;font-size:14px;line-height:1.55;color:var(--ink-2);}
  .mb-steps{margin:0;padding:0;list-style:none;counter-reset:s;display:flex;flex-direction:column;gap:10px;} .mb-steps li{counter-increment:s;display:grid;grid-template-columns:26px 1fr;gap:0 10px;font-size:13.5px;} .mb-steps li::before{content:counter(s);grid-row:span 2;width:24px;height:24px;border-radius:50%;background:var(--periwinkle-deep);color:#fff;font-weight:800;font-size:12px;display:grid;place-items:center;} .mb-steps span{color:var(--text-soft);font-size:12.5px;}
  .mb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:14px;}
  .mb-pv{border:1px solid var(--line-soft);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px;background:#fff;} .mb-pv p{margin:0;font-size:13px;color:var(--ink-2);flex:1;} .mb-pv .pp-btn{align-self:flex-start;}
  .mb-pvh{display:flex;align-items:center;gap:12px;} .mb-pvh>div{display:flex;flex-direction:column;} .mb-pvh b{font-size:15.5px;} .mb-pvh span{font-size:12.5px;color:var(--text-soft);}
  .mb-tag{margin-left:auto;font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);border-radius:5px;padding:2px 7px;}
  .mb-tile{flex:none;border-radius:10px;color:#fff;font-weight:800;display:grid;place-items:center;}
  .mb-sm{font-size:12.5px;color:var(--text-soft);line-height:1.5;margin:6px 0 0;} .mb-in{margin:-4px 0 4px 26px;}
  .mb-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:16px;}
  .mb-panel{display:flex;flex-direction:column;gap:12px;min-width:0;} .mb-panel h3{font-family:var(--serif);font-weight:500;font-size:21px;margin:0;}
  .mb-bcc{display:flex;gap:8px;align-items:center;flex-wrap:wrap;} .mb-bcc code{font-size:13px;background:var(--paper);border-radius:8px;padding:8px 10px;word-break:break-all;}
  .mb-who{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;} .mb-who b{display:block;font-size:13.5px;} .mb-who span{font-size:12.5px;color:var(--text-soft);line-height:1.5;}
  .mb-conn{display:flex;align-items:center;gap:14px;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;flex-wrap:wrap;} .mb-conn.ok{border-left:4px solid #2f9e62;} .mb-conn.bad{border-left:4px solid #d2434d;}
  .mb-cm{flex:1;min-width:200px;display:flex;flex-direction:column;gap:2px;} .mb-cm b{font-size:15.5px;word-break:break-all;} .mb-cm span{font-size:12.5px;color:var(--text-soft);} .mb-ca{display:flex;gap:6px;flex-wrap:wrap;}
  .mb-ex{display:flex;flex-direction:column;gap:6px;} .mb-ex>span{font-size:12.5px;font-weight:700;color:var(--ink-2);}
  .mb-chips{display:flex;flex-wrap:wrap;gap:6px;} .mb-chips span{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;background:var(--paper);border-radius:999px;padding:3px 4px 3px 10px;} .mb-chips button{border:0;background:none;cursor:pointer;font-size:15px;color:var(--muted);padding:0 4px;} .mb-chips em{font-size:12.5px;color:var(--muted);}
  .mb-exadd{display:flex;gap:6px;} .mb-exadd input{flex:1;min-width:0;font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:7px 10px;}
  .mb-log{display:flex;flex-direction:column;} .mb-li{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--paper-2,#f1f0ec);} .mb-li>div{min-width:0;display:flex;flex-direction:column;} .mb-li b{font-size:13.5px;} .mb-li span{font-size:13px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .mb-li em{font-style:normal;font-size:11.5px;color:var(--muted);} .mb-li.prv span{color:var(--muted);} .mb-li i{font-style:normal;font-weight:700;color:var(--ink-3);}
  .mb-dir{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3);}
  .mb-tb{width:100%;border-collapse:collapse;font-size:13.5px;} .mb-tb th{text-align:left;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);padding:6px 8px;border-bottom:1px solid var(--line-soft);} .mb-tb td{padding:8px;border-bottom:1px solid var(--paper-2,#f1f0ec);vertical-align:middle;} .mb-tb select{font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:8px;padding:5px 8px;background:#fff;}
  .mb-dev{font-size:12px;color:var(--text-soft);line-height:1.5;min-width:260px;}
  .mb-pn{display:inline-flex;align-items:center;gap:8px;} .mb-mu{color:var(--muted);font-size:12.5px;} .mb-you{font-style:normal;font-size:11px;font-weight:700;color:var(--periwinkle-deep);}
  .mb-st{font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;background:var(--paper);color:var(--ink-3);white-space:nowrap;} .mb-st.ok{background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);} .mb-st.bad{background:var(--tint-red,#fdecec);color:#b4232c;}
  .mb-lock{background:var(--paper);border-radius:12px;padding:10px 13px;font-size:12.5px;color:var(--ink-2);} .mb-lock b{display:block;font-size:13.5px;color:var(--ink);}
  .mb-proto{align-self:flex-start;font-size:12px;color:var(--muted);} .mb-warn{background:var(--tint-red,#fdecec);color:#8f1d24;border-radius:12px;padding:11px 14px;font-size:13.5px;line-height:1.5;}
  .mb-ban{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 24px;background:var(--tint-amber,#fdf3dc);color:#7a5410;border-radius:12px;padding:15px 20px;font-size:13.5px;line-height:1.5;margin:18px 0 0;} .mb-ban .pp-link{font-weight:800;color:inherit;}
  .mb-sech{font-family:var(--serif);font-weight:500;font-size:24px;margin:12px 0 0;}
  .mb-modal{position:fixed;inset:0;background:rgba(20,22,45,.45);display:grid;place-items:safe center;z-index:1700;padding:16px;overflow:auto;}
  .mb-dlg{background:#fff;border-radius:16px;max-width:480px;width:100%;padding:20px 22px;display:flex;flex-direction:column;gap:10px;box-shadow:0 24px 60px rgba(20,22,45,.3);font-family:var(--sans);} .mb-dlg h5{margin:6px 0 0;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3);} .mb-dlg p{font-size:14px;margin:4px 0;}
  .mb-perm{margin:0;padding-left:18px;font-size:13.5px;line-height:1.45;display:flex;flex-direction:column;gap:7px;} .mb-perm b{display:block;} .mb-perm span{display:block;font-size:12.5px;color:var(--text-soft);}
  .mb-priv{background:var(--tint-peri,#eef0fb);border-radius:12px;padding:11px 14px;font-size:13px;line-height:1.5;color:var(--ink-2);} .mb-priv b{display:block;color:var(--ink);font-size:13.5px;margin-bottom:2px;}
  .mb-extbar{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;background:var(--paper);border-radius:10px;padding:8px 10px;} .mb-extbar em{margin-left:auto;font-style:normal;font-weight:600;color:var(--muted);font-size:11px;}
  @media(max-width:760px){.mb-hero{grid-template-columns:1fr;} .mb-tb{display:block;overflow-x:auto;} .mb-li{grid-template-columns:1fr auto;} .mb-dir{display:none;}}`;
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  return {render,conn,fromLabel,banner,PROV};
})();
