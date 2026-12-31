import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const utils = require(path.join(root, 'src', 'fleet-utils.js'));

test('escapeHtml neutralizes HTML special characters', () => {
  assert.equal(utils.escapeHtml('<img src="x" onerror=\'alert(1)\'>&'), '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;&amp;');
  assert.equal(utils.escapeHtml(null), '');
});

test('fmtRel formats seconds, minutes, hours, days, and invalid dates', () => {
  const now = Date.parse('2026-12-28T12:00:00Z');
  assert.equal(utils.fmtRel('2026-12-28T11:59:30Z', now), '30s ago');
  assert.equal(utils.fmtRel('2026-12-28T11:45:00Z', now), '15m ago');
  assert.equal(utils.fmtRel('2026-12-28T09:00:00Z', now), '3h ago');
  assert.equal(utils.fmtRel('2026-12-26T12:00:00Z', now), '2d ago');
  assert.equal(utils.fmtRel('', now), '—');
  assert.equal(utils.fmtRel('not-a-date', now), '—');
});

test('classifyRepo distinguishes Pages, Backend, and Native Android repos', () => {
  const opts = { owner: 'distantvision85-svg', cloudRunHealthUrl: 'https://example.run.app/api/health', execUrl: 'https://script.google.com/exec' };

  const pages = utils.classifyRepo({ name: 'Bead-Wizard' }, opts);
  assert.equal(pages.kind, 'pages');
  assert.equal(pages.primaryUrl, 'https://distantvision85-svg.github.io/Bead-Wizard/');
  assert.equal(pages.primaryLabel, 'Open ↗');

  const native = utils.classifyRepo({ name: 'Ultra-Amp' }, opts);
  assert.equal(native.kind, 'native');
  assert.equal(native.primaryUrl, 'https://github.com/distantvision85-svg/Ultra-Amp/releases');
  assert.equal(native.primaryLabel, 'Releases ↗');
  assert.equal(native.defaultBadgeText, 'ANDROID');

  const backend = utils.classifyRepo({ name: 'apps-backend' }, opts);
  assert.equal(backend.kind, 'backend');
  assert.equal(backend.primaryUrl, 'https://example.run.app/api/health');
  assert.equal(backend.primaryLabel, 'Health ↗');
});

test('filterFleetRepos dedupes and includes native Ultra-Amp alongside pages & backends', () => {
  const sample = [
    { name: 'Bead-Wizard', has_pages: true },
    { name: 'Bead-Wizard', has_pages: true },
    { name: 'Ultra-Amp', has_pages: false },
    { name: 'Hall-of-Echoes', has_pages: false, language: 'Kotlin' },
    { name: 'Ringer-Factory', has_pages: false, language: 'Kotlin' },
    { name: 'Future-Droid-App', has_pages: false, language: 'Kotlin' },
    { name: 'apps-backend', has_pages: false },
    { name: 'unrelated-scratch', has_pages: false }
  ];
  const filtered = utils.filterFleetRepos(sample);
  assert.deepEqual(filtered.map((r) => r.name), ['Bead-Wizard', 'Ultra-Amp', 'Hall-of-Echoes', 'Ringer-Factory', 'Future-Droid-App', 'apps-backend']);
  assert.equal(utils.classifyRepo({ name: 'Future-Droid-App', language: 'Kotlin' }, { owner: 'distantvision85-svg' }).kind, 'native');
  assert.equal(utils.buildFallbackRepos().length, 14);
});

test('classifyCiRun maps GitHub Actions statuses accurately', () => {
  assert.equal(utils.classifyCiRun({ status: 'completed', conclusion: 'success', html_url: 'https://x' }).label, 'CI PASS');
  assert.equal(utils.classifyCiRun({ status: 'completed', conclusion: 'failure', html_url: 'https://x' }).label, 'CI FAIL');
  assert.equal(utils.classifyCiRun({ status: 'in_progress', conclusion: null, html_url: 'https://x' }).label, 'CI RUNNING');
  assert.equal(utils.classifyCiRun(null).label, 'CI —');
});

test('PWA manifest, service worker, index.html, and weekly Dependabot contracts hold', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.id, './');
  assert.ok(manifest.icons.every((i) => !i.purpose.includes(' ')), 'Icon purposes must be split, not combined');
  assert.equal(manifest.icons.length, 4);

  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.includes(`app-factory-pwa-${utils.APP_VERSION}`), 'sw.js CACHE_NAME must stay in sync with APP_VERSION');
  assert.ok(sw.includes('./styles.css'));
  assert.ok(sw.includes('./src/fleet-utils.js'));
  assert.ok(sw.includes('resp.ok'));
  assert.ok(sw.includes("event.request.mode === 'navigate'"));

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('./styles.css'));
  assert.ok(html.includes('./src/fleet-utils.js'));
  assert.ok(html.includes(utils.APP_VERSION));
  assert.ok(!html.includes('v1.2.3') && !html.includes('v1.2.4'));

  const dependabot = fs.readFileSync(path.join(root, '.github', 'dependabot.yml'), 'utf8');
  assert.ok(dependabot.includes('interval: "weekly"'));
});

test('pickLatestApkAsset extracts APK download metadata cleanly', () => {
  const rel = {
    tag_name: 'v2.63.0',
    html_url: 'https://github.com/distantvision85-svg/Ultra-Amp/releases/tag/v2.63.0',
    assets: [
      { name: 'checksums.txt', browser_download_url: 'https://example.com/checksums.txt', size: 128 },
      { name: 'Ultra-Amp-v2.63.0.apk', browser_download_url: 'https://example.com/Ultra-Amp-v2.63.0.apk', size: 15728640 }
    ]
  };
  const info = utils.pickLatestApkAsset(rel);
  assert.equal(info.tag, 'v2.63.0');
  assert.equal(info.isApk, true);
  assert.equal(info.url, 'https://example.com/Ultra-Amp-v2.63.0.apk');
  assert.equal(info.sizeMb, '15.0');

  const noApk = utils.pickLatestApkAsset({ tag_name: 'v1.0.0', html_url: 'https://example.com/rel', assets: [] });
  assert.equal(noApk.isApk, false);
  assert.equal(noApk.url, 'https://example.com/rel');
    assert.equal(utils.pickLatestApkAsset(null), null);
});

test('isSafeHttpsUrl allows https URLs and rejects unsafe schemes', () => {
  assert.equal(utils.isSafeHttpsUrl('https://script.google.com/macros/s/abc/exec'), true);
  assert.equal(utils.isSafeHttpsUrl('javascript:alert(1)'), false);
  assert.equal(utils.isSafeHttpsUrl('http://example.com'), false);
  assert.equal(utils.isSafeHttpsUrl('not-a-url'), false);
  assert.equal(utils.isSafeHttpsUrl(''), false);
});
