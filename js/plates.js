/* Degen: anatomical plates. Public-domain anatomy prints (Wellcome Collection) with the day's effects
   worked into the flesh: hurt regions warp, bruise and bleed; helped regions warm and sharpen.
   Each style has several poses; the pose is chosen from which parts are hurt.
   Plates.svg(style, map, {labels, sel, pose}) -> SVG string.  map = {region: n}, n>0 helps (more = stronger),
   n<0 hurts, 0 both.  Plates.render(entry, map, o, style) draws one pose entry directly (used by the checker). */
window.Plates = (() => {
  const E = (img, by, w, h, vb, r, x) => Object.assign({ img: 'img/plates/' + img + '.jpg', by, w, h, vb, r }, x || {});
  const STYLES = {
    painted: { n: 'Mezzotint', d: 'Gautier d\'Agoty\'s colour plates, 1746 to 1773', poses: {
      stand: E('painted', 'A. E. Gautier d\'Agoty, 1746', 700, 929, [70, 70, 580, 820], {
        brain: [[418, 104, 24, 14]], eyes: [[407, 131, 8, 5], [430, 131, 8, 5]], mouth: [[418, 171, 12, 6]],
        lungs: [[386, 285, 24, 34], [452, 285, 24, 34]], heart: [[432, 302, 15, 17]], liver: [[398, 340, 26, 15, -10]],
        stomach: [[446, 345, 19, 14]], gut: [[420, 398, 32, 30]], kidneys: [[398, 376, 9, 13], [442, 376, 9, 13]],
        skin: [[418, 140, 30, 42], [418, 330, 80, 120]], bones: [[352, 662, 13, 16], [458, 662, 13, 16], [418, 280, 6, 40]],
        chest: [[386, 268, 30, 20], [452, 268, 30, 20]], shoulders: [[333, 248, 22, 20], [502, 248, 22, 20]],
        arms: [[215, 318, 100, 14, -27], [557, 382, 125, 13, 69]], core: [[420, 388, 34, 46]],
        legs: [[376, 545, 28, 105], [463, 545, 28, 105], [346, 735, 15, 60], [452, 740, 15, 60]] }),
    } },
    bone: { n: 'The fourth layer', d: 'Flayed to the deepest muscle and bone', poses: {
      stand: E('bone', 'A. E. Gautier d\'Agoty, 1773', 700, 969, [30, 50, 650, 900], {
        brain: [[448, 93, 38, 22]], eyes: [[431, 126, 11, 10], [468, 124, 11, 10]], mouth: [[450, 155, 18, 10]],
        lungs: [[400, 262, 30, 40], [492, 262, 30, 40]], heart: [[446, 292, 18, 20]], liver: [[396, 332, 30, 24]],
        stomach: [[482, 332, 24, 22]], gut: [[440, 420, 34, 30]], kidneys: [[410, 398, 11, 17], [470, 398, 11, 17]],
        skin: [[448, 120, 40, 50], [440, 330, 90, 120]], bones: [[340, 706, 18, 18], [456, 706, 18, 18], [448, 115, 42, 50], [440, 250, 60, 26]],
        chest: [[440, 250, 70, 24]], shoulders: [[355, 230, 20, 18], [527, 236, 20, 18]],
        arms: [[200, 297, 155, 12, -27], [580, 385, 150, 12, 73]], core: [[440, 400, 34, 44]],
        legs: [[392, 560, 30, 92], [480, 560, 30, 92], [300, 780, 14, 60], [455, 790, 14, 60]] }),
    } },
    opened: { n: 'The vessel, opened', d: 'Renaissance engravings, the body cut open', poses: {
      stand: E('opened', 'after Giulio de\' Musi, 1559', 700, 1026, [20, 20, 660, 990], {
        brain: [[327, 72, 46, 26]], eyes: [[343, 110, 8, 6], [372, 107, 8, 6]], mouth: [[358, 140, 12, 7]],
        lungs: [[300, 252, 34, 40], [385, 252, 34, 40]], heart: [[345, 280, 22, 20]], liver: [[307, 322, 38, 22]],
        stomach: [[382, 320, 30, 20]], gut: [[345, 390, 58, 44]], kidneys: [[308, 372, 10, 15], [388, 372, 10, 15]],
        skin: [[340, 110, 34, 50], [345, 330, 110, 150]], bones: [[312, 692, 18, 18], [440, 690, 18, 18]],
        chest: [[300, 222, 40, 20], [392, 222, 40, 20]], shoulders: [[232, 218, 25, 24], [458, 222, 25, 24]],
        arms: [[180, 285, 55, 15, -60], [195, 385, 45, 13, 40], [470, 290, 50, 15, 60], [505, 372, 40, 12, 0]], core: [[345, 405, 50, 38]],
        legs: [[300, 590, 32, 110], [420, 590, 32, 110], [312, 800, 18, 70], [450, 800, 18, 70]] }),
    } },
    leonardo: { n: 'Notebook', d: 'Vesalius in sepia, under Leonardo\'s circle and square', vit: true, poses: {
      stand: E('leonardo', 'after A. Vesalius, 1543', 700, 1203, [10, 20, 680, 1160], {
        brain: [[300, 88, 38, 26]], eyes: [[283, 112, 9, 7], [310, 104, 9, 7]], mouth: [[296, 150, 12, 8]],
        lungs: [[272, 318, 40, 45], [380, 318, 40, 45]], heart: [[335, 335, 22, 22]], liver: [[287, 400, 40, 24]],
        stomach: [[370, 402, 30, 22]], gut: [[325, 480, 55, 44]], kidneys: [[290, 450, 10, 15], [370, 450, 10, 15]],
        skin: [[300, 115, 40, 55], [325, 400, 120, 160]], bones: [[282, 800, 18, 18], [395, 790, 18, 18]],
        chest: [[272, 300, 42, 30], [380, 300, 42, 30]], shoulders: [[195, 268, 30, 30], [442, 252, 30, 30]],
        arms: [[140, 460, 185, 20, 106], [530, 435, 185, 20, 64]], core: [[325, 450, 45, 60]],
        legs: [[262, 700, 40, 120], [390, 690, 40, 120], [272, 930, 22, 90], [410, 920, 22, 90]] }),
    } },
  };
  const POSES = { stand: 'Standing', head: 'Head hurt', gut: 'Gut hurt', ruin: 'Ruined', iron: 'Strong' };
  const GROUPS = ['chest', 'shoulders', 'arms', 'core', 'legs'];
  const HEAD = ['brain', 'eyes', 'mouth'], TORSO = ['lungs', 'heart', 'liver', 'stomach', 'gut', 'kidneys'];
  const NAMES = { chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms', core: 'Core', legs: 'Legs' };
  const SHORT = { brain: 'Brain', eyes: 'Eyes', mouth: 'Mouth', lungs: 'Lungs', heart: 'Heart', liver: 'Liver', stomach: 'Stomach', gut: 'Gut', kidneys: 'Kidneys', muscles: 'Muscles', skin: 'Skin', bones: 'Bones' };
  const tone = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'down' : 'mid';
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let seq = 0;
  const tr = e => e[4] ? ` transform="rotate(${e[4]} ${e[0]} ${e[1]})"` : '';
  const ell = (e, cls, k = 1) => `<ellipse class="${cls}" cx="${e[0]}" cy="${e[1]}" rx="${+(e[2] * k).toFixed(1)}" ry="${+(e[3] * k).toFixed(1)}"${tr(e)}/>`;

  /* how hurt is each part of the body; picks the pose */
  function score(map) {
    const dn = k => map[k] < 0 ? -map[k] : 0, up = k => map[k] > 0 ? map[k] : 0;
    const head = HEAD.reduce((a, k) => a + dn(k), 0), torso = TORSO.reduce((a, k) => a + dn(k), 0);
    const all = Object.keys(map).reduce((a, k) => a + dn(k), 0), n = Object.keys(map).filter(k => map[k] < 0).length;
    const mus = [...GROUPS, 'muscles'].reduce((a, k) => a + up(k), 0);
    return { head, torso, all, n, mus, good: Object.keys(map).reduce((a, k) => a + up(k), 0) };
  }
  function pickPose(style, map, want) {
    const poses = (STYLES[style] || STYLES.painted).poses, has = p => poses[p] ? p : null;
    if (want && poses[want]) return want;
    const s = score(map);
    return (s.all >= 9 || s.n >= 7 ? has('ruin') : null)
      || (s.torso >= 3 && s.torso >= s.head ? has('gut') : null)
      || (s.head >= 2 ? has('head') : null)
      || (s.mus >= 2 && s.all <= 2 ? has('iron') : null)
      || 'stand';
  }

  function render(pl, map, o = {}, st = {}) {
    map = map || {};
    const p = 'pl' + (++seq) + '_', [vx, vy, vw, vh] = pl.vb, motion = !calm() && !o.still;
    const regs = Object.keys(pl.r).filter(k => !GROUPS.includes(k));
    const val = k => GROUPS.includes(k) ? (map[k] != null ? map[k] : map.muscles) : map[k];
    const sev = v => Math.min(3, Math.max(1, Math.abs(v || 0)));
    const f = (n, d = 3) => +n.toFixed(d);
    const S = score(map), img = `<image href="${pl.img}" x="0" y="0" width="${pl.w}" height="${pl.h}" preserveAspectRatio="none"/>`;
    const keys = [...regs, ...GROUPS].filter(k => pl.r[k]);
    const clips = [], flesh = [], stains = [], blood = [];
    keys.forEach(k => {
      const v = val(k), t = tone(v); if (!t) return;
      const es = pl.r[k], s = sev(v), id = `${p}c_${k}`, broad = k === 'skin' || (GROUPS.includes(k) && map[k] == null);
      clips.push(`<clipPath id="${id}">${es.map(e => ell(e, '', 1.08)).join('')}</clipPath>`);
      if (broad && (t !== 'down' || k === 'skin')) { if (k === 'skin' && t === 'down') flesh.push(`<g clip-path="url(#${id})" filter="url(#${p}sores)" opacity="${.45 + s * .15}">${img}</g>`); return; } // whole-body effects: a light wash, or sores on the skin
      // the flesh itself changes: hurt parts writhe and bruise, helped parts warm and sharpen
      if (t === 'down') flesh.push(`<g class="wound s${s}" clip-path="url(#${id})" filter="url(#${p}warp${s})">${img}</g>`);
      else if (t === 'up') flesh.push(`<g class="heal" clip-path="url(#${id})" filter="url(#${p}heal)">${img}</g>`);
      else flesh.push(`<g class="sour" clip-path="url(#${id})" filter="url(#${p}warp1)">${img}</g>`);
      // blood runs from hurt parts; the worse, the more
      if (t === 'down' && k !== 'skin') { const e = es[0]; for (let j = 0; j < s; j++) {
        const h = (k.length * 7 + j * 13) % 10 / 10, x = e[0] + (h - .5) * e[2] * 1.1, y = e[1] + e[3] * (.35 + h * .3), len = vh * (.02 + .014 * s) * (.7 + h * .8), w = vw * .0028;
        blood.push({ s, el: `<g class="drip" style="--d:${(h * 4).toFixed(1)}s"><path d="M${f(x - w, 1)} ${f(y, 1)}C${f(x - w * .6, 1)} ${f(y + len * .6, 1)} ${f(x - w * 1.8, 1)} ${f(y + len, 1)} ${f(x, 1)} ${f(y + len + w * 1.6, 1)}C${f(x + w * 1.8, 1)} ${f(y + len, 1)} ${f(x + w * .6, 1)} ${f(y + len * .6, 1)} ${f(x + w, 1)} ${f(y, 1)}Z"/></g>` });
      } }
      if (t === 'down' && k === 'bones') es.forEach(e => blood.push({ s: 9, el: `<path class="crack" d="M${e[0] - e[2] * .7} ${e[1] - e[3] * .4}l${e[2] * .5} ${e[3] * .3}l${e[2] * .2} -${e[3] * .5}l${e[2] * .6} ${e[3] * .7}"/>` }));
    });
    // stains and tap targets
    keys.forEach(k => {
      const v = val(k), t = tone(v), es = pl.r[k], sel = o.sel === k || (o.sel === 'muscles' && GROUPS.includes(k));
      const attrs = GROUPS.includes(k) ? `data-r="muscles" data-g="${k}"` : `data-r="${k}"`;
      const fb = GROUPS.includes(k) && map[k] == null ? 'fb' : '';
      stains.push(`<g class="prg ${k} ${t} s${sev(v)} ${fb} ${sel ? 'sel' : ''}" ${attrs} tabindex="0" role="button" aria-label="${NAMES[k] || (window.D && D.REG[k]) || k}">${es.map(e => ell(e, 'hit')).join('')}${t ? `<g class="stain" filter="url(#${p}soft)">${es.map(e => ell(e, 'st')).join('')}</g><g class="core" filter="url(#${p}soft)">${es.map(e => ell(e, 'st2', .55)).join('')}</g>` : ''}${sel ? es.map(e => ell(e, 'ring')).join('') : ''}</g>`);
    });
    // labels stacked down both margins
    let lab = '';
    if (o.labels) {
      const ks = Object.keys(map).filter(k => map[k] != null && pl.r[k] && !(k === 'muscles' && GROUPS.some(g => map[g] != null)));
      const solo = map.muscles != null && !GROUPS.some(g => map[g] != null);
      if (solo) ks.push('arms');
      const mid = (pl.r.gut || pl.r.heart)[0][0], gap = vh * .045, cols = { l: [], r: [] };
      ks.filter(k => pl.r[k]).map(k => { const e = pl.r[k][0]; return { k, x: e[0], y: e[1] }; }).sort((a, b) => a.y - b.y).forEach(a => cols[a.x < mid ? 'l' : 'r'].push(a));
      ['l', 'r'].forEach(s => { let last = vy + gap * .6; cols[s].forEach(a => { a.ly = Math.max(a.y, last + gap); last = a.ly; }); });
      const fs = vw * .043;
      lab = ['l', 'r'].map(s => cols[s].map(a => {
        const lx = s === 'l' ? vx + vw * .03 : vx + vw * .97, ex = s === 'l' ? vx + vw * .22 : vx + vw * .78, k = solo && a.k === 'arms' ? 'muscles' : a.k;
        return `<g class="plb ${tone(val(a.k))}"><circle cx="${a.x}" cy="${a.y}" r="${fs * .14}"/><polyline points="${a.x},${a.y} ${ex},${a.ly} ${s === 'l' ? lx + fs * 3.6 : lx - fs * 3.6},${a.ly}"/><text x="${lx}" y="${a.ly - fs * .3}" font-size="${fs}" text-anchor="${s === 'l' ? 'start' : 'end'}">${SHORT[k] || NAMES[k] || k}</text></g>`;
      }).join('')).join('');
    }
    const vit = st.vit ? `<g class="vit"><circle cx="${vx + vw / 2}" cy="${vy + vh * .47}" r="${vw * .69}"/><rect x="${vx + vw * .06}" y="${vy + vh * .08}" width="${vw * .88}" height="${vh * .86}"/><line x1="${vx + vw * .06}" y1="${vy + vh * .47}" x2="${vx + vw * .94}" y2="${vy + vh * .47}"/><line x1="${vx + vw / 2}" y1="${vy + vh * .08}" x2="${vx + vw / 2}" y2="${vy + vh * .94}"/></g>` : '';
    // the whole plate darkens and drains as the damage mounts; a clean, strong day is lit from above
    const dmg = Math.min(1, S.all / 12), glow = S.all <= 2 ? Math.min(1, S.good / 8) : 0;
    const anim = (a, vals, dur) => motion ? `<animate attributeName="${a}" values="${vals}" dur="${dur}" repeatCount="indefinite"/>` : '';
    const defs = `<filter id="${p}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(vw * .016, 1)}"/></filter>
${[1, 2, 3].map(s => `<filter id="${p}warp${s}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="${f(.02 + s * .006)}" numOctaves="2" seed="${s * 3}">${anim('baseFrequency', `${f(.02 + s * .006)};${f(.026 + s * .006)};${f(.02 + s * .006)}`, `${9 - s * 2}s`)}</feTurbulence><feDisplacementMap in="SourceGraphic" scale="${5 + s * 6}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${f(.95 - s * .05)} .1 0 0 ${f(.02 * s)}  0 ${f(.62 - s * .08)} 0 0 0  .05 0 ${f(.7 - s * .06)} 0 ${f(.02 * s)}  0 0 0 1 0"/></filter>`).join('')}
<filter id="${p}heal"><feComponentTransfer><feFuncR type="linear" slope="1.28" intercept=".02"/><feFuncG type="linear" slope="1.22" intercept=".02"/><feFuncB type="linear" slope="1.05"/></feComponentTransfer><feConvolveMatrix order="3" kernelMatrix="0 -.4 0 -.4 2.6 -.4 0 -.4 0"/></filter>
<filter id="${p}sores"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .03  0 0 0 0 .02  0 0 -9 0 4.6"/><feComposite in2="SourceGraphic" operator="in"/><feGaussianBlur stdDeviation=".6"/></filter>
<filter id="${p}grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seq % 7}"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="${p}vg" cx="50%" cy="45%" r="70%"><stop offset="${f(.55 - dmg * .2, 2)}" stop-color="#0b0a09" stop-opacity="0"/><stop offset="1" stop-color="${dmg > .5 ? '#1a0403' : '#0b0a09'}" stop-opacity="${f(.85 + dmg * .1, 2)}"/></radialGradient>
<radialGradient id="${p}lt" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#f3d58a" stop-opacity="${f(.28 * glow, 2)}"/><stop offset="1" stop-color="#f3d58a" stop-opacity="0"/></radialGradient>
${clips.join('')}`;
    return `<svg class="plate ${o.style || ''} ${dmg >= .75 && motion ? 'ruin' : ''}" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Anatomical plate" xmlns="http://www.w3.org/2000/svg">
<defs>${defs}</defs>
<g class="base"${dmg > .3 ? ` style="filter:saturate(${f(1 - dmg * .45, 2)}) brightness(${f(1 - dmg * .18, 2)})"` : ''}>${img}</g>
${vit}
<g class="flesh">${flesh.join('')}</g>
<g class="stains">${stains.join('')}</g>
<g class="blood">${blood.sort((a, b) => b.s - a.s).slice(0, 9).map(x => x.el).join('')}</g>
${glow ? `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#${p}lt)" style="mix-blend-mode:screen" pointer-events="none"/>` : ''}
<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#${p}vg)" pointer-events="none"/>
<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" filter="url(#${p}grain)" opacity="${f(.5 + dmg * .3, 2)}" pointer-events="none"/>
${lab}
<text class="pcap" x="${vx + vw / 2}" y="${f(vy + vh * .985, 1)}" font-size="${f(vw * .03, 1)}" text-anchor="middle">${o.cap ? o.cap + ' · ' : ''}${pl.by}</text>
</svg>`;
  }

  function svg(style, map, o = {}) {
    const k = STYLES[style] ? style : 'painted', st = STYLES[k], pose = pickPose(k, map || {}, o.pose);
    return render(st.poses[pose], map, Object.assign({ style: k, cap: st.n }, o), st);
  }
  return { svg, render, pickPose, score, STYLES, POSES, add: (style, pose, e) => { if (STYLES[style]) STYLES[style].poses[pose] = e; }, list: Object.keys(STYLES).map(k => ({ k, n: STYLES[k].n, d: STYLES[k].d, poses: () => Object.keys(STYLES[k].poses) })) };
})();
