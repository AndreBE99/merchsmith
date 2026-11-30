/* ============================================================
   dash-fx.js — shared dashboard motion (Nov 2026). Home, Orders, Finance and Platform Admin dashboards.
   MSFX.run(root, key): numbers count up, bars and progress lines grow, trend lines draw themselves,
   cards fade and rise in a quick stagger. The full intro plays once per page per browser session
   (sessionStorage 'ms-fx-<key>'); later redraws (period change, Mine / My team) only re-grow bars and
   re-draw lines, quickly. Nothing moves when the device asks for reduced motion.
   Hooks (any of these inside root):
     [data-fx-num]  .db-kpi b                         → count up (keeps £, %, commas, decimals, k)
     [data-fx-x]    .db-rkb i  .db-sbi  .db-kt i       → grow from the left
     [data-fx-y]    .db-chart rect                    → grow from the bottom
     [data-fx-line] .db-spark path                    → draw in
     [data-fx-card] .db-card .db-kpi                  → fade and rise
   ============================================================ */
window.MSFX=window.MSFX||(function(){
  const reduce=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
  const seen=k=>{ try{ return !!sessionStorage.getItem('ms-fx-'+k); }catch(e){ return true; } };
  const mark=k=>{ try{ sessionStorage.setItem('ms-fx-'+k,'1'); }catch(e){} };
  const ease=t=>1-Math.pow(1-t,3);
  function countUp(el,dur){ if(el._fx) return; const txt=el.textContent, m=txt.match(/-?[\d,]*\.?\d+/); if(!m) return; el._fx=1;
    const raw=m[0], dec=(raw.split('.')[1]||'').length, comma=raw.includes(','), target=parseFloat(raw.replace(/,/g,'')); if(!isFinite(target)||target===0){ el._fx=0; return; }
    const pre=txt.slice(0,m.index), post=txt.slice(m.index+raw.length), t0=performance.now();
    const fmt=v=>comma?v.toLocaleString('en-GB',{minimumFractionDigits:dec,maximumFractionDigits:dec}):v.toFixed(dec);
    const step=now=>{ const p=Math.min(1,(now-t0)/dur); el.textContent=pre+fmt(target*ease(p))+post; if(p<1) requestAnimationFrame(step); else { el.textContent=txt; el._fx=0; } };
    el.textContent=pre+fmt(0)+post; requestAnimationFrame(step); }
  function run(root,key){ if(!root||reduce()) return; const first=!seen(key||location.pathname); mark(key||location.pathname);
    const q=s=>[...root.querySelectorAll(s)];
    if(first){ q('[data-fx-card],.db-card,.db-kpi').forEach((el,i)=>{ el.style.animationDelay=Math.min(i,12)*40+'ms'; el.classList.add('fx-card'); });
      q('[data-fx-num],.db-kpi b').forEach(el=>countUp(el,750)); }
    q('[data-fx-x],.db-rkb i,.db-sbi,.db-kt i').forEach((el,i)=>{ el.style.animationDelay=(first?200:0)+Math.min(i,10)*45+'ms'; el.classList.remove('fx-x'); void el.offsetWidth; el.classList.add('fx-x'); });
    q('[data-fx-y],.db-chart rect').forEach((el,i)=>{ el.style.animationDelay=(first?200:0)+Math.min(i,24)*18+'ms'; el.classList.remove('fx-y'); void el.getBoundingClientRect(); el.classList.add('fx-y'); });
    q('[data-fx-line] path,.db-spark path').forEach(p=>{ try{ const L=p.getTotalLength(); p.style.transition='none'; p.style.strokeDasharray=L; p.style.strokeDashoffset=L; p.getBoundingClientRect(); p.style.transition='stroke-dashoffset '+(first?900:500)+'ms cubic-bezier(.3,.7,.3,1) '+(first?250:0)+'ms'; p.style.strokeDashoffset='0'; }catch(e){} }); }
  const css=`@keyframes fxCard{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
  @keyframes fxX{from{transform:scaleX(0);}to{transform:scaleX(1);}}
  @keyframes fxY{from{transform:scaleY(0);}to{transform:scaleY(1);}}
  .fx-card{animation:fxCard .45s cubic-bezier(.2,.7,.3,1) both;}
  .fx-x{transform-origin:left center;animation:fxX .7s cubic-bezier(.2,.7,.3,1) both;}
  .fx-y{transform-box:fill-box;transform-origin:center bottom;animation:fxY .6s cubic-bezier(.2,.7,.3,1) both;}
  /* hover lift on anything clickable in a dashboard */
  a.db-kpi,.hd-kpi,.hd-today a,.db-ati{transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease;}
  a.db-kpi:hover,.hd-kpi:hover,.hd-today a:hover,.db-ati:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(40,44,80,.09);}
  @media (prefers-reduced-motion: reduce){.fx-card,.fx-x,.fx-y{animation:none!important;} a.db-kpi:hover,.hd-kpi:hover,.hd-today a:hover,.db-ati:hover{transform:none;}}`;
  try{ const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  return {run,countUp};
})();
