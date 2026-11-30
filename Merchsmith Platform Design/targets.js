/* targets.js — Orders → Team targets and Company targets tabs. Team sales targets by month, recurring every year.
   Company targets (Nov 2026, mountCompany): the company's monthly order value, gross profit, gross margin and
   on-time delivery, laid out like the team table (financial-year months, Q1–Q4, year, actuals underneath).
   Stored in ms-dash-targets: flat {revenue, profit, margin, ontime} are the defaults; months {'YYYY-MM':{metric:value}}
   override them and repeat into later years like the team targets. companyT(metric,ym) · companyPeriod(metric,from,to).
   Financial year (Nov 2026): an Admin sets the month it starts (fy, 0 = January; Mojo Promotions is April, so
   Apr–Mar). The table, its quarters (Q1–Q4) and year total follow it, and so do the dashboard's "This quarter"
   and "Year to date" (dashboards.js uses MSTGT.fyRange / qRange).
   Store ms-targets-v2 {metric:'profit'|'revenue', fy:0–11, members:[{name, months:{'YYYY-MM':£}}], seeded:true}
   Months before the current month are locked (kept as they were); an Admin can unlock them with Edit past months
   (each change goes in ms-targets-v2.log {at,by,who,month,from,to}). Next year copies this year's pattern until changed.
   window.MSTGT: mount(el) · members() · metric() · ensure(names,def) · monthT(name,ym) · periodT(name,from,to) · av(name,size) */
window.MSTGT=window.MSTGT||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const KEY='ms-targets-v2', J=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{metric:'profit',members:[]}; }catch(e){ return {metric:'profit',members:[]}; } }, P=v=>{ try{ localStorage.setItem(KEY,JSON.stringify(v)); }catch(e){} };
  const gbp=n=>'£'+Math.round(+n||0).toLocaleString('en-GB'), MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ym=(y,m)=>y+'-'+String(m+1).padStart(2,'0'), now=()=>new Date(), curYM=()=>ym(now().getFullYear(),now().getMonth());
  const locked=k=>k<curYM();
  const hue=n=>[...String(n)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360, ini=n=>String(n).split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const av=(n,s)=>{ s=s||28; if(window.MSPEOPLE&&MSPEOPLE.avHTML){ try{ return `<span class="tg-av" style="width:${s}px;height:${s}px">${MSPEOPLE.avHTML({n},s)}</span>`; }catch(e){} } return `<span class="tg-av ini" style="width:${s}px;height:${s}px;background:hsl(${hue(n)} 40% 48%)">${esc(ini(n))}</span>`; };
  const members=()=>J().members, metric=()=>J().metric||'profit';
  // financial year: start month (0–11). Default April (Mojo Promotions' year is Apr–Mar)
  const FY_DEF=3, fyStart=()=>{ const v=J().fy; return v!=null&&v>=0&&v<12?+v:FY_DEF; };
  // the financial year a date falls in, named by the calendar year it starts in
  const fyOf=d=>{ d=d||now(); return d.getMonth()>=fyStart()?d.getFullYear():d.getFullYear()-1; };
  const fyLabel=y=>fyStart()===0?String(y):y+'/'+String((y+1)%100).padStart(2,'0');
  const fyMonths=y=>Array.from({length:12},(_,i)=>{ const m=(fyStart()+i)%12; return {y:y+(fyStart()+i>11?1:0),m}; });
  const fyRange=d=>{ const y=fyOf(d); return {from:new Date(y,fyStart(),1),to:new Date(y+1,fyStart(),1),label:'FY '+fyLabel(y)}; };
  // the financial quarter a date falls in: Q1 is the first three months of the financial year
  const qRange=d=>{ d=d||now(); const y=fyOf(d), i=((d.getMonth()-fyStart())+12)%12, q=Math.floor(i/3), from=new Date(y,fyStart()+q*3,1); return {from,to:new Date(y,fyStart()+q*3+3,1),q:q+1,label:'Q'+(q+1)+' FY '+fyLabel(y)}; };
  const canFY=()=>!window.MSPEOPLE||!MSPEOPLE.can||(window.MSID&&MSID.current&&MSID.current()==='admin')||MSPEOPLE.can('editOrg');
  // working days: weekdays minus England bank holidays; the number per month can be changed (wd['YYYY-MM'])
  const BH=['2026-01-01','2026-04-03','2026-04-06','2026-05-04','2026-05-25','2026-08-31','2026-12-25','2026-12-28','2027-01-01','2027-03-26','2027-03-29','2027-05-03','2027-05-31','2027-08-30','2027-12-27','2027-12-28'];
  const isoD=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  function wdBase(k){ const [y,m]=k.split('-').map(Number), out=[]; const d=new Date(y,m-1,1); while(d.getMonth()===m-1){ if(d.getDay()%6&&!BH.includes(isoD(d))) out.push(new Date(d)); d.setDate(d.getDate()+1); } return out; }
  const wdN=k=>{ const o=(J().wd||{})[k]; return o!=null?+o:wdBase(k).length; };
  // the month's working days, trimmed or extended (into weekends at the end) to the set number
  function wdList(k){ const b=wdBase(k), n=wdN(k); if(n<=b.length) return b.slice(0,Math.max(1,n)); const out=b.slice(), [y,m]=k.split('-').map(Number), d=new Date(y,m-1,1); while(out.length<n&&d.getMonth()===m-1){ if(!out.some(x=>+x===+d)) out.push(new Date(d)); d.setDate(d.getDate()+1); } return out.sort((a,c)=>a-c); }
  const wdIndex=(k,date)=>wdList(k).filter(d=>d<=date).length;
  // a month with no value of its own takes the same month last year (recurring), else 0
  function monthT(name,k){ const m=J().members.find(x=>x.name===name); if(!m) return 0; let [y,mo]=k.split('-').map(Number); for(let i=0;i<6;i++){ const kk=y-i+'-'+String(mo).padStart(2,'0'); if(m.months[kk]!=null) return +m.months[kk]; } return 0; }
  // target over any period, spread across each month's working days
  function periodT(name,from,to){ let t=0; const d=new Date(from.getFullYear(),from.getMonth(),1); while(d<to){ const k=ym(d.getFullYear(),d.getMonth()), W=wdList(k), n=W.filter(x=>x>=from&&x<to).length; if(W.length) t+=monthT(name,k)*n/W.length; d.setMonth(d.getMonth()+1); } return t; }
  function ensure(names,def){ const S=J(); if(S.seeded) return; S.members=(names||[]).map(n=>({name:n,months:Object.fromEntries(fyMonths(fyOf()).map(x=>[ym(x.y,x.m),def||1400]))})); S.metric=S.metric||'profit'; S.seeded=true; P(S); }
  const team=()=>{ const T=((window.ORG_DATA&&ORG_DATA.mojoTeams)||[]).flatMap(t=>(t.users||[]).map(u=>Object.assign({team:t.name},u))).filter(u=>u.status!=='deactivated'); return T.length?T:['Jess Doyle','Cara Lyon','Ben Shaw','Will About','Tom Reed'].map(n=>({n,role:'Account Manager'})); };

  function mount(el){ if(!el) return; const st={y:fyOf(),past:false};
    // finished months are locked; an Admin can unlock them with Edit past months (each change is logged)
    const lockd=k=>locked(k)&&!(st.past&&canFY());
    const draw=()=>{ const S=J(), y=st.y, FM=fyMonths(y), ks=FM.map(x=>ym(x.y,x.m)), A=window.MSDASH&&MSDASH.actuals?MSDASH.actuals(S.metric):{}, fs=fyStart();
      // columns: three months, then that quarter's total, four times
      const cols=[]; ks.forEach((k,i)=>{ cols.push({k,mi:FM[i].m}); if(i%3===2) cols.push({q:i/3|0,ks:ks.slice(i-2,i+1)}); });
      const curQ=Math.floor((((now().getMonth()-fs)+12)%12)/3), thisFY=y===fyOf(), qcls=c=>'tg-q'+(thisFY&&c.q===curQ?' cur':'');
      const qName=c=>'Q'+(c.q+1)+'<small>'+MON[FM[c.q*3].m]+'–'+MON[FM[c.q*3+2].m]+'</small>';
      const avail=team().filter(u=>!S.members.some(m=>m.name===u.n));
      const tot=k=>S.members.reduce((a,m)=>a+monthT(m.name,k),0);
      // the team's actual for months that have started (null when none has): the people with targets, added up
      const actT=K=>{ const on=K.filter(k=>k<=curYM()); return on.length?on.reduce((t,k)=>t+S.members.reduce((x,m)=>x+((A[m.name]&&A[m.name][k])||0),0),0):null; };
      el.innerHTML=`<div class="tg">
        <div class="tg-hd"><div class="tg-seg" role="group" aria-label="Target type"><span>Target on</span><button type="button" class="${S.metric==='revenue'?'on':''}" data-tm="revenue">Revenue</button><button type="button" class="${S.metric==='profit'?'on':''}" data-tm="profit">Gross profit</button></div>
          <div class="tg-yr"><button type="button" data-ty="-1" aria-label="Previous financial year">‹</button><b>${fs===0?y:'FY '+fyLabel(y)}</b><button type="button" data-ty="1" aria-label="Next financial year">›</button></div>
          <label class="tg-fy"><span>Financial year</span>${canFY()?`<select class="tg-in" data-tfy aria-label="Financial year starts">${MON.map((m,i)=>`<option value="${i}"${i===fs?' selected':''}>${m} – ${MON[(i+11)%12]}</option>`).join('')}</select>`:`<b>${MON[fs]} – ${MON[(fs+11)%12]}</b>`}</label>
          ${canFY()?`<button type="button" class="tg-b${st.past?' on':''}" data-tpast aria-pressed="${st.past}">${st.past?'Done editing past months':'Edit past months'}</button>`:''}
          <span class="tg-sp"></span>${avail.length?`<select class="tg-in" data-tadd aria-label="Add a team member"><option value="">+ Add team member…</option>${avail.map(u=>`<option value="${esc(u.n)}">${esc(u.n)}${u.title||u.role?' · '+esc(u.title||u.role):''}</option>`).join('')}</select>`:''}</div>
        <div class="tg-tw"><table class="tg-tbl"><thead><tr><th>Team member</th>${cols.map(c=>c.q!=null?`<th class="${qcls(c)}">${qName(c)}</th>`:`<th class="${lockd(c.k)?'lk':''}${c.k===curYM()?' cur':''}">${MON[c.mi]}${c.mi===0&&fs!==0?`<small>${c.k.slice(0,4)}</small>`:''}</th>`).join('')}<th class="r">Year</th><th></th></tr></thead><tbody>
          <tr class="tg-wd"><td><b>Working days</b><small>Weekdays minus bank holidays. Change any open month.</small></td>${cols.map(c=>{ if(c.q!=null) return `<td class="${qcls(c)}"><span class="tg-ro">${c.ks.reduce((a,k)=>a+wdN(k),0)}</span></td>`; const k=c.k, n=wdN(k), own=(S.wd||{})[k]!=null; return `<td class="${lockd(k)?'lk':''}${k===curYM()?' cur':''}">${lockd(k)?`<span class="tg-ro">${n}</span>`:`<input class="tg-in${own?'':' inh'}" type="number" min="1" max="31" value="${n}" data-twd="${k}" aria-label="Working days ${k}">`}</td>`; }).join('')}<td class="r">${ks.reduce((a,k)=>a+wdN(k),0)} days</td><td></td></tr>
          ${S.members.length?S.members.map((m,ri)=>{ const yr=ks.reduce((a,k)=>a+monthT(m.name,k),0);
            return `<tr><td><span class="tg-who">${av(m.name,30)}<span><b>${esc(m.name)}</b><small>${esc((team().find(u=>u.n===m.name)||{}).title||'')}</small></span></span><span class="tg-fill"><input class="tg-in sm" type="number" min="0" step="100" placeholder="£/month" data-tfill="${ri}" aria-label="Set every open month for ${esc(m.name)}"><button type="button" class="tg-b" data-tfillb="${ri}">Fill open months</button></span></td>
              ${cols.map(c=>{ if(c.q!=null){ const qt=c.ks.reduce((a,k)=>a+monthT(m.name,k),0), qa=c.ks.filter(k=>k<=curYM()).reduce((a,k)=>a+((A[m.name]&&A[m.name][k])||0),0), any=c.ks.some(k=>k<=curYM());
                  return `<td class="${qcls(c)}"><b>${gbp(qt)}</b>${any&&A[m.name]?`<small class="${qa>=qt?'ok':'no'}">${gbp(qa)}</small>`:''}</td>`; }
                const k=c.k, v=monthT(m.name,k), own=m.months[k]!=null, a=A[m.name]&&A[m.name][k], lk=lockd(k); return `<td class="${lk?'lk':''}${k===curYM()?' cur':''}">${lk?`<span class="tg-ro">${gbp(v)}</span>`:`<input class="tg-in${own?'':' inh'}" type="number" min="0" step="100" value="${Math.round(v)}" data-tv="${ri}|${k}" aria-label="${esc(m.name)} ${k}" title="${own?'':'Repeating from last year'}">`}${a!=null&&(lk||k===curYM())?`<small class="${a>=v?'ok':'no'}">${gbp(a)}</small>`:''}</td>`; }).join('')}
              <td class="r"><b>${gbp(yr)}</b></td><td><button type="button" class="tg-x" data-trm="${ri}" aria-label="Remove ${esc(m.name)} from targets">×</button></td></tr>`; }).join('')
            :`<tr><td colspan="19"><div class="tg-empty">No one has a target yet. Add a team member above.</div></td></tr>`}</tbody>
          ${S.members.length?`<tfoot><tr><td><b>Team total</b><small class="tg-tl">Target, then actual so far</small></td>${cols.map(c=>{ const K=c.q!=null?c.ks:[c.k], t=K.reduce((a,k)=>a+tot(k),0), act=actT(K), cls=c.q!=null?qcls(c):(lockd(c.k)?'lk':'')+(c.k===curYM()?' cur':'');
              return `<td class="${cls}"><b>${gbp(t)}</b>${act!=null?`<small class="${act>=t?'ok':'no'}">${gbp(act)}</small>`:''}</td>`; }).join('')}<td class="r"><b>${gbp(ks.reduce((a,k)=>a+tot(k),0))}</b>${actT(ks)!=null?`<small class="${actT(ks)>=ks.reduce((a,k)=>a+tot(k),0)?'ok':'no'}">${gbp(actT(ks))}</small>`:''}</td><td></td></tr></tfoot>`:''}</table></div></div>`;
      const q=s=>el.querySelectorAll(s), up=fn=>{ const x=J(); fn(x); P(x); draw(); };
      q('[data-tm]').forEach(b=>b.onclick=()=>up(x=>x.metric=b.dataset.tm));
      q('[data-ty]').forEach(b=>b.onclick=()=>{ st.y+=+b.dataset.ty; draw(); });
      const pb=el.querySelector('[data-tpast]'); if(pb) pb.onclick=()=>{ st.past=!st.past; draw(); };
      const fy=el.querySelector('[data-tfy]'); if(fy) fy.onchange=()=>{ if(!canFY()) return; up(x=>{ x.fy=+fy.value; }); st.y=fyOf(); draw(); };
      const ad=el.querySelector('[data-tadd]'); if(ad) ad.onchange=()=>{ if(!ad.value) return; up(x=>{ x.seeded=true; x.members.push({name:ad.value,months:{}}); }); };
      q('[data-trm]').forEach(b=>b.onclick=()=>{ const m=J().members[+b.dataset.trm]; if(!confirm('Remove '+m.name+' from targets? Their finished months are kept in the history.')) return; up(x=>{ x.members.splice(+b.dataset.trm,1); }); });
      q('[data-twd]').forEach(i=>i.onchange=()=>{ const k=i.dataset.twd; if(lockd(k)) return; up(x=>{ x.wd=x.wd||{}; const v=Math.max(1,Math.min(31,+i.value||0)); if(v===wdBase(k).length) delete x.wd[k]; else x.wd[k]=v; }); });
      q('[data-tv]').forEach(i=>i.onchange=()=>{ const [ri,k]=i.dataset.tv.split('|'); if(lockd(k)) return; const v0=Math.max(0,+i.value||0); if(v0===monthT(J().members[+ri].name,k)&&J().members[+ri].months[k]!=null) return; up(x=>{ const v=v0; if(locked(k)) (x.log=x.log||[]).unshift({at:new Date().toISOString(),by:((window.MSID&&MSID.get&&MSID.get())||{}).who||'',who:x.members[+ri].name,month:k,from:monthT(x.members[+ri].name,k),to:v}); x.members[+ri].months[k]=v; }); });
      q('[data-tfillb]').forEach(b=>b.onclick=()=>{ const ri=+b.dataset.tfillb, v=+el.querySelector('[data-tfill="'+ri+'"]').value; if(!(v>=0)||el.querySelector('[data-tfill="'+ri+'"]').value==='') return; up(x=>{ ks.forEach(k=>{ if(!locked(k)) x.members[ri].months[k]=v; }); }); }); };
    draw(); }


  /* ---------- company targets (Orders › Company targets) ---------- */
  const CKEY='ms-dash-targets', CJ=()=>{ try{ return Object.assign({revenue:15000,margin:28,ontime:95},JSON.parse(localStorage.getItem(CKEY)||'null')||{}); }catch(e){ return {revenue:15000,margin:28,ontime:95}; } }, CP=v=>{ try{ localStorage.setItem(CKEY,JSON.stringify(v)); }catch(e){} };
  const CMET=[['revenue','Order value','£',500],['profit','Gross profit','£',250],['margin','Gross margin','%',1],['ontime','On-time delivery','%',1]];
  const isPct=m=>m==='margin'||m==='ontime';
  function companyT(met,k){ const C=CJ(), M=C.months||{}; let [y,mo]=k.split('-').map(Number);
    for(let i=0;i<6;i++){ const kk=y-i+'-'+String(mo).padStart(2,'0'); if(M[kk]&&M[kk][met]!=null) return +M[kk][met]; }
    if(met==='profit') return C.profit!=null?+C.profit:Math.round(C.revenue*C.margin/100); return +C[met]||0; }
  // £ targets over any period, spread across each month's working days (like the team targets)
  function companyPeriod(met,from,to){ let t=0; const d=new Date(from.getFullYear(),from.getMonth(),1); while(d<to){ const k=ym(d.getFullYear(),d.getMonth()), W=wdList(k), n=W.filter(x=>x>=from&&x<to).length; if(W.length) t+=companyT(met,k)*n/W.length; d.setMonth(d.getMonth()+1); } return t; }
  function mountCompany(el){ if(!el) return; const st={y:fyOf(),past:false}; const lockd=k=>locked(k)&&!(st.past&&canFY()), edit=canFY();
    const draw=()=>{ const C=CJ(), y=st.y, FM=fyMonths(y), ks=FM.map(x=>ym(x.y,x.m)), fs=fyStart(), A=window.MSDASH&&MSDASH.companyActuals?MSDASH.companyActuals():{};
      const cols=[]; ks.forEach((k,i)=>{ cols.push({k,mi:FM[i].m}); if(i%3===2) cols.push({q:i/3|0,ks:ks.slice(i-2,i+1)}); });
      const curQ=Math.floor((((now().getMonth()-fs)+12)%12)/3), thisFY=y===fyOf(), qcls=c=>'tg-q'+(thisFY&&c.q===curQ?' cur':'');
      const qName=c=>'Q'+(c.q+1)+'<small>'+MON[FM[c.q*3].m]+'–'+MON[FM[c.q*3+2].m]+'</small>';
      const fmt=(m,v)=>isPct(m)?(Math.round(v*10)/10)+'%':gbp(v);
      // target over months: £ add up, % are the average of the months
      const tgt=(m,K)=>{ const v=K.map(k=>companyT(m,k)); return isPct(m)?v.reduce((a,b)=>a+b,0)/v.length:v.reduce((a,b)=>a+b,0); };
      // actual over the months that have started: £ add up; margin = profit ÷ order value; on time = on-time deliveries ÷ deliveries
      const act=(m,K)=>{ const on=K.filter(k=>k<=curYM()); if(!on.length) return null; const g=f=>on.reduce((a,k)=>a+((A[k]||{})[f]||0),0);
        if(m==='margin'){ const r=g('revenue'); return r?g('profit')/r*100:null; } if(m==='ontime'){ const d=g('del'); return d?g('ot')/d*100:null; } return g(m); };
      const cell=(m,K,cls,inner)=>{ const t=tgt(m,K), a=act(m,K); return `<td class="${cls}">${inner!=null?inner:`<b>${fmt(m,t)}</b>`}${a!=null?`<small class="${a>=t?'ok':'no'}">${fmt(m,a)}</small>`:''}</td>`; };
      el.innerHTML=`<div class="tg">
        <div class="tg-hd"><div class="tg-yr"><button type="button" data-cy="-1" aria-label="Previous financial year">‹</button><b>${fs===0?y:'FY '+fyLabel(y)}</b><button type="button" data-cy="1" aria-label="Next financial year">›</button></div>
          <label class="tg-fy"><span>Financial year</span>${edit?`<select class="tg-in" data-cfy aria-label="Financial year starts">${MON.map((m,i)=>`<option value="${i}"${i===fs?' selected':''}>${m} – ${MON[(i+11)%12]}</option>`).join('')}</select>`:`<b>${MON[fs]} – ${MON[(fs+11)%12]}</b>`}</label>
          ${edit?`<button type="button" class="tg-b${st.past?' on':''}" data-cpast aria-pressed="${st.past}">${st.past?'Done editing past months':'Edit past months'}</button>`:''}<span class="tg-sp"></span></div>
        <div class="tg-tw"><table class="tg-tbl"><thead><tr><th>Company target</th>${cols.map(c=>c.q!=null?`<th class="${qcls(c)}">${qName(c)}</th>`:`<th class="${lockd(c.k)?'lk':''}${c.k===curYM()?' cur':''}">${MON[c.mi]}${c.mi===0&&fs!==0?`<small>${c.k.slice(0,4)}</small>`:''}</th>`).join('')}<th class="r">Year</th></tr></thead><tbody>
          ${CMET.map(([m,lbl,u,step])=>`<tr><td><b>${lbl}</b><small class="tg-tl">${u==='£'?'£ per month':isPct(m)?'%, the quarter and year show the average':''}</small>${edit?`<span class="tg-fill"><input class="tg-in sm" type="number" min="0" step="${step}" placeholder="${u==='£'?'£/month':'%'}" data-cfill="${m}" aria-label="Set every open month: ${lbl}"><button type="button" class="tg-b" data-cfillb="${m}">Fill open months</button></span>`:''}</td>
            ${cols.map(c=>{ if(c.q!=null) return cell(m,c.ks,qcls(c)); const k=c.k, v=companyT(m,k), own=((C.months||{})[k]||{})[m]!=null, lk=lockd(k)||!edit;
              return cell(m,[k],(lockd(k)?'lk':'')+(k===curYM()?' cur':''),lk?`<span class="tg-ro">${fmt(m,v)}</span>`:`<input class="tg-in${own?'':' inh'}" type="number" min="0" step="${step}" value="${isPct(m)?v:Math.round(v)}" data-cv="${m}|${k}" aria-label="${lbl} ${k}" title="${own?'':'Repeating from last year'}">`); }).join('')}
            ${cell(m,ks,'r')}</tr>`).join('')}</tbody></table></div></div>`;
      const q=s=>el.querySelectorAll(s), up=fn=>{ const x=CJ(); x.months=x.months||{}; fn(x); CP(x); draw(); };
      q('[data-cy]').forEach(b=>b.onclick=()=>{ st.y+=+b.dataset.cy; draw(); });
      const pb=el.querySelector('[data-cpast]'); if(pb) pb.onclick=()=>{ st.past=!st.past; draw(); };
      const fy=el.querySelector('[data-cfy]'); if(fy) fy.onchange=()=>{ if(!canFY()) return; const T=J(); T.fy=+fy.value; P(T); st.y=fyOf(); draw(); };
      q('[data-cv]').forEach(i=>i.onchange=()=>{ const [m,k]=i.dataset.cv.split('|'); if(lockd(k)||!edit) return; const v=Math.max(0,+i.value||0); if(v===companyT(m,k)&&((CJ().months||{})[k]||{})[m]!=null) return;
        up(x=>{ if(locked(k)) (x.log=x.log||[]).unshift({at:new Date().toISOString(),by:((window.MSID&&MSID.get&&MSID.get())||{}).who||'',metric:m,month:k,from:companyT(m,k),to:v}); (x.months[k]=x.months[k]||{})[m]=v; }); });
      q('[data-cfillb]').forEach(b=>b.onclick=()=>{ const m=b.dataset.cfillb, inp=el.querySelector('[data-cfill="'+m+'"]'); if(inp.value==='') return; const v=Math.max(0,+inp.value||0); up(x=>{ ks.forEach(k=>{ if(!locked(k)) (x.months[k]=x.months[k]||{})[m]=v; }); }); }); };
    draw(); }

  const css=`
  .tg{display:flex;flex-direction:column;gap:14px;margin-top:6px;} .tg-hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;} .tg-sp{flex:1;}
  .tg-seg{display:flex;align-items:center;gap:4px;background:var(--g100,#f2f4f7);border-radius:10px;padding:3px;} .tg-seg span{font-size:12px;font-weight:700;color:var(--muted);padding:0 8px;} .tg-seg button{border:0;background:none;font:inherit;font-size:13px;font-weight:700;color:var(--ink-3);padding:7px 14px;border-radius:8px;cursor:pointer;} .tg-seg button.on{background:#fff;color:var(--periwinkle-deep);box-shadow:0 1px 3px rgba(16,24,40,.12);}
  .tg-yr{display:flex;align-items:center;gap:6px;} .tg-yr b{font-size:16px;min-width:46px;text-align:center;} .tg-yr button{width:30px;height:30px;border-radius:9px;border:1.5px solid var(--line-soft);background:#fff;font-size:16px;cursor:pointer;}
  .tg-lede,.tg-note{margin:0;font-size:13px;color:var(--text-soft,#667085);line-height:1.5;max-width:900px;} .tg-lk{font-size:11px;}
  .tg-in{font:inherit;font-size:13px;border:1.5px solid var(--line-soft);border-radius:8px;padding:6px 7px;background:#fff;color:var(--ink);width:100%;min-width:0;text-align:right;font-variant-numeric:tabular-nums;} .tg-in.inh{color:var(--muted);font-style:italic;} .tg-in.sm{width:96px;} select.tg-in{text-align:left;width:auto;padding:8px 10px;}
  .tg-tw{border:1px solid var(--line-soft);border-radius:14px;background:#fff;overflow-x:auto;} .tg-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:1560px;}
  .tg-fy{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--muted);} .tg-fy b{font-size:13px;color:var(--ink);} .tg-fy select.tg-in{font-weight:700;}
  .tg-tbl th small{display:block;font-size:10px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--muted);margin-top:1px;}
  .tg-tbl th.tg-q,.tg-tbl td.tg-q{background:var(--tint-peri,#eef0fb);border-left:1px solid var(--line-soft);border-right:1px solid var(--line-soft);font-variant-numeric:tabular-nums;white-space:nowrap;padding-left:8px;padding-right:8px;} .tg-tbl th.tg-q{color:var(--periwinkle-deep);} .tg-tbl td.tg-q b{display:block;padding:6px 0;} .tg-tbl .tg-q.cur{box-shadow:inset 0 3px 0 var(--periwinkle-deep);}
  .tg-tbl th{background:var(--paper,#f6f5f2);font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);padding:10px 6px;text-align:center;} .tg-tbl th:first-child{text-align:left;padding-left:14px;width:260px;} .tg-tbl th.cur,.tg-tbl td.cur{background:color-mix(in srgb,var(--periwinkle-deep) 6%,#fff);}
  .tg-tbl td{padding:8px 4px;border-top:1px solid var(--paper-2,#f2f1ec);vertical-align:top;text-align:center;} .tg-tbl td:first-child{text-align:left;padding-left:14px;} .tg-tbl td.lk{background:var(--paper,#f9fafb);} .tg-tbl td small{display:block;font-size:11px;font-weight:700;margin-top:4px;} .tg-tbl td small.ok{color:#067647;} .tg-tbl td small.no{color:#b42318;}
  .tg-tbl .r{text-align:right;padding-right:10px;white-space:nowrap;} .tg-tbl td.r small{text-align:right;} .tg-tl{display:block;font-size:11px;font-weight:500;color:var(--muted);margin-top:2px;} .tg-tbl tfoot td{background:var(--paper,#f6f5f2);font-variant-numeric:tabular-nums;font-size:12.5px;padding:10px 4px;}
.tg-wd td{background:#fcfcfd;} .tg-wd small{display:block;font-size:11px;color:var(--muted);font-weight:500;margin-top:2px;max-width:220px;}
  .tg-ro{display:block;padding:6px 2px;color:var(--ink-3);font-variant-numeric:tabular-nums;}
  .tg-who{display:flex;align-items:center;gap:10px;} .tg-who b{display:block;font-size:13.5px;color:var(--ink);} .tg-who small{font-size:11.5px;color:var(--muted);}
  .tg-av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;flex:none;} .tg-av>*{width:100%;height:100%;} .tg-av img{width:100%;height:100%;object-fit:cover;} .tg-av.ini{color:#fff;font-size:11px;font-weight:800;}
  .tg-fill{display:flex;gap:6px;margin-top:8px;align-items:center;} .tg-b{border:1.5px solid var(--line-soft);background:#fff;border-radius:8px;font:inherit;font-size:12px;font-weight:700;padding:6px 9px;cursor:pointer;white-space:nowrap;color:var(--ink-2);} .tg-b:hover{border-color:var(--periwinkle);color:var(--periwinkle-deep);} .tg-hd>.tg-b{padding:8px 12px;} .tg-b.on{background:#fbeccd;border-color:#f1d39a;color:#6f4a10;}
  .tg-x{border:0;background:none;font-size:20px;line-height:1;color:var(--muted);cursor:pointer;padding:4px 8px;} .tg-x:hover{color:#b42318;} .tg-empty{padding:24px;color:var(--muted);text-align:center;}`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  return {mount,mountCompany,companyT,companyPeriod,members,metric,ensure,monthT,periodT,av,wdList,wdN,wdIndex,ym,fyStart,fyOf,fyRange,qRange,fyLabel};
})();
