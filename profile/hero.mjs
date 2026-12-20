import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { card, fit, group, icon, motion } from './svg.mjs';

// Strokes on a 4-by-6 coordinate grid. Extra joints give longer strokes their own stars.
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
@keyframes name-stars{0%{opacity:0}5%,30%,76%,88%{opacity:1}53%{opacity:.78}96%,100%{opacity:0}}
@keyframes name-lines{
  0%,14%{stroke-dashoffset:1;opacity:0}
  15%{opacity:.8}
  28%,88%{stroke-dashoffset:0;opacity:1}
  95%{stroke-dashoffset:0;opacity:0}
  100%{stroke-dashoffset:1;opacity:0}
}
@media(prefers-reduced-motion:reduce){.name-star,.name-stroke{animation:none}}
`;

const definitions = `
<clipPath id="hero-portrait"><circle cx="228" cy="208" r="114"/></clipPath>
<radialGradient id="hero-aura">
  <stop offset=".43" stop-color="#301B80" stop-opacity=".18"/>
  <stop offset=".64" stop-color="#7734C9" stop-opacity=".48"/>
  <stop offset=".79" stop-color="#7734C9" stop-opacity=".13"/>
  <stop offset="1" stop-color="#301B80" stop-opacity="0"/>
</radialGradient>
<radialGradient id="hero-portrait-rim" cx=".5" cy=".43" r=".66">
  <stop offset=".45" stop-color="#03031B" stop-opacity="0"/>
  <stop offset=".81" stop-color="#0B0B45" stop-opacity=".28"/>
  <stop offset="1" stop-color="#03031B" stop-opacity=".79"/>
</radialGradient>
<radialGradient id="hero-ink">
  <stop offset=".26" stop-color="#03031B" stop-opacity=".75"/>
  <stop offset=".75" stop-color="#03031B" stop-opacity=".48"/>
  <stop offset="1" stop-color="#03031B" stop-opacity="0"/>
</radialGradient>
<radialGradient id="hero-star-glow">
  <stop stop-color="#FFFFFF" stop-opacity=".72"/>
  <stop offset=".26" stop-color="#D386FF" stop-opacity=".30"/>
  <stop offset="1" stop-color="#7734C9" stop-opacity="0"/>
</radialGradient>
<linearGradient id="hero-letter-light" x1="450" x2="1165" y1="120" y2="265" gradientUnits="userSpaceOnUse">
  <stop stop-color="#C4C8FF"/>
  <stop offset=".52" stop-color="#F5E8FF"/>
  <stop offset="1" stop-color="#D386FF"/>
</linearGradient>`;

const round = value => Number(value.toFixed(2));

function star(x, y, radius, bright, attributes = '') {
  const reach = radius * 4.6;
  const halo = `<circle cx="${x}" cy="${y}" r="${round(reach)}" fill="url(#hero-star-glow)"/>`;
  const rays = bright ? `<path d="M${round(x - reach)} ${y}H${round(x + reach)} M${x} ${round(y - reach)}V${round(y + reach)}" fill="none" stroke="#E8CBFF" stroke-width=".55" opacity=".62"/>` +
    `<path d="M${x} ${round(y - radius * 3)} ${round(x + radius * .52)} ${round(y - radius * .52)} ${round(x + radius * 3)} ${y} ${round(x + radius * .52)} ${round(y + radius * .52)} ${x} ${round(y + radius * 3)} ${round(x - radius * .52)} ${round(y + radius * .52)} ${round(x - radius * 3)} ${y} ${round(x - radius * .52)} ${round(y - radius * .52)} Z" fill="#F4DFFF" opacity=".88"/>` : '';
  return group(`${halo}${rays}<circle cx="${x}" cy="${y}" r="${radius}" fill="#FFFFFF"/>`, attributes);
}

function lettering(name) {
  const characters = [...name.toUpperCase().normalize('NFD').replace(/\p{Mark}/gu, '')];
  const width = Math.max(4, characters.length * 5.65 - 1.65);
  const scale = Math.min(46, 720 / width);
  const vertical = Math.min(148 / 6, scale * .65);
  const strokes = characters.flatMap((character, index) => (glyphs[character] ?? glyphs['?']).map(line =>
    line.split(' ').map(point => {
      const [column, row] = point.split(',').map(Number);
      return [round(459 + (column + index * 5.65) * scale), round(270 + (row - 6) * vertical)];
    })));
  const nodes = [...new Map(strokes.flat().map(point => [point.join(','), point])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const connections = strokes.filter(line => line.length > 1).map((line, index) => {
    const d = 'M' + line.map(point => point.join(' ')).join('L');
    const attributes = `d="${d}" pathLength="1" stroke-linejoin="round" stroke-linecap="round" fill="none"`;
    return group(`<path ${attributes} stroke="#7734C9" stroke-width="5" stroke-opacity=".23"/><path ${attributes} stroke="url(#hero-letter-light)" stroke-width="1.7" stroke-opacity=".88"/>`,
      motion('name-stroke', .08 + index / strokes.length * .43));
  }).join('');

  const lights = nodes.map(([x, y], index) => {
    const bright = index % 4 === 0 || index === nodes.length - 1;
    return star(x, y, bright ? 3 : index % 3 === 1 ? 2 : 2.35, bright,
      motion('name-star', index / Math.max(1, nodes.length - 1) * 1.06));
  }).join('');
  return connections + lights;
}

async function portrait(config) {
  const { file, crop } = config.avatar;
  let photo = sharp(fileURLToPath(new URL(file, import.meta.url))).autoOrient();
  if (crop) photo = photo.extract(crop);
  const data = await photo.resize(320, 320, { fit: 'cover', position: sharp.strategy.attention })
    .modulate({ saturation: .64, brightness: .95 })
    .jpeg({ quality: 81, mozjpeg: true }).toBuffer();
  const orbit = `<ellipse cx="228" cy="208" rx="165" ry="133" transform="rotate(-29 228 208)" fill="none" stroke="#D386FF" stroke-width=".8" stroke-opacity=".34"/>
<circle cx="228" cy="208" r="144" fill="none" stroke="#A8B9FF" stroke-width=".7" stroke-opacity=".18"/>
<path d="M94 260Q84 206 108 163M323 106Q348 125 356 151" fill="none" stroke="#E5B8FF" stroke-width="1" stroke-opacity=".34"/>`;
  return `<circle cx="228" cy="208" r="180" fill="url(#hero-aura)"/>
${orbit}
<circle cx="228" cy="208" r="117" fill="#141136" stroke="#D386FF" stroke-width="1.25" stroke-opacity=".52"/>
<g clip-path="url(#hero-portrait)">
  <image href="data:image/jpeg;base64,${data.toString('base64')}" x="114" y="94" width="228" height="228"/>
  <circle cx="228" cy="208" r="114" fill="url(#hero-portrait-rim)"/>
</g>
${star(96, 265, 2.3, true)}${star(342, 122, 2.5, true)}${star(305, 329, 1.45, false)}${star(139, 96, 1.55, false)}`;
}

export async function hero(config, theme, sky) {
  const { name, role, location, username } = config;
  const frame = card(1280, 420, theme, `${name} — ${role}`, 13.6, sky);
  const address = `@${username}`;
  const caption = frame.text(address, 459, 82, {
    size: fit(address, 20, 327), color: theme.secondary,
  }) + frame.text(role, 459, 331, {
    size: fit(role, 32, 755), weight: 700,
  }) + icon('Location', 458, 354, 19, theme.secondary) + frame.text(location, 487, 371, {
    size: fit(location, 20, 722), color: theme.secondary,
  });
  const ink = '<ellipse cx="808" cy="221" rx="462" ry="222" fill="url(#hero-ink)"/>';
  return frame.finish(ink + await portrait(config) + lettering(name) + caption, definitions, animation);
}
