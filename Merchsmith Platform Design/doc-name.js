/* ============================================================
   doc-name.js — file names for every PDF the platform generates (Dec 2026).
   PDFs are made with the browser's Print → Save as PDF, which names the file after the
   printed document's <title>. So each generator sets that title just before printing.

   Formula:  <Company> <Type of document> <Reference> <Version>
     · Company   the organisation the document is for: the customer (quotes, proofs, order
                 documents, invoices, credit notes, statements), the supplier (purchase orders,
                 PO cancellations, supplier credits, remittance advice), the distributor
                 (subscription invoices, reports)
     · Type      e.g. Quote, VAT Invoice, Purchase Order
     · Reference the document number with its first hyphen as a space (INV-1033-01 → Inv 1033-01,
                 PO-1042-01 → PO 1042-01); project refs close up (PRJ-10263 → PRJ10263)
     · Version   only where the same reference can be issued again: a date (ddmmyy) for quotes,
                 project sheets, statements and reports; the proof version (v2) for proofs.
                 Pro forma revisions are already in their number (PF-1044-R2).
   e.g. "Citrix Quote PRJ234 031226" · "Citrix VAT Invoice Inv 1033-01" · "Northgate Purchase Order PO 1042-01"

   window.MSDOCNAME:
     make({co,type,no,ver})  the file name (characters not allowed in file names removed)
     ref(no)                 the reference part
     day(d)                  ddmmyy
     set(win,name)           give a window / frame's document that title
     print(win,name)         set, then print it (also used for frames)
   ============================================================ */
window.MSDOCNAME=window.MSDOCNAME||(function(){
  const clean=s=>String(s==null?'':s).replace(/[\\/:*?"<>|#%&{}$!'@`=+~^]/g,' ').replace(/\s+/g,' ').trim();
  // INV-1033-01 → Inv 1033-01; other prefixes stay as written (PO, PF, CN, DN, SOA, REM…)
  function ref(no){ let r=clean(no); if(!r) return ''; r=r.replace(/^([A-Za-z]+)-/,(m,p)=>p.toUpperCase()==='INV'?'Inv ':p.toUpperCase()==='PRJ'?'PRJ':p+' '); return r; }
  const p2=n=>String(n).padStart(2,'0');
  function day(d){ const x=d?new Date(d):new Date(); if(isNaN(x)) return ''; return p2(x.getDate())+p2(x.getMonth()+1)+String(x.getFullYear()).slice(2); }
  function make(o){ o=o||{}; return [clean(o.co),clean(o.type),o.rawRef?clean(o.no):ref(o.no),clean(o.ver)].filter(Boolean).join(' ')||'Document'; }
  function set(win,name){ try{ (win||window).document.title=name; }catch(e){} return name; }
  function print(win,name){ win=win||window; set(win,name);
    // some browsers name the file after the page rather than the frame being printed
    let back=null; try{ if(win!==window){ back=document.title; document.title=name; } }catch(e){}
    const restore=()=>{ if(back!=null){ try{ document.title=back; }catch(e){} back=null; } };
    try{ win.addEventListener('afterprint',restore,{once:true}); }catch(e){} setTimeout(restore,60000);
    try{ win.focus(); win.print(); }catch(e){ restore(); throw e; } }
  return {make,ref,day,set,print};
})();
