/* Degen: the ledger. Every euro that leaves: expenses of all kinds, the price of the vices, and gambling as one part of it. */
(() => {
const X = window.EXT = window.EXT || { views: {}, acts: {}, cats: {}, desc: {}, fx: {}, vessel: [], onCommit: [], migrate: [] };
['views', 'acts', 'cats', 'desc', 'fx'].forEach(k => { X[k] = X[k] || {}; });
['vessel', 'onCommit', 'migrate'].forEach(k => { X[k] = X[k] || []; });

/* ---------- catalog ---------- */
const SC = [
  ['food', 'Groceries', '#a8743c'],
  ['eatout', 'Eating out & takeaway', '#d08a4a'],
  ['drinks', 'Drinks & bars', '#b3261e'],
  ['going', 'Going out & tickets', '#a8566a'],
  ['vices', 'Smokes & substances', '#6f8a3c'],
  ['gym', 'Gym & sport', '#c9bfa6'],
  ['transport', 'Transport', '#5f8fa3'],
  ['home', 'Rent & bills', '#8a7a5c'],
  ['subs', 'Subscriptions', '#6a6f9c'],
  ['shopping', 'Shopping & clothes', '#8a5a9c'],
  ['health', 'Health', '#4f8a7a'],
  ['study', 'Study', '#9c8a5a'],
  ['gifts', 'Gifts', '#c4705a'],
  ['other', 'Other', '#6b6152'],
];
const SHORT = { eatout: 'Eating out', going: 'Going out', vices: 'Smokes etc.', home: 'Rent & bills', shopping: 'Shopping' };
const SCM = Object.fromEntries(SC.map(([k, n, col]) => [k, { n, col, s: SHORT[k] || n }]));
const scat = k => SCM[k] || SCM.other;
const VICE = { alc: 'drinks', weed: 'vices', drug: 'vices', nic: 'vices' };

/* a first guess at the category from the name */
const GUESS = [
  [/albert|jumbo|lidl|aldi|plus\b|dirk|grocer|supermarket|boodschap|market|spar\b/i, 'food'],
  [/thuisbezorgd|uber ?eats|deliveroo|kebab|d[öo]ner|pizza|burger|mcdonald|kfc|sushi|restaurant|lunch|dinner|caf[eé]|coffee|takeaway|snack|febo|kapsalon|frikandel/i, 'eatout'],
  [/bar\b|pub|beer|round|drinks|wine|cocktail|borrel/i, 'drinks'],
  [/club|ticket|festival|concert|cinema|movie|entry|entree|party|gig/i, 'going'],
  [/weed|coffeeshop|joint|tobacco|cig|vape|pouch|zyn|snus|baggie|pill/i, 'vices'],
  [/gym|basic.?fit|protein|creatine|supplement|sport|boxing|climb|padel/i, 'gym'],
  [/train|ns\b|ov|bus|tram|metro|uber\b|bolt|taxi|fuel|petrol|gas station|parking|bike/i, 'transport'],
  [/rent|huur|energy|electric|water bill|internet|phone|insurance|verzekering|zorg|tax|belasting/i, 'home'],
  [/netflix|spotify|disney|hbo|prime|youtube|icloud|subscription|apple music|chatgpt|patreon/i, 'subs'],
  [/clothes|shoes|zara|h&m|primark|amazon|bol\.com|shirt|jacket|hoodie/i, 'shopping'],
  [/pharma|apotheek|doctor|dentist|meds|medicine|therapy|kruidvat|etos/i, 'health'],
  [/book|course|tuition|college|uni|school|study/i, 'study'],
  [/gift|present|birthday|cadeau/i, 'gifts'],
];
const guess = n => (GUESS.find(([r]) => r.test(n)) || [, null])[1];
const NAMES = ['Groceries', 'Coffee', 'Lunch', 'Takeaway', 'Round of drinks', 'Club entry', 'Train ticket', 'Rent', 'Phone bill', 'Gym membership', 'Protein', 'Spotify', 'Netflix', 'Clothes', 'Pharmacy', 'Tobacco'];

/* register with the data catalog */
if (window.D) {
  D.CAT.spend = { n: 'Expenses', col: '#d2a64a' };
  if (!D.ORDER.includes('spend')) { const i = D.ORDER.indexOf('mind'); D.ORDER.splice(i < 0 ? D.ORDER.length : i, 0, 'spend'); }
  D.ICON.spend = 'M2.5 7.2l19-.6.2 10.2-19 .6zM12 9.4a2.6 2.6 0 1 0 .1 5.2 2.6 2.6 0 0 0-.1-5.2zM5.6 10.1v3.9M18.4 9.8v3.9M4 19.6l16.5-.5';
  D.XP.spend = 3;
  D.SPEND = SC;
  const monthTotals = (es, budget) => {
    const m = {}, n = {};
    es.forEach(e => { const v = e.c === 'spend' ? +e.amt || 0 : VICE[e.c] && e.cost ? +e.cost : 0; if (!v) return; const d = new Date(e.t), k = d.getFullYear() * 12 + d.getMonth(); m[k] = (m[k] || 0) + v; if (e.c === 'spend') n[k] = (n[k] || 0) + 1; });
    const cur = new Date().getFullYear() * 12 + new Date().getMonth();
    return Object.entries(m).filter(([k, v]) => +k < cur && budget > 0 && v <= budget && n[k] >= 15).length;
  };
  D.ACH.push(
    { id: 'spend1', n: 'Pen and purse', d: 'Log an expense', t: c => c.count('spend') >= 1 },
    { id: 'spend50', n: 'Bookkeeper', d: 'Log 50 expenses', t: c => c.count('spend') >= 50 },
    { id: 'budget1', n: 'The lean month', d: 'Finish a month under your budget', t: c => monthTotals(c.entries, +(window.DG?.st?.budget) || 0) >= 1 },
  );
}

/* ---------- money math ---------- */
let MO = 0;                              // month offset from the current month (0 = now, -1 = last month)
let FIX = false;
let ALL = false;                         // show every item of the month, not just the latest                         // "recurring" toggle in the log form
const monthOf = o => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + o, 1); };
const range = o => { const a = monthOf(o), b = monthOf(o + 1); return [a.getTime(), b.getTime(), Math.round((b - a) / 864e5)]; };
const mname = (o, long) => monthOf(o).toLocaleDateString(undefined, { month: long ? 'long' : 'short', year: (long && monthOf(o).getFullYear() !== new Date().getFullYear()) ? 'numeric' : undefined });

/* every money-out item in a window: expenses, plus vice entries that carry a price */
function items(a, b) {
  return DG.E().filter(e => e.t >= a && e.t < b).map(e => {
    if (e.c === 'spend') return { e, v: +e.amt || 0, cat: SCM[e.cat] ? e.cat : 'other', n: e.n || 'Expense', fixed: !!e.fixed };
    if (VICE[e.c] && e.cost > 0) return { e, v: +e.cost, cat: VICE[e.c], n: e.n || D.CAT[e.c].n, from: e.c };
    return null;
  }).filter(x => x && x.v > 0);
}
const sum = l => l.reduce((a, x) => a + x.v, 0);
const budget = () => { const b = +DG.st.budget; return b > 0 ? b : 0; };

function month(o) {
  const [a, b, days] = range(o), t = DG.now(), cur = o === 0;
  const its = items(a, b);
  const total = sum(its);
  const dayN = cur ? new Date(t).getDate() : days;           // days elapsed in the viewed month
  const [pa, pb] = range(o - 1);
  const prevAll = items(pa, pb);
  const prevSame = cur ? sum(prevAll.filter(x => x.e.t < pa + (t - a))) : sum(prevAll);
  const byCat = {};
  its.forEach(x => { byCat[x.cat] = (byCat[x.cat] || 0) + x.v; });
  const daily = Array.from({ length: days }, () => ({}));
  its.filter(x => !x.fixed).forEach(x => { const d = new Date(x.e.t).getDate() - 1; daily[d][x.cat] = (daily[d][x.cat] || 0) + x.v; });
  const bets = DG.E().filter(e => e.c === 'bet' && e.t >= a && e.t < b);
  return { a, b, days, cur, its, total, dayN, prevSame, prevTotal: sum(prevAll), byCat, daily, bets, fixed: its.filter(x => x.fixed) };
}

/* ---------- describe ---------- */
X.desc.spend = e => [e.n || 'Expense', [money(+e.amt || 0), scat(e.cat).n, e.fixed && 'monthly'].filter(Boolean).join(' · ')];

/* ---------- the log sheet tab ---------- */
function favs() {
  const m = new Map();
  DG.E().filter(e => e.c === 'spend').sort((x, y) => y.t - x.t).forEach(e => {
    const k = String(e.n).toLowerCase() + '|' + e.cat;
    const r = m.get(k) || { n: e.n, amt: e.amt, cat: e.cat, fixed: e.fixed, k: 0, last: e.t };   // newest amount wins
    r.k++; m.set(k, r);
  });
  const all = [...m.values()];
  const top = all.filter(r => r.k >= 2).sort((x, y) => y.k - x.k).slice(0, 4);
  const rest = all.filter(r => !top.includes(r)).sort((x, y) => y.last - x.last);
  return [...top, ...rest].slice(0, 8);
}
let FAV = [];
X.cats.spend = {
  form() {
    FAV = favs(); FIX = false;
    const names = [...new Set([...DG.E().filter(e => e.c === 'spend').sort((x, y) => y.t - x.t).map(e => e.n), ...NAMES])];
    const esc = DG.esc;
    return `${FAV.length ? `<label>Again</label><div class="ptiles" style="margin-bottom:12px">${FAV.map((r, i) => `<button data-act="spendfav" data-i="${i}" style="--c:${scat(r.cat).col}">${esc(r.n)}<small>${esc(money(r.amt))} · ${esc(scat(r.cat).s)}${r.k > 1 ? ` · ${r.k}×` : ''}</small></button>`).join('')}</div>` : ''}
      <div class="lform">
        <div><label for="xN">What was it</label><input id="xN" list="xNames" placeholder="Groceries, a round, rent…" autocomplete="off"><datalist id="xNames">${names.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
        <div><label for="xAmt">Amount €</label><input id="xAmt" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></div>
      </div>
      <div class="chips sec" aria-label="Quick amounts">${[2, 5, 10, 20, 50, 100].map(v => `<button class="chip" data-act="spendq" data-v="${v}">€${v}</button>`).join('')}</div>
      <label class="sec">Where it went</label>${DG.chipSel('xCat', SC.map(([k, n]) => [k, n]), null)}
      <div class="row sec"><button class="chip" data-act="spendfix" id="xFix" aria-pressed="false">↻ Comes back every month</button></div>
      <div class="sec"><input id="xNote" placeholder="Note, optional"></div>
      <div class="sec"><button class="full" data-act="spendadd">Add to basket</button></div>
      <p class="dim small">Drinks, smokes and substances with a price are counted in the ledger already. Log the rest of life here.</p>`;
  },
  bind(box) {
    const on = document.querySelector('#aCats [aria-pressed=true]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    const n = box.querySelector('#xN');
    n && n.addEventListener('change', () => {
      const v = n.value.trim(); if (!v) return;
      const past = DG.E().filter(e => e.c === 'spend' && e.n && e.n.toLowerCase() === v.toLowerCase()).sort((x, y) => y.t - x.t)[0];
      const k = past ? past.cat : guess(v);
      if (k && !DG.picked('xCat')) box.querySelectorAll('#xCat [data-act=pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k));
      const a = box.querySelector('#xAmt');
      if (past && a && !a.value) a.value = past.amt;
      if (past && past.fixed) setFix(true);
    });
  },
};
function setFix(v) { FIX = v; const b = DG.$('xFix'); b && b.setAttribute('aria-pressed', v); }
X.acts.spendfix = () => setFix(!FIX);
X.acts.spendq = b => { const a = DG.$('xAmt'); if (a) { a.value = b.dataset.v; } };
X.acts.spendfav = b => { const r = FAV[+b.dataset.i]; if (r) DG.toBasket(Object.assign({ c: 'spend', n: r.n, amt: r.amt, cat: r.cat }, r.fixed ? { fixed: true } : {}), 1); };
X.acts.spendadd = () => {
  const n = DG.$('xN').value.trim(), amt = Math.round((+String(DG.$('xAmt').value).replace(',', '.') || 0) * 100) / 100;
  if (!(amt > 0)) { DG.$('xAmt').focus(); DG.toast('How much was it?'); return; }
  const cat = DG.picked('xCat') || guess(n) || 'other';
  const note = DG.$('xNote').value.trim();
  DG.toBasket(Object.assign({ c: 'spend', n: n || scat(cat).n, amt, cat }, FIX ? { fixed: true } : {}, note ? { note } : {}));
  DG.$('xN').value = ''; DG.$('xAmt').value = ''; DG.$('xNote').value = ''; setFix(false);
};

/* ---------- ledger actions ---------- */
X.acts.spendall = () => { ALL = true; DG.render(); };
X.acts.spendmo = b => { ALL = false; MO = Math.min(0, MO + +b.dataset.d); DG.render(); };
X.acts.spendgo = b => { ALL = false; MO = Math.min(0, +b.dataset.o); DG.render(); };
X.acts.spendbudget = () => {
  const cur = budget();
  DG.sheet(`<h2>The monthly purse</h2><p class="dim small">How much may leave in a month, everything counted: rent, food, nights out, the vices.</p>
    <div class="sec"><label for="xB">Budget per month €</label><input id="xB" type="number" inputmode="decimal" step="any" min="0" value="${cur || ''}" placeholder="1200"></div>
    <div class="row sec"><button class="red" data-act="spendbudgetok">Set it</button>${cur ? '<button class="ghost" data-act="spendbudgetoff">No budget</button>' : ''}<button data-act="close">Cancel</button></div>`, () => setTimeout(() => DG.$('xB') && DG.$('xB').focus(), 50));
};
X.acts.spendbudgetok = () => { const v = +String(DG.$('xB').value).replace(',', '.') || 0; if (v > 0) DG.st.budget = Math.round(v * 100) / 100; else delete DG.st.budget; DG.persist(); DG.closeSheet(); DG.render(); };
X.acts.spendbudgetoff = () => { delete DG.st.budget; DG.persist(); DG.closeSheet(); DG.render(); };
X.acts.spendrepeat = () => {
  const M = month(0), [pa, pb] = range(-1);
  const have = new Set(M.fixed.map(x => x.n.toLowerCase()));
  const todo = items(pa, pb).filter(x => x.fixed && !have.has(x.n.toLowerCase()));
  if (!todo.length) { DG.toast('Nothing left to carry over'); return; }
  const g = DG.uid(), t = DG.now();
  const made = todo.map((x, i) => ({ id: DG.uid() + i, t: t + i, g, c: 'spend', n: x.e.n, amt: x.e.amt, cat: x.e.cat, fixed: true }));
  DG.st.entries.push(...made); DG.persist(); DG.render(); DG.floatXP(made.length * (D.XP.spend || 0));
  DG.toast(`Carried over ${made.length} fixed cost${made.length === 1 ? '' : 's'}`, () => { DG.st.entries = DG.st.entries.filter(e => e.g !== g); DG.persist(); DG.render(); });
};
X.acts.spendcopy = () => {
  const M = month(MO), eur = money;
  const lines = [`Degen ledger, ${mname(MO, 1)}`, `Spent ${eur(M.total)}${budget() ? ` of ${eur(budget())}` : ''}`, '',
    ...SC.filter(([k]) => M.byCat[k]).sort((x, y) => M.byCat[y[0]] - M.byCat[x[0]]).map(([k, n]) => `${n}: ${eur(M.byCat[k])}`), '',
    ...M.its.slice().sort((x, y) => x.e.t - y.e.t).map(x => `${new Date(x.e.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}  ${eur(x.v)}  ${x.n} (${scat(x.cat).n}${x.fixed ? ', monthly' : ''})`)];
  if (M.bets.length) { const net = M.bets.reduce((a, e) => a + e.ret - e.stake, 0); lines.push('', `Gambling: staked ${eur(M.bets.reduce((a, e) => a + e.stake, 0))}, net ${net >= 0 ? '+' : ''}${eur(net)}`); }
  DG.copy(lines.join('\n'));
};

/* coin of fate (moved here from the old ledger) */
let flipping = false, coinRot = 0;
const FATE = { eye: ['The eye sees it. Do it.', 'Watched and judged: yes.', 'The eye opens. Go.'], flame: ['The flame says no.', 'It burns. Leave it.', 'Not tonight.'] };
X.acts.flip2 = b => {
  if (flipping) return; flipping = true;
  const call = b.dataset.v, res = Math.random() < .5 ? 'eye' : 'flame';
  coinRot += 1800 + (res === 'flame' ? 180 : 0) - (coinRot % 360);
  DG.$('coin').style.transform = `rotateY(${coinRot}deg)`; DG.$('fate').textContent = '…';
  setTimeout(() => { const l = FATE[res], f = DG.$('fate'); if (f) f.textContent = `${res === 'eye' ? 'The eye' : 'The flame'}. ${call === res ? 'You called it.' : 'You called wrong.'} ${l[Math.floor(Math.random() * l.length)]}`; flipping = false; DG.vib(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 1650);
};

/* ---------- the view ---------- */
const money = v => { const r = Math.round(v * 100) / 100; return (r < 0 ? '−' : '') + '€' + Math.abs(r).toLocaleString(undefined, { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const sign = v => (v > 0 ? '+' : '') + money(v);
function view() {
  const { esc, icon } = DG, eur = money;
  const M = month(MO), B = budget(), t = DG.now();
  const left = B - M.total, daysLeft = M.days - M.dayN + 1;
  const diff = M.total - M.prevSame;
  const pct = B ? Math.min(100, M.total / B * 100) : 0;
  const dayPct = M.cur ? (M.dayN - .5) / M.days * 100 : 100;
  const proj = M.cur && M.dayN >= 3 ? M.total / M.dayN * M.days : null;

  /* pace line */
  let pace;
  if (!B) pace = `<button class="link" data-act="spendbudget" style="padding:0">Set a monthly budget</button> to see how fast the purse empties.`;
  else if (M.cur) pace = left >= 0 ? `<b class="pix lgood">${eur(left)}</b> left · <b class="pix">${eur(left / daysLeft)}</b> a day for the last ${daysLeft} day${daysLeft === 1 ? '' : 's'}` : `<b class="pix lbad">${eur(-left)}</b> over the budget, with ${daysLeft} day${daysLeft === 1 ? '' : 's'} to go`;
  else pace = left >= 0 ? `Came in <b class="pix lgood">${eur(left)}</b> under the budget of ${eur(B)}` : `Went <b class="pix lbad">${eur(-left)}</b> over the budget of ${eur(B)}`;

  /* categories */
  const cats = SC.filter(([k]) => M.byCat[k]).sort((x, y) => M.byCat[y[0]] - M.byCat[x[0]]);
  const maxC = Math.max(1, ...cats.map(([k]) => M.byCat[k]));

  /* six months back */
  const six = Array.from({ length: 6 }, (_, i) => MO - 5 + i).map(o => { const [a, b] = range(o); return { o, v: sum(items(a, b)) }; });
  const maxS = Math.max(1, ...six.map(s => s.v));

  /* vices */
  const vc = ['alc', 'weed', 'drug', 'nic'].map(c => [c, M.its.filter(x => x.from === c).reduce((a, x) => a + x.v, 0)]);
  const betNet = M.bets.reduce((a, e) => a + e.ret - e.stake, 0);
  const betLoss = Math.max(0, -betNet);
  const viceT = vc.reduce((a, v) => a + v[1], 0) + betLoss;
  const perYear = M.dayN ? viceT / M.dayN * 365 : 0;
  const unpriced = DG.E().filter(e => VICE[e.c] && !(e.cost > 0) && e.t >= M.a && e.t < M.b).length;

  /* gambling */
  const staked = M.bets.reduce((a, e) => a + e.stake, 0), wins = M.bets.filter(e => e.ret > e.stake).length;
  const games = {}; M.bets.forEach(e => { const g = games[e.n] = games[e.n] || { n: 0, net: 0 }; g.n++; g.net += e.ret - e.stake; });
  const gl = Object.entries(games).sort((a, b) => b[1].n - a[1].n); const maxG = Math.max(1, ...gl.map(g => Math.abs(g[1].net)));
  const allNet = DG.E().filter(e => e.c === 'bet').reduce((a, e) => a + e.ret - e.stake, 0), anyBets = DG.E().some(e => e.c === 'bet');

  /* fixed costs: this month, and last month's not yet carried over */
  const have = new Set(M.fixed.map(x => x.n.toLowerCase()));
  const [pa, pb] = range(MO - 1);
  const missing = M.cur ? items(pa, pb).filter(x => x.fixed && !have.has(x.n.toLowerCase())) : [];

  /* lists */
  const row = (x, opts = {}) => `<li style="--c:${scat(x.cat).col}">${icon(x.from || 'spend')}<time>${opts.date ? `${new Date(x.e.t).getDate()}<small>${esc(new Date(x.e.t).toLocaleDateString(undefined, { month: 'short' }))}</small>` : DG.hm(x.e.t)}</time><div><span>${esc(x.n)}</span><div class="sub">${esc([scat(x.cat).n, x.fixed && 'monthly', x.from && 'from your ' + D.CAT[x.from].n.toLowerCase() + ' log'].filter(Boolean).join(' · '))}</div>${x.e.note ? `<div class="sub">${esc(x.e.note)}</div>` : ''}</div><span class="lamt"><b class="pix">${eur(x.v)}</b>${x.from ? '<span class="xph" aria-hidden="true"></span>' : `<button class="x" data-act="del" data-id="${esc(x.e.id)}" aria-label="Remove ${esc(x.n)}">✕</button>`}</span></li>`;
  const big = M.its.slice().sort((a, b) => b.v - a.v).slice(0, 5);
  const CAP = 30, shown = M.its.slice().sort((a, b) => b.e.t - a.e.t).slice(0, ALL ? undefined : CAP);
  const days = {}; shown.forEach(x => { const k = DG.sod(x.e.t); (days[k] = days[k] || []).push(x); });

  /* weekdays, last 12 weeks, without fixed costs */
  const wk = Array(7).fill(0); items(DG.sod(t) - 83 * DG.DAY, t + 1).filter(x => !x.fixed).forEach(x => { wk[(new Date(x.e.t).getDay() + 6) % 7] += x.v / 12; });
  const maxW = Math.max(1, ...wk), wn = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  return `
  <section class="win lhead">
    <div class="lmon">
      <button class="sm ghost" data-act="spendmo" data-d="-1" aria-label="Previous month">‹</button>
      <h1 class="flick">${esc(mname(MO, 1))}</h1>
      <button class="sm ghost" data-act="spendmo" data-d="1" aria-label="Next month" ${MO >= 0 ? 'disabled' : ''}>›</button>
    </div>
    <p class="quote lsub">${M.cur ? 'What the month has taken so far' : 'What the month took'}</p>
    <div class="lbig pix ${B && M.total > B ? 'lbad' : ''}">${eur(M.total)}</div>
    <div class="lvs">${M.prevSame || M.total ? `<span class="${diff > 0 ? 'lbad' : 'lgood'}">${diff > 0 ? '▲' : diff < 0 ? '▼' : '='} ${eur(Math.abs(diff))}</span> ${diff > 0 ? 'more' : diff < 0 ? 'less' : ''} than ${M.cur ? 'by this day ' : ''}last month${M.cur ? ` (${eur(M.prevSame)})` : ` (${eur(M.prevTotal)})`}` : 'Nothing in the ledger yet'}</div>
    ${B ? `<div class="lpace" role="img" aria-label="${Math.round(pct)}% of the budget used, ${Math.round(dayPct)}% of the month gone"><i class="${M.total > B ? 'over' : M.cur && pct > dayPct + 5 ? 'hot' : ''}" style="width:${pct}%"></i>${M.cur ? `<b style="left:${dayPct}%"></b>` : ''}</div>
      <div class="row between dim small"><span>${Math.round(M.total / B * 100)}% of ${eur(B)}</span>${M.cur ? `<span>day ${M.dayN} of ${M.days}</span>` : ''}</div>` : ''}
    <p class="lpacet">${pace}</p>
    ${proj ? `<p class="dim small" style="margin:0">At this pace the month ends near <b class="pix" style="font-size:20px;color:var(--bone)">${eur(proj)}</b>.</p>` : ''}
    <div class="row sec">
      <button class="red" data-act="add" data-c="spend">${icon('plus')} Log an expense</button>
      <button class="sm ghost" data-act="spendbudget">${B ? 'Budget ' + eur(B) : 'Set budget'}</button>
      <button class="sm ghost" data-act="spendcopy">Copy month</button>
    </div>
  </section>

  <section class="grid g2 sec">
    <div class="win">
      <div class="wtitle"><h2>Where it went</h2><span class="dim small">${cats.length} kind${cats.length === 1 ? '' : 's'}</span></div>
      ${cats.length ? `<div class="rank lrank">${cats.map(([k, n, col]) => `<div><span class="b" style="--c:${col}"><i style="width:${M.byCat[k] / maxC * 100}%"></i><span>${esc(n)}</span></span><em>${eur(M.byCat[k])}</em></div>`).join('')}</div>` : `<p class="empty">Not a coin spent. Or not a coin written down.</p>`}
    </div>
    <div class="win">
      <div class="wtitle"><h2>Day by day</h2><span class="dim small">without fixed costs</span></div>
      <svg class="lchart" id="spendChart" role="img" aria-label="Spending per day this month"></svg>
      ${B ? `<p class="dim small" style="margin:4px 0 0"><span class="lkey"></span> what a day may cost to stay within budget</p>` : ''}
    </div>
  </section>

  <section class="grid g2 sec">
    <div class="win blood">
      <div class="wtitle"><h2>The price of the vices</h2><span class="dim small">${esc(mname(MO))}</span></div>
      <div class="figs">
        <div class="stat red"><b>${eur(viceT)}</b><span>drink, smoke, substances${betLoss ? ', lost gambling' : ''}</span></div>
        <div class="stat gld"><b>${eur(perYear)}</b><span>a year at this rate</span></div>
      </div>
      <div class="rank sec">${[...vc.map(([c, v]) => [D.CAT[c].n, v, D.CAT[c].col]), ['Gambling lost', betLoss, D.CAT.bet.col]].filter(r => r[1] > 0).map(([n, v, col]) => `<div><span class="b" style="--c:${col}"><i style="width:${viceT ? v / viceT * 100 : 0}%"></i><span>${esc(n)}</span></span><em>${eur(v)}</em></div>`).join('')}</div>
      <p class="dim small sec">${M.total ? `That is ${Math.round(viceT / Math.max(1, M.total + betLoss) * 100)}% of everything that left this month.` : ''}${unpriced ? ` ${unpriced} vice mark${unpriced === 1 ? ' has' : 's have'} no price, so the real number is higher. Add a price when you log them.` : ''}</p>
    </div>
    <div class="win">
      <div class="wtitle"><h2>Fixed costs</h2><span class="pix" style="font-size:22px;color:var(--gold)">${eur(sum(M.fixed))}</span></div>
      ${M.fixed.length ? `<ul class="log">${M.fixed.map(x => row(x, { date: 1 })).join('')}</ul>` : `<p class="dim small">Rent, bills, subscriptions. Mark an expense as “comes back every month” and it shows here.</p>`}
      ${missing.length ? `<div class="warn sec"><b>${missing.length} from last month not logged yet:</b> ${esc(missing.map(x => x.n).join(', '))} (${eur(sum(missing))}).<div class="sec"><button class="sm" data-act="spendrepeat">Carry them over</button></div></div>` : ''}
    </div>
  </section>

  <section class="grid g2 sec">
    <div class="win">
      <h2>The heaviest</h2>
      ${big.length ? `<ul class="log sec">${big.map(x => row(x, { date: 1 })).join('')}</ul>` : `<p class="empty">Nothing yet.</p>`}
    </div>
    <div class="win">
      <div class="wtitle"><h2>Six moons</h2><span class="dim small">tap one</span></div>
      <div class="lmonths">${six.map(s => `<button data-act="spendgo" data-o="${s.o}" ${s.o === MO ? 'aria-current="true"' : ''} aria-label="${esc(mname(s.o, 1))}: ${esc(eur(s.v))}"><span class="pix">${s.v >= 1000 ? DG.num(s.v / 1000) + 'k' : Math.round(s.v)}</span><span class="lb"><i style="height:${s.v / maxS * 100}%" class="${B && s.v > B ? 'over' : ''}"></i></span><small>${esc(mname(s.o))}</small></button>`).join('')}</div>
      <h3 class="sec">Where the week bleeds</h3>
      <p class="dim small" style="margin:0">Average a weekday costs, last 12 weeks, no fixed costs</p>
      <div class="lweek sec">${wk.map((v, i) => `<div><span class="pix">${Math.round(v)}</span><span class="lb"><i style="height:${v / maxW * 100}%"></i></span><small>${wn[i]}</small></div>`).join('')}</div>
    </div>
  </section>

  <section class="win sec">
    <div class="wtitle"><h2>Every coin</h2><span class="dim small">${M.its.length} item${M.its.length === 1 ? '' : 's'}</span></div>
    ${M.its.length ? Object.entries(days).map(([d, l]) => `<div class="dayh"><span>${esc(DG.dlabel(+d))}</span><span class="pix" style="font-size:20px">${eur(sum(l))}</span></div><ul class="log">${l.map(x => row(x)).join('')}</ul>`).join('') : `<p class="empty">An empty page. <button class="link" data-act="add" data-c="spend">Log the first expense</button></p>`}
    ${M.its.length > CAP && !ALL ? `<div class="sec"><button class="full ghost" data-act="spendall">Show all ${M.its.length}</button></div>` : ''}
  </section>

  <section class="grid g2 sec">
    <div class="win">
      <div class="wtitle"><h2>The table</h2><span class="dim small">gambling, ${esc(mname(MO))}</span></div>
      ${M.bets.length ? `<div class="figs">
        <div class="stat ${betNet >= 0 ? 'grn' : 'red'}"><b>${sign(betNet)}</b><span>net result</span></div>
        <div class="stat"><b>${eur(staked)}</b><span>staked</span></div>
        <div class="stat"><b>${Math.round(wins / M.bets.length * 100)}%</b><span>won (${wins} of ${M.bets.length})</span></div>
      </div>
      <div class="rank sec">${gl.map(([n, g]) => `<div><span class="b" style="--c:${g.net >= 0 ? '#6f8a3c' : '#b0281e'}"><i style="width:${Math.abs(g.net) / maxG * 100}%"></i><span>${esc(n)} · ${g.n}×</span></span><em style="color:${g.net >= 0 ? '#b8c784' : 'var(--blood2)'}">${sign(g.net)}</em></div>`).join('')}</div>
      ${betNet < -50 ? `<p class="warn sec"><b>Down ${eur(-betNet)} this month.</b> Chasing it back is how the hole gets deeper. A deposit limit or self-exclusion via Cruks (cruks.nl) are options if it feels out of hand.</p>` : ''}`
      : `<p class="empty">No bets this month.${anyBets ? '' : ' Long may it last.'}</p>`}
      <div class="row between sec"><span class="dim small">${anyBets ? `All time: <b class="pix" style="font-size:20px;color:${allNet >= 0 ? '#b8c784' : 'var(--blood2)'}">${sign(allNet)}</b>` : ''}</span><button class="sm" data-act="add" data-c="bet">Log a bet</button></div>
    </div>
    <div class="win">
      <h2>Ask the coin</h2>
      <p class="dim small">For decisions only, not for money. Call it, then flip.</p>
      <div class="coinbox"><div class="coin" id="coin"><div class="h">${icon('eye')}</div><div class="t">${icon('flame')}</div></div><div class="fate" id="fate"></div>
        <div class="row"><button data-act="flip2" data-v="eye">Call the eye</button><button data-act="flip2" data-v="flame">Call the flame</button></div></div>
    </div>
  </section>`;
}

/* daily chart: stacked bars by category, budget-per-day line */
function draw() {
  const svg = DG.$('spendChart'); if (!svg) return;
  const M = month(MO), B = budget();
  const W = Math.max(240, svg.clientWidth || 340), H = 190, L = 34, R = 6, T = 10, Bt = 22;
  const tot = M.daily.map(d => Object.values(d).reduce((a, v) => a + v, 0));
  const fixedT = M.fixed.reduce((a, x) => a + x.v, 0);
  const perDay = B ? Math.max(0, (B - fixedT) / M.days) : 0;
  const hi = Math.max(10, perDay * 1.3, ...tot) * 1.08;
  const bw = (W - L - R) / M.days, y = v => T + (1 - v / hi) * (H - T - Bt);
  const order = SC.map(s => s[0]);
  let bars = '';
  M.daily.forEach((d, i) => {
    let acc = 0;
    order.filter(k => d[k]).forEach(k => {
      const v = d[k], y0 = y(acc), y1 = y(acc + v); acc += v;
      bars += `<rect x="${(L + i * bw + bw * .14).toFixed(1)}" y="${y1.toFixed(1)}" width="${Math.max(1, bw * .72).toFixed(1)}" height="${Math.max(1, y0 - y1).toFixed(1)}" fill="${SCM[k].col}"><title>${DG.esc(SCM[k].n)}: ${DG.esc(money(v))}</title></rect>`;
    });
  });
  const today = M.cur ? new Date().getDate() - 1 : -1;
  const ticks = [1, 8, 15, 22, M.days].map(d => `<text x="${L + (d - .5) * bw}" y="${H - 4}" fill="#958a74" font-size="16" font-family="VT323,monospace" text-anchor="middle">${d}</text>`).join('');
  const grid = [0, hi / 2].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#2a231c"/><text x="${L - 5}" y="${y(v) + 5}" fill="#958a74" font-size="16" font-family="VT323,monospace" text-anchor="end">${Math.round(v)}</text>`).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = grid
    + (today >= 0 ? `<rect x="${L + today * bw}" y="${T}" width="${bw}" height="${H - T - Bt}" fill="rgba(210,74,60,.07)"/><path d="M${L + (today + .5) * bw - 5} ${H - Bt + 2}h10l-5 6z" fill="#d24a3c"/>` : '')
    + bars
    + (perDay ? `<line x1="${L}" x2="${W - R}" y1="${y(perDay)}" y2="${y(perDay)}" stroke="#d2a64a" stroke-width="1.5" stroke-dasharray="5 4"/>` : '')
    + ticks
    + (tot.some(v => v) ? '' : `<text x="${W / 2}" y="${H / 2}" fill="#958a74" text-anchor="middle" font-size="15" font-family="Spectral,serif">No day-to-day spending yet</text>`);
}

X.views.ledger = { html: view, after: draw };
let rz = null;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (window.DG && DG.U.view === 'ledger') draw(); }, 120); });
})();
