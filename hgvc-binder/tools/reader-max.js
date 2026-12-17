// HGVC Binder reader, HGV Max side. Read-only: GET requests only.
// Run with javascript_tool on any theclub.hiltongrandvacations.com page whose URL has PmcId=
// (open https://theclub.hiltongrandvacations.com/Points/PointsActivity?UnifiedSite=true&PmcId=<member>&language=en first).
(async () => {
  const pmc = new URLSearchParams(location.search).get('PmcId');
  if (!pmc) return { ok: false, error: 'no PmcId in page URL' };
  const last4 = v => (v == null ? null : String(v).replace(/\D/g, '').slice(-4) || null);
  const strip = s => (s == null ? '' : String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim());
  const mask = s => strip(s).replace(/\*+\d{4}/g, '[card]').replace(/\d{6,}/g, m => '…' + m.slice(-4));
  const num = s => { const n = parseFloat(String(s).replace(/[$,]/g, '')); return isNaN(n) ? null : n; };
  const get = async (u, json) => {
    const r = await fetch(u, { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'include' });
    if (r.url.includes('loginsso')) throw new Error('SIGNED_OUT');
    return json ? r.json() : r.text();
  };
  const table = async u => (await get(u + (u.includes('?') ? '&' : '?') + 'sEcho=1&iDisplayStart=0&iDisplayLength=1000', true));
  const doc = async u => { const d = new DOMParser().parseFromString(await get(u, false), 'text/html');
    d.querySelectorAll('script,style,noscript').forEach(x => x.remove()); return d; };
  const q = `UnifiedSite=true&PmcId=${pmc}&language=en`;
  const out = { ok: true, member: last4(pmc), read: new Date().toISOString() };
  try {
    const p = await table(`/Points/PointsActivityTableAjaxHandler/${pmc}`);
    out.pointsHistory = { total: p.iTotalRecords, rows: p.aaData.map(r => ({
      year: +r[0], type: strip(r[1]), date: strip(r[2]), remarks: strip(r[3]), ref: last4(strip(r[4])),
      points: num(r[5]), running: num(r[6]) })) };

    const h = await table('/AccountOverview/ReservationHistoryTableAjaxHandler');
    out.reservationHistory = { total: h.iTotalRecords, rows: h.aaData.map(r => ({
      ref: last4(strip(r[0])), type: strip(r[1]), resort: strip(r[2]), checkIn: strip(r[3]), checkOut: strip(r[4]),
      nights: num(r[5]), points: num(r[6]), status: strip(r[7]) })) };

    const acct = `/FinancialServices/AccountHistoryTableAjaxHandler/${pmc}?parentMbrCtrId=${pmc}&statementLink=${encodeURIComponent('/Statements/MaintenanceFees?referenceNum=' + pmc)}`;
    const a = await table(acct);
    out.accountHistory = { total: a.iTotalRecords, rows: a.aaData.map(r => ({
      date: strip(r[0]), year: r[1] ? +strip(r[1]) : null, desc: mask(r[2]), type: strip(r[3]), due: strip(r[4]),
      debit: num(r[5]), credit: num(r[6]), balance: num(r[7]) })) };

    const c = await doc(`/AccountOverview?${q}`);
    out.upcoming = [...c.querySelectorAll('table tr')].map(tr => [...tr.cells].map(td => strip(td.textContent)))
      .filter(r => r.length >= 6 && /\d{2}-\w{3}-\d{4}/.test(r[3] || ''))
      .map(r => ({ ref: last4(r[0]), type: r[1], resort: r[2], checkIn: r[3], checkOut: r[4], points: num(r[5]), tier: r[6] || null }));

    const f = await doc(`/financialservices?${q}`);
    const ft = mask(f.body.textContent);
    const m = ft.match(/Current Due\s*\$?([\d,.]+)\s*Past Due\s*\$?([\d,.]+)\s*Due Date\s*(\d{2}-\w{3}-\d{4})/);
    out.due = m ? { current: num(m[1]), pastDue: num(m[2]), dueDate: m[3] } : { raw: ft.slice(0, 400) };

    const o = await doc(`/OwnershipSummary?${q}`);
    out.ownership = [];
    o.querySelectorAll('table').forEach(t => {
      const heads = [...t.querySelectorAll('th')].map(th => strip(th.textContent));
      if (!heads.some(h => /Allocated Points/i.test(h))) return;
      t.querySelectorAll('tbody tr').forEach(tr => {
        const cells = [...tr.cells].map(td => strip(td.textContent)); if (!cells.length) return;
        const row = {}; heads.forEach((h, i) => { row[h] = cells[i]; });
        out.ownership.push({ contract: last4(row['Contract #']), description: row['Description'] || null,
          season: row['Week Season'] || null, unitType: row['Unit Type'] || null,
          allocatedPoints: num(row['Allocated Points']), availablePoints: num(row['Available Points']) });
      });
    });
  } catch (e) {
    return { ok: false, error: String(e.message || e), partial: out };
  }
  return out;
})()
