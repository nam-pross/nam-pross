import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const root = new URL('../', import.meta.url);
const port = Number(process.env.PORT ?? 4173);

function renderTheme(readme, theme) {
  return readme.replace(/<source[^>]*>/g, '').replaceAll('-light.svg"', `-${theme}.svg"`);
}

function page(readme) {
  const themes = ['light', 'dark'];
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GitHub profile README preview</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; background: #fff; color: #1f2328; font: 16px/1.5 system-ui, sans-serif }
  nav { max-width: 944px; margin: auto; padding: 16px 24px; display: flex; flex-wrap: wrap; gap: 16px; align-items: baseline }
  h1 { font-size: 18px; margin: 0; margin-right: auto }
  nav a { color: inherit; text-underline-offset: .22em }
  section { padding: 16px 24px 24px; background: #fff; color: #1f2328 }
  section.dark { background: #0d1117; color: #e6edf3; color-scheme: dark }
  article { max-width: 896px; margin: 0 auto }
  h2 { font-size: 16px; margin: 0 0 16px; font-weight: 600 }
  p { margin: 0 0 16px }
  p[align="center"] { text-align: center }
  img { max-width: 100%; height: auto; vertical-align: middle }
  @media (max-width: 520px) { section, nav { padding-inline: 12px } }
</style>
<nav><h1>GitHub profile README preview</h1><a href="#light">Light</a><a href="#dark">Dark</a></nav>
<main>
${themes.map(theme => `<section id="${theme}" class="${theme}"><article><h2>${theme === 'light' ? 'Light' : 'Dark'}</h2>\n${renderTheme(readme, theme)}</article></section>`).join('\n')}
</main>
</html>`;
}

const server = createServer(async (request, response) => {
  const path = request.url?.split('?')[0];
  try {
    if (path === '/') {
      const readme = await readFile(new URL('README.md', root), 'utf8');
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(page(readme));
    } else if (/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(path)) {
      const image = await readFile(new URL(path.slice(1), root));
      response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
      response.end(image);
    } else {
      response.writeHead(404).end();
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Profile preview: http://127.0.0.1:${server.address().port}/`);
});
