import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { calendarStreaks, dayIndex, languageShares, sampleActivity } from './activity.mjs';
import { pixelFont } from './pixel-font.mjs';
import { box, card, escape, fit, group, icon, measure, motion, square, wrap } from './svg.mjs';

const here = import.meta.url;
const config = JSON.parse(await readFile(new URL('config.json', here), 'utf8'));
const cached = await readFile(new URL('data/github.json', here), 'utf8')
  .then(JSON.parse)
  .catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
const activity = cached?.username === config.username ? cached : sampleActivity();
const stats = [['Commits', 'commits'], ['PRs', 'pullRequests'], ['Issues', 'issues'], ['Stars', 'stars'], ['Repos', 'repos']];
const format = new Intl.NumberFormat('en-US');
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const widths = { full: 1280, pair: 630, link: 296 };
const languageColors = {
  light: ['#AE1427', '#E05F55', '#A66C55', '#71344D', '#E6A286', '#B87991', '#D5B1A6'],
  dark: ['#FF6467', '#C13841', '#D88763', '#A87CA2', '#E9AC91', '#BC6585', '#72504C'],
};
const portraitTones = {
  light: ['#690D19', '#961421', '#C0212D', '#DE4448', '#EF726C', '#F49C8F', '#F7C6BF'],
  dark: ['#FF6E70', '#F14D56', '#E52834', '#C52334', '#A31D2C', '#781827', '#501521'],
};

function inside(x, y, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

async function avatarPixels() {
  const { file, crop, silhouette } = config.avatar;
  let photo = sharp(fileURLToPath(new URL(file, here))).autoOrient();
  if (crop) photo = photo.extract(crop);
  const { data, info } = await photo.resize(40, 40, { fit: 'cover', position: sharp.strategy.attention })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  return Array.from({ length: 1600 }, (_, index) => {
    const row = Math.floor(index / 40);
    const column = index % 40;
    if (crop && silhouette?.length && !inside(crop.left + (column + 0.5) * crop.width / 40,
      crop.top + (row + 0.5) * crop.height / 40, silhouette)) return -1;
    return Math.min(6, Math.max(0, Math.floor((data[index * info.channels] - 23) / 24)));
  });
}

function noise(column, row) {
  return (Math.imul(column + 11, 0x9e3779b1) ^ Math.imul(row + 19, 0x85ebca6b)) >>> 24;
}

function header(theme, mode, pixels) {
  const frame = card(widths.full, 420, theme, `${config.name} — ${config.role}`, 12.6);
  const { squares, border, secondary } = theme;
  const avatar = box(26, 26, 368, 368, squares[0], 12) + pixels.map((shade, index) => {
    const row = Math.floor(index / 40);
    const column = index % 40;
    const x = 36 + column * 8.75;
    const y = 36 + row * 8.75;
    if (shade < 0) return square(x, y, 7.1, mode === 'light' ? '#EAD7D0' : '#301617', 1.4);
    return square(x, y, 7.1, portraitTones[mode][shade], 1.5, motion('pop', (column + row * 0.55) * 0.016));
  }).join('\n');

  const letters = [...config.name.toUpperCase().normalize('NFD').replace(/\p{Mark}/gu, '')];
  const columns = Math.max(28, letters.length * 6 + 3);
  const pitch = Math.min(27, 757 / columns);
  const cell = pitch * 0.81;
  const rows = Math.floor(251 / pitch);
  const nameStart = Math.floor((columns - (letters.length * 6 - 1)) / 2);
  const nameTop = Math.floor((rows - 7) / 2);
  const graph = [];
  const prelude = [];
  const word = [];
  const clip = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const x = 472 + (757 - columns * pitch) / 2 + column * pitch;
      const y = 81 + (251 - rows * pitch) / 2 + row * pitch;
      const seed = noise(column, row);
      const level = seed < 149 ? 0 : seed < 212 ? 1 : seed < 244 ? 2 : 3;
      graph.push(square(x, y, cell, squares[seed >= 186 ? 1 : 0], 3));
      if (level > 1) prelude.push(square(x, y, cell, squares[level], 3));
      const offset = column - nameStart;
      const glyph = pixelFont[letters[Math.floor(offset / 6)]] ?? pixelFont['?'];
      if (offset >= 0 && offset < letters.length * 6 && offset % 6 < 5 &&
          (glyph[row - nameTop] & (16 >> (offset % 6)))) {
        const color = squares[(row + column) % 6 === 0 && mode === 'dark' ? 3 : 4];
        word.push(square(x, y, cell, color, 3, motion('pop', 0.24 + offset / (letters.length * 6) * 0.82)));
        clip.push(square(x, y, cell, 'white', 3));
      }
    }
  }
  const sweep = group(box(307, 81, 200, 251, 'url(#light)', 0, motion('sweep')), ` clip-path="url(#name)"`);
  const defs = `<clipPath id="name">${clip.join('')}</clipPath><linearGradient id="light"><stop stop-color="#FFF1DA" stop-opacity="0"/><stop offset=".5" stop-color="#FFF1DA"/><stop offset="1" stop-color="#FFF1DA" stop-opacity="0"/></linearGradient>`;
  const meta = frame.text(`@${config.username}`, 472, 61, { size: 21, color: secondary }) +
    box(472, 349, 755, 1.5, border) +
    frame.text(config.role, 472, 388, { size: fit(config.role, 28, 510), weight: 700 }) +
    icon('Location', 1050, 368, 22, squares[4]) +
    frame.text(config.location, 1081, 387, { size: fit(config.location, 22, 145), color: secondary });
  return frame.finish(`${avatar}\n${box(429, 35, 1.5, 350, border)}\n${graph.join('\n')}\n${group(prelude.join('\n'), motion('prelude'))}\n${word.join('\n')}\n${sweep}\n${meta}`, defs);
}

function about(theme) {
  const { squares, border, secondary } = theme;
  const head = `(HEAD -> ${config.branch})`;
  let y = 109;
  const entries = config.about.map(({ message, date }, index) => {
    const end = [date, index === 0 && head].filter(Boolean).join('  ');
    const lines = wrap(message, 19.5, 1059 - (end ? measure(end, 16) + 30 : 0));
    const entry = { message, end, lines, y, index };
    y += 44 + (lines.length - 1) * 27;
    return entry;
  });
  const frame = card(widths.full, Math.max(126, y - 5), theme, 'About — git log', 11.7);
  const branch = entries.slice(0, -1).map((entry, index) =>
    box(43, entry.y - 7, 3, entries[index + 1].y - entry.y, squares[2], 1, motion('grow', index * 0.19)));
  const log = entries.map(({ message, end, lines, y: baseline, index }) => {
    const hash = createHash('sha256').update(message).digest('hex').slice(0, 7);
    const row = square(38, baseline - 14, 13, squares[index === 0 ? 4 : 3], 3) +
      frame.text(hash, 69, baseline, { color: squares[4], size: 20, weight: 700 }) +
      lines.map((line, i) => frame.text(line, 181, baseline + i * 27, { size: 19.5 })).join('') +
      (end ? frame.text(end, 1240, baseline, { color: secondary, size: 16, anchor: 'end' }) : '');
    return group(row, motion('pop', 0.13 + index / Math.max(4, entries.length) * 0.92));
  });
  return frame.finish(frame.heading('git log --graph') + box(34, 69, 1212, 1.5, border) + branch.join('\n') + log.join('\n'));
}

function stack(theme) {
  const { border, squares, secondary } = theme;
  const size = 136;
  const gap = 16;
  const height = 81 + Math.ceil(config.stack.length / 8) * (size + gap) - gap + 33;
  const frame = card(widths.full, height, theme, 'Technology stack', 12.8);
  const tiles = config.stack.map(({ name, icon: logo }, index) => {
    const x = 40 + (index % 8) * (size + gap);
    const y = 81 + Math.floor(index / 8) * (size + gap);
    const labelSize = 15.5;
    const lines = wrap(name, labelSize, 124);
    const tile = box(x, y, size, size, squares[0], 9, ` stroke="${border}"`) +
      square(x + 12, y + 12, 6, squares[2], 1) +
      icon(logo, x + 49, y + 24, 38, squares[4]) +
      lines.map((line, i) => frame.text(line, x + size / 2, y + 102 + i * 23 - (lines.length - 1) * 12,
        { size: labelSize, color: secondary, anchor: 'middle' })).join('');
    return box(x, y, size, size, 'none', 9, ` stroke="${border}"`) +
      group(tile, motion('flip', index / Math.max(1, config.stack.length) * 1.13));
  });
  return frame.finish(frame.heading('Stack') + tiles.join('\n'));
}

function statsCard(theme) {
  const { border, squares, secondary } = theme;
  const frame = card(widths.pair, 366, theme, 'GitHub stats', 11.4);
  const peak = Math.max(1, ...stats.map(([, key]) => activity.stats[key]));
  const towers = stats.map(([label, key], index) => {
    const n = activity.stats[key];
    const blocks = n === 0 ? 0 : Math.max(1, Math.round(8 * Math.log1p(n) / Math.log1p(peak)));
    const x = 84 + index * 115.5;
    const base = 277;
    const tower = Array.from({ length: 8 }, (_, block) => {
      if (block >= blocks && block < blocks + 2) return '';
      const y = base - (block + 1) * 21;
      const fill = squares[block < 2 ? 2 : block < 5 ? 3 : 4];
      const d = index * 0.09 + block * 0.075;
      return Array.from({ length: 3 }, (_, column) => {
        const left = x - 29.5 + column * 21;
        return square(left, y, 17, squares[0], 3) +
          (block < blocks ? square(left, y, 17, fill, 3, motion('drop', d + column * 0.024)) : '');
      }).join('');
    }).join('\n');
    const value = format.format(n);
    return tower + group(frame.text(value, x, base - 21 * blocks - 10,
      { size: fit(value, 27, 103), weight: 700, anchor: 'middle' }), motion('drop', 0.33 + index * 0.09 + blocks * 0.075)) +
      frame.text(label, x, 310, { size: 22, anchor: 'middle' });
  });
  const note = 'Commits, PRs & issues · past year';
  return frame.finish(frame.heading('GitHub stats') + (activity.sample ? frame.sample() : '') + towers.join('\n') +
    box(34, 325, 562, 1.5, border) + frame.text(note, 34, 350, { size: 16, color: secondary }));
}

function languagesCard(theme, mode, shares) {
  const { squares, secondary } = theme;
  const frame = card(widths.pair, 366, theme, 'Repository languages', 12.2);
  const distribution = shares.flatMap(({ percent }, index) => Array(percent).fill(languageColors[mode][index]));
  const matrix = Array.from({ length: 100 }, (_, index) => {
    const x = 35 + index % 10 * 23.3;
    const y = 82 + Math.floor(index / 10) * 23.3;
    return square(x, y, 19.5, squares[0], 3) + (distribution[index]
      ? square(x, y, 19.5, distribution[index], 3, motion('pop', index * 0.012)) : '');
  });
  const legend = shares.map(({ name, percent }, index) => {
    const y = 104 + index * 34;
    return group(square(299, y - 15, 14, languageColors[mode][index], 3) +
      frame.text(name, 327, y, { size: fit(name, 20, 190) }) +
      frame.text(`${percent}%`, 595, y, { size: 20, color: secondary, anchor: 'end' }), motion('reveal', index * 0.13));
  });
  if (!legend.length) legend.push(frame.text('No language data', 299, 104, { size: 20, color: secondary }));
  return frame.finish(frame.heading('Languages') + (activity.sample ? frame.sample() : '') +
    matrix.join('\n') + legend.join('\n') + frame.text('1 square = 1%', 35, 344, { size: 16, color: secondary }));
}

function dateRange(days) {
  if (!days.length) return 'No active days';
  const first = new Date(days[0].date);
  const last = new Date(days.at(-1).date);
  if (days.length === 1) return fullDate.format(first);
  return fullDate.formatRange(first, last);
}

function streak(theme, days, runs) {
  const { squares, border, secondary } = theme;
  const frame = card(widths.full, 340, theme, 'Contribution calendar and streaks', 13.8);
  const calendar = [];
  const months = [];
  const highlights = new Map(runs.longest.map((day, index) => [day.date, index]));
  const firstDay = days.length ? dayIndex(days[0].date) : 0;
  const weekday = days.length ? new Date(days[0].date).getUTCDay() : 0;
  const pitch = 15.35;
  for (const day of days) {
    const index = dayIndex(day.date) - firstDay + weekday;
    const x = 58 + Math.floor(index / 7) * pitch;
    const y = 129 + index % 7 * pitch;
    const level = Math.min(squares.length - 1, day.level);
    const highlight = highlights.get(day.date);
    if (!months.length || (day.date.endsWith('-01') && x - months.at(-1).x > 36)) {
      months.push({ x, label: monthName.format(new Date(day.date)) });
    }
    calendar.push(square(x, y, 12, squares[0], 2));
    if (level > 0) calendar.push(square(x, y, 12, squares[level], 2, motion('pop', Math.floor(index / 7) * 0.014)));
    if (highlight !== undefined) {
      const delay = 0.89 + highlight / Math.max(1, highlights.size - 1) * 0.98;
      calendar.push(square(x, y, 12, squares[4], 2, motion('pop', delay) + ` stroke="${squares[2]}" stroke-width="1"`));
    }
  }
  const axes = months.map(({ x, label }) => frame.text(label, x, 115, { size: 15, color: secondary })).join('') +
    [1, 3, 5].map((index, i) => frame.text(['M', 'W', 'F'][i], 35, 139 + index * pitch, { size: 15, color: secondary })).join('');
  const legend = frame.text('Less', 58, 277, { size: 15, color: secondary }) +
    squares.map((color, index) => square(106 + index * 16, 265, 12, color, 2)).join('') +
    frame.text('More', 191, 277, { size: 15, color: secondary }) +
    square(255, 265, 12, squares[4], 2, ` stroke="${squares[2]}"`) +
    frame.text('Longest streak', 277, 277, { size: 15, color: secondary });
  const metrics = [
    { label: 'Total contributions', value: format.format(activity.calendar.total), dates: days.length ? dateRange(days) : 'Past year' },
    { label: 'Current streak', value: `${runs.current.length} ${runs.current.length === 1 ? 'day' : 'days'}`, dates: dateRange(runs.current) },
    { label: 'Longest streak', value: `${runs.longest.length} ${runs.longest.length === 1 ? 'day' : 'days'}`, dates: dateRange(runs.longest) },
  ].map(({ label, value, dates }, index) => {
    const y = 94 + 82 * index;
    return frame.text(label, 932, y, { size: 16, color: secondary }) +
      frame.text(value, 932, y + 34, { size: 26, weight: 700 }) +
      frame.text(dates, 932, y + 59, { size: fit(dates, 14, 307), color: secondary });
  });
  return frame.finish(frame.heading('Contribution calendar') + (activity.sample ? frame.sample() : '') +
    box(903, 75, 1.5, 246, border) + axes + calendar.join('\n') + legend + metrics.join('\n'));
}

function projectHeading(theme) {
  const frame = card(widths.full, 80, theme, 'Selected projects', 11.3);
  const { squares } = theme;
  const grids = Array.from({ length: 24 }, (_, index) => {
    const x = 1120 + index % 8 * 16;
    const y = 17 + Math.floor(index / 8) * 16;
    return square(x, y, 11, squares[0]) + square(x, y, 11, squares[noise(index, 4) % 5], 2, motion('pop', index * 0.036));
  });
  return frame.finish(frame.heading('Selected projects') + grids.join(''));
}

function urlFor(value, allowEmail = false) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  if (allowEmail && /^(?:mailto:)?[^\s<>@:[\]]+@[^\s<>@:[\]]+\.[^\s<>@:[\]]+$/i.test(trimmed)) {
    return `mailto:${trimmed.replace(/^mailto:/i, '')}`;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // Null and bracketed placeholders have no destination.
  }
  return null;
}

function layoutProject(project, lines, pairLines) {
  let x = 34;
  let y = 148 + (pairLines - 1) * 28;
  const languageY = y;
  y += 18;
  const tags = project.tags.map(label => {
    const size = fit(label, 16, 532);
    const width = measure(label, size) + 20;
    if (x + width > 596) {
      x = 34;
      y += 35;
    }
    const tag = { label, size, width, x, y };
    x += width + 9;
    return tag;
  });
  return { project, lines, languageY, tags, height: y + 55 };
}

function projectCard(theme, mode, layout, height, url) {
  const { project, lines, languageY, tags } = layout;
  const { squares, border, secondary } = theme;
  const frame = card(widths.pair, height, theme, project.name, 12.1);
  const dot = languageColors[mode][project.language === 'PHP' ? 3 : 0];
  const heading = box(34, 26, 41, 41, squares[0], 8) + icon('Folder', 43, 34, 23, squares[4]) +
    frame.text(project.name, 90, 57, { size: fit(project.name, 30, 457), weight: 700 }) +
    (url ? icon('External', 568, 36, 26, squares[4]) : '');
  const description = lines.map((line, i) => frame.text(line, 34, 99 + 28 * i, { size: 20, color: secondary })).join('');
  const language = box(34, languageY - 13, 12, 12, dot, 6) +
    frame.text(project.language, 57, languageY, { size: 18 });
  const pills = tags.map(({ label, size, width, x, y }, index) => group(
    box(x, y, width, 28, squares[0], 5, ` stroke="${border}"`) +
    frame.text(label, x + 10, y + 19, { size, color: secondary }), motion('pop', 0.43 + index * 0.13)));
  return frame.finish(heading + group(description, motion('reveal', 0.11)) + language + pills.join('\n'));
}

function linkCard(theme, link) {
  const { squares } = theme;
  const frame = card(widths.link, 80, theme, link.name, 10.8);
  const button = box(18, 18, 44, 44, squares[0], 8) + icon(link.icon, 27, 27, 26, squares[4]) +
    frame.text(link.name, 78, 49, { size: fit(link.name, 25, 157), weight: 700 });
  return frame.finish(button + group(icon('External', 245, 26, 24, squares[4]), motion('pop', 0.27)));
}

function footer(theme) {
  const { squares, secondary } = theme;
  const command = `git push origin ${config.branch}`;
  const frame = card(widths.full, 88, theme, `${command} — Everything up-to-date`, 11.9);
  const prompt = box(29, 22, 44, 44, squares[0], 6) + icon('Terminal', 39, 32, 24, squares[4]) +
    frame.text(command, 90, 52, { size: fit(command, 24, 330), weight: 700 });
  const bar = Array.from({ length: 26 }, (_, i) => {
    const x = 435 + i * 18;
    const fill = squares[Math.min(4, 1 + Math.floor(i / 7))];
    return square(x, 37, 13, squares[0]) + square(x, 37, 13, fill, 2, motion('pop', i * 0.042));
  });
  return frame.finish(prompt + bar.join('') + group(
    frame.text('Everything up-to-date', 1245, 51, { size: 20, color: secondary, anchor: 'end' }), motion('reveal', 1.12)));
}

const days = [...activity.calendar.days].sort((a, b) => a.date.localeCompare(b.date));
const runs = calendarStreaks(days);
const shares = languageShares(activity.languages);
const pixels = await avatarPixels();
const sampled = activity.sample ? 'Sample data. ' : '';
const descriptions = config.projects.map(project => wrap(project.description, 20, 558));
const projects = config.projects.map((project, index) => {
  const partner = descriptions[index + (index % 2 ? -1 : 1)];
  return layoutProject(project, descriptions[index], Math.max(descriptions[index].length, partner?.length ?? 0));
});

function item(id, type, alt, draw, url = null) {
  return { id, type, alt, draw, url };
}

function pairs(items, count = 2) {
  const rows = [];
  for (let i = 0; i < items.length; i += count) rows.push(items.slice(i, i + count));
  return rows;
}

const rows = [
  [item('header', 'full', `${config.name} · ${config.role} · ${config.location} · @${config.username}`,
    (theme, mode) => header(theme, mode, pixels))],
  [item('about', 'full', `About. ${config.about.map(({ message, date }) => `${message}${date ? ` (${date})` : ''}`).join('. ')}`, about)],
  [item('stack', 'full', `Stack. ${config.stack.map(tool => tool.name).join(', ')}`, stack)],
  [
    item('stats', 'pair', `${sampled}GitHub stats. ${stats.map(([label, key]) => `${label} ${format.format(activity.stats[key])}`).join(', ')}`, statsCard),
    item('languages', 'pair', `${sampled}Repository languages. ${shares.map(({ name, percent }) => `${name} ${percent}%`).join(', ') || 'No language data'}`,
      (theme, mode) => languagesCard(theme, mode, shares)),
  ],
  [item('streak', 'full', `${sampled}Contribution calendar. ${activity.calendar.total} total contributions. Current streak ${runs.current.length} days. Longest streak ${runs.longest.length} days.`,
    theme => streak(theme, days, runs))],
  [item('projects', 'full', 'Selected projects', projectHeading)],
  ...pairs(projects.map((layout, index) => {
    const { project } = layout;
    const pair = projects.slice(index - index % 2, index - index % 2 + 2);
    const height = Math.max(...pair.map(entry => entry.height));
    const url = urlFor(project.url);
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return item(`project-${index + 1}-${slug}`, 'pair', `${project.name}. ${project.description} ${project.language}. ${project.tags.join(', ')}.`,
      (theme, mode) => projectCard(theme, mode, layout, height, url), url);
  })),
  ...pairs(config.links.flatMap((link, index) => {
    const url = urlFor(link.url, link.icon === 'Email');
    return url ? [item(`link-${index + 1}-${link.icon.toLowerCase()}`, 'link', link.name, theme => linkCard(theme, link), url)] : [];
  }), 4),
  [item('footer', 'full', `git push origin ${config.branch}. Everything up-to-date`, footer)],
];

const percentages = { full: '100%', pair: '49%', link: '23%' };
function picture({ id, type, alt, url }) {
  const path = `profile/cards/${id}`;
  const image = `<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img src="${path}-light.svg" width="${percentages[type]}" alt="${escape(alt)}"></picture>`;
  return url ? `<a href="${escape(url)}">${image}</a>` : image;
}

const cardsDirectory = new URL('cards/', here);
const files = await Promise.all(rows.flat().flatMap(({ id, draw }) => Object.entries(config.colors).map(async ([mode, theme]) => {
  return { name: `${id}-${mode}.svg`, markup: await draw(theme, mode) };
})));
await mkdir(cardsDirectory, { recursive: true });
await Promise.all(files.map(({ name, markup }) => writeFile(new URL(name, cardsDirectory), markup)));
const generated = new Set(files.map(file => file.name));
const prior = await readdir(cardsDirectory, { withFileTypes: true });
await Promise.all(prior.filter(file => file.isFile() && /-(light|dark)\.svg$/.test(file.name) && !generated.has(file.name))
  .map(file => unlink(new URL(encodeURIComponent(file.name), cardsDirectory))));

const readme = '<!-- Generated from profile/config.json by npm run render. Run npm run preview for a local preview. -->\n\n' +
  rows.map(row => `<p align="${row[0].type === 'pair' ? 'center' : 'left'}">\n  ${row.map(picture).join('\n  ')}\n</p>`).join('\n\n') + '\n';
await writeFile(new URL('../README.md', here), readme);
console.log(`Rendered ${files.length} SVGs and README.md${activity.sample ? ' with labeled sample data' : ''}.`);
