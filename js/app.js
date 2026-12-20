/* Degen: app logic. Everything is kept on this device (localStorage). */
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const now = () => Date.now();
const DAY = 86400000;
const hm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const dkey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const dlabel = t => { const s = sod(t), n = sod(now()); if (s === n) return 'Today'; if (s === n - DAY) return 'Yesterday'; return new Date(t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }); };
const num = n => Math.round(n * 10) / 10;
const eur = n => (n < 0 ? '−' : '') + '€' + Math.abs(Math.round(n * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const localDT = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fromDT = v => { if (!v) return null; const t = new Date(v).getTime(); return isNaN(t) ? null : t; };
const icon = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${D.ICON[k] || ''}"/></svg>`;
const durw = ms => { const m = Math.max(0, Math.round(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return [d && d + 'd', h && h + 'h', (!d && mm) && mm + 'm'].filter(Boolean).join(' ') || '0m'; };
const clock = ms => { const m = Math.max(0, Math.floor(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}d ${h}h` : `${h}:${pad(m % 60)}`; };
const plural = (n, w) => `${num(n)} ${w}${num(n) === 1 ? '' : 's'}`;
const vib = () => { try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} };

/* ---------- extension hooks: other files (js/ledger.js, js/gym.js) register into window.EXT ---------- */
const X = window.EXT = Object.assign({ views: {}, acts: {}, cats: {}, desc: {}, fx: {}, vessel: [], onCommit: [], migrate: [] }, window.EXT || {});

/* ---------- storage ---------- */
const K = 'degen.v1';
let st = { entries: [], runs: [], ach: {}, lvlSeen: 1 };
try { const raw = localStorage.getItem(K); if (raw) st = Object.assign(st, JSON.parse(raw)); else migrateHaze(); } catch (e) {}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} // ask the browser never to clear this on its own
function persist() { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { toast('Could not save on this device'); } }
function migrateHaze() {
  try {
    const old = JSON.parse(localStorage.getItem('haze.sessions.v1') || '[]');
    old.forEach(s => {
      st.runs.push({ id: s.id, kind: s.kind, start: s.start, end: s.end, setting: s.setting, with: s.with, intent: s.intent, rating: s.rating, kept: s.kept, endNote: s.endNote, after: s.after && { t: s.after.t, mood: s.after.mood, hang: s.after.hang, note: s.after.note } });
      (s.items || []).forEach(i => {
        const e = { id: i.id, t: i.t, run: s.id };
        if (i.cat === 'alc') Object.assign(e, { c: 'alc', n: i.name, std: i.std });
        else if (i.cat === 'weed') Object.assign(e, { c: 'weed', n: i.name, std: i.std, mg: i.unit === 'mg THC' ? i.amt : undefined });
        else if (i.cat === 'water') Object.assign(e, { c: 'bev', n: 'Water', ml: 250, fx: 'water' });
        else { const d = D.DRUGS.find(x => x[1].toLowerCase() === String(i.name).toLowerCase()); Object.assign(e, { c: 'drug', n: i.name, k: d ? d[0] : null, amt: i.amt, u: i.unit }); }
        st.entries.push(e);
      });
      (s.checks || []).forEach(c => st.entries.push({ id: c.id, t: c.t, run: s.id, c: 'mind', mood: c.mood, energy: c.energy, anx: c.anx, clar: c.clar, tags: c.tags || [], note: c.note }));
    });
  } catch (e) {}
}

/* ---------- derived data ---------- */
const E = () => st.entries;
const activeRun = () => st.runs.find(r => !r.end);
function fxKey(e) {
  if (X.fx[e.c]) return X.fx[e.c](e);
  switch (e.c) {
    case 'alc': return 'alcohol';
    case 'weed': return e.mg ? 'edible' : 'weed';
    case 'drug': return e.k && D.FX[e.k] ? e.k : null;
    case 'nic': return 'nicotine';
    case 'bet': return 'gamble';
    case 'gym': return e.kind === 'strength' ? 'strength' : e.kind === 'mobility' ? null : 'cardio';
    case 'food': return e.q === 'junk' ? 'food_junk' : 'food_clean';
    case 'bev': return e.fx || null;
    case 'sleep': return 'sleep';
    case 'love': return e.kind === 'solo' ? 'solo' : 'sex';
  }
  return null;
}
const PLATE_MODES = [['vessel', 'The vessel'], ['body', 'Anatomy'], ['gym', 'Iron']];
const plateOf = m => { const k = (st.plates || {})[m]; return Plates.STYLES[k] ? k : 'painted'; };
const plate = (m, map, o) => Plates.svg(plateOf(m), map, o);
function regionMap(keys) {
  const acc = {};
  keys.forEach(k => (D.FX[k]?.fx || []).forEach(([r, s]) => { acc[r] = acc[r] || { u: 0, d: 0, z: 0 }; s > 0 ? acc[r].u++ : s < 0 ? acc[r].d++ : acc[r].z++; }));
  const m = {};
  Object.entries(acc).forEach(([r, a]) => { m[r] = a.u && a.d ? 0 : a.u ? a.u : a.d ? -a.d : 0; }); // size = how many things hit it
  return m;
}
const keysOf = es => [...new Set(es.map(fxKey).filter(Boolean))];
const inDay = (t, day) => t >= day && t < day + DAY;
const dayEntries = day => E().filter(e => inDay(e.t, day));

function describe(e) {
  const c = e.cost ? ` · ${eur(e.cost)}` : '';
  switch (e.c) {
    case 'alc': return [e.n, `${num(e.std)} std${c}`];
    case 'weed': return [e.n, (e.mg ? `${num(e.mg)} mg THC` : plural(e.std, 'hit')) + c];
    case 'drug': return [e.n, `${num(e.amt)} ${e.u}${c}`];
    case 'nic': return [e.n, c.slice(3)];
    case 'bet': return [e.n, `${eur(e.stake)} in, ${eur(e.ret)} out · <b style="color:${e.ret - e.stake >= 0 ? '#b8c784' : 'var(--blood2)'}">${e.ret - e.stake >= 0 ? '+' : ''}${eur(e.ret - e.stake)}</b>`];
    case 'gym': {
      const k = (D.GYM.kinds.find(x => x[0] === e.kind) || [, 'Training'])[1];
      const sets = (e.sets || []).map(s => `${esc(s.x)} ${s.s}×${s.r}${s.kg ? ' @ ' + s.kg + ' kg' : ''}`).join(', ');
      return [`${k}${e.n ? ': ' + e.n : ''}`, [e.min && e.min + ' min', e.km && e.km + ' km', e.int && 'intensity ' + e.int, sets].filter(Boolean).join(' · ')];
    }
    case 'food': return [`${e.meal}: ${e.n}`, [{ clean: 'Good', ok: 'Okay', junk: 'Junk' }[e.q], e.prot && e.prot + ' g protein', e.kcal && e.kcal + ' kcal'].filter(Boolean).join(' · ')];
    case 'bev': return [e.n, [e.ml && e.ml + ' ml', e.caf && e.caf + ' mg caffeine'].filter(Boolean).join(' · ')];
    case 'sleep': return [`Slept ${num(e.h)} h`, `quality ${e.q}/10`];
    case 'love': return [e.kind === 'solo' ? 'Solo' : 'Sex', [e.who, e.prot && e.kind !== 'solo' && e.prot, e.rate && e.rate + '/10'].filter(Boolean).join(' · ')];
    case 'mind': return [`Mood ${e.mood} · anxiety ${e.anx}`, `energy ${e.energy} · clarity ${e.clar}`];
  }
  if (X.desc[e.c]) return X.desc[e.c](e);
  return [e.n || e.c, ''];
}
const plainTitle = e => describe(e)[0];

/* XP, levels, streaks */
const need = L => 50 * L * (L - 1);
const levelOf = xp => { let L = 1; while (xp >= need(L + 1)) L++; return L; };
const titleOf = L => D.TITLES[Math.min(L - 1, D.TITLES.length - 1)];
function riteDays() {
  const days = {};
  E().forEach(e => { const k = sod(e.t); (days[k] = days[k] || []).push(e); });
  return Object.entries(days).map(([k, es]) => ({ day: +k, done: D.RITES.filter(r => r.t(es)).length, es }));
}
function totalXP() {
  let xp = E().reduce((a, e) => a + (D.XP[e.c] || 0), 0);
  riteDays().forEach(d => { xp += d.done * D.RITE_XP + (d.done === D.RITES.length ? D.ALL_RITES_XP : 0); });
  st.runs.forEach(r => { if (r.end) xp += 20; if (r.after) xp += 15; });
  (X.xp || []).forEach(f => { try { xp += f(st) || 0; } catch (e) {} });
  return xp;
}
function streaks() {
  const set = new Set(E().map(e => sod(e.t)));
  let cur = 0, d = sod(now());
  if (!set.has(d)) d -= DAY;
  while (set.has(d)) { cur++; d -= DAY; }
  const days = [...set].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  days.forEach(x => { run = prev != null && Math.round((x - prev) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; });
  return { cur, best, today: set.has(sod(now())) };
}
const lastOf = c => E().filter(e => e.c === c).reduce((m, e) => Math.max(m, e.t), 0);
const daysSince = c => { const l = lastOf(c); return l ? Math.floor((sod(now()) - sod(l)) / DAY) : null; };
function ctx() {
  const xp = totalXP();
  const rd = riteDays();
  const groups = {};
  E().forEach(e => { if (e.g) (groups[e.g] = groups[e.g] || new Set()).add(e.c); });
  return {
    entries: E(), n: E().length, bestStreak: streaks().best, level: levelOf(xp),
    count: c => E().filter(e => e.c === c).length, daysSince: c => daysSince(c) ?? 0,
    fullRiteDays: rd.filter(d => d.done === D.RITES.length).length,
    waterDays: rd.filter(d => D.RITES[2].t(d.es)).length,
    runsDone: st.runs.filter(r => r.end).length, afters: st.runs.filter(r => r.after).length, kept: st.runs.filter(r => r.kept).length,
    betNet: E().filter(e => e.c === 'bet').reduce((a, e) => a + e.ret - e.stake, 0),
    maxCombo: Math.max(0, ...Object.values(groups).map(s => s.size)),
  };
}

/* meters: body, mind, hunger */
function meters() {
  const t = now(), last24 = E().filter(e => e.t > t - DAY && e.t <= t), today = dayEntries(sod(t));
  const lastFood = lastOf('food');
  const fed = lastFood ? Math.max(0, Math.min(100, 100 - (t - lastFood) / 3600000 * 12.5)) : 0;
  const mind = E().filter(e => e.c === 'mind' && e.t > t - 18 * 3600000).sort((a, b) => b.t - a.t)[0];
  const mindV = mind ? Math.max(5, Math.min(100, mind.mood * 10 - (mind.anx - 5) * 3)) : null;
  const sleep = E().filter(e => e.c === 'sleep' && e.t > t - 30 * 3600000).sort((a, b) => b.t - a.t)[0];
  const water = today.filter(e => e.c === 'bev' && e.fx === 'water').reduce((a, e) => a + (e.ml || 0), 0);
  const trained = E().some(e => e.c === 'gym' && e.t > t - 2 * DAY);
  const std = last24.filter(e => e.c === 'alc').reduce((a, e) => a + (e.std || 0), 0);
  const hits = last24.filter(e => e.c === 'weed').reduce((a, e) => a + (e.std || 0) + (e.mg ? e.mg / 5 : 0), 0);
  const doses = last24.filter(e => e.c === 'drug').length, nic = last24.filter(e => e.c === 'nic').length;
  const parts = [
    ['Base', 60],
    ['Sleep', sleep ? (sleep.h >= 7 ? 15 : sleep.h >= 5 ? 5 : -10) : 0],
    ['Water today', Math.round(Math.min(water / 2000, 1) * 15)],
    ['Trained in 48 h', trained ? 10 : 0],
    ['Alcohol, 24 h', -Math.round(std * 3)],
    ['Weed, 24 h', -Math.round(hits)],
    ['Other substances, 24 h', -doses * 6],
    ['Nicotine, 24 h', -nic],
  ];
  const body = Math.max(5, Math.min(100, parts.reduce((a, p) => a + p[1], 0)));
  const caf = today.reduce((a, e) => a + (e.caf || 0), 0);
  return { body, parts, mindV, mind, fed, lastFood, water, caf };
}

/* ---------- UI state ---------- */
let U = { view: 'vessel', chron: 'all', chronN: 30, q: '', bodyK: 'today', region: null, runOpen: null };
const NAV = [['vessel', 'Vessel', 'eye'], ['gym', 'Iron', 'gym'], ['add', 'Log', 'plus'], ['ledger', 'Ledger', 'coin'], ['chron', 'Chronicle', 'book']];
$('nav').innerHTML = NAV.map(([k, n, i]) => k === 'add'
  ? `<button class="add" data-act="add" aria-label="Log something"><span class="o">${icon('plus')}</span></button>`
  : `<button data-act="nav" data-v="${k}">${icon(i)}<span>${n}</span></button>`).join('');

function go(v, extra) { Object.assign(U, { view: v }, extra || {}); render(); scrollTo(0, 0); }

/* ---------- render ---------- */
let lastLevel = null;
function render() {
  const xp = totalXP(), L = levelOf(xp), sk = streaks();
  const into = xp - need(L), span = need(L + 1) - need(L);
  $('soul').innerHTML = `<span><span class="dim small">${esc(titleOf(L))}</span><div class="xpbar"><i style="width:${Math.round(into / span * 100)}%"></i></div></span><span class="lv">${L}</span>`;
  $('soul').setAttribute('aria-label', `Level ${L}, ${titleOf(L)}. ${into} of ${span} XP. Open your soul`);
  $('flame').innerHTML = `${icon('flame')}<span>${sk.cur}</span>`;
  $('flame').title = `${sk.cur}-day streak${sk.today ? '' : ' (log today to keep it)'}`;
  $('flame').style.color = sk.today ? 'var(--ochre)' : 'var(--faint)';
  document.querySelectorAll('#nav [data-v]').forEach(b => { if (b.dataset.v === U.view || ((U.view === 'run' || U.view === 'body' || U.view === 'soul') && b.dataset.v === 'vessel')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const m = $('main');
  if (X.views[U.view]) { m.innerHTML = X.views[U.view].html(); requestAnimationFrame(() => X.views[U.view] && X.views[U.view].after && X.views[U.view].after()); }
  else if (U.view === 'vessel') m.innerHTML = vVessel();
  else if (U.view === 'body') m.innerHTML = vBody();
  else if (U.view === 'chron') m.innerHTML = vChron();
  else if (U.view === 'soul') m.innerHTML = vSoul(xp, L);
  else if (U.view === 'run') { const r = st.runs.find(x => x.id === U.runOpen) || activeRun(); if (r) { m.innerHTML = vRun(r); requestAnimationFrame(() => drawRunChart(r)); } else { U.view = 'vessel'; return render(); } }
  checkProgress(L);
}

/* ---------- Vessel ---------- */
function vVessel() {
  const t = now(), today = dayEntries(sod(t)), M = meters(), r = activeRun();
  const map = regionMap(keysOf(today));
  const bars = (v, c) => `<div class="bar" style="--c:${c}">${Array.from({ length: 20 }, (_, i) => `<i class="${v != null && i < Math.round(v / 5) ? 'on' : ''}"></i>`).join('')}</div>`;
  const fedW = M.fed > 70 ? 'Sated' : M.fed > 40 ? 'Peckish' : M.fed > 15 ? 'Hungry' : 'Starving';
  const rites = D.RITES.map(x => { const done = x.t(today); return `<div class="rite ${done ? 'done' : ''}"><span class="ck"></span><div><b>${x.n}</b><span>${x.d}${x.id === 'water' ? ` · ${num(M.water / 1000)} of 2 L` : x.id === 'fed' ? ` · ${today.filter(e => e.c === 'food').length} of 3` : ''}</span></div><em>+${D.RITE_XP}</em></div>`; }).join('');
  const doneN = D.RITES.filter(x => x.t(today)).length;
  return `
  <section class="hero">
    <div class="win">
      <div class="wtitle"><h1 class="flick">The vessel</h1><span class="dim">${esc(new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</span></div>
      <div class="figwrap" data-act="figtap">${plate('vessel', map, { labels: true })}</div>
      <p class="dim small" style="text-align:center;margin:0">${today.length ? `What today has done to you. Green helps, red costs, amber both. Tap an organ.` : 'Nothing marked today. The vessel waits.'}</p>
    </div>
    <div class="grid" style="align-content:start">
      <div class="win">
        <div class="meters">
          <div class="meter"><b>Body</b>${bars(M.body, '#b0281e')}<span>${Math.round(M.body)}</span><small><button class="link" data-act="bodywhy" style="padding:0;min-height:0">How is this figured?</button></small></div>
          <div class="meter"><b>Mind</b>${bars(M.mindV, '#6f9fb3')}<span>${M.mindV == null ? '?' : Math.round(M.mindV)}</span><small>${M.mind ? `Checked in ${hm(M.mind.t)}` : `<button class="link" data-act="add" data-c="mind" style="padding:0;min-height:0">Unknown. Look inward</button>`}</small></div>
          <div class="meter"><b>Hunger</b>${bars(M.fed, '#c08a34')}<span>${Math.round(M.fed)}</span><small>${fedW}${M.lastFood ? `, last ate ${durw(t - M.lastFood)} ago` : ''}</small></div>
        </div>
        <div class="row dim small sec" style="gap:14px"><span>Water <b class="pix" style="font-size:20px;color:var(--water)">${num(M.water / 1000)} L</b></span><span>Caffeine <b class="pix" style="font-size:20px;color:var(--bone)">${M.caf} mg</b></span></div>
      </div>
      ${X.vessel.map(f => { try { return f(); } catch (err) { console.error(err); return ''; } }).join('')}
      ${r ? `<div class="win blood banner"><div><span class="pulse"></span><b style="font-family:var(--sc);font-size:20px">${r.kind === 'bender' ? 'Bender' : 'Session'} underway</b><div class="dim small">${clock(t - r.start)} · ${runSummary(r) || 'nothing logged yet'}</div></div><button class="red" data-act="openrun" data-id="${r.id}">Enter</button></div>`
        : `<div class="win banner"><div><b style="font-family:var(--sc);font-size:20px">Going out? Staying in?</b><div class="dim small">Start a session to keep a night or a bender together.</div></div><button data-act="startrun">Begin a session</button></div>`}
      <div class="win">
        <div class="wtitle"><h2>Daily rites</h2><span class="pix" style="font-size:22px;color:var(--gold)">${doneN}/4${doneN === 4 ? ' · +' + D.ALL_RITES_XP + ' bonus' : ''}</span></div>
        <div class="rites">${rites}</div>
      </div>
    </div>
  </section>
  ${weekCard()}
  <section class="win sec">
    <div class="wtitle"><h2>Make your mark</h2><span class="dim small">Pick several, log them together</span></div>
    <div class="tiles">${D.ORDER.map(c => `<button class="tile" data-act="add" data-c="${c}" style="--c:${D.CAT[c].col}">${icon(c)}<span>${D.CAT[c].n}</span></button>`).join('')}<button class="tile" data-act="startrun" style="--c:var(--blood2)">${icon('flame')}<span>Session</span></button></div>
  </section>
  <section class="win sec">
    <div class="wtitle"><h2>Today</h2><span class="dim small">${plural(today.length, 'mark')}</span></div>
    ${today.length ? `<ul class="log">${logItems(today.slice().sort((a, b) => b.t - a.t))}</ul>` : `<p class="empty">An empty page. Even “nothing happened” is worth a mind check-in.</p>`}
  </section>
  <footer class="f">Degen is a private diary, kept only on this device. It is not medical advice. Emergencies: call <b>112</b>. Drug info and testing in the Netherlands: <a href="https://www.drugsinfo.nl" target="_blank" rel="noopener">drugsinfo.nl</a> or the Drugs Infolijn, 0900-1995. Gambling help: <a href="https://www.loketkansspel.nl" target="_blank" rel="noopener">loketkansspel.nl</a>.</footer>`;
}

function weekCard() {
  const t = sod(now()) + DAY, w = E().filter(e => e.t >= t - 7 * DAY), p = E().filter(e => e.t >= t - 14 * DAY && e.t < t - 7 * DAY);
  if (!w.length && !p.length) return '';
  const f = (l, c, fn) => l.filter(e => e.c === c).reduce((a, e) => a + (fn ? fn(e) : 1), 0);
  const md = l => { const m = l.filter(e => e.c === 'mind'); return m.length ? m.reduce((a, e) => a + e.mood, 0) / m.length : null; };
  const rows = [['Trainings', f(w, 'gym'), f(p, 'gym'), 1], ['Std drinks', f(w, 'alc', e => e.std || 0), f(p, 'alc', e => e.std || 0), -1], ['Weed hits', f(w, 'weed', e => e.std || 0), f(p, 'weed', e => e.std || 0), -1], ['Other doses', f(w, 'drug'), f(p, 'drug'), -1], ['Good meals', w.filter(e => e.c === 'food' && e.q === 'clean').length, p.filter(e => e.c === 'food' && e.q === 'clean').length, 1], ['Average mood', md(w), md(p), 1]].filter(r => r[1] || r[2]);
  return `<section class="win sec"><div class="wtitle"><h2>The last seven days</h2><span class="dim small">vs the seven before</span></div><div class="wk">${rows.map(([n, a, b, good]) => { const d = (a ?? 0) - (b ?? 0), ok = d * good > 0, bad = d * good < 0; return `<div><span>${n}</span><b class="pix">${a == null ? '–' : num(a)}</b><em class="pix" style="color:${ok ? '#b8c784' : bad ? 'var(--blood2)' : 'var(--dim)'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${b == null ? '–' : num(Math.abs(d))}</em></div>`; }).join('')}</div></section>`;
}

function logItems(list, opts = {}) {
  return list.map(e => {
    const [a, b] = describe(e);
    const extra = e.c === 'mind' ? `${(e.tags || []).map(x => `<span class="tag">${esc(x)}</span>`).join('')}${e.note ? `<div class="sub">${esc(e.note)}</div>` : ''}`
      : e.note ? `<div class="sub">${esc(e.note)}</div>` : '';
    return `<li style="--c:${D.CAT[e.c]?.col || 'var(--dim)'}">${icon(e.c)}<time>${hm(e.t)}</time><div class="tap" data-act="edit" data-id="${esc(e.id)}" role="button" tabindex="0"><span>${esc(a)}</span>${b ? `<div class="sub">${e.c === 'bet' || e.c === 'gym' ? b : esc(b)}</div>` : ''}${extra}</div><button class="x" data-act="del" data-id="${esc(e.id)}" aria-label="Remove ${esc(a)}">✕</button></li>`;
  }).join('');
}

/* ---------- Anatomy ---------- */
function vBody() {
  const t = now();
  let keys, title, srcList = [];
  if (U.bodyK === 'today' || U.bodyK === 'week') {
    const from = U.bodyK === 'today' ? sod(t) : sod(t) - 6 * DAY;
    const es = E().filter(e => e.t >= from);
    keys = keysOf(es); title = U.bodyK === 'today' ? 'Today, in the flesh' : 'The last seven days';
    srcList = keys.map(k => [k, es.filter(e => fxKey(e) === k).length]);
  } else { keys = [U.bodyK]; title = D.FX[U.bodyK]?.n || ''; }
  const map = regionMap(keys);
  const fx = [];
  keys.forEach(k => (D.FX[k]?.fx || []).forEach(([r, s, txt]) => fx.push({ k, r, s, txt })));
  const regs = Object.keys(D.REG).filter(r => fx.some(f => f.r === r) && (!U.region || U.region === r));
  const groups = [['Vices', ['alcohol', 'weed', 'edible', 'nicotine', 'mdma', 'cocaine', 'speed', 'ketamine', 'lsd', 'shrooms', '2cb', 'ghb', 'nitrous', 'benzos', 'gamble']], ['Body & life', ['strength', 'cardio', 'food_clean', 'food_junk', 'water', 'caffeine', 'sugar', 'sleep', 'sex', 'solo']]];
  return `
  <section class="hero">
    <div class="win">
      <div class="wtitle"><h1>${esc(title)}</h1>${U.region ? `<button class="sm" data-act="region" data-r="">Show all organs</button>` : ''}</div>
      <div class="figwrap" data-act="figtap">${plate('body', map, { labels: true, sel: U.region })}</div>
    </div>
    <div class="grid" style="align-content:start">
      <div class="win">
        <label>See the body through</label>
        <div class="chips"><button class="chip" data-act="bodyk" data-k="today" aria-pressed="${U.bodyK === 'today'}">Today</button><button class="chip" data-act="bodyk" data-k="week" aria-pressed="${U.bodyK === 'week'}">Last 7 days</button></div>
        ${groups.map(([g, ks]) => `<label class="sec">${g}</label><div class="chips">${ks.map(k => `<button class="chip" data-act="bodyk" data-k="${k}" aria-pressed="${U.bodyK === k}">${esc(D.FX[k].n)}</button>`).join('')}</div>`).join('')}
      </div>
      ${srcList.length ? `<div class="win"><h3>What went in</h3><div class="chips sec">${srcList.map(([k, n]) => `<button class="chip" data-act="bodyk" data-k="${k}">${esc(D.FX[k].n)} <span class="pix" style="font-size:20px;color:var(--gold)">×${n}</span></button>`).join('')}</div></div>` : ''}
    </div>
  </section>
  <section class="win sec">
    <div class="wtitle"><h2>${U.region ? esc(D.REG[U.region]) : 'Organ by organ'}</h2><span class="dim small">General information, not medical advice</span></div>
    ${regs.length ? `<div class="grid g2" style="align-items:start">${regs.map(r => { const fr = fx.filter(f => f.r === r), up = fr.filter(f => f.s > 0).length, dn = fr.filter(f => f.s < 0).length; return `<details class="organ" ${U.region || keys.length === 1 ? 'open' : ''}><summary>${D.REG[r]}<span>${[up && up + ' upside' + (up > 1 ? 's' : ''), dn && dn + ' cost' + (dn > 1 ? 's' : ''), fr.length - up - dn && (fr.length - up - dn) + ' note' + (fr.length - up - dn > 1 ? 's' : '')].filter(Boolean).join(' · ')}</span></summary>${fr.map(f => `<div class="warn" style="margin-bottom:6px;border-left-color:${f.s > 0 ? 'var(--rot)' : f.s < 0 ? 'var(--blood2)' : 'var(--ochre)'};background:#120f0c"><b style="color:${f.s > 0 ? '#b8c784' : f.s < 0 ? '#ff7a6b' : 'var(--gold)'}">${f.s > 0 ? 'Upside' : f.s < 0 ? 'Cost' : 'Note'}${keys.length > 1 ? ' · ' + esc(D.FX[f.k].n) : ''}</b><br>${esc(f.txt)}</div>`).join('')}</details>`; }).join('')}</div>`
      : `<p class="empty">${keys.length ? 'Nothing touches this organ here.' : 'Nothing logged in this window. Pick a substance or activity above to see what it does.'}</p>`}
  </section>`;
}

/* ---------- Chronicle ---------- */
function vChron() {
  const t = now(), cat = U.chron;
  let es = E().filter(e => cat === 'all' || e.c === cat);
  const cnt = d => es.filter(e => e.t > t - d * DAY).length;
  const last = es.reduce((m, e) => Math.max(m, e.t), 0);
  const ds = last ? Math.floor((sod(t) - sod(last)) / DAY) : null;
  const weeks = 20;
  const firstDay = sod(t) - ((new Date(t).getDay() + 6) % 7) * DAY - (weeks - 1) * 7 * DAY;
  const perDay = {};
  es.forEach(e => { const k = sod(e.t); perDay[k] = (perDay[k] || 0) + 1; });
  const maxD = Math.max(1, ...Object.values(perDay));
  const cells = Array.from({ length: weeks * 7 }, (_, i) => { const d = firstDay + i * DAY; const v = perDay[d] || 0; const l = v ? Math.min(4, Math.ceil(v / maxD * 4)) : 0; return d > t ? '<i style="visibility:hidden"></i>' : `<i class="${l ? 'l' + l : ''} ${d === sod(t) ? 'today' : ''}" title="${esc(new Date(d).toLocaleDateString())}: ${v}"></i>`; }).join('');
  const byName = {};
  es.forEach(e => { const n = e.c === 'mind' ? 'Mind check-in' : e.c === 'food' ? e.n : e.c === 'gym' ? (D.GYM.kinds.find(x => x[0] === e.kind) || [, 'Training'])[1] : e.c === 'love' ? (e.kind === 'solo' ? 'Solo' : 'Sex') : e.c === 'sleep' ? 'Sleep' : e.n; const k = (cat === 'all' ? D.CAT[e.c].n + ': ' : '') + n; byName[k] = byName[k] || { n: 0, c: e.c }; byName[k].n++; });
  const ranks = Object.entries(byName).sort((a, b) => b[1].n - a[1].n).slice(0, 10);
  const maxR = ranks[0]?.[1].n || 1;
  const q = U.q.trim().toLowerCase();
  const listed = es.filter(e => !q || JSON.stringify([describe(e), e.note, e.tags]).toLowerCase().includes(q)).sort((a, b) => b.t - a.t);
  const from = sod(t) - (U.chronN - 1) * DAY;
  const shown = q ? listed : listed.filter(e => e.t >= from);
  const days = {};
  shown.forEach(e => { const k = sod(e.t); (days[k] = days[k] || []).push(e); });
  const runs = st.runs.slice().sort((a, b) => b.start - a.start);
  return `
  <section class="win">
    <div class="wtitle"><h1>The chronicle</h1><span class="dim small">${plural(E().length, 'mark')} in total</span></div>
    <div class="scrollx" role="toolbar" aria-label="Category">${['all', ...D.ORDER].map(c => `<button class="chip" data-act="chron" data-c="${c}" aria-pressed="${cat === c}">${c === 'all' ? 'Everything' : esc(D.CAT[c].n)}</button>`).join('')}</div>
    <div class="figs sec">
      <div class="stat red"><b>${cnt(7)}</b><span>times in 7 days</span></div>
      <div class="stat"><b>${cnt(30)}</b><span>in 30 days</span></div>
      <div class="stat"><b>${cnt(365)}</b><span>in a year</span></div>
      <div class="stat gld"><b>${ds == null ? '–' : ds}</b><span>${ds === 1 ? 'day' : 'days'} since last</span></div>
      <div class="stat"><b>${num(cnt(30) / 30 * 7)}</b><span>per week, 30-day average</span></div>
    </div>
    <label class="sec">Last ${weeks} weeks, Monday on top</label>
    <div class="heat">${cells}</div>
  </section>
  ${cat === 'all' ? chronExtras() : ''}
  ${ranks.length ? `<section class="win sec"><h2>Most often</h2><div class="rank sec">${ranks.map(([n, v]) => `<div><span class="b" style="--c:${D.CAT[v.c].col}"><i style="width:${v.n / maxR * 100}%"></i><span>${esc(n)}</span></span><em>${v.n}×</em></div>`).join('')}</div></section>` : ''}
  ${runs.length && (cat === 'all') ? `<section class="win sec"><h2>Sessions and benders</h2><ul class="log sec">${runs.slice(0, 12).map(r => `<li style="--c:var(--blood2)">${icon('flame')}<time>${esc(new Date(r.start).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))}</time><div><span>${r.kind === 'bender' ? 'Bender' : 'Session'}${r.end ? '' : ' (underway)'}${r.setting ? ' · ' + esc(r.setting) : ''}</span><div class="sub">${durw((r.end || t) - r.start)} · ${esc(runSummary(r) || 'nothing logged')}${r.rating != null ? ` · rated ${r.rating}/10` : ''}</div></div><button class="sm" data-act="openrun" data-id="${r.id}">Open</button></li>`).join('')}</ul></section>` : ''}
  <section class="win sec" id="chronList">
    <div class="wtitle"><h2>The record</h2><input id="cq" value="${esc(U.q)}" placeholder="Search the record" style="max-width:280px" aria-label="Search the record"></div>
    ${Object.keys(days).length ? Object.entries(days).sort((a, b) => b[0] - a[0]).map(([d, l]) => `<div class="dayh"><span>${esc(dlabel(+d))}</span><span class="pix" style="font-size:20px">${l.length}</span></div><ul class="log">${logItems(l)}</ul>`).join('') : `<p class="empty">${q ? 'Nothing matches.' : 'No marks in this stretch.'}</p>`}
    ${!q && listed.some(e => e.t < from) ? `<div class="sec"><button class="full" data-act="more">Show older</button></div>` : ''}
  </section>`;
}

function chronExtras() {
  const cc = cleanCounters(), pt = patterns();
  return `${cc.length ? `<section class="win sec"><div class="wtitle"><h2>Days without</h2><span class="dim small">now · longest</span></div><div class="clean">${cc.map(x => `<div style="--c:${D.CAT[x.c].col}"><b class="pix">${x.cur}</b><span>${esc(D.CAT[x.c].n)}</span><small>best ${x.best}</small><i style="width:${x.best ? Math.min(100, x.cur / x.best * 100) : 0}%"></i></div>`).join('')}</div></section>` : ''}
  <section class="win sec"><div class="wtitle"><h2>Patterns</h2><span class="dim small">from your own record</span></div>
  ${pt.length ? `<div class="pat">${pt.map(p => { const diff = p.a - p.b, good = diff * p.better >= 0, mx = Math.max(p.a, p.b, 1); return `<div><p>${esc(p.label)}</p><div class="pb"><span>with</span><i style="width:${p.a / mx * 100}%;background:${good ? 'var(--rot)' : 'var(--blood2)'}"></i><em class="pix">${num(p.a)}${p.unit}</em></div><div class="pb"><span>without</span><i style="width:${p.b / mx * 100}%;background:var(--edge2)"></i><em class="pix">${num(p.b)}${p.unit}</em></div></div>`; }).join('')}</div><p class="dim small">Averages over days you logged both. Patterns, not proof.</p>`
    : '<p class="empty">Check in on your mind on most days for a couple of weeks and the patterns surface here: how drinking, training, weed or gambling line up with your mood, anxiety and sleep.</p>'}</section>`;
}

const ledRO = new ResizeObserver(() => { if (U.view === 'run') { const r = st.runs.find(x => x.id === U.runOpen) || activeRun(); r && drawRunChart(r); } });
ledRO.observe(document.body);

/* ---------- Soul (level, achievements, data) ---------- */
function vSoul(xp, L) {
  const c = ctx(), sk = streaks();
  return `
  <section class="hero">
    <div class="win blood" style="text-align:center">
      <div class="pix" style="font-size:140px;line-height:.9;color:var(--gold)">${L}</div>
      <h1>${esc(titleOf(L))}</h1>
      <p class="dim">${xp} XP · ${need(L + 1) - xp} to become ${esc(titleOf(L + 1))}</p>
      <div class="xpbar" style="width:100%;height:10px;margin-top:10px"><i style="width:${Math.round((xp - need(L)) / (need(L + 1) - need(L)) * 100)}%"></i></div>
      <p class="quote sec">XP comes from keeping an honest record, the daily rites and looking after the vessel. Never from how much you take.</p>
    </div>
    <div class="win">
      <h2>Your record</h2>
      <div class="figs sec">
        <div class="stat gld"><b>${sk.cur}</b><span>day streak</span></div>
        <div class="stat"><b>${sk.best}</b><span>best streak</span></div>
        <div class="stat"><b>${c.n}</b><span>marks</span></div>
        <div class="stat grn"><b>${c.fullRiteDays}</b><span>days all rites done</span></div>
        <div class="stat"><b>${c.count('gym')}</b><span>trainings</span></div>
        <div class="stat red"><b>${c.runsDone}</b><span>sessions finished</span></div>
      </div>
      <h3 class="sec">Ranks</h3>
      <p class="dim small">${D.TITLES.map((n, i) => i + 1 <= L ? `<b style="color:var(--bone)">${esc(n)}</b>` : esc(n)).join(' · ')}</p>
    </div>
  </section>
  <section class="win sec"><div class="wtitle"><h2>Deeds</h2><span class="pix" style="font-size:22px;color:var(--gold)">${Object.keys(st.ach).length}/${D.ACH.length}</span></div>
    <div class="ach">${D.ACH.map(a => `<div class="${st.ach[a.id] ? 'got' : ''}"><b>${esc(a.n)}</b><span>${esc(a.d)}${st.ach[a.id] ? `<br>${esc(new Date(st.ach[a.id]).toLocaleDateString())}` : ''}</span></div>`).join('')}</div></section>
  <section class="win sec"><div class="wtitle"><h2>The plates</h2><button class="sm ghost" data-act="platepeek">See every pose</button></div>
    <p class="dim small">Which anatomical print shows your body, per screen. The pose changes with what hurts. Prints from the Wellcome Collection, public domain.</p>
    ${PLATE_MODES.map(([m, n]) => `<h3 class="sec">${n}</h3><div class="plpick">${Plates.list.map(x => `<button class="${plateOf(m) === x.k ? 'on' : ''}" data-act="platepick" data-m="${m}" data-s="${x.k}" aria-pressed="${plateOf(m) === x.k}"><img src="${Plates.STYLES[x.k].poses.stand.img}" alt="" loading="lazy"><b>${esc(x.n)}</b></button>`).join('')}</div>`).join('')}
  </section>
  <section class="win sec"><h2>Your data</h2>
    <p class="dim small">Everything lives on this device only. Copy it to move it to another phone or keep a backup.</p>
    <div class="row"><button data-act="export">Copy backup</button><button data-act="csv">Copy as spreadsheet (CSV)</button><button data-act="import">Restore from backup</button><button class="ghost" data-act="wipe" style="margin-left:auto">Erase everything</button></div>
  </section>`;
}

/* ---------- plate settings ---------- */
X.acts.platepick = b => { st.plates = Object.assign({}, st.plates, { [b.dataset.m]: b.dataset.s }); persist(); render(); toast(`${PLATE_MODES.find(x => x[0] === b.dataset.m)[1]}: ${Plates.STYLES[b.dataset.s].n}`); };
X.acts.platepeek = (b) => {
  const k = b.dataset.s || plateOf('vessel'), S = Plates.STYLES[k];
  const demo = { stand: { heart: 1, lungs: 1, gut: 1, brain: 1 }, head: { brain: -3, eyes: -2, mouth: -1 }, gut: { liver: -3, stomach: -2, gut: -1, kidneys: -1 }, ruin: { brain: -3, eyes: -2, mouth: -1, lungs: -2, heart: -2, liver: -3, stomach: -2, gut: -2, kidneys: -2, skin: -1 }, iron: { chest: 2, arms: 2, shoulders: 1, legs: 1, core: 1, heart: 1 } };
  const why = { stand: 'A calm day', head: 'When the head takes the worst of it', gut: 'When the organs pay', ruin: 'When everything is hurt at once', iron: 'After a strong day of training' };
  sheet(`<div class="wtitle"><h2>${esc(S.n)}</h2><button class="sm" data-act="close">Close</button></div>
    <div class="plpick sm">${Plates.list.map(x => `<button class="${x.k === k ? 'on' : ''}" data-act="platepeek" data-s="${x.k}"><b>${esc(x.n)}</b></button>`).join('')}</div>
    <p class="dim small">${esc(S.d)}. The pose is chosen from which parts are hurt.</p>
    ${Object.keys(Plates.POSES).map(ps => `<h3 class="sec">${esc(why[ps])}</h3>${S.poses[ps] ? Plates.svg(k, demo[ps], { pose: ps, labels: true }) : `<p class="dim small">No print for this yet; the standing figure is used.</p>`}`).join('')}`);
};

/* ---------- Sessions ---------- */
function runEntries(r) { return E().filter(e => e.run === r.id).sort((a, b) => a.t - b.t); }
function runTotals(r) {
  const es = runEntries(r), sum = (c, f) => es.filter(e => e.c === c).reduce((a, e) => a + f(e), 0);
  const drugs = {};
  es.filter(e => e.c === 'drug').forEach(e => { const k = e.n + '|' + e.u; drugs[k] = (drugs[k] || 0) + (+e.amt || 0); });
  return { es, alc: sum('alc', e => e.std || 0), weed: sum('weed', e => e.std || 0), mg: sum('weed', e => e.mg || 0), nic: es.filter(e => e.c === 'nic').length, drugs, bet: sum('bet', e => e.ret - e.stake), bets: es.filter(e => e.c === 'bet').length, water: sum('bev', e => e.fx === 'water' ? e.ml || 0 : 0), food: es.filter(e => e.c === 'food').length, love: es.filter(e => e.c === 'love').length, gym: es.filter(e => e.c === 'gym').length };
}
function runSummary(r) {
  const T = runTotals(r);
  return [T.alc && num(T.alc) + ' drinks', T.weed && plural(T.weed, 'hit'), T.mg && num(T.mg) + ' mg edible', ...Object.entries(T.drugs).map(([k, v]) => `${num(v)} ${k.split('|')[1]} ${k.split('|')[0]}`), T.nic && T.nic + ' nicotine', T.bets && `${T.bet >= 0 ? '+' : ''}${eur(T.bet)} gambling`].filter(Boolean).join(' · ');
}
function vRun(r) {
  const live = !r.end, T = runTotals(r), len = (r.end || now()) - r.start, hrs = Math.max(len / 3600000, .25);
  const last = T.es.filter(e => e.c === 'mind').slice(-1)[0];
  const lastW = T.es.filter(e => e.c === 'bev' && e.fx === 'water').slice(-1)[0];
  const sinceW = now() - (lastW ? lastW.t : r.start);
  const names = new Set(T.es.filter(e => e.c === 'drug').map(e => (e.k || e.n || '').toLowerCase()));
  const W = [];
  if (live) {
    if (r.intent) W.push(`Your word for tonight: <b>${esc(r.intent)}</b>`);
    if (T.alc > 0 && sinceW > 75 * 60000) W.push(`<b>The well is dry.</b> No water for ${durw(sinceW)}.`);
    if (last && last.anx >= 7) W.push(`<b>Anxiety is high.</b> Somewhere quieter, water, a friend close. If a dose is still coming up, wait before taking more.`);
    if (T.alc >= 2 && ['ghb', 'benzos', 'ketamine'].some(d => names.has(d))) W.push(`<b>Alcohol with downers</b> (GHB, benzos, ketamine) slows breathing. Go slow and do not be alone.`);
    if (T.alc >= 1 && names.has('cocaine')) W.push(`<b>Cocaine with alcohol</b> forms a compound that is extra hard on the heart.`);
    if (names.has('mdma')) W.push(`<b>MDMA:</b> about 250 ml of water an hour when dancing, breaks to cool down, wait 2 hours before any redose.`);
    if (T.mg) W.push(`<b>Edibles</b> can take up to 2 hours. Wait it out before more.`);
    if (T.bets >= 3 && T.bet < 0) W.push(`<b>Down ${eur(-T.bet)} tonight.</b> The next bet does not owe you anything.`);
  }
  const figs = [
    [T.alc, 'std drinks · ' + num(T.alc / hrs) + '/h', 'alc'], [T.weed, 'hits' + (T.mg ? ` + ${num(T.mg)} mg` : ''), 'weed'],
    ...Object.entries(T.drugs).map(([k, v]) => [v, `${k.split('|')[1]} ${k.split('|')[0]}`, 'drug']),
    [T.nic, 'nicotine', 'nic'], [T.bets ? T.bet : 0, 'gambling', 'bet', 1], [T.water / 1000, 'L water', 'bev'], [T.food, 'meals', 'food']
  ].filter(f => f[0] || f[2] === 'bev');
  return `
  <div class="row" style="margin-bottom:10px"><button class="sm ghost" data-act="nav" data-v="${live ? 'vessel' : 'chron'}">← Back</button></div>
  <section class="hero">
    <div class="win ${live ? 'blood' : ''}">
      <div class="row between dim small"><span>${live ? '<span class="pulse"></span>' : ''}${r.kind === 'bender' ? 'Bender' : 'Session'} · ${esc(dlabel(r.start))} ${hm(r.start)}${r.end ? ' to ' + hm(r.end) : ''}</span><span>${esc([r.setting, r.with].filter(Boolean).join(' · '))}</span></div>
      <div class="clock" id="clock">${clock(len)}</div>
      <div class="figs sec">${figs.map(f => `<div class="stat"><b style="color:${D.CAT[f[2]].col}">${f[3] ? (f[0] >= 0 ? '+' : '') + eur(f[0]) : num(f[0])}</b><span>${esc(f[1])}</span></div>`).join('')}</div>
      ${live ? `<div class="row sec"><button class="red" data-act="add" style="flex:1">${icon('plus')} Log to this session</button><button data-act="add" data-c="mind">Check in</button></div>` : ''}
    </div>
    <div class="win">
      <div class="row dim small" style="gap:14px"><span><b style="color:var(--bone)">━</b> Mood</span><span><b style="color:var(--blood2)">━</b> Anxiety</span><span><b style="color:var(--water)">┅</b> Clarity</span><span>Ticks: what went in</span></div>
      <svg id="chart" role="img" aria-label="Mood, anxiety and clarity through the session"></svg>
    </div>
  </section>
  ${W.length ? `<div class="grid sec" style="gap:6px">${W.map(w => `<div class="warn">${w}</div>`).join('')}</div>` : ''}
  ${!live ? `<section class="win sec"><h2>Aftermath</h2><div class="figs sec">
      <div class="stat"><b>${durw(len)}</b><span>length</span></div>
      <div class="stat grn"><b>${Math.max(0, ...T.es.filter(e => e.c === 'mind').map(e => e.mood)) || '–'}</b><span>peak mood</span></div>
      <div class="stat gld"><b>${r.rating ?? '–'}</b><span>how it went, /10</span></div>
      <div class="stat red"><b>${r.after ? r.after.hang : '–'}</b><span>hangover / comedown, /10</span></div></div>
      ${r.intent ? `<p><span class="dim">Your word:</span> ${esc(r.intent)}${r.kept != null ? ` · <b>${r.kept ? 'kept' : 'broken'}</b>` : ''}</p>` : ''}
      ${r.endNote ? `<p><span class="dim">At the end:</span> ${esc(r.endNote)}</p>` : ''}
      ${r.after ? `<p><span class="dim">Morning after:</span> mood ${r.after.mood}/10${r.after.note ? ', ' + esc(r.after.note) : ''}</p>` : ''}</section>` : ''}
  <section class="win sec"><div class="wtitle"><h2>What happened</h2><span class="dim small">${plural(T.es.length, 'mark')}</span></div>
    ${T.es.length ? `<ul class="log">${logItems(T.es.slice().reverse())}</ul>` : '<p class="empty">Nothing yet.</p>'}</section>
  <div class="row sec">
    ${live ? `<button class="red" data-act="endrun" data-id="${r.id}">End the ${r.kind}</button>` : `<button data-act="after" data-id="${r.id}">${r.after ? 'Edit' : 'Add'} morning-after</button>`}
    <button class="ghost" data-act="copyrun" data-id="${r.id}">Copy as text</button>
    <button class="ghost" data-act="delrun" data-id="${r.id}" style="margin-left:auto">Delete</button>
  </div>`;
}
function drawRunChart(r) {
  const svg = $('chart'); if (!svg) return;
  const W = svg.clientWidth || 500, H = 240, L = 26, R = 10, T = 10, B = 40;
  const t0 = r.start, t1 = Math.max(r.end || now(), t0 + 30 * 60000);
  const x = t => L + (t - t0) / (t1 - t0) * (W - L - R), y = v => T + (10 - v) / 9 * (H - T - B);
  const es = runEntries(r), c = es.filter(e => e.c === 'mind');
  const line = (k, col, dash, w) => c.length ? `<polyline points="${c.map(p => x(p.t).toFixed(1) + ',' + y(p[k]).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>` + c.map(p => `<rect x="${x(p.t) - 3}" y="${y(p[k]) - 3}" width="6" height="6" fill="${col}"/>`).join('') : '';
  const grid = [1, 5, 10].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#3a3128"/><text x="${L - 6}" y="${y(v) + 4}" fill="#958a74" font-size="13" text-anchor="end" font-family="VT323,monospace">${v}</text>`).join('');
  const steps = Math.max(2, Math.min(6, Math.floor((W - L - R) / 90)));
  const multi = t1 - t0 > 20 * 3600000;
  const ticks = Array.from({ length: steps + 1 }, (_, i) => t0 + (t1 - t0) * i / steps).map((t, i) => `<text x="${x(t)}" y="${H - 4}" fill="#958a74" font-size="15" font-family="VT323,monospace" text-anchor="${i === 0 ? 'start' : i === steps ? 'end' : 'middle'}">${multi ? esc(new Date(t).toLocaleDateString(undefined, { weekday: 'short' })) + ' ' : ''}${hm(t)}</text>`).join('');
  const doses = es.filter(e => e.c !== 'mind').map(e => `<line x1="${x(e.t)}" x2="${x(e.t)}" y1="${H - B + 6}" y2="${H - B + 18}" stroke="${D.CAT[e.c].col}" stroke-width="3"><title>${esc(plainTitle(e))} ${hm(e.t)}</title></line>`).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = grid + doses + line('clar', '#6f9fb3', 1, 2) + line('anx', '#d24a3c', 0, 2) + line('mood', '#d9ceb4', 0, 3) + ticks + (c.length ? '' : `<text x="${W / 2}" y="${H / 2 - 10}" fill="#958a74" text-anchor="middle" font-size="15" font-family="Spectral,serif">Check in to draw your mind</text>`);
}

/* ---------- Sheets ---------- */
function sheet(html, onOpen) { $('sheet').innerHTML = `<button class="x" data-act="close">Close</button>` + html; $('ov').classList.add('on'); onOpen && onOpen(); }
function closeSheet() { $('ov').classList.remove('on'); SH = null; }
$('ov').addEventListener('click', e => { if (e.target === $('ov')) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const rng = (id, n, v) => `<div class="slider"><span>${n}</span><input type="range" id="${id}" min="1" max="10" value="${v}"><output id="${id}O">${v}</output></div>`;
document.addEventListener('input', e => { if (e.target.type === 'range' && $(e.target.id + 'O')) $(e.target.id + 'O').textContent = e.target.value; if (e.target.id === 'cq') { U.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('cq'); n.focus(); n.setSelectionRange(pos, pos); } if (SH && e.target.closest('#aBody')) betNet(); });
const chipSel = (id, opts, cur, extra = '') => `<div class="chips" id="${id}">${opts.map(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; return `<button type="button" class="chip" data-act="pick" data-g="${id}" data-v="${esc(v)}" aria-pressed="${v === cur}" ${extra}>${esc(n)}</button>`; }).join('')}</div>`;
const picked = id => $(id)?.querySelector('[aria-pressed=true]')?.dataset.v ?? null;

/* The log sheet: pick from any category, everything goes into one basket, then log it all together */
let SH = null;
function openAdd(c) {
  SH = SH || { cat: c || 'alc', basket: [], t: null, gym: 'strength', love: 'sex' };
  if (c) SH.cat = c;
  sheet(`<h2>Make your mark</h2>
    <div class="scrollx sec" id="aCats" role="toolbar" aria-label="Category">${D.ORDER.map(k => `<button class="chip" data-act="acat" data-c="${k}" aria-pressed="${SH.cat === k}" style="display:flex;gap:6px;align-items:center">${icon(k)}<span>${D.CAT[k].n}</span></button>`).join('')}</div>
    <div id="aBody" class="sec"></div>
    <div class="win sec" id="basket" style="position:sticky;bottom:-20px;padding:12px"></div>`, () => { drawCat(); drawBasket(); });
}
function drawBasket() {
  const b = SH.basket, n = b.reduce((a, i) => a + i.q, 0), r = activeRun();
  $('basket').innerHTML = `<div class="row between"><b style="font-family:var(--sc);font-size:19px">The basket ${n ? `<span class="pix" style="color:var(--gold);font-size:22px">${n}</span>` : ''}</b>
    <details ${SH.t ? 'open' : ''}><summary>${SH.t ? 'At ' + esc(new Date(SH.t).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })) : 'Now · change time'}</summary><input type="datetime-local" id="aT" value="${localDT(SH.t || now())}" aria-label="Time"></details></div>
    ${n ? `<div class="chips" style="margin:8px 0">${b.map((i, k) => `<button class="chip" data-act="unbasket" data-i="${k}" aria-label="Remove ${esc(plainTitle(i.e))}">${esc(plainTitle(i.e))}${i.q > 1 ? ` ×${i.q}` : ''} ✕</button>`).join('')}</div>` : '<p class="dim small" style="margin:6px 0">Tap anything above to add it. Mix as much as you like: a beer, a joint, a kebab and how you feel, all in one go.</p>'}
    <button class="red full" data-act="commit" ${n ? '' : 'disabled style="opacity:.5"'}>Log ${n ? (n === 1 ? 'it' : `all ${n}`) : ''}${r ? ' to the session' : ''}</button>`;
  const ti = $('aT'); if (ti) ti.onchange = () => { SH.t = fromDT(ti.value); drawBasket(); };
}
function toBasket(e, merge) {
  const sig = JSON.stringify(e);
  const ex = merge && SH.basket.find(i => i.sig === sig);
  if (ex) ex.q++; else SH.basket.push({ e, q: 1, sig });
  vib(); drawBasket();
  const bk = $('basket'); bk.style.borderColor = 'var(--blood2)'; setTimeout(() => bk && (bk.style.borderColor = ''), 250);
}
function commit() {
  const t0 = Math.min(SH.t || now(), now()), g = uid(), r = activeRun();
  const made = [];
  SH.basket.forEach(i => { for (let k = 0; k < i.q; k++) made.push(Object.assign({}, i.e, { id: uid() + k, t: t0 + made.length, g }, r && t0 >= r.start ? { run: r.id } : {})); });
  st.entries.push(...made); persist();
  X.onCommit.forEach(f => { try { f(made); } catch (err) { console.error(err); } });
  const xp = made.reduce((a, e) => a + (D.XP[e.c] || 0), 0);
  closeSheet(); render(); floatXP(xp);
  toast(`Marked ${made.length === 1 ? plainTitle(made[0]) : made.length + ' things'}`, () => { st.entries = st.entries.filter(e => e.g !== g); persist(); render(); });
}
function drawCat() {
  const c = SH.cat, b = $('aBody');
  document.querySelectorAll('#aCats [data-c]').forEach(x => { x.setAttribute('aria-pressed', x.dataset.c === c); if (x.dataset.c === c) try { x.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} });
  const tiles = (list, col) => `<div class="ptiles">${list.map((p, i) => `<button data-act="preset" data-i="${i}" style="--c:${col}">${esc(p.n)}<small>${esc(p.d)}</small></button>`).join('')}</div>`;
  const cost = `<div class="sec" style="max-width:220px"><label for="aCost">Price each, optional</label><input id="aCost" type="number" inputmode="decimal" min="0" step="any" placeholder="€"></div>`;
  let h = '';
  if (X.cats[c]) h = X.cats[c].form();
  else if (c === 'alc') h = tiles(D.PRE.alc, D.CAT.alc.col) + `<div class="row sec"><input id="aN" placeholder="Something else" style="flex:2"><input id="aStd" type="number" inputmode="decimal" step="any" placeholder="std drinks" style="flex:1" aria-label="Standard drinks"><button data-act="custom">Add</button></div><p class="dim small">1 standard drink = 10 g alcohol.</p>` + cost;
  else if (c === 'weed') h = tiles(D.PRE.weed.filter(p => !p.ask), D.CAT.weed.col) + `<div class="row sec"><label for="aMg" style="margin:0">Edible</label><input id="aMg" type="number" inputmode="decimal" value="10" style="width:90px" aria-label="mg THC"><span class="dim">mg THC</span><button data-act="edible">Add edible</button></div><p class="dim small">Edibles take 30 to 120 minutes. Wait before more.</p>` + cost;
  else if (c === 'nic') h = tiles(D.PRE.nic, D.CAT.nic.col) + cost;
  else if (c === 'bev') h = tiles(D.PRE.bev, D.CAT.bev.col) + `<div class="row sec"><input id="aN" placeholder="Something else" style="flex:2"><input id="aMl" type="number" inputmode="numeric" placeholder="ml" style="flex:1" aria-label="Millilitres"><button data-act="custom">Add</button></div>`;
  else if (c === 'drug') {
    const recent = [...new Map(E().filter(e => e.c === 'drug').sort((a, b) => b.t - a.t).map(e => [e.n + '|' + e.amt + '|' + e.u, e])).values()].slice(0, 6);
    h = `${recent.length ? `<label>Again</label><div class="ptiles" style="margin-bottom:12px">${recent.map((e, i) => `<button data-act="again" data-i="${i}" style="--c:${D.CAT.drug.col}">${esc(e.n)}<small>${esc(num(e.amt) + ' ' + e.u)}</small></button>`).join('')}</div>` : ''}
      <label>Substance</label>${chipSel('aDrug', D.DRUGS.map(d => [d[0], d[1]]), null)}
      <div class="grid sec" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:8px">
        <div><label for="aN">Or name it</label><input id="aN" placeholder="Name"></div>
        <div><label for="aAmt">Amount</label><input id="aAmt" type="number" inputmode="decimal" step="any" min="0" placeholder="1"></div>
        <div><label for="aU">Unit</label><select id="aU">${D.UNITS.map(u => `<option>${u}</option>`).join('')}</select></div></div>
      ${cost}<div class="sec"><button class="full" data-act="drugadd">Add to basket</button></div>`;
    SH._recent = recent;
  }
  else if (c === 'bet') h = `<label>Game</label>${chipSel('aGame', D.GAMES, D.GAMES[0])}
      <div class="grid sec" style="grid-template-columns:1fr 1fr;gap:8px"><div><label for="aStake">Staked €</label><input id="aStake" type="number" inputmode="decimal" step="any" min="0" placeholder="10"></div><div><label for="aRet">Came back €</label><input id="aRet" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></div></div>
      <div class="row sec"><button class="chip" data-act="betq" data-v="0">Lost it</button><button class="chip" data-act="betq" data-v="1">Even</button><button class="chip" data-act="betq" data-v="2">Doubled</button><span id="aNet" class="pix" style="font-size:26px;margin-left:auto"></span></div>
      <div class="sec"><input id="aNote" placeholder="Note: the match, the odds, the feeling"></div>
      <div class="sec"><button class="full" data-act="betadd">Add to basket</button></div>`;
  else if (c === 'gym') {
    const k = SH.gym;
    h = `${chipSel('aKind', D.GYM.kinds, k)}`;
    if (k === 'strength') h += `<label class="sec">Exercises</label><div class="sets" id="aSets"></div><datalist id="lifts">${[...new Set([...E().filter(e => e.c === 'gym').flatMap(e => (e.sets || []).map(s => s.x)), ...D.GYM.lifts])].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <div class="row sec"><button class="sm" data-act="setrow">+ Exercise</button><button class="sm ghost" data-act="lastgym">Same as last time</button></div>`;
    else h += `<label class="sec">What</label>${chipSel('aAct', k === 'cardio' ? D.GYM.cardio : k === 'sport' ? D.GYM.sports : k === 'walk' ? ['Walk', 'Hike'] : ['Stretching', 'Yoga', 'Mobility'], null)}`;
    h += `<div class="grid sec" style="grid-template-columns:1fr 1fr;gap:8px"><div><label for="aMin">Minutes</label><input id="aMin" type="number" inputmode="numeric" placeholder="60"></div>${k === 'cardio' || k === 'walk' ? `<div><label for="aKm">Distance km</label><input id="aKm" type="number" inputmode="decimal" step="any"></div>` : '<div></div>'}</div>
      <div class="sec">${rng('aInt', 'Intensity', 6)}</div><div class="sec"><button class="full" data-act="gymadd">Add to basket</button></div>`;
  }
  else if (c === 'food') {
    const hr = new Date(SH.t || now()).getHours();
    const meal = hr < 5 ? 'Late-night munchies' : hr < 11 ? 'Breakfast' : hr < 15 ? 'Lunch' : hr < 17 ? 'Snack' : hr < 22 ? 'Dinner' : 'Late-night munchies';
    const recent = [...new Set(E().filter(e => e.c === 'food').sort((a, b) => b.t - a.t).map(e => e.n))].slice(0, 8);
    h = `${chipSel('aMeal', D.MEALS, meal)}
      <div class="sec"><label for="aN">What did you eat</label><input id="aN" list="foods" placeholder="Chicken and rice, a kebab…"><datalist id="foods">${[...new Set([...recent, ...D.FOODS])].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
      ${recent.length ? `<div class="chips sec">${recent.map(x => `<button class="chip" data-act="fillfood" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
      <label class="sec">How good was it for you</label>${chipSel('aQ', [['clean', 'Good fuel'], ['ok', 'Okay'], ['junk', 'Junk']], 'ok')}
      <div class="grid sec" style="grid-template-columns:1fr 1fr;gap:8px"><div><label for="aProt">Protein g, optional</label><input id="aProt" type="number" inputmode="numeric"></div><div><label for="aKcal">kcal, optional</label><input id="aKcal" type="number" inputmode="numeric"></div></div>
      <div class="sec"><button class="full" data-act="foodadd">Add to basket</button></div>`;
  }
  else if (c === 'sleep') h = `<div class="grid" style="grid-template-columns:1fr 1fr;gap:8px"><div><label for="aH">Hours slept</label><input id="aH" type="number" inputmode="decimal" step="0.25" value="7.5"></div><div></div></div>
      <div class="sec">${rng('aSq', 'Quality', 6)}</div><p class="dim small">Log it when you wake: the time is when the night ended.</p><div class="sec"><button class="full" data-act="sleepadd">Add to basket</button></div>`;
  else if (c === 'love') {
    const k = SH.love;
    h = `${chipSel('aLove', D.LOVE.kinds, k)}
      ${k === 'sex' ? `<label class="sec">With</label>${chipSel('aWho', D.LOVE.who, null)}<label class="sec">Protection</label>${chipSel('aProtc', D.LOVE.prot, null)}` : ''}
      <div class="sec">${rng('aRate', 'How it was', 7)}</div>
      <div class="sec"><input id="aNote" placeholder="A private note, optional"></div>
      <div class="sec"><button class="full" data-act="loveadd">Add to basket</button></div>`;
  }
  else if (c === 'mind') h = `${rng('mMood', 'Mood', 6)}${rng('mEn', 'Energy', 5)}${rng('mAnx', 'Anxiety', 3)}${rng('mClar', 'Clarity', 7)}
      <div class="chips sec" id="mTags">${D.TAGS.map(x => `<button class="chip" data-act="tag" data-v="${esc(x)}" aria-pressed="false">${esc(x)}</button>`).join('')}</div>
      <div class="sec"><textarea id="aNote" placeholder="What is going on in there"></textarea></div><div class="sec"><button class="full" data-act="mindadd">Add to basket</button></div>`;
  b.innerHTML = h;
  if (X.cats[c] && X.cats[c].bind) X.cats[c].bind(b);
  if (c === 'gym' && SH.gym === 'strength') setRow();
  betNet();
}
function setRow(v = {}) {
  const box = $('aSets'); if (!box) return;
  const d = document.createElement('div'); d.className = 'set';
  d.innerHTML = `<input list="lifts" placeholder="Exercise" value="${esc(v.x || '')}" aria-label="Exercise"><input type="number" inputmode="numeric" placeholder="sets" value="${v.s || ''}" aria-label="Sets"><input type="number" inputmode="numeric" placeholder="reps" value="${v.r || ''}" aria-label="Reps"><input type="number" inputmode="decimal" step="any" placeholder="kg" value="${v.kg || ''}" aria-label="Kilograms"><button class="x" data-act="rmset" aria-label="Remove exercise">✕</button>`;
  box.appendChild(d);
}
function betNet() { const n = $('aNet'); if (!n) return; const s = +$('aStake').value || 0, r = +$('aRet').value || 0; const v = r - s; n.textContent = s || r ? (v >= 0 ? '+' : '') + eur(v) : ''; n.style.color = v >= 0 ? '#b8c784' : 'var(--blood2)'; }
const costV = () => { const v = +($('aCost')?.value || 0); return v > 0 ? v : undefined; };

/* ---------- actions (one delegated handler) ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  switch (a) {
    case 'nav': go(b.dataset.v); break;
    case 'soul': go('soul'); break;
    case 'add': openAdd(b.dataset.c); break;
    case 'acat': SH.cat = b.dataset.c; drawCat(); break;
    case 'pick': { const g = $(b.dataset.g); g.querySelectorAll('[data-act=pick]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (b.dataset.g === 'aKind') { SH.gym = b.dataset.v; drawCat(); } if (b.dataset.g === 'aLove') { SH.love = b.dataset.v; drawCat(); } if (b.dataset.g === 'aDrug') { const d = D.DRUGS.find(x => x[0] === b.dataset.v); $('aN').value = ''; $('aU').value = d[2]; } break; }
    case 'preset': {
      const c = SH.cat, p = (c === 'weed' ? D.PRE.weed.filter(x => !x.ask) : D.PRE[c])[+b.dataset.i];
      if (c === 'bev') toBasket({ c, n: p.n, ml: p.ml, caf: p.caf, fx: p.fx, sugar: p.sugar }, 1);
      else toBasket({ c, n: p.n, std: p.std, u: p.u, cost: costV() }, 1);
      break;
    }
    case 'custom': { const n = $('aN').value.trim(); if (!n) { $('aN').focus(); break; } if (SH.cat === 'bev') toBasket({ c: 'bev', n, ml: +$('aMl').value || 250 }, 1); else toBasket({ c: 'alc', n, std: +$('aStd').value || 1, u: 'glass', cost: costV() }, 1); break; }
    case 'edible': toBasket({ c: 'weed', n: 'Edible', std: 0, mg: +$('aMg').value || 10, u: 'mg THC', cost: costV() }, 1); break;
    case 'again': { const r = SH._recent[+b.dataset.i]; toBasket({ c: 'drug', n: r.n, k: r.k, amt: r.amt, u: r.u, cost: costV() }, 1); break; }
    case 'drugadd': { const k = picked('aDrug'); const typed = $('aN').value.trim(); const d = D.DRUGS.find(x => typed ? x[1].toLowerCase() === typed.toLowerCase() : x[0] === k); const n = typed || d?.[1]; if (!n) { $('aN').focus(); toast('Pick or name a substance'); break; } toBasket({ c: 'drug', n, k: d ? d[0] : null, amt: +$('aAmt').value || 1, u: $('aU').value, cost: costV() }, 1); break; }
    case 'betq': { const s = +$('aStake').value || 0; if (!s) { $('aStake').focus(); break; } $('aRet').value = s * +b.dataset.v; betNet(); break; }
    case 'betadd': { const s = +$('aStake').value; if (!(s > 0)) { $('aStake').focus(); toast('How much went in?'); break; } toBasket({ c: 'bet', n: picked('aGame') || 'Bet', stake: s, ret: +$('aRet').value || 0, note: $('aNote').value.trim() || undefined }); $('aStake').value = ''; $('aRet').value = ''; $('aNote').value = ''; betNet(); break; }
    case 'setrow': setRow(); break;
    case 'rmset': b.closest('.set').remove(); break;
    case 'lastgym': { const l = E().filter(x => x.c === 'gym' && x.kind === 'strength' && x.sets?.length).sort((x, y) => y.t - x.t)[0]; if (!l) { toast('No strength training logged yet'); break; } $('aSets').innerHTML = ''; l.sets.forEach(s => setRow(s)); if (l.min) $('aMin').value = l.min; break; }
    case 'gymadd': {
      const k = SH.gym, sets = [...document.querySelectorAll('#aSets .set')].map(r => { const i = r.querySelectorAll('input'); return { x: i[0].value.trim(), s: +i[1].value || 0, r: +i[2].value || 0, kg: +i[3].value || 0 }; }).filter(s => s.x);
      const n = k === 'strength' ? sets.map(s => s.x).slice(0, 3).join(', ') : picked('aAct') || '';
      toBasket({ c: 'gym', kind: k, n, sets: k === 'strength' ? sets : undefined, min: +$('aMin').value || undefined, km: +($('aKm')?.value || 0) || undefined, int: +$('aInt').value });
      break;
    }
    case 'fillfood': $('aN').value = b.dataset.v; break;
    case 'foodadd': { const n = $('aN').value.trim(); if (!n) { $('aN').focus(); toast('What was it?'); break; } toBasket({ c: 'food', meal: picked('aMeal'), n, q: picked('aQ') || 'ok', prot: +$('aProt').value || undefined, kcal: +$('aKcal').value || undefined }); $('aN').value = ''; break; }
    case 'sleepadd': toBasket({ c: 'sleep', h: +$('aH').value || 0, q: +$('aSq').value }); break;
    case 'loveadd': toBasket({ c: 'love', kind: SH.love, who: SH.love === 'sex' ? picked('aWho') || undefined : undefined, prot: SH.love === 'sex' ? picked('aProtc') || undefined : undefined, rate: +$('aRate').value, note: $('aNote').value.trim() || undefined }); break;
    case 'tag': b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); break;
    case 'mindadd': toBasket({ c: 'mind', mood: +$('mMood').value, energy: +$('mEn').value, anx: +$('mAnx').value, clar: +$('mClar').value, tags: [...document.querySelectorAll('#mTags [aria-pressed=true]')].map(x => x.dataset.v), note: $('aNote').value.trim() }); break;
    case 'unbasket': SH.basket.splice(+b.dataset.i, 1); drawBasket(); break;
    case 'commit': if (SH.basket.length) commit(); break;
    case 'close': closeSheet(); break;
    case 'del': { const x = st.entries.find(y => y.id === id); if (!x) break; if ($('ov').classList.contains('on') && !SH) closeSheet(); st.entries = st.entries.filter(y => y.id !== id); persist(); render(); toast(`Struck out ${plainTitle(x)}`, () => { st.entries.push(x); persist(); render(); }); break; }
    case 'figtap': { const r = e.target.closest('[data-r]'); if (!r) break; if (U.view === 'vessel') go('body', { bodyK: 'today', region: r.dataset.r }); else { U.region = U.region === r.dataset.r ? null : r.dataset.r; render(); } break; }
    case 'region': U.region = b.dataset.r || null; render(); break;
    case 'bodyk': U.bodyK = b.dataset.k; U.region = null; render(); break;
    case 'chron': U.chron = b.dataset.c; U.chronN = 30; render(); break;
    case 'more': U.chronN += 60; render(); break;
    case 'bodywhy': { const M = meters(); sheet(`<h2>How the body meter is figured</h2><div class="rank sec">${M.parts.map(p => `<div><span>${esc(p[0])}</span><em style="color:${p[1] > 0 ? '#b8c784' : p[1] < 0 ? 'var(--blood2)' : 'var(--dim)'}">${p[1] > 0 && p[0] !== 'Base' ? '+' : ''}${p[1]}</em></div>`).join('')}</div><p class="dim small sec">A rough game gauge from your own log, between 5 and 100. Not a health measurement.</p>`); break; }
    case 'startrun': startRunSheet(); break;
    case 'openrun': go('run', { runOpen: id }); break;
    case 'endrun': endRunSheet(st.runs.find(r => r.id === id)); break;
    case 'after': afterSheet(st.runs.find(r => r.id === id)); break;
    case 'copyrun': { const r = st.runs.find(x => x.id === id); copy(runText(r)); break; }
    case 'delrun': { const r = st.runs.find(x => x.id === id); sheet(`<h2>Delete this ${r.kind}?</h2><p class="dim">The marks in it stay in your chronicle. Only the session around them goes.</p><div class="row sec"><button class="red" data-act="delrunyes" data-id="${r.id}">Delete</button><button data-act="close">Keep it</button></div>`); break; }
    case 'delrunyes': { st.runs = st.runs.filter(r => r.id !== id); st.entries.forEach(x => { if (x.run === id) delete x.run; }); persist(); closeSheet(); go('chron'); break; }
    case 'export': copy(JSON.stringify(st)); break;
    case 'import': sheet(`<h2>Restore from backup</h2><p class="dim small">Paste a backup copied from Degen. It replaces what is on this device.</p><textarea id="imp" style="min-height:160px"></textarea><div class="row sec"><button class="red" data-act="importyes">Restore</button><button data-act="close">Cancel</button></div>`); break;
    case 'importyes': { try { const d = JSON.parse($('imp').value); if (!Array.isArray(d.entries)) throw 0; st = Object.assign({ entries: [], runs: [], ach: {}, lvlSeen: 1 }, d); persist(); closeSheet(); render(); toast('Restored'); } catch (err) { toast('That is not a Degen backup'); } break; }
    case 'wipe': sheet(`<h2>Erase everything?</h2><p class="dim">Every mark, session and deed on this device. There is no undo. Copy a backup first if you might want it back.</p><div class="row sec"><button class="red" data-act="wipeyes">Erase</button><button data-act="close">Keep it</button></div>`); break;
    case 'wipeyes': st = { entries: [], runs: [], ach: {}, lvlSeen: 1 }; persist(); closeSheet(); go('vessel'); break;
    case 'lvlclose': $('lvl').classList.remove('on'); break;
    default: if (X.acts[a]) X.acts[a](b, e);
  }
});
$('soul').onclick = () => go('soul');

function startRunSheet() {
  if (activeRun()) { go('run', { runOpen: activeRun().id }); return; }
  sheet(`<h2>Begin a session</h2>
    <label class="sec">What kind</label>${chipSel('rKind', [['session', 'Session, one night'], ['bender', 'Bender, days']], 'session')}
    <div class="grid sec" style="grid-template-columns:1fr 1fr;gap:8px"><div><label for="rSet">Where</label><input id="rSet" placeholder="Home, club, festival"></div><div><label for="rWith">With who</label><input id="rWith" placeholder="Alone, friends"></div></div>
    <div class="sec"><label for="rInt">Your word for tonight</label><input id="rInt" placeholder="Max 5 drinks, home by 3, no coke"></div>
    <label class="sec">How you go in</label>${rng('rMood', 'Mood', 6)}${rng('rAnx', 'Anxiety', 3)}
    <details class="sec"><summary>Started earlier?</summary><input type="datetime-local" id="rT" value="${localDT(now())}" aria-label="Start time"></details>
    <div class="sec"><button class="red full" id="rGo">Begin</button></div>`, () => {
    $('rGo').onclick = () => {
      const t = Math.min(fromDT($('rT').value) || now(), now());
      const r = { id: uid(), kind: picked('rKind') || 'session', start: t, end: null, setting: $('rSet').value.trim(), with: $('rWith').value.trim(), intent: $('rInt').value.trim() };
      st.runs.push(r);
      st.entries.push({ id: uid(), t, c: 'mind', run: r.id, mood: +$('rMood').value, anx: +$('rAnx').value, energy: 6, clar: 9, tags: [], note: 'Going in' });
      persist(); closeSheet(); go('run', { runOpen: r.id }); floatXP(D.XP.mind);
    };
  });
}
function endRunSheet(r) {
  sheet(`<h2>End the ${r.kind}</h2>
    <div class="sec"><label for="eT">Ended at</label><input type="datetime-local" id="eT" value="${localDT(now())}"></div>
    <div class="sec">${rng('eR', 'How it went', r.rating ?? 7)}</div>
    ${r.intent ? `<label class="sec">Did you keep your word: “${esc(r.intent)}”?</label>${chipSel('eK', [['1', 'Kept it'], ['0', 'Broke it']], null)}` : ''}
    <div class="sec"><label for="eN">Anything to remember</label><textarea id="eN" placeholder="Best moment, what you would change"></textarea></div>
    <div class="sec"><button class="red full" id="eGo">End and record</button></div>`, () => {
    $('eGo').onclick = () => { const k = picked('eK'); r.end = Math.max(r.start + 60000, Math.min(fromDT($('eT').value) || now(), now())); r.rating = +$('eR').value; r.kept = k == null ? null : k === '1'; r.endNote = $('eN').value.trim(); persist(); closeSheet(); render(); floatXP(20); toast('Recorded. Ask yourself tomorrow how it really was.'); };
  });
}
function afterSheet(r) {
  const a = r.after || { mood: 5, hang: 3, note: '' };
  sheet(`<h2>The morning after</h2><p class="dim small">${esc(dlabel(r.start))} · ${esc(runSummary(r) || r.kind)}</p>
    <div class="sec">${rng('fM', 'Mood', a.mood)}${rng('fH', 'Hangover', a.hang)}</div>
    <div class="sec"><label for="fN">Body and head</label><textarea id="fN">${esc(a.note)}</textarea></div>
    <div class="sec"><button class="red full" id="fGo">Save</button></div>`, () => {
    $('fGo').onclick = () => { const first = !r.after; r.after = { t: now(), mood: +$('fM').value, hang: +$('fH').value, note: $('fN').value.trim() }; persist(); closeSheet(); render(); if (first) floatXP(15); };
  });
}
function runText(r) {
  const T = runTotals(r);
  return [`${r.kind === 'bender' ? 'Bender' : 'Session'} ${dlabel(r.start)} ${hm(r.start)}–${r.end ? hm(r.end) : 'now'} (${durw((r.end || now()) - r.start)})`, [r.setting, r.with].filter(Boolean).join(', '), runSummary(r),
    ...T.es.map(e => `${hm(e.t)} ${describe(e)[0]}${e.c === 'mind' && e.note ? ' (' + e.note + ')' : ''}`), r.rating != null ? `Rated ${r.rating}/10` : '', r.after ? `Morning after: mood ${r.after.mood}, hangover ${r.after.hang}` : ''].filter(Boolean).join('\n');
}
async function copy(txt) { try { await navigator.clipboard.writeText(txt); toast('Copied'); } catch (e) { sheet(`<h2>Copy this</h2><p class="dim small">Copying is blocked here. Select all and copy by hand.</p><textarea style="min-height:200px" readonly>${esc(txt)}</textarea>`); } }

/* edit an entry, or log it again */
const EDITABLE = [['n', 'Name', 'text'], ['std', 'Amount (std / hits)', 'num'], ['mg', 'mg THC', 'num'], ['amt', 'Amount', 'num'], ['u', 'Unit', 'text'], ['cost', 'Price €', 'num'], ['stake', 'Staked €', 'num'], ['ret', 'Came back €', 'num'], ['ml', 'ml', 'num'], ['caf', 'Caffeine mg', 'num'], ['h', 'Hours', 'num'], ['q', 'Quality', 'num'], ['min', 'Minutes', 'num'], ['km', 'km', 'num'], ['kcal', 'kcal', 'num'], ['prot', 'Protein g', 'num'], ['mood', 'Mood', 'num'], ['energy', 'Energy', 'num'], ['anx', 'Anxiety', 'num'], ['clar', 'Clarity', 'num'], ['rate', 'Rating', 'num']];
function editSheet(e) {
  const fields = EDITABLE.filter(([k]) => e[k] != null && !(k === 'q' && typeof e.q !== 'number'));
  sheet(`<h2>${esc(plainTitle(e))}</h2><p class="dim small">${esc(D.CAT[e.c]?.n || e.c)} · ${esc(dlabel(e.t))} ${hm(e.t)}</p>
    <div class="grid sec" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
      <div style="grid-column:1/-1"><label for="edT">When</label><input type="datetime-local" id="edT" value="${localDT(e.t)}"></div>
      ${fields.map(([k, n, t]) => `<div><label for="ed_${k}">${n}</label><input id="ed_${k}" ${t === 'num' ? 'type="number" inputmode="decimal" step="any"' : ''} value="${esc(e[k])}"></div>`).join('')}
      <div style="grid-column:1/-1"><label for="edN">Note</label><textarea id="edN">${esc(e.note || '')}</textarea></div>
    </div>
    <div class="row sec"><button class="red" data-act="edsave" data-id="${esc(e.id)}">Save</button><button data-act="redo" data-id="${esc(e.id)}">Log again now</button><button class="ghost" data-act="del" data-id="${esc(e.id)}" style="margin-left:auto">Strike out</button></div>`);
}
X.acts.csv = () => { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`; copy(['When,Category,What,Details,Note', ...E().slice().sort((a, b) => a.t - b.t).map(e => [new Date(e.t).toLocaleString(), D.CAT[e.c]?.n || e.c, plainTitle(e), describe(e)[1].replace(/<[^>]+>/g, ''), e.note].map(q).join(','))].join('\n')); };
X.acts.edit = b => { const e = st.entries.find(x => x.id === b.dataset.id); if (e) editSheet(e); };
X.acts.edsave = b => {
  const e = st.entries.find(x => x.id === b.dataset.id); if (!e) return;
  const t = fromDT($('edT').value); if (t) e.t = Math.min(t, now());
  EDITABLE.forEach(([k, , ty]) => { const i = $('ed_' + k); if (i) e[k] = ty === 'num' ? (i.value === '' ? undefined : +i.value) : i.value.trim(); });
  const n = $('edN').value.trim(); if (n) e.note = n; else delete e.note;
  persist(); closeSheet(); render(); toast('Amended');
};
X.acts.redo = b => {
  const e = st.entries.find(x => x.id === b.dataset.id); if (!e) return;
  const r = activeRun(), c = Object.assign({}, e, { id: uid(), t: now(), g: uid() }); delete c.run; if (r) c.run = r.id;
  st.entries.push(c); persist(); closeSheet(); render(); floatXP(D.XP[c.c] || 0); vib();
  toast(`Marked ${plainTitle(c)} again`, () => { st.entries = st.entries.filter(x => x.id !== c.id); persist(); render(); });
};

/* patterns: compare days */
function dayStats() {
  const days = {};
  E().forEach(e => { const k = sod(e.t); (days[k] = days[k] || []).push(e); });
  return Object.entries(days).map(([k, es]) => {
    const m = es.filter(e => e.c === 'mind');
    return { d: +k, es, mood: m.length ? m.reduce((a, e) => a + e.mood, 0) / m.length : null, anx: m.length ? m.reduce((a, e) => a + e.anx, 0) / m.length : null,
      sleep: es.filter(e => e.c === 'sleep').reduce((a, e) => a + e.h, 0) || null, alc: es.some(e => e.c === 'alc'), weed: es.some(e => e.c === 'weed'), drug: es.some(e => e.c === 'drug'), gym: es.some(e => e.c === 'gym'), bet: es.some(e => e.c === 'bet'), junk: es.some(e => e.c === 'food' && e.q === 'junk') };
  });
}
function patterns() {
  const ds = dayStats(), by = {}; ds.forEach(d => by[d.d] = d);
  const avg = (arr, k) => { const v = arr.map(d => d && d[k]).filter(x => x != null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const next = d => by[d.d + DAY];
  const out = [];
  const cmp = (label, yes, no, k, unit, better) => { const a = avg(yes, k), b = avg(no, k); if (a != null && b != null) out.push({ label, a, b, unit, better }); };
  cmp('Mood on days you drink', ds.filter(d => d.alc), ds.filter(d => !d.alc), 'mood', '', 1);
  cmp('Mood the day after drinking', ds.filter(d => d.alc).map(next), ds.filter(d => !d.alc).map(next), 'mood', '', 1);
  cmp('Mood the day after other substances', ds.filter(d => d.drug).map(next), ds.filter(d => !d.drug).map(next), 'mood', '', 1);
  cmp('Anxiety the day after other substances', ds.filter(d => d.drug).map(next), ds.filter(d => !d.drug).map(next), 'anx', '', -1);
  cmp('Mood on days you train', ds.filter(d => d.gym), ds.filter(d => !d.gym), 'mood', '', 1);
  cmp('Sleep after drinking (hours)', ds.filter(d => d.alc).map(next), ds.filter(d => !d.alc).map(next), 'sleep', ' h', 1);
  cmp('Mood on days with weed', ds.filter(d => d.weed), ds.filter(d => !d.weed), 'mood', '', 1);
  cmp('Mood on days you gamble', ds.filter(d => d.bet), ds.filter(d => !d.bet), 'mood', '', 1);
  return out;
}
function cleanCounters() {
  return ['alc', 'weed', 'drug', 'nic', 'bet'].filter(c => E().some(e => e.c === c)).map(c => {
    const days = [...new Set(E().filter(e => e.c === c).map(e => sod(e.t)))].sort((a, b) => a - b);
    let best = 0; days.forEach((d, i) => { if (i) best = Math.max(best, Math.round((d - days[i - 1]) / DAY) - 1); });
    const cur = Math.round((sod(now()) - days[days.length - 1]) / DAY);
    return { c, cur, best: Math.max(best, cur) };
  });
}

/* feedback: toast, xp, level-ups, deeds */
let tT = null, tU = null;
function toast(msg, undo) { $('toastT').textContent = msg; tU = undo || null; $('toastU').classList.toggle('hide', !undo); $('toast').classList.add('on'); clearTimeout(tT); tT = setTimeout(() => $('toast').classList.remove('on'), 4500); }
$('toastU').onclick = () => { $('toast').classList.remove('on'); if (tU) { const f = tU; tU = null; f(); } };
function floatXP(n) { if (!n) return; const d = document.createElement('div'); d.className = 'xpf'; d.textContent = `+${n} XP`; document.body.appendChild(d); setTimeout(() => d.remove(), 1400); }
function checkProgress(L) {
  const c = ctx(); let changed = false;
  D.ACH.forEach(a => { if (!st.ach[a.id] && a.t(c)) { st.ach[a.id] = now(); changed = true; setTimeout(() => toast(`Deed done: ${a.n}`), 900); } });
  if (L > (st.lvlSeen || 1)) { st.lvlSeen = L; changed = true; $('lvlN').textContent = L; $('lvlT').textContent = titleOf(L); $('lvl').classList.add('on'); }
  if (changed) persist();
}

/* live clock on the session screen */
setInterval(() => { if (U.view === 'run') { const r = st.runs.find(x => x.id === U.runOpen); if (r && !r.end && $('clock')) { $('clock').textContent = clock(now() - r.start); drawRunChart(r); } } }, 30000);

addEventListener('claude:export', ev => ev.detail.setRows('#chronList', E().slice().sort((a, b) => b.t - a.t).map(e => ({ When: new Date(e.t).toLocaleString(), Kind: D.CAT[e.c]?.n || e.c, What: plainTitle(e), Details: describe(e)[1].replace(/<[^>]+>/g, ''), Note: e.note || '' }))));

/* public API for extension files */
window.DG = { get st() { return st; }, set st(v) { st = v; }, E, U, D, X, $, esc, uid, pad, now, DAY, hm, sod, dkey, dlabel, num, eur, localDT, fromDT, icon, durw, plural, vib,
  plate, plateOf, persist, render, go, toast, floatXP, sheet, closeSheet, chipSel, picked, rng, toBasket, describe, plainTitle, fxKey, regionMap, keysOf, dayEntries, activeRun, lastOf, daysSince, openAdd, copy };
X.migrate.forEach(f => { try { f(st); } catch (err) { console.error(err); } });

const boot = d => { if (d && d.view) Object.assign(U, d); render(); if (!st.seenIntro && !E().length) intro(); };
function intro() {
  sheet(`<h1>Degen</h1><p class="quote">A private record of what you put into the vessel, and what it gives back.</p>
    <ul class="dim" style="padding-left:20px"><li>Tap <b style="color:var(--bone)">+</b> to mark anything: drinks, weed, other substances, bets, training, food, sleep, intimacy, your mind. Mix as many as you like and log them together.</li>
    <li>Begin a <b style="color:var(--bone)">session</b> for a night out or a bender, and see it unfold.</li>
    <li>The <b style="color:var(--bone)">figure</b> shows what today did to your organs.</li>
    <li>Keep the daily rites and your streak to rise in rank. XP never comes from taking more.</li></ul>
    <p class="dim small">Everything stays on this device. Nothing is sent anywhere. Not medical advice; in an emergency call 112.</p>
    <button class="red full sec" data-act="introok">Enter</button>`);
}
X.acts.introok = () => { st.seenIntro = 1; persist(); closeSheet(); };
window.claude?.hot?.snapshot?.(() => ({ view: U.view, chron: U.chron, bodyK: U.bodyK, runOpen: U.runOpen }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

/* offline app on GitHub Pages */
if ('serviceWorker' in navigator && /github\.io$|^localhost$|^127\./.test(location.hostname)) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
}
