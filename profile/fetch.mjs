import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';

const token = process.env.GITHUB_TOKEN?.trim();
if (!token) {
  console.log('GITHUB_TOKEN is unset. Skipping the GitHub data refresh.');
  process.exit(0);
}

const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url), 'utf8'));
const dataDirectory = new URL('data/', import.meta.url);
const dataFile = new URL('github.json', dataDirectory);
const languageFields = `
  edges { size node { name } }
  pageInfo { endCursor hasNextPage }
`;

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30_000),
  });
  const scopes = (response.headers.get('x-oauth-scopes') ?? '').split(',').map(scope => scope.trim());
  if (scopes.some(scope => ['repo', 'user', 'read:user'].includes(scope))) {
    throw new Error('Use an Actions token or a token without private repository or read:user scope for the public profile.');
  }
  if (!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map(error => error.message).join('\n'));
  return data;
}

async function fetchProfile() {
  const until = new Date();
  const since = new Date(until);
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 364);
  const { user } = await graphql(`
    query Profile($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        followers { totalCount }
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount contributionLevel } }
          }
        }
      }
    }
  `, { login: username, from: since.toISOString(), to: until.toISOString() });
  if (!user) throw new Error(`GitHub user ${username} could not be found.`);

  let stars = 0;
  let repos = 0;
  const languageBytes = new Map();
  function countLanguages(connection) {
    for (const { size, node: { name } } of connection.edges) {
      languageBytes.set(name, (languageBytes.get(name) ?? 0) + size);
    }
  }

  let repositoryPage = { hasNextPage: true, endCursor: null };
  while (repositoryPage.hasNextPage) {
    const { user: { repositories } } = await graphql(`
      query Repositories($login: String!, $cursor: String) {
        user(login: $login) {
          repositories(first: 50, after: $cursor, privacy: PUBLIC, ownerAffiliations: [OWNER]) {
            nodes { id stargazerCount languages(first: 25) { ${languageFields} } }
            pageInfo { endCursor hasNextPage }
          }
        }
      }
    `, { login: username, cursor: repositoryPage.endCursor });
    for (const repo of repositories.nodes) {
      repos += 1;
      stars += repo.stargazerCount;
      let languages = repo.languages;
      countLanguages(languages);
      while (languages.pageInfo.hasNextPage) {
        const { node } = await graphql(`
          query Languages($id: ID!, $cursor: String!) {
            node(id: $id) {
              ... on Repository { languages(first: 100, after: $cursor) { ${languageFields} } }
            }
          }
        `, { id: repo.id, cursor: languages.pageInfo.endCursor });
        languages = node.languages;
        countLanguages(languages);
      }
    }
    repositoryPage = repositories.pageInfo;
  }

  const { contributionsCollection: activity } = user;
  const { contributionCalendar: calendar } = activity;
  const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  return {
    username,
    stats: {
      commits: activity.totalCommitContributions,
      pullRequests: activity.totalPullRequestContributions,
      issues: activity.totalIssueContributions,
      stars,
      repos,
      followers: user.followers.totalCount,
    },
    languages: [...languageBytes].map(([name, bytes]) => ({ name, bytes }))
      .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name, 'en')),
    calendar: {
      total: calendar.totalContributions,
      days: calendar.weeks.flatMap(({ contributionDays }) => contributionDays.map(day => ({
        date: day.date,
        count: day.contributionCount,
        level: Math.max(0, levels.indexOf(day.contributionLevel)),
      }))),
    },
  };
}

try {
  const data = await fetchProfile();
  await mkdir(dataDirectory, { recursive: true });
  const temporary = new URL(`github-${randomUUID()}.tmp`, dataDirectory);
  try {
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`);
    await rename(temporary, dataFile);
  } finally {
    await rm(temporary, { force: true });
  }
  console.log(`Saved public GitHub data for ${username} to profile/data/github.json.`);
} catch (error) {
  console.error(`GitHub data refresh failed: ${error.message}`);
  process.exitCode = 1;
}
