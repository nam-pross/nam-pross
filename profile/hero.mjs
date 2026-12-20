import { card, fit, group, icon, measure, motion } from './svg.mjs';

// Strokes on a four-unit grid, with a baseline at row six and room below for descenders.
const glyphs = {
  A: ['0,6 .67,4 2,0 3.33,4 4,6', '.67,4 2,4 3.33,4'],
  B: ['0,6 0,3 0,0 2.8,0 4,1 4,2 2.8,3 0,3', '2.8,3 4,4 4,5 2.8,6 0,6'],
  C: ['4,1 3,0 1,0 0,1.2 0,4.8 1,6 3,6 4,5'],
  D: ['0,0 2.8,0 4,1.4 4,4.6 2.8,6 0,6 0,3 0,0'],
  E: ['4,0 0,0 0,3 0,6 4,6', '0,3 3.2,3'],
  F: ['4,0 0,0 0,3 0,6', '0,3 3.2,3'],
  G: ['4,1 3,0 1,0 0,1.2 0,4.8 1,6 3,6 4,5 4,3.2 2.2,3.2'],
  H: ['0,0 0,3 0,6', '0,3 4,3', '4,0 4,3 4,6'],
  I: ['0,0 2,0 4,0', '2,0 2,3 2,6', '0,6 2,6 4,6'],
  J: ['4,0 4,3.2 4,5 3,6 1,6 0,5 0,3.8'],
  K: ['0,0 0,3 0,6', '4,0 1.9,1.55 0,3 2,4.4 4,6'],
  L: ['0,0 0,3 0,6 2,6 4,6'],
  M: ['0,6 0,3.15 0,0 1.08,1.7 2,3.2 2.88,1.78 4,0 4,2.9 4,6'],
  N: ['0,6 0,2.8 0,0 1.32,1.98 2.93,4.4 4,6 4,3.1 4,0'],
  O: ['1,0 3,0 4,1.2 4,4.8 3,6 1,6 0,4.8 0,1.2 1,0'],
  P: ['0,6 0,3.1 0,0 3,0 4,1 4,2.1 3,3.1 0,3.1'],
  Q: ['1,0 3,0 4,1.2 4,4.8 3,6 1,6 0,4.8 0,1.2 1,0', '2.45,4.45 4,6.25'],
  R: ['0,6 0,3.1 0,0 3,0 4,1 4,2.1 3,3.1 0,3.1', '2.2,3.1 4,6'],
  S: ['4,.9 3,0 1,0 0,1 0,2.05 1,3 3,3 4,4 4,5.05 3,6 1,6 0,5.05'],
  T: ['0,0 2,0 4,0', '2,0 2,3 2,6'],
  U: ['0,0 0,3 0,4.9 1,6 3,6 4,4.9 4,3 4,0'],
  V: ['0,0 .95,2.9 2,6 3.05,2.9 4,0'],
  W: ['0,0 .5,3 1,6 2,2.9 3,6 3.51,2.94 4,0'],
  X: ['0,0 2,3 4,6', '4,0 2,3 0,6'],
  Y: ['0,0 2,3.1 4,0', '2,3.1 2,6'],
  Z: ['0,0 2,0 4,0 2,3 0,6 2,6 4,6'],
  a: ['4,6 4,3.3 3,2.15 1.1,2.15 .3,2.8', '4,3.8 1.1,3.8 0,4.65 .5,5.7 1.6,6 3,5.7 4,4.9'],
  b: ['0,0 0,3 0,6', '0,3.3 1,2.15 2.9,2.15 4,3.2 4,4.9 3,6 1,6 0,5'],
  c: ['4,2.9 3,2.15 1,2.15 0,3.25 0,4.9 1,6 3,6 4,5.25'],
  d: ['4,0 4,3 4,6', '4,3.3 3,2.15 1,2.15 0,3.2 0,4.9 1,6 3,6 4,5'],
  e: ['0,4 2,4 4,4 4,3.25 3,2.2 1,2.2 0,3.2 0,4.9 1,6 3,6 4,5.4'],
  f: ['1,6 1,3 1,1 2,0 3.7,0 4,.45', '0,2.3 3.55,2.3'],
  g: ['4,2.15 4,4.85 4,6.8 2.9,7.65 1.05,7.65 .3,7.05', '4,3.2 3,2.15 1,2.15 0,3.2 0,4.75 1,5.85 3,5.85 4,4.85'],
  h: ['0,0 0,3.2 0,6', '0,3.2 1.3,2.2 3,2.2 4,3.3 4,6'],
  i: ['2,2.2 2,4 2,6', '2,.55'],
  j: ['3,2.2 3,4.8 3,6.7 2,7.65 .55,7.25', '3,.55'],
  k: ['0,0 0,3 0,6', '3.85,2.2 2.5,3.25 0,4.45', '1.8,3.6 4,6'],
  l: ['1.2,0 2,0 2,3 2,5.4 2.6,6 3.4,6'],
  m: ['0,6 0,2.2 0,3.2 1,2.2 2,3.2 2,6', '2,3.2 3,2.2 4,3.2 4,6'],
  n: ['0,6 0,2.2 0,3.25 1.3,2.2 2.95,2.2 4,3.25 4,6'],
  o: ['1,2.15 3,2.15 4,3.25 4,4.9 3,6 1,6 0,4.9 0,3.25 1,2.15'],
  p: ['0,2.15 0,5 0,7.65', '0,3.2 1,2.15 3,2.15 4,3.2 4,4.9 3,6 1,6 0,5'],
  q: ['4,2.15 4,5 4,7.65', '4,3.2 3,2.15 1,2.15 0,3.2 0,4.9 1,6 3,6 4,5'],
  r: ['0,6 0,2.2 0,3.3 1.35,2.2 3,2.2 3.7,2.7'],
  s: ['4,2.85 3,2.2 1,2.2 0,3.05 1,3.75 3,4.45 4,5.15 3,6 1,6 0,5.4'],
  t: ['1.4,.65 1.4,4.9 2.3,6 3.4,6 4,5.5', '0,2.3 3.8,2.3'],
  u: ['0,2.2 0,4.85 1,6 2.7,6 4,4.9 4,2.2', '4,4.9 4,6'],
  v: ['0,2.2 .9,3.9 2,6 3.1,3.9 4,2.2'],
  w: ['0,2.2 1,6 2,3.4 3,6 4,2.2'],
  x: ['0,2.2 2,4.1 4,6', '4,2.2 2,4.1 0,6'],
  y: ['0,2.2 1.25,4.15 2.5,5.85', '4,2.2 2.5,5.85 1.4,7.65 .45,7.65'],
  z: ['0,2.2 2,2.2 4,2.2 2,4.1 0,6 2,6 4,6'],
  0: ['1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0', '1,6 3,0'],
  1: ['.55,1.4 2,0 2,3 2,6', '0,6 2,6 4,6'],
  2: ['0,1 1,0 3,0 4,1 4,2.35 2,4 0,6 2,6 4,6'],
  3: ['0,.9 1,0 3,0 4,1 4,2.05 3,3 1.5,3', '3,3 4,3.95 4,5 3,6 1,6 0,5.1'],
  4: ['3.2,6 3.2,3.9 3.2,0 0,3.9 3.2,3.9 4,3.9'],
  5: ['4,0 0,0 0,3 3,3 4,4 4,5 3,6 1,6 0,5.1'],
  6: ['3.6,.8 2.8,0 1,0 0,1.2 0,3.3 0,5 1,6 3,6 4,5 4,4.1 3,3.1 1,3.1 0,3.3'],
  7: ['0,0 2,0 4,0 2.7,2.9 1,6'],
  8: ['1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3 1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3'],
  9: ['4,2.7 4,1 3,0 1,0 0,1 0,1.95 1,3 3,3 4,2.7 4,4.8 3,6 1.2,6 .4,5.2'],
  ' ': [],
  '-': ['.6,3 3.4,3'],
  '?': ['0,.9 1,0 3,0 4,1 4,1.9 2,3.25 2,4.3', '2,6'],
};

const animation = `
.name-star,.name-stroke{animation-duration:13.6s;animation-delay:var(--delay,0s);animation-iteration-count:infinite;animation-fill-mode:backwards}
.name-star{animation-name:name-stars}.name-stroke{animation-name:name-lines;stroke-dasharray:1}
.name-spark{animation:name-twinkle var(--period) ease-in-out var(--phase) infinite;transform-box:fill-box;transform-origin:center}
.name-sweep{opacity:0;animation:name-sweep 13.6s ease-in-out infinite}
@keyframes name-stars{0%{opacity:0}5%,90%{opacity:1}98%,100%{opacity:0}}
@keyframes name-lines{
  0%,15%{stroke-dashoffset:1;opacity:0}
  16%{opacity:.8}
  30%,89%{stroke-dashoffset:0;opacity:1}
  95%{stroke-dashoffset:0;opacity:0}
  100%{stroke-dashoffset:1;opacity:0}
}
@keyframes name-twinkle{
  0%,100%{opacity:.28;transform:scale(.76)}
  32%,68%{opacity:.52;transform:scale(.92)}
  48%{opacity:1;transform:scale(1.22)}
  55%{opacity:.82;transform:scale(1.05)}
}
@keyframes name-sweep{
  0%,34%{opacity:0;transform:translateX(0)}
  40%,57%{opacity:.86}
  65%,100%{opacity:0;transform:translateX(1570px)}
}
`;

const definitions = `
<radialGradient id="hero-ink">
  <stop offset=".2" stop-color="#03031B" stop-opacity=".78"/>
  <stop offset=".72" stop-color="#03031B" stop-opacity=".47"/>
  <stop offset="1" stop-color="#03031B" stop-opacity="0"/>
</radialGradient>
<radialGradient id="hero-star-glow">
  <stop stop-color="#FFFFFF" stop-opacity=".72"/>
  <stop offset=".26" stop-color="#D386FF" stop-opacity=".30"/>
  <stop offset="1" stop-color="#7734C9" stop-opacity="0"/>
</radialGradient>
<linearGradient id="hero-letter-light" x1="120" x2="1160" y1="130" y2="255" gradientUnits="userSpaceOnUse">
  <stop stop-color="#C4C8FF"/>
  <stop offset=".52" stop-color="#F5E8FF"/>
  <stop offset="1" stop-color="#D386FF"/>
</linearGradient>
<linearGradient id="hero-sweep-light">
  <stop stop-color="#FFF" stop-opacity="0"/>
  <stop offset=".5" stop-color="#FFF"/>
  <stop offset="1" stop-color="#FFF" stop-opacity="0"/>
</linearGradient>
<mask id="hero-sweep-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="420">
  <rect class="name-sweep" x="-205" y="106" width="188" height="186" fill="url(#hero-sweep-light)"/>
</mask>`;

const round = value => Number(value.toFixed(2));

function star(x, y, radius, bright, index) {
  const reach = radius * 4.6;
  const halo = `<circle cx="${x}" cy="${y}" r="${round(reach)}" fill="url(#hero-star-glow)"/>`;
  const rays = bright ? `<path d="M${round(x - reach)} ${y}H${round(x + reach)} M${x} ${round(y - reach)}V${round(y + reach)}" fill="none" stroke="#E8CBFF" stroke-width=".55" opacity=".62"/>` +
    `<path d="M${x} ${round(y - radius * 3)} ${round(x + radius * .52)} ${round(y - radius * .52)} ${round(x + radius * 3)} ${y} ${round(x + radius * .52)} ${round(y + radius * .52)} ${x} ${round(y + radius * 3)} ${round(x - radius * .52)} ${round(y + radius * .52)} ${round(x - radius * 3)} ${y} ${round(x - radius * .52)} ${round(y - radius * .52)} Z" fill="#F4DFFF" opacity=".88"/>` : '';
  const glow = bright ? group(halo + rays,
    ` class="name-spark" style="--period:${round(2.6 + index % 7 * .43)}s;--phase:${round(-(index * .239) % 4)}s"`) : halo;
  return `${glow}<circle cx="${x}" cy="${y}" r="${radius}" fill="#FFFFFF"/>`;
}

function lettering(name) {
  const characters = [...name.normalize('NFD').replace(/\p{Mark}/gu, '').trim()];
  const width = Math.max(4, characters.reduce((sum, character) => sum + (character === ' ' ? 2.9 : 5.45), 0) - 1.45);
  const scale = Math.min(46, 1056 / width);
  const vertical = Math.min(20, scale * 1.26);
  let left = (1280 - width * scale) / 2;
  const strokes = characters.flatMap(character => {
    const paths = (glyphs[character] ?? glyphs['?']).map(line => line.split(' ').map(point => {
      const [column, row] = point.split(',').map(Number);
      return [round(left + column * scale), round(239 + (row - 6) * vertical)];
    }));
    left += (character === ' ' ? 2.9 : 5.45) * scale;
    return paths;
  });
  const nodes = [...new Map(strokes.flat().map(point => [point.join(','), point])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const paths = strokes.filter(line => line.length > 1).map(line => 'M' + line.map(point => point.join(' ')).join('L'));
  const connections = paths.map((d, index) => {
    const attributes = `d="${d}" pathLength="1" stroke-linejoin="round" stroke-linecap="round" fill="none"`;
    return group(`<path ${attributes} stroke="#7734C9" stroke-width="5" stroke-opacity=".23"/><path ${attributes} stroke="url(#hero-letter-light)" stroke-width="1.7" stroke-opacity=".88"/>`,
      motion('name-stroke', index / paths.length * .47));
  }).join('');

  const lights = nodes.map(([x, y], index) => {
    const bright = index % 6 === 0 || index === nodes.length - 1;
    return group(star(x, y, bright ? 2.75 : 1.55, bright, index),
      motion('name-star', index / Math.max(1, nodes.length - 1) * 1.38));
  }).join('');
  const shimmer = `<path d="${paths.join('')}" fill="none" stroke="#FFF1FF" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" mask="url(#hero-sweep-mask)"/>`;
  return connections + shimmer + lights;
}

export function hero(config, theme, sky) {
  const { name, role, location, username } = config;
  const frame = card(1280, 420, theme, `${name} — ${role}`, 13.6, sky);
  const address = `@${username}`;
  const locationSize = fit(location, 20, 650);
  const pin = (1280 - measure(location, locationSize) - 27) / 2;
  const caption = frame.text(address, 640, 81, {
    size: fit(address, 20, 327), color: theme.secondary, anchor: 'middle',
  }) + frame.text(role, 640, 328, {
    size: fit(role, 31, 880), weight: 700, anchor: 'middle',
  }) + icon('Location', pin, 349, 18, theme.secondary) + frame.text(location, pin + 27, 365, {
    size: locationSize, color: theme.secondary,
  });
  const ink = '<ellipse cx="640" cy="209" rx="632" ry="207" fill="url(#hero-ink)"/>';
  return frame.finish(ink + lettering(name) + caption, definitions, animation);
}
