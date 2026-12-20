# App Factory — Unified Cloud Dashboard PWA

Installable mobile-first PWA combining:
1. **App Factory** — Live fleet status for all `distantvision85-svg` GitHub Pages apps + Cloud Run worker & CAD/segmentation engine health.
2. **Patch Handler** — Real-time 0%–100% cloud push completion bar, pipeline step chips, live monospace terminal, and one-tap **Poll Drive Now**.
3. **AI Memory** — Live `statusReport` dashboard (GSS model fidelity & pending queues, System Change-Log, maintenance alerts, and confirmed one-tap maintenance actions).

## Setup (GitHub Pages)
1. Upload all 6 files in this package to the root of your public `patch-handler` (or `app-factory`) GitHub repo and enable **Settings -> Pages -> Deploy from `main` (root)**.
2. Open the live GitHub Pages URL in Android Chrome, tap the gear icon (`⚙`), paste your `APP_API_TOKEN` (stored only in local browser storage; never committed to GitHub), and tap **Add to Home screen**.
