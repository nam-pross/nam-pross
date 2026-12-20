import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { calendarStreaks, dayIndex, sampleActivity } from './activity.mjs';
import { galaxy } from './galaxy.mjs';
import { hero } from './hero.mjs';
import { box, card, escape, fit, group, icon, measure, motion, square, star, thread, wrap } from './svg.mjs';

const here = import.meta.url;
const config = JSON.parse(await readFile(new URL('config.json', here), 'utf8'));
const cached = await readFile(new URL('data/github.json', here), 'utf8')
  .then(JSON.parse)
  .catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
const activity = cached?.username === config.username ? cached : sampleActivity();
const format = new Intl.NumberFormat('en-US');
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const widths = { full: 1280, pair: 630, link: 296 };
const palette = config.colors;
const theme = {
  card: palette.deepSpace,
  border: palette.starlightViolet,
  text: palette.starWhite,
  secondary: '#C9C4EA',
  squares: [palette.midnightBlue, palette.indigo, '#5645B6', palette.nebulaPurple, palette.starlightViolet],
  palette,
};
const themes = {
  light: { ...theme, card: '#080829', borderOpacity: 0.36 },
  dark: { ...theme, borderOpacity: 0.23 },
};
const heights = { header: 420, stack: 81 + Math.ceil(config.stack.length / 8) * 152 - 16 + 33,
  exploration: 366, streak: 340, projects: 80, link: 80, footer: 88 };

function layoutLog() {
  const head = `(HEAD -> ${config.branch})`;
  let y = 109;
  const entries = config.about.map(({ message, date }, index) => {
    const end = [date, index === 0 && head].filter(Boolean).join('  ');
    const lines = wrap(message, 19.5, 1059 - (end ? measure(end, 16) + 30 : 0));
    const entry = { message, end, lines, y, index };
    y += 44 + (lines.length - 1) * 27;
    return entry;
  });
  return { entries, height: Math.max(126, y - 5) };
}

function about(theme, sky, { entries, height }) {
  const { squares, border, secondary, text } = theme;
  const frame = card(widths.full, height, theme, 'About — git log', 13.6, sky);
  const nodes = entries.map(({ y }, index) => [43 + (index % 2) * 9, y - 6]);
  const branch = nodes.slice(1).map((point, index) => thread([nodes[index], point], border, 0.6,
    ` pathLength="1" stroke-dasharray="1"${motion('trace', 0.26 + index * 0.18)}`));
  const log = entries.map(({ message, end, lines, y: baseline, index }) => {
    const hash = createHash('sha256').update(message).digest('hex').slice(0, 7);
    const node = star(...nodes[index], index === 0 ? 3.2 : 2.4, index === 0 ? text : squares[4], index === 0);
    const row = frame.text(hash, 69, baseline, { color: squares[4], size: 20, weight: 700 }) +
      lines.map((line, i) => frame.text(line, 181, baseline + i * 27, { size: 19.5 })).join('') +
      (end ? frame.text(end, 1240, baseline, { color: secondary, size: 16, anchor: 'end' }) : '');
    const delay = 0.13 + index / Math.max(4, entries.length) * 0.92;
    return group(node, motion('pop', delay)) + group(row, motion('reveal', delay + 0.1));
  });
  return frame.finish(frame.heading('git log --graph') + thread([[34, 69], [1246, 69]], border, 0.19) + branch.join('\n') + log.join('\n'));
}

function stack(theme, sky) {
  const { card: background, border, squares, secondary, text } = theme;
  const size = 136;
  const gap = 16;
  const frame = card(widths.full, heights.stack, theme, 'Technology stack', 13.8, sky);
  const patterns = [
    [[15, 33], [46, 16], [93, 19], [119, 48], [105, 74]],
    [[15, 61], [30, 24], [78, 12], [113, 25], [118, 54]],
    [[17, 40], [32, 17], [84, 15], [107, 38], [121, 64]],
    [[20, 59], [24, 27], [65, 13], [105, 23], [117, 53]],
  ];
  const tiles = config.stack.map(({ name, icon: logo }, index) => {
    const x = 40 + (index % 8) * (size + gap);
    const y = 81 + Math.floor(index / 8) * (size + gap);
    const labelSize = 15.5;
    const lines = wrap(name, labelSize, 124);
    const points = patterns[index % patterns.length].map(([dx, dy]) => [x + dx, y + dy]);
    const delay = index / Math.max(1, config.stack.length) * 1.55;
    const asterism = thread(points, border, 0.34, ` pathLength="1" stroke-dasharray="1"${motion('trace', delay + 0.2)}`) +
      group(points.map(([px, py], i) => star(px, py, i === 1 ? 2.2 : 1.4, i === 1 ? text : squares[4], i === 1)).join(''), motion('reveal', delay));
    const label = lines.map((line, i) => frame.text(line, x + size / 2, y + 102 + i * 23 - (lines.length - 1) * 12,
      { size: labelSize, color: secondary, anchor: 'middle' })).join('');
    return box(x, y, size, size, background, 13, ` fill-opacity=".29" stroke="${border}" stroke-opacity=".16"`) +
      asterism + group(icon(logo, x + 48, y + 33, 40, text), motion('reveal', delay + 0.16)) + label;
  });
  return frame.finish(frame.heading('Stack') + tiles.join('\n'));
}

function explorationMap(theme, sky) {
  const frame = card(widths.full, heights.exploration, theme, 'Exploration map', 13.8, sky);
  const constellations = [
    { color: '#A6B7FF', points: [[-118, 136], [-65, 105], [0, 136], [65, 105], [118, 136], [65, 176], [0, 198], [-65, 176]],
      paths: [[0, 1, 2, 3, 4, 5, 6, 7, 0], [7, 2, 5]], core: 2 },
    { color: '#E1A6FF', points: [[-111, 171], [-64, 112], [0, 136], [58, 93], [114, 137], [53, 194], [-36, 197]],
      paths: [[0, 1, 2, 3, 4, 2, 5, 6, 0], [6, 2]], core: 2 },
    { color: '#90CEFF', points: [[-100, 184], [-79, 134], [-28, 119], [24, 89], [52, 124], [88, 159], [35, 180], [-10, 158], [75, 195]],
      paths: [[0, 1, 2, 3, 4, 5, 6, 7, 2], [6, 8]], core: 4 },
  ];
  const span = 1200 / config.exploration.length;
  const clusters = config.exploration.map((focus, index) => {
    const { color, points, paths, core } = constellations[index % constellations.length];
    const x = 40 + (index + 0.5) * span;
    const scale = Math.min(1, span / 300);
    const coordinates = points.map(([dx, y]) => [x + dx * scale, y]);
    const phase = (-index * 1.7).toFixed(2);
    const glow = `<ellipse class="map-nebula" style="--phase:${phase}s" cx="${x}" cy="148" rx="${143 * scale}" ry="85" fill="url(#map-light)"/>`;
    const delay = index * 0.42;
    const branches = paths.map((nodes, pathIndex) => {
      const route = nodes.map(node => coordinates[node]);
      const trace = thread(route, color, 0.54, ` pathLength="1" stroke-dasharray="1"${motion('trace', 0.4 + delay + pathIndex * 0.2)}`);
      const tail = thread(route, color, 0.58, ' pathLength="1" class="map-trail"');
      const head = thread(route, '#FFFFFF', 0.95, ' pathLength="1" class="map-travel-head"');
      return thread(route, color, 0.23) + trace + group(tail + head,
        ` class="map-travel" style="--phase:${(-index * 1.26 - pathIndex * 0.92).toFixed(2)}s"`);
    });
    const [coreX, coreY] = coordinates[core];
    const flare = group(`<circle cx="${coreX}" cy="${coreY}" r="32" fill="url(#map-flare-light)"/>` +
      `<path d="M${coreX - 22} ${coreY}h44M${coreX} ${coreY - 21}v42" fill="none" stroke="${color}" stroke-opacity=".65" stroke-width=".7"/>`,
      ` class="map-flare" style="--phase:${phase}s"`);
    const lights = coordinates.map(([px, py], point) => group(
      star(px, py, point === core ? 3.6 : 2, point === core ? theme.text : color, point === core || point % 3 === 0),
      ` class="map-glint" style="--period:${(3.2 + (point % 5) * 0.56).toFixed(2)}s;--phase:${(-(index * 0.67 + point * 0.28)).toFixed(2)}s"`));
    const caption = frame.text(focus.name, x, 261, { size: fit(focus.name, 27, span - 32), anchor: 'middle', weight: 700 }) +
      wrap(focus.detail, 18, span - 38).map((line, lineIndex) => frame.text(line, x, 301 + lineIndex * 24,
        { size: 18, color: theme.secondary, anchor: 'middle' })).join('');
    return glow + branches.join('') + flare + lights.map((light, i) => group(light, motion('pop', delay + i * 0.08))).join('') + caption;
  });
  const defs = `<radialGradient id="map-light"><stop stop-color="#7734C9" stop-opacity=".44"/><stop offset="1" stop-color="#301B80" stop-opacity="0"/></radialGradient>
<radialGradient id="map-flare-light"><stop stop-color="#FFFFFF" stop-opacity=".85"/><stop offset=".32" stop-color="#D386FF" stop-opacity=".47"/><stop offset="1" stop-color="#7734C9" stop-opacity="0"/></radialGradient>`;
  const css = `
.map-glint{animation:map-twinkle var(--period) ease-in-out var(--phase) infinite;opacity:.82;transform-box:fill-box;transform-origin:center}
.map-nebula{opacity:.61;animation:map-breathe 10.5s ease-in-out var(--phase) infinite}
.map-flare{opacity:.16;animation:map-flash 5.8s ease-in-out var(--phase) infinite;transform-box:fill-box;transform-origin:center}
.map-travel{opacity:0;animation:map-pass 5.8s linear var(--phase) infinite}
.map-trail{stroke-width:5;stroke-dasharray:.12 .88}
.map-travel-head{stroke-width:2.3;stroke-dasharray:.038 .962;stroke-dashoffset:-.072;animation:map-pass-head 5.8s linear var(--phase) infinite}
@keyframes map-twinkle{0%,100%{opacity:.32;transform:scale(.78)}36%{opacity:.61;transform:scale(1)}54%{opacity:1;transform:scale(1.38)}71%{opacity:.67;transform:scale(1)}}
@keyframes map-breathe{0%,100%{opacity:.46}46%{opacity:.92}}
@keyframes map-flash{0%,18%,100%{opacity:.13;transform:scale(.78)}39%{opacity:.91;transform:scale(1.2)}49%{opacity:.52;transform:scale(.98)}69%{opacity:.2;transform:scale(.84)}}
@keyframes map-pass{0%,9%{opacity:0;stroke-dashoffset:0}19%,56%{opacity:1}69%,100%{opacity:0;stroke-dashoffset:-1}}
@keyframes map-pass-head{0%,9%{stroke-dashoffset:-.072}69%,100%{stroke-dashoffset:-1.072}}`;
  return frame.finish(frame.heading('Exploration map') + clusters.join('\n'), defs, css);
}

function dateRange(days) {
  if (!days.length) return 'No active days';
  const first = new Date(days[0].date);
  const last = new Date(days.at(-1).date);
  if (days.length === 1) return fullDate.format(first);
  return fullDate.formatRange(first, last);
}

function streakDuration(days) {
  return `${days.length} ${days.length === 1 ? 'day' : 'days'}`;
}

function streak(theme, sky, days, runs) {
  const { squares, border, secondary, text } = theme;
  const frame = card(widths.full, heights.streak, theme, 'Contribution calendar and streaks', 14, sky);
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
    calendar.push(square(x, y, 12, squares[0], 2, ` fill-opacity=".72" stroke="${border}" stroke-opacity=".1"`));
    if (level > 0) calendar.push(square(x, y, 12, squares[level], 2, motion('pop', Math.floor(index / 7) * 0.014)));
    if (highlight !== undefined) {
      const delay = 0.89 + highlight / Math.max(1, highlights.size - 1) * 0.98;
      calendar.push(square(x, y, 12, squares[4], 2, motion('pop', delay) + ` stroke="${text}" stroke-opacity=".6" stroke-width="1"`));
    }
  }
  const axes = months.map(({ x, label }) => frame.text(label, x, 115, { size: 15, color: secondary })).join('') +
    [1, 3, 5].map((index, i) => frame.text(['M', 'W', 'F'][i], 35, 139 + index * pitch, { size: 15, color: secondary })).join('');
  const legend = frame.text('Less', 58, 277, { size: 15, color: secondary }) +
    squares.map((color, index) => square(106 + index * 16, 265, 12, color, 2)).join('') +
    frame.text('More', 191, 277, { size: 15, color: secondary }) +
    square(255, 265, 12, squares[4], 2, ` stroke="${text}" stroke-opacity=".6"`) +
    frame.text('Longest streak', 277, 277, { size: 15, color: secondary });
  const metrics = [
    { label: 'Total contributions', value: format.format(activity.calendar.total), dates: days.length ? dateRange(days) : 'Past year' },
    { label: 'Current streak', value: streakDuration(runs.current), dates: dateRange(runs.current) },
    { label: 'Longest streak', value: streakDuration(runs.longest), dates: dateRange(runs.longest) },
  ].map(({ label, value, dates }, index) => {
    const y = 94 + 82 * index;
    return frame.text(label, 932, y, { size: 16, color: secondary }) +
      frame.text(value, 932, y + 34, { size: 26, weight: 700 }) +
      frame.text(dates, 932, y + 59, { size: fit(dates, 14, 307), color: secondary });
  });
  return frame.finish(frame.heading('Contribution calendar') + (activity.sample ? frame.sample() : '') +
    thread([[903, 75], [903, 321]], border, 0.2) + axes + calendar.join('\n') + legend + metrics.join('\n'));
}

function projectHeading(theme, sky) {
  const frame = card(widths.full, heights.projects, theme, 'Selected projects', 13.4, sky);
  const points = [[1019, 47], [1077, 24], [1119, 52], [1151, 35], [1193, 47], [1240, 20]];
  const figure = thread(points, theme.border, 0.49, ` pathLength="1" stroke-dasharray="1"${motion('trace', 0.36)}`) +
    points.map(([x, y], index) => group(star(x, y, index === 1 ? 3.2 : 2.2,
      index === 1 ? theme.text : theme.border, index === 1), motion('pop', index * 0.12))).join('');
  return frame.finish(frame.heading('Selected projects') + figure);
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

function projectCard(theme, sky, layout, height, url) {
  const { project, lines, languageY, tags } = layout;
  const { card: background, border, secondary } = theme;
  const frame = card(widths.pair, height, theme, project.name, 13.1, sky);
  const dot = project.language === 'PHP' ? '#B78AF8' : '#829BFF';
  const heading = frame.heading(project.name, url ? 477 : 527) +
    (url ? icon('External', 566, 28, 27, border) : '');
  const description = lines.map((line, i) => frame.text(line, 34, 99 + 28 * i, { size: 20, color: secondary })).join('');
  const language = star(40, languageY - 6, 3.5, dot) +
    frame.text(project.language, 57, languageY, { size: 18 });
  const pills = tags.map(({ label, size, width, x, y }, index) => group(
    box(x, y, width, 28, background, 14, ` fill-opacity=".43" stroke="${border}" stroke-opacity=".24"`) +
    frame.text(label, x + 10, y + 19, { size, color: secondary }), motion('pop', 0.43 + index * 0.13)));
  return frame.finish(heading + thread([[34, 67], [595, 67]], border, 0.18) + description + language + pills.join('\n'));
}

function linkCard(theme, sky, link) {
  const { border, text } = theme;
  const frame = card(widths.link, heights.link, theme, link.name, 13.3, sky);
  const button = star(30, 24, 1.8, border, true) + icon(link.icon, 35, 27, 26, text) +
    frame.text(link.name, 78, 49, { size: fit(link.name, 25, 157), weight: 700 });
  return frame.finish(button + icon('External', 245, 27, 24, border));
}

function footer(theme, sky) {
  const { border, squares, secondary } = theme;
  const command = `git push origin ${config.branch}`;
  const frame = card(widths.full, heights.footer, theme, `${command} — Everything up-to-date`, 13.8, sky);
  const prompt = icon('Terminal', 39, 32, 24, squares[4]) +
    frame.text(command, 90, 52, { size: fit(command, 24, 330), weight: 700 });
  const bar = Array.from({ length: 26 }, (_, i) => {
    const x = 435 + i * 18;
    const fill = squares[Math.min(4, 2 + Math.floor(i / 9))];
    return square(x, 39, 9, squares[0], 2) + square(x, 39, 9, fill, 2, motion('pop', i * 0.055));
  });
  return frame.finish(prompt + thread([[439, 43.5], [890, 43.5]], border, 0.22) + bar.join('') + group(
    frame.text('Everything up-to-date', 1245, 51, { size: 20, color: secondary, anchor: 'end' }), motion('reveal', 1.12)));
}

const days = [...activity.calendar.days].sort((a, b) => a.date.localeCompare(b.date));
const runs = calendarStreaks(days);
const sampled = activity.sample ? 'Sample data. ' : '';
const log = layoutLog();
const descriptions = config.projects.map(project => wrap(project.description, 20, 558));
const projects = config.projects.map((project, index) => {
  const partner = descriptions[index + (index % 2 ? -1 : 1)];
  return layoutProject(project, descriptions[index], Math.max(descriptions[index].length, partner?.length ?? 0));
});

function item(id, type, height, alt, draw, url = null) {
  return { id, type, height, alt, draw, url };
}

function pairs(items, count = 2) {
  const rows = [];
  for (let i = 0; i < items.length; i += count) rows.push(items.slice(i, i + count));
  return rows;
}

const rows = [
  [item('header', 'full', heights.header, `${config.name} · ${config.role} · ${config.location} · @${config.username}`,
    (theme, sky) => hero(config, theme, sky))],
  [item('about', 'full', log.height, `About. ${config.about.map(({ message, date }) => `${message}${date ? ` (${date})` : ''}`).join('. ')}`,
    (theme, sky) => about(theme, sky, log))],
  [item('stack', 'full', heights.stack, `Stack. ${config.stack.map(tool => tool.name).join(', ')}`, stack)],
  [item('exploration', 'full', heights.exploration, `Exploration map. ${config.exploration.map(({ name, detail }) => `${name}: ${detail}`).join('. ')}`, explorationMap)],
  [item('streak', 'full', heights.streak, `${sampled}Contribution calendar. ${activity.calendar.total} total contributions. Current streak ${streakDuration(runs.current)}. Longest streak ${streakDuration(runs.longest)}.`,
    (theme, sky) => streak(theme, sky, days, runs))],
  [item('projects', 'full', heights.projects, 'Selected projects', projectHeading)],
  ...pairs(projects.map((layout, index) => {
    const { project } = layout;
    const pair = projects.slice(index - index % 2, index - index % 2 + 2);
    const height = Math.max(...pair.map(entry => entry.height));
    const url = urlFor(project.url);
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return item(`project-${index + 1}-${slug}`, 'pair', height, `${project.name}. ${project.description} ${project.language}. ${project.tags.join(', ')}.`,
      (theme, sky) => projectCard(theme, sky, layout, height, url), url);
  })),
  ...pairs(config.links.flatMap((link, index) => {
    const url = urlFor(link.url, link.icon === 'Email');
    return url ? [item(`link-${index + 1}-${link.icon.toLowerCase()}`, 'link', heights.link, link.name,
      (theme, sky) => linkCard(theme, sky, link), url)] : [];
  }), 4),
  [item('footer', 'full', heights.footer, `git push origin ${config.branch}. Everything up-to-date`, footer)],
];

const percentages = { full: '100%', pair: '49%', link: '23%' };
function picture({ id, type, alt, url }) {
  const path = `profile/cards/${id}`;
  const image = `<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img src="${path}-light.svg" width="${percentages[type]}" alt="${escape(alt)}"></picture>`;
  return url ? `<a href="${escape(url)}">${image}</a>` : image;
}

const cardsDirectory = new URL('cards/', here);
const reference = new URL(config.galaxy, here);
const rowGap = 24;
let atlasHeight = 0;
const placements = rows.flatMap(row => {
  const y = atlasHeight;
  atlasHeight += Math.max(...row.map(entry => entry.height)) + rowGap;
  return row.map((entry, index) => ({ ...entry, y, x: index * (widths[entry.type] + 20) }));
});
atlasHeight -= rowGap;
const files = await Promise.all(placements.flatMap(({ id, x, y, draw }) => Object.entries(themes).map(async ([mode, theme]) => {
  const sky = (width, height) => galaxy(width, height,
    { x, y, atlasWidth: widths.full, atlasHeight, reference, variant: mode, hero: id === 'header' });
  return { name: `${id}-${mode}.svg`, markup: await draw(theme, sky) };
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
