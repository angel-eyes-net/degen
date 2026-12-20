/* Degen: Iron. The gym tab: live training, routines, records, muscles, volume and bodyweight.
   Plugs into app.js through window.EXT and uses window.DG at call time. */
(() => {
const X = window.EXT = window.EXT || { views: {}, acts: {}, cats: {}, desc: {}, fx: {}, vessel: [], onCommit: [], migrate: [] };

/* ---------- reference data (added to D.GYM, nothing in data.js changes) ---------- */
const MORE = ['Incline bench press', 'Dumbbell press', 'Chin-ups', 'Seated row', 'Face pull', 'Shrugs', 'Arnold press', 'Cable fly', 'Hammer curl', 'Skull crusher', 'Hip thrust', 'Bulgarian split squat', 'Leg curl', 'Leg extension', 'Calf raise', 'Hanging leg raise', 'Crunches', 'Russian twist'];
const MUS = {
  'Bench press': ['chest', 'arms', 'shoulders'], 'Incline bench press': ['chest', 'shoulders', 'arms'], 'Dumbbell press': ['chest', 'arms', 'shoulders'],
  'Push-ups': ['chest', 'arms', 'shoulders'], 'Dips': ['chest', 'arms', 'shoulders'], 'Cable fly': ['chest'],
  'Overhead press': ['shoulders', 'arms', 'core'], 'Arnold press': ['shoulders', 'arms'], 'Lateral raise': ['shoulders'], 'Face pull': ['shoulders', 'back'],
  'Pull-ups': ['back', 'arms'], 'Chin-ups': ['back', 'arms'], 'Barbell row': ['back', 'arms'], 'Lat pulldown': ['back', 'arms'], 'Seated row': ['back', 'arms'], 'Shrugs': ['back', 'shoulders'],
  'Deadlift': ['back', 'legs', 'core'], 'Romanian deadlift': ['legs', 'back'],
  'Bicep curl': ['arms'], 'Hammer curl': ['arms'], 'Tricep pushdown': ['arms'], 'Skull crusher': ['arms'],
  'Squat': ['legs', 'core'], 'Leg press': ['legs'], 'Lunges': ['legs'], 'Bulgarian split squat': ['legs'], 'Hip thrust': ['legs'], 'Leg curl': ['legs'], 'Leg extension': ['legs'], 'Calf raise': ['legs'],
  'Plank': ['core'], 'Hanging leg raise': ['core'], 'Crunches': ['core'], 'Russian twist': ['core'],
};
const GROUPS = [['chest', 'Chest'], ['shoulders', 'Shoulders'], ['arms', 'Arms'], ['back', 'Back'], ['core', 'Core'], ['legs', 'Legs']];
const GUESS = [[/bench|chest|fly|push-?up|dip|pec/i, ['chest', 'arms']], [/curl(?!.*leg)|tricep|bicep|skull|extension(?!.*leg)|arm/i, ['arms']], [/press|raise|delt|shoulder/i, ['shoulders', 'arms']],
  [/row|pull|chin|lat|back|shrug/i, ['back', 'arms']], [/squat|leg|lunge|calf|glute|hip|thrust|step/i, ['legs']], [/plank|crunch|ab|core|twist|sit-?up/i, ['core']], [/deadlift/i, ['back', 'legs']]];
const DEF_ROUTINES = [
  { id: 'chtri', n: 'Chest & Triceps', ex: ['Bench press', 'Incline bench press', 'Cable fly', 'Dips', 'Tricep pushdown', 'Skull crusher'] },
  { id: 'bkbi', n: 'Back & Biceps', ex: ['Pull-ups', 'Barbell row', 'Lat pulldown', 'Seated row', 'Bicep curl', 'Hammer curl'] },
  { id: 'shab', n: 'Shoulders & Abs', ex: ['Overhead press', 'Lateral raise', 'Face pull', 'Shrugs', 'Hanging leg raise', 'Plank'] },
  { id: 'lg', n: 'Legs', ex: ['Squat', 'Romanian deadlift', 'Leg press', 'Leg curl', 'Leg extension', 'Calf raise'] },
];
const OLD_DEF = { push: 'Push', pull: 'Pull', legs: 'Legs', full: 'Full body' };
const QUOTES = ['The flesh is weak. Make it less so.', 'Iron does not lie.', 'Every rep is a debt paid to the body.', 'Heavy is the vessel that bears its own weight.', 'Pain is the toll at the forge gate.', 'Rest is where the flesh rebuilds.'];
if (window.D && D.GYM) { D.GYM.moreLifts = MORE; D.GYM.muscles = MUS; D.GYM.groups = GROUPS; }

/* ---------- small helpers ---------- */
const St = () => DG.st;
const esc = s => DG.esc(s);
const norm = x => String(x || '').trim().toLowerCase();
const num = n => Math.round(n * 10) / 10;
const kg = n => `${num(n)} kg`;
const tons = n => n >= 10000 ? `${num(n / 1000)} t` : `${Math.round(n).toLocaleString()} kg`;
const e1 = (w, r) => (w > 0 && r > 0) ? (r === 1 ? w : w * (1 + r / 30)) : 0;
const pad = n => String(n).padStart(2, '0');
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s % 3600 / 60)) : Math.floor(s / 60)) + ':' + pad(s % 60); };
const ago = t => { if (!t) return 'never'; const d = Math.round((DG.sod(DG.now()) - DG.sod(t)) / DG.DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };
const musOf = x => { const k = Object.keys(MUS).find(n => norm(n) === norm(x)); if (k) return MUS[k]; const g = GUESS.find(([re]) => re.test(x)); return g ? g[1] : []; };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

const goal = () => Math.max(1, Math.min(7, +St().gymGoal || 3));
const routines = () => {
  const s = St(), fresh = () => DEF_ROUTINES.map(r => ({ ...r, ex: r.ex.slice() }));
  if (!Array.isArray(s.routines)) { s.routines = fresh(); s.routinesV = 2; }
  else if ((s.routinesV || 1) < 2) { /* swap the old built-in Push/Pull/Legs/Full body for the four-day split; keep the user's own */
    const own = s.routines.filter(r => OLD_DEF[r.id] !== r.n); s.routines = fresh().concat(own); s.routinesV = 2; }
  return s.routines;
};
const bwLog = () => { const s = St(); if (!Array.isArray(s.bw)) s.bw = []; return s.bw; };
const restDur = () => Math.max(15, Math.min(600, +St().gymRest || 90));

const gymE = () => DG.E().filter(e => e.c === 'gym');
const strE = () => gymE().filter(e => e.kind === 'strength');
const counts = e => e.kind !== 'walk'; // walks don't count toward the weekly goal
/* every logged set, one per row: live trainings keep the detail in e.log, basket entries expand s sets */
function setsOf(e) {
  if (Array.isArray(e.log) && e.log.length) return e.log;
  const out = [];
  (e.sets || []).forEach(s => { const n = Math.max(1, Math.min(30, +s.s || 1)); for (let i = 0; i < n; i++) out.push({ x: s.x, r: +s.r || 0, kg: +s.kg || 0 }); });
  return out;
}
const volOf = e => setsOf(e).reduce((a, s) => a + (+s.r || 0) * (+s.kg || 0), 0);

/* weeks start on Monday */
const wk = t => { const d = new Date(DG.sod(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const prevWk = w => { const d = new Date(w); d.setDate(d.getDate() - 7); return d.getTime(); };
function weekDays() { const m = {}; gymE().filter(counts).forEach(e => { const w = wk(e.t); (m[w] = m[w] || new Set()).add(DG.sod(e.t)); }); return m; }
function weekStreak() {
  const m = weekDays(), g = goal(); let w = wk(DG.now()), n = 0;
  if ((m[w]?.size || 0) >= g) n++;
  w = prevWk(w);
  while ((m[w]?.size || 0) >= g) { n++; w = prevWk(w); }
  return n;
}
function bestWeekStreak(entries) {
  const g = goal(), m = {};
  entries.filter(e => e.c === 'gym' && counts(e)).forEach(e => { const w = wk(e.t); (m[w] = m[w] || new Set()).add(DG.sod(e.t)); });
  const ws = Object.keys(m).map(Number).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  ws.forEach(w => { const ok = m[w].size >= g; if (!ok) { run = 0; prev = w; return; } run = prev != null && Math.abs(prevWk(w) - prev) < 3 * 3600000 && run ? run + 1 : 1; best = Math.max(best, run); prev = w; });
  return best;
}

/* personal records */
function bests(entries) {
  const m = {};
  entries.forEach(e => setsOf(e).forEach(s => {
    const k = norm(s.x); if (!k) return;
    const b = m[k] || (m[k] = { kg: 0, e1: 0, reps: 0, n: s.x });
    if (s.kg > b.kg) b.kg = s.kg;
    const v = e1(s.kg, s.r); if (v > b.e1) b.e1 = v;
    if (!(s.kg > 0) && s.r > b.reps) b.reps = s.r;
  }));
  return m;
}
/* PRs that `sets` (flat list) set against `prior` entries. First time doing a lift is not a record. */
function prsOf(sets, prior) {
  const B = bests(prior), by = {}, out = [];
  sets.forEach(s => { const k = norm(s.x); if (k) (by[k] = by[k] || []).push(s); });
  Object.entries(by).forEach(([k, ss]) => {
    const b = B[k]; if (!b) return;
    const top = Math.max(...ss.map(s => +s.kg || 0)), te = Math.max(...ss.map(s => e1(+s.kg || 0, +s.r || 0))), tr = Math.max(...ss.map(s => (s.kg > 0 ? 0 : +s.r || 0)));
    if (top > b.kg && b.kg > 0) out.push({ x: ss[0].x, what: `${kg(top)}`, was: kg(b.kg) });
    else if (te > b.e1 + 0.05 && b.e1 > 0) out.push({ x: ss[0].x, what: `e1RM ${num(te)} kg`, was: `${num(b.e1)} kg` });
    else if (tr > b.reps && b.reps > 0 && top === 0) out.push({ x: ss[0].x, what: `${tr} reps`, was: `${b.reps}` });
  });
  return out;
}
let prCache = { k: '', n: 0, vol: 0 };
function prStats(entries) {
  const g = entries.filter(e => e.c === 'gym' && e.kind === 'strength');
  const key = entries.length + ':' + g.length + ':' + (g[g.length - 1]?.id || '');
  if (prCache.k === key) return prCache;
  const sorted = g.slice().sort((a, b) => a.t - b.t); let n = 0, vol = 0;
  sorted.forEach((e, i) => { n += prsOf(setsOf(e), sorted.slice(0, i)).length; vol += volOf(e); });
  return (prCache = { k: key, n, vol });
}

/* history per exercise */
function exHistory(x) {
  const k = norm(x);
  return strE().map(e => ({ e, ss: setsOf(e).filter(s => norm(s.x) === k) })).filter(o => o.ss.length).sort((a, b) => a.e.t - b.e.t);
}
function lastSets(x) { const h = exHistory(x); return h.length ? h[h.length - 1].ss.map(s => ({ r: +s.r || 0, kg: +s.kg || 0 })) : []; }
function knownLifts() {
  const freq = {};
  strE().forEach(e => setsOf(e).forEach(s => { const n = String(s.x || '').trim(); if (n) freq[n] = (freq[n] || 0) + 1; }));
  const seen = new Set(), out = [];
  [...Object.keys(freq).sort((a, b) => freq[b] - freq[a]), ...D.GYM.lifts, ...MORE].forEach(n => { if (!seen.has(norm(n))) { seen.add(norm(n)); out.push(n); } });
  return out;
}
function lastRoutineT(rid) { return strE().filter(e => e.routine === rid).reduce((m, e) => Math.max(m, e.t), 0); }
function nextRoutine() { const rs = routines(); if (!rs.length) return null; return rs.slice().sort((a, b) => lastRoutineT(a.id) - lastRoutineT(b.id))[0]; }
function muscleState() {
  const t = DG.now(), sets = {}, last = {};
  strE().forEach(e => setsOf(e).forEach(s => musOf(s.x).forEach((g, i) => {
    if (e.t > t - 7 * DG.DAY) sets[g] = (sets[g] || 0) + (i === 0 ? 1 : 0.5);
    last[g] = Math.max(last[g] || 0, e.t);
  })));
  return { sets, last };
}

/* ---------- live training ---------- */
let audio = null, lock = null;
function unlockAudio() { try { if (!audio && (window.AudioContext || window.webkitAudioContext)) audio = new (window.AudioContext || window.webkitAudioContext)(); audio && audio.state === 'suspended' && audio.resume(); } catch (e) {} }
function bell() {
  if (St().gymSound === false || !audio) return;
  try { [0, 0.22].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.value = 520; g.gain.setValueAtTime(0.0001, audio.currentTime + d); g.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d + 0.35); o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + 0.4); }); } catch (e) {}
}
async function wake(on) { try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); if (!on && lock) { await lock.release(); lock = null; } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && window.DG && St().liveGym) { lock = null; wake(true); } });

const live = () => St().liveGym || null;
function newEx(x) {
  const prev = lastSets(x);
  const sets = prev.length ? prev.map(p => ({ r: p.r || '', kg: p.kg || '', done: false })) : [{ r: '', kg: '', done: false }, { r: '', kg: '', done: false }, { r: '', kg: '', done: false }];
  return { x, sets };
}
function begin(rid) {
  if (live()) { DG.go('gym'); return; }
  const r = routines().find(x => x.id === rid);
  St().liveGym = { start: DG.now(), rid: r ? r.id : null, n: r ? r.n : '', ex: r ? r.ex.map(newEx) : [], rest: null };
  DG.persist(); DG.closeSheet(); unlockAudio(); wake(true); buzz(20);
  DG.go('gym');
  if (!r) setTimeout(addExSheet, 60);
}
function doneSets(L) {
  const all = []; L.ex.forEach(ex => ex.sets.forEach(s => { if (s.done) all.push({ x: ex.x, r: +s.r || 0, kg: +s.kg || 0 }); }));
  if (all.length) return all;
  L.ex.forEach(ex => ex.sets.forEach(s => { if (+s.r > 0) all.push({ x: ex.x, r: +s.r || 0, kg: +s.kg || 0 }); }));
  return all;
}
function liveTotals(L) { const d = []; L.ex.forEach(ex => ex.sets.forEach(s => s.done && d.push(s))); return { sets: d.length, vol: d.reduce((a, s) => a + (+s.r || 0) * (+s.kg || 0), 0) }; }
function aggregate(log) {
  const order = [], by = {};
  log.forEach(s => { const k = norm(s.x); if (!by[k]) { by[k] = []; order.push(k); } by[k].push(s); });
  return order.map(k => {
    const ss = by[k], f = {};
    ss.forEach(s => { f[s.r] = (f[s.r] || 0) + 1; });
    const r = +Object.keys(f).sort((a, b) => f[b] - f[a] || b - a)[0];
    return { x: ss[0].x, s: ss.length, r, kg: Math.max(...ss.map(s => s.kg)) };
  });
}
function finish(int, note) {
  const L = live(); if (!L) return;
  const log = doneSets(L);
  if (!log.length) { DG.toast('Tick off at least one set first'); return; }
  const prior = strE(), prs = prsOf(log, prior);
  const prevSame = L.rid ? prior.filter(e => e.routine === L.rid).sort((a, b) => b.t - a.t)[0] : null;
  const agg = aggregate(log), run = DG.activeRun();
  const e = { id: DG.uid(), t: L.start, g: DG.uid(), c: 'gym', kind: 'strength', n: L.n || agg.map(s => s.x).slice(0, 3).join(', '), sets: agg, log, min: Math.max(1, Math.round((DG.now() - L.start) / 60000)), int, routine: L.rid || undefined, note: note || undefined };
  if (run && e.t >= run.start) e.run = run.id;
  St().entries.push(e); St().liveGym = null; DG.persist(); wake(false);
  DG.closeSheet(); DG.go('gym');
  DG.floatXP(D.XP.gym || 0); buzz([30, 60, 30]);
  const v = volOf(e), dv = prevSame ? v - volOf(prevSame) : null;
  setTimeout(() => DG.sheet(`<p class="quote" style="margin:0 0 2px">${esc(QUOTES[Math.floor(Math.random() * QUOTES.length)])}</p><h2>Flesh hardened</h2>
    <div class="gysum sec"><div class="stat"><b>${hms(DG.now() - L.start)}</b><span>in the forge</span></div><div class="stat gld"><b>${tons(v)}</b><span>moved</span></div><div class="stat"><b>${log.length}</b><span>sets</span></div></div>
    ${dv != null ? `<p class="dim small" style="margin:6px 0 0"><b class="pix" style="font-size:22px;color:${dv >= 0 ? '#b8c784' : 'var(--blood2)'}">${dv >= 0 ? '+' : '−'}${tons(Math.abs(dv))}</b> compared with your last ${esc(L.n)}</p>` : ''}
    ${prs.length ? `<div class="gyprs sec"><h3>New records</h3>${prs.map(p => `<div><b>${esc(p.x)}</b><span class="pix">${esc(p.what)}</span><small>was ${esc(p.was)}</small></div>`).join('')}</div>` : `<p class="dim sec">No records broken this time. The iron remembers. Come back heavier.</p>`}
    <div class="gyagg sec">${agg.map(s => `<div><span>${esc(s.x)}</span><b class="pix">${s.s} × ${s.r}${s.kg ? ' @ ' + num(s.kg) + ' kg' : ''}</b></div>`).join('')}</div>
    <div class="sec"><button class="red full" data-act="close">Rise</button></div>`), 80);
}

/* ---------- view: overview ---------- */
function weekPips() {
  const w = wk(DG.now()), m = weekDays()[w] || new Set(), today = DG.sod(DG.now());
  return `<div class="gyweek" aria-label="This week">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => { const d = new Date(w); d.setDate(d.getDate() + i); const t = d.getTime(); return `<span class="${m.has(t) ? 'on' : ''} ${t === today ? 'now' : ''} ${t > today ? 'fut' : ''}"><i></i>${l}</span>`; }).join('')}</div>`;
}
function vOverview() {
  const t = DG.now(), w = wk(t), wd = weekDays(), done = wd[w]?.size || 0, g = goal(), kept = (() => { let n = 0, x = w; for (let i = 0; i < 8; i++) { if ((wd[x]?.size || 0) >= g) n++; x = prevWk(x); } return n; })();
  const thisWeek = gymE().filter(e => e.t >= w), vol = thisWeek.reduce((a, e) => a + volOf(e), 0);
  const lastT = gymE().reduce((m, e) => Math.max(m, e.t), 0), nx = nextRoutine();
  const km = thisWeek.reduce((a, e) => a + (+e.km || 0), 0), cardio = thisWeek.filter(e => e.kind !== 'strength').length;
  const rs = routines();
  const ms = muscleState(), anyStr = strE().length > 0;
  const map = {}; if (anyStr) GROUPS.forEach(([k]) => { if (k === 'back') return; const s = ms.sets[k] || 0; if (s >= 12) map[k] = 2; else if (s >= 6) map[k] = 1; else if (s > 0) map[k] = 0; });
  const B = bests(strE()), freq = {};
  strE().forEach(e => new Set(setsOf(e).map(s => norm(s.x))).forEach(k => { freq[k] = (freq[k] || 0) + 1; }));
  const recs = Object.entries(B).filter(([k, b]) => b.kg > 0 || b.reps > 0).sort((a, b) => (freq[b[0]] || 0) - (freq[a[0]] || 0));
  const showAll = DG.U.gymRecAll;
  const bw = bwLog().slice().sort((a, b) => a.t - b.t), bwl = bw[bw.length - 1];
  const bw30 = bw.filter(x => x.t <= t - 28 * DG.DAY).pop();
  const recent = gymE().sort((a, b) => b.t - a.t).slice(0, 6);
  return `
  <section class="win gyhero">
    <div class="wtitle"><h1 class="flick">The forge</h1><button class="link" data-act="gymGoal" aria-label="Weekly goal ${g}, change">Goal ${g} a week ✎</button></div>
    <div class="gyhead">
      <div class="gyring" style="--p:${Math.min(1, done / g)}"><b class="pix">${done}<small>/${g}</small></b><span>this week</span></div>
      <div class="figs">
        <div class="stat ${kept ? 'gld' : ''}"><b>${kept}<small style="font-size:.5em">/8</small></b><span>recent weeks goal met</span></div>
        <div class="stat"><b>${tons(vol)}</b><span>lifted this week</span></div>
        <div class="stat"><b style="font-size:30px">${esc(ago(lastT))}</b><span>last trained</span></div>
      </div>
    </div>
    ${weekPips()}
    ${cardio || km ? `<p class="dim small" style="margin:8px 0 0">Also this week: ${DG.plural(cardio, 'cardio, sport or walk')}${km ? ` · ${num(km)} km` : ''}</p>` : ''}
    ${done >= g ? `<p class="gyok sec">Goal met this week. The flesh is tempered. Rest well.</p>` : done ? `<p class="dim small sec">${g - done} more this week to meet your goal. No rush: rest days are part of training.</p>` : lastT && DG.now() - lastT > 5 * DG.DAY ? `<p class="dim small sec">The iron keeps. Whenever you're ready, it is waiting.</p>` : ''}
    <div class="gycta sec">
      <button class="red gybig" data-act="gymBegin">${DG.icon('gym')} Begin training${nx ? `<small>Next up: ${esc(nx.n)}</small>` : ''}</button>
      <button class="ghost" data-act="gymCardio">Log cardio, sport or a walk</button>
    </div>
  </section>

  <section class="win sec">
    <div class="wtitle"><h2>Rites of iron</h2><button class="sm ghost" data-act="gymRoutineNew">+ New routine</button></div>
    ${rs.length ? `<div class="gyroutines">${rs.map(r => { const lt = lastRoutineT(r.id); return `<div class="gyrt ${nx && nx.id === r.id ? 'next' : ''}"><button class="gyrtgo" data-act="gymStart" data-rid="${esc(r.id)}"><b>${esc(r.n)}</b><small>${r.ex.length} exercises · ${lt ? esc(ago(lt)) : 'not yet done'}</small>${nx && nx.id === r.id ? '<em>Next</em>' : ''}</button><button class="gyrted" data-act="gymRoutineEdit" data-rid="${esc(r.id)}" aria-label="Edit ${esc(r.n)}">✎</button></div>`; }).join('')}</div>` : '<p class="empty">No routines. Make one, or begin an empty training.</p>'}
  </section>

  <section class="grid g2 sec">
    <div class="win">
      <div class="wtitle"><h2>The flesh</h2><span class="dim small">last 7 days</span></div>
      ${anyStr ? `<div class="gyflesh"><div class="gyfig">${DG.plate('gym', map, { labels: true })}</div>
        <div class="gymus">${GROUPS.map(([k, n]) => { const s = ms.sets[k] || 0, l = ms.last[k]; const cls = s >= 6 ? 'up' : s > 0 ? 'mid' : 'rest'; return `<div class="${cls}"><b>${n}</b><span class="pix">${num(s)}</span><small>${l ? (s ? 'sets' : 'resting ' + Math.floor((DG.sod(t) - DG.sod(l)) / DG.DAY) + ' d') : 'not yet'}</small></div>`; }).join('')}</div></div>
        ${(() => { const idle = GROUPS.filter(([k]) => !(ms.sets[k] > 0)).map(x => x[1]); return idle.length ? `<p class="dim small sec">Resting this week: ${idle.join(', ')}.</p>` : `<p class="dim small sec">Every part of the flesh has worked this week.</p>`; })()}`
        : `<p class="empty">Train once and the figure shows which muscles you have worked this week.</p>`}
    </div>
    <div class="win">
      <div class="wtitle"><h2>Records</h2><span class="dim small">tap a lift for its history</span></div>
      ${recs.length ? `<div class="gyrecs">${(showAll ? recs : recs.slice(0, 8)).map(([k, b]) => `<button data-act="gymHist" data-x="${esc(b.n)}"><span>${esc(b.n)}</span><b class="pix">${b.kg > 0 ? kg(b.kg) : b.reps + ' reps'}</b><small>${b.e1 > 0 ? 'e1RM ' + num(b.e1) : 'bodyweight'}</small></button>`).join('')}</div>
        ${recs.length > 8 ? `<button class="link sec" data-act="gymRecAll">${showAll ? 'Show fewer' : `Show all ${recs.length}`}</button>` : ''}
        <p class="dim small sec">e1RM: estimated one-rep max, weight × (1 + reps ÷ 30).</p>` : `<p class="empty">No lifts recorded yet.</p>`}
    </div>
  </section>

  <section class="win sec">
    <div class="wtitle"><h2>Tonnage</h2><span class="dim small">volume per week · trainings above each bar</span></div>
    <svg id="gVol" class="gychart" role="img" aria-label="Weekly volume, last 12 weeks"></svg>
  </section>

  <section class="grid g2 sec">
    <div class="win">
      <div class="wtitle"><h2>Bodyweight</h2>${bwl ? `<span class="pix" style="font-size:26px">${kg(bwl.kg)}${bw30 ? ` <small style="font-size:18px;color:var(--dim)">${bwl.kg - bw30.kg >= 0 ? '+' : '−'}${num(Math.abs(bwl.kg - bw30.kg))} in 4 wk</small>` : ''}</span>` : ''}</div>
      <div class="row"><input id="gBw" type="number" inputmode="decimal" step="0.1" min="20" max="400" placeholder="${bwl ? num(bwl.kg) : 'kg'}" aria-label="Bodyweight in kg" style="flex:1;max-width:160px"><button data-act="gymBw">Weigh in</button></div>
      ${bw.length > 1 ? `<svg id="gBwC" class="gychart sm sec" role="img" aria-label="Bodyweight over time"></svg>` : `<p class="dim small sec">Weigh in once a week, same time of day, to see the line.</p>`}
      ${bw.length ? `<button class="link" data-act="gymBwUndo">Remove last weigh-in</button>` : ''}
    </div>
    <div class="win">
      <div class="wtitle"><h2>Recent trainings</h2><button class="link" data-act="nav" data-v="chron">All in the chronicle</button></div>
      ${recent.length ? `<ul class="log">${recent.map(e => { const [a, b] = DG.describe(e); const v = volOf(e); return `<li style="--c:var(--bone)">${DG.icon('gym')}<time>${esc(DG.dlabel(e.t).slice(0, 3))}</time><div><span>${esc(a)}</span><div class="sub">${[e.min && e.min + ' min', v ? tons(v) : '', e.km && e.km + ' km', e.log ? e.log.length + ' sets' : ''].filter(Boolean).join(' · ') || b}</div></div><span></span></li>`; }).join('')}</ul>` : `<p class="empty">The forge is cold. Light it.</p>`}
    </div>
  </section>`;
}

/* ---------- view: live training ---------- */
function vLive(L) {
  const T = liveTotals(L), B = bests(strE()), rd = L.rest;
  const restOn = rd && DG.now() < rd.end + 30000;
  return `
  <section class="win blood gylive">
    <div class="row between"><div><span class="pulse"></span><b style="font-family:var(--sc);font-size:20px">${esc(L.n || 'Training')} underway</b></div><button class="sm ghost" data-act="gymSound" aria-pressed="${St().gymSound !== false}">${St().gymSound === false ? 'Bell off' : 'Bell on'}</button></div>
    <div class="gyclock pix" id="gClock">${hms(DG.now() - L.start)}</div>
    <div class="row between"><span class="dim"><b class="pix" id="gSets" style="font-size:24px;color:var(--bone)">${T.sets}</b> <span id="gSetsW">set${T.sets === 1 ? '' : 's'}</span> · <b class="pix" id="gVolT" style="font-size:24px;color:var(--gold)">${tons(T.vol)}</b></span><span class="dim small">Rest ${hms(restDur() * 1000)}</span></div>
    <div class="row sec"><button class="red" data-act="gymFinish" style="flex:1">Finish</button><button data-act="gymAddEx" style="flex:1">+ Exercise</button></div>
  </section>
  ${L.ex.length ? '' : `<p class="empty sec">No exercises yet. Add the first one.</p>`}
  ${L.ex.map((ex, i) => {
    const b = B[norm(ex.x)], prev = lastSets(ex.x), mus = musOf(ex.x);
    return `<section class="win sec gyex">
      <div class="gyexh"><button class="gyexn" data-act="gymHist" data-x="${esc(ex.x)}">${esc(ex.x)}</button><button class="sm ghost" data-act="gymRmEx" data-i="${i}" aria-label="Remove ${esc(ex.x)}">✕</button></div>
      <p class="dim small" style="margin:0 0 8px">${mus.length ? esc(mus.map(m => GROUPS.find(g => g[0] === m)[1]).join(', ')) + ' · ' : ''}${b ? `Best ${b.kg > 0 ? kg(b.kg) + ' · e1RM ' + num(b.e1) : b.reps + ' reps'}` : 'First time. No record to beat yet.'}</p>
      <div class="gyset gyth"><span>Set</span><span>Last time</span><span>Reps</span><span>kg</span><span></span></div>
      ${ex.sets.map((s, j) => { const p = prev[j]; const v = e1(+s.kg || 0, +s.r || 0); const pr = s.done && b && ((+s.kg > b.kg && b.kg > 0) || (v > b.e1 + 0.05 && b.e1 > 0)); return `<div class="gyset ${s.done ? 'done' : ''}">
        <span class="pix gyn">${j + 1}</span><span class="gyprev">${p ? (p.kg ? `${p.r} × ${num(p.kg)}` : `${p.r} reps`) : '—'}${pr ? ' <em class="gypr" title="Personal record">PR</em>' : ''}</span>
        <input type="number" inputmode="numeric" min="0" max="999" data-gi="${i}" data-gs="${j}" data-gf="r" value="${s.r === '' ? '' : esc(s.r)}" placeholder="${p ? p.r : 'reps'}" aria-label="Set ${j + 1} reps">
        <input type="number" inputmode="decimal" step="0.5" min="0" max="999" data-gi="${i}" data-gs="${j}" data-gf="kg" value="${s.kg === '' ? '' : esc(s.kg)}" placeholder="${p ? num(p.kg) : 'kg'}" aria-label="Set ${j + 1} kg">
        <button class="gyck" data-act="gymTick" data-i="${i}" data-j="${j}" aria-pressed="${!!s.done}" aria-label="Set ${j + 1} done">✓</button></div>`; }).join('')}
      <div class="row" style="margin-top:8px"><button class="sm" data-act="gymSet" data-i="${i}">+ Set</button>${ex.sets.length > 1 ? `<button class="sm ghost" data-act="gymUnset" data-i="${i}">− Set</button>` : ''}</div>
    </section>`; }).join('')}
  <div class="row sec"><button data-act="gymAddEx" class="full">+ Add exercise</button></div>
  <div class="row sec" style="justify-content:center"><button class="link" data-act="gymAbandon">Abandon this training</button></div>
  <div class="gyrest ${restOn ? 'on' : ''} ${rd && DG.now() >= rd.end ? 'over' : ''}" id="gRest" role="timer" aria-live="off">
    <div><small id="gRestL">${rd && DG.now() >= rd.end ? 'Rest over. Lift.' : 'Rest'}</small><b class="pix" id="gRestT">${rd ? hms(Math.max(0, rd.end - DG.now()) + 999) : ''}</b></div>
    <button class="sm" data-act="gymRest" data-d="-15" aria-label="15 seconds less">−15</button><button class="sm" data-act="gymRest" data-d="15" aria-label="15 seconds more">+15</button><button class="sm red" data-act="gymRestSkip">${rd && DG.now() >= rd.end ? 'OK' : 'Skip'}</button>
  </div>`;
}

/* ---------- charts ---------- */
const svgW = el => Math.max(260, Math.round(el.clientWidth || el.parentNode.clientWidth || 320));
const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" fill="#958a74" font-size="15" font-family="VT323,monospace" ${o}>${s}</text>`;
function drawVol() {
  const el = DG.$('gVol'); if (!el) return;
  const W = svgW(el), H = 200, L = 6, R = 6, top = 36, bot = 22;
  const wd = weekDays(), weeks = []; let w = wk(DG.now());
  for (let i = 0; i < 12; i++) { weeks.unshift(w); w = prevWk(w); }
  const vol = {}; gymE().forEach(e => { const k = wk(e.t); vol[k] = (vol[k] || 0) + volOf(e); });
  const max = Math.max(1, ...weeks.map(k => vol[k] || 0)), bw = (W - L - R) / 12, g = goal();
  const y = v => top + (1 - v / max) * (H - top - bot);
  let h = `<line x1="${L}" x2="${W - R}" y1="${H - bot}" y2="${H - bot}" stroke="#3a3128"/>`;
  weeks.forEach((k, i) => {
    const v = vol[k] || 0, x = L + i * bw + 3, n = wd[k]?.size || 0, cur = i === 11, met = n >= g;
    if (v) h += `<rect x="${x}" y="${y(v)}" width="${bw - 6}" height="${H - bot - y(v)}" fill="${cur ? '#d24a3c' : met ? '#9e2018' : '#5c1812'}" stroke="${met ? '#d2a64a' : 'none'}" stroke-width="${met ? 1.5 : 0}"><title>${tons(v)}, ${n} trainings</title></rect>`;
    h += T(x + (bw - 6) / 2, v ? y(v) - 5 : H - bot - 5, n || '', `text-anchor="middle" fill="${met ? '#d2a64a' : '#958a74'}" font-size="18"`);
    if (i % 3 === 2 || cur) h += T(x + (bw - 6) / 2, H - 4, cur ? 'now' : esc(new Date(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })), 'text-anchor="middle"');
  });
  h += T(L, 13, `highest week ${tons(max)}`);
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = h;
}
function lineChart(el, pts, o = {}) {
  if (!el) return;
  const W = svgW(el), H = o.h || 150, L = 40, R = 10, top = 12, bot = 22;
  if (!pts.length) { el.innerHTML = ''; return; }
  const ys = pts.flatMap(p => [p.v, p.v2].filter(v => v != null)), t0 = pts[0].t, t1 = Math.max(pts[pts.length - 1].t, t0 + DG.DAY);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = Math.max(1, (hi - lo) * 0.15); lo -= pad; hi += pad;
  const x = t => L + (t - t0) / (t1 - t0) * (W - L - R), y = v => top + (1 - (v - lo) / (hi - lo)) * (H - top - bot);
  let h = [lo + pad, hi - pad].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#3a3128" stroke-dasharray="3 4"/>` + T(L - 6, y(v) + 4, num(v), 'text-anchor="end"')).join('');
  const line = (k, col, wd, dash) => { const ps = pts.filter(p => p[k] != null); return ps.length ? `<polyline points="${ps.map(p => x(p.t).toFixed(1) + ',' + y(p[k]).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linejoin="round" ${dash ? 'stroke-dasharray="5 4"' : ''}/>` + ps.map(p => `<rect x="${x(p.t) - 3}" y="${y(p[k]) - 3}" width="6" height="6" fill="${col}"/>`).join('') : ''; };
  h += line('v2', '#9e2018', 2, 1) + line('v', o.col || '#d9ceb4', 2.5);
  h += T(L, H - 4, esc(new Date(t0).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))) + T(W - R, H - 4, esc(new Date(t1).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })), 'text-anchor="end"');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = h;
}
function drawBw() { const bw = bwLog().slice().sort((a, b) => a.t - b.t).slice(-60); lineChart(DG.$('gBwC'), bw.map(p => ({ t: p.t, v: p.kg })), { col: '#6f9fb3', h: 140 }); }

/* ---------- sheets ---------- */
function histSheet(x) {
  const h = exHistory(x), B = bests(strE())[norm(x)];
  const pts = h.map(o => ({ t: o.e.t, v: num(Math.max(...o.ss.map(s => e1(s.kg, s.r)))) || null, v2: Math.max(...o.ss.map(s => s.kg)) || null }));
  const bwOnly = pts.every(p => !p.v);
  const ptsR = bwOnly ? h.map(o => ({ t: o.e.t, v: Math.max(...o.ss.map(s => s.r)) })) : pts;
  DG.sheet(`<h2 style="padding-right:80px">${esc(x)}</h2>
    <p class="dim small" style="margin:4px 0 0">${esc(musOf(x).map(m => GROUPS.find(g => g[0] === m)[1]).join(', ') || 'Muscles unknown')}</p>
    ${h.length ? `<div class="figs sec">${B && B.kg > 0 ? `<div class="stat gld"><b>${kg(B.kg)}</b><span>heaviest</span></div><div class="stat"><b>${num(B.e1)}</b><span>best e1RM kg</span></div>` : `<div class="stat gld"><b>${B ? B.reps : 0}</b><span>most reps</span></div>`}<div class="stat"><b>${h.length}</b><span>sessions</span></div></div>
    ${h.length > 1 ? `<svg id="gHist" class="gychart sec" role="img" aria-label="Progress over time"></svg><p class="dim small" style="margin:0">${bwOnly ? '<span style="color:var(--bone)">■</span> most reps in a set' : '<span style="color:var(--bone)">■</span> best e1RM <span style="color:var(--blood)">■</span> heaviest set'}</p>` : ''}
    <div class="sec gyhist">${h.slice().reverse().slice(0, 30).map(o => `<div><time class="pix">${esc(new Date(o.e.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))}</time><span>${o.ss.map(s => s.kg ? `${s.r}×${num(s.kg)}` : `${s.r}`).join(', ')}</span></div>`).join('')}</div>`
    : `<p class="empty">Not done yet. Its first set will be its record.</p>`}`, () => requestAnimationFrame(() => lineChart(DG.$('gHist'), ptsR, { h: 170 })));
}
function addExSheet() {
  const L = live(); if (!L) return;
  const inW = new Set(L.ex.map(e => norm(e.x)));
  const lifts = knownLifts().filter(n => !inW.has(norm(n)));
  DG.sheet(`<h2>Add an exercise</h2>
    <div class="row sec"><input id="gExN" placeholder="Name your own" aria-label="Exercise name" style="flex:1"><button data-act="gymExAdd">Add</button></div>
    <div class="chips sec gylifts">${lifts.map(n => `<button class="chip" data-act="gymExAdd" data-x="${esc(n)}">${esc(n)}</button>`).join('')}</div>`);
}
let RE = null; // routine being edited
function routineSheet(rid) {
  const r = routines().find(x => x.id === rid);
  RE = r ? { id: r.id, n: r.n, ex: r.ex.slice() } : { id: null, n: '', ex: [] };
  DG.sheet(`<h2>${r ? 'Reshape the rite' : 'A new rite of iron'}</h2>
    <div class="sec"><label for="gRn">Name</label><input id="gRn" value="${esc(RE.n)}" placeholder="Upper body, Monday, Arms of the damned…" maxlength="40"></div>
    <label class="sec">Exercises, in order</label><div id="gRex"></div>
    <label class="sec">Add</label><div class="row"><input id="gRadd" placeholder="Name your own" aria-label="Exercise name" style="flex:1"><button class="sm" data-act="gymRexAdd">Add</button></div>
    <div class="chips sec gylifts" id="gRchips"></div>
    <div class="row sec"><button class="red" data-act="gymRoutineSave" style="flex:1">Save</button>${r ? `<button class="ghost" data-act="gymRoutineDel">Delete</button>` : ''}</div>`, drawRE);
}
function drawRE() {
  const box = DG.$('gRex'); if (!box || !RE) return;
  box.innerHTML = RE.ex.length ? `<div class="gyrex">${RE.ex.map((x, i) => `<div><span class="pix">${i + 1}</span><b>${esc(x)}</b><button class="sm ghost" data-act="gymRexUp" data-i="${i}" aria-label="Move ${esc(x)} up" ${i ? '' : 'disabled'}>↑</button><button class="sm ghost" data-act="gymRexRm" data-i="${i}" aria-label="Remove ${esc(x)}">✕</button></div>`).join('')}</div>` : '<p class="dim small">Nothing yet. Tap lifts below.</p>';
  const inR = new Set(RE.ex.map(norm));
  DG.$('gRchips').innerHTML = knownLifts().filter(n => !inR.has(norm(n))).map(n => `<button class="chip" data-act="gymRexAdd" data-x="${esc(n)}">${esc(n)}</button>`).join('');
}

/* ---------- PR banner ---------- */
function prBanner(prs) {
  if (!prs.length) return;
  const d = document.createElement('div'); d.className = 'gyprb'; d.setAttribute('role', 'status');
  d.innerHTML = `<small>New record${prs.length > 1 ? 's' : ''}</small><b>${prs.slice(0, 2).map(p => esc(p.x) + ' · ' + esc(p.what)).join('<br>')}</b>`;
  document.body.appendChild(d); buzz([20, 40, 20]);
  setTimeout(() => d.remove(), 3600);
}

/* ---------- register: view ---------- */
X.views.gym = {
  html() { const L = live(); return L ? vLive(L) : vOverview(); },
  after() { if (live()) return; drawVol(); drawBw(); },
};

/* ---------- register: actions ---------- */
const A = X.acts;
A.gymBegin = () => {
  if (live()) { DG.go('gym'); return; }
  const rs = routines(), nx = nextRoutine();
  DG.sheet(`<h2>Enter the forge</h2><p class="dim small" style="margin-top:4px">Pick a rite. Weights are filled in from last time.</p>
    <div class="ptiles sec">${rs.map(r => `<button data-act="gymStart" data-rid="${esc(r.id)}" style="--c:${nx && nx.id === r.id ? 'var(--blood2)' : 'var(--edge2)'}">${esc(r.n)}<small>${nx && nx.id === r.id ? 'Next up · ' : ''}${r.ex.length} exercises</small></button>`).join('')}
    <button data-act="gymStart" data-rid="" style="--c:var(--faint)">Empty<small>add lifts as you go</small></button></div>`);
};
A.gymStart = b => begin(b.dataset.rid || null);
A.gymCardio = () => DG.openAdd('gym');
A.gymGoal = () => DG.sheet(`<h2>Weekly goal</h2><p class="dim small">Days a week you mean to train. Walks don't count.</p><div class="chips sec">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="chip pix" style="font-size:24px;min-width:48px;min-height:48px" data-act="gymGoalSet" data-n="${n}" aria-pressed="${n === goal()}">${n}</button>`).join('')}</div>`);
A.gymGoalSet = b => { St().gymGoal = +b.dataset.n; DG.persist(); DG.closeSheet(); DG.render(); };
A.gymRecAll = () => { DG.U.gymRecAll = !DG.U.gymRecAll; DG.render(); };
A.gymHist = b => histSheet(b.dataset.x);
A.gymBw = () => {
  const i = DG.$('gBw'), v = parseFloat(String(i.value).replace(',', '.'));
  if (!(v >= 20 && v <= 400)) { i.focus(); DG.toast('Weight in kg, between 20 and 400'); return; }
  const t = DG.now(), log = bwLog(), same = log.find(x => DG.sod(x.t) === DG.sod(t));
  if (same) { same.kg = v; same.t = t; } else log.push({ t, kg: v });
  DG.persist(); DG.render(); DG.toast(`Weighed in at ${kg(v)}`);
};
A.gymBwUndo = () => { const log = bwLog(); if (!log.length) return; log.sort((a, b) => a.t - b.t); const x = log.pop(); DG.persist(); DG.render(); DG.toast(`Removed ${kg(x.kg)}`, () => { bwLog().push(x); DG.persist(); DG.render(); }); };
A.gymRoutineNew = () => routineSheet(null);
A.gymRoutineEdit = b => routineSheet(b.dataset.rid);
A.gymRexAdd = b => { const n = (b.dataset.x || DG.$('gRadd').value).trim().slice(0, 50); if (!n) { DG.$('gRadd').focus(); return; } if (!RE.ex.some(x => norm(x) === norm(n))) RE.ex.push(n); if (!b.dataset.x) DG.$('gRadd').value = ''; RE.n = DG.$('gRn').value; drawRE(); };
A.gymRexRm = b => { RE.ex.splice(+b.dataset.i, 1); drawRE(); };
A.gymRexUp = b => { const i = +b.dataset.i; if (i > 0) { [RE.ex[i - 1], RE.ex[i]] = [RE.ex[i], RE.ex[i - 1]]; drawRE(); } };
A.gymRoutineSave = () => {
  const n = DG.$('gRn').value.trim().slice(0, 40);
  if (!n) { DG.$('gRn').focus(); DG.toast('Give it a name'); return; }
  if (!RE.ex.length) { DG.toast('Add at least one exercise'); return; }
  const rs = routines(), ex = rs.find(r => r.id === RE.id);
  if (ex) Object.assign(ex, { n, ex: RE.ex.slice() }); else rs.push({ id: DG.uid(), n, ex: RE.ex.slice() });
  DG.persist(); DG.closeSheet(); DG.render(); DG.toast(`${n} saved`);
};
A.gymRoutineDel = () => {
  const rs = routines(), i = rs.findIndex(r => r.id === RE.id); if (i < 0) return;
  const [r] = rs.splice(i, 1); DG.persist(); DG.closeSheet(); DG.render();
  DG.toast(`Deleted ${r.n}`, () => { routines().splice(i, 0, r); DG.persist(); DG.render(); });
};
/* live */
A.gymAddEx = () => addExSheet();
A.gymExAdd = b => {
  const L = live(); if (!L) return;
  const n = (b.dataset.x || DG.$('gExN').value).trim().slice(0, 50);
  if (!n) { DG.$('gExN').focus(); return; }
  L.ex.push(newEx(n)); DG.persist(); DG.closeSheet(); DG.render();
  requestAnimationFrame(() => { const c = document.querySelectorAll('.gyex'); c[c.length - 1]?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
};
A.gymRmEx = b => {
  const L = live(), i = +b.dataset.i, ex = L.ex[i]; if (!ex) return;
  L.ex.splice(i, 1); DG.persist(); DG.render();
  DG.toast(`Removed ${ex.x}`, () => { const L2 = live(); if (L2) { L2.ex.splice(i, 0, ex); DG.persist(); DG.render(); } });
};
A.gymSet = b => { const ex = live()?.ex[+b.dataset.i]; if (!ex) return; const l = ex.sets[ex.sets.length - 1] || { r: '', kg: '' }; ex.sets.push({ r: l.r, kg: l.kg, done: false }); DG.persist(); DG.render(); };
A.gymUnset = b => { const ex = live()?.ex[+b.dataset.i]; if (!ex || ex.sets.length < 2) return; ex.sets.pop(); DG.persist(); DG.render(); };
A.gymTick = b => {
  const L = live(); if (!L) return;
  const ex = L.ex[+b.dataset.i], s = ex && ex.sets[+b.dataset.j]; if (!s) return;
  unlockAudio(); wake(true);
  if (s.done) { s.done = false; DG.persist(); DG.render(); return; }
  const p = lastSets(ex.x)[+b.dataset.j];
  if (s.r === '' || !(+s.r > 0)) { if (p && p.r) s.r = p.r; else { DG.toast('How many reps?'); document.querySelector(`[data-gi="${b.dataset.i}"][data-gs="${b.dataset.j}"][data-gf=r]`)?.focus(); return; } }
  if (s.kg === '') s.kg = p ? p.kg : 0;
  s.r = +s.r; s.kg = +s.kg || 0;
  const priorPR = prsOf([{ x: ex.x, r: s.r, kg: s.kg }], strE());
  const already = ex.sets.some(o => o !== s && o.done && (o.kg > s.kg || (o.kg === s.kg && o.r >= s.r)));
  s.done = true;
  L.rest = { end: DG.now() + restDur() * 1000, dur: restDur(), buzzed: false };
  DG.persist(); buzz(15); DG.render();
  if (priorPR.length && !already) prBanner(priorPR);
};
A.gymRest = b => { const L = live(); if (!L) return; const d = +b.dataset.d; St().gymRest = Math.max(15, Math.min(600, restDur() + d)); if (L.rest) { L.rest.end = Math.max(DG.now(), L.rest.end + d * 1000); L.rest.buzzed = DG.now() >= L.rest.end; } DG.persist(); tick(); };
A.gymRestSkip = () => { const L = live(); if (!L) return; L.rest = null; DG.persist(); const r = DG.$('gRest'); r && r.classList.remove('on', 'over'); };
A.gymSound = () => { St().gymSound = St().gymSound === false; unlockAudio(); DG.persist(); DG.render(); };
A.gymFinish = () => {
  const L = live(); if (!L) return;
  const log = doneSets(L), T = liveTotals(L);
  const untick = L.ex.reduce((a, ex) => a + ex.sets.filter(s => !s.done && +s.r > 0).length, 0);
  DG.sheet(`<h2>Leave the forge?</h2>
    <div class="figs sec"><div class="stat"><b>${hms(DG.now() - L.start)}</b><span>so far</span></div><div class="stat"><b>${T.sets || log.length}</b><span>sets</span></div><div class="stat gld"><b>${tons(T.sets ? T.vol : log.reduce((a, s) => a + s.r * s.kg, 0))}</b><span>volume</span></div></div>
    ${!T.sets && log.length ? `<p class="warn sec">No sets ticked, so the ${log.length} filled-in sets will be recorded.</p>` : untick && T.sets ? `<p class="dim small sec">${untick} filled-in set${untick === 1 ? ' was' : 's were'} not ticked and will be left out.</p>` : ''}
    <div class="sec">${DG.rng('gInt', 'Intensity', 7)}</div>
    <div class="sec"><input id="gNote" placeholder="A note: how it felt, what hurt" maxlength="200"></div>
    <div class="row sec"><button class="red" data-act="gymDone" style="flex:1" ${log.length ? '' : 'disabled'}>Record it</button><button data-act="close">Keep training</button></div>`);
};
A.gymDone = () => finish(+DG.$('gInt').value || 7, DG.$('gNote').value.trim());
A.gymAbandon = () => DG.sheet(`<h2>Abandon this training?</h2><p class="dim">Nothing from it is recorded. There is no undo.</p><div class="row sec"><button class="red" data-act="gymAbandonYes">Abandon</button><button data-act="close">Keep training</button></div>`);
A.gymAbandonYes = () => { St().liveGym = null; DG.persist(); wake(false); DG.closeSheet(); DG.go('gym'); };
A.gymBack = () => DG.go('gym');

/* typing in a set saves at once, without redrawing (keeps the keyboard up) */
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || t.dataset.gf == null || !window.DG) return;
  const L = live(); const s = L && L.ex[+t.dataset.gi]?.sets[+t.dataset.gs]; if (!s) return;
  s[t.dataset.gf] = t.value === '' ? '' : +t.value;
  DG.persist();
  const T = liveTotals(L), a = DG.$('gSets'), v = DG.$('gVolT'), sw = DG.$('gSetsW'); if (a) a.textContent = T.sets; if (sw) sw.textContent = T.sets === 1 ? 'set' : 'sets'; if (v) v.textContent = tons(T.vol);
});

/* clocks: training time, rest countdown, the bell */
function tick() {
  if (!window.DG) return;
  const L = live(); if (!L) return;
  const c = DG.$('gClock'); if (c) c.textContent = hms(DG.now() - L.start);
  const vc = DG.$('gVClock'); if (vc) vc.textContent = hms(DG.now() - L.start);
  const rd = L.rest, box = DG.$('gRest');
  if (rd) {
    const left = rd.end - DG.now();
    if (left <= 0 && !rd.buzzed) { rd.buzzed = true; DG.persist(); buzz([200, 100, 200]); bell(); }
    if (box) {
      box.classList.toggle('on', left > -30000); box.classList.toggle('over', left <= 0);
      DG.$('gRestT').textContent = hms(Math.max(0, left) + 999);
      DG.$('gRestL').textContent = left <= 0 ? 'Rest over. Lift.' : 'Rest';
      const sk = box.querySelector('[data-act=gymRestSkip]'); if (sk) sk.textContent = left <= 0 ? 'OK' : 'Skip';
    }
    if (left < -30000) { L.rest = null; DG.persist(); }
  } else if (box) box.classList.remove('on', 'over');
}
setInterval(tick, 500);

/* ---------- Vessel card ---------- */
X.vessel.push(() => {
  const L = live();
  if (L) { const T = liveTotals(L); return `<section class="win blood sec banner gyvl"><div><span class="pulse"></span><b style="font-family:var(--sc);font-size:20px">${esc(L.n || 'Training')} underway</b><div class="dim small"><span class="pix" id="gVClock" style="font-size:20px;color:var(--bone)">${hms(DG.now() - L.start)}</span> · ${T.sets} sets · ${tons(T.vol)}</div></div><button class="red" data-act="nav" data-v="gym">Return to training</button></section>`; }
  const w = wk(DG.now()), done = weekDays()[w]?.size || 0, g = goal(), nx = nextRoutine(), lastT = gymE().reduce((m, e) => Math.max(m, e.t), 0);
  return `<section class="win sec gyv">
    <div class="wtitle"><h2>Iron</h2><span class="pix" style="font-size:24px;color:${done >= g ? 'var(--gold)' : 'var(--bone)'}">${done}/${g} this week</span></div>
    ${weekPips()}
    <p class="dim small" style="margin:8px 0 0">${lastT ? `Last trained ${esc(ago(lastT))}.` : 'You have not trained yet.'}${nx ? ` Next up: <b style="color:var(--bone)">${esc(nx.n)}</b>.` : ''}</p>
    <div class="row sec"><button class="red" data-act="${nx ? 'gymStart' : 'gymBegin'}" data-rid="${nx ? esc(nx.id) : ''}" style="flex:1">${nx ? 'Begin ' + esc(nx.n) : 'Begin training'}</button><button class="ghost" data-act="nav" data-v="gym">The forge</button></div>
  </section>`;
});

/* ---------- PRs from the log basket ---------- */
X.onCommit.push(made => {
  const ids = new Set(made.map(e => e.id));
  const mine = made.filter(e => e.c === 'gym' && e.kind === 'strength');
  if (!mine.length) return;
  const prior = strE().filter(e => !ids.has(e.id));
  const prs = prsOf(mine.flatMap(setsOf), prior);
  if (prs.length) setTimeout(() => prBanner(prs), 1500);
});

X.migrate.push(st => {
  if (!Array.isArray(st.routines)) st.routines = DEF_ROUTINES.map(r => ({ ...r, ex: r.ex.slice() }));
  if (!Array.isArray(st.bw)) st.bw = [];
  if (st.liveGym) setTimeout(() => wake(true), 0);
});

/* ---------- deeds ---------- */
if (window.D && Array.isArray(D.ACH)) D.ACH.push(
  { id: 'ironlive', n: 'Into the forge', d: 'Finish a live training', t: c => c.entries.some(e => e.c === 'gym' && Array.isArray(e.log) && e.log.length) },
  { id: 'pr1', n: 'Stronger than before', d: 'Break a personal record', t: c => prStats(c.entries).n >= 1 },
  { id: 'pr10', n: 'Relentless', d: 'Break 10 personal records', t: c => prStats(c.entries).n >= 10 },
  { id: 'ton10', n: 'Ten tonnes', d: 'Lift 10 000 kg in total', t: c => prStats(c.entries).vol >= 10000 },
  { id: 'ton100', n: 'The mountain moved', d: 'Lift 100 000 kg in total', t: c => prStats(c.entries).vol >= 100000 },
  { id: 'goal3', n: 'Iron discipline', d: 'Meet your weekly training goal in 3 different weeks', t: c => { const g = goal(), m = {}; c.entries.filter(e => e.c === 'gym' && counts(e)).forEach(e => { const w = wk(e.t); (m[w] = m[w] || new Set()).add(DG.sod(e.t)); }); return Object.values(m).filter(x => x.size >= g).length >= 3; } },
);
/* real XP: 15 per personal record ever broken */
(X.xp = X.xp || []).push(st => prStats((st.entries || []).filter(e => !e.del)).n * 15);
})();
