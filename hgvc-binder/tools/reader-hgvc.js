// HGVC Binder reader, HGVC side. Read-only: GET requests only.
// Run with javascript_tool on a club.hiltongrandvacations.com page after "Select Account" for the HGVC account.
(async () => {
  const last4 = v => (v == null ? null : String(v).replace(/\D/g, '').slice(-4) || null);
  const strip = s => (s == null ? '' : String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
  const day = s => (s ? String(s).slice(0, 10) : null);
  const page = async path => {
    const r = await fetch(path, { credentials: 'include' });
    if (r.url.includes('loginsso') || r.url.includes('select-membership')) throw new Error('SIGNED_OUT_OR_NO_ACCOUNT:' + path);
    return r.text();
  };
  // Each page embeds its data as: hgv['Name'] = new hgv['Name']({...JSON...})
  const model = async path => {
    const h = await page(path);
    const m = h.match(/new hgv\['\w+'\]\(\s*\{/);
    if (!m) throw new Error('NO_MODEL:' + path);
    let i = m.index + m[0].length - 1, depth = 0, inStr = false, esc = false, j = i;
    for (; j < h.length; j++) {
      const c = h[j];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') { depth--; if (depth === 0) { j++; break; } }
    }
    return JSON.parse(h.slice(i, j));
  };
  const json = async path => {
    const r = await fetch(path, { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' } });
    if (r.url.includes('loginsso') || r.url.includes('select-membership')) throw new Error('SIGNED_OUT_OR_NO_ACCOUNT:' + path);
    return r.json();
  };
  const text = async path => { const d = new DOMParser().parseFromString(await page(path), 'text/html');
    d.querySelectorAll('script,style,noscript').forEach(x => x.remove()); return strip(d.body.textContent); };
  const out = { ok: true, read: new Date().toISOString() };
  try {
    const dash = await model('/en/dashboard');
    const hh = dash.HHonorsInfo || {};
    out.honors = { balance: hh.PointBalance ?? null, tier: hh.Tier ?? null,
      asOf: Object.entries(hh).filter(([k, v]) => /Date/i.test(k) && v).map(([k, v]) => ({ [k]: day(v) })) };
    out.member = last4(dash.User && dash.User.MemberId);
    const it = (await json('/en/dashboard/Item')).ItemDetail || {};
    const st = x => (x ? { year: x.Year, booked: !!x.HasBooked, ableToBook: !!x.IsAbleToBook, enoughPoints: !!x.HasEnoughPoints,
      bookFrom: day(x.NextBookingSeasonWindowStart) } : null);
    out.homeWeeks = (it.HomeWeeks || []).map(w => ({ resort: w.ResortName, contract: last4(w.ContractNumber),
      unitType: w.UnitType, season: w.SeasonOwnedDisplay || w.SeasonOwned, points: w.Points, pointsType: w.PointsType,
      checkInDays: w.StartDaysDisplay, thisYear: st(w.ThisYearStatus), nextYear: st(w.NextYearStatus) }));
    out.feesDue = (it.FeesTaxes || []).filter(f => f.AmountDue > 0).map(f => ({ resort: f.ResortName, contract: last4(f.ContractNo),
      due: day(f.PaymentDueDate), amount: f.AmountDue, inDays: f.DueInNumDays }));
    out.resortCredit = dash.ResortCredit ? dash.ResortCredit.CreditBalance : null;
    const contracts = [...new Set((it.HomeWeeks || []).map(w => {
      const c = String(w.ContractNumber || ''); return c.includes('-') || !w.ProjectNumber ? c : `${w.ProjectNumber}-${c}`;
    }).filter(Boolean))];

    const pts = await model('/en/points-dashboard');
    const pb = (pts.ItemDetail && pts.ItemDetail.PointsBuckets) || {};
    const bucket = b => ({ year: b.Year, annual: b.TotalAnnualPoints, remaining: b.RemainingPoints, saved: b.SavedPoints,
      rescued: b.RescuedPoints, deposited: b.DepositedPoints, borrowed: b.Borrowed, used: b.PointsUsed,
      honorsConverted: b.HHonors, received: day(b.RecievedDate), expires: day(b.ExpireDate) });
    out.points = { club: (pb.ClubPoints || []).map(bucket), byHiltonClub: (pb.BhcPoints || []).map(bucket),
      bonus: (pb.BonusPointsDetails || []).map(b => ({ awarded: b.BonusPointsAwarded, remaining: b.BonusPointsRemaining,
        effective: day(b.EffectiveDate), expires: day(b.ExpirationDate) })) };

    const q = '%24inlinecount=allpages&%24skip=0&CurrentLanguageCode=en';
    const up = await json('/api/Reservation?%24orderby=ArrivalDate%20asc&%24top=500&' + q);
    const hist = await json('/api/ReservationHistory?%24orderby=ArrivalDate%20desc&%24top=500&' + q);
    const rmap = r => ({ ref: last4(r.Id), resort: r.ResortName, checkIn: day(r.DateCheckIn), checkOut: day(r.DateCheckOut),
      booked: day(r.BookingDate), unit: strip(r.Accommodation), guests: r.NumberOfGuests, points: r.TotalPointsCost,
      cash: r.CashBookingCost, clubFunction: r.ClubFunction, status: r.ReservationStatus,
      location: strip(r.ResortCityState), phone: r.ResortContactPhone || null });
    out.reservations = { upcoming: (up.List || []).map(rmap), upcomingTotal: up.PageInfo && up.PageInfo.TotalItemCount,
      history: (hist.List || []).map(rmap), historyTotal: hist.PageInfo && hist.PageInfo.TotalItemCount };

    out.contracts = [];
    for (const c of contracts) {
      const hm = await model('/en/hoapayment/' + c);
      const d = hm.ItemDetail || {};
      const prof = (((d.Profile || {}).ClubMemberships || [])[0] || {}).ClubContracts || [];
      const pc = prof.find(x => String(x.ContractNumber).replace(/\D/g, '').slice(-5) === String(c).replace(/\D/g, '').slice(-5)) || {};
      out.contracts.push({ contract: last4(c), purchaseDate: pc.PurchaseDate ? day(pc.PurchaseDate) : null, pointsType: pc.PointsTypeName || null,
        totalDue: (hm.AccountSummary || {}).TotalAmountDue ?? d.TotalAmountDue ?? null, paymentDue: d.PaymentDue,
        payments: (d.RecentPayments || []).map(p => ({ date: day(p.Date), amount: p.Amount, desc: strip(p.Description).replace(/\d{6,}/g, m => '…' + m.slice(-4)) })),
        statements: (d.HoaStatementYears || []).map(y => y.Name) });
    }

    const ye = await text('/en/help/year-end');
    const pick = (re, t) => { const m = t.match(re); return m ? m[1] : null; };
    out.yearEnd = { feesDue: pick(/Maintenance Fees are due on ([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})/, ye),
      saveDeadline: pick(/([A-Z][a-z]+ \d{1,2}(?:, \d{4})?) is the (?:final )?deadline to save/i, ye),
      saveDiscount: pick(/(\$\d+ off[^.!]*)/i, ye) };
    const pd = await text('/en/points-dashboard');
    out.saveBanner = { deadline: pick(/([A-Z][a-z]+ \d{1,2}(?:, \d{4})?) is the (?:final )?deadline to save/i, pd),
      discount: pick(/(\$\d+ off[^.!]*)/i, pd) };
  } catch (e) {
    return { ok: false, error: String(e.message || e), partial: out };
  }
  return out;
})()
