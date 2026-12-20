import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { calendarStreaks, dayIndex, languageShares, sampleActivity } from './activity.mjs';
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
const stats = [['Commits', 'commits'], ['PRs', 'pullRequests'], ['Issues', 'issues'], ['Stars', 'stars'], ['Repos', 'repos']];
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
const languageColors = ['#829BFF', '#B78AF8', '#E096DF', '#6E74DD', '#8EBCDF', '#CBC0FA', '#82629F'];
const heights = { header: 420, stack: 81 + Math.ceil(config.stack.length / 8) * 152 - 16 + 33,
  data: 366, streak: 340, projects: 80, link: 80, footer: 88 };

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

function statsCard(theme, sky) {
  const { border, squares, secondary } = theme;
  const frame = card(widths.pair, heights.data, theme, 'GitHub stats', 13.2, sky);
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
        return square(left, y, 17, squares[0], 2, ` fill-opacity=".66" stroke="${border}" stroke-opacity=".09"`) +
          (block < blocks ? square(left, y, 17, fill, 2, motion('drop', d + column * 0.024)) : '');
      }).join('');
    }).join('\n');
    const value = format.format(n);
    return tower + group(frame.text(value, x, base - 21 * blocks - 10,
      { size: fit(value, 27, 103), weight: 700, anchor: 'middle' }), motion('drop', 0.33 + index * 0.09 + blocks * 0.075)) +
      frame.text(label, x, 310, { size: 22, anchor: 'middle' });
  });
  const note = 'Commits, PRs & issues · past year';
  return frame.finish(frame.heading('GitHub stats') + (activity.sample ? frame.sample() : '') + towers.join('\n') +
    thread([[34, 325], [596, 325]], border, 0.19) + frame.text(note, 34, 350, { size: 16, color: secondary }));
}

function languagesCard(theme, sky, shares) {
  const { squares, secondary } = theme;
  const frame = card(widths.pair, heights.data, theme, 'Repository languages', 13.5, sky);
  const distribution = shares.flatMap(({ percent }, index) => Array(percent).fill(languageColors[index]));
  const matrix = Array.from({ length: 100 }, (_, index) => {
    const x = 35 + index % 10 * 23.3;
    const y = 82 + Math.floor(index / 10) * 23.3;
    return square(x, y, 19.5, squares[0], 3) + (distribution[index]
      ? square(x, y, 19.5, distribution[index], 3, motion('pop', index * 0.012)) : '');
  });
  const legend = shares.map(({ name, percent }, index) => {
    const y = 104 + index * 34;
    return group(star(305, y - 7, 3.1, languageColors[index]) +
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
    { label: 'Current streak', value: `${runs.current.length} ${runs.current.length === 1 ? 'day' : 'days'}`, dates: dateRange(runs.current) },
    { label: 'Longest streak', value: `${runs.longest.length} ${runs.longest.length === 1 ? 'day' : 'days'}`, dates: dateRange(runs.longest) },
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
  const dot = languageColors[project.language === 'PHP' ? 1 : 0];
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
const shares = languageShares(activity.languages);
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
  [
    item('stats', 'pair', heights.data, `${sampled}GitHub stats. ${stats.map(([label, key]) => `${label} ${format.format(activity.stats[key])}`).join(', ')}`, statsCard),
    item('languages', 'pair', heights.data, `${sampled}Repository languages. ${shares.map(({ name, percent }) => `${name} ${percent}%`).join(', ') || 'No language data'}`,
      (theme, sky) => languagesCard(theme, sky, shares)),
  ],
  [item('streak', 'full', heights.streak, `${sampled}Contribution calendar. ${activity.calendar.total} total contributions. Current streak ${runs.current.length} days. Longest streak ${runs.longest.length} days.`,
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
