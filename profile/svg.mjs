import { readFile } from 'node:fs/promises';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

export const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const number = value => Number(value.toFixed(3));
export const measure = (text, size) => [...text].length * size * 0.6;
export const fit = (text, size, width) => Math.min(size, width / measure(text, 1));

export function wrap(text, size, width) {
  const capacity = Math.max(1, Math.floor(width / (size * 0.6)));
  const lines = [];
  let line = '';
  for (const word of text.trim().split(/\s+/u)) {
    const characters = [...word];
    if (line && [...line].length + characters.length + 1 > capacity) {
      lines.push(line);
      line = '';
    }
    while (characters.length > capacity) lines.push(characters.splice(0, capacity).join(''));
    line += `${line ? ' ' : ''}${characters.join('')}`;
  }
  if (line) lines.push(line);
  return lines;
}

export const motion = (kind, delay = 0) => ` class="${kind}" style="--delay:${number(delay)}s"`;
export const group = (content, attributes = '') => `<g${attributes}>\n${content}\n</g>`;
export const box = (x, y, width, height, fill, radius = 0, attributes = '') =>
  `<rect x="${number(x)}" y="${number(y)}" width="${number(width)}" height="${number(height)}" rx="${radius}" fill="${fill}"${attributes}/>`;
export const square = (x, y, size, fill, radius = 2, attributes = '') =>
  box(x, y, size, size, fill, radius, attributes);

const fallbackIcons = {
  Visualstudiocode: 'M16 3 22 6v12l-6 3-9-8-4 3-2-2 4-4-4-4 2-2 4 3 9-4Zm0 4-6 3 6 6V7Z',
  Linkedin: 'M3 9v12M3 4v1m6 16V9m0 4c1-5 11-6 11 1v7',
  Email: 'M2 5h20v14H2zM2 6l10 8 10-8',
  Location: 'M12 22s7-7.3 7-13a7 7 0 1 0-14 0c0 5.7 7 13 7 13Zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  Folder: 'M2 20V5h8l2 3h10v12H2Z',
  External: 'M7 17 18 6M8 6h10v10',
  Terminal: 'M3 6l6 6-6 6m10 0h8',
};

export function icon(name, x, y, size, color) {
  const logo = icons[`si${name}`];
  const path = logo
    ? `<path fill="${color}" d="${logo.path}"/>`
    : `<path d="${fallbackIcons[name] ?? 'M8 6l-6 6 6 6m8-12 6 6-6 6m-3-14-2 16'}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

const fontSources = new Map();
const fontSubsets = new Map();

async function loadFontSources(weight) {
  const url = import.meta.resolve(`@fontsource/jetbrains-mono/${weight}.css`);
  const css = await readFile(new URL(url), 'utf8');
  return Promise.all([...css.matchAll(/src: url\(([^)]+\.woff2)\)[^;]+;\s+unicode-range: ([^;]+);/g)]
    .map(async ([, file, ranges]) => ({
      font: await readFile(new URL(file, url)),
      ranges: ranges.split(',').map(range => {
        const [first, last = first] = range.slice(2).split('-');
        return [parseInt(first, 16), parseInt(last, 16)];
      }),
    })));
}

async function embedFont(weight, characters) {
  const key = `${weight}:${[...characters].sort().join('')}`;
  if (!fontSubsets.has(key)) {
    fontSubsets.set(key, (async () => {
      if (!fontSources.has(weight)) fontSources.set(weight, loadFontSources(weight));
      const sources = await fontSources.get(weight);
      const faces = await Promise.all(sources.map(async ({ font, ranges }) => {
        const letters = [...characters].filter(letter =>
          ranges.some(([first, last]) => letter.codePointAt(0) >= first && letter.codePointAt(0) <= last));
        if (!letters.length) return '';
        const subset = await subsetFont(font, letters.join(''), { targetFormat: 'woff2' });
        const range = letters.map(letter => `U+${letter.codePointAt(0).toString(16)}`).join(',');
        return `@font-face{font-family:JetBrains;src:url(data:font/woff2;base64,${subset.toString('base64')}) format('woff2');font-weight:${weight};unicode-range:${range}}`;
      }));
      return faces.filter(Boolean).join('\n');
    })());
  }
  return fontSubsets.get(key);
}

export function card(width, height, theme, title, duration) {
  const { card: background, border, text: foreground, secondary, squares } = theme;
  const [, , , , accent] = squares;
  const characters = new Map();

  function text(value, x, y, { size = 22, color = foreground, weight = 400, anchor = 'start' } = {}) {
    value = String(value).normalize('NFC');
    if (!characters.has(weight)) characters.set(weight, new Set());
    for (const character of value) characters.get(weight).add(character);
    return `<text x="${number(x)}" y="${number(y)}" font-size="${number(size)}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${escape(value)}</text>`;
  }

  function heading(label) {
    return square(34, 28, 9, squares[2]) + square(46, 28, 9, squares[3]) +
      square(34, 40, 9, squares[1]) + square(46, 40, 9, accent) +
      text(label, 69, 50, { size: 30, weight: 700 });
  }

  function sample() {
    return box(width - 168, 25, 134, 29, squares[0], 5) +
      text('Sample data', width - 101, 45, { size: 15, color: secondary, anchor: 'middle' });
  }

  async function finish(body, defs = '') {
    const fonts = await Promise.all([...characters].map(([weight, letters]) => embedFont(weight, letters)));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="title">
<title id="title">${escape(title)}</title>
<style>
${fonts.join('\n')}
text{font-family:JetBrains,monospace;font-variant-ligatures:none}
.pop,.flip,.drop,.grow,.reveal,.sweep,.prelude{animation-duration:${duration}s;animation-delay:var(--delay,0s);animation-iteration-count:infinite;animation-fill-mode:backwards;transform-box:fill-box;transform-origin:center}
.pop{animation-name:pop}.flip{animation-name:flip}.drop{animation-name:drop}.grow{animation-name:grow;transform-origin:top}.reveal{animation-name:reveal}.sweep{animation-name:sweep;opacity:0}
.prelude{animation-name:prelude;opacity:0}
@keyframes pop{0%{opacity:0;transform:scale(.35)}8%,87%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.35)}}
@keyframes flip{0%{opacity:0;transform:scaleY(.08)}9%,87%{opacity:1;transform:scaleY(1)}94%,100%{opacity:0;transform:scaleY(.08)}}
@keyframes drop{0%{opacity:0;transform:translateY(-21px)}7%,87%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(-8px)}}
@keyframes grow{0%{opacity:0;transform:scaleY(0)}8%,87%{opacity:1;transform:scaleY(1)}94%,100%{opacity:0;transform:scaleY(0)}}
@keyframes reveal{0%{opacity:0}8%,87%{opacity:1}94%,100%{opacity:0}}
@keyframes sweep{0%,18%{opacity:0;transform:translateX(0)}21%{opacity:.55}33%{opacity:.55}37%,100%{opacity:0;transform:translateX(940px)}}
@keyframes prelude{0%,3%,100%{opacity:1}13%,90%{opacity:0}}
@media(prefers-reduced-motion:reduce){.pop,.flip,.drop,.grow,.reveal,.sweep,.prelude{animation:none}}
</style>
${defs ? `<defs>${defs}</defs>\n` : ''}${box(1, 1, width - 2, height - 2, background, 18, ` stroke="${border}" stroke-width="2"`)}
${body}
</svg>\n`;
  }

  return { text, heading, sample, finish };
}
