/* ============================================================
   saved-replies.js — Saved replies: TEAM (shared by everyone at the organisation, edited by Admins)
   and MINE (each person's own). Used by Emails (compose + Saved replies tab) and Leads (reply box,
   chase emails). Store: 'ms-email-v1' → snips[org] (team; was the only list before Nov 2026) and
   snipsMe[person] (personal). Each reply: {id, name, body, subject?, cat:'leads'|''}.
   Merge fields: {{recipient.first}} {{company}} {{need}} {{project}} {{needed_by}} {{me.first}} {{me.name}}
   window.MSREPLIES: team() · mine() · all() · canEditTeam() · saveTeam(list) · saveMine(list) · fill(text,ctx)
                     FIELDS · DEFAULTS · LEADS
   ============================================================ */
window.MSREPLIES=window.MSREPLIES||(function(){
  const KEY='ms-email-v1';
  const J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{}; }catch(e){ return {}; } };
  const P=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const role=()=>(window.MSID&&MSID.current?MSID.current():'distributor');
  const ORG=()=>role()==='admin'?'merchsmith':'mojo';
  const me=()=>{ try{ return (window.MSID&&MSID.get&&MSID.get())||{who:'Jess Doyle',role:'Account Admin'}; }catch(e){ return {who:'Jess Doyle',role:'Account Admin'}; } };
  const DEFAULTS=[{id:'s1',name:'Chasing proof approval',body:'Hi {{recipient.first}},\n\nJust checking in on the proof we sent over. Once it’s approved we can get it into production, so we’re on track for your delivery date.\n\nLet me know if you’d like any changes.'},
    {id:'s2',name:'Delivery update',body:'Hi {{recipient.first}},\n\nA quick update on your order: it’s been dispatched and should arrive within 2 working days. I’ll send tracking as soon as I have it.'},
    {id:'s3',name:'Artwork files needed',body:'Hi {{recipient.first}},\n\nCould you send your logo as a vector file (AI, EPS, SVG or PDF)? It keeps the print sharp at every size.'},
    {id:'s4',name:'Thanks for your order',body:'Hi {{recipient.first}},\n\nThanks for your order. I’ll keep you updated at each stage, and you can reply to this email any time.'}];
  const LEADS=[
    {id:'lead-thanks',cat:'leads',name:'Thanks for your enquiry',body:'Hi {{recipient.first}},\n\nThanks for getting in touch about {{need}}. I’d be happy to help.\n\nI’ll put some ideas together and come back to you shortly. If you have a date in mind, or any brand guidelines, send them over and I’ll make sure everything fits.\n\nBest wishes,\n{{me.first}}'},
    {id:'lead-questions',cat:'leads',name:'A few questions before we quote',body:'Hi {{recipient.first}},\n\nThanks for your enquiry about {{need}}. So I can give you accurate prices, could you let me know:\n\n• Roughly how many of each item you need\n• When you need them by\n• Your logo and colours (a vector file is best)\n• Who the items are for, so I can suggest the right products\n\nThanks,\n{{me.first}}'},
    {id:'lead-ideas',cat:'leads',name:'Your ideas are ready',body:'Hi {{recipient.first}},\n\nI’ve put together some ideas for {{project}}. You can see everything, with prices, in your project, and leave comments on anything you like.\n\nHappy to talk it through whenever suits you.\n\n{{me.first}}'},
    {id:'lead-chase1',cat:'leads',name:'Chase 1: just checking in',body:'Hi {{recipient.first}},\n\nJust checking you saw the ideas I sent for {{project}}. Do you have any questions, or would you like me to change anything?\n\n{{me.first}}'},
    {id:'lead-chase2',cat:'leads',name:'Chase 2: last nudge',body:'Hi {{recipient.first}},\n\nI don’t want to fill your inbox, so this is my last nudge on {{project}}. If the timing isn’t right, no problem at all: just let me know and I’ll close it for now. If you’d still like to go ahead, I can hold these prices for another two weeks.\n\n{{me.first}}'}];
  function team(){ const o=J(); o.snips=o.snips||{}; let ch=false;
    if(!o.snips[ORG()]){ o.snips[ORG()]=DEFAULTS.map(s=>Object.assign({},s)); ch=true; }
    o.leadSnips=o.leadSnips||{}; if(ORG()==='mojo'&&!o.leadSnips[ORG()]){ o.snips[ORG()]=LEADS.map(s=>Object.assign({},s)).concat(o.snips[ORG()].filter(s=>!LEADS.some(x=>x.id===s.id))); o.leadSnips[ORG()]=1; ch=true; }
    if(ch) P(o); return o.snips[ORG()]; }
  function mine(){ const o=J(); return ((o.snipsMe||{})[me().who])||[]; }
  const all=()=>team().map(s=>Object.assign({scope:'team'},s)).concat(mine().map(s=>Object.assign({scope:'mine'},s)));
  const canEditTeam=()=>role()==='admin'||/admin/i.test(me().role||'');
  function saveTeam(list){ if(!canEditTeam()) return false; const o=J(); o.snips=o.snips||{}; o.snips[ORG()]=list; P(o); return true; }
  function saveMine(list){ const o=J(); o.snipsMe=o.snipsMe||{}; o.snipsMe[me().who]=list; P(o); return true; }
  const FIELDS=[['recipient.first','their first name'],['company','their company'],['need','what they need'],['project','the project name'],['needed_by','their needed-by date'],['me.first','your first name'],['me.name','your full name']];
  // fill merge fields; anything we can't fill becomes [like this] so it's easy to spot before sending
  function fill(text,ctx){ ctx=ctx||{}; const m=me(), first=s=>String(s||'').trim().split(/\s+/)[0]||'';
    const V={'recipient.first':ctx.first||'there',company:ctx.company,need:ctx.need,project:ctx.project,needed_by:ctx.neededBy,'me.first':first(m.who),'me.name':m.who};
    return String(text||'').replace(/\{\{\s*([\w.]+)\s*\}\}/g,(x,k)=>V[k]?V[k]:'['+((FIELDS.find(f=>f[0]===k)||[k,k])[1])+']'); }
  return {team,mine,all,canEditTeam,saveTeam,saveMine,fill,FIELDS,DEFAULTS,LEADS};
})();
