/* ============================================================
   activity.js — one Activity timeline for contacts, organisations and projects (Nov 2026).
   Merges logged emails (Emails › Mailbox / Bcc address), phone calls, chat messages and meetings,
   newest first, with filters. Distributor and Platform Admin only — customers and suppliers never
   see it.
   · Emails open to show the text, attachments (opened from the sender's mailbox, never copied) and
     whether they were opened. Reply from here: it goes from your connected Gmail / Outlook (so it's
     in your Sent folder), or through Merchsmith's sending service if you haven't connected.
   · Private emails show to the team as "Private email from X" + date. The owner sees them; company
     admins can open them ("Open as admin"), which is recorded in the audit log.
   · In a Merchsmith support (ghost) session without calls & emails permission, all content is
     replaced by "Hidden during Merchsmith support session" (MSGHOST.contentHidden()).
   Used by: Organisations (customer + supplier panels, person profiles) and the project page
   (Activity button). PROTOTYPE: items are generated per record; replies and admin opens are stored.
   Store: localStorage 'ms-activity-v1' {added:{scopeKey:[item]}, opened:[{at,who,item}]}
   window.MSACT: sectionHTML(scope) · wire(root) · open(scope)
     scope = {kind:'org'|'person'|'project', key, name, people:[contact names], org}
   ============================================================ */
window.MSACT=window.MSACT||(function(){
  const KEY='ms-activity-v1';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const role=()=>(window.MSID&&MSID.current?MSID.current():'distributor');
  const allowed=()=>['admin','distributor'].includes(role());
  const hidden=()=>!!(window.MSGHOST&&MSGHOST.contentHidden());
  const hash=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
  const ago=d=>{ const m=Math.round((Date.now()-new Date(d))/60000); return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)===1?'yesterday':Math.round(m/1440)+' days ago'; };
  const me=()=>{ const i=window.MSID&&MSID.get?MSID.get():null; return {name:(i&&i.who)||'Jess Doyle',admin:/admin|operator/i.test((i&&i.role)||'Account Admin')}; };
  function db(){ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.added=o.added||{}; o.opened=o.opened||[]; return o; }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} }
  function toast(t){ let el=document.querySelector('.act-toast'); if(!el){ el=document.createElement('div'); el.className='act-toast'; document.body.appendChild(el); }
    el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),2800); }
  // the signed-in person's mailbox (Emails › Mailbox) decides how a reply is sent
  function mailbox(){ try{ const o=JSON.parse(localStorage.getItem('ms-mailbox-v1')||'null'); const k=role()==='admin'?'merchsmith':'mojo';
      const U=o&&o.users&&o.users[k]; if(!U) return null; const c=Object.values(U).find(x=>x&&x.state==='ok'&&(!x.opts||x.opts.send!==false)); return c?{short:c.provider==='microsoft'?'Outlook':'Gmail',email:c.email}:null; }catch(e){ return null; } }

  const TEAM=()=>role()==='admin'?['Morgan Slade','Priya Raman','Tom Whitfield']:['Jess Doyle','Cara Lyon','Raf Price'];
  const skey=s=>s.kind+':'+s.key;
  // generated history for a record, so every panel has something real-looking to show
  function seed(s){ const H=36e5, now=Date.now(), h=hash(skey(s)), T=TEAM(), P=(s.people&&s.people.length?s.people:[s.name]).slice(0,3), p0=P[0], p1=P[1]||P[0];
    const proj=s.kind==='project'?s.name:(s.project||'Autumn Giveaways'), first=n=>String(n).split(' ')[0];
    const it=(id,o)=>Object.assign({id:skey(s)+':'+id,proj},o);
    return [
      it('e1',{type:'email',dir:'in',who:p0,by:T[0],at:now-(1+h%3)*H,subj:'Re: '+proj+' – mug artwork',body:`Hi ${first(T[0])},\n\nThanks for the revised visual. Could the logo be 10mm higher on the mug? Otherwise we’re happy to go ahead.\n\nThanks,\n${first(p0)}`,att:['Mug artwork notes.pdf']}),
      it('c1',{type:'call',dir:'out',who:p0,by:T[0],at:now-(5+h%4)*H,dur:372,sum:`Talked through the ${proj} delivery date. ${first(p0)} needs everything by the 20th; agreed to split the mugs into an earlier delivery.`}),
      it('e2',{type:'email',dir:'out',who:p0,by:T[0],at:now-(26+h%6)*H,subj:'Revised proof attached',body:`Hi ${first(p0)},\n\nPlease find the revised proof attached. Let me know if you’re happy and we’ll book it in.\n\nBest,\n${first(T[0])}`,att:['Proof v2 · Ceramic Mug.pdf'],opens:2}),
      it('m1',{type:'chat',dir:'in',who:p1,by:T[1],at:now-(30+h%5)*H,body:'Can we get samples of the tote before we sign off?'}),
      it('e3',{type:'email',dir:'out',who:p1,by:T[1],at:now-(49+h%8)*H,subj:'Lunch next week?',body:`Hi ${first(p1)},\n\nAre you free for lunch on Thursday? Would be good to catch up away from the project.\n\n${first(T[1])}`,priv:true}),
      it('c2',{type:'call',dir:'in',who:p1,by:T[1],at:now-(52+h%6)*H,missed:true}),
      it('g1',{type:'meeting',who:p0,by:T[0],at:now-(120+h%24)*H,subj:proj+' kick-off',body:'Video call · 45 min · notes and 3 actions saved in Calendar'}),
      it('e4',{type:'email',dir:'in',who:p0,by:T[0],at:now-(170+h%24)*H,subj:'Brief for '+proj,body:`Hi ${first(T[0])},\n\nAttached is our brief: around 400 staff, autumn colours, mostly drinkware and bags. Budget about £18k.\n\n${first(p0)}`,att:['Brief.docx']})];
  }
  function items(s){ const o=db(); return (o.added[skey(s)]||[]).concat(seed(s)).sort((a,b)=>new Date(b.at)-new Date(a.at)); }

  const IC={email:'<path d="M3 6.5h18v11H3z"/><path d="m3 7 9 6 9-6"/>',call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',chat:'<path d="M21 11.5a8 8 0 0 1-11.8 7L4 20l1.5-5.2A8 8 0 1 1 21 11.5z"/>',meeting:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',lock:'<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>'};
  const ic=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||16}" height="${s||16}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
  const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  const FILTERS=[['all','All'],['email','Emails'],['call','Calls'],['chat','Chat'],['meeting','Meetings']];

  function rowHTML(e,st){ const H=hidden(), m=me(), mineP=e.by===m.name, priv=e.priv&&!mineP, unlocked=st.unlocked[e.id];
    const title=e.type==='email'?(e.dir==='in'?`Email from ${esc(e.who)}`:`Email to ${esc(e.who)}`)
      :e.type==='call'?(e.missed?`Missed call from ${esc(e.who)}`:`Call ${e.dir==='in'?'from':'with'} ${esc(e.who)}${e.dur?' · '+mmss(e.dur):''}`)
      :e.type==='chat'?`Message from ${esc(e.who)}`:`Meeting with ${esc(e.who)}`;
    if(H&&e.type!=='meeting') return `<li class="act-i t-${e.type}"><span class="act-ic">${ic(e.type)}</span><div class="act-b"><b>${title}</b><span class="act-hid">Hidden during Merchsmith support session</span><em>${esc(e.by)} · ${ago(e.at)}</em></div></li>`;
    if(priv&&!unlocked) return `<li class="act-i t-${e.type} prv"><span class="act-ic">${ic('lock')}</span><div class="act-b"><b>Private email ${e.dir==='in'?'from':'to'} ${esc(e.who)}</b><span>Marked private by ${esc(e.by)}</span><em>${ago(e.at)}</em>${m.admin?`<button class="act-link" data-actunlock="${esc(e.id)}">Open as admin</button>`:''}</div></li>`;
    const sub=e.type==='email'?esc(e.subj):e.type==='call'?(e.sum?esc(e.sum):e.missed?'No voicemail left':''):esc(e.type==='chat'?e.body:e.subj);
    const open=st.open===e.id&&e.type==='email';
    return `<li class="act-i t-${e.type}${open?' open':''}${e.priv?' prv':''}"><span class="act-ic">${ic(e.type)}</span><div class="act-b">
      ${e.type==='email'?`<button class="act-hd" data-actopen="${esc(e.id)}" aria-expanded="${open}"><b>${title}</b><span>${sub}</span></button>`:`<b>${title}</b>${sub?`<span>${sub}</span>`:''}`}
      <em>${esc(e.by)} · ${ago(e.at)}${e.proj?' · '+esc(e.proj):''}${e.opens?` · opened ${e.opens} time${e.opens>1?'s':''}`:e.type==='email'&&e.dir==='out'?' · not opened yet':''}${e.via?' · sent from '+esc(e.via):''}${e.priv?(unlocked?' · private to '+esc(e.by)+', opened as admin':' · private'):''}</em>
      ${open?`<div class="act-mail"><div class="act-txt">${esc(e.body).replace(/\n/g,'<br>')}</div>
        ${(e.att||[]).length?`<div class="act-att">${e.att.map(a=>`<button class="act-file" data-actatt="${esc(a)}" data-actby="${esc(e.by)}">${esc(a)}</button>`).join('')}</div>`:''}
        ${st.reply===e.id?`<div class="act-rep"><textarea data-actrtext rows="3" aria-label="Reply">Hi ${esc(String(e.who).split(' ')[0])},\n\n</textarea>
          <div class="act-rf"><span>${(()=>{ const mb=mailbox(); return mb?`Sends from ${esc(mb.email)} · in your ${esc(mb.short)} Sent folder`:'Sends through Merchsmith from your company domain. <a href="Merchsmith Emails.html#tab=mailbox">Connect your mailbox</a> to send from Gmail or Outlook.'; })()}</span><button class="act-btn ghost" data-actrcancel>Cancel</button><button class="act-btn" data-actrsend="${esc(e.id)}">Send</button></div></div>`
          :`<div class="act-acts"><button class="act-btn" data-actreply="${esc(e.id)}">Reply</button>${e.dir==='in'&&window.MSLEADS?`<button class="act-btn" data-actlead="${esc(e.id)}" title="New work? Log it in Leads so it isn’t missed">Log as lead</button>`:''}</div>`}</div>`:''}
      </div></li>`; }

  function sectionHTML(s){ if(!allowed()) return '';
    return `<div class="dwr-sec act-sec" data-act="${esc(JSON.stringify(s))}">${bodyHTML(s,{f:'all',open:null,reply:null,unlocked:{}})}</div>`; }
  function bodyHTML(s,st){ let L=items(s); if(st.f!=='all') L=L.filter(e=>e.type===st.f);
    const n=t=>items(s).filter(e=>t==='all'||e.type===t).length;
    return `<div class="act-h"><h4>Activity</h4><span class="act-sub">Emails, calls, chat and meetings${hidden()?' · content hidden in this support session':''}</span></div>
      <div class="act-f" role="tablist">${FILTERS.map(([k,l])=>`<button class="${st.f===k?'on':''}" data-actf="${k}">${l} <i>${n(k)}</i></button>`).join('')}</div>
      <ul class="act-l">${L.map(e=>rowHTML(e,st)).join('')||'<li class="act-none">Nothing yet.</li>'}</ul>
      <p class="act-note">Emails appear here when someone on your team has connected their mailbox or used their Bcc address. Only your team sees this; customers and suppliers never do.</p>`; }

  function wire(root){ if(!root) return; root.querySelectorAll('[data-act]').forEach(sec=>{ if(sec._act) return; sec._act=1;
    const s=JSON.parse(sec.dataset.act), st={f:'all',open:null,reply:null,unlocked:{}};
    const draw=()=>{ sec.innerHTML=bodyHTML(s,st); };
    sec.addEventListener('click',ev=>{ const t=ev.target.closest('button,a'); if(!t||!sec.contains(t)) return;
      if(t.dataset.actf){ st.f=t.dataset.actf; draw(); return; }
      if(t.dataset.actopen){ st.open=st.open===t.dataset.actopen?null:t.dataset.actopen; st.reply=null; draw(); return; }
      if(t.dataset.actunlock){ const e=items(s).find(x=>x.id===t.dataset.actunlock); st.unlocked[t.dataset.actunlock]=1; st.open=t.dataset.actunlock;
        const o=db(); o.opened.unshift({at:new Date().toISOString(),who:me().name,item:e?(e.subj||''):'',owner:e?e.by:''}); save(o);
        toast('Opened as admin. This is recorded in the audit log.'); draw(); return; }
      if(t.dataset.actatt){ toast('Opens '+t.dataset.actatt+' from '+t.dataset.actby+'’s mailbox (prototype)'); return; }
      if(t.dataset.actlead&&window.MSLEADS){ const e=items(s).find(x=>x.id===t.dataset.actlead); if(e) MSLEADS.quickAdd({custId:s.key||'',company:s.name,contact:{n:e.who},subject:String(e.subj||'').replace(/^re:\s*/i,''),message:e.body||'',source:'email'}); return; }
      if(t.dataset.actreply){ st.reply=t.dataset.actreply; draw(); const ta=sec.querySelector('[data-actrtext]'); if(ta){ ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); } return; }
      if(t.hasAttribute('data-actrcancel')){ st.reply=null; draw(); return; }
      if(t.dataset.actrsend){ const e=items(s).find(x=>x.id===t.dataset.actrsend), txt=sec.querySelector('[data-actrtext]').value.trim(); if(!txt) return toast('Write your reply first');
        const mb=mailbox(), o=db(), k=skey(s); o.added[k]=o.added[k]||[];
        o.added[k].unshift({id:k+':r'+Date.now().toString(36),type:'email',dir:'out',who:e.who,by:me().name,at:new Date().toISOString(),subj:/^re:/i.test(e.subj)?e.subj:'Re: '+e.subj,body:txt,proj:e.proj,via:mb?mb.short:'Merchsmith'});
        save(o); st.reply=null; st.open=null; toast(mb?'Sent from your '+mb.short+'. It’s in your Sent folder.':'Sent through Merchsmith'); draw(); return; } }); }); }

  // project page: a side panel
  function open(s){ if(!allowed()) return; let p=document.getElementById('actPanel'); if(!p){ p=document.createElement('div'); p.id='actPanel'; document.body.appendChild(p); }
    p.className='act-panel on'; p.innerHTML=`<div class="act-scrim" data-actx></div><aside class="act-side" role="dialog" aria-label="${esc(s.name)} activity"><div class="act-sh"><b>${esc(s.name)}</b><button class="act-x" data-actx aria-label="Close">×</button></div>${sectionHTML(s)}</aside>`;
    p.querySelectorAll('[data-actx]').forEach(b=>b.onclick=()=>{ p.className='act-panel'; p.innerHTML=''; }); wire(p); }
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-msact-open]'); if(!b) return; e.preventDefault(); try{ open(JSON.parse(b.dataset.msactOpen)); }catch(x){} });
  // hide the project Activity button for customers and suppliers
  function gate(){ document.querySelectorAll('[data-msact-open]').forEach(b=>{ b.hidden=!allowed(); }); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',gate); else gate();

  const css=`
  .act-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px;} .act-h h4{margin:0;} .act-sub{font-size:12px;color:var(--muted);}
  .act-f{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 8px;} .act-f button{font:inherit;font-size:12px;font-weight:700;border:1.5px solid var(--line-soft);background:#fff;color:var(--ink-3);border-radius:999px;padding:4px 10px;cursor:pointer;} .act-f button.on{background:var(--periwinkle-deep);border-color:var(--periwinkle-deep);color:#fff;} .act-f i{font-style:normal;opacity:.7;margin-left:2px;}
  .act-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;}
  .act-i{display:grid;grid-template-columns:30px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid var(--paper-2,#f1f0ec);}
  .act-ic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--tint-peri,#eef0fb);color:var(--periwinkle-deep);} .t-call .act-ic{background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);} .t-chat .act-ic{background:#fdf3dc;color:#8a5a0b;} .t-meeting .act-ic{background:var(--paper);color:var(--ink-3);} .prv .act-ic{background:var(--paper);color:var(--ink-3);}
  .act-b{min-width:0;display:flex;flex-direction:column;gap:2px;} .act-b b{font-size:13.5px;} .act-b>span{font-size:13px;color:var(--ink-2);line-height:1.45;} .act-b em{font-style:normal;font-size:11.5px;color:var(--muted);}
  .act-hd{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;} .act-hd:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:2px;border-radius:4px;} .act-hd span{font-size:13px;color:var(--ink-2);} .act-hd:hover b{color:var(--periwinkle-deep);}
  .act-hid{font-style:italic;color:var(--muted)!important;}
  .act-mail{margin-top:6px;border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;background:#fff;} .act-txt{font-size:13.5px;line-height:1.55;color:var(--ink);}
  .act-att{display:flex;gap:6px;flex-wrap:wrap;} .act-file{font:inherit;font-size:12px;font-weight:600;border:1px solid var(--line-soft);background:var(--paper);border-radius:8px;padding:5px 9px;cursor:pointer;color:var(--ink-2);}
  .act-acts{display:flex;gap:6px;} .act-btn{font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:9px;padding:7px 13px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;} .act-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);}
  .act-link{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);text-decoration:underline;align-self:flex-start;}
  .act-rep{display:flex;flex-direction:column;gap:8px;} .act-rep textarea{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft);border-radius:10px;padding:9px 11px;resize:vertical;}
  .act-rf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;} .act-rf span{flex:1;min-width:200px;font-size:12px;color:var(--muted);}
  .act-note{font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.5;} .act-none{font-size:13px;color:var(--muted);padding:10px 0;}
  .act-panel{display:none;} .act-panel.on{display:block;position:fixed;inset:0;z-index:1500;} .act-scrim{position:absolute;inset:0;background:rgba(20,22,45,.3);}
  .act-side{position:absolute;top:0;right:0;bottom:0;width:min(520px,100%);background:#fff;box-shadow:-18px 0 50px rgba(20,22,45,.18);overflow:auto;padding:0 22px 30px;font-family:var(--sans);} .act-side .dwr-sec{border:0;padding:0;}
  .act-sh{position:sticky;top:0;background:#fff;display:flex;justify-content:space-between;align-items:center;padding:18px 0 12px;z-index:1;} .act-sh b{font-family:var(--serif);font-weight:500;font-size:22px;} .act-x{border:0;background:none;font-size:26px;color:var(--muted);cursor:pointer;}
  .act-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2000;pointer-events:none;} .act-toast.on{opacity:1;transform:translateX(-50%);}`;
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  return {sectionHTML,wire,open};
})();
