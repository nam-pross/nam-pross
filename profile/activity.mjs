const dayMilliseconds = 86_400_000;
export const dayIndex = date => Date.parse(`${date}T00:00:00Z`) / dayMilliseconds;
const dateAt = index => new Date(index * dayMilliseconds).toISOString().slice(0, 10);

export function calendarStreaks(days) {
  let run = [];
  let longest = [];
  let current = [];
  for (let index = 0; index < days.length; index++) {
    const day = days[index];
    if (day.count <= 0) {
      run = [];
      continue;
    }
    if (run.length && dayIndex(day.date) - dayIndex(run.at(-1).date) !== 1) run = [];
    run.push(day);
    if (run.length >= longest.length) longest = run.slice();
    // A quiet last day can still receive contributions before it closes.
    if (index === days.length - 1 ||
        (index === days.length - 2 && dayIndex(days.at(-1).date) - dayIndex(day.date) === 1 && !days.at(-1).count)) {
      current = run.slice();
    }
  }
  return { longest, current };
}

export function languageShares(languages) {
  const sorted = languages.filter(item => item.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name, 'en'));
  if (sorted.length > 7) {
    const remaining = sorted.splice(6);
    sorted.push({ name: 'Other', bytes: remaining.reduce((sum, item) => sum + item.bytes, 0) });
  }
  const total = sorted.reduce((sum, item) => sum + item.bytes, 0);
  const shares = sorted.map((item, index) => {
    const share = item.bytes / total * 100;
    const percent = Math.floor(share);
    return { name: item.name, percent, remainder: share - percent, index };
  });
  const leftover = 100 - shares.reduce((sum, share) => sum + share.percent, 0);
  [...shares].sort((a, b) => b.remainder - a.remainder || a.index - b.index)
    .slice(0, leftover).forEach(share => share.percent++);
  return shares;
}

export function sampleActivity() {
  const start = dayIndex('2025-01-01');
  const days = Array.from({ length: 365 }, (_, index) => {
    const seed = (Math.imul(index + 63, 2654435761) >>> 24) % 17;
    const active = (index >= 220 && index < 245) || index >= 358 ||
      (index !== 219 && index !== 245 && index !== 357 && index % 8 !== 0 && seed >= 7);
    const count = active ? 1 + seed % 7 : 0;
    return { date: dateAt(start + index), count, level: Math.min(4, Math.ceil(count / 2)) };
  });
  return {
    sample: true,
    stats: { commits: 374, pullRequests: 24, issues: 11, stars: 53, repos: 12, followers: 17 },
    languages: [
      { name: 'Python', bytes: 4600 }, { name: 'TypeScript', bytes: 2300 },
      { name: 'PHP', bytes: 1600 }, { name: 'JavaScript', bytes: 800 },
      { name: 'CSS', bytes: 500 }, { name: 'HTML', bytes: 200 },
    ],
    calendar: { total: days.reduce((sum, day) => sum + day.count, 0), days },
  };
}
