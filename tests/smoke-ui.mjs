import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  const cleanPath = (req.url || '/').split('?')[0];
  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const full = path.join(root, rel);
  if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(full);
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(`http://127.0.0.1:${port}`)) return route.continue();
    return route.abort();
  });

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.app-card', { timeout: 5000 });

  const heading = await page.textContent('h1');
  assert.ok(heading && heading.includes('v1.3.1'), `Unexpected heading: ${heading}`);

  const cardCount = await page.locator('.app-card').count();
  assert.equal(cardCount, 14, `Expected 12 fallback fleet cards, got ${cardCount}`);

  const ultraAmpVisible = await page.locator('.app-name', { hasText: 'Ultra-Amp' }).count();
  assert.equal(ultraAmpVisible, 1, 'Expected Ultra-Amp card in fleet grid');
  const hallVisible = await page.locator('.app-name', { hasText: 'Hall-of-Echoes' }).count();
  const ringerVisible = await page.locator('.app-name', { hasText: 'Ringer-Factory' }).count();
  assert.equal(hallVisible, 1, 'Expected Hall-of-Echoes card in fleet grid');
  assert.equal(ringerVisible, 1, 'Expected Ringer-Factory card in fleet grid');

  assert.deepEqual(errors, [], `Uncaught page errors: ${errors.join('; ')}`);
  await browser.close();
  console.log(`Playwright UI smoke passed (${cardCount} cards rendered, 0 page errors).`);
} finally {
  server.close();
}
