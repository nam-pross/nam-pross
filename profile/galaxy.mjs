import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const atlases = new Map();
const regions = new Map();

function atlas(reference, width, height) {
  const key = JSON.stringify([reference, width, height]);
  if (!atlases.has(key)) {
    // Turn the reference's arc on its side so it runs down the README.
    atlases.set(key, sharp(reference).rotate(90).resize(width, height, { fit: 'cover' })
      .removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true }));
  }
  return atlases.get(key);
}

function portion(start, length, size, pixels) {
  const origin = Math.max(0, Math.min(start, size - length));
  const offset = Math.min(pixels - 1, Math.round(origin * pixels / size));
  const end = Math.min(pixels, Math.round((origin + length) * pixels / size));
  return [offset, Math.max(1, end - offset)];
}

function imageSource(width, height, { x, y, atlasWidth, atlasHeight, reference, hero }) {
  const file = reference instanceof URL ? fileURLToPath(reference) : reference;
  const scale = hero ? 1 : 0.76;
  const key = JSON.stringify([file, x, y, width, height, atlasWidth, atlasHeight, scale]);
  if (!regions.has(key)) {
    regions.set(key, (async () => {
      const { data, info } = await atlas(file, Math.round(atlasWidth * scale), Math.round(atlasHeight * scale));
      const [left, cropWidth] = portion(x, width, atlasWidth, info.width);
      const [top, cropHeight] = portion(y, height, atlasHeight, info.height);
      const jpeg = await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
        .extract({ left, top, width: cropWidth, height: cropHeight })
        .jpeg({ quality: hero ? 73 : 53, mozjpeg: true }).toBuffer();
      return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
    })());
  }
  return regions.get(key);
}

function randomFrom(x, y) {
  let state = (Math.imul(Math.floor(x) + 501, 175237) ^ Math.imul(Math.floor(y) + 197, 300007)) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const n = value => Number(value.toFixed(2));

const css = `
.galaxy-twinkle{animation:galaxy-twinkle var(--period) ease-in-out var(--phase) infinite}
.galaxy-dust{animation:galaxy-dust 37s ease-in-out infinite}
.galaxy-nebula{animation:galaxy-nebula 29s ease-in-out infinite}
.galaxy-meteor{opacity:0;animation:galaxy-meteor var(--period) linear var(--phase) infinite}
@keyframes galaxy-twinkle{0%,100%{opacity:.4}28%,62%{opacity:.64}46%{opacity:1}82%{opacity:.52}}
@keyframes galaxy-dust{0%,100%{transform:translate(0,0);opacity:.52}50%{transform:translate(14px,-7px);opacity:.74}}
@keyframes galaxy-nebula{0%,100%{opacity:.43}50%{opacity:.83}}
@keyframes galaxy-meteor{0%,77%{opacity:0;transform:translate(0,0)}79%{opacity:.64}82%,100%{opacity:0;transform:translate(var(--travel-x),var(--travel-y))}}
@media(prefers-reduced-motion:reduce){.galaxy-twinkle,.galaxy-dust,.galaxy-nebula,.galaxy-meteor{animation:none}}
`;

export async function galaxy(width, height, options = {}) {
  const {
    x = 0, y = 0, atlasWidth = 1280, atlasHeight = 2200,
    reference = new URL('galaxy-reference.png', import.meta.url),
    variant = 'dark', hero = false,
  } = options;
  const source = await imageSource(width, height, { x, y, atlasWidth, atlasHeight, reference, hero });
  const light = variant === 'light';
  const random = randomFrom(x, y);
  const twinkles = Array.from({ length: Math.ceil(width * height / (hero ? 16300 : 21200)) }, (_, index) => {
    const cx = 16 + random() * (width - 32);
    const cy = 12 + random() * (height - 24);
    const r = 0.55 + random() * 1.1;
    const period = 7 + random() * 13;
    const phase = -random() * period;
    const star = index % (hero ? 9 : 16) === 0
      ? `<use href="#galaxy-star" x="${n(cx)}" y="${n(cy)}" opacity="${hero ? 0.88 : 0.63}"/>`
      : `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${index % 3 === 0 ? '#D386FF' : '#CED8FF'}"/>`;
    return `<g class="galaxy-twinkle" opacity=".62" style="--period:${n(period)}s;--phase:${n(phase)}s">${star}</g>`;
  }).join('');
  const particles = Array.from({ length: Math.ceil(width * height / 15000) }, () => {
    const cx = 12 + random() * (width - 24);
    const cy = 9 + random() * (height - 18);
    return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(0.45 + random() * 0.65)}" opacity="${n(0.17 + random() * 0.5)}"/>`;
  }).join('');
  const meteorDistance = Math.min(width * 0.33, height * 2.25);
  const meteorX = width * 0.37 + random() * width * 0.17;
  const meteorY = 8 + random() * height * 0.21;
  const meteorPeriod = 32 + random() * 25;
  const meteor = `<g transform="translate(${n(meteorX)} ${n(meteorY)}) rotate(16)"><g class="galaxy-meteor" style="--period:${n(meteorPeriod)}s;--phase:${n(-random() * meteorPeriod)}s;--travel-x:${n(meteorDistance)}px;--travel-y:0px"><path d="M-75 0H0" stroke="url(#galaxy-tail)" stroke-width="1.2"/><circle r="1.6" fill="#FFFFFF"/></g></g>`;
  const baseOpacity = hero ? (light ? 0.96 : 0.9) : (light ? 0.78 : 0.69);
  const markup = `<defs>
<radialGradient id="galaxy-light"><stop stop-color="#7734C9" stop-opacity=".23"/><stop offset="1" stop-color="#301B80" stop-opacity="0"/></radialGradient>
<radialGradient id="galaxy-halo"><stop stop-color="#FFFFFF" stop-opacity=".92"/><stop offset=".24" stop-color="#D386FF" stop-opacity=".55"/><stop offset="1" stop-color="#7734C9" stop-opacity="0"/></radialGradient>
<linearGradient id="galaxy-shade" x2="0" y2="1"><stop stop-color="#03031B" stop-opacity=".16"/><stop offset=".5" stop-color="#03031B" stop-opacity="${hero ? 0.03 : 0.23}"/><stop offset="1" stop-color="#03031B" stop-opacity="${hero ? 0.38 : 0.31}"/></linearGradient>
<linearGradient id="galaxy-tail"><stop stop-color="#7734C9" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<g id="galaxy-star"><circle r="9" fill="url(#galaxy-halo)"/><path d="M-7 0H7M0-7V7" stroke="#D386FF" stroke-width=".55"/><circle r="1.4" fill="#FFFFFF"/></g>
</defs>
<image width="${width}" height="${height}" href="${source}" opacity="${baseOpacity}" preserveAspectRatio="none"/>
<rect width="${width}" height="${height}" fill="url(#galaxy-shade)"/>
<ellipse class="galaxy-nebula" cx="${n(width * (0.24 + random() * 0.52))}" cy="${n(height * 0.61)}" rx="${n(width * 0.39)}" ry="${n(height * 0.63)}" opacity=".55" fill="url(#galaxy-light)"/>
<g class="galaxy-dust" fill="#BAAAFD" opacity=".61">${particles}</g>
${twinkles}
${meteor}`;
  return { markup, css };
}
