/* Degen: anatomical plates. Public-domain 18th-century anatomy prints (Wellcome Collection)
   with the same region map as Body.svg painted over them as glowing stains.
   Plates.svg(style, map, {labels, sel}) returns an SVG string; styles listed in Plates.list. */
window.Plates = (() => {
  // [cx, cy, rx, ry, rotate] in the 700-px-wide image's own pixels
  const P = {
    painted: {
      n: 'Mezzotint', by: 'A. E. Gautier d\'Agoty, 1746', img: 'img/plates/painted.jpg', w: 700, h: 929, vb: [70, 70, 580, 820],
      r: {
        brain: [[418, 104, 24, 14]], eyes: [[407, 131, 8, 5], [430, 131, 8, 5]], mouth: [[418, 171, 12, 6]],
        lungs: [[386, 285, 24, 34], [452, 285, 24, 34]], heart: [[432, 302, 15, 17]], liver: [[398, 340, 26, 15, -10]],
        stomach: [[446, 345, 19, 14]], gut: [[420, 398, 32, 30]], kidneys: [[398, 376, 9, 13], [442, 376, 9, 13]],
        skin: [[418, 140, 30, 42], [418, 330, 80, 120]], bones: [[352, 662, 13, 16], [458, 662, 13, 16], [418, 280, 6, 40]],
        chest: [[386, 268, 30, 20], [452, 268, 30, 20]], shoulders: [[333, 248, 22, 20], [502, 248, 22, 20]],
        arms: [[215, 318, 100, 14, -27], [557, 382, 125, 13, 69]], core: [[420, 388, 34, 46]],
        legs: [[376, 545, 28, 105], [463, 545, 28, 105], [346, 735, 15, 60], [452, 740, 15, 60]],
      },
    },
    bone: {
      n: 'The fourth layer', by: 'A. E. Gautier d\'Agoty, 1773', img: 'img/plates/bone.jpg', w: 700, h: 969, vb: [30, 50, 650, 900],
      r: {
        brain: [[448, 93, 38, 22]], eyes: [[431, 126, 11, 10], [468, 124, 11, 10]], mouth: [[450, 155, 18, 10]],
        lungs: [[400, 262, 30, 40], [492, 262, 30, 40]], heart: [[446, 292, 18, 20]], liver: [[396, 332, 30, 24]],
        stomach: [[482, 332, 24, 22]], gut: [[440, 420, 34, 30]], kidneys: [[410, 398, 11, 17], [470, 398, 11, 17]],
        skin: [[448, 120, 40, 50], [440, 330, 90, 120]], bones: [[340, 706, 18, 18], [456, 706, 18, 18], [448, 115, 42, 50], [440, 250, 60, 26]],
        chest: [[440, 250, 70, 24]], shoulders: [[355, 230, 20, 18], [527, 236, 20, 18]],
        arms: [[200, 297, 155, 12, -27], [580, 385, 150, 12, 73]], core: [[440, 400, 34, 44]],
        legs: [[392, 560, 30, 92], [480, 560, 30, 92], [300, 780, 14, 60], [455, 790, 14, 60]],
      },
    },
    opened: {
      n: 'The vessel, opened', by: 'after Giulio de\' Musi, 1559', img: 'img/plates/opened.jpg', w: 700, h: 1026, vb: [20, 20, 660, 990],
      r: {
        brain: [[327, 72, 46, 26]], eyes: [[343, 110, 8, 6], [372, 107, 8, 6]], mouth: [[358, 140, 12, 7]],
        lungs: [[300, 252, 34, 40], [385, 252, 34, 40]], heart: [[345, 280, 22, 20]], liver: [[307, 322, 38, 22]],
        stomach: [[382, 320, 30, 20]], gut: [[345, 390, 58, 44]], kidneys: [[308, 372, 10, 15], [388, 372, 10, 15]],
        skin: [[340, 110, 34, 50], [345, 330, 110, 150]], bones: [[312, 692, 18, 18], [440, 690, 18, 18]],
        chest: [[300, 222, 40, 20], [392, 222, 40, 20]], shoulders: [[232, 218, 25, 24], [458, 222, 25, 24]],
        arms: [[180, 285, 55, 15, -60], [195, 385, 45, 13, 40], [470, 290, 50, 15, 60], [505, 372, 40, 12, 0]], core: [[345, 405, 50, 38]],
        legs: [[300, 590, 32, 110], [420, 590, 32, 110], [312, 800, 18, 70], [450, 800, 18, 70]],
      },
    },
    leonardo: {
      n: 'Notebook', by: 'after A. Vesalius, 1543, in the manner of Leonardo', img: 'img/plates/leonardo.jpg', w: 700, h: 1203, vb: [10, 20, 680, 1160], vit: true,
      r: {
        brain: [[300, 88, 38, 26]], eyes: [[283, 112, 9, 7], [310, 104, 9, 7]], mouth: [[296, 150, 12, 8]],
        lungs: [[272, 318, 40, 45], [380, 318, 40, 45]], heart: [[335, 335, 22, 22]], liver: [[287, 400, 40, 24]],
        stomach: [[370, 402, 30, 22]], gut: [[325, 480, 55, 44]], kidneys: [[290, 450, 10, 15], [370, 450, 10, 15]],
        skin: [[300, 115, 40, 55], [325, 400, 120, 160]], bones: [[282, 800, 18, 18], [395, 790, 18, 18]],
        chest: [[272, 300, 42, 30], [380, 300, 42, 30]], shoulders: [[195, 268, 30, 30], [442, 252, 30, 30]],
        arms: [[140, 460, 185, 20, 106], [530, 435, 185, 20, 64]], core: [[325, 450, 45, 60]],
        legs: [[262, 700, 40, 120], [390, 690, 40, 120], [272, 930, 22, 90], [410, 920, 22, 90]],
      },
    },
  };
  const GROUPS = ['chest', 'shoulders', 'arms', 'core', 'legs'];
  const NAMES = { chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms', core: 'Core', legs: 'Legs' };
  const SHORT = { brain: 'Brain', eyes: 'Eyes', mouth: 'Mouth', lungs: 'Lungs', heart: 'Heart', liver: 'Liver', stomach: 'Stomach', gut: 'Gut', kidneys: 'Kidneys', muscles: 'Muscles', skin: 'Skin', bones: 'Bones' };
  const tone = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'down' : 'mid';
  let seq = 0;
  const ell = (e, cls) => `<ellipse class="${cls}" cx="${e[0]}" cy="${e[1]}" rx="${e[2]}" ry="${e[3]}"${e[4] ? ` transform="rotate(${e[4]} ${e[0]} ${e[1]})"` : ''}/>`;

  function svg(style, map, o = {}) {
    const pl = P[style] || P.painted; map = map || {};
    const p = 'pl' + (++seq) + '_', [vx, vy, vw, vh] = pl.vb;
    const regs = Object.keys(pl.r).filter(k => !GROUPS.includes(k));
    const val = k => GROUPS.includes(k) ? (map[k] != null ? map[k] : map.muscles) : map[k];
    // stains: the tint, painted with a blend so the engraving's lines show through
    const stains = [...regs, ...GROUPS].map(k => {
      const t = tone(val(k)), sel = o.sel === k || (o.sel === 'muscles' && GROUPS.includes(k));
      const attrs = GROUPS.includes(k) ? `data-r="muscles" data-g="${k}"` : `data-r="${k}"`;
      return `<g class="prg ${k} ${t} ${sel ? 'sel' : ''}" ${attrs} tabindex="0" role="button" aria-label="${NAMES[k] || (window.D && D.REG[k]) || k}">${pl.r[k].map(e => ell(e, 'hit')).join('')}${t ? `<g class="stain" filter="url(#${p}soft)">${pl.r[k].map(e => ell(e, 'st')).join('')}</g><g class="core" filter="url(#${p}soft)">${pl.r[k].map(e => ell([e[0], e[1], e[2] * .55, e[3] * .55, e[4]], 'st2')).join('')}</g>` : ''}${sel ? pl.r[k].map(e => ell(e, 'ring')).join('') : ''}</g>`;
    }).join('');
    // labels: stacked in two columns down the margins
    let lab = '';
    if (o.labels) {
      const ks = Object.keys(map).filter(k => map[k] != null && pl.r[k] && !(k === 'muscles' && GROUPS.some(g => map[g] != null)));
      if (map.muscles != null && !GROUPS.some(g => map[g] != null)) ks.splice(ks.indexOf('muscles'), 1, 'arms');
      const mid = pl.r.gut[0][0], gap = vh * .045, cols = { l: [], r: [] };
      ks.map(k => { const e = pl.r[k][0]; return { k, x: e[0], y: e[1] }; }).sort((a, b) => a.y - b.y)
        .forEach(a => cols[a.x < mid ? 'l' : 'r'].push(a));
      ['l', 'r'].forEach(s => { let last = -1e9; cols[s].forEach(a => { a.ly = Math.max(a.y, last + gap); last = a.ly; }); });
      const fs = vw * .043;
      lab = ['l', 'r'].map(s => cols[s].map(a => {
        const lx = s === 'l' ? vx + vw * .03 : vx + vw * .97, ex = s === 'l' ? vx + vw * .22 : vx + vw * .78, k = map.muscles != null && a.k === 'arms' && !GROUPS.some(g => map[g] != null) ? 'muscles' : a.k;
        return `<g class="plb ${tone(val(a.k))}"><circle cx="${a.x}" cy="${a.y}" r="${fs * .14}"/><polyline points="${a.x},${a.y} ${ex},${a.ly} ${s === 'l' ? lx + fs * 3.6 : lx - fs * 3.6},${a.ly}"/><text x="${lx}" y="${a.ly - fs * .3}" font-size="${fs}" text-anchor="${s === 'l' ? 'start' : 'end'}">${SHORT[k] || NAMES[k] || k}</text></g>`;
      }).join('')).join('');
    }
    // Leonardo: the circle and square, inked over the plate, and mirror-written notes
    const vit = pl.vit ? `<g class="vit"><circle cx="330" cy="560" r="470"/><rect x="40" y="110" width="580" height="1000"/><line x1="40" y1="560" x2="620" y2="560"/><line x1="330" y1="110" x2="330" y2="1110"/>
      <text transform="translate(640 1150) scale(-1 1)" font-size="26">de la misura dell'omo · quel che la carne paga</text></g>` : '';
    return `<svg class="plate ${style}" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Anatomical plate: ${pl.n}" xmlns="http://www.w3.org/2000/svg">
<defs><filter id="${p}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${vw * .016}"/></filter>
<filter id="${p}grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seq % 7}"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="${p}vg" cx="50%" cy="45%" r="70%"><stop offset=".55" stop-color="#0b0a09" stop-opacity="0"/><stop offset="1" stop-color="#0b0a09" stop-opacity=".85"/></radialGradient></defs>
<image href="${pl.img}" x="0" y="0" width="${pl.w}" height="${pl.h}" preserveAspectRatio="none"/>
${vit}
<g class="stains">${stains}</g>
<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#${p}vg)" pointer-events="none"/>
<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" filter="url(#${p}grain)" opacity=".5" pointer-events="none"/>
${lab}
<text class="pcap" x="${vx + vw / 2}" y="${vy + vh - vh * .015}" font-size="${vw * .03}" text-anchor="middle">${pl.n} · ${pl.by}</text>
</svg>`;
  }
  return { svg, list: Object.keys(P).map(k => ({ k, n: P[k].n, by: P[k].by })), P };
})();
