// Disruptions port-comparison table checks. Run in the page console of tests/ui_audit_harness.html (served by scripts/preview_static.py),
// with ?src=disruptions.html loaded. See tests/UI_AUDIT.md. Results are written to window.A (sweep) and window.B (simulated states).
// Part 1 - sweep of EVERY confirmed event: no-ports events show the "lists no ports" note (no table); events with comparable ports show a table whose
// row count equals min(40, "Ports compared"); events with listed ports but nothing comparable show the "none has comparable" note.
window.sweepEvents = async () => { window.A = { out: [], done: false, n: 0 }; const f = document.getElementById('f'), sl = ms => new Promise(r => setTimeout(r, ms)), d = f.contentDocument;
  const evRows = () => [...d.querySelectorAll('.scroll')].find(s => /Event/.test(s.textContent) && /Ports/.test(s.textContent)).querySelectorAll('tbody tr');
  const card = () => [...d.querySelectorAll('section.card')].find(c => /Port calls around/.test(c.textContent));
  const settle = async () => { for (let i = 0; i < 50; i++) { await sl(150); const c = card(); if (c && !c.querySelector('.skel')) { await sl(250); if (!c.querySelector('.skel')) return true; } } return false; };
  const N = evRows().length, cnt = { noPorts: 0, comp: 0, listedNoComp: 0 }, bad = [];
  for (let i = 0; i < N; i++) { const r = evRows()[i], nm = r.children[0].textContent, np = +r.children[3].textContent; r.click(); const ok = await settle(), c = card(), txt = c ? c.textContent : '';
    const tb = c && [...c.querySelectorAll('table')].find(t => /28 days before/.test(t.textContent)), rows = tb ? tb.querySelectorAll('tbody tr').length : 0, kp = c && [...c.querySelectorAll('.kpi')].find(k => /Ports compared/.test(k.textContent)), pairs = kp ? +kp.querySelector('.val').textContent.replace(/,/g, '') : null; let s;
    if (!ok) s = 'STUCK'; else if (/Could not load/.test(txt)) s = 'ERROR'; else if (np === 0) { s = /lists no ports/.test(txt) && !tb && !kp ? 'ok' : 'BAD-noports'; if (s === 'ok') cnt.noPorts++; }
    else if (kp && pairs > 0) { s = rows === Math.min(40, pairs) && !/NaN|null|undefined/.test(txt) ? 'ok' : 'BAD-comp rows=' + rows + ' pairs=' + pairs; if (s === 'ok') cnt.comp++; }
    else { s = /none has comparable/.test(txt) && !tb ? 'ok' : 'BAD-listedNoComp'; if (s === 'ok') cnt.listedNoComp++; }
    if (s !== 'ok') bad.push(nm + ' ' + s); A.n = i + 1; }
  A.out.push('events=' + N + ' ' + JSON.stringify(cnt) + ' bad=' + bad.length, JSON.stringify(bad.slice(0, 12))); A.done = true; };
// Part 2 - simulated delayed / failed / empty / out-of-order responses. Needs a TEST-ONLY hook in a TEMP copy of the preview runtime: in
// <preview>/site/assets/chunk-*.js replace  fOt(e,i).then(E=>{g||(E.ok?(E.truncated  with
// (((window.parent&&window.parent.__qhook)||((x,y,fn)=>fn(x,y)))(e,i,fOt)).then(E=>{g||(E.ok?(E.truncated   (never commit that change), then call simulateStates().
// Expected log: DELAY +0.7s skeleton=true tableRowsShown=0; FAIL errorShown=true table=false; EMPTY message=true; OOO runs show the LAST clicked event only.
