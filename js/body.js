/* Degen: the anatomical figure. Body.svg(map, {labels, id}) where map = {region: sum of signs or null} */
window.Body = (() => {
  // Each region: list of SVG shape strings, and a label anchor [x, y, side]
  const R = {
    brain: { s: ['<path d="M118 58c0-22 15-34 32-34s32 12 32 34c0 9-4 14-10 15-6-4-14-5-22-5s-16 1-22 5c-6-1-10-6-10-15z"/>'], a: [182, 44, 1] },
    eyes: { s: ['<ellipse cx="136" cy="88" rx="8" ry="4.5"/>', '<ellipse cx="164" cy="88" rx="8" ry="4.5"/>'], a: [174, 88, 1] },
    mouth: { s: ['<path d="M146 96l4 12 4-12z"/>', '<path d="M138 114q12 7 24 0q-12 3-24 0z"/>'], a: [126, 110, -1] },
    lungs: { s: ['<path d="M142 168c-14-2-28 8-31 30-3 20-1 42 4 52 8 4 20 1 27-4z"/>', '<path d="M158 168c14-2 28 8 31 30 3 20 1 42-4 52-8 4-20 1-27-4z"/>'], a: [108, 200, -1] },
    heart: { s: ['<path d="M150 206c-4-8-16-8-17 2-1 9 9 17 19 25 7-6 15-13 14-22-1-9-12-10-16-5z"/>'], a: [168, 220, 1] },
    liver: { s: ['<path d="M112 258c10-8 32-10 46-6 2 8-6 18-18 22-12 3-24 0-28-4z"/>'], a: [106, 262, -1] },
    stomach: { s: ['<path d="M166 248c10-4 22 0 24 12 2 14-6 26-20 26-8 0-12-5-10-11 2-5 7-5 9-9 1-5-6-7-5-12z"/>'], a: [194, 262, 1] },
    kidneys: { s: ['<path d="M118 290c-6 0-9 8-8 16 1 9 6 14 12 12 3-1 2-6 0-9-1-4 2-7 1-12-1-4-3-7-5-7z"/>', '<path d="M182 290c6 0 9 8 8 16-1 9-6 14-12 12-3-1-2-6 0-9 1-4-2-7-1-12 1-4 3-7 5-7z"/>', '<path d="M140 350q10-6 20 0q2 10-10 12q-12-2-10-12z"/>'], a: [192, 312, 1] },
    gut: { s: ['<path d="M128 316c0-8 44-8 44 0 0 6-8 6-8 10s10 3 10 10-12 6-16 2c-4 4-14 4-16-2-2 4-14 4-14-4 0-6 8-6 8-10s-8-2-8-6z"/>'], a: [104, 332, -1] },
    muscles: { s: [
      '<ellipse cx="92" cy="212" rx="11" ry="30" transform="rotate(14 92 212)"/>', '<ellipse cx="208" cy="212" rx="11" ry="30" transform="rotate(-14 208 212)"/>',
      '<ellipse cx="76" cy="300" rx="9" ry="28" transform="rotate(8 76 300)"/>', '<ellipse cx="224" cy="300" rx="9" ry="28" transform="rotate(-8 224 300)"/>',
      '<ellipse cx="128" cy="438" rx="15" ry="48" transform="rotate(3 128 438)"/>', '<ellipse cx="172" cy="438" rx="15" ry="48" transform="rotate(-3 172 438)"/>',
      '<ellipse cx="124" cy="540" rx="10" ry="34"/>', '<ellipse cx="176" cy="540" rx="10" ry="34"/>'], a: [186, 430, 1] },
    bones: { s: [
      '<path d="M150 150v220" fill="none" stroke-width="5" stroke-dasharray="7 3"/>',
      '<path d="M120 176q30 10 60 0M116 192q34 12 68 0M114 208q36 13 72 0M114 224q36 13 72 0M118 240q32 11 64 0" fill="none" stroke-width="3"/>',
      '<path d="M128 392l-3 92M172 392l3 92M124 494l-2 86M176 494l2 86" fill="none" stroke-width="4"/>'], a: [122, 480, -1] },
  };
  // silhouette (skin region): head, neck, torso, limbs drawn as round-capped strokes
  const sil = `
    <ellipse cx="150" cy="78" rx="38" ry="47"/>
    <path d="M136 118h28v30h-28z"/>
    <path d="M98 146q52-16 104 0l8 102q-12 54-14 92l8 44H96l8-44q-2-38-14-92z"/>
    <path d="M98 160L82 262 70 360" fill="none" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M202 160l16 102 12 98" fill="none" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M128 380l-3 108-3 96" fill="none" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M172 380l3 108 3 96" fill="none" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="66" cy="384" rx="11" ry="16"/><ellipse cx="234" cy="384" rx="11" ry="16"/>
    <ellipse cx="118" cy="600" rx="20" ry="9"/><ellipse cx="182" cy="600" rx="20" ry="9"/>`;

  const SHORT = { kidneys: 'Kidneys', skin: 'Skin', mouth: 'Mouth' };
  const tone = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'down' : 'mid';

  function svg(map, o = {}) {
    map = map || {};
    const skin = tone(map.skin);
    const reg = Object.entries(R).map(([k, r]) => {
      const t = tone(map[k]);
      return `<g class="rg ${k} ${t} ${o.sel === k ? 'sel' : ''}" data-r="${k}" tabindex="0" role="button" aria-label="${D.REG[k]}">${r.s.join('')}</g>`;
    }).join('');
    const labels = o.labels ? Object.entries(map).filter(([k, v]) => v != null && R[k] || (k === 'skin' && v != null)).map(([k]) => {
      const a = k === 'skin' ? [100, 150, -1] : R[k].a;
      const x2 = a[2] > 0 ? 292 : 8;
      return `<g class="lb ${tone(map[k])}"><line x1="${a[0]}" y1="${a[1]}" x2="${a[2] > 0 ? 250 : 50}" y2="${a[1]}"/><text x="${x2}" y="${a[1] - 5}" text-anchor="${a[2] > 0 ? 'end' : 'start'}">${SHORT[k] || D.REG[k]}</text></g>`;
    }).join('') : '';
    return `<svg class="fig" viewBox="0 0 300 620" ${o.id ? `id="${o.id}"` : ''} role="img" aria-label="Anatomical figure">
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="6" stroke="#2b2520" stroke-width="2"/></pattern>
      </defs>
      <g class="shadow" transform="translate(7 9)">${sil}</g>
      <g class="aura ${skin}">${sil}</g>
      <g class="sil skin" data-r="skin" tabindex="0" role="button" aria-label="Skin and temperature">${sil}</g>
      <g class="hatchl" fill="url(#hatch)" stroke="none">${sil}</g>
      ${reg}
      ${labels}
    </svg>`;
  }
  return { svg, regions: Object.keys(R).concat('skin') };
})();
