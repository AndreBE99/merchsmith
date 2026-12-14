/* ============================================================
   quote-sus.js · MSQSUS — Evermerch sustainability pages for the quote PDF (Dec 2026)
   Design: option A from Merchsmith Quote Sustainability Options.html (chosen and mocked up 12 Dec 2026).
     · Stone page (#f3f2ee) after the product pages, before the sales literature.
     · First page: "How sustainable is this merch?", the summary band (the plain average of the products' Evermerch
       scores: every product counts the same, not weighted by spend), then a row per product.
     · The Evermerch logo links to evermerch.io. Turned on or off in Settings › Sales literature ('ms-quote-sus').
     · Each product name links to its store page, opened at the Evermerch panel (#product=<id>&sus=open).
     · Highlights cards (top scorer, strongest pillar, most room to improve, data still to come) always shown, on the last page.
     · Every page fills the sheet: rows 63–90px deep (up to 105px on pages without the highlights), the highlights take the
       rest and show as many extra lines as fit; nothing is ever cropped. Up to 5 products on one page; more run over pages.
   Used by Merchsmith Quote.dc.html and Merchsmith Quote (Discounts).dc.html:
     items(list)  list [{name, img, storeHref, fit, bg, blend}] → scored items (needs MSCAT + MSSUS; products without a
                  catalogue match are left out; [] when the distributor has turned Evermerch scores off)
     split(n)     → rows per page, e.g. 15 → [6,7,2]
     pageHTML(items, pageIndex, split) → the inner HTML of one page
     adapt(el)    lay out a page placeholder after it has been filled (call again after fonts/images load)
   The pages are drawn at 1190 × 796 and zoomed to the quote's 1587px page (zoom 1.33361); the quote adds its own footer.
   ============================================================ */
window.MSQSUS = window.MSQSUS || (function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const M = () => window.MSSUS;
  const BAND = { Excellent: '#1d7c4d', Good: '#6aa84f', Fair: '#c99532', Limited: '#e3846f', Poor: '#c0392b' };
  const PCdef = ['#93c47d', '#ea9aa6', '#4fb3a1', '#e6c27a', '#f4a596'];
  const PC = () => { try { const t = M() && M().theme ? M().theme('distributor') : null; return (t && t.bars) || PCdef; } catch (e) { return PCdef; } };
  const SHORT = ['Origin', 'Materials', 'Longevity', 'Packaging', 'End of life'];
  // rows are never narrower than 63px; how many fit: one page alone, first (with the band), middle, last (with the highlights)
  const CAP = { one: 5, first: 7, mid: 9, last: 7 }, FILL = { first: 6, mid: 7 };
  const ROWMIN = 63, ROWMAX = 90, ROWMAX_FULL = 105, HLMIN = 128;

  // demo (example states only, ?ex=): a product the catalogue doesn't know borrows the score of a catalogue product of the
  // same kind (cable, bag, bottle…), so the example quotes show the pages; real quotes only show products the catalogue scores
  function items(list, demo) {
    const S = M(); if (!S || !window.MSCAT) return [];
    try { if (S.dist && S.dist().show === false) return []; } catch (e) {}
    // Settings › Sales literature › Evermerch sustainability pages (sales-lit.js, 'ms-quote-sus'): on unless turned off
    try { if ((JSON.parse(localStorage.getItem('ms-quote-sus') || 'null') || {}).on === false) return []; } catch (e) {}
    const A = MSCAT.all(), lc = v => String(v || '').toLowerCase();
    return (list || []).map(it => {
      const noun = n => lc(n).replace(/\(.*?\)/g, '').trim().split(/\s+/).pop().replace(/s$/, '');
      const p = A.find(x => x.name === it.name) || A.find(x => lc(x.id) && (lc(x.id) === lc(it.id) || lc(x.id) === lc(it.sku))) || (demo ? A.find(x => noun(x.name) === noun(it.name)) || A[Math.abs([...String(it.name)].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7)) % A.length] : null); if (!p) return null;
      const href = String(it.storeHref || '');
      return { name: it.name, img: it.img, fit: it.fit || 'contain', bg: it.bg || '#fff', blend: it.blend || 'normal',
        href: /#product=/.test(href) ? href + '&sus=open' : 'Merchsmith Store.html#product=' + encodeURIComponent(lc(p.id)) + '&sus=open', s: S.score(p) };
    }).filter(Boolean);
  }

  function split(n) {
    if (!n) return []; if (n <= CAP.one) return [n];
    // pages without the highlights are filled by their rows alone (first page 6–7 rows, middle 7–9);
    // the last page has at least one row and the highlights take whatever is left
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const pages = n <= CAP.first + CAP.last ? 2 : 2 + Math.ceil((n - CAP.first - CAP.last) / CAP.mid);
    if (pages === 2) { const f = Math.min(n - 1, clamp(Math.round(n / 2), FILL.first, CAP.first)); return [f, n - f]; }
    const mids = pages - 2, arr = [FILL.first].concat(Array(mids).fill(FILL.mid)); let rest = n - arr.reduce((a, b) => a + b, 0);
    for (let i = arr.length - 1; i >= 0 && rest > CAP.last; i--) { const cap = i === 0 ? CAP.first : CAP.mid, add = Math.min(cap - arr[i], rest - CAP.last); arr[i] += add; rest -= add; }
    return arr.concat([rest]);
  }

  /* ---------- pieces ---------- */
  const lab = s => `<span class="lab" style="background:${BAND[s.label] || '#6a6a73'}">${esc(s.label)}</span>`;
  const segs = (sc, na, col) => na ? '<span class="na">Data NA</span>' : `<span class="segs">${[1, 2, 3, 4, 5].map(i => `<i style="${i <= sc ? 'background:' + (col || '#527489') : ''}"></i>`).join('')}</span>`;
  function ring(n, size, stroke, col, track) { const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = c * (n / 100);
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track || '#eef0f4'}" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><div><b>${n}</b><small>/ 100</small></div></div>`; }
  const logo = () => `<a class="em" href="https://evermerch.io" target="_blank" rel="noopener" title="evermerch.io">Scored by ${M() && M().LOGO ? M().LOGO : '<b>Evermerch</b>'}</a>`;
  const head = t => `<div class="ph"><div><span class="eyebrow">Sustainability</span><h2>${t}</h2></div>${logo()}</div>`;
  const pil = (x, best) => { const k = x.s.pillars.filter(p => !p.na); return k.length ? k.slice().sort((a, b) => best ? b.score - a.score : a.score - b.score)[0] : null; };
  const cut = t => String(t || '').replace(/\.$/, '');
  function quoteSum(L) { const W = L.length || 1, tot = Math.round(L.reduce((a, x) => a + x.s.total, 0) / W), P = PC();
    const pil = (M() ? M().PILLARS : []).map((Q, i) => { const v = L.reduce((a, x) => { const q = x.s.pillars.find(y => y.k === Q.k); return a + (q && !q.na ? q.score : 0); }, 0) / W; return { t: Q.t, v, c: P[i] }; });
    return { tot, label: M() ? M().labelFor(tot) : '', pil, good: L.filter(x => x.s.shown >= 60).length, complete: L.filter(x => x.s.completeness === 'Complete').length }; }
  function band(L) { const Q = quoteSum(L);
    return `<div class="sum">${ring(Q.tot, 92, 9, '#ffffff', 'rgba(255,255,255,.25)')}<div><h3>${L.length > 1 ? 'This quote scores ' + Q.tot + ' · ' + esc(Q.label) : esc(L[0].name)}</h3><p>${L.length > 1 ? 'The average Evermerch score of the ' + L.length + ' products in this quote.' : 'Evermerch score for this product.'} Scores run 0–100 across five pillars.</p></div>
      <div class="pbars">${Q.pil.map(p => `<span>${esc(p.t)}</span><i><u style="width:${p.v / 5 * 100}%;background:${p.c}"></u></i>`).join('')}</div>
      ${L.length > 1 ? `<div class="k"><div><b>${Q.good} of ${L.length}</b><span>score Good or better</span></div><div><b>${Q.complete} of ${L.length}</b><span>complete data</span></div></div>` : ''}</div>`; }
  const mini = rows => `<div class="hm2">${rows.map(([n, v, c]) => `<span>${esc(n)}</span><i><u style="width:${v == null ? 0 : v / 5 * 100}%;background:${c}"></u></i><em>${v == null ? 'NA' : v + '/5'}</em>`).join('')}</div>`;
  function highlights(L) { const S = M(), P = PC(), Q = quoteSum(L), R = Q.pil.slice().sort((a, b) => b.v - a.v), best = R[0], low = R[R.length - 1], kOf = t => (S.PILLARS.find(x => x.t === t) || {}).k,
      byP = (t, asc) => { const k = kOf(t), j = S.PILLARS.findIndex(x => x.k === k); return L.map(x => { const q = x.s.pillars.find(y => y.k === k); return [x.name, q && !q.na ? q.score : null, P[j]]; }).sort((a, b) => asc ? (a[1] == null ? -1 : a[1]) - (b[1] == null ? -1 : b[1]) : (b[1] || 0) - (a[1] || 0)); },
      gaps = L.filter(x => x.s.pillars.some(p => p.na)), weakN = byP(low.t, true).filter(r => r[1] == null || r[1] <= 2).map(r => r[0]);
    const card = (ey, col, t, body, more) => `<div class="hl"><span class="hle" style="color:${col}">${ey}</span><b>${t}</b><p>${body}</p><div class="hlm">${more || ''}</div></div>`;
    const one = L.length === 1, x0 = L[0], why1 = t => { const q = x0.s.pillars.find(p => p.t === t) || {}; return `<div class="hx">${q.fact ? `<p>${esc(q.fact)}</p>` : ''}${q.reason && q.reason !== q.fact ? `<p>${esc(cut(q.reason))}.</p>` : ''}</div>`; };
    const first = one ? (() => { const certs = (x0.s.certs || []).map(c => c.t || c.name || c).filter(Boolean);
        return card('Certifications', '#527489', certs.length ? certs.length + ' recorded' : 'None recorded', certs.length ? 'Product and manufacturer certifications from the supplier.' : 'No certifications have been recorded for this product or its manufacturer yet.', certs.length ? `<span class="chips">${certs.map(c => `<span>${esc(c)}</span>`).join('')}</span>` : ''); })()
      : (() => { const top = L.slice().sort((a, b) => b.s.shown - a.s.shown)[0]; return card('Top scorer', '#1f8a5b', esc(top.name), `Scores <b>${top.s.shown}</b> · ${esc(top.s.label)}. ${esc((pil(top, true) || {}).t || '')} is its strongest pillar.`, mini(top.s.pillars.map((p, j) => [p.t, p.na ? null : p.score, P[j]]))); })();
    return `<div class="hls">${first}
      ${card('Strongest pillar', '#527489', esc(best.t), one ? `Scores <b>${best.v.toFixed(0)} / 5</b> for this product.` : `Averages <b>${best.v.toFixed(1)} / 5</b> across this merch.`, one ? why1(best.t) : mini(byP(best.t).slice(0, 8)))}
      ${card('Most room to improve', '#c0392b', esc(low.t), one ? `Scores <b>${low.v.toFixed(0)} / 5</b> for this product.` : `Averages <b>${low.v.toFixed(1)} / 5</b>.${weakN.length ? ' Lowest on ' + weakN.slice(0, 3).map(esc).join(', ') + (weakN.length > 3 ? ' and ' + (weakN.length - 3) + ' more' : '') + '.' : ''}`, one ? why1(low.t) : mini(byP(low.t, true).slice(0, 8)))}
      ${card('Data still to come', '#6a6a73', gaps.length ? gaps.length + ' of ' + L.length + ' product' + (L.length > 1 ? 's' : '') : 'None', gaps.length ? 'Some pillars have no supplier data yet, so they score 0. Scores can rise as data arrives.' : 'Every product has data for all five pillars.', gaps.length ? `<div class="hgap">${gaps.slice(0, 8).map(x => `<span><b>${esc(x.name)}</b>${x.s.pillars.filter(p => p.na).map(p => esc(p.t)).join(', ')}</span>`).join('')}</div>` : '')}</div>`; }

  function pageHTML(L, k, sp) { css(); sp = sp || split(L.length); const P = PC(); let i = 0; for (let j = 0; j < k; j++) i += sp[j];
    const part = L.slice(i, i + sp[k]), first = k === 0, last = k === sp.length - 1;
    return `<div class="inner">` + head(first ? 'How sustainable is this merch?' : 'Sustainability, continued') + (first ? band(L) : '') +
      `<table class="st adapt"><thead><tr><th>Product</th><th>Evermerch score</th><th>Rating</th>${SHORT.map(t => `<th class="c">${esc(t)}</th>`).join('')}<th>Data</th></tr></thead><tbody>${part.map(x =>
        `<tr><td><span class="nm"><span class="thumb" style="background:${esc(x.bg)}"><img src="${esc(x.img)}" alt="" style="object-fit:${esc(x.fit)};mix-blend-mode:${esc(x.blend)}"></span><a class="pl" href="${esc(x.href)}">${esc(x.name)}<span class="go">↗</span></a></span></td><td><span class="sc"><b>${x.s.shown}</b><span class="bar"><u style="width:${x.s.shown}%;background:${BAND[x.s.label]}"></u></span></span></td><td>${lab(x.s)}</td>${x.s.pillars.map((p, j) => `<td class="c">${segs(p.score, p.na, P[j])}</td>`).join('')}<td class="dt">${esc(x.s.completeness)}</td></tr>`).join('')}</tbody></table>` +
      (last ? highlights(L) : '') + `</div>`; }

  // lay out one page: deepen the rows and grow the highlights to fill it; never crop a card or spill onto the footer
  function adapt(body) { const inner = body && body.querySelector('.inner'), tb = body && body.querySelector('table.adapt'); if (!inner || !tb) return;
    const rows = [...tb.tBodies[0].rows], n = rows.length, hl = body.querySelector('.hls'), cs = getComputedStyle(body), avail = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); if (!n) return;
    let cur = ROWMIN; const setRows = h => { cur = h; rows.forEach(r => r.style.height = h + 'px'); };
    const tall = () => { if (!hl) return;   // each card shows as much of its extra detail as fits, a whole line at a time
      [...hl.children].forEach(c => { const m = c.querySelector('.hlm'); if (!m) return; m.classList.remove('off'); const Ls = [...m.querySelectorAll('.hm2>*,.hgap>span,.hx>p,.chips>span')]; Ls.forEach(e => e.classList.remove('x'));
        const its = m.querySelector('.hm2') ? [...m.querySelectorAll('.hm2>*')].reduce((a, e, i) => { (a[Math.floor(i / 3)] = a[Math.floor(i / 3)] || []).push(e); return a; }, []) : Ls.map(e => [e]);
        const fits = () => { const r = c.getBoundingClientRect(), k = r.height / (c.offsetHeight || 1), pb = parseFloat(getComputedStyle(c).paddingBottom) * k;
          const bottom = Math.max(...[...c.querySelectorAll('*')].filter(e => e.getClientRects().length && !e.closest('.x,.off')).map(e => e.getBoundingClientRect().bottom)); return bottom <= r.bottom - pb + 0.5; };
        while (!fits() && its.length) its.pop().forEach(e => e.classList.add('x'));
        if (!its.length) m.classList.add('off'); }); };
    let hmin = HLMIN; if (hl) { hl.querySelectorAll('.hlm').forEach(m => m.classList.add('off')); hl.style.height = 'auto'; hmin = Math.max(HLMIN, hl.offsetHeight); hl.style.height = hmin + 'px'; }
    setRows(ROWMIN); const h0 = rows[0].offsetHeight;
    const free = Math.max(0, avail - inner.offsetHeight), RMAX = hl ? ROWMAX : ROWMAX_FULL, share = hl ? free * (n <= 2 ? .45 : n <= 6 ? .6 : .8) : free;
    setRows(Math.min(RMAX, Math.floor(h0 + share / n)));
    const left = avail - inner.offsetHeight;
    if (hl) { if (left > 0) hl.style.height = (hmin + left) + 'px'; } else if (left > 0) setRows(Math.min(RMAX, rows[0].offsetHeight + Math.floor(left / n)));
    tall();
    let g = 0; while (inner.offsetHeight > avail && g++ < 60) { const over = inner.offsetHeight - avail;
      if (hl && hl.offsetHeight > hmin) { hl.style.height = Math.max(hmin, hl.offsetHeight - over) + 'px'; tall(); continue; }
      cur = Math.max(ROWMIN, cur - Math.max(2, Math.ceil(over / n))); setRows(cur); if (cur === ROWMIN) break; } }

  function css() { if (document.getElementById('qsus-css')) return; const st = document.createElement('style'); st.id = 'qsus-css';
    st.textContent = `
.qs{box-sizing:border-box;width:1190px;height:796px;zoom:1.33361;padding:34px 52px 14px;color:#23232a;font-family:var(--sans,'Inter',sans-serif)}
.qs *{box-sizing:border-box}
.qs .inner{display:flex;flex-direction:column}
.qs .eyebrow{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--periwinkle-deep,#5860a6)}
.qs .ph{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin:0 0 18px}
.qs .ph h2{font-family:var(--serif,'Fraunces',serif);font-weight:500;font-size:44px;margin:6px 0 0;letter-spacing:-.015em;line-height:1}
.qs .em{text-decoration:none;display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;color:#6a6a73}
.qs .em svg.sp-wm{height:18px;width:auto;color:#527489;display:block}
.qs .thumb{width:32px;height:32px;border-radius:8px;flex:none;overflow:hidden;display:grid;place-items:center}
.qs .thumb img{width:100%;height:100%}
.qs .lab{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:2px 8px;color:#fff;white-space:nowrap}
.qs .na{color:#98a2b3;font-size:11px;font-weight:700}
.qs .segs{display:inline-flex;gap:2px} .qs .segs i{width:9px;height:9px;border-radius:2px;background:#e2e0d9}
.qs .ring{position:relative;display:grid;place-items:center;flex:none} .qs .ring svg{position:absolute;inset:0}
.qs .ring b{font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1;display:block;text-align:center} .qs .ring small{display:block;font-size:10px;font-weight:700;text-align:center}
.qs .sum{display:flex;gap:26px;align-items:center;background:#527489;color:#fff;border-radius:16px;padding:18px 24px;margin:0 0 16px}
.qs .sum .ring small{color:rgba(255,255,255,.8)}
.qs .sum h3{font-family:var(--serif,'Fraunces',serif);font-weight:500;font-size:26px;margin:0} .qs .sum p{margin:2px 0 0;font-size:12.5px;color:rgba(255,255,255,.85);max-width:430px}
.qs .sum .k{display:flex;gap:22px} .qs .sum .k div{display:flex;flex-direction:column} .qs .sum .k b{font-size:20px} .qs .sum .k span{font-size:11px;color:rgba(255,255,255,.8);font-weight:600}
.qs .pbars{display:grid;grid-template-columns:auto 120px;gap:3px 10px;font-size:11px;align-items:center;margin-left:auto}
.qs .pbars span{color:rgba(255,255,255,.88)} .qs .pbars i{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden} .qs .pbars i>u{display:block;height:100%}
.qs table.st{width:100%;border-collapse:collapse;font-size:12.5px;table-layout:fixed}
html .qs .st thead th{font-size:10px!important;font-weight:800!important;letter-spacing:.08em!important;text-transform:uppercase!important;color:#6a6a73;text-align:left;padding:0 8px 7px;border-bottom:1.5px solid #23232a;white-space:nowrap}
.qs .st th:nth-child(1){width:31%} .qs .st th:nth-child(2){width:15%} .qs .st th:nth-child(3){width:10%} .qs .st th:nth-child(n+4){width:7.6%} .qs .st th:last-child{width:6%}
.qs .st td{padding:4px 8px;border-bottom:1px solid #e2e0d9;vertical-align:middle} .qs .st td.dt{font-size:11.5px;color:#475467;white-space:nowrap}
.qs .st th.c,.qs .st td.c{text-align:center}
.qs .st .nm{display:flex;align-items:center;gap:10px;font-weight:700;font-size:13px;min-width:0}
.qs .pl{color:inherit;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .qs .pl .go{font-size:11px;color:var(--periwinkle-deep,#5860a6);margin-left:5px;font-weight:800}
.qs .st .sc{display:flex;align-items:center;gap:8px} .qs .st .sc b{font-size:16px;width:26px;text-align:right}
.qs .st .bar{width:120px;height:7px;border-radius:4px;background:#e4e2db;overflow:hidden} .qs .st .bar u{display:block;height:100%}
.qs .hls{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px;min-height:0}
.qs .hl{background:#fff;border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:4px;overflow:hidden;min-height:0}
.qs .hle{font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
.qs .hl>b{font-family:var(--serif,'Fraunces',serif);font-weight:500;font-size:19px;line-height:1.15} .qs .hl p{margin:0;font-size:11.5px;line-height:1.45;color:#475467} .qs .hl p b{color:#23232a}
.qs .hlm{margin-top:8px;min-height:0} .qs .hlm.off{display:none} .qs .x{display:none!important}
.qs .hm2{display:grid;grid-template-columns:minmax(0,1fr) 56px 26px;gap:4px 8px;align-items:center;font-size:10.5px;color:#475467}
.qs .hm2 span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .qs .hm2 i{display:block;height:6px;border-radius:3px;background:#e4e2db;overflow:hidden} .qs .hm2 i>u{display:block;height:100%} .qs .hm2 em{font-style:normal;font-weight:700;color:#23232a;text-align:right}
.qs .hgap{display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:#475467} .qs .hgap b{display:block;color:#23232a}
.qs .hx p{margin:0 0 4px;font-size:11px;line-height:1.45;color:#475467}
.qs .chips{display:flex;gap:6px;flex-wrap:wrap} .qs .chips span{font-size:11px;font-weight:700;background:#eef3f6;color:#36556a;border-radius:999px;padding:3px 9px}`;
    (document.head || document.documentElement).appendChild(st); }

  return { items, split, pageHTML, adapt, css };
})();
