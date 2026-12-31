// Pure, testable fleet & formatting helpers for App Factory PWA (v1.4.1)
(function (rootScope) {
  'use strict';

  const APP_VERSION = 'v1.4.1';
  const KNOWN_APPS = [
    'App-Factory', 'Insulation-Pro', 'Aegis-Paws', 'Distant-Vision-Global',
    'BC-Agate-Explorer', 'Bead-Wizard', 'RockID-Pro', 'MultiAxis-Cam', 'gun-smith-studio'
  ];
  const BACKEND_REPOS = ['ai-memory-app', 'apps-backend'];
  const NATIVE_REPOS = ['Ultra-Amp', 'Hall-of-Echoes', 'Ringer-Factory'];

  function isSafeHttpsUrl(raw) {
    if (!raw || typeof raw !== 'string') return false;
    try {
      const u = new URL(raw.trim());
      return u.protocol === 'https:' && Boolean(u.hostname);
    } catch {
      return false;
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function fmtRel(iso, nowMs) {
    if (!iso) return '—';
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return '—';
    const base = typeof nowMs === 'number' ? nowMs : Date.now();
    const sec = Math.max(0, Math.round((base - t) / 1000));
    if (sec < 60) return sec + 's ago';
    if (sec < 3600) return Math.round(sec / 60) + 'm ago';
    if (sec < 86400) return Math.round(sec / 3600) + 'h ago';
    return Math.round(sec / 86400) + 'd ago';
  }

  function isNativeRepo(repo) {
    if (!repo || !repo.name) return false;
    if (NATIVE_REPOS.includes(repo.name)) return true;
    const lang = String(repo.language || '').toLowerCase();
    return lang === 'kotlin' || lang === 'java';
  }

  function filterFleetRepos(repos) {
    if (!Array.isArray(repos)) return [];
    const seen = new Set();
    const out = [];
    for (const r of repos) {
      if (!r || !r.name || seen.has(r.name)) continue;
      if (
        r.has_pages ||
        KNOWN_APPS.includes(r.name) ||
        BACKEND_REPOS.includes(r.name) ||
        isNativeRepo(r)
      ) {
        seen.add(r.name);
        out.push(r);
      }
    }
    return out;
  }

  function classifyRepo(repo, opts) {
    const name = String((repo && repo.name) || '');
    const owner = (opts && opts.owner) || 'distantvision85-svg';
    const cloudRunHealthUrl = (opts && opts.cloudRunHealthUrl) || '';
    const execUrl = (opts && opts.execUrl) || '';

    if (BACKEND_REPOS.includes(name)) {
      return {
        kind: 'backend',
        primaryUrl: name === 'apps-backend' ? cloudRunHealthUrl : (execUrl + '?action=ui'),
        primaryLabel: name === 'apps-backend' ? 'Health ↗' : 'UI ↗',
        defaultDesc: 'Cloud backend service',
        defaultBadgeClass: 'warn',
        defaultBadgeText: 'BACKEND'
      };
    }

    if (isNativeRepo(repo)) {
      return {
        kind: 'native',
        primaryUrl: 'https://github.com/' + owner + '/' + encodeURIComponent(name) + '/releases',
        primaryLabel: 'Releases ↗',
        defaultDesc: 'Native Android application',
        defaultBadgeClass: 'ok',
        defaultBadgeText: 'ANDROID'
      };
    }

    return {
      kind: 'pages',
      primaryUrl: 'https://' + owner + '.github.io/' + encodeURIComponent(name) + '/',
      primaryLabel: 'Open ↗',
      defaultDesc: 'GitHub Pages web application',
      defaultBadgeClass: 'info',
      defaultBadgeText: 'LIVE'
    };
  }

  function classifyCiRun(run) {
    if (!run) return { cls: 'info', label: 'CI —', url: '' };
    const url = run.html_url || '';
    if (run.status && run.status !== 'completed') {
      return { cls: 'warn', label: 'CI RUNNING', url };
    }
    if (run.conclusion === 'success') {
      return { cls: 'ok', label: 'CI PASS', url };
    }
    if (run.conclusion === 'failure' || run.conclusion === 'timed_out' || run.conclusion === 'cancelled') {
      return { cls: 'err', label: 'CI FAIL', url };
    }
    return { cls: 'info', label: 'CI —', url };
  }

  function pickLatestApkAsset(release) {
    if (!release || typeof release !== 'object') return null;
    const tag = String(release.tag_name || '').trim();
    const htmlUrl = String(release.html_url || '').trim();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apk = assets.find((a) => a && /\.apk$/i.test(String(a.name || '')) && a.browser_download_url) || null;
    if (!tag && !apk && !htmlUrl) return null;
    return {
      tag: tag || 'latest',
      url: apk ? String(apk.browser_download_url) : htmlUrl,
      isApk: Boolean(apk),
      assetName: apk ? String(apk.name) : '',
      sizeMb: apk && apk.size ? (Number(apk.size) / (1024 * 1024)).toFixed(1) : ''
    };
  }

  function buildFallbackRepos() {
    return [
      ...KNOWN_APPS.map((name) => ({ name, description: 'GitHub Pages web application', pushed_at: '', has_pages: true })),
      ...NATIVE_REPOS.map((name) => ({ name, description: 'Native Android application', pushed_at: '', has_pages: false })),
      ...BACKEND_REPOS.map((name) => ({ name, description: 'Cloud backend service', pushed_at: '', has_pages: false }))
    ];
  }

  const api = {
    APP_VERSION,
    KNOWN_APPS,
    BACKEND_REPOS,
    NATIVE_REPOS,
    isNativeRepo,
    isSafeHttpsUrl,
    escapeHtml,
    fmtRel,
    filterFleetRepos,
    classifyRepo,
    classifyCiRun,
    pickLatestApkAsset,
    buildFallbackRepos
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (rootScope) {
    rootScope.AppFactoryUtils = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
