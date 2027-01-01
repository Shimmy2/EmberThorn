// All graphics are vector drawings, turned into textures when the game starts.
// To change how something looks, edit its paths here. (0,0) is the point that stands on the map.
const TW = 96, TH = 48, WALL_H = 118, LOW_H = 22;

const GLOW = { fire: '#ff8a2a', storm: '#6d8dff', ice: '#7fd8ff', soul: '#b98aff', thorn: '#e0708a', emerald: '#1fd68a', holy: '#ffd968', venom: '#9cf04a', blood: '#ff3b30', white: '#ffffff' };
const INK = '#07080c';
const gradDefs = '<defs>' + Object.entries(GRADS).map(([k, [a, b]]) =>
  `<linearGradient id="${k}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('') + '</defs>';

const P = (d, f = 'none', s = INK, w = 3, x = '') =>
  `<path d="${d}" fill="${GRADS[f] ? `url(#${f})` : f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd" ${x}/>`;
const circ = (x, y, r, f, s = INK, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GRADS[f] ? `url(#${f})` : f}" stroke="${s}" stroke-width="${w}"/>`;
const iconPaths = k => ICONS[k].L.map(l => P(...l)).join('');
// Icon as an <svg> string, for the pack and the hotbar
const iconSVG = k => `<svg aria-hidden="true" viewBox="-4 -4 ${ICONS[k].w * 100 + 8} ${ICONS[k].h * 100 + 8}">${gradDefs}${iconPaths(k)}</svg>`;

const ART = {};   // key -> { ox, oy, s } : origin and the scale the texture was drawn at
const SHEET = []; // queue of drawings
// box = [x, y, w, h] in drawing units; s = pixels per drawing unit
function draw(key, box, s, body) { SHEET.push({ key, box, s, body }); }

// ---- hero, in parts so that it can be animated
draw('h-legL', [-34, 0, 40, 74], 1.3, P('M-18 2 L-22 62 H-4 L0 12 Z', 'dsteel') + P('M-24 50 H-3', 'none', '#8d7a4c', 4));
draw('h-legR', [-6, 0, 40, 74], 1.3, P('M0 12 L6 62 H24 L18 2 Z', 'dsteel') + P('M5 50 H25', 'none', '#8d7a4c', 4));
draw('h-cape', [-80, -66, 130, 142], 1.3, P('M-22 -58 C-62 -20 -74 34 -66 62 L-44 52 L-30 70 L-8 58 L14 70 L40 56 C46 20 38 -30 22 -58 Z', 'blood'));
const shoulders = P('M-18 -60 C-50 -66 -56 -38 -46 -30 C-36 -34 -24 -38 -18 -44 Z M18 -60 C50 -66 56 -38 46 -30 C36 -34 24 -38 18 -44 Z', 'steel');
const arms = P('M24 -44 C46 -38 52 -18 46 -6 L34 -4 L22 -26 Z', 'dsteel') + P('M-24 -44 C-46 -36 -50 -10 -38 6 L-26 2 L-20 -26 Z', 'dsteel');
const plume = P('M0 -106 C-8 -128 -36 -122 -42 -96 C-28 -104 -14 -102 0 -98 Z', 'blood');
draw('h-front', [-62, -134, 124, 194], 1.3,
  P('M-24 -54 H24 L28 -10 L20 24 H-20 L-28 -10 Z', 'dsteel') + P('M0 -50 V20 M-22 -14 C-8 -4 8 -4 22 -14', 'none', '#8d7a4c', 3) + P('M-11 8 H11 L7 46 L0 54 L-7 46 Z', 'blood') + P('M-23 4 H23 V13 H-23 Z', 'gold') + arms + shoulders +
  P('M-18 -82 C-20 -116 20 -116 18 -82 L14 -60 L0 -50 L-14 -60 Z', 'steel') + P('M-14 -82 H14 L10 -74 H2 L0 -60 L-2 -74 H-10 Z', '#120a08', INK, 2) + P('M-9 -79 H-3 M3 -79 H9', 'none', '#ffb040', 3) + plume);
draw('h-back', [-76, -134, 152, 212], 1.3,
  P('M-24 -54 H24 L28 -10 L20 24 H-20 L-28 -10 Z', 'dsteel') + arms +
  P('M-24 -58 C-50 -14 -58 34 -54 60 L-34 50 L-18 68 L0 56 L18 68 L34 50 L54 60 C58 34 50 -14 24 -58 Z', 'blood') + P('M-12 -40 C-20 0 -24 30 -22 50 M10 -40 C18 0 22 30 20 52', 'none', '#2a070c', 4) + shoulders +
  P('M-18 -82 C-20 -116 20 -116 18 -82 L14 -58 H-14 Z', 'steel') + P('M0 -106 V-62', 'none', '#4b5666', 4) + plume);

// your friend's hero wears emerald
for (const q of SHEET.filter(q => /^h-(cape|front|back)$/.test(q.key))) draw(q.key + '2', q.box, q.s, q.body.replaceAll('url(#blood)', 'url(#emerald)'));

// ---- items (used in hand, on the ground and while orbiting)
for (const k in ICONS) draw('i-' + k, [-4, -4, ICONS[k].w * 100 + 8, ICONS[k].h * 100 + 8], .6, iconPaths(k));

// ---- enemies: legs are separate, `b` is the body, `a` the weapon arm
const bone = '#c9bd9a';
draw('skel-l', [-26, 16, 34, 56], 1.2, P('M-10 24 L-16 62 M-22 64 H-10', 'none', INK, 11) + P('M-10 24 L-16 62 M-22 64 H-10', 'none', bone, 6));
draw('skel-r', [-4, 16, 34, 56], 1.2, P('M10 24 L16 62 M12 64 H24', 'none', INK, 11) + P('M10 24 L16 62 M12 64 H24', 'none', bone, 6));
const skelBody = cloth => P('M-20 10 H20 L26 42 L12 34 L4 48 L-8 34 L-24 44 Z', cloth) + P('M0 -36 V14 M-20 -32 C-8 -24 8 -24 20 -32 M-20 -20 C-8 -11 8 -11 20 -20 M-16 -8 C-6 0 6 0 16 -8 M-22 -36 L-36 -12 L-26 8 M22 -36 L40 -18 L50 -8', 'none', INK, 12) +
  P('M0 -36 V14 M-22 -36 L-36 -12 L-26 8 M22 -36 L40 -18 L50 -8', 'none', '#cfc4a3', 7) + P('M-20 -32 C-8 -24 8 -24 20 -32 M-20 -20 C-8 -11 8 -11 20 -20 M-16 -8 C-6 0 6 0 16 -8', 'none', '#e2d8b8', 5) + `<g transform="translate(-26 -86) scale(.52)">${iconPaths('skull')}</g>`;
draw('skel-b', [-48, -92, 108, 146], 1.2, skelBody('#4a2a2c') + circ(-8, -61, 3.5, '#ff5a3c', 'none') + circ(8, -61, 3.5, '#ff5a3c', 'none'));
draw('skel-a', [-18, -86, 36, 98], 1.2, P('M0 -80 L7 -64 L5 -8 H-5 L-7 -64 Z', 'dsteel') + P('M-14 -8 H14', 'none', '#8d7a4c', 7) + P('M0 -6 V6', 'none', '#4a2a2c', 6));
draw('thrall-b', [-48, -92, 108, 146], 1.2, skelBody('#2c1a4a') + circ(-8, -61, 4.5, '#b98aff', 'none') + circ(8, -61, 4.5, '#b98aff', 'none'));
draw('cult-b', [-52, -104, 104, 178], 1.2, P('M-16 -66 C-40 -40 -44 30 -42 62 L-26 54 L-12 68 L4 58 L20 68 L40 58 C42 20 36 -44 16 -66 Z', '#2c1a3a') + P('M-14 -50 C-24 0 -22 30 -18 56 M12 -50 C22 0 20 30 18 56', 'none', '#170c22', 4) +
  P('M-26 -52 C-32 -96 -6 -100 2 -98 C28 -94 30 -66 24 -50 C10 -38 -14 -38 -26 -52 Z', '#3d2450') + P('M-14 -58 C-16 -84 16 -84 14 -58 C6 -46 -8 -46 -14 -58 Z', '#0a0610', INK, 2) + circ(-6, -64, 3.5, '#ff9a3c', 'none') + circ(7, -64, 3.5, '#ff9a3c', 'none') + P('M-20 -36 L0 -20 L20 -36 L14 -8 H-14 Z', '#8a5414') + P('M0 -30 V-12 M-8 -22 H8', 'none', '#ffd070', 3));
draw('cult-a', [-18, -104, 36, 134], 1.2, P('M0 -70 V24', 'none', INK, 9) + P('M0 -70 V24', 'none', '#6b4527', 5) + P('M0 -100 C14 -84 14 -74 0 -66 C-14 -74 -14 -84 0 -100 Z', 'fire'));
draw('imp-b', [-50, -74, 100, 132], 1.2, P('M-14 20 L-20 48 L-8 46 L-2 24 M14 20 L20 48 L8 46 L2 24', '#571a10') + P('M-22 -16 C-44 -40 -48 -20 -44 6 C-36 -6 -30 0 -20 4 Z M22 -16 C44 -40 48 -20 44 6 C36 -6 30 0 20 4 Z', '#3a0f0c') + P('M-20 -12 C-18 -30 18 -30 20 -12 C24 14 14 30 0 30 C-14 30 -24 14 -20 -12 Z', '#7a2312') +
  P('M-16 -34 C-30 -44 -28 -62 -18 -70 C-18 -56 -10 -52 -6 -48 Z M16 -34 C30 -44 28 -62 18 -70 C18 -56 10 -52 6 -48 Z', 'bone') + P('M-22 -34 C-22 -56 22 -56 22 -34 C20 -14 -20 -14 -22 -34 Z', '#96301a') + P('M-14 -38 L-4 -33 M14 -38 L4 -33', 'none', '#ffe08a', 5) + P('M-9 -24 L-4 -20 L0 -24 L4 -20 L9 -24', 'none', '#ffb13b', 3) + P('M-8 2 L2 10 L-4 20', 'none', '#ff7a2a', 4));
const bruteLegs = P('M-40 30 L-54 88 H-18 L-8 44 L10 44 L20 88 H56 L42 30 Z', 'stone');
const bruteBody = (lava, hot) => P('M-34 -62 C-96 -70 -108 -20 -98 20 L-106 62 L-84 74 L-66 60 L-62 14 L-44 -8 Z M34 -62 C96 -70 108 -20 98 20 L106 62 L84 74 L66 60 L62 14 L44 -8 Z', 'stone') + P('M-46 -62 C-20 -84 20 -84 46 -62 C64 -20 54 30 40 46 C14 58 -14 58 -40 46 C-54 30 -64 -20 -46 -62 Z', 'stone') +
  P('M-30 -30 L-12 -10 L-22 12 L-4 34 M28 -34 L14 -12 L24 6 M-84 -20 L-76 4 L-88 26 M84 -24 L78 2 L88 22', 'none', lava, 6) + P('M-30 -30 L-12 -10 L-22 12 L-4 34 M28 -34 L14 -12 L24 6', 'none', hot, 2);
const bruteHead = P('M-24 -76 C-28 -104 28 -104 24 -76 L16 -50 H-16 Z', 'stone') + P('M-20 -92 C-58 -96 -60 -128 -44 -142 C-44 -120 -26 -112 -8 -104 Z M20 -92 C58 -96 60 -128 44 -142 C44 -120 26 -112 8 -104 Z', 'bone') + P('M-15 -78 L-4 -73 M15 -78 L4 -73', 'none', '#ffd24a', 5) + P('M-10 -58 L-6 -64 L-2 -58 L2 -64 L6 -58 L10 -64', 'none', '#ffe08a', 3);
draw('brute-l', [-60, 24, 122, 70], 1, bruteLegs);
draw('brute-b', [-114, -148, 228, 228], 1, bruteBody('#ff7a2a', '#ffe08a') + bruteHead);
draw('boss-l', [-60, 24, 122, 70], 2, bruteLegs);
draw('boss-b', [-130, -206, 260, 290], 2, P('M-60 -50 C-120 -96 -124 -40 -126 -10 L-100 -36 Z M60 -50 C120 -96 124 -40 126 -10 L100 -36 Z', 'dsteel') + bruteBody('#ff4a1a', '#fff0a0') +
  P('M-24 -76 C-28 -108 28 -108 24 -76 L14 -46 H-14 Z', 'dsteel') + P('M-18 -94 C-70 -92 -84 -140 -62 -184 C-60 -144 -36 -124 -6 -108 Z M18 -94 C70 -92 84 -140 62 -184 C60 -144 36 -124 6 -108 Z', 'bone') + P('M-16 -104 L-20 -134 L-8 -116 L0 -150 L8 -116 L20 -134 L16 -104 Z', 'gold') + P('M-16 -80 L-4 -74 M16 -80 L4 -74', 'none', '#ffe98a', 6) + P('M-10 -58 L-6 -66 L-2 -58 L2 -66 L6 -58 L10 -66', 'none', '#ff8a2a', 3) +
  P('M-26 6 L0 -14 L26 6 L14 34 L0 44 L-14 34 Z', 'gold') + P('M0 -6 C14 10 12 26 0 34 C-12 26 -14 10 0 -6 Z', 'fire'));

// second wave of creatures
draw('arch-b', [-48, -96, 108, 150], 1.2, skelBody('#26384a') + P('M-28 -50 C-36 -96 -6 -98 2 -96 C28 -94 32 -70 26 -48 L16 -56 C18 -84 -16 -84 -16 -56 Z', '#2f4a5c') + circ(-8, -61, 3.5, '#8fd0ff', 'none') + circ(8, -61, 3.5, '#8fd0ff', 'none'));
draw('arch-a', [-20, -56, 46, 112], 1.2, P('M-4 -50 C26 -30 26 30 -4 50', 'none', INK, 10) + P('M-4 -50 C26 -30 26 30 -4 50', 'none', '#a66a38', 6) + P('M-4 -50 L-14 0 L-4 50', 'none', '#d9d2bd', 2));
draw('wraith-b', [-54, -96, 108, 166], 1.2, P('M-26 -60 C-54 -30 -46 20 -36 60 L-22 44 L-10 62 L2 46 L14 62 L24 42 L38 56 C46 14 52 -32 26 -60 Z', '#35507a') + P('M-28 -50 C-34 -98 34 -98 28 -50 C22 -28 -22 -28 -28 -50 Z', '#6f9ac8') + P('M-16 -56 C-16 -76 16 -76 16 -56 C14 -38 -14 -38 -16 -56 Z', '#0a1020', INK, 2) + P('M-10 -58 L-4 -54 M10 -58 L4 -54', 'none', '#bff0ff', 5) + P('M-38 -14 L-52 6 L-40 2 L-44 16 M38 -14 L52 6 L40 2 L44 16', 'none', '#9cc8f0', 5));
draw('craw-b', [-58, -50, 116, 96], 1.2, P('M-20 0 L-46 -24 L-54 30 M-16 8 L-34 -8 L-36 40 M20 0 L46 -24 L54 30 M16 8 L34 -8 L36 40', 'none', INK, 11) + P('M-20 0 L-46 -24 L-54 30 M-16 8 L-34 -8 L-36 40 M20 0 L46 -24 L54 30 M16 8 L34 -8 L36 40', 'none', '#6b4060', 6) + P('M-26 4 C-28 -34 28 -34 26 4 C22 26 -22 26 -26 4 Z', '#4a2a48') + P('M-16 -18 L-22 -38 L-6 -24 L0 -44 L6 -24 L22 -38 L16 -18 Z', '#6f8f3a') + circ(-9, 4, 4, '#d4ff6a', 'none') + circ(9, 4, 4, '#d4ff6a', 'none') + P('M-8 16 L-3 22 M8 16 L3 22', 'none', '#f4ecd4', 4));
draw('bishop-b', [-80, -150, 160, 224], 2, P('M-26 -60 C-64 -30 -60 34 -56 66 L-34 56 L-16 72 L4 60 L24 72 L54 62 C60 24 58 -34 26 -60 Z', '#3a1420') + P('M-16 -46 H16 L22 64 L4 58 L-14 66 Z', '#d9cba8') + P('M0 -34 V40 M-10 -16 H10 M-8 8 H8', 'none', '#8a5414', 5) + P('M-24 -62 C-64 -70 -72 -40 -58 -28 C-44 -34 -32 -42 -22 -48 Z M24 -62 C64 -70 72 -40 58 -28 C44 -34 32 -42 22 -48 Z', 'gold') + `<g transform="translate(-34 -114) scale(.68)">${iconPaths('skull')}</g>` + circ(-11, -81, 5, '#b98aff', 'none') + circ(11, -81, 5, '#b98aff', 'none') + P('M-30 -100 L-22 -142 L0 -148 L22 -142 L30 -100 C12 -110 -12 -110 -30 -100 Z', 'gold') + P('M0 -140 V-110 M-10 -126 H10', 'none', '#7c1f22', 5));
draw('bishop-a', [-34, -140, 68, 214], 2, P('M0 -96 V70', 'none', INK, 12) + P('M0 -96 V70', 'none', '#8a5414', 7) + P('M0 -98 C-30 -98 -30 -134 0 -134 C26 -134 24 -106 8 -108', 'none', INK, 14) + P('M0 -98 C-30 -98 -30 -134 0 -134 C26 -134 24 -106 8 -108', 'none', '#ffe08a', 8) + circ(-2, -116, 7, 'soul'));
draw('briar-b', [-130, -150, 260, 240], 2, P('M-50 50 C-110 60 -124 10 -96 -30 M50 50 C110 60 124 10 96 -30 M-60 20 C-120 0 -110 -60 -70 -84 M60 20 C120 0 110 -60 70 -84 M-30 60 C-60 90 -100 80 -112 66 M30 60 C60 90 100 80 112 66', 'none', INK, 22) + P('M-50 50 C-110 60 -124 10 -96 -30 M50 50 C110 60 124 10 96 -30 M-60 20 C-120 0 -110 -60 -70 -84 M60 20 C120 0 110 -60 70 -84 M-30 60 C-60 90 -100 80 -112 66 M30 60 C60 90 100 80 112 66', 'none', '#4f6a2c', 14) +
  P('M-96 -30 L-106 -48 L-84 -38 Z M96 -30 L106 -48 L84 -38 Z M-70 -84 L-78 -104 L-56 -88 Z M70 -84 L78 -104 L56 -88 Z', 'bone') + P('M-64 10 C-70 -60 70 -60 64 10 C60 70 -60 70 -64 10 Z', '#5a2450') + P('M-58 -18 C-80 -70 -40 -96 -22 -66 C-26 -110 26 -110 22 -66 C40 -96 80 -70 58 -18 C30 -44 -30 -44 -58 -18 Z', '#a83a6a') + P('M-46 12 C-30 -8 30 -8 46 12 C30 50 -30 50 -46 12 Z', '#16060f') + P('M-36 8 L-28 24 L-20 4 L-10 24 L0 2 L10 24 L20 4 L28 24 L36 8 M-24 34 L-16 20 L-6 36 L4 20 L14 36 L22 22', 'none', '#f4ecd4', 6) + circ(-24, -26, 8, '#d4ff6a') + circ(24, -26, 8, '#d4ff6a') + circ(0, -38, 6, '#d4ff6a'));

// ---- props
const flame = P('M0 -74 C24 -44 26 -34 20 -12 H-20 C-26 -30 -10 -40 0 -74 Z', 'fire', 'none', 0) + P('M2 -46 C12 -30 12 -22 8 -12 H-8 C-12 -24 -2 -30 2 -46 Z', '#fff3b8', 'none', 0);
draw('flame', [-28, -76, 56, 68], 1.2, flame);
draw('brazier', [-32, -20, 64, 72], 1.2, P('M-22 -12 H22 L12 8 H-12 Z M-4 8 H4 L10 46 H-10 Z', 'dsteel'));
// the three ember braziers: a bowl held by claws
draw('ember', [-62, -76, 124, 132], 1.2, P('M-38 44 C-60 10 -44 -22 -54 -54 C-34 -34 -30 -20 -30 2 Z M38 44 C60 10 44 -22 54 -54 C34 -34 30 -20 30 2 Z M-50 4 L-60 -4 M50 4 L60 -4 M-44 -18 L-36 -34 M44 -18 L36 -34', '#2c1f26', INK, 4) +
  P('M-40 -20 H40 L26 12 H-26 Z', 'dsteel', '#a9803c', 5) + P('M-8 12 H8 L16 38 H34 V50 H-34 V38 H-16 Z', 'stone') + P('M0 -14 L8 -4 L0 6 L-8 -4 Z', 'fire', INK, 2));
const chestBase = P('M-38 -4 H38 V30 H-38 Z', 'wood') + P('M-38 -4 V30 M38 -4 V30 M-20 -4 V30 M20 -4 V30', 'none', '#a9803c', 5);
draw('chest', [-46, -44, 92, 82], 1.2, chestBase + P('M-40 -4 C-42 -38 42 -38 40 -4 Z', 'wood') + P('M-20 -4 V-28 M20 -4 V-28 M-40 -4 H40', 'none', '#a9803c', 5) + P('M-8 -10 H8 V8 H-8 Z', 'gold'));
draw('chest-open', [-46, -64, 92, 102], 1.2, P('M-40 -6 L-36 -56 H36 L40 -6 Z', '#3f2110') + P('M-34 -10 H34 V0 H-34 Z', '#120a06') + chestBase + P('M-30 -4 C-16 -16 14 -16 30 -4 Z', 'gold', '#8a5414', 2));
draw('urn', [-26, -40, 52, 66], 1.2, P('M-10 -34 H10 L8 -24 C26 -14 24 12 10 20 H-10 C-24 12 -26 -14 -8 -24 Z', '#6b4b3a') + P('M-17 -10 H17 M-18 0 H18', 'none', '#b98a5a', 3));
draw('bones', [-34, -22, 68, 40], 1.1, P('M-24 4 L2 12 M-16 12 L14 -2', 'none', INK, 9) + P('M-24 4 L2 12 M-16 12 L14 -2', 'none', bone, 5) + `<g transform="translate(-4 -16) scale(.3)">${iconPaths('skull')}</g>`);
draw('candle', [-22, -40, 44, 54], 1.2, P('M-14 -8 H-4 V8 H-14 Z M0 -18 H9 V8 H0 Z', '#d9cba8', INK, 2) + P('M-9 -22 C-4 -14 -6 -10 -9 -9 C-12 -10 -14 -14 -9 -22 Z M5 -34 C10 -25 8 -21 5 -19 C2 -21 0 -25 5 -34 Z', 'fire', 'none', 0) + P('M-18 8 C-8 14 8 14 14 8', 'none', '#b7a783', 5));
// brambles: dry brown thorns with roses, for the Briar Hollows
const vine = 'M-54 18 C-44 -40 -10 -56 6 -20 C18 8 40 -4 50 -44 M-40 20 C-20 -14 20 -30 46 18', barbs = 'M-50 -6 L-66 -20 L-46 -20 Z M-24 -40 L-28 -64 L-12 -44 Z M10 -12 L26 -32 L22 -6 Z M40 -12 L60 -14 L46 -28 Z M-10 -8 L-18 -28 L0 -14 Z M26 -8 L36 -24 L36 0 Z';
const rose = (x, y, r) => circ(x, y, r, 'rose', INK, 2) + P(`M${x - r * .5} ${y + r * .2} C${x - r * .5} ${y - r * .7} ${x + r * .6} ${y - r * .6} ${x + r * .4} ${y + r * .1} C${x + r * .2} ${y + r * .6} ${x - r * .2} ${y + r * .4} ${x} ${y}`, 'none', '#5a0a1e', 1.5);
draw('thorns', [-70, -74, 140, 104], 1.1, P(vine, 'none', INK, 15) + P(barbs, 'thorn', INK, 4) + P(vine, 'none', '#6b3d26', 9) + P(vine, 'none', '#b07a4e', 2.5) + rose(-44, -20, 9) + rose(6, -20, 10) + rose(50, -46, 9));
draw('spike', [-26, -62, 52, 76], 1.1, P('M-16 8 C-14 -20 -8 -40 2 -58 C6 -36 14 -16 16 8 C6 14 -8 14 -16 8 Z', 'thorn') + P('M-16 6 L-24 -12 L-8 -4 Z M14 2 L24 -20 L8 -14 Z', 'thorn', INK, 2) + P('M1 -40 C4 -20 2 -10 0 2', 'none', '#e8c090', 3));
// emerald crystals, for the Ember Crypt
const crystal = (x, y, w, h, t) => P(`M${x - w} ${y} L${x - w + t} ${y - h + w} L${x + t} ${y - h} L${x + w + t} ${y - h + w} L${x + w} ${y} L${x} ${y + w * .6} Z`, 'emerald', INK, 3) + P(`M${x} ${y + w * .5} L${x + t * .9} ${y - h + w * 1.5} M${x - w + t} ${y - h + w} L${x + t * .9} ${y - h + w * 1.5} L${x + w + t} ${y - h + w}`, 'none', '#07553a', 2) + P(`M${x - w * .5} ${y - 4} L${x - w * .5 + t * .7} ${y - h + w * 1.8}`, 'none', '#eafff5', 2);
draw('crystals', [-58, -84, 116, 112], 1.1, P('M-46 8 L-24 -6 L24 -8 L46 6 L22 20 L-20 22 Z', 'stone', INK, 3) + crystal(-20, 2, 9, 44, -14) + crystal(22, 0, 9, 50, 14) + crystal(0, 4, 13, 78, 2) + crystal(-32, 10, 6, 24, -6) + crystal(14, 14, 7, 28, 6));
draw('tomb', [-54, -40, 108, 80], 1.2, P('M-44 6 L0 28 L44 6 V-10 L0 12 L-44 -10 Z', '#33303f') + P('M-48 -12 L0 12 L48 -12 L0 -36 Z', 'stone') + P('M-26 -12 L0 1 L26 -12 L0 -25 Z M0 -25 V1', 'none', '#7d768c', 3));
draw('pillar', [-38, -150, 76, 180], 1.1, P('M-32 6 L0 22 L32 6 V-6 L0 -22 L-32 -6 Z', 'dsteel') + P('M-22 -4 V-116 H22 V-4 C10 6 -10 6 -22 -4 Z', 'stone') + P('M-9 0 V-112 M8 1 V-112', 'none', '#1b1922', 3) + P('M-30 -112 L0 -98 L30 -112 V-128 L0 -144 L-30 -128 Z', 'dsteel') + P('M-30 -128 L0 -112 L30 -128', 'none', '#7f8c9c', 2));
draw('gate', [-50, -140, 100, 166], 1.1, P('M-40 0 V-118 M-20 9 V-128 M0 18 V-118 M20 9 V-128 M40 0 V-118 M-46 -30 L0 -8 L46 -30 M-46 -84 L0 -62 L46 -84', 'none', INK, 12) + P('M-40 0 V-118 M-20 9 V-128 M0 18 V-118 M20 9 V-128 M40 0 V-118 M-46 -30 L0 -8 L46 -30 M-46 -84 L0 -62 L46 -84', 'none', '#5a6276', 6));
draw('heart', [-20, -20, 40, 40], 1.2, P('M0 15 C-26 -4 -14 -20 0 -8 C14 -20 26 -4 0 15 Z', '#d8332a', '#ffb0a0', 2));

// ---- projectiles and small effects
draw('p-arrow', [-28, -10, 56, 20], 1.2, P('M-24 0 H14', 'none', '#cdbb94', 4) + P('M12 -7 L26 0 L12 7 Z', 'steel', INK, 2) + P('M-26 -6 L-16 0 L-26 6', 'none', '#c44a3a', 4));
draw('p-bone', [-20, -10, 40, 20], 1.2, P('M-16 -5 L18 0 L-16 5 L-10 0 Z', 'bone', INK, 2));
draw('p-soul', [-26, -14, 52, 28], 1.2, P('M24 0 C10 -14 -8 -12 -24 0 C-8 12 10 14 24 0 Z', 'soul', 'none', 0));
draw('p-frost', [-20, -12, 40, 24], 1.2, P('M18 0 L2 -9 L-16 0 L2 9 Z', 'ice', '#2a7fc4', 2));
draw('p-fire', [-26, -14, 52, 28], 1.2, P('M22 0 C14 -14 -6 -12 -24 0 C-6 12 14 14 22 0 Z', 'fire', 'none', 0) + circ(8, 0, 6, '#fff3b8', 'none'));
draw('p-snake', [-30, -16, 60, 32], 1.2, P('M-26 4 C-16 -14 -6 14 6 0 C10 -6 16 -6 22 -2', 'none', INK, 12) + P('M-26 4 C-16 -14 -6 14 6 0 C10 -6 16 -6 22 -2', 'none', '#7fd04a', 7) + circ(20, -4, 2.5, '#ffdf4a', 'none'));
draw('p-fang', [-24, -10, 48, 20], 1.2, P('M-20 0 H10', 'none', INK, 8) + P('M-20 0 H10', 'none', '#6f8f3a', 4) + P('M6 -7 L22 0 L6 7 Z', 'venom', INK, 2) + P('M-10 0 L-16 -7 M-4 0 L-10 7', 'none', '#6f8f3a', 3));
draw('p-thorn', [-24, -10, 48, 20], 1.2, P('M-20 0 H10', 'none', INK, 8) + P('M-20 0 H10', 'none', '#8a5636', 4) + P('M6 -7 L22 0 L6 7 Z', 'rose', INK, 2) + P('M-10 0 L-16 -7 M-4 0 L-10 7', 'none', '#8a5636', 3));
draw('shard', [-7, -7, 14, 14], 1.2, P('M-5 4 L0 -6 L6 2 Z', '#ffffff', 'none', 0));

// ---- ground and walls. They are drawn grey-blue, and each room tints them.
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const dia = (k = 1, y = 0) => `M0 ${-24 * k + y} L${48 * k} ${y} L0 ${24 * k + y} L${-48 * k} ${y} Z`;
for (let i = 0; i < 6; i++) {
  const r = rng(77 + i * 991), c = ['#3a3b4a', '#40414f', '#363745', '#434251', '#3b3947', '#3e3f50'][i];
  let b = P(dia(1.01), '#15161e', 'none', 0) + P(dia(.955), c, '#4c4d5e', 1);
  if (i === 1) b += P('M-20 -4 L-4 2 L4 -6 L18 3 L26 2 M4 -6 L2 -14', 'none', '#191a23', 2);
  if (i === 2) b += P('M-24 -12 L0 0 L24 -12 M0 0 V23', 'none', '#1b1c26', 2.5);
  if (i === 4) b += P('M0 -13 L26 0 L0 13 L-26 0 Z', 'none', '#565769', 2) + P('M0 -5 L10 0 L0 5 L-10 0 Z', '#565769', 'none', 0);
  for (let n = 0; n < 7; n++) { const u = r() * 1.5 - .75, v = r() * 1.5 - .75; b += `<ellipse cx="${(u - v) * 24}" cy="${(u + v) * 12}" rx="${2 + r() * 5}" ry="${1 + r() * 2}" fill="#000" opacity="${.08 + r() * .14}"/>`; }
  draw('floor' + i, [-49, -25, 98, 50], 1.3, b);
}
function block(key, h, seed, deco = '') {
  const r = rng(seed), L = 'url(#wl)', R = 'url(#wr)';
  let b = `<defs><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4b5e"/><stop offset="1" stop-color="#20212c"/></linearGradient><linearGradient id="wr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33344a"/><stop offset="1" stop-color="#171821"/></linearGradient></defs>`;
  b += P(`M-48 0 L0 24 V${24 - h} L-48 ${-h} Z`, L, '#12131a', 2) + P(`M48 0 L0 24 V${24 - h} L48 ${-h} Z`, R, '#12131a', 2);
  const rows = Math.round(h / 24);
  for (let j = 0; j < rows; j++) { const y = -j * h / rows;
    if (j) b += P(`M-48 ${y} L0 ${24 + y} L48 ${y}`, 'none', '#14151d', 2);
    for (const q of (j % 2 ? [.25, .75] : [.5])) { const x = 48 * q + r() * 4; for (const sgn of [-1, 1]) b += P(`M${sgn * x} ${24 - x / 2 + y} V${24 - x / 2 + y - h / rows}`, 'none', '#14151d', 2); } }
  b += P(`M0 ${-24 - h} L48 ${-h} L0 ${24 - h} L-48 ${-h} Z`, '#2a2b38', '#5a5b6e', 1.5) + deco;
  draw(key, [-49, -26 - h, 98, h + 52], 1.2, b);
}
const H = WALL_H;
block('wall0', H, 5); block('wall1', H, 11);
block('wall2', H, 23, P(`M-38 ${-4 - 82} L-14 ${8 - 82} V${8 - 22} L-26 ${2 - 10} L-38 ${-4 - 22} Z`, 'blood') + P(`M-26 -66 C-18 -52 -20 -40 -26 -34 C-32 -42 -32 -54 -26 -66 Z`, 'gold', INK, 2));
block('wall3', H, 31, P('M12 14 V-62 C12 -84 34 -94 36 -74 V2 Z', '#0a0b12', '#4d4f63', 4) + P('M16 8 V-60 C18 -74 32 -80 32 -68 V0 Z', '#4a68b0', 'none', 0, 'opacity=".35"'));
block('wall4', H, 53, P('M-44 2 C-30 -30 -44 -60 -24 -74 C-10 -84 -14 -106 4 -112 M-30 -52 C-14 -46 -14 -20 -6 6 M8 8 C14 -30 34 -40 24 -72 C20 -90 36 -98 44 -108', 'none', INK, 11) + P('M-44 2 C-30 -30 -44 -60 -24 -74 C-10 -84 -14 -106 4 -112 M-30 -52 C-14 -46 -14 -20 -6 6 M8 8 C14 -30 34 -40 24 -72 C20 -90 36 -98 44 -108', 'none', '#6b3d26', 6) + P('M-38 -26 L-50 -34 L-36 -38 Z M-16 -82 L-4 -76 L-12 -92 Z M26 -50 L40 -52 L30 -62 Z M16 -18 L4 -24 L18 -32 Z', 'thorn', INK, 2) + rose(-24, -74, 8) + rose(26, -72, 8) + rose(-12, -24, 7));
block('wall5', H, 61, P('M-40 -28 L-30 -58 L-8 -44 L-10 -10 L-26 -6 Z', '#0a0b12', '#14151d', 3) + crystal(-30, -18, 5, 30, -4) + crystal(-20, -12, 6, 42, 3) + crystal(20, -30, 5, 26, 6) + crystal(28, -32, 4, 18, 10));
block('low', LOW_H, 3);
// doorways, one for each side a wall can face. The glow behind the arch is tinted with what waits beyond it.
const arch = s => `M${s * 8} ${20 - 2} V-58 C${s * 8} -86 ${s * 40} -102 ${s * 40} -74 V${4 - 2} Z`;
for (const [k, s] of [['doorL', -1], ['doorR', 1]]) block(k, H, 47, P(arch(s), '#08090f', '#8d7a4c', 8) + P(arch(s), 'none', '#c9a85e', 2.5) + circ(s * 24, -98, 8, 'dsteel') + circ(s * 24, -98, 4.5, 'fire', 'none'));
draw('portL', [-50, -110, 100, 136], 1.2, P(arch(-1), '#ffffff', 'none', 0)); draw('portR', [-50, -110, 100, 136], 1.2, P(arch(1), '#ffffff', 'none', 0));
draw('bars', [-50, -110, 100, 136], 1.2, P('M14 15 V-74 M24 10 V-86 M34 5 V-86 M8 -14 L40 -30 M8 -46 L40 -62', 'none', INK, 7) + P('M14 15 V-74 M24 10 V-86 M34 5 V-86 M8 -14 L40 -30 M8 -46 L40 -62', 'none', '#5a6276', 4));

const DIGIT_W = 24; // damage numbers come from one small texture, so a big fight costs nothing
function loadArt(scene, done) {
  { const c = document.createElement('canvas'), chars = '0123456789-+'; c.width = DIGIT_W * chars.length; c.height = 40; const g = c.getContext('2d'); g.font = '30px Metamorphous, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = '#fff';
    [...chars].forEach((q, i) => { const x = DIGIT_W * (i + .5); g.strokeText(q, x, 20); g.fillText(q, x, 20); }); const t = scene.textures.addCanvas('digits', c); [...chars].forEach((q, i) => t.add(q, 0, DIGIT_W * i, 0, DIGIT_W, 40)); }
  let left = SHEET.length;
  for (const { key, box: [x, y, w, h], s, body } of SHEET) {
    const im = new Image(), W = Math.ceil(w * s), Hh = Math.ceil(h * s);
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = Hh;
      c.getContext('2d').drawImage(im, 0, 0, W, Hh);
      scene.textures.addCanvas(key, c);
      ART[key] = { ox: -x / w, oy: -y / h, s };
      if (!--left) done();
    };
    im.onerror = () => { console.error('Bad drawing: ' + key); if (!--left) done(); };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${W}" height="${Hh}">${gradDefs}${body}</svg>`);
  }
  // soft round glows, one per element colour, and a shadow
  for (const k in GLOW) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, GLOW[k]); q.addColorStop(.3, GLOW[k] + '77'); q.addColorStop(1, GLOW[k] + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    scene.textures.addCanvas('g-' + k, c); ART['g-' + k] = { ox: .5, oy: .5, s: 1 };
  }
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(32, 16, 30, 14, 0, 0, 7); g.fill();
  scene.textures.addCanvas('shadow', c); ART.shadow = { ox: .5, oy: .5, s: 1 };
}
