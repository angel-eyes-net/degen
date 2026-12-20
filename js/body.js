/* Degen: the anatomical figure, drawn as a flayed dissection plate.
   Body.svg(map, {labels, sel, id}) where map = {region: number (>0 upside, <0 cost, 0 both) or null}.
   Regions: brain eyes mouth lungs heart liver stomach gut kidneys muscles skin bones,
   and muscle groups chest shoulders arms core legs (a group falls back to map.muscles). */
window.Body = (() => {
  let seq = 0;
  const MIR = s => `${s}<g transform="matrix(-1 0 0 1 300 0)">${s}</g>`;

  /* left half silhouette (fascia under the muscles); the right half is mirrored */
  const HEAD = 'M150 16C125 16 109 34 109 60C109 80 114 95 126 104L132 120L150 120Z';
  const SIL = 'M150 112L132 112L132 118C118 124 104 126 92 130C78 134 71 147 71 164C69 190 65 220 63 248C61 272 57 300 55 330C54 345 53 352 51 361C45 373 45 392 53 401C59 405 66 399 68 389C70 373 72 361 74 351C78 321 82 297 86 271C88 256 90 246 92 237C94 221 96 206 98 192C100 202 104 232 107 262C109 286 105 302 103 322C99 342 99 362 103 382C107 421 109 451 111 471C109 501 105 531 109 561C111 581 111 595 111 605C103 615 99 625 111 629L138 629C140 619 138 605 136 595C134 571 136 541 138 511C140 491 140 481 140 471C142 441 146 401 148 368L150 362Z';

  /* muscles: [group, path, fibre angle] (left side) */
  const MUS = [
    ['shoulders', 'M133 118C121 126 104 128 94 131C108 136 124 139 141 141C146 134 148 127 150 121Z', -8],
    ['shoulders', 'M94 131C80 134 72 148 72 166C72 183 78 197 86 207C92 190 98 170 104 151C104 141 100 134 94 131Z', 80],
    ['chest', 'M104 143C114 141 124 141 121 147C119 160 118 176 119 194C112 198 106 198 100 195C96 180 98 160 104 143Z', 20],
    ['arms', 'M86 207C80 223 78 241 80 257C86 263 92 259 94 247C96 231 96 215 92 201Z', 84],
    ['arms', 'M72 196C68 216 65 236 64 250L78 256C78 236 80 220 84 204Z', 86],
    ['arms', 'M64 262C62 290 58 318 55 346L62 348C66 320 70 290 74 262Z', 82],
    ['arms', 'M76 262C74 292 68 322 64 349L73 350C77 322 82 294 87 268C84 262 80 260 76 262Z', 76],
    ['shoulders', 'M130 108C134 118 140 128 147 136L143 138C137 128 131 118 127 110Z', 60],
    ['core', 'M104 200C110 204 116 208 119 212L119 322C112 318 107 312 104 302C106 272 108 232 104 200Z', 70],
    ['core', 'M106 205L117 208L116 216L105 213ZM107 220L118 223L117 231L107 228ZM108 236L119 239L118 247L108 244Z', 30],
    ['legs', 'M117 362C113 392 115 432 127 463C135 441 139 401 137 364Z', 88],
    ['legs', 'M103 374C99 402 101 442 111 467C115 441 113 401 111 370Z', 86],
    ['legs', 'M135 421C145 433 145 457 135 469C129 461 129 441 135 421Z', 70],
    ['legs', 'M137 366C141 384 146 400 147 418L141 440C139 420 138 392 137 366Z', 70],
    ['legs', 'M113 491C109 521 109 561 115 591C119 561 123 521 121 491Z', 90],
    ['legs', 'M110 492C107 520 107 552 110 586L113 588C112 560 111 520 113 492Z', 92],
    ['legs', 'M123 487C135 501 137 531 131 561C127 541 125 511 123 487Z', 95],
  ];
  const SART = 'M107 342C116 380 128 428 139 470';
  const VEINS = 'M85 214C80 242 74 272 66 334M142 384C140 424 138 470 132 520C128 560 124 588 124 602M97 150C99 170 101 178 104 196';
  const ARTS = 'M88 220C84 250 80 280 72 330M134 380C132 420 130 460 126 500';

  const RIBS = Array.from({ length: 7 }, (_, i) => { const y = 152 + i * 13.5; return `M148 ${y}C138 ${y + 2} 127 ${y + 9} ${123 + i * 0.4} ${y + 22}`; }).join('');
  const gyri = 'M120 44c4-6 8-2 12-8s8 0 12-6M116 52c6-4 10 0 14-6s8-2 14-4M128 30c4 4 8-2 12 2s6-2 10 0';

  function fibres(id, d, ang, k) {
    const lines = Array.from({ length: 34 }, (_, i) => `M-60 ${(i * 3.4 - 58).toFixed(1)}H60`).join('');
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="f" d="${d}"/><g clip-path="url(#${id})"><g transform="translate(${k[0].toFixed(1)} ${k[1].toFixed(1)}) rotate(${ang})"><path class="fib" d="${lines}"/></g></g><path class="edge" d="${d}"/>`;
  }
  const centre = d => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number); let x = 0, y = 0, c = 0; for (let i = 0; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; c++; } return [x / c, y / c]; };

  const ANCH = {
    brain: [166, 52, 1], eyes: [158, 86, 1], mouth: [140, 110, -1], skin: [100, 132, -1], lungs: [128, 196, -1], heart: [168, 208, 1],
    muscles: [84, 236, -1], liver: [128, 262, -1], stomach: [176, 270, 1], kidneys: [176, 302, 1], gut: [134, 312, -1], bones: [128, 476, -1],
    chest: [180, 170, 1], shoulders: [84, 150, -1], arms: [80, 262, -1], core: [184, 290, 1], legs: [120, 430, -1],
  };
  const SHORT = { kidneys: 'Kidneys', skin: 'Skin', mouth: 'Mouth' };
  const NAMES = { chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms', core: 'Core', legs: 'Legs' };
  const GROUPS = ['chest', 'shoulders', 'arms', 'core', 'legs'];
  const HT = 'translate(150 118) scale(.8) translate(-150 -118)';
  const tone = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'down' : 'mid';

  function svg(map, o = {}) {
    map = map || {};
    const p = 'b' + (++seq) + '_';
    const T = k => tone(map[k]);
    const rg = (k, inner) => `<g class="rg ${k} ${T(k)} ${o.sel === k ? 'sel' : ''}" data-r="${k}" tabindex="0" role="button" aria-label="${(D.REG[k] || NAMES[k] || k)}">${inner}</g>`;

    const muscleGroup = g => {
      const t = tone(map[g] != null ? map[g] : map.muscles);
      const parts = MUS.map((m, i) => m[0] === g ? fibres(`${p}m${i}`, m[1], m[2], centre(m[1])) : '').join('');
      return `<g class="rg mus ${g} ${t} ${o.sel === g || o.sel === 'muscles' ? 'sel' : ''}" data-r="muscles" data-g="${g}" tabindex="0" role="button" aria-label="${NAMES[g]}">${MIR(parts + (g === 'legs' ? `<path class="sart" d="${SART}"/><path class="tend" d="M118 600l-4 24M124 600l-1 26M130 600l2 24"/>` : g === 'arms' ? `<path class="tend" d="M57 362l-5 30M61 364l-2 34M65 363l1 30"/>` : ''))}</g>`;
    };

    const labels = o.labels ? Object.keys(map).filter(k => map[k] != null && ANCH[k] && !(k === 'muscles' && GROUPS.some(g => map[g] != null))).map(k => {
      const a = ANCH[k], right = a[2] > 0;
      return `<g class="lb ${T(k)}"><circle cx="${a[0]}" cy="${a[1]}" r="2.2"/><line x1="${a[0]}" y1="${a[1]}" x2="${right ? 252 : 48}" y2="${a[1]}"/><text x="${right ? 294 : 6}" y="${a[1] - 5}" text-anchor="${right ? 'end' : 'start'}">${SHORT[k] || NAMES[k] || D.REG[k]}</text></g>`;
    }).join('') : '';

    return `<svg class="fig real" viewBox="0 0 300 640" ${o.id ? `id="${o.id}"` : ''} role="img" aria-label="Flayed anatomical figure">
<defs>
  <radialGradient id="${p}halo" cx="50%" cy="42%" r="55%"><stop offset="0" stop-color="#3a2a1e" stop-opacity=".55"/><stop offset="1" stop-color="#0b0a09" stop-opacity="0"/></radialGradient>
  <linearGradient id="${p}fas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6e4a3c"/><stop offset="1" stop-color="#2e1a14"/></linearGradient>
  <pattern id="${p}alv" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.4" fill="#2b0f12" opacity=".55"/></pattern>
  <radialGradient id="${p}eye" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e6dccb"/><stop offset=".7" stop-color="#b9a891"/><stop offset="1" stop-color="#6a5442"/></radialGradient>
</defs>
<ellipse cx="150" cy="300" rx="150" ry="300" fill="url(#${p}halo)"/>
<text class="plate" x="8" y="634">Fig. I · the vessel, opened</text>
<g transform="translate(5 7)" class="shadow">${MIR(`<path d="${SIL}"/>`)}<g transform="${HT}">${MIR(`<path d="${HEAD}"/>`)}</g></g>
${rg('skin', MIR(`<path class="f fas" d="${SIL}" fill="url(#${p}fas)"/>`) + `<g transform="${HT}">${MIR(`<path class="f fas" d="${HEAD}" fill="url(#${p}fas)"/>`)}</g>` +
  MIR(`<path class="f flap" d="M121 148C110 150 101 158 98 170C104 166 110 166 115 170C112 160 116 152 121 148Z"/><path class="f flap" d="M120 300C110 306 104 318 104 330C110 324 116 324 121 328C118 318 118 308 120 300Z"/>`))}
${GROUPS.map(muscleGroup).join('')}
<g class="vein">${MIR(`<path d="${VEINS}"/>`)}</g><g class="art">${MIR(`<path d="${ARTS}"/>`)}</g>
<path class="cav" d="M150 138C132 138 121 149 119 167C117 219 115 279 121 329C129 347 171 347 179 329C185 279 183 219 181 167C179 149 168 138 150 138Z"/>
${rg('lungs', MIR(`<path class="f" d="M147 150C131 150 123 164 122 186C121 214 123 236 129 246C137 248 144 242 146 236Z"/><path class="tex" d="M147 150C131 150 123 164 122 186C121 214 123 236 129 246C137 248 144 242 146 236Z" fill="url(#${p}alv)"/><path class="ln" d="M140 162C134 178 132 200 134 224M128 196c4 2 8 2 12-2"/>`))}
${rg('bones', MIR(`<path class="bone" d="${RIBS}"/><path class="bone thick" d="M148 137C130 133 112 135 95 133"/>`) + `<path class="f bonef" d="M147 141H153V188L150 192L147 188Z"/><ellipse class="f bonef" cx="127" cy="474" rx="8" ry="10"/><ellipse class="f bonef" cx="173" cy="474" rx="8" ry="10"/>`)}
${rg('heart', `<path class="f" d="M151 194C147 184 159 176 167 182C177 188 177 205 167 217C161 225 153 231 149 236C143 226 139 214 141 204C143 196 147 192 151 194Z"/><path class="ves" d="M154 190C151 170 162 162 170 170M147 192C145 178 140 170 134 168M158 188C162 176 172 174 176 180"/><path class="ln" d="M156 200C160 210 158 220 152 228M146 206c4 2 8 2 10 6"/>`)}
${rg('liver', `<path class="f" d="M121 248C134 243 157 245 165 252C161 266 147 275 132 277C124 275 119 263 121 248Z"/><path class="ln" d="M130 252C138 260 148 262 158 256"/>`)}
${rg('stomach', `<path class="f" d="M161 254C173 248 183 258 181 272C179 286 167 292 157 288C151 284 155 276 161 272C165 268 159 262 161 254Z"/><path class="ln" d="M166 262c6 4 8 12 4 20"/>`)}
${rg('gut', `<path class="colon" d="M127 331V291C127 285 133 283 141 283H161C169 283 174 287 174 293V331"/><path class="si" d="M134 293c8-6 16 6 24 0s12 6 10 12-14 4-20 8-16-2-18 6 10 10 18 6 20 2 18 10-12 6-20 6"/><path class="si" d="M140 302c6 4 14-2 18 4M138 318c6-2 10 4 16 0"/>`)}
${rg('kidneys', MIR(`<path class="f" d="M125 288C119 288 116 296 117 304C118 313 123 318 129 316C132 315 131 310 129 307C128 303 131 300 130 295C129 291 127 288 125 288Z"/>`) + `<path class="f" d="M141 334Q150 328 159 334Q160 344 150 346Q140 344 141 334Z"/>`)}
${MIR(`<g class="pin"><line x1="104" y1="162" x2="96" y2="150"/><circle cx="96" cy="150" r="2.6"/></g><g class="pin"><line x1="110" y1="322" x2="100" y2="314"/><circle cx="100" cy="314" r="2.6"/></g>`)}
<path class="drip" d="M134 344c1 6 2 12 0 18-2-6-1-12 0-18zM163 346c1 4 2 9 0 13-2-4-1-9 0-13zM150 347c1 8 2 16 0 24-2-8-1-16 0-24z"/>
<g transform="${HT}">${MIR(`<path class="f tmp" d="M112 58C109 70 111 83 118 91C124 81 126 67 124 57Z"/><path class="f tmp" d="M116 89C116 101 122 111 130 115C132 105 130 95 124 87Z"/><circle class="orb" cx="134" cy="78" r="11.5"/><path class="zyg" d="M120 86C124 95 128 102 133 106"/><path class="sock" d="M134 66C124 66 121 74 122 80C124 88 132 91 140 89C146 87 147 79 145 73C143 68 139 66 134 66Z"/><path class="nose" d="M150 82L141 99C145 101 150 101 150 101Z"/><path class="jaw" d="M126 104C130 116 138 124 150 125"/>`)}
${rg('brain', MIR(`<path class="f" d="M150 18C128 18 112 32 112 56C124 50 138 48 150 48Z"/><path class="gy" d="${gyri}"/>`) + MIR(`<path class="bone thick" d="M111 58C125 50 139 49 150 49"/>`))}
${rg('eyes', MIR(`<circle class="f eyeb" cx="134" cy="78" r="6.2" fill="url(#${p}eye)"/><path class="vs" d="M128 78c1.5 0 2.5-1 3.5 0M129 74.5c1.5 1 2.5 1.5 3.5 1.5M139.5 82c-1-1-2-1.5-3.5-1.5M130 82c1-.5 2-.5 3 .5"/><circle class="iris" cx="136.4" cy="79" r="2.6"/><circle cx="136.6" cy="79.2" r="1.2" fill="#000"/>`))}
${rg('mouth', `<path class="f gum" d="M131 104C140 102 160 102 169 104L168 108C158 107 142 107 132 108Z"/><path class="f gum" d="M133 114C142 116 158 116 167 114L166 118C156 120 144 120 134 118Z"/><path class="teeth" d="${Array.from({ length: 9 }, (_, i) => `M${(134.5 + i * 3.6).toFixed(1)} 107v5.2h2.9v-5.2zM${(135 + i * 3.4).toFixed(1)} 113.2v-4.4h2.6v4.4z`).join('')}"/>`)}
</g>
${labels}
</svg>`;
  }
  return { svg, groups: GROUPS, names: NAMES };
})();
